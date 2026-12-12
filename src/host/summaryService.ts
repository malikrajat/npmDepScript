import { basename, dirname, join, relative } from 'node:path';
import * as vscode from 'vscode';
import { parsePackageSummary } from '../core/packageSummary';
import type { ResolvedRunContext } from '../core/scriptRunner';
import { createEmptyHealth } from '../shared/health';
import { detectPackageManagerFromLockfiles, parsePackageManagerField } from '../shared/runCommand';
import type { Diagnostics } from './diagnostics';
import type {
  PackageChoice,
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

const SELECTED_PACKAGE_KEY = 'npmDepScript.selectedPackageUri';
const PACKAGE_FIND_LIMIT = 200;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProjectPackageJson(uri: vscode.Uri): boolean {
  return (
    uri.scheme === 'file' &&
    basename(uri.fsPath) === 'package.json' &&
    !uri.path.includes('/node_modules/')
  );
}

export class SummaryService {
  private selectedPackageUri: string | undefined;
  private packageList: Promise<PackageChoice[]> | undefined;

  constructor(
    private readonly diagnostics?: Diagnostics,
    private readonly workspaceState?: vscode.Memento,
  ) {
    this.selectedPackageUri = this.workspaceState?.get<string>(SELECTED_PACKAGE_KEY);
  }

  getSelectedPackageUri(): string | undefined {
    return this.selectedPackageUri;
  }

  invalidatePackageList(): void {
    this.packageList = undefined;
  }

  async getPackageChoices(): Promise<PackageChoice[]> {
    if (!this.packageList) {
      this.packageList = this.discoverPackages().catch((error: unknown) => {
        this.packageList = undefined;
        this.diagnostics?.warn(
          'packages',
          `Could not list package.json files: ${toErrorMessage(error)}`,
        );
        return [];
      });
    }

    return this.packageList;
  }

  async selectPackage(uri: vscode.Uri): Promise<boolean> {
    const packages = await this.getPackageChoices();
    const candidate = uri.toString();

    if (!packages.some((choice) => choice.uri === candidate)) {
      this.diagnostics?.warn(
        'packages',
        'Ignored a request to select a package.json outside the workspace package list',
      );
      return false;
    }

    await this.rememberSelection(candidate);
    return true;
  }

  async selectPackageFromEditor(uri: vscode.Uri): Promise<void> {
    if (!isProjectPackageJson(uri) || !(await exists(uri))) {
      return;
    }

    await this.rememberSelection(uri.toString());
  }

  async getState(surface: WebviewSurface): Promise<WebviewState> {
    const packagesPromise = this.getPackageChoices();

    try {
      const loaded = await this.loadPackage();
      const packages = await packagesPromise;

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
          packages,
          selectedPackageUri: null,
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
        packages,
        selectedPackageUri: loaded.target.uri.toString(),
      };
    } catch (error) {
      const packages = await packagesPromise;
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
        packages,
        selectedPackageUri: this.selectedPackageUri ?? null,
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
      if (!isProjectPackageJson(preferredUri)) {
        return null;
      }

      return {
        uri: preferredUri,
        folder: vscode.workspace.getWorkspaceFolder(preferredUri),
      };
    }

    const selected = await this.getSelectedTarget();

    if (selected) {
      return selected;
    }

    const activeUri = vscode.window.activeTextEditor?.document.uri;

    if (activeUri && isProjectPackageJson(activeUri)) {
      await this.rememberSelection(activeUri.toString());
      return {
        uri: activeUri,
        folder: vscode.workspace.getWorkspaceFolder(activeUri),
      };
    }

    for (const folder of vscode.workspace.workspaceFolders ?? []) {
      const candidate = vscode.Uri.joinPath(folder.uri, 'package.json');

      if (await exists(candidate)) {
        await this.rememberSelection(candidate.toString());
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

    await this.rememberSelection(uri.toString());
    return {
      uri,
      folder: vscode.workspace.getWorkspaceFolder(uri),
    };
  }

  private async getSelectedTarget(): Promise<PackageTarget | null> {
    if (!this.selectedPackageUri) {
      return null;
    }

    const uri = vscode.Uri.parse(this.selectedPackageUri);

    if (!isProjectPackageJson(uri) || !(await exists(uri))) {
      await this.rememberSelection(undefined);
      return null;
    }

    return {
      uri,
      folder: vscode.workspace.getWorkspaceFolder(uri),
    };
  }

  private async rememberSelection(uri: string | undefined): Promise<void> {
    if (this.selectedPackageUri === uri) {
      return;
    }

    this.selectedPackageUri = uri;

    try {
      await this.workspaceState?.update(SELECTED_PACKAGE_KEY, uri);
    } catch (error) {
      this.diagnostics?.debug('packages', 'Could not persist the selected package.json', error);
    }
  }

  private async discoverPackages(): Promise<PackageChoice[]> {
    const folders = vscode.workspace.workspaceFolders ?? [];

    if (folders.length === 0) {
      return [];
    }

    const matches = await vscode.workspace.findFiles(
      '**/package.json',
      '**/node_modules/**',
      PACKAGE_FIND_LIMIT,
    );
    const folderOrder = (uri: vscode.Uri): number => {
      const folder = vscode.workspace.getWorkspaceFolder(uri);

      if (!folder) {
        return folders.length;
      }

      const index = folders.findIndex(
        (candidate) => candidate.uri.toString() === folder.uri.toString(),
      );

      return index === -1 ? folders.length : index;
    };
    const sorted = [...matches].sort(
      (left, right) =>
        folderOrder(left) - folderOrder(right) ||
        pathDepth(left) - pathDepth(right) ||
        left.fsPath.localeCompare(right.fsPath),
    );

    return Promise.all(sorted.map((uri) => this.describePackage(uri, folders.length > 1)));
  }

  private async describePackage(uri: vscode.Uri, multiRoot: boolean): Promise<PackageChoice> {
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    const relativePath = folder
      ? relative(folder.uri.fsPath, uri.fsPath).replaceAll('\\', '/')
      : basename(uri.fsPath);
    const label =
      multiRoot && folder && relativePath.length > 0
        ? `${folder.name}/${relativePath}`
        : relativePath.length > 0
          ? relativePath
          : basename(uri.fsPath);

    let name: string | null = null;

    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      const parsed: unknown = JSON.parse(
        new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, ''),
      );

      if (isRecord(parsed) && typeof parsed.name === 'string') {
        const trimmed = parsed.name.trim();
        name = trimmed.length > 0 ? trimmed : null;
      }
    } catch {
      // Invalid package.json files still appear in the picker; the summary view
      // reports the parse error once the package is selected.
    }

    return {
      uri: uri.toString(),
      name: name ?? basename(dirname(uri.fsPath)),
      label,
    };
  }
}
