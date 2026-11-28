# @clarity-js/gl

Clarity's own 3D renderer. WebGL2, no dependencies. A scene can be markup bound to state, or a
tree you build by hand, down to the shader — and the two mix freely.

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
| `<Scene>` | `camera { fov, near, far, position, lookAt }`, `background`, `fog { color, near, far, density }`, `shadows`, `antialias`, `dpr`, `frameloop`, `root` (a Node of your own), `lights` (a set of your own), `effects` (a lens), `onCreated(api)` |
| `<Mesh>` | `geometry` (`box`, `sphere`, `icosahedron`, `octahedron`, `plane`, `ground`, `cylinder`, `cone`, `torus`, a triangle list or a `Geometry`) with `args`; `material` (`standard`, `basic` or your own); `color`, `emissive`, `emissiveIntensity`, `roughness`, `metalness`, `flatShading`, `receiveShadow`, `opacity` |
| `<Group>`, `<Primitive object>` | children move with a group; `Primitive` puts a tree you built into the scene |
| `<HemisphereLight>`, `<AmbientLight>`, `<DirectionalLight>`, `<PointLight>` | `color`, `intensity`; the sun: `position`, `target`, `castShadow`, `shadowMapSize`, `shadowCameraSize`; a lamp: `distance`, `decay` (up to four, they travel with their group) |
| all of them | `name`, `position`, `rotation`, `scale` (also `position-x` …), `visible`, `castShadow`, `renderOrder`, `ref` |

`api` (from `onCreated`): `camera`, `scene`, `lights`, `renderer`, `effects`, `stats`, `invalidate()`,
`screenshot(type)`.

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
| `material({ vertex, fragment, uniforms, defines, blend, … })` | A shader and how it is drawn. Uniforms are `{ value }` boxes: share one box between materials and change it once. |
| `Node(geometry?, material?)`, `Camera` | A small scene graph: a node with a geometry and a material is drawn. `order`, `layers`, `rotation` or `quaternion`. `camera.place(eye, target)`, `camera.project(point)`, `camera.toGround(x, y)`, `camera.ray(x, y)`. |
| `createLights()`, `standard`, `basic`, `LIGHTS` | Sky and ground light, a sun with a soft shadow map, four lamps, fog; a lit material, a plain one, and the GLSL to light your own. |
| `renderer.render(root, camera, { override, layers })` | Draw a scene; `override` draws everything with one material (a shadow pass). |
| `renderer.target(w, h, { depth, samples })` | Draw into a texture: HDR, multisampled, with a readable depth texture, or a shadow map the GPU compares and filters. |
| `Texture` | Pixels you made yourself: numbers (`rgba8`, `r8`, a cube of bytes with `depth`), colours as written (`srgb8`, e.g. a canvas you drew), or floats a vertex shader reads (`rgba32f`). It reaches the GPU the first time a shader uses it, so a world can be built before there is a renderer; `touch()` after changing `data`. `noise3D()` makes tileable noise for fog and dust. |
| `createPass`, `createBloom`, `createFeedback`, `createAutoScale`, `GLSL` | The pieces a post-processing lens is made of. |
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

## What is built on it

Every 3D demo on clarity-js.com, with no other 3D code on the page (JavaScript in total, gzip):

- **The Lagoon Wakes** (`website/demos-src/src/lagoon/`): a reef lagoon from the air, in daylight.
  One mesh drawn as the sea bed and again as the surface over it, caustics, ripples that refract,
  three hundred instanced fish with their shadows, thirteen kinds of coral that sway and grow,
  sharks, mantas, a turtle and orcas modelled in code and swimming in the vertex shader, a dive
  under the surface and four hours of the day. 57 KB.
- **Storm in a Tea Glass** (`website/demos-src/src/teastorm/`): eight weathers in a glass of tea,
  made entirely from the skill pack's recipes (`/skills`): particles, lightning, flames, ripples,
  a lens, a glass turned on a lathe. 45 KB.
- **Orb Run** (`website/demos-src/src/OrbRun.clarity`): the scene is markup — meshes, groups and
  lights bound to state. 27 KB.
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
compressed glTF (Draco, meshopt, KTX2), picking (clicking on a mesh), frustum culling.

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
the renderer, nodes, geometry, materials, lights, the loader and the animator.
