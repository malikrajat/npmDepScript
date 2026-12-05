import { levelLabel } from './levels';
import type { LogEntry, LogFilter, LogSource } from './types';

export type TimeRange = 'all' | '15m' | '1h' | '6h' | '24h' | '7d' | '30d';

const RANGE_MILLISECONDS: Readonly<Record<Exclude<TimeRange, 'all'>, number>> = {
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

export function sinceForRange(range: TimeRange, now = Date.now()): number | undefined {
  return range === 'all' ? undefined : now - RANGE_MILLISECONDS[range];
}

export function describeTimeRange(range: TimeRange): string {
  switch (range) {
    case 'all':
      return 'All time';
    case '15m':
      return 'Last 15 minutes';
    case '1h':
      return 'Last hour';
    case '6h':
      return 'Last 6 hours';
    case '24h':
      return 'Last 24 hours';
    case '7d':
      return 'Last 7 days';
    case '30d':
      return 'Last 30 days';
  }
}

export function sourceLabel(sourceId: string, sources?: readonly LogSource[]): string {
  return sources?.find((source) => source.id === sourceId)?.label ?? sourceId;
}

export function applyFilters(entries: readonly LogEntry[], filter: LogFilter = {}): LogEntry[] {
  const search = filter.search?.trim().toLowerCase();
  const levels = filter.levels !== undefined && filter.levels.length > 0;
  const sources = filter.sources !== undefined && filter.sources.length > 0;
  const levelSet = new Set(filter.levels ?? []);
  const sourceSet = new Set(filter.sources ?? []);

  return entries.filter((entry) => {
    if (levels && !levelSet.has(entry.level)) {
      return false;
    }
    if (sources && !sourceSet.has(entry.source)) {
      return false;
    }
    if (filter.since !== undefined && entry.timestamp < filter.since) {
      return false;
    }
    if (filter.until !== undefined && entry.timestamp > filter.until) {
      return false;
    }
    if (search !== undefined && search.length > 0) {
      const haystack = [
        entry.message,
        entry.details,
        entry.stack,
        entry.source,
        entry.sourceLabel,
        entry.code,
        entry.workspace,
        entry.file,
        ...(entry.tags ?? []),
      ]
        .filter((part): part is string => typeof part === 'string')
        .join('\n')
        .toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }
    return true;
  });
}

export function isFilterActive(filter: LogFilter): boolean {
  return (
    (filter.search !== undefined && filter.search.trim().length > 0) ||
    (filter.levels !== undefined && filter.levels.length > 0) ||
    (filter.sources !== undefined && filter.sources.length > 0) ||
    filter.since !== undefined ||
    filter.until !== undefined
  );
}

export function describeFilter(filter: LogFilter = {}): string {
  const parts: string[] = [];
  if (filter.search !== undefined && filter.search.trim().length > 0) {
    parts.push(`search "${filter.search.trim()}"`);
  }
  if (filter.levels !== undefined && filter.levels.length > 0) {
    parts.push(`levels ${filter.levels.map(levelLabel).join(', ')}`);
  }
  if (filter.sources !== undefined && filter.sources.length > 0) {
    parts.push(`sources ${filter.sources.join(', ')}`);
  }
  if (filter.since !== undefined) {
    parts.push(`since ${new Date(filter.since).toISOString()}`);
  }
  if (filter.until !== undefined) {
    parts.push(`until ${new Date(filter.until).toISOString()}`);
  }
  return parts.length === 0 ? 'All entries' : parts.join('; ');
}

export function formatEntryAsText(entry: LogEntry, sources?: readonly LogSource[]): string {
  const lines: string[] = [
    `[${new Date(entry.timestamp).toISOString()}] ${entry.level.toUpperCase()} ${sourceLabel(entry.source, sources)}: ${entry.message}`,
  ];
  if (entry.code !== undefined) {
    lines.push(`Code: ${entry.code}`);
  }
  if (entry.file !== undefined) {
    const location =
      entry.line !== undefined
        ? `${entry.file}:${entry.line}${entry.column !== undefined ? `:${entry.column}` : ''}`
        : entry.file;
    lines.push(`Location: ${location}`);
  }
  if (entry.workspace !== undefined) {
    lines.push(`Workspace: ${entry.workspace}`);
  }
  if (entry.tags !== undefined && entry.tags.length > 0) {
    lines.push(`Tags: ${entry.tags.join(', ')}`);
  }
  if (entry.details !== undefined) {
    lines.push('Details:', entry.details);
  }
  if (entry.stack !== undefined) {
    lines.push('Stack:', entry.stack);
  }
  return lines.join('\n');
}

export function formatEntriesAsText(
  entries: readonly LogEntry[],
  options: {
    readonly title?: string;
    readonly filter?: LogFilter;
    readonly sources?: readonly LogSource[];
  } = {},
): string {
  const lines: string[] = [];
  if (options.title !== undefined) {
    lines.push(options.title, '='.repeat(options.title.length), '');
  }
  if (options.filter !== undefined) {
    lines.push(`Filter: ${describeFilter(options.filter)}`, '');
  }
  lines.push(`Entries: ${entries.length}`, '');
  for (const entry of entries) {
    lines.push(formatEntryAsText(entry, options.sources), '');
  }
  return lines.join('\n').trimEnd();
}
