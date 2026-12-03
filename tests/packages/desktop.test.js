// Clarity Agent as an app (packages/clarity-agent-desktop): what the app does, against a stand-in for Electron;
// and, where Electron itself is installed for it, the real app started, looked at and closed.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { startShell, folderIn } from '../../packages/clarity-agent-desktop/src/shell.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-desktop-')))

// Electron, as much of it as the app uses
function standIn({ lock = true, picks = [] } = {}) {
  const state = { on: {}, windows: [], opened: [], menus: [], quit: 0, served: [], asked: [] }
  class BrowserWindow {
    constructor(options) { this.options = options; this.on_ = {}; this.focused = 0; this.loaded = null; state.windows.push(this)
      this.webContents = { on: (name, fn) => { (this.on_[name] ??= []).push(fn) }, setWindowOpenHandler: (fn) => { this.openHandler = fn }, session: { setPermissionRequestHandler: (fn) => { this.permission = fn } }, executeJavaScript: async (js) => { this.ran = js } } }
    on(name, fn) { (this.on_[name] ??= []).push(fn) }
    async loadURL(url) { this.loaded = url }
    focus() { this.focused++ }
    isMinimized() { return false }
    close() { for (const fn of this.on_.closed ?? []) fn() }
    static getFocusedWindow() { return state.windows.at(-1) }
  }
  const electron = {
    app: { requestSingleInstanceLock: () => lock, quit: () => { state.quit++ }, on: (name, fn) => { state.on[name] = fn } },
    BrowserWindow,
    dialog: { showOpenDialog: async (o) => { state.asked.push(o); const next = picks.shift(); return next ? { canceled: false, filePaths: [next] } : { canceled: true, filePaths: [] } } },
    Menu: { buildFromTemplate: (t) => t, setApplicationMenu: (t) => { state.menus.push(t) } },
    shell: { openExternal: (url) => { state.opened.push(url) } },
  }
  let port = 4000
  const startApp = async ({ root, open }) => { const served = { root, open, url: `http://127.0.0.1:${++port}/?t=tok${port}`, closed: false, close: async () => { served.closed = true } }; state.served.push(served); return served }
  return { electron, state, startApp }
}
const memory = (o = {}) => ({ read: () => o, write: (next) => { o = next } })

test('the app: the last project opens in a window that can show the agent\'s page and nothing else; another project is chosen, remembered, and one project has one window', async () => {
  const a = tmp(), b = tmp(), { electron, state, startApp } = standIn({ picks: [b] }), store = memory({ recent: [a, '/no/longer/there'] })
  const shell = await startShell({ electron, startApp, store, argv: ['app'], platform: 'darwin' })
  const [win] = state.windows
  assert.equal(state.served[0].root, a); assert.equal(state.served[0].open, false, 'the app shows the page itself: no browser is opened')
  assert.equal(win.loaded, state.served[0].url)
  assert.deepEqual([win.options.webPreferences.sandbox, win.options.webPreferences.contextIsolation, win.options.webPreferences.nodeIntegration, win.options.webPreferences.webviewTag], [true, true, false, false], 'the page runs without Node, apart from the app')
  assert.match(win.options.title, new RegExp(path.basename(a)))
  // it stays on its own address
  const go = (to) => { const e = { prevented: false, preventDefault() { this.prevented = true } }; for (const fn of win.on_['will-navigate']) fn(e, to); return e.prevented }
  assert.deepEqual([go('http://127.0.0.1:4001/?t=tok4001'), go('https://example.com/'), go('file:///etc/passwd'), go('http://127.0.0.1:9999/'), go('not an address')], [false, true, true, true, true])
  // it opens no windows; a link to the web goes to the person's browser, and nothing else does
  for (const url of ['https://clarity-js.com/docs', 'file:///etc/passwd', 'javascript:alert(1)', 'http://127.0.0.1:4001/other']) assert.deepEqual(win.openHandler({ url }), { action: 'deny' })
  assert.deepEqual(state.opened, ['https://clarity-js.com/docs'])
  // whatever the page asks the system for, the answer is no
  let granted = null; win.permission({}, 'media', (yes) => { granted = yes }); assert.equal(granted, false)
  // the menu: open a project, the recent ones, a new conversation
  const file = state.menus.at(-1).find((m) => m.label === 'File').submenu
  assert.deepEqual(file.filter((m) => m.label).map((m) => m.label), ['Open Project…', 'Open Recent', 'New Conversation'])
  assert.deepEqual(file[1].submenu.map((m) => m.label), [a], 'a folder that is gone is not offered')
  assert.equal(file[0].accelerator, 'CmdOrCtrl+O')
  // another project, chosen in the system's own dialog: a second window, and it is first among the recent now
  await file[0].click(); await new Promise((r) => setTimeout(r, 10))
  assert.equal(state.windows.length, 2); assert.deepEqual(state.asked[0].properties, ['openDirectory', 'createDirectory']); assert.deepEqual(store.read().recent, [b, a])
  // the same project again: its window comes forward
  await shell.open(a); assert.equal(state.windows.length, 2); assert.equal(win.focused, 1)
  assert.equal(await shell.choose(), null, 'the dialog closed without a folder: nothing happens')
  // the app started a second time with a folder: this copy shows it
  state.on['second-instance']({}, ['app', b]); assert.equal(state.windows[1].focused, 1)
  // a window closed: its server is closed; on a Mac the app stays, elsewhere it leaves with its last window
  win.close(); await new Promise((r) => setTimeout(r, 5))
  assert.deepEqual([state.served[0].closed, state.served[1].closed, shell.windows.size], [true, false, 1])
  state.on['window-all-closed'](); assert.equal(state.quit, 0)
  await shell.quit(); assert.equal(state.served[1].closed, true)
})

test('the app: a folder named when it is started is the project; with none and none chosen it leaves (not on a Mac); a second copy tells the first and goes', async () => {
  const a = tmp(), named = standIn()
  await startShell({ electron: named.electron, startApp: named.startApp, store: memory(), argv: ['app', '--flag', a], platform: 'win32' })
  assert.equal(named.state.served[0].root, a)
  named.state.on['window-all-closed'](); assert.equal(named.state.quit, 1)
  const none = standIn()
  await startShell({ electron: none.electron, startApp: none.startApp, store: memory(), argv: ['app'], platform: 'win32' })
  assert.deepEqual([none.state.windows.length, none.state.quit, none.state.asked.length], [0, 1, 1])
  const second = standIn({ lock: false })
  assert.equal(await startShell({ electron: second.electron, startApp: second.startApp, store: memory({ recent: [a] }), argv: ['app'] }), null)
  assert.deepEqual([second.state.quit, second.state.windows.length], [1, 0])
  assert.equal(folderIn(['app', '--smoke', a]), a); assert.equal(folderIn(['app', '/no/such/folder']), null)
})

// Electron itself, where it has been installed for the app (cd packages/clarity-agent-desktop && npm install)
const DESKTOP = path.join(REPO, 'packages/clarity-agent-desktop')
const binary = (() => { try { return fs.readFileSync(path.join(DESKTOP, 'node_modules/electron/path.txt'), 'utf8').trim() } catch { return null } })()
const electronBin = binary ? path.join(DESKTOP, 'node_modules/electron/dist', binary) : null
const display = process.platform === 'linux' && !process.env.DISPLAY ? (spawnSync('sh', ['-c', 'command -v xvfb-run']).status === 0 ? ['xvfb-run', '-a'] : null) : []
test('the real app, in Electron: it starts with a project, its window shows the agent\'s page, and the page has no Node in it', { skip: !electronBin || !fs.existsSync(electronBin) || !display || !!process.env.CLARITY_DESKTOP_NO_REAL ? 'Electron is not installed for the app here (or there is no display)' : false }, () => {
  const project = tmp(); fs.writeFileSync(path.join(project, 'package.json'), '{ "name": "tea-shop" }')
  const cmd = [...display, electronBin, ...(process.platform === 'linux' ? ['--no-sandbox'] : []), DESKTOP, '--smoke', project]
  const r = spawnSync(cmd[0], cmd.slice(1), { encoding: 'utf8', timeout: 120000, env: { ...process.env, CLARITY_DESKTOP_KEEP_PATH: '1', ELECTRON_ENABLE_LOGGING: '0' } })
  const line = /SMOKE (\{.*\})/.exec(r.stdout ?? '')
  assert.ok(line, 'it said what it saw: ' + String(r.stderr).slice(-400))
  const seen = JSON.parse(line[1])
  assert.deepEqual([seen.window, seen.panel, seen.pageProcess, seen.pageRequire, r.status], [true, true, 'undefined', 'undefined', 0])
  assert.match(seen.title, new RegExp(path.basename(project) + ' — Clarity Agent')); assert.match(seen.origin, /^http:\/\/127\.0\.0\.1:\d+$/)
})
