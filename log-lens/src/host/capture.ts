import * as vscode from 'vscode';
import type { LogLensSettings } from '../core/types';
import type { LogStore } from '../services/store';

export interface CaptureDeps {
  readonly store: LogStore;
  readonly getSettings: () => LogLensSettings;
  readonly getWorkspaceName: () => string | undefined;
}

export function registerBuiltInSources(store: LogStore): void {
  store.registerSource({
    id: 'log-lens',
    label: 'Log Lens',
    description: 'Events and failures raised by the Log Lens extension.',
  });
  store.registerSource({
    id: 'terminal',
    label: 'Terminal failures',
    description: 'Terminal commands that exit with a non-zero code.',
  });
  store.registerSource({
    id: 'task',
    label: 'Task failures',
    description: 'VS Code tasks that exit with a non-zero code.',
  });
  store.registerSource({
    id: 'process',
    label: 'Extension host',
    description: 'Uncaught exceptions and unhandled promise rejections.',
  });
}

export function registerCaptureListeners(deps: CaptureDeps): vscode.Disposable {
  const disposables: vscode.Disposable[] = [];
  const workspace = (): string | undefined => deps.getWorkspaceName();

  const terminalListener = vscode.window.onDidEndTerminalShellExecution((event) => {
    if (!deps.getSettings().captureTerminalFailures) {
      return;
    }
    if (event.exitCode === undefined || event.exitCode === 0) {
      return;
    }
    let command = '(command unavailable)';
    try {
      command = event.execution.commandLine.value || command;
    } catch {
      // Shell integration may not expose the command line.
    }
    const cwd = event.execution.cwd?.fsPath;
    const workspaceName = workspace();
    deps.store.add({
      level: 'error',
      source: 'terminal',
      message: `Terminal command failed with exit code ${event.exitCode}: ${command}`,
      details: [
        `Terminal: ${event.terminal.name}`,
        ...(cwd !== undefined ? [`Working directory: ${cwd}`] : []),
      ].join('\n'),
      code: String(event.exitCode),
      ...(workspaceName !== undefined ? { workspace: workspaceName } : {}),
      tags: ['failure', 'terminal'],
    });
  });
  disposables.push(terminalListener);

  const taskListener = vscode.tasks.onDidEndTaskProcess((event) => {
    if (!deps.getSettings().captureTaskFailures) {
      return;
    }
    if (event.exitCode === undefined || event.exitCode === 0) {
      return;
    }
    const workspaceName = workspace();
    const scope = event.execution.task.scope;
    const scopeLabel = typeof scope === 'object' ? scope.name : String(scope);
    deps.store.add({
      level: 'error',
      source: 'task',
      message: `Task failed with exit code ${event.exitCode}: ${event.execution.task.name}`,
      details: [`Task source: ${event.execution.task.source}`, `Scope: ${scopeLabel}`].join('\n'),
      code: String(event.exitCode),
      ...(workspaceName !== undefined ? { workspace: workspaceName } : {}),
      tags: ['failure', 'task'],
    });
  });
  disposables.push(taskListener);

  const onUncaught = (error: unknown, origin: string): void => {
    if (!deps.getSettings().captureProcessErrors) {
      return;
    }
    const workspaceName = workspace();
    const entry = deps.store.addError(error, 'process', {
      details: `Origin: ${origin}`,
      ...(workspaceName !== undefined ? { workspace: workspaceName } : {}),
      tags: ['failure', 'process'],
    });
    if (entry !== undefined) {
      void deps.store.flush();
    }
  };
  const onUnhandledRejection = (reason: unknown): void => {
    if (!deps.getSettings().captureProcessErrors) {
      return;
    }
    const workspaceName = workspace();
    const entry = deps.store.addError(reason, 'process', {
      details: 'Unhandled promise rejection in the extension host.',
      ...(workspaceName !== undefined ? { workspace: workspaceName } : {}),
      tags: ['failure', 'process', 'promise'],
    });
    if (entry !== undefined) {
      void deps.store.flush();
    }
  };
  process.on('uncaughtExceptionMonitor', onUncaught);
  process.on('unhandledRejection', onUnhandledRejection);
  disposables.push({
    dispose: (): void => {
      process.removeListener('uncaughtExceptionMonitor', onUncaught);
      process.removeListener('unhandledRejection', onUnhandledRejection);
    },
  });

  return {
    dispose: (): void => {
      for (const disposable of disposables) {
        disposable.dispose();
      }
    },
  };
}
