/**
 * clarity/missing-cleanup
 *
 * Detects `effect()` calls inside component functions where no cleanup is
 * returned and no `onCleanup()` is called in the same scope.  Without cleanup,
 * effects accumulate across re-renders and can cause memory leaks.
 *
 * ✅ Good — returns a dispose function:
 *   effect(() => {
 *     const id = setInterval(...);
 *     return () => clearInterval(id);   // ← cleanup
 *   });
 *
 * ✅ Good — uses onCleanup():
 *   effect(() => {
 *     const id = setInterval(...);
 *     onCleanup(() => clearInterval(id));
 *   });
 *
 * ❌ Bad — side-effect with no cleanup:
 *   effect(() => {
 *     window.addEventListener('resize', handler);
 *     // no return, no onCleanup
 *   });
 */

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require cleanup in effect() callbacks that set up external side effects',
      category:    'Best Practices',
      recommended: true,
      url:         'https://clarity-js.dev/rules/missing-cleanup',
    },
    schema:   [],
    messages: {
      missingCleanup:
        'effect() callback sets up a side effect ({{sideEffect}}) but does not return a cleanup function or call onCleanup(). ' +
        'This can cause memory leaks when the component re-renders. ' +
        'Return a cleanup function or call onCleanup(() => ...) inside the effect.',
    },
  },

  create(context) {
    // Track whether we are inside an effect() callback
    const _effectStack = [];

    // Names that indicate an external side effect needing cleanup
    const SIDE_EFFECT_CALLEE = new Set([
      'addEventListener',
      'setInterval',
      'setTimeout',
      'requestAnimationFrame',
      'requestIdleCallback',
      'observe',          // MutationObserver / IntersectionObserver
      'subscribe',        // generic pub/sub
      'on',               // EventEmitter-style
    ]);

    function _isEffectCall(node) {
      return (
        node.type === 'CallExpression' &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'effect'
      );
    }

    function _hasOnCleanupCall(bodyNode) {
      // Walk the function body looking for onCleanup(...) calls
      return _walk(bodyNode, n =>
        n.type === 'CallExpression' &&
        n.callee.type === 'Identifier' &&
        n.callee.name === 'onCleanup'
      );
    }

    function _hasReturnWithValue(bodyNode) {
      // Look for `return <expression>` (not `return;`)
      return _walk(bodyNode, n =>
        n.type === 'ReturnStatement' && n.argument != null
      );
    }

    function _findSideEffects(bodyNode) {
      const found = [];
      _walkCollect(bodyNode, n => {
        if (n.type !== 'CallExpression') return false;
        const callee = n.callee;
        // Direct: setInterval(...)
        if (callee.type === 'Identifier' && SIDE_EFFECT_CALLEE.has(callee.name)) {
          found.push(callee.name);
          return true;
        }
        // Member: el.addEventListener(...), timer.setInterval(...)
        if (callee.type === 'MemberExpression' &&
            callee.property.type === 'Identifier' &&
            SIDE_EFFECT_CALLEE.has(callee.property.name)) {
          found.push(callee.property.name);
          return true;
        }
        return false;
      });
      return found;
    }

    return {
      CallExpression(node) {
        if (!_isEffectCall(node)) return;

        const callback = node.arguments[0];
        if (!callback) return;
        if (callback.type !== 'ArrowFunctionExpression' &&
            callback.type !== 'FunctionExpression') return;

        const body = callback.body;

        // Find side effects
        const sideEffects = _findSideEffects(body);
        if (sideEffects.length === 0) return; // no side effects — rule doesn't apply

        // Check for cleanup
        if (_hasOnCleanupCall(body)) return;
        if (_hasReturnWithValue(body)) return;

        context.report({
          node,
          messageId: 'missingCleanup',
          data: { sideEffect: sideEffects.join(', ') },
        });
      },
    };
  },
};

// ─── AST walk helpers ─────────────────────────────────────────────────────────

/**
 * Return true if predicate(node) is true for any node in the subtree.
 * Does NOT descend into nested functions (different scope).
 */
function _walk(node, predicate) {
  if (!node || typeof node !== 'object') return false;
  if (predicate(node)) return true;

  // Don't cross function boundaries
  if (node.type === 'FunctionDeclaration' ||
      node.type === 'FunctionExpression'  ||
      node.type === 'ArrowFunctionExpression') {
    return false;
  }

  for (const key of Object.keys(node)) {
    const child = node[key];
    if (Array.isArray(child)) {
      for (const item of child) {
        if (_walk(item, predicate)) return true;
      }
    } else if (child && typeof child === 'object' && child.type) {
      if (_walk(child, predicate)) return true;
    }
  }
  return false;
}

/** Collect all nodes matching predicate (does not cross function boundaries). */
function _walkCollect(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out;

  if (predicate(node)) {
    out.push(node);
    return out; // don't descend into matched node
  }

  if (node.type === 'FunctionDeclaration' ||
      node.type === 'FunctionExpression'  ||
      node.type === 'ArrowFunctionExpression') {
    return out;
  }

  for (const key of Object.keys(node)) {
    const child = node[key];
    if (Array.isArray(child)) {
      for (const item of child) _walkCollect(item, predicate, out);
    } else if (child && typeof child === 'object' && child.type) {
      _walkCollect(child, predicate, out);
    }
  }
  return out;
}
