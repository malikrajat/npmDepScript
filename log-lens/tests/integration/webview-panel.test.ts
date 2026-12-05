// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { computeStats } from '../../src/core/stats';
import type { LogEntry, LogLensSettings } from '../../src/core/types';
import { LogLensApp, type PersistedState } from '../../src/webview/app';
import type { PanelSnapshot, WebviewToHostMessage } from '../../src/shared/protocol';
import { DEFAULT_TEST_ENVIRONMENT, DEFAULT_TEST_SETTINGS } from '../helpers/fakes';

const ENTRIES: LogEntry[] = [
  {
    id: 'one',
    timestamp: Date.now() - 10_000,
    level: 'error',
    source: 'terminal',
    message: 'Build failed for token ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    details: 'password=hunter2',
    stack: 'Error: boom\n  at build.ts:1:1',
  },
  {
    id: 'two',
    timestamp: Date.now() - 5_000,
    level: 'warn',
    source: 'task',
    message: 'Deprecated dependency',
  },
];

function snapshot(settings: Partial<LogLensSettings> = {}): PanelSnapshot {
  return {
    entries: ENTRIES,
    stats: computeStats(ENTRIES),
    sources: [
      { id: 'terminal', label: 'Terminal failures' },
      { id: 'task', label: 'Task failures' },
    ],
    settings: { ...DEFAULT_TEST_SETTINGS, ...settings },
    environment: DEFAULT_TEST_ENVIRONMENT,
    extensionVersion: '1.1.0',
    trusted: true,
  };
}

function setup() {
  document.body.innerHTML = '<div id="root"></div>';
  const root = document.getElementById('root');
  if (root === null) {
    throw new Error('missing root');
  }
  const posted: WebviewToHostMessage[] = [];
  let persisted: PersistedState | undefined;
  const api = {
    postMessage: (message: unknown): void => {
      posted.push(message as WebviewToHostMessage);
    },
    getState: (): PersistedState | undefined => persisted,
    setState: (state: PersistedState): void => {
      persisted = state;
    },
  };
  const app = new LogLensApp(root, api);
  app.start();
  return { app, root, posted };
}

function sendSnapshot(payload: PanelSnapshot): void {
  window.dispatchEvent(
    new MessageEvent('message', { data: { type: 'snapshot', snapshot: payload } }),
  );
}

async function waitForDebounce(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 160));
}

describe('Log Lens webview', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('posts ready and renders a snapshot', () => {
    const harness = setup();
    expect(harness.posted[0]).toEqual({ type: 'ready' });
    sendSnapshot(snapshot());
    expect(harness.root.querySelectorAll('.entry')).toHaveLength(2);
    expect(harness.root.textContent).toContain('Build failed');
    expect(harness.root.textContent).toContain('Deprecated dependency');
    expect(harness.root.textContent).toContain('2 of 2 entries');
  });

  it('redacts secrets in the DOM and expanded details', () => {
    const harness = setup();
    sendSnapshot(snapshot());
    expect(harness.root.textContent).not.toContain('ghp_');
    expect(harness.root.textContent).not.toContain('hunter2');
    const summary = harness.root.querySelector('.entry-summary');
    summary?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(harness.root.textContent).toContain('[REDACTED]');
    expect(harness.root.querySelector('.entry-details')?.hasAttribute('hidden')).toBe(false);
  });

  it('filters by search and resets filters', async () => {
    const harness = setup();
    sendSnapshot(snapshot());
    const input = harness.root.querySelector<HTMLInputElement>('.search-input');
    expect(input).not.toBeNull();
    input!.value = 'deprecated';
    input!.dispatchEvent(new Event('input', { bubbles: true }));
    await waitForDebounce();
    expect(harness.root.querySelectorAll('.entry')).toHaveLength(1);
    expect(harness.root.textContent).toContain('1 of 2 entries');

    const reset = Array.from(harness.root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Reset filters'),
    );
    reset?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(harness.root.querySelectorAll('.entry')).toHaveLength(2);
  });

  it('filters by source', () => {
    const harness = setup();
    sendSnapshot(snapshot());
    const sourceButton = harness.root.querySelector<HTMLButtonElement>('.source-button');
    sourceButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const checkbox = harness.root.querySelector<HTMLInputElement>('.source-option input');
    expect(checkbox).not.toBeNull();
    checkbox!.checked = true;
    checkbox!.dispatchEvent(new Event('change', { bubbles: true }));
    const entries = harness.root.querySelectorAll('.entry');
    expect(entries).toHaveLength(1);
    expect(harness.root.textContent).toContain('1 of 2 entries');
  });

  it('sends filtered email and export requests', () => {
    const harness = setup();
    sendSnapshot(snapshot());
    const buttons = Array.from(
      harness.root.querySelectorAll<HTMLButtonElement>('.toolbar-actions .button'),
    );
    const email = buttons.find((button) => button.textContent?.includes('Email'));
    email?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(harness.posted.at(-1)).toEqual({ type: 'email', filter: {} });

    const exportButton = buttons.find((button) => button.textContent?.includes('Export'));
    exportButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(harness.posted.at(-1)).toEqual({ type: 'export', filter: {} });
  });

  it('copies an individual entry with redaction', () => {
    const harness = setup();
    sendSnapshot(snapshot());
    const summary = harness.root.querySelector('.entry-summary');
    summary?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const copy = Array.from(harness.root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Copy entry'),
    );
    copy?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const message = harness.posted.at(-1);
    expect(message?.type).toBe('copyText');
    if (message?.type === 'copyText') {
      expect(message.text).toContain('ERROR Terminal failures: Build failed');
      expect(message.text).toContain('[REDACTED]');
      expect(message.text).not.toContain('ghp_');
    }
  });

  it('shows a trust banner and disables mutating actions in untrusted workspaces', () => {
    const harness = setup();
    sendSnapshot({ ...snapshot(), trusted: false });
    const banner = harness.root.querySelector<HTMLElement>('.trust-banner');
    expect(banner?.hidden).toBe(false);
    const buttons = Array.from(
      harness.root.querySelectorAll<HTMLButtonElement>('.toolbar-actions .button'),
    );
    expect(buttons.find((button) => button.textContent?.includes('Email'))?.disabled).toBe(true);
    expect(buttons.find((button) => button.textContent?.includes('Export'))?.disabled).toBe(true);
  });

  it('reports a screenshot renderer failure instead of crashing', () => {
    const harness = setup();
    sendSnapshot(snapshot());
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'requestScreenshot', requestId: 'shot-1' },
      }),
    );
    const message = harness.posted.at(-1);
    expect(message?.type).toBe('screenshotError');
    spy.mockRestore();
  });

  it('renders notices from the host', () => {
    const harness = setup();
    sendSnapshot(snapshot());
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'notice', tone: 'warn', message: 'Something happened' },
      }),
    );
    expect(harness.root.querySelector('.toast')?.textContent).toContain('Something happened');
  });
});
