import * as vscode from 'vscode';
import type { EnvironmentPort, NotifierPort } from '../core/types';
import type { ClearService } from '../services/clearService';
import type { CopyService } from '../services/copyService';
import type { DiagnosticsService } from '../services/diagnosticsService';
import type { EmailService } from '../services/emailService';
import type { ExportService } from '../services/exportService';
import type { LogStore } from '../services/store';
import type { ScreenshotService } from '../services/screenshotService';
import type { LogPanel } from './logPanel';

export interface CommandControllerDeps {
  readonly store: LogStore;
  readonly panel: LogPanel;
  readonly environment: EnvironmentPort;
  readonly notifier: NotifierPort;
  readonly emailService: EmailService;
  readonly exportService: ExportService;
  readonly clearService: ClearService;
  readonly screenshotService: ScreenshotService;
  readonly diagnosticsService: DiagnosticsService;
  readonly copyService: CopyService;
  readonly openSettings: () => Promise<void>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class CommandController implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[] = [];

  constructor(private readonly deps: CommandControllerDeps) {}

  register(): readonly vscode.Disposable[] {
    this.disposables.push(
      this.registerCommand('logLens.showLogs', async () => {
        await this.deps.panel.show();
      }),
      this.registerCommand('logLens.emailLogs', async () => {
        await this.deps.emailService.emailLogs();
      }),
      this.registerCommand('logLens.exportLogs', async () => {
        await this.deps.exportService.exportLogs();
      }),
      this.registerCommand('logLens.clearLogs', async () => {
        await this.deps.clearService.clearLogs();
      }),
      this.registerCommand('logLens.captureScreenshot', async () => {
        await this.deps.screenshotService.capture();
      }),
      this.registerCommand('logLens.generateDiagnosticsBundle', async () => {
        await this.deps.diagnosticsService.generateBundle();
      }),
      this.registerCommand('logLens.openSettings', async () => {
        await this.deps.openSettings();
      }),
      this.registerCommand('logLens.refreshLogs', async () => {
        await this.deps.store.reload();
        const stats = this.deps.store.getStats();
        this.deps.panel.refreshSnapshot();
        await this.deps.notifier.info(
          `Log Lens reloaded ${stats.total} ${stats.total === 1 ? 'entry' : 'entries'}.`,
        );
      }),
      this.registerCommand('logLens.copyLogs', async () => {
        await this.deps.copyService.copyLogs();
      }),
    );
    return this.disposables;
  }

  dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
  }

  private registerCommand(command: string, handler: () => Promise<void>): vscode.Disposable {
    return vscode.commands.registerCommand(command, async () => {
      try {
        await handler();
      } catch (error) {
        const message = errorMessage(error);
        const workspace = this.deps.environment.get().workspaceName;
        this.deps.store.addError(error, 'log-lens', {
          message: `Log Lens command failed (${command}): ${message}`,
          ...(workspace !== undefined ? { workspace } : {}),
        });
        const action = await this.deps.notifier.error(`Log Lens: ${message}`, ['Show Logs']);
        if (action === 'Show Logs') {
          await this.deps.panel.show();
        }
      }
    });
  }
}
