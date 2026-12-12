export type DependencyKind =
  | 'dependencies'
  | 'devDependencies'
  | 'peerDependencies'
  | 'optionalDependencies';

export interface DependencyInfo {
  name: string;
  version: string;
  kind: DependencyKind;
}

export interface ScriptInfo {
  name: string;
  command: string;
}

export interface DependencyCounts {
  scripts: number;
  dependencies: number;
  devDependencies: number;
  peerDependencies: number;
  optionalDependencies: number;
  totalDependencies: number;
}

export interface PackageSummary {
  pathLabel: string;
  name: string;
  version: string | null;
  description: string | null;
  packageManager: string | null;
  scripts: ScriptInfo[];
  dependencies: DependencyInfo[];
  counts: DependencyCounts;
}

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

export type PackageManagerSetting = 'auto' | PackageManager;

export type WorkingDirectorySetting = 'workspaceRoot' | 'packageFolder';

export type ScriptRunStatus = 'running' | 'success' | 'failed' | 'stopped' | 'unknown';

export interface ScriptRunInfo {
  status: ScriptRunStatus;
  exitCode: number | null;
  /** True while the script is still running, even if its exit status cannot be tracked. */
  active: boolean;
}

export type VulnerabilitySeverity = 'critical' | 'high' | 'moderate' | 'low' | 'info';

export interface VulnerabilityInfo {
  packageName: string;
  installedVersion: string | null;
  severity: VulnerabilitySeverity;
  title: string;
  advisoryId: string;
  url: string | null;
  vulnerableVersions: string | null;
  patchedVersions: string | null;
  fixVersion: string | null;
  dev: boolean | null;
  paths: string[];
  directOwners: string[];
}

export interface DependencyHealthInfo {
  name: string;
  kind: DependencyKind;
  declaredRange: string;
  installedVersion: string | null;
  nextVersion: string | null;
  latestVersion: string | null;
  deprecated: string | null;
}

export interface HealthCounts {
  deprecated: number;
  vulnerabilities: number;
  critical: number;
  high: number;
  moderate: number;
  low: number;
  info: number;
}

export interface DependencyHealth {
  status: 'loading' | 'ready' | 'error';
  dependencies: DependencyHealthInfo[];
  vulnerabilities: VulnerabilityInfo[];
  counts: HealthCounts;
  error: string | null;
  auditError: string | null;
  lastUpdated: number | null;
}

export interface RunContext {
  packageUri: string;
  runner: PackageManager;
  workingDirectory: string;
  canRun: boolean;
  blockedReason: string | null;
}

export interface RunScriptArgument {
  packageUri: string;
  scriptName: string;
}

export interface PackageChoice {
  uri: string;
  name: string;
  label: string;
}

export type WebviewSurface = 'sidebar' | 'dashboard';

export interface WebviewState {
  surface: WebviewSurface;
  workspaceName: string | null;
  summary: PackageSummary | null;
  error: string | null;
  loading: boolean;
  runContext: RunContext | null;
  runStates: Record<string, ScriptRunInfo>;
  health: DependencyHealth;
  packages: PackageChoice[];
  selectedPackageUri: string | null;
}
