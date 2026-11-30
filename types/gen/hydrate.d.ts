// Written by scripts/gen-types.mjs from src/hydrate.js. Do not edit: edit the source and run the script.
/**
 * Compare two DOM trees. Returns a list of differences:
 *   { path, type: 'tag' | 'attribute' | 'text' | 'children', server, client, name? }
 * @param {Node} server
 * @param {Node} client
 */
export function diffDOM(server: Node, client: Node, path?: string, out?: any[]): any[];
/**
 * Attach client-side reactivity to server-rendered HTML.
 *
 * @param {Element}  container    DOM element that wraps the server HTML (e.g. #app)
 * @param {Function} ComponentFn  Compiled Clarity component function
 * @param {object}   [props={}]   Props to pass to the component
 * @param {object}   [options]
 * @param {(m: object[]) => void} [options.onMismatch]  called with the differences (if any)
 * @param {boolean}  [options.warn=true]  log differences with console.warn
 * @param {string}   [options.idPrefix]   what useId() ids start with: the one the server render of this root was given
 * @returns {{ unmount: () => void, mismatches: object[], restored: number }}
 */
export function hydrateRoot(container: Element, ComponentFn: Function, props?: object, options?: {
    onMismatch?: (m: object[]) => void;
    warn?: boolean;
    idPrefix?: string;
}): {
    unmount: () => void;
    mismatches: object[];
    restored: number;
};
/**
 * isHydrated — check if a container has been hydrated by Clarity.
 *
 * @param {Element} container
 * @returns {boolean}
 */
export function isHydrated(container: Element): boolean;
/**
 * getSSRData — read the server-serialised state object.
 * Returns an empty object if not available (e.g. no SSR).
 *
 * @returns {Record<string, unknown>}
 */
export function getSSRData(): Record<string, unknown>;
