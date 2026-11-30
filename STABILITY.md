# Stability

From 1.0.0 Clarity.js follows [semantic versioning](https://semver.org/spec/v2.0.0.html). This
file says what that covers, what it does not, and how the promise is kept.

## What is promised

Within a major version, what works keeps working, and means the same.

1. **The names each entry exports.** Every name of every entry of `@ozsarman/clarityjs`,
   `@clarity-js/gl` and `@clarity-js/audio` is on record in [`api/surface.json`](api/surface.json),
   with its kind: a function, a class, or a value (a constant, whatever it holds). A name on
   record stays, takes the arguments it took and answers as its type declaration says.
2. **The `.clarity` language.** A file that compiles with 1.0 compiles with every 1.x and does
   the same: `component` and its parameters, `store`, `state` and `async state`, `computed`,
   `ref`, `effect`, `action`, `beforeMount`, `onMount` and `onCleanup`, `style`, `server` data,
   `render` with `<when>`, `<else>`, `<list>` and slots, `on:`, `bind:` and `let:`, and the `ai:`
   directives.
3. **The AI contract.** What `ai:readable`, `ai:actionable`, `ai:forbidden` and the rest allow an
   agent, the shape of what an agent is told, the audit trail, and the tools `clarity mcp` offers.
4. **The command line.** The commands of `clarity` (`dev`, `build`, `bundle`, `check`, `types`,
   `format`, `lint`, `ssg`, `analyze`, `balance`, `mcp`) and their flags, and the flags of
   `npm create clarity`.
5. **In the renderer:** the props of every component; the scene's handle (`onCreated`); the names
   a shader of your own may use, as its README lists them (`LIGHTS`, `SKIN`, the `GLSL` pieces,
   the uniforms of the lights and of the camera); and the two formats the asset step writes
   (packed models and packed pictures), which every 1.x reads.
6. **Recordings.** A tape recorded by 1.x is read by every later 1.x, and a seed gives the same
   numbers: `createRng` and `createSim` do not change how they count.

## What is not

- **Names that begin with an underscore**, and anything not reached through an entry of a
  package. They are the packages' own and change freely.
- **What the compiler writes.** The JavaScript made from a `.clarity` file, its size, and the
  size of any bundle. The sizes are kept under budgets (`size-budget.json`); they are not promised.
- **The picture, pixel for pixel.** A release may draw the same scene a little differently: a
  better shadow, another rounding. The text of the shaders the renderer makes, the order of its
  draw calls and the attributes it leaves on its own elements can change too.
- **The devtools' own screens** and the messages they pass to the browser extension.
- **A bug.** Behaviour that contradicts the documentation is put right, in any release.
- **What is in the repository and not on npm.**

## What has not been tried

A promise about names is not a promise about every device. Said plainly:

- **WebGPU** (`<Scene backend={ webgpu }>`) is tested on every push on a software GPU, and was
  tried on an Apple M4 Max in Chrome and on an iPhone 17 Pro in WebKit. It has not been tried in
  Firefox, on Android, or on GPUs of other makers. WebGL2 is the default and stays so.
- **WebXR** (`<Scene xr={ immersive }>`) is tested with a headset that is not there: every call
  the browser is asked, each eye's picture, a controller's ray and its trigger. **No real headset
  has run it yet: 1.0.0 went out without that trial.** The page to try one with is
  [the WebXR check](https://clarity-js.com/demos/XrCheck.html).

[The WebGPU check](https://clarity-js.com/demos/GpuCheck.html) and the WebXR check write a
report of what a browser makes of each. Before a release they are opened on a phone and in a
headset (see [PUBLISHING.md](PUBLISHING.md)). For 1.0.0 they were not opened again: the phone's
report is 0.17's, and there is none from a headset. The changelog entry of 1.0.0 lists what was
tried and what was not.

## Versions

- **Patch** (1.0.x): fixes. Nothing new to learn.
- **Minor** (1.x.0): new names, new props, new directives. Nothing that worked stops working.
- **Major** (2.0.0): anything that removes a name, changes what it takes or gives, or changes
  what a `.clarity` file means.
- **Before a name goes** it is marked `@deprecated` in the type declarations and in the
  documentation for at least one minor release, and says so once in the console while developing.
- **The four packages** reached 1.0.0 together: `@ozsarman/clarityjs`, `@clarity-js/gl`,
  `@clarity-js/audio` and `create-clarity`. After that each has its own number. Any 1.x of the
  renderer and of the audio package works with any 1.x of the core that is as new or newer than
  the one it was released with.
- **Node** 18 or later for the tools. Browsers that have ES2022 and, for 3D, WebGL2.

## How it is kept

- `node scripts/api-surface.mjs` reads every export from the source and compares it with
  `api/surface.json`. A unit test does the same on every push: a name cannot leave, change its
  kind or join unnoticed. `--write` records a new name, and the changelog says so.
- Every exported name has a type. The renderer's and the audio package's declarations are
  written by hand, and a unit test holds them to what is exported, name for name. In the core,
  `types/index.d.ts` is written by hand and says the most; every other name is declared from the
  source and its JSDoc (`node scripts/gen-types.mjs` writes `types/gen/`), each entry of the
  package points at its own declarations, and a unit test finds any name that has none. The
  declarations read from the source are as exact as its JSDoc: where that says little the type
  is wide. They pass TypeScript's own check of declaration files (no `skipLibCheck` needed), with
  neither Node's types nor TypeScript's installed.
- Every 3D test in a browser runs on both renderers, and stored pictures are compared with a
  small tolerance.
- [CHANGELOG.md](CHANGELOG.md) says what each release changed, under Added, Changed, Fixed and
  Removed.
