import { describe, expect, it } from 'vite-plus/test';
import {
  isHostToWebviewMessage,
  isRunScriptArgument,
  isWebviewToHostMessage,
} from '../../src/shared/protocol';
import { createEmptyHealth } from '../../src/shared/health';
import type { WebviewState } from '../../src/shared/types';

const state: WebviewState = {
  surface: 'sidebar',
  workspaceName: null,
  summary: null,
  error: null,
  loading: false,
  runContext: null,
  runStates: {},
  health: createEmptyHealth('ready'),
  packages: [],
  selectedPackageUri: null,
};

describe('webview message guards', () => {
  it('accepts every message the webview can send', () => {
    for (const type of [
      'ready',
      'refresh',
      'openDashboard',
      'openPackageJson',
      'downloadDiagnostics',
      'emailSupport',
    ] as const) {
      expect(isWebviewToHostMessage({ type })).toBe(true);
    }

    expect(isWebviewToHostMessage({ type: 'runScript', scriptName: 'dev' })).toBe(true);
    expect(
      isWebviewToHostMessage({
        type: 'runScript',
        scriptName: 'dev',
        packageUri: 'file:///repo/package.json',
      }),
    ).toBe(true);
    expect(
      isWebviewToHostMessage({
        type: 'selectPackage',
        packageUri: 'file:///repo/packages/app/package.json',
      }),
    ).toBe(true);
    expect(
      isWebviewToHostMessage({
        type: 'openExternal',
        url: 'https://github.com/advisories/GHSA-test',
      }),
    ).toBe(true);
    expect(
      isWebviewToHostMessage({
        type: 'webviewError',
        message: 'Something failed',
        stack: 'Error: Something failed\n    at render',
        source: 'main.js',
        line: 10,
        column: 2,
      }),
    ).toBe(true);
  });

  it('validates the webviewError payload', () => {
    expect(isWebviewToHostMessage({ type: 'webviewError' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'webviewError', message: '' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'webviewError', message: 42 })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'webviewError', message: 'Failed', stack: 42 })).toBe(
      false,
    );
    expect(isWebviewToHostMessage({ type: 'webviewError', message: 'Failed', line: '10' })).toBe(
      false,
    );
  });

  it('validates the runScript payload', () => {
    expect(isWebviewToHostMessage({ type: 'runScript' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'runScript', scriptName: 42 })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'runScript', scriptName: '   ' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'runScript', scriptName: 'dev', packageUri: '' })).toBe(
      false,
    );
    expect(isWebviewToHostMessage({ type: 'runScript', scriptName: 'dev', packageUri: 42 })).toBe(
      false,
    );
  });

  it('validates the selectPackage payload', () => {
    expect(isWebviewToHostMessage({ type: 'selectPackage' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'selectPackage', packageUri: '' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'selectPackage', packageUri: 42 })).toBe(false);
  });

  it('validates the openExternal payload', () => {
    expect(isWebviewToHostMessage({ type: 'openExternal' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'openExternal', url: 42 })).toBe(false);
    expect(isWebviewToHostMessage({ type: 'openExternal', url: '' })).toBe(false);
  });

  it('rejects unknown, malformed, and non-object messages', () => {
    expect(isWebviewToHostMessage({ type: 'deleteEverything' })).toBe(false);
    expect(isWebviewToHostMessage({ type: 42 })).toBe(false);
    expect(isWebviewToHostMessage(null)).toBe(false);
    expect(isWebviewToHostMessage('ready')).toBe(false);
    expect(isWebviewToHostMessage(['ready'])).toBe(false);
  });

  it('accepts a state message from the extension', () => {
    expect(isHostToWebviewMessage({ type: 'state', state })).toBe(true);
  });

  it('rejects state messages without a valid surface', () => {
    expect(isHostToWebviewMessage({ type: 'state' })).toBe(false);
    expect(isHostToWebviewMessage({ type: 'state', state: null })).toBe(false);
    expect(
      isHostToWebviewMessage({
        type: 'state',
        state: { ...state, surface: 'somewhere-else' },
      }),
    ).toBe(false);
    expect(isHostToWebviewMessage({ type: 'refresh' })).toBe(false);
  });
});

describe('editor command argument guard', () => {
  it('accepts a package URI and script name', () => {
    expect(
      isRunScriptArgument({
        packageUri: 'file:///repo/package.json',
        scriptName: 'dev',
      }),
    ).toBe(true);
  });

  it('rejects incomplete arguments', () => {
    expect(isRunScriptArgument(null)).toBe(false);
    expect(isRunScriptArgument({ packageUri: 'file:///repo/package.json' })).toBe(false);
    expect(isRunScriptArgument({ packageUri: '', scriptName: 'dev' })).toBe(false);
    expect(isRunScriptArgument({ packageUri: 'file:///repo/package.json', scriptName: '  ' })).toBe(
      false,
    );
  });
});
