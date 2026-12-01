/**
 * A scene looked into by a tool (packages/clarity-gl/src/inspect.js, and what the lens, the
 * passes and the lights do with a tool's switch): the side that needs no GPU. What is listed and
 * what it is called, that a switch is a mark the renderer steps over and never a value written
 * over the page's, that a lens with its glow off does none of the glow's work, that a pass which
 * took meshes over gives them back, what a measurement draws and leaves behind, and what the
 * numbers say. The pictures, and both real backends, are scripts/check-devtools-3d.mjs.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { summary, difference } from '../../packages/clarity-gl/src/inspect.js';
import { _describeMeasurement, _formatMeasurement } from '../../src/devtools.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// a renderer that draws nothing and remembers what it was asked to
function recorder() {
  const log = [], targets = [];
  let current = null;
  return {
    log, targets, floatTargets: true,
    target(width, height, options = {}) { const tt = { width, height, options, texture: { of: targets.length }, depthTexture: options.depth === 'texture' ? { depthOf: targets.length } : null, dispose() { tt.gone = true; } }; targets.push(tt); return tt; },
    setTarget(tt = null) { current = tt; },
    clear() {},
    draw(geo, mat) { log.push({ mat, to: current }); },
    render(scene, camera, options = {}) { log.push({ scene, to: current, options }); },
  };
}
// frames that come when asked for, a sixtieth of a second apart (a measurement waits for the browser's)
function frames() {
  const was = globalThis.requestAnimationFrame;
  let now = 1000, count = 0;
  globalThis.requestAnimationFrame = (fn) => setTimeout(() => { count++; fn(now += 1000 / 60); }, 0);
  return { get count() { return count; }, stop() { if (was) globalThis.requestAnimationFrame = was; else delete globalThis.requestAnimationFrame; } };
}

t('SW1: a lens with its glow switched off does none of the glow\'s work, and a pass switched off is stepped over: the next one reads what the one before drew, and the last still draws to the screen', async () => {
  const { G } = await glForTests(), { createLens, lensPass } = G;
  const F = 'in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }';
  const r = recorder(), scene = { children: [] }, camera = { projection: new Float32Array(16) }, seen = [];
  const lens = createLens({ bloom: 0.6, samples: 0, passes: [lensPass(F, { name: 'a' }), lensPass(F, { name: 'b', update: (f) => seen.push(f.held) }), lensPass(F, { stage: 'screen', name: 's' })] })({ renderer: r, scene, camera });
  lens.setSize(64, 64);
  assertEqual(lens.passes.map((p) => `${p.name}:${p.kind}:${p.stage}`).join(), 'a:pass:light,b:pass:light,s:pass:screen', 'the lens says what its passes are');
  assert(lens.glow && lens.glow.kind === 'bloom' && lens.glow.off === false && lens.held === false, 'and that it glows');
  let rt = null;
  const draws = () => { r.log.length = 0; lens.render(0.016); rt = r.log.find((e) => e.scene).to; return r.log.filter((e) => !e.scene); };
  const all = draws(), toScreen = (list) => list.filter((e) => e.to === null).length;
  assertEqual(toScreen(all), 1, 'one draw reaches the screen');
  // the glow off: every draw of the glow is gone, and nothing else
  lens.glow.off = true;
  const noGlow = draws();
  assert(all.length - noGlow.length >= 4, `the glow's passes are not drawn: ${all.length} draws with it, ${noGlow.length} without`);
  assert(noGlow.every((e) => !/tBloom/.test(e.mat.fragment)), 'and the film curve drawn is one that reads no glow');
  assertEqual(toScreen(noGlow), 1);
  // a strength of 0 is not that: the work is still done
  lens.glow.off = false; lens.uniforms.bloom.value = 0;
  assertEqual(draws().length, all.length, 'a strength of 0 still draws every pass of the glow');
  lens.uniforms.bloom.value = 0.6;
  // a pass on light off: one draw less, and b reads what the scene drew
  lens.passes[0].off = true;
  const noA = draws();
  assertEqual(noA.length, all.length - 1);
  assert(noA[0].mat.uniforms.tColor.value === rt.texture, 'the next pass reads what the one before the switched-off one drew');
  // the only pass on the finished colours off: the film curve itself draws to the screen
  lens.passes[0].off = false; lens.passes[2].off = true;
  const noS = draws();
  assertEqual(noS.length, all.length - 1);
  assertEqual(toScreen(noS), 1, 'the screen is still drawn to, once');
  assert(noS[noS.length - 1].to === null && /tBloom/.test(noS[noS.length - 1].mat.fragment), 'by the film curve');
  // everything off, then on again: as it was
  lens.passes[0].off = lens.passes[1].off = true; lens.glow.off = true;
  const none = draws();
  assertEqual(`${none.length} ${toScreen(none)}`, '1 1', 'with everything off, the film curve alone');
  lens.passes[0].off = lens.passes[1].off = lens.passes[2].off = false; lens.glow.off = false;
  assertEqual(draws().map((e) => r.targets.indexOf(e.to)).join(), all.map((e) => r.targets.indexOf(e.to)).join(), 'on again, the same draws to the same pictures');
  // a held moment is told to the passes (one that remembers the last picture keeps what it remembers)
  seen.length = 0; lens.held = true; draws(); lens.held = false; draws();
  assertEqual(seen.join(), 'true,false');
  lens.dispose();
});

t('SW2: refraction switched off gives the glass back to the scene\'s own layer at once; on again it takes it over on its first picture and asks for another; six rounds leave every layer as it was', async () => {
  const { G } = await glForTests(), { glass, refraction, transparency, Node, Geometry, Camera, createLights, standard, box, normals } = G;
  const lights = createLights(), camera = new Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  const mesh = (name, mat) => { const n = new Node(new Geometry({ attributes: { position: { data: box(1, 1, 1) }, normal: { data: normals(box(1, 1, 1)) } } }), mat); n.name = name; return n; };
  const r = recorder(), scene = new Node();
  const pane = mesh('pane', glass(standard(lights, { color: '#101418', opacity: 0.2 }), { ior: 1.4 })), wall = mesh('wall', standard(lights, { color: '#ffffff' }));
  scene.add(wall, pane);
  let asked = 0;
  const pass = refraction()({ renderer: r, scene, invalidate: () => asked++ });
  pass.setSize(32, 32);
  assertEqual(pass.kind, 'refraction');
  const input = {}, out = {}, frame = { camera, depth: {} }, own = pane.material;
  pass.render(input, out, frame); pass.render(input, out, frame);
  const taken = pane.layers;
  assert((taken & 1) === 0 && taken !== 0 && asked === 1, 'taken over: off the scene\'s layer, on the pass\'s');
  for (let i = 0; i < 6; i++) {
    pass.rest();
    assertEqual(`${pane.layers} ${wall.layers}`, '1 1', `round ${i + 1}: given back at once`);
    assert(pane.material === own, 'as the material it is');
    const before = asked;
    pass.render(input, out, frame);
    assertEqual(`${pane.layers} ${asked - before}`, `${taken} 1`, `round ${i + 1}: taken over again on the first picture, and another picture asked for`);
    r.log.length = 0; pass.render(input, out, frame);
    assert(r.log.some((e) => e.scene && e.options.layers === taken), `round ${i + 1}: and drawn by the pass on the next`);
    assert(pane.material === own, 'its own material is put back after every picture');
  }
  pass.dispose();
  assertEqual(`${pane.layers} ${wall.layers}`, '1 1', 'disposed: given back');
  // the pass for see-through meshes has the same way out
  const sheer = mesh('sheer', standard(lights, { color: '#ff0000', opacity: 0.5 }));
  scene.add(sheer);
  const through = transparency()({ renderer: r, scene, camera, invalidate() {} });
  assertEqual(`${through.kind} ${typeof through.rest}`, 'transparency function');
  through.setSize?.(32, 32);
  through.render(input, out, frame); through.render(input, out, frame);
  through.rest();
  assertEqual(sheer.layers, 1, 'see-through meshes are given back too');
  through.dispose();
});

t('SW3: the numbers of a measurement: median, p95 and how many; the band two medians may differ by through chance is never less than the clock\'s own step; a difference inside it is not called real', async () => {
  assertEqual(summary([]), null);
  const s = summary([5, 1, 3, 2, 4, 100, 3, 3, 3, 3]);
  assertEqual(JSON.stringify([s.median, s.p95, s.p25, s.p75, s.n, s.grain]), JSON.stringify([3, 100, 3, 4, 10, 1]));
  const steady = (around, n = 180) => summary(Array.from({ length: n }, (_, i) => around + ((i * 7919) % 11 - 5) * 0.02));
  const far = difference(steady(8), steady(5));
  assert(far.real && Math.abs(far.ms - 3) < 0.05 && far.band < 0.5, 'three milliseconds apart with little noise: real: ' + JSON.stringify(far));
  const near = difference(steady(5.004), steady(5));
  assert(!near.real && Math.abs(near.ms) < near.band, 'four microseconds apart: inside the noise: ' + JSON.stringify(near));
  // a clock that only counts whole steps cannot tell less than a step
  const coarse = (v) => summary(Array.from({ length: 60 }, (_, i) => (i % 2 ? v : v + 0.1)));
  const stepped = difference(coarse(1.05), coarse(1));
  assert(stepped.band >= 0.0999 && !stepped.real, 'the band is at least the clock\'s step: ' + JSON.stringify(stepped));
  // what a browser's clock really hands back: steps of a tenth of a millisecond, with the arithmetic's dust on them
  const dusty = (v) => summary(Array.from({ length: 180 }, (_, i) => v + (i % 3) * 0.1 + ((i * 31) % 7) * 2.4e-7));
  const one = difference(dusty(0.5), dusty(0.4));
  assert(Math.abs(one.band - 0.1) < 1e-5 && !one.real, 'a difference of one step of the clock is not outside it, whatever dust is on the numbers: ' + JSON.stringify(one));
  assertEqual(difference(null, s), null);
});

const LAMPS = `
  component App() {
    state power = 2
    state wide = 3
    const lens = createLens({ bloom: 0.5, samples: 0, passes: [ambientOcclusion(), ambientOcclusion({ only: true }), lensPass("in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }", { name: "tint" })] })
    const dial = createQuality({ auto: true, fps: 0.01 })
    render {
      <div style="width:200px;height:100px">
        <Scene effects={ lens } quality={ dial } onCreated={ (a) => { globalThis.__created(a); globalThis.__page = { power: (v) => { power = v }, wide: (v) => { wide = v } } } }>
          <HemisphereLight intensity={ 0.5 } />
          <PointLight name="lamp" intensity={ power } position={ [0, 2, 0] } />
          <PointLight intensity={ 1 } position={ [1, 2, 0] } />
          <PointLight intensity={ 1 } position={ [2, 2, 0] } />
          <AreaLight name="oven" intensity={ wide } position={ [0, 3, 0] } />
          <AreaLight intensity={ 5 } position={ [2, 3, 0] } />
          <Mesh name="thing" />
        </Scene>
      </div>
    }
  }`;

t('SW4: scene.inspect() lists what the scene draws with and calls each thing something; a switch is a mark the renderer steps over: what the page sets meanwhile is kept, and shines when the switch is let go', async () => {
  const { mountWith } = await glForTests();
  const m = await mountWith(LAMPS, {}, 'AreaLight, createLens, ambientOcclusion, lensPass, createQuality');
  try {
    const api = m.api(), u = api.lights.uniforms, light = (i) => Array.from(u.uPointLight.value.slice(i * 4, i * 4 + 3)).map((v) => +v.toFixed(3)).join(), area = (i) => Array.from(u.uAreaLight.value.slice(i * 4, i * 4 + 3)).map((v) => +v.toFixed(2)).join(), areaOn = (i) => u.uAreaAt.value[i * 4 + 3];
    m.step();
    assertEqual(typeof api.inspect, 'function');
    const before = api.renders;
    const tools = await api.inspect();
    assert(tools && (await api.inspect()) === tools, 'the same tools every time they are asked for');
    assertEqual(api.renders, before, 'asking draws nothing');
    const parts = tools.parts(), by = (label) => { const p = tools.parts().find((x) => x.label === label); if (!p) throw new Error('no ' + label + ' in ' + tools.parts().map((x) => x.label).join()); return p; };
    assertEqual(parts.map((p) => p.label).join(), 'bloom,ambient occlusion 1,ambient occlusion 2,tint,sky light,lamp,point light 2,point light 3,oven,area light 2');
    assertEqual(parts.map((p) => p.group[0]).join(''), 'eeeellllll');
    assertEqual(by('lamp').detail + ' | ' + by('oven').detail + ' | ' + by('tint').detail + ' | ' + by('bloom').detail, "point light · intensity 2 | area light · intensity 3 | the page's own pass | strength 0.5");
    assert(parts.every((p) => p.on && p.can && !p.idle), 'all on, all with a switch, none dark');
    assertEqual(tools.parts().map((p) => p.id).join(), parts.map((p) => p.id).join(), 'asked again: the same ids');
    // a lamp off: the renderer gets no light from it, and the next lamp moves up; the page's number is not touched
    assertEqual(`${light(0)} | ${light(1)}`, '2,2,2 | 1,1,1');
    const asked = api.renders;
    assertEqual(tools.set(by('lamp').id, false), true);
    m.step();
    assert(api.renders > asked && api.why.some((w) => /devtools: lamp off/.test(w)), 'a picture was asked for, and the scene says who asked: ' + api.why);
    assertEqual(`${light(0)} | ${light(1)} | ${light(2)}`, '1,1,1 | 1,1,1 | 0,0,0', 'two lamps shine');
    assertEqual(tools.set(by('lamp').id, false), false, 'off twice is nothing');
    globalThis.__page.power(4); await flush(); m.step();
    assertEqual(by('lamp').on + ' ' + by('lamp').detail, 'false point light · intensity 4', 'the page turned it up while it was off here: the tool sees the page\'s 4');
    assertEqual(light(0), '1,1,1', 'and it is still dark');
    tools.set(by('lamp').id, true); m.step();
    assertEqual(`${light(0)} | ${light(1)}`, '4,4,4 | 1,1,1', 'let go, it shines with the 4 the page set, not the 2 it had');
    // an area light: one of the two
    assertEqual(`${area(0)} ${areaOn(0)} | ${area(1)} ${areaOn(1)}`, '3,3,3 1 | 5,5,5 1');
    tools.set(by('oven').id, false); m.step();
    assertEqual(`${areaOn(0)} ${areaOn(1)} ${area(1)}`, '0 1 5,5,5', 'the oven is dark, the other is as it was');
    globalThis.__page.wide(7); await flush(); m.step();
    assertEqual(`${areaOn(0)} ${by('oven').detail}`, '0 area light · intensity 7');
    tools.set(by('oven').id, true); m.step();
    assertEqual(`${area(0)} ${areaOn(0)}`, '7,7,7 1', 'let go, with the page\'s 7');
    // effects: a mark on the pass, and on the glow
    tools.set(by('ambient occlusion 2').id, false); tools.set(by('bloom').id, false);
    assertEqual(api.effects.passes.map((p) => !!p.off).join() + ' ' + api.effects.glow.off, 'false,true,false true', 'the second of two passes of one kind, and the glow');
    assertEqual(tools.clear(), 2); assertEqual(tools.clear(), 0);
    assert(tools.parts().every((p) => p.on), 'clear() lets all of them go');
    // what the page has dark itself is said, and is not the tool's doing
    globalThis.__page.power(0); await flush(); m.step();
    assertEqual(by('lamp').on + ' ' + by('lamp').idle, 'true the page has its intensity at 0');
    api.effects.uniforms.bloom.value = 0;
    assert(/still worked out/.test(by('bloom').idle), by('bloom').idle);
    api.quality.set('low');
    assert(/quality dial has the lens off/.test(by('bloom').idle) && /quality dial/.test(by('tint').idle), 'a dial that has the lens off is said');
    api.quality.set('high'); api.effects.uniforms.bloom.value = 0.5; globalThis.__page.power(2); await flush();
    // the scene goes: what was switched is let go
    tools.set(by('tint').id, false);
    const passes = api.effects.passes;
    m.unmount(); await flush(); await flush();
    assert(passes.every((p) => !p.off), 'unmounted: no mark is left on a pass');
  } finally { delete globalThis.__page; }
});

t('SW5: hold stops the page\'s clock and release lets it run, unless the page had paused it; a measurement draws the same pictures with the part and without it, 30 to warm up and 180 timed, and leaves clock, dial, pointer and switch as it found them; cancelled, at once', async () => {
  const { mountWith, GL } = await glForTests();
  const m = await mountWith(LAMPS, {}, 'AreaLight, createLens, ambientOcclusion, lensPass, createQuality');
  const raf = frames();
  try {
    const api = m.api(), clock = GL.clock, q = api.quality, tools = await api.inspect(), by = (label) => tools.parts().find((x) => x.label === label);
    const gl = m.gl(), ext = gl.getExtension.bind(gl);
    gl.getExtension = (name) => (name === 'EXT_disjoint_timer_query_webgl2' ? null : ext(name));      // a browser that does not hand out the GPU's clock
    m.step();
    // (the tests' clock starts paused: the page's game is "paused already")
    assertEqual(JSON.stringify(tools.hold()), '{"ours":false}');
    assertEqual(api.effects.held, true, 'the lens is told the moment is held');
    assertEqual(tools.release(), true); assertEqual(tools.release(), false);
    assertEqual(`${clock.paused} ${api.effects.held}`, 'true false', 'let go, a game that was paused is still paused');
    clock.resume();
    assertEqual(JSON.stringify(tools.hold()), '{"ours":true}'); assertEqual(clock.paused, true);
    assertEqual(JSON.stringify(tools.held), '{"ours":true}');
    tools.release(); assertEqual(clock.paused, false, 'time runs again');
    tools.hold(); clock.resume();
    assertEqual(tools.held, null, 'the page let time run itself: the tool no longer holds');
    assertEqual(api.effects.held, false);

    // a measurement of the glow, with the tab's own numbers
    const state = () => JSON.stringify([clock.paused, q.auto, q.level.peek(), api.canvas.style.pointerEvents, !!api.effects.glow.off, api.effects.held]);
    const clean = state(), draws = api.renders, told = [];
    const run = tools.measure(by('bloom').id, { onProgress: (p) => told.push(p.done) });
    assertEqual(tools.measuring, true);
    assertEqual(JSON.stringify([clock.paused, q.auto, api.canvas.style.pointerEvents]), '[true,false,"none"]', 'while it runs: time stands still, the dial does not step, the pointer does not reach the scene');
    const r = await run.done;
    assertEqual(`${r.warmup}+${r.frames} ${r.moving} ${r.backend} ${r.part.label} ${r.width}x${r.height} ${r.quality}`, `30+180 false webgl2 bloom ${api.canvas.width}x${api.canvas.height} high`);
    assertEqual(`${r.on.cpu.n} ${r.off.cpu.n} ${r.on.interval.n} ${r.off.interval.n}`, '180 180 179 179', 'the warm-up is not counted');
    assertEqual(api.renders - draws, 2 * (1 + 210), 'the same number of pictures for each: one to settle in, 30 to warm up, 180 timed');
    assertEqual(told[told.length - 1] + ' ' + told.length, '420 420');
    assert(Math.abs(r.on.interval.median - 1000 / 60) < 0.01, 'the interval is the browser\'s frames: ' + r.on.interval.median);
    assertEqual(JSON.stringify([r.clock.interval, r.clock.cpu, r.clock.gpu]), '["requestAnimationFrame","performance.now()",null]');
    assert(/does not give WebGL the GPU's clock/.test(r.clock.why) && r.on.gpu === null && r.difference.gpu === null, 'no GPU clock here: said, and no GPU time made up: ' + r.clock.why);
    assert(r.difference.cpu && typeof r.difference.cpu.real === 'boolean' && r.difference.interval.real === false, 'equal intervals are no difference');
    assertEqual(state(), clean, 'afterwards everything is as it was');
    assertEqual(tools.measuring, false);

    // over a moving sequence: the game is stepped, each step drawn with it and without it
    clock.pause();
    const t0 = clock.elapsed, d0 = api.renders;
    const moving = await tools.measure(by('tint').id, { warmup: 2, frames: 8, moving: true, dt: 0.02 }).done;
    assert(Math.abs(clock.elapsed - t0 - 10 * 0.02) < 1e-9, 'ten steps of the game: ' + (clock.elapsed - t0));
    assertEqual(`${moving.on.cpu.n} ${moving.off.cpu.n} ${moving.clock.interval} ${moving.on.interval} ${moving.difference.interval}`, '8 8 null null null', 'no frame interval is claimed for two pictures in a frame');
    assertEqual(clock.paused, true, 'paused before, paused after');
    clock.resume();

    // the part was off before the measurement: it is off after it
    tools.set(by('bloom').id, false);
    await tools.measure(by('bloom').id, { warmup: 1, frames: 2 }).done;
    assertEqual(by('bloom').on, false);
    tools.clear();

    // cancelled: no result, and everything back before the next line runs
    const c = tools.measure(by('bloom').id, { warmup: 5, frames: 5000 });
    for (let i = 0; i < 12; i++) await new Promise((done) => setTimeout(done, 1));
    assertEqual(tools.measuring, true);
    c.cancel();
    assertEqual(state(), clean, 'cancelled: as it was, at once');
    assertEqual(await c.done, null);
    // a second measurement begun while one runs: the first gives way, and the second finds things as they are
    const a = tools.measure(by('bloom').id, { warmup: 5, frames: 5000 }), b = tools.measure(by('tint').id, { warmup: 1, frames: 3 });
    assertEqual(await a.done, null);
    assertEqual((await b.done).part.label, 'tint');
    assertEqual(state(), clean);
    // a switch touched while a part is timed ends the timing
    const d = tools.measure(by('bloom').id, { warmup: 5, frames: 5000 });
    tools.set(by('lamp').id, false);
    assertEqual(await d.done, null);
    assertEqual(`${clock.paused} ${q.auto} ${by('lamp').on} ${by('bloom').on}`, 'false true false true');
    tools.clear();
    // a hold asked for while a part is timed: time stays held afterwards, and is the tool's to let go
    const e = tools.measure(by('bloom').id, { warmup: 1, frames: 3 });
    assertEqual(JSON.stringify(tools.hold()), '{"ours":true}');
    await e.done;
    assertEqual(clock.paused, true); tools.release(); assertEqual(clock.paused, false);
    // the picture changes its size in the middle: the two halves would not be the same pictures, and nothing is claimed
    const h = tools.measure(by('bloom').id, { warmup: 2, frames: 40 });
    for (let i = 0; i < 6; i++) await new Promise((done) => setTimeout(done, 1));
    api.canvas.width += 10;
    let why = '';
    await h.done.catch((err) => { why = err.message; });
    assert(/the picture changed its size while bloom was being timed/.test(why) && /Nothing was measured/.test(why), why);
    assertEqual(state(), clean, 'and everything is as it was');
    api.canvas.width -= 10;
    // the scene goes in the middle of one
    const g = tools.measure(by('bloom').id, { warmup: 5, frames: 5000 });
    for (let i = 0; i < 6; i++) await new Promise((done) => setTimeout(done, 1));
    m.unmount(); await flush();
    assertEqual(await g.done, null);
    assertEqual(`${clock.paused} ${q.auto}`, 'false true', 'the scene went: the clock and the dial are the page\'s again');
    // what cannot be switched cannot be measured
    let said = '';
    await tools.measure('nothing#1').done.catch((err) => { said = err.message; });
    assert(/cannot be switched, so it cannot be measured/.test(said), said);
  } finally { raf.stop(); delete globalThis.__page; GL.clock.pause(); }
});

t('SW6: the GPU\'s own clock with WebGL2: a reading taken while the GPU says its clock was disturbed is left out and counted; a lens of the page\'s own and a pass made by hand have no switch, and say why', async () => {
  const { mountWith, GL } = await glForTests();
  const OWN = `
    component App() {
      const made = createLens({ bloom: 0.5, samples: 0, passes: [(ctx) => ({ stage: "light", render() {} })] })
      const own = (ctx) => { const l = made(ctx); return { render: (dt) => l.render(dt), setSize: (w, h) => l.setSize(w, h), dispose: () => l.dispose() } }
      render {
        <div style="width:200px;height:100px">
          <Scene effects={ globalThis.__own ? own : made } onCreated={ (a) => globalThis.__created(a) }>
            <HemisphereLight intensity={ 0.5 } />
            <Mesh />
          </Scene>
        </div>
      }
    }`;
  const raf = frames();
  try {
    let m = await mountWith(OWN, {}, 'createLens');
    let api = m.api(), tools = await api.inspect();
    const hand = tools.parts().find((p) => p.kind === 'unknown');
    assert(hand && hand.label === 'a pass made by hand' && hand.can === false && /lensPass\(\)/.test(hand.why), JSON.stringify(hand));
    assertEqual(tools.set(hand.id, false), false, 'it cannot be switched');
    assertEqual(!!api.effects.passes[0].off, false);
    // a GPU clock: every third reading comes back while the clock is disjoint
    const gl = m.gl(), EXT = { TIME_ELAPSED_EXT: 0x88bf, GPU_DISJOINT_EXT: 0x8fbb }, real = gl.getExtension.bind(gl), param = gl.getParameter.bind(gl);
    let polls = 0, made = 0, open = 0;
    gl.getExtension = (name) => (name === 'EXT_disjoint_timer_query_webgl2' ? EXT : real(name));
    gl.createQuery = () => ({ n: ++made }); gl.deleteQuery = () => {}; gl.beginQuery = () => { open++; }; gl.endQuery = () => { open--; };
    gl.QUERY_RESULT_AVAILABLE = 0x8867; gl.QUERY_RESULT = 0x8866;
    gl.getParameter = (p) => (p === EXT.GPU_DISJOINT_EXT ? ++polls % 3 === 0 : param(p));
    gl.getQueryParameter = (qy, what) => (what === gl.QUERY_RESULT_AVAILABLE ? true : 2e6 + qy.n);      // two milliseconds, in nanoseconds
    GL.clock.resume();
    const r = await tools.measure(tools.parts()[0].id, { warmup: 0, frames: 30 }).done;
    assertEqual(r.clock.gpu, 'EXT_disjoint_timer_query_webgl2');
    assert(r.on.lost > 0 && r.off.lost > 0 && r.on.gpu.n + r.on.lost === 30 && r.off.gpu.n + r.off.lost === 30, `readings left out: ${r.on.lost} and ${r.off.lost} of 30`);
    assert(Math.abs(r.on.gpu.median - 2) < 0.01 && Math.abs(r.off.gpu.median - 2) < 0.01 && r.difference.gpu && Math.abs(r.difference.gpu.ms) < 0.01, 'what is left is the GPU\'s two milliseconds: ' + JSON.stringify(r.on.gpu));
    assertEqual(open, 0, 'every query that was begun was ended');
    const lost = _describeMeasurement(r).lost;
    assert(/readings of the GPU's clock were left out/.test(lost), lost);
    m.unmount();
    // a lens that does not say what it is made of
    globalThis.__own = true;
    m = await mountWith(OWN, {}, 'createLens'); api = m.api(); tools = await api.inspect();
    GL.clock.resume();
    const rows = tools.parts().filter((p) => p.group === 'effect');
    assertEqual(rows.length, 1);
    assert(rows[0].label === "a lens of the page's own" && rows[0].can === false && /does not say what it is made of/.test(rows[0].why), JSON.stringify(rows[0]));
    assertEqual(tools.set(rows[0].id, false), false);
    assertEqual(JSON.stringify(tools.hold()), '{"ours":true}', 'time can still be held');
    tools.release();
    m.unmount();
  } finally { raf.stop(); delete globalThis.__own; GL.clock.pause(); }
});

t('SW7: a measurement told to a person: a row for each clock, a cost only when the difference is outside the noise, and the page\'s time never passed off as the GPU\'s', async () => {
  const side = (gpu, cpu, interval) => ({ gpu: gpu && { median: gpu, p95: gpu * 1.2, p25: gpu, p75: gpu, n: 180, grain: 0.001 }, cpu: { median: cpu, p95: cpu * 2, p25: cpu, p75: cpu, n: 180, grain: 0.1 }, interval: interval && { median: interval, p95: interval, p25: interval, p75: interval, n: 179, grain: 0.1 }, lost: 0 });
  const base = { part: { id: 'bloom#1', kind: 'bloom', label: 'bloom' }, moving: false, warmup: 30, frames: 180, backend: 'webgl2', device: 'A GPU', width: 1280, height: 720, quality: 'high' };
  const real = { ...base, clock: { interval: 'requestAnimationFrame', cpu: 'performance.now()', gpu: 'EXT_disjoint_timer_query_webgl2', why: '' }, on: side(3.2, 0.4, 16.7), off: side(2.1, 0.4, 16.7), difference: { gpu: { ms: 1.1, band: 0.05, real: true }, cpu: { ms: 0, band: 0.1, real: false }, interval: { ms: 0, band: 0.1, real: false } } };
  let d = _describeMeasurement(real);
  assertEqual(d.rows.map((x) => x.name).join(' | '), 'GPU time | CPU time, issuing the picture | Frame interval');
  assertEqual(d.rows[0].on + ' / ' + d.rows[0].off + ' / ' + d.rows[0].difference + ' / ' + d.rows[0].real, '3.20 ms (p95 3.84, 180 pictures) / 2.10 ms (p95 2.52, 180 pictures) / +1.10 ms / true');
  assert(/inside the noise \(±0\.100 ms\)/.test(d.rows[1].difference) && d.rows[1].real === false, d.rows[1].difference);
  assertEqual(d.verdict, 'bloom costs about 1.10 ms of GPU time a picture here (3.20 ms with it, 2.10 ms without).');
  assertEqual(d.where, "WebGL2 on A GPU · 1280×720 · quality high · one held moment, 180 pictures each after 30 to warm up · GPU time: the GPU's own clock (EXT_disjoint_timer_query_webgl2) · CPU time: performance.now() · frame interval: requestAnimationFrame");
  assertEqual(d.lost, '');
  const text = _formatMeasurement(real).split('\n');
  assertEqual(text.map((l) => l.replace(/ {2,}/g, ' | ')).join('\n'), [
    'What bloom costs',
    ' | with it | without it | with − without',
    'GPU time | 3.20 ms (p95 3.84, 180 pictures) | 2.10 ms (p95 2.52, 180 pictures) | +1.10 ms',
    'CPU time, issuing the picture | 0.400 ms (p95 0.800, 180 pictures) | 0.400 ms (p95 0.800, 180 pictures) | 0.000 ms, inside the noise (±0.100 ms)',
    'Frame interval | 16.7 ms (p95 16.7, 179 pictures) | 16.7 ms (p95 16.7, 179 pictures) | 0.000 ms, inside the noise (±0.100 ms)',
    '',
    'bloom costs about 1.10 ms of GPU time a picture here (3.20 ms with it, 2.10 ms without).',
    "WebGL2 on A GPU · 1280×720 · quality high · one held moment, 180 pictures each after 30 to warm up · GPU time: the GPU's own clock (EXT_disjoint_timer_query_webgl2) · CPU time: performance.now() · frame interval: requestAnimationFrame.",
  ].join('\n'), 'the same as lines of text');
  assertEqual(new Set(text.slice(1, 5).map((l) => l.indexOf(l.trimStart().split(/ {2,}/)[1], 20))).size <= 2, true, 'in columns');
  // inside the noise: nothing is claimed
  d = _describeMeasurement({ ...real, on: side(2.14, 0.4, 16.7), difference: { ...real.difference, gpu: { ms: 0.04, band: 0.09, real: false } } });
  assert(/^No difference outside the noise: \+0\.040 ms of GPU time, where chance alone moves the two medians by up to 0\.090 ms\. From this nothing can be said about what bloom costs\.$/.test(d.verdict), d.verdict);
  // faster with it on is not a cost
  d = _describeMeasurement({ ...real, difference: { ...real.difference, gpu: { ms: -0.8, band: 0.05, real: true } } });
  assert(/took 0\.800 ms less of GPU time than without it/.test(d.verdict) && /not a cost/.test(d.verdict), d.verdict);
  // no GPU clock: the row is not there, and the verdict says whose time it is
  const none = { ...base, backend: 'webgpu', moving: true, clock: { interval: null, cpu: 'performance.now()', gpu: null, why: 'this browser does not give WebGPU the GPU\'s clock here (timestamp-query)' }, on: { ...side(null, 0.9, null), lost: 2 }, off: { ...side(null, 0.5, null), lost: 1 }, difference: { gpu: null, interval: null, cpu: { ms: 0.4, band: 0.1, real: true } } };
  d = _describeMeasurement(none);
  assertEqual(d.rows.map((x) => x.name).join(' | '), 'CPU time, issuing the picture');
  assert(/costs about 0\.400 ms of CPU time issuing the picture/.test(d.verdict) && /This is the page's time, not the GPU's: this browser does not give WebGPU the GPU's clock here \(timestamp-query\)\./.test(d.verdict), d.verdict);
  assert(/^WebGPU on A GPU/.test(d.where) && /a moving sequence: 180 steps, each drawn with it and without it/.test(d.where) && /GPU time: not measured here/.test(d.where) && !/frame interval/.test(d.where), d.where);
  assertEqual(d.lost, "3 readings of the GPU's clock were left out: the GPU said its clock had been disturbed");
  // too few readings
  d = _describeMeasurement({ ...real, difference: { gpu: null, cpu: null, interval: null }, clock: { ...real.clock, gpu: null, why: 'x' } });
  assert(/^There were not enough readings to say anything\./.test(d.verdict), d.verdict);
});
