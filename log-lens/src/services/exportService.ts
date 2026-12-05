import { buildTextReport } from '../core/report';
import { computeStats } from '../core/stats';
import type {
  EnvironmentPort,
  FileSaverPort,
  LogFilter,
  NotifierPort,
  TrustGatePort,
} from '../core/types';
import type { LogStore } from './store';

export interface ExportServiceDeps {
  readonly store: LogStore;
  readonly environment: EnvironmentPort;
  readonly trust: TrustGatePort;
  readonly saver: FileSaverPort;
  readonly notifier: NotifierPort;
}

export function fileTimestamp(date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-').replace('T', '_').replace('Z', '');
}

export class ExportService {
  constructor(private readonly deps: ExportServiceDeps) {}

  async exportLogs(filter: LogFilter = {}): Promise<string | undefined> {
    if (!(await this.deps.trust.requireTrusted('export logs'))) {
      return undefined;
    }

    const entries = this.deps.store.getEntries(filter);
    const environment = this.deps.environment.get();
    const report = buildTextReport(entries, {
      environment,
      stats: computeStats(entries),
      filter,
      sources: this.deps.store.getSources(),
    });

    const target = await this.deps.saver.saveFile({
      title: 'Export Logs',
      defaultFileName: `log-lens-report-${fileTimestamp()}.log`,
      filters: { 'Log files': ['log'], 'Text files': ['txt'] },
    });
    if (target === undefined) {
      return undefined;
    }

    await this.deps.saver.writeFile(target, new TextEncoder().encode(report));
    const action = await this.deps.notifier.info(
      `Exported ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} to ${target.label}.`,
      ['Open', 'Reveal'],
    );
    if (action === 'Open') {
      await this.deps.saver.openFile(target);
    } else if (action === 'Reveal') {
      await this.deps.saver.revealFile(target);
    }
    return target.path;
  }
}
