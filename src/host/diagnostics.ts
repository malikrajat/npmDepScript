import { appendFile, mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { arch, homedir, release } from 'node:os';
import { basename, join } from 'node:path';
import * as vscode from 'vscode';

const MAX_SESSION_BYTES = 2.5 * 1024 * 1024;
const MAX_EXPORT_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_LENGTH = 4000;
const SUPPORT_EMAIL = 'support@rajatmalik.dev';
const SUPPORT_ACTIONS = ['Download diagnostics', 'Email support'] as const;

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

function timestamp(): string {
  return new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
}

function formatBytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export class Diagnostics implements vscode.Disposable {
  private readonly output: vscode.LogOutputChannel;
  private readonly directory: string;
  private readonly sessionFile: string;
  private readonly ready: Promise<void>;
  private readonly extensionVersion: string;
  private writeQueue: Promise<void> = Promise.resolve();
  private bytesWritten = 0;
  private closed = false;
  private lastError: string | null = null;
  private lastNotification: string | null = null;
  private lastNotificationAt = 0;

  constructor(context: vscode.ExtensionContext) {
    this.output = vscode.window.createOutputChannel('npmDepScript Diagnostics', { log: true });
    this.directory = join(context.globalStorageUri.fsPath, 'diagnostics');
    this.sessionFile = join(this.directory, `session-${timestamp()}-${String(process.pid)}.log`);
    this.extensionVersion = String(context.extension.packageJSON.version ?? 'unknown');
    this.ready = this.initialize();
  }

  debug(scope: string, message: string, details?: unknown): void {
    this.log('debug', scope, message, details);
  }

  info(scope: string, message: string, details?: unknown): void {
    this.log('info', scope, message, details);
  }

  warn(scope: string, message: string, details?: unknown): void {
    this.log('warn', scope, message, details);
  }

  error(scope: string, message: string, error?: unknown, details?: unknown): void {
    this.log(
      'error',
      scope,
      message,
      error !== undefined && details !== undefined ? { error, details } : (error ?? details),
    );
  }

  async notifyError(message: string): Promise<void> {
    if (!this.shouldNotify(message)) {
      return;
    }

    const choice = await vscode.window.showErrorMessage(message, ...SUPPORT_ACTIONS);
    await this.handleSupportAction(choice);
  }

  async notifyWarning(message: string): Promise<void> {
    if (!this.shouldNotify(message)) {
      return;
    }

    const choice = await vscode.window.showWarningMessage(message, ...SUPPORT_ACTIONS);
    await this.handleSupportAction(choice);
  }

  showOutput(): void {
    this.output.show(true);
  }

  async download(): Promise<string | undefined> {
    await this.flush();

    let content: string;

    try {
      content = await this.buildExport();
    } catch (error) {
      this.error('diagnostics', 'Could not build diagnostics export', error);
      await this.notifyError('npmDepScript could not build the diagnostics file.');
      return undefined;
    }

    const fileName = `npmDepScript-diagnostics-${timestamp()}.log`;
    const downloads = await this.downloadsDirectory();
    let target: string | undefined;

    if (downloads) {
      target = await this.uniquePath(join(downloads, fileName));
    } else {
      const selection = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(join(homedir(), fileName)),
        filters: { 'Diagnostics log': ['log', 'txt'] },
        saveLabel: 'Save diagnostics',
      });
      target = selection?.fsPath;
    }

    if (!target) {
      this.info('diagnostics', 'Diagnostics download cancelled by the user');
      return undefined;
    }

    try {
      await writeFile(target, content, 'utf8');
    } catch (error) {
      this.error('diagnostics', `Could not write diagnostics to ${target}`, error);
      const choice = await vscode.window.showErrorMessage(
        `Could not save diagnostics to ${target}.`,
        'Email support',
      );

      if (choice === 'Email support') {
        await this.emailSupport();
      }

      return undefined;
    }

    this.info('diagnostics', `Diagnostics downloaded to ${target}`);
    const choice = await vscode.window.showInformationMessage(
      `Diagnostics file downloaded to: ${target}`,
      'Open folder',
      'Copy path',
      'Email support',
    );

    if (choice === 'Open folder') {
      await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(target));
    } else if (choice === 'Copy path') {
      await vscode.env.clipboard.writeText(target);
    } else if (choice === 'Email support') {
      await this.emailSupport(target);
    }

    return target;
  }

  async emailSupport(diagnosticsPath?: string): Promise<void> {
    const lastError = (this.lastError ?? '(none recorded)').slice(0, 800);
    const body = [
      'Hi Rajat,',
      '',
      'I found an issue with npmDepScript.',
      '',
      'What happened:',
      '',
      '',
      'Steps to reproduce:',
      '1. ',
      '',
      '--- environment ---',
      ...this.environmentLines(),
      `Diagnostics file: ${diagnosticsPath ?? '(not downloaded yet)'}`,
      `Last error: ${lastError}`,
      '',
      'Please attach the diagnostics file if you downloaded one.',
    ].join('\r\n');
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      'npmDepScript issue report',
    )}&body=${encodeURIComponent(body)}`;

    try {
      const opened = await vscode.env.openExternal(vscode.Uri.parse(url));

      if (!opened) {
        throw new Error('No mail application was available.');
      }

      this.info('support', 'Opened the default mail app');
    } catch (error) {
      this.warn('support', 'Could not open the default mail app', error);
      const choice = await vscode.window.showWarningMessage(
        `Could not open your email app. Email ${SUPPORT_EMAIL} and attach the diagnostics file.`,
        'Copy email address',
      );

      if (choice === 'Copy email address') {
        await vscode.env.clipboard.writeText(SUPPORT_EMAIL);
      }
    }
  }

  async flush(): Promise<void> {
    await this.ready;
    await this.writeQueue;
  }

  dispose(): void {
    if (this.closed) {
      return;
    }

    this.closed = true;
    this.output.dispose();
  }

  private async initialize(): Promise<void> {
    try {
      await mkdir(this.directory, { recursive: true });
      await this.pruneSessions();
      const header = [
        `=== npmDepScript session ${new Date().toISOString()} (pid ${String(process.pid)}) ===`,
        ...this.environmentLines(),
        '',
      ].join('\n');
      await appendFile(this.sessionFile, header, 'utf8');
      this.bytesWritten = Buffer.byteLength(header);
    } catch (error) {
      this.output.error(`Could not initialize the diagnostics log: ${String(error)}`);
    }
  }

  private async pruneSessions(): Promise<void> {
    const files = await this.sessionFiles();
    for (const file of files.slice(1)) {
      try {
        await unlink(join(this.directory, basename(file)));
      } catch {
        // Ignore cleanup failures; they should not stop the extension.
      }
    }
  }

  private async sessionFiles(): Promise<string[]> {
    try {
      const entries = await readdir(this.directory, { withFileTypes: true });
      return entries
        .filter((entry) => entry.isFile() && /^session-.*\.log$/.test(entry.name))
        .map((entry) => join(this.directory, entry.name))
        .sort()
        .reverse();
    } catch {
      return [];
    }
  }

  private log(level: LogLevel, scope: string, message: string, payload?: unknown): void {
    if (this.closed) {
      return;
    }

    const line = [
      `[${new Date().toISOString()}]`,
      level.toUpperCase().padEnd(5),
      `[${this.sanitizeText(scope)}]`,
      this.sanitizeText(message),
    ].join(' ');
    const details = this.formatDetails(payload);
    const fullLine = details ? `${line} ${details}` : line;

    if (level === 'debug') {
      this.output.debug(fullLine);
    } else if (level === 'info') {
      this.output.info(fullLine);
    } else if (level === 'warn') {
      this.output.warn(fullLine);
    } else {
      this.output.error(fullLine);
      this.lastError = fullLine;
    }

    this.append(fullLine);
  }

  private append(line: string): void {
    this.writeQueue = this.writeQueue
      .then(async () => {
        await this.ready;

        if (this.bytesWritten >= MAX_SESSION_BYTES) {
          return;
        }

        const text = `${line}\n`;
        await appendFile(this.sessionFile, text, 'utf8');
        this.bytesWritten += Buffer.byteLength(text);

        if (this.bytesWritten >= MAX_SESSION_BYTES) {
          await appendFile(
            this.sessionFile,
            `[log truncated at ${formatBytes(MAX_SESSION_BYTES)}]\n`,
            'utf8',
          );
        }
      })
      .catch(() => {
        // Writing diagnostics must never break the extension.
      });
  }

  private async buildExport(): Promise<string> {
    const sessions = await this.sessionFiles();
    const parts = [
      'npmDepScript diagnostics',
      `Generated: ${new Date().toISOString()}`,
      ...this.environmentLines(),
      `Support: ${SUPPORT_EMAIL}`,
      '',
      'This file may contain local file paths. Review it before sharing.',
      '',
    ];

    for (const file of sessions.slice(0, 2)) {
      try {
        const content = await readFile(file, 'utf8');
        parts.push(`--- ${basename(file)} ---`, content.trimEnd(), '');
      } catch {
        // Skip unreadable sessions and keep the rest of the export.
      }
    }

    let content = parts.join('\n');
    const bytes = Buffer.from(content, 'utf8');

    if (bytes.length > MAX_EXPORT_BYTES) {
      const truncated = bytes
        .subarray(bytes.length - MAX_EXPORT_BYTES)
        .toString('utf8')
        .replace(/^[^\n]*\n/, '');
      content = `[Diagnostics truncated to the last ${formatBytes(MAX_EXPORT_BYTES)}]\n${truncated}`;
    }

    return content;
  }

  private environmentLines(): string[] {
    const folders = vscode.workspace.workspaceFolders ?? [];
    return [
      `Extension: npmDepScript ${this.extensionVersion}`,
      `VS Code: ${vscode.version}`,
      `OS: ${process.platform} ${release()} (${arch()})`,
      `Node: ${process.versions.node}`,
      `Locale: ${vscode.env.language}`,
      `Workspace folders: ${
        folders.length > 0 ? folders.map((folder) => folder.name).join(', ') : '(none)'
      }`,
    ];
  }

  private formatDetails(value: unknown): string {
    if (value === undefined) {
      return '';
    }

    if (typeof value === 'string') {
      return this.sanitizeText(value);
    }

    try {
      return this.sanitizeText(JSON.stringify(this.sanitize(value)));
    } catch {
      return typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint'
        ? String(value)
        : '[unserializable value]';
    }
  }

  private sanitize(value: unknown, depth = 0): unknown {
    if (depth > 4) {
      return '[truncated]';
    }

    if (value instanceof Error) {
      return {
        name: value.name,
        message: this.sanitizeText(value.message),
        stack: value.stack ? this.sanitizeText(value.stack) : undefined,
      };
    }

    if (typeof value === 'string') {
      return this.sanitizeText(value);
    }

    if (Array.isArray(value)) {
      return value.slice(0, 50).map((entry) => this.sanitize(entry, depth + 1));
    }

    if (typeof value === 'object' && value !== null) {
      const sanitized: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(value).slice(0, 50)) {
        sanitized[key] = /token|password|secret|authorization|api[-_]?key|credential/i.test(key)
          ? '[redacted]'
          : this.sanitize(entry, depth + 1);
      }
      return sanitized;
    }

    return value;
  }

  private sanitizeText(text: string): string {
    let result = text;

    for (const folder of vscode.workspace.workspaceFolders ?? []) {
      for (const path of [folder.uri.fsPath, folder.uri.path]) {
        if (path.length > 1) {
          result = result.split(path).join(`<workspace:${folder.name}>`);
        }
      }
    }

    const home = homedir();

    if (home.length > 1) {
      result = result.split(home).join('~');
      result = result.split(home.replaceAll('\\', '/')).join('~');
    }

    return result.length > MAX_TEXT_LENGTH ? `${result.slice(0, MAX_TEXT_LENGTH)}…` : result;
  }

  private shouldNotify(message: string): boolean {
    const now = Date.now();

    if (message === this.lastNotification && now - this.lastNotificationAt < 5000) {
      return false;
    }

    this.lastNotification = message;
    this.lastNotificationAt = now;
    return true;
  }

  private async handleSupportAction(choice: string | undefined): Promise<void> {
    if (choice === 'Download diagnostics') {
      await this.download();
    } else if (choice === 'Email support') {
      await this.emailSupport();
    }
  }

  private async downloadsDirectory(): Promise<string | null> {
    const candidate = join(homedir(), 'Downloads');

    try {
      return (await stat(candidate)).isDirectory() ? candidate : null;
    } catch {
      return null;
    }
  }

  private async uniquePath(candidate: string): Promise<string> {
    const extension = candidate.endsWith('.log') ? '.log' : '';
    const stem = extension ? candidate.slice(0, -extension.length) : candidate;

    for (let index = 0; index < 100; index += 1) {
      const path = index === 0 ? candidate : `${stem}-${String(index)}${extension}`;

      try {
        await stat(path);
      } catch {
        return path;
      }
    }

    return candidate;
  }
}
