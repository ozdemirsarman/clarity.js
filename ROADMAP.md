# Roadmap

Clarity.js is built incrementally. Each version has a clear focus and an explicit list of what gets shipped.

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

## v0.3.0 — DX Polish

- **Improved error messages** — show source context, suggest fixes for common mistakes
- **`clarity format` command** — opinionated `.clarity` formatter (similar to Prettier)
- **`clarity lint` command** — warn on unreferenced state, missing AI declarations on sensitive data
- **VS Code extension update** — real-time error squiggles via language server

## v0.3.0 — Server-Side Rendering

**Target: SSR + streaming**

- **`clarity-server` package** — render components to HTML strings in Node.js
- **Streaming SSR** — `renderToStream()` for edge/cloudflare workers
- **Hydration** — attach reactive signals to server-rendered HTML without full re-render
- **`server { }` block** — fetch data server-side, pass to client as signals

## v0.4.0 — AI Agent SDK

**Target: programmatic AI integration**

- **`clarity-ai` package** — TypeScript SDK for AI agents to interact with components
- **Permission enforcement** — runtime checks against `ai:forbidden` declarations
- **Change audit log** — every `act()` call logged with timestamp, origin, and args
- **AI-aware devtools** — browser extension showing live AI contracts for all mounted components
- **Batch AI actions** — `ai.batch(() => { contract.act('a'); contract.act('b'); })`

## v1.0.0 — Stable API

**Target: production-ready**

- Stable, semver-guaranteed public API
- Full test coverage (>95%)
- Performance benchmarks vs React, Solid, Vue
- Browser devtools extension (Chrome + Firefox)
- Documentation site
- Migration guide from React
- Community-contributed component library starter

---

## Future / Not yet planned

These are ideas worth noting but not yet scheduled:

- **Native mobile** — Clarity → React Native bridge
- **WebGL layer** — canvas/WebGL rendering backend for data-heavy UIs
- **Offline-first** — built-in sync primitives for local-first apps
- **Clarity Studio** — visual editor that generates `.clarity` source
