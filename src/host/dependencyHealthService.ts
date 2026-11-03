import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ResolvedRunContext } from '../core/scriptRunner';
import {
  buildHealthCounts,
  computeDependencyHealthInfo,
  normalizePackument,
  type Packument,
} from '../core/dependencyHealth';
import { parseAuditOutput } from '../core/audit';
import { createEmptyHealth } from '../shared/health';
import type { DependencyHealth, PackageSummary, VulnerabilityInfo } from '../shared/types';

interface CommandResult {
  stdout: string;
  stderr: string;
  code: number;
  errorMessage: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

export function encodePackageName(name: string): string {
  return name.startsWith('@') ? `@${encodeURIComponent(name.slice(1))}` : encodeURIComponent(name);
}

function runCommand(command: string, args: string[], cwd: string): Promise<CommandResult> {
  const windows = process.platform === 'win32';
  const executable = windows ? (process.env.ComSpec ?? 'cmd.exe') : command;
  const commandArgs = windows ? ['/d', '/s', '/c', `${command} ${args.join(' ')}`] : args;

  return new Promise((resolve) => {
    execFile(
      executable,
      commandArgs,
      {
        cwd,
        windowsHide: true,
        maxBuffer: 20 * 1024 * 1024,
        timeout: 120_000,
      },
      (error, stdout, stderr) => {
        const code = error && typeof error.code === 'number' ? error.code : error ? 1 : 0;

        resolve({
          stdout: stdout ?? '',
          stderr: stderr ?? '',
          code,
          errorMessage: error instanceof Error ? error.message : null,
        });
      },
    );
  });
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index]!);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);

  return results;
}

export interface DependencyHealthAdapters {
  getPackument(name: string): Promise<Packument | null>;
  readInstalledVersion(name: string, directories: readonly string[]): Promise<string | null>;
  runAudit(context: ResolvedRunContext): Promise<VulnerabilityInfo[]>;
}

export class DependencyHealthService {
  private readonly cache = new Map<string, DependencyHealth>();
  private readonly inFlight = new Map<string, Promise<DependencyHealth>>();
  private readonly packuments = new Map<string, Packument | null>();
  private generation = 0;

  constructor(private readonly adapters: Partial<DependencyHealthAdapters> = {}) {}

  getCached(packageUri: string | undefined): DependencyHealth | undefined {
    return packageUri ? this.cache.get(packageUri) : undefined;
  }

  invalidate(): void {
    this.generation += 1;
    this.cache.clear();
    this.inFlight.clear();
    this.packuments.clear();
  }

  async getHealth(
    summary: PackageSummary,
    context: ResolvedRunContext,
    force = false,
  ): Promise<DependencyHealth> {
    if (force) {
      this.invalidate();
    }

    const cached = this.cache.get(context.packageUri);

    if (cached && !force) {
      return cached;
    }

    const requestKey = `${String(this.generation)}::${context.packageUri}`;
    const existing = this.inFlight.get(requestKey);

    if (existing && !force) {
      return existing;
    }

    const promise = this.compute(summary, context)
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        return {
          ...createEmptyHealth('error'),
          error: message,
          lastUpdated: Date.now(),
        };
      })
      .then((health) => {
        if (requestKey.startsWith(`${String(this.generation)}::`)) {
          this.cache.set(context.packageUri, health);
        }
        return health;
      })
      .finally(() => {
        if (this.inFlight.get(requestKey) === promise) {
          this.inFlight.delete(requestKey);
        }
      });

    this.inFlight.set(requestKey, promise);
    return promise;
  }

  private async compute(
    summary: PackageSummary,
    context: ResolvedRunContext,
  ): Promise<DependencyHealth> {
    const packagePath = context.packagePath;
    const directories = unique(
      [packagePath, context.cwdPath, context.workspaceRootPath ?? ''].filter(Boolean),
    );
    const installedVersions = new Map<string, string | null>();
    const dependencyNames = unique(summary.dependencies.map((dependency) => dependency.name));

    await mapWithConcurrency(dependencyNames, 6, async (name) => {
      installedVersions.set(name, await this.readVersion(name, directories));
    });

    const packuments = new Map<string, Packument | null>();
    await mapWithConcurrency(dependencyNames, 6, async (name) => {
      packuments.set(name, await this.getPackument(name));
    });

    const dependencies = summary.dependencies.map((dependency) =>
      computeDependencyHealthInfo(
        dependency,
        installedVersions.get(dependency.name) ?? null,
        packuments.get(dependency.name) ?? null,
      ),
    );

    let vulnerabilities: VulnerabilityInfo[] = [];
    let auditError: string | null = null;

    if (summary.dependencies.length > 0) {
      try {
        vulnerabilities = this.adapters.runAudit
          ? await this.adapters.runAudit(context)
          : await this.runAudit(context);
        vulnerabilities = await this.enrichVulnerabilities(vulnerabilities, summary, directories);
      } catch (error) {
        auditError = error instanceof Error ? error.message : String(error);
      }
    }

    return {
      status: 'ready',
      dependencies,
      vulnerabilities,
      counts: buildHealthCounts(dependencies, vulnerabilities),
      error: null,
      auditError,
      lastUpdated: Date.now(),
    };
  }

  private async getPackument(name: string): Promise<Packument | null> {
    if (this.packuments.has(name)) {
      return this.packuments.get(name) ?? null;
    }

    try {
      const packument = this.adapters.getPackument
        ? await this.adapters.getPackument(name)
        : await this.fetchPackument(name);
      this.packuments.set(name, packument);
      return packument;
    } catch {
      this.packuments.set(name, null);
      return null;
    }
  }

  private async fetchPackument(name: string): Promise<Packument | null> {
    const response = await fetch(`https://registry.npmjs.org/${encodePackageName(name)}`, {
      headers: {
        accept: 'application/vnd.npm.install-v1+json',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return null;
    }

    return normalizePackument(await response.json());
  }

  private readVersion(name: string, directories: readonly string[]): Promise<string | null> {
    return this.adapters.readInstalledVersion
      ? this.adapters.readInstalledVersion(name, directories)
      : this.readInstalledVersion(name, directories);
  }

  private async readInstalledVersion(
    name: string,
    directories: readonly string[],
  ): Promise<string | null> {
    for (const directory of directories) {
      try {
        const packageJsonPath = join(directory, 'node_modules', ...name.split('/'), 'package.json');
        const raw = JSON.parse(await readFile(packageJsonPath, 'utf8')) as unknown;

        if (isRecord(raw) && typeof raw.version === 'string') {
          return raw.version;
        }
      } catch {
        // Try the next node_modules root.
      }
    }

    return null;
  }

  private async runAudit(context: ResolvedRunContext): Promise<VulnerabilityInfo[]> {
    const cwd = context.workspaceRootPath ?? context.cwdPath;
    let command: string;
    let args: string[];

    switch (context.runner) {
      case 'npm':
        command = 'npm';
        args = ['audit', '--json'];
        break;
      case 'pnpm':
        command = 'pnpm';
        args = ['audit', '--json'];
        break;
      case 'bun':
        command = 'bun';
        args = ['audit', '--json'];
        break;
      case 'yarn': {
        const yarnMajor = await this.getYarnMajor(cwd);
        command = 'yarn';
        args = yarnMajor >= 2 ? ['npm', 'audit', '--json'] : ['audit', '--json'];
        break;
      }
    }

    const result = await runCommand(command, args, cwd);

    if (!result.stdout.trim()) {
      const detail =
        result.stderr.trim() ||
        result.errorMessage ||
        `${command} ${args.join(' ')} produced no audit output.`;
      throw new Error(detail);
    }

    const vulnerabilities = parseAuditOutput(result.stdout);

    if (result.code !== 0 && vulnerabilities.length === 0) {
      throw new Error(
        result.stderr.trim() ||
          result.errorMessage ||
          `${command} ${args.join(' ')} exited with code ${String(result.code)} without an audit report.`,
      );
    }

    return vulnerabilities;
  }

  private async getYarnMajor(cwd: string): Promise<number> {
    const result = await runCommand('yarn', ['--version'], cwd);

    if (result.code !== 0) {
      throw new Error(
        result.stderr.trim() ||
          result.errorMessage ||
          'Yarn is not installed or could not be started.',
      );
    }

    const major = Number.parseInt(result.stdout.trim().split('.')[0] ?? '', 10);

    return Number.isFinite(major) ? major : 1;
  }

  private async enrichVulnerabilities(
    vulnerabilities: VulnerabilityInfo[],
    summary: PackageSummary,
    directories: readonly string[],
  ): Promise<VulnerabilityInfo[]> {
    const names = unique(vulnerabilities.map((vulnerability) => vulnerability.packageName));
    const installedVersions = new Map<string, string | null>();

    await mapWithConcurrency(names, 6, async (name) => {
      installedVersions.set(name, await this.readVersion(name, directories));
    });

    const directKinds = new Map(
      summary.dependencies.map((dependency) => [dependency.name, dependency.kind]),
    );

    return vulnerabilities.map((vulnerability) => {
      const installedVersion =
        vulnerability.installedVersion ?? installedVersions.get(vulnerability.packageName) ?? null;
      let dev = vulnerability.dev;

      if (dev === null) {
        const owners =
          vulnerability.directOwners.length > 0
            ? vulnerability.directOwners
            : [vulnerability.packageName];
        const kinds = owners
          .map((owner) => directKinds.get(owner))
          .filter((kind): kind is NonNullable<typeof kind> => kind !== undefined);

        if (kinds.length > 0) {
          dev = kinds.every((kind) => kind === 'devDependencies');
        }
      }

      return {
        ...vulnerability,
        installedVersion,
        dev,
      };
    });
  }
}
