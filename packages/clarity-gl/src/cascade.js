// @clarity-js/gl — the sun's shadow near and far: cascades. A scene has them when it is given this module:
//
//   import { Scene, DirectionalLight, cascaded } from '@clarity-js/gl'
//   <Scene shadows cascades={ cascaded }>
//     <DirectionalLight castShadow cascades={ 3 } shadowDistance={ 150 } />
//   </Scene>
//
// (A page that never asks does not carry the code.) One shadow map covers a square round the sun's
// target. With cascades the shadow follows the camera instead: what the eye sees, out to
// `distance`, is cut into two to four slices, nearer ones thinner, and each gets a map of `size`
// to itself, so a stick at the eye's feet has a sharp shadow and a tower far away still has one.
// The maps share one texture, a square of four, which the lit materials read as they read one map.
//
//   cascaded(lights, renderer, root, { cascades: 3, camera, distance: 150 })     // by hand, in place of lights.castShadows()

import { Camera } from './gl.js';
import { depthMaterial } from './lit.js';

const kept = new WeakMap();

/**
 * Draw the sun's shadow in `cascades` maps (2 to 4) that follow `camera`. Call before drawing the
 * scene, every frame it may have changed. size: of each map; layers: meshes that share a bit with
 * it cast; reach: how far towards the sun things that cast are looked for; spread (0…1): how much
 * thinner the near slices are (0: all as deep as each other).
 */
export function cascaded(lights, renderer, root, { cascades = 3, camera, distance = 100, size = 1024, layers = 2, bias = 0.04, reach = 100, spread = 0.75 } = {}) {
  const u = lights.uniforms, n = Math.max(2, Math.min(4, Math.floor(cascades))), full = size * 2;
  let s = kept.get(lights);
  if (!s || s.size !== full || s.of !== renderer) {
    s?.target.dispose();
    s = { size: full, of: renderer, target: renderer.target(full, full, { depth: 'shadow' }), cameras: [new Camera(), new Camera(), new Camera(), new Camera()], depth: depthMaterial(), dispose() { s.target.dispose(); kept.delete(lights); } };
    kept.set(lights, s);
    lights._owned.add(s);
  }
  const d = u.uSunDir.value, up = Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0];
  // across and up, as the sun sees it
  let rx = up[1] * d[2] - up[2] * d[1], ry = up[2] * d[0] - up[0] * d[2], rz = up[0] * d[1] - up[1] * d[0];
  const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
  const ux = d[1] * rz - d[2] * ry, uy = d[2] * rx - d[0] * rz, uz = d[0] * ry - d[1] * rx;
  const w = camera.world, eye = camera.position, tan = Math.tan(camera.fov * Math.PI / 360), k = tan * tan * (1 + camera.aspect * camera.aspect);
  const first = camera.near, last = Math.max(first * 2, Math.min(distance, camera.far));
  renderer.setTarget(s.target); renderer.clear(0, 0, 0, 0);
  for (let i = 0, a = first; i < n; i++) {
    const f = (i + 1) / n, b = i === n - 1 ? last : spread * first * Math.pow(last / first, f) + (1 - spread) * (first + (last - first) * f);
    // the ball round this slice of the view: on the line of sight, and the same size whichever way the eye turns
    const z = Math.min(b, 0.5 * (a + b) * (1 + k)), r = Math.sqrt((b - z) * (b - z) + b * b * k), texel = 2 * r / size;
    const cx = eye[0] - w[8] * z, cy = eye[1] - w[9] * z, cz = eye[2] - w[10] * z;
    // moved by whole texels of its map only, so the edges of shadows do not swim as the eye moves
    const sx = Math.round((cx * rx + cy * ry + cz * rz) / texel) * texel, sy = Math.round((cx * ux + cy * uy + cz * uz) / texel) * texel, sz = cx * d[0] + cy * d[1] + cz * d[2];
    const mx = rx * sx + ux * sy + d[0] * sz, my = ry * sx + uy * sy + d[1] * sz, mz = rz * sx + uz * sy + d[2] * sz;
    const cam = s.cameras[i];
    cam.ortho(-r, r, -r, r, 0.1, 2 * r + reach);
    cam.place([mx + d[0] * (r + reach), my + d[1] * (r + reach), mz + d[2] * (r + reach)], [mx, my, mz], up);
    renderer.viewport((i & 1) * size, (i >> 1) * size, size, size);
    renderer.render(root, cam, { override: s.depth, layers });
    u.uSunVP.value.set(cam.viewProjection, i * 16);
    u.uSunTile.value.set([(i & 1) * 0.5, (i >> 1) * 0.5, 0.5, Math.max(1, texel / 0.02)], i * 4);   // coarser texels: a longer step off the surface
    a = b;
  }
  renderer.viewport();
  u.tSunShadow.value = s.target.depthTexture; u.uSunShadow.value = [n, 1 / full, bias];
  if (!u.tLampShadow.value) lights._lampless(renderer);
  return lights;
}
