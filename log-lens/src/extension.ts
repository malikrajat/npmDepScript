import type * as vscode from 'vscode';
import type { LogLensApi } from './api';
import { activateExtension, deactivateExtension } from './host/extensionHost';

export function activate(context: vscode.ExtensionContext): Promise<LogLensApi> {
  return activateExtension(context);
}

export function deactivate(): Promise<void> {
  return deactivateExtension();
}
