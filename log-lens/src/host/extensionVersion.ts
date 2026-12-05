import type * as vscode from 'vscode';

export function extensionVersion(context: vscode.ExtensionContext): string {
  const packageJson: unknown = context.extension.packageJSON;
  if (typeof packageJson === 'object' && packageJson !== null) {
    const version = (packageJson as { version?: unknown }).version;
    if (typeof version === 'string' && version.length > 0) {
      return version;
    }
  }
  return '1.1.0';
}
