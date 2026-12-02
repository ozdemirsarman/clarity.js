// Written by scripts/gen-types.mjs from src/animate.js. Do not edit: edit the source and run the script.
/** A CSS cubic-bezier(x1, y1, x2, y2) as a function of t (0 … 1). */
export function cubicBezier(x1: any, y1: any, x2: any, y2: any): (x: any) => number;
/** Where a value is when it is t of the way from a to b (t may go beyond 0 … 1, for back and elastic). */
export function mix(a: any, b: any, t: any): any;
/**
 * A value that moves to where it is sent, over a time and along an ease.
 * → value() (reactive), value.set(target, { duration, ease, delay }) → a promise kept when it
 * gets there (false when it was sent elsewhere first), value.snap(v) (there at once),
 * value.target, value.moving.
 *
 * @param {*} initial
 * @param {{ duration?: number, ease?: string | ((t: number) => number), delay?: number, always?: boolean }} [options]
 *   duration in seconds (0.4) · always: move even when the reader asks for less motion
 * @returns {Moving<any>}
 */
export function tweened(initial: any, options?: {
    duration?: number;
    ease?: string | ((t: number) => number);
    delay?: number;
    always?: boolean;
}): Moving<any>;
/**
 * A value that moves like a weight on a spring: it keeps its speed when sent somewhere new, may
 * swing past and settles. Stepped in fixed slices of a 240th of a second, so it moves the same
 * at any frame rate. → value(), value.set(target) → a promise kept when it settles, value.snap(v),
 * value.velocity, value.target, value.moving.
 *
 * @param {*} initial
 * @param {{ stiffness?: number, damping?: number, mass?: number, precision?: number, always?: boolean }} [options]
 *   stiffness (170) pulls, damping (26) slows: below 2·√(stiffness·mass) it swings past
 * @returns {Moving<any> & { readonly velocity: number | number[] }}
 */
export function spring(initial: any, options?: {
    stiffness?: number;
    damping?: number;
    mass?: number;
    precision?: number;
    always?: boolean;
}): Moving<any> & {
    readonly velocity: number | number[];
};
/** Delays for a row of things: stagger(0.05)(i) → i × 0.05; from 'center' or 'end' counts from there (give n). */
export function stagger(each?: number, { from, start }?: {
    from?: string;
    start?: number;
}): (i: any, n?: number) => number;
/**
 * Move an element's look to `to` on the shared clock: x, y, z (px), scale, scaleX, scaleY, rotate,
 * rotateX, rotateY, skewX, skewY (deg), and any CSS property that holds numbers or a colour
 * (opacity, width: '240px', backgroundColor: '#e07a5f'). A property given as [from, to] starts from `from`.
 * → { finished: Promise<boolean>, stop() }
 *
 * @param {Element} el
 * @param {Record<string, *>} to
 * @param {{ duration?: number, ease?: *, delay?: number, spring?: { stiffness?: number, damping?: number }, always?: boolean }} [options]
 */
export function animate(el: Element, to: Record<string, any>, options?: {
    duration?: number;
    ease?: any;
    delay?: number;
    spring?: {
        stiffness?: number;
        damping?: number;
    };
    always?: boolean;
}): {
    finished: Promise<boolean>;
    stop: () => void;
};
/**
 * The FLIP move: where each element of `target` (a container's children, or a list of elements)
 * is now is noted, `change()` runs (it may change the order, add and remove), and every element
 * that was there before slides from its old place to its new one; new ones fade in.
 * → a promise kept when they have all arrived.
 *
 * @param {Element | Element[]} target
 * @param {() => (void | Promise<void>)} change
 * @param {{ duration?: number, ease?: *, fadeIn?: boolean }} [options]
 */
export function flip(target: Element | Element[], change: () => (void | Promise<void>), options?: {
    duration?: number;
    ease?: any;
    fadeIn?: boolean;
}): Promise<boolean>;
/**
 * A timeline: steps that set values over time, put in order. `add(target, to, { duration, ease, at })`
 * — target: a tweened or spring value, a signal, or a function given each value; at: seconds from
 * the start, '<' with the step before, '>' right after the step before, '+=0.2' after the end of
 * the timeline and a gap, '-=0.1' overlapping its end (the default: at its end). → { add, play(), pause(), seek(seconds), reverse(), progress (reactive
 * 0 … 1), duration, finished }
 */
export function timeline({ loop, onComplete }?: {
    loop?: boolean;
    onComplete?: any;
}): {
    add(target: any, to: any, { duration, ease: e, at, from }?: {
        duration?: number;
        ease?: string;
    }): /*elided*/ any;
    play(): /*elided*/ any;
    pause(): /*elided*/ any;
    reverse(): /*elided*/ any;
    seek(t: any): /*elided*/ any;
    readonly progress: {
        (): any;
        get(): any;
        peek(): any;
        subscribe(fn: any): any;
        _type: string;
    };
    readonly duration: any;
    readonly finished: Promise<any>;
    readonly playing: boolean;
};
/**
 * Let an element be dragged with the pointer (mouse, pen or finger). It moves by its transform,
 * stays inside `bounds` (an element or { left, right, top, bottom } in px from where it started),
 * goes on a little when let go fast (`inertia`), and lands on a grid (`snap`, px).
 * → { x(), y() (reactive), moveTo(x, y), stop() }
 *
 * @param {HTMLElement} el
 * @param {{ axis?: 'x' | 'y', bounds?: Element | { left?: number, right?: number, top?: number, bottom?: number }, inertia?: boolean, snap?: number, onStart?: Function, onMove?: Function, onEnd?: Function }} [options]
 * @returns {{ x: Readable<number>, y: Readable<number>, moveTo(x: number, y: number): void, stop(): void }}
 */
export function draggable(el: HTMLElement, options?: {
    axis?: "x" | "y";
    bounds?: Element | {
        left?: number;
        right?: number;
        top?: number;
        bottom?: number;
    };
    inertia?: boolean;
    snap?: number;
    onStart?: Function;
    onMove?: Function;
    onEnd?: Function;
}): {
    x: Readable<number>;
    y: Readable<number>;
    moveTo(x: number, y: number): void;
    stop(): void;
};
/**
 * How far the page (or `el` through the window) has been scrolled, 0 … 1, as a reactive value:
 * for an element, 0 when its top meets the bottom of the window and 1 when its bottom leaves the top.
 * → progress() — stopped with the component.
 * @returns {Readable<number>}
 */
export function scrollProgress(el?: any): Readable<number>;
export namespace ease {
    export function linear(t: any): any;
    export function inQuad(t: any): number;
    export function outQuad(t: any): number;
    export function inOutQuad(t: any): number;
    export function inCubic(t: any): number;
    export function outCubic(t: any): number;
    export function inOutCubic(t: any): number;
    export function inQuart(t: any): number;
    export function outQuart(t: any): number;
    export function inOutQuart(t: any): number;
    export function inExpo(t: any): number;
    export function outExpo(t: any): number;
    export function inSine(t: any): number;
    export function outSine(t: any): number;
    export function inOutSine(t: any): number;
    export function inBack(t: any): number;
    export function outBack(t: any): number;
    export function outElastic(t: any): any;
    export { bounceOut as outBounce };
    export function inBounce(t: any): number;
    export function css(x: any): number;
    export { cubicBezier };
}
/**
 * A reactive value read by calling it.
 */
export type Readable<T> = (() => T) & {
    get(): T;
    peek(): T;
    subscribe(fn: (value: T) => void): () => void;
};
/**
 * A value that moves when it is sent somewhere.
 */
export type Moving<T> = Readable<T> & {
    set(target: T, options?: object): Promise<boolean>;
    snap(value: T): void;
    readonly target: T;
    readonly moving: boolean;
};
declare function bounceOut(t: any): number;
export {};
