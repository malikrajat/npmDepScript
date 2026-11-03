import type { DependencyKind } from './types';

export const DEPENDENCY_KIND_LABELS: Record<DependencyKind, string> = {
  dependencies: 'prod',
  devDependencies: 'dev',
  peerDependencies: 'peer',
  optionalDependencies: 'optional',
};

export function isDevelopmentKind(kind: DependencyKind): boolean {
  return kind === 'devDependencies';
}
