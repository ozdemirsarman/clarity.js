// @clarity-js/gl — curves: paths through space to move along and to build from.
//
//   catmullRom(points, { closed })   a smooth path through every point
//   bezier(a, b, c, d?)              a curve pulled towards its middle points (three points, or four)
//   polyline(points, closed)         straight from point to point
//   path(...curves)                  several, one after another
//
// Each gives a curve:
//   curve.at(t)          where it is at t (0 … 1): along a smooth curve t runs faster where the points are far apart
//   curve.along(u)       where it is after the part u (0 … 1) of its length: an even speed
//   curve.tangent(t)     which way it runs there (a unit vector); tangentAlong(u) by length
//   curve.length         how long it is
//   curve.points(n, even = true)   n points along it, evenly spaced (or evenly in t)
//   curve.closed         whether its end is its start
//
// Points are [x, y, z] or [x, y] (z = 0). Give a curve to tube() for a pipe, to <Line> for a
// line, or ask it where to put a camera or a train in every frame.

const P3 = (p) => [p[0], p[1], p[2] || 0];

function curve(at, closed = false, steps = 200) {
  let table = null;                                        // how far along it is at even steps of t, made when first asked
  const lengths = () => {
    if (table) return table;
    table = new Float64Array(steps + 1);
    let prev = at(0);
    for (let i = 1; i <= steps; i++) { const p = at(i / steps); table[i] = table[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p; }
    return table;
  };
  // the t at which the part u of the length has gone by
  const tOf = (u) => {
    const L = lengths(), want = Math.max(0, Math.min(1, u)) * L[steps];
    let lo = 0, hi = steps;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid] < want) lo = mid; else hi = mid; }
    const span = L[hi] - L[lo];
    return (lo + (span > 0 ? (want - L[lo]) / span : 0)) / steps;
  };
  const wrap = (t) => (closed ? t - Math.floor(t) : Math.max(0, Math.min(1, t)));
  const c = {
    closed,
    at: (t) => at(t === 1 && closed ? 1 : wrap(t)),
    along: (u) => at(tOf(closed ? u - Math.floor(u) : u)),
    tangent(t) {
      const e = 1e-4, a = at(closed ? wrap(t - e) : Math.max(0, t - e)), b = at(closed ? wrap(t + e) : Math.min(1, t + e));
      const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    },
    tangentAlong: (u) => c.tangent(tOf(closed ? u - Math.floor(u) : u)),
    get length() { return lengths()[steps]; },
    points(n, even = true) {
      const out = [], last = closed ? n : n - 1;
      for (let i = 0; i < n; i++) { const t = last > 0 ? i / last : 0; out.push(even ? at(tOf(t)) : at(t)); }
      return out;
    },
  };
  return c;
}

/**
 * A smooth path through every point (centripetal Catmull-Rom: it does not loop or overshoot
 * where points are close together). closed: it comes round to the first point again.
 * alpha: 0.5 (centripetal); 0 gives the uniform kind, 1 the chordal.
 */
export function catmullRom(points, { closed = false, alpha = 0.5 } = {}) {
  const P = points.map(P3), n = P.length, spans = closed ? n : n - 1;
  if (n < 2) { const only = P[0] || [0, 0, 0]; return curve(() => [...only], false); }
  const get = (i) => {
    if (closed) return P[((i % n) + n) % n];
    if (i < 0) return [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1], 2 * P[0][2] - P[1][2]];                              // one step back past the start
    if (i >= n) return [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1], 2 * P[n - 1][2] - P[n - 2][2]];    // and one on past the end
    return P[i];
  };
  const knot = (a, b) => Math.max(Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), alpha), 1e-6);
  const mix = (a, b, ta, tb, t) => { const k = (t - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  return curve((t) => {
    const s = Math.max(0, Math.min(spans, t * spans)), i = Math.min(spans - 1, Math.floor(s)), f = s - i;
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const t0 = 0, t1 = t0 + knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3), u = t1 + (t2 - t1) * f;
    const a1 = mix(p0, p1, t0, t1, u), a2 = mix(p1, p2, t1, t2, u), a3 = mix(p2, p3, t2, t3, u);
    return mix(mix(a1, a2, t0, t2, u), mix(a2, a3, t1, t3, u), t1, t2, u);
  }, closed);
}

/** A Bézier curve from `a` to the last point, pulled towards the ones between: three points (one handle) or four (two). */
export function bezier(a, b, c, d) {
  const A = P3(a), B = P3(b), C = P3(c), D = d ? P3(d) : null;
  return curve((t) => {
    const s = 1 - t, out = [0, 0, 0];
    for (let k = 0; k < 3; k++) out[k] = D ? s * s * s * A[k] + 3 * s * s * t * B[k] + 3 * s * t * t * C[k] + t * t * t * D[k] : s * s * A[k] + 2 * s * t * B[k] + t * t * C[k];
    return out;
  });
}

/** Straight from point to point. */
export function polyline(points, closed = false) {
  const P = points.map(P3), n = P.length, spans = closed ? n : n - 1;
  if (n < 2) { const only = P[0] || [0, 0, 0]; return curve(() => [...only], false); }
  return curve((t) => {
    const s = Math.max(0, Math.min(spans, t * spans)), i = Math.min(spans - 1, Math.floor(s)), f = s - i, a = P[i], b = P[(i + 1) % n];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }, closed, spans * Math.ceil(200 / spans));               // measured at every corner: its length is exact
}

/** Several curves one after another, as one: each takes the part of t its length is of the whole. */
export function path(...curves) {
  const list = curves.flat(), ends = [];
  let total = 0;
  for (const c of list) { total += c.length; ends.push(total); }
  return curve((t) => {
    const want = t * total;
    let i = 0;
    while (i < list.length - 1 && ends[i] < want) i++;
    const from = i ? ends[i - 1] : 0, len = ends[i] - from;
    return list[i].at(len > 0 ? Math.min(1, (want - from) / len) : 0);
  }, false, Math.min(2000, 200 * list.length));
}
