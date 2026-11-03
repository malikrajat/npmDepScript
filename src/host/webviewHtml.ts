import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import * as vscode from 'vscode';
import type { WebviewSurface } from '../shared/types';

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function webviewLocalResourceRoots(extensionUri: vscode.Uri): vscode.Uri[] {
  return [
    vscode.Uri.joinPath(extensionUri, 'dist', 'webview'),
    vscode.Uri.joinPath(extensionUri, 'media'),
  ];
}

export function buildWebviewHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  surface: WebviewSurface,
): string {
  const webviewRoot = vscode.Uri.joinPath(extensionUri, 'dist', 'webview');
  const scriptPath = vscode.Uri.joinPath(webviewRoot, 'main.js');
  const stylePath = vscode.Uri.joinPath(webviewRoot, 'main.css');
  const nonce = randomBytes(16).toString('base64');

  if (!existsSync(scriptPath.fsPath) || !existsSync(stylePath.fsPath)) {
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>npmDepScript</title>
  </head>
  <body data-surface="${surface}">
    <p>Webview files are missing. Run <code>pnpm build</code> and reload the window.</p>
  </body>
</html>`;
  }

  const scriptUri = escapeAttribute(webview.asWebviewUri(scriptPath).toString());
  const styleUri = escapeAttribute(webview.asWebviewUri(stylePath).toString());
  const contentSecurityPolicy = [
    "default-src 'none'",
    `img-src ${webview.cspSource} data:`,
    `style-src ${webview.cspSource}`,
    `font-src ${webview.cspSource}`,
    `script-src 'nonce-${nonce}'`,
  ].join('; ');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}" />
    <title>npmDepScript</title>
    <link rel="stylesheet" href="${styleUri}" />
  </head>
  <body data-surface="${surface}">
    <div id="app"></div>
    <script nonce="${nonce}" type="module" src="${scriptUri}"></script>
  </body>
</html>`;
}
