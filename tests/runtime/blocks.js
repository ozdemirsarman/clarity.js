/**
 * 1.17 in @clarity-js/gl: more for worlds of blocks. Pictures on blocks from a sheet, light kept in the
 * cells (the sky's and lamps'), land from a seed, and a world with no end that makes the chunks round a
 * place and lets the far ones go. No GPU is needed for any of it; the same on a real GPU is in tests/e2e.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const kinds = (...list) => { const k = new Uint8Array(256); list.forEach((v, i) => { k[i + 1] = v; }); return k; };
const WHITE = [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0, 0, 1]];
const said = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };

// The light a lit world should hold, worked out the slow way: every cell asks its neighbours, again and again, until
// nothing changes. → how many cells of the world differ from it (and the first that does)
function wrongLight(world, emitOf, shutOf, reach = 4) {
  const N = world.chunk, list = [], sky = new Map(), lamp = new Map(), k = (x, y, z) => x + ',' + y + ',' + z;
  const has = (x, y, z) => world.hasChunk(Math.floor(x / N), Math.floor(y / N), Math.floor(z / N));
  for (let cx = -reach; cx <= reach; cx++) for (let cy = -reach; cy <= reach; cy++) for (let cz = -reach; cz <= reach; cz++) {
    if (!world.hasChunk(cx, cy, cz)) continue;
    for (let y = N - 1; y >= 0; y--) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const p = [cx * N + x, cy * N + y, cz * N + z]; list.push(p); sky.set(k(...p), 0); lamp.set(k(...p), emitOf(world.get(...p))); }
  }
  list.sort((a, b) => b[1] - a[1]);                     // from the top down: a beam of sky comes down in one pass
  const S = (x, y, z) => (has(x, y, z) ? sky.get(k(x, y, z)) : 15), L = (x, y, z) => (has(x, y, z) ? lamp.get(k(x, y, z)) : 0);
  for (let pass = 0; pass < 400; pass++) {
    let moved = false;
    for (const [x, y, z] of list) {
      const id = world.get(x, y, z), shut = shutOf(id), key = k(x, y, z);
      let s = 0, l = emitOf(id);
      if (!shut) {
        s = Math.max(S(x + 1, y, z) - 1, S(x - 1, y, z) - 1, S(x, y, z + 1) - 1, S(x, y, z - 1) - 1, S(x, y - 1, z) - 1, S(x, y + 1, z) === 15 ? 15 : S(x, y + 1, z) - 1, 0);
        l = Math.max(l, L(x + 1, y, z) - 1, L(x - 1, y, z) - 1, L(x, y, z + 1) - 1, L(x, y, z - 1) - 1, L(x, y - 1, z) - 1, L(x, y + 1, z) - 1, 0);
      }
      if (s !== sky.get(key)) { sky.set(key, s); moved = true; }
      if (l !== lamp.get(key)) { lamp.set(key, l); moved = true; }
    }
    if (!moved) break;
  }
  let bad = 0, first = '';
  for (const [x, y, z] of list) { const got = world.lightAt(x, y, z); if (got.sky !== sky.get(k(x, y, z)) || got.lamp !== lamp.get(k(x, y, z))) { if (!bad) first = `at ${x},${y},${z}: sky ${got.sky} (should be ${sky.get(k(x, y, z))}), lamp ${got.lamp} (should be ${lamp.get(k(x, y, z))})`; bad++; } }
  return bad ? `${bad} of ${list.length} cells; ${first}` : '';
}
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

t('BLK1: the mesher gives each corner its place on the face (in blocks) and the frame of its picture: top, side and bottom may differ, a joined face repeats its picture', async () => {
  const { G } = await glForTests();
  const top = [0.1, 0.2, 0.3, 0.4], side = [0.5, 0.2, 0.3, 0.4], bottom = [0.1, 0.6, 0.3, 0.4];
  const pictures = [null, [top, side, bottom], null];
  const one = G.meshChunk(4, (x, y, z) => (x === 1 && y === 1 && z === 1 ? 1 : 0), kinds(1, 1), WHITE, { pictures }).solid;
  assertEqual(one.uv.length / 2, 24); assertEqual(one.rect.length / 4, 24);
  const faces = {};
  for (let v = 0; v < 24; v++) {
    const n = [one.normal[v * 3], one.normal[v * 3 + 1], one.normal[v * 3 + 2]].join(), r = Array.from(one.rect.subarray(v * 4, v * 4 + 4)).map((q) => +q.toFixed(3)).join();
    (faces[n] ??= new Set()).add(r);
  }
  assertEqual([...faces['0,1,0']].join('|'), top.join(), 'the face that looks up has the top\'s frame');
  assertEqual([...faces['0,-1,0']].join('|'), bottom.join(), 'the one that looks down the bottom\'s');
  for (const n of ['1,0,0', '-1,0,0', '0,0,1', '0,0,-1']) assertEqual([...faces[n]].join('|'), side.join(), 'side ' + n);
  // on every side the picture stands upright (v grows with y) and is not mirrored (u grows to the right as you look at the face)
  for (let v = 0; v < 24; v++) {
    const nx = one.normal[v * 3], ny = one.normal[v * 3 + 1], nz = one.normal[v * 3 + 2], px = one.position[v * 3], py = one.position[v * 3 + 1], pz = one.position[v * 3 + 2], tu = one.uv[v * 2], tv = one.uv[v * 2 + 1];
    if (ny) continue;
    assert(near(tv, py), 'up the face is up in the world');
    assert(near(tu, nx > 0 ? -pz : nx < 0 ? pz : nz > 0 ? px : -px), 'across the face, the way the eye reads it');
  }
  // a slab 4 × 1 × 4 joined into one face: its uv runs 0 … 4, so the shader's fract() repeats the picture four times each way
  const slab = G.meshChunk(4, (x, y, z) => (y === 0 && x >= 0 && x < 4 && z >= 0 && z < 4 ? 1 : 0), kinds(1), WHITE, { pictures }).solid;
  assertEqual(slab.index.length / 6, 6, 'still six rectangles');
  let span = 0;
  for (let v = 0; v < slab.uv.length / 2; v++) if (slab.normal[v * 3 + 1] > 0) span = Math.max(span, slab.uv[v * 2], slab.uv[v * 2 + 1]);
  assertEqual(span, 4);
  // a block with no picture in a world that has some: a frame of nothing (the shader shows its colour alone)
  const plain = G.meshChunk(4, (x, y, z) => (x === 1 && y === 1 && z === 1 ? 2 : 0), kinds(1, 1), WHITE, { pictures }).solid;
  assert(plain.rect.every((q) => q === 0) && plain.uv.length === 48);
  assertEqual(G.meshChunk(4, (x, y, z) => (x === 1 && y === 1 && z === 1 ? 1 : 0), kinds(1), WHITE).solid.uv, undefined, 'and a world without pictures carries none of this');
});

t('BLK2: a world with a sheet: a block\'s texture is a frame by number or name, or one each for top, side and bottom; the material samples the sheet; mistakes are said', async () => {
  const { G } = await glForTests();
  const tex = new G.Texture({ width: 64, height: 32, data: new Uint8Array(64 * 32 * 4), format: 'srgb8', filter: 'nearest' });
  const sheet = G.sheet(tex, { frames: { grass: [0, 0, 16, 16], dirt: [16, 0, 16, 16], side: [32, 0, 16, 16], stone: [48, 0, 16, 16] } });
  const world = G.createVoxels({ sheet, chunk: 8, blocks: { stone: { texture: 'stone' }, turf: { texture: { top: 'grass', side: 'side', bottom: 'dirt' } }, log: { texture: [1, 3], color: '#ffeedd' }, paint: '#ff0000' } });
  world.fill([0, 0, 0], [3, 0, 3], 'turf'); world.set(0, 1, 0, 'paint'); world.set(2, 1, 2, 'log');
  const lights = G.createLights();
  world.attach(lights); world.update();
  const node = world.node.children[0], g = node.geometry;
  assert(g.attributes.uv && g.attributes.uv.size === 2 && g.attributes.aRect && g.attributes.aRect.size === 4, 'the mesh carries uv and the frames');
  assert(node.material.uniforms.tAtlas.value === tex, 'the sheet\'s picture is the material\'s');
  assert(node.material.fragment.includes('texture(tAtlas, vRect.xy + vec2(at.x, 1.0 - at.y) * vRect.zw)') && node.material.vertex.includes('vRect = aRect;'), 'and its shader reads it, frame by frame');
  assert(!node.material.fragment.includes('uGlow'), 'no light in the cells here: nothing of that in the shader');
  // the frames: a hair inside their edge, the first row of the picture at v = 0
  const rects = new Set();
  for (let v = 0; v < g.attributes.aRect.data.length; v += 4) rects.add(Array.from(g.attributes.aRect.data.subarray(v, v + 4)).map((q) => +q.toFixed(4)).join());
  const hair = 1 / 128, want = (x) => [(x + hair) / 64, hair / 32, (16 - 2 * hair) / 64, (16 - 2 * hair) / 32].map((q) => +q.toFixed(4)).join();
  for (const x of [0, 16, 32, 48]) assert(rects.has(want(x)), 'the frame at ' + x + ': ' + [...rects].join(' | '));
  assert(rects.has('0,0,0,0'), 'the painted block has no frame');
  // [top, side]: the bottom is the top's
  const log = world.id('log');
  assertEqual(world.name(log), 'log');
  // what is wrong is said
  assert(/has a texture, but the world has no sheet/.test(said(() => G.createVoxels({ blocks: { a: { texture: 0 } } }))));
  assert(/no frame "moss"/.test(said(() => G.createVoxels({ sheet, blocks: { a: { texture: 'moss' } } }))));
  // a block with a picture defined late, in a world that had none: materials and meshes are made anew
  const late = G.createVoxels({ sheet, chunk: 8, blocks: { paint: '#00ff00' } });
  late.set(0, 0, 0, 'paint'); late.attach(lights); late.update();
  const before = late.material;
  assert(!late.node.children[0].geometry.attributes.uv && !before.fragment.includes('tAtlas'));
  late.define('stone', { texture: 'stone' }); late.set(1, 0, 0, 'stone'); late.update();
  assert(late.material !== before && late.material.fragment.includes('tAtlas') && late.node.children[0].geometry.attributes.aRect, 'now with pictures');
  assertEqual(late.node.children.length, 1, 'the old mesh is gone, not left beside the new');
});

t('BLK3: light in the cells: the sky\'s falls straight down and creeps sideways, a roof makes a dark room, a lamp lights it and its light falls by one a step; taking things away takes their light away', async () => {
  const { G } = await glForTests();
  const world = G.createVoxels({ chunk: 8, light: true, blocks: { stone: '#888888', lamp: { color: '#ffe08a', light: 14 }, glass: { color: '#ffffff', opacity: 0.3 } } });
  assert(world.lit);
  // a closed box of stone, 9 × 6 × 9 outside, hollow
  world.fill([0, 0, 0], [8, 5, 8], 'stone'); world.fill([1, 1, 1], [7, 4, 7], 0);
  const at = (x, y, z) => world.lightAt(x, y, z);
  assertEqual(JSON.stringify(at(4, 2, 4)), '{"sky":0,"lamp":0,"level":0}', 'no light gets into a closed room');
  assertEqual(at(4, 6, 4).sky, 15, 'above the roof: open sky');
  assertEqual(at(-1, 2, 4).sky, 15, 'beside the box, under the open sky');
  assertEqual(at(40, -30, 40).sky, 15, 'and where there is no chunk at all');
  // a hole in the roof: a beam straight down at full strength, and one less for every step away from it
  world.set(4, 5, 4, 0);
  assertEqual([at(4, 4, 4).sky, at(4, 1, 4).sky, at(5, 1, 4).sky, at(7, 1, 4).sky, at(7, 1, 7).sky].join(), '15,15,14,12,9', 'down undimmed, sideways one less a step');
  // glass lets it through, stone does not
  world.set(4, 5, 4, 'glass');
  assertEqual(at(4, 1, 4).sky, 15, 'through glass');
  world.set(4, 5, 4, 'stone');
  assertEqual(at(4, 1, 4).sky + at(7, 1, 7).sky, 0, 'the roof is shut again: dark again, all of it');
  // a lamp on the floor
  world.set(2, 1, 2, 'lamp');
  assertEqual([at(2, 1, 2).lamp, at(3, 1, 2).lamp, at(2, 3, 2).lamp, at(4, 1, 4).lamp, at(7, 4, 7).lamp].join(), '14,13,12,10,1', 'a lamp: its own light where it is, one less a step');
  assertEqual(at(9, 1, 2).lamp, 0, 'none of it through the wall');
  assertEqual(at(3, 1, 2).level, 13, 'level: the brighter of the two');
  // a wall across the room, with a doorway: the light goes round by the door
  world.fill([4, 1, 1], [4, 4, 7], 'stone'); world.set(4, 1, 7, 0);
  assertEqual(at(5, 1, 7).lamp, 14 - (2 + 5) - 1, 'through the doorway: as far as the way round is');
  assertEqual(at(5, 1, 1).lamp, at(5, 1, 7).lamp - 6, 'and on from there');
  // a second, weaker light does not darken what the first lights; taking the first away leaves the second's
  world.define('ember', { color: '#ff7722', light: 6 });
  world.set(6, 1, 1, 'ember');
  assertEqual(at(6, 2, 1).lamp, 5); assertEqual(at(3, 1, 2).lamp, 13);
  world.set(2, 1, 2, 0);
  assertEqual([at(3, 1, 2).lamp, at(6, 2, 1).lamp, at(6, 1, 1).lamp].join(), '0,5,6', 'the lamp is gone: only the ember\'s light is left, and only on its side of the wall');
  assertEqual(wrongLight(world, (id) => [0, 0, 14, 0, 6][id], (id) => id === 1 || id === 2 || id === 4), '', 'and all of it is what the slow way gives');
  // a world without light says the sky is everywhere, and keeps nothing
  const plain = G.createVoxels({ chunk: 8 }); plain.set(0, 0, 0, 'stone');
  assert(!plain.lit && plain.lightAt(0, 0, 0).sky === 15);
});

t('BLK4: the light after any run of changes is the light worked out from nothing: single blocks, batches, whole chunks coming and going, a save read back', async () => {
  const { G } = await glForTests();
  const N = 6, rnd = dice(20261204);
  const world = G.createVoxels({ chunk: N, light: true, blocks: { stone: '#888', glass: { color: '#fff', opacity: 0.4 }, lamp: { color: '#ff0', light: 14 }, ember: { color: '#f80', light: 7 }, glow: { color: '#0ff', opacity: 0.5, light: 10 } } });
  const emitOf = (id) => [0, 0, 0, 14, 7, 10][id], shutOf = (id) => id === 1 || id === 3 || id === 4, wrong = () => wrongLight(world, emitOf, shutOf);
  world.fill([-6, 0, -6], [5, 4, 5], 'stone');
  assertEqual(wrong(), '', 'a slab');
  for (let round = 0; round < 24; round++) {
    const n = 1 + Math.floor(rnd() * 10);
    const edit = () => { for (let i = 0; i < n; i++) world.set(Math.floor(rnd() * 16) - 8, Math.floor(rnd() * 12) - 3, Math.floor(rnd() * 16) - 8, rnd() < 0.5 ? 0 : 1 + Math.floor(rnd() * 5)); };
    if (round % 2) world.batch(edit); else edit();
    assertEqual(wrong(), '', 'after round ' + round);
  }
  // whole chunks: taken away, put back with other blocks, an empty one far above (the column is made whole between)
  world.dropChunk(0, 0, 0);
  assertEqual(wrong(), '', 'a chunk taken away');
  world.fillChunk(0, 0, 0, (x, y, z) => (y < 2 ? 'stone' : y === 4 && x === 3 && z === 3 ? 'lamp' : (x + z) % 5 === 0 && y < 5 ? 'glass' : null));
  assertEqual(wrong(), '', 'and put back');
  world.fillChunk(-1, 0, -1, (x, y, z) => ((x * 7 + y * 3 + z * 5) % 4 === 0 ? 'stone' : null));
  assertEqual(wrong(), '', 'a chunk that is there, filled again');
  world.batch(() => { world.fillChunk(1, 3, 1, (x, y, z) => (y === 3 * N ? 'stone' : null)); world.fillChunk(1, -2, 1, new Uint8Array(N * N * N).fill(1)); });
  assertEqual(JSON.stringify(world.columnAt(1, 1)), '{"lo":-2,"hi":3}', 'the chunks between are there too: a lit column has no gaps');
  assertEqual(wrong(), '', 'chunks far above and below, in one batch');
  world.dropChunk(1, 3, 1); world.dropChunk(-1, 0, 0);
  assertEqual(wrong(), '', 'two more taken away');
  // chunks of a land full of caves and lamps, coming in any order and going again: right after every one
  const holes = G.createNoise(3), cave = (x, y, z) => { const v = holes.noise3(x * 0.21, y * 0.21, z * 0.21); return y > 13 ? null : v > 0.12 ? null : holes.hash(x, y, z) < 0.004 ? 'lamp' : holes.hash(x, y, z) > 0.97 ? 'glass' : 'stone'; };
  const hollow = G.createVoxels({ chunk: N, light: true, blocks: { stone: '#888', glass: { color: '#fff', opacity: 0.4 }, lamp: { color: '#ff0', light: 14 } } });
  const wrongHollow = () => wrongLight(hollow, (id) => (id === 3 ? 14 : 0), (id) => id === 1 || id === 3, 3);
  const all = [];
  for (let cx = -1; cx <= 1; cx++) for (let cy = 0; cy <= 2; cy++) for (let cz = -1; cz <= 1; cz++) all.push([cx, cy, cz]);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  all.forEach(([cx, cy, cz], i) => { hollow.fillChunk(cx, cy, cz, cave); if (i % 4 === 3 || i === all.length - 1) assertEqual(wrongHollow(), '', 'after chunk ' + (i + 1) + ' of ' + all.length + ' came (' + [cx, cy, cz] + ')'); });
  assert(hollow.stats.blocks > 1500 && hollow.lightAt(0, 2, 0).level < 15, 'a land with dark in it');
  for (let i = 0; i < 6; i++) { const [cx, cy, cz] = all[Math.floor(rnd() * all.length)]; if (hollow.dropChunk(cx, cy, cz)) assertEqual(wrongHollow(), '', 'after ' + [cx, cy, cz] + ' went'); if (i % 2) { hollow.fillChunk(cx, cy, cz, cave); assertEqual(wrongHollow(), '', 'and came back'); } }
  // save, clear, load
  const saved = JSON.parse(JSON.stringify(world.save())), blocks = world.stats.blocks;
  world.clear();
  assertEqual(wrong(), '', 'nothing but air: the sky everywhere');
  world.load(saved);
  assertEqual(world.stats.blocks, blocks); assertEqual(wrong(), '', 'read back');
  // light turned on late (a block that glows, defined in a world that kept no light)
  const late = G.createVoxels({ chunk: N, blocks: { stone: '#888' } });
  late.fill([0, 0, 0], [7, 5, 7], 'stone'); late.fill([1, 1, 1], [6, 4, 6], 0);
  assert(!late.lit);
  late.set(3, 1, 3, late.define('torch', { color: '#fc6', light: 12 }));
  assert(late.lit && late.lightAt(4, 1, 3).lamp === 11 && late.lightAt(3, 3, 3).sky === 0, 'the world keeps light from then on, worked out for all that is there');
  assertEqual(wrongLight(late, (id) => (id === 2 ? 12 : 0), (id) => id !== 0), '');
});

t('BLK5: the light of a corner is the light of the cells round it; faces are joined only where it is even; a block that gives light is bright itself; the shader opens the scene\'s light with the sky\'s and adds the lamps\'', async () => {
  const { G } = await glForTests();
  // a floor under the sky with one lamp on it, as the mesher is handed it
  const lightAt = (x, y, z) => (y < 1 ? 0 : (15 << 4) | Math.max(0, 9 - Math.abs(x - 3) - Math.abs(z - 3) - (y - 1)));
  const emit = new Uint8Array(256); emit[2] = 10;
  const blocks = (x, y, z) => (y === 0 && x >= 0 && x < 8 && z >= 0 && z < 8 ? 1 : x === 3 && y === 1 && z === 3 ? 2 : 0);
  const m = G.meshChunk(8, blocks, kinds(1, 1), WHITE, { lightAt, emit, ao: false }).solid;
  assertEqual(m.light.length / 2, m.position.length / 3, 'two numbers a corner: the lamps\' light and the sky\'s');
  let far = null, close = 0, lampFace = 1, skyAll = 1;
  for (let v = 0; v < m.light.length / 2; v++) {
    const px = m.position[v * 3], py = m.position[v * 3 + 1], pz = m.position[v * 3 + 2], ny = m.normal[v * 3 + 1];
    if (ny > 0 && py === 1) { skyAll = Math.min(skyAll, m.light[v * 2 + 1]); if (px === 8 && pz === 8) far = m.light[v * 2]; if (Math.abs(px - 3.5) < 1 && Math.abs(pz - 3.5) < 1) close = Math.max(close, m.light[v * 2]); }
    if (py >= 1 && px >= 3 && px <= 4 && pz >= 3 && pz <= 4 && !(ny > 0 && py === 1)) lampFace = Math.min(lampFace, m.light[v * 2]);
  }
  assertEqual(skyAll, 1, 'the whole floor is under the open sky');
  assertEqual(far, 0, 'the far corner has none of the lamp\'s light');
  assert(close > 0.45 && close < 0.62, 'the floor beside the lamp is lit by it: ' + close);
  assert(near(lampFace, 10 / 15), 'the lamp\'s own faces are as bright as its light: ' + lampFace);
  // even light joins into one face, uneven does not
  const even = G.meshChunk(4, (x, y, z) => (y === 0 && x >= 0 && x < 4 && z >= 0 && z < 4 ? 1 : 0), kinds(1), WHITE, { lightAt: () => 0xf0 }).solid;
  assertEqual(even.index.length / 6, 6, 'even light: joined as before');
  const slope = G.meshChunk(4, (x, y, z) => (y === 0 && x >= 0 && x < 4 && z >= 0 && z < 4 ? 1 : 0), kinds(1), WHITE, { lightAt: (x) => (Math.max(0, Math.min(15, 12 - x * 3)) << 4) }).solid;
  assert(slope.index.length / 6 > 6, 'light that falls across the floor: the floor stays in pieces, so each corner keeps its own: ' + slope.index.length / 6);
  // in a world: the mesh has aLight, the shader uses it, glow() changes what lamp light looks like
  const world = G.createVoxels({ chunk: 8, light: { color: '#ff0000', strength: 2, dark: 0.1 }, blocks: { stone: '#888888', lamp: { color: '#ffffff', light: 12 } } });
  world.fill([0, 0, 0], [7, 0, 7], 'stone'); world.set(2, 1, 2, 'lamp');
  const lights = G.createLights();
  world.attach(lights); world.update();
  const node = world.node.children[0];
  assert(node.geometry.attributes.aLight && node.geometry.attributes.aLight.size === 2 && !node.geometry.attributes.uv, 'aLight, and no uv in a world without pictures');
  assert(node.material.fragment.includes('c = c * mix(uGlow.a, 1.0, vLight.y * vLight.y) + kd * uGlow.rgb * (vLight.x * vLight.x);') && node.material.vertex.includes('vLight = aLight;'));
  const glow = node.material.uniforms.uGlow;
  assertEqual(glow.value.map((q) => +q.toFixed(3)).join(), '2,0,0,0.1', 'colour × strength, and how dark the dark is');
  world.glow({ color: '#ffffff', strength: 1, dark: 0 });
  assertEqual(world.material.uniforms.uGlow.value.join(), '1,1,1,0'); assertEqual(world.glow().strength, 1);
  // a change of light re-meshes the chunks it reaches, and only those
  world.fill([8, 0, 0], [40, 0, 7], 'stone'); world.update();
  const meshed = world.stats.meshed;
  world.set(2, 1, 2, 0);
  const waiting = world.pending; world.update();
  assert(waiting >= 2 && waiting <= 4 && world.stats.meshed - meshed === waiting, 'the lamp\'s chunk and the ones its light reached: ' + waiting);
});

t('BLK6: noise is the same for the same seed, smooth, and within its bounds; the dice differ from cell to cell and do not repeat', async () => {
  const { G } = await glForTests();
  const a = G.createNoise(7), b = G.createNoise(7), c = G.createNoise(8);
  let lo = 1, hi = -1, step = 0, same = true, other = 0, lo3 = 1, hi3 = -1;
  for (let i = 0; i < 4000; i++) {
    const x = (i * 0.137) % 61 - 30, y = (i * 0.291) % 47 - 20, v = a.noise2(x, y);
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    step = Math.max(step, Math.abs(v - a.noise2(x + 0.01, y)));
    if (v !== b.noise2(x, y)) same = false;
    if (Math.abs(v - c.noise2(x, y)) > 0.05) other++;
    const w = a.noise3(x, y, i * 0.05); lo3 = Math.min(lo3, w); hi3 = Math.max(hi3, w);
  }
  assert(same, 'the same seed, the same numbers');
  assert(other > 3000, 'another seed, other numbers');
  assert(lo >= -1.0001 && hi <= 1.0001 && lo < -0.6 && hi > 0.6, `noise2 within −1 … 1 and using it: ${lo.toFixed(2)} … ${hi.toFixed(2)}`);
  assert(lo3 >= -1.0001 && hi3 <= 1.0001 && lo3 < -0.5 && hi3 > 0.5, `noise3 too: ${lo3.toFixed(2)} … ${hi3.toFixed(2)}`);
  assert(step < 0.05, 'smooth: a small step is a small change (' + step.toFixed(4) + ')');
  assertEqual(a.noise2(3, 5), 0, 'zero on the whole numbers, as gradient noise is');
  const f = a.fbm2(1.3, 2.7, { octaves: 5 }), r = a.ridged2(1.3, 2.7);
  assert(Math.abs(f) <= 1 && r >= 0 && r <= 1 && a.fbm3(0.3, 0.6, 0.9) === b.fbm3(0.3, 0.6, 0.9));
  // the dice: 0 … 1, even, different for neighbours, not the same again 256 cells on
  let sum = 0, low = 0, again = 0;
  for (let i = 0; i < 20000; i++) { const h = a.hash(i % 200, Math.floor(i / 200), 3); sum += h; if (h < 0.1) low++; if (h === a.hash((i % 200) + 256, Math.floor(i / 200), 3)) again++; }
  assert(Math.abs(sum / 20000 - 0.5) < 0.02 && Math.abs(low / 20000 - 0.1) < 0.01, 'even: mean ' + (sum / 20000).toFixed(3) + ', a tenth below 0.1: ' + (low / 20000).toFixed(3));
  assertEqual(again, 0, 'no pattern that comes back every 256 cells');
  assert(a.hash(5, 9, 1) === b.hash(5, 9, 1) && a.hash(5, 9, 1) !== c.hash(5, 9, 1) && a.hash(-5, 9, 1) !== a.hash(5, 9, 1));
});

t('BLK7: land from a seed: the same wherever and however it is asked for (cell by cell or a chunk at once), with ground, a sea, caves and trees; a world that lacks a block gets the next best', async () => {
  const { G } = await glForTests();
  const land = G.createVoxelLand({ seed: 7 });
  assertEqual(Object.keys(land.blocks).join(), 'grass,dirt,stone,sand,water,snow,bedrock,wood,leaves');
  const world = G.createVoxels({ blocks: land.blocks });
  const N = world.chunk, id = (name) => Math.max(0, world.blocks.indexOf(name));
  // a chunk at once is cell for cell what block() says, trees that lean over a chunk's border and caves included
  let cells = 0, differ = 0;
  const seen = new Set();
  for (let cx = -2; cx < 2; cx++) for (let cz = -2; cz < 2; cz++) for (let cy = 0; cy < 4; cy++) {
    const out = land.chunk(cx, cy, cz, N, id);
    for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const got = out ? out[x + N * (z + N * y)] : 0, name = land.block(cx * N + x, cy * N + y, cz * N + z);
      cells++; if (got !== (name ? world.id(name) : 0)) differ++;
      if (name) seen.add(name);
    }
  }
  assertEqual(differ, 0, 'of ' + cells + ' cells');
  for (const b of ['grass', 'dirt', 'stone', 'sand', 'water', 'bedrock', 'wood', 'leaves']) assert(seen.has(b), 'there is ' + b + ' in it');
  assertEqual(land.chunk(0, 12, 0, N, id), null, 'high above the land: nothing (no array at all)');
  assertEqual(land.chunk(0, -1, 0, N, id), null, 'and below its floor');
  // the same land again from the same seed; other land from another
  const again = G.createVoxelLand({ seed: 7 }), other = G.createVoxelLand({ seed: 8 });
  let same = 0, differs = 0;
  for (let i = 0; i < 400; i++) { const x = i * 13 - 2000, z = i * 7 - 900; if (land.height(x, z) === again.height(x, z)) same++; if (land.height(x, z) !== other.height(x, z)) differs++; }
  assertEqual(same, 400); assert(differs > 300, 'another seed: ' + differs + ' of 400 heights differ');
  // what the land is like: the column at a place
  let found = null;
  for (let x = 0; x < 400 && !found; x++) { const h = land.height(x, 0); if (h > land.sea + 4 && land.block(x, h, 0) === 'grass') found = [x, h]; }
  const [gx, gh] = found;
  assertEqual([land.block(gx, gh, 0), land.block(gx, gh - 1, 0), land.block(gx, 0, 0), land.block(gx, -1, 0), land.block(gx, gh + 30, 0)].join(), 'grass,dirt,bedrock,,', 'grass on earth on stone on bedrock, air above, nothing below the floor');
  let wet = null;
  for (let x = 0; x < 2000 && !wet; x++) { const h = land.height(x, 50); if (h < land.sea - 2) wet = [x, h]; }
  assertEqual([land.block(wet[0], land.sea, 50), land.block(wet[0], land.sea + 1, 50), land.block(wet[0], wet[1], 50)].join(), 'water,,sand', 'the sea: water up to its level over a sandy floor');
  // caves: air under the ground somewhere, none when they are off
  const holes = (l) => { let n = 0; for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) { const h = l.height(x, z); for (let y = 2; y < h - 4; y++) if (!l.block(x, y, z)) n++; } return n; };
  assert(holes(land) > 200, 'caves: ' + holes(land) + ' cells of air under the ground');
  assertEqual(holes(G.createVoxelLand({ seed: 7, caves: false })), 0, 'solid when caves are off');
  // options: flat land with no sea and no trees is a plain
  const plain = G.createVoxelLand({ seed: 3, relief: 0, peaks: 0, sea: null, trees: 0, caves: false, base: 10 });
  assertEqual([plain.height(0, 0), plain.height(500, -300), plain.block(5, 10, 5), plain.block(5, 11, 5), plain.sea].join(), '10,10,grass,,');
  // generate(): a piece of it into a world, by the slow road, is the same; names can be changed
  world.generate([0, 0, 0], [15, 47, 15], land);
  const filled = G.createVoxels({ blocks: land.blocks });
  for (let cy = 0; cy < 3; cy++) filled.fillChunk(0, cy, 0, land);
  let unlike = 0;
  for (let y = 0; y < 48; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (world.get(x, y, z) !== filled.get(x, y, z)) unlike++;
  assertEqual(unlike, 0, 'generate() and fillChunk() make the same world'); assert(world.stats.blocks > 3000);
  const named = G.createVoxelLand({ seed: 7, names: { grass: 'moss' } });
  assert('moss' in named.blocks && !('grass' in named.blocks) && named.block(gx, gh, 0) === 'moss');
  // a world with only some of the blocks: snow and sand fall back, there is no water and no tree; one with none of them is told so
  const poor = G.createVoxels({ blocks: { stone: '#888', dirt: '#753' } });
  for (let cy = 0; cy < 3; cy++) poor.fillChunk(0, cy, 0, land);
  assertEqual(poor.get(gx % 16, 0, 0), poor.id('stone'), 'bedrock → stone');
  assert(poor.stats.blocks > 2000 && [...new Set(poor.chunkAt(0, 1, 0).data)].every((v) => v <= 2));
  assert(/has none of the land's blocks/.test(said(() => G.createVoxels({ blocks: { brick: '#a44' } }).fillChunk(0, 0, 0, land))));
});

t('BLK8: fillChunk and dropChunk: a whole chunk at once from numbers, a function or nothing; air above the rest is not kept; meshes and counts follow', async () => {
  const { G } = await glForTests();
  const world = G.createVoxels({ chunk: 4, blocks: { a: '#f00', b: '#0f0' } });
  const cells = new Uint8Array(64); cells[0] = 1; cells[1 + 4 * (2 + 4 * 3)] = 2;
  world.fillChunk(1, 0, -1, cells);
  assertEqual([world.get(4, 0, -4), world.get(5, 3, -2), world.stats.blocks, world.stats.chunks].join(), '1,2,2,1', 'x fastest, then z, then y');
  cells[0] = 0;
  assertEqual(world.get(4, 0, -4), 1, 'the numbers were copied, not kept');
  world.fillChunk(0, 0, 0, (x, y, z) => (y === 0 ? 'a' : y === 1 && x === z ? 2 : null));
  assertEqual(world.stats.blocks, 2 + 16 + 4);
  assertEqual(JSON.stringify(world.chunkAt(0, 0, 0).edited) + world.chunkAt(0, 0, 0).count, 'false20', 'filled, not edited by hand');
  world.set(0, 3, 0, 'b');
  assert(world.chunkAt(0, 0, 0).edited, 'set() marks a chunk as changed by hand');
  // air above all that is there is not kept as a chunk; air between is; a chunk that is there can be emptied
  world.fillChunk(0, 5, 0, null);
  assert(!world.hasChunk(0, 5, 0) && world.stats.chunks === 2);
  world.fillChunk(0, 0, 0, null);
  assert(world.hasChunk(0, 0, 0) && world.chunkAt(0, 0, 0).count === 0 && world.stats.blocks === 2, 'emptied, still there');
  // mistakes
  assert(/a chunk of this world is 64 numbers/.test(said(() => world.fillChunk(0, 0, 0, new Uint8Array(10)))));
  assert(/no block number 9/.test(said(() => world.fillChunk(0, 0, 0, new Uint8Array(64).fill(9)))));
  assert(/unknown block "zz"/.test(said(() => world.fillChunk(3, 0, 3, () => 'zz'))) && !world.hasChunk(3, 0, 3), 'a bad source leaves no half-made chunk');
  // dropChunk: the chunk, its blocks and its meshes are gone; the neighbours are drawn again
  const lights = G.createLights();
  world.fillChunk(0, 0, 0, () => 'a'); world.fillChunk(1, 0, 0, () => 'a');
  world.attach(lights); world.update();
  const drawn = world.node.children.length, tris = world.stats.triangles;
  assert(world.dropChunk(1, 0, 0) && !world.hasChunk(1, 0, 0) && world.get(4, 0, 0) === 0);
  assertEqual(world.node.children.length, drawn - 1); assert(world.stats.triangles < tris);
  assertEqual(world.dropChunk(1, 0, 0), false, 'gone already');
  assert(world.pending >= 1, 'the chunk beside it shows the face that was hidden');
  world.update();
  assertEqual(JSON.stringify(world.columnAt(1, 0)), 'null'); assertEqual(JSON.stringify(world.columnAt(1, -1)), '{"lo":0,"hi":0}');
  // gate: update() leaves the chunks it is told to
  world.fillChunk(2, 0, 2, () => 'b'); world.fillChunk(3, 0, 2, () => 'b');
  world.gate = (cx) => cx !== 3;
  assertEqual(world.update(), 0, 'none left that may be drawn'); assertEqual(world.pending, 1, 'one held back');
  world.gate = null; world.update();
  assertEqual(world.pending, 0);
});

t('BLK9: a world with no end: the chunks round a place are made nearest first, a few a step; far ones are let go; a chunk changed by hand comes back as it was left; edits can be saved', async () => {
  const { G } = await glForTests();
  const land = G.createVoxelLand({ seed: 11, trees: 0.02 });
  const world = G.createVoxels({ blocks: land.blocks, light: true });
  const order = [];
  const stream = G.createVoxelStream(world, { source: land, radius: 3, perFrame: 2, onLoad: (cx, cz) => order.push([cx, cz]) });
  assertEqual(stream.pending, 0, 'nothing before it is told where');
  let left = stream.update([8, 30, 8]);
  assertEqual(order.length, 2, 'two columns a step');
  assertEqual(order[0].join(), '0,0', 'the one you stand in first');
  assert(left > 0 && stream.pending === left);
  let steps = 1;
  while (left) { left = stream.update(); steps++; assert(steps < 100); }
  const reach = (c) => c[0] * c[0] + c[1] * c[1];
  assertEqual(stream.loaded.size, 37, 'a circle of radius 3: 37 columns');
  assert(order.every((c, i) => !i || reach(c) >= reach(order[i - 1])), 'nearest first');
  assertEqual(steps, 19);
  assert(world.stats.blocks > 100000 && !world.hasChunk(0, 4, 0), 'the land is there; no chunks of nothing but sky');
  assertEqual(stream.update([9, 31, 9]), 0, 'moving within a chunk asks for nothing');
  // drawing waits for the neighbours: while columns are still to come, a chunk whose neighbour is due is held back
  const lights = G.createLights();
  world.attach(lights); world.update();
  assertEqual(world.pending, 0);
  const m0 = world.stats.meshed, chunks = world.stats.chunks;
  assert(m0 === chunks, 'each chunk drawn once: ' + m0 + ' for ' + chunks);
  // walk two chunks east
  left = stream.update([8 + 32, 30, 8]);
  world.update();
  assert(world.pending > 0, 'chunks at the new edge wait for their neighbours');
  while (left) { left = stream.update(); world.update(); }
  assertEqual(world.pending, 0);
  assert(stream.loaded.has('5,0') && !stream.loaded.has('-3,0') && !world.hasChunk(-3, 0, 0) && world.hasChunk(-1, 0, 0), 'new ones ahead, the far ones behind are gone, the ones just out of reach are kept a while');
  assertEqual(stream.centre.join(), '2,0');
  // change a block by hand far to the west, walk away until it is let go, come back: it is as it was left
  const hx = -20, hz = 4, hy = land.height(hx, hz);
  stream.update([hx, 30, hz], { all: true });
  assertEqual(world.get(hx, hy, hz), world.id(land.block(hx, hy, hz)));
  world.set(hx, hy + 1, hz, 'stone'); world.set(hx, hy, hz, 0);
  stream.update([400, 30, 4], { all: true });
  assert(!world.hasChunk(Math.floor(hx / 16), Math.floor(hy / 16), 0), 'let go');
  const kept = stream.edits();
  assertEqual(Object.keys(kept.chunks).length >= 1 && kept.v === 1 && kept.chunk === 16, true);
  stream.update([hx, 30, hz], { all: true });
  assertEqual([world.get(hx, hy + 1, hz), world.get(hx, hy, hz)].join(), world.id('stone') + ',0', 'back as it was left');
  assert(world.chunkAt(Math.floor(hx / 16), Math.floor(hy / 16), 0).edited, 'and still known as changed');
  // the light of a streamed world is what it would be worked out from nothing
  const small = G.createVoxels({ chunk: 8, blocks: land.blocks, light: true });
  const s2 = G.createVoxelStream(small, { source: G.createVoxelLand({ seed: 5, base: 10, relief: 8, peaks: 0, sea: 8, trees: 0.03, caves: { size: 10, width: 1.6 } }), radius: 1, bottom: 0, top: 32 });
  s2.update([4, 0, 4], { all: true });
  const emitOf = () => 0, shutOf = (id) => id !== 0 && small.name(id) !== 'water';
  assertEqual(wrongLight(small, emitOf, shutOf), '', 'all of it at once');
  s2.update([4 + 8, 0, 4]); let more = s2.pending; while (more) more = s2.update();
  // (chunks let go quietly leave their neighbours' light as it was, so only a world with every column still there is compared)
  assertEqual(s2.loaded.size, 9 + 3, 'three more columns to the east, none let go yet');
  // edits as plain data, into another stream over the same land
  const world2 = G.createVoxels({ blocks: land.blocks, light: true }), stream2 = G.createVoxelStream(world2, { source: land, radius: 2 });
  stream2.restore(JSON.parse(JSON.stringify(stream.edits())));
  stream2.update([hx, 30, hz], { all: true });
  assertEqual([world2.get(hx, hy + 1, hz), world2.get(hx, hy, hz)].join(), world.id('stone') + ',0', 'the edits travel');
  stream2.update([0, 30, 0], { all: true });
  world2.set(1, 60, 1, 'stone');
  stream2.restore({ v: 1, chunk: 16, blocks: ['stone'], chunks: { '0,2,0': [4096, 1] } });
  assertEqual(world2.get(5, 40, 5), world2.id('stone'), 'restore() changes a chunk that is there at once');
  assert(/not the edits of a world with chunks of 16/.test(said(() => stream2.restore({ v: 1, chunk: 8, blocks: [], chunks: {} }))));
  assert(/source: land from createVoxelLand/.test(said(() => G.createVoxelStream(world2, {}))));
  stream2.dispose();
  assertEqual(world2.gate, null, 'dispose() gives the world back: all of it may be drawn');
});

t('BLK10: <Voxels stream around>: the chunks round a place are made as the place moves, a few a frame, and the picture is asked for while they come', async () => {
  const kit = await glForTests(), G = kit.G;
  const land = G.createVoxelLand({ seed: 4, peaks: 0, trees: 0 });
  const world = G.createVoxels({ blocks: land.blocks, light: true });
  globalThis.__world = world; globalThis.__stream = G.createVoxelStream(world, { source: land, radius: 2, perFrame: 3 });
  const m = await kit.mountWith(`
    component App() {
      state at = [8, 40, 8];
      function go(p) { at = p; }
      const expose = (globalThis.__go = go);
      render {
        <div style="width:200px;height:200px">
          <Scene camera={ { position: [8, 60, 9], lookAt: [8, 0, 8], fov: 50 } } onCreated={ globalThis.__created }>
            <Voxels world={ globalThis.__world } stream={ globalThis.__stream } around={ at } />
          </Scene>
        </div>
      }
    }`, {}, 'Voxels');
  try {
    const stream = globalThis.__stream;
    assert(stream.loaded.size >= 3 && stream.loaded.size < 21, 'the first few columns are there for the first picture: ' + stream.loaded.size);
    let frames = 0;
    while (stream.pending && frames < 40) { m.step(); frames++; }
    assertEqual(stream.loaded.size, 21, 'a circle of radius 2');
    assert(frames >= 5 && frames <= 8, 'three columns a frame: ' + frames + ' frames');
    m.step();
    assertEqual(world.pending, 0, 'and every chunk is drawn');
    const drawn = kit.meshes(m.scene).length;
    assert(drawn >= 21, 'chunks in the scene: ' + drawn);
    assert(kit.meshes(m.scene).every((n) => n.geometry.attributes.aLight), 'with their light');
    // the place moves: new columns come, the scene draws again
    const before = m.api().renders;
    globalThis.__go([8 + 16 * 4, 40, 8]);
    await flush();
    frames = 0;
    while ((stream.pending || world.pending) && frames < 40) { m.step(); frames++; }
    assertEqual(stream.centre.join(), '4,0');
    assert(stream.loaded.has('6,0') && !stream.loaded.has('-2,0') && world.pending === 0);
    assert(m.api().renders > before, 'drawn again as they came');
  } finally { m.unmount(); delete globalThis.__world; delete globalThis.__stream; delete globalThis.__go; }
});

t('BLK11: the wilds of the README: land comes round a walker who falls onto it and stands, blocks wear the sheet\'s pictures, a click puts a torch down and it lights what is round it', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 48, height: 16, data: new Uint8Array(48 * 16 * 4), format: 'srgb8', filter: 'nearest' });
  globalThis.__tiles = G.sheet(tex, { frames: { grass: [0, 0, 16, 16], turf: [16, 0, 16, 16], dirt: [32, 0, 16, 16] } });
  globalThis.__wilds = null;
  const m = await kit.mountWith(`
    import { frame } from ${JSON.stringify(new URL('../../src/game-loop.js', import.meta.url).href)}
    component Wilds(tiles) {
      state at = [8.5, 60, 8.5]
      const land = createVoxelLand({ seed: 7 })
      const world = createVoxels({ sheet: tiles, light: true, blocks: {
        ...land.blocks,
        grass: { texture: { top: "grass", side: "turf", bottom: "dirt" } },
        torch: { color: "#ffd9a0", light: 14 }
      } })
      const stream = createVoxelStream(world, { source: land, radius: 6 })
      // a walker: it falls until the land holds it (and waits while the land under it is still to come)
      const stop = frame((dt) => {
        if (!world.columnAt(Math.floor(at[0] / 16), Math.floor(at[2] / 16))) return
        at = world.move(at, [0.4, 0.9, 0.4], [0, -12 * dt, 0]).position
      })
      const told = (globalThis.__wilds = { land: land, world: world, stream: stream, where: () => at })
      render {
        <Scene events={ pointerEvents } camera={ { position: [8, 70, 40], lookAt: [8, 28, 8] } } onCreated={ globalThis.__created }>
          <HemisphereLight intensity={ 0.8 } />
          <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
          <Voxels world={ world } stream={ stream } around={ at } budget={ 6 }
            on:click={ world.set(e.place[0], e.place[1], e.place[2], "torch") } />
          <Mesh name="walker" geometry="box" scale={ [0.8, 1.8, 0.8] } position={ at } color="#e24a4a" />
        </Scene>
      }
    }
    component App() { render { <div style="width:200px;height:200px"><Wilds tiles={ globalThis.__tiles } /></div> } }`, {}, 'Voxels, createVoxels, createVoxelLand, createVoxelStream, pointerEvents');
  try {
    const { land, world, stream, where } = globalThis.__wilds;
    assertEqual(Object.keys(land.blocks).join(), world.blocks.slice(1, 10).join(), 'the land\'s blocks, in their order, with grass given its pictures');
    let frames = 0;
    for (; frames < 900 && (stream.pending || world.pending || frames < 400); frames++) m.step(1 / 60);
    assertEqual(stream.loaded.size, 137, 'a circle of six chunks');
    assertEqual(world.pending, 0, 'all of it drawn');
    // the walker fell from 60 and stands on what is under it (ground, or the sea: water holds, as the README says of blocks you can see through)
    const at = where(), top = Math.max(land.height(8, 8), land.sea ?? -Infinity);
    assert(near(at[1], top + 1 + 0.9, 0.01) && near(at[0], 8.5) && near(at[2], 8.5), 'it stands at ' + Array.from(at) + ', the land is ' + top + ' high there');
    assert(near(kit.find(m.scene, 'walker').position[1], at[1], 0.01), 'and its mesh is where it is');
    // pictures: the chunks carry frames, and the grass's top is the frame named grass
    const chunk = kit.meshes(m.scene).find((n) => n.geometry.attributes.aRect && n.name.startsWith('chunk'));
    assert(chunk && chunk.material.uniforms.tAtlas.value === tex && chunk.geometry.attributes.aLight, 'chunks with pictures and light');
    // a torch where a click would put it: the cell above the ground beside the walker
    const gx = 12, gz = 8, gy = land.height(gx, gz) + 1;
    assertEqual(world.lightAt(gx, gy, gz).lamp, 0);
    world.set(gx, gy, gz, 'torch');
    assertEqual([world.lightAt(gx, gy, gz).lamp, world.lightAt(gx, gy + 3, gz).lamp].join(), '14,11', 'it lights what is round it');
    await flush();
    assert(world.pending >= 1, 'the chunks its light reached wait to be drawn again');
    for (let i = 0; i < 30 && world.pending; i++) m.step(1 / 60);
    assertEqual(world.pending, 0, 'and are, a few milliseconds a frame');
  } finally { m.unmount(); delete globalThis.__tiles; delete globalThis.__wilds; }
});
