# Contributing to npmDepScript

Thanks for taking the time to contribute. Issues and pull requests are welcome.

## Development setup

```bash
pnpm install
pnpm build
```

Open the folder in VS Code and press **F5** to launch the Extension Development Host.

## Before opening a pull request

Run:

```bash
pnpm check
pnpm test
```

Both must pass. `pnpm check` covers formatting, lint, and TypeScript type checking.

## Pull requests

- Keep changes focused and explain the user-facing behavior in the description.
- Add or update tests when behavior changes.
- Update `CHANGELOG.md` for user-visible changes.
- Do not commit `node_modules/`, `dist/`, or `.vsix` files.

## Reporting issues

Include:

- VS Code version
- Operating system
- The relevant `package.json` scripts and package manager
- Steps to reproduce
- Any error messages from the extension or the terminal

Open issues at <https://github.com/malikrajat/npmDepScript/issues>.
