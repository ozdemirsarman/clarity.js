/**
 * 0.12 — the scene as markup (@clarity-js/gl), the shared frame clock and input, run in jsdom.
 *
 * The package source is copied into tests/.tmp-gl/ with the `@ozsarman/clarityjs/*` imports
 * pointed at this repo's src/ (the same module URLs the compiled components use), so components,
 * the package and the tests share one runtime and one clock. jsdom has no WebGL, so a stand-in
 * context answers every call: the real renderer runs against it (programs "compile", buffers are
 * made and freed, draws are counted) while every scene assertion is made on real Nodes.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load, container, flush, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const PKG = path.join(ROOT, 'packages/clarity-gl/src');
const TMP = path.join(ROOT, 'tests/.tmp-gl');
const GAMELOOP_URL = pathToFileURL(path.join(SRC, 'game-loop.js')).href;
const INPUT_URL = pathToFileURL(path.join(SRC, 'input.js')).href;

let G = null;      // the package
let GL = null;     // src/game-loop.js
let IN = null;     // src/input.js
let INDEX_URL = null;

async function setup() {
  if (G) return;
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(TMP, { recursive: true });
  for (const f of fs.readdirSync(PKG)) {
    const src = fs.readFileSync(path.join(PKG, f), 'utf8')
      .replaceAll("'@ozsarman/clarityjs/runtime'", JSON.stringify(RUNTIME_URL))
      .replaceAll("'@ozsarman/clarityjs/game-loop'", JSON.stringify(GAMELOOP_URL));
    fs.writeFileSync(path.join(TMP, f), src);
  }
  INDEX_URL = pathToFileURL(path.join(TMP, 'index.js')).href;
  G = await import(INDEX_URL);
  GL = await import(GAMELOOP_URL);
  IN = await import(INPUT_URL);
}

/**
 * A WebGL2 stand-in: constants are numbers, makers hand out objects, questions get the answer
 * a working context would give, and everything else is accepted. It keeps count of what matters.
 */
function fakeGL(canvas) {
  const names = new Map();
  const log = { draws: 0, freed: 0, lost: false, clear: null };
  const draw = () => { log.draws++; };
  const fns = {
    getExtension: (n) => (n === 'WEBGL_lose_context' ? { loseContext() { log.lost = true; } } : {}),
    getShaderParameter: () => true,
    getProgramParameter: (h, what) => (what === gl.LINK_STATUS ? true : 0),   // no active uniforms or attributes: nothing to feed
    getShaderInfoLog: () => '', getProgramInfoLog: () => '',
    getParameter: () => 4,
    checkFramebufferStatus: () => gl.FRAMEBUFFER_COMPLETE,
    drawArrays: draw, drawElements: draw, drawArraysInstanced: draw, drawElementsInstanced: draw,
    deleteBuffer: () => { log.freed++; }, deleteVertexArray: () => { log.freed++; },
    clearColor: (...c) => { log.clear = c; },
  };
  const gl = new Proxy({ canvas, log }, {
    get(target, k) {
      if (k in target) return target[k];
      if (typeof k !== 'string') return undefined;
      if (/^[A-Z][A-Z0-9_]*$/.test(k)) { if (!names.has(k)) names.set(k, names.size + 1); return names.get(k); }
      if (fns[k]) return fns[k];
      if (k.startsWith('create')) return () => ({});
      return () => undefined;
    },
  });
  return gl;
}

let lastGL = null, lastApi = null, observers = [];
async function mountWith(source, props = {}, more = '') {
  await setup();
  GL._resetClock();
  GL.clock.pause();             // tests drive the clock by hand with clock.step()
  lastGL = null; lastApi = null; observers = [];
  window.HTMLCanvasElement.prototype.getContext = function (kind) { return kind === 'webgl2' ? (lastGL = fakeGL(this)) : kind === '2d' ? (globalThis.__fake2d?.(this) ?? null) : null; };
  globalThis.ResizeObserver = class { constructor(fn) { this.fn = fn; observers.push(this); } observe() {} disconnect() { this.gone = true; } };
  globalThis.__created = (api) => { lastApi = api; };
  const { mod } = await load(`import { Scene, Mesh, Group, Primitive, AmbientLight, HemisphereLight, DirectionalLight, PointLight${more ? ', ' + more : ''} } from ${JSON.stringify(INDEX_URL)}\n` + source);
  const R = await import(RUNTIME_URL);
  const app = container();
  const unmount = R.mount(mod.default, app, props);
  await flush();
  await flush();
  const scene = app.querySelector('clarity-gl[data-kind="scene"]')?.__glnode;
  return {
    mod, app, R, scene, step: (dt = 1 / 60) => GL.clock.step(dt),
    api: () => lastApi, gl: () => lastGL,
    unmount() { unmount(); delete globalThis.ResizeObserver; delete globalThis.__created; },
  };
}

/** Every node that would be drawn, in tree order. */
const meshes = (scene) => {
  const out = [];
  const walk = (n) => { if (n.geometry && n.material) out.push(n); n.children.forEach(walk); };
  walk(scene);
  return out;
};
const find = (scene, name) => {
  let hit;
  const walk = (n) => { if (n.name === name) hit = n; n.children.forEach(walk); };
  walk(scene);
  return hit;
};
const near = (a, b, eps = 1e-6) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < eps);
const near1 = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// ─── The scene as markup ─────────────────────────────────────────────────────

t('3D1: <Scene> renders a canvas and puts a <Mesh> into the scene as a Node; the renderer draws it', async () => {
  const m = await mountWith(`
    component App() {
      render {
        <Scene background="#102030" camera={ { position: [0, 2, 6], fov: 60 } } onCreated={ globalThis.__created }>
          <AmbientLight intensity={ 0.5 } />
          <Mesh name="box" geometry="box" args={ [2, 1, 1] } color="#ff6347" position={ [1, 2, 3] } />
        </Scene>
      }
    }`);
  assert(m.app.querySelector('.clarity-scene canvas'), 'canvas rendered');
  assert(m.scene instanceof G.Node, 'a Node behind the host element');
  const [box] = meshes(m.scene);
  assert(box, 'mesh added to the scene');
  assertEqual(box.name, 'box');
  assert(box.geometry instanceof G.Geometry, 'a Geometry');
  assertEqual(box.geometry.count, 36, 'a box is twelve triangles');
  const xs = box.geometry.attributes.position.data.filter((v, i) => i % 3 === 0);
  assertEqual(Math.max(...xs) - Math.min(...xs), 2, 'args forwarded: two units wide');
  assert('uSurface' in box.material.uniforms, 'the lit material by default');
  assert(near(box.material.uniforms.uColor.value, G.linear('#ff6347')), 'colour, as linear light');
  assertEqual(box.position.join(','), '1,2,3', 'position');
  assert(m.scene.children.some((n) => n.light?.kind === 'ambient'), 'the light is a node in the scene');
  const api = m.api();
  assert(api && api.scene === m.scene, 'onCreated hands over the scene');
  assertEqual(api.camera.fov, 60, 'camera fov');
  assertEqual(api.camera.position.join(','), '0,2,6', 'camera position');
  m.step();
  assert(api.renders >= 1, 'drawn once the renderer exists');
  assertEqual(m.gl().log.draws, 1, 'one draw call: the box');
  assertEqual(api.stats.triangles, 12, 'twelve triangles');
  assert(near(m.gl().log.clear, [0x10 / 255, 0x20 / 255, 0x30 / 255, 1]), 'cleared to the background');
  assert(near(api.lights.uniforms.uSkyLight.value, [0.5, 0.5, 0.5]), 'the ambient light reached the shaders');
  m.unmount();
});

t('3D2: a signal bound to position/color updates only that property of the node and asks for one new picture', async () => {
  const m = await mountWith(`
    component App() {
      state x = 0
      state hot = false
      render {
        <div>
          <button id="b" on:click={ x++, hot = true }>{ "go" }</button>
          <Scene onCreated={ globalThis.__created }><Mesh position-x={ x } color={ hot ? "#ff0000" : "#0000ff" } /></Scene>
        </div>
      }
    }`);
  const [mesh] = meshes(m.scene);
  const geo = mesh.geometry, mat = mesh.material;
  m.step();
  const before = m.api().renders;
  m.step();
  assertEqual(m.api().renders, before, 'nothing changed → no draw (the scene draws on demand)');
  m.app.querySelector('#b').click();
  assertEqual(mesh.position[0], 1, 'position-x follows the signal');
  assert(near(mesh.material.uniforms.uColor.value, [1, 0, 0]), 'colour follows');
  assert(mesh.geometry === geo && mesh.material === mat, 'geometry and material are reused, not made again');
  m.step();
  assertEqual(m.api().renders, before + 1, 'one draw after the change');
  m.unmount();
});

t('3D3: <list> adds and removes meshes; a removed mesh frees its geometry', async () => {
  const m = await mountWith(`
    component App() {
      state items = [1, 2, 3]
      action drop() { items = items.slice(1) }
      action add() { items = [...items, 9] }
      render {
        <div>
          <button id="drop" on:click={ drop() }>{ "-" }</button>
          <button id="add" on:click={ add() }>{ "+" }</button>
          <Scene onCreated={ globalThis.__created }>
            <list items={ items }>
              <Mesh name={ "m" + item } position={ [item, 0, 0] } />
            </list>
          </Scene>
        </div>
      }
    }`);
  assertEqual(meshes(m.scene).map((o) => o.name).join(','), 'm1,m2,m3');
  m.step();
  assertEqual(m.gl().log.draws, 3, 'three boxes drawn');
  const first = meshes(m.scene)[0];
  assert(first.geometry._gpu, 'm1 is on the GPU');
  const freed = m.gl().log.freed;
  m.app.querySelector('#drop').click();
  await flush();
  assertEqual(meshes(m.scene).map((o) => o.name).join(','), 'm2,m3', 'm1 left the scene');
  assertEqual(first.geometry._gpu, null, 'the geometry of m1 let go of what it held there');
  assert(m.gl().log.freed > freed, '…and it was deleted');
  m.app.querySelector('#add').click();
  await flush();
  assertEqual(meshes(m.scene).map((o) => o.name).join(','), 'm2,m3,m9', 'm9 added');
  assertEqual(meshes(m.scene)[2].position[0], 9);
  m.unmount();
});

t('3D4: <when> shows and hides a mesh; <Group> nests transforms', async () => {
  const m = await mountWith(`
    component App() {
      state on = true
      render {
        <div>
          <button id="t" on:click={ on = !on }>{ "t" }</button>
          <Scene>
            <Group name="g" position={ [10, 0, 0] }>
              <when cond={ on }>
                <Mesh name="child" position={ [1, 0, 0] } />
              </when>
            </Group>
          </Scene>
        </div>
      }
    }`);
  const g = find(m.scene, 'g');
  const child = find(m.scene, 'child');
  assert(g && !g.geometry, 'the group is a node that only holds its children');
  assertEqual(child.parent, g, 'the mesh is a child of the group');
  m.scene.updateWorld(null);
  assertEqual(child.world[12], 11, 'its place in the world combines group and mesh');
  m.app.querySelector('#t').click();
  await flush();
  assertEqual(find(m.scene, 'child'), undefined, 'hidden by <when>');
  m.app.querySelector('#t').click();
  await flush();
  assert(find(m.scene, 'child')?.parent === g, 'back inside the group');
  m.unmount();
});

t('3D5: unmounting the Scene lets go of the renderer and the geometries, and stops drawing', async () => {
  const m = await mountWith(`
    component App() {
      render { <Scene onCreated={ globalThis.__created }><Mesh /><Mesh geometry="sphere" /></Scene> }
    }`);
  m.step();
  const drawn = meshes(m.scene);
  assertEqual(drawn.length, 2);
  assert(drawn.every((o) => o.geometry._gpu), 'both are on the GPU');
  const gl = m.gl(), api = m.api();
  m.unmount();
  assert(gl.log.lost, 'the context was given back');
  assertEqual(api.renderer, null, 'no renderer left');
  assert(drawn.every((o) => o.geometry._gpu === null), 'both meshes freed their geometry');
  assert(observers.every((o) => o.gone), 'the size is no longer watched');
  const n = gl.log.draws;
  api.invalidate();
  m.step();
  assertEqual(gl.log.draws, n, 'no draws after unmount');
});

t('3D6: a reactive geometry swaps and frees the old one; opacity makes a material blend; material="basic" is unlit', async () => {
  const m = await mountWith(`
    component App() {
      state round = false
      state faint = false
      render {
        <div>
          <button id="g" on:click={ round = true }>{ "g" }</button>
          <button id="o" on:click={ faint = true }>{ "o" }</button>
          <Scene>
            <Mesh name="a" geometry={ round ? "sphere" : "box" } color="#00ff00" opacity={ faint ? 0.5 : 1 } />
            <Mesh name="b" material="basic" color="#00ff00" />
          </Scene>
        </div>
      }
    }`);
  const a = find(m.scene, 'a'), b = find(m.scene, 'b');
  const oldGeo = a.geometry, mat = a.material;
  m.step();
  assert(oldGeo._gpu, 'the box is on the GPU');
  m.app.querySelector('#g').click();
  assert(a.geometry !== oldGeo && a.geometry.count > 36, 'now a sphere');
  assertEqual(oldGeo._gpu, null, 'the box geometry was freed');
  assertEqual(a.material.blend, null, 'solid while opacity is 1');
  m.app.querySelector('#o').click();
  assert(a.material === mat, 'the same material');
  assertEqual(a.material.blend, 'alpha', 'opacity < 1 makes it blend');
  assertEqual(a.material.depthWrite, false, '…and stop writing depth');
  assertEqual(a.material.uniforms.uOpacity.value, 0.5);
  assert(!('uSurface' in b.material.uniforms), 'basic: no surface to light');
  assert(near(b.material.uniforms.uColor.value, [0, 1, 0]), 'its own colour');
  m.unmount();
});

t('3D7: lights are nodes: a lamp travels with its <Group>, the sun shines from where it stands, castShadow marks what casts', async () => {
  const m = await mountWith(`
    component App() {
      state x = 2
      render {
        <div>
          <button id="b" on:click={ x = 5 }>{ "go" }</button>
          <Scene shadows onCreated={ globalThis.__created }>
            <HemisphereLight color="#ffffff" groundColor="#000000" intensity={ 0.25 } />
            <DirectionalLight position={ [0, 10, 0] } intensity={ 2 } castShadow />
            <Group position={ [x, 0, 0] }>
              <PointLight color="#ffffff" intensity={ 3 } distance={ 8 } position={ [0, 1, 0] } />
              <Mesh name="caster" castShadow />
            </Group>
            <Mesh name="floor" geometry="ground" args={ [10, 10] } receiveShadow />
          </Scene>
        </div>
      }
    }`);
  const u = m.api().lights.uniforms;
  m.step();
  assert(near(u.uSkyLight.value, [0.25, 0.25, 0.25]) && near(u.uGroundLight.value, [0, 0, 0]), 'sky above, nothing from the ground');
  assert(near(u.uSunDir.value, [0, 1, 0]), 'the sun shines straight down');
  assert(near(u.uSunLight.value, [2, 2, 2]), 'at its strength');
  assert(near(Array.from(u.uPointPos.value.slice(0, 4)), [2, 1, 0, 8]), 'lamp 0 stands where its group is, with its reach');
  assert(near(Array.from(u.uPointLight.value.slice(0, 4)), [3, 3, 3, 2]), 'its light and decay');
  assert(near(Array.from(u.uPointLight.value.slice(4, 8)), [0, 0, 0, 2]), 'the other lamps are off');
  assert(find(m.scene, 'caster').layers & G.CASTS, 'castShadow puts the mesh on the shadow layer');
  assert(!(find(m.scene, 'floor').layers & G.CASTS), 'the floor does not cast');
  assertEqual(find(m.scene, 'floor').material.uniforms.uSurface.value[3], 1, 'the floor receives');
  assertEqual(u.uSunShadow.value[0], 1, 'the sun has a shadow map');
  assertEqual(m.gl().log.draws, 3, 'the caster into the shadow map, then caster and floor');
  m.app.querySelector('#b').click();
  m.step();
  assert(near(Array.from(u.uPointPos.value.slice(0, 3)), [5, 1, 0]), 'the lamp moved with its group');
  m.unmount();
});


t('3D7b: a spot light is a lamp with a cone; lamps that cast get tiles of one shadow map, a cone one and a lamp all round six; there are eight lamps, and all eight can cast', async () => {
  assertEqual(G.POINT_LIGHTS + ' ' + G.LAMP_TILES, '8 48');
  // by hand first: lights.spot() and lights.point()
  const lights = G.createLights(), u = lights.uniforms;
  assert(Array.from(u.uPointDir.value).every((v) => v === -2), 'before anything is said, no lamp has a cone');
  lights.spot(1, [0, 4, 0], [0, 0, 3], '#ffffff', 5, { angle: 30, penumbra: 0.5, reach: 12 });
  assert(near(Array.from(u.uPointPos.value.slice(4, 8)), [0, 4, 0, 12]) && near(Array.from(u.uPointLight.value.slice(4, 8)), [5, 5, 5, 2]), 'a cone is a lamp: where it is, its reach, its light');
  assert(near(Array.from(u.uPointDir.value.slice(4, 8)), [0, -0.8, 0.6, Math.cos(Math.PI / 6)]), 'the way it shines, and the cosine of its edge: ' + Array.from(u.uPointDir.value.slice(4, 8)));
  assert(Math.abs(u.uPointCone.value[4] - Math.cos(Math.PI / 12)) < 1e-6, 'half of it is a soft edge: full strength inside 15°');
  lights.spot(2, [0, 1, 0], [0, 0, 0], '#ffffff', 1, { angle: 400, penumbra: 0 });
  assert(u.uPointDir.value[11] > 0 && u.uPointCone.value[8] > u.uPointDir.value[11], 'an angle past a right angle is brought back, and a hard edge is still an edge');
  lights.point(1, [1, 1, 1], '#ffffff', 2);
  assertEqual(u.uPointDir.value[7], -2, 'point() makes the lamp shine all round again');
  assert(lights._lamps[1].on && !lights._lamps[1].cone && lights._lamps[2].cone && !lights._lamps[0].on, 'what each lamp is, for the shadow pass');

  // in a scene: components, and the scene asks for the shadows
  let asked = null;
  globalThis.__lamps = (l, renderer, root, options) => { asked = { which: options.which.slice(), size: options.size, layers: options.layers }; return G.lampShadows(l, renderer, root, options); };
  const src = (extra) => `
    component App() {
      state on = true
      render {
        <div>
          <button id="b" on:click={ on = false }>{ "off" }</button>
          <Scene shadows ${extra} onCreated={ globalThis.__created }>
            <SpotLight position={ [0, 6, 0] } target={ [0, 0, 0] } angle={ 40 } intensity={ 9 } distance={ 20 } castShadow shadowMapSize={ 256 } />
            <PointLight position={ [3, 2, 0] } intensity={ on ? 4 : 0 } />
            <SpotLight position={ [5, 5, 5] } intensity={ 2 } castShadow={ on } />
            <Mesh name="caster" position={ [0, 1, 0] } castShadow />
            <Mesh name="floor" geometry="ground" args={ [10, 10] } receiveShadow />
          </Scene>
        </div>
      }
    }`;
  const m = await mountWith(src('lamps={ globalThis.__lamps }'), {}, 'SpotLight');
  const s = m.api().lights.uniforms, gl = m.gl();
  const views = []; const viewport = gl.viewport; gl.viewport = (...v) => { views.push(v.join()); return viewport?.apply(gl, v); };
  const d0 = gl.log.draws;
  m.step();
  assert(near(Array.from(s.uPointPos.value.slice(0, 4)), [0, 6, 0, 20]) && near(Array.from(s.uPointDir.value.slice(0, 4)), [0, -1, 0, Math.cos(40 * Math.PI / 180)]), 'the first lamp is the cone, pointing down');
  assertEqual(s.uPointDir.value[7], -2, 'the second shines all round');
  assert(s.uPointDir.value[11] > 0 && near(Array.from(s.uPointLight.value.slice(12, 16)), [0, 0, 0, 2]), 'the third is a cone too; the fourth is off');
  assertEqual(JSON.stringify(asked), JSON.stringify({ which: [0, 2], size: 512, layers: G.CASTS }), 'the scene asks for the shadows of the lamps that cast, with the largest map any of them asks for');
  assertEqual(Array.from(s.uPointCone.value).filter((v, i) => i % 4 === 2).slice(0, 3).join(), '1,0,1', 'each cone has a tile; the lamp that does not cast has none');
  assert(near(Array.from(s.uLampTile.value.slice(0, 4)), [0, 0, 1 / 3, 1 / 2]), 'the first cone\'s tile is the first');
  assert(views.includes('0,0,512,512') && views.includes('512,0,512,512'), 'each is drawn into its own part of the map: ' + views.join(' | '));
  assertEqual(gl.log.draws - d0, 4, 'the caster once for each cone, then caster and floor');
  assert(near(Array.from(s.uLampTile.value.slice(8, 12)), [1 / 3, 0, 1 / 3, 1 / 2]) && s.uLampMap.value === 512 && s.tLampShadow.value, 'where the other cone\'s tile is (a lamp\'s tile is kept under the lamp\'s own number), and how fine the map is');
  assert(Array.from(s.uLampVP.value.slice(32, 48)).some((v) => v !== 0) && Array.from(s.uLampVP.value.slice(16, 32)).every((v) => v === 0), 'what each cone sees, under its number');
  // one stops casting
  asked = null; m.app.querySelector('#b').click(); await flush(); m.step();
  assertEqual(JSON.stringify(asked.which), '[0]', 'a lamp told not to cast is left out');
  assertEqual(s.uPointCone.value[2 * 4 + 2], 0, 'and reads no tile');
  m.unmount();

  // without lamps={ lampShadows } a lamp casts nothing, and the page is told once
  const warns = [], warn = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  const bare = await mountWith(src(''), {}, 'SpotLight');
  try { bare.step(); bare.step(); } finally { console.warn = warn; }
  assertEqual(warns.filter((w) => /lampShadows/.test(w)).length, 1, 'told once: ' + warns.join(' | '));
  assert(Array.from(bare.api().lights.uniforms.uPointCone.value).every((v, i) => i % 4 !== 2 || v === 0) && bare.api().lights.uniforms.tLampShadow.value, 'no tiles, and something harmless for the shaders to look at');
  bare.unmount();

  // a lamp all round and a cone: the map grows, and both cast
  const full = G.createLights(), fu = full.uniforms, calls = [], sizes = [];
  const fake = { target: (w, h) => { sizes.push(w + 'x' + h); return { depthTexture: { fake: 1 }, dispose() { sizes.push('gone'); } }; }, setTarget() {}, clear() {}, viewport: (...v) => calls.push(v.join()), render() {}, texture: () => ({ dispose() {} }) };
  full.point(0, [0, 2, 0], '#ffffff', 3, 9); full.spot(1, [0, 5, 0], [0, 0, 0], '#ffffff', 3);
  const w2 = []; console.warn = (...a) => w2.push(a.join(' '));
  try { G.lampShadows(full, fake, new G.Node(), { which: [0, 1], size: 128 }); } finally { console.warn = warn; }
  assertEqual(fu.uPointCone.value[2] + ' ' + fu.uPointCone.value[6], '6 1', 'the lamp all round has six tiles, the cone one more');
  assertEqual(sizes.join(), '768x384', 'six tiles across, three rows: the lamp\'s block of three by two, and a row for the cone');
  assert(near(Array.from(fu.uLampTile.value.slice(0, 8)), [0, 0, 1 / 6, 1 / 3, 0, 2 / 3, 1 / 6, 1 / 3]), 'where each begins: ' + Array.from(fu.uLampTile.value.slice(0, 8)));
  assert(near([fu.uPointCone.value[0], fu.uPointCone.value[1]], [0.05, 9]), 'a lamp all round says its near and its far instead of six views');
  assert(calls.filter((c) => c.endsWith('128,128')).length === 7 && calls.includes('256,128,128,128') && calls.includes('0,256,128,128') && w2.length === 0, 'seven parts of the map are drawn, and nobody is told a lamp was left out: ' + calls.join(' | '));
  // one lamp all round alone: the map it always had
  sizes.length = 0; G.lampShadows(full, fake, new G.Node(), { which: [0], size: 128 });
  assertEqual(sizes.join(), 'gone,384x256', 'three by two again');
  // the layout: lamps all round in blocks, two to a row, then the cones
  const plan = (kinds) => { const p = G.lampTiles([...kinds].map((k) => ({ cone: k === 'c' }))); return p.cols + 'x' + p.rows + ' ' + p.at.map((a) => a.join(':')).join(' '); };
  assertEqual(plan('cccccc'), '3x2 0:0 1:0 2:0 0:1 1:1 2:1', 'six cones, as before');
  assertEqual(plan('ccccccc'), '6x2 0:0 1:0 2:0 3:0 4:0 5:0 0:1', 'a seventh');
  assertEqual(plan('pcp'), '6x3 0:0 0:2 3:0', 'two lamps all round side by side, the cone under them');
  assertEqual(plan('pppppppp'), '6x8 0:0 3:0 0:2 3:2 0:4 3:4 0:6 3:6', 'eight lamps all round: forty-eight tiles');
  // eight of them at 512 would be 3072 × 4096: it fits; at 1024 the tiles are halved to fit the GPU\'s largest texture
  const eight = G.createLights(); for (let i = 0; i < 8; i++) eight.point(i, [i, 2, 0], '#ffffff', 1, 10);
  sizes.length = 0; calls.length = 0;
  G.lampShadows(eight, fake, new G.Node(), { which: [0, 1, 2, 3, 4, 5, 6, 7], size: 1024 });
  assertEqual(sizes.join() + ' ' + eight.uniforms.uLampMap.value, '3072x4096 512', 'tiles made smaller so the whole map is no larger than the GPU must allow');
  assertEqual(calls.filter((c) => c.endsWith('512,512')).length + ' ' + Array.from(eight.uniforms.uPointCone.value).filter((v, i) => i % 4 === 2).join(''), '48 66666666', 'every lamp casts');
  // where a point is in a lamp's six looks: the shader's arithmetic (lampSide() is written from the same table) against the camera each look is drawn with
  const cam = new G.Camera(), WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], at = [0.3, 2, -1], nearZ = 0.05, farZ = 9, F = 1 / Math.tan(94 * Math.PI / 360);
  let worst = 0, seen = new Set();
  for (let k = 1; k <= 400; k++) {
    const v = [Math.sin(k * 12.9898) * 4, Math.sin(k * 78.233) * 4, Math.sin(k * 37.719) * 4], q = G.lampSide(v), f = q[3], d = WAYS[f];
    seen.add(f);
    cam.perspective(94, 1, nearZ, farZ); cam.place(at, [at[0] + d[0], at[1] + d[1], at[2] + d[2]], Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]);
    const m = cam.viewProjection, P = [at[0] + v[0], at[1] + v[1], at[2] + v[2]];
    const cw = m[3] * P[0] + m[7] * P[1] + m[11] * P[2] + m[15], want = [0, 1, 2].map((r) => (m[r] * P[0] + m[4 + r] * P[1] + m[8 + r] * P[2] + m[12 + r]) / cw);
    const got = [q[0] * F / q[2], q[1] * F / q[2], (farZ + nearZ) / (farZ - nearZ) - 2 * farZ * nearZ / ((farZ - nearZ) * q[2])];
    assert(q[2] > 0 && Math.abs(got[0]) <= F + 1e-6 && Math.abs(got[1]) <= F + 1e-6, 'the look it is in: ' + f);
    for (let r = 0; r < 3; r++) worst = Math.max(worst, Math.abs(got[r] - want[r]));
  }
  assert(seen.size === 6 && worst < 1e-4, 'in all six looks, where the camera puts it: off by ' + worst);
  delete globalThis.__lamps;
});


t('3D7d: a geometry takes plain lists of numbers (what box() and the other shapes give) as well as typed arrays', async () => {
  await setup();
  const list = G.box(1, 1, 1);
  assert(Array.isArray(list), 'a shape is a plain list');
  const g = new G.Geometry({ attributes: { position: { data: list }, normal: { data: G.normals(list) }, uv: { data: [0, 0, 1, 0, 1, 1], size: 2 } } });
  assert(g.attributes.position.data instanceof Float32Array && g.attributes.position.data.length === 108 && g.attributes.position.data[0] === list[0], 'the list is kept as floats');
  assert(g.attributes.uv.data instanceof Float32Array && g.attributes.uv.size === 2);
  assertEqual(g.count, 36);
  assertEqual(Math.round(g.bounds.radius * 1000), 866, 'and measured');
  const typed = new Uint16Array([1, 2, 3]);
  assert(new G.Geometry({ attributes: { position: { data: typed } } }).attributes.position.data === typed, 'a typed array is kept as it is');
});

t('3D7c: a mesh takes a maker of materials, material={ toon }, with params that may be state', async () => {
  globalThis.__toon = G.toon;
  const m = await mountWith(`
    component App() {
      state steps = 3
      render {
        <div>
          <button id="b" on:click={ steps = 5 }>{ "more" }</button>
          <Scene onCreated={ globalThis.__created }>
            <Mesh name="drawn" material={ globalThis.__toon } params={ { steps: steps, rim: 0.5 } } color="#ff0000" />
          </Scene>
        </div>
      }
    }`);
  const mat = find(m.scene, 'drawn').material;
  assert(mat.uniforms.uToon && near(Array.from(mat.uniforms.uToon.value), [3, 0.5, 0.25]) && near(Array.from(mat.uniforms.uColor.value), [1, 0, 0]), 'made with the scene\'s lights, the mesh\'s colour and its params');
  assert(mat.uniforms.uSunDir === m.api().lights.uniforms.uSunDir, 'the scene\'s own lights');
  m.app.querySelector('#b').click(); await flush(); m.step();
  assertEqual(mat.uniforms.uToon.value[0], 5, 'params follow state');
  m.unmount(); delete globalThis.__toon;
});

t('3D8: the camera prop is state: moving it or changing its lens asks for a new picture', async () => {
  const m = await mountWith(`
    component App() {
      state far = false
      render {
        <div>
          <button id="b" on:click={ far = true }>{ "back" }</button>
          <Scene camera={ { position: [0, 2, far ? 20 : 6], lookAt: [0, 1, 0], fov: far ? 30 : 60 } } onCreated={ globalThis.__created }><Mesh /></Scene>
        </div>
      }
    }`);
  const cam = m.api().camera;
  m.step();
  const before = m.api().renders;
  assertEqual(cam.position[2], 6);
  const p = cam.project([0, 1, 0]);
  assert(Math.abs(p[0]) < 1e-6 && Math.abs(p[1]) < 1e-6, 'what it looks at is in the middle of the picture');
  m.app.querySelector('#b').click();
  assertEqual(cam.position[2], 20, 'moved back');
  assertEqual(cam.fov, 30, 'longer lens');
  assertEqual(cam.aspect, 2, 'the shape of the picture is kept (300 × 150)');
  m.step();
  assertEqual(m.api().renders, before + 1, 'one new picture');
  m.unmount();
});

t('3D9: <Primitive> inserts a Node built by hand and swaps it reactively; frameloop="demand" draws only when asked', async () => {
  await setup();
  const a = new G.Node(), b = new G.Node();
  a.name = 'A'; b.name = 'B';
  globalThis.__glnodes = { a, b };
  const m = await mountWith(`
    component App() {
      state which = "a"
      render {
        <div>
          <button id="s" on:click={ which = "b" }>{ "s" }</button>
          <Scene frameloop="demand" onCreated={ globalThis.__created }><Primitive object={ globalThis.__glnodes[which] } /></Scene>
        </div>
      }
    }`);
  assert(find(m.scene, 'A') === a, 'node A in the scene');
  m.app.querySelector('#s').click();
  assert(!find(m.scene, 'A') && find(m.scene, 'B') === b, 'swapped to B');
  m.step();
  const n = m.api().renders;
  const stop = GL.frame(() => {});            // an active frame callback does not force draws in demand mode
  m.step(); m.step();
  assertEqual(m.api().renders, n, 'demand: no draw without invalidate');
  m.api().invalidate();
  m.step();
  assertEqual(m.api().renders, n + 1, 'invalidate() → one draw');
  stop();
  m.unmount();
  delete globalThis.__glnodes;
});

t('3D10: effects={…} draws the picture itself, is told the size and is disposed with the scene', async () => {
  const calls = [];
  globalThis.__fx = ({ renderer, scene, camera, canvas, lights }) => {
    calls.push('create:' + (typeof renderer.render) + ':' + (scene.children.length) + ':' + camera.fov + ':' + canvas.tagName + ':' + ('uSunDir' in lights.uniforms));
    return { render: (dt) => calls.push('render'), setSize: (w, h) => calls.push('size:' + w + 'x' + h), dispose: () => calls.push('dispose') };
  };
  const m = await mountWith(`
    component App() { render { <Scene effects={ globalThis.__fx } onCreated={ globalThis.__created }><Mesh /></Scene> } }`);
  m.step();
  assertEqual(calls[0], 'create:function:1:50:CANVAS:true', calls.join(','));
  assert(calls.includes('size:300x150'), 'told the size: ' + calls.join(','));
  assert(calls.includes('render'), 'drew through the lens');
  assertEqual(m.gl().log.draws, 0, 'the scene was not drawn behind its back');
  assertEqual(m.api().lights.uniforms.uScreen.value, 0, 'materials leave the screen encoding to the lens');
  m.unmount();
  assertEqual(calls[calls.length - 1], 'dispose');
  delete globalThis.__fx;
});

// ─── Frame clock ─────────────────────────────────────────────────────────────

t('CLK1: frame(dt) runs on every clock step, inside a batch, and stops when its component unmounts', async () => {
  const m = await mountWith(`
    import { frame } from ${JSON.stringify(GAMELOOP_URL)}
    component App() {
      state x = 0
      state y = 0
      onMount { frame((dt) => { x += dt; y += 2 * dt; }) }
      render { <div><p id="x">{ x.toFixed(2) }</p><p id="y">{ y.toFixed(2) }</p></div> }
    }`);
  m.step(0.5);
  assertEqual(m.app.querySelector('#x').textContent, '0.50');
  assertEqual(m.app.querySelector('#y').textContent, '1.00');
  assertEqual(GL.clock.callbacks, 1, 'one registered callback');
  m.unmount();
  assertEqual(GL.clock.callbacks, 0, 'unregistered on unmount');
});

t('CLK2: clock pause/resume/timeScale/step; frame priority order; errors do not stop other callbacks', async () => {
  await setup();
  GL._resetClock();
  const order = [];
  const stopA = GL.frame(() => order.push('a'), { priority: 5 });
  const stopB = GL.frame(() => { order.push('b'); throw new Error('boom'); }, { priority: -1 });
  const stopC = GL.frame((dt) => order.push('c' + dt));
  const errs = [];
  const orig = console.error;
  console.error = (...a) => errs.push(a);
  try { GL.clock.step(0.25); } finally { console.error = orig; }
  assertEqual(order.join(','), 'b,c0.25,a', 'priority order, errors isolated');
  assertEqual(errs.length, 1, 'error reported once');
  GL.clock.pause();
  assert(GL.clock.paused, 'paused');
  GL.clock.timeScale = 0.5;
  assertEqual(GL.clock.timeScale, 0.5);
  GL.clock.timeScale = -3;
  assertEqual(GL.clock.timeScale, 1, 'invalid time scale resets to 1');
  const before = GL.clock.elapsed;
  GL.clock.step(0.1);
  assert(Math.abs(GL.clock.elapsed - before - 0.1) < 1e-9, 'step advances time while paused');
  stopA(); stopB(); stopC();
  assertEqual(GL.clock.callbacks, 0);
  let ticks = 0, renders = 0;
  const stopD = GL.frame(() => ticks++);
  const off = GL._addRenderer({ needsFrame: () => false, render: () => renders++ });
  assertEqual(GL.clock.advance(1, 1 / 60), 60, 'advance(1s) runs 60 fixed steps');
  assertEqual(ticks, 60);
  assertEqual(renders, 1, '…and renders once');
  stopD(); off();
  GL._resetClock();
});

// ─── Input ───────────────────────────────────────────────────────────────────

const key = (type, code, target = window) => target.dispatchEvent(new window.KeyboardEvent(type, { code, bubbles: true, cancelable: true }));

t('IN1: key() and axis() are reactive; onPress ignores auto-repeat; blur releases keys; typing is ignored', async () => {
  await setup();
  const input = IN.createInput();
  const left = input.key('ArrowLeft');
  const ax = input.axis('x');
  let presses = 0;
  input.onPress('Space', () => presses++);
  key('keydown', 'ArrowLeft');
  assertEqual(left.get(), true);
  assertEqual(ax.get(), -1, 'left arrow → -1');
  key('keydown', 'KeyD');
  assertEqual(ax.get(), 0, 'left + right cancel out');
  key('keyup', 'ArrowLeft');
  assertEqual(ax.get(), 1, 'D → +1');
  key('keydown', 'Space'); key('keydown', 'Space'); key('keyup', 'Space'); key('keydown', 'Space');
  assertEqual(presses, 2, 'auto-repeat keydown is not a new press');
  const ev = new window.KeyboardEvent('keydown', { code: 'ArrowUp', bubbles: true, cancelable: true });
  window.dispatchEvent(ev);
  assert(ev.defaultPrevented, 'arrow keys do not scroll the page');
  window.dispatchEvent(new window.Event('blur'));
  assertEqual(ax.get(), 0, 'blur releases every key');
  const field = document.createElement('input');
  document.body.appendChild(field);
  field.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
  assertEqual(input.isDown('a'), false, 'keys typed into a text field are not game input');
  field.remove();
  input.dispose();
  key('keydown', 'KeyD');
  assertEqual(ax.get(), 0, 'disposed input no longer listens');
});

t('IN2: joystick(el) drives the axes; gamepads are polled on the clock only when present', async () => {
  await setup();
  GL._resetClock();
  const pad = { index: 0, id: 'pad', axes: [0.8, -0.05], buttons: [{ pressed: false }] };
  const saved = navigator.getGamepads;
  navigator.getGamepads = () => [pad];
  const input = IN.createInput();
  try {
    assertEqual(GL.clock.callbacks, 1, 'a connected pad starts polling');
    GL.clock.step();
    assertEqual(input.axis('x').get(), 0.8, 'left stick x');
    assertEqual(input.axis('y').get(), 0, 'deadzone');
    pad.axes = [0, 0];
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    document.body.appendChild(el);
    input.joystick(el);
    const pe = (type, x, y) => {
      const e = new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'pointerId', { value: 7 });
      el.dispatchEvent(e);
    };
    GL.clock.step();
    pe('pointerdown', 50, 50);
    pe('pointermove', 100, 50);
    assertEqual(input.axis('x').get(), 1, 'drag right to the edge → +1');
    pe('pointermove', 50, 0);
    assertEqual(input.axis('y').get(), -1, 'drag up → -1');
    pe('pointerup', 50, 0);
    assertEqual(input.axis('y').get(), 0, 'release recentres');
    el.remove();
  } finally {
    input.dispose();
    navigator.getGamepads = saved;
    GL._resetClock();
  }
  assertEqual(GL.clock.callbacks, 0, 'polling stopped on dispose');
});

t('IN3: several fingers at once: each pointer that is down is kept under its own id, two of them are a pinch and a turn, and a recording of the fingers plays the same gesture back', async () => {
  await setup();
  const el = document.createElement('div');
  el.getBoundingClientRect = () => ({ left: 100, top: 50, width: 400, height: 200 });
  document.body.appendChild(el);
  const input = IN.createInput({ target: el }), heard = [];
  input.listen((kind, v) => { if (kind === 'touches') heard.push(JSON.parse(JSON.stringify(v))); });
  const pe = (type, id, x, y) => { const e = new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true }); Object.defineProperty(e, 'pointerId', { value: id }); Object.defineProperty(e, 'pointerType', { value: 'touch' }); el.dispatchEvent(e); };
  try {
    pe('pointerdown', 1, 200, 150);
    assertEqual(JSON.stringify(input.touches.get()), JSON.stringify([{ id: 1, x: -0.5, y: 0, px: 100, py: 100, type: 'touch' }]), 'one finger: where it is, -1…1 over the target and in its pixels');
    assertEqual(input.pinch.get().active, false, 'one finger is no gesture');
    pe('pointerdown', 2, 400, 150);
    assertEqual(input.touches.get().map((t) => t.id).join(), '1,2');
    let p = input.pinch.get();
    assert(p.active && near1(p.scale, 1) && near1(p.rotation, 0) && near1(p.x, 0) && near1(p.y, 0), 'the second finger lands: a gesture begins, nothing changed yet: ' + JSON.stringify(p));
    pe('pointermove', 2, 500, 150); pe('pointermove', 1, 100, 150);
    p = input.pinch.get();
    assert(near1(p.scale, 2), 'fingers twice as far apart: scale 2: ' + p.scale);
    pe('pointermove', 1, 300, 50); pe('pointermove', 2, 300, 250);
    p = input.pinch.get();
    assert(near1(p.rotation, Math.PI / 2) && near1(p.scale, 1), 'the line between them turned a quarter: ' + p.rotation);
    assertEqual(input.pointer.get().down + ' ' + input.pointer.get().type, 'true touch', 'the single pointer still follows the last event');
    pe('pointerup', 1, 300, 50);
    assertEqual(input.touches.get().length + ' ' + input.pinch.get().active, '1 false', 'one finger lifted: no gesture; the other is still down');
    pe('pointermove', 9, 10, 10);
    assertEqual(input.touches.get().length, 1, 'a pointer that is not down (a mouse passing over) is not a finger');
    pe('pointercancel', 2, 0, 0);
    assertEqual(input.touches.get().length, 0, 'a finger the browser took away is gone');
    assert(heard.length >= 7 && heard.at(-1).length === 0, 'every change was told: ' + heard.length);
    // the same changes, fed back: the same fingers, the same gesture
    const again = IN.createInput({ target: document.createElement('div') });
    const scales = []; for (const list of heard) { again.feed('touches', list); if (again.pinch.get().active) scales.push(again.pinch.get().scale.toFixed(2) + '/' + again.pinch.get().rotation.toFixed(2)); }
    assert(scales.includes('2.00/0.00') && scales.includes('1.00/1.57'), 'a recording of the fingers plays the gesture back: ' + scales.join(' '));
    again.dispose();
    input.mute(true); pe('pointerdown', 3, 200, 100); assertEqual(input.touches.get().length, 0, 'muted: real fingers are not heard'); input.mute(false);
  } finally { input.dispose(); el.remove(); }
});

t('IN4: tilt steers the axes once it is asked for: iOS is asked for leave, the first reading is level, a turned screen swaps the axes, and it can be made level again', async () => {
  await setup();
  const had = { DOE: globalThis.DeviceOrientationEvent, screen: globalThis.screen };
  const lean = (gamma, beta) => { const e = new window.Event('deviceorientation'); e.gamma = gamma; e.beta = beta; window.dispatchEvent(e); };
  const input = IN.createInput(), x = input.axis('x'), y = input.axis('y'), heard = [];
  input.listen((kind, v) => { if (kind === 'tilt') heard.push(v); });
  const tilt = IN.createTilt(input, { max: 20 });
  try {
    globalThis.DeviceOrientationEvent = undefined;
    assertEqual(await tilt.enable(), false, 'no such sensor here');
    // iOS: the person is asked, and may say no
    let answer = 'denied', asked = 0;
    globalThis.DeviceOrientationEvent = { requestPermission: async () => { asked++; return answer; } };
    assertEqual(await tilt.enable() + ' ' + asked, 'false 1', 'the person said no');
    lean(20, 40); assertEqual(input.tilt.get().active, false, 'so nothing is listened to');
    answer = 'granted';
    assertEqual(await tilt.enable(), true);
    globalThis.screen = { orientation: { angle: 0 } };
    lean(5, 45);                                        // how it is held when tilting begins: that is level
    assertEqual(JSON.stringify(input.tilt.get()), JSON.stringify({ x: 0, y: 0, active: true }));
    lean(15, 45); assert(near1(input.tilt.get().x, 0.5) && near1(x.get(), 0.5), 'ten degrees to the right of level, of twenty: half right: ' + x.get());
    lean(5, 25); assert(near1(y.get(), -1) && near1(x.get(), 0), 'the top leant away by twenty: full up (as the up arrow)');
    lean(45, 45); assertEqual(x.get(), 1, 'never more than full');
    lean(6, 45.5); assertEqual(x.get(), 0, 'a tremble near level is nothing (the dead zone)');
    // the screen turned on its side: what was to and fro is now sideways
    globalThis.screen = { orientation: { angle: 90 } };
    tilt.calibrate(); lean(0, 0); lean(0, 10);
    assert(near1(input.tilt.get().x, 0.5) && near1(input.tilt.get().y, 0), 'landscape: beta is the lean to the side: ' + JSON.stringify(input.tilt.get()));
    lean(-10, 0); assert(near1(input.tilt.get().y, 0.5), 'and gamma, the other way round, is to and fro');
    // level again wherever it is now
    tilt.calibrate(); lean(-10, 0); assertEqual(input.tilt.get().x + ' ' + input.tilt.get().y, '0 0', 'calibrate: this is level now');
    // keys still count, and add up with tilt
    lean(-10, 5); key('keydown', 'ArrowRight'); assertEqual(x.get(), 1); key('keyup', 'ArrowRight');
    assert(heard.length >= 5 && heard[0].active, 'every change was told (a replay can feed it back)');
    const fed = IN.createInput(); fed.feed('tilt', { x: -0.75, y: 0, active: true }); assertEqual(fed.axis('x').get(), -0.75, 'fed by hand: the same as a real lean'); fed.dispose();
    // while a replay plays, the real device is not heard
    input.mute(true); const before = JSON.stringify(input.tilt.get()); lean(30, 30); assertEqual(JSON.stringify(input.tilt.get()), before, 'muted: a real lean changes nothing'); input.mute(false);
    tilt.disable(); assertEqual(input.tilt.get().active + ' ' + x.get(), 'false 0', 'switched off');
    lean(40, 0); assertEqual(input.tilt.get().active, false);
  } finally { tilt.disable(); input.dispose(); globalThis.DeviceOrientationEvent = had.DOE; globalThis.screen = had.screen; }
});

t('IN5: vibrate shakes the phone and the gamepads that can be shaken, and says whether anything could', async () => {
  await setup();
  const had = { vibrate: navigator.vibrate, pads: navigator.getGamepads }, buzz = [], rumble = [];
  try {
    navigator.vibrate = undefined; navigator.getGamepads = () => [];
    assertEqual(IN.vibrate(30), false, 'nothing here can be shaken');
    navigator.vibrate = (p) => { buzz.push(p); return true; };
    navigator.getGamepads = () => [null, { vibrationActuator: { playEffect: (kind, o) => rumble.push([kind, o.duration, o.strongMagnitude, o.weakMagnitude]) } }, { id: 'no motor' }];
    assertEqual(IN.vibrate(40, { strength: 0.5 }), true);
    assertEqual(JSON.stringify(buzz) + ' ' + JSON.stringify(rumble), '[40] [["dual-rumble",40,0.5,0.5]]', 'the phone for 40 ms; the pad that has a motor, half as hard');
    IN.vibrate([20, 50, 30]);
    assertEqual(JSON.stringify(buzz.at(-1)) + ' ' + rumble.at(-1)[1], '[20,50,30] 50', 'a pattern as it is for the phone; a pad rumbles for as long as the pattern is on');
    IN.vibrate(); assertEqual(buzz.at(-1), 30, 'a short buzz when nothing is said');
    navigator.vibrate = () => { throw new Error('not allowed'); }; navigator.getGamepads = () => [];
    assertEqual(IN.vibrate(10), false, 'a browser that refuses does not break the game');
  } finally { navigator.vibrate = had.vibrate; navigator.getGamepads = had.pads; }
});

export { tests };

/** For other test files that draw with the package (tests/runtime/skills.js): the package as loaded here, and the stand-in context. */
export async function glForTests() { await setup(); return { G, GL, IN, INDEX_URL, fakeGL, mountWith, find, meshes }; }
