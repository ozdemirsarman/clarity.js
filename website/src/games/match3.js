// Match-3 — built with Clarity.js. Showcases FINE-GRAINED REACTIVITY:
// each cell's colour is a signal, and a per-cell effect updates only that one
// DOM node. Swapping/clearing touches just the cells that changed — no diffing,
// no full re-render.
import { signal, effect } from '@ozsarman/clarityjs/runtime';

const N = 8, COLORS = 6;
const PALETTE = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ec4899'];
const idx = (r, c) => r * N + c;
const rnd = () => Math.floor(Math.random() * COLORS);

export function mountMatch3(host) {
  host.innerHTML = '';
  host.classList.add('game', 'game--match3');

  const wrap = el('div', 'm3-wrap');
  const hud = el('div', 'game-hud');
  const grid = el('div', 'm3-grid');
  grid.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
  const moves = el('button', 'btn btn-ghost');
  moves.textContent = 'Shuffle';
  wrap.append(hud, grid, moves);
  host.append(wrap);

  const score = signal(0);
  const cells = [];   // signals (colour int)
  const els = [];     // DOM nodes
  const disposers = [];
  let selected = -1;

  // HUD — reactive
  disposers.push(effect(() => { hud.textContent = 'Score ' + score.get(); }));

  // Build grid: one signal + one effect per cell (fine-grained).
  for (let i = 0; i < N * N; i++) {
    const s = signal(rnd());
    const node = el('button', 'm3-cell');
    cells.push(s); els.push(node);
    disposers.push(effect(() => {
      const v = s.get();
      node.style.background = v < 0 ? 'transparent' : PALETTE[v];
    }));
    node.addEventListener('click', () => onClick(i));
    grid.append(node);
  }

  settle(); // clear any initial matches without scoring
  score.set(0);

  function onClick(i) {
    if (selected === -1) { select(i); return; }
    if (selected === i) { deselect(); return; }
    if (adjacent(selected, i)) {
      const a = selected; deselect();
      trySwap(a, i);
    } else { deselect(); select(i); }
  }
  function select(i) { selected = i; els[i].classList.add('m3-sel'); }
  function deselect() { if (selected >= 0) els[selected].classList.remove('m3-sel'); selected = -1; }
  function adjacent(a, b) {
    const ra = a / N | 0, ca = a % N, rb = b / N | 0, cb = b % N;
    return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
  }

  function trySwap(a, b) {
    swap(a, b);
    if (findMatches(snapshot()).size === 0) { swap(a, b); }  // no match → revert
    else resolve();
  }
  function swap(a, b) { const t = cells[a].get(); cells[a].set(cells[b].get()); cells[b].set(t); }
  function snapshot() { return cells.map(s => s.get()); }

  function resolve() {
    let cleared = 0;
    while (true) {
      const vals = snapshot();
      const m = findMatches(vals);
      if (m.size === 0) break;
      cleared += m.size;
      collapse(vals, m);
      commit(vals);
    }
    if (cleared) score.set(score.get() + cleared * 10);
  }
  function settle() { // like resolve but no scoring (initial board)
    while (true) {
      const vals = snapshot();
      const m = findMatches(vals);
      if (m.size === 0) break;
      collapse(vals, m);
      commit(vals);
    }
  }
  function collapse(vals, matched) {
    for (const i of matched) vals[i] = -1;
    for (let c = 0; c < N; c++) {
      const stack = [];
      for (let r = N - 1; r >= 0; r--) { const v = vals[idx(r, c)]; if (v !== -1) stack.push(v); }
      for (let r = N - 1, k = 0; r >= 0; r--, k++) vals[idx(r, c)] = k < stack.length ? stack[k] : rnd();
    }
  }
  function commit(vals) { for (let i = 0; i < vals.length; i++) if (cells[i].get() !== vals[i]) cells[i].set(vals[i]); }

  moves.addEventListener('click', () => { for (const s of cells) s.set(rnd()); settle(); });

  return {
    destroy() { disposers.forEach(d => { try { d(); } catch {} }); host.innerHTML = ''; },
  };
}

// Find all indices that are part of a horizontal or vertical run of 3+.
function findMatches(vals) {
  const m = new Set();
  for (let r = 0; r < N; r++) {
    let run = 1;
    for (let c = 1; c <= N; c++) {
      const same = c < N && vals[idx(r, c)] === vals[idx(r, c - 1)] && vals[idx(r, c)] >= 0;
      if (same) run++;
      else { if (run >= 3) for (let k = 0; k < run; k++) m.add(idx(r, c - 1 - k)); run = 1; }
    }
  }
  for (let c = 0; c < N; c++) {
    let run = 1;
    for (let r = 1; r <= N; r++) {
      const same = r < N && vals[idx(r, c)] === vals[idx(r - 1, c)] && vals[idx(r, c)] >= 0;
      if (same) run++;
      else { if (run >= 3) for (let k = 0; k < run; k++) m.add(idx(r - 1 - k, c)); run = 1; }
    }
  }
  return m;
}

function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }

export { findMatches, N };
