# @clarity-js/three

Declarative three.js scenes for [Clarity.js](https://clarity-js.com). Every prop can be bound
to a signal, and a changed signal updates only the three.js property bound to it. Nothing is
re-rendered or diffed.

```clarity
import { Scene, Mesh, AmbientLight, DirectionalLight } from '@clarity-js/three'
import { frame } from '@ozsarman/clarityjs/game-loop'

component Spinner() {
  state angle = 0
  state hot = false
  onMount { frame((dt) => { angle += dt }) }
  render {
    <Scene camera={ { position: [0, 1.5, 4] } } background="#0b1020" shadows>
      <AmbientLight intensity={ 0.4 } />
      <DirectionalLight position={ [3, 5, 2] } castShadow />
      <Mesh geometry="box" color={ hot ? "tomato" : "#6c63ff" } rotation-y={ angle }
            castShadow on:click={ hot = !hot } />
    </Scene>
  }
}
```

```bash
npm i @clarity-js/three three
```

`three` is a peer dependency (r170 or newer). The package needs `@ozsarman/clarityjs` 0.12 or newer.

## How it works

Each 3D component returns a hidden `<clarity-3d>` element that holds its three.js object.
The DOM tree mirrors the scene graph: when the element is connected, its object is added to the
nearest 3D parent; when it is removed, so is the object. As a result `<list>`, `<when>`, keyed
reordering and nesting work through Clarity's normal reconciliation.

- **Rendering on demand.** A scene renders when a bound prop changes, while `frame()` callbacks
  run, or after `invalidate()`. It does not draw 60 frames a second while idle. Set `frameloop`
  to `'always'` or `'demand'` to change this.
- **Renderer.** `renderer="auto"` (the default) uses WebGPU when the browser can provide an
  adapter and the classic WebGLRenderer otherwise. The WebGPU renderer is a dynamic import, so
  browsers without WebGPU never download it. `'webgpu'` and `'webgl'` force one of them.
  `api.backend` reports `'webgpu'`, `'webgl2'` or `'webgl'`.
- **Cleanup.** Geometries, materials and URL textures created by a component are disposed when
  it unmounts. Unmounting `<Scene>` disposes the renderer.

## Components

| Component | Props (all reactive unless noted) |
|---|---|
| `<Scene>` | `camera {fov, near, far, position, lookAt}`, `background`, `fog {color, near, far}`, `shadows`, `renderer`, `frameloop`, `toneMapping`, `dpr`, `controls="orbit"`, `effects` (post-processing pipeline), `onCreated(api)`, `ref` |
| `<Mesh>` | `geometry` (box, sphere, plane, cylinder, cone, capsule, torus, torusKnot, ring, circle, icosahedron, …, or a `BufferGeometry`), `args`, `material` (standard, physical, basic, lambert, phong, toon, normal, or a `Material`), `color`, `emissive`, `metalness`, `roughness`, `opacity`, `wireframe`, `map` (URL or texture), … |
| `<Group>` | transform node for its children |
| `<Primitive object={…}>` | any existing `Object3D` (loaded model, `InstancedMesh`, `Points`, …) |
| `<Model src="x.glb">` | glTF/GLB, cached per URL, cloned per instance (skinned meshes work); `animation` (clip name or index, cross-fades), `animationSpeed`, `onLoad`, `onError`; children show while loading |
| `<Camera>` | a camera in the scene graph; becomes the active camera while `active` |
| `<AmbientLight>` `<HemisphereLight>` `<DirectionalLight>` `<PointLight>` `<SpotLight>` | `color`, `intensity`, shadows: `castShadow`, `shadowMapSize`, `shadowCameraSize`, `shadowBias` |

Every object accepts `name`, `position`, `rotation`, `scale` (arrays, `{x,y,z}` or a number),
`position-x` / `rotation-y` / …, `lookAt`, `visible`, `castShadow`, `receiveShadow`, `userData`,
`ref` (receives the three.js object) and pointer events: `on:click`, `onPointerOver`,
`onPointerOut`, `onPointerDown`, `onPointerUp`, `onPointerMove`, `onDoubleClick`. Events bubble
from the hit object up through its groups, and `e.stopPropagation()` stops them.

## Game loop and input

`frame((dt, elapsed) => …)` (also exported as `useFrame`) runs on Clarity's shared frame clock.
Scenes render right after the frame callbacks, in the same tick. The `clock` can be paused,
stepped (`clock.step(1/60)`), fast-forwarded (`clock.advance(10)`) and slowed down
(`clock.timeScale`). This makes a game deterministic, both for tests and for AI agents.

`createInput()` from `@ozsarman/clarityjs/input` provides keyboard, gamepad, pointer and
on-screen joystick input as signals: `input.axis('x')`, `input.key('Space')`,
`input.onPress('KeyP', fn)`, `input.joystick(el)`.

## Games that AI agents can play

A component's AI contract is how an agent sees and acts on a game:

```clarity
ai:readable   = [status, score, player, enemies]
ai:actionable = [start, steer]
```

Reads return copies, so an agent cannot change state by mutating what it read. Writes go
through actions only. `describeScene(api)` lists the named objects with their world positions,
and `userData={ { ai: {...} } }` adds per-object data. See the **Orb Run** demo
(`website/demos-src/src/OrbRun.clarity`): it has an in-page AI pilot, and its `window.clarity`
bridge gives outside agents the same contract plus the clock.

## Escape hatches

- `ref={ mesh }` gives you the three.js object. Change it directly inside `frame()` for hot
  paths with thousands of objects. The scene keeps rendering while frame callbacks run.
- `invalidate()` requests a render after manual changes in `frameloop="demand"` scenes.
- `THREE` is re-exported: `import { THREE } from '@clarity-js/three'`.
- `setGLTFLoader(loader)` lets you use a loader with Draco or KTX2 attached.
- `effects={ ({ renderer, scene, camera }) => composer }` renders through an EffectComposer (bloom,
  grading …); return an object with `render(dt)`, `setSize(w, h)` and `dispose()`. Custom GLSL
  (`ShaderMaterial`, `onBeforeCompile`) needs the WebGL renderer: set `renderer="webgl"`.
- See the **Coral Light** demo (`website/demos-src/src/CoralLight.clarity`, `src/reef/`) for a full
  game: a procedural instanced reef in `<Primitive>`, pearls as a `<list>`, bloom via `effects`.
