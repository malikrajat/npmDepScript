import { SEVERITY_ORDER } from '../../shared/health';
import type {
  DependencyHealth,
  VulnerabilityInfo,
  VulnerabilitySeverity,
} from '../../shared/types';
import { button, element } from '../dom';
import { advisoryUrl, formatVersion, severityLabel } from '../health';
import type { AppActions } from '../uiTypes';
import { renderStatus } from './status';

function vulnerabilityItem(vulnerability: VulnerabilityInfo, actions: AppActions): HTMLElement {
  const item = element('article', 'health-item');

  const head = element('div', 'health-item__head');
  head.append(
    element(
      'span',
      `severity-badge severity-badge--${vulnerability.severity}`,
      severityLabel(vulnerability.severity),
    ),
    element('code', 'health-item__name', vulnerability.packageName),
    element('span', 'health-item__version', formatVersion(vulnerability.installedVersion)),
  );

  if (vulnerability.dev !== null) {
    head.append(element('span', 'badge', vulnerability.dev ? 'dev' : 'prod'));
  }

  item.append(head);
  item.append(element('p', 'health-item__title', vulnerability.title));

  const meta = element('p', 'health-item__meta');
  meta.append(
    element('span', undefined, `Affected: ${vulnerability.vulnerableVersions ?? 'unknown'}`),
    element(
      'span',
      undefined,
      vulnerability.patchedVersions
        ? `Patched: ${vulnerability.patchedVersions}`
        : vulnerability.fixVersion
          ? `Fix: ${vulnerability.fixVersion}`
          : 'No fix listed',
    ),
  );

  if (vulnerability.paths.length > 0) {
    meta.title = vulnerability.paths.join('\n');
  }

  item.append(meta);

  const url = advisoryUrl(vulnerability);

  if (url) {
    item.append(
      button('Open advisory', {
        className: 'button button--secondary health-item__action',
        action: 'open-external',
        title: url,
        onClick: () => actions.openExternal(url),
      }),
    );
  }

  return item;
}

function severityGroup(
  severity: VulnerabilitySeverity,
  vulnerabilities: readonly VulnerabilityInfo[],
  actions: AppActions,
): HTMLElement {
  const section = element('section', 'health-group');
  const header = element('div', 'health-group__header');
  header.append(
    element('h2', `health-group__title health-group__title--${severity}`, severityLabel(severity)),
    element('span', 'health-group__count', String(vulnerabilities.length)),
  );
  section.append(header);

  const list = element('div', 'health-list');
  for (const vulnerability of vulnerabilities) {
    list.append(vulnerabilityItem(vulnerability, actions));
  }
  section.append(list);

  return section;
}

export function renderVulnerabilities(health: DependencyHealth, actions: AppActions): HTMLElement {
  const panel = element('section', 'panel');
  panel.setAttribute('aria-label', 'dependency vulnerabilities');

  if (health.status === 'loading') {
    panel.append(renderStatus('loading', 'Scanning dependencies for vulnerabilities…'));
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

  if (health.auditError) {
    const banner = element('div', 'health-banner health-banner--error');
    banner.append(
      element('span', undefined, health.auditError),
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
    panel.append(banner);
  }

  if (health.vulnerabilities.length === 0) {
    if (!health.auditError) {
      panel.append(
        renderStatus(
          'empty',
          'No known vulnerabilities found',
          'The package manager audit reported no vulnerabilities.',
        ),
      );
    }
    return panel;
  }

  for (const severity of SEVERITY_ORDER) {
    const vulnerabilities = health.vulnerabilities.filter(
      (vulnerability) => vulnerability.severity === severity,
    );

    if (vulnerabilities.length > 0) {
      panel.append(severityGroup(severity, vulnerabilities, actions));
    }
  }

  return panel;
}
