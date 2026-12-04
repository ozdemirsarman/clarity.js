// @clarity-js/engine/view — a game in the page: drawn on a canvas in its look, played with keys, touch, a pad
// or an agent (the game's ai contract: what clarity mcp reads and plays), on the shared frame clock (so a test
// or an agent can hold time and step it).
//
//   import { mountGame } from '@clarity-js/engine/view'
//   import game from './game.json'
//   import rules from './rules.js'
//   mountGame(document.getElementById('app'), game, rules)

import { mount, _component, onDispose, _css } from '@ozsarman/clarityjs/runtime';
import { frame } from '@ozsarman/clarityjs/game-loop';
import { loadGame } from './index.js';
import { lookOf } from './make.js';
import { SKINS } from './skins.js';
import { createArt } from './art.js';
import { createSound } from './sound.js';

const CSS = `
.cge{position:relative;width:100%;height:100%;min-height:320px;overflow:hidden;font:600 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
.cge canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cge-hud{position:absolute;left:12px;right:12px;top:10px;display:flex;justify-content:space-between;gap:12px;pointer-events:none}
.cge-hud b{font-weight:800}
.cge-card{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;text-align:center}
.cge-card.on{display:flex}
.cge-card h2{margin:0;font-size:30px;letter-spacing:.01em}
.cge-card button,.cge-pad button{font:inherit;border:0;border-radius:999px;padding:12px 22px;cursor:pointer}
.cge-pad{position:absolute;left:0;right:0;bottom:14px;display:none;justify-content:space-between;padding:0 14px;pointer-events:none}
.cge-pad.on{display:flex}
.cge-pad button{pointer-events:auto;width:64px;height:64px;padding:0;font-size:22px;opacity:.85}
.cge-pad div{display:flex;gap:10px}
.cge-mute{position:absolute;right:10px;bottom:10px;border:0;border-radius:999px;width:36px;height:36px;font-size:16px;cursor:pointer;opacity:.7}
.cge-mute:hover,.cge-mute:focus-visible{opacity:1}
.cge-pad.on~.cge-mute{bottom:auto;top:36px}
`;

const DIRKEY = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down' };

function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join(''); }
function lum(hex) { const n = parseInt(hex.slice(1), 16); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/** Each colour far enough from the background to be seen on it (a pale tile on paper, a dark one at night). */
function legible(palette, bg) {
  const dark = lum(bg) < 0.25;
  return palette.map((c) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; let k = c; for (let i = 0; i < 12 && contrast(k, bg) < 1.5; i++) k = shade(k, dark ? 0.12 : -0.1); return k; });
}
function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/**
 * @param {Element} el
 * @param {object} game   game.json
 * @param {object} [rules] rules.js's default export
 * @param {{ level?: number, seed?: any }} [options]
 * @returns {() => void} unmount
 */
export function mountGame(el, game, rules = {}, options = {}) {
  return mount(() => GameView({ game, rules, ...options }), el);
}

export function GameView({ game, rules = {}, level: startLevel = 0, seed = 1 } = {}) {
  return _component(() => {
    _css('clarity-engine-view', CSS);
    const loaded = loadGame(game, rules);
    const g = loaded.game, style = g.look?.style ?? 'flat', look = lookOf(g);
    const pal = legible(look.palette, look.background);
    const root = document.createElement('div');
    root.className = 'cge cge-' + style;
    root.style.background = look.background;
    root.style.color = look.ink;
    root.tabIndex = 0;
    root.setAttribute('role', 'application');
    root.setAttribute('aria-label', g.title + (g.pitch ? ': ' + g.pitch : ''));
    const canvas = document.createElement('canvas');
    const hud = document.createElement('div'); hud.className = 'cge-hud';
    const left = document.createElement('span'), right = document.createElement('span');
    hud.append(left, right);
    const card = document.createElement('div'); card.className = 'cge-card';
    const cardTitle = document.createElement('h2'), cardText = document.createElement('div'), cardButton = document.createElement('button');
    card.append(cardTitle, cardText, cardButton);
    cardButton.style.background = pal[1] ?? look.ink; cardButton.style.color = look.background;
    const pad = document.createElement('div'); pad.className = 'cge-pad';
    const padL = document.createElement('div'), padR = document.createElement('div');
    const bLeft = document.createElement('button'), bRight = document.createElement('button'), bJump = document.createElement('button');
    bLeft.textContent = '◀'; bRight.textContent = '▶'; bJump.textContent = '▲';
    for (const b of [bLeft, bRight, bJump]) { b.style.background = rgba(look.ink, 0.18); b.style.color = look.ink; b.setAttribute('aria-label', b === bJump ? 'jump' : b === bLeft ? 'left' : 'right'); }
    padL.append(bLeft, bRight); padR.append(bJump); pad.append(padL, padR);
    root.append(canvas, hud, pad, card);
    const live = loaded.kit.continuous;
    const coarse = g.feel?.device === 'phone-first' || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
    // the kits after the first two are drawn and played by their skins
    let sim;
    // the game's own pictures, where it has them (art.js): a part without one is drawn as its shape
    const art = createArt(g.art, { base: typeof document !== 'undefined' ? document.baseURI : null });
    const env = { get sim() { return sim; }, pal, look, style, rgba, shade, round, lum, canvas, art, act: (name, ...args) => act(name, ...args), tileFill: (...a) => tileFill(...a) };
    const skin = SKINS[loaded.kit.name]?.(env) ?? null;
    if (skin?.pad) {
      padL.replaceChildren(); padR.replaceChildren();
      for (const p of skin.pad) {
        const b = document.createElement('button');
        b.textContent = p.label; b.setAttribute('aria-label', p.aria); b.style.background = rgba(look.ink, 0.18); b.style.color = look.ink;
        const on = (v) => (e) => { e.preventDefault(); if (p.stick) skin.padPress(...p.stick, v); else skin.padPress(p, v); };
        b.addEventListener('pointerdown', on(true)); b.addEventListener('pointerup', on(false)); b.addEventListener('pointerleave', on(false)); b.addEventListener('pointercancel', on(false));
        (p.right ? padR : padL).append(b);
      }
      if (coarse) pad.classList.add('on');
    } else if (live && !skin && coarse) pad.classList.add('on');

    // the game's own music and effects, from the first press on (browsers keep sound off until then); M mutes
    const sound = createSound(g);
    const mute = document.createElement('button');
    mute.className = 'cge-mute'; mute.style.color = look.ink; mute.style.background = rgba(look.ink, 0.12);
    const showMute = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; mute.setAttribute('aria-label', sound.muted ? 'Sound off: turn it on' : 'Sound on: turn it off'); mute.setAttribute('aria-pressed', String(sound.muted)); };
    showMute();
    mute.addEventListener('click', (e) => { e.stopPropagation(); sound.mute(); if (!sound.muted) sound.start(); showMute(); root.focus(); });
    root.append(mute);
    let heardOnce = false;
    const wake = () => { if (heardOnce) return; heardOnce = true; sound.start(); };
    root.addEventListener('pointerdown', wake); root.addEventListener('keydown', wake);
    let li = Math.min(startLevel, loaded.levels.length - 1), sel = null, shake = 0, flash = [];
    sim = loaded.make(li, seed);
    const held = { left: false, right: false, jump: false };
    const metrics = { start: performance.now(), firstFrame: null, frames: 0, fps: 0, last: performance.now(), firstInput: null };
    const say = (r) => {
      const lv = `Level ${li + 1}/${loaded.levels.length}`;
      if (skin) { left.textContent = `${g.title} · ${lv}`; right.textContent = skin.hud(r); }
      else if (sim.kit.name === 'platformer') { left.textContent = `${g.title} · ${lv}`; right.textContent = `◎ ${r.coins}/${r.need || r.coinsTotal}   ♥ ${r.lives}`; }
      else { left.textContent = `${g.title} · ${lv}`; right.textContent = (r.left != null ? `${r.left} moves` : '') + (r.target ? `   ${r.score}/${r.target}` : r.goal === 'lights' ? `   ${r.lit} lit` : ''); }
      if (r.won || r.lost) {
        card.classList.add('on');
        const last = li >= loaded.levels.length - 1;
        cardTitle.textContent = r.won ? (last ? 'All done!' : 'Level done!') : 'Not this time';
        cardText.textContent = r.won ? (r.place ? `place ${r.place} in ${r.t.toFixed(1)} s` : r.used ? `${r.used} moves` : `${r.t?.toFixed?.(1) ?? ''} s`) : r.place ? `place ${r.place}: not this time` : 'Try it again';
        cardButton.textContent = r.won ? (last ? 'Play again' : 'Next level') : 'Retry';
      } else card.classList.remove('on');
    };
    const restart = (next) => {
      if (next) li = (li + 1) % loaded.levels.length;
      sim = loaded.make(li, seed); sel = null; flash = []; say(sim.report());
      sim.on((e) => { sound.hear(e); if (e.type === 'clear' || e.type === 'death' || e.type === 'stomp') shake = 0.25; if (e.type === 'clear' && e.cells) flash.push(...e.cells.map((c) => ({ c, t: 0.35 }))); });
    };
    restart(false);
    const act = (name, ...args) => { if (metrics.firstInput == null) metrics.firstInput = performance.now() - metrics.start; const r = sim.act(name, ...args); say(sim.report()); return r; };
    cardButton.addEventListener('click', () => { const r = sim.report(); restart(r.won); root.focus(); });

    // ── input ──
    const onKey = (e, down) => {
      if (down && (e.key === 'm' || e.key === 'M')) { sound.mute(); showMute(); return; }
      if (skin?.keys && !card.classList.contains('on') && skin.keys(e, down)) { e.preventDefault(); return; }
      if (skin) {
        if (down && (e.key === 'Enter' || e.key === ' ') && card.classList.contains('on')) { e.preventDefault(); cardButton.click(); }
        else if (down && e.key === 'r') restart(false);
        return;
      }
      if (live) {
        if (['ArrowLeft', 'a', 'A'].includes(e.key)) held.left = down;
        else if (['ArrowRight', 'd', 'D'].includes(e.key)) held.right = down;
        else if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) held.jump = down;
        else return;
        e.preventDefault();
        act('input', (held.right ? 1 : 0) - (held.left ? 1 : 0), held.jump);
      } else if (down && DIRKEY[e.key] && (sim.state.goal === 'push' || sim.state.goal === 'slide')) { e.preventDefault(); act('move', DIRKEY[e.key]); }
      else if (down && (e.key === 'Enter' || e.key === ' ') && card.classList.contains('on')) { e.preventDefault(); cardButton.click(); }
      else if (down && e.key === 'r') restart(false);
    };
    root.addEventListener('keydown', (e) => onKey(e, true));
    root.addEventListener('keyup', (e) => onKey(e, false));
    const hold = (b, key) => {
      const set = (v) => (e) => { e.preventDefault(); held[key] = v; act('input', (held.right ? 1 : 0) - (held.left ? 1 : 0), held.jump); };
      b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false)); b.addEventListener('pointerleave', set(false)); b.addEventListener('pointercancel', set(false));
    };
    hold(bLeft, 'left'); hold(bRight, 'right'); hold(bJump, 'jump');
    let geo = null, down = null;
    const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    if (skin?.pointer) {
      canvas.addEventListener('pointerdown', (e) => { root.focus(); canvas.setPointerCapture?.(e.pointerId); skin.pointer.down?.(...local(e), e); });
      canvas.addEventListener('pointermove', (e) => skin.pointer.move?.(...local(e), e));
      canvas.addEventListener('pointerup', (e) => skin.pointer.up?.(...local(e), e));
    }
    canvas.addEventListener('pointerdown', (e) => {
      root.focus();
      if (skin || live || !geo) return;
      const r = canvas.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - geo.ox) / geo.cs), y = Math.floor((e.clientY - r.top - geo.oy) / geo.cs);
      down = { x, y, px: e.clientX, py: e.clientY };
      const s = sim.state;
      if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
      if (s.goal === 'lights') act('press', x, y);
      else if (s.goal === 'match') {
        if (sel && Math.abs(sel.x - x) + Math.abs(sel.y - y) === 1) { act('swap', sel.x, sel.y, x > sel.x ? 'right' : x < sel.x ? 'left' : y > sel.y ? 'down' : 'up'); sel = null; }
        else sel = { x, y };
      } else if (s.goal === 'slide') {
        const gx = s.gap % s.w, gy = Math.floor(s.gap / s.w);
        if (Math.abs(gx - x) + Math.abs(gy - y) === 1) act('move', x > gx ? 'right' : x < gx ? 'left' : y > gy ? 'down' : 'up');
      }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (skin || !down || live) return;
      const dx = e.clientX - down.px, dy = e.clientY - down.py, s = sim.state;
      if (Math.hypot(dx, dy) < 24) { down = null; return; }
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (s.goal === 'match' && down.x >= 0 && down.y >= 0) { act('swap', down.x, down.y, dir); sel = null; }
      else if (s.goal === 'push' || s.goal === 'slide') act('move', dir);
      down = null;
    });

    // ── drawing ──
    const ctx2 = canvas.getContext('2d');
    let camX = 0, t = 0, padWas = '';
    const draw = (dt) => {
      const w = root.clientWidth || 640, h = root.clientHeight || 480, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const c = ctx2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      shake = Math.max(0, shake - dt);
      if (shake) c.translate((Math.random() - 0.5) * shake * 10, (Math.random() - 0.5) * shake * 10);
      if (skin) skin.draw(c, w, h, dt); else if (live) drawPlatformer(c, w, h, dt); else drawGrid(c, w, h, dt);
    };
    // a shape finished by the look's recipe: corners, glow, gloss, outline, pattern
    const tileFill = (c, x, y, s, color, kind = 'cell') => {
      const r = s * look.radius;
      c.save();
      if (look.glow) { c.shadowColor = color; c.shadowBlur = s * look.glow; }
      round(c, x, y, s, s, r); c.fillStyle = color; c.fill();
      c.shadowBlur = 0;
      if (look.gloss) { round(c, x + s * 0.12, y + s * 0.08, s * 0.76, s * 0.3, r * 0.6); c.fillStyle = `rgba(255,255,255,${look.gloss})`; c.fill(); }
      if (look.pattern === 'marble' && kind === 'cell') { c.strokeStyle = rgba('#ffffff', 0.45); c.lineWidth = Math.max(1, s * 0.05); for (let k = 1; k <= 2; k++) { c.beginPath(); c.arc(x + s * 0.5, y + s * 0.62, s * 0.14 * k, Math.PI * 1.1, Math.PI * 1.9 + k * 0.4); c.stroke(); } }
      if (look.pattern === 'hatch') { c.strokeStyle = rgba(look.ink, 0.5); c.lineWidth = 1; for (let k = 0.25; k < 1; k += 0.25) { c.beginPath(); c.moveTo(x + s * k, y + s * 0.85); c.lineTo(x + s * (k + 0.15), y + s * 0.65); c.stroke(); } }
      if (look.outline) { c.strokeStyle = rgba(look.ink, look.outline); c.lineWidth = Math.max(1, s * 0.03); round(c, x, y, s, s, r); c.stroke(); }
      if (look.pattern === 'bevel') { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y + s * 0.82, s, s * 0.18); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x, y, s, s * 0.12); }
      c.restore();
    };
    const drawGrid = (c, w, h, dt) => {
      const s = sim.state, top = 48, cs = Math.floor(Math.min((w - 24) / s.w, (h - top - 24) / s.h)), ox = Math.floor((w - cs * s.w) / 2), oy = top + Math.floor((h - top - cs * s.h) / 2);
      geo = { cs, ox, oy };
      const gap = Math.max(2, cs * 0.08), inner = cs - gap;
      flash = flash.filter((f) => (f.t -= dt) > 0);
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const i = y * s.w + x, px = ox + x * cs + gap / 2, py = oy + y * cs + gap / 2, v = s.cells[i];
        if (s.goal === 'match') { if (v >= 0) tileFill(c, px, py, inner, pal[v % pal.length]); if (sel && sel.x === x && sel.y === y) { c.strokeStyle = look.ink; c.lineWidth = 3; round(c, px - 2, py - 2, inner + 4, inner + 4, inner * 0.2); c.stroke(); } }
        else if (s.goal === 'lights') tileFill(c, px, py, inner, v ? (pal[4] ?? pal[1]) : rgba(look.ink, 0.12), v ? 'cell' : 'off');
        else if (s.goal === 'slide') { if (v) { const tc = pal[(v - 1) % pal.length]; tileFill(c, px, py, inner, tc, 'tile'); c.fillStyle = /^#/.test(tc) && lum(tc) > 0.4 ? '#1d1d24' : '#ffffff'; c.font = `800 ${Math.round(inner * 0.42)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(v), px + inner / 2, py + inner / 2 + 1); } }
        else if (s.goal === 'push') {
          if (s.walls[i]) tileFill(c, px, py, inner, pal[0], 'wall');
          else { c.fillStyle = rgba(look.ink, 0.06); c.fillRect(px, py, inner, inner); }
          if (s.marks[i]) { c.strokeStyle = pal[1]; c.lineWidth = Math.max(2, inner * 0.08); c.beginPath(); c.arc(px + inner / 2, py + inner / 2, inner * 0.22, 0, Math.PI * 2); c.stroke(); }
          if (s.boxes.includes(i)) tileFill(c, px + inner * 0.1, py + inner * 0.1, inner * 0.8, s.marks[i] ? pal[2] ?? pal[1] : pal[3] ?? pal[1], 'crate');
          if (s.player === i) { c.fillStyle = pal[1]; c.beginPath(); c.arc(px + inner / 2, py + inner / 2, inner * 0.34, 0, Math.PI * 2); c.fill(); c.fillStyle = look.background; for (const ex of [-0.12, 0.12]) { c.beginPath(); c.arc(px + inner * (0.5 + ex), py + inner * 0.44, inner * 0.06, 0, Math.PI * 2); c.fill(); } }
        }
        for (const f of flash) if (f.c === i) { c.fillStyle = rgba('#ffffff', f.t * 2); round(c, px, py, inner, inner, inner * 0.2); c.fill(); }
      }
    };
    const drawPlatformer = (c, w, h, dt) => {
      const s = sim.state, ts = Math.max(18, Math.floor(h / (s.h + 1.5))), viewW = w / ts;
      camX += (Math.max(0, Math.min(s.w - viewW, s.x - viewW * 0.4)) - camX) * Math.min(1, dt * 6);
      const oy = h - s.h * ts - ts * 0.25;
      // far hills, slower than the ground
      for (let layer = 0; layer < 2; layer++) {
        c.fillStyle = rgba(pal[layer === 0 ? 3 : 0] ?? look.ink, layer === 0 ? 0.18 : 0.12);
        c.beginPath(); c.moveTo(0, h);
        for (let x = 0; x <= w + 40; x += 40) { const wx = x / ts + camX * (layer === 0 ? 0.3 : 0.6); c.lineTo(x, oy + ts * (s.h * 0.45 + layer * 1.5) + Math.sin(wx * (0.35 - layer * 0.1) + layer) * ts * 1.2); }
        c.lineTo(w, h); c.closePath(); c.fill();
      }
      const x0 = Math.floor(camX), x1 = Math.ceil(camX + viewW) + 1;
      for (let y = 0; y < s.h; y++) for (let x = x0; x < x1; x++) {
        const v = s.tiles[y * s.w + x]; if (!v) continue;
        const px = (x - camX) * ts, py = oy + y * ts;
        if (v === 1) {
          const above = y > 0 && s.tiles[(y - 1) * s.w + x] === 1;
          if (art?.draw(c, above || !art.has('grass') ? 'ground' : 'grass', px, py, ts + 0.5, ts + 0.5, { t })) continue;
          tileFill(c, px, py, ts + 0.5, above ? shade(pal[0], -0.15) : pal[0], 'ground'); if (!above) { c.fillStyle = pal[2] ?? pal[1]; c.fillRect(px, py, ts + 0.5, ts * 0.18); }
        }
        else if (v === 2) { if (art?.draw(c, 'ledge', px, py, ts + 0.5, ts + 0.5, { t })) continue; c.fillStyle = pal[3] ?? pal[0]; round(c, px, py, ts, ts * 0.3, ts * 0.12); c.fill(); }
        else if (v === 3) { if (art?.draw(c, 'spikes', px, py, ts + 0.5, ts + 0.5, { t })) continue; c.fillStyle = pal[1]; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(px + k * ts / 3, py + ts); c.lineTo(px + (k + 0.5) * ts / 3, py + ts * 0.35); c.lineTo(px + (k + 1) * ts / 3, py + ts); c.fill(); } }
      }
      const sx = (x) => (x - camX) * ts, sy = (y) => oy + y * ts;
      t += dt;
      // a picture of a part, in the cell its feet stand in (false: no picture, the shape is drawn)
      const pic = (role, x, y, o) => !!art && art.draw(c, role, sx(x) - ts / 2, sy(y) + ts * 0.45 - ts, ts, ts, o);
      const open = s.coinsGot >= s.need;
      if (!pic(open && art?.has('doorOpen') ? 'doorOpen' : 'door', s.door.x, s.door.y, { t })) {
        c.fillStyle = pal[2] ?? pal[1];
        round(c, sx(s.door.x) - ts * 0.4, sy(s.door.y) - ts * 0.55, ts * 0.8, ts * 1.05, ts * 0.35); c.fill();
        c.fillStyle = open ? (pal[4] ?? '#ffd23f') : rgba(look.ink, 0.35); c.beginPath(); c.arc(sx(s.door.x), sy(s.door.y), ts * 0.12, 0, Math.PI * 2); c.fill();
      }
      for (const cp of s.checkpoints) { if (pic(cp.on && art?.has('flagOn') ? 'flagOn' : 'flag', cp.x, cp.y, { t })) continue; c.fillStyle = cp.on ? pal[1] : rgba(look.ink, 0.4); c.fillRect(sx(cp.x) - 2, sy(cp.y) - ts * 0.5, 3, ts); c.beginPath(); c.moveTo(sx(cp.x) + 1, sy(cp.y) - ts * 0.5); c.lineTo(sx(cp.x) + ts * 0.45, sy(cp.y) - ts * 0.35); c.lineTo(sx(cp.x) + 1, sy(cp.y) - ts * 0.2); c.fill(); }
      for (const k of s.coins) if (!k.got) { if (pic('coin', k.x, k.y, { t, key: Math.floor(k.x) })) continue; const bob = Math.sin(t * 4 + k.x) * ts * 0.06; c.fillStyle = pal[4] ?? '#ffd23f'; c.beginPath(); c.ellipse(sx(k.x), sy(k.y) + bob, ts * 0.22 * Math.abs(Math.cos(t * 2 + k.x)) + ts * 0.04, ts * 0.24, 0, 0, Math.PI * 2); c.fill(); }
      for (const e of s.enemies) if (e.alive) { if (pic('walker', e.x, e.y, { t, flip: e.vx < 0 })) continue; c.fillStyle = pal[1]; round(c, sx(e.x) - ts * 0.4, sy(e.y) - ts * 0.4, ts * 0.8, ts * 0.85, ts * 0.35); c.fill(); c.fillStyle = look.background; c.beginPath(); c.arc(sx(e.x) + Math.sign(e.vx) * ts * 0.15, sy(e.y) - ts * 0.1, ts * 0.1, 0, Math.PI * 2); c.fill(); }
      // the hero: standing, running, on the way up or on the way down
      if (pic('hero', s.x, s.y, { t, flip: s.facing < 0, state: !s.onGround ? (s.vy < 0 ? 'jump' : 'fall') : Math.abs(s.vx) > 0.3 ? 'run' : 'idle' })) return;
      const squash = s.onGround ? 1 : 1 + Math.min(0.2, Math.abs(s.vy) * 0.01);
      const pw = ts * 0.7 / squash, ph = ts * 0.9 * squash;
      c.fillStyle = pal[3] ?? pal[1]; if (look.glow) { c.shadowColor = c.fillStyle; c.shadowBlur = ts * look.glow * 1.25; }
      round(c, sx(s.x) - pw / 2, sy(s.y) + ts * 0.45 - ph, pw, ph, ts * 0.22); c.fill(); c.shadowBlur = 0;
      c.fillStyle = look.background; c.beginPath(); c.arc(sx(s.x) + s.facing * ts * 0.14, sy(s.y) - ts * 0.12, ts * 0.09, 0, Math.PI * 2); c.fill();
    };

    // ── the clock: the game steps at 1/60 s, drawn every frame ──
    let acc = 0;
    frame((dt) => {
      // a pad, where one is plugged in
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      if (live && pads.length && !skin) {
        const p = pads[0], dir = (p.axes[0] > 0.4 || p.buttons[15]?.pressed ? 1 : 0) - (p.axes[0] < -0.4 || p.buttons[14]?.pressed ? 1 : 0), jump = !!(p.buttons[0]?.pressed || p.buttons[12]?.pressed);
        const k = dir + ',' + jump; if (k !== padWas) { padWas = k; act('input', dir, jump); }
      } else if (pads.length && skin && sim.actions.includes('input')) {
        // a stick for the kits that are steered: the left stick (or the cross), A; a car: the triggers
        const p = pads[0], dz = (v) => (Math.abs(v) < 0.25 ? 0 : Math.round(v * 10) / 10);
        const ax = dz(p.axes[0] ?? 0) || (p.buttons[15]?.pressed ? 1 : p.buttons[14]?.pressed ? -1 : 0), ay = dz(p.axes[1] ?? 0) || (p.buttons[13]?.pressed ? 1 : p.buttons[12]?.pressed ? -1 : 0);
        const args = loaded.kit.name === 'racing' ? [ax, p.buttons[7]?.pressed || p.buttons[0]?.pressed ? 1 : p.buttons[6]?.pressed || p.buttons[1]?.pressed ? -1 : 0] : [ax, ay, !!p.buttons[0]?.pressed];
        const k = args.join(','); if (k !== padWas) { padWas = k; act('input', ...args); }
      }
      acc = Math.min(0.25, acc + dt);
      while (acc >= 1 / 60) { sim.step(1 / 60); acc -= 1 / 60; }
      const r = sim.report();
      if (live || r.won || r.lost) say(r);
      draw(dt);
      metrics.frames++;
      const now = performance.now();
      if (metrics.firstFrame == null) metrics.firstFrame = now - metrics.start;
      if (now - metrics.last >= 1000) { metrics.fps = Math.round((metrics.frames * 1000) / (now - metrics.last)); metrics.frames = 0; metrics.last = now; }
    });

    // ── what an agent may read and do (clarity mcp: clarity_games, clarity_read, clarity_act) ──
    const actionNames = [...sim.actions, 'restart', 'next'];
    root.__clarity_ai__ = {
      component: 'Game',
      readable: { state: () => sim.report(), level: () => li + 1, levels: () => loaded.levels.length, title: () => g.title, legal: () => (sim.legal ? sim.legal() : []) },
      snapshot: () => ({ state: sim.report(), level: li + 1, levels: loaded.levels.length, title: g.title }),
      read(name) { if (this.readable[name]) return this.readable[name](); throw new Error(`[Clarity AI] Game: "${name}" cannot be read (state, level, levels, title, legal)`); },
      actionable: Object.fromEntries(actionNames.map((n) => [n, (...a) => (n === 'restart' ? restart(false) : n === 'next' ? restart(true) : act(n, ...a))])),
      act(name, ...args) { if (this.actionable[name]) return this.actionable[name](...args); throw new Error(`[Clarity AI] Game: no action "${name}". Actions: ${actionNames.join(', ')}`); },
      params: Object.fromEntries(actionNames.map((n) => [n, { swap: ['x', 'y', 'dir'], move: ['dir'], press: ['x', 'y'], input: ['dir', 'jump'], ...(skin?.params ?? {}) }[n] ?? []])),
      docs: { swap: 'Swap a cell with its neighbour (dir: left, right, up, down)', move: 'Move the keeper or the gap (dir: left, right, up, down)', press: 'Press a light: it and its neighbours flip', input: 'Hold a direction (-1, 0, 1) and jump (true/false) until the next input', stop: 'Let go of everything', restart: 'Start this level again', next: 'Go to the next level', ...(skin?.docs ?? {}) },
      batch(fn) { return fn(this); },
      forbidden: [],
    };
    root.__clarityGame = { metrics: () => ({ ...metrics }), sim: () => sim, level: () => li, sound: () => ({ mood: sound.mood, muted: sound.muted, heard: [...sound.heard], running: !!sound.context && sound.context.state }) };
    onDispose(() => { root.__clarityGame = null; sound.close(); });
    say(sim.report());
    return root;
  }, 'Game');
}
