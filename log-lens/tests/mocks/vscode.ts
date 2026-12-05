/**
 * A small runtime stub for tests. Type checking still uses the real
 * `@types/vscode`; this module only provides the behavior the extension uses.
 */
export class Disposable {
  constructor(private readonly callOnDispose?: () => void) {}

  dispose(): void {
    this.callOnDispose?.();
  }
}

export class EventEmitter<T> {
  private readonly listeners = new Set<(event: T) => void>();

  readonly event = (listener: (event: T) => void): Disposable => {
    this.listeners.add(listener);
    return new Disposable(() => this.listeners.delete(listener));
  };

  fire(event: T): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  dispose(): void {
    this.listeners.clear();
  }
}

export class ThemeColor {
  constructor(readonly id: string) {}
}

interface TestUri {
  readonly fsPath: string;
  readonly path: string;
  readonly scheme: string;
  toString(): string;
  with(change: { path?: string }): TestUri;
}

function makeUri(path: string): TestUri {
  return {
    fsPath: path,
    path,
    scheme: 'file',
    toString: () => `file:///${path.replaceAll('\\', '/')}`,
    with: (change) => makeUri(change.path ?? path),
  };
}

export const Uri = {
  file: (path: string): TestUri => makeUri(path),
  parse: (value: string): TestUri => ({
    ...makeUri(value),
    toString: () => value,
  }),
  joinPath: (base: TestUri, ...parts: string[]): TestUri =>
    makeUri([base.fsPath.replace(/[\\/]$/, ''), ...parts].join('/')),
};

export const ViewColumn = { Active: -1, One: 1 };
export const StatusBarAlignment = { Left: 1, Right: 2 };

interface TestStatusBarItem {
  text: string;
  tooltip: string | undefined;
  command: string | undefined;
  name: string | undefined;
  backgroundColor: ThemeColor | undefined;
  accessibilityInformation: { label: string } | undefined;
  visible: boolean;
  show(): void;
  hide(): void;
  dispose(): void;
}

interface TestWebviewPanel {
  viewColumn: number;
  iconPath: unknown;
  webview: {
    cspSource: string;
    options: unknown;
    html: string;
    asWebviewUri: (uri: TestUri) => TestUri;
    onDidReceiveMessage: (listener: (message: unknown) => void) => Disposable;
    postMessage: (message: unknown) => Promise<boolean>;
  };
  onDidDispose: (listener: () => void) => Disposable;
  reveal: () => void;
  dispose: () => void;
  fireMessage: (message: unknown) => void;
  messages: unknown[];
  disposed: boolean;
}

const testing = {
  trusted: true,
  settings: {} as Record<string, unknown>,
  registeredCommands: new Map<string, (...args: unknown[]) => unknown>(),
  executedCommands: [] as Array<{ command: string; args: unknown[] }>,
  statusBarItems: [] as TestStatusBarItem[],
  webviewPanels: [] as TestWebviewPanel[],
  serializers: [] as unknown[],
  infoResponse: undefined as string | undefined,
  warningResponse: undefined as string | undefined,
  errorResponse: undefined as string | undefined,
  saveDialogResult: undefined as TestUri | undefined,
  openedExternal: [] as string[],
  clipboardText: '',
  writtenFiles: [] as Array<{ path: string; bytes: Uint8Array }>,
  configListeners: [] as Array<
    (event: { affectsConfiguration: (section: string) => boolean }) => void
  >,
  terminalListeners: [] as Array<(event: unknown) => void>,
  taskListeners: [] as Array<(event: unknown) => void>,
};

export const __testing = testing;

export function resetTesting(): void {
  testing.trusted = true;
  testing.settings = {};
  testing.registeredCommands.clear();
  testing.executedCommands.length = 0;
  testing.statusBarItems.length = 0;
  testing.webviewPanels.length = 0;
  testing.serializers.length = 0;
  testing.infoResponse = undefined;
  testing.warningResponse = undefined;
  testing.errorResponse = undefined;
  testing.saveDialogResult = undefined;
  testing.openedExternal.length = 0;
  testing.clipboardText = '';
  testing.writtenFiles.length = 0;
  testing.configListeners.length = 0;
  testing.terminalListeners.length = 0;
  testing.taskListeners.length = 0;
}

function createWebviewPanel(): TestWebviewPanel {
  const messageEmitter = new EventEmitter<unknown>();
  const disposeEmitter = new EventEmitter<void>();
  const messages: unknown[] = [];
  const panel: TestWebviewPanel = {
    viewColumn: 1,
    iconPath: undefined,
    messages,
    disposed: false,
    webview: {
      cspSource: 'vscode-webview://test',
      options: {},
      html: '',
      asWebviewUri: (uri) => makeUri(`https://webview.test/${uri.path.replaceAll('\\', '/')}`),
      onDidReceiveMessage: (listener) => messageEmitter.event(listener),
      postMessage: async (message) => {
        messages.push(message);
        return true;
      },
    },
    onDidDispose: (listener) => disposeEmitter.event(listener),
    reveal: () => undefined,
    dispose: () => {
      panel.disposed = true;
      disposeEmitter.fire(undefined);
    },
    fireMessage: (message) => messageEmitter.fire(message),
  };
  return panel;
}

export const window = {
  createStatusBarItem: (): TestStatusBarItem => {
    const item: TestStatusBarItem = {
      text: '',
      tooltip: undefined,
      command: undefined,
      name: undefined,
      backgroundColor: undefined,
      accessibilityInformation: undefined,
      visible: false,
      show: () => {
        item.visible = true;
      },
      hide: () => {
        item.visible = false;
      },
      dispose: () => {
        item.visible = false;
      },
    };
    testing.statusBarItems.push(item);
    return item;
  },
  createWebviewPanel: (): TestWebviewPanel => {
    const panel = createWebviewPanel();
    testing.webviewPanels.push(panel);
    return panel;
  },
  registerWebviewPanelSerializer: (_viewType: string, serializer: unknown): Disposable => {
    testing.serializers.push(serializer);
    return new Disposable();
  },
  onDidEndTerminalShellExecution: (listener: (event: unknown) => void): Disposable => {
    testing.terminalListeners.push(listener);
    return new Disposable();
  },
  showInformationMessage: async (): Promise<string | undefined> => testing.infoResponse,
  showWarningMessage: async (): Promise<string | undefined> => testing.warningResponse,
  showErrorMessage: async (): Promise<string | undefined> => testing.errorResponse,
  showSaveDialog: async (): Promise<TestUri | undefined> => testing.saveDialogResult,
  showTextDocument: async (): Promise<unknown> => undefined,
};

export const workspace = {
  get isTrusted(): boolean {
    return testing.trusted;
  },
  name: 'test-workspace',
  workspaceFolders: [] as Array<{ name: string; uri: TestUri }>,
  getConfiguration: () => ({
    get: (key: string, fallback: unknown): unknown => testing.settings[key] ?? fallback,
  }),
  onDidChangeConfiguration: (
    listener: (event: { affectsConfiguration: (section: string) => boolean }) => void,
  ): Disposable => {
    testing.configListeners.push(listener);
    return new Disposable();
  },
  fs: {
    writeFile: async (uri: TestUri, bytes: Uint8Array): Promise<void> => {
      testing.writtenFiles.push({ path: uri.fsPath, bytes });
    },
  },
};

export const commands = {
  registerCommand: (command: string, callback: (...args: unknown[]) => unknown): Disposable => {
    testing.registeredCommands.set(command, callback);
    return new Disposable(() => testing.registeredCommands.delete(command));
  },
  executeCommand: async (command: string, ...args: unknown[]): Promise<undefined> => {
    testing.executedCommands.push({ command, args });
    return undefined;
  },
};

export const tasks = {
  onDidEndTaskProcess: (listener: (event: unknown) => void): Disposable => {
    testing.taskListeners.push(listener);
    return new Disposable();
  },
};

export const env = {
  appName: 'Visual Studio Code',
  language: 'en',
  remoteName: undefined as string | undefined,
  openExternal: async (uri: TestUri): Promise<boolean> => {
    testing.openedExternal.push(uri.toString());
    return true;
  },
  clipboard: {
    writeText: async (text: string): Promise<void> => {
      testing.clipboardText = text;
    },
  },
};

export const extensions = {
  getExtension: (): undefined => undefined,
};

export const version = '1.95.0';
