// A solid made from a few lines (src/solid.js), as files: a .glb to load, and a picture of it from four sides to look
// at before it is kept. For tools (the command line, an agent): this runs in Node.

import { writeGLB } from './model.js';
import { encodePNG } from './png.js';

/**
 * A solid's triangles → a .glb file's bytes: one mesh with its corners, the way they face and their colours, and one
 * material. mesh: { position, normal, index, color? } as buildSolid gives it.
 *   name = 'solid', roughness = 0.6, metalness = 0
 */
export function solidGLB(mesh, { name = 'solid', roughness = 0.6, metalness = 0 } = {}) {
  const count = mesh.position.length / 3, wide = count > 65535, index = wide ? (mesh.index instanceof Uint32Array ? mesh.index : Uint32Array.from(mesh.index)) : (mesh.index instanceof Uint16Array ? mesh.index : Uint16Array.from(mesh.index));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.position.length; i++) { const v = mesh.position[i], a = i % 3; if (v < min[a]) min[a] = v; if (v > max[a]) max[a] = v; }
  const parts = [], views = [], accessors = [], attributes = {};
  let at = 0;
  const put = (array, target, accessor, role) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    views.push({ buffer: 0, byteOffset: at, byteLength: bytes.length, target });
    accessors.push({ bufferView: views.length - 1, ...accessor });
    if (role) attributes[role] = accessors.length - 1;
    parts.push([at, bytes]);
    at += Math.ceil(bytes.length / 4) * 4;
    return accessors.length - 1;
  };
  put(mesh.position, 34962, { componentType: 5126, count, type: 'VEC3', min, max }, 'POSITION');
  if (mesh.normal) put(mesh.normal, 34962, { componentType: 5126, count, type: 'VEC3' }, 'NORMAL');
  if (mesh.color) put(mesh.color, 34962, { componentType: 5126, count, type: 'VEC3' }, 'COLOR_0');
  const indices = put(index, 34963, { componentType: wide ? 5125 : 5123, count: index.length, type: 'SCALAR' });
  const bin = new Uint8Array(at);
  for (const [where, bytes] of parts) bin.set(bytes, where);
  return writeGLB({
    json: {
      asset: { version: '2.0', generator: 'Clarity (solid)' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0 }],
      meshes: [{ name, primitives: [{ attributes, indices, material: 0, mode: 4 }] }],
      materials: [{ name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], roughnessFactor: roughness, metallicFactor: metalness } }],
      accessors, bufferViews: views, buffers: [{ byteLength: bin.length }],
    },
    bin,
  });
}

// the four sides it is looked at from: what is to the right, what is up, and what comes towards the eye
const SIDES = [
  { name: 'front', right: [1, 0, 0], up: [0, 1, 0], near: [0, 0, 1] },
  { name: 'right', right: [0, 0, -1], up: [0, 1, 0], near: [1, 0, 0] },
  { name: 'top', right: [1, 0, 0], up: [0, 0, -1], near: [0, 1, 0] },
  { name: 'corner', right: [0.7071, 0, -0.7071], up: [-0.4082, 0.8165, -0.4082], near: [0.5774, 0.5774, 0.5774] },
];
const LIGHT = (() => { const l = [0.35, 0.8, 0.5], n = Math.hypot(...l); return l.map((v) => v / n); })();
const toByte = (v) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v))));      // linear light → what a screen is given (near enough for a look)

/**
 * A picture of the solid from four sides, as RGBA: front and right above, top and a corner view below, each drawn to
 * the same scale with no vanishing point, lit from above. → { width, height, data, sides: ['front', 'right', 'top', 'corner'] }
 *   size = 256      each of the four, in pixels          background = [0.93, 0.94, 0.96]
 */
export function solidPicture(mesh, { size = 256, background = [0.93, 0.94, 0.96] } = {}) {
  const W = size * 2, data = new Uint8Array(W * W * 4), P = mesh.position, N = mesh.normal, C = mesh.color, I = mesh.index;
  const bg = background.map(toByte);
  for (let i = 0; i < W * W; i++) { data[i * 4] = bg[0]; data[i * 4 + 1] = bg[1]; data[i * 4 + 2] = bg[2]; data[i * 4 + 3] = 255; }
  // one scale for all four: the longest way across the solid, seen from anywhere
  let cx = 0, cy = 0, cz = 0; const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { if (P[i + a] < min[a]) min[a] = P[i + a]; if (P[i + a] > max[a]) max[a] = P[i + a]; }
  cx = (min[0] + max[0]) / 2; cy = (min[1] + max[1]) / 2; cz = (min[2] + max[2]) / 2;
  const across = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1, scale = (size * 0.9) / across;
  const depth = new Float32Array(size * size), sx = new Float32Array(P.length / 3), sy = new Float32Array(P.length / 3), sz = new Float32Array(P.length / 3);
  SIDES.forEach((side, s) => {
    const ox = (s % 2) * size, oy = Math.floor(s / 2) * size, { right: R, up: U, near: D } = side;
    depth.fill(-Infinity);
    for (let v = 0, i = 0; i < P.length; i += 3, v++) {
      const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz;
      sx[v] = size / 2 + (x * R[0] + y * R[1] + z * R[2]) * scale;
      sy[v] = size / 2 - (x * U[0] + y * U[1] + z * U[2]) * scale;
      sz[v] = x * D[0] + y * D[1] + z * D[2];
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2];
      const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
      if (area >= 0) continue;                                                     // faces away (y runs down the picture)
      const x0 = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), x1 = Math.min(size - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c])));
      const y0 = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), y1 = Math.min(size - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const wa = ((sx[b] - px) * (sy[c] - py) - (sx[c] - px) * (sy[b] - py)) / area, wb = ((sx[c] - px) * (sy[a] - py) - (sx[a] - px) * (sy[c] - py)) / area, wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * sz[a] + wb * sz[b] + wc * sz[c], k = y * size + x;
        if (z <= depth[k]) continue;
        depth[k] = z;
        let nx = 0, ny = 1, nz = 0;
        if (N) { nx = wa * N[a * 3] + wb * N[b * 3] + wc * N[c * 3]; ny = wa * N[a * 3 + 1] + wb * N[b * 3 + 1] + wc * N[c * 3 + 1]; nz = wa * N[a * 3 + 2] + wb * N[b * 3 + 2] + wc * N[c * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
        // lit from above and a little from the eye, so that a side that faces down is still seen
        const lit = 0.28 + 0.52 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) + 0.2 * Math.max(0, nx * D[0] + ny * D[1] + nz * D[2]);
        const o = ((oy + y) * W + ox + x) * 4;
        for (let ch = 0; ch < 3; ch++) data[o + ch] = toByte((C ? wa * C[a * 3 + ch] + wb * C[b * 3 + ch] + wc * C[c * 3 + ch] : 0.8) * lit);
      }
    }
  });
  // a hairline between the four
  for (let i = 0; i < W; i++) for (const o of [(size * W + i) * 4, (i * W + size) * 4]) { data[o] = data[o + 1] = data[o + 2] = 200; }
  return { width: W, height: W, data, sides: SIDES.map((s) => s.name) };
}

/** The same picture as a PNG file's bytes. */
export function solidPNG(mesh, options) { return encodePNG(solidPicture(mesh, options)); }
