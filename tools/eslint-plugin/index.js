/**
 * eslint-plugin-clarity — ESLint rules for Clarity.js projects
 *
 * Rules:
 *   clarity/missing-cleanup  — warn when effect() is used inside a component
 *                              without a paired onCleanup() or returning a
 *                              dispose function.
 *   clarity/stale-signal     — warn when a signal's .get() is called outside
 *                              of a reactive context (effect/computed) at the
 *                              top-level module scope, which would return a
 *                              value only once and never re-run.
 *
 * Usage in eslint.config.js (flat config):
 *
 *   import clarityPlugin from './tools/eslint-plugin/index.js';
 *
 *   export default [
 *     {
 *       plugins: { clarity: clarityPlugin },
 *       rules: {
 *         'clarity/missing-cleanup':  'warn',
 *         'clarity/stale-signal':     'warn',
 *       },
 *     },
 *   ];
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import missingCleanup from './rules/missing-cleanup.js';
import staleSignal    from './rules/stale-signal.js';

export default {
  meta: {
    name:    'eslint-plugin-clarity',
    version: '0.1.0',
  },
  rules: {
    'missing-cleanup': missingCleanup,
    'stale-signal':    staleSignal,
  },
  configs: {
    recommended: {
      plugins: { clarity: 'eslint-plugin-clarity' },
      rules: {
        'clarity/missing-cleanup': 'warn',
        'clarity/stale-signal':    'warn',
      },
    },
  },
};
