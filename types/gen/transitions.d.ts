// Written by scripts/gen-types.mjs from src/transitions.js. Do not edit: edit the source and run the script.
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
