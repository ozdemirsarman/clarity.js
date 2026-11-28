#!/usr/bin/env node
// capture.mjs — look at what you made. Opens a Clarity page in a headless browser, steps its
// clock by hand to the moments you name, and saves a picture of each, on a phone and on a desktop,
// plus one contact sheet of them all. Because the clock is stepped, the same command gives the
// same pictures every time: change one thing, run it again, compare.
//
//   node capture.mjs http://localhost:5173/ --at 0.5,3,8 --start "clarity.game().act('start')"
//
//   --at 0.5,3,8          the moments to photograph, in seconds of the page's own clock
//   --size 390x844,1280x720   the screens (default: an upright phone and a desktop)
//   --start "<js>"        run once when the page is ready (press start, pick a level)
//   --each "<js>"         run before every step of the clock (hold a key down: an agent's act(…))
//   --out shots           where the pictures go (default ./shots)
//   --name tag            a name for this run, so two runs can sit side by side
//   --fps 60              steps a second
//   --chrome /path        a Chrome to use (default: Playwright's own)
//
// The page has to put its clock where this can reach it:  window.clarity = { clock, … }
// (exposeBridge in the game skill does). Needs Playwright:  npm i -D playwright
// It draws with a software GPU, so it runs on a server or in CI; a frame takes longer than on a
// phone, which is why time is stepped and not waited for.

import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), opt = { at: '1', size: '390x844,1280x720', out: 'shots', name: 'shot', fps: '60', start: '', each: '', chrome: '' };
let url = '';
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i] ?? ''; else url = args[i]; }
if (!url) { console.error('usage: node capture.mjs <url> [--at 0.5,3,8] [--size 390x844,1280x720] [--start "<js>"] [--each "<js>"] [--out shots] [--name tag]'); process.exit(2); }

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.error('Playwright is not installed here. Run:  npm i -D playwright && npx playwright install chromium'); process.exit(2); }

const times = opt.at.split(',').map(Number).filter((t) => t >= 0).sort((a, b) => a - b);
const sizes = opt.size.split(',').map((s) => s.split('x').map(Number));
const out = resolve(opt.out), fps = Number(opt.fps) || 60, shots = [], problems = [];
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ ...(opt.chrome ? { executablePath: opt.chrome } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [width, height] of sizes) {
  const phone = width < height;
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone })).newPage();
  page.on('pageerror', (e) => problems.push(`${width}x${height} error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`${width}x${height} console: ${m.text().slice(0, 600)}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) problems.push(`${r.status()} ${r.url()}`); });
  // hold every frame until the clock is ours: nothing moves that we did not step
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window), held = [];
    window.__hold = true;
    window.requestAnimationFrame = (cb) => { if (window.__hold) { held.push(cb); return 0; } return raf(cb); };
    window.__release = () => { window.__hold = false; for (const cb of held.splice(0)) raf(cb); };
  });
  await page.goto(url, { waitUntil: 'load' });
  try { await page.waitForFunction(() => window.clarity && window.clarity.clock, null, { timeout: 30000 }); }
  catch { problems.push(`${width}x${height}: the page never set window.clarity.clock`); await page.close(); continue; }
  await page.evaluate((start) => { window.clarity.clock.pause(); window.__release(); if (start) new Function('clarity', start)(window.clarity); }, opt.start);
  let now = 0;
  for (const t of times) {
    const steps = Math.max(1, Math.round((t - now) * fps));
    await page.evaluate(([steps, fps, each]) => { const c = window.clarity, f = each ? new Function('clarity', each) : null; for (let i = 0; i < steps; i++) { if (f) f(c); c.clock.step(1 / fps); } }, [steps, fps, opt.each]);
    now = t;
    await page.waitForTimeout(250);
    const file = `${opt.name}-${width}x${height}-${String(t).replace('.', '_')}s.png`;
    await page.screenshot({ path: join(out, file), timeout: 120000 });
    shots.push({ file, label: `${width}×${height} at ${t}s`, width, height });
  }
  const stats = await page.evaluate(() => { const s = window.clarity.scene && window.clarity.scene(); return s && s.stats ? { calls: s.stats.calls, triangles: Math.round(s.stats.triangles), programs: s.stats.programs, frames: s.stats.frames } : null; });
  if (stats) console.log(`${width}x${height}: ${Math.round(stats.calls / Math.max(1, stats.frames))} draw calls and ${Math.round(stats.triangles / Math.max(1, stats.frames))} triangles a frame, ${stats.programs} shaders`);
  await page.close();
}

// one sheet with every picture on it: the thing to look at first
if (shots.length) {
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#bbb;font:12px system-ui;display:flex;flex-wrap:wrap;gap:8px;padding:8px}figure{margin:0}img{display:block;height:420px}figcaption{padding:3px 0}</style>` +
    shots.map((s) => `<figure><img src="${s.file}"><figcaption>${s.label}</figcaption></figure>`).join('');
  await writeFile(join(out, `${opt.name}-sheet.html`), html);
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await page.goto(pathToFileURL(join(out, `${opt.name}-sheet.html`)).href);
  await page.screenshot({ path: join(out, `${opt.name}-sheet.png`), fullPage: true });
  console.log(`${shots.length} pictures → ${join(out, opt.name + '-sheet.png')}`);
}
await browser.close();
console.log(problems.length ? 'PROBLEMS\n' + [...new Set(problems)].join('\n') : 'no page problems');
process.exit(problems.length ? 1 : 0);
