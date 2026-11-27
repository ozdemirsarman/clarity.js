// reef/audio.js — an underwater soundscape made entirely with Web Audio: a filtered
// ocean rumble, distant whale-like calls, bubbles, chimes for discoveries and a low
// drone that rises when the shark hunts. No audio files.

export function createAudio() {
  let ctx = null, master = null, rumble = null, droneGain = null, droneOsc = null, verb = null;
  let started = false, muted = false;
  let callTimer = 0;

  function noiseBuffer(sec = 4) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown noise
    return b;
  }

  function impulse(sec = 3.5) {
    const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); }
    return b;
  }

  function start() {
    if (started) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(); const vg = ctx.createGain(); vg.gain.value = 0.55; verb.connect(vg).connect(master);

    // rumble
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.4;
    rumble = ctx.createGain(); rumble.gain.value = 0.32;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lfoG = ctx.createGain(); lfoG.gain.value = 120;
    lfo.connect(lfoG).connect(lp.frequency); lfo.start();
    src.connect(lp).connect(rumble).connect(master); src.start();

    // shark drone
    droneOsc = ctx.createOscillator(); droneOsc.type = 'sawtooth'; droneOsc.frequency.value = 46;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 180;
    droneGain = ctx.createGain(); droneGain.gain.value = 0;
    droneOsc.connect(dlp).connect(droneGain).connect(master); droneOsc.start();
    started = true;
  }

  function tone(freq, { dur = 1.2, type = 'sine', gain = 0.2, glideTo, wet = 0.7, delay = 0 } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
    o.connect(f).connect(g);
    g.connect(master);
    const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb);
    o.start(t); o.stop(t + dur + 0.05);
  }

  return {
    start,
    get started() { return started; },
    get muted() { return muted; },
    setMuted(m) {
      muted = !!m;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.1);
    },
    resume() { ctx?.resume?.(); },
    suspend() { ctx?.suspend?.(); },
    /** per frame: depth 0..1, shark 0..1 */
    update(dt, { depth = 0, shark = 0 } = {}) {
      if (!started) return;
      rumble.gain.setTargetAtTime(0.25 + depth * 0.2, ctx.currentTime, 0.5);
      droneGain.gain.setTargetAtTime(shark * 0.09, ctx.currentTime, 0.4);
      droneOsc.frequency.setTargetAtTime(42 + shark * 18, ctx.currentTime, 0.5);
      callTimer -= dt;
      if (callTimer <= 0) {
        callTimer = 14 + Math.random() * 16;
        const base = 180 + Math.random() * 120;
        tone(base, { dur: 3.2, glideTo: base * 1.6, gain: 0.05, wet: 1.4, type: 'triangle' });
        tone(base * 1.5, { dur: 2.6, glideTo: base * 0.9, gain: 0.035, wet: 1.4, delay: 2.4, type: 'triangle' });
      }
    },
    bubble() { tone(500 + Math.random() * 700, { dur: 0.12, glideTo: 1400 + Math.random() * 900, gain: 0.04, wet: 0.2 }); },
    chime() { [0, 4, 7, 12].forEach((s, i) => tone(523.25 * Math.pow(2, s / 12), { dur: 2.2, gain: 0.07, delay: i * 0.09 })); },
    discover() { [0, 7, 12].forEach((s, i) => tone(392 * Math.pow(2, s / 12), { dur: 1.6, gain: 0.06, delay: i * 0.12, type: 'triangle' })); },
    bite() { tone(110, { dur: 0.6, glideTo: 55, gain: 0.25, type: 'square', wet: 0.4 }); },
    sonar() { tone(1320, { dur: 1.4, gain: 0.06, wet: 1.2 }); tone(1320, { dur: 1.2, gain: 0.03, wet: 1.2, delay: 0.35 }); },
    win() { [0, 4, 7, 11, 14, 19].forEach((s, i) => tone(392 * Math.pow(2, s / 12), { dur: 3.5, gain: 0.06, delay: i * 0.16 })); },
  };
}
