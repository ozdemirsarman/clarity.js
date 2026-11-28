# @clarity-js/gl

Clarity's own 3D renderer. WebGL2, no dependencies. A scene can be markup bound to state, or a
tree you build by hand, down to the shader — and the two mix freely.

```bash
npm i @clarity-js/gl @ozsarman/clarityjs
```

It needs `@ozsarman/clarityjs` 0.14 or later.

## A scene as markup

```clarity
import { Scene, Mesh, Group, HemisphereLight, DirectionalLight, PointLight } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Spinner() {
  state angle = 0
  onMount { frame((dt) => { angle += dt }) }

  render {
    <Scene camera={ { fov: 48, position: [0, 3, 6], lookAt: [0, 0.5, 0] } } background="#060913" shadows antialias>
      <HemisphereLight color="#7d92ff" groundColor="#0b0b18" intensity={ 0.55 } />
      <DirectionalLight position={ [7, 16, 9] } intensity={ 1.7 } castShadow />
      <Mesh geometry="ground" args={ [12, 12] } color="#151c33" receiveShadow />
      <Group position={ [0, 0.6, 0] } rotation-y={ angle }>
        <Mesh geometry="box" color="#6c63ff" roughness={ 0.4 } castShadow />
        <PointLight color="#48d7ff" intensity={ 6 } distance={ 6 } position={ [0, 1.2, 0] } />
      </Group>
    </Scene>
  }
}
```

Every prop can be state; a change updates only what it is bound to, and asks for one new picture.
Each component is a hidden element whose place in the DOM mirrors the scene, so `<list>`, `<when>`
and nesting work through Clarity's ordinary DOM updates.

| Component | Props |
|---|---|
| `<Scene>` | `camera { fov, near, far, position, lookAt }`, `background`, `fog { color, near, far, density }`, `shadows`, `antialias`, `dpr`, `frameloop`, `root` (a Node of your own), `lights` (a set of your own), `effects` (a lens), `quality` (a dial), `events` (the pointer), `cursor`, `onCreated(api)` |
| `<Mesh>` | `geometry` (`box`, `sphere`, `icosahedron`, `octahedron`, `plane`, `ground`, `cylinder`, `cone`, `torus`, a triangle list or a `Geometry`) with `args`; `material` (`standard`, `basic` or your own) and `uniforms` for your own; `color`, `emissive`, `emissiveIntensity`, `roughness`, `metalness`, `flatShading`, `receiveShadow`, `opacity` |
| `<Group>`, `<Primitive object>` | children move with a group; `Primitive` puts a tree you built into the scene |
| `<HemisphereLight>`, `<AmbientLight>`, `<DirectionalLight>`, `<PointLight>` | `color`, `intensity`; the sun: `position`, `target`, `castShadow`, `shadowMapSize`, `shadowCameraSize`; a lamp: `distance`, `decay` (up to four, they travel with their group) |
| `<Orbit>` | `target`, `minDistance`, `maxDistance`, `minPolar`, `maxPolar`, `rotateSpeed`, `zoomSpeed`, `pan`, `keys`, `damping`; `azimuth`, `polar`, `distance`; `enabled`, `onChange`, `ref` |
| all of them | `name`, `position`, `rotation`, `scale` (also `position-x` …), `visible`, `castShadow`, `renderOrder`, `ref`, `pickable`, and pointer events: `on:click`, `on:dblclick`, `on:contextmenu`, `on:pointerdown`, `on:pointerup`, `on:pointermove`, `on:pointerover`, `on:pointerout` (as props: `onClick`, `onPointerOver` …) |

`api` (from `onCreated`): `camera`, `scene`, `lights`, `renderer`, `effects`, `stats`, `invalidate()`,
`render()`, `screenshot(type)`, and with `events`, `pick(clientX, clientY)`.

## By hand

```js
import { Node, Geometry, sphere, normals, quat, createLights, standard, LIGHTS } from '@clarity-js/gl'

const lights = createLights()                         // share it: <Scene lights={ lights }>
const tris = sphere(1, 3)                             // a shape is a plain triangle list
const ball = new Node(
  new Geometry({ attributes: { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, 60) } } }),
  standard(lights, { color: '#e8c36a', roughness: 0.35 }),
)
ball.quaternion = quat.look(quat.create(), [1, 0, 0])   // or ball.rotation = [pitch, heading, roll]

// a light is a node with a `light` on it; the scene reads where it is every frame
const lamp = new Node()
lamp.light = { kind: 'point', color: '#ff7ad1', intensity: 3, distance: 20, decay: 1.8 }   // 'sun' | 'sky' | 'ambient' | 'point'
ball.add(lamp)
```

Your own shader can use the scene's lights: put `${LIGHTS}` in its fragment, pass `lights.uniforms`
along with your own, and call `shade(albedo, N, P, V, roughness, metalness)`, then `finish(colour, depth)`
for fog and, when the picture goes straight to the screen, tone mapping.

## What is in it

| Piece | What it does |
|---|---|
| `createRenderer(canvas)` | The WebGL2 context and everything on the GPU: programs (uniforms found by reflection), vertex arrays, textures, render targets, state. |
| `Geometry` | Vertex attributes, instanced ones too (a `mat4` per copy), an optional index, and a `mode` (`triangles`, `lines`, `points`). `touch(name)` after changing data. |
| `material({ vertex, fragment, uniforms, defines, blend, … })` | A shader and how it is drawn. A uniform is a `{ value }` box (share one between materials and change it once), a signal or computed, or a function: the renderer reads it when it draws. |
| `Node(geometry?, material?)`, `Camera` | A small scene graph: a node with a geometry and a material is drawn. `order`, `layers`, `rotation` or `quaternion`. `camera.place(eye, target)`, `camera.project(point)`, `camera.toGround(x, y)`, `camera.ray(x, y)`. |
| `createLights()`, `standard`, `basic`, `LIGHTS` | Sky and ground light, a sun with a soft shadow map, four lamps, fog; a lit material, a plain one, and the GLSL to light your own. |
| `renderer.render(root, camera, { override, layers })` | Draw a scene; `override` draws everything with one material (a shadow pass). |
| `renderer.target(w, h, { depth, samples })` | Draw into a texture: HDR, multisampled, with a readable depth texture, or a shadow map the GPU compares and filters. |
| `Texture` | Pixels you made yourself: numbers (`rgba8`, `r8`, a cube of bytes with `depth`), colours as written (`srgb8`, e.g. a canvas you drew), or floats a vertex shader reads (`rgba32f`). It reaches the GPU the first time a shader uses it, so a world can be built before there is a renderer; `touch()` after changing `data`. `noise3D()` makes tileable noise for fog and dust. |
| `createPass`, `createBloom`, `createFeedback`, `createAutoScale`, `GLSL` | The pieces a post-processing lens is made of. |
| `raycast(root, origin, direction)`, `pointerEvents`, `createOrbit` / `<Orbit>` | Which mesh a ray meets and where; the pointer on meshes; a camera you turn with a drag. |
| `createQuality()` | One dial for resolution, shadows, effects and whatever of yours should follow it. |
| `readFrame(scene)`, `packFrame(frame)` | The picture a scene draws, as bytes: for golden-frame tests. |
| `box`, `cylinder`, `cone`, `sphere`, `octahedron`, `torus`, `lathe`, `plane`, `ground`, `gridLines` | Shapes as plain triangle lists: move them (`translate`, `scale`, `rotateX/Y/Z`), bend them, and join many into one geometry. |
| `normals(triangles, crease)` | Which way every corner faces, for lighting: facets at 0, rounded edges under the crease angle. |
| `vec3`, `quat`, `mat4` | The math a renderer needs, on plain arrays (`quat.look` turns a thing to face where it is going, `quat.slerp` gets it there smoothly). |

Shaders are GLSL ES 3.00, written whole: declare what you use. The renderer fills in `modelMatrix`,
`viewMatrix`, `projectionMatrix` and `cameraPosition` when a shader declares them.

## Models, bones and animation

```js
import { loadGLTF, createAnimator } from '@clarity-js/gl'

const model = await loadGLTF('/models/fox.glb', { lights, castShadow: true })
root.add(model.scene)
const anim = createAnimator(model)
anim.play('Run')                                   // play('Jump', { loop: false, fade: 0.1 })
frame((dt) => anim.update(dt))
```

or, inside `<Scene>`, `<Model src="/models/fox.glb" animation={ gait } castShadow />`: changing
`animation` fades one clip into the next.

`loadGLTF` reads glTF 2.0 (`.glb`, `.gltf`, bytes or JSON): meshes, the node tree,
metallic-roughness materials with their pictures (`textured()`: base colour, normal, metal/rough,
emissive, cut-out and blended alpha), skins, and animations of position, rotation and scale
(step, linear, cubic). A skeleton is a `Skin`: joints are Nodes in the scene graph, the bones
reach the vertex shader as a small float texture, and `standard()`, `basic()`, `textured()` and
the shadow pass all move with them (`SKIN` is the GLSL for a shader of your own). Clips are plain
data, so they can be written in code as well as loaded. Not read: morph targets, cameras and
lights in the file, Draco / meshopt / KTX2.

## Clicks, hovers and an orbit control

```clarity
import { Scene, Mesh, Group, Orbit, pointerEvents } from '@clarity-js/gl'

component Shelf() {
  state picked = ""
  state warm = ""

  render {
    <Scene events={ pointerEvents } camera={ { position: [4, 3, 6] } }>
      <Orbit target={ [0, 1, 0] } minDistance={ 2 } maxDistance={ 20 } />
      <Group on:click={ picked = "the shelf" }>
        <Mesh name="jar" geometry="cylinder" position={ [-1, 1, 0] } color={ warm === "jar" ? "#ffb347" : "#b5651d" }
              on:click={ picked = e.object.name, e.stopPropagation() }
              on:pointerover={ warm = e.object.name } on:pointerout={ warm = "" } />
        <Mesh name="glass" geometry="plane" position={ [-1, 1, 1] } opacity={ 0.2 } pickable={ false } />
      </Group>
    </Scene>
  }
}
```

A scene hears the pointer when it is given `events={ pointerEvents }` (a page that never asks does
not carry the code). The nearest mesh under the pointer is the target, whether or not it listens:
a wall in front of a button hides it from the pointer as it does from the eye, unless the wall is
`pickable={ false }`. The event then rises from the target through its parents until a handler
calls `e.stopPropagation()`. A handler is told `e.object` (the node it is on), `e.target` (the
mesh that was hit), `e.point`, `e.normal`, `e.distance` and `e.nativeEvent`. `pointerover` and
`pointerout` go to the nearest node that listens for anything, and do not rise. The cursor
becomes a hand over anything that takes a click (`cursor={ false }` leaves it alone), and the
end of a drag is not a click.

Picking is a ray against triangles, after a sphere around each geometry, so a mesh the ray
passes by costs one test. A mesh moved by bones is hit where its bones have put it. Only the side
of a face that is drawn can be hit. Copies drawn by instancing, lines and points are not picked.
By hand:

```js
const { origin, direction } = camera.ray(x, y)          // a point on the screen, −1 … 1
const hit = raycast(scene, origin, direction)[0]        // nearest first: { node, point, normal, distance, triangle }
mesh.on = { click(e) { … } }                            // handlers on a node you built yourself
```

`<Orbit>` turns the camera about `target` with a drag, comes closer with the wheel or a pinch,
and slides the target with the right button, two fingers or a shift-drag; arrow keys and `+` `−`
do the same for someone without a pointer. The camera starts where it stands. Nothing is drawn
while it rests: a turn asks for pictures until it has eased to a stop (in real time, so it still
turns while the game's clock is paused). `azimuth`, `polar`, `distance` and `target` may be
state: changing one moves the camera there the same way. By hand: `createOrbit(camera, canvas, options)`
and `orbit.update(dt)` every frame.

## One dial for quality

```js
import { createQuality } from '@clarity-js/gl'

const quality = createQuality()            // 'low' | 'medium' | 'high'; starts at the top
// <Scene quality={ quality } shadows effects={ makeLens }>
```

Given to `<Scene>`, resolution, shadows, the size of the shadow map and the lens follow its level
together. Everything else that should follow reads it: `quality.use('steps')` is a computed (hand
it to a prop, or straight to a shader as a uniform), `quality.get('steps')` the value now. Each
level is a row of settings (`scale`, `shadows`, `shadowMapSize`, `effects`, `steps`); yours are
laid over them, and may add keys or whole levels:

```js
createQuality({ levels: { low: { fish: 40 }, high: { fish: 400, steps: 1.5 } }, start: 'medium' })
```

`quality.set('low')`, `lower()` and `raise()` move it; `quality.level` is the signal. While
`auto` is on it steps down a level when pictures come slower than `fps` (45), and waits to see
what that did before stepping again. It never climbs back by itself: a display in step with the
screen cannot say how much room is left.

## Uniforms that follow state

A uniform can be a signal, a computed or a function, and the renderer reads it when it draws:

```js
const glow = material({ vertex, fragment, uniforms: { uHeat: heat, uSteps: quality.use('steps'), uTime: () => clock.elapsed } })
```

In markup, `<Mesh material={ glow } uniforms={ { uHeat: heat } } />` sets them from state. Either
way a change asks for one new picture, so a scene that draws on demand stays still until a value
moves. Uniforms belong to the material: two meshes that need different values need two materials.

## Pictures you can test against

With a clock that can be stepped and chance that comes from a seed, the same moment draws the
same picture, so a change in the picture is a change in the code.

```js
// in the page (Playwright, or any browser you drive)
clock.pause(); for (let i = 0; i < 120; i++) clock.step(1 / 60)
return packFrame(readFrame(scene))                    // scene: what <Scene onCreated> hands you

// in the test
import { matchGolden } from '@ozsarman/clarityjs/golden'
const r = await matchGolden('tests/golden/harbour-2s.png', frame, { threshold: 8, tolerance: 0.002 })
if (!r.pass) throw new Error(r.message)               // …-2s.actual.png and …-2s.diff.png are beside it
```

The first run writes the picture, and so does `CLARITY_UPDATE_GOLDEN=1` when the change is meant.
`threshold` is how far a colour channel may be off before a pixel counts; `tolerance` the share of
pixels that may. On one machine both can be 0; two GPUs do not round alike, so give them room.

## Shaders that change while the page runs

With Clarity's Vite plugin, saving a shader does not reload the page or the component. Every
material built from the old text gets the new one, its program is made again when it is next
drawn, and the scene, the camera and the game go on from where they were. A shader that does not
compile is refused: the error goes to the console and the old one keeps drawing.

What counts as a shader: a `.glsl`, `.vert` or `.frag` file (imported, it is its text), and a
text exported from a module that marks its shaders with `/* glsl */`. If anything else in such a
module changed (a function, a number), the update is passed on as an ordinary one. None of this
is in a production build.

## What is built on it

Every 3D demo on clarity-js.com, with no other 3D code on the page (JavaScript in total, gzip):

- **The Lagoon Wakes** (`website/demos-src/src/lagoon/`): a reef lagoon from the air, in daylight.
  One mesh drawn as the sea bed and again as the surface over it, caustics, ripples that refract,
  three hundred instanced fish with their shadows, thirteen kinds of coral that sway and grow,
  sharks, mantas, a turtle and orcas modelled in code and swimming in the vertex shader, a dive
  under the surface and four hours of the day. 57 KB.
- **Storm in a Tea Glass** (`website/demos-src/src/teastorm/`): eight weathers in a glass of tea,
  made entirely from the skill pack's recipes (`/skills`): particles, lightning, flames, ripples,
  a lens, a glass turned on a lathe. 46 KB.
- **Orb Run** (`website/demos-src/src/OrbRun.clarity`): the scene is markup — meshes, groups and
  lights bound to state. 28 KB.
- **Coral Light** (`website/demos-src/src/reef/`): thousands of instanced corals from joined
  shapes, one lit shader with caustics, sway and a spreading colour, fish that face where they
  swim, bloom. 50 KB.
- **Serpentine** (`website/demos-src/src/serpentine/`): bodies wrapped round a float texture in the
  vertex shader, per-scale skin, a clear coat and thin-film iridescence, a studio written as a
  function instead of an environment map, depth of field. 55 KB.
- **Dustup** (`website/demos-src/src/dustup/`): instanced rocks, a shadow map, a top-down dust map,
  a ray-marched volume, bloom. 42 KB.
- **Lightkeeper** (`website/demos-src/src/lightkeeper/`): a Gerstner sea, wakes in a feedback texture,
  a beam ray-marched through mist with its own shadow map. 43 KB.

## Skills for coding agents

`/skills` in the repository is a pack of six Agent Skills for this renderer (scenes, shaders,
effects, models, games, polish), with recipes you can also just copy:
`npx skills add https://gitlab.com/ozsarman/clarity.js`.

Not here yet: a WebGPU backend, image-based lighting from a photograph, morph targets and
compressed glTF (Draco, meshopt, KTX2), picking copies drawn by instancing, frustum culling.

## When the context is lost

A browser may take a WebGL context away (a tab asleep for a long time, a driver reset, too many
contexts) and give it back later. The renderer accepts the loss, draws nothing while it lasts,
and when the context returns it puts everything on the GPU again: programs and geometry as they
are next drawn, textures and render targets at once, into the same objects you already hold.
`<Scene>` then draws again by itself. What a target held, such as the picture of a feedback
texture, starts from nothing. `renderer.lost` says whether the context is away, and
`renderer.onRestore(fn)` calls you when it is back (it returns a function that stops that).

## Types

`index.d.ts` ships with the package and declares every export: the components and their props,
the renderer, nodes, geometry, materials, lights, the loader and the animator, picking and
pointer events, the orbit control and the quality dial.
