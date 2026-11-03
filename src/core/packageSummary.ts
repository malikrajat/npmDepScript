import type { DependencyInfo, DependencyKind, PackageSummary, ScriptInfo } from '../shared/types';

const DEPENDENCY_KINDS: readonly DependencyKind[] = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

export interface ParsePackageSummaryOptions {
  pathLabel: string;
  fallbackName: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readScripts(value: unknown): ScriptInfo[] {
  if (!isRecord(value)) {
    return [];
  }

  const scripts: ScriptInfo[] = [];
  for (const [name, command] of Object.entries(value)) {
    if (typeof command === 'string') {
      scripts.push({ name, command });
    }
  }

  return scripts;
}

function readDependencyGroup(value: unknown, kind: DependencyKind): DependencyInfo[] {
  if (!isRecord(value)) {
    return [];
  }

  const dependencies: DependencyInfo[] = [];
  for (const [name, version] of Object.entries(value)) {
    if (typeof version === 'string') {
      dependencies.push({ name, version, kind });
    }
  }

  return dependencies;
}

function readText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parsePackageSummary(
  text: string,
  options: ParsePackageSummaryOptions,
): PackageSummary {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read package.json: ${detail}`);
  }

  if (!isRecord(parsed)) {
    throw new Error('package.json must contain a JSON object.');
  }

  const scripts = readScripts(parsed.scripts);
  const dependencies = DEPENDENCY_KINDS.flatMap((kind) =>
    readDependencyGroup(parsed[kind], kind),
  ).sort((left, right) => {
    const byName = left.name.localeCompare(right.name);
    return byName !== 0 ? byName : left.kind.localeCompare(right.kind);
  });

  const countOf = (kind: DependencyKind): number =>
    dependencies.filter((dependency) => dependency.kind === kind).length;

  return {
    pathLabel: options.pathLabel,
    name: readText(parsed.name) ?? options.fallbackName,
    version: readText(parsed.version),
    description: readText(parsed.description),
    packageManager: readText(parsed.packageManager),
    scripts,
    dependencies,
    counts: {
      scripts: scripts.length,
      dependencies: countOf('dependencies'),
      devDependencies: countOf('devDependencies'),
      peerDependencies: countOf('peerDependencies'),
      optionalDependencies: countOf('optionalDependencies'),
      totalDependencies: dependencies.length,
    },
  };
}
