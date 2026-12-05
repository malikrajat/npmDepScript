import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileLogStorage, logStorePath } from '../../src/services/fileLogStorage';
import { LogStore } from '../../src/services/store';

const DAY = 24 * 60 * 60 * 1000;

describe('log lifecycle with real file storage', () => {
  let directory: string;
  let filePath: string;
  let clock: number;
  let sequence: number;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'log-lens-test-'));
    filePath = logStorePath(directory);
    clock = Date.UTC(2026, 0, 1, 12, 0, 0);
    sequence = 0;
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  function createStore(options: { maxEntries?: number; retentionDays?: number } = {}): LogStore {
    return new LogStore({
      storage: new FileLogStorage(filePath),
      captureLevel: 'error',
      maxEntries: options.maxEntries ?? 2000,
      retentionDays: options.retentionDays ?? 30,
      now: () => clock,
      createId: () => `entry-${++sequence}`,
      onError: () => undefined,
    });
  }

  it('persists entries across restarts and redacts secrets before writing', async () => {
    const store = createStore();
    await store.load();
    store.add({
      level: 'error',
      source: 'terminal',
      message: 'Command failed with token ghp_abcdefghijklmnopqrstuvwxyz0123456789',
      details: 'password=hunter2',
      stack: 'Error: boom',
    });
    store.add({ level: 'warn', source: 'task', message: 'filtered warning' });
    await store.flush();
    await store.dispose();

    const raw = await readFile(filePath, 'utf8');
    expect(raw).not.toContain('ghp_');
    expect(raw).not.toContain('hunter2');
    expect(raw).toContain('[REDACTED]');

    const restarted = createStore();
    await restarted.load();
    expect(restarted.getAllEntries()).toHaveLength(1);
    expect(restarted.getAllEntries()[0]?.message).toContain('Command failed');
    expect(restarted.getStats().errors).toBe(1);
    await restarted.dispose();
  });

  it('trims the oldest entries when the maximum is exceeded', async () => {
    const store = createStore({ maxEntries: 2 });
    await store.load();
    store.add({ level: 'error', source: 'a', message: 'one' });
    clock += 1;
    store.add({ level: 'error', source: 'a', message: 'two' });
    clock += 1;
    store.add({ level: 'error', source: 'a', message: 'three' });

    expect(store.getAllEntries().map((entry) => entry.message)).toEqual(['three', 'two']);
    await store.dispose();
  });

  it('prunes entries outside the retention window', async () => {
    const store = createStore({ retentionDays: 2 });
    await store.load();
    store.add({
      level: 'error',
      source: 'a',
      message: 'old',
      timestamp: clock - 3 * DAY,
    });
    store.add({ level: 'error', source: 'a', message: 'new', timestamp: clock });

    expect(store.prune(clock)).toBe(true);
    expect(store.getAllEntries().map((entry) => entry.message)).toEqual(['new']);
    await store.dispose();
  });

  it('quarantines a corrupt store and starts clean', async () => {
    await writeFile(filePath, '{ not valid json', 'utf8');
    const store = createStore();
    await store.load();
    expect(store.size).toBe(0);
    expect(existsSync(filePath)).toBe(false);
    const files = await readFile(filePath, 'utf8').catch(() => undefined);
    expect(files).toBeUndefined();
    await store.dispose();
  });

  it('reloads the persisted file and supports clearing', async () => {
    const store = createStore();
    await store.load();
    store.add({ level: 'error', source: 'a', message: 'before clear' });
    await store.flush();
    expect(store.size).toBe(1);

    expect(store.clear()).toBe(true);
    await store.flush();
    expect(store.size).toBe(0);

    store.add({ level: 'error', source: 'a', message: 'after clear' });
    await store.flush();
    await store.reload();
    expect(store.getAllEntries().map((entry) => entry.message)).toEqual(['after clear']);
    await store.dispose();
  });

  it('captures levels at or above the configured threshold', async () => {
    const store = createStore();
    await store.load();
    expect(store.add({ level: 'warn', source: 'a', message: 'warn' })).toBeUndefined();
    store.configure({ captureLevel: 'warn' });
    expect(store.add({ level: 'warn', source: 'a', message: 'warn' })).toBeDefined();
    expect(store.add({ level: 'info', source: 'a', message: 'info' })).toBeUndefined();
    await store.dispose();
  });
});
