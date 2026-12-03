// @clarity-js/agent — the agent in a window of its own.
//
//   clarity agent app [--model provider:model] [--mode ask|edits|auto] [--port n] [--no-open]
//
//   import { startApp } from '@clarity-js/agent/app'
//   const app = await startApp({ root: '.' })      → { url, port, token, session, close() }
//
// It is a small server on this computer (127.0.0.1, nowhere else) and a page: the same panel the editor shows,
// in a browser window without the browser's bars where Chrome or Edge is there, otherwise in the default
// browser. The page can be installed (it has a manifest), and then it is an app in the Dock or the Start menu.
//
// What keeps it this computer's alone: it listens on the loopback address only; the page's address carries a
// token made for this run, and nothing is said or heard without it; a request whose Host is not this address
// is refused (a page elsewhere that points a name at 127.0.0.1 gets nothing); so is one that comes from another
// page (Origin). The page loads nothing from anywhere else, and its policy says so.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSession } from './session.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), UI = path.join(HERE, '..', 'ui');
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#14171d"/><path d="M44 21a16 16 0 1 0 0 22" fill="none" stroke="#4d8dff" stroke-width="7" stroke-linecap="round"/><circle cx="45" cy="32" r="4.5" fill="#f6f4ef"/></svg>`;
const MANIFEST = JSON.stringify({ name: 'Clarity Agent', short_name: 'Clarity Agent', start_url: '.', display: 'standalone', background_color: '#14171d', theme_color: '#14171d', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] });
const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const page = (token, name, built) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="clarity-agent-token" content="${token}"><meta name="color-scheme" content="light dark">
<title>${name.replace(/[<&"]/g, '')} — Clarity Agent</title>
<link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="manifest" href="manifest.webmanifest"><link rel="stylesheet" href="ui/panel.css">
</head><body><div id="ca-root"></div>${built ? '<script src="ui/panel.js"></script>' : '<script type="module" src="ui/main.js"></script>'}</body></html>`;

/** Clarity's compiler and where its runtime's files are: the project's own copy, or the one beside this package. */
async function findClarity(root) {
  const tries = [pathToFileURL(path.join(root, 'package.json')).href, import.meta.url];
  for (const from of tries) {
    try {
      const { createRequire } = await import('node:module');
      const main = createRequire(from).resolve('@ozsarman/clarityjs');
      const { compile } = await import(pathToFileURL(main).href);
      return { compile, runtimeDir: path.dirname(main) };
    } catch { /* the next place */ }
  }
  throw new Error('Clarity Agent\'s window needs @ozsarman/clarityjs (it draws its page with it): npm i @ozsarman/clarityjs');
}

/** The browsers that can show a page as a window of its own (--app). */
function appBrowsers(platform = process.platform, env = process.env) {
  if (platform === 'darwin') return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'];
  if (platform === 'win32') return [env['ProgramFiles'], env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')]);
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/snap/bin/chromium'];
}
/** Show an address: as a window of its own if a browser that can is found, else in the default browser. → what was run */
export function openWindow(url, { platform = process.platform, env = process.env, exists = fs.existsSync, run = (cmd, args) => spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref() } = {}) {
  const browser = appBrowsers(platform, env).find((p) => exists(p));
  const [cmd, args] = browser ? [browser, [`--app=${url}`, '--new-window']] : platform === 'darwin' ? ['open', [url]] : platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try { run(cmd, args); } catch { return null; }
  return { cmd, args, window: !!browser };
}

/**
 * Start the window's server.
 * @param options  root (the project) · port (0: any free one) · open (true: show the window) · model, mode ·
 *   make, options (as createSession) · clarity ({ compile, runtimeDir }: found unless given) · keys (the key store,
 *   for a key given in the window) · panel ({ js, css }: the panel built beforehand into one script, as an app that
 *   carries no compiler serves it; then Clarity is not looked for)
 * → { url, port, token, session, close() }
 */
export async function startApp({ root = process.cwd(), port = 0, open = true, model = null, mode = 'ask', make = null, options = {}, clarity = null, keys = null, opener = openWindow, panel = null } = {}) {
  root = fs.realpathSync(root);
  const kit = panel ? null : clarity ?? await findClarity(root), token = crypto.randomBytes(24).toString('base64url'), streams = new Set();
  const post = (message) => { const line = `data: ${JSON.stringify(message)}\n\n`; for (const s of streams) s.write(line); };
  const session = createSession({ root, post, make, model, mode, options });
  let asked = 0;
  // what the panel leaves to its shell: here a small form on the page asks, and its answer comes back as `filled`
  const shell = async (m) => {
    if (m.type === 'pick-model') post({ type: 'prompt', id: 'p' + (++asked), what: 'model', title: 'Which model?', fields: [{ name: 'spec', label: 'provider:model', placeholder: 'anthropic:claude-sonnet-5-5', value: session.state().model ?? '' }] });
    else if (m.type === 'give-key') post({ type: 'prompt', id: 'p' + (++asked), what: 'key', title: 'A key for a provider', fields: [{ name: 'id', label: 'Provider', placeholder: 'anthropic' }, { name: 'key', label: 'Key', secret: true }] });
    else if (m.type === 'filled' && m.what === 'model') await session.handle({ type: 'model', spec: String(m.values?.spec ?? '').trim() || null });
    else if (m.type === 'filled' && m.what === 'key') {
      const id = String(m.values?.id ?? '').trim().toLowerCase(), key = String(m.values?.key ?? '').trim();
      if (!/^[a-z0-9-]{2,40}$/.test(id) || !key) { post({ type: 'notice', text: 'A key needs the provider\'s name (anthropic, openai, gemini …) and the key.' }); return; }
      const store = keys ?? (await import('./index.js')).keyStore({ envName: (await import('./index.js')).envNameOf });
      const where = store.set(id, key);
      post({ type: 'notice', text: `The key for ${id} is kept in ${where === 'keychain' ? 'the system keychain' : 'a file only you can read'}.` });
      await session.handle({ type: 'model', spec: session.state().model });         // the next message is tried with it
    } else await session.handle(m);
  };
  const types = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const give = (res, status, type, body, more = {}) => { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...more }); res.end(body); };
  const server = http.createServer(async (req, res) => {
    try {
      const at = server.address(), here = [`127.0.0.1:${at.port}`, `localhost:${at.port}`];
      if (!here.includes(req.headers.host ?? '')) return give(res, 403, 'text/plain', 'This is not for you.');
      const origin = req.headers.origin;
      if (origin && !here.some((h) => origin === `http://${h}`)) return give(res, 403, 'text/plain', 'This is not for you.');
      const url = new URL(req.url, `http://${req.headers.host}`), given = url.searchParams.get('t') ?? req.headers['x-clarity-agent'] ?? '';
      const known = given.length === token.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(token));
      if (req.method === 'GET' && url.pathname === '/') return known ? give(res, 200, 'text/html; charset=utf-8', page(token, path.basename(root), !!panel), { 'content-security-policy': POLICY }) : give(res, 403, 'text/plain', 'Open Clarity Agent from the address the terminal printed: it carries this run\'s token.');
      if (req.method === 'GET' && url.pathname === '/icon.svg') return give(res, 200, 'image/svg+xml', ICON);
      if (req.method === 'GET' && url.pathname === '/manifest.webmanifest') return give(res, 200, 'application/manifest+json', MANIFEST);
      if (panel) {
        if (req.method === 'GET' && url.pathname === '/ui/panel.js') return give(res, 200, types['.js'], panel.js);
        if (req.method === 'GET' && url.pathname === '/ui/panel.css') return give(res, 200, types['.css'], panel.css);
      }
      if (!panel && req.method === 'GET' && url.pathname === '/ui/Panel.clarity') return give(res, 200, types['.js'], kit.compile(fs.readFileSync(path.join(UI, 'Panel.clarity'), 'utf8'), { filename: 'Panel.clarity', runtimePath: '/clarity/runtime.js' }).code);
      if (!panel && req.method === 'GET' && url.pathname === '/ui/main.js') return give(res, 200, types['.js'], fs.readFileSync(path.join(UI, 'main.js'), 'utf8').replace("'@ozsarman/clarityjs/runtime'", "'/clarity/runtime.js'"));
      if (req.method === 'GET' && url.pathname === '/ui/panel.css') return give(res, 200, types['.css'], fs.readFileSync(path.join(UI, 'panel.css')));
      const part = /^\/clarity\/([\w.-]+\.js)$/.exec(url.pathname);
      if (kit && req.method === 'GET' && part && fs.existsSync(path.join(kit.runtimeDir, part[1]))) return give(res, 200, types['.js'], fs.readFileSync(path.join(kit.runtimeDir, part[1])));
      if (req.method === 'GET' && url.pathname === '/events') {
        if (!known) return give(res, 403, 'text/plain', 'No.');
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
        // a window that has just come (or come back) is told the whole of it at once: its own hello may have been said before it could hear
        res.write(`: the agent\n\ndata: ${JSON.stringify(session.state())}\n\n`); streams.add(res); req.on('close', () => streams.delete(res));
        return;
      }
      if (req.method === 'POST' && url.pathname === '/say') {
        if (!known) return give(res, 403, 'text/plain', 'No.');
        let body = ''; for await (const chunk of req) { body += chunk; if (body.length > 1e6) return give(res, 413, 'text/plain', 'Too long.'); }
        let message; try { message = JSON.parse(body); } catch { return give(res, 400, 'text/plain', 'Not a message.'); }
        give(res, 204, 'text/plain', '');
        shell(message).catch((e) => post({ type: 'notice', text: e.message }));
        return;
      }
      give(res, 404, 'text/plain', 'Not here.');
    } catch (e) { try { give(res, 500, 'text/plain', e.message); } catch { /* it was already answered */ } }
  });
  await new Promise((done, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', done); });
  const url = `http://127.0.0.1:${server.address().port}/?t=${token}`;
  const shown = open ? opener(url) : null;
  return {
    url, port: server.address().port, token, session, shown,
    async close() { for (const s of streams) s.end(); streams.clear(); await session.dispose(); await new Promise((done) => { server.closeAllConnections?.(); server.close(() => done()); }); },
  };
}
