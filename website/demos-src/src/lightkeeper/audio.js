// lightkeeper/audio.js — the night's sound, made with Web Audio and no files: the swell on the
// rocks, wind that rises with the storm, a harbour bell for every boat home, a horn from a
// skipper who senses rocks, thunder, and a long chord at daybreak.

export function createAudio() {
  let ctx = null, master = null, verb = null, sea = null, seaLp = null, wind = null, windBp = null;
  let started = false, muted = false;

  function noise(sec, brown) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  function impulse(sec = 3.2) {
    const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.4); }
    return b;
  }
  function start() {
    if (started) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(); const vg = ctx.createGain(); vg.gain.value = 0.5; verb.connect(vg).connect(master);
    // the sea: brown noise that breathes
    const s = ctx.createBufferSource(); s.buffer = noise(5, true); s.loop = true;
    seaLp = ctx.createBiquadFilter(); seaLp.type = 'lowpass'; seaLp.frequency.value = 420; seaLp.Q.value = 0.3;
    sea = ctx.createGain(); sea.gain.value = 0.34;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = ctx.createGain(); lg.gain.value = 0.13; lfo.connect(lg).connect(sea.gain); lfo.start();
    s.connect(seaLp).connect(sea).connect(master); s.start();
    // wind
    const w = ctx.createBufferSource(); w.buffer = noise(4, false); w.loop = true;
    windBp = ctx.createBiquadFilter(); windBp.type = 'bandpass'; windBp.frequency.value = 520; windBp.Q.value = 1.4;
    wind = ctx.createGain(); wind.gain.value = 0;
    const wl = ctx.createOscillator(); wl.frequency.value = 0.17; const wg = ctx.createGain(); wg.gain.value = 180; wl.connect(wg).connect(windBp.frequency); wl.start();
    w.connect(windBp).connect(wind).connect(master); w.start();
    started = true;
  }
  function tone(freq, { dur = 1.2, type = 'sine', gain = 0.2, glideTo, wet = 0.6, delay = 0, pan = 0, attack = 0.02, lp = 2600 } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) p.pan.value = Math.max(-1, Math.min(1, pan));
    o.connect(f).connect(g);
    (p ? g.connect(p) : g).connect(master);
    const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(dur, freq, gain, pan = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(dur, true);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(60, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) p.pan.value = pan;
    s.connect(f).connect(g); (p ? g.connect(p) : g).connect(master); g.connect(verb);
    s.start(t); s.stop(t + dur);
  }
  return {
    start,
    resume() { ctx?.resume?.(); },
    suspend() { ctx?.suspend?.(); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.85; },
    update(storm, fog) {
      if (!started) return;
      const t = ctx.currentTime;
      wind.gain.setTargetAtTime(0.02 + storm * 0.22, t, 0.8);
      seaLp.frequency.setTargetAtTime(420 + storm * 500 - fog * 120, t, 0.8);
      sea.gain.setTargetAtTime(0.34 + storm * 0.2, t, 0.8);
    },
    bell(pan = 0) { tone(1318, { dur: 2.6, gain: 0.16, pan, wet: 0.9 }); tone(1975, { dur: 1.8, gain: 0.07, pan, wet: 0.9 }); tone(2637, { dur: 1.1, gain: 0.04, pan }); },
    horn(pan = 0) { tone(146, { dur: 0.9, type: 'sawtooth', gain: 0.10, pan, lp: 520, attack: 0.08, wet: 0.8 }); tone(110, { dur: 0.9, type: 'sawtooth', gain: 0.08, pan, lp: 420, attack: 0.08 }); },
    wreck(pan = 0) { burst(1.5, 900, 0.75, pan); tone(70, { dur: 1.6, type: 'triangle', gain: 0.3, glideTo: 34, pan }); },
    thunder() { burst(3.4, 380, 0.6, Math.random() * 1.4 - 0.7); },
    lamp() { tone(220, { dur: 2.2, gain: 0.12, type: 'triangle', glideTo: 440, wet: 0.9 }); tone(660, { dur: 2.8, gain: 0.06, delay: 0.25, wet: 0.9 }); },
    dawn() { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, { dur: 5.5, gain: 0.09, delay: i * 0.32, wet: 0.95, attack: 0.5 })); },
    over() { [220, 185, 147].forEach((f, i) => tone(f, { dur: 3, gain: 0.12, delay: i * 0.5, type: 'triangle', wet: 0.9 })); },
  };
}
