/**
 * webpack-loader-clarity — Webpack loader for Clarity.js `.clarity` files.
 *
 * Lets legacy / CRA / existing Webpack projects import `.clarity` components.
 * Wraps the Clarity compiler: extracts <style> blocks, compiles the DSL to JS,
 * and injects scoped/global CSS at runtime.
 *
 *   // webpack.config.js
 *   module.exports = {
 *     module: {
 *       rules: [
 *         {
 *           test: /\.clarity$/,
 *           use: [{
 *             loader: 'webpack-loader-clarity',
 *             options: { runtimePath: '@ozsarman/clarityjs/runtime' },
 *           }],
 *         },
 *       ],
 *     },
 *     resolve: { extensions: ['.js', '.clarity'] },
 *   };
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { compile } from '../../src/index.js';
import { extractStyles, scopeCSS } from '../../src/scoped-css.js';

/** Build the runtime CSS-injection epilogue (no bundler CSS pipeline assumed). */
function cssEpilogue(css) {
  if (!css) return '';
  return `\n;(function(){if(typeof document!=='undefined'){` +
    `var s=document.createElement('style');s.setAttribute('data-clarity','');` +
    `s.textContent=${JSON.stringify(css)};document.head.appendChild(s);}})();\n`;
}

/**
 * The loader. Webpack calls it with the file source as `this`-bound context.
 */
export default function clarityLoader(source) {
  const callback = this.async();
  const id = this.resourcePath || 'module.clarity';
  const options = (typeof this.getOptions === 'function' ? this.getOptions() : this.query) || {};
  const runtimePath = options.runtimePath ?? '@ozsarman/clarityjs/runtime';
  const routerPath  = options.routerPath  ?? '@ozsarman/clarityjs/router';
  const sourceMap   = options.sourceMap ?? this.sourceMap ?? false;

  try {
    const { scoped, global: globalCSS, scopeId, source: src } = extractStyles(source, id);
    const hasScoped = !!scoped.trim();
    const result = compile(src, { filename: id, runtimePath, routerPath, sourceMap, scopeId: hasScoped ? scopeId : undefined });
    const css = [hasScoped ? scopeCSS(scoped, scopeId) : '', globalCSS].filter(Boolean).join('\n');
    const code = result.code + cssEpilogue(css);
    callback(null, code, sourceMap ? (result.map ?? undefined) : undefined);
  } catch (err) {
    callback(err);
  }
}

// Receive the source as a string (default), not a Buffer.
export const raw = false;
