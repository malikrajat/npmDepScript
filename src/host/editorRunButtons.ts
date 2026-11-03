import * as vscode from 'vscode';
import { findScriptEntries, type ScriptEntry } from '../core/scriptEntries';
import type { ScriptRunner } from '../core/scriptRunner';
import { buildRunTooltip } from '../shared/runCommand';
import type { RunScriptArgument } from '../shared/types';
import type { Diagnostics } from './diagnostics';
import type { SummaryService } from './summaryService';

const SELECTOR: vscode.DocumentSelector = [
  { language: 'json', pattern: '**/package.json' },
  { language: 'jsonc', pattern: '**/package.json' },
];

interface RunEntry {
  script: ScriptEntry;
  range: vscode.Range;
  tooltip: string;
  active: boolean;
}

function isPackageJsonDocument(document: vscode.TextDocument): boolean {
  return (
    document.uri.scheme === 'file' &&
    document.fileName.endsWith('package.json') &&
    !document.uri.path.includes('/node_modules/')
  );
}

function commandFor(entry: RunEntry, packageUri: string): vscode.Command {
  const argument: RunScriptArgument = {
    packageUri,
    scriptName: entry.script.name,
  };

  return {
    command: entry.active ? 'npmDepScript.stopScript' : 'npmDepScript.runScript',
    title: entry.active ? '$(debug-stop)' : '$(play)',
    tooltip: entry.tooltip,
    arguments: [argument],
  };
}

export class EditorRunButtons implements vscode.CodeLensProvider {
  private readonly disposables: vscode.Disposable[] = [];
  private readonly codeLensChanges = new vscode.EventEmitter<void>();

  constructor(
    private readonly summaries: SummaryService,
    private readonly runner: ScriptRunner,
    private readonly diagnostics: Diagnostics,
  ) {
    this.disposables.push(
      vscode.languages.registerCodeLensProvider(SELECTOR, this),
      this.codeLensChanges,
      this.runner.onDidChange(() => {
        this.refresh();
      }),
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration('npmDepScript')) {
          this.refresh();
        }
      }),
      vscode.workspace.onDidChangeTextDocument((event) => {
        if (isPackageJsonDocument(event.document)) {
          this.refresh();
        }
      }),
      vscode.workspace.onDidSaveTextDocument((document) => {
        if (isPackageJsonDocument(document)) {
          this.refresh();
        }
      }),
      vscode.workspace.onDidGrantWorkspaceTrust(() => {
        this.refresh();
      }),
    );
  }

  get onDidChangeCodeLenses(): vscode.Event<void> {
    return this.codeLensChanges.event;
  }

  async provideCodeLenses(
    document: vscode.TextDocument,
    token: vscode.CancellationToken,
  ): Promise<vscode.CodeLens[]> {
    try {
      const entries = await this.getEntries(document, token);

      return entries.map(
        (entry) => new vscode.CodeLens(entry.range, commandFor(entry, document.uri.toString())),
      );
    } catch (error) {
      this.diagnostics.error('codelens', 'Could not build package.json script actions', error);
      return [];
    }
  }

  dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
    this.codeLensChanges.dispose();
  }

  private refresh(): void {
    this.codeLensChanges.fire();
  }

  private async getEntries(
    document: vscode.TextDocument,
    token: vscode.CancellationToken,
  ): Promise<RunEntry[]> {
    if (!isPackageJsonDocument(document) || token.isCancellationRequested) {
      return [];
    }

    const context = await this.summaries.getRunContext(document.uri);

    if (!context || !context.canRun || token.isCancellationRequested) {
      return [];
    }

    const scripts = findScriptEntries(document.getText());
    const runStates = this.runner.getRunStates(context.packageUri);

    return scripts.map((script) => {
      const range = new vscode.Range(
        document.positionAt(script.offset),
        document.positionAt(script.offset + script.length),
      );
      const info = runStates[script.name];
      const active = info?.active === true;
      const status = info
        ? info.status === 'running'
          ? 'Running'
          : info.status === 'success'
            ? 'Last run succeeded'
            : info.status === 'failed'
              ? `Last run failed${info.exitCode === null ? '' : ` (exit ${String(info.exitCode)})`}`
              : info.status === 'stopped'
                ? 'Stopped'
                : active
                  ? 'Running (exit status unavailable)'
                  : 'Exit status unavailable'
        : null;
      const action = active ? 'Click to stop this script.' : 'Click to run this script.';
      const tooltip = [
        buildRunTooltip({
          runner: context.runner,
          scriptName: script.name,
          scriptCommand: script.command,
          workingDirectory: context.workingDirectoryLabel,
        }),
        status ? `Status: ${status}` : '',
        action,
      ]
        .filter(Boolean)
        .join('\n');

      return {
        script,
        range,
        tooltip,
        active,
      };
    });
  }
}
