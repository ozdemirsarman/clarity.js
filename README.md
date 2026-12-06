# Clarity.js

[![npm version](https://img.shields.io/npm/v/@ozsarman/clarityjs.svg)](https://www.npmjs.com/package/@ozsarman/clarityjs)
[![license](https://img.shields.io/npm/l/@ozsarman/clarityjs.svg)](LICENSE)

**Interfaces, games and 3D worlds. One small framework.**
Clarity.js is a small compiled language for the web. An interface, a game and a 3D scene are
written as the same components, with the same state, and each one says what an AI agent may
read and do.

> **Disclaimer:** Clarity.js is a frontend framework and language. It is **not** affiliated with, and is unrelated to, Microsoft Clarity (the web analytics product). On npm the framework ships as the scoped package **`@ozsarman/clarityjs`**.

- Site & docs: **https://clarity-js.com**
- Source: **https://github.com/ozdemirsarman/clarity.js**
- npm: **[`@ozsarman/clarityjs`](https://www.npmjs.com/package/@ozsarman/clarityjs)** (framework) · **[`create-clarity`](https://www.npmjs.com/package/create-clarity)** (scaffolder)

---

## What it is

- **One language for the whole page.** Components, state you assign to, routes from files,
  data with a cache, forms, server rendering and tests; a game loop with input from keys to
  tilt; and, in [`@clarity-js/gl`](packages/clarity-gl), a 3D renderer of its own with no
  three.js underneath. You do not change worlds when a page needs more than an interface.
- **Small.** A compiled counter ships 2.0 KB gzipped and a lit 3D scene 24.7 KB; the browser
  loads no other dependency. The same counter is 66.8 KB with React and the same scene 125.6 KB
  with three.js: [`benchmarks/sizes`](benchmarks/sizes) is how to measure it yourself.
- **Agents by contract.** A component says, in its own source, what an AI agent may read, what
  it may call and what it may never see. The runtime keeps it and logs every read, act and
  refusal; `clarity mcp` lets a real agent in.
- **Written by your AI.** The language is small enough to fit in one file an assistant can
  read: [`skills/clarity`](skills/clarity/SKILL.md), or
  [clarity-js.com/clarity-skill.txt](https://clarity-js.com/clarity-skill.txt). Every example in
  it is compiled and run by this repository's tests. `npm create clarity` writes an `AGENTS.md`
  that points your agent at it.
- **Frozen at 1.0.** Every exported name is on record ([STABILITY.md](STABILITY.md)) and the
  packages follow semantic versioning.

## The agent contract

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

The component is the source of truth for what an agent may do, instead of every agent being
taught, integration by integration, what it can touch. `ai:actionable` is the whole list: an
action that is not in it cannot be called. Forbidden state cannot be read or written inside an
agent's call, also not through an action that is allowed. It is a contract with a record, not
a sandbox: a script that clicks the page's buttons is outside it.

---

## Where it stands

1.0 is out: the API is frozen and the packages are on npm (`@ozsarman/clarityjs`,
`@clarity-js/gl`, `@clarity-js/audio`, `create-clarity`, and since 1.1
`@clarity-js/language-server` and `eslint-plugin-clarity`). What a release was tried on by hand,
and what it was not, is said in each entry of the [changelog](CHANGELOG.md). What exists today:

- A real compiler pipeline — `.clarity` DSL → parser (acorn for embedded JS) → scope-aware codegen → lean JS
- Signal-based, fine-grained reactivity — **no virtual DOM**, a runtime of 9.5 KB gzipped with every feature (a compiled counter app ships 2.0 KB gzipped)
- AI directives with **enforced `ai:forbidden`** — reads/writes blocked in agent
  context, typed errors and an audit trail (not just a declaration)
- A full-stack toolkit (routing, SSR/SSG with hydration, forms, i18n, testing, devtools…), and six
  packages around it: [`@clarity-js/forms`](packages/clarity-forms) (fields as signals, async rules,
  Standard Schema), [`@clarity-js/i18n`](packages/clarity-i18n) (ICU messages, a missing-key check),
  [`@clarity-js/ssr`](packages/clarity-ssr) (one Web-standard handler for Node, Bun, Deno, Workers),
  [`@clarity-js/testing`](packages/clarity-testing) (queries by role, a person's clicks),
  [`@clarity-js/ai`](packages/clarity-ai) (a verifiable SHA-256 / HMAC audit of what agents did) and
  [`@clarity-js/secure`](packages/clarity-secure) (a security pass for CI) —
  [Packages](https://clarity-js.com/docs/packages)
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
- **New in 1.0**: every exported name on record and held to it
  ([STABILITY.md](STABILITY.md)), a scene that says why each picture was drawn and a 3D tab in the
  devtools that shows it, and WebXR: `<Scene xr={ immersive }>` takes a scene into a headset
  ([try it](https://clarity-js.com/demos/XrCheck.html))
- More than 600 unit tests (the compiler, and a jsdom suite that compiles, runs and asserts on
  the DOM), a Playwright suite of more than 100 that runs the demos and freshly scaffolded SSR, SPA and game apps
  on a real GPU, and a site written in the framework itself
- **Published on npm**: `npm i @ozsarman/clarityjs` and `npm create clarity@latest`

**New in 1.1: editor support.** A linter that reads a file as the compiler does (`npx clarity
check`, `npx clarity lint`), a VS Code extension, a language server for other editors
(`@clarity-js/language-server`) and `eslint-plugin-clarity`: [Editor & lint](https://clarity-js.com/docs/editor).

**New in 1.2: any bundler.** `webpack-loader-clarity` and
`rollup-plugin-clarity` do the whole job outside Vite, on one shared core
(`@ozsarman/clarityjs/bundler`): [Vite, webpack, Rollup](https://clarity-js.com/docs/bundlers).

**New in 1.3: a component library.** `@clarity-js/ui`: Button, Input, Textarea, Select,
Checkbox, Switch, Dialog, Tabs, Tooltip, Menu, Toast and Table, usable with a keyboard and a
screen reader, themed with CSS custom properties. And what it took in the language: a rest
parameter (`component Button(variant, ...rest)`), so a component can be a thin layer over an
element, and `useId()`: [Component library](https://clarity-js.com/docs/ui).

**New in 1.4: TypeScript inside a component.** `state picked: Row | null = null`,
`component Card(title: string, tone?: Tone)`, typed actions, interfaces in the file. Where the
project is TypeScript every tool reads a component as TypeScript, and `clarity check` checks the
types of the whole project, the `.ts` files and the components together, with TypeScript's own
remarks at the line of the `.clarity` file: [TypeScript](https://clarity-js.com/docs/typescript).

**New in 1.5: a tool that ports React and three.js.** `npx @clarity-js/port src/` reads React
components, React Three Fiber scenes and three.js scripts and writes the Clarity components that
do the same, by rule. It compiles and lints what it writes and lists, with the line, what a rule
could not do; it does not guess. On a large code base it does the mechanical part and hands you
the rest as a list: [Porting from React and three.js](https://clarity-js.com/docs/porting).

**New in 1.6: `clarity gpu-check`.** `clarity check` reads components; only a GPU compiles a
shader, and WebGL2 and WebGPU do it with two compilers. With your application running,
`npx clarity gpu-check http://localhost:5173/` opens it twice in a real browser, draws your scene
once with each backend at the same moment of the game (`--frame 120`, or a recorded tape with
`--replay`), compares the two pictures, and names a shader the GPU refuses with its material, its
file and its line. Every result has its own exit code, so a build can tell a scene that differs
from a machine with no WebGPU:
[Your scene on WebGL2 and on WebGPU](https://clarity-js.com/docs/gpu-check).

**New in 1.7: what does each effect and light add?** The 3D tab of the devtools lists what a scene
really draws with (the bloom and every pass of its lens, and every light), each with a switch that
leaves your page's own values alone. *Hold this moment* stops the page's clock, *Compare* shows
that moment with a part and without it, and *Cost* draws the same pictures both ways and times
them: GPU time by the GPU's own clock where the browser has one, each clock by its name, and no
cost claimed inside the noise:
[What does each effect and light add?](https://clarity-js.com/docs/graphics#effects-and-lights).

**New in 1.8: many lamps.** Eight lamps come without asking; with `<Scene manyLamps={ manyLamps }>`
a scene can have hundreds. The picture is cut into cells, the lamps are sorted into the cells
their light reaches, and a surface adds up only the lamps of its own cell. The lamps that cast a
shadow stay among the eight, nearest the eye first. See it in
[Lantern Night](https://clarity-js.com/demos/LanternNight.html): two hundred paper lanterns afloat,
each one a real light.

**New in 1.9: physics.** A physics kit of Clarity's own, `@ozsarman/clarityjs/physics`: bodies
that fall, roll, slide, bounce and stack (spheres, boxes, capsules, planes and ground of
triangles), a character that walks among them, climbs steps and jumps, rays, contact events,
groups and masks, and bodies at rest that fall asleep. A step uses only arithmetic every engine
rounds alike, so the same steps give the same world on any machine, and a snapshot goes back to a
moment. `<Body of={ body }>` in `@clarity-js/gl` draws one. See it in
[Toy Chest](https://clarity-js.com/demos/ToyChest.html): tip the toys out, topple a tower, tidy up:
[Physics](https://clarity-js.com/docs/physics).

**New in 1.10: the interface in the scene.** `<Panel>` puts a part of your page's own interface
on a surface of the 3D scene: Clarity markup with its state, forms, focus and screen reader. Where
the browser has HTML-in-Canvas (Chrome), the DOM is drawn into the scene, hidden by what stands in
front of it, and the pointer finds its buttons where they are drawn; elsewhere the same DOM stands
in front of the scene, turned to where the surface is. With it come decals (`<Decal>`, a picture
pressed onto a mesh) and solid letters (`textShape`). See it in
[Ticket Hall](https://clarity-js.com/demos/TicketHall.html): a departures board and a ticket
machine you buy a ticket on, inside the scene.

**New in 1.11: urgent first, kept screens, a phone app.** `startTransition` and `deferred` draw what
you type at once and a heavy list a few milliseconds at a time behind it (in Chrome on an M4 Max, the
slowest frame after a key over 4000 rows: 266 ms plain, 1 ms deferred); `<list virtual>` makes only the
rows in view. `<activity>` keeps a hidden screen with its state, `viewTransition` animates any change,
`<fragment ref>` and `tracePerformance()` (Chrome's Performance panel) are there. `@clarity-js/ui` 1.4.0
has twenty-two components, a date picker and a command palette among them; `npm create clarity --
--mobile` makes an iOS and Android app with Capacitor. Six packages reach 1.0.0: forms, i18n, ssr,
testing, ai and secure. In the scene: reversed depth, baked light, joints, a car and cloth
(`@ozsarman/clarityjs/joints`), and a panel in the headset. See them in
[Windmill Lane](https://clarity-js.com/demos/WindmillLane.html): drive a cart through a farm gate on a
windy day.

**New in 1.12 to 1.17: a game engine, an agent, charts, server components.** Six releases, one for each step
of the roadmap after 1.11. `@clarity-js/engine` makes a game from a sentence and has bots play it before it is handed over;
`@clarity-js/agent` builds with your own model keys, in the terminal, in the editor or in an app of its own.
`@clarity-js/charts` draws Chart.js's configuration as accessible SVG, and `@ozsarman/clarityjs/animate` has
tweens, springs and timelines on a clock a test can hold. A component can run only on the server and send no
JavaScript, a page is prerendered with holes filled at request time, and one build goes to Vercel, Netlify,
Cloudflare, Node or a static host (`clarity deploy` puts it on Cloudflare Workers with one command). A page
runs under a strict Content-Security-Policy with Trusted Types. In the scene: water on the GPU, sprites and
tile maps, maps at a slant, worlds of blocks, land from a height map, shapes from formulas and splats. A solid
is said in a few lines and checked before it is kept (`clarity model lantern.solid`), then written as a
`.glb`, an `.stl`, a `.3mf` or a `.step`. See [the showcase](https://clarity-js.com/showcase): fifty-three worlds.

**New in 1.18: the event line.** Events between a page and its server, defined once for both
(`@ozsarman/clarityjs/events`). What a page sends is a claim: on the server every event passes a gate of five
checks (is it defined, is its data what the definition says, may this visitor send it, is it new, is it within
its limit) before a handler sees it, and who sent it comes from your session, never from the event. The page
calls `emit()` and hears the server with `on()`. This is the first of five steps
([ROADMAP.md](ROADMAP.md)): WebSocket, rules and where the log goes come next.

The five gaps named when 1.0 came out are closed, one with each release. After them came two tools
for whoever builds a scene: `clarity gpu-check` in 1.6, and the switches of the 3D DevTools in 1.7.
Measured against three.js r187, three things came next, one release each: many lamps (1.8),
physics (1.9) and a page's own interface drawn in the scene (1.10). 1.11 closed what was left against
React and three.js; 1.12 to 1.17 are what came after, and 1.18 begins the event line ([ROADMAP.md](ROADMAP.md)).

---

## Quick start

Scaffold a new app (Vite + routing + a working component):

```bash
npm create clarity@latest my-app
cd my-app
npm install
npm run dev
```

Every new project has an `AGENTS.md`, so a coding agent knows the project is written in
Clarity.js and where the skill for it is. You can also hand any assistant one file and say
what you want built: [clarity-js.com/clarity-skill.txt](https://clarity-js.com/clarity-skill.txt).

Or add the framework to an existing project:

```bash
npm i @ozsarman/clarityjs
```

```js
import { mount, signal } from '@ozsarman/clarityjs'
```

> The npm package name is `@ozsarman/clarityjs` (the unscoped `clarity-js` is
> Microsoft's analytics library). The brand, domain `clarity-js.com` and the
> repository are unchanged — only the npm identity is scoped.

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

## The contract, from the agent's side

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
context. That is the boundary the contract keeps.

---

## What is in the box

Beyond the reactive core and the AI layer, Clarity ships a full-stack toolkit — use
only what you need:

- **File-based routing** — `pages/` with dynamic `[slug]` routes, code-split (`scanPages`)
- **Server rendering** — SSR, SSG, ISR, islands; `useServerData()` for component-level data
- **Server actions** — `<form action={serverAction}>`, Express + edge adapters
- **Async state** — `createQuery` / `useFetch` / `createMutation` (SWR/TanStack-style)
- **Styling** — scoped CSS and CSS Modules (compile-time, no runtime CSS-in-JS)
- **Tooling** — `create-clarity`, test utilities (with Vitest), in-browser devtools,
  `clarity check`, `clarity types`, `clarity balance` and `clarity mcp`

- **3D** — `@clarity-js/gl`, Clarity's own renderer (WebGL2, and WebGPU where the browser has it) with no dependencies: a scene as
  markup bound to state, or built by hand down to the shader; glTF models, bones and animation
  (`packages/clarity-gl`)
- **Skills for coding agents** — [`skills/`](skills/README.md): eight Agent Skills. `clarity`
  teaches an agent the whole framework; seven more teach it to build 3D scenes, effects and
  whole games with the renderer, with recipes
  (particles, lightning, fire, water, a lens, model building, sound) you can also just copy.
  `npx skills add https://github.com/ozdemirsarman/clarity.js`

**Rules that run anywhere** — `@ozsarman/clarityjs/sim`: write a game's rules as a simulation
(`createSim`, seeded chance with `createRng`), and they play the same in the page, in a Node test
and under `clarity balance rules.js --seeds 24 --until "score >= 10"`, which plays the game once a
seed and tells you whether every seed can be finished, and in what time.

A small `createGameLoop()` helper also powers the DOM games on the
[showcase](https://clarity-js.com/showcase): the same reactivity drives more than forms.

---

## Documentation

Full guides and an API reference live at **https://clarity-js.com** (itself built
with Clarity.js). See also [CHANGELOG.md](CHANGELOG.md), [ROADMAP.md](ROADMAP.md) and
[GAP_ANALYSIS.md](GAP_ANALYSIS.md).

---

## Contributing

This is an open-source project, built in public. Issues, ideas and pull requests are
welcome at https://github.com/ozdemirsarman/clarity.js. Run `npm test` before submitting —
every test should stay green.

---

## License

MIT

---

*Created by Özdemir Şarman. Built in public, with heavy use of AI tooling — fittingly,
for a framework about humans and AI agents sharing the same UI.*
