import { describe, expect, it } from 'vitest';
import {
  buildMailtoUri,
  isValidEmail,
  normalizeBody,
  normalizeEmail,
  normalizeSubject,
} from '../../src/core/mailto';

describe('email validation', () => {
  it('accepts normal addresses', () => {
    expect(isValidEmail('support@example.com')).toBe(true);
    expect(normalizeEmail(' support@example.com ')).toBe('support@example.com');
  });

  it('rejects malformed addresses and header injection', () => {
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a@b.com\r\nBcc: evil@example.com')).toBe(false);
    expect(normalizeEmail('a@b.com\r\nBcc: evil@example.com')).toBeUndefined();
  });

  it('normalizes subject and body line endings', () => {
    expect(normalizeSubject('hello\r\nworld')).toBe('hello world');
    expect(normalizeSubject('x'.repeat(300), 10)).toHaveLength(10);
    expect(normalizeBody('one\ntwo\r\nthree')).toBe('one\r\ntwo\r\nthree');
  });
});

describe('buildMailtoUri', () => {
  it('builds an encoded mailto URI', () => {
    const uri = buildMailtoUri(
      'support@example.com',
      '[Log Lens] 2 errors in example',
      'Hello support,\n\npassword=hunter2\n',
    );
    expect(uri.startsWith('mailto:support@example.com?subject=')).toBe(true);
    const query = new URLSearchParams(uri.slice(uri.indexOf('?') + 1));
    expect(query.get('subject')).toBe('[Log Lens] 2 errors in example');
    expect(query.get('body')).toContain('password=hunter2');
    expect(query.get('body')).toContain('\r\n');
  });

  it('throws for an invalid recipient', () => {
    expect(() => buildMailtoUri('invalid', 'subject', 'body')).toThrow('Invalid support email');
  });
});
