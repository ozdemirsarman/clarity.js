/**
 * The newer shapes, curves, lines with a width, sprites, cut surfaces and levels of detail
 * (packages/clarity-gl/src: shapes.js, curves.js, lines.js, sprite.js, cut.js).
 *
 * Shapes are checked by what they measure: a closed shape wound outwards has the volume its
 * formula says, a flat one its area. What they look like drawn is tested on a real GPU:
 * tests/e2e/shape-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// the volume a triangle list encloses: right only if it is closed and every face is wound outwards
const volume = (p) => { let v = 0; for (let i = 0; i < p.length; i += 9) v += (p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6])) / 6; return v; };
// the area of a flat shape facing +z (a face wound the other way counts against it)
const areaZ = (p) => { let s = 0; for (let i = 0; i < p.length; i += 9) s += ((p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 4] - p[i + 1]) * (p[i + 6] - p[i])) / 2; return s; };
const surface = (p) => { let s = 0; for (let i = 0; i < p.length; i += 9) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2]; s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; } return s; };
const within = (got, want, part = 0.01) => Math.abs(got - want) <= Math.abs(want) * part + 1e-9;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

t('SH1: the newer shapes are closed, wound outwards and the size their formulas say: capsule, pipe, knot, the regular solids; ring and disc their area', async () => {
  const { G } = await glForTests();
  assert(within(volume(G.capsule(0.5, 1, 48, 24)), Math.PI * 0.25 + (4 / 3) * Math.PI * 0.125, 0.01), 'a capsule is a drum and a ball: ' + volume(G.capsule(0.5, 1, 48, 24)));
  const cap = G.capsule(0.5, 1, 8, 2);
  let top = -Infinity, bottom = Infinity; for (let i = 1; i < cap.length; i += 3) { top = Math.max(top, cap[i]); bottom = Math.min(bottom, cap[i]); }
  assert(within(top, 1) && within(bottom, -1), 'from tip to tip it is its height and twice its radius');
  assert(within(areaZ(G.ring(1, 2, 256)), Math.PI * 3, 0.002) && within(areaZ(G.disc(1, 256)), Math.PI, 0.002) && within(areaZ(G.disc(1, 128, Math.PI)), Math.PI / 2, 0.002), 'a ring, a disc and half a disc, facing +z');
  assertEqual(G.disc(1, 16).length / 9, 16, 'a disc has no inner triangles'); assertEqual(G.ring(1, 2, 16).length / 9, 32);
  assert(within(volume(G.tetrahedron(1)), 8 / (9 * Math.sqrt(3)), 1e-6), 'a tetrahedron in a ball of radius 1');
  assertEqual(G.icosahedron(1).length / 9, 20); assertEqual(G.dodecahedron(1).length / 9, 36, 'twelve five-sided faces, three triangles each');
  assert(within(volume(G.dodecahedron(1)), 2.78516, 1e-4) && within(volume(G.dodecahedron(2)), 2.78516 * 8, 1e-4), 'a dodecahedron in a ball of radius 1, and of radius 2');
  const corners = new Set(); const d = G.dodecahedron(1); for (let i = 0; i < d.length; i += 3) corners.add([d[i], d[i + 1], d[i + 2]].map((v) => Math.round(v * 1e4)).join());
  assertEqual(corners.size, 20, 'with twenty corners');
  // a pipe
  const straight = [[0, 0, 1], [0, 0, 2], [0, 0, 3], [0, 0, 4]];
  assert(within(volume(G.tube(straight, 0.5, { sides: 64 })), Math.PI * 0.25 * 3, 0.005), 'a straight pipe is a drum, ends closed: ' + volume(G.tube(straight, 0.5, { sides: 64 })));
  assertEqual(G.tube(straight, 0.5, { sides: 8, caps: false }).length / 9, 48, 'caps: false leaves the ends open');
  assert(within(volume(G.tube(straight, (k) => 0.5 * (1 - k), { sides: 64 })), Math.PI * 0.25, 0.005), 'a radius that is a function: a cone');
  const circle = []; for (let i = 0; i < 64; i++) circle.push([Math.cos(i / 64 * Math.PI * 2) * 2, 0, Math.sin(i / 64 * Math.PI * 2) * 2]);
  assert(within(volume(G.tube(circle, 0.25, { sides: 32, closed: true })), 2 * Math.PI * Math.PI * 2 * 0.0625, 0.02), 'a closed pipe round a circle is a torus');
  assert(volume(G.tube([[0, 0, 0], [0, 0, 2], [0, 2, 2], [2, 2, 2]], 0.2, { sides: 16 })) > 0.5, 'a pipe that turns two corners stays wound outwards');
  const knot = G.torusKnot(1, 0.3, 96, 10);
  assertEqual(knot.length / 9, 96 * 10 * 2); assert(volume(knot) > 1, 'a knot is closed and wound outwards');
  // a knot wound otherwise is another shape
  assert(Math.abs(volume(G.torusKnot(1, 0.3, 96, 10, 3, 4)) - volume(knot)) > 0.05);
});

t('SH2: an outline becomes a face and a solid: either direction, turning inwards, with holes; the solid is closed', async () => {
  const { G } = await glForTests();
  const sq = [[0, 0], [4, 0], [4, 4], [0, 4]], hole = [[1, 1], [3, 1], [3, 3], [1, 3]], L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
  assert(within(areaZ(G.polygon(sq)), 16, 1e-9) && within(areaZ(G.polygon([...sq].reverse())), 16, 1e-9), 'a square, given either way round, faces +z');
  assert(within(areaZ(G.polygon(L)), 5, 1e-9), 'an outline that turns inwards');
  const star = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.4 : 1, a = i / 10 * Math.PI * 2; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
  assert(within(areaZ(G.polygon(star)), 5 * 0.4 * Math.sin(Math.PI / 5), 1e-6), 'a star');
  assert(within(areaZ(G.polygon(sq, [hole])), 12, 1e-9) && within(areaZ(G.polygon([...sq].reverse(), [[...hole].reverse()])), 12, 1e-9), 'a hole, given either way round');
  const two = [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]], three = [[2.2, 2.2], [3.5, 2.2], [3.5, 3.5], [2.2, 3.5]], round = [];
  for (let i = 0; i < 12; i++) round.push([2 + Math.cos(i / 12 * Math.PI * 2) * 0.6, 1.2 + Math.sin(i / 12 * Math.PI * 2) * 0.6]);
  assert(within(areaZ(G.polygon(sq, [two, three])), 16 - 0.36 - 1.69, 1e-9), 'two holes');
  assert(within(areaZ(G.polygon(sq, [two, three, round])), 16 - 0.36 - 1.69 - 6 * 0.36 * Math.sin(Math.PI / 6), 1e-9), 'three, one of them round');
  // no triangle of a face with a hole lies over the hole
  const face = G.polygon(sq, [hole]);
  for (let i = 0; i < face.length; i += 9) { const cx = (face[i] + face[i + 3] + face[i + 6]) / 3, cy = (face[i + 1] + face[i + 4] + face[i + 7]) / 3; assert(!(cx > 1 && cx < 3 && cy > 1 && cy < 3), 'a triangle lies in the hole'); }
  assert(within(volume(G.extrude(L, 2)), 10, 1e-9), 'an outline pushed out: its area times its depth');
  const solid = G.extrude(sq, 1, { holes: [hole] });
  assert(within(volume(solid), 12, 1e-9) && within(surface(solid), 2 * 12 + 16 + 8, 1e-9), 'with a hole: the volume without it, and walls outside and inside');
  let front = -Infinity, back = Infinity; for (let i = 2; i < solid.length; i += 3) { front = Math.max(front, solid[i]); back = Math.min(back, solid[i]); }
  assertEqual(front + ',' + back, '0.5,-0.5', 'centred on z = 0');
});

// a triangle list is closed when every edge it has is walked once each way
const closed = (p) => {
  const key = (i) => [p[i], p[i + 1], p[i + 2]].map((v) => Math.round(v * 1e6)).join(), edges = new Map();
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const a = key(i + k * 3), b = key(i + ((k + 1) % 3) * 3); if (a === b) continue; edges.set(a + '>' + b, (edges.get(a + '>' + b) || 0) + 1); }
  for (const [e, n] of edges) { const [a, b] = e.split('>'); if (edges.get(b + '>' + a) !== n) return e; }
  return true;
};

t('SH2b: a pushed-out outline with its edges cut back: cut straight it is a slab between two frusta, rounded it is between that and square; holes let out; closed', async () => {
  const { G } = await glForTests();
  const sq = [[0, 0], [4, 0], [4, 4], [0, 4]], hole = [[1, 1], [3, 1], [3, 3], [1, 3]];
  const frustum = (a, b, h) => h / 3 * (a * a + b * b + a * b);
  // a 4 × 4 slab one deep, edges cut back a quarter: half a deep of slab, and a frustum from 4 × 4 to 3.5 × 3.5 either side
  const cut = G.extrude(sq, 1, { bevel: 0.25 });
  assert(within(volume(cut), 16 * 0.5 + 2 * frustum(4, 3.5, 0.25), 1e-9), 'cut straight: ' + volume(cut));
  assertEqual(closed(cut), true, 'and closed');
  assertEqual(cut.length / 9, 2 * 2 + 3 * 8, 'two faces, and three bands of wall where there was one');
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], faceLo = Infinity, faceHi = -Infinity;
  for (let i = 0; i < cut.length; i += 3) { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], cut[i + k]); hi[k] = Math.max(hi[k], cut[i + k]); } if (cut[i + 2] === 0.5) { faceLo = Math.min(faceLo, cut[i]); faceHi = Math.max(faceHi, cut[i]); } }
  assertEqual(lo.join() + ' ' + hi.join(), '0,0,-0.5 4,4,0.5', 'no bigger than it was');
  assert(within(faceLo, 0.25, 1e-9) && within(faceHi, 3.75, 1e-9), 'the face is the outline brought in by the bevel: ' + faceLo + ' … ' + faceHi);
  // the hole is let out by as much: 2 × 2 at the wall, 2.5 × 2.5 at the faces
  const holed = G.extrude(sq, 1, { holes: [hole], bevel: 0.25 }), gone = 4 * 0.5 + 2 * frustum(2, 2.5, 0.25);
  assert(within(volume(holed), 16 * 0.5 + 2 * frustum(4, 3.5, 0.25) - gone, 1e-9), 'with a hole: ' + volume(holed));
  assertEqual(closed(holed), true, 'closed, the hole too');
  assertEqual(closed(G.extrude([...sq].reverse(), 1, { holes: [[...hole].reverse()], bevel: 0.25 })), true, 'either way round');
  assert(within(volume(G.extrude([...sq].reverse(), 1, { holes: [[...hole].reverse()], bevel: 0.25 })), volume(holed), 1e-9), 'and the same solid');
  // rounded: more than cut straight, less than square, and nearer a quarter-round the more steps it has
  const soft = G.extrude(sq, 1, { bevel: 0.25, bevelSegments: 3 }), softer = G.extrude(sq, 1, { bevel: 0.25, bevelSegments: 12 });
  assert(volume(soft) > volume(cut) && volume(softer) > volume(soft) && volume(softer) < 16, 'rounded: ' + volume(cut) + ' < ' + volume(soft) + ' < ' + volume(softer) + ' < 16');
  assertEqual(closed(soft), true); assertEqual(soft.length / 9, 2 * 2 + 7 * 8, 'three bands for each edge and the wall');
  // a bevel of half the depth leaves no wall, and one of more is taken as half
  const all = G.extrude(sq, 1, { bevel: 0.5 });
  assert(within(volume(all), 2 * frustum(4, 3, 0.5), 1e-9) && closed(all) === true, 'all bevel: two frusta back to back');
  assertEqual(all.length / 9, 2 * 2 + 2 * 8, 'no band of wall with no height'); assertEqual(G.extrude(sq, 1, { bevel: 9 }).join(), all.join(), 'no more than half its depth');
  assertEqual(G.extrude(sq, 1, { bevel: 0 }).join(), G.extrude(sq, 1).join(), 'none is none');
  // a corner that turns inwards is brought in like the others: the L keeps its shape, a quarter narrower all round
  const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]], l = G.extrude(L, 1, { bevel: 0.25 });
  assertEqual(closed(l), true, 'an outline that turns inwards');
  // its face: an L of arms half as wide, 2.5 long: 2.5 × 0.5 + 2 × 0.5
  let faceArea = 0; for (let i = 0; i < l.length; i += 9) if (l[i + 2] === 0.5 && l[i + 5] === 0.5 && l[i + 8] === 0.5) faceArea += ((l[i + 3] - l[i]) * (l[i + 7] - l[i + 1]) - (l[i + 4] - l[i + 1]) * (l[i + 6] - l[i])) / 2;
  assert(within(faceArea, 2.5 * 0.5 + 2 * 0.5, 1e-9), 'its face: ' + faceArea);
  // a sharp point is not thrown far: a thin spike's tip moves no more than three bevels
  const spike = [[0, 0], [10, 0.5], [0, 1]], sp = G.extrude(spike, 1, { bevel: 0.1 });
  let far = 0; for (let i = 0; i < sp.length; i += 3) if (sp[i + 2] === 0.5) far = Math.max(far, sp[i]);
  assert(far > 10 - 0.3 - 1e-9 && far < 10 && closed(sp) === true, 'a sharp corner: ' + far);
});

t('SH3: curves pass through their points, have a length, can be walked at an even speed, close, and join into a path', async () => {
  const { G } = await glForTests();
  const pts = [[0, 0, 0], [1, 2, 0], [3, 2, 1], [4, 0, 0]], cr = G.catmullRom(pts);
  for (let i = 0; i < 4; i++) assert(dist(cr.at(i / 3), pts[i]) < 1e-9, 'a smooth path goes through every point');
  assert(cr.length > dist(pts[0], pts[1]) + dist(pts[1], pts[2]) + dist(pts[2], pts[3]) && cr.length < 9, 'and is a little longer than straight from point to point: ' + cr.length);
  const even = cr.points(21), gaps = even.slice(1).map((p, i) => dist(p, even[i]));
  assert(Math.max(...gaps) / Math.min(...gaps) < 1.08, 'points(n) are evenly spaced: ' + Math.min(...gaps) + ' … ' + Math.max(...gaps));
  const raw = cr.points(21, false), rawGaps = raw.slice(1).map((p, i) => dist(p, raw[i]));
  assert(Math.max(...rawGaps) / Math.min(...rawGaps) > 1.2, 'evenly in t they are not');
  assert(dist(cr.along(0), pts[0]) < 1e-9 && dist(cr.along(1), pts[3]) < 1e-9 && cr.closed === false);
  const tan = cr.tangent(0.5); assert(within(Math.hypot(...tan), 1, 1e-6), 'a tangent is a unit vector');
  assert(dist(cr.at(-1), pts[0]) < 1e-9 && dist(cr.at(2), pts[3]) < 1e-9, 'an open curve stops at its ends');
  // two points given as [x, y]: a straight line
  const two = G.catmullRom([[0, 0], [2, 0]]); assert(dist(two.at(0.5), [1, 0, 0]) < 1e-9 && within(two.length, 2, 1e-6));
  // closed
  const loop = G.catmullRom([[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], { closed: true });
  assert(loop.closed && dist(loop.at(0), loop.at(1)) < 1e-9 && dist(loop.at(1.25), loop.at(0.25)) < 1e-9 && dist(loop.at(0.25), [0, 0, 1]) < 1e-9, 'a closed curve comes round, and goes on round');
  assertEqual(loop.points(8).length, 8, 'its points do not repeat the first'); assert(dist(loop.points(8)[0], loop.points(8)[7]) > 0.1);
  assert(loop.length > 4 * Math.SQRT2 && loop.length < 2 * Math.PI, 'between the square and the circle: ' + loop.length);
  // bezier
  assertEqual(G.bezier([0, 0], [1, 2], [2, 0]).at(0.5).join(), '1,1,0'); assertEqual(G.bezier([0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]).at(0.5).join(), '0.5,0.75,0');
  const bt = G.bezier([0, 0], [1, 2], [2, 0]).tangent(0); assert(within(bt[1] / bt[0], 2, 1e-3), 'it leaves towards its handle');
  // polyline
  const pl = G.polyline([[0, 0, 0], [3, 0, 0], [3, 4, 0]]);
  assert(within(pl.length, 7, 1e-12) && within(G.polyline([[0, 0, 0], [3, 0, 0], [3, 4, 0]], true).length, 12, 1e-12), 'straight stretches are measured exactly, closed or not');
  assertEqual(pl.at(0.5).join(), '3,0,0'); assert(dist(pl.along(0.5), [3, 0.5, 0]) < 1e-9, 'at(t) goes by stretches, along(u) by distance');
  assertEqual(pl.at(1).join(), '3,4,0');
  // a path of several
  const road = G.path(G.polyline([[0, 0, 0], [1, 0, 0]]), G.bezier([1, 0, 0], [2, 0, 0], [2, 1, 0]), G.polyline([[2, 1, 0], [2, 4, 0]]));
  assert(road.length > 5.5 && road.length < 5.7 && dist(road.at(0), [0, 0, 0]) < 1e-9 && dist(road.at(1), [2, 4, 0]) < 1e-9, 'a path is as long as its parts: ' + road.length);
  assert(dist(road.along(0.9), [2, 4 - road.length * 0.1, 0]) < 0.01, 'and is walked at one speed from end to end');
  // a curve is a path for a pipe
  const pipe = G.tube(cr, 0.1, { segments: 40, sides: 12 });
  assertEqual(pipe.length / 9, 40 * 12 * 2 + 2 * 10); assert(within(volume(pipe), Math.PI * 0.01 * cr.length, 0.06), 'a pipe along a curve: ' + volume(pipe));
  assertEqual(G.tube(loop, 0.1, { segments: 32, sides: 8 }).length / 9, 32 * 8 * 2, 'along a closed curve it closes, with no ends');
});

t('SH4: a line with a width is a stretch for every two points: open, closed, in pairs, from a curve, from the wires of a shape; its shader is understood by both renderers', async () => {
  const { G } = await glForTests();
  const lights = G.createLights(), canvas = { clientHeight: 400 };
  const line = G.createLine(lights, { points: [[0, 0, 0], [3, 0, 0], [3, 4, 0]], width: 8, color: '#ff0000', canvas });
  const a = line.node.geometry.attributes, g = line.node.geometry;
  assertEqual(g.instances, 2); assertEqual(g.count, 6);
  assertEqual(Array.from(a.aFrom.data).join(), '0,0,0,3,0,0'); assertEqual(Array.from(a.aTo.data).join(), '3,0,0,3,4,0');
  assertEqual(Array.from(a.aAlong.data).join(), '0,3,3,7', 'how far along each stretch starts and ends');
  assert(a.aFrom.instanced && a.aAlong.size === 2);
  assertEqual(JSON.stringify(line.material.uniforms.uLine()), '[0.01,0]', 'eight pixels of a picture 400 high: half of it as a part of the height');
  assertEqual(Array.from(line.material.uniforms.uColor.value).join(), '1,0,0,1');
  assertEqual(JSON.stringify(Array.from(line.material.uniforms.uDash.value)), '[0,0,0,7]');
  assertEqual(line.node.pickable, false);
  line.set({ closed: true });
  assertEqual(g.instances, 3); assertEqual(Array.from(a.aAlong.data).slice(4).join(), '7,12', 'closed: one more, back to the start');
  line.set({ points: [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 5, 0], closed: false, pairs: true });
  assertEqual(g.instances, 2); assertEqual(Array.from(a.aAlong.data).join(), '0,1,0,3', 'pairs: each stretch measured from its own start');
  line.set({ points: G.catmullRom([[0, 0, 0], [1, 1, 0], [2, 0, 0]]), pairs: false });
  assertEqual(g.instances, 64, 'a curve is read at 65 places');
  line.set({ points: G.catmullRom([[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], { closed: true }) });
  assertEqual(g.instances, 64, 'a closed curve closes the line');
  assert(dist(Array.from(a.aTo.data).slice(-3), Array.from(a.aFrom.data).slice(0, 3)) < 1e-6);
  line.set({ points: G.wires(G.box(1, 1, 1), 1) });
  assertEqual(g.instances, 12, 'the edges of a box: twelve stretches');
  line.set({ points: [[0, 0], [1, 0]], width: 0.5, opacity: 0.5, dash: 0.2, offset: 0.1 });
  assertEqual(JSON.stringify(Array.from(line.material.uniforms.uDash.value).map((v) => Math.round(v * 100) / 100)), '[0.2,0.2,0.1,1]', 'a gap as long as the dash unless it is given');
  assertEqual(line.material.blend, 'alpha');
  const world = G.createLine(lights, { points: [[0, 0, 0], [1, 0, 0]], width: 0.5, units: 'world' });
  assertEqual(JSON.stringify(world.material.uniforms.uLine()), '[0.25,1]');
  assertEqual(G.createLine(lights, {}).node.geometry.instances, 0, 'no points: nothing to draw');
  const out = translate({ vertex: line.material.vertex, fragment: line.material.fragment, defines: line.material.defines });
  assert(out.vertex.length > 300 && out.attributes.map((x) => x.name).join() === 'position,aFrom,aTo,aAlong', 'the WebGPU renderer understands it: ' + out.attributes.map((x) => x.name).join());
});

t('SH5: a sprite keeps its picture\'s shape, a cut puts its planes into a material\'s shader, and a level of detail does not flicker at a boundary', async () => {
  const { G } = await glForTests();
  const lights = G.createLights();
  const s = G.createSprite(lights, { map: { width: 200, height: 100 }, size: 2, rotation: 0.5, center: [0.5, 0] });
  assertEqual(Array.from(s.material.uniforms.uSize.value).join(), '4,2,0,0', 'a size of one number is the height: the width follows the picture');
  assertEqual(Array.from(s.material.uniforms.uTurn.value).join(), '0.5,0.5,0'); assertEqual(s.material.defines.MAP, 1);
  s.set({ size: [1, 3], attenuate: false, opacity: 0.4 });
  assertEqual(Array.from(s.material.uniforms.uSize.value).join(), '1,3,1,0'); assertEqual(s.material.blend, 'alpha'); assertEqual(s.material.depthWrite, false);
  s.set({ opacity: 1, alphaTest: 0.5 });
  assert(s.material.blend === null && s.material.depthWrite === true, 'with a cut-off it is solid: it writes depth and needs no sorting');
  const plain = G.createSprite(lights, { color: '#00ff00' });
  assert(!plain.material.defines.MAP && Array.from(plain.material.uniforms.uColor.value).join() === '0,1,0,1');
  for (const m of [s.material, plain.material]) assert(translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }).fragment.length > 200, 'the WebGPU renderer understands it');
  // a cut
  const std = G.standard(lights, { color: '#ffffff' }), before = std.fragment;
  const cut = G.clip(std, [[1, 0, 0, 0], { normal: [0, 1, 0], point: [0, 0.5, 0] }]);
  assert(cut === std && cut.fragment !== before && cut.fragment.startsWith('uniform vec4 uClip[2];') && /void main\(\) \{\n  for \(int i = 0; i < 2; i\+\+\) if \(dot\(vec4\(vW, 1\.0\), uClip\[i\]\) < 0\.0\) discard;/.test(cut.fragment), 'the planes are tested first thing in the shader');
  assertEqual(Array.from(cut.uniforms.uClip.value).join(), '1,0,0,0,0,1,0,-0.5', 'a plane by a point and a direction becomes four numbers');
  assert((cut.fragment.match(/in vec3 vW;/g) || []).length === 1, 'a surface that knows its place in the world is not told twice');
  cut.clip([[0, 0, 1, 2]]);
  assertEqual(Array.from(cut.uniforms.uClip.value).join(), '0,0,1,2,0,0,0,1', 'fewer planes later: the rest cut nothing');
  const flat = G.clip(G.basic(lights, {}), [[0, 1, 0, 0]]);
  assert(/^uniform vec4 uClip\[1\];\nin vec3 vW;\n/.test(flat.fragment), 'a plain surface is told where it is');
  for (const m of [cut, flat]) assert(translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }).fragment.length > 200, 'the WebGPU renderer understands a cut surface');
  // levels of detail
  const d = [10, 30];
  assertEqual([0, 9.9, 10, 29, 30, 500].map((x) => G.levelOf(x, d)).join(), '0,0,1,1,2,2');
  assertEqual(G.levelOf(10.5, d, 0) + ',' + G.levelOf(11.5, d, 0), '0,1', 'going away, a level holds a little past its boundary');
  assertEqual(G.levelOf(9.5, d, 1) + ',' + G.levelOf(8.5, d, 1), '1,0', 'and coming back, a little short of it');
  assertEqual(G.levelOf(35, d, 0) + ',' + G.levelOf(5, d, 2) + ',' + G.levelOf(28, d, 2) + ',' + G.levelOf(26, d, 2), '2,0,2,1');
  assertEqual(G.levelOf(10.5, d, 0, 0), 1, 'no slack: at the boundary');
});

t('SH6: <Line>, <Sprite> and <LOD> in a scene: made with the scene\'s lights, following state, and one level shown at a time', async () => {
  const { G, mountWith, find } = await glForTests();
  globalThis.__levels = [];
  const m = await mountWith(`
    component App() {
      state far = 3
      state wide = 2
      render {
        <div>
          <button id="b" on:click={ far = 30, wide = 6 }>{ "go" }</button>
          <Scene camera={ { position: [0, 0, far], lookAt: [0, 0, 0] } } onCreated={ globalThis.__created }>
            <Line name="route" points={ [[0, 0, 0], [1, 0, 0], [1, 1, 0]] } width={ wide } color="#ffcc00" dash={ 0.2 } />
            <Sprite name="mark" color="#ff0000" size={ 0.5 } position={ [0, 2, 0] } />
            <LOD name="tree" distances={ [10, 20] } onChange={ (l) => globalThis.__levels.push(l) }>
              <Mesh name="fine" geometry="sphere" />
              <Mesh name="plain" geometry="box" />
            </LOD>
          </Scene>
        </div>
      }
    }`, {}, 'Line, Sprite, LOD');
  const route = find(m.scene, 'route'), mark = find(m.scene, 'mark'), tree = find(m.scene, 'tree');
  const line = route.children[0], sprite = mark.children[0];
  assert(line && line.geometry.instances === 2 && line.material.uniforms.uSunDir === m.api().lights.uniforms.uSunDir, 'a line of two stretches, made with the scene\'s lights');
  assertEqual(line.material.uniforms.uDash.value[0], 0.2);
  assert(sprite && sprite.material.uniforms.uSize.value[1] === 0.5 && mark.position[1] === 2, 'a sprite under its own node, where it was put');
  m.step();
  assertEqual([find(m.scene, 'fine').visible, find(m.scene, 'plain').visible].join(), 'true,false', 'near: the fine one');
  const w0 = line.material.uniforms.uLine()[0];
  m.app.querySelector('#b').click(); await flush(); m.step();
  assert(Math.abs(line.material.uniforms.uLine()[0] / w0 - 3) < 1e-9, 'the width follows state');
  assertEqual([find(m.scene, 'fine').visible, find(m.scene, 'plain').visible].join(), 'false,false', 'beyond the last distance: neither');
  assertEqual(globalThis.__levels.join(), '0,2', 'onChange hears of each change');
  assert(tree.children.length === 2);
  m.unmount(); delete globalThis.__levels;
});
