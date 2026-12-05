import { describe, expect, it } from 'vitest';
import { ClearService } from '../../src/services/clearService';
import { CopyService } from '../../src/services/copyService';
import { DiagnosticsService } from '../../src/services/diagnosticsService';
import { EmailService } from '../../src/services/emailService';
import { ExportService } from '../../src/services/exportService';
import { ScreenshotService } from '../../src/services/screenshotService';
import type { ScreenshotSourcePort } from '../../src/core/types';
import {
  FakeClipboard,
  FakeFileSaver,
  FakeNotifier,
  FakeOpener,
  FakeTrustGate,
  makeEnvironment,
  makeSettings,
  makeStore,
  MemoryStorage,
  readText,
  tinyPng,
} from '../helpers/fakes';

const SECRET = 'ghp_abcdefghijklmnopqrstuvwxyz0123456789';

function setup() {
  const storage = new MemoryStorage();
  const store = makeStore(storage);
  store.add({
    level: 'error',
    source: 'terminal',
    message: `Build failed with token ${SECRET}`,
    details: 'password=hunter2',
    stack: 'Error: boom\n  at build.ts:1:1',
  });
  const saver = new FakeFileSaver();
  const notifier = new FakeNotifier();
  const opener = new FakeOpener();
  const clipboard = new FakeClipboard();
  const trust = new FakeTrustGate();
  const environment = makeEnvironment();
  let settingsOpened = 0;
  const services = {
    email: new EmailService({
      store,
      settings: makeSettings(),
      environment,
      trust,
      opener,
      notifier,
      clipboard,
      openSettings: async () => {
        settingsOpened += 1;
      },
    }),
    export: new ExportService({ store, environment, trust, saver, notifier }),
    screenshot: new ScreenshotService({
      source: { captureCurrentView: async () => tinyPng() },
      trust,
      saver,
      notifier,
    }),
    diagnostics: new DiagnosticsService({
      store,
      settings: makeSettings(),
      environment,
      trust,
      saver,
      notifier,
    }),
    clear: new ClearService({ store, trust, notifier }),
    copy: new CopyService({ store, clipboard, notifier }),
  };
  return {
    store,
    storage,
    saver,
    notifier,
    opener,
    clipboard,
    trust,
    environment,
    services,
    settingsOpened: () => settingsOpened,
  };
}

describe('email action', () => {
  it('opens a pre-filled mailto report with redacted content', async () => {
    const harness = setup();
    await expect(harness.services.email.emailLogs()).resolves.toBe(true);
    expect(harness.opener.urls).toHaveLength(1);
    const uri = harness.opener.urls[0]!;
    expect(uri.startsWith('mailto:support@example.com?')).toBe(true);
    const query = new URLSearchParams(uri.slice(uri.indexOf('?') + 1));
    expect(query.get('subject')).toContain('[Log Lens]');
    expect(query.get('subject')).toContain('example-workspace');
    const body = query.get('body') ?? '';
    expect(body).toContain('LOG LENS REPORT');
    expect(body).toContain('[REDACTED]');
    expect(body).not.toContain('hunter2');
    expect(body).not.toContain(SECRET);
    expect(body).toContain('No data was uploaded');
  });

  it('falls back to copying the report when the mail client cannot open', async () => {
    const harness = setup();
    harness.opener.result = false;
    harness.notifier.warnResult = 'Copy Report';
    await expect(harness.services.email.emailLogs()).resolves.toBe(false);
    expect(harness.clipboard.text).toContain('LOG LENS REPORT');
    expect(harness.clipboard.text).not.toContain('hunter2');
  });

  it('reports an invalid support email', async () => {
    const harness = setup();
    const service = new EmailService({
      store: harness.store,
      settings: makeSettings({ supportEmail: 'not-an-email' }),
      environment: harness.environment,
      trust: harness.trust,
      opener: harness.opener,
      notifier: harness.notifier,
      clipboard: harness.clipboard,
      openSettings: async () => undefined,
    });
    await expect(service.emailLogs()).resolves.toBe(false);
    expect(harness.notifier.calls.some((call) => call.kind === 'error')).toBe(true);
  });
});

describe('export action', () => {
  it('writes a complete .log report through showSaveDialog', async () => {
    const harness = setup();
    await expect(harness.services.export.exportLogs()).resolves.toBe('C:/tmp/report.log');
    expect(harness.saver.saveOptions).toHaveLength(1);
    expect(harness.saver.saveOptions[0]?.filters).toEqual({
      'Log files': ['log'],
      'Text files': ['txt'],
    });
    expect(harness.saver.saveOptions[0]?.defaultFileName).toMatch(/^log-lens-report-.*\.log$/);
    expect(harness.saver.writes).toHaveLength(1);
    const report = readText(harness.saver.writes[0]!.data);
    expect(report).toContain('LOG LENS REPORT');
    expect(report).toContain('Stack:');
    expect(report).toContain('[REDACTED]');
    expect(report).not.toContain('hunter2');
    expect(report).not.toContain(SECRET);
  });

  it('does not write when the save dialog is cancelled', async () => {
    const harness = setup();
    harness.saver.nextSave = undefined;
    await expect(harness.services.export.exportLogs()).resolves.toBeUndefined();
    expect(harness.saver.writes).toHaveLength(0);
  });
});

describe('screenshot action', () => {
  it('validates and writes a PNG locally', async () => {
    const harness = setup();
    harness.saver.nextSave = { path: 'C:/tmp/shot.png', label: 'shot.png' };
    await expect(harness.services.screenshot.capture()).resolves.toBe('C:/tmp/shot.png');
    expect(harness.saver.saveOptions[0]?.filters).toEqual({ 'PNG image': ['png'] });
    const bytes = harness.saver.writes[0]!.data;
    expect(Array.from(bytes.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(
      harness.notifier.calls.some((call) => call.message.includes('Nothing was uploaded')),
    ).toBe(true);
  });

  it('rejects data that is not a PNG', async () => {
    const source: ScreenshotSourcePort = {
      captureCurrentView: async () => ({
        dataUrl: 'data:image/jpeg;base64,abcd',
        width: 10,
        height: 10,
      }),
    };
    const harness = setup();
    const service = new ScreenshotService({
      source,
      trust: harness.trust,
      saver: harness.saver,
      notifier: harness.notifier,
    });
    await expect(service.capture()).rejects.toThrow('PNG');
    expect(harness.saver.writes).toHaveLength(0);
  });
});

describe('diagnostics bundle', () => {
  it('writes a ZIP with diagnostics, logs, and a readme', async () => {
    const harness = setup();
    harness.saver.nextSave = { path: 'C:/tmp/diag.zip', label: 'diag.zip' };
    await expect(harness.services.diagnostics.generateBundle()).resolves.toBe('C:/tmp/diag.zip');
    expect(harness.saver.saveOptions[0]?.filters).toEqual({ 'ZIP archive': ['zip'] });
    const bytes = harness.saver.writes[0]!.data;
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('PK\u0003\u0004');
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('diagnostics.json');
    expect(text).toContain('logs.log');
    expect(text).toContain('README.txt');
    expect(text).toContain('No data was uploaded');
    expect(text).not.toContain('hunter2');
    expect(text).not.toContain(SECRET);
  });
});

describe('clear and copy actions', () => {
  it('requires confirmation before clearing', async () => {
    const harness = setup();
    harness.notifier.confirmResult = false;
    await expect(harness.services.clear.clearLogs()).resolves.toBe(false);
    expect(harness.store.size).toBe(1);

    harness.notifier.confirmResult = true;
    await expect(harness.services.clear.clearLogs()).resolves.toBe(true);
    expect(harness.store.size).toBe(0);
  });

  it('copies filtered logs with redaction', async () => {
    const harness = setup();
    const count = await harness.services.copy.copyLogs({ levels: ['error'] });
    expect(count).toBe(1);
    expect(harness.clipboard.text).toContain('Log Lens logs');
    expect(harness.clipboard.text).toContain('ERROR terminal');
    expect(harness.clipboard.text).not.toContain('hunter2');
  });
});

describe('workspace trust', () => {
  it('blocks mutating actions in an untrusted workspace', async () => {
    const harness = setup();
    harness.trust.trusted = false;

    await expect(harness.services.email.emailLogs()).resolves.toBe(false);
    await expect(harness.services.export.exportLogs()).resolves.toBeUndefined();
    await expect(harness.services.screenshot.capture()).resolves.toBeUndefined();
    await expect(harness.services.diagnostics.generateBundle()).resolves.toBeUndefined();
    await expect(harness.services.clear.clearLogs()).resolves.toBe(false);

    expect(harness.opener.urls).toHaveLength(0);
    expect(harness.saver.saveOptions).toHaveLength(0);
    expect(harness.trust.denied).toEqual(
      expect.arrayContaining([
        'email logs',
        'export logs',
        'capture a logs screenshot',
        'generate a diagnostics bundle',
        'clear logs',
      ]),
    );
    expect(harness.store.size).toBe(1);
  });

  it('allows read-only copy in an untrusted workspace', async () => {
    const harness = setup();
    harness.trust.trusted = false;
    await expect(harness.services.copy.copyLogs()).resolves.toBe(1);
    expect(harness.clipboard.text).toContain('Build failed');
  });
});
