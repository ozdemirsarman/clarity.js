/**
 * eslint-plugin-clarity: no-async-effect
 *
 * Disallows passing an async function to effect() or computed().
 *
 * An async callback returns a Promise, not a cleanup function — so Clarity can
 * never dispose the side effects it sets up, and dependency tracking stops at
 * the first `await` (anything read after the await is untracked). This is one
 * of the most common reactivity bugs.
 *
 * ✓ OK — sync effect that kicks off async work:
 *   effect(() => { fetchData(id.get()); });
 *
 * ✓ OK — async work inside an inner function:
 *   effect(() => {
 *     const run = async () => { await save(value.get()); };
 *     run();
 *   });
 *
 * ✗ Error — async callback passed directly:
 *   effect(async () => { await save(value.get()); });
 *   computed(async () => await load());
 */

'use strict';

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow async callbacks passed to effect() or computed()',
      category: 'Possible Errors',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-async-effect.md',
    },
    schema: [],
    messages: {
      asyncEffect:
        'Do not pass an async function to {{fn}}(). An async callback returns a Promise instead of a cleanup function, and dependency tracking breaks after the first `await`. Keep the callback synchronous and call an async helper inside it.',
    },
  },

  create(context) {
    const REACTIVE = new Set(['effect', 'computed']);

    return {
      CallExpression(node) {
        if (
          node.callee.type !== 'Identifier' ||
          !REACTIVE.has(node.callee.name)
        ) return;

        const cb = node.arguments[0];
        if (
          cb &&
          (cb.type === 'ArrowFunctionExpression' || cb.type === 'FunctionExpression') &&
          cb.async === true
        ) {
          context.report({
            node: cb,
            messageId: 'asyncEffect',
            data: { fn: node.callee.name },
          });
        }
      },
    };
  },
};
