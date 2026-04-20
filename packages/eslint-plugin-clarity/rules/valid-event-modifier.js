/**
 * eslint-plugin-clarity: valid-event-modifier
 *
 * The Clarity compiler emits event modifier guards as inline if-statements
 * wrapping event handler bodies. Valid modifiers produce known patterns;
 * unsupported modifiers are silently dropped.
 *
 * This rule operates on the COMPILED JavaScript output and checks that
 * event listener callbacks contain at least one expected modifier guard
 * when the comment `/* clarity:modifier:X *\/` is present.
 *
 * For now the rule detects handlers that call e.preventDefault() (the .prevent
 * modifier's output) without actually preventing default, which can happen if
 * someone manually edits the generated file and accidentally removes the call.
 *
 * ✓ OK:
 *   el.addEventListener('submit', (e) => { e.preventDefault(); submitFn(); });
 *
 * ✗ Warn:
 *   el.addEventListener('submit', (e) => { submitFn(); }); // missing preventDefault
 *   // when comment /* clarity:modifier:prevent *\/ is present above
 */

'use strict';

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Ensure Clarity event modifier guards are present in compiled output',
      category: 'Possible Errors',
      recommended: true,
      url: 'https://github.com/ozdemirsarman/clarity-js/blob/main/packages/eslint-plugin-clarity/docs/valid-event-modifier.md',
    },
    schema: [],
    messages: {
      missingPreventDefault:
        "Event handler appears to be missing e.preventDefault() — expected from on:submit.prevent or on:click.prevent modifier.",
      missingStopPropagation:
        "Event handler appears to be missing e.stopPropagation() — expected from on:click.stop modifier.",
    },
  },

  create(context) {
    const sourceCode = context.getSourceCode?.() ?? context.sourceCode;

    /**
     * Check whether an arrow function body contains a call to methodName on 'e'.
     */
    function hasEventCall(fnNode, methodName) {
      let found = false;
      function walk(node) {
        if (!node || found) return;
        if (
          node.type === 'CallExpression' &&
          node.callee.type === 'MemberExpression' &&
          node.callee.object.type === 'Identifier' &&
          node.callee.object.name === 'e' &&
          node.callee.property.name === methodName
        ) {
          found = true;
          return;
        }
        for (const key of Object.keys(node)) {
          const val = node[key];
          if (Array.isArray(val)) val.forEach(walk);
          else if (val && typeof val === 'object' && val.type) walk(val);
        }
      }
      walk(fnNode.body);
      return found;
    }

    return {
      CallExpression(node) {
        // Detect: el.addEventListener('eventName', (e) => { ... })
        if (
          node.callee.type === 'MemberExpression' &&
          node.callee.property.name === 'addEventListener' &&
          node.arguments.length >= 2
        ) {
          const handler = node.arguments[1];
          const isArrow = handler.type === 'ArrowFunctionExpression';
          const isFn    = handler.type === 'FunctionExpression';
          if (!isArrow && !isFn) return;

          // Look for leading comment marker /* clarity:modifier:prevent */
          const comments = sourceCode.getCommentsBefore
            ? sourceCode.getCommentsBefore(node)
            : [];

          for (const comment of comments) {
            if (comment.value.includes('clarity:modifier:prevent')) {
              if (!hasEventCall(handler, 'preventDefault')) {
                context.report({ node: handler, messageId: 'missingPreventDefault' });
              }
            }
            if (comment.value.includes('clarity:modifier:stop')) {
              if (!hasEventCall(handler, 'stopPropagation')) {
                context.report({ node: handler, messageId: 'missingStopPropagation' });
              }
            }
          }
        }
      },
    };
  },
};
