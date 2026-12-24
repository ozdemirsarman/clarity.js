// @clarity-js/audio, standing in for a scene that is played without a browser (trace-play.mjs). It keeps the rules of
// audio.js that a scene's own sound code meets (a sound plays as voices, at most 8 at once, the oldest stopped for a
// new one; a sound that is not looping is not started again within 0.03 s; a voice ends when it is stopped or when
// its clip runs out, and `ended` comes true then) on a clock the trace moves, and writes down every play, stop and
// end with the tick it came at. Its twin in Godot (clarity_audio.gd, recording) keeps the same rules. The clips are
// made for real (synth.js): their lengths decide when a voice runs out, and the export writes them out as files.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const synth = await import(pathToFileURL(path.join(process.env.CLARITY_REPO || '/home/claude/clarity-dev', 'packages/clarity-audio/src/synth.js')).href);
export const { renderSound, soundLength, tune, sfx, noteToHz } = synth;
/** t: the tick now; clock: seconds; calls: [tick, 'play'|'stop'|'end', name, …]; live: the voices playing; made: every clip the scene asked for. */
export const rec = { t: 0, clock: 0, calls: [], live: [], lengths: {}, made: new Map() };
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
    const clip = { name: s.name, sampleRate: o.sampleRate ?? 44100, pcm, loop: false, starts: 0 };
    rec.made.set(s.name, clip);
    rec.lengths[s.name] = pcm.length / clip.sampleRate;
    s.play = (p = {}) => { const t = rec.clock; if (!p.loop && t - s._last < s.gap) return SILENT; s._last = t;
      if (p.loop) clip.loop = true; clip.starts++;
      if (s._voices.size >= s.voices) s._voices.values().next().value.stop(0.01);
      const v = voice(s, p); s._voices.add(v); return v; };
    s.stop = (fade = 0.02) => { for (const v of [...s._voices]) v.stop(fade); };
    Object.defineProperty(s, 'playing', { get: () => s._voices.size > 0 });
    return s;
  } };
/** The clock moves to `t` seconds: a voice whose clip has run out ends. */
export function advance(t) { rec.clock = t; for (const v of [...rec.live]) if (!v.loop && v.started + (rec.lengths[v.sound.name] ?? Infinity) <= rec.clock + 1e-9) v._runOut(); }
