import * as vscode from 'vscode';
import type {
  EnvironmentPort,
  LogChangeEvent,
  LogEntry,
  LogEntryInput,
  LogFilter,
  LogLevel,
  LogSource,
  LogSourceInput,
  LogStats,
} from './core/types';
import type { EmailService } from './services/emailService';
import type { ExportService } from './services/exportService';
import type { LogStore } from './services/store';
import type { LogPanel } from './host/logPanel';

export interface CaptureErrorOptions {
  readonly source?: string;
  readonly message?: string;
  readonly details?: string;
  readonly code?: string;
  readonly workspace?: string;
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly tags?: readonly string[];
}

export interface LogLensLogger {
  trace(message: string, details?: string): void;
  debug(message: string, details?: string): void;
  info(message: string, details?: string): void;
  warn(message: string, details?: string): void;
  error(message: string, error?: unknown, details?: string): void;
  capture(entry: Omit<LogEntryInput, 'source'>): void;
}

export interface LogLensApi {
  /** The running Log Lens extension version. */
  readonly version: string;
  /** Register a stable source shown in the panel's source filter. */
  registerLogSource(source: LogSourceInput): vscode.Disposable;
  /** Add an entry. Entries below the configured capture level are ignored. */
  addEntry(entry: LogEntryInput): LogEntry | undefined;
  /** Serialize and add a thrown value as an error entry. */
  captureError(error: unknown, options?: CaptureErrorOptions): LogEntry | undefined;
  /** Convenience logger bound to one source. */
  createLogger(source: string, extensionId?: string): LogLensLogger;
  getEntries(filter?: LogFilter): readonly LogEntry[];
  getStats(): LogStats;
  getSources(): readonly LogSource[];
  readonly onDidChangeLogs: vscode.Event<LogChangeEvent>;
  showLogs(): Promise<void>;
  emailLogs(filter?: LogFilter): Promise<boolean>;
  exportLogs(filter?: LogFilter): Promise<string | undefined>;
}

export interface LogLensApiDeps {
  readonly store: LogStore;
  readonly panel: LogPanel;
  readonly emailService: EmailService;
  readonly exportService: ExportService;
  readonly environment: EnvironmentPort;
  readonly version: string;
}

export class LogLensApiImpl implements LogLensApi {
  constructor(private readonly deps: LogLensApiDeps) {}

  get version(): string {
    return this.deps.version;
  }

  readonly onDidChangeLogs: vscode.Event<LogChangeEvent> = (listener, thisArgs, disposables) => {
    const subscription = this.deps.store.onDidChangeLogs((event) => {
      listener.call(thisArgs, event);
    });
    const disposable = new vscode.Disposable(() => subscription.dispose());
    if (disposables !== undefined) {
      disposables.push(disposable);
    }
    return disposable;
  };

  registerLogSource(source: LogSourceInput): vscode.Disposable {
    const result = this.deps.store.registerSource(source);
    return new vscode.Disposable(() => {
      if (result.added) {
        this.deps.store.unregisterSource(result.source.id);
      }
    });
  }

  addEntry(entry: LogEntryInput): LogEntry | undefined {
    const workspace = entry.workspace ?? this.deps.environment.get().workspaceName;
    return this.deps.store.add({
      ...entry,
      ...(workspace !== undefined ? { workspace } : {}),
    });
  }

  captureError(error: unknown, options: CaptureErrorOptions = {}): LogEntry | undefined {
    const workspace = options.workspace ?? this.deps.environment.get().workspaceName;
    return this.deps.store.addError(error, options.source ?? 'extension', {
      ...(options.message !== undefined ? { message: options.message } : {}),
      ...(options.details !== undefined ? { details: options.details } : {}),
      ...(options.code !== undefined ? { code: options.code } : {}),
      ...(workspace !== undefined ? { workspace } : {}),
      ...(options.file !== undefined ? { file: options.file } : {}),
      ...(options.line !== undefined ? { line: options.line } : {}),
      ...(options.column !== undefined ? { column: options.column } : {}),
      ...(options.tags !== undefined ? { tags: options.tags } : {}),
    });
  }

  createLogger(source: string, extensionId?: string): LogLensLogger {
    const write = (level: LogLevel, message: string, details?: string, error?: unknown): void => {
      this.addEntry({
        level,
        source,
        message,
        ...(details !== undefined ? { details } : {}),
        ...(error !== undefined ? { error } : {}),
        ...(extensionId !== undefined ? { extensionId } : {}),
      });
    };
    return {
      trace: (message, details) => write('trace', message, details),
      debug: (message, details) => write('debug', message, details),
      info: (message, details) => write('info', message, details),
      warn: (message, details) => write('warn', message, details),
      error: (message, error, details) => write('error', message, details, error),
      capture: (entry) => {
        this.addEntry({
          ...entry,
          source,
          ...(extensionId !== undefined ? { extensionId } : {}),
        });
      },
    };
  }

  getEntries(filter: LogFilter = {}): readonly LogEntry[] {
    return this.deps.store.getEntries(filter);
  }

  getStats(): LogStats {
    return this.deps.store.getStats();
  }

  getSources(): readonly LogSource[] {
    return this.deps.store.getSources();
  }

  async showLogs(): Promise<void> {
    await this.deps.panel.show();
  }

  async emailLogs(filter: LogFilter = {}): Promise<boolean> {
    return this.deps.emailService.emailLogs(filter);
  }

  async exportLogs(filter: LogFilter = {}): Promise<string | undefined> {
    return this.deps.exportService.exportLogs(filter);
  }
}
