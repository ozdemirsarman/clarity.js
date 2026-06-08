# Changelog

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Clarity.js uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.6.3] — 2026-06-08

### Added
- **Published to npm** as the scoped package **`@ozsarman/clarityjs`**, plus the
  **`create-clarity`** scaffolder (`npm create clarity@latest`).
- Package entry (`@ozsarman/clarityjs`) now exports the core runtime primitives:
  `mount`, `signal`, `computed`, `effect`, `batch`, `h`.

### Fixed
- Optional, Node-only dynamic imports (`sharp`, `node-fetch`, `jsdom`, `esbuild`,
  and the ISR file-router) are now **bundler-safe** — Vite/esbuild no longer fail to
  pre-bundle the package when a browser/SPA app imports it.
- `bin` path normalized so the `clarity` CLI survives `npm publish`.

### Changed
- npm package identity is **`@ozsarman/clarityjs`** (the unscoped `clarity-js` is
  Microsoft Clarity's analytics library, and npm rejects look-alikes). The brand
  **Clarity.js**, the domain **clarity-js.com** and the GitLab repo are unchanged —
  only the npm identity is scoped. All imports use `@ozsarman/clarityjs/...`.

---

## [Unreleased — Phase 2: Beta Ready]

### Added — Phase 2

#### Async State (`@ozsarman/clarityjs/async-state`)
- **`createQuery(key, fetchFn, options?)`** — Reactive, cached, auto-fetching data source.
  Stale-while-revalidate semantics, configurable retry with exponential back-off,
  window-focus refetch, polling interval, reactive key support.
  Returns `{ data, error, loading, stale }` signals + `refetch()`, `mutate()`, `invalidate()`, `cancel()`, `dispose()`.
- **`createMutation(mutateFn, options?)`** — POST / PUT / DELETE wrapper.
  `loading`, `error`, `data` signals, `onSuccess` / `onError` / `onSettled` callbacks,
  `invalidates` option for automatic query cache invalidation.
- **`prefetchQuery(key, data)`** / **`getCacheEntry(key)`** / **`invalidateQuery(key)`** /
  **`clearQueryCache()`** — Global cache utilities for SSR → client state transfer and testing.
- TypeScript declarations for all async-state APIs (`QueryState<T>`, `MutationState<T,V>`, etc.).
- `./async-state` export path added to `package.json`.

#### SSR Package (`@clarity-js/ssr`)
- **`renderPage(options)`** / **`createRenderer(defaults)`** — Framework-agnostic HTML renderer.
- **`createExpressMiddleware(options)`** / **`createFileRouter(options)`** — Express integration.
- **`createFastifyPlugin(fastify, options)`** — Fastify plugin (supports `routes: '*'` wildcard).
- **`FileRouter`** — File-system router: `[slug].js` → `:slug`, `match(urlPath)`.
- **`generateStaticSite(options)`** / **`generateSitemap(options)`** — Static site generation + sitemap.
- Full TypeScript declarations (`packages/clarity-ssr/types.d.ts`).

#### Developer Tools (`@ozsarman/clarityjs/devtools`)
- **`initDevtools(options?)`** — In-page overlay panel, Shadow DOM isolated.
  Three tabs: Components (name, signal count, render count), Signals (label + live value),
  Perf (total renders, mini bar chart of most-rendered components).
  Keyboard shortcut: `Ctrl+Shift+D` / `⌘⇧D`. Anchored to any corner.
  No-op in SSR / Node.js environments. Returns `{ dispose }` handle.
- Instrumentation API: `_devRegisterComponent`, `_devUnregisterComponent`,
  `_devRegisterSignal`, `_devRecordRender` for runtime patching.
- `./devtools` export path added to `package.json`.

#### ESLint Plugin — New Rules (`tools/eslint-plugin`)
- **`clarity/missing-cleanup`** — Warns when `effect()` sets up a DOM listener /
  timer without returning a cleanup function or calling `onCleanup()`.
- **`clarity/stale-signal`** — Warns when `signal.get()` is called outside of
  `effect()` or `computed()` (non-reactive scope produces a stale snapshot).
- Both rules ship in the `recommended` config.

### Added — Phase 1 (Alpha Fix)

- **`hydrateRoot(container, ComponentFn, props?)`** — Client-side hydration of
  server-rendered HTML. Reads `window.__CLARITY_DATA__` for server-seeded state,
  adopts existing DOM nodes where possible, and attaches reactive effects without
  a visible content shift. Exported from `@ozsarman/clarityjs/hydrate`.
- **`isHydrated(container)`** — Check whether a container has been hydrated.
- **`getSSRData()`** — Read `window.__CLARITY_DATA__` safely (returns `{}` when absent).
- **`ErrorBoundary({ children, fallback?, onError? })`** — Catches errors thrown
  during child component rendering and displays a fallback UI instead of crashing
  the page. Includes a default dev-friendly error box with stack traces. Exported
  from both `@ozsarman/clarityjs` and `@ozsarman/clarityjs/runtime`.
- **`./hydrate` and `./ssr` export paths** added to `package.json` exports map.
- **Improved TypeScript types** — `ClarityComponent<P>` generic type, full types for
  `hydrateRoot`, `HydrateRootResult`, `ErrorBoundary`, `ErrorBoundaryOptions`,
  and `ErrorBoundaryElement`.

### Changed
- `mount()` type signature now uses the `ClarityComponent<P>` generic.
- `src/index.js` re-exports `ErrorBoundary`, `hydrateRoot`, `isHydrated`, `getSSRData`,
  `createQuery`, `createMutation`, cache utilities, and `initDevtools`.

---

## [0.2.0] — 2026-01

### Added
- Full compiler pipeline: Lexer → Parser → AST → CodeGenerator → vanilla JS
- TypeGenerator for `.d.ts` output + V3 source maps
- Signal, computed, effect, batch, reactive() reactive primitives
- JSX directives: `<when>`, `<list>`, `<else>`, Fragment, Portal, Slot, Spread
- Dynamic component, Lazy / Suspense
- Built-in Router: Route, Link, Switch, Outlet, nested routes, route guards
- SSR: `renderToString`, `renderToStringAsync`, `renderToDocument`
- AI Agent SDK: `action {}`, `ai:readable`, `ai:actionable`, `_protectedSignal`
- ClarityAI class, audit log, `withAI()`, `onAIAction()`
- Vite plugin, CLI (`clarity build` / `clarity dev` / `clarity preview`)
- HMR dev server (WebSocket-based)
- ESLint plugin (4 rules)
- VSCode extension (syntax highlighting + LSP)
- Test framework: `clarity-test.js` (jsdom-based), 156 tests, 0 failures

---

## [0.1.0] — 2025-12

### Added
- Initial proof-of-concept: signal reactivity core
- Basic lexer + parser for `.clarity` DSL
- Minimal DOM rendering via `h()` and `mount()`
