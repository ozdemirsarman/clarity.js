# webpack-loader-clarity

Webpack loader for [Clarity.js](https://clarity-js.com) `.clarity` files — bring the
AI permission-aware framework to legacy / Create React App / existing Webpack projects.

```bash
npm i -D webpack-loader-clarity @ozsarman/clarityjs
```

```js
// webpack.config.js
module.exports = {
  module: {
    rules: [
      {
        test: /\.clarity$/,
        use: [{
          loader: 'webpack-loader-clarity',
          options: {
            runtimePath: '@ozsarman/clarityjs/runtime', // default
            sourceMap: true,
          },
        }],
      },
    ],
  },
  resolve: { extensions: ['.js', '.clarity'] },
};
```

The loader extracts `<style>` blocks, compiles the `.clarity` DSL to JavaScript, and
injects scoped/global CSS at runtime (no extra CSS pipeline required). For full CSS
Modules support, compose with `css-loader` downstream.
