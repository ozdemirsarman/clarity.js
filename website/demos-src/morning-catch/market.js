// Morning Catch: a Hong Kong wet market before the city wakes, drawn live by Clarity.js's own
// renderer (@clarity-js/gl). Everything is made of blocks by this file: no model, no texture, no
// picture is loaded. The stalls stand still in one world of voxels; the people, the lobsters,
// the fish in the tanks and the cat are small shapes of boxes that move. The picture is drawn
// small and shown large, through a pass that keeps it to one palette: pixel art, worked out
// every frame.

import { createRenderer, createLights, Node, Camera, Geometry, standard, basic, createVoxels, createLens, lensPass, LENS_DEPTH, createParticles } from '@clarity-js/gl';

const $ = (id) => document.getElementById(id);
const QUERY = new URLSearchParams(location.search), q = (name, otherwise) => (QUERY.has(name) ? Number(QUERY.get(name)) : otherwise);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, SNAP = QUERY.has('snap');
// ?ambient: the market as a window in another page: only the picture, no sign, no card, no buttons
const AMBIENT = QUERY.has('ambient');
if (AMBIENT) document.body.classList.add('ambient');
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
let seed = 20261130;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (list) => list[Math.floor(rnd() * list.length)];
const say = (text) => { $('loading-text').textContent = text; };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

// ── the colours: every block is one of these ─────────────────────────────────
const COLORS = {
  floor1: '#5f6772', floor2: '#565e69', drain: '#30353e', puddle: '#4b5d78', curb: '#7d838d', road: '#3b4049', line: '#d9c257',
  tileW: '#e6eae6', tileG: '#3f8f6f', tileD: '#2e6b55', wall: '#cdc6b4', wallD: '#948d7e', beam: '#3a3f47', door: '#6b4a32', glassY: '#f3d27a',
  steel: '#aeb6bd', steelD: '#7b848d', steelL: '#d7dde2', ice: '#eef6fb', ice2: '#cfe6f3', ice3: '#b3d5e9',
  foam: '#f5f5ee', foamS: '#d6d8cf', lidB: '#3f7fd0', wood: '#9a6a3c', woodD: '#6f4826', crateB: '#2f6fbf', crateR: '#c9413a', crateG: '#3e9a55', crateY: '#e8b730',
  basket: '#c79a55', basketD: '#987236', rope: '#dccba0',
  frame: '#2b3038', gravel: '#b9a98a', gravel2: '#8f8168', water: { color: '#58c4d2', opacity: 0.4 },
  red: '#d9443a', redD: '#a3302b', orange: '#f08a2e', orangeD: '#c5661d', pink: '#f3a6a0', pinkD: '#de7c7c', salmon: '#f6b596',
  silver: '#c9d3da', silverD: '#93a0ab', blueF: '#3d6fa8', blueD: '#27476f', navy: '#1c2f4d', yellowF: '#f2cf4a', greenF: '#5d8f4e',
  brownF: '#8a5f3d', brownD: '#5e3f28', cream: '#f1e6c8', shell: '#d9cdb0', mussel: '#27314a', musselL: '#40507a', oyster: '#9ba2a2', purple: '#8a4f9e', purpleD: '#5f3472',
  white: '#f7f7f2', black: '#17181c', grey: '#8a9199', greyD: '#5d646c', belly: '#eef0ee', sharkT: '#6f7d8b', sharkD: '#55626f', sword: '#2a3f66',
  signR: '#c8322c', signB: '#1f5fae', signY: '#f2c230', signG: '#2f8f5a', signK: '#22252b', lampR: '#e2382f', lampRD: '#a62722', gold: '#e9b949',
  sea: '#1f5078', quay: '#8c8f96', quayD: '#5b6788', hull: '#2f7a57', hullD: '#22503f', deck: '#b98a52', canopy: '#de5a45', ac: '#a9b3c9', pipe: '#5b6788', wallN: '#7f8ba8', wallN2: '#6f7a98',
  pot: '#6d7680', steamer: '#c9a96a', noodle: '#f1dc9a', leaf: '#4f9a4a', leafD: '#357238', band: '#3f8fe0', tag: '#fff3b0', tuna: '#c2324a', tunaL: '#e4697a',
};

// ── a font of 3 × 5 blocks, for the signs ────────────────────────────────────
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101',
  O: '010101101101010', P: '110101110100100', Q: '010101101011001', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101011',
  V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', '&': '010101010101011', $: '011110010011110',
  0: '010101101101010', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 8: '010101010101010', 9: '010101011001110',
};

// ── shapes of boxes: what moves ──────────────────────────────────────────────
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => Math.pow(v, 2.2)); };
/** boxes: [x, y, z, w, h, d, '#colour'] (a corner and a size) → one geometry with a colour at every corner */
// ── the palette: forty colours, as the screen shows them (0 … 1) ──
const PAL = ['#0f1220', '#1c2238', '#2b3350', '#3f4a6b', '#5b6788', '#7f8ba8', '#a9b3c9', '#d5dbe6', '#f6f4ea',
  '#2a1a24', '#4a2630', '#7a2f33', '#b23a36', '#de5a45', '#f08a5a', '#f6b58f', '#fbe0c0',
  '#3b2a1e', '#5f4026', '#8c5f36', '#b98a52', '#dcb97f', '#f3dfa4',
  '#f2c230', '#f7df7a', '#c9741d',
  '#17332f', '#22503f', '#2f7a57', '#58a86a', '#9fd08a',
  '#15314a', '#1f5078', '#2f7fb0', '#58b8d0', '#a8e4ea',
  '#3a2350', '#653a86', '#a05cb0', '#e58fb8'].map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255));
const EXPOSURE = q('exposure', 1.05), DITHER = q('dither', 0.05);
const encode = (v) => (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055), decode = (v) => (v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
// the lens's tone curve (the fuller ACES fit), forwards and backwards
const TONE_IN = [[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]], TONE_OUT = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]];
const times = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const inverse = ([[a, b, c], [d, e, f], [g, h, i]]) => { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C; return [[A, c * h - b * i, b * f - c * e], [B, a * i - c * g, c * d - a * f], [C, b * g - a * h, a * e - b * d]].map((r) => r.map((v) => v / det)); };
const TONE_IN_BACK = inverse(TONE_IN), TONE_OUT_BACK = inverse(TONE_OUT);
const curve = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const uncurve = (y) => { const A = 1 - 0.983729 * y, B = 0.0245786 - 0.432951 * y, C = -(0.000090537 + 0.238081 * y); return (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A); };
/** What the lens shows for a colour of light, away from any glow: its exposure, its tone curve, the screen's encoding. */
const seen = (c) => times(TONE_OUT, times(TONE_IN, c.map((v) => (v * EXPOSURE) / 0.6)).map(curve)).map((v) => encode(Math.min(1, Math.max(0, v))));
/** The light the lens shows as this colour of the screen (or as near to it as light can come). */
const unseen = (p) => times(TONE_IN_BACK, times(TONE_OUT_BACK, p.map(decode)).map((y) => uncurve(Math.min(0.99, y)))).map((v) => Math.max(0, (v * 0.6) / EXPOSURE));
/** the palette's colour for a colour of the screen, as the palette pass picks it (t: where the dither pushes it) */
const nearest = (s, t = 0) => { let best = 1e9, pick = 0; PAL.forEach((p, i) => { const d = [(s[0] + t - p[0]) * 0.9, (s[1] + t - p[1]) * 1.1, (s[2] + t - p[2]) * 0.8], n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (n < best) { best = n; pick = i; } }); return pick; };
/** → the one colour of the palette this light is shown as wherever it stands in the dither, or -1 when the dither would mix two */
const steady = (c) => { const s = seen(c), lo = nearest(s, -0.55 * DITHER), hi = nearest(s, 0.55 * DITHER); return lo === hi ? lo : -1; };
const snapped = new Map(); let missed = 0;
/** → light that is shown as exactly one colour of the palette: the nearest to what `c` would have shown that light can reach */
function toPalette(c) {
  const key = c.map((v) => v.toFixed(4)).join();
  if (snapped.has(key)) return snapped.get(key);
  const s = seen(c), order = PAL.map((p, i) => [((s[0] - p[0]) * 0.9) ** 2 + ((s[1] - p[1]) * 1.1) ** 2 + ((s[2] - p[2]) * 0.8) ** 2, i]).sort((a, b) => a[0] - b[0]);
  let out = null;
  for (const [, i] of order.slice(0, 6)) { const x = unseen(PAL[i]); if (steady(x) === i) { out = x; break; } }
  if (!out) { missed++; out = c; }
  snapped.set(key, out); return out;
}
// A shape that is not a light (gain 1) carries its own shading: its top is its colour, its front, sides and
// back are darker by fixed steps, and every one of those is brought to a colour of the palette. Drawn unlit,
// a face is then one flat colour of the forty whatever lamp it walks under: the palette pass has nothing to
// mix on it, so nothing on a moving body shimmers.
const FACE = { front: 0.7, back: 0.42, side: 0.52, top: 1, bottom: 0.35 }, TINT = [0.766, 0.766, 0.828].map((v) => v * q('sprite', 1));
function sprite(boxes, gain = 1, shaded = gain === 1) {
  const P = [], N = [], C = [];
  const tone = (n) => (!shaded ? 1 : n[1] > 0 ? FACE.top : n[1] < 0 ? FACE.bottom : n[2] > 0 ? FACE.front : n[2] < 0 ? FACE.back : FACE.side);
  const quad = (a, b, c, d, n, raw) => { const k = tone(n), col = shaded ? toPalette(raw.map((v, i) => v * k * TINT[i])) : raw; for (const p of [a, b, c, a, c, d]) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(col[0], col[1], col[2]); } };
  for (const [x, y, z, w, h, d, colour] of boxes) {
    const c = hex(colour).map((v) => v * gain), X = x + w, Y = y + h, Z = z + d;
    quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], [0, 0, 1], c); quad([X, y, z], [x, y, z], [x, Y, z], [X, Y, z], [0, 0, -1], c);
    quad([X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z], [1, 0, 0], c); quad([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], [-1, 0, 0], c);
    quad([x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z], [0, 1, 0], c); quad([x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [0, -1, 0], c);
  }
  return new Geometry({ attributes: { position: { data: new Float32Array(P) }, normal: { data: new Float32Array(N) }, color: { data: new Float32Array(C) } } });
}

// ── the market: where things stand ───────────────────────────────────────────
const W = 208, D = 148, MID = [115, 76];             // (the middle of the market and its quay)
const WALKS = [[5, 27, 205, 47], [5, 85, 205, 105], [5, 27, 17, 143], [101, 27, 115, 143], [199, 27, 226, 148], [5, 127, 226, 148]];   // aisles: x0, z0, x1, z1
const free = (x, z) => WALKS.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
const CROSS = [11, 108, 202];
/** a way from one place in an aisle to another: along the aisle, down a crossing, along the other aisle */
function route(from, to) {
  if (Math.abs(from[1] - to[1]) < 9) return [to];
  let best = CROSS[0];
  for (const c of CROSS) if (Math.abs(from[0] - c) + Math.abs(to[0] - c) < Math.abs(from[0] - best) + Math.abs(to[0] - best)) best = c;
  return [[best, from[1]], [best, to[1]], to];
}

// the stalls a stroll stops at: where to stand, what to look at, and what to say
const STOPS = [
  { name: 'Big fish', at: [79, 89], look: [79, 77], text: 'A blue shark, nose to tail on crushed ice. Nothing here is a model or a texture: it is blocks, placed by code.' },
  { name: 'Fresh catch', at: [38, 89], look: [38, 77], text: 'Snapper, mackerel, pomfret, croaker. Each fish is a few dozen blocks; the ice is the same blocks in three whites.' },
  { name: 'The cutter', at: [38, 102], look: [38, 113], text: 'He has worked this board for thirty years. His arm is one box that swings.' },
  { name: 'Crab corner', at: [79, 102], look: [79, 113], text: 'Crabs walk the open tub sideways, the way crabs do. Each one is moved by the frame clock.' },
  { name: 'Dry goods', at: [38, 31], look: [38, 14], text: 'Dried scallops, shrimp and fish, jars to the ceiling. The red lamps are real lights: the eight nearest light the floor.' },
  { name: 'Live fish', at: [79, 31], look: [79, 14], text: 'Groupers turn in tall tanks. The water is see-through blocks, drawn after everything solid.' },
  { name: 'Swordfish', at: [79, 44], look: [79, 55], text: 'One swordfish takes the whole table. The picture is drawn small and shown large, through one palette of forty colours.' },
  { name: 'Congee and fish balls', at: [136, 31], look: [136, 16], text: 'Breakfast for the people who work here. The steam is particles on the GPU.' },
  { name: 'Lobster and crab', at: [177, 31], look: [177, 12], text: 'Live lobsters walk the tank floor, claws banded blue. Stand here a while and watch them turn at the glass.' },
  { name: 'Shrimp and squid', at: [177, 89], look: [177, 77], text: 'Shrimp by the basket, squid in rows, and one octopus that still has opinions.' },
  { name: 'Shellfish', at: [136, 89], look: [136, 77], text: 'Mussels, clams, oysters, scallops, kept wet in tubs that bubble.' },
  { name: 'Ice and boxes', at: [136, 102], look: [140, 116], text: 'Ice comes in blocks and leaves in boxes. The cat owns this corner and knows it.' },
  { name: 'Urchins and snails', at: [177, 102], look: [177, 113], text: 'Sea urchins, whelks and sea snails. Careful with the spines.' },
];

async function start() {
  const canvas = $('stage');
  let renderer;
  try { renderer = createRenderer(canvas); } catch { say('This browser cannot draw WebGL2, so the market cannot open here.'); return; }
  const lights = createLights();
  lights.toScreen(false);
  lights.sky('#8fa0d8', '#4a4258', q('sky', 1.9));
  const root = new Node(), camera = new Camera();

  // ── the world of blocks ──
  say('Laying the floor…');
  await nextFrame();
  const world = createVoxels({ blocks: COLORS, chunk: 32 });
  const set = (x, y, z, b) => world.set(Math.round(x), Math.round(y), Math.round(z), b);
  const fill = (x0, y0, z0, x1, y1, z1, b) => world.fill([Math.round(x0), Math.round(y0), Math.round(z0)], [Math.round(x1), Math.round(y1), Math.round(z1)], b);
  const lamps = [];            // where the red lamps hang: [x, y, z]
  const glows = [];            // boxes that shine by themselves: [x, y, z, w, h, d, colour]

  // the floor: wet concrete in two greys, drains, a few puddles; the street to the south
  const QX = W + 22, QZ = D + 4;                               // where the quay ends and the harbour begins
  for (let z = 0; z <= QZ; z++) for (let x = 0; x <= QX; x++) {
    const street = z >= 126 || x >= W;
    let b = street ? 'road' : ((x >> 3) + (z >> 3)) % 2 ? 'floor1' : 'floor2';
    if (!street && (z === 37 || z === 95) && x % 26 > 2) b = 'drain';
    if ((z === 125 || z === 126) && x < W) b = 'curb';
    if (x === W && z < 126) b = 'curb';
    if (z === 136 && x % 16 < 9 && x < W + 6) b = 'line';
    if (z >= QZ - 1 || x >= QX - 1) b = (x + z) % 6 < 3 ? 'quay' : 'curb';
    set(x, -1, z, b);
    if (z === QZ || x === QX) fill(x, -5, z, x, -2, z, (x + z) % 9 === 0 ? 'beam' : 'quayD');
  }
  for (let x = 14; x < QX; x += 34) { fill(x, 0, QZ - 1, x + 1, 2, QZ, 'beam'); fill(x, 3, QZ - 1, x + 1, 3, QZ, 'signY'); }          // bollards
  for (let z = 20; z < QZ; z += 34) { fill(QX - 1, 0, z, QX, 2, z + 1, 'beam'); fill(QX - 1, 3, z, QX, 3, z + 1, 'signY'); }
  for (const [px, pz, pr] of [[30, 40, 5], [92, 34, 4], [150, 43, 5], [64, 97, 5], [128, 90, 4], [186, 99, 5], [108, 62, 4], [12, 110, 4], [170, 133, 6], [52, 131, 5]]) {
    for (let z = -pr; z <= pr; z++) for (let x = -pr * 1.6; x <= pr * 1.6; x++) if ((x * x) / 2.6 + z * z < pr * pr * (0.7 + 0.3 * Math.sin(x * 1.7 + z))) set(px + x, -1, pz + z, 'puddle');
  }

  // writing on a sign: on a face that looks south (it runs east) or east (it runs north)
  function write(text, x, y, z, b, facing = 'south') {
    let at = 0;
    for (const ch of text) {
      const g = FONT[ch];
      if (g) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') facing === 'south' ? set(x + at + c, y + 4 - r, z, b) : set(x, y + 4 - r, z - at - c, b);
      at += ch === ' ' ? 2 : 4;
    }
  }
  const widthOf = (text) => [...text].reduce((n, ch) => n + (ch === ' ' ? 2 : 4), -1);
  function sign(text, cx, y, z, bg, fg = 'white') {
    const w = widthOf(text);
    fill(cx - w / 2 - 2, y - 1, z, cx + w / 2 + 2, y + 6, z, bg);
    write(text, Math.round(cx - w / 2), y, z + 1, fg);
    fill(cx - w / 2 - 2, y - 1, z + 1, cx + w / 2 + 2, y - 1, z + 1, 'gold'); fill(cx - w / 2 - 2, y + 6, z + 1, cx + w / 2 + 2, y + 6, z + 1, 'gold');
  }
  // a red lamp on a wire
  function lamp(x, y, z) {
    fill(x, y + 4, z, x, y + 9, z, 'beam');
    fill(x - 2, y + 1, z - 2, x + 2, y + 1, z + 2, 'lampR'); fill(x - 1, y + 2, z - 1, x + 1, y + 3, z + 1, 'lampR'); fill(x - 2, y + 1, z + 2, x + 2, y + 1, z + 2, 'lampRD');
    glows.push([x - 1, y - 0.2, z - 1, 2, 1.2, 2, '#ffd9a0']);
    lamps.push([x, y - 1, z]);
  }

  // the north wall: tiles below, plaster above, a shop front for each stall; the west wall the same
  const TOP_N = 104, TOP_W = 82;
  fill(0, 0, 0, QX, 46, 2, 'wall'); fill(0, 0, 0, 2, 40, D - 26, 'wall');
  fill(0, 49, 0, QX, TOP_N, 2, 'wallN'); fill(0, 43, 0, 2, TOP_W, D - 26, 'wallN2');
  fill(0, TOP_N + 1, 0, QX, TOP_N + 2, 3, 'wallD'); fill(0, TOP_W + 1, 0, 3, TOP_W + 2, D - 26, 'wallD');
  // the floors above: windows (some lit), an air conditioner under some, a pipe down the wall
  const upper = (along, y, north) => {
    const litUp = rnd() < 0.42, warm = rnd() < 0.7;
    if (north) { fill(along, y, 3, along + 8, y + 9, 3, 'frame'); fill(along + 1, y + 1, 3, along + 7, y + 8, 3, litUp ? 'glassY' : 'navy'); fill(along + 4, y + 1, 3, along + 4, y + 8, 3, 'frame'); if (litUp) glows.push([along + 1.03, y + 1.03, 4.04, 2.94, 7.94, 0.2, warm ? '#ffd98a' : '#bfe6ff'], [along + 5.03, y + 1.03, 4.04, 2.94, 7.94, 0.2, warm ? '#ffd98a' : '#bfe6ff']); if (rnd() < 0.45) { fill(along + 2, y - 4, 3, along + 6, y - 2, 4, 'ac'); fill(along + 3, y - 3, 5, along + 5, y - 3, 5, 'pipe'); } }
    else { fill(3, y, along, 3, y + 9, along + 8, 'frame'); fill(3, y + 1, along + 1, 3, y + 8, along + 7, litUp ? 'glassY' : 'navy'); fill(3, y + 1, along + 4, 3, y + 8, along + 4, 'frame'); if (litUp) glows.push([4.04, y + 1.03, along + 1.03, 0.2, 7.94, 2.94, warm ? '#ffd98a' : '#bfe6ff'], [4.04, y + 1.03, along + 5.03, 0.2, 7.94, 2.94, warm ? '#ffd98a' : '#bfe6ff']); if (rnd() < 0.45) { fill(3, y - 4, along + 2, 4, y - 2, along + 6, 'ac'); } }
  };
  for (const y of [56, 74, 90]) for (let x = 8; x < QX - 10; x += 15) upper(x, y, true);
  for (const y of [50, 68]) for (let z = 10; z < D - 38; z += 15) upper(z, y, false);
  for (const x of [58, 114, 156, 200]) fill(x, 16, 3, x, TOP_N, 3, 'pipe');
  fill(0, 48, 3, QX, 48, 4, 'wallD'); fill(3, 42, 0, 4, 42, D - 26, 'wallD');                 // a ledge between the market and the houses
  // signs of light that stand out from the wall, written downward, the way the city writes them
  const neon = (text, x, y, colour, board = 'signK') => {
    fill(x - 1, y - text.length * 6 - 1, 4, x + 3, y + 1, 5, board);
    [...text].forEach((ch, i) => { const g = FONT[ch]; if (g) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') glows.push([x + c, y - i * 6 - r - 1, 6.02, 1, 1, 0.25, colour]); });
  };
  neon('FISH', 16, 100, '#ff5f9e'); neon('NOODLES', 104, 102, '#5ff0ff'); neon('TEA', 148, 94, '#9dff7a'); neon('HOTEL', 206, 100, '#ffd24a'); neon('MAHJONG', 62, 100, '#ff9a4a');
  for (let x = 0; x < W; x++) for (let y = 0; y < 16; y++) set(x, y, 3, y === 15 ? 'tileD' : (x + y) % 2 === 0 && y % 4 === 3 ? 'tileG' : y < 3 ? 'tileG' : 'tileW');
  for (let z = 3; z < D - 26; z++) for (let y = 0; y < 16; y++) set(3, y, z, y === 15 ? 'tileD' : (z + y) % 2 === 0 && y % 4 === 3 ? 'tileG' : y < 3 ? 'tileG' : 'tileW');
  for (let x = 12; x < W; x += 24) { fill(x, 16, 3, x + 1, 46, 3, 'wallD'); }                              // pilasters
  for (let k = 0; k < 6; k++) { const x = 30 + k * 31; fill(x, 30, 3, x + 9, 40, 3, 'frame'); fill(x + 1, 31, 3, x + 8, 39, 3, k % 3 === 1 ? 'navy' : 'glassY'); fill(x + 4, 31, 3, x + 5, 39, 3, 'frame'); glows.push([x + 1.03, 31.03, 4.04, 2.94, 7.94, 0.2, k % 3 === 1 ? '#1d2a44' : '#ffd98a']); }   // windows above
  // the west wall: a board of prices, a neon fish
  fill(4, 20, 30, 4, 34, 62, 'signK'); for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) if ((r * 3 + c * 5) % 4) set(5, 31 - r * 3, 60 - c * 3, c % 4 === 0 ? 'signY' : 'white');
  for (const [dy, dz] of [[0, 0], [1, 1], [2, 2], [3, 3], [3, 4], [3, 5], [2, 6], [1, 7], [0, 8], [-1, 7], [-2, 6], [-3, 5], [-3, 4], [-3, 3], [-2, 2], [-1, 1], [2, 10], [1, 9], [-1, 9], [-2, 10], [3, 11], [-3, 11]]) glows.push([4.2, 28 + dy, 84 + dz, 0.5, 1, 1, '#5ff0ff']);
  glows.push([4.2, 29, 80.5, 0.5, 1, 1, '#ff7ab0']);

  say('Setting out the stalls…');
  await nextFrame();
  // a steel table: x0…x1, z0…z1, top at y = h
  function table(x0, z0, x1, z1, h = 8, top = 'steel') {
    fill(x0, h - 1, z0, x1, h - 1, z1, top); fill(x0, h - 2, z0, x1, h - 2, z1, 'steelD');
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [Math.round((x0 + x1) / 2), z0], [Math.round((x0 + x1) / 2), z1]]) fill(x, 0, z, x, h - 3, z, 'steelD');
    fill(x0, 2, z0, x1, 2, z1, 'steelD');
  }
  // a bed of crushed ice on a table
  function ice(x0, z0, x1, z1, y) {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const r = rnd(); set(x, y, z, r < 0.6 ? 'ice' : r < 0.85 ? 'ice2' : 'ice3'); if (r > 0.93 && x > x0 && x < x1 && z > z0 && z < z1) set(x, y + 1, z, 'ice'); }
    fill(x0 - 1, y - 1, z0 - 1, x1 + 1, y, z0 - 1, 'steelL'); fill(x0 - 1, y - 1, z1 + 1, x1 + 1, y, z1 + 1, 'steelL'); fill(x0 - 1, y - 1, z0, x0 - 1, y, z1, 'steelL'); fill(x1 + 1, y - 1, z0, x1 + 1, y, z1, 'steelL');
  }
  // a fish laid on ice the way a stall lays it: its head at (x, z), toward the customer, its body running away along z (ext: +1 or −1)
  function fish(x, y, z, ext, [back, flank, belly, extra = {}], round = false) {
    const prof = round ? [1, 2, 2, 2, 1, 0] : [0, 1, 1, 1, 1, 0], n = prof.length, fin = extra.fin ?? back;
    for (let i = 0; i < n; i++) {
      const Z = z + ext * i, half = prof[i];
      for (let j = -half; j <= half; j++) {
        let b = half === 0 ? flank : j === -half ? back : j === half ? belly : flank;
        if (extra.stripes && i % 2 === 1 && j < half) b = extra.stripes;
        if (extra.spots && (i * 3 + j * 5 + 40) % 4 === 0 && j > -half && j < half) b = extra.spots;
        set(x + j, y, Z, b);
        if (Math.abs(j) < half && i > 0 && i < n - 1) set(x + j, y + 1, Z, j < 0 ? back : flank);
      }
    }
    const T = z + ext * n;
    set(x - 1, y, T, fin); set(x + 1, y, T, fin); if (round) { set(x - 2, y, T + ext, fin); set(x + 2, y, T + ext, fin); set(x, y, T - ext, fin); }
    set(x - (round ? 1 : 0), y + 1, z + ext, 'black');                                                    // the eye
  }
  const KINDS = [['redD', 'red', 'pink'], ['navy', 'blueF', 'silver', { stripes: 'blueD' }], ['greyD', 'silver', 'belly'], ['brownD', 'brownF', 'cream', { spots: 'brownD' }], ['orangeD', 'yellowF', 'cream'], ['pinkD', 'salmon', 'belly', { fin: 'red' }], ['sword', 'greenF', 'cream', { spots: 'leafD' }]];
  // a steak of tuna: red, a white bone in the middle
  function steak(cx, y, cz) { for (let z = -1; z <= 1; z++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(z) < 3) set(cx + x, y, cz + z, x === 0 && z === 0 ? 'white' : (x + z) % 2 ? 'tunaL' : 'tuna'); }
  // a round tub or basket with something heaped in it
  function tub(cx, cz, r, y, side, heap, flecks = null, heapH = 2) {
    for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, z);
      if (d > r + 0.3) continue;
      if (d > r - 0.9) { fill(cx + x, y, cz + z, cx + x, y + 2, cz + z, side); continue; }
      const h = Math.max(1, Math.round(heapH * (1 - (d / r) ** 2) + rnd() * 0.8));
      for (let k = 0; k < h; k++) set(cx + x, y + 1 + k, cz + z, flecks && rnd() < 0.3 ? pick(flecks) : heap);
    }
  }
  // boxes of white foam with blue lids, stacked
  function foam(x, z, n, w = 7, d = 5) { for (let k = 0; k < n; k++) { const y = k * 5, ox = k % 2; fill(x + ox, y, z, x + ox + w - 1, y + 3, z + d - 1, 'foam'); fill(x + ox, y + 4, z, x + ox + w - 1, y + 4, z + d - 1, k === n - 1 ? 'lidB' : 'foamS'); fill(x + ox, y + 1, z + d - 1, x + ox + w - 1, y + 1, z + d - 1, 'foamS'); } }
  function crate(x, z, y, b, w = 6, d = 5) { fill(x, y, z, x + w - 1, y + 3, z + d - 1, b); fill(x + 1, y + 3, z + 1, x + w - 2, y + 3, z + d - 2, 'black'); for (let i = x; i < x + w; i += 2) set(i, y + 1, z + d - 1, 'black'); }
  // a tank of glass: a dark frame, gravel, water. → what swims in it is told where it may go
  const tanks = [];
  function tank(x0, z0, x1, z1, y0, y1, { stand = true, open = false, shallow = false } = {}) {
    if (stand) { fill(x0, 0, z0, x1, y0 - 1, z1, 'steelD'); fill(x0 + 1, 1, z1, x1 - 1, y0 - 2, z1, 'greyD'); }
    fill(x0, y0, z0, x1, y0, z1, 'frame');
    for (let z = z0 + 1; z < z1; z++) for (let x = x0 + 1; x < x1; x++) set(x, y0 + 1, z, rnd() < 0.7 ? 'gravel' : 'gravel2');
    fill(x0 + 1, y0 + 2, z0 + 1, x1 - 1, shallow ? y0 + 2 : y1 - 1, z1 - 1, 'water');
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) fill(x, y0, z, x, y1, z, 'frame');
    if (!open) { fill(x0, y1, z0, x1, y1, z0, 'frame'); fill(x0, y1, z1, x1, y1, z1, 'frame'); fill(x0, y1, z0, x0, y1, z1, 'frame'); fill(x1, y1, z0, x1, y1, z1, 'frame'); }
    else { fill(x0, y0 + 1, z0, x1, y1 - 1, z0, 'steelD'); fill(x0, y0 + 1, z1, x1, y1 - 1, z1, 'steelD'); fill(x0, y0 + 1, z0, x0, y1 - 1, z1, 'steelD'); fill(x1, y0 + 1, z0, x1, y1 - 1, z1, 'steelD'); }
    const t = { x0: x0 + 1.6, x1: x1 - 0.6, z0: z0 + 1.6, z1: z1 - 0.6, floor: y0 + 2, top: y1 - 1 };
    tanks.push(t);
    return t;
  }

  const B1 = [20, 56], B2 = [62, 98], B3 = [118, 154], B4 = [160, 196];       // the four stalls of a row, west to east
  const mid = (b) => (b[0] + b[1]) / 2;

  // ── north row, against the wall ──
  // 1. Dry goods: shelves of jars and sacks, dried fish on a line
  {
    const [x0, x1] = B1;
    for (const y of [4, 12, 20]) { fill(x0, y, 4, x1, y, 7, 'wood'); fill(x0, y - 1, 7, x1, y - 1, 7, 'woodD'); }
    fill(x0, 0, 4, x0, 26, 7, 'woodD'); fill(x1, 0, 4, x1, 26, 7, 'woodD'); fill(Math.round(mid(B1)), 0, 4, Math.round(mid(B1)), 26, 7, 'woodD');
    for (const y of [5, 13, 21]) for (let x = x0 + 2; x < x1 - 2; x += 4) { const c = pick(['orange', 'cream', 'salmon', 'brownF', 'yellowF', 'pinkD', 'shell']); fill(x, y, 5, x + 2, y + 3 + (rnd() < 0.4 ? 1 : 0), 6, c); fill(x, y + 4, 5, x + 2, y + 4, 6, rnd() < 0.5 ? 'signR' : 'gold'); }
    table(x0, 16, x1, 23, 8, 'wood');
    for (let k = 0; k < 6; k++) { const x = x0 + 3 + k * 6; tub(x, 20, 2, 7, k % 2 ? 'basket' : 'basketD', pick(['orange', 'cream', 'salmon', 'brownF', 'shell']), ['orangeD', 'cream', 'brownD'], 2); }
    fill(x0, 27, 9, x1, 27, 9, 'rope');
    for (let x = x0 + 2; x < x1; x += 4) { fill(x, 22, 9, x, 26, 9, 'brownF'); set(x, 23, 9, 'cream'); set(x, 21, 9, 'brownD'); if (x % 8 < 4) fill(x + 1, 23, 9, x + 1, 25, 9, 'brownD'); }
    sign('DRY GOODS', mid(B1), 31, 4, 'signR');
    lamp(Math.round((x0 + x1) / 2), 23, 29);
  }
  // 2. Live fish: tall tanks against the wall, a low tub in front
  let liveTanks;
  {
    const [x0, x1] = B2;
    liveTanks = [tank(x0, 5, x0 + 16, 13, 8, 24), tank(x0 + 19, 5, x1, 13, 8, 24)];
    table(x0, 17, x1, 23, 6, 'steel');
    tank(x0 + 2, 17, x0 + 15, 23, 6, 10, { stand: false, open: true }); tank(x0 + 20, 17, x1 - 2, 23, 6, 10, { stand: false, open: true });
    sign('LIVE FISH', mid(B2), 31, 4, 'signB');
    lamp(Math.round((x0 + x1) / 2), 23, 29);
  }
  // 3. Congee and fish balls: a counter, two pots, a steamer, three stools
  const steamAt = [];
  {
    const [x0, x1] = B3;
    table(x0 + 2, 15, x1 - 2, 23, 9, 'wood'); fill(x0 + 2, 0, 23, x1 - 2, 7, 23, 'signR'); write('CONGEE', Math.round(mid(B3) - 11), 2, 24, 'signY');
    for (const [px, c] of [[x0 + 9, 'noodle'], [x0 + 19, 'cream']]) { for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, z) < 3.6) { fill(px + x, 9, 19 + z, px + x, 12, 19 + z, Math.hypot(x, z) > 2.6 ? 'pot' : c); } steamAt.push([px, 14, 19]); }
    for (let k = 0; k < 3; k++) { const y = 9 + k * 2; for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, z) < 2.9) set(x1 - 9 + x, y + (Math.hypot(x, z) > 1.9 ? 0 : 1), 19 + z, k === 2 && Math.hypot(x, z) < 1.9 ? 'white' : 'steamer'); } steamAt.push([x1 - 9, 17, 19]);
    for (let k = 0; k < 5; k++) { fill(x0 + 26 + k * 2, 9, 16, x0 + 26 + k * 2, 9 + (k % 2), 16, k % 2 ? 'white' : 'signB'); }
    for (const sx of [x0 + 6, x0 + 17, x0 + 28]) { fill(sx, 4, 27, sx + 2, 4, 29, 'crateR'); fill(sx + 1, 0, 28, sx + 1, 3, 28, 'steelD'); }
    fill(x0 + 4, 16, 5, x1 - 4, 26, 5, 'signK'); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) if ((r + c) % 3) fill(x0 + 6 + c * 3, 23 - r * 3, 6, x0 + 7 + c * 3, 23 - r * 3, 6, r === 0 ? 'signY' : 'white');
    sign('FISH BALLS', mid(B3) - 4, 31, 4, 'signG');
    lamp(Math.round((x0 + x1) / 2), 23, 29);
  }
  // 4. Lobster and crab: two long tanks, one above the other, and a tub on the counter
  let lobsterTanks;
  {
    const [x0, x1] = B4;
    lobsterTanks = [tank(x0, 6, x1, 15, 5, 13), tank(x0 + 3, 7, x1 - 3, 14, 16, 24, { stand: false })];
    fill(x0 + 3, 14, 7, x0 + 3, 15, 14, 'frame'); fill(x1 - 3, 14, 7, x1 - 3, 15, 14, 'frame'); fill(x0 + 3, 14, 14, x1 - 3, 15, 14, 'steelD');
    sign('LOBSTER', mid(B4) - 8, 31, 4, 'signR'); sign('CRAB', mid(B4) + 19, 31, 4, 'signY', 'signK');
    crate(x0 + 2, 19, 0, 'crateB'); crate(x0 + 9, 19, 0, 'crateR'); crate(x0 + 5, 19, 4, 'crateG');
    lamp(Math.round((x0 + x1) / 2), 25, 27);
  }

  // ── the island: tables back to back, sellers between them ──
  function islandSign(text, b, bg) { const w = widthOf(text); fill(mid(b) - w / 2 - 2, 0, 83, mid(b) + w / 2 + 2, 6, 83, bg); write(text, Math.round(mid(b) - w / 2), 1, 84, 'white'); }
  // 1. Fresh catch
  {
    const [x0, x1] = B1;
    table(x0, 50, x1, 58); ice(x0 + 1, 51, x1 - 1, 57, 8); table(x0, 74, x1, 82); ice(x0 + 1, 75, x1 - 1, 81, 8);
    for (let k = 0; k < 7; k++) {
      fish(x0 + 3 + k * 5, 9, 51, 1, KINDS[k % KINDS.length], k % 2 === 1); fish(x0 + 3 + k * 5, 9, 81, -1, KINDS[(k + 3) % KINDS.length], k % 2 === 0);
      if (k % 2 === 0) { fill(x0 + 5 + k * 5, 9, 82, x0 + 6 + k * 5, 10, 82, 'tag'); fill(x0 + 5 + k * 5, 9, 50, x0 + 6 + k * 5, 10, 50, 'tag'); }
    }
    islandSign('FRESH CATCH', B1, 'signB');
    lamp(Math.round((x0 + x1) / 2), 23, 66);
  }
  // 2. Big fish: a swordfish on the north table, a shark on the south one, tuna in steaks
  {
    const [x0, x1] = B2;
    table(x0, 49, x1, 59); ice(x0 + 1, 50, x1 - 1, 58, 8); table(x0, 73, x1, 83); ice(x0 + 1, 74, x1 - 1, 82, 8);
    // the swordfish: on its side, nose to the west, its back to the wall: the outline a fishmonger would chalk on a board
    { const z = 54, y = 9, nose = x0 + 1;
      const put = (dx, dz, b, h = 1) => fill(nose + dx, y, z + dz, nose + dx, y + h - 1, z + dz, b);
      for (let i = 0; i < 10; i++) put(i, 0, i < 3 ? 'blueD' : 'navy');                                    // the sword
      for (let i = 10; i < 29; i++) {
        const t = (i - 10) / 18, up = Math.round(3.2 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.2)) ** 0.9 * (1 - t * 0.55)), down = Math.max(0, up - 1);
        for (let j = -up; j <= down; j++) put(i, j, j < 0 ? 'sword' : j === 0 ? 'blueF' : j === down && up > 2 ? 'silver' : 'silverD', up > 1 && j > -up && j < down ? 3 : up > 1 ? 2 : 1);
      }
      for (let i = 0; i < 6; i++) for (let k = 0; k <= Math.round(5 * (1 - i / 6) ** 0.7); k++) put(13 + i, -3 - k - (i < 2 ? 0 : 0), 'navy');     // the sail on its back
      for (let k = 0; k < 4; k++) put(15 + k, 2 + k, 'navy');                                               // the fin at its side
      put(29, 0, 'sword'); put(30, 0, 'sword');
      for (let k = 1; k <= 6; k++) { put(30 + Math.min(3, Math.ceil(k / 2)), -k, 'navy'); put(30 + Math.min(3, Math.ceil(k / 2)), k, 'navy'); if (k < 6) { put(31 + Math.min(3, Math.ceil(k / 2)), -k, 'navy'); put(31 + Math.min(3, Math.ceil(k / 2)), k, 'navy'); } }
      put(12, -1, 'black', 2); put(11, -1, 'white', 2);
    }
    // the shark: on its belly, nose to the east: dark above, white below, the fin on its back standing
    { const z = 78, y = 9, nose = x1 - 2, HALF = [0, 1, 1, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0];
      HALF.forEach((half, i) => { const X = nose - i;
        for (let j = -half; j <= half; j++) { set(X, y, z + j, 'belly'); set(X, y + 1, z + j, half > 1 && Math.abs(j) === half ? 'sharkT' : 'sharkD'); if (half > 1 && Math.abs(j) < half) set(X, y + 2, z + j, 'sharkD'); }
      });
      [1, 2, 3, 5, 6, 2].forEach((h, k) => fill(nose - 9 - k, y + 3, z, nose - 9 - k, y + 2 + h, z, 'sharkD'));                          // the fin on its back
      for (let k = 1; k <= 5; k++) for (const side of [-1, 1]) fill(nose - 7 - k, y, z + side * (3 + k), nose - 9 - k, y, z + side * (3 + k), 'sharkT');     // the two at its sides
      [[27, 1, 2], [28, 2, 4], [29, 3, 6], [30, 5, 8], [31, 7, 9]].forEach(([i, a, b]) => fill(nose - i, y + a, z, nose - i, y + b, z, 'sharkD'));           // the tail: the long upper lobe
      set(nose - 28, y, z, 'sharkD'); set(nose - 29, y, z, 'sharkD'); set(nose - 29, y, z + 1, 'sharkD');
      set(nose - 3, y + 1, z + 2, 'black'); set(nose - 3, y + 1, z - 2, 'black');
      for (let k = 0; k < 3; k++) set(nose - 6 - k, y + 1, z + 3, k % 2 ? 'sharkT' : 'navy');                                                // the gills
    }
    islandSign('BIG FISH', B2, 'signR');
    lamp(Math.round((x0 + x1) / 2), 23, 66);
  }
  // 3. Shellfish: tubs and baskets, two that bubble
  const bubbleAt = [];
  {
    const [x0, x1] = B3;
    table(x0, 50, x1, 58, 6, 'wood'); table(x0, 74, x1, 82, 6, 'wood');
    const HEAPS = [['mussel', ['musselL', 'navy']], ['cream', ['shell', 'white']], ['oyster', ['shell', 'greyD']], ['pink', ['cream', 'pinkD']], ['shell', ['brownF', 'cream']], ['musselL', ['mussel', 'purpleD']]];
    for (const zc of [54, 78]) for (let k = 0; k < 5; k++) { const h = HEAPS[(k + (zc > 60 ? 2 : 0)) % HEAPS.length]; tub(x0 + 4 + k * 7, zc, 3, 5, k % 2 ? 'crateB' : 'basket', h[0], h[1], 2); }
    tank(x0 + 4, 62, x0 + 14, 69, 0, 6, { stand: false, open: true }); tank(x1 - 14, 62, x1 - 4, 69, 0, 6, { stand: false, open: true });
    bubbleAt.push([x0 + 9, 3, 65.5], [x1 - 9, 3, 65.5]);
    islandSign('SHELLFISH', B3, 'signG');
    lamp(Math.round((x0 + x1) / 2), 23, 66);
  }
  // 4. Shrimp and squid: baskets of shrimp, squid in rows, an octopus
  {
    const [x0, x1] = B4;
    table(x0, 50, x1, 58); ice(x0 + 1, 51, x1 - 1, 57, 8); table(x0, 74, x1, 82); ice(x0 + 1, 75, x1 - 1, 81, 8);
    for (let k = 0; k < 3; k++) tub(x0 + 5 + k * 8, 54, 3, 8, 'basket', 'salmon', ['pink', 'orange', 'white'], 3);
    for (let k = 0; k < 3; k++) tub(x0 + 5 + k * 8, 78, 3, 8, 'crateR', 'pink', ['salmon', 'orangeD', 'white'], 3);
    for (const zc of [52, 55, 76, 79]) for (let k = 0; k < 2; k++) { const sx = x0 + 28 + k * 5, far = zc > 60 ? 0 : 0; fill(sx, 9, zc, sx, 9, zc + 2 + far, 'white'); set(sx, 9, zc + 1, 'purple'); set(sx - 1, 9, zc, 'white'); set(sx + 1, 9, zc, 'white'); set(sx, 9, zc + 3, 'pinkD'); }
    { const cx = x1 - 5, cz = 78; for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, z) < 2.6) fill(cx + x, 9, cz + z, cx + x, 9 + (Math.hypot(x, z) < 1.6 ? 2 : 1), cz + z, (x + z) % 2 ? 'purple' : 'purpleD');
      for (let a = 0; a < 8; a++) for (let k = 3; k < 6; k++) { const ang = a / 8 * TAU + 0.2; set(cx + Math.cos(ang + (k - 3) * 0.25) * k, 9, cz + Math.sin(ang + (k - 3) * 0.25) * k, k === 5 ? 'pinkD' : 'purple'); }
      set(cx + 1, 11, cz + 2, 'white'); set(cx - 1, 11, cz + 2, 'white'); }
    islandSign('SHRIMP & SQUID', B4, 'signR');
    lamp(Math.round((x0 + x1) / 2), 23, 66);
  }

  // ── south row: they face north, and the street is at their back ──
  function backBoard(text, b, bg) { fill(b[0], 0, 122, b[1], 6, 122, 'wood'); fill(b[0], 7, 122, b[1], 7, 122, 'woodD'); const w = widthOf(text); fill(mid(b) - w / 2 - 2, 0, 123, mid(b) + w / 2 + 2, 6, 123, bg); write(text, Math.round(mid(b) - w / 2), 1, 124, 'white'); }
  // 1. The cutter: a block, a scale, fish in halves
  let cutterAt;
  {
    const [x0, x1] = B1;
    table(x0, 108, x1, 116); ice(x0 + 1, 109, x0 + 17, 115, 8);
    fish(x0 + 3, 9, 109, 1, KINDS[0], true); fish(x0 + 9, 9, 109, 1, KINDS[1]); steak(x0 + 14, 9, 111); steak(x0 + 15, 9, 114);
    fill(x0 + 22, 8, 110, x0 + 29, 9, 115, 'woodD'); fill(x0 + 23, 10, 111, x0 + 26, 10, 113, 'pink'); fill(x0 + 27, 10, 111, x0 + 28, 10, 113, 'red'); cutterAt = [x0 + 25, 119];
    fill(x1 - 4, 8, 111, x1 - 2, 8, 113, 'steelL'); fill(x1 - 3, 9, 112, x1 - 3, 15, 112, 'frame'); fill(x1 - 5, 15, 112, x1 - 1, 15, 112, 'frame'); fill(x1 - 4, 12, 112, x1 - 2, 12, 112, 'steelL');
    backBoard('FISH CUT', B1, 'signB');
    lamp(Math.round((x0 + x1) / 2), 23, 106);
  }
  // 2. Crab corner: an open tub where they walk, baskets of them tied
  let crabTank;
  {
    const [x0, x1] = B2;
    crabTank = tank(x0, 107, x0 + 22, 117, 4, 8, { open: true, shallow: true });
    table(x0 + 25, 108, x1, 116);
    for (let k = 0; k < 2; k++) { const cx = x0 + 29 + k * 6; tub(cx, 112, 3, 7, 'basket', 'orangeD', ['orange', 'brownF', 'rope'], 2); }
    backBoard('CRABS', B2, 'signR');
    lamp(Math.round((x0 + x1) / 2), 23, 106);
  }
  // 3. Ice and boxes: blocks of ice, towers of foam, the cat's box
  let catAt;
  {
    const [x0, x1] = B3;
    for (let k = 0; k < 4; k++) { fill(x0 + k * 7, 0, 108, x0 + 5 + k * 7, 4 + (k % 2) * 3, 113, 'ice2'); fill(x0 + 1 + k * 7, 5 + (k % 2) * 3, 109, x0 + 4 + k * 7, 5 + (k % 2) * 3, 112, 'ice'); }
    foam(x0 + 2, 116, 3); foam(x0 + 11, 116, 4); foam(x0 + 20, 116, 2); foam(x1 - 8, 108, 3); foam(x1 - 9, 115, 2, 9, 6);
    catAt = [x1 - 4, 10, 118];
    fill(x0 + 28, 0, 114, x0 + 30, 9, 116, 'steelD'); fill(x0 + 27, 10, 113, x0 + 31, 12, 117, 'pot');
    backBoard('ICE', B3, 'signB');
    lamp(Math.round((x0 + x1) / 2), 23, 106);
  }
  // 4. Urchins and snails
  {
    const [x0, x1] = B4;
    table(x0, 108, x1, 116, 6, 'wood');
    for (let k = 0; k < 5; k++) {
      const cx = x0 + 4 + k * 7, urchin = k % 2 === 0;
      tub(cx, 112, 3, 5, urchin ? 'crateB' : 'basket', urchin ? 'black' : pick(['shell', 'brownF', 'cream']), urchin ? ['purpleD', 'navy'] : ['brownD', 'white'], 2);
      if (urchin) for (let n = 0; n < 5; n++) { const a = rnd() * TAU, r = rnd() * 1.6; set(cx + Math.cos(a) * r, 9, 112 + Math.sin(a) * r, 'black'); }
    }
    backBoard('URCHINS', B4, 'signK');
    lamp(Math.round((x0 + x1) / 2), 23, 106);
  }

  // ── the street side: a trolley, crates, a potted palm at each end ──
  crate(24, 130, 0, 'crateG'); crate(31, 130, 0, 'crateY'); crate(27, 130, 4, 'crateR'); foam(66, 129, 3); foam(74, 131, 2); crate(150, 131, 0, 'crateB'); crate(157, 131, 0, 'crateB'); crate(153, 131, 4, 'crateY'); foam(212, 118, 2); crate(214, 108, 0, 'crateG');
  fill(124, 2, 132, 138, 2, 139, 'steelD'); fill(124, 3, 132, 124, 12, 132, 'steel'); fill(124, 3, 139, 124, 12, 139, 'steel'); fill(124, 12, 132, 124, 12, 139, 'steel'); for (const [x, z] of [[125, 132], [137, 132], [125, 139], [137, 139]]) fill(x, 0, z, x, 1, z, 'black'); foam(127, 133, 2, 7, 5);
  for (const px of [8, 196]) { fill(px, 0, 120, px + 3, 3, 123, 'woodD'); fill(px + 1, 4, 121, px + 2, 9, 122, 'leafD'); for (let a = 0; a < 6; a++) for (let k = 1; k < 5; k++) set(px + 1.5 + Math.cos(a) * k, 10 + (k < 3 ? 1 : 0) - (k === 4 ? 1 : 0), 121.5 + Math.sin(a) * k, k % 2 ? 'leaf' : 'leafD'); }
  // beams overhead, where the lamps hang from: only their ends, so the market stays open to the eye

  // a boat moored at the quay: green hull, a red canopy, boxes of the night's catch, a lantern
  {
    const bx = 56, bz = QZ + 5, len = 44, wide = 13;
    for (let i = 0; i < len; i++) { const t = i / (len - 1), half = Math.round((wide / 2) * Math.min(1, Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.5 * 1.05)); for (let j = -half; j <= half; j++) { const edge = Math.abs(j) === half || i === 0 || i === len - 1; fill(bx + i, -6, bz + wide / 2 + j, bx + i, edge ? -2 : -4, bz + wide / 2 + j, edge ? (i % 7 === 3 ? 'white' : 'hull') : 'deck'); if (edge) set(bx + i, -1, bz + wide / 2 + j, 'hullD'); } }
    const cz = Math.round(bz + wide / 2);
    for (const [px, pz] of [[bx + 22, cz - 4], [bx + 34, cz - 4], [bx + 22, cz + 4], [bx + 34, cz + 4]]) fill(px, -3, pz, px, 6, pz, 'woodD');
    fill(bx + 21, 7, cz - 5, bx + 35, 7, cz + 5, 'canopy'); fill(bx + 21, 7, cz + 5, bx + 35, 7, cz + 5, 'redD'); for (let x = bx + 22; x < bx + 35; x += 3) fill(x, 8, cz - 4, x, 8, cz + 4, 'white');
    fill(bx + 6, -3, cz - 3, bx + 11, -1, cz + 1, 'foam'); fill(bx + 6, 0, cz - 3, bx + 11, 0, cz + 1, 'lidB'); fill(bx + 13, -3, cz - 2, bx + 17, -1, cz + 2, 'crateB'); fill(bx + 14, -1, cz - 1, bx + 16, -1, cz + 1, 'silver');
    fill(bx + 38, -3, cz - 2, bx + 40, 0, cz, 'crateR');
    glows.push([bx + 28, 4.6, cz - 0.5, 1.4, 1.6, 1.4, '#ffd9a0']); lamps.push([bx + 28.5, 4, cz]);
    for (const x of [bx + 4, bx + 40]) for (let k = 0; k < 6; k++) set(x + (x < bx + 20 ? -k * 0.4 : k * 0.4), -1 - k * 0.3, bz - 1 - k * 0.8, 'rope');
  }

  say('Meshing ' + lamps.length + ' lamps and thirteen stalls…');
  await nextFrame();
  const land = world.attach(lights, { castShadow: true, receiveShadow: true, roughness: q('rough', 0.82) }).node;
  root.add(land);
  world.update();

  // what shines by itself: bulbs, windows, the neon fish
  const glowNode = new Node(sprite(glows, q('glow', 3)), basic(lights, { color: '#ffffff' }));
  root.add(glowNode);

  // the harbour: one sheet of water round the quay, and glints on it that come and go
  const seaNode = new Node(sprite([[-400, -7, -400, 1100, 1, 1100, '#16385c']], 1, false), standard(lights, { color: '#ffffff', roughness: 0.35, receiveShadow: true }));
  root.add(seaNode);
  const glints = [0, 1, 2].map((k) => {
    const boxes = [];
    for (let n = 0; n < 70; n++) { const side = rnd(), south = side < 0.5, x = south ? -90 + rnd() * 400 : side < 0.8 ? QX + 4 + rnd() * 90 : -90 + rnd() * 86, z = south ? QZ + 3 + rnd() * 90 : side < 0.8 ? -20 + rnd() * 260 : 124 + rnd() * 100, w = 2 + Math.floor(rnd() * 5); boxes.push([Math.round(x), -6, Math.round(z), w, 0.15, 1, n % 5 === 0 ? '#58b8d0' : '#2f7fb0']); }
    const node = new Node(sprite(boxes), basic(lights, { color: '#ffffff' })); node.visible = k === 0; root.add(node); return node;
  });

  // ── the people ──
  say('Waking the people…');
  await nextFrame();
  const CASTS = 3;
  // (people and animals are drawn in their own colours, shaded once when they are made: see sprite())
  const lit = basic(lights, { color: '#ffffff' });
  const SKIN = ['#f0c8a0', '#e3b28a', '#c9966c', '#f4d2b4'], HAIR = ['#1d1b1e', '#2b2422', '#3a2c26', '#6d6d72', '#d8d8d8'], SHIRT = ['#d9443a', '#3f7fd0', '#3e9a55', '#f7f7f2', '#8a4f9e', '#c9741d', '#2a3f66', '#e88fb0', '#55c2c2', '#7a2f33'], PANTS = ['#2a3040', '#3b4a63', '#5a4a3a', '#22252b', '#6a6f7a'];
  function person({ shirt = pick(SHIRT), pants = pick(PANTS), skin = pick(SKIN), hair = pick(HAIR), apron = null, hat = null, bag = null, boots = null, small = false } = {}) {
    const g = new Node();
    const body = [[-2, 5, -1.5, 4, 5, 3, shirt], [-3, 6, -1, 1, 4, 2, shirt], [2, 6, -1, 1, 4, 2, shirt], [-3, 5, -1, 1, 1, 2, skin], [2, 5, -1, 1, 1, 2, skin],
      // (the head: no two boxes of different colours share a plane, or the two would fight for the same pixels and the head would flash)
      [-1.5, 10, -1.5, 3, 2.4, 3, skin], [-1.5, 12.4, -1.5, 3, 1, 3, hair], [-1.75, 10.6, -1.75, 3.5, 2, 1.05, hair], [-1.3, 11, 1.5, 1, 1, 0.25, '#17181c'], [0.3, 11, 1.5, 1, 1, 0.25, '#17181c']];
    if (apron) body.push([-1.6, 3.6, 1.5, 3.2, 5.6, 0.35, apron]);
    if (hat) body.push([-2, 13, -2, 4, 0.9, 4, hat], [-2, 13, 2, 4, 0.5, 1, hat]);
    if (bag) body.push([3, 2.6, -1, 1.6, 2.8, 2.2, bag], [3.5, 5.2, 0, 0.4, 1, 0.4, '#17181c']);
    const torso = new Node(sprite(body), lit); torso.layers = CASTS; g.add(torso);
    const leg = () => { const n = new Node(sprite([[-0.75, -3.8, -1, 1.5, 3.8, 2, pants], [-0.75, -5, -1, 1.5, 1.2, 2.5, boots ?? '#22252b']]), lit); n.layers = CASTS; return n; };
    const l = leg(), r = leg(); l.position = [-1, 5, 0]; r.position = [1, 5, 0]; g.add(l, r);
    if (small) g.scale = [0.72, 0.72, 0.72];
    root.add(g);
    return { node: g, torso, l, r, step: rnd() * TAU, speed: 0 };
  }
  // Pixel art holds still between frames. So a body is never moved by part of a pixel: it stands on the
  // picture's own grid (place(), below), it faces one of eight ways, and its legs have four held poses.
  const STRIDE = [0.55, 0, -0.55, 0], EIGHTH = Math.PI / 4;
  const facing = (angle) => Math.round(angle / EIGHTH) * EIGHTH;
  const walkPose = (p, dt, moving) => { p.step = moving ? p.step + dt * 7 : 0; const s = moving ? STRIDE[Math.floor(p.step) % 4] : 0; p.l.rotation[0] = s; p.r.rotation[0] = -s; };

  // the one you walk: a yellow raincoat
  const you = person({ shirt: '#f2c230', pants: '#2a3f66', skin: '#f0c8a0', hair: '#1d1b1e', hat: '#f2c230', boots: '#d9443a' });
  const mark = new Node(sprite([[-1.5, 2, -0.5, 3, 1, 1, '#fff3b0'], [-1, 1, -0.5, 2, 1, 1, '#fff3b0'], [-0.5, 0, -0.5, 1, 1, 1, '#fff3b0']], 2.2), basic(lights, { color: '#ffffff' }));
  mark.position = [0, 16, 0]; you.node.add(mark);
  you.x = 108; you.z = 138; you.face = Math.PI; you.node.position = [you.x, 0, you.z];

  // sellers: they stand behind their stalls, and one cuts
  const sellers = [];
  const seller = (x, z, face, opts = {}) => { const p = person({ apron: '#f7f7f2', boots: '#2f6fbf', ...opts }); p.node.position = [x, 0, z]; p.node.rotation[1] = facing(face); p.home = [x, z]; p.face = face; p.step = 0; sellers.push(p); return p; };
  for (const b of [B1, B3]) { seller(mid(b) - 8, 12, 0, { hat: pick([null, '#d9443a', '#3f7fd0']) }); seller(mid(b) + 9, 12, 0); }
  seller(59, 19, 0.4, { hat: '#3f7fd0' }); seller(157.5, 18, 0.5, { hat: '#d9443a' });
  // (between the tables they stand at the west end: from the south-east, a seller in the middle would hide what is on the table behind)
  for (const b of [B1, B2, B3, B4]) { seller(b[0] + 2, 62, Math.PI + 0.5, { apron: '#3f7fd0' }); seller(b[0] + 8, 70, 0.4, { apron: '#3e9a55' }); }
  for (const b of [B2, B3, B4]) seller(mid(b) + (b === B2 ? 10 : 0), 119, Math.PI, { hat: pick([null, '#3f7fd0']) });
  const cutter = seller(cutterAt[0], cutterAt[1], Math.PI, { apron: '#d9443a', hat: '#f7f7f2' });
  const arm = new Node(sprite([[-0.5, -4, -1, 1, 4, 2, '#f7f7f2'], [-0.5, -5, -1, 1, 1, 2, '#f0c8a0'], [-0.3, -6.6, 0.6, 0.6, 1.8, 2.6, '#c9d3da'], [-0.3, -5.4, -0.6, 0.6, 0.6, 1.2, '#6f4826']]), lit);
  arm.position = [-2.6, 10, 0.4]; cutter.node.add(arm);

  // shoppers: each walks a loop of the aisles and stops at a stall now and then
  const shoppers = [];
  const LOOPS = [
    [[11, 40], [108, 40], [108, 95], [11, 95]], [[108, 40], [202, 40], [202, 95], [108, 95]], [[11, 34], [202, 34], [202, 99], [11, 99]],
    [[202, 44], [11, 44], [11, 91], [202, 91]], [[11, 95], [108, 95], [108, 134], [11, 134]], [[108, 134], [202, 134], [202, 95], [108, 95]], [[12, 136], [200, 136], [200, 131], [12, 131]],
  ];
  const N_SHOPPERS = q('people', 34);
  for (let k = 0; k < N_SHOPPERS; k++) {
    const p = person({ bag: rnd() < 0.55 ? pick(['#d9443a', '#f7f7f2', '#3e9a55', '#3f7fd0', '#f2c230']) : null, small: rnd() < 0.12, hat: rnd() < 0.15 ? pick(['#f7f7f2', '#d9443a', '#2a3f66']) : null });
    p.loop = LOOPS[k % LOOPS.length]; p.leg = Math.floor(rnd() * 4); p.t = rnd(); p.off = (rnd() - 0.5) * 7; p.pace = 5.5 + rnd() * 4; p.wait = 0; p.dir = k % 3 === 0 ? -1 : 1;
    shoppers.push(p);
  }
  function moveShopper(p, dt) {
    const a = p.loop[p.leg], b = p.loop[(p.leg + p.dir + 4) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let moving = true;
    if (p.wait > 0) { p.wait -= dt; moving = false; }
    else { p.t += (p.pace * dt) / len; if (p.t >= 1) { p.t = 0; p.leg = (p.leg + p.dir + 4) % 4; } else if (rnd() < dt * 0.05) { p.wait = 2 + rnd() * 4; p.browse = rnd() < 0.5 ? 0 : Math.PI; } }
    const horizontal = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    const x = mix(a[0], b[0], p.t) + (horizontal ? 0 : p.off * 0.6), z = mix(a[1], b[1], p.t) + (horizontal ? p.off : 0);
    place(p.node, x, 0, z);
    p.node.rotation[1] = facing(moving ? Math.atan2(b[0] - a[0], b[1] - a[1]) : p.browse);
    walkPose(p, dt, moving);
  }

  // ── lobsters, crabs, fish: what lives in the tanks ──
  const swim = [];
  const SHELL = '#d9443a', SHELL_D = '#a3302b', SHELL_L = '#f08a5a';
  const lobsterShape = (open) => sprite([
    [-2.4, 0.5, -0.9, 3.2, 1.3, 1.8, SHELL], [0.8, 0.6, -0.8, 1.2, 1.1, 1.6, SHELL_D], [-3.4, 0.5, -0.7, 1, 1, 1.4, SHELL_D], [-4.3, 0.5, -0.6, 0.9, 0.8, 1.2, SHELL], [-5.3, 0.3, -1, 1, 0.5, 2, SHELL_L],
    [2, 0.7, 0.5 + open, 1.8, 0.9, 1.1, SHELL], [2, 0.7, -1.6 - open, 1.8, 0.9, 1.1, SHELL], [3.8, 0.8, 0.5 + open, 0.9, 0.7, 1.1, SHELL_L], [3.8, 0.8, -1.6 - open, 0.9, 0.7, 1.1, SHELL_L],
    [2.6, 0.6, 0.4 + open, 0.5, 1.1, 1.3, '#3f8fe0'], [2.6, 0.6, -1.7 - open, 0.5, 1.1, 1.3, '#3f8fe0'],
    [1.8, 1.6, 0.3, 3.4, 0.2, 0.2, SHELL_L], [1.8, 1.6, -0.5, 3.4, 0.2, 0.2, SHELL_L], [1.8, 1.5, 0.55, 0.35, 0.35, 0.35, '#17181c'], [1.8, 1.5, -0.9, 0.35, 0.35, 0.35, '#17181c'],
    ...[0, 1, 2, 3].flatMap((k) => { const fx = -2 + k * 0.9, s = (k + (open > 0.1 ? 1 : 0)) % 2 ? 0.35 : 0; return [[fx, 0, 0.9, 0.35, 0.6, 0.9 + s, SHELL_D], [fx, 0, -1.8 - s, 0.35, 0.6, 0.9 + s, SHELL_D]]; }),
  ]);
  const crabShape = (open) => sprite([
    [-1.6, 0.5, -1.2, 3.2, 1.3, 2.4, '#b23a36'], [-1.2, 1.8, -0.9, 2.4, 0.4, 1.8, '#de5a45'], [1.6, 0.6, 0.6 + open, 1.4, 1.2, 1.1, '#de5a45'], [-3, 0.6, 0.6 + open, 1.4, 1.2, 1.1, '#de5a45'],
    [0.5, 1.5, 1.1, 0.3, 0.5, 0.3, '#17181c'], [-0.8, 1.5, 1.1, 0.3, 0.5, 0.3, '#17181c'],
    ...[0, 1, 2].flatMap((k) => { const s = (k + (open > 0.1 ? 1 : 0)) % 2 ? 0.4 : 0; return [[1.6, 0, -1 + k * 0.7, 1 + s, 0.5, 0.35, '#987236'], [-2.6 - s, 0, -1 + k * 0.7, 1 + s, 0.5, 0.35, '#987236']]; }),
  ]);
  const fishShape = (body, back, wag) => sprite([[-2, 0, -0.5, 3.6, 2, 1, body], [-1.6, 2, -0.4, 2.6, 0.6, 0.8, back], [1.6, 0.3, -0.4, 0.9, 1.4, 0.8, body], [-3, 0.2 + wag, -0.3, 1, 1.6, 0.6, back], [-3.6, -0.2 + wag, -0.2, 0.7, 2.4, 0.4, back], [1.7, 1.2, 0.4, 0.35, 0.35, 0.15, '#17181c'], [1.7, 1.2, -0.55, 0.35, 0.35, 0.15, '#17181c'], [-0.6, -0.5, -0.2, 1, 0.5, 0.4, back]]);
  const twoFrames = (a, b) => { const g = new Node(), fa = new Node(a, lit), fb = new Node(b, lit); fb.visible = false; g.add(fa, fb); root.add(g); return { node: g, fa, fb }; };
  function crawler(t, kind, k) {
    const c = kind === 'lobster' ? twoFrames(lobsterShape(0), lobsterShape(0.25)) : twoFrames(crabShape(0), crabShape(0.3));
    c.node.scale = kind === 'lobster' ? [1.25, 1.25, 1.25] : [1.1, 1.1, 1.1];
    Object.assign(c, { kind, t, x: mix(t.x0 + 3, t.x1 - 3, rnd()), z: mix(t.z0 + 1, t.z1 - 1, rnd()), heading: rnd() * TAU, turn: 0, pace: (kind === 'lobster' ? 1.6 : 2.4) * (0.7 + rnd() * 0.6), tick: rnd() * 2, rest: k % 4 === 0 ? 3 : 0 });
    swim.push(c);
  }
  for (let k = 0; k < 7; k++) crawler(lobsterTanks[0], 'lobster', k);
  for (let k = 0; k < 5; k++) crawler(lobsterTanks[1], k < 3 ? 'lobster' : 'crab', k + 1);
  for (let k = 0; k < 4; k++) crawler(crabTank, 'crab', k + 1);
  function moveCrawler(c, dt) {
    c.tick += dt;
    if (c.rest > 0) { c.rest -= dt; } else {
      if (rnd() < dt * 0.25) c.rest = 1 + rnd() * 3;
      if (rnd() < dt * 0.5) c.turn = (rnd() - 0.5) * 1.6;
      c.heading += c.turn * dt;
      const along = c.kind === 'crab' ? c.heading + Math.PI / 2 : c.heading;                 // a crab goes sideways
      let nx = c.x + Math.cos(along) * c.pace * dt, nz = c.z - Math.sin(along) * c.pace * dt;
      const pad = c.kind === 'lobster' ? 4.6 : 2.4;
      if (nx < c.t.x0 + pad || nx > c.t.x1 - pad || nz < c.t.z0 + 1.2 || nz > c.t.z1 - 1.2) { c.heading += Math.PI * (0.6 + rnd() * 0.5); nx = clamp(nx, c.t.x0 + pad, c.t.x1 - pad); nz = clamp(nz, c.t.z0 + 1.2, c.t.z1 - 1.2); }
      c.x = nx; c.z = nz;
      const frame = Math.floor(c.tick * 5) % 2 === 0; c.fa.visible = frame; c.fb.visible = !frame;
    }
    place(c.node, c.x, c.t.floor, c.z); c.node.rotation[1] = Math.round(c.heading / (EIGHTH / 2)) * (EIGHTH / 2);
  }
  const swimmers = [];
  const FISHES = [['#b98a52', '#5f4026'], ['#de5a45', '#7a2f33'], ['#d5dbe6', '#2f7fb0'], ['#f7df7a', '#c9741d'], ['#58a86a', '#22503f']];
  for (const t of [...liveTanks, ...tanks.filter((tk) => tk !== crabTank && !lobsterTanks.includes(tk) && !liveTanks.includes(tk) && tk.top - tk.floor < 5 && tk.z0 < 30)]) {
    const tall = t.top - t.floor > 6;
    for (let k = 0; k < (tall ? 4 : 2); k++) {
      const [body, back] = pick(FISHES), f = twoFrames(fishShape(body, back, 0), fishShape(body, back, 0.5));
      Object.assign(f, { t, y: mix(t.floor + 0.6, t.top - (tall ? 4.5 : 2.6), rnd()), x: mix(t.x0 + 5, t.x1 - 5, rnd()), z: mix(t.z0 + 1, t.z1 - 1, rnd()), dir: rnd() < 0.5 ? 1 : -1, pace: 2 + rnd() * 2.5, tick: rnd() * 3, bob: rnd() * TAU });
      f.node.scale = tall ? [1.5, 1.5, 1.5] : [0.75, 0.75, 0.75];
      swimmers.push(f);
    }
  }
  function moveSwimmer(f, dt) {
    f.tick += dt; f.x += f.dir * f.pace * dt;
    const pad = f.node.scale[0] * 3.6; if (f.x > f.t.x1 - pad) { f.dir = -1; } else if (f.x < f.t.x0 + pad) { f.dir = 1; }
    f.turn = (f.turn ?? (f.dir > 0 ? 0 : Math.PI)) + clamp((f.dir > 0 ? 0 : Math.PI) - (f.turn ?? 0), -dt * 5, dt * 5);
    f.node.rotation[1] = facing(f.turn);
    place(f.node, f.x, f.y + Math.sin(f.tick * 1.3 + f.bob) * 0.5, f.z);
    const frame = Math.floor(f.tick * 6) % 2 === 0; f.fa.visible = frame; f.fb.visible = !frame;
  }

  // the cat: asleep on a box, and its tail has its own mind
  const cat = new Node(sprite([[-2.5, 0, -1.5, 5, 2, 3, '#e8963a'], [1.6, 0.6, -1.2, 2, 2, 2.4, '#e8963a'], [1.7, 2.6, -1.1, 0.6, 0.7, 0.6, '#c5661d'], [2.9, 2.6, -1.1, 0.6, 0.7, 0.6, '#c5661d'], [1.7, 2.6, 0.5, 0.6, 0.7, 0.6, '#c5661d'], [2.9, 2.6, 0.5, 0.6, 0.7, 0.6, '#c5661d'], [-1.5, 2, -1.5, 1, 0.2, 3, '#c5661d'], [0.3, 2, -1.5, 1, 0.2, 3, '#c5661d'], [3.55, 1.5, -0.6, 0.15, 0.25, 0.5, '#17181c'], [3.55, 1.5, 0.2, 0.15, 0.25, 0.5, '#17181c']]), lit);
  cat.position = catAt; cat.rotation[1] = 0.5; cat.scale = [1.35, 1.35, 1.35]; cat.layers = CASTS; root.add(cat);
  const tail = new Node(sprite([[-3, 0, -0.4, 3, 0.8, 0.8, '#c5661d'], [-3.6, 0, -0.4, 0.6, 0.8, 0.8, '#f7f7f2']]), lit); tail.position = [-2.4, 0.2, 1.2]; cat.add(tail);

  // steam over the pots, bubbles in the tubs
  const puffs = [];
  const puff = (at, opts) => { const p = createParticles(lights, { count: 48, rate: 14, lifetime: [1.4, 2.6], spread: [1.6, 0.2, 1.6], velocity: [0, 3.2, 0], velocitySpread: [0.7, 0.8, 0.7], gravity: [0, 0.6, 0], drag: 0.4, turbulence: 0.7, size: [1.4, 3.2], color: '#f4f6fa', opacity: [0.75, 0], blend: 'alpha', ...opts }); p.node.position = at; root.add(p.node); puffs.push(p); };
  for (const at of steamAt) puff(at, {});
  for (const at of bubbleAt) puff(at, { count: 24, rate: 9, lifetime: [0.7, 1.2], spread: [3, 0.2, 2], velocity: [0, 3.4, 0], velocitySpread: [0.2, 0.5, 0.2], gravity: [0, 0, 0], turbulence: 0.2, size: [0.7, 0.9], opacity: [0.9, 0.2] });
  for (const t of lobsterTanks) puff([t.x1 - 2, t.floor, (t.z0 + t.z1) / 2], { count: 20, rate: 8, lifetime: [1, 1.8], spread: [0.5, 0.2, 2], velocity: [0, 3.6, 0], velocitySpread: [0.2, 0.5, 0.2], gravity: [0, 0, 0], turbulence: 0.2, size: [0.6, 0.8], opacity: [0.9, 0.2] });

  // ── the lens: the picture is drawn small, lined in ink where things stand before one another,
  //    and brought to one palette of forty colours with a dither between them ──
  const inked = lensPass(`
    in vec2 vUv; out vec4 o;
    uniform sampler2D tColor; uniform vec2 uPixel; uniform float uInk;
    ${LENS_DEPTH}
    void main() {
      vec4 c = texture(tColor, vUv);
      float d = viewZ(vUv);
      float lap = max(abs(viewZ(vUv + vec2(uPixel.x, 0.0)) + viewZ(vUv - vec2(uPixel.x, 0.0)) - 2.0 * d), abs(viewZ(vUv + vec2(0.0, uPixel.y)) + viewZ(vUv - vec2(0.0, uPixel.y)) - 2.0 * d));
      float nearer = max(max(viewZ(vUv + vec2(uPixel.x, 0.0)), viewZ(vUv - vec2(uPixel.x, 0.0))), max(viewZ(vUv + vec2(0.0, uPixel.y)), viewZ(vUv - vec2(0.0, uPixel.y)))) - d;
      float edge = step(2.4, lap) * step(1.2, nearer);                 // the far side of a step in depth takes the line
      o = vec4(c.rgb * mix(1.0, 0.42, edge * uInk), c.a);
    }`, { depth: true, uniforms: { uInk: { value: q('ink', 1) } } });
  const paletteU = { uPal: { value: PAL.flat() }, uDither: { value: DITHER }, uShift: { value: [0, 0] } };
  const palette = lensPass(`
    in vec2 vUv; out vec4 o;
    uniform sampler2D tColor; uniform vec3 uPal[${PAL.length}]; uniform float uDither; uniform vec2 uShift;
    const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
    void main() {
      vec3 c = texture(tColor, vUv).rgb;
      ivec2 p = (ivec2(gl_FragCoord.xy) + ivec2(uShift)) & 3;        // the dither pattern is laid on the world, not on the screen: it scrolls with the floor
      c += (BAYER[p.y * 4 + p.x] / 16.0 - 0.47) * uDither;
      float best = 1e9; vec3 pick = c;
      for (int i = 0; i < ${PAL.length}; i++) { vec3 d = (c - uPal[i]) * vec3(0.9, 1.1, 0.8); float n = dot(d, d); if (n < best) { best = n; pick = uPal[i]; } }
      o = vec4(pick, 1.0);
    }`, { stage: 'screen', uniforms: paletteU });

  let lens = null, pxW = 320, pxH = 180, scale = 3;
  const passes = [];
  if (!QUERY.has('noink')) passes.push(inked);
  if (!QUERY.has('nopal')) passes.push(palette);
  function resize() {
    const cw = innerWidth, ch = innerHeight;
    scale = q('px', Math.max(AMBIENT ? 1 : 2, Math.round(Math.min(cw, ch) / 230)));        // (a small window in another page: one pixel of the picture to one of the page)
    pxW = Math.ceil(cw / scale); pxH = Math.ceil(ch / scale);
    renderer.setSize(pxW, pxH);
    canvas.style.width = pxW * scale + 'px'; canvas.style.height = pxH * scale + 'px';
    if (!lens) lens = createLens({ exposure: EXPOSURE, bloom: q('bloom', 0.55), threshold: 1.0, knee: 0.5, levels: 4, samples: 0, vignette: q('vignette', 0), grain: 0, passes })({ renderer, scene: root, camera, lights, background: () => [0.03, 0.035, 0.07] });
    lens.setPixelRatio(1); lens.setSize(pxW, pxH);
  }
  resize();
  addEventListener('resize', resize);

  // ── the camera: no perspective, from the south-east and above, following the one in yellow ──
  const ELEV = 30 * Math.PI / 180, YAW = 45 * Math.PI / 180;
  const back = [Math.cos(ELEV) * Math.sin(YAW), Math.sin(ELEV), Math.cos(ELEV) * Math.cos(YAW)];           // from what is looked at, to the eye
  const right = [Math.cos(YAW), 0, -Math.sin(YAW)], up = [-Math.sin(ELEV) * Math.sin(YAW), Math.cos(ELEV), -Math.sin(ELEV) * Math.cos(YAW)];
  const view = { x: you.x, z: you.z - 10, y: 6, size: q('wide', innerHeight > innerWidth ? 84 : 104), wantSize: 104 };
  // Put a thing at (x, y, z), moved by less than a pixel so that it lands on the picture's grid: seen on
  // the screen it then moves a whole pixel at a time, and looks the same from one frame to the next.
  let unit = 1;
  function place(node, x, y, z) {
    const a = x * right[0] + z * right[2], b = x * up[0] + y * up[1] + z * up[2];
    const da = Math.round(a / unit) * unit - a, db = Math.round(b / unit) * unit - b;
    node.position[0] = x + right[0] * da + up[0] * db; node.position[1] = y + up[1] * db; node.position[2] = z + right[2] * da + up[2] * db;
  }
  function aim() {
    const small = Math.min(pxW, pxH), blocks = view.size;
    unit = blocks / small;                                                                                    // one pixel, in blocks
    const halfH = (pxH * unit) / 2, halfW = (pxW * unit) / 2;
    // keep the picture on whole pixels as it slides, so the blocks do not crawl
    let t = [view.x, view.y, view.z];
    const a = t[0] * right[0] + t[2] * right[2], b = t[0] * up[0] + t[1] * up[1] + t[2] * up[2];
    const da = Math.round(a / unit) * unit - a, db = Math.round(b / unit) * unit - b;
    t = [t[0] + right[0] * da + up[0] * db, t[1] + up[1] * db, t[2] + right[2] * da + up[2] * db];
    const mod4 = (v) => ((Math.round(v) % 4) + 4) % 4;
    paletteU.uShift.value = QUERY.has('screendither') ? [0, 0] : [mod4(a / unit), mod4(b / unit)]; paletteU.uAt = [Math.round(a / unit), Math.round(b / unit)];
    camera.ortho(-halfW, halfW, -halfH, halfH, 1, 900);
    camera.place([t[0] + back[0] * 420, t[1] + back[1] * 420, t[2] + back[2] * 420], t, [0, 1, 0]);
  }

  // ── walking: keys, a drag, or a stroll that goes round by itself ──
  const keys = new Set();
  const input = { x: 0, z: 0, since: -99 };
  addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { keys.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  const drop = () => { drag = null; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  function readInput(time) {
    let sx = 0, sy = 0;                                                                      // on the screen: right, up
    if (keys.has('ArrowLeft') || keys.has('KeyA')) sx -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) sx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) sy += 1; if (keys.has('ArrowDown') || keys.has('KeyS')) sy -= 1;
    if (drag && Math.hypot(drag.dx, drag.dy) > 14) { const n = Math.hypot(drag.dx, drag.dy); sx = drag.dx / n; sy = -drag.dy / n; }
    const n = Math.hypot(sx, sy);
    if (n > 0.01) { sx /= n; sy /= n; input.x = right[0] * sx - Math.sin(YAW) * sy; input.z = right[2] * sx - Math.cos(YAW) * sy; input.since = time; } else { input.x = input.z = 0; }
    return n > 0.01;
  }

  const stroll = { on: !QUERY.has('still'), stop: -1, path: [], pause: 0, near: null };
  const nextStop = () => { stroll.stop = (stroll.stop + 1) % STOPS.length; stroll.path = route([you.x, you.z], STOPS[stroll.stop].at); };
  const caption = $('caption'), captionName = $('caption-name'), captionText = $('caption-text');
  let shown = null;
  function show(stop) {
    if (stop === shown) return;
    shown = stop;
    caption.classList.toggle('in', !!stop);
    if (stop) { captionName.textContent = stop.name; captionText.textContent = stop.text; }
  }
  $('stroll').addEventListener('click', () => { stroll.on = !stroll.on; if (stroll.on) { stroll.path = []; stroll.pause = 0; } sync(); });
  const sync = () => { $('stroll').setAttribute('aria-pressed', String(stroll.on)); $('stroll').textContent = stroll.on ? 'Stroll: on' : 'Stroll: off'; };
  sync();

  function moveYou(dt, time) {
    const hands = readInput(time);
    let mx = 0, mz = 0, moving = false;
    if (hands) { mx = input.x; mz = input.z; moving = true; stroll.path = []; stroll.pause = 0; }
    else if (stroll.on && time - input.since > 5) {
      if (stroll.pause > 0) { stroll.pause -= dt; if (stroll.pause <= 0) nextStop(); }
      else if (!stroll.path.length) { if (stroll.stop < 0) nextStop(); else { stroll.pause = calm ? 9 : 7.5; } }
      else { const [tx, tz] = stroll.path[0], d = Math.hypot(tx - you.x, tz - you.z); if (d < 0.8) { stroll.path.shift(); } else { mx = (tx - you.x) / d; mz = (tz - you.z) / d; moving = true; } }
    }
    if (moving) {
      const pace = 13, nx = you.x + mx * pace * dt, nz = you.z + mz * pace * dt;
      if (free(nx, you.z)) you.x = nx; if (free(you.x, nz)) you.z = nz;
      you.face = Math.atan2(mx, mz);
    }
    // which stall is near: the nearest one within reach of where you stand
    let near = null, best = 15;
    for (const s of STOPS) { const d = Math.hypot(s.at[0] - you.x, s.at[1] - you.z); if (d < best) { best = d; near = s; } }
    stroll.near = near;
    if (near && !moving) you.face = Math.atan2(near.look[0] - you.x, near.look[1] - you.z);
    you.node.rotation[1] = facing(you.face);
    walkPose(you, dt, moving);
    mark.position[1] = 16.5 + Math.round(Math.sin(time * 4) * 1.2) * (unit / up[1]);        // it bobs by whole pixels mark.rotation[1] = -you.node.rotation[1] + YAW;
    show(near && !moving ? near : null);
    // the camera: wide while walking, close when standing at a stall
    const close = near && !moving;
    const tx = close ? mix(you.x, near.look[0], 0.55) : you.x + mx * 6, tz = close ? mix(you.z, near.look[1], 0.55) : you.z + mz * 6 - 6;
    const k = SNAP ? 1 : 1 - Math.exp(-dt * (close ? 2.2 : 3.2));
    view.x += (tx - view.x) * k; view.z += (tz - view.z) * k;
    view.wantSize = close ? q('close', 56) : q('wide', innerHeight > innerWidth ? 84 : 104);
    view.size += (view.wantSize - view.size) * (SNAP ? 1 : 1 - Math.exp(-dt * 2));
  }

  // ── the eight lamps nearest to what is looked at are lights; the rest only glow ──
  function lightLamps() {
    const order = lamps.map((l, i) => [Math.hypot(l[0] - view.x, l[2] - view.z), i]).sort((a, b) => a[0] - b[0]);
    const edge = order[8]?.[0] ?? 1e9;                                                     // the ninth is dark: those near it in rank fade, so no lamp snaps on
    for (let k = 0; k < 8; k++) { const l = lamps[order[k][1]], fade = clamp((edge - order[k][0]) / 14, 0, 1); lights.point(k, l, '#ffb070', q('lamp', 46) * fade, q('reach', 84), q('decay', 1)); }
  }

  // ── the loop ──
  let last = performance.now(), time = 0, frames = 0, fpsAt = last, shownFps = 0;
  const hud = $('fps');
  window.__market = { get you() { return [you.x, you.z]; }, get frames() { return frames; }, get near() { return stroll.near?.name ?? null; }, get palette() { return [snapped.size, missed]; }, go(i) { const s = STOPS[i]; you.x = s.at[0]; you.z = s.at[1]; stroll.on = false; sync(); view.x = you.x; view.z = you.z; }, stops: STOPS.map((s) => s.name),
    /** For a test: stop the clock, then draw one frame `dt` seconds on. → where the picture stands in the world, in pixels */
    step(dt = 1 / 60, quiet = false) { held = true; draw(dt, quiet); return paletteU.uAt; },
    /** Let the market rest (true) or go on (false): for a page that shows it in a window and knows when nobody is looking. */
    rest(on) { held = !!on; }, strollOn() { stroll.on = true; input.since = -99; sync(); },
    /** For a test: let `seconds` pass for the one who walks, without drawing. → the stalls stopped at, in order */
    stroll(seconds) { const seen = []; stroll.on = true; input.since = -99; for (let t = 0; t < seconds; t += 1 / 30) { time += 1 / 30; moveYou(1 / 30, time); if (shown && seen[seen.length - 1] !== shown.name) seen.push(shown.name); } return seen; } };
  let held = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!held) { draw(dt); if (now - fpsAt > 700) { shownFps = Math.round((frames * 1000) / (now - fpsAt)); frames = 0; fpsAt = now; hud.textContent = shownFps + ' fps, ' + pxW + ' × ' + pxH + ' pixels'; } }
    requestAnimationFrame(frame);
  }
  function draw(dt, quiet = false) {
    time += dt; frames++;
    moveYou(dt, time);
    unit = view.size / Math.min(pxW, pxH);                      // one pixel of the picture, in blocks (it changes with the zoom)
    place(you.node, you.x, 0, you.z);
    for (const p of shoppers) moveShopper(p, dt);
    for (const s of sellers) place(s.node, s.home[0], 0, s.home[1]);
    arm.rotation[0] = [-0.5, -1.2, -1.8, -1.2][Math.floor(time * 6) % 4];           // the knife: four held poses
    place(cat, catAt[0], catAt[1], catAt[2]);
    for (const c of swim) moveCrawler(c, dt);
    for (const f of swimmers) moveSwimmer(f, dt);
    tail.rotation[1] = Math.round(Math.sin(time * 1.1) * 2) * 0.25;
    { const g = Math.floor(time * 1.6) % 3; for (let k = 0; k < 3; k++) glints[k].visible = k === g; }
    for (const p of puffs) p.update(renderer, dt);
    world.update(4);
    aim();
    lightLamps();
    if (quiet) return;
    // Shadows under the tables and the people. The light stands over the middle of the market and its map covers
    // all of it, so the map never slides with the camera: the shadow of a table is the same pixels in every frame.
    lights.castShadows(renderer, root, { size: 2048, extent: q('extent', 150), near: 10, far: 420, layers: 2, bias: 0.25 });
    lens.render(dt);
  }
  lights.sun([MID[0] + 95, 150, MID[1] + 25], '#c4d2ff', q('sun', 1.5), [MID[0], 0, MID[1]]);            // the first light, from over the harbour
  aim();
  document.body.classList.add('ready');
  $('loading').classList.add('gone');
  requestAnimationFrame(frame);
}

start().catch((e) => { console.error(e); say('Something went wrong while opening the market: ' + (e?.message ?? e)); });
