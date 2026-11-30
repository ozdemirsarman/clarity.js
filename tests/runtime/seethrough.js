/**
 * See-through things drawn right whatever order they come in (packages/clarity-gl/src/seethrough.js):
 * the side that needs no GPU. Which meshes the pass takes over and when it gives them back,
 * what it draws them with and into what, and that the shaders it makes round a material's own
 * are understood by both renderers' compilers. The pictures are tested on a real GPU:
 * tests/e2e/through-bench.js.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

function recorder(float = true) {
  const log = [], targets = [];
  let current = null;
  return {
    log, targets, floatTargets: float,
    target(width, height, options = {}) { const tt = { width, height, options, texture: { of: targets.length }, gone: false, dispose() { tt.gone = true; } }; targets.push(tt); return tt; },
    setTarget(tt = null) { current = tt; },
    clear(...c) { log.push({ clear: c.join(), to: current }); },
    draw(geo, mat) { log.push({ mat, to: current }); },
    // as a renderer does: the visible meshes that share a bit with the mask, with the material each has at that moment
    render(scene, camera, { layers = 1 } = {}) { const drawn = []; const walk = (n) => { if (n.visible === false) return; if (n.geometry && n.material && (n.layers & layers)) drawn.push([n.name, n.material]); n.children.forEach(walk); }; walk(scene); log.push({ scene, to: current, layers, drawn }); },
  };
}

t('ST1: transparency() takes over the meshes whose material blends and tests depth, one picture after it first sees them, draws them twice with shaders made round their own, and gives them back when they stop being see-through, are hidden, leave the scene, or the pass ends', async () => {
  const { G } = await glForTests(), { transparency, Node, Geometry, Camera, createLights, basic, standard, box, normals } = G;
  const lights = createLights(), camera = new Camera(); camera.perspective(50, 1, 0.1, 100);
  const mesh = (name, mat) => { const n = new Node(new Geometry({ attributes: { position: { data: box(1, 1, 1) }, normal: { data: normals(box(1, 1, 1)) } } }), mat); n.name = name; return n; };
  const scene = new Node(), group = new Node();
  const wall = mesh('wall', standard(lights, { color: '#ffffff' })), glass = mesh('glass', standard(lights, { color: '#ff0000', opacity: 0.5 })), pane = mesh('pane', basic(lights, { color: '#0000ff', opacity: 0.4 }));
  const spark = mesh('spark', basic(lights, { color: '#ffffff', blend: 'add' })), onTop = mesh('onTop', basic(lights, { color: '#00ff00', opacity: 0.9 })); onTop.material.depthTest = false;
  group.add(pane); scene.add(wall, glass, group, spark, onTop);
  const r = recorder(); let asked = 0;
  const pass = transparency({ range: () => 40 })({ renderer: r, scene, invalidate: () => asked++ });
  assertEqual(`${pass.stage} ${pass.depth}`, 'light true');
  pass.setSize(64, 48);
  assertEqual(r.targets.map((x) => `${x.width}x${x.height} ${x.options.format || 'light'}`).join(), '64x48 light,64x48 light', 'two pictures of light for the two sums');
  const input = { picture: 1 }, out = { screen: 1 }, frame = { camera, depth: { depth: 1 } };
  // the first picture: nothing is taken over yet (they were drawn the old way in it), and another picture is asked for
  pass.render(input, out, frame);
  assertEqual(r.log.filter((e) => e.scene).length, 0, 'nothing drawn by the pass in the first picture');
  assertEqual(`${asked} ${glass.layers} ${pane.layers} ${wall.layers} ${spark.layers} ${onTop.layers}`, `1 ${1 << 22} ${1 << 22} 1 1 1`, 'the two that blend and test depth are out of the main picture from now on; the solid one, the one that adds light and the one drawn over everything stay');
  const last = () => r.log[r.log.length - 1];
  assert(last().to === out && last().mat.uniforms.tColor.value === input && last().mat.uniforms.tSum.value === r.targets[0].texture, 'the picture so far goes on, with the (empty) sums over it');
  // the second picture: drawn twice, each with its own twin shader, into the two sums
  r.log.length = 0; pass.render(input, out, frame);
  const draws = r.log.filter((e) => e.scene);
  assertEqual(draws.map((e) => `${r.targets.indexOf(e.to)}:${e.layers === 1 << 22}:${e.drawn.map((d) => d[0]).join('+')}`).join(' '), '0:true:glass+pane 1:true:glass+pane', 'both, into the first sum and then the second, and only they');
  assertEqual(r.log.filter((e) => e.clear).map((e) => e.clear).join(' '), '0,0,0,0 0,0,0,0', 'each sum starts from nothing');
  const [a, b] = draws.map((e) => e.drawn[0][1]), own = glass.material;
  assert(a !== own && b !== own && a !== b && glass.material === own && asked === 1, 'drawn with twins of its material; afterwards it has its own again, and nothing more is asked');
  assertEqual(`${a.blend} ${a.depthTest} ${a.depthWrite} ${a.cull}`, `add false false ${own.cull}`, 'a twin adds into the sum, and tests depth itself against the solid scene');
  assert(a.uniforms.uColor === own.uniforms.uColor && a.uniforms.tOitDepth.value === frame.depth && a.uniforms.uOitProj.value === camera.projection && a.uniforms.uOitRange.value === 40, 'it reads the material\'s own boxes (a change of colour is there at once) and the depth of the solid scene');
  assertEqual(JSON.stringify(a.uniforms.uOitPixel.value), JSON.stringify([1 / 64, 1 / 48]));
  assert(/void oitMain\(\)/.test(a.fragment) && /void oitMain\(\)/.test(a.vertex) && (a.fragment.match(/void\s+main\s*\(/g) || []).length === 1 && /-log\(/.test(b.fragment) && !/-log\(/.test(a.fragment), 'the material\'s main() is kept under another name, with one main() round it; the second twin writes how much is let through');
  // made once
  r.log.length = 0; pass.render(input, out, frame);
  assert(r.log.filter((e) => e.scene)[0].drawn[0][1] === a, 'the twins are made once');
  // every twin goes through the WebGPU translator
  let n = 0;
  for (const e of r.log.filter((x) => x.scene)) for (const [, m] of e.drawn) { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(w.fragment.length > 200 && w.vertex.length > 200, 'translated'); n++; }
  assertEqual(n, 4, 'standard and basic, both twins of each');
  // solid again, hidden, gone: given back
  glass.material.set({ opacity: 1 }); pane.visible = false;
  r.log.length = 0; pass.render(input, out, frame);
  assertEqual(`${glass.layers} ${pane.layers} ${r.log.filter((e) => e.scene).length}`, '1 1 0', 'no longer see-through, or hidden: back in the main picture');
  pane.visible = true; pass.render(input, out, frame); assertEqual(pane.layers, 1 << 22, 'see-through again: taken over again');
  group.remove(pane); pass.render(input, out, frame); assertEqual(pane.layers, 1, 'out of the scene: its layers are as they were');
  glass.material.set({ opacity: 0.3 }); pass.render(input, out, frame); pass.dispose();
  assert(glass.layers === 1 && r.targets.every((x) => x.gone), 'the pass ends: everything is given back');
  // no float pictures: the pass stands aside
  const r2 = recorder(false), pass2 = transparency()({ renderer: r2, scene });
  pass2.setSize(8, 8); pass2.render(input, out, frame); pass2.render(input, out, frame);
  assert(r2.targets.length === 0 && glass.layers === 1 && r2.log.filter((e) => e.scene).length === 0 && r2.log[r2.log.length - 1].to === out, 'where light cannot be kept in float pictures nothing is taken over, and the picture goes on as it is');
});

t('ST2: the two sums come out the same in any order, one surface alone is exactly itself, and a nearer surface counts for more', async () => {
  await glForTests();
  // the sums the shaders make (seethrough.js), in numbers
  const weight = (alpha, depth, range = 20) => { const z = depth / range; return alpha * Math.min(300, Math.max(0.01, 0.3 / (0.00001 + z * z * z))); };
  const over = (behind, layers) => {
    const s = [0, 0, 0, 0]; let lets = 0;
    for (const { colour, alpha, depth } of layers) { const w = weight(alpha, depth); for (let i = 0; i < 3; i++) s[i] += colour[i] * w; s[3] += w; lets += -Math.log(1 - Math.min(alpha, 0.999)); }
    const through = Math.exp(-lets);
    return behind.map((c, i) => s[i] / Math.max(s[3], 1e-5) * (1 - through) + c * through);
  };
  const red = { colour: [1, 0, 0], alpha: 0.5, depth: 6 }, blue = { colour: [0, 0, 1], alpha: 0.5, depth: 3 }, white = [1, 1, 1];
  const one = over(white, [red]);
  assert(one.every((v, i) => Math.abs(v - [1, 0.5, 0.5][i]) < 1e-9), 'one pane: half its colour, half what is behind, as plain blending gives: ' + one);
  const ab = over(white, [red, blue]), ba = over(white, [blue, red]);
  assert(ab.every((v, i) => Math.abs(v - ba[i]) < 1e-12), 'two panes: the same whichever comes first');
  assert(Math.abs(ab[1] - 0.25) < 1e-9 && Math.abs(ab[0] + ab[2] - 1.25) < 1e-9, 'together they let a quarter of the white through (its green, which neither pane has, is a quarter), and their own colour fills the rest: ' + ab);
  assert(ab[2] > ab[0] * 2, 'and the nearer one, the blue, counts for more (eight times, at half the distance): ' + ab);
  const swapped = over(white, [{ ...red, depth: 3 }, { ...blue, depth: 6 }]);
  assert(swapped[0] > swapped[2] * 2, 'the other way round when the red is the nearer');
});
