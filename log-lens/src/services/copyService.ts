import { formatEntriesAsText } from '../core/filters';
import { redactSecrets } from '../core/redaction';
import type { ClipboardPort, LogFilter, NotifierPort } from '../core/types';
import type { LogStore } from './store';

const MAX_CLIPBOARD_TEXT = 2_000_000;

export interface CopyServiceDeps {
  readonly store: LogStore;
  readonly clipboard: ClipboardPort;
  readonly notifier: NotifierPort;
}

export class CopyService {
  constructor(private readonly deps: CopyServiceDeps) {}

  async copyLogs(filter: LogFilter = {}): Promise<number> {
    const entries = this.deps.store.getEntries(filter);
    const text = redactSecrets(
      formatEntriesAsText(entries, {
        title: 'Log Lens logs',
        filter,
        sources: this.deps.store.getSources(),
      }),
    );
    await this.copyText(text);
    await this.deps.notifier.info(
      `Copied ${entries.length} Log Lens ${entries.length === 1 ? 'entry' : 'entries'} to the clipboard.`,
    );
    return entries.length;
  }

  async copyText(text: string): Promise<void> {
    const safe = redactSecrets(text).slice(0, MAX_CLIPBOARD_TEXT);
    await this.deps.clipboard.writeText(safe);
  }
}
