/**
 * <Panel>: the page's own interface on a surface of the scene. Drawn into the canvas where the browser
 * has HTML-in-Canvas, in front of the scene as DOM where it has not; where a box of the DOM lands on
 * the canvas is the same matrix either way.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (v, want, by, what) => assert(Math.abs(v - want) <= by, `${what}: ${v} (wanted ${want} ± ${by})`);

const SOURCE = `
  component App() {
    state count = 0
    render {
      <Scene camera={ { position: [0, 0, 5], lookAt: [0, 0, 0], fov: 50 } } onCreated={ globalThis.__created }>
        <Panel width={ 2 } height={ 1 } pixels={ 400 } name="menu" onMode={ globalThis.__mode }>
          <div class="menu">
            <p id="shown">{ "pressed " + count }</p>
            <button id="press" on:click={ count = count + 1 }>Press</button>
          </div>
        </Panel>
      </Scene>
    }
  }`;

t('PN1: panelTransform: the corners of a panel\'s DOM box land where the rectangle\'s corners are drawn, front and back are told apart, and a panel behind the eye is said to be', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.aspect = 2; camera.perspective(50, 2, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  const node = new G.Node(); node.position = [0.5, 0.25, 0]; node.updateWorld();
  const { matrix, facing, inFront } = G.panelTransform(node.world, camera, [2, 1], [400, 200], 800, 400);
  const at = (x, y) => { const m = matrix, w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; };
  const project = (p) => { const v = camera.viewProjection, w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w + 1) * 400, (1 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w) * 200]; };
  for (const [bx, by, wx, wy] of [[0, 0, -0.5, 0.75], [400, 0, 1.5, 0.75], [0, 200, -0.5, -0.25], [400, 200, 1.5, -0.25]]) {
    const a = at(bx, by), b = project([wx, wy, 0]);
    near(a[0], b[0], 1e-6, `corner ${bx},${by} across`); near(a[1], b[1], 1e-6, `corner ${bx},${by} down`);
  }
  assert(facing && inFront, 'seen from the front, before the eye');
  const turned = new G.Node(); turned.rotation = [0, Math.PI, 0]; turned.updateWorld();
  assertEqual(G.panelTransform(turned.world, camera, [2, 1], [400, 200], 800, 400).facing, false, 'turned away: its back');
  const behind = new G.Node(); behind.position = [0, 0, 8]; behind.updateWorld();
  assertEqual(G.panelTransform(behind.world, camera, [2, 1], [400, 200], 800, 400).inFront, false, 'behind the eye');
  assert(matrix[10] === 1 && matrix[2] === 0 && matrix[6] === 0 && matrix[14] === 0, 'no depth: the browser flattens it, and the matrix stays invertible');
});

t('PN2: <Panel> where the browser cannot draw HTML into a canvas: the same DOM stands in front of the scene, turned to where the rectangle would be; its state and its buttons work; behind the eye it is hidden', async () => {
  const kit = await glForTests(), modes = [];
  globalThis.__mode = (m) => modes.push(m);
  const m = await kit.mountWith(SOURCE, {}, 'Panel');
  try {
    const canvas = m.app.querySelector('canvas');
    Object.defineProperty(canvas, 'clientWidth', { value: 800, configurable: true }); Object.defineProperty(canvas, 'clientHeight', { value: 400, configurable: true });
    m.api().render(); await flush(); m.api().render();
    const box = m.app.querySelector('.clarity-panels > .clarity-panel');
    assert(box, 'the panel stands in a layer over the canvas');
    assertEqual(modes.join(), 'overlay', 'and says so');
    assertEqual(box.dataset.panel, 'overlay');
    assertEqual([box.style.width, box.style.height].join(), '400px,200px', 'laid out at its size: 400 × 200 CSS pixels for 2 × 1');
    assert(/^matrix3d\(/.test(box.style.transform) && box.style.transformOrigin === '0 0', 'turned in CSS: ' + box.style.transform.slice(0, 60));
    box.querySelector('#press').click(); await flush();
    assertEqual(box.querySelector('#shown').textContent, 'pressed 1', 'a click on its button is the page\'s click, and state shows on it');
    const scene = m.scene, panel = scene.children.find((n) => n.name === 'menu');
    assert(panel && panel.panel.mode === 'overlay' && panel.panel.element === box, 'node.panel says which way it is drawn');
    assert(!panel.children[0].material, 'nothing is drawn in the scene for it: the DOM is the picture');
    panel.position[2] = 9; m.api().render(); m.api().render();
    assertEqual(box.style.visibility, 'hidden', 'behind the eye: hidden');
  } finally { m.unmount(); delete globalThis.__mode; }
  assertEqual(document.querySelector('.clarity-panel'), null, 'gone with the component');
});

t('PN3: <Panel> where the browser can (HTML-in-Canvas): the DOM goes inside the canvas, which takes content="drawable"; each paint draws it into the texture of a rectangle in the scene, and the canvas is told where it was drawn, in CSS pixels', async () => {
  const kit = await glForTests(), P = window.HTMLCanvasElement.prototype, told = [], painted = [];
  P.updateElementGeometry = function (el, o) { told.push({ el, o }); };
  P.clearElementGeometry = function () {};
  P.requestPaint = function () { this.dispatchEvent(Object.assign(new window.Event('paint'), { changedElements: [...this.querySelectorAll('[drawable]')] })); };
  globalThis.DOMMatrix ??= class { constructor(a) { this.m = Array.from(a); } };
  try {
    const m = await kit.mountWith(SOURCE, {}, 'Panel');
    try {
      const gl = m.gl();
      gl.texElementSubImage2D = (target, level, x, y, el, size) => painted.push({ el, size });
      const canvas = m.app.querySelector('canvas');
      canvas.width = 1600; canvas.height = 800;                      // two canvas pixels a CSS pixel
      Object.defineProperty(canvas, 'clientWidth', { value: 800, configurable: true }); Object.defineProperty(canvas, 'clientHeight', { value: 400, configurable: true });
      m.api().render(); await flush(); m.api().render();
      const box = canvas.querySelector('.clarity-panel');
      assert(box && box.hasAttribute('drawable'), 'the panel\'s DOM is inside the canvas, drawable');
      assertEqual(canvas.getAttribute('content'), 'drawable', 'the canvas lays out what is in it');
      assertEqual(box.dataset.panel, 'canvas');
      canvas.requestPaint(); m.api().render();
      assert(painted.length && painted.at(-1).el === box, 'a paint draws the panel into its texture');
      const { width, height } = painted.at(-1).size;
      assert(width === Math.round(height * 2) && width >= 400, 'at its aspect, at least a texel a CSS pixel: ' + width + ' × ' + height);
      const last = told.filter((x) => x.el === box).at(-1);
      assert(last, 'the canvas is told where the panel was drawn');
      const mx = last.o.canvasTransform.m, w = mx[3] * 200 + mx[7] * 100 + mx[15];
      near((mx[0] * 200 + mx[4] * 100 + mx[12]) / w, 400, 1e-6, 'the middle of its box is the middle of the canvas, in CSS pixels (800 across), as Chrome reads it');
      near((mx[1] * 200 + mx[5] * 100 + mx[13]) / w, 200, 1e-6, '… and down (400)');
      const panel = m.scene.children.find((n) => n.name === 'menu');
      assert(panel.children[0].material, 'a rectangle is drawn in the scene with the picture of it');
      box.querySelector('#press').click(); await flush();
      assertEqual(box.querySelector('#shown').textContent, 'pressed 1', 'and it is still the page: state and clicks');
    } finally { m.unmount(); }
  } finally { delete P.updateElementGeometry; delete P.clearElementGeometry; delete P.requestPaint; }
});

t('PN4: htmlInCanvas() asks the canvas and the renderer, WebGL2 and WebGPU', async () => {
  const { G } = await glForTests();
  const canvas = { updateElementGeometry() {} };
  assertEqual(G.htmlInCanvas(canvas, { backend: 'webgl2', gl: { texElementSubImage2D() {} } }), true);
  assertEqual(G.htmlInCanvas(canvas, { backend: 'webgl2', gl: {} }), false, 'a WebGL that cannot draw an element');
  assertEqual(G.htmlInCanvas(canvas, { backend: 'webgpu', device: { queue: { drawElementImageToTexture() {} } } }), true);
  assertEqual(G.htmlInCanvas({}, { backend: 'webgl2', gl: { texElementSubImage2D() {} } }), false, 'a canvas that cannot be told where things were drawn');
  assertEqual(G.htmlInCanvas(null, null), false);
});

t('DC1: a decal on a box is the part of the box\'s face inside the decal\'s box, lifted off it a little, with the picture laid across it; on an edge it bends round onto both faces; faces that turn away get none', async () => {
  const { G } = await glForTests();
  const geometry = new G.Geometry({ attributes: { position: { data: new Float32Array(G.box(2, 2, 2)) } } });
  const node = new G.Node(geometry); node.position = [5, 0, 0]; node.updateWorld();
  const flat = G.decalTriangles(geometry, node.world, { at: [5, 0, 1], normal: [0, 0, 1], size: [1, 0.5, 0.4], lift: 0.01 });
  assert(flat && flat.positions.length / 9 >= 2, 'triangles on the front face: ' + (flat && flat.positions.length / 9));
  const p = flat.positions, u = flat.uvs;
  for (let i = 0; i < p.length; i += 3) {
    near(p[i + 2], 1.01, 1e-5, 'on the face (z = 1), lifted 0.01');
    assert(Math.abs(p[i]) <= 0.5 + 1e-6 && Math.abs(p[i + 1]) <= 0.25 + 1e-6, 'inside the decal: ' + [p[i], p[i + 1]]);
  }
  for (let i = 0; i < u.length; i += 2) assert(u[i] >= -1e-6 && u[i] <= 1 + 1e-6 && u[i + 1] >= -1e-6 && u[i + 1] <= 1 + 1e-6, 'its picture covers it: ' + [u[i], u[i + 1]]);
  const corner = Array.from({ length: u.length / 2 }, (_, i) => [u[i * 2], u[i * 2 + 1], p[i * 3], p[i * 3 + 1]]);
  assert(corner.some(([s, t, x, y]) => Math.abs(s) < 1e-6 && Math.abs(t) < 1e-6 && Math.abs(x + 0.5) < 1e-6 && Math.abs(y - 0.25) < 1e-6), 'the top left of the picture is at the top left of the decal');
  // on the corner between the front (+z) and the right (+x) faces, looking out along both
  const bent = G.decalTriangles(geometry, node.world, { at: [6, 0, 1], normal: [1, 0, 1], size: [1, 1, 1] });
  const zs = new Set(), xs = new Set();
  for (let i = 0; i < bent.positions.length; i += 3) { if (Math.abs(bent.positions[i + 2] - 1.002) < 1e-4) zs.add(i); if (Math.abs(bent.positions[i] - 1.002) < 1e-4) xs.add(i); }
  assert(zs.size && xs.size, 'it bends round the edge onto both faces');
  assertEqual(G.decalTriangles(geometry, node.world, { at: [5, 0, -1], normal: [0, 0, 1], size: [1, 1, 3] })?.positions.length ?? 0, 0, 'a box that only reaches the back face, looking away from it: nothing');
  assertEqual(G.decalTriangles(geometry, node.world, { at: [50, 0, 0], normal: [0, 0, 1], size: [1, 1] }), null, 'nowhere near: nothing');
});

t('DC2: createDecal() hangs its picture under every mesh it touches, so it moves with them; set() makes it again elsewhere', async () => {
  const { G } = await glForTests();
  const lights = G.createLights();
  const wall = new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array(G.box(4, 3, 0.2)) } } }));
  const shelf = new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array(G.box(1, 0.1, 0.5)) } } }));
  shelf.position = [0, -1, 0.35]; const room = new G.Node(); room.add(wall, shelf);
  const d = G.createDecal(lights, room, { at: [0, -0.9, 0.1], normal: [0, 0, 1], size: [0.8, 0.8, 1] });
  assertEqual(d.nodes.length, 2, 'on the wall and on the shelf in front of it');
  assert(wall.children.includes(d.nodes[0]) || shelf.children.includes(d.nodes[0]), 'a child of what it is on');
  assert(d.material.blend === 'alpha' && d.material.polygonOffset, 'drawn over the surface, blended');
  d.set({ at: [1.5, 1, 0.1], size: [0.4, 0.4, 0.3] });
  assertEqual(d.nodes.length, 1, 'moved to the top corner: on the wall alone');
  d.dispose();
  assertEqual(wall.children.length + shelf.children.length, 0, 'gone');
});

t('TS1: textShape: outlines traced round what is solid, at the half-way grey, with holes found by what lies inside what; extruded, each letter is closed', async () => {
  const { G } = await glForTests();
  const W = 60, H = 40, g = new Float32Array(W * H);
  const fill = (x0, y0, x1, y1, v) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) g[y * W + x] = v; };
  fill(5, 5, 25, 25, 1); fill(10, 10, 20, 20, 0); fill(13, 13, 17, 17, 1); fill(35, 8, 50, 30, 1);   // a ring with a dot in its hole, and a bar
  const area = (l) => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
  const shapes = G.outlinesOf(g, W, H).map((s) => ({ a: Math.round(area(s.outline)), holes: s.holes.map((h) => Math.round(area(h))) })).sort((x, y) => y.a - x.a);
  assertEqual(JSON.stringify(shapes), '[{"a":400,"holes":[100]},{"a":330,"holes":[]},{"a":16,"holes":[]}]', 'the ring and its hole, the bar, the dot in the hole');
  // a solid made of an outline with a hole: every edge has two faces
  const ring = G.outlinesOf(g, W, H).find((s) => s.holes.length);
  const tris = G.extrude(ring.outline, 2, { holes: ring.holes }), edges = new Map();
  const key = (i) => tris.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(4)).join(',');
  for (let f = 0; f < tris.length / 9; f++) for (let k = 0; k < 3; k++) { const a = key(f * 3 + k), b = key(f * 3 + (k + 1) % 3), e = a < b ? a + '|' + b : b + '|' + a; edges.set(e, (edges.get(e) || 0) + 1); }
  assert([...edges.values()].every((n) => n === 2), 'closed: no edge with one face');
  // the same letter with its edges cut back: still closed, and less of it; the hole let out, the outline brought in
  const cut = G.extrude(ring.outline, 2, { holes: ring.holes, bevel: 0.5, bevelSegments: 2 }), cutEdges = new Map();
  const keyOf = (i) => cut.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(4)).join(',');
  for (let f = 0; f < cut.length / 9; f++) for (let k = 0; k < 3; k++) { const a = keyOf(f * 3 + k), b = keyOf(f * 3 + (k + 1) % 3); if (a === b) continue; const e = a < b ? a + '|' + b : b + '|' + a; cutEdges.set(e, (cutEdges.get(e) || 0) + 1); }
  assert([...cutEdges.values()].every((n) => n === 2), 'bevelled: closed');
  const vol = (p) => { let v = 0; for (let i = 0; i < p.length; i += 9) v += (p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6])) / 6; return v; };
  assert(Math.abs(vol(tris) - 600) < 1e-6 && vol(cut) < 600 && vol(cut) > 600 - 2 * 0.5 * (80 + 40) * 0.5, 'bevelled: less of it, by no more than a straight cut takes: ' + vol(tris) + ' → ' + vol(cut));
  assertEqual(G.textShape('').length, 0, 'no words, no triangles');
});
