import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type * as vscode from 'vscode';
import { activateExtension, deactivateExtension } from '../../src/host/extensionHost';
import { __testing, resetTesting, Uri } from '../mocks/vscode';

let directory: string;
let context: vscode.ExtensionContext | undefined;

function createContext(directoryPath: string): vscode.ExtensionContext {
  return {
    subscriptions: [],
    extension: {
      id: 'RajatMalik.log-lens',
      packageJSON: { version: '1.1.0' },
    },
    extensionUri: Uri.file(process.cwd()),
    globalStorageUri: Uri.file(directoryPath),
  } as unknown as vscode.ExtensionContext;
}

async function cleanup(): Promise<void> {
  await deactivateExtension();
  for (const subscription of context?.subscriptions ?? []) {
    subscription.dispose();
  }
  context = undefined;
}

describe('extension activation', () => {
  beforeEach(async () => {
    await deactivateExtension();
    resetTesting();
    directory = await mkdtemp(join(tmpdir(), 'log-lens-activation-'));
    context = createContext(directory);
  });

  afterEach(async () => {
    await cleanup();
    await rm(directory, { recursive: true, force: true });
  });

  it('registers every command, the status bar, capture listeners, and the API', async () => {
    const api = await activateExtension(context!);
    expect(api.version).toBe('1.1.0');
    expect([...__testing.registeredCommands.keys()].sort()).toEqual(
      [
        'logLens.captureScreenshot',
        'logLens.clearLogs',
        'logLens.copyLogs',
        'logLens.emailLogs',
        'logLens.exportLogs',
        'logLens.generateDiagnosticsBundle',
        'logLens.openSettings',
        'logLens.refreshLogs',
        'logLens.showLogs',
      ].sort(),
    );
    expect(__testing.statusBarItems).toHaveLength(1);
    expect(__testing.statusBarItems[0]?.text).toContain('0 errors');
    expect(__testing.terminalListeners).toHaveLength(1);
    expect(__testing.taskListeners).toHaveLength(1);
    expect(__testing.serializers).toHaveLength(1);
    expect(api.getSources().map((source) => source.id)).toEqual(
      expect.arrayContaining(['log-lens', 'terminal', 'task', 'process']),
    );
  });

  it('adds API entries, updates the status bar, and posts a panel snapshot', async () => {
    const api = await activateExtension(context!);
    api.registerLogSource({ id: 'my-extension', label: 'My Extension' });
    const entry = api.addEntry({
      level: 'error',
      source: 'my-extension',
      message: 'Background sync failed',
      details: 'password=hunter2',
    });
    expect(entry).toBeDefined();
    expect(api.getStats().errors).toBe(1);
    expect(__testing.statusBarItems[0]?.text).toContain('1 error');

    const show = __testing.registeredCommands.get('logLens.showLogs');
    expect(show).toBeDefined();
    await show?.();
    expect(__testing.webviewPanels).toHaveLength(1);

    const panel = __testing.webviewPanels[0]!;
    expect(panel.webview.html).toContain('Content-Security-Policy');
    expect(panel.webview.html).toContain('webview.js');
    panel.fireMessage({ type: 'ready' });

    const snapshotMessage = panel.messages.find(
      (message) => (message as { type?: string }).type === 'snapshot',
    ) as { snapshot?: { entries: Array<{ message: string; details?: string }> } } | undefined;
    expect(snapshotMessage?.snapshot?.entries).toHaveLength(1);
    expect(snapshotMessage?.snapshot?.entries[0]?.message).toBe('Background sync failed');
    expect(snapshotMessage?.snapshot?.entries[0]?.details).toBe('password=[REDACTED]');
  });

  it('runs palette commands for settings, copy, email, and clear', async () => {
    const api = await activateExtension(context!);
    api.addEntry({ level: 'error', source: 'my-extension', message: 'Something failed' });

    await __testing.registeredCommands.get('logLens.openSettings')?.();
    expect(__testing.executedCommands).toContainEqual({
      command: 'workbench.action.openSettings',
      args: ['@ext:RajatMalik.log-lens'],
    });

    await __testing.registeredCommands.get('logLens.copyLogs')?.();
    expect(__testing.clipboardText).toContain('Something failed');

    await __testing.registeredCommands.get('logLens.emailLogs')?.();
    expect(__testing.openedExternal).toHaveLength(1);
    expect(__testing.openedExternal[0]?.startsWith('mailto:support@rajatmalik.dev?')).toBe(true);

    __testing.warningResponse = 'Clear Logs';
    await __testing.registeredCommands.get('logLens.clearLogs')?.();
    expect(api.getStats().total).toBe(0);
    expect(__testing.statusBarItems[0]?.text).toContain('0 errors');
  });

  it('blocks email and export commands in an untrusted workspace', async () => {
    __testing.trusted = false;
    const api = await activateExtension(context!);
    api.addEntry({ level: 'error', source: 'my-extension', message: 'Something failed' });

    await __testing.registeredCommands.get('logLens.emailLogs')?.();
    expect(__testing.openedExternal).toHaveLength(0);

    await __testing.registeredCommands.get('logLens.exportLogs')?.();
    expect(__testing.writtenFiles).toHaveLength(0);

    // Read-only access still works.
    await __testing.registeredCommands.get('logLens.showLogs')?.();
    expect(__testing.webviewPanels).toHaveLength(1);
  });
});
