// The sound code of the Clarity scene, run here to write down what it asks of `audio` over whole rides: the code
// js2gd carried to Godot has to ask the same, at the same tick, with the same numbers.
//   node tools/trace-sound.mjs <sound.js> <factory> <rules.js> <out.json>
// `audio` here is a stand-in that keeps the rules of @clarity-js/audio that the scene meets (8 voices a sound, a
// sound not started twice within 0.03 s, a voice ends when stopped or when its clip runs out, `ended` comes true
// then) and writes down every play, stop and end, and every 10 ticks each voice's volume, rate and pan. Its twin in
// Godot (clarity_audio.gd, recording) keeps the same rules. The clips are made for real (synth.js), for their lengths.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
const [soundFile, factory, rulesFile, out = 'game/sound-trace.json'] = process.argv.slice(2);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-sound-trace-'));
const synth = pathToFileURL(path.join(CLARITY, 'packages/clarity-audio/src/synth.js')).href;
fs.writeFileSync(path.join(tmp, 'audio.mjs'), `export { renderSound, soundLength, tune, sfx, noteToHz } from ${JSON.stringify(synth)};
export const rec = { t: 0, clock: 0, calls: [], live: [], lengths: {} };
const SILENT = { stop() {}, playing: false, volume: 1, rate: 1, pan: 0, ended: Promise.resolve() };
const clamp = (x) => Math.max(-1, Math.min(1, x));
function voice(s, p) {
  let finish;
  const v = { sound: s, playing: true, loop: !!p.loop, started: rec.clock, volume: Number(p.volume ?? 1), rate: Number(p.rate ?? 1), pan: clamp(Number(p.pan ?? 0)), ended: new Promise((r) => { finish = r; }),
    stop(fade = 0.02) { if (!v.playing) return; rec.calls.push([rec.t, 'stop', s.name, fade]); end(); } };
  const end = () => { v.playing = false; s._voices.delete(v); rec.live.splice(rec.live.indexOf(v), 1); finish(); };
  v._runOut = () => { rec.calls.push([rec.t, 'end', s.name]); end(); };
  rec.calls.push([rec.t, 'play', s.name, v.volume, v.loop, v.pan]); rec.live.push(v);
  return v;
}
export const audio = { state: 'running', async unlock() {},
  sound(pcm, o = {}) {
    const s = { name: o.name ?? '', volume: Number(o.volume ?? 1), voices: Math.max(1, o.voices ?? 8), gap: Number(o.gap ?? 0.03), _voices: new Set(), _last: -Infinity };
    rec.lengths[s.name] = pcm.length / (o.sampleRate ?? 44100);
    s.play = (p = {}) => { const t = rec.clock; if (!p.loop && t - s._last < s.gap) return SILENT; s._last = t;
      if (s._voices.size >= s.voices) s._voices.values().next().value.stop(0.01);
      const v = voice(s, p); s._voices.add(v); return v; };
    s.stop = (fade = 0.02) => { for (const v of [...s._voices]) v.stop(fade); };
    return s;
  } };
export function advance(t) { rec.clock = t; for (const v of [...rec.live]) if (!v.loop && v.started + (rec.lengths[v.sound.name] ?? Infinity) <= rec.clock + 1e-9) v._runOut(); }`);
fs.writeFileSync(path.join(tmp, 'sound.mjs'), fs.readFileSync(soundFile, 'utf8').replace(/from\s+['"]@clarity-js\/audio['"]/, `from './audio.mjs'`));
globalThis.document = { hidden: false };
const A = await import(pathToFileURL(path.join(tmp, 'audio.mjs')).href);
const make = (await import(pathToFileURL(path.join(tmp, 'sound.mjs')).href))[factory];
const { newRide, pop, tickRide } = await import(pathToFileURL(path.resolve(rulesFile)).href);
const drain = () => new Promise((r) => setImmediate(r));       // what waits on a promise that came true has run
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the same rides as the rules' trace, and the sound switched on, paused, switched off and on, and silenced
const toggles = [{ t: 1, do: 'on' }, { t: 1800, do: 'pause' }, { t: 2160, do: 'resume' }, { t: 3000, do: 'off' }, { t: 3360, do: 'on' }, { t: 4200, do: 'silence' }];
const plans = [{ name: 'the demonstration rides itself for 45 s', auto: true, ticks: 45 * 120, input: () => null }];
for (const seed of [7, 1984, 20261206]) { const r = rng(seed); plans.push({ name: 'a player steering and popping at random, seed ' + seed, auto: false, ticks: 60 * 120,
  input: (s) => { const out = []; if (r() < 0.012) out.push({ steer: [-1, 0, 1][Math.floor(r() * 3)] }); if (r() < 0.014) out.push({ pop: r() < 0.5 ? 'ollie' : 'kickflip' }); return out; } }); }
{ let steer = 0, done = '';
  plans.push({ name: 'a player who rides the line by hand', auto: false, ticks: 60 * 120, input: (s) => { const out = []; const p = s.distance % 72, lap = Math.floor(s.distance / 72);
    const target = p > 25 && p < 47.8 ? 1.42 : 0, want = Math.abs(target - s.x) < 0.04 ? 0 : Math.sign(target - s.x);
    if (want !== steer) { steer = want; out.push({ steer }); }
    let which = '', style = 'ollie'; if (p > 18.2 && p < 20.8) { which = 'a'; style = 'kickflip'; } if (p > 33.1 && p < 36.8) which = 'r'; if (p > 53.6 && p < 55.9) which = 'b';
    if (which && done !== lap + which) out.push({ pop: style, lap, which }); return out; }, popped: (e, did) => { if (did) done = e.lap + e.which; } }); }
const scenarios = [];
for (const plan of plans) {
  const s = newRide(plan.auto), sound = make(), events = [], samples = [];
  A.rec.calls = []; A.rec.live = []; A.rec.clock = 0; A.rec.t = 0;
  let paused = false;
  for (let t = 1; t <= plan.ticks; t++) {
    A.rec.t = t; A.advance(t / 120); await drain();
    for (const e of plan.input(s) ?? []) { if ('steer' in e) { s.steer = e.steer; events.push({ t, steer: e.steer }); } else { const did = pop(s, e.pop); plan.popped?.(e, did); events.push({ t, pop: e.pop, did }); } }
    tickRide(s, 1 / 120);
    for (const g of toggles) if (g.t === t) { if (g.do === 'on') sound.set(true); else if (g.do === 'off') sound.set(false); else if (g.do === 'pause') paused = true; else if (g.do === 'resume') paused = false; else sound.silence(); }
    await drain();
    sound.update(s, paused); await drain();
    if (t % 10 === 0) samples.push([t, A.rec.live.map((v) => [v.sound.name, v.volume, v.rate, v.pan])]);
  }
  sound.dispose(); await drain();
  scenarios.push({ name: plan.name, auto: plan.auto, ticks: plan.ticks, events, calls: A.rec.calls, samples });
}
fs.writeFileSync(out, JSON.stringify({ toggles, lengths: A.rec.lengths, scenarios }));
for (const sc of scenarios) { const n = (k) => sc.calls.filter((c) => c[1] === k).length; console.log(`${sc.name}: ${n('play')} plays, ${n('stop')} stops, ${n('end')} run out, ${sc.samples.length} samples`); }
fs.rmSync(tmp, { recursive: true });
