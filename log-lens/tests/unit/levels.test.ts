import { describe, expect, it } from 'vitest';
import {
  compareLevelsDescending,
  isCaptureLevel,
  isErrorLevel,
  isLogLevel,
  levelLabel,
  shouldCapture,
} from '../../src/core/levels';

describe('capture levels', () => {
  it('captures errors and fatal events at the default error level', () => {
    expect(shouldCapture('error', 'error')).toBe(true);
    expect(shouldCapture('fatal', 'error')).toBe(true);
    expect(shouldCapture('warn', 'error')).toBe(false);
    expect(shouldCapture('info', 'error')).toBe(false);
    expect(shouldCapture('debug', 'error')).toBe(false);
    expect(shouldCapture('trace', 'error')).toBe(false);
  });

  it('captures each threshold and above', () => {
    expect(shouldCapture('warn', 'warn')).toBe(true);
    expect(shouldCapture('error', 'warn')).toBe(true);
    expect(shouldCapture('info', 'warn')).toBe(false);
    expect(shouldCapture('info', 'info')).toBe(true);
    expect(shouldCapture('debug', 'info')).toBe(false);
    expect(shouldCapture('debug', 'debug')).toBe(true);
    expect(shouldCapture('trace', 'trace')).toBe(true);
  });

  it('turns capture off when configured', () => {
    expect(shouldCapture('fatal', 'off')).toBe(false);
    expect(shouldCapture('trace', 'off')).toBe(false);
  });

  it('identifies error levels', () => {
    expect(isErrorLevel('error')).toBe(true);
    expect(isErrorLevel('fatal')).toBe(true);
    expect(isErrorLevel('warn')).toBe(false);
  });

  it('validates level strings', () => {
    expect(isLogLevel('error')).toBe(true);
    expect(isLogLevel('nope')).toBe(false);
    expect(isCaptureLevel('error')).toBe(true);
    expect(isCaptureLevel('nope')).toBe(false);
  });

  it('renders labels and sorts levels', () => {
    expect(levelLabel('warn')).toBe('Warning');
    expect(levelLabel('fatal')).toBe('Fatal');
    expect(compareLevelsDescending('info', 'error')).toBeGreaterThan(0);
  });
});
