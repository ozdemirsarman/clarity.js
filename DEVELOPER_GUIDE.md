# Developer Guide

This guide covers the Clarity.js compiler internals and how to contribute.

---

## Architecture Overview

```
.clarity source
      │
      ▼
  src/lexer.js      — Tokenizer: source text → Token[]
      │
      ▼
  src/parser.js     — Pratt parser: Token[] → AST
      │
      ▼
  src/codegen.js    — Code generator: AST → JavaScript
      │
      ▼
  src/sourcemap.js  — Source map builder: annotated JS → clean JS + V3 map
      │
  src/typegen.js    — Type generator: AST → TypeScript .d.ts

  src/runtime.js    — Runtime: signal(), effect(), computed(), h(), mount()
  src/index.js      — Public API: compile(), tokenize(), parse()
  src/cli.js        — CLI: build, check, types, ast, demo
  src/vite-plugin.js — Vite integration
```

---

## Lexer (`src/lexer.js`)

The `Lexer` class converts a `.clarity` source string into a flat `Token[]` array.

Every token has: `{ type, value, line, col }`.

Token types are enumerated in the `T` object. Adding a new keyword:
1. Add `NEW_KW: 'NEW_KW'` to `T`
2. Add `['newKeyword', T.NEW_KW]` to the `KEYWORDS` Map

The lexer handles:
- Unicode identifiers (Turkish, Greek, Cyrillic, etc.)
- JSX open/close tags (`<div`, `</div>`, `/>`)
- Template literals with `${...}` interpolation (raw content preserved as `T.TEMPLATE`)
- Multi-character operators (`===`, `!==`, `++`, `--`, `+=`, etc.)
- Single-line and multi-line comments (skipped)
- Newlines (emitted as significant tokens; filtered by the parser)

---

## Parser (`src/parser.js`)

The `Parser` uses Pratt-style precedence climbing (expression parsing) plus recursive descent (statement/declaration parsing).

### Expression precedence (low to high)

1. Comma (`a, b`) → `CommaExpr`
2. Ternary (`a ? b : c`) → `TernaryExpr`
3. Or (`||`) → `BinaryExpr`
4. And (`&&`) → `BinaryExpr`
5. Equality (`===`, `!==`, etc.) → `BinaryExpr`
6. Comparison (`<`, `>`, etc.) → `BinaryExpr`
7. Addition/subtraction → `BinaryExpr`
8. Multiplication/division → `BinaryExpr`
9. Unary (`!`, `-`, prefix `++`) → `UnaryExpr` / `UpdateExpr`
10. Postfix (`++`, `--`, `=`, `+=`, call, member) → `UpdateExpr` / `AssignExpr` / `CallExpr` / `MemberExpr`
11. Primary (literal, ident, grouping, array, object, template) → leaves

### AST node factories

All factories are in the `node` object at the top of `parser.js`. Every factory returns a plain object `{ type, ...fields, loc }`.

### Key rule: `_parseTernary` vs `_parseExpr`

Assignment RHS must use `_parseTernary` (not `_parseExpr`) to prevent comma from being consumed. This is the reason `a = x, b = y` parses as two separate assignments in an event handler, not one assignment with a comma expression as the value.

---

## Code Generator (`src/codegen.js`)

The `CodeGenerator` class walks the AST and emits JavaScript strings.

### Key instance variables

| Variable | Purpose |
|----------|---------|
| `_currentSignals` | Signal names in the current component (state + computed). Used to decide when to emit `.get()`. |
| `_currentParams` | Component param names. Used for duck-typing reactive props. |
| `_usedRuntime` | Set of runtime functions used. Controls the import statement. |
| `_indent` | Current indentation depth. |

### Signal read vs write context

The generator has two expression modes:
- `_genExpr(node)` — neutral mode, emits identifiers as-is (for passing signals by reference)
- `_genExprRead(node, signals, params)` — read mode, emits `name.get()` for signals and `(name?._type === 'signal' ? name.get() : name)` for params

The `_exprReadsSignals(expr, signals, params)` helper returns `true` if the expression needs a reactive wrapper.

### Effect wrapping

Every `effect(...)` call is wrapped with `_e(...)`:
```js
_e(effect(() => { ... }));
```
`_e` pushes the dispose function to `_disposes[]`. On unmount, `_disposes.forEach(d => d())` cleans up all subscriptions.

### Source map markers

The codegen inserts `//@ SM:N` comments before key lines to record source positions. After generation, `processSourceMarkers()` in `sourcemap.js` strips these comments while building a V3 source map.

---

## Source Map Generator (`src/sourcemap.js`)

The `processSourceMarkers(annotatedCode, options)` function:
1. Scans the generated JS for `//@ SM:N` comments (may be indented)
2. Tracks the mapping: generated line → source line `N`
3. Strips all markers from the output
4. Builds a V3 source map with VLQ-encoded segment data
5. Optionally embeds it as a base64 `//# sourceMappingURL=data:...` comment

VLQ encoding is implemented from scratch in `vlqEncode()` — no external dependencies.

---

## Type Generator (`src/typegen.js`)

The `TypeGenerator` class walks the AST (same AST the codegen uses) and emits TypeScript `.d.ts` content.

For each component it generates:
- A `Props` interface (if the component has params)
- A `declare function Name(props?: NameProps): HTMLElement` declaration
- A `NameInternals` interface with `Signal<T>` typed state and `Computed<T>` typed computed values
- JSDoc with `@ai:readable`, `@ai:actionable`, `@ai:forbidden` annotations

Type inference (`inferType(node)`) maps AST literal values to TypeScript primitive types.

---

## Runtime (`src/runtime.js`)

The runtime is ~550 lines of vanilla ESM. Key concepts:

- **`_currentEffect`** — the currently executing effect (global). When a signal is `.get()`, it adds `_currentEffect` to its subscriber set.
- **`_batchDepth`** — when > 0, notifications go to `_pendingEffects` instead of running immediately.
- **`_aiRegistry`** — a global `Set` of DOM elements with `__clarity_ai__` contracts. Populated by `mount()`.

### Subscription lifecycle

1. `effect(fn)` runs `fn` immediately
2. During `fn`, every `signal.get()` call adds the effect to the signal's `_subscribers`
3. When the signal changes, `_notify` calls `_run()` on each subscriber
4. Before re-running, `_cleanup(effect)` removes the effect from all its current dependencies
5. Re-running re-subscribes to whatever signals are read this time

This gives automatic, minimal subscriptions per-run without any dependency tracking configuration.

---

## Adding a new language feature

Example: adding a `memo` keyword (equivalent to `computed` but never re-computes):

1. **Lexer**: add `MEMO: 'MEMO'` to `T`, add `['memo', T.MEMO]` to `KEYWORDS`
2. **Parser**: add `memoDecl: (name, expr, loc) => ({ type: 'MemoDecl', name, expr, loc })` to `node`; handle `T.MEMO` in `_parseComponentBody`
3. **CodeGen**: handle `MemoDecl` in `_genComponent` — generate `const name = /* fixed value */`
4. **Tests**: add a test in `tests/run.js`
5. **Docs**: update `FEATURES.md`, `CHANGES.md`, `EXAMPLES.md`

---

## Running tests

```bash
npm test
# or
node --experimental-vm-modules tests/run.js
```

Tests use a zero-dependency custom runner (`test()`, `assert()`, `assertEqual()`).

All tests are in `tests/run.js`. Add new tests at the end of the relevant section.

---

## CI

GitHub Actions runs on every push/PR:

```
.github/workflows/ci.yml
```

- Tests on Node 18, 20, 22
- Builds all examples
- Runs the CLI demo
- Auto-publishes to npm on `release:` commit messages to `main` (requires `NPM_TOKEN` secret)

---

## File structure

```
clarity-js/
├── src/
│   ├── index.js          — Public API (compile, tokenize, parse, generateTypes)
│   ├── lexer.js          — Tokenizer
│   ├── parser.js         — AST builder
│   ├── codegen.js        — JavaScript emitter
│   ├── sourcemap.js      — V3 source map builder
│   ├── typegen.js        — TypeScript .d.ts generator
│   ├── runtime.js        — Reactive runtime (signal, effect, computed, mount…)
│   ├── cli.js            — CLI entry point
│   └── vite-plugin.js    — Vite integration
├── tests/
│   └── run.js            — Test suite (36 tests)
├── examples/
│   ├── counter.clarity
│   ├── todo.clarity
│   ├── usercard.clarity
│   ├── dataloader.clarity
│   └── composition.clarity
├── types/
│   └── index.d.ts        — TypeScript ambient declarations
├── vscode-extension/
│   ├── package.json
│   ├── language-configuration.json
│   └── syntaxes/clarity.tmLanguage.json
├── .github/workflows/ci.yml
├── package.json
├── README.md
├── CHANGES.md
├── ROADMAP.md
├── INSTALL.md
├── COMMANDS.md
├── FEATURES.md
├── EXAMPLES.md
├── FAQ.md
└── DEVELOPER_GUIDE.md
```
