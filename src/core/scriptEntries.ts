import { findNodeAtLocation, parseTree } from 'jsonc-parser/lib/esm/main.js';

export interface ScriptEntry {
  name: string;
  command: string;
  line: number;
  column: number;
  offset: number;
  length: number;
}

function offsetToPosition(text: string, offset: number): { line: number; column: number } {
  let line = 0;
  let lineStart = 0;

  for (let index = 0; index < offset && index < text.length; index += 1) {
    if (text[index] === '\n') {
      line += 1;
      lineStart = index + 1;
    }
  }

  return { line, column: offset - lineStart };
}

export function findScriptEntries(text: string): ScriptEntry[] {
  const root = parseTree(text);

  if (!root) {
    return [];
  }

  const scriptsNode = findNodeAtLocation(root, ['scripts']);

  if (!scriptsNode || scriptsNode.type !== 'object' || !scriptsNode.children) {
    return [];
  }

  const entries = new Map<string, ScriptEntry>();

  for (const property of scriptsNode.children) {
    if (property.type !== 'property' || !property.children || property.children.length < 2) {
      continue;
    }

    const [keyNode, valueNode] = property.children;

    if (
      !keyNode ||
      !valueNode ||
      keyNode.type !== 'string' ||
      typeof keyNode.value !== 'string' ||
      valueNode.type !== 'string' ||
      typeof valueNode.value !== 'string'
    ) {
      continue;
    }

    const position = offsetToPosition(text, property.offset);

    entries.set(keyNode.value, {
      name: keyNode.value,
      command: valueNode.value,
      line: position.line,
      column: position.column,
      offset: property.offset,
      length: property.length,
    });
  }

  return [...entries.values()].sort((left, right) => left.offset - right.offset);
}
