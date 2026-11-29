// @clarity-js/gl — picking: which mesh a ray meets, and where on it.
//
//   const { origin, direction } = camera.ray(x, y)        // a point on the screen, −1 … 1
//   const hit = raycast(scene, origin, direction)[0]      // the nearest thing, or undefined
//   hit.node, hit.point, hit.normal, hit.distance, hit.triangle
//
// Every triangle of every visible mesh is tried, after a sphere around the whole geometry (so a
// mesh the ray passes by costs one test). A mesh moved by bones is tried where its bones have
// put it. A face the material does not draw (its back, unless cull is 'none') is not hit.
// Copies drawn by instancing are picked one by one, and the hit says which: `hit.instance`.
// They are found where the geometry's `instanceMatrix` attribute puts them (what the package's
// materials read); a shader of your own that places its copies another way says where with
// `geometry.placeCopy = (i, m) => { …sixteen numbers into m… }`. Without either, copies are not
// picked. Lines and points are not picked; neither is a node with `pickable = false`.

import { mat4 } from './math.js';

const inverse = mat4.create(), copy = mat4.create(), placed = mat4.create();
let moved = new Float32Array(0);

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
 * → [{ node, distance, point, normal, triangle, instance }]: `normal` is the face's, in the world, towards the
 * ray's side; `instance` is which copy, where the mesh is drawn many times (otherwise it is not there).
 */
export function raycast(root, origin, direction, { layers = -1, far = Infinity } = {}) {
  const hits = [];
  if (!root.parent) root.updateWorld(null);
  visit(root, origin, direction, layers, far, hits);
  return hits.sort((a, b) => a.distance - b.distance);
}

// the nearest triangle of `p` the ray meets before `far`: its first index, and how far along (in `out`)
const found = [0, 0];
// A ray that runs exactly along the edge two triangles share is a hair outside both, as numbers go, and
// would pass between them: a ball looked at along a plane its edges lie in, from straight ahead. Each
// triangle takes a ten-millionth more than its own, so a closed shape has no cracks.
const EDGE = 1e-7;
function nearest(p, index, count, ox, oy, oz, dx, dy, dz, cull, inside, far) {
  let best = far, bi = -1;
  for (let i = 0; i + 2 < count; i += 3) {
    const a = (index ? index[i] : i) * 3, b = (index ? index[i + 1] : i + 1) * 3, c = (index ? index[i + 2] : i + 2) * 3;
    const ax = p[a], ay = p[a + 1], az = p[a + 2], e1x = p[b] - ax, e1y = p[b + 1] - ay, e1z = p[b + 2] - az, e2x = p[c] - ax, e2y = p[c + 1] - ay, e2z = p[c + 2] - az;
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
    if ((det > -1e-14 && det < 1e-14) || (cull !== 'none' && (det > 0) === inside)) continue;      // edge on, or a face that is not drawn
    const f = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * f;
    if (u < -EDGE || u > 1 + EDGE) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * f;
    if (v < -EDGE || u + v > 1 + EDGE) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * f;
    if (t > 1e-6 && t < best) { best = t; bi = i; }
  }
  found[0] = bi; found[1] = best;
  return bi >= 0;
}
// does the ray (in the space of the ball) pass through it?
const through = (b, ox, oy, oz, dx, dy, dz) => {
  const cx = ox - b.center[0], cy = oy - b.center[1], cz = oz - b.center[2], c = cx * cx + cy * cy + cz * cz - b.radius * b.radius;
  if (c <= 0) return true;
  const a = dx * dx + dy * dy + dz * dz, h = cx * dx + cy * dy + cz * dz;
  return h < 0 && h * h - a * c >= 0;
};
const mirrored = (w) => w[0] * (w[5] * w[10] - w[6] * w[9]) - w[4] * (w[1] * w[10] - w[2] * w[9]) + w[8] * (w[1] * w[6] - w[2] * w[5]) < 0;

function visit(node, O, D, layers, far, hits) {
  if (!node.visible || node.pickable === false) return;
  const geo = node.geometry, pos = geo && geo.attributes.position;
  const copies = geo && geo.instances !== undefined, each = copies && (geo.placeCopy || (geo.attributes.instanceMatrix && geo.attributes.instanceMatrix.size === 16 && geo.attributes.instanceMatrix.data));
  if (pos && pos.data && node.material && (node.layers & layers) && geo.mode === 'triangles' && (!copies || each) && pos.size === 3) {
    const skinned = !copies && node.skin && geo.attributes.skinIndex && geo.attributes.skinWeight, cull = node.material.cull;
    const index = geo.index && geo.index.data, count = Math.min(geo.count, index ? index.length : pos.data.length / 3), ball = geo._measure();
    // one mesh, or one copy of it: `w` is where it stands in the world
    const tryAt = (w, instance) => {
      let ox = O[0], oy = O[1], oz = O[2], dx = D[0], dy = D[1], dz = D[2], p = pos.data;
      if (skinned) p = pose(geo, node.skin, w, p);
      else {
        // take the ray into the mesh's own space: the distance along it stays the same number
        const m = mat4.invert(inverse, w);
        ox = m[0] * O[0] + m[4] * O[1] + m[8] * O[2] + m[12]; oy = m[1] * O[0] + m[5] * O[1] + m[9] * O[2] + m[13]; oz = m[2] * O[0] + m[6] * O[1] + m[10] * O[2] + m[14];
        dx = m[0] * D[0] + m[4] * D[1] + m[8] * D[2]; dy = m[1] * D[0] + m[5] * D[1] + m[9] * D[2]; dz = m[2] * D[0] + m[6] * D[1] + m[10] * D[2];
        if (ball && !through(ball, ox, oy, oz, dx, dy, dz)) return;
      }
      // which side of a face is drawn: a mirrored mesh, or a material that culls the front, shows the other one
      if (!nearest(p, index, count, ox, oy, oz, dx, dy, dz, cull, (!skinned && mirrored(w)) !== (cull === 'front'), far)) return;
      const bi = found[0], best = found[1];
      // the face in the world, and its normal turned towards where the ray came from
      const P = [0, 1, 2].map((k) => {
        const j = (index ? index[bi + k] : bi + k) * 3, x = p[j], y = p[j + 1], z = p[j + 2];
        return skinned ? [x, y, z] : [w[0] * x + w[4] * y + w[8] * z + w[12], w[1] * x + w[5] * y + w[9] * z + w[13], w[2] * x + w[6] * y + w[10] * z + w[14]];
      });
      const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, s = (nx * D[0] + ny * D[1] + nz * D[2] < 0 ? 1 : -1) / (Math.hypot(nx, ny, nz) || 1);
      const hit = { node, distance: best, point: [O[0] + D[0] * best, O[1] + D[1] * best, O[2] + D[2] * best], normal: [nx * s, ny * s, nz * s], triangle: bi / 3 };
      if (instance !== undefined) hit.instance = instance;
      hits.push(hit);
    };
    if (!copies) tryAt(node.world);
    else {
      // every copy stands where the node stands, moved by its own matrix; the nearest copy the ray meets is the hit
      const data = geo.placeCopy ? null : geo.attributes.instanceMatrix.data, n = Math.min(geo.instances, data ? data.length / 16 | 0 : Infinity), from = hits.length;
      for (let i = 0; i < n; i++) {
        if (data) for (let k = 0; k < 16; k++) copy[k] = data[i * 16 + k]; else geo.placeCopy(i, copy);
        tryAt(mat4.multiply(placed, node.world, copy), i);
      }
      if (hits.length - from > 1) { let best = from; for (let i = from + 1; i < hits.length; i++) if (hits[i].distance < hits[best].distance) best = i; const h = hits[best]; hits.length = from; hits.push(h); }
    }
  }
  for (const c of node.children) visit(c, O, D, layers, far, hits);
}
