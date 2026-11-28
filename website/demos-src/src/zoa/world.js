// zoa/world.js — the things: every polyp in the tank as one shape drawn many times, the rock they
// sit on, the sand, the glass, the water, the lamp, and the dark room round it all. No model
// files and no pictures: shapes are made here and coloured in ./glsl.js.

import { Geometry, Node, material, sphere, box, translate, quat, mat4, linear } from '@clarity-js/gl';
import { solid } from '../../../../skills/clarity-gl-models/recipes/build.js';
import { TANK, ROCKS, MORPHS, rockPoint } from './sim.js';
import { POLYP_V, POLYP_F, SOLID_V, ROCK_F, SAND_F, HAZE_F, PANE_V, GLASS_F, SURFACE_F, ROOM_F, DOT_V, DOT_F } from './glsl.js';

const TAU = Math.PI * 2;

/**
 * How each morph is painted. cols: mouth, the ring round it, the face, the rim, the skirt of
 * tentacles (the column takes a dulled face colour); glow: how strongly each answers blue light;
 * rings: where the ring, the face and the rim begin (0 the mouth … 1 the edge), and how strong
 * the fine lines on the face are. Drawn from how keepers and sellers describe them in words, who
 * do not always agree; a photograph of your own colony is the better authority.
 */
export const PAINT = {
  rasta: { cols: ['#7a5fd0', '#ff5a16', '#3cf53a', '#2438c8', '#c2a51e'], glow: [0.75, 1.1, 1.2, 0.7, 1.15], rings: [0.13, 0.5, 0.84, 0.6] },
  armor: { cols: ['#4a0810', '#c2142a', '#ffc531', '#7a1c2e', '#5e1626'], glow: [0.37, 0.81, 1.18, 0.37, 0.31], rings: [0.1, 0.48, 0.84, 0.6] },
  hornet: { cols: ['#1f6bff', '#39ff7a', '#7a35d6', '#9a3fe0', '#ff7a1a'], glow: [0.68, 1.18, 0.43, 0.5, 1.05], rings: [0.16, 0.26, 0.86, 0.4] },
  dragon: { cols: ['#ff7b1c', '#ff9a2a', '#2fe04f', '#b8ff2e', '#58ff5e'], glow: [1.05, 0.99, 1.05, 1.24, 1.05], rings: [0.2, 0.36, 0.84, 0.5] },
  chaos: { cols: ['#8a1020', '#f0352b', '#ff5a3c', '#19d8c2', '#ffe23a'], glow: [0.5, 0.81, 0.87, 1.05, 1.12], rings: [0.12, 0.42, 0.82, 0.7] },
  eagle: { cols: ['#178a3a', '#35e06a', '#ffe14a', '#b98a3a', '#7a5230'], glow: [0.62, 1.05, 1.12, 0.37, 0.25], rings: [0.12, 0.46, 0.8, 0.4] },
  melon: { cols: ['#a01c52', '#ff4f93', '#37d95a', '#2bbf4c', '#5df07a'], glow: [0.56, 0.99, 1.05, 0.99, 1.05], rings: [0.1, 0.52, 0.86, 0.5] },
  nuclear: { cols: ['#0f7a2a', '#2dff5a', '#46ff66', '#7dff7a', '#a8ff8a'], glow: [0.6, 0.95, 0.95, 1.0, 1.0], rings: [0.1, 0.3, 0.86, 0.3] },
};

/** One polyp, as corners that the vertex shader bends: a column, a disc of rings, two rows of tentacles. */
function polypShape(hi) {
  const SEG_C = hi ? 8 : 6, RINGS = hi ? 6 : 4, SEG_D = hi ? 24 : 14, COUNT = hi ? 42 : 24, ROWS = 3, SIDES = hi ? 4 : 3;
  const p = [], off = [], index = [];
  const corner = (part, s, ang, len, ox, oy) => { p.push(part, s, ang, len); off.push(ox, oy); return p.length / 4 - 1; };
  const quad = (a, b, c, d) => index.push(a, c, b, a, d, c);
  // the column
  const col = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < SEG_C; j++) col.push(corner(0, i / 2, (j / SEG_C) * TAU, 0, 0, 0));
  for (let i = 0; i < 2; i++) for (let j = 0; j < SEG_C; j++) quad(col[i * SEG_C + j], col[(i + 1) * SEG_C + j], col[(i + 1) * SEG_C + (j + 1) % SEG_C], col[i * SEG_C + (j + 1) % SEG_C]);
  // the disc: its face is the side that is seen from above
  const mid = corner(1, 0, 0, 0, 0, 0), ring = [];
  for (let i = 1; i <= RINGS; i++) for (let j = 0; j < SEG_D; j++) ring.push(corner(1, i / RINGS, (j / SEG_D) * TAU, 0, 0, 0));
  for (let j = 0; j < SEG_D; j++) index.push(mid, ring[(j + 1) % SEG_D], ring[j]);
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SEG_D; j++) quad(ring[i * SEG_D + j], ring[(i + 1) * SEG_D + j], ring[(i + 1) * SEG_D + (j + 1) % SEG_D], ring[i * SEG_D + (j + 1) % SEG_D]);
  // the tentacles: short, soft and blunt, as thick at the end as at the root, with a rounded tip; the odd ones a shorter inner row
  for (let t = 0; t < COUNT; t++) {
    const inner = t % 2, ang = ((t + 0.3 * Math.sin(t * 7.1)) / COUNT) * TAU, len = (inner ? 0.34 : 0.48) * (1 + 0.28 * Math.sin(t * 2.4 + 1) * Math.cos(t * 0.7)), at = [];
    for (let i = 0; i <= ROWS; i++) for (let b = 0; b < SIDES; b++) { const k = i / ROWS, r = 0.06 * (0.8 + 0.32 * Math.sin(k * 2.6)), a = (b / SIDES) * TAU; at.push(corner(2 + inner, k * 0.94, ang, len, Math.cos(a) * r, Math.sin(a) * r)); }
    for (let i = 0; i < ROWS; i++) for (let b = 0; b < SIDES; b++) quad(at[i * SIDES + b], at[(i + 1) * SIDES + b], at[(i + 1) * SIDES + (b + 1) % SIDES], at[i * SIDES + (b + 1) % SIDES]);
    const tip = corner(2 + inner, 1, ang, len, 0, 0);
    for (let b = 0; b < SIDES; b++) index.push(at[ROWS * SIDES + b], tip, at[ROWS * SIDES + (b + 1) % SIDES]);
  }
  return { aP: new Float32Array(p), aOff: new Float32Array(off), index: new Uint16Array(index) };
}

/**
 * Every polyp in the tank, in one draw call. update() sends how open and how grown each one is.
 * Only the polyps that have grown are drawn: they are kept together at the front of the buffers,
 * and a bud is added to the end, so a young tank costs a third of a full one.
 */
function createPolyps(U, sim, hi) {
  const shape = polypShape(hi), N = sim.count;
  const all = new Float32Array(N * 16), kind = new Float32Array(N * 2);            // where each polyp stands and which morph it is, by its number in the sim
  const matrices = new Float32Array(N * 16), inst = new Float32Array(N * 2), state = new Float32Array(N * 2), shown = [];
  const m = mat4.create(), q = quat.create(), twist = quat.create(), UP = [0, 1, 0];
  for (let i = 0; i < N; i++) {
    const n = [sim.nx[i], sim.ny[i], sim.nz[i]], axis = [n[2], 0, -n[0]], l = Math.hypot(axis[0], axis[2]);
    // stand it on the rock: its own up along the rock's normal, turned by its own chance about that
    if (l > 1e-4) quat.fromAxisAngle(q, [axis[0] / l, 0, axis[2] / l], Math.acos(Math.max(-1, Math.min(1, n[1])))); else quat.fromAxisAngle(q, UP, 0);
    const chance = (Math.sin(i * 12.9898) * 43758.5453) % 1, turn = Math.abs(chance), other = Math.abs((Math.sin(i * 78.233) * 12543.117) % 1);
    // no two alike: each leans its own way a little and is not quite round
    quat.multiply(q, q, quat.fromAxisAngle(twist, [Math.cos(other * TAU), 0, Math.sin(other * TAU)], 0.24 * turn));
    quat.multiply(q, q, quat.fromAxisAngle(twist, UP, turn * TAU));
    const s = sim.sz[i], oval = 0.1 * (other - 0.5) * 2;
    mat4.compose(m, [sim.px[i] - n[0] * s * 0.12, sim.py[i] - n[1] * s * 0.12, sim.pz[i] - n[2] * s * 0.12], q, [s * (1 + oval), s, s * (1 - oval)]);
    all.set(m, i * 16);
    kind[i * 2] = sim.colonies[sim.of[i]].morph; kind[i * 2 + 1] = turn;
  }
  const geometry = new Geometry({
    attributes: {
      aP: { data: shape.aP, size: 4 }, aOff: { data: shape.aOff, size: 2 },
      instanceMatrix: { data: matrices, size: 16, instanced: true, dynamic: true }, aInst: { data: inst, size: 2, instanced: true, dynamic: true }, aState: { data: state, size: 2, instanced: true, dynamic: true },
    },
    index: shape.index, instances: 0,
  });
  const cols = new Float32Array(48 * 4), rings = new Float32Array(8 * 4);
  MORPHS.forEach((morph, k) => {
    const paint = PAINT[morph.id], face = linear(paint.cols[2]);
    paint.cols.forEach((c, j) => { const v = linear(c); cols.set([v[0], v[1], v[2], paint.glow[j]], (k * 6 + j) * 4); });
    cols.set([face[0] * 0.22 + 0.11, face[1] * 0.22 + 0.085, face[2] * 0.22 + 0.1, 0.1], (k * 6 + 5) * 4);      // the column: the face colour, dulled
    rings.set(paint.rings, k * 4);
  });
  const node = new Node(geometry, material({ vertex: POLYP_V, fragment: POLYP_F, uniforms: { ...U.light, uGlow: U.uGlow, uFlow: U.uFlow, uCols: { value: cols }, uRings: { value: rings } }, cull: 'none' }));
  return {
    node, geometry, corners: shape.aP.length / 4, triangles: shape.index.length / 3,
    /** How many are drawn, and which polyp of the sim each one is. */
    get shown() { return shown; },
    update() {
      let grown = 0;
      for (let i = 0; i < N; i++) if (sim.grow[i] > 0) grown++;
      if (grown !== shown.length) {              // a bud (or a tank just filled): put the newcomers at the end
        const have = new Set(shown);
        for (let i = 0; i < N; i++) if (sim.grow[i] > 0 && !have.has(i)) { const k = shown.length; shown.push(i); matrices.set(all.subarray(i * 16, i * 16 + 16), k * 16); inst[k * 2] = kind[i * 2]; inst[k * 2 + 1] = kind[i * 2 + 1]; }
        geometry.instances = shown.length; geometry.touch('instanceMatrix'); geometry.touch('aInst');
      }
      for (let k = 0; k < shown.length; k++) { const i = shown[k]; state[k * 2] = sim.open[i]; state[k * 2 + 1] = sim.grow[i]; }
      geometry.touch('aState');
    },
    dispose() { geometry.dispose(); },
  };
}

/** A rock: a ball of triangles pushed out to the sim's own lumpy shape, so the polyps sit on what is drawn. */
function rockShape(rock, detail) {
  const tri = sphere(1, detail), p = [0, 0, 0];
  for (let i = 0; i < tri.length; i += 3) { rockPoint(rock, [tri[i], tri[i + 1], tri[i + 2]], p); tri[i] = p[0]; tri[i + 1] = p[1]; tri[i + 2] = p[2]; }
  return tri;
}

/** A flat rectangle as two triangles, with where each corner is across it (−1 … 1) for the glass to find its edges. */
function pane(a, b, c, d, normal) {
  const position = new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), n = new Float32Array(18), edge = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
  for (let i = 0; i < 6; i++) n.set(normal, i * 3);
  return new Geometry({ attributes: { position: { data: position }, normal: { data: n }, aEdge: { data: edge, size: 2 } } });
}

/** Soft dots that face the eye, placed by hand every frame: the food, which the sim moves. */
export function createDots(U, max) {
  const dot = new Float32Array(max * 4), tint = new Float32Array(max * 4);
  const geometry = new Geometry({
    attributes: { position: { data: new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), size: 2 }, aDot: { data: dot, size: 4, instanced: true, dynamic: true }, aTint: { data: tint, size: 4, instanced: true, dynamic: true } },
    instances: 0,
  });
  const node = new Node(geometry, material({ vertex: DOT_V, fragment: DOT_F, uniforms: U.light, blend: 'alpha', depthWrite: false, cull: 'none' }));
  node.order = 30;
  return {
    node, max,
    get count() { return geometry.instances; },
    /** Put dot i at (x, y, z), `size` across, in colour [r, g, b, a]. */
    set(i, x, y, z, size, c) { dot[i * 4] = x; dot[i * 4 + 1] = y; dot[i * 4 + 2] = z; dot[i * 4 + 3] = size; tint.set(c, i * 4); },
    commit(count) { geometry.instances = Math.min(max, count); geometry.touch('aDot'); geometry.touch('aTint'); },
    dispose() { geometry.dispose(); },
  };
}

export function buildWorld(U, sim, { quality = 'high' } = {}) {
  const hi = quality === 'high', root = new Node(), W = TANK.w / 2, D = TANK.d / 2, H = TANK.h, G = 0.03;
  const lit = (extra = {}) => ({ ...U.light, ...extra });

  // ── inside the water
  const rocks = new Node(solid(ROCKS.flatMap((r) => rockShape(r, hi ? 14 : 9)), 180), material({ vertex: SOLID_V, fragment: ROCK_F, uniforms: lit({ uGlow: U.uGlow, uMats: U.uMats }) }));
  const rockAt = new Float32Array(16), rockR = new Float32Array(16);
  ROCKS.forEach((r, i) => { rockAt.set(r.c, i * 4); rockR.set(r.r, i * 4); });
  const sandShape = [-W, TANK.sand, -D, -W, TANK.sand, D, W, TANK.sand, D, -W, TANK.sand, -D, W, TANK.sand, D, W, TANK.sand, -D];
  const sand = new Node(solid(sandShape, 0), material({ vertex: SOLID_V, fragment: SAND_F, uniforms: lit({ uRocks: { value: rockAt }, uRockR: { value: rockR } }) }));
  const polyps = createPolyps(U, sim, hi);
  // the light caught in the water: the back of the water's box, added over everything in it
  const haze = new Node(solid(translate(box(TANK.w, TANK.water, TANK.d), 0, TANK.water / 2, 0), 0), material({ vertex: SOLID_V, fragment: HAZE_F, uniforms: U.light, blend: 'add', depthTest: false, depthWrite: false, cull: 'front' }));
  haze.order = 20;
  const top = new Node(pane([-W, TANK.water, D], [W, TANK.water, D], [W, TANK.water, -D], [-W, TANK.water, -D], [0, 1, 0]), material({ vertex: PANE_V, fragment: SURFACE_F, uniforms: { uLamp: U.light.uLamp, uTime: U.light.uTime }, blend: 'add', depthWrite: false, cull: 'none' }));
  top.order = 35;

  // ── the glass: four panes and the floor of the tank; only light is added, so their order does not matter
  const glassMat = material({ vertex: PANE_V, fragment: GLASS_F, uniforms: { uLamp: U.light.uLamp, uSpill: U.uSpill }, blend: 'add', depthWrite: false, cull: 'none' });
  const glass = new Node();
  glass.add(
    new Node(pane([-W - G, 0, D + G], [W + G, 0, D + G], [W + G, H, D + G], [-W - G, H, D + G], [0, 0, 1]), glassMat),
    new Node(pane([W + G, 0, -D - G], [-W - G, 0, -D - G], [-W - G, H, -D - G], [W + G, H, -D - G], [0, 0, -1]), glassMat),
    new Node(pane([W + G, 0, D + G], [W + G, 0, -D - G], [W + G, H, -D - G], [W + G, H, D + G], [1, 0, 0]), glassMat),
    new Node(pane([-W - G, 0, -D - G], [-W - G, 0, D + G], [-W - G, H, D + G], [-W - G, H, -D - G], [-1, 0, 0]), glassMat),
  );
  for (const g of glass.children) g.order = 40;

  // ── the room: a cabinet under the tank, a wall behind it, the floor, and the lamp on its two arms
  const roomMat = (albedo, led = 0) => material({ vertex: SOLID_V, fragment: ROOM_F, uniforms: { uAlbedo: { value: albedo }, uSpill: U.uSpill, uLamp: U.light.uLamp, uLed: led ? U.uLed : { value: [0, 0, 0, 0] } } });
  const part = (shape, mat) => new Node(solid(shape, 0), mat);
  const room = new Node();
  room.add(
    part(translate(box(TANK.w + 0.36, 1.5, TANK.d + 0.3), 0, -0.76, 0), roomMat([0.16, 0.11, 0.075])),               // the cabinet
    part(translate(box(TANK.w + 0.1, 0.012, TANK.d + 0.1), 0, -0.004, 0), roomMat([0.02, 0.02, 0.022])),             // the mat the tank stands on
    part(translate(box(16, 9, 0.1), 0, 2.2, -D - 0.75), roomMat([0.3, 0.29, 0.28])),                                // the wall
    part(translate(box(16, 0.1, 9), 0, -1.56, 2), roomMat([0.2, 0.17, 0.14])),                                      // the floor
    part(translate(box(1.9, 0.06, 0.62), 0, 2.45, 0), roomMat([0.05, 0.05, 0.055], 1)),                             // the lamp
    part(translate(box(0.035, 0.035, D + 0.3), -0.62, 2.5, -D / 2 - 0.1), roomMat([0.05, 0.05, 0.055])),
    part(translate(box(0.035, 0.035, D + 0.3), 0.62, 2.5, -D / 2 - 0.1), roomMat([0.05, 0.05, 0.055])),
    part(translate(box(0.035, 0.56, 0.035), -0.62, 2.22, -D - 0.06), roomMat([0.05, 0.05, 0.055])),
    part(translate(box(0.035, 0.56, 0.035), 0.62, 2.22, -D - 0.06), roomMat([0.05, 0.05, 0.055])),
  );

  root.add(room, sand, rocks, polyps.node, haze, top, glass);
  return {
    root, polyps, rocks, sand, haze, glass, room,
    dispose() { polyps.dispose(); for (const n of [rocks, sand, haze, top, ...glass.children, ...room.children]) n.geometry?.dispose(); },
  };
}
