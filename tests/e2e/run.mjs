#!/usr/bin/env node
/**
 * Clarity.js end-to-end tests — real Chromium (Playwright) against
 *   1. the showcase demos in website/public/demos (prebuilt, committed),
 *   2. apps scaffolded with create-clarity from this repo (--local), installed,
 *      built and served exactly as a user would: an SSR + router app (server
 *      render, hydration, navigation) and a SPA + router app.
 *
 *   npm run test:e2e                       # everything
 *   npm run test:e2e -- OrbRun             # only tests whose name contains "OrbRun"
 *   CLARITY_E2E_SKIP_APPS=1 npm run test:e2e   # demos only (no npm install)
 *   CLARITY_E2E_CHROME=/usr/bin/google-chrome  # use an installed Chrome instead of
 *                                              # Playwright's (npx playwright install chromium)
 *   npm run test:e2e -- WebGPU             # only the tests that draw with WebGPU
 *   CLARITY_E2E_GPU=1 CLARITY_E2E_CHROME=…     # on this machine's own GPU, not the software one
 *   CLARITY_E2E_SKIP_WEBGPU=1                  # only the WebGL2 half
 *   CLARITY_E2E_SKIP_SLOW=1                    # leave out the scenes that need a GPU and real time (SLOW_HERE);
 *                                              # GitHub's free runner draws them in software, too slowly
 *   CLARITY_E2E_SHADERS=file.json              # write down every shader program the run links
 *                                              # (website/public/gpu-check/shaders.json is made so)
 *
 * Every test that draws in 3D runs twice: with WebGL2, and again with WebGPU (named "… [WebGPU]"),
 * in a second browser started with what a WebGPU canvas needs on a machine with no GPU. The same
 * pages, the same checks; the page must really have drawn with WebGPU. Where the browser cannot
 * do WebGPU at all, those are skipped and say so.
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = (file) => import(pathToFileURL(file).href);      // a module by its place on disk (Windows does not take C:\… as a module's name)
// Python as this computer calls it, or null (on Windows `python3` may be a stub that only says where to get one)
const pythonHere = () => (process.env.CLARITY_E2E_NO_PYTHON ? null : ['python3', 'python'].find((name) => { const r = spawnSync(name, ['--version'], { encoding: 'utf8' }); return !r.error && r.status === 0 && /^Python 3/.test(r.stdout + r.stderr); }) ?? null);
const DEMOS = path.join(ROOT, 'website/public');
const CREATE = path.join(ROOT, 'packages/create-clarity/bin/create-clarity.js');
const filter = process.argv.slice(2).find((a) => !a.startsWith('-')) ?? '';
const skipApps = !!process.env.CLARITY_E2E_SKIP_APPS;
// Scenes whose test waits on real time while they draw (a dive, toys coming to rest, a screenshot of a 3D page): on a
// machine without a GPU, as GitHub's free runner is, they are drawn in software and the time runs out. They are left
// out there (CLARITY_E2E_SKIP_SLOW) and run on a machine with a GPU, as the Mac's run does.
const SLOW_HERE = ['Ticket Hall', 'The Sea Bath', 'Toy Chest', 'OrbRun', 'create-clarity --game'];
const skipSlow = !!process.env.CLARITY_E2E_SKIP_SLOW;

// ─── tiny test harness ───────────────────────────────────────────────────────
const tests = [];
const test = (name, fn, { app = false } = {}) => tests.push({ name, fn, app });
/** Thrown by a test that cannot run here (a tool it needs is not installed): counted as skipped, with the reason. */
class Skip extends Error {}
const assert = (c, m) => { if (!c) throw new Error(m ?? 'assertion failed'); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m ? m + ': ' : ''}expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

// ─── servers ─────────────────────────────────────────────────────────────────
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

function staticServer(root, { spa = false } = {}) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    let file = path.join(root, path.normalize(p));
    if (!file.startsWith(root)) { res.statusCode = 403; return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) {
      if (!spa) { res.statusCode = 404; return res.end('not found'); }
      file = path.join(root, 'index.html');
    }
    res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((r) => server.close(r)),
  })));
}

function run(cmd, args, cwd, label) {
  // (npm is npm.cmd on Windows, which Node starts only through a shell)
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' && cmd === 'npm', env: { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' } });
  if (r.status !== 0) throw new Error(`${label} failed (${r.status}):\n${(r.stderr || r.stdout || '').slice(-2000)}`);
  return r.stdout;
}

/** Scaffold with create-clarity (local framework), install and build. */
function scaffoldApp(dir, name, flags) {
  run(process.execPath, [CREATE, name, ...flags, '--yes', '--local', ROOT], dir, `create-clarity ${flags.join(' ')}`);
  const appDir = path.join(dir, name);
  run('npm', ['install', '--no-audit', '--no-fund'], appDir, `npm install (${name})`);
  run('npm', ['run', 'build'], appDir, `npm run build (${name})`);
  return appDir;
}

function startNode(args, cwd, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env } });
    let out = '';
    const onData = (d) => {
      out += d;
      const m = /http:\/\/localhost:(\d+)/.exec(out);
      if (m) resolve({ url: `http://localhost:${m[1]}`, close: () => child.kill(), output: () => out });
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', (d) => { out += d; });
    child.on('exit', (code) => reject(new Error(`server exited (${code}):\n${out}`)));
    setTimeout(() => reject(new Error('server did not start:\n' + out)), 20000);
  });
}

// ─── browser ─────────────────────────────────────────────────────────────────
let browser, gpuBrowser = null, gpu = false, gpuWhy = null;
// CLARITY_E2E_GPU: the tests draw on the machine's own GPU. Otherwise on a software one, which every machine has.
const OWN_GPU = !!process.env.CLARITY_E2E_GPU;
const GPU_ARGS = OWN_GPU ? ['--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader'];
// CLARITY_E2E_SHADERS: every program a page links is kept, vertex and fragment source as WebGL got them,
// so that a page can hand them all to another browser's WGSL compiler (website: /demos/GpuCheck.html).
const SHADERS = process.env.CLARITY_E2E_SHADERS || '', programs = new Map();
async function recordShaders(page) {
  await page.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype, source = new WeakMap(), parts = new WeakMap(), kept = new WeakMap();
    const list = (window.__programs = []);
    const shaderSource = G.shaderSource, attachShader = G.attachShader, linkProgram = G.linkProgram, varyings = G.transformFeedbackVaryings;
    G.shaderSource = function (shader, text) { source.set(shader, [this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER ? 'vertex' : 'fragment', text]); return shaderSource.call(this, shader, text); };
    G.attachShader = function (program, shader) { parts.set(program, [...(parts.get(program) || []), shader]); return attachShader.call(this, program, shader); };
    G.transformFeedbackVaryings = function (program, names, mode) { kept.set(program, [...names]); return varyings.call(this, program, names, mode); };
    G.linkProgram = function (program) {
      const p = { vertex: '', fragment: '', feedback: kept.get(program) || null };
      for (const shader of parts.get(program) || []) { const [kind, text] = source.get(shader) || []; if (kind) p[kind] = text; }
      list.push(p);
      return linkProgram.call(this, program);
    };
  });
  const close = page.close.bind(page);
  page.close = async (...a) => {
    const from = path.basename(new URL(page.url()).pathname).replace(/\.html$/, '') || 'a test page';
    for (const p of await page.evaluate(() => window.__programs || []).catch(() => [])) {
      const key = p.vertex + '\u0000' + p.fragment + '\u0000' + (p.feedback || []).join();
      if (p.vertex && p.fragment && !programs.has(key)) programs.set(key, { from, ...p });
    }
    await close(...a);
  };
}

async function openPage(url, viewport = { width: 1280, height: 800 }, locale = 'en-US') {
  if (gpu) { const [base, hash] = url.split('#'); url = base + (base.includes('?') ? '&' : '?') + 'gpu' + (hash === undefined ? '' : '#' + hash); }
  const page = await (gpu ? gpuBrowser : browser).newPage({ viewport, locale });
  if (gpu) page.setDefaultTimeout(120000);            // WebGPU without a GPU (a CI machine) is slow: a picture of the page can take longer than the usual 30 s
  if (SHADERS && !gpu) await recordShaders(page);
  if (gpu) {                                          // a page closed in a WebGPU test must have drawn with WebGPU
    const close = page.close.bind(page);
    page.close = async (...a) => {
      const backends = await page.evaluate(() => [...document.querySelectorAll('.clarity-scene')].map((el) => el.__glscene && el.__glscene.backend)).catch(() => []);
      await close(...a);
      for (const b of backends) eq(b, 'webgpu', 'the scene drew with WebGPU');
    };
  }
  const problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !/favicon|404 \(File not found\)|status of 404/.test(t)) problems.push('console.error: ' + t);
    if (m.type() === 'warning' && /\[Clarity/.test(t)) problems.push('clarity warning: ' + t);
  });
  // the WebGL demos compile their shaders on a software GPU in CI: give "load" room
  await page.goto(url, { timeout: 90000 });
  return { page, problems };
}

const hydrated = (page) => page.waitForFunction(() => document.getElementById('app')?.getAttribute('data-clarity-hydrated') === 'true', null, { timeout: 10000 });

// ─── demos ───────────────────────────────────────────────────────────────────
let demos;

test('OrbRun: markup bound to state draws through the own renderer, and the AI contract plays deterministically', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/OrbRun.html`);
  await page.waitForFunction(() => window.clarity?.game() && document.querySelector('.orb-badge')?.textContent !== '…', null, { timeout: 15000 });
  const drawn = await page.evaluate(() => ({ badge: document.querySelector('.orb-badge').textContent, nodes: document.querySelectorAll('clarity-gl').length, three: !!globalThis.__THREE__ }));
  assert(drawn.badge === 'own renderer' && drawn.nodes >= 12 && !drawn.three, 'drawn by @clarity-js/gl from markup, no three.js: ' + JSON.stringify(drawn));

  const r = await page.evaluate(() => {
    const g = window.clarity.game();
    window.clarity.clock.pause();
    g.act('start');
    const snap = (f) => JSON.parse(JSON.stringify(g.read(f)));
    const startTime = g.read('timeLeft');
    // Steer straight at the first orb until it is collected.
    let collected = false;
    for (let i = 0; i < 600 && !collected; i++) {
      const p = g.read('player'); const o = g.read('orbs')[0];
      const dx = o.x - p.x, dz = o.z - p.z, len = Math.hypot(dx, dz) || 1;
      g.act('steer', dx / len, dz / len);
      window.clarity.clock.step(1 / 60);
      collected = g.read('score') > 0;
    }
    // A read is a copy: mutating it changes nothing.
    const p = g.read('player'); p.x = 999;
    let unknown = null;
    try { g.act('teleport', 0, 0); } catch (e) { unknown = e.message; }
    return { score: g.read('score'), status: g.read('status'), startTime, after: g.read('timeLeft'), px: snap('player').x, unknown, audit: window.clarity.getAIAuditLog().length };
  });
  assert(r.score >= 1, 'collected an orb through act("steer") + clock.step: ' + JSON.stringify(r));
  eq(r.status, 'playing');
  assert(r.after < r.startTime, 'time advanced only through clock.step');
  assert(r.px !== 999, 'mutating a read value does not change state');
  assert(/Unknown action 'teleport'/.test(r.unknown ?? ''), 'undeclared actions are rejected: ' + r.unknown);
  assert(r.audit > 0, 'agent calls are audited');

  // The canvas really renders: two screenshots after advancing the game differ.
  const canvas = await page.$('.orb-scene canvas');
  const a = await canvas.screenshot();
  await page.evaluate(() => window.clarity.clock.advance(1.5));
  await page.waitForTimeout(100);
  const b = await canvas.screenshot();
  assert(!a.equals(b), 'canvas content changed after advancing the clock');

  // The built-in AI pilot plays on its own.
  await page.evaluate(() => window.clarity.clock.resume());
  await page.click('[data-testid=ai-pilot]');
  await page.waitForFunction(() => window.clarity.game().read('score') >= 3, null, { timeout: 20000 });
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('CoralLight: the reef is drawn by the own renderer, and an agent finds a pearl through the AI contract alone', async () => {
  // a Turkish browser on purpose: the demos speak English whatever the browser's language is
  const { page, problems } = await openPage(`${demos.url}/demos/CoralLight.html?q=low`, undefined, 'tr-TR');
  await page.waitForFunction(() => window.clarity?.scene?.()?.renderer, null, { timeout: 60000 });
  eq(await page.textContent('[data-testid=dive]'), 'Dive in', 'English, in a Turkish browser');
  const r = await page.evaluate(() => {
    const g = window.clarity.game();
    const clock = window.clarity.clock;
    clock.pause();
    const before = g.read('status');
    g.act('dive');
    let steps = 0;
    while (g.read('pearlsLeft') === 7 && steps < 400) {
      const s = g.read('sonar');
      const turn = Math.max(-1, Math.min(1, s.bearing * 1.8));
      const pitch = Math.max(-1, Math.min(1, s.dy / Math.max(3, s.distance * 0.45)));
      g.act('swim', turn, pitch, s.distance > 12);
      clock.advance(0.2);
      steps++;
    }
    const sonar = g.read('sonar'); sonar.distance = -1;   // a read is a copy
    // every creature is turned to face where it swims: the shark's own +z (its nose) against its velocity
    const sk = window.clarity.reef.fauna.shark, v = window.clarity.reef.fauna.sharkState.vel, vl = Math.hypot(v[0], v[1], v[2]);
    const nose = (sk.world[8] * v[0] + sk.world[9] * v[1] + sk.world[10] * v[2]) / (Math.hypot(sk.world[8], sk.world[9], sk.world[10]) * vl);
    return { before, steps, left: g.read('pearlsLeft'), status: g.read('status'), lives: g.read('lives'),
      discovered: g.read('discovered'), sonarAfter: g.read('sonar').distance, nose, three: !!globalThis.__THREE__,
      drawn: window.clarity.scene().stats.calls };
  });
  eq(r.before, 'title');
  assert(!r.three, 'no three.js on the page');
  assert(r.drawn > 50, 'the reef is drawn by the own renderer: ' + r.drawn + ' draw calls');
  assert(r.nose > 0.9, 'the shark swims nose-first: ' + r.nose);
  assert(r.left === 6, 'one pearl collected by steering with act("swim"): ' + JSON.stringify(r));
  eq(r.status, 'playing');
  assert(r.discovered.includes('clam'), 'the giant clam was discovered on the way');
  assert(r.sonarAfter !== -1, 'mutating a read does not change state');
  await page.evaluate(() => window.clarity.clock.resume());
  await page.waitForTimeout(500);
  eq(await page.evaluate(() => document.querySelectorAll('.reef-pearls i.on').length), 1, 'the HUD shows the pearl');
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('Serpentine: opens on the whole knot, drawn by the own renderer right side out, an agent can focus any snake', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/Serpentine.html#low`, undefined, 'tr-TR');
  await page.waitForSelector('.serp.is-ready', { timeout: 120000 });
  const r = await page.evaluate(async () => {
    const c = window.clarity, g = c.game(), nest = c.nest, sim = c.sim;
    const out = { grown: nest.grown, hero0: g.read('hero'), snakes: g.read('snakes').length, card: document.querySelector('.serp-card h2')?.textContent };
    // every snake is part of the knot
    out.farthestHead = Math.max(...sim.snakes.map((_, k) => { const h = sim.headOf(k); return Math.hypot(h.x, h.z); }));
    // the tube must be wound counter-clockwise seen from outside (it was once drawn inside-out,
    // which looks like a snake cut open): the first triangle's normal points away from the spine
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    out.winding = nest.bodies.map((b) => {
      const geo = b.mesh.geometry, A = geo.attributes, RS1 = b.verts / b.rows, i0 = Math.floor(b.rows / 2);
      const base = i0 * (RS1 - 1) * 6, tri = [0, 1, 2].map((j) => geo.index.data[base + j]);
      const pts = tri.map((v) => {
        const f = b.frameAt(A.aTS.data[v * 2]), th = A.aAng.data[v] * Math.PI * 2, w = A.aProf.data[v * 4], h = A.aProf.data[v * 4 + 1];
        return { p: [0, 1, 2].map((k) => f.p[k] + f.sd[k] * Math.cos(th) * w + f.dr[k] * Math.sin(th) * h), c: [...f.p] };
      });
      const e1 = [0, 1, 2].map((k) => pts[1].p[k] - pts[0].p[k]), e2 = [0, 1, 2].map((k) => pts[2].p[k] - pts[0].p[k]);
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      return dot(n, [0, 1, 2].map((k) => pts[0].p[k] - pts[0].c[k])) > 0;
    });
    // the skull is rigid: the drawn chain's head joints are in line
    out.headBend = Math.max(...nest.bodies.map((b, k) => {
      const Q = b.chain, nH = sim.snakes[k].nHead; let worst = 0;
      for (let i = 1; i < nH; i++) {
        const a = [0, 1, 2].map((j) => Q[i * 3 + j] - Q[i * 3 - 3 + j]), d = [0, 1, 2].map((j) => Q[i * 3 + 3 + j] - Q[i * 3 + j]);
        worst = Math.max(worst, Math.acos(Math.min(1, dot(a, d) / (Math.hypot(...a) * Math.hypot(...d)))) * 57.3);
      }
      return worst;
    }));
    await g.act('focus', 'python'); out.hero1 = g.read('hero');
    await g.act('focus', 'Sunbeam snake'); out.hero3 = g.read('hero');      // by name, and not the first in the list
    await g.act('focus', 'knot'); out.hero2 = g.read('hero');
    out.three = !!globalThis.__THREE__; out.drawn = c.scene().stats.calls;
    out.photo = c.scene().screenshot('image/png').length;
    try { g.read('progress'); out.forbidden = false; } catch { out.forbidden = true; }
    return out;
  });
  assert(r.grown, 'starts from the baked knot (website/scripts/bake-serpentine.mjs)');
  eq(r.hero0, -1, 'the first view is the whole knot');
  eq(r.card, 'The knot', 'English, in a Turkish browser');
  eq(r.snakes, 8);
  assert(r.farthestHead < 2.2, 'all eight are in the knot: ' + r.farthestHead);
  assert(r.winding.every(Boolean), 'bodies are wound outside-out: ' + JSON.stringify(r.winding));
  assert(r.headBend < 2, 'skulls are straight: ' + r.headBend.toFixed(2) + '°');
  eq(r.hero1, 0, 'act("focus", "python")');
  eq(r.hero3, 4, 'act("focus", "Sunbeam snake")');
  eq(r.hero2, -1, 'act("focus", "knot")');
  assert(!r.three && r.drawn > 20, 'drawn by the own renderer, no three.js: ' + r.drawn + ' draw calls');
  assert(r.photo > 20000, 'the photo button has a picture to save: ' + r.photo + ' characters');
  assert(r.forbidden, 'undeclared state stays unreadable');
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('Lightkeeper: the light matters, the night renders, and an agent keeps every boat off the rocks', async () => {
  // the simulation is plain JS: the same rules, without a screen. In the dark most boats are lost.
  const { createSim } = await load(path.join(ROOT, 'website/demos-src/src/lightkeeper/sim.js'));
  const dark = createSim({ seed: 20 }); dark.start(20);
  let wrecks = 0;
  for (let i = 0; i < 90 * 30; i++) { dark.aim(60, -4); for (const e of dark.step(1 / 30)) if (e.type === 'wreck') wrecks++; dark.lost = 0; }
  assert(wrecks >= 4, 'with the light turned away, boats are lost: ' + wrecks);

  const { page, problems } = await openPage(`${demos.url}/demos/Lightkeeper.html#low`, undefined, 'tr-TR');
  await page.waitForSelector('.keeper-loading.gone', { timeout: 120000 });
  eq(await page.textContent('[data-testid=start]'), 'Light the lamp', 'English, in a Turkish browser');
  const r = await page.evaluate(async () => {
    const c = window.clarity, g = c.game(), sim = c.sim;
    const out = { status0: g.read('status'), actions: g.actions ?? null };
    await g.act('start');
    out.status1 = g.read('status');
    // 80 seconds of the night, played through the contract alone: read the boats, aim the light
    let saved = 0, lost = 0, aims = 0;
    for (let i = 0; i < 80 * 10; i++) {
      const boats = sim.snapshot();                         // what read("boats") serves, without waiting for the HUD's next sync
      const urgent = boats.filter((b) => b.danger !== null).sort((a, b) => a.danger - b.danger)[0];
      const far = boats.reduce((a, b) => (!a || b.z < a.z ? b : a), null);
      if (urgent) { await g.act('aim', urgent.rock.x * 0.7 + urgent.x * 0.3, urgent.rock.z * 0.7 + urgent.z * 0.3); aims++; }
      else if (far) { await g.act('aim', far.x + Math.sin(far.heading) * 12, far.z + Math.cos(far.heading) * 12); aims++; }
      for (let k = 0; k < 6; k++) for (const e of sim.step(1 / 60)) { if (e.type === 'saved') saved++; if (e.type === 'wreck') lost++; }
    }
    out.saved = saved; out.lost = lost; out.aims = aims;
    // the component copies the night into its state a few times a second: wait for it (frames are slow on a software GPU)
    for (let i = 0; i < 200 && g.read('saved') < saved; i++) await new Promise((res) => setTimeout(res, 100));
    out.boats = g.read('boats'); out.spot = g.read('spot'); out.hour = g.read('hour'); out.savedState = g.read('saved');
    try { g.read('toasts'); out.forbidden = false; } catch { out.forbidden = true; }
    try { await g.act('togglePause'); out.blocked = g.read('status') === 'playing'; } catch { out.blocked = true; }
    const stats = c.scene().stats;
    out.calls = stats.calls; out.programs = stats.programs; out.three = !!globalThis.__THREE__;
    out.rocks = sim.rocks.length;
    return out;
  });
  eq(r.status0, 'title'); eq(r.status1, 'playing');
  assert(r.saved >= 4, 'boats came home: ' + r.saved);
  eq(r.lost, 0, 'no boat was lost while the agent kept the light');
  assert(r.aims > 100, 'the agent aimed: ' + r.aims);
  assert(Array.isArray(r.boats) && r.boats.every((b) => typeof b.x === 'number' && typeof b.name === 'string' && 'danger' in b), 'boats are readable: ' + JSON.stringify(r.boats).slice(0, 200));
  assert(typeof r.spot.x === 'number' && /^\d\d:\d\d$/.test(r.hour), 'spot and hour are readable: ' + JSON.stringify(r.spot) + ' ' + r.hour);
  assert(r.savedState >= 4, 'the HUD state follows the night: ' + r.savedState);
  assert(r.forbidden, 'undeclared state stays unreadable');
  assert(r.blocked, 'undeclared actions do nothing');
  assert(r.calls > 0 && r.programs >= 9 && r.rocks >= 13, 'the scene draws through the own renderer: ' + r.calls + ' calls, ' + r.programs + ' programs');
  assert(!r.three, 'there is no three.js on the page');
  eq(problems.join('\n'), '', 'no page errors (a shader that fails to compile would show here)');
  await page.close();
});

test('Dustup: the dust matters, the evening renders, and an agent drives through the pack by the contract alone', async () => {
  // the simulation is plain JS: the same rules, without a screen. Riders lose you in dust, and only in dust.
  const { createSim } = await load(path.join(ROOT, 'website/demos-src/src/dustup/sim.js'));
  const evening = (seed, dust) => {
    const sim = createSim({ seed, dust }); sim.start(seed);
    let lost = 0;
    for (let i = 0; i < 75 * 10 && sim.status === 'playing'; i++) {
      const plan = sim.driver(); sim.steer(Math.round(plan.x * 10) / 10, Math.round(plan.z * 10) / 10);
      for (let k = 0; k < 6; k++) for (const e of sim.step(1 / 60)) if (e.type === 'lost') lost++;
    }
    return lost;
  };
  const dusty = evening(14, true) + evening(25, true) + evening(36, true), clean = evening(14, false) + evening(25, false) + evening(36, false);
  assert(dusty >= 5, 'riders lose a driver who throws dust: ' + dusty);
  assert(clean <= 1, 'without dust nobody loses you: ' + clean);
  const idle = createSim({ seed: 14 }); idle.start(14);
  for (let i = 0; i < 90 * 60 && idle.status === 'playing'; i++) idle.step(1 / 60);
  eq(idle.status, 'over', 'a car that never steers is run down or hits a rock');

  const { page, problems } = await openPage(`${demos.url}/demos/Dustup.html#low`, undefined, 'tr-TR');
  await page.waitForSelector('.dust-loading.gone', { timeout: 120000 });
  eq(await page.textContent('[data-testid=start]'), 'Start the engine', 'English, in a Turkish browser');
  const r = await page.evaluate(async () => {
    const c = window.clarity, g = c.game(), sim = c.sim, chase = c.chase;
    const out = { status0: g.read('status') };
    await g.act('start');
    out.status1 = g.read('status');
    // hold the page's own clock and play one known evening in fixed steps, through the contract alone:
    // read the car, the pack and the rocks; steer
    c.clock.pause();
    chase.start(25);
    let steers = 0, wrecks = 0, lost = 0;
    chase.on((e) => { if (e.type === 'wreck') wrecks++; if (e.type === 'lost') lost++; });
    for (let i = 0; i < 75 * 10 && sim.status === 'playing'; i++) {
      const plan = sim.driver();                           // plans from sim.view(): exactly what read("car" | "pack" | "rocks") serves
      await g.act('steer', Math.round(plan.x * 10) / 10, Math.round(plan.z * 10) / 10); steers++;
      for (let k = 0; k < 6; k++) chase.step(1 / 60);
    }
    out.sim = { status: sim.status, t: sim.t, shaken: sim.shaken, wrecks, lost, puffs: sim.puffs.length }; out.steers = steers;
    // let the page run again: the component copies the evening into its state ten times a second
    c.clock.resume();
    for (let i = 0; i < 200 && g.read('shaken') < sim.shaken; i++) await new Promise((res) => setTimeout(res, 100));
    out.car = g.read('car'); out.pack = g.read('pack'); out.rocks = g.read('rocks'); out.wind = g.read('wind'); out.dusk = g.read('dusk'); out.shaken = g.read('shaken');
    out.driver = document.querySelector('.dust-agent') ? 'agent' : 'human';
    try { g.read('toasts'); out.forbidden = false; } catch { out.forbidden = true; }
    try { await g.act('togglePause'); out.blocked = g.read('status') !== 'paused'; } catch { out.blocked = true; }
    out.calls = c.scene().stats.calls; out.programs = c.scene().stats.programs;
    out.three = !!globalThis.__THREE__;
    return out;
  });
  eq(r.status0, 'title'); eq(r.status1, 'playing');
  eq(r.sim.status, 'playing', 'the agent is still driving after 75 seconds: ' + JSON.stringify(r.sim));
  assert(r.sim.shaken >= 3 && r.sim.lost >= 1, 'riders were shaken off, some of them lost in the dust: ' + JSON.stringify(r.sim));
  assert(r.steers > 700 && r.sim.puffs > 20, 'the agent steered and the wheels threw dust: ' + r.steers + ' / ' + r.sim.puffs);
  assert(typeof r.car.x === 'number' && typeof r.car.heading === 'number' && typeof r.car.slide === 'number', 'the car is readable: ' + JSON.stringify(r.car));
  assert(Array.isArray(r.pack) && r.pack.every((p) => typeof p.name === 'string' && typeof p.distance === 'number' && typeof p.blind === 'boolean'), 'the pack is readable: ' + JSON.stringify(r.pack).slice(0, 200));
  assert(Array.isArray(r.rocks) && r.rocks.every((k) => typeof k.x === 'number' && k.r > 1), 'the rocks are readable: ' + JSON.stringify(r.rocks).slice(0, 120));
  assert(typeof r.wind.x === 'number' && r.dusk > 0.25 && r.dusk < 0.4, 'wind and time of day are readable: ' + JSON.stringify(r.wind) + ' ' + r.dusk);
  assert(r.shaken >= 3, 'the HUD state follows the chase: ' + r.shaken);
  eq(r.driver, 'agent', 'the page shows that an agent is driving');
  assert(r.forbidden, 'undeclared state stays unreadable');
  assert(r.blocked, 'undeclared actions do nothing');
  assert(r.calls > 0 && r.programs >= 8, 'the scene draws, on Clarity\'s own renderer: ' + r.calls + ' calls, ' + r.programs + ' programs');
  eq(r.three, false, 'three.js is not on the page');
  eq(problems.join('\n'), '', 'no page errors (a shader that fails to compile would show here)');
  await page.close();
});

test('Storm in a Tea Glass: every weather and its stirred face, met by an agent through the contract; drawn with the skill pack\'s recipes', async () => {
  // the weather is plain JS: all eight phenomena can be met without a screen, and the same seed brings the same storm
  const { createSim, PHENOMENA, ALMANAC } = await load(path.join(ROOT, 'website/demos-src/src/teastorm/sim.js'));
  const brew = (seed) => {
    const sim = createSim({ seed }), run = (sec, fn) => { for (let i = 0; i < sec * 60; i++) { fn && fn(); sim.step(1 / 60); } }, log = [];
    run(3); log.push(sim.seen.join());
    run(4, () => sim.stir(1)); log.push(sim.funnel.toFixed(3));
    sim.setWeather('storm'); run(6); log.push(sim.strikes); run(6, () => sim.stir(1)); log.push(sim.spout.toFixed(2), sim.strikes);
    sim.setWeather('frost'); run(8, () => sim.stir(1)); log.push(sim.ice.toFixed(2), sim.spin.toFixed(2), sim.gust.toFixed(1));
    sim.tap(0, 0); log.push(sim.cracks, sim.events.some((e) => e.type === 'crack'));
    sim.setWeather('fire'); run(8); run(5, () => sim.stir(-1)); log.push(sim.temp.toFixed(2), sim.spout.toFixed(2));
    return { sim, log };
  };
  const a = brew(7), b = brew(7), c = brew(8);
  eq(a.log[0], 'steam', 'hot tea steams');
  assert(+a.log[1] > 0.3, 'stirred, it is a whirlpool: ' + a.log[1]);
  assert(a.log[2] >= 1 && +a.log[3] > 0.9 && a.log[4] > a.log[2], 'a storm strikes, a stirred storm raises a waterspout and strikes more: ' + a.log.slice(2, 5));
  assert(+a.log[5] > 0.95 && Math.abs(+a.log[6]) < 0.05 && +a.log[7] > 8, 'frozen tea does not turn, the air does: ' + a.log.slice(5, 8));
  assert(a.log[8] > 0.3 && a.log[9] === true, 'a tap cracks the ice');
  assert(+a.log[10] > 0.95 && +a.log[11] > 0.9, 'a flambé boils, and stirred it is a fire whirl');
  eq(PHENOMENA.filter((p) => !a.sim.seen.includes(p)).join(), '', 'all eight were met');
  eq(JSON.stringify(a.log), JSON.stringify(b.log), 'the same seed is the same weather');
  assert(JSON.stringify(a.sim.events.filter((e) => e.type === 'strike').map((e) => e.seed)) !== JSON.stringify(c.sim.events.filter((e) => e.type === 'strike').map((e) => e.seed)), 'another seed is another storm');

  const { page, problems } = await openPage(`${demos.url}/demos/TeaStorm.html#low`, undefined, 'tr-TR');
  await page.waitForSelector('.tea-loading.gone', { timeout: 120000 });
  eq(await page.textContent('[data-testid=start]'), 'Pour the tea', 'English, in a Turkish browser');
  const r = await page.evaluate(async () => {
    const c = window.clarity, g = c.game(), storm = c.storm, sim = c.sim;
    const out = { status0: g.read('status') };
    await g.act('setWeather', 'storm'); out.early = sim.weather;            // nothing happens before the tea is poured
    await g.act('start');
    out.status1 = g.read('status');
    // hold the page's clock and brew through the contract alone: change the weather, wait for its first face, stir for its second
    c.clock.pause();
    const run = (sec) => { for (let i = 0; i < sec * 60; i++) storm.step(1 / 60, 1); };
    let acts = 0;
    for (const w of ['calm', 'storm', 'frost', 'fire']) {
      if (sim.weather !== w) { await g.act('setWeather', w); acts++; }
      run(9);
      for (let i = 0; i < 28; i++) { await g.act('stir', 1, 0.5); acts++; run(0.25); }
      if (w === 'frost') { await g.act('tap', 0.03, 0.02); acts++; run(0.2); out.cracks = sim.cracks; }
    }
    out.acts = acts; out.sim = { seen: sim.seen.slice(), strikes: sim.strikes, cracks: out.cracks, spout: sim.spout };
    // draw it for real: the pools of particles, the flames and the water belong to the skill pack's recipes
    for (let i = 0; i < 20; i++) c.clock.step(1 / 60);
    out.pools = storm.weather.pools.map((p) => p.count); out.flames = storm.weather.flames.count; out.water = storm.ripples.alive; out.scale = storm.scale;
    // let the page run again: the component copies the glass into its state ten times a second
    c.clock.resume();
    for (let i = 0; i < 200 && g.read('seen').length < 8; i++) await new Promise((res) => setTimeout(res, 100));
    out.weather = g.read('weather'); out.glass = g.read('glass'); out.seen = g.read('seen'); out.met = document.querySelector('[data-testid=met]').textContent;
    out.pips = document.querySelectorAll('.tea-weather u.met').length;
    try { g.read('toasts'); out.forbidden = false; } catch { out.forbidden = true; }
    try { await g.act('toggleAgent'); out.blocked = !document.querySelector('.tea-agent'); } catch { out.blocked = true; }
    out.calls = c.scene().stats.calls; out.programs = c.scene().stats.programs;
    out.three = !!globalThis.__THREE__; out.png = c.scene().screenshot().length;
    return out;
  });
  eq(r.status0, 'title'); eq(r.early, 'calm', 'actions wait for the tea to be poured'); eq(r.status1, 'brewing');
  eq(r.sim.seen.length, 8, 'the agent met all eight: ' + r.sim.seen.join(', '));
  assert(r.sim.strikes >= 2 && r.sim.cracks > 0, 'lightning struck and the ice was cracked: ' + JSON.stringify(r.sim));
  assert(r.acts > 100, 'through the contract: ' + r.acts + ' actions');
  assert(r.pools.reduce((n, k) => n + k, 0) > 40 && r.flames === 9, 'particles and flames are in the air: ' + r.pools + ' / ' + r.flames);
  assert(r.water === true, 'the ripples run on a float texture');
  eq(r.weather, 'fire'); eq(r.seen.length, 8, 'the page state follows the glass'); eq(r.met.trim(), '8'); eq(r.pips, 8, 'every pip of the almanac is lit');
  assert(typeof r.glass.temperature === 'number' && r.glass.temperature > 0.9 && typeof r.glass.spin === 'number' && r.glass.strikes >= 2, 'the glass is readable: ' + JSON.stringify(r.glass));
  assert(r.forbidden, 'undeclared state stays unreadable');
  assert(r.blocked, 'undeclared actions do nothing');
  assert(r.calls > 0 && r.programs >= 12, 'the scene draws, on Clarity\'s own renderer: ' + r.calls + ' calls, ' + r.programs + ' programs');
  assert(r.png > 20000, 'a picture can be taken: ' + r.png);
  eq(r.three, false, 'three.js is not on the page');
  eq(problems.join('\n'), '', 'no page errors (a shader that fails to compile would show here)');
  await page.close();
});

// ─── the skill pack ───────────────────────────────────────────────────────────
/** Bundle an entry that uses the skill pack (and, for a .clarity file, compile it) into a page of its own under `work`. */
async function buildPage(name, entry) {
  const { build } = await import('esbuild');
  const { compile } = await load(path.join(ROOT, 'src/index.js'));
  const RUNTIME = path.join(ROOT, 'src/runtime.js'), dir = path.join(work, name);
  fs.mkdirSync(dir, { recursive: true });
  const plugin = { name: 'clarity', setup(b) {
    b.onResolve({ filter: /(^|\/)clarity-runtime(\.js)?$/ }, () => ({ path: RUNTIME }));
    b.onResolve({ filter: /^@ozsarman\/clarityjs(\/[\w-]+)?$/ }, (a) => { const sub = a.path.split('/')[2] ?? 'index'; return { path: sub === 'runtime' ? RUNTIME : path.join(ROOT, 'src', sub + '.js') }; });
    b.onResolve({ filter: /^@clarity-js\/gl$/ }, () => ({ path: path.join(ROOT, 'packages/clarity-gl/src/index.js') }));
    b.onResolve({ filter: /^@clarity-js\/gl\/webgpu$/ }, () => ({ path: path.join(ROOT, 'packages/clarity-gl/src/webgpu.js') }));
    b.onResolve({ filter: /^@clarity-js\/gl\/island$/ }, () => ({ path: path.join(ROOT, 'packages/clarity-gl/src/island.js') }));
    b.onResolve({ filter: /^@clarity-js\/gl\/blender$/ }, () => ({ path: path.join(ROOT, 'packages/clarity-gl/src/blender.js') }));
    b.onResolve({ filter: /^@clarity-js\/audio$/ }, () => ({ path: path.join(ROOT, 'packages/clarity-audio/src/index.js') }));
    b.onResolve({ filter: /^@clarity-js\/engine(\/view|\/editor)?$/ }, (a) => ({ path: path.join(ROOT, 'packages/clarity-engine/src', a.path.endsWith('/view') ? 'view.js' : a.path.endsWith('/editor') ? 'editor.js' : 'index.js') }));
    b.onLoad({ filter: /\.clarity$/ }, async (a) => ({ contents: compile(await fs.promises.readFile(a.path, 'utf8'), { filename: a.path, runtimePath: './clarity-runtime.js' }).code, loader: 'js', resolveDir: path.dirname(a.path) }));
  } };
  // ?gpu in the address draws the page with WebGPU (the WebGPU tests open it that way)
  const SWITCH = `import { defaultBackend, webgpu } from '@clarity-js/gl';\nif (/[?&]gpu\\b/.test(location.search)) defaultBackend(webgpu);\n`;
  if (entry.stdin) entry = { ...entry, stdin: { ...entry.stdin, contents: SWITCH + entry.stdin.contents } };
  // splitting: true makes every import() a file of its own (main.js stays the entry)
  await build({ ...entry, bundle: true, format: 'esm', target: 'es2020', ...(entry.splitting ? { outdir: dir, entryNames: 'main', chunkNames: 'part-[hash]' } : { outfile: path.join(dir, 'main.js') }), logLevel: 'silent', plugins: [plugin] });
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body,#app{margin:0;height:100%;background:#000}</style><div id="app"></div><script type="module" src="./main.js"></script>');
  return dir;
}

test('The Lagoon Wakes: a food web started from the bottom brings all seven, in Node and in the page, through the contract alone', async () => {
  // the rules, in Node: the same file the page runs
  const { createSim, advise, shapeAt, depthAt, VISITORS, RADIUS, CAY, PINCHES } = await load(path.join(ROOT, 'website/demos-src/src/lagoon/sim.js'));
  const tend = (seed, policy, seconds = 150) => {
    const sim = createSim({ seed }), log = [];
    let hunts = 0;
    for (let i = 0; i < seconds * 60; i++) {
      if (policy && i % 15 === 0) { const a = advise(sim.report(), sim.t); if (a) sim[a.act](a.x, a.z); }
      sim.step(1 / 60);
      for (const e of sim.events.splice(0)) { if (e.type === 'visitor') log.push(e.name + '@' + Math.round(sim.t)); else if (e.type === 'hunt') hunts++; }
    }
    return { sim, log, hunts };
  };
  const a = tend(3, true), b = tend(3, true), c = tend(4, true), idle = tend(3, false, 60);
  eq(a.sim.seen.join(), VISITORS.join(), 'fed from the bottom, they come in order: ' + a.log.join(' '));
  eq(a.log.join(), b.log.join(), 'the same seed is the same afternoon');
  assert(a.log.join() !== c.log.join() && c.sim.seen.length === 7, 'another seed is another afternoon, and it ends the same way: ' + c.log.join(' '));
  eq(idle.sim.seen.length + idle.sim.schools.length + idle.sim.sharks.length, 0, 'nobody comes to a lagoon that is not fed');
  assert(a.hunts > 5 && a.sim.fish > 100, 'sharks hunt and the schools hold: ' + a.hunts + ' hunts, ' + Math.round(a.sim.fish) + ' fish');
  assert(idle.sim.report().growth === 0.34 && a.sim.report().growth > 0.8, 'corals grow only where they are fed: ' + a.sim.report().growth);
  {
    const sim = createSim({ seed: 3 });
    for (let i = 0; i < 9; i++) sim.feed(1, 1);
    eq(sim.plankton.length, PINCHES, 'a hand holds six pinches; the seventh is refused');
    assert(sim.feed(1, 1) === false && sim.feed(NaN, 0) === false, 'no pinch left, and nonsense is refused');
    for (let i = 0; i < 300; i++) sim.step(1 / 60);
    assert(sim.feed(40, 0) && Math.hypot(sim.plankton.at(-1).x, sim.plankton.at(-1).z) <= RADIUS + 1e-6, 'a throw past the reef lands inside it');
    sim.sharks.push({ id: 99, x: 2, z: 0, h: 0, v: 1, age: 9, mode: 'hunt', prey: -1, cool: 0 });
    sim.splash(2.5, 0);
    eq(sim.sharks[0].mode, 'flee', 'a slap on the water sends a hunting shark off');
  }
  assert(depthAt(0, 0) > 1.5 && depthAt(7.3, 0) < 0.5 && depthAt(0, -7.5) > 2 && depthAt(14, 0) > 10, 'sand, reef, channel, open sea');
  assert(shapeAt(CAY.x, CAY.z).depth < -0.2 && a.sim.corals.every((k) => depthAt(k.x, k.z) > 0.15), 'the cay stands out of the water and no coral is under its sand');

  const { page, problems } = await openPage(`${demos.url}/demos/Lagoon.html#low`, undefined, 'tr-TR');
  await page.waitForSelector('.lag-loading.gone', { timeout: 120000 });
  eq(await page.textContent('[data-testid=start]'), 'Wade in', 'English, in a Turkish browser');
  const r = await page.evaluate(async () => {
    const c = window.clarity, g = c.game(), L = c.lagoon, sim = c.sim, s0 = (n) => n;
    const out = { status0: g.read('status') };
    await g.act('feed', 1, 1); out.early = sim.plankton.length;             // nothing happens before you wade in
    await g.act('start');
    out.status1 = g.read('status');
    // hold the page's clock and tend the lagoon through the contract alone: read the report, feed or slap
    c.clock.pause();
    let acts = 0;
    for (let i = 0; i < 130 * 60 && sim.seen.length < 7; i++) {
      if (i % 15 === 0) { const a = c.advise(sim.report(), sim.t); if (a) { await g.act(a.act, a.x, a.z); acts++; } }
      L.step(1 / 60, 0.46);
    }
    out.acts = acts; out.t = Math.round(sim.t); out.seen = sim.seen.slice();
    // draw it for real, with the pod still in the lagoon
    for (let i = 0; i < 20; i++) c.clock.step(1 / 60);
    out.orcas = L.life.pools.orca.filter((o) => o.node.visible).length; out.shadows = L.life.shadows; out.spray = L.spray.count + L.mist.count;
    out.water = L.ripples.alive; out.scale = L.scale;
    const s = c.scene(), c0 = s.stats.calls;
    c.clock.step(1 / 60);
    out.frame = s.stats.calls - c0; out.programs = s.stats.programs;
    // the eye: closer, under the surface, and at another hour, all through the contract
    out.kinds = L.world.corals.kinds; out.grown = L.world.corals.grown;
    await g.act('look', 2, 1, 6);
    for (let i = 0; i < 90; i++) L.step(1 / 60, 0.46);
    out.near = { view: g.read('view'), dist: L.cam.dist, clear: L.U.uClear.value };
    await g.act('dive', true); await g.act('setTime', 'night'); await g.act('setTime', 'noon'); out.bad = g.read('view').time;
    for (let i = 0; i < 480; i++) L.step(1 / 60, 0.46);
    for (let i = 0; i < 6; i++) c.clock.step(1 / 60);
    out.dive = { view: g.read('view'), eyeY: L.U.uEye.value[1], under: L.U.uEye.value[3], night: L.U.uNight.value, fov: c.scene().camera.fov, snow: L.snow.count, px: s0(c.scene().screenshot().length) };
    await g.act('dive', false); await g.act('setTime', 'day'); await g.act('look', 0, 0, 1);
    for (let i = 0; i < 300; i++) L.step(1 / 60, 0.46);
    out.back = { eyeY: L.U.uEye.value[1], under: L.U.uEye.value[3], zoom: g.read('view').zoom };
    // let the page run again: the component copies the report into its state ten times a second
    c.clock.resume();
    for (let i = 0; i < 100 && g.read('visitors').length < 7; i++) await new Promise((res) => setTimeout(res, 100));
    out.visitors = g.read('visitors'); out.lagoon = g.read('lagoon'); out.came = document.querySelector('[data-testid=came]').textContent;
    out.lit = document.querySelectorAll('.lag-guest.met').length;
    try { g.read('toasts'); out.forbidden = false; } catch { out.forbidden = true; }
    try { await g.act('toggleAgent'); out.blocked = !document.querySelector('.lag-agent'); } catch { out.blocked = true; }
    out.three = !!globalThis.__THREE__; out.png = s.screenshot().length;
    return out;
  });
  eq(r.status0, 'title'); eq(r.early, 0, 'actions wait until you wade in'); eq(r.status1, 'awake');
  eq(r.seen.join(), VISITORS.join(), 'the agent brought all seven in ' + r.t + ' s');
  assert(r.acts > 40, 'through the contract: ' + r.acts + ' actions');
  assert(r.orcas === 3 && r.shadows > 60 && r.spray > 0, 'the pod is drawn, with shadows on the sand and spray in the air: ' + JSON.stringify([r.orcas, r.shadows, r.spray]));
  assert(r.water === true, 'the ripples run on a float texture');
  assert(r.kinds === 13 && r.grown > 0.55, 'thirteen kinds of coral stand on the reef, and fed, they have grown: ' + r.kinds + ', ' + r.grown);
  assert(r.near.view.zoom === 6 && r.near.dist < 20 && r.near.clear < 0.6, 'look() brings the eye close and the water clears: ' + JSON.stringify(r.near));
  assert(r.dive.view.diving && r.dive.eyeY < -0.3 && r.dive.under === 1 && r.dive.fov > 55 && r.dive.snow > 0, 'dive() takes it under the surface: ' + JSON.stringify(r.dive));
  assert(r.dive.view.time === 'night' && r.dive.night > 0.9 && r.bad === 'night' && r.dive.px > 20000, 'setTime() brings the night (and refuses an hour that is not one), and the dive is drawn');
  assert(r.back.eyeY > 20 && r.back.under === 0 && r.back.zoom === 1, 'and back up into the air: ' + JSON.stringify(r.back));
  eq(r.visitors.length, 7, 'the page state follows the lagoon'); eq(r.came.trim(), '7'); eq(r.lit, 7, 'every visitor in the dock is lit');
  assert(typeof r.lagoon.corals === 'number' && r.lagoon.corals > 0.5 && r.lagoon.growth > 0.6 && r.lagoon.fish > 100 && Array.isArray(r.lagoon.sharks), 'the lagoon is readable: ' + JSON.stringify(r.lagoon).slice(0, 200));
  assert(r.forbidden, 'undeclared state stays unreadable');
  assert(r.blocked, 'undeclared actions do nothing');
  assert(r.frame > 10 && r.frame < 70 && r.programs >= 8, 'the scene draws, on Clarity\'s own renderer: ' + r.frame + ' calls a frame, ' + r.programs + ' programs');
  assert(r.png > 20000, 'a picture can be taken: ' + r.png);
  eq(r.three, false, 'three.js is not on the page');
  eq(problems.join('\n'), '', 'no page errors (a shader that fails to compile would show here)');
  await page.close();

  // ?ambient: the lagoon as a living picture behind another page (the site's home page).
  const amb = await openPage(`${demos.url}/demos/Lagoon.html?ambient=1#low`);
  await amb.page.waitForFunction(() => window.clarity?.scene?.(), null, { timeout: 60000 });
  const still = await amb.page.evaluate(() => {
    const c = window.clarity, g = c.game();
    c.clock.pause();
    for (let i = 0; i < 90; i++) c.clock.step(1 / 60);
    const now = c.sim.report();
    return { status: g.read('status'), title: !!document.querySelector('.lag-overlay'), hud: getComputedStyle(document.querySelector('.lag-hud')).display, bar: getComputedStyle(document.querySelector('.lag-bar')).display, fed: now.pinches < 6 || now.plankton > 0, canvas: !!document.querySelector('.lag-scene canvas') };
  });
  assert(still.status === 'awake' && !still.title, '?ambient starts awake, with no title: ' + JSON.stringify(still));
  assert(still.hud === 'none' && still.bar === 'none' && still.canvas, '?ambient shows the picture and nothing else: ' + JSON.stringify(still));
  assert(still.fed, '?ambient: an agent tends it through the contract');
  eq(amb.problems.join('\n'), '', 'no page errors in ?ambient');
  await amb.page.close();
});

test('Zoa Garden: eight mats fed to full bloom, a touch that shuts a colony and blue light that makes them glow, in Node and in the page, through the contract alone', async () => {
  // the rules, in Node: the same file the page runs
  const { createSim, advise, MORPHS, ROCKS, TANK, PINCHES, LIGHTS } = await load(path.join(ROOT, 'website/demos-src/src/zoa/sim.js'));
  const keep = (seed, policy, seconds) => {
    const sim = createSim({ seed }), log = [];
    let buds = 0, caught = 0, murk = 1;
    for (let i = 0; i < seconds * 60 && !sim.done; i++) {
      if (policy && i % 15 === 0) { const a = advise(sim.report()); if (a) sim[a.act](...a.args); }
      sim.step(1 / 60); murk = Math.min(murk, sim.clarity);
      for (const e of sim.events.splice(0)) { if (e.type === 'bloom') log.push(e.id + '@' + Math.round(sim.t)); else if (e.type === 'bud') buds++; else if (e.type === 'catch') caught++; }
    }
    return { sim, log, buds, caught, murk };
  };
  const a = keep(5, true, 320), b = keep(5, true, 320), c = keep(6, true, 320), idle = keep(5, false, 60);
  assert(a.sim.done && a.log.length === MORPHS.length, 'fed over the mat that needs it most, all eight come to full bloom: ' + a.log.join(' '));
  eq(a.log.join(), b.log.join(), 'the same seed is the same evening');
  assert(c.sim.done && a.log.join() !== c.log.join(), 'another seed is another evening, and it ends the same way: ' + c.log.join(' '));
  assert(idle.buds > 5 && idle.caught === 0 && idle.log.length === 0, 'light alone feeds them, slowly: ' + idle.buds + ' buds in a minute and no mat full');
  assert(a.caught > 150 && a.murk > 0.75, 'fed with care the water stays clear: ' + a.caught + ' morsels caught, clarity never under ' + a.murk.toFixed(2));
  {
    const sim = createSim({ seed: 5 });
    assert(sim.count > 300 && sim.colonies.length === 8 && sim.colonies.every((k) => k.cap >= 20 && k.grown < k.cap), 'eight mats with room to grow: ' + sim.colonies.map((k) => k.grown + '/' + k.cap).join(' '));
    let apart = Infinity, low = Infinity, out = 0;
    for (let i = 0; i < sim.count; i++) {
      low = Math.min(low, sim.py[i]); if (Math.abs(sim.px[i]) > TANK.w / 2 || Math.abs(sim.pz[i]) > TANK.d / 2) out++;
      for (let j = 0; j < i; j++) if (sim.of[i] !== sim.of[j]) apart = Math.min(apart, Math.hypot(sim.px[i] - sim.px[j], sim.py[i] - sim.py[j], sim.pz[i] - sim.pz[j]) / (sim.sz[i] + sim.sz[j]));
    }
    assert(out === 0 && low > TANK.sand && apart > 0.8, 'every polyp is in the tank, above the sand, and no two mats grow into each other: ' + JSON.stringify([out, low, apart]));
    // a touch: the colony shuts from the touched polyp outwards, its far neighbours do not, and it opens again
    const rasta = sim.colonies[0], far = sim.colonies.find((k) => k.id === 'dragon');
    eq(sim.touch('Rasta'), rasta.first, 'a colony is touched by its name');
    assert(sim.touch('nobody') === -1 && sim.touch(99999) === -1 && sim.touch(rasta.first + rasta.cap - 1) === -1, 'no such colony, no such polyp, and a polyp that has not grown yet');
    for (let i = 0; i < 90; i++) sim.step(1 / 60);
    const wide = (k) => { let s = 0; for (let i = k.first; i < k.first + k.grown; i++) s += sim.open[i]; return s / k.grown; };
    assert(wide(rasta) < 0.2 && wide(far) > 0.95, 'the whole colony is shut after a second and a half, and one on another rock is not: ' + wide(rasta).toFixed(2) + ' ' + wide(far).toFixed(2));
    for (let i = 0; i < 900; i++) sim.step(1 / 60);
    assert(wide(rasta) > 0.9, 'and it opens again: ' + wide(rasta).toFixed(2));
    // food: a hand holds three pinches, and the dark is no time to feed
    for (let i = 0; i < 5; i++) sim.feed(0);
    eq(sim.food.length, PINCHES * 30, 'a hand holds three pinches; the fourth is refused');
    assert(sim.feed(0) === false && sim.feed(NaN) === false && sim.setLight('noon') === false && LIGHTS.length === 3, 'no pinch left, and nonsense is refused');
    const night = createSim({ seed: 5 });
    night.setLight('moon');
    for (let i = 0; i < 900; i++) night.step(1 / 60);
    const before = night.report();
    night.feed(0); night.feed(0.5); night.feed(-0.5);
    let dull = 1, buds = 0;
    for (let i = 0; i < 2400; i++) { night.step(1 / 60); dull = Math.min(dull, night.clarity); for (const e of night.events.splice(0)) if (e.type === 'bud') buds++; }
    assert(before.open < 0.35 && buds === 0 && dull < 0.95, 'under the moon they close, nothing grows, and food only clouds the water: ' + JSON.stringify([before.open, buds, dull]));
    eq(advise(night.report()).act, 'setLight', 'so the advice in the dark is light');
    assert(ROCKS.length === 4 && sim.colonies.every((k) => k.y > TANK.sand && k.y < TANK.water), 'four rocks, and every mat under water');
  }

  const { page, problems } = await openPage(`${demos.url}/demos/ZoaGarden.html#low`, undefined, 'tr-TR');
  await page.waitForSelector('.zoa-loading.gone', { timeout: 120000 });
  eq(await page.textContent('[data-testid=start]'), 'Lift the lid', 'English, in a Turkish browser');
  const r = await page.evaluate(async () => {
    const c = window.clarity, g = c.game(), T = c.tank, sim = c.sim;
    const out = { status0: g.read('status') };
    await g.act('feed'); out.early = sim.food.length;                       // nothing happens before the lid is lifted
    await g.act('start');
    out.status1 = g.read('status');
    // what the picture is made of, on average and at its brightest: a small copy of the frame, read back
    const look = async () => {
      const img = new Image(); img.src = c.scene().screenshot(); await img.decode();
      const cv = document.createElement('canvas'); cv.width = 96; cv.height = 60;
      const x = cv.getContext('2d'); x.drawImage(img, 0, 0, 96, 60);
      const d = x.getImageData(0, 0, 96, 60).data, sum = [0, 0, 0];
      let warm = 0;
      for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; if (d[i] > 150 && d[i] > d[i + 2] * 1.3) warm++; }
      return { r: sum[0] / (d.length / 4), g: sum[1] / (d.length / 4), b: sum[2] / (d.length / 4), warm };
    };
    // hold the page's clock and keep the tank through the contract alone: read the report, feed or change the light
    c.clock.pause();
    T.step(1 / 60, 0.46);
    const young = [T.world.polyps.geometry.instances, sim.report().polyps];       // only the polyps that have grown are drawn
    let acts = 0;
    for (let i = 0; i < 320 * 60 && !sim.done; i++) {
      if (i % 15 === 0) { const a = c.advise(g.read('tank').colonies.length ? sim.report() : null); if (a) { await g.act(a.act, ...a.args); acts++; } }
      T.step(1 / 60, 0.46);
    }
    out.acts = acts; out.t = Math.round(sim.t); out.done = sim.done; out.blooms = sim.report().blooms;
    // draw it for real: every polyp in the tank is one draw call
    for (let i = 0; i < 20; i++) c.clock.step(1 / 60);
    const s = c.scene(), c0 = s.stats.calls;
    c.clock.step(1 / 60);
    out.frame = s.stats.calls - c0; out.programs = s.stats.programs; out.copies = T.world.polyps.geometry.instances; out.count = sim.count; out.scale = T.scale; out.young = young;
    out.lightAfter = sim.light;                                             // when the last mat fills, the light turns blue by itself
    for (let i = 0; i < 240; i++) T.step(1 / 60, 0.46);
    for (let i = 0; i < 4; i++) c.clock.step(1 / 60);
    out.glow = T.U.uGlow.value; out.blue = await look();
    await g.act('setLight', 'day'); await g.act('setLight', 'noon'); out.bad = sim.light;
    for (let i = 0; i < 300; i++) T.step(1 / 60, 0.46);
    for (let i = 0; i < 4; i++) c.clock.step(1 / 60);
    out.day = await look(); out.glowDay = T.U.uGlow.value;
    // the eye: close to one colony, and what is under the middle of the screen is one of its polyps
    await g.act('visit', 'Armor of God');
    for (let i = 0; i < 150; i++) T.step(1 / 60, 0.46);
    for (let i = 0; i < 3; i++) c.clock.step(1 / 60);
    const hit = T.pick(0, 0);
    out.near = { view: g.read('view'), dist: T.cam.dist, hit: hit >= 0 ? sim.colonies[sim.of[hit]].id : '' };
    // a finger on it (what a tap does), then a touch by name through the contract
    const wide = (id) => { const k = sim.colonies.find((m) => m.id === id); let n = 0; for (let i = k.first; i < k.first + k.grown; i++) n += sim.open[i]; return n / k.grown; };
    if (hit >= 0) sim.touch(hit);
    await g.act('touch', 'Rasta');
    for (let i = 0; i < 110; i++) T.step(1 / 60, 0.46);
    out.shut = { armor: wide('armor'), rasta: wide('rasta'), dragon: wide('dragon') };
    await g.act('visit');
    for (let i = 0; i < 120; i++) T.step(1 / 60, 0.46);
    out.back = g.read('view');
    // let the page run again: the component copies the report into its state ten times a second
    c.clock.resume();
    for (let i = 0; i < 100 && g.read('tank').blooms < 8; i++) await new Promise((res) => setTimeout(res, 100));
    out.tank = g.read('tank'); out.shown = document.querySelector('[data-testid=blooms]').textContent; out.full = document.querySelectorAll('.zoa-mat.full').length;
    try { g.read('toasts'); out.forbidden = false; } catch { out.forbidden = true; }
    try { await g.act('toggleAgent'); out.blocked = !document.querySelector('.zoa-agent'); } catch { out.blocked = true; }
    out.three = !!globalThis.__THREE__; out.png = s.screenshot().length;
    return out;
  });
  eq(r.status0, 'title'); eq(r.early, 0, 'actions wait until the lid is lifted'); eq(r.status1, 'awake');
  assert(r.done && r.blooms === 8, 'the agent brought all eight to full bloom in ' + r.t + ' s');
  // ten or eleven, by how many frames the page drew before its clock was held (a software renderer draws fewer)
  assert(r.acts >= 8, 'through the contract: ' + r.acts + ' actions');
  assert(r.copies === r.count && r.count > 300 && r.frame > 10 && r.frame < 60, 'every polyp is one draw call among a few dozen: ' + JSON.stringify([r.copies, r.count, r.frame, r.programs]));
  assert(r.young[0] === r.young[1] && r.young[0] < r.count * 0.5, 'and a young tank draws only the polyps it has: ' + JSON.stringify(r.young));
  eq(r.lightAfter, 'actinic', 'when the last mat fills, the light turns blue by itself');
  assert(r.glow > 0.9 && r.blue.b > r.blue.r * 1.5 && r.blue.warm > 8, 'under blue light the picture is blue and the pigments are not: ' + JSON.stringify(r.blue));
  assert(r.bad === 'day' && r.glowDay < 0.05 && r.day.r > r.blue.r && Math.abs(r.day.r - r.day.b) < r.day.r * 0.6, 'daylight is white light, and "noon" is not a light: ' + JSON.stringify([r.bad, r.glowDay, r.day]));
  assert(r.near.view.colony === 'armor' && r.near.view.zoom > 3 && r.near.dist < 3.2 && r.near.hit === 'armor', 'a visit comes close, and the middle of the screen is one of its polyps: ' + JSON.stringify(r.near));
  assert(r.shut.armor < 0.25 && r.shut.rasta < 0.25 && r.shut.dragon > 0.9, 'a finger shuts the colony it lands on, a touch by name shuts that one, and the rest stay open: ' + JSON.stringify(r.shut));
  assert(r.back.colony === '' && r.back.zoom === 1, 'and back to the whole tank: ' + JSON.stringify(r.back));
  assert(r.tank.blooms === 8 && r.shown === '8' && r.full === 8, 'the page shows what the contract reads: ' + JSON.stringify([r.tank.blooms, r.shown, r.full]));
  assert(r.forbidden && r.blocked, 'what is not declared cannot be read or called');
  assert(!r.three && r.png > 5000, 'drawn by Clarity\'s own renderer, with no three.js');
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('Skill pack: every recipe compiles and puts light on the screen on a real GPU context; the pack has no three.js', async () => {
  const dir = await buildPage('skills-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/skills-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 300 });
    await page.waitForFunction(() => window.__bench, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__bench);
    eq(r.failed.join('\n'), '', 'every recipe draws');
    assert(r.done.length >= 17, 'all of them were tried: ' + r.done.length);
    assert(r.programs >= 20, 'each look is a shader of its own: ' + r.programs + ' programs');
    assert(r.water.alive && r.water.moved > 8, 'a drop spreads over the water: ' + JSON.stringify(r.water));
    assert(r.lit.boltFlash > 0.2, 'lightning flashes: ' + r.lit.boltFlash);
    eq(r.three, false, 'three.js is not on the page');
    eq(r.backend, gpu ? 'webgpu' : 'webgl2', 'drawn with the renderer that was asked for');
    eq(problems.join('\n'), '', 'no page errors');
    assert(!/from\s*["']three/.test(fs.readFileSync(path.join(dir, 'main.js'), 'utf8')), 'and not in the bundle');
    await page.close();
  } finally { await server.close(); }
});

test('Compute: one GLSL step for every element, kept on the GPU: springs on their own, heat that reads its neighbours, bodies that read every other, drawn as squares and as points; the numbers are the ones JavaScript gets', async () => {
  const dir = await buildPage('compute-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/compute-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__compute, null, { timeout: 120000 });
    const r = await page.evaluate(() => window.__compute);
    eq(r.failed, undefined, 'the bench ran');
    eq(r.backend, gpu ? 'webgpu' : 'webgl2', 'on the renderer that was asked for');
    // each on its own: 300 weights on springs, 120 steps
    eq(r.springs.n, 1200, 'four numbers a weight come back');
    assert(r.springs.error < 1e-3 && r.springs.moved > 0.1, 'the springs are where the same arithmetic puts them: ' + JSON.stringify(r.springs));
    // reading neighbours: 1500 cells in a ring (more than one row when they are looked up), 40 steps
    eq(r.ring.n, 1500);
    assert(r.ring.error < 1e-3, 'heat spreads as the same arithmetic says: ' + JSON.stringify(r.ring));
    assert(Math.abs(r.ring.sum - 3000) < 1 && r.ring.spread > 0.01 && r.ring.last > 0.01, 'none of it is lost, and it goes round the end of the ring: ' + JSON.stringify(r.ring));
    eq([r.written.first, r.written.middle, r.written.last].join(), '7,7,7', 'numbers written from JavaScript are what the next steps work on');
    // reading every other: 64 bodies, 30 steps
    assert(r.bodies.error < 2e-3 && r.bodies.moved > 0.001, 'the bodies are where the same arithmetic puts them: ' + JSON.stringify(r.bodies));
    assert(Math.abs(r.bodies.mass - 0.75) < 1e-6, 'a value the step leaves alone stays: ' + r.bodies.mass);
    // drawn from the same buffers
    assert(r.squares.before > 300 && r.squares.after > 300 && r.squares.before !== r.squares.after, 'a square for every body, and they have moved: ' + JSON.stringify(r.squares));
    assert(r.points.lit > 64 * 30 && r.points.lit < 64 * 75, 'a round point nine pixels across for every body: ' + r.points.lit);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Fluid: water stepped on the GPU (fluid) is where the same arithmetic in JavaScript (fluidCPU) puts it: a drop spreads as a ring and comes back from the edge of the pool; a wall with a gap lets the wave through the gap and holds no water itself', async () => {
  const dir = await buildPage('fluid-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/fluid-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 200, height: 200 });
    await page.waitForFunction(() => window.__fluid, null, { timeout: 120000 });
    const r = await page.evaluate(() => window.__fluid);
    eq(r.failed, undefined, 'the bench ran');
    eq(r.backend, gpu ? 'webgpu' : 'webgl2', 'on the renderer that was asked for');
    // within a hundredth of the highest wave, after one step and after three hundred (measured: a third of that. Before the step rounded its own
    // numbers, a GPU that cuts them towards zero was a fifteenth off after 180 steps and a tenth after 300)
    for (const k of ['first', 'ring', 'later', 'wall']) assert(r[k].peak > 1e-3 && r[k].ratio < 0.01, `the water is where JavaScript puts it (${k}): ` + JSON.stringify(r[k]));
    assert(r.inWall < 1e-4, 'nothing stands in the wall: ' + r.inWall);
    assert(r.beyond > 1e-3, 'the wave went through the gap: ' + r.beyond);
    console.log(`    \x1b[90mFluid: the GPU within ${(100 * Math.max(r.first.ratio, r.ring.ratio, r.later.ratio, r.wall.ratio)).toFixed(2)}% of the peak height of the same water in JavaScript\x1b[0m`);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Assets: a real Vite build packs a model and a picture and names what is in the model; the page fetches the kind its GPU reads, and draws what the plain files draw', async () => {
  const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');
  if (!fs.existsSync(VITE)) throw new Skip('Vite is not installed here (cd website && npm install)');
  const vite = await load(VITE), assets = (await load(path.join(ROOT, 'packages/clarity-gl/assets/index.js'))).default;
  const { knot, picture } = await load(path.join(ROOT, 'tests/runtime/assets.js')), { encodePNG } = await load(path.join(ROOT, 'packages/clarity-gl/assets/index.js'));
  const app = fs.mkdtempSync(path.join(work, 'assets-app-')), model = knot();
  fs.writeFileSync(path.join(app, 'knot.glb'), model.glb);
  fs.writeFileSync(path.join(app, 'flag.glb'), (await load(path.join(ROOT, 'tests/runtime/glb-fixture.js'))).makeGLB({ png: encodePNG(picture(64, 64, false)) }).glb);
  fs.writeFileSync(path.join(app, 'wall.png'), encodePNG(picture(128, 128, false)));
  fs.writeFileSync(path.join(app, 'leaf.png'), encodePNG(picture(64, 64, true)));
  fs.writeFileSync(path.join(app, 'index.html'), '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style><body><script type="module" src="./main.js"></script>');
  fs.copyFileSync(path.join(ROOT, 'tests/e2e/assets-bench.js'), path.join(app, 'main.js'));
  const mode = process.env.NODE_ENV;                   // a build sets it to "production" for the whole process: put it back for the tests that follow
  try { await vite.build({
    root: app, configFile: false, logLevel: 'silent', plugins: [assets({ cache: path.join(app, '.cache') })],
    resolve: { alias: [{ find: '@clarity-js/gl/webgpu', replacement: path.join(ROOT, 'packages/clarity-gl/src/webgpu.js') }, { find: '@clarity-js/gl', replacement: path.join(ROOT, 'packages/clarity-gl/src/index.js') }, { find: /^@ozsarman\/clarityjs\/(.*)$/, replacement: path.join(ROOT, 'src') + '/$1.js' }] },
    build: { outDir: 'dist', target: 'es2022', minify: false, assetsInlineLimit: 0 },
  }); } finally { if (mode === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = mode; }
  // what the build left: the packed model, the picture three ways, and the names beside the model
  const out = fs.readdirSync(path.join(app, 'dist/assets')), size = (re) => { const f = out.find((n) => re.test(n)); return f ? fs.statSync(path.join(app, 'dist/assets', f)).size : 0; };
  assert(size(/^knot-\w+\.clm$/) > 0 && size(/^knot-\w+\.clm$/) < model.glb.length * 0.2, 'the packed model is a fifth of the file or less: ' + size(/^knot-\w+\.clm$/) + ' of ' + model.glb.length);
  assert(size(/^wall\.bc-\w+\.ctex$/) > 0 && size(/^wall\.etc-\w+\.ctex$/) > 0 && size(/^wall-\w+\.png$/) > 0, 'the picture, packed both ways, and plain: ' + out.join(' '));
  const types = fs.readFileSync(path.join(app, 'knot.d.glb.ts'), 'utf8');
  assert(types.includes('readonly nodes: { readonly Knot: "Knot" };') && types.includes('readonly materials: { readonly Rubber: "Rubber" };'), 'the names in the model, for TypeScript: ' + types);
  const server = await staticServer(path.join(app, 'dist'));
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__assets, null, { timeout: 120000 });
    const r = await page.evaluate(() => window.__assets);
    eq(r.failed, undefined, 'the page ran');
    eq(r.backend, gpu ? 'webgpu' : 'webgl2', 'on the renderer that was asked for');
    eq(r.model.packed, true); assert(/\/assets\/knot-\w+\.clm$/.test(r.model.url), 'the page is told where the packed model is: ' + r.model.url);
    eq(r.model.names, 'Knot|Tube|Rubber', 'and what is in it, by name');
    assert(r.model.lit > 2000 && r.model.difference < 1.5, 'the packed model draws what the plain file draws: ' + JSON.stringify(r.model));
    assert(r.support.bc || r.support.etc, 'this GPU reads at least one kind of packed picture: ' + JSON.stringify(r.support));
    // the picture inside a model: taken out by the build, packed, and of its three files the page fetched the one its GPU reads
    eq(r.flag.pictures, '64,64,true', 'the model\'s module says where its picture went, and that it is colours');
    eq(r.flag.format + ' ' + r.flag.plain, (r.support.bc ? 'bc1' : 'etc2') + ' srgb8', 'the packed model\'s material has the packed picture; the plain file\'s has the picture itself');
    assert(r.flag.levels > 1 && new RegExp('^flag\\.clm,flag\\.glb,flag\\.[\\w-]+\\.' + (r.support.bc ? 'bc' : 'etc') + '\\.ctex$').test(r.flag.fetched), 'one kind of the picture was fetched, with its smaller copies, and not the picture itself: ' + r.flag.fetched);
    assert(r.flag.lit > 1500 && r.flag.psnr > 30, 'and the model is drawn as the plain file draws it: ' + JSON.stringify(r.flag));
    for (const [name, t] of Object.entries(r.textures)) {
      if (t.skipped) continue;
      assert(t.near > (name.startsWith('leaf') ? 27 : 30), `${name}: the packed picture is the plain one, as the GPU reads it, within a few levels of grey: ${JSON.stringify(t)}`);
      assert(t.far > 24, `${name}: and so are its smaller copies, seen from far away: ${JSON.stringify(t)}`);
    }
    eq(Object.entries(r.textures).filter(([, t]) => !t.skipped).map(([n, t]) => n + '=' + t.format).join(' '), [r.support.bc && 'wall.bc=bc1', r.support.etc && 'wall.etc=etc2', r.support.bc && 'leaf.bc=bc3', r.support.etc && 'leaf.etc=etc2a'].filter(Boolean).join(' '), 'each kind this GPU reads was fetched and read');
    eq(r.chosen, r.support.bc ? 'bc1' : 'etc2', 'left to itself, loadTexture() takes the kind the GPU reads');
    console.log('      packed pictures against plain ones, in dB (near, far): ' + Object.entries(r.textures).map(([n, t]) => (t.skipped ? `${n} not read by this GPU` : `${n} ${t.near.toFixed(1)}, ${t.far.toFixed(1)}`)).join('; ') + `; the model: ${r.model.difference.toFixed(2)} levels of 255 apart; the model with a packed picture inside: ${r.flag.psnr.toFixed(1)} dB`);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Islands: a page of text opens with pictures and no renderer; a scene is fetched and drawn when its island comes into view, and taken down again when it is asked to be', async () => {
  const dir = await buildPage('island-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/island-bench.js')], splitting: true });
  const main = fs.readFileSync(path.join(dir, 'main.js'), 'utf8'), parts = fs.readdirSync(dir).filter((f) => f.startsWith('part-'));
  assert(!/webgl2|createShader|WGSL/.test(main) && parts.length >= 1, 'the page\'s own code has no renderer in it; the scene is a file of its own: ' + parts.join(' '));
  assert(parts.some((f) => /getContext\(["']webgl2["']/.test(fs.readFileSync(path.join(dir, f), 'utf8'))), 'and the renderer is in that file');
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 500 });
    const fetched = [];
    page.on('request', (r) => { if (/part-/.test(r.url())) fetched.push(r.url().split('/').pop().split('?')[0]); });
    const state = () => page.evaluate(() => Object.fromEntries(['top', 'middle', 'bottom'].map((id) => { const el = document.querySelector('#' + id + ' .clarity-island'), img = el.querySelector('img'), cv = el.querySelector('canvas'); return [id, { at: el.getAttribute('data-island'), still: img.style.opacity !== '0', canvas: !!cv, box: Math.round(el.getBoundingClientRect().height) }]; })));
    const lit = (id) => page.evaluate((id) => { const api = document.querySelector('#' + id + ' .clarity-scene').__glscene, c = document.createElement('canvas'); c.width = api.canvas.width; c.height = api.canvas.height; api.render(); const g = c.getContext('2d'); g.drawImage(api.canvas, 0, 0); return Array.from(g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data.slice(0, 3)); }, id);
    await page.waitForFunction(() => document.querySelector('#top .clarity-island')?.getAttribute('data-island') === 'live', null, { timeout: 60000 });
    let s = await state();
    eq(JSON.stringify(s.top), '{"at":"live","still":false,"canvas":true,"box":180}', 'the island on the screen has its scene, and its picture has gone');
    eq(JSON.stringify([s.middle, s.bottom]), '[{"at":"still","still":true,"canvas":false,"box":180},{"at":"still","still":true,"canvas":false,"box":180}]', 'the ones further down are pictures, in boxes of the scenes\' shape');
    const top = await lit('top');
    assert(top[0] > 150 && top[0] > top[2] * 2, 'the scene is drawn: an orange ball in the middle: ' + top);
    eq(await page.evaluate(() => document.querySelector('#middle img').getAttribute('alt')), 'A green ball', 'a picture says what it shows');
    // down to the second
    await page.evaluate(() => document.getElementById('middle').scrollIntoView());
    await page.waitForFunction(() => document.querySelector('#middle .clarity-island').getAttribute('data-island') === 'live', null, { timeout: 60000 });
    const middle = await lit('middle');
    assert(middle[1] > 120 && middle[1] > middle[0] * 2, 'the second scene is drawn when it comes into view: a green ball: ' + middle);
    s = await state();
    eq([s.top.at, s.middle.at, s.bottom.at].join(), 'live,live,still', 'the first stays as it is (it was not asked to go), the third is still a picture');
    // down to the third, which goes away when it leaves the screen
    await page.evaluate(() => document.getElementById('bottom').scrollIntoView());
    await page.waitForFunction(() => document.querySelector('#bottom .clarity-island').getAttribute('data-island') === 'live', null, { timeout: 60000 });
    const bottom = await lit('bottom');
    assert(bottom[2] > 150 && bottom[2] > bottom[0] * 2, 'a blue ball: ' + bottom);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => document.querySelector('#bottom .clarity-island').getAttribute('data-island') === 'still', null, { timeout: 30000 });
    s = await state();
    eq(JSON.stringify(s.bottom), '{"at":"still","still":true,"canvas":false,"box":180}', 'off the screen its scene is taken down and its picture is back; the box has not moved');
    eq((await page.evaluate(() => window.__islands.live)).join(), 'top,middle,bottom');
    eq([...new Set(fetched)].length, fetched.length, 'the scene\'s code was fetched once: ' + fetched.join(' '));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Skill pack: the template game builds as it is and draws on a phone-sized screen; an agent wins gems through the contract alone', async () => {
  const src = path.join(ROOT, 'skills/clarity-gl-game/template');
  const dir = await buildPage('skills-template', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { Game } from './Game.clarity';\nmount(Game, document.getElementById('app'));`, resolveDir: src, sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 390, height: 844 });
    await page.waitForFunction(() => window.clarity?.scene?.(), null, { timeout: 120000 });
    eq((await page.textContent('[data-testid=start]')).trim(), 'Play');
    const play = () => page.evaluate(async () => {
      const c = window.clarity, g = c.game();
      c.clock.pause();
      await g.act('start');
      const out = { status: g.read('status'), log: [] };
      // an agent: read where the gems are, steer to the nearest; the page's own clock is stepped by hand
      for (let i = 0; i < 60 * 7; i++) {
        if (i % 6 === 0) { c.clock.advance(0.1, 0.1); }      // let the page copy the game into its state
        const v = g.read('view'), p = v.player, gem = [...v.gems].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        if (gem) await g.act('move', gem.x - p.x, gem.z - p.z);
        c.clock.step(1 / 60);
        if (i % 120 === 119) out.log.push(g.read('view').score);
      }
      out.view = g.read('view'); out.hud = document.querySelector('[data-testid=score]').textContent.trim();
      const s = c.scene();
      out.calls = s.stats.calls; out.frames = s.stats.frames; out.programs = s.stats.programs; out.png = s.screenshot().length;
      try { g.read('sync'); out.hidden = false; } catch { out.hidden = true; }
      return out;
    });
    const a = await play();
    eq(a.status, 'playing');
    assert(a.view.score >= 3, 'the agent collected gems: ' + a.view.score + ' (' + a.log + ')');
    eq(a.hud, String(a.view.score), 'the HUD shows the score');
    assert(a.calls / a.frames >= 5 && a.programs >= 4, 'the scene draws: ' + (a.calls / a.frames).toFixed(1) + ' calls a frame, ' + a.programs + ' programs');
    assert(a.png > 5000, 'a picture can be taken');
    assert(a.hidden, 'state that is not declared readable stays unreadable');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Solid: a solid said in a few lines is checked and written as a .glb in Node, and drawn in the browser twice, by <Model> from the file and by <SDF> from the text, in the same colours', async () => {
  const text = 'plate = box 4 0.4 2 | round 0.05 | color #8a8f98\nholes = cylinder 0.25 1 | at 1.5 0 0.6 | mirror xz\nknob = sphere 0.3 | on plate top -0.05 | color #e24a4a\nexpect holes 4\nplate - holes + knob\n';
  const dir = await buildPage('solid-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { SolidBench } from './SolidBench.clarity';\nmount(SolidBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), loader: 'js' } });
  fs.writeFileSync(path.join(dir, 'solid.txt'), text);
  // made in Node as a tool makes it (with the repository's packages under their published names, as the package tests have them)
  fs.writeFileSync(path.join(dir, 'make.mjs'), `import fs from 'node:fs';\nimport { buildSolid } from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'packages/clarity-gl/src/solid.js')).href)};\nimport { solidGLB } from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'packages/clarity-gl/assets/solid.js')).href)};\nconst built = buildSolid(fs.readFileSync(process.argv[2], 'utf8'));\nif (built.ok) fs.writeFileSync(process.argv[3], solidGLB(built.mesh, { name: 'flange' }));\nconsole.log(JSON.stringify({ ok: built.ok, problems: built.problems, report: built.report }));\n`);
  const made = spawnSync(process.execPath, ['--import', pathToFileURL(path.join(ROOT, 'tests/packages/register.mjs')).href, path.join(dir, 'make.mjs'), path.join(dir, 'solid.txt'), path.join(dir, 'solid.glb')], { encoding: 'utf8' });
  const built = JSON.parse(made.stdout || '{}');
  assert(built.ok && built.report.holes === 4, 'the solid is right before it is written: ' + (made.stderr || JSON.stringify(built.problems)));
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 520, height: 360 });
    await page.waitForFunction(() => window.__solid?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(400);
    const r = await page.evaluate(async () => {
      const at = await window.__solid.look(), both = (p) => [at([p[0] - 2.4, p[1], p[2]]), at([p[0] + 2.4, p[1], p[2]])];
      return { knob: both([0, 0.62, 0.1]), plate: both([0.8, 0.2, 0.5]), hole: both([1.5, 0.2, 0.6]), empty: at([0, 2.6, 0]) };
    });
    const red = (c) => c[0] > 110 && c[0] > c[1] * 1.8 && c[0] > c[2] * 1.8, grey = (c) => Math.max(...c) - Math.min(...c) < 40 && c[0] > 60;
    const background = (c) => Math.max(...c.map((v) => Math.abs(v - 32))) < 12;
    for (const [i, name] of ['<Model> from the .glb', '<SDF> from the text'].entries()) {
      assert(red(r.knob[i]), `${name}: the knob is red: ${r.knob[i]}`);
      assert(grey(r.plate[i]), `${name}: the plate is grey: ${r.plate[i]}`);
      assert(!red(r.hole[i]) && !grey(r.hole[i]) || background(r.hole[i]) || r.hole[i][0] < r.plate[i][0], `${name}: through a hole the plate is not seen as on its top: ${r.hole[i]} against ${r.plate[i]}`);
    }
    assert(background(r.empty), 'above them the scene is empty: ' + r.empty);
    assert(built.report.triangles > 1000 && built.report.triangles < 6000, 'the file holds the thinned triangles: ' + built.report.triangles);
    eq(problems.join(' | '), '', 'no errors in the page');
  } finally { await server.close(); }
});

test('glTF: a hand-written .glb is drawn by <Model> on a real GPU context: bones, its picture, a skinned shadow, clips that fade', async () => {
  const dir = await buildPage('gltf-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { GltfBench } from './GltfBench.clarity';\nmount(GltfBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 400 });
    await page.waitForFunction(() => window.__gltf?.loaded && window.__gltf.ready, null, { timeout: 180000 });
    const r = await page.evaluate(async () => {
      const b = window.__gltf, sat = (c) => Math.max(...c.map((v) => Math.abs(v - 32))), lum = (c) => (c[0] + c[1] + c[2]) / 3, out = {};      // sat: how far a pixel is from the empty background (#202020)
      b.clock.pause();
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      out.names = b.model.names; out.meshes = b.model.meshes.length; out.map = !!b.model.find('Bar').material.uniforms.tMap.value;
      // standing still: the ribbon is upright, its left half black (the picture), its right half in its colours
      let at = await b.look();
      out.rest = { top: at([0.12, 1.7, 0]), left: at([-0.12, 0.5, 0]), right: at([0.12, 0.5, 0]), swung: at([-0.7, 1.12, 0]), flag: at([2.6, 1.5, -1]) };
      out.shade = { in: at([-0.25, 0, -0.42]), out: at([1.6, 0, -0.42]) };
      // bent a quarter turn: the top half has swung over to the left
      b.play('Bend'); await wait(30); b.animator.seek(1); at = await b.look();
      out.bent = { top: at([0.12, 1.7, 0]), swung: at([-0.7, 1.12, 0]), foot: at([0.12, 0.5, 0]), current: b.animator.current };
      // fade into the hop: stepped forward by the page's own clock, the ribbon ends a unit higher
      b.play('Hop'); await wait(30);
      for (let i = 0; i < 45; i++) b.clock.step(1 / 60);                     // 0.75 s: past the fade, in the raised part of the hop
      at = await b.look();
      out.hop = { raised: at([0.12, 2.6, 0]), foot: at([0.12, 0.3, 0]), current: b.animator.current, fading: b.animator.fading, y: b.model.find('Root').position[1] };
      const s = b.api.stats;
      out.programs = s.programs; out.three = !!globalThis.__THREE__;
      // the browser takes the context away and gives it back: programs, geometry, the picture, the bones and the shadow map are all made again
      const pts = { raised: [0.12, 2.6, 0], foot: [0.12, 0.3, 0], left: [-0.12, 1.5, 0], right: [0.12, 1.5, 0], ground: [1.6, 0, -0.42], far: [2.6, 1.5, -1] };
      at = await b.look(); out.pre = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, at(v)]));
      const cv = document.querySelector('canvas'), r = b.api.renderer;
      if (r.backend === 'webgpu') {                    // WebGPU: the device is taken away, and another is asked for
        const back = new Promise((res) => { const stop = r.onRestore(() => { stop(); res(); }); });
        r._lose(); out.lost = r.lost;
        await back; await wait(60);
      } else {
        const lose = cv.getContext('webgl2').getExtension('WEBGL_lose_context');
        const gone = new Promise((res) => cv.addEventListener('webglcontextlost', res, { once: true }));
        lose.loseContext(); await gone; await wait(60);
        out.lost = r.lost;
        const back = new Promise((res) => cv.addEventListener('webglcontextrestored', res, { once: true }));
        lose.restoreContext(); await back; await wait(60);
      }
      at = await b.look();
      out.post = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, at(v)]));
      out.back = { restored: s.restored, programs: s.programs, same: Object.keys(pts).every((k) => out.pre[k].every((v, i) => Math.abs(v - out.post[k][i]) <= 6)), lit: sat(out.post.raised), picture: lum(out.post.right) - lum(out.post.left) };
      out.sat = { restTop: sat(out.rest.top), restRight: sat(out.rest.right), restSwung: sat(out.rest.swung), bentTop: sat(out.bent.top), bentSwung: sat(out.bent.swung), bentFoot: sat(out.bent.foot), hopRaised: sat(out.hop.raised), hopFoot: Math.max(...out.hop.foot) - Math.min(...out.hop.foot), flag: sat(out.rest.flag) };
      out.lum = { left: lum(out.rest.left), right: lum(out.rest.right), shadeIn: lum(out.shade.in), shadeOut: lum(out.shade.out) };
      return out;
    });
    eq(r.names.join(), 'Bend,Hop,Sway'); eq(r.meshes, 2); eq(r.map, true, 'the picture in the file became a texture');
    assert(r.sat.restTop > 40 && r.sat.restRight > 40 && r.sat.restSwung < 12, 'at rest the ribbon stands upright: ' + JSON.stringify(r.rest));
    assert(r.lum.left < 70 && r.lum.right > r.lum.left + 50, 'its picture lies on it: the left half black, the right half lit: ' + JSON.stringify(r.lum));
    assert(r.sat.flag > 40, 'the flag (a strip, a node given as a matrix, a cut-out metal) is drawn where the file puts it: ' + r.rest.flag);
    assert(r.lum.shadeIn < r.lum.shadeOut * 0.85, 'a skinned mesh throws the sun\'s shadow: ' + r.lum.shadeIn + ' against ' + r.lum.shadeOut);
    eq(r.bent.current, 'Bend');
    assert(r.sat.bentTop < 12 && r.sat.bentSwung > 40 && r.sat.bentFoot > 40, 'bent, its top half has swung to the left on its bone: ' + JSON.stringify(r.bent));
    eq(r.hop.current, 'Hop'); eq(r.hop.fading, false); eq(r.hop.y, 1);
    assert(r.sat.hopRaised > 40 && r.sat.hopFoot < 12, 'the next clip took over: the ribbon is a unit higher, and where its foot was there is only the grey ground: ' + JSON.stringify(r.hop));
    eq(r.back.restored, 1, 'the context was lost and given back once');
    assert(r.back.programs >= 2 && r.back.lit > 40 && r.back.picture > 50, 'after the context comes back there is a lit, textured model on the screen: ' + JSON.stringify(r.back));
    assert(r.back.same, 'and the picture is the one from before the loss, point for point: ' + JSON.stringify([r.pre, r.post]));
    eq(r.three, false, 'three.js is not on the page');
    // several clips by weight, in markup: the weights are the ones asked for, and move without a new fade
    const w = await page.evaluate(async () => {
      const b = window.__gltf, wait = (ms) => new Promise((res) => setTimeout(res, ms)), out = {}, steps = (n) => { for (let i = 0; i < n; i++) b.clock.step(1 / 60); };
      const round = (o) => Object.entries(o).map(([k, v]) => k + ' ' + v.toFixed(2)).sort().join(', ');
      b.play({ Bend: 0.5, Sway: 0.5 }); await wait(30); steps(30);
      out.mixed = round(b.animator.weights) + ' ' + b.animator.fading;
      b.play({ Bend: 0.2, Sway: 0.8 }); await wait(30); steps(1);
      out.moved = round(b.animator.weights);
      b.play('Sway'); await wait(30); steps(30);
      out.single = round(b.animator.weights);
      // a state machine chooses the clips of the second model from two numbers of the page's state
      const g = b.gait; steps(2);
      out.start = g.state + ' ' + b.gaitAnimator.current;
      b.setPace(0.5); await wait(30); steps(30);
      out.move = g.state + ' ' + round(b.gaitAnimator.weights);
      b.setPace(1); await wait(30); steps(2);
      out.fast = round(b.gaitAnimator.weights);
      b.setHop(true); await wait(30); steps(1); b.setHop(false); await wait(30); steps(10);
      out.hop = g.state + ' ' + b.gaitAnimator.current;
      steps(150);
      out.landed = g.state;
      b.setPace(0); await wait(30); steps(30);
      out.still = g.state + ' ' + round(b.gaitAnimator.weights);
      return out;
    });
    eq(w.mixed, 'Bend 0.50, Sway 0.50 false', 'animation={ { Bend: 0.5, Sway: 0.5 } }: two clips at once');
    eq(w.moved, 'Bend 0.20, Sway 0.80', 'other weights for the same clips: they move, with no fade');
    eq(w.single, 'Sway 1.00', 'and back to one clip by name');
    eq(w.start, 'idle Sway', 'states: the machine starts where it is told');
    eq(w.move, 'move Bend 0.50, Sway 0.50', 'a number of the page moved: another state, a mix by that number');
    eq(w.fast, 'Bend 1.00', 'the mix follows it');
    eq(w.hop, 'hop Hop', 'another condition: a clip that plays once');
    eq(w.landed, 'move', 'and goes on by itself when it ends');
    eq(w.still, 'idle Sway 1.00', 'standing again');
    eq(problems.join('\n'), '', 'no page errors (a shader that fails to compile would show here)');
    await page.close();
  } finally { server.close(); }
});

test('Hands: meshes hear a real mouse (the nearest hit, rising through groups), an orbit control turns the camera, and one dial sets resolution, shadows and uniforms', async () => {
  const dir = await buildPage('hands-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { HandsBench } from './HandsBench.clarity';\nmount(HandsBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 400 });
    await page.waitForFunction(() => window.__hands?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const at = (p) => page.evaluate((p) => window.__hands.at(p), p);
    const heard = async () => (await page.evaluate(() => window.__hands.heard.splice(0))).join(' ');
    const colour = (p) => page.evaluate(async (p) => (await window.__hands.look())(p), p);
    const cursor = () => page.evaluate(() => window.__hands.api.canvas.style.cursor);
    const LEFT = [-1.6, 0.4, 0.5], RIGHT = [1.6, 0.4, 0.6];

    // over, click and double click on a box; its group hears what rises
    let p = await at(LEFT);
    await page.mouse.move(5, 5); await page.mouse.move(p.x, p.y);
    eq(await heard(), 'pointerover:left pointermove:pair<left', 'coming over the box');
    eq(await cursor(), 'pointer', 'a hand over something that takes a click');
    await page.mouse.click(p.x, p.y);
    eq(await heard(), 'pointermove:pair<left click:left click:pair<left', 'a click reaches the box, then rises to its group');
    await page.mouse.dblclick(p.x, p.y);
    assert((await heard()).endsWith('dblclick:left'), 'a double click is heard');
    // the sphere stops its click from rising; down, up and the right button are heard too
    p = await at(RIGHT);
    await page.mouse.move(p.x, p.y);
    eq(await heard(), 'pointerout:left pointermove:pair<right', 'leaving the box for the sphere');
    await page.mouse.click(p.x, p.y);
    eq(await heard(), 'pointermove:pair<right pointerdown:right pointerup:right click:right', 'stopPropagation keeps the click from the group');
    await page.mouse.click(p.x, p.y, { button: 'right' });
    assert((await heard()).includes('contextmenu:right'), 'the right button is heard');
    // a wall hides what is behind it from the pointer; glass marked pickable={false} does not
    p = await at([0, 2.2, 0.1]); await page.mouse.click(p.x, p.y);
    eq(await heard(), '', 'a wall with no handlers still hides the box behind it');
    p = await at([0, -2.2, 0.4]); await page.mouse.click(p.x, p.y);
    eq(await heard(), 'click:behind-glass', 'the pointer passes through what is not pickable');
    const hit = await page.evaluate(() => { const h = window.__hands, a = h.at([-1.6, 0.4, 0.5]), r = h.api.pick(a.x, a.y); return r && { name: r.node.name, point: r.point.map((v) => Math.round(v * 100) / 100), normal: r.normal.map((v) => Math.round(v)), distance: r.distance }; });
    eq(JSON.stringify([hit.name, hit.point, hit.normal]), '["left",[-1.6,0.4,0.5],[0,0,1]]', 'pick() says which mesh, where on it, and which way the face looks');

    // a uniform set from state, and one that is a computed the renderer reads itself: each change asks for one picture
    const GLOW = [3, 2.4, 0];
    eq((await colour(GLOW)).join(), '0,255,0', 'uHeat 0 from state, uSteps 1 from the dial');
    const before = await page.evaluate(() => window.__hands.api.renders);
    await page.evaluate(() => window.__hands.setHeat(1)); await page.waitForTimeout(120);
    eq(await page.evaluate(() => window.__hands.api.renders) - before, 1, 'a changed uniform draws one new picture, and nothing more');
    eq((await colour(GLOW)).join(), '255,255,0', 'the new value reached the shader');

    // the dial: resolution, shadows and a value of your own follow one signal
    const SHADE = [-1.6, -3, 1.5], OPEN = [-3.2, -3, 1.5], lum = (c) => (c[0] + c[1] + c[2]) / 3;
    const high = { width: await page.evaluate(() => window.__hands.api.canvas.width), shade: lum(await colour(SHADE)), open: lum(await colour(OPEN)) };
    await page.evaluate(() => window.__hands.quality.set('low')); await page.waitForTimeout(120);
    const low = { width: await page.evaluate(() => window.__hands.api.canvas.width), shade: lum(await colour(SHADE)), open: lum(await colour(OPEN)), glow: (await colour(GLOW)).join() };
    eq(high.width, 320); eq(low.width, 192, 'low draws 0.6 of the pixels each way');
    assert(high.shade < high.open * 0.7, 'at high the box throws a shadow: ' + JSON.stringify(high));
    assert(Math.abs(low.shade - low.open) < 8, 'at low there are no shadows: ' + JSON.stringify(low));
    assert(low.glow === '255,128,0' || low.glow === '255,127,0', 'a computed from the dial is a uniform: steps 0.5 (a half is 127 or 128 of 255, as the GPU rounds): ' + low.glow);
    const stepped = await page.evaluate(() => { const q = window.__hands.quality; q.set('high'); let n = 0; while (n < 400 && q.level.peek() === 'high') { q.tick(0.05); n++; } return [n, q.level.peek()]; });
    eq(stepped[1], 'medium', 'twenty pictures a second for a while: it steps down by itself');
    assert(stepped[0] > 30 && stepped[0] < 120, 'and not at the first slow frame: ' + stepped[0]);

    // the orbit control: drag, wheel, keys and the right button; a drag is not a click
    await page.evaluate(() => { window.__hands.quality.set('high'); window.__hands.setTurning(true); }); await page.waitForTimeout(120);
    const cam = () => page.evaluate(() => { const o = window.__hands.orbit; return { az: o.azimuth, po: o.polar, d: o.distance, target: o.target, eye: Array.from(window.__hands.api.camera.position), moving: o.moving }; });
    const start = await cam();
    assert(Math.abs(start.d - Math.hypot(5, 9)) < 1e-3 && Math.abs(start.az) < 1e-6, 'it starts where the camera stands: ' + JSON.stringify(start));
    eq(await page.evaluate(() => window.__hands.api.canvas.style.touchAction), 'none', 'a drag turns the camera instead of scrolling the page');
    await heard();
    p = await at(LEFT);
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 80, p.y, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(120);
    let c = await cam();
    assert(Math.abs(c.az + Math.PI / 2) < 0.02, 'eighty pixels of a 320 pixel canvas is a quarter turn: ' + c.az);
    assert(!(await heard()).includes('click:'), 'the end of a drag is not a click on the box it began on');
    await page.mouse.wheel(0, 300); await page.waitForTimeout(120);
    c = await cam();
    assert(Math.abs(c.d / start.d - Math.exp(0.3)) < 0.01, 'the wheel moves it away: ' + c.d);
    await page.evaluate(() => window.__hands.api.canvas.focus()); await page.keyboard.press('ArrowUp'); await page.keyboard.press('+'); await page.waitForTimeout(120);
    const keyed = await cam();
    assert(keyed.po < c.po - 0.2 && keyed.d < c.d, 'arrow keys and + work for someone without a pointer: ' + JSON.stringify(keyed));
    await page.mouse.move(200, 200); await page.mouse.down({ button: 'right' }); await page.mouse.move(200, 240, { steps: 3 }); await page.mouse.up({ button: 'right' }); await page.waitForTimeout(120);
    assert(Math.hypot(...(await cam()).target) > 0.3, 'the right button slides the point it looks at');
    // eased: asked to go somewhere, it is on its way at once, arrives, and then nothing more is drawn
    await page.evaluate(() => { window.__hands.setDamp(0.3); }); await page.waitForTimeout(60);
    await page.evaluate(() => window.__hands.orbit.set({ azimuth: 0, polar: Math.PI / 2, distance: 9, target: [0, 0, 0] }));
    const mid = await cam(); await page.waitForTimeout(1500);
    const end = await cam();
    assert(mid.moving && Math.hypot(mid.eye[0], mid.eye[1], mid.eye[2] - 9) > 1, 'it does not jump: ' + JSON.stringify(mid.eye));
    assert(!end.moving && Math.hypot(end.eye[0], end.eye[1], end.eye[2] - 9) < 0.01, 'it arrives: ' + JSON.stringify(end.eye));
    const idle = await page.evaluate(() => window.__hands.api.renders); await page.waitForTimeout(300);
    eq(await page.evaluate(() => window.__hands.api.renders), idle, 'at rest it asks for no pictures');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Replay: a run played with real keys on a real clock replays on a fresh page to the same state and the same picture; a golden frame holds', async () => {
  const { compareFrames, matchGolden } = await load(path.join(ROOT, 'src/golden.js'));
  const dir = await buildPage('replay-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { ReplayBench } from './ReplayBench.clarity';\nmount(ReplayBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  const open = async () => { const o = await openPage(server.url + '/', { width: 400, height: 400 }); await o.page.waitForFunction(() => window.__replay?.ready, null, { timeout: 180000 }); return o; };
  try {
    // played once: uneven frames from a real screen, keys held and tapped by a real keyboard
    const one = await open();
    await one.page.evaluate(() => { const r = window.__replay; r.record(); r.clock.resume(); });
    await one.page.keyboard.down('ArrowRight'); await one.page.waitForTimeout(350);
    await one.page.keyboard.press('Space');
    await one.page.keyboard.down('ArrowDown'); await one.page.waitForTimeout(300);
    await one.page.keyboard.up('ArrowRight'); await one.page.waitForTimeout(200);
    await one.page.keyboard.down('ArrowLeft'); await one.page.keyboard.press('Space'); await one.page.waitForTimeout(500);
    await one.page.keyboard.up('ArrowDown'); await one.page.keyboard.up('ArrowLeft'); await one.page.waitForTimeout(150);
    const first = await one.page.evaluate(() => { const r = window.__replay; r.clock.pause(); const tape = r.stop(); return { tape, state: r.state(), frame: r.frame() }; });
    eq(first.tape.kind, 'page'); eq(first.tape.seed, 11); eq(first.tape.start, 0, 'recorded from before time moved');
    assert(first.tape.end.frames > 20, 'frames were recorded: ' + first.tape.end.frames);
    eq(first.tape.events.filter((e) => e[1] === 'key').length, 10, 'five keys down and up: ' + JSON.stringify(first.tape.events));
    eq(first.state.boosts, 2, 'both taps of Space were played');
    assert(first.state.x !== 0 && first.state.z > 0 && first.state.gems.length > 0, 'the game moved: ' + JSON.stringify(first.state));
    // a fresh page, the tape, all at once
    const two = await open();
    const again = await two.page.evaluate(async (tape) => { const r = window.__replay, n = await r.replay(tape, { speed: 0 }); return { n, state: r.state(), frame: r.frame() }; }, JSON.parse(JSON.stringify(first.tape)));
    eq(again.n, first.tape.end.frames);
    eq(JSON.stringify(again.state), JSON.stringify(first.state), 'the same state, to the last digit, chance included');
    eq(compareFrames(first.frame, again.frame).message, 'the frames match', 'and the same picture, pixel for pixel');
    // and at the speed of the screen, two frames of tape to one of the screen
    const three = await open();
    const live = await three.page.evaluate(async (tape) => { const r = window.__replay, n = await r.replay(tape, { speed: 2 }); return { n, state: r.state(), frame: r.frame(), paused: r.clock.paused }; }, first.tape);
    eq(JSON.stringify(live.state), JSON.stringify(first.state), 'watched as it plays, it ends in the same place');
    eq(compareFrames(first.frame, live.frame).pass, true); eq(live.paused, true, 'the clock is left paused');
    // a golden frame: a tape written by hand (even frames, a few keys) draws the picture kept in tests/golden
    const four = await open();
    const HAND = { v: 1, kind: 'page', seed: 11, start: 0, frames: [1 / 60, 90], events: [[2, 'key', 'ArrowRight', 1], [20, 'key', 'Space', 1], [21, 'key', 'Space', 0], [30, 'key', 'ArrowDown', 1], [50, 'key', 'ArrowRight', 0], [80, 'key', 'ArrowDown', 0]], end: { frames: 90, t: 1.5 } };
    const golden = await four.page.evaluate(async (tape) => { const r = window.__replay; await r.replay(tape, { speed: 0 }); return { state: r.state(), frame: r.frame() }; }, HAND);
    eq(golden.frame.width, 128); eq(golden.state.boosts, 1);
    const g = await matchGolden(path.join(ROOT, 'tests/golden/replay-bench.png'), golden.frame, { threshold: 24, tolerance: 0.01 });
    assert(g.pass, g.message);
    // a picture that is not the one kept is told apart (the same frame with the ball painted over)
    const spoiled = Uint8Array.from(atob(golden.frame.data), (ch) => ch.charCodeAt(0));
    for (let y = 40; y < 90; y++) for (let x = 40; x < 90; x++) { const i = (y * 128 + x) * 4; spoiled[i] = spoiled[i] < 128 ? 255 : 0; }
    const off = compareFrames(golden.frame, { width: 128, height: 128, data: spoiled }, { threshold: 24, tolerance: 0.01 });
    assert(!off.pass && off.different > 500, 'a changed picture fails: ' + off.message);
    for (const o of [one, two, three, four]) { eq(o.problems.join('\n'), '', 'no page errors'); await o.page.close(); }
  } finally { server.close(); }
});

test('Voxels: a world of blocks is drawn lit and shadowed, a real click takes a block away and a right click puts one down, water is seen through', async () => {
  const dir = await buildPage('voxel-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { VoxelBench } from './VoxelBench.clarity';\nmount(VoxelBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 400 });
    await page.waitForFunction(() => window.__vox?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const at = (p) => page.evaluate((p) => window.__vox.at(p), p);
    const colour = (p) => page.evaluate(async (p) => (await window.__vox.look())(p), p);
    const heard = async () => (await page.evaluate(() => window.__vox.heard.splice(0))).join(' | ');
    const stats = () => page.evaluate(() => ({ ...window.__vox.world.stats, pending: window.__vox.world.pending, calls: window.__vox.api.stats.calls }));
    const sum = (c) => c[0] + c[1] + c[2];
    const OPEN = [3.5, 1, 3.5], SHADE = [0.5, 1, -1.5], TOP = [-1.5, 3, -1.5];

    const s0 = await stats();
    eq(s0.blocks, 144 + 8, 'the floor and the tower'); eq(s0.pending, 0, 'meshed before the first picture');
    const grass = await colour(OPEN), dirt = await colour(TOP), shade = await colour(SHADE);
    assert(grass[1] > grass[0] * 1.3 && grass[1] > grass[2] * 1.3, 'the floor is green: ' + grass);
    assert(dirt[0] > dirt[1] && dirt[1] > dirt[2], 'the tower is brown: ' + dirt);
    assert(sum(shade) < sum(grass) * 0.75, 'the tower\'s shadow falls on the floor beside it: ' + shade + ' against ' + grass);

    // a click takes the block under the pointer away
    let p = await at(OPEN);
    await page.mouse.click(p.x, p.y);
    await page.waitForFunction(() => window.__vox.digs === 1 && window.__vox.world.pending === 0);
    eq(await heard(), 'dig 3,0,3 grass', 'the event names the block');
    eq(await page.textContent('#digs'), '1', 'and state followed');
    const s1 = await stats();
    eq(s1.blocks, s0.blocks - 1); assert(s1.meshed === s0.meshed + 1, 'one chunk was meshed again, not the world: ' + (s1.meshed - s0.meshed));
    const hole = await colour(OPEN);
    assert(Math.abs(sum(hole) - sum(grass)) > 30, 'the picture shows the hole: ' + hole + ' was ' + grass);

    // a right click puts a block on the face that was clicked
    const above = await colour([-1.5, 4, -1.5]);
    p = await at(TOP);
    await page.mouse.click(p.x, p.y, { button: 'right' });
    await page.waitForFunction(() => window.__vox.world.get(-2, 3, -2) === 2 && window.__vox.world.pending === 0);
    eq(await heard(), 'build -2,3,-2');
    const built = await colour([-1.5, 4, -1.5]);
    assert(built[0] > built[1] && built[1] > built[2] && Math.abs(sum(built) - sum(above)) > 30, 'a new brown block stands there: ' + built + ' was ' + above);

    // water: seen through, blended over what is behind it
    await page.evaluate(() => window.__vox.world.fill([0, 1, 1], [1, 1, 2], 'water'));
    await page.waitForFunction(() => window.__vox.world.pending === 0);
    await page.waitForTimeout(150);
    const water = await colour([1, 2, 2]);
    assert(water[2] > water[0] && water[1] > water[0] * 0.9, 'water is blue with the green floor showing through: ' + water);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Flat world: sheets, sprites, tiles, a backdrop and the 2D camera are drawn pixel for pixel; clips play, a click finds a sprite and a cell; a sprite stands in 3D behind a lens', async () => {
  const dir = await buildPage('flat-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { FlatBench } from './FlatBench.clarity';\nmount(FlatBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 500, height: 600 });
    await page.waitForFunction(() => window.__flat?.ready === 3, null, { timeout: 180000 });
    await page.waitForTimeout(300);
    const C = { red: [220, 40, 40], white: [255, 255, 255], green: [40, 180, 60], blue: [40, 80, 220], yellow: [240, 220, 40], magenta: [200, 40, 200], cyan: [40, 200, 200], orange: [240, 140, 20], teal: [20, 90, 100], purple: [110, 40, 150], back: [16, 32, 48] };
    const is = (got, want, by = 3) => got.every((v, i) => Math.abs(v - want[i]) <= by);
    const name = (got) => Object.keys(C).find((k) => is(got, C[k])) ?? got.join();
    // the camera stands so that the world's (x, y) is pixel (32 x, −32 y) of the picture
    const px = (x, y) => page.evaluate(async ([x, y]) => (await window.__flat.look()).pixel(x, y), [x, y]);
    const at = async (wx, wy) => name(await px(wx * 32, -wy * 32));
    const row = (x, y, n) => page.evaluate(async ([x, y, n]) => (await window.__flat.look()).row(x, y, n), [x, y, n]);
    const until = async (fn, what) => { for (let i = 0; i < 60; i++) { if (await fn()) return; await page.waitForTimeout(50); } throw new Error('never: ' + what); };

    // tiles: the colours that were painted, where the map says, mirrored when it says
    eq(await at(12, -7), 'back', 'nothing there: the background');
    eq(await at(3.2, -8.5), 'green', 'the floor, in the colour it was painted (no film curve)');
    eq([await at(1.5, -1.5), await at(1.1, -1.1), await at(1.9, -1.1)].join(), 'red,white,red', 'a tile, its white corner at the upper left');
    eq([await at(3.5, -1.5), await at(3.1, -1.1), await at(3.9, -1.1)].join(), 'red,red,white', 'the same tile mirrored: the corner is at the upper right');
    const stripes = await row(160, 48, 32);
    eq(stripes.join(''), '00255255'.repeat(8), 'stripes one pixel wide in the art are exactly two pixels wide on the screen');
    // a tile that moves: blue and yellow in turn
    const seen = new Set();
    await until(async () => { seen.add(await at(7.5, -1.5)); return seen.has('blue') && seen.has('yellow'); }, 'the moving tile showing both its frames (' + [...seen] + ')');

    // sprites: one frame, one clip playing, one mirrored by state, one sent through the film curve
    eq(await at(2.5, -4.5), 'magenta', 'a sprite of one frame, as painted');
    const toned = await px(80, 208);
    assert(!is(toned, C.magenta, 6) && toned[0] > toned[1] && toned[2] > toned[1], 'tone: the same frame through the film curve is another colour (still magenta): ' + toned);
    const blink = new Set();
    await until(async () => { blink.add(await at(4.5, -4.5)); return blink.has('magenta') && blink.has('cyan'); }, 'the playing sprite showing both frames (' + [...blink] + ')');
    await page.evaluate(() => { window.__flat.clip = 'once'; });
    await until(async () => (await at(4.5, -4.5)) === 'yellow', 'a clip that does not loop stopping on its last frame');
    await page.waitForTimeout(250); eq(await at(4.5, -4.5), 'yellow', 'and staying there');
    eq([await at(6.5, -4.5), await at(6.1, -4.1), await at(6.9, -4.1)].join(), 'red,white,red');
    await page.evaluate(() => { window.__flat.mirrored = true; });
    await until(async () => (await at(6.9, -4.1)) === 'white', 'the sprite turning round');
    eq(await at(6.1, -4.1), 'red', 'mirrored about its middle');

    // many sprites in one draw: the lower one is drawn over the higher, a disc lets the background through its corners
    eq([await at(8.6, -4.1), await at(9.3, -4.6), await at(9.9, -5.2)].join(), 'green,blue,blue', 'where two overlap, the one lower on the screen is on top');
    eq([await at(11, -4.5), await at(10.55, -4.05)].join(), 'orange,back', 'a disc: nothing is drawn where the picture is empty');
    const draws = await page.evaluate(() => window.__flat.calls);
    assert(draws <= 12, 'tiles by the chunk and sprites by the batch: ' + draws + ' draw calls for the whole picture');

    // a real click: on the overlap it finds the sprite on top; on the map it says the cell
    let p = await page.evaluate(() => window.__flat.where(9.3, -4.6));
    await page.mouse.click(p.x, p.y);
    p = await page.evaluate(() => window.__flat.where(1.5, -1.5));
    await page.mouse.click(p.x, p.y);
    p = await page.evaluate(() => window.__flat.where(6.5, -8.5));
    await page.mouse.click(p.x, p.y);
    await page.waitForFunction(() => window.__flat.heard.length >= 3);
    eq((await page.evaluate(() => window.__flat.heard.splice(0))).join(' | '), 'click 1 2 | tile 1,1 1 things | tile 6,8 2 ground');

    // the backdrop: bands three units wide, carried half as far as the camera goes
    const band = (wx, cx) => { const u = (wx - cx * 0.5) / 6, f = u - Math.floor(u); return f < 0.5 ? 'teal' : 'purple'; };
    for (const wx of [0.5, 2.5, 4.5, 8.5]) eq(await at(wx, -0.5), band(wx, 6.25), 'the sky at x = ' + wx);
    await page.evaluate(() => { window.__flat.at = [8.25, -4.6875]; });
    await until(async () => (await page.evaluate(() => window.__flat.api.camera.position[0])) > 8.2, 'the camera moving two units right');
    eq(name(await px(96 + 16 - 64, 48)), 'red', 'the world moved 64 pixels left');
    let moved = 0;
    for (const sx of [16, 80, 144, 272]) { const wx = sx / 32 + 2; eq(name(await px(sx, 16)), band(wx, 8.25), 'the sky under pixel ' + sx + ' after the move'); if (band(wx, 8.25) !== band(wx - 2, 6.25)) moved++; }
    assert(moved > 0, 'and it did not move as far as the world did');

    // the camera between two pixels: it stands on a whole one, and the stripes are still two pixels each
    await page.evaluate(() => { window.__flat.at = [6.25 + 0.4, -4.6875 - 0.27]; });
    await until(async () => (await page.evaluate(() => window.__flat.api.camera.position[0])) > 6.6, 'the camera moving');
    const pos = await page.evaluate(() => Array.from(window.__flat.api.camera.position));
    assert(Math.abs(pos[0] * 32 - Math.round(pos[0] * 32)) < 1e-6 && Math.abs(pos[1] * 32 - Math.round(pos[1] * 32)) < 1e-6, 'asked to stand between pixels, it stands on one: ' + pos);
    const shifted = await row(160 - Math.round(0.4 * 32), 48 - Math.round(0.27 * 32) + 0, 32);
    eq(shifted.join(''), '00255255'.repeat(8), 'the stripes kept their width: no pixel is a mix of two');

    // a picture drawn small and shown large (dpr 1/4): a quarter of the pixels, each pixel of the art exactly one of them, shown with hard edges
    const tiny = await page.evaluate(async () => {
      const f = window.__flat, c = f.small.canvas, pic = await f.lookSmall();
      const rows = []; for (let y = 0; y < pic.height; y++) rows.push(pic.row(0, y, pic.width).join(','));
      const striped = rows.filter((r) => /(^|,)0,255,0,255,0,255,0,255,0,255,0,255,0,255,0,255(,|$)/.test(r)).length;
      return { w: c.width, h: c.height, css: c.clientWidth, how: c.style.imageRendering, striped, mixed: rows.join(',').split(',').filter((v) => v !== '0' && v !== '255').length };
    });
    eq([tiny.w, tiny.h, tiny.css, tiny.how].join(), '48,24,192,pixelated', 'a quarter of the size, stretched without smoothing');
    assert(tiny.striped === 16 && tiny.mixed === 0, 'sixteen rows of sixteen stripes, one pixel each, none of them a mix: ' + JSON.stringify(tiny));

    // HD-2D: striped sprites standing in a lit 3D scene behind a lens; the one in focus is sharp, the other is not
    const contrast = async (x0, x1, y, z) => page.evaluate(async ([x0, x1, y, z]) => {
      const f = window.__flat, pic = await f.lookDeep(), cam = f.deep.camera;
      const a = cam.project([x0, y, z]), b = cam.project([x1, y, z]);
      const ax = (a[0] * 0.5 + 0.5) * pic.width, bx = (b[0] * 0.5 + 0.5) * pic.width, py = (0.5 - a[1] * 0.5) * pic.height;
      const r = pic.row(ax + 3, py, Math.max(1, Math.round(bx - ax) - 6));
      return Math.max(...r) - Math.min(...r);
    }, [x0, x1, y, z]);
    const near0 = await contrast(-1.7, -0.1, 0.8, 0), far0 = await contrast(0.3, 5.1, 2.4, -12);
    assert(near0 > 150 && far0 < near0 * 0.6, 'focused near: the near stripes are sharp (' + near0 + '), the far ones run together (' + far0 + ')');
    // a sprite throws a shadow on the ground in front of it (the sun is behind): the whole square of the stripes, and of the disc only the disc
    const ground = (x, z) => page.evaluate(async ([x, z]) => { const c = (await window.__flat.lookDeep()).point([x, 0, z]); return c[0] + c[1] + c[2]; }, [x, z]);
    const open = await ground(-3.0, 0.4), shade = await ground(-0.6, 0.4);
    assert(shade < open * 0.85, 'the ground in front of the striped sprite is in its shadow: ' + shade + ' against ' + open);
    // the disc is 12 of the frame's 16 pixels across: the light passes the corners of its square
    const disc = await ground(1.9, 1.9), corner = await ground(1.4625, 2.25), clear = await ground(0.3, 1.2);
    assert(disc < clear * 0.85 && corner > clear * 0.93, 'the shadow has the shape of what is painted, not of the square it is painted on: ' + [disc, corner, clear]);
    if (process.env.FLAT_DEBUG) for (const k of ['api', 'deep']) fs.writeFileSync('/tmp/flat-' + k + '.png', Buffer.from((await page.evaluate((k) => window.__flat[k].screenshot(), k)).split(',')[1], 'base64'));
    await page.evaluate(() => { window.__flat.focus = 19; window.__flat.deep.invalidate('the test'); });
    await page.waitForTimeout(200);
    const near1 = await contrast(-1.7, -0.1, 0.8, 0), far1 = await contrast(0.3, 5.1, 2.4, -12);
    assert(far1 > far0 * 1.5 && near1 < near0 * 0.8, 'focused far: it is the other way round (' + near1 + ', ' + far1 + ')');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Slanted maps: diamonds are laid out at a slant, a pillar hides who stands behind it and is hidden by who stands in front, it opens round the hero, a click says which cell; rows set aside are drawn where they belong', async () => {
  const dir = await buildPage('iso-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { IsoBench } from './IsoBench.clarity';\nmount(IsoBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 600, height: 640 });
    await page.waitForFunction(() => window.__iso?.ready === 2, null, { timeout: 180000 });
    await page.waitForTimeout(300);
    const C = { green: [40, 180, 60], sand: [210, 190, 120], red: [220, 40, 40], brown: [120, 70, 30], magenta: [200, 40, 200], cyan: [40, 200, 200], back: [16, 24, 32] };
    const name = (got) => Object.keys(C).find((k) => got.every((v, i) => Math.abs(v - C[k][i]) <= 3)) ?? got.join();
    const at = async (x, y) => name(await page.evaluate(async (p) => (await window.__iso.look()).point(p), [x, y]));
    const cell = async (x, y, anchor = [0.5, 0.5]) => { const p = await page.evaluate(([x, y, a]) => Array.from(window.__iso.map.point(x, y, a)), [x, y, anchor]); return at(p[0], p[1]); };

    // the floor: diamonds, each where the grid puts it; between the map and the edge of the picture, nothing
    eq([await cell(5, 5), await cell(6, 6), await cell(1, 0), await cell(7, 0), await cell(0, 7)].join(), 'green,sand,green,green,green', 'cells of the floor, by their middles');
    eq([await cell(6, 6, [0.5, 0.92]), await cell(6, 6, [0.5, 0.08]), await cell(6, 6, [0.1, 0.5]), await cell(6, 6, [0.9, 0.5])].join(), 'sand,sand,sand,sand', 'a diamond, to its four corners');
    eq([await cell(6, 6, [0.12, 0.12]), await cell(6, 6, [0.88, 0.88])].join(), 'green,green', 'and outside its corners, the cells beside it');
    eq(await at(-3.5, -0.5), 'back');
    // what stands up: the red pillar is a unit and a half high on its cell; the brown one stands at the edge, with nothing behind its empty sides
    eq([await at(0, -0.6), await at(2.5, -1.0), await at(2.9, -1.0)].join(), 'red,brown,back', 'pillars stand up from their cells');
    // who is behind and who is in front: the one behind shows only above the pillar; the one in front covers its foot
    eq([await at(0, -0.4), await at(0, -1.0), await at(0, -1.6), await at(0, -2.1)].join(), 'magenta,red,cyan,cyan', 'depth decides, by where each one\'s foot is');
    // the opening: round the one behind, the pillar is drawn in a fine pattern and the figure shows through it
    const patch = (x, y) => page.evaluate(async (p) => (await window.__iso.look()).patch(p, 6), [x, y]);
    const count = (got, c) => Object.entries(got).filter(([k]) => k.split(',').every((v, i) => Math.abs(v - c[i]) <= 3)).reduce((s, [, n]) => s + n, 0);
    let p = await patch(0, -1.0);
    eq(count(p, C.red), 169, 'closed: all pillar');
    await page.evaluate(() => { const f = window.__iso; f.shown = { x: f.behind[0], y: f.behind[1] }; });
    await page.waitForTimeout(200);
    p = await patch(0, -1.0);
    assert(count(p, C.magenta) > 100 && count(p, C.red) > 5 && count(p, C.red) < 60 && count(p, C.red) + count(p, C.magenta) === 169, 'opened: mostly the figure behind, some of the pillar left: ' + JSON.stringify(p));
    eq([await at(2.5, -1.0), await at(0, -1.6)].join(), 'brown,cyan', 'a pillar far from the hero, and who stands in front, are as they were');
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/iso-open.png', Buffer.from((await page.evaluate(() => window.__iso.api.screenshot())).split(',')[1], 'base64'));
    await page.evaluate(() => { window.__iso.shown = null; });
    await page.waitForTimeout(200);
    eq(count(await patch(0, -1.0), C.red), 169, 'closed again');

    // a real click: on the floor, the cell under the pointer; on a pillar, the pillar's own cell wherever on it
    const click = async (x, y) => { const q = await page.evaluate(([x, y]) => window.__iso.where(x, y), [x, y]); await page.mouse.click(q.x, q.y); };
    await click(1.5, -2.0); await click(0, -0.8); await click(2.5, -1.0); await click(-3.5, -0.5);
    await page.waitForFunction(() => window.__iso.heard.length >= 3);
    await page.waitForTimeout(100);
    eq((await page.evaluate(() => window.__iso.heard.splice(0))).join(' | '), '5,2 1 ground | 3,3 3 walls | 6,1 4 walls', 'and a click off the map is not a click on it');

    // rows set aside: every other row half a cell to the right
    const side = async (x, y) => name(await page.evaluate(async ([x, y]) => { const f = window.__iso, p = f.rows.point(x, y); return (await f.lookSide()).point(p); }, [x, y]));
    eq([await side(1, 1), await side(2, 2), await side(1, 0), await side(2, 1), await side(1, 2), await side(0, 0)].join(), 'sand,sand,green,green,green,green', 'staggered rows');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Block worlds: blocks wear the pictures of a sheet, upright and unmirrored on every side; a hall is dark at its far end until a lamp is put there; land from a seed comes and goes round a place', async () => {
  const dir = await buildPage('block-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { BlockBench } from './BlockBench.clarity';\nmount(BlockBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 520, height: 720 });
    await page.waitForFunction(() => window.__blocks?.ready === 2, null, { timeout: 180000 });
    await page.waitForFunction(() => window.__blocks.world.pending === 0);
    await page.waitForTimeout(300);
    const colour = (p) => page.evaluate(async (p) => (await window.__blocks.look())(p), p);
    const sum = (c) => c[0] + c[1] + c[2];
    // lit and tone-mapped, a colour is not the number that was painted: it is told by which of its parts lead
    const hue = (c) => {
      const [r, g, b] = c, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
      if (hi < 40) return 'dark';
      if (lo > hi * 0.8) return hi > 150 ? 'white' : 'grey';
      if (r > b * 1.7 && g > b * 1.7 && Math.min(r, g) > Math.max(r, g) * 0.7) return 'yellow';
      if (g > r * 1.6 && b > r * 1.6 && Math.min(g, b) > Math.max(g, b) * 0.7) return 'cyan';
      if (r > g * 1.25 && g > b * 1.25) return r > g * 2.2 ? 'red' : 'brown';
      if (r > g * 1.7 && r > b * 1.7) return 'red';
      if (g > r * 1.25 && g > b * 1.25) return 'green';
      if (b > r * 1.25 && b > g * 1.15) return 'blue';
      return c.join();
    };
    const see = async (...points) => { const out = []; for (const p of points) out.push(hue(await colour(p))); return out.join(); };
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/blocks-0.png', Buffer.from((await page.evaluate(() => window.__blocks.api.screenshot())).split(',')[1], 'base64'));

    // the top of the turf: green, with the white square of its picture in the same corner of every block of the joined floor
    eq(await see([6.5, 1, 3.5], [6.125, 1, 3.875], [6.875, 1, 3.125], [9.125, 1, 6.875], [9.5, 1, 6.4]), 'green,white,green,white,green', 'the top\'s picture, once on each block');
    // its sides: the picture stands upright (yellow above, blue below), on the side towards +z and on the one towards +x
    eq(await see([6.5, 0.75, 8], [6.5, 0.25, 8], [12, 0.75, 3.5], [12, 0.25, 3.5]), 'yellow,blue,yellow,blue', 'the side\'s picture, the right way up');
    // the post: red on the left and cyan on the right, as you look at each side; the same on both of its blocks, and on its top
    eq(await see([2.25, 2.5, 6], [2.75, 2.5, 6], [2.25, 1.5, 6], [2.75, 1.5, 6]), 'red,cyan,red,cyan', 'the side towards +z, both blocks');
    eq(await see([3, 2.5, 5.75], [3, 2.5, 5.25], [3, 1.5, 5.75], [3, 1.5, 5.25]), 'red,cyan,red,cyan', 'the side towards +x: not mirrored');
    eq(await see([2.25, 3, 5.5], [2.75, 3, 5.5]), 'red,cyan', 'its top');
    const s0 = await page.evaluate(() => ({ kids: window.__blocks.world.node.children.length, tris: window.__blocks.world.stats.triangles }));
    assert(s0.kids >= 4 && s0.tris > 100, 'chunks drawn: ' + JSON.stringify(s0));

    // the hall, seen from its mouth: daylight at the front, none at the far end
    await page.evaluate(() => { window.__blocks.view = 1; });
    await page.waitForTimeout(300);
    const FRONT = [20.5, 1, 3.5], DEEP = [20.5, 1, -11.5], MID = [20.5, 1, -6.5];
    let front = await colour(FRONT), deep = await colour(DEEP);
    assert(['white', 'grey'].includes(hue(front)) && sum(front) > 300, 'the floor at the mouth of the hall is in daylight: ' + front);
    assert(sum(deep) < sum(front) * 0.12, 'twenty blocks in, the sky\'s light is gone: ' + deep + ' against ' + front);
    eq(await page.evaluate(() => { const w = window.__blocks.world; return [w.lightAt(20, 1, 5).sky, w.lightAt(20, 1, 0).sky, w.lightAt(20, 1, -12).sky, w.lightAt(20, 1, -12).lamp, w.lightAt(20, 6, -12).sky].join(); }), '14,9,0,0,15', 'the light the cells hold: one less a step from the mouth, the open sky above the roof');
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/blocks-1.png', Buffer.from((await page.evaluate(() => window.__blocks.api.screenshot())).split(',')[1], 'base64'));
    // a lamp at the far end: its light is its own colour, strong beside it and weaker further off
    const meshed = await page.evaluate(() => window.__blocks.world.stats.meshed);
    await page.evaluate(() => { window.__blocks.world.set(19, 1, -12, 'lamp'); });
    await page.waitForFunction(() => window.__blocks.world.pending === 0);
    await page.waitForTimeout(300);
    const lit = await colour(DEEP), mid = await colour(MID);
    assert(lit[0] > 140 && lit[0] > lit[1] * 1.6 && lit[0] > lit[2] * 3 && sum(lit) > sum(deep) * 5, 'the floor by the lamp glows in the lamp\'s colour: ' + lit + ' was ' + deep);
    assert(lit[0] > mid[0] + 20 && mid[0] > mid[2] * 1.5, 'and less so half way up the hall: ' + mid + ' against ' + lit);
    eq(await page.evaluate(() => { const w = window.__blocks.world; return [w.lightAt(20, 1, -12).lamp, w.lightAt(20, 1, -7).lamp, w.lightAt(20, 1, 3).lamp].join(); }), '12,7,0');
    const remeshed = (await page.evaluate(() => window.__blocks.world.stats.meshed)) - meshed;
    assert(remeshed >= 2 && remeshed <= 12, 'only the chunks its light reaches were made again: ' + remeshed);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/blocks-2.png', Buffer.from((await page.evaluate(() => window.__blocks.api.screenshot())).split(',')[1], 'base64'));
    eq((await colour(FRONT)).join(), front.join(), 'the mouth of the hall is as it was');
    // the lamp taken away: dark again
    await page.evaluate(() => { window.__blocks.world.set(19, 1, -12, 0); });
    await page.waitForFunction(() => window.__blocks.world.pending === 0);
    await page.waitForTimeout(300);
    deep = await colour(DEEP);
    assert(sum(deep) < sum(front) * 0.12, 'without the lamp the far end is dark again: ' + deep);

    // land from a seed, round a place: every column in reach is there and drawn, and looks like land
    await page.waitForFunction(() => window.__blocks.stream.pending === 0 && window.__blocks.wide.pending === 0, null, { timeout: 60000 });
    await page.waitForTimeout(300);
    const land = await page.evaluate(() => {
      const b = window.__blocks, l = b.land, found = {};
      // a place of each kind that the camera sees from straight above: level ground with nothing standing near it
      const open = (x, z, h) => { for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { if (l.height(x + dx, z + dz) > h) return false; for (let k = 1; k < 9; k++) if (l.block(x + dx, Math.max(h, l.height(x + dx, z + dz)) + k, z + dz) && l.block(x + dx, Math.max(h, l.height(x + dx, z + dz)) + k, z + dz) !== 'water') return false; } return true; };
      const spots = [];
      for (let z = -24; z < 40; z++) for (let x = -24; x < 40; x++) spots.push([x, z]);
      spots.sort((p, q) => Math.hypot(p[0] - 8, p[1] - 8) - Math.hypot(q[0] - 8, q[1] - 8));
      for (const [x, z] of spots) {
        const h = l.height(x, z), top = l.block(x, h, z);
        if (!found.grass && top === 'grass' && open(x, z, h)) found.grass = [x + 0.5, h + 1, z + 0.5];
        if (!found.sand && top === 'sand' && h >= l.sea && open(x, z, h)) found.sand = [x + 0.5, h + 1, z + 0.5];
        if (!found.water && h < l.sea - 1 && open(x, z, l.sea)) found.water = [x + 0.5, l.sea + 1, z + 0.5];
      }
      return { found, loaded: b.stream.loaded.size, chunks: b.wide.stats.chunks, kids: b.wide.node.children.length, blocks: b.wide.stats.blocks, meshed: b.wide.stats.meshed, sea: l.sea };
    });
    eq(land.loaded, 37, 'a circle of three chunks round the place');
    assert(land.blocks > 100000 && land.kids >= land.chunks && land.meshed <= land.chunks * 2, 'the land is there and drawn, each chunk about once: ' + JSON.stringify(land));
    assert(land.found.grass && land.found.sand && land.found.water, 'grass, sand and water in sight: ' + JSON.stringify(land.found));
    const far = (p) => page.evaluate(async (p) => (await window.__blocks.lookFar())(p), p);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/blocks-land.png', Buffer.from((await page.evaluate(() => window.__blocks.far.screenshot())).split(',')[1], 'base64'));
    const grass = await far(land.found.grass), sand = await far(land.found.sand), water = await far(land.found.water);
    assert(grass[1] > grass[0] * 1.15 && grass[1] > grass[2] * 1.4, 'grass is green: ' + grass);
    assert(sand[0] > sand[2] * 1.2 && sand[1] > sand[2] * 1.15 && sum(sand) > sum(grass), 'sand is pale and yellow: ' + sand);
    assert(water[2] > water[0] * 1.2 && water[2] >= water[1], 'the sea is blue: ' + water);
    // the place moves four chunks east: the columns ahead come, the ones far behind go, and it is all drawn again
    const WEST = await page.evaluate(() => [-34.5, window.__blocks.land.height(-35, 8) + 1, 8.5]);
    const west = await far(WEST);
    assert(Math.abs(west[0] - 16) + Math.abs(west[1] - 24) + Math.abs(west[2] - 32) > 40, 'land at the western edge of the picture: ' + west);
    await page.evaluate(() => { window.__blocks.place = [8 + 64, 40, 8]; });
    await page.waitForFunction(() => { const b = window.__blocks; return b.stream.centre[0] === 4 && b.stream.pending === 0 && b.wide.pending === 0; }, null, { timeout: 60000 });
    await page.waitForTimeout(200);
    const moved = await page.evaluate(() => { const b = window.__blocks; return { ahead: b.stream.loaded.has('7,0'), behind: b.stream.loaded.has('-3,0'), gone: !b.wide.hasChunk(-3, 1, 0), loaded: b.stream.loaded.size, kids: b.wide.node.children.length, chunks: b.wide.stats.chunks }; });
    assert(moved.ahead && !moved.behind && moved.gone && moved.loaded >= 37 && moved.loaded < 60 && moved.kids >= moved.chunks, 'new land ahead, the far land let go: ' + JSON.stringify(moved));
    assert(await page.evaluate(() => window.__blocks.wide.node.children.some((n) => n.position[0] >= 96)), 'the new land has its meshes');
    // how long land takes here (said, not judged: it is the machine's speed)
    await page.evaluate(() => window.__blocks.timing());
    const took = await page.evaluate(() => window.__blocks.timing());
    console.log(`    land: ${took.columns} columns (${took.chunks} chunks, ${took.blocks} blocks) made and lit in ${took.land.toFixed(0)} ms (${(took.land / took.columns).toFixed(2)} ms a column), meshed in ${took.mesh.toFixed(0)} ms (${(took.mesh / took.chunks).toFixed(2)} ms a chunk)`);
    assert(took.columns === 89 && took.chunks > 100, 'the timed world was made: ' + JSON.stringify(took));
    eq((await far(WEST)).join(), '16,24,32', 'and where the western land was, the picture shows nothing now');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Height-map land: hills from heights, the ground laid in layers by height and steepness or painted, chunks at several levels with no gap between them, copies scattered on it, a click that says where, a brush that digs', async () => {
  const dir = await buildPage('terrain-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { TerrainBench } from './TerrainBench.clarity';\nmount(TerrainBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 520, height: 700 });
    await page.waitForFunction(() => window.__land?.ready === 2, null, { timeout: 180000 });
    await page.waitForTimeout(300);
    const sum = (c) => c[0] + c[1] + c[2];
    const hue = (c) => {
      const [r, g, b] = c, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
      if (hi < 40) return 'dark';
      if (lo > hi * 0.82) return hi > 200 ? 'white' : 'grey';
      if (r > b * 1.7 && g > b * 1.7 && Math.min(r, g) > Math.max(r, g) * 0.7) return 'yellow';
      if (r > g * 1.7 && r > b * 1.7) return 'red';
      if (g > r * 1.25 && g > b * 1.25) return 'green';
      if (b > r * 1.25 && b > g * 1.15) return 'blue';
      return c.join();
    };
    // a point of the land's own surface, by where it is across the land
    const on = (x, z, lift = 0) => page.evaluate(([x, z, lift]) => [x, window.__land.land.heightAt(x, z) + lift, z], [x, z, lift]);
    const colour = async (p) => page.evaluate(async (p) => (await window.__land.look()).point(p), p);
    const see = async (...places) => { const out = []; for (const [x, z] of places) out.push(hue(await colour(await on(x, z)))); return out.join(); };
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/land-0.png', Buffer.from((await page.evaluate(() => window.__land.api.screenshot())).split(',')[1], 'base64'));

    // the layers, each where its rule puts it: grass on the plain, sand in the basin, snow on the plateau, rock on the two steep banks
    eq(await see([1, 0], [-52, -10], [45, -10], [25, 0], [-35, -20]), 'green,yellow,white,grey,grey', 'grass, sand, snow, and rock on both banks');
    // the grass is a picture that repeats: stripes four units wide, light then dark
    const light = await colour(await on(1.5, 4)), dark = await colour(await on(5.5, 4)), again = await colour(await on(9.5, 4));
    assert(hue(light) === 'green' && hue(dark) === 'green' && sum(light) > sum(dark) * 1.4 && Math.abs(sum(again) - sum(light)) < sum(light) * 0.2, 'stripes: ' + light + ' | ' + dark + ' | ' + again);
    const s0 = await page.evaluate(() => ({ ...window.__land.land.stats, levels: window.__land.land.stats.levels.join() }));
    eq(s0.chunks, 16); assert(s0.levels.split(',').map(Number).filter((n) => n > 0).length >= 2, 'chunks at more than one level in this view: ' + s0.levels);
    // the posts scattered on the plain: each stands on the ground, and is drawn there
    const posts = await page.evaluate(() => ({ count: window.__land.posts.count, first: Array.from(window.__land.posts.positions.slice(0, 3)), last: Array.from(window.__land.posts.positions.slice(-3)) }));
    assert(posts.count >= 15 && posts.count <= 40, 'posts: ' + posts.count);
    eq([hue(await colour([posts.first[0], posts.first[1] + 0.9, posts.first[2]])), hue(await colour([posts.last[0], posts.last[1] + 0.9, posts.last[2]]))].join(), 'red,red', 'copies stand where scatter() put them');

    // a real click on the ground: where, how high, how steep
    const target = await on(-8, 22), q = await page.evaluate((p) => window.__land.at(p), target);
    await page.mouse.click(q.x, q.y);
    await page.waitForFunction(() => window.__land.heard.length === 1);
    const [hx, hy, hz, hh, hs] = (await page.evaluate(() => window.__land.heard.splice(0)))[0];
    assert(Math.abs(hx + 8) < 0.6 && Math.abs(hz - 22) < 0.6 && Math.abs(hy - target[1]) < 0.3, 'the click lands where the pointer was: ' + [hx, hy, hz].map((v) => v.toFixed(2)));
    assert(Math.abs(hh - hy) < 0.05 && hs >= 0 && hs < 20, 'with the height and the steepness there: ' + hh.toFixed(2) + ', ' + hs.toFixed(1) + '°');

    // painted from a picture instead: the west half one colour, the east half another, whatever the height
    await page.evaluate(() => window.__land.painted(true));
    await page.waitForTimeout(250);
    eq(await see([-52, -10], [-10, 0], [10, 0], [45, -10], [25, 0]), 'blue,blue,red,red,red', 'by the painted picture');
    const built = await page.evaluate(() => window.__land.land.stats.built);
    await page.evaluate(() => window.__land.painted(false));
    await page.waitForTimeout(250);
    eq(await see([1, 0], [-52, -10], [45, -10]), 'green,yellow,white', 'and by rule again');
    eq(await page.evaluate(() => window.__land.land.stats.built), built, 'a change of look makes no mesh again');

    // two brushes: a mound on the plain, and its top made flat. The top is grass still, the side has become steep enough for rock
    await page.evaluate(() => { window.__land.land.raise(0, -20, 12, 14).flatten(0, -20, 7, 21); });
    await page.waitForTimeout(300);
    eq(await page.evaluate(() => [window.__land.land.heightAt(0, -20), window.__land.land.heightAt(2, -20)].map((v) => +v.toFixed(1)).join()), '21,21', 'the ground rose, and is level on top');
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/land-1.png', Buffer.from((await page.evaluate(() => window.__land.api.screenshot())).split(',')[1], 'base64'));
    eq(await see([0.5, -20], [8, -20]), 'green,grey', 'grass on top, rock on its side');
    assert((await page.evaluate(() => window.__land.land.stats.built)) > built, 'the chunks under the brush were made again');

    // rolling hills seen from low over one corner: chunks at every level, and nowhere between them does the background show through
    const s1 = await page.evaluate(() => window.__land.hills.stats.levels.join());
    assert(s1.split(',').map(Number).every((n) => n > 0), 'all four levels in this view: ' + s1);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/land-2.png', Buffer.from((await page.evaluate(() => window.__land.far.screenshot())).split(',')[1], 'base64'));
    // nowhere does the background show through the ground: in every column of the picture, what is above the first sky is sky
    const whole = await page.evaluate(async () => (await window.__land.lookFar()).holes([16, 24, 32]));
    assert(whole.land > 480 * 300 * 0.4, 'the hills fill the lower part of the picture: ' + whole.land + ' pixels');
    eq(whole.holes, 0, 'no gap between chunks of different levels');
    const drawn = await page.evaluate(() => { const l = window.__land.hills; return { chunks: l.stats.chunks, triangles: l.stats.triangles, finest: l.stats.chunks * 32 * 32 * 2 }; });
    assert(drawn.chunks === 64 && drawn.triangles < drawn.finest * 0.5, 'far chunks are drawn with fewer triangles: ' + JSON.stringify(drawn));
    // the same hills with nothing hanging from the chunks' edges do show gaps: the skirts are what closes them
    await page.evaluate(() => { window.__land.bare = true; });
    await page.waitForTimeout(400);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/land-3.png', Buffer.from((await page.evaluate(() => window.__land.far.screenshot())).split(',')[1], 'base64'));
    const edgeless = await page.evaluate(async () => (await window.__land.lookFar()).holes([16, 24, 32]));
    assert(edgeless.holes > 0, 'without skirts the sky shows between chunks (so the check above can fail): ' + edgeless.holes + ' pixels');
    await page.evaluate(() => { window.__land.bare = false; });
    await page.waitForTimeout(300);
    eq((await page.evaluate(async () => (await window.__land.lookFar()).holes([16, 24, 32]))).holes, 0, 'and with them back, none again');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Sculpting: ground that is a field is dug and heaped with real clicks and stays round; a shape from a formula is drawn by walking rays, stands among meshes at the right depth, moves by a number, throws and takes shadows, and is clicked on its own surface', async () => {
  const dir = await buildPage('sculpt-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { SculptBench } from './SculptBench.clarity';\nmount(SculptBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 520, height: 700 });
    await page.waitForFunction(() => window.__sculpt?.ready === 2, null, { timeout: 180000 });
    await page.waitForFunction(() => window.__sculpt.ground.pending === 0);
    await page.waitForTimeout(400);
    const sum = (c) => c[0] + c[1] + c[2];
    const hue = (c) => {
      const [r, g, b] = c, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
      if (hi < 40) return 'dark';
      if (lo > hi * 0.82) return hi > 200 ? 'white' : 'grey';
      if (r > b * 1.7 && g > b * 1.7 && Math.min(r, g) > Math.max(r, g) * 0.7) return 'yellow';
      if (r > g * 1.5 && r > b * 1.5) return g > b * 1.6 ? 'orange' : 'red';
      if (g > r * 1.25 && g > b * 1.25) return 'green';
      if (b > r * 1.25 && b > g * 1.15) return 'blue';
      return c.join();
    };
    const colour = (p) => page.evaluate(async (p) => (await window.__sculpt.look())(p), p);
    // where the ground's surface is under a place (the field's own ray, straight down)
    const top = (x, z) => page.evaluate(([x, z]) => { const h = window.__sculpt.ground.raycast([x, 40, z], [0, -1, 0]); return h ? h.point : null; }, [x, z]);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/sculpt-0.png', Buffer.from((await page.evaluate(() => window.__sculpt.api.screenshot())).split(',')[1], 'base64'));

    // the dome: grass on it, as high as the formula says, round (no steps: the height between two corners of the grid is between theirs)
    let p0 = await top(0, 0), p1 = await top(4.5, 0), p2 = await top(4.3, 3.7);
    assert(Math.abs(p0[1] - 3) < 0.05 && Math.abs(p1[1] - (3 - 4.5 * 4.5 / 60)) < 0.08 && Math.abs(p2[1] - (3 - (4.3 * 4.3 + 3.7 * 3.7) / 60)) < 0.08, 'the surface is where the field crosses zero: ' + [p0[1], p1[1], p2[1]].map((v) => v.toFixed(3)));
    eq([hue(await colour(p0)), hue(await colour(p1))].join(), 'green,green', 'grass on the dome');
    const s0 = await page.evaluate(() => ({ ...window.__sculpt.ground.stats }));
    assert(s0.triangles > 1500 && s0.chunks > 20, 'chunks of ground: ' + JSON.stringify(s0));
    // a real click digs a round hole: the grass is gone there, rock shows, and the hole's floor is a ball's depth lower
    let q = await page.evaluate((p) => window.__sculpt.at(p), p1);
    await page.mouse.click(q.x, q.y);
    await page.waitForFunction(() => window.__sculpt.heard.length === 1 && window.__sculpt.ground.pending === 0);
    await page.waitForTimeout(300);
    let heard = (await page.evaluate(() => window.__sculpt.heard.splice(0)))[0];
    assert(heard[0] === 'dig' && Math.hypot(heard[1] - p1[0], heard[2] - p1[1], heard[3] - p1[2]) < 0.4, 'the click says where on the ground, in the field\'s own units: ' + heard);
    const floor = await top(p1[0], p1[2]);
    assert(Math.abs(floor[1] - (heard[2] - 2.5)) < 0.3, 'the hole is as deep as the ball that was taken out: ' + floor[1].toFixed(2) + ' from ' + heard[2].toFixed(2));
    eq(hue(await colour(floor)), 'grey', 'rock at the bottom of the hole');
    const rim = await top(p1[0] + 3.4, p1[2]);
    eq(hue(await colour(rim)), 'green', 'grass still beside it');
    const s1 = await page.evaluate(() => ({ ...window.__sculpt.ground.stats }));
    assert(s1.meshed - s0.meshed >= 1 && s1.meshed - s0.meshed <= 27, 'only the chunks the hole reaches were made again: ' + (s1.meshed - s0.meshed));
    // a right click heaps clay: a round mound of another colour, higher than the ground was
    const spot = await top(-5, 2);
    q = await page.evaluate((p) => window.__sculpt.at(p), spot);
    await page.mouse.click(q.x, q.y, { button: 'right' });
    await page.waitForFunction(() => window.__sculpt.heard.length === 1 && window.__sculpt.ground.pending === 0);
    await page.waitForTimeout(300);
    heard = (await page.evaluate(() => window.__sculpt.heard.splice(0)))[0];
    const mound = await top(heard[1], heard[3]);
    assert(heard[0] === 'heap' && Math.abs(mound[1] - (heard[2] + 2)) < 0.3, 'the heap stands a ball\'s height above where it was put: ' + mound[1].toFixed(2));
    eq(hue(await colour(mound)), 'orange', 'and is clay');
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/sculpt-1.png', Buffer.from((await page.evaluate(() => window.__sculpt.api.screenshot())).split(',')[1], 'base64'));
    // a picture laid on from three sides: stripes run over the top of the ball and down its sides, with no unwrapping
    const lined = async (x, y, z) => { const l = Math.hypot(x, y, z), k = 5 / l; return colour([12 + x * k, 4 + y * k, -10 + z * k]); };
    const a = await lined(0.5, 5, 1), b = await lined(2.5, 5, 1), c2 = await lined(-1, 1.5, 4.7), d2 = await lined(1, 1.5, 4.7);
    assert(sum(a) > sum(b) * 1.4, 'stripes across the top, light then dark: ' + a + ' | ' + b);
    assert(sum(d2) > sum(c2) * 1.4, 'and on the side that faces the eye, laid from in front: ' + c2 + ' | ' + d2);

    // ── shapes from formulas ──
    const far = (p) => page.evaluate(async (p) => (await window.__sculpt.lookFar())(p), p);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/sculpt-2.png', Buffer.from((await page.evaluate(() => window.__sculpt.far.screenshot())).split(',')[1], 'base64'));
    // the ball is red, the slab grey; between them the two run into one another (neither's own colour)
    const ball = await far([0, 1.9, 0.55]), slab = await far([1.3, 0.3, 1.2]);
    eq([hue(ball), hue(slab)].join(), 'red,grey', 'a red ball on a grey slab: ' + ball + ' | ' + slab);
    // the box the shape is looked for in is not drawn: beside the ball, inside the box, the floor behind shows
    eq(hue(await far([2.0, 0.9, 1.5])), 'yellow', 'nothing where the formula says nothing');
    // among meshes, by depth: the blue bar goes into the ball and is hidden inside it; where it comes out in front of the ball's side it hides the ball
    eq([hue(await far([0, 1.1, 0.75])), hue(await far([0.8, 1.1, 0.75])), hue(await far([1.6, 1.1, 0.75])), hue(await far([0, 1.6, 0.8]))].join(), 'red,blue,blue,red', 'the shape hides the part of a mesh that is inside it, and a mesh in front of the shape hides the shape');
    // shadows: the shape's falls on the floor, and the post's falls on the shape's slab
    const litFloor = await far([3.4, -0.26, 3.0]), shadeFloor = await far([2.4, -0.26, -0.9]);
    assert(hue(litFloor) === 'yellow' && sum(shadeFloor) < sum(litFloor) * 0.75, 'the shape throws a shadow on the floor: ' + shadeFloor + ' against ' + litFloor);
    const litSlab = await far([1.3, 0.35, 1.2]), shadeSlab = await far([-1.3, 0.35, 0.6]);
    assert(sum(shadeSlab) < sum(litSlab) * 0.8, 'a mesh throws a shadow on the shape: ' + shadeSlab + ' against ' + litSlab);
    // a click on the ball: on its surface, facing out; a click through the empty part of its box is not a click on it
    q = await page.evaluate(() => window.__sculpt.atFar([0.3, 1.9, 0.6]));
    await page.mouse.click(q.x, q.y);
    q = await page.evaluate(() => window.__sculpt.atFar([2.0, 0.9, 1.5]));
    await page.mouse.click(q.x, q.y);
    await page.waitForTimeout(200);
    const touched = await page.evaluate(() => window.__sculpt.heard.splice(0));
    eq(touched.length, 1, 'one click was on the shape');
    const [, lx, ly, lz, nx, ny, nz] = touched[0], away = Math.hypot(lx, ly - 1.1, lz);
    assert(Math.abs(away - 1) < 0.05 && Math.abs((lx * nx + (ly - 1.1) * ny + lz * nz) / away - 1) < 0.05, 'on the ball\'s surface, with its normal: ' + touched[0].slice(1).map((v) => v.toFixed(2)));
    // a number that is a function: the ball rises, without the shape being made again
    const LOW = [0, 0.6, 0.85], HIGH = [0, 2.6, 0.7];       // on the ball's lower front as it is, and where its upper front will be
    const before = [hue(await far(LOW)), hue(await far(HIGH))];
    assert(before[0] === 'red' && before[1] !== 'red', 'before: ' + before);
    await page.evaluate(() => { window.__sculpt.lift = 0.8; });
    await page.waitForTimeout(300);
    const after = [hue(await far(LOW)), hue(await far(HIGH))];
    assert(after[0] !== 'red' && after[1] === 'red', 'the ball is higher now, and where it was the slab shows: ' + after);
    eq(await page.evaluate(() => +window.__sculpt.blob.distance(0, 2.9, 0).toFixed(3)), 0, 'and the formula in JavaScript says the same');
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/sculpt-3.png', Buffer.from((await page.evaluate(() => window.__sculpt.far.screenshot())).split(',')[1], 'base64'));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Splats in the light: a splat\'s colour changes with the angle it is seen from, by all fifteen of a capture\'s terms; splats throw a shadow on a mesh, and the sun\'s shadow falls on splats', async () => {
  const dir = await buildPage('splat-light-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { SplatLightBench } from './SplatLightBench.clarity';\nmount(SplatLightBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 460, height: 600 });
    await page.waitForFunction(() => window.__spl2?.ready === 3, null, { timeout: 180000 });
    await page.waitForTimeout(400);
    const colour = (p) => page.evaluate(async (p) => (await window.__spl2.look())(p), p);
    const sum = (c) => c[0] + c[1] + c[2];
    // seen from in front the leaning ball is red, the plain one grey
    let lean = await colour([-2.2, 0, 0]), flat = await colour([2.2, 0, 0]);
    assert(lean[0] > 220 && lean[2] < 40 && Math.abs(lean[1] - 128) < 12, 'from in front it leans to red: ' + lean);
    assert(flat.every((v) => Math.abs(v - 128) < 6), 'a splat with no terms is its base colour: ' + flat);
    // turned half round (the eye is now behind it, in its own space): blue. The plain one does not change
    await page.evaluate(() => { window.__spl2.turn = Math.PI; });
    await page.waitForTimeout(300);
    lean = await colour([-2.2, 0, 0]); flat = await colour([2.2, 0, 0]);
    assert(lean[2] > 220 && lean[0] < 40 && Math.abs(lean[1] - 128) < 12, 'from behind it leans to blue: ' + lean);
    assert(flat.every((v) => Math.abs(v - 128) < 6), 'the plain one is as it was: ' + flat);
    // all fifteen terms, from five places: the colour in the picture is the colour the formula gives (worked out here, on its own)
    const terms = await page.evaluate(() => window.__spl2.terms);
    const expected = (eye) => {
      const l = Math.hypot(...eye), x = -eye[0] / l, y = -eye[1] / l, z = -eye[2] / l, xx = x * x, yy = y * y, zz = z * z, xy = x * y, yz = y * z, xz = x * z;
      const basis = [-0.4886025119029199 * y, 0.4886025119029199 * z, -0.4886025119029199 * x,
        1.0925484305920792 * xy, -1.0925484305920792 * yz, 0.31539156525252005 * (2 * zz - xx - yy), -1.0925484305920792 * xz, 0.5462742152960396 * (xx - yy),
        -0.5900435899266435 * y * (3 * xx - yy), 2.890611442640554 * xy * z, -0.4570457994644658 * y * (4 * zz - xx - yy), 0.3731763325901154 * z * (2 * zz - 3 * xx - 3 * yy),
        -0.4570457994644658 * x * (4 * zz - xx - yy), 1.445305721320277 * z * (xx - yy), -0.5900435899266435 * x * (xx - 3 * yy)];
      return [0.5, 0.45, 0.55].map((b, ch) => Math.round(255 * Math.max(0, Math.min(1, b + basis.reduce((s, w, k) => s + w * terms[k][ch], 0)))));
    };
    const seenFrom = [];
    for (const eye of [[0, 0, 8], [6, 2, 5], [-5, 1, -6], [1, -7, 3], [0.5, 8, 0.5]]) {
      const n = await page.evaluate((e) => { const k = window.__spl2.sorts; window.__spl2.eye = e; return k; }, eye);
      await page.waitForTimeout(350);
      const got = await colour([0, 0, 0]), want = expected(eye);
      seenFrom.push(got.join());
      assert(got.every((v, k) => Math.abs(v - want[k]) <= 9), 'from ' + eye + ' the ball is ' + got + ', the formula says ' + want);
      void n;
    }
    assert(new Set(seenFrom).size === 5, 'a different colour from every side: ' + seenFrom.join(' | '));
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/spl2-0.png', Buffer.from((await page.evaluate(() => window.__spl2.api.screenshot())).split(',')[1], 'base64'));

    // a long splat that lies exactly along the screen's axes is drawn the way it lies (its shape on the screen has no slant to find a direction from)
    const axes = (p) => page.evaluate(async (p) => (await window.__spl2.lookAxes())(p), p);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/spl2-2.png', Buffer.from((await page.evaluate(() => window.__spl2.axes.screenshot())).split(',')[1], 'base64'));
    for (const [name, at, along, across] of [['a wide one to the left', [-1.6, 0, 0], [0.5, 0, 0], [0, 0.5, 0]], ['a tall one to the right', [1.6, 0, 0], [0, 0.5, 0], [0.5, 0, 0]], ['a wide one above', [0, 1.3, 0], [0.5, 0, 0], [0, 0.5, 0]]]) {
      const mid = await axes(at), far1 = await axes(at.map((v, k) => v + along[k])), far2 = await axes(at.map((v, k) => v - along[k])), off = await axes(at.map((v, k) => v + across[k]));
      assert(mid[0] > 240, name + ' is drawn: ' + mid);
      assert(far1[0] > 130 && far2[0] > 130, name + ' reaches along its length: ' + far1 + ' and ' + far2);
      assert(off[0] < 12, name + ' is thin across: ' + off);
    }

    // shadows. The sun stands half way up on the left: a thing throws its shadow as far to the right as it is high
    const far = (p) => page.evaluate(async (p) => (await window.__spl2.lookFar())(p), p);
    if (process.env.FLAT_DEBUG) fs.writeFileSync('/tmp/spl2-1.png', Buffer.from((await page.evaluate(() => window.__spl2.far.screenshot())).split(',')[1], 'base64'));
    const open = await far([-2.5, 0, 2.5]), under = await far([0.5, 0, 0]);
    assert(open[0] > 150 && Math.abs(open[0] - open[2]) < 25, 'the floor in the sun is white: ' + open);
    assert(Math.abs(under[0] - under[2]) < 25, 'what is looked at there is the floor, not a splat: ' + under);
    assert(sum(under) < sum(open) * 0.75, 'the ball of splats throws a shadow on the floor: ' + under + ' against ' + open);
    const beside = await far([0.5, 0, 2.6]);
    assert(sum(beside) > sum(open) * 0.9, 'and only there: ' + beside);
    // the sheet of splats: cyan in the sun, dark where the slab of mesh shades it
    const sunny = await far([3.4, 0.05, 1.0]), shaded = await far([4.7, 0.05, 0]);
    assert(sunny[1] > 170 && sunny[2] > 170 && sunny[0] < 110, 'the sheet in the sun: ' + sunny);
    assert(sum(shaded) < sum(sunny) * 0.45, 'and in the slab\'s shadow: ' + shaded + ' against ' + sunny);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Volumes: smoke is marched through, see-through at its edge and solid in the middle, lit on the side of the sun; fire makes it glow', async () => {
  const dir = await buildPage('volume-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { VolumeBench } from './VolumeBench.clarity';\nmount(VolumeBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__vol?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const colour = (p) => page.evaluate(async (p) => (await window.__vol.look())(p), p);
    const sum = (c) => c[0] + c[1] + c[2];
    // the ball of smoke has a radius of 0.36 × 4 = 1.44 around the origin; the sun is to the right
    const sky = await colour([1.9, 1.9, 0]), middle = await colour([0, 0, 0]), lit = await colour([1.0, 0, 0]), dark = await colour([-1.0, 0, 0]);
    assert(sky[2] > 150 && sky[0] < 60, 'inside the box but outside the smoke the sky shows: ' + sky);
    assert(Math.abs(middle[0] - middle[2]) < 40 && middle[0] > 20, 'through the middle the smoke hides the sky (grey, not blue): ' + middle);
    assert(sum(lit) > sum(dark) * 1.5, 'the side towards the sun is brighter than the far side, which the smoke itself shades: ' + lit + ' against ' + dark);
    // thin smoke lets the sky through
    await page.evaluate(() => { window.__vol.thick = 0.15; }); await page.waitForTimeout(150);
    const thin = await colour([0, 0, 0]);
    assert(thin[2] > thin[0] + 40, 'thin smoke is blue with sky: ' + thin);
    // fire: the hot middle glows orange, more red than blue, brighter than the unlit side was
    await page.evaluate(() => { window.__vol.thick = 14; window.__vol.burn = 0.6; }); await page.waitForTimeout(150);
    const fire = await colour([-1.0, 0, 0]);
    assert(fire[0] > 170 && fire[0] > fire[2] + 30 && fire[0] > fire[1] && sum(fire) > sum(dark), 'set alight, even the dark side glows warm (white smoke, so pale): ' + fire + ' was ' + dark);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Splats: Gaussian splats are drawn in their shapes, the nearer over the farther from either side, in front of and behind meshes', async () => {
  const dir = await buildPage('splat-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { SplatBench } from './SplatBench.clarity';\nmount(SplatBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__spl?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const colour = (p) => page.evaluate(async (p) => (await window.__spl.look())(p), p);
    // from +z: the small red splat is in front of the big blue one
    let middle = await colour([0, 0, 0]), ring = await colour([0, 1.25, 0]);
    assert(middle[0] > 200 && middle[2] < 60, 'the nearer red splat covers the blue one in the middle: ' + middle);
    assert(ring[2] > 60 && ring[2] > ring[0] * 1.8, 'around it the blue one shows (fading, as a Gaussian does): ' + ring);
    // shapes: one thin splat stands upright, the same one turned a quarter lies on its side
    const up = await colour([2, 0.75, 0]), upSide = await colour([2.75, 0, 0]), lying = await colour([-2.75, 0, 0]), lyingTop = await colour([-2, 0.75, 0]);
    assert(up[1] > 90 && upSide[1] < 25, 'the upright splat is tall and thin: ' + up + ' / ' + upSide);
    assert(lying[1] > 90 && lyingTop[1] < 25, 'turned a quarter, it is wide and flat: ' + lying + ' / ' + lyingTop);
    // among meshes: a splat behind a white ball is hidden by it, a splat in front tints it
    const hidden = await colour([0, -2.4, 0]), tinted = await colour([0, 2.4, 0]);
    assert(hidden[2] > 200 && Math.abs(hidden[0] - hidden[2]) < 12, 'the ball hides the yellow splat behind it (white, no yellow in it): ' + hidden);
    assert(tinted[0] < 60 && tinted[1] > 200 && tinted[2] > 200, 'the cyan splat in front covers the ball: ' + tinted);
    // walk round to the other side: the order is worked out again and blue is now in front
    const sorts = await page.evaluate(() => window.__spl.sorts);
    await page.evaluate(() => { window.__spl.eye = [0, 0, -10]; });
    await page.waitForFunction((n) => window.__spl.sorts > n, sorts);
    await page.waitForTimeout(150);
    middle = await colour([0, 0, 0]);
    assert(middle[2] > 200 && middle[0] < 60, 'from behind, the blue splat is the nearer one: ' + middle);
    const behind = await colour([0, -2.4, 0]);
    assert(behind[0] > 200 && behind[1] > 200 && behind[2] < 80, 'and the yellow splat now covers its ball: ' + behind);
    // thirty thousand splats: the order is worked out in a worker, and comes back right from both sides
    let n = await page.evaluate(() => { const k = window.__spl.sorts; window.__spl.many(); return k; });
    await page.waitForFunction((k) => window.__spl.sorts > k, n);
    await page.waitForTimeout(200);
    middle = await colour([0, 0, 0]);
    assert(middle[2] > 180 && middle[0] < 80, 'among 30 000, from behind: blue in front: ' + middle);
    n = await page.evaluate(() => { const k = window.__spl.sorts; window.__spl.eye = [0, 0, 10]; return k; });
    await page.waitForFunction((k) => window.__spl.sorts > k, n);
    await page.waitForTimeout(200);
    middle = await colour([0, 0, 0]);
    assert(middle[0] > 180 && middle[2] < 80, 'and from the front: red in front: ' + middle);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Surroundings: an environment lights matte and metal surfaces, sharp on a smooth one and blurred on a rough one, shows behind the scene, turns, and comes from a picture or a .hdr file', async () => {
  const dir = await buildPage('env-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { EnvBench } from './EnvBench.clarity';\nmount(EnvBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__env?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const colour = (p) => page.evaluate(async (p) => (await window.__env.look())(p), p);
    const most = (c, k, by = 30) => c[k] >= Math.max(...c.filter((_, i) => i !== k)) + by;       // this channel leads the other two clearly
    const edge = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]);
    // nothing lights this scene but its surroundings. Behind it: sky above, ground below
    let above = await colour([0, 2.3, 0]), below = await colour([0, -2.3, 0]);
    assert(most(above, 2, 60), 'the sky shows behind the scene: ' + above);
    assert(most(below, 0, 60), 'and the ground under it: ' + below);
    // a smooth metal ball mirrors them, with a sharp line between; the lamp in the east shows on its right
    const mTop = await colour([-1.7, 0.2, 0.98]), mLow = await colour([-1.7, -0.2, 0.98]), mEast = await colour([-1.7 + 0.707, 0, 0.707]), mWest = await colour([-1.7 - 0.707, 0, 0.707]);
    assert(most(mTop, 2, 60) && most(mLow, 0, 60), 'a mirror ball: sky in its upper half, ground in its lower: ' + mTop + ' / ' + mLow);
    assert(most(mEast, 1, 60) && !most(mWest, 1, 0), 'the green lamp shows where the ball faces half east, not half west: ' + mEast + ' / ' + mWest);
    // a rough metal ball mirrors the same world blurred: the line is gone
    const rTop = await colour([0, 0.2, 0.98]), rLow = await colour([0, -0.2, 0.98]);
    assert(edge(mTop, mLow) > edge(rTop, rLow) * 1.8, 'a rough ball blurs it: ' + edge(mTop, mLow) + ' against ' + edge(rTop, rLow));
    assert(rTop[2] > 40 && rLow[0] > 40, 'but it is lit: ' + rTop + ' / ' + rLow);
    // a matte ball gathers light from the whole side it faces
    const dTop = await colour([1.7, 0.85, 0.5]), dLow = await colour([1.7, -0.85, 0.5]), dEast = await colour([1.7 + 0.8, 0, 0.58]), dWest = await colour([1.7 - 0.8, 0, 0.58]);
    assert(most(dTop, 2) && dTop[2] > dLow[2] + 30, 'blue from above on its top: ' + dTop + ' / ' + dLow);
    assert(most(dLow, 0) && dLow[0] > dTop[0] + 30, 'orange from below on its underside: ' + dLow + ' / ' + dTop);
    assert(dEast[1] > dWest[1] + 30, 'and green on the side that faces the lamp: ' + dEast + ' / ' + dWest);
    // blur the background: the line between sky and ground softens
    await page.evaluate(() => { window.__env.blur = 1; }); await page.waitForTimeout(150);
    const softA = await colour([2.6, 2.6, 0]), softB = await colour([2.6, -2.6, 0]);
    assert(edge(above, below) > edge(softA, softB) * 1.5, 'background blur softens it: ' + softA + ' / ' + softB);
    await page.evaluate(() => { window.__env.blur = 0; });
    // turn the surroundings a quarter about y, as a node turns: east goes to where the camera looks
    await page.evaluate(() => { window.__env.turned = Math.PI / 2; }); await page.waitForTimeout(150);
    above = await colour([0, 2.3, 0]);
    assert(most(above, 1, 60), 'turned a quarter, the lamp is straight ahead: ' + above);
    await page.evaluate(() => { window.__env.turned = 0; });
    // strength: a quarter as strong is darker everywhere, none is black
    await page.evaluate(() => { window.__env.strong = 0.25; }); await page.waitForTimeout(150);
    const dim = await colour([1.7, 0.85, 0.5]);
    assert(dim[2] < dTop[2] * 0.75 && dim[2] > 10, 'a quarter of the strength: ' + dim + ' was ' + dTop);
    await page.evaluate(() => { window.__env.strong = 0; }); await page.waitForTimeout(150);
    const none = [await colour([1.7, 0.85, 0.5]), await colour([-1.7, 0.2, 0.98]), await colour([0, 2.3, 0])];
    assert(none.every((c) => c[0] + c[1] + c[2] < 6), 'no strength: black: ' + none.join(' / '));
    await page.evaluate(() => { window.__env.strong = 1; });
    // a small sun straight behind the camera: a mirror ball shows it as a small spot in its middle, a matte one is lit on the side that faces it
    await page.evaluate(() => window.__env.sunny()); await page.waitForTimeout(200);
    const spot = await colour([-1.7 + 0.105, 0, 0.994]), off = await colour([-1.7, 0.6, 0.8]), face = await colour([1.7 - 0.2, 0, 0.98]), rim = await colour([1.7, 0.97, 0.2]);
    assert(spot[0] > 200 && off[0] < 40, 'the sun is a spot on the mirror ball: ' + spot + ' / ' + off);
    assert(face[0] > 60 && face[0] > rim[0] * 1.5, 'and lights the matte ball where it faces it: ' + face + ' / ' + rim);
    // a panorama from a picture, and one from a .hdr file
    await page.evaluate(() => window.__env.picture()); await page.waitForTimeout(200);
    above = await colour([0, 2.3, 0]); below = await colour([0, -2.3, 0]);
    assert(above[0] > 180 && above[2] > 180 && above[1] < 80 && most(below, 1, 60), 'a picture as surroundings: magenta above, green below: ' + above + ' / ' + below);
    await page.evaluate(() => window.__env.radiance()); await page.waitForTimeout(200);
    above = await colour([0, 2.3, 0]); below = await colour([0, -2.3, 0]);
    const lit = await colour([1.7, 0.85, 0.5]);
    assert(above[0] > 150 && above[1] > 150 && above[2] < above[0] - 60 && below[0] + below[1] + below[2] < 12, 'a .hdr file as surroundings: yellow above, black below: ' + above + ' / ' + below);
    assert(lit[0] > 100 && lit[1] > 100 && lit[2] < lit[0] - 40, 'and it lights the matte ball yellow: ' + lit);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Particles: worked out on the GPU frame after frame: they rise and fall, age from one colour to another, bounce on a floor, follow a force, burst and die out, stay behind when the emitter moves', async () => {
  const dir = await buildPage('particle-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { ParticleBench } from './ParticleBench.clarity';\nmount(ParticleBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__par?.ready, null, { timeout: 180000 });
    const light = (p, half) => page.evaluate(async ([p, half]) => (await window.__par.look())(p, half), [p, half]);
    // let `seconds` pass for the particles: a frame counts for a tenth of a second at most, so both the clock and the
    // pictures drawn must have moved on (a scene that has come to rest draws no more: then 0.7 s without a picture ends the wait)
    const pass = (seconds) => page.evaluate((seconds) => new Promise((done) => {
      const api = window.__par.api, from = api.renders, start = performance.now(), need = Math.ceil(seconds / 0.1);
      let seen = from, since = start;
      const wait = () => {
        const now = performance.now();
        if (api.renders !== seen) { seen = api.renders; since = now; }
        (now - start >= seconds * 1000 && api.renders >= from + need) || now - since > 700 ? done(true) : requestAnimationFrame(wait);
      };
      wait();
    }), seconds);
    const sum = (c) => c[0] + c[1] + c[2];
    await pass(3);                                      // more than a life of every particle
    // the fountain: red near the mouth, blue at the top of the arc (two units up), nothing under the mouth or above the top
    const young = await light([-1.5, -0.75, 0]), old = await light([-1.5, 0.95, 0]), under = await light([-1.5, -1.6, 0]), over = await light([-1.5, 1.6, 0]);
    assert(young[0] > 3000 && young[0] > young[2] * 3, 'born red: ' + young);
    assert(old[2] > 3000 && old[2] > old[0] && old[2] > young[2] * 3, 'blue by the end of their life, two units up: ' + old);
    assert(sum(under) < 300 && sum(over) < 300, 'none below the mouth, none above where gravity turns them: ' + under + ' / ' + over);
    // drawn among meshes: the white ball in front hides them
    const ball = await light([-1.5, 0.2, 1.2], 3);
    assert(Math.min(...ball) > 49 * 215 && Math.max(...ball) - Math.min(...ball) < 49 * 4, 'a ball in front stays white: ' + ball);
    // the floor: green dots fall from 1.5 to -1, bounce, and never get under it
    const falling = await light([1.5, 0.2, 0], 10), resting = await light([1.5, -0.9, 0], 10), through = await light([1.5, -1.7, 0], 10);
    assert(falling[1] > 800 && resting[1] > 6000 && resting[1] > resting[0] * 1.3, 'they fall and gather on the floor: ' + falling + ' / ' + resting);
    assert(sum(through) < 300, 'none falls through it: ' + through);
    // move the emitter: the ones already born stay where they were and live out their second
    await page.evaluate(() => { window.__par.at = [0.2, -1, 0]; });
    await pass(0.25);
    const stayed = await light([-1.5, 0.95, 0]), moved = await light([0.2, -0.75, 0]);
    assert(stayed[2] > 1500, 'those already born stay behind: ' + stayed);
    assert(moved[0] > 1500, 'new ones are born at the new place: ' + moved);
    await pass(1.5);
    const gone = await light([-1.5, 0.95, 0]);
    assert(sum(gone) < 300, 'and a second later the old place is empty: ' + gone);
    // stop the births: the last ones die and the scene stops drawing
    await page.evaluate(() => { window.__par.flowing = false; });
    await pass(3.2);
    const rest = await page.evaluate(() => window.__par.api.renders); await page.waitForTimeout(400);
    const later = await page.evaluate(() => window.__par.api.renders);
    eq(later, rest, 'the scene rests: no picture drawn in 0.4 s');
    const dark = await light([0.2, -0.75, 0], 20);
    assert(sum(dark) < 300, 'no births, and the last one gone: ' + dark);
    const hung = await light([0.2, 0.95, 0], 25);       // the last ones born die at the top of the arc: their ages must have passed their lives before the work stopped
    assert(sum(hung) < 300, 'and none is left hanging where it died: ' + hung);
    // a burst: nothing until asked, then a ball of sparks that spreads and is gone after its life
    await page.evaluate(() => { window.__par.which = 'burst'; }); await page.waitForFunction(() => window.__par.burst); await pass(0.2);
    assert(sum(await light([0, 0, 0], 30)) < 300, 'rate 0: nothing yet');
    await page.evaluate(() => { window.__par.burst.emit(1500); window.__par.api.invalidate(); }); await pass(0.15);
    const bang = await light([0, 0, 0], 30);
    assert(bang[0] > 20000 && bang[1] > 10000 && bang[2] < bang[0] * 0.5, 'the burst: yellow sparks around the middle: ' + bang);
    await pass(1.2);
    const left = await light([0, 0, 0], 60);
    assert(sum(left) < 300, 'gone after their life: ' + left);
    // a force of your own, with its own uniform: born at the lower left, gathered at the upper right
    await page.evaluate(() => { window.__par.which = 'pulled'; }); await pass(3);
    const target = await light([1.8, 1.8, 0], 8), elsewhere = await light([1.8, -1.8, 0], 8);
    assert(target[0] > 6000 && target[2] > 6000 && target[1] < target[0] * 0.5 && sum(elsewhere) < 300, 'they gather where the force pulls them: ' + target + ' / ' + elsewhere);
    // a hundred thousand: one draw call, and still frames
    await page.evaluate(() => { window.__par.which = 'many'; }); await page.waitForFunction(() => window.__par.big); await pass(0.6);
    const stats = await page.evaluate(() => { const a = window.__par.api, before = a.stats.calls; a.render(); return { calls: a.stats.calls - before, count: window.__par.big.count }; });
    eq(stats.count + ' in ' + stats.calls + ' calls', '100000 in 2 calls', 'one call works them out, one draws them');
    assert(sum(await light([0, 0, 0], 60)) > 20000, 'and they show');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Text: words in the browser\'s own font, sharp at any size, coloured and outlined, wrapped to a width, facing the camera as a billboard, hidden behind things or shown through them, and clickable', async () => {
  const dir = await buildPage('text-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { TextBench } from './TextBench.clarity';\nmount(TextBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 300 });
    await page.waitForFunction(() => window.__txt?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const count = (a, b) => page.evaluate(async ([a, b]) => (await window.__txt.look())(a, b), [a, b]);
    const set = async (k, v) => { await page.evaluate(([k, v]) => { window.__txt[k] = v; }, [k, v]); await page.waitForTimeout(120); };
    // the title: two letters where the font says they are, white on black, and nothing beside them
    let [w, h] = await page.evaluate(() => window.__txt.measure('HH', 1));
    assert(w > 0.8 && w < 2.2 && h > 0.9 && h < 1.6, 'the font measures two letters at size 1: ' + w.toFixed(2) + ' × ' + h.toFixed(2));
    const box = (ww, hh, y = 1.6) => [[-ww / 2, y - hh / 2, 0], [ww / 2, y + hh / 2, 0]];
    let inside = await count(...box(w, h)), beside = await count([w / 2 + 0.25, 1.1, 0], [w / 2 + 1.2, 2.1, 0]);
    assert(inside.lit > inside.all * 0.12 && inside.lit < inside.all * 0.75, 'letters fill part of their box: ' + inside.lit + ' of ' + inside.all);
    eq(beside.lit, 0, 'and nothing outside it');
    // sharp: nearly every lit pixel is fully lit (an edge is a pixel or two wide, not a blur)
    assert(inside.full > inside.part * 2.5, 'sharp edges at size 1: ' + inside.full + ' full, ' + inside.part + ' in between');
    await set('size', 2.4);
    [w, h] = await page.evaluate(() => window.__txt.measure('HH', 2.4));
    const large = await count([-w / 2, 1.6 - h / 2, 0], [w / 2, 2.9, 0]);
    assert(large.full > large.part * 6, 'and sharper still when it is shown larger than it was drawn: ' + large.full + ' full, ' + large.part + ' in between');
    assert(large.lit > inside.lit * 3, 'larger letters cover more: ' + large.lit + ' against ' + inside.lit);
    await set('size', 1);
    [w, h] = await page.evaluate(() => window.__txt.measure('HH', 1));
    // colour, then an outline of another colour around the same letters
    await set('tint', '#00ff00');
    let now = await count(...box(w, h));
    assert(now.green > now.lit * 0.7 && now.red === 0, 'green letters: ' + now.green + ' of ' + now.lit);
    await set('tint', '#ffffff'); await set('edge', 0.08);
    now = await count(...box(w + 0.4, h + 0.3));
    assert(now.red > 150 && now.full > 300, 'a red outline around white letters: ' + now.red + ' red, ' + now.full + ' full');
    assert(now.lit > inside.lit * 1.2, 'the outlined letters are fatter: ' + now.lit + ' against ' + inside.lit);
    await set('edge', 0);
    eq((await count(...box(w + 0.4, h + 0.3))).red, 0, 'no outline, no red');
    // other words: more letters, a wider line
    await set('words', 'HHHHHH');
    const [w6] = await page.evaluate(() => window.__txt.measure('HHHHHH', 1));
    const six = await count(...box(w6, h));
    assert(w6 > w * 2.5 && six.lit > inside.lit * 2.5 && six.lit < inside.lit * 3.5, 'three times the letters: ' + six.lit + ' against ' + inside.lit);
    // a click on a letter reaches the element; one beside the letters does not
    const hitAt = six.first;
    await page.mouse.click(hitAt[0] + 2, hitAt[1] + 3); await page.mouse.click(390, 5);
    eq(await page.evaluate(() => window.__txt.clicked.join()), 'title', 'on:click on a text');
    await set('words', 'HH');
    // the element's own content, following state
    const tagBox = [[-3.6, -0.6, 0], [-1.6, 0.2, 0]];
    const tag = await count(...tagBox);
    assert(tag.green > 60, 'words given as content: ' + tag.green);
    await set('count', 33333);
    const tag5 = await count(...tagBox);
    assert(tag5.green > tag.green * 1.8, 'and they follow state: ' + tag5.green + ' against ' + tag.green);
    await set('count', 3);
    // wrapped: four words, two to a line at this width
    const [pw, ph, lines] = await page.evaluate(() => { const l = window.__txt.measure('HH HH', 0.3); return [l[0], l[1], l[2]]; });
    const para = await count([-0.2 - 0.7, -1.6 - 0.45, 0], [-0.2 + 0.7, -1.6 + 0.45, 0]), top = await count([-0.2 - 0.7, -1.6, 0], [-0.2 + 0.7, -1.6 + 0.45, 0]);
    assert(pw < 1.2 && para.lit > 80 && top.lit > para.lit * 0.35 && top.lit < para.lit * 0.65, 'two lines, half the letters in each: ' + top.lit + ' of ' + para.lit);
    // behind a ball: shown through it, until told to mind what is in front
    let hidden = await count([2.0, -1.7, 0], [2.8, -1.1, 0]);
    assert(hidden.white > 40, 'depthTest off: the words show through the ball: ' + hidden.white);
    await set('through', false);
    hidden = await count([2.15, -1.6, 0], [2.65, -1.2, 0]);
    assert(hidden.white === 0 && hidden.blue > hidden.all * 0.9, 'depthTest on: the ball hides them: ' + hidden.white + ' / ' + hidden.blue + ' of ' + hidden.all);
    // walk a quarter round: flat words are seen edge-on and vanish, a billboard still faces the camera
    await set('eye', [8, 0, 0]);
    const side = await page.evaluate(async () => { const f = await window.__txt.look(); return { title: f([0, 1, -3], [0, 2.2, 3]), tag: f([-2.6, -0.6, -1], [-2.6, 0.2, 1]) }; });
    assert(side.title.lit < 30, 'flat words seen from the side: ' + side.title.lit);
    assert(side.tag.green > tag.green * 0.35, 'a billboard turned with the camera (it is a little farther off now, so a little smaller): ' + side.tag.green + ' against ' + tag.green);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Audio: recipes, files and music through real Web Audio: the pitch, the volume of voice, bus and master, left and right, a place in space, a delay, a fade from one piece to another; and sound waits for the first touch', async () => {
  const dir = await buildPage('audio-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { AudioBench } from './AudioBench.clarity';\nmount(AudioBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 200 });
    await page.waitForFunction(() => window.__aud?.ready, null, { timeout: 60000 });
    const hear = (what) => page.evaluate((what) => window.__aud.hear(what), what);
    const about = (a, b, by = 0.06) => Math.abs(a - b) <= Math.abs(b) * by;
    // a recipe, played: the pitch asked for, the same in both ears
    const tone = await hear('tone');
    assert(about(tone.hz, 440, 0.02) && about(tone.left, tone.right, 0.01) && tone.left > 0.1, 'a 440 Hz sine comes out at 440 Hz, in both ears: ' + JSON.stringify(tone));
    // volume: the voice's, the sound's, the bus's and the master's multiply; mute is silence
    const half = await hear('half'), quiet = await hear('quiet'), muted = await hear('muted'), busMuted = await hear('busMuted');
    assert(about(half.left, tone.left * 0.5), 'play({ volume: 0.5 }) is half as loud: ' + half.left + ' against ' + tone.left);
    assert(about(quiet.left, tone.left * 0.5 * 0.5 * 0.5 * 0.5), 'voice × sound × bus × master, each a half: a sixteenth: ' + quiet.left);
    assert(muted.left === 0 && busMuted.left === 0, 'muted, or its bus muted: silence');
    // rate: twice as fast is an octave up and half as long
    const fast = await hear('fast');
    assert(about(fast.hz, 880, 0.02) && fast.lateLeft === 0 && tone.lateLeft > 0.1, 'rate 2: 880 Hz, over in half the time: ' + JSON.stringify(fast));
    // left and right
    const left = await hear('left'), right = await hear('right');
    assert(left.left > 0.1 && left.right < left.left * 0.02 && right.right > 0.1 && right.left < right.right * 0.02, 'pan -1 is the left ear, pan 1 the right: ' + JSON.stringify([left, right]));
    // a place: to the right of the ears it is louder on the right; ten times as far it is much quieter
    const east = await hear('east'), west = await hear('west'), far = await hear('far'), turned = await hear('turned');
    assert(east.right > east.left * 1.5 && west.left > west.right * 1.5, 'a sound to the east is louder in the right ear: ' + JSON.stringify([east, west]));
    assert(far.left + far.right < (east.left + east.right) * 0.3, 'ten times as far: much quieter: ' + JSON.stringify(far));
    assert(turned.left > turned.right * 1.5, 'the ears follow a camera: turned round, east is on the left: ' + JSON.stringify(turned));
    // a delay
    const late = await hear('late');
    assert(late.earlyLeft === 0 && late.lateLeft > 0.1, 'delay: nothing for half a second, then the sound: ' + JSON.stringify(late));
    // a file: a WAV made in the page, fetched, unpacked by the browser and played
    const file = await hear('file');
    assert(about(file.hz, 660, 0.02) && file.left > 0.05, 'a file plays at its own pitch: ' + JSON.stringify(file));
    // every ready-made effect makes sound
    const effects = await hear('effects');
    assert(effects.every((e) => e.rms > 0.01), 'the ready-made effects all sound: ' + JSON.stringify(effects));
    // music: one piece fades in, then gives way to another over a second
    const music = await hear('music');
    assert(music.start < music.middle * 0.5 && about(music.middleHz, 220, 0.05), 'the first piece fades in: ' + JSON.stringify(music));
    assert(about(music.endHz, 880, 0.05) && music.end > 0.05, 'and by the end the second one is what is heard');
    // the page's own sound system: it waits for a touch, then runs, and a sound plays and ends
    eq(await page.evaluate(() => window.__aud.state()), 'waiting', 'before anyone has touched the page');
    await page.mouse.click(40, 40);
    await page.waitForFunction(() => window.__aud.state() === 'running', null, { timeout: 5000 });
    const live = await page.evaluate(() => window.__aud.live());
    assert(live.started && live.ended && live.heard === 2 && live.seconds > 0.02 && live.seconds < 1.5, 'the click that let sound through also played its sound, and a later one played and ended: ' + JSON.stringify(live));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Accessible 3D: the keyboard walks the meshes in the order of the page, Enter and Space press them, a ring shows where it is, a screen reader finds them by role and name, and describeView says what is in the picture', async () => {
  const dir = await buildPage('a11y-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { A11yBench } from './A11yBench.clarity';\nmount(A11yBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 500, height: 420 });
    await page.waitForFunction(() => window.__a11y?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(200);
    const focused = () => page.evaluate(() => { const a = document.activeElement; return a.id || a.getAttribute('aria-label') || a.tagName; });
    const counts = () => page.evaluate(() => window.__a11y.counts);
    // Tab: from the button before the scene, through the meshes that can be used, to the button after it
    await page.focus('#before');
    const walk = [];
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); walk.push(await focused()); }
    eq(walk.join(' > '), 'Red box > Green ball > Volume > after', 'the Tab order: the meshes in the order they are written, between what is before and after the scene (the moon and the sign are read, not stopped at)');
    // on the box: a ring around the place where the box is drawn, and the mesh itself knows it has focus
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
    eq(await focused(), 'Red box');
    await page.waitForTimeout(120);
    const ring = await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), c = getComputedStyle(a), at = window.__a11y.at([-2, 0, 0]); return { tag: a.tagName, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, at, outline: c.outlineStyle + ' ' + c.outlineWidth, pointer: c.pointerEvents, hot: window.__a11y.hot }; });
    assert(ring.tag === 'BUTTON' && Math.abs(ring.x - ring.at[0]) <= 2 && Math.abs(ring.y - ring.at[1]) <= 2 && ring.w > 50 && ring.w < 120, 'the focused element is a button lying over the box: ' + JSON.stringify(ring));
    eq(ring.outline + ' / ' + ring.pointer + ' / ' + ring.hot, 'solid 2px / none / box', 'it shows a ring, lets the pointer through, and the mesh heard on:focus');
    // Enter and Space press it; the mouse still presses the mesh itself
    await page.keyboard.press('Enter'); await page.keyboard.press('Space');
    eq(await counts(), '2,0,2,3', 'two presses of the box, both from the keyboard');
    const ball = await page.evaluate(() => window.__a11y.at([0, 0, 0]));
    await page.mouse.click(ball[0], ball[1]);
    eq(await counts(), '2,1,2,3', 'a click of the mouse goes through to the canvas and presses the ball');
    // the slider: arrows change it, and the page does not scroll
    await page.getByRole('slider', { name: 'Volume' }).focus(); eq(await focused(), 'Volume');
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(120);
    eq(await counts() + ' ' + await page.evaluate(() => document.activeElement.getAttribute('aria-valuenow')), '2,1,2,4 4', 'arrow keys reach the mesh, and the value a screen reader hears follows');
    // by role and name, as assistive technology finds things
    for (const [role, name] of [['button', 'Red box'], ['button', 'Green ball'], ['img', 'The moon'], ['slider', 'Volume'], ['img', 'A table with a box and a ball on it']]) eq(await page.getByRole(role, { name, exact: true }).count(), 1, role + ' "' + name + '"');
    eq(await page.locator('[data-clarity-a11y]').getByText('Level 4', { exact: true }).count(), 1, 'the words of the <Text> are in the page, where it is drawn');
    eq((await page.getByRole('status').textContent()).trim(), 'ball pressed', 'and what was announced is in the live region');
    await page.getByRole('button', { name: 'Red box' }).press('Enter');
    eq(await counts(), '3,1,3,4');
    // the camera moves: the elements move with the picture
    const before = await page.evaluate(() => document.querySelector('[aria-label="Red box"]').getBoundingClientRect().left);
    await page.evaluate(() => { window.__a11y.eye = [3, 0, 8]; }); await page.waitForTimeout(150);
    const moved = await page.evaluate(() => { const r = document.querySelector('[aria-label="Red box"]').getBoundingClientRect(), at = window.__a11y.at([-2, 0, 0]); return [r.left, r.left + r.width / 2, at[0]]; });
    assert(Math.abs(moved[0] - before) > 15 && Math.abs(moved[1] - moved[2]) <= 2, 'the button followed its box: ' + before + ' → ' + moved);
    // what is in the picture, in words
    const view = await page.evaluate(() => window.__a11y.view());
    eq(view.things.map((t) => t.name).sort().join(), 'ball,box,dial,moon,sign');
    const box = view.things.find((t) => t.name === 'box'), sign = view.things.find((t) => t.name === 'sign');
    assert(box.label === 'Red box' && box.clickable && box.kind === 'mesh' && /left/.test(box.where) && sign.text === 'Level 4' && sign.kind === 'text', JSON.stringify([box, sign]));
    assert(/"Red box" \(box\): mesh #\w{6}, \w[\w ]*, [\d.]+ away, \d+% of the view high, can be clicked/.test(view.text), view.text);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Upscaling: a scene drawn at half size comes closer to the whole picture through the spatial upscaler than stretched, and closer still through the temporal one', async () => {
  const dir = await buildPage('upscale-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { UpscaleBench } from './UpscaleBench.clarity';\nmount(UpscaleBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    // each way's picture, as 256 × 256 luminance (the stretched one enlarged the way a browser enlarges a canvas)
    const shot = async (how) => {
      const { page, problems } = await openPage(server.url + '/#' + how, { width: 256, height: 256 });
      await page.waitForFunction(() => window.__ups?.ready, null, { timeout: 180000 });
      if (how === 'temporal') await page.waitForFunction(() => window.__ups.api.effects.frames >= 24, null, { timeout: 60000 });
      await page.waitForTimeout(250);
      const out = await page.evaluate(async () => {
        const api = window.__ups.api, img = new Image(); img.src = api.screenshot(); await img.decode();
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, 256, 256);
        const d = g.getImageData(0, 0, 256, 256).data, lum = [];
        for (let i = 0; i < d.length; i += 4) lum.push(Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]));
        return { lum, canvas: api.canvas.width, drawn: api.effects ? api.effects.size : null, mode: api.effects ? api.effects.mode : null };
      });
      eq(problems.join('\n'), '', how + ': no page errors');
      await page.close();
      return out;
    };
    const full = await shot('full'), plain = await shot('plain'), spatial = await shot('spatial'), temporal = await shot('temporal');
    eq(full.canvas + ' ' + plain.canvas + ' ' + spatial.canvas + ' ' + temporal.canvas, '256 128 256 256', 'stretched: a small canvas; upscaled: a whole one');
    eq(spatial.drawn.join() + ' ' + spatial.mode + ' ' + temporal.drawn.join() + ' ' + temporal.mode, '128,128 spatial 128,128 temporal', 'both draw the scene at half size');
    const error = (a) => { let s = 0; for (let i = 0; i < a.lum.length; i++) s += Math.abs(a.lum[i] - full.lum[i]); return s / a.lum.length; };
    // how much fine contrast a picture holds: the sum of steps between neighbours
    const detail = (a) => { let s = 0; for (let y = 0; y < 256; y++) for (let x = 1; x < 256; x++) s += Math.abs(a.lum[y * 256 + x] - a.lum[y * 256 + x - 1]); return s / 65536; };
    const e = { plain: error(plain), spatial: error(spatial), temporal: error(temporal) }, d = { full: detail(full), plain: detail(plain), spatial: detail(spatial), temporal: detail(temporal) };
    const said = 'error against the whole picture: stretched ' + e.plain.toFixed(2) + ', spatial ' + e.spatial.toFixed(2) + ', temporal ' + e.temporal.toFixed(2) + '; detail: whole ' + d.full.toFixed(2) + ', stretched ' + d.plain.toFixed(2) + ', spatial ' + d.spatial.toFixed(2) + ', temporal ' + d.temporal.toFixed(2);
    console.log('      ' + said);
    assert(d.spatial > d.plain * 1.1, 'the spatial upscaler keeps more fine contrast than stretching. ' + said);
    assert(e.spatial < e.plain * 1.02, 'without being further from the whole picture. ' + said);
    assert(e.temporal < e.plain * 0.8 && e.temporal < e.spatial, 'the temporal one, given a still view, is the closest. ' + said);
  } finally { server.close(); }
});

test('Hot reload: under Vite, an edited shader is swapped into the running scene, a broken one is refused, and an edited component comes back with its state', async () => {
  const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');
  if (!fs.existsSync(VITE)) throw new Skip('Vite is not installed in website/ (npm install there)');
  const { createServer } = await load(VITE);
  const clarity = (await load(path.join(ROOT, 'src/vite-plugin.js'))).default;
  const app = path.join(work, 'hot-app');
  fs.cpSync(path.join(ROOT, 'tests/e2e/hot-app'), app, { recursive: true });
  const original = Object.fromEntries(['glsl.js', 'right.frag', 'App.clarity'].map((f) => [f, fs.readFileSync(path.join(app, f), 'utf8')]));
  const server = await createServer({
    configFile: false, root: app, logLevel: 'error', clearScreen: false,
    plugins: [clarity()],
    resolve: { alias: [
      { find: '@clarity-js/gl/hot', replacement: path.join(ROOT, 'packages/clarity-gl/src/hot.js') },
      { find: '@clarity-js/gl', replacement: path.join(ROOT, 'packages/clarity-gl/src/index.js') },
      { find: /^@ozsarman\/clarityjs\/(.+)$/, replacement: path.join(ROOT, 'src') + '/$1.js' },
    ] },
    server: { port: 0, host: '127.0.0.1', fs: { strict: false }, hmr: { overlay: false }, watch: { usePolling: true, interval: 80 } },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  try {
    const { page } = await openPage(`http://127.0.0.1:${server.httpServer.address().port}/`, { width: 400, height: 400 });
    const said = [];
    page.on('console', (m) => said.push(m.text()));
    await page.waitForFunction(() => window.__hmr?.ready, null, { timeout: 180000 });
    const look = () => page.evaluate(async () => {
      const h = window.__hmr, img = new Image(); img.src = h.api.screenshot(); await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const at = (p) => { const q = h.api.camera.project(p); return Array.from(g.getImageData(Math.round((q[0] * 0.5 + 0.5) * img.width), Math.round((0.5 - q[1] * 0.5) * img.height), 1, 1).data.slice(0, 3)).join(); };
      const cv = document.querySelector('canvas');
      return { left: at([-0.8, 0, 0]), right: at([0.8, 0, 0]), born: h.born, ticks: h.ticks, canvas: (cv.__id ??= Math.random()), edited: document.querySelector('#ticks')?.dataset.edited ?? null };
    });
    // write the file, then wait for the page to say what it did with it (a slow machine takes as long as it takes)
    const count = (re) => said.filter((t) => re.test(t)).length;
    const edit = async (file, text, re) => {
      const n = count(re);
      fs.writeFileSync(path.join(app, file), text);
      for (let i = 0; i < 300 && count(re) === n; i++) await page.waitForTimeout(100);
      assert(count(re) > n, `after editing ${file} the page never said ${re}: ` + said.filter((t) => /clarity/i.test(t)).slice(-6).join(' | '));
      await page.waitForFunction(() => window.__hmr?.ready, null, { timeout: 30000 });
      await page.waitForTimeout(100);
      return look();
    };
    const SWAPPED = /shaders updated in 1 material/, REFUSED = /the edited shader was not taken/, MOUNTED = /\[Clarity HMR\] App updated \(state kept\)/;
    const a = await look();
    eq(a.left + ' ' + a.right, '255,0,0 255,0,0', 'both planes start red');

    // a shader in a JS module (/* glsl */): the text is swapped in the material; nothing is mounted again
    const green = original['glsl.js'].replace('vec4(1.0, 0.0, 0.0, 1.0)', 'vec4(0.0, 1.0, 0.0, 1.0)');
    const b = await edit('glsl.js', green, SWAPPED);
    eq(b.left + ' ' + b.right, '0,255,0 255,0,0', 'the left plane is drawn by the edited shader; the right one, from another file, is not touched');
    assert(b.born === a.born && b.canvas === a.canvas, 'the same component and the same canvas: nothing was mounted again');
    assert(b.ticks > a.ticks, 'and the game went on counting: ' + a.ticks + ' → ' + b.ticks);

    // one that does not compile is refused: the error is shown and the old shader keeps drawing
    let c = await edit('glsl.js', green.replace('vec4(0.0, 1.0, 0.0, 1.0)', 'vec4(0.0, 1.0, 0.0, 1.0) oops'), REFUSED);
    assert(count(/did not compile/) > 0, 'the compiler\'s own message reaches the console');
    eq(c.left, '0,255,0', 'and the scene still draws with the last shader that worked');
    assert(c.born === a.born, 'still the same component');
    // the fix is tried against what is drawing now
    c = await edit('glsl.js', original['glsl.js'].replace('vec4(1.0, 0.0, 0.0, 1.0)', 'vec4(0.0, 0.0, 1.0, 1.0)'), SWAPPED);
    eq(c.left, '0,0,255', 'the next save is taken');

    // a shader in a file of its own
    const d = await edit('right.frag', original['right.frag'].replace('vec4(one, 0.0, 0.0, 1.0)', 'vec4(one, one, 0.0, 1.0)'), SWAPPED);
    eq(d.left + ' ' + d.right, '0,0,255 255,255,0', 'right.frag is swapped the same way');
    assert(d.born === a.born && d.ticks > c.ticks, 'and the page kept running');

    // something that is not shader text changed in the module: an ordinary update, the component is mounted again, with its state
    const f = await edit('glsl.js', original['glsl.js'].replace('vec4(1.0, 0.0, 0.0, 1.0)', 'vec4(0.0, 0.0, 1.0, 1.0)').replace('SPEED = 1', 'SPEED = 2'), MOUNTED);
    assert(f.born !== a.born, 'a number in the shader module changed: this is passed on, and the component that uses it is made again');
    assert(f.ticks >= d.ticks, 'with the state it had: ' + d.ticks + ' → ' + f.ticks);
    eq(f.left, '0,0,255', 'drawn by the module as it now is');

    // the component itself is edited
    const g = await edit('App.clarity', original['App.clarity'].replace('<p id="ticks">', '<p id="ticks" data-edited="yes">'), MOUNTED);
    assert(g.born !== f.born && g.edited === 'yes', 'the edit is on the page without a reload');
    assert(g.ticks >= f.ticks && g.ticks > 0, 'and its state came with it: ' + f.ticks + ' → ' + g.ticks);
    eq(await page.evaluate(() => performance.getEntriesByType('navigation').length), 1, 'the page was never reloaded');
    await page.close();
  } finally { await server.close(); }
});

test('ShopCart: adding items updates totals', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/ShopCart.html`);
  const buttons = await page.$$('.add-btn');
  assert(buttons.length >= 2, 'products rendered');
  await buttons[0].click();
  await buttons[0].click();
  await buttons[1].click();
  const text = await page.textContent('.shop');
  assert(/Subtotal\s*\$\s*457/.test(text.replace(/\s+/g, ' ')), 'subtotal 2×129 + 199 = 457');
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('AIAgentConsole: allowed calls succeed, ai:forbidden reads and undeclared actions are blocked', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/AIAgentConsole.html`);
  await page.click('text=read plan');
  await page.click('text=read balance 🔒');
  await page.click('text=act drainAccount() 🔒');
  const log = (await page.textContent('body')).replace(/\s+/g, ' ');
  assert(/read\.plan/.test(log), 'allowed read logged');
  assert((log.match(/⛔/g) ?? []).length >= 2, 'two blocked calls');
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('Field: of thousands of meshes only those in the picture are drawn, in the shadow pass too, and the picture is the same; copies drawn by instancing hear a real mouse one by one', async () => {
  const dir = await buildPage('field-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { FieldBench } from './FieldBench.clarity';\nmount(FieldBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 340 });
    await page.waitForFunction(() => window.__field?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(300);
    eq(await page.evaluate(() => window.__field.api.backend), gpu ? 'webgpu' : 'webgl2', 'drawn with the renderer that was asked for');
    // 2500 boxes, a floor and the copies: 2502 meshes, each drawn twice when nothing is left out (the picture, and the shadow of those that cast one)
    const some = await page.evaluate(() => { const f = window.__field; f.count(); return { ...f.count(), shot: f.shot() }; });
    const all = await page.evaluate(() => { const f = window.__field; f.setCull(false); f.count(); const r = { ...f.count(), shot: f.shot() }; f.setCull(undefined); return r; });
    console.log(`      \x1b[90m${some.calls} draw calls with what is off the screen left out (${some.culled} meshes), ${all.calls} without\x1b[0m`);
    eq(all.culled, 0, 'with cull = false nothing is left out');
    assert(all.calls >= 5000, 'every box is drawn, and its shadow: ' + all.calls + ' calls');
    assert(some.calls < all.calls * 0.2 && some.calls > 100, 'most of the field is off the screen and is not drawn: ' + some.calls + ' calls of ' + all.calls);
    assert(some.culled > 4000, 'boxes left out of the picture and of the shadow: ' + some.culled);
    eq(some.shot === all.shot, true, 'and the picture is the same, pixel for pixel');
    // looking the other way: other boxes, as few
    const back = await page.evaluate(() => { const f = window.__field; f.setHeading(Math.PI); f.count(); const r = { ...f.count(), shot: f.shot() }; f.setHeading(0); f.count(); return r; });
    assert(back.calls < all.calls * 0.2 && back.calls > 100 && back.shot !== some.shot, 'turned round: ' + back.calls + ' calls, another picture');
    // the copies: a real mouse over the third, a click on it, on to the eighth (the big one), and away
    const at = (i) => page.evaluate((i) => { const f = window.__field; return f.at(f.where(i)); }, i);
    const heard = async () => (await page.evaluate(() => window.__field.heard.splice(0))).join(', ');
    let p = await at(2);
    await page.mouse.move(3, 3); await page.mouse.move(p.x, p.y);
    eq(await heard(), 'over 2', 'the mouse comes over the third copy');
    await page.mouse.click(p.x, p.y);
    eq(await heard(), 'click 2', 'a click says which copy');
    p = await at(7);
    await page.mouse.move(p.x + 13, p.y + 13);
    eq(await heard(), 'out 2, over 7', 'on to another copy: an out and an over; the big one is hit beyond where a plain one ends');
    await page.mouse.click(p.x, p.y);
    eq(await heard(), 'click 7', 'and it hears its own click');
    await page.mouse.move(p.x, 330);
    eq(await heard(), 'out 7', 'off the copies');
    // the copy the pointer is over is the one drawn there: the pixel has that copy's colour
    const seen = await page.evaluate(async () => {
      const f = window.__field, img = new Image(); img.src = f.shot(); await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const r = f.api.canvas.getBoundingClientRect();
      const name = (red, green) => (red > green + 30 ? 'red' : green > red + 30 ? 'green' : red > 128 ? 'yellow' : 'dark');
      return [1, 2, 7, 12].map((i) => { const p = f.at(f.where(i)), d = g.getImageData(Math.round((p.x - r.left) / r.width * img.width), Math.round((p.y - r.top) / r.height * img.height), 1, 1).data, hit = f.api.pick(p.x, p.y); return { i, instance: hit && hit.instance, is: name(d[0], d[1]), want: name(f.colours[i * 3] * 255, f.colours[i * 3 + 1] * 255) }; });
    });
    for (const s of seen) eq(`${s.instance} ${s.is}`, `${s.i} ${s.want}`, 'copy ' + s.i + ': picked where it is drawn, in its own colour');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Surfaces: an occlusion map darkens the light from all round and leaves the sun alone; a cartoon\'s bands, a ball lit by a picture, normals as colours, a coat that glints, the sheen of cloth, and a box as its wires', async () => {
  const dir = await buildPage('surface-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/surface-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__surface, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__surface), all = (x) => JSON.stringify(x), lum = (c) => (c[0] + c[1] + c[2]) / 3;
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    const o = r.occlusion;
    assert(lum(o.sky.right) > 60 && lum(o.sky.left) < 6, 'under the sky alone: the half the map calls a crease is dark, the open half is lit: ' + all(o.sky));
    assert(Math.abs(lum(o.sky.right) - lum(o.plain.right)) < 3, 'the open half is as bright as a surface with no map: ' + all(o));
    assert(lum(o.half.left) > lum(o.sky.left) + 20 && lum(o.half.left) < lum(o.half.right) - 10, 'half the strength: half way: ' + all(o.half));
    assert(Math.abs(lum(o.none.left) - lum(o.none.right)) < 3, 'no strength: no difference: ' + all(o.none));
    assert(Math.abs(lum(o.sun.left) - lum(o.sun.right)) < 3 && lum(o.sun.left) > 60, 'the sun shines into a crease all the same: ' + all(o.sun));
    // a cartoon
    const t = r.toon;
    assert(t.plain > 20 && t.shades <= 8 && t.shades < t.plain / 3 && t.two <= t.shades, 'a cartoon\'s ball has a few flat shades (and the steps between them), a plainly lit one has them all: ' + all(t));
    assert(lum(t.middle) > 150 && lum(t.rimEdge) > lum(t.edge) + 40, 'lit in the middle; with a rim, a line of light at its edge: ' + all(t));
    // lit by a picture, and showing its normals
    assert(r.matcap.left[0] > 200 && r.matcap.left[2] < 40 && r.matcap.right[2] > 200 && r.matcap.right[0] < 40, 'a ball lit by a picture takes the picture\'s left on its left and its right on its right: ' + all(r.matcap));
    const n = r.normal;
    assert(n.left[0] < 60 && n.right[0] > 195 && Math.abs(n.middle[0] - 128) < 6 && Math.abs(n.middle[1] - 128) < 6 && n.middle[2] > 245 && n.top[1] > 195, 'normals as colours: red to the right, green up, blue towards the eye: ' + all(n));
    // a coat and a sheen
    const c = r.coat;
    assert(lum(c.coated) > lum(c.bare) + 25 && lum(c.half) > lum(c.bare) + 10 && lum(c.half) < lum(c.coated), 'a coat glints where the light comes back to the eye, half a coat less: ' + all(c));
    assert(Math.abs(lum(c.sideCoated) - lum(c.sideBare)) < 14, 'lit from the side there is no glint to see: ' + all(c));
    const sh = r.sheen;
    assert(lum(sh.soft) > lum(sh.bare) + 15 && Math.abs(lum(sh.middleSoft) - lum(sh.middleBare)) < 12, 'the sheen of cloth is at the edge of the ball, not in its middle: ' + all(sh));
    // wires
    const w = r.wires;
    assert(w.all === 36 && w.outline === 24 && w.mode === 'lines' && w.lit > 150 && w.lit < w.solid / 3, 'a box has 18 edges with the one across each side, 12 without; drawn, they are lines with nothing between: ' + all(w));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Lens passes: a pass reads the scene\'s depth, corners darken, the distance softens while what is in focus stays sharp, stair-steps are smoothed, a line goes round what is picked, a colour table turns every colour into the one it says, a floor mirrors what stands on it, and a moving eye smears the picture', async () => {
  const dir = await buildPage('lens-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/lens-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__lens, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__lens), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    const near = (c, want, by = 4) => c.every((v, i) => Math.abs(v - want[i]) <= by);
    // depth: a wall five units away is read as five units away, and a point of it as where it is; with and without perspective, with one sample a pixel and with four
    assert(near(r.depth.middle, [128, 128, 128]) && near(r.depth.aside, [128, 192, 159], 5), 'a pass reads how far the scene is and where each point lies: ' + all(r.depth));
    assert(near(r.depthFlat.middle, [128, 128, 128]) && near(r.depthFlat.aside, [128, 192, 159], 5), 'and through a camera with no perspective: ' + all(r.depthFlat));
    assert(near(r.depthSmooth, [128, 128, 128]) && near(r.depthPlain, [128, 128, 128]), 'drawn with four samples a pixel or with one: ' + all([r.depthSmooth, r.depthPlain]));
    // ambient occlusion
    const ao = r.ao, g = (c) => c[0];
    assert(g(ao.plain.foot) >= 253 && g(ao.plain.open) >= 253, 'without the pass the floor is one white: ' + all(ao.plain));
    assert(g(ao.on.open) >= 250 && g(ao.on.top) >= 250 && g(ao.on.foot) < g(ao.on.open) - 30 && g(ao.on.foot) > 120, 'the floor at the foot of the box is darker; open floor and the top of the box are not: ' + all(ao.on));
    assert(g(ao.strong.foot) < g(ao.on.foot) - 30 && g(ao.strong.open) >= 250, 'more strength, darker: ' + all(ao.strong));
    assert(g(ao.half.foot) < g(ao.half.open) - 25 && g(ao.half.open) >= 248, 'worked out at half the size it is the same shading: ' + all(ao.half));
    assert(Math.abs(g(ao.only.foot) - g(ao.on.foot)) <= 6 && near(ao.only.open, [255, 255, 255]), 'only: the shading alone, as greys: ' + all(ao.only));
    assert(g(r.aoFlat.foot) < g(r.aoFlat.open) - 25 && g(r.aoFlat.open) >= 250, 'and through a camera with no perspective: ' + all(r.aoFlat));
    // depth of field
    const d = r.dof;
    assert(d.plain.near === 0 && d.plain.far === 0 && d.plain.nearTop >= 250 && d.plain.farTop >= 250, 'without the pass every bar is sharp: ' + all(d.plain));
    assert(d.near.near <= 2 && d.near.far >= 20 && d.near.nearTop >= 250 && d.near.farTop < 235, 'focused near: the near bars stay sharp to the pixel, the far ones spread: ' + all(d.near));
    assert(d.far.far <= 2 && d.far.near >= 15 && d.far.farTop >= 250 && d.far.nearTop < 248, 'focused far (the focus is a function): the other way round: ' + all(d.far));
    // smooth edges
    const f = r.fxaa;
    assert(f.plain.steps === 0 && f.on.steps > 100 && near(f.on.inside, [255, 255, 255], 1) && near(f.on.outside, [0, 0, 0], 1), 'one sample a pixel leaves stair-steps; the pass puts shades between along the edges and nowhere else: ' + all(f));
    // smooth edges, over several frames
    const ta = r.taa;
    assert(ta.plain.pixels > 150 && ta.plain.edge > 0.2 && ta.plain.elsewhere === 0, 'one sample a pixel: along the edge a pixel is all or nothing, about a quarter from the truth: ' + all(ta.plain));
    assert(ta.settled.edge < 0.5 * ta.plain.edge && ta.settled.elsewhere === 0, 'eight pictures a little aside, added up: less than half as far from how much of each pixel the box covers, and nothing changed elsewhere: ' + all([ta.settled, ta.plain]));
    assert(ta.pictures === 8 && ta.frames === 8 && ta.said === 0 && ta.kind === 'taa', 'it asked for the pictures it needed and then for no more: ' + all(ta));
    assert(ta.lensWas[0] === ta.put[0] && ta.lensWas[1] === ta.put[1], 'the camera\'s lens is as it was after each picture');
    assert(ta.moved.edge < 0.6 * ta.plain.edge && ta.moved.elsewhere === 0, 'the camera steps aside: what was added up goes with it (no trail where the box was, edges still smooth): ' + all(ta.moved));
    // an outline
    const o = r.outline, green = [0, 255, 0], red = [255, 0, 0], blue = [0, 0, 255], yellow = [255, 255, 0], black = [0, 0, 0];
    assert(o.none.green === 0 && near(o.none.inside, red) && near(o.none.left, black), 'nothing named: no line: ' + all(o.none));
    assert(near(o.on.left, green, 12) && near(o.on.top, green, 12) && near(o.on.away, black) && near(o.on.inside, red) && near(o.on.onBlue, blue) && o.on.green > 200, 'a line round the red box, just outside it, and nothing changed elsewhere: ' + all(o.on));
    assert(near(o.on.behind, yellow, 12) && near(o.on.behindTop, yellow, 12), 'where the box is behind the blue one the line is drawn in the colour for hidden parts: ' + all(o.on));
    assert(near(o.group.left, green, 12) && near(o.group.behind, blue) && near(o.group.behindTop, blue), 'named by its parent (through a function): the same line; hidden: 0 draws none over what is in front: ' + all(o.group));
    assert(o.wide.green > o.on.green * 1.6, 'a wider line: ' + all([o.on.green, o.wide.green]));
    assert(near(o.fill.inside, [128, 128, 0], 8) && near(o.fill.onBlue, blue), 'fill lays the colour over the thing itself where it can be seen: ' + all(o.fill));
    assert(o.both.green > o.on.green * 1.5 && near(o.both.behind, blue) && near(o.both.inside, red), 'two named: one line round both together: ' + all(o.both));
    eq(r.layers, '1,1,1', 'the layers of the meshes are as they were');
    // colour
    const c = r.grade;
    assert(near(c.plain.red, red) && near(c.plain.green, green) && near(c.plain.blue, blue) && near(c.plain.dark, [128, 0, 0]), 'the squares as they are: ' + all(c.plain));
    assert(near(c.turned.red, green) && near(c.turned.green, blue) && near(c.turned.blue, red) && near(c.turned.dark, [0, 128, 0]) && near(c.turned.orange, [0, 255, 128]), 'a table that turns red to green, green to blue and blue to red does so, and half a red becomes half a green: ' + all(c.turned));
    assert(near(c.halfway.red, [128, 128, 0]) && near(c.halfway.blue, [128, 0, 128]), 'half its strength: half way: ' + all(c.halfway));
    assert(c.grey.red[0] === c.grey.red[1] && c.grey.red[1] === c.grey.red[2] && c.grey.green[0] > c.grey.red[0] && c.grey.red[0] > c.grey.blue[0], 'no saturation: greys, green the lightest and blue the darkest: ' + all(c.grey));
    assert(near(c.bright.red, [255, 51, 51]) && near(c.tinted.green, black) && near(c.tinted.orange, red) && near(c.contrast.red, [191, 64, 64]), 'brightness adds, a tint multiplies, less contrast pulls towards grey: ' + all([c.bright.red, c.tinted, c.contrast.red]));
    assert(near(r.chain.red, [255, 0, 255]) && near(r.chain.green, [255, 255, 0]), 'a pass of one\'s own after the table: the negative of what the table gave: ' + all(r.chain));
    assert(near(r.light.dark, [239, 0, 0], 5) && near(r.light.red, red), 'a pass on light, twice: four times the light, before the screen\'s curve: ' + all(r.light));
    if (process.env.CLARITY_E2E_SHOW) console.log('lens: mirror', all(r.mirror), 'smear', all(r.smear), 'things', all(r.things));
    // reflections: a post, red below and green above, on a black floor
    const mr = r.mirror, redish = (c) => c[0] >= 200 && c[1] < 40, greenish = (c) => c[1] >= 200 && c[0] < 40, unlit = (c) => c[0] + c[1] + c[2] < 12;
    assert(mr.where.aside[0] < 128 && ['red', 'green', 'edge', 'aside'].every((k) => unlit(mr.plain[k])) && near(mr.plain.post, [255, 0, 0]), 'with no reflections the floor is black: ' + all(mr.plain));
    assert(redish(mr.floor.red) && greenish(mr.floor.green) && greenish(mr.floor.edge) && unlit(mr.floor.aside) && near(mr.floor.post, [255, 0, 0]), 'a floor that mirrors shows the post standing on its head, each part where a mirror would show it: its red foot nearest, its green top further out; nothing where the ray meets nothing; and the post itself is as it was: ' + all(mr.floor));
    assert(redish(mr.every.red) && greenish(mr.every.green) && unlit(mr.nothing.red) && unlit(mr.nothing.green), 'no surface named: every surface mirrors; an empty list: none does: ' + all([mr.every, mr.nothing]));
    assert(mr.water.red[0] > 50 && mr.water.red[0] < 150 && mr.water.green[1] > 40 && mr.water.green[1] < 130 && mr.water.red[0] > mr.water.green[1], 'as water does: a part of the light, more of it the flatter the surface is looked along: ' + all(mr.water));
    assert(near(mr.half.red, [188, 0, 0], 6) && near(mr.half.green, [0, 188, 0], 6), 'at half the strength, half the light: ' + all(mr.half));
    assert(mr.rough.edge[0] > 40 && mr.rough.edge[1] > 100 && redish(mr.rough.red), 'a rough floor shows it blurred: both colours at the line between them: ' + all(mr.rough));
    // the blur of a moving eye: a bar that is 18 pixels wide and moves ten and a half between two pictures
    const sm = r.smear;
    assert(sm.still.between <= 2 && sm.none.between <= 2 && sm.still.white >= 16, 'an eye that stays, or no strength: the bar is sharp: ' + all([sm.still, sm.none]));
    assert(sm.moved.between >= 7 && sm.moved.between <= 13, `the eye steps aside: the bar is smeared along its way, about five pixels in from each edge: ${sm.moved.between} pixels are neither black nor white`);
    assert(sm.half.between >= 3 && sm.half.between < sm.moved.between && sm.held.between >= 1 && sm.held.between < sm.half.between, 'half the strength: about half as far; and never further than is allowed: ' + all([sm.half, sm.held]));
    // things that move by themselves
    const th = r.things;
    assert(th.blind.moves <= 2 && th.blind.stays <= 2, 'a bar that steps aside before an eye that stays: without `objects` nothing knows it moved, and it is sharp: ' + all(th.blind));
    assert(th.seen.moves >= 5 && th.seen.moves <= 13 && th.seen.stays <= 2, 'with objects: true the bar that moved is smeared along its way, and the bar beside it, which did not, is sharp: ' + all(th.seen));
    assert(th.half.moves >= 2 && th.half.moves < th.seen.moves && th.still.moves <= 2 && th.still.stays <= 2, 'half the strength: about half as far; nothing moved: nothing smeared: ' + all([th.half, th.still]));
    assert(th.eye.stays >= 3 && th.eye.moves >= 5, 'the eye\'s own movement is still known: both bars smeared when only the eye steps aside: ' + all(th.eye));
    assert(th.with.moves <= 3 && th.with.stays >= 3, 'the eye steps aside with the bar: the bar, still in the picture, is sharp, and the one left behind is smeared: ' + all(th.with));
    // everything at once
    assert(r.all.lit > 12000 && r.all.box[0] > 150 && r.all.box[0] > r.all.box[1] && r.all.box[1] > r.all.box[2], 'all of them with the glow and the film curve, through two changes of size: a picture: ' + all(r.all));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Shapes and lines: the newer shapes cover what their formulas say and are closed, lines have a width, round corners and dashes, sprites face the eye, and a plane cuts a surface open', async () => {
  const dir = await buildPage('shape-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/shape-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__shape, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__shape), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    const about = (got, want, part = 0.03) => Math.abs(got - want) <= Math.max(3, want * part), same = (pair, part = 0.01) => about(pair[0], pair[1], part);
    const U = 1024;                                        // pixels to a square unit
    // shapes
    const s = r.shapes;
    assert(about(s.disc, Math.PI * U) && about(s.ring, Math.PI * 0.75 * U) && about(s.half, Math.PI / 2 * U) && s.discBack === 0 && s.flat === 0, 'a disc, a ring and half a disc cover what they should; flat shapes have one face, and laid on the ground one is seen edge-on: ' + all(s));
    assert(about(s.capsule[0], (1 + Math.PI * 0.25) * U) && same(s.capsule), 'a capsule: a square and a circle\'s worth, the same from behind: ' + all(s.capsule));
    assert(same(s.tetra) && same(s.icosa) && same(s.dodeca) && s.tetra[0] > 800 && s.dodeca[0] > s.icosa[0] * 0.9, 'the regular solids are closed: ' + all([s.tetra, s.icosa, s.dodeca]));
    assert(same(s.knot) && s.knot[0] > 2000 && same(s.pipe) && s.pipe[0] > 600 && same(s.curved) && s.curved[0] > 1000, 'a knot, a pipe through points and a tapering pipe along a curve are closed: ' + all([s.knot, s.pipe, s.curved]));
    assert(about(s.holed, 3 * U, 0.01) && s.holeMiddle[0] === 0 && s.holeEdge[0] > 200 && same(s.pushed) && about(s.pushed[0], 3 * U, 0.01) && s.pushedMiddle[0] === 0, 'an outline with a hole, flat and pushed out: the hole is open, the rest is whole, from both sides: ' + all([s.holed, s.pushed]));
    assert(about(s.L, 1.25 * U, 0.01) && s.L === s.Lturned, 'an outline that turns inwards, given in either direction: ' + all([s.L, s.Lturned]));
    // edges cut back
    const v = r.bevel;
    assert(v.square[0] === v.square[1] && v.square[1] === v.square[2], 'square edges: the front is one face, lit alike: ' + all(v.square));
    assert(v.cut[0] > v.cut[1] + 30 && v.cut[1] === v.square[1] && v.cut[2] < 10, 'edges cut back: the band turned to the lamp is brighter than the front, the one turned away is dark: ' + all(v.cut));
    assert(v.round[0] > v.round[1] && v.round[1] > v.round[2] && v.round[2] > v.round[3] && v.round[3] === v.square[1], 'rounded: brighter band by band towards the edge: ' + all(v.round));
    assert(v.covers[0] === 4 * U && v.covers[1] === v.covers[0] && v.covers[2] === v.covers[0], 'and it is no bigger or smaller for it, from the front or from behind: ' + all(v.covers));
    assert(v.holed.closed && about(v.holed.covers[0], 3 * U, 0.01) && v.holed.covers[0] === v.holed.covers[1] && v.holed.middle === 0, 'with a hole: closed, and the hole as wide as it was: ' + all(v.holed));
    // a letter of the browser's own font as a solid
    const o = v.letter, oc = v.letterCut;
    assert(o.closed && o.triangles > 100 && o.covers[0] > 1500 && same(o.covers) && o.middle === 0 && o.stroke > 127, 'a letter as a solid: closed, the same from behind, its middle open: ' + all(o));
    assert(Math.abs(o.box[2] - 0.5) < 1e-6 && o.box[1] > 1.2 && o.box[1] < 2.6 && o.edge === o.face, 'as deep as asked, as tall as the font makes it, its front one flat face: ' + all(o));
    assert(oc.closed && oc.triangles > o.triangles * 2 && same(oc.covers) && oc.covers[0] === o.covers[0] && oc.middle === 0 && all(oc.box) === all(o.box), 'with its edges cut back: closed, no bigger: ' + all(oc));
    assert(oc.edge > oc.face + 20 && oc.face === o.face, 'and the edge turned to the lamp catches it: ' + all([oc.edge, oc.face]));
    // lines
    const l = r.lines, red = (c) => c[0] > 200 && c[1] < 60, dark = (c) => c[0] + c[1] + c[2] < 30;
    assert(Math.abs(l.high - 8) <= 1 && Math.abs(l.long - 72) <= 2, 'a line eight pixels wide is eight pixels wide, and as long as it is plus its round ends: ' + all([l.high, l.long]));
    assert(Math.abs(l.worldHigh - 16) <= 1, 'half a unit wide in the scene\'s units: sixteen pixels here: ' + l.worldHigh);
    assert(l.dashes === 4 && Math.abs(l.dashLit - 32) <= 2 && Math.abs(l.firstDash - 32) <= 1 && Math.abs(l.slidFirst - 40) <= 1, 'dashes: four of a quarter unit along two units, starting where the line starts; slid along by an offset: ' + all([l.dashes, l.dashLit, l.firstDash, l.slidFirst]));
    assert(red(l.cornerIn) && red(l.cornerNear) && dark(l.cornerFar), 'a corner is round: filled near the point, empty beyond the width: ' + all([l.cornerIn, l.cornerNear, l.cornerFar]));
    assert(l.closed > l.open * 1.3 && !dark(l.diagonal) && dark(l.diagonalOpen), 'closed: the last point joins the first: ' + all([l.closed, l.open]));
    assert(l.pairs[0] === 2 && l.pairs[1] > 400 && l.curve > 400 && l.edges > 700 && dark(l.edgeMiddle) && !dark(l.edgeCorner), 'pairs of points as stretches of their own, a curve, and the edges of a box: ' + all([l.pairs, l.curve, l.edges]));
    assert(l.changed[0][1] > 200 && l.changed[0][0] < 180 && dark(l.changed[1]) && Math.abs(l.changed[2] - 4) <= 1, 'set(): fewer points, another colour, another width: ' + all(l.changed));
    assert(l.upper === 0 && l.lower > 100, 'a line that runs behind the eye is drawn as far as the eye and nowhere else: ' + all([l.upper, l.lower]));
    assert(Math.abs(l.away[0] - l.away[1]) <= 1 && l.awayWorld[0] > l.awayWorld[1] * 2, 'in pixels it is as wide far away as near; in the scene\'s units it thins with distance: ' + all([l.away, l.awayWorld]));
    // sprites
    const p = r.sprites;
    assert(about(p.front, U, 0.01) && p.side === p.front && p.above === p.front, 'a sprite faces the eye from the front, the side and above: ' + all([p.front, p.side, p.above]));
    assert(about(p.wide, U, 0.01) && about(p.scaled, 2 * U, 0.01), 'a size of two numbers, and the node\'s own scale: ' + all([p.wide, p.scaled]));
    assert(about(p.marker[0], U, 0.04) && about(p.marker[1], U, 0.04) && about(p.marker[2], U, 0.04) && p.shrinks[0] > p.shrinks[1] * 8, 'not attenuated it is the same part of the picture near, far and without perspective; otherwise it shrinks: ' + all([p.marker, p.shrinks]));
    assert(red(p.footed[0]) && dark(p.footed[1]), 'center: [0.5, 0] stands it on the node: ' + all(p.footed));
    const q = p.picture;
    assert(red(q.topLeft) && q.topRight[2] > 200 && q.topRight[0] < 40 && q.bottomLeft[1] > 200 && dark(q.bottomRight), 'a picture is the right way up and round, and clear where it is clear: ' + all(q));
    assert(p.turnedTopLeft[2] > 200 && red(p.turnedBottomLeft), 'turned a quarter, counter-clockwise: ' + all([p.turnedTopLeft, p.turnedBottomLeft]));
    assert(Math.abs(p.half[0] - 125) <= 8 && p.cutHides[0][0] > 200 && p.cutHides[0][1] > 200 && red(p.cutHides[1]) && dark(p.cut), 'half as solid shows half; with a cut-off the clear part shows what is behind: ' + all([p.half, p.cutHides]));
    // a surface cut open
    const c = r.cut;
    eq(all(c.first), '[false,true]', 'a plane keeps one side'); eq(all(c.moved), '[true,false]', 'moved later, the other');
    eq(all(c.byPoint), '[false,true]', 'a plane given by a point and a direction');
    eq(all(c.two), '[true,false,false]', 'two planes keep what both keep'); eq(all(c.fewer), '[true,false]', 'fewer planes later: the rest cut nothing');
    eq(all(c.standard), '[false,true]', 'a lit surface is cut too');
    assert(about(c.cutLit, c.whole / 2, 0.01), 'half the box is left: ' + all([c.cutLit, c.whole]));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Culling: of four thousand copies only those in the picture are drawn, and with WebGPU not those a wall hides; the picture is the same to the pixel, and the count is the GPU\'s own', async () => {
  const dir = await buildPage('cull-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/cull-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__cull, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__cull), all = (x) => JSON.stringify(x), near = (a, b) => Math.abs(a - b) <= 2;
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    assert(r.copies === 4096 && r.plain.yellow > 1000 && r.inside > 800 && r.inside < 2000, 'the scene as it is: ' + all([r.plain, r.inside]));
    assert(near(r.framed.drawn, r.inside) && r.framed.differs === 0 && r.framed.count === 4096, 'only the copies in the picture are drawn (as many as the same test counts here), and the picture is the same to the pixel: ' + all([r.framed, r.inside]));
    if (gpu) {
      assert(r.hidden.ready && r.hidden.drawn < r.inside - 300 && r.hidden.drawn >= r.insideRight && r.hidden.differs === 0, 'what the wall hides is not drawn either: hundreds fewer, none of the ones beside the wall missing, the same picture: ' + all([r.hidden, r.inside, r.insideRight]));
      assert(r.named.drawn < r.inside - 300 && r.named.drawn >= r.insideRight && r.named.differs === 0, 'the wall named as the one thing that hides: ' + all(r.named));
    } else {
      assert(!r.hidden.ready && r.hidden.drawn === r.framed.drawn && r.hidden.differs === 0 && r.named.drawn === r.framed.drawn, 'with WebGL2 nothing is taken as hidden: ' + all([r.hidden, r.named]));
    }
    assert(near(r.open.drawn, r.inside) && r.open.yellow > r.plain.yellow, 'with the wall gone nothing hides anything: ' + all(r.open));
    assert(r.twice.first === 0 && near(r.twice.second, r.twice.secondInside) && r.twice.second !== r.inside, 'two eyes in one frame: the picture of the first is whole, the count is the second\'s: ' + all(r.twice));
    assert(r.away.drawn === 0 && r.away.yellow === 0 && r.moved.drawn === 0, 'an eye that looks elsewhere, or the mesh moved far aside: none drawn: ' + all([r.away, r.moved]));
    assert(r.after.differs === 0 && r.after.layers === 1 && r.after.children === 0, 'disposed: the node is as it was: ' + all(r.after));
    assert(r.indexed.drawn === 2 && r.indexed.differs === 0 && r.indexed.yellow > 5000, 'a shape with an index, and a copy large enough to reach into the picture from outside it: ' + all(r.indexed));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Reversed depth: two walls half a metre apart four kilometres away, the near plane five centimetres from the eye: ordinary depth lets the far one through, reversed depth does not; a far plane at Infinity draws a wall ten thousand kilometres away; and a pass of the lens reads the same distances back either way', async () => {
  const dir = await buildPage('depth-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/depth-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__depth, null, { timeout: 120000 });
    const r = await page.evaluate(() => window.__depth), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    console.log(`      \x1b[90m${r.backend}: ordinary depth ${r.plain.blue} pixels of the far wall show through, reversed ${r.reversed.blue}; reversed depth here: ${r.can}\x1b[0m`);
    assert(r.can, 'this browser can reverse depth (WebGPU, or WebGL2 with EXT_clip_control)');
    assert(r.plain.blue > 2000, 'with ordinary depth the far wall fights its way through: ' + all(r.plain));
    assert(r.reversed.blue === 0 && r.reversed.red > 39000, 'with reversed depth the near wall is whole: ' + all(r.reversed));
    assert(r.infinite.blue === 0 && r.infinite.red > 39000, 'a far plane at Infinity: the wall ten thousand kilometres away is there and whole: ' + all(r.infinite));
    for (const k of ['readPlain', 'readReversed']) {
      const x = r[k];
      assert(Math.abs(x.left - 10) < 0.02 && Math.abs(x.right - 37.25) < 0.02 && x.sky === 'sky', `the lens's depth read back as distances (${k}): ` + all(x));
    }
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Baked light: a floor and a box baked in the page and drawn with their lightmaps: the open floor is lit, the box\'s shadow lies on it; moving the sun leaves the baked floor as it was while a mesh that was not baked follows the sun', async () => {
  const dir = await buildPage('bake-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/bake-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__bake, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__bake), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    console.log(`      \x1b[90mbaked ${r.stats.texels} texels of ${r.stats.meshes} meshes in ${r.ms} ms\x1b[0m`);
    assert(r.open > 450 && r.shadow < r.open * 0.6 && r.shadow > 20, 'the open floor is lit and the shadow of the box lies on it: ' + all(r));
    assert(Math.abs(r.openAfter - r.open) <= 3 && Math.abs(r.shadowAfter - r.shadow) <= 3, 'the sun moved: the baked floor is as it was: ' + all(r));
    assert(r.ballTopAfter < r.ballTop - 60, 'and the thing that was not baked follows the sun: ' + all(r));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Virtual geometry: a mesh of two hundred thousand triangles is drawn with a few thousand from where the eye is, fewer the further away, with no holes and nearly the same picture; the GPU chooses the same clusters the page would; and packed into a file it is fetched piece by piece as the eye needs it, whole at every moment', async () => {
  const dir = await buildPage('virtual-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/virtual-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 400, height: 400 });
    await page.waitForFunction(() => window.__virtual, null, { timeout: 300000 });
    const r = await page.evaluate(() => window.__virtual), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    assert(r.triangles === 204020 && r.corners === 102012 && r.levels[0] === r.triangles && r.levels[r.levels.length - 1] <= 192 && r.built < 60000, 'cut into clusters in the page, level over level down to one cluster: ' + all([r.levels, r.built]));
    console.log(`      \x1b[90m${r.triangles} triangles cut into ${r.clusters} clusters in ${r.built} ms; drawn from 3, 8, 24 and 80 away: ${r.views.slice(1).map((v) => v.drawn).join(', ')}\x1b[0m`);
    const v = r.views;
    assert(v[0].drawn < v[0].asked && v[0].drawn > 5000 && v[0].holes + v[0].extra === 0 && v[0].mean < 2, 'close up, with most of it outside the picture: the clusters that are in it, and the picture the mesh itself gives: ' + all(v[0]));
    for (let k = 1; k < v.length; k++) {
      const x = v[k];
      assert(Math.abs(x.drawn - x.asked) <= x.asked * 0.02, `from ${x.distance} away the GPU draws the clusters the question chooses: ` + all(x));
      assert(x.drawn < v[k - 1].asked, 'fewer triangles from further away: ' + all(v.map((y) => y.drawn)));
      assert(x.holes + x.extra <= x.covered * 0.015 + 12, `from ${x.distance} away the outline is the mesh's own to a pixel: ` + all(x));
      assert(x.mean < (x.distance <= 8 ? 4 : x.distance <= 24 ? 12 : 30), `and its shading within a few levels of 255: ` + all(x));
    }
    assert(v[1].drawn < r.triangles * 0.2 && v[4].drawn < r.triangles * 0.005, 'filling most of the picture it takes an eighth of its triangles; a few pixels wide, a few hundred: ' + all([v[1].drawn, v[4].drawn]));
    assert(r.loose.drawn < v[1].drawn * 0.6 && r.tight.drawn > v[1].drawn * 1.5, 'more error allowed, fewer triangles; less, more: ' + all([r.loose.drawn, v[1].drawn, r.tight.drawn]));
    assert(r.aside.drawn < v[0].drawn && r.aside.drawn > 0 && r.away === 0, 'half of it out of the picture: fewer; looking away: none: ' + all([r.aside.drawn, r.away]));
    assert(Math.abs(r.moved - v[1].drawn) < v[1].drawn * 0.15, 'moved, turned and made twice as large, seen from twice as far: about as many: ' + all([r.moved, v[1].drawn]));
    assert(r.flat.drawn > r.flatFar * 4 && r.flat.holes + r.flat.extra <= r.flat.covered * 0.02, 'a camera with no perspective: by how large the picture draws it: ' + all([r.flat, r.flatFar]));
    // the same mesh from a file, piece by piece
    const sm = r.stream;
    if (process.env.CLARITY_E2E_SHOW) console.log('stream', all(sm));
    console.log(`      \x1b[90mpacked into ${Math.round(sm.file / 1024)} KB in ${sm.packed} ms, ${sm.pages} pages; fetched from 80, 8 and 1.6 away: ${[sm.far, sm.mid, sm.near].map((x) => Math.round(x.bytes / 1024) + ' KB').join(', ')}\x1b[0m`);
    assert(sm.first.requests <= 2 && sm.first.loaded === 1 && sm.first.bytes < sm.file * 0.05, 'the head and the coarsest clusters come in two requests at most, a small part of the file: ' + all(sm.first));
    for (const x of [sm.far, sm.mid, sm.near]) {
      assert(x.early.holes + x.early.extra <= x.early.covered * 0.1 + 12 && x.early.drawn > 0, `from ${x.distance} away, before the pages it asks for have come, the mesh is drawn with what is here (${x.early.drawn} triangles), coarser and all of it: its outline is the mesh's own to a tenth: ` + all(x.early));
      assert(x.drawn === x.want && x.holes + x.extra <= x.covered * 0.002 + 2 && x.mean < 0.5, `and when they have come it is the picture the mesh in memory gives, triangle for triangle: ` + all(x));
    }
    assert(sm.far.bytes < sm.file * 0.1 && sm.mid.bytes < sm.file * 0.6 && sm.near.bytes > sm.mid.bytes && sm.near.bytes < sm.file && sm.far.early.drawn < sm.near.drawn, 'from far a tenth of the file is enough; nearer, more of it; never what the eye does not need: ' + all([sm.far.bytes, sm.mid.bytes, sm.near.bytes, sm.file]));
    assert(sm.all.loaded === sm.pages && sm.all.bytes === sm.file, 'whole(): all of it: ' + all(sm.all));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Controls: a camera with no perspective keeps things their size and follows the wheel; a real mouse drags a map by the ground and zooms to the pointer; real keys walk and fly the way the camera looks', async () => {
  const dir = await buildPage('controls-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/controls-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 360, height: 340 });
    await page.waitForFunction(() => window.__ctl, null, { timeout: 120000 });
    const first = await page.evaluate(() => ({ error: window.__ctl.error, backend: window.__ctl.backend })), all = (x) => JSON.stringify(x);
    assert(!first.error, 'the bench ran: ' + first.error);
    eq(first.backend, gpu ? 'webgpu' : 'webgl2');
    const call = (name, ...args) => page.evaluate(([n, a]) => window.__ctl[n](...a), [name, args]);
    const frames = (n = 3) => page.evaluate((k) => new Promise((done) => { const step = () => (k-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
    const closeTo = (a, b, by) => a.every((v, i) => Math.abs(v - b[i]) <= by);
    // no perspective: the box is as wide at thirty units as at ten
    const o = await call('ortho');
    assert(o.near > 70 && Math.abs(o.far / o.near - 0.5) < 0.06, 'with perspective the box is half as wide from twice as far: ' + all(o));
    assert(Math.abs(o.flatNear - 75) <= 2 && Math.abs(o.flatFar - 75) <= 2, 'with none it is 75 pixels (two units of a picture eight wide) from ten units and from thirty: ' + all(o));
    assert(Math.abs(o.larger - 150) <= 2 && o.aslant > o.larger * 1.2 && Math.abs(o.back - o.far) <= 2, 'a smaller height shows it larger; from a corner it is drawn as it should be; let go, perspective again: ' + all(o));
    // an orbit control beside it: the wheel makes the picture larger
    await call('use', 'orbit');
    const w0 = await call('width');
    assert(Math.abs(w0 - 300 / (10 * Math.tan(20 * Math.PI / 180))) <= 2, 'following the control, two units at the target are as wide as perspective would show them there (82 pixels; the box\'s near face, a unit closer, was ' + o.near + '): ' + w0);
    await page.mouse.move(150, 150); await page.mouse.wheel(0, -400); await frames();
    const w1 = await call('width'), s1 = await call('state');
    assert(s1.flat && w1 > w0 * 1.35 && Math.abs(w1 / w0 - 10 / s1.distance) < 0.08, 'the wheel comes closer and the picture grows by as much: ' + all([w0, w1, s1.distance]));
    // over a map: the ground goes with the mouse
    await call('use', 'map');
    const held = await call('under', 200, 180);
    await page.mouse.move(200, 180); await page.mouse.down(); await page.mouse.move(160, 200, { steps: 4 }); await page.mouse.move(120, 220, { steps: 4 }); await page.mouse.up(); await frames();
    const after = await call('shown', held), m1 = await call('state');
    assert(closeTo(after, [120, 220], 1.5), 'the point of the ground taken hold of is under the mouse where it was let go: ' + all(after));
    const spot = await call('under', 220, 100);
    await page.mouse.move(220, 100); await page.mouse.wheel(0, -300); await frames();
    const m2 = await call('state'), still = await call('shown', spot);
    assert(m2.distance < m1.distance * 0.8 && closeTo(still, [220, 100], 2), 'the wheel comes closer to where the mouse is: that ground stays under it: ' + all([m1.distance, m2.distance, still]));
    await page.mouse.move(150, 150); await page.mouse.down({ button: 'right' }); await page.mouse.move(200, 150, { steps: 5 }); await page.mouse.up({ button: 'right' }); await frames();
    const m3 = await call('state');
    assert(Math.abs(m3.azimuth - (m2.azimuth - 2 * Math.PI * 50 / 300)) < 0.02 && closeTo(m3.target, m2.target, 1e-6), 'a right-drag turns it about the middle of the picture: ' + all([m2.azimuth, m3.azimuth]));
    await page.keyboard.press('ArrowUp'); await frames();
    const m4 = await call('state');
    assert(m4.focused && Math.hypot(m4.target[0] - m3.target[0], m4.target[2] - m3.target[2]) > 0.5, 'the canvas has the keyboard after a press, and an arrow slides the ground: ' + all([m3.target, m4.target]));
    // on foot
    await call('use', 'walk');
    await page.mouse.click(150, 150);
    const speedOf = async (key, more) => { const a = await call('state'); if (more) await page.keyboard.down(more); await page.keyboard.down(key); await page.waitForTimeout(350); const b = await call('state'); await page.keyboard.up(key); if (more) await page.keyboard.up(more); await frames(); return { by: [b.at[0] - a.at[0], b.at[1] - a.at[1], b.at[2] - a.at[2]], speed: Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1], b.at[2] - a.at[2]) / ((b.now - a.now) / 1000) }; };
    const f1 = await speedOf('KeyW');
    assert(f1.by[2] < -0.6 && Math.abs(f1.by[0]) < 0.01 && Math.abs(f1.by[1]) < 1e-6 && Math.abs(f1.speed - 4) < 1.2, 'W walks forward along the ground at four units a second: ' + all(f1));
    assert(!(await call('state')).moving, 'the key let go, it stands');
    await page.mouse.move(100, 150); await page.mouse.down(); await page.mouse.move(250, 150, { steps: 6 }); await page.mouse.up(); await frames();
    const turned = await call('state');
    assert(Math.abs(turned.yaw + Math.PI / 2) < 0.02, 'a drag across half the picture looks a quarter turn to the right: ' + turned.yaw);
    const f2 = await speedOf('KeyW', 'Shift');
    assert(f2.by[0] > 1.5 && Math.abs(f2.by[2]) < 0.02 && Math.abs(f2.speed - 10) < 3, 'forward is now to the right, and Shift runs: ' + all(f2));
    const f3 = await speedOf('KeyA');
    assert(f3.by[2] < -0.6 && Math.abs(f3.by[0]) < 0.02, 'A steps to its left: ' + all(f3));
    // in flight
    await call('use', 'fly');
    await page.mouse.move(150, 100); await page.mouse.down(); await page.mouse.move(150, 175, { steps: 5 }); await page.mouse.up(); await frames();
    const down = await call('state');
    assert(Math.abs(down.pitch + Math.PI / 4) < 0.02, 'a drag down looks down: ' + down.pitch);
    const f4 = await speedOf('KeyW'), f5 = await speedOf('Space');
    assert(f4.by[1] < -0.8 && f4.by[2] < -0.8 && Math.abs(f4.speed - 6) < 1.8 && f5.by[1] > 1 && Math.abs(f5.by[2]) < 0.02, 'W flies the way it looks, down and forward; Space rises: ' + all([f4, f5]));
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
  } finally { server.close(); }
});

test('Handle: arrows, rings and sticks drawn over a thing move, turn and scale it under a real mouse while the camera control stays still; a thing is dragged across the ground; axes, a grid, a box round a thing and a camera\'s view are drawn', async () => {
  const dir = await buildPage('handle-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/handle-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 360, height: 340 });
    await page.waitForFunction(() => window.__hn, null, { timeout: 120000 });
    const first = await page.evaluate(() => ({ error: window.__hn.error, backend: window.__hn.backend })), all = (x) => JSON.stringify(x);
    assert(!first.error, 'the bench ran: ' + first.error);
    eq(first.backend, gpu ? 'webgpu' : 'webgl2');
    const call = (name, ...args) => page.evaluate(([n, a]) => window.__hn[n](...a), [name, args]);
    const frames = (n = 3) => page.evaluate((k) => new Promise((done) => { const step = () => (k-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
    const UNIT = 300 / (20 * Math.tan(20 * Math.PI / 180)), red = (c) => c[0] > 180 && c[1] < 140 && c[2] < 150, like = (c, w, by = 60) => c.every((v, k) => Math.abs(v - w[k]) <= by);
    const pull = async (from, to, steps = 6) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); await page.mouse.move(to[0], to[1], { steps }); await page.mouse.up(); await frames(); };
    // ── the arrows: a white box two wide at x = −1, the handle on its middle, sixty pixels long ──
    await call('use', 'handle');
    const o = await call('where', [-1, 0, 0]), w0 = await call('white');
    assert(red(await call('pixel', o[0] + 20, o[1], 1)), 'the x arrow is red, and drawn over the box it starts inside of: ' + all(await call('pixel', o[0] + 20, o[1], 1)));
    assert(like(await call('pixel', o[0], o[1] - 30, 1), [79, 211, 90]) && like(await call('pixel', o[0] - 40, o[1] - 12), [226, 226, 226], 12), 'the y arrow is green; beside the arrows the box is its own white: ' + all([await call('pixel', o[0], o[1] - 30, 1), await call('pixel', o[0] - 40, o[1] - 12)]));
    await page.mouse.move(o[0] + 30, o[1] + 1); await frames();
    const hover = await call('state');
    assert(hover.over === 0 && hover.cursor === 'grab' && like(await call('pixel', o[0] + 20, o[1], 1), [255, 226, 74]), 'the mouse over it: it is found, the cursor says so, and it is drawn in the colour of what is held: ' + all(hover));
    await pull([o[0] + 30, o[1] + 1], [o[0] + 30 + 60, o[1] + 1]);
    const moved = await call('state'), w1 = await call('white');
    assert(Math.abs(moved.at[0] - (-1 + 60 / UNIT)) < 0.03 && moved.at[1] === 0 && moved.heard === 'start,end', 'dragged sixty pixels along it: the box is that much further along x: ' + all(moved));
    assert(Math.abs(w1.left - w0.left - 60 * 10 / 9.5) <= 2 && moved.azimuth === 0, 'in the picture too (its near face, half a unit closer, by 63 pixels), and the orbit control did not turn meanwhile: ' + all([w0.left, w1.left, moved.azimuth]));
    await pull([30, 260], [80, 260]);
    const turned = await call('state');
    assert(Math.abs(turned.azimuth + 2 * Math.PI * 50 / 300) < 0.02 && Math.abs(turned.at[0] - moved.at[0]) < 1e-9, 'a drag beside the handle is the camera\'s: it turns, the box stays: ' + turned.azimuth);
    // ── the rings ──
    await call('use', 'handle'); await call('set', 'mode', 'turn');
    const c = await call('where', [-1, 0, 0]), on = (deg, k = 1) => [c[0] + Math.cos(deg * Math.PI / 180) * 54 * k, c[1] - Math.sin(deg * Math.PI / 180) * 54 * k];
    assert(like(await call('pixel', ...on(45), 2), [74, 140, 255], 70), 'the ring about z, facing the camera, is blue: ' + all(await call('pixel', ...on(45), 2)));
    const flatBox = await call('white');
    await pull(on(30), on(120), 12);
    const quarter = await call('state'), upright = await call('white');
    assert(Math.abs(quarter.world[1] - 1) < 0.02 && Math.abs(quarter.world[0]) < 0.03, 'taken a quarter of the way round: the box\'s own x points up: ' + all(quarter.world.slice(0, 3)));
    assert(flatBox.wide > flatBox.high * 1.6 && upright.high > upright.wide * 1.6, 'and in the picture what lay flat stands up: ' + all([flatBox, upright]));
    // ── the sticks ──
    await call('use', 'handle'); await call('set', 'mode', 'scale');
    const before = await call('white');
    await pull([o[0] + 30, o[1]], [o[0] + 60, o[1]]);
    const scaled = await call('state'), after = await call('white');
    assert(Math.abs(scaled.scale[0] - 2) < 0.08 && scaled.scale[1] === 1, 'taken twice as far out along x: twice as wide: ' + all(scaled.scale));
    assert(Math.abs(after.wide / before.wide - 2) < 0.1 && Math.abs(after.high - before.high) <= 1, 'in the picture too: ' + all([before, after]));
    await pull([o[0], o[1]], [o[0], o[1] - 69.3]);
    const whole = await call('state');
    assert(Math.abs(whole.scale[1] - 2) < 0.06 && Math.abs(whole.scale[0] / scaled.scale[0] - 2) < 0.06, 'the block in the middle, dragged up: all three by the same: ' + all(whole.scale));
    // ── a thing dragged across the ground ──
    await call('use', 'drag');
    const top = await call('where', [0.3, 1, 0.2]), grabbed = await call('under', top[0], top[1]);
    await pull(top, [top[0] + 70, top[1] - 40], 8);
    const dragged = await call('state'), nowUnder = await call('under', top[0] + 70, top[1] - 40);
    assert(dragged.heard === 'start,end' && dragged.azimuth === 0 && dragged.at[1] === 0.5, 'taken by its top and dragged: it kept its height and the camera stayed: ' + all(dragged));
    assert(Math.abs((nowUnder[0] - grabbed[0]) - dragged.at[0]) < 0.03 && Math.abs((nowUnder[2] - grabbed[2]) - dragged.at[2]) < 0.03, 'the point taken hold of is still under the mouse: ' + all([grabbed, nowUnder, dragged.at]));
    await pull([20, 30], [70, 30]);
    assert(Math.abs((await call('state')).azimuth) > 0.5, 'a drag on the ground beside it is the camera\'s');
    // ── things drawn to see what is there ──
    await call('use', 'helpers');
    const at = async (p, round = 2) => call('pixel', ...(await call('where', p)), round);
    assert(red(await at([1.5, 0, 0])) && like(await at([0, 1.6, 0]), [79, 211, 90], 70) && like(await at([0, 0, 1.5]), [74, 140, 255], 70), 'the three directions: x red, y green, z blue: ' + all([await at([1.5, 0, 0]), await at([0, 1.6, 0]), await at([0, 0, 1.5])]));
    assert(like(await at([3, 0, 2.5]), [90, 96, 114], 45) && like(await at([-2.5, 0, 0]), [154, 162, 184], 45) && like(await at([2.5, 0, 2.5], 0), [0, 0, 0], 12), 'a grid on the ground, its middle lines lighter, nothing between the lines: ' + all([await at([3, 0, 2.5]), await at([-2.5, 0, 0]), await at([2.5, 0, 2.5], 0)]));
    assert(like(await at([0, 1, 0.5]), [255, 210, 74], 60) && like(await at([1, 0.5, 0.5]), [255, 210, 74], 60), 'a box round the dark box, along its edges: ' + all([await at([0, 1, 0.5]), await at([1, 0.5, 0.5])]));
    const k = await page.evaluate(() => window.__hn.corners);
    assert(like(await at(k.top), [255, 157, 46], 70) && like(await at(k.far), [255, 157, 46], 70) && like(await at([-3, 1, -1], 0), [0, 0, 0], 12), 'what another camera sees, drawn as its edges: the middle of the top and of the left edge of its far side, and nothing in the middle of it: ' + all([await at(k.top), await at(k.far)]));
    // ── one handle on several things ──
    await call('use', 'several');
    const mid = await call('where', [0, 0, 0]), two0 = await call('both'), wide0 = await call('white');
    assert(Math.abs(two0.handle[0]) < 1e-6 && red(await call('pixel', mid[0] + 20, mid[1], 1)), 'two boxes, one handle, at their middle (where there is no box): ' + all(two0.handle));
    await pull([mid[0] + 30, mid[1] + 1], [mid[0] + 30 + 30, mid[1] + 1]);
    const two1 = await call('both');
    assert(Math.abs(two1.a[0] - (-1.5 + 30 / UNIT)) < 0.03 && Math.abs(two1.b[0] - (1.5 + 30 / UNIT)) < 0.03 && two1.heard === 'start2,end2', 'dragged thirty pixels along x: both went: ' + all(two1));
    await call('use', 'several'); await call('set', 'mode', 'turn');
    const ringOn = (deg) => [mid[0] + Math.cos(deg * Math.PI / 180) * 54, mid[1] - Math.sin(deg * Math.PI / 180) * 54];
    await pull(ringOn(30), ringOn(120), 12);
    const two2 = await call('both'), tall = await call('white');
    assert(Math.abs(two2.a[0]) < 0.05 && Math.abs(two2.a[1] + 1.5) < 0.05 && Math.abs(two2.b[1] - 1.5) < 0.05 && Math.abs(two2.ax[1] - 1) < 0.02, 'a quarter round their middle: side by side becomes one above the other, each turned a quarter: ' + all(two2));
    assert(wide0.wide > wide0.high * 2.5 && tall.high > tall.wide * 2.5, 'and in the picture: ' + all([wide0, tall]));
    await call('use', 'several'); await call('set', 'mode', 'scale');
    await pull([mid[0], mid[1]], [mid[0] + 69.3, mid[1]]);
    const two3 = await call('both');
    assert(Math.abs(two3.scale[0][0] - 2) < 0.06 && Math.abs(two3.scale[1][1] - 2) < 0.06 && Math.abs(two3.a[0] + 3) < 0.1 && Math.abs(two3.b[0] - 3) < 0.1, 'the block in the middle: both twice as large and twice as far from the middle: ' + all(two3));
    // ── a skeleton and the lamps, drawn to be seen ──
    await call('use', 'seen');
    const counted = await page.evaluate(() => window.__hn.seen);
    assert(counted.bones === 2 && counted.lamps === 4, 'two bones for three joints; a sun, a lamp, a cone and an area light: ' + all(counted));
    const cyan = [125, 249, 255];
    assert(like(await at([-4, 1.5, 0]), cyan, 70) && like(await at([-3.5, 2.5, 0]), cyan, 70) && like(await at([-4, 2.6, 0], 0), [0, 0, 0], 12), 'the bones: from the hips up to the spine, from there across to the head, and no line elsewhere: ' + all([await at([-4, 1.5, 0]), await at([-3.5, 2.5, 0])]));
    assert(red(await at([3, 2.5, 0])) && red(await at([3.5, 3, 0], 3)), 'the sun: red, a line from where it shines to its target, and its rays: ' + all([await at([3, 2.5, 0]), await at([3.5, 3, 0], 3)]));
    const green = (c) => c[1] > 180 && c[1] > c[0] + 50 && c[1] > c[2] + 50, blue = (c) => c[2] > 180 && c[2] > c[0] + 50 && c[2] > c[1] + 30;
    assert(green(await at([0.25, 3, 0])) && green(await at([1, 3, 0])) && like(await at([0.6, 3, 0], 0), [0, 0, 0], 12), 'a lamp: green, a small ball round it and a ring as far as it reaches: ' + all([await at([0.25, 3, 0]), await at([1, 3, 0])]));
    const edge = 4 * Math.tan(20 * Math.PI / 180);
    assert(blue(await at([-1.5 - edge / 2, 2, 0])) && blue(await at([-1.5 + edge, 0, 0], 3)), 'a cone of light: blue, its side and the ring where it ends: ' + all([await at([-1.5 - edge / 2, 2, 0]), await at([-1.5 + edge, 0, 0], 3)]));
    const amber = (c) => c[0] > 200 && c[1] > 150 && c[2] < c[1] - 40;
    assert(amber(await at([0.5, 1.25, 0])) && amber(await at([1.25, 0.75, 0])), 'an area light: round its face, in its colour: ' + all([await at([0.5, 1.25, 0]), await at([1.25, 0.75, 0])]));
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
  } finally { server.close(); }
});

test('Benchmark entry: the js-framework-benchmark entry, built from this repository, has the page and the rows the benchmark asks for, is keyed by the benchmark\'s own checks (swap, replace, remove), and its buttons do what they say', async () => {
  const entry = path.join(ROOT, 'benchmarks/js-framework-benchmark/keyed/clarity');
  const dir = await buildPage('jfb-entry', { entryPoints: [path.join(entry, 'src/main.js')] });
  // the entry's own page, with its script where its build puts it and the benchmark's stylesheet standing in
  fs.mkdirSync(path.join(dir, 'dist'), { recursive: true }); fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(path.join(dir, 'main.js'), path.join(dir, 'dist/main.js')); fs.writeFileSync(path.join(dir, 'css/currentStyle.css'), '.danger{background:#f2dede}.glyphicon{display:inline-block;width:14px;height:14px}.preloadicon{position:absolute;top:-20px;left:-20px}');
  fs.writeFileSync(path.join(dir, 'index.html'), fs.readFileSync(path.join(entry, 'index.html'), 'utf8'));
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 900, height: 700 });
    await page.waitForSelector('#run', { timeout: 30000 });
    const all = (x) => JSON.stringify(x);
    // the page: the benchmark's buttons, by their ids and their words, and its table
    const shell = await page.evaluate(() => ({ buttons: [...document.querySelectorAll('#main .jumbotron button')].map((b) => [b.id, b.className, b.type, b.textContent]), table: document.querySelector('#main .container > table').className, preload: document.querySelector('#main .container > span.preloadicon')?.getAttribute('aria-hidden'), h1: document.querySelector('h1').textContent, rows: document.querySelectorAll('tbody#tbody > tr').length }));
    eq(all(shell.buttons.map((b) => b[0])), all(['run', 'runlots', 'add', 'update', 'clear', 'swaprows']), 'the six buttons, in the benchmark\'s order');
    assert(shell.buttons.every((b) => b[1] === 'btn btn-primary btn-block' && b[2] === 'button') && all(shell.buttons.map((b) => b[3])) === all(['Create 1,000 rows', 'Create 10,000 rows', 'Append 1,000 rows', 'Update every 10th row', 'Clear', 'Swap Rows']), 'with its classes and its words: ' + all(shell.buttons));
    assert(shell.table === 'table table-hover table-striped test-data' && shell.preload === 'true' && shell.rows === 0, 'its table, the icon loaded ahead, and no rows yet: ' + all(shell));
    // the benchmark's own detector (webdriver-ts/src/isKeyed.ts): which rows are added to the table and taken from it
    await page.evaluate(() => {
      window.added = []; window.removed = [];
      const rowsIn = (list) => { let out = []; list.forEach((n) => { if (n.tagName === 'TR') { out.push(n); out = out.concat(rowsIn(n.childNodes)); } }); return out; };
      new MutationObserver((ms) => { for (const m of ms) if (m.type === 'childList') { window.added = window.added.concat(rowsIn(m.addedNodes)); window.removed = window.removed.concat(rowsIn(m.removedNodes)); } }).observe(document.querySelector('table.table'), { childList: true, attributes: true, subtree: true, characterData: true });
      window.reset = () => { window.added = []; window.removed = []; };
      window.result = () => { const fresh = new Set(window.added); for (const n of window.removed) fresh.delete(n); return { added: window.added.length, removed: window.removed.length, stored: window.removed.indexOf(window.stored) > -1, fresh: fresh.size }; };
    });
    const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30))));
    const rows = () => page.evaluate(() => [...document.querySelectorAll('tbody > tr')].map((tr) => [tr.children[0].textContent, tr.children[1].textContent, tr.className]));
    // a row's markup, read as the benchmark reads it: the thousandth row after "add"
    await page.click('#add'); await settle();
    const row = await page.evaluate(() => { const tr = document.querySelector('tbody>tr:nth-of-type(1000)'); return { tags: [...tr.querySelectorAll('*')].map((e) => e.tagName.toLowerCase()), tds: [...tr.children].map((td) => td.className), span: tr.querySelector('td:nth-of-type(3)>a>span').className, hidden: tr.querySelector('td:nth-of-type(3)>a>span').getAttribute('aria-hidden') }; });
    eq(all(row.tags), all(['td', 'td', 'a', 'td', 'a', 'span', 'td']), 'a row\'s elements, and no others');
    assert(all(row.tds) === all(['col-md-1', 'col-md-4', 'col-md-1', 'col-md-6']) && row.span === 'glyphicon glyphicon-remove' && row.hidden === 'true', 'their classes, and the icon hidden from readers: ' + all(row));
    // keyed, swap: the two rows are taken out and put back, and no row is made
    await page.evaluate(() => { window.stored = document.querySelector('tr:nth-child(2)'); window.reset(); });
    const before = await rows();
    await page.click('#swaprows'); await settle();
    const swap = await page.evaluate(() => window.result()), after = await rows();
    assert(swap.added > 0 && swap.removed > 0 && swap.fresh === 0, 'swap: rows moved, none made: ' + all(swap));
    assert(after[1][0] === before[998][0] && after[998][0] === before[1][0] && after[0][0] === before[0][0] && after[500][0] === before[500][0], 'and the second and the 999th changed places: ' + all([before[1][0], after[1][0], after[998][0]]));
    // keyed, replace: a thousand rows go and a thousand come
    await page.evaluate(() => window.reset());
    await page.click('#run'); await settle();
    const replaced = await page.evaluate(() => window.result()), fresh = await rows();
    assert(replaced.added >= 1000 && replaced.removed >= 1000 && fresh.length === 1000, 'run again: every row is another row: ' + all(replaced));
    assert(Number(fresh[0][0]) === Number(before[999][0]) + 1 && fresh.every((r, i) => Number(r[0]) === Number(fresh[0][0]) + i) && /^\w+ \w+ \w+$/.test(fresh[7][1]), 'ids go on from where they were, labels of three words: ' + all(fresh[7]));
    // keyed, remove: the row taken away is the one whose cross was clicked
    await page.evaluate(() => { window.stored = document.querySelector('tr:nth-child(2)'); window.reset(); });
    await page.click('tbody>tr:nth-of-type(2)>td:nth-of-type(3)>a>span:nth-of-type(1)'); await settle();
    const gone = await page.evaluate(() => window.result()), left = await rows();
    assert(gone.stored && gone.removed === 1 && gone.added === 0 && left.length === 999 && left[1][0] === fresh[2][0], 'remove: that row and no other: ' + all(gone));
    // the other buttons
    await page.click('#update'); await settle();
    const updated = await rows();
    assert(updated.every((r, i) => r[1].endsWith(' !!!') === (i % 10 === 0)) && updated[10][1] === left[10][1] + ' !!!', 'update: every tenth row\'s label, and no other: ' + all([updated[0][1], updated[1][1], updated[10][1]]));
    await page.click('tbody>tr:nth-of-type(5)>td:nth-of-type(2)>a'); await settle();
    const picked = await rows();
    assert(picked.filter((r) => r[2] === 'danger').length === 1 && picked[4][2] === 'danger', 'a click on a label selects that row alone');
    await page.click('tbody>tr:nth-of-type(9)>td:nth-of-type(2)>a'); await settle();
    const again = await rows();
    assert(again.filter((r) => r[2] === 'danger').length === 1 && again[8][2] === 'danger', 'and another click, another row');
    await page.click('#runlots'); await settle();
    eq((await rows()).length, 10000, 'ten thousand rows');
    await page.click('#clear'); await settle();
    eq((await rows()).length, 0, 'clear: none');
    await page.click('#run'); await page.click('#add'); await settle();
    eq((await rows()).length, 2000, 'a thousand, and a thousand more');
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
    await page.close();
  } finally { server.close(); }
});

test('Agent window: the agent\'s panel in a real browser, served by the window\'s own server: a task typed and sent, its steps shown as they happen, a question answered with a click, a step\'s output opened, a task stopped, a model and a key given in the page', async () => {
  const { startApp } = await load(path.join(ROOT, 'packages/clarity-agent/src/app.js'));
  const { runAgent, policy } = await load(path.join(ROOT, 'packages/clarity-agent/src/index.js'));
  const { compile } = await load(path.join(ROOT, 'src/index.js'));
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-agent-window-')), kept = {};
  fs.writeFileSync(path.join(project, 'notes.txt'), 'three things to do\n');
  // a stand-in for the model: it reads a file, asks to write one, and says what it did; the last task never ends by itself
  const answers = [
    { text: 'I will read the notes first.', calls: [{ id: '1', name: 'read_file', args: { path: 'notes.txt' } }] },
    { calls: [{ id: '2', name: 'write_file', args: { path: 'plan.md', content: '# Plan\n' } }] },
    { text: 'The plan is written.' },
    { slow: true },
  ];
  let turn = 0;
  const model = { chat: async ({ signal }) => { const a = answers[Math.min(turn++, answers.length - 1)]; if (a.slow) await new Promise((_, stop) => signal.addEventListener('abort', () => stop(new Error('Stopped.')))); return { text: a.text ?? '', toolCalls: a.calls ?? [], usage: { input: 1200, output: 340 } }; } };
  const make = async ({ root, mode, model: spec, ask, on, checkpoints }) => { const messages = [], pol = policy({ mode }); return { model: spec ?? 'test:stand-in', messages, policy: pol, ledger: { today: () => 0, thisMonth: () => 0 }, close: async () => {}, async run(prompt, { signal } = {}) { messages.push({ role: 'user', content: prompt }); const r = await runAgent({ provider: model, model: 'm', messages, root, policy: pol, ask, on, signal, checkpoints }); return { ...r, total: r.usage }; } }; };
  const app = await startApp({ root: project, open: false, make, clarity: { compile, runtimeDir: path.join(ROOT, 'src') }, keys: { set: (id, key) => { kept[id] = key; return 'a file'; } } });
  try {
    const { page, problems } = await openPage(app.url, { width: 420, height: 720 });
    await page.waitForSelector('.ca-panel textarea', { timeout: 30000 });
    const text = (sel) => page.evaluate((q) => [...document.querySelectorAll(q)].map((e) => e.textContent.trim()), sel);
    await page.waitForFunction((name) => document.querySelector('.ca-lead')?.textContent.includes(name), path.basename(project), { timeout: 15000 }).catch(() => {});
    assert((await text('.ca-lead'))[0].includes(path.basename(project)), 'it opens on the project, with nothing said yet: ' + await text('.ca-lead'));
    eq(await page.evaluate(() => document.querySelector('.ca-write button[type=submit]').disabled), true, 'nothing typed: nothing to send');
    // a task, sent with Enter
    await page.fill('.ca-panel textarea', 'Write a plan from my notes'); await page.keyboard.press('Enter');
    await page.waitForSelector('.ca-ask .ca-yes', { timeout: 15000 });
    eq((await text('.ca-said')).join(), 'Write a plan from my notes'); eq((await text('.ca-text'))[0], 'I will read the notes first.');
    assert((await text('.ca-question'))[0].includes('plan.md') && !fs.existsSync(path.join(project, 'plan.md')), 'it asks before it writes: ' + await text('.ca-question'));
    eq(await page.evaluate(() => [document.querySelector('.ca-panel textarea').value, !!document.querySelector('.ca-foot .ca-no')].join()), ',true', 'the field is empty again, and while it works there is Stop');
    assert((await text('.ca-ask .ca-diff .ca-add')).join('|') === '+# Plan' && (await text('.ca-ask .ca-plus'))[0] === '+1', 'and the question shows what it would write: ' + await text('.ca-ask .ca-diff'));
    // the step before it: done, and its output opens
    await page.click('button.ca-tool');
    assert((await text('.ca-out'))[0].includes('three things to do'), 'the file it read: ' + await text('.ca-out'));
    eq(await page.evaluate(() => document.querySelector('button.ca-tool').getAttribute('aria-expanded')), 'true');
    eq(await page.evaluate(() => { const card = document.querySelector('.ca-ask'); return card.parentElement.className + ' ' + getComputedStyle(card.parentElement).borderLeftWidth; }), 'ca-item ca-is-ask 0px', 'the card has its border once, not its row too');
    // allowed with a click
    await page.click('.ca-ask .ca-yes');
    await page.waitForFunction(() => [...document.querySelectorAll('.ca-note')].some((e) => /Done in 3 steps/.test(e.textContent)), null, { timeout: 15000 });
    eq(fs.readFileSync(path.join(project, 'plan.md'), 'utf8'), '# Plan\n', 'written once allowed');
    eq((await text('.ca-answered'))[0], 'Allowed'); eq((await text('.ca-text')).at(-1), 'The plan is written.');
    assert((await text('.ca-meter'))[0].includes('3.6k in') && (await text('.ca-model'))[0] === 'test:stand-in', 'what it used, and the model: ' + await text('.ca-meter'));
    // what the step changed: the file, opened to its diff; and undone with one click
    eq((await page.evaluate(() => [...document.querySelectorAll('.ca-change > span')].map((e) => e.textContent.trim()))).join(' '), 'plan.md new +1 −0', 'the step lists the file it made');
    await page.click('.ca-change');
    eq((await text('.ca-changes .ca-diff .ca-l')).join('|'), '@@ -0,0 +1 @@|+# Plan');
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('.ca-changes .ca-add')).backgroundColor !== getComputedStyle(document.querySelector('.ca-changes .ca-hunk')).backgroundColor), true, 'an added line is marked by its colour');
    await page.click('.ca-undo');
    await page.waitForFunction(() => [...document.querySelectorAll('.ca-note')].some((e) => e.textContent.trim() === 'Put back as before: plan.md'), null, { timeout: 15000 });
    assert(!fs.existsSync(path.join(project, 'plan.md')) && (await text('.ca-note')).includes('Undone.') && !(await page.$('.ca-undo')), 'undone: the file is gone again, and the step says so');
    // a task that does not end: stopped
    await page.fill('.ca-panel textarea', 'And now think for ever'); await page.click('.ca-write button[type=submit]');
    await page.waitForSelector('.ca-foot .ca-no', { timeout: 15000 }); await page.click('.ca-foot .ca-no');
    await page.waitForFunction(() => [...document.querySelectorAll('.ca-note')].some((e) => e.textContent.trim() === 'Stopped.'), null, { timeout: 15000 });
    // a model and a key, given in the page (this shell has no pickers of its own)
    await page.click('.ca-model'); await page.waitForSelector('.ca-form input[name=spec]');
    await page.fill('.ca-form input[name=spec]', 'deepseek:deepseek-chat'); await page.click('.ca-form .ca-yes');
    await page.waitForFunction(() => document.querySelector('.ca-model').textContent.trim() === 'deepseek:deepseek-chat', null, { timeout: 15000 });
    await page.evaluate(() => fetch('/say', { method: 'POST', headers: { 'x-clarity-agent': document.querySelector('meta[name="clarity-agent-token"]').content }, body: JSON.stringify({ type: 'give-key' }) }));
    await page.waitForSelector('.ca-form input[name=key]');
    eq(await page.evaluate(() => document.querySelector('.ca-form input[name=key]').type), 'password', 'a key is typed unseen');
    await page.fill('.ca-form input[name=id]', 'deepseek'); await page.fill('.ca-form input[name=key]', 'sk-stand-in'); await page.click('.ca-form .ca-yes');
    await page.waitForFunction(() => [...document.querySelectorAll('.ca-note')].some((e) => /The key for deepseek is kept/.test(e.textContent)), null, { timeout: 15000 });
    eq(JSON.stringify(kept), '{"deepseek":"sk-stand-in"}'); assert(!(await page.content()).includes('sk-stand-in'), 'and is not on the page afterwards');
    // New: nothing left
    await page.click('.ca-top .ca-quiet');
    await page.waitForFunction(() => !document.querySelector('.ca-item'), null, { timeout: 15000 });
    // it is a page a browser can install, and it loaded nothing from anywhere else
    eq(await page.evaluate(() => document.querySelector('link[rel=manifest]').getAttribute('href')), 'manifest.webmanifest');
    eq(problems.length, 0, 'no errors (the page\'s own policy refused nothing): ' + problems.join(' | '));
    await page.close();
  } finally { await app.close(); fs.rmSync(project, { recursive: true, force: true }); }
});

test('See-through: panes of glass come out the same whichever is drawn first, one pane alone is what plain blending gives, crossing panes are each in front on their own side, and solid things hide and show through as they should', async () => {
  const dir = await buildPage('through-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/through-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__through, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__through), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    assert(r.float, 'this GPU keeps light in float pictures (without them the pass stands aside)');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const is = (c, want, by = 0.012) => c.every((v, k) => Math.abs(v - want[k]) <= by);
    // plain blending: right when the further pane is drawn first, wrong the other way round
    const p = r.plain, s = r.sums;
    assert(is(p.rightOrder.red, [1, 0.5, 0.5]) && is(p.rightOrder.blue, [0.5, 0.5, 1]) && is(p.rightOrder.both, [0.5, 0.25, 0.75]), 'laid one over the other, the further first: half red over white, then half blue over that: ' + all(p.rightOrder));
    assert(is(p.wrongOrder.both, [0.75, 0.25, 0.5]) && p.rightOrder.bytes !== p.wrongOrder.bytes, 'drawn the other way round the nearer pane ends up under the further one: a different picture: ' + all(p.wrongOrder.both));
    // with the pass: the same picture either way
    assert(s.rightOrder.bytes === s.wrongOrder.bytes, 'with the pass the two orders give the same picture, to the last bit of every pixel: ' + all([s.rightOrder.bytes, s.wrongOrder.bytes]));
    assert(is(s.rightOrder.red, [1, 0.5, 0.5]) && is(s.rightOrder.blue, [0.5, 0.5, 1]) && is(s.rightOrder.wall, [1, 1, 1]), 'one pane alone is exactly what plain blending gave, and the wall beside them is untouched: ' + all(s.rightOrder));
    const both = s.rightOrder.both;
    assert(Math.abs(both[1] - 0.25) < 0.012 && Math.abs(both[0] + both[2] - 1.25) < 0.02 && both[2] > both[0] + 0.15, 'where they overlap a quarter of the wall comes through, as it should, and the nearer blue counts for more than the red: ' + all(both));
    assert(is(s.rightOrder.first.both, [0.5, 0.25, 0.75]) || is(s.rightOrder.first.both, p.rightOrder.both), 'the first picture is still the old way: things are taken over after it: ' + all(s.rightOrder.first.both));
    assert(is(r.changed.fainter, [1, 0.75, 0.75]) && is(r.changed.solid, [1, 0, 0]) && r.changed.layers === 1 && r.after.layers === 1, 'an opacity changed between pictures is there in the next; made solid it is a solid thing again; and the pass gives everything back when it ends: ' + all([r.changed, r.after]));
    // solid things
    assert(is(r.solid.front, [0, 1, 0]) && is(r.solid.behind, [0.5, 0, 0.5]) && is(r.solid.pane, [1, 0.5, 0.5]), 'a solid box in front of the pane hides it; one behind it shows through, half and half: ' + all(r.solid));
    // crossing panes
    const c = r.crossing, lean = (q) => q[0] - q[2];
    assert(Math.abs(lean(c.plain.left) - lean(c.plain.right)) < 0.02, 'plain blending draws one pane over the other on both sides of where they cross: ' + all(c.plain));
    assert(lean(c.sums.left) * lean(c.sums.right) < 0 && Math.abs(lean(c.sums.left) + lean(c.sums.right)) < 0.03 && Math.abs(lean(c.sums.left)) > 0.1, 'with the pass each is the nearer on its own side: redder on one, bluer by as much on the other: ' + all(c.sums));
    // the package's own lit material, and light that is added
    const l = r.lit;
    assert(is(l.sums.pane, l.plain.pane, 0.015) && is(l.sums.wall, l.plain.wall, 0.004) && l.plain.pane[0] > l.plain.pane[2] + 0.1, 'a lit pane of glass is the colour it was: ' + all([l.plain.pane, l.sums.pane]));
    assert(is(l.sums.glow, l.plain.glow, 0.015) && l.plain.glow[0] > l.plain.wall[0] + 0.1, 'a thing that adds light is left as it was: ' + all([l.plain.glow, l.sums.glow]));
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
  } finally { server.close(); }
});

test('Mirrors and film: a video plays on a surface frame by frame; a reflection probe looks at the scene and a mirror ball shows the red wall on its right, the blue on its left and the bright ceiling above', async () => {
  const dir = await buildPage('surface2-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/surface2-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 420, height: 300 });
    await page.waitForFunction(() => window.__s2, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__s2), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    // the video
    const v = r.video;
    assert(!v.error && v.played, 'the video played: ' + all(v));
    assert(all(v.before.size) === '[2,2]' && !v.before.ready && v.before.colour.every((c) => c < 8), 'before its first frame the texture is a small dark picture: ' + all(v.before));
    assert(all(v.red.size) === '[64,48]' && v.red.colour[0] > 235 && v.red.colour[1] < 25 && v.red.colour[2] < 25, 'playing: the texture has the video\'s size and shows its red: ' + all(v.red));
    assert(v.green.colour[1] > 235 && v.green.colour[0] < 25 && v.green.more >= 4, 'the video turns green: so does the texture, sent again frame by frame: ' + all(v.green));
    eq(v.after, 0, 'disposed, it no longer follows the video');
    // the probe
    const p = r.probe, dark = (c) => c.every((x) => x < 0.03), is = (c, w, by) => c.every((x, k) => Math.abs(x - w[k]) <= by);
    assert(dark(p.before.right) && dark(p.before.left) && dark(p.before.top) && is(p.before.wall, [1, 0, 0], 0.02), 'with no surroundings a mirror ball in a lit room mirrors nothing: ' + all(p.before));
    assert(is(p.env.right, [1, 0, 0], 0.06) && is(p.env.left, [0, 0, 1], 0.06) && is(p.env.up, [3, 3, 3], 0.2) && dark(p.env.front), 'the probe saw red of 1 to the right, blue of 1 to the left, a ceiling three times as bright as a byte holds, and nothing in front: ' + all(p.env));
    eq(p.screen, 0, 'the lights are left as they were');
    assert(p.mirror.right[0] > 0.8 && p.mirror.right[2] < 0.1 && p.mirror.left[2] > 0.8 && p.mirror.left[0] < 0.1 && p.mirror.top.every((x) => x > 0.9), 'the mirror ball shows the red wall on its right, the blue on its left, the ceiling above: ' + all(p.mirror));
    assert(p.matte.right[0] > p.matte.right[2] + 0.05 && p.matte.left[2] > p.matte.left[0] + 0.05 && p.matte.top[1] > p.matte.right[1] + 0.2, 'a matte ball is lit red from the right, blue from the left, and most from above: ' + all(p.matte));
    assert(p.rough.right[0] > 0.3 && p.rough.right[0] < p.mirror.right[0] && p.rough.right[1] > p.mirror.right[1] + 0.02, 'a rough metal ball mirrors a blurred room: the red is there, with some of the ceiling\'s light in it: ' + all(p.rough));
    assert(p.stale.right[0] > 0.8 && p.again.right[1] > 0.8 && p.again.right[0] < 0.1 && is(p.again.wall, [0, 1, 0], 0.02), 'the wall turns green: the ball still shows red until the probe looks again, then green: ' + all([p.stale.right, p.again.right]));
    assert(dark(p.gone.right) && dark(p.gone.top), 'the probe disposed: no surroundings: ' + all(p.gone));
    // a probe that looks on the GPU
    const L = p.live;
    eq(all(L.env), all({ live: true, levels: 5, rows: 32, width: 64, high: 192, defines: 'ENV,ENV_LIVE' }), 'surroundings kept on the GPU: five rows of blur and a band for the nine numbers, and the lit shaders told to read them there');
    assert(L.untouched, 'it draws nothing on the screen');
    for (const [k, by] of [['mirror', 0.1], ['matte', 0.05], ['rough', 0.1]]) for (const side of ['right', 'left', 'top']) assert(is(L[k][side], p[k][side], by), `the ${k} ball's ${side}, worked out on the GPU, is what the page worked out: ${all(L[k][side])} against ${all(p[k][side])}`);
    assert(L.stale.right[0] > 0.8 && L.again.right[1] > 0.8 && L.again.right[0] < 0.1, 'the wall turns green: the ball shows it at the probe\'s next look: ' + all([L.stale.right, L.again.right]));
    console.log(`  \x1b[90ma live probe's look: ${L.took} ms (the page's own way: ${p.took} ms)\x1b[0m`);
    assert(is(L.slowAfter.right, L.again.right, 0.1) && L.definesAfter === 'ENV' && dark(L.gone.right) && dark(L.gone.top), 'a probe that reads back after it: the shaders read the numbers the page gives again; and all disposed, no surroundings: ' + all([L.slowAfter.right, L.definesAfter, L.gone]));
    assert(p.took < 4000, 'looking took ' + p.took + ' ms');
    // several probes: each ball mirrors the room it stands in
    const rm = r.rooms, hue = (c, want) => want.every((w, k) => (w ? c[k] > 0.75 : c[k] < 0.2));
    assert(hue(rm.two.westIn, [1, 1, 0]) && hue(rm.two.westOut, [0, 0, 1]), 'two probes: the west ball mirrors the yellow face of the wall between and its own blue wall: ' + all([rm.two.westIn, rm.two.westOut]));
    assert(hue(rm.two.eastIn, [0, 1, 0]) && hue(rm.two.eastOut, [1, 0, 0]), 'and the east ball the green face and its own red wall: ' + all([rm.two.eastIn, rm.two.eastOut]));
    assert(hue(rm.one.westIn, [1, 1, 0]) && !hue(rm.one.eastIn, [0, 1, 0]), 'with the west probe alone, the east ball mirrored the west room: ' + all([rm.one.westIn, rm.one.eastIn]));
    assert(is(rm.back.westIn, rm.two.westIn, 0.05) && !hue(rm.back.eastIn, [0, 1, 0]), 'the east probe gone: the west one serves both again: ' + all([rm.back.westIn, rm.back.eastIn]));
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
  } finally { server.close(); }
});

test('Glass: a pane turned to the camera shifts what is behind it by what bending the light once says, more for thicker and denser glass, not at all square on; tinted, frosted, hidden by what is in front; a pane is seen through a pane, and the colours part where the glass is told to part them', async () => {
  const dir = await buildPage('glass-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/glass-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__glass, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__glass), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const is = (c, w, by = 0.02) => c.every((x, k) => Math.abs(x - w[k]) <= by), shift = (e) => e.through - e.outside;
    assert(r.plain.outside === r.plain.through && r.plain.outside > 120 && r.plain.outside < 180, 'the wall\'s edge, white to black, is one line down the picture: ' + all(r.plain));
    assert(Math.abs(shift(r.square)) <= 1 && r.square.soft <= 2, 'a pane square to the camera: what is behind it is where it was, as sharp as it was: ' + all(r.square));
    assert(Math.abs(shift(r.none)) <= 1, 'glass that does not bend light (ior 1) shifts nothing, turned or not: ' + all(r.none));
    // seen through the pane, the edge is where the bent ray's end shows it: its shift is the opposite of the ray's
    for (const k of ['turned', 'other', 'thicker', 'denser']) assert(Math.abs(r[k].through - r[k].due) <= 1.5 && r[k].soft <= 3, `${k}: through the pane the wall's edge is seen at pixel ${r[k].through}; a ray bent once and gone the glass's thickness on says ${r[k].due} (outside the pane it is at ${r[k].outside}): ` + all(r[k]));
    assert(shift(r.turned) > 8 && shift(r.other) < -8 && shift(r.thicker) > shift(r.turned) * 1.5 && shift(r.denser) > shift(r.turned) * 1.4, 'turned the other way it shifts the other way; thicker glass and denser glass shift further: ' + all([shift(r.turned), shift(r.other), shift(r.thicker), shift(r.denser)]));
    assert(is(r.tint.white, [1, 0.5, 0.25]) && is(r.tint.black, [0, 0, 0]) && is(r.tint.beside, [1, 1, 1]), 'a tint colours what is seen through the glass and nothing beside it: ' + all(r.tint));
    assert(r.frost.soft >= 8 && r.square.soft <= 2, 'frosted glass blurs what is behind it: the edge is ' + r.frost.soft + ' pixels wide through it, ' + r.square.soft + ' through clear glass');
    assert(is(r.own.white, [0.75, 0.75, 1]) && is(r.own.black, [0, 0, 0.25]) && is(r.own.first, [0.75, 0.75, 1], 0.03), 'the glass\'s own colour lies over what is seen through it by its opacity (the first picture, drawn the old way, is the same for a pane that bends nothing): ' + all(r.own));
    assert(is(r.slant.square, [0.96, 0.96, 1], 0.012) && Math.abs(r.slant.turned[0] - 0.82) < 0.04 && r.slant.turned[2] > 0.97, 'seen square on, a twenty-fifth of the glass\'s own surface shows; turned 72° away, nearly a fifth (0.04 + 0.96 × (1 − cos)⁵): ' + all(r.slant));
    assert(is(r.solid.box, [0, 1, 0]) && is(r.solid.pane, [1, 0.5, 0.25]), 'a solid box in front of the pane hides it (its green is not tinted); beside the box the pane is there: ' + all(r.solid));
    assert(is(r.both.glass, [1, 0.5, 0.25]) && is(r.both.fog, [1, 0.5, 0.5], 0.03) && r.both.layers === 1, 'with transparency() beside it each takes its own: the glass is glass, the plain see-through sheet is blended, and the meshes are given back: ' + all(r.both));
    assert(r.without.outside === r.without.through, 'without the pass the material is drawn as it is: nothing bent: ' + all(r.without));
    // glass through glass
    const t = r.through, times = (a, b) => a.map((v, k) => v * b[k]);
    assert(is(t.layered.both, times(t.A, t.B)) && is(t.layered.front, t.B) && is(t.layered.back, t.A) && is(t.layered.neither, [1, 1, 1]) && is(t.layered.black, [0, 0, 0]), 'a pane seen through a pane: the wall takes both colours where both are in front of it, whichever was put in the scene first: ' + all(t.layered));
    assert((is(t.flat.both, t.B) || is(t.flat.both, t.A)) && is(t.flat.back, t.A), 'with one go for all the glass (layers: 1) one pane shows the wall alone (the one drawn last): ' + all(t.flat));
    assert(is(t.three, times(times(t.A, t.B), [0.5, 0.5, 1])) && is(t.twoGoes, times(t.A, [0.5, 0.5, 1])), 'three panes: all three in three goes; in two, the furthest two share a go and the nearer of them is seen alone through the last: ' + all([t.three, t.twoGoes]));
    // the colours part
    const p = r.parted;
    for (const k of ['red', 'green', 'blue']) assert(Math.abs(p[k] - p.due[k]) <= 1.5, `dispersion: through the pane the wall's edge is seen in ${k} at pixel ${p[k]}; a ray of that colour, bent by its own index, says ${p.due[k]}`);
    assert(p.blue - p.red >= 3 && p.red < p.green && p.green < p.blue && p.without.red === p.without.blue, 'blue is bent further than red, green between them; without dispersion all three are in one place: ' + all(p));
    assert(p.frosted.red.soft >= 5 && p.frosted.blue.at - p.frosted.red.at >= 2, 'frosted as well: each colour blurred round its own place: ' + all(p.frosted));
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
  } finally { server.close(); }
});

test('Film and brushing: a film of colours on a surface throws back what the arithmetic of a thin film gives, under even surroundings, a lamp and the sky; a brushed surface draws its glints out along the brushing, as long and as bright as worked out', async () => {
  const dir = await buildPage('film-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/film-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 420, height: 300 });
    await page.waitForFunction(() => window.__film, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__film), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const { filmColour, glintShare, thrown, envFit, unit } = await import('../runtime/film-math.js');
    const f0 = r.steel, N = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], three = (c) => c.map((v) => +v.toFixed(3));
    const near = (seen, want, by, what) => assert(seen.every((v, k) => Math.abs(v - want[k]) <= by + 0.04 * want[k]), `${what}: ${all(seen)} read, ${all(three(want))} worked out`);
    const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

    // ── under even surroundings ──
    const e = r.even, even = (cos, film, share, under = f0) => { const fit = envFit(e.rough, cos), thrownBack = film ? mixed(under, film, share) : under; return thrownBack.map((f) => e.L * (f * fit[0] + fit[1])); };
    near(e.bare, even(1), 0.012, 'a bare steel sheet mirrors even surroundings');
    let apart = 0;
    for (const f of e.films) {
      const straight = filmColour(1, 1.3, f.nm, f0), aslant = filmColour(Math.cos(e.tilt), 1.3, f.nm, f0);
      near(f.straight, even(1, straight, 1), 0.012, `a film ${f.nm} nm thick, seen straight on`);
      near(f.aslant, even(Math.cos(e.tilt), aslant, 1), 0.012, `a film ${f.nm} nm thick, seen aslant`);
      apart = Math.max(apart, Math.max(...f.straight.map((v, k) => Math.abs(v - f.aslant[k] - (e.bare[k] - e.bareAslant[k])))));
    }
    assert(apart > 0.08, 'the same film is another colour seen aslant: by ' + apart);
    assert(new Set(e.films.map((f) => f.straight.indexOf(Math.max(...f.straight)) + '' + f.straight.indexOf(Math.min(...f.straight)))).size >= 2, 'the colours go round as the film grows: ' + all(e.films.map((f) => f.straight)));
    near(e.half, even(1, filmColour(1, 1.3, 400, f0), 0.5), 0.012, 'a film over half the surface');
    near(e.denser, even(1, filmColour(1, 1.8, 400, f0), 0.5), 0.012, 'a film that bends light more');
    near(e.none, e.bare, 0.005, 'a film of no thickness is the bare sheet'); near(e.off, e.bare, 0.005, 'the film taken off: the bare sheet again');
    const glassy = [0.04, 0.04, 0.04], darkFilm = filmColour(1, 2, 400, glassy);
    near(e.dark, even(1, null, 0, glassy), 0.01, 'something black that is no metal mirrors a little');
    near(e.darkFilm, even(1, darkFilm, 1, glassy), 0.012, 'with a film on it, it mirrors in the film\'s colours');
    assert(Math.max(...e.darkFilm) - Math.min(...e.darkFilm) > 0.04, 'which are colours: ' + all(e.darkFilm));

    // ── under one lamp ──
    const l = r.lamp1, at = (q) => ({ L: unit(r.lamp.map((v, k) => v - q[k])), V: unit(r.eye.map((v, k) => v - q[k])) });
    const lit = (q, strength, a1, a2, T, B, film, share) => { const { L, V } = at(q), F = thrown(L, V, f0), s = glintShare(L, N, V, T, B, a1, a2); return (film ? mixed(F, filmColour(V[2], 1.3, film, f0), share) : F).map((f) => strength * f * s); };
    const a = l.rough * l.rough;
    l.points.forEach((q, i) => near(l.bare[i], lit(q, l.strength, a, a, X, Y), 0.012, 'bare steel under a lamp, at ' + q));
    for (const f of l.films) l.points.forEach((q, i) => near(f.seen[i], lit(q, l.strength, a, a, X, Y, f.nm, 1), 0.012, `a film ${f.nm} nm thick under a lamp, at ${q}`));
    assert(l.films.every((f) => Math.max(...f.seen[0].map((v, k) => Math.abs(v / l.bare[0][k] - f.seen[0][1] / l.bare[0][1]))) > 0.1), 'the glint is coloured, not only dimmed: ' + all(l.films.map((f) => f.seen[0])) + ' against ' + all(l.bare[0]));
    near(l.quarter, lit([0, 0, 0], l.strength, a, a, X, Y, 500, 0.25), 0.012, 'a film over a quarter of the surface');
    const sky = 0.9 / Math.PI;
    near(l.sky, f0.map((f) => f * sky), 0.01, 'with no surroundings a metal mirrors the sky');
    near(l.skyFilm, filmColour(1, 1.3, 400, f0).map((f) => f * sky), 0.01, 'and with a film on it, the sky in the film\'s colours');

    // ── drawn out ──
    const b = r.brush, ab = b.rough * b.rough, drawn = ab + (1 - ab) * b.amount * b.amount, unitPx = 128 / Math.tan(10 * Math.PI / 180) / 10;
    const reach = (a1, a2, T, B, way) => { let n = 0; const mid = lit([0, 0, 0], b.strength, a1, a2, T, B)[1], size = way ? 256 : 384; for (let i = 0; i < size; i++) { const d = (i + 0.5 - size / 2) / unitPx, q = way ? [0, -d, 0] : [d, 0, 0]; if (Math.abs(d) <= 2 && lit(q, b.strength, a1, a2, T, B)[1] >= mid / 2) n++; } return n; };
    const shaped = (o, a1, a2, T, B, what) => {
      if (o.seen) b.points.forEach((q, i) => near(o.seen[i], lit(q, b.strength, a1, a2, T, B), 0.012, `${what}, at ${q}`));
      const wide = reach(a1, a2, T, B, 0), high = reach(a1, a2, T, B, 1);
      assert(Math.abs(o.wide - wide) <= 4 && Math.abs(o.high - high) <= 4, `${what}: the glint is ${o.wide} pixels wide and ${o.high} high; worked out: ${wide} and ${high}`);
    };
    shaped(b.round, ab, ab, X, Y, 'as rough both ways');
    shaped(b.alongU, drawn, ab, X, Y, 'brushed along the picture\'s u');
    shaped(b.turned, drawn, ab, Y, [-1, 0, 0], 'the brushing turned a quarter');
    shaped(b.pictureTurned, drawn, ab, Y, [-1, 0, 0], 'the picture turned a quarter in its place');
    shaped(b.noPicture, drawn, ab, X, Y, 'no picture on the shape: brushed level');
    shaped(b.mapTurned, drawn, ab, Y, [-1, 0, 0], 'a picture of the brushing that points along the picture\'s v');
    shaped(b.mapNone, ab, ab, X, Y, 'where that picture\'s blue is nothing: not brushed');
    shaped(b.mapPlain, drawn, ab, X, Y, 'a picture that names no direction: the one asked for');
    shaped(b.back, ab, ab, X, Y, 'the brushing taken off');
    assert(b.alongU.wide > 2.5 * b.alongU.high && b.turned.high > 2.5 * b.turned.wide && Math.abs(b.round.wide - b.round.high) <= 3, `round: ${b.round.wide}×${b.round.high}; brushed: ${b.alongU.wide}×${b.alongU.high}; turned: ${b.turned.wide}×${b.turned.high}`);
    near([b.alongU.middle[1] / b.round.middle[1]], [ab / drawn], 0.01, 'what is spread wider is spread thinner: the middle of the glint, brushed against round');
    b.points.forEach((q, i) => { const { L, V } = at(q), s = glintShare(L, N, V, X, Y, drawn, ab); near(b.both.seen[i], filmColour(V[2], 1.3, 300, f0).map((f) => b.strength * f * s), 0.012, 'drawn out and filmed at once, at ' + q); });
    near(b.evenBrushed, b.evenRound, 0.006, 'seen straight on under even surroundings, a brushed sheet mirrors what a plain one does');
    // pictures of the film and of the coat, and how strongly what is not a metal throws light back
    const pc = r.even.pictured, ct = r.even.coat, sh = r.even.shine, same = (a, b, by = 0.012) => a.every((v, i) => Math.abs(v - b[i]) <= by), far = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 0.03);
    assert(far(pc.thin, pc.thick) && same(pc.black, pc.thin) && same(pc.white, pc.thick), 'a picture of the film\'s thickness: where it is black the film is as thin as its least, where it is white as thick as its most: ' + all(pc));
    assert(same(pc.none, r.even.bare) && same(pc.all, pc.thick), 'a picture of how much film there is: none where it is black, all of it where it is white: ' + all(pc));
    assert(ct.coated.every((v) => v > 0.02) && ct.bare.every((v) => v < 0.006) && same(ct.whole, ct.coated), 'a picture of the coat: a black sheet with no shine of its own mirrors the surroundings in its coat, not at all where the picture is black, wholly where it is white: ' + all(ct));
    assert(sh.diamond[1] > sh.usual[1] * 2.5 && sh.dull[1] < sh.usual[1] * 0.2, 'ior and specular: a sheet of diamond throws back four times what one of glass does, and one told to throw back nothing is dark: ' + all(sh));
    assert(problems.length === 0, 'no errors: ' + problems.join('; '));
  } finally { await server.close(); }
});

test('Toy Chest: the physics kit in a page: toys tipped out land and fall asleep, a tower of ten stands until a ball is thrown at it, a tapped floor sends the robot, and tidying up puts most of them away', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/ToyChest.html`, { width: 1100, height: 700 });
  await page.waitForSelector('.toy-cost', { timeout: 60000 });
  const read = () => page.evaluate(() => { const t = document.querySelector('.toy-count').textContent; return { toys: Number(/(\d+)/.exec(t)[1]), moving: Number(/(\d+) moving/.exec(t)[1]), note: document.querySelector('.toy-note').textContent, cost: document.querySelector('.toy-cost').textContent } });
  await page.waitForTimeout(5000);
  const start = await read();
  // (a toy that falls back into the chest is put away; the robot wanders and may wake a heap it walks into)
  assert(start.toys >= 38 && start.toys <= 44 && start.moving < start.toys, 'the toys tipped out, and those at rest asleep: ' + JSON.stringify(start));
  await page.getByRole('button', { name: 'Build a tower' }).click();
  await page.waitForTimeout(2500);
  const built = await read();
  assert(built.toys === start.toys + 10 && /A tower of 10 blocks/.test(built.note), 'a tower of ten: ' + JSON.stringify(built));
  await page.getByRole('button', { name: 'Throw a ball' }).click();
  await page.waitForTimeout(1500);
  const hit = await read();
  assert(hit.toys === built.toys + 1 && hit.moving >= 4, 'the ball is in the tower, and its blocks fall: ' + JSON.stringify(hit));
  await page.mouse.click(700, 620);
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Tidy up' }).click();
  await page.waitForTimeout(7000);
  const tidy = await read();
  assert(tidy.toys < 20, 'most toys flew home into the chest and were put away: ' + JSON.stringify(tidy));
  const ms = Number(/takes ([\d.]+) ms/.exec(tidy.cost)?.[1]);
  assert(ms > 0 && ms < 8, 'a step of the physics, measured in the page: ' + tidy.cost);
  console.log(`    \x1b[90mToy Chest: a step ${ms} ms; ${tidy.toys} toys left after tidying\x1b[0m`);
  eq(problems.join(' | '), '', 'no page errors');
});

test('Windmill Lane: the physics kit as a world to drive: an agent drives the cart through the farm gate (a hinge, which swings back shut by itself), holds it open, turns the wind up and the windmill (a hinge with a motor) turns faster while the washing and the flag (cloth) blow; back to the start', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/WindmillLane.html`, { width: 1200, height: 760 });
  await page.waitForFunction(() => window.clarity?.game(), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const g = window.clarity.game(), clock = window.clarity.clock, read = (f) => JSON.parse(JSON.stringify(g.read(f)));
    clock.pause();
    g.act('backToStart');
    clock.advance(0.5);
    const start = read('cartAt');
    // through the gate: full throttle, straight on, for three seconds
    g.act('drive', 1, 0, 3);
    let opened = 0, fastest = 0;
    for (let i = 0; i < 34; i++) { clock.advance(0.1); opened = Math.max(opened, read('gate')); fastest = Math.max(fastest, read('kmh')); }
    const through = read('cartAt');
    clock.advance(6);
    const shut = read('gate');
    // held open, let go
    g.act('holdGate', true); clock.advance(3); const held = read('gate');
    g.act('holdGate', false); clock.advance(6); const letGo = read('gate');
    // the wind: calm, then a gale
    g.act('setWindTo', 0.1); clock.advance(4); const calm = read('sails');
    g.act('setWindTo', 1); clock.advance(4); const gale = read('sails');
    return { start, opened, fastest, through, shut, held, letGo, calm, gale, wind: read('wind') };
  });
  assert(Math.abs(r.start[0]) < 0.2 && Math.abs(r.start[1] - 6.2) < 0.2, 'at the start: ' + JSON.stringify(r.start));
  assert(r.opened > 30 && r.through[1] < -3 && r.fastest >= 15 && r.fastest <= 24, 'the cart pushed the gate open and drove through (about 22 km/h at most): ' + JSON.stringify(r));
  assert(r.shut < 8, 'the gate swung back shut by itself: ' + r.shut);
  assert(r.held > 60 && r.letGo < 8, 'held open, and shut again when let go: ' + JSON.stringify([r.held, r.letGo]));
  assert(r.calm > 2 && r.gale > r.calm * 3, 'the sails turn as the wind blows: ' + JSON.stringify([r.calm, r.gale]));
  // the cloth blows: the picture changes as the wind blows, with the cart standing still
  const a = await page.screenshot({ timeout: 60000 });
  await page.evaluate(() => window.clarity.clock.advance(0.7));
  await page.waitForTimeout(300);
  const b = await page.screenshot({ timeout: 60000 });
  assert(!a.equals(b), 'the washing, the flag and the sails move');
  const back = await page.evaluate(() => { const g = window.clarity.game(); g.act('backToStart'); window.clarity.clock.advance(0.5); return [g.read('cartAt'), g.read('kmh')]; });
  assert(Math.abs(back[0][1] - 6.2) < 0.2 && back[1] === 0, 'back at the start, standing still: ' + JSON.stringify(back));
  console.log(`    \x1b[90mWindmill Lane: gate opened to ${r.opened}°, the cart at ${r.fastest} km/h, sails ${r.calm} → ${r.gale} rpm\x1b[0m`);
  eq(problems.join(' | '), '', 'no page errors');
  await page.close();
});

test('The Sea Bath: water simulated on the GPU (fluid) in a world of the showcase: the diver goes off the board, the splash goes into the water and the picture of the water changes; a touch on open water makes rings, and one on the deck is turned away', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/SeaBath.html`, { width: 1200, height: 760 });
  await page.waitForSelector('.clarity-scene canvas', { timeout: 60000 });
  await page.waitForTimeout(2500);
  const ds = () => page.evaluate(() => ({ ...document.querySelector('article.seabath').dataset }));
  eq((await ds()).diver, 'ready', 'the diver waits on the board');
  const still = await page.locator('.study-stage').screenshot();
  await page.locator('.bath-styles button', { hasText: 'Bomb' }).click();
  await page.locator('.bath-dive').click();
  const seen = new Set();
  for (let i = 0; i < 90 && (await ds()).diver !== 'swim'; i++) { seen.add((await ds()).diver); await page.waitForTimeout(100); }
  const after = await ds();
  assert(['run', 'air'].every((x) => seen.has(x)) && after.splashes === '1', 'off the board, through the air and into the water with one splash: ' + JSON.stringify([...seen, after]));
  const wet = await page.locator('.study-stage').screenshot();
  assert(!still.equals(wet), 'the picture changed');
  // touches: open water makes rings, the deck does not
  // a touch where a point of the world (on the water) is on the screen: the scene's own camera says where
  const touch = (x, z) => page.evaluate(([x, z]) => {
    const m = document.querySelector('.clarity-scene').__glscene.camera.viewProjection, v = [x, 0, z, 1], c = [0, 1, 2, 3].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i] * v[3]);
    const s = document.querySelector('.study-input'), r = s.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + (c[0] / c[3] + 1) / 2 * r.width, clientY: r.top + (1 - c[1] / c[3]) / 2 * r.height, button: 0, isPrimary: true, pointerId: 1 };
    s.dispatchEvent(new PointerEvent('pointerdown', o)); s.dispatchEvent(new PointerEvent('pointerup', o));
  }, [x, z]);
  await page.locator('.study-views button', { hasText: 'Above' }).click(); await page.waitForTimeout(1200);
  await touch(0.3, 3.9); await page.waitForTimeout(200);
  eq((await ds()).rings, '1', 'a touch on the open sea at the front makes rings');
  await touch(0, 0); await page.waitForTimeout(200);
  eq((await ds()).rings, '2', 'and one in the pool');
  await touch(2.25, 0); await page.waitForTimeout(200);
  eq((await ds()).rings, '2', 'a touch on the deck does not');
  eq(problems.join(' | '), '', 'no page errors');
  await page.close();
});

test('Coral Passage: a reef of the showcase opens with its thirty-nine fish of twenty-three kinds drawn over the coral; a fish tapped on the screen is followed, an agent follows another through the contract and goes back to the two guides; the kit the fish come from is credited where they are listed', async () => {
  const SOURCE = 'https://cda-social.github.io/aquarium/models-gallery.html#reef';
  const { page, problems } = await openPage(`${demos.url}/demos/CoralPassage.html`, { width: 1200, height: 760 });
  await page.waitForFunction(() => document.querySelector('article.cp')?.dataset.mode === 'live', null, { timeout: 240000, polling: 500 });   // twenty-three models and their pictures: a software GPU takes half a minute
  await page.waitForTimeout(1200);
  const ds = () => page.evaluate(() => ({ ...document.querySelector('article.cp').dataset }));
  const reef = () => page.evaluate(() => document.querySelector('article.cp').__clarity_ai__.read('reef'));
  const act = (name, ...args) => page.evaluate(([n, a]) => document.querySelector('article.cp').__clarity_ai__.act(n, ...a), [name, args]);
  const first = await reef();
  eq([first.mode, first.loaded, first.of, first.fish.length, first.following].join(), 'live,23,23,23,the two blue tangs', 'all twenty-three kinds are loaded, and the view is with the guides');
  eq(await page.locator('.cp-hold').count(), 0, 'the still picture shown while it loads is gone');
  // hold the swim still and look at what is in the scene: thirty-nine fish, each a body and its fins
  eq(await act('swim', false), false, 'the swim is held');
  await page.waitForTimeout(400);
  const seen = await page.evaluate(async () => {
    const s = document.querySelector('.clarity-scene').__glscene, fish = [];
    const walk = (n) => { if (n.reefSpecies && n.children.length === 2 && n.children.every((c) => c.geometry)) fish.push(n); else for (const c of n.children) walk(c); };
    walk(s.scene);
    const picture = async () => { const img = new Image(); img.src = s.screenshot(); await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
    const withFish = await picture();
    for (const f of fish) f.visible = false;
    const without = await picture();
    for (const f of fish) f.visible = true;
    s.render();
    let changed = 0;
    for (let i = 0; i < withFish.data.length; i += 4) if (Math.abs(withFish.data[i] - without.data[i]) + Math.abs(withFish.data[i + 1] - without.data[i + 1]) + Math.abs(withFish.data[i + 2] - without.data[i + 2]) > 40) changed++;
    // where the scene says a fish is, on the screen (0 … 1 across and down)
    const at = (node) => { const q = s.camera.project(node.position); return [q[0] * 0.5 + 0.5, 0.5 - q[1] * 0.5]; };
    // the nearer of the two guides is a blue fish: the colours where it is
    const guide = at(fish[0]); let blue = 0, n = 0;
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const o = ((Math.round(guide[1] * withFish.height) + dy) * withFish.width + Math.round(guide[0] * withFish.width) + dx) * 4; n++; if (withFish.data[o + 2] > withFish.data[o] + 40) blue++; }
    const lion = at(fish.find((f) => f.reefSpecies === 'minokasago')), r = s.canvas.getBoundingClientRect();
    return { fish: fish.length, kinds: new Set(fish.map((f) => f.reefSpecies)).size, shown: fish.filter((f) => f.visible).length, changed: changed / (withFish.data.length / 4), blue: blue / n, lion: [r.left + lion[0] * r.width, r.top + lion[1] * r.height], size: [withFish.width, withFish.height] };
  });
  eq([seen.fish, seen.kinds, seen.shown].join(), '39,23,39', 'thirty-nine fish of twenty-three kinds are in the scene');
  assert(seen.changed > 0.02, 'and in the picture: without them ' + (100 * seen.changed).toFixed(1) + '% of it is different');
  assert(seen.blue > 0.25, 'the nearer guide is a blue fish where the scene says it is: ' + seen.blue.toFixed(2));
  // a tap on the lionfish, with a real mouse: the view goes to swim beside it
  await page.mouse.click(seen.lion[0], seen.lion[1]);
  await page.waitForTimeout(400);
  eq((await ds()).selected, 'minokasago', 'a tap on the lionfish follows it');
  const beside = await reef();
  eq(beside.following + ' / ' + beside.habitat, 'Lionfish / Blue grotto', 'and the contract says where the view is');
  // an agent, through the contract alone
  eq(await act('follow', 'Dragon'), false, 'a fish that does not live here is refused');
  eq(await act('follow', 'Mandarinfish'), 'mandarin', 'a fish is followed by its name');
  eq((await ds()).selected, 'mandarin', 'and the page is with it');
  eq(await act('tour'), true); eq((await ds()).selected, 'tour', 'back to the two guides');
  eq(await act('swim', true), true, 'and the swim goes on');
  // the field guide lists all twenty-three with their pictures, finds them by name, and says whose the fish are
  await page.locator('.cp-guidebutton').click();
  await page.waitForSelector('dialog.cp-guide[open]');
  await page.waitForFunction(() => [...document.querySelectorAll('.cp-cards img')].every((i) => i.complete), null, { timeout: 30000 });
  eq(await page.locator('.cp-cards img').evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth > 0).length), 23, 'twenty-three cards, each with its picture');
  await page.locator('.cp-guide input').fill('eel');
  eq((await page.locator('.cp-cards button b').allTextContents()).join(), 'Japanese moray eel,Spotted garden eel,Splendid garden eel,Gaming garden eel', 'the search finds the four eels');
  const credit = await page.locator('.cp-guidecredit').evaluate((el) => ({ text: el.textContent, href: el.querySelector('a').href, rel: el.querySelector('a').rel }));
  assert(/Nachat’s Aquarium/.test(credit.text) && /CC0 1\.0/.test(credit.text) && credit.href === SOURCE && /noopener/.test(credit.rel), 'the fish are credited where they are listed: ' + JSON.stringify(credit));
  await page.locator('.cp-guide .cp-close').click();
  await page.locator('.cp-notesbutton').click();
  const notes = await page.locator('dialog.cp-info').evaluate((d) => ({ open: d.open, text: d.textContent, links: [...d.querySelectorAll('a')].map((a) => a.getAttribute('href')) }));
  assert(notes.open && /Nachat’s Aquarium \(なちゃっと水族館\)/.test(notes.text) && /public domain \(CC0 1\.0\)/.test(notes.text) && notes.links.includes(SOURCE) && notes.links.includes('/showcase') && notes.links.includes('/demos/Afterglow.html'), 'and in the notes, with the way back to the showcase: ' + JSON.stringify(notes.links));
  assert(notes.links.some((l) => l === '/demos/CoralPassage.html' + (gpu ? '' : '?gpu')), 'the notes open the same reef on the other renderer: ' + notes.links.join(' '));
  eq(problems.join(' | '), '', 'no page errors');
  await page.close();
});

// the site, built once with its own Vite config, for the tests of its pages
let siteBuilt = null;
function builtSite() {
  return (siteBuilt ??= (async () => {
    const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');
    if (!fs.existsSync(VITE)) return null;
    const vite = await load(VITE), out = fs.mkdtempSync(path.join(work, 'site-'));
    const mode = process.env.NODE_ENV;
    await vite.build({ root: path.join(ROOT, 'website'), logLevel: 'silent', build: { outDir: out, emptyOutDir: true } });
    process.env.NODE_ENV = mode;
    return out;
  })());
}

test('Playground: the site\'s playground compiles what is written with the real compiler, runs it in a sandboxed frame that cannot reach the page, shows the compiler\'s message for a mistake and what the component logs, and a shared link brings the code back', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/playground', { width: 1300, height: 860 });
    const frame = page.frameLocator('iframe[title=Preview]');
    await frame.locator('button').first().waitFor({ timeout: 30000 });
    eq(await frame.locator('#app').innerText(), 'Clicked 0 times\n\nTwice that is 0.', 'the first example runs');
    await frame.locator('button').first().click();
    // the frame has an origin of its own and may be a process of its own: its answer can come a moment later
    for (let i = 0; i < 30 && !(await frame.locator('#app').innerText()).startsWith('Clicked 1'); i++) await page.waitForTimeout(100);
    eq(await frame.locator('#app').innerText(), 'Clicked 1 times\n\nTwice that is 2.', 'and answers a click');
    await page.locator('.pg-examples button', { hasText: 'To-do list' }).click(); await page.waitForTimeout(1200);
    await frame.locator('input[placeholder]').fill('Swim at Moda'); await frame.locator('form button').click(); await page.waitForTimeout(300);
    assert((await frame.locator('#app').innerText()).includes('Swim at Moda'), 'a form in the frame works');
    const write = async (code) => { await page.locator('.pg-code textarea').fill(code); await page.waitForTimeout(1300); };
    await write('component Broken() {\n  render { <p>{ n </p> }\n}');
    assert(/Line 2/.test(await page.locator('.pg-problem').innerText()), 'a mistake: the compiler says where');
    await write('component Hi() {\n  onMount { console.log("from the frame", 6 * 7) }\n  render { <p>Hi</p> }\n}');
    eq((await page.locator('.pg-console').innerText()).trim(), 'from the frame 42', 'what the component logs');
    await write('component Peek() {\n  state what = ""\n  onMount { try { what = String(parent.document.title) } catch (e) { what = "blocked: " + e.name } }\n  render { <p>{ what }</p> }\n}');
    eq(await frame.locator('#app').innerText(), 'blocked: SecurityError', 'the frame cannot reach the page');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.resolve(); });
    await page.locator('.pg-bar button', { hasText: 'Share link' }).click(); await page.waitForTimeout(400);
    const link = page.url();
    assert(/#code=z/.test(link), 'the code is in the link: ' + link.slice(0, 80));
    const { page: other } = await openPage(link, { width: 1300, height: 860 });
    await other.waitForTimeout(2500);
    eq(await other.frameLocator('iframe[title=Preview]').locator('#app').innerText(), 'blocked: SecurityError', 'the shared link runs the same code');
    await other.close();
    eq(problems.filter((p) => !/favicon/.test(p)).join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Scene editor: the site\'s editor starts with a scene, picks a shape where it is clicked, moves it with the handle along one axis only, undoes it, adds and deletes, lets go on a click in the empty, keeps the scene through a reload, refuses a file that is not a scene, and exports a component that — compiled and run on its own — draws the same things in the same places', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/editor', { width: 1300, height: 860 });
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.se-view .clarity-scene')?.__glscene, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    // a point of the world → where it is on the page, by the scene's own camera
    const at = (p) => page.evaluate((v) => {
      const host = document.querySelector('.se-view .clarity-scene'), r = host.getBoundingClientRect(), m = host.__glscene.camera.viewProjection;
      const c = [0, 1, 2, 3].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i]);
      return [r.left + (c[0] / c[3] * 0.5 + 0.5) * r.width, r.top + (0.5 - c[1] / c[3] * 0.5) * r.height];
    }, p);
    const things = () => page.locator('.se-things button').allInnerTexts();
    const pressed = () => page.locator('.se-things button[aria-pressed=true]').allInnerTexts();
    const readout = () => page.locator('.se-readout').innerText();
    eq((await things()).join('|'), 'Box 1|Sphere 2|Ring 3|Cone 4|Point light 5', 'the scene it starts with');
    const box = await at([-1.2, 0.5, 0.2]);
    await page.mouse.click(box[0], box[1]); await page.waitForTimeout(300);
    eq((await pressed()).join(), 'Box 1', 'a click on the box picks it');
    eq(await page.locator('.se-props input[type=text]').first().inputValue(), 'Box 1', 'and shows what it is');
    // the red arrow: grabbed near its end, dragged 80 pixels further along it
    const c0 = await at([-1.2, 0.5, 0.2]), c1 = await at([-0.2, 0.5, 0.2]);
    const d = [c1[0] - c0[0], c1[1] - c0[1]], l = Math.hypot(d[0], d[1]), u = [d[0] / l, d[1] / l], grab = [c0[0] + u[0] * 70, c0[1] + u[1] * 70];
    await page.mouse.move(grab[0], grab[1]); await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(grab[0] + u[0] * 8 * i, grab[1] + u[1] * 8 * i);
    await page.mouse.up(); await page.waitForTimeout(300);
    const moved = (await readout()).match(/x (-?[\d.]+)\s+y (-?[\d.]+)\s+z (-?[\d.]+)/).slice(1).map(Number);
    assert(moved[0] > -0.6, 'the box went along x: ' + moved);
    eq(moved.slice(1).join(), '0.5,0.2', 'and not along y or z');
    eq((await pressed()).join(), 'Box 1', 'still picked after the drag');
    await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
    assert(/x -1\.2\s+y 0\.5\s+z 0\.2/.test(await readout()), 'undo puts it back: ' + await readout());
    // a turn typed in, then the sphere added and deleted
    await page.locator('input[aria-label="Turn about y"]').fill('45'); await page.locator('input[aria-label="Turn about y"]').press('Enter');
    await page.locator('.se-add button', { hasText: 'Sphere' }).click(); await page.waitForTimeout(200);
    eq((await pressed()).join(), 'Sphere 6', 'a new shape is picked');
    await page.keyboard.press('Delete'); await page.waitForTimeout(200);
    eq((await things()).length, 5, 'and deleted');
    // a click in the empty sky lets go; a drag to look round does not count as a click
    await page.locator('.se-things button', { hasText: 'Cone 4' }).click();
    const view = await page.locator('.se-view').boundingBox();
    await page.mouse.move(view.x + view.width - 60, view.y + 70); await page.mouse.down();
    await page.mouse.move(view.x + view.width - 160, view.y + 90, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
    eq((await pressed()).join(), 'Cone 4', 'a drag to look round keeps what is picked');
    await page.mouse.click(view.x + view.width - 60, view.y + 70); await page.waitForTimeout(200);
    eq((await pressed()).length, 0, 'a click in the empty: nothing picked');
    // kept through a reload
    await page.locator('input[aria-label="Scene name"]').fill('Moda pier'); await page.locator('input[aria-label="Scene name"]').press('Enter');
    await page.waitForTimeout(500);
    await page.reload(); await page.waitForTimeout(1500);
    eq(await page.locator('input[aria-label="Scene name"]').inputValue(), 'Moda pier', 'the scene is kept in the browser');
    // a file that is not a scene
    await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{ nope') });
    await page.waitForTimeout(200);
    assert(/not a scene file/.test(await page.locator('.se-note').innerText()), 'a file that is not a scene is refused');
    eq((await things()).length, 5, 'and the scene is as it was');
    // the export: compiled with the real compiler and run on a page of its own, it draws the same things in the same places
    await page.locator('.se-go').click(); await page.waitForTimeout(300);
    const code = await page.locator('.se-code').innerText();
    assert(/component ModaPier\(\)/.test(code) && code.includes('rotation={ [0, 0.785, 0] }'), 'the export, with the turn typed in');
    eq(problems.filter((p) => !/favicon|GPU stall/.test(p)).join(' | '), '', 'no page errors');
    await page.close();
    const dir = path.join(work, 'exported'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ModaPier.clarity'), code);
    const built = await buildPage('exported-page', { stdin: { contents: `import { mount } from '@ozsarman/clarityjs/runtime';\nimport { ModaPier } from './ModaPier.clarity';\nmount(ModaPier, document.getElementById('app'));`, resolveDir: dir, sourcefile: 'entry.js', loader: 'js' } });
    const own = await staticServer(built);
    try {
      const { page: other, problems: theirs } = await openPage(own.url + '/', { width: 900, height: 600 });
      await other.waitForFunction(() => document.querySelector('.clarity-scene')?.__glscene, null, { timeout: 30000 });
      await other.waitForTimeout(800);
      const drawn = await other.evaluate(() => {
        const out = [], walk = (n) => { if (n.name && n.geometry) out.push([n.name, ...[12, 13, 14].map((i) => Math.round(n.world[i] * 1000) / 1000)]); for (const c of n.children) walk(c); };
        walk(document.querySelector('.clarity-scene').__glscene.scene);
        return out;
      });
      eq(drawn.map((x) => x[0]).join('|'), 'Box 1|Sphere 2|Ring 3|Cone 4|Floor', 'every shape, by name');
      eq(JSON.stringify(drawn.find((x) => x[0] === 'Box 1').slice(1)), '[-1.2,0.5,0.2]', 'where it was in the editor');
      const lit = await other.evaluate(() => { const c = document.querySelector('.clarity-scene canvas'); return c.width > 0 && c.height > 0; });
      assert(lit, 'it draws');
      eq(theirs.filter((p) => !/favicon|GPU stall/.test(p)).join(' | '), '', 'no errors on its own page');
      await other.close();
    } finally { await own.close(); }
  } finally { await server.close(); }
});

test('Charts: the docs page draws Chart.js configuration with @clarity-js/charts — the tooltip follows the pointer and the keyboard, the legend hides a dataset, new data animates from the old, another type is drawn from the same state, and a screen reader is given the numbers', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/docs/charts', { width: 1300, height: 1000 });
    const svg = page.locator('.chart-demo svg').first();
    await svg.waitFor({ timeout: 30000 }); await page.waitForTimeout(1400);
    const box = await svg.boundingBox();
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6); await page.waitForTimeout(200);
    const tip = page.locator('.chart-demo .clarity-chart-tooltip');
    eq((await tip.innerText()).replace(/\s+/g, ' ').trim(), 'Wed Visits: 3 Last week: 7', 'the tooltip at Wednesday, both datasets (index mode)');
    await page.mouse.move(box.x - 40, box.y - 40); await page.waitForTimeout(100);
    assert(!(await tip.isVisible()), 'and it goes when the pointer leaves');
    await svg.focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(100);
    assert((await tip.innerText()).startsWith('Mon'), 'the keyboard: the first point');
    await page.keyboard.press('End'); await page.waitForTimeout(100);
    assert((await tip.innerText()).startsWith('Sun'), 'End: the last');
    const legend = page.locator('.chart-demo svg text', { hasText: 'Last week' });
    await legend.click(); await page.waitForTimeout(1200);
    eq(await page.locator('.chart-demo .clarity-chart-legend button[aria-pressed="false"]').allInnerTexts().then((x) => x.join()), 'Last week', 'a click on the legend hides the dataset, and says so to the keyboard');
    const numbers = () => page.locator('.chart-demo .clarity-chart-table tr td:first-of-type').allInnerTexts();
    const before = await numbers();
    eq(before.slice(0, 7).join(), '12,19,3,5,9,14,11', 'a table of the numbers for screen readers');
    await page.locator('.chart-demo-go').click(); await page.waitForTimeout(150);
    const bar = () => page.locator('.chart-demo svg [data-layer="datasets"] path').first().getAttribute('d');
    const mid = await bar(); await page.waitForTimeout(1300);
    const end = await bar();
    assert(mid !== end, 'new data: the bars are still moving a moment after');
    assert((await numbers()).slice(0, 7).join() !== before.slice(0, 7).join(), 'and the numbers are the new ones');
    await page.locator('.chart-demo-bar button', { hasText: 'Radar' }).click(); await page.waitForTimeout(1300);
    assert(/Radar chart/.test(await page.locator('.chart-demo svg').first().getAttribute('aria-label')), 'another type from the same state: ' + await page.locator('.chart-demo svg').first().getAttribute('aria-label'));
    eq(problems.filter((p) => !/favicon/.test(p)).join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Charts: Highcharts and ApexCharts — the docs page draws the types beyond Chart.js: a heatmap cell, a treemap leaf and a Sankey flow answer the pointer, a region drills down and Back returns, a dark theme; on the stock chart a drag zooms, Alt and a drag measures, a range button, the navigator and the wheel move the view, the toolbar resets it', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/docs/charts', { width: 1300, height: 1000 });
    const more = page.locator('.chart-more svg').first(), tip = page.locator('.chart-more .clarity-chart-tooltip');
    await more.waitFor({ timeout: 30000 }); await more.scrollIntoViewIfNeeded(); await page.waitForTimeout(1300);
    const label = () => more.getAttribute('aria-label');
    assert((await label()).startsWith('Visits by hour. Heatmap.'), 'the heatmap, said for a screen reader: ' + await label());
    const center = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    await page.mouse.move(...await center(page.locator('.chart-more svg [data-layer="datasets"] rect').nth(12))); await page.waitForTimeout(150);
    assert(/^\d+ · \w+ .*\d/.test((await tip.innerText()).replace(/\s+/g, ' ').trim()), 'a cell\'s tooltip: its hour, its day and its value: ' + await tip.innerText());
    const pick = async (name) => { await page.locator('.chart-more .chart-more-bar button', { hasText: name }).first().click(); await page.waitForTimeout(1300); };
    await pick('Treemap');
    await page.mouse.move(...await center(page.locator('.chart-more svg text', { hasText: 'Tomatoes' }))); await page.waitForTimeout(150);
    eq((await tip.innerText()).replace(/\s+/g, ' ').trim(), 'Vegetables › Tomatoes: 34', 'a treemap leaf: its path and its value');
    await pick('Sankey');
    const solar = await page.locator('.chart-more svg text', { hasText: 'Solar' }).boundingBox();
    await page.mouse.move(solar.x + solar.width + 60, solar.y + solar.height / 2); await page.waitForTimeout(150);
    eq((await tip.innerText()).replace(/\s+/g, ' ').trim(), 'Solar → Grid Energy (GWh): 42', 'a flow: from, to and how much');
    await pick('Drilldown');
    await page.locator('.chart-more svg [data-layer="datasets"] path').first().click(); await page.waitForTimeout(1300);
    assert(/Harbour/.test(await label()), 'a click on North opens its towns: ' + await label());
    await page.locator('.chart-more .clarity-chart-back').click(); await page.waitForTimeout(1300);
    assert(/North/.test(await label()) && !(await page.locator('.chart-more .clarity-chart-back').count()), 'Back: the regions again, and the button gone');
    await page.locator('.chart-more .chart-more-dark').click(); await page.waitForTimeout(400);
    eq(await page.locator('.chart-more svg [data-layer="boxes"] text').first().getAttribute('fill'), 'var(--clarity-chart-ink, #eef2f6)', 'dark: light words');
    // the stock chart
    const stock = page.locator('.chart-stock svg').first();
    await stock.evaluate((el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(600);
    const sb = await stock.boundingBox();
    const press = async (loc) => { const b = await loc.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(300); };
    const ticks = async () => (await page.locator('.chart-stock svg [data-layer="axes"] text').allTextContents()).filter((t) => /^[A-Z][a-z]{2} \d/.test(t)).join(',');
    const all = await ticks();
    await page.mouse.move(sb.x + sb.width * 0.3, sb.y + sb.height * 0.35); await page.mouse.down(); await page.mouse.move(sb.x + sb.width * 0.42, sb.y + sb.height * 0.4, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(300);
    const zoomed = await ticks();
    assert(zoomed && zoomed !== all, 'a drag across the chart zooms in: ' + all + ' → ' + zoomed);
    await page.keyboard.down('Alt'); await page.mouse.move(sb.x + sb.width * 0.3, sb.y + sb.height * 0.5); await page.mouse.down(); await page.mouse.move(sb.x + sb.width * 0.5, sb.y + sb.height * 0.3, { steps: 6 });
    const ruler = (await page.locator('.chart-stock svg [data-layer="over"] text').allTextContents()).join(' ');
    await page.mouse.up(); await page.keyboard.up('Alt');
    assert(/%\)/.test(ruler) && /days|weeks|months/.test(ruler), 'Alt and a drag: the ruler says how far and by how much: ' + ruler);
    eq(await ticks(), zoomed, 'and measuring does not zoom');
    await page.locator('.chart-stock .clarity-chart-toolbar [aria-label="Reset zoom"]').click(); await page.waitForTimeout(300);
    eq(await ticks(), all, 'the toolbar\'s reset: the whole range again');
    await press(page.locator('.chart-stock svg text', { hasText: '1m' }));
    const month = await ticks();
    assert(month !== all && month.split(',').length >= 2, 'the 1m button: the last month: ' + month);
    await press(page.locator('.chart-stock svg text', { hasText: 'All' }));
    const handles = page.locator('.chart-stock svg [data-layer="boxes"] rect[width="7"]');
    const right = await handles.nth(1).boundingBox();
    await page.mouse.move(right.x + 3, right.y + right.height / 2); await page.mouse.down(); await page.mouse.move(right.x - sb.width * 0.5, right.y + right.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
    const pulled = await ticks();
    assert(pulled !== all && !/Sep|Aug/.test(pulled), 'the navigator\'s handle pulled in: the chart shows the first months: ' + pulled);
    await page.locator('.chart-stock .clarity-chart-toolbar [aria-label="Reset zoom"]').click(); await page.waitForTimeout(200);
    await page.mouse.move(sb.x + sb.width * 0.5, sb.y + sb.height * 0.4); await page.mouse.wheel(0, -400); await page.waitForTimeout(300);
    assert(await ticks() !== all, 'the wheel zooms in');
    eq(problems.filter((p) => !/favicon/.test(p)).join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Charts: maps, 3D, networks, organization charts, Venn diagrams and Gantt charts — a country answers the pointer and the wheel zooms the map, a globe and 3D columns turn as they are dragged, a network node follows the pointer, a Venn region and a Gantt milestone have their tooltips', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/docs/charts', { width: 1300, height: 1000 });
    const svg = page.locator('.chart-extra svg').first(), tip = page.locator('.chart-extra .clarity-chart-tooltip');
    await svg.waitFor({ timeout: 30000 }); await svg.evaluate((el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(1300);
    const label = () => svg.getAttribute('aria-label'), text = async () => (await tip.innerText()).replace(/\s+/g, ' ').trim();
    const pick = async (name) => { await page.locator('.chart-extra .chart-extra-bar button', { hasText: name }).first().click(); await page.waitForTimeout(1300); };
    const shapes = () => page.locator('.chart-extra svg [data-layer="datasets"] path');
    // the largest region with a value: its middle
    const biggest = () => svg.evaluate((el) => { let best = null; for (const p of el.querySelectorAll('[data-layer="datasets"] path')) { const b = p.getBBox(); if (!best || b.width * b.height > best.a) best = { a: b.width * b.height, d: p.getAttribute('d') }; } return best.d; });
    assert((await label()).startsWith('Readers by country, made up. Map.'), 'the world map, said for a screen reader: ' + await label());
    const box = await svg.boundingBox();
    // find a point over a country by moving across the middle
    let hit = '';
    for (let k = 1; k < 20 && !hit; k++) { await page.mouse.move(box.x + box.width * (k / 20), box.y + box.height * 0.45); await page.waitForTimeout(60); if (await tip.count() && await tip.isVisible()) hit = await text(); }
    assert(/Readers \(sample\): \d+|no data/.test(hit), 'a country\'s tooltip: its name and its value: ' + hit);
    const before = await shapes().first().getAttribute('d');
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5); await page.mouse.wheel(0, -400); await page.waitForTimeout(400);
    assert(await shapes().first().getAttribute('d') !== before, 'the wheel zooms the map');
    await page.locator('.chart-extra .clarity-chart-toolbar [aria-label="Reset zoom"]').click(); await page.waitForTimeout(300);
    eq(await shapes().first().getAttribute('d'), before, 'and the toolbar resets it');
    await pick('Turkey');
    assert((await label()).includes('81 regions have values'), 'Turkey: 81 provinces: ' + await label());
    eq(await page.locator('.chart-extra svg text', { hasText: /^34$/ }).count(), 1, 'Istanbul is labelled by its plate');
    const drag = async (fx, fy, dx, dy) => { await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy); await page.mouse.down(); await page.mouse.move(box.x + box.width * fx + dx, box.y + box.height * fy + dy, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300); };
    await pick('Globe');
    const globe = await biggest(); await drag(0.5, 0.5, 120, 0);
    assert(await biggest() !== globe, 'dragging the globe turns it');
    await pick('3D columns');
    const cols = await shapes().nth(3).getAttribute('d'); await drag(0.5, 0.5, 80, 30);
    assert(await shapes().nth(3).getAttribute('d') !== cols, 'dragging 3D columns turns them');
    await pick('Network');
    const node = svg.locator('[data-layer="datasets"] circle').first(), was = await node.boundingBox();
    await page.mouse.move(was.x + was.width / 2, was.y + was.height / 2); await page.mouse.down(); await page.mouse.move(was.x + was.width / 2 - 60, was.y + was.height / 2 + 40, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
    const now = await node.boundingBox();
    assert(Math.abs(now.x - (was.x - 60)) < 6 && Math.abs(now.y - (was.y + 40)) < 6, `a dragged node follows the pointer: ${Math.round(was.x)},${Math.round(was.y)} → ${Math.round(now.x)},${Math.round(now.y)}`);
    await pick('Organization');
    const ana = await svg.locator('text', { hasText: 'Ana Ruiz' }).boundingBox();
    await page.mouse.move(ana.x + ana.width / 2, ana.y + ana.height / 2); await page.waitForTimeout(150);
    assert(/Ana Ruiz.*Code/.test(await text()), 'a person\'s tooltip: name and title: ' + await text());
    await pick('Venn');
    const all = await svg.locator('text', { hasText: /^2$/ }).boundingBox();
    await page.mouse.move(all.x + all.width / 2, all.y + all.height / 2 - 8); await page.waitForTimeout(150);
    assert(/Design ∩ Code ∩ Music/.test(await text()), 'the middle of three circles is the three: ' + await text());
    await pick('Gantt');
    assert(/Ship/.test(await label()), 'the plan, said for a screen reader: ' + await label());
    const ship = await svg.evaluate((el) => { const ps = [...el.querySelectorAll('[data-layer="datasets"] path')].filter((p) => /^M[\d.]+,[\d.]+L[\d.]+,[\d.]+L[\d.]+,[\d.]+L[\d.]+,[\d.]+Z$/.test(p.getAttribute('d')) && p.getAttribute('stroke') !== 'none'); const b = ps.at(-1).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(ship.x, ship.y); await page.waitForTimeout(150);
    assert(/milestone/.test(await text()), 'the milestone\'s tooltip: ' + await text());
    eq(problems.filter((p) => !/favicon/.test(p)).join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Server components: a shop built with `clarity build --adapter node` — the shell arrives with its hole, the fill takes its place, the island in it comes alive, and the browser got none of the server component\'s code', async () => {
  const VITE = path.join(ROOT, 'website/node_modules/vite');
  if (!fs.existsSync(VITE)) throw new Skip('Vite is not installed here (cd website && npm install)');
  // a project as it would be installed: Vite and Clarity linked in, @clarity-js/ssr copied in
  const dir = fs.mkdtempSync(path.join(work, 'shop-'));
  fs.cpSync(path.join(ROOT, 'tests/packages/fixtures/tea-shop'), dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules/@ozsarman'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules/@clarity-js'), { recursive: true });
  fs.symlinkSync(VITE, path.join(dir, 'node_modules/vite'), 'junction');
  fs.symlinkSync(ROOT, path.join(dir, 'node_modules/@ozsarman/clarityjs'), 'junction');
  fs.cpSync(path.join(ROOT, 'packages/clarity-ssr'), path.join(dir, 'node_modules/@clarity-js/ssr'), { recursive: true });
  const mode = process.env.NODE_ENV;
  const { build } = await import(pathToFileURL(path.join(dir, 'node_modules/@clarity-js/ssr/build.js')).href);
  await build({ adapter: 'node', root: dir });
  process.env.NODE_ENV = mode;
  process.env.CLARITY_NO_LISTEN = '1';
  const app = await import(pathToFileURL(path.join(dir, 'dist/server/index.mjs')).href);
  delete process.env.CLARITY_NO_LISTEN;
  const { toNodeHandler } = await import(pathToFileURL(path.join(dir, 'node_modules/@clarity-js/ssr/node.js')).href);
  const server = http.createServer(toNodeHandler(app.fetch)).listen(0, '127.0.0.1');
  await new Promise((ok) => server.once('listening', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const { page, problems } = await openPage(base + '/about');
    await page.context().addCookies([{ name: 'user', value: 'ada', url: base }]);
    const scripts = [];
    page.on('response', async (r) => { if (/\.js$/.test(r.url())) scripts.push(await r.text().catch(() => '')); });
    await page.goto(base + '/');
    await hydrated(page);
    eq(await page.locator('.basket p').innerText(), 'ada: 3 items', 'the hole has its content, for this visitor');
    eq(await page.locator('.wait').count(), 0, 'the fallback is gone');
    eq(await page.locator('template[data-clarity-fill]').count(), 0, 'the fill took its place');
    const like = page.locator('button.like');
    eq(await like.innerText(), '3');
    await like.click(); await page.waitForTimeout(100);
    eq(await like.innerText(), '4', 'the island in the fill is alive');
    assert(scripts.length >= 2, 'the page and its island were fetched: ' + scripts.length);
    assert(!scripts.some((t) => /db-password-123|secret\(/.test(t)), 'no script the browser got holds the server component\'s code');
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

async function stallOnAServer(socket) {
  const { build } = await import('esbuild');
  const { compile } = await load(path.join(ROOT, 'src/index.js'));
  // a project as it would be installed: Clarity linked in, @clarity-js/ssr copied in, the stall's files beside them
  const dir = fs.mkdtempSync(path.join(work, 'stall-'));
  fs.cpSync(path.join(ROOT, 'tests/packages/fixtures/event-stall'), dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules/@ozsarman'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules/@clarity-js'), { recursive: true });
  fs.symlinkSync(ROOT, path.join(dir, 'node_modules/@ozsarman/clarityjs'), 'junction');
  fs.cpSync(path.join(ROOT, 'packages/clarity-ssr'), path.join(dir, 'node_modules/@clarity-js/ssr'), { recursive: true });
  const plugin = { name: 'clarity', setup(b) {
    b.onResolve({ filter: /^@ozsarman\/clarityjs\/([\w-]+)$/ }, (a) => ({ path: path.join(ROOT, 'src', a.path.split('/')[2] + '.js') }));
    b.onLoad({ filter: /\.clarity$/ }, async (a) => ({ contents: compile(await fs.promises.readFile(a.path, 'utf8'), { filename: a.path, scopeKey: path.basename(a.path), runtimePath: path.join(ROOT, 'src/runtime.js') }).code, loader: 'js', resolveDir: path.dirname(a.path) }));
  } };
  await build({ entryPoints: [path.join(dir, 'entry.js')], bundle: true, format: 'esm', target: 'es2020', outfile: path.join(dir, 'main.js'), logLevel: 'silent', plugins: [plugin] });
  const bundle = fs.readFileSync(path.join(dir, 'main.js'), 'utf8');
  assert(/cart\/add/.test(bundle) && !/out_of_stock|createEventLine|price:/.test(bundle), 'the page carries the definitions and none of the server: no prices, no stock, no gate');
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><title>Corner Stall</title><div id="app"></div><script type="module" src="./main.js"></script>');
  const { createStall } = await load(path.join(dir, 'server.mjs'));
  const { createHandler } = await load(path.join(dir, 'node_modules/@clarity-js/ssr/index.js'));
  const { toNodeHandler } = await load(path.join(dir, 'node_modules/@clarity-js/ssr/node.js'));
  const stall = createStall();
  const line = toNodeHandler(createHandler({ routes: [], events: stall.line }));
  const files = (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/favicon.ico') { res.statusCode = 204; return res.end(); }
    const file = path.join(dir, u.pathname === '/' ? 'index.html' : u.pathname);
    if (!file.startsWith(dir) || file.includes('node_modules') || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  };
  const server = http.createServer((req, res) => (req.url.startsWith('/_clarity/') ? line(req, res) : files(req, res))).listen(0, '127.0.0.1');
  // 1.19: with a socket the pages talk to the line on a WebSocket; the sockets are kept here so the test can cut them
  const sockets = new Set();
  if (socket) {
    const { attachEventSocket } = await load(path.join(ROOT, 'src/events-socket.js'));
    attachEventSocket(server, stall.line);
    server.on('upgrade', (req, sock) => { sockets.add(sock); sock.on('close', () => sockets.delete(sock)); });
  }
  // another site: a page of its own, on another address, that tries to use the visitor's stall
  const other = http.createServer((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end('<!doctype html><title>Elsewhere</title><p>elsewhere</p>'); }).listen(0, '127.0.0.1');
  await Promise.all([new Promise((ok) => server.once('listening', ok)), new Promise((ok) => other.once('listening', ok))]);
  const base = `http://127.0.0.1:${server.address().port}`;
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  try {
    await context.addCookies([{ name: 'user', value: 'ada', url: base }]);
    const problems = [];
    const open = async (url = base + '/') => { const p = await context.newPage(); p.on('pageerror', (e) => problems.push('pageerror: ' + e.message)); await p.goto(url); return p; };
    const basket = (p) => p.locator('.basket').innerText();
    const shows = (p, text) => p.waitForFunction((t) => document.querySelector('.basket')?.textContent === t, text, { timeout: 15000 });
    const says = (p, text) => p.waitForFunction((t) => document.querySelector('.said')?.textContent === t, text, { timeout: 15000 });

    const page = await open();
    await page.waitForSelector('.basket');
    eq(await basket(page), '0 in the basket, 0.00');
    await page.locator('.add-fig-jam').click();
    await shows(page, '1 in the basket, 4.50');                  // the price came from the server: the page never had it
    await says(page, 'added');
    // a second page of the same visitor hears what the first one did
    const second = await open();
    await second.waitForSelector('.basket');
    eq(await basket(second), '0 in the basket, 0.00', 'a new stream starts from now');
    await page.locator('.add-rye-loaf').click();
    await shows(page, '2 in the basket, 7.70');
    await shows(second, '2 in the basket, 7.70');
    // the server's stock, not the page's wish: there was one loaf
    await page.locator('.add-rye-loaf').click();
    await says(page, 'out_of_stock');
    eq(await basket(page), '2 in the basket, 7.70');

    // what a page may not claim, tried from inside the page itself with its own cookie and token
    const forged = await page.evaluate(async () => {
      const hello = await (await fetch('/_clarity/events/hello')).json();
      const post = async (events, headers = {}) => { const r = await fetch('/_clarity/events', { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-token': hello.token, ...headers }, body: JSON.stringify({ tab: 'forged-tab', events }) }); return { status: r.status, body: await r.json() }; };
      const env = (n, data, more = {}) => ({ v: 1, name: 'cart/add', data, seq: n, id: 'forged-' + n, ...more });
      return {
        price: await post([env(1, { productId: 'fig-jam', quantity: 1, price: 0 })]),
        many: await post([env(2, { productId: 'fig-jam', quantity: 999 })]),
        who: await post([env(3, { productId: 'fig-jam', quantity: 1 }, { session: { userId: 'bob' } })]),
        theirs: await post([{ v: 1, name: 'cart/changed', data: { count: 0, total: 0 }, seq: 4, id: 'forged-4' }]),
        token: await post([env(5, { productId: 'fig-jam', quantity: 1 })], { 'x-clarity-token': 'nope' }),
        real: await post([env(6, { productId: 'no-such-thing', quantity: 1 })]),
        cookie: document.cookie,
      };
    });
    eq(forged.price.body.results[0].code, 'bad_data', 'a price of its own');
    eq(forged.many.body.results[0].code, 'bad_data', 'more than the definition allows');
    eq(forged.who.body.results[0].code, 'bad_data', 'someone else\'s name in the envelope');
    eq(forged.theirs.body.results[0].code, 'unknown_event', 'an event that is the server\'s to send');
    eq(forged.token.status, 403, 'without the token');
    eq(forged.real.body.results[0].code, 'no_such_item', 'a whole event reaches the handler, which knows its goods');
    assert(/user=ada/.test(forged.cookie) && !/__clarity_line/.test(forged.cookie), 'a script cannot read the line\'s cookie: ' + forged.cookie);
    eq(JSON.stringify(stall.baskets.get('ada')), JSON.stringify({ count: 2, total: 7.7 }), 'nothing forged changed the basket');

    // a visitor nobody knows may look and may not add
    const guest = await browser.newContext();
    const gp = await guest.newPage();
    await gp.goto(base + '/');
    await gp.locator('.add-sea-salt').click();
    await gp.waitForFunction(() => document.querySelector('.said')?.textContent === 'not_allowed', null, { timeout: 15000 });
    await guest.close();

    // another site, in the same browser: the same computer on another port (the cookie is sent, the origin is not ours),
    // and under another name (the cookie is not even sent). Neither can send for the visitor or read the token.
    const refusedBefore = stall.line.log.recent(1000).filter((r) => r.code === 'forbidden').length;
    for (const host of ['127.0.0.1', 'localhost']) {
      const evil = await open(`http://${host}:${other.address().port}/`);
      const tried = await evil.evaluate(async (target) => {
        const body = JSON.stringify({ tab: 'evil-tab-1', events: [{ v: 1, name: 'cart/add', data: { productId: 'sea-salt', quantity: 20 }, seq: 1, id: 'evil-000001' }] });
        const out = [];
        for (const init of [{ method: 'POST', mode: 'no-cors', credentials: 'include', headers: { 'content-type': 'text/plain' }, body }, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', 'x-clarity-token': 'guess' }, body }]) {
          try { const r = await fetch(target + '/_clarity/events', init); out.push(r.type + ':' + r.status); } catch { out.push('blocked'); }
        }
        try { const r = await fetch(target + '/_clarity/events/hello', { credentials: 'include' }); out.push('read:' + (await r.text()).length); } catch { out.push('blocked'); }
        // a socket from another site carries the visitor's cookie and its own origin: the line must not let it in
        out.push(await new Promise((done) => { const ws = new WebSocket(target.replace('http', 'ws') + '/_clarity/events/socket'); ws.onopen = () => { ws.close(); done('ws:opened'); }; ws.onerror = () => done('ws:refused'); setTimeout(() => done('ws:timeout'), 5000); }));
        return out.join(' ');
      }, base);
      eq(tried, 'opaque:0 blocked blocked ws:refused', `from ${host}: the plain request is sent and its answer is not shown, the one with our headers is not sent, the token cannot be read, a socket is not let in`);
      await evil.close();
    }
    eq(stall.line.log.recent(1000).filter((r) => r.code === 'forbidden').length, refusedBefore + (socket ? 4 : 2), socket ? 'the server refused both requests and both sockets at the door' : 'the server refused both at the door');
    eq(JSON.stringify(stall.baskets.get('ada')), JSON.stringify({ count: 2, total: 7.7 }), 'and the basket is as it was');
    eq(stall.goods.get('sea-salt').stock, 50);

    // the streams drop (the server's connections are cut); what is said meanwhile arrives when they open again
    eq(stall.line.stats().streams, 2);
    server.closeAllConnections();
    for (const sock of sockets) sock.destroy();
    for (let i = 0; i < 100 && stall.line.stats().streams; i++) await new Promise((r) => setTimeout(r, 20));
    eq(stall.line.stats().streams, 0, 'the server let the streams go');
    stall.line.emit((await load(path.join(dir, 'events.js'))).cartChanged, { count: 9, total: 30.25 }, { user: 'ada' });
    await shows(page, '9 in the basket, 30.25');
    await shows(second, '9 in the basket, 30.25');
    eq(stall.line.stats().streams, 2, 'both pages opened their streams again');

    const log = stall.line.log.recent(1000);
    const accepted = log.filter((r) => r.outcome === 'accepted');
    assert(accepted.length === 2 && accepted.every((r) => r.user === 'ada' && r.data.productId && !('quantity' in r.data) && /127\.0\.0\.1$/.test(r.ip)), 'two events were accepted, and the log has who, from where, and only the field the definition lets it keep');
    eq(accepted.map((r) => r.transport).join(), socket ? 'ws,ws' : 'post,post', socket ? 'the clicks went up the socket' : 'the clicks went up by POST');
    eq(problems.join(' | '), '', 'no page errors');
  } finally { await context.close(); stall.line.close(); server.closeAllConnections(); other.closeAllConnections(); server.close(); other.close(); }
}
test('Event line: a stall on a real server — a click sends a claim, the server checks it and answers down a stream to every page of that visitor; what a page may not claim is refused; another site cannot send for the visitor; a stream that drops is sent what it missed', () => stallOnAServer(false));
test('Event line over WebSocket (1.19): the same stall with the line attached to the server — the pages take a socket, the clicks go up it and the answers come down it; the same refusals; a socket that is cut opens again and is sent what it missed', () => stallOnAServer(true));

test('CSP: under a strict Content-Security-Policy with Trusted Types enforced (no unsafe-inline for scripts or styles), a Clarity app runs with nothing refused — component styles are constructed sheets, style bindings go through the CSSOM, a server component fetched from the server goes in through the policy `clarity`', async () => {
  const { build } = await import('esbuild');
  const { compile } = await load(path.join(ROOT, 'src/index.js'));
  const dir = path.join(work, 'csp');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'App.clarity'), `import { Shelf } from './Shelf.clarity'
component App() {
  state n = 1
  state open = true
  state items = [{ id: 1, t: "a" }, { id: 2, t: "b" }]
  render {
    <main>
      <p class="scoped">scoped</p>
      <p class="bound" style={ "width:" + (n * 10) + "px" }>bound</p>
      <p class="static" style="letter-spacing:3px">static</p>
      <when test={ open }><b class="shown">on</b></when>
      <list items={ items } key="id"><i>{ item.t }</i></list>
      <button on:click={ n++, open = !open, items = [...items, { id: items.length + 1, t: "c" }] }>go</button>
      <Shelf kind="tea" />
    </main>
  }
  style { .scoped { color: rgb(1, 2, 3) } }
}`);
  fs.writeFileSync(path.join(dir, 'Shelf.clarity'), `server component Shelf(kind) {
  const books = await Promise.resolve([kind])
  render { <section class="shelf"><h2>{ kind }</h2></section> }
  style { .shelf { color: rgb(4, 5, 6) } }
}`);
  fs.writeFileSync(path.join(dir, 'entry.js'), `import { mount } from '@ozsarman/clarityjs/runtime'
import { injectTransitionStyles } from '@ozsarman/clarityjs/transitions'
import App from './App.clarity'
injectTransitionStyles(['fade'])
mount(App, document.getElementById('app'))
`);
  const RUNTIME = path.join(ROOT, 'src/runtime.js');
  const plugin = { name: 'clarity', setup(b) {
    b.onResolve({ filter: /^@ozsarman\/clarityjs\/([\w-]+)$/ }, (a) => ({ path: path.join(ROOT, 'src', a.path.split('/')[2] + '.js') }));
    b.onLoad({ filter: /\.clarity$/ }, async (a) => ({ contents: compile(await fs.promises.readFile(a.path, 'utf8'), { filename: a.path, scopeKey: path.basename(a.path), runtimePath: RUNTIME, serverComponents: 'client' }).code, loader: 'js', resolveDir: path.dirname(a.path) }));
  } };
  await build({ entryPoints: [path.join(dir, 'entry.js')], bundle: true, format: 'esm', target: 'es2020', outfile: path.join(dir, 'main.js'), logLevel: 'silent', plugins: [plugin] });
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><div id="app"></div><script type="module" src="./main.js"></script>');
  // the server's side of the server component: the same file compiled for the server, rendered for real
  fs.writeFileSync(path.join(dir, 'shelf.server.mjs'), compile(fs.readFileSync(path.join(dir, 'Shelf.clarity'), 'utf8'), { filename: path.join(dir, 'Shelf.clarity'), scopeKey: 'Shelf.clarity', runtimePath: pathToFileURL(RUNTIME).href, serverComponents: 'server' }).code);
  await import(pathToFileURL(path.join(dir, 'shelf.server.mjs')).href);
  const { serverComponentById } = await import(pathToFileURL(path.join(ROOT, 'src/server-components.js')).href);
  const { renderServer } = await import(pathToFileURL(path.join(ROOT, 'src/ssr.js')).href);
  const POLICY = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'self'; require-trusted-types-for 'script'; trusted-types clarity";
  const server = http.createServer((req, res) => {
    res.setHeader('content-security-policy', POLICY);
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/_clarity/server') {
      res.setHeader('content-type', 'application/json');
      return void renderServer(serverComponentById(u.searchParams.get('c')), JSON.parse(u.searchParams.get('p')), { ns: u.searchParams.get('ns') })
        .then((got) => res.end(JSON.stringify({ html: got.html, islands: got.islands })), (e) => { res.statusCode = 500; res.end(String(e)); });
    }
    if (u.pathname === '/favicon.ico') { res.statusCode = 204; return res.end(); }
    const file = path.join(dir, u.pathname === '/' ? 'index.html' : u.pathname);
    if (!file.startsWith(dir) || !fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((ok) => server.once('listening', ok));
  try {
    const page = await browser.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' || /Refused|Trusted Type/.test(m.text())) problems.push(m.type() + ': ' + m.text()); });
    await page.addInitScript(() => { window.__violations = []; document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(e.violatedDirective + ' ' + (e.blockedURI || e.sample || ''))); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.locator('.shelf h2').waitFor({ timeout: 10000 });
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('.scoped')).color), 'rgb(1, 2, 3)', 'a component\'s scoped style applies');
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('.shelf')).color), 'rgb(4, 5, 6)', 'and a server component\'s, from its browser module');
    eq(await page.evaluate(() => document.querySelectorAll('style').length), 0, 'no <style> elements: constructed sheets');
    assert(await page.evaluate(() => document.adoptedStyleSheets.length) >= 3, 'the sheets are adopted (two components and the transitions)');
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('.bound')).width), '10px', 'style={ … } through the CSSOM');
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('.static')).letterSpacing), '3px', 'style="…" through the CSSOM');
    eq(await page.locator('.shelf h2').innerText(), 'tea', 'the server component\'s HTML went in through the policy');
    await page.locator('button').click(); await page.waitForTimeout(100);
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('.bound')).width), '20px');
    eq(await page.locator('.shown').count(), 0, '<when> follows');
    eq((await page.locator('i').allInnerTexts()).join(), 'a,b,c', '<list> follows');
    eq((await page.evaluate(() => window.__violations)).join(' | '), '', 'nothing refused by the policy');
    eq(problems.join(' | '), '', 'no errors');
    eq(await page.evaluate(() => { try { document.createElement('div').innerHTML = '<b>x</b>'; return 'allowed'; } catch { return 'refused'; } }), 'refused', 'and the page does enforce Trusted Types');
    await page.close();
  } finally { server.close(); }
});

test('MCP --make: clarity_look opens a page of this machine in a headless browser of its own and gives an agent a picture, what is on it in words and its console errors', async () => {
  const { createMcpServer } = await import(pathToFileURL(path.join(ROOT, 'src/mcp.js')).href);
  const srv = http.createServer((q, r) => {
    if (q.url !== '/') { r.statusCode = 204; return r.end(); }
    r.setHeader('content-type', 'text/html');
    r.end('<!doctype html><title>Tea</title><h1>Tea shop</h1><button>Buy</button><input name="q" value="oolong"><canvas width="10" height="10"></canvas><script>console.error("boom from the page")</script>');
  }).listen(0, '127.0.0.1');
  await new Promise((ok) => srv.once('listening', ok));
  if (process.env.CLARITY_E2E_CHROME && !process.env.CLARITY_CHROME) process.env.CLARITY_CHROME = process.env.CLARITY_E2E_CHROME;
  const s = createMcpServer({ make: true, port: 0 });
  try {
    const r = (await s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'clarity_look', arguments: { url: `http://127.0.0.1:${srv.address().port}/`, width: 640, height: 400, wait: 100 } } })).result;
    eq(r.isError, false, r.content[0]?.text);
    eq(r.content[0].type, 'image');
    const png = Buffer.from(r.content[0].data, 'base64');
    eq(png.slice(1, 4).toString(), 'PNG', 'a PNG');
    eq(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), '640x400', 'at the size asked');
    const text = r.content[1].text;
    assert(/"Tea"/.test(text) && /h1: Tea shop/.test(text) && /button: Buy/.test(text) && /text q: oolong/.test(text) && /1 canvas/.test(text), text);
    assert(/error: boom from the page/.test(text), 'its console: ' + text);
  } finally { await s.close(); srv.close(); }
});

test('Blender: the component the add-on writes draws its .glb, and the add-on\'s own live-link server (its Python, outside Blender) moves an object, the camera and a lamp in the page and sends the scene again', async () => {
  const python3 = pythonHere();
  if (!python3) throw new Skip('no Python here');
  const ADDON = path.join(ROOT, 'packages/clarity-blender');
  const dir = path.join(work, 'blender');
  fs.mkdirSync(dir, { recursive: true });
  // the component, as the add-on writes it (its own Python), for a scene with a sun
  const made = spawnSync(python3, ['-c', `from clarity_blender import convert
desc = {'name': 'Fixture', 'camera': {'location': (0, -8, 2), 'rotation': (0.7071, 0.7071, 0, 0), 'angle_y': 0.8, 'clip_start': 0.1, 'clip_end': 100, 'focus': 8},
  'world': {'color': (0.02, 0.03, 0.05), 'strength': 1},
  'lights': [{'name': 'Sun', 'type': 'SUN', 'location': (0, 0, 10), 'rotation': (1, 0, 0, 0), 'color': (1, 1, 1), 'energy': 2, 'shadow': False}]}
print(convert.to_clarity(desc, '/model.glb', 'Fixture'))`], { cwd: ADDON, encoding: 'utf8' });
  eq(made.status, 0, made.stderr);
  fs.writeFileSync(path.join(dir, 'Fixture.clarity'), made.stdout.replace('.stage { height: 100vh }', '.stage { height: 400px }'));
  const { makeGLB } = await import(pathToFileURL(path.join(ROOT, 'tests/runtime/glb-fixture.js')).href);
  fs.mkdirSync(path.join(work, 'blender-out'), { recursive: true });
  const out = await buildPage('blender-out', { stdin: { contents: `import { mount } from '@ozsarman/clarityjs/runtime'\nimport Fixture from ${JSON.stringify(path.join(dir, 'Fixture.clarity'))}\nmount(Fixture, document.getElementById('app'))\n`, resolveDir: dir, loader: 'js' } });
  fs.writeFileSync(path.join(out, 'model.glb'), makeGLB().glb);
  // the add-on's server, outside Blender: a driver that starts it and does what it is told on its input
  fs.writeFileSync(path.join(dir, 'driver.py'), `import sys, json
sys.path.insert(0, ${JSON.stringify(ADDON)})
from clarity_blender.link import LinkServer
link = LinkServer(port=0)
print(link.start(), flush=True)
for line in sys.stdin:
    cmd, _, arg = line.strip().partition(' ')
    if cmd == 'send': link.broadcast(json.loads(arg))
    elif cmd == 'glb': link.set_glb(open(arg, 'rb').read())
    elif cmd == 'quit': break
    print('ok', flush=True)
link.stop()
`);
  const driver = spawn(python3, [path.join(dir, 'driver.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = [];
  let wake = null;
  driver.stdout.setEncoding('utf8');
  let partial = '';
  driver.stdout.on('data', (d) => { const all = (partial + d).split('\n'); partial = all.pop(); lines.push(...all.map((l) => l.trim()).filter(Boolean)); if (lines.length) wake?.(); });
  const next = () => new Promise((ok) => { if (lines.length) return ok(lines.shift()); wake = () => { wake = null; ok(lines.shift()); }; });
  const tell = async (line) => { driver.stdin.write(line + '\n'); eq(await next(), 'ok'); };
  const port = Number(await next());
  const server = await staticServer(out);
  try {
    const { page, problems } = await openPage(`${server.url}/?blender=${port}`, { width: 640, height: 400 });
    const fetched = [];
    page.on('request', (r) => { if (/scene\.glb/.test(r.url())) fetched.push(r.url()); });
    const scene = () => page.evaluate(() => {
      const api = document.querySelector('.clarity-scene')?.__glscene;
      if (!api) return null;
      const all = [];
      const walk = (n) => { all.push(n); for (const c of n.children) walk(c); };
      walk(api.scene);
      const flag = all.find((n) => n.name === 'Flag'), sun = all.find((n) => n.light?.kind === 'sun');
      return { flag: flag ? [...flag.position] : null, fov: api.camera.fov, sun: sun ? sun.light.intensity : null, nodes: all.length };
    });
    let s = null;
    for (let i = 0; i < 100 && !(s = await scene())?.flag; i++) await page.waitForTimeout(100);
    assert(s?.flag, 'the .glb is drawn: ' + JSON.stringify(s));
    eq(JSON.stringify(s.flag), '[4,0.5,-1]', 'the flag where the file puts it');
    eq(Math.round(s.sun * 10) / 10, 2, 'the sun as exported');
    await tell('send ' + JSON.stringify({ type: 'transform', name: 'Flag', position: [-2, 1.5, 0.5], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] }));
    await tell('send ' + JSON.stringify({ type: 'camera', fov: 22, position: [0, 3, 12], lookAt: [0, 1, 0] }));
    await tell('send ' + JSON.stringify({ type: 'light', name: 'Sun', intensity: 6.5, color: '#ffcc88' }));
    for (let i = 0; i < 50 && (s = await scene()).fov !== 22; i++) await page.waitForTimeout(100);
    eq(JSON.stringify(s.flag), '[-2,1.5,0.5]', 'the flag moved as Blender said');
    eq(Math.round(s.fov), 22, 'the camera too');
    eq(s.sun, 6.5, 'and the sun');
    fs.writeFileSync(path.join(dir, 'again.glb'), makeGLB().glb);
    await tell('glb ' + path.join(dir, 'again.glb'));
    for (let i = 0; i < 50 && !fetched.length; i++) await page.waitForTimeout(100);
    assert(fetched.some((u) => u.endsWith(`:${port}/scene.glb?v=1`)), 'the scene is fetched again from Blender: ' + fetched.join());
    for (let i = 0; i < 50 && JSON.stringify((s = await scene()).flag) !== '[4,0.5,-1]'; i++) await page.waitForTimeout(100);
    eq(JSON.stringify(s.flag), '[4,0.5,-1]', 'the new model, as it was sent');
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); driver.stdin.write('quit\n'); driver.kill(); }
});

test('Engine: a game made from one sentence by `clarity game new` draws in its look, is played with keys, and an agent finishes its levels through its contract alone', async () => {
  const dir = path.join(work, 'games');
  fs.mkdirSync(dir, { recursive: true });
  const make = (pitch, name) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'new', pitch, '--dir', name, '--seeds', '3'], { cwd: dir, encoding: 'utf8' }); eq(r.status, 0, r.stdout + r.stderr); return path.join(dir, name); };
  const lights = make('Switch off every lantern in the night market', 'lanterns');
  const runner = make('A short platformer across neon rooftops', 'rooftops');
  const entry = `import { mountGame } from '@clarity-js/engine/view'
import { solveLights } from '@clarity-js/engine'
import { aiDiscover } from '@ozsarman/clarityjs/runtime'
import lights from ${JSON.stringify(path.join(lights, 'game.json'))}
import lightsRules from ${JSON.stringify(path.join(lights, 'rules.js'))}
import runner from ${JSON.stringify(path.join(runner, 'game.json'))}
import runnerRules from ${JSON.stringify(path.join(runner, 'rules.js'))}
const which = new URLSearchParams(location.search).get('g')
const app = document.getElementById('app')
mountGame(app, which === 'runner' ? runner : lights, which === 'runner' ? runnerRules : lightsRules)
app.firstElementChild.focus()
window.__t = { solveLights, aiDiscover }
`;
  const out = await buildPage('engine', { stdin: { contents: entry, resolveDir: dir, loader: 'js' } });
  const server = await staticServer(out);
  try {
    // the puzzle: drawn in its look, finished level after level by an agent that only reads and acts
    let { page, problems } = await openPage(server.url + '/?g=lights', { width: 520, height: 640 });
    await page.waitForFunction(() => document.querySelector('.cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
    await page.waitForTimeout(1200);
    const look = await page.evaluate(() => {
      const el = document.querySelector('.cge'), c = el.querySelector('canvas'), x = c.getContext('2d');
      const d = x.getImageData(0, 0, c.width, c.height).data, colours = new Set();
      for (let i = 0; i < d.length; i += 4 * 97) colours.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
      return { style: el.className, colours: colours.size, hud: el.querySelector('.cge-hud').textContent, m: el.__clarityGame.metrics(), contracts: window.__t.aiDiscover().map((k) => k.component) };
    });
    assert(/cge-neon-night/.test(look.style), 'the look read from the pitch: ' + look.style);
    assert(look.colours >= 4, 'the board is drawn: ' + look.colours + ' colours');
    assert(/Level 1\/3/.test(look.hud) && /lit/.test(look.hud), look.hud);
    assert(look.m.firstFrame < 3000 && look.m.fps > 10, 'first frame ' + look.m.firstFrame + ' ms, ' + look.m.fps + ' fps');
    eq(look.contracts.join(), 'Game', 'the game has a contract');
    const levels = await page.evaluate(async () => {
      const ai = window.__t.aiDiscover()[0], done = [];
      for (let n = 0; n < ai.read('levels'); n++) {
        const s = ai.read('state');
        for (const i of window.__t.solveLights(s.cells, s.w, s.h)) ai.act('press', i % s.w, Math.floor(i / s.w));
        await new Promise((r) => setTimeout(r, 120));
        done.push({ level: ai.read('level'), won: ai.read('state').won, card: document.querySelector('.cge-card.on h2')?.textContent });
        ai.act('next');
      }
      return done;
    });
    eq(levels.map((l) => `${l.level}:${l.won}`).join(' '), '1:true 2:true 3:true', 'every level finished through the contract');
    eq(levels.at(-1).card, 'All done!');
    let bad = await page.evaluate(() => { try { window.__t.aiDiscover()[0].act('teleport'); return ''; } catch (e) { return e.message; } });
    assert(/no action "teleport"/.test(bad), bad);
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
    // the runner: keys move it on the clock, the camera follows, a tap on the card restarts
    ({ page, problems } = await openPage(server.url + '/?g=runner', { width: 800, height: 450 }));
    await page.waitForFunction(() => document.querySelector('.cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
    const x0 = await page.evaluate(() => window.__t.aiDiscover()[0].read('state').x);
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(700);
    await page.keyboard.down('Space');
    await page.waitForTimeout(150);
    const mid = await page.evaluate(() => window.__t.aiDiscover()[0].read('state'));
    await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
    assert(mid.x > x0 + 2, `the keys run it: x ${x0} → ${mid.x}`);
    assert(mid.vy < 0 || !mid.onGround, 'and jump: ' + JSON.stringify(mid));
    bad = await page.evaluate(() => { const ai = window.__t.aiDiscover()[0]; ai.act('restart'); return ai.read('state').x; });
    eq(bad, x0, 'restart puts it back');
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

// a PNG of solid squares, one colour a frame, for art tests (no image library: the file is small enough to write by hand)
function squaresPNG(colours, size = 16, across = 4) {
  const W = across * size, H = Math.ceil(colours.length / across) * size, raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = colours[Math.floor(y / size) * across + Math.floor(x / size)], o = y * (1 + W * 4) + 1 + x * 4;
    if (c) { raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; raw[o + 3] = 255; }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

test('Engine art: a game with pictures of its own draws them in place of the kit\'s shapes — tiles, coins and a hero that changes frame as it runs and jumps; a part with no picture keeps its shape', async () => {
  const dir = path.join(work, 'art-games');
  fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'new', 'A short platformer across quiet hills', '--dir', 'hills', '--seeds', '2'], { cwd: dir, encoding: 'utf8' });
  eq(r.status, 0, r.stdout + r.stderr);
  const home = path.join(dir, 'hills'), game = JSON.parse(fs.readFileSync(path.join(home, 'game.json'), 'utf8'));
  // eight frames: the hero standing, running (two), in the air; a coin; earth; grass; a walker
  const C = { idle: [255, 0, 200], run: [200, 0, 255], air: [255, 120, 0], coin: [255, 255, 0], earth: [90, 60, 30], grass: [0, 200, 80], walker: [0, 220, 255] };
  game.art = { sheet: 'art.png', frame: [16, 16], fps: 10, sprites: { hero: { idle: 0, run: [1, 1], jump: 2, fall: 2 }, coin: 3, ground: 4, grass: 5, walker: 6 } };
  game.levels[0].map.push(game.levels[0].map.at(-1));            // a second row of ground: earth under the grass
  fs.writeFileSync(path.join(home, 'game.json'), JSON.stringify(game, null, 2));
  const checked = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'validate', home], { cwd: dir, encoding: 'utf8' });
  eq(checked.status, 0, 'the art passes the game\'s own check: ' + checked.stdout + checked.stderr);
  // and a mistake in it is told, with its line
  const wrong = JSON.stringify({ ...game, art: { ...game.art, sprites: { ...game.art.sprites, dragon: 3, hero: { swim: 1 } } } }, null, 2);
  fs.writeFileSync(path.join(dir, 'wrong.json'), wrong);
  const told = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'validate', path.join(dir, 'wrong.json')], { cwd: dir, encoding: 'utf8' });
  assert(told.status !== 0 && /no part called "dragon"/.test(told.stdout + told.stderr) && /does not do "swim"/.test(told.stdout + told.stderr), 'a part the kit does not have is named: ' + told.stdout + told.stderr);
  const entry = `import { mountGame } from '@clarity-js/engine/view'
import { aiDiscover } from '@ozsarman/clarityjs/runtime'
import game from ${JSON.stringify(path.join(home, 'game.json'))}
import rules from ${JSON.stringify(path.join(home, 'rules.js'))}
const app = document.getElementById('app')
mountGame(app, game, rules)
app.firstElementChild.focus()
window.__t = { aiDiscover }
`;
  const out = await buildPage('engine-art', { stdin: { contents: entry, resolveDir: dir, loader: 'js' } });
  fs.writeFileSync(path.join(out, 'art.png'), squaresPNG([C.idle, C.run, C.air, C.coin, C.earth, C.grass, C.walker]));
  const server = await staticServer(out);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 800, height: 450 });
    await page.waitForFunction(() => document.querySelector('.cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
    // how many pixels of the canvas are each of the art's colours
    const count = () => page.evaluate((C) => {
      const c = document.querySelector('.cge canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = Object.fromEntries(Object.keys(C).map((k) => [k, 0]));
      for (let i = 0; i < d.length; i += 4) for (const k in C) if (Math.abs(d[i] - C[k][0]) < 6 && Math.abs(d[i + 1] - C[k][1]) < 6 && Math.abs(d[i + 2] - C[k][2]) < 6) { n[k]++; break; }
      return n;
    }, C);
    await page.waitForFunction((C) => { const c = document.querySelector('.cge canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - C.earth[0]) < 6 && Math.abs(d[i + 1] - C.earth[1]) < 6 && Math.abs(d[i + 2] - C.earth[2]) < 6) return true; return false; }, C, { timeout: 10000 });
    await page.waitForTimeout(400);
    const still = await count();
    assert(still.grass > 2000 && still.earth > 500, 'the ground is the art\'s grass and earth: ' + JSON.stringify(still));
    assert(still.idle > 200 && still.run === 0 && still.air === 0, 'the hero stands in its standing frame: ' + JSON.stringify(still));
    assert(still.coin > 100, 'coins are their picture: ' + JSON.stringify(still));
    // it runs: the running frame; it jumps: the frame for the air
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(350);
    const running = await count();
    assert(running.run > 200 && running.idle === 0, 'running, it shows its running frame: ' + JSON.stringify(running));
    await page.keyboard.down('Space'); await page.waitForTimeout(120);
    const up = await count();
    await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
    assert(up.air > 200 && up.run === 0, 'in the air, the frame for that: ' + JSON.stringify(up));
    // the door has no picture: it is still drawn, as the kit's shape (the game is played to its end as ever)
    const state = await page.evaluate(() => window.__t.aiDiscover()[0].read('state'));
    assert(state.x > 2, 'the game runs as it did: ' + state.x);
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }

  // the two other kits that take art: a dungeon seen from above, and a shooter
  const OTHERS = {
    'top-down': { pitch: 'A dungeon crawl through quiet halls', sprites: { hero: { idle: 0, walk: 1 }, wall: 4, floor: 5, chaser: 6, gem: 3 }, must: ['idle', 'earth', 'grass'] },
    shmup: { pitch: 'Dodge slow shots among quiet stars', sprites: { ship: 0, foe: { line: 6, vee: 6, sine: 6, dive: 6, column: 6 }, shot: 3 }, must: ['idle', 'walker', 'coin'] },
  };
  for (const [kit, o] of Object.entries(OTHERS)) {
    const name = kit.replace('-', ''), made = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'new', o.pitch, '--kit', kit, '--dir', name, '--seeds', '2'], { cwd: dir, encoding: 'utf8' });
    eq(made.status, 0, made.stdout + made.stderr);
    const at = path.join(dir, name), g = JSON.parse(fs.readFileSync(path.join(at, 'game.json'), 'utf8'));
    eq(g.kit, kit);
    g.art = { sheet: 'art.png', frame: [16, 16], sprites: o.sprites };
    fs.writeFileSync(path.join(at, 'game.json'), JSON.stringify(g, null, 2));
    eq(spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'validate', at], { cwd: dir, encoding: 'utf8' }).status, 0, kit + ': its art is valid');
    const page2 = await buildPage('engine-art-' + name, { stdin: { contents: `import { mountGame } from '@clarity-js/engine/view'\nimport game from ${JSON.stringify(path.join(at, 'game.json'))}\nimport rules from ${JSON.stringify(path.join(at, 'rules.js'))}\nconst app = document.getElementById('app')\nmountGame(app, game, rules)\napp.firstElementChild.focus()\n`, resolveDir: dir, loader: 'js' } });
    fs.writeFileSync(path.join(page2, 'art.png'), squaresPNG([C.idle, C.run, C.air, C.coin, C.earth, C.grass, C.walker]));
    const srv = await staticServer(page2);
    try {
      const { page, problems } = await openPage(srv.url + '/', { width: 640, height: 640 });
      await page.waitForFunction(() => document.querySelector('.cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
      const seen = new Set();
      for (let i = 0; i < 80 && !o.must.every((k) => seen.has(k)); i++) {
        const n = await page.evaluate((C) => {
          const c = document.querySelector('.cge canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = {};
          for (let i = 0; i < d.length; i += 4) for (const k in C) if (Math.abs(d[i] - C[k][0]) < 6 && Math.abs(d[i + 1] - C[k][1]) < 6 && Math.abs(d[i + 2] - C[k][2]) < 6) { n[k] = (n[k] || 0) + 1; break; }
          return n;
        }, C);
        for (const k in n) if (n[k] > 40) seen.add(k);
        await page.waitForTimeout(100);
      }
      assert(o.must.every((k) => seen.has(k)), kit + ': its parts are drawn from the art (' + o.must.join(', ') + '): saw ' + [...seen].join(', '));
      eq(problems.join(' | '), '', kit + ': no page errors');
      await page.close();
    } finally { await srv.close(); }
  }
});

test('Engine kits: a game of each of the six kits after the first two draws in its look, answers the keys or the pointer, and is played through its contract', async () => {
  const dir = path.join(work, 'kits');
  fs.mkdirSync(dir, { recursive: true });
  const PITCHES = { td: 'A twin-stick dungeon crawl in neon halls', sh: 'Dodge glowing shots in a neon nebula', rc: 'A night race along the coast road', cb: 'Four in a row with lanterns against a careful rival', ex: 'Find the lost lighthouse lamp on a foggy island', pt: 'Knock down the tea-glass tower with a few throws' };
  for (const [n, p] of Object.entries(PITCHES)) { const r = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'new', p, '--dir', n, '--seeds', '2'], { cwd: dir, encoding: 'utf8' }); assert(fs.existsSync(path.join(dir, n, 'game.json')), r.stdout + r.stderr); }
  const names = Object.keys(PITCHES);
  const entry = `import { mountGame } from '@clarity-js/engine/view'
${names.map((n) => `import g_${n} from ${JSON.stringify(path.join(dir, n, 'game.json'))}`).join('\n')}
const games = { ${names.map((n) => `${n}: g_${n}`).join(', ')} }
const app = document.getElementById('app')
mountGame(app, games[new URLSearchParams(location.search).get('g')])
app.firstElementChild.focus()
`;
  const out = await buildPage('kits', { stdin: { contents: entry, resolveDir: dir, loader: 'js' } });
  const server = await staticServer(out);
  const colours = (page) => page.evaluate(() => { const c = document.querySelector('.cge canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, set = new Set(); for (let i = 0; i < d.length; i += 4 * 61) set.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return set.size; });
  const state = (page) => page.evaluate(() => document.querySelector('.cge').__clarity_ai__.read('state'));
  try {
    for (const n of names) {
      const { page, problems } = await openPage(`${server.url}/?g=${n}`, { width: 900, height: 600 });
      await page.waitForFunction(() => document.querySelector('.cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
      await page.waitForTimeout(400);
      assert((await colours(page)) >= 5, `${n}: drawn (${await colours(page)} colours)`);
      const s0 = await state(page);
      if (n === 'td' || n === 'ex') {
        await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight');
        const s1 = await state(page); assert(s1.x > s0.x + 0.5, `${n}: the keys walk it (${s0.x} → ${s1.x})`);
      } else if (n === 'sh') {
        await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(400); await page.keyboard.up('ArrowLeft');
        const s1 = await state(page); assert(s1.x < s0.x - 1, `${n}: the keys fly it (${s0.x} → ${s1.x})`);
      } else if (n === 'rc') {
        await page.keyboard.down('ArrowUp'); await page.waitForTimeout(900); await page.keyboard.up('ArrowUp');
        const s1 = await state(page); assert(s1.speed > 5 && Math.hypot(s1.x - s0.x, s1.y - s0.y) > 3, `${n}: the throttle drives it: ${JSON.stringify(s1)}`);
      } else if (n === 'cb') {
        await page.keyboard.press('4');
        const s1 = await state(page); eq(s1.cells.filter((v) => v === 1).length, 1, 'a key drops a token'); eq(s1.cells.filter((v) => v === 2).length, 1, 'and the rival answers');
        const box = await page.locator('.cge canvas').boundingBox();
        await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.5);
        eq((await state(page)).cells.filter((v) => v === 1).length, 2, 'a click on a column drops one there');
      } else if (n === 'pt') {
        await page.evaluate(() => document.querySelector('.cge').__clarity_ai__.act('throw', 22, 1));
        await page.waitForFunction(() => !document.querySelector('.cge').__clarity_ai__.read('state').busy, null, { timeout: 15000 });
        const s1 = await state(page); eq(s1.shots, s0.shots - 1, 'a throw through the contract');
        assert(JSON.stringify(s1.bodies.slice(0, 3)) !== JSON.stringify(s0.bodies.slice(0, 3)) || s1.down > 0, 'the tower was hit');
      }
      // the contract: what may be read, what may be done, and a restart
      const c = await page.evaluate(() => { const ai = document.querySelector('.cge').__clarity_ai__; return { actions: Object.keys(ai.actionable), params: ai.params, title: ai.read('title'), levels: ai.read('levels') }; });
      eq(c.levels, 3, `${n}: three levels`);
      assert(c.actions.includes('restart') && c.actions.includes('next'), `${n}: ${c.actions}`);
      if (c.actions.includes('input')) assert(c.params.input.length >= 2, `${n}: input's parameters are named: ${c.params.input}`);
      await page.evaluate(() => document.querySelector('.cge').__clarity_ai__.act('next'));
      eq(await page.evaluate(() => document.querySelector('.cge').__clarity_ai__.read('level')), 2, `${n}: next level`);
      eq(problems.join(' | '), '', `${n}: no page errors`);
      await page.close();
    }
  } finally { await server.close(); }
});

test('Engine editor: the /make page makes a game, a map is painted cell by cell and undone, the bots are asked, and the level is played where it is edited', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/make', { width: 1300, height: 1000 });
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* none */ } });
    await page.reload();
    await page.waitForFunction(() => /top-down/.test(document.querySelector('.make-status')?.textContent ?? ''), null, { timeout: 30000 });
    const ed = () => page.evaluate(() => { const e = document.querySelector('.cge-ed').__clarityEditor; const m = e.game().levels[e.level()].map; return { cells: m.join('').split('E').length - 1, rows: m.length, cols: m[0].length }; });
    const before = await ed();
    await page.locator('.cge-ed-tiles button', { hasText: 'Chaser' }).click();
    const box = await page.locator('.cge-ed-stage canvas').boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.56, box.y + box.height * 0.5, { steps: 6 }); await page.mouse.up();
    const painted = await ed();
    assert(painted.cells > before.cells, `chasers painted: ${before.cells} → ${painted.cells}`);
    await page.locator('.cge-ed button', { hasText: /^Undo$/ }).click();
    eq((await ed()).cells, before.cells, 'undone');
    await page.locator('.cge-ed button', { hasText: '+ Column' }).click();
    eq((await ed()).cols, before.cols + 1, 'a column more');
    await page.locator('.cge-ed button', { hasText: 'Ask the bots' }).click();
    await page.waitForFunction(() => /planner: \d+% finished/.test(document.querySelector('.cge-ed-out')?.textContent ?? ''), null, { timeout: 30000 });
    await page.locator('.cge-ed button', { hasText: /^Play$/ }).click();
    await page.waitForFunction(() => document.querySelector('.cge-ed-stage .cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
    eq(await page.evaluate(() => document.querySelector('.cge-ed-stage .cge').__clarity_ai__.read('levels')), 1, 'the level alone is played');
    await page.locator('.cge-ed button', { hasText: 'Back to editing' }).click();
    eq(await page.locator('.cge-ed-stage .cge').count(), 0);
    // kept between visits
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.cge-ed')?.__clarityEditor, null, { timeout: 30000 });
    eq((await ed()).cols, before.cols + 1, 'the change is still there after a reload');
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Engine export (E3 gate): one HTML file opened from the disk and an itch.io zip unpacked and served both play the game to its end through its contract; its music is heard and its effects follow its events', async () => {
  const dir = path.join(work, 'export');
  fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'new', 'Switch off every lantern in the night market', '--dir', 'lanterns', '--seeds', '2'], { cwd: dir, encoding: 'utf8' });
  eq(r.status, 0, r.stdout + r.stderr);
  const g = path.join(dir, 'lanterns');
  // installed as a person installs it: Clarity and its Vite (when this machine has them), the engine
  fs.mkdirSync(path.join(g, 'node_modules/@ozsarman'), { recursive: true }); fs.mkdirSync(path.join(g, 'node_modules/@clarity-js'), { recursive: true });
  fs.symlinkSync(ROOT, path.join(g, 'node_modules/@ozsarman/clarityjs'), 'junction');
  fs.cpSync(path.join(ROOT, 'packages/clarity-engine'), path.join(g, 'node_modules/@clarity-js/engine'), { recursive: true });
  const vite = path.join(ROOT, 'website/node_modules/vite');
  if (fs.existsSync(vite)) fs.symlinkSync(vite, path.join(g, 'node_modules/vite'), 'junction');
  const ex = spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), 'game', 'export', '.', '--target', 'html,itch', '--json'], { cwd: g, encoding: 'utf8' });
  eq(ex.status, 0, ex.stdout + ex.stderr);
  const [html, itch] = JSON.parse(ex.stdout);
  const file = path.join(html.out, html.files[0].name);
  // the itch.io zip, unpacked by Python's zipfile (not by the code that wrote it)
  const unpacked = path.join(dir, 'itch');
  const python3 = pythonHere(), py = !python3 ? { error: true } : spawnSync(python3, ['-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; z.extractall(sys.argv[2]); print(",".join(sorted(z.namelist())))', path.join(itch.out, itch.files[0].name), unpacked], { encoding: 'utf8' });
  if (!py.error) { eq(py.status, 0, py.stderr); assert(py.stdout.trim().split(',').includes('index.html'), 'index.html at the root of the zip: ' + py.stdout); }
  else {                                                          // no Python here: the zip read by its own table of contents, with Node's zlib
    const buf = fs.readFileSync(path.join(itch.out, itch.files[0].name)), names = [];
    let end = buf.length - 22; while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
    assert(end >= 0, 'the zip has its end record');
    for (let i = 0, at = buf.readUInt32LE(end + 16); i < buf.readUInt16LE(end + 10); i++) {
      const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nameLength = buf.readUInt16LE(at + 28), local = buf.readUInt32LE(at + 42);
      const name = buf.toString('utf8', at + 46, at + 46 + nameLength);
      at += 46 + nameLength + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
      names.push(name); if (name.endsWith('/')) continue;
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28), raw = buf.subarray(start, start + size);
      fs.mkdirSync(path.dirname(path.join(unpacked, name)), { recursive: true });
      fs.writeFileSync(path.join(unpacked, name), method === 0 ? raw : zlib.inflateRawSync(raw));
    }
    assert(names.includes('index.html'), 'index.html at the root of the zip: ' + names);
  }
  const server = await staticServer(unpacked);
  const playThrough = async (page) => {
    await page.waitForFunction(() => document.querySelector('.cge')?.__clarityGame?.metrics().firstFrame != null, null, { timeout: 15000 });
    // a press first (browsers keep sound off until one), then the levels solved through the contract
    const box = await page.locator('.cge canvas').boundingBox();
    await page.mouse.click(box.x + 4, box.y + box.height - 4);
    return page.evaluate(async () => {
      const ai = document.querySelector('.cge').__clarity_ai__, done = [];
      const solve = (cells, w, h) => {            // lights out by elimination over GF(2), written here: the page has only its bundle
        const n = w * h, rows = [];
        for (let i = 0; i < n; i++) { const row = new Array(n + 1).fill(0), x = i % w, y = Math.floor(i / w); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) row[yy * w + xx] = 1; } row[n] = cells[i] ? 1 : 0; rows.push(row); }
        let r = 0; const piv = [];
        for (let c = 0; c < n && r < n; c++) { let p = r; while (p < n && !rows[p][c]) p++; if (p === n) continue; [rows[r], rows[p]] = [rows[p], rows[r]]; for (let k = 0; k < n; k++) if (k !== r && rows[k][c]) for (let j = c; j <= n; j++) rows[k][j] ^= rows[r][j]; piv.push(c); r++; }
        return piv.map((c, i) => (rows[i][n] ? c : -1)).filter((c) => c >= 0);
      };
      for (let k = 0; k < ai.read('levels'); k++) {
        const st = ai.read('state');
        for (const i of solve(st.cells, st.w, st.h)) ai.act('press', i % st.w, Math.floor(i / st.w));
        await new Promise((r) => setTimeout(r, 80));
        done.push(ai.read('state').won);
        ai.act('next');
      }
      return { done, sound: document.querySelector('.cge').__clarityGame.sound() };
    });
  };
  try {
    let { page, problems } = await openPage(pathToFileURL(file).href, { width: 600, height: 700 });
    let res = await playThrough(page);
    eq(res.done.join(), 'true,true,true', 'the one file, from the disk: every level finished');
    eq(res.sound.mood, 'playful'); assert(res.sound.heard.includes('click') && res.sound.heard.includes('win'), 'its effects followed its events: ' + res.sound.heard.slice(0, 8));
    eq(problems.join(' | '), '', 'no page errors (file)');
    await page.close();
    ({ page, problems } = await openPage(server.url + '/index.html', { width: 600, height: 700 }));
    res = await playThrough(page);
    eq(res.done.join(), 'true,true,true', 'the itch.io zip, served: every level finished');
    eq(problems.join(' | '), '', 'no page errors (itch)');
    await page.close();
  } finally { await server.close(); }
});

test('Engine sound: music composed from the seed is drawn offline and is heard in every mood; the effects are made too', async () => {
  const out = await buildPage('sound', { stdin: { contents: `import { compose, renderMusic, EFFECTS } from '@clarity-js/engine'\nwindow.__s = { compose, renderMusic, EFFECTS }\n`, resolveDir: ROOT, loader: 'js' } });
  const server = await staticServer(out);
  try {
    const { page, problems } = await openPage(server.url, { width: 400, height: 300 });
    await page.waitForFunction(() => window.__s, null, { timeout: 10000 });
    const levels = await page.evaluate(async () => {
      const out = {};
      for (const mood of ['calm', 'playful', 'tense']) {
        const buf = await window.__s.renderMusic(window.__s.compose({ seed: 'test', mood, bars: 4 }), 3);
        const d = buf.getChannelData(0); let sum = 0, peak = 0; for (let i = 0; i < d.length; i++) { sum += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); }
        out[mood] = { rms: Math.sqrt(sum / d.length), peak, clipped: peak > 1 };
      }
      return out;
    });
    for (const [mood, v] of Object.entries(levels)) { assert(v.rms > 0.01, `${mood}: heard (rms ${v.rms})`); assert(!v.clipped, `${mood}: not clipped (peak ${v.peak})`); }
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Engine editor and agent: Easier and Harder change the level by the kit\'s smallest step, and a request written for the agent is answered through the editor\'s contract as a step Undo takes back', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/make', { width: 1300, height: 1100 });
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* none */ } });
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.cge-ed')?.__clarity_ai__, null, { timeout: 30000 });
    const lvl = () => page.evaluate(() => { const ai = document.querySelector('.cge-ed').__clarity_ai__; return ai.read('game').levels[ai.read('level')]; });
    const before = await lvl();
    await page.locator('.cge-ed button', { hasText: /^Harder$/ }).click();
    const harder = await lvl();
    assert(JSON.stringify(harder) !== JSON.stringify(before), 'Harder changed it');
    await page.waitForFunction(() => /planner: \d+%/.test(document.querySelector('.cge-ed-out')?.textContent ?? ''), null, { timeout: 30000 });
    await page.locator('.cge-ed button', { hasText: /^Undo$/ }).click();
    eq(JSON.stringify(await lvl()), JSON.stringify(before), 'and Undo took it back');
    // a request for the agent, answered (as an agent over clarity mcp would) through the contract
    await page.locator('.cge-ed-ask input').fill('Hide a gem behind the first door');
    await page.locator('.cge-ed-ask button').click();
    const req = await page.evaluate(() => document.querySelector('.cge-ed').__clarity_ai__.read('requests'));
    eq(req.length, 1); eq(req[0].text, 'Hide a gem behind the first door');
    const bad = await page.evaluate(() => { try { document.querySelector('.cge-ed').__clarity_ai__.act('setLevel', 0, { map: ['###'] }, 'broken'); return ''; } catch (e) { return e.message; } });
    assert(/that level has mistakes/.test(bad), 'a broken level is refused with its mistakes: ' + bad);
    await page.evaluate((id) => { const ai = document.querySelector('.cge-ed').__clarity_ai__; const g = ai.read('game'), l = g.levels[ai.read('level')]; const m = [...l.map]; const y = m.findIndex((r) => r.includes('.')); const x = m[y].indexOf('.'); m[y] = m[y].slice(0, x) + 'o' + m[y].slice(x + 1); ai.act('setLevel', ai.read('level'), { ...l, map: m }, 'a gem by the first door', id); }, req[0].id);
    eq((await page.evaluate(() => document.querySelector('.cge-ed').__clarity_ai__.read('requests'))).length, 0, 'the request is answered');
    assert(/a gem by the first door/.test(await page.locator('.cge-ed').textContent()), 'what the agent did is said');
    const gems = (l) => l.map.join('').split('o').length - 1;
    eq(gems(await lvl()), gems(before) + 1, 'the gem is there');
    await page.locator('.cge-ed button', { hasText: /^Undo$/ }).click();
    eq(gems(await lvl()), gems(before), 'Undo takes the agent\'s change back');
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Engine: the docs page makes a game from the sentence written in it, in the browser, and it can be played', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/docs/engine', { width: 1300, height: 1000 });
    await page.waitForFunction(() => /^Ready: /.test(document.querySelector('.eng-status')?.textContent ?? ''), null, { timeout: 30000 });
    assert(/Lantern Night Market/.test(await page.locator('.eng-status').textContent()), 'the first example is made on arrival');
    await page.locator('#eng-pitch').fill('Slide the tiles of a broken mosaic back into place');
    await page.locator('.eng-row button').click();
    await page.waitForFunction(() => /Tiles Mosaic/.test(document.querySelector('.eng-status')?.textContent ?? ''), null, { timeout: 30000 });
    const r = await page.evaluate(() => { const ai = document.querySelector('.eng-stage .cge').__clarity_ai__; const before = ai.read('state').used; const m = ai.read('legal')[0]; ai.act(m.act, ...m.args); return { before, after: ai.read('state').used, goal: ai.read('state').goal, checks: document.querySelectorAll('.eng-report li').length }; });
    eq(r.goal, 'slide'); eq(r.after, r.before + 1, 'a move is played');
    assert(r.checks >= 5, 'the bots\' report is shown: ' + r.checks);
    eq(problems.join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Animation: the docs page — a tween and a spring sent to one place both get there, a list slides into its new order (FLIP), and a card thrown with the pointer goes on after it is let go', async () => {
  const out = await builtSite();
  if (!out) throw new Skip('Vite is not installed here (cd website && npm install)');
  const server = await staticServer(out, { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/docs/animation', { width: 1300, height: 1000 });
    await page.locator('.anim-list li').first().waitFor({ timeout: 30000 });
    await page.locator('button', { hasText: 'Send both somewhere new' }).click();
    await page.waitForTimeout(120);
    const widths = () => page.locator('.anim-bar').evaluateAll((els) => els.map((e) => e.style.width));
    const moving = await widths();
    await page.waitForTimeout(2200);
    const settled = await widths();
    assert(moving[0] !== settled[0], 'the tween was on its way: ' + moving + ' → ' + settled);
    assert(Math.abs(parseFloat(settled[0]) - parseFloat(settled[1])) < 0.05, 'both got to the same place: ' + settled);    // a spring still settling may be a hair off
    await page.locator('button', { hasText: 'Best first' }).click(); await page.waitForTimeout(90);
    const sliding = await page.locator('.anim-list li').evaluateAll((els) => els.filter((e) => /translate/.test(e.style.transform)).length);
    assert(sliding > 0, 'the rows are sliding from where they were');
    await page.waitForTimeout(900);
    eq((await page.locator('.anim-list li span').allInnerTexts()).join(), '9,8,7,6,4', 'and land in the new order');
    eq(await page.locator('.anim-list li').evaluateAll((els) => els.filter((e) => /translate\((?!0px, 0px)/.test(e.style.transform)).length), 0, 'with nothing left out of place');
    const card = page.locator('.anim-card'), c0 = await card.boundingBox();
    await page.mouse.move(c0.x + 30, c0.y + 15); await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(c0.x + 30 + i * 28, c0.y + 15 + i * 6); await page.waitForTimeout(8); }
    const atRelease = await card.boundingBox();
    await page.mouse.up(); await page.waitForTimeout(1000);
    const after = await card.boundingBox();
    assert(after.x > atRelease.x + 20, `thrown: it went on after it was let go (${Math.round(atRelease.x)} → ${Math.round(after.x)})`);
    const table = await page.locator('.anim-table').boundingBox();
    assert(after.x + after.width <= table.x + table.width + 1, 'and stayed inside its box');
    eq(problems.filter((p) => !/favicon/.test(p)).join(' | '), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('Ticket Hall: Clarity components drawn into the scene with <Panel>: where the browser has HTML-in-Canvas the board and the machine\'s screen are inside the canvas and the pointer finds their buttons where they are drawn; a destination is chosen, a ticket bought and printed with its own panel; switched to DOM in front, the same components still work', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/TicketHall.html`, { width: 1200, height: 760 });
  await page.waitForSelector('.machine .buy', { timeout: 60000 });
  await page.waitForTimeout(2500);
  const look = () => page.evaluate(() => ({
    how: document.querySelector('.hall-how').textContent,
    panels: [...document.querySelectorAll('.clarity-panel')].map((p) => [p.className.split(' ')[1], p.dataset.panel, p.parentElement.tagName]),
    pay: (() => { const b = document.querySelector('.machine .buy'), r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, hit: hit === b || b.contains(hit) }; })(),
  }));
  const first = await look(), canvas = first.panels.every((p) => p[1] === 'canvas' && p[2] === 'CANVAS'), overlay = first.panels.every((p) => p[1] === 'overlay' && p[2] === 'DIV');
  assert(canvas || overlay, 'the panels are drawn one way or the other: ' + JSON.stringify(first.panels));
  assert(canvas ? /draws the interface into the scene/.test(first.how) : /cannot draw HTML/.test(first.how), 'and the page says which: ' + first.how);
  await page.getByRole('button', { name: 'Machine' }).click();
  await page.waitForTimeout(2200);
  const near = await look();
  assert(near.pay.w > 60 && near.pay.hit, 'close to the machine, the pay button is where it is drawn, and the pointer finds it there: ' + JSON.stringify(near.pay));
  await page.getByRole('combobox', { name: 'Destination' }).selectOption('Lighthouse');
  await page.getByRole('button', { name: 'Return' }).click();
  await page.getByRole('button', { name: 'More' }).click();
  eq(await page.textContent('.machine .buy'), 'Pay 25.92', 'a return to the Lighthouse for two');
  await page.locator('.machine .buy').click();
  await page.waitForTimeout(1600);
  eq(await page.textContent('.ticket b'), 'Lighthouse', 'the ticket is printed, with its own panel');
  await page.locator('.hall-check input').check();
  await page.waitForTimeout(800);
  const front = await look();
  assert(front.panels.every((p) => p[1] === 'overlay' && p[2] === 'DIV'), 'switched: every panel stands in front as DOM: ' + JSON.stringify(front.panels));
  await page.getByRole('button', { name: 'Single' }).click();
  eq(await page.textContent('.machine .buy'), 'Pay 14.40', 'and the same component still works, its state kept');
  console.log(`    \x1b[90mTicket Hall: panels drawn ${canvas ? 'into the canvas (HTML-in-Canvas)' : 'in front, as DOM (no HTML-in-Canvas here)'}\x1b[0m`);
  eq(problems.join(' | '), '', 'no page errors');
});

test('Many lamps: the same eight lamps drawn as the eight every lit surface adds up and drawn from the cells give the same picture, matte and shiny, in every maker of lit surfaces; 256 lamps on a grid each light the floor under them and leave the floor between them dark', async () => {
  const dir = await buildPage('many-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/many-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 420, height: 300 });
    await page.waitForFunction(() => window.__many, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__many), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify({ ...r, grid: { stats: r.grid.stats } }));
    assert(r.none.every((v) => v < 0.01), 'no lamp: a dark floor: ' + all(r.none));
    const close = (a, b, by) => a.every((v, k) => Math.abs(v - b[k]) <= by);
    r.points.forEach((q, i) => {
      assert(close(r.cells.matte[i], r.eight.matte[i], 0.01) && close(r.cells.shiny[i], r.eight.shiny[i], 0.01), `at ${q}: from the cells ${all([r.cells.matte[i], r.cells.shiny[i]])}, among the eight ${all([r.eight.matte[i], r.eight.shiny[i]])}`);
    });
    assert(r.eight.matte.filter((c) => Math.max(...c) > 0.05).length >= 10, 'the lamps light most of the points looked at: ' + all(r.eight.matte));
    assert(r.mostApart <= 3, 'over the whole picture the two differ by at most ' + r.mostApart + ' of 255');
    assert(close(r.textured, r.matteAt, 0.01) && close(r.physical, r.matteAt, 0.01), 'textured() and physical() are lit from the cells as standard() is: ' + all([r.matteAt, r.textured, r.physical]));
    const seen = r.onScreen.filter(Boolean).length, dim = r.grid.under.filter((c, i) => r.onScreen[i] && Math.max(...c) < 0.05);
    assert(seen > 150 && dim.length === 0, `every lamp of the grid in the picture (${seen}) lights the floor under it: ${dim.length} do not`);
    assert(r.grid.between.length > 60 && r.grid.between.every((c) => Math.max(...c) < 0.01), `between their reaches the floor stays dark (${r.grid.between.length} points): ` + all(r.grid.between.filter((c) => Math.max(...c) >= 0.01).slice(0, 4)));
    assert(r.grid.stats.lamps >= seen && r.grid.stats.busiest < 40, 'the cells: ' + all(r.grid.stats));
    console.log(`    \x1b[90m256 lamps: sorted into cells in ${r.binMs} ms; a picture of them ${r.frameMs} ms (30 drawn); the busiest cell ${r.grid.stats.busiest}\x1b[0m`);
    eq(problems.join(' | '), '', 'no page errors');
  } finally { await server.close(); }
});

test('Area light: a glowing rectangle lights a matte floor by exactly the share of the sky it fills, cut at the horizon; a mirror shows it where it is and as bright as it is; far and small it is a lamp of its size; lights add up and go out; and with areaShadows it throws shadows whose edge is soft, sharp where things touch and wider with distance and with the light\'s size', async () => {
  const dir = await buildPage('area-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/area-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 420, height: 300 });
    await page.waitForFunction(() => window.__area, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__area), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const { areaLit, areaSeen, unit, sub } = await import('../runtime/area-math.js');
    const up = [0, 1, 0], three = (c) => c.map((v) => +v.toFixed(3)), dark = (c) => c.every((v) => v < 0.012);
    const near = (seen, want, by, what) => assert(seen.every((v, k) => Math.abs(v - want[k]) <= by + 0.04 * want[k]), `${what}: ${all(seen)} read, ${all(three(want))} worked out`);
    const worked = (o, q, matte, f0, rough, kind = 1) => areaLit(q, up, unit(sub(r.eye, q)), o.light.at, o.light.X, o.light.Y, o.light.shows, matte, f0, rough, kind);
    const grey = [0.8, 0.8, 0.8], glassy = [0.04, 0.04, 0.04], steel = [0.56, 0.57, 0.58], none = [0, 0, 0];
    assert(dark(r.none), 'no light: a dark floor: ' + all(r.none));

    // a level panel over a matte floor
    const lv = r.level;
    lv.points.forEach((q, i) => near(lv.seen[i], worked(lv, q, grey, glassy, 1), 0.01, 'a matte floor under a level panel, at ' + q));
    const share = areaSeen([0, 0, 0], up, lv.light.at, lv.light.X, lv.light.Y).share;
    near([lv.seen[0][1]], [0.8 * 6 * share], 0.01, `straight under it the panel fills ${share.toFixed(4)} of the sky as the floor sees it: so much of its light is sent on`);
    assert(lv.seen[0][1] > lv.seen[1][1] && lv.seen[1][1] > lv.seen[2][1], 'less to the side, less still further off: ' + all(lv.seen));
    near(lv.textured, lv.seen[0], 0.005, 'textured() is lit by it as standard() is'); near(lv.physical, lv.seen[0], 0.005, 'and physical()');
    eq(all(lv.corners.map((c) => c.map((v) => Math.round(v * 100) / 100))), '[[-1,3,-0.5],[1,3,-0.5],[1,3,0.5],[-1,3,0.5]]', 'its corners');
    const a = lv.adds;
    near(a.both, a.red.map((v, k) => v + a.blue[k]), 0.01, 'two lights: what each gives, added');
    assert(a.red[0] > 2.5 * a.red[2] && a.blue[2] > 2.5 * a.blue[0], 'each in its colour: ' + all([a.red, a.blue]));
    assert(dark(lv.out), 'both put out: dark: ' + all(lv.out));

    // upright, a third of it below the floor
    const upr = r.upright;
    upr.points.forEach((q, i) => near(upr.seen[i], worked(upr, q, grey, glassy, 1), 0.01, 'a floor before an upright panel that goes below it, at ' + q));
    const whole = areaSeen([0, 0, 0], up, [0, 1.5, -2], [-1, 0, 0], [0, 1.5, 0]).share, cut = areaSeen([0, 0, 0], up, upr.light.at, upr.light.X, upr.light.Y).share;
    assert(Math.abs(upr.seen[0][1] - 0.8 * 3 * cut) < 0.012 && cut > 0.02, `only what is above the floor lights it: ${upr.seen[0][1]} read, ${(0.8 * 3 * cut).toFixed(3)} worked out for the part above (${(0.8 * 3 * whole).toFixed(3)} were the panel lifted clear)`);
    assert(dark(upr.behind), 'behind it: dark: ' + all(upr.behind));

    // a light that fills the sky
    // a disc, an ellipse and a tube
    eq(r.disc.kind + ' ' + r.ellipse.kind + ' ' + r.tube.kind + ' ' + r.disc.corners + ' ' + r.tube.corners, '2 2 3 12 4', 'the shapes, as the shader is told of them');
    r.disc.points.forEach((q, i) => { near(r.disc.seen[i], worked(r.disc, q, grey, glassy, 1, 2), 0.01, 'a matte floor under a disc, at ' + q); near(r.disc.satin[i], worked(r.disc, q, grey, glassy, 0.35, 2), 0.012, 'a satin floor under a disc, at ' + q); });
    near([r.disc.seen[0][1]], [0.8 * 6 * (1 / 10)], 0.01, 'straight under a disc of radius 1, 3 up: r² / (r² + h²) of its light is sent on');
    r.ellipse.points.forEach((q, i) => near(r.ellipse.seen[i], worked(r.ellipse, q, grey, glassy, 1, 2), 0.01, 'under an ellipse, at ' + q));
    assert(r.ellipse.seen[0][1] < r.disc.seen[0][1] * 0.85 && r.ellipse.seen[0][1] > r.disc.seen[0][1] * 0.6, 'an ellipse 3 by 1 has three quarters of the disc\'s area, and gives about that much: ' + all([r.ellipse.seen[0], r.disc.seen[0]]));
    r.tube.points.forEach((q, i) => { near(r.tube.seen[i], worked(r.tube, q, grey, glassy, 1, 3), 0.01, 'a matte floor under a tube, at ' + q); near(r.tube.satin[i], worked(r.tube, q, grey, glassy, 0.35, 3), 0.012, 'a satin floor under a tube, at ' + q); });
    near([r.tube.seen[0][1]], [0.8 * 40 * (2 * 0.05 / Math.PI) * (1.5 / (1.5 * 1.5 + 4) + Math.atan(1.5 / 2) / 2)], 0.01, 'straight under a tube 3 long and 10 cm thick, 2 up: a line of light of that thickness');
    assert(r.tube.seen[0][1] > 0.15 && dark(r.tube.under), 'and a tube under the floor does not light its top: ' + all(r.tube.under));
    near(r.sky.seen, worked(r.sky, [0, 0, 0], [1, 1, 1], glassy, 1), 0.008, 'a white floor under a light that fills its sky');
    assert(Math.abs(r.sky.seen[1] - 0.7) < 0.015, 'is as bright as the light\'s own face (0.7): ' + all(r.sky.seen));

    // a mirror
    const m = r.mirror;
    m.inside.forEach((q, i) => near(m.in[i], worked(m, q, none, steel, 0), 0.012, 'the panel seen in a steel mirror, at ' + q));
    const F = 0.57 + 0.43 * Math.pow(1 - unit(sub(r.eye, m.inside[0]))[1], 5);
    near([m.in[0][1]], [0.9 * F], 0.012, 'in the mirror the panel is as bright as its face, less what the steel keeps');
    assert(m.out.every(dark), 'and beside its picture the mirror is dark: ' + all(m.out));
    assert(Math.abs(m.wide - m.wideWorked) <= 2.5 && Math.abs(m.high - m.highWorked) <= 2.5, `its picture in the mirror is ${m.wide} pixels by ${m.high}; worked out from where it hangs: ${m.wideWorked.toFixed(1)} by ${m.highWorked.toFixed(1)}`);

    // far and small: a lamp of its size; between a lamp and a mirror
    const f = r.far, b = r.between;
    f.points.forEach((q, i) => near(f.seen[i], worked(f, q, none, steel, f.rough), 0.012, 'rough steel under a small panel far above, at ' + q));
    const q0 = f.points[0], L = unit(sub(f.light.at, q0)), size = 0.16 * L[1] / 64 / (1 + (32 / 7) ** 2 / 64), al = f.rough * f.rough, lamp = 300 * size * (0.57 + 0.43 * Math.pow(1 - L[1], 5)) * L[1] / (Math.PI * al * al) * 0.5 / (2 * L[1] * Math.sqrt(al * al + (1 - al * al) * L[1] * L[1]));
    near([f.seen[0][1]], [lamp], 0.012, 'where the floor mirrors it: what a lamp of its area and brightness would give');
    b.points.forEach((q, i) => near(b.seen[i], worked(b, q, none, steel, b.rough), 0.012, 'smoother steel under a wider panel, at ' + q));
    assert(dark(r.dark), 'put out: dark');
    // shadows: a plate whose edge lies along x = 0 under the middle of a panel one wide, three up. By the geometry, light begins
    // to be covered where the floor first loses sight of the panel's far side and is gone where it loses the near side: an edge
    // h / (3 − h) of the light's width wide for a plate h up; the estimate here is held to that within what a round look gives
    const sh = r.shadow, xs = sh.xs, part = (line, open) => line.map((v, i) => (open[i] > 0.02 ? v / open[i] : 1));
    const edge = (line, open) => { const p = part(line, open), first = (level) => xs[p.findIndex((v) => v > level)]; return { from: first(0.1), to: first(0.9), wide: +(first(0.9) - first(0.1)).toFixed(2), mid: first(0.5), dark: p[xs.indexOf(-1.5)], lit: p[xs.indexOf(1.5)] }; };
    const high = edge(sh.high, sh.open), low = edge(sh.low, sh.open), large = edge(sh.large, sh.largeOpen);
    if (process.env.CLARITY_E2E_SHOW) console.log('area shadows', all({ high, low, large }));
    assert(sh.patched && sh.open[xs.indexOf(-1.5)] > 0.08, 'with no shadows asked for the plate changes nothing: the floor under it is lit: ' + sh.open[xs.indexOf(-1.5)]);
    assert(high.dark < 0.03 && high.lit > 0.97 && low.dark < 0.03 && low.lit > 0.97, 'under the plate it is dark, well clear of it the light is whole: ' + all([high, low]));
    assert(Math.abs(high.mid) <= 0.15 && Math.abs(low.mid) <= 0.1, `half the light is left under the plate's edge (x = 0): at ${high.mid} and ${low.mid}`);
    assert(high.wide >= 0.45 && high.wide <= 1.05, `a plate half way up (1.5 of 3): the soft edge is ${high.wide} wide between a tenth and nine tenths of the light (0.8 by the geometry)`);
    assert(low.wide <= 0.2 && high.wide >= 3 * low.wide, `a plate just over the floor (0.2): a sharp edge, ${low.wide} wide (0.06 by the geometry): the edge hardens where things touch`);
    assert(large.wide >= 1.1 && large.wide <= 2.5 && large.wide >= 1.6 * high.wide && large.dark < 0.12, `a light 2.4 wide over the same plate: a wider edge, ${large.wide} (1.9 by the geometry)`);
    assert(sh.makers.every(dark), 'standard(), textured() and physical() are shaded alike: ' + all(sh.makers));
    assert(sh.none[1] > 0.08, 'a light left out casts no shadow again: ' + all(sh.none));
    assert(problems.length === 0, 'no errors: ' + problems.join('; '));
  } finally { await server.close(); }
});

test('Old formats: an OBJ with its MTL and a picture the right way up, an STL whose sides face the way the right hand says, a PLY whose corners carry colours, a PLY with no faces as a cloud of points, and a Draco file on its own, a mesh and a cloud: read and drawn', async () => {
  const dir = await buildPage('formats-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/formats-bench.js')] });
  // the Draco files: the square with a colour at each corner, its triangles told as a walk; and three points, told in order
  const { encodeDraco } = await import('../runtime/draco-fixture.js'), corners = [[-1, -1, 0, 255, 0, 0], [1, -1, 0, 0, 255, 0], [1, 1, 0, 0, 0, 255], [-1, 1, 0, 128, 128, 128]], three = [[-1, 0, 0, 255, 0, 0], [0, 0.5, 0, 0, 255, 0], [1, -0.5, 0, 0, 0, 255]];
  fs.writeFileSync(path.join(dir, 'square.drc'), encodeDraco({ faces: [[0, 1, 2], [0, 2, 3]], attributes: [{ type: 0, id: 0, kind: 'quantized', bits: 14, values: corners.map((c) => c.slice(0, 3)), guess: 1 }, { type: 2, id: 1, kind: 'integer', dataType: 2, values: corners.map((c) => c.slice(3)), guess: 0 }] }, { walk: 'standard' }).bytes);
  fs.writeFileSync(path.join(dir, 'cloud.drc'), encodeDraco({ faces: [], attributes: [{ type: 0, id: 0, kind: 'plain', dataType: 9, values: three.map((c) => c.slice(0, 3)) }, { type: 2, id: 1, kind: 'integer', dataType: 2, values: three.map((c) => c.slice(3)), guess: 0 }] }, { cloud: true, minor: 3 }).bytes);
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__fmt, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__fmt), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const is = (c, w, by = 0.02) => c.every((v, k) => Math.abs(v - w[k]) <= by), lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), dark = (c) => c.every((v) => v < 0.02);
    // OBJ
    const o = r.obj;
    eq(o.asked.join(' '), 'mem:/plate.mtl mem:/four.png', 'its materials and its picture were asked for, beside it'); eq(o.missing.length, 0); eq(o.meshes.join(), 'plate,chip');
    assert(is(o.upLeft, [1, 0, 0]) && is(o.upRight, [0, 1, 0]) && is(o.downLeft, [0, 0, 1]) && is(o.downRight, [1, 1, 1]), 'the picture is the right way up on the square: red and green above, blue and white below: ' + all([o.upLeft, o.upRight, o.downLeft, o.downRight]));
    assert(is(o.chip, [lin(0.5), lin(0.5), lin(0.5)]) && dark(o.beside), `corners written as grey 0.5 are drawn as light ${lin(0.5).toFixed(3)}: ` + all(o.chip));
    // STL
    const s = r.stl;
    eq(s.name, 'part');
    assert(is(s.middle, [1, 0.25, 0]) && is(s.corner, [1, 0.25, 0]) && dark(s.beside), 'an STL square of the colour asked for: ' + all([s.middle, s.corner, s.beside]));
    assert(dark(s.turned[0]) && is(s.turned[1], [1, 0.25, 0]), 'a triangle written the other way round faces away and is not seen; its neighbour is: ' + all(s.turned));
    // PLY
    const p = r.ply, g = lin(128 / 255);
    assert(p.indexed && is(p.first, [1 / 3, 1 / 3, 1 / 3], 0.03) && is(p.second, [(1 + g) / 3, g / 3, (1 + g) / 3], 0.03) && p.nearRed[0] > 0.85 && p.nearRed[1] < 0.1, `the middle of each triangle is a third of each of its corners' colours (${[(1 + g) / 3, g / 3, (1 + g) / 3].map((v) => v.toFixed(3))} for the second): ` + all([p.first, p.second, p.nearRed]));
    const c = r.cloud;
    eq(c.mode, 'points');
    assert(c.six.every((n) => n >= 30 && n <= 42) && c.two.every((n) => n >= 2 && n <= 6) && dark(c.between), `a cloud of three points, each its own colour: 36 pixels each at six wide (${c.six}), 4 at two (${c.two})`);
    // Draco on its own
    const d = r.drc, dc = r.drcCloud;
    assert(d && d.indexed && d.triangles === 2 && is(d.first, [1 / 3, 1 / 3, 1 / 3], 0.03) && is(d.second, [(1 + g) / 3, g / 3, (1 + g) / 3], 0.03) && d.nearRed[0] > 0.85 && d.nearRed[1] < 0.1, 'a .drc mesh, opened by the package\'s own decoder, is drawn as the PLY of the same square is: ' + all(d));
    assert(dc && dc.mode === 'points' && dc.six.every((n) => n >= 30 && n <= 42) && dark(dc.between), `a .drc with no triangles is a cloud of points, each its own colour: 36 pixels each at six wide (${dc && dc.six})`);
    assert(problems.length === 0, 'no errors: ' + problems.join('; '));
  } finally { await server.close(); }
});

test('KTX2: pictures in files made by the test, their levels plain or squeezed with Zstandard or zlib, are drawn as the same bytes given by hand are: colours, a picture stored bottom row first, one byte a pixel, floats, BC1, BC7, ETC2 and ASTC in blocks of 4 × 4 where the GPU reads them, UASTC and ETC1S opened to pixels, ETC1S, with alpha or without, kept packed where the GPU reads ETC2 or, nearly, BC, and UASTC where it reads ASTC or, nearly, BC7; BC4 and BC5 kept packed or opened, floats packed three to a word opened, and ASTC in blocks of another size given to a GPU that reads ASTC', async () => {
  const dir = await buildPage('ktx2-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/ktx2-bench.js')] });
  const zlib = await import('node:zlib'), { makeKTX2, fourSquares, fourSquaresBC1, fourSquaresETC2, fourSquaresUASTC, solidUASTC } = await import('../runtime/ktx2-fixture.js');
  const zstd = (b) => new Uint8Array(zlib.zstdCompressSync(b)), deflate = (b) => new Uint8Array(zlib.deflateSync(b)), px = fourSquares(8);
  const { encodeETC1S, globalETC1S } = await import('../runtime/etc1s-fixture.js'), { everyKind } = await import('../runtime/basis.js'), { packUASTC, bc7UASTC } = await import('../../packages/clarity-gl/src/basis.js');
  // the four squares and three smaller levels of grey as blocks of BC7 and of ASTC, as the package's own writers make them: what a file of such blocks holds
  const blocksOf = (to) => [to(fourSquaresUASTC(), 8, 8), to(solidUASTC(128, 128, 128), 4, 4), to(solidUASTC(128, 128, 128), 2, 2), to(solidUASTC(128, 128, 128), 1, 1)];
  // the four squares as ETC1S: four colours in the book, one pattern (every pixel the block's colour and a little), a block a square
  const small = encodeETC1S({ endpoints: [[31, 0, 0, 0], [0, 31, 0, 0], [0, 0, 31, 0], [31, 31, 31, 0]], selectors: [new Array(16).fill(2)], slices: [{ e: [0, 1, 2, 3], s: [0, 0, 0, 0] }], bw: 2, bh: 2, kept: 2 });
  // the same picture with its three smaller levels in the file (each a block of grey): what a GPU that reads ETC2 is given as it is
  const kept = encodeETC1S({ endpoints: [[31, 0, 0, 0], [0, 31, 0, 0], [0, 0, 31, 0], [31, 31, 31, 0], [16, 16, 16, 0]], selectors: [new Array(16).fill(2)], slices: [{ e: [0, 1, 2, 3], s: [0, 0, 0, 0] }, { e: [4], s: [0], bw: 1, bh: 1 }, { e: [4], s: [0], bw: 1, bh: 1 }, { e: [4], s: [0], bw: 1, bh: 1 }], bw: 2, bh: 2, kept: 2 });
  // sixty-four colours of low contrast and forty patterns picked by chance (the same every time), every shade in the blocks: 64 × 32 pixels
  const shades = (() => { let x = 7; const r = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }; return encodeETC1S({ endpoints: Array.from({ length: 64 }, () => [r(32), r(32), r(32), r(3)]), selectors: Array.from({ length: 40 }, () => Array.from({ length: 16 }, () => r(4))), slices: [{ e: Array.from({ length: 128 }, () => r(64)), s: Array.from({ length: 128 }, () => r(40)) }], bw: 16, bh: 8, kept: 8 }); })();
  // and such a picture with alpha: a slice of colours and a slice of alpha, read with the same books
  const clear = (() => { let x = 9; const r = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }, blocks = () => ({ e: Array.from({ length: 128 }, () => r(64)), s: Array.from({ length: 128 }, () => r(40)) }); const enc = encodeETC1S({ endpoints: Array.from({ length: 64 }, () => [r(32), r(32), r(32), r(3)]), selectors: Array.from({ length: 40 }, () => Array.from({ length: 16 }, () => r(4))), slices: [blocks(), blocks()], bw: 16, bh: 8, kept: 8 }), both = new Uint8Array(enc.slices[0].length + enc.slices[1].length); both.set(enc.slices[0]); both.set(enc.slices[1], enc.slices[0].length); return { enc, both }; })();
  const smaller = (from, size) => { const out = [from]; for (let s = size; s > 1; s >>= 1) { const big = out[out.length - 1], half = s >> 1, to = new Uint8Array(half * half * 4); for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) to.set(big.subarray((y * 2 * s + x * 2) * 4, (y * 2 * s + x * 2) * 4 + 4), (y * half + x) * 4); out.push(to); } return out; };
  const upside = new Uint8Array(8 * 8 * 3); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) upside.set(px.subarray(((7 - y) * 8 + x) * 4, ((7 - y) * 8 + x) * 4 + 3), (y * 8 + x) * 3);
  const grey = new Uint8Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) grey[y * 8 + x] = [0, 85, 170, 255][(y < 4 ? 0 : 2) + (x < 4 ? 0 : 1)];
  const floats = new Float32Array(8 * 8 * 4); for (let i = 0; i < 64; i++) floats.set([px[i * 4] / 255 * 0.5, px[i * 4 + 1] / 255 * 0.25, px[i * 4 + 2] / 255, 1], i * 4);
  const big = fourSquares(512);
  // the float picture again, three numbers to a word: R11G11B10 (0.5 and 0.25 and 1 are exact in it), and RGB9E5 with one exponent for the three
  const packedFloats = { eleven: new Uint32Array(64), nine: new Uint32Array(64) };
  for (let i = 0; i < 64; i++) {
    const r = px[i * 4] / 255 * 0.5, g = px[i * 4 + 1] / 255 * 0.25, b = px[i * 4 + 2] / 255;
    const f = (v, m) => { if (!v) return 0; const e = Math.floor(Math.log2(v)); return ((e + 15) << m) | Math.round((v / 2 ** e - 1) * (1 << m)); };
    packedFloats.eleven[i] = (f(r, 6) | (f(g, 6) << 11) | (f(b, 5) << 22)) >>> 0;
    packedFloats.nine[i] = (Math.round(r * 256) | (Math.round(g * 256) << 9) | (Math.round(b * 256) << 18) | ((-8 + 24) << 27)) >>> 0;
  }
  const files = {
    colours: makeKTX2({ vkFormat: 43, width: 8, height: 8, levels: smaller(px, 8), scheme: 2, squeeze: zstd, keys: { KTXorientation: 'rd', KTXwriter: 'a test' } }),
    upside: makeKTX2({ vkFormat: 29, width: 8, height: 8, levels: [upside], levelCount: 0, scheme: 3, squeeze: deflate, keys: { KTXorientation: 'ru' } }),
    grey: makeKTX2({ vkFormat: 9, width: 8, height: 8, levels: [grey] }),
    floats: makeKTX2({ vkFormat: 109, width: 8, height: 8, levels: [new Uint8Array(floats.buffer)], scheme: 2, squeeze: zstd }),
    bc1: makeKTX2({ vkFormat: 132, width: 8, height: 8, levels: fourSquaresBC1(), scheme: 2, squeeze: zstd, align: 8 }),
    etc2: makeKTX2({ vkFormat: 148, width: 8, height: 8, levels: fourSquaresETC2(), align: 8 }),
    uastc: makeKTX2({ vkFormat: 0, model: 166, transfer: 2, sample: 0, width: 8, height: 8, levels: [fourSquaresUASTC()], levelCount: 0, scheme: 2, squeeze: zstd, align: 16 }),
    etc1s: makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, sample: 0, width: 8, height: 8, levels: [small.slices[0]], levelCount: 0, global: globalETC1S(small.books, [{ colour: small.slices[0].length }]) }),
    etc1sKept: makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, sample: 0, width: 8, height: 8, levels: kept.slices, global: globalETC1S(kept.books, kept.slices.map((sl) => ({ colour: sl.length }))) }),
    etc1sAlpha: makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, sample: [0, 15], width: 64, height: 32, levels: [clear.both], global: globalETC1S(clear.enc.books, [{ colour: clear.enc.slices[0].length, second: clear.enc.slices[1].length }]) }),
    etc1sShades: makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, sample: 0, width: 64, height: 32, levels: shades.slices, global: globalETC1S(shades.books, [{ colour: shades.slices[0].length }]) }),
    uastcKept: makeKTX2({ vkFormat: 0, model: 166, transfer: 2, sample: 3, width: 64, height: 32, levels: [everyKind()] }),
    uastcNumbers: makeKTX2({ vkFormat: 0, model: 166, transfer: 1, sample: 3, width: 64, height: 32, levels: [everyKind()] }),
    bc7: makeKTX2({ vkFormat: 146, width: 8, height: 8, levels: blocksOf(bc7UASTC), align: 16 }),
    astc: makeKTX2({ vkFormat: 158, width: 8, height: 8, levels: blocksOf(packUASTC), scheme: 2, squeeze: zstd, align: 16 }),
    astc6: makeKTX2({ vkFormat: 166, width: 12, height: 12, levels: [new Uint8Array(64)] }),       // two blocks by two: WebGPU takes a packed picture only in whole blocks
    // one number (BC4) and two (BC5): each block of the four squares is one number all over; then floats packed three to a word
    bc4: makeKTX2({ vkFormat: 139, width: 8, height: 8, levels: [Uint8Array.from([0, 85, 170, 255].flatMap((v) => [v, v, 0, 0, 0, 0, 0, 0]))], levelCount: 1 }),
    bc5: makeKTX2({ vkFormat: 141, width: 8, height: 8, levels: [Uint8Array.from([0, 85, 170, 255].flatMap((v) => [v, v, 0, 0, 0, 0, 0, 0, 255 - v, 255 - v, 0, 0, 0, 0, 0, 0]))], levelCount: 1 }),
    eleven: makeKTX2({ vkFormat: 122, width: 8, height: 8, levels: [new Uint8Array(packedFloats.eleven.buffer)], levelCount: 1 }),
    nine: makeKTX2({ vkFormat: 123, width: 8, height: 8, levels: [new Uint8Array(packedFloats.nine.buffer)], levelCount: 1 }),
    big: makeKTX2({ vkFormat: 43, width: 512, height: 512, levels: [big], scheme: 2, squeeze: zstd }),
  };
  for (const [name, bytes] of Object.entries(files)) fs.writeFileSync(path.join(dir, name + '.ktx2'), bytes);
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__ktx, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__ktx), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const near = (a, b, by = 3) => a.every((c, i) => c.every((v, k) => Math.abs(v - b[i][k]) <= by));
    // by hand: four squares, each its colour, and all four there
    const hand = r.byHand;
    eq(hand.map((c) => c.map((v) => (v > 250 ? 1 : v < 5 ? 0 : '?')).join('')).sort().join(), '001,010,100,111', 'the picture given by hand shows its four squares: ' + all(hand));
    for (const name of ['colours', 'upside']) { const f = r[name]; assert(!f.error && f.format === 'srgb8' && f.mipmap && near(f.seen, hand), `${name}.ktx2 is drawn as the same bytes given by hand: ` + all(f)); }
    const g = r.grey, where = hand.map((c) => (c[0] > 250 ? (c[1] > 250 ? 255 : 0) : c[1] > 250 ? 85 : 170));
    assert(!g.error && g.format === 'r8' && near(g.seen, where.map((v) => [v, 0, 0])), 'one byte a pixel: its number is the red read: ' + all(g) + ' for ' + where);
    const fl = r.floats;
    assert(!fl.error && fl.format === 'rgba32f' && near(fl.seen, hand.map((c) => [c[0] * 0.5, c[1] * 0.25, c[2]]), 4), 'floats of 32 bits: half the red, a quarter of the green, all of the blue: ' + all(fl));
    for (const [name, needs, format] of [['bc1', 'bc', 'bc1'], ['etc2', 'etc', 'etc2'], ['bc7', 'bc7', 'bc7'], ['astc', 'astc', 'astc4']]) {
      const f = r[name];
      if (r.support[needs]) assert(!f.error && f.format === format && f.mipmap && near(f.seen, hand, 4), `${name}.ktx2, packed, on a GPU that reads it: the four squares: ` + all(f));
      else assert(/this GPU does not read (BC|ETC2|BC7|ASTC) pictures/.test(f.error || ''), `${name}.ktx2 on a GPU that does not read it is refused by name: ` + all(f));
    }
    assert(r.support.bc || r.support.etc, 'this GPU reads at least one packed kind: ' + all(r.support));
    assert(!r.uastc.error && r.uastc.format === 'srgb8' && r.uastc.mipmap && near(r.uastc.seen, hand), 'uastc.ktx2 (Basis Universal\'s high-quality kind, squeezed with Zstandard) is opened to pixels and drawn as the same picture: ' + all(r.uastc));
    assert(!r.etc1s.error && r.etc1s.format === 'srgb8' && r.etc1s.mipmap && near(r.etc1s.seen, hand, 4), 'etc1s.ktx2 (Basis Universal\'s small kind) is opened to pixels and drawn as the same picture: ' + all(r.etc1s));
    assert(!r.etc1sKept.error && r.etc1sKept.format === (r.support.etc ? 'etc2' : r.support.bc ? 'bc1' : 'srgb8') && r.etc1sKept.mipmap && near(r.etc1sKept.seen, hand, 4), `an ETC1S picture with its levels in the file is ${r.support.etc ? 'kept packed, as ETC1 blocks, on this GPU, which reads ETC2' : r.support.bc ? 'kept packed, as the nearest BC1 blocks, on this GPU, which reads BC and not ETC2' : 'opened to pixels on this GPU, which reads neither ETC2 nor BC'}, and drawn as the same picture: ` + all(r.etc1sKept));
    const sh = r.etc1sShades, shb = r.etc1sShadesBC1;
    assert(sh && sh.kept === (r.support.etc ? 'etc2' : r.support.bc ? 'bc1' : 'srgb8') && sh.open === 'srgb8' && sh.differ === 0, `an ETC1S picture of many colours with every shade in its blocks, kept packed, is drawn texel for texel as the same picture opened to pixels is (the worst by ${sh && sh.worst} of 255): ` + all(sh));
    if (r.support.bc) assert(shb && shb.format === 'bc1' && shb.levels === 1 && shb.differ === 0, `and as the nearest BC1 blocks, which the loader makes for a GPU that reads BC and not ETC2, it is drawn near the opened picture on this GPU, which reads BC: ${shb && shb.differ} texels further off than BC1's straight line of colours allows (the worst by ${shb && shb.worst} of 255): ` + all(shb));
    assert(!r.etc1sOpen.error && r.etc1sOpen.format === 'srgb8' && near(r.etc1sOpen.seen, hand, 4), 'and the same file opened to pixels, where pixels are asked for: ' + all(r.etc1sOpen));
    const al = r.etc1sAlpha, alb = r.etc1sAlphaBC3;
    assert(al && al.kept === (r.support.etc ? 'etc2a' : r.support.bc ? 'bc3' : 'srgb8') && al.open === 'srgb8' && al.alphas > 20 && al.colours.differ === 0 && al.alpha.differ === 0, `an ETC1S picture with alpha, kept packed in blocks of sixteen bytes, is drawn as the same picture opened to pixels is, its colours and its alpha (the worst by ${al && al.colours.worst} and ${al && al.alpha.worst} of 255): ` + all(al));
    if (r.support.bc) assert(alb && alb.format === 'bc3' && alb.colours.differ === 0 && alb.alpha.differ === 0, `and as the BC3 blocks the loader makes for a GPU that reads BC and not ETC2, drawn on this GPU, which reads BC, it is near the opened picture (the worst by ${alb && alb.colours.worst} of 255 in colour, ${alb && alb.alpha.worst} in alpha): ` + all(alb));
    for (const [name, opened] of [['uastcKept', 'srgb8'], ['uastcNumbers', 'rgba8']]) {
      const u = r[name];
      assert(u.kept === (r.support.astc ? 'astc4' : r.support.bc7 ? 'bc7' : opened) && u.open === opened && u.texels === 2048 && u.colours > 400, `a UASTC picture of every kind of block (${name === 'uastcKept' ? 'colours' : 'numbers'}) is ${r.support.astc ? 'kept packed, as ASTC blocks, on this GPU, which reads ASTC' : r.support.bc7 ? 'kept packed, as the nearest BC7 blocks, on this GPU, which reads BC7 and not ASTC' : 'opened to pixels on this GPU, which reads neither ASTC nor BC7'}: ` + all(u));
      assert(u.differ === 0, `and drawn texel for texel as the same picture opened to pixels is: ${u.differ} of ${u.texels} texels differ by more than a hair (the worst by ${u.worst} of 255): ` + all(u));
      const near = r[name + 'BC7'];
      if (r.support.bc7) assert(near && near.differ === 0, `and as the nearest BC7 blocks, on this GPU, which reads BC7, it is drawn near the opened picture: ${near && near.differ} texels further off than BC7's coarser ends allow (the worst by ${near && near.worst} of 255)`);
    }
    if (r.support.astc) assert(!r.astc6.error && r.astc6.format === 'astc6x6', 'ASTC in blocks of six by six is given to a GPU that reads ASTC: ' + all(r.astc6));
    else assert(/holds an ASTC 6 × 6 sRGB picture, and this GPU does not read ASTC pictures/.test(r.astc6.error || ''), 'ASTC in blocks of another size on a GPU that does not read ASTC is refused by name: ' + all(r.astc6));
    // one number and two, kept packed where this GPU reads them and opened where it does not: the same numbers either way
    const b4 = r.bc4, b5 = r.bc5, bo = r.bc4Open;
    assert(!b4.error && b4.format === (r.support.rgtc ? 'bc4' : 'r8') && near(b4.seen, where.map((v) => [v, 0, 0])), `bc4.ktx2 (${r.support.rgtc ? 'kept packed on this GPU, which reads it' : 'opened: this GPU does not read it'}): its number is the red read: ` + all(b4));
    assert(!bo.error && bo.format === 'r8' && near(bo.seen, where.map((v) => [v, 0, 0])), 'and opened to bytes, where pixels are asked for: ' + all(bo));
    assert(!b5.error && b5.format === (r.support.rgtc ? 'bc5' : 'rg8') && near(b5.seen, where.map((v) => [v, 255 - v, 0])), 'bc5.ktx2: two numbers, the red and the green read: ' + all(b5));
    for (const name of ['eleven', 'nine']) { const f = r[name]; assert(!f.error && f.format === 'rgba16f' && near(f.seen, hand.map((c) => [c[0] * 0.5, c[1] * 0.25, c[2]]), 4), `${name}.ktx2 (floats packed three to a word, opened to sixteen bits each): half the red, a quarter of the green, all of the blue: ` + all(f)); }
    assert(all(r.big.size) === '[512,512]' && near(r.big.seen, hand) && r.big.ms < 3000, `a megabyte of pixels, squeezed, is opened and drawn in ${r.big.ms} ms: ` + all(r.big));
    assert(problems.length === 0, 'no errors: ' + problems.join('; '));
  } finally { await server.close(); }
});

test('Room: a wall and a table the headset knows hide the balls behind them and leave the picture clear there, so the room itself shows; shown instead, they are drawn; forgotten, everything is seen again', async () => {
  const dir = await buildPage('room-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/room-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__room, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__room), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const is = (c, want) => c.every((v, k) => Math.abs(v - want[k]) <= 6), clear = [0, 0, 0, 0];
    eq(r.parts.join(', '), 'plane wall 2, mesh table 2'); eq(r.wanted.join(), 'plane-detection,mesh-detection');
    assert(is(r.open.red, [255, 0, 0, 255]) && is(r.open.green, [0, 255, 0, 255]) && is(r.open.blue, [0, 0, 255, 255]) && is(r.open.wall, clear), 'with nothing known of the room every ball is seen, and the picture is clear where nothing is: ' + all(r.open));
    assert(is(r.hidden.red, clear) && is(r.hidden.wall, clear), 'the ball behind the real wall is not seen, and the picture stays clear there (the wall itself shows through): ' + all(r.hidden));
    assert(is(r.hidden.green, [0, 255, 0, 255]) && is(r.hidden.blue, [0, 0, 255, 255]) && is(r.hidden.beside, clear), 'the ball in front of the table, and the one over the wall\'s top, are seen as before: ' + all(r.hidden));
    assert(is(r.shown.red, [255, 255, 0, 255]) && is(r.shown.wall, [255, 255, 0, 255]) && is(r.shown.green, [0, 255, 0, 255]), 'shown in a material instead: the wall is drawn, over the ball behind it: ' + all(r.shown));
    assert(is(r.gone.red, [255, 0, 0, 255]) && is(r.gone.wall, clear), 'forgotten: everything is seen again: ' + all(r.gone));
    assert(problems.length === 0, 'no errors: ' + problems.join('; '));
  } finally { await server.close(); }
});

test('Depth sensing: what a headset measures of the real room is written as depth before the scene, so a ball behind a real thing is not seen there and the picture stays clear, where nothing was measured nothing hides, and the top of the view is the top of the picture: with numbers the page reads, and on WebGL2 with the browser\'s own texture and with a layer of a depth buffer', async () => {
  const dir = await buildPage('xrdepth-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/xrdepth-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__xrdepth, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__xrdepth), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r));
    const is = (c, want) => c.every((v, k) => Math.abs(v - want[k]) <= 6), clear = [0, 0, 0, 0], red = [255, 0, 0, 255];
    const whole = (p) => is(p.topLeft, red) && is(p.topRight, red) && is(p.bottomLeft, red) && is(p.bottomRight, red) && is(p.beside, clear);
    eq(r.wanted.join(), 'depth-sensing'); eq(r.init.depthSensing.usagePreference.join(), gpu ? 'cpu-optimized' : 'gpu-optimized,cpu-optimized');
    assert(whole(r.open) && whole(r.before) && r.activeBefore === false, 'without depth the whole ball is seen: ' + all(r.before));
    const ways = Object.keys(r.runs);
    eq(ways.join(', '), gpu ? 'numbers, two bytes, numbers, floats' : 'numbers, two bytes, numbers, floats, a texture, two bytes, a layer of a depth buffer');
    for (const name of ways) {
      const p = r.runs[name];
      assert(p.active && is(p.topLeft, clear), name + ': the ball is not seen where the real thing is a metre off, and the picture is clear there: ' + all(p));
      assert(is(p.topRight, red) && is(p.bottomRight, red), name + ': where the room is five metres off the ball is in front of it: ' + all(p));
      assert(is(p.bottomLeft, red) && is(p.beside, clear), name + ': where nothing was measured nothing hides: ' + all(p));
      eq(p.read, p.usage === 'cpu-optimized' && name === 'numbers, two bytes' ? 1 : null, name + ': metres() where the page can read');
    }
    if (!gpu) assert(r.boundTo === true, 'the texture is asked of the WebGL binding');
    assert(r.shown.topLeft[3] > 200 && r.shown.topLeft[0] > 150 && r.shown.topLeft[2] < 120 && r.shown.beside[0] > 150 && r.shown.far[3] > 200 && r.shown.far[2] > r.shown.far[0] + 60 && is(r.shown.unmeasured, clear) && is(r.shown.topRight, red), 'shown: the depth is drawn too, near things warm and far ones blue, under what the scene has in front of it: ' + all(r.shown));
    assert(whole(r.gone), 'stopped: the whole ball again: ' + all(r.gone));
    assert(problems.length === 0, 'no errors: ' + problems.join('; '));
  } finally { await server.close(); }
});

test('Draco: a model whose mesh is packed by Draco, in files made by the test with the walk over its triangles told in each of the two ways the format has, is opened in the page and drawn as the same model unpacked is', async () => {
  const dir = await buildPage('draco-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/draco-bench.js')] });
  const { squaresModel } = await import('../runtime/draco-fixture.js'), { tinyGLB } = await import('../runtime/glb-fixture.js');
  fs.writeFileSync(path.join(dir, 'plain.glb'), squaresModel(tinyGLB, { nx: 8, ny: 6 }).glb);
  for (const walk of ['standard', 'valence']) fs.writeFileSync(path.join(dir, walk + '.glb'), squaresModel(tinyGLB, { packed: true, walk, nx: 8, ny: 6 }).glb);
  const big = squaresModel(tinyGLB, { packed: true, walk: 'valence', nx: 110, ny: 90 });
  fs.writeFileSync(path.join(dir, 'big.glb'), big.glb);
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__draco, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__draco), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify({ ...r, plain: { ...r.plain, squares: r.plain.squares.length }, standard: { ...r.standard, squares: 0 }, valence: { ...r.valence, squares: 0 }, bigBytes: big.glb.length }));
    eq(r.plain.points, 192); eq(r.plain.triangles, 96);
    assert(r.plain.lit > 12000 && new Set(r.plain.squares.map(String)).size > 40, `the plain model is drawn, its squares in their own colours: ${r.plain.lit} pixels lit, ${new Set(r.plain.squares.map(String)).size} colours`);
    for (const walk of ['standard', 'valence']) {
      const p = r[walk];
      eq(p.points, 192, `${walk}: the points the plain model has`); eq(p.triangles, 96);
      assert(p.squares.every((c, i) => c.every((v, k) => Math.abs(v - r.plain.squares[i][k]) <= 2)), `${walk}: every square in the colour the plain model has it in: ` + all(p.squares.slice(0, 4)) + ' for ' + all(r.plain.squares.slice(0, 4)));
      assert(p.differ <= 40 && Math.abs(p.lit - r.plain.lit) <= 40, `${walk}: the same picture as the plain model, but for where an edge falls a hair to one side: ${p.differ} pixels differ (the worst by ${p.worst} of 255), ${p.lit} lit for ${r.plain.lit}`);
    }
    eq(r.big.triangles, 19800, 'a mesh of nearly twenty thousand triangles'); eq(r.big.points, 39600);
    assert(r.big.lit > 12000 && r.big.ms < 20000, `opened and drawn: ${r.big.lit} pixels lit, in ${r.big.ms} ms with its fetch`);
    eq(problems.length, 0, 'no errors in the page: ' + problems.join(' | '));
    await page.close();
  } finally { server.close(); }
});

test('Bounce: a lit wall sheds its colour on the floor at its foot, as much as a wall of that brightness would, in the same frame as it changes; probes carry the light of what is out of sight, a wall between holds it back, and with further the light goes on bouncing and settles where the sum says', async () => {
  const dir = await buildPage('bounce-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/bounce-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__bounce, null, { timeout: 300000 });
    const r = await page.evaluate(() => window.__bounce), all = (x) => JSON.stringify(x);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.backend, gpu ? 'webgpu' : 'webgl2');
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(r, null, 1).replace(/\n\s+(-?[\d.]+)/g, ' $1').replace(/\n\s+\]/g, ' ]'));
    // numbers are light (0 … 1): a floor of 0.2, a wall of brightness 1
    const grey = (c, v, by = 0.006) => c.every((x) => Math.abs(x - v) <= by), same = (a, b, by = 0.006) => a.every((x, i) => Math.abs(x - b[i]) <= by);
    const F = 0.2016, red = (c) => c[0] - c[2], green = (c) => c[1] - c[2];
    // bounce(): the picture's own light
    assert(grey(r.plain.foot, F) && grey(r.plain.near, F) && grey(r.plain.away, F) && same(r.plain.wall, [1, 0, 0]), 'without the pass the floor is one grey: ' + all(r.plain));
    const got = red(r.full.foot);
    assert(got > 0.12 && Math.abs(r.full.foot[1] - F) < 0.006 && Math.abs(r.full.foot[2] - F) < 0.006, 'the floor at the foot of the red wall takes red from it and nothing else: ' + all(r.full));
    assert(Math.abs(got / r.due.limited - 1) < 0.15, `as much as the wall sheds there within the pass's reach (${r.due.reach}): ${got.toFixed(4)} against ${r.due.limited} worked out piece by piece (${r.due.whole} with no limit)`);
    assert(red(r.full.near) > 0.003 && red(r.full.near) < got * 0.2 && grey(r.full.away, F) && same(r.full.wall, [1, 0, 0]), 'less further from the wall, none beyond the reach, and the wall itself is as it was: ' + all(r.full));
    assert(Math.abs(red(r.half.foot) / got - 1) < 0.15 && grey(r.half.away, F) && Math.abs(r.half.foot[1] - F) < 0.01, 'worked out at half the size (as it is unless told otherwise) it is the same light: ' + all(r.half));
    assert(Math.abs(red(r.strong.foot) / got - 2) < 0.1, 'twice the strength, twice the light: ' + all(r.strong.foot));
    assert(Math.abs(r.only.foot[0] - got) < 0.01 && r.only.foot[1] < 0.004 && grey(r.only.away, 0) && grey(r.only.wall, 0), 'only: the bounced light alone: ' + all(r.only));
    assert(Math.abs(red(r.flat.foot) / r.dueFlat.limited - 1) < 0.15 && grey(r.flat.away, F), `through a camera with no perspective: ${red(r.flat.foot).toFixed(4)} against ${r.dueFlat.limited}: ` + all(r.flat));
    const k = r.kept;
    assert(same(k.first.foot, r.full.foot), 'a lens that is kept draws the same first picture: ' + all(k.first));
    assert(grey(k.dark.foot, F) && grey(k.dark.near, F), 'the wall goes dark: in that picture the floor has no red: ' + all(k.dark));
    assert(Math.abs(green(k.green.foot) - got) < 0.01 && Math.abs(k.green.foot[0] - F) < 0.006, 'it lights up green: in that picture the floor is as green as it was red: ' + all(k.green));
    assert(grey(k.moved.foot, F) && grey(k.moved.near, F), 'it stands far back: the floor here is grey again: ' + all(k.moved));
    assert(grey(r.lying.beside, F) && same(r.lying.sheet, [1, 0, 0]), 'a red sheet lying on the floor faces up, not the floor beside it: it sheds nothing there: ' + all(r.lying));
    // with the package's own lights and materials
    const l = r.lit;
    assert(grey(l.without.foot, l.without.away[0]) && red(l.sun.foot) > red(l.without.foot) + 0.1 && same(l.sun.away, l.without.away) && same(l.sun.wall, l.without.wall), 'a red wall in the sun reddens the white floor at its foot: ' + all([l.without, l.sun]));
    assert(red(l.night.foot) < 0.02 && same(l.night.away, l.nightWithout.away), 'the sun goes out: the wall is dim and so is what it sheds: ' + all([l.night, l.nightWithout]));
    // lightProbes(): light kept at points in the scene
    // light that goes on bouncing: in a closed room of brightness 0.2 the first bounce gives 0.2, and with a share f sent on each
    // time the light settles at 0.2 / (1 − f); the box (0.1 by itself) shows it
    const fu = r.further;
    if (process.env.CLARITY_E2E_SHOW) console.log('further', all(fu));
    const about = (v, want, by = 0.012) => Math.abs(v - want) <= by;
    assert(about(fu.none[2], 0.1 + 0.2) && about(fu.none[0], 0.3), 'one bounce: the box takes the room\'s 0.2, from the first picture on: ' + all(fu.none));
    assert(about(fu.quarter[2], 0.1 + 0.2 / 0.75, 0.015) && about(fu.half[2], 0.1 + 0.2 / 0.5, 0.02), `sending on a quarter each time the light settles at 0.2 / 0.75 = 0.267, sending on half at 0.4: ${fu.quarter[2] - 0.1} and ${fu.half[2] - 0.1}`);
    assert(fu.half[0] > fu.none[0] + 0.05 && fu.half[0] < fu.half[2] && Math.abs(fu.half[2] - fu.half[1]) < 0.004, 'it is on its way with the first picture (three looks at every probe), and has settled: it neither grows nor flickers on: ' + all(fu.half));
    assert(about(fu.weak[2], 0.1 + 0.5 * 0.2 / (1 - 0.25), 0.015), `at half the strength the light sent on is halved too: 0.5 × 0.2 / (1 − 0.25) = 0.133: ${fu.weak[2] - 0.1}`);
    assert(Math.abs(fu.open[0] - fu.open[1]) < 0.01, 'with nothing round it to send light back, there is nothing more to carry on: ' + all(fu.open));
    const m = r.room;
    assert(grey(m.plain.box, 0.1) && grey(m.plain.room, 0.503), 'a room of brightness 0.5 and a box of 0.1: ' + all(m.plain));
    assert(grey(m.on.box, 0.6, 0.02) && grey(m.on.top, 0.6, 0.02) && grey(m.on.room, 1, 0.02), 'light of 0.5 from every side arrives as 0.5 on every surface: the box reads 0.1 + 0.5: ' + all(m.on));
    assert(grey(m.only.box, 0.5, 0.02) && grey(m.half.box, 0.35, 0.015) && grey(m.one.box, 0.6, 0.03), 'only: the probes\' light alone; half the strength; one probe with smaller pictures: ' + all([m.only, m.half, m.one]));
    assert(grey(r.sky.off, 0.1) && grey(r.sky.on, 0.35, 0.015) && Math.abs(r.sky.colour[0] - 0.35) < 0.015 && Math.abs(r.sky.colour[1] - 0.1) < 0.006, 'the background is not light unless asked: sky: true counts it (0.25), sky: a colour counts that: ' + all(r.sky));
    const h = r.hidden, gr = (c) => c[1] - c[0];
    eq(h.probes, 18);
    assert(Math.abs(gr(h.bounced.front)) < 0.004, 'a green wall behind the camera: bounce() cannot know of it: ' + all(h.bounced));
    assert(gr(h.first.front) > 0.25 && gr(h.first.floor) > 0.08, 'the probes do, with the first picture: the box and the floor in front of it are green from it: ' + all(h.first));
    assert(gr(h.oneFrame.front) > 0.25, 'the wall turns red: one frame later two of eighteen probes have seen it, not those by the box: ' + all(h.oneFrame));
    assert(-gr(h.red.front) > 0.25 && -gr(h.red.floor) > 0.08, 'nine frames on all have: red where it was green: ' + all(h.red));
    assert(Math.abs(gr(h.gone.front)) < 0.004 && h.gone.front[0] < 0.26, 'the wall is taken away and refresh() asks all to look at once: the next picture has none of it: ' + all(h.gone));
    const b = r.between;
    assert(green(b.open.near) > 0.08 && green(b.open.far) > 0.04, 'a green light on the left reaches the floor on the right: ' + all(b.open));
    assert(Math.abs(green(b.divided.near)) < 0.008 && Math.abs(green(b.divided.far)) < 0.004, 'a dark wall between: the probes on the far side of it are behind it for this floor, and none of the green comes through: ' + all(b.divided));
    eq(problems.length, 0, 'no errors: ' + problems.join(' | '));
  } finally { server.close(); }
});

test('Lamps: a spot light lights a cone and nothing outside it, wider when its angle is; it and a point light throw shadows, the point light in every direction; and none when they are told not to; a cone and a lamp all round cast at once, and so do two lamps all round, each its own shadow', async () => {
  const dir = await buildPage('lamp-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { LampBench } from './LampBench.clarity';\nmount(LampBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 520, height: 400 });
    await page.waitForFunction(() => window.__lamp?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(300);
    eq(await page.evaluate(() => window.__lamp.api.backend), gpu ? 'webgpu' : 'webgl2', 'drawn with the renderer that was asked for');
    const read = (mode, cast, angle) => page.evaluate(async ([mode, cast, angle]) => {
      const b = window.__lamp; b.set(mode, cast, angle);
      await new Promise((r) => setTimeout(r, 80)); b.api.render();
      const at = await b.look();
      return { under: at([0, 0, 0]), near: at([2, 0, 0]), far: at([0, 0, 5]), left: at([-2.5, 0, 0]), front: at([2.5, 0, 2.5]), wallShade: at([6, 3, 0]), wallLit: at([6, 3, 4]), wallTwo: at([6, 3, -3]), tiles: Array.from(b.api.lights.uniforms.uPointCone.value).filter((v, i) => i % 4 === 2).join('') };
    }, [mode, cast, angle]);
    const all = (r) => JSON.stringify(r);
    // a cone from six units up, 30° to its edge: it reaches 3.5 units from the middle of the floor
    const spot = await read('spot', true, 30);
    assert(spot.near > spot.far + 60 && spot.far < 40, 'the floor is lit inside the cone and not outside it: ' + all(spot));
    assert(spot.near > spot.under + 60, 'the block that hangs under the lamp throws its shadow on the floor: ' + all(spot));
    eq(spot.tiles, '10000000', 'a cone takes one tile of the lamps\' shadow map; the lamp that is out takes none');
    const wide = await read('spot', true, 50);
    assert(wide.far > spot.far + 60, 'a wider cone lights what the narrow one left dark: ' + all(wide));
    const plain = await read('spot', false, 30);
    assert(plain.under > spot.under + 60 && Math.abs(plain.near - spot.near) < 12, 'told not to cast, it throws no shadow and lights the same: ' + all(plain));
    eq(plain.tiles, '00000000');
    // a lamp that shines all round, three units up: shadows on the floor below it and on the wall beside it
    const point = await read('point', true, 30);
    eq(point.tiles, '06000000', 'a lamp that shines all round takes six tiles');
    assert(point.front > point.under + 50 && point.left > point.under + 50, 'the block under it throws its shadow down, and the floor to every side is lit: ' + all(point));
    assert(point.wallLit > point.wallShade + 25, 'the block beside it throws its shadow on the wall: ' + all(point));
    const bare = await read('point', false, 30);
    assert(bare.under > point.under + 50 && bare.wallShade > point.wallShade + 25 && Math.abs(bare.front - point.front) < 12, 'told not to cast, it lights the floor under the block and the wall behind the other: ' + all(bare));
    // more than six tiles: the cone and the lamp all round together
    const both = await read('both', true, 30);
    eq(both.tiles, '16000000', 'a tile for the cone and six for the lamp: seven');
    assert(both.near > both.under + 60 && both.wallLit > both.wallShade + 25, 'the block under them is in both shadows, and the lamp still throws the other block\'s on the wall: ' + all(both));
    const bothBare = await read('both', false, 30);
    assert(bothBare.under > both.under + 60 && bothBare.wallShade > both.wallShade + 25, 'and neither when told not to: ' + all(bothBare));
    // two lamps all round, twelve tiles: under the block only the second lamp's light arrives; on the wall each throws the other block's shadow in its own place
    const two = await read('two', true, 30);
    eq(two.tiles, '06600000', 'six tiles each');
    const twoBare = await read('two', false, 30), second = await read('point', false, 30);
    assert(twoBare.under > two.under + 25 && two.under > point.under + 25, 'under the block the first lamp is hidden and the second is not: ' + all(two) + ' ' + all(twoBare));
    assert(twoBare.wallTwo > two.wallTwo + 15 && two.wallTwo > 40 && twoBare.wallShade > two.wallShade + 15, 'on the wall the second lamp\'s shadow of the other block falls where the first lamp still shines, and the first\'s where the second does: ' + all(two) + ' ' + all(twoBare));
    assert(Math.abs(two.front - twoBare.front) < 12 && second.front < two.front, 'and where nothing is in the way both arrive: ' + all(two));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Morph: other shapes of a mesh are drawn: a shape set by name moves the corners on the GPU, and a clip of weights does too', async () => {
  const dir = await buildPage('morph-bench', { entryPoints: [path.join(ROOT, 'tests/e2e/morph-bench.js')] });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__morph, null, { timeout: 180000 });
    const r = await page.evaluate(() => window.__morph);
    assert(!r.error, 'the bench ran: ' + r.error);
    eq(r.morphs, 'smile,blink,morph 1,morph 2,morph 3,morph 4');
    // a unit is 50 pixels: at rest the face is 100 wide and 50 high, its top at row 100, its left at column 50
    assert(Math.abs(r.rest.top - 100) <= 1 && Math.abs(r.rest.left - 50) <= 1 && Math.abs(r.rest.n - 5000) < 250, 'at rest: ' + JSON.stringify(r.rest));
    assert(Math.abs(r.smile.top - 75) <= 1 && Math.abs(r.smile.n - 7500) < 300, 'a whole smile lifts the top by half a unit: ' + JSON.stringify(r.smile));
    assert(Math.abs(r.blink.left - 0) <= 1 && Math.abs(r.blink.top - 100) <= 1 && Math.abs(r.blink.n - 6250) < 300, 'a whole blink pulls the bottom left corner a unit aside: ' + JSON.stringify(r.blink));
    assert(Math.abs(r.grin.top - 75) <= 1 && Math.abs(r.grin.left - 37.5) <= 1.5, 'a clip of weights ends at a whole smile and a quarter of a blink: ' + JSON.stringify(r.grin));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('Priority: typed into a field over a long list whose rows cost something to make, the next frame comes at once when the list is deferred and waits for the list when it is not; a virtual list makes only the rows in view and scrolls to the last', async () => {
  const dir = await buildPage('priority-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { PriorityBench } from './PriorityBench.clarity';\nmount(PriorityBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  const worst = {};
  try {
    for (const mode of ['plain', 'deferred', 'virtual']) {
      const { page, problems } = await openPage(server.url + '/?mode=' + mode, { width: 600, height: 700 });
      await page.waitForFunction(() => window.__pb && document.querySelector('#count')?.textContent === '4000', null, { timeout: 60000 });
      const settled = (n) => page.waitForFunction((n) => document.querySelector('#count').textContent === String(n) && !document.querySelector('#count').classList.contains('behind') && !window.__pb.busy(), n, { timeout: 60000 });
      await page.click('#q');
      await page.keyboard.type('am', { delay: 60 });
      await settled(800);
      await page.evaluate(() => { window.__pb.lags.length = 0; });
      await page.keyboard.press('Backspace'); await page.waitForTimeout(60); await page.keyboard.press('Backspace');
      await settled(4000);
      const r = await page.evaluate(() => ({ lags: window.__pb.lags.slice(), echo: document.querySelector('#echo').textContent, rows: document.querySelectorAll('#rows > li:not([data-clarity-spacer])').length, first: document.querySelector('#rows > li:not([data-clarity-spacer])').textContent }));
      worst[mode] = Math.max(...r.lags);
      eq(r.echo + '|' + r.first, '|item 0 amber', mode + ': the list is back to all of them, in order');
      if (mode === 'virtual') {
        assert(r.rows > 0 && r.rows < 60, 'virtual: only the rows in view (and a few) are made: ' + r.rows);
        const last = await page.evaluate(async () => {
          const view = document.getElementById('view');
          view.scrollTop = view.scrollHeight;
          for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
          const rows = [...document.querySelectorAll('#rows > li:not([data-clarity-spacer])')], lastRow = rows[rows.length - 1];
          const vb = view.getBoundingClientRect(), lb = lastRow.getBoundingClientRect();
          return { text: lastRow.textContent, inView: lb.bottom <= vb.bottom + 1 && lb.top >= vb.top - 1, made: rows.length, pos: lastRow.getAttribute('aria-posinset'), size: lastRow.getAttribute('aria-setsize'), height: view.scrollHeight };
        });
        eq(last.text + ' ' + last.pos + '/' + last.size, 'item 3999 ember 4000/4000', 'scrolled to the end: the last row is there, and knows its place');
        assert(last.inView && last.made < 60 && Math.abs(last.height - 4000 * 24) < 64, 'in view, with few rows made, and the scroll height is the whole list\'s: ' + JSON.stringify(last));
      } else assert(r.rows === 4000, mode + ': all rows made: ' + r.rows);
      eq(problems.join('\n'), '', mode + ': no page errors');
      await page.close();
    }
    console.log(`      \x1b[90mthe slowest frame after a key: plain ${worst.plain.toFixed(0)} ms, deferred ${worst.deferred.toFixed(0)} ms, virtual ${worst.virtual.toFixed(0)} ms\x1b[0m`);
    assert(worst.plain > 100, 'without deferred the frame waits for the 3200 rows: ' + worst.plain.toFixed(0) + ' ms');
    assert(worst.deferred < 60 && worst.deferred < worst.plain / 3, 'with deferred it comes at once: ' + worst.deferred.toFixed(0) + ' ms');
    assert(worst.virtual < 60, 'and with a virtual list too: ' + worst.virtual.toFixed(0) + ' ms');
  } finally { server.close(); }
});

test('Performance tracks: with tracePerformance() on, a trace of the page (as the Performance panel records it) holds Clarity\'s own tracks: updates, transitions and lists (components are TP1)', async () => {
  const dir = await buildPage('priority-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { PriorityBench } from './PriorityBench.clarity';\nmount(PriorityBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/?mode=virtual', { width: 600, height: 700 });
    await page.waitForFunction(() => window.__pb && document.querySelector('#count')?.textContent === '4000', null, { timeout: 60000 });
    eq(await page.evaluate(() => window.__pb.trace()), true, 'tracing is on');
    await page.context().browser().startTracing(page, { categories: ['devtools.timeline', 'blink.user_timing'] });
    await page.click('#q');
    await page.keyboard.type('am', { delay: 40 });
    await page.waitForFunction(() => document.querySelector('#count').textContent === '800' && !window.__pb.busy(), null, { timeout: 30000 });
    await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace');
    await page.waitForFunction(() => document.querySelector('#count').textContent === '4000' && !window.__pb.busy(), null, { timeout: 30000 });
    const buf = await page.context().browser().stopTracing();
    const events = JSON.parse(buf.toString()).traceEvents ?? [];
    const stamps = events.filter((e) => e.name === 'TimeStamp' && e.args?.data);
    const ours = stamps.filter((e) => (e.args.data.trackGroup ?? e.args.data.groupName) === 'Clarity');
    const tracks = [...new Set(ours.map((e) => e.args.data.track ?? e.args.data.trackName))].sort();
    if (process.env.CLARITY_E2E_SHOW) console.log(JSON.stringify(ours.slice(0, 3)));
    assert(ours.length > 0, 'Clarity\'s entries are in the trace: ' + stamps.length + ' time stamps, e.g. ' + JSON.stringify(stamps[0]?.args?.data ?? null).slice(0, 300));
    eq(tracks.join(), 'Lists,Transitions,Updates', 'in tracks of its own (the components were made before the recording began)');
    assert(ours.every((e) => typeof (e.args.data.start ?? e.args.data.startTime) !== 'undefined'), 'each with a start and an end');
    console.log(`      \x1b[90m${ours.length} entries on Clarity's tracks: ${tracks.join(', ')}\x1b[0m`);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('XR panel: a <Panel> goes into the headset with its scene, drawn into the canvas where the browser can and painted from its DOM where it cannot; a controller that points at its button is a pointer there (data-hover, pointerover), its trigger clicks it; a checkbox under it is ticked; the picture follows the page', async () => {
  const dir = await buildPage('xr-panel-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { XrPanelBench } from './XrPanelBench.clarity';\nmount(XrPanelBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  const fakeSource = fs.readFileSync(path.join(ROOT, 'tests/runtime/xr-fake.js'), 'utf8').replace('export function installFakeXR', 'function installFakeXR');
  try {
    const once = async (how) => {
      const { page, problems } = await openPage(server.url + '/?mode=' + how, { width: 300, height: 300 });
      if (how === 'canvas' && !(await page.evaluate(() => typeof HTMLCanvasElement.prototype.updateElementGeometry === 'function'))) { console.log('      \x1b[90mno HTML-in-Canvas in this browser: the panel drawn into the canvas is not tried\x1b[0m'); await page.close(); return; }
      await page.waitForFunction(() => window.__xrp?.ready, null, { timeout: 180000 });
      await page.evaluate((source) => {
        (0, eval)(source + '\nglobalThis.__installFakeXR = installFakeXR;');
        window.__fake = window.__installFakeXR(globalThis, {
          width: 512, height: 256, ipd: 0.06, modes: ['immersive-vr'],
          makeFramebuffer(gl, w, h) {
            const fb = gl.createFramebuffer(), tex = gl.createTexture(), depth = gl.createRenderbuffer();
            gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return fb;
          },
        });
        window.__xrp.api.renderer.gl.makeXRCompatible = async () => {};
        // the colours in the left eye's picture: how much red (the button), green (the button under the pointer) and dark blue (the board)
        window.__eye = () => {
          const gl = window.__xrp.api.renderer.gl, layer = window.__fake.session.renderState.baseLayer, px = new Uint8Array(256 * 256 * 4);
          gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          let red = 0, green = 0, board = 0;
          for (let i = 0; i < px.length; i += 4) { const r = px[i], g = px[i + 1], b = px[i + 2]; if (r > 180 && g < 90 && b < 90) red++; else if (g > 180 && r < 90 && b < 90) green++; else if (b > 40 && b < 110 && r < 40 && g < 60) board++; }
          return { red, green, board };
        };
        window.__frames = async (n, t0) => { for (let i = 0; i < n; i++) { window.__fake.frame(t0 + i * 16); await new Promise((r) => setTimeout(r, 30)); } };
      }, fakeSource);
      await page.evaluate(async () => { await window.__xrp.api.xr.enter('immersive-vr'); window.__fake.head = { position: [0, 1.6, 0], yaw: 0, pitch: 0 }; await window.__frames(4, 1000); });
      await page.waitForFunction((how) => how === 'canvas' || Number(document.querySelector('clarity-gl[data-kind="panel"]').dataset.painted) > 0, how, { timeout: 10000 });
      await page.evaluate(() => window.__frames(3, 1100));
      if (process.env.CLARITY_E2E_SHOW) { const shot = await page.evaluate(() => { const gl = window.__xrp.api.renderer.gl, layer = window.__fake.session.renderState.baseLayer, px = new Uint8Array(512 * 256 * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.readPixels(0, 0, 512, 256, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), d = g.createImageData(512, 256); for (let y = 0; y < 256; y++) d.data.set(px.subarray((255 - y) * 2048, (256 - y) * 2048), y * 2048); g.putImageData(d, 0, 0); return c.toDataURL(); }); fs.writeFileSync('/tmp/xr-panel-eye.png', Buffer.from(shot.split(',')[1], 'base64')); }
      const seen = await page.evaluate(() => window.__eye());
      assert(seen.red > 800 && seen.board > 800 && seen.green === 0, how + ': the panel is in the eye\'s picture: its board and its red button: ' + JSON.stringify(seen));
      // a controller at the right hand, pointing at the middle of the button (the panel is 1.6 × 1 m; the button is 0.18 to 0.58 m below its top)
      await page.evaluate(async () => {
        const from = [0.2, 1.4, 0], to = [0, 1.6 + 0.5 - 0.08 - 0.2, -2], d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        window.__fake.hands = [{ handedness: 'right', position: from, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) }];
        await window.__frames(3, 1200);
      });
      const hovered = await page.evaluate(() => ({ over: window.__xrp.over, mark: document.getElementById('press').hasAttribute('data-hover'), hit: window.__xrp.api.xr.controller('right').hit?.node?.name }));
      assert(hovered.hit === 'panel surface' && hovered.mark && hovered.over >= 1, 'the controller points at the button: it is under the pointer: ' + JSON.stringify(hovered));
      await page.waitForFunction((how) => how === 'canvas' || Number(document.querySelector('clarity-gl[data-kind="panel"]').dataset.painted) > 1, how, { timeout: 10000 });
      await page.evaluate(() => window.__frames(3, 1300));
      const lit = await page.evaluate(() => window.__eye());
      assert(lit.green > 800 && lit.red < lit.green / 4, 'and the headset shows it so ([data-hover] turns it green): ' + JSON.stringify(lit));
      await page.evaluate(() => window.__fake.press('right'));
      eq(await page.evaluate(() => window.__xrp.presses), 1, 'the trigger clicks the button');
      // the checkbox: 24 px below the button, at the left of the board
      await page.evaluate(async () => {
        const from = [0.2, 1.4, 0], to = [-0.8 + (20 + 6) * 0.004, 1.6 + 0.5 - (20 + 100 + 20 + 12) * 0.004, -2], d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        window.__fake.hands = [{ handedness: 'right', position: from, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) }];
        await window.__frames(2, 1400);
        window.__fake.press('right');
        await window.__frames(2, 1450);
      });
      const after = await page.evaluate(() => ({ agreed: window.__xrp.agreed, checked: document.getElementById('agree').checked, hover: document.getElementById('press').hasAttribute('data-hover') }));
      assert(after.agreed && after.checked && !after.hover, 'the checkbox under it is ticked, and the button is no longer under it: ' + JSON.stringify(after));
      await page.evaluate(() => window.__xrp.api.xr.exit());
      eq(problems.join('\n'), '', 'no page errors');
      await page.close();
    };
    await once('overlay');
    await once('canvas');
  } finally { server.close(); }
});

test('XR: a scene goes into a headset: each eye gets its own picture of the scene, from its own place, as the head moves; a controller points, its line is drawn, its trigger clicks; AR leaves the room to be seen; and out again', async () => {
  const dir = await buildPage('xr-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { XrBench } from './XrBench.clarity';\nmount(XrBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  const fakeSource = fs.readFileSync(path.join(ROOT, 'tests/runtime/xr-fake.js'), 'utf8').replace('export function installFakeXR', 'function installFakeXR');
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__xr?.ready, null, { timeout: 180000 });
    assert(await page.evaluate(() => window.__xr.api.backend) === 'webgl2', 'a scene with xr is drawn with WebGL2');
    // a headset that is not there: its picture is a real framebuffer of the scene's own context, 512 × 256, an eye in each half, eyes 40 cm apart so the difference is seen
    await page.evaluate((source) => {
      (0, eval)(source + '\nglobalThis.__installFakeXR = installFakeXR;');
      window.__fake = window.__installFakeXR(globalThis, {
        width: 512, height: 256, ipd: 0.4, modes: ['immersive-vr', 'immersive-ar'],
        makeFramebuffer(gl, w, h) {
          const fb = gl.createFramebuffer(), tex = gl.createTexture(), depth = gl.createRenderbuffer();
          gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          return fb;
        },
      });
      window.__xr.api.renderer.gl.makeXRCompatible = async () => {};      // the real one asks the machine for a headset
      // what an eye sees: where the red is in its half (its middle, and how much), how much green, and the alpha of a corner
      window.__eye = (which) => {
        const gl = window.__xr.api.renderer.gl, layer = window.__fake.session.renderState.baseLayer, px = new Uint8Array(256 * 256 * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
        gl.readPixels(which === 'right' ? 256 : 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        let n = 0, sx = 0, sy = 0, green = 0;
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
          const i = (y * 256 + x) * 4;
          if (px[i] > 150 && px[i + 1] < 80 && px[i + 2] < 80) { n++; sx += x; sy += y; }
          if (px[i + 1] > 150 && px[i + 1] > px[i] + 50 && px[i + 1] > px[i + 2] + 50) green++;      // bright colours are written a little washed, as the eye takes them
        }
        return { red: n, x: n ? sx / n : -1, y: n ? sy / n : -1, green, corner: px[3], middle: n ? px[(Math.round(sy / n) * 256 + Math.round(sx / n)) * 4 + 3] : -1 };
      };
    }, fakeSource);
    assert(await page.evaluate(() => window.__xr.api.xr.supported('immersive-vr')), 'the scene asks the browser whether it can');
    await page.evaluate(async () => { await window.__xr.api.xr.enter('immersive-vr'); window.__fake.head = { position: [0, 1.6, 0], yaw: 0, pitch: 0 }; window.__fake.frame(1000); window.__fake.frame(1016); });
    let left = await page.evaluate(() => window.__eye('left')), right = await page.evaluate(() => window.__eye('right'));
    // the box is 0.4 m wide, 3 m away, through a 90 degree lens 256 px wide: about 17 px across; an eye 20 cm to the side sees it 8.5 px the other way
    assert(left.red > 150 && left.red < 600 && Math.abs(left.red - right.red) < 80, 'the box is in both eyes\' pictures, the same size: ' + left.red + ' and ' + right.red);
    assert(Math.abs(left.x - (128 + 8.5)) < 2.5 && Math.abs(right.x - (128 - 8.5)) < 2.5, 'the left eye sees it to the right of the middle and the right eye to the left: ' + left.x.toFixed(1) + ' and ' + right.x.toFixed(1));
    assert(Math.abs(left.y - 128) < 2.5 && Math.abs(right.y - 128) < 2.5, 'at the height of the eyes: ' + left.y.toFixed(1));
    assert(left.corner === 255 && left.green === 0, 'in VR the rest is the scene\'s background, and no hand is drawn when there is none');
    // the head moves half a metre to the right: the box moves the other way in both eyes
    await page.evaluate(() => { window.__fake.head = { position: [0.5, 1.6, 0], yaw: 0, pitch: 0 }; window.__fake.frame(1033); });
    const moved = await page.evaluate(() => window.__eye('left'));
    assert(Math.abs(moved.x - (128 + 8.5 - 21.3)) < 3, 'the head moved and the picture with it: ' + moved.x.toFixed(1));
    // a controller in the right hand, pointing at the box: a green line from the hand to it, and the trigger is a click
    await page.evaluate(() => {
      window.__fake.head = { position: [0, 1.6, 0], yaw: 0, pitch: 0 };
      window.__fake.hands = [{ handedness: 'right', position: [0.2, 1.4, 0], yaw: Math.atan2(0.2, 3), pitch: Math.atan2(0.2, Math.hypot(0.2, 3)) }];
      window.__fake.frame(1050);
    });
    const hit = await page.evaluate(() => { const c = window.__xr.api.xr.controller('right'); return { on: c.connected.get(), name: c.hit && c.hit.node.name, distance: c.hit && c.hit.distance }; });
    assert(hit.on && hit.name === 'box' && Math.abs(hit.distance - 2.82) < 0.1, 'the controller points at the box: ' + JSON.stringify(hit));
    left = await page.evaluate(() => window.__eye('left'));
    assert(left.green > 20, 'its line is drawn: ' + left.green);
    await page.evaluate(() => window.__fake.press('right'));
    eq(await page.evaluate(() => window.__xr.clicks), 1, 'the trigger is a click on what it points at');
    // out, and in again as AR: where nothing is drawn the picture is clear, so the room shows
    await page.evaluate(async () => { await window.__xr.api.xr.exit(); window.__fake.hands = []; await window.__xr.api.xr.enter('immersive-ar'); window.__fake.frame(2000); window.__fake.frame(2016); });
    const ar = await page.evaluate(() => ({ ...window.__eye('left'), alpha: window.__fake.session.renderState.baseLayer.options.alpha, mode: window.__xr.api.xr.mode }));
    assert(ar.mode === 'immersive-ar' && ar.alpha === true && ar.corner === 0 && ar.middle === 255 && ar.red > 150, 'AR: the box is there and the rest is clear: ' + JSON.stringify(ar));
    // out: the page has its picture again, drawn by the frame loop of the window
    await page.evaluate(() => window.__xr.api.xr.exit());
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => { const a = window.__xr.api, r = a.renders; a.invalidate('test'); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done({ drew: a.renders > r, presenting: a.xr.presenting.get(), why: a.why.join() })))); });
    assert(back.drew && !back.presenting, 'out of the headset the page draws again: ' + JSON.stringify(back));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('XR, hands and surfaces: a hand the headset sees is drawn in both eyes and its pinch is heard; in VR the scene\'s lens draws each eye; in AR a ring sits on the surface found and a press gives the place', async () => {
  const dir = await buildPage('xr-bench2', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { XrBench2 } from './XrBench2.clarity';\nmount(XrBench2, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  const fakeSource = fs.readFileSync(path.join(ROOT, 'tests/runtime/xr-fake.js'), 'utf8').replace('export function installFakeXR', 'function installFakeXR');
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 300, height: 300 });
    await page.waitForFunction(() => window.__xr2?.ready && window.__xr2.api.effects, null, { timeout: 180000 });
    await page.evaluate((source) => {
      (0, eval)(source + '\nglobalThis.__installFakeXR = installFakeXR;');
      window.__fake = window.__installFakeXR(globalThis, {
        width: 512, height: 256, ipd: 0.4, modes: ['immersive-vr', 'immersive-ar'],
        makeFramebuffer(gl, w, h) {
          const fb = gl.createFramebuffer(), tex = gl.createTexture(), depth = gl.createRenderbuffer();
          gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          return fb;
        },
      });
      window.__xr2.api.renderer.gl.makeXRCompatible = async () => {};
      // what an eye sees: the box (red, or magenta through the lens), green (a hand), yellow (a ring), and a corner
      window.__eye = (which) => {
        const gl = window.__xr2.api.renderer.gl, layer = window.__fake.session.renderState.baseLayer, px = new Uint8Array(256 * 256 * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
        gl.readPixels(which === 'right' ? 256 : 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        let box = 0, sx = 0, green = 0, gx = 0, yellow = 0;
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
          const i = (y * 256 + x) * 4, r = px[i], g = px[i + 1];
          if (r > 150 && g < 80) { box++; sx += x; }
          else if (g > 100 && r < g - 60) { green++; gx += x; }
          else if (r > 150 && g > 150 && px[i + 2] < r - 50) yellow++;      // bright colours are written a little washed
        }
        return { box, x: box ? sx / box : -1, green, gx: green ? gx / green : -1, yellow, corner: [px[0], px[1], px[2], px[3]] };
      };
      // a hand held half a metre in front of the head: the wrist, the thumb to one side, four fingers in a row
      window.__hand = (base, pinch) => {
        const out = [[base[0], base[1], base[2]]];
        for (let k = 1; k <= 4; k++) out.push([base[0] - 0.05, base[1] + 0.02 * k, base[2]]);
        for (let f = 1; f <= 4; f++) for (let k = 1; k <= 5; k++) out.push([base[0] + 0.02 * f, base[1] + 0.02 * k, base[2]]);
        if (pinch) out[4] = [out[9][0] - 0.01, out[9][1], out[9][2]];
        return out;
      };
    }, fakeSource);

    // VR, through the lens
    await page.evaluate(async () => { await window.__xr2.api.xr.enter('immersive-vr'); window.__fake.head = { position: [0, 1.6, 0], yaw: 0, pitch: 0 }; window.__fake.frame(1000); window.__fake.frame(1016); });
    const asked = await page.evaluate(() => window.__fake.asked.options.optionalFeatures.join());
    assert(asked.includes('hand-tracking') && asked.includes('hit-test') && asked.includes('anchors'), 'the scene asks for what its hands and its hit test need: ' + asked);
    let left = await page.evaluate(() => window.__eye('left')), right = await page.evaluate(() => window.__eye('right'));
    assert(left.corner[2] > 110 && left.corner[2] < 145 && left.corner[0] < 10 && right.corner[2] > 110, 'both eyes\' pictures came through the lens (it adds blue): ' + left.corner + ' and ' + right.corner);
    assert(left.box > 150 && left.box < 600 && Math.abs(left.box - right.box) < 80, 'the box is in both: ' + left.box + ' and ' + right.box);
    assert(Math.abs(left.x - (128 + 8.5)) < 2.5 && Math.abs(right.x - (128 - 8.5)) < 2.5, 'each eye from its own place, in its own half: ' + left.x.toFixed(1) + ' and ' + right.x.toFixed(1));
    const told = await page.evaluate(() => ({ sizes: window.__xr2.told.sizes.slice(-1)[0], ratio: window.__xr2.told.ratios.slice(-1)[0] }));
    eq(told.sizes + ' ' + told.ratio, '256x256 1', 'the lens is told the size of an eye');
    assert(left.green === 0, 'no hand yet');

    // the left hand comes up, half a metre ahead and a little to the left
    await page.evaluate(() => { window.__fake.hands = [{ handedness: 'left', position: [-0.1, 1.5, -0.5], joints: window.__hand([-0.1, 1.5, -0.5], false), radius: 0.012 }]; window.__fake.frame(1033); });
    left = await page.evaluate(() => window.__eye('left')); right = await page.evaluate(() => window.__eye('right'));
    const hand = await page.evaluate(() => { const c = window.__xr2.api.xr.controller('left'); return { tracked: c.tracked.get(), pinching: c.pinching.get() }; });
    assert(hand.tracked && !hand.pinching, 'the hand is tracked');
    assert(left.green > 150 && right.green > 150, 'and drawn, bead by bead, in both eyes: ' + left.green + ' and ' + right.green);
    assert(left.gx > right.gx + 40, 'nearer than the box, so further apart in the two eyes: ' + left.gx.toFixed(1) + ' and ' + right.gx.toFixed(1));
    await page.evaluate(() => { window.__fake.hands[0].joints = window.__hand([-0.1, 1.5, -0.5], true); window.__fake.frame(1050); });
    await page.waitForFunction(() => window.__xr2.pinches === 1, null, { timeout: 5000 });

    // AR: no lens (the room is behind the picture); a ring where a surface is found; a press gives the place
    await page.evaluate(async () => { await window.__xr2.api.xr.exit(); window.__fake.hands = []; await window.__xr2.api.xr.enter('immersive-ar'); window.__fake.frame(2000); await new Promise((r) => setTimeout(r, 30)); window.__fake.frame(2016); });
    let ar = await page.evaluate(() => window.__eye('left'));
    assert(ar.corner[3] === 0 && ar.corner[2] === 0 && ar.box > 150 && ar.yellow === 0, 'AR: drawn plain, the rest clear, no ring while nothing is found: ' + JSON.stringify(ar));
    await page.evaluate(() => { window.__fake.surface = { position: [0, 1.6, -1], yaw: 0, pitch: Math.PI / 2 }; window.__fake.frame(2033); });      // a wall a metre ahead, facing the player
    ar = await page.evaluate(() => window.__eye('left'));
    assert(ar.yellow > 30, 'the ring sits on the surface found: ' + ar.yellow);
    const place = await page.evaluate(async () => {
      window.__fake.hands = [{ handedness: 'right', position: [0.2, 1.4, 0] }]; window.__fake.frame(2050);
      window.__fake.press('right');
      const e = window.__xr2.placed[0]; if (!e) return null;
      const held = await e.anchor();
      window.__fake.made[0].anchorSpace.anchor.position = [0.1, 1.62, -1.05]; window.__fake.frame(2066);
      return { at: e.position, anchored: held.anchored, now: Array.from(held.node.position) };
    });
    assert(place && Math.abs(place.at[1] - 1.6) < 1e-4 && Math.abs(place.at[2] + 1) < 1e-4 && place.anchored && Math.abs(place.now[0] - 0.1) < 1e-4 && Math.abs(place.now[2] + 1.05) < 1e-4, 'a press places, and the anchor follows the room: ' + JSON.stringify(place));
    await page.evaluate(() => window.__xr2.api.xr.exit());
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => ({ size: window.__xr2.told.sizes.slice(-1)[0], width: window.__xr2.api.renderer.width }));
    assert(back.size === '300x300' && back.width >= 300, 'out: the lens is the page\'s size again: ' + JSON.stringify(back));
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { server.close(); }
});

test('XR through WebGPU: where the browser has the WebXR/WebGPU binding a scene that asks for WebGPU is drawn with it in the headset, an eye to a layer or to half a texture, plain or through a lens; where it has not, it goes in through WebGL2', async () => {
  const dir = await buildPage('xr-bench3', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { XrBench3 } from './XrBench3.clarity';\nmount(XrBench3, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  const fakeSource = fs.readFileSync(path.join(ROOT, 'tests/runtime/xr-fake.js'), 'utf8').replace('export function installFakeXR', 'function installFakeXR');
  try {
    // 'none': the browser has no door from WebGPU to a headset. A browser with WebGPU of its own (a desktop Chrome) takes the door where there is one, in either run
    for (const [layout, query] of gpu ? [['array', ''], ['wide', ''], ['array', '#lens'], ['wide', '#lens']] : [['none', ''], ['array', '']]) {
      const { page, problems } = await openPage(server.url + '/' + (query ? '?lens' : ''), { width: 300, height: 300 });
      await page.addInitScript(([source, layout]) => {
        (0, eval)(source + '\nglobalThis.__installFakeXR = installFakeXR;');
        if (globalThis.WebGL2RenderingContext) WebGL2RenderingContext.prototype.makeXRCompatible = async function () {};
        window.__fake = window.__installFakeXR(globalThis, {
          width: 512, height: 256, ipd: 0.4, gpu: layout === 'none' ? null : { layout, format: 'rgba8unorm' },
          makeFramebuffer(gl, w, h) {
            const fb = gl.createFramebuffer(), tex = gl.createTexture(), depth = gl.createRenderbuffer();
            gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return fb;
          },
        });
        // what an eye sees, rows from the top: the red box (magenta through the lens) and the green one above it
        window.__look = async (which) => {
          const a = window.__xr3.api, fake = window.__fake, w = 256, h = 256;
          let px;
          if (a.backend === 'webgpu') {
            const device = a.renderer.device, layer = fake.layer;
            a.renderer.flush();
            const buf = device.createBuffer({ size: w * h * 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), enc = device.createCommandEncoder();
            enc.copyTextureToBuffer({ texture: layer.texture, origin: layer.wide ? [which === 'right' ? 256 : 0, 0, 0] : [0, 0, which === 'right' ? 1 : 0] }, { buffer: buf, bytesPerRow: w * 4 }, [w, h, 1]);
            device.queue.submit([enc.finish()]);
            await buf.mapAsync(GPUMapMode.READ);
            px = new Uint8Array(buf.getMappedRange().slice(0)); buf.unmap(); buf.destroy();
          } else {
            const gl = a.renderer.gl, up = new Uint8Array(w * h * 4);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fake.session.renderState.baseLayer.framebuffer); gl.readPixels(which === 'right' ? 256 : 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, up); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            px = new Uint8Array(w * h * 4);
            for (let y = 0; y < h; y++) px.set(up.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);      // WebGL reads from the bottom
          }
          let red = 0, rx = 0, ry = 0, green = 0, gy = 0;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (px[i] > 150 && px[i + 1] < 80) { red++; rx += x; ry += y; }
            else if (px[i + 1] > 150 && px[i + 1] > px[i] + 50 && px[i + 1] > px[i + 2] + 50) { green++; gy += y; }      // bright colours are written a little washed
          }
          return { red, x: red ? rx / red : -1, y: red ? ry / red : -1, green, gy: green ? gy / green : -1, corner: [px[0], px[1], px[2], px[3]] };
        };
      }, [fakeSource, layout]);
      await page.reload();
      await page.waitForFunction(() => window.__xr3?.ready, null, { timeout: 180000 });
      const backend = await page.evaluate(() => window.__xr3.api.backend), has = await page.evaluate(async () => { try { return !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch { return false; } });      // WebGPU that works, not only its name
      eq(backend, has && layout !== 'none' ? 'webgpu' : 'webgl2', 'the scene asks for WebGPU: it has it where the browser has both WebGPU and the door from it to a headset, and WebGL2 where it has not');
      if (gpu) eq(backend, 'webgpu', 'this run is the one with WebGPU');
      assert(await page.evaluate(() => window.__xr3.api.xr.supported('immersive-vr')), 'it can go in either way');
      await page.evaluate(async () => { await window.__xr3.api.xr.enter('immersive-vr', { scale: 1 }); window.__fake.head = { position: [0, 1.6, 0], yaw: 0, pitch: 0 }; window.__fake.frame(1000); window.__fake.frame(1016); });
      const how = await page.evaluate(() => ({ required: (window.__fake.asked.options.requiredFeatures || []).join(), layers: !!window.__fake.session.renderState.layers, base: !!window.__fake.session.renderState.baseLayer, format: window.__fake.layer && window.__fake.layer.init.colorFormat }));
      if (backend === 'webgpu') assert(how.required === 'webgpu' && how.layers && !how.base && how.format === 'rgba8unorm', 'the session is asked for with WebGPU, and given a layer in the format the headset prefers: ' + JSON.stringify(how));
      else assert(how.required === '' && how.base, 'through WebGL2: ' + JSON.stringify(how));
      const left = await page.evaluate(() => window.__look('left')), right = await page.evaluate(() => window.__look('right'));
      const label = `${backend}, ${layout}${query ? ', a lens' : ''}: `;
      assert(left.red > 150 && left.red < 600 && Math.abs(left.red - right.red) < 80, label + 'the box is in both eyes\' pictures: ' + left.red + ' and ' + right.red);
      assert(Math.abs(left.x - (128 + 8.5)) < 2.5 && Math.abs(right.x - (128 - 8.5)) < 2.5, label + 'each eye from its own place, in its own layer or half: ' + left.x.toFixed(1) + ' and ' + right.x.toFixed(1));
      assert(Math.abs(left.y - 128) < 2.5 && left.green > 60 && left.gy < 128 - 20 && right.green > 60, label + 'the right way up: the box above is above: ' + JSON.stringify(left));
      if (query) assert(left.corner[2] > 110 && left.corner[2] < 145 && right.corner[2] > 110, label + 'both eyes came through the lens: ' + left.corner + ' and ' + right.corner);
      else assert(left.corner.join() === '0,0,0,255' && right.corner.join() === '0,0,0,255', label + 'the rest is the scene\'s background: ' + left.corner + ' and ' + right.corner);
      // the head moves: the picture with it; then out, and the page draws again
      await page.evaluate(() => { window.__fake.head = { position: [0.5, 1.6, 0], yaw: 0, pitch: 0 }; window.__fake.frame(1033); });
      const moved = await page.evaluate(() => window.__look('left'));
      assert(Math.abs(moved.x - (128 + 8.5 - 21.3)) < 3, label + 'the head moved and the picture with it: ' + moved.x.toFixed(1));
      await page.evaluate(() => window.__xr3.api.xr.exit());
      await page.waitForTimeout(200);
      const back = await page.evaluate(() => { const a = window.__xr3.api, r = a.renders; a.invalidate('test'); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done({ drew: a.renders > r, width: a.renderer.width })))); });
      assert(back.drew && back.width >= 300, label + 'out: the page draws again, the size of the page: ' + JSON.stringify(back));
      eq(problems.join('\n'), '', label + 'no page errors');
      await page.close();
    }
  } finally { server.close(); }
});

test('XR check page: in a browser with no headset it says so; with one it goes in from a click, counts the pictures, sees the hand, hears the trigger light a lantern, and writes the report', async () => {
  const fakeSource = fs.readFileSync(path.join(ROOT, 'tests/runtime/xr-fake.js'), 'utf8').replace('export function installFakeXR', 'function installFakeXR');
  const { page, problems } = await openPage(`${demos.url}/demos/XrCheck.html`, { width: 420, height: 900 });
  await page.waitForFunction(() => /no headset|no WebXR/.test(document.querySelector('.gc-verdict')?.textContent || ''), null, { timeout: 60000 });
  assert(await page.locator('button', { hasText: 'Enter VR' }).isDisabled(), 'no headset: no way in is offered');
  // the same page with a headset that is not there
  await page.addInitScript((source) => {
    (0, eval)(source + '\nglobalThis.__installFakeXR = installFakeXR;');
    WebGL2RenderingContext.prototype.makeXRCompatible = async function () {};
    window.__fake = window.__installFakeXR(globalThis, {
      width: 512, height: 256, modes: ['immersive-vr'],
      makeFramebuffer(gl, w, h) {
        const fb = gl.createFramebuffer(), tex = gl.createTexture(), depth = gl.createRenderbuffer();
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return fb;
      },
    });
  }, fakeSource);
  await page.reload();
  await page.waitForFunction(() => /can go in/.test(document.querySelector('.gc-verdict')?.textContent || ''), null, { timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('.clarity-scene')?.__glscene?.xr, null, { timeout: 60000 });
  await page.locator('button', { hasText: 'Enter VR' }).click();
  await page.waitForFunction(() => /in the headset/.test(document.querySelector('.gc-verdict')?.textContent || ''), null, { timeout: 20000 });
  // forty frames of the headset: the head at the middle of the ring, the right hand pointing at the lantern straight ahead; the trigger at the twentieth
  const inside = await page.evaluate(() => {
    const fake = window.__fake, xr = document.querySelector('.clarity-scene').__glscene.xr;
    fake.head = { position: [0, 1.6, 0], yaw: 0, pitch: 0 };
    fake.hands = [{ handedness: 'right', position: [0.2, 1.3, -0.2], yaw: Math.atan2(0.2, 1.3), pitch: -Math.atan2(0.25, Math.hypot(0.2, 1.3)) }];
    let pointed = null;
    for (let i = 0; i < 40; i++) { fake.frame(1000 + i * 14); if (i === 20) { const hit = xr.controller('right').hit; pointed = hit && (hit.node.parent && hit.node.parent.name); fake.press('right'); } }
    return { pointed, origin: Array.from(xr.origin.position), presenting: xr.presenting.get() };
  });
  assert(inside.presenting && inside.pointed === 'lantern-0' && inside.origin.join() === '0,0,0', 'in the headset you stand in the middle of the ring, and the hand points at the lantern ahead: ' + JSON.stringify(inside));
  await page.waitForFunction(() => /1 of 8 alight/.test(document.querySelector('.mini-title')?.textContent || ''), null, { timeout: 10000 });
  await page.evaluate(() => window.__fake.session.end());
  await page.waitForFunction(() => /All is well/.test(document.querySelector('.gc-verdict')?.textContent || ''), null, { timeout: 10000 });
  const report = await page.locator('.gc-report').inputValue();
  assert(/WebXR: yes; VR: yes; AR: no/.test(report) && /Visit 1\. VR \(webgl2\): 40 pictures/.test(report) && /each 512×256/.test(report) && /hands: right \(tracked-pointer\)/.test(report) && /pointed at 1 lantern, 1 press heard; joints: none seen; lens: off; 0 complaints/.test(report), 'the report says what happened in the headset: ' + report);
  // again through the lens, with the controllers put down: the left hand is seen joint by joint, and pinches
  await page.locator('input[type=checkbox]').check();
  await page.waitForFunction(() => { const a = document.querySelector('.clarity-scene').__glscene; return a.effects && a.lights.uniforms.uScreen.value === 0; }, null, { timeout: 10000 });
  await page.locator('button', { hasText: 'Enter VR' }).click();
  await page.waitForFunction(() => /in the headset/.test(document.querySelector('.gc-verdict')?.textContent || ''), null, { timeout: 20000 });
  const second = await page.evaluate(() => {
    const fake = window.__fake, a = document.querySelector('.clarity-scene').__glscene, gl = a.renderer.gl;
    const hand = (pinch) => {
      const base = [-0.15, 1.4, -0.4], out = [[...base]];
      for (let k = 1; k <= 4; k++) out.push([base[0] - 0.05, base[1] + 0.02 * k, base[2]]);
      for (let f = 1; f <= 4; f++) for (let k = 1; k <= 5; k++) out.push([base[0] + 0.02 * f, base[1] + 0.02 * k, base[2]]);
      if (pinch) out[4] = [out[9][0] - 0.01, out[9][1], out[9][2]];
      return out;
    };
    fake.hands = [{ handedness: 'left', position: [-0.15, 1.4, -0.4], joints: hand(false), radius: 0.012 }];
    for (let i = 0; i < 40; i++) { if (i === 20) fake.hands[0].joints = hand(true); fake.frame(3000 + i * 14); }
    // the headset's picture: something is in both halves, and it came through the lens (the night sky is not black, and nothing is left clear)
    const px = new Uint8Array(512 * 256 * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fake.session.renderState.baseLayer.framebuffer); gl.readPixels(0, 0, 512, 256, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let lit = [0, 0], clear = 0;
    for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 255) clear++; if (px[i] + px[i + 1] + px[i + 2] > 300) lit[(i / 4) % 512 < 256 ? 0 : 1]++; }
    return { lit, clear, skin: a.scene.children.length > 0 };
  });
  assert(second.lit[0] > 200 && second.lit[1] > 200 && second.clear === 0, 'through the lens both eyes have their picture, whole: ' + JSON.stringify(second));
  await page.evaluate(() => window.__fake.session.end());
  await page.waitForFunction(() => /Visit 2\./.test(document.querySelector('.gc-report')?.value || ''), null, { timeout: 10000 });
  const again = await page.locator('.gc-report').inputValue();
  assert(/Visit 2\. VR \(webgl2\): 40 pictures/.test(again) && /hands: left \(tracked-pointer, a hand\)/.test(again) && /joints: left, 1 pinch; lens: on; 0 complaints/.test(again), 'the second visit: a hand by its joints, a pinch, the lens: ' + again);
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('Shadows: with cascades the sun\'s shadows reach from the eye\'s feet to far away, and a thin stick near the eye keeps a sharp one; one map has them near, or everywhere and blurred', async () => {
  const dir = await buildPage('shadow-bench', { stdin: { contents: `import { mount } from './clarity-runtime.js';\nimport { ShadowBench } from './ShadowBench.clarity';\nmount(ShadowBench, document.getElementById('app'));`, resolveDir: path.join(ROOT, 'tests/e2e'), sourcefile: 'entry.js', loader: 'js' } });
  const server = await staticServer(dir);
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 520, height: 360 });
    await page.waitForFunction(() => window.__shadow?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(300);
    eq(await page.evaluate(() => window.__shadow.api.backend), gpu ? 'webgpu' : 'webgl2', 'drawn with the renderer that was asked for');
    // the sun stands at 45° over +x: a thing h high throws its shadow h towards −x. Beside each: the ground in the middle of its shadow, and just past it, in the sun
    const read = (cascades, extent) => page.evaluate(async ([cascades, extent]) => {
      const b = window.__shadow; b.set(cascades, extent);
      await new Promise((r) => setTimeout(r, 60)); b.api.render();
      const at = await b.look(), block = (w, h, d, z) => ({ shade: at([-w / 2 - h / 2, 0, z]), sun: at([-w / 2 - h / 2, 0, z + d * 1.2]) });
      return { near: block(0.5, 2, 0.5, -3), mid: block(3, 6, 4, -40), far: block(6, 12, 10, -100), last: block(8, 16, 14, -150), thin: { shade: at([0.5, 0, 0]), sun: at([0.5, 0, 0.9]) } };
    }, [cascades, extent]);
    const dark = (s) => s.sun - s.shade, all = (r) => JSON.stringify(r);
    // one map of ten units round the sun's target: shadows near it, none further on
    const one = await read(0, 10);
    assert(dark(one.near) > 40 && dark(one.thin) > 25, 'one map: the post and the stick near the eye have shadows: ' + all(one));
    assert(Math.abs(dark(one.mid)) < 8 && Math.abs(dark(one.far)) < 8 && Math.abs(dark(one.last)) < 8, 'and what stands beyond its ten units has none: ' + all(one));
    // the same map stretched over everything: the far blocks have shadows, and the stick near the eye is lost between texels a third of a unit wide
    const wide = await read(0, 180);
    assert(dark(wide.mid) > 40 && dark(wide.far) > 40 && dark(wide.last) > 15, 'one map stretched to 180: the far blocks have shadows: ' + all(wide));
    assert(dark(wide.thin) < 12, 'but the stick has none to speak of: ' + all(wide));
    // three cascades: everything has its shadow, and the stick's is as sharp as with the small map
    const three = await read(3, 10);
    for (const k of ['near', 'mid', 'far', 'last']) assert(dark(three[k]) > 40, 'cascades: the ' + k + ' one has its shadow: ' + all(three));
    assert(dark(three.thin) > 25, 'and the stick near the eye keeps a sharp one: ' + all(three));
    assert(Math.abs(three.near.sun - one.near.sun) < 6 && Math.abs(three.near.shade - one.near.shade) < 14, 'near the eye the picture is the one the small map gives: ' + all([three.near, one.near]));
    // four and two work too, and going back to none is the small map again
    const four = await read(4, 10), two = await read(2, 10), back = await read(0, 10);
    assert(dark(four.last) > 40 && dark(four.thin) > 25 && dark(two.far) > 40 && dark(two.near) > 40, 'four cascades, and two: ' + all([four, two]));
    eq(all([back.near, back.far]), all([one.near, one.far]), 'back to one map');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally { await server.close(); }
});

test('WebMCP: in a Chrome that has it, a page\'s AI contracts are its agent\'s tools, found and called through document.modelContext, with what is forbidden kept out', async () => {
  const b = await chromium.launch({ ...launch, args: [...launch.args, '--enable-features=WebMCP'] });
  try {
    const page = await b.newPage(), problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    await page.goto(`${demos.url}/demos/AIAgentConsole.html`);
    if (!(await page.evaluate(() => !!document.modelContext))) throw new Skip('this Chrome has no WebMCP (Chrome 146 or later, started with --enable-features=WebMCP)');
    await page.waitForFunction(async () => (await document.modelContext.getTools()).some((t) => t.name === 'user_account_upgrade'), null, { timeout: 10000 });
    const r = await page.evaluate(async () => {
      const mc = document.modelContext, tools = await mc.getTools(), by = (n) => tools.find((t) => t.name === n);
      const before = JSON.parse(await mc.executeTool(by('user_account_read'), {}));
      const after = JSON.parse(await mc.executeTool(by('user_account_upgrade'), {}));
      await new Promise((r) => setTimeout(r, 50));
      return { names: tools.map((t) => t.name).filter((n) => n.startsWith('user_account')).sort(), description: by('user_account_upgrade').description, read: Object.keys(before).sort(), plan: after.state.plan, shown: document.body.textContent.includes('Pro') };
    });
    eq(r.names.join(), 'user_account_downgrade,user_account_read,user_account_reset_name,user_account_upgrade', 'one tool an action, one to read');
    eq(r.read.join(), 'email,name,plan', 'the forbidden fields are not in what an agent reads');
    assert(/cannot change balance, apiKey/.test(r.description), r.description);
    eq(r.plan + ' ' + r.shown, 'Pro true', 'the call changed the page');
    // a 3D world built with esbuild, and a scene built with Vite (its index.html line): the same
    for (const [url, tool] of [['/demos/OrbRun.html#low', 'orb_run_start'], ['/demos/LastFerry.html', 'experience_start']]) {
      await page.goto(demos.url + url);
      await page.waitForFunction(async (n) => (await document.modelContext.getTools()).some((t) => t.name === n), tool, { timeout: 20000 });
    }
    eq(problems.join('\n'), '', 'no page errors');
  } finally { await b.close(); }
});

// ─── twelve scenes with a page of their own, and a flight game ───────────────
// (website/demos-src/scenes/solo.html: no shell and no shared styles. On a software GPU only the lightest is opened.)
const SOLO = [
  ['SoftTaxonomy', 'viewer'], ['RoseMeridian', 'viewer'], ['EmberWindow', 'viewer'], ['BellwaterDispatch', 'viewer'], ['SoundingLine', 'viewer'],
  ['KiteOrchard', 'viewer'], ['TidalOrrery', 'viewer'], ['MothlightPress', 'viewer'], ['VesperMere', 'chimes'], ['AfterglowSkate', 'skate'],
  ['CloudwakeSushi', 'sushi'], ['SunspoolRelay', 'relay'],
];
test('Solo scenes: every scene with a page of its own is on the showcase\'s list with its cover; each opens live, draws a picture, speaks English, asks nothing of another site, and an agent uses the controls a person has', async () => {
  const { DEMOS: LISTED } = await import(pathToFileURL(path.join(ROOT, 'website/src/demos.js')).href);
  const css = fs.readFileSync(path.join(ROOT, 'website/src/styles.css'), 'utf8');
  for (const [id] of SOLO) {
    assert(LISTED.some((d) => d.id === id), id + ' is listed');
    const cover = new RegExp('\\.p-' + id + ' \\{[^}]*url\\(/demos/(scenes/covers/[\\w-]+\\.webp)\\)').exec(css);
    assert(cover && fs.existsSync(path.join(DEMOS, 'demos', cover[1])), id + ' has a cover that is there');
    const html = fs.readFileSync(path.join(DEMOS, 'demos', id + '.html'), 'utf8');
    assert(/<main id="experience">/.test(html) && /<meta name="description" content="[^"]{40,}"/.test(html) && !/id="shell"/.test(html), id + ': a page of its own, with a description');
  }
  for (const [id, kind] of OWN_GPU ? SOLO : SOLO.slice(0, 1)) {
    const { page, problems } = await openPage(`${demos.url}/demos/${id}.html`, { width: 1200, height: 760 });
    const outside = [];
    page.on('request', (r) => { if (!r.url().startsWith(demos.url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    await page.waitForFunction(() => document.querySelector('[data-mode]')?.dataset.mode === 'live', null, { timeout: 240000, polling: 500 });
    await page.waitForTimeout(800);
    const seen = await page.evaluate(() => {
      const api = document.querySelector('.clarity-scene').__glscene, c = document.createElement('canvas');
      c.width = 96; c.height = 60; api.render();
      const g = c.getContext('2d'); g.drawImage(api.canvas, 0, 0, 96, 60);
      const d = g.getImageData(0, 0, 96, 60).data; let lo = 255, hi = 0;
      for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v; }
      return { spread: hi - lo, lang: document.documentElement.lang, title: document.title, h1: document.querySelector('h1')?.textContent ?? '', three: !!globalThis.__THREE__ };
    });
    assert(seen.spread > 24, id + ': a picture with light and dark in it: ' + seen.spread);
    eq(seen.lang + ' ' + seen.three, 'en false', id + ': in English, and no three.js');
    assert(seen.title.endsWith(' · Clarity.js interactive scenes') && seen.h1 && seen.title.replace(/\s/g, '').startsWith(seen.h1.replace(/\s/g, '')), id + ': named in its title and its heading: ' + seen.title + ' / ' + seen.h1);   // (a heading may break its name over two lines)
    const read = (name) => page.evaluate((n) => [...document.querySelectorAll('*')].find((e) => e.__clarity_ai__).__clarity_ai__.read(n), name);
    const act = (name, ...args) => page.evaluate(([n, a]) => [...document.querySelectorAll('*')].find((e) => e.__clarity_ai__).__clarity_ai__.act(n, ...a), [name, args]);
    eq(await read('mode'), 'live', id + ': an agent reads that the scene is live');
    if (kind === 'viewer') {
      await act('choose', 2); await act('level', 0.9); await act('primary');
      const st = await read('settings');
      eq([st.preset, st.level, st.action].join(), '2,0.9,1', id + ': the third choice, the slider and the button, through the contract');
      eq(await page.evaluate(() => document.querySelector('article.pv').dataset.preset + ' ' + document.querySelector('.pv-tabs [aria-pressed=true]').dataset.option), '2 2', id + ': and the page shows it');
      await act('choose', 99); eq((await read('settings')).preset, 2, id + ': a choice that is not there is the last one');
    } else if (kind === 'chimes') {
      eq(await read('count'), 0, 'no chime has sounded');
      await act('chime', 0); await page.waitForTimeout(300);
      eq(await read('count'), 1, 'one chime rung by the agent');
      await act('chime', 1); await page.waitForTimeout(300); await act('chime', 2); await page.waitForTimeout(600);
      const song = await read('song');
      assert((await read('count')) === 3 || song.encounters > 0, 'all three rung: the ray is called');
    } else if (kind === 'skate') {
      eq((await read('run')).auto, true, 'the line is ridden for you at first');
      await act('ride'); await page.waitForTimeout(500);
      eq((await read('run')).auto, false, 'the agent takes the board');
      await act('camera'); eq((await read('settings')).angle, 1, 'and changes the camera');
    } else if (kind === 'sushi') {
      const order = await read('order');
      assert(order >= 0 && order <= 2, 'the first traveller asks for a plate: ' + order);
      await act('plate', (order + 1) % 3);
      eq([await read('served'), await read('result')].join(), '0,wrong', 'the wrong plate is not served');
      await act('plate', order);
      eq([await read('served'), await read('result')].join(), '1,served', 'the right one is');
    } else {
      eq((await read('run')).auto, true, 'the courier runs the route for you at first');
      await act('restart', false); await page.waitForTimeout(500);
      eq((await read('run')).auto, false, 'the agent starts a run of its own');
      await act('angle'); eq((await read('config')).camera, 1, 'and changes the camera');
    }
    eq(outside.join(' '), '', id + ': nothing is asked of another site');
    eq(problems.join(' | '), '', id + ': no page errors');
    await page.close();
  }
});

test('Yelkovan: the flight game of the showcase opens in English, its own pilot flies all six sectors and silences the turbine, the score is counted and the route list follows; nothing is loaded from elsewhere', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/Yelkovan.html?qa=1`, { width: 1280, height: 800 });
  const outside = [];
  page.on('request', (r) => { if (!r.url().startsWith(demos.url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.waitForFunction(() => window.yelkovanQA, null, { timeout: 30000 });
  const words = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  for (const w of ['STORM ISLANDS', 'A VERTICAL FLIGHT GAME', 'Take off', 'Pearl Passage', 'Storm’s Eye', 'Flight controls', 'Gust of wind', '← Showcase']) assert(words.includes(w), 'the page says "' + w + '": ' + words.slice(0, 300));
  assert(!/[ğışĞİŞ]/.test(words), 'and nothing is left in Turkish: ' + (words.match(/\S*[ğışĞİŞ]\S*/) || [''])[0]);
  eq(await page.evaluate(() => document.documentElement.lang + ' ' + document.querySelector('.navlink').getAttribute('href')), 'en /showcase', 'the page is in English and leads back to the showcase');
  eq((await page.evaluate(() => window.yelkovanQA.start())).mode, 'play', 'the flight begins');
  let s, seen = new Set();
  for (let i = 0; i < 60; i++) { s = await page.evaluate(() => window.yelkovanQA.auto(600)); seen.add(s.stage); if (s.mode !== 'play') break; }
  eq([s.mode, s.stage, [...seen].join('')].join(), 'won,6,123456', 'the pilot crosses all six sectors and wins');
  assert(s.score > 10000 && s.kills > 100 && s.hull > 0, 'with a score, the enemies downed and the hull that is left: ' + JSON.stringify(s));
  const end = await page.evaluate(() => ({ card: document.querySelector('.overlay').innerText.replace(/\s+/g, ' '), score: document.querySelector('.scoreboard .digits').textContent, done: document.querySelectorAll('.routeList .done').length, canvas: (() => { const c = document.getElementById('sky'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 64) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; })() }));
  assert(/RUN COMPLETE/.test(end.card) && end.card.includes('Your score is ' + s.score) && /Fly again/.test(end.card), 'the card at the end says so: ' + end.card);
  eq(Number(end.score), s.score, 'the scoreboard shows the same score');
  assert(end.done >= 5 && end.canvas > 40, 'the route list is ticked off, and the sky is painted: ' + end.done + ', ' + end.canvas);
  eq(outside.join(' '), '', 'nothing is asked of another site');
  eq(problems.join(' | '), '', 'no page errors');
  await page.close();
});

test('WebGPU check: every 3D world of the showcase is on its list, and on this machine\'s GPU each one is drawn with WebGPU without a complaint', async () => {
  const { DEMOS: LISTED } = await import(pathToFileURL(path.join(ROOT, 'website/src/demos.js')).href);
  // gpucheck.js imports the renderer's translator, which is for a browser: its list is read from the source
  const src = fs.readFileSync(path.join(ROOT, 'website/demos-src/src/gpucheck.js'), 'utf8');
  assert(/export const WORLDS = DEMOS\.filter\(\(d\) => !NOT_RENDERER\[d\.id\]\)/.test(src), 'the list is the showcase\'s own');
  const left = /NOT_RENDERER = \{([^}]*)\}/.exec(src)[1].match(/\w+(?=:)/g) ?? [];
  eq(left.join(), 'MorningCatch,Yelkovan', 'only the two 2D worlds are left out');
  if (!OWN_GPU) return;                                // 31 worlds on a software GPU take too long to be worth it
  const want = LISTED.filter((d) => !left.includes(d.id)).map((d) => d.id);
  const { page, problems } = await openPage(`${demos.url}/demos/GpuCheck.html?seconds=1&shaders=0`, { width: 420, height: 900 });
  await page.waitForFunction(() => window.__gpucheck, null, { timeout: 900000, polling: 2000 });
  const r = await page.evaluate(() => window.__gpucheck.worlds.map((w) => ({ id: w.id, backend: w.backend, drawn: w.drawn, problems: w.problems, note: w.note })));
  eq(r.map((w) => w.id).join(), want.join(), 'the worlds checked are the worlds of the showcase');
  const wrong = r.filter((w) => w.backend !== 'webgpu' || !w.drawn || w.problems.length || w.note).map((w) => `${w.id}: ${w.backend || 'no renderer'}${w.drawn ? '' : ', nothing drawn'}${w.note ? ', ' + w.note : ''}${w.problems.length ? ', ' + w.problems.join(' | ') : ''}`);
  eq(wrong.join('\n'), '', `all ${want.length} drawn with WebGPU`);
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
});

test('WebGPU check: the page opens worlds with ?gpu, hands every shader program the tests know to the browser\'s compiler, and says what it found; without WebGPU it says that', async () => {
  const { page, problems } = await openPage(`${demos.url}/demos/GpuCheck.html?only=OrbRun,Dustup&seconds=1`, { width: 420, height: 900 });
  await page.waitForFunction(() => window.__gpucheck, null, { timeout: 300000 });
  const r = await page.evaluate(() => {
    const v = window.__gpucheck, verdict = document.querySelector('.gc-verdict');
    return { gpu: v.browser.gpu, worlds: v.worlds.map((w) => `${w.id} ${w.backend} ${w.drawn} ${w.problems.length}`), problems: v.worlds.flatMap((w) => w.problems), shaders: v.shaders && { total: v.shaders.total, accepted: v.shaders.accepted, why: v.shaders.why, first: v.shaders.failed[0] },
      text: v.text, good: verdict.classList.contains('good'), words: verdict.textContent, pictures: [...document.querySelectorAll('.gc-pic img')].map((i) => i.naturalWidth), bad: document.querySelectorAll('.gc-row.bad').length, report: document.querySelector('.gc-report').value, frames: document.querySelectorAll('iframe').length };
  });
  const listed = JSON.parse(fs.readFileSync(path.join(DEMOS, 'gpu-check/shaders.json'), 'utf8')).length;
  assert(listed > 100, 'the list of shader programs is there: ' + listed);
  eq(r.problems.join(' | '), '', 'no world complained');
  eq(r.pictures.join(), '320,320', 'a picture of each world');
  eq(r.bad + ' ' + r.frames, '0 0', 'no row is marked, and the frames are gone');
  assert(r.good, 'the page says all is well: ' + r.words);
  eq(r.report, r.text, 'the report is in the field to copy');
  if (gpu) eq(r.gpu, true, 'this browser has WebGPU');
  if (r.gpu) {                                         // the other browser may have it too: on a machine with a GPU of its own it does
    eq([...r.worlds].sort().join(), 'Dustup webgpu true 0,OrbRun webgpu true 0', 'both worlds drawn with WebGPU');      // in the order the showcase lists them
    eq(JSON.stringify(r.shaders), JSON.stringify({ total: listed, accepted: listed, why: '' }), 'every program translated here and accepted by the compiler');
    assert(/All 2 worlds were drawn with WebGPU, and all \d+ shader programs were accepted/.test(r.words) && /Shaders: \d+ of \d+ programs accepted/.test(r.text) && /WebGPU: yes\. /.test(r.text), 'in words: ' + r.words);
  } else {
    eq([...r.worlds].sort().join(), 'Dustup webgl2 true 0,OrbRun webgl2 true 0', 'both worlds drawn with WebGL2 instead');      // in whichever order they finish
    eq(r.shaders, null, 'no compiler to hand shaders to');
    assert(/This browser has no WebGPU\. 2 of 2 worlds were drawn with WebGL2/.test(r.words) && /WebGPU: no\. /.test(r.text), 'in words: ' + r.words);
  }
  eq(problems.join('\n'), '', 'no page errors');
  await page.close();
  // a page behind another app gets no frames: a world that ran then is run again, and if the page is never in front, the report says so instead of saying all is well
  const away = async (always) => {
    const { page, problems } = await openPage(`${demos.url}/demos/GpuCheck.html?only=OrbRun&seconds=1&shaders=0`, { width: 420, height: 900 });
    await page.evaluate((always) => {
      let hidden = false;
      Object.defineProperty(document, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible'), configurable: true });
      const blink = () => { hidden = true; document.dispatchEvent(new Event('visibilitychange')); setTimeout(() => { hidden = false; document.dispatchEvent(new Event('visibilitychange')); }, 150); };
      // (the page is away while a world is running: when its frame is put in, not when this script happens to arrive.
      // A machine that takes longer to hand over its GPU had the first blink over before the first world began.)
      const stage = document.querySelector('.gc-stage');
      let blinks = 0;
      const world = () => { if (stage.querySelector('iframe') && (always || !blinks)) { blinks++; blink(); } };
      world();
      new MutationObserver(world).observe(stage, { childList: true });
    }, always);
    await page.waitForFunction(() => window.__gpucheck, null, { timeout: 300000 });
    const r = await page.evaluate(() => { const v = window.__gpucheck, w = v.worlds[0], verdict = document.querySelector('.gc-verdict'); return { tries: w.tries, unseen: w.unseen, good: verdict.classList.contains('good'), words: verdict.textContent, line: document.querySelector('.gc-line').textContent, bad: document.querySelectorAll('.gc-row.bad').length, text: v.text }; });
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
    return r;
  };
  const once = await away(false);
  eq(`${once.tries} ${once.unseen} ${once.good} ${once.bad}`, '2 false true 0', 'away for a moment: the world is run again, and seen: ' + once.words);
  assert(/seen at try 2/.test(once.text), 'the report says it took two tries: ' + once.text.split('\n').find((l) => /Orb Run/.test(l)));
  const never = await away(true);
  eq(`${never.tries} ${never.unseen} ${never.good} ${never.bad}`, '3 true false 1', 'away every time: three tries, and no "all is well": ' + never.words);
  assert(/not on the screen/.test(never.words) && /not on the screen/.test(never.line) && /not on the screen/.test(never.text), 'it says why, on the page and in the report: ' + never.line);
});

test('every demo opens without page errors', async () => {
  // AnalyticsDashboard loads its chart libraries from CDNs, so it is left to the network-enabled run.
  const names = fs.readdirSync(path.join(DEMOS, 'demos')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5))
    .filter((n) => n !== 'AnalyticsDashboard' || process.env.CLARITY_E2E_NETWORK)
    .filter((n) => n !== 'GpuCheck');                  // a page that opens the worlds itself: it has a test of its own
  const bad = [];
  for (const n of names) {
    const { page, problems } = await openPage(`${demos.url}/demos/${n}.html`);
    await page.waitForTimeout(400);
    // a demo draws into #app; the scenes (website/demos-src/scenes) into #stage, or into #experience on a page of their own, once their scene's code has come
    const filled = () => (document.getElementById('app') ?? document.getElementById('stage') ?? document.getElementById('experience'))?.children.length > 0;
    await page.waitForFunction(filled, null, { timeout: 15000 }).catch(() => {});
    const empty = !(await page.evaluate(filled));
    if (empty) problems.push('nothing rendered');
    if (problems.length) bad.push(`${n}: ${problems.join(' | ')}`);
    await page.close();
  }
  eq(bad.join('\n'), '', 'demos with problems');
  assert(names.length >= 9, 'found the demos: ' + names.join(', '));
});

// ─── scaffolded apps ─────────────────────────────────────────────────────────
let work;

test('create-clarity --ssr --router: server-rendered pages hydrate without differences and stay interactive', async () => {
  const appDir = scaffoldApp(work, 'ssr-app', ['--ssr', '--router']);
  const server = await startNode(['server.js', '--prod'], appDir, { PORT: '0' });
  try {
    const raw = await (await fetch(server.url + '/about')).text();
    assert(/<h1>About<\/h1>/.test(raw), 'server HTML contains the page');
    assert(/__CLARITY_DATA__/.test(raw), 'state is serialised');

    const { page, problems } = await openPage(server.url + '/');
    await hydrated(page);
    await page.click('button');
    await page.click('button');
    eq((await page.textContent('button')).replace(/\s+/g, ' ').trim(), 'Clicked 2 times');

    await page.click('text=About');
    await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'About');
    await page.waitForFunction(() => document.activeElement?.tagName === 'H1', null, { timeout: 5000 });
    eq(await page.evaluate(() => document.getElementById('clarity-route-announcer')?.textContent), 'About', 'page announced');

    await page.goBack();
    await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Welcome home');
    await page.goto(server.url + '/hello-world');
    await hydrated(page);
    eq(await page.textContent('h1'), 'Dynamic route', 'deep link hydrates');
    eq(problems.join('\n'), '', 'no page errors or Clarity warnings (hydration differences would warn)');
    await page.close();
  } finally {
    server.close();
  }
}, { app: true });

test('create-clarity --spa --router: built app routes on the client with focus management', async () => {
  const appDir = scaffoldApp(work, 'spa-app', ['--spa', '--router']);
  const server = await staticServer(path.join(appDir, 'dist'), { spa: true });
  try {
    const { page, problems } = await openPage(server.url + '/');
    await page.waitForSelector('h1');
    await page.click('text=About');
    await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'About');
    await page.waitForFunction(() => document.activeElement?.tagName === 'H1', null, { timeout: 5000 });
    await page.goto(server.url + '/some-slug');
    await page.waitForSelector('h1');
    eq(await page.textContent('h1'), 'Dynamic route');
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();
  } finally {
    await server.close();
  }
}, { app: true });

test('create-clarity --game: the game template installs, passes its own tests, builds small, and is played by a click, by an agent in the page, and by an agent outside it over MCP', async () => {
  const appDir = scaffoldApp(work, 'game-app', ['--game']);
  // its own tests and its balance run, with no browser
  const tests = run('npm', ['test'], appDir, 'npm test (game-app)');
  // off a terminal Node 22 writes '# pass 6'; Node 24 writes the line with an info sign (U+2139) for the #
  assert(/^(?:#|\u2139) pass 6$/m.test(tests) && /^(?:#|\u2139) fail 0$/m.test(tests), 'the rules pass their six tests: ' + tests.slice(-300));
  const games = JSON.parse(run(process.execPath, [path.join(ROOT, 'src/cli.js'), 'balance', 'src/rules.js', '--seeds', '8', '--seconds', '60', '--json'], appDir, 'clarity balance (game-app)'));
  assert(games.summary.games === 8 && games.summary.measures.score.min >= 3, 'eight games on eight seeds, each with sparks caught: ' + JSON.stringify(games.summary.measures.score));
  // what is shipped: one script, with the renderer, the sound and the runtime in it (and, apart, the WebMCP bridge, fetched only by a browser that has WebMCP)
  const all = fs.readdirSync(path.join(appDir, 'dist/assets')).filter((f) => f.endsWith('.js')), js = all.filter((f) => !f.startsWith('webmcp-'));
  const bytes = zlib.gzipSync(fs.readFileSync(path.join(appDir, 'dist/assets', js[0])), { level: 9 }).length;
  // the limit is set by hand, like the budgets in size-budget.json: 60 KB until 1.15, whose runtime work took it to 60.15; 61.2 with a shadow for
  // every lamp in the lit shader (the six looks of a lamp that shines all round, found from its place alone)
  assert(js.length === 1 && all.length <= 2 && bytes < 62000, 'the whole game is one script under 62 KB gzipped: ' + bytes + ' ' + all.join());
  const server = await staticServer(path.join(appDir, 'dist'));
  try {
    const { page, problems } = await openPage(server.url + '/', { width: 800, height: 600 });
    await page.waitForFunction(() => window.clarity?.game?.(), null, { timeout: 60000 });
    eq(await page.evaluate(() => window.clarity.game().read('status')), 'ready');
    // a person: the Start button
    await page.click('[data-testid="start"]');
    await page.waitForFunction(() => window.clarity.game().read('status') === 'playing');
    eq(await page.evaluate(() => window.clarity.game().read('sparks').length + ' ' + window.clarity.game().read('lives')), '4 3', 'four sparks on the field, three lives');
    assert(await page.evaluate(() => document.querySelector('.card') === null), 'the start card is gone');
    // held until the player has moved, not for a set time: on a slow machine the first frames are long
    await page.keyboard.down('ArrowRight');
    const moved = await page.waitForFunction(() => window.clarity.game().read('player').x > 0.5, null, { timeout: 15000 }).then(() => true, () => false);
    await page.keyboard.up('ArrowRight');
    assert(moved, 'the right arrow moves the player to the right: x = ' + await page.evaluate(() => window.clarity.game().read('player').x));
    // an agent: only what the contract lets it see and do, with time in its own hands
    const played = await page.evaluate(() => {
      const c = window.clarity, game = c.game();
      c.clock.pause();
      let denied = ''; try { game.act('toggleSound'); } catch (e) { denied = String(e.message); }
      const before = game.read('score');
      for (let i = 0; i < 1500 && game.read('status') === 'playing' && game.read('score') < before + 3; i++) {
        const p = game.read('player'), sparks = game.read('sparks');
        let best = sparks[0]; for (const s of sparks) if (Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z)) best = s;
        const d = Math.hypot(best.x - p.x, best.z - p.z) || 1;
        game.act('steer', (best.x - p.x) / d, (best.z - p.z) / d);
        c.clock.step(1 / 60);
      }
      return { score: game.read('score') - before, status: game.read('status'), denied, shown: document.querySelector('[data-testid="score"]').textContent, total: game.read('score') };
    });
    assert(played.score >= 3 || played.status === 'over', 'steering to the nearest spark, frame by frame, the agent catches three (or is caught first): ' + JSON.stringify(played));
    eq(played.shown, String(played.total), 'and the page shows the score the rules hold');
    assert(/toggleSound|not.*action|actionable/i.test(played.denied), 'what is not in the contract cannot be called: ' + played.denied);
    eq(problems.join('\n'), '', 'no page errors');
    await page.close();

    // an agent outside the browser, over MCP: `clarity mcp` on stdio, the page connected to it because its address says ?agent
    const mcp = spawn(process.execPath, [path.join(ROOT, 'src/cli.js'), 'mcp', '--port', '0'], { stdio: ['pipe', 'pipe', 'pipe'] });
    try {
      let err = '', out = ''; const waiters = new Map();
      mcp.stderr.on('data', (d) => { err += d; });
      mcp.stdout.on('data', (d) => { out += d; for (let i; (i = out.indexOf('\n')) >= 0;) { const line = out.slice(0, i); out = out.slice(i + 1); if (!line.trim()) continue; const m = JSON.parse(line); waiters.get(m.id)?.(m); waiters.delete(m.id); } });
      const until = async (test, what) => { for (let i = 0; i < 200; i++) { if (test()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error('timed out waiting for ' + what + ': ' + err); };
      await until(() => /waiting for a page on http:\/\/127\.0\.0\.1:(\d+)/.test(err), 'the server to say where it listens');
      const port = /127\.0\.0\.1:(\d+)/.exec(err)[1];
      let n = 0;
      const meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {}, 'io.modelcontextprotocol/clientInfo': { name: 'e2e', version: '1' } };
      const rpc = (method, params = {}) => new Promise((ok) => { const id = ++n; waiters.set(id, ok); mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params: { ...params, _meta: meta } }) + '\n'); });
      const tool = async (name, args = {}) => { const r = (await rpc('tools/call', { name, arguments: args })).result; if (r.isError) throw new Error(name + ': ' + r.content[0].text); return r; };
      const found = (await rpc('server/discover')).result;
      assert(found.supportedVersions.includes('2026-07-28') && found.capabilities.tools, 'the server says what it speaks');
      eq((await rpc('tools/list')).result.tools.map((t) => t.name).join(' '), 'clarity_games clarity_read clarity_act clarity_clock clarity_wait clarity_view clarity_check clarity_routes clarity_logs clarity_screenshot', 'the tools to play, and the ones for an agent at work');
      const alone = (await rpc('tools/call', { name: 'clarity_games', arguments: {} })).result;
      assert(alone.isError && alone.content[0].text.includes('?agent=' + port), 'with no page yet, it says how to bring one: ' + alone.content[0].text);
      const opened = await openPage(server.url + '/?agent=' + port, { width: 800, height: 600 });
      await until(() => /a page connected/.test(err), 'the page to connect');
      const games = (await tool('clarity_games')).structuredContent.pages;
      eq(games.length + ' ' + JSON.stringify(games[0].components), '1 [{"component":"Game","readable":["status","score","lives","player","sparks","shards"],"actions":["start()","steer(x, z)"]}]', 'the agent is told what the game lets it read and do, and what each action takes');
      await tool('clarity_clock', { do: 'pause' });
      const began = (await tool('clarity_act', { component: 'Game', action: 'start' })).structuredContent;
      eq(began.state.status + ' ' + began.state.sparks.length, 'playing 4');
      // play: read, steer to the nearest spark, move time on by six frames; nothing happens between the moves
      let state = began.state, moves = 0;
      for (; moves < 400 && state.status === 'playing' && state.score < 2; moves++) {
        const p = state.player; let best = state.sparks[0];
        for (const s of state.sparks) if (Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z)) best = s;
        const d = Math.hypot(best.x - p.x, best.z - p.z) || 1;
        await tool('clarity_act', { component: 'Game', action: 'steer', args: [(best.x - p.x) / d, (best.z - p.z) / d] });
        await tool('clarity_clock', { do: 'step', frames: 6 });
        state = (await tool('clarity_read', { component: 'Game' })).structuredContent;
      }
      assert(state.score >= 2 || state.status === 'over', 'through MCP alone the agent caught two sparks (or was caught) in ' + moves + ' moves: ' + JSON.stringify({ score: state.score, status: state.status }));
      const still = (await tool('clarity_read', { component: 'Game', keys: ['player'] })).structuredContent.player;
      await new Promise((r) => setTimeout(r, 150));
      eq(JSON.stringify((await tool('clarity_read', { component: 'Game', keys: ['player'] })).structuredContent.player), JSON.stringify(still), 'while the agent holds the clock, the game does not move');
      const view = await tool('clarity_view');
      assert(/Page "game-app"/.test(view.content[0].text) && /player: group/.test(view.content[0].text) && /spark-\d+: mesh #\w{6}, [\w ]+, [\d.]+ away/.test(view.content[0].text) && /Last announced: (Spark caught|The game has begun|Hit|Out of lives)/.test(view.content[0].text), 'what is on screen, in words: ' + view.content[0].text.slice(0, 700));
      const shot = (await tool('clarity_screenshot')).content[0];
      assert(shot.type === 'image' && shot.mimeType === 'image/jpeg' && shot.data.length > 2000 && shot.data.startsWith('/9j/'), 'and a picture of it: ' + shot.mimeType + ', ' + shot.data.length + ' characters');
      const refused = (await rpc('tools/call', { name: 'clarity_act', arguments: { component: 'Game', action: 'toggleSound' } })).result;
      assert(refused.isError && /toggleSound/.test(refused.content[0].text), 'what the game does not offer is refused, in words the agent can read: ' + refused.content[0].text);
      eq(opened.problems.join('\n'), '', 'no page errors');
      await opened.page.close();
      await until(() => /a page left/.test(err), 'the server to see the page go');
      mcp.stdin.end();
      await new Promise((r) => mcp.once('exit', r));
      eq(out.trim(), '', 'nothing but answers was ever written to stdout');
    } finally { mcp.kill(); }
  } finally { await server.close(); }
}, { app: true });

// ─── run ─────────────────────────────────────────────────────────────────────
const launch = {
  args: OWN_GPU ? ['--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  ...(process.env.CLARITY_E2E_CHROME ? { executablePath: process.env.CLARITY_E2E_CHROME } : {}),
};
browser = await chromium.launch(launch);
// what draws: said once, so that a log shows which GPU a run was on
const drawnBy = async (b, kind) => {
  const page = await b.newPage();
  try {
    await page.goto(demos.url + '/demos/OrbRun.html?probe', { waitUntil: 'commit' }).catch(() => {});
    return await page.evaluate(async (kind) => {
      if (kind === 'webgpu') { const a = navigator.gpu && await navigator.gpu.requestAdapter(); return a ? [a.info.vendor, a.info.architecture, a.info.description].filter(Boolean).join(' ') || 'an adapter with no name' : 'none'; }
      const gl = document.createElement('canvas').getContext('webgl2'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
      return gl ? (x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : 'none';
    }, kind);
  } catch (e) { return 'unknown (' + String(e.message).slice(0, 60) + ')'; } finally { await page.close().catch(() => {}); }
};

// ─── the same tests again, drawn with WebGPU ─────────────────────────────────
const THREE_D = ['Solid:', 'Room:', 'Depth sensing:', 'Field:', 'Shadows:', 'WebGPU check:', 'Compute:', 'Fluid:', 'Assets:', 'Islands:', 'OrbRun:', 'CoralLight:', 'Serpentine:', 'Lightkeeper:', 'Dustup:', 'Storm in a Tea Glass:', 'The Lagoon Wakes:', 'Zoa Garden:', 'Skill pack:', 'glTF:', 'Hands:', 'Replay:', 'Voxels:', 'Flat world:', 'Slanted maps:', 'Volumes:', 'Splats:', 'Surroundings:', 'Particles:', 'Text:', 'Accessible 3D:', 'Upscaling:', 'XR through WebGPU:', 'Morph:', 'Lamps:', 'Surfaces:', 'Lens passes:', 'Shapes and lines:', 'Culling:', 'Reversed depth:', 'Baked light:', 'Virtual geometry:', 'Bounce:', 'Controls:', 'Handle:', 'See-through:', 'Mirrors and film:', 'Glass:', 'Film and brushing:', 'Area light:', 'Many lamps:', 'Toy Chest:', 'The Sea Bath:', 'Ticket Hall:', 'Old formats:', 'KTX2:', 'Draco:', 'Block worlds:', 'Height-map land:', 'Sculpting:', 'Splats in the light:', 'Coral Passage:', 'Solo scenes:'];
async function withWebGPU(fn) {
  if (gpuWhy) throw new Skip(gpuWhy);
  if (!gpuBrowser) {
    gpuBrowser = await chromium.launch({ ...launch, args: GPU_ARGS });
    const page = await gpuBrowser.newPage();
    await page.goto(demos.url + '/demos/OrbRun.html?probe', { waitUntil: 'commit' }).catch(() => {});
    // not only an adapter: a picture drawn on a canvas and read back (a browser may have the one and not the other)
    const why = await page.evaluate(async () => {
      try {
        if (!navigator.gpu) return 'this browser has no WebGPU';
        const a = await navigator.gpu.requestAdapter();
        if (!a) return 'WebGPU gives no adapter here';
        const d = await a.requestDevice(), c = document.createElement('canvas'), x = c.getContext('webgpu');
        c.width = c.height = 4;
        x.configure({ device: d, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'opaque' });
        const e = d.createCommandEncoder();
        e.beginRenderPass({ colorAttachments: [{ view: x.getCurrentTexture().createView(), loadOp: 'clear', clearValue: [1, 0, 0, 1], storeOp: 'store' }] }).end();
        d.queue.submit([e.finish()]);
        const s = document.createElement('canvas'); s.width = s.height = 4;
        const two = s.getContext('2d'); two.drawImage(c, 0, 0);
        return two.getImageData(1, 1, 1, 1).data[0] > 200 ? null : 'a WebGPU canvas cannot be drawn on here';
      } catch (err) { return 'WebGPU did not start: ' + String(err && err.message || err).slice(0, 120); }
    }).catch((err) => 'WebGPU did not start: ' + String(err.message).slice(0, 120));
    await page.close();
    if (why) { gpuWhy = why; throw new Skip(why); }
    console.log(`  \x1b[90mWebGPU is drawn by: ${await drawnBy(gpuBrowser, 'webgpu')}\x1b[0m`);
  }
  gpu = true;
  try { await fn(); } finally { gpu = false; for (const c of gpuBrowser.contexts()) await c.close().catch(() => {}); }
}
for (const t of [...tests]) if (THREE_D.some((n) => t.name.startsWith(n))) tests.push({ name: t.name.split(':')[0] + ' [WebGPU]: ' + t.name.slice(t.name.indexOf(':') + 2), fn: () => withWebGPU(t.fn), app: t.app });
demos = await staticServer(DEMOS);
work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-e2e-')));   // its real path: a temporary folder is behind a link on a Mac, and a build asks where it really is

let passed = 0, failed = 0, skipped = 0;
console.log('\n\x1b[1m\x1b[36mE2E (Chromium)\x1b[0m');
console.log(`  \x1b[90mWebGL2 is drawn by: ${await drawnBy(browser, 'webgl2')}\x1b[0m`);
for (const t of tests) {
  if (filter && !t.name.includes(filter)) continue;
  if ((t.app && skipApps) || (process.env.CLARITY_E2E_SKIP_WEBGPU && t.name.includes('[WebGPU]'))) { skipped++; console.log(`  \x1b[90m- ${t.name} (skipped)\x1b[0m`); continue; }
  if (skipSlow && SLOW_HERE.some((n) => t.name.startsWith(n))) { skipped++; console.log(`  \x1b[90m- ${t.name} (skipped: it needs a GPU and real time; run it on a machine with one)\x1b[0m`); continue; }
  const t0 = Date.now();
  try {
    await t.fn();
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m ${t.name} \x1b[90m(${((Date.now() - t0) / 1000).toFixed(1)}s)\x1b[0m`);
  } catch (e) {
    if (e instanceof Skip) { skipped++; console.log(`  \x1b[90m- ${t.name} (skipped: ${e.message})\x1b[0m`); }
    else {
      failed++;
      console.log(`  \x1b[31m✗\x1b[0m ${t.name}\n    \x1b[31m${String(e.message).split('\n').slice(0, 12).join('\n    ')}\x1b[0m`);
      // on GitHub Actions the failure is also an annotation, told at once: the run's page (and the public API) names it
      // without the log, even if the job is stopped later; at most 20
      if (process.env.GITHUB_ACTIONS === 'true' && failed <= 20) {
        const esc = (v) => v.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
        console.log(`::error title=Browser test failed::${esc(`${t.name} — ${String(e.message).split('\n').slice(0, 6).join(' / ')}`)}`);
      }
    }
  }
  // a failed test leaves its page open; a 3D demo left rendering would starve the next test
  for (const c of browser.contexts()) await c.close().catch(() => {});
}
await browser.close();
await gpuBrowser?.close();
if (SHADERS) {
  const list = [...programs.keys()].sort().map((k) => programs.get(k));
  fs.mkdirSync(path.dirname(path.resolve(SHADERS)), { recursive: true });
  fs.writeFileSync(SHADERS, JSON.stringify(list));
  console.log(`  \x1b[90m${list.length} shader programs written to ${SHADERS}\x1b[0m`);
}
await demos.close();
fs.rmSync(work, { recursive: true, force: true });
console.log(`\n\x1b[1mE2E:\x1b[0m ${passed} passed, ${failed} failed${skipped ? `, ${skipped} skipped` : ''}`);
process.exit(failed ? 1 : 0);
