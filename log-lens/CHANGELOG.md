# Changelog

All notable changes to Log Lens are documented here. This project follows
[Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-11-07

### Changed

- Bumped the extension and VSIX package to 1.1.0.
- The panel version badge now reads the version reported by the running extension instead of
  a hard-coded value.
- Regenerated documentation screenshots for 1.1.0.

### Fixed

- Made secret redaction fully idempotent across repeated persistence, report, email,
  diagnostics, clipboard, and screenshot passes.
- Clamped numeric settings to their supported ranges.

### Added

- Full extension-activation integration coverage for command registration, status bar
  updates, panel snapshots, and workspace-trust gating.

## [1.0.0] - 2026-11-07

### Added

- Error-first capture for terminal failures, task failures, uncaught extension-host
  exceptions, unhandled promise rejections, internal Log Lens failures, and public-API
  entries.
- Configurable capture level: `off`, `error`, `warn`, `info`, `debug`, or `trace`.
- Persistent, atomic local log storage with configurable maximum entry count and retention
  window. Corrupt stores are quarantined automatically.
- **Show Logs** webview panel with free-text search, level filters, source filters, time
  ranges, expandable metadata/details/stacks, per-entry copy, copy visible, refresh, clear,
  email, export, and screenshot actions.
- Status bar error count that opens the panel when clicked.
- Editor title buttons for **Email Logs** and **Show Logs**.
- Commands: Show Logs, Email Logs, Export Logs, Clear Logs, Capture Logs Screenshot,
  Generate Diagnostics Bundle, Open Log Settings, Refresh Logs, and Copy Logs to Clipboard.
- `mailto:` email handoff with a configurable support address, pre-filled report, and
  copy-report fallback. No server-side email.
- Complete `.log` export through `showSaveDialog`.
- Local high-resolution PNG screenshot rendering of the current filtered log view.
- Redacted diagnostics ZIP with `diagnostics.json`, `logs.log`, and `README.txt`.
- Comprehensive secret redaction before persistence and all outputs.
- Workspace-trust gating for mutating actions; no workspace or shell command execution.
- Public API for registering sources, adding entries, capturing errors, using a bound
  logger, filtering, statistics, change events, panel opening, email, and export.
- Unit and integration test suites, strict TypeScript checking, type-aware ESLint,
  Prettier, esbuild builds, and VSIX packaging.
- Documentation screenshots for installation, the log panel, email, export, screenshot
  capture, and quick actions.
- README and public API documentation.
