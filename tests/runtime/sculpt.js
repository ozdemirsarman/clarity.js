/**
 * 1.17 in @clarity-js/gl: ground that is a field of numbers (smooth, and it can be dug), and shapes that
 * are formulas. Marching cubes with a table that is worked out, not written down: every one of its 256
 * cases must close; a field in chunks; brushes; a ray, a ball kept out of the ground; the formulas in
 * JavaScript and as GLSL; a shape as triangles and as ground. No GPU is needed for any of it; the same on a
 * real GPU is in tests/e2e.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const said = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// what a mesh is like: edges that are not shared by exactly two triangles going opposite ways, its volume and its area
function closed(m) {
  const P = m.position, I = m.index, edges = new Map();
  let volume = 0, area = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]);
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    for (const [p, q] of [[I[i], I[i + 1]], [I[i + 1], I[i + 2]], [I[i + 2], I[i]]]) { const k = p < q ? p + ',' + q : q + ',' + p, e = edges.get(k) || [0, 0]; e[p < q ? 0 : 1]++; edges.set(k, e); }
  }
  let open = 0;
  for (const e of edges.values()) if (e[0] !== 1 || e[1] !== 1) open++;
  return { open, volume, area, triangles: I.length / 3 };
}

t('SMO1: marching cubes: a ball comes out closed, facing outwards, with a ball\'s volume, its corners on the ball and their normals pointing away from its middle', async () => {
  const { G } = await glForTests();
  const R = 5.3, c = [8.2, 7.9, 8.4];
  const m = G.marchCubes(16, (x, y, z) => R - Math.hypot(x - c[0], y - c[1], z - c[2]));
  const shape = closed(m);
  assertEqual(shape.open, 0, 'every edge is shared by two triangles, once each way: no hole, no flipped face');
  assert(shape.triangles > 800 && m.index instanceof Uint16Array && m.position.length === m.normal.length && !m.color);
  assert(near(shape.volume, 4 / 3 * Math.PI * R ** 3, 20) && shape.volume > 0, 'its volume (positive: it faces outwards): ' + shape.volume.toFixed(1) + ' of ' + (4 / 3 * Math.PI * R ** 3).toFixed(1));
  assert(near(shape.area, 4 * Math.PI * R * R, 8), 'its area: ' + shape.area.toFixed(1));
  let off = 0, turned = 1;
  for (let i = 0; i < m.position.length; i += 3) {
    const d = Math.hypot(m.position[i] - c[0], m.position[i + 1] - c[1], m.position[i + 2] - c[2]);
    off = Math.max(off, Math.abs(d - R));
    turned = Math.min(turned, ((m.position[i] - c[0]) * m.normal[i] + (m.position[i + 1] - c[1]) * m.normal[i + 1] + (m.position[i + 2] - c[2]) * m.normal[i + 2]) / d);
  }
  assert(off < 0.04, 'corners are on the ball, to ' + off.toFixed(4)); assert(turned > 0.999, 'normals point away from the middle: ' + turned.toFixed(5));
  // a level other than zero; a grid that is not a cube; nothing to draw
  const big = closed(G.marchCubes(16, (x, y, z) => R - Math.hypot(x - c[0], y - c[1], z - c[2]), { iso: -1 }));
  assert(big.open === 0 && near(big.volume, 4 / 3 * Math.PI * (R + 1) ** 3, 40), 'iso −1: a ball one larger');
  const slab = G.marchCubes([8, 3, 5], (x, y) => 1.5 - y);
  let hi = 0; for (let i = 1; i < slab.position.length; i += 3) hi = Math.max(hi, slab.position[i]);
  assert(near(hi, 1.5) && slab.normal[1] > 0.99, 'a flat floor at 1.5 in a grid 8 × 3 × 5');
  assertEqual(G.marchCubes(4, () => -1), null); assertEqual(G.marchCubes(4, () => 1), null);
  // colours: each corner of the surface has the colour of the ground it hangs on
  const two = G.marchCubes(8, (x, y) => 3.5 - y, { color: (x) => (x < 4 ? '#ff0000' : '#0000ff') });
  let red = 0, blue = 0;
  for (let i = 0; i < two.color.length; i += 3) { if (two.color[i] > 0.9 && two.color[i + 2] < 0.1) red++; else if (two.color[i + 2] > 0.9 && two.color[i] < 0.1) blue++; }
  assert(red > 10 && blue > 10 && red + blue === two.color.length / 3, 'red on one half, blue on the other: ' + red + ' + ' + blue);
});

t('SMO2: every one of the 256 ways a cell can be crossed closes against its neighbours: fields of chance, a thousand cells at a time, leave no open edge', async () => {
  const { G } = await glForTests();
  const rnd = dice(5), seen = new Set();
  let triangles = 0, open = 0;
  for (let round = 0; round < 60; round++) {
    const vals = new Map(), n = 6, raw = (x, y, z) => { const k = x + ',' + y + ',' + z; if (!vals.has(k)) vals.set(k, rnd() - 0.5); return vals.get(k); };
    const f = (x, y, z) => (x < 1 || y < 1 || z < 1 || x > n - 1 || y > n - 1 || z > n - 1 ? -1 : raw(x, y, z));      // air all round: the surface must close
    const m = G.marchCubes(n, f);
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let mask = 0; for (let c = 0; c < 8; c++) if (f(x + (c & 1), y + ((c >> 1) & 1), z + ((c >> 2) & 1)) > 0) mask |= 1 << c; seen.add(mask); }
    const shape = closed(m);
    open += shape.open; triangles += shape.triangles;
    assert(shape.volume > 0, 'what is inside is inside: ' + shape.volume);
  }
  assertEqual(open, 0, 'of ' + triangles + ' triangles');
  assertEqual(seen.size, 256, 'and every case was met');
});

t('SMO3: a field in chunks: hills from a formula, the surface where it crosses zero, materials by depth; a ray, the way it faces, a point between the corners', async () => {
  const { G } = await glForTests();
  const hills = (x, z) => 3.3 + 2 * Math.sin(x / 4) * Math.cos(z / 5);
  const field = G.createSmoothVoxels({ materials: { rock: '#808080', grass: '#00ff00' }, chunk: 8 });
  assertEqual(field.materials.join(), ',rock,grass'); assertEqual(field.chunk, 8);
  field.generate([-12, -6, -12], [12, 10, 12], (x, y, z) => hills(x, z) - y, (x, y, z, d) => (d < 1.5 ? 'grass' : 'rock'));
  assert(near(field.get(0, 0, 0), hills(0, 0), 1e-6) && field.get(0, 9, 0) < 0 && field.get(99, 0, 0) === -1, 'the numbers at the corners; −1 where nothing was put');
  assert(near(field.valueAt(0.5, 2, 0.25), (hills(0, 0) * 0.75 + hills(0, 1) * 0.25 + hills(1, 0) * 0.75 + hills(1, 1) * 0.25) / 2 - 2, 1e-6), 'between the corners: each by how near it is');
  assert(field.solid(0, 2, 0) && !field.solid(0, 6, 0));
  assertEqual([field.materialAt(0, 3, 0), field.materialAt(0, -3, 0), field.materialAt(0, 60, 0)].join(), 'grass,rock,');
  const lights = G.createLights();
  field.attach(lights, { castShadow: true, receiveShadow: true, roughness: 0.7 });
  assert(field.pending > 0 && field.update() === 0 && field.pending === 0);
  const nodes = field.node.children;
  assert(nodes.length >= 9 && nodes.every((n) => n.material === field.material && n.layers === 3 && n.geometry.attributes.color), 'a mesh for each chunk the surface passes through: ' + nodes.length);
  assert(near(field.material.uniforms.uSurface.value[0], 0.7) && field.material.uniforms.uSurface.value[3] === 1 && field.material.uniforms.uSunDir === lights.uniforms.uSunDir);
  assertEqual(field.stats.triangles, nodes.reduce((s, n) => s + n.geometry.count / 3, 0));
  // the whole surface: where it should be, green on top, and without a seam between chunks (inside the land it is one sheet)
  const all = field.mesh();
  let off = 0, green = 0, top = 0;
  for (let i = 0; i < all.positions.length; i += 3) { const x = all.positions[i], y = all.positions[i + 1], z = all.positions[i + 2]; if (Math.abs(x) < 11 && Math.abs(z) < 11 && y > -2) { off = Math.max(off, Math.abs(y - hills(x, z))); top++; } }      // (the land's underside and its cut edges aside)
  for (const n of nodes) { const c = n.geometry.attributes.color.data, p = n.geometry.attributes.position.data; for (let i = 0; i < c.length; i += 3) if (Math.abs(p[i]) < 11 && Math.abs(p[i + 2]) < 11 && p[i + 1] > -2 && c[i + 1] > 0.9 && c[i] < 0.1) green++; }
  assert(top > 600 && off < 0.12, 'the surface follows the hills, to ' + off.toFixed(3) + ' (' + top + ' corners)');
  assertEqual(green, top, 'grass on all of the top');
  // corners where two chunks meet are the same corner in both, to the bit
  const at8 = (n) => { const p = n.geometry.attributes.position.data, out = []; for (let i = 0; i < p.length; i += 3) if (p[i] === 0 && p[i + 2] > 0 && p[i + 2] < 8 && p[i + 1] > 0) out.push(p[i + 1] + '@' + p[i + 2]); return [...new Set(out)].sort().join(); };
  const a = nodes.find((n) => n.name === 'ground 0,0,0'), b = nodes.find((n) => n.name === 'ground -1,0,0');
  assert(at8(a).split(',').length >= 7 && at8(a) === at8(b), 'the edge at x = 0 as chunk 0 and as chunk −1 make it');
  // a ray from above; the way the ground faces; a field that was moved and stretched
  let hit = field.raycast([1, 30, 2], [0, -1, 0]);
  assert(hit && near(hit.point[1], hills(1, 2), 0.02) && near(hit.distance, 30 - hit.point[1], 1e-6) && hit.local[0] === 1, 'down onto the ground: ' + hit.point[1].toFixed(3) + ' for ' + hills(1, 2).toFixed(3));
  const slopeX = 0.5 * Math.cos(1 / 4) * Math.cos(2 / 5), slopeZ = -0.4 * Math.sin(1 / 4) * Math.sin(2 / 5), l = Math.hypot(slopeX, 1, slopeZ);
  assert(near(hit.normal[0], -slopeX / l, 0.03) && near(hit.normal[1], 1 / l, 0.03) && near(hit.normal[2], -slopeZ / l, 0.03), 'facing as the hill slopes: ' + hit.normal.map((v) => v.toFixed(3)));
  assertEqual(field.raycast([1, 30, 2], [0, 1, 0]), null); assertEqual(field.raycast([1, 0, 2], [0, 1, 0]), null, 'a ray that starts in the ground meets nothing');
  field.node.position = [100, 0, 0]; field.node.scale = [2, 2, 2]; field.node.updateWorld(null);
  hit = field.raycast([102, 80, 4], [0, -1, 0]);
  assert(hit && near(hit.point[1], 2 * hills(1, 2), 0.05) && near(hit.local[0], 1, 1e-6) && near(hit.local[2], 2, 1e-6), 'in the scene\'s space, with the point in the field\'s own too: ' + hit.point.map((v) => v.toFixed(2)));
  assert(/unknown material "mud"/.test(said(() => field.generate([0, 0, 0], [1, 1, 1], () => 1, 'mud'))));
});

t('SMO4: brushes: dig takes a ball out, add puts one there, paint changes what the ground is; only the chunks a brush reaches are made again; push keeps a ball out of the ground; save and load', async () => {
  const { G } = await glForTests();
  const field = G.createSmoothVoxels({ materials: { rock: '#808080', clay: '#ff0000' }, chunk: 8 });
  field.generate([-20, -10, -20], [20, 6, 20], (x, y, z) => 2 - y);          // flat ground at 2
  field.attach(G.createLights()); field.update();
  let heard = 0; field.onChange(() => heard++);
  const down = (x, z) => field.raycast([x, 40, z], [0, -1, 0]).point[1];
  assert(near(down(0.3, 0.7), 2, 1e-3));
  const meshed = field.stats.meshed, v0 = field.version;
  // a hole: a ball of 3 round a point on the surface
  field.dig([0.3, 2, 0.7], 3);
  assert(near(down(0.3, 0.7), -1, 0.12), 'the bottom of the hole is the ball\'s: ' + down(0.3, 0.7).toFixed(3));
  assert(near(down(0.3 + 2, 0.7), 2 - Math.sqrt(9 - 4), 0.15), 'and its side is round: ' + down(2.3, 0.7).toFixed(3) + ' for ' + (2 - Math.sqrt(5)).toFixed(3));
  assert(near(down(0.3 + 4, 0.7), 2, 1e-3), 'beyond the ball nothing moved');
  assert(field.pending >= 1 && field.pending <= 27 && field.version > v0, 'chunks to make again: ' + field.pending);
  field.update();
  assert(field.stats.meshed - meshed <= 27 && field.stats.meshed > meshed);
  // digging in the air, or where there is no ground, changes nothing that is drawn
  const tris = field.stats.triangles;
  field.dig([0, 30, 0], 2); field.update();
  assertEqual(field.stats.triangles, tris);
  // a heap, of clay: round, a ball's height above where it was put; the ground beside it is rock still
  field.add([10, 2, 10], 2.5, 'clay');
  assert(near(down(10, 10), 4.5, 0.05), 'the top of the heap: ' + down(10, 10).toFixed(3));
  assertEqual([field.materialAt(10, 3, 10), field.materialAt(14, 1, 10)].join(), 'clay,rock');
  field.paint([-10, 2, -10], 2, 'clay');
  assertEqual([field.materialAt(-10, 1, -10), field.materialAt(-10, 1, -14), near(down(-10, -10), 2, 1e-3)].join(), 'clay,rock,true', 'paint changes the ground, not its shape');
  // a heap in the middle of the air makes its own chunks
  field.add([0, 30, 0], 2);
  field.update();
  assert(field.solid(0, 30, 0) && !field.solid(0, 33, 0) && field.node.children.some((n) => n.name.startsWith('ground 0,3,')), 'a ball of ground in the air');
  // a ball that has sunk in is moved out the shortest way, and rests on the surface; one that is clear is left
  const sunk = field.push([20 - 6, 1.6, -5], 1);
  assert(sunk.hit && near(sunk.position[1], 3, 0.02) && near(sunk.position[0], 14) && sunk.normal[1] > 0.99, 'pushed up out of flat ground: ' + sunk.position.map((v) => v.toFixed(3)));
  const clear = field.push([14, 8, -5], 1);
  assert(!clear.hit && clear.position[1] === 8);
  const side = field.push([0.3 + 2.6, 0.5, 0.7], 0.8);                       // against the wall of the hole
  assert(side.hit && side.position[0] < 2.9 && field.valueAt(...side.position) < -0.5, 'away from the wall of the hole: ' + side.position.map((v) => v.toFixed(2)));
  await flush();
  assertEqual(heard, 1, 'a run of changes is heard once');
  // the field as plain data, and back
  const saved = JSON.parse(JSON.stringify(field.save()));
  assertEqual([saved.v, saved.chunk, saved.materials.join()].join(' '), '1 8 rock,clay');
  const again = G.createSmoothVoxels({ materials: { clay: '#ff0000', rock: '#808080', sand: '#ffff00' }, chunk: 8 });
  again.load(saved);
  assert(near(again.valueAt(0.3, 0, 0.7), field.valueAt(0.3, 0, 0.7), 0.01) && again.materialAt(10, 3, 10) === 'clay' && again.materialAt(14, 1, 10) === 'rock', 'read back, materials by their names');
  assert(/not a save of a smooth field with chunks of 16/.test(said(() => G.createSmoothVoxels().load(saved))));
  // the surface as triangles for the physics kit: a ball let go above the hole comes to rest in it
  const { createPhysics } = await import(new URL('../../src/physics.js', import.meta.url).href);
  const world = createPhysics(), tri = field.mesh();
  assert(tri.positions.length > 3000 && tri.indices === tri.index);
  world.body({ shape: 'mesh', ...tri });
  const ball = world.body({ shape: 'sphere', radius: 0.5, position: [1.6, 4, 0.7], mass: 1 });
  for (let i = 0; i < 900; i++) world.step(1 / 60);
  assert(Math.hypot(ball.position[0] - 0.3, ball.position[2] - 0.7) < 0.8 && near(ball.position[1], -0.5, 0.15), 'it rolled to the bottom of the hole: ' + ball.position.map((v) => v.toFixed(2)));
});

t('SMO5: a picture laid on from three sides: the material samples it by where a corner is in the whole field; <SmoothVoxels> in a scene draws the chunks, a click says where in the field\'s own units, a dig shows in the next picture', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 4, height: 4, data: new Uint8Array(64), format: 'srgb8', wrap: 'repeat' });
  const lined = G.createSmoothVoxels({ map: tex, mapScale: 5, chunk: 8 });
  lined.generate([-6, -6, -6], [6, 6, 6], (x, y, z) => 4 - Math.hypot(x, y, z));
  lined.attach(G.createLights()); lined.update();
  const m = lined.material;
  assert(m.uniforms.tSides.value === tex && near(m.uniforms.uSides.value[3], 0.2), 'the picture, once every 5 cells');
  assert(m.fragment.includes('texture(tSides, at.zy).rgb * side.x + texture(tSides, at.xz).rgb * side.y + texture(tSides, at.xy).rgb * side.z') && m.vertex.includes('vAt = position; vFace = normal;'), 'laid from the side each part of the surface faces');
  // corners are kept by where they are in the field, not in their chunk: the picture runs on from chunk to chunk
  let lo = Infinity, hi = -Infinity;
  for (const n of lined.node.children) { const p = n.geometry.attributes.position.data; for (let i = 0; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } assertEqual(n.position.join(), '0,0,0'); }
  assert(near(lo, -4, 0.05) && near(hi, 4, 0.05), 'a ball of 4 round the origin: ' + lo.toFixed(2) + ' … ' + hi.toFixed(2));
  assert(!G.createSmoothVoxels().attach(G.createLights()).material.fragment.includes('tSides'), 'without a picture the material is the standard one');

  const ground = G.createSmoothVoxels({ materials: { rock: '#808080' }, chunk: 8 });
  ground.generate([-10, -6, -10], [10, 4, 10], (x, y, z) => 1 - y);
  const heard = [];
  globalThis.__ground = ground; globalThis.__hear = (e) => { heard.push(e.local.map((v) => +v.toFixed(2))); ground.dig(e.local, 2); };
  const mounted = await kit.mountWith(`
    component App() {
      render {
        <div style="width:200px;height:200px">
          <Scene events={ pointerEvents } camera={ { position: [0, 30, 0.001], lookAt: [0, 0, 0], fov: 40 } } onCreated={ globalThis.__created }>
            <SmoothVoxels field={ globalThis.__ground } scale={ 0.5 } receiveShadow on:click={ globalThis.__hear(e) } />
          </Scene>
        </div>
      }
    }`, {}, 'SmoothVoxels, pointerEvents');
  try {
    assertEqual(ground.pending, 0, 'made before the first picture');
    const drawn = kit.meshes(mounted.scene);
    assert(drawn.length >= 4 && drawn.every((n) => n.material === ground.material), 'chunks in the scene: ' + drawn.length);
    // a click at a place on the ground (the scene is half the field's size: 1.5 across is 3 in the field)
    const canvas = mounted.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const q = mounted.api().camera.project([1.5, 0.5, 1]), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    assertEqual(heard.length, 1);
    assert(near(heard[0][0], 3, 0.05) && near(heard[0][1], 1, 0.05) && near(heard[0][2], 2, 0.05), 'e.local is in the field\'s own units: ' + heard[0]);
    const before = mounted.api().renders;
    await flush(); mounted.step();
    assert(ground.pending === 0 && near(ground.raycast([1.5, 20, 1], [0, -1, 0]).local[1], -1, 0.1) && mounted.api().renders > before, 'dug, made again, drawn again');
  } finally { mounted.unmount(); delete globalThis.__ground; delete globalThis.__hear; }
});

t('SDF1: the formulas in JavaScript: every shape\'s distance at points where it is known, moved, turned, scaled, rounded, hollowed, repeated, mirrored', async () => {
  const { G } = await glForTests(), { sdf } = G;
  const d = (s, x, y, z) => +s.distance(x, y, z).toFixed(4);
  assertEqual([d(sdf.sphere(2), 5, 0, 0), d(sdf.sphere(2), 0, 0, 0), d(sdf.sphere(2).at([1, 0, 0]), 5, 0, 0)].join(), '3,-2,2');
  assertEqual([d(sdf.box([2, 4, 6]), 3, 0, 0), d(sdf.box([2, 4, 6]), 0, 0, 0), d(sdf.box([2, 4, 6]), 0, 0, 3.5), d(sdf.box(2), 4, 5, 1)].join(), '2,-1,0.5,5', 'a box by its full size; outside a corner, the distance to the corner');
  assertEqual([d(sdf.torus(2, 0.5), 2, 0, 0), d(sdf.torus(2, 0.5), 0, 0, 0), d(sdf.torus(2, 0.5), 0, 1, 2)].join(), '-0.5,1.5,0.5');
  assertEqual([d(sdf.capsule(2, 0.5), 0, 2, 0), d(sdf.capsule(2, 0.5), 1, 0.5, 0), d(sdf.cylinder(1, 2), 0, 3, 0), d(sdf.cylinder(1, 2), 3, 0, 0), d(sdf.cylinder(1, 2), 0, 0, 0)].join(), '0.5,0.5,2,2,-1');
  assertEqual([d(sdf.cone(1, 2), 0, 2, 0), d(sdf.cone(1, 2), 0, -2, 0), d(sdf.cone(1, 2), 0, 1, 0), d(sdf.cone(1, 2), 2, -1, 0)].join(), '1,1,0,1', 'a cone: its point up at +1, its base at −1');
  assertEqual([d(sdf.octahedron(1), 2, 0, 0) > 0, d(sdf.octahedron(1), 0, 0, 0) < 0, d(sdf.ellipsoid([2, 1, 1]), 2, 0, 0), d(sdf.ellipsoid([2, 1, 1]), 0, 1, 0), d(sdf.plane(1), 0, 3, 0), d(sdf.plane(), 5, -2, 5)].join(), 'true,true,0,0,2,-2');
  // changed shapes
  assertEqual(d(sdf.box([4, 1, 1]).turn([0, 0, Math.PI / 2]), 0, 1.9, 0), -0.1, 'turned a quarter round z: its long side stands up');
  assertEqual(d(sdf.box([4, 1, 1]).turn([0, Math.PI / 2, 0]), 0, 0, 1.9), -0.1, 'round y: it lies along z');
  assertEqual([d(sdf.sphere(1).scale(3), 4, 0, 0), d(sdf.box(2).round(0.5), 3, 0, 0), d(sdf.sphere(2).shell(0.2), 0, 0, 0), d(sdf.sphere(2).shell(0.2), 2, 0, 0)].join(), '1,1.5,1.9,-0.1');
  assertEqual([d(sdf.sphere(0.5).repeat([2, 0, 0]), 4.2, 0, 0), d(sdf.sphere(0.5).repeat([2, 0, 0], 1), 4.2, 0, 0), d(sdf.sphere(0.5).repeat([2, 0, 0]), 0, 3, 0)].join(), '-0.3,1.7,2.5', 'again every 2 along x; once each way only; not along y');
  assertEqual([d(sdf.sphere(0.5).at([2, 0, 0]).mirror('x'), -2, 0, 0), d(sdf.sphere(0.5).at([2, 1, 0]).mirror('xy'), -2, -1, 0)].join(), '-0.5,-0.5');
  const slab = sdf.box([2, 2, 0.4]);
  assert(slab.distance(0, 0.5, 0.9) > 0 && slab.twist(Math.PI).distance(0, 0.5, 0.9) < 0 && slab.twist(Math.PI).distance(0.9, 0.5, 0) > 0, 'wrung round y, half a turn a unit: at y = 0.5 the slab\'s wide side lies along z');
  assert(near(slab.twist(1).distance(0, 3, 0), 2 * 0.6), 'and its distances are cut short, so that a ray does not step through it');
  // a shape is not changed by what is made from it
  const ball = sdf.sphere(1), moved = ball.at([5, 0, 0]);
  assertEqual([d(ball, 0, 0, 0), d(moved, 0, 0, 0)].join(), '-1,4');
  assert(sdf.is(ball) && !sdf.is({}) && /shapes made with sdf.sphere/.test(said(() => sdf.union(ball, {}))) && /softens the seam of a union/.test(said(() => ball.smooth(1))));
});

t('SDF2: shapes joined, cut and crossed, sharply or with a soft seam; colours go with them and run into one another at a seam; a number that is a function is asked again each time', async () => {
  const { G } = await glForTests(), { sdf } = G;
  const red = sdf.sphere(1).at([-1, 0, 0]).color('#ff0000'), blue = sdf.sphere(1).at([1, 0, 0]).color('#0000ff'), both = sdf.union(red, blue);
  assertEqual([both.distance(0, 0, 0), both.distance(-1, 0, 0), both.distance(3, 0, 0)].join(), '0,-1,1');
  assertEqual([both.colorAt(-1.5, 0, 0).join(), both.colorAt(1.5, 0, 0).join()].join(' '), '1,0,0 0,0,1', 'each part keeps its colour');
  const soft = both.smooth(0.5);
  assert(near(soft.distance(0, 0, 0), -0.125) && near(soft.distance(-3, 0, 0), 1), 'a soft seam fills the corner between them (by a quarter of its width), and changes nothing far from it');
  assertEqual(soft.colorAt(0, 0.2, 0).map((v) => +v.toFixed(2)).join(), '0.5,0,0.5', 'and there the colours run into one another');
  assert(both.distance(0, 0, 0) === 0 && soft !== both, 'smooth() gives a new shape');
  // a cut and a crossing
  const cup = sdf.subtract(sdf.box(2), sdf.sphere(0.8));
  assertEqual([+cup.distance(0, 0, 0).toFixed(4), +cup.distance(0.9, 0, 0).toFixed(4), +cup.distance(2, 0, 0).toFixed(4)].join(), '0.8,-0.1,1', 'a box with a ball taken out');
  const lens = sdf.intersect(sdf.sphere(1).at([-0.5, 0, 0]), sdf.sphere(1).at([0.5, 0, 0]));
  assertEqual([+lens.distance(0, 0, 0).toFixed(4), +lens.distance(0.6, 0, 0).toFixed(4)].join(), '-0.5,0.1', 'what two balls share');
  assert(sdf.subtract(sdf.box(2), sdf.sphere(0.8)).smooth(0.3).distance(0.9, 0, 0) > cup.distance(0.9, 0, 0), 'a soft cut rounds the rim');
  assertEqual(sdf.union(red), red, 'one shape joined to nothing is itself'); assertEqual(sdf.union([red, blue]).kids.length, 2, 'a list is taken too');
  // numbers that move
  let t = 0;
  const moving = sdf.sphere(() => 1 + t).at(() => [t, 0, 0]);
  assertEqual(moving.distance(6, 0, 0), 5);
  t = 2;
  assertEqual(moving.distance(6, 0, 0), 1, 'asked again: the ball is larger and further along');
  // a ray, a normal, a box that holds it
  const hit = both.raycast([-1, 0, 5], [0, 0, -2]);
  assert(hit && near(hit.point[2], 1, 1e-3) && near(hit.distance, 4, 1e-3) && near(hit.normal[2], 1, 1e-3), 'a ray meets the red ball: ' + JSON.stringify(hit));
  assertEqual(both.raycast([-1, 5, 5], [0, 0, -1]), null);
  const n = both.normalAt(1 + Math.SQRT1_2, Math.SQRT1_2, 0);
  assert(near(n[0], Math.SQRT1_2, 1e-3) && near(n[1], Math.SQRT1_2, 1e-3));
  const b = both.bounds();
  assert(b.min[0] <= -2 && b.min[0] >= -3.1 && b.max[0] >= 2 && b.max[0] <= 3.1 && b.max[1] >= 1 && b.max[1] <= 2.1, 'a box that holds it, with a little room: ' + JSON.stringify(b));
});

t('SDF3: the same formula as GLSL: numbers that stay are written in, numbers that move are uniforms; and as triangles; and as the ground of a smooth field', async () => {
  const { G } = await glForTests(), { sdf } = G;
  let lift = 0;
  const shape = sdf.union(sdf.sphere(1).at(() => [0, 1 + lift, 0]).color('#ff0000'), sdf.box([2.4, 0.4, 2.4]).round(0.1).turn([0, 0.5, 0])).smooth(0.5);
  const g = shape.glsl();
  assert(g.code.includes('vec4 sdMap(vec3 p) {') && g.code.includes('float sdBox(vec3 p, vec3 b)') && g.code.includes('opJoin('), 'the formula and what it needs');
  assert(/vec3 p\d+ = p - uSdf0;/.test(g.code) && g.code.includes('uniform vec3 uSdf0;'), 'the place that moves is a uniform');
  assert(g.code.includes('sdBox(p') && g.code.includes('vec3(1.2, 0.2, 1.2)') && /, 0\.5\);\n  return r\d+;/.test(g.code), 'sizes that stay are written in (a box by half its size), the seam too');
  assert(/mat3\(0\.87758\d+, 0\.0, 0\.47942\d+, 0\.0, 1\.0, 0\.0, -0\.47942\d+, 0\.0, 0\.87758\d+\) \* p/.test(g.code), 'a turn is the nine numbers that take a point back');
  assertEqual(Object.keys(g.uniforms).join(), 'uSdf0'); assertEqual(g.moving.length, 1);
  assertEqual(g.uniforms.uSdf0().join(), '0,1,0'); lift = 2; assertEqual(g.uniforms.uSdf0().join(), '0,3,0'); lift = 0;
  assertEqual(sdf.sphere(1).glsl().moving.length, 0);
  // drawn: a box to look in, a material that walks rays, a second one for the shadow it throws
  const lights = G.createLights(), made = G.createSDF(lights, { shape, bounds: [5, 6, 5], castShadow: true, receiveShadow: true, roughness: 0.3, color: '#808080' });
  assertEqual([made.node.geometry.attributes.position.data.length / 3, made.node.layers, made.node.cull, made.material.cull, made.material.cast.depthOnly].join(), '36,3,false,front,true');
  assert(made.material.fragment.includes('gl_FragDepth = sdDepth(P);') && made.material.fragment.includes('vec3 c = shade(here.rgb * uTint, N, P, -rd, uSurface.x, uSurface.y, lit, open);') && made.material.cast.fragment.includes('gl_FragDepth'), 'it writes its own depth, and is lit as meshes are');
  assert(near(made.material.uniforms.uSurface.value[0], 0.3) && made.material.uniforms.uSurface.value[2] === 1 && typeof made.material.uniforms.uSdf0 === 'function' && made.material.uniforms.uSunDir === lights.uniforms.uSunDir);
  assertEqual(made.material.uniforms.uHalf.value.join(), '2.5,3,2.5');
  made.set({ shade: 0, color: '#ffffff' });
  assertEqual(made.material.uniforms.uSurface.value[3] + ',' + made.material.uniforms.uTint.value.join(), '0,1,1,1');
  assert(/shape: made with sdf.sphere/.test(said(() => G.createSDF(lights, { shape: {} }))));
  // bounds that are not round the origin: the box is drawn there, and the walk is told
  const off = G.createSDF(lights, { shape: sdf.sphere(1).at([10, 0, 0]), bounds: { min: [8, -2, -2], max: [12, 2, 2] } });
  let lo = Infinity; for (let i = 0; i < off.node.geometry.attributes.position.data.length; i += 3) lo = Math.min(lo, off.node.geometry.attributes.position.data[i]);
  assertEqual(lo, 8); off.node.updateWorld(null);
  const back = off.material.uniforms.uBack();
  assert(near(back[12], -10) && near(back[0], 1), 'the scene\'s space → the box\'s middle');
  // found without being told: by trying the formula
  const found = G.createSDF(lights, { shape: sdf.sphere(1).at([3, 0, 0]) });
  assert(found.bounds.min[0] <= 2 && found.bounds.max[0] >= 4 && found.bounds.max[0] < 6, JSON.stringify(found.bounds));
  // as triangles: closed, with the shape's volume, in the shape's own units; with its colours
  const ball = sdf.sphere(1.5).at([1, 0, 0]).color('#ff0000').mesh({ cell: 0.15, color: true }), stats = closed(ball);
  assert(stats.open === 0 && near(stats.volume, 4 / 3 * Math.PI * 1.5 ** 3, 0.4), 'a ball as triangles: ' + JSON.stringify(stats));
  let cx = 0; for (let i = 0; i < ball.position.length; i += 3) cx += ball.position[i]; cx /= ball.position.length / 3;
  assert(near(cx, 1, 0.05) && ball.color[0] > 0.9 && ball.color[1] < 0.1, 'where the shape is, in its colour');
  assertEqual(sdf.sphere(1).at([40, 0, 0]).mesh({ bounds: [2, 2, 2] }), null, 'nothing of it in the box: nothing');
  // as ground: a shape's inside is solid
  const field = G.createSmoothVoxels({ chunk: 8 });
  field.generate([-6, -6, -6], [6, 6, 6], sdf.subtract(sdf.sphere(4), sdf.sphere(2)));
  assert(field.solid(3, 0, 0) && !field.solid(0, 0, 0) && !field.solid(5, 0, 0), 'a hollow ball of ground');
  assert(near(field.raycast([0, 20, 0], [0, -1, 0]).point[1], 4, 0.05));
});

t('SDF4: <SDF> in a scene: one mesh that is the box to look in; a click is a click on the shape itself (where on its surface, which way it faces), and through the empty part of the box it is not; a number that is state draws again', async () => {
  const kit = await glForTests(), G = kit.G;
  const heard = [];
  globalThis.__hear = (e) => heard.push([e.type, e.local.map((v) => +v.toFixed(3)), e.point.map((v) => +v.toFixed(3)), e.normal.map((v) => +v.toFixed(3)), +e.distance.toFixed(3)]);
  const m = await kit.mountWith(`
    component App() {
      state up = 0
      function rise(v) { up = v }
      const told = (globalThis.__rise = rise)
      const ball = sdf.sphere(1).at(() => [0, up, 0]).color("#ff0000")
      render {
        <div style="width:200px;height:200px">
          <Scene events={ pointerEvents } camera={ { position: [0, 0, 10], lookAt: [0, 0, 0], fov: 40 } } onCreated={ globalThis.__created }>
            <SDF name="blob" shape={ ball } bounds={ [6, 6, 6] } position={ [2, 0, 0] } roughness={ 0.4 } on:click={ globalThis.__hear(e) } />
          </Scene>
        </div>
      }
    }`, {}, 'SDF, sdf, pointerEvents');
  try {
    const drawn = kit.meshes(m.scene);
    assertEqual(drawn.length, 1); assert(drawn[0].material.fragment.includes('sdMap') && near(drawn[0].material.uniforms.uSurface.value[0], 0.4));
    const canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const click = (p) => { const q = m.api().camera.project(p), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150; canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true })); canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true })); };
    click([2, 0, 1]);                     // the ball's nearest point (the shape stands at x = 2)
    assertEqual(heard.length, 1);
    const [type, local, point, normal, distance] = heard[0];
    assert(type === 'click' && near(local[0], 0, 0.01) && near(local[2], 1, 0.01), 'in the shape\'s own space: ' + local);
    assert(near(point[0], 2, 0.01) && near(point[2], 1, 0.01) && near(normal[2], 1, 0.01) && near(distance, Math.hypot(2, 9), 0.02), 'in the scene\'s: ' + point + ', facing ' + normal + ', ' + distance + ' away');
    click([4.5, 2.5, 0]);                 // inside the box, beside the ball
    assertEqual(heard.length, 1, 'a click through the empty part of the box is not a click on the shape');
    // the ball rises: drawn again, and a click where it was is no click on it now
    const before = m.api().renders;
    globalThis.__rise(2);
    await flush(); m.step();
    assert(m.api().renders > before, 'a number that is state: the picture is drawn again');
    assertEqual(drawn[0].material.uniforms.uSdf0().join(), '0,2,0');
    click([2, 0, 1]); assertEqual(heard.length, 1);
    click([2, 2, 1]); assertEqual(heard.length, 2); assert(near(heard[1][1][1], 2, 0.01));
  } finally { m.unmount(); delete globalThis.__hear; delete globalThis.__rise; }
});

t('SMO6: the quarry of the README: hills of grass over soil over rock, and a click that digs a round hole where it lands', async () => {
  const kit = await glForTests(), G = kit.G;
  globalThis.__quarry = null;
  const m = await kit.mountWith(`
    component Quarry() {
      const noise = createNoise(9)
      const ground = createSmoothVoxels({ materials: { rock: "#8a8378", soil: "#6b4f33", grass: "#5b8c3a" } })
      const made = ground.generate([-32, -12, -32], [32, 16, 32],
        (x, y, z) => 4 + 6 * noise.fbm2(x / 30, z / 30) - y,
        (x, y, z, depth) => (depth < 1.5 ? "grass" : depth < 4 ? "soil" : "rock"))
      const told = (globalThis.__quarry = ground)
      render {
        <Scene events={ pointerEvents } camera={ { position: [0, 30, 44], lookAt: [0, 2, 0] } } onCreated={ globalThis.__created }>
          <HemisphereLight intensity={ 0.8 } />
          <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
          <SmoothVoxels field={ ground } budget={ 6 } on:click={ ground.dig(e.local, 3) } />
        </Scene>
      }
    }
    component App() { render { <div style="width:200px;height:200px"><Quarry /></div> } }`, {}, 'SmoothVoxels, createSmoothVoxels, createNoise, pointerEvents');
  try {
    const ground = globalThis.__quarry;
    assertEqual(ground.pending, 0, 'made before the first picture');
    assert(ground.stats.triangles > 5000 && kit.meshes(m.scene).length === ground.node.children.length, 'the ground is drawn: ' + JSON.stringify(ground.stats));
    const top = ground.raycast([3, 60, 2], [0, -1, 0]);
    assertEqual([ground.materialAt(3, top.local[1] - 0.5, 2), ground.materialAt(3, top.local[1] - 3, 2), ground.materialAt(3, top.local[1] - 8, 2)].join(), 'grass,soil,rock', 'grass over soil over rock');
    // a click where the ground is (the event a real click there carries)
    const canvas = m.app.querySelector('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 150 });
    const q = m.api().camera.project(top.point), px = (q[0] * 0.5 + 0.5) * 300, py = (0.5 - q[1] * 0.5) * 150;
    canvas.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX: px, clientY: py, bubbles: true }));
    await flush();
    for (let i = 0; i < 40 && ground.pending; i++) m.step(1 / 60);
    const after = ground.raycast([3, 60, 2], [0, -1, 0]);
    assert(near(after.local[1], top.local[1] - 3, 0.6), 'a hole a ball deep: ' + top.local[1].toFixed(2) + ' → ' + after.local[1].toFixed(2));
    assertEqual(ground.pending, 0, 'and the chunks it reached are made again, a few milliseconds a frame');
  } finally { m.unmount(); delete globalThis.__quarry; }
});

t('SDF5: the lamp of the README: three shapes that melt into one, one of them rising and falling with a clock; drawn again as it moves, among a mesh, throwing and taking shadows', async () => {
  const kit = await glForTests(), G = kit.G;
  const m = await kit.mountWith(`
    import { frame } from ${JSON.stringify(new URL('../../src/game-loop.js', import.meta.url).href)}
    component Lamp() {
      state t = 0
      const stop = frame((dt) => { t = t + dt })
      const blob = sdf.union(
        sdf.sphere(0.8).at(() => [0, 1.6 + 0.5 * Math.sin(t * 2), 0]).color("#e24a4a"),
        sdf.box([2.4, 0.4, 2.4]).round(0.1).color("#8a8f98"),
        sdf.torus(1.1, 0.12).at([0, 0.9, 0]).color("#f0c040")
      ).smooth(0.45)
      const told = (globalThis.__blob = blob)
      render {
        <Scene shadows camera={ { position: [0, 4, 8], lookAt: [0, 1, 0] } } onCreated={ globalThis.__created }>
          <HemisphereLight intensity={ 0.8 } />
          <DirectionalLight position={ [-5, 8, 4] } intensity={ 1.5 } castShadow />
          <SDF shape={ blob } bounds={ [5, 6, 5] } castShadow receiveShadow />
          <Mesh geometry="box" args={ [12, 0.2, 12] } position={ [0, -0.3, 0] } color="#d8d2c4" receiveShadow />
        </Scene>
      }
    }
    component App() { render { <div style="width:200px;height:200px"><Lamp /></div> } }`, {}, 'SDF, sdf');
  try {
    const blob = globalThis.__blob, drawn = kit.meshes(m.scene), shape = drawn.find((n) => n.material.fragment && n.material.fragment.includes('sdMap'));
    assert(shape && drawn.length === 2 && shape.layers === 3 && shape.material.uniforms.uSurface.value[2] === 1, 'the shape and the floor; the shape throws and takes shadows');
    assertEqual(shape.material.uniforms.uHalf.value.join(), '2.5,3,2.5');
    const y0 = shape.material.uniforms.uSdf0()[1], before = m.api().renders;
    assert(near(y0, 1.6, 0.2) && blob.distance(0, y0, 0) < -0.7, 'the ball is where the clock puts it: ' + y0);
    for (let i = 0; i < 30; i++) m.step(1 / 60);
    const y1 = shape.material.uniforms.uSdf0()[1];
    assert(y1 > y0 + 0.2 && m.api().renders >= before + 25, 'half a second on it has risen, and every frame was drawn: ' + y0.toFixed(2) + ' → ' + y1.toFixed(2));
    assert(near(blob.distance(0, y1 + 0.8, 0), 0, 0.02), 'and the formula in JavaScript goes with it');
    // the three have run into one another: between the ball and the ring there is no gap
    assert(blob.distance(0.9, 1.0, 0) < 0.15 && blob.colorAt(0, 0.21, 1.0).every((c, k) => Math.abs(c - G.linear('#8a8f98')[k]) < 0.05), 'one shape, each part in its colour');
  } finally { m.unmount(); delete globalThis.__blob; }
});
