/**
 * Clarity.js Test Utilities
 *
 * Lightweight helpers for unit-testing Clarity components with jsdom.
 *
 * Peer dependency: jsdom (npm install --save-dev jsdom)
 *
 * Usage (Node + jsdom):
 *   import { setupDOM, render, query, queryAll, fireEvent, act, cleanup } from 'clarity-js/test'
 *
 *   // Bootstrap once per test file (or in a beforeAll hook):
 *   setupDOM()
 *
 *   test('Counter increments', async () => {
 *     const { container } = render(Counter)
 *     const btn = query(container, 'button')
 *     await act(() => fireEvent(btn, 'click'))
 *     assert.equal(query(container, 'h1').textContent, '1')
 *   })
 *
 *   afterEach(cleanup)   // unmount all rendered components
 *
 * Usage (browser / Vitest with happy-dom):
 *   No setup needed — document / window already exist.
 *   Just import and call render(), query(), etc.
 *
 * Author: Claude (Anthropic)
 */

// ─── Environment bootstrap ────────────────────────────────────────────────────

let _dom = null; // jsdom JSDOM instance (Node only)

/**
 * Install a jsdom window/document into the global scope.
 * Call once at the top of a test file when running in Node.js.
 *
 * @param {string} html  Optional initial HTML (default: <body></body>)
 * @param {object} opts  Additional JSDOM options (url, resources, …)
 */
export async function setupDOM(html = '<!DOCTYPE html><html><body></body></html>', opts = {}) {
  // No-op in browser environments
  if (typeof window !== 'undefined' && typeof window.document !== 'undefined') return;

  try {
    const { JSDOM } = await import('jsdom');
    _dom = new JSDOM(html, {
      url:              opts.url ?? 'http://localhost/',
      pretendToBeVisual: opts.pretendToBeVisual ?? true,
      ...opts,
    });
    // Inject into global scope so clarity-runtime.js works
    const { window: win } = _dom;
    global.window    = win;
    global.document  = win.document;
    global.navigator = win.navigator;
    global.Node      = win.Node;
    global.Element   = win.Element;
    global.HTMLElement = win.HTMLElement;
    global.DocumentFragment = win.DocumentFragment;
    global.MutationObserver = win.MutationObserver;
    global.requestAnimationFrame = (fn) => setTimeout(fn, 16);
    global.queueMicrotask = global.queueMicrotask ?? ((fn) => Promise.resolve().then(fn));
  } catch (err) {
    throw new Error(
      '[Clarity Test] jsdom not found.\n' +
      'Run: npm install --save-dev jsdom\n' +
      'Original error: ' + err.message
    );
  }
}

// ─── Render registry (for cleanup) ───────────────────────────────────────────
const _rendered = [];

/**
 * Render a Clarity component into a detached container element.
 *
 * @param {function} ComponentFn  The component function (exported from .clarity)
 * @param {object}   props        Props to pass (default: {})
 * @param {object}   options      { container } — use an existing element
 * @returns {{ container, element, unmount }}
 */
export function render(ComponentFn, props = {}, options = {}) {
  const container = options.container ?? document.createElement('div');
  // Append to body so effects that query the document work
  document.body.appendChild(container);

  const el = ComponentFn(props);

  if (!(el instanceof Node)) {
    throw new Error(
      `[Clarity Test] render: ${ComponentFn.name || 'component'} did not return a DOM Node.\n` +
      `Got: ${typeof el}`
    );
  }

  container.appendChild(el);

  // Call onMount lifecycle hook
  if (typeof el.__clarity_mount__ === 'function') {
    el.__clarity_mount__();
  }

  const unmount = () => {
    if (typeof el.__clarity_cleanup__ === 'function') {
      el.__clarity_cleanup__();
    }
    container.innerHTML = '';
    container.parentNode?.removeChild(container);
  };

  _rendered.push(unmount);
  return { container, element: el, unmount };
}

/**
 * Unmount all components rendered since the last cleanup().
 * Call in afterEach to prevent test pollution.
 */
export function cleanup() {
  _rendered.splice(0).forEach(fn => {
    try { fn(); } catch (_) { /* ignore cleanup errors */ }
  });
}

// ─── DOM helpers ──────────────────────────────────────────────────────────────

/**
 * Query a single element inside a container.
 *
 * @param {Element} container
 * @param {string}  selector  CSS selector
 * @returns {Element|null}
 */
export function query(container, selector) {
  return container.querySelector(selector);
}

/**
 * Query all elements matching a selector inside a container.
 *
 * @param {Element} container
 * @param {string}  selector
 * @returns {Element[]}
 */
export function queryAll(container, selector) {
  return [...container.querySelectorAll(selector)];
}

/**
 * Find an element by its text content (exact or partial match).
 *
 * @param {Element} container
 * @param {string}  text
 * @param {string}  selector  Optional tag/selector filter (default: '*')
 * @returns {Element|null}
 */
export function queryByText(container, text, selector = '*') {
  const els = [...container.querySelectorAll(selector)];
  return els.find(el => el.textContent.includes(text)) ?? null;
}

// ─── Event helpers ────────────────────────────────────────────────────────────

/**
 * Fire a DOM event on an element.
 *
 * @param {Element} element
 * @param {string}  type   Event type ('click', 'input', 'submit', …)
 * @param {object}  init   EventInit options (bubbles, cancelable, detail, …)
 */
export function fireEvent(element, type, init = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true, ...init });
  element.dispatchEvent(event);
}

/**
 * Convenience: fire a click on an element.
 */
export function click(element) {
  fireEvent(element, 'click');
}

/**
 * Convenience: fire an input event and update the element's value.
 * Simulates typing into <input> or <textarea>.
 *
 * @param {HTMLInputElement} element
 * @param {string}           value
 */
export function type(element, value) {
  element.value = value;
  fireEvent(element, 'input');
  fireEvent(element, 'change');
}

/**
 * Fire a keyboard event on an element.
 *
 * @param {Element} element
 * @param {string}  type   'keydown' | 'keyup' | 'keypress'
 * @param {string}  key    Key name ('Enter', 'Escape', 'a', …)
 * @param {object}  init   Additional KeyboardEventInit options
 */
export function keyEvent(element, type, key, init = {}) {
  const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...init });
  element.dispatchEvent(event);
}

// ─── Act (flush async updates) ────────────────────────────────────────────────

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
export async function act(fn) {
  if (typeof fn === 'function') fn();
  // Flush microtasks
  await new Promise(resolve => setTimeout(resolve, 0));
}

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
export function waitFor(condition, timeout = 2000, interval = 50) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const poll  = () => {
      if (condition()) {
        resolve();
      } else if (Date.now() - start >= timeout) {
        reject(new Error(`[Clarity Test] waitFor timed out after ${timeout}ms`));
      } else {
        setTimeout(poll, interval);
      }
    };
    poll();
  });
}

// ─── Snapshot helpers ─────────────────────────────────────────────────────────

/**
 * Serialize an element's inner HTML with normalized whitespace.
 * Useful for snapshot-style assertions.
 *
 * @param {Element} element
 * @returns {string}
 */
export function toHTML(element) {
  return element.innerHTML.replace(/\s+/g, ' ').trim();
}

/**
 * Get an element's text content with normalized whitespace.
 *
 * @param {Element} element
 * @returns {string}
 */
export function getText(element) {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

// ─── Signal testing helpers ───────────────────────────────────────────────────

/**
 * Spy on a signal: returns an array that records every .set() call.
 *
 * @param {{ get(): any, set(v: any): void }}  sig   A Clarity signal
 * @returns {{ values: any[], restore: function }}
 */
export function spySignal(sig) {
  const values  = [];
  const origSet = sig.set.bind(sig);
  sig.set = (v) => {
    values.push(v);
    origSet(v);
  };
  return {
    values,
    restore() { sig.set = origSet; },
  };
}

// ─── Re-exports for convenience ───────────────────────────────────────────────
// Users can write: import { render, act, click, query } from 'clarity-js/test'
export default {
  setupDOM, render, cleanup,
  query, queryAll, queryByText,
  fireEvent, click, type, keyEvent,
  act, waitFor,
  toHTML, getText,
  spySignal,
};
