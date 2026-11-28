// lagoon/world.js — the place: the bottom of the sea, the water over it, the corals that grow on
// the reef (./corals.js) and the cay with its palms. The bottom is the sim's own shape (shapeAt), so what you
// see is what the animals swim in. Corals and palms are put together from lathes, cones and
// spheres with the skill pack's build.js: there are no model files.

import { Geometry, Node, Texture, material, sphere, cylinder, translate, scale, rotateY, rotateZ } from '@clarity-js/gl';
import { paint, solid } from '../../../../skills/clarity-gl-models/recipes/build.js';
import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';
import { BED_V, BED_F, SURFACE_V, SURFACE_F, BODY_V, BODY_F, EXTENT } from './glsl.js';
import { plant, createCorals } from './corals.js';
import { shapeAt, depthAt, CAY } from './sim.js';

const TAU = Math.PI * 2;

/** The bottom as a round grid: fine where the lagoon and the reef are, coarse out at sea. */
function seabed() {
  const radii = [], SEG = 152;
  for (let r = 0; r < 13.05; r += 0.14) radii.push(r);
  for (let r = 13.7; r < 120; r *= 1.24) radii.push(r);
  const n = radii.length, at = new Float32Array(n * SEG * 8);
  for (let i = 0; i < n; i++) for (let j = 0; j < SEG; j++) {
    const a = (j / SEG) * TAU, x = Math.cos(a) * radii[i], z = Math.sin(a) * radii[i], s = shapeAt(x, z), e = 0.06, o = (i * SEG + j) * 8;
    const nx = depthAt(x + e, z) - depthAt(x - e, z), nz = depthAt(x, z + e) - depthAt(x, z - e), l = Math.hypot(nx, 2 * e, nz);
    at.set([x, -s.depth, z, nx / l, (2 * e) / l, nz / l, s.reef, s.cay], o);
  }
  const count = (n - 1) * SEG * 6, position = new Float32Array(count * 3), normal = new Float32Array(count * 3), kind = new Float32Array(count * 2);
  let v = 0;
  const put = (i, j) => { const o = (i * SEG + (j % SEG)) * 8; position.set(at.subarray(o, o + 3), v * 3); normal.set(at.subarray(o + 3, o + 6), v * 3); kind.set(at.subarray(o + 6, o + 8), v * 2); v++; };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < SEG; j++) { put(i, j); put(i + 1, j + 1); put(i + 1, j); put(i, j); put(i, j + 1); put(i + 1, j + 1); }
  return new Geometry({ attributes: { position: { data: position }, normal: { data: normal }, aKind: { data: kind, size: 2 } } });
}

/** How awake the reef is, as a small picture the shaders read: every coral lights the water round it. */
function lifeMap() {
  const N = 48, data = new Uint8Array(N * N), texture = new Texture({ width: N, data, format: 'r8', filter: 'linear' });
  return {
    texture,
    /** How awake the reef is at (x, z), 0 … 1: the same numbers the shaders read. */
    at(x, z) { const i = Math.max(0, Math.min(N - 1, Math.floor((x / EXTENT * 0.5 + 0.5) * N))), j = Math.max(0, Math.min(N - 1, Math.floor((z / EXTENT * 0.5 + 0.5) * N))); return data[j * N + i] / 255; },
    update(corals, everywhere) {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N * 2 - 1) * EXTENT, z = ((j + 0.5) / N * 2 - 1) * EXTENT;
        let sum = 0.12 * everywhere, w = 0.12;
        for (const c of corals) { const d = (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z); if (d < 9) { const k = Math.exp(-d / 1.3); sum += c.open * k; w += k; } }
        data[j * N + i] = Math.round(255 * Math.min(1, sum / w));
      }
      texture.touch();
    },
  };
}

// ── the cay: three palms and some scrub on a bank of sand ─────────────────────────────────────
function palm(rand, lean) {
  const h = rand.range(0.85, 1.25), parts = [], trunk = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6; trunk.push([lean * t * t * 0.5, h * t]); }
  for (let i = 0; i < 6; i++) {                    // the trunk, in short lengths that follow its lean
    const a = trunk[i], b = trunk[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.08;
    parts.push({ t: translate(rotateZ(translate(cylinder(0.05 - i * 0.004, len, 6, { top: 0.046 - i * 0.004 }), 0, len / 2, 0), -Math.atan2(b[0] - a[0], b[1] - a[1])), a[0], a[1], 0), c: '#8a6a45' });
  }
  const top = trunk[6];
  for (let i = 0; i < 10; i++) {                   // fronds: long blades that droop from the crown
    const a = (i / 10) * TAU + rand.range(-0.2, 0.2), len = rand.range(0.55, 0.8), droop = rand.range(0.25, 0.7);
    const blade = [];
    for (const [u, w] of [[0, 0.02], [0.3, 0.11], [0.65, 0.09], [1, 0]]) blade.push([u * len, -droop * u * u * len * 0.8, w]);
    const t = [];
    for (let k = 0; k < 3; k++) { const p = blade[k], q = blade[k + 1]; t.push(p[0], p[1], p[2], q[0], q[1], q[2], q[0], q[1], -q[2], p[0], p[1], p[2], q[0], q[1], -q[2], p[0], p[1], -p[2]); }
    parts.push({ t: translate(rotateY(translate(t, 0.03, 0, 0), a), top[0], top[1], 0), c: i % 3 ? '#2c7434' : '#4f9440' });
  }
  return parts;
}
function cay(U, seed) {
  const rand = seeded(seed + 55), tris = [], colours = [];
  const add = (t, c, x, y, z, turn = 0) => { rotateY(t, turn); translate(t, x, y, z); for (let i = 0; i < t.length; i++) tris.push(t[i]); colours.push([t.length / 3, c]); };
  const spots = [];
  for (const [along, across, lean] of [[-0.45, 0.05, 0.5], [0.25, -0.1, -0.35], [0.7, 0.12, 0.6]]) {
    const x = CAY.x - Math.sin(CAY.turn) * along + Math.cos(CAY.turn) * across, z = CAY.z + Math.cos(CAY.turn) * along + Math.sin(CAY.turn) * across, y = -depthAt(x, z) - 0.02, turn = rand.range(0, TAU);
    for (const part of palm(rand, lean)) add(part.t, part.c, x, y, z, turn);
    spots.push([x, y, z]);
  }
  for (let i = 0; i < 9; i++) {                    // scrub
    const along = rand.range(-0.9, 0.9), across = rand.range(-0.3, 0.3), x = CAY.x - Math.sin(CAY.turn) * along + Math.cos(CAY.turn) * across, z = CAY.z + Math.cos(CAY.turn) * along + Math.sin(CAY.turn) * across, s = rand.range(0.09, 0.2);
    if (depthAt(x, z) > -0.2) continue;
    add(scale(sphere(1, 1), s, s * 0.6, s), i % 2 ? '#2f6f33' : '#4f8a35', x, -depthAt(x, z), z);
  }
  let k = 0, left = 0, colour = '#fff';
  const geo = solid(tris, 0, { color: paint(tris, () => { if (left === 0) { [left, colour] = colours[k++]; } left--; return colour; }) });
  return { node: new Node(geo, material({ vertex: BODY_V, fragment: BODY_F, uniforms: U, cull: 'none' })), spots, geo };
}

/** U: the uniform boxes every material shares (the sun, the sky, the ripples, the life of the reef). */
export function buildWorld(U, sim, { seed = 1, quality = 'high' } = {}) {
  const root = new Node(), life = lifeMap();
  U.tLife.value = life.texture;
  const ground = seabed();
  const bed = new Node(ground, material({ vertex: BED_V, fragment: BED_F, uniforms: U, cull: 'none' }));
  const surface = new Node(ground, material({ vertex: SURFACE_V, fragment: SURFACE_F, uniforms: U, blend: 'alpha', depthWrite: false, cull: 'none' }));
  surface.order = 30;
  const corals = createCorals(U, plant(sim, seed, shapeAt, { sparse: quality !== 'high' }), seed), island = cay(U, seed);
  root.add(bed, corals.root, island.node, surface);
  life.update(sim.corals, 0);
  return { root, bed, surface, life, corals, palms: island.spots, dispose() { ground.dispose(); corals.dispose(); island.geo.dispose(); life.texture.dispose(); } };
}
