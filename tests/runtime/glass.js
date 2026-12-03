/**
 * Light through glass (packages/clarity-gl/src/glass.js): the side that needs no GPU. Which
 * meshes the refraction pass takes over, what it draws them with, what the shader made round a
 * material's own is told, and that both renderers' compilers understand it. The pictures (how
 * far a tilted pane shifts what is behind it) are tested on a real GPU: tests/e2e/glass-bench.js.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

t('GS1: glass() marks a material; refraction() takes over the meshes drawn with one, a picture after it first sees them, draws them over a copy of the picture with a shader made round their own, and gives them back; transparency() leaves glass alone', async () => {
  const { G } = await glForTests(), { glass, refraction, transparency, Node, Geometry, Camera, createLights, basic, standard, material, box, normals } = G;
  const lights = createLights(), camera = new Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  const mesh = (name, mat) => { const n = new Node(new Geometry({ attributes: { position: { data: box(1, 1, 1) }, normal: { data: normals(box(1, 1, 1)) } } }), mat); n.name = name; return n; };
  const log = [], targets = []; let current = null;
  const r = {
    floatTargets: true,
    target(w, h, o = {}) { const tt = { width: w, height: h, texture: { of: targets.length }, dispose() { tt.gone = true; } }; targets.push(tt); return tt; },
    setTarget(tt = null) { current = tt; }, clear() {},
    draw(geo, mat) { log.push({ mat, to: current }); },
    render(scene, cam, { layers = 1 } = {}) { const drawn = []; const walk = (n) => { if (n.visible === false) return; if (n.geometry && n.material && (n.layers & layers)) drawn.push([n.name, n.material]); n.children.forEach(walk); }; walk(scene); log.push({ scene, to: current, layers, drawn }); },
  };
  const scene = new Node();
  const pane = mesh('pane', glass(standard(lights, { color: '#101418', roughness: 0.05, opacity: 0.1 }), { ior: 1.33, thickness: 0.8, tint: '#ff8080', frost: 0.5 }));
  const plain = mesh('plain', standard(lights, { color: '#ff0000', opacity: 0.5 })), wall = mesh('wall', standard(lights, { color: '#ffffff' }));
  const odd = mesh('odd', glass(material({ vertex: 'in vec3 position; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragment: 'out vec4 o; void main() { o = vec4(1.0); }' })));
  scene.add(wall, pane, plain, odd);
  assertEqual(JSON.stringify(pane.material.glass), '{"ior":1.33,"thickness":0.8,"tint":"#ff8080","frost":0.5,"edge":1,"dispersion":0}', 'what was asked, and the rest as it is unless said');
  glass(pane.material, { thickness: 0.4 }); assertEqual(`${pane.material.glass.thickness} ${pane.material.glass.ior}`, '0.4 1.33', 'asked again: only what is named changes');
  let asked = 0;
  const pass = refraction()({ renderer: r, scene, invalidate: () => asked++ });
  pass.setSize(80, 60);
  const input = { picture: 1 }, out = { light: 1 }, frame = { camera, depth: { depth: 1 } };
  pass.render(input, out, frame);
  assertEqual(`${log.length} ${log[0].to === out && log[0].mat.uniforms.tColor.value === input} ${asked}`, '1 true 1', 'the first picture: only the copy; the glass was still in the main picture, and another picture is asked for');
  assertEqual(`${pane.layers} ${plain.layers} ${wall.layers} ${odd.layers}`, `${1 << 23} 1 1 1`, 'the glass is out of the main picture from now on; a plain see-through mesh, a solid one, and one whose shader does not say where it is and which way it faces are left');
  log.length = 0; pass.render(input, out, frame);
  const draw = log.find((e) => e.scene), own = pane.material;
  assert(log[0].to === out && log[0].mat.uniforms.tColor.value === input && draw.to === out && draw.layers === 1 << 23 && draw.drawn.map((d) => d[0]).join() === 'pane', 'the picture is copied, and the glass drawn over the copy, only the glass');
  const twin = draw.drawn[0][1];
  assert(twin !== own && pane.material === own && twin.blend === null && twin.depthTest === false && twin.cull === own.cull, 'with a twin of its material that lays itself over, tests depth itself, and shows the sides the material shows');
  assert(twin.uniforms.tGlassBack.value === input && twin.uniforms.tGlassDepth.value === frame.depth && twin.uniforms.uGlassView.value === camera.view && twin.uniforms.uGlassProj.value === camera.projection && twin.uniforms.uColor === own.uniforms.uColor, 'it reads the picture so far, the depth of the solid scene, the camera, and the material\'s own boxes');
  assertEqual(JSON.stringify([Array.from(twin.uniforms.uGlass.value).map((v) => +v.toFixed(3)), Array.from(twin.uniforms.uGlassTint.value).map((v) => +v.toFixed(3)), twin.uniforms.uGlassPixel.value]), JSON.stringify([[1.33, 0.4, 0.03, 1], [1, 0.216, 0.216], [1 / 80, 1 / 60]]), 'how it bends, how thick, how frosted; its tint as light');
  assert(/void glassMain\(\)/.test(twin.fragment) && (twin.fragment.match(/void\s+main\s*\(/g) || []).length === 1 && /refract\(/.test(twin.fragment) && twin.vertex === own.vertex, 'the material\'s main() is kept under another name, with one round it that bends; its vertex shader is its own');
  const w = translate({ vertex: twin.vertex, fragment: twin.fragment, defines: twin.defines });
  assert(w.fragment.length > 500 && /refract/.test(w.fragment), 'the WebGPU translator understands it');
  // changed between pictures; made plain; hidden; the pass ends
  glass(own, { ior: 2 }); log.length = 0; pass.render(input, out, frame);
  assert(log.find((e) => e.scene).drawn[0][1] === twin && twin.uniforms.uGlass.value[0] === 2, 'a change is there in the next picture, with the same twin');
  glass(own, null); pass.render(input, out, frame); assertEqual(`${own.glass} ${pane.layers}`, 'null 1', 'made plain again: back in the main picture');
  glass(own, {}); pass.render(input, out, frame); pass.render(input, out, frame); pass.dispose(); assertEqual(pane.layers, 1, 'the pass ends: given back');
  // the pass for see-through things leaves glass to this one
  const r2 = { ...r, target: r.target, floatTargets: true }, both = transparency()({ renderer: r2, scene });
  both.setSize(8, 8); both.render(input, out, frame);
  assertEqual(`${pane.layers} ${plain.layers}`, `1 ${1 << 22}`, 'transparency() takes the plain see-through mesh and not the glass');
  both.dispose();
});
