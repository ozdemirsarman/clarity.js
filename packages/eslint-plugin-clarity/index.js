/**
 * eslint-plugin-clarity
 *
 * ESLint plugin for Clarity.js compiled output.
 * Works on the JavaScript files emitted by `clarity build` — the .clarity
 * source itself is not JS so ESLint cannot parse it directly.
 *
 * Usage (ESLint flat config — eslint.config.js):
 *
 *   import clarityPlugin from 'eslint-plugin-clarity';
 *
 *   export default [
 *     clarityPlugin.configs['flat/recommended'],
 *   ];
 *
 * Usage (legacy .eslintrc):
 *
 *   {
 *     "plugins": ["clarity"],
 *     "extends": ["plugin:clarity/recommended"]
 *   }
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

'use strict';

const noUnusedState         = require('./rules/no-unused-state');
const noMissingKey          = require('./rules/no-missing-key');
const validEventModifier    = require('./rules/valid-event-modifier');
const noEffectInRender      = require('./rules/no-effect-in-render');
const noAsyncEffect         = require('./rules/no-async-effect');
const noMutatingSignalGet   = require('./rules/no-mutating-signal-get');
const noConditionalLifecycle= require('./rules/no-conditional-lifecycle');
const requireEffectCleanup  = require('./rules/require-effect-cleanup');
const noStaleSignalRead     = require('./rules/no-stale-signal-read');

const VERSION = '0.4.0';

// ─── Plugin definition ────────────────────────────────────────────────────────
const plugin = {
  meta: {
    name:    'eslint-plugin-clarity',
    version: VERSION,
  },

  rules: {
    'no-unused-state':          noUnusedState,
    'no-missing-key':           noMissingKey,
    'valid-event-modifier':     validEventModifier,
    'no-effect-in-render':      noEffectInRender,
    'no-async-effect':          noAsyncEffect,
    'no-mutating-signal-get':   noMutatingSignalGet,
    'no-conditional-lifecycle': noConditionalLifecycle,
    'require-effect-cleanup':   requireEffectCleanup,
    'no-stale-signal-read':     noStaleSignalRead,
  },

  configs: {},
};

// Shared rule severities for the recommended preset.
const recommendedRules = {
  'clarity/no-unused-state':          'warn',
  'clarity/no-missing-key':           'warn',
  'clarity/valid-event-modifier':     'warn',
  'clarity/no-effect-in-render':      'error',
  'clarity/no-async-effect':          'error',
  'clarity/no-mutating-signal-get':   'error',
  'clarity/no-conditional-lifecycle': 'error',
  'clarity/require-effect-cleanup':   'warn',
  // no-stale-signal-read is opt-in (heuristic) — off in recommended.
};

// ─── Recommended config (legacy .eslintrc) ────────────────────────────────────
plugin.configs.recommended = {
  plugins: ['clarity'],
  rules: recommendedRules,
};

// ─── Flat config (ESLint v9+) ─────────────────────────────────────────────────
plugin.configs['flat/recommended'] = {
  name:    'clarity/recommended',
  plugins: { clarity: plugin },
  rules:   recommendedRules,
};

// ─── "all" config — every rule on as a warning, for strict projects ───────────
const allRules = Object.fromEntries(
  Object.keys(plugin.rules).map(name => [`clarity/${name}`, 'warn'])
);
plugin.configs.all = { plugins: ['clarity'], rules: allRules };
plugin.configs['flat/all'] = { name: 'clarity/all', plugins: { clarity: plugin }, rules: allRules };

module.exports = plugin;
