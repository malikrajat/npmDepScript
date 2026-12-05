import { buildMailtoUri } from '../core/mailto';
import { buildEmailBody, buildEmailSubject } from '../core/report';
import { computeStats } from '../core/stats';
import type {
  ClipboardPort,
  EnvironmentPort,
  ExternalOpenerPort,
  LogFilter,
  NotifierPort,
  SettingsPort,
  TrustGatePort,
} from '../core/types';
import type { LogStore } from './store';

export interface EmailServiceDeps {
  readonly store: LogStore;
  readonly settings: SettingsPort;
  readonly environment: EnvironmentPort;
  readonly trust: TrustGatePort;
  readonly opener: ExternalOpenerPort;
  readonly notifier: NotifierPort;
  readonly clipboard: ClipboardPort;
  readonly openSettings: () => Promise<void>;
}

export class EmailService {
  constructor(private readonly deps: EmailServiceDeps) {}

  async emailLogs(filter: LogFilter = {}): Promise<boolean> {
    if (!(await this.deps.trust.requireTrusted('email logs'))) {
      return false;
    }

    const settings = this.deps.settings.get();
    const environment = this.deps.environment.get();
    const entries = this.deps.store.getEntries(filter);
    const sources = this.deps.store.getSources();
    const stats = computeStats(entries);
    const subject = buildEmailSubject(stats, environment, filter);
    const body = buildEmailBody(
      entries,
      { environment, stats, filter, sources },
      { maxCharacters: settings.emailMaxCharacters },
    );

    let uri: string;
    try {
      uri = buildMailtoUri(settings.supportEmail, subject, body);
    } catch (error) {
      const action = await this.deps.notifier.error(
        `Log Lens could not build the email: ${error instanceof Error ? error.message : String(error)}`,
        ['Open Settings'],
      );
      if (action === 'Open Settings') {
        await this.deps.openSettings();
      }
      return false;
    }

    let opened = false;
    try {
      opened = await this.deps.opener.open(uri);
    } catch {
      opened = false;
    }

    if (opened) {
      return true;
    }

    const action = await this.deps.notifier.warn(
      'Log Lens could not open your default mail app. You can copy the report or export it instead.',
      ['Copy Report', 'Open Settings'],
    );
    if (action === 'Copy Report') {
      await this.deps.clipboard.writeText(body);
    } else if (action === 'Open Settings') {
      await this.deps.openSettings();
    }
    return false;
  }
}
