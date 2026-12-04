/**
 * Finding a way (src/path.js): A* over a grid, a line of sight and the corners it lets a walk skip, one map of
 * ways for a crowd, a mesh to walk on with the string pulled tight through it, and something that walks a way.
 * And tile maps seen at a slant (packages/clarity-gl/src/tilemap.js): diamonds and staggered rows, what stands
 * up drawn by depth, a walker found its way on them.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { gridPath, gridSight, smoothPath, flowField, navMesh, follower } from '../../src/path.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const nearAll = (a, b, e = 1e-6) => a.length === b.length && Array.from(a).every((v, i) => near(v, b[i], e));
const throws = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };
const str = (p) => (p ? p.map((c) => c.join()).join(' ') : 'none');
// rows of a map as strings: # is closed
const grid = (rows) => ({ width: rows[0].length, height: rows.length, blocked: (x, y) => rows[y]?.[x] === '#' });
const length = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

t('PATH1: the cheapest way over a grid goes round walls, by four ways or eight, never squeezing past a corner unless told it may', () => {
  const G = grid(['...#....', '...#....', '...#....', '...#....', '........', '........']);
  const four = gridPath({ ...G, from: [0, 0], to: [6, 0] });
  assertEqual(four.length, 15, 'fourteen steps: down the wall, round its end and up again'); assertEqual(str(four.slice(0, 3)), '0,0 1,0 2,0');
  assert(four.every((c, i) => i === 0 || Math.abs(c[0] - four[i - 1][0]) + Math.abs(c[1] - four[i - 1][1]) === 1), 'each step is to a cell beside the last');
  assert(four.every((c) => !G.blocked(c[0], c[1])));
  const eight = gridPath({ ...G, from: [0, 0], to: [6, 0], diagonal: true });
  assertEqual(eight.length, 11); assert(near(length(eight), 6 + 4 * Math.SQRT2, 1e-9), 'shorter on the slant: six steps straight and four across corners of cells: ' + length(eight));
  assert(str(eight).includes('2,4 3,4 4,4') || str(eight).includes('2,3 2,4 3,4'), 'it does not cut the corner at the wall\'s end: ' + str(eight));
  const cut = gridPath({ ...G, from: [0, 0], to: [6, 0], diagonal: 'corners' });
  assert(length(cut) < length(eight) - 0.5 && str(cut).includes('2,3 3,4 4,3'), 'told it may, it does: ' + str(cut));
  // no way, and the nearest there is
  const shut = grid(['..#..', '..#..', '..#..']);
  assertEqual(gridPath({ ...shut, from: [0, 1], to: [4, 1] }), null);
  assertEqual(str(gridPath({ ...shut, from: [0, 1], to: [4, 1], near: true })), '0,1 1,1', 'near: as close as it gets');
  assertEqual(gridPath({ ...shut, from: [0, 1], to: [2, 1] }), null, 'a goal inside a wall'); assertEqual(str(gridPath({ ...shut, from: [0, 1], to: [2, 1], near: true })), '0,1 1,1');
  assertEqual(gridPath({ ...shut, from: [2, 0], to: [0, 0] }), null, 'starting inside a wall'); assertEqual(str(gridPath({ ...shut, from: [1, 1], to: [1, 1] })), '1,1');
  // ground that costs more is gone round when the way round is cheaper
  const mud = (x, y) => (y === 1 && x > 0 && x < 6 ? 5 : 1);
  const dry = gridPath({ width: 7, height: 3, from: [0, 1], to: [6, 1], cost: mud });
  assert(dry.length === 9 && dry.every((c) => mud(c[0], c[1]) === 1 || c[0] === 0 || c[0] === 6), 'two steps longer, but dry: ' + str(dry));
  assertEqual(gridPath({ width: 7, height: 3, from: [0, 1], to: [6, 1], cost: (x) => (x === 3 ? Infinity : 1) }), null, 'a cost without end is a wall');
  // no edge: it goes as far as it must, and gives up after `most` cells
  const far = gridPath({ from: [-3, -3], to: [40, 25], blocked: (x, y) => x === 10 && y > -50 && y < 60 });
  assertEqual(far.length, 142, 'a grid with no edge, and cells below zero: round the nearer end of a long wall (63 down, 43 across, 35 back)');
  assertEqual(gridPath({ from: [0, 0], to: [500, 0], blocked: (x) => x === 10, most: 300 }), null, 'a wall without end: it stops looking');
  // neighbours of your own: a ring of six cells, one way round only
  const ring = gridPath({ from: [0, 0], to: [4, 0], around: (x) => [[(x + 1) % 6, 0]] });
  assertEqual(str(ring), '0,0 1,0 2,0 3,0 4,0');
});

t('PATH2: a line of sight between two cells, and a way with the corners a straight walk can skip left out', () => {
  const G = grid(['.....', '..#..', '.....', '.....']), see = gridSight(G.blocked);
  assert(see([0, 0], [4, 0]) && see([0, 3], [4, 2]) && !see([0, 1], [4, 1]) && !see([1, 0], [3, 2]), 'through a wall there is none');
  assert(!see([1, 2], [3, 0]) && !see([1, 1], [2, 1]), 'a line that only touches the corner of a wall is not free; nor is one that ends in it');
  assert(see([0, 2], [4, 3]) && see([2, 2], [2, 3]) && see([3, 3], [3, 3]));
  const way = gridPath({ ...G, from: [0, 1], to: [4, 1], diagonal: true }), short = smoothPath(way, G);
  assert(short.length < way.length && short.length === 3 && str(short).startsWith('0,1') && str(short).endsWith('4,1'), str(way) + ' → ' + str(short));
  assert(short.every((c, i) => i === 0 || see(short[i - 1], c)), 'each stretch is free');
  assertEqual(str(smoothPath([[0, 0], [1, 0], [2, 0], [3, 0]], G)), '0,0 3,0'); assertEqual(str(smoothPath([[0, 0], [1, 0]], G)), '0,0 1,0');
  // a test of your own in place of the grid's
  assertEqual(str(smoothPath([[0, 0], [1, 5], [2, 0], [3, 5]], { clear: (a, b) => Math.abs(a[0] - b[0]) <= 2 })), '0,0 2,0 3,5');
});

t('PATH3: one map of ways serves a crowd: every cell knows how far the goal is and where to step next', () => {
  const G = grid(['...#....', '...#....', '...#....', '...#....', '........', '........']);
  const f = flowField({ ...G, to: [[6, 0]] });
  assertEqual(f.distance(6, 0), 0); assertEqual(f.distance(0, 0), 14); assertEqual(f.distance(3, 0), Infinity, 'a wall has no way'); assertEqual(f.next(6, 0), null);
  // from anywhere, stepping to next() arrives, in as many steps as the distance says
  for (const start of [[0, 0], [2, 3], [7, 5], [4, 4]]) {
    let c = start, steps = 0;
    while (f.next(c[0], c[1])) { c = f.next(c[0], c[1]); steps++; assert(steps < 100); }
    assertEqual(c.join(), '6,0'); assertEqual(steps, f.distance(start[0], start[1]));
  }
  assertEqual(f.direction(5, 0).join(), '1,0'); assertEqual(f.direction(3, 0).join(), '0,0');
  // several goals: the nearest; a reach: no further than that
  const two = flowField({ width: 9, height: 1, to: [[0, 0], [8, 0]] });
  assertEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((x) => two.distance(x, 0)).join(), '0,1,2,3,4,3,2,1,0');
  const close = flowField({ to: [[0, 0]], reach: 3 });
  assert(close.distance(3, 0) === 3 && close.distance(4, 0) === Infinity && close.cells === 25, 'a diamond of 25 cells: ' + close.cells);
  assert(/width and height, or reach/.test(throws(() => flowField({ to: [[0, 0]] }))));
  // a walker steps into the cell it pays for: mud next to the goal costs those who must cross it
  const m = flowField({ width: 4, height: 1, to: [[3, 0]], cost: (x) => (x === 2 ? 4 : 1) });
  assertEqual([0, 1, 2, 3].map((x) => m.distance(x, 0)).join(), '6,5,1,0', 'from 2 the step is into the goal (1); from 1 it is into the mud (4)');
  const slant = flowField({ ...G, to: [[6, 0]], diagonal: true });
  assert(near(slant.distance(0, 0), gridPath({ ...G, from: [0, 0], to: [6, 0], diagonal: true }).reduce((s, c, i, p) => s + (i ? Math.hypot(c[0] - p[i - 1][0], c[1] - p[i - 1][1]) : 0), 0)), 'by eight ways it agrees with the way A* finds');
});

t('PATH4: a mesh to walk on: the string is pulled tight round its corners, a wide walker keeps off them, and parts that do not touch have no way between', () => {
  // an L: a hall along x (0 … 4, 0 … 1) and a hall up from its end (3 … 4, 1 … 5), as three shapes
  const L = navMesh([[[0, 0], [3, 0], [3, 1], [0, 1]], [[3, 0], [4, 0], [4, 1], [3, 1]], [[3, 1], [4, 1], [4, 5], [3, 5]]]);
  assertEqual(L.polygons.length, 3); assertEqual(L.polygons.map((p) => p.links.length).join(), '1,2,1');
  assertEqual(L.at([0.5, 0.5]), 0); assertEqual(L.at([3.5, 3]), 2); assertEqual(L.at([1, 3]), -1);
  const way = L.path([0.2, 0.8], [3.8, 4.5]);
  assertEqual(JSON.stringify(way), '[[0.2,0.8],[3,1],[3.8,4.5]]', 'one corner: the inner one');
  const wide = L.path([0.2, 0.8], [3.8, 4.5], { radius: 0.2 });
  assert(wide.length === 4 && nearAll(wide[1], [3, 0.8]) && nearAll(wide[2], [3.2, 1]), 'a wide walker turns before the corner and after it: ' + JSON.stringify(wide));
  assertEqual(JSON.stringify(L.path([0.5, 0.5], [2.5, 0.2])), '[[0.5,0.5],[2.5,0.2]]', 'inside one shape: straight');
  assertEqual(JSON.stringify(L.path([3.8, 4.5], [0.2, 0.8])), '[[3.8,4.5],[3,1],[0.2,0.8]]', 'and the same way back');
  // a point off the mesh starts from the nearest point of it
  assert(nearAll(L.clamp([1, 3]), [1, 1], 1e-4) && nearAll(L.clamp([0.5, 0.5]), [0.5, 0.5]));
  const from = L.path([1, 3], [3.5, 4]); assert(nearAll(from[0], [1, 1], 1e-4) && nearAll(from.at(-1), [3.5, 4]));
  // a zigzag: three turns, each at a corner of the mesh
  // two halls and a bar between their tops: the bar's ends lie along part of each hall's side, not a whole edge of it
  const Z = navMesh([[[0, 0], [1, 0], [1, 4], [0, 4]], [[1, 3], [3, 3], [3, 4], [1, 4]], [[3, 0], [4, 0], [4, 4], [3, 4]]]);
  assertEqual(Z.path([0.5, 0.5], [3.5, 0.5]), null, 'shapes that do not share a whole edge are not joined');
  // cut so that every shared side is a whole edge of both, they are
  const Z2 = navMesh([[[0, 0], [1, 0], [1, 3], [0, 3]], [[0, 3], [1, 3], [1, 4], [0, 4]], [[1, 3], [3, 3], [3, 4], [1, 4]], [[3, 3], [4, 3], [4, 4], [3, 4]], [[3, 0], [4, 0], [4, 3], [3, 3]]]);
  const zig = Z2.path([0.5, 0.5], [3.5, 0.5]);
  assertEqual(JSON.stringify(zig), '[[0.5,0.5],[1,3],[3,3],[3.5,0.5]]', 'up, across and down: two corners');
  // two islands
  const apart = navMesh([[[0, 0], [1, 0], [1, 1], [0, 1]], [[5, 0], [6, 0], [6, 1], [5, 1]]]);
  assertEqual(apart.path([0.5, 0.5], [5.5, 0.5]), null);
  // shapes given clockwise are the same mesh
  const cw = navMesh([[[0, 1], [3, 1], [3, 0], [0, 0]], [[3, 1], [4, 1], [4, 0], [3, 0]], [[3, 5], [4, 5], [4, 1], [3, 1]]]);
  assertEqual(JSON.stringify(cw.path([0.2, 0.8], [3.8, 4.5])), '[[0.2,0.8],[3,1],[3.8,4.5]]');
});

t('PATH5: in a 3D world the mesh is a ground\'s triangles: slopes too steep are left out, the way keeps to the ground\'s height, and a bridge is not the road under it', () => {
  // a floor of two triangles (y = 0), a ramp up to a ledge (y = 2), and a wall (upright)
  const P = [], tri = (...pts) => { for (const p of pts) P.push(...p); };
  tri([0, 0, 0], [4, 0, 4], [4, 0, 0]); tri([0, 0, 0], [0, 0, 4], [4, 0, 4]);               // floor
  tri([4, 0, 0], [4, 0, 4], [8, 2, 4]); tri([4, 0, 0], [8, 2, 4], [8, 2, 0]);               // ramp: 2 up over 4 along (26.6°)
  tri([8, 2, 0], [8, 2, 4], [10, 2, 4]); tri([8, 2, 0], [10, 2, 4], [10, 2, 0]);           // ledge
  tri([0, 0, 4], [4, 0, 4], [4, 3, 4]); tri([0, 0, 0], [0, 6, 2], [0, 0, 4]);               // two walls
  const mesh = navMesh({ positions: new Float32Array(P) }, { slope: 40 });
  assertEqual(mesh.polygons.length, 6, 'the walls are not ground');
  const way = mesh.path([1, 0, 1], [9, 2, 3]);
  assert(way.length === 2 && nearAll(way[0], [1, 0, 1]) && nearAll(way[1], [9, 2, 3]), 'straight up the ramp: ' + JSON.stringify(way));
  assert(near(mesh.height([6, 0, 2]), 1) && near(mesh.height([2, 0, 2]), 0) && mesh.height([20, 0, 0]) === null, 'the ground\'s height under a point');
  assertEqual(navMesh({ positions: new Float32Array(P) }, { slope: 20 }).path([1, 0, 1], [9, 2, 3]), null, 'a ramp too steep to walk cuts the ledge off');
  // with an index, as a Geometry holds it
  const g = navMesh({ positions: new Float32Array([0, 0, 0, 4, 0, 0, 4, 0, 4, 0, 0, 4]), index: new Uint16Array([0, 2, 1, 0, 3, 2]) });
  assertEqual(g.polygons.length, 2); assert(g.path([1, 0, 0.5], [3, 0, 3.5]).length === 2);
  // a bridge over a road: two floors at one place; a point belongs to the one at its own height
  const B = navMesh([[[0, 0, 0], [4, 0, 0], [4, 0, 4], [0, 0, 4]], [[0, 3, 1], [4, 3, 1], [4, 3, 3], [0, 3, 3]]]);
  assertEqual(B.at([2, 0.1, 2]), 0); assertEqual(B.at([2, 2.9, 2]), 1); assertEqual(B.path([1, 0, 2], [3, 3, 2]), null, 'and there is no way from one to the other');
});

t('PATH6: something that walks a way: at its speed, facing where it goes, stopping at the end or going round again', () => {
  let arrived = 0;
  const w = follower([[0, 0], [3, 0], [3, 4]], { speed: 1, onArrive: () => arrived++ });
  assertEqual(w.length, 7); assert(!w.done && w.position.join() === '0,0');
  w.update(2); assertEqual(w.position.join(), '2,0'); assertEqual(w.heading.join(), '1,0');
  w.update(3); assertEqual(w.position.join(), '3,2'); assertEqual(w.heading.join(), '0,1'); assert(!w.done && w.travelled === 5, 'a step that passes a corner carries on along the next stretch');
  w.update(10); assertEqual(w.position.join(), '3,4'); assert(w.done && arrived === 1 && w.travelled === 7); w.update(1); assertEqual(arrived, 1, 'it arrives once');
  w.speed = 7; w.set([[0, 0, 0], [0, 0, 7]]); w.update(0.5); assert(nearAll(w.position, [0, 0, 3.5]) && w.heading.join() === '0,0,1', 'three numbers a point, in a 3D world');
  const round = follower([[0, 0], [2, 0], [2, 2], [0, 2]], { speed: 2, loop: true });
  assertEqual(round.length, 8); round.update(3.5); assert(nearAll(round.position, [0, 1]) && !round.done, 'round the square and on: ' + round.position); round.update(1); assert(nearAll(round.position, [1, 0]));
  assert(follower([[1, 1]]).done && follower([]).done, 'nowhere to go: done at once');
});

// ── maps seen at a slant ────────────────────────────────────────────────────────
// a sheet of four frames: 0 and 1 are floor diamonds (32 × 16), 2 and 3 stand up (32 × 48: a wall, a tree)
const slantSheets = (G, tex = null) => [{ sheet: G.sheet(tex, { width: 64, height: 16, frame: [32, 16] }), first: 1 }, { sheet: G.sheet(tex, { width: 64, height: 48, frame: [32, 48] }), first: 3 }];

t('ISO1: a map of diamonds: cells laid out at a slant, the grid and the picture taken into each other, and what stands up drawn by how far down its foot is', async () => {
  const { G } = await glForTests();
  const lights = G.createLights();
  const map = G.createTilemap({ sheets: slantSheets(G), orientation: 'isometric', tile: [1, 0.5], layers: ['ground', 'walls'], chunk: 8 });
  assertEqual(map.orientation, 'isometric');
  // the middle of a cell: one to the right is half a cell right and a quarter down; one down the rows, half a cell left
  assert(nearAll(map.point(0, 0), [0, -0.25, map.depth(-0.25)]) && nearAll(map.point(1, 0).slice(0, 2), [0.5, -0.5]) && nearAll(map.point(0, 1).slice(0, 2), [-0.5, -0.5]) && nearAll(map.point(3, 2).slice(0, 2), [0.5, -1.5]));
  // the grid with fractions, there and back; the cell of a point
  for (const g of [[0, 0], [3.25, 1.5], [-2.5, 4], [7, 7.9]]) { const w = map.place(g[0], g[1]); assert(nearAll(map.grid(w), g), g + ' → ' + w); assertEqual(map.cell(w).join(), Math.floor(g[0]) + ',' + Math.floor(g[1])); }
  assert(nearAll(map.place(3.5, 2.5).slice(0, 2), map.point(3, 2).slice(0, 2)), 'the middle of a cell is half way along both of its sides');
  for (let y = -3; y < 6; y++) for (let x = -3; x < 6; x++) assertEqual(map.cell(map.point(x, y)).join(), x + ',' + y);
  // depth: the further down the picture, the nearer the eye; a sprite at a tile's own foot is a hair in front of it
  assert(map.depth(-3) > map.depth(-2) && map.place(4, 4)[2] > map.place(1, 1)[2]);
  // a floor and two walls: the floor lies flat at the back, each wall is as near as its own foot
  map.fill('ground', [0, 0], [5, 5], 1); map.set('walls', 2, 1, 3); map.set('walls', 2, 3, 4);
  map.attach(lights); map.update();
  const floor = map.layer('ground').node.children[0], walls = map.layer('walls').node.children[0], fz = floor.geometry.attributes.position.data, wz = walls.geometry.attributes.position.data;
  assert(fz[2] < -19 && fz.filter((v, i) => i % 3 === 2).every((v) => v === fz[2]), 'every floor tile at one depth, behind what stands: ' + fz[2]);
  assert(near(wz[2], -map.point(2, 1)[1] * 0.001) && near(wz[14], -map.point(2, 3)[1] * 0.001) && wz[14] > wz[2] && wz[2] > fz[2], 'a wall further down is nearer: ' + [wz[2], wz[14]]);
  assert(map.depth(map.point(2, 1)[1]) > wz[2] && map.depth(map.point(2, 1)[1]) - wz[2] < 1e-4, 'and a walker at its foot is just in front');
  // the wall's picture: 32 × 48 on a cell of 32 × 16: one unit wide, a unit and a half high, standing on the cell's lower corner
  const m = map.point(2, 1);
  assert(nearAll(Array.from(wz.slice(0, 12)).filter((v, i) => i % 3 !== 2), [m[0] - 0.5, m[1] - 0.25, m[0] + 0.5, m[1] - 0.25, m[0] + 0.5, m[1] + 1.25, m[0] - 0.5, m[1] + 1.25]), 'it overhangs upwards: ' + Array.from(wz.slice(0, 12)));
  // tiles are cut out and solid, so depth decides what hides what
  assert(floor.material.blend === null && floor.material.depthWrite === true && floor.material.uniforms.uCut.value[0] === 0.5 && walls.material.depthWrite === true);
  // a layer may say all of it stands, or none of it
  map.look('ground', { sorted: true }); map.update();
  assert(map.layer('ground').node.children[0].geometry.attributes.position.data[2] > -1, 'told to stand, floor tiles are drawn by depth too');
  // squares: nothing stands unless a layer says so; then it does there too (a tree in a game seen from above)
  const flat = G.createTilemap({ sheets: slantSheets(G), layers: { ground: {}, trees: { sorted: 'tall' } }, pixels: [32, 16], tile: [1, 0.5] });
  flat.set('ground', 0, 0, 1); flat.set('trees', 0, 4, 4); flat.attach(lights); flat.update();
  const tz = flat.layer('trees').node.children[0].geometry.attributes.position.data[2];
  assert(near(tz, 2.5 * 0.001) && flat.layer('ground').node.children[0].geometry.attributes.position.data[2] < -19, 'a tree is as near as the lower edge of its cell: ' + tz);
  const plain = G.createTilemap({ sheets: slantSheets(G) }); plain.set('ground', 0, 0, 3); plain.attach(lights); plain.update();
  assert(plain.layer('ground').node.children[0].geometry.attributes.position.data[2] === 0 && plain.layer('ground').node.children[0].material.blend === 'alpha' && plain.point(0, 0)[2] === 0, 'a map where nothing stands is drawn as before');
  assert(/hangs below its origin/.test(throws(() => G.createTilemap({ sheets: slantSheets(G), orientation: 'isometric', rows: 'up' }))) && /no orientation "hexagonal"/.test(throws(() => G.createTilemap({ sheets: slantSheets(G), orientation: 'hexagonal' }))));
});

t('ISO2: staggered maps: diamonds in rows (or columns) with every other one set half a cell aside; the cell of a point, and the four cells that share an edge', async () => {
  const { G } = await glForTests();
  for (const stagger of [{ axis: 'y', index: 'odd' }, { axis: 'y', index: 'even' }, { axis: 'x', index: 'odd' }, { axis: 'x', index: 'even' }]) {
    const map = G.createTilemap({ sheets: slantSheets(G), orientation: 'staggered', stagger, tile: [1, 0.5] }), tag = stagger.axis + ' ' + stagger.index;
    // as the Tiled editor lays them out: a row every half height, the odd (or even) ones half a cell to the right
    const shifted = (n) => (n % 2 === 1) === (stagger.index === 'odd');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const want = stagger.axis === 'y' ? [x + 0.5 + (shifted(y) ? 0.5 : 0), -(y * 0.25 + 0.25)] : [x * 0.5 + 0.5, -(y * 0.5 + 0.25 + (shifted(x) ? 0.25 : 0))];
      assert(nearAll(map.point(x, y).slice(0, 2), want), tag + ' cell ' + x + ',' + y + ': ' + map.point(x, y));
      assertEqual(map.cell(map.point(x, y)).join(), x + ',' + y, tag);
      // a point a little way from the middle, in each direction, is still the same cell
      for (const [dx, dy] of [[0.3, 0], [-0.3, 0], [0, 0.15], [0, -0.15], [0.15, 0.08]]) assertEqual(map.cell([want[0] + dx, want[1] + dy]).join(), x + ',' + y, tag + ' near ' + x + ',' + y);
      // the four that share an edge are half a cell away across and a quarter up or down
      const round = map.around(x, y).map((c) => { const p = map.point(c[0], c[1]); return [+(p[0] - want[0]).toFixed(3), +(p[1] - want[1]).toFixed(3)].join(); }).sort().join(' ');
      assertEqual(round, '-0.5,-0.25 -0.5,0.25 0.5,-0.25 0.5,0.25', tag + ' round ' + x + ',' + y);
    }
    assert(/no even grid/.test(throws(() => map.place(1, 1))) && /squares and diamonds/.test(throws(() => map.move([0, 0], [0.2, 0.2], [1, 0]))));
  }
  const iso = G.createTilemap({ sheets: slantSheets(G), orientation: 'isometric', tile: [1, 0.5] });
  assertEqual(iso.around(3, 3).map((c) => c.join()).join(' '), '3,2 4,3 3,4 2,3', 'in a map of diamonds they are the cells beside it in the grid');
});

t('ISO3: on a map of diamonds a box slides along walls in the grid, a line of sight is cut by them, and a way is found from a click to a cell', async () => {
  const { G } = await glForTests();
  const map = G.createTilemap({ sheets: slantSheets(G), orientation: 'isometric', tile: [1, 0.5], layers: { ground: {}, walls: { solid: true } } });
  map.fill('ground', [0, 0], [9, 9], 1); map.fill('walls', [4, 0], [4, 6], 3);
  // walking towards the wall along the grid's x: stopped at its side; the cell is told beside the picture's place
  const start = map.place(2.5, 2.5), step = map.place(3, 0);            // three cells along x, as the picture sees it
  let r = map.move(start, [0.3, 0.3], [step[0], step[1]]);
  assert(near(r.cell[0], 3.7) && near(r.cell[1], 2.5) && r.hit.join() === '1,0' && nearAll(r.position, map.place(3.7, 2.5).slice(0, 2)), 'stopped at the wall: ' + JSON.stringify(r));
  // straight down the picture is along both of the grid's ways at once: it slides along the wall
  r = map.move(map.place(3.7, 2.5), [0.3, 0.3], [0, -1]);
  assert(near(r.cell[0], 3.7) && near(r.cell[1], 4.5) && r.hit.join() === '1,0', 'pushed down the picture against a wall it slides along it: ' + JSON.stringify(r.cell));
  // a line of sight across the wall, and past its end
  const blockedSight = map.cast(map.point(2, 3), map.point(7, 3)), free = map.cast(map.point(2, 8), map.point(7, 8));
  assert(blockedSight && blockedSight.cell.join() === '4,3' && blockedSight.normal.join() === '-1,0' && free === null, JSON.stringify(blockedSight));
  // a click at a point of the picture is a cell; the way there goes round the wall; a walker takes it, and its place in the picture is asked each step
  const goal = map.cell(map.point(7, 2)), way = gridPath({ from: [2, 2], to: goal, blocked: map.solid, diagonal: true, width: 10, height: 10 });
  assertEqual(goal.join(), '7,2'); assert(way && way.every((c) => !map.solid(c[0], c[1])) && way.some((c) => c[1] >= 7), 'round the end of the wall: ' + str(way));
  const walk = follower(smoothPath(way, { blocked: map.solid }).map((c) => [c[0] + 0.5, c[1] + 0.5]), { speed: 4 });
  let lowest = 0;
  while (!walk.done) { walk.update(0.1); const p = map.place(walk.position[0], walk.position[1]); assert(!map.solid(Math.floor(walk.position[0]), Math.floor(walk.position[1])), 'it never walks through a wall'); lowest = Math.max(lowest, p[2]); }
  assert(nearAll(walk.position, [7.5, 2.5]) && lowest > map.place(7.5, 2.5)[2], 'it arrives, having been nearer the eye on the way round');
});

t('ISO4: the Tiled editor\'s slanted maps are read: diamonds and staggered rows, which tiles stand, and things placed on them told in cells', async () => {
  const { G } = await glForTests();
  const base = (more) => ({ type: 'map', orientation: 'isometric', width: 4, height: 4, tilewidth: 32, tileheight: 16, infinite: false,
    tilesets: [{ firstgid: 1, name: 'floor', image: 'floor.png', imagewidth: 64, imageheight: 16, tilewidth: 32, tileheight: 16, tilecount: 2, columns: 2 }, { firstgid: 3, name: 'tall', image: 'tall.png', imagewidth: 64, imageheight: 48, tilewidth: 32, tileheight: 48, tilecount: 2, columns: 2, tiles: [{ id: 0, properties: [{ name: 'solid', type: 'bool', value: true }] }] }],
    layers: [{ type: 'tilelayer', name: 'ground', width: 4, height: 4, data: Array(16).fill(1) }, { type: 'tilelayer', name: 'things', width: 4, height: 4, data: [0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4] },
      { type: 'objectgroup', name: 'marks', objects: [{ id: 1, name: 'spawn', type: 'start', x: 32, y: 16, width: 0, height: 0, point: true }, { id: 2, name: 'zone', x: 16, y: 32, width: 32, height: 16 }, { id: 3, name: 'chest', gid: 4, x: 48, y: 48, width: 32, height: 48 }] }], ...more });
  const map = await G.parseTiled(base());
  assertEqual(map.orientation, 'isometric'); assertEqual(map.tile.join(), '1,0.5'); assert(map.solid(1, 1) && !map.solid(3, 3));
  assertEqual(map.layers.map((l) => l.sorted).join(), 'tall,tall', 'what is taller than a cell stands, by itself');
  // things: the file counts both ways in tile heights; a point at (32, 16) is the grid's (2, 1)
  const spawn = map.object('spawn'), zone = map.object('zone'), chest = map.object('chest');
  assert(nearAll(spawn.center, map.place(2, 1).slice(0, 2)) && spawn.cell.join() === '2,1', JSON.stringify(spawn.center));
  assert(zone.width === 2 && zone.height === 1 && nearAll(zone.center, map.place(2, 2.5).slice(0, 2)) && zone.cell.join() === '2,2', 'a box is told in cells: ' + JSON.stringify([zone.width, zone.height, zone.center]));
  assert(chest.tile === 4 && chest.cell.join() === '2,2' && nearAll(chest.center, map.point(2, 2).slice(0, 2)), 'a tile placed as a thing stands on the lower corner of its cell: ' + JSON.stringify(chest.cell));
  // staggered, with which rows are set aside; a layer told that all of it stands
  const st = await G.parseTiled(base({ orientation: 'staggered', staggeraxis: 'y', staggerindex: 'even', layers: [{ type: 'tilelayer', name: 'ground', width: 4, height: 4, data: Array(16).fill(1), properties: [{ name: 'sorted', type: 'bool', value: true }] }] }));
  assert(st.orientation === 'staggered' && nearAll(st.point(0, 0).slice(0, 2), [1, -0.25]) && nearAll(st.point(0, 1).slice(0, 2), [0.5, -0.5]) && st.layer('ground').sorted === true);
  assert(/laid out "hexagonal".*orthogonal, isometric and staggered/.test(await G.parseTiled(base({ orientation: 'hexagonal' })).then(() => '', (e) => e.message)));
});

t('ISO5: in a scene: sprites given the map\'s depth stand between its walls, and what stands in front of the hero opens round it', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 64, height: 48, data: new Uint8Array(64 * 48 * 4), format: 'srgb8', filter: 'nearest' });
  const map = G.createTilemap({ sheets: slantSheets(G, tex), orientation: 'isometric', tile: [1, 0.5], layers: ['ground', 'walls'] });
  map.fill('ground', [0, 0], [7, 7], 1); map.set('walls', 3, 3, 3);
  const behind = map.place(2.5, 2.5), front = map.place(4.5, 4.5);
  globalThis.__map = map; globalThis.__hero = { x: behind[0], y: behind[1] };
  globalThis.__people = [{ x: behind[0], y: behind[1], frame: 0 }, { x: front[0], y: front[1], frame: 1, z: 0.002 }];
  globalThis.__sheet = G.sheet(tex, { frame: [32, 48], ppu: 32, pivot: [0.5, 0] });
  const m = await kit.mountWith(`
    component App() {
      render {
        <div style="width:200px;height:200px">
          <Scene onCreated={ globalThis.__created }>
            <Camera2D height={ 8 } position={ [0, -2] } />
            <Tilemap name="level" map={ globalThis.__map } reveal={ globalThis.__hero } revealRadius={ 2 } />
            <Sprites name="people" sheet={ globalThis.__sheet } items={ globalThis.__people } depth={ globalThis.__map } alphaTest={ 0.5 } />
          </Scene>
        </div>
      }
    }`, {}, 'Camera2D, Tilemap, Sprites');
  try {
    m.step(0);
    const batch = kit.find(m.scene, 'people').children[0], z = batch.geometry.attributes.aPlace.data, wall = map.layer('walls').node.children[0];
    const wallZ = wall.geometry.attributes.position.data[2];
    assert(near(z[2], map.depth(behind[1])) && near(z[6], map.depth(front[1]) + 0.002), 'each sprite is as near as its foot (and what it adds itself): ' + [z[2], z[6]]);
    assert(z[2] < wallZ && z[6] > wallZ && batch.material.depthWrite === true, 'one behind the wall, one in front, and depth decides');
    // the reveal: round the hero's body, as deep as the hero
    const u = wall.material.uniforms.uReveal.value;
    assert(nearAll(u, [behind[0], behind[1] + 0.5, 2, map.depth(behind[1])]) && wallZ > u[3], 'the wall is in front of the hero, inside the opening: ' + Array.from(u));
    globalThis.__hero.x = 99; m.api().invalidate('test'); m.step(0.016); assertEqual(wall.material.uniforms.uReveal.value[0], 99, 'it follows the hero');
    map.reveal(null); assertEqual(wall.material.uniforms.uReveal.value[2], 0);
    // a depth of your own
    const own = G.createSprites(G.createLights(), { sheet: globalThis.__sheet, items: [{ x: 0, y: -3 }], depth: (y, item) => -y * 2 }); own.sync(0);
    assertEqual(own.geometry.attributes.aPlace.data[2], 6);
  } finally { m.unmount(); for (const k of ['__map', '__hero', '__people', '__sheet']) delete globalThis[k]; }
});

t('ISO6: the town of the README: a click on a cell finds a way round the house, and the hero walks it, drawn where the grid says and as deep as its foot', async () => {
  const kit = await glForTests(), G = kit.G;
  const tex = new G.Texture({ width: 64, height: 48, data: new Uint8Array(64 * 48 * 4), format: 'srgb8', filter: 'nearest' });
  // tile 1: a floor diamond; tile 9: a wall three times a cell's height
  globalThis.__tiles = G.sheet(tex, { frames: [[0, 0, 32, 16], ...Array.from({ length: 7 }, () => [0, 0, 32, 16]), [0, 0, 32, 48]] });
  globalThis.__people = G.sheet(tex, { frame: [16, 32], ppu: 32, pivot: [0.5, 0] }).clip('idle', { frames: [0] }).clip('walk', { frames: [0, 1], fps: 8 });
  globalThis.__town = null;
  const m = await kit.mountWith(`
    import { gridPath, smoothPath, follower } from ${JSON.stringify(new URL('../../src/path.js', import.meta.url).href)}
    import { frame } from ${JSON.stringify(new URL('../../src/game-loop.js', import.meta.url).href)}
    component Town(tiles, people) {
      const map = createTilemap({ sheet: tiles, orientation: "isometric", tile: [1, 0.5], layers: { ground: {}, walls: { solid: true } } })
      const floor = map.fill("ground", [0, 0], [31, 31], 1)
      const house = map.fill("walls", [10, 8], [14, 8], 9)
      const hero = { x: 0, y: 0, cell: [4.5, 4.5], play: "idle" }
      const walkers = [hero]
      const walk = follower([hero.cell], { speed: 4 })
      function go(e) {
        const way = gridPath({ from: hero.cell, to: e.cell, blocked: map.solid, diagonal: true, near: true })
        if (!way) return
        const points = smoothPath(way, { blocked: map.solid }).map((c) => [c[0] + 0.5, c[1] + 0.5])
        points[0] = [hero.cell[0], hero.cell[1]]
        walk.set(points)
      }
      const stop = frame((dt) => {
        hero.cell = walk.update(dt)
        const at = map.place(hero.cell[0], hero.cell[1])
        hero.x = at[0]
        hero.y = at[1]
        hero.play = walk.done ? "idle" : "walk"
      })
      const told = (globalThis.__town = { map: map, hero: hero, go: go })
      render {
        <Scene events={ pointerEvents } background="#101820" onCreated={ globalThis.__created }>
          <Camera2D ppu={ 32 } zoom={ 2 } pixelPerfect follow={ hero } smooth={ 0.15 } />
          <Tilemap map={ map } reveal={ hero } on:click={ go(e) } />
          <Sprites name="walkers" sheet={ people } items={ walkers } depth={ map } alphaTest={ 0.5 } />
        </Scene>
      }
    }
    component App() { render { <div style="width:200px;height:200px"><Town tiles={ globalThis.__tiles } people={ globalThis.__people } /></div> } }`, {}, 'Camera2D, Tilemap, Sprites, createTilemap, pointerEvents');
  try {
    const { map, hero, go } = globalThis.__town, batch = kit.find(m.scene, 'walkers').children[0];
    m.step(1 / 60);
    assert(nearAll([hero.x, hero.y], map.place(4.5, 4.5).slice(0, 2)) && hero.play === 'idle');
    // a click on the far side of the house (the event a real click on that cell would carry)
    go({ cell: [12, 12] });
    let through = false, steps = 0;
    for (; steps < 600 && (steps < 2 || hero.play === 'walk'); steps++) { m.step(1 / 60); if (map.solid(Math.floor(hero.cell[0]), Math.floor(hero.cell[1]))) through = true; }
    assert(nearAll(hero.cell, [12.5, 12.5]) && !through && steps > 60, 'it walked there and never through the house: ' + Array.from(hero.cell) + ' in ' + steps + ' steps');
    const z = batch.geometry.attributes.aPlace.data;
    assert(nearAll([z[0], z[1]], map.place(12.5, 12.5).slice(0, 2)) && near(z[2], map.depth(hero.y)), 'drawn where the grid says, as deep as its foot');
    assert(near(m.api().camera.position[0], hero.x, 0.05), 'and the camera went with it');
    // a click on the house itself: as near as it can get
    go({ cell: [12, 8] });
    for (let i = 0; i < 600 && (i < 2 || hero.play === 'walk'); i++) m.step(1 / 60);
    assert(!map.solid(Math.floor(hero.cell[0]), Math.floor(hero.cell[1])) && Math.abs(hero.cell[0] - 12.5) <= 1.01 && Math.abs(hero.cell[1] - 8.5) <= 1.01, 'beside the wall that was clicked: ' + Array.from(hero.cell));
  } finally { m.unmount(); for (const k of ['__tiles', '__people', '__town']) delete globalThis[k]; }
});
