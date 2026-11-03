import { dependencyKey, SEVERITY_ORDER } from '../shared/health';
import type {
  DependencyHealth,
  DependencyHealthInfo,
  DependencyInfo,
  VulnerabilityInfo,
  VulnerabilitySeverity,
} from '../shared/types';

export function findDependencyHealth(
  health: DependencyHealth,
  dependency: DependencyInfo,
): DependencyHealthInfo | undefined {
  const key = dependencyKey(dependency.kind, dependency.name);

  return health.dependencies.find((info) => dependencyKey(info.kind, info.name) === key);
}

export function vulnerabilitiesForDependency(
  health: DependencyHealth,
  dependency: DependencyInfo,
): VulnerabilityInfo[] {
  return health.vulnerabilities.filter(
    (vulnerability) =>
      vulnerability.packageName === dependency.name ||
      vulnerability.directOwners.includes(dependency.name),
  );
}

export function formatVersion(value: string | null | undefined): string {
  return value && value.length > 0 ? value : '—';
}

export function npmPackageUrl(name: string): string {
  return `https://www.npmjs.com/package/${name}`;
}

export function advisoryUrl(vulnerability: VulnerabilityInfo): string | null {
  if (vulnerability.url) {
    return vulnerability.url;
  }

  if (/^GHSA-/i.test(vulnerability.advisoryId)) {
    return `https://github.com/advisories/${vulnerability.advisoryId}`;
  }

  if (/^\d+$/.test(vulnerability.advisoryId)) {
    return `https://www.npmjs.com/advisories/${vulnerability.advisoryId}`;
  }

  return null;
}

export function severityLabel(severity: VulnerabilitySeverity): string {
  return severity.charAt(0).toUpperCase() + severity.slice(1);
}

export function highestSeverity(
  vulnerabilities: readonly VulnerabilityInfo[],
): VulnerabilitySeverity | null {
  for (const severity of SEVERITY_ORDER) {
    if (vulnerabilities.some((vulnerability) => vulnerability.severity === severity)) {
      return severity;
    }
  }

  return null;
}
