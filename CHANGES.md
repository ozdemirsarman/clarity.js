# Changelog

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [0.2.0] — 2026-04-08

### Added
- **Client-side Router** (`src/router.js`) — hash-based router with named params (`:id`). Public API: `navigate(path)`, `currentPath()`, `matchRoute(pattern, path)`, `Route(…)`, `Link(…)`, `Switch(…)`. Exported from `clarity-js/router`.
- **`<Route path="/about">` JSX directive** — renders children reactively when the hash path matches the pattern. Named params injected into child context. Auto-imports router functions only when used.
- **`<Link to="/about">` JSX directive** — compiles to an `<a>` element that calls `navigate()` on click. Active link gets `clarity-link-active` class and `aria-current="page"`.
- **`<catch>` Error Boundary directive** — wraps child rendering in `try/catch`. If any child throws during render, shows the `fallback` expression instead (or a default error message). Logs via `console.error`.
- **`clarity dev` command** — zero-config development server with live reload via SSE. Serves static files, compiles `.clarity` files on-the-fly, auto-reloads the browser on file changes. Options: `--port`, `--open`.
- **`src/dev-server.js`** — Node.js HTTP dev server implementation with SSE live-reload, recursive file watching, `.clarity` on-the-fly compilation, and runtime/router self-serving.
- **Stateful HMR in Vite plugin** (`src/vite-plugin.js`) — on hot update, snapshots signal state via `__clarity_ai__.snapshot()` before unmounting, then re-mounts the new component version with the preserved state. No state loss on code changes.
- **`clarity-js/router` export path** in `package.json` exports map.
- **Router re-export** from `clarity-js` main entry (`navigate`, `currentPath`, `matchRoute`, `Route`, `Link`, `Switch`).
- 6 new tests: Router (4), Error Boundaries (2). Total: 42 tests.

### Changed
- `package.json` version bumped `0.1.0 → 0.2.0`.
- CLI banner updated to v0.2.0.
- Generated file header updated: `v0.0.1 → v0.1.0` (will be `v0.2.0` in next pass).
- `CodeGenerator` constructor now accepts `routerPath` option (default: `'./clarity-router.js'`).
- `generate()` now initialises `_usedRouter` Set; emits a router import line only when `<Route>` or `<Link>` is used.

---

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [0.1.0] — 2026-04-08

### Added
- **onMount / onCleanup lifecycle hooks** — `onMount { ... }` runs after the component is inserted into the DOM; `onCleanup { ... }` runs on unmount.
- **children prop + `<slot />`** — components can accept children via the `children` prop and render them with `<slot />`.
- **V3 Source Maps** — inline source maps generated when compiling with `--source-map`. `.clarity` files are now debuggable in browser devtools. Implemented in `src/sourcemap.js`.
- **TypeScript `.d.ts` generation** — `clarity types <file.clarity>` emits a fully-typed declaration file with props interfaces, Signal/Computed types, and AI contract JSDoc annotations. Implemented in `src/typegen.js`.
- **AI Runtime Bridge** — components with `ai:` declarations now attach a `__clarity_ai__` contract object to their root DOM element at runtime, exposing `snapshot()`, `act()`, `readable`, `actionable`, and `forbidden`. This is the mechanism AI agents use to query live component state.
- **AI Registry** — `aiQuery(element)` and `aiDiscover()` exported from the runtime for programmatic discovery of all mounted AI-enabled components.
- **Props reactivity (duck-typing)** — parent components can pass signals to children. The child uses `param?._type === 'signal' ? param.get() : param` so it works whether the parent passes a signal or a plain value.
- **ref support** — `<input ref={myRef} />` sets `myRef.set(el)` (if signal) or calls `myRef(el)` (if function) after the element is created.
- **Template string support** — `` `Hello ${name}!` `` is parsed into a `TemplateLiteral` AST node with reactive signal interpolation. Signals inside `${}` automatically call `.get()`.
- **Effect disposer tracking** — all `effect()` calls are wrapped with `_e()` which collects their dispose functions in `_disposes[]`. On unmount, `_disposes.forEach(d => d())` prevents memory leaks.
- **GitHub Actions CI** — `.github/workflows/ci.yml` runs tests on Node 18, 20, and 22. Auto-publishes to npm on `release:` commits to main.
- **npm publish setup** — `package.json` now has `exports`, `files`, `types`, and `prepublishOnly` fields.
- **TypeScript ambient declarations** — `types/index.d.ts` provides `Signal<T>`, `Computed<T>`, `AIContract`, and all compiler/runtime function signatures.

### Changed
- `_genComponent` now always includes `children` in destructured params so `<slot />` works even when no children are passed.
- `_genExprRead` and `_exprReadsSignals` now accept a `params` argument for duck-typing reactive props.
- `_genAssignTarget` now passes `_currentParams` to `_genExprRead` so signal refs in assignment RHS are properly duck-typed.
- `compile()` now returns `{ code, map, dts, ast, tokens }` instead of just a string.
- Version bumped `0.0.1 → 0.1.0`.

### Fixed
- Duplicate `paramNames` variable declaration in `_genComponent` (renamed to `compParamNames` / `destructuredParams`).
- Source map marker regex was not matching indented markers (fixed leading `\s*`).

---

## [0.0.1] — 2026-03-15

### Added
- Initial release.
- Lexer → Parser (Pratt-style) → CodeGenerator pipeline.
- `signal`, `computed`, `effect`, `batch` reactive runtime.
- `h()`, `appendChild()`, `when()`, `list()` DOM helpers.
- `mount()` with lifecycle support.
- `ai:readable`, `ai:actionable`, `ai:forbidden` language constructs (AST only in this version).
- Vite plugin (`src/vite-plugin.js`).
- VS Code extension (`vscode-extension/`).
- CLI (`clarity build`, `clarity check`, `clarity ast`, `clarity demo`).
- 21 tests — Lexer (7), Parser (8), Compiler Integration (6).
