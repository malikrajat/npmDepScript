import { describe, expect, it } from 'vite-plus/test';
import {
  buildHealthCounts,
  computeDependencyHealthInfo,
  normalizePackument,
} from '../../src/core/dependencyHealth';
import type { DependencyInfo, VulnerabilityInfo } from '../../src/shared/types';

const packument = normalizePackument({
  'dist-tags': { latest: '2.0.0' },
  versions: {
    '1.2.3': { version: '1.2.3' },
    '1.3.0': { version: '1.3.0' },
    '1.5.0': { version: '1.5.0' },
    '2.0.0': { version: '2.0.0' },
    '2.1.0-beta.1': {
      version: '2.1.0-beta.1',
      deprecated: 'Prerelease is deprecated.',
    },
    '3.0.0': {
      version: '3.0.0',
      deprecated: 'Use the next package.',
    },
  },
});

const productionDependency: DependencyInfo = {
  name: 'alpha',
  version: '^1.2.3',
  kind: 'dependencies',
};

function vulnerability(severity: VulnerabilityInfo['severity']): VulnerabilityInfo {
  return {
    packageName: 'alpha',
    installedVersion: '1.2.3',
    severity,
    title: 'Example',
    advisoryId: 'GHSA-test',
    url: null,
    vulnerableVersions: '<2.0.0',
    patchedVersions: '>=2.0.0',
    fixVersion: null,
    dev: false,
    paths: [],
    directOwners: [],
  };
}

describe('normalizePackument', () => {
  it('extracts the latest tag and versions', () => {
    expect(packument).not.toBeNull();
    expect(packument?.latest).toBe('2.0.0');
    expect([...packument!.versions.keys()]).toContain('1.5.0');
  });

  it('rejects malformed packuments', () => {
    expect(normalizePackument(null)).toBeNull();
    expect(normalizePackument([])).toBeNull();
    expect(normalizePackument({ versions: [] })).toBeNull();
  });
});

describe('computeDependencyHealthInfo', () => {
  it('uses installed, wanted, and latest versions', () => {
    const info = computeDependencyHealthInfo(productionDependency, '1.2.3', packument);

    expect(info.installedVersion).toBe('1.2.3');
    expect(info.nextVersion).toBe('1.5.0');
    expect(info.latestVersion).toBe('2.0.0');
    expect(info.deprecated).toBeNull();
    expect(info.declaredRange).toBe('^1.2.3');
  });

  it('reads deprecation from the installed version', () => {
    const info = computeDependencyHealthInfo(
      { name: 'gamma', version: '^3.0.0', kind: 'devDependencies' },
      '3.0.0',
      packument,
    );

    expect(info.deprecated).toBe('Use the next package.');
    expect(info.nextVersion).toBe('3.0.0');
  });

  it('handles a missing installation and non-semver ranges', () => {
    const missing = computeDependencyHealthInfo(productionDependency, null, packument);
    expect(missing.installedVersion).toBeNull();
    expect(missing.deprecated).toBeNull();

    const workspaceDependency = computeDependencyHealthInfo(
      { name: 'local', version: 'workspace:*', kind: 'dependencies' },
      null,
      packument,
    );
    expect(workspaceDependency.nextVersion).toBeNull();
    expect(workspaceDependency.latestVersion).toBe('2.0.0');
  });
});

describe('buildHealthCounts', () => {
  it('counts deprecated dependencies and vulnerabilities by severity', () => {
    const dependencies = [
      computeDependencyHealthInfo(productionDependency, '1.2.3', packument),
      computeDependencyHealthInfo(
        { name: 'gamma', version: '^3.0.0', kind: 'devDependencies' },
        '3.0.0',
        packument,
      ),
    ];
    const counts = buildHealthCounts(dependencies, [
      vulnerability('critical'),
      vulnerability('high'),
      vulnerability('high'),
      vulnerability('info'),
    ]);

    expect(counts.deprecated).toBe(1);
    expect(counts.vulnerabilities).toBe(4);
    expect(counts.critical).toBe(1);
    expect(counts.high).toBe(2);
    expect(counts.info).toBe(1);
  });
});
