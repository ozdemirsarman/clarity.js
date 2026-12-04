/**
 * 1.17 in @clarity-js/gl: land from a height map. Heights from a picture's pixels, a function or a table;
 * the surface a foot stands on; chunks drawn finer near the eye; the ground's layers by height and
 * steepness or by a painted picture; a ray that meets the ground; brushes that dig and build; places
 * scattered on it; the land as triangles for physics and for finding a way. No GPU is needed for any
 * of it; the same on a real GPU is in tests/e2e.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const said = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };
const pixels = (width, height, fn) => { const data = new Uint8ClampedArray(width * height * 4); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(fn(x, y), (y * width + x) * 4); return { width, height, data }; };

t('LAND1: a picture\'s pixels as heights: how bright, one channel, sixteen bits in two channels, the two encodings of map services; softening takes the steps out', async () => {
  const { G } = await glForTests();
  const p = pixels(3, 2, (x, y) => [x * 100, y * 200, 50, 255]);
  const luma = G.heightsFromPixels(p);
  assertEqual([luma.width, luma.height, luma.data.length].join(), '3,2,6');
  assert(luma.data instanceof Float32Array && near(luma.data[0], 0.0722 * 50 / 255) && near(luma.data[4], (0.2126 * 100 + 0.7152 * 200 + 0.0722 * 50) / 255), 'how bright each pixel is, the first row first');
  assertEqual(Array.from(G.heightsFromPixels(p, { channel: 'r' }).data).map((v) => Math.round(v * 255)).join(), '0,100,200,0,100,200');
  assertEqual(Array.from(G.heightsFromPixels(p, { channel: 'g' }).data).map((v) => Math.round(v * 255)).join(), '0,0,0,200,200,200');
  // sixteen bits: red is the coarse part, green the fine
  const fine = G.heightsFromPixels(pixels(2, 2, (x, y) => [x ? 255 : 1, y ? 255 : 2, 0, 255]), { encoding: 'rg16' });
  assert(near(fine.data[0], 258 / 65535, 1e-7) && near(fine.data[3], 1, 1e-7));
  // metres above the sea, as map tiles carry them
  const zero = G.heightsFromPixels(pixels(2, 2, () => [128, 0, 0, 255]), { encoding: 'terrarium' }), peak = G.heightsFromPixels(pixels(2, 2, () => [134, 208, 128, 255]), { encoding: 'terrarium' });
  assertEqual(zero.data[0], 0); assertEqual(peak.data[0], 134 * 256 + 208 + 0.5 - 32768);
  assert(near(G.heightsFromPixels(pixels(2, 2, () => [1, 134, 160, 255]), { encoding: 'terrain-rgb' }).data[0], -10000 + (65536 + 134 * 256 + 160) * 0.1, 0.01), 'terrain-rgb');
  // an eight-bit ramp has steps; softened, a step is spread over its neighbours
  const stepped = pixels(16, 16, (x) => [x < 8 ? 100 : 101, 0, 0, 255]);
  const hard = G.heightsFromPixels(stepped, { channel: 'r' }).data, soft = G.heightsFromPixels(stepped, { channel: 'r', smooth: 2 }).data;
  const jump = (h) => Math.max(...Array.from({ length: 15 }, (_, x) => Math.abs(h[8 * 16 + x + 1] - h[8 * 16 + x])));
  assert(near(jump(hard), 1 / 255, 1e-6) && jump(soft) < 0.5 / 255, 'the largest step: ' + (jump(hard) * 255).toFixed(2) + ' → ' + (jump(soft) * 255).toFixed(2) + ' of 255');
  assert(near(soft[0], 100 / 255, 1e-6) && near(soft[15], 101 / 255, 1e-6), 'far from the step nothing moved');
  assert(/four bytes for every pixel/.test(said(() => G.heightsFromPixels({ width: 4, height: 4, data: new Uint8Array(3) }))));
  assert(/encoding "x"/.test(said(() => G.heightsFromPixels(p, { encoding: 'x' }))) && /channel "q"/.test(said(() => G.heightsFromPixels(p, { channel: 'q' }))));
});

t('LAND2: land from a table, a picture\'s heights or a function: its first row is the far side; heightAt is the surface to the triangle, normalAt and slopeAt the way it faces', async () => {
  const { G } = await glForTests();
  // 3 columns × 2 rows, 4 wide and 2 deep: the far row (z = −1) first
  const land = G.createTerrain({ heights: [0, 1, 2, 10, 11, 12], columns: 3, rows: 2, size: [4, 2] });
  assertEqual([land.columns, land.rows, land.size.join('×'), land.cell.join('×'), land.min, land.max].join(), '3,2,4×2,2×2,0,12');
  assertEqual([land.heightAt(-2, -1), land.heightAt(0, -1), land.heightAt(2, -1), land.heightAt(-2, 1), land.heightAt(2, 1)].join(), '0,1,2,10,12', 'the samples are at the corners: x across, the first row at −z');
  assert(near(land.heightAt(-1, -1), 0.5) && near(land.heightAt(0, 0), 6) && near(land.heightAt(1.5, 0.5), 1.75 + 7.5), 'between them: ' + land.heightAt(1.5, 0.5));
  assertEqual([land.heightAt(-50, -50), land.heightAt(50, 50)].join(), '0,12', 'beyond the edge: the edge\'s height');
  assert(land.inside(2, 1) && land.inside(-2, -1) && !land.inside(2.01, 0) && !land.inside(0, -1.01));
  assertEqual(land.sample(0, 1).join(), '1,1'); assertEqual(land.place(2, 0).join(), '2,2,-1');
  // heights × height + offset; a square table needs no counts
  const scaled = G.createTerrain({ heights: new Float32Array([0, 0.5, 1, 1]), size: 10, height: 40, offset: -5 });
  assertEqual([scaled.columns, scaled.rows, scaled.heightAt(-5, -5), scaled.heightAt(5, -5), scaled.heightAt(5, 5)].join(), '2,2,-5,15,35');
  // what loadHeights() gives
  const pictured = G.createTerrain({ heights: G.heightsFromPixels(pixels(4, 3, (x, y) => [y * 100, 0, 0, 255]), { channel: 'r' }), size: [30, 20], height: 255 });
  assertEqual([pictured.columns, pictured.rows].join(), '4,3'); assert(near(pictured.heightAt(0, 10), 200, 1e-3) && near(pictured.heightAt(0, 0), 100, 1e-3));
  // a function, asked at every sample: a ramp that rises 1 for every 1 along x
  const ramp = G.createTerrain({ heights: (x) => x, columns: 9, rows: 5, size: [16, 8] });
  assert(near(ramp.heightAt(3.3, 1.1), 3.3) && near(ramp.heightAt(-8, 0), -8));
  const n = ramp.normalAt(1, 0);
  assert(near(n[0], -Math.SQRT1_2) && near(n[1], Math.SQRT1_2) && near(n[2], 0), 'a ramp at 45° faces up and back: ' + n);
  assert(near(ramp.slopeAt(1, 0), 45, 1e-3) && near(G.createTerrain({ heights: () => 3, columns: 4, size: 8 }).slopeAt(0, 0), 0));
  const into = [9, 9, 9]; assert(ramp.normalAt(0, 0, into) === into && near(Math.hypot(...into), 1), 'into a list of your own, a unit long');
  assertEqual(G.createTerrain({ heights: () => 0, size: 64 }).columns, 257, 'a function is asked 257 × 257 times unless told');
  // mistakes are said
  assert(/7 heights are not 3 columns × 2 rows/.test(said(() => G.createTerrain({ heights: [1, 2, 3, 4, 5, 6, 7], columns: 3, rows: 2 }))));
  assert(/heights: numbers/.test(said(() => G.createTerrain({}))) && /size: how wide/.test(said(() => G.createTerrain({ heights: [0, 0, 0, 0], size: 0 }))));
});

t('LAND3: the land is chunks, each drawn at the level its distance asks for: fewer corners far away, a skirt round every chunk, all of it facing the right way; the surface itself does not change with the level', async () => {
  const { G } = await glForTests();
  const wave = (x, z) => 6 * Math.sin(x / 9) * Math.cos(z / 7);
  const land = G.createTerrain({ heights: wave, columns: 65, size: 128, chunk: 16, lod: { levels: 3, distance: 40, ratio: 2 } });
  assertEqual([land.stats.chunks, land.levels, land.node.children.length, land.chunk].join(), '16,3,16,16');
  assert(land.node.children.every((n) => !n.geometry), 'nothing is made before it is to be drawn');
  const lights = G.createLights();
  land.attach(lights);
  assert(land.update({ position: [-56, 10, -56] }), 'the first update makes the meshes');
  const by = (cx, cz) => land.node.children.find((n) => n.name === 'land ' + cx + ',' + cz);
  assertEqual([by(0, 0).chunk.level, by(1, 0).chunk.level, by(2, 0).chunk.level, by(3, 3).chunk.level].join(), '0,0,1,2', 'the level of a chunk by how far its box is from the eye');
  assertEqual(land.stats.levels.join(), '4,5,7', 'so many chunks at each level'); assertEqual(land.stats.built, 16);
  // a level's mesh: (16 / 2^level + 1)² corners and a ring of as many again as its edge has
  for (const [node, side] of [[by(0, 0), 17], [by(2, 0), 9], [by(3, 3), 5]]) {
    const g = node.geometry, ring = 4 * (side - 1);
    assertEqual(g.attributes.position.data.length / 3, side * side + ring, 'corners of a chunk ' + side + ' samples wide');
    assertEqual(g.index.data.length / 3, (side - 1) * (side - 1) * 2 + ring * 2, 'its triangles');
    assert(g.attributes.uv.size === 2 && g.attributes.normal.data.length === g.attributes.position.data.length);
    // the top: every triangle faces up. The skirt: every triangle stands upright and faces away from the chunk's middle
    const P = g.attributes.position.data, I = g.index.data, top = (side - 1) * (side - 1) * 6, mid = [(node.chunk.c0 + node.chunk.c1) / 2 * 2 - 64, (node.chunk.r0 + node.chunk.r1) / 2 * 2 - 64];
    let down = 0, inward = 0, shallow = 0;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nrm = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (i < top) { if (nrm[1] <= 0) down++; } else { if (Math.abs(nrm[1]) > 1e-6) shallow++; if (nrm[0] * ((a[0] + b[0] + c[0]) / 3 - mid[0]) + nrm[2] * ((a[2] + b[2] + c[2]) / 3 - mid[1]) <= 0) inward++; }
    }
    assertEqual([down, shallow, inward].join(), '0,0,0', 'which way the triangles of a chunk at level ' + node.chunk.level + ' face');
    // its corners are samples of the land, exactly; the skirt hangs below the edge by more at a coarser level
    let off = 0, hang = 0;
    for (let k = 0; k < side * side; k++) off = Math.max(off, Math.abs(P[k * 3 + 1] - land.heightAt(P[k * 3], P[k * 3 + 2])));
    for (let k = side * side; k < P.length / 3; k++) hang = Math.max(hang, land.heightAt(P[k * 3], P[k * 3 + 2]) - P[k * 3 + 1]);
    assert(off < 1e-5 && near(hang, 3 * (1 << node.chunk.level), 1e-4), 'corners on the land, the skirt ' + hang + ' below');
  }
  // two neighbours at the same level share the corners of their edge, to the bit: no gap
  const edge = (node, x) => { const P = node.geometry.attributes.position.data, out = []; for (let k = 0; k < 17 * 17; k++) if (P[k * 3] === x) out.push(P[k * 3 + 1] + '@' + P[k * 3 + 2]); return out.sort().join(); };
  assertEqual(edge(by(0, 0), -32), edge(by(1, 0), -32)); assert(edge(by(0, 0), -32).split(',').length === 17);
  // the light a corner gets is the land's own there, whatever the level (taken from the finest samples)
  const g2 = by(3, 3).geometry, P2 = g2.attributes.position.data, N2 = g2.attributes.normal.data;
  for (const k of [0, 7, 12, 24]) { const n = land.normalAt(P2[k * 3], P2[k * 3 + 2]); assert(near(N2[k * 3], n[0], 1e-5) && near(N2[k * 3 + 1], n[1], 1e-5) && near(N2[k * 3 + 2], n[2], 1e-5), 'the normal of corner ' + k); }
  // the eye moves: chunks change level, and one that is kept is not made again; near a boundary nothing flickers
  assert(!land.update({ position: [-56, 10, -56] }), 'nothing to do when the eye has not moved');
  assert(land.update({ position: [56, 10, 56] }));
  assertEqual([by(0, 0).chunk.level, by(3, 3).chunk.level].join(), '2,0', 'the other corner is the near one now');
  const built = land.stats.built;
  assert(built > 16 && built <= 32, 'the levels that were new were made: ' + built);
  land.update({ position: [-56, 10, -56] });
  assertEqual(land.stats.built, built, 'a level made once is kept: coming back makes nothing');
  assertEqual(land.stats.levels.join(), '4,5,7');
  const d0 = by(2, 0).chunk.level;
  land.update({ position: [-56 + 1.5, 10, -56] });
  assertEqual(by(2, 0).chunk.level, d0, 'a small step at a boundary changes nothing');
  // a camera, or its place; a land that was moved is measured in its own space
  land.node.position = [1000, 0, 0]; land.node.updateWorld(null);
  land.update([1000 - 56, 10, -56]);
  assertEqual(by(0, 0).chunk.level + ',' + by(3, 3).chunk.level, '0,2');
  // lod: false is all of it at its finest; a land whose samples do not fill whole chunks has smaller ones at its far edges
  const flat = G.createTerrain({ heights: wave, columns: 41, rows: 20, size: [80, 38], chunk: 16, lod: false });
  flat.attach(lights); flat.update({ position: [0, 500, 0] });
  assertEqual([flat.levels, flat.stats.chunks, flat.stats.levels.join()].join(' '), '1 6 6');
  const last = flat.node.children[5].chunk;
  assertEqual([last.c0, last.c1, last.r0, last.r1].join(), '32,40,16,19');
  assertEqual(flat.node.children[5].geometry.attributes.position.data.length / 3, 9 * 4 + 2 * (8 + 3));
  assertEqual(flat.stats.triangles, flat.node.children.reduce((s, n) => s + n.geometry.count / 3, 0));
});

t('LAND4: heightAt is the drawn surface: any point of any triangle of the finest level, to rounding; a ray from the eye meets the ground there, on a land that was moved and stretched too', async () => {
  const { G } = await glForTests();
  const noise = G.createNoise(4);
  const land = G.createTerrain({ heights: (x, z) => 20 + 18 * noise.fbm2(x / 90, z / 90, { octaves: 5 }), columns: 129, size: 256, chunk: 32, lod: false });
  land.attach(G.createLights()); land.update(null);
  let worst = 0, checked = 0;
  for (const node of land.node.children) {
    const P = node.geometry.attributes.position.data, I = node.geometry.index.data;
    for (let k = 0; k < 60; k++) {
      const tri = (k * 7919 + node.chunk.cx * 31) % (32 * 32 * 2), [a, b, c] = [I[tri * 3], I[tri * 3 + 1], I[tri * 3 + 2]];
      const u = ((k * 31) % 97) / 97 * 0.9 + 0.03, v = (1 - u) * (((k * 17) % 89) / 89), w = 1 - u - v;
      const x = P[a * 3] * u + P[b * 3] * v + P[c * 3] * w, y = P[a * 3 + 1] * u + P[b * 3 + 1] * v + P[c * 3 + 1] * w, z = P[a * 3 + 2] * u + P[b * 3 + 2] * v + P[c * 3 + 2] * w;
      worst = Math.max(worst, Math.abs(land.heightAt(x, z) - y)); checked++;
    }
  }
  assert(worst < 1e-4, 'of ' + checked + ' points on the triangles the furthest from heightAt is ' + worst);
  // a ray from above
  let hit = land.raycast([10, 200, 10], [0.2, -1, 0.1]);
  assert(hit && near(hit.point[1], land.heightAt(hit.point[0], hit.point[2]), 1e-4), 'it lands on the ground: ' + JSON.stringify(hit && hit.point));
  assert(near((hit.point[0] - 10) / 0.2, (10 - hit.point[2]) / -0.1, 1e-3) && near(hit.distance, Math.hypot(hit.point[0] - 10, hit.point[1] - 200, hit.point[2] - 10), 1e-6), 'on the ray, and that far along it');
  const n = land.normalAt(hit.point[0], hit.point[2]);
  assert(near(hit.normal[0], n[0]) && near(hit.normal[1], n[1]) && near(Math.hypot(...hit.normal), 1), 'with the ground\'s normal there');
  // misses: up into the sky, beside the land, too short; from under the ground
  assertEqual(land.raycast([0, 100, 0], [0, 1, 0]), null); assertEqual(land.raycast([500, 100, 0], [0, -1, 0]), null);
  assertEqual(land.raycast([0, 200, 0], [0, -1, 0], 50), null); assert(land.raycast([0, 200, 0], [0, -1, 0], 500));
  assertEqual(land.raycast([0, -50, 0], [0, 1, 0]), null);
  // from beyond the land's edge, low over the ground
  hit = land.raycast([-200, 60, 0], [1, -0.2, 0]);
  assert(hit && land.inside(hit.point[0], hit.point[2]) && near(hit.point[1], land.heightAt(hit.point[0], hit.point[2]), 1e-3), 'in from outside: ' + JSON.stringify(hit && hit.point));
  // moved, turned and stretched: the answer is in the scene's space
  land.node.position = [100, 50, -30]; land.node.rotation = [0, Math.PI / 2, 0]; land.node.scale = [2, 0.5, 2]; land.node.updateWorld(null);
  hit = land.raycast([100, 500, -30], [0, -1, 0]);
  assert(hit && near(hit.point[0], 100, 1e-3) && near(hit.point[2], -30, 1e-3) && near(hit.point[1], 50 + 0.5 * land.heightAt(0, 0), 1e-3), 'straight down onto its middle: ' + JSON.stringify(hit && hit.point));
  assert(near(hit.distance, 500 - hit.point[1], 1e-3) && near(Math.hypot(...hit.normal), 1));
});

t('LAND5: brushes: raise and dig, flatten, smooth, one sample; only the chunks under the brush are made again, the lowest and highest point follow, a listener hears once', async () => {
  const { G } = await glForTests();
  const land = G.createTerrain({ heights: () => 10, columns: 65, size: 128, chunk: 16 });
  land.attach(G.createLights()); land.update({ position: [0, 30, 0] });
  let heard = 0; const stop = land.onChange(() => heard++);
  const built = land.stats.built, v0 = land.version;
  // a hill 6 high and 10 round in the middle of chunk (2, 2), which reaches no other chunk's samples
  land.raise(16, 16, 10, 6);
  assert(near(land.heightAt(16, 16), 16) && land.heightAt(16, 16 + 5) > 12.5 && land.heightAt(16, 16 + 5) < 13.5 && near(land.heightAt(16, 16 + 10), 10) && near(land.heightAt(40, 40), 10), 'highest in the middle, half way at half the radius, nothing at the edge');
  assertEqual(land.max, 16); assert(land.version > v0);
  assert(land.update({ position: [0, 30, 0] }), 'something to draw');
  assertEqual(land.stats.built - built, 1, 'one chunk was made again');
  const top = land.node.children.find((n) => n.name === 'land 2,2').geometry.attributes.position.data;
  let seen = 0; for (let k = 0; k < top.length; k += 3) seen = Math.max(seen, top[k + 1]);
  assertEqual(seen, 16, 'and its mesh has the hill');
  // a brush on a border: both sides (and the corner's four) are made again, with the same corners along the edge
  const b2 = land.stats.built;
  land.raise(0, 0, 6, -4); land.update({ position: [0, 30, 0] });
  assertEqual(land.stats.built - b2, 4, 'a pit where four chunks meet'); assertEqual(land.min, 6);
  // flatten: towards a height (or the middle's own); smooth: a spike is spread
  land.flatten(16, 16, 12, 11);
  assert(near(land.heightAt(16, 16), 11) && near(land.heightAt(16, 20), 11, 0.05), 'flat at 11 under the middle of the brush: ' + land.heightAt(16, 20));
  land.set(50 / 2 + 32, 40, 30);
  assertEqual(land.heightAt(50, 16), 30, 'one sample');
  land.smooth(50, 16, 8);
  assert(land.heightAt(50, 16) < 15 && land.heightAt(52, 16) > 10.5, 'the spike is spread: ' + land.heightAt(50, 16) + ', ' + land.heightAt(52, 16));
  land.set(-1, 0, 5).set(0, 99, 5);                                                // outside: nothing
  land.raise(900, 900, 5, 5);
  await flush();
  assertEqual(heard, 1, 'a run of changes is heard once');
  stop(); land.raise(0, 0, 5, 1); await flush();
  assertEqual(heard, 1, 'and not after stopping');
  assert(land.heights instanceof Float32Array && land.heights.length === 65 * 65);
});

t('LAND6: the ground is up to four layers, laid by height and steepness or by a painted picture; paint() changes the look and makes nothing again', async () => {
  const { G } = await glForTests();
  const tex = new G.Texture({ width: 4, height: 4, data: new Uint8Array(64), format: 'srgb8', wrap: 'repeat' });
  const land = G.createTerrain({ heights: () => 0, columns: 17, size: [64, 32], layers: [
    { color: '#ff0000', map: tex, scale: 4 },
    { color: '#00ff00', slope: [35, 90], slopeBlend: 6 },
    { color: '#0000ff', to: 3, blend: 0.5 },
    { color: '#ffffff', from: 40 },
  ] });
  const lights = G.createLights();
  land.attach(lights, { receiveShadow: true, castShadow: true }); land.update(null);
  const m = land.material, u = m.uniforms;
  assert(m === land.node.children[0].material && land.node.children[0].layers === 3, 'one material for every chunk; castShadow reaches them');
  assert(u.uSunDir === lights.uniforms.uSunDir && u.uSurface.value[3] === 1, 'lit by the scene\'s lights, shadows fall on it');
  assert(m.fragment.includes('vec3 ruled = mix(mix(mix(g0, g1, lies(uRule1, uEdge1, vHigh, tilt))') && m.fragment.includes('vec3 c = shade(kd,') && m.vertex.includes('vHigh = position.y; vUp = normal.y;'), 'the shader lays the layers');
  assertEqual(u.uTint0.value.join(), '1,0,0,0.25', 'a layer\'s colour, and its picture once every 4 units'); assert(u.tGround0.value === tex);
  assertEqual(u.uRule1.value.join(), '-1000000,1000000,35,91', 'steeper than 35°'); assertEqual(u.uEdge1.value.slice(0, 2).join(), '1,6');
  assertEqual(u.uRule2.value.join(), '-1000000,3,-1,91', 'below 3'); assertEqual(u.uEdge2.value[0], 0.5);
  assertEqual(u.uRule3.value.join(), '40,1000000,-1,91', 'above 40');
  assert(u.tGround1.value && u.tGround1.value.width === 1 && u.tGround1.value === u.tSplat.value, 'a layer without a picture reads a white one');
  assertEqual(u.uHow.value[0], 0, 'by rule'); assertEqual(u.uSplat.value.join(), [1 / 64, 1 / 32, 0.5, 0.5].join(), 'a painted picture would lie over the whole land');
  assertEqual(land.layers.length, 4);
  // paint(): fewer layers, a painted picture; the same meshes, the same material
  const built = land.stats.built, paintTex = new G.Texture({ width: 2, height: 2, data: new Uint8Array(16), format: 'rgba8' });
  land.paint([{ color: '#808080' }, { color: '#ffff00' }], paintTex);
  assert(land.material === m && land.stats.built === built && u.tSplat.value === paintTex && u.uHow.value[0] === 1, 'painted, nothing made again');
  assertEqual(u.uRule2.value[0] > 1e5 && u.uTint2.value.slice(0, 3).join(), '0,0,0', 'a layer that is not there lies nowhere');
  // no layers at all: one green ground. More than four: said
  const plain = G.createTerrain({ heights: () => 0, columns: 5, size: 8 });
  plain.attach(lights);
  assert(plain.material.uniforms.uTint0.value[1] > plain.material.uniforms.uTint0.value[0] && plain.layers.length === 1);
  assert(/at most four layers/.test(said(() => G.createTerrain({ heights: () => 0, columns: 5, layers: [{}, {}, {}, {}, {}] }))));
  // a material of your own
  const own = G.basic(lights, { color: '#123456' });
  plain.attach(lights, { material: own }); plain.update(null);
  assert(plain.node.children.every((n) => n.material === own));
});

t('LAND7: scatter: places by a seed, only where the heights, the steepness, the area and your own rule allow, none too near another; each a matrix that stands upright or leans with the ground; one mesh for all', async () => {
  const { G } = await glForTests();
  const land = G.createTerrain({ heights: (x, z) => (x < 0 ? 5 : 5 + x) + (z > 40 ? 30 : 0), columns: 129, size: 128 });
  const a = land.scatter({ count: 500, seed: 3 }), b = land.scatter({ count: 500, seed: 3 }), c = land.scatter({ count: 500, seed: 4 });
  assertEqual(a.count, 500); assertEqual(a.positions.length, 1500); assertEqual(a.matrices.length, 8000);
  assert(a.positions.every((v, i) => v === b.positions[i]) && a.matrices.every((v, i) => v === b.matrices[i]), 'the same seed, the same places');
  assert(a.positions.some((v, i) => v !== c.positions[i]), 'another seed, other places');
  for (let i = 0; i < 500; i++) { const x = a.positions[i * 3], y = a.positions[i * 3 + 1], z = a.positions[i * 3 + 2]; assert(land.inside(x, z) && near(y, land.heightAt(x, z), 1e-4) && near(a.matrices[i * 16 + 12], x) && near(a.matrices[i * 16 + 13], y), 'each stands on the ground'); }
  // only on the flat half (the slope of the ramp is 45°), only low, only in an area, not where a rule says no
  const flat = land.scatter({ count: 800, seed: 1, slope: [0, 10] });
  assert(flat.count > 250 && flat.count < 500 && Array.from({ length: flat.count }, (_, i) => flat.positions[i * 3]).every((x) => x < 1.1), 'the flat half only: ' + flat.count);
  const low = land.scatter({ count: 800, seed: 1, height: [0, 20] });
  assert(low.count > 0 && Array.from({ length: low.count }, (_, i) => low.positions[i * 3 + 1]).every((y) => y <= 20));
  const boxed = land.scatter({ count: 300, seed: 1, area: { min: [-60, -60], max: [-40, -20] } });
  assert(boxed.count === 300 && Array.from({ length: 300 }, (_, i) => i).every((i) => boxed.positions[i * 3] >= -60 && boxed.positions[i * 3] <= -40 && boxed.positions[i * 3 + 2] >= -60 && boxed.positions[i * 3 + 2] <= -20));
  const asked = [];
  const ruled = land.scatter({ count: 200, seed: 1, where: (x, z, h, slope) => { asked.push([x, z, h, slope]); return x < -30; } });
  assert(asked.length === 200 && ruled.count > 20 && ruled.count < 100 && asked.every((q) => near(q[2], land.heightAt(q[0], q[1]), 1e-9) && q[3] >= 0 && q[3] < 90));
  // spacing: no two nearer than it
  const spaced = land.scatter({ count: 2000, seed: 2, spacing: 6 });
  let nearest = Infinity;
  for (let i = 0; i < spaced.count; i++) for (let j = i + 1; j < spaced.count; j++) nearest = Math.min(nearest, Math.hypot(spaced.positions[i * 3] - spaced.positions[j * 3], spaced.positions[i * 3 + 2] - spaced.positions[j * 3 + 2]));
  assert(spaced.count > 150 && spaced.count < 500 && nearest >= 6, spaced.count + ' places, the nearest two ' + nearest.toFixed(2) + ' apart');
  // the matrices: upright by default, leaning with the ground at align 1, turned each its own way, a size within the range, never mirrored
  const up = land.scatter({ count: 100, seed: 9, scale: [0.5, 2], area: { min: [10, -60], max: [60, 30] } });
  const lean = land.scatter({ count: 100, seed: 9, scale: 1, align: 1, turn: false, sink: 0.25, area: { min: [10, -60], max: [60, 30] } });
  const yaws = new Set();
  for (let i = 0; i < 100; i++) {
    const m = up.matrices.subarray(i * 16, i * 16 + 16), s = Math.hypot(m[4], m[5], m[6]);
    assert(near(m[4], 0) && near(m[6], 0) && s >= 0.5 && s <= 2 && near(Math.hypot(m[0], m[1], m[2]), s) && near(Math.hypot(m[8], m[9], m[10]), s), 'upright, the same size each way');
    const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
    assert(near(det, s * s * s, 1e-3), 'not mirrored');
    yaws.add(Math.round(Math.atan2(m[2], m[0]) * 10));
    const l = lean.matrices.subarray(i * 16, i * 16 + 16), n = land.normalAt(lean.positions[i * 3], lean.positions[i * 3 + 2]);
    assert(near(l[4], n[0], 1e-4) && near(l[5], n[1], 1e-4) && near(l[6], n[2], 1e-4), 'at align 1 its upright is the ground\'s normal');
    assert(near(l[0] * l[4] + l[1] * l[5] + l[2] * l[6], 0, 1e-5) && near(l[13], lean.positions[i * 3 + 1] - n[1] * 0.25, 1e-4), 'square to it, and sunk a little');
  }
  assert(yaws.size > 30, 'turned every which way: ' + yaws.size);
  // one mesh for all of them
  const g = up.geometry(G.box(1, 2, 1));
  assertEqual([g.instances, g.attributes.instanceMatrix.size, g.attributes.instanceMatrix.instanced, g.attributes.position.data.length / 3, g.attributes.normal.data.length / 3].join(), '100,16,true,36,36');
  assert(g.attributes.instanceMatrix.data === up.matrices && g.bounds.given && g.bounds.radius > 20 && g.bounds.radius < 80 && g.bounds.center[0] > 10 && g.bounds.center[0] < 60, 'with the bounds of the whole wood: ' + JSON.stringify(g.bounds));
  const withIndex = up.geometry({ position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), index: new Uint16Array([0, 1, 2]) });
  assert(withIndex.index && withIndex.count === 3 && withIndex.attributes.normal.data[2] === 1);
  assertEqual(land.scatter({ count: 50, height: [900, 999] }).count, 0, 'nowhere suits: none');
});

t('LAND8: the land as triangles: a ball of the physics kit comes to rest on it, and a way is found across it that keeps off the steep', async () => {
  const { G } = await glForTests();
  const { createPhysics } = await import(new URL('../../src/physics.js', import.meta.url).href);
  const { navMesh } = await import(new URL('../../src/path.js', import.meta.url).href);
  // a wide dish: a ball let go on its side rolls to the bottom
  const dish = G.createTerrain({ heights: (x, z) => (x * x + z * z) / 60, columns: 33, size: 32 });
  const tri = dish.mesh(0);
  assertEqual([tri.positions.length / 3, tri.index.length / 3, tri.indices === tri.index].join(), '1089,2048,true');
  assertEqual(dish.mesh(2).positions.length / 3, 81); assertEqual(dish.mesh(2).index.length / 3, 128);
  const world = createPhysics();
  world.body({ shape: 'mesh', ...tri });
  const ball = world.body({ shape: 'sphere', radius: 0.5, position: [6, 3, 0], mass: 1, friction: 0.6 });
  for (let i = 0; i < 1500; i++) world.step(1 / 60);
  const [bx, by, bz] = ball.position;
  assert(Math.hypot(bx, bz) < 1.5 && near(by, dish.heightAt(bx, bz) + 0.5, 0.06), 'it rolled to the bottom and rests on the ground: ' + [bx, by, bz].map((v) => v.toFixed(2)));
  // a ridge across the middle with one pass through it: the way goes by the pass
  const ridge = G.createTerrain({ heights: (x, z) => (Math.abs(x) < 4 && Math.abs(z - 10) > 3 ? 12 : 0), columns: 65, size: 64 });
  const mesh = navMesh(ridge.mesh(0), { slope: 30 });
  const way = mesh.path([-20, 0, -10], [20, 0, -10]);
  assert(way && way.length >= 3, 'a way: ' + JSON.stringify(way));
  assert(way.every((p) => ridge.heightAt(p[0], p[2]) < 1) && way.some((p) => Math.abs(p[0]) < 5 && Math.abs(p[2] - 10) <= 3), 'through the pass, never over the ridge: ' + way.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' → '));
});

t('LAND9: <Terrain> in a scene: the chunks are meshes of the scene, each at the level the camera asks for; a click says where on the ground, how high and how steep; a brush shows in the next picture', async () => {
  const kit = await glForTests(), G = kit.G;
  const land = G.createTerrain({ heights: (x, z) => 4 + 3 * Math.sin(x / 11) + 2 * Math.cos(z / 9), columns: 97, size: 192, chunk: 16, lod: { levels: 3, distance: 40 }, layers: [{ color: '#5b8c3a' }, { color: '#7d7468', slope: [30, 90] }] });
  const heard = [];
  globalThis.__land = land; globalThis.__hear = (e) => heard.push([e.type, e.point.map((v) => +v.toFixed(2)), +e.height.toFixed(2), +e.slope.toFixed(1)]);
  const m = await kit.mountWith(`
    component App() {
      render {
        <div style="width:200px;height:200px">
          <Scene events={ pointerEvents } camera={ { position: [0, 40, 0.001], lookAt: [0, 0, 0], fov: 50 } } onCreated={ globalThis.__created }>
            <Terrain terrain={ globalThis.__land } castShadow receiveShadow on:click={ globalThis.__hear(e) } />
          </Scene>
        </div>
      }
    }`, {}, 'Terrain, pointerEvents');
  try {
    const drawn = kit.meshes(m.scene);
    assertEqual(drawn.length, 36, 'every chunk is a mesh of the scene');
    assert(drawn.every((n) => n.material === land.material && n.layers === 3 && n.geometry), 'with the land\'s material, throwing shadows');
    assert(land.material.uniforms.uSunDir === m.api().lights.uniforms.uSunDir && land.material.uniforms.uSurface.value[3] === 1, 'lit by the scene, shadows fall on it');
    assertEqual(land.stats.levels.join(), '4,28,4', 'finest under the camera, coarser round it, coarsest at the corners');
    // a click, found by the scene's own ray against the chunk's triangles
    const canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const target = [6, land.heightAt(6, 3), 3], q = m.api().camera.project(target), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    assertEqual(heard.length, 1);
    const [type, point, height, slope] = heard[0];
    assert(type === 'click' && near(point[0], 6, 0.05) && near(point[2], 3, 0.05) && near(point[1], target[1], 0.05), 'where on the ground: ' + point);
    assert(near(height, land.heightAt(point[0], point[2]), 0.02) && near(slope, land.slopeAt(point[0], point[2]), 0.5), 'how high and how steep there: ' + height + ', ' + slope);
    // a brush: heard, made again, a new picture
    const before = m.api().renders, built = land.stats.built;
    land.raise(6, 3, 8, 5);
    await flush(); m.step();
    assert(land.stats.built > built && m.api().renders > before, 'made again and drawn again');
    // the eye moves: the levels follow at the next picture
    const far = drawn.find((n) => n.name === 'land 5,5'), was = far.chunk.level;
    m.api().camera.place([80, 30, 80], [80, 0, 79.9], [0, 1, 0]);
    m.api().invalidate(); m.step();
    assert(was === 2 && far.chunk.level === 0, 'the far corner is the near one now: ' + was + ' → ' + far.chunk.level);
  } finally { m.unmount(); delete globalThis.__land; delete globalThis.__hear; }
});

t('LAND10: the valley of the README: hills from noise in four layers, trees scattered where the ground suits them and drawn as one mesh, a click that sets the hero on the ground', async () => {
  const kit = await glForTests(), G = kit.G;
  globalThis.__rock = new G.Texture({ width: 4, height: 4, data: new Uint8Array(64), format: 'srgb8', wrap: 'repeat' });
  globalThis.__valley = null;
  const m = await kit.mountWith(`
    component Valley(rock) {
      state hero = [0, 0, 0]
      const noise = createNoise(3)
      const land = createTerrain({
        heights: (x, z) => 40 * noise.fbm2(x / 120, z / 120, { octaves: 5 }),
        size: 512, columns: 257,
        layers: [
          { color: "#5b8c3a" },
          { color: "#8a8378", map: rock, scale: 12, slope: [32, 90] },
          { color: "#e6dcb4", to: -10 },
          { color: "#f4f6f8", from: 14, slope: [0, 40] }
        ]
      })
      const trees = land.scatter({ count: 1500, seed: 5, height: [-8, 12], slope: [0, 25], spacing: 4 })
      const wood = trees.geometry(translate(cone(1.2, 5, 7), 0, 2.5, 0))
      function walk(e) { hero = [e.point[0], e.height + 1, e.point[2]] }
      const told = (globalThis.__valley = { land: land, trees: trees, walk: walk, hero: () => hero })
      render {
        <Scene events={ pointerEvents } camera={ { position: [0, 90, 160], lookAt: [0, 0, 0], far: 1200 } } onCreated={ globalThis.__created }>
          <HemisphereLight intensity={ 0.8 } />
          <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
          <Terrain terrain={ land } receiveShadow on:click={ walk(e) } />
          <Mesh name="trees" geometry={ wood } color="#2f6b3a" />
          <Mesh name="hero" geometry="sphere" args={ [1] } position={ hero } color="#e24a4a" />
        </Scene>
      }
    }
    component App() { render { <div style="width:200px;height:200px"><Valley rock={ globalThis.__rock } /></div> } }`, {}, 'Terrain, createTerrain, createNoise, cone, translate, pointerEvents');
  try {
    const { land, trees, hero } = globalThis.__valley;
    assertEqual([land.columns, land.size[0], land.stats.chunks, land.layers.length].join(), '257,512,64,4');
    assert(land.min < -10 && land.max > 14, 'hills with sand low and snow high in reach: ' + land.min.toFixed(1) + ' … ' + land.max.toFixed(1));
    assert(land.material.uniforms.tGround1.value === globalThis.__rock && near(land.material.uniforms.uTint1.value[3], 1 / 12), 'rock with its picture, once every 12 units');
    assert(land.stats.levels.filter((n) => n > 0).length >= 2 && land.stats.triangles < 64 * 32 * 32 * 2, 'near chunks fine, far ones coarse: ' + land.stats.levels);
    // the trees: many, none on the steep or too high, one mesh
    assert(trees.count > 400 && trees.count <= 1500, 'trees: ' + trees.count);
    for (let i = 0; i < trees.count; i += 37) { const x = trees.positions[i * 3], z = trees.positions[i * 3 + 2], y = land.heightAt(x, z); assert(y >= -8.001 && y <= 12.001 && land.slopeAt(x, z) <= 25.01, 'a tree where the ground suits it'); }
    const wood = kit.find(m.scene, 'trees');
    assertEqual(wood.geometry.instances, trees.count); assert(wood.geometry.bounds.given, 'drawn as one, culled as one');
    // a click on the ground (the event a real click there carries): the hero stands on it
    const p = [40, land.heightAt(40, -25), -25], q = m.api().camera.project(p), canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    await flush(); m.step();
    const h = hero();
    assert(Math.hypot(h[0], h[2]) > 1, 'the click was heard: ' + h);
    assert(near(h[1], land.heightAt(h[0], h[2]) + 1, 0.6), 'and the hero stands on the ground there: ' + h.map((v) => v.toFixed(2)) + ', ground ' + land.heightAt(h[0], h[2]).toFixed(2));
    assert(near(kit.find(m.scene, 'hero').position[1], h[1]), 'its mesh too');
  } finally { m.unmount(); delete globalThis.__rock; delete globalThis.__valley; }
});
