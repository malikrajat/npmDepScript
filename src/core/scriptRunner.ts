import type { PackageManager, ScriptRunInfo } from '../shared/types';
import { buildConfirmMessage, buildScriptCommand } from '../shared/runCommand';

export interface ResolvedRunContext {
  packageUri: string;
  packagePath: string;
  cwdPath: string;
  workingDirectoryLabel: string;
  workspaceRootPath: string | null;
  runner: PackageManager;
  scripts: Map<string, string>;
  canRun: boolean;
  blockedReason: string | null;
  confirmBeforeRun: boolean;
}

export interface RunnerTerminal {
  show(): void;
  sendText(text: string, addNewLine?: boolean): void;
  dispose(): void;
}

export interface RunnerShellExecution {
  exitCode: PromiseLike<number | undefined>;
}

export interface RunnerShellIntegration {
  executeCommand(commandLine: string): RunnerShellExecution;
}

export interface RunnerTerminalWithShell extends RunnerTerminal {
  shellIntegration?: RunnerShellIntegration;
}

export interface DisposableLike {
  dispose(): void;
}

export interface ScriptRunnerHost {
  createTerminal(options: { name: string; cwdPath: string }): RunnerTerminalWithShell;
  waitForShellIntegration(
    terminal: RunnerTerminalWithShell,
    timeoutMs: number,
  ): Promise<RunnerShellIntegration | undefined>;
  onDidCloseTerminal(listener: (terminal: RunnerTerminalWithShell) => void): DisposableLike;
  showWarning(message: string): Promise<void>;
  showConfirm(message: string): Promise<boolean>;
  showError(message: string, action: string): Promise<boolean>;
}

export interface ScriptRunnerOptions {
  resolveContext(packageUri?: string): Promise<ResolvedRunContext | null>;
  host: ScriptRunnerHost;
  restartDelayMs?: number;
  shellIntegrationTimeoutMs?: number;
}

interface TerminalRecord {
  terminal: RunnerTerminalWithShell;
  packageUri: string;
  scriptName: string;
  command: string;
  runId: number;
  status: ScriptRunInfo;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export class ScriptRunner {
  private readonly records = new Map<string, TerminalRecord>();
  private readonly listeners = new Set<() => void>();
  private readonly closeListener: DisposableLike;
  private readonly restartDelayMs: number;
  private readonly shellIntegrationTimeoutMs: number;

  constructor(private readonly options: ScriptRunnerOptions) {
    this.restartDelayMs = options.restartDelayMs ?? 150;
    this.shellIntegrationTimeoutMs = options.shellIntegrationTimeoutMs ?? 2000;
    this.closeListener = options.host.onDidCloseTerminal((terminal) => {
      this.handleTerminalClosed(terminal);
    });
  }

  onDidChange(listener: () => void): DisposableLike {
    this.listeners.add(listener);
    return {
      dispose: () => {
        this.listeners.delete(listener);
      },
    };
  }

  getRunStates(packageUri: string | undefined): Record<string, ScriptRunInfo> {
    const states: Record<string, ScriptRunInfo> = {};

    if (!packageUri) {
      return states;
    }

    for (const record of this.records.values()) {
      if (record.packageUri === packageUri) {
        states[record.scriptName] = { ...record.status };
      }
    }

    return states;
  }

  stopScript(scriptName: string, packageUri?: string): void {
    let key: string | undefined;

    if (packageUri) {
      key = `${packageUri}::${scriptName}`;
    } else {
      for (const [candidateKey, candidate] of this.records) {
        if (candidate.scriptName === scriptName) {
          key = candidateKey;
          break;
        }
      }
    }

    if (!key) {
      return;
    }

    const record = this.records.get(key);

    if (!record || !record.status.active) {
      return;
    }

    record.runId += 1;
    record.status = { status: 'stopped', exitCode: null, active: false };
    record.terminal.sendText('\u0003', false);
    this.notify();
  }

  async runScript(scriptName: string, packageUri?: string): Promise<void> {
    const context = await this.options.resolveContext(packageUri);

    if (!context) {
      await this.options.host.showWarning(
        'npmDepScript could not find a package.json in this workspace.',
      );
      return;
    }

    if (!context.canRun) {
      await this.options.host.showWarning(
        context.blockedReason ?? 'Scripts cannot run in the current workspace.',
      );
      return;
    }

    const scriptCommand = context.scripts.get(scriptName);

    if (scriptCommand === undefined) {
      await this.options.host.showWarning(
        `npmDepScript could not find a script named "${scriptName}" in package.json.`,
      );
      return;
    }

    const terminalCommand = buildScriptCommand(context.runner, scriptName);
    const commandIdentity = `${terminalCommand}\u0000${scriptCommand}\u0000${context.cwdPath}`;
    const tooltipOptions = {
      runner: context.runner,
      scriptName,
      scriptCommand,
      workingDirectory: context.workingDirectoryLabel,
    };

    if (
      context.confirmBeforeRun &&
      !(await this.options.host.showConfirm(buildConfirmMessage(tooltipOptions)))
    ) {
      return;
    }

    const key = `${context.packageUri}::${scriptName}`;
    let record = this.records.get(key);

    if (record && record.command !== commandIdentity) {
      record.terminal.dispose();
      this.records.delete(key);
      record = undefined;
    }

    const hadExistingTerminal = record !== undefined;

    if (!record) {
      const terminal = this.options.host.createTerminal({
        name: `npmDepScript: ${scriptName}`,
        cwdPath: context.cwdPath,
      });

      record = {
        terminal,
        packageUri: context.packageUri,
        scriptName,
        command: commandIdentity,
        runId: 0,
        status: { status: 'unknown', exitCode: null, active: false },
      };
      this.records.set(key, record);
    }

    const previousWasActive = hadExistingTerminal && record.status.active;

    record.runId += 1;
    const runId = record.runId;
    record.status = { status: 'running', exitCode: null, active: true };
    this.notify();

    record.terminal.show();

    if (previousWasActive) {
      record.terminal.sendText('\u0003', false);

      if (this.restartDelayMs > 0) {
        await delay(this.restartDelayMs);
      }
    }

    const shellIntegration = await this.options.host.waitForShellIntegration(
      record.terminal,
      this.shellIntegrationTimeoutMs,
    );

    if (this.records.get(key) !== record || record.runId !== runId) {
      return;
    }

    if (!shellIntegration) {
      record.terminal.sendText(terminalCommand, true);
      // The command was started, but VS Code cannot report its exit code. Keep it
      // active so the editor can still show the stop control for this run.
      record.status = { status: 'unknown', exitCode: null, active: true };
      this.notify();
      return;
    }

    try {
      const execution = shellIntegration.executeCommand(terminalCommand);
      const exitCode = await execution.exitCode;

      if (this.records.get(key) !== record || record.runId !== runId) {
        return;
      }

      if (exitCode === undefined) {
        record.status = { status: 'unknown', exitCode: null, active: false };
        this.notify();
        return;
      }

      const succeeded = exitCode === 0;
      const interrupted = exitCode === 130 || exitCode === 143;
      record.status = {
        status: succeeded ? 'success' : interrupted ? 'stopped' : 'failed',
        exitCode,
        active: false,
      };
      this.notify();

      if (!succeeded && !interrupted) {
        const showTerminal = await this.options.host.showError(
          `npmDepScript: "${scriptName}" failed with exit code ${exitCode}.`,
          'Show terminal',
        );

        if (showTerminal && this.records.get(key) === record) {
          record.terminal.show();
        }
      }
    } catch {
      if (this.records.get(key) !== record || record.runId !== runId) {
        return;
      }

      record.status = { status: 'unknown', exitCode: null, active: false };
      this.notify();
    }
  }

  dispose(): void {
    this.closeListener.dispose();
    this.records.clear();
    this.listeners.clear();
  }

  private handleTerminalClosed(terminal: RunnerTerminalWithShell): void {
    for (const [key, record] of this.records) {
      if (record.terminal === terminal) {
        this.records.delete(key);
        this.notify();
        return;
      }
    }
  }

  private notify(): void {
    for (const listener of Array.from(this.listeners)) {
      listener();
    }
  }
}
