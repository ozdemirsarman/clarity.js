// Drives whole evenings of Dustup without a screen, to keep the game fair:
//   node website/scripts/dustup-balance.mjs [runs] [policies,comma,separated]
// straight — never steers: should be caught on the first wave (steering matters)
// weave    — swings left and right on a clock, blind to rocks and riders
// driver   — the built-in driver (what the "AI driver" button and an agent can do)
// nodust   — the same driver, but the wheels throw no dust: should do far worse (the dust matters)
// human    — the driver with a slow thumb: decides four times a second, a third of a second late
import { createSim, DUSK } from '../demos-src/src/dustup/sim.js';

const runs = +(process.argv[2] || 20);
const LIMIT = +(process.env.LIMIT || DUSK + 5);
function play(policy, seed) {
  const sim = createSim({ seed, dust: policy !== 'nodust' });
  sim.start(seed);
  const dt = 1 / 60, by = { rock: 0, rider: 0, wreck: 0 };
  let blindWrecks = 0;
  let lost = 0, hold = 0, queue = [], maxPuffs = 0;
  for (let i = 0; i < LIMIT * 60 && sim.status === 'playing'; i++) {
    if (policy === 'weave') sim.steerHeading(Math.PI + Math.sin(sim.t * 1.1) * 1.2);
    else if (policy === 'driver' || policy === 'nodust') { if (i % 6 === 0) sim.steerHeading(sim.driver().heading); }
    else if (policy === 'human') {
      // a person: looks four times a second, the thumb arrives 0.3 s later and not quite where it was meant to
      if (sim.t >= hold) { hold = sim.t + 0.25; queue.push({ at: sim.t + 0.3, h: sim.driver({ lag: 0.3 }).heading + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.16 }); }
      while (queue.length && queue[0].at <= sim.t) sim.steerHeading(queue.shift().h);
    }
    for (const e of sim.step(dt)) { if (e.type === 'wreck') { by[e.by]++; if (e.blind) blindWrecks++; } if (e.type === 'lost') lost++; }
    maxPuffs = Math.max(maxPuffs, sim.puffs.length);
  }
  return { t: sim.t, shaken: sim.shaken, wave: sim.wave, ended: sim.ended === 'night' ? 'alive' : sim.ended || 'alive', by, lost, best: sim.best, maxPuffs, blindWrecks };
}
const only = process.argv[3]?.split(',');
for (const policy of ['straight', 'weave', 'driver', 'nodust', 'human'].filter((p) => !only || only.includes(p))) {
  let B = 0, T = 0, S = 0, W = 0, alive = 0, caught = 0, crash = 0, rock = 0, rider = 0, lost = 0, P = 0, best = 0;
  const t0 = Date.now();
  for (let n = 0; n < runs; n++) {
    const r = play(policy, 11 + n * 7);
    B += r.blindWrecks; T += r.t; S += r.shaken; W += r.wave; rock += r.by.rock; rider += r.by.rider + r.by.wreck; lost += r.lost; P = Math.max(P, r.maxPuffs); best = Math.max(best, r.best);
    if (r.ended === 'alive') alive++; else if (r.ended === 'caught') caught++; else crash++;
  }
  console.log(policy.padEnd(8), 'lasted', (T / runs).toFixed(0).padStart(3) + ' s', ' shaken', (S / runs).toFixed(1).padStart(5), ' wave', (W / runs).toFixed(1),
    ` | reached night ${alive} caught ${caught} crashed ${crash} | riders: on rocks ${(rock / runs).toFixed(1)}, into each other ${(rider / runs).toFixed(1)}, lost you ${(lost / runs).toFixed(1)}; wrecked blind ${(B / runs).toFixed(1)} | pile-up ${best} | puffs ≤ ${P} | ${((Date.now() - t0) / runs).toFixed(0)} ms/run`);
}
