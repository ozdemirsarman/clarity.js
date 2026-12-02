/**
 * 1.11 — baked light: lightmap coordinates that do not overlap, light that falls as it should (the sun,
 * its shadow, the sky, what bounces), the same bytes on every run, a bake kept and put back, and the
 * materials that draw with it. In Node: the bake is arithmetic. (Drawn on a real GPU: tests/e2e, "Baked light".)
 */
import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';

const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const GL = async () => (await glForTests()).G;
const BAKE = async () => import(new URL('bake.js', (await glForTests()).INDEX_URL).href);      // the copy the package's index uses

// a floor ten wide, a box on it, a red wall at one side; the sun high in the south-west, a sky
async function room(G, { wall = true } = {}) {
  const lights = G.createLights();
  lights.sky('#ffffff', '#000000', 0.6);
  lights.sun([-4, 10, 3], '#ffffff', 2);
  const shape = (p) => new G.Geometry({ attributes: { position: { data: p }, normal: { data: G.normals(p) } } });
  const root = new G.Node();
  const floor = new G.Node(shape(G.ground(10, 10)), G.standard(lights, { color: '#ffffff' })); floor.name = 'floor';
  const box = new G.Node(shape(G.box(2, 2, 2)), G.standard(lights, { color: '#808080' })); box.position = [0, 1, 0]; box.name = 'box';
  root.add(floor, box);
  if (wall) { const w = new G.Node(shape(G.box(0.2, 4, 10)), G.standard(lights, { color: '#ff0000' })); w.position = [4.9, 2, 0]; w.name = 'wall'; root.add(w); }
  return { lights, root, floor, box };
}
// the light a baked mesh holds at a point of the world (the nearest texel of the triangle under it)
function at(B, baked, node, x, z) {
  const m = baked.meshes.find((e) => e.node === node), g = m.geometry, p = g.attributes.position.data, uv = g.attributes.uv2.data, w = node.world;
  for (let t = 0; t < g.count / 3; t++) {
    const c = [0, 1, 2].map((k) => { const i = (t * 3 + k) * 3; return [w[0] * p[i] + w[4] * p[i + 1] + w[8] * p[i + 2] + w[12], w[2] * p[i] + w[6] * p[i + 1] + w[10] * p[i + 2] + w[14], uv[(t * 3 + k) * 2], uv[(t * 3 + k) * 2 + 1]]; });
    const den = (c[1][1] - c[2][1]) * (c[0][0] - c[2][0]) + (c[2][0] - c[1][0]) * (c[0][1] - c[2][1]); if (Math.abs(den) < 1e-12) continue;
    const a = ((c[1][1] - c[2][1]) * (x - c[2][0]) + (c[2][0] - c[1][0]) * (z - c[2][1])) / den, b = ((c[2][1] - c[0][1]) * (x - c[2][0]) + (c[0][0] - c[2][0]) * (z - c[2][1])) / den, q = 1 - a - b;
    if (a < 0 || b < 0 || q < 0) continue;
    const u = c[0][2] * a + c[1][2] * b + c[2][2] * q, v = c[0][3] * a + c[1][3] * b + c[2][3] * q;
    const X = Math.min(m.width - 1, Math.floor(u * m.width)), Y = Math.min(m.height - 1, Math.floor(v * m.height)), k = (Y * m.width + X) * 4;
    return [0, 1, 2].map((i) => B._unhalf(m.data[k + i]));
  }
  return null;
}

t('BK1: lightmapUVs: every triangle on the lightmap, none on another, inside it with room round each piece; a wall is one piece; texels to a unit as asked, fewer when it would be too wide', async () => {
  const G = await GL(), B = await BAKE();
  const geo = new G.Geometry({ attributes: { position: { data: G.box(2, 1, 4) }, normal: { data: G.normals(G.box(2, 1, 4)) } } });
  const r = B.lightmapUVs(geo, { texels: 10, padding: 2 });
  assertEqual(r.geometry.count, geo.count, 'every corner kept');
  const uv = r.geometry.attributes.uv2.data, W = r.width, H = r.height, owner = new Int32Array(W * H).fill(-1);
  assert(uv.every((v) => v > 0 && v < 1), 'inside the picture');
  // which piece each triangle is in: the two triangles of a side face the same way and touch
  for (let t = 0; t < r.geometry.count / 3; t++) {
    const side = Math.floor(t / 2), xs = [0, 1, 2].map((k) => uv[(t * 3 + k) * 2] * W), ys = [0, 1, 2].map((k) => uv[(t * 3 + k) * 2 + 1] * H);
    for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x < Math.ceil(Math.max(...xs)); x++) {
      const px = x + 0.5, py = y + 0.5, d = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]);
      const a = ((xs[1] - px) * (ys[2] - py) - (xs[2] - px) * (ys[1] - py)) / d, b = ((xs[2] - px) * (ys[0] - py) - (xs[0] - px) * (ys[2] - py)) / d;
      if (a < 0 || b < 0 || a + b > 1) continue;
      assert(owner[y * W + x] === -1 || owner[y * W + x] === side, `a texel of two pieces at ${x},${y}`);
      owner[y * W + x] = side;
    }
  }
  const sides = new Set(owner); sides.delete(-1);
  assertEqual(sides.size, 6, 'six pieces, one for each side');
  assert(Math.abs(r.texels - 10) < 1e-9, 'ten texels to a unit, as asked');
  const big = B.lightmapUVs(geo, { texels: 400, most: 256 });
  assert(big.width <= 256 && big.texels < 400, 'too wide: fewer texels to a unit, ' + big.texels);
});

t('BK2: bakeLighting: the open floor holds what the sun and the sky give it; under the box it is dark, in its shadow darker than in the open; a red wall turns the floor near it red once light bounces; the same scene bakes to the same bytes', async () => {
  const G = await GL(), B = await BAKE();
  const s = await room(G);
  const baked = await B.bakeLighting(s.root, { lights: s.lights, texels: 6, samples: 48, bounces: 1, shadowSamples: 4 });
  assertEqual(baked.meshes.length, 3, 'the floor, the box and the wall');
  const open = at(B, baked, s.floor, -3.5, -3.5), under = at(B, baked, s.floor, 0, 0);
  // the open floor: the sun's light on it (cos of its height) and the whole sky above, each over π (what a matte surface of colour 1 sends back)
  const sun = [-4, 10, 3], l = Math.hypot(...sun), expect = (2 * (sun[1] / l) + 0.6) / Math.PI;
  assert(Math.abs(open[2] - expect) < expect * 0.12, `the open floor: ${open[2]} ≈ ${expect}`);
  assert(under[0] < open[0] * 0.05, 'under the box: dark ' + JSON.stringify(under));
  // the shadow falls away from the sun: towards +x, −z of the box
  const shade = at(B, baked, s.floor, 1.4, 0.2);      // the box's shadow falls along (0.8, −0.6) from its top edges
  assert(shade[2] < open[2] * 0.4 && shade[2] > under[2], 'in the box\'s shadow: darker than the open floor, lighter than under it ' + JSON.stringify([shade, open]));
  const nearWall = at(B, baked, s.floor, 4.4, 3.5), awayWall = at(B, baked, s.floor, -4.4, 3.5);
  assert(nearWall[0] - nearWall[2] > 0.01 && Math.abs(awayWall[0] - awayWall[2]) < Math.abs(nearWall[0] - nearWall[2]) / 3, 'the red wall tints the floor at its foot ' + JSON.stringify([nearWall, awayWall]));
  const again = await B.bakeLighting((await room(G)).root, { lights: s.lights, texels: 6, samples: 48, bounces: 1, shadowSamples: 4 });
  assertEqual(Buffer.from(again.save()).equals(Buffer.from(baked.save())), true, 'baked twice: the same bytes');
  const flat = await B.bakeLighting((await room(G)).root, { lights: s.lights, texels: 6, samples: 48, bounces: 0, shadowSamples: 4, mode: 'indirect' });
  const indirectOpen = at(B, flat, flat.meshes[0].node, -3.5, -3.5);
  assert(Math.abs(indirectOpen[2] - 0.6 / Math.PI) < 0.03, 'mode indirect: the sky alone ' + indirectOpen);
});

t('BK3: apply() draws each baked mesh with its lightmap (uv2 in its geometry, the lightmap in its material; mode all: the lights no longer reach it); save() and loadBake() put the same light back on the same scene, and refuse another scene', async () => {
  const G = await GL(), B = await BAKE();
  const s = await room(G, { wall: false });
  const baked = await B.bakeLighting(s.root, { lights: s.lights, texels: 4, samples: 16, bounces: 0, shadowSamples: 2 });
  const bytes = baked.save();
  const mat = s.floor.material;
  baked.apply();
  assert(s.floor.geometry.attributes.uv2 && s.floor.material === mat && mat.uniforms.tLightMap.value === baked.meshes[0].texture, 'the floor wears its lightmap, in its own material');
  assert(/in vec2 uv2;/.test(mat.vertex) && /texture\(tLightMap, vUv2\)/.test(mat.fragment), 'the shaders read it');
  assertEqual(mat.uniforms.uSunLight.value.join() + ' ' + mat.uniforms.uSkyLight.value.join(), '0,0,0 0,0,0', 'mode all: the sun and the sky are in the lightmap, not added again');
  assertEqual(s.lights.uniforms.uSunLight.value[0] > 0, true, 'the lights themselves are untouched (a thing that moves is still lit)');
  mat.set({ color: '#00ff00' });
  assertEqual(mat.uniforms.uColor.value.join(), '0,1,0', 'what drove the material still does');
  const t2 = await room(G, { wall: false });
  const back = B.loadBake(bytes, t2.root, t2.lights);
  assertEqual(back.meshes.length, 2);
  assert(Buffer.from(back.meshes[0].data.buffer).equals(Buffer.from(baked.meshes[0].data.buffer)) && t2.floor.material.uniforms.tLightMap.value === back.meshes[0].texture, 'loaded: the same light, worn');
  let refused = '';
  try { B.loadBake(bytes, (await room(G)).root, t2.lights); } catch (e) { refused = e.message; }
  assert(/3/.test(refused) && /2/.test(refused), 'another scene is refused: ' + refused);
});

export const bakeTests = tests;
