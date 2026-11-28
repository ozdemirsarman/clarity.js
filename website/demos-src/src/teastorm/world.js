// teastorm/world.js — the things on the table: a tulip-shaped tea glass on its saucer, the tea in
// it, a spoon, two cubes of sugar, the table and the dim room behind. Everything is turned on a
// lathe from a few points or cut from boxes (the skill pack's build.js): there are no model files.

import { Geometry, Node, material, lathe, box, sphere, cylinder, plane, ground, translate, scale, rotateX, quat } from '@clarity-js/gl';
import { curve, solid, disc, tube } from '../../../../skills/clarity-gl-models/recipes/build.js';
import { SOLID_V, SOLID_F, BODY_V, BODY_F, SURFACE_V, SURFACE_F, GLASS_F, TWISTER_V, TWISTER_F } from './glsl.js';
import { LEVEL } from './sim.js';

export const TABLE_Y = -0.024;

// the outside of the glass, foot to lip: narrow at the waist, the way it is held
const OUTSIDE = curve([[0.245, 0], [0.268, 0.03], [0.302, 0.11], [0.318, 0.22], [0.304, 0.34], [0.264, 0.47], [0.234, 0.57], [0.238, 0.66], [0.262, 0.8], [0.296, 0.93], [0.312, 1]], 6);
const WALL = 0.016, FLOOR = 0.06;
/** The radius of the glass's outside at height y. */
export function radiusAt(y) {
  for (let i = 0; i < OUTSIDE.length - 1; i++) {
    const a = OUTSIDE[i], b = OUTSIDE[i + 1];
    if (y <= b[1]) return a[0] + (b[0] - a[0]) * Math.max(0, (y - a[1]) / Math.max(1e-6, b[1] - a[1]));
  }
  return OUTSIDE[OUTSIDE.length - 1][0];
}
/** The radius of the surface of the tea. */
export const TEA_RADIUS = radiusAt(LEVEL) - WALL - 0.002;

function glassShape() {
  const inside = [];
  for (let i = 0; i <= 40; i++) { const y = 1 - (1 - FLOOR) * (i / 40); inside.push([radiusAt(y) - WALL, y]); }
  // up the outside, over the lip, down the inside: one closed skin
  return lathe([[0, 0], [0.2, 0], ...OUTSIDE, [0.307, 1.006], [0.3, 1.004], ...inside, [0.16, FLOOR - 0.004], [0, FLOOR - 0.004]], 120);
}
function teaShape() {
  const side = [[0, FLOOR], [0.15, FLOOR]];
  for (let i = 0; i <= 36; i++) { const y = FLOOR + 0.004 + (LEVEL - FLOOR - 0.004) * (i / 36); side.push([radiusAt(y) - WALL - 0.003, y]); }
  side[side.length - 1][1] = LEVEL;
  return lathe(side, 96);
}
function saucerShape() {
  const under = curve([[0.27, TABLE_Y], [0.31, -0.016], [0.45, 0.006], [0.6, 0.034], [0.628, 0.046]], 5);
  const over = curve([[0.622, 0.058], [0.6, 0.05], [0.45, 0.022], [0.32, 0.004], [0.27, 0]], 5);
  return lathe([[0, TABLE_Y], ...under, [0.633, 0.054], ...over, [0, 0]], 96);
}
function spoonShape() {
  // lying along +z: the bowl at the near end, the handle running away from it, a little wider at its far end
  const bowl = scale(sphere(1, 3), 0.085, 0.014, 0.125);
  const handle = rotateX(cylinder(1, 1, 14, { top: 1.7 }), Math.PI / 2);
  for (let i = 0; i < handle.length; i += 3) { handle[i] *= 0.013; handle[i + 1] *= 0.0065; handle[i + 2] = 0.1 + (handle[i + 2] + 0.5) * 1.14; }
  return [...bowl, ...handle];
}
/** U: the uniform boxes every material shares (the room's light, the weather, the state of the tea). */
export function buildWorld(U) {
  const root = new Node();
  const mat = (fragment, defines = {}, { uniforms = {}, ...how } = {}) => material({ vertex: SOLID_V, fragment, uniforms: { ...U, ...uniforms }, defines, ...how });

  const wall = new Node(solid(plane(12, 6), 0), mat(SOLID_F, { WALL: 1 }));
  wall.position = [0, 1.4, -3.4];
  const table = new Node(solid(translate(ground(9, 9), 0, TABLE_Y, 0), 0), mat(SOLID_F, { TABLE: 1 }));
  const saucer = new Node(solid(saucerShape(), 50), mat(SOLID_F, { SAUCER: 1 }));

  const sugarGeo = solid(box(0.085, 0.085, 0.085), 0), sugarMat = mat(SOLID_F, { SUGAR: 1 });
  const sugar = [[0.43, 0.066, 0.2, 0.5], [0.475, 0.071, 0.07, -0.25]].map(([x, y, z, turn]) => {
    const n = new Node(sugarGeo, sugarMat);
    n.position = [x, y, z]; n.rotation = [0.06, turn, 0.03];
    return n;
  });

  const spoon = new Node(solid(spoonShape(), 60), mat(SOLID_F, { SPOON: 1 }));
  spoon.quaternion = quat.create();

  const tea = new Node(solid(teaShape(), 60), material({ vertex: BODY_V, fragment: BODY_F, uniforms: U }));
  const surface = new Node(new Geometry({ attributes: { position: { data: new Float32Array(disc(34, 96, 0.8)) } } }),
    material({ vertex: SURFACE_V, fragment: SURFACE_F, uniforms: U, cull: 'none' }));

  // the far wall of the glass is drawn before what is inside it, the near wall after
  const glassGeo = solid(glassShape(), 55);
  const far = new Node(glassGeo, mat(GLASS_F, {}, { uniforms: { uSide: { value: 0.45 } }, blend: 'alpha', depthWrite: false, cull: 'front' }));
  const near = new Node(glassGeo, mat(GLASS_F, {}, { uniforms: { uSide: { value: 1 } }, blend: 'alpha', depthWrite: false, cull: 'back' }));
  far.order = 1; near.order = 40;

  const column = { value: [LEVEL, 1.6, 0, 1] };
  const column3d = new Geometry({ attributes: { position: { data: new Float32Array(tube(30, 20)) } } });
  const twister = (defines) => {
    const n = new Node(column3d, material({ vertex: TWISTER_V, fragment: TWISTER_F, uniforms: { ...U, uColumn: column }, defines, blend: 'add', depthWrite: false, cull: 'none' }));
    n.order = 8; n.visible = false;
    return n;
  };
  const spout = twister({}), whirl = twister({ FIRE: 1 });

  root.add(wall, table, saucer, ...sugar, tea, surface, spoon, far, spout, whirl, near);

  /** Stand the spoon in the glass: its bowl near the bottom, its handle leaning on the lip at `angle`. Returns where its tip is. */
  const tip = [0, 0, 0], dir = [0, 0, 0];
  function placeSpoon(angle, lean = 1) {
    const c = Math.cos(angle), s = Math.sin(angle), foot = [-c * 0.1 * lean, 0.14, -s * 0.1 * lean], lip = [c * (radiusAt(1) - WALL - 0.012), 1.0, s * (radiusAt(1) - WALL - 0.012)];
    dir[0] = lip[0] - foot[0]; dir[1] = lip[1] - foot[1]; dir[2] = lip[2] - foot[2];
    const l = Math.hypot(dir[0], dir[1], dir[2]);
    quat.look(spoon.quaternion, dir, [c, 0.2, s]);
    spoon.position = foot;
    for (let i = 0; i < 3; i++) tip[i] = foot[i] + (dir[i] / l) * 1.24;
    return tip;
  }
  placeSpoon(-0.35);

  return { root, spoon, placeSpoon, column, spout, whirl, tea, surface };
}
