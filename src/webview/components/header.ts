import type { PackageSummary } from '../../shared/types';
import { button, element } from '../dom';
import type { AppView } from '../uiTypes';

function stat(value: number, label: string): HTMLElement {
  const item = element('div', 'stat');
  item.append(element('span', 'stat__value', String(value)), element('span', 'stat__label', label));
  return item;
}

function renderStats(summary: PackageSummary): HTMLElement {
  const stats = element('div', 'stats');
  stats.append(
    stat(summary.counts.scripts, 'scripts'),
    stat(summary.counts.dependencies, 'dependencies'),
    stat(summary.counts.devDependencies, 'dev deps'),
    stat(summary.counts.totalDependencies, 'total deps'),
  );
  return stats;
}

export function renderHeader({ state, actions }: AppView): HTMLElement {
  const header = element('header', 'header');
  const top = element('div', 'header__top');
  const titleBlock = element('div', 'header__title');

  titleBlock.append(element('p', 'eyebrow', 'npmDepScript'));
  titleBlock.append(element('h1', 'title', state.summary?.name ?? 'npmDepScript'));

  const metaParts: string[] = [];
  if (state.summary?.version) {
    metaParts.push(`v${state.summary.version}`);
  }
  if (state.workspaceName) {
    metaParts.push(state.workspaceName);
  }
  if (state.summary?.pathLabel) {
    metaParts.push(state.summary.pathLabel);
  }
  titleBlock.append(
    element('p', 'meta', metaParts.length > 0 ? metaParts.join(' · ') : 'No workspace open'),
  );

  if (state.summary?.description) {
    titleBlock.append(element('p', 'description', state.summary.description));
  }

  const actionBar = element('div', 'header__actions');
  actionBar.append(
    button('Refresh', {
      className: 'button button--secondary',
      action: 'refresh',
      title: 'Refresh the package.json summary',
      onClick: () => actions.refresh(),
    }),
  );

  if (state.surface === 'sidebar') {
    actionBar.append(
      button('Dashboard', {
        className: 'button',
        action: 'open-dashboard',
        title: 'Open the npmDepScript dashboard in an editor tab',
        onClick: () => actions.openDashboard(),
      }),
    );
  }

  actionBar.append(
    button('Diagnostics', {
      className: 'button button--secondary',
      action: 'download-diagnostics',
      title: 'Download extension diagnostics logs for support',
      onClick: () => actions.downloadDiagnostics(),
    }),
    button('package.json', {
      className: 'button button--secondary',
      action: 'open-package-json',
      title: 'Open the current package.json',
      onClick: () => actions.openPackageJson(),
    }),
  );

  top.append(titleBlock, actionBar);
  header.append(top);

  if (state.summary) {
    header.append(renderStats(state.summary));
  }

  return header;
}
