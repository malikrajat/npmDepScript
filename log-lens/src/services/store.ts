import { randomUUID } from 'node:crypto';
import { Emitter } from '../core/emitter';
import { serializeError } from '../core/errors';
import { applyFilters } from '../core/filters';
import { isLogLevel, shouldCapture } from '../core/levels';
import { sanitizeLine, sanitizeText } from '../core/redaction';
import { computeStats } from '../core/stats';
import type {
  CaptureLevel,
  LogChangeEvent,
  LogEntry,
  LogEntryInput,
  LogFilter,
  LogSource,
  LogSourceInput,
  LogStats,
  LogStoragePort,
  StoredLogFile,
} from '../core/types';

const STORED_VERSION = 1;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_DETAILS_LENGTH = 20000;
const MAX_STACK_LENGTH = 40000;
const MAX_SOURCE_LENGTH = 80;
const MAX_TAGS = 20;
const PERSIST_DELAY_MS = 300;

export interface LogStoreOptions {
  readonly storage: LogStoragePort;
  readonly captureLevel: CaptureLevel;
  readonly maxEntries: number;
  readonly retentionDays: number;
  readonly now?: () => number;
  readonly createId?: () => string;
  readonly onError?: (error: unknown) => void;
}

export interface LogStoreConfig {
  readonly captureLevel?: CaptureLevel;
  readonly maxEntries?: number;
  readonly retentionDays?: number;
}

function clampInteger(value: number, minimum: number, maximum: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(maximum, Math.max(minimum, Math.floor(value)));
}

function optionalLine(value: string | undefined, maxLength: number): string | undefined {
  return value === undefined ? undefined : sanitizeLine(value, maxLength);
}

function optionalText(value: string | undefined, maxLength: number): string | undefined {
  return value === undefined ? undefined : sanitizeText(value, maxLength);
}

function normalizeTags(tags: readonly string[] | undefined): readonly string[] | undefined {
  if (tags === undefined || tags.length === 0) {
    return undefined;
  }
  const unique = new Set<string>();
  for (const tag of tags.slice(0, MAX_TAGS)) {
    const sanitized = sanitizeLine(tag, 50);
    if (sanitized !== undefined) {
      unique.add(sanitized);
    }
  }
  return unique.size > 0 ? Object.freeze([...unique]) : undefined;
}

function normalizeCoordinate(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return Math.floor(value);
}

export class LogStore {
  private entries: LogEntry[] = [];
  private readonly registeredSources = new Map<string, LogSource>();
  private readonly emitter = new Emitter<LogChangeEvent>();
  private captureLevel: CaptureLevel;
  private maxEntries: number;
  private retentionDays: number;
  private persistTimer: ReturnType<typeof setTimeout> | undefined;
  private pendingWrite: Promise<void> = Promise.resolve();
  private readonly now: () => number;
  private readonly createId: () => string;
  private readonly onError: (error: unknown) => void;

  readonly onDidChangeLogs = this.emitter.event;

  constructor(private readonly options: LogStoreOptions) {
    this.captureLevel = options.captureLevel;
    this.maxEntries = clampInteger(options.maxEntries, 1, 50000, 2000);
    this.retentionDays = clampInteger(options.retentionDays, 1, 3650, 30);
    this.now = options.now ?? Date.now;
    this.createId = options.createId ?? randomUUID;
    this.onError =
      options.onError ??
      ((error: unknown): void => {
        console.error('[log-lens] log store error', error);
      });
  }

  get size(): number {
    return this.entries.length;
  }

  async load(): Promise<void> {
    try {
      const data = await this.options.storage.read();
      if (data === undefined) {
        this.entries = [];
        return;
      }
      const parsed: unknown = JSON.parse(data);
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !Array.isArray((parsed as { entries?: unknown }).entries)
      ) {
        throw new Error('Stored log file has an unexpected shape');
      }
      const rawEntries = (parsed as { entries: unknown[] }).entries;
      const restored: LogEntry[] = [];
      for (const raw of rawEntries) {
        const entry = this.normalizeStoredEntry(raw);
        if (entry !== undefined) {
          restored.push(entry);
        }
      }
      restored.sort((a, b) => b.timestamp - a.timestamp);
      this.entries = restored.slice(0, this.maxEntries);
      this.removeExpired(this.now());
      // Re-persist so redaction, retention, and maximum-size rules from this
      // version are applied to data written by an older version.
      this.schedulePersist();
    } catch (error) {
      this.onError(error);
      try {
        const quarantined = await this.options.storage.quarantine?.();
        if (quarantined !== undefined) {
          console.warn(`[log-lens] corrupt log store moved to ${quarantined}`);
        }
      } catch (quarantineError) {
        this.onError(quarantineError);
      }
      this.entries = [];
    }
  }

  configure(config: LogStoreConfig): void {
    if (config.captureLevel !== undefined) {
      this.captureLevel = config.captureLevel;
    }
    if (config.maxEntries !== undefined) {
      this.maxEntries = clampInteger(config.maxEntries, 1, 50000, this.maxEntries);
    }
    if (config.retentionDays !== undefined) {
      this.retentionDays = clampInteger(config.retentionDays, 1, 3650, this.retentionDays);
    }
    this.prune();
    this.emit('source');
  }

  add(input: LogEntryInput): LogEntry | undefined {
    if (!shouldCapture(input.level, this.captureLevel)) {
      return undefined;
    }

    const serialized = input.error === undefined ? undefined : serializeError(input.error);
    const message =
      optionalLine(input.message, MAX_MESSAGE_LENGTH) ??
      optionalLine(serialized?.message, MAX_MESSAGE_LENGTH) ??
      'Unknown error';

    const detailParts: string[] = [];
    const providedDetails = optionalText(input.details, MAX_DETAILS_LENGTH);
    if (providedDetails !== undefined) {
      detailParts.push(providedDetails);
    }
    if (serialized?.details !== undefined) {
      detailParts.push(serialized.details);
    }
    const details = optionalText(detailParts.join('\n\n'), MAX_DETAILS_LENGTH);
    const stack = optionalText(input.stack ?? serialized?.stack, MAX_STACK_LENGTH);
    const code = optionalLine(input.code ?? serialized?.code, 200);
    const sourceLabelInput = input.sourceLabel ?? this.registeredSources.get(input.source)?.label;
    const sourceLabel = optionalLine(sourceLabelInput, 100);
    const workspace = optionalLine(input.workspace, 200);
    const file = optionalLine(input.file, 1000);
    const extensionId = optionalLine(input.extensionId, 200);
    const tags = normalizeTags(input.tags);
    const line = normalizeCoordinate(input.line);
    const column = normalizeCoordinate(input.column);
    const timestamp =
      input.timestamp !== undefined && Number.isFinite(input.timestamp) && input.timestamp > 0
        ? input.timestamp
        : this.now();

    const entry: LogEntry = Object.freeze({
      id: this.createId(),
      timestamp,
      level: isLogLevel(input.level) ? input.level : 'error',
      source: optionalLine(input.source, MAX_SOURCE_LENGTH) ?? 'unknown',
      message,
      ...(sourceLabel !== undefined ? { sourceLabel } : {}),
      ...(details !== undefined ? { details } : {}),
      ...(stack !== undefined ? { stack } : {}),
      ...(code !== undefined ? { code } : {}),
      ...(workspace !== undefined ? { workspace } : {}),
      ...(file !== undefined ? { file } : {}),
      ...(line !== undefined ? { line } : {}),
      ...(column !== undefined ? { column } : {}),
      ...(extensionId !== undefined ? { extensionId } : {}),
      ...(tags !== undefined ? { tags } : {}),
    });

    this.entries.unshift(entry);
    this.trimToMaximum();
    this.emit('added');
    this.schedulePersist();
    return entry;
  }

  addError(
    error: unknown,
    source = 'extension',
    context: Omit<LogEntryInput, 'level' | 'source' | 'error'> = {},
  ): LogEntry | undefined {
    return this.add({ ...context, level: 'error', source, error });
  }

  registerSource(input: LogSourceInput): { source: LogSource; added: boolean } {
    const id = optionalLine(input.id, MAX_SOURCE_LENGTH) ?? 'unknown';
    const label = optionalLine(input.label, 100) ?? id;
    const description = optionalLine(input.description, 500);
    const extensionId = optionalLine(input.extensionId, 200);
    const source: LogSource = Object.freeze({
      id,
      label,
      ...(description !== undefined ? { description } : {}),
      ...(extensionId !== undefined ? { extensionId } : {}),
    });
    const added = !this.registeredSources.has(id);
    this.registeredSources.set(id, source);
    this.emit('source');
    return { source, added };
  }

  unregisterSource(id: string): boolean {
    const removed = this.registeredSources.delete(id);
    if (removed) {
      this.emit('source');
    }
    return removed;
  }

  getEntries(filter: LogFilter = {}): readonly LogEntry[] {
    return applyFilters(this.entries, filter);
  }

  getEntry(id: string): LogEntry | undefined {
    return this.entries.find((entry) => entry.id === id);
  }

  getAllEntries(): readonly LogEntry[] {
    return this.entries;
  }

  getStats(): LogStats {
    return computeStats(this.entries);
  }

  getSources(): readonly LogSource[] {
    const sources = new Map(this.registeredSources);
    for (const entry of this.entries) {
      if (!sources.has(entry.source)) {
        sources.set(
          entry.source,
          Object.freeze({
            id: entry.source,
            label: entry.sourceLabel ?? entry.source,
          }),
        );
      }
    }
    return [...sources.values()].sort((a, b) => a.label.localeCompare(b.label));
  }

  clear(): boolean {
    if (this.entries.length === 0) {
      return false;
    }
    this.entries = [];
    this.emit('cleared');
    this.schedulePersist();
    return true;
  }

  async reload(): Promise<void> {
    await this.flush();
    await this.load();
    this.emit('reloaded');
  }

  prune(now = this.now()): boolean {
    const expired = this.removeExpired(now);
    const trimmed = this.trimToMaximum();
    if (expired || trimmed) {
      this.emit('pruned');
      this.schedulePersist();
      return true;
    }
    return false;
  }

  async flush(): Promise<void> {
    if (this.persistTimer !== undefined) {
      clearTimeout(this.persistTimer);
      this.persistTimer = undefined;
    }
    const snapshot: StoredLogFile = {
      version: STORED_VERSION,
      savedAt: this.now(),
      entries: this.entries,
    };
    const data = JSON.stringify(snapshot, null, 2);
    this.pendingWrite = this.pendingWrite
      .catch(() => undefined)
      .then(async () => this.options.storage.write(data))
      .catch((error: unknown) => {
        this.onError(error);
      });
    await this.pendingWrite;
  }

  async dispose(): Promise<void> {
    if (this.persistTimer !== undefined) {
      clearTimeout(this.persistTimer);
      this.persistTimer = undefined;
    }
    await this.flush();
    this.emitter.dispose();
  }

  private normalizeStoredEntry(raw: unknown): LogEntry | undefined {
    if (typeof raw !== 'object' || raw === null) {
      return undefined;
    }
    const candidate = raw as Record<string, unknown>;
    if (
      typeof candidate.id !== 'string' ||
      candidate.id.length === 0 ||
      typeof candidate.timestamp !== 'number' ||
      !Number.isFinite(candidate.timestamp) ||
      !isLogLevel(candidate.level) ||
      typeof candidate.message !== 'string' ||
      typeof candidate.source !== 'string'
    ) {
      return undefined;
    }
    const details = optionalText(
      typeof candidate.details === 'string' ? candidate.details : undefined,
      MAX_DETAILS_LENGTH,
    );
    const stack = optionalText(
      typeof candidate.stack === 'string' ? candidate.stack : undefined,
      MAX_STACK_LENGTH,
    );
    const code = optionalLine(typeof candidate.code === 'string' ? candidate.code : undefined, 200);
    const sourceLabel = optionalLine(
      typeof candidate.sourceLabel === 'string' ? candidate.sourceLabel : undefined,
      100,
    );
    const workspace = optionalLine(
      typeof candidate.workspace === 'string' ? candidate.workspace : undefined,
      200,
    );
    const file = optionalLine(
      typeof candidate.file === 'string' ? candidate.file : undefined,
      1000,
    );
    const extensionId = optionalLine(
      typeof candidate.extensionId === 'string' ? candidate.extensionId : undefined,
      200,
    );
    const tags = Array.isArray(candidate.tags)
      ? normalizeTags(candidate.tags.filter((tag): tag is string => typeof tag === 'string'))
      : undefined;
    const line = normalizeCoordinate(
      typeof candidate.line === 'number' ? candidate.line : undefined,
    );
    const column = normalizeCoordinate(
      typeof candidate.column === 'number' ? candidate.column : undefined,
    );

    return Object.freeze({
      id: candidate.id,
      timestamp: candidate.timestamp,
      level: candidate.level,
      source: sanitizeLine(candidate.source, MAX_SOURCE_LENGTH) ?? 'unknown',
      message: sanitizeLine(candidate.message, MAX_MESSAGE_LENGTH) ?? 'Unknown error',
      ...(sourceLabel !== undefined ? { sourceLabel } : {}),
      ...(details !== undefined ? { details } : {}),
      ...(stack !== undefined ? { stack } : {}),
      ...(code !== undefined ? { code } : {}),
      ...(workspace !== undefined ? { workspace } : {}),
      ...(file !== undefined ? { file } : {}),
      ...(line !== undefined ? { line } : {}),
      ...(column !== undefined ? { column } : {}),
      ...(extensionId !== undefined ? { extensionId } : {}),
      ...(tags !== undefined ? { tags } : {}),
    });
  }

  private removeExpired(now: number): boolean {
    const cutoff = now - this.retentionDays * 24 * 60 * 60 * 1000;
    const before = this.entries.length;
    this.entries = this.entries.filter((entry) => entry.timestamp >= cutoff);
    return this.entries.length !== before;
  }

  private trimToMaximum(): boolean {
    if (this.entries.length <= this.maxEntries) {
      return false;
    }
    this.entries = this.entries.slice(0, this.maxEntries);
    return true;
  }

  private emit(type: LogChangeEvent['type']): void {
    this.emitter.fire({
      type,
      entries: Object.freeze([...this.entries]),
      stats: this.getStats(),
    });
  }

  private schedulePersist(): void {
    if (this.persistTimer !== undefined) {
      clearTimeout(this.persistTimer);
    }
    this.persistTimer = setTimeout(() => {
      this.persistTimer = undefined;
      void this.flush();
    }, PERSIST_DELAY_MS);
    const timer = this.persistTimer as { unref?: () => void };
    timer.unref?.();
  }
}
