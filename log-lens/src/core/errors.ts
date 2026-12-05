export interface SerializedError {
  readonly message: string;
  readonly name?: string;
  readonly stack?: string;
  readonly code?: string;
  readonly details?: string;
}

const MAX_DETAILS_LENGTH = 20000;

function readStringProperty(value: unknown, key: string): string | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const candidate = (value as Record<string, unknown>)[key];
  if (typeof candidate === 'string' && candidate.length > 0) {
    return candidate;
  }
  if (typeof candidate === 'number' && Number.isFinite(candidate)) {
    return String(candidate);
  }
  return undefined;
}

function safeStringify(value: unknown): string | undefined {
  const seen = new WeakSet<object>();
  try {
    return JSON.stringify(
      value,
      (_key, candidate: unknown) => {
        if (typeof candidate === 'bigint') {
          return candidate.toString();
        }
        if (typeof candidate === 'function') {
          return `[Function ${candidate.name || 'anonymous'}]`;
        }
        if (typeof candidate === 'object' && candidate !== null) {
          if (seen.has(candidate)) {
            return '[Circular]';
          }
          seen.add(candidate);
        }
        return candidate;
      },
      2,
    );
  } catch {
    return undefined;
  }
}

function describeExtraProperties(error: Error): string | undefined {
  const excluded = new Set(['name', 'message', 'stack', 'cause', 'errors']);
  const entries: string[] = [];
  for (const key of Object.keys(error)) {
    if (excluded.has(key)) {
      continue;
    }
    const value = (error as unknown as Record<string, unknown>)[key];
    if (value === undefined) {
      continue;
    }
    const rendered =
      typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : safeStringify(value);
    if (rendered !== undefined) {
      entries.push(`${key}: ${rendered}`);
    }
  }
  return entries.length > 0 ? entries.join('\n') : undefined;
}

function truncateDetails(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return value.length <= MAX_DETAILS_LENGTH
    ? value
    : `${value.slice(0, MAX_DETAILS_LENGTH)}\n... [truncated]`;
}

/**
 * Convert any thrown value into message/stack/details fields without relying on
 * `instanceof Error` alone (errors frequently cross realms).
 */
export function serializeError(error: unknown, depth = 0): SerializedError {
  if (depth > 3) {
    return { message: '[deeply nested error]' };
  }

  if (typeof error === 'string') {
    return { message: error };
  }

  if (error === undefined) {
    return { message: 'Unknown error' };
  }

  if (error === null) {
    return { message: 'null was thrown' };
  }

  if (typeof error !== 'object') {
    if (typeof error === 'symbol' || typeof error === 'bigint') {
      return { message: `Non-error value thrown: ${error.toString()}` };
    }
    if (typeof error === 'function') {
      return { message: `Non-error value thrown: [Function ${error.name || 'anonymous'}]` };
    }
    return { message: `Non-error value thrown: ${JSON.stringify(error)}` };
  }

  const message = readStringProperty(error, 'message');
  const stack = readStringProperty(error, 'stack');
  const name = readStringProperty(error, 'name');
  const code = readStringProperty(error, 'code');
  const detailParts: string[] = [];

  if (error instanceof Error) {
    const extras = describeExtraProperties(error);
    if (extras !== undefined) {
      detailParts.push(extras);
    }
    if (error.cause !== undefined) {
      const cause = serializeError(error.cause, depth + 1);
      detailParts.push(`Caused by: ${cause.name ? `${cause.name}: ` : ''}${cause.message}`);
      if (cause.stack !== undefined) {
        detailParts.push(cause.stack);
      }
    }
    if (error instanceof AggregateError && error.errors.length > 0) {
      detailParts.push(
        `Aggregate errors:\n${error.errors
          .map((nested, index) => {
            const serialized = serializeError(nested, depth + 1);
            return `  ${index + 1}. ${serialized.name ? `${serialized.name}: ` : ''}${serialized.message}`;
          })
          .join('\n')}`,
      );
    }
  } else {
    const serializedObject = safeStringify(error);
    if (serializedObject !== undefined) {
      detailParts.push(serializedObject);
    }
  }

  const details = truncateDetails(detailParts.filter((part) => part.length > 0).join('\n\n'));

  return {
    message:
      message ??
      (name !== undefined
        ? `${name} was thrown without a message`
        : 'Non-error object thrown without a message'),
    ...(name !== undefined ? { name } : {}),
    ...(stack !== undefined ? { stack } : {}),
    ...(code !== undefined ? { code } : {}),
    ...(details !== undefined ? { details } : {}),
  };
}

export function errorSummary(error: unknown): string {
  return serializeError(error).message;
}
