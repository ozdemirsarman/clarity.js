/**
 * rollup-plugin-clarity — `.clarity` components in a Rollup build.
 *
 *   // rollup.config.js
 *   import clarity from 'rollup-plugin-clarity';
 *   export default {
 *     input: 'src/main.js',
 *     output: { dir: 'dist', format: 'es' },
 *     plugins: [clarity()],
 *   };
 *
 * It compiles each `.clarity` file, puts its CSS on the page (or into one file), finds the
 * framework's own modules without a resolve plugin, turns shader files into strings and can
 * make a table of routes from a folder of pages. All of the work is the framework's own
 * (`@ozsarman/clarityjs/bundler`): this file only tells Rollup about it.
 */

import { transformComponent, injectCss, pagesModule, shaderModule, resolveEntry, VIRTUAL_PAGES_ID, SHADER_FILE } from '@ozsarman/clarityjs/bundler';
import { resolve, relative } from 'node:path';

const RESOLVED_PAGES = '\0' + VIRTUAL_PAGES_ID;

/**
 * @param {object} [options]
 * @param {'inject'|'extract'|false} [options.css='inject']  'inject': each component adds its own `<style>` when it loads.
 *   'extract': all of it goes into one file (`cssFileName`), which your page links. false: the CSS is dropped.
 * @param {string}  [options.cssFileName='clarity.css']  the file for 'extract', inside the output folder
 * @param {boolean} [options.sourceMap=true]
 * @param {boolean} [options.types=false]      also write a `.d.ts` for every component
 * @param {object|false} [options.typescript]  read components as TypeScript with this `typescript` module, or `false` for JavaScript
 *                                             (default: by the project, where it has a tsconfig.json and `typescript`)
 * @param {boolean} [options.shaders=true]     `.glsl`, `.vert` and `.frag` files import as strings
 * @param {boolean} [options.scanPages=false]  make `virtual:clarity-pages` from the pages folder
 * @param {string}  [options.pagesDir='pages'] that folder, from `root`
 * @param {string}  [options.root=process.cwd()]
 * @param {boolean} [options.resolve=true]     find `@ozsarman/clarityjs/…` imports here (no resolve plugin needed for them)
 * @param {RegExp}  [options.include=/\.clarity$/]
 * @param {string}  [options.runtimePath]  @param {string} [options.routerPath]  @param {string} [options.pagesRouterPath]
 * @returns {import('rollup').Plugin}
 */
export default function clarity(options = {}) {
  const { runtimePath, routerPath, pagesRouterPath, include = /\.clarity$/, css = 'inject', cssFileName = 'clarity.css', sourceMap = true,
    types = false, typescript, shaders = true, scanPages = false, pagesDir = 'pages', root = process.cwd(), resolve: findFramework = true } = options;
  if (css !== 'inject' && css !== 'extract' && css !== false) throw new Error(`rollup-plugin-clarity: css must be 'inject', 'extract' or false, not ${JSON.stringify(css)}`);
  const pagesAbs = resolve(root, pagesDir), sheets = new Map(), declarations = new Map();

  return {
    name: 'clarity',

    resolveId(id) {
      if (scanPages && id === VIRTUAL_PAGES_ID) return RESOLVED_PAGES;
      return findFramework ? resolveEntry(id) : null;
    },

    load(id) {
      if (id !== RESOLVED_PAGES) return null;
      this.addWatchFile(pagesAbs);                       // a page added or removed rebuilds the table (rollup --watch)
      return pagesModule(pagesAbs, pagesRouterPath);
    },

    transform(code, id) {
      const file = id.split('?')[0];
      if (shaders && SHADER_FILE.test(file)) return { code: shaderModule(code), map: { mappings: '' } };
      if (!include.test(file)) return null;
      let made;
      try {
        made = transformComponent(code, file, { runtimePath, routerPath, sourceMap, types, typescript });
      } catch (err) {
        this.error({ message: err.message, id: file, frame: err.frame ?? undefined, loc: err.line ? { file, line: err.line, column: err.col ?? 0 } : undefined });
      }
      if (made.css && css === 'extract') sheets.set(file, made.css); else sheets.delete(file);
      if (types && made.dts) declarations.set(file, made.dts);
      return { code: made.code + (css === 'inject' ? injectCss(made.css, made.scopeKey ?? file) : ''), map: made.map ?? { mappings: '' } };
    },

    generateBundle(_, bundle) {
      if (css === 'extract') {
        // only what is in the bundle, in the order the modules are in it
        const order = [];
        for (const chunk of Object.values(bundle)) if (chunk.type === 'chunk') for (const id of Object.keys(chunk.modules)) { const file = id.split('?')[0]; if (sheets.has(file) && !order.includes(file)) order.push(file); }
        if (order.length) this.emitFile({ type: 'asset', fileName: cssFileName, source: order.map((file) => sheets.get(file)).join('\n') + '\n' });
      }
      if (types) for (const [file, dts] of declarations) this.emitFile({ type: 'asset', fileName: relative(root, file).replace(/\\/g, '/').replace(/^(\.\.\/)+/, '') + '.d.ts', source: dts });
    },
  };
}
