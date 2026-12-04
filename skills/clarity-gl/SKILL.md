---
name: clarity-gl
description: Build 3D scenes with Clarity.js and its own WebGL2 renderer, @clarity-js/gl (no three.js). Use for any 3D work in a Clarity.js project - a scene as markup bound to state, meshes, lights, shadows, a camera, custom geometry, the frame clock - and before using the other clarity-gl-* skills.
---

# clarity-gl: 3D with Clarity.js's own renderer

`@clarity-js/gl` is Clarity.js's renderer: WebGL2, no dependencies. **Do not add three.js, a
three.js wrapper, or any other 3D library to a Clarity.js project.** Everything a scene needs is
here, and what is not (see the end) is built from these pieces, not imported.

**A scene that exists in three.js or React Three Fiber**: run `npx @clarity-js/port <file or folder>`
first. It writes the scene as `<Scene>` and `<Mesh>` markup by rule (geometry arguments reordered,
colours as `#rrggbb`, the loop as `frame()`) and leaves a `// TODO(port):` remark where no rule
reaches; finish those with this skill. Light strengths are not on the same scale: look at the
picture.

```js
import { Scene, Mesh, Group, Primitive, AmbientLight, HemisphereLight, DirectionalLight, PointLight } from '@clarity-js/gl'  // markup
import { Node, Geometry, Texture, material, Camera, createLights, standard, basic, LIGHTS } from '@clarity-js/gl'          // by hand
import { box, sphere, cylinder, cone, torus, octahedron, lathe, plane, ground, normals, translate, scale, rotateX, rotateY, rotateZ } from '@clarity-js/gl'
import { vec3, quat, mat4, createPass, createBloom, createFeedback, createAutoScale, noise3D, GLSL } from '@clarity-js/gl'
import { createLens, ambientOcclusion, depthOfField, outline, reflections, motionBlur, fxaa, grade, lensPass, cubeLUT, loadLUT, LENS_DEPTH } from '@clarity-js/gl'
import { capsule, ring, disc, tube, torusKnot, polygon, extrude, catmullRom, bezier, polyline, path, Line, Sprite, LOD, clip } from '@clarity-js/gl'
import { Culling, cullCopies, occluders } from '@clarity-js/gl'
import { buildClusters, VirtualMesh, createVirtual, cutOf, packClusters, loadClusters } from '@clarity-js/gl'
import { Handle, Draggable, Axes, Grid, Bounds, Frustum, createHandle, drag, boundsOf } from '@clarity-js/gl'
import { Orthographic, Walk, Fly, MapControls, orthographic, createWalk, createFly, createMap } from '@clarity-js/gl'
import { bounce, lightProbes, transparency, glass, refraction, ReflectionProbe, reflectionProbe, videoTexture, AreaLight, areaLight, areaShadows, loadOBJ, loadSTL, loadPLY, loadDRC, loadKTX2 } from '@clarity-js/gl'                                  // light that bounces: passes for createLens
import { frame, clock } from '@ozsarman/clarityjs/game-loop'
```

The package is `packages/clarity-gl` in the Clarity.js repository
(https://github.com/ozdemirsarman/clarity.js). If `npm view @clarity-js/gl` finds nothing, install it
from a checkout: `npm i ../clarity.js/packages/clarity-gl`. It needs `@ozsarman/clarityjs` ≥ 0.14.

## Pick the way to build the scene

| The scene is… | Build it as | Why |
|---|---|---|
| a handful to a few hundred things that follow state (a board, pieces, a level) | **markup**: `<Mesh>` inside `<Scene>` | a state change updates exactly the prop bound to it; `<list>` and `<when>` add and remove meshes |
| thousands of things, your own shaders, effects | **by hand**: a `Node` tree placed with `<Primitive object={…} />` (or `<Scene root={…}>` when it lights itself) | one geometry and one draw call per kind of thing; you decide what runs each frame |
| both | `<Primitive object={ node } />` next to `<Mesh>` and `<Group>` | they share one scene, one camera, one set of lights |

### Markup

```clarity
import { Scene, Mesh, Group, HemisphereLight, DirectionalLight, PointLight } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Spinner() {
  state angle = 0
  state gems = [{ id: 1, x: -2 }, { id: 2, x: 2 }]
  onMount { frame((dt) => { angle += dt }) }

  render {
    <div style="height: 100vh">
      <Scene camera={ { fov: 48, position: [0, 3, 6], lookAt: [0, 0.5, 0] } } background="#060913" shadows antialias>
        <HemisphereLight color="#7d92ff" groundColor="#0b0b18" intensity={ 0.55 } />
        <DirectionalLight position={ [7, 16, 9] } intensity={ 1.7 } castShadow />
        <Mesh geometry="ground" args={ [12, 12] } color="#151c33" receiveShadow />
        <Group position={ [0, 0.6, 0] } rotation-y={ angle }>
          <Mesh geometry="box" color="#6c63ff" roughness={ 0.4 } castShadow />
          <PointLight color="#48d7ff" intensity={ 6 } distance={ 6 } position={ [0, 1.2, 0] } />
        </Group>
        <list items={ gems } key="id">
          <Mesh geometry="octahedron" args={ [0.4] } color="#ffd166" emissive="#ff9f1c" emissiveIntensity={ 0.6 } position={ [item.x, 0.6, 0] } castShadow />
        </list>
      </Scene>
    </div>
  }
}
```

`<Scene>` fills its parent: **give the parent a height**, or nothing shows.

### By hand

```js
const lights = createLights()                                 // share it: <Scene lights={ lights } root={ world } />
const world = new Node()
const tris = sphere(1, 3)                                     // a shape is a plain list of triangles
const ball = new Node(
  new Geometry({ attributes: { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, 60) } } }),
  standard(lights, { color: '#e8c36a', roughness: 0.35 }),
)
ball.position = [0, 1, 0]
world.add(ball)

const lamp = new Node()                                       // a light is a node with a `light` on it
lamp.light = { kind: 'point', color: '#ff7ad1', intensity: 3, distance: 20, decay: 1.8 }   // 'sun' | 'sky' | 'ambient' | 'point'
ball.add(lamp)
```

```clarity
<Scene lights={ lights } camera={ { fov: 40, near: 0.3, far: 200 } } shadows onCreated={ (api) => { scene = api } }>
  <Primitive object={ world } />
</Scene>
```

**Lights are read from the scene, every frame**: from `<…Light>` components and from nodes with a
`light` in a tree placed with `<Primitive>`. So under `<Scene>` do not call `lights.sun()`,
`lights.sky()` or `lights.point()` yourself: the scene sets them again from its light nodes (and to
dark when it finds none). `lights.fog()` is yours to call, or use the `fog` prop.

`<Scene root={ world } />` (no `<Primitive>`) is for a tree whose shaders carry their own light
in their own uniforms: a studio written as a function, a stylised look. Light nodes inside a
`root` are not read.

`onCreated(api)` gives `api.camera`, `api.scene`, `api.lights`, `api.renderer`, `api.canvas`,
`api.effects`, `api.stats` (`calls`, `triangles`, `programs`, `frames`), `api.invalidate()` and
`api.screenshot()`. Move the camera yourself with `api.camera.place(eye, target)` inside `frame()`,
or put `<Orbit target={ [0, 1, 0] } />` inside the scene and let a drag turn it.

**Clicks and hovers**: give the scene `events={ pointerEvents }` (imported from `@clarity-js/gl`),
then write `on:click`, `on:pointerover`, `on:pointerout` on a `<Mesh>` or a `<Group>`. Inside a
handler, `e.object` is the node it is on, `e.target` the mesh that was hit, `e.point` where. The
nearest mesh is hit even if it has no handler (a wall hides a button), unless it is
`pickable={ false }`; a click rises through groups until `e.stopPropagation()`.

## The frame clock

`frame((dt, elapsed) => …)` runs on Clarity's one shared clock and stops when the component
unmounts. A scene draws when a bound prop changed and while any `frame()` callback is running;
`frameloop="demand"` draws only on `api.invalidate()`. `clock.pause()`, `clock.resume()`,
`clock.step(1 / 60)` and `clock.timeScale` work on everything at once, which is what makes a scene
testable: pause, step, look.

Inside `frame()`, change nodes directly (`node.position[0] = x`). Write to component `state` a few
times a second at most (a score, a status), never sixty: state is for what the page shows as text.

## The rules that bite

1. **Shaders are GLSL ES 3.00, written whole**: `in`/`out`, your own `out vec4`, no `#version`
   line (the renderer adds it and the precision). `modelMatrix`, `viewMatrix`, `projectionMatrix`
   and `cameraPosition` are filled in when a shader declares them.
2. **Uniforms are boxes**: `{ value }`. Share one box between materials and change it once. Change
   what is inside (`u.uTime.value += dt`), or replace `.value`; never replace the box.
3. **Colours**: a string (`'#ff8800'`) is a colour as written and is converted to linear light;
   an array (`[2, 1.2, 0.4]`) is taken as linear already and may be brighter than 1. `linear(c)`
   and `rgb(c)` convert by hand.
4. **Triangles wind counter-clockwise seen from outside.** A `lathe(profile)` faces outward when
   the profile runs bottom centre → out → up → back in. A shape that is black or missing is
   usually inside out: `cull: 'none'` on the material shows it at once.
5. **After changing an attribute's data call `geometry.touch(name)`**, and mark attributes you
   change every frame `dynamic: true`. After changing a `Texture`'s data, `texture.touch()`.
6. **Solid things draw first, then blended ones; within each, lower `node.order` first.** Nothing
   is sorted by distance for you. Blended materials want `depthWrite: false`.
7. **Lights**: one sky/ground light, one sun, an ambient term, and `POINT_LIGHTS` (8)
   lamps: `<PointLight>` all round, `<SpotLight>` in a cone. More than eight: `<Scene
   manyLamps={ manyLamps }>`, and any number are drawn (they are sorted into cells of the
   picture; a surface adds up the lamps of its own cell). Without it the scene draws eight and
   warns. Lamps throw shadows with `castShadow` in `<Scene shadows lamps={ lampShadows }>`: up to
   six cones, or one point light; with manyLamps the casting lamps nearest the eye get the tiles.
8. **Physics** is `@ozsarman/clarityjs/physics` (the core's, not this package's): step the world
   in `frame()`, and draw each body with `<Body of={ body }>`; the bodies are state only when they
   come and go, never every frame. See §27 of the language reference.
9. **An interface inside the scene is `<Panel>`**, not words drawn into a texture: its children are
   ordinary markup with state, forms and focus. Chrome draws it into the scene (HTML-in-Canvas);
   other browsers get the same DOM in front of the scene. Style it with the page's CSS.
10. **Shadows** need all three: `shadows` on `<Scene>`, `castShadow` on the sun and on what casts,
   `receiveShadow` on what they fall on. By hand, casting is the layer bit `CASTS`:
   `node.layers = 1 | CASTS`. Fit `shadowCameraSize` (half the width of the square the map covers)
   to the scene: too big and shadows turn to blocks.
11. **Under a lens** (`<Scene effects={…}>`) materials stay linear and the lens tone-maps; without
   one, `finish()` does it. Your own shader calls `finish(colour, depth)` and is right either way.
12. **One geometry, many nodes** is fine and cheap to write, but every node is a draw call. Past
    a few hundred of the same thing, use instancing (the models skill's `copies`).
13. **Dispose what you make by hand** when the component goes: `geometry.dispose()`,
    `texture.dispose()`, targets. `<Scene>` disposes its renderer, its lights and its lens.
14. **Phones**: cap `dpr` (1.5 is plenty), prefer fewer larger triangles to many shader passes,
    and test at 390×844. `createAutoScale` lowers the resolution when frames run long.
15. **A shader is only checked by a GPU**, and WebGL2 and WebGPU check it differently.
    `clarity check` reads components, not shaders. With the application running:
    `npx clarity gpu-check http://localhost:5173/` draws the scene with both backends at the same
    moment, compares the pictures, and names a refused shader with its material, its file and its
    line (`--frame 120`, `--replay tape.json`, `--scene main`, `--out dir`; exit code 0 is a
    pass). Give scenes and meshes a `name`: that is how the report says where.
16. **To see what an effect or a light adds, switch it in the devtools, not in the code.**
    `initDevtools()` (from `@ozsarman/clarityjs/devtools`), the 3D tab: every pass of the lens,
    the bloom and every light has a switch that leaves the page's own values alone, *Hold this
    moment* stops the page's clock, *Compare* shows the moment with a part and without it, and
    *Cost* times the same pictures both ways and names its clocks (GPU time only where the
    browser has a GPU clock). Give lights and passes a `name` (`<AreaLight name="oven">`,
    `lensPass(src, { name })`). From a script: `await inspectScene(scene)`.

## Reference

- `references/api.md`: every export with its signature, `<Scene>` and component props, the
  camera's helpers (`project`, `ray`, `toGround`), render targets, pointer events and picking,
  `<Orbit>`, the quality dial, frames for tests.
- `references/troubleshooting.md`: nothing on screen, black shapes, a shader that will not
  compile, shadows that look wrong, slow frames.

## Since 0.15

Each of these is one component or one call, described in the package's README
(`packages/clarity-gl/README.md`), and a scene that does not use it does not carry it:

| For | Use |
|---|---|
| a 2D game: pixel art, a level of tiles, a camera that follows | `<Camera2D>`, `<Tilemap map>` (`createTilemap()`, `loadTiled()`), `<Sprite sheet play>`, `<Sprites items>`, `<Parallax>`: see "The flat world" in `references/api.md` |
| a map seen at a slant (Diablo, Ultima Online), walls you walk behind | `createTilemap({ orientation: 'isometric' })`, `<Tilemap reveal>`, `<Sprites depth={ map }>` |
| a way round walls, click-to-walk, a crowd heading for one place | `gridPath`, `smoothPath`, `flowField`, `navMesh`, `follower` from `@ozsarman/clarityjs/path` |
| a character drawn frame by frame | `loadSheet()` / `sheet()` + `.clip()`, then `<Sprite sheet play="run" flipX>` |
| hundreds of sprites (bullets, a crowd) | `<Sprites sheet items sort="y">`: one draw call; the list is plain objects |
| pixel sprites in a lit 3D world (HD-2D) | `<Sprite sheet upright alphaTest={ 0.5 } castShadow>` with `depthOfField()` |
| a world of blocks that can be dug and built | `createVoxels()` + `<Voxels world>` |
| blocks with pictures, dark caves and torches | `createVoxels({ sheet, light: true })`, a block's `texture` and `light` |
| land made from a seed; a block world with no edge | `createVoxelLand({ seed })`, `createVoxelStream(world, { source })` + `<Voxels stream around>` |
| hills and valleys from a grey picture or from noise (an open world) | `createTerrain({ heights, size, height, layers })` + `<Terrain>`; `land.heightAt()`, `land.scatter()` |
| ground that is dug round, with caves and overhangs | `createSmoothVoxels()` + `<SmoothVoxels field on:click={ ground.dig(e.local, 3) }>` |
| shapes that melt into one another, drawn without triangles | `sdf.union(sdf.sphere(1), sdf.box([2, 1, 2])).smooth(0.4)` + `<SDF shape bounds>` |
| cloud, smoke, fire; an OpenVDB file | `<Volume data>`, `cloudVolume()`, `loadVDB()` |
| a captured (Gaussian-splat) scene | `<Splats data>` + `loadSplats()` |
| metals that mirror something, softer light | `<Environment sky>` or `<Environment src="x.hdr">` |
| a phone that cannot keep up | `<Scene upscale={ upscaler() }>`, with the quality dial |
| thousands of sparks, rain, dust | `<Particles>` (on the GPU); `emit(n)` for a burst |
| words in the world | `<Text>`; score and menus stay in the page's HTML |
| a keyboard, a screen reader | `<Scene a11y={ accessible }>` and a `label` on what can be pressed |
| an agent that must know what is on screen | `describeView(scene)` |

## Not in the renderer yet

KTX2 files of BC4, BC5 or ASTC in blocks other than 4 × 4. Models packed by Draco or by
meshoptimizer are read as they are. Basis Universal pictures in KTX2 files are read, both
kinds (UASTC and ETC1S): call `useKTX2()` once for a model's KTX2 pictures. Build without
what is missing; do not reach for another library.

## Where next

Its own look for a surface → `clarity-gl-shaders`. Fire, sparks, water, lightning, bloom →
`clarity-gl-vfx`. A thing to model → `clarity-gl-models`. Rules, input, sound, an agent, tests →
`clarity-gl-game`. Making it look finished → `clarity-gl-polish`. A whole game, from the idea to
a balanced, tested one → `clarity-game`.
