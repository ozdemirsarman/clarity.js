/**
 * eslint-plugin-clarity: no-conditional-lifecycle
 *
 * Lifecycle hooks (beforeMount, onMount, onCleanup, onUpdate) must be
 * registered unconditionally at the top level of a component function. The
 * runtime collects them via the currently-rendering component; calling them
 * inside an `if`, loop, or nested callback means they may be skipped or
 * attached to the wrong component (the same class of bug as React's
 * rules-of-hooks).
 *
 * ✓ OK:
 *   function Timer() {
 *     onMount(() => start());
 *     onCleanup(() => stop());
 *   }
 *
 * ✗ Error:
 *   function Timer() {
 *     if (enabled) onMount(() => start());   // conditional
 *     items.forEach(() => onCleanup(clean));  // inside callback/loop
 *   }
 */

'use strict';

const LIFECYCLE = new Set(['beforeMount', 'onMount', 'onCleanup', 'onUpdate']);

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require lifecycle hooks to be called unconditionally at component top level',
      category: 'Possible Errors',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-conditional-lifecycle.md',
    },
    schema: [],
    messages: {
      conditionalLifecycle:
        "{{hook}}() must be called unconditionally at the top level of the component, not inside {{context}}. The runtime may skip it or attach it to the wrong component.",
    },
  },

  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee.type !== 'Identifier' ||
          !LIFECYCLE.has(node.callee.name)
        ) return;

        // Walk the parent chain up to the enclosing function. If we cross a
        // control-flow construct or a nested function before reaching the
        // component function body, the call is not unconditional top-level.
        // (Using node.parent keeps this compatible with both ESLint 8 and 9,
        // where context.getAncestors() was removed.)
        let problem = null;

        for (let a = node.parent; a; a = a.parent) {
          const t = a.type;

          if (
            t === 'FunctionDeclaration' ||
            t === 'FunctionExpression' ||
            t === 'ArrowFunctionExpression'
          ) {
            // Reached the enclosing function without hitting control flow
            // → top-level call. Stop walking.
            break;
          }

          if (t === 'IfStatement' || t === 'SwitchStatement' || t === 'ConditionalExpression') {
            problem = 'a conditional'; break;
          }
          if (t === 'ForStatement' || t === 'ForInStatement' ||
              t === 'ForOfStatement' || t === 'WhileStatement' || t === 'DoWhileStatement') {
            problem = 'a loop'; break;
          }
          if (t === 'LogicalExpression') {
            problem = 'a short-circuit expression'; break;
          }
          if (t === 'TryStatement') {
            problem = 'a try/catch'; break;
          }
        }

        if (problem) {
          context.report({
            node,
            messageId: 'conditionalLifecycle',
            data: { hook: node.callee.name, context: problem },
          });
        }
      },
    };
  },
};
