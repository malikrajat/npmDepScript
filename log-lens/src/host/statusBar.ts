import * as vscode from 'vscode';
import type { LogStore } from '../services/store';

export class StatusBarController implements vscode.Disposable {
  private item: vscode.StatusBarItem | undefined;
  private subscription: vscode.Disposable | undefined;
  private enabled: boolean;

  constructor(
    private readonly store: LogStore,
    enabled: boolean,
  ) {
    this.enabled = enabled;
    this.subscription = this.store.onDidChangeLogs(() => this.update());
    this.setEnabled(enabled);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.item?.hide();
      return;
    }
    if (this.item === undefined) {
      this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
      this.item.name = 'Log Lens';
      this.item.command = 'logLens.showLogs';
    }
    this.item.show();
    this.update();
  }

  update(): void {
    if (!this.enabled || this.item === undefined) {
      return;
    }
    const stats = this.store.getStats();
    const errors = stats.errors;
    const countText = `${errors} ${errors === 1 ? 'error' : 'errors'}`;
    this.item.text = errors > 0 ? `$(error) ${countText}` : `$(check) ${countText}`;
    this.item.backgroundColor =
      errors > 0 ? new vscode.ThemeColor('statusBarItem.errorBackground') : undefined;
    this.item.tooltip = [
      'Log Lens',
      `${countText} captured`,
      `${stats.warnings} ${stats.warnings === 1 ? 'warning' : 'warnings'}`,
      `${stats.total} total ${stats.total === 1 ? 'entry' : 'entries'}`,
      '',
      'Click to open the Log Lens panel.',
    ].join('\n');
    this.item.accessibilityInformation = {
      label: `Log Lens, ${countText}. Click to open logs.`,
    };
  }

  dispose(): void {
    this.subscription?.dispose();
    this.item?.dispose();
    this.item = undefined;
  }
}
