import { describe, expect, it } from 'vitest';
import { errorSummary, serializeError } from '../../src/core/errors';

describe('serializeError', () => {
  it('serializes an Error with custom properties and cause', () => {
    const cause = new Error('connection refused');
    const error = Object.assign(new Error('deploy failed'), {
      code: 'E_DEPLOY',
      cause,
    });
    const serialized = serializeError(error);
    expect(serialized.message).toBe('deploy failed');
    expect(serialized.name).toBe('Error');
    expect(serialized.code).toBe('E_DEPLOY');
    expect(serialized.stack).toContain('deploy failed');
    expect(serialized.details).toContain('Caused by: Error: connection refused');
  });

  it('serializes strings and primitive values', () => {
    expect(serializeError('plain failure').message).toBe('plain failure');
    expect(serializeError(42).message).toBe('Non-error value thrown: 42');
    expect(serializeError(null).message).toBe('null was thrown');
    expect(serializeError(undefined).message).toBe('Unknown error');
  });

  it('serializes Error-like objects from other realms', () => {
    const serialized = serializeError({
      name: 'RemoteError',
      message: 'service unavailable',
      stack: 'RemoteError: service unavailable\n    at remote:1:1',
      code: 503,
    });
    expect(serialized.message).toBe('service unavailable');
    expect(serialized.name).toBe('RemoteError');
    expect(serialized.code).toBe('503');
    expect(serialized.stack).toContain('remote:1:1');
  });

  it('handles AggregateError children', () => {
    const serialized = serializeError(
      new AggregateError([new Error('one'), new Error('two')], 'two failures'),
    );
    expect(serialized.message).toBe('two failures');
    expect(serialized.details).toContain('1. Error: one');
    expect(serialized.details).toContain('2. Error: two');
  });

  it('handles circular objects', () => {
    const value: Record<string, unknown> = { message: 'circular failure' };
    value.self = value;
    const serialized = serializeError(value);
    expect(serialized.message).toBe('circular failure');
    expect(serialized.details).toContain('[Circular]');
  });

  it('returns a compact summary', () => {
    expect(errorSummary(new Error('short'))).toBe('short');
  });
});
