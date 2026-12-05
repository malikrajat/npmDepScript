import type {
  EnvironmentInfo,
  LogEntry,
  LogFilter,
  LogLensSettings,
  LogLevel,
  LogSource,
  LogStats,
  ScreenshotResult,
} from '../core/types';
import { LOG_LEVELS } from '../core/types';

export const LOG_LENS_VIEW_TYPE = 'logLens.logs';

export interface PanelSnapshot {
  readonly entries: readonly LogEntry[];
  readonly stats: LogStats;
  readonly sources: readonly LogSource[];
  readonly settings: LogLensSettings;
  readonly environment: EnvironmentInfo;
  readonly extensionVersion: string;
  readonly trusted: boolean;
}

export type SerializableFilter = LogFilter;

export type WebviewToHostMessage =
  | { readonly type: 'ready' }
  | { readonly type: 'refresh' }
  | { readonly type: 'clear' }
  | { readonly type: 'email'; readonly filter?: SerializableFilter }
  | { readonly type: 'export'; readonly filter?: SerializableFilter }
  | { readonly type: 'screenshot' }
  | { readonly type: 'copy'; readonly filter?: SerializableFilter }
  | { readonly type: 'copyText'; readonly text: string }
  | { readonly type: 'openSettings' }
  | {
      readonly type: 'screenshotResult';
      readonly requestId: string;
      readonly result: ScreenshotResult;
    }
  | { readonly type: 'screenshotError'; readonly requestId: string; readonly message: string };

export type HostToWebviewMessage =
  | { readonly type: 'snapshot'; readonly snapshot: PanelSnapshot }
  | { readonly type: 'requestScreenshot'; readonly requestId: string }
  | { readonly type: 'notice'; readonly tone: 'info' | 'warn' | 'error'; readonly message: string }
  | {
      readonly type: 'busy';
      readonly active: boolean;
      readonly label?: string;
    };

const LEVEL_SET = new Set<string>(LOG_LEVELS);
const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

function parseFilter(value: unknown): LogFilter | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const search =
    typeof record.search === 'string' && record.search.length > 0
      ? record.search.slice(0, 500)
      : undefined;
  const levels =
    Array.isArray(record.levels) && record.levels.length > 0
      ? record.levels
          .filter((level): level is LogLevel => typeof level === 'string' && LEVEL_SET.has(level))
          .slice(0, LOG_LEVELS.length)
      : undefined;
  const sources =
    Array.isArray(record.sources) && record.sources.length > 0
      ? record.sources
          .filter((source): source is string => typeof source === 'string' && source.length > 0)
          .slice(0, 200)
          .map((source) => source.slice(0, 80))
      : undefined;
  const since =
    typeof record.since === 'number' && Number.isFinite(record.since) ? record.since : undefined;
  const until =
    typeof record.until === 'number' && Number.isFinite(record.until) ? record.until : undefined;

  const filter: LogFilter = {
    ...(search !== undefined ? { search } : {}),
    ...(levels !== undefined ? { levels } : {}),
    ...(sources !== undefined ? { sources } : {}),
    ...(since !== undefined ? { since } : {}),
    ...(until !== undefined ? { until } : {}),
  };
  return Object.keys(filter).length === 0 ? undefined : filter;
}

function parseScreenshotResult(
  value: unknown,
): { requestId: string; result: ScreenshotResult } | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const result = record.result;
  if (
    typeof record.requestId !== 'string' ||
    !REQUEST_ID_PATTERN.test(record.requestId) ||
    typeof result !== 'object' ||
    result === null
  ) {
    return undefined;
  }
  const shot = result as Record<string, unknown>;
  if (
    typeof shot.dataUrl !== 'string' ||
    !shot.dataUrl.startsWith('data:image/png;base64,') ||
    shot.dataUrl.length > 40 * 1024 * 1024 ||
    typeof shot.width !== 'number' ||
    typeof shot.height !== 'number'
  ) {
    return undefined;
  }
  return {
    requestId: record.requestId,
    result: { dataUrl: shot.dataUrl, width: shot.width, height: shot.height },
  };
}

export function parseWebviewMessage(value: unknown): WebviewToHostMessage | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.type !== 'string') {
    return undefined;
  }

  switch (record.type) {
    case 'ready':
    case 'refresh':
    case 'clear':
    case 'screenshot':
    case 'openSettings':
      return { type: record.type };
    case 'email':
    case 'export':
    case 'copy': {
      const filter = parseFilter(record.filter);
      return filter === undefined ? { type: record.type } : { type: record.type, filter };
    }
    case 'copyText':
      return typeof record.text === 'string'
        ? { type: 'copyText', text: record.text.slice(0, 2_000_000) }
        : undefined;
    case 'screenshotResult': {
      if (typeof record.requestId !== 'string' || !REQUEST_ID_PATTERN.test(record.requestId)) {
        return undefined;
      }
      const parsed = parseScreenshotResult(record);
      return parsed === undefined
        ? undefined
        : { type: 'screenshotResult', requestId: parsed.requestId, result: parsed.result };
    }
    case 'screenshotError':
      return typeof record.requestId === 'string' &&
        REQUEST_ID_PATTERN.test(record.requestId) &&
        typeof record.message === 'string'
        ? {
            type: 'screenshotError',
            requestId: record.requestId,
            message: record.message.slice(0, 2000),
          }
        : undefined;
    default:
      return undefined;
  }
}

export function toFilter(filter: LogFilter | undefined): LogFilter {
  return filter ?? {};
}

export function isFilterActive(filter: LogFilter): boolean {
  return (
    (filter.search !== undefined && filter.search.trim().length > 0) ||
    (filter.levels !== undefined && filter.levels.length > 0) ||
    (filter.sources !== undefined && filter.sources.length > 0) ||
    filter.since !== undefined ||
    filter.until !== undefined
  );
}
