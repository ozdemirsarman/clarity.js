#!/usr/bin/env node
/**
 * The 3D tab of the devtools, used for real: the lab (tests/gpu-check/app/devtools.html) is served
 * by Vite's dev server, opened in a real browser with the devtools on their 3D tab, and every
 * promise the tab makes is held to here, with WebGL2 and with WebGPU:
 *
 *   it lists what the scene really draws with, and calls each thing something;
 *   a switch is the tool's: the page's own values are not written over;
 *   one held moment is drawn with a part and without it, and the game does not move;
 *   bloom switched off is work not done; refraction switched off leaves the glass to be seen;
 *   a cost is the same pictures timed with a part and without it, each clock by its name;
 *   whatever ends (a cancel, the panel closing, the scene going), the page has its clock, its
 *   dial and its picture back; and a page that never opens the tab pays nothing for it.
 *
 *   node scripts/check-devtools-3d.mjs                       on the CPU (software drawing): any machine
 *   CLARITY_E2E_GPU=1 CLARITY_E2E_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/check-devtools-3d.mjs
 *                                                            on this machine's own GPU, with the tab's own 30 + 180 pictures
 *   node scripts/check-devtools-3d.mjs --keep /tmp/devtools-3d   keep the pictures (with and without, and the panel)
 *   node scripts/check-devtools-3d.mjs refraction            only the checks whose name has "refraction" in it
 *
 * The browser is the one `clarity gpu-check` would find (CLARITY_CHROME, CLARITY_E2E_CHROME, an
 * installed Chrome, Playwright's Chromium). Vite comes from website/ (npm install there).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findBrowser, launch } from '../src/cdp.js';
import { serveLab, buildLab, canServe } from '../tests/gpu-check/serve.mjs';

const args = process.argv.slice(2), keep = args.includes('--keep') ? args[args.indexOf('--keep') + 1] : null;
const only = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--keep') ?? '';
const OWN_GPU = !!process.env.CLARITY_E2E_GPU;

if (!canServe()) { console.log('check-devtools-3d: Vite is not installed in website/ (npm install there): not tried'); process.exit(0); }
const where = findBrowser();
if (!where) { console.log('check-devtools-3d: no Chrome, Chromium or Edge here (CLARITY_CHROME names none): not tried'); process.exit(0); }

const out = keep ? path.resolve(keep) : fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-devtools-3d-'));
fs.mkdirSync(out, { recursive: true });
const lab = await serveLab();
const browser = await launch({ software: !OWN_GPU });
// what a cost is timed over: the tab's own numbers on a real GPU; a few pictures where every one is drawn by the CPU
const COST = OWN_GPU ? {} : { warmup: 3, frames: 12 };
const SIZE = OWN_GPU ? { width: 1100, height: 700 } : { width: 420, height: 300 };

let failed = 0, ran = 0;
const assert = (c, m) => { if (!c) throw new Error(m ?? 'assertion failed'); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m ? m + ': ' : ''}expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const say = (text) => console.log(`      \x1b[90m${text}\x1b[0m`);
async function test(name, fn) {
  if (only && !name.includes(only)) return;
  ran++;
  const t = Date.now();
  try { await fn(); console.log(`  \x1b[32m✓\x1b[0m ${name} \x1b[90m(${((Date.now() - t) / 1000).toFixed(1)} s)\x1b[0m`); }
  catch (e) { failed++; console.log(`  \x1b[31m✗\x1b[0m ${name}\n    \x1b[31m${String(e.message).split('\n').slice(0, 6).join('\n    ')}\x1b[0m`); }
}

// ── what the checks do in the page ───────────────────────────────────────────────────────────
// (put there before the page's own scripts; `t` in the page)
const KIT = `globalThis.t = (() => {
  const W = 240, H = 150, shots = new Map();
  const lab = () => globalThis.__lab, api = () => lab().api, dev = () => globalThis.__devtools;
  const root = () => document.querySelector('[data-clarity-devtools]').shadowRoot;
  const frames = async (n = 2) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
  const until = async (fn, ms = 20000, what = 'it') => { for (const end = performance.now() + ms; performance.now() < end; await new Promise((r) => setTimeout(r, 30))) { const v = fn(); if (v) return v; } throw new Error(what + ' did not happen in ' + ms / 1000 + ' s'); };
  const find = (name) => { let hit = null; (function walk(n) { if (n.name === name) hit = n; for (const c of n.children || []) walk(c); })(api().scene); return hit; };
  const meshes = () => { const all = []; (function walk(n) { if (n.geometry && n.material) all.push(n); for (const c of n.children || []) walk(c); })(api().scene); return all; };
  return {
    lab, api, dev, root, frames, until, find, meshes,
    tools: (i = 1) => dev()._devSceneTools(i),
    scene: (i = 1) => dev()._devScenes()[i - 1],
    part: (label, i = 1) => { const p = dev()._devScenes()[i - 1].parts.find((x) => x.label === label); if (!p) throw new Error('no part is called ' + label + ' here: ' + dev()._devScenes()[i - 1].parts.map((x) => x.label).join(', ')); return p; },
    // the page as the lab knows it: where the glass is, what time it is, what the lights are set to
    state: () => ({ ...lab().state(), paused: lab().clock.paused }),
    async ready() { await until(() => dev() && lab() && api() && api().renders > 0, 60000, 'the lab drawing its first picture'); return api().backend; },
    async tab(name = '3d') { root().querySelector('button[data-tab="' + name + '"]').click(); if (name === '3d') await until(() => { const s = dev()._devScenes()[0]; return s && s.tools !== 'coming' && s.tools !== 'unasked'; }, 20000, 'the tab asking the scene what it draws with'); await frames(2); },
    // the picture now, small, kept under a name. Drawn twice: a pass that takes meshes over does it on its first picture.
    shot(name) { const a = api(); a.render(); a.render(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(a.canvas, 0, 0, W, H); shots.set(name, g.getImageData(0, 0, W, H).data); return name; },
    // how two kept pictures differ: the share of pixels with a channel more than 8 apart, the largest difference, and the box they are in
    diff(a, b) {
      const p = shots.get(a), q = shots.get(b); let n = 0, most = 0, x0 = W, y0 = H, x1 = -1, y1 = -1, seen = 0;
      for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); seen |= p[i + 3] | q[i + 3]; if (d > most) most = d; if (d > 8) { n++; const x = (i / 4) % W, y = Math.floor(i / 4 / W); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      return { ratio: n / (W * H), most, box: n ? [x0, y0, x1, y1] : null, blank: !seen };
    },
    // how many draw calls one picture takes now
    calls() { const a = api(), s = a.renderer.stats; a.render(); const c0 = s.calls; a.render(); return s.calls - c0; },
    switched: () => ({ passes: (api().effects.passes || []).filter((p) => p.off).length, glow: !!(api().effects.glow && api().effects.glow.off), held: !!api().effects.held }),
  };
})();`;

/** A page of the lab with the devtools, on one backend, its 3D tab open. → { page, backend, said, close() } */
async function open(query = '', { gpu = false, tab = true } = {}) {
  const context = await browser.context(), page = await context.page({ ...SIZE, dpr: 1 });
  const said = [];
  page.on('console', (m) => { if (m.type === 'error' && !/favicon|404/.test(m.text)) said.push(m.text.slice(0, 300)); });
  page.on('error', (m) => said.push('uncaught: ' + m.text.split('\n')[0]));
  await page.init(KIT);
  const q = [query.replace(/^\?/, ''), gpu ? 'gpu' : ''].filter(Boolean).join('&');
  await page.goto(lab.url + 'devtools.html' + (q ? '?' + q : ''));
  const backend = await page.evaluate('t.ready()');
  if (tab) await page.evaluate('t.tab()');
  return { page, backend, said, close: async () => { await page.close(); await context.close(); } };
}
const quiet = (said) => eq(said.join(' | '), '', 'the console');
const savePair = (name, c) => { for (const k of ['with', 'without']) fs.writeFileSync(path.join(out, `${name}-${k}.png`), Buffer.from(c[k].split(',')[1], 'base64')); };

const first = await open('', { gpu: true, tab: false });
const HAS_GPU = first.backend === 'webgpu';
await first.close();
const BACKENDS = HAS_GPU ? [['WebGL2', false], ['WebGPU', true]] : [['WebGL2', false]];

console.log(`\nthe devtools' 3D tab against the lab at ${lab.url}devtools.html\n  ${where}\n  ${OWN_GPU ? "this machine's own GPU" : 'the CPU (software drawing)'}${HAS_GPU ? '' : '; WebGPU is not available here: WebGL2 only'}; pictures in ${out}\n`);

try {
  // ── what is listed ──
  await test('the tab lists what the scene really draws with: bloom, ambient occlusion, refraction, depth of field, and every light by its name', async () => {
    const { page, said, close } = await open();
    try {
      const parts = await page.evaluate(() => t.scene().parts.map((p) => [p.group, p.kind, p.label, p.detail, p.on, p.can]));
      eq(parts.map((p) => p[2]).join(), 'bloom,ambient occlusion,refraction,depth of field,sky,lamp,oven,window');
      eq(parts.map((p) => p[1]).join(), 'bloom,ambientOcclusion,refraction,depthOfField,sky,point,area,area', 'two area lights are two rows');
      assert(parts.every((p) => p[4] && p[5]), 'all are on, and all can be switched');
      assert(/strength 0\.7/.test(parts[0][3]) && /area light · intensity 9/.test(parts[6][3]) && /area light · intensity 7/.test(parts[7][3]), JSON.stringify(parts));
      // and as a person sees it: a row with a checkbox, Compare and Cost for each
      const rows = await page.evaluate(() => [...t.root().querySelectorAll('.part')].map((li) => [li.querySelector('.part-name span').textContent, li.querySelector('input').checked, [...li.querySelectorAll('button')].map((b) => b.textContent).join('/')]));
      eq(rows.length, 8);
      assert(rows.every((r) => r[1] === true && r[2] === 'Compare/Cost'), JSON.stringify(rows));
      // what was there before is still there: why the last picture was drawn
      const why = await page.evaluate(() => ({ last: t.scene().last && t.scene().last.why, shown: [...t.root().querySelectorAll('.scene-why')].length }));
      assert(why.last && why.last.length > 0 && why.shown > 0, 'the tab still says why the last picture was drawn: ' + JSON.stringify(why));
      quiet(said);
    } finally { await close(); }
  });

  await test('things without a name are called something that stays: "area light 1", "area light 2"; passes of one kind are told apart; a pass made by hand, and a lens of the page\'s own, say why they have no switch', async () => {
    let s = await open('?case=unnamed');
    try {
      const a = await s.page.evaluate(() => t.scene().parts.filter((p) => p.group === 'light').map((p) => [p.id, p.label]));
      eq(a.map((p) => p[1]).join(), 'sky light,point light,area light 1,area light 2');
      await s.page.evaluate(() => { t.tools().set(t.part('area light 1').id, false); });
      const b = await s.page.evaluate(() => t.scene().parts.filter((p) => p.group === 'light').map((p) => [p.id, p.label, p.on]));
      eq(JSON.stringify(b.map((p) => p.slice(0, 2))), JSON.stringify(a), 'the labels and ids are the same after a switch');
      eq(b.map((p) => p[2]).join(), 'true,true,false,true', 'and only the one switched is off');
    } finally { await s.close(); }
    s = await open('?case=passes');
    try {
      const p = await s.page.evaluate(() => t.scene().parts.filter((x) => x.group === 'effect').map((x) => [x.label, x.detail, x.can, x.why]));
      eq(p.map((x) => x[0]).join(), "bloom,warm tint,the page's own pass 2,the page's own pass 3,a pass made by hand,refraction");
      eq(p.map((x) => x[2]).join(), 'true,true,true,true,false,true');
      assert(/does not say what it is/.test(p[4][3]) && /lensPass\(\)/.test(p[4][3]), 'the pass made by hand says why it cannot be switched: ' + p[4][3]);
      // the two of one kind are two switches
      const d = await s.page.evaluate(() => { t.tools().hold(); t.shot('all'); t.tools().set(t.part("the page's own pass 2").id, false); t.shot('one'); t.tools().set(t.part("the page's own pass 3").id, false); t.shot('both'); const off = t.switched().passes; t.tools().clear(); t.shot('back'); return { one: t.diff('all', 'one'), both: t.diff('one', 'both'), back: t.diff('all', 'back'), off, shown: [...t.root().querySelectorAll('.part-why')].map((x) => x.textContent) }; });
      assert(d.one.ratio > 0.05 && d.both.ratio > 0.05 && d.back.ratio === 0 && d.off === 2, JSON.stringify(d));
      assert(d.shown.some((w) => /made by hand/.test(w)), 'the reason is on the page: ' + JSON.stringify(d.shown));
      quiet(s.said);
    } finally { await s.close(); }
    s = await open('?case=own-lens');
    try {
      const p = await s.page.evaluate(() => t.scene().parts.filter((x) => x.group === 'effect').map((x) => [x.label, x.can, x.why]));
      eq(p.length, 1);
      assert(p[0][0] === "a lens of the page's own" && p[0][1] === false && /does not say what it is made of/.test(p[0][2]), JSON.stringify(p));
      const lights = await s.page.evaluate(() => { t.tools().hold(); t.shot('a'); const r = t.tools().set(t.part('oven').id, false); t.shot('b'); t.tools().clear(); t.shot('c'); return { r, off: t.diff('a', 'b').ratio, back: t.diff('a', 'c').ratio, renders: t.api().renders }; });
      assert(lights.r === true && lights.off > 0.05 && lights.back === 0, 'its lights still have their switches, and the scene draws as before: ' + JSON.stringify(lights));
      quiet(s.said);
    } finally { await s.close(); }
  });

  for (const [NAME, gpu] of BACKENDS) {
    const on = `${NAME}: `;

    // ── a held moment ──
    await test(on + 'one held moment with refraction and without: the picture changes where the glass is and nowhere else, the glass stays where it is, and neither the game nor the particles move', async () => {
      const { page, backend, said, close } = await open('?sparks', { gpu });
      try {
        eq(backend, NAME.toLowerCase());
        await page.evaluate('t.frames(20)');                 // some sparks in the air
        const r = await page.evaluate(() => {
          const before = t.state();
          t.tools().hold();
          t.shot('a'); t.shot('a2');
          const c = t.tools().compare(t.part('refraction').id);
          t.shot('after');
          // where the glass is: the picture with the mesh hidden against the picture with it
          const glass = t.find('glass'); glass.visible = false; t.shot('hidden'); glass.visible = true; t.shot('shown');
          t.tools().set(t.part('refraction').id, false); t.shot('without'); t.tools().set(t.part('refraction').id, true); t.shot('with');
          return { before, held: t.state(), still: t.diff('a', 'a2'), after: t.diff('a', 'after'), compare: { ratio: c.ratio, most: c.most, blank: c.blank, with: c.with, without: c.without, label: c.label }, changed: t.diff('with', 'without'), glass: t.diff('shown', 'hidden'), back: t.diff('a', 'with'), part: t.part('refraction').on, sceneHeld: t.scene().held };
        });
        savePair(`${NAME.toLowerCase()}-refraction`, r.compare);
        fs.writeFileSync(path.join(out, `${NAME.toLowerCase()}-refraction-panel.png`), await (async () => { await page.evaluate(() => { const c = t.root().querySelector('.content'); c.scrollTop = c.scrollHeight; }); await page.evaluate('t.frames(2)'); return page.screenshot(); })());
        assert(!r.compare.blank, 'the browser handed back the pictures');
        eq(r.still.ratio, 0, 'the held moment drawn twice is the same picture (the sparks stand still)');
        assert(r.compare.ratio > 0.005 && r.compare.most > 40, 'with and without are seen to differ: ' + JSON.stringify(r.compare.ratio) + ', most ' + r.compare.most);
        assert(r.compare.with !== r.compare.without && r.compare.with.startsWith('data:image/png'), 'two pictures');
        eq(r.after.ratio, 0, 'after the comparison the scene shows the same moment as before it');
        eq(r.part, true, 'and refraction is on, as it was found');
        assert(r.sceneHeld && r.sceneHeld.ours === true && r.held.paused, 'the moment is held: ' + JSON.stringify(r.sceneHeld));
        eq(JSON.stringify([r.held.x, r.held.t]), JSON.stringify([r.before.x, r.held.t]), 'the glass has not moved');
        // the change is inside where the glass is (a pixel or two of soft edge allowed), and the glass is in the same place
        const [gx0, gy0, gx1, gy1] = r.glass.box, [cx0, cy0, cx1, cy1] = r.changed.box;
        assert(cx0 >= gx0 - 10 && cy0 >= gy0 - 10 && cx1 <= gx1 + 10 && cy1 <= gy1 + 10, `refraction changes the picture only where the glass is: the change is in ${r.changed.box}, the glass in ${r.glass.box}`);
        assert(Math.abs((cx0 + cx1) / 2 - (gx0 + gx1) / 2) < 6 && Math.abs((cy0 + cy1) / 2 - (gy0 + gy1) / 2) < 8, 'and the glass is where it was');
        eq(r.back.ratio, 0, 'on again, it is the picture it was');
        // time really stands still: a while later the page is at the same moment
        await page.evaluate('t.frames(12)');
        const later = await page.evaluate(() => ({ s: t.state(), d: (t.shot('later'), t.diff('a', 'later')) }));
        eq(later.s.t, r.held.t, 'the game has not moved on');
        eq(later.d.ratio, 0, 'and neither have the sparks');
        quiet(said);
      } finally { await close(); }
    });

    // ── the two regressions of the renderer ──
    await test(on + 'bloom switched off: its passes are not drawn at all (fewer draw calls a picture); a strength of 0 gives the same picture and still does the work, and the row says so', async () => {
      const { page, said, close } = await open('', { gpu });
      try {
        const r = await page.evaluate(() => {
          t.tools().hold();
          const id = t.part('bloom').id, lens = t.api().effects;
          const on = t.calls(); t.shot('on');
          t.tools().set(id, false); const off = t.calls(); t.shot('off'); const mark = t.switched();
          t.tools().set(id, true); const back = t.calls(); t.shot('back');
          const was = lens.uniforms.bloom.value; lens.uniforms.bloom.value = 0;
          const zero = t.calls(); t.shot('zero'); const idle = t.part('bloom').idle;
          lens.uniforms.bloom.value = was;
          return { on, off, back, zero, idle, mark, picture: t.diff('on', 'off'), same: t.diff('on', 'back'), zeroVsOff: t.diff('zero', 'off') };
        });
        say(`a picture: ${r.on} draw calls with bloom, ${r.off} with it switched off, ${r.zero} with its strength at 0`);
        assert(r.off <= r.on - 4, `switched off, the glow's passes are skipped: ${r.on} draw calls with it, ${r.off} without`);
        eq(r.back, r.on, 'on again, they are drawn again');
        eq(r.zero, r.on, 'a strength of 0 still draws every one of them');
        assert(r.mark.glow === true, 'the switch is a mark on the lens');
        assert(r.picture.ratio > 0.05 && r.same.ratio === 0, JSON.stringify([r.picture, r.same]));
        assert(r.zeroVsOff.ratio < 0.002, 'strength 0 and switched off look the same: ' + JSON.stringify(r.zeroVsOff));
        assert(/still worked out/.test(r.idle), 'the row says a strength of 0 is not the same as off: ' + r.idle);
        quiet(said);
      } finally { await close(); }
    });

    await test(on + 'refraction switched off: the glass is drawn as the material it is, on the scene\'s own layer; on again refraction is back; after six rounds every mesh is on the layer it was', async () => {
      const { page, said, close } = await open('', { gpu });
      try {
        const r = await page.evaluate(() => {
          t.tools().hold();
          const id = t.part('refraction').id, glass = t.find('glass'), layers = () => t.meshes().map((m) => m.layers).join();
          t.shot('with'); const taken = glass.layers, start = layers();
          glass.visible = false; t.shot('none'); glass.visible = true; t.shot('again');
          const rounds = [];
          for (let i = 0; i < 6; i++) {
            t.tools().set(id, false); t.shot('off'); const off = glass.layers;
            t.tools().set(id, true); t.shot('on');
            rounds.push({ off, on: glass.layers, seen: t.diff('off', 'none').ratio, differs: t.diff('off', 'with').ratio, back: t.diff('on', 'with').ratio, layers: layers() === start });
          }
          return { taken, rounds, again: t.diff('with', 'again').ratio, others: t.meshes().filter((m) => m !== glass).map((m) => m.layers) };
        });
        assert((r.taken & 1) === 0 && r.taken !== 0, 'with refraction, the glass is on the pass\'s layer and off the scene\'s: ' + r.taken);
        eq(r.again, 0);
        for (const [i, x] of r.rounds.entries()) {
          eq(x.off, 1, `round ${i + 1}: off, the glass is on the scene's own layer`);
          assert(x.seen > 0.01, `round ${i + 1}: off, the glass is seen (it is not the picture without the glass): ${x.seen}`);
          assert(x.differs > 0.005, `round ${i + 1}: and it is not the refracted picture: ${x.differs}`);
          eq(x.on, r.taken, `round ${i + 1}: on again, the pass has taken the glass back`);
          eq(x.back, 0, `round ${i + 1}: and the picture is the one with refraction`);
          assert(x.layers, `round ${i + 1}: every mesh is on the layer it was`);
        }
        assert(r.others.every((l) => l === 1), 'no other mesh was moved: ' + r.others);
        quiet(said);
      } finally { await close(); }
    });

    // ── a light ──
    await test(on + 'one area light switched off leaves every other light as it is; what the page sets while it is off is what shines when it is let go (2 → 4 gives 4)', async () => {
      const { page, said, close } = await open('', { gpu });
      try {
        const r = await page.evaluate(async () => {
          t.tools().hold();
          const oven = t.part('oven').id, set = async (o) => { t.lab().set(o); await t.frames(2); };
          t.shot('all');
          t.tools().set(oven, false); t.shot('ovenOff');
          const rows = t.scene().parts.filter((p) => p.group === 'light').map((p) => [p.label, p.on, p.detail]);
          t.tools().set(oven, true);
          await set({ warm: 0 }); t.shot('ovenZero'); await set({ warm: 9 }); t.shot('allAgain');
          // the page turns it up while the tool has it off
          await set({ warm: 2 }); t.shot('two');
          t.tools().set(oven, false); await set({ warm: 4 });
          const while_ = t.part('oven'); t.shot('offAtFour');
          t.tools().set(oven, true); t.shot('letGo');
          const page4 = t.lab().state().warm;
          await set({ warm: 2 }); t.shot('twoAgain'); await set({ warm: 4 }); t.shot('four');
          // the same with a lamp
          const lamp = t.part('lamp').id;
          await set({ lamp: 2 }); t.tools().set(lamp, false); await set({ lamp: 4 }); t.tools().set(lamp, true); t.shot('lampLetGo');
          const lamp4 = t.lab().state().lamp; t.shot('lampFour'); await set({ lamp: 2 }); t.shot('lampTwo');
          return { rows, off: t.diff('all', 'ovenOff'), asZero: t.diff('ovenOff', 'ovenZero'), again: t.diff('all', 'allAgain'), detail: while_.detail, on: while_.on, page4, dark: t.diff('offAtFour', 'letGo'), four: t.diff('letGo', 'four'), two: t.diff('letGo', 'two'), lamp4, lampFour: t.diff('lampLetGo', 'lampFour'), lampTwo: t.diff('lampLetGo', 'lampTwo') };
        });
        eq(r.rows.map((x) => `${x[0]}:${x[1]}`).join(), 'sky:true,lamp:true,oven:false,window:true', 'only the oven is off');
        assert(r.off.ratio > 0.05, 'the picture changes: ' + JSON.stringify(r.off));
        assert(r.asZero.ratio < 0.002, 'and it is the picture of a page whose oven gives no light: nothing else was touched: ' + JSON.stringify(r.asZero));
        eq(r.again.ratio, 0);
        assert(r.on === false && /intensity 4/.test(r.detail), 'off here, the row shows the page\'s 4: ' + r.detail);
        eq(r.page4, 4, 'the page\'s own value was not written over');
        assert(r.dark.ratio > 0.02, 'let go, it shines again');
        eq(r.four.ratio, 0, 'with the 4 the page set meanwhile');
        assert(r.two.ratio > 0.01, 'not with the 2 it had when it was switched off');
        eq(r.lamp4, 4);
        eq(r.lampFour.ratio, 0, 'a lamp too: let go, it shines with the page\'s 4');
        assert(r.lampTwo.ratio > 0.005, 'and not with 2');
        quiet(said);
      } finally { await close(); }
    });

    // ── what a part costs ──
    await test(on + 'the cost of bloom: the same pictures with it and without it, the warm-up left out, each clock by its name with median, p95 and how many; nothing is claimed inside the noise', async () => {
      const { page, backend, said, close } = await open('?case=dial&sparks', { gpu });
      try {
        const before = await page.evaluate(() => ({ s: t.state(), auto: t.api().quality.auto, level: t.api().quality.level.peek(), size: [t.api().canvas.width, t.api().canvas.height], pe: t.api().canvas.style.pointerEvents }));
        const r = await page.evaluate(async (o) => {
          const during = [];
          const result = await t.dev()._devMeasure(1, t.part('bloom').id, { ...o, onProgress: null });
          return { result, told: t.dev()._describeMeasurement(result), text: t.dev()._formatMeasurement(result), rows: [...t.root().querySelectorAll('.cost tr')].map((tr) => [...tr.children].map((c) => c.textContent)), notes: [...t.root().querySelectorAll('.part-note')].map((n) => n.textContent), during };
        }, COST);
        const m = r.result, n = COST.frames ?? 180;
        const after = await page.evaluate(() => ({ s: t.state(), auto: t.api().quality.auto, level: t.api().quality.level.peek(), size: [t.api().canvas.width, t.api().canvas.height], pe: t.api().canvas.style.pointerEvents, bloom: t.part('bloom').on, sw: t.switched() }));
        for (const line of r.text.split('\n')) say(line);
        fs.writeFileSync(path.join(out, `${NAME.toLowerCase()}-cost-bloom.json`), JSON.stringify({ result: m }, null, 2) + '\n');
        fs.writeFileSync(path.join(out, `${NAME.toLowerCase()}-cost-bloom.txt`), r.text + '\n');
        await page.evaluate(() => { const c = t.root().querySelector('.content'); c.scrollTop = c.scrollHeight; }); await page.evaluate('t.frames(2)');
        fs.writeFileSync(path.join(out, `${NAME.toLowerCase()}-cost-panel.png`), await page.screenshot());
        eq(m.backend, backend, 'the result names the backend');
        assert(m.device.length > 3, 'and the device: ' + m.device);
        eq(`${m.warmup}+${m.frames}`, `${COST.warmup ?? 30}+${n}`, 'pictures to warm up and to time');
        eq(m.on.cpu.n + ',' + m.off.cpu.n, `${n},${n}`, 'as many timed with it as without it');
        eq(m.on.interval.n + ',' + m.off.interval.n, `${n - 1},${n - 1}`, 'frame intervals lie between the timed pictures');
        eq(m.clock.cpu, 'performance.now()'); eq(m.clock.interval, 'requestAnimationFrame');
        if (m.clock.gpu) { assert(/timer_query|timestamp-query/.test(m.clock.gpu), m.clock.gpu); assert(m.on.gpu.n + m.on.lost <= n && m.on.gpu.n > 0 && m.off.gpu.n > 0, 'readings of the GPU\'s clock: ' + m.on.gpu.n + ' and ' + m.off.gpu.n); assert(m.difference.gpu && typeof m.difference.gpu.real === 'boolean' && m.difference.gpu.band > 0, JSON.stringify(m.difference.gpu)); }
        else { assert(m.clock.why.length > 10 && m.on.gpu === null && m.difference.gpu === null, 'no GPU clock: it is said, and no GPU time is shown: ' + m.clock.why); assert(/not the GPU's/.test(r.told.verdict), r.told.verdict); }
        for (const side of [m.on, m.off]) for (const k of ['cpu', 'interval']) assert(side[k].median <= side[k].p95 && side[k].median >= 0, k + ': ' + JSON.stringify(side[k]));
        eq(`${m.width}×${m.height}`, `${before.size[0]}×${before.size[1]}`, 'the size of the picture is the scene\'s');
        // what a person reads
        assert(r.told.where.includes(NAME) && r.told.where.includes(m.device) && /GPU time: /.test(r.told.where) && /CPU time: performance\.now\(\)/.test(r.told.where), r.told.where);
        const d = m.clock.gpu ? m.difference.gpu : m.difference.cpu;
        if (!d.real) assert(/No difference outside the noise/.test(r.told.verdict) && /nothing can be said/.test(r.told.verdict), 'inside the noise, no cost is claimed: ' + r.told.verdict);
        else assert(/costs about|less of/.test(r.told.verdict), r.told.verdict);
        eq(r.rows[0].join('|'), '|with it|without it|with − without');
        assert(r.rows.length >= 3 && r.rows.slice(1).every((row) => /ms \(p95 .*, \d+ pictures\)/.test(row[1]) && /ms \(p95 .*, \d+ pictures\)/.test(row[2])), 'median, p95 and how many, in the tab: ' + JSON.stringify(r.rows));
        // and everything is as it was found
        eq(JSON.stringify([after.auto, after.level, after.size, after.pe, after.bloom, after.s.paused]), JSON.stringify([before.auto, before.level, before.size, before.pe, true, before.s.paused]), 'dial, size, pointer, switch and clock');
        eq(JSON.stringify(after.sw), JSON.stringify({ passes: 0, glow: false, held: false }));
        quiet(said);
      } finally { await close(); }
    });

    await test(on + 'a cost over a moving sequence: the game is stepped once, every step is drawn with the part and without it, and no frame interval is claimed', async () => {
      const { page, said, close } = await open('?sparks', { gpu });
      try {
        const r = await page.evaluate(async () => {
          t.tools().hold();
          const t0 = t.state();
          const m = await t.dev()._devMeasure(1, t.part('refraction').id, { warmup: 2, frames: 10, moving: true });
          return { t0, t1: t.state(), m, told: t.dev()._describeMeasurement(m), on: t.part('refraction').on, held: t.scene().held };
        });
        const m = r.m;
        eq(m.moving, true);
        eq(m.on.cpu.n + ',' + m.off.cpu.n, '10,10', 'ten steps timed, each with and without');
        assert(m.clock.interval === null && m.on.interval === null && m.difference.interval === null, 'no frame interval: two pictures are drawn in one frame');
        assert(Math.abs((r.t1.t - r.t0.t) - 12 / 60) < 1e-6, `the game moved its twelve steps of 1/60 s, and no more: ${r.t1.t - r.t0.t}`);
        assert(r.t1.paused && r.held && r.on === true, 'held before, held after; the part is on');
        assert(/a moving sequence: 10 steps, each drawn with it and without it/.test(r.told.where), r.told.where);
        quiet(said);
      } finally { await close(); }
    });
  }

  // ── time ──
  await test('hold stops the page\'s one clock, and the tab says for how many scenes; let go, time runs again; a game the page had paused is not started', async () => {
    const { page, said, close } = await open('?case=two');
    try {
      const r = await page.evaluate(async () => {
        const out = {}, clock = t.lab().clock;
        out.scenes = t.dev()._devScenes().length;
        const a = clock.elapsed; await t.frames(8); out.runs = clock.elapsed > a;
        out.held = t.tools().hold(); await t.frames(2);
        out.shared = t.scene().shared; out.text = t.root().querySelector('.part-hold .part-text').textContent; out.button = t.root().querySelector('.part-hold button').textContent;
        const b = clock.elapsed; await t.frames(8); out.stands = clock.elapsed === b && clock.paused;
        out.released = t.tools().release(); const c = clock.elapsed; await t.frames(8); out.runsAgain = clock.elapsed > c && !clock.paused;
        // the page pauses its own game
        clock.pause(); out.held2 = t.tools().hold(); await t.frames(2);
        out.text2 = t.root().querySelector('.part-hold .part-text').textContent; out.button2 = t.root().querySelector('.part-hold button').textContent;
        t.tools().release(); await t.frames(4); out.stillPaused = clock.paused;
        // and with the panel closed over a hold of a paused page
        t.tools().hold(); t.root().querySelector('.close-btn').click(); await t.frames(4); out.closedPaused = clock.paused;
        clock.resume();
        return out;
      });
      eq(r.scenes, 2);
      assert(r.runs && r.held.ours === true && r.stands, JSON.stringify(r));
      eq(r.shared, 2, 'two scenes share the clock');
      assert(/all 2 scenes of this page and every frame\(\) callback share one clock/.test(r.text), 'the tab says what the hold reaches: ' + r.text);
      eq(r.button, 'Let time run');
      assert(r.released && r.runsAgain, 'let go, time runs again');
      eq(r.held2.ours, false, 'the page had paused it');
      assert(/paused already/.test(r.text2) && /stays paused/.test(r.text2) && r.button2 === 'Let go', r.text2);
      assert(r.stillPaused, 'let go, it is still paused');
      assert(r.closedPaused, 'the panel closed: still paused');
      quiet(said);
    } finally { await close(); }
  });

  // ── endings ──
  await test('a measurement cancelled, the panel closed in the middle of one, another scene measured meanwhile, the tab left: the clock runs, the dial steps by itself again, and nothing is left switched', async () => {
    const { page, said, close } = await open('?case=dial');
    try {
      const r = await page.evaluate(async () => {
        const out = {}, clock = t.lab().clock, q = t.api().quality, c = t.api().canvas;
        const now = () => JSON.stringify([clock.paused, q.auto, q.level.peek(), c.style.pointerEvents, t.switched()]);
        out.before = now();
        // cancelled
        let run = t.dev()._devMeasure(1, t.part('bloom').id, { warmup: 5, frames: 4000 });
        await t.until(() => t.scene().progress && t.scene().progress.done >= 3, 60000, 'the measurement getting going');
        out.during = [clock.paused, q.auto, c.style.pointerEvents, t.scene().measuring, [...t.root().querySelectorAll('.part-hold button')].some((b) => b.textContent === 'Cancel') ? 'Cancel' : 'no Cancel', [...t.root().querySelectorAll('.part input')].every((i) => i.disabled)];
        t.tools().cancel(); out.atOnce = now(); out.cancelled = await run; await t.frames(3); out.afterCancel = now(); out.measuring = t.scene().measuring;
        // a switch off, a hold, a measurement running, and the panel is closed
        t.tools().set(t.part('refraction').id, false); t.tools().hold();
        run = t.dev()._devMeasure(1, t.part('bloom').id, { warmup: 5, frames: 4000 });
        await t.until(() => t.scene().progress && t.scene().progress.done >= 3, 60000, 'the second measurement getting going');
        t.root().querySelector('.close-btn').click();
        out.closedResult = await run; await t.frames(3); out.afterClose = now();
        const e = clock.elapsed; await t.frames(8); out.runs = clock.elapsed > e;
        // open again, switch, hold, and go to another tab
        t.root().querySelector('.toggle-btn').click(); await t.tab('3d');
        t.tools().set(t.part('oven').id, false); t.tools().hold(); await t.frames(2);
        out.set = now();
        await t.tab('components'); await t.frames(3); out.afterTab = now();
        return out;
      });
      const clean = JSON.stringify([false, true, 'high', '', { passes: 0, glow: false, held: false }]);
      eq(r.before, clean);
      eq(JSON.stringify(r.during), JSON.stringify([true, false, 'none', true, 'Cancel', true]), 'while it runs: time stands still, the dial does not step, the pointer does not reach the scene, the switches wait');
      eq(r.cancelled, null, 'cancelled: no result');
      eq(r.atOnce, clean, 'and at once everything is as it was');
      eq(r.afterCancel, clean); eq(r.measuring, false);
      eq(r.closedResult, null, 'the panel closed: the measurement ends without a result');
      eq(r.afterClose, clean, 'and the switch, the hold and the measurement are let go');
      assert(r.runs, 'time runs');
      assert(r.set !== clean, 'a switch and a hold were set again');
      eq(r.afterTab, clean, 'leaving the 3D tab lets go of them');
      quiet(said);
    } finally { await close(); }
    const two = await open('?case=two');
    try {
      const r = await two.page.evaluate(async () => {
        const clock = t.lab().clock, sky = t.dev()._devScenes()[1].parts[0];
        const a = t.dev()._devMeasure(1, t.part('bloom').id, { warmup: 5, frames: 4000 });
        await t.until(() => t.scene(1).progress && t.scene(1).progress.done >= 3, 60000, 'the first scene\'s measurement getting going');
        const b = await t.dev()._devMeasure(2, sky.id, { warmup: 2, frames: 6 });
        const first = await a; await t.frames(3);
        const e = clock.elapsed; await t.frames(8);
        return { first, second: b && { part: b.part.label, n: b.on.cpu.n }, paused: clock.paused, runs: clock.elapsed > e, off: t.switched(), measuring: [t.scene(1).measuring, t.scene(2).measuring] };
      });
      eq(r.first, null, 'the first scene\'s measurement gives way to the second\'s: they would share one clock');
      eq(JSON.stringify(r.second), JSON.stringify({ part: 'sky light', n: 6 }));
      assert(!r.paused && r.runs && !r.measuring[0] && !r.measuring[1], 'afterwards time runs: ' + JSON.stringify(r));
      quiet(two.said);
    } finally { await two.close(); }
  });

  await test('the scene taken away while it is held, switched and being measured: nothing throws, time runs for the page again, and the tab has no scene left', async () => {
    const { page, said, close } = await open('');
    try {
      const r = await page.evaluate(async () => {
        const clock = t.lab().clock, api = t.api(), glass = t.find('glass');
        t.tools().hold(); t.tools().set(t.part('refraction').id, false); t.tools().set(t.part('oven').id, false);
        const run = t.dev()._devMeasure(1, t.part('bloom').id, { warmup: 5, frames: 4000 });
        await t.until(() => t.scene().progress && t.scene().progress.done >= 3, 60000, 'the measurement getting going');
        globalThis.__labGone();
        const result = await run; await t.frames(6);
        await t.until(() => /No <Scene>/.test(t.root().querySelector('.content').textContent), 5000, 'the tab noticing that the scene has gone').catch(() => {});
        return { result, paused: clock.paused, scenes: t.dev()._devScenes().length, layers: glass.layers, renderer: !!api.renderer, text: t.root().querySelector('.content').textContent.slice(0, 120) };
      });
      eq(r.result, null);
      eq(r.paused, false, 'the page\'s clock is not left paused');
      eq(r.layers, 1, 'the glass was given back to the scene\'s own layer');
      eq(r.scenes, 0, 'no scene is listed');
      assert(/No <Scene> on this page/.test(r.text), r.text);
      quiet(said);
    } finally { await close(); }
  });

  // ── a page that does not ask ──
  await test('nothing for a page that does not open the tab: the tools are not fetched before, a scene at rest stays at rest with the tab open, and no GPU clock runs until a cost is asked for', async () => {
    const { page, said, close } = await open('?case=still', { tab: false });
    try {
      const r = await page.evaluate(async () => {
        const fetched = () => performance.getEntriesByType('resource').some((x) => /inspect\.js/.test(x.name)), api = t.api(), gl = api.renderer.gl;
        const out = { before: fetched() };
        let queries = 0; const make = gl.createQuery.bind(gl); gl.createQuery = () => { queries++; return make(); };
        await t.frames(30); const r0 = api.renders; await t.frames(40); out.rest = api.renders === r0;
        await t.tab('3d'); out.after = fetched(); out.tools = t.scene().tools;
        const r1 = api.renders; await t.frames(90); out.restOpen = api.renders - r1;
        t.tools().hold(); await t.frames(20); out.heldDraws = api.renders - r1; t.tools().release(); await t.frames(20); out.releasedDraws = api.renders - r1;
        out.queries = queries;
        await t.dev()._devMeasure(1, t.part('bloom').id, { warmup: 1, frames: 3 }); out.queriesAfterCost = queries;
        const r2 = api.renders; await t.frames(60); out.afterCost = api.renders - r2;
        return out;
      });
      eq(r.before, false, 'the tools are not fetched while the tab has not been opened');
      assert(r.rest, 'the scene is at rest');
      assert(r.after && r.tools === 'ready', 'they are fetched when it is opened');
      eq(r.restOpen, 0, 'with the tab open the scene draws nothing');
      eq(r.heldDraws, 0, 'a hold draws nothing by itself');
      eq(r.releasedDraws, 0);
      eq(r.queries, 0, 'no GPU timer query before a cost is asked for');
      assert(r.afterCost <= 2, 'after a cost the scene is at rest again (one picture to show the page\'s own): ' + r.afterCost);
      quiet(said);
    } finally { await close(); }
  });

  await test('a build has none of it: the lab built for visitors is one script without the inspection, and a scene there answers that it has no tools', async () => {
    const built = await buildLab(path.join(out, 'built'));
    try {
      eq(built.files.length, 1, 'the build is one script, and this one is ' + built.files.map((f) => f.name).join(', '));
      assert(!/EXT_disjoint_timer_query_webgl2|made by hand and does not say/.test(built.files[0].text), 'the inspection came into a build of a page that does not ask for it');
      const context = await browser.context(), page = await context.page({ ...SIZE, dpr: 1 });
      try {
        await page.goto(built.url);
        const r = await page.evaluate(async () => { for (let i = 0; i < 400 && !(globalThis.__lab && globalThis.__lab.api && globalThis.__lab.api.renders > 0); i++) await new Promise((r) => setTimeout(r, 50)); const api = globalThis.__lab.api; return { has: typeof api.inspect, tools: await api.inspect(), renders: api.renders }; });
        eq(r.has, 'function'); eq(r.tools, null, 'in a build, the scene has no tools to give');
      } finally { await page.close(); await context.close(); }
    } finally { await built.close(); }
  });
} finally { await browser.close(); await lab.close(); }

if (!keep && !failed) fs.rmSync(out, { recursive: true, force: true });
console.log(`\n${failed ? `\x1b[31m${failed} of ${ran} failed\x1b[0m` : `\x1b[32mall ${ran} passed\x1b[0m`}${keep || failed ? ` (pictures are in ${out})` : ''}\n`);
process.exit(failed ? 1 : 0);
