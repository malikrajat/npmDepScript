import type { DependencyHealth, PackageSummary } from '../../shared/types';
import { button, element } from '../dom';
import type { AppActions, TabId } from '../uiTypes';

function tab(
  id: TabId,
  label: string,
  count: number | string,
  active: boolean,
  actions: AppActions,
): HTMLButtonElement {
  const node = button('', {
    className: 'tab',
    onClick: () => actions.setActiveTab(id),
  });
  node.dataset.tab = id;
  node.setAttribute('role', 'tab');
  node.setAttribute('aria-selected', String(active));
  node.append(element('span', 'tab__label', label), element('span', 'tab__count', String(count)));
  return node;
}

export function renderTabs(
  summary: PackageSummary,
  health: DependencyHealth,
  activeTab: TabId,
  actions: AppActions,
): HTMLElement {
  const healthCount = (count: number): number | string =>
    health.status === 'ready' ? count : health.status === 'error' ? '!' : '…';
  const nav = element('nav', 'tabs');
  nav.setAttribute('role', 'tablist');
  nav.setAttribute('aria-label', 'package.json sections');
  nav.append(
    tab('scripts', 'Scripts', summary.counts.scripts, activeTab === 'scripts', actions),
    tab(
      'dependencies',
      'Dependencies',
      summary.counts.totalDependencies,
      activeTab === 'dependencies',
      actions,
    ),
    tab(
      'deprecated',
      'Deprecated',
      healthCount(health.counts.deprecated),
      activeTab === 'deprecated',
      actions,
    ),
    tab(
      'vulnerabilities',
      'Vulnerabilities',
      healthCount(health.counts.vulnerabilities),
      activeTab === 'vulnerabilities',
      actions,
    ),
  );
  return nav;
}
