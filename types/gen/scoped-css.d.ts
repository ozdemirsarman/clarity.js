// Written by scripts/gen-types.mjs from src/scoped-css.js. Do not edit: edit the source and run the script.
/**
 * Generate a short, stable 6-char hex hash from a string (e.g. file path).
 * Uses a simple djb2-style hash — collision probability is negligible for
 * the number of components in a typical application.
 *
 * @param {string} str
 * @returns {string}  6-character hex string  e.g. "3f8a1b"
 */
export function hashId(str: string): string;
/**
 * Extract <style> and <style scoped> blocks from Clarity source.
 *
 * @param {string} source    - Full .clarity file source
 * @param {string} filename  - File path (used to generate the scope id)
 * @param {object} [options]
 * @param {string} [options.scopeKey] - what the scope id is made from instead of `filename`: the file's
 *   path from its project's root, so the same project builds the same class names on any machine
 * @returns {{
 *   scoped:   string,   // CSS from <style scoped> (or '')
 *   global:   string,   // CSS from <style> (or '')
 *   scopeId:  string,   // e.g. "3f8a1b"
 *   source:   string,   // source with style blocks stripped
 * }}
 */
export function extractStyles(source: string, filename?: string, options?: {
    scopeKey?: string;
}): {
    scoped: string;
    global: string;
    scopeId: string;
    source: string;
};
/**
 * Transform CSS by adding a scoped data-attribute to every selector.
 *
 * Examples:
 *   .card { ... }              → .card[data-c-3f8a1b] { ... }
 *   h1, p { ... }             → h1[data-c-3f8a1b], p[data-c-3f8a1b] { ... }
 *   .parent .child { ... }    → .parent .child[data-c-3f8a1b] { ... }
 *   :root { ... }             → :root { ... }  (left untouched)
 *   @keyframes spin { ... }   → @keyframes spin { ... }  (keyframes untouched)
 *   @media (…) { .x { } }    → @media (…) { .x[data-c-…] { } }
 *
 * @param {string} css      - Raw CSS string
 * @param {string} scopeId  - e.g. "3f8a1b"
 * @returns {string}        - Scoped CSS
 */
export function scopeCSS(css: string, scopeId: string): string;
/**
 * Scope a stylesheet so every rule only applies inside elements matching
 * `scopeSel` (e.g. "._c-Card-1a2b" or "[data-c-3f8a1b]").
 */
export function scopeStylesheet(css: any, scopeSel: any): string;
/** Scope one selector list (comma separated). */
export function scopeSelectorList(selectorList: any, scopeSel: any): string;
/**
 * Given generated JavaScript code for a component, inject the scope data
 * attribute onto the root element.
 *
 * The codegen emits something like:
 *   const _root = h('div', { class: 'card' }, [...]);
 *
 * We patch it to:
 *   const _root = h('div', { class: 'card', 'data-c-3f8a1b': '' }, [...]);
 *
 * This is called by the Vite plugin / compiler after codegen, before writing
 * the final JS output.
 *
 * @param {string} code     - Generated JS
 * @param {string} scopeId  - e.g. "3f8a1b"
 * @returns {string}        - Patched JS
 */
export function injectScopeAttr(code: string, scopeId: string): string;
/**
 * Process a `<style module>` block.
 *
 * In CSS Modules mode:
 *   - All class selectors are renamed:  .card → .card_3f8a1b
 *   - :global(.foo) opts out of renaming
 *   - :local(.foo)  opts in (always renamed, even if global mode is used)
 *   - Returns { css: transformedCSS, classMap: { card: 'card_3f8a1b' } }
 *
 * Usage:
 *   const { css, classMap } = cssModules(raw, scopeId);
 *   // classMap.card === 'card_3f8a1b'
 *   // Inject classMap as `styles` into the component props
 *
 * @param {string} css      - Raw CSS from <style module>
 * @param {string} scopeId  - Scope hash e.g. "3f8a1b"
 * @param {object} [opts]
 * @param {boolean} [opts.globalDefault=false] - If true, classes are global by default (only :local() scopes)
 * @returns {{ css: string, classMap: object }}
 */
export function cssModules(css: string, scopeId: string, { globalDefault }?: {
    globalDefault?: boolean;
}): {
    css: string;
    classMap: object;
};
/**
 * Aggregate all scoped + global CSS from multiple processed files.
 * Returns a single CSS string suitable for injection into <head>.
 *
 * @param {Array<{ scoped: string, global: string, scopeId: string }>} entries
 * @returns {string}
 */
export function collectStyles(entries: Array<{
    scoped: string;
    global: string;
    scopeId: string;
}>): string;
