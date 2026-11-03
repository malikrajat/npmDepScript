import type { VulnerabilityInfo, VulnerabilitySeverity } from '../shared/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asId(value: unknown): string | null {
  if (typeof value === 'string') {
    return value.trim().length > 0 ? value.trim() : null;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === 'string');
}

export function normalizeSeverity(value: unknown): VulnerabilitySeverity {
  switch (value) {
    case 'critical':
      return 'critical';
    case 'high':
      return 'high';
    case 'moderate':
      return 'moderate';
    case 'low':
      return 'low';
    default:
      return 'info';
  }
}

function directOwnerFromPath(path: string): string | null {
  const trimmed = path.trim();

  if (trimmed.startsWith('.')) {
    const parts = trimmed
      .split('>')
      .map((part) => part.trim())
      .filter(Boolean);

    return parts[1] ?? null;
  }

  const marker = 'node_modules/';
  const markerIndex = trimmed.indexOf(marker);
  const normalized = markerIndex >= 0 ? trimmed.slice(markerIndex + marker.length) : trimmed;
  const segments = normalized.split('/');

  if (normalized.startsWith('@')) {
    return segments.slice(0, 2).join('/');
  }

  return segments[0] ?? null;
}

export function directOwnersFromPaths(paths: readonly string[]): string[] {
  const owners = new Set<string>();

  for (const path of paths) {
    const owner = directOwnerFromPath(path);

    if (owner) {
      owners.add(owner);
    }
  }

  return [...owners];
}

function dedupe(vulnerabilities: VulnerabilityInfo[]): VulnerabilityInfo[] {
  const seen = new Set<string>();
  const result: VulnerabilityInfo[] = [];

  for (const vulnerability of vulnerabilities) {
    const key = [
      vulnerability.packageName,
      vulnerability.advisoryId,
      vulnerability.installedVersion ?? '',
    ].join('|');

    if (!seen.has(key)) {
      seen.add(key);
      result.push(vulnerability);
    }
  }

  return result;
}

function createVulnerability(options: {
  packageName: string;
  installedVersion: string | null;
  severity: unknown;
  title: string;
  advisoryId: string;
  url: string | null;
  vulnerableVersions: string | null;
  patchedVersions: string | null;
  fixVersion: string | null;
  dev: boolean | null;
  paths: string[];
}): VulnerabilityInfo {
  return {
    packageName: options.packageName,
    installedVersion: options.installedVersion,
    severity: normalizeSeverity(options.severity),
    title: options.title,
    advisoryId: options.advisoryId,
    url: options.url,
    vulnerableVersions: options.vulnerableVersions,
    patchedVersions: options.patchedVersions,
    fixVersion: options.fixVersion,
    dev: options.dev,
    paths: options.paths,
    directOwners: directOwnersFromPaths(options.paths),
  };
}

function parsePnpmAdvisory(
  advisory: Record<string, unknown>,
  fallbackId: string,
): VulnerabilityInfo[] {
  const packageName = asString(advisory.module_name) ?? asString(advisory.name);

  if (!packageName) {
    return [];
  }

  const title = asString(advisory.title) ?? `Vulnerability in ${packageName}`;
  const advisoryId = asString(advisory.github_advisory_id) ?? asId(advisory.id) ?? fallbackId;
  const findings = Array.isArray(advisory.findings) ? advisory.findings.filter(isRecord) : [];

  if (findings.length === 0) {
    return [
      createVulnerability({
        packageName,
        installedVersion: null,
        severity: advisory.severity,
        title,
        advisoryId,
        url: asString(advisory.url),
        vulnerableVersions: asString(advisory.vulnerable_versions),
        patchedVersions: asString(advisory.patched_versions),
        fixVersion: null,
        dev: null,
        paths: [],
      }),
    ];
  }

  return findings.map((finding) => {
    const paths = stringArray(finding.paths);

    return createVulnerability({
      packageName,
      installedVersion: asString(finding.version),
      severity: advisory.severity,
      title,
      advisoryId,
      url: asString(advisory.url),
      vulnerableVersions: asString(advisory.vulnerable_versions),
      patchedVersions: asString(advisory.patched_versions),
      fixVersion: null,
      dev: typeof finding.dev === 'boolean' ? finding.dev : null,
      paths,
    });
  });
}

export function parsePnpmAudit(value: unknown): VulnerabilityInfo[] {
  if (!isRecord(value) || !isRecord(value.advisories)) {
    return [];
  }

  const vulnerabilities: VulnerabilityInfo[] = [];

  for (const [key, advisory] of Object.entries(value.advisories)) {
    if (isRecord(advisory)) {
      vulnerabilities.push(...parsePnpmAdvisory(advisory, key));
    }
  }

  return dedupe(vulnerabilities);
}

export function parseNpmAudit(value: unknown): VulnerabilityInfo[] {
  if (!isRecord(value) || !isRecord(value.vulnerabilities)) {
    return [];
  }

  const vulnerabilities: VulnerabilityInfo[] = [];

  for (const [name, raw] of Object.entries(value.vulnerabilities)) {
    if (!isRecord(raw)) {
      continue;
    }

    const packageName = asString(raw.name) ?? name;
    const paths = stringArray(raw.nodes);
    const fix = isRecord(raw.fixAvailable) ? raw.fixAvailable : null;
    const fixVersion = fix ? asString(fix.version) : null;
    const via = Array.isArray(raw.via) ? raw.via.filter(isRecord) : [];

    if (via.length === 0) {
      vulnerabilities.push(
        createVulnerability({
          packageName,
          installedVersion: null,
          severity: raw.severity,
          title: asString(raw.title) ?? `Vulnerability in ${packageName}`,
          advisoryId: packageName,
          url: null,
          vulnerableVersions: asString(raw.range),
          patchedVersions: null,
          fixVersion,
          dev: null,
          paths,
        }),
      );
      continue;
    }

    for (const advisory of via) {
      const advisoryName = asString(advisory.name) ?? packageName;
      const advisoryId = asId(advisory.source) ?? asString(advisory.url) ?? advisoryName;

      vulnerabilities.push(
        createVulnerability({
          packageName: advisoryName,
          installedVersion: null,
          severity: advisory.severity ?? raw.severity,
          title: asString(advisory.title) ?? `Vulnerability in ${advisoryName}`,
          advisoryId,
          url: asString(advisory.url),
          vulnerableVersions: asString(advisory.range),
          patchedVersions: null,
          fixVersion,
          dev: null,
          paths,
        }),
      );
    }
  }

  return dedupe(vulnerabilities);
}

export function parseYarnClassicAudit(stdout: string): VulnerabilityInfo[] {
  const vulnerabilities: VulnerabilityInfo[] = [];

  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) {
      continue;
    }

    let event: unknown;

    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }

    if (
      !isRecord(event) ||
      event.type !== 'auditAdvisory' ||
      !isRecord(event.data) ||
      !isRecord(event.data.advisory)
    ) {
      continue;
    }

    const advisory = event.data.advisory;
    const resolution = isRecord(event.data.resolution) ? event.data.resolution : null;
    const packageName = asString(advisory.module_name);

    if (!packageName) {
      continue;
    }

    const title = asString(advisory.title) ?? `Vulnerability in ${packageName}`;
    const advisoryId = asString(advisory.github_advisory_id) ?? asId(advisory.id) ?? packageName;
    const resolutionPaths =
      resolution && typeof resolution.path === 'string' ? [resolution.path] : [];
    const resolutionDev = resolution && typeof resolution.dev === 'boolean' ? resolution.dev : null;
    const findings = Array.isArray(advisory.findings) ? advisory.findings.filter(isRecord) : [];

    if (findings.length === 0) {
      vulnerabilities.push(
        createVulnerability({
          packageName,
          installedVersion: null,
          severity: advisory.severity,
          title,
          advisoryId,
          url: asString(advisory.url),
          vulnerableVersions: asString(advisory.vulnerable_versions),
          patchedVersions: asString(advisory.patched_versions),
          fixVersion: null,
          dev: resolutionDev,
          paths: resolutionPaths,
        }),
      );
      continue;
    }

    for (const finding of findings) {
      const paths = stringArray(finding.paths);

      vulnerabilities.push(
        createVulnerability({
          packageName,
          installedVersion: asString(finding.version),
          severity: advisory.severity,
          title,
          advisoryId,
          url: asString(advisory.url),
          vulnerableVersions: asString(advisory.vulnerable_versions),
          patchedVersions: asString(advisory.patched_versions),
          fixVersion: null,
          dev: typeof finding.dev === 'boolean' ? finding.dev : resolutionDev,
          paths: paths.length > 0 ? paths : resolutionPaths,
        }),
      );
    }
  }

  return dedupe(vulnerabilities);
}

export function parseAuditOutput(stdout: string): VulnerabilityInfo[] {
  const trimmed = stdout.trim();

  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsed: unknown;

    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return parseYarnClassicAudit(trimmed);
    }

    if (isRecord(parsed) && parsed.type === 'auditAdvisory') {
      return parseYarnClassicAudit(trimmed);
    }

    if (isRecord(parsed) && isRecord(parsed.advisories)) {
      return parsePnpmAudit(parsed);
    }

    if (isRecord(parsed) && isRecord(parsed.vulnerabilities)) {
      return parseNpmAudit(parsed);
    }

    return [];
  }

  return parseYarnClassicAudit(trimmed);
}
