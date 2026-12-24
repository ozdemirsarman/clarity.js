// Clarity → Godot, the page around the scene: the words, panels and buttons of a running page, written down.
// For every element that is on screen it records the box, the colours, the type, and the words, as the browser
// laid them out. What cannot be said in numbers (an icon made of borders, a striped mark, a letter the page's
// font does not have) is photographed by the browser itself, with nothing else in the picture.
// A page from an export build (build-scenes.mjs --export) names every element by its place in the markup (data-part,
// src/part-names.js of Clarity): a part is then called by that name here, in the scene that is made of it and in the
// bindings the page's source gives it (page-of.mjs), and each run of words by its place among its element's words.
//   node tools/dump-ui.mjs <Page> <outDir> <rootSelector>
//   env: CLARITY_REPO, CHROME, VIEW=1280x800, SITE=<the export build's folder> (default: the site's public/),
//        SKIP=".a,.b" (parts that are not the interface: the scene, a poster),
//        LATER=".x" (a part that only shows now and then: wait for it),
//        STATES="name@how to go there@how to come back;…" (`click <selector>` or `key <key>`): the page in another
//        state (paused, sound on, cinema, Turkish): what changed in the markup to bring it about, which parts went or
//        came, which moved or changed size, and the pictures that look different then
//        PLAY=<play-trace.json>: a part that only shows now and then and does not come by itself within a while (the
//        clock of a race, its result) is brought about as the play brought it about: the trace's keys, clicks and
//        time are given to the page here until the part shows
//        CLASSES={"part":["class value",…]}: a class the markup works out (class={…}) and the values the play gave
//        it. The part is given each in turn, its clock held still, and how it looks then is written down beside it
//        (`classes`: its colours, or its picture where it is one). A class that brings one of the STATES about is left
//        to that state.
// A part there is several of (the rows of a <list>: all have one part name) is told apart by its place among them
// (`row`), in its name and in its picture's file.
import fs from 'node:fs'; import path from 'node:path';
const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
const { chromium } = await import(CLARITY + '/node_modules/playwright/index.mjs');
import { serve } from './serve.mjs';
const [page_ = 'AfterglowSkate', outDir = 'out/skate', rootSel = 'body'] = process.argv.slice(2);
const root = CLARITY + '/website/public';
const [W, H] = (process.env.VIEW || '1280x800').split('x').map(Number);
const SKIP = (process.env.SKIP || '').split(',').filter(Boolean);
// LATER="selector" waits for a part to show; "selector@click this to show it@click this to put it away" opens it first
const LATER = (process.env.LATER || '').split(';').filter(Boolean).map(l => { const [sel, open, close] = l.split('@'); return { sel, open, close }; });
const STATES = (process.env.STATES || '').split(';').filter(Boolean).map(s => { const [name, go, back] = s.split('@'); return { name, go, back }; });
const s = await serve([process.env.SITE, root].filter(Boolean));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--ignore-gpu-blocklist'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
page.on('pageerror', e => console.log('pageerror', e.message));
// the page's clock is ours: it runs as it always does, and holds still while a part is photographed (a mark the ride
// moves would be somewhere else by the time the picture is taken)
await page.clock.install();
const still = async (f) => { const t = await page.evaluate(() => Date.now()); await page.clock.pauseAt(t + 1); try { return await f(); } finally { await page.clock.resume(); } };
await page.goto(s.url + '/demos/' + page_ + '.html');
// live: the page's data-mode says so; or, for a page without one (LIVE="gone:<selector>"), the part that is there only
// while it loads has gone and the scene is drawn
await page.waitForFunction((live) => (live.startsWith('gone:') ? !document.querySelector(live.slice(5)) && !!document.querySelector('.clarity-scene')?.__glscene : document.querySelector('[data-mode]')?.dataset.mode === 'live'), process.env.LIVE || '', { timeout: 240000, polling: 300 });
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({ content: `.__shoot, .__shoot *{visibility:hidden!important;transition:none!important;animation:none!important}
html.__shoot, html.__shoot body{background:transparent!important}
.__shoot .__it{visibility:visible!important}.__shoot .__it.__notext{-webkit-text-fill-color:transparent!important;text-shadow:none!important}
[data-clarity-it], [data-clarity-it]::before, [data-clarity-it]::after{transition:none!important;animation:none!important}` });

const walk = (rootSel, skip, flag) => page.evaluate(([rootSel, skip, flag]) => {
  // which font file a family and weight come from, and which letters it has
  const faces = [];
  for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) if (r instanceof CSSFontFaceRule) { const g = (k) => r.style.getPropertyValue(k).trim().replace(/^['"]|['"]$/g, '');
      const src = /url\(["']?([^"')]+)/.exec(g('src'))?.[1]; if (!src) continue;
      const ranges = (g('unicode-range') || 'U+0-10FFFF').split(',').map(x => { const m = /U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(x.trim()); if (!m) return [0, 0x10ffff]; const lo = parseInt(m[1].replace(/\?/g, '0'), 16), hi = m[2] ? parseInt(m[2], 16) : parseInt(m[1].replace(/\?/g, 'F'), 16); return [lo, hi]; });
      faces.push({ family: g('font-family'), weight: g('font-weight') || '400', style: g('font-style') || 'normal', src: new URL(src, sheet.href || location.href).pathname, ranges }); } }
  const has = (f, ch) => f.ranges.some(([lo, hi]) => ch >= lo && ch <= hi);
  const face = (cs, text) => {
    const family = cs.fontFamily.split(',')[0].trim().replace(/^['"]|['"]$/g, ''), weight = Number(cs.fontWeight) || 400, italic = cs.fontStyle !== 'normal';
    const mine = faces.filter(f => f.family === family && has(f, 65));
    if (!mine.length) return null;
    const dist = (f) => { const [a, b = a] = f.weight.split(' ').map(Number); return (weight >= a && weight <= b ? 0 : Math.min(Math.abs(weight - a), Math.abs(weight - b))) + (italic === (f.style !== 'normal') ? 0 : 1); };
    mine.sort((a, b) => dist(a) - dist(b));
    const f = mine[0], all = faces.filter(x => x.family === family);
    const missing = [...text].some(c => c.trim() && !all.some(x => has(x, c.codePointAt(0))));
    return { file: f.src, family, weight, slanted: italic && f.style === 'normal', missing };
  };
  const rootEl = document.querySelector(rootSel), out = [];
  const colour = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return [0, 0, 0, 0]; const p = m[1].split(/[ ,/]+/).map(Number); return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] ?? 1]; };
  const px = (v) => parseFloat(v) || 0;
  const visit = (el, parent) => {
    if (skip.some(q => el.matches(q))) return;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.tagName === 'DIALOG' && !el.open) return;
    const id = out.length;
    const before = getComputedStyle(el, '::before').content, after = getComputedStyle(el, '::after').content;
    const pseudo = (before !== 'none' && before !== 'normal') || (after !== 'none' && after !== 'normal');
    const bg = colour(cs.backgroundColor), widths = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(px), border = widths.reduce((a, b) => a + b, 0);
    const thick = widths.indexOf(Math.max(...widths)), borderColour = colour([cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor][thick]);
    const radii = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
    const plainRadii = radii.every(v => !/[ %]/.test(v.trim()));
    const drawn = cs.backgroundImage !== 'none' || pseudo || !plainRadii || (el.tagName === 'I' && (bg[3] > 0 || border > 0));
    const e = { id, parent, part: el.dataset.part || null, tag: el.tagName.toLowerCase(), cls: [...el.classList], label: el.getAttribute('aria-label') || '', box: [r.x, r.y, r.width, r.height],
      opacity: Number(cs.opacity), bg: drawn ? null : bg, border: drawn || !border ? null : { widths, colour: borderColour },
      radii: drawn ? [0, 0, 0, 0] : radii.map(px), photo: drawn && r.width > 0 && r.height > 0, texts: [], button: el.tagName === 'BUTTON' || el.tagName === 'A', disabled: !!el.disabled };
    // an <input>: what kind it is, between what it runs and what it holds (a slider is made a slider in Godot)
    if (el.tagName === 'INPUT') e.input = { type: el.type, min: el.min, max: el.max, step: el.step, value: el.value };
    if (el.tagName === 'DIALOG') { const bs = getComputedStyle(el, '::backdrop'), b = colour(bs.backgroundColor); if (b[3] > 0) e.backdrop = b; const blur = /blur\(([\d.]+)px\)/.exec(bs.backdropFilter || '')?.[1]; if (blur) e.backdropBlur = Number(blur); }
    if (flag && (el.matches(flag) || el.closest(flag))) e.flagged = true;
    out.push(e);
    let slot = 0;
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.textContent.trim()) {
        const at = slot++;
        const range = document.createRange(); range.selectNodeContents(n);
        const rects = [...range.getClientRects()].filter(q => q.width > 0); if (!rects.length) continue;
        const x0 = Math.min(...rects.map(q => q.left)), y0 = Math.min(...rects.map(q => q.top)), x1 = Math.max(...rects.map(q => q.right)), y1 = Math.max(...rects.map(q => q.bottom));
        let text = n.textContent.replace(/\s+/g, ' ').trim();
        if (cs.textTransform === 'uppercase') text = text.toUpperCase();
        const f = face(cs, text), shadow = /rgba?\([^)]+\)/.exec(cs.textShadow)?.[0], offs = cs.textShadow !== 'none' ? cs.textShadow.replace(/rgba?\([^)]+\)/, '').trim().split(/\s+/).map(px) : null;
        e.texts.push({ slot: at, text, box: [x0, y0, x1 - x0, y1 - y0], lines: rects.length, size: px(cs.fontSize), colour: colour(cs.color), spacing: px(cs.letterSpacing), align: cs.textAlign, ...(cs.textTransform !== 'none' ? { transform: cs.textTransform } : {}),
          font: f, shadow: shadow ? { colour: colour(shadow), x: offs[0], y: offs[1], blur: offs[2] || 0 } : null, photo: !f || f.missing });
      } else if (n.nodeType === 1) visit(n, id);
    }
    // an element's own lean (skew) reaches its words
    // and its shift (translateX(-50%) and the like: a part set by a worked-out `left:` sits that far from it)
    const m = /matrix\(([^)]+)\)/.exec(cs.transform); if (m) { const q = m[1].split(',').map(Number); e.lean = -q[2]; if (q[4] || q[5]) e.shift = [q[4], q[5]]; }
    if (e.texts.some(t => t.photo)) e.photoText = true;
  };
  visit(rootEl, -1);
  return out;
}, [rootSel, skip, flag]);

fs.mkdirSync(path.join(outDir, 'ui'), { recursive: true });
let shots = 0;
// How the page makes room when a run of words grows (the words a binding writes are seldom the ones measured here):
// with the clock held still, the run is made longer for a moment, and every named part that moved is written down,
// its left and right edges as so many pixels for each pixel the words grew. A row of buttons in a flex box moves
// along, a box that hugs its words grows to the side it is held to; the runtime does the same with the words it puts.
async function reflowOf(e) {
  if (!e.part || e.row != null) return;
  for (const t of e.texts) {
    if (t.baked || t.lines > 1 || !t.font) continue;
    t.reflow = await still(() => page.evaluate(([part, slot]) => {
      const el = document.querySelector(`[data-part="${part}"]`); if (!el) return null;
      let k = 0, node = null; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { if (k++ === slot) { node = n; break; } }
      if (!node) return null;
      const edges = () => { const o = {}; for (const x of document.querySelectorAll('[data-part]')) { const r = x.getBoundingClientRect(); if (r.width || r.height) o[x.dataset.part] = [r.left, r.right, r.top]; } return o; };
      const run = () => { const range = document.createRange(); range.selectNodeContents(node); const q = [...range.getClientRects()].filter(v => v.width > 0); return q.length ? [Math.min(...q.map(v => v.left)), Math.max(...q.map(v => v.right)), q.length] : null; };
      const b0 = edges(), t0 = run(), was = node.textContent;
      node.textContent = was + 'MMMM';
      const b1 = edges(), t1 = run();
      node.textContent = was;
      if (!t0 || !t1 || t1[2] !== t0[2]) return null;          // it went onto another line: not a line that grows
      const dw = (t1[1] - t1[0]) - (t0[1] - t0[0]); if (dw < 1) return null;
      const r3 = (v) => Math.round(v * 1000) / 1000, parts = [];
      for (const p in b1) { const a = b0[p]; if (!a || Math.abs(b1[p][2] - a[2]) > 0.5) continue; const kL = (b1[p][0] - a[0]) / dw, kR = (b1[p][1] - a[1]) / dw; if (Math.abs(kL) > 0.02 || Math.abs(kR) > 0.02) parts.push([p, r3(kL), r3(kR)]); }
      return { self: [r3((t1[0] - t0[0]) / dw), r3((t1[1] - t0[1]) / dw)], parts };
    }, [e.part, t.slot]));
    if (!t.reflow) delete t.reflow;
  }
}
// a part is found by its part name where it has one of its own, else by the number the walk gave it
const where = (e) => (e.part && e.row == null ? `[data-part="${e.part}"]` : `[data-clarity-n="${e.id}"]`);
// the rows of a <list> share a part name: each gets its place among them
const rowsOf = (list) => { const seen = new Map(); for (const e of list) if (e.part) seen.set(e.part, (seen.get(e.part) ?? 0) + 1); const at = new Map(); for (const e of list) if (e.part && seen.get(e.part) > 1) { e.row = at.get(e.part) ?? 0; at.set(e.part, e.row + 1); } return list; };
async function shoot(sel, name, withText) { return still(() => shoot_(sel, name, withText)); }
async function shoot_(sel, name, withText) {
  const box = await page.evaluate(([sel, withText]) => { const e = document.querySelector(sel); if (!e) return null; document.documentElement.classList.add('__shoot'); e.classList.add('__it'); if (!withText) e.classList.add('__notext'); const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }, [sel, withText]);
  if (!box) return null;
  const [x, y, w, h] = box; let pic = null;
  if (w >= 0.5 && h >= 0.5) {
    // a little round it: what the part paints outside its box (a ::before above it, a shadow) is in the picture too,
    // and nothing else is (everything else is hidden)
    const pad = 6, x0 = Math.max(0, Math.floor(x) - pad), y0 = Math.max(0, Math.floor(y) - pad);
    const clip = { x: x0, y: y0, width: Math.min(W, Math.ceil(x + w) + pad) - x0, height: Math.min(H, Math.ceil(y + h) + pad) - y0 };
    const file = 'ui/' + name + '.png';
    await page.screenshot({ path: path.join(outDir, file), clip, omitBackground: true });
    pic = { file, box: [clip.x, clip.y, clip.width, clip.height] }; shots++;
  }
  await page.evaluate(() => { document.documentElement.classList.remove('__shoot'); document.querySelectorAll('.__it').forEach(e => e.classList.remove('__it', '__notext')); });
  return pic;
}
const unmark = () => page.evaluate(() => document.querySelectorAll('[data-clarity-n]').forEach(e => e.removeAttribute('data-clarity-n')));
// the walk numbers the elements in document order; give each the same number as an attribute, to find it again (not as
// a class: a part whose class the markup works out, class={…}, has its classes written anew whenever that changes)
async function mark(rootSel, skip, list, from) {
  await page.evaluate(([rootSel, skip, ids]) => { let i = 0; const visit = (el) => { if (skip.some(q => el.matches(q))) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || el.tagName === 'DIALOG' && !el.open) return; el.setAttribute('data-clarity-n', ids[i++]); for (const c of el.children) visit(c); }; visit(document.querySelector(rootSel)); }, [rootSel, skip, list]);
}
// a part's name: the last step of its part name (an export build), else its first class without the prefix, or its tag
const nameOf = (e, used) => {
  if (e.part) return e.part.split('/').pop() + (e.row != null ? '_' + e.row : '');
  let n = (e.cls.find(c => !c.startsWith('__')) || e.tag).replace(/^[a-z]+-/, ''); n = n.replace(/(^|[-_ ])(\w)/g, (_, a, b) => b.toUpperCase()); let k = n, i = 2; while (used.has(k)) k = n + i++; used.add(k); return k;
};
const fileOf = (e) => (e.part ? e.part.replace(/\//g, '.') + (e.row != null ? '.' + e.row : '') : e.name);

// A class the markup works out: the part under each value the play gave it. It is found by its part name and its place
// among the parts of that name (not by the walk's number: the page has moved on since the walk), given the class with
// nothing easing it in, measured as the walk measures a part, and photographed where the walk would photograph it. Two
// pictures that are the same to the byte are kept once (twenty bars of a gauge share their four looks).
const CLASSES = process.env.CLASSES ? JSON.parse(process.env.CLASSES) : {};
const classFiles = new Map(), classMade = new Set();
const tokens = (v) => String(v ?? '').split(/\s+/).filter(Boolean).join(' ');
async function classesOf(e) {
  const values = e.part ? CLASSES[e.part] : null;
  if (!values || e.classes) return;
  const out = {};
  await still(async () => {
    const was = await page.evaluate(([part, row]) => { const el = document.querySelectorAll(`[data-part="${part}"]`)[row ?? 0]; if (!el) return null; el.setAttribute('data-clarity-it', ''); return el.className; }, [e.part, e.row]);
    if (was == null) return;
    for (const raw of values) {
      const v = tokens(raw); if (v in out) continue;
      const m = await page.evaluate((v) => {
        const el = document.querySelector('[data-clarity-it]'); el.className = v;
        const cs = getComputedStyle(el), r = el.getBoundingClientRect(), px = (x) => parseFloat(x) || 0;
        const colour = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return [0, 0, 0, 0]; const p = m[1].split(/[ ,/]+/).map(Number); return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] ?? 1]; };
        const before = getComputedStyle(el, '::before').content, after = getComputedStyle(el, '::after').content;
        const pseudo = (before !== 'none' && before !== 'normal') || (after !== 'none' && after !== 'normal');
        const bg = colour(cs.backgroundColor), widths = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(px), border = widths.reduce((a, b) => a + b, 0);
        const thick = widths.indexOf(Math.max(...widths)), borderColour = colour([cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor][thick]);
        const radii = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
        const drawn = cs.backgroundImage !== 'none' || pseudo || !radii.every(x => !/[ %]/.test(x.trim())) || (el.tagName === 'I' && (bg[3] > 0 || border > 0));
        return { opacity: Number(cs.opacity), bg: drawn ? null : bg, border: drawn || !border ? null : { widths, colour: borderColour }, colour: colour(cs.color), photo: drawn && r.width > 0 && r.height > 0 };
      }, v);
      const photo = m.photo; delete m.photo;
      if (photo) {
        const name = fileOf(e) + '--class-' + (v.replace(/[^\w-]+/g, '_') || 'none');
        const pic = await shoot_('[data-clarity-it]', name, !!e.photoText);
        if (pic) {
          const bytes = fs.readFileSync(path.join(outDir, pic.file)).toString('base64');
          if (classFiles.has(bytes)) { fs.unlinkSync(path.join(outDir, pic.file)); pic.file = classFiles.get(bytes); } else { classFiles.set(bytes, pic.file); classMade.add(pic.file); }
          m.picture = pic;
        }
      }
      out[v] = m;
    }
    await page.evaluate((was) => { const el = document.querySelector('[data-clarity-it]'); el.className = was; el.removeAttribute('data-clarity-it'); }, was);
  });
  if (Object.keys(out).length) e.classes = out;
}

const used = new Set();
const els = rowsOf(await walk(rootSel, SKIP, null));
await mark(rootSel, SKIP, els.map(e => e.id));
for (const e of els) { e.name = nameOf(e, used); if (e.photo || e.photoText) e.picture = await shoot(where(e), fileOf(e), !!e.photoText); if (e.photoText) e.texts = e.texts.map(t => ({ ...t, baked: true })); }
for (const e of els) await reflowOf(e);
for (const e of els) await classesOf(e);
const same = (a, b) => a.tag === b.tag && a.cls.join() === b.cls.join();
const known = new Set(els.map(e => e.part).filter(Boolean));

// a part that only shows now and then
const later = [];
async function takeLater(flag, why) {
  await unmark();
  const now = rowsOf(await walk(rootSel, SKIP, flag)); await mark(rootSel, SKIP, now.map(e => e.id));
  const found = now.filter(e => e.flagged && !(e.part && known.has(e.part)));
  for (const e of found) {
    e.name = nameOf(e, used); e.sometimes = true; if (why) e.state = why;
    const p = now[e.parent];
    e.parentPart = p?.part ?? null;
    e.parentName = p?.flagged ? found.find(l => l.id === p.id)?.name : els.find(o => p && same(o, p))?.name ?? null;
    if (e.photo || e.photoText) e.picture = await shoot(where(e), fileOf(e), !!e.photoText);
    if (e.photoText) e.texts = e.texts.map(t => ({ ...t, baked: true }));
    await reflowOf(e);
    await classesOf(e);
    if (e.part) known.add(e.part);
    later.push(e);
  }
  await unmark(); await mark(rootSel, SKIP, els.map(e => e.id));
  return found;
}
// those that come by themselves (a caption) are waited for together for a while, each written down when it shows
const coming = LATER.filter(L => !L.open), came = new Set();
const takeShown = async () => {
  const shown = await page.evaluate((sels) => sels.filter((q) => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }), coming.filter(L => !came.has(L.sel)).map(L => L.sel));
  for (const q of shown) { came.add(q); try { await takeLater(q, null); } catch (err) { console.log('later: ' + q + ' could not be written down (' + err.message.split('\n')[0] + ')'); } }
};
for (const until = Date.now() + 30000; coming.some(L => !came.has(L.sel)) && Date.now() < until;) { await takeShown(); if (coming.some(L => !came.has(L.sel))) await page.waitForTimeout(100); }
// and those that did not: brought about as the play brought them about (its keys, its clicks, its time)
if (coming.some(L => !came.has(L.sel)) && process.env.PLAY && fs.existsSync(process.env.PLAY)) {
  const trace = JSON.parse(fs.readFileSync(process.env.PLAY, 'utf8')), keyOf = (k) => (k === ' ' ? 'Space' : k);
  let given = 0;
  for (const r of trace.steps) {
    if (!coming.some(L => !came.has(L.sel))) break;
    const st = r.s;
    try {
      if (st[0] === 'time') await page.clock.runFor(Math.max(1, Math.round(st[1] * (st.length > 3 ? st[2] / st[3] : trace.step) * 1000)));
      else if (st[0] === 'key' && !st[3]) { if (st[1] === 'keydown') await page.keyboard.down(keyOf(st[2])); else await page.keyboard.up(keyOf(st[2])); }
      else if (st[0] === 'click') { const q = `[data-part="${st[1]}"]`; if (await page.evaluate((q) => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0 && !e.disabled; }, q)) await page.click(q, { timeout: 1000, force: true }); }
      else if (st[0] === 'again' || st[0] === 'end') break;
      else continue;
    } catch (err) { console.log('play: ' + JSON.stringify(st) + ' could not be given (' + err.message.split('\n')[0] + ')'); }
    given++;
    await takeShown();
  }
  console.log(`played ${given} steps of the trace for the parts that come with the game: ${coming.filter(L => came.has(L.sel)).length} of ${coming.length} showed`);
}
for (const L of coming) if (!came.has(L.sel)) console.log('later: ' + L.sel + ' did not show');
for (const L of LATER.filter(L => L.open)) {
  try {
    await page.click(L.open);
    await page.waitForSelector(L.sel, { timeout: 30000, state: 'visible' }); await page.waitForTimeout(300);
    await takeLater(L.sel, null);
    if (L.close) { await page.click(L.close); await page.waitForTimeout(300); }
  } catch (err) { console.log('later: ' + L.sel + ' did not show (' + err.message.split('\n')[0] + ')'); }
}

// The page in another state. What every named part is (its markup's attributes, whether it shows, its box and its
// words' boxes) before and after going there; what changes on its own meanwhile (the ride's distance, a caption that
// comes and goes) is found by looking twice before going, and left out.
const look = () => page.evaluate(() => {
  const out = {};
  for (const el of document.querySelectorAll('[data-part]')) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    let shown = cs.display !== 'none' && cs.visibility !== 'hidden' && !(el.tagName === 'DIALOG' && !el.open);
    for (let up = el.parentElement; shown && up; up = up.parentElement) { const c = getComputedStyle(up); if (c.display === 'none' || c.visibility === 'hidden' || up.tagName === 'DIALOG' && !up.open) shown = false; }
    const attrs = {};
    for (const a of el.attributes) if (a.name === 'class' || a.name === 'lang' || a.name === 'open' || a.name === 'disabled' || a.name.startsWith('data-') && a.name !== 'data-part' && !a.name.startsWith('data-clarity-')) attrs[a.name] = a.name === 'class' ? a.value.split(/\s+/).filter(c => c && !/^__/.test(c)).join(' ') : a.value;
    const words = []; let slot = 0;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const range = document.createRange(); range.selectNodeContents(n); const q = [...range.getClientRects()].filter(q => q.width > 0); const at = slot++; if (q.length) words.push([at, Math.min(...q.map(v => v.left)), Math.min(...q.map(v => v.top)), Math.max(...q.map(v => v.right)) - Math.min(...q.map(v => v.left)), Math.max(...q.map(v => v.bottom)) - Math.min(...q.map(v => v.top))]); }
    // how it is painted (its own box and its ::before / ::after): a state that changes it brings another picture
    const paintOf = (c) => [c.backgroundColor, c.backgroundImage, c.borderTopColor, c.borderRightColor, c.borderBottomColor, c.borderLeftColor, c.borderTopWidth, c.borderRadius, c.boxShadow, c.opacity, c.filter, c.transform, c.content].join('|');
    const paint = [paintOf(cs), paintOf(getComputedStyle(el, '::before')), paintOf(getComputedStyle(el, '::after'))].join('#');
    out[el.dataset.part] = { attrs, shown, box: [r.x, r.y, r.width, r.height], words, opacity: Number(cs.opacity), paint };
  }
  return out;
});
const act = async (how) => { const [verb, ...rest] = how.trim().split(' '); const what = rest.join(' '); if (verb === 'key') await page.keyboard.press(what); else await page.click(what); await page.mouse.move(1, H - 1); };
const moved = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 0.75);
const states = [];
for (const st of STATES) {
  // noise is told apart by attribute (the page's data-distance changes all the time; its lang does not)
  const first = await look(); await page.waitForTimeout(600); const before = await look();
  const noisy = new Set(), noisyAttr = new Set(), noisyShown = new Set();
  const drift = (x, y) => { for (const p of Object.keys(y)) { if (!x[p]) { noisy.add(p); noisyShown.add(p); continue; }
    for (const k of new Set([...Object.keys(x[p].attrs), ...Object.keys(y[p].attrs)])) if (x[p].attrs[k] !== y[p].attrs[k]) noisyAttr.add(p + '|' + k);
    if (x[p].shown !== y[p].shown) noisyShown.add(p);
    if (moved(x[p].box, y[p].box) || JSON.stringify(x[p].words) !== JSON.stringify(y[p].words) || x[p].paint !== y[p].paint) noisy.add(p); } };
  drift(first, before);
  await act(st.go); await page.waitForTimeout(700);
  const after = await look(); await page.waitForTimeout(300); const after2 = await look();
  drift(after, after2);
  // what comes and goes by itself (a caption's words) is not the state's doing
  for (const l of later) if (!l.state && l.part) { noisy.add(l.part); noisyShown.add(l.part); }
  const state = { name: st.name, when: [], hide: [], show: [], boxes: {}, words: {}, pictures: {} };
  for (const [p, b] of Object.entries(after)) {
    const a = before[p];
    if (!a) continue;
    for (const k of new Set([...Object.keys(a.attrs), ...Object.keys(b.attrs)])) {
      if (a.attrs[k] === b.attrs[k] || k === 'disabled' || k === 'open' || noisyAttr.has(p + '|' + k)) continue;
      if (k === 'class') { const was = new Set((a.attrs[k] ?? '').split(' ').filter(Boolean)), is = new Set((b.attrs[k] ?? '').split(' ').filter(Boolean));
        state.when.push({ part: p, attr: 'class', add: [...is].filter(c => !was.has(c)), remove: [...was].filter(c => !is.has(c)) }); }
      else state.when.push({ part: p, attr: k, value: b.attrs[k] ?? null });
    }
    if (!noisyShown.has(p)) {
      if (a.shown && !b.shown) state.hide.push(p);
      if (!a.shown && b.shown) state.show.push(p);
    }
    if (noisy.has(p)) continue;
    if (a.shown && b.shown && a.paint !== b.paint) (state.restyled ??= []).push(p);
    if (a.shown && b.shown) {
      if (moved(a.box, b.box)) state.boxes[p] = b.box;
      for (const w of b.words) { const v = a.words.find(x => x[0] === w[0]); if (v && moved(v.slice(1), w.slice(1))) (state.words[p] ??= {})[w[0]] = w.slice(1); }
    }
  }
  // the parts that come with the state (a button that shows only in cinema): written down like the parts that come and go
  // a part inside one that goes or comes goes or comes with it
  state.hide = state.hide.filter(p => !state.hide.some(q => p.startsWith(q + '/')));
  const come = state.show.filter(p => !known.has(p) && !state.show.some(q => p.startsWith(q + '/')));
  for (const p of come) await takeLater(`[data-part="${p}"]`, st.name);
  // the pictures that look different: of a part whose markup changed, or one inside it, or that moved
  const restyled = new Set(state.restyled ?? []);
  for (const e of [...els, ...later]) {
    if (!e.part || !after[e.part]?.shown) continue;
    if (!restyled.has(e.part) && !(e.picture && state.boxes[e.part])) continue;
    const pic = await shoot(where(e), fileOf(e) + '--' + st.name, !!e.photoText);
    if (pic) state.pictures[e.part] = pic;
  }
  await act(st.back); await page.waitForTimeout(700);
  // and what did not come back when the state was left was not the state's doing either
  const again = await look();
  const stuck = (w) => before[w.part] && again[w.part] && before[w.part].attrs[w.attr] !== again[w.part].attrs[w.attr];
  state.when = state.when.filter(w => !stuck(w));
  // once more: what brings the state about is there every time it is entered (a grind that began by chance is not)
  await act(st.go); await page.waitForTimeout(700); const third = await look();
  state.when = state.when.filter(w => { const v = third[w.part]?.attrs[w.attr]; if (w.attr !== 'class') return v === (w.value ?? undefined); const has = new Set((v ?? '').split(' ')); return w.add.every(c => has.has(c)) && w.remove.every(c => !has.has(c)); });
  // what the words that changed explain (they grew or shrank, and the page made room) is the runtime's to do, as it
  // puts the words: a state keeps only the moves the words do not explain
  const runs = new Map(); for (const e of [...els, ...later]) if (e.part) for (const t of e.texts) if (t.reflow) runs.set(e.part + '#' + t.slot, t.reflow);
  const said = {}, saidWords = {};
  for (const [p, b] of Object.entries(after)) { const a = before[p]; if (!a) continue;
    for (const w of b.words) { const v = a.words.find(x => x[0] === w[0]); const r = runs.get(p + '#' + w[0]); if (!v || !r) continue; const d = w[3] - v[3];
      for (const [q, kL, kR] of r.parts) { const o = (said[q] ??= [0, 0]); o[0] += kL * d; o[1] += kR * d; }
      saidWords[p + '#' + w[0]] = true; } }
  for (const p of Object.keys(state.boxes)) { const a = before[p].box, b = state.boxes[p], o = said[p] ?? [0, 0];
    if (Math.abs(b[1] - a[1]) <= 0.75 && Math.abs(b[3] - a[3]) <= 0.75 && Math.abs(b[0] - a[0] - o[0]) <= 1.5 && Math.abs(b[0] + b[2] - a[0] - a[2] - o[1]) <= 1.5) delete state.boxes[p]; }
  for (const p of Object.keys(state.words)) for (const slot of Object.keys(state.words[p])) if (saidWords[p + '#' + slot]) delete state.words[p][slot];
  for (const p of Object.keys(state.boxes)) if (!third[p] || moved(third[p].box, state.boxes[p])) delete state.boxes[p];
  for (const p of Object.keys(state.words)) for (const slot of Object.keys(state.words[p])) { const w = third[p]?.words.find(x => String(x[0]) === slot); if (!w || moved(w.slice(1), state.words[p][slot])) delete state.words[p][slot]; }
  for (const p of Object.keys(state.words)) if (!Object.keys(state.words[p]).length) delete state.words[p];
  for (const p of Object.keys(state.pictures)) if (!state.boxes[p] && third[p]?.paint !== after[p]?.paint) delete state.pictures[p];
  await act(st.back); await page.waitForTimeout(700);
  state.show = state.show.filter(p => !state.show.some(q => p.startsWith(q + '/')));
  states.push(state);
  console.log(`state ${st.name}: ${state.when.map(w => w.part + ' ' + w.attr + (w.add ? ' +' + w.add.join(' +') + (w.remove.length ? ' -' + w.remove.join(' -') : '') : '=' + w.value)).join(', ') || 'nothing in the markup changed'}; hidden ${state.hide.join(' ') || '-'}; shown ${state.show.join(' ') || '-'}; moved ${Object.keys(state.boxes).join(' ') || '-'}; words moved in ${Object.keys(state.words).join(' ') || '-'}; ${Object.keys(state.pictures).length} pictures`);
}
// a class that brings a state about is that state's to show: what was measured of it here is put away again
const stately = new Set(states.flatMap(s => s.when).filter(w => w.attr === 'class').map(w => w.part));
for (const e of [...els, ...later]) if (e.classes && stately.has(e.part)) delete e.classes;
const classKept = new Set([...els, ...later].flatMap(e => Object.values(e.classes ?? {})).map(c => c.picture?.file).filter(Boolean));
for (const f of classMade) if (!classKept.has(f)) fs.unlinkSync(path.join(outDir, f));
await page.screenshot({ path: path.join(outDir, 'ui-page.png') });
// the fonts the words use
const fonts = new Set(); for (const e of [...els, ...later]) for (const t of e.texts) if (t.font && !t.baked) fonts.add(t.font.file);
for (const f of fonts) fs.copyFileSync(path.join(process.env.SITE && fs.existsSync(path.join(process.env.SITE, f)) ? process.env.SITE : root, f), path.join(outDir, 'ui', path.basename(f)));
fs.writeFileSync(path.join(outDir, 'ui.json'), JSON.stringify({ format: 'clarity-page-dump', version: 2, source: '/demos/' + page_ + '.html', view: [W, H], scale: 2, elements: els, sometimes: later, states }, null, 1));
console.log(`page dumped: ${els.length} parts (${later.length} that come and go), ${els.reduce((n, e) => n + e.texts.length, 0)} runs of words, ${shots} photographed, ${fonts.size} font files, ${states.length} other states, ${[...els, ...later].filter(e => e.classes).length} parts under the classes worked out for them${known.size ? '' : ' (no part names: not an export build)'}`);
await browser.close(); s.close();
