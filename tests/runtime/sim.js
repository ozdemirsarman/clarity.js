/**
 * The simulation kit (src/sim.js): seeded chance, rules as a simulation, games played with no
 * page, and `clarity balance` run for real on the rules of a showcase page.
 */

import { assert, assertEqual, SRC } from './harness.js';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const kit = () => import(pathToFileURL(path.join(SRC, 'sim.js')).href);

// a small game with chance in it: rain fills the can, a plant costs one can and takes 20 s to grow
const garden = (K) => ({ seed = 1 } = {}) => K.createSim({
  seed,
  setup: ({ rng }) => ({ water: 3, plants: [], rain: rng.range(4, 9) }),
  step(s, dt, { rng, emit }) {
    s.rain -= dt;
    if (s.rain <= 0) { s.water++; s.rain = rng.range(4, 9); emit({ type: 'rain' }); }
    for (const p of s.plants) p.size = Math.min(1, p.size + dt * 0.05);
  },
  actions: { plant(s, { emit }, x) { if (s.water > 0) { s.water--; s.plants.push({ x, size: 0 }); emit({ type: 'planted', x }); return true; } return false; } },
  report: (s) => ({ water: s.water, plants: s.plants.length, grown: s.plants.filter((p) => p.size >= 1).length }),
});
const gardener = (report) => (report.water > 0 ? { act: 'plant', x: report.plants } : null);

t('SIM1: createRng: the same seed gives the same numbers, everywhere and every time', async () => {
  const K = await kit();
  const a = K.createRng(42), b = K.createRng(42);
  const first = [a(), a(), a()];
  assertEqual(first.map((v) => v.toFixed(6)).join(), '0.113563,0.192397,0.551457', 'these three numbers are the same on every machine');
  assertEqual([b(), b(), b()].join(), first.join(), 'a second generator with the seed repeats them');
  assert(new Set([1, 2, 3, 4, 5].map((s) => K.createRng(s)().toFixed(2))).size === 5, 'neighbouring seeds start apart');
  assertEqual(K.createRng('reef')(), K.createRng('reef')(), 'a seed may be text');
  const r = K.createRng(7); let sum = 0, lo = 1, hi = 0; const faces = new Set(), picks = new Set();
  for (let i = 0; i < 20000; i++) { const v = r(); sum += v; lo = Math.min(lo, v); hi = Math.max(hi, v); faces.add(r.int(1, 6)); picks.add(r.pick(['a', 'b', 'c'])); }
  assert(lo >= 0 && hi < 1 && Math.abs(sum / 20000 - 0.5) < 0.01, 'evenly spread over 0 … 1: ' + (sum / 20000));
  assertEqual([...faces].sort().join(''), '123456', 'int(1, 6) is a die'); assertEqual([...picks].sort().join(''), 'abc');
  for (let i = 0; i < 200; i++) { const v = r.range(2, 5), n = r.int(3); assert(v >= 2 && v < 5 && n >= 0 && n <= 2, 'range and int stay inside'); }
  assertEqual(r.shuffle([1, 2, 3, 4, 5]).slice().sort().join(''), '12345', 'a shuffle keeps what it was given');
  // a fork is a stream of its own; and the state can be saved and gone back to
  const main = K.createRng(9), same = K.createRng(9), weather = main.fork('weather');
  weather(); weather(); weather();
  assertEqual(main(), same(), 'drawing from a fork does not move the generator it came from');
  const saved = main.state, next = [main(), main()];
  main.state = saved;
  assertEqual([main(), main()].join(), next.join(), 'set the state back and the same numbers come again');
});

t('SIM2: createSim: rules, actions, events and a way back to an earlier moment', async () => {
  const K = await kit(), make = garden(K);
  const g = make({ seed: 7 });
  assertEqual(JSON.stringify(g.report()), '{"water":3,"plants":0,"grown":0}');
  assertEqual(g.actions.join(), 'plant');
  const heard = []; const stop = g.on((e) => heard.push(e.type));
  assertEqual(g.plant(2), true, 'an action is a method'); assertEqual(g.act('plant', 5), true, 'and act(name) is the same door');
  for (let i = 0; i < 600; i++) g.step(1 / 60);
  assert(Math.abs(g.t - 10) < 1e-6 && g.steps === 600, 'time is what was stepped: ' + g.t);
  const r = g.report();
  assert(r.plants === 2 && r.water >= 2 && heard.includes('rain') && heard.filter((e) => e === 'planted').length === 2, 'the world moved and said so: ' + JSON.stringify([r, heard]));
  assertEqual(g.events.length, heard.length, 'events wait to be read as well');
  assertEqual(JSON.stringify(g.log), '[{"t":0,"act":"plant","args":[2]},{"t":0,"act":"plant","args":[5]}]', 'every action is logged with its time');
  let err = ''; try { g.act('dig'); } catch (e) { err = e.message; }
  assert(/unknown action 'dig'/.test(err), 'an action that does not exist: ' + err);
  r.water = 99; assertEqual(g.report().water !== 99, true, 'a report is a copy');
  // the same seed and the same actions: the same game
  const again = make({ seed: 7 }); again.plant(2); again.plant(5); for (let i = 0; i < 600; i++) again.step(1 / 60);
  assertEqual(JSON.stringify(again.report()), JSON.stringify(g.report()), 'played again from the seed, it ends the same');
  assert(JSON.stringify(make({ seed: 8 }).state) !== JSON.stringify(make({ seed: 7 }).state), 'another seed is another game');
  // back to an earlier moment, then forward again: the same future
  const snap = g.snapshot();
  for (let i = 0; i < 900; i++) g.step(1 / 60); const future = JSON.stringify(g.report()) + g.rng.state;
  g.restore(snap); assertEqual(Math.round(g.t), 10);
  for (let i = 0; i < 900; i++) g.step(1 / 60);
  assertEqual(JSON.stringify(g.report()) + g.rng.state, future, 'restore() brings back the state, the time and the chance');
  stop(); const before = heard.length; g.plant(1); assertEqual(heard.length, before, 'on() returns the way to stop listening');
  err = ''; try { K.createSim({ actions: { step() {} } }); } catch (e) { err = e.message; }
  assert(/cannot be called 'step'/.test(err), 'an action may not hide the simulation\'s own methods: ' + err);
});

t('SIM3: runSim and balance: games played with no page, one a seed, and how they went', async () => {
  const K = await kit(), make = garden(K);
  const one = K.runSim(make, { seed: 3, seconds: 120, policy: gardener, until: (r) => r.grown >= 5 });
  assert(one.done && one.report.grown >= 5 && one.t > 20 && one.t < 60 && one.acts >= 5, 'a policy plays it to the end: ' + JSON.stringify(one));
  const idle = K.runSim(make, { seed: 3, seconds: 30, until: (r) => r.grown >= 5 });
  assert(!idle.done && idle.acts === 0 && Math.abs(idle.t - 30) < 0.01, 'with nobody playing it runs its time and does not finish: ' + JSON.stringify(idle));
  const b = K.balance(make, { seeds: 12, seconds: 120, policy: gardener, until: K.untilFromText('grown >= 5') });
  assert(b.summary.games === 12 && b.summary.done === 12 && b.summary.rate === 1, 'every seed can be won: ' + JSON.stringify(b.summary));
  assert(b.summary.time.min <= b.summary.time.median && b.summary.time.median <= b.summary.time.max && b.summary.time.max - b.summary.time.min < 15, 'and in about the same time: ' + JSON.stringify(b.summary.time));
  assert(b.summary.measures.grown.min === 5 && b.summary.measures.plants.max >= 5, 'the numbers of the final reports are gathered: ' + JSON.stringify(b.summary.measures));
  assertEqual(JSON.stringify(K.balance(make, { seeds: 12, seconds: 120, policy: gardener, until: K.untilFromText('grown >= 5') }).summary), JSON.stringify(b.summary), 'run again, the same answer');
  const hard = K.balance(make, { seeds: [1, 2, 3], seconds: 10, policy: gardener, until: (r) => r.grown >= 5 });
  assert(hard.summary.done === 0 && hard.summary.rate === 0 && hard.summary.time === null, 'a game that cannot be finished in the time says so: ' + JSON.stringify(hard.summary));
  // a simulation written by hand (no createSim) is one too, and a policy may answer in several shapes
  const byHand = ({ seed }) => { let n = 0, t = 0; return { step(dt) { t += dt; }, report: () => ({ n, t }), add(a, b = 0) { n += a + b; }, bump() { n += 1; } }; };
  assertEqual(K.runSim(byHand, { seconds: 1, every: 0.5, policy: () => ({ act: 'add', a: 1, b: 2 }) }).report.n, 6, '{ act, …the rest in order } → add(1, 2), twice in a second');
  assertEqual(K.runSim(byHand, { seconds: 1, every: 0.5, policy: () => [{ act: 'add', args: [5] }, 'bump'] }).report.n, 12, 'a list, args: […], or just a name');
  let err = ''; try { K.runSim(byHand, { seconds: 1, policy: () => ({ act: 'fly' }) }); } catch (e) { err = e.message; }
  assert(/'fly'/.test(err), 'a policy that asks for what is not there: ' + err);
  err = ''; try { K.untilFromText('grown is 5'); } catch (e) { err = e.message; }
  assert(/cannot read the condition/.test(err), err);
  assertEqual(K.untilFromText('lagoon.fish > 100')({ lagoon: { fish: 120 } }), true, 'conditions reach into the report');
});

t('SIM4: clarity balance plays the Lagoon\'s rules on six seeds from the command line, and every seed brings all seven', async () => {
  const cli = path.join(SRC, 'cli.js'), rules = path.join(SRC, '../website/demos-src/src/lagoon/sim.js');
  const out = execFileSync(process.execPath, [cli, 'balance', rules, '--seeds', '6', '--seconds', '150', '--until', 'came >= 7', '--measure', 'fish,orcas', '--json'], { encoding: 'utf8' });
  const r = JSON.parse(out);
  assert(r.policy === true && r.summary.games === 6 && r.summary.done === 6, 'six games, six reached the end, played by the module\'s own advise(): ' + JSON.stringify(r.summary));
  assert(r.summary.time.min > 60 && r.summary.time.max < 120 && r.summary.measures.orcas.min === 3, 'in a minute and a half, with the pod in the lagoon: ' + JSON.stringify(r.summary));
  assert(r.runs.length === 6 && r.runs.every((x) => x.done && x.fish > 50), 'each run is listed with its numbers');
  // the table for people, and the exit code for CI
  const table = execFileSync(process.execPath, [cli, 'balance', rules, '--seeds', '2', '--seconds', '150', '--until', 'came >= 7'], { encoding: 'utf8' });
  assert(/2 of 2 games reached the end/.test(table), table.slice(-300));
  let code = 0;
  try { execFileSync(process.execPath, [cli, 'balance', rules, '--seeds', '2', '--seconds', '20', '--until', 'came >= 7', '--min-rate', '1'], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { code = e.status; }
  assertEqual(code, 1, '--min-rate fails the command when too few games reach the end');
});
