// teastorm/audio.js — the sound of the glass, made with the skill pack's sfx recipe (Web Audio, no
// files): rain on the table, thunder, wind, fire, the simmer of hot tea, a spoon against glass.

import { createSfx } from '../../../../skills/clarity-gl-game/recipes/sfx.js';

export function createAudio() {
  const sfx = createSfx({ volume: 0.8, reverb: 0.32 });
  const rain = sfx.bed({ color: 'white', filter: 'bandpass', freq: 2800, q: 0.5, gain: 0 });
  const wind = sfx.bed({ color: 'brown', filter: 'bandpass', freq: 420, q: 1.2, gain: 0, wet: 0.4 });
  const fire = sfx.bed({ color: 'brown', filter: 'lowpass', freq: 700, gain: 0 });
  const simmer = sfx.bed({ color: 'white', filter: 'bandpass', freq: 5200, q: 2, gain: 0, wet: 0.05 });
  let clinkAt = 0, crackle = 0;
  const NOTES = [392, 440, 523, 587, 659, 784, 880, 1047];
  return {
    start: () => sfx.start(), setMuted: (m) => sfx.setMuted(m), resume: () => sfx.resume(), suspend: () => sfx.suspend(),
    /** Every frame: the beds follow the weather. */
    update(sim, dt) {
      if (!sfx.ready) return;
      const m = sim.mix, fast = Math.abs(sim.spin), gust = Math.abs(sim.gust), wet = 1 - sim.ice;
      rain.set({ gain: m.storm * m.storm * 0.11 });
      wind.set({ gain: 0.015 + m.storm * 0.05 + m.frost * (0.03 + gust * 0.012) + sim.spout * 0.1, freq: 320 + gust * 70 + sim.spout * 500 });
      fire.set({ gain: m.fire * wet * (0.16 + sim.spout * 0.14), freq: 500 + sim.spout * 900 });
      simmer.set({ gain: sim.temp * wet * 0.012 + m.fire * wet * 0.03 });
      crackle -= dt;
      if (m.fire * wet > 0.3 && crackle <= 0) { crackle = 0.04 + Math.random() * 0.22; sfx.burst(0.05, { from: 3500, to: 900, gain: 0.05 + Math.random() * 0.08, color: 'white', filter: 'bandpass', q: 3, pan: Math.random() - 0.5, wet: 0.2 }); }
      // the spoon touches the glass twice a turn
      if (fast > 1 && sim.ice < 0.5 && Math.abs(sim.phase - clinkAt) > Math.PI) { clinkAt = sim.phase; const k = 0.5 + Math.random() * 0.5; sfx.tone(2350 * (0.97 + Math.random() * 0.06), { dur: 0.22, gain: 0.035 * k, wet: 0.5, lp: 9000 }); sfx.tone(3620, { dur: 0.14, gain: 0.014 * k, wet: 0.5, lp: 9000 }); }
    },
    drop(size) { if (size >= 1) { sfx.tone(820, { dur: 0.16, gain: 0.09, glideTo: 1500, wet: 0.5 }); sfx.burst(0.12, { from: 2400, to: 600, gain: 0.08, color: 'white', filter: 'bandpass', q: 1.5 }); } },
    strike(hit) {
      sfx.burst(0.22, { from: 7000, to: 1800, gain: 0.5, color: 'white', filter: 'highpass', wet: 0.6 });
      sfx.burst(2.6, { from: 900, to: 40, gain: 0.95, wet: 0.9, delay: 0.05 });
      sfx.burst(3.4, { from: 240, to: 30, gain: 0.5, wet: 0.9, delay: 0.5 });
      if (hit === 'spoon') sfx.tone(2350, { dur: 1.1, gain: 0.08, wet: 0.8, lp: 9000 });
    },
    crack(n) { sfx.burst(0.14, { from: 6500, to: 2200, gain: 0.3, color: 'white', filter: 'bandpass', q: 2.5, wet: 0.5 }); sfx.tone(1900 - n * 500, { dur: 0.35, gain: 0.07, glideTo: 700, wet: 0.6, type: 'triangle' }); },
    weather(name) {
      sfx.burst(1.1, { from: name === 'frost' ? 5200 : 300, to: name === 'frost' ? 900 : 1700, gain: 0.16, color: 'white', filter: 'bandpass', q: 1.2, wet: 0.7 });
      sfx.tone({ calm: 294, storm: 147, frost: 587, fire: 196 }[name], { dur: 1.6, gain: 0.07, type: 'triangle', wet: 0.9, attack: 0.15 });
    },
    /** Something new was met: a rising chime, one note higher each time, a chord for the last. */
    seen(count) {
      const f = NOTES[Math.min(NOTES.length - 1, count - 1)];
      sfx.tone(f, { dur: 0.9, gain: 0.09, wet: 0.9, type: 'triangle' }); sfx.tone(f * 1.5, { dur: 1.1, gain: 0.06, delay: 0.1, wet: 0.9 });
      if (count >= 8) [523, 659, 784, 1047, 1319].forEach((n, i) => sfx.tone(n, { dur: 3, gain: 0.06, delay: 0.25 + i * 0.12, wet: 0.95, attack: 0.2 }));
    },
  };
}
