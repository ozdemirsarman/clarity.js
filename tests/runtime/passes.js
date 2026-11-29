/**
 * What a lens can do besides glow (packages/clarity-gl/src/passes.js): the order the passes run
 * in and what each is handed, that their shaders are understood by both renderers' compilers
 * (the WebGPU one through the GLSL → WGSL translator), the reader of .cube colour tables, and
 * that an outline leaves the scene's layers as it found them.
 *
 * What they look like is tested on a real GPU: tests/e2e/lens-bench.js.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// a renderer that draws nothing and remembers what it was asked to
function recorder() {
  const log = [], targets = [];
  let current = null;
  return {
    log, targets,
    get current() { return current; },
    target(width, height, options = {}) {
      const tt = { width, height, options, texture: { of: targets.length }, depthTexture: options.depth === 'texture' ? { depthOf: targets.length } : null, gone: false, dispose() { tt.gone = true; } };
      targets.push(tt); return tt;
    },
    setTarget(tt = null) { current = tt; },
    clear() {},
    draw(geo, mat) { log.push({ mat, to: current, reads: Object.fromEntries(Object.entries(mat.uniforms).filter(([k]) => k[0] === 't').map(([k, v]) => [k, v.value])) }); },
    render(scene, camera, options = {}) { log.push({ scene, to: current, options }); },
  };
}
const eye = () => ({ projection: new Float32Array(16) });

t('LP1: a lens runs its passes in order: those on light before the glow and the film curve, those on the finished colours after, each handed the one before', async () => {
  const { G } = await glForTests(), { createLens, lensPass } = G;
  const r = recorder(), camera = eye(), scene = { children: [] }, seen = [];
  const F = 'in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }';
  const a = lensPass(F, { update: (f) => seen.push(['a', f.width, f.height, f.pixelRatio, !!f.depth]) }), b = lensPass(F, { depth: true }), c = lensPass(F), s1 = lensPass(F, { stage: 'screen' }), s2 = lensPass(F, { stage: 'screen' });
  const lens = createLens({ bloom: 0, passes: [s1, a, b, s2, c] })({ renderer: r, scene, camera });
  lens.setPixelRatio(2); lens.setSize(50, 40);
  const [rt, l0, l1, d0, d1] = r.targets;
  assertEqual(r.targets.length, 5, 'the scene, two pictures of light to pass back and forth, two of finished colours');
  assertEqual(`${rt.width}x${rt.height} ${rt.options.depth} ${rt.options.samples}`, '100x80 texture 4', 'a pass reads depth: the scene keeps it as a texture');
  assertEqual(`${l0.options.format} ${d0.options.format}`, 'undefined rgba8', 'light keeps its range; the finished colours are bytes');
  lens.render(0.5);
  const to = r.log.map((e) => (e.scene ? 'scene>' : '') + (e.to ? r.targets.indexOf(e.to) : 'screen')).join(' ');
  assertEqual(to, 'scene>0 1 2 1 3 4 screen', 'scene, a, b, c on light (back and forth), the film curve, s1, s2 to the screen');
  const reads = r.log.slice(1).map((e) => e.reads.tColor.of).join();
  assertEqual(reads, '0,1,2,1,3,4', 'each reads what the one before drew');
  assertEqual(r.log[2].reads.tDepth.depthOf, 0, 'the one that asked for depth gets the scene\'s');
  assert(r.log[1].reads.tDepth === undefined, 'the others do not');
  assertEqual(JSON.stringify(seen), '[["a",100,80,2,true]]', 'update() hears of the picture about to be drawn');
  assert(r.log[2].mat.uniforms.uProj.value === camera.projection, 'and the eye it is drawn for');
  // nothing reads depth, one pass of each kind: one picture each is enough
  const r2 = recorder(), lens2 = createLens({ bloom: 0, samples: 0, passes: [a, s1] })({ renderer: r2, scene, camera });
  lens2.setSize(10, 10); lens2.render(0);
  assertEqual(r2.targets.length, 3); assertEqual(String(r2.targets[0].options.depth), 'true');
  assertEqual(r2.log.map((e) => (e.to ? r2.targets.indexOf(e.to) : 'screen')).join(' '), '0 1 2 screen');
  // no passes: as before
  const r3 = recorder(), lens3 = createLens({ bloom: 0 })({ renderer: r3, scene, camera });
  lens3.setSize(10, 10); lens3.render(0);
  assertEqual(r3.targets.length, 1); assertEqual(r3.log.map((e) => (e.to ? 0 : 'screen')).join(' '), '0 screen');
  // a new size: the old pictures are let go; and all of them at the end
  lens.setSize(20, 20);
  assert([rt, l0, l1, d0, d1].every((x) => x.gone) && r.targets.length === 10, 'resized: the pictures are made again');
  lens.dispose();
  assert(r.targets.every((x) => x.gone), 'disposed: nothing is left');
});

t('LP2: the passes\' shaders are understood by the WebGPU renderer\'s translator too: occlusion and its two blurs, depth of field, smooth edges, the outline and its mask, colour with and without a table', async () => {
  const { G } = await glForTests(), { createLens, ambientOcclusion, depthOfField, outline, fxaa, grade, cubeLUT, Node } = G;
  const r = recorder(), camera = eye(), scene = new Node(), picked = new Node();
  scene.add(picked);
  const lut = cubeLUT('LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n');
  const lens = createLens({ bloom: 0, passes: [ambientOcclusion({ samples: 8 }), ambientOcclusion({ only: true, scale: 0.5 }), depthOfField({ focus: () => 7 }), outline({ of: () => picked }), fxaa(), grade({ lut, saturation: 0.5 }), grade({ contrast: 1.2 })] })({ renderer: r, scene, camera });
  lens.setSize(64, 48); lens.render(0);
  const mats = new Set(r.log.filter((e) => e.mat).map((e) => e.mat)), over = r.log.find((e) => e.scene && e.options.override);
  assert(over && over.options.layers === 1 << 20, 'the outline draws the picked meshes with one material of its own');
  mats.add(over.options.override);
  let n = 0;
  for (const m of mats) {
    const out = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines });
    assert(out.fragment.length > 100, 'translated');
    n++;
  }
  assert(n >= 12, 'every pass was drawn and translated: ' + n);
  const dof = [...mats].find((m) => m.uniforms.uLens), ao = [...mats].filter((m) => m.uniforms.uAO && m.defines.TAPS);
  assertEqual(JSON.stringify(Array.from(dof.uniforms.uLens.value)), '[7,0.015,0.02]', 'an option that is a function is asked for every picture');
  assertEqual(ao.map((m) => m.defines.TAPS).join(), '8,12');
  const half = r.targets.filter((x) => x.width === 32 && x.height === 24);
  assertEqual(half.length, 2, 'scale: 0.5 works the occlusion out at half the size');
});

t('LP3: an outline marks the meshes it is told of only while it draws them, takes a node, a list, a Set or a function, and with nothing named it draws no shapes', async () => {
  const { G } = await glForTests(), { createLens, outline, Node } = G;
  const r = recorder(), camera = eye(), scene = new Node(), a = new Node(), b = new Node(), child = new Node(), other = new Node();
  scene.add(a); scene.add(b); scene.add(other); a.add(child); b.layers = 3;
  let of = null, during = null;
  const lens = createLens({ bloom: 0, passes: [outline({ of: () => of, colour: '#ff0000', width: 3, hidden: 0.5, fill: 0.2 })] })({ renderer: r, scene, camera });
  const render = r.render;
  r.render = (s, c, o = {}) => { if (o.override) during = [a.layers, child.layers, b.layers, other.layers].join(); render(s, c, o); };
  lens.setPixelRatio(2); lens.setSize(40, 40);
  const shapes = () => r.log.filter((e) => e.scene && e.options.override).length, edge = () => r.log[r.log.length - 1].mat.uniforms;
  lens.render(0);
  assertEqual(shapes(), 0, 'nothing named: no shapes drawn');
  assertEqual(edge().uLine.value[3], 0, 'and no line');
  const M = 1 << 20;
  for (const [what, want] of [[a, [1 | M, 1 | M, 3, 1]], [[b], [1, 1, 3 | M, 1]], [new Set([a, b]), [1 | M, 1 | M, 3 | M, 1]]]) {
    of = what; during = null; lens.render(0);
    assertEqual(during, want.join(), 'while its picture is drawn, what is named (and what is under it) wears the mark');
    assertEqual([a.layers, child.layers, b.layers, other.layers].join(), '1,1,3,1', 'afterwards the layers are as they were');
  }
  assertEqual(shapes(), 3);
  assertEqual(JSON.stringify(edge().uLine.value), '[1,0,0,6]', 'the colour as written; the width in pixels of the screen');
  assertEqual(JSON.stringify(edge().uHidden.value), '[1,0,0,0.5]'); assertEqual(edge().uFill.value, 0.2);
  const mask = r.targets.find((x) => x.options.samples === 4 && x.options.format === 'rgba8');
  assert(mask && mask.width === 80, 'the shapes are drawn into a picture of their own, with smooth edges');
  of = null; lens.render(0);
  assertEqual(edge().uLine.value[3], 0, 'named no longer: the line goes');
});

t('LP4: a .cube colour table becomes a strip of squares: blue from square to square, red across, green down; broken tables say what is wrong; loadLUT reads a file', async () => {
  const { G } = await glForTests(), { cubeLUT, loadLUT, grade } = G;
  // a table that turns red into green, green into blue and blue into red
  const lines = ['# made for a test', 'TITLE "turn"', 'LUT_3D_SIZE 2', 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1', ''];
  for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) for (let r = 0; r < 2; r++) lines.push(`${b}.0 ${r}.0 ${g}.0`);
  const tex = cubeLUT(lines.join('\r\n'));
  assertEqual(`${tex.width}x${tex.height} ${tex.format} ${tex.filter}`, '4x2 rgba8 linear');
  const at = (r, g, b) => { const i = (g * 4 + b * 2 + r) * 4; return Array.from(tex.data.slice(i, i + 4)).join(); };
  assertEqual(at(1, 0, 0), '0,255,0,255', 'red is found in the first square, first row, second column');
  assertEqual(at(0, 1, 0), '0,0,255,255', 'green one row down');
  assertEqual(at(0, 0, 1), '255,0,0,255', 'blue in the next square');
  assertEqual(at(1, 1, 1), '255,255,255,255');
  const threw = (text, re) => { try { cubeLUT(text); } catch (e) { return re.test(e.message); } return false; };
  assert(threw('LUT_1D_SIZE 4\n0 0 0\n', /one dimension/), 'a table of one dimension is refused');
  assert(threw('LUT_3D_SIZE 2\n0 0 0\n1 1 1\n', /not a whole table .*2 colours/), 'a table cut short is refused');
  assert(threw('0 0 0\n', /LUT_3D_SIZE missing/), 'so is one that does not say its size');
  const got = await loadLUT('/looks/turn.cube?v=2', { fetch: async (url) => ({ ok: url === '/looks/turn.cube?v=2', status: 404, text: async () => lines.join('\n') }) });
  assertEqual(got.width, 4);
  let failed = ''; try { await loadLUT('/gone.cube', { fetch: async () => ({ ok: false, status: 404 }) }); } catch (e) { failed = e.message; }
  assert(/could not load \/gone\.cube: 404/.test(failed), failed);
  // a table that is still on its way: the pass starts with one that changes nothing and takes the real one when it comes
  let arrive; const coming = new Promise((res) => { arrive = res; });
  const pass = grade({ lut: coming });
  assertEqual(pass.uniforms.uLutSize.value, 2); assertEqual(pass.uniforms.tLut.value.width, 4);
  const id = pass.uniforms.tLut.value.data, same = (r, g, b) => { const i = (g * 4 + b * 2 + r) * 4; return id[i] === r * 255 && id[i + 1] === g * 255 && id[i + 2] === b * 255; };
  assert([0, 1].every((r) => [0, 1].every((g) => [0, 1].every((b) => same(r, g, b)))), 'the stand-in gives every colour back as it was');
  arrive({ width: 1024, height: 32 }); await coming; await Promise.resolve();
  assertEqual(pass.uniforms.uLutSize.value, 32); assertEqual(pass.uniforms.tLut.value.width, 1024);
});
