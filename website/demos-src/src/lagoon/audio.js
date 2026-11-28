// lagoon/audio.js — the sound of the place, made with the skill pack's sfx recipe (Web Audio, no
// files): the surf on the outside of the reef, water lapping, a plip for every pinch, spray, a
// whale's breath, and a few soft notes that come more often as the lagoon wakes.

import { createSfx } from '../../../../skills/clarity-gl-game/recipes/sfx.js';

const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];      // a scale with no wrong notes
const CUES = { fish: [659, 784], manta: [523, 392], turtle: [440, 523], shark: [196, 185], orcas: [147, 220] };

export function createAudio() {
  const sfx = createSfx({ volume: 0.8, reverb: 0.4 });
  const surf = sfx.bed({ color: 'brown', filter: 'lowpass', freq: 520, gain: 0, wet: 0.3 });
  const lap = sfx.bed({ color: 'white', filter: 'bandpass', freq: 2100, q: 0.6, gain: 0, wet: 0.15 });
  let t = 0, note = 2, step = 3, deep = 0;
  return {
    start: () => sfx.start(), setMuted: (m) => sfx.setMuted(m), resume: () => sfx.resume(), suspend: () => sfx.suspend(),
    /** Every frame: the surf breathes, and the lagoon hums a little more as it wakes. */
    update(sim, dt) {
      if (!sfx.ready) return;
      t += dt;
      const swell = 0.5 + 0.5 * Math.sin(t * 0.55) * Math.sin(t * 0.13 + 1);
      // under water the surf is a low rumble and the lapping is gone
      surf.set({ gain: (0.05 + 0.07 * swell) * (1 + 0.5 * deep), freq: (380 + 420 * swell) * (1 - 0.7 * deep) }, 0.3);
      lap.set({ gain: (0.006 + 0.008 * swell + 0.004 * Math.min(4, sim.sharks.length + (sim.pod ? 3 : 0))) * (1 - deep) }, 0.3);
      note -= dt;
      if (note <= 0) {
        note = 3.2 - 2.3 * sim.vitality + Math.random() * 1.5;
        if (sim.vitality > 0.08) { step = Math.max(0, Math.min(SCALE.length - 1, step + Math.round(Math.random() * 4 - 2))); sfx.tone(SCALE[step] / 2, { dur: 2.2, gain: 0.03 + 0.03 * sim.vitality, type: 'triangle', wet: 0.9, attack: 0.02, lp: 2600, pan: Math.random() - 0.5 }); }
      }
    },
    feed(x) { sfx.tone(880 + Math.random() * 240, { dur: 0.18, gain: 0.07, glideTo: 1500, wet: 0.5, pan: x / 8 }); sfx.burst(0.14, { from: 2600, to: 700, gain: 0.05, color: 'white', filter: 'bandpass', q: 1.4, pan: x / 8 }); },
    splash(x, size) {
      sfx.burst(0.35 + 0.35 * size, { from: 4200, to: 500, gain: 0.14 + 0.13 * size, color: 'white', filter: 'bandpass', q: 0.8, wet: 0.6, pan: x / 8 });
      if (size > 2) { sfx.burst(1.6, { from: 500, to: 40, gain: 0.8, wet: 0.8 }); sfx.burst(2.4, { from: 3000, to: 300, gain: 0.25, color: 'white', filter: 'lowpass', wet: 0.8, delay: 0.15 }); }
    },
    /** Through the surface, down or up. */
    plunge(under) { deep = under ? 1 : 0; sfx.burst(0.9, { from: under ? 2400 : 500, to: under ? 160 : 2600, gain: 0.3, color: 'white', filter: 'lowpass', wet: 0.6 }); if (under) sfx.tone(140, { dur: 1.2, gain: 0.06, glideTo: 70, wet: 0.8, attack: 0.05 }); },
    blow(x) { sfx.burst(0.8, { from: 1500, to: 500, gain: 0.2, color: 'white', filter: 'bandpass', q: 1.1, wet: 0.7, pan: x / 8 }); },
    /** Somebody new swims in. Orcas are heard before they are seen. */
    arrive(kind) {
      const c = CUES[kind];
      if (!c) return;
      if (kind === 'orcas') { sfx.tone(c[0], { dur: 2.6, gain: 0.1, glideTo: c[1] * 2, type: 'sine', wet: 0.95, attack: 0.5 }); sfx.tone(c[1] * 3, { dur: 1.8, gain: 0.05, glideTo: c[0] * 4, wet: 0.95, attack: 0.3, delay: 1.1 }); return; }
      sfx.tone(c[0], { dur: 0.9, gain: 0.07, type: 'triangle', wet: 0.8 }); sfx.tone(c[1], { dur: 1.3, gain: 0.07, type: 'triangle', wet: 0.8, delay: 0.16 });
    },
    leap() { sfx.tone(196, { dur: 1.5, gain: 0.07, glideTo: 784, type: 'triangle', wet: 0.9, attack: 0.3 }); },
    /** Someone new has been met: a rising chime, one note higher each time, a chord for the last. */
    met(count) {
      const f = SCALE[Math.min(SCALE.length - 1, count)];
      sfx.tone(f, { dur: 1.0, gain: 0.09, wet: 0.9, type: 'triangle' }); sfx.tone(f * 1.5, { dur: 1.2, gain: 0.06, delay: 0.1, wet: 0.9 });
      if (count >= 7) [523, 659, 784, 1047, 1319].forEach((n, i) => sfx.tone(n, { dur: 3.2, gain: 0.06, delay: 0.3 + i * 0.13, wet: 0.95, attack: 0.2 }));
    },
  };
}
