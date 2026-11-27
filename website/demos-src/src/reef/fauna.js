// reef/fauna.js — the reef's inhabitants. Every creature is procedural geometry with
// vertex colours; fish wag their tails and rays flap their wings in the vertex shader.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reefMaterial } from './materials.js';
import { rng, clamp, lerp, noise2 } from './noise.js';
import { SURFACE, REEF_R } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function colorize(geo, fn) {
  const p = geo.attributes.position;
  const c = new Float32Array(p.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    col.set(fn(p.getX(i), p.getY(i), p.getZ(i)));
    c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
const clean = (g) => {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
};
const merge = (list) => { const g = mergeGeometries(list.map(clean), false); g.computeBoundingSphere(); return g; };

function fin(points, thick = 0.02) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  return g;
}

/**
 * A fish facing +z: an ellipsoid body, a forked tail and fins.
 * pattern(x, y, z) → colour (in the body's unit space: z -1 tail … +1 snout).
 */
export function fishGeometry({ len = 1, h = 0.55, w = 0.28, pattern, tail = 'fork', dorsal = true } = {}) {
  const body = new THREE.SphereGeometry(1, 20, 12);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const taper = z < 0 ? 1 - (-z) * 0.55 : 1 - z * z * 0.25;
    p.setXYZ(i, x * w * taper, y * h * taper, z * len * 0.5);
  }
  body.computeVertexNormals();
  colorize(body, (x, y, z) => pattern(x / w, y / h, z / (len * 0.5)));
  const parts = [body];
  const tc = pattern(0, 0, -1.2);
  const tailG = tail === 'fork'
    ? fin([[0, 0], [0.42, 0.34], [0.3, 0.02], [0.42, -0.34]], 0.02)
    : fin([[0, 0], [0.36, 0.28], [0.36, -0.28]], 0.02);
  tailG.rotateY(-Math.PI / 2);
  tailG.scale(1, h * 1.6, len * 0.55);
  tailG.translate(0, 0, -len * 0.5 + 0.04);
  parts.push(colorize(tailG, () => tc));
  if (dorsal) {
    const d = fin([[-0.25, 0], [0.2, 0], [-0.1, 0.22]], 0.015);
    d.rotateY(-Math.PI / 2);
    d.scale(1, h * 1.4, len * 0.8);
    d.translate(0, h * 0.85, 0);
    parts.push(colorize(d, () => pattern(0, 1.1, 0)));
  }
  for (const sx of [1, -1]) {
    const pf = fin([[0, 0], [0.22, 0.05], [0.18, -0.12]], 0.01);
    pf.rotateX(Math.PI / 2);
    pf.rotateZ(sx > 0 ? 0.35 : Math.PI - 0.35);
    pf.translate(sx * w * 0.8, -h * 0.15, len * 0.08);
    parts.push(colorize(pf, () => pattern(0.9, -0.2, 0.1)));
  }
  const eyeL = new THREE.SphereGeometry(0.05 * len, 6, 4); eyeL.translate(w * 0.75, h * 0.25, len * 0.32);
  const eyeR = new THREE.SphereGeometry(0.05 * len, 6, 4); eyeR.translate(-w * 0.75, h * 0.25, len * 0.32);
  parts.push(colorize(eyeL, () => '#0a0a12'), colorize(eyeR, () => '#0a0a12'));
  return merge(parts);
}

const SPECIES_PATTERNS = {
  blueTang: (x, y, z) => (z < -0.82 ? '#ffd21f' : (y > 0.25 && z < 0.4 && z > -0.6 && Math.abs(y - 0.45 + z * 0.2) < 0.18) ? '#0b1a4a' : '#1f63ff'),
  yellowTang: () => '#ffd51a',
  anthias: (x, y, z) => (y > 0.55 ? '#ff4fa3' : '#ff8a5c'),
  chromis: (x, y, z) => (y > 0.2 ? '#38d6c3' : '#9fe9ff'),
  clown: (x, y, z) => (Math.abs(z - 0.5) < 0.09 || Math.abs(z + 0.05) < 0.1 || z < -0.78 ? (Math.abs(z - 0.5) < 0.06 || Math.abs(z + 0.05) < 0.07 || z < -0.85 ? '#ffffff' : '#111111') : '#ff7a12'),
  player: (x, y, z) => (z > -0.05 ? (z > 0.75 ? '#c56bff' : '#8b2cff') : '#ffd400'),
};

// ─── Schools ─────────────────────────────────────────────────────────────────

class School {
  constructor(geo, mat, n, home, { radius = 10, size = 4, speed = 2.2, scale = 0.35, seed = 1, y = 4 } = {}) {
    const r = rng(seed);
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.n = n; this.home = home; this.radius = radius; this.speed = speed; this.y = y;
    this.scales = new Float32Array(n);
    this.offs = []; this.pos = []; this.vel = []; this.q = [];
    this.center = home.clone();
    this.seed = seed;
    for (let i = 0; i < n; i++) {
      const o = V((r() - 0.5) * size * 2, (r() - 0.5) * size * 0.8, (r() - 0.5) * size * 2);
      this.offs.push(o);
      this.pos.push(home.clone().add(o));
      this.vel.push(V(0, 0, 1));
      this.q.push(new THREE.Quaternion());
      this.scales[i] = scale * (0.75 + r() * 0.5);
      this.mesh.setColorAt(i, new THREE.Color().setHSL(0, 0, 0.85 + r() * 0.3));
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.m = new THREE.Matrix4(); this.s = V(); this.look = new THREE.Matrix4(); this.tq = new THREE.Quaternion();
  }

  update(t, dt, player, surfaceY) {
    const k = this.seed * 1.7;
    const prev = this.center.clone();
    this.center.set(
      this.home.x + Math.sin(t * 0.045 * this.speed + k) * this.radius,
      this.home.y + this.y + Math.sin(t * 0.13 + k) * 1.5,
      this.home.z + Math.cos(t * 0.037 * this.speed + k * 0.7) * this.radius * 0.8,
    );
    const drift = this.center.clone().sub(prev).divideScalar(Math.max(dt, 1e-4));
    const tmp = V();
    for (let i = 0; i < this.n; i++) {
      const p = this.pos[i], v = this.vel[i], o = this.offs[i];
      const wob = Math.sin(t * 0.8 + i) * 0.6;
      tmp.set(this.center.x + o.x + wob, this.center.y + o.y, this.center.z + o.z + Math.cos(t * 0.7 + i) * 0.6).sub(p);
      v.addScaledVector(tmp, dt * 1.4).addScaledVector(drift, dt * 0.8);
      // scatter from the player
      const dx = p.x - player.x, dy = p.y - player.y, dz = p.z - player.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 30) { const f = (30 - d2) / 30 * 26 * dt; const d = Math.sqrt(d2) || 1; v.x += dx / d * f; v.y += dy / d * f * 0.6; v.z += dz / d * f; }
      const sp = v.length();
      const max = this.speed * 2.6;
      if (sp > max) v.multiplyScalar(max / sp);
      if (sp < 0.6) v.multiplyScalar(0.6 / Math.max(sp, 1e-3));
      p.addScaledVector(v, dt);
      const floor = surfaceY(p.x, p.z) + 0.6;
      if (p.y < floor) { p.y = floor; v.y = Math.abs(v.y) * 0.5; }
      if (p.y > SURFACE - 1.5) { p.y = SURFACE - 1.5; v.y = -Math.abs(v.y); }
      this.look.lookAt(V(), v, THREE.Object3D.DEFAULT_UP);
      this.tq.setFromRotationMatrix(this.look);
      this.q[i].slerp(this.tq, Math.min(1, dt * 6));
      const s = this.scales[i];
      this.m.compose(p, this.q[i], this.s.set(s, s, s));
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ─── Single creatures ────────────────────────────────────────────────────────

function turtle({ young = false } = {}) {
  const g = new THREE.Group();
  const shellG = new THREE.SphereGeometry(1, 32, 18);
  shellG.scale(0.95, 0.42, 1.25);
  const dark = young ? '#3f5a2c' : '#3d2f1e', mid = young ? '#7a8f3a' : '#6b5534', light = young ? '#c9b35a' : '#86703f';
  // Scutes: the nearest of 13 plate centres (5 down the spine, 4 on each side); a thin dark seam
  // where two plates meet, a ring of small marginal plates around the rim, and radial streaks.
  const centres = [];
  for (let i = 0; i < 5; i++) centres.push([0, -0.8 + i * 0.4]);
  for (const sx of [1, -1]) for (let i = 0; i < 4; i++) centres.push([sx * 0.52, -0.62 + i * 0.42]);
  const cDark = new THREE.Color(dark), cMid = new THREE.Color(mid), cLight = new THREE.Color(light), out = new THREE.Color();
  colorize(shellG, (x, y, z) => {
    if (y < -0.05) return young ? '#efe2b0' : '#d9c79a';
    const u = x / 0.95, v = z / 1.25;
    const rim = Math.hypot(u, v);
    if (rim > 0.86) {
      const a = Math.atan2(v, u) * 12 / Math.PI;
      return Math.abs(a - Math.round(a)) < 0.07 ? dark : light;
    }
    let d1 = 9, d2 = 9, best = null;
    for (const c of centres) {
      const d = Math.hypot(u - c[0], v - c[1]);
      if (d < d1) { d2 = d1; d1 = d; best = c; } else if (d < d2) d2 = d;
    }
    if (d2 - d1 < 0.035) return dark;
    const streak = 0.5 + 0.5 * Math.sin(Math.atan2(v - best[1], u - best[0]) * 9 + noise2(u * 6, v * 6) * 3);
    return out.copy(cMid).lerp(cLight, Math.min(1, d1 * 1.8) * 0.7 + streak * 0.25).lerp(cDark, Math.max(0, d1 - 0.2) * 0.6).getHex();
  });
  const mat = reefMaterial({ vertexColors: true, roughness: young ? 0.45 : 0.6, emissive: young ? '#2a3a10' : '#000000', emissiveIntensity: young ? 0.35 : 0 }, { caustics: !young });
  const shell = new THREE.Mesh(shellG, mat); shell.castShadow = true; g.add(shell);
  const skin = reefMaterial({ color: young ? '#9fb873' : '#7f8f62', roughness: 0.7 }, { caustics: !young });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), skin); head.scale.set(0.9, 0.75, 1.2); head.position.set(0, 0.05, 1.42); g.add(head);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.2 });
  for (const sx of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM); e.position.set(sx * 0.2, 0.14, 1.62); g.add(e); }
  const flippers = [];
  for (const [sx, front] of [[1, true], [-1, true], [1, false], [-1, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.8, -0.05, front ? 0.55 : -0.85);
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), skin);
    f.scale.set(front ? 0.85 : 0.35, 0.06, front ? 0.28 : 0.22);
    f.position.set(sx * (front ? 0.75 : 0.3), 0, front ? -0.15 : -0.1);
    f.rotation.y = sx * (front ? -0.35 : 0.5);
    f.castShadow = true;
    pivot.add(f);
    pivot.userData = { sx, front };
    flippers.push(pivot);
    g.add(pivot);
  }
  g.userData.flippers = flippers;
  g.userData.stroke = 0;
  g.scale.setScalar(young ? 0.42 : 1.5);
  return g;
}

/** Swim strokes: phase advances with `rate` (1 = cruise). */
function stroke(tur, dt, rate = 1, roll = 0) {
  tur.userData.stroke += dt * 1.6 * rate;
  const s = tur.userData.stroke;
  for (const f of tur.userData.flippers) {
    const { sx, front } = f.userData;
    f.rotation.z = sx * Math.sin(s + (front ? 0 : 1.2)) * (front ? 0.55 : 0.22) + (front ? sx * roll * 0.4 : 0);
    f.rotation.x = front ? Math.sin(s + 0.8) * 0.3 : 0;
  }
}

function manta() {
  const g = new THREE.Group();
  const seg = 28;
  const geo = new THREE.PlaneGeometry(1, 1, seg, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;               // -1 … 1 across the wings
    const v = p.getY(i) + 0.5;             // 0 trailing … 1 leading
    const au = Math.abs(u);
    const front = 1.25 - au * 1.15;
    const back = -0.85 + au * 0.95;
    const z = lerp(back, front, v);
    const y = Math.pow(1 - au, 2) * 0.32 * Math.sin(v * Math.PI);
    p.setXYZ(i, u * 3.3, y, z);
  }
  geo.computeVertexNormals();
  colorize(geo, (x, y, z) => (Math.abs(x) < 0.9 && z > 0.6 ? '#2b3440' : '#141a24'));
  const mat = reefMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }, { flap: 0.32, underside: '#e9eef2', caustics: true });
  const body = new THREE.Mesh(geo, mat); body.castShadow = true; g.add(body);
  const lobe = reefMaterial({ color: '#141a24', roughness: 0.6, side: THREE.DoubleSide }, {});
  for (const sx of [1, -1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.7, 8), lobe);
    c.rotation.x = Math.PI / 2; c.position.set(sx * 0.42, 0.05, 1.35); g.add(c);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 2.6, 6), lobe);
  tail.rotation.x = Math.PI / 2; tail.position.set(0, 0, -2.0); g.add(tail);
  g.userData.mat = mat;
  return g;
}

function jelly(r) {
  const g = new THREE.Group();
  const bellMat = new THREE.MeshStandardMaterial({ color: '#cfe6ff', emissive: '#7fb6ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.42, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.7, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), bellMat);
  g.add(bell);
  const gonadMat = new THREE.MeshStandardMaterial({ color: '#ff9ad5', emissive: '#ff6fbf', emissiveIntensity: 0.9, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 16, Math.PI * 1.3), gonadMat);
    t.rotation.x = Math.PI / 2; t.rotation.z = i * Math.PI / 2; t.position.y = 0.42;
    t.position.x = Math.cos(i * Math.PI / 2) * 0.16; t.position.z = Math.sin(i * Math.PI / 2) * 0.16;
    g.add(t);
  }
  // tentacles: built pointing up, the mesh is flipped so the sway shader moves their tips
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const len = 1.2 + r() * 1.8;
    const c = new THREE.CylinderGeometry(0.008, 0.014, len, 3, 6, true);
    c.translate(Math.cos(a) * 0.62, len / 2, Math.sin(a) * 0.62);
    parts.push(colorize(c, () => '#d8ecff'));
  }
  for (let i = 0; i < 4; i++) {
    const c = new THREE.CylinderGeometry(0.03, 0.06, 1.4, 5, 6, true);
    c.translate(Math.cos(i * 1.57) * 0.12, 0.7, Math.sin(i * 1.57) * 0.12);
    parts.push(colorize(c, () => '#ffc4e6'));
  }
  const tMat = reefMaterial({ vertexColors: true, transparent: true, opacity: 0.55, emissive: '#6fa8ff', emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false }, { sway: 0.08, swayHeight: 1.0, caustics: false });
  const tent = new THREE.Mesh(merge(parts), tMat);
  tent.rotation.x = Math.PI;
  tent.position.y = 0.05;
  g.add(tent);
  g.userData.bell = bell;
  return g;
}

function seahorse() {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    // head at the top, belly, then a curled tail
    const a = t * 3.2;
    pts.push(V(Math.sin(a * 1.4) * 0.07 * (1 - t) + (t > 0.7 ? Math.sin((t - 0.7) * 14) * 0.06 : 0), 0.42 - t * 0.48 + (t > 0.75 ? (t - 0.75) * 0.6 : 0), Math.sin(a) * 0.05 + (t > 0.75 ? Math.cos((t - 0.75) * 14) * 0.05 - 0.05 : 0)));
  }
  const parts = [];
  for (let i = 0; i < pts.length; i++) {
    const t = i / pts.length;
    const rad = t < 0.12 ? 0.045 : t < 0.5 ? 0.06 - (t - 0.12) * 0.02 : Math.max(0.012, 0.05 - (t - 0.5) * 0.08);
    const s = new THREE.SphereGeometry(rad, 8, 6);
    s.translate(pts[i].x, pts[i].y, pts[i].z);
    parts.push(colorize(s, () => (i % 5 === 0 ? '#ffb02e' : '#ffcf3a')));
  }
  const snout = new THREE.CylinderGeometry(0.012, 0.02, 0.12, 6);
  snout.rotateX(Math.PI / 2); snout.translate(0, 0.43, 0.08);
  parts.push(colorize(snout, () => '#ffb02e'));
  const m = new THREE.Mesh(merge(parts), reefMaterial({ vertexColors: true, roughness: 0.5 }, {}));
  m.scale.setScalar(1.6);
  return m;
}

function clam(seed) {
  const g = new THREE.Group();
  const shellGeo = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = shellGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    p.setY(i, p.getY(i) * 0.38 + Math.abs(Math.sin(a * 6)) * 0.05 * (1 - p.getY(i)));
  }
  shellGeo.scale(1, 1, 0.7);
  shellGeo.computeVertexNormals();
  colorize(shellGeo, (x, y) => (y > 0.2 ? '#cdbfa3' : '#9c8f78'));
  const shellMat = reefMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }, {});
  const lower = new THREE.Mesh(shellGeo, shellMat);
  lower.rotation.x = Math.PI;
  const hinge = new THREE.Group();
  hinge.position.z = -0.68;
  const upper = new THREE.Mesh(shellGeo, shellMat);
  upper.position.z = 0.68;
  hinge.add(upper);
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 8), reefMaterial({ color: seed % 2 ? '#2ec6ff' : '#3cf0b0', emissive: seed % 2 ? '#0a6dff' : '#0aa86f', emissiveIntensity: 0.45, roughness: 0.3 }, { glow: 0.6 }));
  mantle.scale.set(1, 0.12, 0.66);
  g.add(lower, mantle, hinge);
  for (const m of [lower, upper]) m.castShadow = true;
  g.userData.hinge = hinge;
  g.scale.setScalar(0.85);
  return g;
}

function shark() {
  const profile = [];
  const L = 3.2;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.36 * (t < 0.15 ? 0.8 + t : 1);
    profile.push(new THREE.Vector2(Math.max(r, 0.005), (t - 0.5) * L));
  }
  const body = new THREE.LatheGeometry(profile, 20);
  body.rotateX(-Math.PI / 2);    // length along +z (nose at +z)
  body.scale(0.78, 1, 1);
  colorize(body, (x, y) => (y < -0.08 ? '#e8ecef' : y < 0.02 ? '#9aa6ad' : '#6c7a84'));
  const parts = [body];
  const dorsal = fin([[0, 0], [0.55, 0], [0.05, 0.6]], 0.04);
  dorsal.rotateY(-Math.PI / 2); dorsal.translate(0, 0.28, -0.05);
  parts.push(colorize(dorsal, () => '#5d6a74'));
  for (const sx of [1, -1]) {
    const pec = fin([[0, 0], [0.45, -0.1], [0.75, -0.25]], 0.03);
    pec.rotateX(Math.PI / 2); pec.rotateY(sx > 0 ? -Math.PI / 2 : Math.PI / 2); pec.rotateZ(sx * 0.25);
    pec.translate(sx * 0.22, -0.12, 0.35);
    parts.push(colorize(pec, () => '#6c7a84'));
  }
  const tail = fin([[0, 0], [-0.25, 0.75], [-0.05, 0.05], [-0.15, -0.45]], 0.03);
  tail.rotateY(-Math.PI / 2); tail.translate(0, 0, -L / 2 + 0.05);
  parts.push(colorize(tail, () => '#5d6a74'));
  const eye = (sx) => { const e = new THREE.SphereGeometry(0.045, 6, 4); e.translate(sx * 0.2, 0.08, L / 2 - 0.45); return colorize(e, () => '#050505'); };
  parts.push(eye(1), eye(-1));
  const mat = reefMaterial({ vertexColors: true, roughness: 0.45 }, { wag: 0.22, wagFreq: 3.5 });
  const m = new THREE.Mesh(merge(parts), mat);
  m.castShadow = true;
  m.userData.mat = mat;
  return m;
}

// ─── The fauna as a whole ────────────────────────────────────────────────────

export function buildFauna(world, { quality = 'high' } = {}) {
  const hi = quality === 'high';
  const r = rng(4242);
  const group = new THREE.Group();
  group.name = 'fauna';
  const fishMat = reefMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }, { wag: 0.16, wagFreq: 10 });

  // Schools
  const schoolDefs = [
    { key: 'blueTang', n: hi ? 70 : 35, home: V(38, 0, -30), radius: 16, size: 4.5, scale: 0.42, speed: 2.4, y: 4 },
    { key: 'yellowTang', n: hi ? 60 : 30, home: V(-42, 0, 28), radius: 14, size: 4, scale: 0.36, speed: 2.2, y: 3.5 },
    { key: 'anthias', n: hi ? 160 : 70, home: V(-20, 0, -48), radius: 10, size: 5, scale: 0.2, speed: 2.6, y: 3 },
    { key: 'chromis', n: hi ? 190 : 80, home: V(10, 0, 40), radius: 18, size: 6, scale: 0.18, speed: 3, y: 5 },
    { key: 'anthias', n: hi ? 120 : 50, home: V(60, 0, 35), radius: 12, size: 4, scale: 0.2, speed: 2.4, y: 3 },
    { key: 'chromis', n: hi ? 110 : 50, home: V(0, 0, 0), radius: 7, size: 3.5, scale: 0.17, speed: 1.6, y: 4.5 },
    { key: 'anthias', n: hi ? 90 : 40, home: V(-30, 0, -10), radius: 9, size: 3, scale: 0.2, speed: 2, y: 3 },
  ];
  const geos = {};
  const schools = schoolDefs.map((d, i) => {
    geos[d.key] ??= fishGeometry({ len: 1, h: d.key.includes('Tang') ? 0.62 : 0.38, w: 0.2, pattern: SPECIES_PATTERNS[d.key], tail: d.key.includes('Tang') ? 'round' : 'fork' });
    const home = d.home.clone(); home.y = world.surfaceY(home.x, home.z);
    const s = new School(geos[d.key], fishMat, d.n, home, { radius: d.radius, size: d.size, scale: d.scale, speed: d.speed, seed: i + 3, y: d.y });
    s.key = d.key;
    group.add(s.mesh);
    return s;
  });

  // Clownfish pair in the anemone nearest the start
  const anem = world.anemoneSpots.slice().sort((a, b) => a.length() - b.length())[0];
  const clownGeo = fishGeometry({ len: 1, h: 0.5, w: 0.22, pattern: SPECIES_PATTERNS.clown, tail: 'round' });
  const clownMat = reefMaterial({ vertexColors: true, roughness: 0.35 }, { wag: 0.2, wagFreq: 12 });
  const clowns = [0, 1].map(() => { const c = new THREE.Mesh(clownGeo, clownMat); c.scale.setScalar(0.24); c.castShadow = true; group.add(c); return c; });

  // Turtle, manta
  const tur = turtle(); group.add(tur);
  const man = manta(); group.add(man);

  // Jellyfish at the drop-off
  const jellies = [];
  for (let i = 0; i < (hi ? 9 : 5); i++) {
    const j = jelly(r);
    const a = -0.6 + i * 0.22 + r() * 0.1, d = REEF_R + 4 + r() * 10;
    j.userData.base = V(Math.cos(a) * d, -2 + r() * 12, Math.sin(a) * d);
    j.userData.phase = r() * 6.28;
    j.scale.setScalar(0.8 + r() * 0.6);
    jellies.push(j); group.add(j);
  }

  // Seahorse hidden in a meadow
  const sh = seahorse();
  const meadow = world.meadows[2];
  sh.position.set(meadow.x + 1.2, world.groundY(meadow.x + 1.2, meadow.z) + 0.7, meadow.z - 0.8);
  sh.userData.base = sh.position.clone();
  group.add(sh);

  // Giant clams at the pearl spots
  const clams = world.clamSpots.map((p, i) => {
    const c = clam(i);
    c.position.copy(p);
    c.position.y += 0.15;
    c.rotation.y = Math.atan2(-p.x, -p.z);
    group.add(c);
    return c;
  });

  // Reef shark
  const sk = shark();
  sk.position.set(70, 4, 0);
  group.add(sk);
  const sharkState = { mode: 'patrol', t: 0, cool: 0, angle: 0, vel: V(0, 0, 1), speed: 3.5 };

  // Player: a young green sea turtle
  const player = turtle({ young: true });
  player.name = 'player';
  group.add(player);
  const playerGlow = new THREE.PointLight('#d6ff9a', 1.8, 7, 2);
  playerGlow.position.set(0, 1.5, 0);
  player.add(playerGlow);

  const look = new THREE.Matrix4();
  const tq = new THREE.Quaternion();
  const tmp = V();

  function face(obj, vel, dt, k = 4) {
    if (vel.lengthSq() < 1e-6) return;
    look.lookAt(V(), vel, THREE.Object3D.DEFAULT_UP);
    tq.setFromRotationMatrix(look);
    obj.quaternion.slerp(tq, Math.min(1, dt * k));
  }

  /**
   * Advance all creatures. `pl` is the player's position; returns events
   * ({ bite: true } when the shark catches the player).
   */
  function update(t, dt, pl, { hiding = false, bloom = 0 } = {}) {
    const ev = {};
    for (const s of schools) s.update(t, dt, pl, world.surfaceY);

    clowns.forEach((c, i) => {
      const a = t * (0.9 + i * 0.3) + i * 2.5;
      const prev = c.position.clone();
      c.position.set(anem.x + Math.cos(a) * 0.55, anem.y + 0.15 + Math.sin(t * 1.3 + i) * 0.15, anem.z + Math.sin(a) * 0.55);
      face(c, tmp.copy(c.position).sub(prev), dt, 8);
    });

    // turtle glides on a wide loop
    {
      const a = t * 0.028;
      const prev = tur.position.clone();
      tur.position.set(Math.cos(a) * 58, world.surfaceY(Math.cos(a) * 58, Math.sin(a * 1.3) * 52) + 6 + Math.sin(t * 0.2) * 1.5, Math.sin(a * 1.3) * 52);
      face(tur, tmp.copy(tur.position).sub(prev), dt, 1.5);
      stroke(tur, dt, 0.85);
    }

    // manta: a slow figure-eight over the reef
    {
      const a = t * 0.04;
      const prev = man.position.clone();
      man.position.set(Math.sin(a) * 45 - 10, 12 + Math.sin(t * 0.15) * 2, Math.sin(a * 2) * 30 + 15);
      face(man, tmp.copy(man.position).sub(prev), dt, 1.2);
      man.rotation.z += Math.sin(t * 0.3) * 0.002;
    }

    for (const j of jellies) {
      const ph = j.userData.phase;
      const pulse = Math.max(0, Math.sin(t * 1.6 + ph));
      const b = j.userData.bell;
      b.scale.set(1 + pulse * 0.12, 1 - pulse * 0.18, 1 + pulse * 0.12);
      j.position.set(j.userData.base.x + Math.sin(t * 0.1 + ph) * 2, j.userData.base.y + ((t * 0.35 + ph * 3) % 14), j.userData.base.z + Math.cos(t * 0.08 + ph) * 2);
      j.rotation.z = Math.sin(t * 0.3 + ph) * 0.15;
    }

    sh.position.y = sh.userData.base.y + Math.sin(t * 1.2) * 0.06;
    sh.rotation.y = Math.sin(t * 0.4) * 0.4;

    for (const [i, c] of clams.entries()) c.userData.hinge.rotation.x = -(0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.5 + i)));

    // shark
    {
      const S = sharkState;
      const toP = tmp.copy(pl).sub(sk.position);
      const dist = toP.length();
      S.cool = Math.max(0, S.cool - dt);
      if (S.mode === 'patrol' && S.cool === 0 && dist < 17 && !hiding) S.mode = 'chase', S.t = 0;
      if (S.mode === 'chase') {
        S.t += dt;
        if (hiding || dist > 30 || S.t > 9) { S.mode = 'patrol'; S.cool = 4; }
      }
      let target;
      if (S.mode === 'chase') { target = pl; S.speed = lerp(S.speed, 8.4, dt * 1.5); }
      else {
        S.angle += dt * 0.055;
        target = V(Math.cos(S.angle) * 72, 0, Math.sin(S.angle * 1.1) * 60);
        target.y = world.surfaceY(target.x, target.z) + 4;
        S.speed = lerp(S.speed, S.mode === 'retreat' ? 6 : 3.4, dt);
      }
      const want = V().subVectors(target, sk.position).normalize().multiplyScalar(S.speed);
      S.vel.lerp(want, Math.min(1, dt * (S.mode === 'chase' ? 2.2 : 0.8)));
      sk.position.addScaledVector(S.vel, dt);
      const floor = world.surfaceY(sk.position.x, sk.position.z) + 1.2;
      if (sk.position.y < floor) sk.position.y = lerp(sk.position.y, floor, dt * 4);
      face(sk, S.vel, dt, 2.5);
      sk.userData.mat.userData.wagSpeed.value = 0.6 + S.speed / 5;
      if (S.mode === 'chase' && dist < 1.7) {
        ev.bite = true;
        S.mode = 'patrol'; S.cool = 7;
        S.vel.copy(toP).normalize().multiplyScalar(-6);
      }
      ev.sharkMode = S.mode;
      ev.sharkDist = dist;
    }
    void bloom;
    return ev;
  }

  return {
    group, update, player, playerGlow,
    strokePlayer: (dt, rate, roll) => stroke(player, dt, rate, roll), schools, clowns, anem, turtle: tur, manta: man, jellies, seahorse: sh, clams, shark: sk, sharkState,
    /** Positions per field-guide species (for discovery checks). */
    sightings() {
      return {
        clownfish: [clowns[0].position],
        blueTang: schools.filter((s) => s.key === 'blueTang').map((s) => s.center),
        turtle: [tur.position],
        manta: [man.position],
        jelly: jellies.map((j) => j.position),
        seahorse: [sh.position],
        clam: clams.map((c) => c.position),
        shark: [sk.position],
      };
    },
  };
}
