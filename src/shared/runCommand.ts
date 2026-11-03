import type { PackageManager } from './types';

const SAFE_SCRIPT_NAME = /^[A-Za-z0-9:_-]+$/;

const LOCKFILE_ORDER: ReadonlyArray<readonly [string, PackageManager]> = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lockb', 'bun'],
  ['bun.lock', 'bun'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
];

export function buildScriptCommand(runner: PackageManager, scriptName: string): string {
  const argument = SAFE_SCRIPT_NAME.test(scriptName) ? scriptName : JSON.stringify(scriptName);

  return `${runner} run ${argument}`;
}

export function parsePackageManagerField(value: string | null | undefined): PackageManager | null {
  if (!value) {
    return null;
  }

  const name = value.split('@')[0]?.trim();

  return name === 'npm' || name === 'pnpm' || name === 'yarn' || name === 'bun' ? name : null;
}

export function detectPackageManagerFromLockfiles(
  fileNames: Iterable<string>,
): PackageManager | null {
  const names = new Set(fileNames);

  for (const [fileName, manager] of LOCKFILE_ORDER) {
    if (names.has(fileName)) {
      return manager;
    }
  }

  return null;
}

export interface RunTooltipOptions {
  runner: PackageManager;
  scriptName: string;
  scriptCommand: string;
  workingDirectory: string;
  blockedReason?: string | null;
}

export function buildRunTooltip(options: RunTooltipOptions): string {
  const lines = [
    `Run "${options.scriptName}"`,
    `Terminal command: ${buildScriptCommand(options.runner, options.scriptName)}`,
    `package.json script: ${options.scriptCommand}`,
    `Runner: ${options.runner}`,
    `Folder: ${options.workingDirectory}`,
  ];

  if (options.blockedReason) {
    lines.push('', options.blockedReason);
  }

  return lines.join('\n');
}

export function buildConfirmMessage(options: RunTooltipOptions): string {
  return [
    `Run "${options.scriptName}" with ${options.runner}?`,
    `Folder: ${options.workingDirectory}`,
    `package.json script: ${options.scriptCommand}`,
  ].join('\n');
}
