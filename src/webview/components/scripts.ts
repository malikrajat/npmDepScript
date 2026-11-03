import type { RunContext, ScriptInfo, ScriptRunInfo } from '../../shared/types';
import { buildRunTooltip } from '../../shared/runCommand';
import { button, element } from '../dom';
import type { AppActions } from '../uiTypes';
import { renderStatus } from './status';

function runStatus(info: ScriptRunInfo): HTMLElement {
  const labels = {
    running: 'Running',
    success: 'Done',
    failed: info.exitCode === null ? 'Failed' : `Failed (${String(info.exitCode)})`,
    stopped: 'Stopped',
    unknown: 'Started',
  } as const;

  const title =
    info.status === 'running'
      ? 'Running in the VS Code terminal'
      : info.status === 'success'
        ? 'Last run finished successfully'
        : info.status === 'failed'
          ? `Last run failed${info.exitCode === null ? '' : ` with exit code ${String(info.exitCode)}`}`
          : info.status === 'stopped'
            ? 'Last run was stopped'
            : 'Started, but the exit status could not be detected';

  const node = element('span', `run-status run-status--${info.status}`, labels[info.status]);
  node.title = title;

  return node;
}

export function renderScripts(
  scripts: ScriptInfo[],
  runContext: RunContext | null,
  runStates: Record<string, ScriptRunInfo>,
  actions: AppActions,
): HTMLElement {
  const panel = element('section', 'panel');
  panel.setAttribute('aria-label', 'npm scripts');

  if (scripts.length === 0) {
    panel.append(
      renderStatus(
        'empty',
        'No scripts found',
        'This package.json does not define any npm scripts yet.',
      ),
    );
    return panel;
  }

  if (runContext && !runContext.canRun && runContext.blockedReason) {
    panel.append(element('p', 'run-blocked', runContext.blockedReason));
  }

  const list = element('ul', 'list script-list');

  for (const script of scripts) {
    const item = element('li', 'script');
    const row = element('div', 'script__row');
    const info = runStates[script.name];
    const active = info?.active === true;
    const buttonLabel = active ? 'Restart' : 'Run';

    row.append(element('code', 'script__name', script.name));

    if (info) {
      row.append(runStatus(info));
    }

    const tooltip = runContext
      ? buildRunTooltip({
          runner: runContext.runner,
          scriptName: script.name,
          scriptCommand: script.command,
          workingDirectory: runContext.workingDirectory,
          blockedReason: runContext.blockedReason,
        })
      : `Run "${script.name}"`;

    const runButton = button(buttonLabel, {
      className: 'button button--run',
      action: 'run-script',
      title: tooltip,
      onClick: () => actions.runScript(script.name),
    });
    runButton.dataset.script = script.name;
    runButton.disabled = !runContext?.canRun;
    runButton.setAttribute('aria-label', `${buttonLabel} ${script.name}`);

    row.append(runButton);
    item.append(row);
    list.append(item);
  }

  panel.append(list);
  return panel;
}
