import * as vscode from 'vscode';
import { ScriptRunner } from './core/scriptRunner';
import { DashboardPanel } from './host/dashboardPanel';
import { DependencyHealthService } from './host/dependencyHealthService';
import { EditorRunButtons } from './host/editorRunButtons';
import { SidebarProvider } from './host/sidebarProvider';
import { SummaryService } from './host/summaryService';
import { VscodeRunnerHost } from './host/vscodeRunnerHost';
import type { WebviewActions } from './host/webviewSession';
import { isRunScriptArgument } from './shared/protocol';

export function activate(context: vscode.ExtensionContext): void {
  const extensionUri = context.extensionUri;
  const service = new SummaryService();
  const health = new DependencyHealthService();
  const runner = new ScriptRunner({
    host: new VscodeRunnerHost(),
    resolveContext: (packageUri) =>
      service.getRunContext(packageUri ? vscode.Uri.parse(packageUri) : undefined),
  });

  const actions: WebviewActions = {
    openDashboard: () => {
      DashboardPanel.show(extensionUri, service, runner, health, actions);
    },
    openPackageJson: () => service.openPackageJson(),
    openExternal: async (url) => {
      try {
        const parsed = new URL(url);

        if (parsed.protocol !== 'https:') {
          return;
        }

        await vscode.env.openExternal(vscode.Uri.parse(parsed.toString()));
      } catch {
        // Ignore malformed or disallowed links from package metadata.
      }
    },
  };

  const sidebar = new SidebarProvider(extensionUri, service, runner, health, actions);
  const editorButtons = new EditorRunButtons(service, runner);

  function refreshAll(forceHealth = false): void {
    void sidebar.refresh(forceHealth);
    DashboardPanel.refresh(forceHealth);
  }

  function invalidateAndRefresh(): void {
    health.invalidate();
    refreshAll();
  }

  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  function scheduleRefresh(): void {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
    }

    refreshTimer = setTimeout(() => {
      refreshTimer = undefined;
      refreshAll();
    }, 150);
  }

  const packageJsonWatcher = vscode.workspace.createFileSystemWatcher('**/package.json');
  const lockfileWatcher = vscode.workspace.createFileSystemWatcher(
    '**/{pnpm-lock.yaml,package-lock.json,yarn.lock,bun.lock,bun.lockb}',
  );
  const isProjectPackageJson = (uri: vscode.Uri): boolean => !uri.path.includes('/node_modules/');

  packageJsonWatcher.onDidCreate((uri) => {
    if (isProjectPackageJson(uri)) {
      invalidateAndRefresh();
    }
  });
  packageJsonWatcher.onDidChange((uri) => {
    if (isProjectPackageJson(uri)) {
      invalidateAndRefresh();
    }
  });
  packageJsonWatcher.onDidDelete((uri) => {
    if (isProjectPackageJson(uri)) {
      invalidateAndRefresh();
    }
  });
  lockfileWatcher.onDidCreate(invalidateAndRefresh);
  lockfileWatcher.onDidChange(invalidateAndRefresh);
  lockfileWatcher.onDidDelete(invalidateAndRefresh);

  context.subscriptions.push(
    sidebar,
    runner,
    editorButtons,
    packageJsonWatcher,
    lockfileWatcher,
    {
      dispose: () => {
        if (refreshTimer) {
          clearTimeout(refreshTimer);
        }
      },
    },
    vscode.window.registerWebviewViewProvider(SidebarProvider.viewType, sidebar, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.commands.registerCommand('npmDepScript.openDashboard', () => {
      DashboardPanel.show(extensionUri, service, runner, health, actions);
    }),
    vscode.commands.registerCommand('npmDepScript.refresh', () => {
      refreshAll(true);
    }),
    vscode.commands.registerCommand('npmDepScript.focusSidebar', () =>
      vscode.commands.executeCommand('workbench.view.extension.npmDepScript'),
    ),
    vscode.commands.registerCommand('npmDepScript.openPackageJson', () =>
      service.openPackageJson(),
    ),
    vscode.commands.registerCommand('npmDepScript.runScript', (argument: unknown): void => {
      if (!isRunScriptArgument(argument)) {
        return;
      }

      void runner.runScript(argument.scriptName, argument.packageUri);
    }),
    vscode.commands.registerCommand('npmDepScript.stopScript', (argument: unknown): void => {
      if (!isRunScriptArgument(argument)) {
        return;
      }

      runner.stopScript(argument.scriptName, argument.packageUri);
    }),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor?.document.fileName.endsWith('package.json')) {
        refreshAll();
      }
    }),
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      invalidateAndRefresh();
    }),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('npmDepScript')) {
        invalidateAndRefresh();
      }
    }),
    vscode.workspace.onDidGrantWorkspaceTrust(() => {
      invalidateAndRefresh();
    }),
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.fileName.endsWith('package.json')) {
        scheduleRefresh();
      }
    }),
  );
}

export function deactivate(): void {
  DashboardPanel.disposeCurrent();
}
