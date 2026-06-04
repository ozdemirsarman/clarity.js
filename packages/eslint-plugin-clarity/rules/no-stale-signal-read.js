/**
 * eslint-plugin-clarity: no-stale-signal-read
 *
 * Flags signal.get() calls in non-reactive contexts — outside effect(),
 * computed(), or a component render function. Reading a signal with .get()
 * outside a reactive context returns the value once and never updates, which
 * is usually an accidental stale snapshot.
 *
 * ✓ OK — reactive:
 *   effect(() => console.log(count.get()));
 *   const doubled = computed(() => count.get() * 2);
 *
 * ✗ Warn — non-reactive:
 *   const snapshot = count.get();         // module scope
 *   function log() { return count.get(); } // plain function
 *
 * Note: .peek() is the explicit non-tracking read and is never flagged.
 */

'use strict';

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow signal.get() outside reactive contexts (effect/computed)',
      category: 'Best Practices',
      recommended: false,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-stale-signal-read.md',
    },
    schema: [],
    messages: {
      staleSignal:
        'signal.get() called outside a reactive context — it reads once and never updates. Use it inside effect()/computed() for live reactivity, or .peek() for an intentional one-time read.',
    },
  },

  create(context) {
    const ctxStack = [];
    const reactiveCb = new WeakMap();

    function currentIsReactive() {
      for (let i = ctxStack.length - 1; i >= 0; i--) {
        if (ctxStack[i] === 'effect' || ctxStack[i] === 'computed') return true;
        if (ctxStack[i] === 'fn') return false;
      }
      return false;
    }

    function onFunctionEnter(node) {
      ctxStack.push(reactiveCb.get(node) ?? 'fn');
    }
    function onFunctionExit() {
      ctxStack.pop();
    }

    return {
      CallExpression(node) {
        if (
          node.callee.type === 'Identifier' &&
          (node.callee.name === 'effect' || node.callee.name === 'computed')
        ) {
          const cb = node.arguments[0];
          if (cb && (cb.type === 'ArrowFunctionExpression' || cb.type === 'FunctionExpression')) {
            reactiveCb.set(cb, node.callee.name);
          }
        }
      },
      FunctionDeclaration: onFunctionEnter,
      'FunctionDeclaration:exit': onFunctionExit,
      FunctionExpression: onFunctionEnter,
      'FunctionExpression:exit': onFunctionExit,
      ArrowFunctionExpression: onFunctionEnter,
      'ArrowFunctionExpression:exit': onFunctionExit,
      MemberExpression(node) {
        if (node.property.type !== 'Identifier' || node.property.name !== 'get') return;
        const parent = node.parent;
        if (!parent || parent.type !== 'CallExpression' || parent.callee !== node) return;
        if (parent.arguments.length !== 0) return; // signal.get() takes no args; Map.get(k) does
        if (currentIsReactive()) return;

        const object = node.object;
        if (object.type !== 'Identifier' && object.type !== 'MemberExpression') return;
        const name = object.type === 'Identifier' ? object.name : '';
        if (/[Mm]ap$|[Cc]ache$|[Ss]et$/.test(name)) return;

        context.report({ node: parent, messageId: 'staleSignal' });
      },
    };
  },
};
