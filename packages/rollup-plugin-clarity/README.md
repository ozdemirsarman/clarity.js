# rollup-plugin-clarity

[Clarity.js](https://clarity-js.com) components in a Rollup build.

```bash
npm i -D rollup rollup-plugin-clarity
npm i @ozsarman/clarityjs
```

```js
// rollup.config.js
import clarity from 'rollup-plugin-clarity';

export default {
  input: 'src/main.js',
  output: { dir: 'dist', format: 'es' },
  plugins: [clarity()],
};
```

That is the whole setup. The plugin compiles every `.clarity` file, puts its CSS on the page,
and finds `@ozsarman/clarityjs/…` in `node_modules` by itself, so you do not need a resolve
plugin for the framework (you still need one for other packages you import).

## Options

| Option | Default | What it does |
|---|---|---|
| `css` | `'inject'` | `'inject'`: each component adds its own `<style>` when it loads. `'extract'`: all of it goes into one file that your page links. `false`: the CSS is dropped. |
| `cssFileName` | `'clarity.css'` | The file for `css: 'extract'`, inside the output folder. |
| `scanPages` | `false` | Make `virtual:clarity-pages` from a folder of pages: a table of routes and a `Routes` component. Each page becomes a chunk of its own. |
| `pagesDir` | `'pages'` | That folder, from `root`. |
| `root` | `process.cwd()` | The project folder. |
| `shaders` | `true` | `.glsl`, `.vert` and `.frag` files import as strings. |
| `types` | `false` | Also write a `.d.ts` for every component. |
| `typescript` | by the project | A component is read as TypeScript where the project has a `tsconfig.json` and `typescript` installed (Clarity.js 1.4). `false` reads every component as JavaScript; a `typescript` module is the one to read with. |
| `sourceMap` | `true` | |
| `resolve` | `true` | Find `@ozsarman/clarityjs/…` imports here. Turn it off if another plugin should. |
| `include` | `/\.clarity$/` | Which files are components. |

## One CSS file

```js
plugins: [clarity({ css: 'extract', cssFileName: 'app.css' })]
```

```html
<link rel="stylesheet" href="/app.css">
```

The file holds the styles of the components that are in the bundle, in the bundle's order.

## Pages

```js
plugins: [clarity({ scanPages: true })]
```

```js
// src/main.js
import { mount } from '@ozsarman/clarityjs/runtime';
import { Routes } from 'virtual:clarity-pages';

mount(Routes, document.getElementById('app'));
```

`pages/index.clarity` is `/`, `pages/about.clarity` is `/about`, `pages/users/[id].clarity` is
`/users/:id`. Serve `index.html` for every path (the router reads the address).

## What is tried

`scripts/check-bundlers.mjs` in the Clarity repository packs this plugin as it is published,
installs it beside Rollup 4 in a new project, builds an app with `css: 'inject'` and with
`css: 'extract'`, and uses each build in a browser. Rollup 3 is allowed by the peer range and
is not tried.

MIT
