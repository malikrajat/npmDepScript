/**
 * Public types for the Log Lens VS Code extension.
 * The runtime API is returned from `activate()` and can be obtained with
 * `vscode.extensions.getExtension<LogLensApi>('RajatMalik.log-lens')?.activate()`.
 */
import type * as vscode from 'vscode';

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export type CaptureLevel = 'off' | 'error' | 'warn' | 'info' | 'debug' | 'trace';

export interface LogEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly level: LogLevel;
  readonly source: string;
  readonly sourceLabel?: string;
  readonly message: string;
  readonly details?: string;
  readonly stack?: string;
  readonly code?: string;
  readonly workspace?: string;
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly extensionId?: string;
  readonly tags?: readonly string[];
}

export interface LogEntryInput {
  readonly level: LogLevel;
  readonly source: string;
  readonly message?: string;
  readonly error?: unknown;
  readonly details?: string;
  readonly stack?: string;
  readonly code?: string;
  readonly workspace?: string;
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  readonly extensionId?: string;
  readonly tags?: readonly string[];
  readonly timestamp?: number;
  readonly sourceLabel?: string;
}

export interface LogSourceInput {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly extensionId?: string;
}

export interface LogSource {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly extensionId?: string;
}

export interface LogFilter {
  readonly search?: string;
  readonly levels?: readonly LogLevel[];
  readonly sources?: readonly string[];
  readonly since?: number;
  readonly until?: number;
}

export interface LogStats {
  readonly total: number;
  readonly byLevel: Readonly<Record<LogLevel, number>>;
  readonly errors: number;
  readonly warnings: number;
  readonly lastErrorAt?: number;
}

export interface LogChangeEvent {
  readonly type: 'added' | 'cleared' | 'pruned' | 'reloaded' | 'source';
  readonly entries: readonly LogEntry[];
  readonly stats: LogStats;
}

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
