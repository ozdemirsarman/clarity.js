/**
 * Clarity.js — the physics kit
 *
 * Bodies that fall, roll, slide, bounce and rest on each other, and a character that walks among
 * them. Plain numbers, no DOM, no clock of its own and no chance: the same bodies and the same steps
 * give the same world, to the last bit, in a browser, in a Node test and in a replay. (A step uses only
 * + − × ÷ and square roots, which every JavaScript engine rounds alike; sines and cosines are used once,
 * to turn a `rotation` into a quaternion when a body is made.)
 *
 *   import { createPhysics } from '@ozsarman/clarityjs/physics'
 *
 *   const world = createPhysics({ gravity: [0, -9.81, 0] })
 *   world.body({ shape: 'box', size: [20, 1, 20], position: [0, -0.5, 0] })               // no mass: it does not move
 *   const ball = world.body({ shape: 'sphere', radius: 0.4, position: [0, 4, 0], mass: 1, restitution: 0.5 })
 *   const crate = world.body({ shape: 'box', size: [1, 1, 1], position: [0.2, 6, 0], mass: 2 })
 *   const hero = world.character({ radius: 0.35, height: 1.7, position: [3, 1, 0] })
 *
 *   frame((dt) => {
 *     hero.move([input.x, input.z], { speed: 4, jump: pressed })
 *     world.step(dt)                         // fixed steps of `step` seconds inside; what is left waits for the next call
 *   })
 *   ball.position; ball.quaternion           // where it is now: give them to a <Mesh>, or put it in <Body of={ ball }>
 *
 * Shapes: 'sphere' (radius), 'box' (size: [w, h, d]), 'capsule' (radius, height: the length of its
 * middle, along y), 'plane' (normal, offset: an endless floor or wall; never moves) and 'mesh'
 * (positions, indices: triangles, for ground and walls; never moves). A body with no mass (or mass 0)
 * never moves; `kinematic: true` moves only as you move it.
 *
 * Joints (hinges, ball joints, glue), cars on wheels and cloth are in '@ozsarman/clarityjs/joints' (1.11), which
 * plugs into a world made here. What it does not do: soft bodies, and boxes against boxes on meshes beyond
 * their corners.
 *
 * Fast things do not pass through thin ones (1.12): a body that would move further in one step than half
 * its own thickness (its middle could cross something) is swept along its path first, as a ball as thick as its thinnest part, and stops
 * where it would first touch something; the contact then bounces it as any other. `continuous: false`
 * on a body (or on the world) turns this off.
 */

// ─── small vector arithmetic (arrays of three; quaternions [x, y, z, w]) ─────

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.sqrt(dot(a, a));
const unit = (a) => { const l = length(a); return l > 1e-12 ? scale(a, 1 / l) : [0, 1, 0]; };
const flat = (x, z) => Math.sqrt(x * x + z * z);
const madd = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

/** Turn v by quaternion q. */
function rotate(q, v) {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
const conj = (q) => [-q[0], -q[1], -q[2], q[3]];
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qnorm = (q) => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
/** Heading-pitch-roll in radians (y, then x, then z, as @clarity-js/gl turns a node) → quaternion. */
export function quatFromEuler(x = 0, y = 0, z = 0) {
  const cx = Math.cos(x / 2), sx = Math.sin(x / 2), cy = Math.cos(y / 2), sy = Math.sin(y / 2), cz = Math.cos(z / 2), sz = Math.sin(z / 2);
  return qnorm(qmul(qmul([0, sy, 0, cy], [sx, 0, 0, cx]), [0, 0, sz, cz]));
}
// the three axes of a turned body
const axes = (q) => [rotate(q, [1, 0, 0]), rotate(q, [0, 1, 0]), rotate(q, [0, 0, 1])];

// ─── shapes ──────────────────────────────────────────────────────────────────

function makeShape(o) {
  const type = o.shape || 'sphere';
  if (type === 'sphere') return { type, radius: o.radius ?? 0.5 };
  if (type === 'box') { const s = o.size ?? [1, 1, 1]; return { type, half: [s[0] / 2, s[1] / 2, s[2] / 2] }; }
  if (type === 'capsule') return { type, radius: o.radius ?? 0.3, half: (o.height ?? 1) / 2 };
  if (type === 'plane') return { type, normal: unit(o.normal ?? [0, 1, 0]), offset: o.offset ?? 0 };
  if (type === 'mesh') return meshShape(o.positions, o.indices);
  throw new Error(`[clarity physics] a shape it does not know: "${type}" (sphere, box, capsule, plane, mesh)`);
}

// a mesh: its triangles, and a grid over x and z to find the ones near a body
function meshShape(positions, indices) {
  const p = Array.from(positions ?? []), idx = indices ? Array.from(indices) : p.map((_, i) => i).slice(0, p.length / 3);
  const tris = [];
  for (let i = 0; i + 2 < idx.length; i += 3) {
    const a = [p[idx[i] * 3], p[idx[i] * 3 + 1], p[idx[i] * 3 + 2]], b = [p[idx[i + 1] * 3], p[idx[i + 1] * 3 + 1], p[idx[i + 1] * 3 + 2]], c = [p[idx[i + 2] * 3], p[idx[i + 2] * 3 + 1], p[idx[i + 2] * 3 + 2]];
    const n = cross(sub(b, a), sub(c, a));
    if (length(n) < 1e-12) continue;
    tris.push({ a, b, c, n: unit(n), lo: [Math.min(a[0], b[0], c[0]), Math.min(a[1], b[1], c[1]), Math.min(a[2], b[2], c[2])], hi: [Math.max(a[0], b[0], c[0]), Math.max(a[1], b[1], c[1]), Math.max(a[2], b[2], c[2])] });
  }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const t of tris) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], t.lo[k]); hi[k] = Math.max(hi[k], t.hi[k]); }
  const cells = Math.max(1, Math.min(64, Math.ceil(Math.sqrt(tris.length / 2)))), cw = (hi[0] - lo[0]) / cells || 1, cd = (hi[2] - lo[2]) / cells || 1;
  const grid = Array.from({ length: cells * cells }, () => []);
  const cellOf = (x, z) => [Math.min(cells - 1, Math.max(0, Math.floor((x - lo[0]) / cw))), Math.min(cells - 1, Math.max(0, Math.floor((z - lo[2]) / cd)))];
  tris.forEach((t, i) => { const [x0, z0] = cellOf(t.lo[0], t.lo[2]), [x1, z1] = cellOf(t.hi[0], t.hi[2]); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) grid[x + z * cells].push(i); });
  return {
    type: 'mesh', tris, lo, hi,
    /** the triangles whose bounds meet [lo, hi] */
    near(blo, bhi) {
      const out = [], seen = new Set(), [x0, z0] = cellOf(blo[0], blo[2]), [x1, z1] = cellOf(bhi[0], bhi[2]);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const i of grid[x + z * cells]) {
        if (seen.has(i)) continue; seen.add(i);
        const t = tris[i];
        if (t.hi[0] < blo[0] || t.lo[0] > bhi[0] || t.hi[1] < blo[1] || t.lo[1] > bhi[1] || t.hi[2] < blo[2] || t.lo[2] > bhi[2]) continue;
        out.push(t);
      }
      return out;
    },
  };
}

// how a body of this shape and mass resists turning, about its own axes (1 / I, for the solver)
function inverseInertia(shape, mass) {
  if (!(mass > 0)) return [0, 0, 0];
  let I;
  if (shape.type === 'sphere') { const v = 0.4 * mass * shape.radius * shape.radius; I = [v, v, v]; }
  else if (shape.type === 'box') { const [x, y, z] = shape.half.map((h) => 2 * h); I = [mass * (y * y + z * z) / 12, mass * (x * x + z * z) / 12, mass * (x * x + y * y) / 12]; }
  else { const r = shape.radius, L = 2 * shape.half + 2 * r, side = mass * (3 * r * r + L * L) / 12; I = [side, 0.5 * mass * r * r, side]; }
  return I.map((v) => 1 / v);
}

// the box round a body, in the world
function bounds(b) {
  const s = b.shape, p = b.position;
  if (s.type === 'sphere') return [sub(p, [s.radius, s.radius, s.radius]), add(p, [s.radius, s.radius, s.radius])];
  if (s.type === 'capsule') { const d = rotate(b.quaternion, [0, s.half, 0]), r = s.radius, e = [Math.abs(d[0]) + r, Math.abs(d[1]) + r, Math.abs(d[2]) + r]; return [sub(p, e), add(p, e)]; }
  if (s.type === 'box') {
    const [X, Y, Z] = axes(b.quaternion), h = s.half, e = [0, 1, 2].map((k) => Math.abs(X[k]) * h[0] + Math.abs(Y[k]) * h[1] + Math.abs(Z[k]) * h[2]);
    return [sub(p, e), add(p, e)];
  }
  if (s.type === 'mesh') return [s.lo, s.hi];
  return [[-Infinity, -Infinity, -Infinity], [Infinity, Infinity, Infinity]];          // a plane
}

// ─── where two shapes touch: contacts { normal (from a to b), points: [{ at, depth }] } ─────
// Points a little apart (up to MARGIN) are contacts too, with a depth below 0: the solver lets them
// close only as far as the gap, so a resting body keeps the same contacts from step to step.
const MARGIN = 0.02;

function closestOnSegment(p, a, b) {
  const ab = sub(b, a), t = Math.min(1, Math.max(0, dot(sub(p, a), ab) / Math.max(dot(ab, ab), 1e-12)));
  return madd(a, ab, t);
}
// the closest points of two segments
function closestSegments(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  if (a <= 1e-12 && e <= 1e-12) return [p1, p2];
  if (a <= 1e-12) { s = 0; t = Math.min(1, Math.max(0, f / e)); }
  else {
    const c = dot(d1, r);
    if (e <= 1e-12) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
    else {
      const b = dot(d1, d2), den = a * e - b * b;
      s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
    }
  }
  return [madd(p1, d1, s), madd(p2, d2, t)];
}
// the closest point of a triangle to p (Ericson, Real-Time Collision Detection 5.1.5)
function closestOnTriangle(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return madd(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return madd(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return madd(b, sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const den = 1 / (va + vb + vc);
  return add(a, add(scale(ab, vb * den), scale(ac, vc * den)));
}
const capsuleEnds = (b) => { const d = rotate(b.quaternion, [0, b.shape.half, 0]); return [sub(b.position, d), add(b.position, d)]; };

// a ball of radius ra at pa against a ball of radius rb at pb
function balls(pa, ra, pb, rb) {
  const d = sub(pb, pa), l = length(d);
  if (l >= ra + rb + MARGIN) return null;
  const n = l > 1e-9 ? scale(d, 1 / l) : [0, 1, 0];
  return { normal: n, points: [{ at: madd(pa, n, ra - (ra + rb - l) / 2), depth: ra + rb - l }] };
}
// a ball against a box b; the normal goes from the ball to the box
function ballBox(p, r, b) {
  const local = rotate(conj(b.quaternion), sub(p, b.position)), h = b.shape.half;
  const clamped = [Math.max(-h[0], Math.min(h[0], local[0])), Math.max(-h[1], Math.min(h[1], local[1])), Math.max(-h[2], Math.min(h[2], local[2]))];
  const d = sub(local, clamped), l = length(d);
  if (l > 1e-9) {
    if (l >= r + MARGIN) return null;
    const out = rotate(b.quaternion, scale(d, 1 / l));                      // from the box to the ball
    return { normal: scale(out, -1), points: [{ at: madd(p, out, -r + (r - l) / 2), depth: r - l }] };
  }
  // the centre is inside the box: out through the nearest face
  let k = 0, best = Infinity, side = 1;
  for (let i = 0; i < 3; i++) { const gap = h[i] - Math.abs(local[i]); if (gap < best) { best = gap; k = i; side = local[i] >= 0 ? 1 : -1; } }
  const face = [0, 0, 0]; face[k] = side;
  const out = rotate(b.quaternion, face);
  return { normal: scale(out, -1), points: [{ at: p, depth: r + best }] };
}
// a ball against a static mesh: one contact for each triangle it touches
function ballMesh(p, r, m, into) {
  const e = r + MARGIN;
  for (const t of m.near(sub(p, [e, e, e]), add(p, [e, e, e]))) {
    const q = closestOnTriangle(p, t.a, t.b, t.c), d = sub(p, q), l = length(d);
    if (l >= r + MARGIN) continue;
    const out = l > 1e-9 ? scale(d, 1 / l) : t.n;
    into.push({ normal: scale(out, -1), at: q, depth: r - l });
  }
}

// SAT for two boxes, with the contact points of the face that is pressed (clipped) or of two edges
function boxBox(A, B) {
  const a = axes(A.quaternion), b = axes(B.quaternion), ha = A.shape.half, hb = B.shape.half, d = sub(B.position, A.position);
  let best = Infinity, axis = null, kind = null;
  const test = (n, k) => {
    const l = length(n);
    if (l < 1e-6) return true;
    n = scale(n, 1 / l);
    const ra = ha[0] * Math.abs(dot(a[0], n)) + ha[1] * Math.abs(dot(a[1], n)) + ha[2] * Math.abs(dot(a[2], n));
    const rb = hb[0] * Math.abs(dot(b[0], n)) + hb[1] * Math.abs(dot(b[1], n)) + hb[2] * Math.abs(dot(b[2], n));
    const gap = ra + rb - Math.abs(dot(d, n));
    if (gap < -MARGIN) return false;
    // prefer faces to edges a little: resting contacts are faces
    const weighted = k[0] === 'e' ? gap * 1.05 + 1e-4 : k[0] === 'b' ? gap * 1.02 : gap;   // and the first box's faces to the second's: the same face from step to step
    if (weighted < best) { best = weighted; axis = dot(d, n) < 0 ? scale(n, -1) : n; kind = k; }
    return true;
  };
  for (let i = 0; i < 3; i++) if (!test(a[i], ['a', i])) return null;
  for (let i = 0; i < 3; i++) if (!test(b[i], ['b', i])) return null;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!test(cross(a[i], b[j]), ['e', i, j])) return null;
  const n = axis;                                                          // from A to B
  if (kind[0] === 'e') {
    // the two edges, one of each box, nearest to each other along that axis
    const edgeOf = (P, X, h, i, dir) => {
      let c = P;
      for (let k = 0; k < 3; k++) if (k !== i) c = madd(c, X[k], h[k] * (dot(X[k], dir) > 0 ? 1 : -1));
      return [madd(c, X[i], -h[i]), madd(c, X[i], h[i])];
    };
    const [p1, q1] = edgeOf(A.position, a, ha, kind[1], n), [p2, q2] = edgeOf(B.position, b, hb, kind[2], scale(n, -1));
    const [ca, cb] = closestSegments(p1, q1, p2, q2), depth = dot(sub(ca, cb), n);
    return { normal: n, points: [{ at: scale(add(ca, cb), 0.5), depth }] };
  }
  // a face of one box presses on the other: the incident face is the face of the other most against it
  const refIsA = kind[0] === 'a', R = refIsA ? A : B, I = refIsA ? B : A, rx = refIsA ? a : b, ix = refIsA ? b : a, rh = refIsA ? ha : hb, ih = refIsA ? hb : ha;
  const rn = refIsA ? n : scale(n, -1);                                    // out of the reference face, towards the other box
  let inc = 0, most = 0;
  for (let k = 0; k < 3; k++) { const v = dot(ix[k], rn); if (Math.abs(v) > Math.abs(most)) { most = v; inc = k; } }
  const ic = madd(I.position, ix[inc], most > 0 ? -ih[inc] : ih[inc]), u = (inc + 1) % 3, w = (inc + 2) % 3;
  let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => madd(madd(ic, ix[u], s * ih[u]), ix[w], t * ih[w]));
  const k = kind[1], fu = (k + 1) % 3, fw = (k + 2) % 3, rc = madd(R.position, rx[k], rh[k] * (dot(rx[k], rn) > 0 ? 1 : -1));
  // clip by the four side planes of the reference face
  for (const [ax, h] of [[rx[fu], rh[fu]], [scale(rx[fu], -1), rh[fu]], [rx[fw], rh[fw]], [scale(rx[fw], -1), rh[fw]]]) {
    const off = dot(ax, R.position) + h, out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length], dp = dot(ax, P) - off, dq = dot(ax, Q) - off;
      if (dp <= 0) out.push(P);
      if ((dp < 0) !== (dq < 0) && Math.abs(dp - dq) > 1e-12) out.push(madd(P, sub(Q, P), dp / (dp - dq)));
    }
    poly = out;
    if (!poly.length) return null;
  }
  const points = [];
  for (const P of poly) { const depth = dot(sub(rc, P), rn); if (depth >= -MARGIN) points.push({ at: madd(P, rn, depth / 2), depth }); }
  if (!points.length) return null;
  return { normal: n, points: points.length > 4 ? fourOf(points, rn) : points };
}
// four of many contact points that hold the most: the deepest, the one furthest from it, and the two
// furthest to either side of the line between them (four deepest alone may all be on one side, and the box rocks)
function fourOf(points, n) {
  const a = points.reduce((m, p) => (p.depth > m.depth ? p : m));
  const b = points.reduce((m, p) => (dot(sub(p.at, a.at), sub(p.at, a.at)) > dot(sub(m.at, a.at), sub(m.at, a.at)) ? p : m));
  const side = (p) => dot(cross(sub(b.at, a.at), sub(p.at, a.at)), n);
  const c = points.reduce((m, p) => (side(p) > side(m) ? p : m)), d = points.reduce((m, p) => (side(p) < side(m) ? p : m));
  return [...new Set([a, b, c, d])];
}

// a box's corners against a plane or a mesh (the normal from the box to what it rests on)
function boxCorners(b) {
  const [X, Y, Z] = axes(b.quaternion), h = b.shape.half, out = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(madd(madd(madd(b.position, X, sx * h[0]), Y, sy * h[1]), Z, sz * h[2]));
  return out;
}

/** Contacts of body a with body b, as a list of { normal (a → b), at, depth }. */
function collide(a, b) {
  const sa = a.shape.type, sb = b.shape.type, out = [];
  const keep = (c) => { if (c) for (const p of c.points) out.push({ normal: c.normal, at: p.at, depth: p.depth }); };
  // spheres and capsules are a ball swept along a segment: one routine for both, through the nearest point
  const isRound = (t) => t === 'sphere' || t === 'capsule';
  const seg = (body) => (body.shape.type === 'sphere' ? [body.position, body.position] : capsuleEnds(body));
  if (isRound(sa) && isRound(sb)) {
    const [p1, q1] = seg(a), [p2, q2] = seg(b), [ca, cb] = closestSegments(p1, q1, p2, q2);
    keep(balls(ca, a.shape.radius, cb, b.shape.radius));
    // two capsules side by side touch along a line: a second point keeps them from rolling over it
    if (sa === 'capsule' && sb === 'capsule' && out.length) for (const e of [p1, q1]) { const c = closestOnSegment(e, p2, q2), x = balls(e, a.shape.radius, c, b.shape.radius); if (x && length(sub(e, ca)) > 1e-3) keep(x); }
    return out;
  }
  if (isRound(sa) && sb === 'box') {
    const [p, q] = seg(a), r = a.shape.radius;
    const mid = closestOnSegment(b.position, p, q), test = sa === 'sphere' ? [p] : [p, q, ...(length(sub(mid, p)) > 1e-3 && length(sub(mid, q)) > 1e-3 ? [mid] : [])];
    for (const c of test) keep(ballBox(c, r, b));
    return out;
  }
  if (sa === 'box' && isRound(sb)) { for (const c of collide(b, a)) out.push({ normal: scale(c.normal, -1), at: c.at, depth: c.depth }); return out; }
  if (sa === 'box' && sb === 'box') { keep(boxBox(a, b)); return out; }
  if (sb === 'plane' || sa === 'plane') {
    const [body, plane, sign] = sb === 'plane' ? [a, b, 1] : [b, a, -1], n = plane.shape.normal, off = plane.shape.offset;
    const into = scale(n, -sign);                                         // from a to b
    const ball = (c, r) => { const h = dot(c, n) - off; if (h < r + MARGIN) out.push({ normal: into, at: madd(c, n, -h), depth: r - h }); };
    if (body.shape.type === 'sphere') ball(body.position, body.shape.radius);
    else if (body.shape.type === 'capsule') for (const e of capsuleEnds(body)) ball(e, body.shape.radius);
    else if (body.shape.type === 'box') for (const c of boxCorners(body)) { const h = dot(c, n) - off; if (h < MARGIN) out.push({ normal: into, at: madd(c, n, -h / 2), depth: -h }); }
    return out;
  }
  if (sb === 'mesh' || sa === 'mesh') {
    const [body, mesh, sign] = sb === 'mesh' ? [a, b, 1] : [b, a, -1], found = [];
    if (body.shape.type === 'sphere') ballMesh(body.position, body.shape.radius, mesh.shape, found);
    else if (body.shape.type === 'capsule') { const [p, q] = capsuleEnds(body), r = body.shape.radius; for (const c of [p, q, scale(add(p, q), 0.5)]) ballMesh(c, r, mesh.shape, found); }
    else if (body.shape.type === 'box') {
      const [lo, hi] = bounds(body);
      for (const t of mesh.shape.near(lo, hi)) for (const c of boxCorners(body)) {
        const h = dot(sub(c, t.a), t.n);
        if (h >= MARGIN || h < -0.5) continue;
        const q = madd(c, t.n, -h);
        if (length(sub(closestOnTriangle(q, t.a, t.b, t.c), q)) < 1e-4) found.push({ normal: scale(t.n, -1), at: madd(c, t.n, -h / 2), depth: -h });
      }
    }
    for (const f of found) out.push({ normal: scale(f.normal, sign), at: f.at, depth: f.depth });
    return out;
  }
  return out;
}

// ─── the world ───────────────────────────────────────────────────────────────

/**
 * A world of bodies.
 * @param {object} [options]
 * @param {number[]} [options.gravity=[0,-9.81,0]]  metres a second, every second
 * @param {number} [options.step=1/60]               seconds a step; step(dt) takes as many as dt holds
 * @param {number} [options.iterations=20]           passes of the solver a step (more: stiffer stacks)
 * @param {number} [options.most=4]                  steps one step(dt) takes at most (a page that stalled does not run away)
 * @param {boolean} [options.sleep=true]             bodies at rest for half a second stop being worked out, until touched
 */
export function createPhysics({ gravity = [0, -9.81, 0], step = 1 / 60, iterations = 20, most = 4, sleep = true, continuous = true } = {}) {
  const bodies = [], characters = [], listeners = new Set();
  // what plugs in (joints.js): work before a step, constraints the solver takes with the contacts, work after it,
  // bodies held together (they sleep and wake together), and state a snapshot keeps
  const before = [], solvers = [], after = [], links = [], extras = [];
  let carry = 0, nextId = 1, touching = new Map(), time = 0, steps = 0;
  let kept = new Map();                     // the impulses of the last step, by pair and by where on body a they pressed: a new step starts from them

  const world = {
    gravity: [...gravity],
    /** Every body, in the order they were made. */
    bodies,
    /** Seconds of world time stepped so far, and how many steps. */
    get time() { return time; },
    get steps() { return steps; },
    /**
     * A body. shape: 'sphere' | 'box' | 'capsule' | 'plane' | 'mesh', with radius, size: [w, h, d], height,
     * normal and offset, or positions and indices. position, rotation (heading-pitch-roll, radians) or
     * quaternion, velocity, angularVelocity. mass (0 or none: it never moves), kinematic (it moves only as
     * you move it), restitution (how much it bounces, 0 … 1; 0.2), friction (0.5), damping (0.05: of its speed, a second),
     * angularDamping (0.15: of its turning, a second), rolling (0.02: how soon a ball or capsule rolling on something stops),
     * group and mask (bits: two bodies meet only if each one's group is in the other's mask; 1 and all), name, data,
     * continuous (true: a fast body is swept along its path so it cannot pass through a thin one).
     */
    body(o = {}) {
      const shape = makeShape(o), fixed = !(o.mass > 0) || shape.type === 'plane' || shape.type === 'mesh';
      const b = {
        id: nextId++, name: o.name ?? '', data: o.data, shape, group: o.group ?? 1, mask: o.mask ?? -1,
        mass: fixed ? 0 : o.mass, invMass: fixed || o.kinematic ? 0 : 1 / o.mass, kinematic: !!o.kinematic,
        invInertia: fixed || o.kinematic ? [0, 0, 0] : inverseInertia(shape, o.mass),
        position: [...(o.position ?? [0, 0, 0])], quaternion: o.quaternion ? qnorm(o.quaternion) : quatFromEuler(...(o.rotation ?? [0, 0, 0])),
        velocity: [...(o.velocity ?? [0, 0, 0])], angularVelocity: [...(o.angularVelocity ?? [0, 0, 0])],
        continuous: o.continuous ?? true,
        restitution: o.restitution ?? 0.2, friction: o.friction ?? 0.5, damping: o.damping ?? 0.05, angularDamping: o.angularDamping ?? 0.15, rolling: o.rolling ?? 0.02,
        sleeping: false, still: 0, force: [0, 0, 0], torque: [0, 0, 0],
        /** A push, now: a change of momentum (kg·m/s), at a point of the body (its middle when not given). */
        impulse(j, at) {
          if (!b.invMass) return b;
          b.sleeping = false; b.still = 0;
          b.velocity = madd(b.velocity, j, b.invMass);
          if (at) b.angularVelocity = add(b.angularVelocity, worldInvI(b, cross(sub(at, b.position), j)));
          return b;
        },
        /** A force (newtons) through the next step. */
        push(f) { b.force = add(b.force, f); b.sleeping = false; return b; },
        /** Put it somewhere (and stop it, unless keep is true). */
        place(position, quaternion, keep = false) {
          b.position = [...position]; if (quaternion) b.quaternion = qnorm(quaternion);
          if (!keep) { b.velocity = [0, 0, 0]; b.angularVelocity = [0, 0, 0]; }
          b.sleeping = false; b.still = 0;
          return b;
        },
        get fixed() { return fixed; },
      };
      bodies.push(b);
      return b;
    },
    /** Take a body out of the world. */
    remove(b) {
      const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1);
      for (const k of [...touching.keys()]) if (k.startsWith(b.id + ':') || k.endsWith(':' + b.id)) touching.delete(k);
      const [lo, hi] = bounds(b), near = (o) => { const [l, h] = bounds(o); return [0, 1, 2].every((k) => l[k] <= hi[k] + 0.05 && h[k] >= lo[k] - 0.05); };
      for (const o of bodies) if (o.sleeping && near(o)) wake(o);     // what rested on it or leaned on it may fall now
      return world;
    },
    /**
     * A character: a capsule that walks, is stopped by walls, steps up small steps, slides down steep
     * slopes, is carried by gravity and jumps; it pushes bodies it walks into and is not turned by them.
     * radius (0.3), height (1.7, all of it), position (its feet), step (0.3: the tallest step it walks up),
     * slope (50: degrees; steeper and it slides), mass (70: what it weighs when it pushes), mask (the groups of bodies it meets: all).
     */
    character(o = {}) { const c = makeCharacter(world, o); characters.push(c); return c; },
    /** Call fn({ a, b, at, normal, speed }) whenever two bodies start to touch (speed: how fast they met). Returns a function that stops it. */
    onContact(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /**
     * Step the world by dt seconds: whole steps of `step` seconds, as many as dt and what was left over hold
     * (at most `most`). Returns how many steps were taken.
     */
    step(dt) {
      carry += Math.max(0, dt);
      let n = 0;
      while (carry >= step - 1e-9 && n < most) { carry -= step; tick(step); n++; }
      if (n === most) carry = Math.min(carry, step);
      return n;
    },
    /** The first body a ray meets: { body, point, normal, distance } or null. Bodies in `skip` (a list, or a test: (body) => true) are passed through. */
    raycast(origin, direction, far = Infinity, skip = []) {
      const d = unit(direction), passed = typeof skip === 'function' ? skip : (b) => skip.includes(b);
      let hit = null;
      for (const b of bodies) {
        if (passed(b)) continue;
        const h = rayBody(origin, d, b);
        if (h && h.distance <= far && (!hit || h.distance < hit.distance)) hit = { body: b, ...h };
      }
      return hit;
    },
    /** Everything that moves, as numbers: give it back to restore() and the world goes on as it did from here. */
    snapshot() {
      return { time, steps, carry, bodies: bodies.map((b) => [b.id, [...b.position], [...b.quaternion], [...b.velocity], [...b.angularVelocity], b.sleeping, b.still]), characters: characters.map((c) => c._save()), extras: extras.map((e) => e.save()), touching: [...touching.keys()], kept: [...kept].map(([k, l]) => [k, l.map((p) => ({ ...p, la: [...p.la] }))]) };
    },
    restore(s) {
      time = s.time; steps = s.steps; carry = s.carry;
      const byId = new Map(bodies.map((b) => [b.id, b]));
      for (const [id, p, q, v, w, sl, st] of s.bodies) { const b = byId.get(id); if (!b) continue; b.position = [...p]; b.quaternion = [...q]; b.velocity = [...v]; b.angularVelocity = [...w]; b.sleeping = sl; b.still = st; }
      s.characters.forEach((c, i) => characters[i]?._load(c));
      (s.extras ?? []).forEach((e, i) => extras[i]?.load(e));
      touching = new Map(s.touching.map((k) => [k, true]));
      kept = new Map((s.kept ?? []).map(([k, l]) => [k, l.map((p) => ({ ...p, la: [...p.la] }))]));
      return world;
    },
    /** What the world holds, in words and numbers: for a test, a tool or an agent. */
    report() { return { time, steps, bodies: bodies.length, awake: bodies.filter((b) => b.invMass && !b.sleeping).length, characters: characters.length }; },
    /** @internal — for joints.js: where it plugs in, and what it needs of the world. */
    _plug: { before, solvers, after, links, extras, wake: (b) => wake(b), worldInvI: (b, v) => worldInvI(b, v), inertiaOf: (b) => inertiaOf(b), velocityAt: (b, at) => velocityAt(b, at) },
  };

  // the world's inverse inertia: R · diag(1/I) · Rᵀ, applied to a vector
  function worldInvI(b, v) {
    const local = rotate(conj(b.quaternion), v);
    return rotate(b.quaternion, [local[0] * b.invInertia[0], local[1] * b.invInertia[1], local[2] * b.invInertia[2]]);
  }
  const velocityAt = (b, at) => add(b.velocity, cross(b.angularVelocity, sub(at, b.position)));

  // the world's inverse inertia of a turned body, R · diag(1/I) · Rᵀ, as nine numbers (once a step)
  function inertiaOf(b) {
    const [x, y, z, w] = b.quaternion, I = b.invInertia, M = b._I || (b._I = new Float64Array(9));
    const r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i * 3 + j] = r[i * 3] * I[0] * r[j * 3] + r[i * 3 + 1] * I[1] * r[j * 3 + 1] + r[i * 3 + 2] * I[2] * r[j * 3 + 2];
    return M;
  }
  const NONE = new Float64Array(9);
  const quiet = (b) => dot(b.velocity, b.velocity) < 0.0025 && dot(b.angularVelocity, b.angularVelocity) < 0.0025;

  function tick(dt) {
    for (const f of before) f(dt);
    // 1. forces → velocities
    for (const b of bodies) {
      if (!b.invMass || b.sleeping) continue;
      b.velocity = madd(add(b.velocity, scale(world.gravity, dt)), b.force, b.invMass * dt);
      b.angularVelocity = add(b.angularVelocity, scale(worldInvI(b, b.torque), dt));
      b.velocity = scale(b.velocity, 1 / (1 + b.damping * dt)); b.angularVelocity = scale(b.angularVelocity, 1 / (1 + b.angularDamping * dt));
      b.force = [0, 0, 0]; b.torque = [0, 0, 0];
    }
    // 2. which pairs may touch (sorted along x)
    const boxes = bodies.map((b) => ({ b, box: bounds(b) })).sort((p, q) => p.box[0][0] - q.box[0][0] || p.b.id - q.b.id);
    const contacts = [], now = new Map();
    const moving = (x) => (x.invMass && !x.sleeping && !quiet(x)) || (x.kinematic && !quiet(x));
    for (let i = 0; i < boxes.length; i++) {
      const A = boxes[i];
      for (let j = i + 1; j < boxes.length; j++) {
        const B = boxes[j];
        if (B.box[0][0] > A.box[1][0] + 0.02 && A.b.shape.type !== 'plane' && B.b.shape.type !== 'plane') break;
        const a = A.b, b = B.b;
        const awake = (x) => (x.invMass && !x.sleeping) || x.kinematic;
        if (!awake(a) && !awake(b)) continue;                         // nothing here moves
        if (!a.invMass && !b.invMass) continue;                       // nothing here can be pushed
        if (!(a.group & b.mask) || !(b.group & a.mask)) continue;     // they pass through each other
        if (A.box[1][1] + 0.02 < B.box[0][1] || B.box[1][1] + 0.02 < A.box[0][1] || A.box[1][2] + 0.02 < B.box[0][2] || B.box[1][2] + 0.02 < A.box[0][2]) continue;
        const [x, y] = a.id < b.id ? [a, b] : [b, a];                   // the same pair always in the same order
        const found = collide(x, y);
        if (!found.length) continue;
        // touching: closer than half a centimetre, or closing the gap in this step (a contact further off only
        // keeps them from meeting faster than the gap allows)
        const key = x.id + ':' + y.id, close = found.reduce((m, c) => (c.depth > m.depth ? c : m));
        const speed = -dot(sub(velocityAt(y, close.at), velocityAt(x, close.at)), close.normal);
        if (close.depth + Math.max(0, speed) * dt > -0.005) {
          now.set(key, true);
          if (!touching.has(key)) for (const fn of listeners) fn({ a: x, b: y, at: close.at, normal: close.normal, speed: Math.max(0, speed) });
        }
        // something that moves touches a sleeper: it wakes
        if (x.sleeping && moving(y)) wake(x);
        if (y.sleeping && moving(x)) wake(y);
        for (const c of found) contacts.push({ a: x, b: y, normal: c.normal, at: c.at, depth: c.depth });
      }
    }
    touching = now;
    // 3. the solver: impulses at every contact, a few passes. Each contact keeps, for its three directions
    //    (the normal and two across it): the direction, ra × d, rb × d, I⁻¹(ra × d), I⁻¹(rb × d) and its mass.
    for (const b of bodies) if (b.invMass && !b.sleeping) inertiaOf(b);
    for (const c of contacts) {
      const { a, b, normal: n } = c;
      c.wa = a.sleeping ? 0 : a.invMass; c.wb = b.sleeping ? 0 : b.invMass;
      const Ia = c.wa ? a._I : NONE, Ib = c.wb ? b._I : NONE;
      const ra = sub(c.at, a.position), rb = sub(c.at, b.position);
      const t1 = unit(Math.abs(n[0]) > 0.57 ? [n[1], -n[0], 0] : [0, n[2], -n[1]]), t2 = cross(n, t1);
      const D = c.D = new Float64Array(48);
      [n, t1, t2].forEach((d, k) => {
        const o = k * 16, xa = cross(ra, d), xb = cross(rb, d);
        let m = c.wa + c.wb;
        for (let i = 0; i < 3; i++) {
          D[o + i] = d[i]; D[o + 3 + i] = xa[i]; D[o + 6 + i] = xb[i];
          const ia = Ia[i * 3] * xa[0] + Ia[i * 3 + 1] * xa[1] + Ia[i * 3 + 2] * xa[2], ib = Ib[i * 3] * xb[0] + Ib[i * 3 + 1] * xb[1] + Ib[i * 3 + 2] * xb[2];
          D[o + 9 + i] = ia; D[o + 12 + i] = ib; m += xa[i] * ia + xb[i] * ib;
        }
        D[o + 15] = 1 / Math.max(m, 1e-12);
      });
      c.la = rotate(conj(a.quaternion), ra);
      const vn = along(c, 0), e = Math.max(a.restitution, b.restitution);
      c.bounce = vn < -1 ? -e * vn : 0;                                    // a slow touch does not bounce: things come to rest
      c.mu = Math.sqrt(a.friction * b.friction);
      c.jn = 0; c.jt = 0; c.jb = 0;
    }
    // start from what the same contact took last step (a stack holds still only so)
    for (const c of contacts) {
      c.key = c.a.id + ':' + c.b.id;
      const before = kept.get(c.key);
      if (!before || c.bounce) continue;
      let near = null, d = 0.05 * 0.05;
      for (const p of before) { const e = sub(p.la, c.la), dd = dot(e, e); if (dd < d) { d = dd; near = p; } }
      if (!near) continue;
      c.jn = near.jn; c.jt = near.jt; c.jb = near.jb;
      give(c, 0, c.jn); give(c, 16, c.jt); give(c, 32, c.jb);
    }
    for (const j of solvers) j.prepare(dt);
    for (let it = 0; it < iterations; it++) {
      for (const j of solvers) j.solve(dt);
      for (const c of contacts) {
        // along the normal: apart, never together (closer than the gap, when there is one)
        const was = c.jn;
        c.jn = Math.max(0, was + c.D[15] * (-along(c, 0) + c.bounce - Math.max(0, -c.depth) / dt));
        give(c, 0, c.jn - was);
        // across it: friction, no more than the normal impulse allows
        const most = c.mu * c.jn;
        let j = Math.max(-most, Math.min(most, c.jt - c.D[31] * along(c, 16)));
        give(c, 16, j - c.jt); c.jt = j;
        j = Math.max(-most, Math.min(most, c.jb - c.D[47] * along(c, 32)));
        give(c, 32, j - c.jb); c.jb = j;
      }
    }
    kept = new Map();
    for (const c of contacts) { let l = kept.get(c.key); if (!l) kept.set(c.key, l = []); l.push({ la: c.la, jn: c.jn, jt: c.jt, jb: c.jb }); }
    // round things that are pressed on something slow down as they roll and spin (rolling: how much; a slowing of rolling · g)
    const rolled = new Set(), g = length(world.gravity);
    for (const c of contacts) {
      if (c.jn <= 0) continue;
      for (const [b, w] of [[c.a, c.wa], [c.b, c.wb]]) {
        if (!w || rolled.has(b) || (b.shape.type !== 'sphere' && b.shape.type !== 'capsule')) continue;
        rolled.add(b);
        // slowing its turning by Δω slows its going by Δω r / (1 + m r² / I) through friction: so that it slows at rolling · g
        const o = b.angularVelocity, spin = length(o), r = b.shape.radius, M = b._I;
        if (!(spin > 0)) continue;
        const u = scale(o, 1 / spin), easy = u[0] * (M[0] * u[0] + M[1] * u[1] + M[2] * u[2]) + u[1] * (M[3] * u[0] + M[4] * u[1] + M[5] * u[2]) + u[2] * (M[6] * u[0] + M[7] * u[1] + M[8] * u[2]);
        const less = b.rolling * g / r * dt * (1 + b.mass * r * r * easy);
        b.angularVelocity = scale(o, Math.max(0, 1 - less / spin));
      }
    }
    // 4. velocities → places
    for (const b of bodies) {
      if (b.sleeping || (!b.invMass && !b.kinematic)) continue;
      if (continuous && b.continuous && b.invMass) sweep(b, dt);
      b.position = madd(b.position, b.velocity, dt);
      const w = b.angularVelocity;
      if (w[0] || w[1] || w[2]) b.quaternion = turn(b.quaternion, scale(w, dt));
      if (b.invMass) b.still = quiet(b) ? b.still + dt : 0;
    }
    // 5. what is still inside something is moved out: places and turns, no speed (so nothing jumps). How far
    //    apart the two touching points are now is read from where each body has gone since the contact was found.
    for (const c of contacts) { c.lb = rotate(conj(c.b.quaternion), sub(c.at, c.b.position)); }
    for (let it = 0; it < 4; it++) {
      for (const c of contacts) {
        const { a, b, normal: n, wa, wb, D } = c;
        if (!wa && !wb) continue;
        const pa = add(a.position, rotate(a.quaternion, c.la)), pb = add(b.position, rotate(b.quaternion, c.lb));
        const left = c.depth - 0.004 - dot(sub(pb, pa), n);
        if (left <= 0) continue;
        const P = 0.6 * left * D[15];
        if (wa) { a.position = madd(a.position, n, -P * wa); a.quaternion = turn(a.quaternion, [-D[9] * P, -D[10] * P, -D[11] * P]); }
        if (wb) { b.position = madd(b.position, n, P * wb); b.quaternion = turn(b.quaternion, [D[12] * P, D[13] * P, D[14] * P]); }
      }
    }
    // 6. sleep: bodies that touch make one group, and a group sleeps when all of it has been still half a second
    if (sleep) {
      const root = new Map(), find = (b) => { let r = b; while (root.get(r) !== r) r = root.get(r); return r; };
      for (const b of bodies) if (b.invMass && !b.sleeping) root.set(b, b);
      for (const c of [...contacts, ...links]) if (root.has(c.a) && root.has(c.b)) { const p = find(c.a), q = find(c.b); if (p !== q) root.set(p.id < q.id ? q : p, p.id < q.id ? p : q); }
      const least = new Map();
      for (const b of root.keys()) { const r = find(b); least.set(r, Math.min(least.get(r) ?? Infinity, b.still)); }
      for (const b of root.keys()) if (least.get(find(b)) > 0.5) { b.sleeping = true; b.velocity = [0, 0, 0]; b.angularVelocity = [0, 0, 0]; }
    }
    for (const c of characters) c._step(dt);
    for (const f of after) f(dt);
    time += dt; steps++;
  }
  // A body about to move further this step than half its thinnest part (r): sweep it, as a ball that thick,
  // along the way it goes, and if it would meet something first, take it only as far as that (its speed
  // stays: the contact next step bounces it or stops it). Bodies it starts out touching are left to the contacts.
  function sweep(b, dt) {
    const move = scale(b.velocity, dt), far = length(move), r = thinnest(b.shape);
    if (!(far > r)) return;                          // slower, its middle cannot cross anything in one step
    const d = scale(move, 1 / far);
    let first = far;
    for (const o of bodies) {
      if (o === b || !(b.group & o.mask) || !(o.group & b.mask)) continue;
      const h = castBody(b.position, d, first, r, o);
      if (h !== null && h < first) first = h;
    }
    if (first < far) b.position = madd(b.position, d, Math.max(0, first - 0.002) - far);     // the step below adds the whole move back
  }
  function wake(b) { b.sleeping = false; b.still = 0; }
  // the speed of b against a, along direction k of a contact
  function along(c, o) {
    const D = c.D, va = c.a.velocity, wa = c.a.angularVelocity, vb = c.b.velocity, wb = c.b.angularVelocity;
    return D[o] * (vb[0] - va[0]) + D[o + 1] * (vb[1] - va[1]) + D[o + 2] * (vb[2] - va[2])
      + D[o + 6] * wb[0] + D[o + 7] * wb[1] + D[o + 8] * wb[2] - D[o + 3] * wa[0] - D[o + 4] * wa[1] - D[o + 5] * wa[2];
  }
  // an impulse j along direction k of a contact: a is pushed back, b forward
  function give(c, o, j) {
    if (!j) return;
    const D = c.D;
    if (c.wa) { const v = c.a.velocity, w = c.a.angularVelocity, k = c.wa * j; for (let i = 0; i < 3; i++) { v[i] -= D[o + i] * k; w[i] -= D[o + 9 + i] * j; } }
    if (c.wb) { const v = c.b.velocity, w = c.b.angularVelocity, k = c.wb * j; for (let i = 0; i < 3; i++) { v[i] += D[o + i] * k; w[i] += D[o + 12 + i] * j; } }
  }
  world._collide = collide;          // (for tests and the character)
  world._worldInvI = worldInvI;
  return world;
}
const add4 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]];
/** q turned by a small rotation vector θ (radians about its direction). */
const turn = (q, t) => qnorm(add4(q, scale4(qmul([t[0], t[1], t[2], 0], q), 0.5)));
const scale4 = (a, s) => [a[0] * s, a[1] * s, a[2] * s, a[3] * s];

// ─── rays ────────────────────────────────────────────────────────────────────

function raySphere(o, d, c, r) {
  const m = sub(o, c), b = dot(m, d), cc = dot(m, m) - r * r;
  if (cc > 0 && b > 0) return null;
  const disc = b * b - cc;
  if (disc < 0) return null;
  const t = Math.max(0, -b - Math.sqrt(disc)), p = madd(o, d, t);
  return { distance: t, point: p, normal: unit(sub(p, c)) };
}
function rayBody(o, d, b) {
  const s = b.shape;
  if (s.type === 'sphere') return raySphere(o, d, b.position, s.radius);
  if (s.type === 'plane') {
    const den = dot(d, s.normal);
    if (Math.abs(den) < 1e-9) return null;
    const t = (s.offset - dot(o, s.normal)) / den;
    return t >= 0 ? { distance: t, point: madd(o, d, t), normal: den < 0 ? s.normal : scale(s.normal, -1) } : null;
  }
  if (s.type === 'box') {
    const lo = rotate(conj(b.quaternion), sub(o, b.position)), ld = rotate(conj(b.quaternion), d);
    let t0 = -Infinity, t1 = Infinity, face = 0, sign = 1;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(ld[k]) < 1e-12) { if (Math.abs(lo[k]) > s.half[k]) return null; continue; }
      let a = (-s.half[k] - lo[k]) / ld[k], c = (s.half[k] - lo[k]) / ld[k], sg = -1;
      if (a > c) { [a, c] = [c, a]; sg = 1; }
      if (a > t0) { t0 = a; face = k; sign = sg; }
      t1 = Math.min(t1, c);
      if (t0 > t1) return null;
    }
    if (t1 < 0) return null;
    const t = Math.max(0, t0), n = [0, 0, 0]; n[face] = sign;
    return { distance: t, point: madd(o, d, t), normal: rotate(b.quaternion, n) };
  }
  if (s.type === 'capsule') {
    // nearest of: the two end balls and the tube between them
    const [p, q] = capsuleEnds(b);
    let best = null;
    for (const c of [p, q]) { const h = raySphere(o, d, c, s.radius); if (h && (!best || h.distance < best.distance)) best = h; }
    const axis = unit(sub(q, p)), L = length(sub(q, p)), m = sub(o, p), dd = sub(d, scale(axis, dot(d, axis))), mm = sub(m, scale(axis, dot(m, axis)));
    const A = dot(dd, dd), B = 2 * dot(dd, mm), C = dot(mm, mm) - s.radius * s.radius, disc = B * B - 4 * A * C;
    if (A > 1e-12 && disc >= 0) {
      const t = (-B - Math.sqrt(disc)) / (2 * A), at = madd(o, d, t), along = dot(sub(at, p), axis);
      if (t >= 0 && along >= 0 && along <= L && (!best || t < best.distance)) best = { distance: t, point: at, normal: unit(sub(at, madd(p, axis, along))) };
    }
    return best;
  }
  if (s.type === 'mesh') {
    let best = null;
    for (const t of s.tris) {
      // Möller–Trumbore
      const e1 = sub(t.b, t.a), e2 = sub(t.c, t.a), pv = cross(d, e2), det = dot(e1, pv);
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, tv = sub(o, t.a), u = dot(tv, pv) * inv;
      if (u < 0 || u > 1) continue;
      const qv = cross(tv, e1), v = dot(d, qv) * inv;
      if (v < 0 || u + v > 1) continue;
      const dist = dot(e2, qv) * inv;
      if (dist >= 0 && (!best || dist < best.distance)) best = { distance: dist, point: madd(o, d, dist), normal: det > 0 ? t.n : scale(t.n, -1) };
    }
    return best;
  }
  return null;
}

// ─── sweeping a fast body ────────────────────────────────────────────────────

/** Half the thinnest part of a shape: the ball that is swept along a fast body's path. */
function thinnest(s) {
  if (s.type === 'sphere' || s.type === 'capsule') return s.radius;
  if (s.type === 'box') return Math.min(s.half[0], s.half[1], s.half[2]);
  return Infinity;
}
/**
 * How far a ball of radius r can go from o along d (a unit direction), at most `far`, before it touches
 * body b: null if it does not within `far`, or if it touches it already where it starts (the contacts
 * deal with that). A box is grown by r on every side (its corners a little square: it stops a hair early there).
 */
function castBody(o, d, far, r, b) {
  const s = b.shape;
  let hit = null;
  if (s.type === 'sphere') hit = raySphere(o, d, b.position, s.radius + r);
  else if (s.type === 'plane') {
    const side = dot(o, s.normal) - s.offset, den = dot(d, s.normal);
    if (side <= r || den >= -1e-12) return null;                     // touching it, behind it, or going along or away
    return (r - side) / den;
  } else if (s.type === 'box') hit = rayBody(o, d, { shape: { type: 'box', half: s.half.map((h) => h + r) }, position: b.position, quaternion: b.quaternion });
  else if (s.type === 'capsule') hit = rayBody(o, d, { shape: { type: 'capsule', radius: s.radius + r, half: s.half }, position: b.position, quaternion: b.quaternion });
  else if (s.type === 'mesh') {
    const end = madd(o, d, far), lo = [0, 1, 2].map((k) => Math.min(o[k], end[k]) - r), hi = [0, 1, 2].map((k) => Math.max(o[k], end[k]) + r);
    let best = null;
    for (const t of s.near(lo, hi)) {
      // the triangle moved out by r towards the side the ball comes from; only a ball going into it counts
      const side = dot(sub(o, t.a), t.n), n = side >= 0 ? t.n : scale(t.n, -1);
      if (Math.abs(side) <= r || dot(d, n) >= 0) continue;
      const shift = scale(n, r), h = rayBody(o, d, { shape: { type: 'mesh', tris: [{ a: add(t.a, shift), b: add(t.b, shift), c: add(t.c, shift), n: t.n }] } });
      if (h && (!best || h.distance < best)) best = h.distance;
      // its edges, as tubes of radius r: a ball going past the rim of a wall meets it there
      for (const [p, q] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
        const e = rayBody(o, d, { shape: { type: 'capsule', radius: r, half: length(sub(q, p)) / 2 }, position: scale(add(p, q), 0.5), quaternion: quatBetween([0, 1, 0], unit(sub(q, p))) });
        if (e && e.distance > 1e-9 && (!best || e.distance < best)) best = e.distance;
      }
    }
    return best !== null && best <= far ? best : null;
  }
  if (!hit || hit.distance <= 1e-9 || hit.distance > far) return null;
  return hit.distance;
}
/** The turn that takes direction a to direction b (both unit). */
function quatBetween(a, b) {
  const c = cross(a, b), w = 1 + dot(a, b);
  if (w < 1e-9) return Math.abs(a[0]) < 0.9 ? qnorm([0, -a[2], a[1], 0]) : qnorm([-a[1], a[0], 0, 0]);
  return qnorm([c[0], c[1], c[2], w]);
}

// ─── a character ─────────────────────────────────────────────────────────────

function makeCharacter(world, { radius = 0.3, height = 1.7, position = [0, 0, 0], step = 0.3, slope = 50, mass = 70, mask = -1, name = 'character' } = {}) {
  const half = Math.max(0, height / 2 - radius), cosSlope = Math.cos(slope * Math.PI / 180);
  // its body in the world: a capsule the solver does not move (the character moves it)
  const shape = { type: 'capsule', radius, half };
  const c = {
    name, radius, height, mask,
    /** Where its feet are. */
    position: [...position],
    /** Its speed, metres a second. */
    velocity: [0, 0, 0],
    /** Whether it stands on something it can stand on, and what. */
    grounded: false, ground: null,
    _wish: [0, 0], _jump: 0,
    /**
     * Where it wants to go this step: a direction on the ground ([x, z], up to length 1), and how.
     * speed (m/s, 4), jump (true: up, if it stands on something; a number: that many m/s up).
     */
    move(direction = [0, 0], { speed = 4, jump = false } = {}) {
      const l = flat(direction[0], direction[1]), k = l > 1 ? speed / l : speed;
      c._wish = [direction[0] * k, direction[1] * k];
      if (jump && c.grounded) c._jump = typeof jump === 'number' ? jump : 5;
      return c;
    },
    _save: () => [[...c.position], [...c.velocity], c.grounded, c._wish, c._jump],
    _load: (s) => { c.position = [...s[0]]; c.velocity = [...s[1]]; c.grounded = s[2]; c._wish = [...s[3]]; c._jump = s[4]; },
    _step(dt) {
      // what it wants on the ground; what gravity does
      const g = world.gravity;
      c.velocity[0] = c._wish[0]; c.velocity[2] = c._wish[1];
      if (c._jump) { c.velocity[1] = c._jump; c._jump = 0; c.grounded = false; }
      c.velocity = madd(c.velocity, g, dt);
      const centre = () => [c.position[0], c.position[1] + radius + half, c.position[2]];
      const body = { shape, position: centre(), quaternion: [0, 0, 0, 1], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] };
      const resolve = () => {
        let grounded = false, ground = null;
        for (let pass = 0; pass < 4; pass++) {
          body.position = centre();
          let moved = false;
          for (const b of world.bodies) {
            if (!(b.group & c.mask)) continue;
            const [lo, hi] = bounds(b);
            if (b.shape.type !== 'plane' && (hi[0] < c.position[0] - radius || lo[0] > c.position[0] + radius || hi[2] < c.position[2] - radius || lo[2] > c.position[2] + radius || hi[1] < c.position[1] - 0.05 || lo[1] > c.position[1] + c.height)) continue;
            const found = world._collide(body, b);
            if (!found.length) continue;
            {
              const k = found.reduce((m, x) => (x.depth > m.depth ? x : m));  // the deepest; the next pass sees what is left
              const out = scale(k.normal, -1);                             // from what it touched to the character
              const floor = out[1] > cosSlope, roof = out[1] < -0.5;      // ground it can stand on (steeper: no standing on it, and gravity slides it down)
              if (floor && k.depth > -0.01) { grounded = true; ground = b; } // a centimetre above the ground is standing on it
              if (k.depth <= 1e-5) continue;
              if (b.invMass) {
                // it pushes what moves, as much as it outweighs it, and is pushed back the rest
                const share = mass / (mass + b.mass);
                b.impulse(scale(k.normal, Math.max(0, dot(c.velocity, k.normal)) * b.mass * share * 0.5), k.at);
                c.position = madd(c.position, out, k.depth * (1 - share));
              } else if (floor) c.position[1] += k.depth / out[1];         // out of the ground straight up: standing on a slope does not slide it down
              else c.position = madd(c.position, out, k.depth);
              if (floor) { if (c.velocity[1] < 0) c.velocity[1] = 0; }
              else {
                // a wall, an edge, a steep slope, a roof: no speed into it; and walking into an edge does not throw it up
                const into = dot(c.velocity, out), up = c.velocity[1];
                if (into < 0) { c.velocity = madd(c.velocity, out, -into); if (!roof) c.velocity[1] = Math.min(c.velocity[1], Math.max(up, 0)); }
              }
              moved = true;
            }
          }
          if (!moved) break;
        }
        return [grounded, ground];
      };
      const before = [...c.position], was = c.grounded;
      c.position = madd(c.position, c.velocity, dt);
      let [grounded, ground] = resolve();
      // a step: walking into something no higher than `step` with ground on top that it can stand on: up onto it
      const want = [c._wish[0] * dt, c._wish[1] * dt], went = [c.position[0] - before[0], c.position[2] - before[2]], far = flat(want[0], want[1]);
      if (far > 0 && flat(went[0], went[1]) < far * 0.5 && (was || grounded)) {
        const ahead = (radius + 0.02) / far, top = before[1] + step + 0.01;
        const hit = world.raycast([before[0] + want[0] * (1 + ahead), top, before[2] + want[1] * (1 + ahead)], [0, -1, 0], step, (b) => !(b.group & c.mask));
        if (hit && hit.distance > 1e-4 && hit.normal[1] > cosSlope && hit.point[1] > before[1] + 0.01) {   // (a ray that starts inside something: too high to step on)
          const save = [...c.position], vel = [...c.velocity], kept = [grounded, ground];
          c.position = [before[0] + want[0], hit.point[1] + 0.001, before[2] + want[1]];
          c.velocity[1] = 0;
          resolve();
          if (flat(c.position[0] - before[0], c.position[2] - before[2]) > flat(went[0], went[1]) + 1e-4 && c.position[1] >= hit.point[1] - 1e-3) { grounded = true; ground = hit.body; }
          else { c.position = save; c.velocity = vel; [grounded, ground] = kept; }
        }
      }
      // going down small steps and slopes it stays on the ground
      if (!grounded && was && c.velocity[1] <= 0) {
        // (down a little at a time, so its round foot finds an edge on the way; if it would land somewhere else, it falls instead)
        const save = [...c.position], by = Math.min(radius / 2, step + 0.05);
        let g = false, under = null;
        for (let down = 0; down < step + 0.05 && !g; down += by) {
          c.position[1] -= by;
          [g, under] = resolve();
          if (flat(c.position[0] - save[0], c.position[2] - save[2]) > 1e-3) { g = false; break; }
        }
        if (g && c.position[1] <= save[1] + 1e-6) { grounded = true; ground = under; }
        else c.position = save;
      }
      if (grounded && c.velocity[1] < 0) c.velocity[1] = 0;
      c.grounded = grounded; c.ground = ground;
    },
  };
  return c;
}
