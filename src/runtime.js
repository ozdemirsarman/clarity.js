/**
 * Clarity.js Runtime — Signal-based Reactivity Core
 *
 * Designed for AI and humans alike.
 * Three concepts only: signal, effect, computed.
 * No magic. No implicit behaviour. Everything is explicit.
 *
 * Author: Claude (Anthropic)
 * Version: 0.1.0
 */

// ─── Reactive Context ────────────────────────────────────────────────────────
// The currently executing effect, if any.
// This is how signals know who is "reading" them.
let _currentEffect = null;
let _batchDepth = 0;
const _pendingEffects = new Set();

// ─── Signal ──────────────────────────────────────────────────────────────────
/**
 * Creates a reactive value.
 *
 * Usage:
 *   const count = signal(0)
 *   count.get()        // read
 *   count.set(n + 1)   // write
 *   count.update(n => n + 1)  // update with function
 *
 * When a signal is read inside an effect, the effect subscribes
 * and will re-run whenever the signal changes.
 */
export function signal(initialValue) {
  let _value = initialValue;
  const _subscribers = new Set();

  const sig = {
    // Read the value — tracks if inside an effect
    get() {
      if (_currentEffect) {
        _subscribers.add(_currentEffect);
        _currentEffect._deps.add(sig);
      }
      return _value;
    },

    // Write a new value — notifies all subscribers
    set(newValue) {
      if (Object.is(_value, newValue)) return; // no-op if same value
      _value = newValue;
      _notify(_subscribers);
    },

    // Update with a function — sugar for set(fn(get()))
    update(fn) {
      sig.set(fn(_value));
    },

    // Peek without tracking — useful in effects that shouldn't re-run
    peek() {
      return _value;
    },

    // Internal: for debugging and tooling
    _type: 'signal',
    _subscribers,
  };

  return sig;
}

// ─── Effect ──────────────────────────────────────────────────────────────────
/**
 * Runs a function reactively — re-runs whenever its signal dependencies change.
 *
 * Usage:
 *   effect(() => {
 *     document.title = count.get() + ' items'
 *   })
 *
 * The effect runs immediately, then re-runs when any read signal changes.
 * Returns a cleanup/dispose function.
 */
export function effect(fn) {
  const _effect = {
    _fn: fn,
    _deps: new Set(),
    _cleanup: null,
    _type: 'effect',
    _disposed: false,
  };

  function run() {
    if (_effect._disposed) return;

    // Cleanup previous subscriptions
    _cleanup(_effect);

    // Run with this effect as the current tracker
    const prev = _currentEffect;
    _currentEffect = _effect;
    try {
      const cleanup = fn();
      if (typeof cleanup === 'function') {
        _effect._cleanup = cleanup;
      }
    } finally {
      _currentEffect = prev;
    }
  }

  _effect._run = run;
  run(); // Run immediately

  // Return dispose function
  return function dispose() {
    _effect._disposed = true;
    _cleanup(_effect);
  };
}

// ─── Computed ────────────────────────────────────────────────────────────────
/**
 * A derived signal — computes a value from other signals.
 * Lazy: only recomputes when read and dependencies have changed.
 *
 * Usage:
 *   const doubled = computed(() => count.get() * 2)
 *   doubled.get() // always up to date
 */
export function computed(fn) {
  let _dirty = true;
  let _value;
  const _subscribers = new Set();

  const _effect = {
    _fn: fn,
    _deps: new Set(),
    _cleanup: null,
    _type: 'computed',
    _disposed: false,
    _run() {
      _dirty = true;
      _notify(_subscribers);
    },
  };

  const comp = {
    get() {
      // Track who is reading this computed
      if (_currentEffect) {
        _subscribers.add(_currentEffect);
        _currentEffect._deps.add(comp);
      }

      if (_dirty) {
        // Recompute
        _cleanup(_effect);
        const prev = _currentEffect;
        _currentEffect = _effect;
        try {
          _value = fn();
          _dirty = false;
        } finally {
          _currentEffect = prev;
        }
      }

      return _value;
    },

    peek() {
      return _value;
    },

    _type: 'computed',
    _subscribers,
  };

  return comp;
}

// ─── Batch ───────────────────────────────────────────────────────────────────
/**
 * Batch multiple signal writes — effects run once after all updates.
 *
 * Usage:
 *   batch(() => {
 *     firstName.set('Ada')
 *     lastName.set('Lovelace')
 *   })
 *   // name effect runs once, not twice
 */
export function batch(fn) {
  _batchDepth++;
  try {
    fn();
  } finally {
    _batchDepth--;
    if (_batchDepth === 0) {
      // Flush all pending effects
      const toRun = new Set(_pendingEffects);
      _pendingEffects.clear();
      toRun.forEach(e => e._run());
    }
  }
}

// ─── DOM Helpers ─────────────────────────────────────────────────────────────
/**
 * Mount a Clarity component into a DOM element.
 *
 * - Calls component.__clarity_mount__() after DOM insertion (onMount hook)
 * - Returns an unmount() function that calls __clarity_cleanup__() and removes the node
 *
 * Usage:
 *   const unmount = mount(Counter, document.getElementById('app'))
 *   unmount() // later: removes component, disposes all effects
 */
export function mount(ComponentFn, container, props = {}) {
  if (!container) throw new Error(`[Clarity] mount: container element not found`);
  container.innerHTML = '';
  const el = ComponentFn(props);

  if (!(el instanceof Node)) {
    console.error('[Clarity] mount: component must return a DOM Node');
    return () => {};
  }

  container.appendChild(el);

  // Call onMount lifecycle hook after DOM insertion
  if (typeof el.__clarity_mount__ === 'function') {
    el.__clarity_mount__();
  }

  // Return unmount function for cleanup
  return function unmount() {
    if (typeof el.__clarity_cleanup__ === 'function') {
      el.__clarity_cleanup__();
    }
    if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  };
}

/**
 * Create a DOM element with reactive bindings.
 * This is what the code generator produces — never write it manually.
 *
 * Usage (generated code):
 *   const el = h('div', { class: 'card' }, [child1, child2])
 */
export function h(tag, props = {}, children = []) {
  const el = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on:')) {
      // Event binding: on:click, on:input, on:change, etc.
      const eventName = key.slice(3);
      el.addEventListener(eventName, typeof value === 'function' ? value : () => value);
    } else if (key === 'class') {
      // Reactive class
      if (typeof value === 'function') {
        effect(() => { el.className = value(); });
      } else {
        el.className = value;
      }
    } else if (key === 'style' && typeof value === 'object') {
      // Style object
      Object.assign(el.style, value);
    } else if (key.startsWith('bind:')) {
      // Two-way binding: bind:value, bind:checked
      const attr = key.slice(5);
      const sig = value;
      // Read: update element when signal changes
      effect(() => { el[attr] = sig.get(); });
      // Write: update signal when element changes
      const eventName = attr === 'checked' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        sig.set(attr === 'checked' ? el.checked : el.value);
      });
    } else if (key === 'ref') {
      // Ref: expose the DOM node
      if (typeof value === 'function') value(el);
      else if (value && '_type' in value) value.set(el);
    } else {
      // Static or reactive attribute
      if (typeof value === 'function') {
        effect(() => {
          const v = value();
          if (v === false || v === null || v === undefined) {
            el.removeAttribute(key);
          } else if (v === true) {
            el.setAttribute(key, '');
          } else {
            el.setAttribute(key, v);
          }
        });
      } else {
        el.setAttribute(key, value);
      }
    }
  }

  for (const child of children) {
    appendChild(el, child);
  }

  return el;
}

/**
 * Append a child to an element — handles text, signals, nodes, and arrays.
 */
export function appendChild(parent, child) {
  if (child === null || child === undefined || child === false) return;

  if (Array.isArray(child)) {
    child.forEach(c => appendChild(parent, c));
    return;
  }

  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }

  if (typeof child === 'object' && child._type === 'signal') {
    // Reactive text node
    const textNode = document.createTextNode(String(child.get()));
    effect(() => { textNode.textContent = String(child.get()); });
    parent.appendChild(textNode);
    return;
  }

  if (typeof child === 'function') {
    // Reactive content — could return different nodes
    const anchor = document.createComment('clarity:reactive');
    parent.appendChild(anchor);
    let currentNodes = [];
    effect(() => {
      const result = child();
      // Remove old nodes
      currentNodes.forEach(n => n.parentNode?.removeChild(n));
      currentNodes = [];
      // Add new
      if (result instanceof Node) {
        anchor.parentNode.insertBefore(result, anchor.nextSibling);
        currentNodes = [result];
      } else if (result !== null && result !== undefined && result !== false) {
        const textNode = document.createTextNode(String(result));
        anchor.parentNode.insertBefore(textNode, anchor.nextSibling);
        currentNodes = [textNode];
      }
    });
    return;
  }

  // Static text
  parent.appendChild(document.createTextNode(String(child)));
}

/**
 * Conditional rendering — like a ternary but for DOM nodes.
 *
 * Usage:
 *   when(() => isLoggedIn.get(), () => h('div', {}, ['Welcome!']), () => h('div', {}, ['Please log in']))
 */
export function when(conditionFn, thenFn, elseFn = null) {
  const anchor = document.createComment('clarity:when');

  // We need a container; return a function that resolves post-mount
  // In practice, the code generator wraps this in appendChild
  return () => {
    const parent = anchor.parentNode;
    if (!parent) return anchor;

    let currentNode = null;
    effect(() => {
      if (currentNode) {
        parent.removeChild(currentNode);
        currentNode = null;
      }
      if (conditionFn()) {
        currentNode = thenFn();
        parent.insertBefore(currentNode, anchor.nextSibling);
      } else if (elseFn) {
        currentNode = elseFn();
        parent.insertBefore(currentNode, anchor.nextSibling);
      }
    });

    return anchor;
  };
}

/**
 * Reactive list rendering.
 *
 * Usage:
 *   list(items, item => h('li', {}, [item.name.get()]))
 */
export function list(itemsSignal, renderFn, keyFn = (item, i) => i) {
  const anchor = document.createComment('clarity:list');
  const nodeMap = new Map();

  return () => {
    const parent = anchor.parentNode;
    if (!parent) return anchor;

    effect(() => {
      const items = itemsSignal.get();
      const newKeys = items.map(keyFn);

      // Remove nodes no longer in list
      for (const [key, node] of nodeMap) {
        if (!newKeys.includes(key)) {
          parent.removeChild(node);
          nodeMap.delete(key);
        }
      }

      // Insert/reorder nodes
      let refNode = anchor.nextSibling;
      for (let i = 0; i < items.length; i++) {
        const key = keyFn(items[i], i);
        let node = nodeMap.get(key);

        if (!node) {
          node = renderFn(items[i], i);
          nodeMap.set(key, node);
        }

        if (node !== refNode) {
          parent.insertBefore(node, refNode);
        } else {
          refNode = refNode.nextSibling;
        }
      }
    });

    return anchor;
  };
}

// ─── Internal Helpers ────────────────────────────────────────────────────────
function _notify(subscribers) {
  for (const sub of subscribers) {
    if (_batchDepth > 0) {
      _pendingEffects.add(sub);
    } else {
      sub._run();
    }
  }
}

function _cleanup(eff) {
  if (eff._cleanup) {
    eff._cleanup();
    eff._cleanup = null;
  }
  for (const dep of eff._deps) {
    if (dep._subscribers) dep._subscribers.delete(eff);
  }
  eff._deps.clear();
}

// ─── TypeScript Types ─────────────────────────────────────────────────────────
// These are exported so the TypeGenerator can reference them in .d.ts files.
// They mirror the shape of signal() and computed() return values.

/**
 * @template T
 * @typedef {{ get(): T, set(v: T): void, update(fn: (v:T)=>T): void, peek(): T }} Signal
 */

/**
 * @template T
 * @typedef {{ get(): T, peek(): T }} Computed
 */

// ─── Dev Tools ───────────────────────────────────────────────────────────────
/**
 * Expose internals to developer tools and AI assistants.
 * LLM-friendly: structured, inspectable, auditable.
 */
export const __dev__ = {
  version: '0.0.1',
  inspect(sig) {
    if (sig._type === 'signal') {
      return {
        type: 'signal',
        value: sig.peek(),
        subscriberCount: sig._subscribers.size,
      };
    }
    if (sig._type === 'computed') {
      return {
        type: 'computed',
        value: sig.peek(),
        subscriberCount: sig._subscribers.size,
      };
    }
    return { type: 'unknown' };
  },
};
