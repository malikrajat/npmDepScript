import { DEPENDENCY_KIND_LABELS, isDevelopmentKind } from '../../shared/dependencyKind';
import type { DependencyHealth, DependencyHealthInfo } from '../../shared/types';
import { button, element } from '../dom';
import { formatVersion, npmPackageUrl } from '../health';
import type { AppActions } from '../uiTypes';
import { renderStatus } from './status';

function renderDeprecatedItem(info: DependencyHealthInfo, actions: AppActions): HTMLElement {
  const item = element('article', 'health-item');

  const head = element('div', 'health-item__head');
  head.append(
    element('code', 'health-item__name', info.name),
    element('span', `badge badge--${info.kind}`, DEPENDENCY_KIND_LABELS[info.kind]),
    element('span', 'health-badge health-badge--deprecated', 'Deprecated'),
  );
  item.append(head);

  const versions = element('p', 'health-item__meta');
  versions.append(
    element('span', undefined, `Installed: ${formatVersion(info.installedVersion)}`),
    element('span', undefined, `Latest: ${formatVersion(info.latestVersion)}`),
    element('span', undefined, `Range: ${info.declaredRange}`),
  );
  item.append(versions);

  if (info.deprecated) {
    item.append(element('p', 'health-item__message', info.deprecated));
  }

  item.append(
    button('Open on npm', {
      className: 'button button--secondary health-item__action',
      action: 'open-external',
      title: `Open ${info.name} on npm`,
      onClick: () => actions.openExternal(npmPackageUrl(info.name)),
    }),
  );

  return item;
}

function renderGroup(
  title: string,
  items: readonly DependencyHealthInfo[],
  actions: AppActions,
): HTMLElement {
  const section = element('section', 'health-group');
  const header = element('div', 'health-group__header');
  header.append(
    element('h2', 'health-group__title', title),
    element('span', 'health-group__count', String(items.length)),
  );
  section.append(header);

  const list = element('div', 'health-list');
  for (const item of items) {
    list.append(renderDeprecatedItem(item, actions));
  }
  section.append(list);

  return section;
}

export function renderDeprecated(health: DependencyHealth, actions: AppActions): HTMLElement {
  const panel = element('section', 'panel');
  panel.setAttribute('aria-label', 'deprecated dependencies');

  if (health.status === 'loading') {
    panel.append(renderStatus('loading', 'Loading deprecated dependencies…'));
    return panel;
  }

  if (health.status === 'error') {
    panel.append(
      renderStatus(
        'error',
        'Could not load dependency health',
        health.error ?? 'The dependency health request failed.',
        () => actions.refresh(),
        () => actions.downloadDiagnostics(),
      ),
    );
    return panel;
  }

  const deprecated = health.dependencies.filter((dependency) => dependency.deprecated);

  if (deprecated.length === 0) {
    panel.append(
      renderStatus(
        'empty',
        'No deprecated dependencies found',
        'No installed direct dependency is marked deprecated on npm.',
      ),
    );
    return panel;
  }

  const production = deprecated.filter((dependency) => !isDevelopmentKind(dependency.kind));
  const development = deprecated.filter((dependency) => isDevelopmentKind(dependency.kind));

  if (production.length > 0) {
    panel.append(renderGroup('Production', production, actions));
  }

  if (development.length > 0) {
    panel.append(renderGroup('Development', development, actions));
  }

  return panel;
}
