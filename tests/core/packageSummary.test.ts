import { describe, expect, it } from 'vite-plus/test';
import { parsePackageSummary } from '../../src/core/packageSummary';

const options = { pathLabel: 'package.json', fallbackName: 'fallback-app' };

describe('parsePackageSummary', () => {
  it('reads package details, scripts, and dependency groups', () => {
    const summary = parsePackageSummary(
      JSON.stringify({
        name: 'demo-app',
        version: '1.2.3',
        description: 'A demo package',
        packageManager: 'pnpm@9.15.0',
        scripts: {
          dev: 'vite',
          build: 'vite build',
        },
        dependencies: {
          zebra: '^1.0.0',
          alpha: '^2.0.0',
        },
        devDependencies: {
          middle: '^3.0.0',
        },
        peerDependencies: {
          react: '^19.0.0',
        },
        optionalDependencies: {
          fsevents: '^2.0.0',
        },
      }),
      options,
    );

    expect(summary.name).toBe('demo-app');
    expect(summary.version).toBe('1.2.3');
    expect(summary.description).toBe('A demo package');
    expect(summary.packageManager).toBe('pnpm@9.15.0');
    expect(summary.scripts).toEqual([
      { name: 'dev', command: 'vite' },
      { name: 'build', command: 'vite build' },
    ]);
    expect(summary.dependencies.map((dependency) => dependency.name)).toEqual([
      'alpha',
      'fsevents',
      'middle',
      'react',
      'zebra',
    ]);
    expect(summary.counts).toEqual({
      scripts: 2,
      dependencies: 2,
      devDependencies: 1,
      peerDependencies: 1,
      optionalDependencies: 1,
      totalDependencies: 5,
    });
  });

  it('falls back to the folder name and null optional fields', () => {
    const summary = parsePackageSummary('{}', {
      pathLabel: 'packages/app/package.json',
      fallbackName: 'app',
    });

    expect(summary.name).toBe('app');
    expect(summary.version).toBeNull();
    expect(summary.description).toBeNull();
    expect(summary.packageManager).toBeNull();
    expect(summary.scripts).toEqual([]);
    expect(summary.dependencies).toEqual([]);
    expect(summary.counts.totalDependencies).toBe(0);
  });

  it('ignores non-string script and dependency values', () => {
    const summary = parsePackageSummary(
      JSON.stringify({
        scripts: {
          valid: 'echo ok',
          invalid: 42,
          missing: null,
        },
        dependencies: {
          valid: '^1.0.0',
          invalid: { version: '1.0.0' },
        },
      }),
      options,
    );

    expect(summary.scripts).toEqual([{ name: 'valid', command: 'echo ok' }]);
    expect(summary.dependencies).toEqual([
      { name: 'valid', version: '^1.0.0', kind: 'dependencies' },
    ]);
  });

  it('strips a UTF-8 BOM before parsing', () => {
    const summary = parsePackageSummary(`\uFEFF{"name":"bom-app"}`, options);
    expect(summary.name).toBe('bom-app');
  });

  it('reports invalid JSON with a readable message', () => {
    expect(() => parsePackageSummary('{ nope', options)).toThrow(/^Could not read package\.json:/);
  });

  it('rejects package.json files that are not objects', () => {
    expect(() => parsePackageSummary('[]', options)).toThrow(
      'package.json must contain a JSON object.',
    );
  });
});
