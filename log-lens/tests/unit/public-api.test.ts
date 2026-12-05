import type { LogLensApi as PublicLogLensApi } from '../../api';
import { describe, expect, it } from 'vitest';
import { LogLensApiImpl } from '../../src/api';
import type { LogPanel } from '../../src/host/logPanel';
import type { EmailService } from '../../src/services/emailService';
import type { ExportService } from '../../src/services/exportService';
import { makeEnvironment, makeStore, MemoryStorage } from '../helpers/fakes';

describe('published API types', () => {
  it('keeps LogLensApiImpl assignable to api.d.ts', async () => {
    const store = makeStore(new MemoryStorage());
    const panel = { show: async (): Promise<void> => undefined } as unknown as LogPanel;
    const emailService = {
      emailLogs: async (): Promise<boolean> => true,
    } as unknown as EmailService;
    const exportService = {
      exportLogs: async (): Promise<string | undefined> => undefined,
    } as unknown as ExportService;

    const implementation = new LogLensApiImpl({
      store,
      panel,
      emailService,
      exportService,
      environment: makeEnvironment(),
      version: '1.1.0',
    });
    const published: PublicLogLensApi = implementation;

    expect(published.version).toBe('1.1.0');
    expect(published.getStats().total).toBe(0);
    await expect(published.showLogs()).resolves.toBeUndefined();
  });
});
