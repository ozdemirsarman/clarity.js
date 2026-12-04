// Written by scripts/gen-types.mjs from src/path.js. Do not edit: edit the source and run the script.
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
export function gridPath(options: GridPathOptions): Cell[] | null;
/**
 * Whether a straight walk between two cells' middles is free: every cell the line passes through is asked, and where it
 * passes exactly between two cells, both. → (a, b) → boolean, with a and b as [x, y] cells.
 * @param {(x: number, y: number) => boolean} blocked
 * @returns {(a: ArrayLike<number>, b: ArrayLike<number>) => boolean}
 */
export function gridSight(blocked: (x: number, y: number) => boolean): (a: ArrayLike<number>, b: ArrayLike<number>) => boolean;
/**
 * A way with the corners a straight walk can skip left out: from each point, the furthest later point that can be seen
 * is the next. options: blocked (the same as gridPath's), or clear: (a, b) → whether the straight way between two
 * points is free (your own test: a ray against walls). → a new list of points, the first and last as they were.
 * @template {ArrayLike<number>} P
 * @param {P[]} path
 * @param {{ blocked?: ((x: number, y: number) => boolean) | null, clear?: ((a: P, b: P) => boolean) | null }} [options]
 * @returns {P[]}
 */
export function smoothPath<P extends ArrayLike<number>>(path: P[], { blocked, clear }?: {
    blocked?: ((x: number, y: number) => boolean) | null;
    clear?: ((a: P, b: P) => boolean) | null;
}): P[];
/**
 * One map of ways to a place (or to the nearest of several) for any number of walkers: every cell knows how far it is
 * and which neighbour is the next step. options: to: [[x, y], …] · blocked, cost, diagonal, around, width, height as
 * gridPath takes them · reach: how far from the goals the map is worked out (none: the whole grid, which then needs
 * width and height).
 * → { distance(x, y) (Infinity: no way), next(x, y) → [x, y] | null, direction(x, y) → [dx, dy] of length 1 (or 0, 0), cells }
 * @param {GridOptions & { to: ArrayLike<number> | ArrayLike<number>[], reach?: number }} options
 * @returns {FlowField}
 */
export function flowField(options: GridOptions & {
    to: ArrayLike<number> | ArrayLike<number>[];
    reach?: number;
}): FlowField;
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
export function navMesh(shapes: ArrayLike<number>[][] | {
    positions?: ArrayLike<number>;
    index?: ArrayLike<number> | {
        data: ArrayLike<number>;
    } | null;
    attributes?: {
        position: {
            data: ArrayLike<number>;
        };
    };
}, { slope, weld }?: {
    slope?: number;
    weld?: number;
}): NavMesh;
/**
 * Something that walks a list of points at a speed. points: [[x, y], …] or [[x, y, z], …]. options: speed (units a
 * second: 3), loop (back to the first point and round again), onArrive().
 * → { position, heading (the way it faces, length 1), done, travelled, length, set(points), update(dt) → position }
 * @param {ArrayLike<ArrayLike<number>>} points
 * @param {{ speed?: number, loop?: boolean, onArrive?: (() => void) | null }} [options]
 * @returns {Follower}
 */
export function follower(points: ArrayLike<ArrayLike<number>>, { speed, loop, onArrive }?: {
    speed?: number;
    loop?: boolean;
    onArrive?: (() => void) | null;
}): Follower;
/**
 * a cell of a grid: [x, y]
 */
export type Cell = [number, number];
export type GridOptions = {
    /**
     * true where nothing can go
     */
    blocked?: (x: number, y: number) => boolean;
    /**
     * what entering a cell costs (Infinity: closed)
     */
    cost?: (x: number, y: number, fromX: number, fromY: number) => number;
    width?: number | null;
    height?: number | null;
    /**
     * false: four ways · true: eight, never past a corner · 'corners': eight, corners and all
     */
    diagonal?: boolean | "corners";
    /**
     * your own neighbours: [x, y, cost?]
     */
    around?: (x: number, y: number) => Array<[number, number] | [number, number, number]>;
};
export type GridPathOptions = GridOptions & {
    from: ArrayLike<number>;
    to: ArrayLike<number>;
    near?: boolean;
    most?: number;
    heuristic?: (x: number, y: number, toX: number, toY: number) => number;
};
export type FlowField = {
    readonly cells: number;
    distance(x: number, y: number): number;
    next(x: number, y: number): Cell | null;
    direction(x: number, y: number): [number, number];
};
export type NavPolygon = {
    ids: number[];
    centre: [number, number];
    links: Array<{
        to: number;
        a: number;
        b: number;
    }>;
};
export type NavMesh = {
    polygons: NavPolygon[];
    /**
     * every corner once, two numbers each (where it is on the plane that is walked)
     */
    points: number[];
    heights: number[];
    /**
     * which shape a point is on, or −1
     */
    at: (point: ArrayLike<number>) => number;
    /**
     * the point of the mesh nearest a point
     */
    clamp: (point: ArrayLike<number>) => number[] | null;
    /**
     * how high the ground is under a point
     */
    height: (point: ArrayLike<number>) => number | null;
    path: (from: ArrayLike<number>, to: ArrayLike<number>, options?: {
        radius?: number;
    }) => number[][] | null;
};
export type Follower = {
    position: number[];
    /**
     * the way it faces, length 1
     */
    heading: number[];
    speed: number;
    done: boolean;
    travelled: number;
    length: number;
    set: (points: ArrayLike<ArrayLike<number>>) => Follower;
    update: (dt: number) => number[];
};
