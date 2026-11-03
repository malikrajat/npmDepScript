import * as vscode from 'vscode';
import type { ScriptRunner } from '../core/scriptRunner';
import type { DependencyHealthService } from './dependencyHealthService';
import type { Diagnostics } from './diagnostics';
import type { SummaryService } from './summaryService';
import { WebviewSession, type WebviewActions } from './webviewSession';

export class SidebarProvider implements vscode.WebviewViewProvider, vscode.Disposable {
  static readonly viewType = 'npmDepScript.sidebar';

  private session: WebviewSession | undefined;
  private readonly viewDisposables: vscode.Disposable[] = [];
  private disposed = false;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly service: SummaryService,
    private readonly runner: ScriptRunner,
    private readonly health: DependencyHealthService,
    private readonly actions: WebviewActions,
    private readonly diagnostics: Diagnostics,
  ) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    if (this.disposed) {
      return;
    }

    this.session?.dispose();
    this.disposeViewListeners();
    this.session = new WebviewSession(
      webviewView.webview,
      this.extensionUri,
      'sidebar',
      this.service,
      this.runner,
      this.health,
      this.actions,
      this.diagnostics,
    );

    this.viewDisposables.push(
      webviewView.onDidChangeVisibility(() => {
        if (webviewView.visible) {
          void this.session?.refresh();
        }
      }),
      webviewView.onDidDispose(() => {
        this.session?.dispose();
        this.session = undefined;
        this.disposeViewListeners();
      }),
    );
  }

  async refresh(forceHealth = false): Promise<void> {
    await this.session?.refresh(forceHealth);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.session?.dispose();
    this.session = undefined;

    this.disposeViewListeners();
  }

  private disposeViewListeners(): void {
    for (const disposable of this.viewDisposables) {
      disposable.dispose();
    }
    this.viewDisposables.length = 0;
  }
}
