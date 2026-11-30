/**
 * 0.14 in the core: recording and replay (src/replay.js), golden frames (src/golden.js), input
 * that can be listened to and fed, and hot reload that re-mounts an edited component with its
 * state. A game recorded with real keys on a real clock and replayed in a browser, and a golden
 * frame from a real GPU context, are in tests/e2e (the replay bench).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, load, container, flush, SRC, RUNTIME_URL } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const mod = (name) => import(pathToFileURL(path.join(SRC, name)).href);

// rain fills the can, a plant costs one can: chance, time and actions, all three
const garden = (K) => ({ seed = 1 } = {}) => K.createSim({
  seed,
  setup: ({ rng }) => ({ water: 3, plants: [], rain: rng.range(1, 3) }),
  step(s, dt, { rng }) { s.rain -= dt; if (s.rain <= 0) { s.water++; s.rain = rng.range(1, 3); } for (const p of s.plants) p.size = Math.min(1, p.size + dt * rng.range(0.1, 0.3)); },
  actions: { plant(s, ctx, x) { if (s.water > 0) { s.water--; s.plants.push({ x, size: 0 }); } } },
  report: (s) => ({ water: s.water, plants: s.plants.map((p) => [p.x, p.size]) }),
});

t('REC1: recordSim keeps the seed, every step and every action; replaySim takes a new simulation through the same run, to the last digit', async () => {
  const K = await mod('sim.js'), R = await mod('replay.js'), make = garden(K);
  const sim = make({ seed: 42 }), rec = R.recordSim(sim);
  // uneven steps, as a screen gives them, and actions at odd moments (one through its own method, one through act())
  const dts = [0.016, 0.0171, 0.0166, 0.033, 0.0158];
  for (let i = 0; i < 400; i++) { if (i === 3) sim.plant(1.5); if (i === 120) sim.act('plant', -2); if (i === 399) sim.plant(7); sim.step(dts[i % 5]); }
  sim.plant(9);                                             // after the last step
  assertEqual(rec.frames, 400);
  const tape = JSON.parse(JSON.stringify(rec.stop()));       // a tape is plain data: it goes through JSON
  assertEqual([tape.v, tape.kind, tape.seed, tape.end.frames].join(), '1,sim,42,400');
  assertEqual(tape.events.map((e) => e[0] + ':' + e[2] + '(' + e[3] + ')').join(' '), '3:plant(1.5) 120:plant(-2) 399:plant(7) 400:plant(9)', 'each action with the frame it came before');
  assert(tape.frames.length % 2 === 0 && tape.frames.length <= 800, 'frames are kept as [length, count] runs');
  const again = R.replaySim(make, tape);
  assertEqual(JSON.stringify(again.report()), JSON.stringify(sim.report()), 'the replay reports what the game reported');
  assertEqual(again.rng.state, sim.rng.state, 'and its chance stands where the game\'s stood');
  // once stopped, the simulation is its own again
  sim.step(0.5); sim.plant(3);
  assertEqual(rec.frames, 400, 'nothing more is recorded after stop()');
  // part of the way: the middle of a run can be looked at
  const half = R.replaySim(make, tape, { frames: 200 });
  assertEqual(half.steps, 200); assertEqual(half.report().plants.length, 2, 'two of the four plants were in by then');
  // fixed steps fold into one run
  const even = make({ seed: 1 }), r2 = R.recordSim(even);
  for (let i = 0; i < 600; i++) even.step(1 / 60);
  assertEqual(JSON.stringify(r2.stop().frames), JSON.stringify([1 / 60, 600]), 'six hundred equal frames are two numbers');
});

t('REC2: a replay that ends somewhere else says so; a recording begun part-way starts from that moment', async () => {
  const K = await mod('sim.js'), R = await mod('replay.js'), make = garden(K);
  const sim = make({ seed: 5 }), rec = R.recordSim(sim);
  for (let i = 0; i < 100; i++) { if (i === 10) sim.plant(1); sim.step(1 / 60); }
  const tape = rec.stop();
  // rules that draw from Math.random() are not the same game twice
  const loose = ({ seed }) => K.createSim({ seed, setup: () => ({ n: 0 }), step(s) { s.n += Math.random(); }, actions: { plant() {} }, report: (s) => ({ n: s.n }) });
  const s2 = loose({ seed: 5 }), r2 = R.recordSim(s2); for (let i = 0; i < 20; i++) s2.step(1 / 60);
  let said = ''; try { R.replaySim(loose, r2.stop()); } catch (e) { said = e.message; }
  assert(/did not end where the recording did/.test(said) && /Math\.random/.test(said), 'it names the usual cause: ' + said);
  assertEqual(R.replaySim(loose, R.recordSim(loose({ seed: 1 })).stop(), { verify: false }).steps, 0, 'verify: false does not check');
  // a different seed is a different game, and is caught the same way
  said = ''; try { R.replaySim(make, { ...tape, seed: 6 }); } catch (e) { said = e.message; }
  assert(/did not end/.test(said), 'the wrong seed does not pass for the right one');
  // begun in the middle: the tape carries the moment it began in
  const live = make({ seed: 9 }); for (let i = 0; i < 50; i++) live.step(1 / 60); live.plant(4);
  const mid = R.recordSim(live); for (let i = 0; i < 50; i++) live.step(1 / 60);
  const t2 = JSON.parse(JSON.stringify(mid.stop()));
  assert(t2.from && t2.from.steps === 50, 'the snapshot is on the tape');
  assertEqual(JSON.stringify(R.replaySim(make, t2).report()), JSON.stringify(live.report()), 'and the replay starts from it');
  said = ''; try { R.recordSim({ step() {} }); } catch (e) { said = e.message; }
  assert(/step\(dt\) and act/.test(said), 'what recordSim needs: ' + said);
  said = ''; try { R.replaySim(make, { kind: 'page' }); } catch (e) { said = e.message; }
  assert(/recordSim/.test(said), 'a page tape is not a sim tape');
  assertEqual(R.checksum({ a: 1 }) === R.checksum({ a: 1 }) && R.checksum({ a: 1 }) !== R.checksum({ a: 2 }), true, 'checksum: the same for the same, different for different');
});

t('REC3: input can be listened to and fed: press() and release() are real presses; a muted input hears only what it is fed', async () => {
  const kit = await glForTests(), input = kit.IN.createInput(), heard = [];
  const stop = input.listen((kind, ...data) => heard.push([kind, ...data]));
  let boosts = 0; input.onPress('Space', () => boosts++);
  const ax = input.axis('x');
  input.press('ArrowRight'); input.press('ArrowRight');
  assertEqual(ax.get(), 1, 'press() moves the axis like a key'); assertEqual(heard.length, 1, 'and holding it is one change, not two');
  input.press(' '); input.release(' ');
  assertEqual(boosts, 1, 'onPress handlers run for a press that was fed');
  input.release('ArrowRight');
  assertEqual(JSON.stringify(heard), JSON.stringify([['key', 'ArrowRight', 1], ['key', 'Space', 1], ['key', 'Space', 0], ['key', 'ArrowRight', 0]]), 'every change, by its code');
  window.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
  assertEqual(JSON.stringify(heard[4]), JSON.stringify(['key', 'KeyA', 1]), 'a real key is heard the same way');
  input.feed('pointer', { x: 0.5, y: -0.25, down: true, type: 'touch' }); input.feed('stick', { x: 1, y: 0, active: true });
  assertEqual(input.pointer.get().x + ':' + input.stick.get().active + ':' + heard.length, '0.5:true:7', 'pointer and stick');
  input.feed('key', 'KeyA', 0); assertEqual(ax.get(), 1, 'the stick still steers');
  input.feed('stick', { x: 0, y: 0, active: false });
  // muted: the devices are not heard, what is fed still is
  input.mute(true);
  window.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'ArrowLeft', bubbles: true }));
  assertEqual(ax.get(), 0, 'a real key while a replay plays changes nothing');
  input.feed('key', 'ArrowLeft', 1); assertEqual(ax.get(), -1, 'the tape does');
  input.mute(false); input.releaseAll();
  const n = heard.length; stop(); input.press('KeyD');
  assertEqual(heard.length, n, 'listen() returns the way to stop');
  input.dispose();
});

t('REC4: recordPage keeps every frame of the clock and every change of input; replayPage steps the clock through them again', async () => {
  const kit = await glForTests(), R = await mod('replay.js'), K = await mod('sim.js'), clock = kit.GL.clock;
  const play = (drive) => {
    kit.GL._resetClock(); clock.pause();
    const input = kit.IN.createInput(), rng = K.createRng(3), steer = input.axis('x');
    const s = { x: 0, boosts: 0, drift: 0, started: false };
    input.onPress('Space', () => s.boosts++);
    kit.GL.frame((dt, elapsed) => { s.x += steer.get() * (1 + s.boosts) * dt; s.drift += rng.range(-1, 1) * dt * Math.sin(elapsed); });
    const out = drive(input, s);
    return Promise.resolve(out).then((tape) => { input.dispose(); return { s, tape, t: clock.elapsed, rng: rng.state }; });
  };
  const dts = [0.0166, 0.0167, 0.0171, 0.0333, 0.016];
  const first = await play((input, s) => {
    const rec = R.recordPage({ input, seed: 3 });
    for (let i = 0; i < 300; i++) {
      if (i === 5) input.press('ArrowRight'); if (i === 40) { input.press('Space'); input.release('Space'); }
      if (i === 90) { rec.note('start', 'hard'); s.started = 'hard'; }
      if (i === 150) { input.release('ArrowRight'); input.press('KeyA'); } if (i === 280) input.release('KeyA');
      clock.step(dts[i % 5]);
    }
    assertEqual(rec.frames, 300);
    return rec.stop();
  });
  const tape = JSON.parse(JSON.stringify(first.tape));
  assertEqual([tape.kind, tape.seed, tape.start, tape.end.frames].join(), 'page,3,0,300');
  assertEqual(tape.events.map((e) => e[0] + ':' + e.slice(1).join('/')).join(' '), '5:key/ArrowRight/1 40:key/Space/1 40:key/Space/0 90:start/hard 150:key/ArrowRight/0 150:key/KeyA/1 280:key/KeyA/0');
  assert(first.s.x !== 0 && first.s.boosts === 1, 'the game was played: ' + JSON.stringify(first.s));
  // a fresh page: the tape alone drives it
  const again = await play(async (input, s) => {
    let frames = 0;
    const n = await R.replayPage(tape, { input, speed: 0, on: { start: (how) => { s.started = how; } }, onFrame: () => frames++ });
    assertEqual(n + ':' + frames, '300:300'); assertEqual(clock.paused, true, 'the clock is left paused');
    return null;
  });
  assertEqual(JSON.stringify(again.s), JSON.stringify(first.s), 'the same state to the last digit, the press and your own note included');
  assertEqual(again.t + ':' + again.rng, first.t + ':' + first.rng, 'the same time on the clock and the same place in the chance');
  // part of it
  const part = await play(async (input) => { await R.replayPage(tape, { input, speed: 0, frames: 100 }); return null; });
  assert(part.s.x > 0 && part.s.x < first.s.x + 10 && part.s.started === false, 'a hundred frames in: ' + JSON.stringify(part.s));
  let said = ''; try { R.replayPage({ kind: 'sim' }); } catch (e) { said = e.message; }
  assert(/recordPage/.test(said), 'a sim tape is not a page tape');
  clock.elapsed = 12.5; assertEqual(clock.elapsed, 12.5, 'the clock can be set: a replay starts where its recording did');
  kit.GL._resetClock();
});

t('GOLD1: compareFrames counts what differs; the PNG a frame is kept in comes back byte for byte; matchGolden writes, passes, fails and shows why', async () => {
  const G = await mod('golden.js'), w = 37, h = 21, data = new Uint8Array(w * h * 4);
  for (let i = 0; i < data.length; i++) data[i] = (i * 7 + (i >> 3) * 13) & 255;
  const frame = { width: w, height: h, data };
  const same = G.compareFrames(frame, { width: w, height: h, data: data.slice() });
  assertEqual([same.pass, same.different, same.max, same.message].join(), 'true,0,0,the frames match');
  const off = data.slice(); off[40] += 30; off[41] += 3; off[800] -= 5;
  let r = G.compareFrames(frame, { width: w, height: h, data: off });
  assertEqual([r.pass, r.different, r.max].join(), 'false,2,30', 'two pixels differ, by thirty at most');
  assert(/2 of 777 pixels differ by more than 0/.test(r.message), r.message);
  assertEqual(G.compareFrames(frame, { width: w, height: h, data: off }, { threshold: 8 }).different, 1, 'threshold: small differences do not count');
  assertEqual(G.compareFrames(frame, { width: w, height: h, data: off }, { tolerance: 0.01 }).pass, true, 'tolerance: a share of the pixels may differ');
  assertEqual(G.compareFrames(frame, { width: w, height: h + 1, data }).pass, false, 'another size never matches');
  const d = G.compareFrames(frame, { width: w, height: h, data: off }, { diff: true }).diff;
  assertEqual([d.width, d.data[40], d.data[41], d.data[44] === d.data[45]].join(), '37,255,0,true', 'the diff frame: red where they differ, grey elsewhere');
  // PNG
  const png = await G.encodePNG(frame), back = await G.decodePNG(png);
  assertEqual(Buffer.from(png.subarray(1, 4)).toString(), 'PNG'); assertEqual(back.width + 'x' + back.height, '37x21');
  assertEqual(Buffer.compare(Buffer.from(back.data), Buffer.from(data)), 0, 'every byte comes back');
  let said = ''; try { await G.decodePNG(new Uint8Array(64)); } catch (e) { said = e.message; }
  assert(/not a PNG/.test(said));
  // on disk
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-golden-')), file = path.join(dir, 'deep', 'scene.png');
  try {
    r = await G.matchGolden(file, frame);
    assert(r.pass && r.created && fs.existsSync(file), 'no picture yet: this one is kept');
    r = await G.matchGolden(file, { width: w, height: h, data: Buffer.from(data).toString('base64') });
    assert(r.pass && !r.created, 'the same frame, as base64 text from a page, matches');
    r = await G.matchGolden(file, { width: w, height: h, data: off });
    assert(!r.pass && /scene\.png: 2 of 777/.test(r.message) && fs.existsSync(r.actual) && fs.existsSync(r.diff), 'a different one fails and leaves .actual.png and .diff.png: ' + r.message);
    r = await G.matchGolden(file, { width: w, height: h, data: off }, { threshold: 30 });
    assert(r.pass && !fs.existsSync(path.join(dir, 'deep', 'scene.actual.png')), 'within the threshold it passes, and the leftovers are cleared');
    r = await G.matchGolden(file, { width: w, height: h, data: off }, { update: true });
    assert(r.created, 'update: the new picture is the golden one');
    assertEqual((await G.matchGolden(file, { width: w, height: h, data: off })).pass, true);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('GOLD2: readFrame reads the picture a scene draws, top row first; packFrame makes it text', async () => {
  const kit = await glForTests(), G = kit.G;
  const m = await kit.mountWith(`component App() { render { <Scene onCreated={ globalThis.__created }><Mesh /></Scene> } }`);
  const api = m.api(); m.step();
  const before = api.renders, gl = api.renderer.gl, w = api.renderer.width, h = api.renderer.height;
  gl.readPixels = (x, y, rw, rh, f, ty, out) => { for (let row = 0; row < rh; row++) out.fill(row, row * rw * 4, (row + 1) * rw * 4); };   // each row holds its own number, bottom first as WebGL gives them
  const frame = G.readFrame(api);
  assertEqual(api.renders, before + 1, 'a picture is drawn for it'); assertEqual(frame.width + 'x' + frame.height, w + 'x' + h);
  assertEqual(frame.data[0] + ':' + frame.data[frame.data.length - 1], ((h - 1) & 255) + ':0', 'rows are turned over: the top of the picture comes first');
  const packed = G.packFrame(frame);
  assertEqual(typeof packed.data, 'string'); assertEqual(Buffer.compare(Buffer.from(packed.data, 'base64'), Buffer.from(frame.data)), 0, 'base64 of the same bytes');
  m.unmount();
});

t('HMR1: the dev build tells the plugin what is mounted and leaves each component\'s state where it can be found; a production build does neither', async () => {
  const { compile } = await mod('index.js');
  const src = `component Counter() {\n  state n = 0\n  state label = "x"\n  computed twice = n * 2\n  render { <p>{ n }</p> }\n}`;
  const dev = compile(src, { filename: 'Counter.clarity', hmr: true }).code, prod = compile(src, { filename: 'Counter.clarity' }).code;
  assert(/__clarity_state__ = \{ component: 'Counter', state: \{ n, label \} \}/.test(dev), 'dev: the state signals, by name (not the computeds)');
  assert(!prod.includes('__clarity_state__'), 'production: nothing');
  // mount() reports to the registry when there is one
  const R = await import(RUNTIME_URL), roots = new Set();
  globalThis.__clarity_hmr__ = { roots };
  try {
    const { mod: m } = await load(src), app = container(), props = { a: 1 };
    const unmount = R.mount(m.default, app, props);
    const [root] = roots;
    assert(roots.size === 1 && root.ComponentFn === m.default && root.container === app && root.props === props && typeof root.unmount === 'function', 'what was mounted, where, with what, and how to take it down');
    root.unmount(); assertEqual(app.children.length, 0, 'its unmount is the real one');
    unmount();
  } finally { delete globalThis.__clarity_hmr__; }
  const app = container(); R.mount((await load(src)).mod.default, app)();    // no registry: nothing happens, nothing throws
});

t('HMR2: the Vite plugin turns .glsl / .vert / .frag files into text, and in dev lets a shader module accept its own edits', async () => {
  const plugin = (await mod('vite-plugin.js')).default;
  const make = async (command, resolves = true, opts = {}) => {
    const p = plugin(opts);
    p.configResolved({ root: process.cwd(), command, isProduction: command === 'build' });
    const ctx = { resolve: async () => (resolves ? { id: '/x/hot.js' } : null) };
    return (source, id) => p.transform.call(ctx, source, id);
  };
  const frag = 'out vec4 o;\nvoid main() { o = vec4(1.0); }\n', js = 'export const FIRE = /* glsl */`void main() {}`;\n';
  let tr = await make('build');
  let out = await tr(frag, '/app/fire.frag');
  assertEqual(out.code.trim(), 'export default ' + JSON.stringify(frag) + ';', 'build: the file is its text, and nothing else');
  assertEqual(await tr(js, '/app/glsl.js'), null, 'build: a JS module is left as it is');
  tr = await make('serve');
  out = await tr(frag, '/app/fire.frag?import');
  assert(out.code.startsWith('export default ') && /import \{ hotShaders as __clarity_hot \} from "@clarity-js\/gl\/hot"/.test(out.code) && out.code.includes('import.meta.hot.accept('), 'dev: the text, and it accepts its own updates');
  assert(out.code.includes('hotShaders') && out.code.includes('"/app/fire.frag"') && out.code.includes('import.meta.hot.invalidate()'), 'the old and new exports go to the swapper; anything it cannot take is passed on');
  out = await tr(js, '/app/glsl.js');
  assert(out.code.startsWith(js) && out.code.includes('import.meta.hot.accept('), 'dev: a module that marks its shaders with /* glsl */ keeps its code and gains the same ending');
  assertEqual(await tr('export const a = 1;\n', '/app/plain.js'), null, 'a module with no shaders is not touched');
  assertEqual(await tr(js, '/app/node_modules/x/glsl.js'), null, 'nor anything in node_modules');
  // dev also keeps where each shader is written, for tools that report a line of one (clarity gpu-check)
  const origin = (code) => { const m = /\(globalThis\.__clarityShaderSources \?\?= \[\]\)\.push\((.*)\);/.exec(code); return m ? JSON.stringify(new Function('return ' + m[1])()) : null; };
  assertEqual(origin((await tr(frag, '/app/fire.frag?import')).code), JSON.stringify({ file: '/app/fire.frag', parts: [[frag, 1]] }), 'a shader file: all of it, from its first line');
  assertEqual(origin((await tr('// two lines\n// above\n' + js, '/app/glsl.js')).code), JSON.stringify({ file: '/app/glsl.js', parts: [['void main() {}', 3]] }), 'a marked text: the line it begins on');
  tr = await make('serve', true, { hmr: false });
  out = await tr(js, '/app/glsl.js');
  assert(origin(out.code) !== null && !out.code.includes('import.meta.hot'), 'with hmr off the record is still kept, and nothing else is added');
  tr = await make('build');
  assertEqual(origin((await tr(frag, '/app/fire.frag')).code), null, 'a build carries none of it');
  tr = await make('serve', false);
  assertEqual(await tr(js, '/app/glsl.js'), null, 'a project that cannot find @clarity-js/gl/hot is left alone');
  assertEqual((await tr(frag, '/app/fire.frag')).code.includes('import.meta.hot'), false, 'and its shader files are still text');
  tr = await make('serve', true, { shaders: false });
  assertEqual(await tr(frag, '/app/fire.frag'), null, 'shaders: false switches all of it off');
  // components: the dev ending re-mounts roots and passes on what it cannot handle
  tr = await make('serve');
  out = tr('component A() { state n = 0\n render { <p>{ n }</p> } }', '/app/A.clarity');
  assert(out.code.includes('__clarity_state__') && out.code.includes('Clarity Stateful HMR') && out.code.includes('__clarity_hmr__') && out.code.includes('import.meta.hot.invalidate()'), 'a .clarity file in dev: state left to be found, roots swapped, children passed up');
});
