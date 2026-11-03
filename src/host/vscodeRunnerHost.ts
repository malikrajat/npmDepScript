import * as vscode from 'vscode';
import type {
  DisposableLike,
  RunnerShellIntegration,
  RunnerTerminalWithShell,
  ScriptRunnerHost,
} from '../core/scriptRunner';
import type { Diagnostics } from './diagnostics';

export class VscodeRunnerHost implements ScriptRunnerHost {
  constructor(private readonly diagnostics: Diagnostics) {}

  createTerminal(options: { name: string; cwdPath: string }): RunnerTerminalWithShell {
    this.diagnostics.info('terminal', `Created terminal ${options.name}`);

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

        if (!integration) {
          this.diagnostics.warn(
            'terminal',
            `Shell integration was unavailable for ${vscodeTerminal.name}; exit status cannot be tracked`,
          );
        }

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
    this.diagnostics.warn('ui', message);
    const choice = await vscode.window.showWarningMessage(
      message,
      'Download diagnostics',
      'Email support',
    );

    if (choice === 'Download diagnostics') {
      await this.diagnostics.download();
    } else if (choice === 'Email support') {
      await this.diagnostics.emailSupport();
    }
  }

  async showConfirm(message: string): Promise<boolean> {
    this.diagnostics.info('ui', 'Waiting for run confirmation');
    const choice = await vscode.window.showWarningMessage(message, { modal: true }, 'Run');
    return choice === 'Run';
  }

  async showError(message: string, action: string): Promise<boolean> {
    this.diagnostics.error('ui', message);
    const choice = await vscode.window.showErrorMessage(
      message,
      action,
      'Download diagnostics',
      'Email support',
    );

    if (choice === 'Download diagnostics') {
      await this.diagnostics.download();
      return false;
    }

    if (choice === 'Email support') {
      await this.diagnostics.emailSupport();
      return false;
    }

    return choice === action;
  }
}
