import * as vscode from 'vscode';
import { isCaptureLevel } from '../core/levels';
import type { CaptureLevel, LogLensSettings, SettingsPort } from '../core/types';

export const DEFAULT_SETTINGS: LogLensSettings = Object.freeze({
  captureLevel: 'error',
  maxEntries: 2000,
  retentionDays: 30,
  supportEmail: 'support@rajatmalik.dev',
  statusBarEnabled: true,
  captureTerminalFailures: true,
  captureTaskFailures: true,
  captureProcessErrors: true,
  emailMaxCharacters: 12000,
  screenshotMaxEntries: 150,
});

function readNumber(
  config: vscode.WorkspaceConfiguration,
  key: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const value: unknown = config.get(key, fallback);
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(maximum, Math.max(minimum, Math.floor(value)));
}

export function readSettings(): LogLensSettings {
  const config = vscode.workspace.getConfiguration('logLens');
  const capture = config.get<string>('captureLevel', DEFAULT_SETTINGS.captureLevel);
  const captureLevel: CaptureLevel = isCaptureLevel(capture)
    ? capture
    : DEFAULT_SETTINGS.captureLevel;
  const supportEmail = config.get<string>('supportEmail', DEFAULT_SETTINGS.supportEmail);

  return {
    captureLevel,
    maxEntries: readNumber(config, 'maxEntries', DEFAULT_SETTINGS.maxEntries, 1, 50_000),
    retentionDays: readNumber(config, 'retentionDays', DEFAULT_SETTINGS.retentionDays, 1, 3650),
    supportEmail:
      typeof supportEmail === 'string' ? supportEmail.trim() : DEFAULT_SETTINGS.supportEmail,
    statusBarEnabled: config.get<boolean>('statusBarEnabled', DEFAULT_SETTINGS.statusBarEnabled),
    captureTerminalFailures: config.get<boolean>(
      'captureTerminalFailures',
      DEFAULT_SETTINGS.captureTerminalFailures,
    ),
    captureTaskFailures: config.get<boolean>(
      'captureTaskFailures',
      DEFAULT_SETTINGS.captureTaskFailures,
    ),
    captureProcessErrors: config.get<boolean>(
      'captureProcessErrors',
      DEFAULT_SETTINGS.captureProcessErrors,
    ),
    emailMaxCharacters: readNumber(
      config,
      'emailMaxCharacters',
      DEFAULT_SETTINGS.emailMaxCharacters,
      2000,
      50_000,
    ),
    screenshotMaxEntries: readNumber(
      config,
      'screenshotMaxEntries',
      DEFAULT_SETTINGS.screenshotMaxEntries,
      10,
      500,
    ),
  };
}

export class VscodeSettingsProvider implements SettingsPort {
  get(): LogLensSettings {
    return readSettings();
  }
}
