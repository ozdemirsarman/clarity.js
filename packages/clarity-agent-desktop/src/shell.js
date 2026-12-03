// Clarity Agent as an app: what the app does, apart from Electron itself (main.js gives it Electron; a test gives
// it a stand-in). A window is a project: the agent's own page (@clarity-js/agent/app, served on this computer
// with a token of its own) in a window that can show nothing else.
//
//   - one window for a project; opening the project again brings its window forward
//   - the page runs without Node, apart from the app (sandbox, context isolation); it may not go to another
//     address, open windows, or be given the camera, the microphone or anything else it could ask for;
//     a link to the web opens in the person's browser
//   - the last project is opened at the start; File → Open Project… chooses another

import fs from 'node:fs';
import path from 'node:path';

/** The folder named on the command line, if one is: argv is the program and then what it was given (flags are passed over). */
export function folderIn(argv, exists = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } }) {
  for (const a of argv.slice(1)) { if (a.startsWith('-')) continue; const p = path.resolve(a); if (exists(p)) return p; }
  return null;
}

/**
 * @param options  electron: { app, BrowserWindow, dialog, Menu, shell } · startApp (from @clarity-js/agent/app) ·
 *   store: { read() → { recent: [paths] }, write(o) } · argv · platform · smoke(result): called once with what the
 *   first window shows, for the app's own check of itself
 * → { windows, open(root), choose(), start(), quit() } (null: another copy of the app is running, and was told)
 */
export async function startShell({ electron, startApp, store, argv = process.argv, platform = process.platform, exists = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } }, onReady = null }) {
  const { app, BrowserWindow, dialog, Menu, shell } = electron;
  if (!app.requestSingleInstanceLock()) { app.quit(); return null; }
  const windows = new Map();
  const recent = () => (store.read().recent ?? []).filter((p) => exists(p));
  const remember = (root) => store.write({ ...store.read(), recent: [root, ...recent().filter((p) => p !== root)].slice(0, 8) });

  async function open(root) {
    root = fs.realpathSync(root);
    const had = windows.get(root);
    if (had) { if (had.win.isMinimized?.()) had.win.restore(); had.win.focus(); return had; }
    const served = await startApp({ root, open: false }), origin = new URL(served.url).origin;
    const win = new BrowserWindow({
      width: 480, height: 800, minWidth: 360, minHeight: 480, title: `${path.basename(root)} — Clarity Agent`, backgroundColor: '#14171d', autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, webviewTag: false, devTools: true },
    });
    const entry = { win, served, root };
    windows.set(root, entry);
    // the page stays the agent's page: no other address, no new windows; the web is the browser's business
    win.webContents.on('will-navigate', (e, to) => { let o = null; try { o = new URL(to).origin; } catch { /* not an address */ } if (o !== origin) e.preventDefault(); });
    win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url) && new URL(url).origin !== origin) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.session.setPermissionRequestHandler((contents, permission, answer) => answer(false));
    win.on('closed', () => { windows.delete(root); served.close().catch(() => {}); });
    await win.loadURL(served.url);
    remember(root);
    menu();
    return entry;
  }
  async function choose() {
    const r = await dialog.showOpenDialog({ title: 'Open a project', buttonLabel: 'Open', properties: ['openDirectory', 'createDirectory'] });
    return r.canceled || !r.filePaths?.[0] ? null : open(r.filePaths[0]);
  }
  function menu() {
    const mac = platform === 'darwin', focused = () => BrowserWindow.getFocusedWindow?.() ?? [...windows.values()][0]?.win;
    const say = (js) => () => focused()?.webContents.executeJavaScript(js).catch(() => {});
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(mac ? [{ role: 'appMenu' }] : []),
      { label: 'File', submenu: [
        { label: 'Open Project…', accelerator: 'CmdOrCtrl+O', click: () => choose() },
        { label: 'Open Recent', submenu: recent().length ? recent().map((p) => ({ label: p, click: () => open(p) })) : [{ label: 'No recent projects', enabled: false }] },
        { type: 'separator' },
        { label: 'New Conversation', accelerator: 'CmdOrCtrl+N', click: say("document.querySelector('.ca-top .ca-quiet')?.click()") },
        { type: 'separator' },
        mac ? { role: 'close' } : { role: 'quit' },
      ] },
      { role: 'editMenu' },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
      { role: 'windowMenu' },
    ]));
  }
  async function start() {
    const named = folderIn(argv, exists), first = named ?? recent()[0] ?? null;
    const entry = first ? await open(first) : await choose();
    if (!entry && !windows.size && platform !== 'darwin') app.quit();
    return entry;
  }
  // the app started again (a folder dropped on it, or opened from a terminal): this copy shows it
  app.on('second-instance', (event, args) => { const p = folderIn(args, exists); if (p) open(p); else [...windows.values()][0]?.win.focus(); });
  app.on('window-all-closed', () => { if (platform !== 'darwin') app.quit(); });
  app.on('activate', () => { if (!windows.size) start(); });
  app.on('open-file', (event, p) => { event.preventDefault?.(); if (exists(p)) open(p); });
  const quit = async () => { for (const e of [...windows.values()]) await e.served.close().catch(() => {}); windows.clear(); };
  app.on('before-quit', () => { quit(); });
  menu();
  const first = await start();
  if (onReady) await onReady(first);
  return { windows, open, choose, start, quit };
}
