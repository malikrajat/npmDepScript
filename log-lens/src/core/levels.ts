import { CAPTURE_LEVELS, LOG_LEVELS, type CaptureLevel, type LogLevel } from './types';

const LEVEL_WEIGHT: Readonly<Record<LogLevel, number>> = {
  trace: 10,
  debug: 20,
  info: 30,
  warn: 40,
  error: 50,
  fatal: 60,
};

const CAPTURE_WEIGHT: Readonly<Record<Exclude<CaptureLevel, 'off'>, number>> = {
  error: LEVEL_WEIGHT.error,
  warn: LEVEL_WEIGHT.warn,
  info: LEVEL_WEIGHT.info,
  debug: LEVEL_WEIGHT.debug,
  trace: LEVEL_WEIGHT.trace,
};

export function isLogLevel(value: unknown): value is LogLevel {
  return typeof value === 'string' && (LOG_LEVELS as readonly string[]).includes(value);
}

export function isCaptureLevel(value: unknown): value is CaptureLevel {
  return typeof value === 'string' && (CAPTURE_LEVELS as readonly string[]).includes(value);
}

export function shouldCapture(level: LogLevel, captureLevel: CaptureLevel): boolean {
  if (captureLevel === 'off') {
    return false;
  }
  return LEVEL_WEIGHT[level] >= CAPTURE_WEIGHT[captureLevel];
}

export function levelRank(level: LogLevel): number {
  return LEVEL_WEIGHT[level];
}

export function isErrorLevel(level: LogLevel): boolean {
  return level === 'error' || level === 'fatal';
}

export function levelLabel(level: LogLevel): string {
  switch (level) {
    case 'trace':
      return 'Trace';
    case 'debug':
      return 'Debug';
    case 'info':
      return 'Info';
    case 'warn':
      return 'Warning';
    case 'error':
      return 'Error';
    case 'fatal':
      return 'Fatal';
  }
}

export function compareLevelsDescending(a: LogLevel, b: LogLevel): number {
  return levelRank(b) - levelRank(a);
}
