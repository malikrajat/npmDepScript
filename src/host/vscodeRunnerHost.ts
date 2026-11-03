import * as vscode from 'vscode';
import type {
  DisposableLike,
  RunnerShellIntegration,
  RunnerTerminalWithShell,
  ScriptRunnerHost,
} from '../core/scriptRunner';

export class VscodeRunnerHost implements ScriptRunnerHost {
  createTerminal(options: { name: string; cwdPath: string }): RunnerTerminalWithShell {
    return vscode.window.createTerminal({
      name: options.name,
      cwd: vscode.Uri.file(options.cwdPath),
      iconPath: new vscode.ThemeIcon('play'),
    }) as unknown as RunnerTerminalWithShell;
  }

  waitForShellIntegration(
    terminal: RunnerTerminalWithShell,
    timeoutMs: number,
  ): Promise<RunnerShellIntegration | undefined> {
    const vscodeTerminal = terminal as unknown as vscode.Terminal;

    if (vscodeTerminal.shellIntegration) {
      return Promise.resolve(vscodeTerminal.shellIntegration as unknown as RunnerShellIntegration);
    }

    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let listener: vscode.Disposable | undefined;

      const finish = (integration: vscode.TerminalShellIntegration | undefined): void => {
        if (timer) {
          clearTimeout(timer);
        }
        listener?.dispose();
        resolve(integration as unknown as RunnerShellIntegration | undefined);
      };

      listener = vscode.window.onDidChangeTerminalShellIntegration((event) => {
        if (event.terminal === vscodeTerminal) {
          finish(event.shellIntegration);
        }
      });

      timer = setTimeout(() => {
        finish(undefined);
      }, timeoutMs);
    });
  }

  onDidCloseTerminal(listener: (terminal: RunnerTerminalWithShell) => void): DisposableLike {
    return vscode.window.onDidCloseTerminal((terminal) => {
      listener(terminal as unknown as RunnerTerminalWithShell);
    });
  }

  async showWarning(message: string): Promise<void> {
    await vscode.window.showWarningMessage(message);
  }

  async showConfirm(message: string): Promise<boolean> {
    const choice = await vscode.window.showWarningMessage(message, { modal: true }, 'Run');
    return choice === 'Run';
  }

  async showError(message: string, action: string): Promise<boolean> {
    const choice = await vscode.window.showErrorMessage(message, action);
    return choice === action;
  }
}
