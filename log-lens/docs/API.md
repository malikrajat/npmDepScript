# Log Lens API

Log Lens exports a typed API so other extensions can register a log source and add entries.
The runtime API is returned from `activate()`.

```ts
import * as vscode from 'vscode';
import type { LogLensApi } from 'log-lens';

const extension = vscode.extensions.getExtension<LogLensApi>('RajatMalik.log-lens');
if (extension !== undefined) {
  const api: LogLensApi = await extension.activate();
}
```

The package ships [`api.d.ts`](../api.d.ts) with the public types. If you do not consume
Log Lens as a package, copy the interface from that file into your extension's type
declarations.

## Register a source

A source gives entries a stable ID and a friendly label in the panel's source filter.

```ts
const source = api.registerLogSource({
  id: 'my-extension',
  label: 'My Extension',
  description: 'Background jobs and sync failures.',
  extensionId: 'publisher.my-extension',
});

// Later, when your extension is deactivated:
source.dispose();
```

Source IDs should be short, stable, and unique. Log Lens sanitizes them before storing.

## Add entries

```ts
api.addEntry({
  level: 'error',
  source: 'my-extension',
  message: 'Background sync failed',
  details: 'Retry budget exhausted after 3 attempts.',
  code: 'SYNC_RETRY_EXHAUSTED',
  tags: ['sync', 'failure'],
});
```

`addEntry` returns the stored entry, or `undefined` when the configured capture level
excludes it. Entries are redacted before they are persisted.

### Capture a thrown value

```ts
try {
  await synchronize();
} catch (error) {
  api.captureError(error, {
    source: 'my-extension',
    tags: ['sync'],
  });
}
```

Log Lens serializes `Error`, error-like objects, strings, `AggregateError`, causes, circular
values, and non-error thrown values into message/details/stack fields.

### Bound logger

```ts
const logger = api.createLogger('my-extension', 'publisher.my-extension');

logger.trace('sync cycle started');
logger.info('sync cycle completed');
logger.warn('sync took longer than expected');
logger.error('sync failed', error, 'Retry budget exhausted');
```

`trace`, `debug`, and `info` are filtered out at the default `error` capture level.

## Read logs

```ts
const errors = api.getEntries({
  levels: ['error', 'fatal'],
  since: Date.now() - 60 * 60 * 1000,
  search: 'sync',
});

const stats = api.getStats();
console.log(stats.errors, stats.warnings, stats.total);

const sources = api.getSources();
```

`getEntries` accepts any combination of free-text search, levels, sources, `since`, and
`until`. Results are newest first.

## Observe changes

```ts
const subscription = api.onDidChangeLogs((event) => {
  console.log(event.type, event.stats.total, event.entries.length);
});

subscription.dispose();
```

Event types are `added`, `cleared`, `pruned`, `reloaded`, and `source`.

## Open and report

```ts
await api.showLogs();
await api.emailLogs({ levels: ['error'] });
const path = await api.exportLogs();
```

`emailLogs` uses the `mailto:` handoff and resolves to whether the operating system opened
the mail client. `exportLogs` resolves to the saved path, or `undefined` if the user cancels
or the workspace is untrusted.

## Capture level and trust

- API entries respect `logLens.captureLevel`.
- Redaction is always applied before persistence and again before output.
- `emailLogs` and `exportLogs` require a trusted workspace.
- `showLogs`, read methods, and `onDidChangeLogs` are read-only and available in untrusted
  workspaces.

## Lifecycle

Log Lens activates on `onStartupFinished` and whenever another extension calls `activate()`.
It flushes pending log writes during deactivation. Registering a source is optional: entries
from an unregistered source still appear, labelled with the source ID.
