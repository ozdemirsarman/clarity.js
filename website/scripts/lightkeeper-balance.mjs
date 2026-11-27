// Plays whole nights of Lightkeeper without a screen, to keep the game fair:
//   node website/scripts/lightkeeper-balance.mjs [nights] [policies,comma,separated]
// dark    — the light points at nothing: most boats should be lost (the light matters)
// human   — reacts to alarms only, half a second late, clumsily: should lose a boat or two a night
// keeper  — the built-in keeper (what the "AI keeper" button and an agent can do)
// allseen — every skipper knows every rock: nobody should be lost (steering works)
import { createSim, NIGHT } from '../demos-src/src/lightkeeper/sim.js';

const nights = +(process.argv[2] || 12);
function play(policy, seed) {
  const sim = createSim({ seed, alarm: +(process.env.ALARM || 0) || undefined, pace: +(process.env.PACE || 0) });
  sim.start(seed);
  let saved = 0, wrecks = 0, horns = 0, maxBoats = 0;
  const mem = { queue: [], seen: null, hold: 0, aim: { x: 0, z: -50 } };
  const dt = 1 / 30;
  for (let i = 0; i < (NIGHT + 90) * 30 && sim.status === 'playing'; i++) {
    if (policy === 'dark') sim.aim(60, -4);
    else if (policy === 'keeper') { const a = sim.keeper(); sim.aim(a.x, a.z); }
    else if (policy === 'human') {
      // a person: reacts to alarms only (the red flashing lamp), 0.5 s late, with a shaky thumb, one thing at a time
      const alarm = sim.boats.filter((b) => b.state === 'sailing' && b.alarm).sort((a, b) => a.ttc - b.ttc)[0];
      mem.queue.push({ at: sim.t + 0.5, alarm: alarm ? { x: sim.rocks[alarm.threat].x * 0.6 + alarm.x * 0.4, z: sim.rocks[alarm.threat].z * 0.6 + alarm.z * 0.4 } : null });
      while (mem.queue.length && mem.queue[0].at <= sim.t) mem.seen = mem.queue.shift().alarm;
      if (sim.t >= mem.hold) {
        mem.hold = sim.t + 0.7;
        if (mem.seen) mem.aim = { x: mem.seen.x + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 3, z: mem.seen.z + (Math.sin(i * 78.233) * 43758.5453 % 1) * 5 };
        else { const far = sim.boats.filter((b) => b.state === 'sailing').sort((a, b) => a.z - b.z)[Math.floor(sim.t / 2.5) % 3]; if (far) mem.aim = { x: far.x + Math.sin(far.h) * 10, z: far.z + Math.cos(far.h) * 10 }; }
      }
      sim.aim(mem.aim.x, mem.aim.z);
    }
    else if (policy === 'sweep') sim.aim(Math.sin(sim.t * 0.9) * 30, -55 + Math.sin(sim.t * 0.37) * 35);
    else if (policy === 'allseen') { for (const b of sim.boats) for (const k of sim.rocks) b.known.add(k.id); sim.aim(60, -4); }
    for (const e of sim.step(dt)) { if (e.type === 'saved') saved++; if (e.type === 'wreck') wrecks++; if (e.type === 'horn') horns++; }
    sim.lost = 0;                                   // keep counting past three
    maxBoats = Math.max(maxBoats, sim.boats.filter((b) => b.state === 'sailing').length);
  }
  return { saved, wrecks, horns, maxBoats, t: sim.t };
}
const only = process.argv[3]?.split(',');
for (const policy of ['dark', 'sweep', 'human', 'keeper', 'allseen'].filter((p) => !only || only.includes(p))) {
  let S = 0, W = 0, H = 0, M = 0, worst = 0;
  for (let n = 0; n < nights; n++) { const r = play(policy, 11 + n * 7); S += r.saved; W += r.wrecks; H += r.horns; M = Math.max(M, r.maxBoats); worst = Math.max(worst, r.wrecks); }
  console.log(policy.padEnd(8), 'saved/night', (S / nights).toFixed(1), ' wrecks/night', (W / nights).toFixed(1), ' worst', worst, ' horns', (H / nights).toFixed(0), ' most boats at once', M);
}
