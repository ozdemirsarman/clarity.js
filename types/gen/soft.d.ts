// Written by scripts/gen-types.mjs from src/soft.js. Do not edit: edit the source and run the script.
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
export function softBody(world: any, { shape, size, radius, segments, position, rotation, mass, stiffness, volume, pressure, bounce, damping, iterations, friction, thickness, pins }?: {
    shape?: string;
    size?: number[];
    radius?: number;
    segments?: number;
    position?: number[];
    rotation?: number[];
    mass?: number;
    stiffness?: number;
    volume?: number;
    pressure?: number;
    bounce?: number;
    damping?: number;
    iterations?: number;
    friction?: number;
    thickness?: number;
    pins?: any[];
}): {
    positions: Float32Array<ArrayBuffer>;
    indices: Uint32Array<ArrayBuffer>;
    uvs: Float32Array<ArrayBuffer>;
    count: number;
    version: number;
    thickness: number;
    rest: number;
    volume: number;
    pressure: number;
    shape: any;
    /** Its middle: the mean of its points. */
    centre(): number[];
    /** How fast it moved in the last step, on average: metres a step, as a vector. */
    moved(): number[];
    /** Give all of it a push: `velocity` in metres a second, added to what it has; `dt` the step the world is stepped with (1 / 60). */
    push(velocity: any, dt?: number): /*elided*/ any;
    /** Hold point `index` where it is now, or to `body` (at: where on it, its own space; none: where the point is now). */
    pin(index: any, to?: any, at?: any): /*elided*/ any;
    /** Let point `index` go. */
    unpin(index: any): /*elided*/ any;
    /** A normal for every point of its skin (the way it faces there, outwards), for drawing it lit. */
    normals(out?: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer>;
    remove(): /*elided*/ any;
};
