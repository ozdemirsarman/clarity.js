// dustup/sim.js — the chase, as numbers. No three.js and no DOM in here: the same code runs in
// the page, behind the AI contract, and in Node (scripts/dustup-balance.mjs drives whole
// evenings in a second to keep the game fair).
//
// The rule of the game is one sentence: a rider can only chase what he can see, and he
// cannot see through the dust your wheels throw when you slide.

export const CELL = 16;                 // rocks are laid on a hashed grid: the flat is endless, and the same for a given seed
export const DUSK = 240;                // seconds from golden hour to night
export const R_CAR = 1.15;
export const SIGHT = 95;                // how far a rider sees in clear evening air, metres
export const STEER_GAIN = 1.6;          // heading error (rad) → steering command
export const PLAYER = { top: 22, accel: 10, brake: 14, turn: 2.5, grip: 7.0, slide: 2.0 };
export const RIDER = { top: 22, accel: 9, brake: 14, turn: 2.3, grip: 6.0, slide: 2.0 };
export const NAMES = ['Rattler', 'Sidewinder', 'Coyote', 'Gila', 'Cholla', 'Tumbleweed', 'Mesa', 'Dust Devil', 'Jackrabbit', 'Roadrunner',
  'Scorpion', 'Yucca', 'Saguaro', 'Arroyo', 'Buzzard', 'Mirage', 'Flint', 'Ocotillo', 'Badger', 'Caliche'];

const K_DUST = 60;                      // how much a slide blinds: optical depth across a fresh wall ≈ K · rate / speed
const GRID = 96, GCELL = 2.5;           // the dust the riders look through, rasterised around the car ten times a second
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * One step of a car. The heading turns first; the velocity stays where it was pointing, so a
 * hard turn at speed leaves part of it sideways. Grip eats the sideways part — slowly, when
 * the car is thrown into the turn. That slide is the game.
 */
export function drive(c, steer, dt, P) {
  const sp = Math.hypot(c.vx, c.vz);
  c.h = wrap(c.h + steer * P.turn * clamp(sp / 9, 0.25, 1) * dt);
  const fx = Math.sin(c.h), fz = Math.cos(c.h);
  let vf = c.vx * fx + c.vz * fz, vl = c.vx * fz - c.vz * fx;
  const thrown = smooth(0.45, 0.95, Math.abs(steer)) * smooth(9, 17, sp);
  vf += clamp(P.top * c.throttle - vf, -P.brake * dt, P.accel * dt);
  vl *= Math.exp(-mix(P.grip, P.slide, thrown) * dt);
  c.vx = fx * vf + fz * vl; c.vz = fz * vf - fx * vl;
  c.x += c.vx * dt; c.z += c.vz * dt;
  c.vl = vl; c.steer = steer;
  return c;
}

/**
 * A driver, as a pure function of what the AI contract shows: try a fan of headings, roll the
 * car forward along each, keep the one that stays off the rocks and away from the pack — and,
 * when a rider that can see you is close, throw the car sideways to put a wall between you.
 * `mem` is the driver's own short memory; `now` is the game clock.
 */
export function planDrive(view, mem, now, { lag = 0, horizon = 2.0 } = {}) {
  const pack = view.pack.filter((p) => p.state === 'chase');
  if (mem.until === undefined) { mem.until = 0; mem.cool = 0; mem.side = 1; }
  // a slow hand: plan from where the car will be by the time the thumb has moved
  const c = { x: view.car.x, z: view.car.z, h: view.car.heading, vx: view.car.vx ?? Math.sin(view.car.heading) * view.car.speed, vz: view.car.vz ?? Math.cos(view.car.heading) * view.car.speed, throttle: 1 };
  for (let t = 0; t < lag - 1e-6; t += 0.05) drive(c, clamp(wrap((mem.heading ?? c.h) - c.h) * STEER_GAIN, -1, 1), 0.05, PLAYER);
  const riders = pack.map((p) => ({ p, vx: Math.sin(p.heading) * (p.speed ?? 0), vz: Math.cos(p.heading) * (p.speed ?? 0) }));
  for (const r of riders) { r.x = r.p.x + r.vx * lag; r.z = r.p.z + r.vz * lag; }
  let close = null;
  for (const r of riders) { const d = Math.hypot(r.x - c.x, r.z - c.z); if (!close || d < close.d) close = { p: r.p, d }; }
  const steps = Math.round(horizon * 10);
  const roll = (off) => {
    const s = { ...c }, want = c.h + off;
    let cost = Math.abs(off) * 0.5;
    for (let k = 1; k <= steps; k++) {
      const t = k * 0.1, urgency = 1.25 - t / horizon;
      drive(s, clamp(wrap(want - s.h) * STEER_GAIN, -1, 1), 0.1, PLAYER);
      for (const r of view.rocks) {
        const g = Math.hypot(r.x - s.x, r.z - s.z) - r.r - 1.7;
        if (g < 0) return cost + 3000 * urgency;
        if (g < 3.5) cost += (3.5 - g) * 1.4 * urgency;
      }
      if (t > 1.6) continue;
      for (const r of riders) {
        const g = Math.hypot(r.x + r.vx * t - s.x, r.z + r.vz * t - s.z);
        if (g < 3.4) cost += 1200 * urgency; else if (g < 13) cost += (13 - g) * (13 - g) * 0.3;
      }
    }
    for (const r of riders) cost += 16 * Math.exp(-Math.hypot(r.x - s.x, r.z - s.z) / 24);
    let cover = 0;
    for (const r of view.rocks) if (Math.hypot(r.x - s.x, r.z - s.z) < 42) cover++;
    return cost - Math.min(cover, 6) * (pack.length ? 0.9 : 0);
  };
  if (now >= mem.cool && close && close.d > 9 && close.d < 30 && !close.p.blind) {
    const L = roll(1.25), R = roll(-1.25);
    if (Math.min(L, R) < 900) { mem.side = L <= R ? 1 : -1; mem.until = now + 0.75; mem.cool = now + 2.4; }
  }
  let best = null, why = 'open ground';
  for (const off of [0, 0.2, -0.2, 0.45, -0.45, 0.8, -0.8, 1.25, -1.25, 1.8, -1.8]) {
    let cost = roll(off);
    if (now < mem.until && off * mem.side >= 0.8) cost -= 60;
    if (!best || cost < best.cost) best = { cost, off };
  }
  if (now < mem.until && best.off * mem.side >= 0.8) why = `throwing dust at ${close ? close.p.name : 'the pack'}`;
  else if (Math.abs(best.off) > 0.3) why = best.cost > 400 ? 'no clean line' : 'round a rock';
  else if (close && close.d < 40) why = `${close.p.name} ${close.p.blind ? 'is blind' : 'is on me'}`;
  const h = wrap(c.h + best.off);
  mem.heading = h;
  return { x: c.x + Math.sin(h) * 40, z: c.z + Math.cos(h) * 40, heading: h, why };
}

export function createSim({ seed = 5, dust = true } = {}) {
  let rand = mulberry(seed);
  const sim = {
    seed, t: 0, status: 'idle',           // idle (the title screen: a car and a pack, nothing counts) | playing | over | night (you outlasted them)
    wave: 0, shaken: 0, wrecks: 0, combo: 0, best: 0, dusk: 0, rest: 0, clear: true, ended: '',
    car: null, pack: [], puffs: [], events: [],
    wind: { x: 0, z: 0 },
    wantH: Math.PI, aim: { x: 0, z: 0, live: false },
    nextId: 1,
  };
  let cache = new Map(), nameAt = 0, look = 0, comboAt = -9, phase = [0, 0, 0];
  const grid = new Float32Array(GRID * GRID);
  let gx0 = 0, gz0 = 0;

  // ── the flat: rock spires on a hashed grid, in gardens with open ground between ──
  const h3 = (i, j, k) => {
    let h = Math.imul(sim.seed | 0, 0x9e3779b1) ^ Math.imul(i, 0x85ebca6b) ^ Math.imul(j, 0xc2b2ae35) ^ Math.imul(k, 0x27d4eb2f);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  };
  const vnoise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return mix(mix(h3(i, j, 9), h3(i + 1, j, 9), ux), mix(h3(i, j + 1, 9), h3(i + 1, j + 1, 9), ux), uy);
  };
  function rockIn(i, j) {
    const key = i * 65536 + j;
    let k = cache.get(key);
    if (k !== undefined) return k;
    k = null;
    const cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL;
    const garden = smooth(0.38, 0.72, vnoise(i / 4.2 + 31.7, j / 4.2 - 8.3));
    // nothing near the start, and a clear run ahead of it: the first seconds belong to the driver
    const open = Math.hypot(cx, cz) < 62 || (Math.abs(cx) < 20 && cz < 0 && cz > -150);
    if (!open && h3(i, j, 1) < 0.05 + 0.34 * garden) {
      const s = h3(i, j, 2);
      k = {
        id: i + ':' + j, x: (i + 0.2 + 0.6 * h3(i, j, 3)) * CELL, z: (j + 0.2 + 0.6 * h3(i, j, 4)) * CELL,
        r: 1.4 + 2.8 * s * s, tall: 2.6 + 6.5 * h3(i, j, 5) * (0.5 + s), spin: h3(i, j, 6) * 6.283, lean: h3(i, j, 7),
      };
    }
    if (cache.size > 6000) cache = new Map();
    cache.set(key, k);
    return k;
  }
  function rocksNear(x, z, rad, out = []) {
    const i0 = Math.floor((x - rad - 4) / CELL), i1 = Math.floor((x + rad + 4) / CELL), j0 = Math.floor((z - rad - 4) / CELL), j1 = Math.floor((z + rad + 4) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = rockIn(i, j); if (k && Math.hypot(k.x - x, k.z - z) < rad + k.r) out.push(k); }
    return out;
  }

  // ── dust ─────────────────────────────────────────────────────────────────────
  // A puff is a mass spread over a growing disc. The riders look through a coarse raster of
  // it; the renderer draws the very same puffs, so what hides you on screen hides you in the rules.
  function rasterise() {
    grid.fill(0);
    gx0 = sim.car.x - GRID * GCELL / 2; gz0 = sim.car.z - GRID * GCELL / 2;
    for (const p of sim.puffs) {
      const reach = p.r * 2.3, i0 = Math.max(0, Math.floor((p.x - reach - gx0) / GCELL)), i1 = Math.min(GRID - 1, Math.ceil((p.x + reach - gx0) / GCELL));
      const j0 = Math.max(0, Math.floor((p.z - reach - gz0) / GCELL)), j1 = Math.min(GRID - 1, Math.ceil((p.z + reach - gz0) / GCELL));
      const inv = 1 / (p.r * p.r);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = gx0 + (i + 0.5) * GCELL - p.x, dz = gz0 + (j + 0.5) * GCELL - p.z;
        grid[j * GRID + i] += p.w * Math.exp(-(dx * dx + dz * dz) * inv);
      }
    }
  }
  function dustAt(x, z) {
    const i = Math.floor((x - gx0) / GCELL), j = Math.floor((z - gz0) / GCELL);
    return i < 0 || j < 0 || i >= GRID || j >= GRID ? 0 : grid[j * GRID + i];
  }
  /** Optical depth of the dust between two points: above about 1, you cannot see across. */
  function haze(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), n = clamp(Math.ceil(L / 2.5), 2, 40);
    let s = 0;
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; s += dustAt(mix(ax, bx, t), mix(az, bz, t)); }
    return s * L / n;
  }
  function throwDust(c, dt) {
    const sp = Math.hypot(c.vx, c.vz);
    if (sp < 4 || !dust) return;
    const side = Math.abs(c.vl);
    const rate = 0.02 * smooth(5, 18, sp) + 0.95 * smooth(1.2, 7, side);
    c.mass += rate * dt * K_DUST; c.emit += dt;
    if (c.emit < (side > 1.2 ? 0.06 : 0.2)) return;
    const fx = Math.sin(c.h), fz = Math.cos(c.h), heavy = smooth(1.2, 7, side);
    sim.puffs.push({
      x: c.x - fx * 1.5 + (rand() - 0.5) * 0.8, z: c.z - fz * 1.5 + (rand() - 0.5) * 0.8,
      vx: c.vx * 0.10 + fz * c.vl * 0.25, vz: c.vz * 0.10 - fx * c.vl * 0.25,
      m: c.mass, r: 1.3 + heavy * 0.9, grow: 1.2 + heavy * 1.1, age: 0, life: 6 + heavy * 5 + rand() * 1.5, w: 0, heavy, seed: rand(),
    });
    c.mass = 0; c.emit = 0;
    if (sim.puffs.length > 900) sim.puffs.splice(0, sim.puffs.length - 900);
  }

  // ── the pack ─────────────────────────────────────────────────────────────────
  function newCar(x, z, h, v) { return { x, z, h, vx: Math.sin(h) * v, vz: Math.cos(h) * v, vl: 0, steer: 0, throttle: 1, emit: 0, mass: 0 }; }
  function blockedByRock(ax, az, bx, bz) {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    for (const k of rocksNear(mx, mz, L / 2)) {
      if (k.r < 3) continue;
      const t = clamp((k.x - ax) * ux + (k.z - az) * uz, 0, L);
      if (Math.hypot(ax + ux * t - k.x, az + uz * t - k.z) < k.r * 0.7) return true;
    }
    return false;
  }
  function spawnPack(count, pace) {
    const c = sim.car, back = c.h + Math.PI;
    for (let n = 0; n < count; n++) {
      let x = 0, z = 0, guard = 0;
      do {
        const a = back + (rand() - 0.5) * 2.5, d = 72 + rand() * 20;
        x = c.x + Math.sin(a) * d; z = c.z + Math.cos(a) * d;
      } while (guard++ < 30 && (rocksNear(x, z, 4).length || sim.pack.some((p) => Math.hypot(p.x - x, p.z - z) < 7)));
      const h = Math.atan2(c.x - x, c.z - z);
      const p = newCar(x, z, h, Math.max(14, Math.hypot(c.vx, c.vz)));
      Object.assign(p, {
        id: sim.nextId++, name: NAMES[nameAt++ % NAMES.length], state: 'chase', tint: Math.floor(rand() * 4),
        P: { ...RIDER, top: RIDER.top * pace * (0.985 + rand() * 0.03) },
        blind: false, unseen: 0, flank: ((n % 3) - 1) * 11 + (rand() - 0.5) * 4, wantH: h, last: { x: c.x, z: c.z, vx: c.vx, vz: c.vz, t: sim.t }, eyes: 26, wreckAt: 0, by: '',
      });
      sim.pack.push(p);
    }
  }
  function wreck(p, by, other) {
    if (p.state === 'wreck') return;
    const was = p.state;
    p.state = 'wreck'; p.wreckAt = sim.t; p.by = by; p.vx *= 0.15; p.vz *= 0.15; p.throttle = 0;
    if (was !== 'chase') return;
    sim.combo = sim.t - comboAt < 4.5 ? sim.combo + 1 : 1; comboAt = sim.t;
    if (sim.status === 'playing') { sim.shaken++; sim.wrecks++; sim.best = Math.max(sim.best, sim.combo); }
    sim.events.push({ type: 'wreck', id: p.id, name: p.name, x: p.x, z: p.z, by, blind: !!p.blind, combo: sim.combo, other: other ? other.name : '', second: other === null });
  }
  /** What a rider decides ten times a second: where the car is (if he can see it), and a line through the rocks he can see. */
  function think(p) {
    const c = sim.car, d = Math.hypot(c.x - p.x, c.z - p.z);
    const sight = SIGHT * (1 - 0.38 * sim.dusk);
    const sees = d < sight && haze(p.x, p.z, c.x, c.z) < 1 && !blockedByRock(p.x, p.z, c.x, c.z);
    p.blind = !sees;
    let tx, tz;
    if (sees) {
      p.unseen = 0; p.last = { x: c.x, z: c.z, vx: c.vx, vz: c.vz, t: sim.t };
      const lead = clamp(d / 34, 0, 1.1);
      tx = c.x + c.vx * lead; tz = c.z + c.vz * lead;
    } else {
      const since = Math.min(sim.t - p.last.t, 2.2);                 // he keeps going where he last saw you heading
      tx = p.last.x + p.last.vx * since; tz = p.last.z + p.last.vz * since;
      if (Math.hypot(tx - p.x, tz - p.z) < 10) { tx = p.x + Math.sin(p.h) * 30; tz = p.z + Math.cos(p.h) * 30; }
    }
    const fx = Math.sin(p.h), fz = Math.cos(p.h);
    p.eyes = Math.max(3.5, 34 * Math.exp(-1.3 * haze(p.x, p.z, p.x + fx * 26, p.z + fz * 26)));   // in the dust he sees a car length ahead
    // each rider comes at you from his own side, so one wall rarely hides you from all of them
    if (sees && d > 16) { const cv = Math.hypot(c.vx, c.vz) || 1, k = p.flank * Math.min(1, (d - 16) / 30); tx += c.vz / cv * k; tz -= c.vx / cv * k; }
    const want = Math.atan2(tx - p.x, tz - p.z);
    const seen = rocksNear(p.x, p.z, p.eyes);
    const others = sim.pack.filter((q) => q !== p && q.state !== 'gone' && Math.hypot(q.x - p.x, q.z - p.z) < Math.min(p.eyes, 30));
    // he rolls the car forward along a fan of lines, as far as he can see, and takes the straightest one that stays whole
    let best = null;
    for (const off of [0, 0.25, -0.25, 0.55, -0.55, 0.95, -0.95, 1.5, -1.5]) {
      const s = { x: p.x, z: p.z, h: p.h, vx: p.vx, vz: p.vz, throttle: 1 }, line = want + off;
      let cost = Math.abs(off);
      for (let k = 1; k <= 13; k++) {
        const t = k * 0.1, soon = 1.35 - t / 1.3;
        drive(s, clamp(wrap(line - s.h) * STEER_GAIN, -1, 1), 0.1, p.P);
        if (Math.hypot(s.x - p.x, s.z - p.z) > p.eyes) break;         // he cannot judge what he cannot see
        let dead = false;
        for (const r of seen) {
          const g = Math.hypot(r.x - s.x, r.z - s.z) - r.r - R_CAR * 0.7 - 0.6;
          if (g < 0) { cost += 1000 * soon; dead = true; break; }
          if (g < 2.2) cost += (2.2 - g) * 0.7;
        }
        if (dead) break;
        for (const q of others) {
          const still = q.state === 'wreck', g = Math.hypot(q.x + (still ? 0 : q.vx * t) - s.x, q.z + (still ? 0 : q.vz * t) - s.z) - (still ? 3.0 : 2.7);
          if (g < 0) cost += (still ? 1000 : 520) * soon; else if (!still && g < 2) cost += (2 - g) * 0.5;
        }
      }
      if (!best || cost < best.cost) best = { cost, line };
    }
    p.wantH = best.line;
    p.throttle = best.cost > 900 ? 0.3 : !sees ? 0.9 : d < 30 ? 1.12 : 1;      // close, and with you in sight, he finds a little more
  }

  function reset(newSeed = sim.seed) {
    sim.seed = newSeed; rand = mulberry(newSeed); cache = new Map();
    sim.t = 0; sim.wave = 0; sim.shaken = 0; sim.wrecks = 0; sim.combo = 0; sim.best = 0; sim.dusk = 0; sim.rest = 1.6; sim.clear = true; sim.ended = '';
    sim.pack = []; sim.puffs = []; sim.events = []; nameAt = Math.floor(rand() * NAMES.length); look = 0; comboAt = -9;
    phase = [rand() * 6.283, rand() * 6.283, rand() * 6.283];
    sim.car = newCar(0, 0, Math.PI, 16); sim.wantH = Math.PI; sim.aim.live = false;
    sim.status = 'idle';
    rasterise();
  }

  function step(dt) {
    sim.events.length = 0;
    const playing = sim.status === 'playing', over = sim.status === 'over';
    if (over) dt *= 0.45;                                              // the dust settles behind the result
    sim.t += dt;
    sim.dusk = sim.status === 'idle' ? 0.06 : clamp(sim.t / DUSK, 0, 1);
    const c = sim.car;

    // wind: it swings round slowly, and it carries your wall with it
    const wa = phase[0] + 0.9 * Math.sin(sim.t * 0.031 + phase[1]) + 0.5 * Math.sin(sim.t * 0.013 + phase[2]);
    const ws = 2.3 + 1.1 * Math.sin(sim.t * 0.05 + phase[1] * 2);
    sim.wind.x = Math.sin(wa) * ws; sim.wind.z = Math.cos(wa) * ws;

    // the car
    if (sim.aim.live) {
      if (Math.hypot(sim.aim.x - c.x, sim.aim.z - c.z) > 10) sim.wantH = Math.atan2(sim.aim.x - c.x, sim.aim.z - c.z);
      else sim.aim.live = false;
    }
    c.throttle = over ? 0 : 1;
    drive(c, over ? 0 : clamp(wrap(sim.wantH - c.h) * STEER_GAIN, -1, 1), dt, PLAYER);
    throwDust(c, dt);

    // the dust: it spreads, thins, and drifts down the wind
    let live = 0;
    for (const p of sim.puffs) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const slow = Math.exp(-1.6 * dt);
      p.vx *= slow; p.vz *= slow;
      p.x += (p.vx + sim.wind.x * Math.min(1, p.age * 0.8)) * dt; p.z += (p.vz + sim.wind.z * Math.min(1, p.age * 0.8)) * dt;
      p.r += p.grow * Math.exp(-p.age / 2.4) * dt;
      p.w = p.m / (Math.PI * p.r * p.r) * (1 - smooth(p.life * 0.55, p.life, p.age));
      sim.puffs[live++] = p;
    }
    sim.puffs.length = live;

    // the riders
    look -= dt;
    const thinkNow = look <= 0;
    if (thinkNow) { look = 0.1; rasterise(); }
    for (const p of sim.pack) {
      if (p.state === 'wreck') { p.vx *= Math.exp(-4 * dt); p.vz *= Math.exp(-4 * dt); p.x += p.vx * dt; p.z += p.vz * dt; continue; }
      if (p.state === 'chase' && thinkNow && !over) think(p);
      if (over) { p.throttle = 0.25; p.wantH = p.h + 0.5; }
      drive(p, clamp(wrap(p.wantH - p.h) * STEER_GAIN, -1, 1), dt, p.P);
      throwDust(p, dt);
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (p.state === 'gone') { p.goneFor += dt; continue; }
      p.unseen = p.blind ? p.unseen + dt : 0;
      for (const k of rocksNear(p.x, p.z, 2)) if (Math.hypot(k.x - p.x, k.z - p.z) < k.r + R_CAR * 0.7) { wreck(p, 'rock'); break; }
      if (p.state !== 'chase') continue;
      if (p.unseen > 9 || d > 150) {                                  // lost you: he peels away
        p.state = 'gone'; p.goneFor = 0; p.throttle = 0.7; p.wantH = p.h + (rand() < 0.5 ? 1.2 : -1.2);
        if (playing) sim.shaken++;
        sim.events.push({ type: 'lost', id: p.id, name: p.name, x: p.x, z: p.z });
        continue;
      }
      if (d < 2.6 && !over) {
        if (playing) { sim.status = 'over'; sim.ended = 'caught'; sim.events.push({ type: 'caught', name: p.name, x: c.x, z: c.z }); }
        else { p.state = 'gone'; p.goneFor = 0; p.wantH = p.h + 1.4; }  // on the title screen nobody is ever caught
      }
    }
    // riders into each other, and into wrecks
    for (let a = 0; a < sim.pack.length; a++) for (let b = a + 1; b < sim.pack.length; b++) {
      const p = sim.pack[a], q = sim.pack[b];
      if (p.state === 'gone' || q.state === 'gone' || (p.state === 'wreck' && q.state === 'wreck')) continue;
      const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1e-3;
      if (d > R_CAR * 2) continue;
      if (p.state === 'wreck') wreck(q, 'wreck');
      else if (q.state === 'wreck') wreck(p, 'wreck');
      else if (Math.hypot(q.vx - p.vx, q.vz - p.vz) > (p.blind || q.blind ? 6 : 11)) { wreck(p, 'rider', q); wreck(q, 'rider', null); }
      else { const push = (R_CAR * 2 - d) / 2; p.x -= dx / d * push; p.z -= dz / d * push; q.x += dx / d * push; q.z += dz / d * push; }
    }
    sim.pack = sim.pack.filter((p) => !(p.state === 'wreck' && sim.t - p.wreckAt > 10) && !(p.state === 'gone' && (p.goneFor > 7 || Math.hypot(p.x - c.x, p.z - c.z) > 130)));

    // the car and the things it can hit
    if (!over) {
      let hit = false;
      for (const k of rocksNear(c.x, c.z, 2)) {
        const d = Math.hypot(k.x - c.x, k.z - c.z), need = k.r + R_CAR * 0.72;
        if (d >= need) continue;
        if (playing) hit = true;
        else { c.x += (c.x - k.x) / d * (need - d); c.z += (c.z - k.z) / d * (need - d); }
      }
      for (const p of sim.pack) if (p.state === 'wreck' && Math.hypot(p.x - c.x, p.z - c.z) < R_CAR * 1.9 && playing) hit = true;
      if (hit) { sim.status = 'over'; sim.ended = 'crash'; c.vx *= 0.1; c.vz *= 0.1; sim.events.push({ type: 'crash', x: c.x, z: c.z }); }
    }

    // nightfall: they will not ride the rocks in the dark
    if (playing && sim.t >= DUSK) {
      sim.status = 'night'; sim.ended = 'night';
      for (const p of sim.pack) if (p.state === 'chase') { p.state = 'gone'; p.goneFor = 0; p.throttle = 0.7; p.wantH = p.h + (rand() < 0.5 ? 1.6 : -1.6); }
      sim.events.push({ type: 'night' });
    }
    // the pack: the longer you are out here, the more of them come and the harder they ride.
    // Shake one off and another is on his way; shake them all and you get a breath.
    if (sim.status === 'playing' || sim.status === 'idle') {
      const riding = sim.pack.reduce((n, p) => n + (p.state === 'chase' ? 1 : 0), 0);
      const want = playing ? Math.min(7, 2 + Math.floor(sim.t / 28)) : 3;
      if (riding === 0 && sim.clear === false) { sim.clear = true; if (playing) sim.events.push({ type: 'clear' }); sim.rest = Math.max(sim.rest, 3.2); }
      if (riding < want) {
        sim.rest -= dt;
        if (sim.rest <= 0) {
          spawnPack(1, playing ? Math.min(1.2, 1.05 + 0.15 * sim.t / DUSK) : 1.03);
          sim.wave++; sim.clear = false; sim.rest = 4.5 + rand() * 3;
          sim.events.push({ type: 'rider', name: sim.pack[sim.pack.length - 1].name, riding: riding + 1 });
        }
      }
    }
    return sim.events;
  }

  /** Drive towards a point on the flat. Once the car is nearly there it simply carries on. */
  function steer(x, z) {
    x = Number(x); z = Number(z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    sim.aim.x = x; sim.aim.z = z; sim.aim.live = true;
  }
  /** Drive on a compass heading (radians; 0 is +z, π/2 is +x). */
  function steerHeading(h) { if (Number.isFinite(h)) { sim.wantH = wrap(h); sim.aim.live = false; } }

  function start(newSeed) { reset(newSeed ?? sim.seed); sim.status = 'playing'; }

  /** What a driver can see from the seat: plain data, rounded — the AI contract reads this. */
  function view() {
    const c = sim.car, r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
    return {
      car: { x: r1(c.x), z: r1(c.z), heading: r2(c.h), speed: r1(Math.hypot(c.vx, c.vz)), slide: r2(clamp(Math.abs(c.vl) / 8, 0, 1)), vx: r1(c.vx), vz: r1(c.vz) },
      pack: sim.pack.filter((p) => p.state !== 'gone').map((p) => ({
        id: p.id, name: p.name, state: p.state, x: r1(p.x), z: r1(p.z), heading: r2(p.h), speed: r1(Math.hypot(p.vx, p.vz)),
        distance: r1(Math.hypot(p.x - c.x, p.z - c.z)), blind: p.state === 'chase' ? !!p.blind : true,
      })),
      rocks: rocksNear(c.x, c.z, 70).map((k) => ({ x: r1(k.x), z: r1(k.z), r: r1(k.r), d: Math.hypot(k.x - c.x, k.z - c.z) })).sort((a, b) => a.d - b.d).slice(0, 28).map(({ x, z, r }) => ({ x, z, r })),
      wind: { x: r1(sim.wind.x), z: r1(sim.wind.z) },
    };
  }

  /** A driver who never tires: the title screen's hands, and the yardstick for the balance script. */
  const mem = {};
  function driver(options) { return planDrive(view(), mem, sim.t, options); }

  reset();
  return Object.assign(sim, { step, steer, steerHeading, start, reset, view, driver, rocksNear, dustAt, haze, rockIn });
}
