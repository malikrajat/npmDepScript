import { describe, expect, it } from 'vitest';
import { createZip, zipEntryFromText } from '../../src/core/zip';

function readUint32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, true);
}

describe('createZip', () => {
  it('creates a stored ZIP archive with local and central headers', () => {
    const zip = createZip([
      zipEntryFromText('diagnostics.json', '{"ok":true}'),
      zipEntryFromText('logs.log', 'LOG LENS REPORT'),
    ]);

    expect(readUint32(zip, 0)).toBe(0x04034b50);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('diagnostics.json');
    expect(text).toContain('{"ok":true}');
    expect(text).toContain('logs.log');
    expect(text).toContain('LOG LENS REPORT');
    expect(text).toContain('PK\u0001\u0002');
    expect(readUint32(zip, zip.length - 22)).toBe(0x06054b50);
  });

  it('sanitizes path traversal in entry names', () => {
    const zip = createZip([zipEntryFromText('../evil.txt', 'nope')]);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('evil.txt');
    expect(text).not.toContain('../evil.txt');
  });

  it('handles empty archives', () => {
    const zip = createZip([]);
    expect(readUint32(zip, zip.length - 22)).toBe(0x06054b50);
  });
});
