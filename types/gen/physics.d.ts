// Written by scripts/gen-types.mjs from src/physics.js. Do not edit: edit the source and run the script.
/** Heading-pitch-roll in radians (y, then x, then z, as @clarity-js/gl turns a node) → quaternion. */
export function quatFromEuler(x?: number, y?: number, z?: number): number[];
/**
 * A world of bodies.
 * @param {object} [options]
 * @param {number[]} [options.gravity=[0,-9.81,0]]  metres a second, every second
 * @param {number} [options.step=1/60]               seconds a step; step(dt) takes as many as dt holds
 * @param {number} [options.iterations=20]           passes of the solver a step (more: stiffer stacks)
 * @param {number} [options.most=4]                  steps one step(dt) takes at most (a page that stalled does not run away)
 * @param {boolean} [options.sleep=true]             bodies at rest for half a second stop being worked out, until touched
 */
export function createPhysics({ gravity, step, iterations, most, sleep, continuous }?: {
    gravity?: number[];
    step?: number;
    iterations?: number;
    most?: number;
    sleep?: boolean;
}): {
    gravity: number[];
    /** Every body, in the order they were made. */
    bodies: any[];
    /** Seconds of world time stepped so far, and how many steps. */
    readonly time: number;
    readonly steps: number;
    /**
     * A body. shape: 'sphere' | 'box' | 'capsule' | 'plane' | 'mesh', with radius, size: [w, h, d], height,
     * normal and offset, or positions and indices. position, rotation (heading-pitch-roll, radians) or
     * quaternion, velocity, angularVelocity. mass (0 or none: it never moves), kinematic (it moves only as
     * you move it), restitution (how much it bounces, 0 … 1; 0.2), friction (0.5), damping (0.05: of its speed, a second),
     * angularDamping (0.15: of its turning, a second), rolling (0.02: how soon a ball or capsule rolling on something stops),
     * group and mask (bits: two bodies meet only if each one's group is in the other's mask; 1 and all), name, data,
     * continuous (true: a fast body is swept along its path so it cannot pass through a thin one).
     */
    body(o?: {}): {
        id: number;
        name: any;
        data: any;
        shape: {
            type: string;
            tris: {
                a: any[];
                b: any[];
                c: any[];
                n: number[];
                lo: number[];
                hi: number[];
            }[];
            lo: number[];
            hi: number[];
            /** the triangles whose bounds meet [lo, hi] */
            near(blo: any, bhi: any): any[];
        } | {
            type: any;
            radius: any;
            half?: undefined;
            normal?: undefined;
            offset?: undefined;
        } | {
            type: any;
            half: number[];
            radius?: undefined;
            normal?: undefined;
            offset?: undefined;
        } | {
            type: any;
            radius: any;
            half: number;
            normal?: undefined;
            offset?: undefined;
        } | {
            type: any;
            normal: number[];
            offset: any;
            radius?: undefined;
            half?: undefined;
        };
        group: any;
        mask: any;
        mass: any;
        invMass: number;
        kinematic: boolean;
        invInertia: number[];
        position: any[];
        quaternion: number[];
        velocity: any[];
        angularVelocity: any[];
        continuous: any;
        restitution: any;
        friction: any;
        damping: any;
        angularDamping: any;
        rolling: any;
        sleeping: boolean;
        still: number;
        force: number[];
        torque: number[];
        /** A push, now: a change of momentum (kg·m/s), at a point of the body (its middle when not given). */
        impulse(j: any, at: any): /*elided*/ any;
        /** A force (newtons) through the next step. */
        push(f: any): /*elided*/ any;
        /** Put it somewhere (and stop it, unless keep is true). */
        place(position: any, quaternion: any, keep?: boolean): /*elided*/ any;
        readonly fixed: boolean;
    };
    /** Take a body out of the world. */
    remove(b: any): /*elided*/ any;
    /**
     * A character: a capsule that walks, is stopped by walls, steps up small steps, slides down steep
     * slopes, is carried by gravity and jumps; it pushes bodies it walks into and is not turned by them.
     * radius (0.3), height (1.7, all of it), position (its feet), step (0.3: the tallest step it walks up),
     * slope (50: degrees; steeper and it slides), mass (70: what it weighs when it pushes), mask (the groups of bodies it meets: all).
     */
    character(o?: {}): {
        name: string;
        radius: number;
        height: number;
        mask: number;
        /** Where its feet are. */
        position: number[];
        /** Its speed, metres a second. */
        velocity: number[];
        /** Whether it stands on something it can stand on, and what. */
        grounded: boolean;
        ground: any;
        _wish: number[];
        _jump: number;
        /**
         * Where it wants to go this step: a direction on the ground ([x, z], up to length 1), and how.
         * speed (m/s, 4), jump (true: up, if it stands on something; a number: that many m/s up).
         */
        move(direction?: number[], { speed, jump }?: {
            speed?: number;
            jump?: boolean;
        }): /*elided*/ any;
        _save: () => (number | boolean | number[])[];
        _load: (s: any) => void;
        _step(dt: any): void;
    };
    /** Call fn({ a, b, at, normal, speed }) whenever two bodies start to touch (speed: how fast they met). Returns a function that stops it. */
    onContact(fn: any): () => boolean;
    /**
     * Step the world by dt seconds: whole steps of `step` seconds, as many as dt and what was left over hold
     * (at most `most`). Returns how many steps were taken.
     */
    step(dt: any): number;
    /** The first body a ray meets: { body, point, normal, distance } or null. Bodies in `skip` (a list, or a test: (body) => true) are passed through. */
    raycast(origin: any, direction: any, far?: number, skip?: any[]): {
        distance: number;
        point: any[];
        normal: any;
        body: any;
    };
    /** Everything that moves, as numbers: give it back to restore() and the world goes on as it did from here. */
    snapshot(): {
        time: number;
        steps: number;
        carry: number;
        bodies: any[][];
        characters: any[];
        extras: any[];
        touching: any[];
        kept: any[][];
    };
    restore(s: any): /*elided*/ any;
    /** What the world holds, in words and numbers: for a test, a tool or an agent. */
    report(): {
        time: number;
        steps: number;
        bodies: number;
        awake: number;
        characters: number;
    };
    /** @internal — for joints.js: where it plugs in, and what it needs of the world. */
    _plug: {
        before: any[];
        solvers: any[];
        after: any[];
        links: any[];
        extras: any[];
        wake: (b: any) => void;
        worldInvI: (b: any, v: any) => number[];
        inertiaOf: (b: any) => any;
        velocityAt: (b: any, at: any) => any[];
    };
};
