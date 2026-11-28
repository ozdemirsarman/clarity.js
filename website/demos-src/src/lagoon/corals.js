// lagoon/corals.js — the corals, by kind, modelled the way each one grows.
//
// Stony corals with small polyps (SPS): staghorn and table Acropora, plating Montipora,
// cauliflower Pocillopora. Stony corals with large polyps (LPS): brain, hammer and torch
// (Euphyllia), bubble (Plerogyra), plate (Fungia). Soft corals: toadstool leather (Sarcophyton),
// finger leather (Sinularia), a sea fan, and pulsing Xenia.
//
// A colony is one geometry, drawn once for all the colonies of its kind. Beside position and
// normal every corner carries what the shader needs to bring it to life (./glsl.js CORAL_V):
//   aSkin  tone (0 groove … 1 ridge), glow (tips, mouths, polyps: the accent colour, and what
//          fluoresces at night), pulse (Xenia's hands, a bubble's breathing), pattern (1 the
//          valleys of a brain, 2 the septa of a plate, 4 the pores of an SPS, 9 bare rock)
//   aRoot  the point this corner hangs from: a tentacle draws in to it and sways about it
//   aFlex  how much it sways, how much of it is polyp (draws in when the colony is closed), and
//          a number of its own so that neighbours do not move as one
// and every colony carries its two colours, how far it has grown, and a number of its own.

import { Geometry, Node, material, sphere, lathe, normals } from '@clarity-js/gl';
import { copies } from '../../../../skills/clarity-gl-models/recipes/build.js';
import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';
import { CORAL_V, CORAL_F, SHADE_V, SHADE_F } from './glsl.js';

const TAU = Math.PI * 2;
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const along = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
const near = (to, reach) => (x, y, z) => Math.max(0, 1 - Math.hypot(x - to[0], y - to[1], z - to[2]) / reach);

/** Collects the parts of one colony. skin: tone and glow may be numbers or (x, y, z) → number. */
function colony() {
  const P = [], S = [], R = [], F = [];
  const c = {
    add(tris, { tone = 0.7, glow = 0, pulse = 0, pattern = 0, root = null, sway = 0, polyp = 0, phase = 0 } = {}) {
      for (let i = 0; i < tris.length; i += 3) {
        const x = tris[i], y = tris[i + 1], z = tris[i + 2];
        P.push(x, y, z);
        S.push(typeof tone === 'function' ? tone(x, y, z) : tone, typeof glow === 'function' ? glow(x, y, z) : glow, pulse, pattern);
        if (root) R.push(root[0], root[1], root[2]); else R.push(x, y, z);
        F.push(sway, polyp, phase);
      }
      return c;
    },
    build(crease = 55) {
      return { triangles: P.length / 9, attributes: { position: { data: new Float32Array(P) }, normal: { data: normals(P, crease) }, aSkin: { data: new Float32Array(S), size: 4 }, aRoot: { data: new Float32Array(R) }, aFlex: { data: new Float32Array(F) } } };
    },
  };
  return c;
}

/** A tapering limb through points, with a radius at each, closed at its far end: a branch, a stalk, a tentacle. */
function limb(points, radii, sides = 5) {
  const out = [], rings = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], t = unit([0, 1, 2].map((k) => points[Math.min(points.length - 1, i + 1)][k] - points[Math.max(0, i - 1)][k]));
    const ref = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = unit([t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]]);
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], ring = [];
    for (let k = 0; k < sides; k++) { const a = (k / sides) * TAU, ca = Math.cos(a) * radii[i], sa = Math.sin(a) * radii[i]; ring.push([p[0] + u[0] * ca + v[0] * sa, p[1] + u[1] * ca + v[1] * sa, p[2] + u[2] * ca + v[2] * sa]); }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % sides], c = rings[i + 1][(k + 1) % sides], d = rings[i + 1][k];
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const last = rings[rings.length - 1], tip = points[points.length - 1];
  for (let k = 0; k < sides; k++) out.push(...tip, ...last[k], ...last[(k + 1) % sides]);
  return out;
}
/** A thin sheet from a grid of points, with both its faces: a plate, a blade. at(i, j) → [x, y, z]. */
function sheet(rows, cols, at) {
  const out = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    out.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
  }
  return out;
}
const ball = (r, at, sx = 1, sy = 1, sz = 1, detail = 0) => { const t = sphere(r, detail); for (let i = 0; i < t.length; i += 3) { t[i] = t[i] * sx + at[0]; t[i + 1] = t[i + 1] * sy + at[1]; t[i + 2] = t[i + 2] * sz + at[2]; } return t; };
const mound = (c, r, h, tone = 0.3) => c.add(ball(1, [0, 0, 0], r, h, r, 1).map((v, i) => (i % 3 === 1 ? Math.max(0, v) : v)), { tone, pattern: 9 });

// ── stony corals, small polyps ───────────────────────────────────────────────────────────
function staghorn(rand) {                         // Acropora: antlers, each ending in one pale growing tip
  const c = colony();
  const grow = (from, dir, len, r, depth) => {
    const to = along(from, dir, len), mid = along(along(from, dir, len * 0.5), [rand.range(-1, 1), 0, rand.range(-1, 1)], 0.035);
    c.add(limb([from, mid, to], [r, r * 0.82, depth ? r * 0.66 : r * 0.3], 5), { tone: (x, y) => 0.42 + 0.45 * y, glow: depth ? 0 : near(to, len * 0.5), pattern: 4 });
    if (!depth) return;
    for (let k = 0; k < 2; k++) grow(to, unit([dir[0] + rand.range(-0.8, 0.8), dir[1] * 0.9 + 0.45, dir[2] + rand.range(-0.8, 0.8)]), len * rand.range(0.62, 0.8), r * 0.66, depth - 1);
    if (rand() < 0.55) grow(mid, unit([dir[0] + rand.range(-1, 1), 0.7, dir[2] + rand.range(-1, 1)]), len * 0.5, r * 0.55, 0);
  };
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + rand.range(-0.3, 0.3); grow([Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], unit([Math.cos(a) * 0.8, 0.62, Math.sin(a) * 0.8]), 0.42, 0.085, 2); }
  return c.build(60);
}
function table(rand) {                            // Acropora hyacinthus: a plate on a stalk, bristling with short branchlets
  const c = colony();
  c.add(limb([[0, 0, 0], [0.03, 0.2, 0], [0, 0.42, 0]], [0.2, 0.15, 0.22], 7), { tone: 0.35, pattern: 9 });
  c.add(lathe([[0, 0.4], [0.5, 0.41], [0.94, 0.47], [1, 0.5], [0.95, 0.53], [0.5, 0.48], [0, 0.47]], 20), { tone: (x, y, z) => 0.5 + 0.3 * Math.hypot(x, z), glow: (x, y, z) => Math.max(0, Math.hypot(x, z) - 0.86) * 5, pattern: 4 });
  for (const [r, n] of [[0.16, 5], [0.36, 10], [0.56, 15], [0.75, 19], [0.9, 22]]) for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + r * 9, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.47 + 0.06 * r * r, h = rand.range(0.07, 0.12), tip = [x + Math.cos(a) * 0.02, y + h, z + Math.sin(a) * 0.02];
    c.add(limb([[x, y, z], tip], [0.03, 0.012], 3), { tone: 0.8, glow: near(tip, h * 0.8), pattern: 4 });
  }
  return c.build(50);
}
function montipora(rand) {                        // plating Montipora: thin cups whorled one inside the next, pale at the rim
  const c = colony();
  for (let k = 0; k < 4; k++) {
    const turn = k * 1.9 + rand.range(-0.3, 0.3), reach = 0.5 + 0.16 * k, lift = 0.5 - 0.09 * k, wave = rand.range(0, TAU);
    const at = (i, j) => { const u = i / 5, a = turn + (j / 10 - 0.5) * 2.7, r = 0.1 + u * reach; return [Math.cos(a) * r, 0.04 + u * u * lift + 0.035 * u * Math.sin(a * 5 + wave), Math.sin(a) * r]; };
    c.add(sheet(5, 10, at), { tone: (x, y, z) => 0.55 + 0.25 * Math.sin(Math.atan2(z, x) * 26), glow: (x, y, z) => Math.max(0, (Math.hypot(x, z) - (0.1 + reach) * 0.84) * 9), pattern: 4 });
  }
  return c.build(70);
}
function pocillopora(rand) {                      // cauliflower coral: a tight head of stubby, knobbed branches
  const c = colony();
  for (let i = 0; i < 14; i++) {
    const a = rand.range(0, TAU), out = i < 3 ? 0.15 : rand.range(0.45, 1), d = unit([Math.cos(a) * out, 1.15 - out * 0.55, Math.sin(a) * out]), len = rand.range(0.5, 0.74), to = along([0, 0, 0], d, len);
    c.add(limb([[d[0] * 0.08, 0, d[2] * 0.08], along([0, 0, 0], d, len * 0.6), to], [0.13, 0.12, 0.1], 5), { tone: (x, y) => 0.4 + 0.5 * y, pattern: 4 });
    c.add(ball(0.15, to, 1.1, 0.9, 1.1), { tone: 0.9, glow: 0.45, pattern: 4 });
    if (i % 2) c.add(ball(0.1, along(to, unit([d[2], 0.3, -d[0]]), 0.14)), { tone: 0.9, glow: 0.45, pattern: 4 });
  }
  return c.build(180);
}

// ── stony corals, large polyps ───────────────────────────────────────────────────────────
function brain() {                                // a dome of winding ridges, with bright valleys between them
  const c = colony();
  c.add(ball(1, [0, 0, 0], 1, 0.7, 1, 2).map((v, i) => (i % 3 === 1 ? Math.max(0, v) : v)), { tone: 0.7, pattern: 1 });
  return c.build(180);
}
function euphyllia(tips) {                        // hammer and torch: a head of long tentacles, each with its own tip
  return (rand) => {
    const c = colony();
    mound(c, 0.5, 0.3);
    for (let i = 0; i < 28; i++) {
      const a = rand.range(0, TAU), lean = Math.sqrt(rand()) * 1.05, d = unit([Math.cos(a) * lean, 1.05 - lean * 0.45, Math.sin(a) * lean]);
      const root = [d[0] * 0.42, d[1] * 0.26, d[2] * 0.42], len = rand.range(0.42, 0.72) * (tips === 'ball' ? 1.15 : 1), to = along(root, d, len), phase = rand();
      const how = { root, sway: 1, polyp: 1, phase };
      c.add(limb([root, along(root, d, len * 0.55), to], [0.05, 0.04, 0.034], 4), { ...how, tone: 0.55, glow: 0.12 });
      const t = tips === 'ball' ? ball(0.062, to, 1, 1, 1) : ball(1, to, 0.125 * Math.abs(Math.cos(a * 3)) + 0.05, 0.05, 0.125 * Math.abs(Math.sin(a * 3)) + 0.05);
      c.add(t, { ...how, tone: 1, glow: 1 });
    }
    return c.build(180);
  };
}
function bubble(rand) {                           // Plerogyra: a cluster of pearls that fill by day
  const c = colony();
  mound(c, 0.6, 0.22);
  for (let i = 0; i < 24; i++) {
    const a = rand.range(0, TAU), lean = Math.sqrt(rand()), d = unit([Math.cos(a) * lean, 1.1 - lean * 0.6, Math.sin(a) * lean]), root = [d[0] * 0.5, d[1] * 0.2, d[2] * 0.5], r = rand.range(0.13, 0.21);
    c.add(ball(r, along(root, d, r * 0.85), 1, 1.08, 1), { root, sway: 0.12, polyp: 1, phase: rand(), pulse: 0.1, tone: (x, y) => 0.75 + 0.25 * Math.sin(y * 60), glow: 0.3 });
  }
  return c.build(180);
}
function plate() {                                // Fungia: one polyp, a disc of fine walls running to a mouth
  const c = colony();
  c.add(lathe([[0, 0], [0.9, 0], [1, 0.07], [0.84, 0.2], [0.45, 0.29], [0, 0.31]], 24), { tone: 0.7, pattern: 2 });
  return c.build(60);
}

// ── soft corals ───────────────────────────────────────────────────────────────────────
function toadstool(rand) {                        // Sarcophyton: a leather cap on a stalk, folded at the rim, with a lawn of polyps
  const c = colony(), fold = rand.range(0, TAU);
  const top = (r, a) => 0.6 + 0.2 * (1 - r * r) + 0.1 * Math.sin(a * 4 + fold) * r * r * r;
  c.add(limb([[0, 0, 0], [0.04, 0.22, 0.02], [0.02, 0.45, 0], [0, 0.66, 0]], [0.3, 0.24, 0.24, 0.36], 8), { tone: 0.5 });
  const edge = (a) => 1 + 0.07 * Math.sin(a * 4 + fold + 1);
  c.add(sheet(5, 18, (i, j) => { const r = i / 5, a = (j / 18) * TAU; return [Math.cos(a) * r * edge(a), top(r, a), Math.sin(a) * r * edge(a)]; }).filter((_, k) => k % 36 >= 18), { tone: (x, y, z) => 0.62 + 0.25 * Math.hypot(x, z) });
  c.add(sheet(5, 18, (i, j) => { const r = i / 5, a = (j / 18) * TAU; return [Math.cos(a) * r * edge(a), top(r, a) - 0.05 - 0.12 * (1 - r), Math.sin(a) * r * edge(a)]; }).filter((_, k) => k % 36 < 18), { tone: 0.4 });
  for (let i = 0; i < 52; i++) {                 // the polyps: hair-fine, drawn right in when it is closed
    const r = Math.sqrt(rand()) * 0.93, a = rand.range(0, TAU), root = [Math.cos(a) * r * edge(a), top(r, a), Math.sin(a) * r * edge(a)], tip = [root[0] + Math.cos(a) * 0.04 * r, root[1] + rand.range(0.11, 0.17), root[2] + Math.sin(a) * 0.04 * r];
    c.add(limb([root, tip], [0.016, 0.009], 3), { root, sway: 1, polyp: 1, phase: rand(), tone: 0.9, glow: near(tip, 0.1) });
  }
  return c.build(70);
}
function finger(rand) {                           // Sinularia: soft lobed fingers on a short trunk
  const c = colony();
  c.add(limb([[0, 0, 0], [0.02, 0.16, 0], [0, 0.3, 0]], [0.26, 0.22, 0.25], 7), { tone: 0.45 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand.range(-0.25, 0.25), out = i < 2 ? 0.2 : rand.range(0.5, 0.95), d = unit([Math.cos(a) * out, 1, Math.sin(a) * out]), root = [d[0] * 0.14, 0.26, d[2] * 0.14], len = rand.range(0.5, 0.85), how = { root, sway: 0.5, phase: rand() };
    const mid = along(root, d, len * 0.5), to = along(along(root, d, len), [Math.cos(a), 0.1, Math.sin(a)], 0.06);
    c.add(limb([root, mid, along(root, d, len * 0.82), to], [0.1, 0.1, 0.085, 0.05], 6), { ...how, tone: (x, y) => 0.5 + 0.4 * y, glow: 0.2, pattern: 4 });
    if (i % 3 === 0) { const side = unit([d[2], 0.8, -d[0]]), end = along(mid, side, len * 0.4); c.add(limb([mid, along(mid, side, len * 0.22), end], [0.07, 0.07, 0.04], 5), { ...how, tone: 0.8, glow: 0.2, pattern: 4 }); }
  }
  return c.build(180);
}
function seafan(rand) {                           // a gorgonian: branches in one plane, standing across the current
  const c = colony(), how = { root: [0, 0, 0], sway: 0.3, phase: rand() };
  const grow = (from, angle, len, r, depth) => {
    const to = [from[0] + Math.sin(angle) * len, from[1] + Math.cos(angle) * len, from[2] + rand.range(-0.02, 0.02)];
    c.add(limb([from, to], [r, r * 0.72], 3), { ...how, tone: 0.65, glow: 0.3, pattern: 4 });
    if (!depth) return;
    grow(to, angle + rand.range(0.22, 0.5), len * rand.range(0.7, 0.86), r * 0.72, depth - 1);
    grow(to, angle - rand.range(0.22, 0.5), len * rand.range(0.7, 0.86), r * 0.72, depth - 1);
    if (depth > 2 && rand() < 0.6) grow(to, angle + rand.range(-0.12, 0.12), len * 0.8, r * 0.72, depth - 2);
  };
  grow([0, 0, 0], 0, 0.34, 0.05, 4);
  return c.build(180);
}
function xenia(rand) {                            // pulsing Xenia: stalks topped with hands that open and close
  const c = colony();
  mound(c, 0.3, 0.14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rand.range(-0.3, 0.3), out = i === 0 ? 0 : rand.range(0.35, 0.8), d = unit([Math.cos(a) * out, 1, Math.sin(a) * out]), len = rand.range(0.45, 0.8), top = along([d[0] * 0.1, 0.08, d[2] * 0.1], d, len), phase = rand();
    c.add(limb([[d[0] * 0.1, 0.08, d[2] * 0.1], along([0, 0.08, 0], d, len * 0.5), top], [0.06, 0.05, 0.055], 5), { tone: 0.55 });
    for (let k = 0; k < 8; k++) {                 // eight feathered tentacles to a hand
      const b = (k / 8) * TAU, o = [Math.cos(b), 0, Math.sin(b)], w = [-o[2] * 0.035, 0, o[0] * 0.035];
      const at = (i2, j) => { const u = i2 / 2, p = [top[0] + o[0] * 0.24 * u, top[1] + 0.1 * u + 0.05 * u * u, top[2] + o[2] * 0.24 * u], s = (j - 0.5) * 2 * (1 - u * 0.85); return [p[0] + w[0] * s, p[1], p[2] + w[2] * s]; };
      c.add(sheet(2, 1, at), { root: top, sway: 0.5, polyp: 1, phase, pulse: 1, tone: 0.9, glow: (x, y, z) => Math.min(1, Math.hypot(x - top[0], z - top[2]) * 3.2) });
    }
  }
  return c.build(60);
}
function rock() {                                 // live rock: a low mound for a coral head to stand on
  const c = colony(), t = ball(1, [0, 0, 0], 1, 1, 1, 2);
  for (let i = 0; i < t.length; i += 3) { const k = 1 + 0.1 * Math.sin(t[i] * 5.1 + t[i + 2] * 3.3) * Math.cos(t[i + 2] * 4.7); t[i] *= k; t[i + 2] *= k; t[i + 1] = Math.max(0, t[i + 1]) * k; }
  c.add(t, { tone: 0.6, pattern: 9 });
  return c.build(180);
}

/** Every kind: who it is, how to build it, how tall it stands for its width, and the colours it comes in [body, accent]. */
export const KINDS = [
  { name: 'staghorn', group: 'SPS', make: staghorn, tall: 1.05, colours: [['#a98862', '#dbe9ff'], ['#6c72c2', '#ece1ff'], ['#74a862', '#f1ffcf']] },
  { name: 'table', group: 'SPS', make: table, tall: 0.62, colours: [['#8d9660', '#f3ebca'], ['#a87a66', '#ffe3d6'], ['#5f8fa6', '#d9f4ff']] },
  { name: 'montipora', group: 'SPS', make: montipora, tall: 0.6, colours: [['#d2642b', '#ffe4b5'], ['#4e9648', '#d8ffc2'], ['#7a54a6', '#e2d2ff']] },
  { name: 'pocillopora', group: 'SPS', make: pocillopora, tall: 0.85, colours: [['#d2738e', '#ffd9e3'], ['#cfae80', '#fff0d2'], ['#8fb37a', '#ecffd8']] },
  { name: 'brain', group: 'LPS', make: brain, tall: 0.7, colours: [['#96663f', '#55e389'], ['#7a3d57', '#9df26c'], ['#5b6f8c', '#f2d45a']] },
  { name: 'hammer', group: 'LPS', make: euphyllia('hammer'), tall: 1.0, colours: [['#75683c', '#bdf25c'], ['#5f7a52', '#f1c463'], ['#6b5d86', '#7ff0c6']] },
  { name: 'torch', group: 'LPS', make: euphyllia('ball'), tall: 1.1, colours: [['#6b587f', '#80f3c6'], ['#74603f', '#ff9fd2'], ['#3f6f73', '#f6e36a']] },
  { name: 'bubble', group: 'LPS', make: bubble, tall: 0.62, colours: [['#e7eee2', '#c2efd0'], ['#e9e3d2', '#f4f0c8']] },
  { name: 'plate', group: 'LPS', make: plate, tall: 0.32, colours: [['#b36f3c', '#f7dba8'], ['#689f65', '#b98ff2'], ['#b5527a', '#ffd9a0']] },
  { name: 'toadstool', group: 'soft', make: toadstool, tall: 1.0, colours: [['#c6a473', '#eaf4a9'], ['#b9ad7d', '#c9f7c0'], ['#d1b08f', '#fff1c9']] },
  { name: 'finger', group: 'soft', make: finger, tall: 1.15, colours: [['#d3b3a0', '#f6e9dd'], ['#9cb287', '#e9f6d2'], ['#b99ac4', '#f0e2f7']] },
  { name: 'seafan', group: 'soft', make: seafan, tall: 1.35, colours: [['#8840a0', '#f5efe6'], ['#c5432e', '#ffe9c9'], ['#dba02c', '#fff6d6']] },
  { name: 'xenia', group: 'soft', make: xenia, tall: 1.0, colours: [['#cbbdab', '#f6f0e8'], ['#b5a5c8', '#f1e9fb'], ['#a9c0c4', '#eefafa']] },
];
const INDEX = Object.fromEntries(KINDS.map((k, i) => [k.name, i]));
// where each grows: SPS up in the light and the surge, LPS and soft corals in the shelter of the lagoon
const CREST = ['staghorn', 'table', 'table', 'montipora', 'pocillopora', 'staghorn', 'finger', 'seafan'];
const FLAT = ['pocillopora', 'montipora', 'toadstool', 'xenia', 'brain', 'finger', 'plate', 'table', 'hammer'];
const BOMMIE = ['brain', 'hammer', 'toadstool', 'torch', 'bubble', 'xenia', 'seafan', 'finger'];
const BESIDE = ['plate', 'bubble', 'torch', 'xenia', 'montipora', 'pocillopora', 'hammer', 'toadstool', 'brain', 'plate'];

/** Where every colony stands: the sim's corals, company for the ones alone on the sand, and the reef itself. */
export function plant(sim, seed, shapeAt, { sparse = false } = {}) {
  const rand = seeded(seed + 101), list = [], rocks = [];
  const put = (x, z, name, size, lift = 0) => { const k = INDEX[name], kind = KINDS[k], pair = rand.pick(kind.colours), depth = shapeAt(x, z).depth; list.push({ x, z, kind: k, size, lift, high: Math.min(size, Math.max(0.05, (depth - lift - 0.08) / kind.tall)), depth, base: pair[0], accent: pair[1], heading: rand.range(0, TAU), seed: rand() }); };
  let alone = 0;
  sim.corals.forEach((c, i) => {
    if (c.alone) {                                // a coral head on the sand: one big colony on live rock, with smaller ones round it
      const R = rand.range(0.62, 0.78), H = R * 0.3;
      rocks.push({ x: c.x, z: c.z, size: R, high: H, depth: shapeAt(c.x, c.z).depth, base: '#9a8d88' });
      put(c.x, c.z, BOMMIE[alone++ % BOMMIE.length], rand.range(0.6, 0.72), H * 0.9);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + rand.range(-0.3, 0.3), r = rand.range(0.62, 1.25) * R; put(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, BESIDE[(alone * 3 + k) % BESIDE.length], rand.range(0.24, 0.36), H * Math.sqrt(Math.max(0, 1 - (r / R) ** 2)) * 0.85); }
    } else put(c.x, c.z, CREST[i % CREST.length], c.size * 0.5);
  });
  const want = sparse ? 190 : 330;
  for (let i = 0; i < 700 && list.length < want; i++) {
    const a = rand.range(0, TAU), r = rand.range(5.95, 8.7), x = Math.cos(a) * r, z = Math.sin(a) * r, s = shapeAt(x, z);
    if (s.reef < 0.35 || s.cay > 0.05 || s.depth < 0.22) continue;
    put(x, z, rand.pick(r > 6.9 ? CREST : FLAT), rand.range(0.14, 0.36));
  }
  return { list, rocks };
}

/**
 * The colonies as nodes: one draw call a kind, a rock under each coral head, and a soft shadow
 * beside every colony. update(dt, lifeAt) lets them grow where the water has had food in it.
 */
export function createCorals(U, { list, rocks }, seed) {
  const root = new Node(), rand = seeded(seed + 303), beds = [], made = [];
  const mat = material({ vertex: CORAL_V, fragment: CORAL_F, uniforms: U });
  const stand = (model, mine, grown) => {
    const n = mine.length, tint = new Float32Array(n * 3).fill(1), grow = new Float32Array(n * 2);
    const base = new Geometry({ attributes: { ...model.attributes, aTint: { data: tint, instanced: true }, aGrow: { data: grow, size: 2, instanced: true, dynamic: true } } });
    const bed = copies(base, n, { colors: true });
    mine.forEach((c, i) => {
      bed.set(i, { position: [c.x, -c.depth - 0.02 + (c.lift || 0), c.z], heading: c.heading ?? 0, scale: [c.size, c.high ?? c.size, c.size], color: c.base ?? '#3d362b' });
      if (c.accent) { const a = accentOf(c.accent); tint.set(a, i * 3); }
      grow[i * 2] = grown; grow[i * 2 + 1] = c.seed ?? rand();
    });
    bed.commit();
    made.push(base, bed);
    root.add(new Node(bed.geometry, mat));
    return { bed, grow, mine, triangles: model.triangles * n };
  };
  const hex = (h) => [1, 3, 5].map((k) => { const v = parseInt(h.slice(k, k + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const accentOf = hex;
  let triangles = 0;
  KINDS.forEach((kind, k) => { const mine = list.filter((c) => c.kind === k); if (mine.length) { const b = stand(kind.make(seeded(seed * 7 + k)), mine, 0.34); beds.push(b); triangles += b.triangles; } });
  stand(rock(), rocks, 1);

  // each colony throws a soft shadow on the bottom beside it; the shader slides it as the sun moves
  const quad = new Geometry({ attributes: { position: { data: new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1]) } } }), shades = copies(quad, list.length, { colors: true });
  list.forEach((c, i) => shades.set(i, { position: [c.x, -c.depth + 0.025, c.z], scale: [c.size * 1.2, 1, c.size * 1.2], color: [0.5, KINDS[c.kind].tall * c.high * 0.5, 0] }));
  shades.commit();
  const shade = new Node(shades.geometry, material({ vertex: SHADE_V, fragment: SHADE_F, uniforms: U, blend: 'alpha', depthWrite: false, cull: 'none', polygonOffset: [-2, -2] }));
  shade.order = 4;
  root.add(shade);
  made.push(quad, shades);

  let timer = 0;
  return {
    root, count: list.length, triangles, kinds: beds.length,
    /** The mean growth of all colonies, 0.34 (a frag) … 1 (full grown). */
    get grown() { let s = 0, n = 0; for (const b of beds) for (let i = 0; i < b.mine.length; i++) { s += b.grow[i * 2]; n++; } return n ? s / n : 0; },
    /** Colonies grow where the reef is awake: lifeAt(x, z) → 0 … 1. A frag is full grown after about a minute of good water. */
    update(dt, lifeAt) {
      timer += dt;
      if (timer < 0.25) return;
      for (const b of beds) {
        for (let i = 0; i < b.mine.length; i++) { const c = b.mine[i], g = b.grow[i * 2]; if (g < 1) b.grow[i * 2] = Math.min(1, g + timer * 0.013 * lifeAt(c.x, c.z) * (0.7 + 0.6 * c.seed)); }
        b.bed.geometry.touch('aGrow');
      }
      timer = 0;
    },
    dispose() { for (const g of made) g.dispose(); },
  };
}
