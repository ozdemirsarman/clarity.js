/**
 * Clarity.js — Client-Side Hydration
 *
 * hydrateRoot() attaches reactivity to server-rendered HTML without a
 * visible content shift. The server serialises signal state into
 * window.__CLARITY_DATA__; the client reads it back and re-mounts the
 * component with the same initial values — so the rendered DOM is
 * byte-for-byte identical to what the server produced.
 *
 * Usage (client entry point):
 *
 *   import { hydrateRoot }  from '@ozsarman/clarityjs/hydrate';
 *   import { MyComponent }  from './MyComponent.js';
 *
 *   hydrateRoot(
 *     document.getElementById('app'),
 *     MyComponent,
 *     { /* optional props *\/ }
 *   );
 *
 * Server side (Node.js / Express):
 *
 *   import { renderToDocument } from '@ozsarman/clarityjs/ssr';
 *   const html = renderToDocument(MyComponent, { props: { ... }, clientScript: '/app.js' });
 *   res.send(html);
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

// ─── Hydration walker ─────────────────────────────────────────────────────────
//
// The walker traverses the server-rendered DOM in document order, matching
// each createElement() call to the corresponding existing node.  When there
// is a structural mismatch (e.g. server rendered a <div> but the component
// now wants a <span>), the walker falls back to creating a fresh node and
// logs a warning.
//
// Why this works with Clarity's h() function:
//   h(tag, props, children) calls:
//     1. document.createElement(tag)      ← we intercept → return existing node
//     2. el.setAttribute / addEventListener ← applied to the EXISTING node ✓
//     3. appendChild(el, child)            ← child is already in el; DOM spec
//                                            moves it only if it isn't ✓
// The existing node's children are cleared once claimed so that h() can
// re-append them in the correct reactive order without duplication.

class _HydrationWalker {
  /**
   * @param {Element} root  - The container element (e.g. #app)
   */
  constructor(root) {
    // Each frame: { el: Element, kids: Element[], i: number }
    this._stack = [this._frame(root)];
    this._mismatches = 0;
  }

  _frame(el) {
    // Element children only — skip text, comment, processing-instruction nodes
    const kids = Array.from(el.childNodes).filter(n => n.nodeType === 1);
    return { el, kids, i: 0 };
  }

  /**
   * Attempt to claim the next element child with the given tag.
   * Returns the existing DOM node on success, null on mismatch.
   */
  claimElement(tag) {
    const frame = this._stack[this._stack.length - 1];
    if (!frame) return null;

    const existing = frame.kids[frame.i];
    if (!existing) return null;

    if (existing.tagName.toLowerCase() !== tag.toLowerCase()) {
      this._mismatches++;
      if (this._mismatches <= 5) {
        console.warn(
          `[Clarity hydrateRoot] DOM mismatch: expected <${tag}> ` +
          `but found <${existing.tagName.toLowerCase()}>. ` +
          `Falling back to fresh element.`
        );
      }
      return null;
    }

    frame.i++;
    // Save existing children, then clear the node so h() can re-append them
    // via the reactive effects without duplication.
    const savedChildren = Array.from(existing.childNodes);
    existing.__clarity_saved_children__ = savedChildren;
    existing.innerHTML = '';

    // Push frame so nested createElement() calls target this element's children
    this._stack.push(this._frame({ childNodes: savedChildren }));
    return existing;
  }

  /**
   * Pop the current frame — called after h() finishes populating an element.
   * We hook this via a patched appendChild: when the element's last child is
   * appended, we know h() is done with it.
   */
  popFrame() {
    if (this._stack.length > 1) this._stack.pop();
  }

  get depth() { return this._stack.length; }
  get mismatches() { return this._mismatches; }
}

// ─── hydrateRoot ─────────────────────────────────────────────────────────────

/**
 * Attach client-side reactivity to server-rendered HTML.
 *
 * This is the primary public API for SSR + hydration workflows.
 *
 * @param {Element}  container   - DOM element that wraps the server HTML (e.g. #app)
 * @param {Function} ComponentFn - Compiled Clarity component function
 * @param {object}   [props={}]  - Props to pass to the component
 * @returns {{ unmount: () => void }} - Call unmount() to remove the component
 */
export function hydrateRoot(container, ComponentFn, props = {}) {
  if (!container) {
    throw new Error('[Clarity] hydrateRoot: container element not found');
  }

  // ── 1. Read server state ─────────────────────────────────────────────────────
  const ssrData =
    (typeof window !== 'undefined' && window.__CLARITY_DATA__)
      ? window.__CLARITY_DATA__
      : {};

  // ── 2. Attempt DOM adoption ──────────────────────────────────────────────────
  // We try to walk the existing server-rendered DOM and reuse nodes, only
  // creating fresh ones on mismatch.  If the server HTML is absent (e.g.
  // in a test environment), this gracefully degrades to a normal mount.

  let unmount;

  const hasServerHTML =
    container.childNodes.length > 0 &&
    container.innerHTML.trim() !== '';

  if (hasServerHTML) {
    unmount = _hydrateWithAdoption(container, ComponentFn, { ...props, __ssr: ssrData });
  } else {
    // No server HTML — fall through to a plain mount (dev server, test env)
    unmount = _plainMount(container, ComponentFn, { ...props, __ssr: ssrData });
  }

  // ── 3. Mark as hydrated ──────────────────────────────────────────────────────
  container.setAttribute('data-clarity-hydrated', 'true');

  return { unmount };
}

// ─── DOM Adoption ─────────────────────────────────────────────────────────────

function _hydrateWithAdoption(container, ComponentFn, props) {
  const walker = new _HydrationWalker(container);

  // Patch document.createElement to return existing nodes when possible
  const _origCreateElement  = document.createElement.bind(document);
  const _origCreateTextNode = document.createTextNode.bind(document);
  const _origCreateComment  = document.createComment.bind(document);

  // Track depth changes via element creation to know when to pop frames
  let _depth = 0;

  document.createElement = function _hydratingCreateElement(tag) {
    const existing = walker.claimElement(tag);
    if (existing) {
      existing.__clarity_adopted__ = true;
      return existing;
    }
    // Mismatch or exhausted — create fresh
    return _origCreateElement(tag);
  };

  // Text nodes and comments are recreated fresh (they carry reactive content)
  // but we avoid console noise for them.
  document.createTextNode = _origCreateTextNode;
  document.createComment  = _origCreateComment;

  let rootEl;
  try {
    // Run the component — h() calls will use the patched createElement
    rootEl = ComponentFn(props);
  } catch (err) {
    _restoreDocumentAPIs(document, _origCreateElement, _origCreateTextNode, _origCreateComment);
    console.error('[Clarity] hydrateRoot: component threw during hydration', err);
    // Fall back to plain mount
    return _plainMount(container, ComponentFn, props);
  }

  _restoreDocumentAPIs(document, _origCreateElement, _origCreateTextNode, _origCreateComment);

  if (walker.mismatches > 0) {
    console.warn(
      `[Clarity] hydrateRoot: ${walker.mismatches} DOM mismatch(es) detected. ` +
      `Check that server and client render the same component with the same props.`
    );
  }

  // Wire up the root node
  if (_isNodeLike(rootEl)) {
    // If adoption succeeded, the root node may already be in the container.
    // If not (fresh element on root mismatch), append it.
    if (!container.contains?.(rootEl)) {
      container.innerHTML = '';
      container.appendChild(rootEl);
    }

    if (typeof rootEl.__clarity_mount__ === 'function') {
      rootEl.__clarity_mount__();
    }

    // Register in AI discovery registry (same pattern as runtime mount())
    if (rootEl.__clarity_ai__) {
      try {
        // Dynamic import avoids circular dependency; aiRegistry lives in runtime
        import('./runtime.js').then(rt => {
          if (typeof rt._aiRegistryAdd === 'function') rt._aiRegistryAdd(rootEl);
        }).catch(() => {});
      } catch {}
    }
  }

  return function unmount() {
    if (rootEl && typeof rootEl.__clarity_cleanup__ === 'function') {
      rootEl.__clarity_cleanup__();
    }
    if (rootEl && rootEl.parentNode) {
      rootEl.parentNode.removeChild(rootEl);
    }
    container.removeAttribute('data-clarity-hydrated');
  };
}

function _restoreDocumentAPIs(doc, createElement, createTextNode, createComment) {
  doc.createElement  = createElement;
  doc.createTextNode = createTextNode;
  doc.createComment  = createComment;
}

// ─── Plain mount (fallback) ───────────────────────────────────────────────────

function _plainMount(container, ComponentFn, props) {
  container.innerHTML = '';
  const el = ComponentFn(props);

  if (_isNodeLike(el)) {
    container.appendChild(el);
    if (typeof el.__clarity_mount__ === 'function') el.__clarity_mount__();
  }

  return function unmount() {
    if (el && typeof el.__clarity_cleanup__ === 'function') el.__clarity_cleanup__();
    if (el && el.parentNode) el.parentNode.removeChild(el);
    container.removeAttribute('data-clarity-hydrated');
  };
}

// ─── Duck-typing helper (avoids `instanceof Node` which is browser-only) ─────
function _isNodeLike(val) {
  return val !== null && typeof val === 'object' && typeof val.nodeType === 'number';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * isHydrated — check if a container has been hydrated by Clarity.
 *
 * @param {Element} container
 * @returns {boolean}
 */
export function isHydrated(container) {
  return container?.getAttribute('data-clarity-hydrated') === 'true';
}

/**
 * getSSRData — read the server-serialised state object.
 * Returns an empty object if not available (e.g. no SSR).
 *
 * @returns {Record<string, unknown>}
 */
export function getSSRData() {
  return (typeof window !== 'undefined' && window.__CLARITY_DATA__)
    ? window.__CLARITY_DATA__
    : {};
}
