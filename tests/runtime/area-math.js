/**
 * The arithmetic of a light with an area, in numbers: what packages/clarity-gl/src/arealight.js
 * does in its shader, kept beside it line for line. The unit tests hold it to what such a light
 * must give (tests/runtime/arealight.js: closed forms, and the rectangle added up piece by
 * piece); the GPU tests hold the shader to it (tests/e2e/run.mjs, "Area light").
 */

import { roundShare, thrown } from './film-math.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => times(a, 1 / (Math.hypot(...a) || 1));
export { dot, sub, add, times, cross, unit };

// areaEdge()
const edge = (a, b) => { const x = Math.min(1, Math.max(-1, dot(a, b))); return times(cross(a, b), Math.acos(x) / Math.max(Math.sqrt(1 - x * x), 1e-6)); };

/**
 * What a shape of light (its middle `at`, half its width as the vector X, half its height as Y; a
 * rectangle and a disc glow towards cross(X, Y)) gives a point P of a surface facing N:
 *   share   how much of the half ball over P it fills, each part weighed by how squarely it shines on the surface (0 … 1)
 *   sum     Lambert's sum, as a vector; size: how big the shape looks from P, facing it (a solid angle)
 * kind: 1 a rectangle, 2 a disc (twelve corners, a hair outside the circle), 3 a tube (X along it, |Y| half its
 * thickness: a rectangle turned about X to face P).
 */
export function areaSeen(P, N, at, X, Y, kind = 1) {
  const to = sub(at, P), thick = Math.hypot(...Y), none = (face) => ({ share: 0, sum: [0, 0, 0], size: 0, to, face, X, Y, thick });
  if (kind === 3) { const side = cross(X, to), l = Math.hypot(...side); if (l < 1e-6) return none([0, 0, 0]); Y = times(side, thick / l); }
  const face = cross(X, Y);
  if (kind !== 3 && dot(face, to) >= 0) return none(face);
  let first = null, last = null, count = 0, sum = [0, 0, 0];
  const put = (v) => { const way = unit(v); if (!count) first = way; else sum = add(sum, edge(last, way)); last = way; count++; };
  const corner = (k) => (kind === 2 ? add(to, times(add(times(X, Math.cos(k * 0.52359878)), times(Y, Math.sin(k * 0.52359878))), 1.02332671))
    : add(add(to, times(X, k === 1 || k === 2 ? 1 : -1)), times(Y, k === 2 || k === 3 ? 1 : -1)));
  let a = corner(0), da = dot(N, a);
  for (let k = 1; k <= (kind === 2 ? 12 : 4); k++) {
    const b = corner(k), db = dot(N, b);
    if (da >= 0) put(a);
    if (da * db < 0) put(add(a, times(sub(b, a), da / (da - db))));
    a = b; da = db;
  }
  if (count < 3) return none(face);
  sum = add(sum, edge(last, first));
  return { share: Math.abs(dot(sum, N)) / (2 * Math.PI), sum, size: Math.hypot(...sum) / 2, to, face, X, Y, thick };
}

/** areaLit(): the light a point sends to the eye (V: towards it) from one shape whose face shows `light`. */
export function areaLit(P, N, V, at, X, Y, light, matte, f0, rough, kind = 1) {
  const seen = areaSeen(P, N, at, X, Y, kind);
  if (!seen.size) return [0, 0, 0];
  const a = Math.max(rough, 0.0525) ** 2, a2 = a * a, { to, face } = seen;
  Y = seen.Y;
  const R = sub(times(N, 2 * dot(N, V)), V);
  let L;
  if (kind === 3) {
    const from = sub(to, X), along = times(X, 2), ra = dot(R, along), t = Math.min(1, Math.max(0, (dot(R, from) * ra - dot(from, along)) / Math.max(dot(along, along) - ra * ra, 1e-6)));
    const near = add(from, times(along, t)), out = sub(times(R, dot(near, R)), near);
    L = unit(add(near, times(out, Math.min(1, Math.max(0, seen.thick / Math.max(Math.hypot(...out), 1e-6))))));
  } else {
    const along = dot(R, face), hit = along < 0 ? times(R, dot(to, face) / along) : times(R, Math.hypot(...to)), d = sub(hit, to);
    let on = [dot(d, X) / dot(X, X), dot(d, Y) / dot(Y, Y)];
    if (kind === 2) { const l = Math.max(1, Math.hypot(...on)); on = [on[0] / l, on[1] / l]; } else on = on.map((v) => Math.min(1, Math.max(-1, v)));
    L = unit(add(add(to, times(X, on[0])), times(Y, on[1])));
  }
  const blur = 4 * Math.PI * a2 * Math.max(dot(V, unit(add(L, V))), 1e-3), glint = roundShare(L, N, V, a2) * seen.size * blur / (blur + seen.size), F = thrown(L, V, f0);
  return [0, 1, 2].map((k) => light[k] * (matte[k] * seen.share + F[k] * glint));
}

/** The same share with no formula: the rectangle cut into n × n pieces, each a small light of its own. */
export function areaAddedUp(P, N, at, X, Y, n = 400) {
  const face = unit(cross(X, Y)), piece = 4 * Math.hypot(...X) * Math.hypot(...Y) / (n * n);
  let sum = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = add(add(at, times(X, (i + 0.5) / n * 2 - 1)), times(Y, (j + 0.5) / n * 2 - 1)), d = sub(q, P), r2 = dot(d, d), r = Math.sqrt(r2), on = dot(N, d) / r, off = -dot(face, d) / r;
    if (on > 0 && off > 0) sum += on * off * piece / r2;
  }
  return sum / Math.PI;
}
