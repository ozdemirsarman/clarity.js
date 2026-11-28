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
