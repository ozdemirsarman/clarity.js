/**
 * Clarity.js — a browser to drive, with nothing to install but the browser
 *
 * `clarity gpu-check` opens the developer's page in a real Chrome (or Chromium, or Edge) and
 * talks to it over the protocol the browser's own developer tools use. That is all this file
 * does: find the browser, start it with a pipe to talk through, and give a small handle on
 * contexts and pages. No package is needed for it, and nothing of it is ever part of a page.
 *
 *   const browser = await launch()                       // headless; { headed: true } to watch
 *   const context = await browser.context()              // a clean one: no cookies, no storage, no cache
 *   const page = await context.page({ width: 1280, height: 720, dpr: 1 })
 *   await page.init('window.before = 1')                 // runs before the page's own scripts, on every load
 *   await page.goto('http://localhost:5173/')
 *   await page.evaluate('document.title')                // an expression, or `(a) => …` with one argument that goes through JSON
 *   fs.writeFileSync('page.png', await page.screenshot())  // the page as it is shown now
 *   page.on('console', ({ type, text }) => …); page.on('error', ({ text }) => …)
 *   await browser.close()
 *
 * Node only.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const home = os.homedir(), env = process.env;

// where a browser usually is, by platform
const USUAL = {
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    path.join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'],
  win32: ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].flatMap((k) => (env[k] ? [path.join(env[k], 'Google/Chrome/Application/chrome.exe'), path.join(env[k], 'Microsoft/Edge/Application/msedge.exe')] : [])),
};
// a Chromium that Playwright downloaded, when the project has one: the newest
function fromPlaywright() {
  const roots = [env.PLAYWRIGHT_BROWSERS_PATH, path.join(home, '.cache/ms-playwright'), path.join(home, 'Library/Caches/ms-playwright'), env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'ms-playwright')].filter(Boolean);
  const inside = ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe'];
  for (const root of roots) {
    let dirs = [];
    try { dirs = fs.readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1])); } catch { continue; }
    for (const d of dirs) for (const f of inside) { const file = path.join(root, d, f); if (fs.existsSync(file)) return file; }
  }
  return null;
}

/**
 * The browser to use: the one named, or the one an environment variable names
 * (CLARITY_CHROME, CHROME_PATH, CLARITY_E2E_CHROME), or one found where browsers are installed.
 * @returns {string|null} its path, or null when there is none
 */
export function findBrowser(named) {
  for (const file of [named, env.CLARITY_CHROME, env.CHROME_PATH, env.CLARITY_E2E_CHROME]) {
    if (!file) continue;
    if (fs.existsSync(file)) return file;
    if (file === named) throw new Error(`[clarity] there is no browser at ${file}`);
  }
  for (const file of USUAL[process.platform] ?? USUAL.linux) if (fs.existsSync(file)) return file;
  return fromPlaywright();
}

/** What to tell a person who has no browser this can find. */
export const NO_BROWSER = 'no Chrome, Chromium or Edge was found on this machine. Install one, or say where it is: --browser /path/to/chrome (or CLARITY_CHROME=/path/to/chrome)';

// what a GPU needs to be reached from a browser nobody is looking at; `software`: a machine with no GPU at all (a CI runner)
const GPU = ['--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan,WebGPU'];
const SOFTWARE = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-vulkan=swiftshader'];
const QUIET = ['--no-first-run', '--no-default-browser-check', '--disable-default-apps', '--disable-extensions', '--disable-sync', '--disable-component-update', '--disable-background-networking', '--mute-audio', '--hide-scrollbars',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=Translate,MediaRouter,OptimizationHints', '--password-store=basic', '--use-mock-keychain'];

/**
 * Start a browser and talk to it.
 * @param {object} [options]
 * @param {string}  [options.browser]    where it is (default: findBrowser())
 * @param {boolean} [options.headed]     with a window (default: none)
 * @param {boolean} [options.software]   draw on the CPU: for a machine with no GPU
 * @param {string[]} [options.args]      more flags for it
 * @returns {Promise<{ path, version, context(), send(method, params?, session?), close() }>}
 */
export async function launch({ browser = null, headed = false, software = false, args = [] } = {}) {
  const file = findBrowser(browser);
  if (!file) throw new Error('[clarity] ' + NO_BROWSER);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-browser-'));
  const sandbox = process.platform === 'linux' && (env.CI || (process.getuid && process.getuid() === 0)) ? ['--no-sandbox'] : [];      // a container, or root: Chrome's own sandbox cannot start there
  const child = spawn(file, [...(headed ? [] : ['--headless=new']), '--remote-debugging-pipe', `--user-data-dir=${profile}`, ...QUIET, ...GPU, ...(software ? SOFTWARE : []), ...sandbox, ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  const [, , errors, to, from] = child.stdio;
  let said = '', closed = false, next = 0, rest = '';
  errors.on('data', (d) => { said = (said + d).slice(-4000); });
  const waiting = new Map(), sessions = new Map();
  const end = (why) => { if (closed) return; closed = true; for (const { reject } of waiting.values()) reject(new Error(why)); waiting.clear(); };
  from.setEncoding('utf8');
  from.on('data', (chunk) => {
    const parts = (rest + chunk).split('\0');
    rest = parts.pop();
    for (const text of parts) {
      let m;
      try { m = JSON.parse(text); } catch { continue; }
      if (m.id !== undefined) { const w = waiting.get(m.id); if (!w) continue; waiting.delete(m.id); if (m.error) w.reject(new Error(`${w.method}: ${m.error.message}`)); else w.resolve(m.result); }
      else if (m.sessionId) sessions.get(m.sessionId)?.(m.method, m.params);
    }
  });
  to.on('error', () => {}); from.on('error', () => {});
  const gone = new Promise((resolve) => child.on('exit', (code) => { end(`the browser stopped (${code ?? 'killed'})${said.trim() ? ': ' + said.trim().split('\n').slice(-3).join(' | ') : ''}`); resolve(); }));
  child.on('error', (e) => end(`the browser could not be started: ${e.message}`));
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (closed) return reject(new Error('the browser is closed'));
    const id = ++next;
    waiting.set(id, { resolve, reject, method });
    to.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
  });
  const kill = () => { try { child.kill('SIGKILL'); } catch { /* gone already */ } };
  process.once('exit', kill);

  let version = '';
  try { version = (await send('Browser.getVersion')).product; }
  catch (e) { kill(); await gone; fs.rmSync(profile, { recursive: true, force: true }); throw new Error(`[clarity] ${file} did not start as a browser this can talk to: ${e.message}`); }

  async function context() {
    const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
    return {
      /** A page of this context: its size in CSS pixels, and how many real pixels each is. */
      async page({ width = 1280, height = 720, dpr = 1 } = {}) {
        const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId, width, height });
        const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
        const hear = { console: new Set(), error: new Set() }, call = (method, params) => send(method, params, sessionId);
        const words = (o) => (o.value !== undefined ? (typeof o.value === 'string' ? o.value : JSON.stringify(o.value)) : o.description ?? o.unserializableValue ?? o.type);
        sessions.set(sessionId, (method, p) => {
          if (method === 'Runtime.consoleAPICalled') { const text = p.args.map(words).join(' '); for (const fn of hear.console) fn({ type: p.type === 'warning' ? 'warn' : p.type, text }); }
          else if (method === 'Runtime.exceptionThrown') { const d = p.exceptionDetails, text = d.exception?.description ?? d.text; for (const fn of hear.error) fn({ text }); }
        });
        await call('Page.enable'); await call('Runtime.enable');
        await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false });
        await call('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});      // a page that is not in front still gets its frames
        return {
          on(kind, fn) { hear[kind].add(fn); return () => hear[kind].delete(fn); },
          /** Run this before the page's own scripts, on every load from now on. */
          init: (source) => call('Page.addScriptToEvaluateOnNewDocument', { source }),
          /** Go to an address. Resolves when the browser has an answer; rejects when there is none (nothing listens there). */
          async goto(url) {
            const r = await call('Page.navigate', { url });
            if (r.errorText) throw new Error(`${url} could not be opened (${r.errorText})`);
          },
          /**
           * An expression, or a function and one argument (it goes through JSON), run in the page.
           * A promise is waited for. What comes back goes through JSON too.
           */
          async evaluate(what, arg) {
            const expression = typeof what === 'function' ? `(${what})(${arg === undefined ? '' : JSON.stringify(arg)})` : String(what);
            const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
            if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
            return r.result.value;
          },
          /** A picture of the page as it is shown now: the bytes of a PNG file. */
          async screenshot() { return Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'); },
          async close() { sessions.delete(sessionId); await send('Target.closeTarget', { targetId }).catch(() => {}); },
        };
      },
      close: () => send('Target.disposeBrowserContext', { browserContextId }).catch(() => {}),
    };
  }

  return {
    path: file, version, context, send,
    async close() {
      process.removeListener('exit', kill);
      if (!closed) { await Promise.race([send('Browser.close').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]); kill(); }
      await gone;
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch { /* the browser may still hold a file for a moment */ }
    },
  };
}
