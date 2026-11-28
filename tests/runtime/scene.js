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
  window.HTMLCanvasElement.prototype.getContext = function (kind) { return kind === 'webgl2' ? (lastGL = fakeGL(this)) : null; };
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

export { tests };

/** For other test files that draw with the package (tests/runtime/skills.js): the package as loaded here, and the stand-in context. */
export async function glForTests() { await setup(); return { G, GL, IN, INDEX_URL, fakeGL, mountWith, find, meshes }; }
