// @clarity-js/engine — from a pitch to a first game: the kit, the look, the feel and levels made by the seed of
// the pitch, each checked by a bot before it is kept (a level the planner cannot finish is made again, easier).

import { createRng } from '@ozsarman/clarityjs/sim';
import { create as createGrid, search } from './grid.js';
import { runBot } from './bots.js';
import { topdownLevel } from './topdown.js';
import { shmupLevel } from './shmup.js';
import { create as createRacing, trackPoints } from './racing.js';
import { create as createCards } from './cardboard.js';
import { exploreLevel } from './explore.js';
import { toppleLevel, stackLevel } from './physicstoy.js';

/**
 * Looks, as recipes: a palette, a background and an ink, and how a shape is finished — its corners (radius, a
 * share of its size), a glow, a gloss (the light along its top), an outline, a pattern (marble, hatch, bevel) and,
 * for 3D, how much the sides are shaded. A game.json's look can change any of them: { "style": "pastel",
 * "radius": 0.4, "glow": 0.2 }.
 */
export const LOOKS = {
  'paper-marbling': { palette: ['#1d3557', '#e63946', '#f1faee', '#a8dadc', '#457b9d', '#f4a261'], background: '#f6efe4', ink: '#1d3557', radius: 0.18, glow: 0, gloss: 0, outline: 0, pattern: 'marble', shade: 0.2 },
  pixel: { palette: ['#2b2d42', '#ef233c', '#8d99ae', '#edf2f4', '#ffb703', '#219ebc'], background: '#1b1c2b', ink: '#edf2f4', radius: 0, glow: 0, gloss: 0, outline: 0, pattern: 'bevel', shade: 0.3 },
  'neon-night': { palette: ['#0b0f2b', '#ff2e88', '#29f0ff', '#b8ff3c', '#ffd23f', '#9d4dff'], background: '#0b0f2b', ink: '#e6f7ff', radius: 0.18, glow: 0.4, gloss: 0, outline: 0, pattern: null, shade: 0.25 },
  'ink-sketch': { palette: ['#222222', '#c1121f', '#f5f0e6', '#6c757d', '#8a6d3b', '#3d5a80'], background: '#f5f0e6', ink: '#222222', radius: 0.18, glow: 0, gloss: 0, outline: 0.5, pattern: 'hatch', shade: 0.15 },
  'toy-plastic': { palette: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c'], background: '#fdf6e3', ink: '#2f2f2f', radius: 0.28, glow: 0, gloss: 0.35, outline: 0, pattern: null, shade: 0.2 },
  pastel: { palette: ['#cdb4db', '#ffc8dd', '#ffafcc', '#bde0fe', '#a2d2ff', '#caffbf'], background: '#fffaf5', ink: '#4a4e69', radius: 0.18, glow: 0, gloss: 0.35, outline: 0, pattern: null, shade: 0.15 },
  flat: { palette: ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#8ab17d'], background: '#f8f9fa', ink: '#264653', radius: 0.18, glow: 0, gloss: 0, outline: 0, pattern: null, shade: 0.2 },
  'low-poly-diorama': { palette: ['#3a5a40', '#e07a5f', '#f2cc8f', '#81b29a', '#f4f1de', '#3d405b'], background: '#bcd4e6', ink: '#24303f', radius: 0.08, glow: 0, gloss: 0.12, outline: 0, pattern: null, shade: 0.3 },
};

/** A game's look: its style's recipe with what game.json changes. */
export function lookOf(game) {
  const base = LOOKS[game?.look?.style] ?? LOOKS.flat, own = game?.look ?? {};
  const out = { ...base };
  for (const k of ['background', 'ink', 'pattern']) if (typeof own[k] === 'string' || own[k] === null) out[k] = own[k];
  for (const k of ['radius', 'glow', 'gloss', 'outline', 'shade']) if (typeof own[k] === 'number' && Number.isFinite(own[k])) out[k] = Math.max(0, Math.min(k === 'radius' ? 0.5 : 1, own[k]));
  out.palette = Array.isArray(own.palette) && own.palette.length ? own.palette : base.palette;
  return out;
}

const has = (text, words) => words.some((w) => text.includes(w));

/** What a pitch asks for, read from its words (English and Turkish). */
export function readPitch(pitch) {
  const t = ` ${String(pitch).toLowerCase()} `;
  let kit = 'puzzle-grid', goal = 'match';
  if (has(t, ['race', 'racing', 'racer', 'lap ', 'laps', 'circuit', 'drift', 'yarış', 'pist', 'rally', ' cars ', 'table track', 'go-kart'])) kit = 'racing';
  else if (has(t, ['shoot', 'shmup', 'bullet', 'spaceship', 'space ship', ' ships', 'starfighter', 'dodge glowing', 'vertical scroll', 'planes', 'nebula', 'squadron', 'fighter', 'nişancı', 'uzay gemisi', 'gemileriyle'])) kit = 'shmup';
  else if (has(t, ['card', 'deck', ' hand ', 'in a row', 'board game', 'tokens', 'tavla', 'kart oyunu', 'iskambil', 'dörtlü', 'duel'])) { kit = 'card-board'; goal = has(t, ['in a row', 'row of', 'tokens', 'board', 'dörtlü', 'sıra']) && !has(t, ['card', 'deck', 'kart']) ? 'line' : 'shed'; }
  else if (has(t, ['stack', 'topple', 'knock', 'catapult', 'throw', 'tower', 'devir', 'kule', 'fırlat', 'yığ', 'tumble'])) { kit = 'physics-toy'; goal = has(t, ['stack', 'build', 'kule kur', 'yığ', ' kur', 'high without']) ? 'stack' : 'topple'; }
  else if (has(t, ['explore', 'island', 'wander', 'scattered', 'stray', 'gather the', 'lost ', ' 3d', 'keşif', 'adada', 'ada ', 'kayıp'])) kit = 'explore-3d';
  else if (has(t, ['dungeon', 'top-down', 'top down', 'twin-stick', 'maze', 'labyrinth', 'room by room', 'cellar', 'crawl', 'zindan', 'labirent', 'mahzen'])) kit = 'top-down';
  else if (has(t, ['platform', 'jump', 'run ', 'runner', 'hop', 'leap', 'parkour', 'side-scroll', 'zıpla', 'koş', 'atla', 'rooftop', 'çatı'])) kit = 'platformer';
  if (kit === 'puzzle-grid') {
    if (has(t, ['push', 'crate', 'box', 'sokoban', 'warehouse', 'tray', 'kasa', 'kutu', 'it ', 'tepsi', 'depo'])) goal = 'push';
    else if (has(t, ['light', 'lantern', 'lamp', 'switch', 'candle', 'star', 'ışık', 'fener', 'lamba', 'mum', 'yıldız'])) goal = 'lights';
    else if (has(t, ['slide', 'tile', 'mosaic', 'sliding', 'kaydır', 'karo', 'mozaik', 'parça'])) goal = 'slide';
  }
  const style = has(t, ['marbl', 'ebru', 'ink tide', 'water colour', 'watercolor']) ? 'paper-marbling'
    : has(t, ['diorama', 'low-poly', 'low poly']) || (kit === 'explore-3d' && !has(t, ['neon', 'night', 'pixel', 'ink', 'pastel', 'toy', 'gece'])) ? 'low-poly-diorama'
    : has(t, ['neon', 'night', 'synth', 'cyber', 'gece']) ? 'neon-night'
    : has(t, ['pixel', 'retro', '8-bit', '16-bit', 'piksel']) ? 'pixel'
    : has(t, ['pastel', 'soft', 'cozy', 'cosy', 'yumuşak']) ? 'pastel'
    : has(t, ['ink', 'sketch', 'pencil', 'mürekkep', 'karakalem']) ? 'ink-sketch'
    : has(t, ['toy', 'plastic', 'candy', 'oyuncak', 'şeker', 'bright']) ? 'toy-plastic' : 'flat';
  const pace = has(t, ['calm', 'relax', 'zen', 'slow', 'sakin', 'huzur']) ? 'calm' : has(t, ['fast', 'frantic', 'speed', 'hızlı', 'rush']) ? 'fast' : 'steady';
  const phone = has(t, ['phone', 'mobile', 'one finger', 'tap', 'telefon', 'tek parmak', 'dokun']);
  const hard = has(t, ['hard', 'tough', 'challeng', 'zor', 'brutal']) ? 1 : pace === 'calm' ? -1 : 0;
  return { kit, goal, style, pace, phone, hard };
}

const STOP = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'onto', 'with', 'and', 'to', 'for', 'at', 'by', 'from', 'into', 'over', 'across', 'through', 'back', 'up', 'off', 'every', 'all', 'few', 'game', 'puzzle', 'platformer', 'short', 'little', 'small', 'calm', 'tiny', 'quiet', 'busy', 'hard', 'tough', 'fast', 'relaxing', 'zen', 'soft', 'colours', 'colors', 'kids', 'moves', 'place', 'deep', 'old', 'broken',
  'push', 'sort', 'switch', 'turn', 'slide', 'sliding', 'match', 'matching', 'hop', 'jump', 'run', 'runner', 'leaping', 'light', 'rebuild', 'collecting', 'art', 'retro', 'pixel', 'plastic', 'toy', 'pastel', 'neon', 'ink', 'sketch', 'ink-sketch', 'marbling',
  'race', 'racing', 'along', 'round', 'around', 'find', 'gather', 'bring', 'lost', 'stray', 'scattered', 'explore', 'knock', 'down', 'topple', 'stack', 'high', 'without', 'letting', 'fall', 'few', 'throws', 'four', 'row', 'careful', 'rival', 'quick', 'card', 'duel',
  'or', 'hand', 'number', 'colour', 'color', 'vertical', 'shoot-\'em-up', 'dodge', 'glowing', 'against', 'twin-stick', 'crawl', 'clear', 'room', 'drift', 'empty', 'your', 'first', 'colour', 'number', 'diorama', 'low-poly', 'cars', 'table', 'track', 'parcels', 'off',
  'bir', 've', 'ile', 'oyun', 'oyunu', 'bulmaca', 'kısa', 'tarzında', 'sakin', 'one', 'finger', 'phone']);
export function titleOf(pitch) {
  const words = String(pitch).replace(/[^\p{L}\p{N}\s'-]/gu, ' ').split(/\s+/).filter((w) => w && !STOP.has(w.toLowerCase()));
  const pick = words.slice(-3).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  if (pick.length === 3 && pick.join(' ').length > 26) pick.shift();
  if (!pick.length) {
    const tiny = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'for', 'to', 'and', 'with', 'bir', 've', 'ile']);
    const any = String(pitch).replace(/[^\p{L}\p{N}\s'-]/gu, ' ').split(/\s+/).filter((w) => w && !tiny.has(w.toLowerCase())).slice(0, 2);
    pick.push(...any.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()));
  }
  return (pick.join(' ') || 'Untitled').slice(0, 40);
}

// ─── levels ──────────────────────────────────────────────────────────────────

/** A platformer level by the seed: ground with gaps, ledges, coins, walkers and spikes, the door at the end. */
export function platformerLevel(rng, { length = 46, gaps = 3, walkers = 2, spikes = 2, ledges = 3, coins = 6, height = 9 } = {}) {
  const w = length, h = height, g = h - 1;
  const rows = Array.from({ length: h }, () => new Array(w).fill(' '));
  for (let x = 0; x < w; x++) rows[g][x] = '#';
  rows[g - 1][1] = '@';
  // things on the ground keep apart: a hazard every few tiles at most, with room to land between them
  const taken = [];
  const room = (x, wide) => x >= 6 && x + wide <= w - 6 && taken.every(([a, b]) => x + wide + 3 <= a || x >= b + 3);
  const place = (wide) => { for (let i = 0; i < 60; i++) { const x = rng.int(6, w - 6 - wide); if (room(x, wide)) { taken.push([x, x + wide]); return x; } } return null; };
  const gapAt = [];
  for (let i = 0; i < gaps; i++) { const wide = rng.int(2, 3), x = place(wide); if (x == null) continue; for (let k = 0; k < wide; k++) rows[g][x + k] = ' '; gapAt.push([x - 2, x + wide + 2]); }
  for (let i = 0; i < spikes; i++) { const x = place(1); if (x != null) rows[g - 1][x] = '^'; }
  for (let i = 0; i < walkers; i++) { const x = place(3); if (x != null) rows[g - 1][x + 1] = 'E'; }
  // ledges up high (three tiles over the ground, never over a gap: a ceiling there would cut every jump short)
  for (let i = 0; i < ledges; i++) {
    for (let tries = 0; tries < 20; tries++) {
      const len = rng.int(3, 5), x = rng.int(6, w - 8 - len), y = g - 3;
      if (gapAt.some(([a, b]) => x + len > a && x < b)) continue;
      if (rows[y].slice(x - 1, x + len + 1).some((c) => c !== ' ')) continue;
      for (let k = 0; k < len; k++) rows[y][x + k] = '-';
      rows[y - 1][x + Math.floor(len / 2)] = 'o';
      break;
    }
  }
  let placed = rows.flat().filter((c) => c === 'o').length;
  for (let i = 0; i < 80 && placed < coins; i++) { const x = rng.int(4, w - 4); if (rows[g - 1][x] === ' ' && rows[g][x] === '#' && rows[g - 2][x] === ' ') { rows[g - 2][x] = 'o'; placed++; } }
  const mid = Math.floor(w / 2);
  if (rows[g][mid] === '#' && rows[g - 1][mid] === ' ') rows[g - 1][mid] = 'C';
  for (let x = w - 4; x < w; x++) { rows[g][x] = '#'; if (rows[g - 1][x] !== ' ') rows[g - 1][x] = ' '; }
  rows[g - 1][w - 2] = 'D';
  return rows.map((r) => r.join(''));
}

/** A push level made backwards from its solution (so it can be solved): crates on marks, pulled away by the keeper. */
export function pushLevel(rng, options = {}) { return pushLevelWith(rng, options).map; }

/**
 * The same, with the moves of the way found to solve it; with `minMoves`, levels are made until one takes at
 * least that many (the longest found is kept). → { map, moves }
 */
export function pushLevelWith(rng, { w = 8, h = 7, crates = 2, walls = 4, pulls = 40, minMoves = 0, tries = 14 } = {}) {
  let best = null;
  for (let t = 0; t < (minMoves ? tries : 1); t++) {
    const map = pushOnce(rng, { w, h, crates, walls, pulls });
    if (!minMoves) return { map, moves: null };
    const sim = createGrid({ level: { goal: 'push', map, moves: 0 }, seed: 1 });
    const way = search(sim, { budget: 25000 });
    if (!way) continue;
    if (!best || way.length > best.moves) best = { map, moves: way.length };
    if (way.length >= minMoves) break;
  }
  return best ?? { map: pushOnce(rng, { w, h, crates, walls, pulls }), moves: null };
}

function pushOnce(rng, { w, h, crates, walls, pulls }) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const wall = (x, y) => x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1;
    const cells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push(wall(x, y) ? '#' : ' ');
    for (let i = 0; i < walls; i++) { const x = rng.int(2, w - 3), y = rng.int(2, h - 3); cells[y * w + x] = '#'; }
    const open = cells.map((c, i) => (c === ' ' ? i : -1)).filter((i) => i >= 0);
    if (open.length < crates * 3 + 2) continue;
    rng.shuffle(open);
    const marks = open.slice(0, crates), boxes = [...marks];
    let player = open[crates];
    const dirs = [1, -1, w, -w];
    let moved = 0;
    for (let i = 0; i < pulls * 4 && moved < pulls; i++) {
      const d = rng.pick(dirs), to = player + d;
      if (cells[to] === '#' || boxes.includes(to)) continue;
      const behind = player - d, bi = boxes.indexOf(behind);
      if (bi >= 0 && rng.chance(0.7)) { boxes[bi] = player; moved++; }
      player = to;
    }
    if (boxes.some((b) => marks.includes(b))) continue;       // every crate off its mark: each is a job
    const out = cells.slice();
    for (const m of marks) out[m] = '.';
    for (const b of boxes) out[b] = out[b] === '.' ? '*' : '$';
    out[player] = out[player] === '.' ? '+' : '@';
    const rows = []; for (let y = 0; y < h; y++) rows.push(out.slice(y * w, (y + 1) * w).join(''));
    return rows;
  }
  return ['#######', '#     #', '# $.  #', '#  @  #', '#######'];
}

/** Three levels of a kit and goal, harder one after another. */
export function levelsFor({ kit, goal, hard = 0 }, rng) {
  const d = (n) => Math.max(0, n + hard);
  const L = (i, o) => ({ id: `l${i + 1}`, ...o });
  if (kit === 'top-down') return [0, 1, 2].map((i) => L(i, { map: topdownLevel(rng.fork('l' + i), { rooms: 3 + i + (i > 1 ? 1 : 0), chasers: 1 + d(i) + i, sentries: d(i - 1), gems: 2 + i, locked: i > 0 }), time: 40 + i * 20 }));
  if (kit === 'shmup') return [0, 1, 2].map((i) => L(i, shmupLevel(rng.fork('l' + i), { length: 24 + i * 10, density: 0.9 + i * 0.2 + hard * 0.1, fire: 0.32 + i * 0.15 + hard * 0.1, bossHp: 40 + i * 25, pattern: ['ring', 'fan', 'spiral'][i] })));
  if (kit === 'racing') return [0, 1, 2].map((i) => tuneRace(L(i, { track: trackPoints(rng.fork('l' + i), { points: 8 + i * 2, radius: 50 + i * 10, wobble: 0.3 + i * 0.1 }), width: 10 - i, laps: i < 2 ? 2 : 3, rivals: 3, place: [3, 2, 1][i], rivalPace: 0.8 }), hard));
  if (kit === 'card-board') {
    if (goal === 'line') return [0, 1, 2].map((i) => L(i, { goal, size: i ? [7, 6] : [6, 5], inRow: 4, rival: Math.max(0, Math.min(3, i + 1 + hard)) }));
    return [0, 1, 2].map((i) => tuneShed(L(i, { goal: 'shed', colors: 4, ranks: 6 + i, hand: 5 + i, rivals: 1, rival: Math.max(0, Math.min(2, i + hard)), wilds: 2, extra: 0 })));
  }
  if (kit === 'explore-3d') return [0, 1, 2].map((i) => L(i, exploreLevel(rng.fork('l' + i), { size: 24 + i * 6, items: 2 + i, trees: 25 + i * 15, rocks: 8 + i * 4, npcs: 1, fog: Math.max(4, 7 - i - Math.max(0, hard)) })));
  if (kit === 'physics-toy') {
    if (goal === 'stack') return [0, 1, 2].map((i) => L(i, stackLevel(rng.fork('l' + i), { pieces: 4 + i * 2, platform: 3 - i * 0.4 })));
    return [0, 1, 2].map((i) => L(i, toppleLevel(rng.fork('l' + i), [{ floors: 2, towers: 1, shots: 2, distance: 12 }, { floors: 2, towers: 2, shots: 3, distance: 13 }, { floors: 3, towers: 1, shots: 3, distance: 14 }][i])));
  }
  if (kit === 'platformer') {
    return [0, 1, 2].map((i) => ({ id: `l${i + 1}`, map: platformerLevel(rng.fork('l' + i), { length: 34 + i * 12, gaps: 1 + d(i), walkers: d(i), spikes: d(i), ledges: 2 + i, coins: 4 + i * 2 }) }));
  }
  if (goal === 'push') return [0, 1, 2].map((i) => {
    const made = pushLevelWith(rng.fork('l' + i), { w: 7 + i, h: 6 + (i > 1 ? 1 : 0), crates: 1 + Math.min(2, d(i)), walls: 2 + i, pulls: 24 + i * 16, minMoves: 8 + i * 6 + hard * 4 });
    return { id: `l${i + 1}`, goal, map: made.map, moves: made.moves ? Math.max(20, Math.ceil(made.moves * 2.5)) : 60 };
  });
  if (goal === 'lights') return [0, 1, 2].map((i) => ({ id: `l${i + 1}`, goal, size: [4 + Math.min(2, i), 4 + Math.min(2, i)], presses: 3 + d(i) * 2 }));
  if (goal === 'slide') return [0, 1, 2].map((i) => ({ id: `l${i + 1}`, goal, size: i < 2 ? [3, 3] : [4, 4], shuffle: [16, 28, 26][i] + hard * 6 }));
  return [0, 1, 2].map((i) => tuneMatch({ id: `l${i + 1}`, goal: 'match', size: [6 + Math.min(2, i), 6 + Math.min(2, i)], colors: 4 + Math.min(2, d(i)), moves: 18 - i * 2 }, hard));
}

/**
 * A match level's target, by playing it: above what random swaps reach, within what the planner reaches three
 * games in four (a calm pitch asks for less, a hard one for more).
 */
export function tuneMatch(level, hard = 0) {
  const scores = (bot) => [1, 2, 3, 4, 5, 6].map((seed) => runBot((sd) => createGrid({ level: { ...level, target: 0 }, seed: sd }), { bot, seed, turns: level.moves }).score).sort((a, b) => a - b);
  // what a person reaches: the greedy bot (one move ahead) for a calm or a usual game, the planner for a hard one;
  // never so low that random moves get there
  const rand = scores('random'), ahead = hard > 0 ? scores('planner') : scores('greedy');
  const floor = rand[Math.floor(rand.length * 0.8)] * 1.15, ceil = ahead[Math.floor(ahead.length * (hard > 0 ? 0.3 : hard < 0 ? 0.25 : 0.5))];
  const target = Math.max(50, Math.round(Math.min(ceil, Math.max(floor, ceil * 0.9)) / 10) * 10);
  return { ...level, target };
}

/** A race's rivals as fast as they can be while a careful driver still finishes where it must, most times. */
export function tuneRace(level, hard = 0) {
  const rate = (pace) => { let won = 0; for (let seed = 1; seed <= 4; seed++) if (runBot((sd) => createRacing({ game: {}, level: { ...level, rivalPace: pace }, seed: sd }), { bot: 'planner', seed, seconds: 400 }).won) won++; return won / 4; };
  let lo = 0.5, hi = 1.05;
  if (rate(lo) < 1) return { ...level, rivalPace: 0.45 };
  for (let k = 0; k < 6; k++) { const mid = (lo + hi) / 2; if (rate(mid) >= 1) lo = mid; else hi = mid; }
  return { ...level, rivalPace: Math.round(lo * (hard > 0 ? 0.99 : hard < 0 ? 0.9 : 0.95) * 100) / 100 };
}

/** A card game's rivals start with more cards until the planner wins four games in five. */
export function tuneShed(level) {
  for (let extra = 0; extra <= 4; extra++) {
    let won = 0;
    for (let seed = 1; seed <= 24; seed++) if (runBot((sd) => createCards({ game: {}, level: { ...level, extra }, seed: sd }), { bot: 'planner', seed, turns: 300 }).won) won++;
    if (won / 24 >= 0.85) return { ...level, extra };
  }
  return { ...level, rival: 0, extra: 4 };
}

/**
 * A first game from a pitch. → { game, rules } (rules: the text of rules.js).
 * @param {{ pitch: string, kit?: string, goal?: string, style?: string }} options
 */
const CAMERA = { platformer: 'side', 'physics-toy': 'side', 'explore-3d': 'diorama', racing: 'follow', shmup: 'top' };
const INPUT = { platformer: ['keys', 'touch', 'pad'], 'top-down': ['keys', 'touch', 'pad'], shmup: ['keys', 'drag', 'pad'], racing: ['keys', 'touch', 'pad'], 'explore-3d': ['keys', 'touch', 'pad'], 'card-board': ['tap', 'keys'], 'physics-toy': ['drag', 'keys'] };

export function newGame({ pitch, kit, goal, style } = {}) {
  if (!pitch || !String(pitch).trim()) throw new Error('newGame needs a pitch: one sentence of what the game is');
  const read = readPitch(pitch);
  const k = kit ?? read.kit, st = style ?? read.style;
  const goals = { 'puzzle-grid': ['match', 'push', 'lights', 'slide'], 'card-board': ['shed', 'line'], 'physics-toy': ['topple', 'stack'] }[k];
  const g = goals ? (goal ?? (goals.includes(read.goal) ? read.goal : goals[0])) : undefined;
  const rng = createRng('pitch/' + pitch);
  const look = LOOKS[st] ?? LOOKS.flat;
  const game = {
    engine: 1,
    title: titleOf(pitch),
    pitch: String(pitch),
    kit: k,
    look: { style: st, palette: look.palette.slice(0, 5), camera: CAMERA[k] ?? 'top' },
    feel: { pace: read.pace, input: INPUT[k] ?? ['tap', 'arrows'], device: read.phone ? 'phone-first' : 'any' },
    rules: 'rules.js',
    ...(k === 'platformer' ? { settings: { lives: read.hard > 0 ? 3 : 5, speed: read.pace === 'fast' ? 9 : read.pace === 'calm' ? 6 : 7 } } : {}),
    levels: levelsFor({ kit: k, goal: g, hard: read.hard }, rng),
    sound: { music: read.hard > 0 || k === 'shmup' || k === 'racing' ? 'tense' : read.pace === 'calm' || k === 'explore-3d' ? 'calm' : 'playful', sfx: true, volume: 0.6 },
    checks: { bots: ['random', 'greedy', 'planner'], finish: '>= 0.7' },
  };
  const rules = `// The rules of "${game.title}": the ${k} kit's, and what you change here. Every hook is optional.
// setup(state, ctx, level), step(state, dt, ctx), actions: { name(state, ctx, ...args) }, won(state), lost(state), score(state)
// ctx: { rng (the seeded chance: rng(), rng.int(n), rng.pick(list)), emit(event), t }. Keep it plain data: no DOM, no Math.random.
export default {
}
`;
  return { game, rules };
}
