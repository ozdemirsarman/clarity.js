/**
 * A folder of pages as a table of routes, for webpack: `import { Routes } from 'virtual:clarity-pages'`.
 *
 *   const ClarityPages = require('webpack-loader-clarity/plugin');
 *   plugins: [new ClarityPages({ pagesDir: 'pages' })]
 *
 * The table is written to node_modules/.cache/clarity/pages.js and the import is pointed at it;
 * every page is loaded when it is first visited, so each becomes its own chunk. In watch mode a
 * page added or removed rebuilds the table.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const NAME = 'ClarityPages', VIRTUAL = 'virtual:clarity-pages';
let core = null;
const load = () => (core ??= import('@ozsarman/clarityjs/bundler'));

class ClarityPages {
  /** @param {{ pagesDir?: string, pagesRouterPath?: string }} [options] */
  constructor({ pagesDir = 'pages', pagesRouterPath } = {}) { this.pagesDir = pagesDir; this.pagesRouterPath = pagesRouterPath; }

  apply(compiler) {
    const dir = path.resolve(compiler.context, this.pagesDir);
    const out = path.join(compiler.context, 'node_modules', '.cache', 'clarity', 'pages.js');
    const write = async () => {
      const text = (await load()).pagesModule(dir, this.pagesRouterPath);
      if (fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text) return;          // untouched: webpack does not rebuild it
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, text);
    };
    compiler.hooks.beforeRun.tapPromise(NAME, write);
    compiler.hooks.watchRun.tapPromise(NAME, write);
    compiler.hooks.normalModuleFactory.tap(NAME, (factory) => factory.hooks.beforeResolve.tap(NAME, (data) => { if (data.request === VIRTUAL) data.request = out; }));
    compiler.hooks.afterCompile.tap(NAME, (compilation) => { compilation.contextDependencies.add(dir); });
  }
}

module.exports = ClarityPages;
module.exports.default = ClarityPages;
