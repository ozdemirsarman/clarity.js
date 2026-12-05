// @clarity-js/gl — clusters: a mesh cut into small pieces, with coarser pieces to stand in for them.
//
//   const data = buildClusters(triangles)        // or a Geometry, or { position, index, normal, color }
//
// This is the making half of virtual geometry (virtual.js draws it). A mesh of a million
// triangles is too much to draw when it is far away and exactly right when the eye is on it,
// and usually both at once: near at one end, far at the other. So it is cut into clusters of
// up to 128 triangles, and for every few neighbouring clusters a coarser version is made, with
// half the triangles, cut into clusters again; and so on up, until a handful of clusters stand
// for the whole mesh. To draw it, each cluster is asked one question that it can answer alone
// (cutOf() below, and the same in a compute pass), and the answers fit together into one whole
// surface, fine where the eye is and coarse where it is not, with no holes between.
//
// Why there are no holes: when a group of clusters is made coarser, the corners on the edge of
// the group are not touched. So a group's coarse version meets its neighbours exactly as its
// fine version did, whichever version each neighbour is drawn at. On the next level the groups
// are formed anew, across those edges, so the edges that had to stay are free to go there.
// Corners are only ever moved onto other corners of the mesh, never to new places: every
// level draws from the one list of corners the mesh came with.
//
// It runs wherever JavaScript does: in the page, in a worker, or once in a build step with
// the result kept (it is plain typed arrays). A hundred thousand triangles take about a second.

const SIZE = 128;

// ── the mesh as corners and triangles ────────────────────────────────────────
// Corners at the same place become one (a list of triangles repeats them; a model splits them
// where its pictures or its facets meet): the pieces must know which triangles touch.
function weld(source) {
  const g = source && source.attributes ? { position: source.attributes.position.data, normal: source.attributes.normal?.data, color: source.attributes.color?.data, index: source.index?.data } : source && source.position ? source : { position: source };
  const pos = g.position, n = pos.length / 3 | 0, idx = g.index || null, count = idx ? idx.length : n;
  // "the same place" allows for the last digit: shapes worked out face by face do not agree to the bit where faces meet
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) { const x = pos[v * 3 + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
  const within = Math.max(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1e-6, 1e-12), cell = within * 4, w2 = within * within;
  const id = new Uint32Array(n), buckets = new Map(), P = [], from = [];
  const key = (i, j, k) => (i * 73856093 ^ j * 19349663 ^ k * 83492791) | 0;
  for (let v = 0; v < n; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const i0 = Math.floor((x - within) / cell), i1 = Math.floor((x + within) / cell), j0 = Math.floor((y - within) / cell), j1 = Math.floor((y + within) / cell), k0 = Math.floor((z - within) / cell), k1 = Math.floor((z + within) / cell);
    let found = -1;
    for (let i = i0; i <= i1 && found < 0; i++) for (let j = j0; j <= j1 && found < 0; j++) for (let k = k0; k <= k1 && found < 0; k++) {
      const list = buckets.get(key(i, j, k));
      if (list) for (const w of list) if ((P[w * 3] - x) ** 2 + (P[w * 3 + 1] - y) ** 2 + (P[w * 3 + 2] - z) ** 2 <= w2) { found = w; break; }
    }
    if (found < 0) {
      found = from.length; from.push(v); P.push(x, y, z);
      const h = key(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell)), list = buckets.get(h);
      if (list) list.push(found); else buckets.set(h, [found]);
    }
    id[v] = found;
  }
  const tris = [];
  for (let i = 0; i + 2 < count; i += 3) {
    const a = id[idx ? idx[i] : i], b = id[idx ? idx[i + 1] : i + 1], c = id[idx ? idx[i + 2] : i + 2];
    if (a !== b && b !== c && a !== c) tris.push(a, b, c);
  }
  const position = new Float32Array(P), V = from.length, normal = new Float32Array(V * 3);
  // which way each corner faces: what the mesh said (added up where corners became one), or else worked out from the triangles round it
  if (g.normal) for (let v = 0; v < n; v++) { const w = id[v] * 3; normal[w] += g.normal[v * 3]; normal[w + 1] += g.normal[v * 3 + 1]; normal[w + 2] += g.normal[v * 3 + 2]; }
  else for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i] * 3, b = tris[i + 1] * 3, c = tris[i + 2] * 3;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { normal[k] += nx; normal[k + 1] += ny; normal[k + 2] += nz; }
  }
  for (let v = 0; v < V; v++) { const l = Math.hypot(normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]) || 1; normal[v * 3] /= l; normal[v * 3 + 1] /= l; normal[v * 3 + 2] /= l; }
  let color = null;
  if (g.color) { color = new Float32Array(V * 3); for (let w = 0; w < V; w++) for (let k = 0; k < 3; k++) color[w * 3 + k] = g.color[from[w] * 3 + k]; }
  return { position, normal, color, tris: new Uint32Array(tris), V };
}

// ── cutting triangles into clusters ──────────────────────────────────────────
// A cluster grows from one triangle by taking, each time, the neighbour that shares most edges
// with it (and of those the nearest to where it started): compact, with a short edge round it.
function clusterize(tris, P, V, most) {
  const n = tris.length / 3, next = new Int32Array(n * 3).fill(-1), open = new Map(), max = Math.ceil(n / Math.ceil(n / most));       // as many clusters as it takes, all about the same size
  for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) {
    const a = tris[t * 3 + e], b = tris[t * 3 + (e + 1) % 3], key = a < b ? a * V + b : b * V + a, other = open.get(key);
    if (other === undefined) open.set(key, t * 3 + e);
    else { next[t * 3 + e] = other / 3 | 0; next[other] = t; open.delete(key); }
  }
  const mid = new Float32Array(n * 3);
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) mid[t * 3 + k] = (P[tris[t * 3] * 3 + k] + P[tris[t * 3 + 1] * 3 + k] + P[tris[t * 3 + 2] * 3 + k]) / 3;
  const taken = new Uint8Array(n), of = new Int32Array(n), parts = [], waiting = [];
  let scan = 0;
  for (;;) {
    let seed = -1;
    while (waiting.length && seed < 0) { const t = waiting.pop(); if (!taken[t]) seed = t; }      // start beside what is already cut, so no islands are left between
    while (seed < 0 && scan < n) { if (!taken[scan]) seed = scan; scan++; }
    if (seed < 0) break;
    const mine = [], near = new Map(), sx = mid[seed * 3], sy = mid[seed * 3 + 1], sz = mid[seed * 3 + 2];
    let t = seed;
    while (t >= 0) {
      taken[t] = 1; of[t] = parts.length; mine.push(t); near.delete(t);
      for (let e = 0; e < 3; e++) { const o = next[t * 3 + e]; if (o >= 0 && !taken[o]) near.set(o, (near.get(o) || 0) + 1); }
      if (mine.length >= max) break;
      t = -1;
      let most = 0, least = Infinity;
      for (const [o, shared] of near) {
        const d = (mid[o * 3] - sx) ** 2 + (mid[o * 3 + 1] - sy) ** 2 + (mid[o * 3 + 2] - sz) ** 2;
        if (shared > most || (shared === most && d < least)) { most = shared; least = d; t = o; }
      }
    }
    for (const o of near.keys()) waiting.push(o);
    parts.push(mine);
  }
  // a scrap left between clusters (growing stops where it must) joins the neighbour it shares most edges with, if that stays within half as much again
  const order = parts.map((_, i) => i).sort((a, b) => parts[a].length - parts[b].length);
  for (const i of order) {
    const mine = parts[i];
    if (!mine.length || mine.length * 4 >= max) continue;
    const beside = new Map();
    for (const t of mine) for (let e = 0; e < 3; e++) { const o = next[t * 3 + e]; if (o >= 0 && of[o] !== i) beside.set(of[o], (beside.get(of[o]) || 0) + 1); }
    let best = -1, top = 0;
    for (const [o, shared] of beside) if (shared > top && parts[o].length + mine.length <= max * 1.5) { top = shared; best = o; }
    if (best < 0) continue;
    for (const t of mine) { of[t] = best; parts[best].push(t); }
    parts[i] = [];
  }
  const out = [];
  for (const mine of parts) {
    if (!mine.length) continue;
    const list = new Uint32Array(mine.length * 3);
    for (let i = 0; i < mine.length; i++) { list[i * 3] = tris[mine[i] * 3]; list[i * 3 + 1] = tris[mine[i] * 3 + 1]; list[i * 3 + 2] = tris[mine[i] * 3 + 2]; }
    out.push(list);
  }
  return out;
}

// the edges that go round a set of triangles (each belongs to one triangle of the set only): key → how many times seen
function rim(lists, V) {
  const seen = new Map();
  for (const tris of lists) for (let i = 0; i < tris.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = tris[i + e], b = tris[i + (e + 1) % 3], key = a < b ? a * V + b : b * V + a;
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  return seen;
}

// ── neighbouring clusters, a few at a time ───────────────────────────────────
function groupUp(clusters, V, want = 4) {
  if (clusters.length <= want * 4) return [clusters.map((_, i) => i)];       // the last few: all together, with no edge between groups left to keep
  const owner = new Map(), touch = clusters.map(() => new Map());
  clusters.forEach((c, i) => { for (const [key, times] of rim([c.tris], V)) if (times === 1) { const o = owner.get(key); if (o === undefined) owner.set(key, i); else { touch[i].set(o, (touch[i].get(o) || 0) + 1); touch[o].set(i, (touch[o].get(i) || 0) + 1); } } });
  const of = new Int32Array(clusters.length).fill(-1), groups = [];
  for (let i = 0; i < clusters.length; i++) {
    if (of[i] >= 0) continue;
    const g = [i]; of[i] = groups.length;
    while (g.length < want) {
      // a neighbour that was made from another group counts for more: the edge between them had to stay last time, and inside one group it is free to go
      const score = new Map();
      for (const m of g) for (const [o, w] of touch[m]) if (of[o] < 0) score.set(o, (score.get(o) || 0) + (clusters[o].born === clusters[m].born && clusters[m].born >= 0 ? w * 0.2 : w));
      let best = -1, most = 0;
      for (const [o, w] of score) if (w > most) { most = w; best = o; }
      if (best < 0) break;
      g.push(best); of[best] = groups.length;
    }
    groups.push(g);
  }
  // one left on its own joins the neighbouring group it touches most (a group of one cannot be made coarser: its whole edge must stay)
  for (let k = 0; k < groups.length; k++) {
    if (groups[k].length !== 1) continue;
    const i = groups[k][0];
    let best = -1, most = 0;
    for (const [o, w] of touch[i]) if (of[o] !== k && groups[of[o]].length < want * 2 && w > most) { most = w; best = of[o]; }
    if (best >= 0) { groups[best].push(i); of[i] = best; groups[k] = []; }
  }
  return groups.filter((g) => g.length);
}

// ── fewer triangles ──────────────────────────────────────────────────────────
// Each corner remembers the planes of the mesh's own triangles that it stands for (as one
// quadric: the sum of their squared distances, weighted by area): its own to begin with, and
// those of every corner that has been moved onto it since, on this level or a finer one. Moving
// corner u onto its neighbour v costs what v's place is away from all the planes both remember:
// how far the surface would be from where the mesh had it. The cheapest move is made, again and
// again. A move is refused if it would turn a triangle over, squash it flat, or pinch the
// surface; and a corner on the list `fixed` is never moved (others may move onto it).
function simplify(tris, P, fixed, target, kept, { limit = null, group = null, flat = false, sliver = 0, facing = null } = {}) {
  // the corners of these triangles, numbered from 0 for the work
  const n = tris.length / 3, T = new Uint32Array(n * 3), ids = [], local = new Map();
  for (let i = 0; i < tris.length; i++) { let l = local.get(tris[i]); if (l === undefined) { l = ids.length; ids.push(tris[i]); local.set(tris[i], l); } T[i] = l; }
  const V = ids.length, X = new Float64Array(V * 3), held = new Uint8Array(V), Q = new Float64Array(V * 11), round = Array.from({ length: V }, () => new Set()), alive = new Uint8Array(n).fill(1);
  for (let v = 0; v < V; v++) { X[v * 3] = P[ids[v] * 3]; X[v * 3 + 1] = P[ids[v] * 3 + 1]; X[v * 3 + 2] = P[ids[v] * 3 + 2]; held[v] = fixed.has(ids[v]) ? 1 : 0; for (let k = 0; k < 11; k++) Q[v * 11 + k] = kept[ids[v] * 11 + k]; }
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) round[T[t * 3 + k]].add(t);
  const cost = (u, v) => {
    const a = u * 11, b = v * 11, x = X[v * 3], y = X[v * 3 + 1], z = X[v * 3 + 2];
    return x * ((Q[a] + Q[b]) * x + 2 * (Q[a + 1] + Q[b + 1]) * y + 2 * (Q[a + 2] + Q[b + 2]) * z + 2 * (Q[a + 3] + Q[b + 3])) + y * ((Q[a + 4] + Q[b + 4]) * y + 2 * (Q[a + 5] + Q[b + 5]) * z + 2 * (Q[a + 6] + Q[b + 6])) + z * ((Q[a + 7] + Q[b + 7]) * z + 2 * (Q[a + 8] + Q[b + 8])) + Q[a + 9] + Q[b + 9];
  };
  const beside = (w) => { const s = new Set(); for (const t of round[w]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== w) s.add(T[t * 3 + k]); return s; };
  const allowed = (u, v) => {
    // the corners both touch must be just the ones across their shared triangles: otherwise the surface would pinch
    const bu = beside(u), bv = beside(v);
    let both = 0, shared = 0;
    for (const w of bu) if (bv.has(w)) both++;
    for (const t of round[u]) if (T[t * 3] === v || T[t * 3 + 1] === v || T[t * 3 + 2] === v) shared++;
    if (both !== shared) return false;
    for (const t of round[u]) {
      const i = t * 3;
      if (T[i] === v || T[i + 1] === v || T[i + 2] === v) continue;       // this one goes
      const at = (w) => (w === u ? v : w) * 3, a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, a2 = at(T[i]), b2 = at(T[i + 1]), c2 = at(T[i + 2]);
      const ox = (X[b + 1] - X[a + 1]) * (X[c + 2] - X[a + 2]) - (X[b + 2] - X[a + 2]) * (X[c + 1] - X[a + 1]), oy = (X[b + 2] - X[a + 2]) * (X[c] - X[a]) - (X[b] - X[a]) * (X[c + 2] - X[a + 2]), oz = (X[b] - X[a]) * (X[c + 1] - X[a + 1]) - (X[b + 1] - X[a + 1]) * (X[c] - X[a]);
      const nx = (X[b2 + 1] - X[a2 + 1]) * (X[c2 + 2] - X[a2 + 2]) - (X[b2 + 2] - X[a2 + 2]) * (X[c2 + 1] - X[a2 + 1]), ny = (X[b2 + 2] - X[a2 + 2]) * (X[c2] - X[a2]) - (X[b2] - X[a2]) * (X[c2 + 2] - X[a2 + 2]), nz = (X[b2] - X[a2]) * (X[c2 + 1] - X[a2 + 1]) - (X[b2 + 1] - X[a2 + 1]) * (X[c2] - X[a2]);
      const lo = Math.hypot(ox, oy, oz), ln = Math.hypot(nx, ny, nz);
      const longest = (p, q, r) => Math.max((X[q] - X[p]) ** 2 + (X[q + 1] - X[p + 1]) ** 2 + (X[q + 2] - X[p + 2]) ** 2, (X[r] - X[q]) ** 2 + (X[r + 1] - X[q + 1]) ** 2 + (X[r + 2] - X[q + 2]) ** 2, (X[p] - X[r]) ** 2 + (X[p + 1] - X[r + 1]) ** 2 + (X[p + 2] - X[r + 2]) ** 2);
      const was = lo / (longest(a, b, c) || 1), shape = ln / (longest(a2, b2, c2) || 1);
      if (was < 1e-5) { if (shape < 1e-5) continue; return false; }          // a triangle with no area faces nowhere and cannot be turned over: it may be moved while it stays one (it is the next to go), and is not opened out
      if (sliver > 0 && lo < Math.sqrt(longest(a, b, c)) * sliver) {
        // one with next to no height: which way it faces says nothing (it may lie turned over, and no one sees it). It may
        // stay one; made into a triangle with some height, it has to face as the surface does there
        if (ln < Math.sqrt(longest(a2, b2, c2)) * sliver) continue;
        if (!facing) return false;
        const f = facing((X[a2] + X[b2] + X[c2]) / 3, (X[a2 + 1] + X[b2 + 1] + X[c2 + 1]) / 3, (X[a2 + 2] + X[b2 + 2] + X[c2 + 2]) / 3);
        if (f[0] * nx + f[1] * ny + f[2] * nz < 0.2 * ln * Math.hypot(f[0], f[1], f[2])) return false;
        continue;
      }
      if (ln < 1e-12 || ox * nx + oy * ny + oz * nz < 0.2 * lo * ln) return false;
      // a needle (a tenth as high as it is long, or less) is not made, unless the triangle was a worse one already
      if (shape < 0.1 && shape < was && !(flat && ox * nx + oy * ny + oz * nz > 0.999999 * lo * ln)) return false;      // (flat: on a flat side a long thin triangle is as good as any, and a wall is two of them)
    }
    return true;
  };
  let left = n, worst = 0, sum = 0, moves = 0, enough = false;
  const stale = new Uint8Array(V);
  while (left > target && !enough) {
    // every move that could be made, cheapest first; then as many as do not disturb one another, before looking again
    const from = [], to = [], costs = [];
    for (let t = 0; t < n; t++) {
      if (!alive[t]) continue;
      for (let e = 0; e < 3; e++) {
        const a = T[t * 3 + e], b = T[t * 3 + (e + 1) % 3];
        if (!held[a]) { from.push(a); to.push(b); costs.push(cost(a, b)); }
        if (!held[b]) { from.push(b); to.push(a); costs.push(cost(b, a)); }
      }
    }
    const order = Array.from(costs.keys()).sort((p, q) => costs[p] - costs[q]);
    stale.fill(0);
    let moved = 0;
    for (const k of order) {
      if (left <= target) break;
      const u = from[k], v = to[k];
      if (stale[u] || stale[v]) continue;
      // once a good part is gone, a move that costs several times what the moves so far did is where to stop:
      // the rest of this group can only be had by pulling the surface about, and the next level will group it otherwise
      const away = Math.sqrt(Math.max(costs[k], 0) / (Q[u * 11 + 10] + Q[v * 11 + 10] || 1));
      if (limit != null) { if (away > limit) { enough = !moved; break; } }           // (asked to stay within a distance: every move nearer than that, and no other)
      else if (left <= n * 0.7 && moves > 8 && away > 4 * (sum / moves) + 1e-12) { enough = true; break; }
      if (group && group[ids[u]] !== group[ids[v]]) continue;                         // a corner goes only onto one of its own kind (its colour)
      if (!allowed(u, v)) continue;
      worst = Math.max(worst, away); sum += away; moves++;
      for (const t of round[u]) {
        const i = t * 3;
        if (T[i] === v || T[i + 1] === v || T[i + 2] === v) { alive[t] = 0; left--; for (let c = 0; c < 3; c++) if (T[i + c] !== u) round[T[i + c]].delete(t); continue; }
        for (let c = 0; c < 3; c++) if (T[i + c] === u) T[i + c] = v;
        round[v].add(t);
      }
      round[u].clear();
      for (let c = 0; c < 11; c++) Q[v * 11 + c] += Q[u * 11 + c];
      stale[u] = stale[v] = 1;
      for (const w of beside(v)) stale[w] = 1;             // their triangles changed: what was worked out for them no longer holds
      moved++;
    }
    if (!moved) break;
  }
  const out = new Uint32Array(left * 3);
  for (let t = 0, o = 0; t < n; t++) if (alive[t]) { out[o++] = ids[T[t * 3]]; out[o++] = ids[T[t * 3 + 1]]; out[o++] = ids[T[t * 3 + 2]]; }
  for (let v = 0; v < V; v++) if (round[v].size) for (let k = 0; k < 11; k++) kept[ids[v] * 11 + k] = Q[v * 11 + k];       // what each corner that is left now stands for
  return { tris: out, error: worst };
}

/**
 * A mesh with fewer triangles and the same surface, to within a distance: flat parts lose nearly all of theirs,
 * curved ones only what the distance allows. The surface stays closed where it was, with the holes it had (a move
 * that would pinch it or turn a triangle over is not made).
 *   position, index      the mesh (its corners are not moved; those no longer used are simply not named)
 *   limit                how far the new surface may be from the old one, in the mesh's units
 *   group                (optional) a number for every corner: a corner is only moved onto one with the same number
 *   normal, weight       (optional) the way the true surface faces at every corner, and how much that counts beside a
 *                        triangle's area: a corner then also keeps to its own side and to its neighbours' (for a mesh whose
 *                        corners were put on an edge of the solid, where the triangles along the edge have no area to speak of)
 *   sliver, facing       (optional) a triangle lower than `sliver` (its height) faces nowhere that can be trusted; one that
 *                        a move would give more height than that has to face as facing(x, y, z) → [nx, ny, nz] says the
 *                        surface does at its middle (with no `facing`, such a move is not made)
 * → { index: Uint32Array, error: the furthest it went }
 */
export function thin(position, index, { limit, group = null, normal = null, weight = 0, sliver = 0, facing = null } = {}) {
  const V = position.length / 3, kept = new Float64Array(V * 11), tris = index instanceof Uint32Array ? index : Uint32Array.from(index);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz), area = l / 2;
    if (l > 0) { nx /= l; ny /= l; nz /= l; }
    const d = -(nx * position[a] + ny * position[a + 1] + nz * position[a + 2]);
    for (let k = 0; k < 3; k++) {
      const q = tris[t + k] * 11;
      kept[q] += area * nx * nx; kept[q + 1] += area * nx * ny; kept[q + 2] += area * nx * nz; kept[q + 3] += area * nx * d; kept[q + 4] += area * ny * ny; kept[q + 5] += area * ny * nz; kept[q + 6] += area * ny * d; kept[q + 7] += area * nz * nz; kept[q + 8] += area * nz * d; kept[q + 9] += area * d * d; kept[q + 10] += area;
    }
  }
  if (normal && weight > 0) {
    // what each corner knows of the surface besides its own triangles: the side it stands in, and its neighbours' sides
    const side = (at, of) => {
      const q = at * 11, nx = normal[of * 3], ny = normal[of * 3 + 1], nz = normal[of * 3 + 2], d = -(nx * position[of * 3] + ny * position[of * 3 + 1] + nz * position[of * 3 + 2]);
      kept[q] += weight * nx * nx; kept[q + 1] += weight * nx * ny; kept[q + 2] += weight * nx * nz; kept[q + 3] += weight * nx * d; kept[q + 4] += weight * ny * ny; kept[q + 5] += weight * ny * nz; kept[q + 6] += weight * ny * d; kept[q + 7] += weight * nz * nz; kept[q + 8] += weight * nz * d; kept[q + 9] += weight * d * d; kept[q + 10] += weight;
    };
    for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) { const a = tris[t + k], b = tris[t + (k + 1) % 3]; side(a, b); side(a, a); }
  }
  const made = simplify(tris, position, new Set(), 4, kept, { limit, group, flat: true, sliver, facing });
  return { index: made.tris, error: made.error };
}

// the ball round some triangles' corners
function ballOf(tris, P) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const v of tris) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  let r = 0;
  for (const v of tris) r = Math.max(r, (P[v * 3] - c[0]) ** 2 + (P[v * 3 + 1] - c[1]) ** 2 + (P[v * 3 + 2] - c[2]) ** 2);
  return [c[0], c[1], c[2], Math.sqrt(r)];
}
// a ball that holds several balls
function ballRound(balls) {
  const c = [0, 0, 0];
  for (const b of balls) { c[0] += b[0] / balls.length; c[1] += b[1] / balls.length; c[2] += b[2] / balls.length; }
  let r = 0;
  for (const b of balls) r = Math.max(r, Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) + b[3]);
  return [c[0], c[1], c[2], r];
}

/** How many numbers a cluster takes in `data.clusters`: its own ball and its parents' ball for the question of detail, the ball round its own corners, the two errors, and where its triangles are. */
export const CLUSTER = 16;

/**
 * Cuts a mesh into clusters and makes the coarser levels. source: a list of triangles (what
 * box() and the other shapes give), a Geometry, or { position, index, normal, color }.
 * size (128): the most triangles in a cluster.
 *
 * It gives plain data: position, normal (and color) for every corner, `indices` (the triangles
 * of every cluster of every level, one after another), `clusters` (CLUSTER numbers each: read
 * them through cutOf(), or see virtual.js), `count`, the `levels` ([{ clusters, triangles }],
 * finest first) and the `triangles` of the mesh as it came. Corners at the same place are made
 * one, so the mesh is smooth where it had hard edges, and pictures laid on it are not kept:
 * colour it by corner, by where it faces, or by where it is.
 */
export function buildClusters(source, { size = SIZE } = {}) {
  const { position, normal, color, tris, V } = weld(source), P = position;
  const all = [], levels = [];
  // what every corner stands for to begin with: the planes of the triangles round it
  const kept = new Float64Array(V * 11);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz), area = l / 2;
    if (l > 0) { nx /= l; ny /= l; nz /= l; }
    const d = -(nx * P[a] + ny * P[a + 1] + nz * P[a + 2]);
    for (let k = 0; k < 3; k++) {
      const q = tris[t + k] * 11;
      kept[q] += area * nx * nx; kept[q + 1] += area * nx * ny; kept[q + 2] += area * nx * nz; kept[q + 3] += area * nx * d; kept[q + 4] += area * ny * ny; kept[q + 5] += area * ny * nz; kept[q + 6] += area * ny * d; kept[q + 7] += area * nz * nz; kept[q + 8] += area * nz * d; kept[q + 9] += area * d * d; kept[q + 10] += area;
    }
  }
  let now = clusterize(tris, P, V, size).map((t) => ({ tris: t, error: 0, ball: ballOf(t, P), parent: null, own: null, born: -1 }));
  let births = 0;
  for (const c of now) c.own = c.ball;
  for (;;) {
    levels.push({ clusters: now.length, triangles: now.reduce((s, c) => s + c.tris.length / 3, 0) });
    all.push(...now);
    if (now.length < 2) break;
    const next = [];
    for (const g of groupUp(now, V)) {
      const members = g.map((i) => now[i]), lists = members.map((c) => c.tris);
      let total = 0; for (const l of lists) total += l.length;
      const merged = new Uint32Array(total), fixed = new Set();
      let o = 0; for (const l of lists) { merged.set(l, o); o += l.length; }
      for (const [key, times] of rim(lists, V)) if (times === 1) { fixed.add(Math.floor(key / V)); fixed.add(key % V); }
      const made = simplify(merged, P, fixed, Math.ceil(total / 6), kept);
      if (made.tris.length > total * 0.75) continue;       // it would not give: these clusters are the coarsest this part of the mesh gets
      // the question of detail is asked of the whole group at once: one ball that holds its members' balls, one error that is never less than theirs
      const ball = ballRound(members.map((c) => c.ball)), error = Math.max(...members.map((c) => c.error), made.error * 2, 1e-9);       // twice the typical distance: nearer the largest
      for (const c of members) c.parent = { ball, error };
      for (const t of clusterize(made.tris, P, V, size)) next.push({ tris: t, error, ball, parent: null, own: ballOf(t, P), born: births });
      births++;
    }
    if (!next.length || next.length >= now.length) break;
    now = next;
  }
  let total = 0; for (const c of all) total += c.tris.length;
  const indices = new Uint32Array(total), clusters = new Float32Array(all.length * CLUSTER), whole = new Uint32Array(clusters.buffer);
  let at = 0;
  all.forEach((c, i) => {
    const o = i * CLUSTER, p = c.parent;
    clusters.set(c.ball, o); clusters.set(p ? p.ball : c.ball, o + 4); clusters.set(c.own, o + 8);
    clusters[o + 12] = c.error; clusters[o + 13] = p ? p.error : 1e30;          // the coarsest have no parents: nothing stands in for them
    whole[o + 14] = at; whole[o + 15] = c.tris.length;
    indices.set(c.tris, at); at += c.tris.length;
  });
  return { position, normal, color, indices, clusters, count: all.length, levels, triangles: tris.length / 3 };
}

/**
 * The question every cluster answers, in the page: which clusters are drawn for an eye at `eye`
 * (in the mesh's own space) when an error of `pixels` on the screen is allowed. scale: how many
 * pixels a length of 1 is at a distance of 1 (half the picture's height × the camera's
 * projection[5]); near: the nearest the eye is taken to be to a ball. flat: a camera with no
 * perspective, where distance does not count and `scale` is pixels to a length of 1.
 *
 * A cluster is drawn when its own error is small enough to show, and its parents' is not: of
 * every chain from a fine cluster up to the coarsest, exactly one is drawn. It gives the
 * numbers of the clusters; visit(i) is called for each instead, if you give it.
 */
export function cutOf(data, eye, { pixels = 1, scale = 1000, near = 0.01, flat = false, visit = null } = {}) {
  const c = data.clusters, out = visit ? null : [], state = data.stream ? data.stream.state : null;
  const seen = (o, e) => (flat ? e * scale : e * scale / Math.max(Math.hypot(c[o] - eye[0], c[o + 1] - eye[1], c[o + 2] - eye[2]) - c[o + 3], near));
  for (let i = 0; i < data.count; i++) {
    const o = i * CLUSTER, s = state ? state[i] : 3;
    // a mesh that comes piece by piece (stream.js): a cluster that is not here yet is not drawn, and one whose finer clusters
    // are not here yet stands in for them, however much its own error would show
    if (s & 1 && (seen(o, c[o + 12]) <= pixels || !(s & 2)) && seen(o + 4, c[o + 13]) > pixels) { if (visit) visit(i); else out.push(i); }
  }
  return out;
}
