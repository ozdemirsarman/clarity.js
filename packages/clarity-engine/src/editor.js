// @clarity-js/engine/editor — a level editor in the page. Maps of characters (platformer, top-down, push
// puzzles) are painted cell by cell; every other level is a form of its numbers. Play tries the level where it is
// edited; Ask the bots plays it with the bots and says how often each one finishes it, and what to change.
// game.json is the only thing it writes: what it hands back (onChange, download) is the game as the engine reads it.
//
//   import { mountEditor } from '@clarity-js/engine/editor'
//   mountEditor(document.getElementById('editor'), game, rules, { onChange: (game) => save(game) })

import { mount, _component, onDispose, _css } from '@ozsarman/clarityjs/runtime';
import { loadGame, play, validateGame, levelChanges } from './index.js';
import { mountGame } from './view.js';
import { lookOf } from './make.js';

const CSS = `
.cge-ed{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:14px;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1f2933}
.cge-ed *{box-sizing:border-box}
.cge-ed-main{display:flex;flex-direction:column;gap:10px;min-width:0}
.cge-ed-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cge-ed button{font:inherit;font-weight:600;border:1px solid #d5dbe1;background:#fff;border-radius:8px;padding:6px 11px;cursor:pointer;color:inherit}
.cge-ed button[aria-pressed=true]{background:#1f2933;color:#fff;border-color:#1f2933}
.cge-ed button:disabled{opacity:.45;cursor:default}
.cge-ed-stage{position:relative;height:440px;border:1px solid #d5dbe1;border-radius:10px;overflow:hidden;background:#f7f8fa}
.cge-ed-stage canvas{width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}
.cge-ed-side{display:flex;flex-direction:column;gap:12px}
.cge-ed-side h3{margin:0 0 6px;font-size:13px;font-weight:700;color:#52606d}
.cge-ed-tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}
.cge-ed-tiles button{display:flex;gap:7px;align-items:center;text-align:left;padding:5px 7px;font-weight:500}
.cge-ed-tiles i{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;font:700 12px ui-monospace,monospace;font-style:normal;flex:none}
.cge-ed-form label{display:grid;grid-template-columns:1fr 92px;gap:6px;align-items:center;margin-bottom:6px;font-size:13px}
.cge-ed-form input,.cge-ed-form textarea{font:inherit;font-size:13px;border:1px solid #d5dbe1;border-radius:6px;padding:4px 6px;width:100%}
.cge-ed-form textarea{grid-column:1/-1;height:120px;font-family:ui-monospace,monospace;font-size:12px}
.cge-ed-out{font-size:13px;margin:0;padding-left:16px}
.cge-ed-out li{margin:2px 0}
.cge-ed-bad{color:#b42318}
.cge-ed-ok{color:#1a7f37}
.cge-ed-ask{display:flex;gap:6px;margin-bottom:6px}
.cge-ed-ask input{flex:1;min-width:0;font:inherit;font-size:13px;border:1px solid #d5dbe1;border-radius:6px;padding:5px 7px}
@media (max-width:760px){.cge-ed{grid-template-columns:1fr}.cge-ed-stage{height:360px}}
`;

/** What each map character is, per kit: its label and how it is drawn in the editor. */
export const TILES = {
  platformer: [['#', 'Ground', 0], ['-', 'Ledge', 3], ['@', 'Start', 2], ['D', 'Door', 2], ['o', 'Coin', 4], ['E', 'Walker', 1], ['^', 'Spikes', 1], ['C', 'Checkpoint', 3], [' ', 'Air', -1]],
  'top-down': [['#', 'Wall', 0], ['.', 'Floor', -1], ['@', 'Start', 2], ['X', 'Way out', 2], ['E', 'Chaser', 1], ['S', 'Sentry', 1], ['k', 'Key', 4], ['L', 'Locked door', 4], ['o', 'Gem', 3], ['h', 'Heart', 1]],
  push: [['#', 'Wall', 0], [' ', 'Floor', -1], ['@', 'Keeper', 2], ['$', 'Crate', 3], ['.', 'Mark', 4], ['*', 'Crate on mark', 1]],
};

const mapKind = (game, level) => (game.kit === 'platformer' ? 'platformer' : game.kit === 'top-down' ? 'top-down' : game.kit === 'puzzle-grid' && level?.goal === 'push' ? 'push' : null);
const clone = (x) => JSON.parse(JSON.stringify(x));

/**
 * @param {Element} el
 * @param {object} game     game.json
 * @param {object} [rules]  rules.js's default export (for Play and the bots)
 * @param {{ onChange?: (game: object) => void, level?: number }} [options]
 * @returns {() => void} unmount
 */
export function mountEditor(el, game, rules = {}, options = {}) {
  return mount(() => LevelEditor({ game, rules, ...options }), el);
}

export function LevelEditor({ game: start, rules = {}, onChange, level: startLevel = 0 } = {}) {
  return _component(() => {
    _css('clarity-engine-editor', CSS);
    let game = clone(start), li = Math.min(startLevel, (game.levels?.length ?? 1) - 1), tile = null, painting = false, playing = null;
    const undo = [], redo = [];
    const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v); } e.append(...kids.flat().filter((k) => k != null)); return e; };
    const root = h('div', { class: 'cge-ed' });
    const levelsBar = h('div', { class: 'cge-ed-bar', role: 'group', 'aria-label': 'Levels' });
    const tools = h('div', { class: 'cge-ed-bar' });
    const canvas = h('canvas', { 'aria-label': 'The level: click or drag to paint the chosen tile; right-click clears' });
    const stage = h('div', { class: 'cge-ed-stage' }, canvas);
    const side = h('div', { class: 'cge-ed-side' });
    const tilesBox = h('div'), formBox = h('div', { class: 'cge-ed-form' }), botsOut = h('ul', { class: 'cge-ed-out', 'aria-live': 'polite' }), problems = h('ul', { class: 'cge-ed-out' });
    // what is asked of the agent, and what it did
    const requests = [], askInput = h('input', { placeholder: 'Make this level harder…', 'aria-label': 'A request for the agent' }), askList = h('ul', { class: 'cge-ed-out', 'aria-live': 'polite' });
    let nextId = 1;
    const askForm = h('form', { class: 'cge-ed-ask', onsubmit: (e) => { e.preventDefault(); const text = askInput.value.trim(); if (!text) return; requests.push({ id: nextId++, level: li, text, done: false, answer: null }); askInput.value = ''; renderAsk(); } }, askInput, h('button', { type: 'submit' }, 'Ask'));
    const renderAsk = () => askList.replaceChildren(...requests.slice(-5).map((r) => h('li', { class: r.done ? 'cge-ed-ok' : '' }, `${r.done ? '✓' : '…'} ${r.text}${r.answer ? ' — ' + r.answer : r.done ? '' : ' (waiting for the agent)'}`)));
    side.append(tilesBox, formBox, h('div', {}, h('h3', {}, 'The bots'), botsOut), h('div', {}, h('h3', {}, 'Ask the agent'), askForm, askList), h('div', {}, h('h3', {}, 'Checks'), problems));
    root.append(h('div', { class: 'cge-ed-main' }, levelsBar, tools, stage), side);

    const lv = () => game.levels[li];
    const pal = lookOf(game).palette;
    const changed = (record = true) => {
      if (record) redo.length = 0;
      const v = validateGame(game);
      problems.replaceChildren(...(v.ok && !v.warnings.length ? [h('li', { class: 'cge-ed-ok' }, 'game.json has no mistakes')] : [...v.errors.map((e) => h('li', { class: 'cge-ed-bad' }, `${e.path || '(top)'}: ${e.message}${e.fix ? ' — ' + e.fix : ''}`)), ...v.warnings.map((w) => h('li', {}, `${w.path}: ${w.message}`))]));
      onChange?.(clone(game));
      renderBars(); render();
    };
    const snapshot = () => { undo.push(JSON.stringify(game)); if (undo.length > 200) undo.shift(); };

    // ── levels and tools ──
    const renderBars = () => {
      levelsBar.replaceChildren(
        ...game.levels.map((l, i) => h('button', { 'aria-pressed': String(i === li), onclick: () => { stopPlay(); li = i; renderAll(); } }, l.id ?? `l${i + 1}`)),
        h('button', { title: 'A copy of this level, after it', onclick: () => { snapshot(); const copy = clone(lv()); copy.id = `l${game.levels.length + 1}`; game.levels.splice(li + 1, 0, copy); li++; changed(); renderAll(); } }, '+ Level'),
        h('button', { disabled: game.levels.length < 2 ? '' : null, onclick: () => { if (game.levels.length < 2) return; snapshot(); game.levels.splice(li, 1); li = Math.max(0, li - 1); changed(); renderAll(); } }, 'Delete'),
      );
      const kind = mapKind(game, lv());
      tools.replaceChildren(
        h('button', { disabled: undo.length ? null : '', onclick: () => { if (!undo.length) return; redo.push(JSON.stringify(game)); game = JSON.parse(undo.pop()); li = Math.min(li, game.levels.length - 1); changed(false); renderAll(); } }, 'Undo'),
        h('button', { disabled: redo.length ? null : '', onclick: () => { if (!redo.length) return; undo.push(JSON.stringify(game)); game = JSON.parse(redo.pop()); changed(false); renderAll(); } }, 'Redo'),
        ...(kind ? [
          h('button', { title: 'One column more on the right', onclick: () => resize(1, 0) }, '+ Column'), h('button', { onclick: () => resize(-1, 0) }, '− Column'),
          h('button', { title: 'One row more at the top', onclick: () => resize(0, 1) }, '+ Row'), h('button', { onclick: () => resize(0, -1) }, '− Row'),
        ] : []),
        h('button', { title: 'The kit\'s smallest change that makes it easier', disabled: levelChanges(game, lv(), 'easier').length ? null : '', onclick: () => change('easier') }, 'Easier'),
        h('button', { title: 'The kit\'s smallest change that makes it harder', disabled: levelChanges(game, lv(), 'harder').length ? null : '', onclick: () => change('harder') }, 'Harder'),
        h('button', { 'aria-pressed': String(!!playing), onclick: () => (playing ? stopPlay() : startPlay()) }, playing ? 'Back to editing' : 'Play'),
        h('button', { onclick: askBots }, 'Ask the bots'),
        h('button', { onclick: download }, 'Download game.json'),
      );
    };
    const renderSide = () => {
      const kind = mapKind(game, lv());
      tilesBox.replaceChildren();
      formBox.replaceChildren();
      if (kind) {
        tile ??= TILES[kind][0][0];
        if (!TILES[kind].some((t) => t[0] === tile)) tile = TILES[kind][0][0];
        tilesBox.append(h('h3', {}, 'Tiles'), h('div', { class: 'cge-ed-tiles', role: 'group', 'aria-label': 'Tiles' }, TILES[kind].map(([ch, label, ci]) => {
          const sw = h('i', {}, ch === ' ' ? '' : ch); sw.style.background = ci < 0 ? '#ffffff' : pal[ci % pal.length]; sw.style.color = ci < 0 ? '#52606d' : '#ffffff'; sw.style.border = '1px solid #d5dbe1';
          return h('button', { 'aria-pressed': String(tile === ch), onclick: () => { tile = ch; renderSide(); } }, sw, label);
        })));
      }
      // every other field of the level, as a number or as JSON
      const l = lv();
      formBox.append(h('h3', {}, kind ? 'This level' : 'This level\'s numbers'));
      for (const [k, v] of Object.entries(l)) {
        if (k === 'map' || k === 'heights') continue;
        if (typeof v === 'number') formBox.append(h('label', {}, k, h('input', { type: 'number', value: String(v), step: Number.isInteger(v) ? '1' : '0.01', onchange: (e) => { const n = Number(e.target.value); if (!Number.isFinite(n)) return; snapshot(); l[k] = n; changed(); } })));
        else if (typeof v === 'string') formBox.append(h('label', {}, k, h('input', { value: v, onchange: (e) => { snapshot(); l[k] = e.target.value; changed(); } })));
      }
      const rest = Object.fromEntries(Object.entries(l).filter(([k, v]) => typeof v === 'object' && v !== null && k !== 'map'));
      if (Object.keys(rest).length) {
        const ta = h('textarea', { 'aria-label': 'The rest of the level, as JSON', spellcheck: 'false' }); ta.value = JSON.stringify(rest, null, 1);
        ta.addEventListener('change', () => { try { const o = JSON.parse(ta.value); snapshot(); Object.assign(l, o); changed(); } catch (e) { problems.prepend(h('li', { class: 'cge-ed-bad' }, 'That is not JSON: ' + e.message)); } });
        formBox.append(h('label', {}, ta));
      }
    };

    // ── the map ──
    let geo = null;
    const map = () => lv().map;
    const resize = (dw, dh) => {
      const m = map(); if (!m) return;
      snapshot();
      const fill = mapKind(game, lv()) === 'top-down' ? '#' : ' ';
      let rows = m.map((r) => (dw > 0 ? r + fill.repeat(dw) : dw < 0 ? r.slice(0, Math.max(2, r.length + dw)) : r));
      if (dh > 0) rows = [...Array.from({ length: dh }, () => fill.repeat(rows[0].length)), ...rows];
      if (dh < 0 && rows.length > 2) rows = rows.slice(-dh);
      lv().map = rows; changed();
    };
    const paint = (x, y, ch) => {
      const m = map(); if (!m || y < 0 || y >= m.length || x < 0) return false;
      const row = m[y].padEnd(x + 1, ' ');
      if (row[x] === ch) return false;
      // one start, one door, one way out: painting another moves it
      if ('@DX'.includes(ch)) for (let k = 0; k < m.length; k++) if (m[k].includes(ch)) m[k] = m[k].replaceAll(ch, mapKind(game, lv()) === 'top-down' ? '.' : ' ');
      const r2 = m[y].padEnd(x + 1, ' ');
      m[y] = r2.slice(0, x) + ch + r2.slice(x + 1);
      return true;
    };
    const at = (e) => { if (!geo) return null; const r = canvas.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left - geo.ox) / geo.cs), y: Math.floor((e.clientY - r.top - geo.oy) / geo.cs) }; };
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (playing || !map()) return;
      const p = at(e); if (!p) return;
      snapshot(); painting = e.button === 2 ? 'erase' : 'paint'; canvas.setPointerCapture?.(e.pointerId);
      const empty = mapKind(game, lv()) === 'top-down' ? '.' : ' ';
      if (paint(p.x, p.y, painting === 'erase' ? empty : tile)) { render(); } else undo.pop();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!painting || '@DX'.includes(tile)) return;
      const p = at(e); if (!p) return;
      const empty = mapKind(game, lv()) === 'top-down' ? '.' : ' ';
      if (paint(p.x, p.y, painting === 'erase' ? empty : tile)) render();
    });
    const endPaint = () => { if (painting) { painting = false; changed(); } };
    canvas.addEventListener('pointerup', endPaint); canvas.addEventListener('pointercancel', endPaint);

    const render = () => {
      if (playing) return;
      const w = stage.clientWidth || 640, hh = stage.clientHeight || 440, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr);
      const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hh);
      const m = map(), kind = mapKind(game, lv());
      if (!m || !kind) {
        c.fillStyle = '#52606d'; c.font = '600 15px system-ui,sans-serif'; c.textAlign = 'center';
        c.fillText(`A ${game.kit}${lv().goal ? ' (' + lv().goal + ')' : ''} level is its numbers: change them on the right, then Play.`, w / 2, hh / 2, w - 40);
        geo = null; return;
      }
      const cols = Math.max(...m.map((r) => r.length)), rows = m.length, cs = Math.max(8, Math.floor(Math.min((w - 20) / cols, (hh - 20) / rows))), ox = Math.floor((w - cs * cols) / 2), oy = Math.floor((hh - cs * rows) / 2);
      geo = { cs, ox, oy };
      const info = Object.fromEntries(TILES[kind].map(([ch, , ci]) => [ch, ci]));
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const ch = m[y][x] ?? ' ', ci = info[ch] ?? -1, px = ox + x * cs, py = oy + y * cs;
        c.fillStyle = (x + y) % 2 ? '#ffffff' : '#f1f3f5'; c.fillRect(px, py, cs, cs);
        if (ci >= 0) { c.fillStyle = pal[ci % pal.length]; const inset = ch === '#' ? 0 : cs * 0.12; c.fillRect(px + inset, py + inset, cs - inset * 2, cs - inset * 2); }
        if (ch !== '#' && ch !== ' ' && ch !== '.' && cs >= 14) { c.fillStyle = '#ffffff'; c.font = `700 ${Math.round(cs * 0.5)}px ui-monospace,monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, px + cs / 2, py + cs / 2 + 1); }
      }
      c.strokeStyle = 'rgba(31,41,51,.08)'; c.lineWidth = 1;
      for (let x = 0; x <= cols; x++) { c.beginPath(); c.moveTo(ox + x * cs + 0.5, oy); c.lineTo(ox + x * cs + 0.5, oy + rows * cs); c.stroke(); }
      for (let y = 0; y <= rows; y++) { c.beginPath(); c.moveTo(ox, oy + y * cs + 0.5); c.lineTo(ox + cols * cs, oy + y * cs + 0.5); c.stroke(); }
    };

    // ── easier, harder; the agent's answer ──
    function change(way) {
      const c = levelChanges(game, lv(), way)[0];
      if (!c) return;
      snapshot(); Object.assign(lv(), clone(c.change));
      changed(); renderSide();
      botsOut.replaceChildren(h('li', {}, `${way === 'harder' ? 'Harder' : 'Easier'}: ${c.say}.`));
      setTimeout(askBots, 0);
    }
    function setLevel(index, level, note = '', request = null) {
      const i = Number.isInteger(index) ? index : li;
      if (!game.levels[i]) throw new Error(`[Clarity AI] LevelEditor: no level ${i} (there are ${game.levels.length})`);
      const next = clone(game); next.levels[i] = typeof level === 'string' ? JSON.parse(level) : clone(level);
      const v = validateGame(next);
      if (!v.ok) throw new Error('[Clarity AI] LevelEditor: that level has mistakes: ' + v.errors.map((e) => `${e.path}: ${e.message}${e.fix ? ' (' + e.fix + ')' : ''}`).join('; '));
      snapshot(); game = next; li = i;
      const r = requests.find((q) => q.id === request) ?? requests.find((q) => !q.done && q.level === i);
      if (r) { r.done = true; r.answer = note || 'done'; }
      botsOut.replaceChildren(h('li', {}, `The agent changed ${game.levels[i].id ?? 'level ' + (i + 1)}${note ? ': ' + note : ''}. Undo takes it back.`));
      changed(); renderAll(); renderAsk();
      return { level: i, ok: true };
    }
    root.__clarity_ai__ = {
      component: 'LevelEditor',
      readable: { game: () => clone(game), level: () => li, requests: () => requests.filter((r) => !r.done).map((r) => ({ ...r })), kit: () => game.kit },
      snapshot: () => ({ level: li, levels: game.levels.length, kit: game.kit, requests: requests.filter((r) => !r.done).map((r) => ({ id: r.id, level: r.level, text: r.text })) }),
      read(name) { if (this.readable[name]) return this.readable[name](); throw new Error(`[Clarity AI] LevelEditor: "${name}" cannot be read (game, level, requests, kit)`); },
      actionable: { setLevel, answer: (request, text) => { const r = requests.find((q) => q.id === request); if (!r) throw new Error(`[Clarity AI] LevelEditor: no request ${request}`); r.done = true; r.answer = String(text); renderAsk(); return true; }, select: (i) => { li = Math.max(0, Math.min(game.levels.length - 1, i)); renderAll(); return li; } },
      act(name, ...args) { if (this.actionable[name]) return this.actionable[name](...args); throw new Error(`[Clarity AI] LevelEditor: no action "${name}" (setLevel, answer, select)`); },
      params: { setLevel: ['index', 'level', 'note', 'request'], answer: ['request', 'text'], select: ['index'] },
      docs: { setLevel: 'Put a new level (its game.json object) at index; it is checked first, comes in as a step Undo takes back, and answers the request it names (or the oldest on that level)', answer: 'Answer a request in words, without changing the level', select: 'Show another level' },
      batch(fn) { return fn(this); },
      forbidden: [],
    };

    // ── play, the bots, download ──
    const only = () => ({ ...clone(game), levels: [clone(lv())] });
    function startPlay() {
      const v = validateGame(only());
      if (!v.ok) { changed(false); return; }
      canvas.style.display = 'none';
      const box = h('div'); box.style.cssText = 'position:absolute;inset:0';
      stage.append(box);
      playing = { box, unmount: mountGame(box, only(), rules) };
      box.firstElementChild?.focus();
      renderBars();
    }
    function stopPlay() { if (!playing) return; playing.unmount(); playing.box.remove(); playing = null; canvas.style.display = ''; renderBars(); render(); }
    function askBots() {
      const v = validateGame(only());
      if (!v.ok) { botsOut.replaceChildren(h('li', { class: 'cge-ed-bad' }, 'Fix the mistakes first (Checks, below).')); return; }
      botsOut.replaceChildren(h('li', {}, 'Playing…'));
      setTimeout(() => {
        try {
          const report = play(loadGame(only(), rules), { seeds: 3 });
          const l = report.levels[0];
          botsOut.replaceChildren(
            ...Object.entries(l.bots).map(([b, x]) => h('li', {}, `${b}: ${Math.round(x.rate * 100)}% finished${x.time != null ? `, ${x.time} s` : x.moves != null ? `, ${x.moves} moves` : ''}`)),
            ...report.checks.filter((k) => !k.name.startsWith('gets harder')).map((k) => h('li', { class: k.pass ? 'cge-ed-ok' : k.soft ? '' : 'cge-ed-bad' }, `${k.pass ? '✓' : k.soft ? '·' : '✗'} ${k.name.replace(/^l\d+ /, 'it ')}${k.fix ? ' — ' + k.fix.say : ''}`)),
          );
        } catch (e) { botsOut.replaceChildren(h('li', { class: 'cge-ed-bad' }, e.message)); }
      }, 30);
    }
    function download() {
      const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(game, null, 2) + '\n'], { type: 'application/json' })), download: 'game.json' });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    const renderAll = () => { renderBars(); renderSide(); render(); };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => render()) : null;
    ro?.observe(stage);
    onDispose(() => { ro?.disconnect(); if (playing) playing.unmount(); });
    root.__clarityEditor = { game: () => clone(game), level: () => li, paint: (x, y, ch) => { snapshot(); const ok = paint(x, y, ch); changed(); return ok; }, select: (i) => { li = i; renderAll(); }, ask: askBots, play: startPlay, stop: stopPlay, change, requests: () => requests.map((r) => ({ ...r })) };
    queueMicrotask(() => { renderAll(); changed(false); });
    return root;
  }, 'LevelEditor');
}
