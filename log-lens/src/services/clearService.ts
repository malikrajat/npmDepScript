import type { NotifierPort, TrustGatePort } from '../core/types';
import type { LogStore } from './store';

export interface ClearServiceDeps {
  readonly store: LogStore;
  readonly trust: TrustGatePort;
  readonly notifier: NotifierPort;
}

export class ClearService {
  constructor(private readonly deps: ClearServiceDeps) {}

  async clearLogs(): Promise<boolean> {
    if (!(await this.deps.trust.requireTrusted('clear logs'))) {
      return false;
    }
    const count = this.deps.store.size;
    if (count === 0) {
      await this.deps.notifier.info('Log Lens has no log entries to clear.');
      return false;
    }
    const confirmed = await this.deps.notifier.confirm(
      `Clear all ${count} Log Lens ${count === 1 ? 'entry' : 'entries'}? This cannot be undone.`,
      'Clear Logs',
    );
    if (!confirmed) {
      return false;
    }
    this.deps.store.clear();
    await this.deps.notifier.info(
      `Cleared ${count} Log Lens ${count === 1 ? 'entry' : 'entries'}.`,
    );
    return true;
  }
}
