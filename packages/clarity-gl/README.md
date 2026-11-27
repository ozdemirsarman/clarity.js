# @clarity-js/gl

Clarity's own 3D renderer. WebGL2, no dependencies: every shader, buffer and pass is yours.

```clarity
import { Scene, Node, Mesh, Geometry, material, box } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

const world = new Node()
const cube = new Mesh(
  new Geometry({ attributes: { position: { data: new Float32Array(box(1, 1, 1)) } } }),
  material({
    vertex: `in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP;
             void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
    fragment: `in vec3 vP; out vec4 o; void main() { o = vec4(vP + 0.5, 1.0); }`,
  }))
world.add(cube)

component Spinner() {
  onMount { frame((dt) => { cube.rotation[1] += dt }) }
  render { <Scene root={ world } camera={ { fov: 50 } } onCreated={ (api) => api.camera.place([0, 1.5, 4], [0, 0, 0]) } /> }
}
```

## What is in it

| Piece | What it does |
|---|---|
| `createRenderer(canvas)` | The WebGL2 context and everything on the GPU: programs (uniforms found by reflection), vertex arrays, textures, render targets, state. |
| `Geometry` | Vertex attributes, instanced ones too (a `mat4` per copy), and an optional index. `touch(name)` after changing data. |
| `material({ vertex, fragment, uniforms, defines, blend, … })` | A shader and how it is drawn. Uniforms are `{ value }` boxes: share one box between materials and change it once. |
| `Node`, `Mesh`, `Camera` | A small scene graph. `camera.place(eye, target)`, `camera.project(point)`, `camera.toGround(x, y)`, `camera.ray(x, y)`. |
| `renderer.render(root, camera, { override, layers })` | Draw a scene; `override` draws everything with one material (a shadow pass). |
| `renderer.target(w, h, { depth, samples })` | Draw into a texture: HDR, multisampled, with a readable depth texture, or a shadow map the GPU compares and filters. |
| `Texture` | Pixels you made yourself (noise, lookup tables, a cube of bytes with `depth`). It reaches the GPU the first time a shader uses it, so a world can be built before there is a renderer; `touch()` after changing `data`. `noise3D()` makes tileable noise for fog and dust. |
| `createPass`, `createBloom`, `createFeedback`, `createAutoScale`, `GLSL` | The pieces a post-processing lens is made of. |
| `box`, `cylinder`, `cone`, `sphere`, `torus`, `lathe`, `plane`, `ground` | Shapes as plain triangle lists: move them (`translate`, `scale`, `rotateX/Y/Z`), bend them, and join many into one geometry. |
| `normals(triangles, crease)` | Which way every corner faces, for lighting: facets at 0, rounded edges under the crease angle. |
| `vec3`, `quat`, `mat4` | The math a renderer needs, on plain arrays. |
| `<Scene>` | A canvas on Clarity's shared frame clock: draws on demand and while `frame()` callbacks run. |

Shaders are GLSL ES 3.00, written whole: declare what you use. The renderer fills in `modelMatrix`,
`viewMatrix`, `projectionMatrix` and `cameraPosition` when a shader declares them.

Two demos are built on this package alone, with no three.js on the page:

- **Dustup** (`website/demos-src/src/dustup/`): instanced rocks, a shadow map, a top-down dust map,
  a ray-marched volume, bloom. All of its JavaScript, game and renderer included, is 39 KB (gzip).
- **Lightkeeper** (`website/demos-src/src/lightkeeper/`): a Gerstner sea, wakes in a feedback texture,
  a beam ray-marched through mist with its own shadow map, and stone, paint and iron lit by a
  shader chunk of fifty lines. 40 KB (gzip).

Not here yet: a WebGPU backend, a built-in lit material (Lightkeeper's is its own), glTF models,
declarative `<Mesh>` components, recovery from a lost context.
