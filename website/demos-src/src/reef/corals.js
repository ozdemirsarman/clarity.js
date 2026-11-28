// reef/corals.js — procedural coral, sponge and plant shapes. Each builder returns one Geometry
// with a `color` attribute (a light→dark gradient the instance colour tints), sitting on y = 0
// so instances can be dropped onto the reef surface.

import { sphere, translate, rotateZ } from '@clarity-js/gl';
import { part, paint, merge, solid, tube, limb, dome } from './shape.js';
import { rng, noise2 } from './noise.js';

const grey = (k) => [k, k, k];
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };

/** Staghorn / acropora: recursive branches, bright tips. */
export function branching(seed = 1, { depth = 4, spread = 0.55, height = 1.6 } = {}) {
  const r = rng(seed);
  const parts = [];
  const shade = (x, y) => grey(0.55 + Math.min(1, y / (height * 1.6)) * 0.45);
  const grow = (from, dir, len, rad, d) => {
    const to = [from[0] + dir[0] * len, from[1] + dir[1] * len, from[2] + dir[2] * len];
    parts.push(paint(limb(from, to, rad, rad * 0.72, 6, d > 0), shade));
    if (d === 0) {
      parts.push(paint(part(translate(sphere(rad * 0.85, 0), to[0], to[1], to[2])), () => grey(1.15)));
      return;
    }
    const n = 2 + (r() < 0.45 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const nd = norm([dir[0] + (r() - 0.5) * spread * 2, dir[1] + r() * 0.4, dir[2] + (r() - 0.5) * spread * 2]);
      if (nd[1] < 0.25) nd[1] = 0.25;
      grow(to, norm(nd), len * (0.7 + r() * 0.2), rad * 0.72, d - 1);
    }
  };
  const trunks = 3 + Math.floor(r() * 3);
  for (let i = 0; i < trunks; i++) {
    const a = (i / trunks) * Math.PI * 2 + r();
    grow([Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15], norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]), height * 0.42, 0.11, depth - 1);
  }
  return merge(parts);
}

/** Brain coral: a dome with meandering grooves. */
export function brain(seed = 2) {
  const p = dome(1, 56, 24), ridges = new Float32Array(p.length / 3);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const w = noise2(x * 3 + seed, z * 3) * 6;
    const ridge = Math.abs(Math.sin(x * 9 + w) * Math.cos(z * 9 - w * 0.7));
    ridges[i / 3] = ridge;
    const k = 1 + ridge * 0.05;
    p[i] = x * k; p[i + 1] = y * k * 0.72; p[i + 2] = z * k;
  }
  const pt = part(p);
  pt.c = new Float32Array(p.length);
  for (let i = 0; i < ridges.length; i++) pt.c[i * 3] = pt.c[i * 3 + 1] = pt.c[i * 3 + 2] = 0.55 + ridges[i] * 0.55;
  return solid(pt);
}

/** Table coral: a wide, wavy plate on a short stem. */
export function table(seed = 3) {
  const plate = tube(1.2, 1.7, 0.16, 48, 1, 'both').p;
  for (let i = 0; i < plate.length; i += 3) {
    const x = plate[i], z = plate[i + 2], rr = Math.hypot(x, z);
    plate[i + 1] += Math.sin(Math.atan2(z, x) * 5 + seed) * 0.08 * rr + rr * rr * 0.03 + 0.87;
  }
  const stem = tube(0.4, 0.22, 0.95, 10);
  return merge([paint(part(plate, 50), (x, y, z) => grey(0.75 + Math.hypot(x, z) * 0.15)), paint(stem, () => grey(0.5))]);
}

/** Tube sponges: open cylinders of different heights. */
export function tubes(seed = 4) {
  const r = rng(seed);
  const parts = [];
  const n = 4 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const h = 0.7 + r() * 1.6;
    const rad = 0.13 + r() * 0.12;
    const a = r() * Math.PI * 2, d = r() * 0.35;
    const p = translate(tube(rad, rad * 1.15, h, 14).p, 0, -h / 2, 0);
    rotateZ(p, (r() - 0.5) * 0.35);
    translate(p, Math.cos(a) * d, h / 2, Math.sin(a) * d);
    parts.push(paint(part(p, 60), (x, y) => grey(0.55 + (y / h) * 0.55)));
  }
  return merge(parts);
}

/** Sea fan (gorgonian): a flat fractal lattice that sways. */
export function fan(seed = 5) {
  const r = rng(seed);
  const parts = [];
  const shade = (x, y) => grey(0.6 + Math.min(1, y / 2.2) * 0.5);
  const grow = (from, ang, len, rad, d) => {
    const to = [from[0] + Math.sin(ang) * len, from[1] + Math.cos(ang) * len, from[2] + (r() - 0.5) * 0.05];
    parts.push(paint(limb(from, to, rad, rad * 0.8, 4), shade));
    if (d === 0) return;
    grow(to, ang - 0.35 - r() * 0.25, len * 0.8, rad * 0.8, d - 1);
    grow(to, ang + 0.35 + r() * 0.25, len * 0.8, rad * 0.8, d - 1);
  };
  grow([0, 0, 0], 0, 0.5, 0.06, 5);
  return merge(parts);
}

/** Anemone: a column with a crown of tentacles (tips glow). */
export function anemone(seed = 6, count = 70) {
  const r = rng(seed);
  const parts = [paint(tube(0.55, 0.45, 0.35, 20, 1, 'top'), () => grey(0.45))];
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.42;
    const h = 0.45 + r() * 0.35;
    const lean = 0.25 + d * 0.9;
    const a0 = [Math.cos(a) * d, 0.33, Math.sin(a) * d];
    const mid = [a0[0] + Math.cos(a) * lean * 0.5, a0[1] + h * 0.55, a0[2] + Math.sin(a) * lean * 0.5];
    const tip = [mid[0] + Math.cos(a) * lean * 0.45, mid[1] + h * 0.45, mid[2] + Math.sin(a) * lean * 0.45];
    parts.push(paint(limb(a0, mid, 0.045, 0.04, 5), () => grey(0.8)));
    parts.push(paint(limb(mid, tip, 0.04, 0.03, 5), () => grey(1.0)));
    parts.push(paint(part(translate(sphere(0.045, 0), tip[0], tip[1], tip[2])), () => grey(1.3)));
  }
  return merge(parts);
}

/** Leather / mushroom coral: a stalk with a ruffled cap. */
export function mushroom(seed = 7) {
  const cap = tube(0.5, 0.95, 0.18, 40, 2, 'both').p;
  for (let i = 0; i < cap.length; i += 3) {
    const x = cap[i], z = cap[i + 2];
    cap[i + 1] += Math.sin(Math.atan2(z, x) * 9 + seed) * 0.07 * Math.hypot(x, z) + 0.53;
  }
  const stalk = tube(0.36, 0.28, 0.6, 14);
  return merge([paint(part(cap, 50), (x, y, z) => grey(0.7 + Math.hypot(x, z) * 0.35)), paint(stalk, () => grey(0.55))]);
}

/** One seagrass blade (instanced by the thousand). */
export function blade() {
  const p = [], at = (side, y) => [side * 0.07 * (1 - y * 0.6), y, y * y * 0.18];
  for (let j = 0; j < 5; j++) {
    const a = at(-1, j / 5), b = at(1, j / 5), c = at(1, (j + 1) / 5), d = at(-1, (j + 1) / 5);
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return solid(paint(part(p), (x, y) => grey(0.45 + y * 0.6)));
}

/** A lumpy boulder. */
export function rock(seed = 9) {
  const p = sphere(1, 4);
  for (let i = 0; i < p.length; i += 3) {
    let x = p[i], y = p[i + 1], z = p[i + 2];
    const k = 0.78 + noise2(x * 1.7 + seed, z * 1.7 + y) * 0.42 + noise2(x * 5 + seed, y * 5) * 0.08;
    x *= k; y *= k; z *= k;
    if (y < -0.15) y = -0.15 + (y + 0.15) * 0.25;
    p[i] = x; p[i + 1] = y * 0.75; p[i + 2] = z;
  }
  // grey stone with patches of pink coralline algae and green turf
  return solid(paint(part(p), (x, y, z) => {
    const k = 0.55 + noise2(x * 3 + seed, z * 3) * 0.35 + Math.max(0, y) * 0.25;
    const pink = noise2(x * 2.2 + seed * 3, z * 2.2 - y) > 0.62;
    const turf = y > 0.35 && noise2(x * 4 - seed, z * 4) > 0.58;
    return pink ? [k * 1.35, k * 0.82, k * 1.1] : turf ? [k * 0.85, k * 1.15, k * 0.8] : [k, k, k];
  }));
}
