# npmDepScript

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script"><img src="https://img.shields.io/badge/VS%20Code%20Marketplace-Install-007ACC?logo=visualstudiocode&logoColor=white" alt="Install from the VS Code Marketplace"></a>
  <img src="https://img.shields.io/badge/release-2.0.0-2ea44f" alt="Release 2.0.0">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license">
  <img src="https://img.shields.io/badge/VS%20Code-1.95%2B-007ACC?logo=visualstudiocode&logoColor=white" alt="VS Code 1.95 or newer">
  <img src="https://img.shields.io/badge/Stability-production--ready-success" alt="Production ready">
  <img src="https://img.shields.io/badge/workspace-trust%20required-success" alt="Workspace trust required">
  <img src="https://img.shields.io/badge/webviews-CSP%20protected-success" alt="CSP-protected webviews">
  <img src="https://img.shields.io/badge/rendering-safe%20text%20only-success" alt="Safe text-only rendering">
  <img src="https://img.shields.io/badge/themes-light%20%26%20dark-blue" alt="Theme aware">
  <img src="https://img.shields.io/badge/package%20managers-npm%20%7C%20pnpm%20%7C%20yarn%20%7C%20bun-blue" alt="Supported package managers">
  <img src="https://img.shields.io/badge/audit-npm%20%7C%20pnpm%20%7C%20yarn%20%7C%20bun-2ea44f" alt="Dependency audit support">
  <img src="https://img.shields.io/badge/statuses-Running%20%7C%20Done%20%7C%20Failed%20%7C%20Stopped%20%7C%20Started-blue" alt="Run statuses">
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey" alt="Cross-platform">
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7">
  <img src="https://img.shields.io/badge/Vite%2B-1.4-646CFF?logo=vite&logoColor=white" alt="Vite+ 1.4">
  <img src="https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white" alt="Vitest 5">
  <img src="https://img.shields.io/badge/Node.js-22.18%20%7C%2024.11%20%7C%2026-339933?logo=node.js&logoColor=white" alt="Node.js versions">
  <img src="https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white" alt="pnpm 11">
  <img src="https://img.shields.io/badge/lint-Oxlint-2ea44f" alt="Oxlint">
  <img src="https://img.shields.io/badge/format-Oxfmt-2ea44f" alt="Oxfmt">
  <img src="https://img.shields.io/badge/Tests-covered-success" alt="Tests covered">
  <img src="https://img.shields.io/badge/Maintained-yes-success" alt="Maintained">
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs welcome">
  <img src="https://img.shields.io/badge/CI-GitHub%20Actions-blue?logo=githubactions&logoColor=white" alt="CI on GitHub Actions">
</p>

<p align="center">
  <a href="https://github.com/malikrajat/npmDepScript/stargazers"><img src="https://img.shields.io/github/stars/malikrajat/npmDepScript?logo=github&label=stars" alt="GitHub stars"></a>
  <a href="https://github.com/malikrajat/npmDepScript/forks"><img src="https://img.shields.io/github/forks/malikrajat/npmDepScript?logo=github&label=forks" alt="GitHub forks"></a>
  <a href="https://github.com/malikrajat/npmDepScript/issues"><img src="https://img.shields.io/github/issues/malikrajat/npmDepScript?logo=github&label=issues" alt="Open issues"></a>
  <a href="https://github.com/malikrajat/npmDepScript/pulls"><img src="https://img.shields.io/github/issues-pr/malikrajat/npmDepScript?logo=github&label=pull%20requests" alt="Open pull requests"></a>
</p>

<div align="center">
  <h3>
    <a href="https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script">View on Marketplace</a>
    •
    <a href="https://github.com/malikrajat/npmDepScript">Source Code</a>
    •
    <a href="https://github.com/malikrajat/npmDepScript/issues">Report Issue</a>
    •
    <a href="#documentation-overview">Documentation</a>
  </h3>
</div>

<div align="center">
  <p>
    <strong>One-Click Scripts</strong> ·
    <strong>Dependency Health</strong> ·
    <strong>Deprecation &amp; Vulnerability Views</strong> ·
    <strong>Package-Manager Aware</strong> ·
    <strong>Private by Default</strong>
  </p>
</div>

## See It In Action

<div align="center">

  ![npmDepScript — run scripts and review dependency health in VS Code](media/marketplace-banner.png)

</div>

Run a `package.json` script with one click, stop it with another, and see which packages are
outdated, deprecated, or vulnerable — current, next, and latest versions included — without
leaving the editor.

## Table of Contents

- [Installation](#installation)
- [Quick Start / Usage](#quick-start)
- [Features](#features)
- [Quick Start Guide](#quick-start-guide)
- [Code Examples](#code-examples)
- [Documentation Overview](#documentation-overview)
- [Screenshots](#screenshots)
- [Commands](#commands)
- [Running Scripts](#running-scripts)
- [Dependency Health](#dependency-health)
- [Settings](#settings)
- [Support and Diagnostics](#support-and-diagnostics)
- [Development](#development)
- [Testing Examples](#testing-examples)
- [Migration Guide](#migration-guide)
- [Performance Optimization](#performance-optimization)
- [Troubleshooting](#troubleshooting)
- [API Reference](#api-reference-quick-start)
- [Best Practices](#best-practices)
- [Packaging & Publishing](#packaging-and-publishing)
- [Project Layout](#project-layout)
- [What Comes Next](#what-comes-next)
- [FAQ](#faq)
- [Changelog](CHANGELOG.md)
- [License](LICENSE)

## Live Demo & Playground

| | |
| --- | --- |
| <a href="https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script" target="_blank"><img src="https://img.shields.io/badge/Install_from_Marketplace-007ACC?style=for-the-badge&logo=visualstudiocode&logoColor=white" alt="Install from Marketplace"/></a><br/><br/><sub><b>VS Code Marketplace</b></sub><br/><sub>Install and view the listing</sub> | <a href="#documentation-overview" target="_blank"><img src="https://img.shields.io/badge/Documentation_Index-1976D2?style=for-the-badge&logo=readthedocs&logoColor=white" alt="Documentation Index"/></a><br/><br/><sub><b>Documentation Index</b></sub><br/><sub>Features, commands, settings and internals</sub> |
| <a href="https://github.com/malikrajat/npmDepScript" target="_blank"><img src="https://img.shields.io/badge/GitHub_Repo-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository"/></a><br/><br/><sub><b>Source Code</b></sub><br/><sub>Star, fork, and contribute</sub> | <a href="https://github.com/malikrajat/npmDepScript/issues" target="_blank"><img src="https://img.shields.io/badge/Issue_Tracker-181717?style=for-the-badge&logo=github&logoColor=white" alt="Issue Tracker"/></a><br/><br/><sub><b>Issues</b></sub><br/><sub>Report a bug or request a feature</sub> |
| <a href="CHANGELOG.md" target="_blank"><img src="https://img.shields.io/badge/Release_History-2ea44f?style=for-the-badge&logo=keepachangelog&logoColor=white" alt="Release History"/></a><br/><br/><sub><b>Changelog</b></sub><br/><sub>Every user-visible change</sub> | <a href="PUBLISHING.md" target="_blank"><img src="https://img.shields.io/badge/Publishing_Guide-375A7F?style=for-the-badge&logo=visualstudiocode&logoColor=white" alt="Publishing Guide"/></a><br/><br/><sub><b>Publishing</b></sub><br/><sub>Build, package and release a version</sub> |

## Quick Start

`npmDepScript` puts your `package.json` scripts and dependency health in one place. Run a
script with one click, stop it with another, and see which packages are outdated, deprecated,
or vulnerable — current, next, and latest versions included.

It works from three surfaces — the **CodeLens** above each script in `package.json`, the
**activity bar sidebar**, and a full **dashboard** tab — and it stays inside VS Code. Scripts
run in the integrated terminal; health data is read from your installed `node_modules`, the
public npm registry, and your package manager's audit command.

### Installation

```bash
code --install-extension RajatMalik.npm-dep-script
```

Or open **Extensions** in VS Code (`Ctrl+Shift+X`), search for **npmDepScript**, and select
**Install**.

### Basic Usage

1. Open a project that has a `package.json`.
2. Click the npmDepScript icon in the activity bar, or run
   **npmDepScript: Open Dashboard** from the Command Palette.
3. Use the **Scripts** tab to run a script, or open `package.json` and click the play
   CodeLens above a script.

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  }
}
```

The **▶** above `dev` becomes **■** while the script runs; click it again to stop the run.
The sidebar and dashboard show the same script with a **Run** button that becomes
**Restart**, plus a small status line: Running, Done, Failed, Stopped, or Started.

---

## Features

- **Run scripts from the editor**: A clickable play CodeLens above each script line in
  `package.json`. It becomes a square stop control while that script is running, and clicking
  it stops the run.
- **Run scripts from the sidebar**: A compact Run button next to every script, even when
  `package.json` is not open.
- **Run scripts from the dashboard**: The same controls in an editor tab with the full
  overview.
- **One terminal per script**: Re-running the same script stops the previous run with Ctrl+C
  and restarts it in the same terminal. If the command changed, the old terminal is closed
  and a new one is created.
- **Status feedback**: Running, Done, Failed, Stopped, or Started in the sidebar and
  dashboard. Failures also show a popup with a **Show terminal** action.
- **Automatic package manager detection**: Reads the `packageManager` field and lock files,
  with a manual override in settings.
- **Live package summary**: Name, version, scripts, dependencies, and counts.
- **Package picker for monorepos**: When the workspace contains multiple `package.json`
  files, choose which package's scripts and dependency health you want to see. The
  selection is shared by the sidebar and dashboard and remembered per workspace.
- **Dependencies page**: Installed **Current** version, **Next** version allowed by your
  range, **Latest** published version, and Deprecated/Vulnerable badges.
- **Deprecated tab**: Direct dependencies whose installed version is deprecated on npm,
  grouped into Production and Development.
- **Vulnerabilities tab**: All installed vulnerabilities from the package manager audit,
  grouped by severity, with advisory links and fix information.
- **Health badges**: Clicking a Deprecated or vulnerability badge on the Dependencies page
  opens the relevant tab.
- **Automatic refresh**: When `package.json`, a lockfile, or the active selection changes.
- **Health refresh**: Loaded on first open, cached, and refreshed by **Refresh** or after
  `package.json`/lockfile changes.
- **Unsaved protection**: Run buttons are disabled until `package.json` is saved.
- **Workspace trust required**: Scripts never run in an untrusted workspace.
- **Theme aware**: Light and dark VS Code themes work automatically.
- **Safe rendering**: Package data is inserted as text, never as HTML.
- **CSP-protected webviews**: Scripts are allowed only with a per-load nonce.
- **Diagnostics for support**: Download a sanitized log file or open a pre-filled support
  email from the sidebar, dashboard, error screens, or the Command Palette.
- **Zero-config defaults**: A fresh install finds `package.json`, detects the package
  manager, and starts working without a setup file.
- **Deliberately separate host and webview**: VS Code APIs stay out of the UI code, so both
  sides are unit testable.
- **CI on GitHub Actions**: Formatting, lint, type checks, tests, and the build run on every
  push and pull request.

There is intentionally no **Run all** button. The editor stop control is the stop action for
an individual run. The sidebar and dashboard have no separate Stop button; their Run button
becomes Restart, which stops the previous run and starts it again.

---

## Quick Start Guide

### 1. Installation

Choose your preferred installation path:

```bash
# From the command line
code --install-extension RajatMalik.npm-dep-script

# From a downloaded VSIX
code --install-extension ./npm-dep-script-2.0.0.vsix
```

Or open **Extensions** in VS Code (`Ctrl+Shift+X`), search for **npmDepScript**, and select
**Install**.

The Marketplace identifier is `RajatMalik.npm-dep-script`; the display name is
**npmDepScript**.

### 2. Basic Integration

#### Option A: CodeLens in `package.json` (Recommended)

Open `package.json`. Each script gets a clickable CodeLens above its line:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  }
}
```

Click **▶** to run a script. While it runs, the same control shows **■**; click it to stop
the run. Hovering shows the script name, terminal command, the command inside `package.json`,
the package manager, the working folder, and the current status.

There is no “Run” text and no rounded inlay-hint background. The CodeLens sits above the
line, not to the left of the line number — VS Code has no single-click inline button API for
the normal text editor. CodeLens does **not** require Ctrl+Click; Ctrl+Click was only
required by the old inline inlay-hint implementation. Buttons disappear while the file has
unsaved changes.

#### Option B: Sidebar or dashboard

Click the npmDepScript icon in the activity bar to reveal the sidebar, or run
**npmDepScript: Open Dashboard** for the editor-tab view.

| Surface | Best for | Controls |
| ------- | -------- | -------- |
| `package.json` CodeLens | Running a script whose line you are looking at | **▶** / **■** |
| Sidebar | Quick access while coding | **Run**, which becomes **Restart** |
| Dashboard | Full overview of scripts and dependency health | **Run**, which becomes **Restart** |

Each script row has a compact **Run** button:

- While the script is running, it becomes **Restart**.
- The row shows a small status: Running, Done, Failed, Stopped, or Started.
- Hovering shows the same details as the editor button.
- When more than one `package.json` exists, a **Package** dropdown appears in the sidebar and
  dashboard header. It lists each package name and relative path, and switching packages
  reloads the scripts, dependency counts, and health data for that package.
- The active `package.json` is selected automatically when you switch editors. A manual
  selection is remembered per workspace.

#### Terminal behavior

- Every script gets a named terminal: `npmDepScript: <script name>`.
- Re-running the same script from the sidebar/dashboard sends Ctrl+C, then runs it again in
  that terminal.
- Clicking the editor **■** sends Ctrl+C and marks the script Stopped.
- If the package manager, script command, or working folder changes, the old terminal is
  closed and a new one is created.
- Status detection uses VS Code shell integration. If the shell does not provide it, the
  status shows **Started**, and the editor **■** stop control stays available so the run can
  still be stopped; exit codes cannot be reported in that case.
- Closing the terminal manually clears the script's status.
- Pressing Ctrl+C in the terminal marks the script as Stopped, not Failed, for exit codes 130
  and 143.

### 3. Common Use Cases

#### Running a Dev Server and Stopping It

1. Open the dashboard or sidebar.
2. Click **Run** next to `dev`.
3. When you are done, click the **■** in `package.json`, or close the terminal. The
   sidebar/dashboard button is a restart control by design.

Use the editor **■** when you want to stop a run. The sidebar/dashboard intentionally has no
separate Stop button.

#### Reviewing Deprecated Direct Dependencies

Open the dashboard and select the **Deprecated** tab. Every direct dependency whose
**installed version** is deprecated on npm appears with:

- the installed version
- the latest version
- the declared range
- the npm deprecation message
- an **Open on npm** link

Packages are grouped into **Production** and **Development**.

#### Auditing Vulnerabilities and Reading the Fix

Open the **Vulnerabilities** tab. The extension runs the detected package manager's audit
command against your lockfile and groups findings by **Critical**, **High**, **Moderate**,
**Low**, and **Info**.

Each finding shows the affected package, installed version, title, affected range, fix
information, and an **Open advisory** link. Transitive packages are included, not just direct
dependencies.

If the audit command is unavailable or fails, the tab shows the error and a **Retry** button.

#### Working in a Monorepo

Use the **Package** dropdown in the sidebar or dashboard header to switch between the
workspace's `package.json` files. Each entry shows the package name and its relative path, so
duplicate names in different folders stay distinguishable. You can also run
**npmDepScript: Select package.json** from the Command Palette.

The selection is shared by the sidebar and dashboard and remembered per workspace. Opening a
different `package.json` in the editor selects it automatically.

For nested packages, set `npmDepScript.workingDirectory` to `packageFolder` so scripts run
from the folder that directly contains `package.json`. Dependency health and audit results are
loaded for the selected package.

### 4. Advanced Configuration

Open **Settings** and search for `npmDepScript`, or add these keys to `settings.json`:

```json
{
  "npmDepScript.packageManager": "pnpm",
  "npmDepScript.workingDirectory": "packageFolder",
  "npmDepScript.confirmBeforeRun": true
}
```

Use `auto` for `packageManager` to read the `packageManager` field and lock files, then fall
back to npm. Set `workingDirectory` to `workspaceRoot` (default) or `packageFolder`. Set
`confirmBeforeRun` to `true` when you want a confirmation before every run.

### 5. Command Palette Control

Every action is available from the Command Palette (`Ctrl+Shift+P`). You can also bind any
command to a key:

```json
{
  "key": "ctrl+alt+n",
  "command": "npmDepScript.openDashboard"
}
```

The full command list is in the [Commands](#commands) section.

### 6. Status, Diagnostics & Support

| Status | Meaning |
| ------ | ------- |
| **Running** | The terminal is executing the script. |
| **Done** | The script exited with code 0. |
| **Failed** | The script exited with a non-zero code. A popup offers **Show terminal**. |
| **Stopped** | The run was stopped with Ctrl+C (exit codes 130 and 143) or the editor **■**. |
| **Started** | The script was launched but shell integration cannot report an exit code. |

If something goes wrong, use **Diagnostics** in the sidebar or dashboard, or run
**npmDepScript: Download Diagnostics** from the Command Palette. The extension saves a
sanitized log file to your Downloads folder and shows its location.

---

## Code Examples

Copy-paste recipes for the common workflows:

| Recipe | Description | Section |
| ------ | ----------- | ------- |
| **Basic Script Run** | The smallest setup: open `package.json` and click ▶ | [`package.json`](#in-packagejson) |
| **Sidebar & Dashboard** | Run and restart scripts without opening `package.json` | [Sidebar and dashboard](#in-the-sidebar-and-dashboard) |
| **Terminal Lifecycle** | Named terminals, Ctrl+C restart, command changes and shell integration | [Terminal behavior](#terminal-behavior) |
| **Dependency Versions** | Read Current, Next and Latest for every direct dependency | [Dependencies page](#dependencies-page) |
| **Deprecated Dependencies** | Find installed direct dependencies that npm has deprecated | [Deprecated tab](#deprecated-tab) |
| **Vulnerabilities** | Read audit findings by severity, with fixes and advisories | [Vulnerabilities tab](#vulnerabilities-tab) |
| **Monorepo Setup** | Choose the workspace root or the package folder | [Settings](#settings) |
| **Diagnostics** | Download a sanitized log and contact support | [Support and diagnostics](#support-and-diagnostics) |
| **Local Development** | Build, watch and test the extension itself | [Development](#development) |
| **Packaging** | Build a VSIX and publish to the Marketplace | [Packaging and publishing](#packaging-and-publishing) |
| **Project Layout** | Where the host, webview, shared code and tests live | [Project layout](#project-layout) |

---

## Documentation Overview

| Documentation | Description |
| ------------- | ----------- |
| **[Installation](#installation)** | Install from the Marketplace, the CLI, or a VSIX |
| **[Quick Start](#quick-start-guide)** | First run, first script, first health check |
| **[Features](#features)** | Everything the extension does, in one list |
| **[Commands](#commands)** | Every Command Palette entry |
| **[Running Scripts](#running-scripts)** | CodeLens, sidebar, dashboard and terminal behavior |
| **[Dependency Health](#dependency-health)** | Current, Next, Latest, deprecation and vulnerabilities |
| **[Settings](#settings)** | Package manager, working directory and confirmation |
| **[Support and Diagnostics](#support-and-diagnostics)** | What the log contains and how to share it |
| **[Development](#development)** | Build, watch, test and debug locally |
| **[Testing](#testing-examples)** | Core, host, shared and webview tests |
| **[Migration](#migration-guide)** | Move from manual terminals, `npm outdated` or 1.0.x |
| **[Troubleshooting](#troubleshooting)** | Common failures and their causes |
| **[API Reference](#api-reference-quick-start)** | Commands, settings, surfaces and status values |
| **[Contributing](CONTRIBUTING.md)** | Setup, checks and pull requests |
| **[Publishing](PUBLISHING.md)** | Marketplace release checklist |
| **[Changelog](CHANGELOG.md)** | Release history |

---

## Screenshots

### Dashboard

![Dashboard showing scripts, run status, and run controls](media/screenshots/dashboard-scripts.png)

![Dependencies with current, next, latest versions, deprecation and vulnerability badges](media/screenshots/dashboard-dependencies.png)

### Sidebar

<img src="media/screenshots/sidebar-scripts.png" alt="Sidebar showing npm scripts with run status" width="380" />

---

## Installation & Setup

For a guided walkthrough, see the [Quick Start Guide](#quick-start-guide).

### Requirements

- VS Code 1.95 or newer.
- A trusted workspace for running scripts.
- Network access for dependency health: the npm registry and the package manager audit.

The extension targets the Node.js runtime that ships with VS Code 1.95, so it keeps working
on newer VS Code versions too.

### Install from the Marketplace

1. Open **Extensions** in VS Code (`Ctrl+Shift+X`).
2. Search for **npmDepScript**.
3. Select **Install**.

Or install from the command line:

```bash
code --install-extension RajatMalik.npm-dep-script
```

### Install from a VSIX

Build or download `npm-dep-script-2.0.0.vsix`, then run:

```bash
code --install-extension ./npm-dep-script-2.0.0.vsix
```

### Getting started

1. Open a project that has a `package.json`.
2. Click the npmDepScript icon in the activity bar, or run
   **npmDepScript: Open Dashboard** from the Command Palette.
3. Use the **Scripts** tab to run a script, or open `package.json` and click the play
   CodeLens above a script.

---

## Usage

For comprehensive usage details and every setting, see the
[Quick Start Guide](#quick-start-guide), the [Commands](#commands) section, and
[Settings](#settings).

In short:

- Open `package.json` and click **▶** to run a script, or **■** to stop it.
- Open the sidebar for a compact Run/Restart control next to every script.
- Open the dashboard for scripts, the package summary, dependency health, deprecation and
  vulnerabilities in one tab.
- Use **Refresh** after dependency changes, or rely on automatic refresh when
  `package.json`, a lockfile, or the active selection changes.

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history and updates.

---

### Latest Release

Version **2.0.0** added the **Package** picker for workspaces with multiple `package.json`
files, package discovery across nested folders and multi-root workspaces, and the
**npmDepScript: Select package.json** command. Check the
[releases page](https://github.com/malikrajat/npmDepScript/releases) for the most recent
version and changes.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

**TL;DR:** You can use this extension freely in commercial and personal projects.

### MIT License Summary

**You can:**

- Use commercially
- Modify the code
- Distribute
- Use privately

**You must:**

- Include the license and copyright notice

**You cannot:**

- Hold the author liable

---

## FAQ

<details>
<summary><strong>What exactly does npmDepScript do?</strong></summary>

It has two halves. First, it runs the scripts already declared in `package.json` — from a
CodeLens above each script, from the sidebar, or from the dashboard — and reports Running,
Done, Failed, Stopped, or Started. Second, it shows dependency health for the active package:
installed **Current**, range-allowed **Next**, registry **Latest**, deprecated status for
direct dependencies, and audit findings by severity. Everything happens inside VS Code.

</details>

<details>
<summary><strong>Does it modify my `package.json` or install packages?</strong></summary>

**No.** npmDepScript reads `package.json` and runs the commands already declared there. It
does not add, remove, or upgrade dependencies, and it does not write to `package.json`. Use
your package manager for changes.

</details>

<details>
<summary><strong>Which package managers are supported?</strong></summary>

npm, pnpm, Yarn (Classic and Berry), and Bun. Detection reads the `packageManager` field and
lock files, then falls back to npm. You can force a choice with
`npmDepScript.packageManager`.

</details>

<details>
<summary><strong>Does it send my data anywhere?</strong></summary>

**No.** Scripts run in your local VS Code terminal. Dependency health is read from your
installed `node_modules`, the public npm registry, and your package manager's audit command.
The extension has no account, no telemetry endpoint, and no upload. Diagnostics are written
locally and only leave your machine if you share them yourself.

</details>

<details>
<summary><strong>Why is there no Run all button?</strong></summary>

Because scripts often compete for the same port, watch the same files, or must run in a
particular order. A **Run all** button would make it easy to start conflicts by accident. The
editor **■** stops an individual run; the sidebar and dashboard use **Restart** to replace a
run instead of stacking a second one.

</details>

<details>
<summary><strong>Why is the editor control a CodeLens instead of an inline button?</strong></summary>

VS Code has no single-click inline button API for the normal text editor. The old
implementation used an inlay hint, which required Ctrl+Click; it was removed in 1.0.0. The
play CodeLens is a single click and sits above the script line.

</details>

<details>
<summary><strong>Why does the status say <code>Started</code> instead of <code>Done</code> or <code>Failed</code>?</strong></summary>

Status detection depends on VS Code shell integration. If your shell does not provide it,
the extension can launch and stop the script but cannot read its exit code, so the status
stays at **Started**. The editor **■** control remains available so you can still stop the
run.

</details>

<details>
<summary><strong>Why are my run buttons disabled?</strong></summary>

`package.json` has unsaved changes. Save the file and the buttons return. This prevents a run
from using a command that is not on disk yet.

</details>

<details>
<summary><strong>Does it work in an untrusted workspace?</strong></summary>

**No.** Running a `package.json` script executes arbitrary code, so npmDepScript requires a
trusted workspace. This is declared in the extension manifest and enforced by VS Code.

</details>

<details>
<summary><strong>Why does the Deprecated tab show only some dependencies?</strong></summary>

The tab covers **direct dependencies only**, and it checks the **installed version's** npm
metadata. A package that is declared but not installed shows as **Not installed** on the
Dependencies page and cannot be evaluated for deprecation. Transitive packages appear in the
Vulnerabilities tab when the audit reports them, not in the Deprecated tab.

</details>

<details>
<summary><strong>Does it support private registries or <code>.npmrc</code>?</strong></summary>

Not yet. Registry lookups use the public npm registry, and the audit runs through your
package manager. Private registry support is on the [roadmap](#what-comes-next).

</details>

<details>
<summary><strong>Can I use it in a monorepo?</strong></summary>

Yes. A **Package** dropdown in the sidebar and dashboard lists every `package.json` in the
workspace, and **npmDepScript: Select package.json** provides the same picker from the
Command Palette. Scripts, dependency health, and audit results follow the selected package.
Set `npmDepScript.workingDirectory` to `packageFolder` when scripts must run from the package
directory. The selected package is remembered per workspace.

</details>

<details>
<summary><strong>Where is the diagnostics log, and what does it contain?</strong></summary>

It is written to your Downloads folder. It includes extension events and warnings, error
messages and stack traces, extension and VS Code versions, operating system, Node.js version,
locale, and workspace folder names. It does **not** include dependency lists, dependency
versions, environment variables, tokens, credentials, or the full contents of `package.json`.
Home and workspace paths are redacted, and secret-like fields are masked. Review the file
before sharing it.

</details>

<details>
<summary><strong>Is this extension free for commercial use?</strong></summary>

**Yes.** Licensed under **MIT** — use it at work, in commercial products, and in private
projects. You only need to retain the copyright notice. See the [License](#license) section.

</details>

---

## Performance Optimization

### Optimization Tips

#### 1. Use One Dashboard Tab

```text
npmDepScript: Open Dashboard
```

The dashboard is a single editor tab that updates in place. Reopening it repeatedly is
unnecessary; keep it open and use **Refresh** when you need fresh registry or audit data.

#### 2. Prefer Restart Over New Terminals

The sidebar and dashboard Run button becomes **Restart** while a script is running. It sends
Ctrl+C to the existing terminal and starts again, so you do not accumulate one terminal per
click.

#### 3. Let the Health Cache Work

Health data is loaded the first time the sidebar or dashboard opens and cached afterward. It
refreshes when you click **Refresh**, or when `package.json` or a lockfile changes. On a large
project, avoid repeated manual refreshes while the package manager is also busy.

#### 4. Run Scripts from the Surface You Already Use

Use the `package.json` CodeLens for the script you are editing, the sidebar for a quick
Run/Restart, and the dashboard when you want the full overview. You do not need to open all
three.

#### 5. Keep Dependency Work Scoped to the Selected Package

In a monorepo, choose the package from the **Package** dropdown before reviewing dependency
health. The extension reads and audits that `package.json` instead of the workspace root. For
nested packages, also set `npmDepScript.workingDirectory` to `packageFolder` so scripts run
from the package directory.

#### 6. Close Terminals You No Longer Need

Closing a script's terminal clears its status. On long sessions with many one-off scripts,
this keeps the sidebar and dashboard readable and avoids a long terminal list.

---

## Testing Examples

### Unit Testing with Vitest

The pure core is easiest to test. For example, `parsePackageSummary()` takes the raw text of
a `package.json` and returns scripts and dependencies without touching VS Code:

```ts
import { describe, expect, it } from 'vitest'
import { parsePackageSummary } from '../../src/core/packageSummary'

describe('parsePackageSummary', () => {
  it('reads scripts and dependency groups', () => {
    const summary = parsePackageSummary(
      JSON.stringify({
        name: 'demo',
        scripts: { dev: 'vite' },
        dependencies: { react: '^19.0.0' },
        devDependencies: { vitest: '^5.0.0' }
      }),
      { pathLabel: 'package.json', fallbackName: 'workspace' }
    )

    expect(summary.scripts).toEqual([{ name: 'dev', command: 'vite' }])
    expect(summary.dependencies).toHaveLength(2)
  })
})
```

Audit normalization is a pure function too:

```ts
import { expect, it } from 'vitest'
import { normalizeSeverity } from '../../src/core/audit'

it('maps known severities and falls back to info', () => {
  expect(normalizeSeverity('critical')).toBe('critical')
  expect(normalizeSeverity('high')).toBe('high')
  expect(normalizeSeverity('unknown-level')).toBe('info')
})
```

### Component Testing with jsdom

The webview is browser-side code with no VS Code imports. `tests/webview/app.test.ts` runs
the DOM components under jsdom, so you can assert on rendered text, badges, tabs, and status
labels without launching an Extension Development Host.

### Test Layout

| Folder | Covers |
| ------ | ------ |
| `tests/core/` | Parser, audit normalization, health math, command helpers, script runner |
| `tests/host/` | Health-service orchestration |
| `tests/shared/` | Typed message guards |
| `tests/webview/` | DOM and component behavior under jsdom |

### Running the Suite

```bash
pnpm test
```

Run `pnpm test:watch` while changing code. CI runs `pnpm check`, `pnpm test`, and
`pnpm build` on every push to `main` and every pull request.

VS Code integration tests with `@vscode/test-cli` are planned but not implemented yet.

---

## Migration Guide

### From Manual Terminals and VS Code Tasks

| Manual approach | npmDepScript |
| --------------- | ------------ |
| Opening a terminal and typing `npm run dev` | **▶** above `dev` in `package.json` |
| Keeping one terminal per ad-hoc run | One named terminal per script, restarted in place |
| Pressing Ctrl+C and retyping the command | **Restart** in the sidebar or dashboard |
| A `tasks.json` entry per script | Automatic CodeLens and sidebar entries for every script |
| `cd packages/app` before running | `npmDepScript.workingDirectory: "packageFolder"` |
| Wondering whether a run succeeded | Running, Done, Failed, Stopped, or Started status |

### From `npm outdated` and `npm audit`

| Terminal command | npmDepScript |
| ---------------- | ------------ |
| `npm outdated` | Dependencies page with **Current**, **Next**, and **Latest** per direct dependency |
| Reading deprecation warnings by hand | Deprecated tab, grouped into Production and Development |
| `npm audit` | Vulnerabilities tab, grouped by severity with fix information |
| Copying advisory URLs | **Open advisory** links on every finding |
| Checking transitive packages separately | Audit findings include transitive installed packages |

### From npmDepScript 1.1.x

2.0.0 is additive: the **Package** picker, the **npmDepScript: Select package.json** command,
and package discovery across nested folders and multi-root workspaces. Existing settings and
script behavior are unchanged. No migration is required.

### From npmDepScript 1.0.x

1.1.0 is additive: diagnostics logging, **Download Diagnostics**, **Email Support**, and the
**Show Diagnostics Log** command. Settings and script behavior are unchanged. No migration is
required.

### From Inline Inlay Hints (pre-1.0 dev builds)

Early builds used an inline inlay hint, which required Ctrl+Click. 1.0.0 replaced it with a
CodeLens above the script line:

```text
// Before: Ctrl+Click the inline hint
// After:  Single-click the ▶ CodeLens above the script
```

The old inlay-hint control and its Ctrl+Click requirement no longer exist.

---

## Troubleshooting

### Common Issues

#### Issue: no scripts appear in the sidebar or dashboard

Check that the workspace contains a readable `package.json` with a `scripts` object, and that
the active editor is inside the workspace folder. The sidebar follows the active
`package.json`, or the workspace root/nearest package when no package file is open.

#### Issue: run buttons are disabled

The file has unsaved changes. Save `package.json`; the buttons return once the file on disk
matches the editor.

#### Issue: clicking Run does nothing, or VS Code asks about trust

npmDepScript requires a trusted workspace because scripts execute arbitrary code. Trust the
workspace, then try again.

#### Issue: the wrong package manager is used

Detection reads the `packageManager` field and lock files, then falls back to npm. Set
`npmDepScript.packageManager` to `npm`, `pnpm`, `yarn`, or `bun` to force the correct one.

#### Issue: the audit fails or the Vulnerabilities tab shows an error

The audit uses the detected package manager and the project lockfile. Make sure the package
manager executable is on `PATH`, dependencies are installed, a lockfile exists, and the
network can reach the registry. Use **Retry** after fixing the cause.

#### Issue: status stays at `Started`

VS Code shell integration is not available for that shell. Scripts still run and the editor
**■** still stops them, but exit codes cannot be reported. Try a shell with shell integration
enabled if you want Done/Failed detection.

#### Issue: a new terminal was created instead of restarting the old one

That is expected when the package manager, script command, or working folder changed. The old
terminal is closed and a new one is created so the command always matches the current
`package.json`.

#### Issue: a dependency shows “Not installed”

The declared dependency is missing from `node_modules`. Install dependencies with your package
manager, then click **Refresh**.

#### Issue: private packages cannot be found

Registry lookups use the public npm registry; private registries and `.npmrc` support are not
implemented yet. The Deprecated tab can only evaluate metadata the public registry provides.

#### Issue: CodeLens does not appear above a script

Open the actual `package.json` file, confirm the `scripts` block is valid JSON, save the file,
and make sure the CodeLens feature is enabled in VS Code. The extension activates for JSON and
JSONC files.

#### Issue: I need help with an error

Use **Diagnostics** in the sidebar or dashboard, or run
**npmDepScript: Download Diagnostics**. Attach the downloaded file to a
[GitHub issue](https://github.com/malikrajat/npmDepScript/issues) or email
**support@rajatmalik.dev**. Review the file before sharing it.

---

## API Reference Quick Start

### Commands

| Command | What it does |
| ------- | ------------ |
| `npmDepScript: Open Dashboard` | Opens the dashboard in an editor tab. |
| `npmDepScript: Refresh` | Re-reads `package.json`, reruns the audit, and reloads registry data. |
| `npmDepScript: Focus Sidebar` | Reveals the npmDepScript activity bar panel. |
| `npmDepScript: Select package.json` | Chooses which package's scripts and dependency health to show. |
| `npmDepScript: Open package.json` | Opens the file currently being summarized. |
| `npmDepScript: Download Diagnostics` | Saves a diagnostics log to your Downloads folder. |
| `npmDepScript: Email Support` | Opens a pre-filled email to `support@rajatmalik.dev`. |
| `npmDepScript: Show Diagnostics Log` | Opens the diagnostics output channel inside VS Code. |

### Settings

| Setting | Type | Default | Description |
| ------- | ---- | ------- | ----------- |
| `npmDepScript.packageManager` | `"auto" \| "npm" \| "pnpm" \| "yarn" \| "bun"` | `"auto"` | Detect from `packageManager` and lock files, or force a manager. |
| `npmDepScript.workingDirectory` | `"workspaceRoot" \| "packageFolder"` | `"workspaceRoot"` | Run from the workspace root or the folder directly containing `package.json`. |
| `npmDepScript.confirmBeforeRun` | `boolean` | `false` | Ask for confirmation before every run. |

### Outputs

| Output | Kind | Description |
| ------ | ---- | ----------- |
| CodeLens | Editor | **▶** / **■** above each script in `package.json` |
| Sidebar | Activity bar webview | Package summary, scripts, status, health and diagnostics actions |
| Dashboard | Editor tab webview | Full scripts and dependency-health overview |
| Package picker | Sidebar/dashboard header | Choose which `package.json` to show when the workspace has multiple packages |
| Status line | UI | Running, Done, Failed, Stopped, or Started per script |
| Failure notification | VS Code notification | Error message with a **Show terminal** action |
| Terminal | VS Code terminal | One named terminal per script: `npmDepScript: <script name>` |
| Diagnostics log | File | Sanitized log saved to your Downloads folder |
| Diagnostics channel | Output channel | Live log inside VS Code |

### Status Values

| Value | Reported when |
| ----- | ------------- |
| `Running` | The script is executing in its terminal. |
| `Done` | The script exited with code 0. |
| `Failed` | The script exited with a non-zero code. |
| `Stopped` | Ctrl+C (130/143) or the editor **■** stopped the run. |
| `Started` | The script launched but shell integration cannot report an exit code. |

Full details: [Running Scripts](#running-scripts), [Dependency Health](#dependency-health),
and [Settings](#settings).

---

## Best Practices

### 1. Keep `package.json` Saved

Run controls disappear while the file has unsaved changes. Save first, then run, so the
terminal always receives the command that is on disk.

### 2. Work in a Trusted Workspace

Scripts execute arbitrary code from `package.json`. Only trust workspaces whose scripts you
have reviewed.

### 3. Choose the Right Working Folder Once

For single-package repositories, keep `workspaceRoot`. For monorepos, switch to
`packageFolder` so the active package's scripts run in its own directory.

### 4. Use Restart Instead of Starting Over

The sidebar and dashboard Run button becomes **Restart** while a script is running. It stops
the previous run and starts again in the same terminal, which keeps terminal history and
status in one place.

### 5. Read the Advisory, Then Fix

The Vulnerabilities tab tells you what is affected, which range is vulnerable, and what the
fix is. Use the **Open advisory** link before upgrading so the change is understood, then
install with your package manager and refresh.

### 6. Share Diagnostics, Not Secrets

The diagnostics file redacts home and workspace paths and masks secret-like fields, but it is
still worth a quick review before posting it publicly. Attach it to the issue or email instead
of pasting raw logs.

---

## Documentation Index

- **[Installation](#installation)** - Marketplace, CLI, and VSIX installs
- **[Quick Start](#quick-start-guide)** - First script run and first health check
- **[Features](#features)** - The complete feature list
- **[Commands](#commands)** - Every Command Palette entry
- **[Running Scripts](#running-scripts)** - CodeLens, sidebar, dashboard, and terminals
- **[Dependency Health](#dependency-health)** - Versions, deprecation, and vulnerabilities
- **[Settings](#settings)** - Package manager, working directory, and confirmation
- **[Support and Diagnostics](#support-and-diagnostics)** - Log contents and support channels
- **[Development](#development)** - Build, watch, and debug the extension
- **[Testing](#testing-examples)** - Unit, host, shared, and webview tests
- **[Migration](#migration-guide)** - From manual terminals, `npm outdated`, or 1.0.x
- **[Performance Optimization](#performance-optimization)** - Keep the extension fast
- **[Troubleshooting](#troubleshooting)** - Common failures and their causes
- **[API Reference](#api-reference-quick-start)** - Commands, settings, outputs, statuses
- **[Best Practices](#best-practices)** - Habits that keep runs predictable
- **[Project Layout](#project-layout)** - Source tree and architecture
- **[What Comes Next](#what-comes-next)** - Planned work
- **[Contributing](CONTRIBUTING.md)** - Setup and pull request expectations
- **[Publishing](PUBLISHING.md)** - Marketplace release guide
- **[Changelog](CHANGELOG.md)** - Release history

---

## Support and diagnostics

If npmDepScript reports an error or does not behave as expected, use **Diagnostics** in the
sidebar or dashboard, or run **npmDepScript: Download Diagnostics** from the Command Palette.

The extension saves a log file to your Downloads folder and shows its location. The log
includes:

- Extension events and warnings
- Error messages and stack traces
- Extension version, VS Code version, operating system, Node.js version, and locale
- Workspace folder names

The log does **not** include dependency lists, dependency versions, environment variables,
tokens, credentials, or the full contents of `package.json`. Home and workspace paths are
redacted, and secret-like fields are masked. Review the file before sharing it.

To contact support:

- Email: **support@rajatmalik.dev**
- Issues: <https://github.com/malikrajat/npmDepScript/issues>

Attach the downloaded diagnostics file when reporting a problem.

---

## Running scripts

### In `package.json`

Each script gets a clickable CodeLens above its line:

- It shows **▶** when idle and **■** while that script is running.
- A normal single click runs the script, or stops it when the symbol is **■**.
- There is no “Run” text and no rounded inlay-hint background.
- Hovering shows the script name, terminal command, the command inside `package.json`,
  the package manager, the working folder, and the current status.
- CodeLens is above the line, not to the left of the line number. VS Code has no
  single-click inline button API for the normal text editor.
- This is a CodeLens, so it does **not** require Ctrl+Click. Ctrl+Click was only required
  by the old inline inlay-hint implementation.
- Buttons disappear while the file has unsaved changes.

### In the sidebar and dashboard

Each script row has a compact **Run** button:

- While the script is running, it becomes **Restart**.
- The row shows a small status: Running, Done, Failed, Stopped, or Started.
- Hovering shows the same details as the editor button.
- When the workspace has multiple `package.json` files, the **Package** dropdown in the header
  switches the scripts and health views between them.
- The active `package.json` is selected automatically when you switch editors, or use the
  **npmDepScript: Select package.json** command to choose one explicitly.

### Terminal behavior

- Every script gets a named terminal: `npmDepScript: <script name>`.
- Re-running the same script from the sidebar/dashboard sends Ctrl+C, then runs it again in
  that terminal.
- Clicking the editor **■** sends Ctrl+C and marks the script Stopped.
- If the package manager, script command, or working folder changes, the old terminal is
  closed and a new one is created.
- Status detection uses VS Code shell integration. If the shell does not provide it, the status
  shows **Started**, and the editor **■** stop control stays available so the run can still be
  stopped; exit codes cannot be reported in that case.
- Closing the terminal manually clears the script's status.
- Pressing Ctrl+C in the terminal marks the script as Stopped, not Failed, for exit codes 130
  and 143.

---

## Dependency health

### Dependencies page

The Dependencies tab shows one row/card per direct dependency:

| Column | Meaning |
| ------ | ------- |
| **Current** | The version installed in `node_modules`. Shows “Not installed” if it is missing. The declared range is in the tooltip. |
| **Next** | The newest version allowed by your `package.json` range (npm's “wanted” version). Example: `^1.2.3` → `1.5.0`. |
| **Latest** | The version behind npm's `latest` tag. |
| **Health** | `Deprecated` and/or `⚠ N` badges. Clicking a badge opens the matching tab. |

The dashboard uses a table. The narrow sidebar uses stacked cards with the same labels.

### Deprecated tab

- Covers **direct dependencies only**.
- Checks the **installed version's** npm metadata for a deprecation message.
- Groups into **Production** and **Development**.
- Shows the installed version, latest version, declared range, deprecation message, and an
  **Open on npm** link.

### Vulnerabilities tab

- Uses the detected package manager's audit command and the project lockfile.
- Includes transitive installed packages, not just direct dependencies.
- Groups findings by **Critical**, **High**, **Moderate**, **Low**, and **Info**.
- Shows the affected package, installed version, title, affected range, fix information, and
  an **Open advisory** link.
- Supports npm, pnpm, Yarn Classic, Yarn Berry, and Bun audit output. If the package manager
  command is unavailable or the audit fails, the tab shows the error and a Retry button.

Health data is cached. It loads the first time the sidebar/dashboard opens and is refreshed
when you click **Refresh**, or when `package.json` or a lockfile changes. The registry lookup
uses the public npm registry; private registries are not supported yet.

---

## Settings

| Setting | Default | What it does |
| ------- | ------- | ------------ |
| `npmDepScript.packageManager` | `auto` | `auto`, `npm`, `pnpm`, `yarn`, or `bun`. |
| `npmDepScript.workingDirectory` | `workspaceRoot` | Run from the workspace root or the folder containing package.json. |
| `npmDepScript.confirmBeforeRun` | `false` | Ask for confirmation before every run. |

The default working folder is the workspace root, as configured during setup. For nested
packages, switch `npmDepScript.workingDirectory` to `packageFolder`.

---

## Development

### Requirements

- Node.js `^22.18.0`, `^24.11.0`, or `>=26.0.0` (required by Vite+ 1.4).
- pnpm 11+.

### Setup

```bash
pnpm install
pnpm build
```

Open this folder in VS Code and press **F5**. A second VS Code window (the Extension
Development Host) opens with npmDepScript installed. The F5 launch configuration runs the
build for you before starting.

### Useful commands

| Script | What it does |
| ------ | ------------ |
| `pnpm build` | Builds the webview, then the extension host bundle. |
| `pnpm build:webview` | Builds the browser-side UI with Vite (`vp build`). |
| `pnpm build:extension` | Builds the Node-side extension with Vite+ / tsdown (`vp pack`). |
| `pnpm check` | Runs Oxfmt, Oxlint, and TypeScript 7 type checking. |
| `pnpm check:fix` | Same as `check`, but applies formatting and safe fixes. |
| `pnpm test` | Runs the Vitest unit and component tests once. |
| `pnpm test:watch` | Runs Vitest in watch mode. |
| `pnpm vsix` | Builds and creates an installable `.vsix` file. |
| `pnpm watch:webview` | Rebuilds the webview on change (run in a second terminal). |
| `pnpm watch:extension` | Rebuilds the extension host bundle on change (run in a third terminal). |

Vite+ exposes the underlying tools as `vp build`, `vp pack`, `vp check`, and `vp test`.
The package scripts are thin wrappers around those commands.

### Watch mode

- **Webview changes**: run `pnpm watch:webview`, then close and reopen the dashboard (or
  reload the Extension Development Host) to load the new bundle.
- **Extension host changes**: run `pnpm watch:extension`, then restart the Extension
  Development Host (or run **Developer: Reload Window**).
- **Before committing**: run `pnpm check` and `pnpm test`.

---

## Packaging and publishing

Build the extension bundle first, then create a VSIX:

```bash
pnpm build
pnpm vsix
```

This creates `npm-dep-script-2.0.0.vsix`. Install it locally with:

```bash
code --install-extension ./npm-dep-script-2.0.0.vsix
```

To publish from the command line, authenticate once with your Marketplace publisher ID and a
Personal Access Token, then publish:

```bash
pnpm exec vsce login RajatMalik
pnpm publish:marketplace
```

Alternatively, run `pnpm exec vsce publish` directly. The manifest `vscode:prepublish`
script builds the extension automatically before it is packaged.

The extension ID is `RajatMalik.npm-dep-script`; the display name is **npmDepScript**.
VS Code requires the manifest `name` to be lowercase and unscoped.

For the full release checklist, see [PUBLISHING.md](PUBLISHING.md).

---

## Contributing

- Repository: <https://github.com/malikrajat/npmDepScript>
- Issues: <https://github.com/malikrajat/npmDepScript/issues>
- Contributing guide: [CONTRIBUTING.md](CONTRIBUTING.md)

Please run `pnpm check` and `pnpm test` before opening a pull request.

---

## Project layout

```text
src/
  extension.ts              Entry point: activation, commands, file watcher
  core/
    packageSummary.ts       Pure package.json parser (easy to unit test)
    scriptEntries.ts        Finds script keys and line positions in JSON
    scriptRunner.ts         Terminal lifecycle and run state (testable)
    dependencyHealth.ts     Versions, deprecation, and health counts
    audit.ts                npm/pnpm/Yarn/Bun audit output normalization
  host/                     Node-side VS Code integration
    summaryService.ts       Finds package.json, reads it, detects the runner
    dependencyHealthService.ts  Registry, installed versions, and audit adapter
    diagnostics.ts          Diagnostics logging, redaction, and export
    editorRunButtons.ts     CodeLens ▶/■ actions for package.json scripts
    vscodeRunnerHost.ts     VS Code terminal, dialog, and shell-integration adapter
    webviewHtml.ts          CSP, nonce, and webview asset URIs
    webviewSession.ts       Shared message handling for both surfaces
    sidebarProvider.ts      Activity bar webview
    dashboardPanel.ts       Editor tab webview
  webview/                  Browser-side UI (no VS Code imports)
    main.ts                 Bootstraps the UI and talks to the host
    app.ts                  Top-level render function
    dom.ts                  Safe DOM helpers
    health.ts               UI helpers for versions, badges, and links
    uiTypes.ts              Webview-only view models
    components/             Header, tabs, lists, health, status, footer
    styles.css              Theme-aware CSS
  shared/
    types.ts                Data shared by the host and the webview
    protocol.ts             Typed message guards
    health.ts               Severity order, keys, and empty health state
    dependencyKind.ts       Production/dev labels
    runCommand.ts           Command, tooltip, and runner-detection helpers
tests/
  core/                     Parser, audit, health, command, and runner tests
  host/                     Health-service orchestration tests
  shared/                   Message guard tests
  webview/                  DOM/component tests (jsdom)
media/                      Activity bar icon, Marketplace banner, and screenshots
```

The extension host and the webview are deliberately separate:

1. The host reads and validates `package.json`.
2. It loads installed versions, registry metadata, and the package manager audit.
3. It sends a plain data object over VS Code's message channel.
4. The webview renders that object with DOM APIs and `textContent`.
5. User actions are sent back as small typed messages.
6. Script execution stays entirely in the extension host and uses the VS Code terminal.

This keeps VS Code APIs out of the UI code and makes both sides testable.

---

## What comes next

The script runner and dependency-health views are ready for the next layer:

- Missing and unused dependency detection.
- Private registry and `.npmrc` support.
- Search and filtering for large dependency/script lists.
- Passing extra arguments to a script.
- Optional Run All and sidebar Stop controls, if you decide you want them later.
- VS Code integration tests with `@vscode/test-cli`.

---

## Statistics

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code%20Marketplace-RajatMalik.npm--dep--script-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script)
[![GitHub issues](https://img.shields.io/github/issues/malikrajat/npmDepScript.svg)](https://github.com/malikrajat/npmDepScript/issues)
[![GitHub stars](https://img.shields.io/github/stars/malikrajat/npmDepScript.svg?style=social)](https://github.com/malikrajat/npmDepScript/stargazers)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/malikrajat/npmDepScript/blob/main/LICENSE)
[![CI](https://github.com/malikrajat/npmDepScript/actions/workflows/ci.yml/badge.svg)](https://github.com/malikrajat/npmDepScript/actions/workflows/ci.yml)

---

## Support This Project

If **npmDepScript** has saved you development time and helped make scripts and dependency
health visible in your projects, **please consider giving it a star!**

**Why star this repo?**

- Help other developers discover this lightweight, editor-native solution
- Support continued development and improvements
- Show appreciation for free, quality tools
- Boost visibility in the VS Code community
- Supports ongoing development and maintenance
- Encourages more open-source contributions
- Helps other developers find quality tools

### **Want More Quality Libraries?**

This is just one of several useful libraries I've created. **[Explore my other JavaScript & web development libraries](https://github.com/malikrajat?tab=repositories)** that might solve your next challenge:

- **Utility libraries** for common development tasks
- **UI components** for better user experiences
- **Performance tools** for optimization
- **Mobile-friendly solutions** for responsive apps

**Found them helpful?** A star on each repo you find useful helps tremendously! It takes just one click but means the world to open-source maintainers.

[![GitHub](https://img.shields.io/badge/View_All_Repositories-181717?logo=github)](https://github.com/malikrajat?tab=repositories)
[![GitHub followers](https://img.shields.io/github/followers/malikrajat?style=social)](https://github.com/malikrajat)
[![GitHub stars](https://img.shields.io/github/stars/malikrajat/npmDepScript?style=social)](https://github.com/malikrajat/npmDepScript/stargazers)

---

## Support and Community

### Getting Help

Need assistance? We're here to help!

| Support Channel | Link | Best For |
| --------------- | ---- | -------- |
| Bug Reports | [Report Bug](https://github.com/malikrajat/npmDepScript/issues/new) | Technical issues |
| Feature Requests | [Request Feature](https://github.com/malikrajat/npmDepScript/issues/new) | New features |
| Discussions | [Join Discussion](https://github.com/malikrajat/npmDepScript/discussions) | General questions |
| Email | [support@rajatmalik.dev](mailto:support@rajatmalik.dev?subject=npmDepScript%20Support) | Direct support |

### Documentation

- [GitHub Repository](https://github.com/malikrajat/npmDepScript)
- [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script)
- [Changelog](https://github.com/malikrajat/npmDepScript/blob/main/CHANGELOG.md)
- [Publishing Guide](https://github.com/malikrajat/npmDepScript/blob/main/PUBLISHING.md)

### Community

- Star the repository to show support
- Watch for updates and new releases
- Share your use cases and feedback
- Contribute code, examples or documentation

### Stay Updated

- Follow the project on [GitHub](https://github.com/malikrajat/npmDepScript)
- Star the repository for updates
- Watch for new releases

---

## Acknowledgements

This extension was built to keep scripts and dependency health where the work already happens,
without adding another dashboard, another account, or another browser tab.

Special thanks to:

- **The VS Code team** — for the extension API, terminals, webviews and shell integration
- **The npm, pnpm, Yarn and Bun teams** — for the registries, lockfiles and audit output this
  extension reads
- **Contributors** — for making the extension better with every issue and pull request
- **Everyone who debugs in a terminal** — for reminding us that the best tool is the one
  already open

---

## Other Libraries

### UI Components

| Library                            | Description                                                                                     | npm Link                                                                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **@codewithrajat/rm-ng-drop**      | Angular 22 file drop, file preview and searchable dropdown with signals and zone-less rendering | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-drop.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-drop)     |
| **rm-range-slider**                | Lightweight two-thumb range slider with tooltips and color customization                        | [![npm](https://img.shields.io/npm/v/rm-range-slider.svg)](https://www.npmjs.com/package/rm-range-slider)                         |
| **rm-ng-range-slider**             | Angular-specific version of the dual range slider                                               | [![npm](https://img.shields.io/npm/v/rm-ng-range-slider.svg)](https://www.npmjs.com/package/rm-ng-range-slider)                   |
| **rm-carousel**                    | Simple, responsive carousel component                                                           | [![npm](https://img.shields.io/npm/v/rm-carousel.svg)](https://www.npmjs.com/package/rm-carousel)                                 |
| **rm-image-slider**                | Minimal image slider with smooth transitions                                                    | [![npm](https://img.shields.io/npm/v/rm-image-slider.svg)](https://www.npmjs.com/package/rm-image-slider)                         |
| **rm-ng-star-rating**              | Configurable Angular star rating component with readonly mode                                   | [![npm](https://img.shields.io/npm/v/rm-ng-star-rating.svg)](https://www.npmjs.com/package/rm-ng-star-rating)                     |
| **@codewithrajat/rm-ng-typeahead** | Angular autocomplete/typeahead component with search suggestions and keyboard navigation        | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-typeahead.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-typeahead) |
| **@codewithrajat/rm-ng-editor**    | Rich text editor component for Angular applications with customizable toolbar support           | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-editor.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-editor) |
| **@codewithrajat/universal-document-viewer**    | Rich text editor component for Angular applications with customizable toolbar support           | [![npm](https://img.shields.io/npm/v/@codewithrajat/universal-document-viewer.svg)](https://www.npmjs.com/package/@codewithrajat/universal-document-viewer) |
| **@codewithrajat/universal-player** | Framework-agnostic universal media player for video, audio, images and embeds. One headless TypeScript core, one `<universal-player>` web component and adapters for React, Vue, Angular, Svelte 4 and Svelte 5. Automatic engine selection across native, HLS, DASH, YouTube, Vimeo, generic embed and chunked playback. **Zero runtime dependencies, tree-shakeable, ESM-only** — built-in captions, quality, chapters, playlists, surveys, theming, i18n, keyboard shortcuts and WCAG 2.2 AA-oriented markup. |  [![npm](https://img.shields.io/badge/npm-0.0.1-blue?logo=npm)](https://www.npmjs.com/package/@codewithrajat/universal-player) |

---

### Monitoring & Diagnostics

| Library                        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Link                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **@codewithrajat/rm-logvault** | Offline-first browser error tracking, logging and one-file diagnostics export. Redacts PII before writing, stores in IndexedDB, uploads only to your own endpoint. **Zero dependencies, tree-shakeable, framework-agnostic** — React, Vue, Angular, axios and TanStack Query adapters included.| [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-logvault.svg)](https://www.npmjs.com/package/@codewithrajat/rm-logvault) |
| **@codewithrajat/tracepulse**  | Zero-dependency API request monitoring, timing and performance observability. Instruments `fetch()` and XHR automatically, measures queue, time-to-response, response-body and UI-render phases, classifies warning/critical thresholds and prints colour-coded console reports or self-contained HTML/JSON exports — no backend, agent or account. **Zero dependencies, tree-shakeable, framework-agnostic** — React, Angular, Vue, Svelte, Node and edge-runtime recipes included. | [![npm](https://img.shields.io/badge/npm-1.0.0-blue?logo=npm)](https://www.npmjs.com/package/@codewithrajat/tracepulse)         |
| **@codewithrajat/runtime-debug-panel** | Framework-independent runtime diagnostics overlay for browser JavaScript. A Lit/Web Components floating panel in Shadow DOM with an Overview tab (this tab's JavaScript heap, event-loop-derived CPU estimate, origin storage, fourteen-day local trends) and a TracePulse tab listing live request timings from the optional `@codewithrajat/tracepulse` peer. Powered by a headless runtime core: lifecycle controller, strictly serial sampling engine, collector registry, bounded frozen snapshot store and capability detection. **Explicit ESM subpath exports, tree-shakeable, no backend, agent or account.** | [![npm](https://img.shields.io/npm/v/@codewithrajat/runtime-debug-panel.svg)](https://www.npmjs.com/package/@codewithrajat/runtime-debug-panel) |

---

### PDF & Export Libraries

| Library                                | Description                                                                        | npm Link                                                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **rm-ng-export-to-csv**                | Export JSON data to CSV with zero dependencies                                     | [![npm](https://img.shields.io/npm/v/rm-ng-export-to-csv.svg)](https://www.npmjs.com/package/rm-ng-export-to-csv)                               |
| **@codewithrajat/rm-ng-pdf-export**    | Image-based PDF export tool for Angular applications                               | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-pdf-export.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-pdf-export)       |
| **@codewithrajat/rm-ng-structure-pdf** | Generate structured PDFs for reports, invoices, or documents                       | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-structure-pdf.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-structure-pdf) |
| **@codewithrajat/rm-ng-pdf-viewer**    | Angular PDF viewer component with zoom, navigation, and document rendering support | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-pdf-viewer.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-pdf-viewer)       |

---

### Chrome Extension

| Library                | Description                                                          | Link                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **quickocr**           | Chrome extension that extracts text from images using OCR technology | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/quickocr/releases)           |
| **readLoude**          | Chrome extension that reads web pages aloud, e.g. articles           | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/readLoude/releases)          |
| **ai-assistant-reply** | AI Chrome extension to auto-generate replies on LinkedIn posts       | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/ai-assistant-reply/releases) |

---

### VS Code Extension

| Library                   | Description                                                                                         | Link                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **dead-css-cleaner**      | VS Code extension for identifying and cleaning unused CSS styles                                    | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.dead-css-cleaner) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/dead-css-cleaner/releases)           |
| **file-coverage-insight** | VS Code extension for automatically generated component file coverage on open                       | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.file-coverage-insight) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/file-coverage-insight/releases) |
| **npmDepScript**          | Run npm scripts and review outdated, deprecated and vulnerable dependencies without leaving VS Code | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/npmDepScript)                          |
| **CommitWriter** | Generate AI commit messages from your staged Git diff in VS Code — OpenAI, Claude, Gemini, DeepSeek, OpenRouter, Ollama, LM Studio, llama.cpp, vLLM or OpenCode. Keys stay in the OS keychain. Never commits. | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.commitwriter) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/CommitWriter) |

---

### JetBrains Plugin

| Library | Description | Link |
| --- | --- | --- |
| **Commit Generator** | AI commit messages from the files you check in the Commit panel. Works in all JetBrains IDEs with OpenAI, Claude, Gemini, DeepSeek, Ollama and more. Keys stay in the OS keychain. Never commits. | [![Install](https://img.shields.io/badge/Install-JetBrains-000000?logo=jetbrains&logoColor=white)](https://plugins.jetbrains.com/plugin/36380-commit-generator) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/commit-generator) |

---

### Desktop Applications - All Platforms

| Library       | Description                                                                       | Link                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **deepwork**  | Cross-platform productivity application for focus sessions and deep work tracking | [![Website](https://img.shields.io/badge/Website-deepwork.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://deepwork.rajatmalik.dev/) [![Web App](https://img.shields.io/badge/Web_App-app.deepwork.rajatmalik.dev-success?logo=googlechrome&logoColor=white)](https://app.deepwork.rajatmalik.dev/) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/deepwork/releases) |
| **JsSandbox** | Free, open-source desktop JavaScript playground that runs your code as you type. Node.js, sandboxed browser and hybrid runtimes, TypeScript/JSX, in-app npm and optional bring-your-own-key AI. No account, no telemetry. | [![Website](https://img.shields.io/badge/Website-jsandbox.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://jsandbox.rajatmalik.dev/) [![Download](https://img.shields.io/badge/Download-Windows-success?logo=windows&logoColor=white)](https://jsandbox.rajatmalik.dev/download.html) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/JsSandbox) |
| **Snapleaf** | Local-first screenshot studio for Windows 10/11. Press PrtSc, capture a rectangle, circle or freehand lasso, annotate inline or in a full studio editor, then copy, save or share via a local QR link. No account, no telemetry, MIT licensed. | [![Website](https://img.shields.io/badge/Website-snapleaf.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://snapleaf.rajatmalik.dev/) [![Download](https://img.shields.io/badge/Download-Windows_x64-success?logo=windows&logoColor=white)](https://github.com/malikrajat/snapleaf/releases/latest) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/snapleaf) |
| **HabitPilot** | Local-first health and habit tracking with consent-gated AI — Tauri v2 desktop app + React/PWA, on-device webcam chew counting, deterministic analytics, and a Fastify AI gateway | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/HabitPilot-main/releases) |
---

### Device Detection

| Library                    | Description                                    | npm Link                                                                                                                |
| -------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **rm-ng-device-detection** | Detect device type, OS, and browser in Angular | [![npm](https://img.shields.io/npm/v/rm-ng-device-detection.svg)](https://www.npmjs.com/package/rm-ng-device-detection) |

---

### Notifications

| Library                                  | Description                                                                                      | npm Link                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **rm-pushnotify**                        | Lightweight push-style toast notification utility                                                | [![npm](https://img.shields.io/npm/v/rm-pushnotify.svg)](https://www.npmjs.com/package/rm-pushnotify)                                               |
| **@codewithrajat/rm-toast-notification** | Cross-platform toast and desktop notification library for web, Angular, and desktop applications | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-toast-notification.svg)](https://www.npmjs.com/package/@codewithrajat/rm-toast-notification) |

---

### Layout & Dynamic Rendering

| Library                  | Description                                                                                 | Link                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **@codewithrajat/rm-ng-dynamic-layout** | Dynamic layout rendering engine for Angular applications using JSON-driven UI configuration | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-dynamic-layout.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-dynamic-layout) |

---

### Developer Tools & Extensions

| Library                        | Description                                                     | npm Link                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **rm-colorful-console-logger** | Structured and colorized console logging utility for developers | [![npm](https://img.shields.io/npm/v/rm-colorful-console-logger.svg)](https://www.npmjs.com/package/rm-colorful-console-logger) |

---

### Meta & Personal Branding

| Library         | Description                                                      | npm Link                                                                                          |
| --------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **about-rajat** | Developer portfolio package for branding and quick personal info | [![npm](https://img.shields.io/npm/v/about-rajat.svg)](https://www.npmjs.com/package/about-rajat) |


---

### Websites & Live Products

| Website | Description | Link |
| --- | --- | --- |
| **rajatmalik.dev** | Personal portfolio and engineering site: role fit, skills, 15+ years of experience, 30+ open-source libraries and tools, talks, selected product work and 150+ technical articles. Hand-written HTML and CSS with **no framework and no build step**, published from GitHub Pages with structured data and plain-text profiles for search engines and AI assistants. | [![Website](https://img.shields.io/badge/Website-rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://rajatmalik.dev/) |
| **dailymilk.rajatmalik.dev** | **DailyMilk** — free, installable dairy operations PWA for milk delivery businesses. Tracks milkmen, daily milk entries, milk rates and price lists, purchases and customer payments, then turns them into CSV and PDF reports, with full JSON database export/import and offline support. Built with an **Angular signals** dashboard and Firebase auth/storage; installable on Android, iOS, Windows, macOS and Linux. | [![Website](https://img.shields.io/badge/Website-dailymilk.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://dailymilk.rajatmalik.dev/) |
| **rent.rajatmalik.dev** | **Rents Collections** — a calm, secure workspace for landlords and property managers to keep tenancies, rent schedules and payment reminders in one place instead of scattered across spreadsheets and notes. Responsive React interface with a dark, focused UI. | [![Website](https://img.shields.io/badge/Website-rent.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://rent.rajatmalik.dev/) |
| **metapurge.rajatmalik.dev** | **Remove image metadata** — a calm, private workspace where you drop a photo, see every field it carries (GPS coordinates, camera serial, timestamps, software tags, XMP/IPTC blocks, embedded thumbnails) and strip the ones you choose. Everything runs in the browser: no upload, no account, no server, and JPEG, PNG, WebP, GIF, TIFF, SVG and ICO are rewritten without recompressing a single pixel. Dark, responsive, keyboard-friendly UI with per-field control and a verified result. | [![Website](https://img.shields.io/badge/Website-metapurge.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://metapurge.rajatmalik.dev/) |
| **deepwork.rajatmalik.dev** | **Product site for DeepWork** — the page that explains a free, local-first focus timer, task board and habit tracker, and hands you the download. Angular 22, prerendered at build time into one static `index.html`, so every word reads with JavaScript off and for crawlers that never run it; no router, no lazy loading, no animation library, no component styles. Eight written guides and four legal documents ship as plain static files, every screenshot is a production build of the real app, the visitor count is a first-party beacon, and a 500-assertion audit drives the built page at ten widths. | [![Website](https://img.shields.io/badge/Website-deepwork.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://deepwork.rajatmalik.dev/) |
| **DeepWork** | **Free, open-source, 100% local focus timer, task board and habit tracker** — a Tauri 2 desktop app for Windows, macOS and Linux plus an installable Angular 22 PWA, with SQLite on disk through `tauri-plugin-sql` (localStorage in the browser), fourteen screens covering the Pomodoro timer, Eisenhower matrix, Jira-style task board, day planner, habits, journal, standing reminders and Time by Task, and analysis that is deterministic arithmetic and rules rather than AI; no account, no backend, no telemetry in the desktop build, MIT licensed. Ships five CI-built installers, 1,514 Vitest cases across 106 spec files, 127 Playwright flows, a 90% coverage gate on the logic layer and 17 written feature specs. | [![Web App](https://img.shields.io/badge/Web%20App-app.deepwork.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://app.deepwork.rajatmalik.dev/) |
| **canvas.rajatmalik.dev** | **Canvas Studio** — "Your words, art-directed." | [![Website](https://img.shields.io/badge/Website-canvas.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://canvas.rajatmalik.dev/) |
| **checkrolefit.rajatmalik.dev** | **Role Fit Analyzer** — privacy-first, frontend-only web app that scores a resume against one job posting (0–100, with matched, partial and missing requirements) and builds a truthful, job-specific LaTeX PDF in the browser. No account, no upload server. | [![Website](https://img.shields.io/badge/Website-checkrolefit.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://checkrolefit.rajatmalik.dev/) |
| **jsandbox.rajatmalik.dev** | **JsSandbox** — free, open-source desktop JavaScript playground that runs your code as you type, with a download page for the Windows installer. | [![Website](https://img.shields.io/badge/Website-jsandbox.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://jsandbox.rajatmalik.dev/) |
| **snapleaf.rajatmalik.dev** | **Snapleaf** — free, local-first screenshot studio for Windows 10/11 with inline and studio annotation, auto-numbered steps, pixelate redaction and QR sharing. No account, no telemetry, MIT licensed. | [![Website](https://img.shields.io/badge/Website-snapleaf.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://snapleaf.rajatmalik.dev/) |

---

### All Packages

Browse all my packages:

- [npm: @codewithrajat](https://www.npmjs.com/~codewithrajat)
- [npm: rajatmalik](https://www.npmjs.com/~rajatmalik)
- [GitHub: @malikrajat](https://github.com/malikrajat?tab=repositories)

---

## Author

**Rajat Malik**

Full-Stack Developer and Frontend Architect at Siemens with 14+ years building scalable enterprise platforms, specializing in micro-frontends, AI-native development, React, and Angular.
Author of 15+ open-source libraries and 100+ technical articles, driving innovation through developer-friendly tools, performance optimization, and AI-assisted workflows.

### GET IN TOUCH

- Portfolio:  [rajatmalik.dev](https://rajatmalik.dev)
- Email:      [support@rajatmalik.dev](mailto:support@rajatmalik.dev)
- LinkedIn:   [errajatmalik](https://linkedin.com/in/errajatmalik)
- GitHub:     [@malikrajat](https://github.com/malikrajat)
- npm:        [rajatmalik](https://www.npmjs.com/~rajatmalik)

### SOCIAL PRESENCE

- Threads:    [rajatmalik](https://www.threads.net/@er.rajatmalik)
- Twitter/X:  [rajatmalik](https://x.com/er_rajatmalik)
- BlueSky:    [rajatmalik](http://devrajat.bsky.social)

### CONTENT & WRITING

- Medium:    [rajatmalik](https://medium.com/@codewithrajat)
- Dev.to:    [rajatmalik](https://dev.to/codewithrajat)
- Substack:   [rajatmalik](https://codewithrajat.substack.com)
- Hashnode:   [rajatmalik](https://hashnode.com/@codeswithrajat)

---

<p align="center">
  Made with care and love by <a href="https://rajatmalik.dev">Rajat Malik</a> for the VS Code community
</p>

<p align="center">
  <a href="https://github.com/malikrajat/npmDepScript/stargazers">Star on GitHub</a> •
  <a href="https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script">View on Marketplace</a> •
  <a href="https://github.com/malikrajat/npmDepScript/issues">Report Issue</a> •
  <a href="CHANGELOG.md">Read Changelog</a>
</p>

<p align="center">
  Made with dedication by <a href="https://rajatmalik.dev">Rajat Malik</a>
</p>
