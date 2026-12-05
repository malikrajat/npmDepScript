# Log Lens

**Capture, review, screenshot, email, and export VS Code error logs — locally.**

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code%20Marketplace-Install-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.log-lens)
[![Release](https://img.shields.io/badge/release-1.1.0-2ea44f)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![VS Code 1.95+](https://img.shields.io/badge/VS%20Code-1.95%2B-007ACC?logo=visualstudiocode&logoColor=white)](https://code.visualstudio.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![No network](https://img.shields.io/badge/network-none%20except%20mailto-2ea44f)](#privacy-and-security)
[![Local only](https://img.shields.io/badge/data-local%20only-2ea44f)](#privacy-and-security)

![Log Lens panel showing searchable error logs, filters, and expanded stack details](docs/screenshots/log-panel.png)

Log Lens is a standalone VS Code extension that captures error and failure events, keeps
them across restarts, and gives you one place to search, copy, email, export, and screenshot
them. Other extensions can feed Log Lens through a typed public API.

Nothing is uploaded. The only external handoff is a `mailto:` URI that opens your default
mail client with a pre-filled report.

## Install

1. Open **Extensions** in VS Code (`Ctrl+Shift+X`).
2. Search for **Log Lens**.
3. Select **Install**.

![Installing Log Lens from the VS Code Extensions view](docs/screenshots/installation.png)

Or install a packaged VSIX from the command line:

```bash
code --install-extension ./log-lens-1.1.0.vsix
```

## Quick start

1. Use a normal workspace and run any task or terminal command that fails.
2. Click the **Log Lens** error count in the status bar, or run
   **Log Lens: Show Logs** from the Command Palette.
3. Search or filter the captured entries, then copy, email, export, screenshot, or clear.
4. Run **Log Lens: Open Log Settings** to change the capture level, retention, maximum size,
   support email, or screenshot limit.

![Command Palette quick actions, status bar count, and editor title buttons](docs/screenshots/quick-actions.png)

Every user-facing action is available from the Command Palette.

## Features

- **Error-first capture** — captures errors and failures by default. Terminal failures,
  task failures, uncaught extension-host exceptions, unhandled rejections, and entries from
  other extensions are supported. Raise the capture level to include warnings, info, debug,
  or trace events.
- **Persistent local storage** — logs survive restarts, with a configurable maximum entry
  count and retention window. Writes are atomic and debounced.
- **Searchable log panel** — free-text search across messages, details, stacks, tags, files,
  sources, and codes; level filters; source filters; and time ranges from 15 minutes to
  30 days.
- **Expandable entries** — inspect metadata, message, details, stack traces, code, workspace,
  file location, and tags. Copy a single entry or every visible entry.
- **Status bar count** — shows the current error count and opens the panel when clicked.
- **Editor title buttons** — **Email Logs** and **Show Logs** are available from the editor
  title.
- **Email handoff** — opens your default mail client with a pre-filled report addressed to a
  configurable support email. Log Lens never sends mail itself.
- **Complete export** — uses the native Save dialog and writes a full `.log` report with
  environment details, statistics, filters, entries, details, and stacks.
- **Local screenshot** — renders the current filtered log view to a PNG and saves it locally.
  Nothing is uploaded.
- **Diagnostics bundle** — writes a redacted ZIP containing `diagnostics.json`, `logs.log`,
  and a privacy readme.
- **Secret redaction** — common tokens, passwords, authorization headers, cookies, JWTs,
  private keys, URL credentials, and command-line secrets are redacted before persistence
  and again before email, export, diagnostics, clipboard, and screenshot output.
- **Reusable API** — other extensions can register a source, add entries, use a bound logger,
  and listen for changes.
- **Workspace trust aware** — read-only viewing and copying work in untrusted workspaces.
  Email, export, screenshot, diagnostics, and clear require trust. Log Lens never executes
  workspace commands or shell commands.
- **No network code** — no HTTP client, no telemetry, no uploads.

## Screenshots

### Log panel

Search, level filters, source filters, time range, expandable details, and the quick actions.

![Log Lens panel](docs/screenshots/log-panel.png)

### Email report

**Email Logs** opens your default mail client with a pre-filled report addressed to
`logLens.supportEmail`. The report is already redacted.

![Pre-filled Log Lens email report](docs/screenshots/email-report.png)

### Export logs

**Export Logs** opens `showSaveDialog` and writes the complete `.log` report you choose.

![Export Logs save dialog](docs/screenshots/export-logs.png)

### Capture screenshot

**Capture Logs Screenshot** renders the filtered panel as a local, high-resolution PNG. The
image includes the current filters, summary, entries, details, and stacks.

![Log Lens screenshot preview](docs/screenshots/screenshot-capture.png)

### Quick actions

The status bar, editor title, panel toolbar, and Command Palette all expose the same actions.

![Log Lens quick actions](docs/screenshots/quick-actions.png)

### Installation

![Installing Log Lens](docs/screenshots/installation.png)

> Documentation images are generated from the same webview bundle and UI components used by
> the extension, with realistic demo data.

## Commands

| Command                                 | What it does                                                   |
| --------------------------------------- | -------------------------------------------------------------- |
| `Log Lens: Show Logs`                   | Opens or reveals the searchable Log Lens panel.                |
| `Log Lens: Email Logs`                  | Opens a pre-filled report in your default mail client.         |
| `Log Lens: Export Logs`                 | Saves a complete `.log` report through the native Save dialog. |
| `Log Lens: Clear Logs`                  | Deletes all captured entries after a modal confirmation.       |
| `Log Lens: Capture Logs Screenshot`     | Renders the current filtered view to a local PNG.              |
| `Log Lens: Generate Diagnostics Bundle` | Saves a redacted ZIP with diagnostics, logs, and a readme.     |
| `Log Lens: Open Log Settings`           | Opens the Log Lens settings in VS Code.                        |
| `Log Lens: Refresh Logs`                | Reloads persisted logs from disk.                              |
| `Log Lens: Copy Logs to Clipboard`      | Copies all entries as a redacted text report.                  |

Panel-only actions include per-entry copy, copy visible entries, source filtering, level
filtering, time range filtering, and reset filters.

## Settings

| Setting                           | Default                  | Description                                                                      |
| --------------------------------- | ------------------------ | -------------------------------------------------------------------------------- |
| `logLens.captureLevel`            | `error`                  | `off`, `error`, `warn`, `info`, `debug`, or `trace`. Errors/failures by default. |
| `logLens.maxEntries`              | `2000`                   | Maximum stored entries. Oldest entries are removed first.                        |
| `logLens.retentionDays`           | `30`                     | Days to retain entries.                                                          |
| `logLens.supportEmail`            | `support@rajatmalik.dev` | Recipient for the pre-filled email report.                                       |
| `logLens.statusBarEnabled`        | `true`                   | Show the error count in the status bar.                                          |
| `logLens.captureTerminalFailures` | `true`                   | Capture terminal commands with a non-zero exit code.                             |
| `logLens.captureTaskFailures`     | `true`                   | Capture VS Code tasks with a non-zero exit code.                                 |
| `logLens.captureProcessErrors`    | `true`                   | Capture uncaught exceptions and unhandled promise rejections.                    |
| `logLens.emailMaxCharacters`      | `12000`                  | Maximum pre-filled email body length. Use Export for the complete report.        |
| `logLens.screenshotMaxEntries`    | `150`                    | Maximum entries rendered into one screenshot.                                    |

## Capture behavior

Log Lens records a normalized entry with timestamp, level, source, message, optional details,
optional stack, code, workspace, file location, and tags.

Default error/failure sources:

| Source                 | Captured when                                           |
| ---------------------- | ------------------------------------------------------- |
| `Terminal failures`    | A terminal command exits with a code other than `0`.    |
| `Task failures`        | A VS Code task exits with a code other than `0`.        |
| `Extension host`       | An uncaught exception or unhandled rejection occurs.    |
| `Log Lens`             | An internal command, panel, or action fails.            |
| Registered API sources | Another extension adds an entry through the public API. |

The configured `logLens.captureLevel` is applied at insertion time. For example, with the
default `error` level, a `warn` entry from the API is ignored, while `error` and `fatal`
entries are stored. Existing entries are not retroactively deleted when you lower the level.

## Persistence and retention

Logs are stored under the extension's global storage as `logs.json`. Entries are sorted
newest first. On startup and every hour, Log Lens prunes entries outside the retention window
and trims the list to `logLens.maxEntries`. Writes are debounced and atomic; a corrupt store
is moved aside as `logs.corrupt-<timestamp>.json` so the extension can start clean.

## Email

**Email Logs** builds a plain-text report and opens a `mailto:` URI with:

- The configured support email as the recipient.
- A subject such as `[Log Lens] 4 errors in checkout`.
- A body containing environment, statistics, filters, entries, details, and stacks.
- Redacted secrets and a note that no data was sent automatically.

If the mail client cannot be opened, Log Lens offers to copy the report or open settings.
Email bodies are capped at `logLens.emailMaxCharacters`; use **Export Logs** for an
uncapped, complete report.

## Export

**Export Logs** calls VS Code's `showSaveDialog` with a default filename such as
`log-lens-report-2026-11-07_10-31-42.log`. The complete report includes:

- Extension, VS Code, Node.js, OS, locale, workspace, and trust details.
- Statistics and the active filter description.
- Every matching entry with message, code, location, workspace, tags, details, and stack.
- A privacy note.

## Screenshot

**Capture Logs Screenshot** opens the panel if needed, asks the webview to render the current
filtered view with the Canvas API, validates the PNG, then uses `showSaveDialog` to save it.
The image is high-resolution (2×), includes the filter summary and stats, and is capped by
`logLens.screenshotMaxEntries` and a safe maximum height. No upload or network access occurs.

## Diagnostics bundle

**Generate Diagnostics Bundle** writes a ZIP containing:

| File               | Contents                                                               |
| ------------------ | ---------------------------------------------------------------------- |
| `diagnostics.json` | Extension/environment metadata, settings, stats, sources, and entries. |
| `logs.log`         | The complete human-readable report.                                    |
| `README.txt`       | Bundle contents and privacy guidance.                                  |

The archive is written locally. Review it before sharing.

## Public API

Other extensions can activate Log Lens and use its exported API:

```ts
import * as vscode from 'vscode';
import type { LogLensApi } from 'log-lens';

const extension = vscode.extensions.getExtension<LogLensApi>('RajatMalik.log-lens');
const api = await extension?.activate();
if (api !== undefined) {
  const source = api.registerLogSource({
    id: 'my-extension',
    label: 'My Extension',
    extensionId: 'publisher.my-extension',
  });

  api.addEntry({
    level: 'error',
    source: 'my-extension',
    message: 'Background sync failed',
    details: 'Retry budget exhausted',
    tags: ['sync', 'failure'],
  });

  const logger = api.createLogger('my-extension', 'publisher.my-extension');
  logger.warn('Sync took longer than expected');

  extension?.subscriptions.push(source);
}
```

See [docs/API.md](docs/API.md) for the full surface, including `captureError`, filtering,
statistics, change events, `showLogs`, `emailLogs`, and `exportLogs`.

Entries added through the API still respect the configured capture level and are redacted
before storage.

## Privacy and security

- **No network code.** The extension contains no HTTP client, telemetry, update check, or
  upload path. A unit test scans the source for network and shell imports.
- **Redaction before persistence.** Secrets are removed before the JSON store is written.
  Reports, email bodies, diagnostics, clipboard text, and screenshots are redacted again.
- **No HTML injection.** Webview content uses DOM APIs and `textContent`; user data is never
  inserted as HTML.
- **CSP-protected webview.** Scripts require a per-load nonce. `connect-src` is `none`.
- **Local files only.** Export, screenshots, and diagnostics are written to the location you
  choose.
- **Mailto handoff only.** Email is never sent by Log Lens or any server it controls.
- **Workspace trust.** Read-only viewing/copying works in untrusted workspaces. Mutating
  actions require trust. Log Lens never executes workspace commands or shell commands.

Redaction covers common secret patterns including AWS keys, GitHub/GitLab/npm/PyPI tokens,
Slack and Stripe keys, JWTs, bearer/basic credentials, authorization and cookie headers,
private key blocks, URL credentials, JSON `password`/`token`/`apiKey`-style properties,
`key=value` pairs, and CLI flags such as `--password`.

## Workspace trust

The extension declares **limited** untrusted-workspace support:

- **Allowed:** Show Logs, search/filter, copy entries, copy all logs, refresh, open settings.
- **Blocked:** Email, export, screenshot, diagnostics bundle, and clear.

Blocked actions show a warning with a **Manage Workspace Trust** action. The extension does
not run terminal, task, or process commands from the workspace.

## Requirements

- VS Code 1.95 or newer.
- A trusted workspace for email/export/screenshot/diagnostics/clear actions.
- No external services, accounts, or API keys.

## Development

### Setup

```bash
npm install
npm run build
```

Open this folder in VS Code and press **F5**. The Extension Development Host starts with
Log Lens installed. The launch configuration builds the development bundles first.

### Scripts

| Script                     | What it does                                                   |
| -------------------------- | -------------------------------------------------------------- |
| `npm run build`            | Production build of the extension and webview with esbuild.    |
| `npm run build:dev`        | Development build with inline source maps.                     |
| `npm run watch`            | Rebuild both bundles on change.                                |
| `npm run typecheck`        | Strict TypeScript type checking (`tsc --noEmit`).              |
| `npm run lint`             | ESLint with type-aware TypeScript rules.                       |
| `npm run lint:fix`         | Apply safe lint fixes.                                         |
| `npm run format`           | Format with Prettier.                                          |
| `npm run format:check`     | Check formatting without writing.                              |
| `npm test`                 | Unit tests, then integration tests.                            |
| `npm run test:unit`        | Vitest unit suite.                                             |
| `npm run test:integration` | Vitest integration suite (services, filesystem, webview, API). |
| `npm run test:watch`       | Unit tests in watch mode.                                      |
| `npm run coverage`         | Unit coverage report.                                          |
| `npm run check`            | Typecheck, lint, and all tests.                                |
| `npm run docs:screenshots` | Regenerate documentation images with local Chrome or Edge.     |
| `npm run vsix`             | Build and package `log-lens-1.1.0.vsix`.                       |

### Package a VSIX

```bash
npm run vsix
code --install-extension ./log-lens-1.1.0.vsix
```

`vscode:prepublish` runs the production build automatically when packaging.

## Architecture

```text
src/
  extension.ts              Activation and deactivation entry point
  api.ts                    Public API and typed logger
  core/                     Pure, testable domain code
    types.ts                Shared data contracts
    levels.ts               Capture thresholds and level ordering
    redaction.ts            Secret patterns and text sanitation
    errors.ts               Unknown thrown value serialization
    filters.ts              Search, level, source, and time filtering
    report.ts               .log and email report builders
    mailto.ts               Standards-compliant mailto: URI builder
    stats.ts                Counts and last-error summaries
    zip.ts                  Dependency-free ZIP writer
    emitter.ts              Tiny event emitter
  services/                 Pure orchestration services
    store.ts                Capture, retention, persistence coordination
    fileLogStorage.ts       Atomic JSON storage and quarantine
    emailService.ts         Mailto handoff and fallback copy
    exportService.ts        Save dialog and .log report
    screenshotService.ts    PNG validation and local save
    diagnosticsService.ts   Redacted ZIP bundle
    clearService.ts         Confirmed clear
    copyService.ts          Redacted clipboard output
  host/                     VS Code integration and adapters
    extensionHost.ts        Wiring, configuration, and lifecycle
    adapters.ts             VS Code ports: dialogs, files, mailto, trust
    capture.ts              Terminal/task/process capture listeners
    commands.ts             Command Palette wiring
    logPanel.ts             Webview panel, messaging, screenshot bridge
    statusBar.ts            Error count status bar item
    settings.ts             Typed, clamped settings
  shared/
    protocol.ts             Typed and validated webview messages
  webview/                  Browser-side UI (no Node APIs)
    app.ts                  Panel state, filters, rendering, actions
    screenshot.ts           Canvas PNG renderer
    dom.ts / icons.ts       Safe DOM and inline SVG helpers
    styles.css              Theme-aware panel design
```

The extension host never imports webview code, and the webview never imports Node APIs. The
pure core and services are tested without VS Code, while the host adapters isolate all
`vscode` calls.

## Testing

- **Unit tests** cover capture levels, redaction, error serialization, filters, reports,
  mailto encoding, ZIP output, protocol validation, the public API, and a no-network source
  scan.
- **Integration tests** exercise the real file-backed log store across restarts, retention
  and corruption handling, all local actions, workspace-trust behavior, and the webview with
  jsdom.

## Limitations

- VS Code does not expose a global `window.onerror`; Log Lens captures uncaught exceptions,
  unhandled rejections, terminal failures, task failures, and public-API entries.
- Terminal failure capture depends on shell integration. Exit codes are unavailable when the
  shell does not report them.
- `mailto:` body length is limited by the operating system and mail client. Export Logs is
  the complete, uncapped path.
- Screenshots render the log view rather than the surrounding VS Code chrome.
- Logs are stored in extension global storage, not synchronised between machines.

## License

MIT. See [LICENSE](LICENSE).
