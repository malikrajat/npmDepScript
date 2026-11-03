import { describe, expect, it, vi } from 'vite-plus/test';
import {
  ScriptRunner,
  type ResolvedRunContext,
  type RunnerShellIntegration,
  type RunnerTerminalWithShell,
  type ScriptRunnerHost,
} from '../../src/core/scriptRunner';

interface Deferred<T> {
  promise: Promise<T>;
  resolve(value: T): void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

class FakeTerminal implements RunnerTerminalWithShell {
  readonly show = vi.fn();
  readonly sendText = vi.fn();
  readonly dispose = vi.fn();
  readonly shellIntegration: RunnerShellIntegration;
  readonly executeCommand = vi.fn();

  constructor(exitCodes: Array<number | undefined | Promise<number | undefined>> = [0]) {
    const codes = [...exitCodes];
    this.executeCommand = vi.fn((_commandLine: string) => {
      const next = codes.shift() ?? 0;
      return {
        exitCode: next instanceof Promise ? next : Promise.resolve(next),
      };
    });
    this.shellIntegration = {
      executeCommand: this.executeCommand,
    };
  }
}

interface HostMocks {
  createTerminal: ReturnType<typeof vi.fn>;
  showWarning: ReturnType<typeof vi.fn>;
  showConfirm: ReturnType<typeof vi.fn>;
  showError: ReturnType<typeof vi.fn>;
}

interface TestHost {
  host: ScriptRunnerHost;
  mocks: HostMocks;
  terminals: FakeTerminal[];
  closeListeners: Array<(terminal: RunnerTerminalWithShell) => void>;
}

function createHost(
  terminals: FakeTerminal[],
  options: { shell?: boolean; confirmResult?: boolean; showTerminal?: boolean } = {},
): TestHost {
  let nextTerminal = 0;
  const closeListeners: Array<(terminal: RunnerTerminalWithShell) => void> = [];
  const createTerminal = vi.fn(() => {
    const terminal = terminals[nextTerminal] ?? terminals[terminals.length - 1];
    nextTerminal += 1;
    if (!terminal) {
      throw new Error('No fake terminal available.');
    }
    return terminal;
  });
  const showWarning = vi.fn(async () => {});
  const showConfirm = vi.fn(async () => options.confirmResult ?? true);
  const showError = vi.fn(async () => options.showTerminal ?? false);
  const host: ScriptRunnerHost = {
    createTerminal,
    waitForShellIntegration: vi.fn(async (terminal) =>
      options.shell === false ? undefined : terminal.shellIntegration,
    ),
    onDidCloseTerminal: vi.fn((listener) => {
      closeListeners.push(listener);
      return { dispose: vi.fn() };
    }),
    showWarning,
    showConfirm,
    showError,
  };

  return {
    host,
    mocks: { createTerminal, showWarning, showConfirm, showError },
    terminals,
    closeListeners,
  };
}

function makeContext(overrides: Partial<ResolvedRunContext> = {}): ResolvedRunContext {
  return {
    packageUri: 'file:///repo/package.json',
    packagePath: 'C:/repo/package.json',
    cwdPath: 'C:/repo',
    workingDirectoryLabel: 'repo',
    workspaceRootPath: 'C:/repo',
    runner: 'pnpm',
    scripts: new Map([
      ['dev', 'vite'],
      ['build', 'vite build'],
    ]),
    canRun: true,
    blockedReason: null,
    confirmBeforeRun: false,
    ...overrides,
  };
}

async function flush(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function createRunner(options: {
  context?: ResolvedRunContext;
  terminals?: FakeTerminal[];
  shell?: boolean;
  confirmResult?: boolean;
  showTerminal?: boolean;
}): {
  runner: ScriptRunner;
  host: ScriptRunnerHost;
  mocks: HostMocks;
  terminals: FakeTerminal[];
  closeListeners: Array<(terminal: RunnerTerminalWithShell) => void>;
} {
  const context = options.context ?? makeContext();
  const terminals = options.terminals ?? [new FakeTerminal()];
  const { host, mocks, closeListeners } = createHost(terminals, {
    shell: options.shell,
    confirmResult: options.confirmResult,
    showTerminal: options.showTerminal,
  });
  const runner = new ScriptRunner({
    host,
    resolveContext: vi.fn(async () => context),
    restartDelayMs: 0,
    shellIntegrationTimeoutMs: 0,
  });

  return { runner, host, mocks, terminals, closeListeners };
}

describe('ScriptRunner', () => {
  it('creates one terminal and runs the script through shell integration', async () => {
    const { runner, mocks, terminals } = createRunner({});
    const terminal = terminals[0]!;

    await runner.runScript('dev');

    expect(mocks.createTerminal).toHaveBeenCalledWith({
      name: 'npmDepScript: dev',
      cwdPath: 'C:/repo',
    });
    expect(terminal.show).toHaveBeenCalled();
    expect(terminal.executeCommand).toHaveBeenCalledWith('pnpm run dev');
    expect(runner.getRunStates('file:///repo/package.json')).toEqual({
      dev: { status: 'success', exitCode: 0, active: false },
    });
    expect(runner.getRunStates('file:///other/package.json')).toEqual({});
  });

  it('reuses the terminal when the same script and command run again', async () => {
    const { runner, mocks, terminals } = createRunner({});
    const terminal = terminals[0]!;

    await runner.runScript('dev');
    await runner.runScript('dev');

    expect(mocks.createTerminal).toHaveBeenCalledOnce();
    expect(terminal.executeCommand).toHaveBeenCalledTimes(2);
  });

  it('sends Ctrl+C before restarting an active script', async () => {
    const pending = deferred<number | undefined>();
    const terminal = new FakeTerminal([pending.promise, 0]);
    const { runner } = createRunner({ terminals: [terminal] });

    const firstRun = runner.runScript('dev');
    await flush();

    const secondRun = runner.runScript('dev');
    await flush();

    expect(terminal.sendText).toHaveBeenCalledWith('\u0003', false);

    pending.resolve(0);
    await firstRun;
    await secondRun;

    expect(terminal.executeCommand).toHaveBeenCalledTimes(2);
  });

  it('replaces the terminal when the package manager command changes', async () => {
    const first = new FakeTerminal([0]);
    const second = new FakeTerminal([0]);
    const firstContext = makeContext({ runner: 'pnpm' });
    const secondContext = makeContext({ runner: 'npm' });
    let current = firstContext;
    const { host, mocks } = createHost([first, second]);
    const runner = new ScriptRunner({
      host,
      resolveContext: vi.fn(async () => current),
      restartDelayMs: 0,
      shellIntegrationTimeoutMs: 0,
    });

    await runner.runScript('dev');
    current = secondContext;
    await runner.runScript('dev');

    expect(first.dispose).toHaveBeenCalled();
    expect(mocks.createTerminal).toHaveBeenCalledTimes(2);
    expect(second.executeCommand).toHaveBeenCalledWith('npm run dev');
  });

  it('replaces the terminal when the script command changes', async () => {
    const first = new FakeTerminal([0]);
    const second = new FakeTerminal([0]);
    let current = makeContext();
    const { host, mocks } = createHost([first, second]);
    const runner = new ScriptRunner({
      host,
      resolveContext: vi.fn(async () => current),
      restartDelayMs: 0,
      shellIntegrationTimeoutMs: 0,
    });

    await runner.runScript('dev');
    current = makeContext({
      scripts: new Map([
        ['dev', 'vite --host 0.0.0.0'],
        ['build', 'vite build'],
      ]),
    });
    await runner.runScript('dev');

    expect(first.dispose).toHaveBeenCalled();
    expect(mocks.createTerminal).toHaveBeenCalledTimes(2);
  });

  it('replaces the terminal when the working folder changes', async () => {
    const first = new FakeTerminal([0]);
    const second = new FakeTerminal([0]);
    let current = makeContext();
    const { host, mocks } = createHost([first, second]);
    const runner = new ScriptRunner({
      host,
      resolveContext: vi.fn(async () => current),
      restartDelayMs: 0,
      shellIntegrationTimeoutMs: 0,
    });

    await runner.runScript('dev');
    current = makeContext({ cwdPath: 'C:/repo/packages/app' });
    await runner.runScript('dev');

    expect(first.dispose).toHaveBeenCalled();
    expect(mocks.createTerminal).toHaveBeenCalledTimes(2);
  });

  it('treats a Ctrl+C exit code as stopped instead of failed', async () => {
    const terminal = new FakeTerminal([130]);
    const { runner, mocks } = createRunner({ terminals: [terminal] });

    await runner.runScript('dev');

    expect(mocks.showError).not.toHaveBeenCalled();
    expect(runner.getRunStates('file:///repo/package.json').dev).toEqual({
      status: 'stopped',
      exitCode: 130,
      active: false,
    });
  });

  it('stops the running script and keeps it stopped', async () => {
    const pending = deferred<number | undefined>();
    const terminal = new FakeTerminal([pending.promise]);
    const { runner } = createRunner({ terminals: [terminal] });

    const run = runner.runScript('dev');
    await flush();

    expect(runner.getRunStates('file:///repo/package.json').dev?.status).toBe('running');

    runner.stopScript('dev', 'file:///repo/package.json');

    expect(terminal.sendText).toHaveBeenCalledWith('\u0003', false);
    expect(runner.getRunStates('file:///repo/package.json').dev?.status).toBe('stopped');

    pending.resolve(130);
    await run;

    expect(runner.getRunStates('file:///repo/package.json').dev?.status).toBe('stopped');
  });

  it('reports a failure and offers to show the terminal', async () => {
    const terminal = new FakeTerminal([1]);
    const { runner, mocks } = createRunner({
      terminals: [terminal],
      showTerminal: true,
    });

    await runner.runScript('dev');

    expect(mocks.showError).toHaveBeenCalledWith(
      'npmDepScript: "dev" failed with exit code 1.',
      'Show terminal',
    );
    expect(terminal.show).toHaveBeenCalledTimes(2);
    expect(runner.getRunStates('file:///repo/package.json').dev).toEqual({
      status: 'failed',
      exitCode: 1,
      active: false,
    });
  });

  it('falls back to sendText when shell integration is unavailable', async () => {
    const terminal = new FakeTerminal();
    const { runner, mocks } = createRunner({ terminals: [terminal], shell: false });

    await runner.runScript('dev');

    expect(terminal.sendText).toHaveBeenCalledWith('pnpm run dev', true);
    expect(mocks.showError).not.toHaveBeenCalled();
    expect(runner.getRunStates('file:///repo/package.json').dev).toEqual({
      status: 'unknown',
      exitCode: null,
      active: true,
    });
  });

  it('keeps the stop control available when shell integration is unavailable', async () => {
    const terminal = new FakeTerminal();
    const { runner } = createRunner({ terminals: [terminal], shell: false });

    await runner.runScript('dev');

    expect(runner.getRunStates('file:///repo/package.json').dev?.active).toBe(true);

    runner.stopScript('dev', 'file:///repo/package.json');

    expect(terminal.sendText).toHaveBeenCalledWith('\u0003', false);
    expect(runner.getRunStates('file:///repo/package.json').dev).toEqual({
      status: 'stopped',
      exitCode: null,
      active: false,
    });
  });

  it('does not start when the workspace is blocked', async () => {
    const { runner, mocks } = createRunner({
      context: makeContext({
        canRun: false,
        blockedReason: 'Save package.json before running a script.',
      }),
    });

    await runner.runScript('dev');

    expect(mocks.showWarning).toHaveBeenCalledWith('Save package.json before running a script.');
    expect(mocks.createTerminal).not.toHaveBeenCalled();
  });

  it('does not start a missing script', async () => {
    const { runner, mocks } = createRunner({});

    await runner.runScript('missing');

    expect(mocks.showWarning).toHaveBeenCalledWith(
      'npmDepScript could not find a script named "missing" in package.json.',
    );
    expect(mocks.createTerminal).not.toHaveBeenCalled();
  });

  it('honors the confirmation setting', async () => {
    const { runner, mocks } = createRunner({
      context: makeContext({ confirmBeforeRun: true }),
      confirmResult: false,
    });

    await runner.runScript('dev');

    expect(mocks.showConfirm).toHaveBeenCalled();
    expect(mocks.createTerminal).not.toHaveBeenCalled();
  });

  it('clears the status when the terminal is closed by the user', async () => {
    const { runner, terminals, closeListeners } = createRunner({});
    const terminal = terminals[0]!;

    await runner.runScript('dev');
    expect(runner.getRunStates('file:///repo/package.json').dev?.status).toBe('success');

    closeListeners[0]?.(terminal);

    expect(runner.getRunStates('file:///repo/package.json')).toEqual({});
  });

  it('notifies listeners when run state changes', async () => {
    const { runner } = createRunner({});
    const listener = vi.fn();
    runner.onDidChange(listener);

    await runner.runScript('dev');

    expect(listener).toHaveBeenCalled();
  });
});
