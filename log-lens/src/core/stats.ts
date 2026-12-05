import { isErrorLevel } from './levels';
import type { LogEntry, LogLevel, LogStats } from './types';

const ALL_LEVELS: readonly LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];

export function computeStats(entries: readonly LogEntry[]): LogStats {
  const byLevel = Object.fromEntries(ALL_LEVELS.map((level) => [level, 0])) as Record<
    LogLevel,
    number
  >;
  let lastErrorAt: number | undefined;
  for (const entry of entries) {
    byLevel[entry.level] += 1;
    if (isErrorLevel(entry.level) && (lastErrorAt === undefined || entry.timestamp > lastErrorAt)) {
      lastErrorAt = entry.timestamp;
    }
  }
  const errors = byLevel.error + byLevel.fatal;
  return {
    total: entries.length,
    byLevel,
    errors,
    warnings: byLevel.warn,
    ...(lastErrorAt !== undefined ? { lastErrorAt } : {}),
  };
}
