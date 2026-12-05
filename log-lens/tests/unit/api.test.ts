import { describe, expect, it } from 'vitest';
import { LogLensApiImpl } from '../../src/api';
import type { LogPanel } from '../../src/host/logPanel';
import type { EmailService } from '../../src/services/emailService';
import type { ExportService } from '../../src/services/exportService';
import { makeEnvironment, makeStore, MemoryStorage } from '../helpers/fakes';

function createApi() {
  const storage = new MemoryStorage();
  const store = makeStore(storage);
  let shown = 0;
  const emails: unknown[] = [];
  const exports: unknown[] = [];
  const panel = {
    show: async (): Promise<void> => {
      shown += 1;
    },
  } as unknown as LogPanel;
  const emailService = {
    emailLogs: async (filter: unknown): Promise<boolean> => {
      emails.push(filter);
      return true;
    },
  } as unknown as EmailService;
  const exportService = {
    exportLogs: async (filter: unknown): Promise<string | undefined> => {
      exports.push(filter);
      return 'report.log';
    },
  } as unknown as ExportService;
  const api = new LogLensApiImpl({
    store,
    panel,
    emailService,
    exportService,
    environment: makeEnvironment(),
    version: '1.1.0',
  });
  return { api, store, storage, emails, exports, shown: () => shown };
}

describe('LogLensApi', () => {
  it('exposes the version and forwards panel/email/export actions', async () => {
    const harness = createApi();
    expect(harness.api.version).toBe('1.1.0');
    await harness.api.showLogs();
    expect(harness.shown()).toBe(1);
    await expect(harness.api.emailLogs({ levels: ['error'] })).resolves.toBe(true);
    await expect(harness.api.exportLogs({ search: 'boom' })).resolves.toBe('report.log');
    expect(harness.emails).toEqual([{ levels: ['error'] }]);
    expect(harness.exports).toEqual([{ search: 'boom' }]);
  });

  it('registers and disposes sources', () => {
    const harness = createApi();
    const subscription = harness.api.registerLogSource({
      id: 'my-extension',
      label: 'My Extension',
      extensionId: 'publisher.my-extension',
    });
    expect(harness.api.getSources()).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'my-extension' })]),
    );
    subscription.dispose();
    expect(harness.api.getSources().some((source) => source.id === 'my-extension')).toBe(false);
  });

  it('respects the capture level for API entries', () => {
    const harness = createApi();
    expect(
      harness.api.addEntry({ level: 'warn', source: 'my-extension', message: 'warned' }),
    ).toBeUndefined();
    expect(
      harness.api.addEntry({ level: 'error', source: 'my-extension', message: 'failed' }),
    ).toBeDefined();

    harness.store.configure({ captureLevel: 'warn' });
    expect(
      harness.api.addEntry({ level: 'warn', source: 'my-extension', message: 'warned' }),
    ).toBeDefined();
    expect(harness.api.getStats().errors).toBe(1);
    expect(harness.api.getStats().warnings).toBe(1);
  });

  it('captures errors with workspace context', () => {
    const harness = createApi();
    const entry = harness.api.captureError(new Error('boom'), { source: 'my-extension' });
    expect(entry?.level).toBe('error');
    expect(entry?.message).toBe('boom');
    expect(entry?.workspace).toBe('example-workspace');
    expect(entry?.stack).toContain('boom');
  });

  it('provides a source-bound logger', () => {
    const harness = createApi();
    harness.store.configure({ captureLevel: 'info' });
    const logger = harness.api.createLogger('my-extension', 'publisher.my-extension');
    logger.info('started');
    logger.error('failed', new Error('boom'), 'during sync');
    const entries = harness.api.getEntries();
    expect(entries).toHaveLength(2);
    expect(entries[0]?.level).toBe('error');
    expect(entries[0]?.details).toContain('during sync');
    expect(entries[1]?.extensionId).toBe('publisher.my-extension');
  });

  it('emits change events', () => {
    const harness = createApi();
    const events: string[] = [];
    const subscription = harness.api.onDidChangeLogs((event) => {
      events.push(event.type);
    });
    harness.api.addEntry({ level: 'error', source: 'my-extension', message: 'failed' });
    subscription.dispose();
    harness.api.addEntry({ level: 'error', source: 'my-extension', message: 'ignored' });
    expect(events).toContain('added');
    expect(events.filter((type) => type === 'added')).toHaveLength(1);
  });
});
