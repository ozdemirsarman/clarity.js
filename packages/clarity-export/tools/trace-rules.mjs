// The rules of the Clarity game, run here to write down what they do: the Godot port has to do the same, number for number.
import fs from 'node:fs';
const { newRide, pop, tickRide, nextFeature } = await import((process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/website/demos-src/scenes/src/skate/ride.js');
const NUM = ['time', 'distance', 'x', 'lean', 'speed', 'ground', 'jump', 'air', 'push', 'land', 'grind', 'airTime', 'airLength', 'takeoff', 'steer', 'bail', 'bailAt', 'railFrom', 'score', 'cleared', 'grinds', 'eventId', 'eventTime', 'lastSeam'];
const STR = ['trick', 'lastAuto', 'event', 'label'];
const snap = (s) => ({ n: NUM.map((k) => s[k]), s: STR.map((k) => s[k]), next: (({ kind, meters }) => [kind, meters])(nextFeature(s.distance)) });
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const scenarios = [];
{ // the demonstration, 45 s
  const s = newRide(true), samples = [];
  for (let t = 1; t <= 45 * 120; t++) { tickRide(s, 1 / 120); if (t % 30 === 0) samples.push({ t, ...snap(s) }); }
  scenarios.push({ name: 'the demonstration rides itself for 45 s', auto: true, ticks: 45 * 120, events: [], samples });
}
for (const seed of [7, 1984, 20261206]) { // a player who steers and pops at random, 60 s each
  const r = rng(seed), s = newRide(false), events = [], samples = [];
  for (let t = 1; t <= 60 * 120; t++) {
    if (r() < 0.012) { const steer = [-1, 0, 1][Math.floor(r() * 3)]; events.push({ t, steer }); s.steer = steer; }
    if (r() < 0.014) { const style = r() < 0.5 ? 'ollie' : 'kickflip'; events.push({ t, pop: style, did: pop(s, style) }); }
    tickRide(s, 1 / 120);
    if (t % 20 === 0) samples.push({ t, ...snap(s) });
  }
  scenarios.push({ name: 'a player steering and popping at random, seed ' + seed, auto: false, ticks: 60 * 120, events, samples });
}
{ // a player who rides the line by hand: steers to the rail, pops for it and for the gaps
  const s = newRide(false), events = [], samples = []; let steer = 0, done = '';
  for (let t = 1; t <= 60 * 120; t++) {
    const p = s.distance % 72, lap = Math.floor(s.distance / 72);
    const target = p > 25 && p < 47.8 ? 1.42 : 0, want = Math.abs(target - s.x) < 0.04 ? 0 : Math.sign(target - s.x);
    if (want !== steer) { steer = want; events.push({ t, steer }); s.steer = steer; }
    let which = '', style = 'ollie';
    if (p > 18.2 && p < 20.8) { which = 'a'; style = 'kickflip'; } if (p > 33.1 && p < 36.8) which = 'r'; if (p > 53.6 && p < 55.9) which = 'b';
    if (which && done !== lap + which) { const did = pop(s, style); events.push({ t, pop: style, did }); if (did) done = lap + which; }
    tickRide(s, 1 / 120);
    if (t % 20 === 0) samples.push({ t, ...snap(s) });
  }
  scenarios.push({ name: 'a player who rides the line by hand', auto: false, ticks: 60 * 120, events, samples });
}
fs.writeFileSync(process.argv[2] || 'game/rules-trace.json', JSON.stringify({ fields: { numbers: NUM, strings: STR }, scenarios }));
for (const s of scenarios) { const last = s.samples.at(-1); console.log(`${s.name}: ${s.events.length} inputs, ${s.samples.length} samples; ends at ${last.n[1].toFixed(2)} m, score ${last.n[18]}, cleared ${last.n[19]}, grinds ${last.n[20]}`); }
