// lagoon/creatures.js — everything that swims: the schools of fish, the turtle, the mantas, the
// reef sharks and the orcas, and the shadows they throw on the sand. Each body is modelled once,
// nose along +x, from lathes and thin plates (the skill pack's build.js); how it swims is the
// vertex shader's work (./glsl.js BODY_V). The sim says where each animal is; this gives it a
// depth, a stroke, a lean into its turns, and, for the orcas, the leap.

import { Geometry, Node, material, lathe, sphere, cylinder, translate, scale, rotateX, rotateZ, quat } from '@clarity-js/gl';
import { curve, join, paint, solid, copies } from '../../../../skills/clarity-gl-models/recipes/build.js';
import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';
import { BODY_V, BODY_F, SHADE_V, SHADE_F } from './glsl.js';
import { depthAt, MAX_SCHOOLS, MAX_FISH } from './sim.js';

const TAU = Math.PI * 2, UP = [0, 1, 0];
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const FISH_COLOURS = ['#ffd43a', '#39c8ee', '#ff8a3d', '#e9eef2'];

// ── putting a body together ──────────────────────────────────────────────────────────────
/** A round body along x from its tail to its nose: profile [[x, radius], …], then made taller or wider. */
function spindle(profile, segments, tall = 1, wide = 1) {
  return scale(rotateZ(lathe(profile.map(([x, r]) => [Math.max(0, r), x]), segments), -Math.PI / 2), 1, tall, wide);
}
/** A thin plate with the outline [[x, y], …], standing in the xy plane: a fin. */
function plate(outline, thick = 0.02) {
  let area = 0, cx = 0, cy = 0;
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; area += a[0] * b[1] - b[0] * a[1]; cx += a[0]; cy += a[1]; }
  const o = area < 0 ? outline.slice().reverse() : outline, out = [], h = thick / 2;
  cx /= o.length; cy /= o.length;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    out.push(cx, cy, h, a[0], a[1], h, b[0], b[1], h, cx, cy, -h, b[0], b[1], -h, a[0], a[1], -h);
  }
  return out;
}
/** The same plate lying flat: outline [[x, z], …] (a pectoral fin, a fluke), at height y. With `both`, its mirror image too. */
function flat(outline, y = 0, thick = 0.02, both = true) {
  const one = translate(rotateX(plate(outline, thick), Math.PI / 2), 0, y, 0);
  return both ? join(one, translate(rotateX(plate(outline.map(([x, z]) => [x, -z]), thick), Math.PI / 2), 0, y, 0)) : one;
}

function fishModel() {
  const t = join(
    spindle(curve([[-0.15, 0], [-0.12, 0.014], [-0.05, 0.042], [0.03, 0.052], [0.1, 0.036], [0.15, 0]], 3), 8, 1.2, 0.8),
    plate([[-0.125, 0], [-0.215, 0.075], [-0.19, 0], [-0.215, -0.075]], 0.012),
    flat([[0.05, 0.03], [-0.03, 0.105], [-0.045, 0.03]], -0.01, 0.01));
  return { tris: t, color: paint(t, (x, y) => (x < -0.17 ? [1.25, 1.2, 0.9] : y > 0.015 ? [0.72, 0.72, 0.72] : [1.05, 1.05, 1.05])) };
}
function sharkModel() {
  const t = join(
    spindle(curve([[-0.95, 0], [-0.88, 0.03], [-0.6, 0.075], [-0.2, 0.15], [0.2, 0.185], [0.55, 0.15], [0.82, 0.075], [0.95, 0]], 4), 14, 0.9, 1),
    plate([[0.3, 0.1], [0.03, 0.52], [-0.07, 0.5], [-0.12, 0.1]], 0.03),                                  // the fin that cuts the surface
    plate([[-0.42, 0.06], [-0.55, 0.19], [-0.6, 0.18], [-0.6, 0.06]], 0.02),
    plate([[-0.84, 0], [-1.2, 0.42], [-1.12, 0.03], [-1.08, -0.2], [-0.86, -0.03]], 0.025),               // the tail
    flat([[0.44, 0.1], [0.3, 0.13], [-0.02, 0.64], [-0.1, 0.62], [0.1, 0.1]], -0.06, 0.025));
  const top = '#7c7668', spine = '#5f5a50', belly = '#e9e6dc', tip = '#17171b';
  return { tris: t, length: 2.15, color: paint(t, (x, y, z) => (y > 0.4 || Math.abs(z) > 0.5 || (x < -1.06 && y > 0.22) ? tip : y < -0.07 && Math.abs(z) < 0.2 ? belly : Math.abs(z) < 0.06 && y > 0.1 ? spine : top)) };
}
function orcaModel() {
  const t = join(
    spindle(curve([[-1.7, 0], [-1.6, 0.05], [-1.3, 0.1], [-0.7, 0.27], [0, 0.41], [0.6, 0.42], [1.1, 0.34], [1.45, 0.22], [1.64, 0.1], [1.7, 0]], 4), 22, 1, 0.94),
    plate([[0.44, 0.36], [0.2, 1.14], [0.08, 1.2], [0, 0.92], [-0.12, 0.36]], 0.05),                      // the tall fin
    flat([[0.95, 0.3], [0.78, 0.37], [0.45, 0.86], [0.3, 0.87], [0.24, 0.7], [0.5, 0.3]], -0.2, 0.04),    // the paddles
    flat([[-1.5, 0], [-1.72, 0.5], [-1.98, 0.6], [-1.88, 0.18], [-1.82, 0], [-1.88, -0.18], [-1.98, -0.6], [-1.72, -0.5]], 0, 0.04, false));   // the flukes
  const black = '#0b0c10', white = '#f3f3ee', grey = '#555a63';
  const eye = (x, z) => ((x - 1.2) / 0.19) ** 2 + ((Math.abs(z) - 0.26) / 0.085) ** 2 < 1;
  return {
    tris: t, length: 3.6,
    color: paint(t, (x, y, z) => {
      const fin = Math.abs(z) > 0.44 || x < -1.5 || y > 0.45;
      if (fin) return y < -0.005 && x < -1.5 ? white : black;
      if (y > 0.02 && eye(x, z)) return white;                                                           // the patch behind the eye
      if (y < -0.13 && x > -1.3) return white;                                                            // the belly and the chin
      if (y < 0.12 && y > -0.2 && x < -0.5 && x > -1.25 && Math.abs(z) > 0.1) return white;               // the flank
      if (y > 0.24 && x < -0.16 && x > -0.62 && Math.abs(z) > 0.035) return grey;                          // the saddle behind the fin
      return black;
    }),
  };
}
function mantaModel() {
  const K = 16, M = 8, P = [], Q = [], out = [];
  for (let k = 0; k <= K; k++) {
    const z = (k / K * 2 - 1) * 1.2, u = Math.abs(z) / 1.2, le = 0.58 - 0.78 * u ** 1.5, te = -0.62 + 0.42 * u ** 1.1 + 0.1 * Math.sin(u * Math.PI), th = 0.15 * (1 - u) ** 1.3 + 0.004;
    const a = [], b = [];
    for (let m = 0; m <= M; m++) { const v = m / M, x = te + (le - te) * v, y = th * Math.sin(Math.PI * v ** 0.8) ** 0.7; a.push([x, y, z]); b.push([x, -y * 0.55, z]); }
    P.push(a); Q.push(b);
  }
  for (let k = 0; k < K; k++) for (let m = 0; m < M; m++) {
    const a = P[k][m], b = P[k][m + 1], c = P[k + 1][m], d = P[k + 1][m + 1], e = Q[k][m], f = Q[k][m + 1], g = Q[k + 1][m], h = Q[k + 1][m + 1];
    out.push(...a, ...c, ...b, ...b, ...c, ...d, ...e, ...f, ...g, ...f, ...h, ...g);
  }
  const t = join(out,
    flat([[0.5, 0.1], [0.84, 0.17], [0.86, 0.23], [0.5, 0.27]], 0, 0.03),                                 // the two horns that funnel plankton in
    translate(rotateZ(cylinder(0.022, 1.15, 5, { top: 0.004 }), Math.PI / 2), -1.17, 0, 0));              // the tail
  const top = '#232936', mark = '#8d96a3', belly = '#e8e8e2';
  return { tris: t, length: 2.4, color: paint(t, (x, y, z) => (y < -0.002 ? belly : x > 0.08 && x < 0.44 && Math.abs(z) > 0.14 && Math.abs(z) < 0.5 + (0.44 - x) * 0.5 ? mark : Math.abs(z) > 1.05 ? mark : top)) };
}
function turtleModel() {
  const shell = scale(sphere(1, 3), 0.45, 0.17, 0.36);
  for (let i = 1; i < shell.length; i += 3) if (shell[i] < 0) shell[i] *= 0.45;
  const t = join(shell,
    translate(scale(sphere(1, 2), 0.13, 0.085, 0.1), 0.55, 0, 0),
    flat([[0.32, 0.24], [0.2, 0.3], [-0.1, 0.84], [-0.22, 0.82], [-0.04, 0.28]], -0.02, 0.025),
    flat([[-0.32, 0.18], [-0.62, 0.36], [-0.67, 0.27], [-0.44, 0.1]], -0.02, 0.02));
  const a = '#5f5230', b = '#8b7741', rim = '#3f3722', skin = '#74824f', pale = '#c9cf9d';
  return {
    tris: t, length: 1,
    color: paint(t, (x, y, z) => {
      const on = (x / 0.45) ** 2 + (z / 0.36) ** 2;
      if (on <= 1.02 && y > -0.08) return y < 0.01 ? pale : on > 0.8 ? rim : (Math.floor(x * 6.5 + 20) + Math.floor(Math.abs(z) * 7 + 0.5)) % 2 ? a : b;       // the plates of the shell
      return y < -0.03 ? pale : Math.abs(z) > 0.6 || x < -0.55 ? pale : skin;
    }),
  };
}

// how each kind swims: side to side, up and down, with wings, waves along the body
const KINDS = {
  shark: { model: sharkModel, move: [0.17, 0, 0, 0.85], max: 3, shade: [1.05, 0.26] },
  orca: { model: orcaModel, move: [0, 0.075, 0, 0.8], max: 3, shade: [1.8, 0.55] },
  manta: { model: mantaModel, move: [0, 0, 0.5, 0], max: 2, shade: [0.75, 1.1] },
  turtle: { model: turtleModel, move: [0, 0, 0.26, 0], max: 1, shade: [0.5, 0.42] },
};

/**
 * U: the shared uniforms; sim: the lagoon. Returns { root, update(dt, sun), wakes, fishCount, dispose }.
 * `wakes` is what broke the surface this step (fins, backs): [x, z, strength] for the ripples.
 */
export function createLife(U, sim, { quality = 'high', seed = 1 } = {}) {
  const rand = seeded(seed + 7), root = new Node(), hi = quality === 'high';
  const cap = hi ? MAX_FISH : 40, MAXF = cap * MAX_SCHOOLS, made = [];

  // the fish: one geometry, drawn once for all of them
  const fm = fishModel(), swim = new Float32Array(MAXF * 2);
  const fishGeo = solid(fm.tris, 50, { color: fm.color, aSwim: { data: swim, size: 2, instanced: true, dynamic: true } });
  const shoal = copies(fishGeo, MAXF, { colors: true });
  shoal.count = 0;
  root.add(new Node(shoal.geometry, material({ vertex: BODY_V, fragment: BODY_F, uniforms: { ...U, uMove: { value: [0.2, 0, 0, 1.0] }, uNow: { value: [0, 0, 0, 0] }, uLength: { value: 0.3 } }, defines: { SWIMS: 1 } })));
  made.push(fishGeo, shoal);
  const groups = new Map();                       // school id → the fish that are in it

  // the big animals: a few of each, hidden until the sim has one
  const pools = {};
  for (const [name, kind] of Object.entries(KINDS)) {
    const m = kind.model(), geo = solid(m.tris, 50, { color: m.color });
    made.push(geo);
    pools[name] = Array.from({ length: kind.max }, () => {
      const now = { value: [rand.range(0, TAU), 0.5, 0, 0] };
      const node = new Node(geo, material({ vertex: BODY_V, fragment: BODY_F, uniforms: { ...U, uMove: { value: kind.move }, uNow: now, uLength: { value: m.length } }, defines: { SWIMS: 1 }, cull: 'none' }));
      node.quaternion = quat.create(); node.visible = false;
      root.add(node);
      return { node, now, y: -0.5, h: 0, turn: 0, roll: 0, pitch: 0, seen: false, air: rand.range(8, 20), wake: 0 };
    });
  }

  // shadows on the sand
  const quad = new Geometry({ attributes: { position: { data: new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1]) } } });
  const MAXS = MAXF + 12, shades = copies(quad, MAXS, { colors: true });
  const shadeNode = new Node(shades.geometry, material({ vertex: SHADE_V, fragment: SHADE_F, blend: 'alpha', depthWrite: false, cull: 'none', polygonOffset: [-2, -2] }));
  shadeNode.order = 5;
  root.add(shadeNode);
  made.push(quad, shades);

  const q1 = quat.create(), q2 = quat.create(), pos = [0, 0, 0], sc = [1, 1, 1], tone = [0, 0, 0], wakes = [];
  let shadeCount = 0, sunX = 0, sunZ = 0;
  /** A shadow under something at (x, y, z) heading h, `long` by `wide`. */
  function shade(x, y, z, h, long, wide, strength = 0.42) {
    if (shadeCount >= MAXS) return;
    const floor = -depthAt(x, z), up = y - floor;
    if (floor < -2.7 || up < 0) return;                                                // too deep to see a shadow on
    const sx = x + sunX * up, sz = z + sunZ * up, soft = 1 + up * 0.35;
    pos[0] = sx; pos[1] = -depthAt(sx, sz) + 0.03; pos[2] = sz; sc[0] = long * soft; sc[2] = wide * soft;
    tone[0] = strength / soft * clamp((2.7 + floor) / 0.6, 0, 1);
    shades.set(shadeCount++, { position: pos, heading: -h, scale: sc, color: tone });
  }

  function place(a, x, z, h, y, dt, { pitch = 0, roll = 0 } = {}) {
    const turn = dt > 0 ? wrap(h - a.h) / dt : 0;
    a.turn = damp(a.turn, a.seen ? clamp(turn, -3, 3) : 0, 5, dt); a.h = h; a.seen = true;
    a.y = y; a.pitch = pitch; a.roll = roll;
    quat.fromAxisAngle(q1, UP, -h);
    quat.multiply(q1, q1, quat.fromAxisAngle(q2, [0, 0, 1], pitch));
    quat.multiply(a.node.quaternion, q1, quat.fromAxisAngle(q2, [1, 0, 0], roll));
    a.node.position[0] = x; a.node.position[1] = y; a.node.position[2] = z;
    a.node.visible = true;
  }
  const wake = (a, dt, x, z, strength, every = 0.06) => { a.wake -= dt; if (a.wake <= 0) { a.wake = every; wakes.push([x, z, strength]); } };

  function fishes(dt, t) {
    const live = new Set();
    for (const s of sim.schools) {
      live.add(s.id);
      let g = groups.get(s.id);
      if (!g) groups.set(s.id, (g = { list: [], species: s.species, gone: 0 }));
      g.x = s.x; g.z = s.z; g.h = s.h; g.v = s.v; g.panic = Math.max(0, s.panic); g.px = s.px; g.pz = s.pz;
      const want = Math.min(cap, Math.round(s.n));
      while (g.list.length < want) g.list.push({ x: s.x + rand.range(-0.2, 0.2), z: s.z + rand.range(-0.2, 0.2), h: s.h, a: rand.range(0, TAU), r: Math.sqrt(rand.range(0.05, 1)), w: rand.sign() * rand.range(0.5, 1.1), d: rand(), phase: rand.range(0, TAU), size: 0, full: rand.range(1.0, 1.4) });
      if (g.list.length > want) g.list.length = want;                                 // the ones a shark took
    }
    let n = 0;
    for (const [id, g] of groups) {
      const leaving = !live.has(id);
      if (leaving) { g.gone += dt; g.x += Math.cos(g.h) * dt; g.z += Math.sin(g.h) * dt; if (g.gone > 1.2) { groups.delete(id); continue; } }
      const count = g.list.length, ring = 0.26 + 0.075 * Math.sqrt(count), colour = FISH_COLOURS[g.species % FISH_COLOURS.length], floor = depthAt(g.x, g.z);
      for (const f of g.list) {
        // each fish has a place that goes round the middle of the school, and swims after it
        const a = f.a + t * f.w, rr = ring * f.r * (1 + 1.6 * g.panic), tx = g.x + Math.cos(a) * rr - Math.cos(g.h) * g.v * 0.25 * f.d, tz = g.z + Math.sin(a) * rr - Math.sin(g.h) * g.v * 0.25 * f.d;
        const dx = tx - f.x, dz = tz - f.z, dist = Math.hypot(dx, dz), speed = Math.min(2.9 + 2 * g.panic, 0.25 + dist * 4);
        if (dist > 0.02) f.h += clamp(wrap(Math.atan2(dz, dx) - f.h), -8 * dt, 8 * dt);
        f.x += Math.cos(f.h) * speed * dt; f.z += Math.sin(f.h) * speed * dt;
        f.phase += dt * (5 + 8 * speed);
        f.size = leaving ? Math.max(0, f.size - dt * 1.2) : Math.min(f.full, f.size + dt * 1.5);
        if (n >= MAXF) break;
        const y = -(0.3 + f.d * Math.max(0.2, floor - 0.75)) + 0.04 * Math.sin(f.phase * 0.13);
        pos[0] = f.x; pos[1] = y; pos[2] = f.z;
        shoal.set(n, { position: pos, heading: -f.h, scale: f.size, color: colour });
        swim[n * 2] = f.phase; swim[n * 2 + 1] = 0.55 + 0.25 * Math.min(2, speed);
        shade(f.x, y, f.z, f.h, 0.13 * f.size, 0.055 * f.size, 0.3);
        n++;
      }
    }
    shoal.count = n;
    shoal.commit(); shoal.geometry.touch('aSwim');
    return n;
  }

  function update(dt, t, sunDir) {
    sunX = -sunDir[0] / sunDir[1]; sunZ = -sunDir[2] / sunDir[1];
    shadeCount = 0; wakes.length = 0;
    const fish = fishes(dt, t);

    const use = (pool, list, each) => { pool.forEach((a, i) => { const s = list[i]; if (!s) { a.node.visible = false; a.seen = false; return; } each(a, s); }); };

    use(pools.shark, sim.sharks, (a, s) => {
      const y = damp(a.seen ? a.y : -0.9, s.mode === 'leave' ? -0.9 : -0.3, 1.5, dt);    // high in the water: the fin is out
      place(a, s.x, s.z, s.h, y, dt, { roll: -a.turn * 0.07 });
      a.now.value[0] += dt * (2.4 + 3.2 * s.v); a.now.value[1] = damp(a.now.value[1], 0.38 + 0.2 * s.v, 4, dt); a.now.value[2] = -a.turn * 0.1;
      shade(s.x, y, s.z, s.h, 1.0, 0.25);
      if (y > -0.42) wake(a, dt, s.x + Math.cos(s.h) * 0.1, s.z + Math.sin(s.h) * 0.1, 0.006 + 0.004 * s.v);
    });

    use(pools.manta, sim.mantas, (a, s) => {
      place(a, s.x, s.z, s.h, -0.55 - 0.1 * Math.sin(a.now.value[0] * 0.5), dt, { roll: -a.turn * 0.22 });
      a.now.value[0] += dt * (2.0 + 1.2 * s.roll); a.now.value[1] = 0.75 + 0.25 * s.roll;
      shade(s.x, a.y, s.z, s.h, 0.7, 1.05, 0.36);
    });

    use(pools.turtle, sim.turtle ? [sim.turtle] : [], (a, s) => {
      // it grazes near the bottom, and comes up for air now and then
      a.air -= dt;
      if (a.air < -3) a.air = rand.range(16, 26);
      const up = a.air < 0, floor = depthAt(s.x, s.z), y = damp(a.seen ? a.y : -1, up ? -0.1 : s.v < 0.3 ? -floor + 0.45 : -0.95, 1.1, dt);
      place(a, s.x, s.z, s.h, y, dt, { pitch: clamp((y - a.y) * 3, -0.5, 0.5) });
      a.now.value[0] += dt * (1.4 + 4 * s.v); a.now.value[1] = 0.5 + 0.8 * Math.min(1, s.v + (up ? 0.4 : 0));
      shade(s.x, y, s.z, s.h, 0.5, 0.42);
      if (y > -0.16) wake(a, dt, s.x + Math.cos(s.h) * 0.5, s.z + Math.sin(s.h) * 0.5, 0.03, 0.4);
    });

    use(pools.orca, sim.pod ? sim.pod.orcas : [], (a, s) => {
      const j = s.jump, air = Math.sin(Math.PI * clamp(1 - s.surf, 0, 1)) * (s.surf > 0 ? 1 : 0);
      let y = -0.78 + 0.5 * air, pitch = 0.22 * Math.cos(Math.PI * clamp(1 - s.surf, 0, 1)) * (s.surf > 0 ? 1 : 0), roll = damp(a.roll, 0, 3, dt);
      if (j > 0) {                                  // the leap: up out of the water on its side, and down on its back
        y = -0.78 + 4 * 2.5 * j * (1 - j);
        pitch = Math.atan2(4 * 2.5 * (1 - 2 * j) / 1.7, 2.4);
        roll = Math.PI * 0.62 * Math.min(1, j * 1.6) ** 2;
        a.leapt = true;
      }
      const was = a.y;
      place(a, s.x, s.z, s.h, y, dt, { pitch, roll });
      a.now.value[0] += dt * 3.2; a.now.value[1] = j > 0 ? 0.25 : 0.7;
      shade(s.x, y, s.z, s.h, 1.75, 0.5, j > 0 ? 0.6 : 0.42);
      if (y > -0.7 && y < 0.3) wake(a, dt, s.x, s.z, 0.008 + 0.035 * air, 0.08);
      a.left = j > 0 && was <= 0.1 && y > 0.1;       // the moment it clears the water
    });
    shades.count = shadeCount;
    shades.commit();
    return fish;
  }

  return {
    root, update, wakes, pools,
    get shadows() { return shadeCount; },
    dispose() { for (const g of made) g.dispose(); },
  };
}
