import { describe, expect, it } from 'vitest';
import { buildEmailBody, buildEmailSubject, buildTextReport } from '../../src/core/report';
import { computeStats } from '../../src/core/stats';
import type { EnvironmentInfo, LogEntry } from '../../src/core/types';

const environment: EnvironmentInfo = {
  appName: 'Visual Studio Code',
  extensionId: 'RajatMalik.log-lens',
  extensionVersion: '1.1.0',
  vscodeVersion: '1.95.0',
  nodeVersion: '20.18.0',
  os: 'Windows_NT 10.0.26100 (x64)',
  locale: 'en',
  workspaceName: 'demo-workspace',
  workspaceFolders: ['demo-workspace'],
  isTrusted: true,
};

const entries: LogEntry[] = [
  {
    id: '1',
    timestamp: 1_700_000_000_000,
    level: 'error',
    source: 'terminal',
    sourceLabel: 'Terminal failures',
    message: 'Build failed for apiKey=abcdef1234567890',
    details: 'password=hunter2',
    stack: 'Error: boom\n  at build.ts:1:1',
  },
  {
    id: '2',
    timestamp: 1_700_000_001_000,
    level: 'warn',
    source: 'task',
    message: 'Task was slow',
  },
];

const stats = computeStats(entries);

describe('buildTextReport', () => {
  it('produces a complete report with environment and entries', () => {
    const report = buildTextReport(entries, { environment, stats });
    expect(report).toContain('LOG LENS REPORT');
    expect(report).toContain('Extension: Log Lens 1.1.0');
    expect(report).toContain('VS Code: 1.95.0');
    expect(report).toContain('Workspace: demo-workspace');
    expect(report).toContain('Total: 2');
    expect(report).toContain('Errors: 1');
    expect(report).toContain('Stack:');
    expect(report).toContain('No data was uploaded');
  });

  it('redacts secrets even if an entry bypassed the store', () => {
    const report = buildTextReport(entries, { environment, stats });
    expect(report).not.toContain('hunter2');
    expect(report).not.toContain('abcdef1234567890');
    expect(report).toContain('[REDACTED]');
  });

  it('handles an empty result set', () => {
    const report = buildTextReport([], {
      environment,
      stats: computeStats([]),
      filter: { levels: ['error'] },
    });
    expect(report).toContain('No log entries matched this report.');
    expect(report).toContain('levels Error');
  });
});

describe('buildEmailBody', () => {
  it('includes a support greeting and report', () => {
    const body = buildEmailBody(entries, { environment, stats }, { maxCharacters: 12000 });
    expect(body).toContain('Hello Log Lens support,');
    expect(body).toContain('LOG LENS REPORT');
    expect(body).not.toContain('hunter2');
  });

  it('truncates long bodies with a clear note', () => {
    const body = buildEmailBody(entries, { environment, stats }, { maxCharacters: 500 });
    expect(body.length).toBeLessThanOrEqual(500);
    expect(body).toContain('Email body truncated by Log Lens');
  });
});

describe('buildEmailSubject', () => {
  it('summarizes error counts and workspace', () => {
    expect(buildEmailSubject(stats, environment)).toBe('[Log Lens] 1 error in demo-workspace');
  });

  it('marks filtered reports', () => {
    expect(buildEmailSubject(stats, environment, { levels: ['error'] })).toContain('(filtered)');
  });

  it('pluralizes errors', () => {
    const more = computeStats([...entries, { ...entries[0]!, id: '3' }]);
    expect(buildEmailSubject(more, environment)).toContain('2 errors');
  });
});
