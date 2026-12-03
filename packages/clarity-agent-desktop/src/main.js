// Clarity Agent as an app (macOS, Windows, Linux): Electron, the agent inside it, and its window.
//   npm start                 the app (the last project, or a folder to choose)
//   npm start -- /path        that project
//   npm run smoke -- /path    start, look at the window, say what is on it, and leave (the app's check of itself)

import { app, BrowserWindow, dialog, Menu, shell } from 'electron';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { startApp } from '@clarity-js/agent/app';
import { clarityTools } from '@clarity-js/agent';
import { startShell } from './shell.js';

// An app started from the Dock or the Finder has the system's short PATH, not the one a terminal has: the
// commands the agent runs (npm, npx, git) are found on the person's own, read once from their login shell.
if (process.platform !== 'win32' && !process.env.CLARITY_DESKTOP_KEEP_PATH) {
  try {
    const out = execFileSync(process.env.SHELL || '/bin/zsh', ['-ilc', 'printf "\\n__PATH__%s__PATH__" "$PATH"'], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
    const found = /__PATH__(.*)__PATH__/.exec(out)?.[1];
    if (found) process.env.PATH = found;
  } catch { /* the PATH it has */ }
}

// The agent's page. In the app as it is built (build.mjs) the panel is one script made beforehand, beside this
// file; run from the source, it is compiled as it is asked for, by the copy of Clarity the app depends on.
const here = path.dirname(fileURLToPath(import.meta.url)), builtPanel = path.join(here, 'panel.js');
let page;
if (fs.existsSync(builtPanel)) page = { panel: { js: fs.readFileSync(builtPanel, 'utf8'), css: fs.readFileSync(path.join(here, 'panel.css'), 'utf8') } };
else { const main = createRequire(import.meta.url).resolve('@ozsarman/clarityjs'); page = { clarity: { compile: (await import(pathToFileURL(main).href)).compile, runtimeDir: path.dirname(main) } }; }
// Clarity's own tools (its reference, its checks) come from the project's copy of Clarity, where it has one
const projectTools = async (root) => { try { const from = createRequire(path.join(root, 'package.json')); return await clarityTools({ importer: (name) => import(pathToFileURL(from.resolve(name)).href) }); } catch { return []; } };

const smoke = process.argv.includes('--smoke');
const file = () => path.join(app.getPath('userData'), 'projects.json');
const store = {
  read() { try { return JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { return {}; } },
  write(o) { try { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(file(), JSON.stringify(o, null, 2)); } catch { /* remembered next time */ } },
};

app.whenReady().then(() => startShell({
  electron: { app, BrowserWindow, dialog, Menu, shell }, startApp: async (options) => startApp({ ...options, ...page, options: { tools: await projectTools(options.root) } }), store,
  // what the app was given: after the program itself, and without its own folder (which is named when it is run unpacked)
  argv: ['clarity-agent', ...process.argv.slice(1).filter((a) => a !== '--smoke' && path.resolve(a) !== app.getAppPath())],
  onReady: smoke ? async (entry) => {
    // what the window shows, read from the page itself, and a picture of it
    let seen = { window: !!entry };
    try {
      const wc = entry.win.webContents;
      for (let i = 0; i < 100 && !(await wc.executeJavaScript("!!document.querySelector('.ca-panel textarea')")); i++) await new Promise((r) => setTimeout(r, 100));
      seen = { ...seen, ...(await wc.executeJavaScript("({ panel: !!document.querySelector('.ca-panel textarea'), lead: document.querySelector('.ca-lead')?.textContent ?? null, title: document.title, pageProcess: typeof process, pageRequire: typeof require, origin: location.origin })")), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node, platform: process.platform, arch: process.arch };
      const shot = process.env.CLARITY_DESKTOP_SHOT; if (shot) fs.writeFileSync(shot, (await wc.capturePage()).toPNG());
    } catch (e) { seen.error = e.message; }
    process.stdout.write(`SMOKE ${JSON.stringify(seen)}\n`);
    app.exit(seen.panel ? 0 : 1);
  } : null,
})).catch((e) => { process.stderr.write(`${e.stack ?? e}\n`); app.exit(1); });
