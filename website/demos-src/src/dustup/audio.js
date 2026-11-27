// dustup/audio.js — the evening's sound, made with Web Audio and no files: an engine that rises
// with the speed, tyres that hiss when the car slides, the wind, a rider's engine closing in,
// the crunch of a wreck, and a long chord when night falls.

export function createAudio() {
  let ctx = null, master = null, verb = null;
  let eng = null, engGain = null, engLp = null, sub = null, skid = null, skidBp = null, wind = null, near = null, nearGain = null, nearLp = null;
  let started = false, muted = false;

  function noise(sec, brown) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  function impulse(sec = 2.4) {
    const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
    return b;
  }
  function start() {
    if (started) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(); const vg = ctx.createGain(); vg.gain.value = 0.35; verb.connect(vg).connect(master);
    // the engine: two saws a fifth apart through a filter that opens with the revs
    eng = ctx.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 60;
    sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 30;
    engLp = ctx.createBiquadFilter(); engLp.type = 'lowpass'; engLp.frequency.value = 300; engLp.Q.value = 2.5;
    engGain = ctx.createGain(); engGain.gain.value = 0;
    const sg = ctx.createGain(); sg.gain.value = 0.5;
    eng.connect(engLp); sub.connect(sg).connect(engLp); engLp.connect(engGain).connect(master); eng.start(); sub.start();
    // tyres on hardpan
    const s = ctx.createBufferSource(); s.buffer = noise(3, false); s.loop = true;
    skidBp = ctx.createBiquadFilter(); skidBp.type = 'bandpass'; skidBp.frequency.value = 1500; skidBp.Q.value = 0.8;
    skid = ctx.createGain(); skid.gain.value = 0;
    s.connect(skidBp).connect(skid).connect(master); skid.connect(verb); s.start();
    // wind over the flat
    const w = ctx.createBufferSource(); w.buffer = noise(5, true); w.loop = true;
    const wl = ctx.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 500;
    wind = ctx.createGain(); wind.gain.value = 0.12;
    w.connect(wl).connect(wind).connect(master); w.start();
    // the nearest rider's engine
    near = ctx.createOscillator(); near.type = 'sawtooth'; near.frequency.value = 85;
    nearLp = ctx.createBiquadFilter(); nearLp.type = 'lowpass'; nearLp.frequency.value = 500; nearLp.Q.value = 4;
    nearGain = ctx.createGain(); nearGain.gain.value = 0;
    near.connect(nearLp).connect(nearGain).connect(master); near.start();
    started = true;
  }
  function tone(freq, { dur = 1.2, type = 'sine', gain = 0.2, glideTo, wet = 0.5, delay = 0, pan = 0, attack = 0.02, lp = 2600 } = {}) {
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
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) p.pan.value = Math.max(-1, Math.min(1, pan));
    s.connect(f).connect(g); (p ? g.connect(p) : g).connect(master); g.connect(verb);
    s.start(t); s.stop(t + dur);
  }
  return {
    start,
    resume() { ctx?.resume?.(); },
    suspend() { ctx?.suspend?.(); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.8; },
    /** speed m/s, slide 0…1, distance to the nearest rider that sees you (or 999), running: is the car alive */
    update(speed, slide, nearest, running) {
      if (!started) return;
      const t = ctx.currentTime, revs = Math.min(1.2, speed / 22);
      eng.frequency.setTargetAtTime(52 + revs * 92 + slide * 16, t, 0.08);
      sub.frequency.setTargetAtTime(26 + revs * 46, t, 0.08);
      engLp.frequency.setTargetAtTime(240 + revs * 900, t, 0.1);
      engGain.gain.setTargetAtTime(running ? 0.045 + revs * 0.05 : 0, t, 0.15);
      skid.gain.setTargetAtTime(running ? Math.min(0.2, slide * 0.24) : 0, t, 0.05);
      skidBp.frequency.setTargetAtTime(1200 + slide * 1400, t, 0.1);
      wind.gain.setTargetAtTime(0.08 + revs * 0.06, t, 0.5);
      const close = running ? Math.max(0, 1 - nearest / 38) : 0;
      nearGain.gain.setTargetAtTime(close * close * 0.07, t, 0.15);
      near.frequency.setTargetAtTime(78 + close * 70, t, 0.1);
      nearLp.frequency.setTargetAtTime(350 + close * 1100, t, 0.1);
    },
    ignition() { tone(55, { dur: 0.9, type: 'sawtooth', gain: 0.16, glideTo: 130, lp: 700, wet: 0.3 }); burst(0.5, 700, 0.3); },
    wreck(pan = 0, far = 0) { burst(1.3, 1100, 0.7 * (1 - far * 0.6), pan); tone(82, { dur: 1.2, type: 'triangle', gain: 0.26 * (1 - far * 0.5), glideTo: 36, pan }); },
    pile(n) { [392, 523, 659, 784, 988].slice(0, Math.min(5, n + 1)).forEach((f, i) => tone(f, { dur: 0.5, gain: 0.07, delay: 0.12 + i * 0.07, type: 'triangle' })); },
    lost(pan = 0) { tone(660, { dur: 0.5, gain: 0.06, glideTo: 330, pan, type: 'triangle' }); },
    rider(pan = 0) { tone(98, { dur: 0.7, type: 'sawtooth', gain: 0.07, glideTo: 147, pan, lp: 600, attack: 0.1 }); },
    clear() { tone(523, { dur: 1.2, gain: 0.06, wet: 0.8 }); tone(784, { dur: 1.4, gain: 0.05, delay: 0.12, wet: 0.8 }); },
    over() { burst(1.8, 900, 0.8); [196, 165, 131].forEach((f, i) => tone(f, { dur: 2.6, gain: 0.11, delay: 0.3 + i * 0.45, type: 'triangle', wet: 0.8 })); },
    night() { [220, 277, 330, 440, 554].forEach((f, i) => tone(f, { dur: 5.5, gain: 0.08, delay: i * 0.3, wet: 0.95, attack: 0.5 })); },
  };
}
