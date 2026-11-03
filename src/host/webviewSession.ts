import * as vscode from 'vscode';
import type { ScriptRunner } from '../core/scriptRunner';
import { createEmptyHealth } from '../shared/health';
import { isWebviewToHostMessage } from '../shared/protocol';
import type { DependencyHealth, WebviewState, WebviewSurface } from '../shared/types';
import type { DependencyHealthService } from './dependencyHealthService';
import type { SummaryService } from './summaryService';
import { buildWebviewHtml, webviewLocalResourceRoots } from './webviewHtml';

export interface WebviewActions {
  openDashboard(): void;
  openPackageJson(): void | Promise<void>;
  openExternal(url: string): void | Promise<void>;
}

export class WebviewSession {
  private readonly disposables: vscode.Disposable[] = [];
  private ready = false;
  private disposed = false;
  private lastState: WebviewState | null = null;
  private refreshToken = 0;

  constructor(
    private readonly webview: vscode.Webview,
    extensionUri: vscode.Uri,
    private readonly surface: WebviewSurface,
    private readonly service: SummaryService,
    private readonly runner: ScriptRunner,
    private readonly health: DependencyHealthService,
    private readonly actions: WebviewActions,
  ) {
    this.webview.options = {
      enableScripts: true,
      localResourceRoots: webviewLocalResourceRoots(extensionUri),
    };
    this.disposables.push(
      this.webview.onDidReceiveMessage((message: unknown) => {
        void this.handleMessage(message);
      }),
      this.runner.onDidChange(() => {
        void this.refresh();
      }),
    );
    this.webview.html = buildWebviewHtml(webview, extensionUri, surface);
  }

  async refresh(forceHealth = false): Promise<void> {
    if (this.disposed) {
      return;
    }

    const token = ++this.refreshToken;
    const base = await this.service.getState(this.surface);

    if (token !== this.refreshToken || this.disposed) {
      return;
    }

    const packageUri = base.runContext?.packageUri;
    const cachedHealth = this.health.getCached(packageUri);
    const initialHealth =
      cachedHealth ?? (base.summary ? createEmptyHealth('loading') : createEmptyHealth('ready'));
    const state: WebviewState = {
      ...base,
      runStates: this.runner.getRunStates(packageUri),
      health: initialHealth,
    };
    this.lastState = state;

    if (this.ready) {
      await this.postState(state);
    }

    if (!base.summary || !base.runContext || (cachedHealth && !forceHealth)) {
      return;
    }

    const resolvedContext = await this.service.getRunContext(
      vscode.Uri.parse(base.runContext.packageUri),
    );

    if (!resolvedContext) {
      const errorState: WebviewState = {
        ...state,
        health: {
          ...createEmptyHealth('error'),
          error: 'Could not read package.json metadata.',
        },
      };
      this.lastState = errorState;

      if (this.ready) {
        await this.postState(errorState);
      }
      return;
    }

    let health: DependencyHealth;

    try {
      health = await this.health.getHealth(base.summary, resolvedContext, forceHealth);
    } catch (error) {
      health = {
        ...createEmptyHealth('error'),
        error: error instanceof Error ? error.message : String(error),
        lastUpdated: Date.now(),
      };
    }

    if (token !== this.refreshToken || this.disposed) {
      return;
    }

    const nextState: WebviewState = {
      ...state,
      runStates: this.runner.getRunStates(packageUri),
      health,
    };
    this.lastState = nextState;

    if (this.ready) {
      await this.postState(nextState);
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
  }

  private async handleMessage(message: unknown): Promise<void> {
    if (!isWebviewToHostMessage(message)) {
      return;
    }

    switch (message.type) {
      case 'ready':
        this.ready = true;
        if (this.lastState) {
          await this.postState(this.lastState);
        }
        await this.refresh();
        break;
      case 'refresh':
        await this.refresh(true);
        break;
      case 'openDashboard':
        this.actions.openDashboard();
        break;
      case 'openPackageJson':
        await this.actions.openPackageJson();
        break;
      case 'runScript':
        await this.runner.runScript(message.scriptName, message.packageUri);
        break;
      case 'openExternal':
        await this.actions.openExternal(message.url);
        break;
    }
  }

  private async postState(state: WebviewState): Promise<void> {
    try {
      await this.webview.postMessage({ type: 'state', state });
    } catch {
      // The webview can be disposed between a refresh and its response.
    }
  }
}
