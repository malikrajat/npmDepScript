import { describe, expect, it, vi } from 'vite-plus/test';
import type { ResolvedRunContext } from '../../src/core/scriptRunner';
import type { Packument } from '../../src/core/dependencyHealth';
import { DependencyHealthService, encodePackageName } from '../../src/host/dependencyHealthService';
import type { PackageSummary, VulnerabilityInfo } from '../../src/shared/types';

const packument: Packument = {
  latest: '2.0.0',
  versions: new Map([
    ['1.0.0', { version: '1.0.0', deprecated: null }],
    ['1.5.0', { version: '1.5.0', deprecated: null }],
    ['2.0.0', { version: '2.0.0', deprecated: null }],
  ]),
};

const context: ResolvedRunContext = {
  packageUri: 'file:///repo/package.json',
  packagePath: 'C:/repo/package.json',
  cwdPath: 'C:/repo',
  workingDirectoryLabel: 'repo',
  workspaceRootPath: 'C:/repo',
  runner: 'pnpm',
  scripts: new Map([['dev', 'vite']]),
  canRun: true,
  blockedReason: null,
  confirmBeforeRun: false,
};

function summary(): PackageSummary {
  return {
    pathLabel: 'package.json',
    name: 'demo',
    version: '1.0.0',
    description: null,
    packageManager: 'pnpm@9.0.0',
    scripts: [{ name: 'dev', command: 'vite' }],
    dependencies: [
      { name: 'alpha', version: '^1.0.0', kind: 'dependencies' },
      { name: 'beta', version: '^1.0.0', kind: 'devDependencies' },
    ],
    counts: {
      scripts: 1,
      dependencies: 1,
      devDependencies: 1,
      peerDependencies: 0,
      optionalDependencies: 0,
      totalDependencies: 2,
    },
  };
}

function vulnerability(): VulnerabilityInfo {
  return {
    packageName: 'alpha',
    installedVersion: null,
    severity: 'high',
    title: 'Alpha issue',
    advisoryId: 'GHSA-test',
    url: 'https://github.com/advisories/GHSA-test',
    vulnerableVersions: '<2.0.0',
    patchedVersions: '>=2.0.0',
    fixVersion: null,
    dev: null,
    paths: ['.>alpha'],
    directOwners: ['alpha'],
  };
}

function createAdapters() {
  return {
    getPackument: vi.fn(async () => packument),
    readInstalledVersion: vi.fn(async () => '1.0.0'),
    runAudit: vi.fn(async () => [vulnerability()]),
  };
}

describe('DependencyHealthService', () => {
  it('combines registry versions, installed versions, deprecation, and audit data', async () => {
    const adapters = createAdapters();
    const service = new DependencyHealthService(adapters);

    const health = await service.getHealth(summary(), context);

    expect(health.status).toBe('ready');
    expect(health.dependencies).toHaveLength(2);
    expect(health.dependencies[0]).toMatchObject({
      name: 'alpha',
      kind: 'dependencies',
      installedVersion: '1.0.0',
      nextVersion: '1.5.0',
      latestVersion: '2.0.0',
      deprecated: null,
    });
    expect(health.vulnerabilities).toHaveLength(1);
    expect(health.vulnerabilities[0]?.installedVersion).toBe('1.0.0');
    expect(health.counts.high).toBe(1);
    expect(health.counts.vulnerabilities).toBe(1);
    expect(health.auditError).toBeNull();
    expect(health.lastUpdated).toBeGreaterThan(0);
  });

  it('caches results until invalidated or forced', async () => {
    const adapters = createAdapters();
    const service = new DependencyHealthService(adapters);

    await service.getHealth(summary(), context);
    await service.getHealth(summary(), context);

    expect(adapters.getPackument).toHaveBeenCalledTimes(2);
    expect(adapters.runAudit).toHaveBeenCalledTimes(1);

    await service.getHealth(summary(), context, true);

    expect(adapters.getPackument).toHaveBeenCalledTimes(4);
    expect(adapters.runAudit).toHaveBeenCalledTimes(2);
    expect(service.getCached(context.packageUri)).not.toBeUndefined();
  });

  it('keeps version data when the audit fails', async () => {
    const adapters = createAdapters();
    adapters.runAudit.mockRejectedValueOnce(new Error('audit unavailable'));
    const service = new DependencyHealthService(adapters);

    const health = await service.getHealth(summary(), context);

    expect(health.status).toBe('ready');
    expect(health.dependencies).toHaveLength(2);
    expect(health.vulnerabilities).toEqual([]);
    expect(health.auditError).toBe('audit unavailable');
  });

  it('does not run audit when there are no dependencies', async () => {
    const adapters = createAdapters();
    const service = new DependencyHealthService(adapters);
    const emptySummary = summary();
    emptySummary.dependencies = [];

    const health = await service.getHealth(emptySummary, context);

    expect(health.status).toBe('ready');
    expect(health.dependencies).toEqual([]);
    expect(adapters.runAudit).not.toHaveBeenCalled();
  });

  it('clears the cache on invalidate', async () => {
    const service = new DependencyHealthService(createAdapters());

    await service.getHealth(summary(), context);
    expect(service.getCached(context.packageUri)).not.toBeUndefined();

    service.invalidate();

    expect(service.getCached(context.packageUri)).toBeUndefined();
  });

  it('encodes scoped package names for the registry URL', () => {
    expect(encodePackageName('alpha')).toBe('alpha');
    expect(encodePackageName('@scope/pkg')).toBe('@scope%2Fpkg');
  });
});
