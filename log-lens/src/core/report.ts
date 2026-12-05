import { describeFilter, formatEntryAsText } from './filters';
import { redactSecrets } from './redaction';
import type { EnvironmentInfo, LogEntry, LogFilter, LogSource, LogStats } from './types';

export interface ReportContext {
  readonly environment: EnvironmentInfo;
  readonly stats: LogStats;
  readonly filter?: LogFilter;
  readonly sources?: readonly LogSource[];
  readonly now?: number;
}

function environmentLines(environment: EnvironmentInfo): string[] {
  return [
    `Extension: Log Lens ${environment.extensionVersion} (${environment.extensionId})`,
    `VS Code: ${environment.vscodeVersion}`,
    `Node.js: ${environment.nodeVersion}`,
    `OS: ${environment.os}`,
    `Locale: ${environment.locale}`,
    `Workspace: ${environment.workspaceName ?? '(none)'}`,
    `Workspace folders: ${
      environment.workspaceFolders.length > 0 ? environment.workspaceFolders.join(', ') : '(none)'
    }`,
    `Workspace trusted: ${environment.isTrusted ? 'yes' : 'no'}`,
    ...(environment.remoteName !== undefined ? [`Remote: ${environment.remoteName}`] : []),
  ];
}

function statsLines(stats: LogStats): string[] {
  return [
    `Total: ${stats.total}`,
    `Errors: ${stats.errors}`,
    `Warnings: ${stats.warnings}`,
    `Trace: ${stats.byLevel.trace}  Debug: ${stats.byLevel.debug}  Info: ${stats.byLevel.info}  Warn: ${stats.byLevel.warn}  Error: ${stats.byLevel.error}  Fatal: ${stats.byLevel.fatal}`,
    `Last error: ${
      stats.lastErrorAt !== undefined ? new Date(stats.lastErrorAt).toISOString() : '(none)'
    }`,
  ];
}

/**
 * Produce the complete, human-readable `.log` report used by Export Logs.
 */
export function buildTextReport(entries: readonly LogEntry[], context: ReportContext): string {
  const generatedAt = context.now ?? Date.now();
  const lines: string[] = [
    'LOG LENS REPORT',
    '===============',
    '',
    `Generated: ${new Date(generatedAt).toISOString()}`,
    '',
    'ENVIRONMENT',
    '-----------',
    ...environmentLines(context.environment),
    '',
    'SUMMARY',
    '-------',
    ...statsLines(context.stats),
    '',
    'FILTER',
    '------',
    describeFilter(context.filter ?? {}),
    '',
    'ENTRIES',
    '-------',
    entries.length === 0
      ? 'No log entries matched this report.'
      : entries
          .map((entry) => formatEntryAsText(entry, context.sources))
          .join('\n\n----------------------------------------\n\n'),
    '',
    'NOTES',
    '-----',
    'Generated locally by Log Lens. Common secrets were redacted before the report was written.',
    'No data was uploaded or sent automatically.',
    '',
  ];
  return redactSecrets(lines.join('\n'));
}

export interface EmailReportOptions {
  readonly maxCharacters: number;
}

/**
 * Build a support email body. It uses the same complete report format but is
 * capped so the `mailto:` handoff stays within mail-client limits.
 */
export function buildEmailBody(
  entries: readonly LogEntry[],
  context: ReportContext,
  options: EmailReportOptions,
): string {
  const header = [
    'Hello Log Lens support,',
    '',
    entries.length === 0
      ? 'I am reporting a problem, but there are no log entries matching the current filter.'
      : 'Please review the log report below.',
    '',
  ].join('\n');

  const report = buildTextReport(entries, context);
  const full = redactSecrets(`${header}${report}`);
  const maxCharacters = Math.max(500, options.maxCharacters);

  if (full.length <= maxCharacters) {
    return full;
  }

  const suffix =
    '\n\n... [Email body truncated by Log Lens. Use Export Logs for the complete report.]\n';
  return `${full.slice(0, Math.max(0, maxCharacters - suffix.length)).trimEnd()}${suffix}`;
}

export function buildEmailSubject(
  stats: LogStats,
  environment: EnvironmentInfo,
  filter?: LogFilter,
): string {
  const errorWord = stats.errors === 1 ? 'error' : 'errors';
  const workspace = environment.workspaceName ?? 'VS Code';
  const filterSuffix =
    filter !== undefined &&
    (filter.search !== undefined ||
      (filter.levels !== undefined && filter.levels.length > 0) ||
      (filter.sources !== undefined && filter.sources.length > 0))
      ? ' (filtered)'
      : '';
  return `[Log Lens] ${stats.errors} ${errorWord} in ${workspace}${filterSuffix}`;
}
