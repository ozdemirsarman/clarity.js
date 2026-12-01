/**
 * Many lamps (packages/clarity-gl/src/many.js): the side that needs no GPU. The cells are worked out
 * here as the shader looks them up, and held to what must be true of them: a lamp is in the cell of
 * every point it reaches, and in none it cannot reach; a lamp off the screen or behind the eye is in
 * none. Every lit material, made before or after, is given the lines once, and they translate for
 * WebGPU. And <Scene manyLamps={ manyLamps }> puts the lamps that cast a shadow among the eight,
 * nearest to the eye first, and every other lamp into the cells.
 * That the GPU gives the same picture with the lamps in the cells as with them among the eight is
 * tested on a real GPU: tests/e2e/run.mjs, "Many lamps".
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// the lamps the shader adds up at world point P, after update(camera): as the GLSL in many.js finds them
function lampsAt(lights, P) {
  const u = lights.uniforms, vp = u.uCellVP.value, row = u.uCellRow.value, [X, Y, Z, span] = u.uCellGrid.value, [near] = u.uCellNear.value;
  const c = [0, 1, 2, 3].map((r) => vp[r] * P[0] + vp[4 + r] * P[1] + vp[8 + r] * P[2] + vp[12 + r]);
  const s = [Math.min(0.9999, Math.max(0, c[0] / Math.max(c[3], 1e-5) * 0.5 + 0.5)), Math.min(0.9999, Math.max(0, c[1] / Math.max(c[3], 1e-5) * 0.5 + 0.5))];
  const far = Math.max(-(row[0] * P[0] + row[1] * P[1] + row[2] * P[2] + row[3]), near);
  const cz = Math.min(Z - 1, Math.max(0, Math.floor(Math.log(far / near) / span * Z)));
  const cell = Math.floor(s[0] * X) + Math.floor(s[1] * Y) * X;
  const cells = u.tLampCells.value, at = (cz * cells.width + cell) * 4, first = cells.data[at], count = cells.data[at + 1];
  const list = u.tLampList.value.data, out = [];
  for (let j = 0; j < count; j++) out.push(list[first + j]);
  return out;
}

async function eye(G, at = [0, 2, 10], to = [0, 0, 0]) {
  const camera = new G.Camera();
  camera.perspective(50, 16 / 9, 0.1, 200);
  camera.place(at, to);
  return camera;
}

t('ML1: the cells: a lamp is in the cell of every point it reaches and in none far from it; a lamp off the screen, behind the eye or put out is in none; reach 0 is cut where the light adds almost nothing; a cone keeps its way and edges', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), many = G.manyLamps(lights, { most: 64, cells: [16, 9, 24] }), camera = await eye(G);
  assert(G.manyLamps(lights) === many, 'asked again for the same lights: the same lamps');
  many.point(0, [0, 0, 0], '#ffffff', 2, 3);                   // in the middle of the picture, reach 3
  many.point(1, [4, 0.5, -6], '#ffaa00', 2, 2);                 // to the right, further away
  many.point(2, [0, 2, 30], '#ffffff', 5, 4);                   // behind the eye
  many.point(3, [400, 0, 0], '#ffffff', 5, 4);                  // far off to one side: off the screen
  many.point(4, [-3, 0, 2], '#ffffff', 0, 4);                   // put out: no strength
  many.point(5, [-2, 0, -2], '#ffffff', 1, 0, 2);               // no reach of its own
  many.count = 6;
  many.update(camera);
  for (const [P, want] of [[[0, 0, 0], 0], [[2.5, 0, 0], 0], [[0, 2.9, 0], 0], [[4, 0.5, -6], 1], [[4, 0.5, -4.5], 1], [[-2, 0, -2], 5]]) {
    assert(lampsAt(lights, P).includes(want), `the point ${P} is reached by lamp ${want}: its cell has ${lampsAt(lights, P)}`);
  }
  // a point the lamp cannot reach, well out of its box, does not carry it
  assert(!lampsAt(lights, [0, 0, -40]).includes(0) && !lampsAt(lights, [-8, 0, 0]).includes(0), 'far from lamp 0: not in those cells');
  const everywhere = new Set(Array.from(lights.uniforms.tLampList.value.data.slice(0, many.stats.entries)));
  assert(!everywhere.has(2) && !everywhere.has(3) && !everywhere.has(4), 'behind the eye, off the screen, put out: in no cell: ' + [...everywhere]);
  assertEqual(many.stats.lamps, 3, 'three lamps in the picture');
  // reach 0: strength 1, fading with the square: it ends where it adds less than 0.004, √250 ≈ 15.8 away
  assert(lampsAt(lights, [-2, 0, -14]).includes(5) && !lampsAt(lights, [-2, 0, -60]).includes(5), 'a lamp with no reach of its own is cut where it adds almost nothing');
  // a cone: its way and the cosines of its edges in its row of the table
  many.spot(6, [0, 3, 0], [0, 0, 0], '#ffffff', 4, { angle: 30, penumbra: 0.5, reach: 6 });
  const row = Array.from(lights.uniforms.tLampTable.value.data.slice(6 * 16, 6 * 16 + 16));
  assert(Math.abs(row[9] + 1) < 1e-6 && Math.abs(row[11] - Math.cos(Math.PI / 6)) < 1e-6 && Math.abs(row[12] - Math.cos(Math.PI / 12)) < 1e-6 && row[3] === 6, 'pointing down, edge at 30°, full strength inside 15°: ' + row);
  many.off(0); many.update(camera);
  assert(!lampsAt(lights, [0, 0, 0]).includes(0), 'put out: gone from its cells');
});

t('ML2: three hundred lamps on a grid: every point of the floor in the picture has the lamps within reach in its cell, and the busiest cell holds a few dozen at most, not all of them', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), many = G.manyLamps(lights, { most: 400 }), camera = await eye(G, [0, 12, 28], [0, 0, 0]);
  const lamps = [];
  for (let x = 0; x < 20; x++) for (let z = 0; z < 15; z++) lamps.push([x * 2 - 19, 0.5, z * 2 - 14]);
  lamps.forEach((p, i) => many.point(i, p, '#ffd8a0', 1.5, 2.2));
  many.count = lamps.length; many.update(camera);
  assert(many.stats.lamps > 250, 'most of them are in the picture: ' + many.stats.lamps);
  assert(many.stats.busiest < 60, 'a cell has a few dozen lamps at most, not all three hundred: ' + many.stats.busiest);
  let missing = 0, checked = 0;
  const vp = camera.viewProjection, onScreen = (P) => { const c = [0, 1, 3].map((r) => vp[r] * P[0] + vp[4 + r] * P[1] + vp[8 + r] * P[2] + vp[12 + r]); return c[2] > 0 && Math.abs(c[0] / c[2]) <= 1 && Math.abs(c[1] / c[2]) <= 1; };
  for (let x = -18; x <= 18; x += 0.75) for (let z = -13; z <= 13; z += 0.75) {
    const P = [x, 0, z];
    if (!onScreen(P)) continue;                                // a point off the screen is not drawn: its cell is the edge's
    const here = lampsAt(lights, P);
    lamps.forEach((p, i) => { if (Math.hypot(p[0] - P[0], p[1] - P[1], p[2] - P[2]) < 2.2) { checked++; if (!here.includes(i)) missing++; } });
  }
  assertEqual(missing, 0, `every lamp that reaches a point is in its cell (${checked} looked at)`);
});

t('ML3: the lines: every lit material made with the lights, before or after, adds up the lamps of its cell once, and so does one of your own given to include(); a cartoon is lit its own way; the WebGPU translation has them', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), early = G.standard(lights, { color: '#808080' }), oily = G.physical(lights, { iridescence: 1 });
  assert(!early.fragment.includes('manyLight('), 'none asked: no lines');
  G.manyLamps(lights);
  const late = G.standard(lights, {}), pictured = G.textured(lights, {}), drawn = G.toon(lights, {});
  const once = (m) => m.fragment.split('vec3 manyLight(').length === 2 && m.fragment.split('manyLight(').length === 3 && m.uniforms.tLampTable === lights.uniforms.tLampTable;
  assert(once(early) && once(oily) && once(late) && once(pictured), 'the materials made before and after: the lines, once each');
  assert(!drawn.fragment.includes('manyLight('), 'a cartoon is lit its own way');
  G.areaLight(lights, {});
  const both = G.standard(lights, {});
  assert(once(both) && both.fragment.includes('areaLit('), 'beside area lights');
  const own = G.material({ uniforms: lights.uniforms, vertex: 'in vec3 position; void main() { gl_Position = vec4(position, 1.0); }', fragment: 'out vec4 o;\n' + G.LIGHTS + '\nvoid main() { o = vec4(shade(vec3(0.5), vec3(0.0, 1.0, 0.0), vec3(0.0), vec3(0.0, 0.0, 1.0), 1.0, 0.0), 1.0); }' });
  assert(!own.fragment.includes('manyLight(') && G.manyLamps(lights).include(own) === own && once(own), 'a material of your own that calls shade(): given to include(), it has them too');
  for (const m of [early, both, pictured, own]) { const w = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }); assert(/manyLight/.test(w.fragment) && /textureLoad\(tLampList/.test(w.fragment), 'the WebGPU shader has it'); }
});

t('ML4: <Scene manyLamps={ manyLamps }>: twenty lamps are all lit, the ones that cast a shadow among the eight nearest the eye first; without it the scene lights eight and says so; lamps that leave go out, and so do all of them when manyLamps is taken away', async () => {
  const kit = await glForTests(), { G } = kit;
  const source = `
    component App(useMany) {
      state n = 20
      state many = useMany
      const lamps = Array.from({ length: 20 }, (_, i) => ({ id: i, x: i - 10, cast: i % 5 === 0 }))
      render {
        <div>
          <button id="fewer" on:click={ n = 6 }>{ "fewer" }</button>
          <button id="plain" on:click={ many = false }>{ "plain" }</button>
          <Scene camera={ { position: [-10, 2, 6], lookAt: [-10, 0, 0] } } shadows manyLamps={ many ? manyLamps : undefined } onCreated={ globalThis.__created }>
            <list items={ lamps.slice(0, n) } key="id">
              <PointLight position={ [item.x, 1, 0] } color="#ffffff" intensity={ 2 } distance={ 3 } castShadow={ item.cast } />
            </list>
            <Mesh geometry="box" args={ [30, 0.2, 4] } />
          </Scene>
        </div>
      }
    }`;
  const warned = [], warn = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  try {
    const m = await kit.mountWith(source, { useMany: false }, 'manyLamps');
    const api = m.api(), u = api.lights.uniforms;
    api.render(); await flush();
    assert(!u.tLampTable && warned.some((w) => /over 8 lamps: use manyLamps/.test(w)), 'without manyLamps: eight, and it says so: ' + warned.join(' | '));
    m.unmount();

    const k = await kit.mountWith(source, { useMany: true }, 'manyLamps');
    const api2 = k.api(), u2 = api2.lights.uniforms;
    api2.render(); await flush();
    const slots = [0, 1, 2, 3].map((i) => u2.uPointPos.value[i * 4]);
    assert(slots[0] === -10 && slots[1] === -5 && u2.uPointLight.value[2 * 4] > 0 && u2.uPointLight.value[3 * 4] > 0, 'the four lamps that cast are among the eight, nearest the eye first: ' + slots);
    assert(u2.tLampTable, 'the cells are there');
    const many = api2.lights._owned && [...api2.lights._owned].find((o) => o && o.most && o.update);
    assertEqual(many.count, 16, 'the sixteen that do not cast are in the cells');
    k.app.querySelector('#fewer').click(); await flush(); api2.render(); await flush();
    assertEqual(many.count, 4, 'six lamps left: two cast, four in the cells');
    k.app.querySelector('#plain').click(); await flush(); api2.render(); await flush();
    assert(many.count === 0 && u2.uCellGrid.value[0] === 0, 'manyLamps taken away: the cells are put out, and the surfaces stop looking at them');
    k.unmount();
  } finally { console.warn = warn; }
});
