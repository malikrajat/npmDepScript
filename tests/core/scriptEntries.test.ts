import { describe, expect, it } from 'vite-plus/test';
import { findScriptEntries } from '../../src/core/scriptEntries';

describe('findScriptEntries', () => {
  it('finds script names, commands, and line numbers', () => {
    const text = `{
  "name": "demo",
  "scripts": {
    "dev": "vite",
    "build:watch": "vite build --watch"
  }
}`;

    const entries = findScriptEntries(text);

    expect(entries.map((entry) => entry.name)).toEqual(['dev', 'build:watch']);
    expect(entries.map((entry) => entry.command)).toEqual(['vite', 'vite build --watch']);
    expect(entries.map((entry) => entry.line)).toEqual([3, 4]);
    expect(entries[0]?.offset).toBe(text.indexOf('"dev"'));
    expect(entries[1]?.offset).toBe(text.indexOf('"build:watch"'));
  });

  it('handles scripts written on one line', () => {
    const entries = findScriptEntries('{"scripts":{"dev":"vite","build":"tsc"}}');

    expect(entries.map((entry) => entry.name)).toEqual(['dev', 'build']);
    expect(entries.map((entry) => entry.line)).toEqual([0, 0]);
    expect(entries[0]?.offset).not.toBe(entries[1]?.offset);
  });

  it('handles comments and trailing commas in jsonc content', () => {
    const text = `{
      // scripts for development
      "scripts": {
        "dev": "vite", // local server
        "build": "tsc",
      },
    }`;

    expect(findScriptEntries(text).map((entry) => entry.name)).toEqual(['dev', 'build']);
  });

  it('ignores non-string script values', () => {
    const entries = findScriptEntries(
      '{"scripts":{"valid":"echo ok","invalid":42,"missing":null}}',
    );

    expect(entries.map((entry) => entry.name)).toEqual(['valid']);
  });

  it('returns the last entry when a script name is duplicated', () => {
    const entries = findScriptEntries('{"scripts":{"dev":"vite","dev":"vite --host"}}');

    expect(entries).toHaveLength(1);
    expect(entries[0]?.command).toBe('vite --host');
  });

  it('returns nothing for invalid or missing scripts', () => {
    expect(findScriptEntries('{ nope')).toEqual([]);
    expect(findScriptEntries('{"name":"demo"}')).toEqual([]);
    expect(findScriptEntries('{"scripts":[]}')).toEqual([]);
  });
});
