// Written by scripts/gen-types.mjs from src/input.js. Do not edit: edit the source and run the script.
/**
 * Create an input source.
 * @param {object} [opts]
 * @param {EventTarget} [opts.target=window]     keyboard/pointer listener target
 * @param {string[]|false} [opts.preventDefault] key codes whose default action is cancelled
 * @param {boolean} [opts.gamepad=true]          poll navigator.getGamepads() each frame
 * @param {object} [opts.axes]                   extra/override axes: { name: { neg:[codes], pos:[codes], pad?:index } }
 */
export function createInput(opts?: {
    target?: EventTarget;
    preventDefault?: string[] | false;
    gamepad?: boolean;
    axes?: object;
}): {
    /** computed<boolean>: is this key (code or key name) held down? */
    key(k: any): any;
    /** Non-reactive read of a key. */
    isDown(k: any): any;
    /** Call fn when the key goes down (not on auto-repeat). Returns unsubscribe. */
    onPress(k: any, fn: any): () => any;
    /** computed<number> in -1…1 combining keys, gamepad stick and the joystick. */
    axis(name: any): any;
    pointer: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    gamepads: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    /** signal { x, y, active } of the on-screen joystick (if any). */
    stick: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    /** signal: every finger (pen, mouse button) down now: [{ id, x, y, px, py, type }], x and y -1…1 over the target, px and py in its pixels. */
    touches: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    /** signal { active, scale, rotation, x, y }: two fingers, against when the second one landed. */
    pinch: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    /** signal { x, y, active }: how the device is tilted, -1…1, once createTilt(input).enable() has been called. It joins the x and y axes. */
    tilt: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    /**
     * Make `el` a joystick: drag (touch/mouse/pen) from its centre to steer the
     * x/y axes. `radius` (px) is the full-deflection distance. Returns detach fn.
     * @param {Element} el
     * @param {{ radius?: number }} [options]
     */
    joystick(el: Element, { radius }?: {
        radius?: number;
    }): () => void;
    /** Release every key (e.g. when a game is paused). */
    releaseAll: () => void;
    /** Put a key down, as a real press would (its onPress handlers run). For tests, agents and replays. */
    press(k: any): void;
    release(k: any): void;
    /**
     * Hear every change of input as it happens: fn('key', code, 1 | 0), fn('pointer', { x, y, down, type }),
     * fn('stick', { x, y, active }), fn('pads', […]), fn('touches', […]), fn('tilt', { x, y, active }). Returns the
     * way to stop. This is what a recorder listens to.
     */
    listen(fn: any): () => boolean;
    /** Make a change of input by hand: the same arguments listen() hears. This is what a replay plays back. */
    feed(kind: any, a: any, b: any): void;
    /** mute(true): stop hearing the real devices (a replay is playing); feed() still works. */
    mute(on?: boolean): void;
    readonly muted: boolean;
    dispose(): void;
};
/**
 * Steer by tilting the device: what it reads joins the x and y axes of `input` (and is told to
 * whoever listens, so a replay plays it back). max: the lean, in degrees, that counts as full (30).
 * → { enable(), disable(), calibrate() }. Call enable() from a tap, because iOS asks the person
 * first; it resolves to false where there is no such sensor or the person said no. How the device
 * is held at the first reading is "level"; calibrate() makes the next reading level.
 */
export function createTilt(input: any, { max }?: {
    max?: number;
}): {
    enable(): Promise<boolean>;
    disable(): void;
    calibrate(): void;
};
/**
 * Shake what can be shaken: the phone (milliseconds, or a pattern [on, off, on, …]) and the
 * gamepads (as hard as `strength`, 0…1, for as long as the pattern is on). → true when something
 * could. iPhones do not let a page vibrate; a game should never need it to be felt.
 */
export function vibrate(pattern?: number, { strength }?: {
    strength?: number;
}): boolean;
