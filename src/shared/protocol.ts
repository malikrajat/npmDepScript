import type { RunScriptArgument, WebviewState } from './types';

export interface ReadyMessage {
  type: 'ready';
}

export interface RefreshMessage {
  type: 'refresh';
}

export interface OpenDashboardMessage {
  type: 'openDashboard';
}

export interface OpenPackageJsonMessage {
  type: 'openPackageJson';
}

export interface RunScriptMessage {
  type: 'runScript';
  scriptName: string;
  packageUri?: string;
}

export interface SelectPackageMessage {
  type: 'selectPackage';
  packageUri: string;
}

export interface OpenExternalMessage {
  type: 'openExternal';
  url: string;
}

export interface DownloadDiagnosticsMessage {
  type: 'downloadDiagnostics';
}

export interface EmailSupportMessage {
  type: 'emailSupport';
}

export interface WebviewErrorMessage {
  type: 'webviewError';
  message: string;
  stack?: string;
  source?: string;
  line?: number;
  column?: number;
}

export type WebviewToHostMessage =
  | ReadyMessage
  | RefreshMessage
  | OpenDashboardMessage
  | OpenPackageJsonMessage
  | RunScriptMessage
  | SelectPackageMessage
  | OpenExternalMessage
  | DownloadDiagnosticsMessage
  | EmailSupportMessage
  | WebviewErrorMessage;

export interface StateMessage {
  type: 'state';
  state: WebviewState;
}

export type HostToWebviewMessage = StateMessage;

const WEBVIEW_TO_HOST_TYPES: ReadonlySet<string> = new Set([
  'ready',
  'refresh',
  'openDashboard',
  'openPackageJson',
  'runScript',
  'selectPackage',
  'openExternal',
  'downloadDiagnostics',
  'emailSupport',
  'webviewError',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isWebviewToHostMessage(value: unknown): value is WebviewToHostMessage {
  if (!isRecord(value) || typeof value.type !== 'string') {
    return false;
  }

  if (!WEBVIEW_TO_HOST_TYPES.has(value.type)) {
    return false;
  }

  if (value.type === 'runScript') {
    return (
      typeof value.scriptName === 'string' &&
      value.scriptName.trim().length > 0 &&
      (value.packageUri === undefined ||
        (typeof value.packageUri === 'string' && value.packageUri.length > 0))
    );
  }

  if (value.type === 'selectPackage') {
    return typeof value.packageUri === 'string' && value.packageUri.length > 0;
  }

  if (value.type === 'openExternal') {
    return typeof value.url === 'string' && value.url.length > 0;
  }

  if (value.type === 'webviewError') {
    return (
      typeof value.message === 'string' &&
      value.message.length > 0 &&
      (value.stack === undefined || typeof value.stack === 'string') &&
      (value.source === undefined || typeof value.source === 'string') &&
      (value.line === undefined || typeof value.line === 'number') &&
      (value.column === undefined || typeof value.column === 'number')
    );
  }

  return true;
}

export function isRunScriptArgument(value: unknown): value is RunScriptArgument {
  return (
    isRecord(value) &&
    typeof value.packageUri === 'string' &&
    value.packageUri.length > 0 &&
    typeof value.scriptName === 'string' &&
    value.scriptName.trim().length > 0
  );
}

export function isHostToWebviewMessage(value: unknown): value is HostToWebviewMessage {
  if (!isRecord(value) || value.type !== 'state' || !isRecord(value.state)) {
    return false;
  }

  return value.state.surface === 'sidebar' || value.state.surface === 'dashboard';
}
