import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { createEmptyHealth } from '../../src/shared/health';
import type { DependencyHealth, PackageSummary, WebviewState } from '../../src/shared/types';
import { renderApp } from '../../src/webview/app';
import type { AppActions, TabId } from '../../src/webview/uiTypes';

function makeSummary(overrides: Partial<PackageSummary> = {}): PackageSummary {
  return {
    pathLabel: 'package.json',
    name: 'demo-app',
    version: '1.2.3',
    description: 'A demo package',
    packageManager: 'pnpm@9.15.0',
    scripts: [
      { name: 'dev', command: 'vite' },
      { name: 'build', command: 'vite build' },
    ],
    dependencies: [
      { name: 'alpha', version: '^1.0.0', kind: 'dependencies' },
      { name: 'beta', version: '^2.0.0', kind: 'devDependencies' },
    ],
    counts: {
      scripts: 2,
      dependencies: 1,
      devDependencies: 1,
      peerDependencies: 0,
      optionalDependencies: 0,
      totalDependencies: 2,
    },
    ...overrides,
  };
}

function makeHealth(overrides: Partial<DependencyHealth> = {}): DependencyHealth {
  return {
    ...createEmptyHealth('ready'),
    dependencies: [
      {
        name: 'alpha',
        kind: 'dependencies',
        declaredRange: '^1.0.0',
        installedVersion: '1.0.0',
        nextVersion: '1.5.0',
        latestVersion: '2.0.0',
        deprecated: null,
      },
      {
        name: 'beta',
        kind: 'devDependencies',
        declaredRange: '^2.0.0',
        installedVersion: '2.1.0',
        nextVersion: '2.3.0',
        latestVersion: '2.3.0',
        deprecated: 'Use gamma instead.',
      },
    ],
    vulnerabilities: [
      {
        packageName: 'alpha',
        installedVersion: '1.0.0',
        severity: 'high',
        title: 'Alpha has a known issue',
        advisoryId: 'GHSA-test',
        url: 'https://github.com/advisories/GHSA-test',
        vulnerableVersions: '<1.2.0',
        patchedVersions: '>=1.2.0',
        fixVersion: null,
        dev: false,
        paths: ['.>alpha'],
        directOwners: ['alpha'],
      },
    ],
    counts: {
      ...createEmptyHealth('ready').counts,
      deprecated: 1,
      vulnerabilities: 1,
      high: 1,
    },
    ...overrides,
  };
}

function makeState(overrides: Partial<WebviewState> = {}): WebviewState {
  return {
    surface: 'sidebar',
    workspaceName: 'demo-workspace',
    summary: makeSummary(),
    error: null,
    loading: false,
    runContext: {
      packageUri: 'file:///demo/package.json',
      runner: 'pnpm',
      workingDirectory: 'demo-workspace',
      canRun: true,
      blockedReason: null,
    },
    runStates: {},
    health: makeHealth(),
    packages: [],
    selectedPackageUri: null,
    ...overrides,
  };
}

interface Harness {
  root: HTMLElement;
  refresh: ReturnType<typeof vi.fn>;
  openDashboard: ReturnType<typeof vi.fn>;
  openPackageJson: ReturnType<typeof vi.fn>;
  selectPackage: ReturnType<typeof vi.fn>;
  openExternal: ReturnType<typeof vi.fn>;
  runScript: ReturnType<typeof vi.fn>;
  downloadDiagnostics: ReturnType<typeof vi.fn>;
  emailSupport: ReturnType<typeof vi.fn>;
  setActiveTab: ReturnType<typeof vi.fn>;
}

function createHarness(state = makeState(), activeTab: TabId = 'scripts'): Harness {
  const refresh = vi.fn();
  const openDashboard = vi.fn();
  const openPackageJson = vi.fn();
  const selectPackage = vi.fn();
  const openExternal = vi.fn();
  const runScript = vi.fn();
  const downloadDiagnostics = vi.fn();
  const emailSupport = vi.fn();
  const setActiveTab = vi.fn();

  const actions: AppActions = {
    refresh,
    openDashboard,
    openPackageJson,
    selectPackage,
    openExternal,
    runScript,
    downloadDiagnostics,
    emailSupport,
    setActiveTab,
  };

  const root = document.createElement('div');
  document.body.append(root);
  renderApp(root, state, activeTab, actions);

  return {
    root,
    refresh,
    openDashboard,
    openPackageJson,
    selectPackage,
    openExternal,
    runScript,
    downloadDiagnostics,
    emailSupport,
    setActiveTab,
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('renderApp', () => {
  it('renders the package summary, stats, and scripts', () => {
    const { root } = createHarness();
    const text = root.textContent ?? '';

    expect(text).toContain('demo-app');
    expect(text).toContain('v1.2.3');
    expect(text).toContain('demo-workspace');
    expect(text).toContain('A demo package');
    expect(root.querySelectorAll('.stat')).toHaveLength(4);
    expect(root.querySelectorAll('.script')).toHaveLength(2);
    expect(root.querySelector('[data-tab="scripts"]')?.getAttribute('aria-selected')).toBe('true');
    expect(root.querySelector('[data-tab="dependencies"]')?.getAttribute('aria-selected')).toBe(
      'false',
    );
  });

  it('asks the host to switch tabs', () => {
    const { root, setActiveTab } = createHarness();

    root.querySelector<HTMLButtonElement>('[data-tab="dependencies"]')?.click();

    expect(setActiveTab).toHaveBeenCalledWith('dependencies');
  });

  it('renders dependency cards with health details in the sidebar', () => {
    const { root } = createHarness(makeState(), 'dependencies');

    expect(root.querySelectorAll('.dependency-card')).toHaveLength(2);
    const text = root.textContent ?? '';
    expect(text).toContain('alpha');
    expect(text).toContain('1.0.0');
    expect(text).toContain('1.5.0');
    expect(text).toContain('2.0.0');
    expect(text).toContain('Deprecated');
    expect(text).toContain('⚠ 1');
    expect(root.querySelector('.badge--dependencies')?.textContent).toBe('prod');
    expect(root.querySelector('.badge--devDependencies')?.textContent).toBe('dev');
  });

  it('renders the dependency table on the dashboard', () => {
    const { root } = createHarness(
      makeState({ surface: 'dashboard', health: createEmptyHealth('ready') }),
      'dependencies',
    );

    const headers = [...root.querySelectorAll('th')].map((header) => header.textContent);
    expect(headers).toEqual(['Package', 'Type', 'Current', 'Next', 'Latest', 'Health']);
    expect(root.querySelectorAll('.dependency-table__row')).toHaveLength(2);
    expect(root.textContent).toContain('Not installed');
  });

  it('renders four tabs with health counts', () => {
    const { root } = createHarness();

    expect(root.querySelectorAll('.tab')).toHaveLength(4);
    expect(root.querySelector('[data-tab="deprecated"] .tab__count')?.textContent).toBe('1');
    expect(root.querySelector('[data-tab="vulnerabilities"] .tab__count')?.textContent).toBe('1');
  });

  it('opens the relevant tab from default-page health badges', () => {
    const { root, setActiveTab } = createHarness(makeState(), 'dependencies');

    root
      .querySelector<HTMLButtonElement>('[data-action="open-tab"][data-tab="deprecated"]')
      ?.click();
    expect(setActiveTab).toHaveBeenCalledWith('deprecated');

    root
      .querySelector<HTMLButtonElement>('[data-action="open-tab"][data-tab="vulnerabilities"]')
      ?.click();
    expect(setActiveTab).toHaveBeenCalledWith('vulnerabilities');
  });

  it('groups deprecated dependencies by production and development', () => {
    const { root, openExternal } = createHarness(
      makeState({
        health: makeHealth({
          dependencies: [
            {
              name: 'prod-old',
              kind: 'dependencies',
              declaredRange: '^1.0.0',
              installedVersion: '1.0.0',
              nextVersion: '1.0.0',
              latestVersion: '1.0.0',
              deprecated: 'Use prod-new.',
            },
            {
              name: 'dev-old',
              kind: 'devDependencies',
              declaredRange: '^2.0.0',
              installedVersion: '2.0.0',
              nextVersion: '2.0.0',
              latestVersion: '2.0.0',
              deprecated: 'Use dev-new.',
            },
          ],
        }),
      }),
      'deprecated',
    );

    expect(root.textContent).toContain('Production');
    expect(root.textContent).toContain('Development');
    expect(root.textContent).toContain('Use prod-new.');
    expect(root.textContent).toContain('Use dev-new.');

    root.querySelector<HTMLButtonElement>('[data-action="open-external"]')?.click();
    expect(openExternal).toHaveBeenCalledWith('https://www.npmjs.com/package/prod-old');
  });

  it('renders vulnerabilities grouped by severity and opens advisories', () => {
    const { root, openExternal } = createHarness(makeState(), 'vulnerabilities');

    expect(root.textContent).toContain('High');
    expect(root.textContent).toContain('Alpha has a known issue');
    expect(root.textContent).toContain('Patched: >=1.2.0');

    root.querySelector<HTMLButtonElement>('[data-action="open-external"]')?.click();
    expect(openExternal).toHaveBeenCalledWith('https://github.com/advisories/GHSA-test');
  });

  it('shows health loading and empty states', () => {
    const loading = createHarness(
      makeState({ health: createEmptyHealth('loading') }),
      'vulnerabilities',
    );
    expect(loading.root.textContent).toContain('Scanning dependencies');

    const empty = createHarness(
      makeState({
        health: {
          ...createEmptyHealth('ready'),
          dependencies: [],
        },
      }),
      'deprecated',
    );
    expect(empty.root.textContent).toContain('No deprecated dependencies found');
  });

  it('requests a refresh from the header button', () => {
    const { root, refresh } = createHarness();

    root.querySelector<HTMLButtonElement>('[data-action="refresh"]')?.click();

    expect(refresh).toHaveBeenCalledOnce();
  });

  it('requests the dashboard and package.json from their buttons', () => {
    const { root, openDashboard, openPackageJson } = createHarness();

    root.querySelector<HTMLButtonElement>('[data-action="open-dashboard"]')?.click();
    root.querySelector<HTMLButtonElement>('[data-action="open-package-json"]')?.click();

    expect(openDashboard).toHaveBeenCalledOnce();
    expect(openPackageJson).toHaveBeenCalledOnce();
  });

  it('hides the dashboard button on the dashboard surface', () => {
    const { root } = createHarness(makeState({ surface: 'dashboard' }));

    expect(root.querySelector('.app--dashboard')).not.toBeNull();
    expect(root.querySelector('[data-action="open-dashboard"]')).toBeNull();
  });

  it('offers a package picker when the workspace has multiple package.json files', () => {
    const { root, selectPackage } = createHarness(
      makeState({
        packages: [
          { uri: 'file:///demo/app/package.json', name: 'app', label: 'app/package.json' },
          { uri: 'file:///demo/lib/package.json', name: 'lib', label: 'lib/package.json' },
        ],
        selectedPackageUri: 'file:///demo/app/package.json',
      }),
    );

    const select = root.querySelector<HTMLSelectElement>('[data-action="select-package"]');
    expect(select).not.toBeNull();
    expect(select?.value).toBe('file:///demo/app/package.json');
    expect(select?.options).toHaveLength(2);

    if (select) {
      select.value = 'file:///demo/lib/package.json';
      select.dispatchEvent(new Event('change'));
    }

    expect(selectPackage).toHaveBeenCalledWith('file:///demo/lib/package.json');
  });

  it('hides the package picker when only one package.json exists', () => {
    const { root } = createHarness(
      makeState({
        packages: [{ uri: 'file:///demo/package.json', name: 'demo-app', label: 'package.json' }],
        selectedPackageUri: 'file:///demo/package.json',
      }),
    );

    expect(root.querySelector('[data-action="select-package"]')).toBeNull();
  });

  it('runs a script from its row button', () => {
    const { root, runScript } = createHarness();

    root.querySelector<HTMLButtonElement>('[data-action="run-script"][data-script="dev"]')?.click();

    expect(runScript).toHaveBeenCalledWith('dev');
  });

  it('downloads diagnostics and opens the support email action', () => {
    const { root, downloadDiagnostics, emailSupport } = createHarness();

    root.querySelector<HTMLButtonElement>('[data-action="download-diagnostics"]')?.click();
    root.querySelector<HTMLButtonElement>('[data-action="email-support"]')?.click();

    expect(downloadDiagnostics).toHaveBeenCalledOnce();
    expect(emailSupport).toHaveBeenCalledOnce();
  });

  it('changes Run to Restart and shows running status', () => {
    const { root } = createHarness(
      makeState({ runStates: { dev: { status: 'running', exitCode: null, active: true } } }),
    );

    const button = root.querySelector<HTMLButtonElement>(
      '[data-action="run-script"][data-script="dev"]',
    );

    expect(button?.textContent).toBe('Restart');
    expect(root.textContent).toContain('Running');
    expect(button?.disabled).toBe(false);
  });

  it('keeps the restart control while the exit status is unavailable', () => {
    const { root } = createHarness(
      makeState({ runStates: { dev: { status: 'unknown', exitCode: null, active: true } } }),
    );

    const button = root.querySelector<HTMLButtonElement>(
      '[data-action="run-script"][data-script="dev"]',
    );

    expect(button?.textContent).toBe('Restart');
    expect(root.textContent).toContain('Started');
  });

  it('shows success and failure results', () => {
    const success = createHarness(
      makeState({ runStates: { dev: { status: 'success', exitCode: 0, active: false } } }),
    );
    expect(success.root.textContent).toContain('Done');

    const failure = createHarness(
      makeState({ runStates: { dev: { status: 'failed', exitCode: 1, active: false } } }),
    );
    expect(failure.root.textContent).toContain('Failed (1)');
  });

  it('disables run buttons and shows the blocking reason', () => {
    const { root } = createHarness(
      makeState({
        runContext: {
          packageUri: 'file:///demo/package.json',
          runner: 'pnpm',
          workingDirectory: 'demo-workspace',
          canRun: false,
          blockedReason: 'Save package.json before running a script.',
        },
      }),
    );

    const button = root.querySelector<HTMLButtonElement>(
      '[data-action="run-script"][data-script="dev"]',
    );

    expect(button?.disabled).toBe(true);
    expect(button?.title).toContain('Save package.json before running a script.');
    expect(root.textContent).toContain('Save package.json before running a script.');
  });

  it('puts the command, runner, and folder in the tooltip', () => {
    const { root } = createHarness();

    const button = root.querySelector<HTMLButtonElement>(
      '[data-action="run-script"][data-script="dev"]',
    );

    expect(button?.title).toContain('Run "dev"');
    expect(button?.title).toContain('Terminal command: pnpm run dev');
    expect(button?.title).toContain('Runner: pnpm');
    expect(button?.title).toContain('Folder: demo-workspace');
  });

  it('does not render a separate stop button', () => {
    const { root } = createHarness();

    expect(root.querySelector('[data-action="stop-script"]')).toBeNull();
  });

  it('renders a loading state before the first host message', () => {
    const { root } = createHarness(makeState({ summary: null, loading: true }));

    expect(root.textContent).toContain('Looking for package.json');
    expect(root.querySelector('.spinner')).not.toBeNull();
    expect(root.querySelector('.tabs')).toBeNull();
  });

  it('renders an empty state when there is no package.json', () => {
    const { root } = createHarness(makeState({ summary: null }));

    expect(root.textContent).toContain('No package.json found');
    expect(root.querySelector('.tabs')).toBeNull();
  });

  it('renders an error state with a retry button', () => {
    const { root, refresh } = createHarness(
      makeState({ summary: null, error: 'Could not read package.json: Unexpected token' }),
    );

    expect(root.textContent).toContain('Could not load package.json');
    expect(root.textContent).toContain('Unexpected token');

    root.querySelector<HTMLButtonElement>('.status [data-action="refresh"]')?.click();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('renders empty lists without crashing', () => {
    const emptyScripts = createHarness(
      makeState({
        summary: makeSummary({
          scripts: [],
          counts: { ...makeSummary().counts, scripts: 0 },
        }),
      }),
    );
    expect(emptyScripts.root.textContent).toContain('No scripts found');

    const emptyDependencies = createHarness(
      makeState({
        summary: makeSummary({
          dependencies: [],
          counts: { ...makeSummary().counts, totalDependencies: 0 },
        }),
      }),
      'dependencies',
    );
    expect(emptyDependencies.root.textContent).toContain('No dependencies found');
  });

  it('treats package data as text instead of markup', () => {
    const summary = makeSummary({ name: '<img src=x onerror="alert(1)">' });
    const { root } = createHarness(makeState({ summary }));

    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent).toContain('<img src=x');
  });
});
