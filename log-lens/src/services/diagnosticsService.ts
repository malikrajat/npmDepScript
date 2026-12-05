import { buildTextReport } from '../core/report';
import { redactSecrets } from '../core/redaction';
import { computeStats } from '../core/stats';
import type {
  EnvironmentPort,
  FileSaverPort,
  NotifierPort,
  SettingsPort,
  TrustGatePort,
} from '../core/types';
import { createZip, zipEntryFromText } from '../core/zip';
import { fileTimestamp } from './exportService';
import type { LogStore } from './store';

export interface DiagnosticsServiceDeps {
  readonly store: LogStore;
  readonly settings: SettingsPort;
  readonly environment: EnvironmentPort;
  readonly trust: TrustGatePort;
  readonly saver: FileSaverPort;
  readonly notifier: NotifierPort;
}

export interface DiagnosticsBundleInput {
  readonly generatedAt: number;
  readonly environment: ReturnType<EnvironmentPort['get']>;
  readonly settings: ReturnType<SettingsPort['get']>;
  readonly store: LogStore;
}

export function buildDiagnosticsJson(input: DiagnosticsBundleInput): string {
  const entries = input.store.getAllEntries();
  const bundle = {
    schema: 'log-lens-diagnostics/v1',
    generatedAt: new Date(input.generatedAt).toISOString(),
    extension: {
      id: input.environment.extensionId,
      version: input.environment.extensionVersion,
    },
    environment: input.environment,
    settings: input.settings,
    statistics: computeStats(entries),
    sources: input.store.getSources(),
    entries,
  };
  return redactSecrets(JSON.stringify(bundle, null, 2));
}

function readmeText(generatedAt: number): string {
  return [
    'Log Lens diagnostics bundle',
    '===========================',
    '',
    `Generated: ${new Date(generatedAt).toISOString()}`,
    '',
    'Contents:',
    '- diagnostics.json: extension, environment, settings, statistics, sources, and log entries.',
    '- logs.log: the complete human-readable log report.',
    '- README.txt: this file.',
    '',
    'Privacy:',
    '- Common secrets are redacted before logs are stored, exported, emailed, or captured.',
    '- No data was uploaded or sent automatically. This archive was written locally by Log Lens.',
    '- Review the contents before sharing them with support.',
    '',
  ].join('\n');
}

export class DiagnosticsService {
  constructor(private readonly deps: DiagnosticsServiceDeps) {}

  async generateBundle(): Promise<string | undefined> {
    if (!(await this.deps.trust.requireTrusted('generate a diagnostics bundle'))) {
      return undefined;
    }

    const generatedAt = Date.now();
    const environment = this.deps.environment.get();
    const settings = this.deps.settings.get();
    const entries = this.deps.store.getAllEntries();
    const sources = this.deps.store.getSources();
    const diagnostics = buildDiagnosticsJson({
      generatedAt,
      environment,
      settings,
      store: this.deps.store,
    });
    const logReport = buildTextReport(entries, {
      environment,
      stats: computeStats(entries),
      filter: {},
      sources,
      now: generatedAt,
    });
    const archive = createZip(
      [
        zipEntryFromText('diagnostics.json', diagnostics),
        zipEntryFromText('logs.log', logReport),
        zipEntryFromText('README.txt', readmeText(generatedAt)),
      ],
      new Date(generatedAt),
    );

    const target = await this.deps.saver.saveFile({
      title: 'Save Log Lens Diagnostics Bundle',
      defaultFileName: `log-lens-diagnostics-${fileTimestamp(new Date(generatedAt))}.zip`,
      filters: { 'ZIP archive': ['zip'] },
    });
    if (target === undefined) {
      return undefined;
    }

    await this.deps.saver.writeFile(target, archive);
    const action = await this.deps.notifier.info(
      `Saved ${entries.length} redacted entries to ${target.label}. The bundle stayed on this machine.`,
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
