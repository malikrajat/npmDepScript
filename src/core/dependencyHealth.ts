import { maxSatisfying, validRange } from 'semver';
import type {
  DependencyHealthInfo,
  DependencyInfo,
  HealthCounts,
  VulnerabilityInfo,
} from '../shared/types';
import { emptyHealthCounts } from '../shared/health';

export interface PackumentVersion {
  version: string;
  deprecated: string | null;
}

export interface Packument {
  latest: string | null;
  versions: Map<string, PackumentVersion>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizePackument(value: unknown): Packument | null {
  if (!isRecord(value) || !isRecord(value.versions)) {
    return null;
  }

  const versions = new Map<string, PackumentVersion>();

  for (const [version, raw] of Object.entries(value.versions)) {
    if (!isRecord(raw)) {
      continue;
    }

    versions.set(version, {
      version,
      deprecated: typeof raw.deprecated === 'string' ? raw.deprecated : null,
    });
  }

  const distTags = isRecord(value['dist-tags']) ? value['dist-tags'] : undefined;
  const latest = typeof distTags?.latest === 'string' ? distTags.latest : null;

  return { latest, versions };
}

export function computeDependencyHealthInfo(
  dependency: DependencyInfo,
  installedVersion: string | null,
  packument: Packument | null,
): DependencyHealthInfo {
  const declaredRange = dependency.version;
  const rangeIsValid = validRange(declaredRange) !== null;
  const versions = packument ? [...packument.versions.keys()] : [];
  const nextVersion = packument
    ? rangeIsValid
      ? maxSatisfying(versions, declaredRange, { includePrerelease: false })
      : declaredRange === 'latest'
        ? (packument.latest ?? maxSatisfying(versions, '*', { includePrerelease: false }))
        : null
    : null;
  const latestVersion =
    packument?.latest ??
    (packument && rangeIsValid ? maxSatisfying(versions, '*', { includePrerelease: false }) : null);
  const deprecated = installedVersion
    ? (packument?.versions.get(installedVersion)?.deprecated ?? null)
    : null;

  return {
    name: dependency.name,
    kind: dependency.kind,
    declaredRange,
    installedVersion,
    nextVersion,
    latestVersion,
    deprecated,
  };
}

export function countVulnerabilities(vulnerabilities: readonly VulnerabilityInfo[]): HealthCounts {
  const counts = emptyHealthCounts();

  counts.vulnerabilities = vulnerabilities.length;

  for (const vulnerability of vulnerabilities) {
    counts[vulnerability.severity] += 1;
  }

  return counts;
}

export function buildHealthCounts(
  dependencies: readonly DependencyHealthInfo[],
  vulnerabilities: readonly VulnerabilityInfo[],
): HealthCounts {
  const counts = countVulnerabilities(vulnerabilities);
  counts.deprecated = dependencies.filter((dependency) => dependency.deprecated !== null).length;

  return counts;
}
