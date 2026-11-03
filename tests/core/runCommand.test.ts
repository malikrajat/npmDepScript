import { describe, expect, it } from 'vite-plus/test';
import {
  buildConfirmMessage,
  buildRunTooltip,
  buildScriptCommand,
  detectPackageManagerFromLockfiles,
  parsePackageManagerField,
} from '../../src/shared/runCommand';

describe('run command helpers', () => {
  it('builds the terminal command for each package manager', () => {
    expect(buildScriptCommand('npm', 'dev')).toBe('npm run dev');
    expect(buildScriptCommand('pnpm', 'build:watch')).toBe('pnpm run build:watch');
    expect(buildScriptCommand('yarn', 'test')).toBe('yarn run test');
    expect(buildScriptCommand('bun', 'start')).toBe('bun run start');
  });

  it('quotes unusual script names', () => {
    expect(buildScriptCommand('pnpm', 'dev server')).toBe('pnpm run "dev server"');
    expect(buildScriptCommand('pnpm', 'dev&clean')).toBe('pnpm run "dev&clean"');
  });

  it('reads the packageManager field', () => {
    expect(parsePackageManagerField('pnpm@9.15.0')).toBe('pnpm');
    expect(parsePackageManagerField('npm@10.8.0')).toBe('npm');
    expect(parsePackageManagerField('yarn')).toBe('yarn');
    expect(parsePackageManagerField('bun@1.2.0')).toBe('bun');
    expect(parsePackageManagerField('unknown@1.0.0')).toBeNull();
    expect(parsePackageManagerField(null)).toBeNull();
  });

  it('detects a package manager from lock files', () => {
    expect(detectPackageManagerFromLockfiles(['yarn.lock'])).toBe('yarn');
    expect(detectPackageManagerFromLockfiles(['package-lock.json', 'pnpm-lock.yaml'])).toBe('pnpm');
    expect(detectPackageManagerFromLockfiles(['bun.lock'])).toBe('bun');
    expect(detectPackageManagerFromLockfiles([])).toBeNull();
  });

  it('builds a descriptive tooltip', () => {
    const tooltip = buildRunTooltip({
      runner: 'pnpm',
      scriptName: 'dev',
      scriptCommand: 'vite',
      workingDirectory: 'packages/app',
    });

    expect(tooltip).toContain('Run "dev"');
    expect(tooltip).toContain('Terminal command: pnpm run dev');
    expect(tooltip).toContain('package.json script: vite');
    expect(tooltip).toContain('Runner: pnpm');
    expect(tooltip).toContain('Folder: packages/app');
  });

  it('includes a blocked reason and builds a confirmation message', () => {
    const options = {
      runner: 'npm' as const,
      scriptName: 'dev',
      scriptCommand: 'vite',
      workingDirectory: 'project',
      blockedReason: 'Save package.json first.',
    };

    expect(buildRunTooltip(options)).toContain('Save package.json first.');
    expect(buildConfirmMessage(options)).toContain('Run "dev" with npm?');
    expect(buildConfirmMessage(options)).toContain('Folder: project');
  });
});
