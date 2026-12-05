import { basename, extname } from 'node:path';
import * as os from 'node:os';
import * as vscode from 'vscode';
import type {
  ClipboardPort,
  EnvironmentInfo,
  EnvironmentPort,
  ExternalOpenerPort,
  FileSaverPort,
  FileTarget,
  NotifierPort,
  SaveFileOptions,
  TrustGatePort,
} from '../core/types';

function toUri(target: FileTarget): vscode.Uri {
  if (typeof target.token === 'object' && target.token !== null && 'scheme' in target.token) {
    return target.token as vscode.Uri;
  }
  return vscode.Uri.file(target.path);
}

export class VscodeNotifier implements NotifierPort {
  async info(message: string, actions: readonly string[] = []): Promise<string | undefined> {
    return vscode.window.showInformationMessage(message, ...actions);
  }

  async warn(message: string, actions: readonly string[] = []): Promise<string | undefined> {
    return vscode.window.showWarningMessage(message, ...actions);
  }

  async error(message: string, actions: readonly string[] = []): Promise<string | undefined> {
    return vscode.window.showErrorMessage(message, ...actions);
  }

  async confirm(message: string, confirmLabel: string): Promise<boolean> {
    const selected = await vscode.window.showWarningMessage(message, { modal: true }, confirmLabel);
    return selected === confirmLabel;
  }
}

export class VscodeFileSaver implements FileSaverPort {
  async saveFile(options: SaveFileOptions): Promise<FileTarget | undefined> {
    const base = vscode.workspace.workspaceFolders?.[0]?.uri ?? vscode.Uri.file(os.homedir());
    const defaultUri = vscode.Uri.joinPath(base, options.defaultFileName);
    const filters: Record<string, string[]> = {};
    for (const [name, extensions] of Object.entries(options.filters)) {
      filters[name] = [...extensions];
    }
    const selected = await vscode.window.showSaveDialog({
      title: options.title,
      saveLabel: options.title,
      defaultUri,
      filters,
    });
    if (selected === undefined) {
      return undefined;
    }

    let target = selected;
    const expectedExtension = Object.values(options.filters)[0]?.[0];
    if (expectedExtension !== undefined && extname(target.fsPath).length === 0) {
      target = target.with({ path: `${target.path}.${expectedExtension}` });
    }

    return {
      path: target.fsPath,
      label: basename(target.fsPath) || target.path.split('/').pop() || 'report',
      token: target,
    };
  }

  async writeFile(target: FileTarget, data: Uint8Array): Promise<void> {
    await vscode.workspace.fs.writeFile(toUri(target), data);
  }

  async openFile(target: FileTarget): Promise<void> {
    const uri = toUri(target);
    const extension = extname(target.path).toLowerCase();
    if (extension === '.png' || extension === '.zip') {
      await vscode.env.openExternal(uri);
      return;
    }
    try {
      await vscode.commands.executeCommand('vscode.open', uri);
    } catch {
      await vscode.env.openExternal(uri);
    }
  }

  async revealFile(target: FileTarget): Promise<void> {
    await vscode.commands.executeCommand('revealFileInOS', toUri(target));
  }
}

export class VscodeExternalOpener implements ExternalOpenerPort {
  async open(url: string): Promise<boolean> {
    return vscode.env.openExternal(vscode.Uri.parse(url));
  }
}

export class VscodeClipboard implements ClipboardPort {
  async writeText(text: string): Promise<void> {
    await vscode.env.clipboard.writeText(text);
  }
}

export class VscodeTrustGate implements TrustGatePort {
  isTrusted(): boolean {
    return vscode.workspace.isTrusted;
  }

  async requireTrusted(action: string): Promise<boolean> {
    if (this.isTrusted()) {
      return true;
    }
    const selected = await vscode.window.showWarningMessage(
      `Log Lens: ${action} requires a trusted workspace. Log Lens never executes workspace commands.`,
      'Manage Workspace Trust',
    );
    if (selected === 'Manage Workspace Trust') {
      await vscode.commands.executeCommand('workbench.trust.manage');
    }
    return false;
  }
}

export class VscodeEnvironment implements EnvironmentPort {
  constructor(
    private readonly extensionId: string,
    private readonly extensionVersion: string,
  ) {}

  get(): EnvironmentInfo {
    const folders = vscode.workspace.workspaceFolders ?? [];
    return {
      appName: vscode.env.appName,
      extensionId: this.extensionId,
      extensionVersion: this.extensionVersion,
      vscodeVersion: vscode.version,
      nodeVersion: process.versions.node,
      os: `${os.type()} ${os.release()} (${os.arch()})`,
      locale: vscode.env.language,
      ...(vscode.env.remoteName !== undefined ? { remoteName: vscode.env.remoteName } : {}),
      ...(vscode.workspace.name !== undefined ? { workspaceName: vscode.workspace.name } : {}),
      workspaceFolders: folders.map((folder) => folder.name),
      isTrusted: vscode.workspace.isTrusted,
    };
  }
}
