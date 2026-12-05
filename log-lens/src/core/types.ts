export const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export const CAPTURE_LEVELS = ['off', 'error', 'warn', 'info', 'debug', 'trace'] as const;

export type CaptureLevel = (typeof CAPTURE_LEVELS)[number];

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

export interface LogSource {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly extensionId?: string;
}

export interface LogSourceInput {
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

export type LogChangeType = 'added' | 'cleared' | 'pruned' | 'reloaded' | 'source';

export interface LogChangeEvent {
  readonly type: LogChangeType;
  readonly entries: readonly LogEntry[];
  readonly stats: LogStats;
}

export interface StoredLogFile {
  readonly version: 1;
  readonly savedAt: number;
  readonly entries: readonly LogEntry[];
}

export interface LogLensSettings {
  readonly captureLevel: CaptureLevel;
  readonly maxEntries: number;
  readonly retentionDays: number;
  readonly supportEmail: string;
  readonly statusBarEnabled: boolean;
  readonly captureTerminalFailures: boolean;
  readonly captureTaskFailures: boolean;
  readonly captureProcessErrors: boolean;
  readonly emailMaxCharacters: number;
  readonly screenshotMaxEntries: number;
}

export interface EnvironmentInfo {
  readonly appName: string;
  readonly extensionId: string;
  readonly extensionVersion: string;
  readonly vscodeVersion: string;
  readonly nodeVersion: string;
  readonly os: string;
  readonly locale: string;
  readonly remoteName?: string;
  readonly workspaceName?: string;
  readonly workspaceFolders: readonly string[];
  readonly isTrusted: boolean;
}

export interface ScreenshotResult {
  readonly dataUrl: string;
  readonly width: number;
  readonly height: number;
}

export interface FileTarget {
  readonly path: string;
  readonly label: string;
  /** Opaque adapter-specific handle (for example, a VS Code Uri). */
  readonly token?: unknown;
}

export interface SaveFileOptions {
  readonly title: string;
  readonly defaultFileName: string;
  readonly filters: Readonly<Record<string, readonly string[]>>;
}

export interface NotifierPort {
  info(message: string, actions?: readonly string[]): Promise<string | undefined>;
  warn(message: string, actions?: readonly string[]): Promise<string | undefined>;
  error(message: string, actions?: readonly string[]): Promise<string | undefined>;
  confirm(message: string, confirmLabel: string): Promise<boolean>;
}

export interface FileSaverPort {
  saveFile(options: SaveFileOptions): Promise<FileTarget | undefined>;
  writeFile(target: FileTarget, data: Uint8Array): Promise<void>;
  openFile(target: FileTarget): Promise<void>;
  revealFile(target: FileTarget): Promise<void>;
}

export interface ExternalOpenerPort {
  open(url: string): Promise<boolean>;
}

export interface ClipboardPort {
  writeText(text: string): Promise<void>;
}

export interface TrustGatePort {
  isTrusted(): boolean;
  requireTrusted(action: string): Promise<boolean>;
}

export interface SettingsPort {
  get(): LogLensSettings;
}

export interface EnvironmentPort {
  get(): EnvironmentInfo;
}

export interface ScreenshotSourcePort {
  captureCurrentView(): Promise<ScreenshotResult>;
}

export interface EmailDeliveryResult {
  readonly opened: boolean;
  readonly uri: string;
}

export interface LogStoragePort {
  read(): Promise<string | undefined>;
  write(data: string): Promise<void>;
  /** Move a corrupt store aside and return the new location, if supported. */
  quarantine?(): Promise<string | undefined>;
}
