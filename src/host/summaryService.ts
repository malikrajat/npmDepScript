import { basename, dirname, join, relative } from 'node:path';
import * as vscode from 'vscode';
import { parsePackageSummary } from '../core/packageSummary';
import type { ResolvedRunContext } from '../core/scriptRunner';
import { createEmptyHealth } from '../shared/health';
import { detectPackageManagerFromLockfiles, parsePackageManagerField } from '../shared/runCommand';
import type { Diagnostics } from './diagnostics';
import type {
  PackageManagerSetting,
  PackageSummary,
  RunContext,
  WebviewState,
  WebviewSurface,
  WorkingDirectorySetting,
} from '../shared/types';

export const LOCKFILE_NAMES = [
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lockb',
  'bun.lock',
  'package-lock.json',
  'npm-shrinkwrap.json',
] as const;

interface PackageTarget {
  uri: vscode.Uri;
  folder: vscode.WorkspaceFolder | undefined;
}

interface LoadedPackage {
  target: PackageTarget;
  summary: PackageSummary;
}

async function exists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

function pathDepth(uri: vscode.Uri): number {
  return uri.path.split('/').filter(Boolean).length;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class SummaryService {
  constructor(private readonly diagnostics?: Diagnostics) {}

  async getState(surface: WebviewSurface): Promise<WebviewState> {
    try {
      const loaded = await this.loadPackage();

      if (!loaded) {
        return {
          surface,
          workspaceName: this.getWorkspaceName(null),
          summary: null,
          error: null,
          loading: false,
          runContext: null,
          runStates: {},
          health: createEmptyHealth('loading'),
        };
      }

      const runContext = await this.resolveRunContext(loaded.target, loaded.summary);

      return {
        surface,
        workspaceName: this.getWorkspaceName(loaded.target),
        summary: loaded.summary,
        error: null,
        loading: false,
        runContext: this.toSharedRunContext(runContext),
        runStates: {},
        health: createEmptyHealth('loading'),
      };
    } catch (error) {
      const message = toErrorMessage(error);
      this.diagnostics?.error('summary', 'Could not read package.json for the summary', error);
      return {
        surface,
        workspaceName: this.getWorkspaceName(null),
        summary: null,
        error: message.startsWith('Could not read package.json')
          ? message
          : `Could not read package.json: ${message}`,
        loading: false,
        runContext: null,
        runStates: {},
        health: createEmptyHealth('loading'),
      };
    }
  }

  async getRunContext(preferredUri?: vscode.Uri): Promise<ResolvedRunContext | null> {
    try {
      const loaded = await this.loadPackage(preferredUri);

      if (!loaded) {
        return null;
      }

      return await this.resolveRunContext(loaded.target, loaded.summary);
    } catch (error) {
      this.diagnostics?.error('summary', 'Could not resolve the run context', error);
      return null;
    }
  }

  async openPackageJson(): Promise<void> {
    const target = await this.findPackageJson();

    if (!target) {
      this.diagnostics?.warn('summary', 'No package.json was found in this workspace');
      const choice = await vscode.window.showWarningMessage(
        'npmDepScript could not find a package.json in this workspace.',
        'Download diagnostics',
        'Email support',
      );

      if (choice === 'Download diagnostics') {
        await this.diagnostics?.download();
      } else if (choice === 'Email support') {
        await this.diagnostics?.emailSupport();
      }

      return;
    }

    const document = await vscode.workspace.openTextDocument(target.uri);
    await vscode.window.showTextDocument(document, { preview: true });
  }

  private async loadPackage(preferredUri?: vscode.Uri): Promise<LoadedPackage | null> {
    const target = await this.findPackageJson(preferredUri);

    if (!target) {
      return null;
    }

    const bytes = await vscode.workspace.fs.readFile(target.uri);
    const text = new TextDecoder('utf-8').decode(bytes);
    const summary = parsePackageSummary(text, {
      pathLabel: this.getPathLabel(target),
      fallbackName: target.folder?.name ?? basename(dirname(target.uri.fsPath)),
    });

    return { target, summary };
  }

  private async resolveRunContext(
    target: PackageTarget,
    summary: PackageSummary,
  ): Promise<ResolvedRunContext> {
    const configuration = vscode.workspace.getConfiguration('npmDepScript', target.uri);
    const managerSetting = configuration.get<PackageManagerSetting>('packageManager', 'auto');
    const workingDirectorySetting = configuration.get<WorkingDirectorySetting>(
      'workingDirectory',
      'workspaceRoot',
    );
    const runner = await this.detectPackageManager(target, summary, managerSetting);
    const cwdUri =
      workingDirectorySetting === 'packageFolder' || !target.folder
        ? vscode.Uri.file(dirname(target.uri.fsPath))
        : target.folder.uri;
    const openDocument = vscode.workspace.textDocuments.find(
      (document) => document.uri.toString() === target.uri.toString(),
    );
    const isDirty = openDocument?.isDirty ?? false;
    const isTrusted = vscode.workspace.isTrusted;
    const blockedReason = !isTrusted
      ? 'Trust this workspace before running npm scripts.'
      : isDirty
        ? 'Save package.json before running a script.'
        : null;

    return {
      packageUri: target.uri.toString(),
      packagePath: target.uri.fsPath,
      cwdPath: cwdUri.fsPath,
      workingDirectoryLabel: this.getWorkingDirectoryLabel(cwdUri, target.folder),
      workspaceRootPath: target.folder?.uri.fsPath ?? null,
      runner,
      scripts: new Map(summary.scripts.map((script) => [script.name, script.command])),
      canRun: blockedReason === null,
      blockedReason,
      confirmBeforeRun: configuration.get<boolean>('confirmBeforeRun', false),
    };
  }

  private async detectPackageManager(
    target: PackageTarget,
    summary: PackageSummary,
    setting: PackageManagerSetting,
  ): Promise<ResolvedRunContext['runner']> {
    if (setting !== 'auto') {
      return setting;
    }

    const fromField = parsePackageManagerField(summary.packageManager);

    if (fromField) {
      return fromField;
    }

    const directories = new Set([dirname(target.uri.fsPath)]);

    if (target.folder) {
      directories.add(target.folder.uri.fsPath);
    }

    const foundLockfiles: string[] = [];

    for (const directory of directories) {
      for (const fileName of LOCKFILE_NAMES) {
        if (await exists(vscode.Uri.file(join(directory, fileName)))) {
          foundLockfiles.push(fileName);
        }
      }
    }

    return detectPackageManagerFromLockfiles(foundLockfiles) ?? 'npm';
  }

  private getWorkingDirectoryLabel(
    cwdUri: vscode.Uri,
    folder: vscode.WorkspaceFolder | undefined,
  ): string {
    if (!folder) {
      return basename(cwdUri.fsPath);
    }

    const relativePath = relative(folder.uri.fsPath, cwdUri.fsPath).replaceAll('\\', '/');

    return relativePath.length > 0 ? relativePath : folder.name;
  }

  private toSharedRunContext(context: ResolvedRunContext): RunContext {
    return {
      packageUri: context.packageUri,
      runner: context.runner,
      workingDirectory: context.workingDirectoryLabel,
      canRun: context.canRun,
      blockedReason: context.blockedReason,
    };
  }

  private getWorkspaceName(target: PackageTarget | null): string | null {
    return (
      target?.folder?.name ??
      vscode.workspace.workspaceFolders?.[0]?.name ??
      (target ? basename(dirname(target.uri.fsPath)) : null)
    );
  }

  private getPathLabel(target: PackageTarget): string {
    if (!target.folder) {
      return basename(target.uri.fsPath);
    }

    const relativePath = relative(target.folder.uri.fsPath, target.uri.fsPath);

    return relativePath.length > 0
      ? relativePath.replaceAll('\\', '/')
      : basename(target.uri.fsPath);
  }

  private async findPackageJson(preferredUri?: vscode.Uri): Promise<PackageTarget | null> {
    if (preferredUri) {
      if (preferredUri.scheme !== 'file' || basename(preferredUri.fsPath) !== 'package.json') {
        return null;
      }

      return {
        uri: preferredUri,
        folder: vscode.workspace.getWorkspaceFolder(preferredUri),
      };
    }

    const activeUri = vscode.window.activeTextEditor?.document.uri;

    if (activeUri?.scheme === 'file' && basename(activeUri.fsPath) === 'package.json') {
      return {
        uri: activeUri,
        folder: vscode.workspace.getWorkspaceFolder(activeUri),
      };
    }

    for (const folder of vscode.workspace.workspaceFolders ?? []) {
      const candidate = vscode.Uri.joinPath(folder.uri, 'package.json');

      if (await exists(candidate)) {
        return { uri: candidate, folder };
      }
    }

    const matches = await vscode.workspace.findFiles('**/package.json', '**/node_modules/**', 25);
    const sorted = [...matches].sort(
      (left, right) =>
        pathDepth(left) - pathDepth(right) || left.fsPath.localeCompare(right.fsPath),
    );
    const uri = sorted[0];

    if (!uri) {
      return null;
    }

    return {
      uri,
      folder: vscode.workspace.getWorkspaceFolder(uri),
    };
  }
}
