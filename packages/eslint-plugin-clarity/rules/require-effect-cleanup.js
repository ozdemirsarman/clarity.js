/**
 * eslint-plugin-clarity: require-effect-cleanup
 *
 * Detects effect() callbacks that set up an external side effect
 * (addEventListener, setInterval, observe, subscribe, …) but neither return a
 * cleanup function nor call onCleanup(). Without cleanup, these effects
 * accumulate across re-runs and leak memory / duplicate handlers.
 *
 * ✓ OK — returns a disposer:
 *   effect(() => {
 *     const id = setInterval(tick, 1000);
 *     return () => clearInterval(id);
 *   });
 *
 * ✓ OK — uses onCleanup():
 *   effect(() => {
 *     window.addEventListener('resize', onResize);
 *     onCleanup(() => window.removeEventListener('resize', onResize));
 *   });
 *
 * ✗ Warn — side effect with no cleanup:
 *   effect(() => { window.addEventListener('resize', onResize); });
 */

'use strict';

const SIDE_EFFECT_CALLEE = new Set([
  'addEventListener', 'setInterval', 'setTimeout',
  'requestAnimationFrame', 'requestIdleCallback',
  'observe', 'subscribe', 'on',
]);

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require cleanup in effect() callbacks that set up external side effects',
      category: 'Best Practices',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/require-effect-cleanup.md',
    },
    schema: [],
    messages: {
      missingCleanup:
        'effect() sets up a side effect ({{sideEffect}}) but does not return a cleanup function or call onCleanup(). This leaks across re-runs. Return a cleanup function or call onCleanup(() => ...).',
    },
  },

  create(context) {
    function isEffectCall(node) {
      return (
        node.type === 'CallExpression' &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'effect'
      );
    }

    return {
      CallExpression(node) {
        if (!isEffectCall(node)) return;
        const cb = node.arguments[0];
        if (!cb || (cb.type !== 'ArrowFunctionExpression' && cb.type !== 'FunctionExpression')) return;

        const sideEffects = walkCollect(cb.body, n => {
          if (n.type !== 'CallExpression') return false;
          const c = n.callee;
          if (c.type === 'Identifier' && SIDE_EFFECT_CALLEE.has(c.name)) return true;
          if (c.type === 'MemberExpression' && c.property.type === 'Identifier' &&
              SIDE_EFFECT_CALLEE.has(c.property.name)) return true;
          return false;
        }).map(n => n.callee.type === 'Identifier' ? n.callee.name : n.callee.property.name);

        if (sideEffects.length === 0) return;

        const hasCleanup =
          walk(cb.body, n =>
            n.type === 'CallExpression' &&
            n.callee.type === 'Identifier' &&
            n.callee.name === 'onCleanup') ||
          walk(cb.body, n => n.type === 'ReturnStatement' && n.argument != null);

        if (hasCleanup) return;

        context.report({
          node,
          messageId: 'missingCleanup',
          data: { sideEffect: [...new Set(sideEffects)].join(', ') },
        });
      },
    };
  },
};

// ─── AST walk helpers (do not cross function boundaries) ───────────────────────
function isFn(t) {
  return t === 'FunctionDeclaration' || t === 'FunctionExpression' || t === 'ArrowFunctionExpression';
}

function walk(node, predicate) {
  if (!node || typeof node !== 'object') return false;
  if (predicate(node)) return true;
  if (isFn(node.type)) return false;
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const child = node[key];
    if (Array.isArray(child)) {
      for (const item of child) if (item && item.type && walk(item, predicate)) return true;
    } else if (child && typeof child === 'object' && child.type) {
      if (walk(child, predicate)) return true;
    }
  }
  return false;
}

function walkCollect(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (predicate(node)) { out.push(node); return out; }
  if (isFn(node.type)) return out;
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const child = node[key];
    if (Array.isArray(child)) {
      for (const item of child) if (item && item.type) walkCollect(item, predicate, out);
    } else if (child && typeof child === 'object' && child.type) {
      walkCollect(child, predicate, out);
    }
  }
  return out;
}
