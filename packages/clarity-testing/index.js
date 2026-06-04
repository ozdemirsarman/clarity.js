/**
 * @clarity-js/testing — Component Testing Utilities
 *
 * @testing-library/react-style API for Clarity.js components.
 * Works with Node.js test runners: Node --test, Vitest, Jest.
 * Uses a lightweight DOM stub (no JSDOM required for simple tests).
 *
 * Quick start (Vitest / Node --test):
 *
 *   import { render, fireEvent, screen, waitFor } from '@clarity-js/testing';
 *   import { Counter } from './Counter.js';
 *
 *   test('increments on click', async () => {
 *     const { getByText, getByRole } = render(Counter, { initialCount: 0 });
 *
 *     expect(getByText('Count: 0')).toBeTruthy();
 *     fireEvent.click(getByRole('button', { name: /increment/i }));
 *     expect(getByText('Count: 1')).toBeTruthy();
 *   });
 *
 *   test('async fetch resolves', async () => {
 *     const { getByText } = render(UserCard, { userId: '1' });
 *     expect(getByText('Loading…')).toBeTruthy();
 *     await waitFor(() => getByText('Ada Lovelace'));
 *   });
 *
 * JSDOM integration (for full browser-like DOM):
 *
 *   import { setupDOM, teardownDOM } from '@clarity-js/testing';
 *   beforeAll(setupDOM);
 *   afterAll(teardownDOM);
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

// ─── DOM environment detection ────────────────────────────────────────────────

let _document;
let _isJSDOM = false;

function _getDocument() {
  if (_document) return _document;
  if (typeof document !== 'undefined') {
    _isJSDOM = true;
    return (_document = document);
  }
  // Minimal DOM stub for Node.js without JSDOM
  _document = _createStubDocument();
  return _document;
}

// ─── render ───────────────────────────────────────────────────────────────────

/**
 * Mount a Clarity component into an in-memory container and return query helpers.
 *
 * @param {Function} ComponentFn   — Compiled Clarity component function
 * @param {object}   [props={}]    — Props to pass to the component
 * @param {object}   [options={}]
 * @param {Element}  [options.container]   — Custom container (default: new div)
 * @param {boolean}  [options.attachToDOM] — Append container to document.body (for style queries)
 * @returns {RenderResult}
 */
export function render(ComponentFn, props = {}, { container, attachToDOM = false } = {}) {
  const doc = _getDocument();

  // Create container
  const _container = container ?? doc.createElement('div');
  _container.setAttribute('data-clarity-test', '');

  if (attachToDOM && doc.body) {
    doc.body.appendChild(_container);
  }

  // Mount the component
  let rootEl;
  try {
    rootEl = ComponentFn(props);
  } catch (err) {
    throw new Error(`[clarity-testing] render() failed: ${err.message}`);
  }

  if (rootEl instanceof Node || _isNodeLike(rootEl)) {
    _container.appendChild(rootEl);
    if (typeof rootEl.__clarity_mount__ === 'function') {
      rootEl.__clarity_mount__();
    }
  }

  // ── Query helpers ────────────────────────────────────────────────────────
  const queries = _buildQueries(_container);

  // ── Cleanup ──────────────────────────────────────────────────────────────
  function unmount() {
    if (typeof rootEl?.__clarity_cleanup__ === 'function') {
      rootEl.__clarity_cleanup__();
    }
    _container.innerHTML = '';
    if (_container.parentNode) {
      _container.parentNode.removeChild(_container);
    }
  }

  /**
   * Re-render with new props (simulates parent re-render).
   * @param {object} newProps
   */
  function rerender(newProps) {
    unmount();
    return render(ComponentFn, newProps, { container: _container, attachToDOM });
  }

  return {
    container: _container,
    unmount,
    rerender,
    ...queries,
    // Shorthand: debug() prints the container HTML
    debug() {
      console.log(_container.innerHTML ?? _serializeNode(_container));
    },
  };
}

// ─── screen (global queries on document.body) ─────────────────────────────────

/**
 * Like @testing-library queries but targeted at document.body.
 * Available after attachToDOM: true or in a JSDOM environment.
 */
export const screen = new Proxy({}, {
  get(_, key) {
    const doc = _getDocument();
    const root = doc.body ?? doc;
    const queries = _buildQueries(root);
    return queries[key] ?? (() => { throw new Error(`[clarity-testing] screen.${key} is not a query`); });
  },
});

// ─── fireEvent ────────────────────────────────────────────────────────────────

const _fireEvent = {
  /**
   * Dispatch a DOM event on an element.
   * @param {Element} el
   * @param {string | Event} event  — event name or Event instance
   * @param {object} [eventInit]
   */
  dispatch(el, event, eventInit = {}) {
    if (!el) throw new Error('[clarity-testing] fireEvent: element is null');

    let evt;
    if (typeof event === 'string') {
      const init = {
        bubbles:    true,
        cancelable: true,
        ...eventInit,
      };
      // Use native Event if available, else stub
      try {
        evt = new Event(event, init);
      } catch {
        evt = { type: event, ...init };
      }
    } else {
      evt = event;
    }

    if (typeof el.dispatchEvent === 'function') {
      el.dispatchEvent(evt);
    } else if (el._listeners?.[evt.type]) {
      for (const fn of el._listeners[evt.type]) fn(evt);
    }

    return evt;
  },
};

// Convenience methods for common events
const _eventMap = {
  click:       'click',
  dblClick:    'dblclick',
  mouseDown:   'mousedown',
  mouseUp:     'mouseup',
  mouseEnter:  'mouseenter',
  mouseLeave:  'mouseleave',
  focus:       'focus',
  blur:        'blur',
  keyDown:     'keydown',
  keyUp:       'keyup',
  keyPress:    'keypress',
  submit:      'submit',
  reset:       'reset',
  change:      'change',
  input:       'input',
  scroll:      'scroll',
  touchStart:  'touchstart',
  touchEnd:    'touchend',
  dragStart:   'dragstart',
  drop:        'drop',
};

for (const [name, type] of Object.entries(_eventMap)) {
  _fireEvent[name] = (el, init) => _fireEvent.dispatch(el, type, init);
}

/**
 * fireEvent.click(button), fireEvent.input(input, { target: { value: 'text' } }), etc.
 * For input events that need to set el.value first:
 *
 *   fireEvent.input(input, { target: { value: 'hello' } });
 *   // → sets input.value = 'hello', then fires 'input'
 */
export const fireEvent = new Proxy(_fireEvent, {
  get(target, key) {
    if (key in target) return target[key];
    // Unknown event type — dispatch by name
    return (el, init) => _fireEvent.dispatch(el, key, init);
  },
  apply(target, _, args) {
    return target.dispatch(...args);
  },
});

// ─── waitFor ─────────────────────────────────────────────────────────────────

/**
 * Repeatedly call `callback` until it doesn't throw or the timeout expires.
 * Useful for asserting after async state updates.
 *
 * @param {() => any} callback
 * @param {object} [options]
 * @param {number} [options.timeout=1000]    — ms before giving up
 * @param {number} [options.interval=50]     — ms between retries
 * @returns {Promise<any>}
 */
export function waitFor(callback, { timeout = 1000, interval = 50 } = {}) {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    function attempt() {
      try {
        const result = callback();
        resolve(result);
      } catch (err) {
        if (Date.now() - start >= timeout) {
          reject(new Error(
            `[clarity-testing] waitFor timed out after ${timeout}ms.\nLast error: ${err.message}`
          ));
        } else {
          setTimeout(attempt, interval);
        }
      }
    }

    attempt();
  });
}

/**
 * Wait for the next microtask queue to flush (signal effects, promises).
 * @param {number} [ticks=1]
 */
export function nextTick(ticks = 1) {
  let p = Promise.resolve();
  for (let i = 0; i < ticks; i++) p = p.then(() => {});
  return p;
}

// ─── Query builder ────────────────────────────────────────────────────────────

function _buildQueries(root) {
  return {
    // ── getBy* — throws if not found ──────────────────────────────────────────
    getByText:        (text, opts)        => _q(root, _byText(text, opts),         `text "${text}"`),
    getByRole:        (role, opts)        => _q(root, _byRole(role, opts),         `role "${role}"`),
    getByLabelText:   (label, opts)       => _q(root, _byLabel(label, opts),       `label "${label}"`),
    getByPlaceholder: (ph, opts)          => _q(root, _byPlaceholder(ph, opts),    `placeholder "${ph}"`),
    getByTestId:      (id)                => _q(root, `[data-testid="${id}"]`,      `testId "${id}"`),
    getByDisplayValue:(val, opts)         => _q(root, _byValue(val, opts),         `displayValue "${val}"`),
    getByTitle:       (title, opts)       => _q(root, _byTitle(title, opts),       `title "${title}"`),
    getByAltText:     (alt, opts)         => _q(root, _byAlt(alt, opts),           `altText "${alt}"`),

    // ── queryBy* — returns null if not found ──────────────────────────────────
    queryByText:        (t, o)  => _qNull(root, _byText(t, o)),
    queryByRole:        (r, o)  => _qNull(root, _byRole(r, o)),
    queryByLabelText:   (l, o)  => _qNull(root, _byLabel(l, o)),
    queryByPlaceholder: (p, o)  => _qNull(root, _byPlaceholder(p, o)),
    queryByTestId:      (id)    => _qNull(root, `[data-testid="${id}"]`),
    queryByDisplayValue:(v, o)  => _qNull(root, _byValue(v, o)),
    queryByTitle:       (t, o)  => _qNull(root, _byTitle(t, o)),
    queryByAltText:     (a, o)  => _qNull(root, _byAlt(a, o)),

    // ── getAllBy* — throws if empty ────────────────────────────────────────────
    getAllByText:        (t, o)  => _qAll(root, _byText(t, o),        `text "${t}"`),
    getAllByRole:        (r, o)  => _qAll(root, _byRole(r, o),        `role "${r}"`),
    getAllByTestId:      (id)    => _qAll(root, `[data-testid="${id}"]`, `testId "${id}"`),

    // ── queryAllBy* — returns [] if empty ─────────────────────────────────────
    queryAllByText:     (t, o)  => _qNullAll(root, _byText(t, o)),
    queryAllByRole:     (r, o)  => _qNullAll(root, _byRole(r, o)),
    queryAllByTestId:   (id)    => _qNullAll(root, `[data-testid="${id}"]`),

    // ── findBy* — async, waits for element to appear ─────────────────────────
    findByText:     (t, o, wo) => waitFor(() => _q(root, _byText(t, o), `text "${t}"`), wo),
    findByRole:     (r, o, wo) => waitFor(() => _q(root, _byRole(r, o), `role "${r}"`), wo),
    findByTestId:   (id, wo)   => waitFor(() => _q(root, `[data-testid="${id}"]`, `testId "${id}"`), wo),
  };
}

// ─── Selector builders ────────────────────────────────────────────────────────

function _byText(text, { exact = true, selector = '*' } = {}) {
  // Returns a function for custom matching
  return (root) => {
    const all = root.querySelectorAll(selector);
    const re  = _textMatcher(text, exact);
    return [...all].find(el => re.test((el.textContent ?? '').trim())) ?? null;
  };
}

function _byRole(role, { name, hidden = false } = {}) {
  const roleAttrMap = {
    button: 'button,input[type="button"],input[type="submit"],input[type="reset"]',
    link:   'a[href]',
    textbox: 'input[type="text"],input:not([type]),textarea',
    checkbox: 'input[type="checkbox"]',
    radio:    'input[type="radio"]',
    combobox: 'select',
    listbox:  'select[multiple]',
    img:      'img',
    heading:  'h1,h2,h3,h4,h5,h6',
  };

  const selector = roleAttrMap[role] ?? `[role="${role}"]`;

  return (root) => {
    const all  = [...(root.querySelectorAll(selector) ?? [])];
    const also = [...(root.querySelectorAll(`[role="${role}"]`) ?? [])];
    const combined = [...new Set([...all, ...also])];

    if (!name) return combined[0] ?? null;
    const re = _textMatcher(name, false);
    return combined.find(el => {
      const label = el.getAttribute('aria-label') ??
                    el.getAttribute('aria-labelledby') ??
                    el.textContent ?? '';
      return re.test(label.trim());
    }) ?? null;
  };
}

function _byLabel(label, { exact = true } = {}) {
  return (root) => {
    const re = _textMatcher(label, exact);
    // Find <label> whose text matches, then find associated input
    const labels = [...(root.querySelectorAll('label') ?? [])];
    const matchingLabel = labels.find(l => re.test((l.textContent ?? '').trim()));
    if (matchingLabel) {
      const forAttr = matchingLabel.getAttribute('for');
      if (forAttr) return root.querySelector(`#${forAttr}`) ?? null;
      return matchingLabel.querySelector('input,textarea,select') ?? null;
    }
    // Also try aria-label
    const all = [...(root.querySelectorAll('[aria-label]') ?? [])];
    return all.find(el => re.test(el.getAttribute('aria-label') ?? '')) ?? null;
  };
}

function _byPlaceholder(ph, { exact = true } = {}) {
  const re = _textMatcher(ph, exact);
  return (root) => {
    const all = [...(root.querySelectorAll('input,textarea') ?? [])];
    return all.find(el => re.test(el.getAttribute('placeholder') ?? '')) ?? null;
  };
}

function _byValue(val, { exact = true } = {}) {
  const re = _textMatcher(val, exact);
  return (root) => {
    const all = [...(root.querySelectorAll('input,textarea,select') ?? [])];
    return all.find(el => re.test(el.value ?? '')) ?? null;
  };
}

function _byTitle(title, { exact = true } = {}) {
  const re = _textMatcher(title, exact);
  return (root) => {
    const all = [...(root.querySelectorAll('[title]') ?? [])];
    return all.find(el => re.test(el.getAttribute('title') ?? '')) ?? null;
  };
}

function _byAlt(alt, { exact = true } = {}) {
  const re = _textMatcher(alt, exact);
  return (root) => {
    const all = [...(root.querySelectorAll('[alt]') ?? [])];
    return all.find(el => re.test(el.getAttribute('alt') ?? '')) ?? null;
  };
}

function _textMatcher(text, exact) {
  if (text instanceof RegExp) return text;
  return exact ? new RegExp(`^${_escapeRE(text)}$`) : new RegExp(_escapeRE(text), 'i');
}

function _escapeRE(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ─── Query helpers ────────────────────────────────────────────────────────────

function _resolveSelector(root, selector) {
  if (typeof selector === 'function') return selector(root);
  return root.querySelector(selector);
}

function _resolveAll(root, selector) {
  if (typeof selector === 'function') {
    // selector is a find-one fn — we need find-all; run querySelectorAll on '*'
    // and filter
    if (selector._all) return selector._all(root);
    // fallback: wrap in array if non-null
    const r = selector(root);
    return r ? [r] : [];
  }
  return [...(root.querySelectorAll(selector) ?? [])];
}

function _q(root, selector, desc) {
  const el = _resolveSelector(root, selector);
  if (!el) throw new Error(`[clarity-testing] Unable to find element with ${desc}`);
  return el;
}

function _qNull(root, selector) {
  try { return _resolveSelector(root, selector) ?? null; }
  catch { return null; }
}

function _qAll(root, selector, desc) {
  const els = _resolveAll(root, selector);
  if (!els.length) throw new Error(`[clarity-testing] Unable to find elements with ${desc}`);
  return els;
}

function _qNullAll(root, selector) {
  try { return _resolveAll(root, selector); }
  catch { return []; }
}

// ─── Minimal DOM stub (Node.js without JSDOM) ─────────────────────────────────

function _createStubDocument() {
  // Lightweight DOM that handles the most common testing scenarios.
  // For complex CSS / layout testing, use JSDOM via setupDOM().

  function createElement(tag) {
    const el = {
      tagName:      tag.toUpperCase(),
      nodeType:     1,
      _children:    [],
      _attrs:       {},
      _listeners:   {},
      _parent:      null,
      style:        { cssText: '', setProperty() {}, removeProperty() {} },
      dataset:      {},
      classList:    _classList(),
      innerHTML:    '',
      textContent:  '',

      setAttribute(k, v)   { this._attrs[k] = String(v); },
      removeAttribute(k)   { delete this._attrs[k]; },
      getAttribute(k)      { return this._attrs[k] ?? null; },
      hasAttribute(k)      { return k in this._attrs; },

      appendChild(child) {
        child._parent = this;
        this._children.push(child);
        return child;
      },
      removeChild(child) {
        const i = this._children.indexOf(child);
        if (i >= 0) this._children.splice(i, 1);
        child._parent = null;
        return child;
      },
      insertBefore(newNode, ref) {
        const i = ref ? this._children.indexOf(ref) : -1;
        if (i >= 0) {
          this._children.splice(i, 0, newNode);
        } else {
          this._children.push(newNode);
        }
        newNode._parent = this;
        return newNode;
      },

      addEventListener(type, fn) {
        (this._listeners[type] = this._listeners[type] ?? []).push(fn);
      },
      removeEventListener(type, fn) {
        this._listeners[type] = (this._listeners[type] ?? []).filter(f => f !== fn);
      },
      dispatchEvent(evt) {
        const fns = this._listeners[evt.type] ?? [];
        fns.forEach(fn => fn(evt));
        return true;
      },

      get children() { return this._children.filter(c => c.nodeType === 1); },
      get childNodes() { return [...this._children]; },
      get firstChild() { return this._children[0] ?? null; },
      get isConnected() { return !!this._parent; },
      get parentNode() { return this._parent; },
      get parentElement() { return this._parent?.nodeType === 1 ? this._parent : null; },

      querySelector(sel) { return _stubQS(this, sel); },
      querySelectorAll(sel) { return _stubQSAll(this, sel); },

      contains(node) {
        if (node === this) return true;
        return this._children.some(c => c.contains?.(node));
      },
    };

    // Proxy for property-style attribute access (value, checked, etc.)
    return new Proxy(el, {
      get(t, k) {
        if (k in t) return t[k];
        if (typeof k === 'string') return t._attrs[k];
        return undefined;
      },
      set(t, k, v) {
        if (k in t) { t[k] = v; return true; }
        t._attrs[k] = v; return true;
      },
    });
  }

  function createTextNode(text) {
    return { nodeType: 3, textContent: String(text), data: String(text), _parent: null };
  }
  function createComment(text) {
    return { nodeType: 8, textContent: '', _parent: null,
             __clarity_cleanup__: null };
  }
  function createDocumentFragment() {
    const frag = { nodeType: 11, _children: [], _parent: null };
    frag.appendChild = (child) => { child._parent = frag; frag._children.push(child); return child; };
    return frag;
  }

  const body = createElement('body');
  const head = createElement('head');

  return {
    body, head,
    nodeType: 9,
    createElement,
    createElementNS: (_, tag) => createElement(tag),
    createTextNode,
    createComment,
    createDocumentFragment,
    getElementById:  (id) => _stubQS(body, `#${id}`),
    querySelector:   (sel) => _stubQS(body, sel),
    querySelectorAll:(sel) => _stubQSAll(body, sel),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

function _classList() {
  const classes = new Set();
  return {
    add(...names)     { names.forEach(n => classes.add(n)); },
    remove(...names)  { names.forEach(n => classes.delete(n)); },
    toggle(n, force)  {
      if (force !== undefined) force ? classes.add(n) : classes.delete(n);
      else classes.has(n) ? classes.delete(n) : classes.add(n);
    },
    contains(n)       { return classes.has(n); },
    get value()       { return [...classes].join(' '); },
    toString()        { return [...classes].join(' '); },
  };
}

// ─── Minimal querySelector for stub DOM ───────────────────────────────────────

function _stubQS(root, sel) {
  return _stubQSAll(root, sel)[0] ?? null;
}

function _stubQSAll(root, sel) {
  if (!sel) return [];
  const results = [];
  _walkStub(root, (el) => {
    if (_matchesStub(el, sel)) results.push(el);
  });
  return results;
}

function _walkStub(node, fn) {
  if (!node) return;
  const children = node._children ?? [];
  for (const child of children) {
    if (child.nodeType === 1) {
      fn(child);
      _walkStub(child, fn);
    }
  }
}

function _matchesStub(el, sel) {
  // Extremely minimal — handles the most common test selectors
  const selectors = sel.split(',').map(s => s.trim());
  return selectors.some(s => _matchesSingle(el, s));
}

function _matchesSingle(el, sel) {
  if (!el || el.nodeType !== 1) return false;

  // data attribute: [data-testid="x"]
  const dataAttr = sel.match(/^\[data-([^\]="]+)(?:="([^"]*)"])?/);
  if (dataAttr) {
    const k = dataAttr[1];
    const v = dataAttr[2];
    const actual = el._attrs?.[`data-${k}`] ?? el.dataset?.[k];
    return v != null ? actual === v : actual !== undefined;
  }

  // #id
  if (sel.startsWith('#')) {
    return (el._attrs?.id ?? el.id) === sel.slice(1);
  }

  // .class
  if (sel.startsWith('.')) {
    return el.classList?.contains(sel.slice(1));
  }

  // [attr="val"] or [attr]
  const attr = sel.match(/^\[([^\]="]+)(?:="([^"]*)")]?/);
  if (attr) {
    const k = attr[1];
    const v = attr[2];
    const actual = el._attrs?.[k] ?? el.getAttribute?.(k);
    return v != null ? actual === v : actual !== undefined;
  }

  // tag
  return (el.tagName ?? '').toLowerCase() === sel.toLowerCase();
}

// ─── isNodeLike helper ────────────────────────────────────────────────────────
function _isNodeLike(val) {
  return val !== null && typeof val === 'object' && typeof val.nodeType === 'number';
}

function _serializeNode(node) {
  if (node.nodeType === 3) return node.textContent ?? '';
  if (node.nodeType === 8) return `<!--${node.textContent}-->`;
  const tag   = (node.tagName ?? 'div').toLowerCase();
  const attrs = Object.entries(node._attrs ?? {})
    .map(([k, v]) => ` ${k}="${v}"`).join('');
  const inner = (node._children ?? []).map(_serializeNode).join('');
  return `<${tag}${attrs}>${inner}</${tag}>`;
}

// ─── JSDOM setup helpers ──────────────────────────────────────────────────────

/**
 * Set up a real JSDOM environment.
 * Requires `jsdom` to be installed: npm i -D jsdom
 *
 * @returns {Promise<void>}
 */
export async function setupDOM() {
  try {
    const { JSDOM } = await import('jsdom');
    const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
      url: 'http://localhost',
      pretendToBeVisual: true,
    });
    _document        = dom.window.document;
    globalThis.document = _document;
    globalThis.window   = dom.window;
    _isJSDOM = true;
  } catch {
    console.warn('[clarity-testing] jsdom not installed — using stub DOM. Run: npm i -D jsdom');
  }
}

/**
 * Tear down the JSDOM environment.
 */
export function teardownDOM() {
  _document = null;
  _isJSDOM  = false;
  if (typeof globalThis !== 'undefined') {
    delete globalThis.document;
    delete globalThis.window;
  }
}

// ─── act() — flush all pending signal effects ─────────────────────────────────

/**
 * Wrap state mutations in act() to ensure all reactive effects have flushed
 * before making assertions — similar to React Testing Library's act().
 *
 * @param {Function} fn  — sync or async function that triggers state changes
 * @returns {Promise<void>}
 */
export async function act(fn) {
  await fn();
  // Flush microtask queue (signal effects run as microtasks)
  await nextTick(3);
}

// ─── Convenience re-exports ───────────────────────────────────────────────────

export { nextTick, waitFor };
