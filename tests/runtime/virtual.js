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

// a server made up for the tests: it answers a request for a range of bytes when it is told to, in the order it is told to
function shelf(file, { ranges = true } = {}) {
  const held = [], asked = [];
  const fetch = (url, options = {}) => new Promise((resolve) => {
    const m = /bytes=(\d+)-(\d+)/.exec(options.headers?.Range || ''), from = m ? +m[1] : 0, to = m ? Math.min(+m[2] + 1, file.length) : file.length;
    asked.push([from, to]);
    const answer = () => resolve(ranges && m ? { ok: true, status: 206, arrayBuffer: async () => file.slice(from, to).buffer } : { ok: true, status: 200, arrayBuffer: async () => file.slice().buffer });
    held.push(answer);
  });
  return { fetch, asked, held, async give(which = 0) { const a = held.splice(which, 1)[0]; if (a) a(); for (let i = 0; i < 6; i++) await flush(); return !!a; }, async all() { while (held.length) await this.give(); } };
}

t('VG6: packClusters() and loadClusters(): a mesh packed into a file comes back as the same clusters and the same triangles, its corners in the order the pages bring them; from bytes it is all there at once; a server that knows no ranges is taken at its word; what is not such a file, or is cut short, is refused', async () => {
  const { G } = await glForTests(), data = ball(G), file = G.packClusters(data, { page: 6000 });
  const back = await G.loadClusters(file);
  assert(back.stream.pages > 12 && back.stream.loaded === 1 && back.count === data.count && back.triangles === data.triangles && back.levels.length === data.levels.length, `the head and the first page: ${back.stream.pages} pages, the coarsest here`);
  await back.stream.whole();
  assertEqual(`${back.stream.loaded} ${back.stream.bytes} ${back.stream.idle}`, `${back.stream.pages} ${file.length} true`, 'whole(): every page, every byte');
  assert(back.stream.state.every((v, i) => v & 1) && back.position.length === data.position.length && back.indices.length === data.indices.length, 'every cluster is here');
  // the same triangles, by where their corners are, cluster for cluster (the clusters are in another order: by the ball round their own corners)
  const where = (d, v) => `${d.position[v * 3]},${d.position[v * 3 + 1]},${d.position[v * 3 + 2]}`, shape = (d, i) => { const w = new Uint32Array(d.clusters.buffer, d.clusters.byteOffset, d.clusters.length), f = w[i * G.CLUSTER + 14], n = w[i * G.CLUSTER + 15], out = []; for (let k = f; k < f + n; k += 3) out.push([0, 1, 2].map((j) => where(d, d.indices[k + j])).join('|')); return out.join(';'); };
  const mine = new Map(); for (let i = 0; i < data.count; i++) mine.set(shape(data, i), i);
  for (let i = 0; i < back.count; i++) { const from = mine.get(shape(back, i)); assert(from !== undefined, `cluster ${i} of the file is a cluster of the mesh, triangle for triangle`); for (let k = 0; k < 14; k++) assert(back.clusters[i * G.CLUSTER + k] === data.clusters[from * G.CLUSTER + k], 'with its balls and its errors'); mine.delete(shape(back, i)); }
  assertEqual(mine.size, 0, 'and every cluster of the mesh is in the file');
  for (const [eye, pixels] of [[[0, 0, 1.3], 1], [[2, 1, 4], 0.5], [[0, 0, 60], 2]]) { const a = surface(G, back, G.cutOf(back, eye, { pixels, scale: 600 })), b = surface(G, data, G.cutOf(data, eye, { pixels, scale: 600 })); assertEqual(`${a.triangles} ${a.open} ${a.crowded}`, `${b.triangles} 0 0`, 'all of it here: the same answer as the mesh in memory gives'); }
  // the normals came with their corners
  for (let v = 0; v < 200; v++) { const l = Math.hypot(back.normal[v * 3], back.normal[v * 3 + 1], back.normal[v * 3 + 2]), d = back.normal[v * 3] * back.position[v * 3] + back.normal[v * 3 + 1] * back.position[v * 3 + 1] + back.normal[v * 3 + 2] * back.position[v * 3 + 2]; assert(Math.abs(l - 1) < 1e-3 && d > 0.9, 'a ball\'s corners face outwards'); }
  // a server that sends the whole file whatever is asked
  const plain = shelf(file, { ranges: false }), loading = G.loadClusters('/rock.clusters', { fetch: plain.fetch });
  await plain.all(); const whole = await loading;
  assert(plain.asked.length === 1 && whole.stream.loaded === 1, 'asked once: the whole file came, and is kept');
  await whole.stream.whole();
  assert(plain.asked.length === 1 && whole.stream.loaded === whole.stream.pages, 'the rest is taken from what came: nothing more is asked');
  const no = async (b) => { try { await G.loadClusters(b); return ''; } catch (e) { return e.message; } };
  assert(/not a file of clusters/.test(await no(new Uint8Array(100))) && /cut short/.test(await no(file.subarray(0, 300))) && /version 9/.test(await no((() => { const b = file.slice(); b[4] = 9; return b; })())), 'not such a file, cut short, a version not known: ' + await no(file.subarray(0, 300)));
  let gone = ''; try { await G.loadClusters('/none', { fetch: async () => ({ ok: false, status: 404 }) }); } catch (e) { gone = e.message; }
  assert(/loadClusters: \/none: 404/.test(gone), 'a file that is not there: ' + gone);
});

t('VG7: a mesh that comes piece by piece is one whole surface at every moment: whatever pages have come, in whatever order they come, for any eye; a far eye asks for few pages and a near one for those where it is; a page that fails is asked for again', async () => {
  const { G } = await glForTests(), data = ball(G), file = G.packClusters(data, { page: 5000 });
  const server = shelf(file), loading = G.loadClusters('/rock.clusters', { fetch: server.fetch, parallel: 3 });
  await server.give();                                  // the head (and the first page, when it is within the first 64 KB)
  if (server.held.length) await server.give();
  const mesh = await loading, st = mesh.stream;
  assert(st.loaded === 1 && server.asked.length <= 2 && server.asked[0][0] === 0, 'the head and the coarsest clusters: at most two requests');
  const whole = (eye, pixels, what) => { const s = surface(G, mesh, G.cutOf(mesh, eye, { pixels, scale: 600 })); assert(s.open === 0 && s.crowded === 0 && s.triangles >= 20, `${what}: every edge is shared by two triangles (${s.triangles} triangles, ${s.open} open, ${s.crowded} crowded)`); return s.triangles; };
  const eyes = [[[0, 0, 1.15], 1], [[0.9, 0.6, 0.9], 0.5], [[0, 5, 0], 1], [[0, 0, 80], 1]];
  const coarse = whole([0, 0, 1.15], 1, 'with the first page alone');
  // far away: what is here is enough, and nothing is asked for
  st.ask([0, 0, 400], { pixels: 1, scale: 600 });
  assert(st.idle && server.held.length === 0, 'an eye far away asks for nothing more');
  // near one side, allowing four pixels: pages are asked for, three at a time; they come in any order, late ones first
  let seed = 3, steps = 0; const rnd = (k) => (seed = (seed * 1664525 + 1013904223) >>> 0) % k;
  const near = [0, 0, 1.15], how = { pixels: 4, scale: 300 }, sees = (d) => { const s = surface(G, d, G.cutOf(d, near, how)); assert(s.open === 0 && s.crowded === 0, 'what the near eye sees is whole'); return s.triangles; };
  let before = sees(mesh);
  for (let round = 0; round < 400; round++) {
    st.ask(near, how);
    if (!server.held.length) break;
    assert(server.held.length <= 3, 'never more on their way than was allowed: ' + server.held.length);
    await server.give(rnd(server.held.length)); steps++;
    for (const [eye, pixels] of eyes) whole(eye, pixels, `after ${steps} pages (${st.loaded} in place), eye ${eye}`);
    const now = sees(mesh); assert(now >= before, 'what the near eye sees never gets coarser as pages come'); before = now;
  }
  const full = sees(data);
  assert(steps > 4 && st.idle && before === full, `when all it asked for has come (${steps} pages of ${st.pages}), the near eye sees what the mesh in memory would show it: ${before} triangles for ${full}`);
  assert(st.loaded < st.pages * 0.8 && st.bytes < file.length * 0.8, `and what it did not need was never fetched: ${st.loaded} of ${st.pages} pages, ${st.bytes} of ${file.length} bytes`);
  // the other side: more comes; and all of it, in the end
  for (let round = 0; round < 400; round++) { st.ask([0, 0, -1.15], { pixels: 1, scale: 600 }); if (!server.held.length) break; await server.give(server.held.length - 1); whole([0, 0.3, -1.2], 0.7, 'the other side, while it comes'); }
  const all = st.whole();
  for (let round = 0; round < 2000 && st.loaded < st.pages; round++) { await server.give(rnd(Math.max(1, server.held.length))); if (!(round % 7)) whole([1, 1, 1], 0.3, 'while the rest comes'); }
  await all;
  assertEqual(surface(G, mesh, G.cutOf(mesh, [0, 0, 3], { pixels: 0 })).triangles, 20480, 'all of it: the mesh itself');
  // a page that does not come is asked for again, a few times, and the surface stays whole meanwhile
  let fails = 2; const flaky = shelf(file), bad = (url, o) => (fails > 0 && /bytes=(\d+)/.exec(o.headers.Range)[1] > 70000 && fails-- ? Promise.reject(new Error('the line dropped')) : flaky.fetch(url, o));
  const warns = [], warn = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  try {
    const p2 = G.loadClusters('/rock.clusters', { fetch: bad, parallel: 2 }); await flaky.all(); await flaky.all(); const m2 = await p2;
    for (let round = 0; round < 300; round++) { const had = m2.stream.loaded; m2.stream.ask(near, how); for (let i = 0; i < 4; i++) await flush(); await flaky.all(); if (m2.stream.loaded === had && m2.stream.idle && !flaky.held.length) break; }
    assert(fails === 0 && warns.length === 2 && sees(m2) === full, `two pages dropped on the way were asked for again and came: ${warns.length} warnings`);
  } finally { console.warn = warn; }
});
