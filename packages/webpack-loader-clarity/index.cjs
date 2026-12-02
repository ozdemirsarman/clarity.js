/**
 * webpack-loader-clarity — `.clarity` components in a webpack 5 build.
 *
 *   // webpack.config.js
 *   module.exports = {
 *     module: { rules: [{ test: /\.clarity$/, loader: 'webpack-loader-clarity' }] },
 *   };
 *
 * Options: css 'inject' (default: each component adds its own <style>), 'import' (the CSS goes
 * through your own `.css` rules: css-loader, MiniCssExtractPlugin, …) or false; types (also emit
 * a .d.ts); typescript (a `typescript` module to read components with, or false for JavaScript;
 * by default the project decides: TypeScript where it has a tsconfig.json and `typescript`);
 * sourceMap; runtimePath; routerPath.
 *
 * webpack loads a loader with require(). The compiler is an ES module, so it is imported the
 * first time a file needs it. All of the work is the framework's own
 * (`@ozsarman/clarityjs/bundler`): this file only tells webpack about it.
 */
'use strict';

const path = require('node:path');

let core = null;
const load = () => (core ??= import('@ozsarman/clarityjs/bundler'));
const CSS_LOADER = require.resolve('./css.cjs');

module.exports = function clarityLoader(source) {
  const done = this.async(), file = this.resourcePath;
  const options = (typeof this.getOptions === 'function' ? this.getOptions() : this.query) || {};
  const { runtimePath, routerPath, css = 'inject', types = false, typescript } = options;
  const sourceMap = options.sourceMap ?? this.sourceMap ?? false;
  if (css !== 'inject' && css !== 'import' && css !== false) return done(new Error(`webpack-loader-clarity: css must be 'inject', 'import' or false, not ${JSON.stringify(css)}`));
  load().then(({ transformComponent, injectCss }) => {
    let made;
    try {
      made = transformComponent(source, file, { runtimePath, routerPath, sourceMap, types, typescript });
    } catch (err) {
      const shown = new Error(err.frame ? `${err.message}\n${err.frame}` : err.message);
      shown.name = 'ClarityError'; shown.hideStack = true;
      if (err.line) shown.loc = { line: err.line, column: err.col ?? 0 };
      return done(shown);
    }
    let code = made.code;
    // 'import': the component's CSS becomes a module of its own, named `<file>.css`, so the rules you wrote for .css files take it from here
    if (made.css && css === 'import') code += `\nimport ${JSON.stringify(`${file}.css!=!${CSS_LOADER}!${file}?clarity-style`)};\n`;
    else if (css === 'inject') code += injectCss(made.css, made.scopeKey ?? file);
    if (types && made.dts) this.emitFile(path.relative(this.rootContext, file).replace(/\\/g, '/').replace(/^(\.\.\/)+/, '') + '.d.ts', made.dts);
    done(null, code, sourceMap ? made.map ?? undefined : undefined);
  }, done);
};
