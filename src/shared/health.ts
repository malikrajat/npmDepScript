import type {
  DependencyHealth,
  DependencyKind,
  HealthCounts,
  VulnerabilitySeverity,
} from './types';

export const SEVERITY_ORDER: readonly VulnerabilitySeverity[] = [
  'critical',
  'high',
  'moderate',
  'low',
  'info',
];

export function dependencyKey(kind: DependencyKind, name: string): string {
  return `${kind}::${name}`;
}

export function emptyHealthCounts(): HealthCounts {
  return {
    deprecated: 0,
    vulnerabilities: 0,
    critical: 0,
    high: 0,
    moderate: 0,
    low: 0,
    info: 0,
  };
}

export function createEmptyHealth(
  status: DependencyHealth['status'] = 'loading',
): DependencyHealth {
  return {
    status,
    dependencies: [],
    vulnerabilities: [],
    counts: emptyHealthCounts(),
    error: null,
    auditError: null,
    lastUpdated: null,
  };
}
