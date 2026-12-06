# @clarity-js/gl

Clarity's own 3D renderer. WebGL2, and WebGPU where the browser has it; no dependencies. A scene
can be markup bound to state, or a tree you build by hand, down to the shader — and the two mix
freely. The shaders are GLSL, written once: on WebGPU the renderer translates them itself.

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
| `<HemisphereLight>`, `<AmbientLight>`, `<DirectionalLight>`, `<PointLight>`, `<SpotLight>` | `color`, `intensity`; the sun: `position`, `target`, `castShadow`, `shadowMapSize`, `shadowCameraSize`; a lamp (a point light shines all round, a spot light in a cone): `distance`, `decay`, `castShadow`, `shadowMapSize`; a cone also `target`, `angle` (degrees to its edge), `penumbra`. Up to eight lamps; they travel with their group |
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
| `createLights()`, `standard`, `basic`, `LIGHTS` | Sky and ground light, a sun with a soft shadow map, eight lamps (`point()` all round, `spot()` in a cone), fog; a lit material, a plain one, and the GLSL to light your own. |
| `<Environment>`, `createEnvironment`, `sky`, `loadEnvironment`, `useEnvironment` | Light from the surroundings: a sky made in code or a panorama (`.hdr` or a picture), mirrored by metals and gathered by matte surfaces. |
| `renderer.render(root, camera, { override, layers })` | Draw a scene; `override` draws everything with one material (a shadow pass). |
| `renderer.target(w, h, { depth, samples })` | Draw into a texture: HDR, multisampled, with a readable depth texture, or a shadow map the GPU compares and filters. |
| `Texture` | Pixels you made yourself: numbers (`rgba8`, `r8`, a cube of bytes with `depth`), colours as written (`srgb8`, e.g. a canvas you drew), or floats a vertex shader reads (`rgba32f`). It reaches the GPU the first time a shader uses it, so a world can be built before there is a renderer; `touch()` after changing `data`. `noise3D()` makes tileable noise for fog and dust. |
| `createPass`, `createBloom`, `createFeedback`, `createAutoScale`, `GLSL` | The pieces a post-processing lens is made of. |
| `createLens({ passes })`, `ambientOcclusion`, `depthOfField`, `outline`, `reflections`, `motionBlur`, `fxaa`, `taa`, `grade`, `lensPass` | A ready lens for `<Scene effects>` and what it can do to the picture. See below. |
| `<Handle>`, `<Draggable>` (`createHandle`, `drag`) | Arrows, rings and sticks to move, turn and scale what is picked; a group that goes with the pointer. See below. |
| `<Axes>`, `<Grid>`, `<Bounds>`, `<Frustum>`, `<Bones>`, `<Lamps>`, `boundsOf` | Things drawn to see what is there: the three directions, a grid, a box round a thing, what a camera sees, a skeleton's bones, every lamp where it is. |
| `<Orthographic>`, `<Walk>`, `<Fly>`, `<MapControls>` (`orthographic`, `createWalk`, `createFly`, `createMap`) | A camera with no perspective; a camera on foot, in flight, and over a map. See below. |
| `raycast(root, origin, direction)`, `pointerEvents`, `createOrbit` / `<Orbit>` | Which mesh a ray meets and where; the pointer on meshes; a camera you turn with a drag. |
| `createQuality()` | One dial for resolution, shadows, effects and whatever of yours should follow it. |
| `readFrame(scene)`, `packFrame(frame)` | The picture a scene draws, as bytes: for golden-frame tests. |
| `box`, `cylinder`, `cone`, `sphere`, `octahedron`, `torus`, `lathe`, `plane`, `ground`, `gridLines` | Shapes as plain triangle lists: move them (`translate`, `scale`, `rotateX/Y/Z`), bend them, and join many into one geometry. |
| `capsule`, `ring`, `disc`, `tube`, `torusKnot`, `polygon`, `extrude`, the regular solids; `catmullRom`, `bezier`, `polyline`, `path` | More shapes, and curves to build them along and to move along. See below. |
| `<Line>`, `<Sprite>`, `<LOD>`, `clip` | Lines with a width, pictures that face the eye, levels of detail, and planes that cut a surface open. See below. |
| `<Culling>`, `cullCopies`, `occluders` | Of a mesh drawn in many copies, only the copies that can be seen: decided on the GPU with WebGPU, what is hidden behind other things included. See below. |
| `buildClusters`, `<VirtualMesh>`, `createVirtual`, `cutOf`, `packClusters`, `loadClusters` | Virtual geometry: a mesh of any number of triangles cut into clusters with coarser clusters over them, and drawn with as many as the picture needs, chosen on the GPU with WebGPU. See below. |
| `<ReflectionProbe>`, `reflectionProbe` | The scene as its own surroundings: mirrors that show the room they are in. See below. |
| `videoTexture` | A `<video>` as a texture, sent again frame by frame. |
| `loadKTX2`, `useKTX2`, `openKTX2`, `readKTX2`, `parseKTX2`, `decodeUASTC`, `packUASTC`, `bc7UASTC`, `decodeETC1S`, `packETC1S`, `bcETC1S`, `unzstd` | A picture from a KTX2 file; models' KTX2 pictures read; what a Texture is made of; the file opened; its header alone; UASTC blocks to pixels, to ASTC blocks, or to the nearest BC7 blocks; an ETC1S picture's slices to pixels, to ETC1 blocks (ETC2's with alpha), or to the nearest BC1 blocks (BC3 with alpha); Zstandard, opened. See "KTX2 pictures". |
| `loadOBJ`, `loadSTL`, `loadPLY`, `loadDRC`, `parseOBJ`, `parseMTL`, `parseSTL`, `parsePLY`, `pointsMaterial` | Models in the older formats, and a Draco file on its own, as what `loadGLTF()` gives; the readers alone; a material for a cloud of points. See "OBJ, STL and PLY". |
| `<AreaLight>`, `areaLight`, `areaShadows` | A light with an area: a glowing rectangle, disc or tube (a window, a screen, a light box, a strip light), and its soft shadows. See below. |
| `glass`, `refraction` | Light through glass: what is behind a thing of glass seen through it, bent, tinted, frosted. See below. |
| `transparency` | See-through surfaces drawn right whatever order they come in: a pass for `createLens`. See below. |
| `bounce`, `lightProbes` | Light that bounces, with nothing baked: from what is in the picture, and from a grid of points that also sees what is out of sight. Passes for `createLens`. See below. |
| `normals(triangles, crease)` | Which way every corner faces, for lighting: facets at 0, rounded edges under the crease angle. |
| `webgpu`, `defaultBackend` | `<Scene backend={ webgpu }>`: the same scene on WebGPU where the browser has it, on WebGL2 where it has not. See below. |
| `compute(renderer, { count, state, step })` | Work done on the GPU for every element of a set and kept there: one GLSL step, a compute pass on WebGPU, transform feedback on WebGL2. |
| `loadTexture`, `@clarity-js/gl/assets` | The asset step of the build: models packed to a fifth of their size and named for TypeScript, pictures packed the way the GPU keeps them. |
| `<Island>`, `saveStill` | A still picture from the server, the scene when it comes into view. |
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

Any number of clips can play at once, each with a weight, and what the weights leave of 1 is the
model standing still:

```js
anim.mix({ Walk: 0.3, Run: 0.7 }, { sync: true })  // both at once; in step, so the feet land together
anim.mix({ Walk: 1 - pace, Run: pace })            // every frame: the weights move, nothing starts over
anim.weights                                       // { Walk: 0.3, Run: 0.7 }
```

`sync` makes the clips of a mix come round together: each runs at the speed that fits the time
their mix takes, so a walk of one second and a run of half a second do not stumble over each
other. `mix()` with `fade` goes to the new weights over that long; without it the weights go on
from where they are, which is what following a speed needs. In markup,
`animation={ { Walk: 1 - pace, Run: pace } }` does the same.

A state machine decides which of them play, from a few numbers you keep up to date:

```js
import { createStateMachine } from '@clarity-js/gl'

const gait = createStateMachine(anim, {
  start: 'idle',
  states: {
    idle: 'Idle',                                                   // a clip, looping
    move: { mix: (p) => ({ Walk: 1 - p.speed, Run: p.speed }) },    // several, by weight, kept in step
    jump: { clip: 'Jump', loop: false, then: 'move', fade: 0.1 },   // once, then on to another state
  },
  moves: [                                                          // the first that holds is taken
    { from: 'idle', to: 'move', when: (p) => p.speed > 0.05 },
    { from: 'move', to: 'idle', when: (p) => p.speed <= 0.05 },
    { from: ['idle', 'move'], to: 'jump', when: (p) => p.jump },
  ],
  params: { speed: 0, jump: false },
})
frame((dt) => { gait.params.speed = pace; gait.update(dt) })        // update() moves the animator too
```

`gait.state`, `gait.time` (seconds in this state), `gait.go('jump')` by hand, and
`gait.onChange = (to, from) => …`. In markup the model makes it and feeds it:
`<Model src=… states={ (animator) => createStateMachine(animator, { … }) } params={ { speed: pace, jump } } />`.
A page that uses no state machine does not carry one.

`loadGLTF` reads glTF 2.0 (`.glb`, `.gltf`, bytes or JSON): meshes, the node tree,
metallic-roughness materials with their pictures (`textured()`: base colour, normal, metal/rough,
emissive, occlusion, cut-out and blended alpha), skins, morph targets, the cameras and lights kept in the
file, and animations of position, rotation, scale and morph weights (step, linear, cubic). A skeleton is a `Skin`: joints are Nodes in the scene graph, the bones
reach the vertex shader as a small float texture, and `standard()`, `basic()`, `textured()` and
the shadow pass all move with them (`SKIN` is the GLSL for a shader of your own). Clips are plain
data, so they can be written in code as well as loaded.

A mesh's other shapes (morph targets: a face's expressions) are read with their names:
`model.morphs` lists them, `model.morph('smile', 0.8)` sets one on every mesh that has it, and a
clip of weights plays like any other. The corners are moved on the CPU and sent again, so
shadows, clicks and bounds follow, and it is the same on WebGL2 and WebGPU. Without a model:
`blendShapes(geometry, weights)` for a geometry that has `morph`. `model.cameras` and
`model.lights` give what the file keeps (`KHR_lights_punctual`), each with its node and its
numbers; the scene does not switch to them by itself.

Models packed by meshoptimizer (gltfpack, glTF-Transform: `EXT_meshopt_compression` and
`KHR_meshopt_compression`) are read. The decoder is the package's own, written from the Khronos
specification: attributes in both versions of the stream, triangles, indices, and the
octahedral, quaternion, exponential and colour filters. It is fetched only by a page that loads
such a model. The numbers such files keep in few bits (`KHR_mesh_quantization`) are read as
they are, and a material that moves or scales its pictures (`KHR_texture_transform`) has that
put into the mesh's coordinates. A material that lets light through
(`KHR_materials_transmission`, with `KHR_materials_ior` and `KHR_materials_volume`) is made
glass as `glass()` makes one (see "Light through glass": the `refraction()` pass shows what is
behind it, bent; without the pass it is see-through), and a mesh the file draws many times
(`EXT_mesh_gpu_instancing`) is drawn in one call. Of the physical extras the numbers are read, and
the pictures of clearcoat and iridescence; `KHR_materials_specular` and `KHR_materials_ior` are
read on what is not glass, `KHR_materials_dispersion` on what is. A file that keeps several
finishes for one model (`KHR_materials_variants`) lists them in `model.variants`, and
`model.variant('name')` puts one on (`null`: the file's own). Pictures a model keeps in KTX2 files (`KHR_texture_basisu`) are read once
the page has called `useKTX2()`: both kinds of Basis Universal picture, UASTC and ETC1S (see
"KTX2 pictures"). Meshes packed by Draco (`KHR_draco_mesh_compression`) are opened by a decoder
of the package's own, written from the format's specification and held to files Draco's own
encoder made; it is fetched only by a model that needs it (8.2 KB gzipped), and there is
nothing to set up. Point clouds are read too, packed in order or as a k-d tree (the tree's sixth
level is held to a file Draco's own encoder made; the other levels to this package's test
encoder). Not read: Draco files older than version 2.2, and k-d trees older than 2.3.

### KTX2 pictures

```js
import { loadKTX2 } from '@clarity-js/gl'

const wall = await loadKTX2('/textures/wall.ktx2', { renderer })     // a Texture
// <Mesh geometry="plane" map={ wall } />
```

KTX 2.0 is the file pictures made for a GPU travel in. `loadKTX2()` reads the whole container
(header, levels, the data format descriptor, the keys), with levels stored plain or squeezed
with Zstandard (a decoder of the package's own, written from RFC 8878: `unzstd(bytes)`) or
with zlib, and gives a `Texture`:

- **Plain pictures** (R8, RG8, RGB8, RGBA8, blue-first too, as colours or as numbers, and
  floats of 16 and 32 bits, and the packed floats R11G11B10 and RGB9E5, opened to 16-bit
  floats) on every GPU. Smaller copies are made on the GPU. A picture
  stored bottom row first (`KTXorientation` `ru`) is turned the right way up.
- **BC1, BC3, BC4, BC5, BC6H, BC7** (desktops) **and ETC2, ASTC in blocks of every size** (phones,
  headsets, Apple's chips) stay packed (BC4 and BC5, one and two channels, are opened to plain
  pixels where the GPU does not read them; BC6H and the ASTC blocks other than 4 × 4 are passed
  on as the file has them and have not been tried here on a GPU that reads them): they are given to the GPU as they are, with the file's
  smaller copies, and take a quarter to an eighth of the memory. A `.ktx2` of blocks holds
  one kind, so on a GPU that does not read it the loader says so (pass the `renderer` that
  will draw); `loadTexture()` with the asset step keeps both BC and ETC2, and a Basis
  Universal picture, below, is read on every GPU.

- **UASTC**, the high-quality kind of Basis Universal picture, is opened to plain pixels by
  a decoder of the package's own (`decodeUASTC(blocks, width, height)`), written from the
  format's specification and held to its sixty-four example blocks, exactly. Where the GPU
  of the `renderer` you name reads ASTC (phones, headsets, Apple's chips), a picture that
  has its levels in the file is not opened at all: UASTC is a part of ASTC written another
  way, and its blocks are given to the GPU as ASTC blocks (`packUASTC()`), every level, at
  a quarter of the memory, the same picture. Where the GPU reads BC7 and not ASTC (desktop
  cards on Windows and Linux), the blocks are given as BC7 blocks instead (`bc7UASTC()`),
  at the same quarter. That turning is near, not exact, since BC7 keeps the ends of a
  colour line more coarsely: measured against the opened pixels, a photograph is at 52 dB
  and no channel of any pixel more than 6 of 255 away, a picture of every kind of block at
  46.6 dB and 4. A picture that keeps two numbers, as normals
  do, has them in red and green; one that keeps the second in alpha is opened, so that it
  can be moved to green. `{ pixels: true }`, or no renderer named, opens any of them, exactly.
- **ETC1S** (BasisLZ), the small kind of Basis Universal picture and the one most `.ktx2`
  files made for the web hold, is opened to plain pixels by a decoder of the package's own
  too (`decodeETC1S(books, colour, second, width, height)`), written from the format's
  specification: the file's two books, of colours and of patterns, then each slice. A
  second slice is the picture's alpha, or the second of two numbers. It was held to files
  real encoders made (basisu, libktx, toktx), compared with the pictures they were made
  from, not, byte for byte, to the reference transcoder. Where the GPU of the `renderer` you
  name reads ETC2 (phones, headsets, Apple's chips), a picture of colours alone that has
  its levels in the file is not opened at all: its blocks are given to the GPU as ETC1
  blocks (`packETC1S()`), every level, at an eighth of the memory, and exactly the same
  picture, since an ETC1S block is an ETC1 block said in fewer bits. Where the GPU reads
  BC and not ETC2 (desktop cards on Windows and Linux) the blocks are given as BC1 blocks
  instead (`bcETC1S()`), at the same eighth: near, not exact, since BC1 keeps two colours
  and the thirds between them where ETC1S has four shades (a photograph at 47 dB, colour
  maps at 42 to 58 dB; the worst pixels, where a strong contrast is cut off at black or
  white, 22 to 30 of 255 away). A picture with alpha is kept packed the same way, in
  blocks of sixteen bytes at a quarter of the memory: ETC2's, with the colours exact and
  the alpha the nearest ETC2 can say (within 5 of 255 on a real picture), or BC3's on
  desktops (alpha within 13). With two numbers, or `{ pixels: true }`, or no renderer
  named, it is opened to pixels.

A model that keeps its pictures in KTX2 files (glTF's `KHR_texture_basisu`) has them read
once the page has called `useKTX2()` (`import { useKTX2 } from '@clarity-js/gl'`); it is
asked for by name so that a page whose models have no such pictures does not carry the
reader.

**Not read:** BC4, BC5, ASTC in blocks other than 4 × 4, cube maps, arrays, 3D pictures and texture video (ETC1S frames that
refer to the frame before). Each is refused with its name. `parseKTX2(bytes)` gives a file's header alone (what it holds, its
sizes and keys), `readKTX2(bytes)` its levels opened, `openKTX2(bytes)` what a Texture is
made of.

### OBJ, STL and PLY

```js
import { loadOBJ, loadSTL, loadPLY, loadDRC } from '@clarity-js/gl'

const chair = await loadOBJ('/models/chair.obj', { lights })     // its .mtl and pictures are fetched from beside it
const part  = await loadSTL('/models/bracket.stl', { lights, up: 'z', color: '#9aa4b0', metalness: 1, roughness: 0.4 })
const scan  = await loadPLY('/models/bunny.ply', { lights })     // corners' colours kept; with no faces: a cloud of points
const pack  = await loadDRC('/models/bunny.drc', { lights })     // a Draco file on its own: a mesh, or a cloud of points told in order
// <Model src={ chair } />
```

The older, plainer formats. Each loader takes a URL, the file's bytes or its text, and gives
what `loadGLTF()` gives (`scene`, `meshes`, `materials`, `bounds`, `find(name)`, `dispose()`),
so a `<Model>` shows it. In a `<Scene>`, pass `lights: api.lights`.

- **OBJ.** Corners, normals, uv and corners' colours; faces of any number of corners, cut as
  a fan (right for faces that bulge nowhere inwards); one mesh for each object and material;
  where the file gives no normals they are worked out, flat or, inside a smoothing group,
  rounded. Its `.mtl`: `Kd`, `Ke`, `Pr` or else `Ns` (as roughness 1 − √(Ns / 1000), which is
  what Blender writes), `Pm`, `d` or `Tr`, and the pictures `map_Kd`, `map_Ke` and `norm`.
  `mtl` gives the materials by hand (the text, or `false` for none), `material` one material
  for everything, and `model.missing` names the files that were asked for and not there. What
  the file draws as lines (`l`) and as free curves (`cstype bezier`, `bspline` or `cardinal`,
  with `rat` for weighted corners) comes as thin lines in their material's colour:
  `model.lines`, each a node already in the scene (a curve's span is cut into
  `curveSteps: 16` stretches; for a width, `<Line points={ node.geometry } width={ 3 } />`
  and `node.visible = false`). Not read: points and free surfaces,
  a picture's `-o` and `-s`, and `map_Bump`, which is meant for heights (`bumpIsNormal: true`
  if yours holds normals, as Blender's does).
- **STL.** Both kinds. The normals are worked out from the corners, by the right hand, and
  `smooth: 30` rounds the edges that meet at less than that angle. An STL says nothing of
  what it is made of: `color`, `roughness`, `metalness`, or a `material` of yours. The
  colours Materialise Magics writes are kept. Parts for printing have z up: `up: 'z'`.
- **PLY.** Written out, or binary of either byte order: x y z, normals, colours (made
  linear), uv, faces and triangle strips; every other element is skipped. A file with no
  faces is a cloud of points, each `pointSize` pixels wide (2), unlit:
  `pointsMaterial(lights, { size, color })` is that material for a geometry of points of
  your own.

`parseOBJ(text)`, `parseMTL(text)`, `parseSTL(bytes)` and `parsePLY(bytes)` are the readers
alone: plain numbers out, with no GPU and no page (a build step, a worker, a test).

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
mirrors unless a `<ReflectionProbe>` has looked at it (see below).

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
mesh that was hit), `e.point`, `e.normal`, `e.distance`, `e.nativeEvent`, and on a mesh drawn many
times by instancing `e.instance`: which copy. `pointerover` and `pointerout` go to the nearest
node that listens for anything, and do not rise; going from one copy to the next is an out and an
over. The cursor
becomes a hand over anything that takes a click (`cursor={ false }` leaves it alone), and the
end of a drag is not a click.

Picking is a ray against triangles, after a sphere around each geometry, so a mesh the ray
passes by costs one test. A mesh moved by bones is hit where its bones have put it. Only the side
of a face that is drawn can be hit. Lines and points are not picked. By hand:

```js
const { origin, direction } = camera.ray(x, y)          // a point on the screen, −1 … 1
const hit = raycast(scene, origin, direction)[0]        // nearest first: { node, point, normal, distance, triangle, instance }
mesh.on = { click(e) { … } }                            // handlers on a node you built yourself
```

Copies drawn by instancing are picked one by one, and the hit says which: `hit.instance`. They
are found where the geometry's `instanceMatrix` attribute puts them, which is what the package's
materials read. A shader of your own that places its copies another way says where they stand:
`geometry.placeCopy = (i, m) => { …sixteen numbers into m… }`. Without either, copies are not
picked.

`<Orbit>` turns the camera about `target` with a drag, comes closer with the wheel or a pinch,
and slides the target with the right button, two fingers or a shift-drag; arrow keys and `+` `−`
do the same for someone without a pointer. The camera starts where it stands. Nothing is drawn
while it rests: a turn asks for pictures until it has eased to a stop (in real time, so it still
turns while the game's clock is paused). `azimuth`, `polar`, `distance` and `target` may be
state: changing one moves the camera there the same way. By hand: `createOrbit(camera, canvas, options)`
and `orbit.update(dt)` every frame.

### No perspective, on foot, in flight, over a map

```clarity
import { Scene, Orthographic, Orbit, Walk, Fly, MapControls } from '@clarity-js/gl'

<Scene camera={ { position: [8, 8, 8] } }>
  <Orthographic />                    // things keep their size however far away
  <Orbit />                           // its zoom makes the picture larger and smaller
</Scene>

<Scene camera={ { position: [0, 1.7, 6] } }>
  <Walk eye={ 1.7 } speed={ 4 } ground={ (x, z) => heightAt(x, z) } />
</Scene>

<Scene camera={ { position: [0, 30, 30] } }>
  <MapControls target={ [0, 0, 0] } minDistance={ 5 } maxDistance={ 120 } />
</Scene>
```

`<Orthographic />` takes the perspective out of the scene's camera and keeps it out when the
scene changes size. With `height` the picture is that many units from its middle to its top;
without, it is as large as perspective would show what stands at the distance the control
beside it keeps, so an orbit's or a map's zoom works as it always does. Clicks, shadows, the
lens and its passes work as before.

`<Walk>` is a camera on foot: W A S D or the arrows move along the ground the way it faces, a
drag looks round, Shift runs (`fast` times as fast). `lock` takes the pointer on a click, so
the mouse itself looks, as in a game; Esc gives it back. `ground` is a function from (x, z) to
the height there (none: flat, where the camera stood), `eye` the height of the eye over it,
`limit` a box it stays in. On a touch screen the left half of the picture is a stick to move
with and the right half looks. `<Fly>` is the same off the ground: it moves the way it looks,
Space or E rise, Q or C sink.

`<MapControls>` is a camera over a map. A drag slides the ground, and the point taken hold of
stays under the pointer; the wheel or a pinch comes closer to where the pointer is; a
right-drag, a shift-drag or two fingers turning turn and tilt it (`rotate={ false }` keeps
north up); the arrows slide and `+` `−` zoom. `target` is the point of the ground in the middle
of the picture, `limit` where it may go.

All of them start where the camera stands, draw nothing while it rests, and take their numbers
from state. By hand: `orthographic(camera)`, `createWalk(camera, canvas, options)`,
`createFly(…)`, `createMap(…)`, each with `update(dt)` every frame.

### A handle on what is picked, and things to drag

```clarity
import { Scene, Mesh, Orbit, Handle, Draggable, Axes, Grid, Bounds, pointerEvents } from '@clarity-js/gl'

component Editor() {
  state picked = null
  state mode = "move"                              // "move" | "turn" | "scale"
  render {
    <Scene events={ pointerEvents } camera={ { position: [6, 5, 8] } }>
      <Grid size={ 20 } divisions={ 20 } /><Axes size={ 1 } />
      <Mesh geometry="box" color="#d8a657" position={ [0, 0.5, 0] } onClick={ (e) => { picked = e.object } } />
      <Draggable position={ [3, 0, 0] } snap={ 1 }><Mesh geometry="sphere" args={ [0.5, 3] } position-y={ 0.5 } /></Draggable>
      <Handle of={ picked } mode={ mode } snap={ 0.5 } turnSnap={ 15 } />
      <Bounds of={ picked } />
      <Orbit />
    </Scene>
  }
}
```

`<Handle>` sits on the node `of` gives (state that holds a node, such as the `e.object` of a
click; nothing: no handle). It is drawn over everything, the same size on the screen however
far away its thing is. `mode="move"`: three arrows, and a drag along one moves the node by what
the pointer covers along it. `mode="turn"`: three rings; the node turns by the angle the
pointer goes round the ring (a ring seen nearly edge on is taken along its length instead).
`mode="scale"`: three sticks, each scaling along one of the thing's own directions, and a
block in the middle that scales it whole. `space="local"` puts arrows and rings along the
thing's own directions; `snap` and `turnSnap` make it go in steps. A node under a parent that
is moved and turned goes where the arrow points in the world. While a part is held, nothing
else on the canvas hears the pointer: the camera control stays still, and the click that ends
the drag is not a click on what lies under it. `onStart`, `onChange` and `onEnd` are told the
node.

`<Draggable>` is a group that can be taken hold of by any of its meshes and dragged: across
the ground, keeping its height (`plane="ground"`), or keeping its distance from the camera
(`plane="view"`), with the point taken hold of staying under the pointer. `snap` and `limit`
hold it to steps and to a box.

`<Handle of={ [a, b, c] }>` is one handle on several things. It sits at the middle of where they
are; they move by as much, turn about that middle and scale away from it, as one thing would
(`pivot="each"`: each turns and scales where it stands). `onStart`, `onChange` and `onEnd` are told
the first of them and, second, all.

`<Axes>`, `<Grid>`, `<Bounds of>` and `<Frustum camera>` draw what is there: the three
directions, a grid on the ground, a box round a node and all under it (measured again for every
picture), and the part of the world another camera sees. `<Bones of={ model }>` draws a
skeleton, a line from every joint to the joint it hangs from (of a loaded model, a skinned mesh,
a node over them, or a `Skin`), over everything unless `depthTest` is set. `<Lamps size={ 0.3 }>`
draws every lamp of the scene where it is: the sun as a disc with its rays, a lamp as a small
ball and a large one at its reach, a cone of light as its cone, an area light as its outline and
the way it faces, each in its own light's colour. By hand: `createHandle(camera,
canvas, lights, options)` with `handle.update()` before each picture, `drag(camera, canvas,
node, options)`, `createAxes`, `createGrid`, `createBounds`, `createFrustum`, and
`boundsOf(node)` for the box itself.

## The page's own interface on a surface

`<Panel>` puts a part of your interface on a surface of the scene. Its children are Clarity markup,
with their state, forms, focus and screen reader:

```clarity
<Panel width={ 0.8 } height={ 0.5 } pixels={ 400 } position={ [0, 1.5, 0] } class="screen">
  <h2>{ "Pressed " + count }</h2>
  <button on:click={ count = count + 1 }>Press</button>
</Panel>
```

Where the browser has HTML-in-Canvas (`<canvas content="drawable">`, Chrome), the panel's DOM lives
inside the scene's canvas, is drawn onto a rectangle of the scene each time the browser paints it
anew (`texElementSubImage2D` on WebGL2, `drawElementImageToTexture` on WebGPU), and the canvas is
told where it was drawn, so the pointer and the keyboard find it there; what stands in front of it
hides it. Elsewhere the same DOM stands in front of the scene, turned in CSS to where the rectangle
is. `mode` (`'auto'`, `'canvas'`, `'overlay'`, may be state), `onMode`, `pixels`, `resolution`,
`lit`, `transparent`, `opacity`, `class`, `style`. By hand: `htmlInCanvas(canvas, renderer)` and
`panelTransform(world, camera, size, box, across, down)`.

### Decals

`<Decal of={ node } at={ [x, y, z] } normal={ [0, 0, 1] } size={ [w, h, depth] } map={ picture } />`
presses a picture onto a mesh you hold (a `ref`): the mesh's triangles inside the decal's box are cut
to it, given the picture and lifted a little off the surface. The decal is a child of the mesh, so it
moves with it; it bends round edges and curves, and faces that turn away get none. `spin`, `lift`,
`color`, `opacity`, `roughness`, `alphaTest`. By hand: `createDecal(lights, node, options)` →
`{ nodes, material, set(changes), dispose() }`, and `decalTriangles(geometry, world, options)`.

### Letters as solids

`textShape(text, { size, depth, font, weight, align, bevel, bevelSegments })` gives triangles for `<Mesh geometry>`: the
words are drawn in the font on a canvas, their outlines traced and thinned, holes found, and each
letter extruded. `outlinesOf(grey, width, height)` traces any picture.

## Bodies from the physics kit

Clarity's physics kit is in the core, `@ozsarman/clarityjs/physics`; `<Body of={ body }>` puts a
body in the scene. The node's position and quaternion are the body's own: nothing is copied, and
each picture shows the body where the last step left it. With no children it draws a sphere, a box
or a capsule of the body's size with the material props you give it; with children, those. A
character has no turn of its own: give the `<Body>` a `rotation`. Moving the node (a handle, the
devtools) places the body.

```clarity
import { Scene, Body, Model } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'
import { createPhysics } from '@ozsarman/clarityjs/physics'

component Yard() {
  const world = createPhysics()
  const floor = world.body({ shape: 'plane' })
  state crates = [0, 1, 2].map((i) => world.body({ shape: 'box', size: [1, 1, 1], position: [i * 1.5, 3, 0], mass: 1 }))
  const hero = world.character({ position: [-3, 0, 0] })
  const stop = frame((dt) => { hero.move([1, 0], { speed: 2 }); world.step(dt) })

  render {
    <Scene shadows>
      <list items={ crates } key="id"><Body of={ item } color="#c9925a" castShadow /></list>
      <Body of={ hero } rotation={ [0, 1.57, 0] }><Model src="/models/hero.glb" /></Body>
    </Scene>
  }
}
```

`bodyShape(shape)` gives the triangles a body is drawn with. The kit itself: [Physics](https://clarity-js.com/docs/physics).

## More surfaces

Beside `standard`, `basic` and `textured` there are five more, each fetched only by a page that
uses it. A `<Mesh>` takes a maker of materials and what it takes: `material={ toon }` with
`params={ { steps: 3 } }`; the mesh's own `color`, `opacity` and the rest still apply.

| | |
|---|---|
| `physical(lights, params)` | Everything `textured()` takes, and `clearcoat` (0 … 1: a clear layer over the surface, for car paint, varnish, a wet stone) with `clearcoatRoughness`, and `sheen` (a colour: the soft light at the edge of velvet or felt) with `sheenRoughness`. The coat glints off the shape itself, not off the bumps of a normal map, and mirrors the surroundings when the scene has some. And `iridescence` (0 … 1: a film of colours, as oil on water or a soap bubble) with `iridescenceIOR` (1.3) and `iridescenceThickness` (nanometres, 400: the colours go round as it grows and as the surface is seen aslant), and `anisotropy` (0 … 1: glints drawn out one way, as on brushed metal) with `anisotropyRotation` (radians from the picture's u; a shape with no uv: from level) and `anisotropyMap` (a picture of the brushing, for a direction that changes over the surface, as on a turned knob or combed hair: its red and green are the direction along the picture's u and v, 0.5 being none; its blue is how much; load it with `srgb: false`). A surface with neither does not carry their lines. `loadGLTF()` uses it for materials with `KHR_materials_clearcoat`, `KHR_materials_sheen`, `KHR_materials_iridescence` or `KHR_materials_anisotropy` (their numbers) |
| `toon(lights, params)` | Light in flat bands with a clean step between them: `steps` (3), and `rim` with `rimWidth` for a line of light round the edge of the shape |
| `matcap(lights, { matcap })` | Lit by a picture of a ball: each point takes the colour the ball has where it faces the same way. No lights are used |
| `normalMaterial(lights)` | Shows which way a surface faces: red to the right, green up, blue towards the eye |
| `wires(source, angle)` | Not a material but a geometry of lines: every edge of a shape, or only those where two faces meet at more than `angle` degrees. `<Mesh geometry={ wires(box(1, 1, 1), 1) } material="basic" />` |

`textured()` also takes `occlusionMap` (how open each point is to the light from all round;
creases stay dark under the sky, and the sun is left alone), and a `Texture` takes `anisotropy`
(1 … 16) to stay sharp on a floor or a road seen at a low angle.

## More shapes, curves, and lines with a width

Shapes are plain lists of triangles, so the newer ones are used like the first ones: move them,
join them, hand them to a mesh (`<Mesh geometry={ capsule(0.4, 1.2) } crease={ 40 } />`).

| | |
|---|---|
| `capsule(radius, height, segments, rings)` | A pill on the y axis: a drum `height` tall with half a ball on each end |
| `ring(inner, outer, segments, sweep)`, `disc(radius, segments, sweep)` | Flat, upright and facing +z like `plane()`; `sweep` makes an arc or a slice. `rotateX(disc(1), -Math.PI / 2)` lays one on the ground |
| `tube(path, radius, { segments, sides, closed, caps })` | A pipe along a list of points or a curve. `radius` may be `(t) => number` for one that tapers. The section is carried along without twisting |
| `torusKnot(radius, tube, segments, sides, p, q)` | A pipe wound `p` times round an axis and `q` times through a ring's hole |
| `tetrahedron(r)`, `icosahedron(r)`, `dodecahedron(r)` | The regular solids that were missing (`box` and `octahedron` are the other two) |
| `polygon(outline, holes)` | A flat face from an outline of `[x, y]` points, given either way round, with holes cut out |
| `extrude(outline, depth, { holes, bevel, bevelSegments })` | The outline pushed out into a solid: a star, a gear, a letter, a floor plan. `bevel` cuts its edges back, front and back (no more than half its depth); `bevelSegments` 1 cuts them straight, more round them |

**Curves** are paths to build along and to move along:

```js
import { catmullRom, bezier, polyline, path, tube } from '@clarity-js/gl';

const route = catmullRom([[0, 0, 0], [4, 1, 2], [8, 0, -1], [12, 2, 0]]);     // smooth, through every point
route.at(0.5);           // where it is half way through its points
route.along(0.5);        // where it is after half its length: an even speed
route.tangent(0.5);      // which way it runs there
route.length;            // how long it is
const rail = tube(route, 0.05);                                               // a pipe along it

frame((dt) => { u = (u + dt * 3 / route.length) % 1; cart.position = route.along(u); });   // three units a second
```

`catmullRom(points, { closed })` does not loop or overshoot where points are close together
(it is the centripetal kind); `bezier(a, b, c)` and `bezier(a, b, c, d)` are pulled towards
their middle points; `polyline(points, closed)` runs straight; `path(...curves)` joins several
and is walked at one speed from end to end.

**Lines with a width.** The GPU's own lines are one pixel wide whatever is asked. `<Line>` draws
any width, with round ends and corners, the same far away as near:

```clarity
<Line points={ route } width={ 4 } color="#ffcc00" />
<Line points={ [[0, 0, 0], [2, 0, 0], [2, 2, 0]] } width={ 3 } dash={ 0.3 } gap={ 0.15 } closed />
<Line points={ wires(box(1, 1, 1), 1) } width={ 2 } />            // the edges of a shape
<Line points={ fence } width={ 0.2 } worldUnits />                // as wide as a thing of that size
```

`points` is a list of points, a curve, or the `wires()` of a shape; `pairs` takes every two
points as a stretch of their own (what `gridLines()` gives). Dashes are measured along the line
in the scene's units, and `offset` slides them (change it in `frame()` for marching ants). By
hand: `createLine(lights, { points, width, canvas })` gives `{ node, set(changes) }`.

**Sprites** face the eye wherever it is:

```clarity
<Sprite map={ leaf } size={ 0.6 } position={ [0, 2, 0] } alphaTest={ 0.5 } />
<Sprite color="#ffcc00" size={ 0.03 } attenuate={ false } />     // a marker: 3% of the picture's height, near or far
```

`size` is the height in the scene's units (the width follows the picture), or `[width,
height]`; `center={ [0.5, 0] }` stands it on its node; `rotation` turns it in the picture.

**Levels of detail.** `<LOD distances={ [12, 40] }>` draws one of its children by how far the
eye is, the finest first; with as many distances as children, nothing is drawn beyond the last.
It holds a level a little past its boundary (`slack`), so a thing at a boundary does not flicker.

**A surface cut open.** `clip(material, planes)` leaves out what lies on the wrong side of any
plane. A plane is `[x, y, z, d]` (kept: `x·px + y·py + z·pz + d ≥ 0`, in the world's space) or
`{ normal, point }`:

```clarity
<Mesh geometry="sphere" material={ (lights, p) => clip(standard(lights, { ...p, side: "double" }), [[0, -1, 0, 0.3]]) } />
```

`material.clip(planes)` moves the planes later. Shadows are still thrown by the whole shape,
and a line or a sprite is placed by its shader, so a click does not find it.

## Lamps: cones, and shadows from them

A `<PointLight>` shines all round; a `<SpotLight>` shines in a cone, from where it is towards
`target`: `angle` is from the middle of the cone to its edge in degrees, and `penumbra` how much
of that is a soft edge. A scene has up to eight of them together. Either throws shadows when it
has `castShadow` and the scene is given the code for it:

```clarity
import { Scene, Mesh, SpotLight, PointLight, lampShadows } from '@clarity-js/gl'

<Scene shadows lamps={ lampShadows }>
  <SpotLight position={ [0, 6, 0] } target={ [0, 0, 0] } angle={ 35 } intensity={ 80 } castShadow />
  <PointLight position={ [3, 2, 0] } intensity={ 20 } />
  <Mesh geometry="box" position={ [0, 1.5, 0] } castShadow />
  <Mesh geometry="ground" args={ [20, 20] } receiveShadow />
</Scene>
```

The lamps share one shadow map. A cone looks one way and takes one tile of it; a lamp that shines
all round looks six ways and takes six, laid three by two. Every lamp can have a shadow: all eight
fit, and the tiles shrink so that the map stays within `most` texels a side (4096). A lamp all
round finds which of its six looks a point is in from its own place, in the shader, so it costs
the shader no matrices.
`shadowMapSize` is the width of a tile (512). In a loop of your own: `lights.spot(i, position,
target, colour, strength, { angle, penumbra, reach })`, and `lampShadows(lights, renderer, root,
{ which: [0, 2] })` before the scene is drawn.

### Many lamps

Eight lamps are what every lit surface adds up. For more, give the scene the code for them:

```clarity
import { Scene, PointLight, manyLamps } from '@clarity-js/gl'

<Scene manyLamps={ manyLamps }>
  <list items={ lanterns } key="id">
    <PointLight position={ [item.x, item.y, item.z] } color="#ffb35c" intensity={ 3 } distance={ 7 } />
  </list>
</Scene>
```

The picture is cut into cells: 16 × 9 across the screen and 24 slices of distance, thinner near
the eye. Before each picture the lamps are sorted on the CPU into the cells their light reaches,
and a surface adds up only the lamps of its own cell, so hundreds of lamps cost about what the
few that reach a point cost. The lamps that cast a shadow stay among the eight, nearest the eye
first (they share the six tiles of the lamps' shadow map); every other lamp goes into the cells.
A lamp with no `distance` is cut where it adds almost nothing. Without `manyLamps` a scene with
more than eight lamps draws eight and says so once.

In a loop of your own: `const many = manyLamps(lights, { most: 256 })`, then `many.point(i, …)`
and `many.spot(i, …)` (the numbers are their own) and `many.update(camera)` before each picture.
The lamps light `standard`, `textured` and `physical` surfaces (the base layer: a clear coat and
cloth's sheen still take the eight); a shader of your own that calls `shade()` gets them with
`many.include(material)`. The cells are made for the scene's camera: a picture from elsewhere (a
reflection probe) looks at the cells that point would have.

## What is not in the picture is not drawn

Before every draw the renderer asks whether any of the mesh can be in the picture: the ball round
its corners against the six sides of the view. A mesh that is off the screen costs that question
and nothing else, in every pass: a shadow is a picture too, and what the sun's map does not hold
is not drawn into it. `renderer.stats.culled` counts what was left out.

```js
geometry.bounds                    // { min, max, center, radius }: from the corners, worked out once
geometry.bounds = { center: [0, 2, 0], radius: 40 }   // or said by hand
node.cull = false                  // always drawn, whatever its bounds
camera.sees(node)                  // the test itself
```

Bounds come from the `position` attribute, and a mesh is tested only where they can be trusted: it
is drawn by one of the package's materials, with no bones and no copies. A vertex shader of your
own may move corners anywhere, so such a mesh is always drawn until you say where it can be:
`geometry.bounds` (or `node.bounds`, for one mesh), or `node.cull = true` when the geometry's own
corners are right. The same goes for copies drawn by instancing and for meshes moved by bones:
give the bounds of all of it, and it is tested as one. In the test bench 2500 boxes stand on a
field with the eye in the middle: a picture takes 606 draw calls where it took 5002, shadows
included, and it is the same picture, pixel for pixel.

**Copies, one by one, on the GPU.** A mesh drawn in ten thousand copies is one draw, and the test
above takes it or leaves it whole. `<Culling />` looks at every copy instead, and draws only the
ones that can be seen:

```clarity
<Scene backend={ webgpu }>
  <Culling />
  <Primitive object={ forest } />        <!-- a geometry with instanceMatrix and instances -->
  <Mesh geometry="box" args={ [40, 20, 1] } position={ [0, 10, -30] } />   <!-- a wall: what is behind it is not drawn -->
</Scene>
```

With WebGPU none of it touches the page. A compute pass looks at every copy: the ball round the
shape, where the copy puts it, against the six sides of the view, and then against a small
picture of depth (256 pixels wide) into which the solid meshes that are not copies were drawn
from the same eye, kept as a pyramid of furthest depths. The copies that pass are written side
by side into a second buffer and counted there, and the draw takes its count from the GPU: no
number comes back to the page. Because the picture of depth is this frame's own, nothing appears
a frame late. In the test bench a wall hides half of what an eye sees of 4096 boxes: 1176 are in
the view, 659 are drawn, and the picture is the same to the pixel.

With WebGL2 the same component leaves out the copies outside the view (the page looks at each),
and nothing is taken as hidden. By hand:

```js
import { cullCopies, occluders } from '@clarity-js/gl';

const hides = occluders(renderer);              // the picture of depth (WebGPU)
const cull = cullCopies(renderer, forest);      // forest: a node whose geometry is drawn in copies
// before each picture:
hides.draw(root, camera);                       // or hides.draw(root, camera, [wall, ground]): just these
cull.update(camera, hides);                     // cull.update(camera): only what is outside the view
await cull.drawn();                             // how many copies the last picture drew
```

`<Culling occlusion={ false } />` skips the picture of depth; `only={ (node) => … }` says which
meshes hide things; `size` sets how wide that picture is. Shadows are still thrown by every
copy. The copies that are drawn come in no fixed order, so see-through copies are better left
out of it. What hides things is whatever the package's own materials draw solid: a line, a
sprite or words do not.

## A mesh of any size: virtual geometry

A mesh of a million triangles is too much when it is far away and exactly right when the eye is
on it, and often both at once: near at one end, far at the other. Virtual geometry draws it
with as many triangles as the picture needs, wherever the eye is:

```js
import { buildClusters, VirtualMesh } from '@clarity-js/gl';

const rock = buildClusters(triangles);      // once: a list of triangles, a Geometry, or { position, index, normal, color }
```

```clarity
<Scene backend={ webgpu }>
  <VirtualMesh data={ rock } color="#8a8f98" error={ 1 } castShadow />
</Scene>
```

`buildClusters()` cuts the mesh into clusters of up to 128 triangles, and for every few
neighbouring clusters makes a coarser version with half the triangles, cut into clusters again;
and so on up, until one cluster stands for the whole mesh. Before each picture every cluster
answers one question on its own: am I fine enough that my error would not show (less than
`error` pixels), while the coarser cluster above me would? The answers always fit together into
one whole surface, fine where the eye is and coarse where it is not, with no holes between:
when a group of clusters is made coarser, the corners on the group's edge are not touched, so it
meets its neighbours the same way at either level; and the next level groups the clusters anew,
across those edges, so they are free to go there. Clusters outside the picture are left out.

With WebGPU the asking is a compute pass: every cluster that is to be drawn copies its triangles
into one list on the GPU, at a place it takes from a shared count, and the draw reads that count
where it is. The page is told nothing. With WebGL2 the page asks each cluster itself, and sends
the list when it changes: the same picture, with the page doing the choosing.

In the test bench a bumpy ball of 204,020 triangles is cut into 4,410 clusters in a second and a
half, in the page. Filling most of a picture it is drawn with 25,336 triangles (an eighth), from
further away with 9,006, then 3,424, then 164, and both renderers choose the same ones. Its
outline is the whole mesh's to a pixel, and its shading within a level or two of 255.

**Fetched piece by piece.** A mesh too large to send whole is packed once into a file,
`packClusters(buildClusters(mesh))` (a `Uint8Array`: write it out in a build step), and read in
the page with `const rock = await loadClusters('/models/rock.clusters')`, which gives the same
kind of data for `<VirtualMesh data={ rock } />`. The file has the coarsest clusters first: the
head and the first page come in two small requests and the mesh is drawn at once, coarsely.
From then on it asks for the pages the eye needs, by byte range, a few at a time (`parallel`,
4), and finer clusters take the place of coarse ones as they come; the surface is whole at
every moment. `rock.stream` says how it stands (`loaded` of `pages`, `bytes` of `total`,
`idle`), and `rock.stream.whole()` fetches all that is left. The bench's ball is a file of
8.2 MB: from far away 316 KB of it is enough, filling a tenth of the picture 769 KB, filling
all of it 2.8 MB. The GPU's list of corners is as large as the whole mesh from the start, and
what has come is kept when the eye moves away.

```js
const virtual = createVirtual(renderer, rock, material);     // by hand: virtual.node goes in the scene
virtual.update(camera);                                       // before each picture
virtual.error = 2;                                            // the pixels of difference allowed
(await virtual.drawn()).triangles;                            // what the last picture drew
cutOf(rock, eye, { pixels: 1, scale });                       // the question itself: the clusters chosen for an eye
```

What it is not. Triangles are drawn by the GPU's own rasteriser, so there is nothing to gain
below a pixel: keep `error` at 1 or more. The whole mesh is in memory; nothing is fetched piece
by piece. Corners at the same place are made one, so hard edges come out smooth and pictures
laid on the mesh are not kept: colour it by corner (`color`), by where it faces or where it is.
One material, no bones, and a click does not find it. The cutting takes about a second for
every hundred and fifty thousand triangles: do it once, in a worker or in your build, and keep
the result (it is plain typed arrays).

## A scene that mirrors itself, and a video on a surface

```clarity
import { Scene, Mesh, ReflectionProbe, videoTexture } from '@clarity-js/gl'

<Scene>
  <ReflectionProbe position={ [0, 1.2, 0] } refresh={ level } />
  <Mesh geometry="sphere" metalness={ 1 } roughness={ 0.1 } />       // it mirrors the room it stands in
</Scene>
```

`<Environment>` gives a scene surroundings from a sky or a panorama. `<ReflectionProbe>` takes
them from the scene itself: it looks all round from `position`, six small pictures of the lit
scene, and makes what it sees the surroundings of every lit material: a mirror picture on
smooth metal, a blurred one on rough metal, and light from each side on matte surfaces. Light
far brighter than a screen shows is kept as it is. In the test bench a mirror ball between a
red wall, a blue wall and a bright ceiling shows each where it should, and when the red wall
turns green the ball shows green once the probe has looked again.

It looks before the scene's first picture and whenever `refresh` changes (any value: a count,
the name of a level): looking is six draws of the scene and about a tenth of a second of
arithmetic, so it is for when a scene is built or has changed, not for every frame. Everything
mirrors what is seen from the probe's one point: right for things near it, further off for
things far from it. Put it in the middle of the thing that mirrors most. By hand:
`const probe = reflectionProbe(lights, { position })`, then `probe.capture(renderer, scene)`
before a picture; `probe.env` is what it saw.

`<ReflectionProbe live />` looks again as the scene runs (`every={ 2 }`: every second picture), so
a thing that moves is in the mirror. That look is taken on the GPU: the six sides, the blur for
each roughness and the light from all round are worked out there, with nothing read back. By
hand: `probe.update(renderer, scene)` before each picture. It needs float render targets; where
there are none it falls back to `capture()`.

**Several probes.** Put one in each room, or along a street: each thing mirrors the probe nearest
to it (to the middle of its shape, where it stands now), so a hall and the room beside it each
mirror their own walls. Nothing is set up for it: the probes of one scene find each other. A
thing that goes from one to the next changes its surroundings halfway between them, at once,
and the probes of one scene are all of one kind: looked at when asked, or all `live`.

```js
const film = videoTexture(video, { onFrame: () => scene.invalidate('video') })
// <Mesh geometry="plane" args={ [16, 9] } map={ film } />
```

`videoTexture(video)` is a texture that shows a `<video>` as it plays: a file, a camera, a
canvas's stream. It takes the video's size once the video knows it, and is sent to the GPU
again for every frame the video shows, and only then. Starting the video is yours (muted, and
after a click, as browsers ask). A scene draws when asked: `onFrame` is where to ask.
`film.dispose()` stops following the video.

## A light with an area

```clarity
import { Scene, Mesh, AreaLight, basic } from '@clarity-js/gl'

<Scene>
  <AreaLight position={ [0, 3, 0] } target={ [0, 0, 0] } width={ 2 } height={ 1 } color="#fff1dd" intensity={ 4 } />
  <Mesh geometry="plane" args={ [2, 1] } position={ [0, 3, 0] } rotation={ [Math.PI / 2, 0, 0] } material={ basic } color="#fff1dd" />
  <Mesh geometry="box" roughness={ 0.2 } metalness={ 1 } />
</Scene>
```

The sun and the lamps are points with no size. An `<AreaLight>` is a glowing shape, a rectangle
unless you say otherwise (`shape="disc" radius={ 1 }`: a round one; `shape="tube" length={ 2 }
radius={ 0.05 }`: a strip light that lies along the way to `target` and lights all round): a
window, a screen, a light box over a table. It is at `position`, faces `target` (it glows to
that side only), and is `width` by `height`; `up` says which way its top is. It lights every
surface `standard()`, `textured()` and `physical()` make with the scene's lights, and a
shader of yours that calls `shade()`. Up to four at once (`AREA_LIGHTS`). The light draws
nothing itself: to see the rectangle, put a mesh where it is, as above.

`intensity` is the light its face shows. A white matte surface that sees nothing but the
rectangle is as bright as that; one that sees it fill a tenth of its sky, a tenth as bright.
That part is exact: what the rectangle gives a matte surface is worked out round its edges
(Lambert's sum), and cut where the rectangle goes below the surface's own horizon. The shiny
part stands the whole rectangle on one point, the one nearest the mirror's ray, and makes
the glint as wide as the surface's own blur and the light's size together. A mirror shows
the rectangle where it is and as bright as it is, and far away and small it is a lamp of its
size; between those the glint is an estimate, a little too even across. `toon()` is not lit
by it.

It throws shadows when asked: `<AreaLight shadows={ areaShadows } />` (`import { areaShadows }
from '@clarity-js/gl'`; a page that does not ask does not carry the code). They are soft, as
such a light's are: sharp where a thing touches what it shades, wider the further the thing
stands from it and the larger the light. The light looks at the scene from its middle and
keeps how far the nearest thing is (`mapSize`: its map's width in texels, 512); a surface
asks how far from the light the things in its way are, takes from that and the light's size
how wide the soft edge is there, and looks round itself by that width. It is the estimate
games use: a thing much smaller than the light throws a shadow somewhat too dark, and what
stands beside or behind the light, outside the 150° its map sees, is not shaded by it.
Meshes cast as they do for the sun (`castShadow`).

By hand: `const panel = areaLight(lights, { position, target, width, height, color, intensity })`,
then `panel.set({ intensity: 2 })`, `panel.corners()`, `panel.dispose()`; and for its shadows
`areaShadows(lights, renderer, root, { which: [panel] })` before the scene is drawn.

## Light through glass

```js
import { createLens, refraction, glass, standard } from '@clarity-js/gl'

const lens = createLens({ passes: [refraction()] })
const pane = glass(standard(lights, { color: '#0c1014', roughness: 0.05, opacity: 0.1 }), { ior: 1.5, thickness: 0.4, tint: '#d8f0ff' })
// <Scene effects={ lens }> <Mesh geometry="sphere" material={ () => pane } /> …
```

A see-through surface drawn by blending lets the picture behind it through as it is. Glass
bends it. `glass(material, options)` makes a material glass, and with `refraction()` in the
lens every mesh drawn with it shows what is behind it from where a ray of light, bent on its
way into the glass and gone `thickness` through it, would come out: a thick pane seen at an
angle shifts what is behind it, a ball distorts the room. `ior` is how strongly it bends
(water 1.33, glass 1.5, diamond 2.4), `tint` colours what is seen through, `frost` (0 … 1)
blurs it. The material is what the glass's own surface looks like, its glints and what it
mirrors, and its `opacity` how much of that lies over what is seen through; where the glass is
seen at a slant more of it shows, as on real glass (`edge: 0` turns that off). A dark colour,
little roughness and a low opacity make clear glass.

In the test bench the edge of a wall seen through a pane turned 34° to the camera is 14 pixels
from where it is beside the pane, and the arithmetic of one bent ray says 14; glass twice as
thick, 25; diamond, 24; square on, or glass with `ior: 1`, none.

What it is not: a ray followed through the thing. The glass is as thick as you say everywhere,
the ray is bent once, and what it finds is the picture of the solid scene: glass behind glass
is seen through the nearer one only as many panes deep as `refraction({ layers })` says (4;
the glass is drawn from the far pane to the near one, each over the picture so far), and what is
outside the picture cannot be bent into it. `glass(material, { dispersion: 1 })` parts the
colours at an edge as a prism does. Without the pass the mesh is drawn as the material it is.

## See-through things, in any order

```js
import { createLens, transparency } from '@clarity-js/gl'

const lens = createLens({ passes: [transparency(), /* … the others */] })
// <Scene effects={ lens }> … <Mesh opacity={ 0.4 } /> … as before
```

A see-through surface is drawn by laying it over what is behind it, so what is behind must be
drawn first. The renderer sorts see-through meshes by `renderOrder`, and you by hand; that
works until two panes cross (each is in front of the other somewhere), or a hundred shards
drift past each other and the order changes every frame.

With `transparency()` no order is needed. The solid scene is drawn first. Then every
see-through surface adds itself into two sums: its colour, counted by how much it covers and
by how near it is, and how much it lets through. Sums come out the same in any order. Each
pixel then gets the weighted colour over what was there, by how much all the surfaces together
let through. In the test bench two overlapping panes give the same picture to the last bit
whichever is drawn first, where plain blending gives two different pictures; a pane alone is
exactly what plain blending gives; two crossing panes are each the nearer on their own side;
and a solid box in front of a pane hides it.

Nothing in the scene changes. The pass takes over every mesh whose material blends (`opacity`
under 1, a picture with see-through parts, words, sprites) and tests depth, and draws it with
shaders made round its own, whatever material that is. Meshes that add light (`blend: 'add'`:
sparks, glows) and those drawn over everything are left as they were. `range` (20) is about
how far from the camera the see-through part of the scene reaches.

What it is not. Where several surfaces overlap, their colours are mixed by nearness instead of
laid one over the other: how much comes through is exact, but a strongly coloured far pane
shows a little more through a near one than it should. See-through things are drawn twice, at
one sample a pixel (put `fxaa()` after), and are not in the depth other passes read. A mesh
that turns see-through is drawn the old way for one picture.

## Light that bounces

A lamp lights what it shines on, and that in turn lights what is near it: the floor at the foot
of a red wall is a little red, the underside of a table over a sunlit floor is not black.
Nothing here is worked out beforehand; both passes follow what moves.

```js
import { Scene, createLens, bounce, lightProbes, ambientOcclusion } from '@clarity-js/gl'

const probes = lightProbes({ bounds: { min: [-8, 0, -8], max: [8, 5, 8] }, grid: [5, 3, 5] })
const lens = createLens({ passes: [probes, bounce(), ambientOcclusion()] })
// <Scene effects={ lens }> …
probes.refresh()        // after the scene changed all at once: look at every probe again
```

`bounce()` reads the picture itself. Every pixel looks at a handful of lit points round it,
within `radius` (1.5 units, and never more than a quarter of the picture's height), and takes
what each sheds on it: its colour, by how squarely the two face each other, how large a piece
of surface it is, and one over the distance squared. It costs the same however much is in the
scene, works with any material, and a wall that changes colour changes the floor in the same
frame. In the test bench the floor 0.3 from a wall of brightness 1 gets 0.196 of its colour;
the same sum worked out piece by piece, with the pass's own reach, says 0.220. What is out of
the picture or behind something sheds nothing: that is what the probes are for.

`lightProbes()` keeps the light that arrives at a grid of points. Looking at a probe is six
small pictures of the lit scene from where it stands (16 pixels a side), kept as six colours:
the light from each side. `perFrame` (1) of them are looked at again every frame, so a change
has reached all of them after `grid ÷ perFrame` frames; the first picture looks at all, and so
does the one after `refresh()`. Every surface takes the light of the eight probes round it,
those on the side it faces counting most. A probe also keeps how far it sees along each side,
and a surface beyond that is behind a wall for it: in the bench a dark wall stops all of a
green light that reaches the floor without it. `sky: true` counts the scene's background as
light from the sky as well (then lower the lights' own sky and ambient: it would be counted
twice). `further: 0.5` lets the light go on bouncing: a probe then sees the scene lit by the
probes too, as they were when last looked at, a share of their light (what a surface is taken
to send on), so light is carried from surface to surface and settles after a few rounds; in a
closed room of one brightness at 1 / (1 − further) times the first bounce.

What they are not. `bounce()`, and the probes without `further`, carry one bounce: light that
left a lamp, met one surface and reached another. Neither knows what a surface is made of, only what it looks like lit, so the light they add
takes the hue of the pixel it lands on and not its darkness: on things that are dark by nature
keep `strength` low. Used together they both carry the light of what is near and in view:
lower one of them. A probe is six draws of the scene, so `perFrame` is the cost; shadows that
follow the camera (cascades) are not there for a probe far from it, and copies left out for
the camera by `<Culling>` are left out for the probes too.

## The sun's shadow, near and far

```clarity
import { Scene, DirectionalLight, cascaded } from '@clarity-js/gl'

<Scene shadows cascades={ cascaded }>
  <DirectionalLight position={ [30, 40, 10] } castShadow cascades={ 3 } shadowDistance={ 150 } />
</Scene>
```

One shadow map covers a square round the sun's `target`, `shadowCameraSize` to each side: right
for a board, a room, a tank. For a world the eye walks through, `cascades` (2 to 4) on the light,
in a scene that was given the module (a page that never asks does not carry the code), makes the
shadow follow the camera: what the eye sees, out to `shadowDistance`, is cut into that many
slices, nearer ones thinner, and each gets a map of its own. A stick at the eye's feet has a
sharp shadow, and a tower a hundred and fifty units away still has one. The maps move by whole
texels only, so the edges of shadows do not swim as the eye moves. They share one texture, so
the materials read one map as before. By hand, in place of `lights.castShadows()`:
`cascaded(lights, renderer, root, { cascades: 3, camera, distance: 150 })`. `renderer.viewport(x, y, w, h)`
is what draws each into its part of the texture.
Near its edge a slice hands over to the next one over the last tenth of its width, so a shadow
does not turn from sharp to soft along a line on the ground.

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

## Through a lens

`createLens()` is a ready lens for `<Scene effects>`: the scene is drawn in linear light with
range to spare, what is brighter than paper white glows, and the picture reaches the screen
through the film curve the materials use themselves. `passes` add what else it should go through,
in the order you give them:

```js
import { signal } from '@ozsarman/clarityjs';
import { createLens, ambientOcclusion, depthOfField, outline, fxaa, grade, loadLUT } from '@clarity-js/gl';

const picked = signal(null);                         // picked.set(e.object) in a mesh's on:click
const lens = createLens({
  bloom: 0.5,
  passes: [
    ambientOcclusion({ radius: 0.5 }),
    depthOfField({ focus: () => distanceToHero() }),
    outline({ of: picked, colour: '#ffb020' }),
    fxaa(),
    grade({ saturation: 1.1, lut: loadLUT('/looks/dusk.cube') }),
  ],
});
// <Scene effects={ lens }> … </Scene>
```

| Pass | What it does | Options |
|---|---|---|
| `ambientOcclusion()` | Corners, creases and the ground under things a little darker. Read from the depth of the picture: any material, the same cost however much is in the scene. | `radius` (0.5, in the scene's units), `strength` (1), `bias` (0.03), `samples` (12), `scale` (1; 0.5 is four times cheaper), `only` (the shading alone) |
| `depthOfField()` | Sharp at one distance, soft nearer and further; bright points out of focus spread into discs. What is in focus keeps its edges to the pixel. | `focus` (5: the sharp distance), `aperture` (0.015: the far distance's blur, as a part of the picture's height), `most` (0.02), `samples` (24) |
| `outline()` | A line round the meshes you name, all together: what is picked, what the pointer is over. | `of` (a node, a list, a Set; a node stands for all under it), `colour`, `width` (2 CSS pixels), `hidden` (0.35: how much shows behind other things), `hiddenColour`, `fill` (0) |
| `reflections()` | A floor, a wet street, still water show what stands on them, read from the picture itself: only what the picture holds can be mirrored (nothing behind the eye, off its edge, or hidden). Added to what the surface already shows. | `of` (the surfaces that mirror; none named: all), `strength` (1), `fresnel` (0.04 as water; 1 a mirror), `roughness` (0), `reach` (20), `thickness` (0.4), `steps` (32), `fade` (0.1) |
| `motionBlur()` | The picture smeared along the way a moving camera has come since the picture before, as a shutter would. With `objects: true` a thing that moves by itself is smeared too, by its own way since the picture before (the scene is drawn once more, for where everything was). | `strength` (1: the whole way; 0.5: half), `most` (0.05 of the picture's height), `samples` (12) |
| `fxaa()` | Smooths stair-stepped edges on the finished picture, also where drawing with several samples cannot reach. | none |
| `taa({ frames })` | Smooths edges over several frames: each picture is drawn a fraction of a pixel aside and they are added up, following the camera through the depth that was drawn. A still view settles in `frames` pictures (8) to edges, thin lines and glints smoother than several samples give; in a scene that draws on demand it asks for those pictures itself. What moves on its own leaves a faint trail. Put it first. | none |
| `grade()` | Brightness, contrast, saturation, a tint, and a colour table. | `brightness` (0), `contrast` (1), `saturation` (1), `tint`, `lut` (from `cubeLUT(text)` or `loadLUT(src)`, or its promise), `strength` (1) |

Where an option is a number or a colour it may be a signal or a function, read again for every
picture: a focus that follows something, a line that pulses. The passes that work on light
(occlusion, depth of field, your own by default) run before the glow and the film curve; those
that work on the colours the screen shows (the outline, `fxaa`, `grade`) run after. A page
carries only the passes it names, and a lens with passes draws each eye in a headset as a plain
one does.

A colour table is a `.cube` file (three dimensions, colours from 0 to 1: how looks for ordinary
video are written) or a strip picture as game engines write them (256×16, 1024×32 …). It is
applied to the finished colours.

A pass of your own is a fragment shader. It reads the picture so far from `tColor`; with
`depth: true` and `LENS_DEPTH` pasted in, `viewZ(uv)` and `viewAt(uv)` say how far and where the
scene is at each point, for a perspective and for an orthographic camera:

```js
import { lensPass, LENS_DEPTH } from '@clarity-js/gl';

const mist = lensPass(`
  in vec2 vUv; out vec4 o;
  uniform sampler2D tColor; uniform vec3 uMist;
  ${LENS_DEPTH}
  void main() {
    vec4 c = texture(tColor, vUv);
    o = vec4(mix(c.rgb, uMist, 1.0 - exp(viewZ(vUv) * 0.04)), c.a);     // viewZ is minus the distance
  }`, { depth: true, uniforms: { uMist: { value: [0.6, 0.7, 0.8] } } });
```

The occlusion is worked out from what the picture shows: a wall the eye cannot see darkens
nothing. An outline follows the standard materials' shapes (bones and copies included); a
material that moves its own corners in its shader is outlined where it would be without that.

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

## A flat world: sheets, sprites, tiles and a 2D camera

A 2D game is a `<Scene>` with a `<Camera2D>`: x across, y up, z only for what is in front. It is
drawn by the same renderer as everything else here, so a tile map, ten thousand sprites and a lit
3D mesh can share one picture — and a page that uses none of it carries none of it.

```clarity
import { Scene, Camera2D, Tilemap, Sprite, Sprites, Parallax, loadSheet, loadTiled } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Level(level, heroSheet, sky) {
  state x = 3.5
  state y = -4.5
  state clip = "idle"
  state left = false
  let vy = 0
  const stop = frame((dt) => {
    vy = vy - 30 * dt
    const r = level.move([x, y], [0.3, 0.45], [0, vy * dt])     // gravity, and the floor that stops it
    x = r.position[0]
    y = r.position[1]
    if (r.grounded) vy = 0
  })
  render {
    <Scene background="#101820">
      <Camera2D ppu={ 16 } zoom={ 3 } pixelPerfect follow={ [x, y] } smooth={ 0.12 } bounds={ level } />
      <Parallax map={ sky } factor={ [0.2, 1] } repeat="x" size={ 8 } position={ [0, -8, -5] } />
      <Tilemap map={ level } />
      <Sprite sheet={ heroSheet } play={ clip } flipX={ left } position={ [x, y, 0] } />
    </Scene>
  }
}
// const level = await loadTiled('/levels/cave.tmj'), heroSheet = await loadSheet('/hero.json')
```

### Sheets and clips

```js
const hero = await loadSheet('/hero.png', { frame: [32, 32], ppu: 16 })   // a grid, numbered across then down from 0
const hero = await loadSheet('/hero.json')                                // TexturePacker or Aseprite, with its picture
const hero = sheet(texture, { frames: { idle: [0, 0, 32, 32], jump: { x: 32, y: 0, w: 32, h: 48, pivot: [0.5, 0] } } })
hero.clip('run', { frames: [4, 5, 6, 7], fps: 12 })
hero.clip('die', { frames: { from: 20, to: 27 }, loop: false })
hero.clip('walk_')                                                        // every frame whose name starts so: walk_1, walk_2, walk_10
```

A sheet is numbers: where each frame is in the picture (`frames`, `uv()`), how large the drawing
was before a packer cut its empty edge away, and where its foot is (`pivot`: `[0.5, 0]` the middle
of the lower edge). `ppu` is pixels per unit: with 16, a frame 32 pixels high stands two units
tall. `margin` and `spacing` for a grid with gaps; `count` for only the first so many.
`parseSheet(json, texture)` reads TexturePacker's JSON (hash and array: trimmed and turned frames,
pivots) and Aseprite's (each frame's own duration; tags become clips, forward, reverse and
pingpong). `loadSheet()` and `loadPicture()` load with `filter: 'nearest'` and no smaller copies,
which is what pixel art wants; say `filter: 'linear'` for painted art.

A clip is frames and their times: `fps`, or `durations` in seconds, `loop: true | false |
'pingpong'`. `hero.player({ onEnd, onFrame })` plays them by hand: `play(name, { restart, speed })`,
`update(dt)`, and `.frame` is the frame to show.

### One sprite, and many

`<Sprite>` (above, under [lines and sprites](#more-shapes-curves-and-lines-with-a-width)) takes a
sheet: `<Sprite sheet={ hero } frame={ 3 } />` shows one frame, `<Sprite sheet={ hero } play="run" />`
plays a clip on the scene's clock — the scene draws by itself while it plays, and a clip that does
not loop stops on its last frame and calls `onEnd(clip)`. `flipX` and `flipY` mirror it about its
pivot, `flash` (0 … 1) washes it towards `flashColor` when it is hit, `speed` and `paused` hold the
clock. A sheet's colours are shown as they were painted; `tone` sends them through the film curve
that lit surfaces go through. The picture is never read outside its frame, so a neighbour in the
sheet does not show as a line at the edge.

```clarity
<Sprites sheet={ sheet } items={ enemies } sort="y" on:click={ select(e.item) } />
```

`<Sprites>` draws a whole list in one call. The list is yours: plain objects, read before every
picture, so a game moves its things by changing numbers (inside `frame()`, which keeps the scene
drawing) and removes one by taking it out of the list.

| an item may say | |
|---|---|
| `x`, `y`, `z` (or `position`) | where its pivot is |
| `frame` | a frame of the sheet, by number or name |
| `play`, `speed`, `onEnd(item)` | or a clip, played for this item |
| `size`, `scale` | height in units or `[w, h]` (none: by the sheet's ppu); `scale` on top |
| `rotation`, `flipX`, `flipY` | turned in the picture; mirrored about the pivot |
| `color`, `opacity`, `flash` | multiplied in; washed towards the batch's `flashColor` |
| `center`, `visible` | a pivot of its own; `false` leaves it out |

Sprites cut out by `alphaTest` are solid: they hide by depth and need no sorting. Soft-edged ones
blend, and want the far ones first: `sort="y"` (the lower on the screen, the later: a game seen
from above), `"z"`, `"depth"` (distance from the camera), or `(a, b) => number`. `facing="eye"`
(the default), `"upright"` (they stand along the world's up and turn only round it) or `"flat"`
(they lie in the node's own x–y plane). `blend="add"` for sparks and glows. With `<Scene events={
pointerEvents }>` an event carries `e.item` and `e.index`; of two sprites that overlap, the one
drawn on top is found. By hand: `createSprites(lights, options)`, then `batch.sync(dt, camera)`
before each picture.

**In a 3D world (the HD-2D look).** A sprite is part of the scene like a mesh:

```clarity
<Scene shadows effects={ createLens({ passes: [depthOfField({ focus: 7 })] }) }>
  <DirectionalLight position={ [-3, 8, -4] } castShadow />
  <Mesh geometry="ground" args={ [40, 40] } color="#507050" receiveShadow />
  <Sprite sheet={ hero } play="walk" upright alphaTest={ 0.5 } castShadow position={ [0, 0, 0] } />
</Scene>
```

`upright` keeps it standing when the camera looks down at a slant, `alphaTest` makes it hide by
depth (so depth of field blurs it by its distance like anything else), and `castShadow` throws the
shadow of what is painted, not of the square it is painted on. `<Sprites castShadow>` does the same
for a batch.

### Tiles

```js
const map = createTilemap({ sheet: tiles, layers: { ground: { solid: true }, deco: {}, ledges: { platform: true }, roof: { order: 10 } } })
map.set('ground', 3, 2, 5)                          // column 3, row 2: the sheet's fifth frame
map.fill('ground', [0, 9], [39, 9], 'grass')        // by name, where frames have names
map.rows('ground', ['#....#', '######'], { '#': 1 })
map.set('deco', 4, 8, 7, { flipX: true })
map.animate(21, { frames: [21, 22, 23], fps: 6 })   // water: wherever tile 21 is, these in turn
```

A tile is a frame's number + 1; 0 is empty. Cells count columns and rows from the map's top-left
corner, which sits at the node's own place: a cell is one unit and rows go down, so cell (3, 2)
covers x 3 … 4 and y −3 … −2 (`rows: 'up'` counts upwards instead; `tile: [w, h]` sizes a cell).
`map.cell(point)` and `map.point(x, y, anchor)` go between the two. Layers draw in their `order`
(by default the order they were named in; sprites are 5, so `order: 10` is in front of them), and
each has `opacity`, `tint`, `visible`, `offset` and `parallax` (`map.look(layer, changes)`).

Each layer is drawn as a few meshes, a chunk of 32 × 32 cells each: a changed cell re-meshes its
own chunk, a chunk off the screen is not drawn, and a tile that moves rewrites only its own
corners. Several sheets: `sheets: [{ sheet, first }]` (the number of each one's first tile, as in
Tiled). A tile larger than a cell overhangs up and to the right (a tree on a 16-pixel grid).

**What blocks.** A layer made with `solid: true` blocks wherever it has a tile; so does any tile
whose number is in `map.solids`. `platform: true` (or `map.platforms`) makes ledges: they carry
what comes down on them and let everything else through.

```js
const r = map.move([x, y], [0.3, 0.45], [vx * dt, vy * dt])   // a box by its middle and half its size, and how far it wants to go
x = r.position[0]; y = r.position[1]
if (r.grounded) vy = 0                                        // r.hit: [−1 | 0 | 1 across, −1 | 0 | 1 up]
const seen = !map.cast([guard.x, guard.y], [x, y])            // nothing solid on the line between them
```

`move()` takes one axis at a time, so the box slides along walls and lands on floors. `cast()` gives
the first solid cell on a line (`{ cell, point, normal, distance }`) or null.

**Edges that join by themselves.** `const grass = autotile({ first: 33 })` is a terrain of 16
tiles, one for each way a cell's four neighbours can be the same terrain (north 1 + east 2 +
south 4 + west 8, in that order in the sheet; or `tiles: [16 numbers]`). `grass.put(map, 'ground',
x, y)` sets a cell and mends its neighbours; `put(…, false)` takes it away. For a blob set of 47,
`pick: (mask8, mask4) => tile` chooses from all eight neighbours.

**From the Tiled editor.** `const level = await loadTiled('/levels/cave.tmj')` reads what
[Tiled](https://www.mapeditor.org) saves — `.tmj`/`.json` and `.tmx`, tilesets inside the map or
in their own `.tsj`/`.tsx`, tiles written as CSV or base64 (plain, zlib, gzip; zstd when you hand
its reader in: `loadTiled(url, { unzstd })` with `unzstd` from this package), maps without
an edge, mirrored and turned tiles, tiles that move, groups, and each layer's opacity, tint,
offset and parallax. A tile or a layer whose custom property `solid` is true blocks; `platform`
makes a ledge. What was placed on an object layer comes out in the map's units with y up:

```js
const spawn = level.object('spawn')              // { name, type, x, y, width, height, center, rotation, tile, point, ellipse, polygon, polyline, text, properties }
for (const c of level.objectsOf('coin')) coins.push({ x: c.center[0], y: c.center[1], play: 'spin' })
level.properties.music                           // the map's own custom properties; level.tiles.get(n) a tile's
```

`parseTiled(textOrObject, { pictures, tilesets })` does the same from data you hold. Square
(orthogonal), isometric and staggered maps are read; a map of hexagons says it is not.

### Maps seen at a slant

The look of Diablo and Ultima Online is a tile map whose cells are diamonds, with walls and trees
that stand up from them and people who walk behind and in front.

```clarity
import { Scene, Camera2D, Tilemap, Sprites, createTilemap, pointerEvents } from '@clarity-js/gl'
import { gridPath, smoothPath, follower } from '@ozsarman/clarityjs/path'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Town(tiles, people) {
  const map = createTilemap({ sheet: tiles, orientation: "isometric", tile: [1, 0.5], layers: { ground: {}, walls: { solid: true } } })
  const floor = map.fill("ground", [0, 0], [31, 31], 1)
  const house = map.fill("walls", [10, 8], [14, 8], 9)
  const hero = { x: 0, y: 0, cell: [4.5, 4.5], play: "idle" }
  const walkers = [hero]
  const walk = follower([hero.cell], { speed: 4 })
  function go(e) {
    const way = gridPath({ from: hero.cell, to: e.cell, blocked: map.solid, diagonal: true, near: true })
    if (!way) return
    const points = smoothPath(way, { blocked: map.solid }).map((c) => [c[0] + 0.5, c[1] + 0.5])
    points[0] = [hero.cell[0], hero.cell[1]]            // from where it stands, not from the middle of its cell
    walk.set(points)
  }
  const stop = frame((dt) => {
    hero.cell = walk.update(dt)
    const at = map.place(hero.cell[0], hero.cell[1])
    hero.x = at[0]
    hero.y = at[1]
    hero.play = walk.done ? "idle" : "walk"
  })
  render {
    <Scene events={ pointerEvents } background="#101820">
      <Camera2D ppu={ 32 } zoom={ 2 } pixelPerfect follow={ hero } smooth={ 0.15 } />
      <Tilemap map={ map } reveal={ hero } on:click={ go(e) } />
      <Sprites sheet={ people } items={ walkers } depth={ map } alphaTest={ 0.5 } />
    </Scene>
  }
}
```

`orientation: 'isometric'` lays the cells out as diamonds (a cell is twice as wide as it is high:
`tile: [1, 0.5]`); `'staggered'` is diamonds in rows with every other one set half a cell aside
(`stagger: { axis: 'y' | 'x', index: 'odd' | 'even' }`, as Tiled writes them). Everything a tile
map does, it still does: layers, chunks, tiles that move, `solid()`, Tiled files.

**What stands up.** A tile taller than its cell stands on it: it is drawn by how far down the
picture its foot is, and tiles are cut out and solid so the depth buffer decides what hides what
— no sorting, however many there are. A layer says which of its tiles stand with `sorted`:
`'tall'` (the default at a slant), `true` (all of it) or `false` (it lies flat, behind everything).
On squares too: `layers: { trees: { sorted: 'tall' } }` lets a walker pass behind a tree in a game
seen from above. Sprites join in with the map's own depth: `<Sprites depth={ map } alphaTest={ 0.5 }>`
draws each one as near as its foot (`item.y`) makes it, and for a single `<Sprite>` the z of
`map.place()` or `map.depth(y)` is the same number.

**The grid and the picture.** Keep a walker's place in the grid, with fractions — (3, 2) is the
corner where cell (3, 2) begins, (3.5, 2.5) its middle — and ask where that is: `map.place(gx, gy)`
→ `[x, y, z]`; `map.grid([x, y])` is the way back, `map.cell(point)` the cell, `map.point(x, y)` a
cell's middle. `map.move(position, [half, half], delta)` slides a box along walls in the grid (the
box is told in cells; `.cell` is where it now is), `map.cast(from, to)` is a line of sight, and
`map.around(x, y)` the four cells that share an edge with a cell (in a staggered map those are not
the ones beside it in its row).

**Staying in sight.** `<Tilemap reveal={ hero }>` opens whatever stands in front of the hero, round
it, in a fine pattern of pixels, so a wall never hides who you are playing. `revealRadius` (1.5
units) and `revealSoft`; by hand `map.reveal([x, y], { radius, soft, rest, lift })` and
`map.reveal(null)`. A click on a tile that stands says that tile's own cell, wherever on its picture
the pointer was; on the ground, the cell under the pointer.

### Finding a way

`@ozsarman/clarityjs/path` is in the core, not here: it knows cells and points, not pictures, and
runs the same on a server.

```js
import { gridPath, smoothPath, gridSight, flowField, navMesh, follower } from '@ozsarman/clarityjs/path'

const way = gridPath({ from: [2, 3], to: [14, 9], blocked: map.solid, diagonal: true })    // [[x, y], …] or null
const short = smoothPath(way, { blocked: map.solid })                                     // corners a straight walk can skip, dropped
const walk = follower(short.map(([x, y]) => [x + 0.5, y + 0.5]), { speed: 4 })             // update(dt) → position; heading, done
```

| | |
|---|---|
| `gridPath(options)` | A* over cells. `diagonal: false` (four ways), `true` (eight, never squeezing past a corner) or `'corners'`; `cost(x, y)` for slow ground (Infinity closes); `width`, `height` or no edge at all; `near: true` goes as close as it can to a goal that cannot be reached; `around` for neighbours of your own (`map.around` on a staggered map); `most` cells before it gives up |
| `smoothPath(way, { blocked \| clear })` | from each point, the furthest later point that can be seen is the next |
| `gridSight(blocked)` | `(a, b)` → whether a straight walk between two cells is free |
| `flowField({ to, blocked, width, height \| reach })` | one map of ways for a crowd: `distance(x, y)`, `next(x, y)`, `direction(x, y)` |
| `navMesh(polygons)` | convex shapes that share whole edges: `[x, y]` points on a flat map, `[x, height, z]` in 3D |
| `navMesh({ positions, index }, { slope })` | a ground's triangles (a `Geometry` holds them so); steeper than `slope` degrees is not ground |
| `mesh.path(from, to, { radius })` | the string pulled tight through the mesh, keeping `radius` from the edges it passes; null when the parts do not touch |
| `mesh.at(point)`, `clamp(point)`, `height(point)` | which shape, the nearest point of the mesh, the ground's height |
| `follower(points, { speed, loop, onArrive })` | walks a way: `update(dt)`, `position`, `heading`, `done`, `set(points)` |

### The camera, and far layers

`<Camera2D height={ 12 } />` shows a picture twelve units high. With `ppu={ 16 } zoom={ 3 }` every
pixel of the art takes three pixels of the screen, and `pixelPerfect` rounds the zoom to a whole
number and stands the camera on whole pixels, so nothing shimmers as it scrolls. (A retro picture
drawn small and shown large: `<Scene dpr={ 1 / 3 }>` with `pixelPerfect`, which also shows the
canvas without smoothing.)

`follow` is `{ x, y }`, `[x, y]`, a Node, or a function that says; the camera starts on it and
then catches up over `smooth` seconds, lets it move about inside `deadzone={ [w, h] }`, and stays
inside `bounds` (`{ min, max }`, or a tile map: its tiles' extent). `ref` gets the controls:
`shake(amount, seconds)`, `jump(x, y)`, `moveTo(x, y)`, `toWorld(clientX, clientY)`, `toScreen(x,
y)`, `view()`. By hand: `camera2d(camera, canvas, options)`, then `update(dt)` before each picture.

`<Parallax map={ hills } factor={ [0.3, 1] } repeat="x" size={ 6 } position={ [0, -3, -5] } />` is a
picture repeated for ever that is carried along with the camera: `factor` 0 stays with it (the
sky), 1 is part of the world, a pair is `[across, up]`. `scroll={ [0.2, 0] }` drifts it by itself
(clouds). Without a map, `<Parallax factor={ 0.6 }>…</Parallax>` makes its children lag instead:
sprites, a tile map, meshes.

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

#### Pictures on blocks, light in the cells, land from a seed, a world with no end

```clarity
import { Scene, Voxels, Mesh, HemisphereLight, DirectionalLight, createVoxels, createVoxelLand, createVoxelStream, pointerEvents } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Wilds(tiles) {
  state at = [8.5, 60, 8.5]
  const land = createVoxelLand({ seed: 7 })
  const world = createVoxels({ sheet: tiles, light: true, blocks: {
    ...land.blocks,
    grass: { texture: { top: "grass", side: "turf", bottom: "dirt" } },
    torch: { color: "#ffd9a0", light: 14 }
  } })
  const stream = createVoxelStream(world, { source: land, radius: 6 })
  // a walker: it falls until the land holds it (and waits while the land under it is still to come)
  const stop = frame((dt) => {
    if (!world.columnAt(Math.floor(at[0] / 16), Math.floor(at[2] / 16))) return
    at = world.move(at, [0.4, 0.9, 0.4], [0, -12 * dt, 0]).position
  })
  render {
    <Scene events={ pointerEvents } camera={ { position: [8, 70, 40], lookAt: [8, 28, 8] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <Voxels world={ world } stream={ stream } around={ at } budget={ 6 }
        on:click={ world.set(e.place[0], e.place[1], e.place[2], "torch") } />
      <Mesh name="walker" geometry="box" scale={ [0.8, 1.8, 0.8] } position={ at } color="#e24a4a" />
    </Scene>
  }
}
```

**Pictures.** `createVoxels({ sheet })` takes a sheet (`sheet()`, `loadSheet()`: a grid of frames or
named ones). A block's `texture` is a frame of it, by number or name, for every face; or
`{ top, side, bottom }` (or `[top, side, bottom]`) for a block whose top differs. Its `color` tints
the picture (leave it out for the picture as painted). On a side the picture stands upright and is
not mirrored; a face joined from many blocks shows it once on each. Pictures are drawn pixel for
pixel, as block games draw them. A block without `texture` is its colour, as before.

**Light.** `light: true` makes the world keep light in its cells, 0 … 15 of two kinds:

- the sky's: 15 in open air, straight down undimmed, one less for every step sideways or up. A roof
  makes shade, a cave is dark;
- lamps': a block with `light: 1 … 15` glows that far, one less a step.

Blocks you cannot see through stop both; water and glass let them pass. The scene's own lights are
still what the world is lit by: where the sky's light does not reach, they are dimmed (to `dark`,
0.05 of them), and lamp light is added in its own colour. So night is the scene's sun turned down,
and the lamps stay. `light: { color: '#ffb46b', strength: 1.6, dark: 0.05 }` sets how it looks,
`world.glow({ … })` changes it later. `world.lightAt(x, y, z)` is `{ sky, lamp, level }`: for what
grows, what spawns, how bright a sprite that stands there should be. A change relights only what
its light reached and re-meshes only those chunks; `world.batch(() => { … })` does many `set()`s
and works the light out once (`fill`, `generate`, `load` and `paste` do that themselves).

**Land.** `createVoxelLand({ seed })` is hills, a sea, beaches, peaks with snow, caves and trees:
the same land for the same seed, whichever part is asked for first.

| option | | |
|---|---|---|
| `sea` | 20 | the height of the water (`null`: none) |
| `base`, `relief` | 24, 18 | where the ground is on average; how far it rises and sinks round that |
| `scale`, `octaves` | 96, 5 | how wide a hill is, in blocks; how much small detail |
| `peaks` | 28 | how much higher the mountains stand (0: none) |
| `caves` | `true` | tunnels; `{ size: 28, width: 1 }` for longer or wider ones |
| `trees` | 0.012 | how many of the grass cells have one |
| `snow`, `soil`, `beach`, `floor` | | where snow lies, how deep the earth, how high the sand, the bedrock's level |
| `names` | | other names for its blocks: `{ grass: 'moss' }` |

`land.blocks` is its nine blocks (grass, dirt, stone, sand, water, snow, bedrock, wood, leaves) for
`createVoxels({ blocks })`: spread it and add or replace your own, as above. `land.height(x, z)` is
the top of the ground (stand at `height + 1`), `land.block(x, y, z)` a cell's block.
`world.generate(min, max, land)` makes a piece of it once. `createNoise(seed)` is the noise it is
made of (`noise2`, `noise3`, `fbm2`, `fbm3`, `ridged2`, `hash`), for land of your own: any
`(x, y, z) => block` can be a source.

**No end.** `createVoxelStream(world, { source, radius: 6 })` keeps the chunks within `radius` of a
place: `<Voxels stream={ stream } around={ at }>` follows a position (in the world's own blocks),
or call `stream.update(position)` every frame yourself. The nearest columns are made first,
`perFrame` (2) a step, between the heights `bottom` and `top` (0 … 64); chunks further than `keep`
(`radius + 1.5`) are let go. A chunk someone changed with `set()` is kept when it goes and comes
back as it was left; `stream.edits()` is all of those as plain data and `stream.restore(data)`
puts them back, so a save file is the seed and the edits. `stream.update(position, { all: true })`
makes everything in reach at once (a loading screen); `stream.pending` counts what is still to come.
By hand: `world.fillChunk(cx, cy, cz, source)` and `world.dropChunk(cx, cy, cz)`.

Making land takes time, though not much: on an M4 Max in Chrome a column of land (three chunks or
so) is made and lit in 0.9 ms and a chunk is meshed in 0.3 ms. `perFrame` spreads the making over
frames and `budget` the meshing. (The browser test prints both for the machine it runs on.)

Not here: blocks that are not cubes (slabs, stairs, a torch on a wall: a lamp is a whole block),
water that flows, a colour of its own for each lamp (a world has one lamp colour), pictures with
holes in them (leaves are solid), smaller copies of the pictures for far away (distant ground can
shimmer), and more than 255 kinds of block. Blocks you can see through share one opacity.

## Land from a height map

```clarity
import { Scene, Terrain, Mesh, HemisphereLight, DirectionalLight, createTerrain, createNoise, cone, translate, pointerEvents } from '@clarity-js/gl'

component Valley(rock) {
  state hero = [0, 0, 0]
  const noise = createNoise(3)
  const land = createTerrain({
    heights: (x, z) => 40 * noise.fbm2(x / 120, z / 120, { octaves: 5 }),
    size: 512, columns: 257,
    layers: [
      { color: "#5b8c3a" },
      { color: "#8a8378", map: rock, scale: 12, slope: [32, 90] },
      { color: "#e6dcb4", to: -10 },
      { color: "#f4f6f8", from: 14, slope: [0, 40] }
    ]
  })
  const trees = land.scatter({ count: 1500, seed: 5, height: [-8, 12], slope: [0, 25], spacing: 4 })
  const wood = trees.geometry(translate(cone(1.2, 5, 7), 0, 2.5, 0))
  function walk(e) { hero = [e.point[0], e.height + 1, e.point[2]] }
  render {
    <Scene events={ pointerEvents } camera={ { position: [0, 90, 160], lookAt: [0, 0, 0], far: 1200 } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <Terrain terrain={ land } receiveShadow on:click={ walk(e) } />
      <Mesh name="trees" geometry={ wood } color="#2f6b3a" />
      <Mesh name="hero" geometry="sphere" args={ [1] } position={ hero } color="#e24a4a" />
    </Scene>
  }
}
```

`createTerrain({ heights, size, height })` makes land from heights, and `<Terrain>` draws it.

**Heights** are a picture, a function or a table:

- `await loadHeights('/valley.png')` reads a grey picture: black is 0, white is 1, and `height: 60`
  says how many units white stands for. An ordinary picture has only 256 greys, which shows as
  steps: `{ smooth: 1 }` takes them out, or keep sixteen bits in two channels
  (`{ encoding: 'rg16' }`: red × 256 + green). `'terrarium'` and `'terrain-rgb'` read the tiles map
  services give, in metres. `heightsFromPixels(imageData, options)` does the same from pixels you
  already have.
- `(x, z) => height` is asked at every sample (`columns` × `rows`, 257 each unless you say), with
  `createNoise()` for hills that look found.
- A `Float32Array` of rows × columns, the far row first.

x is across and z is down the height map: its first row is the far side (−z), as on a map with
north at the top. The land is centred on its own origin; `size` is how wide it is (a number, or
`[width, depth]`).

**Where things stand.** `land.heightAt(x, z)` is the ground under a place: the very surface that
is drawn at close range, to the triangle, so feet neither sink nor float. `land.normalAt(x, z)` is
the way it faces and `land.slopeAt(x, z)` how steep it is, in degrees. `land.raycast(origin,
direction)` is where a ray meets it (`{ point, normal, distance }`), for a shot or a camera that
must not go under the ground. A pointer event on `<Terrain>` carries `e.point`, `e.height` and
`e.slope`. For the physics kit and for finding a way, `land.mesh(level)` is the land as plain
triangles: `world.body({ shape: 'mesh', ...land.mesh(1) })`, `navMesh(land.mesh(2), { slope: 35 })`.

**Near and far.** The land is cut into chunks of `chunk` cells (32). Each is drawn at one of
`levels` (4): every sample near the eye, every second, fourth, eighth further off, changing at
`lod.distance` and at `ratio` (2) times that for each next level; a chunk outside the picture is
not drawn. A skirt hangs from every chunk's edge, so that no sky shows between two chunks at
different levels. The light on the ground is the same at every level (it is taken from all the
samples). `lod: false` draws everything at its finest. `land.stats` counts chunks at each level and
triangles.

**The ground** is up to four `layers`, the first under the others. Each has a `color`, and may
have a `map` (a Texture with `wrap: 'repeat'`, from `loadTexture()`) that repeats every `scale`
units. Where a layer lies is its rule: `from` / `to` are heights, `slope: [from, to]` is steepness
in degrees, `blend` and `slopeBlend` how soft the edges are. So grass, then rock on what is steep,
sand low down, snow up high, as above. Or paint it: `splat` is a picture as wide as the land
whose red, green, blue and alpha say how much of layers 1 to 4 there is at each place.
`land.paint(layers, splat)` changes the look without making any mesh again.

**Digging and building.** `land.raise(x, z, radius, amount)` lifts the ground under a round brush
(a negative amount digs), `flatten(x, z, radius, to)` brings it towards one height, `smooth(x, z,
radius)` softens it, `set(column, row, height)` moves one sample. Only the chunks under the brush
are made again. `land.heights` is the table itself, to save.

**Things on it.** `land.scatter({ count, seed, height, slope, spacing, area, where })` chooses
places by a seed, only where the ground is as high and as steep as you say, with `where(x, z,
height, slope)` for your own rule (not on the road). It gives `positions`, a matrix for each
(`scale: [0.8, 1.25]`, `align: 1` to lean with the ground, `sink` to push the foot in) and
`geometry(shape)`: one mesh that draws them all in one call.

By hand, without the component: `scene.add(land.attach(lights).node)`, then
`land.update(camera)` before each picture.

Not here: land without an edge (make several and put them side by side, or use a world of blocks),
holes and overhangs (a height map has one height at each place: caves are for worlds of blocks
and for the smooth ground below), and more than four layers.

## Smooth ground that can be dug

```clarity
import { Scene, SmoothVoxels, HemisphereLight, DirectionalLight, createSmoothVoxels, createNoise, pointerEvents } from '@clarity-js/gl'

component Quarry() {
  const noise = createNoise(9)
  const ground = createSmoothVoxels({ materials: { rock: "#8a8378", soil: "#6b4f33", grass: "#5b8c3a" } })
  const made = ground.generate([-32, -12, -32], [32, 16, 32],
    (x, y, z) => 4 + 6 * noise.fbm2(x / 30, z / 30) - y,
    (x, y, z, depth) => (depth < 1.5 ? "grass" : depth < 4 ? "soil" : "rock"))
  render {
    <Scene events={ pointerEvents } camera={ { position: [0, 30, 44], lookAt: [0, 2, 0] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-6, 12, 8] } intensity={ 1.4 } />
      <SmoothVoxels field={ ground } budget={ 6 } on:click={ ground.dig(e.local, 3) } />
    </Scene>
  }
}
```

A world of blocks keeps a kind in every cell. `createSmoothVoxels()` keeps a number at every
corner of the grid instead: above zero is inside the ground, below is air, and the surface is
drawn where the number passes through zero between two corners (marching cubes). So a hole is
round and a heap is round, and the ground can have caves and overhangs, which a height map cannot.

- `ground.generate(min, max, density, material)` fills it. `density(x, y, z)` should grow by
  about 1 for each cell into the ground: for hills, `height(x, z) - y`. `material` is a name, or
  `(x, y, z, density) => name` (grass on top, rock below). A shape from `sdf` is ground too:
  `ground.generate(min, max, sdf.sphere(8))`.
- `ground.dig(point, radius)` takes a ball out, `ground.add(point, radius, material)` puts one
  there, `ground.paint(point, radius, material)` changes what the ground is and not its shape.
  Points are in the field's own units (cells); a pointer event on `<SmoothVoxels>` carries one as
  `e.local`. Only the chunks a change reaches are made again, `budget` milliseconds a frame.
- `ground.raycast(origin, direction)` is where a ray meets it (`{ point, normal, distance, local }`),
  `ground.push(position, radius)` moves a ball that has sunk in out the shortest way (a marble, a
  walker's feet, a camera), `ground.valueAt(x, y, z)` and `ground.solid(x, y, z)` say what is at
  a point. `ground.mesh()` is all of the surface as triangles, for the physics kit
  (`world.body({ shape: 'mesh', ...ground.mesh() })`) and for `navMesh()`.
- A point of the surface has the colour of the material it hangs on, and colours run into one
  another between. `createSmoothVoxels({ map, mapScale })` lays a picture on from three sides (by
  which way the surface faces), so that it needs no unwrapping.
- `ground.save()` and `load()` are plain data. The field's units are cells: `scale` the
  `<SmoothVoxels>` for finer or coarser ground.

`marchCubes(size, sample)` is the mesher by itself, for a shape that is not cut into chunks. Its
table of 256 cases is worked out when the module loads rather than written down, and the tests
check that every case closes against its neighbours.

Not here: ground drawn coarser far away (every chunk is at full detail: keep such a world a few
hundred cells wide), light kept in the cells, and edges kept sharp (a dug corner is always round).

## Shapes from formulas

```clarity
import { Scene, SDF, Mesh, HemisphereLight, DirectionalLight, sdf } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Lamp() {
  state t = 0
  const stop = frame((dt) => { t = t + dt })
  const blob = sdf.union(
    sdf.sphere(0.8).at(() => [0, 1.6 + 0.5 * Math.sin(t * 2), 0]).color("#e24a4a"),
    sdf.box([2.4, 0.4, 2.4]).round(0.1).color("#8a8f98"),
    sdf.torus(1.1, 0.12).at([0, 0.9, 0]).color("#f0c040")
  ).smooth(0.45)
  render {
    <Scene shadows camera={ { position: [0, 4, 8], lookAt: [0, 1, 0] } }>
      <HemisphereLight intensity={ 0.8 } />
      <DirectionalLight position={ [-5, 8, 4] } intensity={ 1.5 } castShadow />
      <SDF shape={ blob } bounds={ [5, 6, 5] } castShadow receiveShadow />
      <Mesh geometry="box" args={ [12, 0.2, 12] } position={ [0, -0.3, 0] } color="#d8d2c4" receiveShadow />
    </Scene>
  }
}
```

A shape here is a formula that says, for any point, how far it is from the surface (a signed
distance: below zero is inside). `<SDF>` draws it without triangles: for each pixel a ray steps
forward by the distance the formula gives until it is at the surface. Shapes melt into one
another, which meshes cannot do.

| | |
|---|---|
| shapes | `sdf.sphere(r)`, `box([w, h, d])`, `torus(ring, tube)`, `capsule(length, r)`, `cylinder(r, h)`, `cone(r, h)`, `ellipsoid([rx, ry, rz])`, `octahedron(r)`, `plane(height)` |
| together | `sdf.union(a, b, …)`, `sdf.subtract(a, b, …)` (a with the others cut out), `sdf.intersect(a, b, …)`; `.smooth(k)` on any of them for a soft seam k wide |
| changed | `.at([x, y, z])`, `.turn([rx, ry, rz])`, `.scale(s)`, `.round(r)`, `.shell(thickness)`, `.color(c)`, `.repeat([px, py, pz], count)`, `.mirror('x')`, `.twist(k)` |

Each of these gives a new shape. A number given as a function (`at(() => [x, y, z])`) is asked
again for every picture, and when it reads state the picture is drawn again: the shape moves
without being made again. Anything else about a shape is fixed when it is first drawn.

The shape is lit by the scene's lights like any mesh and stands in front of and behind meshes
rightly (it writes its own depth). `shade` (1) is its own shade: the shadow one part throws on
another, and the dark in its folds. `castShadow` and `receiveShadow` are as for a mesh. `bounds`
is the box it is looked for in, in its own space: give it, or it is found by trying the formula
(which cannot follow a shape that moves). `steps` (96) and `precision` (0.001) trade speed for
care. Every pixel of the box costs a walk along a ray: a shape that fills the screen is work for
the GPU, so keep `bounds` snug.

The same formula runs in JavaScript: `shape.distance(x, y, z)`, `shape.normalAt(…)`,
`shape.raycast(origin, direction)`, `shape.bounds()`. A pointer event on `<SDF>` is for the shape
itself (a click through a hole in it is not a click on it) and carries `e.point`, `e.normal` and
`e.local`. `shape.mesh({ cell })` is its surface as triangles (for physics, for printing), and a
smooth field takes a shape as its ground.

Not here: pictures on a shape (it has colours), see-through shapes, and a shape's own formula
written by hand in GLSL.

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

## A solid said in a few lines

```
// lantern.solid
base  = cylinder 0.6 0.15 | color #3b3f46
post  = box 0.08 1.2 0.08 | at 0.4 0 0.4 | mirror xz | on base top -0.02 | color #3b3f46
glass = sphere 0.38 | on base top 0.1 | color #ffd27a
roof  = cone 0.75 0.5 | on post top -0.02 | color #b3402f
expect pieces 2
base + post + glass + roof
```

```js
import { readSolid, buildSolid } from '@clarity-js/gl'
import { solidGLB, solidPNG } from '@clarity-js/gl/assets'       // in Node: for a tool, a build, an agent

const built = buildSolid(text)                 // made on a grid, thinned, and checked
if (built.ok) fs.writeFileSync('lantern.glb', solidGLB(built.mesh, { name: 'lantern' }))
else for (const p of built.problems) console.log(p.what, p.fix)

<SDF shape={ readSolid(text).shape } bounds={ [2, 2, 2] } />     // or drawn as it is, with no triangles
```

A thing is described by what it is, not by corners and their numbers: a part has a name, is moved, turned and
rounded after a `|`, is set down on a side of another part (`on base top`), and parts are joined with `+`, cut with
`-` and crossed with `&`. Every line is a shape from a formula (`sdf`), so the text is a shape `<SDF>` draws and
physics can ask, and becomes triangles for a file.

- **The check.** `buildSolid` looks at what it made before it is kept: is it there, is it closed, is it one piece,
  has it the holes and the volume that were expected (`expect holes 4`, `expect volume > 2`), do two parts keep
  their distance (`expect clearance a b >= 0.1`). Each thing wrong is `{ what, where, fix }`, and `ok` is false.
  This is what makes it fit for an AI agent: a bad model is refused with the reason, not handed over unseen.
- **The triangles.** A grid of `detail` cells along the longest side (96). Then each corner is put where the formula
  has its surface, and those beside an edge or a corner of the solid onto the edge or the corner itself (`sharp`,
  on unless turned off): a box is twelve triangles and exactly its volume at any detail, turned or not, a rim lies on
  its circle, and an edge that was rounded stays round. The triangles a flat or gently curved part does not need
  are then taken out, to within `tolerance` of a cell. `mesh` is for drawing and for a `.glb` (a corner on a sharp
  edge is there once for each side, and each triangle is one colour); `closed` has every corner once.
- **A cut through it.** `sectionSolid(built.closed, { axis: 'y', at: 0.2 })` → the outlines of the solid in that
  plane, which of them are cut out of others, the area and the size.
- **The files** (`@clarity-js/gl/assets`): `solidGLB(mesh)` → a `.glb`; `solidPNG(mesh)` → a picture from the front,
  the right, the top and a corner; `sectionPNG(shape, report, { axis, at })` and `sectionSVG(section)` → the cut;
  `solidSTL(closed)` and `solid3MF(closed, { shape })` for a printer, `solidSTEP(closed).text` for a drawing program
  (what is flat is one face; a curved part is narrow flat faces, not a cylinder). From the command line:
  `clarity model lantern.solid --picture lantern.png --out lantern.glb,lantern.stl --section y=0.4`.
- **The words.** Shapes: `sphere r`, `box w h d`, `cylinder r h`, `cone r h`, `torus ring tube`, `capsule length r`,
  `ellipsoid rx ry rz`, `octahedron r`, `prism w h d` (a roof), `polygon sides r h`. After a `|`: `at`, `turn`
  (degrees), `scale`, `round`, `shell t` (hollow, the wall inside the surface), `half top|bottom|left|right|front|back
  [where]`, `mirror xz`, `repeat dx dy dz n`, `ring n [axis]`, `twist`, `color #rrggbb`, `on part side [gap]`,
  `center part`, `smooth k`. Expected: `pieces`, `holes`, `rooms`, `volume`, `clearance`. A number can have a name
  too (`w = 4`).
- **Beside it:** `shape.extent()` is a box worked out from the formula itself; `sdf.subtract(a, b).keep()` leaves
  the wall of a cut in the colour of what was cut; `checkSolid(mesh)` and `clearance(a, b)` are there on their own.
- **Not there:** a corner is as sharp as the grid is fine, so edges are a little soft at the default detail; there
  are no files for CAD or print (STEP, 3MF).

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

`loadSplats(url)` reads a file of splats; `parseSplats(bytes)` does the same from bytes,
`makeSplats({ count, position, scale, rotation, color })` from numbers. `<Splats data>` draws each splat as one rectangle shaped by where its
ellipsoid lands on the screen, laid over one another from the farthest to the nearest. The
order is worked out again when the view has turned: in a worker for more than twenty thousand
splats, and the old order is drawn until the new one arrives. Meshes stand in the same space,
in front of and behind splats. Captures often hang upside down: turn them with `rotation`.

**Files.** Four kinds are read, told apart by what is in them:

| file | |
|---|---|
| `.ply` | as 3D Gaussian Splatting writes it (binary, little-endian) |
| `.ply`, packed | as PlayCanvas and SuperSplat write it (`element chunk`, `packed_position` …): about a quarter of the size |
| `.spz` | Niantic's: about a tenth of the size. Versions 2 and 3 as they are; version 4 keeps its parts in zstd, and needs the reader handed in: `loadSplats(url, { unzstd })` with `import { unzstd } from '@clarity-js/gl'` |
| `.splat` | 32 bytes a splat |

`{ max: 500000 }` reads only the first so many. An `.spz` stands the right way up; a `.ply` from
the trainer usually hangs upside down (`rotation={ [Math.PI, 0, 0] }`).

**Colour that changes with the angle.** A capture keeps more than one colour for a splat: a base,
and terms that say how it changes with the direction it is seen from (spherical harmonics: 3, 8 or
15 terms beyond the base, for the first, second and third degree). That is the shine on a leaf
and the sky in a window. The terms a file has are kept and used: each splat's colour is worked out
for where the eye is, in the splats' own space, so it stays right when the `<Splats>` is turned.
They cost memory (12, 32 or 60 bytes a splat on top of the 48 a splat takes): `{ sh: 1 }` keeps
only the first degree, `{ sh: 0 }` none. `makeSplats({ degree, sh: (i, k) => [r, g, b] })` takes
them from numbers. A set of more than two million splats is drawn with its base colours.

**Shadows.** `castShadow` lets the splats throw a shadow on the scene's meshes: a splat stops
the light where it is at least `shadowCut` (0.35) solid, so a thin haze throws none.
`receiveShadow` lets the sun's shadow fall on the splats, as dark as `shadow` (0.6) says. A
capture has its own light and shade in its colours already; this is for the things of your scene
that stand in it (a character's shadow on a captured floor). Splats do not shade one another.

The two packed kinds were written to their makers' published layouts and are tested on files
made by this repository's tests in those layouts. `.ksplat` and `.sog` files are not read.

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
  under the surface and four hours of the day. 59 KB.
- **Storm in a Tea Glass** (`website/demos-src/src/teastorm/`): eight weathers in a glass of tea,
  made entirely from the skill pack's recipes (`/skills`): particles, lightning, flames, ripples,
  a lens, a glass turned on a lathe. 48 KB.
- **Orb Run** (`website/demos-src/src/OrbRun.clarity`): the scene is markup — meshes, groups and
  lights bound to state. 31 KB.
- **Coral Light** (`website/demos-src/src/reef/`): thousands of instanced corals from joined
  shapes, one lit shader with caustics, sway and a spreading colour, fish that face where they
  swim, bloom. 53 KB.
- **Serpentine** (`website/demos-src/src/serpentine/`): bodies wrapped round a float texture in the
  vertex shader, per-scale skin, a clear coat and thin-film iridescence, a studio written as a
  function instead of an environment map, depth of field. 57 KB.
- **Dustup** (`website/demos-src/src/dustup/`): instanced rocks, a shadow map, a top-down dust map,
  a ray-marched volume, bloom. 44 KB.
- **Lightkeeper** (`website/demos-src/src/lightkeeper/`): a Gerstner sea, wakes in a feedback texture,
  a beam ray-marched through mist with its own shadow map. 45 KB.

## Skills for coding agents

`/skills` in the repository is a pack of six Agent Skills for this renderer (scenes, shaders,
effects, models, games, polish), with recipes you can also just copy:
`npx skills add https://github.com/ozdemirsarman/clarity.js`.

Not here yet: what [the roadmap](../../ROADMAP.md) leaves open: the rest of Basis
kept packed on the GPU, shadows from a light with an area, and more.

## WebGPU, with WebGL2 underneath

```clarity
import { Scene, webgpu } from '@clarity-js/gl'

<Scene backend={ webgpu } camera={ … }>
  …the same scene…
</Scene>
```

```js
import { defaultBackend, webgpu } from '@clarity-js/gl'
defaultBackend(webgpu)                    // once: every <Scene> on the page

import { createGPURenderer } from '@clarity-js/gl/webgpu'
const renderer = await createGPURenderer(canvas)      // by hand: what createRenderer() gives, on WebGPU
```

With `backend={ webgpu }` a scene is drawn with WebGPU where the browser has it and with WebGL2
where it has not. Nothing else changes: the same components, the same materials, the same lens,
the same particles, the same shaders. The WebGPU renderer is the same renderer with a second
way to the GPU (`createRenderer` and `createGPURenderer` return the same thing), and everything
in this package draws through either. `scene.backend` says which one a scene got.

**One shader source.** You keep writing GLSL ES 3.00. On WebGPU each shader is translated to
WGSL the first time it is used, by a translator that is part of the package (`translate()` in
`@clarity-js/gl/webgpu`, if you want to see what it writes). It reads GLSL as shaders are really
written: the preprocessor, structs, arrays, overloaded functions, `out` parameters, swizzles on
either side of an assignment. And it keeps what a shader takes for granted in WebGL: clip space,
which way is up in a picture drawn into a texture, `gl_FragCoord`, `dFdy`, `gl_FrontFacing`,
`gl_PointSize` (WebGPU has no wide points: each becomes a square). Not understood: `switch`,
uniform blocks, arrays of samplers, integer textures. A shader that uses one says so by name
and line when it is translated.

What it costs: nothing on a page that does not ask for it. The WebGPU renderer and the
translator are a file of their own (58 KB, 22.5 KB gzipped) that `webgpu` fetches only in a browser
that has WebGPU. WebGL2 stays the default, so a scene without `backend` is exactly what it was.

What is different underneath, and looked after for you: WebGPU draws in passes and sends them
together (`renderer.flush()`; `<Scene>` calls it after every picture), uniforms are one block a
draw instead of loose values, and a pipeline is made for each combination of shader, blending
and target the first time it is drawn. When the device is lost (a driver reset) another is asked
for and everything is put back, as with a lost WebGL context.

Every 3D test in this repository runs twice, once on each renderer: the eight worlds on the
site, the skill pack's recipes, models with bones, voxels, volumes, splats, the surroundings,
particles, text, the upscaler, a lost device. They draw the same picture: on a software GPU on
every push, and on a real one, an Apple M4 Max in Chrome (`CLARITY_E2E_GPU=1` runs the
tests on the machine's own GPU). By hand it was tried on an iPhone 17 Pro (iOS 27.2, WebKit, the
engine Safari has): the eight worlds are drawn with WebGPU and WebKit's WGSL compiler takes every
shader. It has not been tried in Firefox, on Android, or on GPUs of other makers.
[The WebGPU check](https://clarity-js.com/demos/GpuCheck.html) says what a browser makes of it;
any world of the showcase takes `?gpu` in its address.

## Compute

```js
import { compute } from '@clarity-js/gl'

const flock = compute(renderer, {
  count: 4000,
  state: { position: { size: 3, data: (i) => [x(i), y(i), z(i)] }, velocity: { size: 3 } },
  uniforms: { uDt },
  step: `
    uniform float uDt;
    void main() {
      vec3 pull = vec3(0.0);
      for (int j = 0; j < count; j++) { vec3 d = at_position(j) - position; pull += d / (dot(d, d) + 0.05); }
      velocity += pull * uDt;
      position += velocity * uDt;
    }`,
})
scene.add(flock.node({ attributes: { corner: { data: quad, size: 2 } }, count: 6 }, birds))
frame((dt) => { uDt.value = dt; flock.run() })
```

Work done on the GPU for every element of a set, and kept there. `state` names what each element
keeps (one to four numbers each). The step is GLSL, written once: it runs for every element,
with the element's own values as variables under those names (what they hold when `main()` ends
is its new state), `index` for which element this is and `count` for how many there are. Any
other element is read by its number, `at_position(j)`, as it was before the step: neighbours,
or all of them.

- `run(times)` steps. `node(geometry, material, names)` gives a Node that draws your geometry
  once an element, the state arriving as attributes; `points(material)` draws a point each.
  Both always show the latest state. `attribute(name)` is for a geometry of your own.
- `read(name)` brings the numbers back (a `Float32Array`, for tests and for the odd rule that
  needs them); `write(name, data)` puts yours in.
- On WebGPU the step is a compute pass over buffers. On WebGL2 it is a vertex shader whose
  outputs are kept, and what is looked up by number is read from a texture the buffer is copied
  into on the GPU. The browser test runs springs, heat round a ring and bodies that all pull on
  each other on both, against the same arithmetic in JavaScript: the numbers agree.

Like particles, it is for what is seen and what is simulated loosely: the last digits of a sum
differ from one GPU to another.

## The asset step of the build

```js
// vite.config.js
import clarity from '@ozsarman/clarityjs/vite'
import assets from '@clarity-js/gl/assets'
export default { plugins: [clarity(), assets()] }
```

```clarity
import ship from './ship.glb'                     // ship.url, ship.clips.Fly, ship.nodes.Hull …   (a .gltf too)
import wall from './wall.png?texture'             // ?texture&linear for normals and roughness    (a .jpg too)

<Model src={ ship } />
const map = await loadTexture(wall)
```

**Models are packed.** A `.glb` keeps positions as floats that are exact to a millionth of the
model's size. The asset step keeps what a screen shows: positions and texture coordinates on a
grid (14 and 12 bits; `positionBits`, `uvBits`), each as the step from the corner before;
normals and tangents in two bytes; weights and colours as bytes; corners numbered in the order
the triangles first name them, so indices are short codes; then the lot deflated. The mesh in
the test goes from 134 KB to 20 KB, where gzip alone leaves 88 KB. In the page `loadGLTF()` and `<Model>` open it again by themselves, into the same
glTF they always read. A `.gltf` that keeps its numbers and its pictures in files beside it is
gathered into one first, so it packs as the `.glb` would. The pictures inside a model are taken
out and packed for the GPU like pictures of their own (below): the page fetches each in the kind
its GPU reads, and `<Model>` and `loadGLTF()` know where they went from what the import gives.

**Models are named.** Beside `ship.glb` the step writes `ship.d.glb.ts`: the model's nodes,
meshes, materials and clips by name. `anim.play(ship.clips.Fly)` completes in the editor, and a
clip that is not in the file does not compile. (In `tsconfig.json`:
`"allowArbitraryExtensions": true` and `"types": ["@clarity-js/gl/assets/client"]`.)

**Pictures are packed for the GPU.** A PNG or a JPEG is opened into four bytes a pixel on the GPU, and a
third more for its smaller copies. `?texture` packs it the way GPUs keep pictures: blocks of
four by four pixels in 8 bytes (16 with alpha), an eighth (a quarter) of the memory, with the
smaller copies made at build time. Two kinds are written, because no one kind is read
everywhere: BC for desktop GPUs, ETC2 for phones. `loadTexture()` asks the GPU which it reads
and fetches that one; where it reads neither, the picture itself. Both renderers take them. The
encoders are part of the package, and so are the readers of PNG and JPEG (baseline and
progressive, turned the way the camera says): no tool to install.

While developing (`vite dev`) nothing is packed: the page gets the files as they are, under the
same names. It is a Rollup plugin too, and without a bundler the functions are there to call:
`packModel()`, `gatherGLTF()`, `packTexture()`, `decodeJPEG()`, `modelTypes()`.

Of a model's own pictures, one that a material reads as colours and another as numbers (a
normal map, roughness) stays inside the file as it is, and so does a WebP: those two the packer
leaves alone. `assets({ textures: false })` leaves them all inside.

## 3D islands

```clarity
import { Island } from '@clarity-js/gl/island'

<Island still="/stills/reef.webp" width={ 1280 } height={ 720 } label="A reef at night"
        load={ () => import('./Reef.clarity') } />
```

A still picture from the server, the scene when it comes into view. What the server sends for
an island is an `<img>` in a box of the scene's shape: no canvas, no 3D code. When the island
comes near the screen its component is fetched (`load` is a dynamic import, so the bundler
makes it a file of its own), mounted over the picture, and the picture goes when the scene has
drawn its first frame. Nothing moves on the page. A page of text with three scenes in it opens
as fast as a page of text with three pictures.

- `when`: `'visible'` (default), `'idle'`, `'load'`, `'click'` (the picture is a button until
  pressed) or `'never'`. `margin` is how near the screen counts as in view (`'200px'`).
- `away="unmount"` takes the scene down when it leaves the screen and puts the picture back:
  a browser allows only so many GPU contexts, and a long page can have more scenes than that.
- `props` go to the component; `onLive` and `onError` tell you how it went. The element says
  where it is: `data-island="still | loading | live | failed"`.
- The picture is made from the running scene: `saveStill(scene)` draws a frame and saves it as
  a WebP. Where a browser cannot draw the scene at all, the picture is what stays.

## In a headset

A scene goes into a headset when it is given the module (a page that never asks does not carry
the code). It works through WebXR, in the headset's own browser:

```
import { Scene, Mesh, XRController, immersive } from '@clarity-js/gl'

component Room() {
  let scene = null
  render {
    <div>
      <button on:click={ scene.xr.enter("immersive-vr") }>Enter VR</button>
      <Scene xr={ immersive } onCreated={ (api) => { scene = api } }>
        <Mesh geometry="box" position={ [0, 1.4, -2] } on:click={ open() } />
        <XRController hand="right" ray>
          <Mesh geometry="box" args={ [0.03, 0.03, 0.12] } />
        </XRController>
      </Scene>
    </div>
  }
}
```

`scene.xr.supported(mode)` asks the browser whether it can; `enter(mode)` goes in and must be
called from a click; `exit()` comes out, and so does the headset's own button.
`'immersive-vr'` shows the scene and nothing else. `'immersive-ar'` shows the room with the scene
in it: the background is not drawn, so give the scene nothing that hides the room.
`scene.xr.presenting` is a signal, true while the scene is in the headset.

In the headset the scene is drawn once for each eye, from where the head is, on the headset's
own beat: the page's frame clock takes its frames from the session (`clock.drive`), so `frame()`
callbacks, pause and `timeScale` go on as they were, and the scene's camera is the head while it
lasts. A unit is a metre. The player stands under the scene's camera, facing the way it faces,
unless you say where: `scene.xr.place([0, 0, 0])`. The floor under the player is
`scene.xr.origin`, a node of the scene: move it and the player moves, scale it and the player
grows.

A hand or a controller is two nodes that follow it: `scene.xr.controller('right')` has `grip`
(where the hand holds) and `ray` (where it points from), `connected` (a signal), `hit` (what it
points at) and `source` (the browser's own input source: its `gamepad` has the buttons and
sticks). What it points at hears what a mouse would send: pointing is `onPointerOver` and
`onPointerOut`, the trigger is `on:click`, and the event carries `e.controller`.
`<XRController hand="right" space="grip" ray>` puts its children in that hand; they are drawn only
in the headset. `ray` draws a thin line to what the hand points at; `ray="#ffcc00"` colours it.

**Hands.** Put the controllers down and the headset sees the hands themselves. `<XRHand hand="left" />`
draws one where it is, joint by joint, and asks the headset for hand tracking by itself when the
scene goes in. `<XRHand hand="right" joint="index-finger-tip" show={ false }>…</XRHand>` hangs its
children on one joint. `onPinch` and `onRelease` say when the thumb and the first finger meet and
part; a pinch is also a click on what the hand points at. The numbers are on the controller:
`tracked` (a signal), `joints` (25 matrices in `JOINTS`' order, in the player's space), `radii`,
`joint(name)` (a `Node`), `pinch` (0 … 1) and `pinching` (a signal), `fist` (0 … 1), `squeezing`
and `holding` (signals).

**Touching and taking hold.** `<XRTouch hand="right" />` makes a fingertip a pointer: a mesh it
presses into gets `onPoke`, `onPokeMove` and `onPokeEnd` (and `onClick`, with `click`).
`<XRGrab onDrop={ (node, velocity) => … }> …meshes… </XRGrab>` is a group picked up by a pinch, a
fist or a controller's squeeze within `reach` of it; it follows the hand and is let go with the
speed it had. By hand: `xrTouch(scene.xr, options)`, `xrGrab(scene.xr, node, options)`, and
`closest(root, point)` for the nearest point of any mesh.

**Depth sensing (AR).** `<XRDepth hides />` asks the headset for its depth picture of the room and
writes it into the depth buffer before the scene is drawn: a hand, a chair or a person in front
of a thing covers it, pixel by pixel. It reads the picture whichever way the headset gives it (as
numbers or as a texture, 16-bit or float, a depth buffer of its own). `xrDepth(scene.xr)` →
`{ active, width, height, metres(x, y), stop() }`. Held to a made-up headset in the tests; not yet
tried on a real one.

**Surfaces, in AR.** `<XRHitTest onSelect={ (e) => place(e) } />` finds the floor, a table or a
wall where the viewer looks (`from="right"`: where that hand points; `from="screen"`: where a
finger touches a phone) and puts its children there, or a ring when it has none. A press while a
surface is found gives `{ position, quaternion, matrix, anchor() }`. `anchor()` holds the place as
the headset learns the room: put what you place under its `node`.

```clarity
<XRHitTest onSelect={ (e) => { e.anchor().then((held) => held.node.add(lamp())) } } />
```

**The room, in AR.** `<XRRoom hides />` reads the room as the headset knows it: its planes (a
floor, walls, a table top) and its meshes (the shape of the room and of what stands in it), each
a node that stays where the real thing is. With `hides` they are drawn as depth alone and first,
so a ball that rolls behind the real sofa is not seen through it. `show="#44ccff"` draws them
instead; `light` gives the scene's lights the light the device estimates in the room (leave the
scene's own sun and sky out then); `onAdd`, `onChange`, `onRemove` tell of each part `{ kind,
label, orientation, node, geometry }`. By hand: `xrRoom(api.xr, { hides: true })` → `{ parts,
find('table'), stop() }`. Written from the WebXR modules for plane and mesh detection and
lighting estimation and tried against a headset made up for the tests: not yet in a real one.
The headset's own picture of depth is not read: what hides is what the headset has been shown
of the room (on a Quest: its room setup), not what walks into it.

**A lens.** A scene's `effects` are used in VR: the lens is told the size of an eye and draws each
eye into its half. `createLens({ bloom: 0.6 })` is a ready one (glow, exposure, the film curve,
vignette, grain). In AR the scene is drawn plain: a lens paints the whole picture, and the room
is behind it. A lens that remembers the last picture (trails, a temporal filter) would mix the
two eyes: keep those out of a headset.

`enter(mode, { features: ['depth-sensing'], scale: 0.8, space: 'local-floor' })` asks the device
for more, draws the headset's picture smaller, or says where the floor is. A scene with `xr` is
drawn with WebGL2: headsets take their pictures from WebGL, and a page's `defaultBackend()` is
not followed there.

**WebGPU in the headset** is for a browser that has the WebXR/WebGPU binding (`XRGPUBinding`).
In 2026 that is an unstable draft, and the Quest browser has it behind flags. A scene that says
so itself, `<Scene xr={ immersive } backend={ webgpu }>`, is drawn with WebGPU there, in the
headset and on the page; everywhere else it is drawn with WebGL2 as above, so the prop is safe
to leave on. The headset hands a texture (or a layer of one) for each eye and the scene, or its
lens, is drawn into it. It is tested against a binding that is not there, on real WebGPU
textures; no headset has run it yet.

It is tested with a headset that is not there: what the browser is asked, each eye's picture
read back from a real framebuffer, a controller's ray and its trigger, a hand's joints and its
pinch, a surface found and anchored, and a lens in both eyes.
[The WebXR check](https://clarity-js.com/demos/XrCheck.html) is the page to try a real one with.

## Why was this frame drawn?

A scene draws when something asks, and it keeps who asked. The handle from `onCreated` says it
in words:

```js
api.why                              // ['mesh "ship": position', 'frame() callbacks are running']
api.invalidate('the tide turned')    // ask for a picture, and say who asks
const stop = api.watch((f) => {      // every picture: f.frame, f.why, f.dt, f.calls, f.triangles, f.culled
  if (f.why.length > 4) console.log(f.why)
})
```

A prop that follows state names itself and its element (`mesh "ship": position`); particles, a
playing clip, the orbit control, a resize, a font that arrived and a shader edited while the page
runs say so too. A scene that never comes to rest has the same asker in every frame: that is the
one to look at. The devtools of `@ozsarman/clarityjs` (`initDevtools()`) have a 3D tab that shows
it for every scene on the page: whether it is at rest and for how long, why its last picture was
drawn, and who asked in the last second. Looking asks for no picture.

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
pointer events, the orbit control and the quality dial, the way into a headset.
