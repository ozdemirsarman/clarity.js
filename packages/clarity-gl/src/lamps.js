// @clarity-js/gl — shadows from lamps: point lights and spot lights.
//
//   import { Scene, SpotLight, PointLight, lampShadows } from '@clarity-js/gl'
//   <Scene shadows lamps={ lampShadows }>
//     <SpotLight position={ [0, 4, 0] } target={ [0, 0, 0] } angle={ 35 } castShadow />
//     <PointLight position={ [2, 1, 0] } castShadow />
//   </Scene>
//
// (A page that never asks does not carry the code.) The lamps share one shadow map cut into tiles:
// a cone looks one way and takes one, a lamp that shines all round looks six ways and takes six.
// Every lamp of the eight can cast: the map grows to hold them (three tiles by two while one lamp
// all round, or up to six cones, is all there is; six tiles across after that), and its tiles
// shrink where the GPU's largest texture would not hold them at the size asked. Each tile is the
// scene drawn once more, every frame: eight lamps all round are forty-eight drawings.
// In a loop of your own: lampShadows(lights, renderer, root, { which: [0, 2] }) before the scene is drawn.

import { Camera } from './gl.js';
import { depthMaterial, POINT_LIGHTS, LAMP_WAYS, LAMP_FOV, lampUp } from './lit.js';

const kept = new WeakMap();

/**
 * Where each casting lamp's tiles go: lamps all round first, a block of three by two each, then the cones, one
 * each. `lamps`: [{ cone }] → { cols, rows, at: [[column, row] of each lamp's first tile] }. Three tiles across
 * while that holds everything in two rows (the map then is what it was when it had six tiles); six after that.
 */
export function lampTiles(lamps) {
  const round = lamps.filter((l) => !l.cone).length, cones = lamps.length - round;
  const cols = round <= 1 && round * 6 + cones <= 6 ? 3 : 6, each = cols / 3, top = Math.ceil(round / each) * 2;
  let r = 0, c = 0;
  const at = lamps.map((l) => (l.cone ? null : [(r % each) * 3, ((r++ / each) | 0) * 2]));
  for (let i = 0; i < lamps.length; i++) if (lamps[i].cone) { at[i] = [c % cols, top + ((c / cols) | 0)]; c++; }
  return { cols, rows: Math.max(2, top + Math.ceil(cones / cols)), at };
}

/**
 * Draw the shadow maps of the lamps numbered in `which` (as given to lights.point() and lights.spot()).
 * size: a tile's width in texels (512; less where the map would be larger than `most` allows). layers:
 * meshes whose `layers` share a bit cast. bias: how far to step off a surface before asking, in the
 * world's units (0.05). far: how far a lamp with no reach of its own is taken to shine (60). most: the
 * widest and tallest the whole map may be, in texels (4096, which every GPU that draws WebGL2 has).
 */
export function lampShadows(lights, renderer, root, { which = [], size = 512, layers = 2, bias = 0.05, near = 0.05, far = 60, most = 4096 } = {}) {
  const u = lights.uniforms, cone = u.uPointCone.value;
  const casting = which.filter((i) => lights._lamps[i] && lights._lamps[i].on), plan = lampTiles(casting.map((i) => lights._lamps[i]));
  while (size > 64 && Math.max(plan.cols, plan.rows) * size > most) size >>= 1;
  let s = kept.get(lights);
  if (!s || s.size !== size || s.of !== renderer || s.cols !== plan.cols || s.rows !== plan.rows) {
    s?.target.dispose();
    const cameras = s ? s.cameras : LAMP_WAYS.map(() => new Camera()), depth = s ? s.depth : depthMaterial();
    if (s) lights._owned.delete(s);
    s = { size, of: renderer, cols: plan.cols, rows: plan.rows, target: renderer.target(size * plan.cols, size * plan.rows, { depth: 'shadow' }), cameras, depth, dispose() { s.target.dispose(); kept.delete(lights); } };
    kept.set(lights, s);
    lights._owned.add(s);
  }
  for (let i = 0; i < POINT_LIGHTS; i++) cone[i * 4 + 2] = 0;
  renderer.setTarget(s.target); renderer.clear(0, 0, 0, 0);
  const w = 1 / plan.cols, h = 1 / plan.rows;
  casting.forEach((i, k) => {
    const lamp = lights._lamps[i], p = lamp.position, reach = lamp.reach > 0 ? lamp.reach : far, [col, row] = plan.at[k], need = lamp.cone ? 1 : 6;
    for (let f = 0; f < need; f++) {
      const cam = s.cameras[f], d = lamp.cone ? lamp.dir : LAMP_WAYS[f], x = col + (f % 3), y = row + ((f / 3) | 0);
      cam.perspective(lamp.cone ? Math.min(170, lamp.angle * 2 + 4) : LAMP_FOV, 1, near, reach);      // a little wider than it needs: the soft edge of a shadow looks past the edge of its tile
      cam.place(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], lampUp(d));
      renderer.viewport(x * size, y * size, size, size);
      renderer.render(root, cam, { override: s.depth, layers });
      if (lamp.cone) u.uLampVP.value.set(cam.viewProjection, i * 16);
    }
    u.uLampTile.value.set([col * w, row * h, w, h], i * 4);
    if (!lamp.cone) { cone[i * 4] = near; cone[i * 4 + 1] = reach; }     // a lamp all round: the shader works its six looks out from these
    cone[i * 4 + 2] = need; cone[i * 4 + 3] = bias;
  });
  renderer.viewport();
  u.tLampShadow.value = s.target.depthTexture; u.uLampMap.value = size;
  return lights;
}
