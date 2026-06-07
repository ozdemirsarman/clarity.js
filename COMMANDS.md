# CLI Reference

The `clarity` CLI compiles and checks `.clarity` files from the command line.

```
clarity <command> [target]
```

---

## Commands

### `clarity dev [directory] [--port N] [--open]`

Starts the Clarity development server with live reload.

```bash
clarity dev                       # serve cwd on port 3000
clarity dev ./my-app              # serve ./my-app
clarity dev ./my-app --port 8080  # custom port
clarity dev --open                # open browser automatically
```

Features:
- Compiles `.clarity` files on-the-fly as JavaScript responses
- Serves `clarity-runtime.js` and `clarity-router.js` automatically
- Watches `.clarity`, `.css`, `.html` for changes → live reload via SSE
- Injects a tiny reconnecting client script into HTML responses
- No bundler required

---

### `clarity build <file | directory>`

Compiles one `.clarity` file or all `.clarity` files in a directory to `.js`.

```bash
clarity build Counter.clarity
# → emits Counter.js

clarity build src/
# → emits src/*.js for every .clarity file in src/
```

Output file is placed next to the source with the same name and `.js` extension.

---

### `clarity check <file>`

Type-checks and lints a `.clarity` file without emitting output.
Reports parse errors, unknown identifiers, and structural issues.

```bash
clarity check src/App.clarity
# → ✓ No errors found
# → ℹ 42 tokens, 3 component(s)
# →   App — 2 state, 1 effects, render: yes
# →   Counter — 1 state, 0 effects, render: yes
```

---

### `clarity types <file>`

Generates a TypeScript `.d.ts` declaration file alongside the source.

```bash
clarity types src/UserCard.clarity
# → emits src/UserCard.d.ts
```

The generated file contains:
- Props interfaces (one per component with typed params)
- `declare function ComponentName(props?: PropsType): HTMLElement`
- Internals interface with `Signal<T>` and `Computed<T>` typed state
- JSDoc comments with `@ai:readable`, `@ai:actionable`, `@ai:forbidden` annotations

---

### `clarity ast <file>`

Prints the parsed AST as JSON. Useful for debugging the compiler.

```bash
clarity ast Counter.clarity
# → { "type": "Program", "components": [...] }
```

---

### `clarity demo`

Compiles a built-in Counter example and prints both source and output. A quick sanity check that the compiler is working.

```bash
clarity demo
```

---

### `clarity help`

Prints usage information.

```bash
clarity help
clarity --help
clarity -h
```

---

## Compiler API (from JavaScript/TypeScript)

You can also call the compiler programmatically:

```js
import { compile, tokenize, parse } from '@ozsarman/clarityjs';

const src = `
component Counter() {
  state count = 0
  render { <div>{ count }</div> }
}`;

// Compile to JavaScript
const { code, map, dts } = compile(src, {
  filename:   'Counter.clarity',   // for source maps and error messages
  runtimePath: './clarity-runtime.js',
  sourceMap:   true,               // emit V3 inline source map
  types:       true,               // emit TypeScript .d.ts string
});

console.log(code);  // generated JS
console.log(dts);   // TypeScript declarations

// Just tokenize
const tokens = tokenize(src);

// Just parse
const ast = parse(tokens, src);
```

### `compile(source, options)` options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `filename` | `string` | `'<anonymous>'` | Used in error messages and source maps |
| `runtimePath` | `string` | `'./clarity-runtime.js'` | Import path emitted in generated JS |
| `sourceMap` | `boolean` | `false` | Embed a V3 source map as a data URL comment |
| `types` | `boolean` | `false` | Generate TypeScript declarations |

### Return value

| Field | Type | Description |
|-------|------|-------------|
| `code` | `string` | Generated JavaScript |
| `map` | `object \| null` | V3 source map object (when `sourceMap: true`) |
| `dts` | `string` | TypeScript declarations (when `types: true`) |
| `ast` | `object` | Full AST (always available, useful for tooling) |
| `tokens` | `array` | Token stream (always available) |
