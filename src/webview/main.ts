import './styles.css';
import { createEmptyHealth } from '../shared/health';
import type { WebviewState, WebviewSurface } from '../shared/types';
import { isHostToWebviewMessage } from '../shared/protocol';
import { renderApp } from './app';
import type { TabId } from './uiTypes';
import { getVsCodeApi } from './vscodeApi';

const rootElement = document.getElementById('app');

if (!rootElement) {
  throw new Error('npmDepScript webview root element is missing.');
}

const root: HTMLElement = rootElement;

const surface: WebviewSurface =
  document.body.dataset.surface === 'dashboard' ? 'dashboard' : 'sidebar';

const vscode = getVsCodeApi<{ activeTab?: TabId }>();
const validTabs: readonly TabId[] = ['scripts', 'dependencies', 'deprecated', 'vulnerabilities'];
const savedTab = vscode.getState()?.activeTab;
let activeTab: TabId = savedTab && validTabs.includes(savedTab) ? savedTab : 'scripts';

let state: WebviewState = {
  surface,
  workspaceName: null,
  summary: null,
  error: null,
  loading: true,
  runContext: null,
  runStates: {},
  health: createEmptyHealth('loading'),
  packages: [],
  selectedPackageUri: null,
};

function render(): void {
  try {
    renderApp(root, state, activeTab, {
      refresh: () => {
        vscode.postMessage({ type: 'refresh' });
      },
      openDashboard: () => {
        vscode.postMessage({ type: 'openDashboard' });
      },
      openPackageJson: () => {
        vscode.postMessage({ type: 'openPackageJson' });
      },
      selectPackage: (packageUri) => {
        vscode.postMessage({ type: 'selectPackage', packageUri });
      },
      openExternal: (url) => {
        vscode.postMessage({ type: 'openExternal', url });
      },
      runScript: (scriptName) => {
        vscode.postMessage({
          type: 'runScript',
          scriptName,
          packageUri: state.runContext?.packageUri,
        });
      },
      downloadDiagnostics: () => {
        vscode.postMessage({ type: 'downloadDiagnostics' });
      },
      emailSupport: () => {
        vscode.postMessage({ type: 'emailSupport' });
      },
      setActiveTab: (tab) => {
        activeTab = tab;
        vscode.setState({ activeTab });
        render();
      },
    });
  } catch (error) {
    reportWebviewError(error, 'render');
    root.replaceChildren();
    const message = document.createElement('p');
    message.textContent =
      'npmDepScript hit an internal UI error. Use Diagnostics or the Command Palette to download logs.';
    root.append(message);
  }
}

function reportWebviewError(error: unknown, source?: string): void {
  const normalized = error instanceof Error ? error : new Error(String(error));
  vscode.postMessage({
    type: 'webviewError',
    message: normalized.message,
    stack: normalized.stack,
    source,
  });
}

window.addEventListener('error', (event) => {
  if (!event.error && !event.message) {
    return;
  }

  reportWebviewError(event.error ?? event.message, event.filename);
});

window.addEventListener('unhandledrejection', (event) => {
  reportWebviewError(event.reason, 'unhandledrejection');
});

window.addEventListener('message', (event: MessageEvent<unknown>) => {
  if (!isHostToWebviewMessage(event.data)) {
    return;
  }

  state = event.data.state;
  render();
});

render();
vscode.postMessage({ type: 'ready' });
