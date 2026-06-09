# rollup-plugin-clarity

Rollup plugin for [Clarity.js](https://clarity-js.com) `.clarity` files — for projects
using bare Rollup (if you're on Vite, use the built-in plugin instead).

```bash
npm i -D rollup-plugin-clarity @ozsarman/clarityjs
```

```js
// rollup.config.js
import clarity from 'rollup-plugin-clarity';

export default {
  input: 'src/main.js',
  output: { dir: 'dist', format: 'es' },
  plugins: [
    clarity({
      runtimePath: '@ozsarman/clarityjs/runtime', // default
    }),
  ],
};
```

The plugin extracts `<style>` blocks, compiles the `.clarity` DSL to JavaScript with
source maps, and injects scoped/global CSS at runtime.
