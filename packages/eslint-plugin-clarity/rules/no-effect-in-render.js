/**
 * eslint-plugin-clarity: no-effect-in-render
 *
 * Warns when effect() is called inside another effect's callback.
 * Nesting effects in Clarity causes new subscriptions to be created on every
 * re-run of the outer effect, leading to exponential subscription growth
 * (a common subtle memory/performance bug).
 *
 * ✓ OK:
 *   effect(() => { el.textContent = count.get(); });
 *   effect(() => { fetchData(id.get()); });
 *
 * ✗ Error:
 *   effect(() => {
 *     const n = count.get();
 *     effect(() => { el.textContent = n; }); // nested — leaks subscriptions
 *   });
 */

'use strict';

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'error',
    docs: {
      description: 'Disallow nested effect() calls — they cause subscription leaks',
      category: 'Possible Errors',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-effect-in-render.md',
    },
    schema: [],
    messages: {
      nestedEffect: "Do not call effect() inside another effect(). This creates new subscriptions on every re-run, causing a subscription leak. Move the inner effect to the component top level.",
    },
  },

  create(context) {
    let effectDepth = 0;

    function isEffectCall(node) {
      return (
        node.type === 'CallExpression' &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'effect'
      );
    }

    return {
      CallExpression(node) {
        if (isEffectCall(node)) {
          if (effectDepth > 0) {
            context.report({ node, messageId: 'nestedEffect' });
          }
          effectDepth++;
        }
      },
      'CallExpression:exit'(node) {
        if (isEffectCall(node)) {
          effectDepth--;
        }
      },
    };
  },
};
