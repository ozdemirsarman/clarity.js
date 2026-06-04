/**
 * eslint-plugin-clarity: no-mutating-signal-get
 *
 * Disallows mutating the value returned by signal.get() in place.
 *
 * signal.get() returns the current value by reference. Mutating that value
 * (e.g. `todos.get().push(x)`) changes the underlying object WITHOUT notifying
 * subscribers, so the UI never updates. The correct pattern is to produce a new
 * value and call .set() / .update().
 *
 * ✓ OK — immutable update:
 *   todos.set([...todos.get(), newItem]);
 *   todos.update(list => [...list, newItem]);
 *
 * ✗ Error — in-place mutation of .get():
 *   todos.get().push(newItem);
 *   user.get().name = 'Ada';
 *   items.get().sort();
 */

'use strict';

const MUTATORS = new Set([
  'push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin',
  'set', 'add', 'delete', 'clear',
]);

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow mutating the value returned by signal.get() in place',
      category: 'Possible Errors',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-mutating-signal-get.md',
    },
    schema: [],
    messages: {
      mutatingMethod:
        "Mutating the result of .get() with .{{method}}() changes the value without notifying subscribers — the UI will not update. Use .set() or .update() with a new value instead.",
      mutatingAssign:
        "Assigning to a property of .get() mutates the value without notifying subscribers — the UI will not update. Use .set() or .update() with a new value instead.",
    },
  },

  create(context) {
    // Detect: <something>.get()  → returns the CallExpression node for `.get()`
    function isGetCall(node) {
      return (
        node &&
        node.type === 'CallExpression' &&
        node.callee.type === 'MemberExpression' &&
        node.callee.property.type === 'Identifier' &&
        node.callee.property.name === 'get' &&
        node.arguments.length === 0
      );
    }

    return {
      // todos.get().push(...)
      CallExpression(node) {
        const callee = node.callee;
        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          MUTATORS.has(callee.property.name) &&
          isGetCall(callee.object)
        ) {
          context.report({
            node,
            messageId: 'mutatingMethod',
            data: { method: callee.property.name },
          });
        }
      },

      // user.get().name = '...'
      AssignmentExpression(node) {
        if (
          node.left.type === 'MemberExpression' &&
          isGetCall(node.left.object)
        ) {
          context.report({ node, messageId: 'mutatingAssign' });
        }
      },
    };
  },
};
