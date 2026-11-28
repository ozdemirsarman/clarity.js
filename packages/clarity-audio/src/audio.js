// @clarity-js/audio — sound for games: effects, music, where a sound is, and one volume for all.
//
//   import { audio, sfx } from '@clarity-js/audio'
//
//   const coin = audio.sound(sfx.coin())                  // made from numbers, no file
//   const jump = audio.sound('/sfx/jump.ogg')             // or a file: it loads in the background
//   coin.play()
//   jump.play({ volume: 0.8, rate: [0.95, 1.05] })        // a little different each time
//
//   const theme = audio.music('/music/theme.ogg')
//   theme.play({ fade: 1 })                               // the music that was playing fades out as this one comes in
//
//   audio.volume = 0.6; audio.bus('music').volume = 0.4; audio.muted = true
//
// A browser plays no sound until the person has touched the page. That is taken care of: the first
// tap or key starts the sound, and what was asked for just before it is not lost.

import { renderSound, soundLength } from './synth.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = (v, d) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * Math.random() : v ?? d);
const SILENT = { stop() {}, playing: false, volume: 1, rate: 1, pan: 0, position: null, ended: Promise.resolve() };

/**
 * A sound system. Options: volume (1), muted, buses (['sfx', 'music']), pauseWhenHidden (true:
 * a tab that is not looked at falls silent), context: an AudioContext of your own (a test can
 * give an OfflineAudioContext and read what was played).
 */
export function createAudio({ volume = 1, muted = false, buses = ['sfx', 'music'], pauseWhenHidden = true, context = null } = {}) {
  let ctx = context, master = null, started = false, hooked = false, paused = false, current = null, hiddenPause = false, ears = null;
  const early = [];                                     // effects asked for while the context was not running yet, with the time by the clock on the wall
  const ours = !context;                                // a context we made waits for the first touch; one we were given is the caller's business
  const lines = new Map(), listeners = new Set(), sounds = new Set();
  const settings = { master: { volume, muted }, bus: Object.fromEntries(buses.map((b) => [b, { volume: 1, muted: false }])) };
  const gainOf = (s) => (s.muted ? 0 : clamp(Number(s.volume) || 0, 0, 4));
  const ramp = (param, v, t = 0.02) => { if (!param) return; const now = ctx.currentTime; if (param.setTargetAtTime) { param.cancelScheduledValues?.(now); param.setTargetAtTime(v, now, t / 3); } else param.value = v; };
  const tell = () => { for (const fn of listeners) fn(api.state); };
  // A context that is not running keeps no time, so everything asked of it comes out together the moment it starts. An effect
  // asked for a quarter of a second ago is still wanted then (the click that lets sound through is also the click that plays);
  // one asked for long before is not.
  const stale = (now) => { while (early.length && now - early[0].at > 250) early.shift().voice.kill(); };
  const settle = () => { stale(Date.now()); early.length = 0; };

  // the context is made the first time something needs it, never at import: a page that is only read stays silent and cheap
  function open() {
    if (ctx || started) return ctx;
    started = true;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return null; }
    return ctx;
  }
  function graph() {
    if (master || !open()) return master;
    master = ctx.createGain(); master.gain.value = gainOf(settings.master); master.connect(ctx.destination);
    for (const name of Object.keys(settings.bus)) line(name);
    ctx.onstatechange = () => { if (ctx.state === 'running') settle(); tell(); };
    if (ears) api.listener.set(...ears);
    if (ours) { hook(); if (ctx.state !== 'running' && ctx.resume) ctx.resume().then(() => { settle(); tell(); }, () => {}); }      // made inside a click, it may start at once
    return master;
  }
  function line(name) {
    let g = lines.get(name);
    if (g || !master) return g;
    settings.bus[name] ??= { volume: 1, muted: false };
    g = ctx.createGain(); g.gain.value = gainOf(settings.bus[name]); g.connect(master); lines.set(name, g);
    return g;
  }
  // the first touch of the page lets sound through; until then the context waits
  function hook() {
    if (hooked || typeof addEventListener !== 'function') return;
    hooked = true;
    const go = () => { api.unlock(); if (ctx && ctx.state === 'running') for (const t of ['pointerdown', 'keydown', 'touchend']) removeEventListener(t, go, true); };
    for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, go, true);
    if (pauseWhenHidden && typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
      if (!ctx || !ctx.suspend) return;
      if (document.hidden) { if (ctx.state === 'running') { hiddenPause = true; ctx.suspend(); } } else if (hiddenPause) { hiddenPause = false; if (!paused) ctx.resume(); }
    });
  }

  function voice(buffer, sound, o) {
    const when = ctx.currentTime + Math.max(0, Number(o.delay ?? 0)), src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buffer; src.loop = !!o.loop;
    let rate = pick(o.rate, 1) * Math.pow(2, pick(o.detune, 0) / 1200), vol = pick(o.volume, 1) * sound.volume, where = null, pan = null, pos = o.position ?? null, side = Number(o.pan ?? 0);
    src.playbackRate.value = rate; gain.gain.value = vol;
    const fadeIn = Number(o.fadeIn ?? 0);
    if (fadeIn > 0 && gain.gain.linearRampToValueAtTime) { gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(vol, when + fadeIn); }
    let tail = gain;
    if (pos) {
      where = ctx.createPanner();
      where.panningModel = o.hrtf ? 'HRTF' : 'equalpower'; where.distanceModel = 'inverse';
      where.refDistance = Number(o.refDistance ?? sound.refDistance ?? 1); where.maxDistance = Number(o.maxDistance ?? sound.maxDistance ?? 10000); where.rolloffFactor = Number(o.rolloff ?? sound.rolloff ?? 1);
      place(where, pos); gain.connect(where); tail = where;
    } else if (side !== 0 && ctx.createStereoPanner) { pan = ctx.createStereoPanner(); pan.pan.value = clamp(side, -1, 1); gain.connect(pan); tail = pan; }
    src.connect(gain); tail.connect(line(o.bus ?? sound.bus) || master);
    let done = false, finish;
    const v = {
      sound, playing: true,
      ended: new Promise((r) => { finish = r; }),
      get volume() { return vol; }, set volume(x) { vol = Number(x); ramp(gain.gain, vol * sound.volume); },
      get rate() { return rate; }, set rate(x) { rate = Number(x); ramp(src.playbackRate, rate); },
      get pan() { return side; }, set pan(x) { side = clamp(Number(x), -1, 1); if (pan) ramp(pan.pan, side); },
      get position() { return pos; }, set position(p) { pos = p; if (where && p) place(where, p); },
      /** Stop it, fading over `fade` seconds (a hard cut clicks). */
      stop(fade = 0.02) {
        if (done) return;
        const now = ctx.currentTime;
        if (fade > 0 && gain.gain.setTargetAtTime) { gain.gain.cancelScheduledValues?.(now); gain.gain.setTargetAtTime(0, now, fade / 4); }
        try { src.stop(now + Math.max(0, fade)); } catch { /* it had not started */ }
        end();
      },
      /** @internal — gone at once, unheard. */
      kill() { if (done) return; gain.gain.value = 0; try { src.stop(); } catch { /* it had not started */ } end(); },
    };
    const end = () => { if (done) return; done = true; v.playing = false; sound._voices.delete(v); finish(); };
    src.onended = () => { end(); try { tail.disconnect(); } catch { /* gone already */ } };
    src.start(when, Math.max(0, Number(o.offset ?? 0)));
    return v;
  }
  const place = (panner, p) => { if (panner.positionX) { panner.positionX.value = p[0]; panner.positionY.value = p[1]; panner.positionZ.value = p[2]; } else panner.setPosition?.(p[0], p[1], p[2]); };

  /**
   * Something to play, many times and over itself. `source`: a recipe (see renderSound), samples
   * you made (a Float32Array at 44100 a second), an AudioBuffer, or the address of a file.
   * Options: name, bus ('sfx'), volume (1), voices: how many may sound at once (8; the oldest
   * gives way), gap: the least time between two starts (0.03 s: twenty coins in one frame are
   * one sound, not a bang); for sounds with a place: refDistance, maxDistance, rolloff.
   */
  function sound(source, options = {}) {
    let buffer = null, failed = null, waiting = null;
    const s = {
      name: options.name ?? (typeof source === 'string' ? source.split('/').pop().replace(/\.\w+$/, '') : source?.name ?? 'sound'),
      bus: options.bus ?? 'sfx', volume: Number(options.volume ?? 1), voices: Math.max(1, options.voices ?? 8), gap: Number(options.gap ?? 0.03),
      refDistance: options.refDistance, maxDistance: options.maxDistance, rolloff: options.rolloff,
      _voices: new Set(), _last: -1, _lastWall: -1,
      /** Seconds long (0 for a file that has not arrived yet). */
      get duration() { return buffer ? buffer.duration : source instanceof Float32Array ? source.length / (options.sampleRate ?? 44100) : typeof source === 'string' || !source ? 0 : typeof source.duration === 'number' ? source.duration : soundLength(source); },
      get loaded() { return !!buffer; },
      /** Resolves when it can be played at once (a file has arrived and is unpacked). */
      ready: null,
      /**
       * Play it. { volume, rate, detune (hundredths of a semitone), pan (-1 left … 1 right),
       * position ([x, y, z]: it comes from there), loop, delay, offset, fadeIn, keep (true: if nobody
       * has touched the page yet, play it when they do, however late) }. volume, rate and detune
       * may be [least, most]: a little chance keeps a repeated sound from sounding like a machine.
       * → a voice: { stop(fade), volume, rate, pan, position, playing, ended }
       */
      play(o = {}) {
        api.played.push({ name: s.name, bus: o.bus ?? s.bus, time: ctx ? ctx.currentTime : 0, volume: pick(o.volume, 1) * s.volume });
        if (api.played.length > 64) api.played.shift();
        if (!graph()) return SILENT;
        make();
        if (!buffer) {                                    // a file still on its way: play it when it lands, if that is soon
          if (failed) return SILENT;
          const asked = Date.now(); waiting = o;
          s.ready.then(() => { if (waiting === o && (o.loop || Date.now() - asked < 400)) start(o); waiting = null; }, () => {});
          return SILENT;
        }
        return start(o);
      },
      /** Stop every voice of it. */
      stop(fade = 0.02) { for (const v of [...s._voices]) v.stop(fade); },
      get playing() { return s._voices.size > 0; },
    };
    const start = (o) => {
      // the least gap between two starts, by the context's clock, or by the one on the wall while the context is not running and keeps no time
      const waiting = ours && ctx.state !== 'running', now = waiting ? Date.now() / 1000 : ctx.currentTime + Math.max(0, Number(o.delay ?? 0)), k = waiting ? '_lastWall' : '_last';
      if (!o.loop && now - s[k] < s.gap) return SILENT;
      s[k] = now;
      if (s._voices.size >= s.voices) s._voices.values().next().value.stop(0.01);
      const v = voice(buffer, s, o);
      s._voices.add(v);
      if (ours && ctx.state !== 'running' && !paused && !o.loop && !o.keep) { const at = Date.now(); stale(at); early.push({ at, voice: v }); }      // nobody has touched the page yet
      return v;
    };
    const fromSamples = (data, rate) => { const b = ctx.createBuffer(1, data.length, rate); b.getChannelData(0).set(data); return b; };
    // made from numbers: worked out the first time it is played, so a hundred recipes cost nothing until they are heard
    const make = () => {
      if (buffer || !ctx || typeof source === 'string') return;
      if (source instanceof Float32Array) buffer = fromSamples(source, options.sampleRate ?? 44100);
      else if (source && typeof source === 'object' && typeof source.getChannelData === 'function') buffer = source;
      else if (source && typeof source === 'object') buffer = fromSamples(renderSound(source, ctx.sampleRate), ctx.sampleRate);
    };
    if (typeof source === 'string') {
      // a file is unpacked without the playing context (which may not be allowed to exist yet): it can load before anyone touches the page
      s.ready = (async () => {
        const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, dec = context || (OAC ? new OAC(1, 1, 44100) : null);
        if (!dec) return s;
        const res = await fetch(source);
        if (!res.ok) throw new Error(`[clarity-audio] ${source}: ${res.status}`);
        const bytes = await res.arrayBuffer();
        buffer = await new Promise((ok, no) => { const p = dec.decodeAudioData(bytes, ok, no); if (p && p.then) p.then(ok, no); });
        return s;
      })();
      s.ready.catch((e) => { failed = e; console.error(e?.message ?? e); });
    } else s.ready = Promise.resolve(s);
    sounds.add(s);
    return s;
  }

  /**
   * Music: one piece at a time. play({ fade }) brings it in over `fade` seconds and takes the
   * piece that was playing out over the same time; stop({ fade }) takes it out. It loops unless
   * told not to. `source` is what sound() takes; a file is unpacked whole, so its loop has no gap.
   */
  function music(source, { loop = true, volume: vol = 1, name, bus = 'music' } = {}) {
    const s = sound(source, { name, bus, volume: 1, voices: 1, gap: 0 });
    let v = null, at = 0, begun = 0, level = Number(vol), wanted = false;
    const start = (fade, restart) => {
      if (!wanted || current !== m || (v && v.playing)) return;
      v = s.play({ loop, keep: true, volume: level, offset: restart ? 0 : at, fadeIn: fade });
      if (v === SILENT) { v = null; return; }
      begun = ctx.currentTime - (restart ? 0 : at);
    };
    const m = {
      name: s.name, sound: s, ready: s.ready,
      get playing() { return !!v && v.playing; },
      get volume() { return level; }, set volume(x) { level = Number(x); if (v) v.volume = level; },
      play({ fade = 0, restart = false } = {}) {
        if (m.playing && !restart) return m;
        if (v) { v.stop(0.02); v = null; }
        if (current && current !== m) current.stop({ fade });
        current = m; wanted = true;
        if (typeof source !== 'string' || s.loaded) start(fade, restart); else s.ready.then(() => start(fade, restart), () => {});
        return m;
      },
      stop({ fade = 0.3 } = {}) { wanted = false; if (v) { v.stop(fade); v = null; } at = 0; if (current === m) current = null; return m; },
      /** Stop, remembering where: play() goes on from there. */
      pause({ fade = 0.05 } = {}) { wanted = false; if (v && v.playing) { at = s.duration ? (ctx.currentTime - begun) % s.duration : 0; v.stop(fade); v = null; } return m; },
    };
    return m;
  }

  const api = {
    sound, music,
    /** Load a file and wait for it: `const jump = await audio.load('/sfx/jump.ogg')`. */
    load: (url, options) => sound(url, options).ready,
    /** The AudioContext, once there is one (null where there is no sound: a server, a test without one). */
    get context() { return ctx; },
    /** 'off' (no sound here) | 'waiting' (for the first touch of the page) | 'running' | 'paused' */
    get state() { return !ctx ? (started ? 'off' : 'waiting') : paused ? 'paused' : ctx.state === 'running' ? 'running' : ctx.state === 'closed' ? 'off' : 'waiting'; },
    /** Hear when the state changes. Returns a function that stops it. */
    onState(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** Let sound through. Call it from a click or a key handler; the first touch of the page calls it too. */
    unlock() {
      if (!graph() || paused || ctx.state === 'running' || !ctx.resume) return Promise.resolve(api.state);
      return ctx.resume().then(() => { settle(); tell(); return api.state; }, () => api.state);
    },
    get volume() { return settings.master.volume; }, set volume(v) { settings.master.volume = clamp(Number(v) || 0, 0, 4); if (master) ramp(master.gain, gainOf(settings.master)); },
    get muted() { return settings.master.muted; }, set muted(v) { settings.master.muted = !!v; if (master) ramp(master.gain, gainOf(settings.master)); },
    /** A group of sounds with its own volume: bus('music').volume = 0.4. A name not seen before makes a new one. */
    bus(name) {
      const s = (settings.bus[name] ??= { volume: 1, muted: false });
      if (master) line(name);
      return {
        name,
        get volume() { return s.volume; }, set volume(v) { s.volume = clamp(Number(v) || 0, 0, 4); const g = lines.get(name); if (g) ramp(g.gain, gainOf(s)); },
        get muted() { return s.muted; }, set muted(v) { s.muted = !!v; const g = lines.get(name); if (g) ramp(g.gain, gainOf(s)); },
      };
    },
    /** Everything falls silent and time stops for every sound (a paused game); resume() goes on from there. */
    pause() { paused = true; if (ctx && ctx.suspend) ctx.suspend(); tell(); return api; },
    resume() { paused = false; if (ctx && ctx.resume) ctx.resume().then(tell, () => {}); else tell(); return api; },
    /** Stop every sound and the music. */
    stopAll(fade = 0.05) { for (const s of sounds) s.stop(fade); current = null; return api; },
    /** Where the ears are. */
    listener: {
      position: [0, 0, 0],
      /** Put the ears somewhere, looking along `forward` with `up` overhead. */
      set(position, forward = [0, 0, -1], up = [0, 1, 0]) {
        api.listener.position = [position[0], position[1], position[2]];
        ears = [api.listener.position, [forward[0], forward[1], forward[2]], [up[0], up[1], up[2]]];
        if (!master) return api.listener;                 // no sound yet: it is put there when there is
        const l = ctx.listener;
        if (l.positionX) { l.positionX.value = position[0]; l.positionY.value = position[1]; l.positionZ.value = position[2]; l.forwardX.value = forward[0]; l.forwardY.value = forward[1]; l.forwardZ.value = forward[2]; l.upX.value = up[0]; l.upY.value = up[1]; l.upZ.value = up[2]; }
        else { l.setPosition?.(position[0], position[1], position[2]); l.setOrientation?.(forward[0], forward[1], forward[2], up[0], up[1], up[2]); }
        return api.listener;
      },
      /** Put the ears where a camera is: anything with `position` and a `view` matrix (a @clarity-js/gl Camera). Call it each frame the camera moves. */
      follow(camera) { const v = camera.view; return v ? api.listener.set(camera.position, [-v[2], -v[6], -v[10]], [v[1], v[5], v[9]]) : api.listener.set(camera.position); },
    },
    /** The last sounds asked for (up to 64): { name, bus, time, volume }. A test reads it; so can an agent. */
    played: [],
    /** How many times a sound of this name was asked for since the log was last cleared. */
    heard(name) { let n = 0; for (const p of api.played) if (p.name === name) n++; return n; },
    clearLog() { api.played.length = 0; return api; },
    dispose() { api.stopAll(0); if (ctx && ctx.close && !context) ctx.close().catch(() => {}); listeners.clear(); },
  };
  return api;
}

/** One sound system for the page, made the first time it is used. */
export const audio = /* @__PURE__ */ createAudio();
