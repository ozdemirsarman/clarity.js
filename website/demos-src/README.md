# Clarity.js showcase demos — sources

These are the sources of the self-contained demo pages the website serves at
`/demos/<Name>.html` (linked from `pages/showcase.clarity`). The built pages live in
`website/public/demos/` and are committed, so the site build does not need to compile them.

## Rebuild

```sh
cd website
npm run build:demos                 # all eleven demos
npm run build:demos -- ShopCart     # just one (or several, space-separated)
```

`scripts/build-demos.mjs` compiles each `src/<Name>.clarity` with the compiler in this repo
(`../src/index.js`), bundles the repo runtime (`../src/runtime.js`), the helper modules and the
component into one tree-shaken ES module with esbuild (shipped with Vite), and writes
`public/demos/<Name>.html` with `styles.css` inlined. Imports of `./clarity-runtime.js` — from
compiled components and from the helpers — all resolve to the same runtime instance.

After rebuilding, open a page directly (`file://` works) or run `npm run dev` and visit
`/demos/<Name>.html`. Commit the regenerated HTML together with the source change.

## Layout

| Path | What |
|---|---|
| `src/<Name>.clarity` | One file per demo; the top-level component `<Name>` is mounted into `#app`. |
| `src/*Helpers.js` | Plain-JS helpers a demo imports (chart adapters, streaming, BroadcastChannel sync, AI-bridge glue, SVG math). |
| `styles.css` | Shared dark theme, inlined into every page. |
| `compare/Todo.clarity`, `compare/Todo.jsx` | The same Todo app in Clarity and React (source for the React ↔ Clarity comparison; not built by the script). |
| `RUNTIME_BUGS.md` | History: runtime/codegen bugs these demos hit under 0.7–0.8 and the workarounds used. |

To add a demo: put `src/<Name>.clarity` here, add `{ name, title }` to `DEMOS` in
`scripts/build-demos.mjs`, rebuild, and link it from `pages/showcase.clarity`.

## The demos

| Demo | Highlights |
|---|---|
| **OpsDashboard** | Zero dependencies. Hand-drawn SVG sparklines, radial gauges, live bars, service grid. Updates every 1.5 s. |
| **ShopCart** | Add to cart, quantity +/−, live subtotal / discount / shipping / total, free-shipping hint. |
| **UIKit** | Button, Badge, Avatar, Card (slot), Tabs, Accordion, Modal, Toast, Dropdown, Switch. |
| **FormBuilder** | Add/edit/reorder/remove fields, required toggle, live preview by field type, JSON schema export. |
| **KanbanBoard** | HTML5 drag and drop (`on:dragover.prevent` / `on:drop`) across Todo / Doing / Done; add and delete tasks. |
| **RealtimeBoard** | Multi-tab live cursors and a shared counter over `BroadcastChannel` — open the page in two tabs. |
| **ChatStream** | Assistant replies stream in token by token via `streamHelpers.js` callbacks. |
| **AIAgentConsole** | An agent drives a real component through the runtime AI bridge (`aiDiscover` / `read` / `act`, `getAIAuditLog`): allowed reads and actions succeed, `ai:forbidden` fields and undeclared actions are blocked and audited. |
| **OrbRun** | 3D arcade game written as markup on `@clarity-js/gl`, Clarity's own renderer (no three.js on the page): `<Mesh>`, `<Group>` and lights are components bound to signals, `<list>`s of orbs and sentinels, one `frame()` callback, input from keyboard / gamepad / touch joystick. An AI pilot plays only through `ai:readable` / `ai:actionable`; `window.clarity` exposes the same contract and the clock (`pause`, `step`, `advance`) to outside agents. Built minified into one file (`public/demos/OrbRun/`). |
| **CoralLight** | Underwater game on `@clarity-js/gl`, Clarity's own renderer (no three.js on the page): a young sea turtle restores a bleached reef by finding seven light pearls. Procedural reef (instanced corals, seagrass, boulders: `src/reef/shape.js` joins tubes, domes and fins into one geometry per kind), one lit shader with caustics, sway and a bleached→healed colour spread switched on where they belong (`materials.js`), god rays, marine snow, bloom and grading, schools of fish that face where they swim, a shark that hunts, an eight-species field guide, a Web Audio soundscape, touch controls. The pearls, HUD, clock, input and the AI contract (`ai:readable` … `ai:actionable = [dive, swim]`) are Clarity; the "AI diver" plays through that contract. Code in `src/reef/`. |
| **Serpentine** | Eight snake species in one living knot, on `@clarity-js/gl`, Clarity's own renderer (no three.js on the page). A live particle simulation (`src/serpentine/sim.js`): each head is steered and lays a bend-limited path that its body crawls along, over and under the others; snake–snake collisions in a spatial hash, struts that stop a body folding, a grabbed snake hangs like a rope. The body that is drawn (`snake.js`) is a second, persistent chain relaxed towards the simulation: rigid skull, no bend tighter than the body allows, no joint faster than a snake. Bodies are GPU-built tubes read from a per-frame float texture, with procedural per-scale skin (imbricate scales, keels, ventral scutes, head shields, eyes with slit or round pupils painted into the skin), thin-film iridescence (sunbeam snake, rainbow boa) and flicking forked tongues. The light is `light.js`: a key light with soft shadows, a rim light, and the studio the scales mirror — a pale room with six soft boxes written as a function of direction, so there is no environment map to load — under a layered surface (matte, GGX highlight, clear coat, thin film). A custom lens pass does depth of field, AO and grading. Opens on the whole knot — grown ahead of time by the same simulation with `node scripts/bake-serpentine.mjs [seed]` → `src/serpentine/knot.js` — then a cinematic camera visits each snake; tap-to-focus, photo button, Web Audio rustle and hiss. AI contract: `ai:readable = [hero, snakes, held, cinematic]` (`hero` −1 = the knot), `ai:actionable = [focus]`. |
| **Lightkeeper** | A lighthouse game on `@clarity-js/gl`, Clarity's own renderer: no three.js on the page. The rules live in `src/lightkeeper/sim.js`, plain JS: boats steer round the rocks their skippers have seen, and a rock is seen only when the beam has been on it. `scripts/lightkeeper-balance.mjs` plays whole nights in Node to keep it fair (dark: most boats lost; the built-in keeper: none). The sea is one fan mesh with Gerstner swells; wakes and the glowing plankton are a feedback texture; the beam is ray-marched inside its cone only, with a shadow map cutting shafts behind boats (`src/lightkeeper/lens.js`). Stone, paint and iron are lit by one small shader chunk (`LIT` in `src/lightkeeper/glsl.js`: sky, moon, lamp, porch light, flares, fog); the headland with its lighthouse is one mesh, the night's rocks another, every lamp one instanced draw. `ai:actionable = [start, aim]`: an agent keeps the light with the verbs a person has. |
| **Dustup** | A one-thumb desert chase on `@clarity-js/gl`, Clarity's own renderer: no three.js on the page. The rules live in `src/dustup/sim.js`, plain JS with no three.js: a rider chases only what he can see, and the dust a sliding car throws is opaque to him. `scripts/dustup-balance.mjs` drives whole evenings in Node to keep it fair (the built-in driver reaches nightfall in most runs; the same driver without dust almost never does). The renderer draws the very puffs the rules use: they are added into a top-down dust map, the ground and every object read it for long dust shadows, and the air is ray-marched through it with the sun's shadow map (`src/dustup/lens.js`). `ai:actionable = [start, steer]`. |
| **TeaStorm** | "Storm in a Tea Glass": four kinds of weather in one glass of tea, each with a second face when the tea is stirred (steam / whirlpool, thunderstorm / waterspout, frost / blizzard, flambé / fire whirl). The showcase of the skill pack in `/skills`: `teastorm/weather.js` is eight pools of `particles.js`, `bolt.js` and `flame.js`; the tea's surface reads `ripples.js`; `teastorm/engine.js` draws through `lens.js` and times a strike with `juice.js`; the glass, saucer and spoon are turned on `build.js`'s lathe; the shaders are built from `chunks.js`; the sound is `sfx.js`. All imported from `/skills` unchanged. The weather itself is `teastorm/sim.js`, plain seeded JS that the E2E test brews in Node. `ai:actionable = [start, setWeather, stir, tap]`: the built-in agent meets all eight through the contract. |
| **Lagoon** | "The Lagoon Wakes": a reef lagoon seen from the air, and a food web started from the bottom. The rules are `lagoon/sim.js`, plain seeded JS: plankton drifts with the current, corals open where it passes, fish come for it, a manta and a turtle follow, sharks come for the fish, and two sharks over a reef in full colour bring a pod of orcas, one of which leaps. The E2E test tends it in Node and in the page. The picture is put together from the skill pack in `/skills`: the bottom is the sim's own shape as one mesh, drawn twice (the bed, and the surface over it); `ripples.js` bends what is under the water and carries wakes and foam; caustics are the curvature of seven small waves (`lagoon/glsl.js`); every animal is modelled in code from lathes and plates with `build.js` and swims in the vertex shader (`lagoon/creatures.js`); fish, corals and the shadows on the sand are instanced; spray, mist and plankton are `particles.js`; the picture goes through `lens.js`; the sound is `sfx.js`. `lagoon/corals.js` models thirteen kinds of coral the way each grows (staghorn and table Acropora, Montipora, Pocillopora; brain, hammer, torch, bubble and plate corals; toadstool and finger leathers, a sea fan, pulsing Xenia): every corner knows the point it hangs from, so polyps draw in, tentacles sway and hands pulse in the vertex shader, colonies grow where the water has been fed, and at night the living tissue fluoresces. The eye zooms and pans from the air and dives under the surface (`lagoon/engine.js`); the same materials answer from above and from below, with light shafts and the sky seen through the surface; four hours of the day change the sun, the sky and the lens. `ai:actionable = [start, feed, splash, look, dive, setTime]`: the built-in agent brings all seven through the contract. |
| **Yelkovan** | "Yelkovan: Storm Islands", a vertical flight game in six sectors with two guardians, made by Codex. Not a `.clarity` component and not the renderer: `h()` and signals from the runtime for the cabinet round the picture, `createGameLoop` and `createInput` for the flight, and a 2D canvas painted by `yelkovan/sky.js`. The rules are `yelkovan/world.js`, plain JS; `yelkovan/pilot.js` is a pilot that flies with a player's controls, and `?qa=1` puts it in reach of a test (`window.yelkovanQA`). Every picture and sound is made in code. Built as a page of its own (`PAGES` in `scripts/build-demos.mjs`). |
| **AnalyticsDashboard** | Clarity wrapping Chart.js, ApexCharts and ECharts via `ref` + `onMount` + `effect` + `onCleanup`. The only page with external files: the three chart libraries load from cdnjs / jsDelivr, so it needs a network connection. |

## Notes

- Chart-library config lives in `src/chartHelpers.js`: Clarity owns the reactive data and the
  lifecycle, the adapter owns library-specific option objects. This is the recommended pattern for
  wrapping any third-party library.
- OpsDashboard and AnalyticsDashboard are single components with all data in local state. That
  layout dates from a pre-0.8.1 bug (props were not unwrapped inside a child's computeds) and is
  kept because it works and keeps the pages unchanged.
