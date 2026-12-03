/**
 * Clarity.js — `clarity game export` (engine E3): one game, packed for where it is going. Every target comes from
 * one build of the game's folder (the project's Vite, or esbuild where there is no Vite), so the game is never
 * written again for a platform.
 *
 *   html       one .html file: the code, the look and the sound inside; it opens with no server, offline
 *   itch       a zip for itch.io's HTML5 games: index.html at its root, every path relative
 *   web        a folder any static host serves
 *   pwa        the folder, installable: a manifest, icons drawn from the game's palette, a service worker
 *   desktop    the folder in an Electron shell (package.json, main.cjs): `npm install && npm start`
 *   capacitor  the folder as a Capacitor app's www/: `npx cap add android` / `ios`
 *   quest      the installable folder, made for the Quest's browser: full screen, landscape, pads
 *
 * Node only. Nothing is downloaded: Electron and Capacitor are installed by the person, later, in the folder.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const TARGETS = ['html', 'itch', 'web', 'pwa', 'desktop', 'capacitor', 'quest'];

// ─── small writers: CRC-32, a zip, a PNG ─────────────────────────────────────

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

/** A zip of { name: Buffer } (deflated; paths with forward slashes). */
export function zip(files) {
  const local = [], central = [];
  let offset = 0;
  const dosTime = (() => { const d = new Date(2026, 0, 1, 12, 0, 0); return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; })();
  for (const [name, data] of Object.entries(files)) {
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data), packed = zlib.deflateRawSync(raw, { level: 9 }), useDeflate = packed.length < raw.length;
    const body = useDeflate ? packed : raw, n = Buffer.from(name, 'utf8'), crc = crc32(raw);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(useDeflate ? 8 : 0, 8);
    head.writeUInt16LE(dosTime.time, 10); head.writeUInt16LE(dosTime.date, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(n.length, 26); head.writeUInt16LE(0, 28);
    local.push(head, n, body);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(useDeflate ? 8 : 0, 10);
    cen.writeUInt16LE(dosTime.time, 12); cen.writeUInt16LE(dosTime.date, 14); cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(n.length, 28); cen.writeUInt32LE(0, 30); cen.writeUInt32LE(0, 34); cen.writeUInt32LE(offset, 42);
    central.push(cen, n);
    offset += head.length + n.length + body.length;
  }
  const cdir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cdir.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cdir, end]);
}

/** Read a zip back: { name: Buffer } (stored and deflated entries). */
export function unzip(buf) {
  const out = {};
  let at = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(at + 10); let p = buf.readUInt32LE(at + 16);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nlen).toString('utf8');
    const lnlen = buf.readUInt16LE(off + 26), lxlen = buf.readUInt16LE(off + 28), data = buf.slice(off + 30 + lnlen + lxlen, off + 30 + lnlen + lxlen + size);
    out[name] = method === 8 ? zlib.inflateRawSync(data) : data;
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

/** A PNG of width × height from a function (x, y) → [r, g, b, a]. */
export function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (width * 4 + 1)] = 0; for (let x = 0; x < width; x++) { const [r, g, b, a = 255] = pixel(x, y); const o = y * (width * 4 + 1) + 1 + x * 4; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a; } }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const hex = (h) => { const n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** The game's icon: a rounded tile of its palette with three marks, as a PNG of `size`. */
export function gameIcon(game, size = 512, look = null) {
  const pal = (game.look?.palette?.length ? game.look.palette : null) ?? look?.palette ?? ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'];
  const bg = hex(look?.background ?? '#ffffff'), main = hex(pal[1] ?? pal[0]), a = hex(pal[2] ?? pal[0]), b = hex(pal[3] ?? pal[0]), c = hex(pal[4] ?? pal[0]);
  const r = size * 0.22, pad = size * 0.06;
  return png(size, size, (x, y) => {
    const px = Math.min(Math.max(x, pad + r), size - pad - r), py = Math.min(Math.max(y, pad + r), size - pad - r);
    if ((x - px) ** 2 + (y - py) ** 2 > r * r) return [...bg, 255];
    const u = x / size, v = y / size;
    const dot = (cx, cy, rr) => (u - cx) ** 2 + (v - cy) ** 2 < rr * rr;
    if (dot(0.34, 0.62, 0.11)) return [...a, 255];
    if (dot(0.62, 0.38, 0.13)) return [...b, 255];
    if (dot(0.68, 0.7, 0.07)) return [...c, 255];
    return [...main, 255];
  });
}

// ─── the build ───────────────────────────────────────────────────────────────

async function viteOf(root) {
  let file;
  try { file = createRequire(path.join(root, 'package.json')).resolve('vite/package.json'); } catch { return null; }
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  let e = pkg.exports?.['.'] ?? pkg.module ?? pkg.main;
  while (e && typeof e === 'object') e = e.import ?? e.default ?? e.node;
  const mod = await import(pathToFileURL(path.join(file, '..', e ?? 'index.js')).href);
  return mod.build ? mod : mod.default;
}

async function esbuildOf(root) {
  for (const from of [path.join(root, 'package.json'), path.join(HERE, '../package.json')]) {
    try { return await import(pathToFileURL(createRequire(from).resolve('esbuild')).href); } catch { /* not there */ }
  }
  return null;
}

/** Build the game's folder once: → { dir (a temporary folder with index.html and its files), by } */
export async function buildGame(root, { log = () => {} } = {}) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-game-build-'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const vite = await viteOf(root);
  if (vite) {
    log('building with the project\'s Vite');
    await vite.build({
      root, base: './', logLevel: 'warn', configFile: fs.existsSync(path.join(root, 'vite.config.js')) ? undefined : false,
      resolve: { dedupe: ['@ozsarman/clarityjs'] },
      build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 1e8, modulePreload: false, cssCodeSplit: false, target: 'es2020', rollupOptions: { output: { inlineDynamicImports: true, entryFileNames: 'game.js', assetFileNames: '[name][extname]' } } },
    });
    return { dir: out, by: 'vite' };
  }
  const esbuild = await esbuildOf(root);
  if (!esbuild) throw new Error(`Nothing to build the game with: run npm install in ${root} (it brings Vite)`);
  log('building with esbuild');
  const entry = /<script[^>]*type="module"[^>]*src="\/?([^"]+)"/.exec(html)?.[1] ?? 'main.js';
  await esbuild.build({ entryPoints: [path.join(root, entry)], bundle: true, format: 'esm', target: 'es2020', minify: true, outfile: path.join(out, 'game.js'), loader: { '.json': 'json', '.css': 'css' }, logLevel: 'warning', absWorkingDir: root });
  const css = ['style.css'].filter((f) => fs.existsSync(path.join(root, f)));
  for (const f of css) fs.copyFileSync(path.join(root, f), path.join(out, f));
  const page = html.replace(/<script[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>/, '<script type="module" src="./game.js"></script>').replace(/href="\/style\.css"/g, 'href="./style.css"');
  fs.writeFileSync(path.join(out, 'index.html'), page);
  return { dir: out, by: 'esbuild' };
}

const read = (dir) => { const out = {}; const walk = (d, pre = '') => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else out[pre + e.name] = fs.readFileSync(path.join(d, e.name)); } }; walk(dir); return out; };
const write = (dir, files) => { for (const [name, data] of Object.entries(files)) { const p = path.join(dir, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); } };

/** One file: every script and style of the page put inside it, its pictures as data. */
export function inline(files) {
  let html = files['index.html'].toString('utf8');
  const get = (ref) => files[ref.replace(/^\.?\//, '')];
  html = html.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (m, href) => { const f = get(href); return f ? `<style>\n${f.toString('utf8')}\n</style>` : m; });
  html = html.replace(/<script([^>]*)type="module"([^>]*)src="([^"]+)"([^>]*)><\/script>/g, (m, a, b, src) => { const f = get(src); return f ? `<script type="module">\n${f.toString('utf8').replace(/<\/script/gi, '<\\/script')}\n</script>` : m; });
  html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/g, '');
  const left = [...html.matchAll(/(?:src|href)="(\.?\/?[^"#:]+\.(?:js|css|png|svg|webp|jpg|mp3|ogg|wav|json))"/g)].map((m) => m[1]);
  if (left.length) throw new Error('These are still outside the one file: ' + left.join(', '));
  return html;
}

const slugOf = (game) => (game.title || 'game').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';

function pwaFiles(files, game, { quest = false, look }) {
  const name = game.title, slug = slugOf(game), bg = look?.background ?? '#ffffff';
  const manifest = { name, short_name: name.slice(0, 12), description: game.pitch ?? name, start_url: './index.html', scope: './', display: quest ? 'fullscreen' : 'standalone', orientation: quest ? 'landscape' : 'any', background_color: bg, theme_color: bg, icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] };
  const list = Object.keys(files).concat(['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'register-sw.js']).filter((f) => f !== 'sw.js');
  const sw = `// ${name}: everything the game needs, kept so it plays offline (cache-first; a new version replaces the cache)
const CACHE = '${slug}-${crc32(Buffer.concat(Object.values(files))).toString(36)}'
const FILES = ${JSON.stringify(list.map((f) => './' + f))}
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request))) })
`;
  let html = files['index.html'].toString('utf8');
  html = html.replace('</head>', `<link rel="manifest" href="./manifest.webmanifest">\n<meta name="theme-color" content="${bg}">\n<link rel="icon" href="./icon-192.png">\n<link rel="apple-touch-icon" href="./icon-192.png">\n<script src="./register-sw.js" defer></script>\n</head>`);
  return {
    ...files, 'index.html': html, 'manifest.webmanifest': JSON.stringify(manifest, null, 2) + '\n', 'sw.js': sw,
    'register-sw.js': `if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {})\n`,
    'icon-192.png': gameIcon(game, 192, look), 'icon-512.png': gameIcon(game, 512, look),
  };
}

/**
 * Export a game folder for a target. → { target, out, files: [{ name, bytes }], by }
 * @param {{ dir?: string, target: string, out?: string, look?: object, log?: (s: string) => void }} options
 */
export async function exportGame({ dir = '.', target, out, look = null, log = () => {} } = {}) {
  if (!TARGETS.includes(target)) throw new Error(`No target "${target}": ${TARGETS.join(', ')}`);
  const root = path.resolve(dir);
  if (!fs.existsSync(path.join(root, 'game.json'))) throw new Error(`No game.json in ${root}: make one with clarity game new "<a sentence>"`);
  const game = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
  const slug = slugOf(game);
  const dest = path.resolve(root, out ?? path.join('dist', target));
  const built = await buildGame(root, { log });
  const files = read(built.dir);
  fs.rmSync(built.dir, { recursive: true, force: true });
  if (!files['index.html']) throw new Error('The build made no index.html');
  let written = {};
  if (target === 'html') written = { [`${slug}.html`]: inline(files) };
  else if (target === 'itch') written = { [`${slug}-itch.zip`]: zip(files) };
  else if (target === 'web') written = files;
  else if (target === 'pwa' || target === 'quest') {
    written = pwaFiles(files, game, { quest: target === 'quest', look });
    if (target === 'quest') written['README.md'] = `# ${game.title} on Meta Quest\n\nServe this folder over https and open it in the Quest's browser: the game goes full screen, and the menu's Install puts it beside the headset's apps. The controllers play it as a gamepad. For the Horizon Store, the store's own tools package an installable page like this one; that is a step of its own.\n`;
  } else if (target === 'desktop') {
    written = Object.fromEntries(Object.entries(files).map(([k, v]) => ['app/' + k, v]));
    written['package.json'] = JSON.stringify({ name: slug, version: '1.0.0', private: true, description: game.pitch ?? game.title, main: 'main.cjs', scripts: { start: 'electron .' }, devDependencies: { electron: '^33.0.0' } }, null, 2) + '\n';
    written['main.cjs'] = `// ${game.title}: the game in a desktop window (Electron). npm install, then npm start.
const { app, BrowserWindow, Menu } = require('electron')
const path = require('node:path')
function open() {
  const win = new BrowserWindow({ width: 1280, height: 800, backgroundColor: ${JSON.stringify(look?.background ?? '#000000')}, title: ${JSON.stringify(game.title)}, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } })
  Menu.setApplicationMenu(null)
  win.loadFile(path.join(__dirname, 'app', 'index.html'))
}
app.whenReady().then(open)
app.on('window-all-closed', () => app.quit())
`;
    written['README.md'] = `# ${game.title} for the desktop\n\n\`npm install\`, then \`npm start\` opens the game in its own window. To hand it out (Windows, macOS, Linux, or a store such as Steam), package this folder with a tool such as electron-builder; that is a step of its own.\n`;
  } else if (target === 'capacitor') {
    written = Object.fromEntries(Object.entries(files).map(([k, v]) => ['www/' + k, v]));
    written['capacitor.config.json'] = JSON.stringify({ appId: `com.example.${slug.replace(/-/g, '')}`, appName: game.title, webDir: 'www' }, null, 2) + '\n';
    written['package.json'] = JSON.stringify({ name: slug, version: '1.0.0', private: true, dependencies: { '@capacitor/core': '^7.0.0' }, devDependencies: { '@capacitor/cli': '^7.0.0', '@capacitor/android': '^7.0.0', '@capacitor/ios': '^7.0.0' } }, null, 2) + '\n';
    written['README.md'] = `# ${game.title} as a phone app\n\n\`npm install\`, then \`npx cap add android\` (or \`ios\`) and \`npx cap open android\` to build it in Android Studio (or Xcode). Change appId in capacitor.config.json to your own before you publish.\n`;
  }
  fs.mkdirSync(dest, { recursive: true });
  write(dest, written);
  return { target, out: dest, by: built.by, files: Object.entries(written).map(([name, data]) => ({ name, bytes: Buffer.byteLength(data) })) };
}
