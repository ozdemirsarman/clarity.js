// serpentine/audio.js — dry-leaf rustle that follows how much the knot is moving, a hiss
// when you pick a snake up, a low room tone. All synthesised; nothing to download.

export function createAudio() {
  let ctx = null, master = null, rustleGain = null, band = null, muted = false;
  let noise = null;

  function makeNoise() {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) {
      // crackly: sparse impulses on top of soft noise
      const w = Math.random() * 2 - 1;
      b = 0.97 * b + 0.03 * w;
      d[i] = b * 2.5 + (Math.random() < 0.004 ? (Math.random() * 2 - 1) * 0.9 : 0);
    }
    return buf;
  }

  function start() {
    if (ctx) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
    noise = makeNoise();

    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 2400; band.Q.value = 0.6;
    rustleGain = ctx.createGain(); rustleGain.gain.value = 0;
    src.connect(band).connect(rustleGain).connect(master);
    src.start();

    const room = ctx.createBufferSource(); room.buffer = noise; room.loop = true; room.playbackRate.value = 0.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
    const rg = ctx.createGain(); rg.gain.value = 0.05;
    room.connect(lp).connect(rg).connect(master);
    room.start();
  }

  function update(activity) {
    if (!ctx || !rustleGain) return;
    const now = ctx.currentTime;
    rustleGain.gain.setTargetAtTime(0.015 + activity * 0.16, now, 0.25);
    band.frequency.setTargetAtTime(1800 + Math.random() * 1600, now, 0.3);
  }

  function hiss() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noise; src.playbackRate.value = 1.6;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 6000; pk.gain.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.35, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(hp).connect(pk).connect(g).connect(master);
    src.start(now, Math.random()); src.stop(now + 1);
  }

  return {
    start,
    update,
    hiss,
    resume() { ctx?.resume?.(); },
    setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05); },
    get started() { return !!ctx; },
  };
}
