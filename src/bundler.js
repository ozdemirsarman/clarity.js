/**
 * Clarity.js for any bundler.
 *
 * What a bundler plugin needs, in one place: turn a `.clarity` file into a module, hand over its
 * CSS, list a folder of pages as routes, wrap a shader file, find the framework's own entry
 * files. The Vite plugin, `rollup-plugin-clarity` and `webpack-loader-clarity` are thin shells
 * round these; a plugin for another bundler is the same shell again.
 *
 *   import { transformComponent, injectCss } from '@ozsarman/clarityjs/bundler';
 *   const { code, map, css } = transformComponent(source, '/abs/Button.clarity');
 *   return code + injectCss(css, '/abs/Button.clarity');
 *
 * Node only (it reads the disk for pages). Nothing here ends up in a page.
 */

import { compile } from './index.js';
import { extractStyles, scopeCSS, cssModules, hashId } from './scoped-css.js';
import { filePathToRoutePattern, routeScore } from './pages-router.js';
import { relative, join, basename, dirname, isAbsolute, resolve as resolvePath } from 'node:path';
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { typescriptFor } from './ts-find.js';
export { typescriptFor, typescriptProject, forgetTypescriptProjects } from './ts-find.js';        // what a tool reads a component with (1.4)

/** The module a page folder is imported as: `import Routes from 'virtual:clarity-pages'`. */
export const VIRTUAL_PAGES_ID = 'virtual:clarity-pages';
/** Files that are shader source: imported, they are a string. */
export const SHADER_FILE = /\.(glsl|vert|frag)$/;

const NAME = '@ozsarman/clarityjs';

/**
 * One `.clarity` file → one JavaScript module.
 *
 * @param {string} source   the file as written, `<style>` blocks and all
 * @param {string} id       its absolute path (it names the component in errors and scopes its CSS)
 * @param {object} [options]
 * @param {string}  [options.runtimePath]  what the module imports the runtime from
 * @param {string}  [options.routerPath]   what it imports the router from
 * @param {boolean} [options.sourceMap]    also return a source map
 * @param {boolean} [options.hmr]          compile for hot replacement (Vite's dev server)
 * @param {boolean} [options.types]        also return a `.d.ts`
 * @param {string} [options.root]        the project's root (Vite's); left out, the nearest folder above the
 *                                         file with a package.json. Scoped class names are made from the
 *                                         file's path from there, so a build is the same on every machine (1.11)
 * @param {object|false} [options.typescript]  the `typescript` module to read the file with, or `false` for
 *                                         "it is JavaScript". Left out, it goes by the file's project: a
 *                                         tsconfig.json at or above it, with `typescript` installed (1.4)
 * @param {boolean} [options.partNames]  stamp each element with its part name (data-part), for an export build
 * @returns {{ code: string, map: object|null, css: string, styles: Record<string,string>|null, dts: string|null, scopeId: string, scopeKey: string }}
 *   code: the module (with `export const styles` when the file has `<style module>`).
 *   css: everything from its `<style>` blocks, scoped and ready for a page; '' when it has none.
 *   Throws what the compiler throws: an Error with `line`, `col` and `frame`.
 */
export function transformComponent(source, id, { runtimePath = NAME + '/runtime', routerPath = NAME + '/router', sourceMap = false, hmr = false, types = false, typescript, root, serverComponents, partNames = false } = {}) {
  const ts = typescriptFor(id, typescript);
  const scopeKey = projectPath(id, root);
  const { scoped, global: globalCSS, module: moduleCSS, scopeId, source: script } = extractStyles(source, id, { typescript: ts, scopeKey });
  const hasScoped = !!scoped.trim();
  const result = compile(script, { filename: id, scopeKey, runtimePath, routerPath, sourceMap, hmr, types, typescript: ts, scopeId: hasScoped ? scopeId : undefined, serverComponents, partNames });
  let code = result.code, styles = null, moduleOut = '';
  if (moduleCSS.trim()) {
    const made = cssModules(moduleCSS, scopeId);
    moduleOut = made.css; styles = made.classMap;
    code += `\nexport const styles = ${JSON.stringify(styles)};\n`;
  }
  const css = [globalCSS.trim(), hasScoped ? scopeCSS(scoped, scopeId) : '', moduleOut].filter(Boolean).join('\n');
  return { code, map: result.map ?? null, css, styles, dts: result.dts ?? null, scopeId, scopeKey };
}

const _roots = new Map();
/**
 * A file's path from its project's root, with forward slashes: what scoped class names and style
 * keys are made from, so the same project gives the same build on any machine and in any folder
 * (1.11). The root is `root` when given (Vite's), otherwise the nearest folder above the file that
 * has a package.json. A path that is not absolute (a virtual module) is returned as it is.
 * @param {string} id      the file
 * @param {string} [root]  the project's root, when the tool knows it
 * @returns {string}
 */
export function projectPath(id, root) {
  const file = String(id).split('?')[0];
  if (!isAbsolute(file)) return file.replace(/\\/g, '/');
  let base = root ? resolvePath(root) : null;
  if (!base) {
    const start = dirname(file);
    if (_roots.has(start)) base = _roots.get(start);
    else {
      let dir = start;
      for (;;) {
        if (existsSync(join(dir, 'package.json'))) { base = dir; break; }
        const up = dirname(dir);
        if (up === dir) { base = start; break; }
        dir = up;
      }
      _roots.set(start, base);
    }
  }
  return relative(base, file).replace(/\\/g, '/');
}

/**
 * JavaScript that puts a component's CSS on the page: append it to the module when the bundler has
 * no CSS pipeline of its own (or you do not want one). One `<style data-clarity="…">` per file:
 * a module that runs twice, or is replaced while you work, rewrites its own tag and adds no second.
 * Does nothing where there is no document (a server render).
 * @returns {string} '' when there is no CSS
 */
export function injectCss(css, id = '') {
  if (!css) return '';
  const key = hashId(id || css);
  return `\n;(function(){if(typeof document==='undefined')return;var k=${JSON.stringify(key)},s=document.querySelector('style[data-clarity="'+k+'"]');` +
    // (with the page's nonce, so a strict Content-Security-Policy lets it through)
    `if(!s){s=document.createElement('style');s.setAttribute('data-clarity',k);var m=document.querySelector('meta[property="csp-nonce"],script[nonce]');if(m)s.nonce=m.nonce||m.getAttribute('content')||'';document.head.appendChild(s);}s.textContent=${JSON.stringify(css)};})();\n`;   // csp-ok
}

/** A shader file as a module: its text is the default export. */
export const shaderModule = (source) => `export default ${JSON.stringify(source)};\n`;

/**
 * The shader texts a module marks with a glsl comment before a template (/* glsl *\/`…`), piece by piece:
 * [[text, line], …], one for every stretch between the `${ … }` of a template, with the line of
 * the file it begins on. A tool that is told "line 14 of the fragment shader" finds the file and
 * the line from these (clarity gpu-check). A piece with a backslash in it is left out: what the
 * page holds of it is not what the file says, letter for letter.
 */
export function markedShaders(source) {
  const parts = [], MARK = /\/\*\s*glsl\s*\*\/\s*`/g;
  for (let m; (m = MARK.exec(source));) {
    let i = MARK.lastIndex, start = i;
    const keep = (end) => { const text = source.slice(start, end); if (text.trim() && !text.includes('\\')) parts.push([text, source.slice(0, start).split('\n').length]); };
    while (i < source.length) {
      const ch = source[i];
      if (ch === '\\') { i += 2; continue; }
      if (ch === '`') { keep(i); i++; break; }
      if (ch === '$' && source[i + 1] === '{') {
        keep(i);
        let depth = 1; i += 2;                           // over the expression: braces balance, and what is quoted inside is stepped over
        while (i < source.length && depth) {
          const c = source[i];
          if (c === '{') depth++; else if (c === '}') depth--;
          else if (c === '"' || c === "'" || c === '`') { i++; while (i < source.length && source[i] !== c) { if (source[i] === '\\') i++; i++; } }
          i++;
        }
        start = i; continue;
      }
      i++;
    }
    MARK.lastIndex = i;
  }
  return parts;
}

// ─── pages: a folder of files is a table of routes ────────────────────────────

const PAGE_SPECIAL_BASENAMES = new Set(['loading', 'error', 'not-found', '_layout']);

/** Is this file in a pages folder something other than a route (loading, error, not-found, _anything)? */
export function isSpecialPageFile(file) {
  const base = basename(file).replace(/\.(clarity|jsx?|mjs|tsx?)$/i, '');
  return PAGE_SPECIAL_BASENAMES.has(base) || base.startsWith('_');
}

function findConvention(pagesAbs, name) {
  for (const ext of ['clarity', 'js', 'mjs', 'ts', 'tsx', 'jsx']) {
    const p = join(pagesAbs, `${name}.${ext}`);
    if (existsSync(p)) return p;
  }
  return null;
}

/** Every page file under a folder (`.clarity`, `.js`, `.mjs`), folders beginning with `_` left out. → absolute paths */
export function pageFiles(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('_')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) pageFiles(full, files);
    else if (/\.(js|mjs|clarity)$/.test(entry)) files.push(full);
  }
  return files;
}

/**
 * The source of the pages module for a folder: a table of routes, each loaded when it is first
 * visited (so each becomes its own chunk), and a `Routes` component ready to mount.
 * `loading`, `error` and `not-found` files at the top of the folder are wired in.
 * @param {string} pagesAbs  the folder, absolute
 * @param {string} [pagesRouterPath]  what the module imports `createPagesRouter` from
 * @returns {string}
 */
export function pagesModule(pagesAbs, pagesRouterPath = NAME + '/pages-router') {
  if (!existsSync(pagesAbs)) {
    return `import { createPagesRouter } from '${pagesRouterPath}';\n` +
      `export const routes = [];\n` +
      `export const Routes = createPagesRouter({ routes });\n` +
      `export default Routes;\n`;
  }
  const entries = pageFiles(pagesAbs).filter((f) => !isSpecialPageFile(f))
    .map((file) => ({ file, rel: relative(pagesAbs, file).replace(/\\/g, '/') }))
    .map((e) => ({ ...e, pattern: filePathToRoutePattern(e.rel) }))
    .sort((a, b) => routeScore(b.pattern) - routeScore(a.pattern));           // the most specific first
  const routeLines = entries.map((e) =>
    `  { pattern: ${JSON.stringify(e.pattern)}, file: ${JSON.stringify(e.rel)}, ` +
    `load: () => import(${JSON.stringify(e.file)}) },`).join('\n');
  const imports = [`import { createPagesRouter } from '${pagesRouterPath}';`], opts = ['routes'];
  for (const [file, local, key] of [['loading', '_Loading', 'loading'], ['error', '_Error', 'error'], ['not-found', '_NotFound', 'notFound']]) {
    const found = findConvention(pagesAbs, file);
    if (found) { imports.push(`import ${local} from ${JSON.stringify(found)};`); opts.push(`${key}: ${local}`); }
  }
  return [
    '// Generated by Clarity.js from the pages folder — do not edit.',
    ...imports,
    '',
    'export const routes = [',
    routeLines,
    '];',
    '',
    `export const Routes = createPagesRouter({ ${opts.join(', ')} });`,
    'export default Routes;',
    '',
  ].join('\n');
}

// ─── the framework's own files ────────────────────────────────────────────────

let exportsMap = null;
/**
 * Where an import of the framework lives on disk: `@ozsarman/clarityjs/runtime` → `/…/src/runtime.js`.
 * For a bundler that does not look in node_modules by itself (Rollup without a resolve plugin).
 * @param {string} spec
 * @param {string[]} [conditions]  tried in this order (a page wants the browser's entry first)
 * @returns {string|null} null for anything that is not this package, or not one of its entries
 */
export function resolveEntry(spec, conditions = ['browser', 'import', 'default']) {
  if (spec !== NAME && !spec.startsWith(NAME + '/')) return null;
  exportsMap ??= JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).exports;
  const entry = exportsMap[spec === NAME ? '.' : '.' + spec.slice(NAME.length)];
  if (!entry) return null;
  const target = typeof entry === 'string' ? entry : conditions.map((c) => entry[c]).find((v) => typeof v === 'string');
  return target ? fileURLToPath(new URL('../' + target.replace(/^\.\//, ''), import.meta.url)) : null;
}
