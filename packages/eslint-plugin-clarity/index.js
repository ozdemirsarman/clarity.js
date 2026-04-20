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
 *     {
 *       files: ['**\/*.clarity.js', 'src/**\/*.js'],
 *       plugins: { clarity: clarityPlugin },
 *       rules: {
 *         ...clarityPlugin.configs.recommended.rules,
 *       },
 *     },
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

const noUnusedState      = require('./rules/no-unused-state');
const noMissingKey       = require('./rules/no-missing-key');
const validEventModifier = require('./rules/valid-event-modifier');
const noEffectInRender   = require('./rules/no-effect-in-render');

// ─── Plugin definition ────────────────────────────────────────────────────────
const plugin = {
  meta: {
    name:    'eslint-plugin-clarity',
    version: '0.3.0',
  },

  rules: {
    'no-unused-state':      noUnusedState,
    'no-missing-key':       noMissingKey,
    'valid-event-modifier': validEventModifier,
    'no-effect-in-render':  noEffectInRender,
  },

  configs: {},
};

// ─── Recommended config ───────────────────────────────────────────────────────
// Applied via  extends: ['plugin:clarity/recommended']
// or           ...clarityPlugin.configs.recommended
plugin.configs.recommended = {
  plugins: ['clarity'],
  rules: {
    'clarity/no-unused-state':      'warn',
    'clarity/no-missing-key':       'warn',
    'clarity/valid-event-modifier': 'warn',
    'clarity/no-effect-in-render':  'error',
  },
};

// ─── Flat config (ESLint v9+) ─────────────────────────────────────────────────
plugin.configs['flat/recommended'] = {
  name:    'clarity/recommended',
  plugins: { clarity: plugin },
  rules: {
    'clarity/no-unused-state':      'warn',
    'clarity/no-missing-key':       'warn',
    'clarity/valid-event-modifier': 'warn',
    'clarity/no-effect-in-render':  'error',
  },
};

module.exports = plugin;
