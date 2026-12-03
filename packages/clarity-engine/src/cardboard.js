// @clarity-js/engine — the card-and-board kit: turns, a hand or a board, and a rival that thinks.
//
// Two rule sets (a level's `goal`):
//   shed   a deck of `colors` × numbers 1 … `ranks` (twice each). Play a card of the top card's colour or number,
//          or draw one. The first to empty their hand wins. Wilds (`wilds` of them) go on anything and name a
//          colour. Rivals: `rivals` of them, `rival` 0 (plays any card) … 2 (keeps its options, plays wilds late).
//   line   a board `size` [columns, rows]; drop a token into a column; `inRow` in a row (across, up, or slanting)
//          wins. The rival looks `rival` moves ahead (0: anywhere it can, 1, 2, 3 …). A full board is a draw: lost.
//
// Turn by turn: play(i[, color]), draw() for shed; drop(column) for line. The rivals answer at once.

import { createSim } from '@ozsarman/clarityjs/sim';
import { clamp, settingsFor, hooked } from './common.js';

export const kit = {
  name: 'card-board',
  title: 'Cards and boards',
  describe: 'Turns, a hand of cards or a board of tokens, and a rival that thinks: shed your hand first, or line up your tokens first.',
  goals: ['shed', 'line'],
  settings: {},
  level: {
    shed: { colors: 4, ranks: 8, hand: 6, rivals: 1, rival: 1, wilds: 2 },
    line: { size: [7, 6], inRow: 4, rival: 2 },
  },
  examples: ['A card game of sea charts: match the colour or the number, empty your hand first', 'Four in a row with lanterns against a careful rival', 'A quick card duel in a tea house'],
  input: ['tap', 'keys'],
  continuous: false,
};

// ─── shed ────────────────────────────────────────────────────────────────────

function deal(level, rng) {
  const colors = clamp(level.colors ?? 4, 2, 6), ranks = clamp(level.ranks ?? 8, 3, 12);
  const deck = [];
  for (let c = 0; c < colors; c++) for (let r = 1; r <= ranks; r++) deck.push({ c, r }, { c, r });
  for (let i = 0; i < clamp(level.wilds ?? 2, 0, 8); i++) deck.push({ c: -1, r: 0 });
  rng.shuffle(deck);
  const hand = clamp(level.hand ?? 6, 2, 12), rivals = clamp(level.rivals ?? 1, 1, 3);
  const hands = Array.from({ length: rivals + 1 }, (_, p) => deck.splice(0, hand + (p > 0 ? clamp(level.extra ?? 0, -3, 4) : 0)));
  let top = deck.findIndex((k) => k.c >= 0);
  const pile = [deck.splice(top, 1)[0]];
  return { colors, ranks, deck, hands, pile, color: pile[0].c, turn: 0, rival: clamp(level.rival ?? 1, 0, 2), passes: 0 };
}

const fits = (g, k) => k.c < 0 || k.c === g.color || k.r === g.pile[g.pile.length - 1].r;

function drawCard(g, rng) {
  if (!g.deck.length) { const keep = g.pile.pop(); g.deck = rng.shuffle(g.pile); g.pile = [keep]; }
  return g.deck.pop() ?? null;
}

/** A rival's turn: by its level, the card it plays (or a draw). */
function rivalShed(g, p, rng) {
  const hand = g.hands[p], ok = hand.map((k, i) => (fits(g, k) ? i : -1)).filter((i) => i >= 0);
  if (!ok.length) { const k = drawCard(g, rng); if (k) { hand.push(k); if (fits(g, k) && g.rival > 0) return playShed(g, p, hand.length - 1, mostColor(hand, g)); } return null; }
  let i = g.rival === 0 ? rng.pick(ok) : bestShed(g, hand, ok, g.rival);
  return playShed(g, p, i, mostColor(hand, g));
}

function mostColor(hand, g) { const n = new Array(g.colors).fill(0); for (const k of hand) if (k.c >= 0) n[k.c]++; return n.indexOf(Math.max(...n)); }

/** The card that keeps most options: one of the colour held most, wilds last (level 2 also saves them). */
function bestShed(g, hand, ok, level) {
  const n = new Array(g.colors).fill(0); for (const k of hand) if (k.c >= 0) n[k.c]++;
  let best = ok[0], bv = -Infinity;
  for (const i of ok) {
    const k = hand[i];
    let v = k.c < 0 ? (level >= 2 ? -5 : -1) : n[k.c] + (hand.some((o, j) => j !== i && o.r === k.r) ? 0.5 : 0) + k.r * 0.01;
    if (v > bv) { bv = v; best = i; }
  }
  return best;
}

function playShed(g, p, i, color) {
  const [k] = g.hands[p].splice(i, 1);
  g.pile.push(k);
  g.color = k.c < 0 ? clamp(color ?? 0, 0, g.colors - 1) : k.c;
  return k;
}

// ─── line ────────────────────────────────────────────────────────────────────

function lineSetup(level) {
  const [w, h] = level.size ?? [7, 6];
  return { w: clamp(w, 4, 10), h: clamp(h, 4, 10), inRow: clamp(level.inRow ?? 4, 3, 6), cells: new Array(clamp(w, 4, 10) * clamp(h, 4, 10)).fill(0), rival: clamp(level.rival ?? 2, 0, 5), last: -1 };
}

const colFree = (b, x) => b.cells[x] === 0;
function dropIn(b, x, who) { for (let y = b.h - 1; y >= 0; y--) if (b.cells[y * b.w + x] === 0) { b.cells[y * b.w + x] = who; b.last = y * b.w + x; return y; } return -1; }
function undrop(b, x) { for (let y = 0; y < b.h; y++) if (b.cells[y * b.w + x] !== 0) { b.cells[y * b.w + x] = 0; return; } }

function winner(b) {
  const { w, h, cells, inRow } = b;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = cells[y * w + x]; if (!v) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      let k = 1; while (k < inRow) { const nx = x + dx * k, ny = y + dy * k; if (nx < 0 || ny < 0 || nx >= w || ny >= h || cells[ny * w + nx] !== v) break; k++; }
      if (k >= inRow) return v;
    }
  }
  return cells.every((v) => v) ? 3 : 0;
}

/** How good the board is for `who`: open runs of two and three, weighted, minus the other side's. */
function judge(b, who) {
  const { w, h, cells, inRow } = b; let score = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    let mine = 0, theirs = 0, ok = true;
    for (let k = 0; k < inRow; k++) { const nx = x + dx * k, ny = y + dy * k; if (nx < 0 || ny < 0 || nx >= w || ny >= h) { ok = false; break; } const v = cells[ny * w + nx]; if (v === who) mine++; else if (v) theirs++; }
    if (!ok || (mine && theirs)) continue;
    score += [0, 1, 6, 40, 400, 4000][mine] - [0, 1, 7, 50, 500, 5000][theirs];
  }
  for (let y = 0; y < h; y++) if (cells[y * w + (w >> 1)] === who) score += 3;
  return score;
}

/** Look `depth` moves ahead (alpha-beta), centre columns first. → { col, v } */
function minimax(b, depth, who, alpha = -Infinity, beta = Infinity) {
  const win = winner(b), other = who === 1 ? 2 : 1;
  if (win === who) return { v: 1e6 + depth }; if (win === other) return { v: -1e6 - depth }; if (win === 3) return { v: 0 };
  if (depth === 0) return { v: judge(b, who) };
  const order = [...Array(b.w).keys()].sort((a, c) => Math.abs(a - (b.w - 1) / 2) - Math.abs(c - (b.w - 1) / 2));
  let best = { col: order.find((x) => colFree(b, x)) ?? 0, v: -Infinity };
  for (const x of order) {
    if (!colFree(b, x)) continue;
    dropIn(b, x, who);
    const v = -minimax(b, depth - 1, other, -beta, -alpha).v;
    undrop(b, x);
    if (v > best.v) best = { col: x, v };
    alpha = Math.max(alpha, v); if (alpha >= beta) break;
  }
  return best;
}

function rivalLine(b, rng) {
  const free = [...Array(b.w).keys()].filter((x) => colFree(b, x));
  if (!free.length) return -1;
  let x = rng.pick(free);
  if (b.rival > 0) {
    // the best moves by its look ahead; among those about as good, one by chance (so games differ)
    const scored = free.map((c) => { dropIn(b, c, 2); const v = winner(b) === 2 ? 1e7 : -minimax(b, b.rival - 1, 1).v; undrop(b, c); return { c, v }; });
    const top = Math.max(...scored.map((m) => m.v));
    x = rng.pick(scored.filter((m) => m.v >= top - Math.max(5, Math.abs(top) * 0.05)).map((m) => m.c));
  }
  dropIn(b, x, 2);
  return x;
}

// ─── the game ────────────────────────────────────────────────────────────────

function setup(level, rng) {
  const goal = level.goal ?? 'shed';
  const base = { ...kit.level[goal], ...level };
  const s = { goal, won: false, lost: false, used: 0, score: 0, t: 0, deaths: [] };
  if (goal === 'line') Object.assign(s, { board: lineSetup(base) });
  else Object.assign(s, { cards: deal(base, rng) });
  return s;
}

function end(s, ctx) {
  if (s.goal === 'line') {
    const w = winner(s.board);
    if (w === 1) { s.won = true; s.score = 1000 - s.used * 20; ctx.emit({ type: 'won' }); }
    else if (w === 2) { s.lost = true; ctx.emit({ type: 'lost', why: 'rival' }); }
    else if (w === 3) { s.lost = true; ctx.emit({ type: 'lost', why: 'draw' }); }
    return;
  }
  const g = s.cards;
  if (!g.hands[0].length) { s.won = true; s.score = 1000 - s.used * 10 + g.hands.slice(1).reduce((n, h) => n + h.length * 20, 0); ctx.emit({ type: 'won' }); }
  else if (g.hands.slice(1).some((h) => !h.length)) { s.lost = true; ctx.emit({ type: 'lost', why: 'rival' }); }
  else if (g.passes > 12) { s.lost = true; ctx.emit({ type: 'lost', why: 'stuck' }); }
}

function rivalsAnswer(s, ctx) {
  if (s.won || s.lost) return;
  if (s.goal === 'line') { const x = rivalLine(s.board, ctx.rng); ctx.emit({ type: 'rival', col: x }); end(s, ctx); return; }
  const g = s.cards;
  for (let p = 1; p < g.hands.length && !s.won && !s.lost; p++) {
    const k = rivalShed(g, p, ctx.rng);
    g.passes = k ? 0 : g.passes + 1;
    ctx.emit({ type: 'rival', player: p, card: k });
    end(s, ctx);
  }
}

const ACTIONS = {
  /** shed: play the i-th card of your hand (a wild names a colour). */
  play(s, ctx, i, color) {
    if (s.goal !== 'shed' || s.won || s.lost) return false;
    const g = s.cards, k = g.hands[0][i];
    if (!k || !fits(g, k)) return false;
    playShed(g, 0, i, color ?? mostColor(g.hands[0].filter((_, j) => j !== i), g));
    s.used++; g.passes = 0; ctx.emit({ type: 'play', card: k });
    end(s, ctx); rivalsAnswer(s, ctx);
    return true;
  },
  /** shed: draw a card (and the turn passes). */
  draw(s, ctx) {
    if (s.goal !== 'shed' || s.won || s.lost) return false;
    const k = drawCard(s.cards, ctx.rng); if (k) s.cards.hands[0].push(k);
    s.used++; s.cards.passes++; ctx.emit({ type: 'draw' });
    rivalsAnswer(s, ctx);
    return true;
  },
  /** line: drop a token into a column (0 is the left). */
  drop(s, ctx, col) {
    if (s.goal !== 'line' || s.won || s.lost) return false;
    const b = s.board, x = Math.round(col);
    if (x < 0 || x >= b.w || !colFree(b, x)) return false;
    dropIn(b, x, 1); s.used++; ctx.emit({ type: 'drop', col: x });
    end(s, ctx); rivalsAnswer(s, ctx);
    return true;
  },
};

function legal(s) {
  if (s.won || s.lost) return [];
  if (s.goal === 'line') return [...Array(s.board.w).keys()].filter((x) => colFree(s.board, x)).map((x) => ({ act: 'drop', args: [x] }));
  const g = s.cards, out = g.hands[0].map((k, i) => (fits(g, k) ? { act: 'play', args: [i] } : null)).filter(Boolean);
  return [...out, { act: 'draw', args: [] }];
}

function value(s) {
  if (s.won) return 1e6 - s.used;
  if (s.lost) return -1e6;
  if (s.goal === 'line') return judge(s.board, 1);
  const g = s.cards; return -g.hands[0].length * 10 + Math.min(...g.hands.slice(1).map((h) => h.length)) * 4;
}

export const bots = {
  random(sim, rng) { const l = sim.legal(); return l.length ? rng.pick(l) : null; },
  greedy(sim, rng) {
    const s = sim.state;
    if (s.goal === 'line') { const b = s.board; const free = [...Array(b.w).keys()].filter((x) => colFree(b, x)); let best = free[0], bv = -Infinity; for (const x of free) { dropIn(b, x, 1); const v = winner(b) === 1 ? 1e9 : judge(b, 1); undrop(b, x); if (v > bv) { bv = v; best = x; } } return { act: 'drop', args: [best] }; }
    const g = s.cards, ok = g.hands[0].map((k, i) => (fits(g, k) ? i : -1)).filter((i) => i >= 0);
    return ok.length ? { act: 'play', args: [ok[0]] } : { act: 'draw', args: [] };
  },
  planner(sim) {
    const s = sim.state;
    if (s.goal === 'line') return { act: 'drop', args: [minimax(s.board, Math.max(5, s.board.rival + 3), 1).col] };
    const g = s.cards, hand = g.hands[0], ok = hand.map((k, i) => (fits(g, k) ? i : -1)).filter((i) => i >= 0);
    if (!ok.length) return { act: 'draw', args: [] };
    if (ok.length === 1 && hand[ok[0]].c >= 0) return { act: 'play', args: [ok[0]] };
    // each card it could play (a wild once for each colour), played out a few times to the end by both sides
    // with the deck shuffled anew each time: the move that wins most
    const cands = [];
    for (const i of ok) { if (hand[i].c < 0) for (let c = 0; c < g.colors; c++) cands.push([i, c]); else cands.push([i, hand[i].c]); }
    let best = -Infinity, pick = cands[0];
    for (const m of cands) {
      let v = 0;
      for (let k = 0; k < 6; k++) {
        const snap = sim.snapshot(), n = sim.log.length;
        sim.rng.state = (snap.rng ^ Math.imul(k + 1, 0x9E3779B1)) | 0;
        sim.act('play', ...m);
        for (let turn = 0; turn < 60 && !sim.state.won && !sim.state.lost; turn++) {
          const gg = sim.state.cards, hh = gg.hands[0], oo = hh.map((c, j) => (fits(gg, c) ? j : -1)).filter((j) => j >= 0);
          if (oo.length) { const j = bestShed(gg, hh, oo, 2); sim.act('play', j, mostColor(hh.filter((_, q) => q !== j), gg)); } else sim.act('draw');
        }
        v += sim.state.won ? 1 : sim.state.lost ? 0 : 0.5;
        v -= sim.state.cards.hands[0].length * 0.001;
        sim.restore(snap); sim.log.length = n;
      }
      if (v > best) { best = v; pick = m; }
    }
    return { act: 'play', args: pick };
  },
};

export function create({ game, level, seed = 1, hooks = {} }) {
  const h = hooked(hooks, ACTIONS);
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setup(level, ctx.rng); hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => { s.t += dt; hooks.step?.(s, dt, ctx); h.end(s, ctx); },
    actions: h.actions,
    report: (s) => {
      const r = { goal: s.goal, won: s.won, lost: s.lost, used: s.used, score: hooks.score ? hooks.score(s) : s.score };
      if (s.goal === 'line') Object.assign(r, { w: s.board.w, h: s.board.h, cells: [...s.board.cells], inRow: s.board.inRow, last: s.board.last });
      else Object.assign(r, { hand: s.cards.hands[0].map((k) => ({ ...k })), rivals: s.cards.hands.slice(1).map((x) => x.length), top: { ...s.cards.pile[s.cards.pile.length - 1] }, color: s.cards.color, colors: s.cards.colors, deck: s.cards.deck.length });
      return r;
    },
  });
  sim.kit = kit; sim.bots = bots;
  sim.legal = () => (hooks.legal ? hooks.legal(sim.state) : legal(sim.state));
  sim.value = () => (hooks.value ? hooks.value(sim.state) : value(sim.state));
  void settingsFor;
  return sim;
}

/** Easier versions of a level, the smallest change first (for play()'s fixes). */
export function easier(lv) {
  const out = [];
  if ((lv.goal ?? 'shed') === 'line') { for (const r of [1, 2]) if ((lv.rival ?? 2) - r >= 0) out.push({ change: { rival: (lv.rival ?? 2) - r }, say: `the rival looks ${(lv.rival ?? 2) - r} moves ahead` }); return out; }
  for (const e of [1, 2, 3]) out.push({ change: { extra: (lv.extra ?? 0) + e }, say: `rivals start with ${(lv.extra ?? 0) + e} cards more` });
  if ((lv.rival ?? 1) > 0) out.push({ change: { rival: (lv.rival ?? 1) - 1 }, say: `a rival of level ${(lv.rival ?? 1) - 1}` });
  return out;
}
export function harder(lv) {
  if ((lv.goal ?? 'shed') === 'line') return (lv.rival ?? 2) < 5 ? [{ change: { rival: (lv.rival ?? 2) + 1 }, say: `the rival looks ${(lv.rival ?? 2) + 1} moves ahead` }] : [];
  const out = [];
  if ((lv.extra ?? 0) > -3) out.push({ change: { extra: (lv.extra ?? 0) - 1 }, say: `rivals start with ${(lv.extra ?? 0) - 1} cards more` });
  if ((lv.rival ?? 1) < 2) out.push({ change: { rival: (lv.rival ?? 1) + 1 }, say: `a rival of level ${(lv.rival ?? 1) + 1}` });
  return out;
}
