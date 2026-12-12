import * as vscode from 'vscode';
import { ScriptRunner } from './core/scriptRunner';
import { DashboardPanel } from './host/dashboardPanel';
import { DependencyHealthService } from './host/dependencyHealthService';
import { Diagnostics } from './host/diagnostics';
import { EditorRunButtons } from './host/editorRunButtons';
import { SidebarProvider } from './host/sidebarProvider';
import { SummaryService } from './host/summaryService';
import { VscodeRunnerHost } from './host/vscodeRunnerHost';
import type { WebviewActions } from './host/webviewSession';
import { isRunScriptArgument } from './shared/protocol';

export function activate(context: vscode.ExtensionContext): void {
  const extensionUri = context.extensionUri;
  const diagnostics = new Diagnostics(context);
  diagnostics.info('extension', 'Activating npmDepScript');

  function reportInternalError(error: unknown, source: string): void {
    diagnostics.error('extension', `Internal error in ${source}`, error);
    void diagnostics.notifyError(
      'npmDepScript hit an internal error. Download diagnostics or email support.',
    );
  }

  function registerSafeCommand(
    id: string,
    handler: (...args: unknown[]) => unknown,
  ): vscode.Disposable {
    return vscode.commands.registerCommand(id, (...args: unknown[]) => {
      try {
        const result = handler(...args);

        if (result instanceof Promise) {
          void result.catch((error: unknown) => {
            reportInternalError(error, id);
          });
        }
      } catch (error) {
        reportInternalError(error, id);
      }
    });
  }

  const service = new SummaryService(diagnostics, context.workspaceState);
  const health = new DependencyHealthService();
  const runner = new ScriptRunner({
    host: new VscodeRunnerHost(diagnostics),
    resolveContext: (packageUri) =>
      service.getRunContext(packageUri ? vscode.Uri.parse(packageUri) : undefined),
  });

  const actions: WebviewActions = {
    openDashboard: () => {
      try {
        DashboardPanel.show(extensionUri, service, runner, health, actions, diagnostics);
      } catch (error) {
        reportInternalError(error, 'openDashboard');
      }
    },
    openPackageJson: () => service.openPackageJson(),
    selectPackage: async (packageUri) => {
      const selected = await service.selectPackage(vscode.Uri.parse(packageUri));

      if (!selected) {
        diagnostics.warn('packages', 'Could not select the requested package.json');
        return;
      }

      diagnostics.info('packages', 'Package selected from the webview');
      refreshAll();
    },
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
    downloadDiagnostics: async () => {
      await diagnostics.download();
    },
    emailSupport: () => diagnostics.emailSupport(),
  };

  const sidebar = new SidebarProvider(extensionUri, service, runner, health, actions, diagnostics);
  const editorButtons = new EditorRunButtons(service, runner, diagnostics);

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
      service.invalidatePackageList();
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
      service.invalidatePackageList();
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
        diagnostics.dispose();
      },
    },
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
    registerSafeCommand('npmDepScript.openDashboard', () => {
      DashboardPanel.show(extensionUri, service, runner, health, actions, diagnostics);
    }),
    registerSafeCommand('npmDepScript.refresh', () => {
      diagnostics.info('commands', 'Refresh requested');
      refreshAll(true);
    }),
    registerSafeCommand('npmDepScript.focusSidebar', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.npmDepScript');
    }),
    registerSafeCommand('npmDepScript.selectPackage', async () => {
      const packages = await service.getPackageChoices();

      if (packages.length === 0) {
        await vscode.window.showInformationMessage(
          'npmDepScript could not find a package.json in this workspace.',
        );
        return;
      }

      const selectedUri = service.getSelectedPackageUri();
      const picked = await vscode.window.showQuickPick(
        packages.map((choice) => ({
          label: choice.name,
          description: choice.label,
          detail: choice.uri === selectedUri ? 'Current package' : undefined,
          packageUri: choice.uri,
        })),
        {
          title: 'npmDepScript: Select package.json',
          placeHolder: 'Choose which package.json to show scripts and dependency health for',
          matchOnDescription: true,
        },
      );

      if (!picked) {
        return;
      }

      if (await service.selectPackage(vscode.Uri.parse(picked.packageUri))) {
        diagnostics.info('packages', 'Package selected from the Command Palette');
        refreshAll();
      }
    }),
    registerSafeCommand('npmDepScript.openPackageJson', async () => {
      await service.openPackageJson();
    }),
    registerSafeCommand('npmDepScript.downloadDiagnostics', async () => {
      await diagnostics.download();
    }),
    registerSafeCommand('npmDepScript.emailSupport', async () => {
      await diagnostics.emailSupport();
    }),
    registerSafeCommand('npmDepScript.showLogs', () => {
      diagnostics.showOutput();
    }),
    registerSafeCommand('npmDepScript.runScript', async (argument) => {
      if (!isRunScriptArgument(argument)) {
        return;
      }

      diagnostics.info('scripts', `Run requested for "${argument.scriptName}" from the editor`);
      await runner.runScript(argument.scriptName, argument.packageUri);
    }),
    registerSafeCommand('npmDepScript.stopScript', (argument) => {
      if (!isRunScriptArgument(argument)) {
        return;
      }

      diagnostics.info('scripts', `Stop requested for "${argument.scriptName}" from the editor`);
      runner.stopScript(argument.scriptName, argument.packageUri);
    }),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (!editor?.document.fileName.endsWith('package.json')) {
        return;
      }

      void service.selectPackageFromEditor(editor.document.uri).finally(() => {
        refreshAll();
      });
    }),
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      service.invalidatePackageList();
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
