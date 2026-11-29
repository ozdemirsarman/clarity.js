// @clarity-js/gl — shadows from lamps: point lights and spot lights.
//
//   import { Scene, SpotLight, PointLight, lampShadows } from '@clarity-js/gl'
//   <Scene shadows lamps={ lampShadows }>
//     <SpotLight position={ [0, 4, 0] } target={ [0, 0, 0] } angle={ 35 } castShadow />
//     <PointLight position={ [2, 1, 0] } castShadow />
//   </Scene>
//
// (A page that never asks does not carry the code.) The lamps share one shadow map of six tiles:
// a cone looks one way and takes one, a lamp that shines all round looks six ways and takes six.
// So: up to six cones, or one lamp all round. A lamp that does not fit casts no shadow.
// In a loop of your own: lampShadows(lights, renderer, root, { which: [0, 2] }) before the scene is drawn.

import { Camera } from './gl.js';
import { depthMaterial, POINT_LIGHTS, LAMP_TILES } from './lit.js';

const kept = new WeakMap();
const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
let warned = false;

/**
 * Draw the shadow maps of the lamps numbered in `which` (as given to lights.point() and lights.spot()).
 * size: a tile's width in texels (512). layers: meshes whose `layers` share a bit cast. bias: how far
 * to step off a surface before asking, in the world's units (0.05). far: how far a lamp with no
 * reach of its own is taken to shine (60).
 */
export function lampShadows(lights, renderer, root, { which = [], size = 512, layers = 2, bias = 0.05, near = 0.05, far = 60 } = {}) {
  const u = lights.uniforms, cone = u.uPointCone.value;
  let s = kept.get(lights);
  if (!s || s.size !== size || s.of !== renderer) {
    s?.target.dispose();
    s = { size, of: renderer, target: renderer.target(size * 3, size * 2, { depth: 'shadow' }), cameras: WAYS.map(() => new Camera()), depth: depthMaterial(), dispose() { s.target.dispose(); kept.delete(lights); } };
    kept.set(lights, s);
    lights._owned.add(s);
  }
  for (let i = 0; i < POINT_LIGHTS; i++) cone[i * 4 + 1] = cone[i * 4 + 2] = 0;
  renderer.setTarget(s.target); renderer.clear(0, 0, 0, 0);
  let tile = 0;
  for (const i of which) {
    const lamp = lights._lamps[i];
    if (!lamp || !lamp.on) continue;
    const need = lamp.cone ? 1 : 6;
    if (tile + need > LAMP_TILES) { if (!warned) { warned = true; console.warn('[clarity-gl] the lamps\' shadow map is full (six cones, or one lamp that shines all round): the others cast no shadow'); } continue; }
    const p = lamp.position, reach = lamp.reach > 0 ? lamp.reach : far;
    for (let f = 0; f < need; f++) {
      const cam = s.cameras[tile + f], d = lamp.cone ? lamp.dir : WAYS[f], x = (tile + f) % 3, y = ((tile + f) / 3) | 0;
      cam.perspective(lamp.cone ? Math.min(170, lamp.angle * 2 + 4) : 94, 1, near, reach);      // a little wider than it needs: the soft edge of a shadow looks past the edge of its tile
      cam.place(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]);
      renderer.viewport(x * size, y * size, size, size);
      renderer.render(root, cam, { override: s.depth, layers });
      u.uLampVP.value.set(cam.viewProjection, (tile + f) * 16);
      u.uLampTile.value.set([x / 3, y / 2, 1 / 3, 1 / 2], (tile + f) * 4);
    }
    cone[i * 4 + 1] = tile; cone[i * 4 + 2] = need; cone[i * 4 + 3] = bias;
    tile += need;
  }
  renderer.viewport();
  u.tLampShadow.value = s.target.depthTexture; u.uLampMap.value = size;
  return lights;
}
