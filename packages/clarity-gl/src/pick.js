// @clarity-js/gl — picking: which mesh a ray meets, and where on it.
//
//   const { origin, direction } = camera.ray(x, y)        // a point on the screen, −1 … 1
//   const hit = raycast(scene, origin, direction)[0]      // the nearest thing, or undefined
//   hit.node, hit.point, hit.normal, hit.distance, hit.triangle
//
// Every triangle of every visible mesh is tried, after a sphere around the whole geometry (so a
// mesh the ray passes by costs one test). A mesh moved by bones is tried where its bones have
// put it. A face the material does not draw (its back, unless cull is 'none') is not hit.
// Copies drawn by instancing, lines and points are not picked; neither is a node with
// `pickable = false`.

import { mat4 } from './math.js';

const inverse = mat4.create();
let moved = new Float32Array(0);

/** The sphere around a geometry's corners, kept until its positions change. */
function bound(geo, pos) {
  let b = geo._bound;
  if (b && b.version === pos.version) return b;
  const p = pos.data;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  let r = 0;
  for (let i = 0; i < p.length; i += 3) r = Math.max(r, (p[i] - cx) ** 2 + (p[i + 1] - cy) ** 2 + (p[i + 2] - cz) ** 2);
  return (geo._bound = { version: pos.version, x: cx, y: cy, z: cz, r2: r });
}

/** A skinned mesh's corners where its bones have put them, in the world. */
function pose(geo, skin, world, p) {
  const n = p.length / 3, at = geo.attributes.skinIndex.data, wt = geo.attributes.skinWeight.data, m = skin.update().matrices;
  if (moved.length < p.length) moved = new Float32Array(p.length);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    let sx = 0, sy = 0, sz = 0, sum = 0;
    for (let k = 0; k < 4; k++) {
      const w = wt[i * 4 + k];
      if (!w) continue;
      const o = at[i * 4 + k] * 16;
      sx += w * (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]); sy += w * (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]); sz += w * (m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]);
      sum += w;
    }
    if (sum > 0) { moved[i * 3] = sx / sum; moved[i * 3 + 1] = sy / sum; moved[i * 3 + 2] = sz / sum; }
    else { moved[i * 3] = world[0] * x + world[4] * y + world[8] * z + world[12]; moved[i * 3 + 1] = world[1] * x + world[5] * y + world[9] * z + world[13]; moved[i * 3 + 2] = world[2] * x + world[6] * y + world[10] * z + world[14]; }
  }
  return moved;
}

/**
 * Everything the ray meets under `root`, nearest first.
 * `direction` has length 1 (camera.ray() gives it so); `distance` is then in world units.
 * layers: only nodes that share a bit with this mask. far: nothing beyond this distance.
 * → [{ node, distance, point, normal, triangle }]: `normal` is the face's, in the world, towards the ray's side.
 */
export function raycast(root, origin, direction, { layers = -1, far = Infinity } = {}) {
  const hits = [];
  if (!root.parent) root.updateWorld(null);
  visit(root, origin, direction, layers, far, hits);
  return hits.sort((a, b) => a.distance - b.distance);
}

function visit(node, O, D, layers, far, hits) {
  if (!node.visible || node.pickable === false) return;
  const geo = node.geometry, pos = geo && geo.attributes.position;
  if (pos && node.material && (node.layers & layers) && geo.mode === 'triangles' && geo.instances === undefined && pos.size === 3) {
    const w = node.world, skinned = node.skin && geo.attributes.skinIndex && geo.attributes.skinWeight;
    let ox = O[0], oy = O[1], oz = O[2], dx = D[0], dy = D[1], dz = D[2], p = pos.data, near = true;
    if (skinned) p = pose(geo, node.skin, w, p);
    else {
      // take the ray into the mesh's own space: the distance along it stays the same number
      const m = mat4.invert(inverse, w);
      ox = m[0] * O[0] + m[4] * O[1] + m[8] * O[2] + m[12]; oy = m[1] * O[0] + m[5] * O[1] + m[9] * O[2] + m[13]; oz = m[2] * O[0] + m[6] * O[1] + m[10] * O[2] + m[14];
      dx = m[0] * D[0] + m[4] * D[1] + m[8] * D[2]; dy = m[1] * D[0] + m[5] * D[1] + m[9] * D[2]; dz = m[2] * D[0] + m[6] * D[1] + m[10] * D[2];
      const b = bound(geo, pos), cx = ox - b.x, cy = oy - b.y, cz = oz - b.z, c = cx * cx + cy * cy + cz * cz - b.r2;
      if (c > 0) { const a = dx * dx + dy * dy + dz * dz, h = cx * dx + cy * dy + cz * dz; near = h < 0 && h * h - a * c >= 0; }
    }
    if (near) {
      const index = geo.index && geo.index.data, count = Math.min(geo.count, index ? index.length : p.length / 3), cull = node.material.cull;
      // which side of a face is drawn: a mirrored mesh, or a material that culls the front, shows the other one
      const inside = (!skinned && w[0] * (w[5] * w[10] - w[6] * w[9]) - w[4] * (w[1] * w[10] - w[2] * w[9]) + w[8] * (w[1] * w[6] - w[2] * w[5]) < 0) !== (cull === 'front');
      let best = far, bi = -1;
      for (let i = 0; i + 2 < count; i += 3) {
        const a = (index ? index[i] : i) * 3, b = (index ? index[i + 1] : i + 1) * 3, c = (index ? index[i + 2] : i + 2) * 3;
        const ax = p[a], ay = p[a + 1], az = p[a + 2], e1x = p[b] - ax, e1y = p[b + 1] - ay, e1z = p[b + 2] - az, e2x = p[c] - ax, e2y = p[c + 1] - ay, e2z = p[c + 2] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if ((det > -1e-14 && det < 1e-14) || (cull !== 'none' && (det > 0) === inside)) continue;      // edge on, or a face that is not drawn
        const f = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * f;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * f;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * f;
        if (t > 1e-6 && t < best) { best = t; bi = i; }
      }
      if (bi >= 0) {
        // the face in the world, and its normal turned towards where the ray came from
        const P = [0, 1, 2].map((k) => {
          const j = (index ? index[bi + k] : bi + k) * 3, x = p[j], y = p[j + 1], z = p[j + 2];
          return skinned ? [x, y, z] : [w[0] * x + w[4] * y + w[8] * z + w[12], w[1] * x + w[5] * y + w[9] * z + w[13], w[2] * x + w[6] * y + w[10] * z + w[14]];
        });
        const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, s = (nx * D[0] + ny * D[1] + nz * D[2] < 0 ? 1 : -1) / (Math.hypot(nx, ny, nz) || 1);
        hits.push({ node, distance: best, point: [O[0] + D[0] * best, O[1] + D[1] * best, O[2] + D[2] * best], normal: [nx * s, ny * s, nz * s], triangle: bi / 3 });
      }
    }
  }
  for (const c of node.children) visit(c, O, D, layers, far, hits);
}
