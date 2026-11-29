// Written by scripts/gen-types.mjs from src/clarity-test.js. Do not edit: edit the source and run the script.
/**
 * Install a jsdom window/document into the global scope.
 * Call once at the top of a test file when running in Node.js.
 *
 * @param {string} html  Optional initial HTML (default: <body></body>)
 * @param {object} opts  Additional JSDOM options (url, resources, …)
 */
export function setupDOM(html?: string, opts?: object): Promise<void>;
/**
 * Render a Clarity component into a detached container element.
 *
 * @param {function} ComponentFn  The component function (exported from .clarity)
 * @param {object}   props        Props to pass (default: {})
 * @param {object}   options      { container } — use an existing element
 * @returns {{ container, element, unmount }}
 */
export function render(ComponentFn: Function, props?: object, options?: object): {
    container: any;
    element: any;
    unmount: any;
};
/**
 * Unmount all components rendered since the last cleanup().
 * Call in afterEach to prevent test pollution.
 */
export function cleanup(): void;
/**
 * Query a single element inside a container.
 *
 * @param {Element} container
 * @param {string}  selector  CSS selector
 * @returns {Element|null}
 */
export function query(container: Element, selector: string): Element | null;
/**
 * Query all elements matching a selector inside a container.
 *
 * @param {Element} container
 * @param {string}  selector
 * @returns {Element[]}
 */
export function queryAll(container: Element, selector: string): Element[];
/**
 * Find an element by its text content (exact or partial match).
 *
 * @param {Element} container
 * @param {string}  text
 * @param {string}  selector  Optional tag/selector filter (default: '*')
 * @returns {Element|null}
 */
export function queryByText(container: Element, text: string, selector?: string): Element | null;
/**
 * Fire a DOM event on an element.
 *
 * @param {Element} element
 * @param {string}  type   Event type ('click', 'input', 'submit', …)
 * @param {object}  init   EventInit options (bubbles, cancelable, detail, …)
 */
export function fireEvent(element: Element, type: string, init?: object): void;
/**
 * Convenience: fire a click on an element.
 */
export function click(element: any): void;
/**
 * Convenience: fire an input event and update the element's value.
 * Simulates typing into <input> or <textarea>.
 *
 * @param {HTMLInputElement} element
 * @param {string}           value
 */
export function type(element: HTMLInputElement, value: string): void;
/**
 * Fire a keyboard event on an element.
 *
 * @param {Element} element
 * @param {string}  type   'keydown' | 'keyup' | 'keypress'
 * @param {string}  key    Key name ('Enter', 'Escape', 'a', …)
 * @param {object}  init   Additional KeyboardEventInit options
 */
export function keyEvent(element: Element, type: string, key: string, init?: object): void;
/**
 * Run a function and flush all pending microtasks / queueMicrotask callbacks.
 *
 * Clarity uses queueMicrotask() for <when>, <list>, and <Route> effects.
 * After a state change + fireEvent, call await act() so those deferred
 * updates run before your assertions.
 *
 * @param {function} fn  Optional synchronous action to run first
 * @returns {Promise<void>}
 */
export function act(fn: Function): Promise<void>;
/**
 * Wait until a condition becomes true, polling every `interval` ms.
 *
 * Useful for lazy() components that load asynchronously.
 *
 * @param {function}  condition  () => boolean
 * @param {number}    timeout    Max wait in ms (default: 2000)
 * @param {number}    interval   Poll interval in ms (default: 50)
 * @returns {Promise<void>}
 */
export function waitFor(condition: Function, timeout?: number, interval?: number): Promise<void>;
/**
 * Serialize an element's inner HTML with normalized whitespace.
 * Useful for snapshot-style assertions.
 *
 * @param {Element} element
 * @returns {string}
 */
export function toHTML(element: Element): string;
/**
 * Get an element's text content with normalized whitespace.
 *
 * @param {Element} element
 * @returns {string}
 */
export function getText(element: Element): string;
/**
 * Spy on a signal: returns an array that records every .set() call.
 *
 * @param {{ get(): any, set(v: any): void }}  sig   A Clarity signal
 * @returns {{ values: any[], restore: function }}
 */
export function spySignal(sig: {
    get(): any;
    set(v: any): void;
}): {
    values: any[];
    restore: Function;
};
/**
 * Assert that an element's outer/inner HTML matches a stored snapshot.
 * On first run (no snapshot exists), creates the snapshot.
 * On mismatch, throws a descriptive error.
 *
 * @param {Element} element    - DOM element to snapshot
 * @param {string}  name       - Unique snapshot name within this test file
 * @param {object}  [opts]
 * @param {boolean} [opts.update=false]  - Force update this snapshot
 * @param {string}  [opts.testFile]      - Absolute path to the test file (auto-detected when possible)
 * @param {boolean} [opts.outer=false]   - Use outerHTML instead of innerHTML
 */
export function toMatchSnapshot(element: Element, name: string, opts?: {
    update?: boolean;
    testFile?: string;
    outer?: boolean;
}): void;
/**
 * Force-update a named snapshot. Call before `toMatchSnapshot` to refresh it.
 * Useful in a test: `updateSnapshot('my-snap'); toMatchSnapshot(el, 'my-snap');`
 */
export function updateSnapshot(name: any, testFile: any): void;
/**
 * Delete snapshots that were not used in this run (obsolete snapshots).
 * Call in afterAll() to keep snapshot files clean.
 */
export function pruneSnapshots(testFile: any): void;
/**
 * Replace a component function with a mock implementation for testing.
 *
 * Usage:
 *   const { restore } = mockComponent(Header, ({ title }) => {
 *     const el = document.createElement('div');
 *     el.textContent = `[MockHeader: ${title}]`;
 *     return el;
 *   });
 *   // ...test...
 *   restore();
 *
 * @param {function} ComponentFn  The real component function
 * @param {function} [mockImpl]   Mock implementation (default: renders a placeholder div)
 * @returns {{ mock: function, calls: Array, restore: function }}
 */
export function mockComponent(ComponentFn: Function, mockImpl?: Function): {
    mock: Function;
    calls: any[];
    restore: Function;
};
/**
 * Check if a component has been mocked.
 * Used internally by render() to swap implementations.
 */
export function getMockedComponent(ComponentFn: any): any;
/**
 * Clear all component mocks.
 */
export function clearComponentMocks(): void;
/**
 * Create a mock signal that records all .set() calls.
 *
 * Mirrors the { get, set, peek, update, subscribe } interface of real signals
 * but is entirely self-contained — no reactivity runtime required.
 *
 * Usage:
 *   const [nameSig, nameHistory] = mockSignal('Alice');
 *   nameSig.set('Bob');
 *   assert.deepEqual(nameHistory, ['Alice', 'Bob']);  // initial + set
 *
 * @param {*} initialValue
 * @returns {[{ get(): any, set(value: any): void, peek(): any }, any[]]}  the signal, and every value it has held
 */
export function mockSignal(initialValue: any): [{
    get(): any;
    set(value: any): void;
    peek(): any;
}, any[]];
declare namespace _default {
    export { setupDOM };
    export { render };
    export { cleanup };
    export { query };
    export { queryAll };
    export { queryByText };
    export { fireEvent };
    export { click };
    export { type };
    export { keyEvent };
    export { act };
    export { waitFor };
    export { toHTML };
    export { getText };
    export { spySignal };
    export { toMatchSnapshot };
    export { updateSnapshot };
    export { pruneSnapshots };
    export { mockComponent };
    export { getMockedComponent };
    export { clearComponentMocks };
    export { mockSignal };
}
export default _default;
