// Written by scripts/gen-types.mjs from src/joints.js. Do not edit: edit the source and run the script.
/**
 * A ball joint: a spot of `a` and a spot of `b` stay together and the two turn freely about it (a rope's
 * links, a pendulum, a shoulder). b may be null: the spot is held in the world. at: the spot, in the world,
 * where the two are now (a's middle when not given). breakAt: the pull (newtons) that breaks it.
 * → { kind, a, b, impulse, remove(), broken }.
 */
export function ballJoint(world: any, a: any, b: any, { at, breakAt }?: {
    at?: any;
    breakAt?: number;
}): any;
/**
 * A hinge: `a` and `b` held at a spot and turning about one axis only, as a door on its hinges, a wheel
 * on its axle, the joints of an arm. at: the spot (in the world); axis: the way the axis lies (in the
 * world, as the two are now). limits: [least, most] in degrees, how far a may turn against b from where it
 * is now (none: all the way round). motor: { speed (radians a second), most (the most it pulls, newton
 * metres) }: it turns a at that speed against b, as hard as it may; set joint.motor later to change it.
 * The angle, the limits and the motor are a's against b's (b null: against the world).
 * breakAt. → { kind, a, b, angle (cos and sin of how far it has turned: [c, s]), motor, limits, impulse, remove() }.
 */
export function hinge(world: any, a: any, b: any, { at, axis, limits, motor, breakAt }?: {
    at?: any;
    axis?: number[];
    limits?: any;
    motor?: any;
    breakAt?: number;
}): any;
/**
 * Glue: `a` and `b` held at a spot and turned together, as one thing (b may be null: held in the world
 * as it is now). breakAt: the pull (newtons) that breaks it: a wall of glued bricks that a ball knocks apart.
 */
export function fixedJoint(world: any, a: any, b: any, { at, breakAt }?: {
    at?: any;
    breakAt?: number;
}): any;
/**
 * A car: a body (the chassis) on wheels that are rays, not bodies: each wheel looks down from where it is
 * fixed, a spring holds the chassis up, and its tyre grips the ground along and across its way.
 *   wheels: [{ at (on the chassis, its own space), radius (0.35), rest (0.3: the spring's free length),
 *            stiffness (20000 N/m), damping (2500), steer (true: it turns), drive (true: the engine turns it),
 *            grip (1.2: the most it takes along and across, times what it carries) }]
 *   up ([0, 1, 0]) and forward ([0, 0, −1]): the chassis's own up and front
 *   engine (newtons, at full throttle, shared by the driven wheels; 3000), brake (newtons a wheel; 6000),
 *   lock (degrees: the most the wheels turn; 35), roll (0.015: how soon it rolls to a stop)
 * → { drive(throttle −1 … 1, steer −1 … 1, brake 0 … 1), speed (metres a second along its way), wheels
 *   [{ contact, compression, spin, steer, position, quaternion }], remove() }.
 */
export function vehicle(world: any, chassis: any, { wheels, up, forward, engine, brake, lock, roll }?: {
    wheels?: any[];
    up?: number[];
    forward?: number[];
    engine?: number;
    brake?: number;
    lock?: number;
    roll?: number;
}): {
    chassis: any;
    wheels: {
        at: any[];
        radius: any;
        rest: any;
        stiffness: any;
        damping: any;
        steers: any;
        drives: any;
        grip: any;
        contact: boolean;
        compression: number;
        spin: number;
        steer: number[];
        load: number;
        length: any;
        hit: any;
    }[];
    drive(throttle?: number, steer?: number, brakeOn?: number): /*elided*/ any;
    readonly speed: number;
    remove(): /*elided*/ any;
};
/**
 * Cloth: a sheet of points held to their neighbours, which falls, folds, drapes over bodies, is held by
 * pins and blown by the wind.
 *   width, height (in the world), columns, rows (points across and down; 20 × 20), position (its middle),
 *   rotation (heading-pitch-roll; the sheet lies in its own x–y plane, rows going down −y), mass (all of it; 1)
 *   stretch (0 … 1: how hard it keeps its length; 1), shear (0 … 1: how hard it keeps its squares square; 0.1),
 *   bend (0 … 1: how hard it keeps flat; 0.1),
 *   damping (0.01: of its speed, a step), iterations (8), thickness (0.02: how far it keeps off bodies),
 *   friction (0.4: against bodies), wind ([0, 0, 0] m/s), drag (1)
 *   pins: 'top' | 'left' | 'corners' | [indices] | [{ index, body, at }]: points held where they are, or to a body
 *   (at: where on the body, its own space; none: where the point is now)
 * → { positions (Float32Array, x y z of each point, row by row), indices, uvs, count, columns, rows,
 *   pin(index, body?, at?), unpin(index), normals(), wind, version (goes up every step), remove() }.
 */
export function cloth(world: any, { width, height, columns, rows, position, rotation, mass, stretch, shear, bend, damping, iterations, thickness, friction, wind, drag, pins }?: {
    width?: number;
    height?: number;
    columns?: number;
    rows?: number;
    position?: number[];
    rotation?: number[];
    mass?: number;
    stretch?: number;
    shear?: number;
    bend?: number;
    damping?: number;
    iterations?: number;
    thickness?: number;
    friction?: number;
    wind?: number[];
    drag?: number;
    pins?: string;
}): {
    positions: Float32Array<ArrayBuffer>;
    indices: Uint32Array<ArrayBuffer>;
    uvs: Float32Array<ArrayBuffer>;
    count: number;
    columns: number;
    rows: number;
    wind: number[];
    version: number;
    thickness: number;
    /** Hold point `index` where it is now, or to `body` (at: where on it, its own space; none: where the point is now). */
    pin(index: any, body?: any, at?: any): /*elided*/ any;
    /** Let point `index` go. */
    unpin(index: any): /*elided*/ any;
    /** A normal for every point (the way the sheet faces there, the side its triangles turn to the eye, counter-clockwise), for drawing it lit. */
    normals(out?: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer>;
    remove(): /*elided*/ any;
};
