# Roadmap

Where Clarity.js is, and what comes next. Each release has one focus and a gate it has to pass.
The detail of what shipped is in [CHANGELOG.md](CHANGELOG.md); this file is the plan.

## Where things stand

| | |
|---|---|
| On npm | **`@ozsarman/clarityjs` 1.23.0** (24 December 2026: `clarity mobile`, with `@clarity-js/mobile` 0.1.0, new, and `create-clarity` 1.19.0). From 1.18.0 to 1.22.1 (6 to 12 December 2026): the event line, with `@clarity-js/ssr` 1.4.0 and `@clarity-js/gl` 1.8.0. From 1.17.0 (5 December 2026): `@clarity-js/gl` 1.7.0, Clarity's own renderer; `@clarity-js/charts` 1.1.0, `@clarity-js/engine` 1.0.0 and `@clarity-js/agent` 0.2.0, new with it; `@clarity-js/audio`, `forms`, `i18n`, `testing`, `ai` and `secure` (1.0.1); the `create-clarity` scaffolder, which has `--game` and `--mobile` and writes `AGENTS.md`; `@clarity-js/language-server`, `eslint-plugin-clarity`, `rollup-plugin-clarity` and `webpack-loader-clarity` (1.4.1); the component library `@clarity-js/ui` (1.4.1); and the porting tool `@clarity-js/port` (1.5.1). The API is frozen: [STABILITY.md](STABILITY.md) |
| After 1.0 | One gap closes with each release: **1.1 editor support (done)**, **1.2 plugins for webpack and Rollup (done)**, **1.3 a component library, `@clarity-js/ui` (done)**, **1.4 TypeScript inside a component (done)**, **1.5 a tool that ports React and three.js code, `@clarity-js/port` (done)**. The five gaps named when 1.0 came out are closed. After them, two tools for whoever builds a scene (below): **1.6 `clarity gpu-check` (done)** and **1.7 effects and lights in the 3D DevTools (done)**. Then three things measured against three.js r187: **1.8 many lamps (done)**, **1.9 physics (done)** and **1.10 the interface in the scene (done)**. **1.11 (done)** closed what was left against React and three.js. Then six more, each a release: **1.12 water, fast bodies, a playground and a scene editor (done)**, **1.13 charts and animation (done)**, **1.14 server components, partial prerendering and deploy adapters (done)**, **1.15 a strict Content-Security-Policy, an MCP server that makes and a Blender add-on (done)**, **1.16 a game engine for AI agents (done)** and **1.17 Clarity Agent and the other ways a game is made (done)** |
| On `master` | The same. The site at [clarity-js.com](https://clarity-js.com) runs `master` |
| Published by hand | The renderer, the audio package, the component library, the six 1.0 packages, `create-clarity`, the language server, the ESLint plugin and the VS Code extension. CI publishes the core; these follow it as the last step of a release |
| Gone | `@clarity-js/three` and `@clarity-js/fx` 0.1.0 wrapped three.js. They are out of the repository and deprecated on npm |

One decision shapes everything below. On 27 November 2026 Clarity stopped depending on three.js:
all 3D is drawn by `@clarity-js/gl`, which has no dependencies. Every 3D page on the site was moved
to it the next day. The largest of them downloads 58 KB of JavaScript, gzipped.

## 0.13 — Clarity's own renderer

*Shipped in 0.14.0. It was not published on its own.*

- [x] `@clarity-js/gl`: a WebGL2 core with programs, instancing, textures, render targets, a shadow
      map, cameras and lens passes (bloom, feedback, automatic resolution)
- [x] Scenes as markup bound to signals: `<Scene>`, `<Mesh>`, `<Group>`, `<Primitive>`, `<Model>`,
      `<Camera>`, lights. Or built by hand, down to the shader
- [x] Lit materials (standard and basic), lights, a sun shadow, image textures, and sphere, cone,
      torus and lathe shapes
- [x] glTF and GLB models with skeletons and animation, loaded by Clarity's own loader
- [x] All five games moved off three.js. Two new pages made with the renderer: *Storm in a Tea
      Glass* and *The Lagoon Wakes*
- [x] A skill pack so coding agents can write for the renderer (`/skills`)
- [x] Type declarations for `@clarity-js/gl`, and recovery when the browser takes the WebGL
      context away
- [x] The simulation kit, `@ozsarman/clarityjs/sim`: rules as plain functions, seeded chance, and
      `clarity balance` to play a game many times in Node and check it can be won
- [x] **Breaking.** `ai:actionable` is the whole list. An agent can call only what is listed

The gate: every 3D page runs without three.js, in the browser tests and on a real phone.

## 0.14 — Hands, replays and one quality dial

*Shipped as 0.14.0 on 28 November 2026, with one thing left that happens on npm.*

- [x] Picking by ray against triangles, pointer events on meshes (`on:click`, `on:pointerover` and
      the rest), and an orbit control
- [x] Recording and replay: a run is its seed and its inputs, and plays back the same every time
- [x] Golden-frame tests: a scene at a fixed time is compared with a stored picture
- [x] One `quality` signal that sets resolution, shadows, effects and step counts together
- [x] Signals bound straight to shader uniforms
- [x] Shaders that change during development without the scene or the game losing its state.
      Component hot reload, which had stopped working, re-mounts with state again
- [x] `@clarity-js/three` and `@clarity-js/fx` marked deprecated on npm

The gate: a run recorded with real keys on a real clock replays on a fresh page to the same state
and the same picture. The browser tests do this on every push. A stored picture is compared with a
small tolerance, since two GPUs do not round alike.

## 0.15 — Models, materials, voxels and splats

*Shipped as 0.15.0 on 29 November 2026.*

- [x] Physically based materials and light from an environment map: `<Environment>`, a sky made
      in code or a `.hdr` panorama
- [x] Voxels: a world of blocks drawn in chunks, where a changed block re-meshes only its own
      chunk, with picking and edits while the game runs. Volumes (cloud, smoke, fire) read from
      OpenVDB files come with it
- [x] Gaussian splats: a captured scene loaded and drawn beside ordinary meshes
- [x] Upscaling of Clarity's own, the job DLSS does in native engines: the scene is drawn small
      and enlarged with a sharpening pass, then by an upscaler that also uses earlier frames. It
      is one more row on the `quality` dial and runs on any GPU, phones included. DLSS itself is
      NVIDIA's and does not reach the browser
- [x] A skill for making a whole game: from an idea to a game that is played, replay-tested and
      balanced (`skills/clarity-game`)
- [x] `<Text>`, `@clarity-js/audio`, particles on the GPU
- [x] More input: tilt, several fingers at once, vibration. `npm create clarity -- --game`
- [x] An MCP server so outside agents can play any Clarity game (`clarity mcp`), and
      `describeView`, which says what is on screen
- [x] Accessible 3D: meshes that take focus, answer the keyboard and carry a label for screen
      readers

The gate: the game that `--game` makes is installed, tested, built and played in the browser
tests on every push: by a click, by keys, and by an agent outside the page over MCP. Not done
before the release: a trial on a real phone and with a real screen reader, neither of which the tests have.

## 0.16 — WebGPU

*Shipped as 0.16.0 on 29 November 2026.*

- [x] A second back end: WebGPU, with WebGL2 kept as the fallback. `<Scene backend={ webgpu }>`;
      the same renderer, so everything in the package draws through either
- [x] One shader source for both targets: shaders stay GLSL, and the package translates them to
      WGSL itself
- [x] Compute: one GLSL step for every element of a set, a compute pass on WebGPU and transform
      feedback on WebGL2
- [x] An asset step in the build (`@clarity-js/gl/assets`): models packed to about a seventh of
      their size, pictures packed the way GPUs keep them (BC and ETC2), and a model's nodes,
      materials and clips as names TypeScript knows
- [x] 3D islands: a still frame from the server, the scene when it comes into view

The gate: every 3D browser test passes a second time drawn with WebGPU, the eight worlds among
them; compute gives the numbers JavaScript gives, on both renderers; a real Vite build packs a
model and a picture, and a GPU reads them. All of that holds on every push, on a software GPU,
and was run once on a real one: an Apple M4 Max, in Chrome. Not done: GPUs of other makers,
phones, Safari and Firefox. So WebGL2 stays the default, and the worlds on the site take `?gpu`
to be drawn with WebGPU.

## 0.17 — What is left before the API is frozen

*Shipped as 0.17.0 on 29 November 2026.*

What every scene needs, and what 0.16 left open. Decided on 29 November 2026: these are gathered
into one release, and 1.0 follows it.

- [x] Frustum culling: what is off the screen is not drawn, in the picture and in the shadow pass
- [x] Picking for instances: a click says which copy it landed on
- [x] Animation: any number of clips mixed by weight, kept in step, and a small state machine
      over them
- [x] Cascaded shadows for the sun: sharp near the camera, and still there far away
- [x] WebGPU tried on a phone and in Safari's engine, with a page written for the trying
      ([`/demos/GpuCheck.html`](https://clarity-js.com/demos/GpuCheck.html)). An iPhone 17 Pro
      (iOS 27.2, WebKit) draws the eight worlds with WebGPU at the pace of its screen and takes
      all 128 shader programs; nothing had to be put right
- [ ] The same in Firefox, on Android and on GPUs of other makers: not tried. It goes on into 1.0

The gate: a scene of thousands of meshes, most of them off the screen, is drawn in a browser test
and its draw calls are counted; a character walks, runs and jumps through the state machine in a
test; blocks near and far keep their shadows, on both renderers. All of that holds on every
push. The phones and the other browsers are tried by hand, since the tests have neither.

## 1.0 — A stable API

*Shipped as 1.0.0 on 30 November 2026.*

- [x] The public API is frozen and follows semantic versioning. Every exported name is on record
      (`api/surface.json`) and a test holds the source to it; [STABILITY.md](STABILITY.md) says
      what is promised and what is not
- [x] A 3D tab in the devtools that answers "why was this frame drawn?": who asked for each
      picture, in words, and whether the scene is at rest
- [x] The WebXR decision is made and carried out: yes. `<Scene xr={ immersive }>` takes a scene
      into a headset, VR or AR, with hands that point and press. Tested with a headset that is
      not there
- [x] Hands, surfaces and a lens in the headset: `<XRHand>` (a hand the headset sees itself:
      drawn, a node on any joint, a pinch), `<XRHitTest>` (the floor, a table or a wall in AR,
      with anchors), and a scene's lens drawing each eye in VR
- [ ] WebXR tried in a real headset, with [`/demos/XrCheck.html`](https://clarity-js.com/demos/XrCheck.html)
- [x] What every release is tried on by hand is written down ([PUBLISHING.md](PUBLISHING.md)): an
      iPhone in Safari, an Android phone in Chrome, a headset
- [ ] WebGPU tried in Firefox, on Android and on GPUs of other makers (from 0.17)
- [x] Left open by 0.17 and 0.16: a soft change between shadow cascades; the asset step reads
      `.gltf` with its files beside it and JPEG pictures, and packs the pictures inside a model
      for the GPU

The gate: the source and the record of the surface agree on every push; a scene goes into a
headset that is not there and each eye's picture is read back; and the check pages have been
opened on a phone and in a headset, with their reports in the changelog. **1.0.0 went out
without the last part**: no headset has run it, and the phone's report is 0.17's. The two boxes
above stay open, and the changelog and [STABILITY.md](STABILITY.md) say what that leaves
unproven.

## Breadth: in 1.0, and after it

What three.js has and `@clarity-js/gl` had not, feature by feature. What is ticked was written
while 1.0 waited and shipped with 1.0.0; what is open is the list from here on. Nothing here
changes a name that 1.0 froze, it adds.

**Headset**
- [x] WebGPU in a headset, where the browser has the WebXR/WebGPU binding (experimental in the
      Quest browser in 2026); WebGL2 everywhere else. Written against the draft and tested with
      a binding that is not there: it has not run in a headset
- [x] The room itself: its planes and meshes, which hide what is behind them (a real table
      hides a virtual ball), and the light estimated in it (`<XRRoom>`, `xrRoom()`): written
      from the WebXR modules, not yet tried in a real headset
- [x] The headset's own picture of depth (depth sensing): what walks into the room hides too (`<XRDepth>`;
      held to a made-up headset, like the rest of WebXR here)
- [x] A fingertip that touches (pokes) a mesh, and a hand that grabs (`<XRTouch>`, `<XRGrab>`)

**Light and shadow**
- [x] Spot lights, with shadows
- [x] Shadows from point lights (one point light, or six cones, share a map of six tiles)
- [x] Eight lamps in a scene (there were four)
- [x] Area lights (a lit rectangle), with soft shadows (`<AreaLight shadows={ areaShadows }>`)
- [x] Shadows from more lamps at once than six tiles hold: every lamp can have one

**Materials**
- [x] A clear coat and the sheen of cloth: `physical()`, and from a model's own extensions
- [x] Glass that bends what is behind it (`glass()` and the `refraction()` pass), a film of
      colours and brushed metal (`physical()`)
- [x] An ambient-occlusion picture, from a model or by hand
- [x] Toon, matcap and normal materials; a shape as its wires (`wires()`)
- [x] Anisotropic filtering
- [x] A video or a canvas as a texture (`videoTexture()`)
- [x] Reflections of the scene itself, looked at when asked (`<ReflectionProbe>`); every frame:
      see below

**Models**
- [x] Morph targets (faces, blends) and their animation
- [x] The cameras and lights stored in a glTF, as data with their nodes (emissive strength was
      read already)
- [x] Models packed by meshoptimizer (gltfpack): a decoder of the package's own, from the
      Khronos specification; and `KHR_texture_transform`
- [x] glTF's physical extras (a clear coat, sheen, a film of colours, brushed metal, light
      through glass) and a mesh drawn many times (`EXT_mesh_gpu_instancing`)
- [x] OBJ (with its MTL), STL and PLY: `loadOBJ()`, `loadSTL()`, `loadPLY()`
- [x] KTX2 files: the container, levels plain or squeezed with Zstandard (a decoder of the
      package's own) or zlib; plain pictures, floats, and BC1 / BC3 / ETC2 kept packed
      (`loadKTX2()`, `unzstd()`)
- [x] UASTC pictures (Basis Universal's high-quality kind) in KTX2, opened to pixels by a
      decoder of the package's own (`decodeUASTC()`), and with them glTF's
      `KHR_texture_basisu` (`useKTX2()`)
- [x] ETC1S / BasisLZ pictures (Basis Universal's small kind, the one most `.ktx2` files made
      for the web hold) in KTX2, opened to pixels by a decoder of the package's own
      (`decodeETC1S()`), with a second slice as alpha or as the second of two numbers
- [x] ETC1S pictures of colours alone kept packed where the GPU reads ETC2: their blocks as
      ETC1 blocks, every level (`packETC1S()`)
- [x] UASTC pictures kept packed where the GPU reads ASTC: their blocks as ASTC 4 × 4 blocks,
      every level (`packUASTC()`), held to an ASTC reader written from the standard
- [x] UASTC pictures kept packed where the GPU reads BC7 and not ASTC (desktops): their blocks
      as BC7 blocks, every level (`bc7UASTC()`); near, not exact, and measured against a BC7
      reader written from the specification
- [x] KTX2 files of BC7 blocks and of ASTC blocks of 4 × 4: given to the GPU as they are where
      it reads the kind
- [x] ETC1S pictures of colours alone kept packed where the GPU reads BC and not ETC2
      (desktops): their blocks as the nearest BC1 blocks, every level (`bcETC1S()`); near, not
      exact
- [x] ETC1S pictures with alpha kept packed: ETC2's blocks of sixteen bytes where the GPU reads
      ETC2 (colours exact, alpha near), BC3's on desktops (near)
- [x] KTX2 files of BC4 and BC5, of BC6H, of floats packed three to a word (R11G11B10, RGB9E5), of ASTC in
      other blocks (BC6H and those ASTC blocks not yet tried on a GPU that reads them)
- [ ] Pictures of two numbers in Basis kept packed (EAC, BC5); ASTC with a wide range of light; cube maps
      and arrays from KTX2; texture video
- [x] Draco meshes (`KHR_draco_mesh_compression`): a decoder of the package's own, written from
      the bitstream specification, fetched only by a model that needs it; held to Draco's own
      sample files and to thirteen of Khronos's sample models
- [x] A `.drc` file on its own (`loadDRC()`), and Draco point clouds told in order
- [x] Draco point clouds packed as a k-d tree (the format's specification does not describe them: read
      from Draco's own decoder, and held to a file its encoder made)
- [x] The pictures of glTF's physical extras (a coat's, a film's thickness), its material
      variants, specular and dispersion
- [x] An OBJ's lines and curves: `l`, and free curves (Bézier, B-spline, cardinal, weighted too) cut into
      stretches, drawn as thin lines (`model.lines`). Its points and free surfaces are not read

**The lens**
- [x] A ready lens: `createLens()` (glow, exposure, the film curve, vignette, grain)
- [x] Passes for the lens: ambient occlusion in screen space, depth of field, an outline around
      what is picked, edges smoothed after the fact (FXAA), grading (brightness, contrast,
      saturation, a `.cube` or strip table of colours), and a pass of your own (`lensPass`)
- [x] Reflections in screen space (`reflections()`), and the blur of a moving camera
      (`motionBlur()`)
- [x] Motion blur for things that move by themselves (`motionBlur({ objects: true })`)
- [x] Edges smoothed over several frames with a lens: `taa()` (the upscaler does this on its own)

**Shapes and lines**
- [x] Capsule, ring, disc, tube along a curve, a flat shape pushed out (extrude, with holes),
      torus knot, the other regular solids
- [x] Curves (Catmull-Rom, Bézier, straight, joined) to move along and to build from
- [x] Lines with width, dashed lines, sprites that face the eye
- [x] Levels of detail; planes that cut a mesh open
- [x] Bevelled edges on a pushed-out shape; text as a solid (`extrude` and `textShape` take `bevel`)

**Large scenes and light that bounces** (three.js core has none of these either)
- [x] See-through things drawn right whatever order they come in (order-independent
      transparency): `transparency()`, sums weighted by nearness, with nothing changed in the
      scene
- [ ] For see-through things: surfaces laid exactly one over the other where a few overlap
      (peeling them layer by layer), their edges smoothed, and their own depth for the passes
      that read it
- [x] Visibility worked out on the GPU, for meshes drawn in copies: a copy outside the picture
      or behind something else is not drawn, decided in a compute pass with the count kept on
      the GPU (WebGPU; with WebGL2 the page leaves out what is outside the picture)
- [ ] The same for meshes that are not copies (many draws gathered into one), copies that hide
      other copies, and shadows culled by the light's own view
- [x] Virtual geometry: a mesh cut into clusters with coarser clusters over them, the ones to
      draw chosen for every picture by the error that would show; a compute pass with WebGPU,
      the page with WebGL2; no holes between levels
- [x] Virtual geometry fetched piece by piece: a mesh packed into one file, the coarsest first,
      its pages fetched by byte range as the eye needs them, whole at every moment
      (`packClusters()`, `loadClusters()`)
- [ ] For virtual geometry: hard edges and pictures kept through the levels, what has come
      given back when the eye moves away, the clusters hidden behind other things left out,
      many meshes in one draw, clicks
- [x] Light that bounces from surface to surface with nothing baked (dynamic global
      illumination), one bounce: `bounce()` from what is in the picture, in the same frame;
      `lightProbes()` from a grid of points looked at again a few a frame, which also carries
      what is out of sight and is held back by walls
- [x] More than one bounce: probes that see each other's light (`lightProbes({ further })`),
      settling where the sum of the bounces says
- [ ] For light that bounces: what surfaces are made of (so dark things take less), shiny
      bounces, and probes placed by the scene itself

**Surfaces and light** (continued)
- [x] A video as a texture (`videoTexture`)
- [x] A reflection probe: the scene as its own surroundings, looked at when asked
      (`<ReflectionProbe>`)
- [x] Light through glass, bent, tinted and frosted (`glass()` and the `refraction()` pass)
- [x] A film of colours on a surface, and brushed metal (`physical()`: `iridescence`,
      `anisotropy`)
- [x] A light with an area: a glowing rectangle (`<AreaLight>`, `areaLight()`)
- [x] Shadows from a light with an area: soft, sharp where things touch (`areaShadows`)
- [x] Area lights of other shapes (a disc, a tube); glass
      seen through glass, and colours that part in it; a film whose thickness comes from a picture
- [x] A brushing whose direction comes from a picture (`physical({ anisotropyMap })`, and a model's
      `anisotropyTexture`)
- [x] A reflection probe that looks again every frame, worked out on the GPU (`<ReflectionProbe live>`)
- [x] Several probes, each for the things near it: every mesh mirrors the nearest probe, chosen as it is
      drawn. (Two probes are not blended where their reaches meet: a thing changes surroundings halfway)

**Cameras and controls**
- [x] An orthographic camera in a scene: `<Orthographic />`, which follows the zoom of the
      control beside it
- [x] On foot (with pointer lock if asked, and a stick on touch screens), in flight, and over a
      map: `<Walk>`, `<Fly>`, `<MapControls>`
- [x] A handle to move, turn and scale a thing (`<Handle>`); dragging (`<Draggable>`)
- [x] Helpers to see what is there: axes, a grid, a box round a thing, what a camera sees
- [x] Helpers for a skeleton and for each kind of lamp (`<Bones>`, `<Lamps>`); a handle on several things at
      once (`<Handle of={ [a, b] }>`)

What `@clarity-js/gl` has and three.js core has not: Gaussian splats, OpenVDB volumes, voxels,
an upscaler, particles on the GPU as a component, signed-distance text, 3D that a screen reader
and an agent can read, scenes that draw only when something changed and say why, one quality
dial, recording and replay, an asset step in the build, and 3D islands.

## After 1.5 — two tools for whoever builds a scene

Both come from building three playable scenes with Clarity. A shader used `cast` as a name: the
component passed `clarity check`, and the scene could not be drawn on a real GPU. Showing that
glass looked the same on WebGL2 and on WebGPU took browser code written for that one project. And
finding out what refraction, an area light and bloom each add to the picture meant changing the
scene's code.

### 1.6 — `clarity gpu-check`: your own scene on WebGL2 and on WebGPU

- [x] `npx clarity gpu-check <url>` opens the scene of a running app in two clean browser contexts,
      one asked for WebGL2 and one for WebGPU, draws the same moment in both, compares the two
      frames, and says the result in one line (`--out` writes both frames, the difference and
      `report.json`; `--json` for a machine).
- [x] The backend that was asked for and the one the scene really used are told apart: WebGPU that
      fell back to WebGL2 is not "both passed", and WebGPU that is not there is "not available",
      with an exit code that fails a build. A missing GPU and a shader that does not compile are
      different results.
- [x] The same moment: viewport, pixel ratio, quality, starting state, seed, time steps and warm-up
      frames match, a frame is not taken before models and pictures are ready, and a page with
      more than one scene has to say which (`--scene`).
- [x] `--replay` and `--frame`: a page replay drives the app's own input and clock; a simulation
      replay says how the simulation is tied to the scene. Taking the picture does not step the
      game.
- [x] Diagnostics from the GPU: compile and link errors on WebGL2, translation, pipeline and
      `getCompilationInfo()` on WebGPU, each with the backend, the scene or material, the stage, the
      compiler's message and a piece of the code; the file and line of the source where that is
      known, the generated line said to be generated where it is not.
- [x] The browser automation stays on the command's side: it does not reach the bundle of an app,
      and `clarity check` stays the fast check it is.

The gate: a right scene passes on two real backends twice in a row; a fragment shader broken on
purpose is told with its scene, material, stage and line; a colour changed on one backend fails
with the place marked in the difference; WebGPU missing, a silent fallback, an unclear scene and a
scene that never gets ready are four different answers; two moments of a replay give two frames.

Done in 1.6.0. `node scripts/check-gpu-check.mjs` is that gate, eighteen checks against a small
scene served by Vite's dev server; all pass on a real GPU (Chrome 158 on an Apple M4 Max, WebGL2
through ANGLE on Metal and WebGPU on Metal) and on the CPU. The guide:
[Your scene on WebGL2 and on WebGPU](https://clarity-js.com/docs/gpu-check). The renderer went to
`@clarity-js/gl` 1.1.0 for it: a page drawn by an older one is told to update.

### 1.7 — Effects and lights in the 3D DevTools

- [x] The 3D tab lists what the chosen scene really uses and can be switched: bloom, refraction,
      depth of field, ambient occlusion, and each light on its own (by its name, or a label that
      stays the same). A pass that cannot be turned off safely says why.
- [x] Switching is DevTools' own, for the moment: it does not write over the app's values, and when
      it is taken away the app's value of that moment holds.
- [x] Comparing a picture holds the clock, the camera, animations and particles still: the effect
      goes, the game does not move on, and a game that was paused stays paused.
- [x] "Measure the cost": the same conditions with the effect on and off (warm-up, then frames
      measured), the median, the 95th percentile, the number of samples and the difference; the
      frame interval, the time spent sending draw calls and real GPU time are named apart, and a
      difference inside the noise is not called a gain.
- [x] With bloom off its passes are skipped, not drawn at zero strength; with refraction off the
      glass stays in sight with its own material, on and off again as often as asked.
- [x] Closing the panel, cancelling a measurement and unmounting a scene clear everything; a scene
      that draws on demand does not start drawing all the time because a tab is open.

The gate: on one frozen frame refraction on and off are two pictures and nothing else has moved;
one area light off leaves the others as they were; bloom off is less work for the GPU, and the
report names the backend and the clock that was used.

Done in 1.7.0. `node scripts/check-devtools-3d.mjs` is that gate, nineteen checks against the
small scene of 1.6 with the devtools open on their 3D tab; all pass on a real GPU (Chrome 158 on
an Apple M4 Max) with WebGL2 and with WebGPU, and on the CPU. On that scene bloom is 26 draw
calls a picture and 17 with it switched off, and costs 2.2 ms of GPU time a picture with WebGL2
there. The guide:
[What does each effect and light add?](https://clarity-js.com/docs/graphics#effects-and-lights).
The renderer went to `@clarity-js/gl` 1.2.0 for it: a scene drawn by an older one is listed
without the switches. From a script: `inspectScene(scene)`.

## After 1.7 — light by the hundred, bodies that fall, and the interface in the scene

Measured against three.js r187 (30 October 2026), three things a game or a product notices first
were missing: more than eight lamps, physics, and a page's own interface drawn onto a surface in
the scene. They come one release each, in that order.

### 1.8 — Many lamps

- [x] `<Scene manyLamps={ manyLamps }>`: any number of point and spot lights. The picture is cut
      into cells (16 × 9 across the screen, 24 slices of distance, thinner near the eye); before
      each picture the lamps are sorted on the CPU into the cells their light reaches, and a lit
      surface adds up only the lamps of its own cell. The same GLSL is translated for WebGPU.
- [x] The eight lamps stay what they were and are the ones that cast shadows: the lamps with
      `castShadow`, nearest the eye first, take the eight and the six tiles of the lamps' shadow
      map; every other lamp goes into the cells. A lamp with no reach of its own is cut where it
      adds almost nothing.
- [x] Without `manyLamps` a scene with more than eight lamps draws eight and says so once; taken
      away while the scene runs, the cells are put out.
- [x] `manyLamps(lights)` for a loop of your own (`point`, `spot`, `off`, `clear`, `update(camera)`,
      `stats`), and `include(material)` for a shader of your own that calls `shade()`.
- [x] A page that does not ask does not carry it: the smallest 3D page stays within its budget.
- [x] Reversed depth for very large scenes (done in 1.11: `<Scene depth="reversed">`). Moved out of 1.8: the depth buffer of a WebGL2 canvas
      is 24-bit and fixed point, so reversing it pays only with a float depth target, and every
      pass that reads depth (ambient occlusion, depth of field, reflections, the upscaler, motion
      blur) has to learn a second convention. It is a release of its own.

The gate: the same eight lamps drawn as the eight and drawn from the cells give the same picture,
matte and shiny, on WebGL2 and on WebGPU; 256 lamps on a grid each light the floor under them and
leave the floor between their reaches dark; every lit material, made before or after, carries the
lines once. Demo: Lantern Night, paper lanterns afloat on a lake, each one a real light.

Done in 1.8.0. The e2e test "Many lamps" is that gate, on WebGL2 and WebGPU; on a real GPU (Chrome
on an Apple M4 Max) the two pictures are the same to the last bit, and 256 lamps are sorted into
cells in about a millisecond. `@clarity-js/gl` 1.3.0.

### 1.9 — Physics

- [x] A physics kit of Clarity's own, `@ozsarman/clarityjs/physics`: spheres, boxes, capsules,
      planes and meshes of triangles; mass, kinematic bodies, restitution, friction, damping and
      rolling resistance; impulses and forces. Fixed steps, at most four a call.
- [x] A solver that holds stacks: impulses started from the last step's, contacts found a little
      before they touch, overlaps moved out by place and turn without speed, four spread points for
      a face on a face. Bodies that touch sleep together.
- [x] A character: walls, steps, slopes, jumps and pushing; rays, contact events, groups and masks.
- [x] The same world on every machine (+ − × ÷ and square roots only), and snapshots that go back to
      a moment.
- [x] `<Body of={ body }>` in `@clarity-js/gl`: nothing copied, the body's own shape when it has no
      children.
- [x] Joints, vehicles, cloth and soft bodies; continuous collision for very fast small bodies.
      (Joints, vehicles and cloth in 1.11, the sweep in 1.12, soft bodies after it: `@ozsarman/clarityjs/soft`.)

The gate: falling, bouncing, resting, stacking, sliding, rolling and walking held to numbers in
unit tests, the same fingerprint on two machines, and a page full of it at 60 frames a second.
Demo: Toy Chest, a playroom whose toys are all bodies.

Done in 1.9.0. Unit tests PH1–PH14; on an Apple M4 Max a step of two hundred bodies takes 1.8 ms,
and Toy Chest runs at 60 frames a second on WebGL2 and WebGPU. `@clarity-js/gl` 1.4.0.

### 1.10 — The interface in the scene

- [x] `<Panel>`: a Clarity component on a surface of the scene, drawn by the browser's HTML-in-Canvas
      (WebGL2 and WebGPU), hidden by what stands in front of it, and found by the pointer and the
      keyboard where it is drawn.
- [x] Where the browser has no HTML-in-Canvas, the same DOM in front of the scene, turned in CSS to
      where the surface is; `mode` may be state.
- [x] Decals (`<Decal>`, `createDecal`): a picture pressed onto a mesh, bent round its edges.
- [x] Solid letters (`textShape`): words in any browser font, traced and extruded.
- [x] A panel in a headset (WebXR), in 1.11.

The gate: in a real browser with HTML-in-Canvas, a form on a surface of the scene is used with the
pointer where it is drawn; without it, the same form works in front of the scene. Demo: Ticket Hall.

Done in 1.10.0. On Chrome 158 (Apple M4 Max), WebGL2 and WebGPU: the machine's pay button is found
where it is drawn, a ticket is bought, and the DOM-in-front way keeps the same state. `@clarity-js/gl`
1.5.0.

### 1.11 — What was left against React and three.js

- [x] Urgent first: `startTransition`, `deferred` and `.pending`; a list changed in a transition is
      made off the page a slice at a time and put in at once.
- [x] `<list virtual>`: only the rows in view are made.
- [x] Chrome's Performance panel: `tracePerformance()` writes Clarity's own tracks.
- [x] `<activity>`, view transitions, `<fragment ref>`.
- [x] `@clarity-js/ui` 1.4.0: ten more components, a date picker and a command palette among them.
- [x] An iOS and Android app: `npm create clarity -- --mobile` (Capacitor).
- [x] Six packages at 1.0.0: forms, i18n, ssr, testing, ai, secure.
- [x] Reversed depth, baked light (lightmaps), joints, a car and cloth, a panel in the headset.

The gate: in Chrome on an M4 Max, the slowest frame after a key over 4000 rows is 266 ms with a plain
computed and 1 ms deferred; every component of the library passes in a real browser with the pointer
and the keyboard alone; a cart is driven through a gate on its hinge in a world of the showcase.

Done in 1.11.0. Demo: Windmill Lane. `@clarity-js/gl` 1.6.0.

### 1.12 — Water, fast bodies, a playground and a scene editor

- [x] `fluid()`: water on the GPU that moves when it is touched, and `fluidCPU()`, the same water in JavaScript.
- [x] Fast bodies are swept along their path in the physics kit: they do not pass through thin ones.
- [x] A keyed list swapped in place keeps its rows (js-framework-benchmark's keyed check).
- [x] A playground on the site: the real compiler in the page, the component run in a sandboxed frame.
- [x] A scene editor in the browser, written in Clarity (`/editor`): shapes and lamps, the handle, undo, a
  scene file, and the scene exported as a component.
- [ ] An entry in js-framework-benchmark. Written, and held here to the benchmark's own keyed checks
  (`benchmarks/js-framework-benchmark`); not sent: it needs this release on npm, and a pull request.

The gate: on WebGL2 and WebGPU the water on the GPU stays within one percent of the same water in
JavaScript; a ball at 150 m/s stops at a board two centimetres thick and the cross-machine fingerprint of
the physics kit is unchanged; the playground runs a component it cannot let reach the page; the
component the scene editor exports, compiled and run on its own, draws the same things in the same places.

### 1.13 — Charts and animation

- [x] `@clarity-js/charts`: Chart.js's configuration and API — every type, axis type and plugin, plugins of
  one's own, interaction modes, animations — as accessible SVG, on a canvas, or as a string on a server.
- [x] `@ozsarman/clarityjs/animate`: tweens, springs, timelines, FLIP lists and dragging on the shared clock.

The gate: a Chart.js configuration draws the same chart with the import changed; the tooltip follows the
pointer and the keyboard; every animation can be held and stepped by the clock.

### 1.14 — Server components, partial prerendering, deploy adapters

- [x] `server component`: runs only on the server, may wait for data, sends no JavaScript; the components
  inside it that need the browser come alive as islands.
- [x] Partial prerendering: a shell made at build time with holes filled at request time, in one response.
- [x] `clarity build --adapter vercel | netlify | cloudflare | node | static`.

### 1.15 — Content-Security-Policy, Trusted Types, an MCP server that makes, a Blender add-on

- [x] The runtime writes no HTML strings and no style attributes; component styles go in with a nonce or as
  constructed style sheets; `clarity check --csp`.
- [x] `clarity mcp --make`: tools for an agent that builds with Clarity (docs, validate, run, look).
- [x] A Blender add-on: the scene as glTF and a `.clarity` component, and a live link to the browser.

### 1.16 — A game engine for AI agents (`@clarity-js/engine`)

Say what the game is in a sentence; the engine makes it, bots play it, and it is handed over only when it
passes its checks.

- [x] E1: `game.json` and its schema, the `puzzle-grid` and `platformer` kits, bots, `play()` and `fit()`,
  `clarity game`, the MCP tools, a view with an agent's contract. Gate: of twenty pitches nobody touches,
  sixteen are ready (twenty were).
- [x] E2: six more kits (top-down, shoot-'em-up, racing, card and board, a 3D walk, a physics toy), a level
  editor in the browser, looks as recipes. Gate: the bots finish every kit (25 example pitches, 25 ready).
- [x] E3: exports (one HTML file, an itch.io zip, a PWA, desktop, Capacitor, a headset), music and sounds made
  for the game, the editor with the agent in it. Gate: an itch.io zip and a single file (both played to the end
  in Chrome; the desktop, phone and headset shells written, not run).
- [x] Charts 1.1: what Highcharts and ApexCharts have beyond Chart.js (thirty more types, finance with indicators,
  annotations, data labels, zoom and pan, navigator, range selector, brush, toolbar, drilldown, data grouping, themes,
  gradients and patterns, responsive rules, sonification, saved views), and their configuration read as written
  (`Highcharts.chart()`, `new ApexCharts()`). Then what 1.1 had left for later: maps (the world, Turkey and GeoJSON,
  five projections, a globe, bubbles), 3D columns, bars, pies, scatters and surfaces, network graphs, organization
  charts and tree graphs, Venn diagrams, parallel coordinates, Gantt dependencies and milestones.

- [x] Clarity Agent, phase 1: `@clarity-js/agent` 0.1 (BYOK providers, the loop and its tools, what it asks, keys,
  limits), Dream Engine (apps, sites, games), `clarity agent | dream | gen | keys | models | ship`: 29 model providers
  (23 hosted, 6 on the same computer) and any OpenAI-compatible server, 38 asset connectors (images, SVG vectors,
  pixel art, video, 3D, voice, sound, music), 18 publishing targets, 15 integrations and any MCP server, chosen
  from research over 132 providers.
- [x] Clarity Agent 0.2: checkpoints, diffs and undo; headless runs, pipeline jobs and schedules; chat from Slack,
  Discord, Telegram and Linear (against stand-ins); the panel in VS Code-compatible editors and a JetBrains plugin; an
  app for macOS, Windows and Linux (packed, not signed).
- [ ] Clarity Agent, phase 1 gate: of ten app ideas and ten game ideas, at least eight of each built without help and
  passing their tests and bots. Then what the research left: CSM, InvokeAI and Charisma when their APIs are documented,
  World Labs Atlas through its CLI, streaming answers, images to models that see, a VS Code panel on the
  same core.
- [ ] Phase 2: Clarity Pro (cloud projects, share links, bot tests in the cloud), hosting, partner deals.
- [ ] Phase 4: AIPL as the back end (`std.server`, a typed client for Clarity, `confirm` as the agent's approval).

### 1.17 — Other ways to make a game

Until here a game was 3D meshes, or shapes on a canvas. These are the other ways games are made, each as a
part of `@clarity-js/gl` that a page carries only if it uses it.

- [x] **A flat world.** Sheets and clips (grids, named frames, TexturePacker and Aseprite files); a sprite that
  plays a clip; many sprites in one draw call; tile maps (chunks, layers, tiles that move, what blocks, a box
  sliding through, a line of sight, edges that join by themselves, the Tiled editor's `.tmj` and `.tmx`); a 2D
  camera (follow, bounds, shake, pixel-perfect); backdrops and layers that lag. Pixel sprites in a lit 3D world
  behind a lens, throwing their own shadows (HD-2D). `platformer`, `top-down` and `shmup` games draw a game's
  own art in place of shapes. Drawn pixel for pixel on WebGL2 in Chrome.
- [x] **Maps seen at a slant, and finding a way.** Tile maps of diamonds and of staggered rows (Tiled's too);
  what stands up drawn by depth, with sprites between; an opening round the hero in what stands in front; a
  click that says a standing tile's own cell. `@ozsarman/clarityjs/path`: A* over a grid, a line of sight, a
  map of ways for a crowd, a mesh to walk on (shapes, or a ground's triangles), a follower. Drawn on WebGL2 in
  Chrome. Maps of hexagons are not read.
- [x] **More for worlds of blocks.** Pictures on blocks from a sheet (a top, a side and a bottom of their own);
  light kept in the cells, the sky's and lamps', so caves are dark and a torch lights one, worked out again only
  where a change reached; land from a seed (hills, a sea, caves, trees) and the noise it is made of; a world
  without an edge that makes the chunks round a place and lets the far ones go, keeping what was changed by hand.
  Drawn on WebGL2 and WebGPU in Chrome (an M4 Max: a column of land made and lit in 0.9 ms). Blocks are still
  whole cubes: no slabs, no torch on a wall, no water that flows.
- [x] **Land from a height map.** A grey picture, a function or a table as hills; chunks drawn finer near the
  eye, with no gap between levels; the ground in four layers by height and steepness, or painted; the height under
  a foot (the drawn surface, exactly), a ray to the ground, brushes that dig and build, places for trees and stones
  drawn as one mesh, the land as triangles for physics and for finding a way. Drawn on WebGL2 and WebGPU in Chrome
  (an M4 Max). One height a place: no caves or overhangs, and the land has an edge.
- [x] **Smooth land that can be dug, shapes from formulas, and more for splats.** Ground kept as a field of
  numbers and drawn by marching cubes: round holes and heaps, caves and overhangs, materials, a ball kept out of
  it. Shapes that are formulas, drawn by walking rays among meshes, with shadows both ways, moved by numbers; the
  same formulas in JavaScript and as triangles. Splats whose colour changes with the angle, packed `.ply` and
  `.spz` files, shadows from and onto splats. Drawn on WebGL2 and WebGPU in Chrome (an M4 Max). Smooth ground is
  drawn at full detail everywhere; the two packed kinds of file are tested on files written here to their
  published layouts, not yet on a file from another program.

### 1.18 to 1.22 — The event line

Events between a page and its server, defined once for both. What a page sends is a claim, and the server
decides: nothing that comes from a browser is run, used as a path or trusted to say who sent it. One step a release.

- [x] **1.18: the definition and the gate.** `defineEvent` and its checkers; `emit` and `on` in the page; `on`,
  `ctx.emit` and `ctx.reject` on the server; the five checks (definition, shape, identity, order, rate); the door
  of a request (origin, a signed cookie, a token); POST up and SSE down, with what a dropped stream missed sent
  again; a log in memory. Tried in Chromium on Linux. What the line knows of a connection is in one process.
- [x] **1.19: WebSocket.** A third way to travel under the same gate; the page picks what the server can hold and
  falls back to POST and SSE. The protocol is Clarity's own for Node (`attachEventSocket`); Deno and Cloudflare upgrade
  in the line's fetch. Tried in Chromium on Linux and Chrome on the Mac (the stall, both ways); not yet on Deno or Cloudflare.
- [x] **1.20: rules and a chained log.** Rules as data that choose from six actions (allow, reject, slow, block,
  flag, notify), changed while the app runs and tried first in a mode that only watches; every line of the log
  carries the digest of the one before. With it, one id for every line of one request (`trace`).
- [x] **1.21: where the log goes.** Syslog, a signed notice to a firewall, a tab in the developer tools.
- [x] **1.22: one gate for all.** Server actions and what an agent calls pass the same gate and leave the same lines.

### After the event line — what is made in Clarity, opened in Godot

A game, a demo or a showcase scene made with Clarity carried into a Godot project: opened there, changed there
and published from there to what Godot reaches (a desktop program, a handheld, a headset, and consoles through
Godot's console ports). One way only: what is changed in Godot does not come back. Godot first; Unity and Unreal
after it, from the same in-between files.

- [ ] **The pilot: Afterglow Skate.** Kept outside the repository until it is whole.
  - Done (6 December 2026): *the picture*. A running scene is written down (meshes with every attribute, the
    materials' two programs and their uniforms, the pictures, the tree, the camera) and turned into a Godot
    scene by a script inside Godot. Each Clarity material becomes a Godot shader by rule: seven shaders, 333
    lines of GLSL, none touched by hand. The same frame drawn by Clarity (Chrome, WebGL2) and by Godot 4.6
    (Compatibility renderer) on an M4 Max differs by 1.1% (root mean square over 1280×800).
  - Done: *the rules*. `ride.js` (92 lines) written again as GDScript by hand, and held to the JavaScript by
    traces: five rides of 45 to 60 s, 45,360 sampled values, the largest difference 2e-16. The game's own
    four rule tests pass in Godot.
  - Done (6 December 2026, later): *the rules by a tool*. `js2gd` carries plain JavaScript to GDScript by rule
    (numbers as floats, truthiness by what a value is known to be, objects as dictionaries, the names kept). Its
    `ride.gd`, 160 lines nobody wrote, passes the same traces: 45,360 values, none differ. The copy made by hand
    was thrown away.
  - Done: *what moves the picture every frame* (the rider's pose, the shadow, the sparks, the cloud banks, the
    roofs, the camera): about 250 lines carried by hand, as an agent would, and held to the scene's own code
    over 520 frames (the largest gap 2e-6, Godot's vectors being single precision). Keys and a pad. The game
    plays; at the same moment of the ride its picture differs from Clarity's by 1.1%, as the still frame did.
  - Done: *published from Godot*. A Linux program (for a Steam Deck), a Windows program and a macOS app built
    from the project. The macOS app run on an M4 Max (120 frames a second); the Windows program run on a
    GeForce GTX 1070, its picture 0.16% from the Mac's. Not run: the Linux program on a Steam Deck, a Quest.
  - Done (7 December 2026): *on a Steam Deck*. The Linux program run there (SteamOS, its AMD GPU, OpenGL 4.6):
    the same ride to the number (44.11 m, 200 points, a grind at 5.3 s), its picture 0.23% from the Mac's, 59.5
    pictures a second with the page and the sound on. Started from another machine and read back as a picture;
    nobody has held it and played it yet.
  - Done: *the sound*. The scene's own sound code is run without a browser, with the rules driving it, and the six
    clips it makes from numbers are written out as files (since stage 4 by `trace-play.mjs`, as the scene is played). What plays when, and how loud, is
    forty lines carried by hand from `sound.js`.
  - Done: *the page around the scene*. The words, panels and buttons are measured in the browser as it laid them
    out (boxes, colours, type, the font files; `dump-ui.mjs`) and built inside Godot as its own interface nodes
    (Label, Panel, TextureRect, Button), each holding to the side of its parent it was nearest to. What cannot
    be said in numbers (an icon made of borders, a letter the page's font lacks) the browser photographs, alone,
    at twice the size. Fifty-nine parts and three fonts, none placed by hand; the page's second language and its
    dialog too. What a press does, and which words show when, is a hundred lines carried by hand from the
    component.
  - Done: *the per-frame code by the tool*. `js2gd` learned what a scene's own files need: a function that makes
    things (and keeps them between calls) becomes a class, a function inside a function a method, and the outer
    function's variables it uses move to the class; only what the per-frame parts need is kept (the code that
    builds meshes and shader text stays behind: 965 lines of `rider.js`, `sky.js` and `roofs.js` become 419);
    the renderer's objects become stand-ins tied to Godot's nodes by name (`clarity.gd`: a node's place, a
    uniform's box, a table of floats, a mesh attribute rewritten each frame); a promise's `then` runs at once.
    The camera's sums are lifted out of the component and carried the same way. Held to the scene over the same
    520 frames: the largest gap 9e-13. The game now runs on that code (its picture 0.0006% from the one the
    hand-carried code gave, which was then thrown away): the rules, the rider, the clouds, the roofs and the
    camera are all lines nobody wrote. Still by hand: the loop that joins them (thirty lines), the sound's
    rules, the page's bindings (the loop and the sound carried by the tool since, below).
  - Done (12 December 2026): *the sound's rules by the tool*. `js2gd` carried the scene's `sound.js`: a `Map` and a
    `Set` as dictionaries, `await` and `try` as what they wrap, a voice's `ended.then(…)` handed to a promise that
    comes true later (and runs after the code that made it true, as JavaScript runs it), `document.hidden` as a
    minimised window. `@clarity-js/audio` stands in Godot as `clarity_audio.gd`, with the rules of audio.js the scene
    meets (8 voices a sound, no second start within 0.03 s, a stop that fades by the same curve, a pan of its own); a
    clip's samples stay the exporter's files, so the code that makes them stays behind. Held to the JavaScript over
    five rides with the sound switched on, paused, off and on again and silenced: 454 plays, 34,676 values and calls,
    none differ. Played for real through Godot's players (not listened to): the loops play, the knocks run out by
    themselves, silencing leaves nothing behind. The game now plays its sound from that code.
  - [ ] A build for a Quest; a person playing it on the Deck with its own buttons. The build that runs on the
    tool's code is made but not yet on the Deck (it went to sleep).
  - Done (12 December 2026): *the component's loop by the tool*. `component-of.mjs` lifts a `.clarity` component's
    script out as a function of its props (`state` as `let`, onMount{} and onCleanup{} as mount() and cleanup(), a
    prop handed again as props(), from render{} what onCreated is given and the object it draws), and js2gd carries
    World.clarity whole: the fixed steps, the camera, what it tells the page (onLoad, onConnect, onStatus), timers, a
    window that changes size, the page's frame loop (`frame` from game-loop), and the parts it is made of as the
    classes already carried. Held to the JavaScript over 1,200 frames of uneven length with a player's controls,
    pauses, camera angles, a window turned upright and starting again: 1,483 calls on the camera and 313 notices to
    the page, 11,332 values, the largest gap 6e-16. The game's picture from it is the same as before, pixel for pixel;
    it plays at 105 pictures a second on the Mac with its sound.
  - Done (12 December 2026): *the page by the tool*. An export build names every element by its place in the markup
    (`partNames: true`: data-part="as/foot/console/actions/drive"), so a part is the same one in the source, in the
    browser and in Godot. `component-of.mjs --page` lifts Experience.clarity's script and reads its markup with
    Clarity's parser as what it does: 50 bindings (words, classes, disabled, a mark's `left:%`, `<when>`), 28 events
    and the component in it (World, with what it is handed); js2gd carries them, with the page's own few things as
    stand-ins (window and document listeners, matchMedia, querySelector and a dialog). `clarity_page.gd` runs them on
    the page the exporter measured. The page's other states (paused, sound, cinema, Turkish) are measured in the
    browser as what brings them about (a class, the page's language) and what comes with them (another picture,
    parts that go and come); words that grow make room as the browser made it, measured there. Held to the
    JavaScript over 80 steps (keys held and let go, the buttons, taps, drags and swipes on the scene, the dialog,
    the window losing the focus or put away, a timer): 4,240 values and calls, none differ. The six states
    photographed in the browser and in Godot with the scene left out: cinema the same to the pixel, the others with
    0.8–1.0% of pixels apart (the type, drawn by another rasteriser). A gamepad is said to the page as its keys
    (skate_pad.gd, by hand: the page has none). The game runs on it, 95 pictures a second on the Mac.
- [ ] `clarity export godot`: the same as a command, for any scene. Seven stages (design note, 13 December).
  Stage 1 done: the pilot's steps as one command in `@clarity-js/export`, the same files byte for byte, the six Godot
  tests passing, the page worked out as the signals do it. Stage 2 done: what the pilot knew about the scene by hand
  is found in the scene itself (its files, names, what to keep, its page's parts and states; `--discover`). Stage 3
  done: the game's host, its gamepad and game.tscn are made from templates (the gamepad suggested by the page's own
  keys, the buttons the source cannot say in the scene's file). Stage 4 done: one trace for any scene instead of the timelines written for one: the scene
  is played in Node from a seed by what its own page listens for, Godot plays the same steps on the game itself, and
  the report names the carried functions the play never entered; the sound's clips are made on the way. Stage 5
  done: Breakwater Run, a scene written another way (its loop in the page, a best time kept, a lens, making
  functions whose per-frame code holds on to what the code that builds the meshes worked out), is carried with no
  GDScript by hand; what those functions hold is taken from the play, their making is not carried. Then Rose
  Meridian (`boreal`), one of eight scenes that share one Viewer, with nothing said by hand at all: a page that only
  hands on is read as the component it draws; the rows of a list take clicks, a slider is set, keys a handler only
  asks about are played. The pictures, looked at and measured against the browser's: what Godot's Compatibility
  renderer does to a written colour is undone (Rose Meridian's sky: 0.1% of its pixels away, 29% before), and the
  looks a worked-out class gives a part are carried (Breakwater Run's rev gauge). Its lens is one in Godot
  too: the scene drawn as light, its glow, the film curve over the whole picture (0.4% of the scene's pixels away,
  2.8% before). Next, stage 6: the known gaps, counted over the
  site's scenes. What the pilot already shows it must
  handle: a background drawn "first, without depth" has no like in Godot and is kept behind by its depth;
  colours are written for the screen in one renderer and as linear light in the others; more than four
  attributes beside the position do not fit a Godot mesh.
- [ ] Unity and Unreal from the same files.

## Not planned

- **FBX, USD and Collada.** Convert them to glTF.
- **Soft bodies beyond cloth in the physics kit.** Put Rapier beside Clarity for those.
- **Native components on a phone** (as React Native). No plan yet; a phone app is the page in
  Capacitor's web view.

## What shipped

| Release | Date | Focus |
|---|---|---|
| 1.23.0 | 24 Dec 2026 | A phone app, further: `@clarity-js/mobile` 0.1.0 (the location, the share sheet, notifications, the back button and links behind one provider), `clarity mobile doctor`, `sync`, `build` and `verify`, and `npm create clarity -- --mobile` starting an app on them (create-clarity 1.19.0). Run on an iPhone simulator and an Android emulator, not on a phone yet |
| 1.18.0 | 6 Dec 2026 | The event line, step one: events between a page and its server, defined once for both (`@ozsarman/clarityjs/events`, `events-server`). A gate of five checks on the server, POST up and SSE down, a log; `@clarity-js/ssr` 1.2.0 mounts it |
| 1.17.0 | 5 Dec 2026 | Clarity Agent (`@clarity-js/agent` 0.2.0: terminal, editor, desktop app) and the other ways a game is made: sprites, tile maps and a 2D camera, maps at a slant, path finding (`@ozsarman/clarityjs/path`), more for worlds of blocks, land from a height map, smooth ground that can be dug, shapes from formulas, more for splats; soft bodies (`@ozsarman/clarityjs/soft`); what was still open in 3D against a headset, light and file formats; charts beyond Chart.js (`@clarity-js/charts` 1.1.0); a solid said in a few lines (`clarity model`) and `clarity deploy` to Cloudflare. Tried on Windows for the first time. `@clarity-js/gl` 1.7.0, create-clarity 1.17.0 |
| 1.16.0 | 5 Dec 2026 | A game engine for AI agents: `@clarity-js/engine` and `clarity game`. One sentence becomes a game, played by bots before it is handed over; ten kits, a level editor, looks as recipes; export to one HTML file, itch.io, a PWA, desktop, Capacitor and the Quest |
| 1.15.0 | 5 Dec 2026 | A strict Content-Security-Policy and Trusted Types (the runtime writes no HTML strings and no style attributes), `clarity check --csp`, `clarity mcp --make` for an agent that builds, the Clarity add-on for Blender |
| 1.14.0 | 5 Dec 2026 | Server components (`server component`: runs only on the server, sends no JavaScript), partial prerendering (`<defer>`), `clarity build --adapter` for Node, a static host, Vercel, Netlify and Cloudflare; `@clarity-js/ssr` 1.1.0 |
| 1.13.0 | 5 Dec 2026 | Charts and animation: `@clarity-js/charts` (Chart.js's configuration drawn as accessible SVG) and `@ozsarman/clarityjs/animate` (tweens, springs, timelines on a clock a test can hold) |
| 1.12.0 | 5 Dec 2026 | Water on the GPU that moves when it is touched (`fluid()`), fast bodies swept along their path, a keyed list swapped in place keeps its rows, a playground and a scene editor on the site |
| 1.11.0 | 2 Dec 2026 | What was left against React and three.js: `startTransition`, `deferred`, `<list virtual>`, `tracePerformance()`, `<activity>`, view transitions, `<fragment ref>`; `@clarity-js/ui` 1.4.0 (twenty-two components); `npm create clarity -- --mobile`; forms, i18n, ssr, testing, ai and secure at 1.0.0; reversed depth, lightmaps, joints, a car and cloth, a panel in the headset. Windmill Lane and Dandelion Post on the showcase. `@clarity-js/gl` 1.6.0 |
| 1.10.0 | 1 Dec 2026 | The interface in the scene: `<Panel>` draws a Clarity component onto a surface of the scene through the browser's HTML-in-Canvas (WebGL2 and WebGPU) and the pointer finds it there; without it the same DOM stands in front of the scene. Decals (`<Decal>`) and solid letters (`textShape`). Ticket Hall on the showcase. `@clarity-js/gl` 1.5.0 |
| 1.9.0 | 1 Dec 2026 | Physics: `@ozsarman/clarityjs/physics`, a kit of Clarity's own. Spheres, boxes, capsules, planes and ground of triangles that fall, roll, slide, bounce and stack, sleeping in groups when still; a character that walks, climbs steps and jumps; rays, contact events, groups and masks. The same world on every machine, and snapshots. `<Body of={ body }>` in `@clarity-js/gl` 1.4.0. Toy Chest on the showcase |
| 1.8.0 | 1 Dec 2026 | Many lamps: `<Scene manyLamps={ manyLamps }>` draws any number of point and spot lights. The picture is cut into cells (16 × 9 across, 24 slices of distance), the lamps are sorted on the CPU into the cells their light reaches, and a surface adds up the lamps of its own cell; the lamps that cast a shadow keep the eight, nearest the eye first. `manyLamps(lights)` for a loop of your own, `include(material)` for a shader of your own. Lantern Night on the showcase. `@clarity-js/gl` 1.3.0 |
| 1.7.0 | 1 Dec 2026 | The 3D tab of the devtools switches effects and lights: it lists what a scene really draws with (the bloom, every pass of its lens, every light, by name), switches any of it off for a while without writing over the page's values, holds a moment still and shows it with a part and without it, and times what a part costs over the same pictures (30 to warm up, 180 timed), with GPU time by the GPU's own clock where the browser has one, each clock by its name, and no cost claimed inside the noise. Bloom switched off draws none of its passes; refraction switched off leaves the glass in sight. `inspectScene(scene)` for a script. `@clarity-js/gl` 1.2.0. Nineteen checks in a real browser, WebGL2 and WebGPU |
| 1.6.0 | 1 Dec 2026 | `clarity gpu-check <url>`: a running application's own scene drawn with WebGL2 and with WebGPU at the same moment, in two clean contexts of a real browser, and the two pictures compared (`--frame`, `--replay`, `--scene`, `--out`, `--json`). The backend that was asked for and the one that drew are told apart; a shader the GPU refuses is named with its material, stage, file and line; every result has its own exit code. `@clarity-js/gl` 1.1.0: `<Scene name>`, errors a tool can read, the line map through WGSL |
| 1.5.0 | 1 Dec 2026 | A tool that ports React and three.js: `@clarity-js/port` (`npx @clarity-js/port src/`) writes a React component, a React Three Fiber scene or a three.js script as a Clarity component by rule, compiles and lints what it wrote, and lists what a rule could not do with its line. Tried on 60 files of three published React libraries and the scripts of 15 three.js examples: nothing stopped it, everything it wrote compiles, and most files came out with a list. Core fixes found on the way: a `ref` is not data, `aria-*` given `true` or `false`, the linter and what a pattern reads |
| 1.4.0 | 1 Dec 2026 | TypeScript inside a component: typed parameters, state, computed, refs and actions, interfaces in the file, generic components; parameter defaults and optional parameters for everyone. The types are blanked in place by the project's own `typescript` (not a dependency), so nothing moves. `clarity check` checks the types of the whole project through a stand-in per component: inside a component, between components, from `.ts` files, against a library's declarations; remarks at the `.clarity` line and column. The language server and the VS Code extension show them as you type, from a thread. `npm create clarity -- --ts` uses it. Tried with TypeScript 5.9 and 6.0 |
| 1.3.0 | 30 Nov 2026 | A component library: `@clarity-js/ui` (Button, Input, Textarea, Select, Checkbox, Switch, Dialog, Tabs, Tooltip, Menu, Toast, Table), accessible with a keyboard and a screen reader, themed with CSS custom properties, tried in a real browser with the pointer and the keyboard alone. In the language: rest parameters (`component Button(variant, ...rest)`), `useId()`, a slot named by an expression. Fixed: forms in server-rendered HTML (a textarea's text, a select's chosen option) and hydration of fields |
| 1.2.0 | 30 Nov 2026 | Any bundler: `@ozsarman/clarityjs/bundler`, the shared core of every plugin; `rollup-plugin-clarity` and `webpack-loader-clarity` rebuilt on it (CSS injected, extracted, or through the project's own rules; pages; shader files; types) and published for the first time. Tried with the real webpack 5 and Rollup 4. The site gains Morning Catch, a ninth world |
| 1.1.0 | 30 Nov 2026 | Editor support: a linter on the compiler's own tree (25 rules; `clarity check` runs it), `@ozsarman/clarityjs/language`, a language server with no dependency but Clarity.js, a VS Code extension, `eslint-plugin-clarity`. `clarity format` no longer breaks files: it touches whitespace only and checks that the file compiles to the same program |
| 1.0.1 | 30 Nov 2026 | A skill for the whole framework (`skills/clarity`, shipped in the package and served as one file), `AGENTS.md` in every new project, a new site, and the bugs found by running everything the documents say: server actions on fetch-style servers, i18n methods taken off their instance, the test kit on Node 21+, the `--testing` and `--ts` templates |
| 1.0.0 | 30 Nov 2026 | The API is frozen: every exported name on record and typed, semantic versioning from here. A scene says why each picture was drawn and the devtools show it; WebXR takes a scene into a headset; the asset step reads `.gltf` and JPEG and packs the pictures inside models. And breadth: glass, mirrors, a light with an area and its shadows, KTX2/Basis pictures and Draco models read by decoders of the package's own, reflections, motion blur, the room a headset knows, virtual geometry fetched piece by piece, light that goes on bouncing. Not tried in a headset |
| 0.17.0 | 29 Nov 2026 | What every scene needs before the API is frozen: meshes off the screen are not drawn, copies drawn by instancing are clicked one by one, clips mixed by weight under a small state machine, cascaded shadows for the sun, and WebGPU tried on a phone. All of it in `@clarity-js/gl` 0.4.0 |
| 0.16.0 | 29 Nov 2026 | WebGPU as a second way to the GPU, with WebGL2 underneath and one GLSL source for both; compute; an asset step for the build that packs models and pictures and names what is in a model; 3D islands. All of it in `@clarity-js/gl` 0.3.0 |
| 0.15.0 | 29 Nov 2026 | Voxels, volumes read from OpenVDB, Gaussian splats and an upscaler; light from an environment, particles on the GPU, text and `@clarity-js/audio`; several fingers, tilt and vibration; accessible 3D; `npm create clarity -- --game`; an agent bridge and `clarity mcp` |
| 0.14.0 | 28 Nov 2026 | Clarity's own renderer, `@clarity-js/gl`, in place of three.js; glTF models with bones and animation; the simulation kit; a strict `ai:actionable`; clicks on meshes, an orbit control, recording and replay, golden frames and one quality dial. Carries 0.13, which was not published on its own |
| 0.12.0 | 27 Nov 2026 | 3D and games on three.js (`@clarity-js/three`, `@clarity-js/fx`), a game loop and a clock that can be paused and stepped, input as signals, hydration fixes |
| 0.11.0 | 4 Oct 2026 | Changing objects and arrays in place updates the view; a stricter `ai:actionable` |
| 0.10.0 | 4 Oct 2026 | Embedded JavaScript parsed with acorn and rewritten with real scoping; keyed lists; two-phase updates without glitches |
| 0.9.0 | 10 Jun 2026 | Security at compile time (`--secure`, `--minify`, `--obfuscate`); a signed audit trail |
| 0.8.0 | 8 Jun 2026 | The AI agent SDK: audit streaming, a devtools tab for contracts; webpack and Rollup plugins; benchmarks |
| 0.7.0 | 8 Jun 2026 | Security module (XSS, CSP, CSRF); scoped slots; template type checking |
| 0.6.3 | 8 Jun 2026 | First release on npm. `ai:forbidden` enforced at run time; file-based routing; server data and form actions |
| 0.5.x | | Static site generation and incremental regeneration, islands, layouts, the language server, formatter and linter, server actions, edge runtimes, the error overlay |
| 0.4.0 | | History API router, head and meta management, named slots, form management, code splitting by route |
| 0.3.0 | | Streaming SSR, the global store, scoped CSS, portals, Suspense, transitions, i18n, testing utilities, the devtools extension, API routes |
| 0.2.0 | | Hot reloading that keeps state, a client-side router, error boundaries, `clarity dev` |
| 0.1.0 | | Lifecycle blocks, slots, source maps, TypeScript declarations, the AI runtime bridge |
| 0.0.1 | | The compiler pipeline, signals, and the `ai:` directives |
