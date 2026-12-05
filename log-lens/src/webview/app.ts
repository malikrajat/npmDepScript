import {
  applyFilters,
  describeFilter,
  formatEntryAsText,
  isFilterActive,
  sinceForRange,
  type TimeRange,
} from '../core/filters';
import { redactSecrets } from '../core/redaction';
import {
  LOG_LEVELS,
  type LogEntry,
  type LogFilter,
  type LogLevel,
  type LogSource,
} from '../core/types';
import type { HostToWebviewMessage, PanelSnapshot, WebviewToHostMessage } from '../shared/protocol';
import { button, clearNode, el, svgIcon } from './dom';
import { renderLogScreenshot } from './screenshot';
import type { VsCodeWebviewApi } from './vscodeApi';

export interface PersistedState {
  readonly search?: string;
  readonly levels?: readonly string[];
  readonly sources?: readonly string[];
  readonly range?: string;
}

interface Notice {
  readonly tone: 'info' | 'warn' | 'error';
  readonly message: string;
}

const TIME_RANGES: ReadonlyArray<{ readonly value: TimeRange; readonly label: string }> = [
  { value: 'all', label: 'All time' },
  { value: '15m', label: 'Last 15 minutes' },
  { value: '1h', label: 'Last hour' },
  { value: '6h', label: 'Last 6 hours' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

const LEVEL_LABELS: Readonly<Record<LogLevel, string>> = {
  trace: 'Trace',
  debug: 'Debug',
  info: 'Info',
  warn: 'Warn',
  error: 'Error',
  fatal: 'Fatal',
};

const LEVEL_BADGES: Readonly<Record<LogLevel, string>> = {
  trace: 'TRACE',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARN',
  error: 'ERROR',
  fatal: 'FATAL',
};

function isTimeRange(value: unknown): value is TimeRange {
  return typeof value === 'string' && TIME_RANGES.some((range) => range.value === value);
}

function isHostMessage(value: unknown): value is HostToWebviewMessage {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const type = (value as { type?: unknown }).type;
  return (
    type === 'snapshot' || type === 'requestScreenshot' || type === 'notice' || type === 'busy'
  );
}

function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  if (diff < 45_000) {
    return 'just now';
  }
  if (diff < 60 * 60 * 1000) {
    return `${Math.round(diff / 60_000)}m ago`;
  }
  if (diff < 24 * 60 * 60 * 1000) {
    return `${Math.round(diff / 3_600_000)}h ago`;
  }
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    return `${Math.round(diff / 86_400_000)}d ago`;
  }
  return new Date(timestamp).toLocaleDateString();
}

function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}

function sourceName(sourceId: string, sources: readonly LogSource[], entry?: LogEntry): string {
  return sources.find((source) => source.id === sourceId)?.label ?? entry?.sourceLabel ?? sourceId;
}

export class LogLensApp {
  private snapshot: PanelSnapshot | undefined;
  private search = '';
  private levels = new Set<LogLevel>();
  private sources = new Set<string>();
  private range: TimeRange = 'all';
  private readonly expanded = new Set<string>();
  private readonly pendingScreenshots: string[] = [];
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;

  private searchInput!: HTMLInputElement;
  private levelChips!: HTMLElement;
  private sourceButton!: HTMLButtonElement;
  private sourceWrap!: HTMLElement;
  private sourceMenu!: HTMLElement;
  private sourceList!: HTMLElement;
  private sourceSummary!: HTMLElement;
  private rangeSelect!: HTMLSelectElement;
  private statsRow!: HTMLElement;
  private list!: HTMLElement;
  private toolbarSummary!: HTMLElement;
  private filterSummary!: HTMLElement;
  private footer!: HTMLElement;
  private trustBanner!: HTMLElement;
  private versionLabel!: HTMLElement;
  private copyButton!: HTMLButtonElement;
  private emailButton!: HTMLButtonElement;
  private exportButton!: HTMLButtonElement;
  private screenshotButton!: HTMLButtonElement;
  private clearButton!: HTMLButtonElement;
  private resetButton!: HTMLButtonElement;
  private busyOverlay!: HTMLElement;
  private busyLabel!: HTMLElement;
  private toast!: HTMLElement;
  private toastIcon!: HTMLElement;
  private toastMessage!: HTMLElement;

  constructor(
    private readonly root: HTMLElement,
    private readonly vscode: VsCodeWebviewApi<PersistedState>,
  ) {}

  start(): void {
    this.restoreState();
    this.build();
    this.update();
    this.vscode.postMessage({ type: 'ready' } satisfies WebviewToHostMessage);
    window.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (isHostMessage(event.data)) {
        this.handleHostMessage(event.data);
      }
    });
    document.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.closeSourceMenu();
        return;
      }
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        this.searchInput.focus();
      }
    });
  }

  private build(): void {
    this.list = el('main', 'log-list');
    this.list.setAttribute('role', 'list');
    this.list.setAttribute('aria-label', 'Captured log entries');

    const shell = el('div', 'shell');
    shell.append(
      this.buildHero(),
      this.buildStats(),
      this.buildFilters(),
      this.buildToolbar(),
      this.buildTrustBanner(),
      this.list,
      this.buildFooter(),
    );

    this.busyOverlay = el('div', 'busy-overlay');
    this.busyOverlay.hidden = true;
    this.busyOverlay.setAttribute('role', 'status');
    const spinner = el('span', 'spinner');
    this.busyLabel = el('span', '', 'Working...');
    this.busyOverlay.append(spinner, this.busyLabel);

    this.toast = el('div', 'toast');
    this.toast.hidden = true;
    this.toast.setAttribute('role', 'status');
    this.toast.setAttribute('aria-live', 'polite');
    this.toastIcon = el('span', 'toast-icon');
    this.toastMessage = el('span', 'toast-message');
    const close = el('button', 'icon-button toast-close');
    close.type = 'button';
    close.title = 'Dismiss notification';
    close.setAttribute('aria-label', 'Dismiss notification');
    close.append(svgIcon('close'));
    close.addEventListener('click', () => this.hideNotice());
    this.toast.append(this.toastIcon, this.toastMessage, close);

    this.root.replaceChildren(shell, this.busyOverlay, this.toast);
  }

  private buildHero(): HTMLElement {
    const hero = el('header', 'hero');
    const brand = el('div', 'brand');
    const mark = el('div', 'brand-mark');
    mark.append(svgIcon('eye'));
    const copy = el('div', 'brand-copy');
    const title = el('h1', 'brand-title', 'Log Lens');
    this.versionLabel = el('span', 'brand-version', 'v1.1.0');
    title.append(this.versionLabel);
    const subtitle = el(
      'p',
      'brand-subtitle',
      'Local error capture, screenshots, email handoff, and export. Nothing is uploaded.',
    );
    copy.append(title, subtitle);
    brand.append(mark, copy);

    const actions = el('div', 'hero-actions');
    const refresh = button('Refresh', 'refresh', 'button button-secondary');
    refresh.title = 'Reload logs from disk';
    refresh.addEventListener('click', () => {
      this.post({ type: 'refresh' });
    });
    const settings = el('button', 'icon-button');
    settings.type = 'button';
    settings.title = 'Open Log Settings';
    settings.setAttribute('aria-label', 'Open Log Settings');
    settings.append(svgIcon('settings'));
    settings.addEventListener('click', () => {
      this.post({ type: 'openSettings' });
    });
    actions.append(refresh, settings);
    hero.append(brand, actions);
    return hero;
  }

  private buildStats(): HTMLElement {
    this.statsRow = el('section', 'stats');
    this.statsRow.setAttribute('aria-label', 'Log summary');
    return this.statsRow;
  }

  private buildFilters(): HTMLElement {
    const filters = el('section', 'filters');
    filters.setAttribute('aria-label', 'Filter logs');

    const searchWrap = el('label', 'search-wrap');
    searchWrap.append(svgIcon('search'));
    this.searchInput = el('input', 'search-input');
    this.searchInput.type = 'search';
    this.searchInput.placeholder = 'Search messages, stacks, sources…';
    this.searchInput.setAttribute('aria-label', 'Search logs');
    this.searchInput.value = this.search;
    this.searchInput.addEventListener('input', () => {
      if (this.searchTimer !== undefined) {
        clearTimeout(this.searchTimer);
      }
      this.searchTimer = setTimeout(() => {
        this.search = this.searchInput.value;
        this.persistState();
        this.update();
      }, 120);
    });
    searchWrap.append(this.searchInput);

    this.levelChips = el('div', 'level-chips');
    this.levelChips.setAttribute('role', 'group');
    this.levelChips.setAttribute('aria-label', 'Level filters');

    this.sourceWrap = el('div', 'source-wrap');
    this.sourceButton = el('button', 'button button-secondary source-button');
    this.sourceButton.type = 'button';
    this.sourceButton.setAttribute('aria-haspopup', 'true');
    this.sourceButton.setAttribute('aria-expanded', 'false');
    this.sourceSummary = el('span', '', 'All sources');
    this.sourceButton.append(svgIcon('filter'), this.sourceSummary, svgIcon('chevron-down'));
    this.sourceButton.addEventListener('click', (event) => {
      event.stopPropagation();
      const open = this.sourceMenu.hidden;
      this.sourceMenu.hidden = !open;
      this.sourceButton.setAttribute('aria-expanded', String(open));
    });
    this.sourceMenu = el('div', 'source-menu');
    this.sourceMenu.hidden = true;
    this.sourceMenu.setAttribute('role', 'dialog');
    this.sourceMenu.setAttribute('aria-label', 'Source filter');
    const sourceHeader = el('div', 'source-menu-header');
    sourceHeader.append(el('span', '', 'Filter by source'));
    const allSources = el('button', 'link-button', 'All');
    allSources.type = 'button';
    allSources.addEventListener('click', () => {
      this.sources.clear();
      this.persistState();
      this.update();
    });
    sourceHeader.append(allSources);
    this.sourceList = el('div', 'source-list');
    this.sourceMenu.append(sourceHeader, this.sourceList);
    this.sourceWrap.append(this.sourceButton, this.sourceMenu);
    this.sourceMenu.addEventListener('click', (event) => event.stopPropagation());
    document.addEventListener('click', () => this.closeSourceMenu());

    this.rangeSelect = el('select', 'select');
    this.rangeSelect.setAttribute('aria-label', 'Time range');
    for (const range of TIME_RANGES) {
      const option = el('option', '', range.label);
      option.value = range.value;
      this.rangeSelect.append(option);
    }
    this.rangeSelect.value = this.range;
    this.rangeSelect.addEventListener('change', () => {
      if (isTimeRange(this.rangeSelect.value)) {
        this.range = this.rangeSelect.value;
        this.persistState();
        this.update();
      }
    });

    filters.append(searchWrap, this.levelChips, this.sourceWrap, this.rangeSelect);
    return filters;
  }

  private buildToolbar(): HTMLElement {
    const toolbar = el('section', 'toolbar');
    const left = el('div', 'toolbar-summary');
    this.toolbarSummary = el('strong', '', '0 entries');
    this.filterSummary = el('span', 'filter-summary', 'All entries');
    this.resetButton = el('button', 'link-button reset-button', 'Reset filters');
    this.resetButton.type = 'button';
    this.resetButton.hidden = true;
    this.resetButton.addEventListener('click', () => this.resetFilters());
    left.append(this.toolbarSummary, this.filterSummary, this.resetButton);

    const actions = el('div', 'toolbar-actions');
    this.copyButton = button('Copy', 'copy', 'button button-secondary');
    this.copyButton.title = 'Copy the visible entries to the clipboard';
    this.copyButton.addEventListener('click', () =>
      this.post({ type: 'copy', filter: this.getFilter() }),
    );

    this.emailButton = button('Email', 'mail', 'button');
    this.emailButton.title = 'Open your default mail app with a pre-filled report';
    this.emailButton.addEventListener('click', () =>
      this.post({ type: 'email', filter: this.getFilter() }),
    );

    this.exportButton = button('Export', 'export', 'button');
    this.exportButton.title = 'Save a complete .log report';
    this.exportButton.addEventListener('click', () =>
      this.post({ type: 'export', filter: this.getFilter() }),
    );

    this.screenshotButton = button('Screenshot', 'camera', 'button');
    this.screenshotButton.title = 'Render the visible logs to a local PNG';
    this.screenshotButton.addEventListener('click', () => this.post({ type: 'screenshot' }));

    this.clearButton = button('Clear', 'trash', 'button button-danger');
    this.clearButton.title = 'Delete all captured logs';
    this.clearButton.addEventListener('click', () => this.post({ type: 'clear' }));

    actions.append(
      this.copyButton,
      this.emailButton,
      this.exportButton,
      this.screenshotButton,
      this.clearButton,
    );
    toolbar.append(left, actions);
    return toolbar;
  }

  private buildTrustBanner(): HTMLElement {
    this.trustBanner = el('div', 'trust-banner');
    this.trustBanner.hidden = true;
    this.trustBanner.setAttribute('role', 'note');
    this.trustBanner.append(svgIcon('alert'));
    const text = el(
      'span',
      '',
      'This workspace is untrusted. Viewing and copying logs is allowed; email, export, screenshot, diagnostics, and clear are disabled.',
    );
    this.trustBanner.append(text);
    return this.trustBanner;
  }

  private buildFooter(): HTMLElement {
    this.footer = el('footer', 'footer');
    this.footer.setAttribute('aria-label', 'Log Lens settings summary');
    return this.footer;
  }

  private update(): void {
    this.versionLabel.textContent = `v${this.snapshot?.extensionVersion ?? '1.1.0'}`;
    this.updateStats();
    this.updateLevelChips();
    this.updateSources();
    this.updateToolbar();
    this.renderEntries();
    this.updateFooter();
    this.syncControls();
  }

  private updateStats(): void {
    clearNode(this.statsRow);
    const snapshot = this.snapshot;
    const stats = snapshot?.stats;
    const cards: Array<{
      label: string;
      value: number;
      tone: string;
      title: string;
      action?: () => void;
    }> = [
      {
        label: 'Total entries',
        value: stats?.total ?? 0,
        tone: 'accent',
        title: 'Show every level',
        action: () => {
          this.levels.clear();
          this.persistState();
          this.update();
        },
      },
      {
        label: 'Errors',
        value: stats?.errors ?? 0,
        tone: 'error',
        title: 'Filter to error and fatal entries',
        action: () => {
          this.levels = new Set<LogLevel>(['error', 'fatal']);
          this.persistState();
          this.update();
        },
      },
      {
        label: 'Warnings',
        value: stats?.warnings ?? 0,
        tone: 'warn',
        title: 'Filter to warning entries',
        action: () => {
          this.levels = new Set<LogLevel>(['warn']);
          this.persistState();
          this.update();
        },
      },
      {
        label: 'Sources',
        value: snapshot?.sources.length ?? 0,
        tone: 'success',
        title: 'Open the source filter',
        action: () => {
          this.sourceMenu.hidden = false;
          this.sourceButton.setAttribute('aria-expanded', 'true');
        },
      },
    ];

    for (const card of cards) {
      const element = el('button', `stat-card stat-${card.tone}`);
      element.type = 'button';
      element.title = card.title;
      element.append(
        el('span', 'stat-value', String(card.value)),
        el('span', 'stat-label', card.label),
      );
      element.addEventListener('click', () => card.action?.());
      this.statsRow.append(element);
    }
  }

  private updateLevelChips(): void {
    clearNode(this.levelChips);
    const all = el('button', `level-chip${this.levels.size === 0 ? ' active' : ''}`, 'All');
    all.type = 'button';
    all.addEventListener('click', () => {
      this.levels.clear();
      this.persistState();
      this.update();
    });
    this.levelChips.append(all);

    const stats = this.snapshot?.stats;
    for (const level of LOG_LEVELS) {
      const count = stats?.byLevel[level] ?? 0;
      if (count === 0 && level !== 'error' && level !== 'warn') {
        continue;
      }
      const chip = el(
        'button',
        `level-chip level-${level}${this.levels.has(level) ? ' active' : ''}`,
      );
      chip.type = 'button';
      chip.append(
        el('span', 'level-dot'),
        el('span', '', LEVEL_LABELS[level]),
        el('span', 'level-count', String(count)),
      );
      chip.addEventListener('click', () => {
        if (this.levels.has(level)) {
          this.levels.delete(level);
        } else {
          this.levels.add(level);
        }
        this.persistState();
        this.update();
      });
      this.levelChips.append(chip);
    }
  }

  private updateSources(): void {
    const snapshot = this.snapshot;
    clearNode(this.sourceList);
    if (snapshot === undefined) {
      this.sourceSummary.textContent = 'All sources';
      this.sourceList.append(el('p', 'muted', 'No sources yet.'));
      return;
    }

    const counts = new Map<string, number>();
    for (const entry of snapshot.entries) {
      counts.set(entry.source, (counts.get(entry.source) ?? 0) + 1);
    }
    const available = new Set(snapshot.sources.map((source) => source.id));
    for (const selected of [...this.sources]) {
      if (!available.has(selected)) {
        this.sources.delete(selected);
      }
    }

    for (const source of snapshot.sources) {
      const label = el('label', 'source-option');
      const checkbox = el('input');
      checkbox.type = 'checkbox';
      checkbox.checked = this.sources.has(source.id);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          this.sources.add(source.id);
        } else {
          this.sources.delete(source.id);
        }
        this.persistState();
        this.update();
      });
      const text = el('span', 'source-option-text');
      text.append(
        el('span', '', source.label),
        el('span', 'source-count', String(counts.get(source.id) ?? 0)),
      );
      label.append(checkbox, text);
      if (source.description !== undefined) {
        label.title = source.description;
      }
      this.sourceList.append(label);
    }

    this.sourceSummary.textContent =
      this.sources.size === 0
        ? 'All sources'
        : `${this.sources.size} source${this.sources.size === 1 ? '' : 's'}`;
  }

  private updateToolbar(): void {
    const total = this.snapshot?.stats.total ?? 0;
    const visible = this.visibleEntries();
    this.toolbarSummary.textContent = `${visible.length} of ${total} ${total === 1 ? 'entry' : 'entries'}`;
    const filter = this.getFilter();
    this.filterSummary.textContent = describeFilter(filter);
    this.resetButton.hidden = !isFilterActive(filter);
    this.syncControls();
  }

  private updateFooter(): void {
    const snapshot = this.snapshot;
    if (snapshot === undefined) {
      this.footer.textContent = 'Connecting to the extension host…';
      return;
    }
    clearNode(this.footer);
    const left = el('div', 'footer-left');
    const captureDot = el('span', 'footer-dot');
    left.append(
      captureDot,
      el(
        'span',
        '',
        `Capturing ${snapshot.settings.captureLevel === 'off' ? 'nothing' : `at ${snapshot.settings.captureLevel} and above`}`,
      ),
      el('span', 'footer-separator', '·'),
      el('span', '', `${snapshot.settings.maxEntries.toLocaleString()} max`),
      el('span', 'footer-separator', '·'),
      el('span', '', `${snapshot.settings.retentionDays} day retention`),
    );
    const right = el('span', 'footer-right', `Local only · v${snapshot.extensionVersion}`);
    this.footer.append(left, right);
  }

  private syncControls(): void {
    const snapshot = this.snapshot;
    const trusted = snapshot?.trusted ?? false;
    const total = snapshot?.stats.total ?? 0;
    const visible = this.visibleEntries().length;
    this.copyButton.disabled = visible === 0;
    this.emailButton.disabled = !trusted || total === 0;
    this.exportButton.disabled = !trusted || total === 0;
    this.screenshotButton.disabled = !trusted;
    this.clearButton.disabled = !trusted || total === 0;
    this.emailButton.title = trusted
      ? 'Open your default mail app with a pre-filled report'
      : 'Trust this workspace to email logs';
    this.exportButton.title = trusted
      ? 'Save a complete .log report'
      : 'Trust this workspace to export logs';
    this.screenshotButton.title = trusted
      ? 'Render the visible logs to a local PNG'
      : 'Trust this workspace to capture a screenshot';
    this.clearButton.title = trusted
      ? 'Delete all captured logs'
      : 'Trust this workspace to clear logs';
    this.trustBanner.hidden = snapshot === undefined || trusted;
  }

  private renderEntries(): void {
    clearNode(this.list);
    const entries = this.visibleEntries();
    if (entries.length === 0) {
      this.list.append(this.emptyState());
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const entry of entries) {
      fragment.append(this.renderEntry(entry));
    }
    this.list.append(fragment);
  }

  private emptyState(): HTMLElement {
    const snapshot = this.snapshot;
    const filtered = isFilterActive(this.getFilter());
    const wrapper = el('div', 'empty-state');
    const icon = el('div', 'empty-icon');
    icon.append(svgIcon(filtered ? 'filter' : 'eye'));
    const title = el(
      'h2',
      '',
      snapshot === undefined
        ? 'Connecting to Log Lens…'
        : filtered
          ? 'No entries match these filters'
          : 'No errors captured yet',
    );
    const text = el(
      'p',
      '',
      snapshot === undefined
        ? 'The extension host is loading your persisted logs.'
        : filtered
          ? 'Adjust the search, levels, sources, or time range.'
          : 'Error and failure events appear here automatically. Other extensions can add entries through the Log Lens API.',
    );
    wrapper.append(icon, title, text);
    if (filtered) {
      const reset = button('Reset filters', 'refresh', 'button button-secondary');
      reset.addEventListener('click', () => this.resetFilters());
      wrapper.append(reset);
    }
    return wrapper;
  }

  private renderEntry(entry: LogEntry): HTMLElement {
    const sources = this.snapshot?.sources ?? [];
    const article = el('article', `entry entry-${entry.level}`);
    article.dataset.entryId = entry.id;
    article.setAttribute('role', 'listitem');

    const summary = el('button', 'entry-summary');
    summary.type = 'button';
    const expanded = this.expanded.has(entry.id);
    summary.setAttribute('aria-expanded', String(expanded));

    const badge = el('span', `level-badge level-${entry.level}`, LEVEL_BADGES[entry.level]);
    const time = el('span', 'entry-time', formatRelativeTime(entry.timestamp));
    time.title = formatDateTime(entry.timestamp);
    const source = el('span', 'entry-source', sourceName(entry.source, sources, entry));
    const message = el('span', 'entry-message', redactSecrets(entry.message));
    const chevron = el('span', 'entry-chevron');
    chevron.append(svgIcon(expanded ? 'chevron-down' : 'chevron-right'));
    summary.append(badge, time, source, message, chevron);

    const details = el('div', 'entry-details');
    details.hidden = !expanded;
    const meta = el('div', 'entry-meta');
    const metaParts: Array<[string, string]> = [
      ['Captured', formatDateTime(entry.timestamp)],
      ['Level', LEVEL_LABELS[entry.level]],
      ['Source', sourceName(entry.source, sources, entry)],
    ];
    if (entry.code !== undefined) metaParts.push(['Code', redactSecrets(entry.code)]);
    if (entry.workspace !== undefined)
      metaParts.push(['Workspace', redactSecrets(entry.workspace)]);
    if (entry.file !== undefined) {
      metaParts.push([
        'Location',
        redactSecrets(
          `${entry.file}${entry.line !== undefined ? `:${entry.line}` : ''}${
            entry.column !== undefined ? `:${entry.column}` : ''
          }`,
        ),
      ]);
    }
    if (entry.tags !== undefined && entry.tags.length > 0) {
      metaParts.push(['Tags', redactSecrets(entry.tags.join(', '))]);
    }
    for (const [key, value] of metaParts) {
      const item = el('span', 'meta-item');
      item.append(el('span', 'meta-key', key), el('span', 'meta-value', value));
      meta.append(item);
    }

    const body = el('div', 'entry-body');
    body.append(this.detailsSection('Message', redactSecrets(entry.message), false));
    if (entry.details !== undefined) {
      body.append(this.detailsSection('Details', redactSecrets(entry.details), true));
    }
    if (entry.stack !== undefined) {
      body.append(this.detailsSection('Stack', redactSecrets(entry.stack), true));
    }

    const copy = button('Copy entry', 'copy', 'button button-secondary small');
    copy.addEventListener('click', () => this.copyEntry(entry));

    details.append(meta, body, copy);
    summary.addEventListener('click', () => {
      const isExpanded = this.expanded.has(entry.id);
      if (isExpanded) {
        this.expanded.delete(entry.id);
      } else {
        this.expanded.add(entry.id);
      }
      details.hidden = isExpanded;
      summary.setAttribute('aria-expanded', String(!isExpanded));
      clearNode(chevron);
      chevron.append(svgIcon(isExpanded ? 'chevron-right' : 'chevron-down'));
    });

    article.append(summary, details);
    return article;
  }

  private detailsSection(label: string, text: string, preformatted: boolean): HTMLElement {
    const section = el('section', 'entry-section');
    section.append(el('h3', '', label));
    const content = el(
      preformatted ? 'pre' : 'p',
      preformatted ? 'code-block' : 'entry-text',
      text,
    );
    section.append(content);
    return section;
  }

  private copyEntry(entry: LogEntry): void {
    const text = redactSecrets(formatEntryAsText(entry, this.snapshot?.sources));
    this.post({ type: 'copyText', text });
    this.showNotice('info', 'Entry copied to the clipboard.');
  }

  private visibleEntries(): LogEntry[] {
    return applyFilters(this.snapshot?.entries ?? [], this.getFilter());
  }

  private getFilter(): LogFilter {
    const since = sinceForRange(this.range);
    const levels = [...this.levels];
    const sources = [...this.sources];
    const search = this.search.trim();
    return {
      ...(search.length > 0 ? { search } : {}),
      ...(levels.length > 0 ? { levels } : {}),
      ...(sources.length > 0 ? { sources } : {}),
      ...(since !== undefined ? { since } : {}),
    };
  }

  private resetFilters(): void {
    this.search = '';
    this.searchInput.value = '';
    this.levels.clear();
    this.sources.clear();
    this.range = 'all';
    this.rangeSelect.value = 'all';
    this.persistState();
    this.update();
  }

  private handleHostMessage(message: HostToWebviewMessage): void {
    switch (message.type) {
      case 'snapshot':
        this.snapshot = message.snapshot;
        this.update();
        while (this.pendingScreenshots.length > 0) {
          const requestId = this.pendingScreenshots.shift();
          if (requestId !== undefined) {
            this.respondToScreenshot(requestId);
          }
        }
        return;
      case 'requestScreenshot':
        if (this.snapshot === undefined) {
          this.pendingScreenshots.push(message.requestId);
          return;
        }
        this.respondToScreenshot(message.requestId);
        return;
      case 'notice':
        this.showNotice(message.tone, message.message);
        return;
      case 'busy':
        this.setBusy(message.active, message.label);
        return;
    }
  }

  private respondToScreenshot(requestId: string): void {
    const snapshot = this.snapshot;
    if (snapshot === undefined) {
      this.pendingScreenshots.push(requestId);
      return;
    }
    try {
      const filter = this.getFilter();
      const result = renderLogScreenshot({
        entries: this.visibleEntries(),
        sources: snapshot.sources,
        settings: snapshot.settings,
        environment: snapshot.environment,
        filter,
        extensionVersion: snapshot.extensionVersion,
        filtered: isFilterActive(filter),
      });
      this.post({ type: 'screenshotResult', requestId, result });
    } catch (error) {
      this.post({
        type: 'screenshotError',
        requestId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  private showNotice(tone: Notice['tone'], message: string): void {
    this.toastMessage.textContent = redactSecrets(message);
    this.toast.className = `toast toast-${tone}`;
    clearNode(this.toastIcon);
    this.toastIcon.append(
      tone === 'error' || tone === 'warn' ? svgIcon('alert') : svgIcon('check'),
    );
    this.toast.hidden = false;
    if (this.noticeTimer !== undefined) {
      clearTimeout(this.noticeTimer);
    }
    this.noticeTimer = setTimeout(() => this.hideNotice(), tone === 'error' ? 10_000 : 5_000);
  }

  private hideNotice(): void {
    if (this.noticeTimer !== undefined) {
      clearTimeout(this.noticeTimer);
      this.noticeTimer = undefined;
    }
    this.toast.hidden = true;
  }

  private setBusy(active: boolean, label?: string): void {
    this.busyOverlay.hidden = !active;
    this.busyLabel.textContent = label ?? 'Working...';
    this.root.setAttribute('aria-busy', String(active));
  }

  private closeSourceMenu(): void {
    this.sourceMenu.hidden = true;
    this.sourceButton.setAttribute('aria-expanded', 'false');
  }

  private post(message: WebviewToHostMessage): void {
    this.vscode.postMessage(message);
  }

  private persistState(): void {
    this.vscode.setState({
      search: this.search,
      levels: [...this.levels],
      sources: [...this.sources],
      range: this.range,
    });
  }

  private restoreState(): void {
    const state = this.vscode.getState();
    if (state === undefined) {
      return;
    }
    if (typeof state.search === 'string') {
      this.search = state.search;
    }
    const savedLevels: unknown = state.levels;
    if (Array.isArray(savedLevels)) {
      this.levels = new Set(
        savedLevels.filter(
          (level): level is LogLevel =>
            typeof level === 'string' && (LOG_LEVELS as readonly string[]).includes(level),
        ),
      );
    }
    const savedSources: unknown = state.sources;
    if (Array.isArray(savedSources)) {
      this.sources = new Set(
        savedSources.filter((source): source is string => typeof source === 'string'),
      );
    }
    if (isTimeRange(state.range)) {
      this.range = state.range;
    }
  }
}
