/**
 * A light with an area (packages/clarity-gl/src/arealight.js): the side that needs no GPU. Its
 * arithmetic, worked out here as the shader does it, is held to what is known of a glowing
 * rectangle: the closed form under its middle, the rectangle added up piece by piece where it
 * goes below the horizon, nothing behind it. And the lights are told of it rightly: every lit
 * material, made before or after, carries its lines, with the surroundings or without.
 * That the shader gives these same numbers is tested on a real GPU: tests/e2e/area-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';
import { areaSeen, areaLit, areaAddedUp } from './area-math.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

t('AL1: what a glowing rectangle gives a matte surface: the closed form under its middle, all of the light when it fills the sky, the rectangle added up piece by piece when it leans, stands to one side or goes below the horizon; nothing behind it', async () => {
  await glForTests();
  const up = [0, 1, 0], P = [0, 0, 0];
  // straight under the middle of a rectangle 2a × 2b at height h, level: four times the corner formula
  for (const [a, b, h] of [[1, 0.5, 3], [2, 2, 1], [0.1, 0.3, 5], [30, 40, 2]]) {
    const A = Math.hypot(a, h), B = Math.hypot(b, h), known = 2 / Math.PI * (a / A * Math.atan(b / A) + b / B * Math.atan(a / B));
    const seen = areaSeen(P, up, [0, h, 0], [a, 0, 0], [0, 0, b]);                       // cross(X, Y) = (0, -ab, 0): it glows down
    assert(Math.abs(seen.share - known) < 1e-9, `a ${2 * a} × ${2 * b} light ${h} above: ${seen.share}, known ${known}`);
  }
  assert(Math.abs(areaSeen(P, up, [0, 0.01, 0], [500, 0, 0], [0, 0, 500]).share - 1) < 1e-4, 'a light that fills the sky gives all it has');
  // far away and small it is a lamp: its size over π, times how squarely it shines and is shone on
  const far = areaSeen(P, up, [0, 40, 0], [0.5, 0, 0], [0, 0, 0.5]);
  assert(Math.abs(far.share - 1 / (Math.PI * 1600)) / far.share < 1e-3 && Math.abs(far.size - 1 / 1600) / far.size < 1e-3, 'a small light far away: its area over the distance squared: ' + far.size);
  // leaning, to one side, cut by the horizon: against the rectangle added up piece by piece
  let cut = 0;
  for (const [at, X, Y, N] of [
    [[2, 3, 1], [1, 0, 0], [0, 0, 0.6], up],                        // level, off to one side
    [[0, 2, -3], [1.5, 0, 0], [0, 0.6, 0.8], up],                   // leaning towards the point
    [[0, 0.5, -2], [1, 0, 0], [0, 1.5, 0], up],                     // upright on a wall, its lower third below the floor
    [[3, 0, 0], [0, 0, 1], [0, 2, 0], up],                          // upright, half of it below the floor
    [[0, 2, 0], [1, 0, 0], [0, 0, 1], unit([0.9, 0.2, 0.1])],       // over a wall that faces away from most of it
  ]) {
    const seen = areaSeen(P, N, at, X, Y), piecewise = areaAddedUp(P, N, at, X, Y);
    assert(piecewise > 0.01 && Math.abs(seen.share - piecewise) < 2e-4 + 2e-3 * piecewise, `at ${at}: ${seen.share} by the edges, ${piecewise} piece by piece`);
    if (at[1] < 1) cut++;
  }
  assertEqual(cut, 2, 'two of those go below the horizon');
  assertEqual(areaSeen(P, up, [0, 3, 0], [0, 0, 1], [1, 0, 0]).share, 0, 'behind it: it glows to its front only');
  assertEqual(areaSeen(P, up, [0, -3, 0], [1, 0, 0], [0, 0, -1]).share, 0, 'all of it below the horizon');
  // the shiny part: a mirror shows the light as bright as it is, where the mirror's ray meets it, and not beside it
  const light = [2, 2, 2], steel = [0.56, 0.57, 0.58], black = [0, 0, 0], at = [0, 3, 0], X = [1, 0, 0], Y = [0, 0, 0.5];
  const eye = unit([0.2, 1, 0.1]), inside = areaLit(P, up, eye, at, X, Y, light, black, steel, 0), F = 0.56 + 0.44 * Math.pow(1 - eye[1], 5);
  assert(Math.abs(inside[0] - 2 * F) < 0.01 * 2 * F, `a mirror shows the light at its own brightness, less what the steel keeps: ${inside[0]} against ${2 * F}`);
  assert(areaLit(P, up, unit([2, 1, 0]), at, X, Y, light, black, steel, 0)[0] < 1e-4, 'and beside its picture in the mirror, nothing');
  // rough, small and far, it is a lamp of its size
  const lamp = areaLit(P, up, up, [0, 40, 0], [0.5, 0, 0], [0, 0, 0.5], light, black, steel, 0.6), a = 0.36, point = 2 * (1 / 1600) * 0.56 * (1 / (Math.PI * a * a)) * 0.25;
  assert(Math.abs(lamp[0] - point) < 0.01 * point, `rough, small and far: a lamp of its size: ${lamp[0]} against ${point}`);
});
function unit(a) { const l = Math.hypot(...a); return a.map((v) => v / l); }

t('AL2: areaLight() tells a set of lights: every lit material, made before or after, with surroundings given first or later, carries its lines once; it faces its target, keeps its place among at most four, and goes dark when disposed', async () => {
  const { G } = await glForTests(), { areaLight, AREA_LIGHTS, createLights, standard, textured, physical, toon } = G;
  const lights = createLights(), early = standard(lights, { color: '#808080' }), oily = physical(lights, { iridescence: 1 });
  assert(!early.fragment.includes('areaLit('), 'no area light: no lines of it');
  const panel = areaLight(lights, { position: [0, 3, 0], target: [0, 0, 0], width: 2, height: 1, color: [1, 0.5, 0.25], intensity: 4 });
  const late = standard(lights, {}), pictured = textured(lights, {}), drawn = toon(lights, {});
  const once = (m, of = lights) => m.fragment.split('areaLit(').length === 3 && m.fragment.split('uniform vec4 uAreaAt').length === 2 && m.uniforms.uAreaAt === of.uniforms.uAreaAt;
  assert(once(early) && once(oily) && once(late) && once(pictured), 'the materials made before it and after it: its lines, once each');
  assert(!drawn.fragment.includes('areaLit('), 'a cartoon is lit its own way: not by it');
  // surroundings given afterwards: both are told to a material made later still; and the other way round
  G.useEnvironment(lights, G.createEnvironment(() => [1, 1, 1], { size: 8, levels: 2, samples: 2 }));
  const both = physical(lights, { anisotropy: 0.5 });
  assert(once(both) && both.defines.ENV === 1 && early.defines.ENV === 1 && once(early), 'with surroundings given afterwards: both');
  const other = createLights(); G.useEnvironment(other, G.createEnvironment(() => [1, 1, 1], { size: 8, levels: 2, samples: 2 }));
  const first = textured(other, {}); areaLight(other, {}); const second = textured(other, {});
  assert(once(first, other) && once(second, other) && first.defines.ENV === 1 && second.defines.ENV === 1 && second.fragment.includes('envLight('), 'with surroundings given first: both');
  second.set({ map: new G.Texture({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }) });
  assert(once(second, other), 'a picture laid on it afterwards: still once');
  // both renderers' compilers are given it
  for (const m of [early, both, second]) { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(/areaLit/.test(w.fragment) && /areaPut/.test(w.fragment), 'the WebGPU shader has it'); }
  // where it is and which way it faces
  const u = lights.uniforms, near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-6), four = (box, i = 0) => Array.from(box.value.slice(i * 4, i * 4 + 4));
  assert(near(four(u.uAreaAt), [0, 3, 0, 1]) && near(four(u.uAreaX), [1, 0, 0, 0]) && near(four(u.uAreaY), [0, 0, 0.5, 0]) && near(four(u.uAreaLight), [4, 2, 1, 0]), 'facing straight down: its width along x, its height along z: ' + [four(u.uAreaX), four(u.uAreaY)].join(' · '));
  const X = four(u.uAreaX), Y = four(u.uAreaY), face = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  assert(face[1] < 0, 'it glows towards its target');
  panel.set({ position: [0, 2, 5], target: [0, 2, 0], width: 3 });
  assert(near(four(u.uAreaY), [0, 0.5, 0, 0]) && Math.abs(four(u.uAreaX)[0]) === 1.5 && near(panel.corners()[0].map(Math.abs), [1.5, 1.5, 5]), 'upright on a wall: its top is up: ' + JSON.stringify(panel.corners()));
  panel.set({ on: false }); assertEqual(four(u.uAreaAt)[3], 0, 'put out'); panel.set({ on: true, intensity: 0 }); assertEqual(four(u.uAreaAt)[3], 0, 'no light: nothing to work out');
  panel.set({ intensity: 1 });
  // four at most; a place given up is taken again
  const more = [1, 2, 3].map(() => areaLight(lights, {}));
  assertEqual(AREA_LIGHTS, 4);
  let said = ''; try { areaLight(lights, {}); } catch (e) { said = e.message; }
  assert(/at most 4/.test(said), 'a fifth is refused in words: ' + said);
  more[1].dispose(); assertEqual(four(u.uAreaAt, 2)[3], 0, 'disposed: dark');
  const again = areaLight(lights, { position: [9, 9, 9] }); assert(near(four(u.uAreaAt, 2), [9, 9, 9, 1]), 'and its place is taken again');
  again.dispose(); again.dispose(); more[0].dispose(); more[2].dispose(); panel.dispose();
  assert([0, 1, 2, 3].every((i) => four(u.uAreaAt, i)[3] === 0), 'all put out');
});

t('AL3: <AreaLight> in a <Scene>: lit when it joins the scene, it follows state, and goes out when it leaves', async () => {
  const kit = await glForTests();
  const m = await kit.mountWith(`
    component App() {
      state bright = 4
      state on = true
      render {
        <div>
          <button id="dim" on:click={ bright = 1.5 }>{ "dim" }</button>
          <button id="off" on:click={ on = false }>{ "off" }</button>
          <Scene camera={ { position: [0, 2, 10] } } onCreated={ globalThis.__created }>
            <when cond={ on }>
              <AreaLight position={ [0, 3, 0] } target={ [0, 0, 0] } width={ 2 } height={ 1 } color={ [1, 0.5, 0.25] } intensity={ bright } />
            </when>
            <Mesh geometry="box" args={ [1, 1, 1] } ref={ (n) => { globalThis.__alBox = n } } />
          </Scene>
        </div>
      }
    }`, {}, 'AreaLight');
  const api = m.api(), u = api.lights.uniforms, four = (box) => Array.from(box.value.slice(0, 4)), near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-6);
  assert(u.uAreaAt && near(four(u.uAreaAt), [0, 3, 0, 1]) && near(four(u.uAreaX), [1, 0, 0, 0]) && near(four(u.uAreaLight), [4, 2, 1, 0]), 'it is lit, where and as it is written: ' + (u.uAreaAt && four(u.uAreaAt)));
  assert(globalThis.__alBox.material.fragment.includes('areaLit('), 'and the scene\'s mesh is lit by it');
  m.app.querySelector('#dim').click(); await flush();
  assert(near(four(u.uAreaLight), [1.5, 0.75, 0.375, 0]), 'intensity is state: ' + four(u.uAreaLight));
  m.app.querySelector('#off').click(); await flush();
  assertEqual(four(u.uAreaAt)[3], 0, 'taken out of the scene: dark');
  m.unmount(); delete globalThis.__alBox;
});
