# Changelog

All notable changes to Clarity.js are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Clarity.js uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.10.0] — 2026-10-04

A correctness release. The compiler and runtime were rebuilt around real JavaScript parsing,
owner scopes and keyed reconciliation; every fix ships with a runtime regression test that
executes compiled output in jsdom (367 tests, up from 286).

### Compiler
- Embedded JavaScript is parsed with **acorn** and rewritten with real scoping. All modern JS
  works (regex, `??`, `?.`, `typeof`, compound assignment, spread, async arrows); invalid code is
  a `ParseError` with line/column instead of silently compiling to `null`. Fixes an infinite loop
  (out-of-memory) on `Math.max(...xs)` and `foo(async () => 1)`.
- New: plain JS declarations in component bodies, auto-tracking `effect { }`, arrow and
  function-reference event handlers, `<list as="todo" index="i">`, unquoted attribute values,
  the full HTML entity table, void tags without `/>`, default and aliased imports.
- SVG and MathML are created in the right namespace (`createElementNS`), including SVG-only
  component roots; `foreignObject` switches back to HTML.
- Signal reads/writes are rewritten only for actual signals: locals are no longer turned into
  `.set()`, `sig.get()` no longer becomes `.get().get()`, and methods on state values work.
- Computeds passed as props render their value (was `[object Object]`); `state c = prop` stores
  the value, not the signal. JSX whitespace follows HTML-like rules.

### Runtime
- Glitch-free two-phase updates; owner scopes (`createRoot`, `onDispose`, `untrack`,
  `isReactive`). `<when>`, `<list>`, `<Route>`, `<catch>` and `<Provider>` dispose everything they
  own — no more growing subscriber counts.
- Keyed `<list>` reconciliation with LIS moves and per-row item/index signals; the default key is
  item identity; `items` expressions read signals.
- `onMount` runs after `<when>`/`<list>` content exists, including for components mounted later.
  `<catch>` renders; context survives inside `<when>`/`<list>`.
- `value`/`checked` are set as properties; URL attributes go through the `javascript:` guard.

### AI permissions
- Multiple `ai:*` declarations are merged; `ai:readable [user.name]` exposes only that field;
  readable∩forbidden is a compile error; computeds derived from forbidden state are tainted.
- Agent calls run through a scoped guard (async-safe), so the app's own render effects no longer
  throw during an agent action. `act('constructor')` and other prototype names are rejected.

### CSS, router, tooling
- One string- and comment-safe CSS scoper: `@keyframes` untouched, scoped rules also match the
  component root, scope ids hashed per file.
- `<Link>` renders clean hrefs, forwards attributes, sets `aria-current` correctly and survives
  malformed URLs.
- Vite plugin detects production builds correctly and extracts CSS; `clarity build` writes the
  runtime next to its output.
- LICENSE added; a single version source; authorship fixed; `@clarity-js/ssr` peer range `>=0.9.0`;
  llms.txt rewritten for this release.

### Size and speed
- Full runtime: 23.4 KB min / 8.2 KB gzip (was 13.0 / 4.8). A compiled counter app ships
  1.7 KB gzip. Website, README and BENCHMARKS updated; the "13 KB runtime" claim is retired.
- Same-machine benchmark (N=5,000): create +7%, updateAll +22%, update10 and clear unchanged.

### Breaking changes
- Expression AST nodes are ESTree; `acorn` and `astring` are now regular dependencies.
- Stricter parsing: stray tokens, invalid JS, mismatched tags and `}` in JSX text are errors.
- `effect on(a)` no longer subscribes to what its body reads; effects run after render.
- `null`/`undefined` render as empty; null/false attributes are removed.
- `<Link>` renders `/path` instead of `#/path`; scope classes become `_c-Name-<hash>`, and `*` in
  `style {}` is scoped.

---

## [0.9.1] — 2026-06-10

### Fixed
- **Hyphenated attribute names are no longer split.** `stroke-width`, `stroke-dasharray`,
  `text-anchor`, `data-*`, `aria-*` etc. were tokenized as `name`, `-`, `part` inside a tag and
  emitted as two attributes (`setAttribute('stroke', true)` + `setAttribute('width', …)`), which
  broke SVG rendering (gauges/sparklines/donuts showed no strokes). The JSX attribute parser now
  rejoins `name-part-part` into a single attribute name. `on:`/`bind:` directives and normal
  attributes are unaffected.

---

## [0.9.0] — 2026-06-10

### Added — compile-time security (a category compiled + permission-aware frameworks can own)

Native `clarity build` flags (and `compile(src, { secure, … })`):

- **`--secure`** — compile-time security gate:
  - **Leak lint** — build fails if an `ai:forbidden` field is referenced in `render()` (or also
    declared `ai:readable`), so secrets can't reach the DOM by mistake.
  - **XSS lint** — build fails on dangerous sinks (`innerHTML`/`outerHTML` assignment,
    `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, `javascript:` URLs).
  - **`ai:forbidden` elimination** — forbidden `state` initializers are redacted to
    `"[[REDACTED]]"` before codegen, so secret values never exist in the shipped bundle.
- **`--minify`** — string-safe AST identifier-shortening (~20–24% smaller).
  Requires `acorn`/`astring` (optionalDependencies; skipped with a warning if absent).
- **`--obfuscate`** — masks locally-declared names (signals, computeds, handlers, internals) to
  opaque names while preserving imports, exported component names, object/property keys, member
  names and string literals (the AI contract stays intact).

New passes live in `src/secure.js` (pure-AST, no deps) and `src/secure-mangle.js` (acorn/astring).
Default `clarity build` output is unchanged — all security passes are opt-in.

### Added — packages

- **`@clarity-js/secure`** — full security suite (the above + integrity-signing) as a build tool.
- **`@clarity-js/ui`** — visual component kit starter (Table, Combobox, Form); pairs with `@clarity-js/forms`.
- **`clarity-ai`** — tamper-evident **signed audit** (`buildChain` / `verifyChain` / `attachSignedAudit`):
  a hash chain over `getAIAuditLog()` entries that detects any edit/removal (e.g. an agent hiding a
  forbidden-access attempt).

### Note
`--minify` / `--obfuscate` do **not** run on a plain `clarity build` — opt in per build.

---

## [0.8.1] — 2026-06-09

### Fixed — compiler & runtime robustness (the real "AI-native score" blockers)
Bugs surfaced by building real apps + an LLM cold-authoring test (see `clarity-showcase/`,
`AI_NATIVE_SCORECARD.md`). These were the friction for both humans and AI writing Clarity:

- **Reserved words now allowed as member names and object keys.** `obj.data`, `res.state`,
  `{ data: …, action: … }` and `{ "data-x": … }` previously failed with `Expected IDENT`.
  Keywords are special only at statement position now — unblocking Chart.js (`data:` is
  mandatory) and everyday JS/library interop.
- **Object spread in an arrow body compiles correctly.** `arr.map(e => ({ ...e, k: v }))`
  now emits a parenthesised object `(e) => ({ ... })` instead of an invalid block.
- **Boolean attributes toggle presence.** `disabled={ !ok }` now removes the attribute when
  falsy (sets the property/presence when truthy) instead of `setAttribute('disabled', false)`
  which left elements permanently disabled.
- **Props are unwrapped as signals inside a child's `computed`.** A child `computed pts =
  series.map(…)` previously saw the raw signal (`series.map is not a function`); props are now
  duck-typed with `.get()` the same as local state.
- **AI contracts without `onMount` are registered for `aiDiscover()`.** A component declaring
  `ai:readable/actionable/forbidden` but no `onMount` was invisible to agents; now any node
  with an AI contract is registered on mount.

### Added
- **i18n discoverable aliases:** `formatDate` / `formatNumber` / `formatCurrency` /
  `formatRelative` (aliases for the terse `d` / `n` / `currency` / `relative`).

### Tests
- 278 → **286 tests**, all green. Runtime 13.3 KB. All 11 showcase sources still compile.

---

## [0.8.0] — 2026-06-08

### Added — AI Agent SDK theme (the differentiator, made programmatic)
- **AI audit streaming** (`@ozsarman/clarityjs/ai-stream`): `createAuditStream`
  (bridge the AI audit feed to any sink, with replay + filter),
  `attachAuditStreamToServer` (broadcast over a `ws`-style server),
  `connectAuditStream` (browser client with auto-reconnect), `serializeAuditEntry`.
- **clarity-ai TS SDK v0.5.0**: full `index.d.ts` type declarations; new
  `ai.stream()` / `ai.connect()` methods. (Batch AI actions already shipped.)
- **AI Contracts devtools tab**: the in-page devtools (`src/devtools.js`) now has
  an **AI** tab — a live view of every component's `ai:readable` / `ai:actionable` /
  `ai:forbidden` contract plus a real-time audit feed.

### Added — Build & ecosystem
- **`webpack-loader-clarity`** and **`rollup-plugin-clarity`** packages — use
  `.clarity` files in legacy / CRA / bare-Rollup builds. Both wrap the compiler and
  inject scoped CSS at runtime.
- **Compiler optimizer** (`src/optimizer.js`, opt-in via `compile(src, { optimize: true })`):
  constant folding, logical short-circuit, ternary collapse, and dead-DOM elimination
  (`{ false }` children, `<when test={false}>` with no else). Returns `optimizeStats`.
- **`memo()` HOC** (runtime): reuse a component's DOM node when props are
  shallow-equal — for large lists where most rows don't change.

### Performance / docs
- `benchmarks/` harness + `BENCHMARKS.md` (Clarity vs Solid vs React 19, reproducible).
- 261 → **278 tests**, all green. Runtime **13.3 KB** minified (< 15 KB budget).

---

## [0.7.0] — 2026-06-08

### Added — Security hardening (`@ozsarman/clarityjs/security`)
- New **`security`** module: dependency-free XSS / CSP / CSRF toolkit, the natural
  companion to the AI permission model (`ai:forbidden` governs what an agent may
  *touch*; this governs what untrusted data may *become*).
- **XSS:** `sanitizeURL` (blocks `javascript:`/`vbscript:`/`data:` URLs, including
  control-char bypasses like `java\tscript:`, while allowing `data:image/*`),
  `sanitizeHTML` (strips `<script>`, inline `on*=` handlers, and `javascript:`
  attribute URLs), and `safeJSONForScript` (escapes `</script>` and U+2028/2029
  for safe inline-`<script>` state embedding).
- **CSP:** `createNonce`, `buildCSP`, `createCSP` — nonce-bound Content-Security-Policy
  builders.
- **CSRF:** `createCSRFToken`, `validateCSRFToken` (timing-safe), `csrfField`,
  `withCSRFProtection` middleware — stateless double-submit pattern.
- **Security audit log:** `getSecurityAuditLog` / `onSecurityEvent` /
  `clearSecurityAuditLog`, mirroring the AI audit log.

### Fixed — Security
- **Runtime now neutralises dangerous URL attributes.** `javascript:`/`vbscript:`
  URLs reaching `href`/`src`/`action`/… are blanked at `setAttribute` time (an
  ~8-line inline guard — the runtime size budget is unchanged at 13.0 KB).
- **SSR state injection is no longer a `</script>` breakout vector.** All three
  `window.__CLARITY_DATA__` injection sites use `safeJSONForScript`.
- **SSR attribute serialization** sanitizes URL-bearing attributes.

### Added — Scoped slots & `let:` destructuring
- Scoped slots now work end-to-end. `let:` was previously split by the lexer into
  separate boolean attributes and never reached codegen — the parser now has a
  dedicated `let:` directive and a `:prop={expr}` shorthand.
- **`let:` destructuring:** `let:{ id, name }` (object, incl. renaming
  `{ name: title }` and defaults), `let:[a, b]` (array), and multiple positional
  bindings `let:item let:index` → `(item, index) => …`.
- Slot definitions pass multiple `:prop={expr}` values to the slot function
  positionally, lining up one-to-one with the consumer's `let:` bindings.

### Added — Template type checking (Volar)
- **`checkTemplateScope`** flags undeclared identifiers inside `render` blocks
  (props / state / computed / imports / `let:` bindings / globals are in scope;
  `let:` bindings are correctly scoped to their `<template>` subtree). Wired into
  `createClarityTypeChecker().checkSource()` (diagnostic code `9012`).
- **`typegen`** now emits a per-component `…Slots` interface: scoped slots are
  typed as render functions, plain slots as `Node | Node[]`.

### Tests
- 234 → **261 tests**, all green (27 new: security, scoped slots + destructuring,
  template type checking).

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
