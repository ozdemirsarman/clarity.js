# Clarity.js

[![pipeline status](https://gitlab.com/ozsarman/clarity.js/badges/master/pipeline.svg)](https://gitlab.com/ozsarman/clarity.js/-/pipelines)
[![npm version](https://img.shields.io/npm/v/@ozsarman/clarityjs.svg)](https://www.npmjs.com/package/@ozsarman/clarityjs)
[![license](https://img.shields.io/npm/l/@ozsarman/clarityjs.svg)](LICENSE)

**An AI-native, permission-aware frontend framework and DSL.**
Components declare what AI agents may read, act on, and must never touch — directly in the markup.

> **Disclaimer:** Clarity.js is an AI-native frontend framework and DSL. It is **not** affiliated with, and is unrelated to, Microsoft Clarity (the web analytics product). On npm the framework ships as the scoped package **`@ozsarman/clarityjs`**.

- Site & docs: **https://clarity-js.com**
- Source: **https://gitlab.com/ozsarman/clarity.js**
- npm: **[`@ozsarman/clarityjs`](https://www.npmjs.com/package/@ozsarman/clarityjs)** (framework) · **[`create-clarity`](https://www.npmjs.com/package/create-clarity)** (scaffolder)

---

## The idea

Everyone is building AI agents. Almost nobody defines what those agents are allowed
to **see** or **change** inside a user interface. We have authentication,
authorization and RBAC for *people* — but almost no AI-specific access control for
*interfaces*.

Clarity.js makes that a first-class language feature. A component states its AI
permissions right where the UI is declared:

```clarity
component Checkout() {
  state email        = ""
  state total        = 0
  state paymentToken = ""

  ai:readable    [email, total]     // agents may read these
  ai:actionable  [applyCoupon]      // agents may call this
  ai:forbidden   [paymentToken]     // agents must never touch this

  action applyCoupon(code) { /* ... */ }

  render {
    <form>
      <input bind:value={ email } />
      <button on:click={ applyCoupon('SAVE10') }>Apply</button>
    </form>
  }
}
```

The UI itself becomes the source of truth for what an agent may do — instead of
teaching every agent, per integration, what it can and cannot touch. Every agent
interaction flows through an **audited contract** (`readable` · `snapshot` · `act` ·
`forbidden`) with a timestamped log.

This is the part of Clarity.js worth caring about. The signals, router and SSR are
solid table stakes; the **AI permission model is the differentiator**. There are
hundreds of frontend frameworks — but almost none that govern AI agents&#39; access at
the component level.

---

## Status — building in public

Clarity.js is an **early, experimental framework**: a strong, well-tested foundation,
**not yet production-hardened**. What exists today:

- A real compiler pipeline — `.clarity` DSL → parser (acorn for embedded JS) → scope-aware codegen → lean JS
- Signal-based, fine-grained reactivity — **no virtual DOM**, a runtime under 9 KB gzipped (a compiled counter app ships 2.0 KB gzipped)
- AI directives with **enforced `ai:forbidden`** — reads/writes blocked in agent
  context, typed errors and an audit trail (not just a declaration)
- A full-stack toolkit (routing, SSR/SSG with hydration, forms, i18n, testing, devtools…)
- **3D & games** — [`@clarity-js/gl`](packages/clarity-gl): Clarity's own WebGL2 renderer, no
  dependencies. Scenes are markup bound to signals (`<Scene>`, `<Mesh>`, `<Model>`, lights), or built by hand
  down to the shader; glTF models with skeletons and animation; clicks and hovers on meshes, an orbit control and one
  dial for quality; plus a shared frame clock you can pause and step, input as signals, runs that can be recorded and
  replayed exactly, and golden-frame tests.
  Games expose an AI contract, so agents can play them — see the
  [Orb Run demo](https://clarity-js.com/demos/OrbRun.html). Every 3D demo on the site is drawn by it
- **New in 0.15**: voxels, volumes read from OpenVDB,
  Gaussian splats, an upscaler, light from an environment, particles on the GPU, text,
  [`@clarity-js/audio`](packages/clarity-audio), several fingers, tilt and vibration, accessible 3D,
  `npm create clarity -- --game`, and `clarity mcp`: an MCP server through which any agent can
  read and play a Clarity page
- **New in 0.16**: WebGPU as a second way to the GPU
  (`<Scene backend={ webgpu }>`, with WebGL2 underneath) from the same GLSL shaders, which the
  package translates to WGSL itself; compute; an asset step for the build that packs models and
  pictures and names what is in a model for TypeScript; and 3D islands: a still picture from
  the server, the scene when it comes into view
- **New in 0.17**: meshes off the screen are not drawn, copies
  drawn by instancing are clicked one by one, clips are mixed by weight under a small state
  machine, the sun's shadow reaches far with cascades, and
  [a page](https://clarity-js.com/demos/GpuCheck.html) says what a phone's browser makes of WebGPU
- **Written for 1.0, on `master`, not on npm yet**: every exported name on record and held to it
  ([STABILITY.md](STABILITY.md)), a scene that says why each picture was drawn and a 3D tab in the
  devtools that shows it, and WebXR: `<Scene xr={ immersive }>` takes a scene into a headset
  ([try it](https://clarity-js.com/demos/XrCheck.html))
- 527 passing tests (unit + a jsdom runtime suite that compiles, runs and asserts on the DOM),
  a Playwright suite that runs the demos and freshly scaffolded SSR, SPA and game apps in
  Chromium, and a docs site built with the framework itself
- **Published on npm** — `npm i @ozsarman/clarityjs` and `npm create clarity@latest` both work today

What is still ahead is in [ROADMAP.md](ROADMAP.md): a WebGPU back end, one shader source for
two targets, and a frozen API at 1.0.
Honest framing: this is research-grade and evolving fast.

---

## Quick start

Scaffold a new app (Vite + routing + a working component):

```bash
npm create clarity@latest my-app
cd my-app
npm install
npm run dev
```

Or add the framework to an existing project:

```bash
npm i @ozsarman/clarityjs
```

```js
import { mount, signal } from '@ozsarman/clarityjs'
```

> The npm package name is `@ozsarman/clarityjs` (the unscoped `clarity-js` is
> Microsoft's analytics library). The brand, domain `clarity-js.com` and the GitLab
> repo are unchanged — only the npm identity is scoped.

Your first component:

```clarity
component Counter() {
  state count = 0

  render {
    <button on:click={ count++ }>Clicked { count } times</button>
  }
}
```

`count++` writes to a signal; only the text node that reads `count` updates — there
is no component re-render and no virtual DOM.

---

## The AI contract

The `ai:` directives compile into an audited contract attached to each component, so
an agent interacts through one guarded surface:

```js
const contract = el.__clarity_ai__

contract.snapshot()              // audited read of all `ai:readable` state
contract.read('email')          // audited single read — throws for non-readable fields
contract.act('applyCoupon', '…') // guarded, logged action call
contract.forbidden               // ['paymentToken'] — off-limits

import { getAIAuditLog } from '@ozsarman/clarityjs'
getAIAuditLog()                  // full timestamped trail of every interaction
```

`ai:forbidden` is **enforced, not just declared**. Forbidden fields are excluded from
`readable` / `snapshot` / `read`, and the underlying signal blocks **both reads and
writes** from inside any agent `act()` call — throwing a typed `ClarityAIForbiddenError`
and recording an audit entry. An agent cannot read, alias, or return a forbidden field
through the contract:

```js
import { ClarityAIForbiddenError } from '@ozsarman/clarityjs'
try { contract.read('paymentToken') }      // ✗ throws ClarityAIForbiddenError (audited)
catch (e) { e instanceof ClarityAIForbiddenError }  // true
```

Normal user/app code is completely unaffected — the guard fires only inside AI-action
context. This is the boundary that turns the idea into a working AI security layer.

---

## What is in the box

Beyond the reactive core and the AI layer, Clarity ships a full-stack toolkit — use
only what you need:

- **File-based routing** — `pages/` with dynamic `[slug]` routes, code-split (`scanPages`)
- **Server rendering** — SSR, SSG, ISR, islands; `useServerData()` for component-level data
- **Server actions** — `<form action={serverAction}>`, Express + edge adapters
- **Async state** — `createQuery` / `useFetch` / `createMutation` (SWR/TanStack-style)
- **Styling** — scoped CSS and CSS Modules (compile-time, no runtime CSS-in-JS)
- **Tooling** — `create-clarity`, `eslint-plugin-clarity` (9 rules), test utilities,
  in-browser devtools, a VS Code extension and language server

- **3D** — `@clarity-js/gl`, Clarity's own renderer (WebGL2, and WebGPU where the browser has it) with no dependencies: a scene as
  markup bound to state, or built by hand down to the shader; glTF models, bones and animation
  (`packages/clarity-gl`)
- **Skills for coding agents** — [`skills/`](skills/README.md): seven Agent Skills that teach an
  agent to build 3D scenes, effects and whole games with the renderer, with recipes
  (particles, lightning, fire, water, a lens, model building, sound) you can also just copy.
  `npx skills add https://gitlab.com/ozsarman/clarity.js`

**Rules that run anywhere** — `@ozsarman/clarityjs/sim`: write a game's rules as a simulation
(`createSim`, seeded chance with `createRng`), and they play the same in the page, in a Node test
and under `clarity balance rules.js --seeds 24 --until "score >= 10"`, which plays the game once a
seed and tells you whether every seed can be finished, and in what time.

A small `createGameLoop()` helper also powers the DOM games on the
[showcase](https://clarity-js.com) — Clarity is a UI framework, not a game engine,
but its reactivity drives more than forms.

---

## Documentation

Full guides and an API reference live at **https://clarity-js.com** (itself built
with Clarity.js). See also [CHANGELOG.md](CHANGELOG.md), [ROADMAP.md](ROADMAP.md) and
[GAP_ANALYSIS.md](GAP_ANALYSIS.md).

---

## Contributing

This is an open-source project, built in public. Issues, ideas and pull requests are
welcome at https://gitlab.com/ozsarman/clarity.js. Run `npm test` before submitting —
all 367 tests should stay green.

---

## License

MIT

---

*Created by Özdemir Şarman. Built in public, with heavy use of AI tooling — fittingly,
for a framework about humans and AI agents sharing the same UI.*
