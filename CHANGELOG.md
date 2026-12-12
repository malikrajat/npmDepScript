# Changelog

All notable changes to npmDepScript are documented in this file.

## [Unreleased]

## [2.0.0] - 2026-12-12

### Added

- A **Package** picker in the sidebar and dashboard header for workspaces with multiple
  `package.json` files. The selection is shared across both surfaces and remembered per
  workspace.
- The **npmDepScript: Select package.json** command for choosing a package from the Command
  Palette.
- Package discovery across nested folders and multi-root workspaces, excluding
  `node_modules`.

### Changed

- Opening a `package.json` editor selects that package automatically.

## [1.1.0] - 2026-11-03

### Added

- Diagnostics logging for extension events, warnings, errors, and unexpected failures.
- **Diagnostics** buttons in the sidebar, dashboard, and error screens, plus the
  **npmDepScript: Download Diagnostics** command.
- A diagnostics file you can download to the Downloads folder and share with support.
- **Email Support** actions that open a pre-filled email to `support@rajatmalik.dev`.
- The **npmDepScript: Show Diagnostics Log** command for viewing logs inside VS Code.
- Webview error capture, so UI failures are included in the diagnostics log.

### Changed

- Warnings and errors now include **Download diagnostics** and **Email support** actions.
- Diagnostics redact home and workspace paths, tokens, credentials, and other secret-like
  fields before writing the log file.

## [1.0.1] - 2026-11-03

### Fixed

- Replaced the retired shields.io Marketplace version and installs badges in the README with
  a working static Marketplace badge.

## [1.0.0] - 2026-11-03

First stable Marketplace release.

### Added

- Run npm scripts from the sidebar, the dashboard, or the **play** CodeLens above each
  script in `package.json`.
- One terminal per script, with Ctrl+C restart, command-change replacement, and a **stop**
  CodeLens while a script is running.
- Running, Done, Failed, Stopped, and Started status feedback, plus a failure popup with a
  **Show terminal** action.
- Automatic package manager detection for npm, pnpm, Yarn, and Bun, with a manual override.
- Live package summary with script and dependency counts.
- Dependencies view with Current, Next, and Latest versions, plus deprecation and
  vulnerability badges.
- Deprecated view grouped by Production and Development.
- Vulnerabilities view grouped by severity, with advisory links and fix information.
- Health caching, manual refresh, and automatic invalidation when `package.json` or a
  lockfile changes.
- Workspace Trust and unsaved-file protection for script execution.
- Theme-aware sidebar and dashboard webviews with CSP-protected assets.

### Changed

- Editor script actions are CodeLens-only for single-click behavior. The old inline
  inlay-hint control was removed.
- The Marketplace listing now includes repository, homepage, and issue tracker links.

### Fixed

- The editor stop control remains available when shell integration is unavailable, so a
  script started without exit-code tracking can still be stopped.

## [0.2.0] - 2026-11-03

### Added

- CodeLens **▶** actions above `package.json` scripts, with **■** stop while running.
- Deprecated tab grouped by Production and Development, using installed versions.
- Vulnerabilities tab grouped by severity, using package manager audit output.
- Current, Next, and Latest version columns/cards on the Dependencies page.
- Deprecated and vulnerability badges on the Dependencies page.
- Advisory and npm package links.
- Health caching, manual refresh, and lockfile/package.json invalidation.
- npm, pnpm, Yarn Classic, Yarn Berry, and Bun audit support.

### Changed

- Editor script actions are CodeLens-only for single-click behavior. The old inline
  inlay-hint control was removed.

## [0.1.0] - 2026-11-03

### Added

- Run npm scripts from the sidebar, dashboard, and `package.json` editor.
- Inline **▶ Run** actions with a CodeLens fallback when inlay hints are disabled.
- One terminal per script with Ctrl+C restart and command-change replacement.
- Run/Restart button state and Running/Done/Failed/Stopped/Started indicators.
- Failure popup with a **Show terminal** action.
- Automatic package manager detection with a manual override.
- Workspace-root and package-folder working directory options.
- Optional confirmation before running a script.
- Unsaved-file protection and Workspace Trust enforcement.

## [0.0.1] - 2026-11-03

### Added

- Initial VS Code extension skeleton.
- Activity bar webview with Scripts and Dependencies tabs.
- Dashboard webview in an editor tab.
- Read-only `package.json` summary with automatic refresh.
- Shared vanilla TypeScript UI with theme-aware CSS.
- Vite+ build, lint, format, and type-check setup.
- Vitest unit and jsdom component tests.
- `.vsix` packaging script and Marketplace-ready metadata.
