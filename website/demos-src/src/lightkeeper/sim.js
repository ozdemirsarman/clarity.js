// lightkeeper/sim.js — the night at sea, as numbers. No three.js and no DOM in here: the same
// code runs in the page, behind the AI contract, and in Node (scripts/lightkeeper-balance.mjs
// plays whole nights in a second to keep the game fair).
//
// The rule of the game is one sentence: a skipper steers round the rocks he has seen, and
// he has only seen a rock if your light was on it (or on him, close by) at some point.

export const LAMP = { x: 0, y: 9.2, z: 0 };           // the lantern, above the headland
export const FIELD = { near: -12, far: -106, a: 5, b: 0.29 };
export const halfWidth = (z) => FIELD.a + FIELD.b * -z;
export const NIGHT = 210;                             // seconds from dusk to dawn
export const CONE = { inner: 0.062, outer: 0.125 };   // half-angles of the beam, radians
export const ALARM = 4.0;                             // seconds from a rock at which a blind skipper raises the alarm
export const GOALS = [{ x: -7.5, z: -8.5 }, { x: 7.5, z: -8.5 }];   // the channel, either side of the rock
export const NAMES = ['Kittiwake', 'North Wind', 'Petrel', 'Good Hope', 'Evening Star', 'Osprey', 'Halcyon', 'Sea Sparkle', 'Morning Tide', 'Wanderer',
  'Mermaid', 'Sardine', 'Bonito', 'Albatross', 'Zephyr', 'Sunrise', 'Crescent', 'Heron', 'Tempest', 'Fair Wind'];

const COS_IN = Math.cos(CONE.inner), COS_OUT = Math.cos(CONE.outer);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The weather of the night at progress p (0 dusk … 1 dawn). */
export function weather(p) {
  const fog = smooth(0.2, 0.32, p) * (1 - smooth(0.44, 0.54, p)) * 0.85 + smooth(0.6, 0.7, p) * (1 - smooth(0.84, 0.93, p)) * 0.5;
  const storm = smooth(0.56, 0.68, p) * (1 - smooth(0.82, 0.92, p));
  const dawn = smooth(0.86, 1.0, p);
  return { fog, storm, dawn };
}

export function createSim({ seed = 7, alarm = ALARM, pace = 0 } = {}) {
  let rand = mulberry(seed);
  const sim = {
    seed, level: 1, t: 0, status: 'idle',            // idle (the title screen: boats sail, nothing counts) | playing | dawn | lost
    rocks: [], boats: [], events: [],
    saved: 0, lost: 0, streak: 0, best: 0,
    fog: 0, storm: 0, dawn: 0,
    target: { x: 0, z: -50 },              // where the keeper points
    spot: { x: 0, z: -50 },                // where the light actually falls (the lens is heavy)
    dir: { x: 0, y: -0.18, z: -0.98 },     // beam direction, unit
    nextId: 1, spawnIn: 2.5,
  };
  let nameAt = 0;

  /** How busy the channel is: the first night is gentle, every night after a little less so. */
  const busy = () => pace || Math.min(2.1, 1.2 + 0.15 * (sim.level - 1));
  function layRocks() {
    sim.rocks = [];
    let guard = 0;
    const count = Math.min(18, 13 + sim.level);
    while (sim.rocks.length < count && guard++ < 4000) {
      const z = mix(-22, -94, rand());
      const x = (rand() * 2 - 1) * (halfWidth(z) - 2.5);
      const r = 1.7 + rand() * rand() * 2.4;
      // keep the mouth of the channel honest, and leave a boat's width between any two rocks
      if (z > -30 && Math.abs(x) > 3.5 && Math.abs(Math.abs(x) - 7.5) < 3.2) continue;
      if (sim.rocks.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 7.2)) continue;
      sim.rocks.push({ id: sim.rocks.length, x, z, r, lit: 0, seed: rand() });
    }
  }

  function reset(newSeed) {
    if (newSeed != null) { sim.seed = newSeed; }
    rand = mulberry(sim.seed);
    sim.t = 0; sim.boats = []; sim.events = []; sim.saved = 0; sim.lost = 0; sim.streak = 0;
    sim.nextId = 1; sim.spawnIn = 1.5; nameAt = Math.floor(rand() * NAMES.length);
    layRocks();
  }

  /** How much of the beam falls on a point (0 … 1). */
  function beamOn(x, y, z) {
    const dx = x - LAMP.x, dy = y - LAMP.y, dz = z - LAMP.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const c = (dx * sim.dir.x + dy * sim.dir.y + dz * sim.dir.z) / d;
    return smooth(COS_OUT, COS_IN, c);
  }

  function spawn() {
    const z = FIELD.far - 3;
    const x = (rand() * 2 - 1) * halfWidth(z) * 0.86;
    const goal = (x < 0) !== (rand() < 0.22) ? 0 : 1;
    const kind = rand() < 0.3 ? 1 : 0;                 // 1: a trawler — bigger, slower to turn
    const b = {
      id: sim.nextId++, name: NAMES[nameAt++ % NAMES.length], kind, goal,
      x, z, h: 0, v: kind ? 2.35 : 2.75, r: kind ? 1.5 : 1.1,
      lit: 0, known: new Set(), state: 'sailing', ttc: 99, threat: -1, alarm: false, horn: 0, age: 0, sink: 0,
      phase: rand() * 6.28, sway: rand() * 2 - 1,
    };
    b.h = Math.atan2(GOALS[goal].x - x, GOALS[goal].z - z);
    sim.boats.push(b);
    sim.events.push({ type: 'spawn', id: b.id });
  }

  const OFFSETS = [0, 0.14, -0.14, 0.28, -0.28, 0.44, -0.44, 0.62, -0.62, 0.82, -0.82, 1.05, -1.05, 1.3, -1.3];
  function steerBoat(b, dt, sightNear, sightLit) {
    const g = GOALS[b.goal];
    // what the skipper learns this instant
    for (const k of sim.rocks) {
      if (b.known.has(k.id)) continue;
      const d = Math.hypot(k.x - b.x, k.z - b.z) - k.r;
      if ((b.lit > 0.3 && d < sightNear) || (k.lit > 0.3 && d < sightLit)) b.known.add(k.id);
    }
    // the course: of the headings near home, the one that — sailed the way this boat really
    // turns — stays clear of every rock he knows and inside the channel for the next 20 lengths
    const home = Math.atan2(g.x - b.x, g.z - b.z);
    const turn = b.kind ? 0.5 : 0.66, safe = 1.3, H = 0.5;
    let bestH = home, bestScore = 1e9;
    for (const off of OFFSETS) {
      const target = home + off;
      let x = b.x, z = b.z, h = b.h, clear = 9, first = 0;
      for (let i = 1; i <= 15 && clear > -0.5; i++) {
        h += clamp(wrap(target - h), -turn * H, turn * H);
        x += Math.sin(h) * b.v * H; z += Math.cos(h) * b.v * H;
        for (const k of sim.rocks) {
          if (!b.known.has(k.id)) continue;
          const d = Math.hypot(k.x - x, k.z - z) - k.r - b.r;
          if (d < clear) { clear = d; first = i; }
        }
        const out = Math.abs(x) - (halfWidth(Math.min(z, FIELD.near)) + 1);
        if (out > 0 && safe - out * 0.4 < clear) { clear = safe - out * 0.4; first = i; }
      }
      const score = (clear < safe ? (safe - clear) * 30 * (1.4 - first / 15) : 0) + Math.abs(off) + 0.3 * Math.abs(wrap(target - b.h));
      if (score < bestScore) { bestScore = score; bestH = target; }
    }
    // other boats: give way a little
    const sx = Math.cos(b.h), sz = -Math.sin(b.h);
    for (const o of sim.boats) {
      if (o === b || o.state !== 'sailing') continue;
      const rx = o.x - b.x, rz = o.z - b.z, d = Math.hypot(rx, rz);
      if (d > 4.5 || d < 1e-3) continue;
      bestH -= Math.sign(rx * sx + rz * sz || (b.id > o.id ? 1 : -1)) * (1 - d / 4.5) * 0.35;
    }
    const rate = turn;
    b.h = wrap(b.h + clamp(wrap(bestH - b.h), -rate * dt, rate * dt));
    // what he cannot see: the first unknown rock on this heading
    const fx = Math.sin(b.h), fz = Math.cos(b.h);
    let ttc = 99, threat = -1;
    for (const k of sim.rocks) {
      if (b.known.has(k.id)) continue;
      const rx = k.x - b.x, rz = k.z - b.z;
      const along = rx * fx + rz * fz, lat = Math.abs(rx * fz - rz * fx), hitR = k.r + b.r * 0.6;
      if (along < 0 || lat > hitR) continue;
      const tt = Math.max(0, along - Math.sqrt(hitR * hitR - lat * lat)) / b.v;
      if (tt < ttc) { ttc = tt; threat = k.id; }
    }
    b.ttc = ttc; b.threat = threat;
  }

  function step(dt) {
    sim.events.length = 0;
    const counting = sim.status === 'playing';
    if (sim.status === 'dawn' || sim.status === 'lost') dt *= 0.35;       // the world drifts on behind the result
    sim.t += dt;
    const p = counting ? clamp(sim.t / NIGHT, 0, 1) : 0.12;               // the title screen is a calm early night
    const w = weather(p);
    sim.fog = w.fog; sim.storm = w.storm; sim.dawn = w.dawn; sim.progress = p;

    // the lens swings towards where the keeper points
    {
      const tx = sim.target.x - LAMP.x, ty = -LAMP.y, tz = sim.target.z - LAMP.z;
      const tl = Math.hypot(tx, ty, tz) || 1;
      const wx = tx / tl, wy = ty / tl, wz = tz / tl;
      const d = sim.dir, dot = clamp(d.x * wx + d.y * wy + d.z * wz, -1, 1), ang = Math.acos(dot);
      if (ang > 1e-5) {
        const move = Math.min(ang, Math.min(ang * (1 - Math.exp(-9 * dt)), 1.4 * dt));
        const k = move / ang;
        let nx = d.x + (wx - d.x) * k, ny = d.y + (wy - d.y) * k, nz = d.z + (wz - d.z) * k;
        const nl = Math.hypot(nx, ny, nz) || 1; d.x = nx / nl; d.y = ny / nl; d.z = nz / nl;
      }
      const s = d.y < -1e-3 ? -LAMP.y / d.y : 400;
      sim.spot.x = LAMP.x + d.x * s; sim.spot.z = LAMP.z + d.z * s;
    }

    const sightNear = 12 * (1 - 0.45 * sim.fog), sightLit = 26 * (1 - 0.5 * sim.fog);
    for (const k of sim.rocks) k.lit = beamOn(k.x, 0.8, k.z);

    for (const b of sim.boats) {
      b.age += dt;
      if (b.state === 'wreck') { b.sink = Math.min(1, b.sink + dt / 5); continue; }
      if (b.state === 'saved') {                          // home: round the headland and out of the picture
        const want = Math.atan2((b.goal ? 10.5 : -10.5) - b.x, 16 - b.z);
        b.h = wrap(b.h + clamp(wrap(want - b.h), -0.6 * dt, 0.6 * dt));
        b.x += Math.sin(b.h) * b.v * dt; b.z += Math.cos(b.h) * b.v * dt;
        if (b.z > 13) b.sink = 1;
        continue;
      }
      const on = beamOn(b.x, 0.9, b.z);
      b.lit += (on - b.lit) * (1 - Math.exp(-8 * dt));
      steerBoat(b, dt, sightNear, sightLit);
      const sure = b.threat < 0 && b.ttc > 20 ? 1 : 0.86;      // a skipper who cannot see goes carefully
      const v = b.v * sure * (1 - 0.12 * sim.storm);
      b.x += Math.sin(b.h) * v * dt + sim.storm * 0.35 * b.sway * dt;
      b.z += Math.cos(b.h) * v * dt;
      b.horn = Math.max(0, b.horn - dt);
      b.alarm = b.ttc < alarm * (1 - 0.25 * sim.fog);
      if (b.alarm && b.horn <= 0) { b.horn = 3.2; sim.events.push({ type: 'horn', id: b.id, x: b.x, z: b.z, ttc: b.ttc }); }
      for (const k of sim.rocks) {
        if (Math.hypot(k.x - b.x, k.z - b.z) < k.r + b.r * 0.55) {
          b.state = 'wreck'; b.wreckAt = sim.t;
          if (counting) { sim.lost++; sim.streak = 0; }
          sim.events.push({ type: 'wreck', id: b.id, name: b.name, x: b.x, z: b.z });
          break;
        }
      }
      if (b.state === 'sailing' && b.z > GOALS[b.goal].z - 0.5) {
        b.state = 'saved';
        if (counting) { sim.saved++; sim.streak++; sim.best = Math.max(sim.best, sim.streak); }
        sim.events.push({ type: 'saved', id: b.id, name: b.name, x: b.x, z: b.z });
      }
    }
    sim.boats = sim.boats.filter((b) => !(b.sink >= 1 && b.state !== 'sailing'));

    // traffic
    const sailing = sim.boats.reduce((n, b) => n + (b.state === 'sailing' ? 1 : 0), 0);
    if (!counting || p < 0.9) {
      sim.spawnIn -= dt;
      if (sim.spawnIn <= 0 && sailing < (counting ? Math.round(9 * busy()) : 4)) {
        spawn();
        sim.spawnIn = counting ? mix(8.4, 4.0, smooth(0, 0.7, p)) / busy() * (0.8 + rand() * 0.4) : 7;
      }
    }
    if (counting && sim.lost >= 3) { sim.status = 'lost'; sim.events.push({ type: 'over' }); }
    else if (counting && p >= 1 && sailing === 0) { sim.status = 'dawn'; sim.events.push({ type: 'dawn' }); }
    return sim.events;
  }

  /** Point the light at a spot on the sea. */
  function aim(x, z) {
    z = clamp(Number(z) || 0, FIELD.far - 14, -5);
    const hw = halfWidth(z) + 6;
    sim.target.x = clamp(Number(x) || 0, -hw, hw); sim.target.z = z;
  }

  function start(newSeed, level = 1) { sim.level = Math.max(1, level | 0); reset(newSeed ?? sim.seed); sim.status = 'playing'; }

  /** What a keeper can see from the gallery: plain data, rounded — the AI contract reads this. */
  function snapshot() {
    return sim.boats.filter((b) => b.state === 'sailing').map((b) => ({
      id: b.id, name: b.name, x: +b.x.toFixed(1), z: +b.z.toFixed(1), heading: +b.h.toFixed(2),
      lit: b.lit > 0.3, alarm: !!b.alarm, danger: b.ttc < 20 ? +b.ttc.toFixed(1) : null,
      rock: b.threat >= 0 ? { x: +sim.rocks[b.threat].x.toFixed(1), z: +sim.rocks[b.threat].z.toFixed(1) } : null,
    }));
  }

  /** A keeper who never sleeps: point at whatever a skipper needs to see soonest. */
  function keeper() {
    let best = null;
    for (const b of sim.boats) {
      if (b.state !== 'sailing' || b.threat < 0) continue;
      if (!best || b.ttc < best.ttc) best = b;
    }
    if (best) { const k = sim.rocks[best.threat]; return { x: k.x * 0.7 + best.x * 0.3, z: k.z * 0.7 + best.z * 0.3, boat: best }; }
    // nobody in danger: sweep the water ahead of whoever is furthest out
    let far = null;
    for (const b of sim.boats) if (b.state === 'sailing' && (!far || b.z < far.z)) far = b;
    if (far) return { x: far.x + Math.sin(far.h) * 12, z: far.z + Math.cos(far.h) * 12, boat: null };
    return { x: Math.sin(sim.t * 0.5) * 22, z: -62 + Math.sin(sim.t * 0.31) * 18, boat: null };
  }

  reset();
  return Object.assign(sim, { step, aim, start, reset, snapshot, keeper, beamOn });
}
