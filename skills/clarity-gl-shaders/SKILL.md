---
name: clarity-gl-shaders
description: Write custom shaders (materials) for Clarity.js's own renderer, @clarity-js/gl - GLSL ES 3.00 surfaces such as glass, water, wood, lava, force fields, holograms, dissolves, procedural patterns with no textures, vertex animation, and shaders that use the scene's lights. Use when a surface needs its own look beyond the standard material, or when a shader will not compile or looks wrong.
---

# clarity-gl-shaders: giving a surface its own look

A material is a vertex shader, a fragment shader, and uniform boxes. There is no shader graph and
no hidden prelude: you write the whole shader, so you can read the whole shader. Read `clarity-gl`
first if you have not.

## The smallest complete material

```js
import { Node, Geometry, material, sphere, normals } from '@clarity-js/gl'

const U = { uTime: { value: 0 }, uColor: { value: [0.1, 0.5, 1.0] } }     // boxes: share them, change .value

const mat = material({
  vertex: /* glsl */`
    in vec3 position; in vec3 normal;
    uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
    out vec3 vW; out vec3 vN;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vW = w.xyz; vN = mat3(modelMatrix) * normal;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragment: /* glsl */`
    in vec3 vW; in vec3 vN; out vec4 o;
    uniform vec3 cameraPosition; uniform float uTime; uniform vec3 uColor;
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      o = vec4(uColor * (0.15 + rim * 2.5), 1.0);
    }`,
  uniforms: U,
})
const tris = sphere(1, 3)
const ball = new Node(new Geometry({ attributes: { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, 60) } } }), mat)
frame((dt) => { U.uTime.value += dt })
```

What the renderer does for you, and nothing more:

- adds `#version 300 es` and `precision highp` for floats, ints and samplers;
- fills `modelMatrix`, `viewMatrix`, `projectionMatrix`, `cameraPosition` when declared;
- finds your uniforms by name in `uniforms` (arrays: a flat `Float32Array`; samplers: a
  `Texture`, a target's `.texture`, or a feedback's box);
- turns `defines: { TABLE: 1 }` into `#define TABLE 1`, so one source can be several materials;
- reports a compile error with the lines around it.

`material()` options: `blend` (`null`, `'alpha'`, `'add'`), `depthTest`, `depthWrite`, `cull`
(`'back'`, `'front'`, `'none'`), `polygonOffset: [factor, units]`, `colorWrite`.

## Decide how the surface is lit

| You want | Do this |
|---|---|
| the scene's sun, sky, lamps, shadow and fog on your own pattern | paste `${LIGHTS}`, spread `...lights.uniforms` into your uniforms, call `shade()` then `finish()` |
| a look of its own: a product shot, a stylised world, glass, liquids | write the light as a function (a "studio") and share it between your materials |
| something that gives light: fire, magic, screens, neon | no lighting at all: output linear colour brighter than 1, `blend: 'add'`, and let the lens bloom it |

### With the scene's lights

```js
import { LIGHTS, material } from '@clarity-js/gl'
const lava = material({
  vertex: VERT,                                              // as above, plus: out float vDepth; … vDepth = -(viewMatrix * w).z;
  fragment: /* glsl */`
    in vec3 vW; in vec3 vN; in float vDepth; out vec4 o;
    uniform vec3 cameraPosition; uniform float uTime;
    ${LIGHTS}
    ${NOISE}
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
      float crust = smoothstep(0.45, 0.6, fbm(vW.xz * 1.5 + uTime * 0.03));
      vec3 c = shade(vec3(0.05), N, vW, V, 0.9, 0.0) * crust;            // albedo, N, P, V, roughness, metalness
      c += vec3(6.0, 1.4, 0.15) * (1.0 - crust);                         // the glow between the plates: brighter than white
      o = vec4(finish(c, vDepth), 1.0);                                  // fog, and tone mapping when there is no lens
    }`,
  uniforms: { ...lights.uniforms, uTime: U.uTime },
})
```

`shade(albedo, N, P, V, roughness, metalness)` adds sky, sun (with its shadow) and lamps.
A seventh argument replaces the shadow term (`1.0`: unshadowed). `sunShadow(P, N)` is the shadow
alone. Always end with `finish(colour, depth)`: it is what keeps a shader right both with and
without a lens.

### With a studio of your own

Write "what a mirror sees in direction d" as one function, and every material reflects the same
room: this is how the glass in Storm in a Tea Glass and the snakes in Serpentine are lit, with no
environment map. See `references/patterns.md` (A studio as a function).

## Light is linear and unbounded

Under a lens the picture is HDR: 1.0 is paper white, a lamp is 5, a flame's core 6, lightning 20.
The lens tone-maps. So:

- multiply, do not clamp: `albedo * light`. Never `clamp()` or `min(c, 1.0)` a colour.
- albedo stays under about 0.8 (white paper is 0.7), light carries the brightness;
- colours you type as numbers in a shader are linear already. `vec3(0.5)` is a light grey on
  screen, not mid grey; mid grey is 0.18.

## The chunks: `recipes/chunks.js`

Paste with `${NAME}` inside the template string, once per shader.

| Chunk | Gives you | For |
|---|---|---|
| `NOISE` | `hash11/12/13/22`, `vnoise(vec2\|vec3)`, `fbm(vec2\|vec3)`, all 0 … 1 | every pattern there is: wood, cloud, rust, flow |
| `VORONOI` (needs `NOISE`) | `voronoi(p)` → distance to the cell point, distance to the cell wall | cracks, scales, frost, cobbles, cells, caustics |
| `ROT` | `rot(angle)` → `mat2` | swirl, spin, turning a pattern |
| `FRESNEL` | `fresnel(N, V, f0)` | glass, water, rims, anything shiny at a glancing angle |
| `FIRE` | `fire(t)`, `spirit(t)`: HDR ramps, cold edge → hot core | flames, embers, heat, magic |
| `DISSOLVE` | `dissolve(n, amount, edge)`, `burn(n, amount, edge)` | things that appear, burn away, freeze over, rust |
| `TRIPLANAR` (needs `NOISE`) | `triplanar(P, N, scale)` | noise on a shape with no texture coordinates |
| `PALETTE` | `palette(t, a, b, c, d)` | a whole range of colours from four numbers |

The renderer's own `GLSL.aces`, `GLSL.acesHill`, `GLSL.srgb`, `GLSL.ign`, `GLSL.hash` are for
passes; `GLSL.hash` defines `hash12`, so do not paste it together with `NOISE`.

## Finished materials: `recipes/surfaces.js`

Four materials and the studio that lights them, to use as they are or to take apart:

```js
import { createStudio, glassPair, liquid, forceField, dissolving, STUDIO, SURFACE_V } from './recipes/surfaces.js'
const studio = createStudio()                                   // key, fill and ambient light, as uniform boxes
const [far, near] = glassPair(geometry, studio)                 // a hollow glass thing: two nodes from one closed geometry
const tea = new Node(body, liquid(studio, { absorb: [2.3, 9, 22] }))     // colour by how fast red, green and blue die with depth
world.add(far, tea, near)
const shield = forceField({ color: [0.2, 0.9, 2.4] });  shield.hit(point);  frame((dt) => shield.update(dt))
const ghost = dissolving(studio, { climb: true });  ghost.amount = 0.4   // 0 whole … 1 gone, with a glowing edge
```
`STUDIO` is the chunk (`studio(direction)`, `studioLight(N)`) and `SURFACE_V` a vertex shader for
any solid thing, single or instanced: start your own material from those two.

## How to build a look

1. **Name three things** the real surface does to light (tea: lets red through and eats blue,
   glows where light comes out the far side, mirrors the room at its edge). Write only those.
2. **Start flat**: output one of your inputs as a colour (`o = vec4(N * 0.5 + 0.5, 1.0)`, then
   your noise, then your mask). A pattern you cannot see alone you cannot tune inside a material.
3. **Give positions a scale you chose**: noise on `vW` (world) stays put when the thing moves
   through it; on `position` (local) it travels with the thing. Pick on purpose.
4. **Animate with a uniform** you add to (`uTime`), not with the frame count.
5. **Blend masks, not colours**: compute `float rust = …`, `float wet = …`, then `mix()` whole
   surfaces (colour and roughness together) by them.
6. **Check it on a phone-sized screen** (see `clarity-gl-polish`): detail finer than two pixels
   only shimmers. Fade fine noise with distance: `* smoothstep(far, near, vDepth)`.

## Vertex shaders that move things

Displace `position` before the matrices, in the thing's own space. The normal must follow: for a
height field, take the height at two nearby points and cross the differences (see
`references/patterns.md`, A surface that moves). Sway with height (`position.y`) so the foot
stays put. Per-copy variety comes from an instanced attribute or `instanceMatrix[3].xyz`.

## Transparent things

Blended materials are drawn after solid ones, in `node.order`, and do not sort themselves.
`depthWrite: false`. For a hollow glass thing draw it twice with one geometry: `cull: 'front'`
(the far wall) at a low `order`, the contents, then `cull: 'back'` (the near wall) at a high one.
Give alpha from Fresnel so the face is clear and the edge is bright.

## Reference

`references/patterns.md`: complete, working pieces: a studio as a function, a glass shell, tea
(light through a coloured liquid), a surface that moves with correct normals, a dissolve, a force
field, an instanced field of grass that sways.
