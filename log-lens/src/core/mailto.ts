const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 254 && EMAIL_PATTERN.test(trimmed);
}

export function normalizeEmail(value: string): string | undefined {
  const trimmed = value.trim().replace(/[\r\n]+/g, '');
  return isValidEmail(trimmed) ? trimmed : undefined;
}

export function normalizeSubject(value: string, maxLength = 180): string {
  return value
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function normalizeBody(value: string): string {
  return value.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n');
}

/**
 * Build a standards-based mailto: URI. Log Lens only hands this URI to the
 * operating system; it never sends mail itself.
 */
export function buildMailtoUri(to: string, subject: string, body: string): string {
  const address = normalizeEmail(to);
  if (address === undefined) {
    throw new Error(`Invalid support email address: ${to}`);
  }
  const safeSubject = normalizeSubject(subject);
  const safeBody = normalizeBody(body);
  const query = [
    `subject=${encodeURIComponent(safeSubject)}`,
    `body=${encodeURIComponent(safeBody)}`,
  ].join('&');
  return `mailto:${address}?${query}`;
}
