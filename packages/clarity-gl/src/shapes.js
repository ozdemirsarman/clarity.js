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

/** A drum standing on the y axis, centred on the origin, with both ends closed. */
export function cylinder(radius, height, segments = 10) {
  const y = height / 2, out = [];
  for (let s = 0; s < segments; s++) {
    const a = (s / segments) * Math.PI * 2, b = ((s + 1) / segments) * Math.PI * 2;
    const ax = Math.sin(a) * radius, az = Math.cos(a) * radius, bx = Math.sin(b) * radius, bz = Math.cos(b) * radius;
    out.push(ax, -y, az, bx, -y, bz, bx, y, bz, ax, -y, az, bx, y, bz, ax, y, az);   // side
    out.push(0, y, 0, ax, y, az, bx, y, bz);                                           // top
    out.push(0, -y, 0, bx, -y, bz, ax, -y, az);                                        // bottom
  }
  return out;
}

/** A flat square on the ground (y = 0), facing up. */
export function ground(width, depth = width) {
  const x = width / 2, z = depth / 2;
  return [-x, 0, z, x, 0, z, x, 0, -z, -x, 0, z, x, 0, -z, -x, 0, -z];
}

export function translate(p, x, y, z) { for (let i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z; } return p; }
export function rotateY(p, angle) { const c = Math.cos(angle), s = Math.sin(angle); for (let i = 0; i < p.length; i += 3) { const x = p[i], z = p[i + 2]; p[i] = x * c + z * s; p[i + 2] = z * c - x * s; } return p; }
export function rotateZ(p, angle) { const c = Math.cos(angle), s = Math.sin(angle); for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1]; p[i] = x * c - y * s; p[i + 1] = x * s + y * c; } return p; }
