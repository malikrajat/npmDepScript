import type { DependencyHealth, DependencyInfo, WebviewSurface } from '../../shared/types';
import { DEPENDENCY_KIND_LABELS } from '../../shared/dependencyKind';
import { button, element } from '../dom';
import {
  findDependencyHealth,
  formatVersion,
  highestSeverity,
  vulnerabilitiesForDependency,
} from '../health';
import type { AppActions } from '../uiTypes';
import { renderStatus } from './status';

function renderHealthBadges(
  dependency: DependencyInfo,
  health: DependencyHealth,
  actions: AppActions,
): HTMLElement {
  const container = element('span', 'health-badges');

  if (health.status === 'loading') {
    container.append(element('span', 'health-none', '…'));
    return container;
  }

  if (health.status === 'error') {
    container.append(element('span', 'health-none', '—'));
    return container;
  }

  const info = findDependencyHealth(health, dependency);
  const vulnerabilities = vulnerabilitiesForDependency(health, dependency);

  if (info?.deprecated) {
    const badge = button('Deprecated', {
      className: 'health-badge health-badge--deprecated',
      action: 'open-tab',
      title: `Deprecated: ${info.deprecated}`,
      onClick: () => actions.setActiveTab('deprecated'),
    });
    badge.dataset.tab = 'deprecated';
    container.append(badge);
  }

  if (vulnerabilities.length > 0) {
    const severity = highestSeverity(vulnerabilities) ?? 'info';
    const badge = button(`⚠ ${String(vulnerabilities.length)}`, {
      className: `health-badge health-badge--${severity}`,
      action: 'open-tab',
      title: vulnerabilities
        .map((vulnerability) => `${vulnerability.severity.toUpperCase()}: ${vulnerability.title}`)
        .join('\n'),
      onClick: () => actions.setActiveTab('vulnerabilities'),
    });
    badge.dataset.tab = 'vulnerabilities';
    container.append(badge);
  }

  if (container.childElementCount === 0) {
    container.append(element('span', 'health-none', '—'));
  }

  return container;
}

function renderHealthBanner(health: DependencyHealth, actions: AppActions): HTMLElement | null {
  if (health.status === 'error') {
    const banner = element('div', 'health-banner health-banner--error');
    banner.append(
      element('span', undefined, health.error ?? 'Could not load dependency health.'),
      button('Retry', {
        className: 'button button--secondary',
        action: 'refresh',
        onClick: () => actions.refresh(),
      }),
      button('Diagnostics', {
        className: 'button button--secondary',
        action: 'download-diagnostics',
        title: 'Download extension diagnostics logs for support',
        onClick: () => actions.downloadDiagnostics(),
      }),
    );
    return banner;
  }

  if (health.status === 'loading') {
    const banner = element('div', 'health-banner health-banner--loading');
    banner.append(
      element('span', 'spinner'),
      element('span', undefined, 'Loading dependency health…'),
    );
    return banner;
  }

  return null;
}

function renderDependencyRow(
  dependency: DependencyInfo,
  health: DependencyHealth,
  actions: AppActions,
): HTMLTableRowElement {
  const info = findDependencyHealth(health, dependency);
  const current = info?.installedVersion;
  const row = element('tr', 'dependency-table__row');

  const nameCell = element('td', 'dependency-table__package');
  nameCell.append(element('code', 'dependency__name', dependency.name));
  nameCell.title = `Declared range: ${dependency.version}`;
  row.append(nameCell);

  const kindCell = element('td');
  kindCell.append(
    element('span', `badge badge--${dependency.kind}`, DEPENDENCY_KIND_LABELS[dependency.kind]),
  );
  row.append(kindCell);

  const currentCell = element('td');
  if (current) {
    currentCell.append(element('code', undefined, current));
  } else {
    currentCell.append(
      element(
        'span',
        'health-none',
        health.status === 'loading' ? '…' : health.status === 'error' ? '—' : 'Not installed',
      ),
    );
  }
  currentCell.title = current
    ? `Installed version. Declared range: ${dependency.version}`
    : `Declared range: ${dependency.version}`;
  row.append(currentCell);

  const nextCell = element('td');
  nextCell.append(element('code', undefined, formatVersion(info?.nextVersion)));
  nextCell.title = 'Newest version allowed by your package.json range';
  row.append(nextCell);

  const latestCell = element('td');
  latestCell.append(element('code', undefined, formatVersion(info?.latestVersion)));
  latestCell.title = 'Latest version published to the npm registry';
  row.append(latestCell);

  const healthCell = element('td');
  healthCell.append(renderHealthBadges(dependency, health, actions));
  row.append(healthCell);

  return row;
}

function renderTable(
  dependencies: readonly DependencyInfo[],
  health: DependencyHealth,
  actions: AppActions,
): HTMLElement {
  const wrap = element('div', 'table-wrap');
  const table = element('table', 'dependency-table');
  const head = element('thead');
  const headRow = element('tr');

  for (const label of ['Package', 'Type', 'Current', 'Next', 'Latest', 'Health']) {
    headRow.append(element('th', undefined, label));
  }

  head.append(headRow);
  const body = element('tbody');

  for (const dependency of dependencies) {
    body.append(renderDependencyRow(dependency, health, actions));
  }

  table.append(head, body);
  wrap.append(table);
  return wrap;
}

function renderCards(
  dependencies: readonly DependencyInfo[],
  health: DependencyHealth,
  actions: AppActions,
): HTMLElement {
  const list = element('ul', 'dependency-cards');

  for (const dependency of dependencies) {
    const info = findDependencyHealth(health, dependency);
    const card = element('li', 'dependency-card');
    const head = element('div', 'dependency-card__head');
    head.append(
      element('code', 'dependency__name', dependency.name),
      element('span', `badge badge--${dependency.kind}`, DEPENDENCY_KIND_LABELS[dependency.kind]),
    );
    card.append(head);

    const versions = element('dl', 'dependency-card__versions');

    for (const [label, value, title] of [
      [
        'Current',
        info?.installedVersion
          ? formatVersion(info.installedVersion)
          : health.status === 'loading'
            ? '…'
            : health.status === 'error'
              ? '—'
              : 'Not installed',
        `Declared range: ${dependency.version}`,
      ],
      [
        'Next',
        formatVersion(info?.nextVersion),
        'Newest version allowed by your package.json range',
      ],
      [
        'Latest',
        formatVersion(info?.latestVersion),
        'Latest version published to the npm registry',
      ],
    ] as const) {
      const item = element('div', 'dependency-card__version');
      const term = element('dt', undefined, label);
      const valueNode = element(
        'dd',
        value === '—' || value === '…' || value === 'Not installed'
          ? 'health-none'
          : 'dependency-card__value',
      );
      valueNode.textContent = value;
      valueNode.title = title;
      item.append(term, valueNode);
      versions.append(item);
    }

    card.append(versions);
    card.append(renderHealthBadges(dependency, health, actions));
    list.append(card);
  }

  return list;
}

export function renderDependencies(
  dependencies: readonly DependencyInfo[],
  health: DependencyHealth,
  surface: WebviewSurface,
  actions: AppActions,
): HTMLElement {
  const panel = element('section', 'panel');
  panel.setAttribute('aria-label', 'npm dependencies');

  if (dependencies.length === 0) {
    panel.append(
      renderStatus(
        'empty',
        'No dependencies found',
        'This package.json does not list any dependencies yet.',
      ),
    );
    return panel;
  }

  const banner = renderHealthBanner(health, actions);

  if (banner) {
    panel.append(banner);
  }

  panel.append(
    surface === 'dashboard'
      ? renderTable(dependencies, health, actions)
      : renderCards(dependencies, health, actions),
  );

  return panel;
}
