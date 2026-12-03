/**
 * Clarity.js — soft bodies for the physics kit: a block of jelly, a ball that squashes.
 *
 * A soft body is points held together: each to its neighbours (so it keeps its shape), and all of
 * them by the room they enclose (so that what is pressed in on one side bulges out on another, as a
 * thing full of water or air does). It plugs into a world made with createPhysics() and is stepped
 * with it, by the same rules as cloth: plain numbers, no clock, no chance, only + − × ÷ and square
 * roots inside a step, so the same world and the same steps give the same result everywhere, and
 * snapshot() and restore() keep it. The bodies of the world push it (planes, boxes, balls and
 * capsules; a mesh of triangles is passed through); it does not push them back.
 *
 *   import { createPhysics } from '@ozsarman/clarityjs/physics'
 *   import { softBody } from '@ozsarman/clarityjs/soft'
 *
 *   const jelly = softBody(world, { shape: 'box', size: [1, 1, 1], segments: 4, position: [0, 3, 0], stiffness: 0.5 })
 *   const ball = softBody(world, { shape: 'ball', radius: 0.4, position: [2, 3, 0], pressure: 1.3 })
 *   jelly.positions                    // where every point is now: <SoftBody of={ jelly }> in @clarity-js/gl draws it
 *   ball.push([0, 6, 0])               // a kick: metres a second, to all of it
 */

import { quatFromEuler } from './physics.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function rotate(q, v) {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
const unturn = (q, v) => rotate([-q[0], -q[1], -q[2], q[3]], v);

// a block: a lattice of points; its skin, two triangles to a square, each turned outwards
function block(size, seg) {
  const [nx, ny, nz] = seg, at = (i, j, k) => (k * (ny + 1) + j) * (nx + 1) + i, points = [], uvs = [], links = [], tris = [];
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { points.push((i / nx - 0.5) * size[0], (j / ny - 0.5) * size[1], (k / nz - 0.5) * size[2]); uvs.push(i / nx, 1 - j / ny); }
  // 0: to a neighbour along an edge; 1: across a square or a cell (what keeps it from leaning over)
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = at(i, j, k);
    if (i < nx) links.push(a, at(i + 1, j, k), 0);
    if (j < ny) links.push(a, at(i, j + 1, k), 0);
    if (k < nz) links.push(a, at(i, j, k + 1), 0);
    if (i < nx && j < ny) links.push(a, at(i + 1, j + 1, k), 1, at(i + 1, j, k), at(i, j + 1, k), 1);
    if (j < ny && k < nz) links.push(a, at(i, j + 1, k + 1), 1, at(i, j + 1, k), at(i, j, k + 1), 1);
    if (i < nx && k < nz) links.push(a, at(i + 1, j, k + 1), 1, at(i + 1, j, k), at(i, j, k + 1), 1);
    if (i < nx && j < ny && k < nz) links.push(a, at(i + 1, j + 1, k + 1), 1, at(i + 1, j, k), at(i, j + 1, k + 1), 1, at(i, j + 1, k), at(i + 1, j, k + 1), 1, at(i, j, k + 1), at(i + 1, j + 1, k), 1);
  }
  const quad = (a, b, c, d) => tris.push(a, b, c, a, c, d);     // a → b along one way, a → d along the other: it faces their cross
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { quad(at(nx, j, k), at(nx, j + 1, k), at(nx, j + 1, k + 1), at(nx, j, k + 1)); quad(at(0, j, k), at(0, j, k + 1), at(0, j + 1, k + 1), at(0, j + 1, k)); }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { quad(at(i, ny, k), at(i, ny, k + 1), at(i + 1, ny, k + 1), at(i + 1, ny, k)); quad(at(i, 0, k), at(i + 1, 0, k), at(i + 1, 0, k + 1), at(i, 0, k + 1)); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { quad(at(i, j, nz), at(i + 1, j, nz), at(i + 1, j + 1, nz), at(i, j + 1, nz)); quad(at(i, j, 0), at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0)); }
  return { points, uvs, links, tris };
}
// a ball: a skin of points round a middle one, which every point of the skin is also held to (so it does not fold in on itself)
function ball(radius, seg) {
  const round = Math.max(6, seg), rings = Math.max(3, Math.round(seg / 2)), points = [0, radius, 0], uvs = [0.5, 0], links = [], tris = [];
  const at = (r, s) => 1 + (r - 1) * round + ((s % round) + round) % round;        // ring 1 … rings − 1, a point round it
  for (let r = 1; r < rings; r++) for (let s = 0; s < round; s++) {
    const t = (r / rings) * Math.PI, p = (s / round) * 2 * Math.PI;
    points.push(radius * Math.sin(t) * Math.cos(p), radius * Math.cos(t), radius * Math.sin(t) * Math.sin(p)); uvs.push(s / round, r / rings);
  }
  const south = points.length / 3, middle = south + 1;
  points.push(0, -radius, 0, 0, 0, 0); uvs.push(0.5, 1, 0.5, 0.5);
  for (let s = 0; s < round; s++) {
    links.push(0, at(1, s), 0, south, at(rings - 1, s), 0);
    tris.push(0, at(1, s + 1), at(1, s), south, at(rings - 1, s), at(rings - 1, s + 1));
    for (let r = 1; r < rings; r++) {
      links.push(at(r, s), at(r, s + 1), 0);
      if (r < rings - 1) { links.push(at(r, s), at(r + 1, s), 0, at(r, s), at(r + 1, s + 1), 1, at(r, s + 1), at(r + 1, s), 1); tris.push(at(r, s), at(r, s + 1), at(r + 1, s + 1), at(r, s), at(r + 1, s + 1), at(r + 1, s)); }
    }
  }
  for (let i = 0; i < middle; i++) links.push(middle, i, 2);       // 2: to the middle
  return { points, uvs, links, tris, middle };
}

/**
 * A soft body in `world`.
 *   shape      'box' (a block: size [1, 1, 1], segments 3 or [x, y, z]: how many cells each way) or
 *              'ball' (radius 0.5, segments 12: points round it)
 *   position, rotation   where it starts ([0, 0, 0]; heading, pitch, roll as the bodies of the world)
 *   mass       all of it, in kilograms (1)
 *   stiffness  how firmly each point is held to its neighbours, 0 … 1 (0.5: jelly; 1: rubber)
 *   volume     how firmly it keeps the room it encloses, 0 … 1 (1); pressure: how much of that room it wants, as a
 *              share of what it was made with (1; a ball pumped up: 1.3)
 *   bounce     how much of the speed it meets a thing with it leaves with, 0 … 1 (0: jelly lands and stays; 0.6: a rubber ball)
 *   damping (0.01), iterations (8), friction (0.5), thickness (0.02: how far its skin keeps from what it touches),
 *   pins       points held where they are: indices, or { index, body, at } to hold one to a body
 * → { positions, indices, uvs, count, version, volume (the room it encloses now), rest (the room it was made with),
 *     centre(), moved(), push(velocity), pin(index, body, at), unpin(index), normals(out), remove() }
 * `positions`, `indices`, `uvs`, `normals()` and `version` are what <SoftBody> (and <Cloth>) draw from.
 */
export function softBody(world, { shape = 'box', size = [1, 1, 1], radius = 0.5, segments = shape === 'ball' ? 12 : 3, position = [0, 0, 0], rotation = [0, 0, 0], mass = 1, stiffness = 0.5, volume = 1, pressure = 1, bounce = 0, damping = 0.01, iterations = 8, friction = 0.5, thickness = 0.02, pins = [] } = {}) {
  const P = world && world._plug;
  if (!P) throw new Error('[clarity] softBody: give the world createPhysics() made');
  if (shape !== 'box' && shape !== 'ball') throw new Error(`[clarity] softBody: shape is 'box' or 'ball', not ${JSON.stringify(shape)}`);
  const made = shape === 'ball' ? ball(radius, segments) : block(size, Array.isArray(segments) ? segments.map((s) => Math.max(1, s | 0)) : [1, 1, 1].map(() => Math.max(1, segments | 0)));
  const n = made.points.length / 3, q = quatFromEuler(...rotation);
  const X = new Float64Array(n * 3), O = new Float64Array(n * 3), inv = new Float64Array(n).fill(n / mass);
  for (let i = 0; i < n; i++) { const p = rotate(q, [made.points[i * 3], made.points[i * 3 + 1], made.points[i * 3 + 2]]); for (let d = 0; d < 3; d++) X[i * 3 + d] = O[i * 3 + d] = p[d] + position[d]; }
  // each link: two points, how far apart they were made, how firmly it holds (across a square a little less, so the block can shear and come back).
  // `stiffness` is what a whole step puts right of a link's stretch; a pass puts right its share of that, so more passes are not a harder body
  const firm = 1 - Math.pow(1 - Math.min(0.999, Math.max(0, stiffness)), 1 / Math.max(1, iterations));
  const L = new Float64Array((made.links.length / 3) * 4);
  for (let k = 0, o = 0; k < made.links.length; k += 3, o += 4) {
    const i = made.links[k], j = made.links[k + 1], dx = X[i * 3] - X[j * 3], dy = X[i * 3 + 1] - X[j * 3 + 1], dz = X[i * 3 + 2] - X[j * 3 + 2];
    L[o] = i; L[o + 1] = j; L[o + 2] = Math.sqrt(dx * dx + dy * dy + dz * dz); L[o + 3] = firm * (made.links[k + 2] === 0 ? 1 : made.links[k + 2] === 1 ? 0.7 : 0.3);
  }
  const indices = Uint32Array.from(made.tris), uvs = Float32Array.from(made.uvs), positions = new Float32Array(n * 3), G = new Float64Array(n * 3);
  // the room the skin encloses: a sixth of each triangle's box with the origin, added up (and, with `grad`, how it changes as each point moves)
  const room = (grad) => {
    let v = 0;
    if (grad) G.fill(0);
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k] * 3, b = indices[k + 1] * 3, c = indices[k + 2] * 3;
      const ax = X[a], ay = X[a + 1], az = X[a + 2], bx = X[b], by = X[b + 1], bz = X[b + 2], cx = X[c], cy = X[c + 1], cz = X[c + 2];
      const bcx = by * cz - bz * cy, bcy = bz * cx - bx * cz, bcz = bx * cy - by * cx;
      v += ax * bcx + ay * bcy + az * bcz;
      if (grad) {
        G[a] += bcx; G[a + 1] += bcy; G[a + 2] += bcz;
        G[b] += cy * az - cz * ay; G[b + 1] += cz * ax - cx * az; G[b + 2] += cx * ay - cy * ax;
        G[c] += ay * bz - az * by; G[c + 1] += az * bx - ax * bz; G[c + 2] += ax * by - ay * bx;
      }
    }
    return v / 6;
  };
  const rest = room(false), held = new Map(), met = new Float64Array(n * 4);       // what a point met this step: which way the thing faces
  const state = { touching: false, done: false, speed: 0, came: [0, 0, 0], dt: 1 / 60 };
  const body = {
    positions, indices, uvs, count: n, version: 0, thickness, rest, volume: rest, pressure, shape,
    /** Its middle: the mean of its points. */
    centre() { const c = [0, 0, 0]; for (let i = 0; i < n; i++) { c[0] += X[i * 3]; c[1] += X[i * 3 + 1]; c[2] += X[i * 3 + 2]; } return [c[0] / n, c[1] / n, c[2] / n]; },
    /** How fast it moved in the last step, on average: metres a step, as a vector. */
    moved() { const c = [0, 0, 0]; for (let i = 0; i < n * 3; i++) c[i % 3] += X[i] - O[i]; return [c[0] / n, c[1] / n, c[2] / n]; },
    /** Give all of it a push: `velocity` in metres a second, added to what it has; `dt` the step the world is stepped with (1 / 60). */
    push(velocity, dt = 1 / 60) { for (let i = 0; i < n; i++) if (inv[i]) for (let d = 0; d < 3; d++) O[i * 3 + d] -= velocity[d] * dt; return body; },
    /** Hold point `index` where it is now, or to `body` (at: where on it, its own space; none: where the point is now). */
    pin(index, to = null, at = null) {
      const p = [X[index * 3], X[index * 3 + 1], X[index * 3 + 2]];
      held.set(index, to ? { body: to, at: at ? [...at] : unturn(to.quaternion, [p[0] - to.position[0], p[1] - to.position[1], p[2] - to.position[2]]) } : { place: at ? [...at] : p });
      inv[index] = 0; return body;
    },
    /** Let point `index` go. */
    unpin(index) { held.delete(index); inv[index] = n / mass; return body; },
    /** A normal for every point of its skin (the way it faces there, outwards), for drawing it lit. */
    normals(out = new Float32Array(n * 3)) {
      out.fill(0);
      for (let k = 0; k < indices.length; k += 3) {
        const a = indices[k] * 3, b = indices[k + 1] * 3, c = indices[k + 2] * 3;
        const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
        const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
        for (const v of [a, b, c]) { out[v] += fx; out[v + 1] += fy; out[v + 2] += fz; }
      }
      for (let i = 0; i < n; i++) { const l = Math.sqrt(out[i * 3] * out[i * 3] + out[i * 3 + 1] * out[i * 3 + 1] + out[i * 3 + 2] * out[i * 3 + 2]) || 1; out[i * 3] /= l; out[i * 3 + 1] /= l; out[i * 3 + 2] /= l; }
      return out;
    },
    remove() { const i = P.after.indexOf(step); if (i >= 0) P.after.splice(i, 1); const k = P.extras.indexOf(kept); if (k >= 0) P.extras.splice(k, 1); return body; },
  };
  for (const p of pins) typeof p === 'number' ? body.pin(p) : body.pin(p.index, p.body ?? null, p.at ?? null);
  const copy = () => { for (let i = 0; i < n * 3; i++) positions[i] = X[i]; body.version++; };
  copy();

  // a body of the world as a shape a point is kept out of
  function keepOut(i, b, pad) {
    const sh = b.shape, x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2];
    let out = null;
    if (sh.type === 'plane') { const d = sh.normal[0] * x + sh.normal[1] * y + sh.normal[2] * z - sh.offset; if (d < pad) out = [x + sh.normal[0] * (pad - d), y + sh.normal[1] * (pad - d), z + sh.normal[2] * (pad - d)]; }
    else {
      const l = unturn(b.quaternion, [x - b.position[0], y - b.position[1], z - b.position[2]]);
      let m = null;
      if (sh.type === 'sphere') { const d = Math.sqrt(dot(l, l)), r = sh.radius + pad; if (d < r && d > 1e-12) m = [l[0] * r / d, l[1] * r / d, l[2] * r / d]; }
      else if (sh.type === 'capsule') { const cy = Math.max(-sh.half, Math.min(sh.half, l[1])), e = [l[0], l[1] - cy, l[2]], d = Math.sqrt(dot(e, e)), r = sh.radius + pad; if (d < r && d > 1e-12) m = [e[0] * r / d, cy + e[1] * r / d, e[2] * r / d]; }
      else if (sh.type === 'box') {
        const h = [sh.half[0] + pad, sh.half[1] + pad, sh.half[2] + pad];
        if (Math.abs(l[0]) < h[0] && Math.abs(l[1]) < h[1] && Math.abs(l[2]) < h[2]) {          // inside: out through the nearest face
          const g = [h[0] - Math.abs(l[0]), h[1] - Math.abs(l[1]), h[2] - Math.abs(l[2])], k = g[0] <= g[1] && g[0] <= g[2] ? 0 : g[1] <= g[2] ? 1 : 2;
          m = [...l]; m[k] = l[k] >= 0 ? h[k] : -h[k];
        }
      }
      if (m) { const w = rotate(b.quaternion, m); out = [w[0] + b.position[0], w[1] + b.position[1], w[2] + b.position[2]]; }
    }
    if (!out) return;
    // friction: of what the point moved this step along the surface, a share is taken back
    let nx = out[0] - x, ny = out[1] - y, nz = out[2] - z;
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const mx = x - O[i * 3], my = y - O[i * 3 + 1], mz = z - O[i * 3 + 2], along = mx * nx + my * ny + mz * nz;
    if (bounce > 0 && met[i * 4 + 3] === 0) { met[i * 4] = nx; met[i * 4 + 1] = ny; met[i * 4 + 2] = nz; met[i * 4 + 3] = 1; }
    X[i * 3] = out[0] - (mx - nx * along) * friction; X[i * 3 + 1] = out[1] - (my - ny * along) * friction; X[i * 3 + 2] = out[2] - (mz - nz * along) * friction;
  }
  const reach = (b) => { const s = b.shape; return s.type === 'sphere' ? s.radius : s.type === 'capsule' ? s.radius + s.half : s.type === 'box' ? Math.sqrt(s.half[0] * s.half[0] + s.half[1] * s.half[1] + s.half[2] * s.half[2]) : Infinity; };

  function step(dt) {
    const g = world.gravity, dt2 = dt * dt, keep = 1 - damping;
    for (let i = 0; i < n; i++) {
      if (!inv[i]) continue;
      for (let d = 0; d < 3; d++) { const k = i * 3 + d, x = X[k], v = (x - O[k]) * keep; O[k] = x; X[k] = x + v + g[d] * dt2; }
    }
    for (const [i, h] of held) {                             // pinned points: where they are held
      const p = h.body ? rotate(h.body.quaternion, h.at).map((v, d) => v + h.body.position[d]) : h.place;
      for (let d = 0; d < 3; d++) { O[i * 3 + d] = X[i * 3 + d]; X[i * 3 + d] = p[d]; }
    }
    const near = world.bodies.filter((b) => b.shape.type !== 'mesh');
    for (let it = 0; it < iterations; it++) {
      for (let k = 0; k < L.length; k += 4) {
        const i = L[k], j = L[k + 1], wi = inv[i], wj = inv[j];
        if (!(wi + wj)) continue;
        const dx = X[j * 3] - X[i * 3], dy = X[j * 3 + 1] - X[i * 3 + 1], dz = X[j * 3 + 2] - X[i * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1e-12) continue;
        const s = (L[k + 3] * (d - L[k + 2])) / (d * (wi + wj));
        X[i * 3] += dx * s * wi; X[i * 3 + 1] += dy * s * wi; X[i * 3 + 2] += dz * s * wi;
        X[j * 3] -= dx * s * wj; X[j * 3 + 1] -= dy * s * wj; X[j * 3 + 2] -= dz * s * wj;
      }
      if (volume > 0) {
        // the room it encloses: too little, and every point of the skin moves the way that gives the most room back
        const c = room(true) - rest * body.pressure;
        let sum = 0;
        for (let i = 0; i < n; i++) if (inv[i]) sum += inv[i] * (G[i * 3] * G[i * 3] + G[i * 3 + 1] * G[i * 3 + 1] + G[i * 3 + 2] * G[i * 3 + 2]) / 36;
        if (sum > 1e-18) { const lam = -volume * c / sum; for (let i = 0; i < n; i++) if (inv[i]) { const s = lam * inv[i] / 6; X[i * 3] += G[i * 3] * s; X[i * 3 + 1] += G[i * 3 + 1] * s; X[i * 3 + 2] += G[i * 3 + 2] * s; } }
      }
      if (it === iterations - 1 || it % 2 === 1) for (const b of near) {
        const far = reach(b) + thickness;
        for (let i = 0; i < n; i++) {
          if (!inv[i]) continue;
          if (far !== Infinity && (Math.abs(X[i * 3] - b.position[0]) > far || Math.abs(X[i * 3 + 1] - b.position[1]) > far || Math.abs(X[i * 3 + 2] - b.position[2]) > far)) continue;
          keepOut(i, b, thickness);
        }
      }
    }
    // a bounce: a body of points gives back little of the speed it lands with (what it is squashed by is spent in it), so
    // the share it is told to leave with is given to all of it at once, at the moment it has stopped going in
    if (bounce > 0) {
      let hits = 0, nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0, free = 0;
      for (let i = 0; i < n; i++) {
        if (met[i * 4 + 3] !== 0) { hits++; nx += met[i * 4]; ny += met[i * 4 + 1]; nz += met[i * 4 + 2]; met[i * 4 + 3] = 0; }
        if (inv[i]) { free++; mx += X[i * 3] - O[i * 3]; my += X[i * 3 + 1] - O[i * 3 + 1]; mz += X[i * 3 + 2] - O[i * 3 + 2]; }
      }
      if (free) { mx /= free; my /= free; mz /= free; }
      if (!hits) { state.touching = false; state.came = [mx, my, mz]; }
      else {
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
        if (!state.touching) { state.touching = true; state.done = false; state.speed = Math.min(0, state.came[0] * nx + state.came[1] * ny + state.came[2] * nz) / state.dt; }
        const out = mx * nx + my * ny + mz * nz, want = -bounce * state.speed * dt, fall = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) * dt2;
        if (!state.done && out >= 0) {
          state.done = true;
          if (want > out + 4 * fall) { const more = want - out; for (let i = 0; i < n; i++) if (inv[i]) { O[i * 3] -= nx * more; O[i * 3 + 1] -= ny * more; O[i * 3 + 2] -= nz * more; } }
        }
      }
      state.dt = dt;
    }
    body.volume = room(false);
    copy();
  }
  P.after.push(step);
  const kept = {
    save: () => ({ X: Array.from(X), O: Array.from(O), pressure: body.pressure, state: { ...state, came: [...state.came] }, held: [...held].map(([i, h]) => [i, h.body ? h.body.id : null, h.at ?? h.place]) }),
    load: (o) => { X.set(o.X); O.set(o.O); body.pressure = o.pressure; Object.assign(state, o.state, { came: [...o.state.came] }); body.volume = room(false); copy(); },
  };
  P.extras.push(kept);
  return body;
}
