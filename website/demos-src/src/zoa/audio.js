// zoa/audio.js — the sound of a tank in a quiet room, made with the skill pack's sfx recipe (Web
// Audio, no files): the pump, the trickle of the return, a soft knock for a touch, a patter for a
// pinch of food, a tick for every morsel caught, and a few notes when a mat is full.

import { createSfx } from '../../../../skills/clarity-gl-game/recipes/sfx.js';

const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];      // a scale with no wrong notes

export function createAudio() {
  const sfx = createSfx({ volume: 0.8, reverb: 0.35 });
  const pump = sfx.bed({ color: 'brown', filter: 'lowpass', freq: 150, gain: 0, wet: 0.1 });
  const trickle = sfx.bed({ color: 'white', filter: 'bandpass', freq: 3200, q: 1.2, gain: 0, wet: 0.2 });
  let t = 0, tick = 0;
  return {
    /** From a tap or a click. A page that is not allowed sound goes on without it. */
    start: () => { try { return sfx.start(); } catch { return false; } }, setMuted: (m) => sfx.setMuted(m),
    /** Every frame: the pump breathes with its pulse; under the moon the room is quieter. */
    update(sim, dt) {
      if (!sfx.ready) return;
      t += dt; tick = Math.max(0, tick - dt);
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.8), hush = sim.light === 'moon' ? 0.6 : 1;
      pump.set({ gain: (0.05 + 0.03 * pulse) * hush, freq: 130 + 50 * pulse }, 0.3);
      trickle.set({ gain: (0.005 + 0.004 * pulse) * hush }, 0.3);
    },
    feed(x) { for (let i = 0; i < 7; i++) sfx.burst(0.05, { from: 5200, to: 2400, gain: 0.05, color: 'white', filter: 'bandpass', q: 2, wet: 0.3, pan: x / 2, delay: i * 0.035 + Math.random() * 0.02 }); },
    empty() { sfx.tone(180, { dur: 0.12, gain: 0.05, type: 'triangle', wet: 0.2 }); },
    touch(x, polyps) { sfx.burst(0.12, { from: 420, to: 90, gain: 0.3, wet: 0.4, pan: x / 2 }); sfx.tone(520, { dur: 0.5 + polyps * 0.012, gain: 0.04, glideTo: 180, type: 'sine', wet: 0.7, pan: x / 2, delay: 0.03 }); },
    /** A morsel caught: a small tick, never more than a dozen a second. */
    caught(x) { if (tick > 0) return; tick = 0.08; sfx.tone(1400 + Math.random() * 900, { dur: 0.07, gain: 0.025, glideTo: 700, wet: 0.5, pan: x / 2 }); },
    light(name) {
      sfx.burst(0.04, { from: 3000, to: 900, gain: 0.12, color: 'white', filter: 'bandpass', q: 3, wet: 0.2 });
      if (name === 'actinic') { sfx.tone(196, { dur: 2.6, gain: 0.05, type: 'sine', wet: 0.95, attack: 0.4 }); sfx.tone(587.33, { dur: 2.2, gain: 0.03, type: 'sine', wet: 0.95, attack: 0.6, delay: 0.2 }); sfx.tone(880, { dur: 1.8, gain: 0.02, type: 'sine', wet: 0.95, attack: 0.7, delay: 0.4 }); }
      else if (name === 'moon') sfx.tone(146.83, { dur: 2.4, gain: 0.04, type: 'sine', wet: 0.95, attack: 0.5 });
      else sfx.tone(392, { dur: 1.2, gain: 0.03, type: 'triangle', wet: 0.8, attack: 0.1 });
    },
    /** A mat is full: a rising pair of notes, higher each time; a chord for the last. */
    bloom(count) {
      const n = SCALE[Math.min(SCALE.length - 1, count - 1)];
      sfx.tone(n, { dur: 0.9, gain: 0.07, type: 'triangle', wet: 0.8 }); sfx.tone(n * 1.5, { dur: 1.4, gain: 0.06, type: 'triangle', wet: 0.85, delay: 0.14 });
    },
    garden() { [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => sfx.tone(f, { dur: 3.2, gain: 0.05, type: 'triangle', wet: 0.95, attack: 0.05, delay: 0.5 + i * 0.16 })); },
  };
}
