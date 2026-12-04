// @ozsarman/clarityjs/path — finding a way: over a grid of cells, over a mesh to walk on, and for a crowd.
//
//   import { gridPath, smoothPath, flowField, navMesh, follower } from '@ozsarman/clarityjs/path'
//
//   const way = gridPath({ from: [2, 3], to: [14, 9], blocked: (x, y) => map.solid(x, y), diagonal: true })
//   // → [[2, 3], [3, 4], …, [14, 9]], or null when there is none
//   const short = smoothPath(way, { blocked })            // the corners a straight walk can skip are dropped
//   const walk = follower(short.map(([x, y]) => [x + 0.5, y + 0.5]), { speed: 4 })
//   frame((dt) => { walk.update(dt); hero.x = walk.position[0]; hero.y = walk.position[1] })
//
//   const field = flowField({ to: [[14, 9]], blocked, width: 40, height: 30 })      // one map for any number of walkers
//   const [nx, ny] = field.next(x, y)                    // the cell to step to from here
//
//   const mesh = navMesh(polygons)                       // or navMesh({ positions, index }, { slope: 40 }) from a ground's triangles
//   const points = mesh.path([1, 0, 2], [30, 0, -8], { radius: 0.4 })              // straight stretches, round corners by the walker's width
//
// Nothing here draws or knows a renderer: cells are numbers and points are arrays. It runs the same on a server.

/**
 * @typedef {[number, number]} Cell  a cell of a grid: [x, y]
 * @typedef {Object} GridOptions
 * @property {(x: number, y: number) => boolean} [blocked]  true where nothing can go
 * @property {(x: number, y: number, fromX: number, fromY: number) => number} [cost]  what entering a cell costs (Infinity: closed)
 * @property {number | null} [width]
 * @property {number | null} [height]
 * @property {boolean | 'corners'} [diagonal]  false: four ways · true: eight, never past a corner · 'corners': eight, corners and all
 * @property {(x: number, y: number) => Array<[number, number] | [number, number, number]>} [around]  your own neighbours: [x, y, cost?]
 * @typedef {GridOptions & { from: ArrayLike<number>, to: ArrayLike<number>, near?: boolean, most?: number, heuristic?: (x: number, y: number, toX: number, toY: number) => number }} GridPathOptions
 * @typedef {{ readonly cells: number, distance(x: number, y: number): number, next(x: number, y: number): Cell | null, direction(x: number, y: number): [number, number] }} FlowField
 * @typedef {{ ids: number[], centre: [number, number], links: Array<{ to: number, a: number, b: number }> }} NavPolygon
 * @typedef {Object} NavMesh
 * @property {NavPolygon[]} polygons
 * @property {number[]} points  every corner once, two numbers each (where it is on the plane that is walked)
 * @property {number[]} heights
 * @property {(point: ArrayLike<number>) => number} at  which shape a point is on, or −1
 * @property {(point: ArrayLike<number>) => number[] | null} clamp  the point of the mesh nearest a point
 * @property {(point: ArrayLike<number>) => number | null} height  how high the ground is under a point
 * @property {(from: ArrayLike<number>, to: ArrayLike<number>, options?: { radius?: number }) => number[][] | null} path
 * @typedef {Object} Follower
 * @property {number[]} position
 * @property {number[]} heading  the way it faces, length 1
 * @property {number} speed
 * @property {boolean} done
 * @property {number} travelled
 * @property {number} length
 * @property {(points: ArrayLike<ArrayLike<number>>) => Follower} set
 * @property {(dt: number) => number[]} update
 */

// ── a heap: the cheapest first ────────────────────────────────────────────────
function heap() {
  const ids = [], pri = [], tie = [];
  const less = (i, j) => pri[i] < pri[j] || (pri[i] === pri[j] && tie[i] < tie[j]);
  const swap = (i, j) => { let t = ids[i]; ids[i] = ids[j]; ids[j] = t; t = pri[i]; pri[i] = pri[j]; pri[j] = t; t = tie[i]; tie[i] = tie[j]; tie[j] = t; };
  return {
    get size() { return ids.length; },
    push(id, p, t = 0) {
      let i = ids.length; ids.push(id); pri.push(p); tie.push(t);
      while (i > 0) { const up = (i - 1) >> 1; if (!less(i, up)) break; swap(i, up); i = up; }
    },
    pop() {
      const top = ids[0], n = ids.length - 1;
      if (n > 0) { ids[0] = ids[n]; pri[0] = pri[n]; tie[0] = tie[n]; }
      ids.pop(); pri.pop(); tie.pop();
      for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < n && less(l, m)) m = l; if (r < n && less(r, m)) m = r; if (m === i) break; swap(i, m); i = m; }
      return top;
    },
  };
}

// a cell as one number (cells up to 30 000 either way of the origin)
const OFF = 32768, SPAN = 65536;
const keyOf = (x, y) => (y + OFF) * SPAN + (x + OFF);
const xOf = (k) => (k % SPAN) - OFF, yOf = (k) => Math.floor(k / SPAN) - OFF;
const WAYS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]], WAYS8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];

// the cells one step from a cell, each with what the step costs: (x, y, each(nx, ny, cost))
function steps({ blocked = null, cost = null, width = null, height = null, diagonal = false, around = null }) {
  const out = (x, y) => (width != null && (x < 0 || x >= width)) || (height != null && (y < 0 || y >= height));
  const shut = (x, y) => out(x, y) || (blocked ? !!blocked(x, y) : false);
  const price = (x, y, fx, fy, base) => { if (!cost) return base; const c = cost(x, y, fx, fy); return c === Infinity || !(c > 0) ? Infinity : c * base; };
  if (around) return { shut, each(x, y, fn) { for (const n of around(x, y)) { if (shut(n[0], n[1])) continue; const c = price(n[0], n[1], x, y, n[2] ?? 1); if (c < Infinity) fn(n[0], n[1], c); } } };
  const ways = diagonal ? WAYS8 : WAYS4, corners = diagonal === 'corners';
  return {
    shut,
    each(x, y, fn) {
      for (const w of ways) {
        const nx = x + w[0], ny = y + w[1];
        if (shut(nx, ny)) continue;
        const slant = w[0] !== 0 && w[1] !== 0;
        // a step on the slant does not squeeze past a corner: both cells beside it must be free
        if (slant && !corners && (shut(x + w[0], y) || shut(x, y + w[1]))) continue;
        const c = price(nx, ny, x, y, slant ? Math.SQRT2 : 1);
        if (c < Infinity) fn(nx, ny, c);
      }
    },
  };
}

/**
 * The cheapest way over a grid of cells, from one cell to another (A*).
 * options:
 *   from, to      [x, y] cells
 *   blocked       (x, y) → true where nothing can go (a tile map: `(x, y) => map.solid(x, y)`)
 *   cost          (x, y, fromX, fromY) → what entering a cell costs (1: plain ground; 3: mud; Infinity: closed)
 *   width, height the grid's size (none: as far as `most` lets the search go)
 *   diagonal      false: four ways · true: eight, never squeezing past a corner · 'corners': eight, corners and all
 *   around        (x, y) → [[nx, ny, cost?], …]: your own neighbours in place of the grid's (a staggered map's `map.around`, a grid of hexagons)
 *   near          true: when `to` cannot be reached, the way to the cell that gets nearest to it
 *   most          cells looked at before giving up (20 000)
 *   heuristic     (x, y, toX, toY) → a guess of the cost left that is never too high (yours, with `around` or `cost` below 1)
 * → [[x, y], …] from `from` to `to`, both included; null when there is no way.
 * @param {GridPathOptions} options
 * @returns {Cell[] | null}
 */
export function gridPath(options) {
  const { from, to, near = false, most = 20000 } = options, grid = steps(options);
  const sx = Math.floor(from[0]), sy = Math.floor(from[1]), tx = Math.floor(to[0]), ty = Math.floor(to[1]);
  if (grid.shut(sx, sy)) return null;
  const guess = options.heuristic ?? (options.around ? () => 0 : options.diagonal
    ? (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy); }
    : (x, y) => Math.abs(x - tx) + Math.abs(y - ty));
  const start = keyOf(sx, sy), goal = keyOf(tx, ty), open = heap(), g = new Map([[start, 0]]), came = new Map(), done = new Set();
  const trace = (k) => { const path = []; for (let c = k; c !== undefined; c = came.get(c)) path.push([xOf(c), yOf(c)]); return path.reverse(); };
  if (start === goal) return [[sx, sy]];
  if (grid.shut(tx, ty) && !near) return null;
  let best = start, bestLeft = guess(sx, sy, tx, ty), looked = 0;
  open.push(start, bestLeft, bestLeft);
  while (open.size) {
    const k = open.pop();
    if (done.has(k)) continue;
    done.add(k);
    if (k === goal) return trace(k);
    if (++looked > most) break;
    const x = xOf(k), y = yOf(k), here = g.get(k);
    grid.each(x, y, (nx, ny, c) => {
      const n = keyOf(nx, ny);
      if (done.has(n)) return;
      const next = here + c, was = g.get(n);
      if (was !== undefined && was <= next) return;
      g.set(n, next); came.set(n, k);
      const left = guess(nx, ny, tx, ty);
      if (left < bestLeft) { bestLeft = left; best = n; }
      open.push(n, next + left, left);
    });
  }
  // with no way of telling how far a cell is (your own neighbours), the nearest is the one fewest steps from the goal by the plain count
  return near && best !== start ? trace(best) : near ? [[sx, sy]] : null;
}

/**
 * Whether a straight walk between two cells' middles is free: every cell the line passes through is asked, and where it
 * passes exactly between two cells, both. → (a, b) → boolean, with a and b as [x, y] cells.
 * @param {(x: number, y: number) => boolean} blocked
 * @returns {(a: ArrayLike<number>, b: ArrayLike<number>) => boolean}
 */
export function gridSight(blocked) {
  return (a, b) => {
    let x = a[0], y = a[1];
    const dx = Math.abs(b[0] - x), dy = Math.abs(b[1] - y), sx = b[0] > x ? 1 : -1, sy = b[1] > y ? 1 : -1;
    if (blocked(x, y)) return false;
    // through the corners of cells, counted in halves: the error says which side of the line the next corner is on
    for (let ix = 0, iy = 0; ix < dx || iy < dy;) {
      const t = (1 + 2 * ix) * dy - (1 + 2 * iy) * dx;
      if (t === 0) { if (blocked(x + sx, y) || blocked(x, y + sy)) return false; x += sx; y += sy; ix++; iy++; }
      else if (t < 0) { x += sx; ix++; } else { y += sy; iy++; }
      if (blocked(x, y)) return false;
    }
    return true;
  };
}

/**
 * A way with the corners a straight walk can skip left out: from each point, the furthest later point that can be seen
 * is the next. options: blocked (the same as gridPath's), or clear: (a, b) → whether the straight way between two
 * points is free (your own test: a ray against walls). → a new list of points, the first and last as they were.
 * @template {ArrayLike<number>} P
 * @param {P[]} path
 * @param {{ blocked?: ((x: number, y: number) => boolean) | null, clear?: ((a: P, b: P) => boolean) | null }} [options]
 * @returns {P[]}
 */
export function smoothPath(path, { blocked = null, clear = null } = {}) {
  if (!path || path.length < 3) return path ? path.slice() : path;
  const see = clear ?? gridSight(blocked ?? (() => false)), out = [path[0]];
  for (let i = 0; i < path.length - 1;) {
    let j = path.length - 1;
    while (j > i + 1 && !see(path[i], path[j])) j--;
    out.push(path[j]); i = j;
  }
  return out;
}

/**
 * One map of ways to a place (or to the nearest of several) for any number of walkers: every cell knows how far it is
 * and which neighbour is the next step. options: to: [[x, y], …] · blocked, cost, diagonal, around, width, height as
 * gridPath takes them · reach: how far from the goals the map is worked out (none: the whole grid, which then needs
 * width and height).
 * → { distance(x, y) (Infinity: no way), next(x, y) → [x, y] | null, direction(x, y) → [dx, dy] of length 1 (or 0, 0), cells }
 * @param {GridOptions & { to: ArrayLike<number> | ArrayLike<number>[], reach?: number }} options
 * @returns {FlowField}
 */
export function flowField(options) {
  const { to, reach = Infinity, width = null, height = null, cost = null } = options, grid = steps({ ...options, cost: null });
  if (reach === Infinity && (width == null || height == null)) throw new Error('[clarity] flowField(): give width and height, or reach (how far from the goal to work the map out)');
  const dist = new Map(), next = new Map(), open = heap(), done = new Set();
  for (const t of Array.isArray(to[0]) ? to : [to]) { const k = keyOf(Math.floor(t[0]), Math.floor(t[1])); if (!grid.shut(xOf(k), yOf(k))) { dist.set(k, 0); open.push(k, 0); } }
  while (open.size) {
    const k = open.pop();
    if (done.has(k)) continue;
    done.add(k);
    const x = xOf(k), y = yOf(k), here = dist.get(k);
    // the map runs backwards from the goal: a walker in the neighbour steps into this cell, so this cell's cost is what it pays
    grid.each(x, y, (nx, ny, base) => {
      const c = cost ? cost(x, y, nx, ny) : 1;
      if (c === Infinity || !(c > 0)) return;
      const n = keyOf(nx, ny), d = here + c * base;
      if (d > reach || done.has(n)) return;
      const was = dist.get(n);
      if (was !== undefined && was <= d) return;
      dist.set(n, d); next.set(n, k); open.push(n, d);
    });
  }
  return {
    /** How many cells have a way. */
    get cells() { return dist.size; },
    distance(x, y) { return dist.get(keyOf(Math.floor(x), Math.floor(y))) ?? Infinity; },
    next(x, y) { const k = next.get(keyOf(Math.floor(x), Math.floor(y))); return k === undefined ? null : [xOf(k), yOf(k)]; },
    direction(x, y) {
      const k = next.get(keyOf(Math.floor(x), Math.floor(y)));
      if (k === undefined) return [0, 0];
      const dx = xOf(k) - Math.floor(x), dy = yOf(k) - Math.floor(y), l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    },
  };
}

// ── a mesh to walk on ───────────────────────────────────────────────────────
const cross2 = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

/**
 * A mesh to walk on: flat shapes that touch along whole edges, and the way across them.
 * shapes: polygons, each a list of points going round (convex: no dents): [[x, y], …] on a flat map, or [[x, y, z], …]
 * in a 3D world (y is height: the walking is done over x and z). Or a ground's triangles: { positions, index } (what a
 * Geometry holds: `positions` three numbers a corner), with options.slope: the steepest slope, in degrees, that can be
 * walked (45): steeper triangles are left out.
 * → { polygons, at(point), clamp(point), path(from, to, { radius }), height(point) }
 * @param {ArrayLike<number>[][] | { positions?: ArrayLike<number>, index?: ArrayLike<number> | { data: ArrayLike<number> } | null, attributes?: { position: { data: ArrayLike<number> } } }} shapes
 * @param {{ slope?: number, weld?: number }} [options]  slope: the steepest ground that can be walked, in degrees · weld: corners nearer than this are one
 * @returns {NavMesh}
 */
export function navMesh(shapes, { slope = 45, weld = 1e-4 } = {}) {
  const flat = [], third = [];                         // every corner once: where it is on the plane, and its height
  let solid = false;                                   // whether points have a height (3D)
  const seen = new Map();
  const corner = (u, v, h) => {
    const k = Math.round(u / weld) + ',' + Math.round(v / weld) + ',' + Math.round(h / weld);
    let i = seen.get(k);
    if (i === undefined) { i = third.length; flat.push(u, v); third.push(h); seen.set(k, i); }
    return i;
  };
  const polys = [];
  const add = (pts) => {
    // on a flat map points are [x, y]; in a 3D world [x, height, z], walked over x and z
    const ids = pts.map((p) => (p.length > 2 ? corner(p[0], p[2], p[1]) : corner(p[0], p[1], 0)));
    if (pts[0].length > 2) solid = true;
    let area = 0;
    for (let i = 0; i < ids.length; i++) { const a = ids[i], b = ids[(i + 1) % ids.length]; area += flat[a * 2] * flat[b * 2 + 1] - flat[b * 2] * flat[a * 2 + 1]; }
    if (Math.abs(area) < 1e-12) return;
    if (area < 0) ids.reverse();                        // every shape goes round the same way
    let cx = 0, cy = 0;
    for (const i of ids) { cx += flat[i * 2]; cy += flat[i * 2 + 1]; }
    polys.push({ ids, centre: [cx / ids.length, cy / ids.length], links: [] });
  };
  if (Array.isArray(shapes)) for (const s of shapes) add(s);
  else {
    const p = shapes.positions ?? shapes.attributes?.position?.data, ix = shapes.index?.data ?? shapes.index ?? null, n = ix ? ix.length : p.length / 3, steep = Math.cos(slope * Math.PI / 180);
    for (let i = 0; i + 2 < n; i += 3) {
      const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
      if (!l || Math.abs(ny) / l < steep) continue;     // a wall, or too steep to walk
      add([[p[a], p[a + 1], p[a + 2]], [p[b], p[b + 1], p[b + 2]], [p[c], p[c + 1], p[c + 2]]]);
    }
  }
  // shapes that share an edge are neighbours: the edge is the way through
  const edges = new Map();
  polys.forEach((poly, pi) => {
    for (let i = 0; i < poly.ids.length; i++) {
      const a = poly.ids[i], b = poly.ids[(i + 1) % poly.ids.length], k = a < b ? a + '|' + b : b + '|' + a, other = edges.get(k);
      if (other === undefined) edges.set(k, pi);
      else if (other !== pi) { poly.links.push({ to: other, a, b }); polys[other].links.push({ to: pi, a: b, b: a }); }
    }
  });
  const U = (i) => flat[i * 2], V = (i) => flat[i * 2 + 1];
  const inside = (poly, u, v) => { for (let i = 0; i < poly.ids.length; i++) { const a = poly.ids[i], b = poly.ids[(i + 1) % poly.ids.length]; if (cross2(U(a), V(a), U(b), V(b), u, v) < -1e-9) return false; } return true; };
  // the height of a shape at a point of the plane (from its first three corners)
  const heightIn = (poly, u, v) => {
    const a = poly.ids[0], b = poly.ids[1], c = poly.ids[2], d = cross2(U(a), V(a), U(b), V(b), U(c), V(c));
    if (Math.abs(d) < 1e-12) return third[a];
    const wb = cross2(U(a), V(a), u, v, U(c), V(c)) / d, wc = cross2(U(a), V(a), U(b), V(b), u, v) / d;
    return third[a] + (third[b] - third[a]) * wb + (third[c] - third[a]) * wc;
  };
  const uv = (p) => (p.length > 2 ? [p[0], p[2], p[1]] : [p[0], p[1], null]);
  const back = (u, v, h) => (solid ? [u, h, v] : [u, v]);
  // the shape a point is on: where shapes lie over one another (a bridge), the one nearest the point's height
  const find = (u, v, h) => {
    let best = -1, gap = Infinity;
    for (let i = 0; i < polys.length; i++) {
      if (!inside(polys[i], u, v)) continue;
      const d = h == null ? 0 : Math.abs(heightIn(polys[i], u, v) - h);
      if (d < gap) { gap = d; best = i; }
    }
    return best;
  };
  // the point of the mesh nearest a point off it
  const nearest = (u, v) => {
    let best = null, d2 = Infinity;
    for (let pi = 0; pi < polys.length; pi++) {
      const poly = polys[pi];
      for (let i = 0; i < poly.ids.length; i++) {
        const a = poly.ids[i], b = poly.ids[(i + 1) % poly.ids.length], ex = U(b) - U(a), ey = V(b) - V(a);
        const t = Math.max(0, Math.min(1, ((u - U(a)) * ex + (v - V(a)) * ey) / (ex * ex + ey * ey || 1))), qx = U(a) + ex * t, qy = V(a) + ey * t, d = (qx - u) ** 2 + (qy - v) ** 2;
        if (d < d2) { d2 = d; best = { poly: pi, u: qx + (poly.centre[0] - qx) * 1e-6, v: qy + (poly.centre[1] - qy) * 1e-6 }; }
      }
    }
    return best;
  };
  const locate = (p) => {
    const [u, v, h] = uv(p), i = find(u, v, h);
    if (i >= 0) return { poly: i, u, v };
    return nearest(u, v);
  };
  const mesh = {
    /** The shapes, as corners' numbers and neighbours; `points` holds every corner once. */
    polygons: polys, points: flat, heights: third,
    /** Which shape a point is on (its number), or −1 when it is off the mesh. */
    at(point) { const [u, v, h] = uv(point); return find(u, v, h); },
    /** The point of the mesh nearest a point (itself, when it is on it). */
    clamp(point) { const q = locate(point); return q ? back(q.u, q.v, heightIn(polys[q.poly], q.u, q.v)) : null; },
    /** How high the ground is under a point (null off the mesh). */
    height(point) { const [u, v, h] = uv(point), i = find(u, v, h); return i < 0 ? null : heightIn(polys[i], u, v); },
    /**
     * The shortest way over the mesh: straight stretches with a corner wherever the mesh turns. radius: how wide the
     * walker is (it keeps that far from the edges of the ways through). Points off the mesh start from the nearest
     * point of it. → [point, …] from `from` to `to`, or null when the two are on parts that do not touch.
     */
    path(from, to, { radius = 0 } = {}) {
      const A = locate(from), B = locate(to);
      if (!A || !B) return null;
      const lift = (u, v, pi) => back(u, v, heightIn(polys[pi], u, v));
      if (A.poly === B.poly) return [lift(A.u, A.v, A.poly), lift(B.u, B.v, B.poly)];
      // A* over the shapes, from middle to middle
      const open = heap(), g = new Map([[A.poly, 0]]), came = new Map(), done = new Set(), goal = polys[B.poly].centre;
      open.push(A.poly, 0);
      while (open.size) {
        const k = open.pop();
        if (done.has(k)) continue;
        done.add(k);
        if (k === B.poly) break;
        const c = polys[k].centre;
        for (const link of polys[k].links) {
          if (done.has(link.to)) continue;
          // through the middle of the edge they share
          const mx = (U(link.a) + U(link.b)) / 2, my = (V(link.a) + V(link.b)) / 2, from0 = k === A.poly ? [A.u, A.v] : c;
          const d = g.get(k) + Math.hypot(mx - from0[0], my - from0[1]) + Math.hypot(polys[link.to].centre[0] - mx, polys[link.to].centre[1] - my) * 0.5;
          if (g.has(link.to) && g.get(link.to) <= d) continue;
          g.set(link.to, d); came.set(link.to, { from: k, link });
          open.push(link.to, d + Math.hypot(goal[0] - polys[link.to].centre[0], goal[1] - polys[link.to].centre[1]));
        }
      }
      if (!came.has(B.poly)) return null;
      const chain = [];
      for (let k = B.poly; k !== A.poly;) { const s = came.get(k); chain.push(s); k = s.from; }
      chain.reverse();
      // the ways through, each as the point on the left and the point on the right as one walks; a wide walker keeps off both
      const gates = chain.map((s) => {
        let lx = U(s.link.b), ly = V(s.link.b), rx = U(s.link.a), ry = V(s.link.a);
        const len = Math.hypot(lx - rx, ly - ry) || 1, keep = Math.min(radius, len / 2 - 1e-6) / len;
        if (keep > 0) { const dx = (lx - rx) * keep, dy = (ly - ry) * keep; lx -= dx; ly -= dy; rx += dx; ry += dy; }
        return { lx, ly, rx, ry, poly: s.link.to };
      });
      gates.push({ lx: B.u, ly: B.v, rx: B.u, ry: B.v, poly: B.poly });
      // the string pulled tight through the gates (the funnel)
      const out = [[A.u, A.v, A.poly]];
      let ax = A.u, ay = A.v, lx = ax, ly = ay, rx = ax, ry = ay, li = -1, ri = -1, ap = A.poly;
      for (let i = 0; i < gates.length; i++) {
        const G = gates[i];
        // the right side of the funnel
        if (cross2(ax, ay, rx, ry, G.rx, G.ry) >= 0) {
          if ((ax === rx && ay === ry) || cross2(ax, ay, lx, ly, G.rx, G.ry) < 0) { rx = G.rx; ry = G.ry; ri = i; }
          else { ax = lx; ay = ly; ap = li >= 0 ? gates[li].poly : ap; out.push([ax, ay, ap]); i = li; lx = ax; ly = ay; rx = ax; ry = ay; ri = li; continue; }
        }
        // and the left
        if (cross2(ax, ay, lx, ly, G.lx, G.ly) <= 0) {
          if ((ax === lx && ay === ly) || cross2(ax, ay, rx, ry, G.lx, G.ly) > 0) { lx = G.lx; ly = G.ly; li = i; }
          else { ax = rx; ay = ry; ap = ri >= 0 ? gates[ri].poly : ap; out.push([ax, ay, ap]); i = ri; lx = ax; ly = ay; rx = ax; ry = ay; li = ri; continue; }
        }
      }
      out.push([B.u, B.v, B.poly]);
      // a corner the string turned at twice (the goal itself, when the last way through closed on it) is told once
      return out.filter((q, i) => i === 0 || Math.abs(q[0] - out[i - 1][0]) > 1e-9 || Math.abs(q[1] - out[i - 1][1]) > 1e-9).map(([u, v, pi]) => lift(u, v, pi));
    },
  };
  return mesh;
}

/**
 * Something that walks a list of points at a speed. points: [[x, y], …] or [[x, y, z], …]. options: speed (units a
 * second: 3), loop (back to the first point and round again), onArrive().
 * → { position, heading (the way it faces, length 1), done, travelled, length, set(points), update(dt) → position }
 * @param {ArrayLike<ArrayLike<number>>} points
 * @param {{ speed?: number, loop?: boolean, onArrive?: (() => void) | null }} [options]
 * @returns {Follower}
 */
export function follower(points, { speed = 3, loop = false, onArrive = null } = {}) {
  let pts = [], seg = 0, into = 0, total = 0;
  const dim = () => (pts[0] ? pts[0].length : 2);
  const span = (i) => { const a = pts[i], b = pts[(i + 1) % pts.length]; let s = 0; for (let k = 0; k < a.length; k++) s += (b[k] - a[k]) ** 2; return Math.sqrt(s); };
  const api = {
    position: [0, 0], heading: [1, 0], speed, done: true, travelled: 0,
    get length() { return total; },
    /** Another way to walk, from its first point. */
    set(next) {
      pts = (next || []).map((p) => Array.from(p));
      seg = 0; into = 0; total = 0; api.travelled = 0;
      for (let i = 0; i < pts.length - (loop ? 0 : 1); i++) total += span(i);
      api.done = pts.length < 2;
      if (pts.length) { api.position = pts[0].slice(); if (api.heading.length !== dim()) api.heading = dim() === 3 ? [1, 0, 0] : [1, 0]; }
      return api;
    },
    /** Walk on for dt seconds. → the position */
    update(dt) {
      if (api.done) return api.position;
      let left = api.speed * dt;
      const last = loop ? pts.length : pts.length - 1;
      while (left > 0 && !api.done) {
        const l = span(seg), room = l - into;
        const a = pts[seg], b = pts[(seg + 1) % pts.length];
        if (l > 1e-12) for (let k = 0; k < a.length; k++) api.heading[k] = (b[k] - a[k]) / l;
        if (left < room) { into += left; api.travelled += left; left = 0; }
        else {
          left -= room; api.travelled += room; into = 0; seg++;
          if (seg >= last) { if (loop) seg = 0; else { seg = last - 1; into = span(seg); api.done = true; } }
        }
      }
      const a = pts[seg], b = pts[(seg + 1) % pts.length], l = span(seg), t = l > 1e-12 ? into / l : 1;
      for (let k = 0; k < a.length; k++) api.position[k] = a[k] + (b[k] - a[k]) * t;
      if (api.done) onArrive?.();
      return api.position;
    },
  };
  return api.set(points);
}
