/**
 * Virtual geometry (packages/clarity-gl/src/clusters.js, virtual.js): the side that needs no GPU.
 * A mesh is cut into clusters with coarser clusters over them; what is tested here is that the
 * question each cluster answers alone always adds up to one whole surface: for any eye and any
 * allowed error, the triangles chosen have every edge shared by exactly two of them, as the
 * mesh's own do. And that the page's own asking (WebGL2) and <VirtualMesh> do what they say.
 * The compute pass and the pictures are tested on a real GPU: tests/e2e/virtual-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// the triangles of a set of clusters: how many, and how many edges are not shared by exactly two of them
function surface(G, data, cut) {
  const whole = new Uint32Array(data.clusters.buffer), V = data.position.length / 3, edges = new Map();
  let triangles = 0;
  for (const i of cut) {
    const first = whole[i * G.CLUSTER + 14], n = whole[i * G.CLUSTER + 15];
    triangles += n / 3;
    for (let k = first; k < first + n; k += 3) for (let e = 0; e < 3; e++) { const a = data.indices[k + e], b = data.indices[k + (e + 1) % 3], key = a < b ? a * V + b : b * V + a; edges.set(key, (edges.get(key) || 0) + 1); }
  }
  let open = 0, crowded = 0;
  for (const c of edges.values()) { if (c === 1) open++; else if (c > 2) crowded++; }
  return { triangles, open, crowded };
}
let made = null;
const ball = (G) => made || (made = G.buildClusters(G.sphere(1, 31)));       // 20,480 triangles

t('VG1: a mesh is cut into clusters with coarser levels over them, each about half the one below, down to a single cluster; corners at one place are one, and no new corners are made', async () => {
  const { G } = await glForTests();
  const list = G.sphere(1, 31), data = ball(G);
  assertEqual(data.triangles, 20480); assertEqual(data.position.length / 3, 10242, 'a list of triangles repeats its corners (and a ball worked out face by face differs in the last digit where faces meet): they are made one');
  assertEqual(data.normal.length, data.position.length); assert(data.color === null);
  assertEqual(data.levels[0].triangles, 20480); assertEqual(data.levels[data.levels.length - 1].clusters, 1, 'the coarsest level is one cluster');
  for (let i = 1; i < data.levels.length; i++) { const r = data.levels[i].triangles / data.levels[i - 1].triangles; assert(r > 0.3 && r <= 0.76, `level ${i} has about half the triangles of the one below: ${r}`); }
  assertEqual(data.count, data.levels.reduce((s, l) => s + l.clusters, 0)); assertEqual(data.clusters.length, data.count * G.CLUSTER);
  const whole = new Uint32Array(data.clusters.buffer);
  let at = 0, most = 0, least = Infinity;
  for (let i = 0; i < data.count; i++) {
    const o = i * G.CLUSTER, n = whole[o + 15];
    assertEqual(whole[o + 14], at, 'the triangles of the clusters lie one after another'); at += n;
    most = Math.max(most, n / 3); least = Math.min(least, n / 3);
    const c = data.clusters;
    assert(c[o + 13] >= c[o + 12], 'the error of what stands in for a cluster is never less than its own');
    assert(Math.hypot(c[o + 4] - c[o], c[o + 5] - c[o + 1], c[o + 6] - c[o + 2]) + c[o + 3] <= c[o + 7] * 1.0001 + 1e-6 || c[o + 13] > 1e29, 'and its ball holds the cluster\'s own');
  }
  assertEqual(at, data.indices.length); assert(most <= 192 && least >= 4, 'clusters are of a size: ' + least + ' … ' + most);
  let top = 0; for (const v of data.indices) if (v > top) top = v;
  assert(top < data.position.length / 3, 'every level draws from the corners the mesh came with');
  // an indexed mesh with its own normals and colours, and a Geometry, are taken too
  const tri = G.box(1, 1, 1), geo = new G.Geometry({ attributes: { position: { data: tri }, normal: { data: G.normals(tri) }, color: { data: tri.map((v) => v + 0.5) } } });
  const boxed = G.buildClusters(geo);
  assertEqual(boxed.triangles + ',' + boxed.position.length / 3 + ',' + boxed.count, '12,8,1'); assert(boxed.color && boxed.color.length === 24, 'colours come along, a corner\'s first');
  const flat = G.buildClusters({ position: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), index: new Uint16Array([0, 1, 2, 0, 2, 3, 0, 0, 1]) });
  assertEqual(flat.triangles, 2, 'a triangle with two corners at one place is dropped');
  assert(Math.abs(flat.normal[2] - 1) < 1e-6, 'normals are worked out where none are given');
  void list;
});

t('VG2: whatever the eye and whatever error is allowed, the clusters that answer yes make one whole surface: no hole, no overlap; fewer triangles from further away', async () => {
  const { G } = await glForTests();
  const data = ball(G), counts = [];
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (const d of [1.02, 1.5, 3, 10, 40, 400]) {
    const cut = G.cutOf(data, [0, 0, d], { pixels: 1, scale: 500 }), s = surface(G, data, cut);
    assertEqual(s.open + ',' + s.crowded, '0,0', `from ${d} away every edge is shared by two triangles`);
    counts.push(s.triangles);
  }
  for (let i = 1; i < counts.length; i++) assert(counts[i] <= counts[i - 1], 'never more triangles from further away: ' + counts.join());
  assert(counts[0] > 8000 && counts[counts.length - 1] <= 200, 'near, a good part of the mesh\'s own triangles; far, a hundred or so: ' + counts.join());
  // forty eyes anywhere, close and far, inside and out, with every kind of allowance
  for (let k = 0; k < 40; k++) {
    const r = 0.2 + rnd() * rnd() * 30, a = rnd() * 6.283, b = rnd() * 3.1416, eye = [r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], pixels = 0.1 + rnd() * rnd() * 20;
    const s = surface(G, data, G.cutOf(data, eye, { pixels, scale: 200 + rnd() * 1500 }));
    assert(s.open === 0 && s.crowded === 0 && s.triangles >= 20, `eye ${eye.map((v) => v.toFixed(2))} allowing ${pixels.toFixed(2)}: whole (${s.triangles} triangles, ${s.open} open, ${s.crowded} crowded)`);
  }
  // nothing allowed: the mesh itself; anything allowed: the coarsest cluster
  assertEqual(surface(G, data, G.cutOf(data, [0, 0, 3], { pixels: 0 })).triangles, 20480);
  assertEqual(G.cutOf(data, [0, 0, 3], { pixels: 1e9 }).length, 1);
  // a camera with no perspective: one answer for the whole mesh, by how large it is drawn
  const fine = surface(G, data, G.cutOf(data, [0, 0, 3], { pixels: 1, scale: 5000, flat: true })), rough = surface(G, data, G.cutOf(data, [0, 0, 3], { pixels: 1, scale: 20, flat: true }));
  assert(fine.open === 0 && rough.open === 0 && fine.triangles > rough.triangles * 4, 'flat: ' + fine.triangles + ' and ' + rough.triangles);
  const seen = []; G.cutOf(data, [0, 0, 3], { visit: (i) => seen.push(i) });
  assertEqual(seen.join(), G.cutOf(data, [0, 0, 3]).join(), 'visit() is called for the same clusters');
});

t('VG3: a shape with holes through it and thin parts stays whole too, and coarser levels stay close to it', async () => {
  const { G } = await glForTests();
  const data = G.buildClusters(G.torusKnot(1, 0.3, 200, 24));       // 9,600 triangles
  assertEqual(data.triangles, 9600); assertEqual(data.position.length / 3, 4800);
  for (const [eye, pixels] of [[[0, 0, 2], 1], [[0, 0, 20], 1], [[3, 1, 0.5], 0.5], [[0, 0, 200], 1], [[0.2, 0.1, 0], 3]]) {
    const s = surface(G, data, G.cutOf(data, eye, { pixels, scale: 600 }));
    assertEqual(s.open + ',' + s.crowded, '0,0', `eye ${eye}: whole`);
  }
  // how far the coarse levels are from the mesh: every corner they keep is one of the mesh's, so it is the errors that say; they grow gently
  const c = data.clusters; let i = 0, before = 0;
  for (const l of data.levels) { let e = 0; for (let k = 0; k < l.clusters; k++, i++) e = Math.max(e, c[i * G.CLUSTER + 12]); assert(e >= before, 'coarser levels are further off, never nearer'); before = e; }
  assert(before < 0.6, 'the coarsest is still within the pipe\'s own thickness of it: ' + before);
});

t('VG4: with WebGL2 the page asks the clusters itself: the list of triangles follows the eye, is sent only when it changes, and leaves out what is outside the picture', async () => {
  const { G } = await glForTests();
  const data = ball(G), renderer = { backend: 'webgl2', lost: false, height: 400 }, lights = G.createLights();
  const v = G.createVirtual(renderer, data, G.standard(lights, {})), geo = v.node.geometry, root = new G.Node();
  root.add(v.node); root.updateWorld(null);
  assert(v.triangles === 20480 && v.clusters === data.count && v.node.pickable === false && geo.attributes.normal.data === data.normal);
  const camera = new G.Camera(); camera.perspective(40, 1, 0.05, 500);
  const from = async (d, aim = [0, 0, 0]) => { camera.place([0, 0, d], aim); v.update(camera); return (await v.drawn()).triangles; };
  const near = await from(3), version = geo.index.version;
  assertEqual(geo.count, near * 3); assert(geo.index.data.length === near * 3 && geo.index.data instanceof Uint32Array);
  assertEqual(near, surface(G, data, G.cutOf(data, [0, 0, 3], { pixels: 1, scale: camera.projection[5] * 200, near: 0.05 })).triangles, 'the triangles of the clusters the question chooses (all of the ball is in the picture)');
  v.update(camera);
  assertEqual(geo.index.version, version, 'the same eye again: nothing is sent');
  const far = await from(60);
  assert(far < near / 10 && geo.index.version > version, 'from far away: a tenth, and the list is sent anew: ' + near + ' → ' + far);
  v.error = 8; const loose = await from(3); v.error = 1;
  assert(loose < near / 2, 'more error allowed: fewer triangles: ' + loose);
  const aside = await from(1.3, [2, 0, 0]);
  assert(aside > 0 && aside < await from(1.3), 'most of it outside the picture: those clusters are left out');
  assertEqual(await from(3, [0, 0, 10]), 0, 'looking away: nothing');
  // the node's own place and size: the eye is asked for in the mesh's own space
  v.node.position = [100, 0, 0]; v.node.scale = [5, 5, 5]; root.updateWorld(null);
  camera.place([100, 0, 15], [100, 0, 0]); v.update(camera);
  assertEqual((await v.drawn()).triangles, near, 'five times as large and five times as far: the same answer');
  v.dispose();
});

t('VG5: <VirtualMesh> in a scene draws the data it is given with the scene\'s lights, follows the camera, and its error is state', async () => {
  const { G, mountWith, find } = await glForTests();
  globalThis.__rock = ball(G); globalThis.__virt = null;
  const m = await mountWith(`
    component App() {
      state far = 3
      state allow = 1
      render {
        <div>
          <button id="far" on:click={ far = 60 }>{ "far" }</button>
          <button id="loose" on:click={ far = 3, allow = 8 }>{ "loose" }</button>
          <Scene camera={ { position: [0, 0, far], lookAt: [0, 0, 0], near: 0.05, far: 500 } } onCreated={ globalThis.__created }>
            <VirtualMesh name="rock" data={ globalThis.__rock } error={ allow } color="#ff0000" castShadow onCreated={ (v) => { globalThis.__virt = v } } />
          </Scene>
        </div>
      }
    }`, {}, 'VirtualMesh');
  m.step();
  const v = globalThis.__virt, holder = find(m.scene, 'rock');
  assert(v && holder.children[0] === v.node && v.node.layers === holder.layers && (v.node.layers & 2) === 2, 'under its own node, throwing shadows as it was told to');
  assert(Array.from(v.node.material.uniforms.uColor.value).join() === '1,0,0' && v.node.material.uniforms.uSunDir === m.api().lights.uniforms.uSunDir, 'a standard surface with the scene\'s lights and its own colour');
  const near = (await v.drawn()).triangles;
  assert(near > 2000 && near < 20480, 'some of the mesh\'s triangles, not all: ' + near);
  m.app.querySelector('#far').click(); await flush(); m.step(); m.step();
  const far = (await v.drawn()).triangles;
  assert(far < near / 5, 'the camera moved away: far fewer: ' + far);
  m.app.querySelector('#loose').click(); await flush(); m.step(); m.step();
  const loose = (await v.drawn()).triangles;
  assert(v.error === 8 && loose < near / 2 && loose > far, 'back near with more error allowed: between the two: ' + loose);
  m.unmount(); delete globalThis.__rock; delete globalThis.__virt;
});
