# When the picture is wrong

Work down the list for the symptom; the first few lines catch nearly everything.

## Nothing on screen

1. The parent of `<Scene>` has no height. Give it one (`height: 100vh`, a flex child with
   `min-height: 0`, …). `api.canvas.clientHeight` should not be 0.
2. The camera is inside the thing, or looking away. Start from
   `camera={ { position: [0, 3, 8], lookAt: [0, 0, 0] } }` and move in from there.
3. `near` / `far` cut it off. Everything must lie between them; keep `far / near` under a few
   thousand or the depth buffer runs out of steps.
4. Nothing asked for a frame. A scene draws when a bound prop changes, while a `frame()` callback
   runs, or on `api.invalidate()`. Changing a node by hand outside `frame()` needs `invalidate()`.
5. Look at the console: a shader that does not compile says so, with the lines around the error.
6. `api.stats.calls` tells you whether anything was drawn at all. 0: nothing is in the tree (a
   3D component outside `<Scene>` warns in the console). More than 0: it is drawn, but off screen,
   black or transparent.

## A shape is black, see-through or half missing

1. Inside out. Set `cull: 'none'` (or `side="double"`): if it appears, the triangles wind the
   wrong way. For `lathe`, reverse the profile; for your own triangles, swap two corners.
2. No light reaches it. A `standard` surface with no lights is black: add a `<HemisphereLight>`.
   Lights in a hand-built tree are only read when the tree is placed with `<Primitive>`.
3. Normals are missing or zero. A geometry for `standard()` needs `position` **and** `normal`
   (`normals(triangles, crease)`).
4. A blended surface hides what is behind it: set `depthWrite: false` on it and give it a higher
   `order` than the things it should show through to.
5. It is lit, but dim under a lens: the lens tone-maps, so light values are physical. A sun of 2
   and a sky of 0.5 is a normal day; emissive things that should glow need values well over 1.

## Colours look washed out or too dark

- Washed out, under a lens of your own: the last pass must tone-map and convert to sRGB
  (`GLSL.acesHill`, `GLSL.srgb`), and nothing before it may.
- Too dark and too saturated, drawn straight to the screen with your own shader: call
  `finish(colour, depth)` from `LIGHTS`, or convert with `toSRGB()` yourself.
- A colour passed as an array is linear light. `[1, 0.5, 0]` is not `'#ff8000'`; use
  `linear('#ff8000')` when you mean the colour as written.

## A shader does not compile

- No `#version` line and no `precision` line: the renderer adds both.
- GLSL ES 3.00: `in` / `out` (not `attribute` / `varying`), `texture()` (not `texture2D`), your
  own `out vec4 name;` (not `gl_FragColor`). Floats need a decimal point: `1.0`, not `1`.
- A chunk pasted twice defines its functions twice. Paste each chunk once per shader.
- A uniform or attribute the shader does not use is removed by the compiler; giving it a value is
  harmless and does nothing.
- `dFdx` / `dFdy`, `gl_FrontFacing`, integer loops and `sampler3D` all work. Loops need a
  constant bound.
- It compiles with WebGL2 and the scene is blank with WebGPU (or the other way round): the two
  backends have two compilers. `npx clarity gpu-check http://localhost:5173/` asks both and
  reports what each refused, with the material, the file and the line (against the dev server:
  a build of a page that never asks for WebGPU has no WebGPU in it, and says `fallback`). Words WGSL keeps for
  itself are renamed for you; what the translator does not understand (`switch`, uniform blocks,
  arrays of samplers) it says when the shader is first used.

## Shadows look wrong

- None at all: `shadows` on `<Scene>`, `castShadow` on the `<DirectionalLight>`, `castShadow` on
  the casters, `receiveShadow` on what they fall on. All four.
- Blocky or swimming: lower `shadowCameraSize` until it just covers what casts, or raise
  `shadowMapSize` (2048). The map follows the light's `target`: move the target with the player.
- Stripes on lit surfaces (acne) or shadows that float off their casters: by hand, the `bias`
  option of `castShadows` (default 0.04, in world units along the normal) trades one for the other.
- Only the sun casts. Lamps do not; fake a contact shadow with a dark, soft, blended disc.

## It is slow

1. Read `api.stats`: `calls` and `triangles` are totals; divide by `frames`. On a phone aim for
   under about 100 draw calls and 300 000 triangles a frame.
2. Too many draw calls: join static things into one geometry, draw repeated things as instances.
3. Too many pixels: cap `dpr` at 1.5 on touch devices; a full-screen shader pays per pixel, so
   halve the size of any pass that does not need to be sharp (bloom already does).
4. Blended layers stacked over the whole screen (smoke, fog cards) cost a full screen each.
5. Work done every frame on the CPU: allocate nothing inside `frame()` (reuse arrays), and do not
   write component state sixty times a second.
6. The headless browser used by tests draws with a software GPU and is 10–50× slower than a
   phone: measure there by counting (calls, triangles), not by timing.
7. Which effect or light is it? The devtools' 3D tab (`initDevtools()`) has a switch and a
   **Cost** button for the bloom, every pass of the lens and every light: the same pictures are
   drawn with the part and without it and timed, GPU time by the GPU's own clock where the
   browser has one. A difference it calls "inside the noise" is not a result. From a script:
   `(await inspectScene(scene)).measure(id).done`.
