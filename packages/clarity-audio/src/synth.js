// @clarity-js/audio — sounds made from numbers: a recipe is data, and the samples are worked out here.
//
//   renderSound({ wave: 'square', freq: [880, 1320], time: 0.12, release: 0.08 })   → Float32Array
//
// No Web Audio is needed for this part, so it runs anywhere (a test can listen to a sound by
// reading its samples), and the same recipe gives the same samples every time.

const TAU = Math.PI * 2;
const STEPS = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

/** A note's name → its pitch in Hz ('A4' is 440; 'C#5', 'Bb3'). A number passes through. */
export function noteToHz(note) {
  if (typeof note === 'number') return note;
  const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(String(note).trim());
  if (!m) throw new Error(`[clarity-audio] not a note: ${note}`);
  const semis = STEPS[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, semis / 12);
}

// chance that repeats: the same seed gives the same noise
function chance(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pair = (v, d) => (Array.isArray(v) ? [noteToHz(v[0]), noteToHz(v[1])] : v == null ? [d, d] : [noteToHz(v), noteToHz(v)]);
// the corner of a square or saw wave, rounded off by a sample or two so it does not ring at pitches that were never played
const blep = (t, dt) => (t < dt ? ((t /= dt), t + t - t * t - 1) : t > 1 - dt ? ((t = (t - 1) / dt), t * t + t + t + 1) : 0);

function one(out, r, rate, start) {
  const time = Math.max(0.004, Number(r.time ?? 0.2)), n = Math.floor(time * rate), wave = r.wave ?? 'sine';
  const [f0, f1] = pair(r.freq, 440), slide = f0 > 0 && f1 > 0 ? f1 / f0 : 1;
  const attack = Math.min(Math.max(0, r.attack ?? 0.004), time), release = Math.min(Math.max(0.001, r.release ?? Math.min(0.08, time * 0.5)), time - attack || time);
  const level = Number(r.volume ?? 0.5), sustain = Number(r.sustain ?? 1), punch = Number(r.punch ?? 0), duty = Math.min(0.95, Math.max(0.05, r.duty ?? 0.5));
  const vib = r.vibrato ? (Array.isArray(r.vibrato) ? r.vibrato : [r.vibrato.depth ?? 0.5, r.vibrato.rate ?? 6]) : null;
  const steps = r.steps || null, stepTime = Number(r.stepTime ?? 0.06), mixNoise = Number(r.noise ?? 0);
  const lp = r.filter != null ? pair(r.filter, 20000) : null, hp = r.highpass != null ? Number(r.highpass) : 0, q = Math.max(0.5, Number(r.q ?? 0.8));
  const rand = chance(r.seed ?? 1);
  let phase = 0, held = rand() * 2 - 1, low = 0, band = 0, hpIn = 0, hpOut = 0;
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / rate, u = i / n;
    let f = f0 * Math.pow(slide, u);
    if (steps) f *= Math.pow(2, steps[Math.min(steps.length - 1, Math.floor(t / stepTime))] / 12);
    if (vib) f *= Math.pow(2, (vib[0] * Math.sin(TAU * vib[1] * t)) / 12);
    const dt = Math.min(0.5, f / rate), before = phase;
    phase += dt; if (phase >= 1) phase -= 1;
    let s;
    if (wave === 'square') { s = phase < duty ? 1 : -1; s += blep(phase, dt) - blep((phase - duty + 1) % 1, dt); }
    else if (wave === 'saw') s = 2 * phase - 1 - blep(phase, dt);
    else if (wave === 'triangle') s = 1 - 4 * Math.abs(phase - 0.5);
    else if (wave === 'noise') { if (r.freq == null) s = rand() * 2 - 1; else { if (phase < before) held = rand() * 2 - 1; s = held; } }      // with a pitch: noise that changes that many times a second (rumble low, hiss high)
    else s = Math.sin(TAU * phase);
    if (mixNoise) s = s * (1 - mixNoise) + (rand() * 2 - 1) * mixNoise;
    if (lp) {                                           // a low-pass that can sweep: two steps of a state filter per sample keep it steady up high
      const fc = Math.min(lp[0] * Math.pow(lp[1] / lp[0], u), rate * 0.45), g = 2 * Math.sin((Math.PI * fc) / (rate * 2));
      for (let k = 0; k < 2; k++) { low += g * band; band += g * (s - low - band / q); }
      s = low;
    }
    if (hp > 0) { const a = 1 / (1 + (TAU * hp) / rate); hpOut = a * (hpOut + s - hpIn); hpIn = s; s = hpOut; }
    const env = (t < attack ? t / attack : 1) * (t > time - release ? Math.max(0, (time - t) / release) : 1);
    out[start + i] += s * env * level * (sustain + punch * (1 - u) * (1 - u));
  }
}
/** How long a recipe sounds, in seconds. */
export const soundLength = (r) => length(r);
const length = (r) => Math.max(Math.max(0.004, Number(r.time ?? 0.2)) + Number(r.at ?? 0), ...(r.layers || []).map((l) => Number(r.at ?? 0) + length(l)));
function all(out, r, rate, at) {
  const start = Math.floor((at + Number(r.at ?? 0)) * rate);
  if (r.wave || r.freq != null || !r.layers) one(out, r, rate, start);
  for (const l of r.layers || []) all(out, l, rate, at + Number(r.at ?? 0));
}

/**
 * A recipe → its samples (one channel, -1 … 1) at `sampleRate`.
 *   wave: 'sine' | 'square' | 'saw' | 'triangle' | 'noise';  freq: Hz, a note ('A4'), or [from, to] (it slides);
 *   time: seconds;  attack, release: seconds to rise and to fall;  volume (0.5);  punch: louder at the start;
 *   duty: how much of a square wave is high (0.5);  vibrato: [semitones, times a second];
 *   steps: [0, 12] with stepTime: jump by these semitones as it goes (a coin, an arpeggio);
 *   filter: a low-pass at Hz, or [from, to] (it sweeps), q: how much it rings;  highpass: Hz;
 *   noise: 0 … 1 of hiss mixed in;  seed: another run of chance;
 *   layers: [recipe, …] sounding together, each `at` seconds in.
 */
export function renderSound(recipe, sampleRate = 44100) {
  const out = new Float32Array(Math.max(1, Math.ceil(length(recipe) * sampleRate)));
  all(out, recipe, sampleRate, 0);
  // too loud is bent, not cut: above four fifths of full the wave is rounded over, and it never reaches full
  for (let i = 0; i < out.length; i++) { const v = out[i], a = Math.abs(v); if (a > 0.8) out[i] = Math.sign(v) * (0.8 + 0.199 * Math.tanh((a - 0.8) / 0.199)); }
  return out;
}

/**
 * A tune as a recipe: notes one after another. 'C5 E5 G5 . C6': a name is a note, '.' a rest,
 * '-' holds the note before it one step longer. step: seconds a note; every other option is the
 * recipe each note is made with (wave, volume, release, …).
 */
export function tune(notes, { step = 0.12, ...voice } = {}) {
  const layers = [], list = String(notes).trim().split(/\s+/);
  for (let i = 0; i < list.length; i++) {
    const n = list[i];
    if (n === '.' || n === '-') continue;
    let held = 1; while (list[i + held] === '-') held++;
    layers.push({ wave: 'square', volume: 0.3, release: Math.min(0.06, step * 0.5), ...voice, freq: noteToHz(n), time: step * held, at: i * step });
  }
  return { layers, time: list.length * step };
}

const vary = (seed) => { const r = chance(seed * 7919 + 13); return (a, b) => a + (b - a) * r(); };
/**
 * Sounds a game needs, as recipes: sfx.coin(), sfx.jump(3) … Another number gives another take
 * of the same kind of sound. They are plain data: spread one and change what you like.
 */
export const sfx = {
  coin: (seed = 1) => { const v = vary(seed), f = v(900, 1300); return { name: 'coin', wave: 'square', freq: f, steps: [0, v(4, 8) | 0], stepTime: 0.06, time: v(0.22, 0.32), release: 0.2, duty: 0.4, volume: 0.3, seed }; },
  jump: (seed = 1) => { const v = vary(seed), f = v(220, 340); return { name: 'jump', wave: 'square', freq: [f, f * v(1.9, 2.6)], time: v(0.16, 0.24), release: 0.1, duty: v(0.25, 0.5), volume: 0.3, seed }; },
  laser: (seed = 1) => { const v = vary(seed), f = v(900, 1700); return { name: 'laser', wave: 'saw', freq: [f, f * v(0.12, 0.3)], time: v(0.12, 0.22), release: 0.08, volume: 0.28, seed }; },
  hit: (seed = 1) => { const v = vary(seed); return { name: 'hit', wave: 'noise', freq: [v(2500, 5000), v(300, 700)], time: v(0.08, 0.14), release: 0.07, punch: 0.6, volume: 0.28, seed, layers: [{ wave: 'sine', freq: [v(170, 230), 60], time: 0.1, volume: 0.35 }] }; },
  explosion: (seed = 1) => { const v = vary(seed); return { name: 'explosion', wave: 'noise', freq: [v(1400, 2600), v(50, 120)], time: v(0.6, 1), release: 0.5, punch: 0.8, filter: [6000, 400], volume: 0.45, seed, layers: [{ wave: 'sine', freq: [v(90, 130), 30], time: 0.5, volume: 0.4 }] }; },
  powerup: (seed = 1) => { const v = vary(seed), f = v(330, 520); return { name: 'powerup', wave: 'square', freq: [f, f * 2], steps: [0, 4, 7, 12], stepTime: v(0.06, 0.09), time: v(0.4, 0.5), release: 0.15, vibrato: [0.3, 9], duty: 0.35, volume: 0.28, seed }; },
  hurt: (seed = 1) => { const v = vary(seed), f = v(380, 520); return { name: 'hurt', wave: 'saw', freq: [f, f * 0.35], time: v(0.18, 0.26), release: 0.1, noise: 0.25, volume: 0.35, seed }; },
  blip: (seed = 1) => { const v = vary(seed); return { name: 'blip', wave: 'square', freq: v(520, 880), time: 0.05, release: 0.03, duty: 0.3, volume: 0.22, seed }; },
  step: (seed = 1) => { const v = vary(seed); return { name: 'step', wave: 'noise', freq: [v(700, 1100), 200], time: 0.06, release: 0.05, filter: 1800, volume: 0.25, seed }; },
};
