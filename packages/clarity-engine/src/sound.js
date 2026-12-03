// @clarity-js/engine — sound made for the game, not loaded: music composed from the game's seed and mood, and
// effects synthesized for what happens in it. No files, nobody's samples; Web Audio in the page.
//
//   game.json: "sound": { "music": "calm" | "tense" | "playful" | "none", "sfx": true, "volume": 0.6 }
//
//   compose({ seed, mood, bars })   → the notes, as data (the same seed, the same tune; tested in Node)
//   createSound(game, { context })  → { start(), stop(), play(effect), hear(event), mute(on), muted, context }
//   renderMusic(song, seconds, ctx) → the music drawn into an OfflineAudioContext (for a test, or a file)

import { createRng } from '@ozsarman/clarityjs/sim';

export const MOODS = {
  calm: { scale: [0, 2, 4, 7, 9], root: 57, bpm: 76, lead: 'sine', bass: 'triangle', swing: 0, density: 0.45, drums: false },
  playful: { scale: [0, 2, 4, 5, 7, 9, 11], root: 60, bpm: 118, lead: 'square', bass: 'triangle', swing: 0.12, density: 0.7, drums: true },
  tense: { scale: [0, 2, 3, 5, 7, 8, 10], root: 50, bpm: 132, lead: 'sawtooth', bass: 'square', swing: 0, density: 0.75, drums: true },
};

/** Which mood a game asks for: its sound, else its pace. */
export function moodOf(game) {
  const m = game?.sound?.music;
  if (m === 'none') return null;
  if (MOODS[m]) return m;
  return game?.feel?.pace === 'calm' ? 'calm' : game?.feel?.pace === 'fast' ? 'tense' : 'playful';
}

const PROGRESSIONS = [[0, 5, 3, 4], [0, 3, 4, 4], [0, 4, 5, 3], [0, 5, 1, 4]];

/**
 * A loop of `bars` bars in a mood, by the seed: chords, a bass on their roots, a melody that walks the scale
 * and leans on the chord's notes, and drums for the livelier moods. Times in beats. → { bpm, beats, notes }
 */
export function compose({ seed = 1, mood = 'playful', bars = 8 } = {}) {
  const m = MOODS[mood] ?? MOODS.playful, rng = createRng('music/' + seed + '/' + mood);
  const prog = rng.pick(PROGRESSIONS), notes = [];
  const degree = (d) => { const n = m.scale.length, o = Math.floor(d / n); return m.scale[((d % n) + n) % n] + o * 12; };
  let walk = rng.int(0, m.scale.length - 1) + m.scale.length;
  for (let bar = 0; bar < bars; bar++) {
    const chord = prog[bar % prog.length], t0 = bar * 4;
    // a pad: the chord's three notes, the whole bar
    for (const k of [0, 2, 4]) notes.push({ t: t0, dur: 4, note: m.root + degree(chord + k), vel: 0.18, voice: 'pad' });
    // the bass: the root on the beats (the fifth on the third in livelier moods)
    for (let b = 0; b < 4; b += mood === 'calm' ? 2 : 1) notes.push({ t: t0 + b, dur: mood === 'calm' ? 1.8 : 0.45, note: m.root - 12 + degree(chord + (b === 2 && mood !== 'calm' ? 4 : 0)), vel: 0.5, voice: 'bass' });
    // the melody: eighths, a step or two at a time, landing on a chord note on the strong beats
    for (let e = 0; e < 8; e++) {
      if (rng() > m.density && e % 2) continue;
      const strong = e % 4 === 0;
      if (strong) { const target = chord + rng.pick([0, 2, 4]) + m.scale.length; walk += Math.sign(target - walk) * Math.min(2, Math.abs(target - walk)); }
      else walk += rng.pick([-2, -1, -1, 1, 1, 2]);
      walk = Math.max(m.scale.length - 2, Math.min(m.scale.length * 2 + 3, walk));
      const t = t0 + e * 0.5 + (e % 2 ? m.swing : 0);
      notes.push({ t, dur: strong ? 0.9 : 0.4, note: m.root + degree(walk), vel: strong ? 0.42 : 0.3, voice: 'lead' });
    }
    if (m.drums) for (let s = 0; s < 8; s++) {
      if (s % 4 === 0) notes.push({ t: t0 + s * 0.5, dur: 0.2, note: 0, vel: 0.7, voice: 'kick' });
      if (s % 4 === 2) notes.push({ t: t0 + s * 0.5, dur: 0.15, note: 0, vel: 0.35, voice: 'snare' });
      notes.push({ t: t0 + s * 0.5 + (s % 2 ? m.swing : 0), dur: 0.05, note: 0, vel: s % 2 ? 0.12 : 0.2, voice: 'hat' });
    }
  }
  notes.sort((a, b) => a.t - b.t);
  return { mood, bpm: m.bpm, beats: bars * 4, notes, lead: m.lead, bass: m.bass };
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** One note into a context at a time (seconds), through `out`. */
function voiceNote(ctx, out, n, at, beat, song, noise) {
  const dur = n.dur * beat;
  if (n.voice === 'kick') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.18); g.gain.setValueAtTime(n.vel, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.22); o.connect(g).connect(out); o.start(at); o.stop(at + 0.25); return; }
  if (n.voice === 'snare' || n.voice === 'hat') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = n.voice === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = n.voice === 'hat' ? 7000 : 1800;
    g.gain.setValueAtTime(n.vel, at); g.gain.exponentialRampToValueAtTime(0.001, at + (n.voice === 'hat' ? 0.05 : 0.15));
    s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + 0.2); return;
  }
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = n.voice === 'lead' ? song.lead : n.voice === 'bass' ? song.bass : 'triangle';
  o.frequency.setValueAtTime(hz(n.note), at);
  f.type = 'lowpass'; f.frequency.value = n.voice === 'pad' ? 1200 : n.voice === 'bass' ? 900 : 2600;
  const a = n.voice === 'pad' ? Math.min(0.6, dur * 0.3) : 0.01, rel = n.voice === 'pad' ? 0.5 : 0.08;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(n.vel * (o.type === 'square' || o.type === 'sawtooth' ? 0.35 : 1), at + a);
  g.gain.setTargetAtTime(0, at + Math.max(a, dur - rel), rel / 3);
  o.connect(f).connect(g).connect(out); o.start(at); o.stop(at + dur + rel * 2);
}

function noiseBuffer(ctx) { const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0), rng = createRng('noise'); for (let i = 0; i < d.length; i++) d[i] = rng() * 2 - 1; return b; }

/** Effects, each a few oscillators or a burst of noise: what the game's events sound like. */
export const EFFECTS = {
  jump: [{ type: 'square', from: 300, to: 660, len: 0.14, vel: 0.18 }],
  coin: [{ type: 'square', from: 988, to: 988, len: 0.07, vel: 0.15 }, { type: 'square', from: 1319, to: 1319, len: 0.18, vel: 0.15, at: 0.07 }],
  hit: [{ noise: true, len: 0.18, vel: 0.4, filter: 900 }, { type: 'sawtooth', from: 220, to: 70, len: 0.2, vel: 0.2 }],
  clear: [{ type: 'triangle', from: 660, to: 660, len: 0.08, vel: 0.2 }, { type: 'triangle', from: 880, to: 880, len: 0.08, vel: 0.2, at: 0.07 }, { type: 'triangle', from: 1175, to: 1175, len: 0.16, vel: 0.2, at: 0.14 }],
  click: [{ type: 'triangle', from: 520, to: 420, len: 0.05, vel: 0.15 }],
  swing: [{ noise: true, len: 0.12, vel: 0.25, filter: 3000, sweep: 800 }],
  shoot: [{ type: 'square', from: 880, to: 440, len: 0.06, vel: 0.08 }],
  throw: [{ noise: true, len: 0.25, vel: 0.3, filter: 1200, sweep: 300 }],
  drop: [{ type: 'sine', from: 180, to: 90, len: 0.15, vel: 0.35 }],
  card: [{ noise: true, len: 0.06, vel: 0.25, filter: 5000 }],
  talk: [{ type: 'sine', from: 600, to: 700, len: 0.06, vel: 0.12 }, { type: 'sine', from: 500, to: 560, len: 0.06, vel: 0.12, at: 0.08 }],
  win: [523, 659, 784, 1047].map((f, i) => ({ type: 'square', from: f, to: f, len: i === 3 ? 0.45 : 0.12, vel: 0.15, at: i * 0.12 })),
  lose: [392, 330, 262].map((f, i) => ({ type: 'triangle', from: f, to: f * 0.97, len: i === 2 ? 0.5 : 0.18, vel: 0.2, at: i * 0.18 })),
};

/** The game's events, by type, as effects (an event of a type not here is quiet). */
export const EVENT_SOUNDS = {
  jump: 'jump', coin: 'coin', gem: 'coin', key: 'coin', found: 'coin', heal: 'coin', power: 'clear', checkpoint: 'clear',
  death: 'hit', hurt: 'hit', stomp: 'hit', strike: 'hit', crash: 'hit', defeat: 'clear', clear: 'clear', unlock: 'clear', lap: 'clear', delivered: 'clear',
  swap: 'click', press: 'click', push: 'click', move: 'click', swing: 'swing', throw: 'throw', drop: 'drop', settled: null,
  play: 'card', draw: 'card', rival: 'card', talk: 'talk', won: 'win', lost: 'lose', boss: 'hit',
};

function effectInto(ctx, out, name, at, noise) {
  for (const p of EFFECTS[name] ?? []) {
    const t = at + (p.at ?? 0), g = ctx.createGain();
    g.gain.setValueAtTime(p.vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + p.len);
    if (p.noise) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(p.filter, t); if (p.sweep) f.frequency.exponentialRampToValueAtTime(p.sweep, t + p.len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + p.len + 0.02); continue; }
    const o = ctx.createOscillator(); o.type = p.type; o.frequency.setValueAtTime(p.from, t); if (p.to !== p.from) o.frequency.exponentialRampToValueAtTime(p.to, t + p.len);
    o.connect(g).connect(out); o.start(t); o.stop(t + p.len + 0.02);
  }
}

/**
 * Music and effects for a game in the page. The context starts on the first press or tap (browsers ask for one).
 * @param {object} game
 * @param {{ context?: AudioContext, seed?: any }} [options]
 */
export function createSound(game, { context = null, seed } = {}) {
  const mood = moodOf(game), wantSfx = game?.sound?.sfx !== false, volume = Math.max(0, Math.min(1, game?.sound?.volume ?? 0.6));
  const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  let ctx = context, master = null, musicBus = null, noise = null, timer = 0, next = 0, step = 0, song = null, muted = false;
  const heard = [];
  const ensure = () => {
    if (ctx && master) return ctx;
    if (!ctx) { if (!AC) return null; ctx = new AC(); }
    master = ctx.createGain(); master.gain.value = muted ? 0 : volume; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master);
    noise = noiseBuffer(ctx);
    return ctx;
  };
  const api = {
    get context() { return ctx; },
    get muted() { return muted; },
    mood, heard,
    /** Start the music (after a press: browsers keep sound off until then). */
    start() {
      if (!mood || timer || !ensure()) return;
      ctx.resume?.();
      song = compose({ seed: seed ?? game?.title ?? 1, mood, bars: 8 });
      const beat = 60 / song.bpm;
      next = ctx.currentTime + 0.1; step = 0;
      const ahead = () => {
        // notes in the next 0.3 s, scheduled on the context's own clock
        while (next < ctx.currentTime + 0.3) {
          const loop = Math.floor(step / song.beats), within = step % song.beats;
          for (const n of song.notes) if (n.t >= within && n.t < within + 1) voiceNote(ctx, musicBus, n, next + (n.t - within) * beat, beat, song, noise);
          void loop;
          step++; next += beat;
        }
      };
      ahead(); timer = setInterval(ahead, 100);
    },
    stop() { clearInterval(timer); timer = 0; },
    /** An effect by name (EFFECTS). */
    play(name) { heard.push(name); if (!wantSfx || muted || !ensure() || ctx.state === 'suspended') return; effectInto(ctx, master, name, ctx.currentTime + 0.005, noise); },
    /** A game event → its effect. */
    hear(event) { const name = EVENT_SOUNDS[event?.type]; if (name) api.play(name); },
    mute(on = !muted) { muted = !!on; if (master) master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02); return muted; },
    close() { api.stop(); if (ctx && !context) ctx.close?.(); },
  };
  return api;
}

/** The music drawn into an OfflineAudioContext for `seconds`: for a test (is it heard?) or to save it. → AudioBuffer */
export async function renderMusic(song, seconds = 4, OfflineContext = globalThis.OfflineAudioContext) {
  const ctx = new OfflineContext(1, Math.round(44100 * seconds), 44100), out = ctx.createGain(), noise = noiseBuffer(ctx), beat = 60 / song.bpm;
  out.gain.value = 0.6; out.connect(ctx.destination);
  for (let loop = 0; loop * song.beats * beat < seconds; loop++) for (const n of song.notes) { const at = (loop * song.beats + n.t) * beat; if (at < seconds) voiceNote(ctx, out, n, at, beat, song, noise); }
  return ctx.startRendering();
}
