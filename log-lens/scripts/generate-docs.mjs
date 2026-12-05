import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const MEDIA = join(ROOT, 'media');
const DOCS = join(ROOT, 'docs');
const DEMO = join(DOCS, 'demo');
const SHOTS = join(DOCS, 'screenshots');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter((candidate) => typeof candidate === 'string');

function findChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'Chrome or Edge was not found. Set CHROME_PATH to generate documentation screenshots.',
  );
}

function run(command, args, timeout = 60_000) {
  return new Promise((resolvePromise, reject) => {
    execFile(command, args, { timeout, windowsHide: true }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`${command} failed: ${stderr || stdout || error.message}`));
        return;
      }
      resolvePromise();
    });
  });
}

async function renderScreenshot(name, html, width, height, options = {}) {
  const chrome = findChrome();
  const profile = await mkdtemp(join(tmpdir(), 'log-lens-docs-'));
  const htmlPath = join(DEMO, `${name}.html`);
  const outputPath = join(SHOTS, `${name}.png`);
  await writeFile(htmlPath, html, 'utf8');
  const url = pathToFileURL(htmlPath).href;

  const commonArgs = [
    '--headless=new',
    '--disable-gpu',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--no-first-run',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    `--screenshot=${outputPath}`,
    `--virtual-time-budget=${options.virtualTimeBudget ?? 1200}`,
  ];
  if (options.transparent) {
    commonArgs.push('--default-background-color=00000000');
  }

  try {
    await run(chrome, [...commonArgs, url]);
  } catch (error) {
    if (String(error).includes('headless=new')) {
      const fallback = commonArgs.map((arg) => (arg === '--headless=new' ? '--headless' : arg));
      await run(chrome, [...fallback, url]);
    } else {
      throw error;
    }
  } finally {
    await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  }
  console.log(`[log-lens docs] wrote docs/screenshots/${name}.png`);
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const now = Date.now();
const demoEntries = [
  {
    id: 'demo-1',
    timestamp: now - 2 * 60 * 1000,
    level: 'error',
    source: 'terminal',
    message: 'Terminal command failed with exit code 1: pnpm run build',
    details:
      'Terminal: build\nWorking directory: D:\\projects\\checkout\\web\nCommand: pnpm run build\nDuration: 48.2s',
    stack:
      "error TS2322: Type 'string | undefined' is not assignable to type 'string'.\n  at src/config/env.ts:42:11\n  at createRuntime (src/runtime.ts:18:9)\n  at runBuild (scripts/build.ts:64:3)",
    code: '1',
    workspace: 'checkout',
    tags: ['failure', 'terminal'],
  },
  {
    id: 'demo-2',
    timestamp: now - 6 * 60 * 1000,
    level: 'error',
    source: 'task',
    message: 'Task failed with exit code 2: test:integration',
    details: 'Task source: workspace\nScope: checkout',
    code: '2',
    workspace: 'checkout',
    tags: ['failure', 'task'],
  },
  {
    id: 'demo-3',
    timestamp: now - 11 * 60 * 1000,
    level: 'error',
    source: 'process',
    message: "TypeError: Cannot read properties of undefined (reading 'map')",
    details: 'Origin: uncaughtException',
    stack:
      "TypeError: Cannot read properties of undefined (reading 'map')\n  at collectRoutes (src/router.ts:87:19)\n  at async bootstrap (src/server.ts:31:5)",
    workspace: 'checkout',
    tags: ['failure', 'process'],
  },
  {
    id: 'demo-4',
    timestamp: now - 19 * 60 * 1000,
    level: 'error',
    source: 'dependency-audit',
    message: 'Audit failed: registry request timed out after 30s',
    details: 'Package: @acme/runtime\nRegistry: https://registry.npmjs.org\nAttempt: 2 of 2',
    code: 'ETIMEDOUT',
    workspace: 'checkout',
    tags: ['failure', 'audit'],
  },
];

const demoSnapshot = {
  entries: demoEntries,
  stats: {
    total: demoEntries.length,
    byLevel: { trace: 0, debug: 0, info: 0, warn: 0, error: demoEntries.length, fatal: 0 },
    errors: demoEntries.length,
    warnings: 0,
    lastErrorAt: demoEntries[0].timestamp,
  },
  sources: [
    { id: 'terminal', label: 'Terminal failures' },
    { id: 'task', label: 'Task failures' },
    { id: 'process', label: 'Extension host' },
    { id: 'dependency-audit', label: 'Dependency audit' },
  ],
  settings: {
    captureLevel: 'error',
    maxEntries: 2000,
    retentionDays: 30,
    supportEmail: 'support@rajatmalik.dev',
    statusBarEnabled: true,
    captureTerminalFailures: true,
    captureTaskFailures: true,
    captureProcessErrors: true,
    emailMaxCharacters: 12000,
    screenshotMaxEntries: 150,
  },
  environment: {
    appName: 'Visual Studio Code',
    extensionId: 'RajatMalik.log-lens',
    extensionVersion: '1.1.0',
    vscodeVersion: '1.95.0',
    nodeVersion: '20.18.0',
    os: 'Windows_NT 10.0.26100 (x64)',
    locale: 'en',
    workspaceName: 'checkout',
    workspaceFolders: ['checkout'],
    isTrusted: true,
  },
  extensionVersion: '1.1.0',
  trusted: true,
};

const panelHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Log Lens panel</title>
<style>
:root {
  --vscode-editor-background: #0b1220;
  --vscode-editorWidget-background: #111c31;
  --vscode-sideBar-background: #0e1728;
  --vscode-panel-border: #26344d;
  --vscode-editor-foreground: #e6edf7;
  --vscode-descriptionForeground: #9fb0c8;
  --vscode-textLink-foreground: #4da3ff;
  --vscode-errorForeground: #f14c4c;
  --vscode-editorWarning-foreground: #f5a623;
  --vscode-charts-blue: #4da3ff;
  --vscode-charts-purple: #b18cff;
  --vscode-charts-foreground: #8b9bb4;
  --vscode-charts-red: #ff4d6d;
  --vscode-testing-iconPassed: #4ec9b0;
  --vscode-button-background: #2f6fbe;
  --vscode-button-hoverBackground: #3d84d8;
  --vscode-button-secondaryBackground: rgba(255,255,255,.07);
  --vscode-button-secondaryHoverBackground: rgba(255,255,255,.13);
  --vscode-input-background: #0c1626;
  --vscode-input-border: #26344d;
  --vscode-focusBorder: #4da3ff;
  --vscode-dropdown-background: #111c31;
  --vscode-notifications-background: #111c31;
  --vscode-textCodeBlock-background: #0a1322;
}
html, body { margin: 0; height: 100%; overflow: hidden; }
</style>
<link rel="stylesheet" href="${pathToFileURL(join(DIST, 'webview.css')).href}" />
</head>
<body>
<div id="root" class="app-root"></div>
<script>
const demoSnapshot = ${JSON.stringify(demoSnapshot)};
window.acquireVsCodeApi = () => ({
  postMessage(message) {
    if (message && message.type === 'ready') {
      setTimeout(() => window.postMessage({ type: 'snapshot', snapshot: demoSnapshot }, '*'), 40);
    }
  },
  getState() { return undefined; },
  setState() {},
});
setTimeout(() => {
  const first = document.querySelector('.entry-summary');
  if (first) first.click();
}, 700);
</script>
<script src="${pathToFileURL(join(DIST, 'webview.js')).href}"></script>
</body>
</html>`;

const iconSvg = await readFile(join(MEDIA, 'icon.svg'), 'utf8');
const iconDataUrl = `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString('base64')}`;

const shared = `
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
  body {
    background: #0b1220;
    color: #e6edf7;
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 13px;
  }
  .window { display: flex; flex-direction: column; height: 100%; background: #0b1220; }
  .titlebar {
    display: flex; align-items: center; gap: 12px; height: 38px; padding: 0 14px;
    background: #0e1728; border-bottom: 1px solid #26344d; color: #9fb0c8; font-size: 12px;
  }
  .traffic { display: flex; gap: 7px; margin-right: 6px; }
  .traffic i { width: 10px; height: 10px; border-radius: 50%; display: block; background: #3a4a63; }
  .traffic i:nth-child(1) { background: #f06b64; }
  .traffic i:nth-child(2) { background: #e8b955; }
  .traffic i:nth-child(3) { background: #59c77a; }
  .titlebar .crumbs { color: #c7d4e5; font-weight: 600; }
  .workspace { display: flex; flex: 1; min-height: 0; }
  .activity {
    width: 52px; flex: none; background: #0e1728; border-right: 1px solid #26344d;
    display: flex; flex-direction: column; align-items: center; gap: 18px; padding-top: 16px; color: #7e91aa;
  }
  .activity .active { color: #4da3ff; }
  .activity svg { width: 22px; height: 22px; }
  .main { flex: 1; min-width: 0; position: relative; overflow: hidden; }
  .statusbar {
    display: flex; align-items: center; justify-content: space-between; height: 26px; padding: 0 12px;
    background: #12233f; color: #b8c8dd; font-size: 11px; border-top: 1px solid #26344d;
  }
  .statusbar .left, .statusbar .right { display: flex; align-items: center; gap: 14px; }
  .statusbar .badge { color: #fff; background: #b43a3a; border-radius: 3px; padding: 1px 7px; }
  .muted { color: #9fb0c8; }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; border-radius: 999px; border: 1px solid #26344d; color: #9fb0c8; font-size: 11.5px; }
  .pill.accent { color: #4da3ff; border-color: rgba(77,163,255,.45); background: rgba(77,163,255,.09); }
  .pill.success { color: #4ec9b0; border-color: rgba(78,201,176,.45); background: rgba(78,201,176,.09); }
  .pill.warn { color: #f5a623; border-color: rgba(245,166,35,.45); background: rgba(245,166,35,.09); }
  .icon-btn { width: 30px; height: 30px; border: 1px solid #26344d; border-radius: 6px; background: #111c31; color: #9fb0c8; display: grid; place-items: center; }
  .icon-btn svg { width: 16px; height: 16px; }
  .btn {
    display: inline-flex; align-items: center; gap: 7px; border: 1px solid transparent; border-radius: 6px;
    background: #2f6fbe; color: #fff; font-size: 12px; font-weight: 600; padding: 7px 14px;
  }
  .btn.secondary { background: rgba(255,255,255,.06); border-color: #26344d; color: #e6edf7; }
  .btn svg { width: 15px; height: 15px; }
  svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .pill svg, .status-error svg, .banner svg, .toast svg, .command svg, .palette-input svg { width: 14px; height: 14px; flex: none; }
  .overlay { position: absolute; inset: 0; background: rgba(4,9,18,.62); backdrop-filter: blur(2px); display: grid; place-items: center; }
  .toast {
    display: flex; align-items: flex-start; gap: 10px; padding: 11px 13px; border-radius: 8px;
    border: 1px solid #26344d; border-left: 3px solid #4ec9b0; background: #111c31; color: #e6edf7;
    box-shadow: 0 14px 40px rgba(0,0,0,.4); font-size: 12px;
  }
  .toast svg { color: #4ec9b0; width: 16px; height: 16px; flex: none; margin-top: 1px; }
`;

function icon(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function iconPaths() {
  return {
    mail: icon('<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>'),
    list: icon(
      '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    ),
    camera: icon('<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>'),
    check: icon('<path d="m5 12 4 4L19 6"/>'),
    alert: icon('<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5"/><path d="M12 18h.01"/>'),
    download: icon('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>'),
    search: icon(
      '<path d="M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z"/><path d="m16 16 5 5"/>',
    ),
    settings: icon(
      '<path d="M4 7h7"/><path d="M15 7h5"/><path d="M4 17h3"/><path d="M11 17h9"/><path d="M13 4v6"/><path d="M9 14v6"/>',
    ),
    folder: icon('<path d="M3 6h7l2 2h9v10H3z"/>'),
    image: icon(
      '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="10" r="1.5"/><path d="m21 15-5-5L5 19"/>',
    ),
  };
}

const icons = iconPaths();

const emailBody = `Hello Log Lens support,

Please review the log report below.

LOG LENS REPORT
===============

Generated: ${new Date(now).toISOString()}

ENVIRONMENT
-----------
Extension: Log Lens 1.1.0 (RajatMalik.log-lens)
VS Code: 1.95.0
OS: Windows_NT 10.0.26100 (x64)
Workspace: checkout
Workspace trusted: yes

SUMMARY
-------
Total: 4   Errors: 4   Warnings: 0

ENTRIES
-------
[${new Date(demoEntries[0].timestamp).toISOString()}] ERROR Terminal failures: Terminal command failed with exit code 1: pnpm run build
Details:
Command: pnpm run build
Duration: 48.2s
Stack:
error TS2322: Type 'string | undefined' is not assignable to type 'string'.
  at src/config/env.ts:42:11

[${new Date(demoEntries[1].timestamp).toISOString()}] ERROR Task failures: Task failed with exit code 2: test:integration
Code: 2

[${new Date(demoEntries[2].timestamp).toISOString()}] ERROR Extension host: TypeError: Cannot read properties of undefined (reading 'map')
Stack:
TypeError: Cannot read properties of undefined (reading 'map')
  at collectRoutes (src/router.ts:87:19)

... 1 more entry.

Generated locally by Log Lens. Common secrets were redacted before this report was written.
No data was uploaded or sent automatically.`;

const installationHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${shared}
  .ext-layout { display: flex; flex: 1; min-height: 0; }
  .ext-sidebar { width: 310px; border-right: 1px solid #26344d; background: #0e1728; padding: 14px; }
  .ext-sidebar h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .09em; color: #9fb0c8; margin: 0 0 10px; }
  .search { display: flex; align-items: center; gap: 8px; padding: 7px 9px; border: 1px solid #4da3ff; border-radius: 6px; background: #0c1626; color: #9fb0c8; margin-bottom: 12px; }
  .search svg { width: 15px; height: 15px; }
  .item { display: flex; gap: 10px; padding: 9px 8px; border-radius: 7px; color: #c7d4e5; align-items: center; }
  .item.active { background: rgba(77,163,255,.14); border: 1px solid rgba(77,163,255,.35); }
  .item img { width: 34px; height: 34px; border-radius: 7px; }
  .item .name { font-weight: 600; }
  .item .desc { font-size: 11px; color: #8fa2bb; }
  .detail { flex: 1; padding: 38px 48px; overflow: hidden; position: relative; background: radial-gradient(circle at 70% 0%, rgba(77,163,255,.09), transparent 38%); }
  .detail-head { display: flex; align-items: flex-start; gap: 22px; }
  .detail-head img { width: 96px; height: 96px; border-radius: 19px; box-shadow: 0 16px 40px rgba(0,0,0,.35); }
  .detail h1 { margin: 2px 0 5px; font-size: 32px; letter-spacing: -.03em; }
  .detail .meta { color: #9fb0c8; font-size: 12px; }
  .detail .desc { margin: 26px 0 18px; max-width: 890px; color: #c7d4e5; font-size: 15px; line-height: 1.55; }
  .feature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 20px; max-width: 900px; }
  .feature { padding: 12px 14px; border: 1px solid #26344d; border-radius: 9px; background: #111c31; color: #c7d4e5; font-size: 12.5px; }
  .feature strong { display: block; color: #e6edf7; margin-bottom: 3px; }
  .feature code { color: #4da3ff; font-family: Consolas, monospace; }
  .preview { margin-top: 25px; border: 1px solid #26344d; border-radius: 10px; width: 900px; max-height: 250px; object-fit: cover; object-position: top; box-shadow: 0 18px 50px rgba(0,0,0,.35); }
  .install { margin-left: auto; display: flex; gap: 8px; align-items: center; }
  .chips { display: flex; gap: 7px; margin: 8px 0 0; }
</style></head><body><div class="window">
  <div class="titlebar"><div class="traffic"><i></i><i></i><i></i></div><span>Extensions — Visual Studio Code</span></div>
  <div class="ext-layout">
    <aside class="activity">${icons.search}${icons.folder}${icons.image}${icons.settings}</aside>
    <aside class="ext-sidebar">
      <h2>Extensions</h2>
      <div class="search">${icons.search}<span>Log Lens</span></div>
      <div class="item active"><img src="${iconDataUrl}" alt=""><div><div class="name">Log Lens</div><div class="desc">Capture and report error logs</div></div></div>
      <div class="item"><div style="width:34px;height:34px;border-radius:7px;background:#2a3a55;display:grid;place-items:center">ES</div><div><div class="name">ESLint</div><div class="desc">Integrates ESLint into VS Code</div></div></div>
      <div class="item"><div style="width:34px;height:34px;border-radius:7px;background:#2a3a55;display:grid;place-items:center">P</div><div><div class="name">Prettier</div><div class="desc">Code formatter</div></div></div>
      <div class="item"><div style="width:34px;height:34px;border-radius:7px;background:#2a3a55;display:grid;place-items:center">G</div><div><div class="name">GitLens</div><div class="desc">Supercharge Git</div></div></div>
    </aside>
    <main class="detail">
      <div class="detail-head">
        <img src="${iconDataUrl}" alt="Log Lens icon">
        <div>
          <h1>Log Lens</h1>
          <div class="meta">RajatMalik · v1.1.0 · Local-only error reporting</div>
          <div class="chips"><span class="pill accent">Errors</span><span class="pill">Logging</span><span class="pill">Diagnostics</span><span class="pill success">No network</span></div>
        </div>
        <div class="install"><button class="btn">Install</button><button class="icon-btn">${icons.settings}</button></div>
      </div>
      <p class="desc">Capture, review, search, screenshot, email, and export error and failure logs from VS Code. Persisted across restarts, redacted before storage, and saved locally — nothing is uploaded.</p>
      <div class="pill success">${icons.check} Works standalone or as a reusable API for other extensions</div>
      <div class="feature-grid">
        <div class="feature"><strong>Error-first capture</strong>Terminal failures, task failures, extension-host errors, and API entries.</div>
        <div class="feature"><strong>Search and filter</strong>Level, source, free text, and time range filters in one panel.</div>
        <div class="feature"><strong>Email and export</strong>Pre-filled <code>mailto:</code> handoff and complete <code>.log</code> reports.</div>
        <div class="feature"><strong>Local screenshot</strong>Render the filtered panel to PNG without uploading it.</div>
      </div>
      <img class="preview" src="data:image/png;base64,__PANEL_PREVIEW__" alt="Log Lens panel preview">
    </main>
  </div>
  <div class="statusbar"><div class="left"><span>main*</span><span>0 problems</span></div><div class="right"><span>Ln 1, Col 1</span><span>UTF-8</span><span>Log Lens: 4 errors</span></div></div>
</div></body></html>`;

const emailHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${shared}
  .mail { flex: 1; display: flex; min-height: 0; }
  .rail { width: 70px; background: #0e1728; border-right: 1px solid #26344d; display: flex; flex-direction: column; align-items: center; gap: 20px; padding-top: 18px; color: #8fa2bb; }
  .rail svg { width: 20px; height: 20px; }
  .mail-list { width: 320px; border-right: 1px solid #26344d; background: #0d1727; padding: 14px; }
  .mail-list h2 { margin: 0 0 12px; font-size: 14px; }
  .mail-row { padding: 11px 10px; border-radius: 7px; margin-bottom: 4px; color: #9fb0c8; }
  .mail-row.active { background: rgba(77,163,255,.14); color: #e6edf7; }
  .mail-row strong { display: block; color: inherit; font-size: 12px; }
  .mail-row span { font-size: 11px; }
  .compose { flex: 1; background: #0b1220; display: flex; flex-direction: column; min-width: 0; }
  .compose-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; border-bottom: 1px solid #26344d; }
  .compose-head h1 { margin: 0; font-size: 16px; }
  .compose-actions { display: flex; gap: 8px; }
  .fields { padding: 4px 20px; border-bottom: 1px solid #26344d; }
  .field { display: flex; gap: 12px; padding: 8px 0; border-bottom: 1px solid rgba(38,52,77,.55); font-size: 12.5px; }
  .field:last-child { border-bottom: 0; }
  .field label { width: 70px; color: #8fa2bb; }
  .field .value { color: #e6edf7; }
  .body { flex: 1; overflow: hidden; padding: 18px 24px; }
  .body pre { margin: 0; font-family: "Cascadia Code", Consolas, monospace; font-size: 11.4px; line-height: 1.55; color: #c7d4e5; white-space: pre-wrap; }
  .body .hl { color: #f14c4c; }
  .blocked { color: #f5a623; }
  .footnote { position: absolute; right: 22px; bottom: 48px; }
  .mail .main { display: flex; flex: 1; }
  .banner { margin: 10px 20px 0; padding: 9px 12px; border: 1px solid rgba(78,201,176,.4); border-radius: 7px; background: rgba(78,201,176,.08); color: #4ec9b0; display: flex; gap: 8px; align-items: center; font-size: 11.5px; }
</style></head><body><div class="window">
  <div class="titlebar"><div class="traffic"><i></i><i></i><i></i></div><span>Mail — New message</span></div>
  <div class="mail">
    <aside class="rail">${icons.mail}${icons.list}${icons.folder}${icons.settings}</aside>
    <aside class="mail-list">
      <h2>Inbox</h2>
      <div class="mail-row"><strong>Build notifications</strong><span>CI · 2h</span></div>
      <div class="mail-row active"><strong>Log Lens report</strong><span>Draft · now</span></div>
      <div class="mail-row"><strong>Team digest</strong><span>Friday · 9:12 AM</span></div>
    </aside>
    <main class="compose">
      <div class="compose-head"><h1>New report</h1><div class="compose-actions"><button class="btn secondary">Save draft</button><button class="btn">Send</button></div></div>
      <div class="banner">${icons.mail} Pre-filled by Log Lens with a <b>mailto:</b> handoff. Nothing was sent automatically.</div>
      <div class="fields">
        <div class="field"><label>To</label><span class="value">support@rajatmalik.dev</span></div>
        <div class="field"><label>Subject</label><span class="value">[Log Lens] 4 errors in checkout</span></div>
        <div class="field"><label>Attach</label><span class="value muted">Use Export Logs for the complete report</span></div>
      </div>
      <div class="body"><pre>${escapeHtml(emailBody)
        .replaceAll('ERROR', '<span class="hl">ERROR</span>')
        .replaceAll('[REDACTED]', '<span class="blocked">[REDACTED]</span>')}</pre></div>
    </main>
  </div>
  <div class="statusbar"><div class="left"><span>Connected</span><span class="muted">Draft saved locally</span></div><div class="right"><span>No data sent by Log Lens</span></div></div>
</div></body></html>`;

function modalShell(backgroundImage, content) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${shared}
    .backdrop { position: absolute; inset: 0; }
    .backdrop img { width: 100%; height: 100%; object-fit: cover; object-position: top; filter: brightness(.55) blur(1px); }
    .modal {
      position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: 720px; border: 1px solid #3a4d6b; border-radius: 9px; background: #111c31;
      box-shadow: 0 28px 80px rgba(0,0,0,.6); overflow: hidden;
    }
    .modal-head { padding: 16px 20px; border-bottom: 1px solid #26344d; font-weight: 650; font-size: 14px; }
    .modal-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; }
    .row { display: flex; align-items: center; gap: 10px; }
    .row label { width: 110px; color: #9fb0c8; font-size: 12px; }
    .input { flex: 1; padding: 9px 10px; border: 1px solid #4da3ff; border-radius: 5px; background: #0b1220; color: #e6edf7; font-size: 12.5px; }
    .path { color: #9fb0c8; font-size: 11.5px; padding-left: 120px; }
    .modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 14px 20px; border-top: 1px solid #26344d; background: #0e1728; }
    .toast-wrap { position: absolute; right: 26px; bottom: 48px; width: 540px; }
    .note { position: absolute; left: 26px; bottom: 48px; }
  </style></head><body><div class="window">
    <div class="titlebar"><div class="traffic"><i></i><i></i><i></i></div><span>${escapeHtml(content.title)}</span></div>
    <div class="main backdrop"><img src="data:image/png;base64,${backgroundImage}" alt="Log Lens panel"></div>
    ${content.html}
    <div class="statusbar"><div class="left"><span>Log Lens</span><span class="muted">${escapeHtml(content.status)}</span></div><div class="right"><span>Local only</span></div></div>
  </div></body></html>`;
}

function exportHtml(panelBase64) {
  return modalShell(panelBase64, {
    title: 'Save Log Lens report',
    status: 'Export Logs · complete .log report',
    html: `<div class="modal">
      <div class="modal-head">Export Logs</div>
      <div class="modal-body">
        <div class="row"><label>Save in</label><div class="input">C:\\Users\\Rajat\\Documents\\log-lens-reports</div></div>
        <div class="path">checkout</div>
        <div class="row"><label>File name</label><div class="input">log-lens-report-${new Date(now).toISOString().slice(0, 19).replace(/[:T]/g, '-')}.log</div></div>
        <div class="row"><label>File type</label><div class="input">Log files (*.log)</div></div>
      </div>
      <div class="modal-foot"><button class="btn secondary">Cancel</button><button class="btn">Save</button></div>
    </div>
    <div class="toast-wrap"><div class="toast">${icons.check}<div><b>Exported 4 entries to log-lens-report.log.</b><br><span class="muted">The report includes environment, filters, stacks, and redacted details.</span></div></div></div>`,
  });
}

function screenshotHtml(panelBase64) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${shared}
    .backdrop { position: absolute; inset: 0; }
    .backdrop img { width: 100%; height: 100%; object-fit: cover; object-position: top; filter: brightness(.35) blur(2px); }
    .viewer { position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%); width: 1040px; border: 1px solid #3a4d6b; border-radius: 10px; background: #111c31; box-shadow: 0 30px 90px rgba(0,0,0,.65); overflow: hidden; }
    .viewer-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #26344d; color: #c7d4e5; font-size: 12.5px; }
    .viewer-head .file { display: flex; align-items: center; gap: 8px; }
    .viewer-head .tools { display: flex; gap: 6px; }
    .viewer-body { background: #08101d; padding: 14px; }
    .viewer-body img { display: block; width: 100%; max-height: 560px; object-fit: contain; object-position: top; border: 1px solid #26344d; border-radius: 5px; }
    .toast-wrap { position: absolute; right: 30px; bottom: 50px; width: 600px; }
    .note { position: absolute; left: 30px; bottom: 50px; }
  </style></head><body><div class="window">
    <div class="titlebar"><div class="traffic"><i></i><i></i><i></i></div><span>Image preview — log-lens-screenshot.png</span></div>
    <div class="main backdrop"><img src="data:image/png;base64,${panelBase64}" alt="Log Lens panel background"></div>
    <div class="viewer">
      <div class="viewer-head"><span class="file">${icons.image} log-lens-screenshot-${new Date(now).toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png</span><span class="tools"><button class="icon-btn">${icons.download}</button><button class="icon-btn">${icons.settings}</button></span></div>
      <div class="viewer-body"><img src="data:image/png;base64,${panelBase64}" alt="Generated Log Lens screenshot"></div>
    </div>
    <div class="toast-wrap"><div class="toast">${icons.camera}<div><b>Saved a local PNG.</b> The screenshot includes the current filters and redacted entries.<br><span class="muted">Nothing was uploaded.</span></div></div></div>
    <div class="statusbar"><div class="left"><span>Log Lens</span><span class="muted">Capture Logs Screenshot</span></div><div class="right"><span>PNG · local file</span></div></div>
  </div></body></html>`;
}

function quickActionsHtml(panelBase64) {
  const commands = [
    ['Log Lens: Show Logs', 'Open the searchable error log panel'],
    ['Log Lens: Email Logs', 'Open your mail app with a pre-filled report'],
    ['Log Lens: Export Logs', 'Save a complete .log report'],
    ['Log Lens: Clear Logs', 'Delete all captured entries'],
    ['Log Lens: Capture Logs Screenshot', 'Render the current view to a local PNG'],
    ['Log Lens: Generate Diagnostics Bundle', 'Save a redacted ZIP for support'],
    ['Log Lens: Open Log Settings', 'Configure capture level, retention, and email'],
  ];
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${shared}
    .backdrop { position: absolute; inset: 0; }
    .backdrop img { width: 100%; height: 100%; object-fit: cover; object-position: top; filter: brightness(.42) blur(1.5px); }
    .palette { position: absolute; left: 50%; top: 70px; transform: translateX(-50%); width: 920px; border: 1px solid #3a4d6b; border-radius: 9px; background: #111c31; box-shadow: 0 28px 80px rgba(0,0,0,.62); overflow: hidden; }
    .palette-input { display: flex; align-items: center; gap: 10px; padding: 13px 16px; border-bottom: 1px solid #26344d; color: #4da3ff; }
    .palette-input .text { color: #e6edf7; font-size: 14px; }
    .palette-input .hint { margin-left: auto; color: #7e91aa; font-size: 11px; }
    .command { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 9px 16px; border-bottom: 1px solid rgba(38,52,77,.35); }
    .command:last-child { border-bottom: 0; }
    .command.active { background: rgba(77,163,255,.15); }
    .command .name { color: #e6edf7; font-size: 12.5px; }
    .command .desc { color: #8fa2bb; font-size: 11px; margin-top: 2px; }
    .command .key { color: #7e91aa; font-size: 10.5px; border: 1px solid #26344d; border-radius: 4px; padding: 2px 5px; }
    .badge-card { position: absolute; right: 30px; bottom: 52px; width: 360px; border: 1px solid #26344d; border-radius: 9px; background: #111c31; padding: 14px; box-shadow: 0 16px 40px rgba(0,0,0,.35); }
    .badge-card h3 { margin: 0 0 8px; font-size: 12px; color: #9fb0c8; text-transform: uppercase; letter-spacing: .07em; }
    .badge-row { display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid rgba(38,52,77,.45); font-size: 12px; }
    .badge-row:last-child { border-bottom: 0; }
    .status-error { display: inline-flex; align-items: center; gap: 6px; background: #b43a3a; color: #fff; border-radius: 3px; padding: 2px 8px; font-size: 11px; }
    .title-actions { position: absolute; right: 16px; top: 48px; display: flex; gap: 6px; }
  </style></head><body><div class="window">
    <div class="titlebar"><div class="traffic"><i></i><i></i><i></i></div><span>Log Lens — Command Palette quick actions</span></div>
    <div class="main backdrop"><img src="data:image/png;base64,${panelBase64}" alt="Log Lens panel background"></div>
    <div class="title-actions"><button class="icon-btn" title="Email Logs">${icons.mail}</button><button class="icon-btn" title="Show Logs">${icons.list}</button></div>
    <div class="palette">
      <div class="palette-input">${icons.list}<span class="text">Log Lens</span><span class="hint">Every action is in the Command Palette</span></div>
      ${commands
        .map(
          ([name, description], index) =>
            `<div class="command${index === 0 ? ' active' : ''}"><div><div class="name">${escapeHtml(name)}</div><div class="desc">${escapeHtml(description)}</div></div><span class="key">Enter</span></div>`,
        )
        .join('')}
    </div>
    <div class="badge-card">
      <h3>Quick actions</h3>
      <div class="badge-row"><span>Status bar</span><span class="status-error">${icons.alert} 4 errors</span></div>
      <div class="badge-row"><span>Editor title</span><span class="pill accent">${icons.mail} Email</span></div>
      <div class="badge-row"><span>Editor title</span><span class="pill">${icons.list} Logs</span></div>
      <div class="badge-row"><span>Panel toolbar</span><span class="pill">Copy · Email · Export · Screenshot · Clear</span></div>
    </div>
    <div class="statusbar"><div class="left"><span>main*</span><span class="muted">Log Lens active</span></div><div class="right"><span class="status-error">${icons.alert} 4 errors</span><span>UTF-8</span></div></div>
  </div></body></html>`;
}

await mkdir(SHOTS, { recursive: true });
await mkdir(DEMO, { recursive: true });

// 1. Extension icon (256x256, transparent outside the rounded square).
const iconHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:256px;height:256px;background:transparent;overflow:hidden}
img{display:block;width:256px;height:256px}
</style></head><body><img src="${iconDataUrl}" alt=""></body></html>`;
await renderScreenshot('icon', iconHtml, 256, 256, { transparent: true });
await writeFile(join(MEDIA, 'icon.png'), await readFile(join(SHOTS, 'icon.png')));

// 2. Actual Log Lens panel.
await renderScreenshot('log-panel', panelHtml, 1600, 1150, { virtualTimeBudget: 3500 });
const panelBase64 = (await readFile(join(SHOTS, 'log-panel.png'))).toString('base64');

// 3. Email handoff.
await renderScreenshot('email-report', emailHtml, 1600, 1050);

// 4. Export save dialog.
await renderScreenshot('export-logs', exportHtml(panelBase64), 1600, 1050);

// 5. Screenshot preview.
await renderScreenshot('screenshot-capture', screenshotHtml(panelBase64), 1600, 1050);

// 6. Quick actions.
await renderScreenshot('quick-actions', quickActionsHtml(panelBase64), 1600, 1050);

// 7. Installation / Marketplace.
await renderScreenshot(
  'installation',
  installationHtml.replace('__PANEL_PREVIEW__', panelBase64),
  1600,
  1050,
);

// The icon screenshot is a build artifact, not a documentation figure.
await rm(join(SHOTS, 'icon.png'), { force: true });
console.log('[log-lens docs] documentation screenshots are up to date');
