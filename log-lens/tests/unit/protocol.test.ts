import { describe, expect, it } from 'vitest';
import { parseWebviewMessage } from '../../src/shared/protocol';

describe('parseWebviewMessage', () => {
  it('accepts simple actions', () => {
    expect(parseWebviewMessage({ type: 'ready' })).toEqual({ type: 'ready' });
    expect(parseWebviewMessage({ type: 'refresh' })).toEqual({ type: 'refresh' });
    expect(parseWebviewMessage({ type: 'clear' })).toEqual({ type: 'clear' });
    expect(parseWebviewMessage({ type: 'screenshot' })).toEqual({ type: 'screenshot' });
  });

  it('sanitizes filters', () => {
    const message = parseWebviewMessage({
      type: 'email',
      filter: {
        search: 'error',
        levels: ['error', 'nope', 'fatal'],
        sources: ['terminal', 42],
        since: 123,
      },
    });
    expect(message).toEqual({
      type: 'email',
      filter: { search: 'error', levels: ['error', 'fatal'], sources: ['terminal'], since: 123 },
    });
  });

  it('omits empty filters', () => {
    expect(parseWebviewMessage({ type: 'export', filter: {} })).toEqual({ type: 'export' });
  });

  it('validates copyText payloads and caps size', () => {
    expect(parseWebviewMessage({ type: 'copyText', text: 'hello' })).toEqual({
      type: 'copyText',
      text: 'hello',
    });
    expect(parseWebviewMessage({ type: 'copyText', text: 12 })).toBeUndefined();
  });

  it('validates screenshot results', () => {
    const parsed = parseWebviewMessage({
      type: 'screenshotResult',
      requestId: 'abc-123',
      result: { dataUrl: 'data:image/png;base64,iVBORw0KGgo=', width: 10, height: 20 },
    });
    expect(parsed?.type).toBe('screenshotResult');
    expect(
      parseWebviewMessage({
        type: 'screenshotResult',
        requestId: '../bad',
        result: { dataUrl: 'data:image/png;base64,iVBORw0KGgo=', width: 10, height: 20 },
      }),
    ).toBeUndefined();
    expect(
      parseWebviewMessage({
        type: 'screenshotResult',
        requestId: 'abc',
        result: { dataUrl: 'data:image/jpeg;base64,abc', width: 10, height: 20 },
      }),
    ).toBeUndefined();
  });

  it('rejects unknown or malformed messages', () => {
    expect(parseWebviewMessage({ type: 'unknown' })).toBeUndefined();
    expect(parseWebviewMessage(null)).toBeUndefined();
    expect(parseWebviewMessage({ type: 42 })).toBeUndefined();
  });
});
