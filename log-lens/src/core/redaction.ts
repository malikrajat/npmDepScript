const REDACTED = '[REDACTED]';
const PROTECTED_REDACTION = '\uE000LOG_LENS_REDACTED\uE001';

const ANSI_PATTERN =
  // eslint-disable-next-line no-control-regex
  /[\u001B\u009B][[\]()#;?]*(?:(?:(?:[a-zA-Z\d]*(?:;[-a-zA-Z\d/#&.:=?%@~_]+)*)?\u0007)|(?:(?:\d{1,4}(?:[;:]\d{0,4})*)?[\dA-PR-TZcf-nq-uy=><~]))/g;

const SECRET_KEY_SUFFIXES = [
  'password',
  'passwd',
  'passphrase',
  'pwd',
  'secret',
  'secretkey',
  'token',
  'apikey',
  'accesskey',
  'accesskeyid',
  'secretaccesskey',
  'privatekey',
  'clientsecret',
  'authorization',
  'credential',
  'credentials',
  'cookie',
  'cookies',
  'sessionid',
  'sessionkey',
  'sessiontoken',
  'idtoken',
  'refreshtoken',
  'connectionstring',
  'accountkey',
  'sharedaccesskey',
];

const CLI_SECRET_FLAGS =
  'password|passwd|pwd|token|secret|api-key|apikey|api_key|access-key|access_key|client-secret|client_secret|auth-token|auth_token|private-key|private_key';

function isSecretKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normalized.length === 0) {
    return false;
  }
  return SECRET_KEY_SUFFIXES.some((suffix) => normalized === suffix || normalized.endsWith(suffix));
}

/**
 * Remove common secrets from arbitrary text. The function is idempotent and
 * safe to call before persisting, rendering, emailing, exporting, or capturing.
 */
export function redactSecrets(input: string): string {
  // Protect existing placeholders so a second pass is truly idempotent. Without
  // this, key=value patterns can partially re-match "[REDACTED]" and leave a
  // stray closing bracket behind.
  let text = input.split(REDACTED).join(PROTECTED_REDACTION);

  text = text.replace(
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi,
    `-----BEGIN PRIVATE KEY-----\n${REDACTED}\n-----END PRIVATE KEY-----`,
  );

  text = text.replace(
    /\b(authorization|proxy-authorization)\s*[:=]\s*[^\r\n]+/gi,
    (_match, header: string) => `${header}: ${REDACTED}`,
  );

  text = text.replace(/\b(set-cookie|cookie)\s*:\s*[^\r\n]+/gi, (_match, header: string) => {
    return `${header}: ${REDACTED}`;
  });

  text = text.replace(/\bBearer\s+[A-Za-z0-9\-._~+/]{8,}=*/gi, `Bearer ${REDACTED}`);

  text = text.replace(/\bBasic\s+[A-Za-z0-9+/]{8,}=*/gi, `Basic ${REDACTED}`);

  // Provider and service tokens.
  const tokenPatterns: readonly RegExp[] = [
    /\b(?:AKIA|ASIA|AIDA|AROA|AGPA|ANPA|ANVA|AIPA)[A-Z0-9]{12,20}\b/g,
    /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
    /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
    /\bglpat-[A-Za-z0-9_-]{20,}\b/g,
    /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
    /\bnpm_[A-Za-z0-9]{20,}\b/g,
    /\bpypi-[A-Za-z0-9_-]{20,}\b/g,
    /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g,
    /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g,
    /\bsk-[A-Za-z0-9]{20,}\b/g,
    /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\b/g,
    /\bAIza[0-9A-Za-z_-]{30,}\b/g,
    /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  ];
  for (const pattern of tokenPatterns) {
    text = text.replace(pattern, REDACTED);
  }

  // Credentials embedded in URLs, e.g. https://user:pass@example.test.
  text = text.replace(
    /\b([a-z][a-z0-9+.-]*:\/\/)([^\s/@]+):([^\s/@]+)@/gi,
    `$1${REDACTED}:${REDACTED}@`,
  );

  // JSON / object properties with quoted values.
  text = text.replace(
    /("([^"\\\r\n]{1,80})"\s*:\s*)("(?:[^"\\]|\\.)*")/g,
    (match, prefix: string, key: string) => (isSecretKey(key) ? `${prefix}"${REDACTED}"` : match),
  );
  text = text.replace(
    /('([^'\\\r\n]{1,80})'\s*:\s*)('(?:[^'\\]|\\.)*')/g,
    (match, prefix: string, key: string) => (isSecretKey(key) ? `${prefix}'${REDACTED}'` : match),
  );

  // JSON / object properties with unquoted scalar values.
  text = text.replace(
    /("([^"\\\r\n]{1,80})"\s*:\s*)((?!["'])[^\s,}\]\r\n]+)/g,
    (match, prefix: string, key: string) => (isSecretKey(key) ? `${prefix}"${REDACTED}"` : match),
  );

  // key=value and key: value pairs, quoted form first.
  text = text.replace(
    /(\b[A-Za-z0-9_.-]{1,80}\b[ \t]*[:=][ \t]*)(["'])([^"'\r\n]*)\2/g,
    (match, prefix: string) => {
      const key = /([A-Za-z0-9_.-]{1,80})[ \t]*[:=]/.exec(prefix)?.[1] ?? '';
      if (!isSecretKey(key)) {
        return match;
      }
      return `${match.slice(0, prefix.length)}${REDACTED}`;
    },
  );

  // key=value and key: value pairs, unquoted form.
  text = text.replace(
    /(\b[A-Za-z0-9_.-]{1,80}\b[ \t]*[:=][ \t]*)([^\s&,;)\]}"']{1,4096})/g,
    (match, prefix: string) => {
      const key = /([A-Za-z0-9_.-]{1,80})[ \t]*[:=]/.exec(prefix)?.[1] ?? '';
      return isSecretKey(key) ? `${prefix}${REDACTED}` : match;
    },
  );

  // CLI flags such as --password hunter2.
  text = text.replace(
    new RegExp(`(^|[ \\t])(--?(?:${CLI_SECRET_FLAGS}))([ \\t]+)(\\S+)`, 'gi'),
    `$1$2$3${REDACTED}`,
  );

  return text.split(PROTECTED_REDACTION).join(REDACTED);
}

export function stripAnsi(input: string): string {
  return input.replace(ANSI_PATTERN, '');
}

export function sanitizeText(value: string | undefined, maxLength: number): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const normalized = stripAnsi(value)
    // eslint-disable-next-line no-control-regex
    .replace(/\u0000/g, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (normalized.length === 0) {
    return undefined;
  }
  const redacted = redactSecrets(normalized);
  if (redacted.length <= maxLength) {
    return redacted;
  }
  return `${redacted.slice(0, Math.max(0, maxLength - 20))}\n... [truncated]`;
}

export function sanitizeLine(value: string | undefined, maxLength: number): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const normalized = stripAnsi(value)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized.length === 0) {
    return undefined;
  }
  const redacted = redactSecrets(normalized);
  return redacted.length <= maxLength ? redacted : `${redacted.slice(0, maxLength - 1)}…`;
}
