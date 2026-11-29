// The skill pack's bench: every recipe in /skills, made and drawn once on a real GPU context (WebGL2, or WebGPU with ?gpu).
// A shader that does not compile, a uniform of the wrong kind or a missing attribute throws here,
// by name. Bundled and opened by tests/e2e/run.mjs; the result is left in window.__bench.

import { createRenderer, Node, Camera, Geometry, createLights, standard, sphere, lathe, box, translate } from '@clarity-js/gl';
import { NOISE, VORONOI, ROT, FRESNEL, FIRE, DISSOLVE, TRIPLANAR, PALETTE } from '../../skills/clarity-gl-shaders/recipes/chunks.js';
import { createStudio, glassPair, liquid, forceField, dissolving } from '../../skills/clarity-gl-shaders/recipes/surfaces.js';
import { createParticles } from '../../skills/clarity-gl-vfx/recipes/particles.js';
import { createBolts } from '../../skills/clarity-gl-vfx/recipes/bolt.js';
import { createFlames } from '../../skills/clarity-gl-vfx/recipes/flame.js';
import { createRipples, WATER } from '../../skills/clarity-gl-vfx/recipes/ripples.js';
import { createLens } from '../../skills/clarity-gl-vfx/recipes/lens.js';
import { curve, join, paint, solid, disc, tube, copies } from '../../skills/clarity-gl-models/recipes/build.js';
import { seeded } from '../../skills/clarity-gl-game/recipes/random.js';
import { createPass, readPixels } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
const W = 320, H = 240, canvas = document.createElement('canvas');
document.body.appendChild(canvas);
// ?gpu in the address: the same recipes, the same checks, drawn with WebGPU
const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
renderer.setSize(W, H);
const camera = new Camera(), root = new Node(), rand = seeded(1);
camera.perspective(45, W / H, 0.1, 60); camera.place([0, 1.6, 6], [0, 0.6, 0]);
const done = [], failed = [], lit = {};
const lens = createLens({ quality: 'high', autoScale: false, background: [0.01, 0.012, 0.02] });
const fx = lens({ renderer, scene: root, camera });
fx.setPixelRatio(1); fx.setSize(W, H);
const light = () => { const px = readPixels(renderer).data; let sum = 0, max = 0; for (let i = 0; i < px.length; i += 4) { const v = px[i] + px[i + 1] + px[i + 2]; sum += v; if (v > max) max = v; } return { mean: sum / (W * H * 3), max: max / 3 }; };

/** Make it, add it to the scene alone, draw it through the lens, and note how much light reached the screen. */
function attempt(name, make) {
  const before = renderer.stats.programs;
  try {
    const nodes = [].concat(make());
    root.children.length = 0; root.add(...nodes);
    fx.render(1 / 60);
    const l = light();
    lit[name] = Math.round(l.max);
    if (l.max < 8) failed.push(`${name}: drawn, but nothing reached the screen`); else done.push(name);
  } catch (e) { failed.push(`${name}: ${String(e.message).slice(0, 700)}`); }
  return renderer.stats.programs - before;
}

const lights = createLights();
lights.noShadows(renderer); lights.toScreen(false);
lights.sky('#9fb6ff', '#30281e', 0.8); lights.sun([4, 8, 5], '#fff0dd', 2.4);
const studio = createStudio();
const ball = solid(sphere(1, 3), 60);

attempt('build: a lathe from a curve, painted, joined, lit by standard()', () => {
  const profile = curve([[0.25, 0], [0.45, 0.4], [0.2, 1.0], [0.4, 1.5]], 6), vase = lathe([[0, 0], ...profile], 32);
  const tris = join(vase, translate(box(0.3, 0.3, 0.3), 1.2, 0.15, 0));
  return new Node(solid(tris, 50, { color: paint(tris, (x, y) => (y > 1 ? [1.2, 0.5, 0.2] : '#4f7cff')) }), standard(lights, { roughness: 0.4 }));
});
attempt('build: two hundred copies in one draw call', () => {
  const many = copies(solid(box(0.2, 0.6, 0.2), 0), 200, { colors: true });
  for (let i = 0; i < 200; i++) many.set(i, { position: [rand.range(-4, 4), 0.3, rand.range(-4, 2)], heading: rand() * 6.28, scale: rand.range(0.6, 1.4), color: [rand(), 1, rand()] });
  many.commit();
  return new Node(many.geometry, standard(lights, {}));
});
attempt('build: a disc and a tube, bent by nothing', () => [disc(8, 24), tube(6, 12)].map((t, i) => { const n = new Node(solid(t, 0), standard(lights, { side: 'double' })); n.position = [i * 2 - 1, 0.2, 0]; return n; }));
attempt('surfaces: a glass shell round a liquid, lit by the studio', () => { const [far, near] = glassPair(ball, studio); return [far, new Node(solid(sphere(0.8, 3), 60), liquid(studio, { absorb: [2.3, 9, 22], cloud: 0.2 })), near]; });
attempt('surfaces: a force field, struck', () => { const m = forceField(); m.hit([0, 0.5, 1]); m.update(0.2); return new Node(ball, m); });
attempt('surfaces: a thing half dissolved, climbing', () => { const m = dissolving(studio, { climb: true }); m.amount = 0.45; return new Node(ball, m); });
attempt('chunks: every chunk in one shader', () => {
  const pass = createPass(/* glsl */`
    in vec2 vUv; out vec4 o;
    ${NOISE}${VORONOI}${ROT}${FRESNEL}${FIRE}${DISSOLVE}${TRIPLANAR}${PALETTE}
    void main() {
      vec2 p = rot(0.3) * vUv * 6.0; vec2 cell = voronoi(p);
      float n = fbm(p) * 0.5 + fbm(vec3(p, 1.0)) * 0.25 + vnoise(p) * 0.1 + hash11(p.x) * 0.01 + hash13(vec3(p, 2.0)) * 0.01 + triplanar(vec3(p, 0.0), normalize(vec3(1.0, 2.0, 3.0)), 1.0) * 0.1;
      vec3 c = fire(n) * 0.2 + spirit(cell.y) * 0.1 + palette(n, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.33, 0.67)) * dissolve(n, 0.3, 0.05);
      c += burn(n, 0.3, 0.05) + fresnel(vec3(0.0, 0.0, 1.0), normalize(vec3(vUv - 0.5, 0.4)), 0.04) * cell.x;
      o = vec4(c, 1.0);
    }`);
  lens.after = ({ renderer: r, target }) => { pass.render(r, target); };
  return [];
});
lens.after = null;
for (const look of ['glow', 'puff', 'streak']) for (const blend of ['alpha', 'add']) {
  attempt(`particles: ${look}, ${blend}`, () => {
    const p = createParticles({ max: 200, look, blend, sort: look === 'puff' });
    for (let i = 0; i < 200; i++) p.emit({ position: [rand.range(-2, 2), rand.range(0, 2), rand.range(-1, 1)], velocity: [rand.range(-1, 1), rand.range(0, 2), 0], life: 2, size: [0.1, 0.25], color: [3, 2, 1, 0.9], colorEnd: [1, 0.2, 0.1, 0] });
    p.update(0.1, camera);
    return p.node;
  });
}
attempt('particles: straight to the screen (no lens)', () => {
  const p = createParticles({ max: 50, screen: true });
  for (let i = 0; i < 50; i++) p.emit({ position: [rand.range(-2, 2), rand.range(0, 2), 0], life: 2, size: 0.3 });
  p.update(0.1);
  return p.node;
});
attempt('bolt: lightning, with forks', () => { const b = createBolts({ max: 400, width: 0.06 }); b.strike([0, 3, 0], [0.4, -0.5, 0.5], { random: rand }); b.update(0.05); lit.boltFlash = +b.flash.toFixed(2); return b.node; });
attempt('flame: five tongues', () => { const f = createFlames({ max: 8, spirit: 0.5 }); for (let i = 0; i < 5; i++) f.set(i, { position: [i * 0.5 - 1, 0, 0], width: 0.3, height: 1.2 + 0.2 * i, seed: i }); f.count = 5; f.update(0.3); return f.node; });

// water: a drop travels. The height is read back from the float texture the feedback wrote.
let water = { alive: false };
try {
  const pond = createRipples(renderer, { size: 64, round: true });
  pond.drop(0.5, 0.5, 0.06, 0.8);
  for (let i = 0; i < 40; i++) pond.step();
  const read = createPass(/* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D tWater; uniform vec2 uWaterTexel; ${WATER}
    void main() { o = vec4(abs(waterHeight(tWater, vUv)) * 20.0, length(waterSlope(tWater, vUv, uWaterTexel)) * 40.0, waterFoam(tWater, vUv), 1.0); }`, { tWater: pond.uniform, uWaterTexel: { value: pond.texel } });
  read.render(renderer, null);
  const l = light();
  water = { alive: pond.alive, moved: Math.round(l.max) };
  (pond.alive && l.max < 8 ? failed : done).push('ripples: a drop spreads' + (pond.alive && l.max < 8 ? ': the water did not move' : ''));
  pond.dispose();
} catch (e) { failed.push('ripples: ' + String(e.message).slice(0, 700)); }

window.__bench = { done, failed, lit, water, programs: renderer.stats.programs, calls: renderer.stats.calls, three: !!globalThis.__THREE__, backend: renderer.backend };
})().catch((e) => { window.__bench = { done: [], failed: ['the bench did not start: ' + (e && e.message)], lit: {}, water: {}, programs: 0, calls: 0, three: false, backend: null }; });
