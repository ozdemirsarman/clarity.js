# webpack-loader-clarity

[Clarity.js](https://clarity-js.com) components in a webpack 5 build.

```bash
npm i -D webpack webpack-cli webpack-loader-clarity
npm i @ozsarman/clarityjs
```

```js
// webpack.config.js
module.exports = {
  module: {
    rules: [{ test: /\.clarity$/, loader: 'webpack-loader-clarity' }],
  },
};
```

That is the whole setup: every `.clarity` file is compiled, and its CSS is added to the page
when the component loads.

## Options

| Option | Default | What it does |
|---|---|---|
| `css` | `'inject'` | `'inject'`: each component adds its own `<style>`. `'import'`: the component's CSS becomes a module named `<file>.clarity.css`, and the rules you wrote for `.css` files take it from there. `false`: the CSS is dropped. |
| `types` | `false` | Also emit a `.d.ts` for every component. |
| `typescript` | by the project | A component is read as TypeScript where the project has a `tsconfig.json` and `typescript` installed (Clarity.js 1.4). `false` reads every component as JavaScript; a `typescript` module is the one to read with. |
| `sourceMap` | webpack's `devtool` | |

## CSS through your own rules

With `css: 'import'` the styles go wherever your `.css` files go: `style-loader`, one file made
by `mini-css-extract-plugin`, PostCSS, anything.

```js
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  module: {
    rules: [
      { test: /\.clarity$/, loader: 'webpack-loader-clarity', options: { css: 'import' } },
      { test: /\.css$/, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
    ],
  },
  plugins: [new MiniCssExtractPlugin()],
};
```

## Pages

```js
const ClarityPages = require('webpack-loader-clarity/plugin');

module.exports = {
  // …
  plugins: [new ClarityPages({ pagesDir: 'pages' })],
};
```

```js
// src/main.js
import { mount } from '@ozsarman/clarityjs/runtime';
import { Routes } from 'virtual:clarity-pages';

mount(Routes, document.getElementById('app'));
```

`pages/index.clarity` is `/`, `pages/about.clarity` is `/about`, `pages/users/[id].clarity` is
`/users/:id`. Each page becomes a chunk that loads when it is first visited. Set
`output.publicPath: '/'` and serve `index.html` for every path. The table of routes is written
to `node_modules/.cache/clarity/pages.js`; in watch mode a page added or removed rebuilds it.

## Shader files

webpack has this built in:

```js
{ test: /\.(glsl|vert|frag)$/, type: 'asset/source' }
```

## What is tried

`scripts/check-bundlers.mjs` in the Clarity repository packs this loader as it is published,
installs it beside webpack 5 in a new project, builds an app with `css: 'inject'` and with
`css: 'import'` (css-loader and mini-css-extract-plugin), and uses each build in a browser.
webpack 4 is not supported. Hot replacement that keeps a component's state is Vite's alone for
now: under webpack's dev server a changed component reloads the page.

MIT
