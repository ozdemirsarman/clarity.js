---
name: clarity-gl-models
description: Model 3D objects in code for Clarity.js's own renderer, @clarity-js/gl - shapes as triangle lists, lathes and curves (glasses, vases, bottles, columns), joining and painting parts, normals and creases, low-poly props, thousands of instanced copies in one draw call - and load glTF / GLB models with their materials, skeletons and animations (loadGLTF, the Model component, createAnimator, bones). Use when a Clarity.js scene needs a prop, a character, a building, terrain, a field of repeated things, or a model made in Blender or by a generator, standing still or animated.
---

# clarity-gl-models: making things out of triangles

Most scenes need no model file: a shape
is a plain array of triangles (`[x, y, z, x, y, z, …]`, three corners after another), so a model
is made by moving arrays, joining them, and bending the numbers in them. What you get back is
small (no download), exact (you chose every size), and one draw call.

`recipes/build.js` has the helpers; it imports only `@clarity-js/gl`. The tea glass, saucer and
spoon of Storm in a Tea Glass (`website/demos-src/src/teastorm/world.js`) and the corals and fish
of Coral Light (`website/demos-src/src/reef/`) are made this way.

```js
import { box, sphere, cylinder, cone, torus, octahedron, lathe, plane, ground, translate, scale, rotateX, rotateY, rotateZ, Node, standard } from '@clarity-js/gl'
import { curve, join, paint, solid, disc, tube, copies } from './recipes/build.js'
```

## The five moves

**1. Start from a shape.** `box(w, h, d)`, `sphere(radius, detail)`, `cylinder(radius, height,
segments, { top, open })`, `cone`, `torus`, `octahedron`, `plane`, `ground`. They are centred on
the origin (a cylinder stands on the y axis; `ground` lies at y = 0).

**2. Move it.** `translate`, `scale`, `rotateX/Y/Z` change the array in place and return it, so
they nest: `translate(scale(sphere(1, 2), 0.5, 0.3, 0.5), 0, 1.2, 0)`. Or change the numbers
yourself: a loop over the array that tapers, bends or twists is a modelling tool.

```js
const trunk = translate(cylinder(0.12, 1.2, 8, { top: 0.07 }), 0, 0.6, 0)     // a tapered drum, standing on the ground
for (let i = 0; i < trunk.length; i += 3) trunk[i] += 0.15 * Math.pow(trunk[i + 1] / 1.2, 2)       // lean it: x grows with height
```

**3. Turn round things on a lathe.** A profile is a list of `[radius, y]` points; `lathe` spins
it round the y axis. `curve(points, per)` runs a smooth line through a few points, so six
numbers describe a vase.

```js
const outside = curve([[0.25, 0], [0.32, 0.22], [0.23, 0.57], [0.31, 1]], 6)      // foot, belly, waist, lip
const vase = lathe([[0, 0], ...outside], 64)                                       // start on the axis to close the bottom
```
**The profile must run so that the surface faces outward: bottom centre → out → up.** For a
hollow thing go up the outside, over the lip and down the inside in one profile (one closed
skin, see `glassShape()` in the tea glass). If it renders inside out, reverse the profile.

**4. Join the parts.** `join(a, b, c)` is one list; one list is one geometry and one draw call.
Join everything that never moves relative to the rest. Keep separate `Node`s only for parts that
move (a wheel, a door, an arm): parent them with `node.add(child)` and turn the child.

**5. Make it a geometry.** `solid(triangles, crease, extra)` adds normals and returns a
`Geometry`.

```js
const tree = solid(join(trunk, translate(sphere(0.6, 2), 0.15, 1.5, 0)), 40)
const node = new Node(tree, standard(lights, { color: '#ffffff', roughness: 0.8 }))
```

## Creases: where it is round and where it is sharp

`crease` is an angle in degrees. Edges where the surface turns by less than that are smoothed;
sharper ones stay sharp.

| crease | Look | For |
|---|---|---|
| 0 | every triangle flat | crystals, rocks, low-poly style, anything boxy |
| 30–60 | round where it is round, sharp at real edges | nearly everything: a cylinder keeps its rim, a lathe its lip |
| 180 | all smooth | blobs, cloth, organic shapes |

A lathe or a sphere with too few segments shows its facets at the silhouette however the normals
are made: 16 segments for small things, 48–120 for the hero object the camera stays on.

## Colour without textures

`paint(triangles, (x, y, z) => colour)` gives a colour to every corner; pass it as `color` and
`standard()` multiplies by it. Join painted parts and they keep their colours: one draw call, many
colours.

```js
const tris = join(trunk, crown)
const tree = solid(tris, 40, { color: paint(tris, (x, y) => (y < 0.95 ? '#5b3a1e' : y > 1.7 ? '#7bd389' : '#3f9b55')) })
```
Paint by height (snow caps, dirty feet, bright tips), by distance from an axis, or by noise for
variety. A linear array over 1 (`[3, 1.2, 0.2]`) makes a corner glow under a lens. Finer
patterns than one colour per corner belong in a shader (`clarity-gl-shaders`: no texture
coordinates needed with `triplanar` or patterns on world position).

## Many copies: instancing

A forest, a crowd, a field, a city: one geometry drawn N times, each copy with its own matrix.

```js
const forest = copies(tree, 2000, { colors: true })
for (let i = 0; i < 2000; i++) forest.set(i, { position: [rand.range(-40, 40), 0, rand.range(-40, 40)], heading: rand() * 6.28, scale: rand.range(0.7, 1.4), color: [rand.range(0.8, 1.1), 1, rand.range(0.8, 1.1)] })
forest.commit()
world.add(new Node(forest.geometry, standard(lights, { roughness: 0.9 })))
```
`set(i, { position, heading | quaternion, scale, color })`, then `commit()` once. `count` hides
the tail. Copies that move every frame: call `set` and `commit` in `frame()` (a few thousand is
fine). `standard()` and `basic()` handle instancing already; in your own vertex shader declare
`in mat4 instanceMatrix;` and use `modelMatrix * instanceMatrix`.

Break the repetition: random heading, ±30 % scale, a tint per copy, and two or three different
models mixed. A sway in the vertex shader keyed on each copy's position costs nothing
(`clarity-gl-shaders`, patterns: Many copies, each a little different).

## Surfaces to bend in a shader

`disc(rings, segments, ease)`: a flat round grid for water, portals, anything a vertex shader
will move. `tube(rows, segments)`: an open unit tube for columns, beams, tentacles and
waterspouts. They come without normals: use `new Geometry({ attributes: { position: { data: new
Float32Array(disc(34, 96)) } } })` and compute the normal in the shader.

## Facing and moving

A thing that travels should face where it goes. Model it pointing along +z, then
`node.quaternion = quat.look(quat.create(), direction)` (and `quat.slerp` to turn smoothly).
`node.rotation = [pitch, heading, roll]` is enough for things that only turn on the ground.
A wheel or propeller is a child node whose rotation you add to every frame.

## Size and budget

Pick a unit and keep it: 1 unit = 1 metre for a world, or 1 unit = the hero object for a product
shot. Camera `near`/`far`, light reach, particle sizes and shadow size all follow from it.

On a phone: a hero object 5 000–30 000 triangles, a prop 50–500, a whole scene under about
300 000 and under 100 draw calls. `triangles = array.length / 9`. Spend triangles on silhouettes
(what you see against the background) and on what the camera is close to; flat faces need none.

## A model made elsewhere: glTF

A character from Blender, a scan, a generated model: export it as `.glb` (one file) and load it.

```js
import { loadGLTF, createAnimator } from '@clarity-js/gl'
const model = await loadGLTF('/models/fox.glb', { lights, castShadow: true })   // lights: the scene's (api.lights), or createLights()
world.add(model.scene)                         // a Node like any other: move, turn and scale it
const anim = createAnimator(model)             // model.names lists its clips
anim.play('Run')                               // play('Jump', { loop: false, fade: 0.1 }); anim.onFinish = () => anim.play('Run')
frame((dt) => anim.update(dt))
```

In markup it is one line, and the clip is state:
`<Model src="/models/fox.glb" animation={ gait } scale={ 0.02 } castShadow onLoad={ (model) => … } />`.
Changing `animation` fades from one clip into the next.

- **Size**: files come in any unit. `model.bounds` (`min`, `max`, `center`, `radius`) says how big
  it stands; scale `model.scene` to the size you want and put the camera `radius * 2.5` away.
- **What is read**: meshes, the node tree, metallic-roughness materials with their pictures (base
  colour, normal, metal/rough, emissive), cut-out and blended alpha, double-sided, unlit; skins;
  animations of position, rotation and scale. **Not read**: morph targets (shape keys), cameras and
  lights in the file, and Draco / meshopt / KTX2 compression: export without compression (the
  loader says which one it met).
- **Metal** has no colour of its own: it mirrors the sky and ground light. A model that comes out
  black is all metal under no sky: add a `<HemisphereLight>` (or `lights.sky(…)`).
- **A part of the model**: `model.find('Hand.R')` is the Node the file names so; add your own node
  to it (a sword in a hand, a lamp on a head) and it follows the bone.
- **Bones in a shader of your own**: paste `SKIN` (from `@clarity-js/gl`) into the vertex shader and
  write `mat4 m = skinned(modelMatrix);`. The renderer hands the mesh's bones to any shader that
  declares them; `standard()`, `textured()` and the shadow pass already do.
- **Bones without a file**: a mesh you built can bend too. Give its geometry `skinIndex` and
  `skinWeight` (four numbers a corner: which joints, how much each), make the joints plain Nodes,
  `mesh.skin = new Skin(joints, inverse)`, and move the joints yourself or with clips written in
  code: `createAnimator({ clips: [{ name, duration, tracks: [{ node, path: 'quaternion', times, values, mode: 'LINEAR', size: 4 }] }] })`.

## When it looks wrong

- Black or see-through: inside out. Reverse the lathe profile or swap two corners
  (`cull: 'none'` on the material shows the truth at once).
- Faceted where it should be round: raise `crease`, or it needs more segments.
- Soft where it should be sharp: lower `crease`; or two parts were joined at exactly the same
  corner positions and smoothed together: move one by a hair, or build their normals separately.
- Odd lighting on a node scaled unevenly, with a shader of your own: `mat3(modelMatrix) * normal`
  is only right for even scale. Scale the triangles instead (`scale(list, …)`); `standard()` gets
  it right either way.
