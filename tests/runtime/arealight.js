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

t('AL1b: a disc and a tube: under the middle of a level disc the known share r² / (r² + h²), all of the light when it fills the sky, an ellipse added up piece by piece; a thin tube against the sum along its length, alike from every side of it, nothing from its end; a mirror shows each where it is', async () => {
  await glForTests();
  const up = [0, 1, 0], P = [0, 0, 0];
  // a level disc of radius r at height h, straight over the point
  for (const [r, h] of [[1, 3], [0.5, 1], [2, 0.7], [0.2, 6]]) {
    const known = r * r / (r * r + h * h), seen = areaSeen(P, up, [0, h, 0], [r, 0, 0], [0, 0, r], 2);
    assert(Math.abs(seen.share - known) < 0.004 * known + 1e-6, `a disc of radius ${r}, ${h} above: ${seen.share}, known ${known}`);
  }
  assert(Math.abs(areaSeen(P, up, [0, 0.01, 0], [500, 0, 0], [0, 0, 500], 2).share - 1) < 1e-3, 'a disc that fills the sky gives all it has');
  assertEqual(areaSeen(P, up, [0, 3, 0], [0, 0, 1], [1, 0, 0], 2).share, 0, 'behind it: a disc glows to its front only');
  // an ellipse off to one side, leaning: against the ellipse added up piece by piece
  const at = [1.5, 2.5, -1], X = [1.2, 0, 0], Y = [0, 0.3, 0.5], n = 500, face = unit([X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]);
  let sum = 0;
  const piece = 4 * Math.hypot(...X) * Math.hypot(...Y) / (n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = (i + 0.5) / n * 2 - 1, b = (j + 0.5) / n * 2 - 1;
    if (a * a + b * b > 1) continue;
    const d = [at[0] + X[0] * a + Y[0] * b, at[1] + X[1] * a + Y[1] * b, at[2] + X[2] * a + Y[2] * b], r2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], r = Math.sqrt(r2), on = d[1] / r, off = -(face[0] * d[0] + face[1] * d[1] + face[2] * d[2]) / r;
    if (on > 0 && off > 0) sum += on * off * piece / r2;
  }
  const ellipse = areaSeen(P, up, at, X, Y, 2).share;
  assert(sum / Math.PI > 0.01 && Math.abs(ellipse - sum / Math.PI) < 0.01 * sum / Math.PI, `an ellipse, leaning and to one side: ${ellipse} round its twelve corners, ${sum / Math.PI} piece by piece`);
  // a thin tube, level, its middle straight over the point: a line of light of that thickness
  for (const [a, rho, h] of [[1.5, 0.02, 2], [0.5, 0.01, 1], [4, 0.03, 3]]) {
    const known = 2 * rho / Math.PI * (a / (a * a + h * h) + Math.atan(a / h) / h), seen = areaSeen(P, up, [0, h, 0], [a, 0, 0], [0, rho, 0], 3);
    assert(Math.abs(seen.share - known) < 0.003 * known, `a tube ${2 * a} long and ${2 * rho} thick, ${h} above: ${seen.share}, known ${known}`);
  }
  // it shines all round: the same from below, from either side, and whichever way its "top" was said to be
  const tube = (P2, N2, Yt) => areaSeen(P2, N2, [0, 2, 0], [1, 0, 0], Yt, 3).share;
  const below = tube([0, 0, 0], up, [0, 0.05, 0]);
  assert(Math.abs(tube([0, 0, 0], up, [0, 0, 0.05]) - below) < 1e-12 && Math.abs(tube([0, 4, 0], [0, -1, 0], [0, 0.05, 0]) - below) < 1e-9 && Math.abs(tube([0, 2, 2], [0, 0, -1], [0, 0.05, 0]) - below) < 1e-9, 'a tube lights what is under it, over it and beside it alike');
  assertEqual(tube([5, 2, 0], [-1, 0, 0], [0, 0.05, 0]), 0, 'looked at along its length it is an end, which does not glow');
  // a mirror: the disc where the mirror's ray meets it and not beside it; the tube along its length and not past its ends
  const light = [2, 2, 2], steel = [0.56, 0.57, 0.58], black = [0, 0, 0], eye = unit([0.1, 1, 0.1]), F = 0.56 + 0.44 * Math.pow(1 - eye[1], 5);
  const inDisc = areaLit(P, up, eye, [0, 3, 0], [1, 0, 0], [0, 0, 1], light, black, steel, 0, 2);
  assert(Math.abs(inDisc[0] - 2 * F) < 0.01 * 2 * F, `a mirror shows the disc at its own brightness: ${inDisc[0]} against ${2 * F}`);
  // the corner of the square round the disc is in the square's picture and not in the disc's
  const toCorner = unit([-0.85, 3, -0.85].map((v, k) => (k === 1 ? v : -v))), corner = areaLit(P, up, toCorner, [0, 3, 0], [1, 0, 0], [0, 0, 1], light, black, steel, 0, 2), square = areaLit(P, up, toCorner, [0, 3, 0], [1, 0, 0], [0, 0, 1], light, black, steel, 0, 1);
  assert(corner[0] < 1e-3 && square[0] > 1, `a disc has no corners: ${corner[0]} where the square shows ${square[0]}`);
  const onTube = areaLit(P, up, unit([-0.8, 2, 0]), [0, 2, 0], [1, 0, 0], [0, 0.05, 0], light, black, steel, 0.05, 3), pastEnd = areaLit(P, up, unit([-1.6, 2, 0]), [0, 2, 0], [1, 0, 0], [0, 0.05, 0], light, black, steel, 0.05, 3), beside = areaLit(P, up, unit([0, 2, -0.6]), [0, 2, 0], [1, 0, 0], [0, 0.05, 0], light, black, steel, 0.05, 3);
  assert(onTube[0] > 0.2 && pastEnd[0] < onTube[0] * 0.02 && beside[0] < onTube[0] * 0.02, `a tube's glint lies along it: ${onTube[0]} on it, ${pastEnd[0]} past its end, ${beside[0]} beside it`);
});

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

t('AL4: areaShadows(): every lit material, made before or after, carries its lines once, after the area lights\' own; each light that casts gets a tile of the map, drawn from its middle to its front; a light left out, dark or not of these lights casts none; the lines translate for WebGPU; and <AreaLight shadows={ areaShadows }> draws the maps of the scene\'s casting lights before every picture', async () => {
  const kit = await glForTests(), { G } = kit;
  const lights = G.createLights(), before = G.standard(lights, { color: '#ffffff' });
  assert(G.areaShadows(lights, null, new G.Node(), { which: [] }) === lights && !lights.uniforms.uAreaCast, 'with no area light there is nothing to do');
  const panel = G.areaLight(lights, { position: [0, 3, 0], target: [0, 0, 0], width: 2, height: 1, intensity: 4 }), side = G.areaLight(lights, { position: [4, 1, 0], target: [0, 1, 0], width: 1, height: 1 }), dark = G.areaLight(lights, { position: [0, 5, 0], on: false });
  const other = G.areaLight(G.createLights(), { position: [0, 1, 0] });
  const calls = [], made = [], drawn = [];
  const fake = { target: (w, h, o) => { const t = { w, h, o, depthTexture: { of: made.length }, disposed: false, dispose() { t.disposed = true; } }; made.push(t); return t; }, setTarget() {}, clear() {}, viewport: (...v) => calls.push(v.join()), render: (root, cam, o) => drawn.push({ cam, o }) };
  const root = new G.Node();
  G.areaShadows(lights, fake, root, { which: [panel, side, dark, other], size: 256, bias: 0.02, near: 0.1, far: 30 });
  const u = lights.uniforms, cast = Array.from(u.uAreaCast.value).map((v) => +v.toFixed(3));
  assertEqual(`${made.length} ${made[0].w}x${made[0].h} ${made[0].o.depth}`, '1 1024x256 texture', 'one map of four tiles side by side, its depth to be read');
  assertEqual(cast.join(), '1,0.02,0.1,30,1,0.02,0.1,30,0,0,0,0,0,0,0,0', 'the two that are lit and of these lights cast; the dark one and the stranger do not');
  assertEqual(calls.join(' | '), '0,0,256,256 | 256,0,256,256 | ', 'a tile each, and the whole picture again after');
  assert(drawn.length === 2 && drawn.every((d) => d.o.layers === 2 && d.o.override) && u.tAreaShadow.value === made[0].depthTexture && u.uAreaMap.value[0] === 256, 'drawn with the material that keeps depth alone, of what casts');
  // each map looks from the light's middle to its front: a point in front of it is at the middle of its tile, as far as it is
  const seen = (slot, q) => { const m = u.uAreaVP.value.subarray(slot * 16, slot * 16 + 16), c = [0, 1, 2, 3].map((r) => m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2] + m[12 + r]); return [c[0] / c[3], c[1] / c[3], c[3]]; };
  const under = seen(0, [0, 0, 0]), beside = seen(1, [0, 1, 0]), behind = seen(0, [0, 6, 0]), right = seen(0, [1, 0, 0]), top = seen(0, [0, 0, 1]);
  assert(Math.abs(under[0]) < 1e-5 && Math.abs(under[1]) < 1e-5 && Math.abs(under[2] - 3) < 1e-4 && Math.abs(beside[2] - 4) < 1e-4 && behind[2] < 0, `the floor under the panel is at the middle of its map, three away; what is behind it is behind: ${under.map((v) => +v.toFixed(3))}, ${behind[2].toFixed(2)}`);
  assert(Math.abs(Math.abs(right[0]) - (1 / 3) / Math.tan(75 * Math.PI / 180)) < 1e-4 && Math.abs(right[1]) < 1e-5 && Math.abs(top[1] - (1 / 3) / Math.tan(75 * Math.PI / 180)) < 1e-4, `its map sees 150° across, its top the light's own top: ${right.map((v) => +v.toFixed(4))}, ${top.map((v) => +v.toFixed(4))}`);
  // the lines: once in every material, after the area lights' own, and in one made later
  const after = G.physical(lights, { color: '#ffffff' }), count = (m, what) => m.fragment.split(what).length - 1;
  for (const m of [before, after]) assert(count(m, 'float areaShade(') === 1 && count(m, 'uAreaLight[i].rgb * areaShade(i, P, N)') === 1 && m.fragment.indexOf('float areaShade(') < m.fragment.indexOf('vec3 areaLit(') && m.uniforms.tAreaShadow === u.tAreaShadow, 'a lit material carries the lines once, before the area lights\' own');
  G.areaShadows(lights, fake, root, { which: [panel] });
  assert(count(before, 'float areaShade(') === 1 && made.length === 2 && made[0].disposed && made[1].w === 2048 && Array.from(u.uAreaCast.value.slice(4, 8)).join() === '0,0,0,0', 'asked again at another size: a new map, the old one given back; the light left out casts none; the lines are not added twice');
  const wgsl = translate({ vertex: before.vertex, fragment: before.fragment, defines: before.defines });
  assert(/areaShade/.test(wgsl.fragment) && /areaFar/.test(wgsl.fragment), 'the lines translate for WebGPU');
  lights.dispose();
  assert(made[1].disposed, 'the lights\' end is the map\'s end');
  // in a <Scene>
  const asked = [];
  globalThis.__areaShadows = (l, renderer, top, options) => { asked.push({ which: options.which.length, size: options.size, top: top.children.length > 0 && !top.parent }); return l; };
  const m = await kit.mountWith(`
    component App() {
      state on = true
      render {
        <div>
          <button id="off" on:click={ on = false }>{ "off" }</button>
          <Scene camera={ { position: [0, 2, 10] } } onCreated={ globalThis.__created }>
            <AreaLight position={ [0, 3, 0] } target={ [0, 0, 0] } shadows={ globalThis.__areaShadows } mapSize={ 1024 } />
            <when cond={ on }><AreaLight position={ [2, 3, 0] } target={ [2, 0, 0] } shadows={ globalThis.__areaShadows } /></when>
            <AreaLight position={ [-2, 3, 0] } target={ [-2, 0, 0] } />
            <Mesh geometry="box" args={ [1, 1, 1] } />
          </Scene>
        </div>
      }
    }`, {}, 'AreaLight');
  const api = m.api();
  api.invalidate('a test'); await flush(); await new Promise((r) => setTimeout(r, 40));
  assert(asked.length >= 1 && asked[asked.length - 1].which === 2 && asked[asked.length - 1].size === 1024 && asked[asked.length - 1].top, 'before a picture the two lights that ask cast, in one go, with the larger of their maps, over the whole scene: ' + JSON.stringify(asked[asked.length - 1]));
  m.app.querySelector('#off').click(); await flush(); api.invalidate('a test'); await flush(); await new Promise((r) => setTimeout(r, 40));
  assertEqual(asked[asked.length - 1].which, 1, 'one taken out of the scene: one casts');
  m.unmount(); delete globalThis.__areaShadows;
});
