# Contributing to Log Lens

Thanks for helping improve Log Lens.

## Before you start

- Use Node.js 20 or newer.
- Use npm (the repository includes `package-lock.json`).
- Keep the extension free of network code. The only external handoff is `mailto:`.
- Do not add shell or workspace command execution.
- Keep the webview free of Node imports and keep host code free of DOM imports.

## Setup

```bash
npm install
npm run build
```

Press **F5** to launch the Extension Development Host.

## Quality gate

```bash
npm run check
```

This runs strict type checking, type-aware ESLint, unit tests, and integration tests.

Useful individual commands:

```bash
npm run typecheck
npm run lint
npm run lint:fix
npm run format
npm run test:unit
npm run test:integration
npm run coverage
```

## Architecture rules

- `src/core` is pure TypeScript with no VS Code or Node-specific imports where practical.
- `src/services` orchestrates core code through small ports (`FileSaverPort`,
  `ExternalOpenerPort`, `TrustGatePort`, and so on).
- `src/host` is the only layer allowed to import `vscode`.
- `src/webview` is browser-only and uses `textContent`/DOM APIs for untrusted data.
- Webview messages must be validated in `src/shared/protocol.ts`.
- Secrets must be redacted before persistence and again before every output.

## Pull requests

- Add or update tests for behavior changes.
- Update `README.md`, `CHANGELOG.md`, and `docs/API.md` when the public surface changes.
- Run `npm run check` and `npm run vsix` before opening the pull request.
- Keep commits focused and describe the user-visible change.

## Reporting security issues

Do not open a public issue for a vulnerability. Email **support@rajatmalik.dev** with steps
to reproduce and the affected version.
