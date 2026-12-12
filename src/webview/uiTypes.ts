import type { WebviewState } from '../shared/types';

export type TabId = 'scripts' | 'dependencies' | 'deprecated' | 'vulnerabilities';

export interface AppActions {
  refresh(): void;
  openDashboard(): void;
  openPackageJson(): void;
  selectPackage(packageUri: string): void;
  openExternal(url: string): void;
  runScript(scriptName: string): void;
  downloadDiagnostics(): void;
  emailSupport(): void;
  setActiveTab(tab: TabId): void;
}

export interface AppView {
  state: WebviewState;
  activeTab: TabId;
  actions: AppActions;
}
