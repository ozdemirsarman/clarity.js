/**
 * rollup-plugin-clarity — Rollup plugin for Clarity.js `.clarity` files.
 *
 * For projects using bare Rollup (not Vite). Wraps the Clarity compiler:
 * extracts <style> blocks, compiles the DSL to JS, injects scoped/global CSS.
 *
 *   // rollup.config.js
 *   import clarity from 'rollup-plugin-clarity';
 *   export default {
 *     input: 'src/main.js',
 *     plugins: [clarity({ runtimePath: '@ozsarman/clarityjs/runtime' })],
 *   };
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { compile } from '../../src/index.js';
import { extractStyles, scopeCSS } from '../../src/scoped-css.js';

function cssEpilogue(css) {
  if (!css) return '';
  return `\n;(function(){if(typeof document!=='undefined'){` +
    `var s=document.createElement('style');s.setAttribute('data-clarity','');` +
    `s.textContent=${JSON.stringify(css)};document.head.appendChild(s);}})();\n`;
}

/**
 * @param {object} [options]
 * @param {string} [options.runtimePath='@ozsarman/clarityjs/runtime']
 * @param {string} [options.routerPath='@ozsarman/clarityjs/router']
 * @param {RegExp} [options.include=/\.clarity$/]
 * @returns {import('rollup').Plugin}
 */
export default function clarity(options = {}) {
  const {
    runtimePath = '@ozsarman/clarityjs/runtime',
    routerPath  = '@ozsarman/clarityjs/router',
    include     = /\.clarity$/,
  } = options;

  return {
    name: 'clarity',

    transform(code, id) {
      if (!include.test(id)) return null;
      const { scoped, global: globalCSS, scopeId, source } = extractStyles(code, id);
      let result;
      try {
        result = compile(source, { filename: id, runtimePath, routerPath, sourceMap: true, scopeId: scoped.trim() ? scopeId : undefined });
      } catch (err) {
        this.error({
          message: err.message,
          id,
          loc: err.line ? { line: err.line, column: err.col ?? 0 } : undefined,
        });
        return null;
      }
      const css = [scoped.trim() ? scopeCSS(scoped, scopeId) : '', globalCSS].filter(Boolean).join('\n');
      return {
        code: result.code + cssEpilogue(css),
        map: result.map ?? { mappings: '' },
      };
    },
  };
}
