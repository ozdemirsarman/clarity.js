/**
 * eslint-plugin-clarity: no-missing-key
 *
 * Warns when a Clarity list loop effect does not set a unique key for items.
 * The compiler emits queueMicrotask(() => effect(() => { ... _items.forEach ...}))
 * for <list> directives. Without a proper key, reconciliation falls back to
 * index-based matching, which breaks animated lists and causes stale-state bugs.
 *
 * The rule looks for the compiled `_list<N>_map` pattern and checks whether
 * the key variable `_key` is derived from a field or is just `String(_idx)`.
 *
 * ✓ OK:
 *   const _key = String(item.id);      // keyed by id field
 *   const _key = String(item.slug);    // keyed by slug field
 *
 * ✗ Warn:
 *   const _key = String(_idx);         // index-based key — no explicit key attr
 */

'use strict';

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require a unique key for Clarity <list> items (no index-based keys)',
      category: 'Best Practices',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/no-missing-key.md',
    },
    schema: [],
    messages: {
      indexKey: "Clarity <list> is using index (_idx) as key. Add a key=\"fieldName\" attribute to your <list> for stable reconciliation.",
    },
  },

  create(context) {
    return {
      // Detect:  const _key = String(_idx);
      VariableDeclarator(node) {
        if (
          node.id.type    === 'Identifier' &&
          node.id.name    === '_key' &&
          node.init?.type === 'CallExpression' &&
          node.init.callee.name === 'String' &&
          node.init.arguments.length === 1 &&
          node.init.arguments[0].type === 'Identifier' &&
          node.init.arguments[0].name === '_idx'
        ) {
          context.report({ node, messageId: 'indexKey' });
        }
      },
    };
  },
};
