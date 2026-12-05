import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await sourceFiles(fullPath)));
    } else if (entry.name.endsWith('.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('no network or shell code', () => {
  it('does not import network or child-process modules', async () => {
    const files = await sourceFiles(SRC);
    const forbiddenModule =
      /from\s+['"](?:node:)?(?:http|https|http2|net|tls|dns|dgram|child_process|worker_threads)['"]/;
    const forbiddenApi =
      /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|\brequire\s*\(\s*['"](?:http|https|child_process)['"]\s*\)/;

    for (const file of files) {
      const source = await readFile(file, 'utf8');
      expect(source, `${file} must not import network or shell modules`).not.toMatch(
        forbiddenModule,
      );
      expect(source, `${file} must not call network APIs`).not.toMatch(forbiddenApi);
    }
  });

  it('hands email off only through a mailto: URI', async () => {
    const source = await readFile(join(SRC, 'core', 'mailto.ts'), 'utf8');
    expect(source).toContain('mailto:');
  });
});
