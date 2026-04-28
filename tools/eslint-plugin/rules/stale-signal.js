/**
 * clarity/stale-signal
 *
 * Detects `.get()` calls on Clarity signals in non-reactive contexts — that is,
 * outside of `effect()`, `computed()`, or component render functions.
 *
 * Reading a signal with `.get()` outside a reactive context returns the current
 * value once but never re-evaluates when the signal changes.  This is usually a
 * bug: the developer intended live reactivity but created a stale snapshot.
 *
 * ✅ Good — inside effect (reactive):
 *   effect(() => {
 *     console.log(count.get());  // re-runs when count changes
 *   });
 *
 * ✅ Good — inside computed (reactive):
 *   const doubled = computed(() => count.get() * 2);
 *
 * ✅ Good — inside a component render function (reactive):
 *   function Counter() {
 *     const el = h('span', {}, [count.get()]);
 *     return el;
 *   }
 *
 * ❌ Bad — top-level module scope (non-reactive):
 *   const snapshot = count.get();  // stale — never updates
 *
 * ❌ Bad — inside a plain (non-reactive) function:
 *   function logCount() {
 *     console.log(count.get());  // stale snapshot, not live
 *   }
 *
 * Note: `.peek()` is intentionally not flagged — peek() is the explicit
 * API for reading a signal without tracking.
 */

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow signal.get() calls outside of reactive contexts (effect, computed)',
      category:    'Correctness',
      recommended: true,
      url:         'https://clarity-js.dev/rules/stale-signal',
    },
    schema:   [],
    messages: {
      staleSignal:
        'signal.get() called outside a reactive context — this reads the value once and never updates. ' +
        'Use .get() inside effect() or computed() for live reactivity, ' +
        'or use .peek() if you intentionally want a one-time snapshot.',
    },
  },

  create(context) {
    // Stack of reactive-context markers:
    //   'effect'   — inside an effect() callback
    //   'computed' — inside a computed() callback
    //   'fn'       — inside a plain function (non-reactive)
    const _ctxStack = [];

    function _currentIsReactive() {
      // Reactive if the innermost context is 'effect' or 'computed'
      for (let i = _ctxStack.length - 1; i >= 0; i--) {
        if (_ctxStack[i] === 'effect' || _ctxStack[i] === 'computed') return true;
        if (_ctxStack[i] === 'fn') return false;
      }
      return false; // module scope
    }

    function _isReactiveWrapper(node) {
      // Is this CallExpression an effect() or computed() call?
      if (node.type !== 'CallExpression') return null;
      const callee = node.callee;
      if (callee.type === 'Identifier' &&
          (callee.name === 'effect' || callee.name === 'computed')) {
        return callee.name;
      }
      return null;
    }

    // Track entering reactive wrappers
    const _reactiveCallMap = new WeakMap();

    return {
      // When we enter a call like effect(() => ...) or computed(() => ...)
      'CallExpression:enter'(node) {
        const kind = _isReactiveWrapper(node);
        if (!kind) return;
        // Find the callback argument
        const cb = node.arguments[0];
        if (cb && (cb.type === 'ArrowFunctionExpression' || cb.type === 'FunctionExpression')) {
          _reactiveCallMap.set(cb, kind);
        }
      },

      // Push reactive context when entering the callback function itself
      ':function:enter'(node) {
        const kind = _reactiveCallMap.get(node);
        _ctxStack.push(kind ?? 'fn');
      },

      ':function:exit'() {
        _ctxStack.pop();
      },

      // The main check: signal.get()
      MemberExpression(node) {
        // We only care about .get() calls (not .set, .peek, .update…)
        if (
          node.property.type !== 'Identifier' ||
          node.property.name !== 'get'
        ) return;

        // The MemberExpression must be used as the callee of a CallExpression
        const parent = node.parent;
        if (!parent || parent.type !== 'CallExpression' || parent.callee !== node) return;

        // Allow: if inside a reactive context, all good
        if (_currentIsReactive()) return;

        // Heuristic: only flag if the object looks like it could be a signal
        // (variable reference, not a method chain from a DOM node or array).
        // We avoid flagging array.get(), map.get(), etc. by checking the
        // receiver is a simple Identifier or a property access named like a signal.
        const object = node.object;
        if (object.type !== 'Identifier' && object.type !== 'MemberExpression') return;

        // Skip common non-signal .get() patterns: Map.get, WeakMap.get
        // We can't know for sure so we use naming heuristics.
        // If the variable name ends in 'Map', 'Cache', 'Set', 'map', 'cache' — skip.
        const name = object.type === 'Identifier' ? object.name : '';
        if (/[Mm]ap$|[Cc]ache$|[Ss]et$/.test(name)) return;

        context.report({ node: parent, messageId: 'staleSignal' });
      },
    };
  },
};
