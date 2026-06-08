# Roadmap

Clarity.js is built incrementally. Each version has a clear focus and an explicit list of what gets shipped.

---

## 📦 Current release — v0.6.3 (live on npm)

Published as **`@ozsarman/clarityjs`** with the **`create-clarity`** scaffolder.
`npm i @ozsarman/clarityjs` and `npm create clarity@latest` both work today.

- **Enforced `ai:forbidden`** — reads/writes blocked inside agent context with a typed
  `ClarityAIForbiddenError` and an audit trail (the headline AI permission layer)
- File-based routing, `useServerData()` SSR prefetch, `<form action={serverAction}>`
- Bundler-safe optional imports; full package-entry API
  (`mount` / `signal` / `computed` / `effect` / `batch` / `h`)
- 234 passing tests · live docs and an interactive AI-permissions demo at
  **https://clarity-js.com/ai**

---

## ✅ v0.0.1 — Core Foundation (shipped)

- Lexer → Parser → CodeGenerator pipeline
- `signal`, `computed`, `effect`, `batch` reactive runtime
- `h()`, `when()`, `list()`, `mount()` DOM helpers
- `ai:readable`, `ai:actionable`, `ai:forbidden` language constructs (AST)
- Vite plugin, VS Code extension
- CLI (`build`, `check`, `ast`, `demo`)
- 21 tests

## ✅ v0.1.0 — Language Completeness (shipped)

- `onMount` / `onCleanup` lifecycle hooks
- Children prop + `<slot />`
- V3 source maps (inline)
- TypeScript `.d.ts` generation
- AI Runtime Bridge (`__clarity_ai__`, `aiQuery`, `aiDiscover`)
- Props reactivity (signal duck-typing)
- `ref` attribute support
- Template string support (`` `Hello ${name}!` ``)
- Effect disposer tracking (memory leak prevention)
- GitHub Actions CI (Node 18/20/22)
- npm publish setup
- 36 tests

---

## ✅ v0.2.0 — Developer Experience (shipped)

- **Stateful HMR** — replace component code without losing signal state (Vite integration)
- **Client-side Router** — `<Route path="/about">`, `<Link to="/about">`, `navigate('/home')`, `matchRoute()`
- **Error boundaries** — `<catch fallback={…}>` catches render errors, shows fallback
- **`clarity dev` command** — zero-config dev server with SSE live reload
- 42 tests

## ✅ v0.3.0 — Production Readiness (shipped)

**All critical gaps vs React / Vue / Next.js closed.**

- **Streaming SSR** — `renderToStream()` for Node.js (`stream.pipe(res)`) and edge workers (`{ webStream: true }`)
- **Global Store** — `createStore()` with Pinia/Zustand API: `state`, `getters`, `actions`, `$patch`, `$reset`, `$subscribe`
- **Scoped CSS** — `<style scoped>` blocks in `.clarity` files; unique `data-c-{hash}` attribute injection; CSS Modules import compatible
- **Portals** — `createPortal(children, target)` for modals, drawers, tooltips
- **Suspense** — `Suspense` component wrapping `lazy()` children with fallback display
- **Transitions** — `Transition` (CSS class + JS hook), `TransitionGroup` (FLIP list animation), `useTransition()`, `injectTransitionStyles()` presets
- **i18n** — `@clarity-js/i18n` package: `createI18n`, `useI18n`, `t()`, `d()`, `n()`, pluralization, interpolation, lazy locale loading
- **Testing utilities** — `@clarity-js/testing` package: `render`, `fireEvent`, `screen`, `waitFor`, `act`, `nextTick`, `setupDOM`/`teardownDOM`, JSDOM integration
- **Devtools browser extension** — `packages/clarity-devtools-ext/` Chrome extension with Components / Signals / AI tabs + postMessage protocol
- **Devtools postMessage bridge** — live signal updates, component inspect-on-click, `window.postMessage` protocol for extension panels
- **API Routes** — `pages/api/` convention in `FileRouter`; `GET`, `POST`, `PUT`, `PATCH`, `DELETE` exports; middleware chain; `applyToExpress()` helper
- **File router SSR pages** — `loader()` export for server-side data fetching (Next.js `getServerSideProps` equivalent)

## ✅ v0.4.0 — DX Completeness (shipped)

**All gaps vs React / Vue / Next.js closed. Clarity.js is feature-complete.**

- **History API Router** — `pushState`/`replaceState` replaces hash-based routing. Clean URLs, SSR middleware, navigation guards, scroll restoration, `currentQuery` reactive signal, `back()`/`forward()`
- **Head/Meta Management** — `createHead()`, `useHead()`, `renderHead()` for SSR. Reactive `<title>`, `<meta>`, Open Graph, Twitter Card, `<link rel="canonical">`. Title template (`'%s | MyApp'`)
- **Named Slots** — `<slot name="header" />` in components; `<div slot="header">` or `<template slot="header">...</template>` from parents. Fully backward-compatible with default slot
- **Form Management** — `@clarity-js/forms` package: `createForm()`, `useField()`, signal-based validation, Zod/Yup schema integration, dirty/touched tracking, `createFormArray()` for repeating rows
- **Route-Level Code Splitting** — Vite plugin `codeSplitting: true` option; `manualChunks` auto-configured for `pages/`; `clarity-route-manifest.json` emitted; `<Link>` hover-prefetch; `prefetchRoute()`, `registerRouteChunk()`, `injectModulepreloads()`

## ✅ v0.5.0 — Production Features (shipped)

**Next.js / Nuxt seviyesinde production özellikleri tamamlandı.**

- **SSG** — `generateStaticSite()`, `getStaticProps/getStaticPaths`, concurrent build, `_clarity_isr.json` metadata
- **ISR** — `createISRMiddleware()` stale-while-revalidate, `revalidatePath/Tag()` on-demand, `startISRScheduler()` periodic
- **Islands Architecture** — `createIsland()`, `hydrateIslands()`, `defineServerComponent()`, 5 hydration strategies (load/idle/visible/hover/none)
- **Image Optimization** — `ClarityImage`, responsive srcset, lazy loading, blur placeholder, WebP via sharp, CDN loader API
- **Font Optimization** — `GoogleFont`, `LocalFont`, `SystemFonts`, self-hosting, woff2 preload, zero layout shift, SSR head injection
- **Layout System** — `defineLayout()`, `definePageMeta()`, nested layout chains, `pages/**/_layout.js` file convention, client layout router
- **Language Server (LSP)** — full LSP: diagnostics, autocomplete (30+ symbols + snippets), hover, go-to-definition, document symbols, code actions, VS Code client
- **Formatter** — `clarity format` CLI, `formatCode()` API, `--check` CI mode, `--stdin` pipe, config via `.clarity-lint.json`
- **Linter** — `clarity lint` CLI, `lintCode()` API, 10 built-in rules, `--fix` auto-correct, `pretty/compact/json` report formats

## ✅ v0.5.1 — DX Completeness Patch (shipped)

- **Server Actions** — `defineServerAction`, `createActionRouter` (Express + edge fetch adapters), `createServerClient`, `useServerAction` with optimistic updates, middleware composition (`composeActionMiddleware`, `logActionMiddleware`, `createAuthMiddleware`), `registerServerModule` for "use server" modules
- **View Transition API** — `navigate({ viewTransition })`, `createRouter({ viewTransition: true })`, `<Link viewTransition />`, `useViewTransition()` hook
- **`clarity ssg` CLI** — `clarity ssg [pagesDir] [--out dist] [--base <url>] [--concurrent N] [--verbose]`

## ✅ v0.5.2 — Feature Completeness Patch (shipped)

**Karşılaştırma raporundaki tüm ⚠️ KISMI ve ❌ YOK maddeleri kapatıldı. Tahmini skor: ~%95 (427/448).**

- **Edge Runtime** (`src/edge.js`) — Cloudflare Workers, Deno Deploy, Vercel Edge, Bun. `createEdgeHandler`, `adaptFetchHandler`, `createEdgeCache`, `renderEdge`, geo/env/crypto yardımcıları
- **TypeScript + Volar Plugin** (`src/ts-plugin.js`) — `createClarityTypeChecker()`, `createClarityVolarPlugin()`, `TSCONFIG_PRESET`, `AMBIENT_DECLARATIONS`. VS Code'da prop tip hataları, go-to-definition, rename
- **`createMutation()` optimistic updates** — `optimistic(vars, prev) => newData` + otomatik rollback. `onMutate` context tabanlı manuel rollback da destekleniyor
- **Scoped slots with value passing** — `<slot name="item" :value={item} />` + `<template slot="item" let:value={todo}>` consumer sözdizimi
- **`createRef()` + `onUpdate()`** — `{ current }` signal-backed ref, `useRef(el)` callback variant, `onUpdate(fn)` mount sonrası her güncelleme için hook
- **File-based routing conventions** (`src/file-conventions.js`) — `loading.js`, `error.js`, `not-found.js`, `_layout.js` konvansiyonları. `createFileRouter()`, `wrapWithConventions()`, `scanConventions()`, `clarityConventionsPlugin()` Vite plugin
- **DevTools performance profiler** — render timing (renk kodlu ms), signal güncelleme frekansı, SVG sparkline, `_devRenderStart/End`, `_devRecordSignalUpdate`, `_devClearPerfData`
- **Error Overlay** (`src/error-overlay.js`) — Shadow DOM, compiler/runtime/network badge, kod frame, stack trace, Escape/ok tuşları, `clarity:error` HMR event dinleyici
- **`clarity analyze` CLI** (`src/analyze.js`) — squarified treemap, interaktif HTML raporu, chunk tipi renk kodlaması, `--json` flag, `clarity-route-manifest.json` entegrasyonu
- **Snapshot testing + mock** — `.clarity-snapshots/*.snap` dosya formatı, `CLARITY_UPDATE_SNAPSHOTS=1`, `mockComponent()`, `mockSignal()` history array
- **i18n RTL desteği** (`src/i18n.js`) — 18 RTL dili, `Intl.PluralRules/NumberFormat/DateTimeFormat/RelativeTimeFormat`, reaktif `<html dir>`, `BiDiWrapper`, `applyDir()`
- **`bind:value` 6 bağlam** — text/textarea, number/range, checkbox, checkbox group (array), radio group, select (multiple dahil)
- **CSS Modules `:local()` / `:global()`** — opt-in/opt-out, karma selector tokenizer, `globalDefault` mod, `<style module>` Vite entegrasyonu
- **Generic component sözdizimi** — `component List<T>` ve `component Pair<K extends Base, V>`. TypeGen `.d.ts` emisyonu ile tam generic props interface
- **Runtime bundle < 15KB** — ölçüm: **11,770 bytes minified / 4,307 bytes gzipped** ✅. `npm run size` ve `npm run size:full` script'leri eklendi

## v0.6.0 — AI Agent SDK

**Target: programmatic AI integration**

- **`clarity-ai` package** — TypeScript SDK for AI agents to interact with components
- **Permission enforcement** — runtime checks against `ai:forbidden` declarations
- **AI-aware devtools** — browser extension AI Contracts tab (v0.3.0 shows placeholder)
- **Batch AI actions** — `ai.batch(() => { contract.act('a'); contract.act('b'); })`
- **AI audit streaming** — real-time WebSocket feed of AI interactions

## v1.0.0 — Stable API

**Target: production-ready**

- Stable, semver-guaranteed public API
- Full test coverage (>95%)
- Performance benchmarks vs React, Solid, Vue
- Browser devtools extension (Chrome + Firefox) — polished v1 with tree view
- Documentation site
- Migration guide from React
- Community-contributed component library starter

---

## Future / Not yet planned

- **Native mobile** — Clarity → React Native bridge
- **WebGL layer** — canvas/WebGL rendering backend for data-heavy UIs
- **Offline-first** — built-in sync primitives for local-first apps
- **Clarity Studio** — visual editor that generates `.clarity` source
