/**
 * 0.15 in @clarity-js/gl: voxels. The mesher (which faces are made, how they are joined, which
 * way they look, how corners are shaded), edits that re-mesh one chunk, the ray that finds a
 * block, a box sliding through the world, saving, MagicaVoxel models, and <Voxels> in a scene.
 * No GPU is needed for any of it; the same world on a real WebGL2 context is in tests/e2e.
 */

import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, flush, SRC } from './harness.js';
import { glForTests } from './scene.js';
import { makeVDB } from './vdb-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;

// every triangle's own normal against the normal its corners carry: how many look the wrong way
function backwards(m) {
  let bad = 0;
  for (let i = 0; i < m.index.length; i += 3) {
    const [a, b, c] = [m.index[i], m.index[i + 1], m.index[i + 2]].map((k) => [m.position[k * 3], m.position[k * 3 + 1], m.position[k * 3 + 2]]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = m.index[i] * 3;
    if (n[0] * m.normal[k] + n[1] * m.normal[k + 1] + n[2] * m.normal[k + 2] <= 0) bad++;
  }
  return bad;
}
const kinds = (...list) => { const k = new Uint8Array(256); list.forEach((v, i) => { k[i + 1] = v; }); return k; };
const WHITE = [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0, 0, 1]];

t('VOX1: one block is six faces that look outwards; two blocks side by side share none', async () => {
  const { G } = await glForTests();
  const one = G.meshChunk(4, (x, y, z) => (x === 1 && y === 1 && z === 1 ? 1 : 0), kinds(1), WHITE);
  assertEqual(one.solid.position.length / 3, 24, 'four corners a face');
  assertEqual(one.solid.index.length, 36, 'two triangles a face');
  assertEqual(backwards(one.solid), 0, 'every triangle faces the way its normal says');
  assertEqual(one.clear, null, 'nothing see-through');
  const lo = Math.min(...one.solid.position), hi = Math.max(...one.solid.position);
  assert(lo === 1 && hi === 2, 'it fills its cell: ' + lo + ' … ' + hi);
  // two different blocks, touching: the two faces between them are not made (10 left, none joined: they differ)
  const two = G.meshChunk(4, (x, y, z) => (y === 1 && z === 1 ? (x === 1 ? 1 : x === 2 ? 2 : 0) : 0), kinds(1, 1), WHITE);
  assertEqual(two.solid.index.length / 6, 10, 'faces of two touching blocks');
  assertEqual(backwards(two.solid), 0);
});

t('VOX2: flat runs of one block are joined into rectangles; a block standing on the floor shades the corners around it', async () => {
  const { G } = await glForTests();
  const slab = (x, y, z) => (y === 0 && x >= 0 && x < 4 && z >= 0 && z < 4 ? 1 : 0);
  const joined = G.meshChunk(4, slab, kinds(1), WHITE);
  assertEqual(joined.solid.index.length / 6, 6, 'a 4 × 1 × 4 slab is six rectangles');
  assertEqual(G.meshChunk(4, slab, kinds(1), WHITE, { greedy: false }).solid.index.length / 6, 16 * 2 + 4 * 4, 'and 48 squares when nothing is joined');
  assertEqual(backwards(joined.solid), 0);
  // a post on the slab: the floor around its foot is darker, far corners are not
  const post = (x, y, z) => (slab(x, y, z) || (x === 1 && z === 1 && y === 1) ? 1 : 0);
  const m = G.meshChunk(4, post, kinds(1), WHITE).solid;
  let dark = 0, bright = 0;
  for (let i = 0; i < m.position.length; i += 3) {
    if (m.normal[i + 1] !== 1 || m.position[i + 1] !== 1) continue;            // the floor's top face
    if (m.color[i] < 0.99) dark++; else bright++;
  }
  assert(dark >= 4 && bright > 0, 'corners at the foot of the post are shaded: ' + dark + ' dark, ' + bright + ' bright');
  assertEqual(backwards(m), 0);
  const plain = G.meshChunk(4, post, kinds(1), WHITE, { ao: false }).solid;
  assert(plain.color.every((v) => v === 1), 'with ao off every corner keeps the block\'s colour');
});

t('VOX3: blocks you can see through go to their own mesh; water against water has no face, stone against water keeps its own', async () => {
  const { G } = await glForTests();
  // x = 0: stone, x = 1 and 2: water, all at y = z = 1
  const look = (x, y, z) => (y === 1 && z === 1 ? (x === 0 ? 1 : x === 1 || x === 2 ? 2 : 0) : 0);
  const m = G.meshChunk(4, look, kinds(1, 2), WHITE);
  assertEqual(m.solid.index.length / 6, 6, 'the stone shows all six faces: the one under water is seen through it');
  assertEqual(m.clear.index.length / 6, 4 + 1, 'the two water blocks are one box without the face against the stone: four long sides joined, one end');
  assertEqual(backwards(m.clear), 0);
});

t('VOX4: a world in chunks: set and get, names, a change re-meshes its own chunk and the neighbour it borders', async () => {
  const { G } = await glForTests();
  const w = G.createVoxels({ blocks: { grass: '#5b8c3a', dirt: '#8a5a2b' }, chunk: 8 });
  assertEqual(w.blocks.join(), ',grass,dirt');
  assertEqual(w.id('dirt'), 2); assertEqual(w.name(1), 'grass'); assertEqual(w.id(null), 0);
  let threw = ''; try { w.set(0, 0, 0, 'lava'); } catch (e) { threw = e.message; }
  assert(/unknown block "lava".*grass, dirt/.test(threw), 'an unknown name says what there is: ' + threw);
  w.fill([-8, 0, -8], [7, 0, 7], 'grass');             // four chunks of floor
  assertEqual(w.stats.blocks, 256); assertEqual(w.stats.chunks, 4);
  assertEqual(w.get(-1, 0, -1), 1, 'cells below zero'); assertEqual(w.get(0, 1, 0), 0);
  assertEqual(w.pending, 4);
  assertEqual(w.update(), 0, 'all meshed');
  assertEqual(w.stats.meshed, 4); assertEqual(w.node.children.length, 4, 'one mesh a chunk');
  assertEqual(w.stats.triangles, 4 * 4 * 2, 'each chunk: top, bottom and its two outer sides (the sides between chunks are not made)');
  // the middle of a chunk: only that chunk
  w.set(3, 1, 3, 'dirt');
  assertEqual(w.pending, 1); w.update(); assertEqual(w.stats.meshed, 5);
  // on a border: the neighbour too (its shading sees this block); at a corner, all four
  w.set(0, 1, 3, 'dirt'); assertEqual(w.pending, 2); w.update();
  w.set(0, 1, 0, 'dirt'); assertEqual(w.pending, 4); w.update();
  assertEqual(w.set(0, 1, 0, 'dirt'), false, 'setting what is there changes nothing'); assertEqual(w.pending, 0);
  const b = w.bounds();
  assertEqual(b.min.join() + ' ' + b.max.join(), '-8,0,-8 7,1,7');
  // taking the last block of a chunk away takes its mesh away
  const lone = G.createVoxels({ chunk: 8 }); lone.set(20, 0, 0, 1); lone.update(); assertEqual(lone.node.children.length, 1);
  lone.set(20, 0, 0, 0); lone.update(); assertEqual(lone.node.children.length, 0, 'an empty chunk draws nothing');
  let heard = 0; w.onChange(() => heard++); w.set(1, 5, 1, 1); w.set(2, 5, 1, 1); await flush();
  assertEqual(heard, 1, 'listeners hear once of edits made together');
});

t('VOX5: pick() walks a ray from cell to cell: the block, the face it came in by, the empty cell in front; also through a world that was moved and scaled', async () => {
  const { G } = await glForTests();
  const w = G.createVoxels({ blocks: { stone: '#888' } });
  w.fill([0, 0, 0], [3, 0, 3], 'stone'); w.set(2, 1, 2, 'stone');
  let h = w.pick([2.5, 9, 2.5], [0, -1, 0]);
  assertEqual(h.block.join(), '2,1,2'); assertEqual(h.face.join(), '0,1,0'); assertEqual(h.place.join(), '2,2,2');
  assert(near(h.distance, 7) && near(h.point[1], 2), 'where and how far: ' + h.distance);
  assertEqual(h.name, 'stone');
  h = w.pick([-5, 1.5, 2.5], [1, 0, 0]);
  assertEqual(h.block.join() + ' ' + h.face.join(), '2,1,2 -1,0,0', 'from the side');
  h = w.pick([0.5, 5, 0.5], [0.3, -1, 0.2]);
  assertEqual(h.block[1], 0, 'a slanted ray lands on the floor');
  assertEqual(w.pick([0.5, 5, 0.5], [0, 1, 0]), null, 'looking away');
  assertEqual(w.pick([0.5, 500, 0.5], [0, -1, 0], 50), null, 'too far');
  // at(): a point on a face and its normal, as a pointer event gives them
  const a = w.at([2.3, 2, 2.6], [0, 1, 0]);
  assertEqual(a.block.join() + ' ' + a.place.join() + ' ' + a.id, '2,1,2 2,2,2 1');
  assertEqual(w.at([2, 1.5, 2.5], [-1, 0, 0]).block.join(), '2,1,2', 'a side face, on the cell\'s edge');
  // the world moved and made half as big: rays are taken into its own space, answers come back in the scene's
  w.node.position = [10, 0, 0]; w.node.scale = [0.5, 0.5, 0.5]; w.node.updateWorld(null);
  h = w.pick([11.25, 9, 1.25], [0, -1, 0]);
  assertEqual(h.block.join(), '2,1,2'); assert(near(h.point[1], 1) && near(h.distance, 8), 'in the scene: ' + JSON.stringify(h.point));
});

t('VOX6: move() slides a box through the world: it lands, it stops at walls and slides along them', async () => {
  const { G } = await glForTests();
  const w = G.createVoxels();
  w.fill([-4, 0, -4], [4, 0, 4], 1); w.fill([3, 1, -4], [3, 3, 4], 1);       // a floor, and a wall at x = 3
  const half = [0.3, 0.9, 0.3];
  let r = w.move([0.5, 5, 0.5], half, [0, -10, 0]);
  assert(r.grounded && near(r.position[1], 1.9), 'falls and stands on the floor: y ' + r.position[1]);
  assertEqual(r.hit.join(), '0,-1,0');
  r = w.move(r.position, half, [5, 0, 1]);
  assert(near(r.position[0], 3 - 0.3) && near(r.position[2], 1.5), 'stops at the wall and keeps going along it: ' + r.position);
  assertEqual(r.hit[0], 1);
  r = w.move(r.position, half, [-1, 0, 0]);
  assert(near(r.position[0], 1.7) && r.hit.join() === '0,0,0', 'free to walk away');
  r = w.move([0.5, 1.9, 0.5], half, [0, 0.5, 0]);
  assert(!r.grounded && near(r.position[1], 2.4), 'a jump leaves the ground');
});

t('VOX7: save() and load() bring a world back block for block; parseVox() reads a MagicaVoxel model and paste() builds it standing up', async () => {
  const { G } = await glForTests();
  const w = G.createVoxels({ blocks: { a: '#f00', b: '#0f0' }, chunk: 8 });
  w.generate([-9, 0, -9], [9, 3, 9], (x, y, z) => ((x * 7 + y * 13 + z * 5) % 4 === 0 ? 'a' : (x + z) % 5 === 0 ? 'b' : null));
  const saved = JSON.parse(JSON.stringify(w.save()));
  const again = G.createVoxels({ blocks: { extra: '#00f', b: '#0f0', a: '#f00' }, chunk: 8 }).load(saved);
  let same = 0, differ = 0;
  w.each((x, y, z, id) => { if (again.name(again.get(x, y, z)) === w.name(id)) same++; else differ++; });
  assertEqual(differ, 0, 'every block, by name'); assertEqual(same, w.stats.blocks); assertEqual(again.stats.blocks, w.stats.blocks);

  // a .vox file made here: 2 × 3 × 4 (x, y, z with z up), three voxels, its own palette
  const chunk = (id, body, kids = []) => { const k = kids.reduce((n, c) => n + c.length, 0), out = new Uint8Array(12 + body.length + k), v = new DataView(out.buffer); for (let i = 0; i < 4; i++) out[i] = id.charCodeAt(i); v.setUint32(4, body.length, true); v.setUint32(8, k, true); out.set(body, 12); let p = 12 + body.length; for (const c of kids) { out.set(c, p); p += c.length; } return out; };
  const u32 = (...n) => new Uint8Array(new Uint32Array(n).buffer);
  const pal = new Uint8Array(1024); pal.set([255, 0, 0, 255], 0); pal.set([0, 0, 255, 255], 4);        // colour 1 red, colour 2 blue
  const main = chunk('MAIN', new Uint8Array(0), [chunk('SIZE', u32(2, 3, 4)), chunk('XYZI', new Uint8Array([...u32(3), 0, 0, 0, 1, 1, 2, 3, 2, 0, 1, 0, 1])), chunk('RGBA', pal)]);
  const file = new Uint8Array(8 + main.length); file.set([86, 79, 88, 32, 150, 0, 0, 0]); file.set(main, 8);
  const model = G.parseVox(file);
  assertEqual(model.size.join(), '2,4,3', 'the model stands on y: what was up (z) is up');
  assertEqual(model.palette[1] + ' ' + model.palette[2], '#ff0000 #0000ff');
  const built = G.createVoxels().paste(model, [10, 0, 10]);
  assertEqual(built.stats.blocks, 3);
  assertEqual(built.name(built.get(11, 3, 10)), 'vox2', 'the voxel at (1, 2, 3) in the file is at height 3');
  assertEqual(built.name(built.get(10, 0, 12)), 'vox1', 'and the one at the file\'s origin stands at the far side on the ground');
  let bad = ''; try { G.parseVox(new Uint8Array(40)); } catch (e) { bad = e.message; }
  assert(/not a \.vox file/.test(bad));
});

t('VOX8: <Voxels> in a scene: chunks are meshes of the scene with the scene\'s lights, a click says which block, an edit shows in the next picture', async () => {
  const kit = await glForTests(), G = kit.G;
  const world = G.createVoxels({ blocks: { grass: '#5b8c3a', glass: { color: '#aaddff', opacity: 0.4 } }, chunk: 8 });
  world.fill([-2, 0, -2], [2, 0, 2], 'grass'); world.set(0, 1, 0, 'glass');
  const heard = [];
  globalThis.__world = world; globalThis.__hear = (e) => heard.push(e.type + ' ' + e.block.join() + ' ' + e.name + ' → ' + e.place.join());
  const m = await kit.mountWith(`
    component App() {
      render {
        <div style="width:200px;height:200px">
          <Scene events={ pointerEvents } camera={ { position: [0, 12, 0.001], lookAt: [0, 0, 0], fov: 40 } } onCreated={ globalThis.__created }>
            <Voxels world={ globalThis.__world } castShadow receiveShadow roughness={ 0.8 } on:click={ globalThis.__hear(e) } />
          </Scene>
        </div>
      }
    }`, {}, 'Voxels, pointerEvents');
  try {
    const drawn = kit.meshes(m.scene);
    assertEqual(world.pending, 0, 'meshed before the first picture');
    assertEqual(drawn.length, world.node.children.length);
    assert(drawn.length >= 4 && drawn.some((n) => n.material.blend === 'alpha') && drawn.some((n) => !n.material.blend), 'solid and see-through chunks: ' + drawn.length);
    const solid = drawn.find((n) => !n.material.blend);
    assert(solid.material.uniforms.uSunDir === m.api().lights.uniforms.uSunDir, 'lit by the scene\'s lights');
    assertEqual(solid.layers & 2, 2, 'castShadow reaches the chunks');
    assert(near(solid.material.uniforms.uSurface.value[0], 0.8) && solid.material.uniforms.uSurface.value[3] === 1, 'roughness and receiveShadow too');
    // a click on the floor, found by the scene's own ray against the chunk's triangles
    const canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const q = m.api().camera.project([1.5, 1, 0.5]), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    const hit = m.api().pick(px, py);
    assert(hit && near(hit.point[1], 1) && hit.normal[1] > 0.99, 'the ray lands on top of the floor: ' + JSON.stringify(hit && hit.point));
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    assertEqual(heard.join('|'), 'click 1,0,0 grass → 1,1,0', 'the event says which block and where one would go');
    // an edit: heard once, re-meshed, a new picture asked for
    const before = m.api().renders, meshed = world.stats.meshed;
    world.set(1, 1, 0, 'grass');
    await flush(); m.step();
    assertEqual(world.pending, 0); assert(world.stats.meshed > meshed, 're-meshed');
    assert(m.api().renders > before, 'and drawn again');
  } finally { m.unmount(); delete globalThis.__world; delete globalThis.__hear; }
});

t('VOL1: makeVolume and cloudVolume: density in a box of bytes, the same seed the same cloud, heat as a second value', async () => {
  const { G } = await glForTests();
  const ball = G.makeVolume([8, 4, 6], (x, y, z) => 1 - Math.hypot(x - 0.5, y - 0.5, z - 0.5) * 2);
  assertEqual(ball.size.join(), '8,4,6'); assertEqual(ball.data.length, 8 * 4 * 6); assertEqual(ball.channels, 1);
  assert(ball.data[0] === 0 && ball.data[(2 * 4 + 2) * 8 + 4] > 150, 'empty at the corner, dense in the middle');
  const fire = G.makeVolume(4, () => 0.5, (x, y) => 1 - y);
  assertEqual(fire.channels, 2); assertEqual(fire.data.length, 128); assertEqual(fire.data[0], 128); assert(fire.data[1] > fire.data[3 * 4 * 2 + 1], 'hotter at the bottom');
  const a = G.cloudVolume({ size: 16, seed: 3 }), b = G.cloudVolume({ size: 16, seed: 3 }), c = G.cloudVolume({ size: 16, seed: 4 });
  assert(a.data.every((v, i) => v === b.data[i]), 'the same seed, the same cloud');
  assert(a.data.some((v, i) => v !== c.data[i]) && a.data.some((v) => v > 100) && a.data.some((v) => v === 0), 'another seed, another cloud; dense in places, empty in others');
});

t('VOL2: <Volume> in a scene: drawn after solid things with the scene\'s lights; density, steps and fire follow state; new data is a new texture; wind keeps it moving', async () => {
  const kit = await glForTests(), G = kit.G;
  globalThis.__cloud = G.cloudVolume({ size: 8, seed: 1 }); globalThis.__q = G.createQuality({ auto: false });
  const m = await kit.mountWith(`
    component App() {
      state thick = 4
      state burn = 0
      state shape = globalThis.__cloud
      render {
        <div>
          <button id="t" on:click={ thick = 9 }>{ "t" }</button>
          <button id="f" on:click={ burn = 2 }>{ "f" }</button>
          <button id="s" on:click={ shape = globalThis.__other }>{ "s" }</button>
          <Scene onCreated={ globalThis.__created }>
            <Mesh name="ground" geometry="ground" args={ [10, 10] } />
            <Volume name="cloud" data={ shape } scale={ [4, 2, 4] } position={ [-2, 1, -2] } density={ thick } fire={ burn } steps={ globalThis.__q.use("steps") } detail={ 0.4 } wind={ [0, 0.5, 0] } />
          </Scene>
        </div>
      }
    }`, {}, 'Volume');
  try {
    const cloud = kit.find(m.scene, 'cloud'), u = cloud.material.uniforms;
    assert(cloud.material.blend === 'alpha' && cloud.material.depthWrite === false && cloud.material.cull === 'front', 'blended, drawn from its far side');
    assert(cloud.order > kit.find(m.scene, 'ground').order && cloud.pickable === false, 'after solid things, and the pointer goes through it');
    assert(u.uSunLight === m.api().lights.uniforms.uSunLight, 'the scene\'s lights');
    assertEqual(u.uLook.value.slice(0, 3).join(), '4,48,5', 'density, steps at the top level of the dial, sun steps');
    assertEqual(u.tDensity.value.width + ' ' + u.tDensity.value.depth + ' ' + u.tDensity.value.format, '8 8 r8');
    m.app.querySelector('#t').click(); m.app.querySelector('#f').click(); await flush();
    assertEqual(u.uLook.value[0] + ' ' + u.uGlow.value[0], '9 2', 'density and fire follow state');
    globalThis.__q.set('low'); await flush();
    assertEqual(u.uLook.value[1], 24, 'steps follow the dial: half of 48');
    const first = u.tDensity.value;
    globalThis.__other = G.makeVolume(4, () => 1, () => 1);
    m.app.querySelector('#s').click(); await flush();
    assert(u.tDensity.value !== first && u.tDensity.value.format === 'rg8' && u.uLook.value[3] === 1, 'new data: a new texture, with heat');
    const before = m.api().renders, drift = u.uDrift.value[1];
    m.step(0.1); m.step(0.1);
    assert(u.uDrift.value[1] > drift + 0.09 && m.api().renders >= before + 2, 'wind moves the noise and every frame is drawn: ' + u.uDrift.value[1]);
  } finally { m.unmount(); delete globalThis.__cloud; delete globalThis.__q; delete globalThis.__other; }
});

// ── OpenVDB ─────────────────────────────────────────────────────────────────────────────
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

t('VDB1: inflate reads what zlib writes: stored, fixed and dynamic blocks; unblosc reads frames made by the Blosc library itself', async () => {
  const { G } = await glForTests();
  const text = new Uint8Array(6000); for (let i = 0; i < text.length; i++) text[i] = (i * 7 + (i >> 5) * 13 + (i % 97 === 0 ? i : 0)) & 255;
  const floats = new Uint8Array(new Float32Array(512).map((_, i) => Math.sin(i / 9)).buffer);
  for (const [what, data, opts] of [['stored', text, { level: 0 }], ['a short run (fixed codes)', new Uint8Array(40).fill(7), { level: 9 }], ['dynamic codes', text, { level: 9 }], ['floats', floats, { level: 6 }], ['fixed strategy', text, { strategy: zlib.constants.Z_FIXED }], ['nothing', new Uint8Array(0), {}]]) {
    const out = G.inflate(new Uint8Array(zlib.deflateSync(data, opts)), data.length);
    assert(same(out, data), what + ' comes back byte for byte');
  }
  const frames = JSON.parse(fs.readFileSync(new URL('./blosc-frames.json', import.meta.url), 'utf8'));
  const b64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));
  for (const name of ['leaf_f4_lz4', 'leaf_f2_lz4', 'leaf_f4_zlib', 'stored', 'five_floats']) {
    const [frame, raw] = frames[name];
    assert(same(G.unblosc(b64(frame)), b64(raw)), 'the frame "' + name + '" (packed by c-blosc 1.21) comes back byte for byte');
  }
  const runs = new Float32Array(G.unblosc(b64(frames.node_runs[0])).buffer);
  assert(runs.length === 32768 && runs.every((v, i) => v === (i >> 12) * 0.125), 'a branch\'s 32768 values, packed in runs');
});

const SMOKE = () => {
  const voxels = [];
  for (let x = 2; x < 14; x++) for (let y = 0; y < 5; y++) for (let z = 120; z < 133; z++) voxels.push([x, y, z, ((x + y + z) % 4 + 1) / 4]);       // crosses from one 128-wide branch into the next
  voxels.push([-3, 1, 5, 0.5]);                                                                                                                    // and one in another 4096-wide branch
  return voxels;
};
t('VDB2: parseVDB lists the grids of a file and reads a grid of floats back value for value: plain, zipped, in Blosc frames, as half floats, with and without the active mask', async () => {
  const { G } = await glForTests();
  const voxels = SMOKE(), tiles = [[64, 8, 8, 0.75]], key = (x, y, z) => x + ',' + y + ',' + z;
  const want = new Map(voxels.map(([x, y, z, v]) => [key(x, y, z), v]));
  for (const [what, compression, isHalf] of [['plain', 0, false], ['zipped', makeVDB.ZIP, false], ['zipped, active values only', makeVDB.ZIP | makeVDB.MASK, false], ['Blosc, active values only', makeVDB.BLOSC | makeVDB.MASK, false], ['Blosc, half floats', makeVDB.BLOSC | makeVDB.MASK, true], ['half floats, plain', 0, true]]) {
    const bytes = makeVDB({ compression, grids: [{ name: 'density', voxels, tiles, half: isHalf, voxelSize: 0.5 }, { name: 'vel', type: 'Tree_vec3s_5_4_3' }] });
    const file = G.parseVDB(bytes);
    assertEqual(file.version, 224); assertEqual(file.meta.creator, 'clarity tests');
    assertEqual(file.grids.map((g) => g.name + ':' + g.type + ':' + g.readable).join(' '), 'density:Tree_float_5_4_3:true vel:Tree_vec3s_5_4_3:false', what);
    const g = file.read('density');
    assertEqual(g.min.join() + ' ' + g.max.join(), '-3,0,5 71,15,132', what + ': the cells that hold values (the 8-wide block at 64, 8, 8 included)');
    assertEqual(g.voxelSize.join() + ' ' + g.background + ' ' + g.meta.class, '0.5,0.5,0.5 0 fog volume');
    let seen = 0, wrong = 0, block = null;
    g.each((x, y, z, v, size) => { if (size > 1) { block = [x, y, z, v, size].join(); return; } seen++; if (want.get(key(x, y, z)) !== v) wrong++; });
    assertEqual(seen + ' ' + wrong, voxels.length + ' 0', what + ': every voxel, each with its value');
    assertEqual(block, '64,8,8,0.75,8', what + ': a constant block is given once, with its size');
  }
  const file = G.parseVDB(makeVDB({ grids: [{ name: 'vel', type: 'Tree_vec3s_5_4_3' }] }));
  let said = ''; try { file.read(); } catch (e) { said = e.message; }
  assert(/holds no grid of numbers: vel \(Tree_vec3s_5_4_3\)/.test(said), said);
  said = ''; try { G.parseVDB(makeVDB({ grids: [{ name: 'a', voxels: [[0, 0, 0, 1]] }] })).read('b'); } catch (e) { said = e.message; }
  assert(/no grid "b".*it holds a/.test(said), said);
  said = ''; try { G.parseVDB(new Uint8Array(64)); } catch (e) { said = e.message; }
  assert(/not a \.vdb file/.test(said));
});

t('VDB3: vdbVolume lays a grid out as the box of bytes <Volume> draws: its bounding box, its largest value as 255, made smaller when asked, heat as a second value, standing on y or on z', async () => {
  const { G } = await glForTests();
  const voxels = [[0, 0, 0, 2], [3, 0, 0, 1], [0, 5, 0, 0.5], [0, 0, 7, 1], [3, 5, 7, 2]];
  const bytes = makeVDB({ compression: makeVDB.ZIP | makeVDB.MASK, grids: [{ name: 'density', voxels, voxelSize: 0.25, translation: [10, 0, -2] }, { name: 'temperature', voxels: [[0, 0, 0, 900], [3, 5, 7, 300]] }] });
  const v = G.vdbVolume(bytes);
  assertEqual(v.size.join() + ' ' + v.channels + ' ' + v.data.length, '4,6,8 1 192');
  const at = (vol, x, y, z, c = 0) => vol.data[(x + vol.size[0] * (y + vol.size[1] * z)) * vol.channels + c];
  assertEqual([at(v, 0, 0, 0), at(v, 3, 0, 0), at(v, 0, 5, 0), at(v, 0, 0, 7), at(v, 3, 5, 7), at(v, 1, 1, 1)].join(), '255,128,64,128,255,0', 'the largest value is 255');
  assertEqual(v.worldSize.join() + ' ' + v.worldMin.join(), '1,1.5,2 10,0,-2', 'where it is and how big, in the file\'s own units');
  assertEqual(G.vdbVolume(bytes, { range: [0, 4] }).data[0], 128, 'range says what value is 255');
  const fire = G.vdbVolume(bytes, { grid: 'density', heat: 'temperature' });
  assertEqual(fire.channels + ' ' + at(fire, 0, 0, 0, 1) + ' ' + at(fire, 3, 5, 7, 1) + ' ' + at(fire, 3, 5, 7, 0), '2 255 85 255', 'heat beside density');
  const small = G.vdbVolume(bytes, { max: 4 });
  assertEqual(small.size.join(), '2,3,4', 'made smaller: half the cells a side');
  assertEqual(small.data[0] + ' ' + small.data[1], '255 128', 'cells that share a place keep the largest value');
  const up = G.vdbVolume(bytes, { up: 'z' });
  assertEqual(up.size.join() + ' ' + at(up, 0, 7, 5) + ' ' + at(up, 3, 7, 0), '4,8,6 128 255', 'a file that stands on z: z becomes y');
  assertEqual(up.worldSize.join(), '1,2,1.5');
});

// ── Gaussian splats ─────────────────────────────────────────────────────────────────────
const SPLATS = [
  { p: [0, 0, 0], s: [1, 0.5, 0.25], q: [1, 0, 0, 0], c: [1, 0, 0, 1] },
  { p: [2, 1, -3], s: [0.2, 0.2, 2], q: [Math.SQRT1_2, 0, Math.SQRT1_2, 0], c: [0, 0.5, 1, 0.5] },          // turned a quarter about y: its long side now lies along x
  { p: [-1, 4, 5], s: [0.1, 0.1, 0.1], q: [1, 0, 0, 0], c: [0.25, 0.75, 0.5, 0.75] },
];
const covOf = (d, i) => [d._b[i * 4], d._b[i * 4 + 1], d._b[i * 4 + 2], d._b[i * 4 + 3], d._c[i * 4], d._a[i * 4 + 3]];      // xx xy xz yy yz zz
const colourOf = (d, i) => { const g = Math.floor(d._c[i * 4 + 1] / 256), a = Math.floor(d._c[i * 4 + 2] / 256); return [d._c[i * 4 + 1] - g * 256, g, d._c[i * 4 + 2] - a * 256, a]; };
function splatFile() {
  const b = new Uint8Array(32 * SPLATS.length), v = new DataView(b.buffer);
  SPLATS.forEach((sp, i) => { sp.p.forEach((x, k) => v.setFloat32(i * 32 + k * 4, x, true)); sp.s.forEach((x, k) => v.setFloat32(i * 32 + 12 + k * 4, x, true)); sp.c.forEach((x, k) => { b[i * 32 + 24 + k] = Math.round(x * 255); }); sp.q.forEach((x, k) => { b[i * 32 + 28 + k] = Math.round(x * 128 + 128); }); });
  return b;
}
function plyFile() {
  const props = ['x', 'y', 'z', 'nx', 'ny', 'nz', 'f_dc_0', 'f_dc_1', 'f_dc_2', 'f_rest_0', 'opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3'];
  const head = 'ply\nformat binary_little_endian 1.0\nelement vertex ' + SPLATS.length + '\n' + props.map((p) => 'property float ' + p + '\n').join('') + 'end_header\n';
  const b = new Uint8Array(head.length + SPLATS.length * props.length * 4), v = new DataView(b.buffer);
  for (let i = 0; i < head.length; i++) b[i] = head.charCodeAt(i);
  SPLATS.forEach((sp, i) => {
    const row = { x: sp.p[0], y: sp.p[1], z: sp.p[2], f_dc_0: (sp.c[0] - 0.5) / 0.28209479177387814, f_dc_1: (sp.c[1] - 0.5) / 0.28209479177387814, f_dc_2: (sp.c[2] - 0.5) / 0.28209479177387814,
      opacity: sp.c[3] >= 1 ? 20 : Math.log(sp.c[3] / (1 - sp.c[3])), scale_0: Math.log(sp.s[0]), scale_1: Math.log(sp.s[1]), scale_2: Math.log(sp.s[2]), rot_0: sp.q[0] * 3, rot_1: sp.q[1] * 3, rot_2: sp.q[2] * 3, rot_3: sp.q[3] * 3 };
    props.forEach((p, k) => v.setFloat32(head.length + (i * props.length + k) * 4, row[p] ?? 0, true));
  });
  return b;
}

t('SPL1: a .splat file and a 3D Gaussian Splatting .ply give the same splats: centre, the shape its sizes and turn make, colour and opacity', async () => {
  const { G } = await glForTests();
  const a = G.parseSplats(splatFile()), b = G.parseSplats(plyFile());
  for (const [what, d] of [['.splat', a], ['.ply', b]]) {
    assertEqual(d.count, 3, what);
    assert(near(d.centers[3], 2) && near(d.centers[4], 1) && near(d.centers[5], -3), what + ': centres');
    assertEqual(d.bounds.min.join() + ' ' + d.bounds.max.join(), '-1,0,-3 2,4,5', what + ': bounds');
    const c0 = covOf(d, 0), c1 = covOf(d, 1);
    assert(near(c0[0], 1, 1e-3) && near(c0[3], 0.25, 1e-3) && near(c0[5], 0.0625, 1e-3) && near(c0[1], 0, 1e-3) && near(c0[2], 0, 1e-3) && near(c0[4], 0, 1e-3), what + ': not turned, its shape is its sizes squared: ' + c0);
    assert(near(c1[0], 4, 0.15) && near(c1[5], 0.04, 0.02) && near(c1[3], 0.04, 0.01), what + ': turned a quarter about y, the long side lies along x: ' + c1);
    const col = colourOf(d, 1), col2 = colourOf(d, 2);
    assert(Math.abs(col[0]) <= 1 && Math.abs(col[1] - 128) <= 1 && Math.abs(col[2] - 255) <= 1 && Math.abs(col[3] - 128) <= 1, what + ': colour and opacity: ' + col);
    assert(Math.abs(col2[0] - 64) <= 1 && Math.abs(col2[1] - 191) <= 1 && Math.abs(col2[3] - 191) <= 1, what + ': ' + col2);
  }
  assertEqual(G.parseSplats(splatFile(), { max: 2 }).count, 2, 'max reads fewer');
  let said = ''; try { G.parseSplats(new Uint8Array(33)); } catch (e) { said = e.message; }
  assert(/not a file of splats/.test(said));
  said = ''; try { const h = 'ply\nformat binary_little_endian 1.0\nelement vertex 1\nproperty float x\nproperty float y\nproperty float z\nend_header\n'; G.parseSplats(new Uint8Array([...h].map((ch) => ch.charCodeAt(0)).concat(new Array(12).fill(0)))); } catch (e) { said = e.message; }
  assert(/not a set of Gaussian splats.*scale_0/.test(said), 'a plain point cloud says what is missing: ' + said);
});

t('SPL2: sortSplats puts the farthest first for any view, and <Splats> orders its splats again when the camera has turned', async () => {
  const kit = await glForTests(), G = kit.G;
  const n = 500, centers = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { centers[i * 3] = Math.sin(i * 12.9898) * 10; centers[i * 3 + 1] = Math.sin(i * 78.233) * 10; centers[i * 3 + 2] = Math.sin(i * 37.719) * 10; }
  for (const row of [[0, 0, 1], [0.6, 0, 0.8], [-0.3, 0.9, -0.3]]) {
    const order = G.sortSplats(centers, n, row), d = (i) => row[0] * centers[i * 3] + row[1] * centers[i * 3 + 1] + row[2] * centers[i * 3 + 2];
    assertEqual(new Set(order).size, n, 'every splat once');
    let worst = 0; for (let k = 1; k < n; k++) worst = Math.max(worst, d(order[k - 1]) - d(order[k]));
    assert(worst < 0.001, 'depth never steps back by more than one bucket: ' + worst);
  }
  assertEqual(G.sortSplats(new Float32Array(0), 0, [0, 0, 1]).length, 0);

  globalThis.__splats = G.makeSplats({ count: 3, position: (i) => [0, 0, i * 2 - 2], scale: () => [0.5, 0.5, 0.5], color: (i) => [i === 0 ? 1 : 0, 0, i === 2 ? 1 : 0, 1] });
  const times = []; globalThis.__sorted = (ms) => times.push(ms);
  const m = await kit.mountWith(`
    component App() {
      state eye = [0, 0, 10]
      state fade = 1
      render {
        <div>
          <button id="turn" on:click={ eye = [0, 0, -10] }>{ "turn" }</button>
          <button id="fade" on:click={ fade = 0.5 }>{ "fade" }</button>
          <Scene camera={ { position: eye, lookAt: [0, 0, 0] } } onCreated={ globalThis.__created }>
            <Mesh name="ball" geometry="sphere" />
            <Splats name="cloud" data={ globalThis.__splats } opacity={ fade } onSort={ globalThis.__sorted } />
          </Scene>
        </div>
      }
    }`, {}, 'Splats');
  try {
    const cloud = kit.find(m.scene, 'cloud'), geo = cloud.geometry, mat = cloud.material;
    assert(mat.blend === 'alpha' && mat.depthWrite === false && mat.depthTest === true, 'laid over one another, behind and in front of solid things');
    assert(cloud.order > kit.find(m.scene, 'ball').order && cloud.pickable === false);
    assertEqual(geo.instances, 3, 'one rectangle a splat');
    assert(mat.uniforms.tA.value.format === 'rgba32f' && mat.uniforms.tA.value.width === 1024, 'the splats themselves are in float textures');
    // drawing asks the viewport, and that is when the order is checked: from z = 10 the farthest is the one at z = −2
    const order = () => { mat.uniforms.uViewport(); return Array.from(geo.attributes.splatIndex.data).join(); };
    assertEqual(order(), '0,1,2', 'seen from +z: the splat at z = −2 first');
    const sorts = times.length, version = geo.attributes.splatIndex.version;
    assertEqual(order(), '0,1,2'); assertEqual(times.length, sorts, 'the same view is not ordered twice');
    m.app.querySelector('#turn').click(); await flush(); m.step();
    assertEqual(order(), '2,1,0', 'seen from −z the order is the other way round');
    assert(geo.attributes.splatIndex.version > version && times.length > sorts, 'the new order went to the GPU and onSort heard');
    m.app.querySelector('#fade').click(); await flush();
    assertEqual(mat.uniforms.uOpacity.value, 0.5);
  } finally { m.unmount(); delete globalThis.__splats; delete globalThis.__sorted; }
});

// ── upscaling ───────────────────────────────────────────────────────────────────────────
t('UPS1: <Scene upscale>: the canvas stays whole and the scene is drawn small, by the dial\'s scale; a level can choose how, or switch it off; temporal draws each frame a little aside and stops when the view has settled', async () => {
  const kit = await glForTests(), G = kit.G;
  const q = G.createQuality({ auto: false, levels: { low: { upscale: 'spatial' }, medium: { upscale: 'temporal' }, high: { upscale: 'off' } }, start: 'low' });
  globalThis.__q = q; globalThis.__up = G.upscaler({ frames: 4 });
  const m = await kit.mountWith(`
    component App() {
      render {
        <div>
          <Scene quality={ globalThis.__q } upscale={ globalThis.__up } background="#204060" onCreated={ globalThis.__created }>
            <Mesh geometry="box" />
          </Scene>
        </div>
      }
    }`);
  try {
    const api = m.api(), up = api.effects, canvas = api.canvas, W = canvas.width, H = canvas.height;
    m.step();
    assertEqual(up.mode, 'spatial');
    assert(W >= 300 && up.size[0] === Math.round(W * 0.6) && up.size[1] === Math.round(H * 0.6), 'low: the canvas is whole (' + W + ') and the scene is drawn at 0.6 of it: ' + up.size);
    // temporal on the next level: every frame the projection is moved a fraction of a small pixel aside, and put back
    q.set('medium'); await flush(); m.step();
    assertEqual(up.mode, 'temporal'); assertEqual(canvas.width, W, 'the canvas does not change size with the dial');
    assertEqual(up.size[0], Math.round(W * 0.8));
    const p8 = api.camera.projection[8], p9 = api.camera.projection[9];
    assert(p8 === 0 && p9 === 0, 'the camera is left as it was after a frame');
    let frames = up.frames; const before = api.renders;
    for (let i = 0; i < 8; i++) m.step();
    assertEqual(up.frames, 4, 'a still view is refined for `frames` frames');
    assert(api.renders - before <= 4, 'and then nothing more is drawn: ' + (api.renders - before));
    api.invalidate(); m.step();
    assertEqual(up.frames, 1, 'something changed: the count starts again');
    // off at the top: drawn straight to the screen
    q.set('high'); await flush(); m.step();
    assertEqual(up.mode, 'off');
    assertEqual(api.lights.uniforms.uScreen.value, 1, 'materials write colours for the screen');
  } finally { m.unmount(); delete globalThis.__q; delete globalThis.__up; }
});

// ── light from the surroundings ─────────────────────────────────────────────────────────
t('ENV1: createEnvironment keeps the surroundings sharp and in blurrier copies, and knows how much light arrives from each side; a sky is made with no file; a .hdr file is read', async () => {
  const { G } = await glForTests();
  // a white sky of 1 everywhere: a matte surface gathers π from it, whichever way it faces, and every copy is still 1
  const white = G.createEnvironment(() => [1, 1, 1], { size: 32, levels: 4, samples: 16 });
  for (const n of [[0, 1, 0], [0, -1, 0], [0.6, 0, 0.8]]) assert(near(white.arriving(...n)[1], Math.PI, 0.02), 'π arrives from a sky of 1: ' + white.arriving(...n));
  assert(near(white.at(0, 1, 0, 3)[0], 1, 1e-3), 'a blurred copy of an even sky is the same sky');
  assertEqual(white.texture.width + 'x' + white.texture.height + ' ' + white.texture.format + ' ' + white.levels + ' ' + white.rows, '32x64 rgba16f 4 16');
  // blue overhead, brown below, a small bright sun
  const env = G.createEnvironment(G.sky({ top: '#2050ff', horizon: '#ffffff', ground: '#402000', sun: [1, 1, 0], sunStrength: 30 }), { size: 64, levels: 5, samples: 24 });
  const up = env.at(0, 1, 0), down = env.at(0, -1, 0), sun = env.at(0.7071, 0.7071, 0);
  assert(up[2] > up[0] * 3 && down[0] > down[2] * 2, 'blue overhead, brown underfoot: ' + up.map((v) => v.toFixed(2)) + ' / ' + down.map((v) => v.toFixed(2)));
  assert(sun[0] > 3 && sun[0] > up[0] * 50, 'the sun is far brighter than the sky: ' + sun[0].toFixed(1));
  // it is kept whole wherever it falls among the cells: what a face turned to it gathers is the sun's own light (strength × its size in the sky × the slant), within a tenth
  const lit = G.createEnvironment(G.sky({ top: '#000000', horizon: '#000000', ground: '#000000', sun: [1, 1, 0], sunStrength: 30, sunColor: '#ffffff' }), { size: 64, levels: 2, samples: 4 });
  let whole = 0; { const N = 400, cosR = Math.cos(3 * Math.PI / 180); for (let i = 0; i < N; i++) { const c = 1 - (i + 0.5) / N * (1 - cosR); whole += 30 * Math.min(1, (c - cosR) / (1 - cosR) * 4) * c * (1 - cosR) / N * 2 * Math.PI; } }
  const facing = lit.arriving(0.7071, 0.7071, 0)[0];
  assert(facing > whole * 0.75 && facing < whole * 1.25, 'a small sun between four cells still lights what faces it: ' + facing.toFixed(4) + ' against ' + whole.toFixed(4));
  const blurred = env.at(0.7071, 0.7071, 0, 2), flat = env.at(0.7071, 0.7071, 0, 4);
  assert(blurred[0] < sun[0] * 0.5 && flat[0] < blurred[0], 'and spreads out as the copies blur: ' + [sun[0], blurred[0], flat[0]].map((v) => v.toFixed(2)));
  const fromUp = env.arriving(0, 1, 0), fromDown = env.arriving(0, -1, 0);
  assert(fromUp[2] > fromDown[2] * 2 && fromUp[0] + fromUp[1] + fromUp[2] > fromDown[0] + fromDown[1] + fromDown[2], 'more light, and bluer, on a face turned up than on one turned down');
  // a Radiance file: 8 × 2, a row packed in runs and a row stored plain
  const head = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 8\n', px = (r, g, b, e) => [r, g, b, e];
  const run = [2, 2, 0, 8, 128 + 8, 128, 128 + 8, 64, 8, 0, 0, 0, 0, 32, 32, 32, 32, 128 + 8, 129];          // red 128 ×8 · green 64 ×8 · blue 0 0 0 0 32 32 32 32 · exponent 129 ×8
  const plain = []; for (let i = 0; i < 8; i++) plain.push(...px(64, 64, 64, 130));
  const file = new Uint8Array([...head].map((c) => c.charCodeAt(0)).concat(run, plain));
  const hdr = G.parseHDR(file);
  assertEqual(hdr.width + 'x' + hdr.height, '8x2');
  assert(near(hdr.data[0], 1) && near(hdr.data[1], 0.5) && near(hdr.data[2], 0) && near(hdr.data[7 * 3 + 2], 0.25), 'the packed row: ' + Array.from(hdr.data.slice(0, 3)));
  assert(near(hdr.data[8 * 3], 1) && near(hdr.data[15 * 3 + 2], 1), 'the plain row: 64 × 2^(130 − 136)');
  const pano = G.panorama(hdr);
  assert(near(pano(0, 1, 0)[0], 1) && near(pano(0, -1, 0)[1], 1) && near(pano(0, 1, 0)[1], 0.5), 'a panorama answers by direction: the top row is overhead');
  let said = ''; try { G.parseHDR(new Uint8Array(20)); } catch (e) { said = e.message; }
  assert(/not a Radiance/.test(said));
});

t('ENV2: <Environment> lights every lit material of the scene, made before or after it: standard, textured; intensity and rotation follow state; without one, shaders do not carry it', async () => {
  const kit = await glForTests(), G = kit.G;
  let m = await kit.mountWith(`
    component App() { render { <div><Scene onCreated={ globalThis.__created }><Mesh name="a" geometry="box" /></Scene></div> } }`);
  assert(!/envLight\(|tEnv/.test(kit.find(m.scene, 'a').material.fragment), 'a scene with no environment: its shaders say nothing of one');
  m.unmount();
  globalThis.__env = G.createEnvironment(G.sky({}), { size: 16, levels: 3, samples: 8 });
  m = await kit.mountWith(`
    component App() {
      state strong = 1
      state turned = 0
      state more = false
      render {
        <div>
          <button id="s" on:click={ strong = 2.5 }>{ "s" }</button>
          <button id="t" on:click={ turned = 1.5 }>{ "t" }</button>
          <button id="m" on:click={ more = true }>{ "m" }</button>
          <Scene onCreated={ globalThis.__created }>
            <Mesh name="before" geometry="sphere" metalness={ 1 } roughness={ 0.1 } />
            <Environment map={ globalThis.__env } intensity={ strong } rotation={ turned } background blur={ 0.3 } />
            <Mesh name="after" geometry="box" />
            <when test={ more }><Mesh name="later" geometry="box" /></when>
          </Scene>
        </div>
      }
    }`, {}, 'Environment');
  try {
    const lights = m.api().lights, before = kit.find(m.scene, 'before'), after = kit.find(m.scene, 'after');
    for (const [what, mesh] of [['made before', before], ['made after', after]]) {
      assert(/vec3 envLight\(/.test(mesh.material.fragment) && /c \+= envLight\(matte, f0, N, V, roughness\);/.test(mesh.material.fragment), what + ': the shader gathers light from the surroundings');
      assert(mesh.material.uniforms.tEnv === lights.uniforms.tEnv && mesh.material.uniforms.tEnv.value === globalThis.__env.texture, what + ': and is handed them');
    }
    assertEqual(Array.from(lights.uniforms.uEnv.value).join(), '1,3,0,8', 'strength, levels, turn, rows');
    assert(lights.uniforms.uEnvSH.value === globalThis.__env.sh);
    const skyNode = kit.find(m.scene, 'sky');
    assert(skyNode && skyNode.order > before.order && !skyNode.material.blend && skyNode.pickable === false && skyNode.material.depthWrite === false && near(skyNode.material.uniforms.uBlur.value, 0.3), 'background: at the far end, drawn after the solid things, only where they left room');
    m.app.querySelector('#s').click(); m.app.querySelector('#t').click(); await flush();
    assertEqual(lights.uniforms.uEnv.value[0] + ' ' + lights.uniforms.uEnv.value[2], '2.5 1.5', 'intensity and rotation follow state');
    m.app.querySelector('#m').click(); await flush();
    assert(/envLight\(/.test(kit.find(m.scene, 'later').material.fragment), 'a mesh that joins later is lit by it too');
    const tex = G.textured(lights, { roughness: 0.4 });
    assert(/envLight\(/.test(tex.fragment), 'and so is a textured material made by hand');
    assert(!/envLight\(/.test(G.basic(lights, {}).fragment), 'a material that takes no light takes none from the surroundings either');
  } finally { m.unmount(); delete globalThis.__env; }
});

t('ENV3: <Environment sky> makes a sky with no file; <Environment src> fetches a panorama and tells a .hdr by what the file says; onLoad hears of it; taking the element away turns the light off', async () => {
  const kit = await glForTests(), G = kit.G;
  const head = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 4 +X 8\n', body = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) body.push(y < 2 ? 0 : 128, 0, y < 2 ? 128 : 0, 129);      // blue above, red below, each 1.0
  const file = new Uint8Array([...head].map((c) => c.charCodeAt(0)).concat(body));
  const asked = [], was = globalThis.fetch;
  globalThis.fetch = async (url) => { asked.push(url); return { ok: true, status: 200, arrayBuffer: async () => file.buffer.slice(0) }; };
  globalThis.__got = [];
  const m = await kit.mountWith(`
    component App() {
      state on = true
      render {
        <div>
          <button id="off" on:click={ on = false }>{ "off" }</button>
          <Scene onCreated={ globalThis.__created }>
            <Mesh name="a" geometry="box" />
            <when test={ on }><Environment src="/sky/studio" size={ 16 } levels={ 3 } onLoad={ (e) => globalThis.__got.push(e) } /></when>
          </Scene>
        </div>
      }
    }`, {}, 'Environment');
  try {
    for (let i = 0; i < 20 && !globalThis.__got.length; i++) await new Promise((r) => setTimeout(r, 5));
    const lights = m.api().lights, env = globalThis.__got[0];
    assertEqual(asked.join(), '/sky/studio');
    assert(env && lights.uniforms.tEnv.value === env.texture && env.width === 16 && env.levels === 3, 'the panorama arrived and lights the scene');
    assert(env.at(0, 1, 0)[2] > 0.9 && env.at(0, 1, 0)[0] < 0.1 && env.at(0, -1, 0)[0] > 0.9, 'blue overhead, red underfoot, as the file has it');
    assertEqual(lights.uniforms.uEnv.value[0], 1);
    assert(/envLight\(/.test(kit.find(m.scene, 'a').material.fragment));
    m.app.querySelector('#off').click(); await flush();
    assertEqual(lights.uniforms.uEnv.value[0], 0, 'taken away: no light from it any more');
  } finally { m.unmount(); globalThis.fetch = was; delete globalThis.__got; }
  globalThis.__got = [];
  const s = await kit.mountWith(`
    component App() { render { <div><Scene onCreated={ globalThis.__created }><Environment sky={ { top: "#ff0000", horizon: "#ff0000", ground: "#000000" } } size={ 16 } levels={ 2 } onLoad={ (e) => globalThis.__got.push(e) } /><Mesh name="a" geometry="box" /></Scene></div> } }`, {}, 'Environment');
  try {
    const env = globalThis.__got[0];
    assert(env && s.api().lights.uniforms.tEnv.value === env.texture && env.at(0, 1, 0)[0] > 0.9 && env.at(0, -1, 0)[0] < 0.01, 'a red sky over a black ground, made on the spot');
  } finally { s.unmount(); delete globalThis.__got; }
});

// ── particles on the GPU ────────────────────────────────────────────────────────────────
t('PAR1: feedback() keeps what a vertex shader works out: the outputs are named before the program is linked, written into the other geometry\'s buffers with nothing drawn; an attribute can read another geometry\'s buffer', async () => {
  const kit = await glForTests(), G = kit.G;
  const calls = [], canvas = { width: 64, height: 64, addEventListener() {}, getContext() { const base = kit.fakeGL(canvas); return new Proxy(base, { get(t, k) { const v = t[k]; return typeof v === 'function' ? (...a) => { calls.push([k, ...a]); return v(...a); } : v; } }); } };
  const r = G.createRenderer(canvas), gl = r.gl;
  const from = new G.Geometry({ attributes: { aPos: { data: new Float32Array(8), size: 4 } }, mode: 'points' }), to = new G.Geometry({ attributes: { aPos: { data: new Float32Array(8), size: 4 } }, mode: 'points' });
  const step = G.material({ vertex: 'in vec4 aPos; out vec4 oPos; void main() { oPos = aPos + 1.0; }', fragment: 'out vec4 o; void main() { o = vec4(0.0); }', feedback: { oPos: 'aPos' } });
  G.feedback(r, from, to, step);
  const names = calls.map((c) => c[0]), at = (n, from = 0) => names.indexOf(n, from);
  const named = calls.find((c) => c[0] === 'transformFeedbackVaryings');
  assert(named && named[2].join() === 'oPos' && named[3] === gl.SEPARATE_ATTRIBS && at('transformFeedbackVaryings') < at('linkProgram'), 'the outputs to keep are named before linking');
  const begin = at('beginTransformFeedback'), drawn = at('drawArrays', begin), end = at('endTransformFeedback');
  assert(begin > 0 && begin < drawn && drawn < end, 'begin, one draw of points, end');
  assertEqual(calls[drawn].slice(1).join(), [gl.POINTS, 0, 2].join(), 'every vertex of the source, as points');
  const discard = calls.findIndex((c) => c[0] === 'enable' && c[1] === gl.RASTERIZER_DISCARD), again = calls.findIndex((c) => c[0] === 'disable' && c[1] === gl.RASTERIZER_DISCARD);
  assert(discard > 0 && discard < begin && again > end, 'nothing is drawn while it runs');
  const bases = calls.filter((c) => c[0] === 'bindBufferBase');
  assert(bases.length === 2 && bases[0][3] && bases[1][3] === null, 'the other geometry\'s buffer takes the output, and is let go after');
  assertEqual(r.stats.calls, 1);
  // a geometry that draws what another worked out
  const shown = new G.Geometry({ attributes: { corner: { data: new Float32Array(12), size: 2 }, aPos: { size: 4, instanced: true, shared: [to, 'aPos'] } }, instances: 2 });
  assertEqual(shown.count, 6, 'its own corners say how many vertices');
  const m = G.material({ vertex: 'in vec2 corner; in vec4 aPos; void main() { gl_Position = aPos; }', fragment: 'out vec4 o; void main() { o = vec4(1.0); }' });
  const buffers = calls.filter((c) => c[0] === 'createBuffer').length;
  r.draw(shown, m);
  assert(calls.filter((c) => c[0] === 'createBuffer').length <= buffers + 1, 'no second buffer is made for the shared numbers');
  // a material with nothing to keep links as before
  const before = calls.filter((c) => c[0] === 'transformFeedbackVaryings').length;
  r.draw(from, G.material({ vertex: 'in vec4 aPos; void main() { gl_Position = aPos; }', fragment: 'out vec4 o; void main() { o = vec4(1.0); }' }));
  assertEqual(calls.filter((c) => c[0] === 'transformFeedbackVaryings').length, before);
});

t('PAR2: createParticles counts births by the clock (rate, bursts, a ring through the buffer), swaps its two buffers each frame, follows its options, and rests when nobody is alive', async () => {
  const kit = await glForTests(), G = kit.G;
  const canvas = { width: 64, height: 64, addEventListener() {}, getContext() { return kit.fakeGL(canvas); } }, renderer = G.createRenderer(canvas);
  // what each frame of work was told: read from the material that moves them, after every update that did any
  const fed = [], lights0 = null; let ps = null, calls = 0;
  const frame = (dt) => { ps.update(renderer, dt); if (renderer.stats.calls > calls) { calls = renderer.stats.calls; const u = ps.step.uniforms; fed.push({ spawn: [...u.uSpawn.value], step: [...u.uStep.value], emitter: Array.from(u.uEmitter.value), shown: ps.node.geometry }); } return ps; };
  const lights = G.createLights();
  ps = G.createParticles(lights, { count: 100, rate: 30, lifetime: [0.5, 1], velocity: [1, 2, 3], velocitySpread: 0.25, gravity: [0, -9, 0], drag: 0.5, size: [0.4, 0.1], stretch: 2, color: ['#ff0000', '#0000ff'], opacity: [1, 0.5], floor: -1, bounce: 0.6, radius: 2, seed: 5 });
  const u = ps.node.material.uniforms;
  assertEqual(ps.count + ' ' + ps.rate + ' ' + ps.node.material.blend + ' ' + ps.node.material.depthWrite + ' ' + ps.node.pickable, '100 30 add false false');
  assertEqual(u.uSize.value.join(), '0.4,0.1,2,0'); assertEqual(u.uColorA.value.join() + ' ' + u.uColorB.value.join(), '1,0,0,1 0,0,1,0.5');
  frame(0.1);
  assertEqual(fed.length, 1); assertEqual(fed[0].spawn.join(), '0,3', '30 a second: three in a tenth');
  assertEqual(fed[0].step[0] + ' ' + fed[0].step[3], '0.1 100');
  const first = ps.node.geometry;
  assert(first.attributes.aPos.shared[1] === 'aPos' && first.attributes.aPos.instanced && first.instances === 100 && first.count === 6, 'what is drawn: a square for each, reading where it is from the buffer just written');
  frame(0.1);
  assertEqual(fed[1].spawn.join(), '3,3', 'the next three take the next places');
  assert(fed[1].shown !== first && fed[1].shown.attributes.aPos.shared[0] !== first.attributes.aPos.shared[0], 'the two buffers change places each frame');
  frame(0.001); assert(fed[2].shown === first, 'and back again'); fed.pop();
  assert(fed[1].step[2] !== fed[0].step[2], 'and chance moves on');
  ps.emit(40); frame(0.049);
  assertEqual(fed[2].spawn.join(), '6,41', 'a burst on top: 40 and the one that was due');
  for (let i = 0; i < 4; i++) { ps.emit(30); frame(0); }
  assertEqual(fed[6].spawn.join(), '37,30', 'the ring wraps: births start again from the oldest');
  ps.emit(1000); frame(0);
  assertEqual(fed[7].spawn[1], 100, 'never more than there is room for');
  // long frames are cut short, so a tab that slept does not fling everything away
  frame(5);
  assertEqual(fed[8].step[0], 0.1);
  // the emitter is where the node is
  ps.node.position = [4, 5, 6]; ps.node.updateWorld(null); frame(0.01);
  assertEqual(fed[9].emitter.slice(12, 15).join(), '4,5,6');
  // options later
  ps.set({ rate: 0, gravity: 2, lifetime: 0.2, color: '#00ff00', opacity: 1, size: 0.5, spread: [1, 2, 3], radius: 0 });
  const s = ps.node.material.uniforms;
  assertEqual(s.uColorA.value.join() + ' ' + s.uColorB.value.join() + ' ' + s.uSize.value.join(), '0,1,0,1 0,1,0,1 0.5,0.5,2,0', 'one value is the same at birth and at death');
  // nothing born, and the last one's life has run out: no more work
  let n = fed.length;
  for (let i = 0; i < 30; i++) frame(0.05);
  assert(ps.busy <= 0 && !ps.emitting && fed.length < n + 30, 'it rests: ' + (fed.length - n) + ' frames of work for 30 asked');
  n = fed.length; frame(0.05); assertEqual(fed.length, n, 'no work while it rests');
  ps.emit(5); frame(0.05); assertEqual(fed.length, n + 1, 'a burst wakes it');
  ps.set({ rate: 10, emitting: false }); assert(!ps.emitting); ps.set({ emitting: true }); assert(ps.emitting);
  // a force of your own is part of the shader that moves them, with its uniforms
  const pulled = G.createParticles(lights, { count: 10, blend: 'alpha', force: 'vel += normalize(uTarget - pos) * 6.0 * dt;', uniforms: { uTarget: { value: [0, 2, 0] } } });
  assert(pulled.step.vertex.includes('vel += normalize(uTarget - pos) * 6.0 * dt;') && pulled.step.vertex.includes('uniform vec3 uTarget;') && pulled.step.uniforms.uTarget.value[1] === 2 && Object.keys(pulled.step.feedback).join() === 'oPos,oVel', 'the force is in the shader, and its uniform is declared by what it holds');
  assert(pulled.node.material.blend === 'alpha' && !pulled.node.material.defines.ADD && ps.node.material.defines.ADD === 1, 'light adds up; things cover');
  assertEqual(pulled.rate, 5, 'no rate given: enough to keep them all in use (10 over the longest life, 2 s)');
});

t('PAR2b: when it says nobody is alive, nobody is: the ages the GPU adds up in 32 bits have all passed their lives by the time the work stops', async () => {
  const kit = await glForTests(), G = kit.G;
  const canvas = { width: 64, height: 64, addEventListener() {}, getContext() { return kit.fakeGL(canvas); } }, renderer = G.createRenderer(canvas);
  const lights = G.createLights(), f = Math.fround;
  // the shader that moves them, as far as age goes, in the numbers a GPU has (the same lines as STEP_V: born at some moment within the frame, older by dt each frame after)
  const run = (options, frames) => {
    const ps = G.createParticles(lights, { count: 64, ...options }), u = ps.step.uniforms, age = new Float32Array(64), life = new Float32Array(64);
    let calls = renderer.stats.calls, worked = 0;
    const frame = (dt) => {
      ps.update(renderer, dt);
      if (renderer.stats.calls === calls) return false;
      calls = renderer.stats.calls; worked++;
      const [cursor, born] = u.uSpawn.value, step = f(u.uStep.value[0]);
      for (let id = 0; id < 64; id++) {
        const k = (id - cursor + 64) % 64;
        if (k < born) { life[id] = f(u.uLife.value[1]); age[id] = f(f(f(k + 0.5) / f(born)) * step); }
        else if (age[id] < life[id]) age[id] = f(age[id] + step);
      }
      return true;
    };
    frames(ps, frame);
    let alive = 0; for (let id = 0; id < 64; id++) if (life[id] > 0 && age[id] < life[id]) alive++;
    ps.dispose();
    return { alive, busy: ps.busy, worked };
  };
  // a screen's steady beat, as the clock hands it on (to a tenth of a millisecond): 60, 120 and 30 pictures a second, and an uneven one
  const beats = { 60: [0.0166, 0.0167, 0.0167], 120: [0.0083, 0.0083, 0.0084], 30: [0.0333, 0.0334, 0.0333], uneven: [0.021, 0.0125, 0.034, 0.0166, 0.0071] };
  const stuck = [];
  for (const [name, beat] of Object.entries(beats)) for (let tenth = 1; tenth <= 20; tenth++) {
    const lifetime = tenth / 10;
    // a burst out of rest: the frame that wakes the scene has no time in it, so every spark is born at the same moment and they die together
    const burst = run({ rate: 0, lifetime }, (ps, frame) => { ps.emit(40); frame(0); for (let i = 0; i < 4000 && frame(beat[i % beat.length]); i++); });
    if (burst.alive || burst.busy > 0) stuck.push('burst ' + name + ' ' + lifetime + ': ' + burst.alive);
    // a stream that is stopped: the ones born in its last frame have their whole lives ahead of them
    const stream = run({ rate: 600, lifetime }, (ps, frame) => { for (let i = 0; i < 7; i++) frame(beat[i % beat.length]); ps.set({ emitting: false }); for (let i = 7; i < 4000 && frame(beat[i % beat.length]); i++); });
    if (stream.alive || stream.busy > 0) stuck.push('stream ' + name + ' ' + lifetime + ': ' + stream.alive);
    // and it is not kept at work long after: two frames past the longest life at most, and a thousandth of it
    const most = Math.ceil((lifetime * 1.001 + 0.001) / (beat.reduce((a, b) => a + b) / beat.length)) + 12;
    assert(burst.worked <= most && stream.worked <= most + 7, 'no work long after the last one is gone (' + name + ', ' + lifetime + ' s): ' + burst.worked + ' and ' + stream.worked + ' frames, ' + most + ' allowed');
  }
  assertEqual(stuck.join('; '), '', 'none hangs in the picture when the work stops');
  // lives made shorter while older ones are still about: the older ones are waited for
  const older = run({ rate: 600, lifetime: 1 }, (ps, frame) => { for (let i = 0; i < 5; i++) frame(0.0167); ps.set({ lifetime: 0.1 }); frame(0.0167); ps.set({ emitting: false }); for (let i = 0; i < 4000 && frame(0.0167); i++); });
  assertEqual(older.alive, 0, 'the long-lived ones born before are not left behind');
});

t('PAR3: <Particles> works them out before each picture, keeps the scene drawing while any is alive or due, follows state, and hands itself to ref', async () => {
  const kit = await glForTests();
  globalThis.__ps = null;
  const m = await kit.mountWith(`
    component App() {
      state where = [1, 2, 3]
      state on = true
      state tint = "#ff0000"
      render {
        <div>
          <button id="move" on:click={ where = [7, 8, 9] }>{ "m" }</button>
          <button id="stop" on:click={ on = false }>{ "s" }</button>
          <button id="tint" on:click={ tint = "#0000ff" }>{ "t" }</button>
          <Scene onCreated={ globalThis.__created }>
            <Particles name="sparks" count={ 50 } rate={ 20 } lifetime={ 0.2 } position={ where } emitting={ on } color={ tint } ref={ (p) => { globalThis.__ps = p } } />
          </Scene>
        </div>
      }
    }`, {}, 'Particles');
  try {
    const ps = globalThis.__ps, api = m.api(), gl = m.gl(), GL = kit.GL;
    assert(ps && ps.count === 50 && kit.find(m.scene, 'sparks').children[0] === ps.node, 'ref hands the particles; they hang under the emitter');
    const before = api.renders;
    GL.clock.step(0.1);
    assert(api.renders > before, 'a picture was drawn');
    assertEqual(Array.from(ps.node.world.slice(12, 15)).join(), '1,2,3', 'the emitter is where the element says');
    const r1 = api.renders; GL.clock.step(0.1); GL.clock.step(0.1);
    assert(api.renders >= r1 + 2, 'while any is alive or due, every frame is drawn');
    m.app.querySelector('#move').click(); m.app.querySelector('#tint').click(); await flush(); GL.clock.step(0.05);
    assertEqual(Array.from(ps.node.world.slice(12, 15)).join(), '7,8,9');
    assertEqual(ps.node.material.uniforms.uColorA.value.slice(0, 3).join(), '0,0,1', 'colour follows state');
    m.app.querySelector('#stop').click(); await flush();
    for (let i = 0; i < 10; i++) GL.clock.step(0.1);
    const r2 = api.renders; GL.clock.step(0.1); GL.clock.step(0.1);
    assertEqual(api.renders, r2, 'births stopped and the last one gone: the scene rests');
    ps.emit(10); api.invalidate(); GL.clock.step(0.05);
    assert(api.renders > r2 && ps.busy > 0, 'a burst wakes it');
    assert(gl.log.draws > 0);
  } finally { m.unmount(); delete globalThis.__ps; }
});

t('PAR4: while the clock is held, particles that are alive ask for no pictures (each would be the same as the last); a step by hand moves them, and the clock running again gives them theirs', async () => {
  const kit = await glForTests(), GL = kit.GL;
  globalThis.__ps = null;
  const m = await kit.mountWith(`
    component App() {
      render {
        <div>
          <Scene onCreated={ globalThis.__created }>
            <Particles name="sparks" count={ 40 } rate={ 0 } lifetime={ 0.5 } ref={ (p) => { globalThis.__ps = p } } />
          </Scene>
        </div>
      }
    }`, {}, 'Particles');
  try {
    const ps = globalThis.__ps, api = m.api();
    m.step(); m.step();
    assert(GL.clock.paused, 'the clock is held (as an agent holds it, or a pause menu)');
    // a burst, and a picture drawn by hand (a screenshot does this): the sparks are alive, and the clock does not move
    ps.emit(20); api.render();
    assert(ps.busy > 0, 'alive');
    const drawn = api.renders;
    for (let i = 0; i < 5; i++) GL.clock.step(0);
    assertEqual(api.renders, drawn, 'no time passes: no picture is asked for, however long the clock is held');
    // stepped by hand, time moves: they are drawn again and grow older
    const left = ps.busy;
    m.step(0.1);
    assertEqual(api.renders, drawn + 1, 'a step by hand is time: they get their picture');
    assert(ps.busy < left && api.why.join().includes('particles are alive'), 'and say why: ' + api.why.join(' | '));
    m.step(0.1); m.step(0.1);
    assertEqual(api.renders, drawn + 3, 'and so on, a picture a step, while any is alive');
    // held again with sparks still alive, then let go: the clock running again is what gives them their picture
    for (let i = 0; i < 3; i++) GL.clock.step(0);
    assertEqual(api.renders, drawn + 3);
    const stop = GL.frame(() => {});                // something on the page runs on the clock, as a game does
    GL.clock.resume();
    GL.clock.step(0.016);
    assertEqual(api.renders, drawn + 4, 'the clock runs again: the sparks are drawn');
    stop(); GL.clock.pause();
    // with nothing else on the clock, letting go still wakes the scene: it asks for a picture itself
    ps.emit(5); api.render();
    const quiet = api.renders;
    GL.clock.resume();
    assert(api.why && GL.clock.running, 'a frame was asked for when the clock was let go');
    GL.clock.pause(); m.step(0.016);
    assertEqual(api.renders, quiet + 1);
  } finally { m.unmount(); GL._resetClock(); GL.clock.pause(); }
});

t('WHY1: a scene says why each picture was drawn: the element and the prop that changed, a frame() callback, a word of your own, a call by hand; tools watch every picture', async () => {
  const kit = await glForTests();
  const m = await kit.mountWith(`
    component App() {
      state x = 0
      state tint = "#ff0000"
      render {
        <div>
          <button id="move" on:click={ x = x + 1 }>{ "m" }</button>
          <button id="tint" on:click={ tint = "#0000ff" }>{ "t" }</button>
          <Scene onCreated={ globalThis.__created }>
            <Mesh name="ship" geometry="box" position={ [x, 0, 0] } color={ tint } />
            <Mesh geometry="sphere" position-y={ x } />
          </Scene>
        </div>
      }
    }`);
  try {
    const api = m.api(), GL = kit.GL;
    m.step();
    assert(api.why.includes('the scene started') && api.why.some((w) => w.startsWith('mesh "ship": added')), 'the first picture: the scene started and its meshes came: ' + api.why.join(' | '));
    const rest = api.renders; m.step(); m.step();
    assertEqual(api.renders, rest, 'nothing asks: nothing is drawn');
    // state moves a prop: the element is named, and the prop
    m.app.querySelector('#move').click(); await flush(); m.step();
    assertEqual(api.renders, rest + 1);
    assertEqual(api.why.join(' | '), 'mesh "ship": position | mesh: position-y', 'who asked, and what of theirs changed');
    m.app.querySelector('#tint').click(); await flush(); m.step();
    assertEqual(api.why.join(' | '), 'mesh "ship": color');
    // a word of your own, none at all, and a picture drawn by hand
    api.invalidate('the tide turned'); api.invalidate('the tide turned'); api.invalidate(); m.step();
    assertEqual(api.why.join(' | '), 'the tide turned ×2 | invalidate()', 'the same asker is counted, not listed twice');
    api.render();
    assertEqual(api.why.join(' | '), 'render()');
    // while a frame() callback runs, every frame is drawn, and that is the reason given
    const stop = GL.frame(() => {});
    m.step(); m.step();
    assertEqual(api.why.join(' | '), 'frame() callbacks are running');
    stop();
    const quiet = api.renders; m.step(); m.step(); assertEqual(api.renders, quiet, 'and it rests again when the callback is gone');
    // tools watch: every picture with its number, its reasons and what it took
    // (a beat asked for earlier, by the callback that is gone, may still be on its way: on a slow timer it would arrive
    // between the click and the step and draw the picture itself, with no time passed. It is let through first.)
    for (let i = 0; i < 100 && GL.clock.running; i++) await new Promise((r) => setTimeout(r, 5));
    const seen = [], unwatch = api.watch((f) => seen.push(f));
    m.app.querySelector('#move').click(); await flush(); m.step(0.02);
    assertEqual(seen.length, 1);
    const f = seen[0];
    assert(f.frame === api.renders && f.dt === 0.02 && f.why.join() === api.why.join() && f.why[0] === 'mesh "ship": position' && f.calls === 2 && f.triangles > 12 && f.culled === 0 && typeof f.time === 'number', 'a picture as tools see it: ' + JSON.stringify(f));
    unwatch(); api.invalidate('again'); m.step();
    assertEqual(seen.length, 1, 'watching stops when asked');
    // more askers than a list can hold are not all kept: the list has an end
    for (let i = 0; i < 40; i++) api.invalidate('asker ' + i);
    m.step();
    assertEqual(api.why.length, 12, 'twelve at most');
  } finally { m.unmount(); }
});

t('WHY2: the devtools find the scenes of a page and say of each whether it rests, why its last picture was drawn and who asked in the last second; the 3D tab shows it, and looking draws nothing', async () => {
  const kit = await glForTests();
  const D = await import(pathToFileURL(path.join(SRC, 'devtools.js')).href);
  const m = await kit.mountWith(`
    component App() {
      state x = 0
      render {
        <div>
          <button id="move" on:click={ x = x + 1 }>{ "m" }</button>
          <Scene label="The harbour" onCreated={ globalThis.__created }>
            <Mesh name="ship" geometry="box" position={ [x, 0, 0] } />
          </Scene>
        </div>
      }
    }`);
  const tools = D.initDevtools({ open: true });
  try {
    const api = m.api();
    m.step();
    const before = api.renders;
    let [s] = D._devScenes();
    assert(s && s.index === 1 && s.label === 'The harbour' && s.backend === 'webgl2' && s.watching && s.renders === before, 'the scene is found by its element: ' + JSON.stringify(s));
    // three pictures, each because state moved the ship
    for (let i = 0; i < 3; i++) { m.app.querySelector('#move').click(); await flush(); m.step(); }
    [s] = D._devScenes();
    assertEqual(s.perSecond, 4, 'four pictures in the last second: the first, and three more');
    assertEqual(s.last.frame + ' ' + s.last.why.join() + ' ' + s.last.calls, (before + 3) + ' mesh "ship": position 1');
    assertEqual(JSON.stringify(s.reasons[0]), '{"why":"mesh \\"ship\\": position","frames":3}', 'who asked, counted by picture, the busiest first');
    assert(s.reasons.some((r) => r.why === 'the scene started' && r.frames === 1), 'and the first picture had its own reasons');
    // two seconds on, nothing has been drawn: it is at rest, and says for how long
    const later = D._devScenes(performance.now() + 2000)[0];
    assert(later.perSecond === 0 && later.restFor >= 2000 && later.reasons.length === 0, 'at rest: ' + later.restFor);
    // the tab
    const root = document.querySelector('[data-clarity-devtools]').shadowRoot ?? document.querySelector('[data-clarity-devtools]');
    root.querySelector('[data-tab="3d"]').click();
    const text = root.querySelector('.content').textContent;
    assert(text.includes('Scene 1 · The harbour · webgl2') && text.includes('Why it was drawn') && text.includes('mesh "ship": position') && text.includes('3× mesh "ship": position'), 'the 3D tab says it in words: ' + text.slice(0, 400));
    assertEqual(api.renders, before + 3, 'looking at a scene asks for no picture');
    // a scene that is gone is forgotten, and a page without scenes says so
    m.unmount();
    assertEqual(D._devScenes().length, 0);
    root.querySelector('[data-tab="3d"]').click();
    assert(root.querySelector('.content').textContent.includes('No <Scene> on this page'), 'no scene, said plainly');
  } finally { tools.dispose(); try { m.unmount(); } catch {} }
});

// ── words in the scene ──────────────────────────────────────────────────────────────────
// a stand-in for the browser's 2D canvas: every letter is 20 wide, drawn as a block 16 × 36 (30 above the line, 6 below); "AV" sits 4 closer
const fake2d = () => {
  let drawn = null;
  return {
    font: '', textBaseline: '', fillStyle: '',
    measureText(t) { const n = Array.from(t).length, blank = t.trim() === ''; return { width: n * 20 - (t === 'AV' ? 4 : 0), actualBoundingBoxLeft: 0, actualBoundingBoxRight: blank ? 0 : 16, actualBoundingBoxAscent: blank ? 0 : 30, actualBoundingBoxDescent: blank ? 0 : 6, fontBoundingBoxAscent: 38, fontBoundingBoxDescent: 10 }; },
    clearRect() { drawn = null; },
    fillText(ch, x, y) { drawn = { x, y }; },
    getImageData(x, y, w, h) { const data = new Uint8ClampedArray(w * h * 4); if (drawn) for (let j = drawn.y - 30; j < drawn.y + 6; j++) for (let i = drawn.x; i < drawn.x + 16; i++) data[(j * w + i) * 4 + 3] = 255; return { data }; },
  };
};

t('TXT1: distanceField turns how covered each cell is into how far it is from the outline: half on the outline, rising inside, falling outside, flat beyond its reach', async () => {
  const { G } = await glForTests();
  const w = 24, h = 24, alpha = new Uint8Array(w * h);
  for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) alpha[y * w + x] = 255;          // a square, 8 × 8
  const f = G.distanceField(alpha, w, h, 4), at = (x, y) => f[y * w + x];
  assert(at(11, 11) === 255 && at(12, 12) === 255, 'deep inside: full (4 cells from the outline is the reach)');
  assert(at(8, 12) > 128 && at(8, 12) < 170 && at(7, 12) < 128 && at(7, 12) > 86, 'either side of the outline: just over and just under half: ' + at(8, 12) + ' / ' + at(7, 12));
  const row = [3, 4, 5, 6, 7, 8, 9, 10, 11].map((x) => at(x, 12));
  assert(row.every((v, i) => i === 0 || v >= row[i - 1]) && row[0] === 0, 'it rises steadily across the edge: ' + row);
  assert(at(0, 0) === 0 && at(23, 12) === 0, 'far outside: nothing');
  assert(Math.abs(at(7, 12) - at(12, 7)) <= 1 && Math.abs(at(16, 12) - at(7, 12)) <= 1, 'the same on every side');
  assert(at(6, 6) < at(6, 12), 'a corner is farther than an edge at the same step out: ' + at(6, 6) + ' < ' + at(6, 12));
  // a half-covered cell is the outline itself
  const soft = new Uint8Array(9 * 3); for (let y = 0; y < 3; y++) { soft[y * 9 + 4] = 128; for (let x = 5; x < 9; x++) soft[y * 9 + x] = 255; }
  const g = G.distanceField(soft, 9, 3, 4);
  assert(Math.abs(g[9 + 4] - 128) <= 2, 'a half-covered cell reads as the outline: ' + g[9 + 4]);
});

t('TXT2: a font keeps each letter once in one picture; layoutText places their squares: size, lines, wrapping, alignment, anchors, kerning', async () => {
  const kit = await glForTests(), G = kit.G;
  window.HTMLCanvasElement.prototype.getContext = function (kind) { return kind === '2d' ? fake2d() : null; };
  const font = G.createFont({ family: 'TestSans', weight: 400, px: 48, spread: 6 });
  assert(G.createFont({ family: 'TestSans', weight: 400, px: 48, spread: 6 }) === font && G.createFont({ family: 'TestSans', weight: 700 }) !== font, 'the same options give the same font');
  assertEqual(font.ascent + ' ' + font.descent + ' ' + font.texture.format + ' ' + font.texture.width, '38 10 r8 1024');
  const v0 = font.texture.version, A = font.glyph('A'), B = font.glyph('B');
  assertEqual([A.x, A.y, A.w, A.h, A.left, A.top, A.advance].join(), '1,1,28,48,-6,36,20', 'a letter: its square (the block and the reach around it), where it sits on the line, how far the next is');
  assertEqual(B.x + ' ' + B.y, '30 1', 'the next one beside it');
  assert(font.glyph('A') === A && font.texture.version > v0, 'kept once; the picture was told it changed');
  const tex = font.texture.data, px = (x, y) => tex[y * 1024 + x];
  assert(px(A.x + 14, A.y + 24) === 255 && px(A.x + 6, A.y + 24) > 128 && px(A.x + 5, A.y + 24) < 128 && px(A.x, A.y + 24) < 30, 'its distance field is in the picture: ' + [px(A.x, A.y + 24), px(A.x + 5, A.y + 24), px(A.x + 6, A.y + 24), px(A.x + 14, A.y + 24)]);
  const sp = font.glyph(' '); assertEqual(sp.w + ' ' + sp.advance, '0 20', 'a space moves the pen and shows nothing');
  assertEqual(font.kern('A', 'V') + ' ' + font.kern('A', 'B'), '-4 0');
  // one line, anchored at its middle
  const one = G.layoutText(font, 'AB', { size: 0.48 }), k = 0.01;                    // 0.48 for 48 px: a hundredth a pixel
  assertEqual(one.count + ' ' + one.lines, '12 1');
  assert(near(one.width, 40 * k) && near(one.height, 48 * k), 'two letters wide, one line high: ' + one.width + ' × ' + one.height);
  const q = (l, i) => Array.from(l.position.slice(i * 18, i * 18 + 18));
  assert(near(q(one, 0)[0], (-20 - 6) * k) && near(q(one, 0)[3], (-20 - 6 + 28) * k), 'the first square starts half the width to the left (and the reach of its field more): ' + q(one, 0)[0]);
  assert(near(q(one, 1)[0] - q(one, 0)[0], 20 * k), 'the second is one advance on');
  assert(near(q(one, 0)[7], (24 - 38 + 36) * k) && near(q(one, 0)[1], (24 - 38 + 36 - 48) * k), 'vertically the block is centred on the origin: ' + q(one, 0)[1] + ' … ' + q(one, 0)[7]);
  assertEqual(Array.from(one.uv.slice(0, 6)).join(), [A.x, A.y + A.h, A.x + A.w, A.y + A.h, A.x + A.w, A.y].join(), 'where to read: the letter\'s square in the picture, in its pixels, bottom row first');
  // anchors
  const left = G.layoutText(font, 'AB', { size: 0.48, anchorX: 'left', anchorY: 'baseline' });
  assert(near(q(left, 0)[0], -6 * k) && near(q(left, 0)[7], 36 * k), 'left, on the baseline: the pen starts at the origin');
  const right = G.layoutText(font, 'AB', { size: 0.48, anchorX: 'right', anchorY: 'top' });
  assert(near(q(right, 1)[0], (-20 - 6) * k) && near(q(right, 0)[7], (-38 + 36) * k), 'right, hung from the top');
  // kerning and spaces
  const av = G.layoutText(font, 'AV A', { size: 0.48, anchorX: 'left' });
  assert(near(q(av, 1)[0] - q(av, 0)[0], 16 * k) && near(q(av, 2)[0] - q(av, 0)[0], (16 + 20 + 20) * k) && av.count === 18, 'AV sits closer; a space is a gap with no square');
  // lines: asked for, and by width
  const two = G.layoutText(font, 'AB\nA', { size: 0.48, align: 'right' });
  assertEqual(two.lines, 2);
  assert(near(two.height, (48 + font.lineHeight) * k) && near(q(two, 2)[0], (20 - 20 - 6) * k), 'two lines; the short one pushed to the right: ' + q(two, 2)[0]);
  assert(q(two, 2)[7] < q(two, 0)[1] + 1e-6, 'the second line is below the first');
  const wrapped = G.layoutText(font, 'AB AB AB', { size: 0.48, maxWidth: 1.1, anchorX: 'left' });
  assertEqual(wrapped.lines + ' ' + wrapped.count, '2 36', '110 px takes two words (100 with the space), the third goes down');
  assert(near(wrapped.width, 100 * k));
  const long = G.layoutText(font, 'ABABAB', { size: 0.48, maxWidth: 0.5 });
  assertEqual(long.lines, 1, 'a word longer than the line stays whole');
  // buffers are used again, and a shorter text leaves nothing behind
  const again = G.layoutText(font, 'A', { size: 0.48 }, wrapped);
  assert(again.position === wrapped.position && again.count === 6 && again.position.slice(18).every((v) => v === 0));
  const spaced = G.layoutText(font, 'AB', { size: 0.48, letterSpacing: 0.25, anchorX: 'left' });
  assert(near(q(spaced, 1)[0] - q(spaced, 0)[0], (20 + 12) * k), 'letterSpacing, in ems');
});

t('TXT3: <Text> shows words from a prop or from its own content, follows state, takes colour, outline and a font, shares the font\'s picture, turns to the camera as a billboard, and can be found by a ray', async () => {
  const kit = await glForTests(), G = kit.G;
  globalThis.__fake2d = fake2d;
  const m = await kit.mountWith(`
    component App() {
      state score = 7
      state tint = "#ff0000"
      render {
        <div>
          <button id="more" on:click={ score = 123, tint = "#00ff00" }>{ "m" }</button>
          <Scene onCreated={ globalThis.__created } camera={ { position: [0, 0, 5], lookAt: [0, 0, 0] } }>
            <Text name="score" text={ "S" + score } size={ 0.48 } font="TestSans3" weight={ 400 } color={ tint } outlineWidth={ 0.05 } outlineColor="#0000ff" position={ [0, 1, 0] } />
            <Text name="said" size={ 0.48 } font="TestSans3" weight={ 400 } position={ [0, -1, 0] }>{ "N" + score }</Text>
            <Text name="tag" text="AB" font="TestSans3" weight={ 400 } billboard depthTest={ false } opacity={ 0.5 } />
          </Scene>
        </div>
      }
    }`, {}, 'Text');
  try {
    const node = (n) => kit.find(m.scene, n), score = node('score'), said = node('said'), tag = node('tag');      // the letters carry the element's name (and hang under its node)
    assertEqual(score.geometry.count + ' ' + said.geometry.count + ' ' + tag.geometry.count, '12 12 12', 'two letters each');
    assert(score.material.uniforms.tGlyphs === said.material.uniforms.tGlyphs && score.material.uniforms.tGlyphs.value.format === 'r8', 'texts of one font share its picture');
    assertEqual(score.material.uniforms.uColor.value.join(), '1,0,0,1');
    assert(near(score.material.uniforms.uOutline.value[3], 0.05 * 48 / 12) && score.material.uniforms.uOutline.value[2] === 1, 'the outline, in the field\'s own measure: ' + score.material.uniforms.uOutline.value);
    assert(score.material.blend === 'alpha' && score.material.depthWrite === false && score.material.depthTest === true && !score.material.defines.BILLBOARD);
    assert(tag.material.defines.BILLBOARD === 1 && tag.pickable === false && tag.material.depthTest === false && tag.material.uniforms.uColor.value[3] === 0.5, 'a billboard: placed by the shader, shown through things, half see-through');
    assertEqual(m.app.querySelector('[data-name="score"]').textContent + ' ' + m.app.querySelector('[data-name="said"]').textContent, 'S7 N7', 'the words are in the page too');
    // a ray finds the letters (so on:click works on a text as on a mesh)
    const hits = G.raycast(m.scene, [-0.1, 1, 5], [0, 0, -1]);
    assert(hits.length === 1 && hits[0].node === score && near(hits[0].point[2], 0), 'a ray through a letter finds the text');
    assert(!G.raycast(m.scene, [3, 1, 5], [0, 0, -1]).length, 'and misses beside it');
    // state: more letters, another colour
    const before = m.api().renders;
    m.app.querySelector('#more').click(); await flush(); await new Promise((r) => setTimeout(r, 0)); kit.GL.clock.step(0.016);
    assertEqual(score.geometry.count + ' ' + said.geometry.count, '24 24', 'S123 and N123');
    assertEqual(score.material.uniforms.uColor.value.join(), '0,1,0,1');
    assert(m.api().renders > before, 'and a new picture was drawn');
    assertEqual(m.app.querySelector('[data-name="said"]').textContent, 'N123');
  } finally { m.unmount(); delete globalThis.__fake2d; }
  // by hand
  window.HTMLCanvasElement.prototype.getContext = function (kind) { return kind === '2d' ? fake2d() : null; };
  const txt = G.createText(G.createLights(), { text: 'AB\nA', size: 0.48, font: 'TestSans3', weight: 400 });
  assert(txt.lines === 2 && near(txt.width, 0.4) && txt.node.geometry.count === 18 && txt.font.family === 'TestSans3');
  txt.set({ text: 'A', color: '#0000ff', opacity: 0.25 });
  assertEqual(txt.node.geometry.count + ' ' + txt.material.uniforms.uColor.value.join(), '6 0,0,1,0.25');
  txt.dispose();
});

// ── a scene without eyes, and without a mouse ───────────────────────────────────────────
t('A11Y1: with a11y={ accessible } a mesh with a label is a real element over the place it is drawn: a button when it can be clicked (Enter, Space and a screen reader press it), a picture or words when not; focus and keys reach the mesh; the scene has a name and can speak', async () => {
  const kit = await glForTests(), G = kit.G;
  globalThis.__fake2d = fake2d; globalThis.__log = [];
  const m = await kit.mountWith(`
    component App() {
      state name = "Red door"
      state open = false
      state level = 3
      state said = ""
      state extra = false
      render {
        <div>
          <button id="rename" on:click={ name = "Blue door" }>{ "r" }</button>
          <button id="more" on:click={ extra = true }>{ "m" }</button>
          <button id="say" on:click={ said = "Score 4" }>{ "s" }</button>
          <Scene onCreated={ globalThis.__created } events={ pointerEvents } a11y={ accessible } label="A room with two doors" announce={ said } camera={ { position: [0, 0, 10], lookAt: [0, 0, 0], fov: 50 } }>
            <Mesh name="door" geometry="box" position={ [-2, 0, 0] } label={ name } aria={ { pressed: open } }
                  on:click={ (e) => { open = !open; globalThis.__log.push("click " + e.object.name + " " + !!e.keyboard) } }
                  on:focus={ (e) => globalThis.__log.push("focus " + e.target.name) } on:blur={ () => globalThis.__log.push("blur") } />
            <when test={ extra }><Mesh name="hatch" geometry="box" position={ [0, 2, 0] } label="Hatch" on:click={ () => globalThis.__log.push("hatch") } /></when>
            <Mesh name="moon" geometry="sphere" args={ [1, 2] } position={ [2, 0, 0] } label="The moon" />
            <Mesh name="dial" geometry="box" position={ [0, -2, 0] } label="Volume" role="slider" focusable aria={ { valuenow: level, valuemin: 0, valuemax: 10 } }
                  on:keydown={ (e) => { if (e.key === "ArrowUp") { level = level + 1; e.preventDefault() } globalThis.__log.push("key " + e.key) } } />
            <Mesh name="plain" geometry="box" position={ [0, 0, -3] } />
            <Mesh name="away" geometry="box" position={ [0, 0, 30] } label="Behind the eye" on:click={ () => 0 } />
            <Text name="title" text="Level 2" size={ 0.48 } font="TestSans7" weight={ 400 } position={ [0, 3, 0] } />
          </Scene>
        </div>
      }
    }`, {}, 'Text, pointerEvents, accessible');
  try {
    const api = m.api(), canvas = api.canvas;
    Object.defineProperty(canvas, 'clientWidth', { value: 400, configurable: true }); Object.defineProperty(canvas, 'clientHeight', { value: 400, configurable: true });
    api.camera.perspective(50, 1, 0.1, 100); api.render();
    const layer = m.app.querySelector('div[data-clarity-a11y]'), items = () => [...layer.children], by = (label) => items().find((p) => (p.getAttribute('aria-label') || p.textContent) === label);
    assertEqual(canvas.getAttribute('role') + ' ' + canvas.getAttribute('aria-label'), 'img A room with two doors', 'the picture as a whole has a name');
    assertEqual(items().map((p) => p.tagName + ':' + (p.getAttribute('aria-label') || p.textContent)).join(' | '), 'BUTTON:Red door | DIV:The moon | DIV:Volume | BUTTON:Behind the eye | DIV:Level 2', 'one element a labelled node, in the order of the scene; a node without a label has none');
    const door = by('Red door'), moon = by('The moon'), dial = by('Volume'), title = by('Level 2');
    assertEqual(door.type + ' ' + door.getAttribute('aria-pressed') + ' ' + door.getAttribute('role') + ' ' + door.getAttribute('tabindex'), 'button false null null', 'a mesh that can be clicked is a button, with its aria-pressed');
    assertEqual(moon.getAttribute('role') + ' ' + moon.getAttribute('tabindex'), 'img null', 'a label and nothing to press: a picture, read but not in the Tab order');
    assertEqual([dial.getAttribute('role'), dial.getAttribute('tabindex'), dial.getAttribute('aria-valuenow'), dial.getAttribute('aria-valuemax')].join(), 'slider,0,3,10', 'a role of its own, in the Tab order, with its values');
    assertEqual(title.getAttribute('role') + ' ' + title.getAttribute('aria-label') + ' ' + title.textContent, 'null null Level 2', 'a <Text> is read as its words');
    // where: over the mesh. The eye is 10 away with a 50° view, 400 px high: one unit of the world is 400 / (2 · 10 · tan 25°) = 42.9 px
    const px = 400 / (2 * 10 * Math.tan((25 * Math.PI) / 180)), box = (p) => { const st = p.style, w = parseFloat(st.width); return { x: parseFloat(st.left) + w / 2, y: parseFloat(st.top) + parseFloat(st.height) / 2, w }; };
    assert(Math.abs(box(door).x - (200 - 2 * px)) <= 1 && Math.abs(box(door).y - 200) <= 1, 'the door\'s button is over the door: ' + JSON.stringify(box(door)));
    assert(Math.abs(box(moon).x - (200 + 2 * px)) <= 1 && Math.abs(box(dial).y - (200 + 2 * px)) <= 1, 'and the others over theirs');
    assert(Math.abs(box(door).w - 2 * (Math.sqrt(3) / 2) * px) <= 2 && Math.abs(box(moon).w - 2 * px) <= 2, 'as large as the mesh looks: ' + box(door).w + ' ' + box(moon).w);
    assert(by('Behind the eye').hidden && !door.hidden, 'what is behind the eye is not offered');
    // pressing: a click on the button (Enter, Space, a screen reader's "activate" all make one) is the mesh's own click
    door.click();
    assertEqual(globalThis.__log.join(), 'click door true', 'the press arrives at the mesh, marked as coming from the keyboard');
    await flush(); kit.GL.clock.step(0.016);
    assertEqual(door.getAttribute('aria-pressed'), 'true', 'state changed, and the element says so');
    door.dispatchEvent(new window.FocusEvent('focus')); door.dispatchEvent(new window.FocusEvent('blur'));
    assertEqual(globalThis.__log.slice(1).join(), 'focus door,blur', 'focus and blur reach the mesh');
    const up = new window.KeyboardEvent('keydown', { key: 'ArrowUp', code: 'ArrowUp', cancelable: true }); dial.dispatchEvent(up);
    await flush(); kit.GL.clock.step(0.016);
    assert(up.defaultPrevented && globalThis.__log.at(-1) === 'key ArrowUp' && dial.getAttribute('aria-valuenow') === '4', 'a key on the slider reaches its mesh, which may stop the page from scrolling; the value follows');
    // the label follows state; a node that joins gets its place in the order of the scene; one that is gone is taken away
    m.app.querySelector('#rename').click(); m.app.querySelector('#more').click(); await flush(); kit.GL.clock.step(0.016);
    assertEqual(items().map((p) => p.getAttribute('aria-label') || p.textContent).join(' | '), 'Blue door | Hatch | The moon | Volume | Behind the eye | Level 2');
    assert(items()[0] === door, 'the same element: whoever had focus on it keeps it');
    by('Hatch').click(); assertEqual(globalThis.__log.at(-1), 'hatch');
    kit.find(m.scene, 'moon').visible = false; api.render();
    assert(moon.hidden, 'a mesh that is not shown is not offered');
    // speaking
    const live = m.app.querySelector('[aria-live="polite"]'), urgent = m.app.querySelector('[aria-live="assertive"]');
    m.app.querySelector('#say').click(); await flush(); await Promise.resolve();
    assertEqual(live.textContent, 'Score 4', 'announce={ message } is said when it changes');
    api.announce('Game over', true); await Promise.resolve(); await Promise.resolve();
    assertEqual(urgent.textContent + ' ' + urgent.getAttribute('role'), 'Game over alert');
    assert(api.a11y.element(kit.find(m.scene, 'door')) === door);
    assert(document.querySelector('style[data-clarity-a11y]').textContent.includes(':focus-visible'), 'a ring shows where the keyboard is; the elements show nothing else');
  } finally { m.unmount(); delete globalThis.__fake2d; delete globalThis.__log; }
  assert(!document.querySelector('div[data-clarity-a11y]'), 'gone with the scene');
  // a label with no a11y on the scene: said once, in the console
  const warned = [], warn = console.warn; console.warn = (t) => warned.push(String(t));
  try { const n = await kit.mountWith(`component App() { render { <div><Scene onCreated={ globalThis.__created }><Mesh geometry="box" label="A" /><Mesh geometry="box" label="B" /></Scene></div> } }`); n.unmount(); } finally { console.warn = warn; }
  assertEqual(warned.filter((t) => /a11y=\{ accessible \}/.test(t)).length, 1);
});

t('A11Y2: describeView says what is in the picture: each named thing, what kind, where on the screen, how far, its colour, whether it can be clicked, what stands in front of it, and the words of a text', async () => {
  const kit = await glForTests(), G = kit.G;
  globalThis.__fake2d = fake2d;
  const m = await kit.mountWith(`
    component App() {
      render {
        <div>
          <Scene onCreated={ globalThis.__created } events={ pointerEvents } a11y={ accessible } camera={ { position: [0, 0, 10], lookAt: [0, 0, 0], fov: 50 } }>
            <Mesh name="wall" geometry="box" args={ [3, 3, 0.2] } position={ [0, 0, 2] } color="#ff0000" />
            <Mesh name="chest" geometry="box" position={ [0, 0, 0] } label="Treasure chest" on:click={ () => 0 } />
            <Group name="cart" position={ [-3, 2.5, 0] }>
              <Mesh name="wheel" geometry="sphere" args={ [0.5, 2] } position={ [0.6, 0, 0] } color="#0000ff" />
              <Mesh geometry="box" />
            </Group>
            <Mesh name="star" geometry="sphere" args={ [0.5, 2] } position={ [3, -2.5, -4] } />
            <Mesh geometry="box" position={ [3, 2.5, 0] } />
            <Mesh name="lost" geometry="box" position={ [40, 0, 0] } />
            <Text name="sign" text="Level 2" size={ 0.48 } font="TestSans8" weight={ 400 } position={ [0, 3, 0] } />
          </Scene>
        </div>
      }
    }`, {}, 'Text, pointerEvents, accessible');
  try {
    const api = m.api(), canvas = api.canvas;
    Object.defineProperty(canvas, 'clientWidth', { value: 600, configurable: true }); Object.defineProperty(canvas, 'clientHeight', { value: 600, configurable: true });
    api.camera.perspective(50, 1, 0.1, 100); api.render();
    const view = G.describeView(api), names = view.things.map((t) => t.name), get = (n) => view.things.find((t) => t.name === n);
    assertEqual(names.join(), 'wall,chest,sign,wheel,cart,star', 'every named thing in view, nearest first; the unnamed and the far-off are left out');
    assertEqual(JSON.stringify(view.size) + ' ' + JSON.stringify(view.camera), '[600,600] {"position":[0,0,10],"forward":[0,0,-1],"fov":50}');
    const wall = get('wall'), chest = get('chest'), cart = get('cart'), wheel = get('wheel'), star = get('star'), sign = get('sign');
    assertEqual([wall.kind, wall.where, wall.distance, wall.color, wall.clickable, wall.behind].join(), 'mesh,centre,8,#ff0000,false,', 'a red wall in the middle, 8 away');
    assertEqual([chest.label, chest.where, chest.distance, chest.clickable, chest.behind].join(), 'Treasure chest,centre,10,true,wall', 'the chest can be clicked, and the wall stands in front of it');
    assertEqual([cart.kind, cart.where, wheel.where, wheel.in, wheel.color, star.where, star.behind].join(), 'group,upper left,upper left,cart,#0000ff,lower right,', 'a group is one thing and its named parts are in it');
    assertEqual([sign.kind, sign.text, sign.where, sign.label].join(), 'text,Level 2,top,', 'a text is told as its words');
    assert(near(wall.screen.x, 0.5) && near(wall.screen.y, 0.5) && wall.screen.size > 0.5 && star.screen.size < 0.12 && star.screen.x > 0.66 && star.screen.y > 0.66, 'where on the screen and how large: ' + JSON.stringify([wall.screen, star.screen]));
    assertEqual(JSON.stringify(star.position), '[3,-2.5,-4]');
    assert(view.text.startsWith('A view 600 × 600 from (0, 0, 10) looking along (0, 0, -1). 6 things with a name in it, nearest first:'), view.text.split('\n')[0]);
    assert(view.text.includes('- "Treasure chest" (chest): mesh #ffffff, centre, 10 away, 19% of the view high, can be clicked, behind wall') && view.text.includes('- "Level 2": text'), 'the same as lines to read:\n' + view.text);
    // everything, in view or not; fewer; from the element
    const all = G.describeView(m.app.querySelector('.clarity-scene'), { all: true, occlusion: false });
    assert(all.things.find((t) => t.name === 'lost').inView === false && all.things.every((t) => t.behind === undefined) && all.text.includes('lost: mesh #ffffff, out of view'));
    assertEqual(G.describeView(api, { limit: 2 }).things.length, 2);
    let said = ''; try { G.describeView({}); } catch (e) { said = e.message; } assert(/needs a <Scene>/.test(said));
  } finally { m.unmount(); delete globalThis.__fake2d; }
});
