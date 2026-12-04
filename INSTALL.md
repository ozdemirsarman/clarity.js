# Installation Guide

## Requirements

- Node.js 18 or higher
- npm 7 or higher (for workspaces support if needed)

---

## Option 1: npm (recommended)

```bash
npm install @ozsarman/clarityjs
```

For the CLI tool globally:

```bash
npm install -g @ozsarman/clarityjs
clarity --help
```

---

## Option 2: From source

```bash
git clone https://github.com/ozdemirsarman/clarity.js.git
cd clarity-js
# No npm install needed — zero runtime dependencies
node src/cli.js demo
```

---

## Vite Integration

1. Install the package:

```bash
npm install @ozsarman/clarityjs
```

2. Add the plugin to `vite.config.js`:

```js
import { defineConfig } from 'vite';
import clarityPlugin from '@ozsarman/clarityjs/vite';

export default defineConfig({
  plugins: [clarityPlugin()],
});
```

3. Import `.clarity` files directly in your JavaScript:

```js
// main.js
import { mount } from '@ozsarman/clarityjs/runtime';
import Counter from './Counter.clarity';

mount(Counter, document.getElementById('app'));
```

### Plugin options

```js
clarityPlugin({
  runtimePath: '@ozsarman/clarityjs/runtime',  // default — what the compiled JS imports from
  sourceMap:   true,                  // emit source maps (default: follows Vite mode)
  verbose:     false,                 // log compile times
})
```

---

## VS Code Extension

The VS Code extension provides syntax highlighting, bracket matching, and code snippets for `.clarity` files.

### Install from VSIX

1. Open the `packages/vscode-clarity/` folder in this repository.
2. Package it with `vsce`:
   ```bash
   cd packages/vscode-clarity
   npm install -g @vscode/vsce
   vsce package
   ```
3. In VS Code: **Extensions** → `...` → **Install from VSIX** → select the generated `.vsix`.

### Install without packaging (dev mode)

1. Copy the `packages/vscode-clarity/` folder into `~/.vscode/extensions/clarity-js/`
2. Restart VS Code.
3. Open any `.clarity` file — syntax highlighting should activate immediately.

---

## TypeScript Support

The package ships with `types/index.d.ts`. If you're using TypeScript you get auto-complete for the compiler API and runtime immediately.

For your compiled components, generate `.d.ts` files with:

```bash
clarity types src/MyComponent.clarity
# → emits src/MyComponent.d.ts
```

Or in `vite.config.js`, set `types: true` in the plugin options to auto-generate types on every build.

---

## Verifying the install

```bash
# Run the test suite
npm test

# Run the CLI demo (compiles a Counter component and prints the output)
clarity demo

# Compile the bundled examples
clarity build examples/
```

All 36 tests should pass with a green output.
