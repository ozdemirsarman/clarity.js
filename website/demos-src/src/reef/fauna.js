// reef/fauna.js — the reef's inhabitants. Every creature is procedural geometry with
// vertex colours; fish wag their tails and rays flap their wings in the vertex shader.
// Everything is built nose towards +z, and turned with a quaternion to face where it swims.

import { Geometry, Node, sphere, lathe, translate, scale, rotateX, rotateY, rotateZ, quat, mat4, standard, CASTS } from '@clarity-js/gl';
import { reefMaterial } from './materials.js';
import { part, paint, merge, solid, tube, sheet, slab, dome, arc, copies, tint } from './shape.js';
import { rng, lerp, noise2 } from './noise.js';
import { SURFACE, REEF_R } from './world.js';

const V = (x = 0, y = 0, z = 0) => [x, y, z];
const set = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; return o; };
const casts = (node) => { node.layers |= CASTS; return node; };
const ball = (r, detail) => { const p = sphere(r, detail); return new Geometry({ attributes: { position: { data: new Float32Array(p) }, normal: { data: part(p).n } } }); };

/** A fin: a flat outline with a little thickness, lying in the xy plane. */
const fin = (points, thick = 0.02) => slab(points, thick);

/**
 * A fish facing +z: an ellipsoid body, a forked tail and fins.
 * pattern(x, y, z) → colour (in the body's unit space: z -1 tail … +1 snout).
 */
export function fishGeometry({ len = 1, h = 0.55, w = 0.28, pattern, tail = 'fork', dorsal = true, detail = 3 } = {}) {
  const body = sphere(1, detail);
  for (let i = 0; i < body.length; i += 3) {
    const x = body[i], y = body[i + 1], z = body[i + 2];
    const taper = z < 0 ? 1 - (-z) * 0.55 : 1 - z * z * 0.25;
    body[i] = x * w * taper; body[i + 1] = y * h * taper; body[i + 2] = z * len * 0.5;
  }
  const parts = [paint(part(body), (x, y, z) => pattern(x / w, y / h, z / (len * 0.5)))];
  const flat = (p, colour) => parts.push(paint(part(p, 0), () => colour));
  // the tail trails behind the body
  const tailG = tail === 'fork'
    ? fin([[0, 0], [-0.42, 0.34], [-0.3, 0.02], [-0.42, -0.34]], 0.02)
    : fin([[0, 0], [-0.36, 0.28], [-0.36, -0.28]], 0.02);
  rotateY(tailG, -Math.PI / 2);
  scale(tailG, 1, h * 1.6, len * 0.55);
  translate(tailG, 0, 0, -len * 0.5 + 0.04);
  flat(tailG, pattern(0, 0, -1.2));
  if (dorsal) {
    const d = fin([[-0.25, 0], [0.2, 0], [-0.1, 0.22]], 0.015);
    rotateY(d, -Math.PI / 2);
    scale(d, 1, h * 1.4, len * 0.8);
    translate(d, 0, h * 0.85, 0);
    flat(d, pattern(0, 1.1, 0));
  }
  for (const sx of [1, -1]) {
    const pf = fin([[0, 0], [0.22, 0.05], [0.18, -0.12]], 0.01);
    rotateX(pf, Math.PI / 2);
    rotateZ(pf, sx > 0 ? 0.35 : Math.PI - 0.35);
    translate(pf, sx * w * 0.8, -h * 0.15, len * 0.08);
    flat(pf, pattern(0.9, -0.2, 0.1));
  }
  for (const sx of [1, -1]) parts.push(paint(part(translate(sphere(0.05 * len, 0), sx * w * 0.75, h * 0.25, len * 0.32)), () => '#0a0a12'));
  return merge(parts);
}

const SPECIES_PATTERNS = {
  blueTang: (x, y, z) => (z < -0.82 ? '#ffd21f' : (y > 0.25 && z < 0.4 && z > -0.6 && Math.abs(y - 0.45 + z * 0.2) < 0.18) ? '#0b1a4a' : '#1f63ff'),
  yellowTang: () => '#ffd51a',
  anthias: (x, y, z) => (y > 0.55 ? '#ff4fa3' : '#ff8a5c'),
  chromis: (x, y, z) => (y > 0.2 ? '#38d6c3' : '#9fe9ff'),
  clown: (x, y, z) => (Math.abs(z - 0.5) < 0.09 || Math.abs(z + 0.05) < 0.1 || z < -0.78 ? (Math.abs(z - 0.5) < 0.06 || Math.abs(z + 0.05) < 0.07 || z < -0.85 ? '#ffffff' : '#111111') : '#ff7a12'),
};

// ─── Schools ─────────────────────────────────────────────────────────────────

const tq = quat.create();

class School {
  constructor(geo, mat, n, home, { radius = 10, size = 4, speed = 2.2, scale: sc = 0.35, seed = 1, y = 4 } = {}) {
    const r = rng(seed);
    const { geometry, matrices, tints } = copies(geo, n, { dynamic: true });
    this.mesh = casts(new Node(geometry, mat));
    this.n = n; this.home = home; this.radius = radius; this.speed = speed; this.y = y;
    this.scales = new Float32Array(n);
    this.offs = []; this.pos = []; this.vel = []; this.q = []; this.out = [];
    this.center = home.slice();
    this.seed = seed;
    for (let i = 0; i < n; i++) {
      const o = V((r() - 0.5) * size * 2, (r() - 0.5) * size * 0.8, (r() - 0.5) * size * 2);
      this.offs.push(o);
      this.pos.push(V(home[0] + o[0], home[1] + o[1], home[2] + o[2]));
      this.vel.push(V(0, 0, 1));
      this.q.push(quat.create());
      this.out.push(matrices.subarray(i * 16, i * 16 + 16));
      this.scales[i] = sc * (0.75 + r() * 0.5);
      tints.fill(Math.min(1, 0.85 + r() * 0.3), i * 3, i * 3 + 3);
    }
    this.s = V();
  }

  update(t, dt, player, surfaceY) {
    const k = this.seed * 1.7, c = this.center;
    const px = c[0], py = c[1], pz = c[2];
    set(c,
      this.home[0] + Math.sin(t * 0.045 * this.speed + k) * this.radius,
      this.home[1] + this.y + Math.sin(t * 0.13 + k) * 1.5,
      this.home[2] + Math.cos(t * 0.037 * this.speed + k * 0.7) * this.radius * 0.8,
    );
    const inv = 1 / Math.max(dt, 1e-4), dx0 = (c[0] - px) * inv, dy0 = (c[1] - py) * inv, dz0 = (c[2] - pz) * inv;
    for (let i = 0; i < this.n; i++) {
      const p = this.pos[i], v = this.vel[i], o = this.offs[i];
      const wob = Math.sin(t * 0.8 + i) * 0.6;
      const tx = c[0] + o[0] + wob - p[0], ty = c[1] + o[1] - p[1], tz = c[2] + o[2] + Math.cos(t * 0.7 + i) * 0.6 - p[2];
      v[0] += tx * dt * 1.4 + dx0 * dt * 0.8; v[1] += ty * dt * 1.4 + dy0 * dt * 0.8; v[2] += tz * dt * 1.4 + dz0 * dt * 0.8;
      // scatter from the player
      const dx = p[0] - player[0], dy = p[1] - player[1], dz = p[2] - player[2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 30) { const f = (30 - d2) / 30 * 26 * dt; const d = Math.sqrt(d2) || 1; v[0] += dx / d * f; v[1] += dy / d * f * 0.6; v[2] += dz / d * f; }
      const sp = Math.hypot(v[0], v[1], v[2]);
      const max = this.speed * 2.6;
      if (sp > max) { const m = max / sp; v[0] *= m; v[1] *= m; v[2] *= m; }
      if (sp < 0.6) { const m = 0.6 / Math.max(sp, 1e-3); v[0] *= m; v[1] *= m; v[2] *= m; }
      p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
      const floor = surfaceY(p[0], p[2]) + 0.6;
      if (p[1] < floor) { p[1] = floor; v[1] = Math.abs(v[1]) * 0.5; }
      if (p[1] > SURFACE - 1.5) { p[1] = SURFACE - 1.5; v[1] = -Math.abs(v[1]); }
      quat.slerp(this.q[i], this.q[i], quat.look(tq, v), Math.min(1, dt * 6));
      const s = this.scales[i];
      mat4.compose(this.out[i], p, this.q[i], set(this.s, s, s, s));
    }
    this.mesh.geometry.touch('instanceMatrix');
  }
}

// ─── Single creatures ────────────────────────────────────────────────────────

let unit = null;
const unitBall = () => unit || (unit = ball(1, 2));

function turtle(lights, { young = false } = {}) {
  const g = new Node();
  const shellP = scale(sphere(1, 6), 0.95, 0.42, 1.25);
  const dark = young ? '#3f5a2c' : '#3d2f1e', mid = young ? '#7a8f3a' : '#6b5534', light = young ? '#c9b35a' : '#86703f';
  // Scutes: the nearest of 13 plate centres (5 down the spine, 4 on each side); a thin dark seam
  // where two plates meet, a ring of small marginal plates around the rim, and radial streaks.
  const centres = [];
  for (let i = 0; i < 5; i++) centres.push([0, -0.8 + i * 0.4]);
  for (const sx of [1, -1]) for (let i = 0; i < 4; i++) centres.push([sx * 0.52, -0.62 + i * 0.42]);
  const cDark = tint(dark), cMid = tint(mid), cLight = tint(light);
  const mixTo = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const shellG = solid(paint(part(shellP), (x, y, z) => {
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
    return mixTo(mixTo(cMid, cLight, Math.min(1, d1 * 1.8) * 0.7 + streak * 0.25), cDark, Math.max(0, d1 - 0.2) * 0.6);
  }));
  const mat = reefMaterial(lights, { roughness: young ? 0.45 : 0.6, emissive: young ? '#2a3a10' : '#000000', emissiveIntensity: young ? 0.35 : 0 }, { caustics: !young });
  g.add(casts(new Node(shellG, mat)));
  const skin = reefMaterial(lights, { color: young ? '#9fb873' : '#7f8f62', roughness: 0.7 }, { caustics: !young });
  const head = new Node(ball(0.32, 2), skin); head.scale = [0.9, 0.75, 1.2]; head.position = [0, 0.05, 1.42]; g.add(head);
  const eyeM = standard(lights, { color: '#0a0a0a', roughness: 0.2 }), eyeG = ball(0.06, 1);
  for (const sx of [1, -1]) { const e = new Node(eyeG, eyeM); e.position = [sx * 0.2, 0.14, 1.62]; g.add(e); }
  const flippers = [];
  for (const [sx, front] of [[1, true], [-1, true], [1, false], [-1, false]]) {
    const pivot = new Node();
    pivot.position = [sx * 0.8, -0.05, front ? 0.55 : -0.85];
    const f = casts(new Node(unitBall(), skin));
    f.scale = [front ? 0.85 : 0.35, 0.06, front ? 0.28 : 0.22];
    f.position = [sx * (front ? 0.75 : 0.3), 0, front ? -0.15 : -0.1];
    f.rotation[1] = sx * (front ? -0.35 : 0.5);
    pivot.add(f);
    pivot.sx = sx; pivot.front = front;
    flippers.push(pivot);
    g.add(pivot);
  }
  g.flippers = flippers;
  g.stroke = 0;
  const s = young ? 0.42 : 1.5;
  g.scale = [s, s, s];
  return g;
}

/** Swim strokes: phase advances with `rate` (1 = cruise). */
function stroke(tur, dt, rate = 1, roll = 0) {
  tur.stroke += dt * 1.6 * rate;
  const s = tur.stroke;
  for (const f of tur.flippers) {
    const { sx, front } = f;
    f.rotation[2] = sx * Math.sin(s + (front ? 0 : 1.2)) * (front ? 0.55 : 0.22) + (front ? sx * roll * 0.4 : 0);
    f.rotation[0] = front ? Math.sin(s + 0.8) * 0.3 : 0;
  }
}

function manta(lights) {
  const g = new Node();
  // a sheet seen from above: the leading edge at +z, the wing tips at ±x, a gentle arch over the back
  const p = sheet(28, 14, (a, v) => {
    const u = 1 - a * 2, au = Math.abs(u);          // 1 … -1 across the wings, so the dark side is the one that faces up
    const front = 1.25 - au * 1.15, back = -0.85 + au * 0.95;
    return [u * 3.3, Math.pow(1 - au, 2) * 0.32 * Math.sin(v * Math.PI), lerp(back, front, v)];
  });
  const mat = reefMaterial(lights, { roughness: 0.55, side: 'double' }, { flap: 0.32, underside: '#e9eef2', caustics: true });
  g.add(casts(new Node(solid(paint(part(p), (x, y, z) => (Math.abs(x) < 0.9 && z > 0.6 ? '#2b3440' : '#141a24'))), mat)));
  const lobe = reefMaterial(lights, { color: '#141a24', roughness: 0.6, side: 'double' }, {});
  const lobeG = solid(part(translate(tube(0.12, 0.06, 0.7, 8, 1, 'both').p, 0, -0.35, 0), 70));
  for (const sx of [1, -1]) {
    const c = new Node(lobeG, lobe);
    c.rotation[0] = Math.PI / 2; c.position = [sx * 0.42, 0.05, 1.35]; g.add(c);
  }
  // the tail: thick where it leaves the body, a whip at the end
  const tail = new Node(solid(part(translate(tube(0.06, 0.02, 2.6, 6).p, 0, -1.3, 0), 70)), lobe);
  tail.rotation[0] = -Math.PI / 2; tail.position = [0, 0, -2.0]; g.add(tail);
  g.mat = mat;
  return g;
}

function jellyParts(lights) {
  return {
    bellG: solid(part(dome(0.7, 28, 14, Math.PI * 0.52))),
    bellMat: standard(lights, { color: '#cfe6ff', emissive: '#7fb6ff', emissiveIntensity: 0.55, opacity: 0.42, roughness: 0.2, side: 'double' }),
    gonadG: solid(part(arc(0.16, 0.035, 16, 6, Math.PI * 1.3))),
    gonadMat: standard(lights, { color: '#ff9ad5', emissive: '#ff6fbf', emissiveIntensity: 0.9, opacity: 0.8 }),
    tentMat: reefMaterial(lights, { opacity: 0.55, emissive: '#6fa8ff', emissiveIntensity: 0.4, side: 'double' }, { sway: 0.08, swayHeight: 1.0, caustics: false }),
  };
}

function jelly(r, kit) {
  const g = new Node();
  const bell = new Node(kit.bellG, kit.bellMat);
  g.add(bell);
  for (let i = 0; i < 4; i++) {
    const t = new Node(kit.gonadG, kit.gonadMat);
    t.rotation[1] = i * Math.PI / 2;
    t.position = [Math.cos(i * Math.PI / 2) * 0.16, 0.42, Math.sin(i * Math.PI / 2) * 0.16];
    g.add(t);
  }
  // tentacles: built pointing up, the mesh is flipped so the sway shader moves their tips
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const len = 1.2 + r() * 1.8;
    const c = tube(0.014, 0.008, len, 3, 6);
    translate(c.p, Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
    parts.push(paint(c, () => '#d8ecff'));
  }
  for (let i = 0; i < 4; i++) {
    const c = tube(0.06, 0.03, 1.4, 5, 6);
    translate(c.p, Math.cos(i * 1.57) * 0.12, 0, Math.sin(i * 1.57) * 0.12);
    parts.push(paint(c, () => '#ffc4e6'));
  }
  const tent = new Node(merge(parts), kit.tentMat);
  tent.rotation[0] = Math.PI;
  tent.position[1] = 0.05;
  g.add(tent);
  g.bell = bell;
  return g;
}

function seahorse(lights) {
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
    parts.push(paint(part(translate(sphere(rad, 1), pts[i][0], pts[i][1], pts[i][2])), () => (i % 5 === 0 ? '#ffb02e' : '#ffcf3a')));
  }
  const snout = translate(tube(0.02, 0.012, 0.12, 6, 1, 'top').p, 0, -0.06, 0);
  rotateX(snout, Math.PI / 2); translate(snout, 0, 0.43, 0.08);
  parts.push(paint(part(snout, 70), () => '#ffb02e'));
  const m = new Node(merge(parts), reefMaterial(lights, { roughness: 0.5 }, {}));
  m.scale = [1.6, 1.6, 1.6];
  return m;
}

function clamParts(lights) {
  const p = dome(1, 30, 12);
  for (let i = 0; i < p.length; i += 3) {
    const a = Math.atan2(p[i + 2], p[i]);
    p[i + 1] = p[i + 1] * 0.38 + Math.abs(Math.sin(a * 6)) * 0.05 * (1 - p[i + 1]);
  }
  scale(p, 1, 1, 0.7);
  const mantle = (c, e) => reefMaterial(lights, { color: c, emissive: e, emissiveIntensity: 0.45, roughness: 0.3 }, { glow: 0.6 });
  return {
    shellG: solid(paint(part(p), (x, y) => (y > 0.2 ? '#cdbfa3' : '#9c8f78'))),
    shellMat: reefMaterial(lights, { roughness: 0.8, side: 'double' }, {}),
    mantleG: ball(0.9, 2),
    mantles: [mantle('#3cf0b0', '#0aa86f'), mantle('#2ec6ff', '#0a6dff')],
  };
}

function clam(seed, kit) {
  const g = new Node();
  const lower = casts(new Node(kit.shellG, kit.shellMat));
  lower.rotation[0] = Math.PI;
  const hinge = new Node();
  hinge.position[2] = -0.68;
  const upper = casts(new Node(kit.shellG, kit.shellMat));
  upper.position[2] = 0.68;
  hinge.add(upper);
  const mantle = new Node(kit.mantleG, kit.mantles[seed % 2]);
  mantle.scale = [1, 0.12, 0.66];
  g.add(lower, mantle, hinge);
  g.hinge = hinge;
  g.scale = [0.85, 0.85, 0.85];
  return g;
}

function shark(lights) {
  const profile = [];
  const L = 3.2;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.36 * (t < 0.15 ? 0.8 + t : 1);
    profile.push([Math.max(r, 0.005), (t - 0.5) * L]);
  }
  const body = lathe(profile, 20);
  rotateX(body, -Math.PI / 2);    // length along z, the blunt end (the nose) at +z
  scale(body, 0.78, 1, 1);
  const parts = [paint(part(body), (x, y) => (y < -0.08 ? '#e8ecef' : y < 0.02 ? '#9aa6ad' : '#6c7a84'))];
  const flat = (p, colour) => parts.push(paint(part(p, 0), () => colour));
  const dorsal = fin([[0, 0], [0.55, 0], [0.05, 0.6]], 0.04);
  rotateY(dorsal, -Math.PI / 2); translate(dorsal, 0, 0.28, -0.05);
  flat(dorsal, '#5d6a74');
  for (const sx of [1, -1]) {
    // out to the side, swept back, drooping a little
    const pec = fin([[0, 0], [sx * 0.45, -0.1], [sx * 0.75, -0.25]], 0.03);
    rotateX(pec, Math.PI / 2); rotateZ(pec, -sx * 0.25);
    translate(pec, sx * 0.22, -0.12, 0.35);
    flat(pec, '#6c7a84');
  }
  const tail = fin([[0, 0], [-0.25, 0.75], [-0.05, 0.05], [-0.15, -0.45]], 0.03);
  rotateY(tail, -Math.PI / 2); translate(tail, 0, 0, -L / 2 + 0.05);
  flat(tail, '#5d6a74');
  for (const sx of [1, -1]) parts.push(paint(part(translate(sphere(0.045, 0), sx * 0.2, 0.08, L / 2 - 0.45)), () => '#050505'));
  const mat = reefMaterial(lights, { roughness: 0.45 }, { wag: 0.22, wagFreq: 3.5 });
  const m = casts(new Node(merge(parts), mat));
  m.mat = mat;
  return m;
}

// ─── The fauna as a whole ────────────────────────────────────────────────────

export function buildFauna(world, lights, { quality = 'high' } = {}) {
  const hi = quality === 'high';
  const r = rng(4242);
  const group = new Node();
  group.name = 'fauna';
  const fishMat = reefMaterial(lights, { roughness: 0.35, metalness: 0.1 }, { wag: 0.16, wagFreq: 10 });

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
    const home = d.home.slice(); home[1] = world.surfaceY(home[0], home[2]);
    const s = new School(geos[d.key], fishMat, d.n, home, { radius: d.radius, size: d.size, scale: d.scale, speed: d.speed, seed: i + 3, y: d.y });
    s.key = d.key;
    group.add(s.mesh);
    return s;
  });

  // Clownfish pair in the anemone nearest the start
  const anem = world.anemoneSpots.slice().sort((a, b) => Math.hypot(a[0], a[1], a[2]) - Math.hypot(b[0], b[1], b[2]))[0];
  const clownGeo = fishGeometry({ len: 1, h: 0.5, w: 0.22, pattern: SPECIES_PATTERNS.clown, tail: 'round', detail: 5 });
  const clownMat = reefMaterial(lights, { roughness: 0.35 }, { wag: 0.2, wagFreq: 12 });
  const clowns = [0, 1].map(() => { const c = casts(new Node(clownGeo, clownMat)); c.scale = [0.24, 0.24, 0.24]; c.quaternion = quat.create(); group.add(c); return c; });

  // Turtle, manta
  const tur = turtle(lights); tur.quaternion = quat.create(); group.add(tur);
  const man = manta(lights); man.quaternion = quat.create(); group.add(man);

  // Jellyfish at the drop-off
  const jellies = [], jellyKit = jellyParts(lights);
  for (let i = 0; i < (hi ? 9 : 5); i++) {
    const j = jelly(r, jellyKit);
    const a = -0.6 + i * 0.22 + r() * 0.1, d = REEF_R + 4 + r() * 10;
    j.base = V(Math.cos(a) * d, -2 + r() * 12, Math.sin(a) * d);
    j.phase = r() * 6.28;
    const s = 0.8 + r() * 0.6;
    j.scale = [s, s, s];
    jellies.push(j); group.add(j);
  }

  // Seahorse hidden in a meadow
  const sh = seahorse(lights);
  const meadow = world.meadows[2];
  sh.position = [meadow.x + 1.2, world.groundY(meadow.x + 1.2, meadow.z) + 0.7, meadow.z - 0.8];
  sh.base = sh.position.slice();
  group.add(sh);

  // Giant clams at the pearl spots
  const clamKit = clamParts(lights);
  const clams = world.clamSpots.map((p, i) => {
    const c = clam(i, clamKit);
    c.position = [p[0], p[1] + 0.15, p[2]];
    c.rotation[1] = Math.atan2(-p[0], -p[2]);
    group.add(c);
    return c;
  });

  // Reef shark
  const sk = shark(lights);
  sk.position = [70, 4, 0];
  sk.quaternion = quat.create();
  group.add(sk);
  const sharkState = { mode: 'patrol', t: 0, cool: 0, angle: 0, vel: V(0, 0, 1), speed: 3.5 };

  // Player: a young green sea turtle, with a little light of its own
  const player = turtle(lights, { young: true });
  player.name = 'player';
  group.add(player);
  const playerGlow = new Node();
  playerGlow.light = { kind: 'point', color: '#d6ff9a', intensity: 1.8, distance: 7, decay: 2 };
  playerGlow.position = [0, 1.5, 0];
  player.add(playerGlow);

  const tmp = V(), prev = V(), rollQ = quat.create(), Z = [0, 0, 1];

  /** Turn nose-first into where it is going. */
  function face(obj, vel, dt, k = 4) {
    if (vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2] < 1e-6) return;
    quat.slerp(obj.quaternion, obj.quaternion, quat.look(tq, vel), Math.min(1, dt * k));
  }
  const moved = (obj) => set(tmp, obj.position[0] - prev[0], obj.position[1] - prev[1], obj.position[2] - prev[2]);

  /**
   * Advance all creatures. `pl` is the player's position; returns events
   * ({ bite: true } when the shark catches the player).
   */
  function update(t, dt, pl, { hiding = false } = {}) {
    const ev = {};
    for (const s of schools) s.update(t, dt, pl, world.surfaceY);

    clowns.forEach((c, i) => {
      const a = t * (0.9 + i * 0.3) + i * 2.5;
      set(prev, ...c.position);
      set(c.position, anem[0] + Math.cos(a) * 0.55, anem[1] + 0.15 + Math.sin(t * 1.3 + i) * 0.15, anem[2] + Math.sin(a) * 0.55);
      face(c, moved(c), dt, 8);
    });

    // turtle glides on a wide loop
    {
      const a = t * 0.028;
      set(prev, ...tur.position);
      set(tur.position, Math.cos(a) * 58, world.surfaceY(Math.cos(a) * 58, Math.sin(a * 1.3) * 52) + 6 + Math.sin(t * 0.2) * 1.5, Math.sin(a * 1.3) * 52);
      face(tur, moved(tur), dt, 1.5);
      stroke(tur, dt, 0.85);
    }

    // manta: a slow figure-eight over the reef, banking a little
    {
      const a = t * 0.04;
      set(prev, ...man.position);
      set(man.position, Math.sin(a) * 45 - 10, 12 + Math.sin(t * 0.15) * 2, Math.sin(a * 2) * 30 + 15);
      face(man, moved(man), dt, 1.2);
      quat.multiply(man.quaternion, man.quaternion, quat.fromAxisAngle(rollQ, Z, Math.sin(t * 0.3) * 0.002));
    }

    for (const j of jellies) {
      const ph = j.phase;
      const pulse = Math.max(0, Math.sin(t * 1.6 + ph));
      set(j.bell.scale, 1 + pulse * 0.12, 1 - pulse * 0.18, 1 + pulse * 0.12);
      set(j.position, j.base[0] + Math.sin(t * 0.1 + ph) * 2, j.base[1] + ((t * 0.35 + ph * 3) % 14), j.base[2] + Math.cos(t * 0.08 + ph) * 2);
      j.rotation[2] = Math.sin(t * 0.3 + ph) * 0.15;
    }

    sh.position[1] = sh.base[1] + Math.sin(t * 1.2) * 0.06;
    sh.rotation[1] = Math.sin(t * 0.4) * 0.4;

    for (const [i, c] of clams.entries()) c.hinge.rotation[0] = -(0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.5 + i)));

    // shark
    {
      const S = sharkState, at = sk.position;
      const toP = [pl[0] - at[0], pl[1] - at[1], pl[2] - at[2]];
      const d = Math.hypot(toP[0], toP[1], toP[2]);
      S.cool = Math.max(0, S.cool - dt);
      if (S.mode === 'patrol' && S.cool === 0 && d < 17 && !hiding) { S.mode = 'chase'; S.t = 0; }
      if (S.mode === 'chase') {
        S.t += dt;
        if (hiding || d > 30 || S.t > 9) { S.mode = 'patrol'; S.cool = 4; }
      }
      let target;
      if (S.mode === 'chase') { target = pl; S.speed = lerp(S.speed, 8.4, dt * 1.5); }
      else {
        S.angle += dt * 0.055;
        target = V(Math.cos(S.angle) * 72, 0, Math.sin(S.angle * 1.1) * 60);
        target[1] = world.surfaceY(target[0], target[2]) + 4;
        S.speed = lerp(S.speed, 3.4, dt);
      }
      const wx = target[0] - at[0], wy = target[1] - at[1], wz = target[2] - at[2], wl = (Math.hypot(wx, wy, wz) || 1) / S.speed;
      const turn = Math.min(1, dt * (S.mode === 'chase' ? 2.2 : 0.8));
      S.vel[0] += (wx / wl - S.vel[0]) * turn; S.vel[1] += (wy / wl - S.vel[1]) * turn; S.vel[2] += (wz / wl - S.vel[2]) * turn;
      at[0] += S.vel[0] * dt; at[1] += S.vel[1] * dt; at[2] += S.vel[2] * dt;
      const floor = world.surfaceY(at[0], at[2]) + 1.2;
      if (at[1] < floor) at[1] = lerp(at[1], floor, dt * 4);
      face(sk, S.vel, dt, 2.5);
      sk.mat.wagging.value[1] = 0.6 + S.speed / 5;
      if (S.mode === 'chase' && d < 1.7) {
        ev.bite = true;
        S.mode = 'patrol'; S.cool = 7;
        const k = -6 / (d || 1);
        set(S.vel, toP[0] * k, toP[1] * k, toP[2] * k);
      }
      ev.sharkMode = S.mode;
      ev.sharkDist = d;
    }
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
