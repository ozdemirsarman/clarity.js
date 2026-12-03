// @clarity-js/gl — shapes: plain triangle lists (x, y, z, x, y, z, …), wound counter-clockwise seen from outside.
// They are ordinary arrays so they can be moved, turned and joined before they become a Geometry.

/** A box centred on the origin. */
export function box(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2, out = [];
  const quad = (a, b, c, e) => out.push(...a, ...b, ...c, ...a, ...c, ...e);
  quad([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);        // front (+z)
  quad([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);    // back
  quad([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);        // right (+x)
  quad([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);    // left
  quad([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);        // top (+y)
  quad([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);    // bottom
  return out;
}

/**
 * A drum standing on the y axis, centred on the origin. `top` gives the upper end its own radius
 * (0 makes a cone); `open` leaves both ends off.
 */
export function cylinder(radius, height, segments = 10, { top = radius, open = false } = {}) {
  const y = height / 2, out = [];
  for (let s = 0; s < segments; s++) {
    const a = (s / segments) * Math.PI * 2, b = ((s + 1) / segments) * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
    const ax = sa * radius, az = ca * radius, bx = sb * radius, bz = cb * radius, cx = sa * top, cz = ca * top, dx = sb * top, dz = cb * top;
    if (radius > 0) out.push(ax, -y, az, bx, -y, bz, dx, y, dz);                      // side
    if (top > 0) out.push(ax, -y, az, dx, y, dz, cx, y, cz);
    if (open) continue;
    if (top > 0) out.push(0, y, 0, cx, y, cz, dx, y, dz);                             // top
    if (radius > 0) out.push(0, -y, 0, bx, -y, bz, ax, -y, az);                       // bottom
  }
  return out;
}

/** A cone standing on the y axis, centred on the origin, point up. */
export const cone = (radius, height, segments = 10) => cylinder(radius, height, segments, { top: 0 });

/**
 * A ball. Twenty triangles, each split `detail` more times along every edge and pushed out
 * to the radius: the triangles stay even all over (good for rocks, planets, anything you bend).
 */
export function sphere(radius = 1, detail = 2) {
  const t = (1 + Math.sqrt(5)) / 2, out = [], n = detail + 1;
  const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const put = (v) => { const l = radius / Math.hypot(v[0], v[1], v[2]); out.push(v[0] * l, v[1] * l, v[2] * l); };
  for (let f = 0; f < F.length; f += 3) {
    const a = V[F[f]], b = V[F[f + 1]], c = V[F[f + 2]], rows = [];
    for (let i = 0; i <= n; i++) {
      const aj = mix(a, c, i / n), bj = mix(b, c, i / n), m = n - i, row = [];
      for (let j = 0; j <= m; j++) row.push(m === 0 ? aj : mix(aj, bj, j / m));
      rows.push(row);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2 * (n - i) - 1; j++) {
      const k = j >> 1;
      if (j % 2 === 0) { put(rows[i][k + 1]); put(rows[i + 1][k]); put(rows[i][k]); }
      else { put(rows[i][k + 1]); put(rows[i + 1][k + 1]); put(rows[i + 1][k]); }
    }
  }
  return out;
}

/** Eight triangles: a gem. */
export function octahedron(radius = 1) {
  const r = radius, out = [];
  for (const y of [1, -1]) for (let i = 0; i < 4; i++) {
    const a = [[r, 0, 0], [0, 0, -r], [-r, 0, 0], [0, 0, r]][i], b = [[r, 0, 0], [0, 0, -r], [-r, 0, 0], [0, 0, r]][(i + 1) % 4];
    if (y > 0) out.push(0, r, 0, ...a, ...b); else out.push(0, -r, 0, ...b, ...a);
  }
  return out;
}

/** A ring lying flat (round the y axis): `radius` to the middle of the tube, `tube` its thickness. */
export function torus(radius, tube, segments = 24, sides = 8) {
  const out = [], at = (i, j) => {
    const a = (i / segments) * Math.PI * 2, b = (j / sides) * Math.PI * 2, r = radius + Math.cos(b) * tube;
    return [Math.sin(a) * r, Math.sin(b) * tube, Math.cos(a) * r];
  };
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

/** A shape turned on a lathe: `profile` is a list of [radius, y] going up; it is spun round the y axis. */
export function lathe(profile, segments = 16) {
  const out = [];
  for (let s = 0; s < segments; s++) {
    const a = (s / segments) * Math.PI * 2, b = ((s + 1) / segments) * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
      if (r0 > 0) out.push(sa * r0, y0, ca * r0, sb * r0, y0, cb * r0, sb * r1, y1, cb * r1);
      if (r1 > 0) out.push(sa * r0, y0, ca * r0, sb * r1, y1, cb * r1, sa * r1, y1, ca * r1);
    }
  }
  return out;
}

/** A pill standing on the y axis: a drum `height` tall with half a ball on each end (so `height + 2 * radius` from tip to tip). */
export function capsule(radius = 0.5, height = 1, segments = 12, rings = 4) {
  const profile = [];
  for (const end of [-1, 1]) for (let i = 0; i <= rings; i++) {
    const a = (end < 0 ? i / rings - 1 : i / rings) * Math.PI / 2;
    profile.push([Math.cos(a) * radius, end * height / 2 + Math.sin(a) * radius]);
  }
  profile[0][0] = profile[profile.length - 1][0] = 0;           // the tips are points, whatever the cosine says
  return lathe(profile, segments);
}

/**
 * A flat ring, upright and facing +z like plane(): from `inner` to `outer`. `sweep` (radians,
 * counter-clockwise from +x) makes it an arc. rotateX(ring(…), -Math.PI / 2) lays it on the ground.
 */
export function ring(inner, outer, segments = 32, sweep = Math.PI * 2) {
  const out = [];
  for (let s = 0; s < segments; s++) {
    const a = (s / segments) * sweep, b = ((s + 1) / segments) * sweep, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    out.push(ca * inner, sa * inner, 0, ca * outer, sa * outer, 0, cb * outer, sb * outer, 0);
    if (inner > 0) out.push(ca * inner, sa * inner, 0, cb * outer, sb * outer, 0, cb * inner, sb * inner, 0);
  }
  return out;
}

/** A flat disc, upright and facing +z; with `sweep`, a slice of one. */
export const disc = (radius = 1, segments = 32, sweep = Math.PI * 2) => ring(0, radius, segments, sweep);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * A pipe along a path: a list of points [x, y, z], or a curve (see catmullRom, bezier), which is
 * read at `segments` + 1 places. radius: a number, or (t) => number for a pipe that tapers
 * (t runs 0 … 1 along it). sides: corners of its section. closed: the end joins the start.
 * caps: false leaves the ends of an open pipe open. The section is carried along without
 * twisting, so a pipe does not wring itself where the path turns.
 */
export function tube(path, radius = 0.1, { segments = 64, sides = 8, closed = false, caps = true } = {}) {
  closed = closed || !!path.closed;
  const pts = path.points ? path.points(closed ? segments : segments + 1) : path.map((p) => [p[0], p[1], p[2] || 0]), n = pts.length;
  const at = (i) => pts[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
  const T = pts.map((_, i) => unit(sub(at(i + 1), at(i - 1))));
  // a first direction square to the path, then carried from point to point by the turn the path itself makes
  const N = [unit(cross(T[0], Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))];
  for (let i = 1; i < n; i++) {
    const axis = cross(T[i - 1], T[i]), s = Math.hypot(axis[0], axis[1], axis[2]), c = dot(T[i - 1], T[i]), v = N[i - 1];
    if (s < 1e-9) { N.push(v); continue; }
    const k = unit(axis), kv = cross(k, v), kd = dot(k, v) * (1 - c);
    N.push(unit([v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]));
  }
  // round a closed path the carried direction may come back turned: the difference is spread along it
  let twist = 0;
  if (closed) {
    const axis = cross(T[n - 1], T[0]), s = Math.hypot(axis[0], axis[1], axis[2]), c = dot(T[n - 1], T[0]), v = N[n - 1];
    let back = v;
    if (s > 1e-9) { const k = unit(axis), kv = cross(k, v), kd = dot(k, v) * (1 - c); back = unit([v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]); }
    twist = Math.atan2(dot(cross(back, N[0]), T[0]), dot(back, N[0]));
  }
  const rings = pts.map((p, i) => {
    const t = closed ? i / n : i / (n - 1 || 1), r = typeof radius === 'function' ? radius(t) : radius, B = cross(T[i], N[i]), turn = twist * (i / n), row = [];
    for (let j = 0; j < sides; j++) { const a = (j / sides) * Math.PI * 2 + turn, c = Math.cos(a) * r, s = Math.sin(a) * r; row.push([p[0] + N[i][0] * c + B[0] * s, p[1] + N[i][1] * c + B[1] * s, p[2] + N[i][2] * c + B[2] * s]); }
    return row;
  });
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < sides; j++) {
    const a = rings[i][j], b = rings[(i + 1) % n][j], c = rings[(i + 1) % n][(j + 1) % sides], d = rings[i][(j + 1) % sides];
    out.push(...a, ...d, ...c, ...a, ...c, ...b);
  }
  if (!closed && caps) for (let j = 1; j < sides - 1; j++) {
    out.push(...rings[0][0], ...rings[0][j + 1], ...rings[0][j], ...rings[n - 1][0], ...rings[n - 1][j], ...rings[n - 1][j + 1]);
  }
  return out;
}

/** A knot: a pipe wound `p` times round an axis and `q` times through the hole of a ring. radius: of the whole; tube: of the pipe. */
export function torusKnot(radius = 1, tube_ = 0.3, segments = 96, sides = 10, p = 2, q = 3) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const u = (i / segments) * Math.PI * 2 * p, r = radius * (2 + Math.cos(q / p * u)) / 2;
    pts.push([r * Math.cos(u), r * Math.sin(u), radius * Math.sin(q / p * u) / 2]);
  }
  return tube(pts, tube_, { sides, closed: true });
}

/** Four triangles: the simplest solid. */
export function tetrahedron(radius = 1) {
  const r = radius / Math.sqrt(3), a = [r, r, r], b = [-r, -r, r], c = [-r, r, -r], d = [r, -r, -r];
  return [...a, ...c, ...b, ...a, ...b, ...d, ...a, ...d, ...c, ...b, ...c, ...d];
}

/** Twenty triangles. */
export const icosahedron = (radius = 1) => sphere(radius, 0);

/** Twelve five-sided faces. */
export function dodecahedron(radius = 1) {
  // each corner of the twenty-triangle solid looks at one face of this one: the middles of the five triangles round it
  const tri = sphere(1, 0), corners = new Map(), out = [];
  for (let f = 0; f < tri.length; f += 9) {
    const m = unit([tri[f] + tri[f + 3] + tri[f + 6], tri[f + 1] + tri[f + 4] + tri[f + 7], tri[f + 2] + tri[f + 5] + tri[f + 8]]);
    for (let k = 0; k < 9; k += 3) {
      const key = tri.slice(f + k, f + k + 3).map((v) => Math.round(v * 1e4)).join();
      if (!corners.has(key)) corners.set(key, { v: tri.slice(f + k, f + k + 3), around: [] });
      corners.get(key).around.push(m);
    }
  }
  for (const { v, around } of corners.values()) {
    const x = unit(cross(v, around[0])), y = cross(v, x);          // put the five in order round the corner
    around.sort((a, b) => Math.atan2(dot(a, y), dot(a, x)) - Math.atan2(dot(b, y), dot(b, x)));
    for (let i = 1; i < 4; i++) for (const q of [around[0], around[i], around[i + 1]]) out.push(q[0] * radius, q[1] * radius, q[2] * radius);
  }
  return out;
}

// ── flat outlines ───────────────────────────────────────────────────────────
const area2 = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; };
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const inside = (p, a, b, c) => turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0;
// an outline with its holes as one counter-clockwise loop: each hole is joined to the outside by a cut there and back
function oneLoop(outline, holes) {
  let loop = outline.map((p) => [p[0], p[1]]);
  if (area2(loop) < 0) loop.reverse();
  const rest = holes.map((h) => { const q = h.map((p) => [p[0], p[1]]); if (area2(q) > 0) q.reverse(); return q; });
  rest.sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])));       // the hole furthest right first
  for (const hole of rest) {
    let m = 0; for (let i = 1; i < hole.length; i++) if (hole[i][0] > hole[m][0]) m = i;
    const M = hole[m];
    // straight to the right of the hole's rightmost corner: the nearest edge of the loop, and of that edge the end further right
    let best = -1, bx = Infinity;
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      if ((a[1] > M[1]) === (b[1] > M[1])) continue;
      const x = a[0] + (M[1] - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
      if (x >= M[0] && x < bx) { bx = x; best = a[0] > b[0] ? i : (i + 1) % loop.length; }
    }
    if (best < 0) continue;                                       // a hole that is not inside: left out
    // a corner of the loop inside the triangle (M, the point hit, that end) hides the end: take the one nearest the ray instead
    const P = loop[best], I = [bx, M[1]];
    let pick = best, least = Infinity;
    for (let i = 0; i < loop.length; i++) {
      const q = loop[i];
      if (i === best || !(P[1] < M[1] ? inside(q, M, P, I) : inside(q, M, I, P))) continue;
      const slope = Math.abs(q[1] - M[1]) / (q[0] - M[0] || 1e-12);
      if (slope < least) { least = slope; pick = i; }
    }
    loop = [...loop.slice(0, pick + 1), ...hole.slice(m), ...hole.slice(0, m + 1), ...loop.slice(pick)];
  }
  return loop;
}
// ears cut off one at a time: a corner that turns left with no other corner inside its triangle
function ears(loop) {
  const idx = loop.map((_, i) => i), out = [];
  let guard = idx.length * idx.length + 8;
  while (idx.length > 3 && guard-- > 0) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = loop[idx[(i + idx.length - 1) % idx.length]], b = loop[idx[i]], c = loop[idx[(i + 1) % idx.length]];
      if (turn(a, b, c) <= 1e-12) continue;
      let clear = true;
      for (const j of idx) { const q = loop[j]; if (q !== a && q !== b && q !== c && !(q[0] === a[0] && q[1] === a[1]) && !(q[0] === b[0] && q[1] === b[1]) && !(q[0] === c[0] && q[1] === c[1]) && inside(q, a, b, c)) { clear = false; break; } }
      if (!clear) continue;
      out.push(a, b, c); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) idx.splice(0, 1);                                   // an outline that crosses itself: give a corner up rather than stop
  }
  if (idx.length === 3) out.push(loop[idx[0]], loop[idx[1]], loop[idx[2]]);
  return out;
}

/**
 * A flat face from an outline: a list of [x, y], in either direction, with `holes` (each an
 * outline of its own) cut out of it. Upright and facing +z, like plane().
 */
export function polygon(outline, holes = []) {
  const out = [];
  for (const p of ears(oneLoop(outline, holes))) out.push(p[0], p[1], 0);
  return out;
}

// every corner of a loop moved into it by `d` (out of it, when d is less than nothing): each edge is moved sideways and
// the corners are where the moved edges meet; at a sharp corner, no further than three times d from where it was
function inset(loop, d) {
  const q = loop.map((p) => [p[0], p[1]]);
  if (area2(q) < 0) q.reverse();                           // round it anticlockwise: in is to the left of every edge
  const n = q.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n];
    let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    const ul = Math.hypot(ux, uy) || 1, vl = Math.hypot(vx, vy) || 1; ux /= ul; uy /= ul; vx /= vl; vy /= vl;
    // the two edges' own ways in, and half-way between them: along that, by as much as brings both edges in by d
    let mx = -uy - vy, my = ux + vx;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-9) { out.push([b[0] - uy * d, b[1] + ux * d]); continue; }       // the loop turns back on itself here
    mx /= ml; my /= ml;
    const along = Math.max(mx * -uy + my * ux, 1 / 3);
    out.push([b[0] + mx * d / along, b[1] + my * d / along]);
  }
  return out;
}

/**
 * An outline pushed out into a solid `depth` thick (centred on z = 0): two faces and the wall
 * between them, with holes if you give them. A star, a gear, a letter, a floor plan.
 * bevel: how far its edges are cut back, front and back (0: square edges; no more than half its depth, and
 * small beside the thinnest part of the shape: a corner is moved in, and two that meet would cross).
 * bevelSegments: 1 cuts each edge off straight; more round it (3 is a soft edge). Give the mesh a crease
 * (crease={ 40 }) and a rounded edge is lit as a round one.
 */
export function extrude(outline, depth = 1, { holes = [], bevel = 0, bevelSegments = 1 } = {}) {
  const z = depth / 2, out = [], b = Math.min(Math.max(0, bevel), z), steps = b > 0 ? Math.max(1, bevelSegments | 0) : 0;
  // the faces: the outline brought in by the bevel, and the holes let out by it
  const face = ears(oneLoop(b > 0 ? inset(outline, b) : outline, b > 0 ? holes.map((h) => inset(h, -b)) : holes));
  for (const p of face) out.push(p[0], p[1], z);
  for (let i = face.length - 1; i >= 0; i--) out.push(face[i][0], face[i][1], -z);
  // a band of wall between two rings of the same loop, the first at z0 and the second at z1 (z1 > z0), facing out of the solid
  const band = (lo, hi, z0, z1) => { for (let i = 0; i < lo.length; i++) { const k = (i + 1) % lo.length, a = lo[i], c = lo[k], d = hi[k], e = hi[i]; out.push(a[0], a[1], z0, c[0], c[1], z0, d[0], d[1], z1, a[0], a[1], z0, d[0], d[1], z1, e[0], e[1], z1); } };
  const wall = (loop, ccw) => {
    let q = loop.map((p) => [p[0], p[1]]);
    if ((area2(q) > 0) !== ccw) q.reverse();
    // a hole is walked the other way round, so that its wall faces into the hole; its bevel lets it out, not in
    const ring = (d) => { if (!d) return q; const r = inset(q, ccw ? d : -d); return ccw ? r : r.reverse(); };
    // from the back face's edge, round its bevel, up the wall, round the front's bevel, to the front face's edge
    const rings = [];
    for (let s = steps; s > 0; s--) { const t = (s / steps) * Math.PI / 2; rings.push([ring(b * (1 - Math.cos(t))), -(z - b) - b * Math.sin(t)]); }
    rings.push([q, -(z - b)]); if (z - b > 0) rings.push([q, z - b]);
    for (let s = 1; s <= steps; s++) { const t = (s / steps) * Math.PI / 2; rings.push([ring(b * (1 - Math.cos(t))), z - b + b * Math.sin(t)]); }
    for (let i = 0; i + 1 < rings.length; i++) band(rings[i][0], rings[i + 1][0], rings[i][1], rings[i + 1][1]);
  };
  wall(outline, true);
  for (const h of holes) wall(h, false);
  return out;
}

/** The lines of a square grid on the ground (y = 0): pairs of points, for a geometry with mode 'lines'. Centre lines come first. */
export function gridLines(size = 10, divisions = 10) {
  const h = size / 2, out = [0, 0, -h, 0, 0, h, -h, 0, 0, h, 0, 0];
  for (let i = 0; i <= divisions; i++) {
    const k = -h + (i / divisions) * size;
    if (Math.abs(k) < 1e-9) continue;
    out.push(k, 0, -h, k, 0, h, -h, 0, k, h, 0, k);
  }
  return out;
}

/** An upright rectangle centred on the origin, facing +z. */
export function plane(w, h) {
  const x = w / 2, y = h / 2;
  return [-x, -y, 0, x, -y, 0, x, y, 0, -x, -y, 0, x, y, 0, -x, y, 0];
}

/** A flat square on the ground (y = 0), facing up. */
export function ground(width, depth = width) {
  const x = width / 2, z = depth / 2;
  return [-x, 0, z, x, 0, z, x, 0, -z, -x, 0, z, x, 0, -z, -x, 0, -z];
}

export function translate(p, x, y, z) { for (let i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z; } return p; }
export function scale(p, x, y = x, z = x) { for (let i = 0; i < p.length; i += 3) { p[i] *= x; p[i + 1] *= y; p[i + 2] *= z; } return p; }
export function rotateX(p, angle) { const c = Math.cos(angle), s = Math.sin(angle); for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], z = p[i + 2]; p[i + 1] = y * c - z * s; p[i + 2] = y * s + z * c; } return p; }
export function rotateY(p, angle) { const c = Math.cos(angle), s = Math.sin(angle); for (let i = 0; i < p.length; i += 3) { const x = p[i], z = p[i + 2]; p[i] = x * c + z * s; p[i + 2] = z * c - x * s; } return p; }
export function rotateZ(p, angle) { const c = Math.cos(angle), s = Math.sin(angle); for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1]; p[i] = x * c - y * s; p[i + 1] = x * s + y * c; } return p; }

/**
 * Which way every corner faces, for lighting: one normal per vertex of a triangle list.
 * crease 0: every triangle is flat (facets). A larger crease (degrees) rounds the edges
 * between triangles that meet at less than that angle, and keeps the sharper ones sharp.
 */
export function normals(p, crease = 0) {
  const n = p.length / 3, out = new Float32Array(p.length), face = new Float32Array(p.length / 3);
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    face[i / 3] = ay * bz - az * by; face[i / 3 + 1] = az * bx - ax * bz; face[i / 3 + 2] = ax * by - ay * bx;       // its length is twice the area: big triangles count for more
  }
  if (crease <= 0) {
    for (let v = 0; v < n; v++) { const f = Math.floor(v / 3) * 3, l = Math.hypot(face[f], face[f + 1], face[f + 2]) || 1; out[v * 3] = face[f] / l; out[v * 3 + 1] = face[f + 1] / l; out[v * 3 + 2] = face[f + 2] / l; }
    return out;
  }
  const limit = Math.cos(crease * Math.PI / 180), at = new Map();
  for (let v = 0; v < n; v++) {
    const key = Math.round(p[v * 3] * 1e4) + ',' + Math.round(p[v * 3 + 1] * 1e4) + ',' + Math.round(p[v * 3 + 2] * 1e4);
    const list = at.get(key); if (list) list.push(v); else at.set(key, [v]);
  }
  for (const list of at.values()) for (const v of list) {
    const f = Math.floor(v / 3) * 3, fl = Math.hypot(face[f], face[f + 1], face[f + 2]) || 1;
    let x = 0, y = 0, z = 0;
    for (const w of list) {
      const g = Math.floor(w / 3) * 3, gl = Math.hypot(face[g], face[g + 1], face[g + 2]);
      if (gl > 0 && (face[f] * face[g] + face[f + 1] * face[g + 1] + face[f + 2] * face[g + 2]) / (fl * gl) >= limit) { x += face[g]; y += face[g + 1]; z += face[g + 2]; }
    }
    const l = Math.hypot(x, y, z) || 1;
    out[v * 3] = x / l; out[v * 3 + 1] = y / l; out[v * 3 + 2] = z / l;
  }
  return out;
}
