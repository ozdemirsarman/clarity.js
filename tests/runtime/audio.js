/**
 * 0.15 — @clarity-js/audio: sounds from numbers (read as samples), and the sound system run
 * against a stand-in for Web Audio that keeps a record of everything it was asked to do.
 */

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual } from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const A = await import(pathToFileURL(path.resolve(HERE, '../../packages/clarity-audio/src/index.js')).href);

const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
const hz = (s, rate = 44100, a = 0, b = s.length) => { let z = 0; for (let i = a + 1; i < b; i++) if (s[i - 1] <= 0 && s[i] > 0) z++; return z / ((b - a) / rate); };
const rms = (s, a = 0, b = s.length) => { let e = 0; for (let i = a; i < b; i++) e += s[i] * s[i]; return Math.sqrt(e / (b - a)); };

// a stand-in AudioContext: every node is an object that remembers what was set and what it was connected to
function fakeContext({ state = 'running' } = {}) {
  const param = (value = 1) => ({ value, events: [], setTargetAtTime(v, t, c) { this.value = v; this.events.push(['target', v, t, c]); }, setValueAtTime(v, t) { this.value = v; this.events.push(['set', v, t]); }, linearRampToValueAtTime(v, t) { this.value = v; this.events.push(['ramp', v, t]); }, cancelScheduledValues() {} });
  const node = (kind, more = {}) => ({ kind, to: [], connect(n) { this.to.push(n); return n; }, disconnect() { this.gone = true; }, ...more });
  const ctx = {
    currentTime: 0, sampleRate: 48000, state, made: [], decoded: 0,
    destination: node('destination'),
    listener: { positionX: param(0), positionY: param(0), positionZ: param(0), forwardX: param(0), forwardY: param(0), forwardZ: param(-1), upX: param(0), upY: param(1), upZ: param(0) },
    createGain() { const n = node('gain', { gain: param(1) }); ctx.made.push(n); return n; },
    createStereoPanner() { const n = node('pan', { pan: param(0) }); ctx.made.push(n); return n; },
    createPanner() { const n = node('panner', { positionX: param(0), positionY: param(0), positionZ: param(0) }); ctx.made.push(n); return n; },
    createBufferSource() { const n = node('source', { playbackRate: param(1), loop: false, buffer: null, started: null, stopped: null, start(when, offset) { this.started = [when, offset]; }, stop(when) { this.stopped = when; } }); ctx.made.push(n); return n; },
    createBuffer(ch, len, rate) { const data = new Float32Array(len); return { numberOfChannels: ch, length: len, sampleRate: rate, duration: len / rate, getChannelData: () => data }; },
    decodeAudioData(bytes) { ctx.decoded++; return Promise.resolve(ctx.createBuffer(2, 48000 * 2, 48000)); },
    resume() { ctx.state = 'running'; ctx.onstatechange?.(); return Promise.resolve(); },
    suspend() { ctx.state = 'suspended'; ctx.onstatechange?.(); return Promise.resolve(); },
    close() { ctx.state = 'closed'; return Promise.resolve(); },
    sources() { return ctx.made.filter((n) => n.kind === 'source'); },
  };
  return ctx;
}
// follow a node's connections to the end: the kinds it passes through
const chain = (n) => { const out = []; for (let k = n; k; k = k.to[0]) out.push(k.kind); return out.join(' > '); };

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

t('AUD1: renderSound makes the wave asked for at the pitch asked for; a slide, an envelope, a filter and a seed do what they say; the same recipe gives the same samples', () => {
  for (const wave of ['sine', 'square', 'saw', 'triangle']) {
    const s = A.renderSound({ wave, freq: 440, time: 0.5, release: 0.01 });
    assertEqual(s.length, 22050);
    assert(near(hz(s), 440, 2), wave + ' at 440 Hz: ' + hz(s));
    assert(Math.max(...s) <= 0.5001 && Math.max(...s) > 0.45, wave + ' at the volume asked for (0.5)');
  }
  assert(rms(A.renderSound({ wave: 'square', freq: 440, time: 0.5 })) > rms(A.renderSound({ wave: 'sine', freq: 440, time: 0.5 })) * 1.3, 'a square wave carries more than a sine of the same height');
  assert(near(hz(A.renderSound({ wave: 'sine', freq: 'A3', time: 0.5 })), 220, 2), 'a pitch by its name');
  const slide = A.renderSound({ wave: 'sine', freq: [220, 880], time: 1 });
  assert(hz(slide, 44100, 0, 4410) < 260 && hz(slide, 44100, 39690, 44100) > 800, 'a slide from 220 to 880');
  const env = A.renderSound({ wave: 'sine', freq: 1000, time: 0.4, attack: 0.1, release: 0.1, volume: 1 });
  assert(rms(env, 0, 441) < 0.1 && rms(env, 8820, 13230) > 0.69 && rms(env, 17199, 17640) < 0.1, 'it rises, holds and falls: ' + [rms(env, 0, 441), rms(env, 8820, 13230), rms(env, 17199, 17640)].map((v) => v.toFixed(2)));
  const hiss = A.renderSound({ wave: 'noise', time: 0.3 }), same = A.renderSound({ wave: 'noise', time: 0.3 }), other = A.renderSound({ wave: 'noise', time: 0.3, seed: 2 });
  assert(hiss.every((v, i) => v === same[i]) && hiss.some((v, i) => v !== other[i]), 'the same seed is the same noise; another seed is another');
  const dull = A.renderSound({ wave: 'noise', time: 0.3, filter: 400 });
  assert(hz(dull) < hz(hiss) * 0.1 && rms(dull) < rms(hiss) * 0.4, 'a low-pass takes the hiss out: ' + hz(dull).toFixed(0) + ' against ' + hz(hiss).toFixed(0));
  const rumble = A.renderSound({ wave: 'noise', freq: 200, time: 0.3 });
  assert(hz(rumble) < 200 && hz(rumble) > 20, 'noise with a pitch changes that many times a second: ' + hz(rumble).toFixed(0));
  const arp = A.renderSound({ wave: 'sine', freq: 440, steps: [0, 12], stepTime: 0.1, time: 0.2, release: 0.01 });
  assert(near(hz(arp, 44100, 441, 3969), 440, 6) && near(hz(arp, 44100, 4851, 8379), 880, 10), 'steps: an octave up after a tenth of a second');
  const two = A.renderSound({ layers: [{ wave: 'sine', freq: 440, time: 0.1 }, { wave: 'sine', freq: 440, time: 0.1, at: 0.3 }] });
  assert(near(two.length, 0.4 * 44100, 2) && rms(two, 6000, 12000) === 0 && rms(two, 13500, 16000) > 0.2, 'layers, each in its own time');
  assert(A.renderSound({ wave: 'sine', freq: 440, time: 0.2, volume: 5 }).every((v) => v < 1 && v > -1), 'never louder than full: what is too loud is rounded over');
  assertEqual(A.renderSound({ wave: 'sine', freq: 440, time: 0.5 }, 22050).length, 11025, 'at the rate asked for');
  assert(near(A.soundLength({ time: 0.3, layers: [{ time: 0.2, at: 0.5 }] }), 0.7));
});

t('AUD2: notes have names, a tune is notes in a row, and every ready-made effect is a recipe that sounds, differs with its number, and stays under full volume', () => {
  assertEqual(A.noteToHz('A4') + ' ' + A.noteToHz('A5') + ' ' + A.noteToHz(123), '440 880 123');
  assert(near(A.noteToHz('C5'), 523.251, 0.01) && near(A.noteToHz('Bb3'), 233.082, 0.01) && near(A.noteToHz('C#4'), 277.183, 0.01));
  let said = ''; try { A.noteToHz('H2'); } catch (e) { said = e.message; } assert(/not a note/.test(said));
  const song = A.tune('A4 . A5 -', { step: 0.1 }), s = A.renderSound(song);
  assertEqual(song.layers.length + ' ' + s.length, '2 17640', 'two notes in four steps');
  assert(near(hz(s, 44100, 441, 3969), 440, 12) && rms(s, 4851, 8379) === 0 && near(hz(s, 44100, 9261, 16000), 880, 12), 'a note, a rest, a note held two steps');
  for (const kind of Object.keys(A.sfx)) {
    const r = A.sfx[kind](1), a = A.renderSound(r), b = A.renderSound(A.sfx[kind](2));
    assertEqual(r.name, kind);
    assert(rms(a) > 0.05 && a.length > 1500 && a.length < 44100 * 1.2, kind + ' sounds: ' + rms(a).toFixed(3) + ' over ' + (a.length / 44100).toFixed(2) + ' s');
    assert(Math.max(...a.map(Math.abs)) < 0.999, kind + ' is not clipped');
    assert(a.length !== b.length || a.some((v, i) => v !== b[i]), kind + ': another number, another take');
    assert(A.renderSound(A.sfx[kind](1)).every((v, i) => v === a[i]), kind + ': the same number, the same sound');
  }
});

t('AUD3: a sound plays through its bus to the master; volume, rate, pan, a place, chance, a limit on voices and a least gap between starts all hold', async () => {
  const ctx = fakeContext(), audio = A.createAudio({ context: ctx, volume: 0.8 });
  const coin = audio.sound(A.sfx.coin(), { volume: 0.5 });
  assertEqual(coin.name + ' ' + coin.bus + ' ' + coin.duration.toFixed(2) + ' ' + ctx.sources().length, 'coin sfx ' + A.soundLength(A.sfx.coin()).toFixed(2) + ' 0', 'nothing is made until it is played');
  const v = coin.play({ volume: 0.5, rate: 2, detune: 1200 });
  const src = ctx.sources()[0];
  assertEqual(chain(src), 'source > gain > gain > gain > destination', 'voice → bus → master → out');
  assert(src.buffer.sampleRate === 48000 && near(src.buffer.duration, A.soundLength(A.sfx.coin()), 0.01), 'the recipe was worked out at the context\'s own rate');
  assert(near(src.to[0].gain.value, 0.25) && near(src.playbackRate.value, 4), 'its volume × the sound\'s; rate 2 and an octave up: ' + src.to[0].gain.value + ' ' + src.playbackRate.value);
  assertEqual(src.started.join(), '0,0'); assert(v.playing && coin.playing);
  const master = src.to[0].to[0].to[0]; assert(near(master.gain.value, 0.8), 'the master is at 0.8');
  // changing a voice as it plays
  v.volume = 1; v.rate = 0.5; assert(near(src.to[0].gain.value, 0.5) && near(src.playbackRate.value, 0.5));
  v.stop(0.1); assert(!v.playing && near(src.stopped, 0.1) && !coin.playing, 'stopped after its fade'); await v.ended;
  // left and right; a place
  ctx.currentTime = 1;
  const left = coin.play({ pan: -1 }); assertEqual(chain(ctx.sources()[1]), 'source > gain > pan > gain > gain > destination');
  assertEqual(ctx.made.find((n) => n.kind === 'pan').pan.value, -1);
  ctx.currentTime = 2;
  const there = coin.play({ position: [3, 0, -4], refDistance: 2 }), panner = ctx.made.find((n) => n.kind === 'panner');
  assertEqual([panner.positionX.value, panner.positionY.value, panner.positionZ.value, panner.refDistance, panner.distanceModel].join(), '3,0,-4,2,inverse');
  there.position = [1, 2, 3]; assertEqual(panner.positionY.value, 2, 'a sound that moves');
  // the least gap between two starts: the second of two in the same instant is let go
  const before = ctx.sources().length; coin.play(); assertEqual(ctx.sources().length, before, 'twice in the same instant: once');
  ctx.currentTime = 2.05; coin.play(); assertEqual(ctx.sources().length, before + 1);
  // at most so many at once: the oldest gives way
  const few = audio.sound(A.sfx.blip(), { voices: 2, gap: 0 });
  const a = few.play(), b = few.play(), c = few.play();
  assert(!a.playing && b.playing && c.playing, 'a third voice takes the place of the first');
  // chance: somewhere between the two
  const r = few.play({ rate: [0.9, 1.1], volume: [0.2, 0.4] }); assert(r.rate >= 0.9 && r.rate <= 1.1 && r.volume >= 0.2 && r.volume <= 0.4);
  // a voice that ends by itself is forgotten
  const n = few.play(), s2 = ctx.sources().at(-1); s2.onended(); assert(!n.playing); await n.ended;
  // samples of your own, and a buffer
  const own = audio.sound(new Float32Array(22050), { name: 'own' }); own.play();
  assertEqual(own.duration + ' ' + ctx.sources().at(-1).buffer.sampleRate, '0.5 44100');
  // the log
  assert(audio.heard('coin') === 5 && audio.heard('own') === 1 && audio.played.at(-1).name === 'own' && audio.played[0].bus === 'sfx', 'what was asked for is kept: ' + audio.heard('coin'));
  audio.clearLog(); assertEqual(audio.played.length, 0);
  audio.stopAll(); assert(!few.playing && !coin.playing);
});

t('AUD4: buses and the master have a volume and a mute; pause stops time; where the ears are follows a camera', async () => {
  const ctx = fakeContext(), audio = A.createAudio({ context: ctx, buses: ['sfx', 'music', 'voice'] });
  audio.sound(A.sfx.blip()).play();
  const gains = ctx.made.filter((n) => n.kind === 'gain'), master = gains[0];
  assertEqual(gains.length, 5, 'a master, three buses, one voice');
  audio.volume = 0.5; assertEqual(master.gain.value, 0.5);
  audio.muted = true; assertEqual(master.gain.value, 0); assertEqual(audio.volume, 0.5, 'muting keeps the volume');
  audio.muted = false; assertEqual(master.gain.value, 0.5);
  const music = audio.bus('music'); music.volume = 0.25;
  assertEqual(gains[2].gain.value + ' ' + audio.bus('music').volume, '0.25 0.25');
  music.muted = true; assertEqual(gains[2].gain.value, 0); music.muted = false; assertEqual(gains[2].gain.value, 0.25);
  audio.bus('ui').volume = 0.3; audio.sound(A.sfx.blip(), { bus: 'ui' }).play();
  const ui = ctx.made.filter((n) => n.kind === 'gain').find((g) => g.gain.value === 0.3 && g.to[0] === master);
  assert(ui && ctx.sources().at(-1).to[0].to[0] === ui, 'a bus not named at the start is made when first used');
  audio.volume = 9; assertEqual(audio.volume, 4, 'held within reason');
  // state
  const seen = []; const off = audio.onState((s) => seen.push(s));
  assertEqual(audio.state, 'running');
  audio.pause(); assertEqual(audio.state + ' ' + ctx.state, 'paused suspended');
  audio.resume(); await Promise.resolve(); assertEqual(audio.state + ' ' + ctx.state, 'running running');
  assert(seen.includes('paused') && seen.at(-1) === 'running', 'and those who listen hear of it: ' + seen); off();
  // the ears
  audio.listener.set([1, 2, 3], [0, 0, 1]);
  assertEqual([ctx.listener.positionX.value, ctx.listener.positionY.value, ctx.listener.positionZ.value, ctx.listener.forwardZ.value].join(), '1,2,3,1');
  // a camera at (0, 5, 10) looking down -z, as @clarity-js/gl has it: `view` takes the world to the eye
  audio.listener.follow({ position: [0, 5, 10], view: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -5, -10, 1] });
  assertEqual([ctx.listener.positionY.value, ctx.listener.positionZ.value, ctx.listener.forwardX.value, ctx.listener.forwardZ.value, ctx.listener.upY.value].join(), '5,10,0,-1,1');
  // the ears can be placed before there is any sound: they are put there when there is
  const ctx2 = fakeContext(), later = A.createAudio({ context: ctx2 });
  later.listener.set([7, 8, 9]); assertEqual(ctx2.listener.positionX.value, 0);
  later.sound(A.sfx.blip()).play(); assertEqual(ctx2.listener.positionX.value, 7);
});

t('AUD5: a file loads in the background and can be asked for before it lands; music is one piece at a time, fading in as the other fades out, and goes on from where it was paused', async () => {
  const ctx = fakeContext(), audio = A.createAudio({ context: ctx });
  const was = globalThis.fetch, asked = [];
  let release; const gate = new Promise((r) => { release = r; });
  globalThis.fetch = async (url) => { asked.push(url); await gate; return { ok: !/missing/.test(url), status: /missing/.test(url) ? 404 : 200, arrayBuffer: async () => new ArrayBuffer(8) }; };
  const errors = [], err = console.error; console.error = (m) => errors.push(String(m));
  try {
    const jump = audio.sound('/sfx/jump.ogg');
    assertEqual(jump.name + ' ' + jump.loaded + ' ' + jump.duration + ' ' + asked.join(), 'jump false 0 /sfx/jump.ogg', 'named after its file; it loads at once');
    jump.play();                                        // asked for before it has landed
    assertEqual(ctx.sources().length, 0);
    const gone = audio.sound('/sfx/missing.ogg');
    release(); await jump.ready; await Promise.resolve(); await Promise.resolve();
    assert(jump.loaded && jump.duration === 2 && ctx.decoded >= 1, 'unpacked');
    assertEqual(ctx.sources().length, 1, 'and the play that was waiting for it is heard');
    await gone.ready.catch(() => {}); await Promise.resolve();
    assert(errors.some((e) => /missing\.ogg: 404/.test(e)) && gone.play().playing === false, 'a file that is not there says so once and is silent');
    const loaded = await audio.load('/sfx/land.ogg'); assert(loaded.loaded && loaded.name === 'land', 'load() waits for it');

    // music
    const theme = audio.music(A.tune('C4 E4 G4', { step: 0.5 }), { name: 'theme', volume: 0.6 }), boss = audio.music(A.tune('C3 C3', { step: 0.5 }), { name: 'boss' });
    ctx.currentTime = 10;
    theme.play({ fade: 2 });
    const t1 = ctx.sources().at(-1), g1 = t1.to[0];
    assert(theme.playing && t1.loop && chain(t1) === 'source > gain > gain > gain > destination', 'it loops, on the music bus');
    assertEqual(JSON.stringify(g1.gain.events), JSON.stringify([['set', 0, 10], ['ramp', 0.6, 12]]), 'brought in over two seconds, to its own volume');
    theme.play(); assertEqual(ctx.sources().at(-1), t1, 'asked to play while it plays: nothing new');
    ctx.currentTime = 20;
    boss.play({ fade: 1 });
    assert(!theme.playing && boss.playing && near(t1.stopped, 21), 'another piece: the first goes out over the same second');
    assert(g1.gain.events.at(-1)[0] === 'target' && g1.gain.events.at(-1)[1] === 0);
    // pause remembers where
    ctx.currentTime = 20.7; boss.pause(); assert(!boss.playing);
    ctx.currentTime = 30; boss.play();
    assert(near(ctx.sources().at(-1).started[1], 0.7), 'it goes on from where it was: ' + ctx.sources().at(-1).started);
    boss.stop(); ctx.currentTime = 31; boss.play(); assertEqual(ctx.sources().at(-1).started[1], 0, 'after stop it starts over');
    boss.volume = 0.2; assert(near(ctx.sources().at(-1).to[0].gain.value, 0.2));
  } finally { globalThis.fetch = was; console.error = err; }
});

t('AUD6: until the page is touched a context of our own waits: an effect asked for long before is let go unheard, one asked for in the click itself is heard, music waits and plays; where there is no Web Audio everything is silent and nothing breaks', async () => {
  const had = { AC: globalThis.AudioContext, add: globalThis.addEventListener, remove: globalThis.removeEventListener, now: Date.now };
  const made = [], handlers = {};
  let wall = 1000; Date.now = () => wall;
  globalThis.AudioContext = function () { const c = fakeContext({ state: 'suspended' }); c.resume = () => { c.resumes = (c.resumes || 0) + 1; if (globalThis.__allow) { c.state = 'running'; c.onstatechange?.(); return Promise.resolve(); } return new Promise(() => {}); }; made.push(c); return c; };
  globalThis.addEventListener = (type, fn) => { handlers[type] = fn; }; globalThis.removeEventListener = (type) => { delete handlers[type]; };
  try {
    const audio = A.createAudio();
    assertEqual(audio.state + ' ' + made.length, 'waiting 0', 'no context until something is played');
    const coin = audio.sound(A.sfx.coin()), theme = audio.music(A.tune('C4 E4'), { name: 'theme' });
    assertEqual(made.length, 0, 'making sounds makes no context either');
    const old = coin.play();
    const ctx = made[0];
    assertEqual(made.length + ' ' + audio.state, '1 waiting', 'the first play makes it; it waits for a touch');
    assert(typeof handlers.pointerdown === 'function' && typeof handlers.keydown === 'function', 'and the page is listened to for its first touch');
    wall += 100; theme.play();
    assertEqual(audio.heard('coin') + ' ' + audio.heard('theme'), '1 1', 'the log keeps what was asked for, heard or not');
    // five seconds later, the touch; a sound is asked for in the same handler
    wall += 5000; globalThis.__allow = true; handlers.pointerdown();
    const fresh = coin.play();
    await Promise.resolve(); await Promise.resolve();
    assertEqual(audio.state, 'running');
    const [first, music, last] = ctx.sources();
    assert(!old.playing && first.to[0].gain.value === 0 && first.stopped !== null, 'the effect asked for five seconds before is let go unheard (it would have come out now, with every other one)');
    assert(theme.playing && music.stopped === null && music.loop, 'the music that was waiting plays');
    assert(fresh.playing && last.stopped === null && last.to[0].gain.value > 0, 'the effect asked for in the click that let sound through is heard');
    handlers.pointerdown?.(); assert(!handlers.pointerdown && !handlers.keydown, 'once sound runs, the page is no longer listened to');
    ctx.currentTime = 1; coin.play(); assertEqual(ctx.sources().length, 4);
    audio.dispose(); assertEqual(ctx.state, 'closed');
  } finally { globalThis.AudioContext = had.AC; globalThis.addEventListener = had.add; globalThis.removeEventListener = had.remove; Date.now = had.now; delete globalThis.__allow; }
  // no Web Audio at all
  const AC = globalThis.AudioContext; globalThis.AudioContext = undefined;
  try {
    const mute = A.createAudio(), v = mute.sound(A.sfx.jump()).play({ position: [1, 2, 3] });
    assertEqual(mute.state + ' ' + v.playing + ' ' + mute.heard('jump'), 'off false 1');
    v.stop(); v.volume = 0.5; mute.music(A.tune('C4')).play({ fade: 1 }).pause().stop(); mute.listener.set([1, 2, 3]); mute.pause().resume(); mute.volume = 0.5; mute.bus('sfx').muted = true; mute.stopAll(); mute.dispose();
    assertEqual(await mute.unlock(), 'off');
  } finally { globalThis.AudioContext = AC; }
});

t('AUD7: the package says what it is: every export is typed and nothing is typed that is not there; it has no dependencies and touches nothing when imported', async () => {
  const fs = await import('node:fs'), root = path.resolve(HERE, '../../packages/clarity-audio');
  const dts = fs.readFileSync(path.join(root, 'index.d.ts'), 'utf8'), pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const typed = new Set([...dts.matchAll(/^export (?:declare )?(?:function|const|class) (\w+)/gm)].map((m) => m[1])), real = new Set(Object.keys(A));
  assertEqual([...real].filter((k) => !typed.has(k)).join(), '', 'exported but not typed');
  assertEqual([...typed].filter((k) => !real.has(k)).join(), '', 'typed but not exported');
  assert(!pkg.dependencies && !pkg.peerDependencies && pkg.sideEffects === false && pkg.exports['.'].types === './index.d.ts' && pkg.files.includes('src/'), 'no dependencies; importing it does nothing');
  assertEqual(A.audio.context, null, 'the page\'s sound system has made nothing yet');
  for (const f of ['README.md', 'LICENSE', 'src/index.js', 'src/audio.js', 'src/synth.js']) assert(fs.existsSync(path.join(root, f)), f + ' is in the package');
});

export const audioTests = tests;
