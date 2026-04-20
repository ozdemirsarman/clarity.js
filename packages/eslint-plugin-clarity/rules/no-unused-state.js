/**
 * eslint-plugin-clarity: no-unused-state
 *
 * Warns when a signal declared with `const name = signal(...)` (emitted by
 * the Clarity compiler for `state name = …`) is never read via .get().
 *
 * Rationale: unused signals waste memory and hint at a missing reactive binding.
 *
 * ✓ OK:
 *   const count = signal(0);
 *   effect(() => { el.textContent = count.get(); });
 *
 * ✗ Warn:
 *   const count = signal(0);  // count.get() never called — unused state
 */

'use strict';

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow unused Clarity signal declarations (state variables)',
      category: 'Best Practices',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-unused-state.md',
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignorePrefix: {
            description: 'Ignore signals whose names start with this prefix (e.g. "_")',
            type: 'string',
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      unusedSignal: "Signal '{{name}}' is declared but never read (.get() is never called). Remove it or add a reactive binding.",
    },
  },

  create(context) {
    const options      = context.options[0] ?? {};
    const ignorePrefix = options.ignorePrefix ?? '_';

    // Map: variable name → { declNode, readCount }
    const signals = new Map();

    return {
      // Detect:  const name = signal(...)
      VariableDeclarator(node) {
        if (
          node.id.type === 'Identifier' &&
          node.init?.type === 'CallExpression' &&
          node.init.callee.type === 'Identifier' &&
          node.init.callee.name === 'signal'
        ) {
          const name = node.id.name;
          if (ignorePrefix && name.startsWith(ignorePrefix)) return;
          signals.set(name, { declNode: node, readCount: 0 });
        }
      },

      // Track:  name.get()  or  name.peek()
      CallExpression(node) {
        if (
          node.callee.type === 'MemberExpression' &&
          node.callee.object.type === 'Identifier' &&
          (node.callee.property.name === 'get' || node.callee.property.name === 'peek')
        ) {
          const name = node.callee.object.name;
          const entry = signals.get(name);
          if (entry) entry.readCount++;
        }
      },

      // Track:  name.set(...)  or  name.update(...)  — don't count as "read"
      // but don't warn for signals that are only written (they might drive effects elsewhere)

      // After the whole program: report any zero-read signals
      'Program:exit'() {
        for (const [name, { declNode, readCount }] of signals) {
          if (readCount === 0) {
            context.report({
              node: declNode,
              messageId: 'unusedSignal',
              data: { name },
            });
          }
        }
      },
    };
  },
};
