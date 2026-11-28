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
| `<Environment>`, `createEnvironment`, `sky`, `loadEnvironment`, `useEnvironment` | Light from the surroundings: a sky made in code or a panorama (`.hdr` or a picture), mirrored by metals and gathered by matte surfaces. |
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

## Light from the surroundings

```clarity
<Scene>
  <Environment sky={ { top: "#3d6fd8", horizon: "#dfeaff", ground: "#3b352c", sun: [4, 6, 3] } } background />
  <Mesh geometry="sphere" metalness={ 1 } roughness={ 0.15 } />
  <Model src="/models/helmet.glb" />
</Scene>
```

```clarity
<Environment src="/studio.hdr" intensity={ 1.2 } rotation={ turn } background blur={ 0.4 } />
```

An environment is a picture of everything around the scene. Every lit surface is lit by it and
mirrors it: a smooth metal shows it sharp, a rough one blurred, a matte one gathers the light of
the whole side it faces. It works on top of the scene's own lights or alone, and it covers
`standard()`, `textured()`, loaded models and voxels, whether they were made before
`<Environment>` or after. A scene with no `<Environment>` carries none of the shader code.

- `sky`: a sky made here, with no file: `top`, `horizon`, `ground`, and a `sun` (a direction or
  a point it shines from, `sunStrength`, `sunSize` in degrees). `sky` alone gives the default one.
- `src`: a panorama of the whole sphere, twice as wide as high. A Radiance `.hdr` file keeps the
  real brightness of lamps and sun; a `.jpg`, `.png` or `.webp` works too, with less range. Which
  of the two a file is, is read from the file, so a `blob:` or `data:` link is fine.
- `map`: one you made: `createEnvironment((x, y, z) => [r, g, b])` takes any function of a
  direction (`sky()` and `panorama()` are two such functions).
- `intensity` and `rotation` (radians about y, the way a node turns) may be state.
  `background` also shows it behind the scene; `blur` (0 … 1) softens that.

Making one is done once, on the CPU: the picture is kept in `levels` copies (6) that grow
blurrier, `size` wide (128), and nine numbers say how much light arrives from each side. At the
default size that took 87 ms here; a mirror then shows about three degrees a cell, so raise
`size` to 256 for a scene of polished metal (207 ms). `useEnvironment(lights, env)` does what the
element does, by hand.

Not done: the environment casts no shadows (keep a `<DirectionalLight castShadow>` for those; a
sun drawn in the sky and that light can share a direction), nothing in the scene shows in the
mirrors (no local reflections), and there is no clear coat, sheen or transmission.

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

## Drawn small, shown sharp

```clarity
<Scene quality={ quality } upscale={ upscaler() }> … </Scene>
<Scene upscale={ upscaler({ mode: "temporal", scale: 0.5 }) }> … </Scene>
```

With `upscale`, the canvas keeps its full size and the scene is drawn into a picture `scale`
times as large (the dial's `scale`, unless you give one), then enlarged:

- `'spatial'` works on one frame: a bicubic enlargement that follows edges, so slanted lines do
  not come out as stairs, then sharpening that backs off where contrast is already high.
- `'temporal'` draws every frame a fraction of a pixel aside and adds the frames up in a
  full-size picture that follows the camera through the depth of what was drawn. A still view
  goes on improving for `frames` frames (16), then nothing more is drawn.

A level of the dial may say `upscale: 'spatial' | 'temporal' | 'off'`. On the browser test's
scene, drawn at half size, the mean error against the full-size picture was 8.9 when stretched,
7.9 through the spatial upscaler and 4.7 through the temporal one (software GPU, a still view).

This is the job DLSS does in native engines, with what a browser has: DLSS itself is NVIDIA's and
does not reach the web. There are no motion vectors, so in `'temporal'` something that moves on
its own leaves a faint trail (a moving camera is followed exactly). The upscaler takes the
place of a lens: `effects` wins when both are given.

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

## A world of blocks

```clarity
import { Scene, Voxels, createVoxels, Orbit, pointerEvents, HemisphereLight, DirectionalLight } from '@clarity-js/gl'

component Island() {
  const world = createVoxels({ blocks: { grass: "#5b8c3a", dirt: "#8a5a2b", water: { color: "#3b82f6", opacity: 0.6 } } })
  const ground = world.generate([-16, 0, -16], [15, 6, 15], (x, y, z) => {
    const h = 3 + Math.round(2 * Math.sin(x / 5) * Math.cos(z / 6))
    return y < h ? "dirt" : y === h ? "grass" : y <= 2 ? "water" : null
  })

  render {
    <Scene events={ pointerEvents } shadows camera={ { position: [24, 20, 24] } }>
      <Orbit target={ [0, 3, 0] } />
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [10, 20, 6] } intensity={ 1.5 } castShadow />
      <Voxels world={ world } castShadow receiveShadow
              on:click={ world.set(e.block[0], e.block[1], e.block[2], 0) }
              on:contextmenu={ world.set(e.place[0], e.place[1], e.place[2], "dirt") } />
    </Scene>
  }
}
```

`createVoxels({ blocks, chunk })` keeps a world of blocks in chunks (16 a side unless you say
otherwise); each chunk is one mesh. Faces between two solid blocks are never made, flat runs of
one block are joined into a single rectangle, and corners where blocks meet are shaded a little.
A block with `opacity` below 1 is seen through, and drawn after the solid ones.

- `world.set(x, y, z, block)`, `get`, `fill(min, max, block)`, `generate(min, max, fn)`, `each`,
  `bounds()`, `clear()`. A block is a name or its number; `0` or `null` takes it away. A change
  re-meshes the chunk it is in, and a neighbour when the block lies on its border. Nothing else.
- A pointer event on `<Voxels>` says which block: `e.block`, `e.face`, `e.place` (the empty cell
  in front, where a new block would go), `e.id`, `e.name`.
- `world.pick(origin, direction, far)` walks a ray from cell to cell, with no triangles: the same
  answer, for a crosshair or an agent. It works through a world that was moved, turned or scaled.
- `world.move(position, half, delta)` slides a box through the world, one axis at a time, so a
  player lands on floors and slides along walls: `{ position, hit, grounded }`.
- `world.save()` is plain data, run-length packed; `load()` matches blocks by name.
- `parseVox(bytes)` and `loadVox(url)` read a MagicaVoxel `.vox` model, turned to stand on y;
  `world.paste(model, at)` builds it.
- `<Voxels budget={ 4 }>` spends at most that many milliseconds a frame on meshing, when a big
  world changes all at once. By hand: `scene.add(world.attach(lights).node)`, then
  `world.update()` before you draw.

Not here: light that spreads from block to block, textures on faces (a block is one colour), and
more than 255 kinds of block. Blocks you can see through share one opacity.

## Cloud, smoke and fire

```clarity
import { Scene, Volume, cloudVolume, loadVDB, createQuality, HemisphereLight, DirectionalLight } from '@clarity-js/gl'

component Sky() {
  state smoke = null
  const quality = createQuality()
  const cloud = cloudVolume({ size: 48, seed: 3, cover: 0.6 })
  onMount { loadVDB("/smoke.vdb", { max: 96 }).then((v) => { smoke = v }) }

  render {
    <Scene quality={ quality } background="#6aa8e8" camera={ { position: [0, 4, 16] } }>
      <HemisphereLight intensity={ 0.7 } />
      <DirectionalLight position={ [8, 10, 4] } intensity={ 2 } />
      <Volume data={ cloud } scale={ [10, 5, 10] } position={ [-5, 4, -5] } density={ 5 }
              steps={ quality.use("steps") } detail={ 0.4 } wind={ [0.05, 0, 0] } />
      <when test={ smoke }>
        <Volume data={ smoke } scale={ [4, 8, 4] } position={ [-2, 0, -2] } color="#262626" fire={ 1.5 } />
      </when>
    </Scene>
  }
}
```

`<Volume>` fills the box from 0 to 1 on each axis (place and scale it like any node) with
density kept as bytes in a 3D texture. For every pixel the shader walks through the box and adds
up what is in the way; each sample is lit by the scene's sun, after a short walk towards it, so
a cloud shades itself, and by the sky and the ground. `fire` makes hot parts glow; `detail` eats
into the shape with noise that drifts with `wind`; `steps` is how many samples a pixel takes
(give it `quality.use("steps")` and it follows the dial).

- `makeVolume(size, fn)` builds a volume from a function, `cloudVolume({ seed, cover })` a cloud
  with no file.
- `loadVDB(url, { grid, heat, max, up })` reads an OpenVDB file: float, half-float and double
  grids of the usual tree, stored plain, zipped or in Blosc frames (LZ4). It was tried on three
  of the sample files from openvdb.org (sphere, cube, smoke): the number of voxels read is the
  number each file says it holds. A level set (a model kept as distances) comes out as a solid
  shape. `parseVDB(bytes)` lists a file's grids; `vdbVolume(file, options)` makes the
  volume; `volume.worldSize` is its size in the file's own units. The inflate and the LZ4 are
  part of the package: there are no dependencies.

A volume is drawn after solid things, where its far side is in front of them, so something
standing inside one hides the part of it in front of itself. Not read from `.vdb` files: grids of
vectors or points, and Blosc with a codec other than LZ4 or zlib.

## Gaussian splats

```clarity
import { Scene, Splats, Mesh, Orbit, loadSplats } from '@clarity-js/gl'

component Garden() {
  state garden = null
  onMount { loadSplats("/garden.ply").then((s) => { garden = s }) }

  render {
    <Scene camera={ { position: [0, 1.5, 4] } }>
      <Orbit target={ [0, 1, 0] } />
      <Splats data={ garden } rotation={ [0, 0, Math.PI] } />
      <Mesh geometry="sphere" args={ [0.2] } position={ [0, 1, 0] } color="#ffcc00" />
    </Scene>
  }
}
```

`loadSplats(url)` reads a 3D Gaussian Splatting `.ply` (binary) or a `.splat` file;
`parseSplats(bytes)` does the same from bytes, `makeSplats({ count, position, scale, rotation,
color })` from numbers. `<Splats data>` draws each splat as one rectangle shaped by where its
ellipsoid lands on the screen, laid over one another from the farthest to the nearest. The
order is worked out again when the view has turned: in a worker for more than twenty thousand
splats, and the old order is drawn until the new one arrives. Meshes stand in the same space,
in front of and behind splats. Captures often hang upside down: turn them with `rotation`.

Not drawn: light that changes with the angle (a `.ply` may carry it; the base colour is kept),
and shadows from or onto splats. Compressed files (`.spz`, `.ksplat`) are not read.

## Particles on the GPU

```clarity
<Particles count={ 20000 } rate={ 8000 } lifetime={ [0.6, 1.4] } position={ [0, 1, 0] }
           velocity={ [0, 4, 0] } velocitySpread={ 1.5 } gravity={ [0, -6, 0] }
           size={ [0.12, 0] } color={ ["#ffd27a", "#ff3b00"] } />
```

```js
const sparks = createParticles(lights, { count: 5000, rate: 0, floor: 0, bounce: 0.5, stretch: 0.3 })
root.add(sparks.node)
sparks.emit(400)                                   // a burst, where sparks.node is
frame((dt) => sparks.update(renderer, dt))         // before the scene is drawn
```

Where each particle is and how fast it moves is kept in two buffers on the GPU. Every frame a
vertex shader reads one and writes the other: born, pushed by gravity, slowed by `drag`, stirred
by `turbulence`, bounced off a `floor`, aged. Nothing comes back to JavaScript, so a hundred
thousand are one call to work out and one call to draw (the browser test does exactly that).

- Born in a box (`spread`) or a ball (`radius`) around the emitter, `rate` a second, plus
  `emit(n)` for a burst. `emitting={ false }` stops births; the ones alive live on.
- `size`, `color` and `opacity` take one value or `[at birth, at death]`. `stretch` draws them
  longer along their way (sparks, rain). `blend="add"` is light that adds up, `"alpha"` things
  that cover; `texture` gives each a picture in place of the soft dot.
- A force of your own is a line of GLSL: `force="vel += (uTarget - pos) * 6.0 * dt;"` with
  `uniforms={ { uTarget: { value: [0, 2, 0] } } }`. The uniform is declared for you.
- The emitter moves with `position`; particles already born stay in the world.
- While any is alive or due the scene keeps drawing; after the last one it rests.

They are for show: chance comes from whole-number arithmetic, which every GPU does alike, but
the sums that follow differ in their last digits from one GPU to another, so a game's rules
should not depend on where a particle is. See-through particles (`"alpha"`) are not sorted among
themselves. The piece underneath is general: `material({ feedback: { out: 'attribute' } })` and
`feedback(renderer, from, to, material)` keep whatever a vertex shader works out.

## Words in the scene

```clarity
<Text text={ "Level " + level } size={ 0.6 } color="#ffffff" position={ [0, 2, 0] } billboard />
<Text size={ 1.2 } font="Georgia, serif" weight={ 700 } outlineWidth={ 0.06 } outlineColor="#000000">GAME OVER</Text>
```

Any font the page has, with no font file to ship and none to convert: the browser draws each
letter once, the letter is turned into a field of distances to its outline, and all of them are
kept in one picture that grows as letters are first used. A shader finds the outline again at
whatever size the letter is shown, so text stays sharp when it is large or close (in the browser
test, 22% of the lit pixels were in-between ones along the edges at the size the letters were
drawn at, and 8% at two and a half times that size), takes an outline, and a whole `<Text>` is
one draw call.

- `text`, or the element's own content; either may be state.
- `size` is the height of the letters in the scene. `maxWidth` breaks lines at spaces; `align`,
  `anchorX`, `anchorY`, `lineHeight`, `letterSpacing` place them. Pairs of letters are kerned as
  the browser kerns them.
- `billboard` turns it to the camera. `depthTest={ false }` shows it through what is in front.
- It takes `on:click` and the other pointer events, on its letters (not as a billboard).
- The words are also in the page, inside the hidden element, for whatever reads the page.
- A web font that arrives late is picked up: the letters are made again when it loads.

`createText(lights, options)` is the same by hand; `createFont()`, `layoutText()` and
`distanceField()` are the pieces. Letters are placed one by one, so scripts whose letters join or
reorder (Arabic, Devanagari) do not come out right, and an emoji is drawn in one colour. Colours
go through the same tone curve as the rest of the scene.

## Without a mouse, and without eyes

```clarity
<Scene events={ pointerEvents } a11y={ accessible } label="A room with two doors" announce={ message }>
  <Mesh geometry="box" label="Red door" on:click={ open("red") } />
  <Mesh geometry="sphere" label="The moon" />
  <Mesh geometry="box" label="Volume" role="slider" focusable aria={ { valuenow: volume, valuemin: 0, valuemax: 10 } }
        on:keydown={ (e) => turn(e) } />
</Scene>
```

A canvas is one opaque picture to the keyboard and to a screen reader. With
`a11y={ accessible }`, every node that has a `label` gets a real element laid over the place
where it is drawn, moved there again each time the scene is drawn:

- A node with a `label` and an `on:click` is a `<button>`. Tab reaches it in the order the
  scene is written, Enter and Space press it, and so do a screen reader, a switch and voice
  control, the way they press any button. The press arrives at the mesh's own `on:click`
  (`e.keyboard` is true).
- A node with a label and nothing to press is read out as a picture. A `<Text>` is read as its
  words, with no label needed.
- `role` gives another ARIA role, `focusable` puts a node in the Tab order (or takes a button
  out of it), `aria` sets `aria-*` attributes from state.
- `on:focus`, `on:blur`, `on:keydown` and `on:keyup` reach the node and rise through its
  parents, as a click does: a mesh can light up when the keyboard is on it.
- The pointer does not see these elements: it goes on to the canvas as before. They show
  nothing but a ring where the keyboard is (restyle it under `[data-clarity-a11y] > :focus-visible`).
- `<Scene label>` names the picture as a whole. `announce={ message }` has a screen reader say
  a message when it changes; `api.announce(text, urgent)` does it by hand.

A label on a mesh in a scene with no `a11y` warns once in the console. The browser test walks a
scene with Tab alone, presses meshes with Enter and Space, and finds every one of them by role
and name, as assistive technology does. It has not been tried with a real screen reader yet.

`describeView(scene)` says what is in the picture, for an agent that has no eyes:

```js
describeView(api).text
// A view 400 × 300 from (3, 0, 8) looking along (-0.35, 0, -0.94). 5 things with a name in it, nearest first:
// - "Volume" (dial): mesh #0000ff, right, 8.08 away, 24% of the view high
// - "Green ball" (ball): mesh #00ff00, centre, 8.54 away, 19% of the view high, can be clicked
// - "Level 3": text, top, 9.16 away, 29% of the view high
// - "Red box" (box): mesh #ffff00, left, 9.43 away, 26% of the view high, can be clicked
```

It lists every node with a `name` or a `label` that is in view, nearest first, as data as well
(`things`: kind, place in the world and on the screen, distance, colour, `clickable`, and
`behind`: what stands in front of it, found with a ray). It reads the scene, not the pixels, so
it costs no drawing and does not see what a shader paints.

## What is built on it

Every 3D demo on clarity-js.com, with no other 3D code on the page (JavaScript in total, gzip):

- **Zoa Garden** (`website/demos-src/src/zoa/`): a reef tank in a dark room. Every polyp of eight
  mats is one instanced draw call: a column, a disc and two rows of tentacles that the vertex
  shader curls into a bud when the polyp shuts. Three lights that are a few uniforms each, pigments
  that glow under the blue one, glass that only adds light, and the lamp's light in the water
  summed along each line of sight by a formula, with no steps. 47 KB.
- **The Lagoon Wakes** (`website/demos-src/src/lagoon/`): a reef lagoon from the air, in daylight.
  One mesh drawn as the sea bed and again as the surface over it, caustics, ripples that refract,
  three hundred instanced fish with their shadows, thirteen kinds of coral that sway and grow,
  sharks, mantas, a turtle and orcas modelled in code and swimming in the vertex shader, a dive
  under the surface and four hours of the day. 58 KB.
- **Storm in a Tea Glass** (`website/demos-src/src/teastorm/`): eight weathers in a glass of tea,
  made entirely from the skill pack's recipes (`/skills`): particles, lightning, flames, ripples,
  a lens, a glass turned on a lathe. 46 KB.
- **Orb Run** (`website/demos-src/src/OrbRun.clarity`): the scene is markup — meshes, groups and
  lights bound to state. 29 KB.
- **Coral Light** (`website/demos-src/src/reef/`): thousands of instanced corals from joined
  shapes, one lit shader with caustics, sway and a spreading colour, fish that face where they
  swim, bloom. 51 KB.
- **Serpentine** (`website/demos-src/src/serpentine/`): bodies wrapped round a float texture in the
  vertex shader, per-scale skin, a clear coat and thin-film iridescence, a studio written as a
  function instead of an environment map, depth of field. 56 KB.
- **Dustup** (`website/demos-src/src/dustup/`): instanced rocks, a shadow map, a top-down dust map,
  a ray-marched volume, bloom. 43 KB.
- **Lightkeeper** (`website/demos-src/src/lightkeeper/`): a Gerstner sea, wakes in a feedback texture,
  a beam ray-marched through mist with its own shadow map. 44 KB.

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
