// reef/corals.js — procedural coral, sponge and plant geometries. Each builder returns one
// BufferGeometry with a `color` attribute (a light→dark gradient the instance colour tints),
// sitting on y = 0 so instances can be dropped onto the reef surface.

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, noise2 } from './noise.js';

const UP = new THREE.Vector3(0, 1, 0);

function paint(geo, fn) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = fn(pos.getX(i), pos.getY(i), pos.getZ(i));
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function prep(geo) {
  // merge needs the same attribute set everywhere
  if (geo.index) geo = geo.toNonIndexed();
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k);
  return geo;
}

function merge(list) {
  const g = mergeGeometries(list.map(prep), false);
  g.computeBoundingSphere();
  return g;
}

/** A tapered cylinder from a to b with radii ra → rb, shaded by height. */
function limb(a, b, ra, rb, seg = 6, shade = (y) => 1) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, false);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return paint(g, (x, y) => { const s = shade(y); return [s, s, s]; });
}

/** Staghorn / acropora: recursive branches, bright tips. */
export function branching(seed = 1, { depth = 4, spread = 0.55, height = 1.6 } = {}) {
  const r = rng(seed);
  const parts = [];
  const shade = (y) => 0.55 + Math.min(1, y / (height * 1.6)) * 0.45;
  const grow = (from, dir, len, rad, d) => {
    const to = from.clone().addScaledVector(dir, len);
    parts.push(limb(from, to, rad, rad * 0.72, 6, shade));
    if (d === 0) {
      const tip = new THREE.SphereGeometry(rad * 0.85, 6, 4);
      tip.translate(to.x, to.y, to.z);
      parts.push(paint(tip, () => [1.15, 1.15, 1.15]));
      return;
    }
    const n = 2 + (r() < 0.45 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const nd = dir.clone()
        .add(new THREE.Vector3((r() - 0.5) * spread * 2, (r() * 0.4), (r() - 0.5) * spread * 2))
        .normalize();
      if (nd.y < 0.25) nd.y = 0.25;
      grow(to, nd.normalize(), len * (0.7 + r() * 0.2), rad * 0.72, d - 1);
    }
  };
  const trunks = 3 + Math.floor(r() * 3);
  for (let i = 0; i < trunks; i++) {
    const a = (i / trunks) * Math.PI * 2 + r();
    const start = new THREE.Vector3(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15);
    const dir = new THREE.Vector3(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).normalize();
    grow(start, dir, height * 0.42, 0.11, depth - 1);
  }
  return merge(parts);
}

/** Brain coral: a dome with meandering grooves. */
export function brain(seed = 2) {
  const g = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.attributes.position;
  const n = new THREE.Vector3();
  const groove = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    n.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    const w = noise2(n.x * 3 + seed, n.z * 3) * 6;
    const ridge = Math.abs(Math.sin(n.x * 9 + w) * Math.cos(n.z * 9 - w * 0.7));
    groove[i] = ridge;
    n.multiplyScalar(1 + ridge * 0.05);
    pos.setXYZ(i, n.x, n.y * 0.72, n.z);
  }
  g.computeVertexNormals();
  let i = 0;
  return paint(g, () => { const k = 0.55 + groove[i++] * 0.55; return [k, k, k]; });
}

/** Table coral: a wide, wavy plate on a short stem. */
export function table(seed = 3) {
  const plate = new THREE.CylinderGeometry(1.7, 1.2, 0.16, 48, 1);
  const p = plate.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const rr = Math.hypot(x, z);
    p.setY(i, p.getY(i) + Math.sin(a * 5 + seed) * 0.08 * rr + rr * rr * 0.03);
  }
  plate.translate(0, 0.95, 0);
  plate.computeVertexNormals();
  paint(plate, (x, y, z) => { const k = 0.75 + Math.hypot(x, z) * 0.15; return [k, k, k]; });
  const stem = new THREE.CylinderGeometry(0.22, 0.4, 0.95, 10);
  stem.translate(0, 0.47, 0);
  paint(stem, () => [0.5, 0.5, 0.5]);
  return merge([plate, stem]);
}

/** Tube sponges: open cylinders of different heights. */
export function tubes(seed = 4) {
  const r = rng(seed);
  const parts = [];
  const n = 4 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const h = 0.7 + r() * 1.6;
    const rad = 0.13 + r() * 0.12;
    const g = new THREE.CylinderGeometry(rad * 1.15, rad, h, 14, 4, true);
    const a = r() * Math.PI * 2, d = r() * 0.35;
    g.rotateZ((r() - 0.5) * 0.35);
    g.translate(Math.cos(a) * d, h / 2, Math.sin(a) * d);
    parts.push(paint(g, (x, y) => { const k = 0.55 + (y / h) * 0.55; return [k, k, k]; }));
  }
  return merge(parts);
}

/** Sea fan (gorgonian): a flat fractal lattice that sways. */
export function fan(seed = 5) {
  const r = rng(seed);
  const parts = [];
  const shade = (y) => 0.6 + Math.min(1, y / 2.2) * 0.5;
  const grow = (from, ang, len, rad, d) => {
    const to = from.clone().add(new THREE.Vector3(Math.sin(ang) * len, Math.cos(ang) * len, (r() - 0.5) * 0.05));
    parts.push(limb(from, to, rad, rad * 0.8, 4, shade));
    if (d === 0) return;
    grow(to, ang - 0.35 - r() * 0.25, len * 0.8, rad * 0.8, d - 1);
    grow(to, ang + 0.35 + r() * 0.25, len * 0.8, rad * 0.8, d - 1);
  };
  grow(new THREE.Vector3(0, 0, 0), 0, 0.5, 0.06, 5);
  return merge(parts);
}

/** Anemone: a column with a crown of tentacles (tips glow). */
export function anemone(seed = 6, count = 70) {
  const r = rng(seed);
  const parts = [];
  const base = new THREE.CylinderGeometry(0.45, 0.55, 0.35, 20);
  base.translate(0, 0.17, 0);
  parts.push(paint(base, () => [0.45, 0.45, 0.45]));
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.42;
    const h = 0.45 + r() * 0.35;
    const lean = 0.25 + d * 0.9;
    const a0 = new THREE.Vector3(Math.cos(a) * d, 0.33, Math.sin(a) * d);
    const mid = a0.clone().add(new THREE.Vector3(Math.cos(a) * lean * 0.5, h * 0.55, Math.sin(a) * lean * 0.5));
    const tip = mid.clone().add(new THREE.Vector3(Math.cos(a) * lean * 0.45, h * 0.45, Math.sin(a) * lean * 0.45));
    parts.push(limb(a0, mid, 0.045, 0.04, 5, () => 0.8));
    parts.push(limb(mid, tip, 0.04, 0.03, 5, () => 1.0));
    const t = new THREE.SphereGeometry(0.045, 6, 4);
    t.translate(tip.x, tip.y, tip.z);
    parts.push(paint(t, () => [1.3, 1.3, 1.3]));
  }
  return merge(parts);
}

/** Leather / mushroom coral: a stalk with a ruffled cap. */
export function mushroom(seed = 7) {
  const cap = new THREE.CylinderGeometry(0.95, 0.5, 0.18, 40, 2);
  const p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x), rr = Math.hypot(x, z);
    p.setY(i, p.getY(i) + Math.sin(a * 9 + seed) * 0.07 * rr);
  }
  cap.translate(0, 0.62, 0);
  cap.computeVertexNormals();
  paint(cap, (x, y, z) => { const k = 0.7 + Math.hypot(x, z) * 0.35; return [k, k, k]; });
  const stalk = new THREE.CylinderGeometry(0.28, 0.36, 0.6, 14);
  stalk.translate(0, 0.3, 0);
  paint(stalk, () => [0.55, 0.55, 0.55]);
  return merge([cap, stalk]);
}

/** One seagrass blade (instanced by the thousand). */
export function blade() {
  const g = new THREE.PlaneGeometry(0.14, 1, 1, 5);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.6)); p.setZ(i, y * y * 0.18); }
  g.computeVertexNormals();
  return paint(g, (x, y) => { const k = 0.45 + y * 0.6; return [k, k, k]; });
}

/** A lumpy boulder. */
export function rock(seed = 9) {
  let g = new THREE.IcosahedronGeometry(1, 4);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);           // shared vertices → smooth, not faceted
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), p.getZ(i));
    const k = 0.78 + noise2(v.x * 1.7 + seed, v.z * 1.7 + v.y) * 0.42 + noise2(v.x * 5 + seed, v.y * 5) * 0.08;
    v.multiplyScalar(k);
    if (v.y < -0.15) v.y = -0.15 + (v.y + 0.15) * 0.25;
    p.setXYZ(i, v.x, v.y * 0.75, v.z);
  }
  g.computeVertexNormals();
  // grey stone with patches of pink coralline algae and green turf
  return paint(g, (x, y, z) => {
    const k = 0.55 + noise2(x * 3 + seed, z * 3) * 0.35 + Math.max(0, y) * 0.25;
    const pink = noise2(x * 2.2 + seed * 3, z * 2.2 - y) > 0.62;
    const turf = y > 0.35 && noise2(x * 4 - seed, z * 4) > 0.58;
    return pink ? [k * 1.35, k * 0.82, k * 1.1] : turf ? [k * 0.85, k * 1.15, k * 0.8] : [k, k, k];
  });
}
