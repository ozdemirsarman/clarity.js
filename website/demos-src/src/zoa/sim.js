// zoa/sim.js — the tank as rules, with no picture: mats of zoanthid polyps on rock, the light over
// them, the food that drifts past, and what a finger on a polyp does. Plain numbers, seeded
// chance, no DOM and no renderer: the same file runs in the page, behind the AI contract, and in
// the Node tests. The picture (./engine.js) only reads it.
//
//   const sim = createSim({ seed: 5 })
//   sim.feed(); sim.touch('Rasta'); sim.setLight('actinic'); sim.step(1 / 60)
//   sim.events   → what happened this step      sim.report() → what the HUD and an agent read
//
// What is true of the animals and kept here: a zoanthid lives mostly on light and grows a little
// faster when it is fed; a mat spreads by budding at its edge; a touched polyp shuts and the rest
// of its colony follows, the nearest first; and with the lights off they close.

import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';

/** The inside of the glass: x −1.5 … 1.5, z −1 … 1, y 0 … 2. The water stands at `water`, the sand at `sand`. */
export const TANK = { w: 3, d: 2, h: 2, water: 1.78, sand: 0.12 };
export const LIGHTS = ['day', 'actinic', 'moon'];
export const PINCHES = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * The colonies, by the names the hobby gives them. size: the radius of an open polyp; cap: the
 * most polyps the mat is given room for; on: which rock, and where on it (a direction from its middle).
 */
export const MORPHS = [
  { id: 'rasta', name: 'Rasta', size: 0.058, cap: 64, rock: 0, at: [-0.28, 0.78, 0.56] },
  { id: 'armor', name: 'Armor of God', size: 0.066, cap: 56, rock: 0, at: [0.52, 0.62, 0.58] },
  { id: 'hornet', name: 'Rainbow Hornet', size: 0.06, cap: 52, rock: 1, at: [-0.3, 0.72, 0.62] },
  { id: 'dragon', name: 'Radioactive Dragon Eye', size: 0.07, cap: 46, rock: 1, at: [0.62, 0.66, 0.42] },
  { id: 'chaos', name: 'Utter Chaos', size: 0.074, cap: 40, rock: 2, at: [0.1, 0.8, 0.6] },
  { id: 'eagle', name: 'Eagle Eye', size: 0.05, cap: 60, rock: 0, at: [-0.82, 0.5, 0.28] },
  { id: 'melon', name: 'Watermelon', size: 0.056, cap: 48, rock: 2, at: [-0.7, 0.58, 0.42] },
  { id: 'nuclear', name: 'Nuclear Green', size: 0.088, cap: 30, rock: 3, at: [-0.1, 0.9, 0.42] },
];

/** The rockwork: four lumpy eggs. c: middle, r: radii, seed: its own lumps. */
export const ROCKS = [
  { c: [-0.56, 0.5, -0.2], r: [0.84, 0.52, 0.6], seed: 1.3 },
  { c: [0.74, 0.36, 0.1], r: [0.6, 0.4, 0.5], seed: 4.1 },
  { c: [0.14, 0.98, -0.44], r: [0.5, 0.34, 0.4], seed: 7.7 },
  { c: [1.1, 0.2, 0.56], r: [0.28, 0.19, 0.25], seed: 2.2 },
];
/** How far a rock stands out along a direction (a unit vector), as a share of its radii. */
export function lump(rock, d) {
  const s = rock.seed;
  return 1 + 0.085 * Math.sin(d[0] * 5.1 + s) * Math.sin(d[1] * 4.3 + s * 1.7) + 0.065 * Math.sin(d[2] * 6.7 + s * 0.6) * Math.cos(d[0] * 3.1 - s) + 0.03 * Math.sin((d[0] + d[1] - d[2]) * 11 + s * 2.3)
    + 0.022 * Math.sin(d[0] * 19 + s * 3.1) * Math.sin(d[2] * 17 - s) + 0.018 * Math.sin(d[1] * 23 + d[2] * 13 + s * 5);
}
/** The point of a rock's surface along a direction from its middle. */
export function rockPoint(rock, d, out = [0, 0, 0]) {
  const k = lump(rock, d);
  out[0] = rock.c[0] + rock.r[0] * d[0] * k; out[1] = rock.c[1] + rock.r[1] * d[1] * k; out[2] = rock.c[2] + rock.r[2] * d[2] * k;
  return out;
}
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The water: a slow turn round the middle of the tank, with the pulse of a wave pump in it. Units a second. */
export function flowAt(x, y, z, t, out = [0, 0, 0]) {
  const g = 0.07 + 0.04 * Math.sin(t * 0.8);
  out[0] = -(y - 0.95) * g; out[1] = x * g * 0.42; out[2] = 0.03 * Math.sin(t * 0.37 + x * 2);
  return out;
}

/** How open the polyps want to be under each light, and what the light gives a colony to grow on (buds a second). */
const REST = { day: 1, actinic: 1, moon: 0.16 }, GROW = { day: 0.05, actinic: 0.045, moon: 0 };

export function createSim({ seed = 5 } = {}) {
  const rand = seeded(seed), looks = seeded(seed + 101);

  // ── where every polyp will ever be: each mat is laid out from its middle outwards, like the seeds of a sunflower
  const px = [], py = [], pz = [], nx = [], ny = [], nz = [], of = [], sz = [];
  const middles = MORPHS.map((m) => rockPoint(ROCKS[m.rock], unit(m.at)));
  const colonies = MORPHS.map((m, k) => {
    const rock = ROCKS[m.rock], d0 = unit(m.at), p0 = middles[k];
    const n0 = unit([d0[0] / rock.r[0], d0[1] / rock.r[1], d0[2] / rock.r[2]]);
    const u = unit(cross(n0, [0.13, 1, 0.21])), v = cross(n0, u), first = px.length, turn = rand() * 6.283;
    for (let i = 0, tries = 0; px.length - first < m.cap && tries < m.cap * 4; i++, tries++) {
      const rho = m.size * 1.36 * Math.sqrt(i + 0.35), th = i * 2.39996 + turn;
      const q = [p0[0] + (u[0] * Math.cos(th) + v[0] * Math.sin(th)) * rho, p0[1] + (u[1] * Math.cos(th) + v[1] * Math.sin(th)) * rho, p0[2] + (u[2] * Math.cos(th) + v[2] * Math.sin(th)) * rho];
      const d = unit([(q[0] - rock.c[0]) / rock.r[0], (q[1] - rock.c[1]) / rock.r[1], (q[2] - rock.c[2]) / rock.r[2]]);
      const p = rockPoint(rock, d), n = unit([d[0] / rock.r[0], d[1] / rock.r[1], d[2] / rock.r[2]]);
      if (p[1] < TANK.sand + m.size * 1.2 || Math.abs(p[0]) > TANK.w / 2 - 0.12 || Math.abs(p[2]) > TANK.d / 2 - 0.12 || n[1] < -0.15) continue;
      let free = true;                       // a mat keeps to its own ground: what lies nearer the middle of another mat is that mat's
      const own = Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]);
      for (let j = 0; j < middles.length && free; j++) if (j !== k && Math.hypot(p[0] - middles[j][0], p[1] - middles[j][1], p[2] - middles[j][2]) < own + m.size * 0.6) free = false;
      for (let j = 0; j < first && free; j++) if (Math.hypot(px[j] - p[0], py[j] - p[1], pz[j] - p[2]) < (sz[j] + m.size) * 0.95) free = false;
      for (let r = 0; r < ROCKS.length && free; r++) if (r !== m.rock) { const o = ROCKS[r], e = Math.hypot((p[0] - o.c[0]) / o.r[0], (p[1] - o.c[1]) / o.r[1], (p[2] - o.c[2]) / o.r[2]); if (e < 1.12) free = false; }
      if (!free) continue;
      px.push(p[0]); py.push(p[1]); pz.push(p[2]); nx.push(n[0]); ny.push(n[1]); nz.push(n[2]); of.push(k); sz.push(m.size * (0.9 + 0.2 * looks()));
    }
    const count = px.length - first;
    return { id: m.id, name: m.name, morph: k, first, cap: count, grown: Math.max(3, Math.round(count * 0.3)), energy: rand() * 0.6, bloom: false, x: p0[0], y: p0[1], z: p0[2], n: n0, reach: m.size * 1.36 * Math.sqrt(count) + m.size };
  });
  const N = px.length;
  const open = new Float32Array(N), rest = new Float32Array(N), grow = new Float32Array(N), hold = new Float32Array(N), shutAt = new Float32Array(N).fill(Infinity), shutFor = new Float32Array(N);
  const pace = new Float32Array(N), night = new Float32Array(N);
  for (let i = 0; i < N; i++) { pace[i] = 0.2 + 0.5 * looks(); night[i] = 0.05 + 0.22 * looks(); }
  for (const c of colonies) for (let i = 0; i < c.grown; i++) { grow[c.first + i] = 1; open[c.first + i] = 1; rest[c.first + i] = 1; }

  const food = [], events = [];
  let light = 'day', clarity = 1, pinches = PINCHES, t = 0, foodId = 0, done = false;
  const flow = [0, 0, 0];

  /** Shut polyp i now (or after `wait` seconds) and keep it shut for `seconds`. */
  const shut = (i, seconds, wait = 0) => { if (wait <= 0) { hold[i] = Math.max(hold[i], seconds); } else if (t + wait < shutAt[i]) { shutAt[i] = t + wait; shutFor[i] = seconds; } };

  const sim = {
    colonies, food, events, count: N, px, py, pz, nx, ny, nz, of, sz, open, grow,
    get t() { return t; }, get light() { return light; }, get clarity() { return clarity; }, get pinches() { return pinches; }, get done() { return done; },

    /** 'day' | 'actinic' | 'moon'. False when there is no such light. */
    setLight(name) { if (!LIGHTS.includes(name)) return false; if (name !== light) { light = name; events.push({ type: 'light', name }); } return true; },

    /** A pinch of food on the water, at x across the tank (−1.4 … 1.4; the middle when left out). False when the hand is empty. */
    feed(x = 0) {
      if (!Number.isFinite(x) || pinches < 1) return false;
      x = clamp(x, -1.3, 1.3); pinches -= 1;
      for (let i = 0; i < 30; i++) food.push({ id: ++foodId, x: clamp(x + rand.range(-0.24, 0.24), -1.42, 1.42), y: TANK.water - 0.02 - rand() * 0.06, z: rand.range(-0.45, 0.75), vx: 0, vy: -0.1, vz: 0, age: 0, down: 0 });
      events.push({ type: 'feed', x });
      return true;
    },

    /**
     * A finger on a polyp: the index of one, or the name (or id) of a colony, whose middle polyp is
     * touched. It shuts, and its colony follows from there outwards. Returns the polyp's index, or −1.
     */
    touch(which) {
      let i = -1;
      if (typeof which === 'string') { const c = colonies.find((k) => k.id === which.toLowerCase() || k.name.toLowerCase() === which.toLowerCase()); if (c) i = c.first; }
      else if (Number.isInteger(which) && which >= 0 && which < N && grow[which] > 0.5) i = which;
      if (i < 0) return -1;
      const c = colonies[of[i]];
      let n = 0;
      for (let j = c.first; j < c.first + c.grown; j++) { const d = Math.hypot(px[j] - px[i], py[j] - py[i], pz[j] - pz[i]); shut(j, 3.4 + 2.6 * pace[j] + Math.max(0, 0.8 - d), d * 1.5); n++; }
      for (let j = 0; j < N; j++) if (of[j] !== of[i] && grow[j] > 0.5 && Math.hypot(px[j] - px[i], py[j] - py[i], pz[j] - pz[i]) < 0.2) shut(j, 1.4, 0.15);     // a neighbour flinches
      events.push({ type: 'touch', x: px[i], y: py[i], z: pz[i], colony: c.name, polyps: n });
      return i;
    },

    step(dt) {
      dt = Math.min(dt, 0.05); t += dt;
      pinches = Math.min(PINCHES, pinches + dt / 6);
      clarity = Math.min(1, clarity + dt * 0.012);

      // the polyps: quick to shut, slow to open; under the moon they mostly close, each in its own time
      for (let i = 0; i < N; i++) {
        if (grow[i] <= 0) continue;
        if (grow[i] < 1) grow[i] = Math.min(1, grow[i] + dt / 4);
        rest[i] += ((light === 'moon' ? night[i] : REST[light]) - rest[i]) * (1 - Math.exp(-dt * pace[i] * 0.9));
        if (t >= shutAt[i]) { hold[i] = Math.max(hold[i], shutFor[i]); shutAt[i] = Infinity; }
        let want = rest[i];
        if (hold[i] > 0) { hold[i] -= dt; want = 0; }
        open[i] += (want - open[i]) * (1 - Math.exp(-dt * (want < open[i] ? 9 : 0.5 + pace[i])));
      }

      // the food: carried by the water and sinking; an open polyp it brushes takes it and shuts on it
      for (let f = food.length - 1; f >= 0; f--) {
        const p = food[f];
        p.age += dt;
        if (p.down > 0) { p.down += dt; if (p.down > 3) { food.splice(f, 1); clarity = Math.max(0.2, clarity - 0.006); } continue; }
        flowAt(p.x, p.y, p.z, t, flow);
        const k = 1 - Math.exp(-dt * 2.5);
        p.vx += (flow[0] - p.vx) * k; p.vy += (flow[1] - 0.085 - p.vy) * k; p.vz += (flow[2] - p.vz) * k;
        p.x = clamp(p.x + p.vx * dt, -1.44, 1.44); p.y = Math.min(TANK.water - 0.01, p.y + p.vy * dt); p.z = clamp(p.z + p.vz * dt, -0.94, 0.94);
        for (const r of ROCKS) {               // it slides over the rock and never through it
          const ex = (p.x - r.c[0]) / r.r[0], ey = (p.y - r.c[1]) / r.r[1], ez = (p.z - r.c[2]) / r.r[2], e = Math.hypot(ex, ey, ez);
          if (e < 1.08 && e > 0.001) { const s = 1.08 / e; p.x = r.c[0] + ex * s * r.r[0]; p.y = r.c[1] + ey * s * r.r[1]; p.z = r.c[2] + ez * s * r.r[2]; }
        }
        let eaten = false;
        for (const c of colonies) {
          if (Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) > c.reach + 0.12) continue;
          for (let i = c.first; i < c.first + c.grown && !eaten; i++) {
            if (open[i] < 0.6 || hold[i] > 0) continue;
            const s = sz[i], d = Math.hypot(p.x - (px[i] + nx[i] * s * 0.7), p.y - (py[i] + ny[i] * s * 0.7), p.z - (pz[i] + nz[i] * s * 0.7));
            if (d < s * 1.5) { eaten = true; shut(i, 2 + pace[i]); c.energy += 1.5; events.push({ type: 'catch', x: px[i], y: py[i], z: pz[i], colony: c.name }); }
          }
          if (eaten) break;
        }
        if (eaten) { food.splice(f, 1); continue; }
        if (p.y <= TANK.sand + 0.015) { p.y = TANK.sand + 0.015; p.down = 0.001; }
        else if (p.age > 45) { food.splice(f, 1); clarity = Math.max(0.2, clarity - 0.006); }
      }

      // the mats: light feeds them slowly (less in cloudy water), food feeds them fast; a mat with enough puts out a bud at its edge
      for (const c of colonies) {
        if (c.grown >= c.cap) continue;
        c.energy += dt * GROW[light] * clarity;
        if (c.energy >= 1) {
          c.energy -= 1;
          const i = c.first + c.grown++;
          grow[i] = 0.02; open[i] = 0; rest[i] = light === 'moon' ? night[i] : 1;
          events.push({ type: 'bud', x: px[i], y: py[i], z: pz[i], colony: c.name });
          if (c.grown >= c.cap) { c.bloom = true; events.push({ type: 'bloom', name: c.name, id: c.id, count: colonies.filter((k) => k.bloom).length }); }
        }
      }
      if (!done && colonies.every((c) => c.bloom)) { done = true; events.push({ type: 'garden' }); }
    },

    /** What the page shows and an agent reads, in round numbers. */
    report() {
      let polyps = 0, wide = 0;
      for (let i = 0; i < N; i++) if (grow[i] > 0) { polyps++; wide += open[i]; }
      return {
        light, clarity: Math.round(clarity * 100) / 100, pinches: Math.floor(pinches + 1e-6), food: food.length,
        open: polyps ? Math.round(wide / polyps * 100) / 100 : 0, polyps, room: N, blooms: colonies.filter((c) => c.bloom).length,
        colonies: colonies.map((c) => ({ id: c.id, name: c.name, polyps: c.grown, room: c.cap, x: Math.round(c.x * 100) / 100 })),
      };
    },
  };
  return sim;
}

/**
 * What to do next, from the report alone: what the page's own agent follows, and a fair policy for
 * any other. Returns { act, args, why } or null when there is nothing to do but wait.
 */
export function advise(tank) {
  if (!tank) return null;
  if (tank.blooms === tank.colonies.length) return tank.light === 'actinic' ? null : { act: 'setLight', args: ['actinic'], why: 'every mat is full: blue light shows what they are' };
  if (tank.light === 'moon') return { act: 'setLight', args: ['day'], why: 'they are closed in the dark and will not eat' };
  if (tank.pinches >= 1 && tank.food < 14 && tank.clarity > 0.62 && tank.open > 0.55) {
    // over the mat that is furthest from full: the food sinks nearly straight down
    let most = null;
    for (const c of tank.colonies) if (c.polyps < c.room && (!most || c.polyps / c.room < most.polyps / most.room)) most = c;
    if (most) return { act: 'feed', args: [most.x], why: most.name + ' has room for ' + (most.room - most.polyps) + ' more' };
  }
  return null;
}
