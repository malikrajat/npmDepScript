import * as vscode from 'vscode';
import { LogLensApiImpl, type LogLensApi } from '../api';
import type { LogLensSettings } from '../core/types';
import { LOG_LENS_VIEW_TYPE } from '../shared/protocol';
import { ClearService } from '../services/clearService';
import { CopyService } from '../services/copyService';
import { DiagnosticsService } from '../services/diagnosticsService';
import { EmailService } from '../services/emailService';
import { ExportService } from '../services/exportService';
import { FileLogStorage, logStorePath } from '../services/fileLogStorage';
import { ScreenshotService } from '../services/screenshotService';
import { LogStore } from '../services/store';
import {
  VscodeClipboard,
  VscodeEnvironment,
  VscodeExternalOpener,
  VscodeFileSaver,
  VscodeNotifier,
  VscodeTrustGate,
} from './adapters';
import { registerBuiltInSources, registerCaptureListeners } from './capture';
import { CommandController } from './commands';
import { extensionVersion } from './extensionVersion';
import { LogPanel } from './logPanel';
import { readSettings, VscodeSettingsProvider } from './settings';
import { StatusBarController } from './statusBar';

interface ActiveExtension {
  readonly api: LogLensApi;
  readonly store: LogStore;
}

let active: ActiveExtension | undefined;

export async function activateExtension(context: vscode.ExtensionContext): Promise<LogLensApi> {
  if (active !== undefined) {
    return active.api;
  }

  const openLogSettings = async (): Promise<void> => {
    await vscode.commands.executeCommand(
      'workbench.action.openSettings',
      `@ext:${context.extension.id}`,
    );
  };
  const version = extensionVersion(context);
  const initialSettings = readSettings();
  const settings = new VscodeSettingsProvider();
  const environment = new VscodeEnvironment(context.extension.id, version);
  const trust = new VscodeTrustGate();
  const notifier = new VscodeNotifier();
  const saver = new VscodeFileSaver();
  const opener = new VscodeExternalOpener();
  const clipboard = new VscodeClipboard();

  const store = new LogStore({
    storage: new FileLogStorage(logStorePath(context.globalStorageUri.fsPath)),
    captureLevel: initialSettings.captureLevel,
    maxEntries: initialSettings.maxEntries,
    retentionDays: initialSettings.retentionDays,
    onError: (error: unknown): void => {
      console.error('[log-lens] storage error', error);
    },
  });
  await store.load();
  registerBuiltInSources(store);

  const copyService = new CopyService({ store, clipboard, notifier });
  const clearService = new ClearService({ store, trust, notifier });
  const emailService = new EmailService({
    store,
    settings,
    environment,
    trust,
    opener,
    notifier,
    clipboard,
    openSettings: openLogSettings,
  });
  const exportService = new ExportService({ store, environment, trust, saver, notifier });
  const diagnosticsService = new DiagnosticsService({
    store,
    settings,
    environment,
    trust,
    saver,
    notifier,
  });

  const panel = new LogPanel({
    context,
    store,
    settings,
    environment,
    trust,
    notifier,
    actions: {
      email: (filter) => emailService.emailLogs(filter),
      export: (filter) => exportService.exportLogs(filter),
      clear: () => clearService.clearLogs(),
      copy: (filter) => copyService.copyLogs(filter),
      copyText: (text) => copyService.copyText(text),
      openSettings: openLogSettings,
    },
  });

  const screenshotService = new ScreenshotService({
    source: panel,
    trust,
    saver,
    notifier,
  });
  panel.setScreenshotHandler(async () => {
    await screenshotService.capture();
  });

  const commandController = new CommandController({
    store,
    panel,
    environment,
    notifier,
    emailService,
    exportService,
    clearService,
    screenshotService,
    diagnosticsService,
    copyService,
    openSettings: openLogSettings,
  });
  commandController.register();

  const statusBar = new StatusBarController(store, initialSettings.statusBarEnabled);
  const capture = registerCaptureListeners({
    store,
    getSettings: () => settings.get(),
    getWorkspaceName: () => vscode.workspace.name,
  });

  const configSubscription = vscode.workspace.onDidChangeConfiguration((event) => {
    if (!event.affectsConfiguration('logLens')) {
      return;
    }
    const nextSettings: LogLensSettings = settings.get();
    store.configure({
      captureLevel: nextSettings.captureLevel,
      maxEntries: nextSettings.maxEntries,
      retentionDays: nextSettings.retentionDays,
    });
    statusBar.setEnabled(nextSettings.statusBarEnabled);
    panel.refreshSnapshot();
  });

  const retentionTimer = setInterval(
    () => {
      store.prune();
    },
    60 * 60 * 1000,
  );
  (retentionTimer as { unref?: () => void }).unref?.();

  const serializer = vscode.window.registerWebviewPanelSerializer(LOG_LENS_VIEW_TYPE, {
    deserializeWebviewPanel: async (webviewPanel: vscode.WebviewPanel): Promise<void> => {
      await panel.deserialize(webviewPanel);
    },
  });

  context.subscriptions.push(
    panel,
    statusBar,
    capture,
    commandController,
    configSubscription,
    serializer,
    {
      dispose: (): void => {
        clearInterval(retentionTimer);
      },
    },
  );

  store.add({
    level: 'info',
    source: 'log-lens',
    message: 'Log Lens activated',
    details: `Version ${version} on ${vscode.version}.`,
  });

  const api = new LogLensApiImpl({
    store,
    panel,
    emailService,
    exportService,
    environment,
    version,
  });

  active = { api, store };
  return api;
}

export async function deactivateExtension(): Promise<void> {
  const current = active;
  active = undefined;
  if (current !== undefined) {
    await current.store.dispose();
  }
}
