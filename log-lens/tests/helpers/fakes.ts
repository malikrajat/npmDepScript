import type {
  ClipboardPort,
  EnvironmentInfo,
  EnvironmentPort,
  ExternalOpenerPort,
  FileSaverPort,
  FileTarget,
  LogLensSettings,
  LogStoragePort,
  NotifierPort,
  SaveFileOptions,
  ScreenshotResult,
  SettingsPort,
  TrustGatePort,
} from '../../src/core/types';
import { LogStore } from '../../src/services/store';

export class MemoryStorage implements LogStoragePort {
  data: string | undefined;
  writes: string[] = [];
  quarantined = 0;
  failRead: Error | undefined;

  async read(): Promise<string | undefined> {
    if (this.failRead !== undefined) {
      throw this.failRead;
    }
    return this.data;
  }

  async write(data: string): Promise<void> {
    this.writes.push(data);
    this.data = data;
  }

  async quarantine(): Promise<string | undefined> {
    this.quarantined += 1;
    this.data = undefined;
    return 'mock-corrupt.json';
  }
}

export const DEFAULT_TEST_SETTINGS: LogLensSettings = {
  captureLevel: 'error',
  maxEntries: 2000,
  retentionDays: 30,
  supportEmail: 'support@example.com',
  statusBarEnabled: true,
  captureTerminalFailures: true,
  captureTaskFailures: true,
  captureProcessErrors: true,
  emailMaxCharacters: 12000,
  screenshotMaxEntries: 150,
};

export const DEFAULT_TEST_ENVIRONMENT: EnvironmentInfo = {
  appName: 'Visual Studio Code',
  extensionId: 'RajatMalik.log-lens',
  extensionVersion: '1.1.0',
  vscodeVersion: '1.95.0',
  nodeVersion: '20.18.0',
  os: 'Windows_NT 10.0.26100 (x64)',
  locale: 'en',
  workspaceName: 'example-workspace',
  workspaceFolders: ['example-workspace'],
  isTrusted: true,
};

export function makeSettings(overrides: Partial<LogLensSettings> = {}): SettingsPort {
  return {
    get: () => ({ ...DEFAULT_TEST_SETTINGS, ...overrides }),
  };
}

export function makeEnvironment(overrides: Partial<EnvironmentInfo> = {}): EnvironmentPort {
  return {
    get: () => ({ ...DEFAULT_TEST_ENVIRONMENT, ...overrides }),
  };
}

export function makeStore(
  storage: LogStoragePort,
  options: {
    captureLevel?: LogLensSettings['captureLevel'];
    maxEntries?: number;
    retentionDays?: number;
    now?: () => number;
  } = {},
): LogStore {
  let sequence = 0;
  return new LogStore({
    storage,
    captureLevel: options.captureLevel ?? 'error',
    maxEntries: options.maxEntries ?? 2000,
    retentionDays: options.retentionDays ?? 30,
    now: options.now ?? (() => 1_700_000_000_000),
    createId: () => `entry-${++sequence}`,
    onError: () => undefined,
  });
}

export class FakeNotifier implements NotifierPort {
  readonly calls: Array<{
    readonly kind: 'info' | 'warn' | 'error' | 'confirm';
    readonly message: string;
    readonly actions: readonly string[];
  }> = [];
  confirmResult = true;
  infoResult: string | undefined;
  warnResult: string | undefined;
  errorResult: string | undefined;
  responses: Readonly<Record<string, string | undefined>> = {};

  async info(message: string, actions: readonly string[] = []): Promise<string | undefined> {
    this.calls.push({ kind: 'info', message, actions });
    return this.responses[message] ?? this.infoResult;
  }

  async warn(message: string, actions: readonly string[] = []): Promise<string | undefined> {
    this.calls.push({ kind: 'warn', message, actions });
    return this.responses[message] ?? this.warnResult;
  }

  async error(message: string, actions: readonly string[] = []): Promise<string | undefined> {
    this.calls.push({ kind: 'error', message, actions });
    return this.responses[message] ?? this.errorResult;
  }

  async confirm(message: string, confirmLabel: string): Promise<boolean> {
    this.calls.push({ kind: 'confirm', message, actions: [confirmLabel] });
    return this.confirmResult;
  }
}

export class FakeFileSaver implements FileSaverPort {
  nextSave: FileTarget | undefined = {
    path: 'C:/tmp/report.log',
    label: 'report.log',
  };
  readonly saveOptions: SaveFileOptions[] = [];
  readonly writes: Array<{ readonly target: FileTarget; readonly data: Uint8Array }> = [];
  readonly opened: FileTarget[] = [];
  readonly revealed: FileTarget[] = [];

  async saveFile(options: SaveFileOptions): Promise<FileTarget | undefined> {
    this.saveOptions.push(options);
    return this.nextSave;
  }

  async writeFile(target: FileTarget, data: Uint8Array): Promise<void> {
    this.writes.push({ target, data });
  }

  async openFile(target: FileTarget): Promise<void> {
    this.opened.push(target);
  }

  async revealFile(target: FileTarget): Promise<void> {
    this.revealed.push(target);
  }
}

export class FakeOpener implements ExternalOpenerPort {
  result = true;
  readonly urls: string[] = [];

  async open(url: string): Promise<boolean> {
    this.urls.push(url);
    return this.result;
  }
}

export class FakeClipboard implements ClipboardPort {
  text = '';

  async writeText(text: string): Promise<void> {
    this.text = text;
  }
}

export class FakeTrustGate implements TrustGatePort {
  trusted = true;
  readonly denied: string[] = [];

  isTrusted(): boolean {
    return this.trusted;
  }

  async requireTrusted(action: string): Promise<boolean> {
    if (this.trusted) {
      return true;
    }
    this.denied.push(action);
    return false;
  }
}

export function tinyPng(): ScreenshotResult {
  return {
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    width: 1,
    height: 1,
  };
}

export function readText(data: Uint8Array): string {
  return new TextDecoder().decode(data);
}
