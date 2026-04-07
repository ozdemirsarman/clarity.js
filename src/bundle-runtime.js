/**
 * Bundles clarity-runtime.js into a browser-ready IIFE
 * Output: dist/clarity-runtime.browser.js
 * Usage: <script src="clarity-runtime.browser.js"></script>
 *        window.ClarityRuntime.signal(0) etc.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const runtimeSrc = readFileSync('./src/runtime.js', 'utf8');

// Strip ES module exports — convert to IIFE
const iife = `
// Clarity.js Runtime v0.0.1 — Browser Build
// AI-Native UI Framework by Claude (Anthropic)
(function(global) {
  'use strict';

${runtimeSrc
  .replace(/^export function /gm, 'function ')
  .replace(/^export const /gm, 'const ')
  .replace(/^export \{[^}]+\};?/gm, '')
}

  // Expose to global scope
  global.ClarityRuntime = {
    signal, effect, computed, batch, mount, h, appendChild, when, list, __dev__
  };

})(typeof window !== 'undefined' ? window : globalThis);
`.trim();

mkdirSync('./dist', { recursive: true });
writeFileSync('./dist/clarity-runtime.browser.js', iife, 'utf8');
console.log('✓ dist/clarity-runtime.browser.js written');
