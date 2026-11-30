#!/usr/bin/env node
/**
 * @clarity-js/port, tried in a browser: the React fixtures of the tests are ported, compiled and
 * served as a browser with no bundler loads them, and used there. The 3D one (a React Three Fiber
 * scene) has to draw with @clarity-js/gl: the canvas is not one flat colour, the picture changes
 * from one moment to the next (its useFrame became frame()), and a click on the planet reaches the
 * handler that was its onClick. The three.js script (orbit.js) is ported too and has to draw and
 * move the same way: its loop became frame().
 *
 *   node scripts/check-port.mjs
 *   CLARITY_E2E_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/check-port.mjs
 *   node scripts/check-port.mjs --shots /tmp/port     also keep pictures
 *
 * It needs `typescript` (the porter's parser): beside CLARITY_TSC, in this repository or in website/.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transformComponent } from '../src/bundler.js';
import { portReact } from '../packages/clarity-port/src/react.js';
import { portThree } from '../packages/clarity-port/src/three.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;

let ts = null;
for (const from of [process.env.CLARITY_TSC && fs.existsSync(process.env.CLARITY_TSC) ? path.dirname(fs.realpathSync(process.env.CLARITY_TSC)) : null, ROOT, path.join(ROOT, 'website')].filter(Boolean)) { try { ts = createRequire(path.join(from, 'x.js'))('typescript'); break; } catch { /* not there */ } }
if (!ts) { console.log('check-port: no typescript here (CLARITY_TSC names none): not tried'); process.exit(0); }

let failed = 0;
const say = (ok, name, why = '') => { if (!ok) failed++; console.log(`  ${ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${name}${ok || !why ? '' : `\n    \x1b[31m${why}\x1b[0m`}`); };

// ── port and compile the fixtures ──
const modules = new Map();               // a URL path → JavaScript
const fixture = (name) => fs.readFileSync(path.join(ROOT, 'tests/runtime/port', name), 'utf8');
function ported(name, { beside = {} } = {}) {
  const r = portReact(fixture(name), { typescript: ts, filename: name });
  const typed = /\.tsx$/.test(name), base = name.replace(/\.[jt]sx$/, '');
  let source = r.clarity;
  for (const [spec, to] of Object.entries(beside)) source = to === null ? source.replace(new RegExp(`^import\\s+['"]${spec.replace(/[.\\/]/g, '\\$&')}['"]\\s*$`, 'm'), '') : source.replace(new RegExp(`(['"])${spec.replace(/[.\\/]/g, '\\$&')}\\1`), `'${to}'`);
  if (r.shared) {
    modules.set(`/app/${base}.shared.js`, typed ? ts.transpileModule(r.shared.code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText : r.shared.code);
    source = source.replace(new RegExp(`'\\./${base}\\.shared(?:\\.js)?'`, 'g'), `'/app/${base}.shared.js'`);
  }
  modules.set(`/app/${base}.js`, transformComponent(source, path.join(ROOT, 'tests/runtime/port', `${base}.clarity`), { typescript: typed ? ts : false }).code);
  return r;
}
console.log('\n@clarity-js/port, in a browser\n');
const counter = ported('Counter.jsx', { beside: { './counter.css': null, './Badge.clarity': '/app/Badge.js' } });
modules.set('/app/Badge.js', transformComponent('component Badge(value, onPick) { render { <b class="badge" on:click={ onPick?.(7) }>{ value }</b> } }', path.join(ROOT, 'Badge.clarity'), { typescript: false }).code);
const todo = ported('Todo.tsx');
const planet = ported('Planet.jsx');
say(counter.clarity && todo.clarity && planet.clarity, `ported and compiled: Counter.jsx, Todo.tsx, Planet.jsx (${planet.components.join(', ')})`);
// the three.js script
const world = portThree(fixture('orbit.js'), { typescript: ts, filename: 'orbit.js' });
modules.set('/app/World.js', transformComponent(world.clarity, path.join(ROOT, 'tests/runtime/port', `${world.components[0]}.clarity`), { typescript: false }).code);
say(!!world.clarity && !world.notes.some((n) => n.level === 'todo'), `ported and compiled: orbit.js, a three.js script (${world.components.join(', ')}), with nothing left for a person`);

const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>ported</title><link rel="icon" href="data:,">
<style>body { margin: 0; font-family: system-ui, sans-serif; } .space { width: 640px; } .space canvas { display: block; }</style>
<script type="importmap">{ "imports": { "@ozsarman/clarityjs": "/core/browser.js", "@ozsarman/clarityjs/": "/core/", "@ozsarman/clarityjs/runtime": "/core/runtime.js", "@ozsarman/clarityjs/game-loop": "/core/game-loop.js", "@clarity-js/gl": "/gl/index.js" } }</script>
</head><body>
<div id="counter"></div><div id="todo"></div><div id="space"></div><div id="world"></div>
<script type="module">
  import { mount } from '@ozsarman/clarityjs/runtime';
  import Counter from '/app/Counter.js';
  import { TodoList } from '/app/Todo.js';
  import Space from '/app/Planet.js';
  window.picked = [];
  mount(Counter, document.getElementById('counter'), { max: 3, onChange: (n) => window.picked.push(n) });
  mount(TodoList, document.getElementById('todo'), { title: 'Todo' });
  mount(Space, document.getElementById('space'), {});
  const World = (await import('/app/World.js')).default;
  mount(World, document.getElementById('world'), {});
  window.ready = true;
</script>
</body></html>`;

const send = (res, type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') return send(res, 'text/html; charset=utf-8', PAGE);
  if (modules.has(url)) return send(res, 'text/javascript', modules.get(url));
  for (const [prefix, dir] of [['/core/', path.join(ROOT, 'src')], ['/gl/', path.join(ROOT, 'packages/clarity-gl/src')]]) {
    if (!url.startsWith(prefix)) continue;
    let file = path.join(dir, path.normalize(url.slice(prefix.length)));
    if (!fs.existsSync(file) && fs.existsSync(file + '.js')) file += '.js';          // '@ozsarman/clarityjs/input' → /core/input → input.js
    if (file.startsWith(dir) && fs.existsSync(file)) return send(res, 'text/javascript', fs.readFileSync(file));
  }
  res.writeHead(404); res.end('not found');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const { chromium } = await import(pathToFileURL(path.join(ROOT, 'node_modules/playwright/index.mjs')).href);
const own = process.env.CLARITY_E2E_CHROME;
const browser = await chromium.launch(own ? { executablePath: own } : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
const said = []; page.on('console', (m) => { if (m.type() === 'error') said.push(m.text()); }); page.on('pageerror', (e) => said.push(e.message));
try {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 15000 });

  // the React components, in a real browser
  await page.click('#counter button:nth-of-type(1)');
  await page.fill('#counter input', 'Ada'); await page.click('#counter button:nth-of-type(4)');
  const c = await page.evaluate(() => [document.querySelector('#counter h2').textContent, document.querySelector('#counter .badge').textContent, [...document.querySelectorAll('#counter li')].map((l) => l.textContent).join(), window.picked.join()].join(' | '));
  say(c === 'Count: 1 | 2 | 1. Ada | 1', 'Counter: a press counts, the memo follows, the field is bound, a row is added, the callback gets React\'s value', c);
  await page.fill('#todo input', 'Milk'); await page.press('#todo input', 'Enter');
  await page.check('#todo li input'); await page.selectOption('#todo select', 'done');
  const t = await page.evaluate(() => [document.querySelector('#todo h1').textContent, [...document.querySelectorAll('#todo li')].map((l) => `${l.className}:${l.textContent.trim()}`).join()].join(' | '));
  say(t === 'Todo (0) | done:Milk', 'TodoList (TypeScript): a submit adds, a checkbox toggles through the reducer, the select filters', t);

  // the scene
  const canvas = await page.waitForSelector('#space canvas', { timeout: 15000 });
  await page.waitForTimeout(600);
  const box = await canvas.boundingBox();
  say(box && Math.round(box.width) === 640 && Math.round(box.height) === 400, `the scene fills its element: ${box && Math.round(box.width)} × ${box && Math.round(box.height)}`);
  const look = async () => { const png = await canvas.screenshot(); return { png, colours: await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const seen = new Set(); let sum = 0; for (let i = 0; i < d.length; i += 4 * 97) { seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); sum += d[i] + d[i + 1] * 3 + d[i + 2] * 7 + i % 1013; } return { distinct: seen.size, sum }; }, png.toString('base64')) }; };
  const first = await look();
  say(first.colours.distinct > 12, `it draws: ${first.colours.distinct} different colours in the picture (one flat colour would be 1)`);
  await page.waitForTimeout(500);
  const second = await look();
  say(second.colours.sum !== first.colours.sum, 'the picture changes from one moment to the next: useFrame became frame(), and the nodes move');
  if (shots) { fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, 'planet-1.png'), first.png); fs.writeFileSync(path.join(shots, 'planet-2.png'), second.png); await page.screenshot({ path: path.join(shots, 'page.png'), fullPage: true }); }
  // a click in the middle of the planet (the group stands at y = 1, the camera looks at the origin: a little above the middle)
  let pickedText = null;
  for (const [fx, fy] of [[0.5, 0.42], [0.5, 0.38], [0.5, 0.46], [0.5, 0.5]]) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(150);
    pickedText = await page.evaluate(() => document.querySelector('#space .picked')?.textContent ?? null);
    if (pickedText) break;
  }
  say(pickedText === 'Picked #4169e1', 'a click on the planet reaches what was its onClick, and the page says so', String(pickedText));

  // the three.js script's scene
  const stage = await page.waitForSelector('#world canvas', { timeout: 15000 });
  await stage.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const lookAt = async (el) => { const png = await el.screenshot(); return { png, colours: await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const seen = new Set(); let sum = 0; for (let i = 0; i < d.length; i += 4 * 97) { seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); sum += d[i] + d[i + 1] * 3 + d[i + 2] * 7 + i % 1013; } return { distinct: seen.size, sum }; }, png.toString('base64')) }; };
  const w1 = await lookAt(stage);
  say(w1.colours.distinct > 8, `the three.js script's scene draws: ${w1.colours.distinct} different colours in the picture`);
  // the crate stands in the middle, a little above the centre (the camera looks at the origin from above), and is tomato red on every side
  const mid = await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return [...g.getImageData(Math.round(img.width * 0.49), Math.round(img.height * 0.4), 1, 1).data]; }, w1.png.toString('base64'));
  say(mid[0] > 110 && mid[0] > mid[2] * 2, `the crate is where the script put it, in front of the floor: the middle of the picture is rgb(${mid.slice(0, 3).join(', ')})`);
  await page.waitForTimeout(700);
  const w2 = await lookAt(stage);
  say(w2.colours.sum !== w1.colours.sum, 'and it moves: the function that ran every frame became frame()');
  if (shots) { fs.writeFileSync(path.join(shots, 'world-1.png'), w1.png); fs.writeFileSync(path.join(shots, 'world-2.png'), w2.png); }
  say(said.length === 0, 'nothing was said in the console', said.slice(0, 4).join(' | '));
} catch (e) { say(false, 'could not finish', String(e.message).split('\n').slice(0, 5).join(' / ') + (said.length ? ' | console: ' + said.slice(0, 3).join(' | ') : '')); }
finally { await browser.close(); server.close(); }
console.log(`\n${failed ? `\x1b[31m${failed} failed\x1b[0m` : '\x1b[32mall passed\x1b[0m'}\n`);
process.exit(failed ? 1 : 0);
