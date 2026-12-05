import { fileTimestamp } from './exportService';
import type {
  FileSaverPort,
  NotifierPort,
  ScreenshotResult,
  ScreenshotSourcePort,
  TrustGatePort,
} from '../core/types';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_SCREENSHOT_BYTES = 25 * 1024 * 1024;

export interface ScreenshotServiceDeps {
  readonly source: ScreenshotSourcePort;
  readonly trust: TrustGatePort;
  readonly saver: FileSaverPort;
  readonly notifier: NotifierPort;
}

export interface DecodedPng {
  readonly bytes: Uint8Array;
  readonly width: number;
  readonly height: number;
}

export function decodePngDataUrl(result: ScreenshotResult): DecodedPng {
  if (!Number.isFinite(result.width) || !Number.isFinite(result.height)) {
    throw new Error('Screenshot returned invalid dimensions');
  }
  if (result.width <= 0 || result.height <= 0 || result.width > 20000 || result.height > 30000) {
    throw new Error(`Screenshot dimensions are out of range: ${result.width}x${result.height}`);
  }
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=\r\n]+)$/.exec(result.dataUrl);
  if (match === null || match[1] === undefined) {
    throw new Error('Screenshot was not a PNG data URL');
  }
  const bytes = Buffer.from(match[1], 'base64');
  if (bytes.length < PNG_SIGNATURE.length || bytes.length > MAX_SCREENSHOT_BYTES) {
    throw new Error('Screenshot PNG size is out of range');
  }
  for (let index = 0; index < PNG_SIGNATURE.length; index += 1) {
    if (bytes[index] !== PNG_SIGNATURE[index]) {
      throw new Error('Screenshot data is not a valid PNG');
    }
  }
  return { bytes, width: result.width, height: result.height };
}

export class ScreenshotService {
  constructor(private readonly deps: ScreenshotServiceDeps) {}

  async capture(): Promise<string | undefined> {
    if (!(await this.deps.trust.requireTrusted('capture a logs screenshot'))) {
      return undefined;
    }

    const result = await this.deps.source.captureCurrentView();
    const decoded = decodePngDataUrl(result);
    const target = await this.deps.saver.saveFile({
      title: 'Save Log Lens Screenshot',
      defaultFileName: `log-lens-screenshot-${fileTimestamp()}.png`,
      filters: { 'PNG image': ['png'] },
    });
    if (target === undefined) {
      return undefined;
    }

    await this.deps.saver.writeFile(target, decoded.bytes);
    const action = await this.deps.notifier.info(
      `Saved a ${decoded.width}x${decoded.height} PNG locally to ${target.label}. Nothing was uploaded.`,
      ['Open', 'Reveal'],
    );
    if (action === 'Open') {
      await this.deps.saver.openFile(target);
    } else if (action === 'Reveal') {
      await this.deps.saver.revealFile(target);
    }
    return target.path;
  }
}
