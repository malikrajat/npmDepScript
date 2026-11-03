import * as vscode from 'vscode';
import type { ScriptRunner } from '../core/scriptRunner';
import type { DependencyHealthService } from './dependencyHealthService';
import type { Diagnostics } from './diagnostics';
import type { SummaryService } from './summaryService';
import { WebviewSession, type WebviewActions } from './webviewSession';
import { webviewLocalResourceRoots } from './webviewHtml';

export class DashboardPanel implements vscode.Disposable {
  static readonly viewType = 'npmDepScript.dashboard';

  private static current: DashboardPanel | undefined;

  static show(
    extensionUri: vscode.Uri,
    service: SummaryService,
    runner: ScriptRunner,
    health: DependencyHealthService,
    actions: WebviewActions,
    diagnostics: Diagnostics,
  ): DashboardPanel {
    const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;

    if (DashboardPanel.current) {
      DashboardPanel.current.panel.reveal(column);
      void DashboardPanel.current.session.refresh();
      return DashboardPanel.current;
    }

    const panel = vscode.window.createWebviewPanel(
      DashboardPanel.viewType,
      'npmDepScript',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: false,
        localResourceRoots: webviewLocalResourceRoots(extensionUri),
      },
    );
    panel.iconPath = vscode.Uri.joinPath(extensionUri, 'media', 'icon.png');

    const dashboard = new DashboardPanel(
      panel,
      extensionUri,
      service,
      runner,
      health,
      actions,
      diagnostics,
    );
    DashboardPanel.current = dashboard;
    return dashboard;
  }

  static refresh(forceHealth = false): void {
    void DashboardPanel.current?.session.refresh(forceHealth);
  }

  static disposeCurrent(): void {
    DashboardPanel.current?.dispose();
  }

  private readonly session: WebviewSession;
  private readonly disposables: vscode.Disposable[] = [];
  private disposed = false;

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    service: SummaryService,
    runner: ScriptRunner,
    health: DependencyHealthService,
    actions: WebviewActions,
    diagnostics: Diagnostics,
  ) {
    this.session = new WebviewSession(
      panel.webview,
      extensionUri,
      'dashboard',
      service,
      runner,
      health,
      actions,
      diagnostics,
    );

    this.disposables.push(
      panel.onDidDispose(() => {
        this.dispose();
      }),
      panel.onDidChangeViewState(() => {
        if (panel.visible) {
          void this.session.refresh();
        }
      }),
    );
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    if (DashboardPanel.current === this) {
      DashboardPanel.current = undefined;
    }

    this.session.dispose();
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
    this.panel.dispose();
  }
}
