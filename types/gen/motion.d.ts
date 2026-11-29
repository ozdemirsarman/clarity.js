// Written by scripts/gen-types.mjs from src/motion.js. Do not edit: edit the source and run the script.
/** Non-reactive read of the current setting. */
export function prefersReducedMotion(): any;
/** Override the OS setting: true / false, or null to follow the OS again. */
export function setReducedMotion(value: any): void;
/** @internal — tests: forget the cached media query. */
export function _resetMotion(): void;
export namespace reducedMotion {
    function get(): any;
    function peek(): any;
    let _type: string;
}
