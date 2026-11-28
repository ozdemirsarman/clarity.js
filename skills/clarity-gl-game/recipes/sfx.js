// sfx.js — sound made in the page with Web Audio: no files to load, nothing to license.
//
//   const sfx = createSfx()
//   button.onclick = () => { sfx.start(); … }       // a browser only lets sound begin from a tap or a click
//   sfx.tone(660, { dur: 0.4, glideTo: 990 })       // a blip, a chime, a horn (type: sine, triangle, square, sawtooth)
//   sfx.burst(1.2, { from: 1200, to: 60, gain: 0.7 })  // a thud, a crash, thunder: noise through a closing filter
//   const rain = sfx.bed({ color: 'white', filter: 'bandpass', freq: 2600, gain: 0 })   // a sound that goes on
//   frame(() => rain.set({ gain: storm * 0.2 }))    // … and follows the game
//
// Everything goes through one master volume and a little reverb, so separate sounds sit in one room.

export function createSfx({ volume = 0.8, reverb = 0.3 } = {}) {
  let ctx = null, master = null, verb = null, muted = false;
  const waiting = [];

  function noise(sec, brown) {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  function room(sec = 2.2) {
    const b = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
    return b;
  }
  const panned = (node, pan) => {
    if (!ctx.createStereoPanner) return node;
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p);
    return p;
  };
  const out = (node, wet) => { node.connect(master); if (wet > 0) { const w = ctx.createGain(); w.gain.value = wet; node.connect(w).connect(verb); } };

  const sfx = {
    get ready() { return !!ctx; },
    get muted() { return muted; },
    /** Call from a tap or a click: sound cannot begin by itself. Safe to call again. */
    start() {
      if (ctx) { ctx.resume?.(); return true; }
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : volume; master.connect(ctx.destination);
      verb = ctx.createConvolver(); verb.buffer = room();
      const vg = ctx.createGain(); vg.gain.value = reverb; verb.connect(vg).connect(master);
      for (const make of waiting.splice(0)) make();
      return true;
    },
    resume() { ctx?.resume?.(); },
    suspend() { ctx?.suspend?.(); },
    setMuted(m) { muted = !!m; if (master) master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03); },

    /** One note. dur: seconds; glideTo: slide to this pitch; attack: seconds to full; lp: low-pass; wet: how much room; delay; pan −1 … 1. */
    tone(freq, { dur = 0.6, type = 'sine', gain = 0.15, glideTo = 0, wet = 0.4, delay = 0, pan = 0, attack = 0.01, lp = 4000 } = {}) {
      if (!ctx || muted) return;
      const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      f.type = 'lowpass'; f.frequency.value = lp;
      o.connect(f).connect(g); out(panned(g, pan), wet);
      o.start(t); o.stop(t + dur + 0.05);
    },
    /** Noise through a filter that closes from `from` to `to` Hz. color: 'brown' (deep) | 'white' (hiss); filter: 'lowpass' | 'bandpass' | 'highpass'. */
    burst(dur, { from = 1200, to = 80, gain = 0.5, pan = 0, color = 'brown', filter = 'lowpass', q = 0.7, wet = 0.5, delay = 0 } = {}) {
      if (!ctx || muted) return;
      const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise(dur, color === 'brown');
      f.type = filter; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g); out(panned(g, pan), wet);
      s.start(t); s.stop(t + dur);
    },
    /**
     * A sound that goes on: looping noise through a filter. Returns { set({ gain, freq, q }, glide) }.
     * Make it any time (it begins when start() has been called); move it every frame.
     */
    bed({ color = 'brown', filter = 'lowpass', freq = 400, q = 0.7, gain = 0, wet = 0.2 } = {}) {
      let f = null, g = null;
      const make = () => {
        const s = ctx.createBufferSource(); s.buffer = noise(4, color === 'brown'); s.loop = true;
        f = ctx.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q;
        g = ctx.createGain(); g.gain.value = gain;
        s.connect(f).connect(g); out(g, wet); s.start();
      };
      if (ctx) make(); else waiting.push(make);
      return {
        set({ gain: v, freq: hz, q: res } = {}, glide = 0.12) {
          if (!g) return;
          const t = ctx.currentTime;
          if (v !== undefined) g.gain.setTargetAtTime(Math.max(0, v), t, glide);
          if (hz !== undefined) f.frequency.setTargetAtTime(Math.max(20, hz), t, glide);
          if (res !== undefined) f.Q.setTargetAtTime(res, t, glide);
        },
      };
    },
    /** A note that goes on (an engine, a hum, a siren). Returns { set({ gain, freq, lp }, glide) }. */
    drone({ type = 'sawtooth', freq = 110, gain = 0, lp = 800, wet = 0.1 } = {}) {
      let o = null, f = null, g = null;
      const make = () => {
        o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
        f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
        g = ctx.createGain(); g.gain.value = gain;
        o.connect(f).connect(g); out(g, wet); o.start();
      };
      if (ctx) make(); else waiting.push(make);
      return {
        set({ gain: v, freq: hz, lp: cut } = {}, glide = 0.1) {
          if (!g) return;
          const t = ctx.currentTime;
          if (v !== undefined) g.gain.setTargetAtTime(Math.max(0, v), t, glide);
          if (hz !== undefined) o.frequency.setTargetAtTime(Math.max(1, hz), t, glide);
          if (cut !== undefined) f.frequency.setTargetAtTime(Math.max(20, cut), t, glide);
        },
      };
    },
  };
  return sfx;
}
