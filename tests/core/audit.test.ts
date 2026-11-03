import { describe, expect, it } from 'vite-plus/test';
import {
  parseAuditOutput,
  parseNpmAudit,
  parsePnpmAudit,
  parseYarnClassicAudit,
} from '../../src/core/audit';

const pnpmReport = {
  advisories: {
    '1244012': {
      findings: [
        {
          version: '1.0.0',
          paths: ['.>@scope/app>minimatch'],
          dev: true,
        },
      ],
      module_name: 'minimatch',
      severity: 'moderate',
      title: 'minimatch denial of service',
      url: 'https://github.com/advisories/GHSA-test',
      vulnerable_versions: '<2.0.0',
      patched_versions: '>=2.0.0',
      github_advisory_id: 'GHSA-test',
    },
  },
};

const npmReport = {
  auditReportVersion: 2,
  vulnerabilities: {
    minimatch: {
      name: 'minimatch',
      severity: 'high',
      via: [
        {
          source: 42,
          name: 'minimatch',
          title: 'minimatch issue',
          url: 'https://github.com/advisories/GHSA-npm',
          range: '<2.0.0',
          severity: 'high',
        },
      ],
      nodes: ['node_modules/foo/node_modules/minimatch'],
      fixAvailable: {
        name: 'foo',
        version: '2.0.0',
        isSemVerMajor: true,
      },
    },
  },
};

const yarnLine = JSON.stringify({
  type: 'auditAdvisory',
  data: {
    resolution: {
      path: '.>foo>bar',
      dev: true,
    },
    advisory: {
      findings: [
        {
          version: '1.0.0',
          paths: ['.>foo>bar'],
          dev: true,
        },
      ],
      module_name: 'bar',
      severity: 'low',
      title: 'Yarn issue',
      url: 'https://github.com/advisories/GHSA-yarn',
      vulnerable_versions: '<2.0.0',
      patched_versions: '>=2.0.0',
      github_advisory_id: 'GHSA-yarn',
    },
  },
});

describe('pnpm audit parsing', () => {
  it('normalizes advisories, findings, paths, and deprecation data', () => {
    const vulnerabilities = parsePnpmAudit(pnpmReport);

    expect(vulnerabilities).toHaveLength(1);
    expect(vulnerabilities[0]).toMatchObject({
      packageName: 'minimatch',
      installedVersion: '1.0.0',
      severity: 'moderate',
      title: 'minimatch denial of service',
      advisoryId: 'GHSA-test',
      vulnerableVersions: '<2.0.0',
      patchedVersions: '>=2.0.0',
      dev: true,
      directOwners: ['@scope/app'],
    });
  });

  it('ignores an invalid report', () => {
    expect(parsePnpmAudit(null)).toEqual([]);
    expect(parsePnpmAudit({})).toEqual([]);
  });
});

describe('npm audit parsing', () => {
  it('normalizes npm v2 vulnerabilities and fix information', () => {
    const vulnerabilities = parseNpmAudit(npmReport);

    expect(vulnerabilities).toHaveLength(1);
    expect(vulnerabilities[0]).toMatchObject({
      packageName: 'minimatch',
      severity: 'high',
      title: 'minimatch issue',
      url: 'https://github.com/advisories/GHSA-npm',
      vulnerableVersions: '<2.0.0',
      fixVersion: '2.0.0',
      directOwners: ['foo'],
    });
  });
});

describe('yarn classic audit parsing', () => {
  it('normalizes auditAdvisory NDJSON lines', () => {
    const vulnerabilities = parseYarnClassicAudit(
      `${yarnLine}\n${JSON.stringify({ type: 'auditSummary', data: {} })}`,
    );

    expect(vulnerabilities).toHaveLength(1);
    expect(vulnerabilities[0]).toMatchObject({
      packageName: 'bar',
      installedVersion: '1.0.0',
      severity: 'low',
      dev: true,
      directOwners: ['foo'],
    });
  });
});

describe('parseAuditOutput', () => {
  it('detects pnpm, npm, and yarn formats', () => {
    expect(parseAuditOutput(JSON.stringify(pnpmReport))).toHaveLength(1);
    expect(parseAuditOutput(JSON.stringify(npmReport))).toHaveLength(1);
    expect(parseAuditOutput(yarnLine)).toHaveLength(1);
  });

  it('returns nothing for empty or malformed output', () => {
    expect(parseAuditOutput('')).toEqual([]);
    expect(parseAuditOutput('not json')).toEqual([]);
    expect(parseAuditOutput('{}')).toEqual([]);
  });

  it('deduplicates the same package, advisory, and version', () => {
    const duplicate = {
      advisories: {
        a: {
          findings: [{ version: '1.0.0', paths: ['.>foo>bar'] }],
          module_name: 'bar',
          severity: 'high',
          title: 'Issue',
          github_advisory_id: 'GHSA-same',
        },
        b: {
          findings: [{ version: '1.0.0', paths: ['.>foo>bar'] }],
          module_name: 'bar',
          severity: 'high',
          title: 'Issue',
          github_advisory_id: 'GHSA-same',
        },
      },
    };

    expect(parsePnpmAudit(duplicate)).toHaveLength(1);
  });
});
