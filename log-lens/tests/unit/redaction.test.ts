import { describe, expect, it } from 'vitest';
import { redactSecrets, sanitizeLine, sanitizeText, stripAnsi } from '../../src/core/redaction';

describe('redactSecrets', () => {
  it('redacts JSON secret properties but keeps harmless siblings', () => {
    const redacted = redactSecrets(
      '{"username":"rajat","password":"hunter2","nested":{"apiKey":"abc123456789"}}',
    );
    expect(redacted).toContain('"username":"rajat"');
    expect(redacted).toContain('"password":"[REDACTED]"');
    expect(redacted).toContain('"apiKey":"[REDACTED]"');
    expect(redacted).not.toContain('hunter2');
    expect(redacted).not.toContain('abc123456789');
  });

  it('redacts key=value pairs, auth headers, and bearer tokens', () => {
    const input = [
      'password=hunter2',
      'client_secret: s3cr3t-value',
      'accessKeyId=abcd1234',
      'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
      'Cookie: session=abc123; theme=dark',
    ].join('\n');
    const redacted = redactSecrets(input);
    expect(redacted).not.toContain('hunter2');
    expect(redacted).not.toContain('s3cr3t-value');
    expect(redacted).not.toContain('abcd1234');
    expect(redacted).not.toContain('abcdefghijklmnopqrstuvwxyz');
    expect(redacted).not.toContain('session=abc123');
    expect(redacted).toContain('password=[REDACTED]');
    expect(redacted).toContain('[REDACTED]');
  });

  it('redacts provider tokens and JWTs', () => {
    const input = [
      'ghp_abcdefghijklmnopqrstuvwxyz0123456789',
      'github_pat_abcdefghijklmnopqrstuvwxyz0123456789',
      'AKIAIOSFODNN7EXAMPLE',
      'npm_abcdefghijklmnopqrstuvwxyz0123456789',
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturevalue',
    ].join(' ');
    const redacted = redactSecrets(input);
    expect(redacted).not.toContain('ghp_');
    expect(redacted).not.toContain('github_pat_');
    expect(redacted).not.toContain('AKIA');
    expect(redacted).not.toContain('npm_');
    expect(redacted).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(redacted.match(/\[REDACTED\]/g)?.length).toBeGreaterThanOrEqual(5);
  });

  it('redacts credentials in URLs and private key blocks', () => {
    const input = [
      'https://alice:correct-horse@example.com/path',
      '-----BEGIN RSA PRIVATE KEY-----',
      'super-secret-key-material',
      '-----END RSA PRIVATE KEY-----',
    ].join('\n');
    const redacted = redactSecrets(input);
    expect(redacted).toContain('https://[REDACTED]:[REDACTED]@example.com/path');
    expect(redacted).not.toContain('correct-horse');
    expect(redacted).not.toContain('super-secret-key-material');
    expect(redacted).toContain('-----BEGIN PRIVATE KEY-----');
  });

  it('redacts command-line flags', () => {
    const redacted = redactSecrets('deploy --password hunter2 --api-key=abcd1234');
    expect(redacted).not.toContain('hunter2');
    expect(redacted).not.toContain('abcd1234');
    expect(redacted).toContain('--password [REDACTED]');
  });

  it('is idempotent', () => {
    const once = redactSecrets('{"password":"hunter2","token":"abcdefghijklmnop"}');
    const twice = redactSecrets(once);
    expect(twice).toBe(once);
    expect(redactSecrets('password=[REDACTED]')).toBe('password=[REDACTED]');
  });

  it('leaves ordinary text alone', () => {
    const message = 'Failed to connect to the build server after 30 seconds.';
    expect(redactSecrets(message)).toBe(message);
  });
});

describe('sanitizeText', () => {
  it('strips ANSI sequences, normalizes newlines, and redacts', () => {
    const value = '\u001b[31mpassword=hunter2\u001b[0m\r\nnext line';
    const sanitized = sanitizeText(value, 500);
    expect(sanitized).toBe('password=[REDACTED]\nnext line');
  });

  it('truncates long values after redaction', () => {
    const sanitized = sanitizeText(`token=abcdefghijklmnop ${'x'.repeat(100)}`, 60);
    expect(sanitized).toContain('[REDACTED]');
    expect(sanitized).toContain('[truncated]');
    expect(sanitized?.length).toBeLessThanOrEqual(60);
  });

  it('returns undefined for empty content', () => {
    expect(sanitizeText('   \n  ', 100)).toBeUndefined();
    expect(sanitizeText(undefined, 100)).toBeUndefined();
  });
});

describe('sanitizeLine', () => {
  it('flattens newlines into single spaces', () => {
    expect(sanitizeLine('first\nsecond\r\nthird', 100)).toBe('first second third');
  });

  it('truncates with an ellipsis', () => {
    expect(sanitizeLine('abcdefghij', 5)).toBe('abcd…');
  });
});

describe('stripAnsi', () => {
  it('removes color codes', () => {
    expect(stripAnsi('\u001b[32mok\u001b[0m')).toBe('ok');
  });
});
