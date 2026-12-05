import { describe, expect, it } from 'vitest';
import {
  applyFilters,
  describeFilter,
  describeTimeRange,
  formatEntriesAsText,
  formatEntryAsText,
  isFilterActive,
  sinceForRange,
} from '../../src/core/filters';
import type { LogEntry } from '../../src/core/types';

const entries: LogEntry[] = [
  {
    id: '1',
    timestamp: 1_700_000_000_000,
    level: 'error',
    source: 'terminal',
    message: 'Build failed',
    details: 'exit code 1',
    stack: 'Error: boom\n  at build.ts:1:1',
    tags: ['failure'],
  },
  {
    id: '2',
    timestamp: 1_700_000_050_000,
    level: 'warn',
    source: 'task',
    message: 'Deprecated dependency',
  },
  {
    id: '3',
    timestamp: 1_700_000_100_000,
    level: 'info',
    source: 'log-lens',
    message: 'Activated',
  },
];

describe('applyFilters', () => {
  it('returns every entry with an empty filter', () => {
    expect(applyFilters(entries)).toHaveLength(3);
  });

  it('filters by level', () => {
    expect(applyFilters(entries, { levels: ['error', 'fatal'] })).toHaveLength(1);
    expect(applyFilters(entries, { levels: [] })).toHaveLength(3);
  });

  it('filters by source', () => {
    expect(applyFilters(entries, { sources: ['task'] })).toEqual([entries[1]]);
  });

  it('filters by search across stacks and details', () => {
    expect(applyFilters(entries, { search: 'BUILD.TS' })).toEqual([entries[0]]);
    expect(applyFilters(entries, { search: 'exit code' })).toEqual([entries[0]]);
    expect(applyFilters(entries, { search: 'missing' })).toEqual([]);
  });

  it('filters by time range', () => {
    expect(applyFilters(entries, { since: 1_700_000_075_000 })).toEqual([entries[2]]);
    expect(applyFilters(entries, { until: 1_700_000_010_000 })).toEqual([entries[0]]);
  });
});

describe('filter descriptions', () => {
  it('describes active filters', () => {
    const description = describeFilter({
      search: 'boom',
      levels: ['error'],
      sources: ['terminal'],
      since: 1_700_000_000_000,
    });
    expect(description).toContain('search "boom"');
    expect(description).toContain('levels Error');
    expect(description).toContain('sources terminal');
    expect(description).toContain('since');
  });

  it('reports when no filters are active', () => {
    expect(isFilterActive({})).toBe(false);
    expect(isFilterActive({ search: '  ' })).toBe(false);
    expect(isFilterActive({ levels: ['error'] })).toBe(true);
    expect(describeFilter({})).toBe('All entries');
  });

  it('computes and names time ranges', () => {
    expect(sinceForRange('all', 1000)).toBeUndefined();
    expect(sinceForRange('1h', 3_600_000)).toBe(0);
    expect(describeTimeRange('24h')).toBe('Last 24 hours');
  });
});

describe('entry formatting', () => {
  it('formats one entry with details and stack', () => {
    const text = formatEntryAsText(entries[0]!);
    expect(text).toContain('ERROR terminal: Build failed');
    expect(text).toContain('Details:');
    expect(text).toContain('Stack:');
  });

  it('formats a collection with a title and filter', () => {
    const text = formatEntriesAsText(entries, {
      title: 'Visible logs',
      filter: { levels: ['error', 'warn'] },
    });
    expect(text).toContain('Visible logs');
    expect(text).toContain('Filter: levels Error, Warning');
    expect(text).toContain('Entries: 3');
  });
});
