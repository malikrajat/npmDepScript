import type { WebviewState } from '../shared/types';
import { renderDependencies } from './components/dependencies';
import { renderDeprecated } from './components/deprecated';
import { renderFooter } from './components/footer';
import { renderHeader } from './components/header';
import { renderScripts } from './components/scripts';
import { renderStatus } from './components/status';
import { renderTabs } from './components/tabs';
import { renderVulnerabilities } from './components/vulnerabilities';
import { element } from './dom';
import type { AppActions, TabId } from './uiTypes';

export function renderApp(
  root: HTMLElement,
  state: WebviewState,
  activeTab: TabId,
  actions: AppActions,
): void {
  root.dataset.surface = state.surface;

  const app = element('div', `app app--${state.surface}`);
  app.setAttribute('aria-busy', String(state.loading));
  app.append(renderHeader({ state, activeTab, actions }));

  const content = element('main', 'content');

  if (state.loading) {
    content.append(renderStatus('loading', 'Looking for package.json…'));
  } else if (state.error) {
    content.append(
      renderStatus(
        'error',
        'Could not load package.json',
        state.error,
        () => actions.refresh(),
        () => actions.downloadDiagnostics(),
      ),
    );
  } else if (!state.summary) {
    content.append(
      renderStatus(
        'empty',
        'No package.json found',
        'Open a folder that contains a package.json to see its scripts and dependencies.',
        () => actions.refresh(),
      ),
    );
  } else {
    content.append(renderTabs(state.summary, state.health, activeTab, actions));

    switch (activeTab) {
      case 'scripts':
        content.append(
          renderScripts(state.summary.scripts, state.runContext, state.runStates, actions),
        );
        break;
      case 'dependencies':
        content.append(
          renderDependencies(state.summary.dependencies, state.health, state.surface, actions),
        );
        break;
      case 'deprecated':
        content.append(renderDeprecated(state.health, actions));
        break;
      case 'vulnerabilities':
        content.append(renderVulnerabilities(state.health, actions));
        break;
    }
  }

  app.append(content, renderFooter(state.runContext, actions));
  root.replaceChildren(app);
}
