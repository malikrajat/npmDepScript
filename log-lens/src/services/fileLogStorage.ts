import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import type { LogStoragePort } from '../core/types';

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return typeof error === 'object' && error !== null && 'code' in error;
}

/**
 * Atomic, debounced-friendly JSON storage on the extension host file system.
 */
export class FileLogStorage implements LogStoragePort {
  constructor(private readonly filePath: string) {}

  async read(): Promise<string | undefined> {
    try {
      return await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (isErrnoException(error) && error.code === 'ENOENT') {
        return undefined;
      }
      throw error;
    }
  }

  async write(data: string): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    try {
      await writeFile(temporaryPath, data, 'utf8');
      try {
        await rename(temporaryPath, this.filePath);
      } catch (error) {
        if (isErrnoException(error) && (error.code === 'EEXIST' || error.code === 'EPERM')) {
          await rm(this.filePath, { force: true });
          await rename(temporaryPath, this.filePath);
          return;
        }
        throw error;
      }
    } catch (error) {
      await rm(temporaryPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  async quarantine(): Promise<string | undefined> {
    const extension = extname(this.filePath);
    const base = this.filePath.slice(0, this.filePath.length - extension.length);
    const target = `${base}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}${extension}`;
    try {
      await rename(this.filePath, target);
      return target;
    } catch (error) {
      if (isErrnoException(error) && error.code === 'ENOENT') {
        return undefined;
      }
      throw error;
    }
  }
}

export function logStorePath(storageDirectory: string): string {
  return join(storageDirectory, 'logs.json');
}
