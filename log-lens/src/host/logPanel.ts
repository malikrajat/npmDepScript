import { randomBytes, randomUUID } from 'node:crypto';
import * as vscode from 'vscode';
import type {
  EnvironmentPort,
  LogFilter,
  NotifierPort,
  ScreenshotResult,
  SettingsPort,
  TrustGatePort,
} from '../core/types';
import {
  LOG_LENS_VIEW_TYPE,
  parseWebviewMessage,
  type HostToWebviewMessage,
  type PanelSnapshot,
} from '../shared/protocol';
import type { LogStore } from '../services/store';
import { extensionVersion } from './extensionVersion';

export interface PanelActions {
  email(filter: LogFilter): Promise<boolean>;
  export(filter: LogFilter): Promise<unknown>;
  clear(): Promise<boolean>;
  copy(filter: LogFilter): Promise<number>;
  copyText(text: string): Promise<void>;
  openSettings(): Promise<void>;
}

export interface LogPanelDeps {
  readonly context: vscode.ExtensionContext;
  readonly store: LogStore;
  readonly settings: SettingsPort;
  readonly environment: EnvironmentPort;
  readonly trust: TrustGatePort;
  readonly notifier: NotifierPort;
  readonly actions: PanelActions;
}

interface PendingScreenshot {
  readonly resolve: (result: ScreenshotResult) => void;
  readonly reject: (error: Error) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class LogPanel implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private isReady = false;
  private readyPromise: Promise<void> = Promise.resolve();
  private resolveReady: (() => void) | undefined;
  private readonly pendingScreenshots = new Map<string, PendingScreenshot>();
  private readonly storeSubscription: vscode.Disposable;
  private snapshotTimer: ReturnType<typeof setTimeout> | undefined;
  private screenshotHandler: (() => Promise<void>) | undefined;

  constructor(private readonly deps: LogPanelDeps) {
    this.resetReady();
    this.storeSubscription = deps.store.onDidChangeLogs(() => this.scheduleSnapshot());
  }

  setScreenshotHandler(handler: () => Promise<void>): void {
    this.screenshotHandler = handler;
  }

  show(): Promise<void> {
    if (this.panel !== undefined) {
      this.panel.reveal(this.panel.viewColumn ?? vscode.ViewColumn.Active);
      if (this.isReady) {
        this.postSnapshot();
      }
      return Promise.resolve();
    }

    const panel = vscode.window.createWebviewPanel(
      LOG_LENS_VIEW_TYPE,
      'Log Lens',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(this.deps.context.extensionUri, 'dist'),
          vscode.Uri.joinPath(this.deps.context.extensionUri, 'media'),
        ],
      },
    );
    this.adopt(panel);
    return Promise.resolve();
  }

  deserialize(panel: vscode.WebviewPanel): Promise<void> {
    if (this.panel !== undefined) {
      panel.dispose();
      return Promise.resolve();
    }
    this.adopt(panel);
    return Promise.resolve();
  }

  refreshSnapshot(): void {
    this.postSnapshot();
  }

  async captureCurrentView(): Promise<ScreenshotResult> {
    await this.show();
    await this.waitForReady();
    const panel = this.panel;
    if (panel === undefined || !this.isReady) {
      throw new Error('The Log Lens panel is not available for a screenshot');
    }

    const requestId = randomUUID();
    return new Promise<ScreenshotResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingScreenshots.delete(requestId);
        reject(new Error('Timed out while rendering the log screenshot'));
      }, 20_000);
      const pending: PendingScreenshot = { resolve, reject, timer };
      this.pendingScreenshots.set(requestId, pending);
      void panel.webview.postMessage({
        type: 'requestScreenshot',
        requestId,
      } satisfies HostToWebviewMessage);
    });
  }

  dispose(): void {
    this.storeSubscription.dispose();
    if (this.snapshotTimer !== undefined) {
      clearTimeout(this.snapshotTimer);
      this.snapshotTimer = undefined;
    }
    this.rejectPending(new Error('The Log Lens panel was closed'));
    this.panel?.dispose();
    this.panel = undefined;
    this.isReady = false;
  }

  private adopt(panel: vscode.WebviewPanel): void {
    this.panel = panel;
    this.isReady = false;
    this.resetReady();
    panel.iconPath = vscode.Uri.joinPath(this.deps.context.extensionUri, 'media', 'log-lens.svg');
    panel.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.deps.context.extensionUri, 'dist'),
        vscode.Uri.joinPath(this.deps.context.extensionUri, 'media'),
      ],
    };
    panel.webview.html = this.getHtml(panel.webview);

    const messageSubscription = panel.webview.onDidReceiveMessage((message: unknown) => {
      void this.handleMessage(message);
    });
    panel.onDidDispose(() => {
      messageSubscription.dispose();
      this.panel = undefined;
      this.isReady = false;
      this.resolveReady?.();
      this.resolveReady = undefined;
      this.rejectPending(new Error('The Log Lens panel was closed'));
    });
  }

  private async handleMessage(raw: unknown): Promise<void> {
    const message = parseWebviewMessage(raw);
    if (message === undefined) {
      return;
    }

    try {
      switch (message.type) {
        case 'ready':
          this.isReady = true;
          this.resolveReady?.();
          this.resolveReady = undefined;
          this.postSnapshot();
          return;
        case 'refresh':
          await this.withBusy('Reloading logs...', async () => {
            await this.deps.store.reload();
            this.postSnapshot();
          });
          return;
        case 'clear':
          await this.withBusy('Clearing logs...', async () => {
            await this.deps.actions.clear();
          });
          this.postSnapshot();
          return;
        case 'email':
          await this.withBusy('Preparing email report...', async () => {
            await this.deps.actions.email(message.filter ?? {});
          });
          return;
        case 'export':
          await this.withBusy('Writing log report...', async () => {
            await this.deps.actions.export(message.filter ?? {});
          });
          return;
        case 'copy':
          await this.withBusy('Copying logs...', async () => {
            await this.deps.actions.copy(message.filter ?? {});
          });
          return;
        case 'copyText':
          await this.deps.actions.copyText(message.text);
          return;
        case 'openSettings':
          await this.deps.actions.openSettings();
          return;
        case 'screenshot': {
          const handler = this.screenshotHandler;
          if (handler === undefined) {
            throw new Error('Screenshot support is not initialized');
          }
          await this.withBusy('Rendering local screenshot...', async () => {
            await handler();
          });
          return;
        }
        case 'screenshotResult': {
          const pending = this.pendingScreenshots.get(message.requestId);
          if (pending === undefined) {
            return;
          }
          this.pendingScreenshots.delete(message.requestId);
          clearTimeout(pending.timer);
          pending.resolve(message.result);
          return;
        }
        case 'screenshotError': {
          const pending = this.pendingScreenshots.get(message.requestId);
          if (pending === undefined) {
            return;
          }
          this.pendingScreenshots.delete(message.requestId);
          clearTimeout(pending.timer);
          pending.reject(new Error(message.message));
          return;
        }
      }
    } catch (error) {
      const workspace = this.deps.environment.get().workspaceName;
      this.deps.store.addError(error, 'log-lens', {
        message: `Log Lens panel action failed: ${errorMessage(error)}`,
        ...(workspace !== undefined ? { workspace } : {}),
      });
      this.post({
        type: 'notice',
        tone: 'error',
        message: errorMessage(error),
      });
    }
  }

  private async withBusy(label: string, action: () => Promise<void>): Promise<void> {
    this.post({ type: 'busy', active: true, label });
    try {
      await action();
    } finally {
      this.post({ type: 'busy', active: false });
    }
  }

  private postSnapshot(): void {
    if (!this.isReady || this.panel === undefined) {
      return;
    }
    const snapshot: PanelSnapshot = {
      entries: this.deps.store.getAllEntries(),
      stats: this.deps.store.getStats(),
      sources: this.deps.store.getSources(),
      settings: this.deps.settings.get(),
      environment: this.deps.environment.get(),
      extensionVersion: extensionVersion(this.deps.context),
      trusted: this.deps.trust.isTrusted(),
    };
    void this.panel.webview.postMessage({
      type: 'snapshot',
      snapshot,
    } satisfies HostToWebviewMessage);
  }

  private scheduleSnapshot(): void {
    if (this.panel === undefined || !this.isReady) {
      return;
    }
    if (this.snapshotTimer !== undefined) {
      clearTimeout(this.snapshotTimer);
    }
    this.snapshotTimer = setTimeout(() => {
      this.snapshotTimer = undefined;
      this.postSnapshot();
    }, 120);
  }

  private post(message: HostToWebviewMessage): void {
    if (this.panel !== undefined) {
      void this.panel.webview.postMessage(message);
    }
  }

  private resetReady(): void {
    this.readyPromise = new Promise<void>((resolve) => {
      this.resolveReady = resolve;
    });
  }

  private async waitForReady(): Promise<void> {
    if (this.isReady) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.readyPromise,
        new Promise<void>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('Timed out waiting for the Log Lens panel to load')),
            15_000,
          );
        }),
      ]);
    } finally {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    }
  }

  private rejectPending(error: Error): void {
    for (const pending of this.pendingScreenshots.values()) {
      clearTimeout(pending.timer);
      pending.reject(error);
    }
    this.pendingScreenshots.clear();
  }

  private getHtml(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.deps.context.extensionUri, 'dist', 'webview.js'),
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.deps.context.extensionUri, 'dist', 'webview.css'),
    );
    const nonce = randomBytes(16).toString('hex');
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `img-src ${webview.cspSource} data:`,
      `script-src 'nonce-${nonce}'`,
      "connect-src 'none'",
      "font-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" href="${styleUri.toString()}" />
    <title>Log Lens</title>
  </head>
  <body>
    <div id="root" class="app-root"></div>
    <noscript>Log Lens needs JavaScript to display the log panel.</noscript>
    <script nonce="${nonce}" src="${scriptUri.toString()}"></script>
  </body>
</html>`;
  }
}
