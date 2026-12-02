// Written by scripts/gen-types.mjs from src/transitions.js. Do not edit: edit the source and run the script.
/**
 * Change state inside a view transition: the browser takes a picture of the page, the change is made
 * (and drawn, at once: Clarity's updates are synchronous), and the old picture moves to the new one.
 * Elements with a view-transition-name (<ViewTransition name>) move on their own, from where they were to
 * where they are. Without the View Transitions API, or for someone who asked for less motion, the
 * change is simply made. `types` are the transition's types (:active-view-transition-type() in CSS).
 *
 *   viewTransition(() => { selected = item }, { types: ['forward'] })
 *
 * → the ViewTransition object ({ finished, ready, updateCallbackDone }), or one whose promises are resolved
 */
export function viewTransition(update: any, { types, respectReducedMotion }?: {
    types?: any[];
    respectReducedMotion?: boolean;
}): ViewTransition | {
    finished: Promise<void>;
    ready: Promise<void>;
    updateCallbackDone: Promise<void>;
    skipTransition(): void;
    skipped: boolean;
};
/**
 * <ViewTransition name="photo"> one element </ViewTransition>: gives its element a view-transition-name, so in a
 * view transition (viewTransition(), a navigation with viewTransition) it moves from where it was to where it is
 * instead of fading with the page. Two elements, one leaving and one arriving, with the same name are one
 * thing that moves: the thumbnail that becomes the large picture. Without a name it gets one of its own.
 * `class` is its view-transition-class, to style a group of them at once (::view-transition-group(.card)).
 */
export function ViewTransition({ name, class: className, children }?: {}): any;
/**
 * Wraps a single conditional child with enter/leave transitions.
 *
 * @param {object} options
 * @param {string}   [options.name='v']          — CSS class prefix
 * @param {boolean}  [options.appear=false]       — animate on initial render
 * @param {string}   [options.enterFromClass]     — override generated class
 * @param {string}   [options.enterActiveClass]
 * @param {string}   [options.enterToClass]
 * @param {string}   [options.leaveFromClass]
 * @param {string}   [options.leaveActiveClass]
 * @param {string}   [options.leaveToClass]
 * @param {Function} [options.onBeforeEnter]      — (el) => void
 * @param {Function} [options.onEnter]            — (el, done) => void
 * @param {Function} [options.onAfterEnter]       — (el) => void
 * @param {Function} [options.onBeforeLeave]      — (el) => void
 * @param {Function} [options.onLeave]            — (el, done) => void
 * @param {Function} [options.onAfterLeave]       — (el) => void
 * @param {Function} [options.onEnterCancelled]   — (el) => void
 * @param {Function} [options.onLeaveCancelled]   — (el) => void
 * @param {boolean}  [options.respectReducedMotion=true] — skip the animation for those who ask for less motion
 * @param {Function | Node} options.children      — Child factory or node
 * @returns {Element}
 */
export function Transition({ name, appear, enterFromClass, enterActiveClass, enterToClass, leaveFromClass, leaveActiveClass, leaveToClass, onBeforeEnter, onEnter, onAfterEnter, onEnterCancelled, onBeforeLeave, onLeave, onAfterLeave, onLeaveCancelled, respectReducedMotion, children, }?: {
    name?: string;
    appear?: boolean;
    enterFromClass?: string;
    enterActiveClass?: string;
    enterToClass?: string;
    leaveFromClass?: string;
    leaveActiveClass?: string;
    leaveToClass?: string;
    onBeforeEnter?: Function;
    onEnter?: Function;
    onAfterEnter?: Function;
    onBeforeLeave?: Function;
    onLeave?: Function;
    onAfterLeave?: Function;
    onEnterCancelled?: Function;
    onLeaveCancelled?: Function;
    respectReducedMotion?: boolean;
    children: Function | Node;
}): Element;
/**
 * Animate a list of children entering, leaving, and moving (FLIP).
 *
 * @param {object} options
 * @param {string}   [options.name='v']   — CSS class prefix
 * @param {string}   [options.tag='div']  — Wrapper element tag
 * @param {Function} options.children     — Returns array of keyed nodes
 * @param {boolean}  [options.moveClass]  — Class applied during FLIP move
 * @param {boolean}  [options.respectReducedMotion=true] — skip the animation for those who ask for less motion
 * @returns {Element}
 */
export function TransitionGroup({ name, tag, children, moveClass, respectReducedMotion, }?: {
    name?: string;
    tag?: string;
    children: Function;
    moveClass?: boolean;
    respectReducedMotion?: boolean;
}): Element;
/**
 * Programmatic transition hook — use when you need to trigger enter/leave
 * transitions imperatively (e.g. from a store action).
 *
 * @param {object} options  — same as Transition props
 * @returns {{ enter: (el) => void, leave: (el, callback?) => void, classes: object }}
 */
export function useTransition(options?: object): {
    enter: (el: any) => void;
    leave: (el: any, callback?: any) => void;
    classes: object;
};
/**
 * Inject built-in transition preset styles into the document head.
 * Called once during app init if you want the presets available globally.
 *
 * Available presets: 'fade', 'slide-up', 'slide-down', 'scale', 'slide-right', 'slide-left'
 *
 * @param {string[]} [presets]  — which presets to inject (default: all)
 */
export function injectTransitionStyles(presets?: string[]): void;
export { prefersReducedMotion };
import { prefersReducedMotion } from './motion.js';
