export interface ZipEntry {
  readonly name: string;
  readonly data: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of data) {
    value = (value >>> 8) ^ (CRC_TABLE[(value ^ byte) & 0xff] ?? 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

interface DosTimestamp {
  readonly time: number;
  readonly date: number;
}

function toDosTimestamp(date: Date): DosTimestamp {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time: dosTime, date: dosDate };
}

class ByteWriter {
  private readonly chunks: Uint8Array[] = [];
  private length = 0;

  get size(): number {
    return this.length;
  }

  bytes(value: Uint8Array): void {
    this.chunks.push(value);
    this.length += value.length;
  }

  u16(value: number): void {
    const buffer = new Uint8Array(2);
    new DataView(buffer.buffer).setUint16(0, value, true);
    this.bytes(buffer);
  }

  u32(value: number): void {
    const buffer = new Uint8Array(4);
    new DataView(buffer.buffer).setUint32(0, value >>> 0, true);
    this.bytes(buffer);
  }

  toUint8Array(): Uint8Array {
    const output = new Uint8Array(this.length);
    let offset = 0;
    for (const chunk of this.chunks) {
      output.set(chunk, offset);
      offset += chunk.length;
    }
    return output;
  }
}

const UTF8_FLAG = 0x0800;
const STORE_METHOD = 0;

/**
 * Create a small, standards-compliant (stored, unencrypted) ZIP archive.
 * Used by the diagnostics bundle so no third-party archiver is needed.
 */
export function createZip(entries: readonly ZipEntry[], now = new Date()): Uint8Array {
  const encoder = new TextEncoder();
  const dos = toDosTimestamp(now);
  const local = new ByteWriter();
  const central = new ByteWriter();
  const prepared: Array<{
    readonly name: Uint8Array;
    readonly data: Uint8Array;
    readonly crc: number;
    readonly offset: number;
  }> = [];

  for (const entry of entries) {
    const safeName = entry.name.replace(/\\/g, '/').replace(/^(\.\.?\/)+/, '');
    const name = encoder.encode(safeName);
    const crc = crc32(entry.data);
    const offset = local.size;

    local.u32(0x04034b50);
    local.u16(20);
    local.u16(UTF8_FLAG);
    local.u16(STORE_METHOD);
    local.u16(dos.time);
    local.u16(dos.date);
    local.u32(crc);
    local.u32(entry.data.length);
    local.u32(entry.data.length);
    local.u16(name.length);
    local.u16(0);
    local.bytes(name);
    local.bytes(entry.data);

    prepared.push({ name, data: entry.data, crc, offset });
  }

  const centralOffset = local.size;
  for (const entry of prepared) {
    central.u32(0x02014b50);
    central.u16(20);
    central.u16(20);
    central.u16(UTF8_FLAG);
    central.u16(STORE_METHOD);
    central.u16(dos.time);
    central.u16(dos.date);
    central.u32(entry.crc);
    central.u32(entry.data.length);
    central.u32(entry.data.length);
    central.u16(entry.name.length);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u32(0);
    central.u32(entry.offset);
    central.bytes(entry.name);
  }

  const centralSize = central.size;
  const end = new ByteWriter();
  end.u32(0x06054b50);
  end.u16(0);
  end.u16(0);
  end.u16(prepared.length);
  end.u16(prepared.length);
  end.u32(centralSize);
  end.u32(centralOffset);
  end.u16(0);

  const localBytes = local.toUint8Array();
  const centralBytes = central.toUint8Array();
  const endBytes = end.toUint8Array();
  const output = new Uint8Array(localBytes.length + centralBytes.length + endBytes.length);
  output.set(localBytes, 0);
  output.set(centralBytes, localBytes.length);
  output.set(endBytes, localBytes.length + centralBytes.length);
  return output;
}

export function zipEntryFromText(name: string, text: string): ZipEntry {
  return { name, data: new TextEncoder().encode(text) };
}
