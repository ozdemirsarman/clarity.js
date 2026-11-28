// lagoon/sim.js — the lagoon as rules, with no picture: plankton drifts with the current, corals
// open where it passes, fish come for the plankton, a manta and a turtle follow, sharks come for
// the fish, and orcas for a lagoon that is loud with all of them. Plain numbers,
// seeded chance, no DOM and no renderer: the same file runs in the page, behind the AI contract,
// and in the Node tests. The picture (./engine.js) only reads it.
//
//   const sim = createSim({ seed: 3 })
//   sim.feed(x, z); sim.splash(x, z); sim.step(1 / 60)
//   sim.events   → what happened this step      sim.report() → what the HUD and an agent read

import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';

export const VISITORS = ['corals', 'fish', 'manta', 'turtle', 'shark', 'orcas', 'breach'];
export const RADIUS = 5.7;                       // the water you can reach: inside the reef
export const GATE = -Math.PI / 2;                // the channel to the open sea points away from the eye (−z)
export const SPECIES = 4, MAX_SCHOOLS = 5, MAX_FISH = 64, PINCHES = 6;
export const CURRENT = { round: 0.09, out: 0.22, edge: 7.5 };   // the water turns slowly and spreads towards the reef: radians and units a second
const TAU = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const CAY_AT = 2.32;                              // the sand cay sits on the reef, to the left of the eye
export const CAY = { x: Math.cos(CAY_AT) * 7.3, z: Math.sin(CAY_AT) * 7.3, turn: CAY_AT };

/**
 * The shape of the place at (x, z): depth (how deep the water is; below zero is dry land), reef
 * (0 sand … 1 the top of the reef) and cay (0 … 1 the bank of sand that stands out of the water).
 * Sand in the middle, the reef nearly at the surface, the channel, then the drop to the open sea.
 */
export function shapeAt(x, z) {
  // the channel: a pass through the far side of the reef that opens like a funnel towards the sea
  const r = Math.hypot(x, z), out = Math.max(0, -z - 6.5) * 0.5, gap = z < 0 ? 1 - smooth(1.6 + out, 3.5 + 1.7 * out, Math.abs(x)) : 0;
  const reef = smooth(5.7, 6.9, r) * (1 - smooth(8.3, 9.7, r)) * (1 - gap);
  const lagoon = 1.9 - 0.55 * smooth(3.2, 6, r);
  const dx = x - CAY.x, dz = z - CAY.z, along = -dx * Math.sin(CAY_AT) + dz * Math.cos(CAY_AT), across = dx * Math.cos(CAY_AT) + dz * Math.sin(CAY_AT);
  const cay = smooth(1.5, 0.25, Math.hypot(along / 1.5, across));
  return { depth: lagoon + (0.3 - lagoon) * reef + smooth(8.4, 12.5, r) * 13 + gap * smooth(5.2, 8.2, r) * 2.4 - cay * 0.66, reef, cay };
}
/** How deep the water is at (x, z). */
export const depthAt = (x, z) => shapeAt(x, z).depth;

/** The pod's way through the lagoon: in by the channel, once round, and out again. s: distance along it. */
const IN = 9.5, ROUND = 3.5, LOOP = TAU * ROUND;
export const POD_LENGTH = IN * 2 + LOOP;
export function podPath(s, side = 0) {
  let x, z, h;
  if (s < IN) { x = 0; z = -(ROUND + IN) + s; h = Math.PI / 2; }
  else if (s < IN + LOOP) { const a = GATE - (s - IN) / ROUND; x = Math.cos(a) * ROUND; z = Math.sin(a) * ROUND; h = a - Math.PI / 2; if (s - IN < 2.2) h = Math.PI / 2 + ((s - IN) / 2.2) * (h - Math.PI / 2 + TAU * (h < -Math.PI ? 1 : 0)); }
  else { x = 0; z = -ROUND - (s - IN - LOOP); h = -Math.PI / 2; }
  return { x: x - Math.sin(h) * side, z: z + Math.cos(h) * side, h };
}

export function createSim({ seed = 1 } = {}) {
  const rand = seeded(seed);
  const corals = [];
  for (let i = 0; i < 28; i++) {                 // heads along the reef (none in the channel)
    const a = GATE + 0.62 + (i / 27) * (TAU - 1.24) + rand.range(-0.05, 0.05), r = rand.range(6.15, 7.35);
    const near = Math.hypot(Math.cos(a) * r - CAY.x, Math.sin(a) * r - CAY.z) < 2.1 ? 6.05 / r : 1;   // not under the cay's sand
    corals.push({ x: Math.cos(a) * r * near, z: Math.sin(a) * r * near, open: 0, grown: 0.34, kind: i % 3, hue: rand.int(5), size: rand.range(0.55, 1) });
  }
  for (let i = 0; i < 8; i++) {                  // and a few standing alone on the sand
    const a = (i / 8) * TAU + rand.range(-0.3, 0.3), r = rand.range(1.6, 4.4);
    corals.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, open: 0, grown: 0.34, kind: (i + 1) % 3, hue: rand.int(5), size: rand.range(0.7, 1.15), alone: true });
  }
  const bommies = corals.filter((c) => c.alone);
  const sim = {
    t: 0, pinches: PINCHES, plankton: [], corals, schools: [], sharks: [], mantas: [], turtle: null, pod: null,
    vitality: 0, growth: 0.34, fish: 0, food: 0, rich: 0, crowded: 0, lean: 0, thin: 0, lastPod: -1e9, nextSchool: 3, ids: 0,
    seen: [], events: [],

    /** A pinch of plankton on the water at (x, z). False if there is none left to give or it is outside the reef. */
    feed(x, z) {
      if (sim.pinches < 1 || !Number.isFinite(x) || !Number.isFinite(z)) return false;
      const r = Math.hypot(x, z);
      if (r > RADIUS) { x *= RADIUS / r; z *= RADIUS / r; }
      sim.pinches -= 1;
      sim.plankton.push({ id: ++sim.ids, x, z, amount: 1, age: 0 });
      sim.events.push({ type: 'feed', x, z });
      return true;
    },
    /** Slap the water at (x, z): everything near it bolts. A shark gives up its hunt. */
    splash(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
      for (const k of sim.sharks) if (Math.hypot(k.x - x, k.z - z) < 2.6 && k.mode !== 'leave') { k.mode = 'flee'; k.cool = 2.6; k.fx = x; k.fz = z; }
      for (const s of sim.schools) if (Math.hypot(s.x - x, s.z - z) < 2) { s.panic = 1.6; s.px = x; s.pz = z; }
      sim.events.push({ type: 'splash', x, z, size: 1 });
      return true;
    },
    step(dt) {
      dt = Math.min(dt, 0.05);
      sim.t += dt;
      sim.pinches = Math.min(PINCHES, sim.pinches + dt * 0.6);
      plankton(dt); reef(dt); shoals(dt); grazers(dt); hunters(dt); whales(dt);
    },
    /** What the HUD and an agent read: small, rounded, and enough to play well. */
    report() {
      const r = (v) => Math.round(v * 100) / 100, at = (o) => ({ x: r(o.x), z: r(o.z) });
      const closed = corals.reduce((a, c) => (c.open < a.open ? c : a), corals[0]);
      return {
        pinches: Math.floor(sim.pinches), plankton: r(sim.food), corals: r(sim.vitality), growth: r(sim.growth), closedAt: at(closed),
        fish: Math.round(sim.fish), schools: sim.schools.map((s) => ({ ...at(s), n: Math.round(s.n) })),
        sharks: sim.sharks.map((k) => ({ ...at(k), hunting: k.mode === 'hunt' })), mantas: sim.mantas.length, turtle: !!sim.turtle,
        orcas: sim.pod ? 3 : 0, came: sim.seen.length,
      };
    },
  };
  const meet = (name) => { if (!sim.seen.includes(name)) { sim.seen.push(name); sim.events.push({ type: 'visitor', name, count: sim.seen.length }); } };
  const steer = (a, tx, tz, dt, turn, speed) => {
    a.h += clamp(wrap(Math.atan2(tz - a.z, tx - a.x) - a.h), -turn * dt, turn * dt);
    a.x += Math.cos(a.h) * speed * dt; a.z += Math.sin(a.h) * speed * dt; a.v = speed;
  };
  const gate = (out) => [0, -(out ? 12.5 : 6.2)];
  const enter = (extra) => ({ id: ++sim.ids, x: rand.range(-0.5, 0.5), z: -11.5, h: Math.PI / 2, v: 1, age: 0, ...extra });

  function plankton(dt) {
    let food = 0;
    for (const p of sim.plankton) {               // it drifts round and outward, spreads, and thins
      p.age += dt;
      const r = Math.hypot(p.x, p.z) || 1e-3, a = Math.atan2(p.z, p.x) + CURRENT.round * dt, out = Math.min(CURRENT.edge, r + CURRENT.out * dt);
      p.x = Math.cos(a) * out; p.z = Math.sin(a) * out;
      p.amount -= dt / 26;
      if (p.amount > 0) food += p.amount;
    }
    sim.plankton = sim.plankton.filter((p) => p.amount > 0.02);
    sim.food = food;
    sim.rich = food > 2 ? sim.rich + dt : 0;
    sim.lean = food < 0.5 ? sim.lean + dt : 0;
  }
  function reef(dt) {
    let sum = 0, grown = 0;
    for (const c of corals) {                     // a coral opens while plankton passes over it
      let near = 0;
      for (const p of sim.plankton) { const reach = 1 + p.age * 0.07, d = Math.hypot(p.x - c.x, p.z - c.z) / reach; if (d < 1.6) near += p.amount * (1 - d / 1.6); }
      c.open = clamp(c.open + dt * (0.3 * Math.min(near, 2) - 1 / 110), 0, 1);
      c.grown = Math.min(1, c.grown + dt * 0.013 * c.open);      // an open coral grows: a frag is full grown after about a minute of good water
      sum += c.open; grown += c.grown;
    }
    sim.vitality = sum / corals.length; sim.growth = grown / corals.length;
    if (sim.vitality > 0.15) meet('corals');
  }
  function shoals(dt) {
    const want = sim.vitality > 0.2 ? Math.min(MAX_SCHOOLS, 1 + Math.floor((sim.vitality - 0.2) * 9)) : 0;
    sim.nextSchool -= dt;
    if (sim.schools.length < want && sim.nextSchool <= 0) {
      sim.nextSchool = 6;
      const used = sim.schools.map((s) => s.species), species = [0, 1, 2, 3].find((k) => !used.includes(k)) ?? rand.int(SPECIES);
      sim.schools.push({ ...enter({ n: 14, species, home: rand.pick(bommies), panic: 0, hungry: 0, turn: rand.sign() }) });
      sim.events.push({ type: 'arrive', kind: 'fish' });
      meet('fish');
    }
    let total = 0;
    for (const s of sim.schools) {
      s.age += dt;
      let tx, tz, speed = 0.8, best = null, score = 0;
      for (const p of sim.plankton) { const d = Math.hypot(p.x - s.x, p.z - s.z), w = p.amount / (1 + d); if (w > score && Math.hypot(p.x, p.z) < RADIUS + 0.3) { score = w; best = p; } }
      let threat = null;
      if (sim.pod) for (const o of sim.pod.orcas) if (Math.hypot(o.x - s.x, o.z - s.z) < 3) threat = o;
      if (threat) { s.panic = Math.max(s.panic, 0.6); s.px = threat.x; s.pz = threat.z; }
      if (s.panic > 0) { s.panic -= dt; tx = s.x * 2 - s.px; tz = s.z * 2 - s.pz; speed = 2.4; }
      else if (best) {
        tx = best.x; tz = best.z; speed = 1.1;
        if (Math.hypot(best.x - s.x, best.z - s.z) < 1) { speed = 0.35; best.amount -= dt * 0.05 * (s.n / 20); s.n = Math.min(MAX_FISH, s.n + dt * 1.7); s.hungry = 0; }
      } else {                                    // nothing to eat: circle the coral head it calls home
        const a = Math.atan2(s.z - s.home.z, s.x - s.home.x) + s.turn * 0.6;
        tx = s.home.x + Math.cos(a) * 1.3; tz = s.home.z + Math.sin(a) * 1.3;
        s.hungry += dt; if (s.hungry > 12) s.n -= dt * 0.35;
      }
      const r = Math.hypot(tx, tz); if (r > RADIUS - 0.3 && s.age > 6) { tx *= (RADIUS - 0.3) / r; tz *= (RADIUS - 0.3) / r; }
      if (s.age < 6 && !s.panic) { tx = 0; tz = -2; speed = 1.5; }
      steer(s, tx, tz, dt, 2.2, speed);
      const out = Math.hypot(s.x, s.z); if (out > RADIUS && s.age > 6) { s.x *= RADIUS / out; s.z *= RADIUS / out; }
      total += Math.max(0, s.n);
    }
    for (const s of sim.schools) if (s.n < 4) sim.events.push({ type: 'leave', kind: 'fish' });
    sim.schools = sim.schools.filter((s) => s.n >= 4);
    sim.fish = total;
  }
  function grazers(dt) {
    // a turtle comes to open coral, and mantas to a bloom of plankton
    if (!sim.turtle && sim.vitality > 0.4) { sim.turtle = enter({ goal: rand.pick(bommies), rest: 0 }); sim.events.push({ type: 'arrive', kind: 'turtle' }); }
    const t = sim.turtle;
    if (t) {
      t.age += dt;
      if (t.age > 5) meet('turtle');
      if (t.leaving) { steer(t, ...gate(true), dt, 1.2, 0.9); if (t.z < -11) sim.turtle = null; }
      else {
        if (Math.hypot(t.goal.x - t.x, t.goal.z - t.z) < 0.9) { t.rest += dt; if (t.rest > 5) { t.rest = 0; t.goal = rand.pick(bommies); } }
        steer(t, t.goal.x, t.goal.z, dt, 1.1, t.rest > 0 ? 0.12 : 0.55);
        if (sim.vitality < 0.15) t.leaving = true;
      }
    }
    if (sim.mantas.length < 2 && sim.schools.length && sim.rich > 14 + sim.mantas.length * 16) { sim.mantas.push(enter({ arc: rand.sign(), roll: 0 })); sim.rich = 0; sim.events.push({ type: 'arrive', kind: 'manta' }); }
    for (const m of sim.mantas) {
      m.age += dt;
      if (m.age > 6) meet('manta');
      if (sim.lean > 14) m.leaving = true;
      if (m.leaving) { steer(m, ...gate(true), dt, 0.9, 1.3); continue; }
      let best = null;
      for (const p of sim.plankton) if (!best || p.amount > best.amount) best = p;
      // it sweeps through the thickest of the bloom in wide arcs, mouth open
      const a = Math.atan2(m.z, m.x) + m.arc * 0.5, tx = best ? best.x : Math.cos(a) * 3.2, tz = best ? best.z : Math.sin(a) * 3.2;
      if (best && Math.hypot(best.x - m.x, best.z - m.z) < 1.1) { best.amount -= dt * 0.09; m.roll = Math.min(1, m.roll + dt * 0.7); } else m.roll = Math.max(0, m.roll - dt * 0.5);
      steer(m, tx, tz, dt, 0.8, 1.15);
      const r = Math.hypot(m.x, m.z); if (r > RADIUS - 0.4 && m.age > 7) steer(m, 0, 0, dt, 1.6, 0);
    }
    sim.mantas = sim.mantas.filter((m) => !(m.leaving && m.z < -11));
  }
  function hunters(dt) {
    const want = sim.fish > 220 ? 3 : sim.fish > 140 ? 2 : sim.fish > 70 ? 1 : 0, afraid = !!sim.pod;
    if (sim.sharks.length < want && !afraid && (sim.sharks.length === 0 || sim.sharks[sim.sharks.length - 1].age > 14)) {
      sim.sharks.push(enter({ mode: 'patrol', cool: rand.range(7, 10), way: sim.sharks.length % 2 ? -1 : 1, v: 1.2 }));
      sim.events.push({ type: 'arrive', kind: 'shark' });
    }
    sim.crowded = sim.sharks.length >= 2 ? sim.crowded + dt : 0;
    sim.thin = sim.fish < 25 ? sim.thin + dt : 0;
    for (const k of sim.sharks) {
      k.age += dt; k.cool -= dt;
      if (k.age > 4) meet('shark');
      if (sim.thin > 10 && k.mode !== 'leave') k.mode = 'leave';
      if (k.mode === 'leave') { steer(k, ...gate(true), dt, 1.4, 1.5); continue; }
      if (afraid) {                               // orcas in the lagoon: keep the whole reef between you and them
        const lead = sim.pod.orcas[0], a = Math.atan2(k.z - lead.z, k.x - lead.x), far = Math.atan2(-lead.z, -lead.x);
        steer(k, Math.cos(far + wrap(a - far) * 0.5) * 5.1, Math.sin(far + wrap(a - far) * 0.5) * 5.1, dt, 2.6, 2.3); k.mode = 'patrol'; k.cool = Math.max(k.cool, 6);
      } else if (k.mode === 'flee') { steer(k, k.x * 2 - k.fx, k.z * 2 - k.fz, dt, 3, 2.5); if (k.cool <= 0) { k.mode = 'patrol'; k.cool = rand.range(8, 12); } }
      else if (k.mode === 'hunt') {
        const s = sim.schools.find((q) => q.id === k.prey);
        if (!s || k.cool < -7) { k.mode = 'patrol'; k.cool = rand.range(6, 10); continue; }
        steer(k, s.x, s.z, dt, 2.6, 2.7);
        if (Math.hypot(s.x - k.x, s.z - k.z) < 0.75) {
          s.n -= 7; s.panic = 2; s.px = k.x; s.pz = k.z;
          sim.events.push({ type: 'hunt', x: s.x, z: s.z });
          k.mode = 'patrol'; k.cool = rand.range(9, 15);
        }
      } else {                                    // patrol the inside of the reef, fin out of the water
        const a = Math.atan2(k.z, k.x) + k.way * 0.45;
        steer(k, Math.cos(a) * 4.7, Math.sin(a) * 4.7, dt, 1.5, k.age < 5 ? 1.6 : 0.95);
        if (k.cool <= 0) { let prey = null; for (const s of sim.schools) if (s.n >= 10 && (!prey || Math.hypot(s.x - k.x, s.z - k.z) < Math.hypot(prey.x - k.x, prey.z - k.z))) prey = s; if (prey) { k.mode = 'hunt'; k.prey = prey.id; k.cool = 0; } else k.cool = 3; }
      }
      const r = Math.hypot(k.x, k.z); if (r > RADIUS && k.age > 5) { k.x *= RADIUS / r; k.z *= RADIUS / r; }
    }
    sim.sharks = sim.sharks.filter((k) => !(k.mode === 'leave' && k.z < -11));
  }
  function whales(dt) {
    if (!sim.pod && sim.crowded > 16 && sim.vitality > 0.5 && sim.t - sim.lastPod > 70) {
      sim.pod = { s: 0, jump: -1, orcas: [0, 1, 2].map((i) => ({ id: ++sim.ids, x: 0, z: -(ROUND + IN), h: Math.PI / 2, lag: i * 1.9, side: [0, 0.85, -0.85][i], surf: 0, breath: 2 + i * 1.7, jump: 0 })) };
      sim.events.push({ type: 'arrive', kind: 'orcas' });
    }
    const pod = sim.pod;
    if (!pod) return;
    pod.s += dt * 1.55;
    if (pod.s > IN - 2) meet('orcas');
    const lead = pod.orcas[0];
    if (pod.jump < 0 && pod.s > IN + LOOP * 0.5) { pod.jump = 0; sim.events.push({ type: 'breach', x: lead.x, z: lead.z }); }
    if (pod.jump >= 0 && pod.jump < 1) {
      pod.jump = Math.min(1, pod.jump + dt / 1.7);
      if (pod.jump === 1) { sim.events.push({ type: 'splash', x: lead.x, z: lead.z, size: 3 }); meet('breach'); }
    }
    lead.jump = pod.jump > 0 && pod.jump < 1 ? pod.jump : 0;
    for (const o of pod.orcas) {
      const p = podPath(Math.max(0, pod.s - o.lag), o.side);
      o.x = p.x; o.z = p.z; o.h = p.h;
      o.breath -= dt;                             // up for air: the back and the tall fin come out, and a blow
      if (o.breath <= 0 && !o.jump) { o.breath = 5.5; o.surf = 1; sim.events.push({ type: 'blow', x: o.x + Math.cos(o.h) * 0.55, z: o.z + Math.sin(o.h) * 0.55 }); }
      o.surf = Math.max(0, o.surf - dt / 1.8);
    }
    if (pod.s - 3.8 > POD_LENGTH) { sim.pod = null; sim.lastPod = sim.t; sim.crowded = 0; sim.events.push({ type: 'leave', kind: 'orcas' }); }
  }
  return sim;
}

/** How a careful hand would play, as a function of the report alone: used by the page's agent and by the tests. */
export function advise(view, now = 0) {
  if (view.pinches < 1) return null;
  const hunted = view.sharks.find((k) => k.hunting);
  if (hunted && view.fish < 90 && view.sharks.length < 2) return { act: 'splash', x: hunted.x, z: hunted.z, why: 'a shark is hunting and the fish are few' };
  if (view.corals < 0.55 || view.schools.length === 0) {
    // throw up-current of the closed coral: the water carries the pinch round and out to it
    const r = Math.hypot(view.closedAt.x, view.closedAt.z) || 1, from = Math.min(r, 4.9), a = Math.atan2(view.closedAt.z, view.closedAt.x) - CURRENT.round * ((r - from) / CURRENT.out);
    return { act: 'feed', x: Math.cos(a) * from, z: Math.sin(a) * from, why: `corals ${view.corals}: feed the closed ones` };
  }
  const s = view.schools.reduce((a, b) => (b.n < a.n ? b : a));
  return { act: 'feed', x: s.x + Math.cos(now * 2.4) * 0.5, z: s.z + Math.sin(now * 2.4) * 0.5, why: `fish ${view.fish}: feed the smallest school` };
}
