# Publishing npmDepScript 2.0.0 to the VS Code Marketplace

This is the copy-paste guide for publishing **RajatMalik.npm-dep-script**.

## 1. Verify the build

Run these from the project root:

```powershell
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
pnpm vsix
```

The package is created as `npm-dep-script-2.0.0.vsix`.

## 2. Push the repository to GitHub

The Marketplace README uses relative images. `vsce` rewrites them to
`https://github.com/malikrajat/npmDepScript/raw/main/...`, so the banner and screenshots must
exist on the `main` branch before publishing.

This folder is already initialized as a Git repository with a local `main` branch, two
commits, and `origin` set to `https://github.com/malikrajat/npmDepScript.git`. Push it:

```powershell
git push -u origin main
```

If the remote repository already has commits, pull first:

```powershell
git pull origin main --allow-unrelated-histories
git push -u origin main
```

For reference, this is the setup that was already done locally:

```powershell
git init -b main
git add .
git commit -m "npmDepScript 2.0.0"
git remote add origin https://github.com/malikrajat/npmDepScript.git
```

Confirm these files are on GitHub before continuing:

- `media/icon.png`
- `media/marketplace-banner.png`
- `media/screenshots/dashboard-scripts.png`
- `media/screenshots/dashboard-dependencies.png`
- `media/screenshots/sidebar-scripts.png`

## 3. Create the Marketplace publisher

1. Open <https://marketplace.visualstudio.com/manage>.
2. Sign in with the Microsoft account you want to publish under.
3. Create a publisher if you do not have one.
4. Set the publisher **ID** to `RajatMalik` (it must match `package.json`).

## 4. Create a Personal Access Token

1. Open <https://dev.azure.com> and sign in with the same Microsoft account.
2. Open **User settings** → **Personal access tokens** → **New Token**.
3. Set **Organization** to **All accessible organizations**.
4. Set **Scopes** to **Custom defined**, then enable **Marketplace** → **Manage**.
5. Create the token and copy it immediately. Do not share it or commit it.

## 5. Log in and publish

```powershell
pnpm exec vsce login RajatMalik
```

Paste the token when prompted. Then publish:

```powershell
pnpm publish:marketplace
```

`publish:marketplace` runs `vscode:prepublish` automatically, rebuilds the extension, and
uploads version `2.0.0`.

If you prefer to call `vsce` directly:

```powershell
pnpm exec vsce publish --no-dependencies --githubBranch main
```

To publish a pre-release build instead:

```powershell
pnpm exec vsce publish --pre-release --no-dependencies --githubBranch main
```

## 6. Verify the listing

Open:

<https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script>

Check that:

- The version is `2.0.0`.
- The icon and gallery banner appear.
- The README banner and screenshots load.
- The Install button works.

The Marketplace can take a few minutes to refresh after the first publish.

## 7. Releasing future versions

Every publish must use a higher version. For example:

```powershell
pnpm version patch --no-git-tag-version
pnpm check
pnpm test
pnpm publish:marketplace
```

Use `pnpm version minor --no-git-tag-version` or
`pnpm version major --no-git-tag-version` for larger releases. Update `CHANGELOG.md` before
publishing.

Also update the static release badge near the top of `README.md`:

```text
https://img.shields.io/badge/release-<version>-2ea44f
```

## Troubleshooting

- **401 or 403** — the token expired or lacks **Marketplace → Manage** permission. Create a
  new token and run `pnpm exec vsce login RajatMalik` again.
- **Publisher not found** — the publisher ID in `package.json` does not match the ID at
  <https://marketplace.visualstudio.com/manage>.
- **Version already exists** — bump `version` in `package.json`; the Marketplace does not
  overwrite an existing version.
- **Broken README images** — push the `media` folder to the `main` branch on GitHub, then
  publish again.
- **README shows “retired badge”** — shields.io retired the
  `visual-studio-marketplace/v/...` and `.../i/...` badge endpoints. The extension is not
  retired; version 1.0.1 and newer replace those with a static Marketplace badge. Publish
  2.0.0 or newer.
- **Wrong account cached** — run `pnpm exec vsce logout RajatMalik`, then log in again.

## Final checklist

- [ ] `pnpm check` passes.
- [ ] `pnpm test` passes.
- [ ] `package.json` version is `2.0.0`.
- [ ] Publisher ID is `RajatMalik`.
- [ ] Repository is pushed to `main`.
- [ ] Marketplace publisher exists.
- [ ] PAT has **Marketplace → Manage**.
- [ ] `npm-dep-script-2.0.0.vsix` was created successfully.
- [ ] The Marketplace listing shows version `2.0.0`, the icon, and the screenshots.
