# @clarity-js/gl: the whole API

Everything is exported from `'@clarity-js/gl'`. Angles are radians, colours are `'#rrggbb'`
(as written) or `[r, g, b]` (linear light), vectors are plain arrays.

## Markup

| Component | Props |
|---|---|
| `<Scene>` | `camera { fov, near, far, position, lookAt }` (may be state) · `background` · `fog { color, near, far, density }` · `shadows` · `antialias` · `alpha` · `dpr` (the most device pixels per CSS pixel, default 2) · `frameloop` `'auto'` \| `'always'` \| `'demand'` · `root` (a Node of your own) · `lights` (a set made with `createLights()`) · `effects` (a lens: see below) · `quality` (a dial from `createQuality()`) · `events={ pointerEvents }` (meshes hear the pointer) · `cursor` (`false`: leave it alone) · `onCreated(api)` · `class` |
| `<Mesh>` | `geometry`: `'box'` `'sphere'` `'icosahedron'` `'octahedron'` `'plane'` `'ground'` `'cylinder'` `'cone'` `'torus'`, a triangle list, or a `Geometry`; `args` for a named one · `material`: `'standard'` (default), `'basic'`, or a material of your own, and `uniforms={ { uHeat: heat } }` for your own · `color` `emissive` `emissiveIntensity` `roughness` `metalness` `flatShading` `receiveShadow` `opacity` `side` (`'front'` `'back'` `'double'`) |
| `<Group>` | children move with it |
| `<XRHand>` | `hand`: `'left'` `'right'` · `color` · `joint` (a name from `JOINTS`: children ride on it) · `show` (false: not drawn) · `onPinch` `onRelease` · a hand the headset sees itself; asks for hand tracking |
| `<XRRoom>` | `hides` (real walls, floors, tables hide what is behind them) · `show` (a colour: draw them instead) · `opacity` · `light` (scene lights follow the room's estimated light) · `planes` `meshes` (false: leave out) · `onAdd` `onChange` `onRemove(part)` with `part.kind` `part.label` `part.node` `part.geometry` · AR: the room the headset knows; not yet tried in a real headset |
| `<XRHitTest>` | `from`: `'viewer'` (default) `'left'` `'right'` `'screen'` · `color` · `onFound` `onLost` `onSelect(e)` with `e.position` `e.quaternion` `e.matrix` `e.anchor()` · AR: children (or a ring) sit on the surface found |
| `<XRController>` | `hand`: `'left'` `'right'` `'none'` · `space`: `'grip'` (default) or `'ray'` · `ray` (a line to what it points at; a colour gives it one) · children follow the hand, drawn only in a headset (needs `<Scene xr={ immersive }>`) |
| `<Primitive object={ node }>` | a Node or a whole tree you built; its light nodes are read by the scene |
| `<Panel>` | `width` `height` (in the scene) · `pixels` (CSS width its DOM is laid out at, 480) · `resolution` · `lit` · `transparent` · `opacity` · `mode`: `'auto'` `'canvas'` `'overlay'` (state) · `onMode` · `class` `style` · children: Clarity markup, a real page: drawn into the scene with HTML-in-Canvas where the browser has it (the pointer finds it where it is drawn), else the DOM in front of the scene turned to the surface |
| `<Decal of={ node }>` | `at` `normal` `size` ([w, h, depth]) `spin` `lift` · `map` `color` `opacity` `roughness` `alphaTest`: a picture pressed onto the mesh (a ref), cut to its triangles, bent round edges, moving with it · by hand `createDecal(lights, node, o)` |
| `<Body of={ body }>` | a body of the physics kit (`@ozsarman/clarityjs/physics`) or a character: its position and quaternion are the body's own, read as each picture is drawn · children move with it; with none, a sphere, box or capsule of the body's size with the material props given (`color`, `roughness`, `castShadow` …) · a character has no turn: give it `rotation` · moving the node places the body · `bodyShape(shape)` gives the triangles |
| `<HemisphereLight>` | `color` `groundColor` `intensity` |
| `<AmbientLight>` | `color` `intensity` |
| `<DirectionalLight>` | `color` `intensity` `position` `target` `castShadow` `shadowMapSize` (1024) `shadowCameraSize` (10: half the width of the square the shadow map covers) |
| `<PointLight>` | `color` `intensity` `distance` (0: no limit) `decay` (2) · `castShadow` `shadowMapSize` (in `<Scene shadows lamps={ lampShadows }>`); eight lamps, point and spot together, or any number in `<Scene manyLamps={ manyLamps }>`; it travels with its group |
| `<SpotLight>` | a cone: all of `<PointLight>`'s, and `target` (a place in the world) · `angle` (degrees from the middle to the edge, 30) · `penumbra` (0 … 1 of it is a soft edge, 0.2) |
| `<Orbit>` | `target` `minDistance` `maxDistance` `minPolar` `maxPolar` `rotateSpeed` `zoomSpeed` `pan` `keys` `damping` (seconds to settle, 0.4) · `azimuth` `polar` `distance` (state moves the camera) · `enabled` `onChange(orbit)` `ref` |
| all of them | `name` `position` `rotation` `scale` (and `position-x`, `rotation-y`, …) `visible` `castShadow` `renderOrder` `ref` · `pickable` (`false`: the pointer passes through) · `on:click` `on:dblclick` `on:contextmenu` `on:pointerdown` `on:pointerup` `on:pointermove` `on:pointerover` `on:pointerout` |

Solid words: `geometry={ textShape('OPEN', { size: 0.4, depth: 0.1, weight: 800, bevel: 0.01, bevelSegments: 2 }) }` (any browser font, extruded; bevel cuts the edges back).

Named shapes and their `args`: `box (w, h, d)`, `sphere (radius, detail 3)`,
`icosahedron (radius, detail 0)`, `octahedron (radius)`, `plane (w, h)`, `ground (w, d)`,
`cylinder (radius, height, segments 24, top)`, `cone (radius, height, segments 24)`,
`torus (radius, tube, segments 32, sides 12)`. Add your own:
`SHAPES.star = (points) => [triangles, crease]`.

`rotation` is `[pitch, heading, roll]`, applied heading (y) first, then pitch (x), then roll (z).

`api` from `onCreated`: `canvas`, `el`, `camera`, `scene` (the root Node), `lights`, `renderer`,
`effects`, `stats`, `renders`, `invalidate()`, `render()` (a picture now), `screenshot(type, quality)`
→ a data URL, and with `events`, `pick(clientX, clientY)` → a hit or null.

A lens for `effects`: `({ renderer, scene, camera, canvas, lights, quality }) → { render(dt), setSize(w, h),
setPixelRatio?(r), dispose?() }` (it may be async). `setPixelRatio` is called before `setSize`;
sizes are CSS pixels. The vfx skill's `createLens` is a complete one.

## Nodes, geometry, materials

```js
new Node(geometry?, material?)      // .position .rotation .scale .quaternion .visible .order .layers .children .parent .world
node.add(...nodes)  node.remove(n)  node.updateWorld(parentMatrix | null)

new Geometry({ attributes: { name: { data: Float32Array, size = 3, instanced = false, dynamic = false } }, index?, count?, instances?, mode = 'triangles' | 'lines' | 'points' })
geometry.touch(name)   geometry.instances = n   geometry.dispose()

material({ vertex, fragment, uniforms = {}, defines = {}, blend = null | 'alpha' | 'add', depthTest = true, depthWrite = true, cull = 'back' | 'front' | 'none', polygonOffset = null | [factor, units], colorWrite = true })

new Texture({ width, height = width, depth = 0, data, format = 'rgba8' | 'srgb8' | 'rgba16f' | 'rgba32f' | 'r8', filter = 'linear' | 'nearest', wrap = 'clamp' | 'repeat', mipmap = false })
texture.touch()   texture.dispose()        // depth > 0: a cube of bytes (sampler3D), e.g. data from noise3D(size, seed)
```

A `mat4` attribute (`size: 16, instanced: true`) is one matrix per copy. An attribute the
geometry does not have reads as zero, except `color` / `instanceColor` (white) and a `mat4`
(identity), so one shader serves single meshes and instanced ones.

## Camera

```js
camera.perspective(fov, aspect, near, far)   camera.ortho(left, right, bottom, top, near, far)
camera.place(eye, target, up?)               camera.shift(dx, dy, dz)
camera.project(point, out?)                  // world → screen, −1 … 1
camera.ray(x, y)                             // screen (−1 … 1) → { origin, direction }
camera.toGround(x, y, height = 0, out?)      // screen → the point on the plane y = height, or null
camera.position  camera.aspect  camera.fov  camera.view  camera.projection  camera.viewProjection
```

A pointer event to −1 … 1: `x = ((e.clientX - r.left) / r.width) * 2 - 1`,
`y = -(((e.clientY - r.top) / r.height) * 2 - 1)` with `r = canvas.getBoundingClientRect()`.

## Light

```js
const lights = createLights()
lights.sky(colour, groundColour, strength)   lights.ambient(colour, strength)
lights.sun(from, colour, strength, target)   lights.point(i, position, colour, strength, reach = 0, decay = 2)   // i: 0 … 3
lights.fog(colour | null, { near, far, density })
lights.castShadows(renderer, root, { size = 1024, extent = 10, near = 0.5, far = 200, layers = CASTS, bias = 0.04 })   lights.noShadows(renderer)
lights.toScreen(on)   lights.uniforms   lights.dispose()

standard(lights, { color, emissive, emissiveIntensity, roughness = 1, metalness = 0, flatShading, receiveShadow, opacity = 1, side })   // .set({ … }) later
textured(lights, { …standard, map, normalMap, normalScale = 1, surfaceMap, emissiveMap, alphaTest = 0, transparent })                   // pictures: Textures; the geometry needs `uv`
basic(lights, { color, opacity, side, blend })     // shows its own colour whatever the light; fog still applies
depthMaterial()                                    // what a shadow pass draws everything with
LIGHTS                                             // GLSL: shade(albedo, N, P, V, roughness, metalness[, shadowed]), sunShadow(P, N), finish(colour, depth)
rgb(c) → [r, g, b] as written     linear(c) → linear light     POINT_LIGHTS = 8     LAMP_TILES = 6     CASTS = 2
lights.spot(i, position, target, colour, strength, { angle, penumbra, reach, decay })
lampShadows(lights, renderer, root, { which: [0, 2], size: 512 })   // shadows from lamps: a cone takes one tile, a lamp all round six; every lamp can have one (most = 4096: the map's side, tiles shrink to fit)
const many = manyLamps(lights, { most: 256 })                       // lamps beyond the eight, sorted into cells of the picture
many.point(i, position, colour, strength, reach, decay); many.spot(i, position, target, colour, strength, { angle, penumbra, reach })
many.update(camera)                                                  // before each picture (a <Scene manyLamps> does it); many.include(myMaterial): a shader of your own that calls shade()
physical(lights, { ...textured's, clearcoat, clearcoatRoughness, sheen, sheenRoughness,   // a coat of varnish, the sheen of cloth,
                   iridescence, iridescenceIOR, iridescenceThickness,                      // a film of colours (thickness in nm: 400),
                   anisotropy, anisotropyRotation, anisotropyMap })                        // glints drawn out one way (brushed metal); the map: rg = direction along u and v (0.5 none), b = how much
toon(lights, { color, steps: 3, rim: 0, rimWidth: 0.25 })     matcap(lights, { matcap: texture })     normalMaterial(lights)
wires(triangles | geometry, angle = 0)     // a geometry of lines: every edge, or only edges sharper than `angle` degrees
// <Mesh material={ toon } params={ { steps: 3 } } color="#f80" />: a maker of materials, and what it takes
textured(lights, { ..., occlusionMap, occlusionStrength })    new Texture({ ..., mipmap: true, anisotropy: 8 })
```

Under `<Scene>` the scene calls the `sky` / `ambient` / `sun` / `point` / `castShadows` methods
itself, from its light nodes. Call them yourself only when you render without `<Scene>`.

A light node by hand: `node.light = { kind: 'sun' | 'sky' | 'ambient' | 'point', color, intensity, … }`
with `groundColor` (sky), `target`, `castShadow`, `mapSize`, `extent` (sun), `distance`, `decay` (point).

## Shapes

All return a plain array of triangles (x, y, z, …), counter-clockwise seen from outside.

```js
box(w, h, d)   sphere(radius = 1, detail = 2)   octahedron(radius = 1)   torus(radius, tube, segments = 24, sides = 8)
cylinder(radius, height, segments = 10, { top = radius, open = false })   cone(radius, height, segments = 10)
lathe(profile /* [[radius, y], …] */, segments = 16)   plane(w, h) /* upright, faces +z */   ground(width, depth) /* y = 0, faces up */
gridLines(size = 10, divisions = 10)   // pairs of points for mode: 'lines'
translate(p, x, y, z)   scale(p, x, y = x, z = x)   rotateX(p, a)   rotateY(p, a)   rotateZ(p, a)   // change p in place and return it
normals(p, crease = 0)  // Float32Array: 0 facets; 30 … 60 rounds round things and keeps edges; 180 rounds everything
capsule(radius = 0.5, height = 1, segments = 12, rings = 4)   // on the y axis; height is the straight part
ring(inner, outer, segments = 32, sweep = 2π)   disc(radius = 1, segments = 32, sweep = 2π)   // upright, facing +z; rotateX(p, -Math.PI / 2) lays them flat
tube(pointsOrCurve, radius = 0.1 /* or (t) => number */, { segments = 64, sides = 8, closed = false, caps = true })
torusKnot(radius = 1, tube = 0.3, segments = 96, sides = 10, p = 2, q = 3)   tetrahedron(r)   icosahedron(r)   dodecahedron(r)
polygon(outline /* [[x, y], …] either way round */, holes = [])   extrude(outline, depth = 1, { holes, bevel = 0, bevelSegments = 1 })   // facing +z; the solid is centred on z = 0; bevel: edges cut back (1 segment: straight, more: rounded)
```

These newer ones are not names for `<Mesh geometry="…">`: pass the list, `<Mesh geometry={ capsule(0.4, 1.2) } crease={ 40 } />`.

## Curves

```js
catmullRom(points, { closed = false, alpha = 0.5 })   bezier(a, b, c, d?)   polyline(points, closed = false)   path(...curves)
curve.at(t)  curve.along(u) /* even speed */  curve.tangent(t)  curve.tangentAlong(u)  curve.length  curve.points(n, even = true)  curve.closed
```

Points are `[x, y, z]` or `[x, y]`. `frame((dt) => { u = (u + dt * speed / curve.length) % 1; node.position = curve.along(u) })` moves a thing at one speed.

## Lines with a width, sprites, cuts, levels of detail

```js
<Line points={ pointsOrCurveOrWires } width={ 3 } color="#ffcc00" dash={ 0.4 } gap={ 0.2 } offset closed pairs worldUnits depthTest />
createLine(lights, { points, width = 2, color, opacity, dash = 0, gap = dash, offset = 0, closed, pairs, units: 'pixels' | 'world', canvas, depthTest })
                                             // → { node, material, set(changes), dispose() }; width in CSS pixels (pass canvas) or the scene's units
<Sprite map color opacity size={ 0.6 } attenuate={ false } rotation center={ [0.5, 0] } alphaTest depthTest position />
createSprite(lights, { map, color, opacity, size = 1 /* or [w, h] */, attenuate = true, rotation = 0, center = [0.5, 0.5], alphaTest = 0, depthTest })
clip(material, planes)                       // [x, y, z, d] keeps x·px + y·py + z·pz + d ≥ 0 (world space), or { normal, point }; material.clip(planes) later
<LOD distances={ [12, 40] } slack={ 0.1 } onChange={ (level) => … }> finest child first </LOD>      levelOf(distance, distances, current, slack)
```

The GPU's own lines (`mode: 'lines'`) are one pixel wide; `<Line>` is for any width. A `<Sprite>` or a line is not found by a click (the sprites of a `<Sprites>` batch are).

## The flat world: sheets, sprites, tiles, the 2D camera

x across, y up, z for what is in front; the same `<Scene>`. Do not write a sprite batcher, a tile mesher or a
Tiled reader by hand: these are them.

```js
// a sheet: one picture cut into frames (numbers; no GPU needed)
sheet(texture, { frame: [w, h], margin, spacing, count, ppu, pivot: [0.5, 0.5], inset, clips })     // a grid, numbered across then down from 0
sheet(texture, { frames: { name: [x, y, w, h] | { x, y, w, h, pivot, duration, rotated, source: [w, h], offset: [x, y] } } })
await loadSheet(url, { frame | frames, ppu, pivot, filter: 'nearest' | 'linear' })   // a picture; or a .json from TexturePacker / Aseprite (tags become clips)
parseSheet(json, texture, options)        loadPicture(url, { filter, wrap })         // no mipmaps, 'nearest': pixel art
s.clip(name, { frames: [..] | { from, to } | 'prefix', fps = 10 | durations, loop: true | false | 'pingpong' })   // → the sheet
s.frame(which)  s.uv(which)  s.place(which, size, center)  s.frames  s.names  s.clips  s.ppu
s.player({ clip, speed, onEnd(clip), onFrame(frame, clip) })     // → { play(name, { restart, speed, from }), stop(), update(dt) → changed, frame, clip, done, playing, time }

// one sprite of a sheet (everything <Sprite map> takes, and:)
<Sprite sheet frame={ 3 | 'name' } flipX flipY flash={ 0…1 } flashColor tone upright castShadow />
<Sprite sheet play="run" speed={ 1 } paused onEnd={ (clip) => … } />      // the scene draws while a clip plays

// many sprites, one draw call; items are plain objects read before every picture
<Sprites sheet items={ list } sort={ 'y' | 'z' | 'depth' | (a, b) => n } facing={ 'eye' | 'upright' | 'flat' } alphaTest blend="add" tone flashColor castShadow on:click={ e.item, e.index } ref />
// an item: { x, y, z | position, frame | play, speed, onEnd(item), size, scale, rotation, flipX, flipY, color, opacity, flash, center, visible }
createSprites(lights, options)            // → { node, items, count, order, playing, set(changes), sync(dt, camera), itemAt(instance), dispose() }

// tiles: a tile is a frame's number + 1, 0 is empty; cell (x, y) counts from the top-left corner, rows go down, a cell is one unit
createTilemap({ sheet | sheets: [{ sheet, first }], layers: ['ground'] | { name: { solid, platform, order, opacity, tint, visible, parallax, offset, z } }, width, height, tile = 1, rows: 'down' | 'up', chunk = 32 })
map.set(layer, x, y, tile, { flipX, flipY, diagonal })  get  fill(layer, from, to, tile)  rows(layer, lines, legend)  paste(layer, numbers, across)  clear(layer)
map.look(layer, changes)  map.animate(tile, { frames, fps | durations })  map.addLayer(name, options)  map.addSheet(sheet, first)
map.cell([x, y]) → [cx, cy]   map.point(cx, cy, anchor = [0.5, 0.5])   map.at(cx, cy) → { layer, tile, id } | null   map.extent   map.up
map.solid(cx, cy)  map.ledge(cx, cy)  map.solids  map.platforms            // a `solid` layer or a number in solids blocks; ledges hold from above only
map.move([x, y], [halfW, halfH], [dx, dy]) → { position, hit: [across, up], grounded }
map.cast([x0, y0], [x1, y1]) → { cell, point, normal, distance } | null
autotile({ first | tiles: [16] | pick(mask8, mask4) }).put(map, layer, x, y, on = true)      // north 1 + east 2 + south 4 + west 8
await loadTiled(url, { tile = 1, filter })      await parseTiled(textOrObject, { pictures, tilesets, tile })      // .tmj .json .tmx (+ .tsj .tsx)
map.objects  map.object(name)  map.objectsOf(type)  map.properties  map.tiles.get(n)  map.images
<Tilemap map alphaTest tone on:click={ e.cell, e.id, e.tile, e.layer } />         map.attach(lights).node + map.update(dt, camera) by hand

// maps at a slant: diamonds (Diablo, Ultima Online) and staggered rows; what stands up is drawn by depth
createTilemap({ …, orientation: 'isometric' | 'staggered', tile: [1, 0.5], stagger: { axis: 'y', index: 'odd' }, layers: { walls: { solid: true, sorted: 'tall' | true | false } } })
map.place(gx, gy) → [x, y, z]   map.grid([x, y]) → [gx, gy]   map.depth(y) → z   map.around(x, y) → four cells   map.orientation
map.move([x, y], [halfCells, halfCells], [dx, dy]) → { position, cell, hit }        // slides along walls in the grid
map.reveal([x, y] | null, { radius = 1.5, soft = 0.5, rest = 0.15, lift = 0.5 })      <Tilemap reveal={ hero } revealRadius />
<Sprites … depth={ map } alphaTest={ 0.5 } />                                          // sprites between the map's standing tiles

// finding a way: import from '@ozsarman/clarityjs/path' (the core: no renderer)
gridPath({ from, to, blocked, cost, width, height, diagonal: false | true | 'corners', around, near, most = 20000 }) → [[x, y], …] | null
smoothPath(way, { blocked | clear })     gridSight(blocked)(a, b) → boolean
flowField({ to: [[x, y], …], blocked, cost, diagonal, width, height | reach }) → { distance(x, y), next(x, y), direction(x, y), cells }
navMesh(polygons | { positions, index }, { slope = 45 }) → { path(from, to, { radius }), at(point), clamp(point), height(point), polygons }
follower(points, { speed = 3, loop, onArrive }) → { update(dt) → position, position, heading, done, travelled, length, set(points) }

// worlds of blocks: pictures, light, land, no end (createVoxels and <Voxels> themselves are above)
createVoxels({ blocks, chunk = 16, sheet, light: true | { color, strength, dark } })
  blocks: { name: colour | { color, opacity, texture: frame | { top, side, bottom } | [top, side, bottom], light: 1…15 } }
world.lightAt(x, y, z) → { sky, lamp, level }   world.glow({ color, strength, dark })   world.batch(() => { …many set() })   world.lit
world.fillChunk(cx, cy, cz, source)   world.dropChunk(cx, cy, cz)   world.hasChunk(…)   world.chunkAt(…) → { data, count, edited }   world.generate(min, max, land)
createVoxelLand({ seed, sea = 20, base = 24, relief = 18, scale = 96, octaves = 5, peaks = 28, snow, soil = 3, beach = 2, caves = true | { size, width }, trees = 0.012, floor = 0, names })
  → { blocks, sea, height(x, z), block(x, y, z) → name | null }        // blocks: grass dirt stone sand water snow bedrock wood leaves
createVoxelStream(world, { source: land | (x, y, z) => block, radius = 6, keep, bottom = 0, top = 64, perFrame = 2, onLoad, onDrop })
  → { update(position, { all }) → columns still to come, pending, loaded, centre, edits(), restore(data), dispose() }
<Voxels world stream={ stream } around={ [x, y, z] } budget={ 6 } />
createNoise(seed) → { noise2(x, y), noise3(x, y, z), fbm2(x, y, { octaves, lacunarity, gain }), fbm3, ridged2, hash(x, y, z) }

// land from a height map
createTerrain({ heights: Float32Array | { width, height, data } | (x, z) => h, columns, rows, size = 256 | [w, d], height = 1, offset = 0, chunk = 32,
  lod: true | false | { levels: 4, distance, ratio: 2 }, layers: [{ color, map, scale, from, to, slope: [from, to], blend, slopeBlend }], splat, roughness, metalness })
await loadHeights(url, { channel: 'luma', encoding: 'gray' | 'rg16' | 'terrarium' | 'terrain-rgb', smooth: 0 })      heightsFromPixels(imageData, options)
land.heightAt(x, z)   land.normalAt(x, z)   land.slopeAt(x, z) → degrees   land.inside(x, z)   land.raycast(origin, direction, far) → { point, normal, distance } | null
land.raise(x, z, radius, amount)   land.flatten(x, z, radius, to, strength)   land.smooth(x, z, radius, strength)   land.set(column, row, height)   land.heights
land.scatter({ count, seed, area: { min: [x, z], max }, height: [lo, hi], slope: [lo, hi], spacing, scale: [0.8, 1.25], align: 0…1, turn, sink, where(x, z, h, slope) })
  → { count, positions, matrices, geometry(shape) }             // <Mesh geometry={ placed.geometry(translate(cone(1, 4, 7), 0, 2, 0)) } />
land.mesh(level = 2) → { positions, index, indices }             // navMesh(land.mesh(2)), world.body({ shape: 'mesh', ...land.mesh(1) })
land.paint(layers, splat)   land.stats → { chunks, built, triangles, levels: [n at each level] }   land.min   land.max
<Terrain terrain={ land } castShadow receiveShadow on:click={ … e.point, e.height, e.slope … } />

// smooth ground that can be dug (marching cubes)
createSmoothVoxels({ materials: { name: colour }, chunk = 16, map, mapScale = 4 })
ground.generate(min, max, (x, y, z) => density | sdfShape, material | (x, y, z, density) => name)        // density > 0: ground; hills: height(x, z) − y
ground.dig(point, radius)   ground.add(point, radius, material)   ground.paint(point, radius, material)   ground.set(x, y, z, value, material)
ground.raycast(origin, direction, far) → { point, normal, distance, local }   ground.push(position, radius) → { position, hit, normal }
ground.valueAt(x, y, z)   ground.solid(x, y, z)   ground.normalAt(x, y, z)   ground.mesh() → { positions, index, indices }   ground.save() / load(data)
<SmoothVoxels field={ ground } castShadow receiveShadow budget={ 6 } on:click={ ground.dig(e.local, 3) } />
marchCubes(size | [x, y, z], (x, y, z) => density, { iso = 0, color }) → { position, normal, index, color? } | null

// shapes from formulas (signed distances, ray marching)
sdf.sphere(r)  .box([w, h, d])  .torus(ring, tube)  .capsule(length, r)  .cylinder(r, h)  .cone(r, h)  .ellipsoid([rx, ry, rz])  .octahedron(r)  .plane(height)
sdf.union(a, b, …)   sdf.subtract(a, b, …)   sdf.intersect(a, b, …)        each: .smooth(k)
shape.at(p)  .turn(r)  .scale(s)  .round(r)  .shell(t)  .color(c)  .repeat([px, py, pz], count)  .mirror('x')  .twist(k)      // each gives a new shape; a number may be () => value
shape.distance(x, y, z)   shape.colorAt(…)   shape.normalAt(…)   shape.raycast(origin, direction, far)   shape.bounds()   shape.mesh({ bounds, cell, color })
<SDF shape={ shape } bounds={ [w, h, d] | { min, max } } color roughness metalness shade={ 1 } steps={ 96 } precision={ 0.001 } castShadow receiveShadow on:click />
createSDF(lights, { shape, bounds, … }) → { node, material, set({ … }), dispose() }

// more for splats
loadSplats(url, { max, sh: 0…3, unzstd })        // .ply (plain or packed), .spz (version 4 needs unzstd), .splat
makeSplats({ count, position, scale, rotation, color, degree: 1 | 2 | 3, sh: (i, k) => [r, g, b], shRange = 4 })
<Splats data castShadow shadowCut={ 0.35 } receiveShadow shadow={ 0.6 } />

// the camera, and far layers
<Camera2D height={ 12 } | ppu={ 16 } zoom={ 3 } pixelPerfect position follow smooth deadzone={ [w, h] } bounds={ map | { min, max } } ref />
camera2d(camera, canvas, options)         // → { position, zoom, height, moving, set, jump(x, y), moveTo(x, y), shake(amount, seconds), update(dt), toWorld(cx, cy), toScreen(x, y), view(), dispose() }
<Parallax map factor={ 0…1 | [x, y] } repeat={ 'x' | 'y' | 'both' | false } size scroll={ [x, y] } color opacity position />      // a backdrop
<Parallax factor={ 0.6 }> children </Parallax>                                                                              // children that lag
createBackdrop(lights, options)           // → { node, set, update(camera, dt), dispose() }
```

- Move game things in `frame((dt) => …)` (from `@ozsarman/clarityjs/game-loop`); keep a single sprite's place in `state` and
  a batch's items as plain objects.
- Pixel art: `loadSheet`/`loadPicture` (nearest, no mipmaps) + `<Camera2D ppu zoom pixelPerfect>`. A sheet's colours are
  shown as painted; a scene with a lens (`effects`) sends everything through the lens's curve.
- Layers and sprites that blend are drawn by `order` (tile layers 0, 1, 2 … in the order named; sprites 5; a backdrop −10):
  give a roof layer `order: 10`, or cut sprites out with `alphaTest` and place them by z.
- `map.move()` every frame with gravity in `dy` is a platformer's whole collision; `hit[0]` is a wall, `grounded` the floor.
- In Tiled, mark what blocks with a custom property `solid` (on tiles, or on a whole layer) and ledges with `platform`.
- Click-to-walk on a slanted map: `on:click` gives `e.cell`; `gridPath({ from, to: e.cell, blocked: map.solid, diagonal: true,
  near: true })`, `smoothPath`, add 0.5 to each cell for its middle, `follower(…)`; each frame `map.place(walk.position[0],
  walk.position[1])` is where to draw. Keep positions in the grid, not in the picture.
- Do not sort a slanted map's sprites by hand: `depth={ map }` and `alphaTest` put them between the walls.
- A block world with caves and torches: `createVoxels({ light: true })`; a torch is a block with `light: 14`. Keep the scene's
  `<HemisphereLight>` and `<DirectionalLight>`: the cells' light dims them where the sky does not reach. For night, turn those down.
- An endless world: `createVoxelLand({ seed })` + `createVoxelStream(world, { source: land })` + `<Voxels stream around={ at }>`;
  stand the player at `land.height(x, z) + 1` and move it with `world.move()`. Save `stream.edits()` with the seed.
- Many `world.set()` calls in one go belong in `world.batch(() => { … })` when the world keeps light.
- An open world with hills: `createTerrain()` + `<Terrain>`; keep a walker on it with `y = land.heightAt(x, z)`; trees and stones
  with `land.scatter()` and one `<Mesh geometry={ placed.geometry(shape) }>`. Layers by rule first (grass, rock on `slope: [32, 90]`,
  sand `to`, snow `from`); a `splat` picture only when the ground is painted by hand.
- A height map's first row is the far side (−z). A picture with 256 greys needs `smooth: 1` or it shows as steps.
- Which ground: blocks (`createVoxels`) for a world built of cubes; a height map (`createTerrain`) for wide open land with one
  height a place; a smooth field (`createSmoothVoxels`) for ground that is dug round, with caves and overhangs, a few hundred
  cells wide.
- An `<SDF>` is for a few shapes that melt, grow and move (a blob, a drop, a creature made of balls), not for a level: every
  pixel of its `bounds` costs a walk along a ray. For a shape that only needs to look round, `shape.mesh()` gives triangles.
- A captured scene that looks flat from every side has lost its terms: load with the default `sh` (3), not `{ sh: 0 }`.

## Copies that cannot be seen

```js
<Culling occlusion={ true } size={ 256 } only={ (node) => boolean } ref={ (h) => … } />   // in a <Scene>: h.drawn() → Promise<number>, h.count()
occluders(renderer, { size = 256 })           // → { ready, draw(root, camera, only?), dispose() }   WebGPU; inert with WebGL2
cullCopies(renderer, node, { bias = 0.0005, bounds })   // → { twin, update(camera, hides?), drawn(): Promise<number>, count(), dispose() }
```

For a mesh drawn in copies (`instanceMatrix`, `instances`). WebGPU: a compute pass leaves out copies outside the view and copies hidden
behind the scene's solid meshes; the draw reads its count from the GPU. WebGL2: outside the view only, worked out by the page.

## Glass

```js
glass(material, { ior = 1.5, thickness = 0.5, tint = '#ffffff', frost = 0, edge = 1, dispersion = 0 })   // → the material; glass(material, null): plain again; dispersion: colours part at an edge
refraction({ layers = 4 })   // a pass for createLens({ passes }), after transparency(); layers: how many panes deep glass is seen through glass (1: one bend)
```

Screen-space refraction: each pixel of a glass mesh shows the solid scene's picture from where a ray bent once into the glass and gone
`thickness` on comes out; `frost` blurs, `tint` colours, the material's own colour lies over it by its opacity (+ more at a slant).
The material's vertex shader must hand on `vW` and `vN` (all the package's do). Glass behind glass is not seen.

## A light with an area

```js
areaLight(lights, { position = [0, 3, 0], target = [0, 0, 0], up = [0, 1, 0], width = 1, height = 1, color = '#ffffff', intensity = 1, on = true })
// → { ...those, set(changes), corners() → 4 points (12 round a disc), dispose() }: a glowing rectangle that faces target and glows to that side only; at most AREA_LIGHTS (4)
// shape: 'rectangle' | 'disc' (radius) | 'tube' (length, radius: it lies along the way to target and lights all round)
<AreaLight shape position target up width height radius length color intensity on shadows={ areaShadows } mapSize />      // every prop may be state
// intensity: the light its face shows. Matte light exact (cut at the horizon); a mirror shows the rectangle; draws nothing itself
areaShadows(lights, renderer, root, { which: [panel], size = 512, layers = 2, bias = 0.03, near = 0.05, far = 40, samples = 16 })   // before drawing: soft shadows, sharp where things touch, wider with distance and the light's size (an estimate: the light sees from its middle)
```

## A reflection probe, and a video as a texture

```js
reflectionProbe(lights, { position = [0, 1, 0], size = 64, detail = 64, levels = 5, near, far, background = '#000000', intensity = 1 })
// → { position, intensity, env, capture(renderer, scene) → env, update(renderer, scene), dispose() }: capture() before drawing; canvas ≥ 6·size × 2·size pixels
// update(): the same look taken on the GPU, cheap enough for every picture (float targets needed; without them it is capture())
// several probes on the same lights: each mesh mirrors the nearest one (to the middle of its shape); all of one kind (captured, or live)
<ReflectionProbe position size detail levels near far background intensity refresh live every onCapture />   // looks before the first picture and when refresh changes; live: again every `every` pictures
videoTexture(video, { filter, wrap, onFrame(texture) })   // → Texture (+ .ready); .dispose() stops following the video
```

The probe renders six pictures of the lit scene and makes them the surroundings (as <Environment> does from a sky): ~0.1 s, not per frame.

## See-through things in any order

```js
transparency({ range = 20 })   // a pass for createLens({ passes }): put it first
```

Order-independent transparency (weighted, blended). Takes over meshes whose material has blend 'alpha' and depthTest on; the picture is
the same whatever order they are drawn in. One surface alone is unchanged; overlapping colours are mixed by nearness (not exact "over").
Additive meshes and `depthTest: false` ones are left alone. Needs float targets (else it does nothing).

## Light that bounces

```js
bounce({ radius = 1.5, strength = 1, bias = 0.05, samples = 16, scale = 0.5, most = 8, only = false })   // a pass for createLens({ passes })
lightProbes({ bounds: { min, max }, grid = [4, 2, 4], perFrame = 1, size = 16, strength = 1, reach = 100, most = 16, sky = false, only = false, further = 0 })   // further 0.5: light goes on bouncing (probes see each other's light)
// → a pass maker with .refresh() (look at every probe again with the next picture) and .probes (how many)
```

One bounce, nothing baked. `bounce()`: from the picture and its depth (what is in view lights what is beside it, same frame).
`lightProbes()`: a grid of points, `perFrame` redrawn each frame as six small pictures of the scene; lights surfaces from the eight
probes round them, also with what is out of sight; a probe behind a wall does not count. radius/strength/bias/perFrame may be
functions or signals. The light added takes the hue of the pixel, not its darkness. Order: `[lightProbes(…), bounce(), ambientOcclusion()]`.

## Virtual geometry

```js
buildClusters(source, { size = 128 })      // source: triangle list | Geometry | { position, index, normal, color } → ClusterData (plain typed arrays)
<VirtualMesh data={ data } error={ 1 } color roughness metalness material={ maker } params castShadow onCreated={ (virtual) => … } />
createVirtual(renderer, data, material, { error = 1 })   // → { node, error, triangles, clusters, update(camera), drawn(): Promise<{ triangles }>, dispose() }
cutOf(data, eye, { pixels = 1, scale, near, flat, visit })   // the clusters drawn for an eye in the mesh's own space: always one whole surface
packClusters(data, { page = 48 * 1024 }) → Uint8Array   // one file, the coarsest clusters first, in pages
await loadClusters(urlOrBytes, { fetch, parallel = 4, onPage })   // → ClusterData for <VirtualMesh>, fetched piece by piece (byte ranges) as the eye needs it; .stream: { loaded, pages, bytes, total, idle, whole() }
```

A mesh cut into clusters of ≤128 triangles with coarser clusters over them; each picture draws the clusters whose error is under
`error` pixels. WebGPU: a compute pass chooses and the draw reads its count from the GPU; WebGL2: the page chooses. Corners at one
place are welded (smooth normals, no UVs). Build once: ~1 s per 150,000 triangles.

## Math

```js
vec3.create(x, y, z)  vec3.set copy add sub addScaled(out, a, b, s) scale cross normalize(out, a)   vec3.dot(a, b)  vec3.length(a)
quat.create()  quat.fromAxisAngle(out, axis, angle)  quat.fromEulerYXZ(out, x, y, z)  quat.multiply  quat.slerp(out, a, b, t)
quat.look(out, direction, up = [0, 1, 0])    // turn a thing modelled along +z to face `direction`
mat4.create identity copy multiply invert perspective ortho compose(out, position, quaternion, scale) lookAt transformPoint(out, m, point)
```

## Renderer (when you draw yourself: a lens, a map, a feedback texture)

```js
const renderer = createRenderer(canvas, { alpha, antialias, preserveDrawingBuffer })
renderer.render(root, camera, { override?, layers = 1 })     // draw a tree
renderer.draw(geometry, material)                             // one geometry, no camera: full-screen passes
const t = renderer.target(w, h, { format = 'rgba16f', depth = false | true | 'texture' | 'shadow', samples = 0, filter, wrap })   // t.texture, t.depthTexture, t.dispose()
renderer.setTarget(t | null)   renderer.clear(r, g, b, a = 1, depth = true)   renderer.setSize(w, h)
renderer.width  renderer.height  renderer.stats  renderer.gl  renderer.dispose()
renderer.lost   renderer.onRestore(fn) → stop()   // a lost context that comes back: see below
renderer.backend ('webgl2' | 'webgpu')   renderer.flush()   renderer.floatTargets
readPixels(renderer) → { width, height, data }   await readAttribute(renderer, geometry, 'attribute')   textureSupport(renderer) → { bc, etc }
```

**Culling** (0.17). A mesh off the screen is not drawn, where its bounds can be trusted: the package's
materials, no bones, no instancing. For your own vertex shader, copies or a skinned mesh, set
`geometry.bounds = { center, radius }` to have it tested, or leave it: it is then always drawn.
`node.cull = false` always draws. **Instances** are picked one by one (`hit.instance`, `e.instance`)
when the geometry has an `instanceMatrix` attribute or a `placeCopy(i, m)`. **Animation**:
`anim.mix({ Walk: 0.3, Run: 0.7 }, { sync: true })` and `createStateMachine(anim, { states, moves, params })`.
**Shadows far away**: `<Scene shadows cascades={ cascaded }>` and `<DirectionalLight castShadow cascades={ 3 } shadowDistance={ 150 } />`.

**WebGPU** (0.16). `<Scene backend={ webgpu }>` (`import { webgpu } from '@clarity-js/gl'`) draws with
WebGPU where the browser has it and with WebGL2 where it has not; `createGPURenderer(canvas)` from
`@clarity-js/gl/webgpu` is the same renderer by hand (async; call `renderer.flush()` after a picture).
Shaders stay GLSL ES 3.00: the package translates them to WGSL. Keep to what both read: no `switch`,
no uniform blocks, no arrays of samplers. `renderer.gl` is null on WebGPU: use `readPixels()`,
`renderer.floatTargets` and `readAttribute()` in code meant for both.

**Compute** (0.16). `compute(renderer, { count, state: { position: { size: 3, data } }, uniforms, step })`:
`step` is GLSL with a `main()` run for every element; the element's values are variables under their
names, `index` and `count` are given, `at_position(j)` reads any other element. `.run()`,
`.node(geometry, material)` / `.points(material)` to draw from it, `await .read(name)`, `.write(name, data)`.

If the browser takes the WebGL context away (a sleeping tab, a driver reset) and gives it back,
the renderer puts everything on the GPU again by itself: programs and geometry as they are next
drawn, textures and targets at once, into the same objects you hold. `<Scene>` draws again. What
a target held (a feedback texture's picture) starts from nothing; `onRestore` is the place to
draw anything you had drawn only once. Types ship with the package (`index.d.ts`).

## The pieces a lens is made of

```js
createPass(fragment, uniforms, { defines, blend })   // fragment gets `in vec2 vUv`; pass.render(renderer, target | null)
createBloom(renderer, { levels = 5, threshold = 1, knee = 0.5, spread = 1 })   // .setSize(w, h)  .render(texture) → texture to add  .uniforms
createFeedback(renderer, w, h, fragment, uniforms, targetOptions)   // tPrev, uTexel given; .step()  .uniform  .texture  .clear()
createAutoScale({ fps = 45, min = 0.6, step = 0.86, settle = 1.5 })   // .tick(dt) → true when .scale dropped
noise3D(size = 32, seed = 1)   // bytes for new Texture({ width: size, depth: size, data })
GLSL.aces  GLSL.acesHill  GLSL.srgb (toSRGB)  GLSL.ign  GLSL.hash (hash12)
```

## A ready lens and its passes

```js
createLens({ bloom = 0.5, exposure = 1, threshold = 1, knee = 0.5, levels = 5, spread = 1, samples = 4, vignette = 0, grain = 0,
             tone = 'hill', passes = [] })            // for <Scene effects>; .uniforms { exposure, bloom, vignette, grain }
ambientOcclusion({ radius = 0.5, strength = 1, bias = 0.03, samples = 12, scale = 1, only = false })
depthOfField({ focus = 5, aperture = 0.015, most = 0.02, samples = 24 })   // focus: distance from the camera; the others: parts of the picture's height
outline({ of, colour = '#ffaa00', width = 2, hidden = 0.35, hiddenColour, fill = 0 })   // of: Node | Node[] | Set<Node> | signal | function
reflections({ of, strength = 1, fresnel = 0.04, roughness = 0, reach = 20, thickness = 0.4, steps = 32, fade = 0.1 })   // screen-space reflections on the named surfaces (none named: all); added; mirrors only what the picture holds
motionBlur({ strength = 1, most = 0.05, samples = 12, objects = false })   // the camera's own movement, from depth; objects: true smears things by their own movement too (one more drawing of the scene)
fxaa()
taa({ frames = 8 })                      // edges smoothed over several frames (drawn a fraction of a pixel aside, added up, following the camera); put it first
grade({ brightness = 0, contrast = 1, saturation = 1, tint = '#ffffff', lut, strength = 1 })   // lut: cubeLUT(text) | loadLUT(src) | its promise
lensPass(fragment, { uniforms, stage = 'light', depth = false, defines, update(frame) })     // reads tColor, uPixel; frame: { camera, dt, width, height, pixelRatio, depth }
LENS_DEPTH                                             // paste into a depth pass: viewZ(uv) (minus the distance), viewAt(uv)
cubeLUT(text) → Texture     loadLUT(src, { fetch }) → Promise<Texture>   // '.cube', or a strip picture (256×16, 1024×32 …)
```

Passes run in the order given: those on light (occlusion, depth of field, a `lensPass` by default) before the glow and
the film curve, those on the finished colours (`outline`, `fxaa`, `grade`, `stage: 'screen'`) after. Numbers and colours
may be signals or functions. Occlusion sees only what the picture shows.

## The pointer, picking and the orbit control

```js
// <Scene events={ pointerEvents }> … <Mesh on:click={ open(e.object.name) } on:pointerover={ … } />
// e: { type, object (the node whose handler runs), target (the mesh hit), point, normal, distance, triangle, nativeEvent, stopPropagation() }
// The nearest mesh under the pointer is the target even if it has no handlers; the event rises through its parents.
node.on = { click(e) { … } }                      // handlers on a node built by hand
node.pickable = false                             // the pointer and raycast() pass through it

const { origin, direction } = camera.ray(x, y)    // x, y: −1 … 1 on the screen
raycast(root, origin, direction, { layers = -1, far = Infinity })   // → [{ node, point, normal, distance, triangle }], nearest first
// triangles of visible meshes, skinned ones where their bones put them, only the side that is drawn; not instanced copies, lines or points

const orbit = createOrbit(camera, canvas, { target, minDistance, maxDistance, minPolar, maxPolar, rotateSpeed, zoomSpeed, pan, keys, damping, onChange })
orbit.update(dt) → still moving?   orbit.set({ azimuth, polar, distance, target }, jump = false)   orbit.azimuth .polar .distance .target .moving .enabled   orbit.dispose()

createHandle(camera, canvas, lights, { of, mode = 'move' | 'turn' | 'scale', space = 'world' | 'local', pivot = 'middle' | 'each', size = 96, snap = 0, turnSnap = 0, onStart, onChange, onEnd })
// → { node (add it), mode, space, pivot, of, snap, turnSnap, size, enabled, held, over, update() (before each picture), dispose() }
// of: a node, or a list of nodes: one handle at their middle (they turn about it and scale away from it; pivot 'each': where they stand); callbacks: (first node, all nodes)
<Handle of mode space pivot size snap turnSnap enabled onStart onChange onEnd />
drag(camera, canvas, node, { plane = 'ground' | 'view' | { normal }, snap, limit: { min, max }, onStart, onMove(position, node, e), onEnd, enabled }) → stop()
<Draggable plane snap limit enabled onStart onMove onEnd> … </Draggable>
boundsOf(node) → { min, max } | null   createAxes(lights, { size, width })   createGrid(lights, { size, divisions, color, axisColor })
createBounds(lights, nodeOrGetter, { color, width }) → { node, update(), dispose() }   createFrustum(lights, camera) → { node, update(), dispose() }
<Axes size width />   <Grid size divisions color axisColor width />   <Bounds of color width />   <Frustum camera color width />
<Bones of color width depthTest />   // a skeleton: of a loaded model, a skinned mesh, a node over them or a Skin; createBones(lights, of) → { node, bones, update(), dispose() }
<Lamps size color width sun />      // the sun, lamps, cones and area lights where they are; createLamps(lights, { size }) → { node, count, update(), dispose() }

orthographic(camera, { height = null, near, far })   // → { height, dispose() }; no height: follows the distance of an orbit or map control
<Orthographic height near far />
createWalk(camera, canvas, { speed = 4, fast = 2.5, look = 1, eye = 1.6, ground: (x, z) => y, limit: { min, max }, lock, keys, damping = 0.12, onChange })
createFly(camera, canvas, { speed = 8, … })           // moves the way it looks; Space/E up, Q/C down
walk.update(dt) → still moving?   walk.set({ position, yaw, pitch, speed, eye }, jump)   walk.position .yaw .pitch .moving .enabled
<Walk position yaw pitch speed fast look eye damping ground limit lock keys enabled ref onChange />   <Fly … />
createMap(camera, canvas, { target, minDistance = 1, maxDistance, minPolar = 0.05, maxPolar = 1.45, rotate = true, zoomSpeed, limit: { min: [x, z], max }, keys, damping = 0.25, onChange })
map.update(dt)   map.set({ azimuth, polar, distance, target }, jump)   <MapControls target azimuth polar distance … />
```

## The quality dial

```js
const quality = createQuality({ levels = {}, start, fps = 45, settle = 1.5, auto = true })   // 'low' | 'medium' | 'high', starts at the top
quality.level (a signal)   quality.names   quality.get(key)   quality.use(key) → a computed   quality.set(name)   quality.lower()   quality.raise()   quality.tick(seconds?)
// rows: low { scale 0.6, shadows false, shadowMapSize 512, effects false, steps 0.5 } · medium { 0.8, true, 1024, true, 0.75 } · high { 1, true, 2048, true, 1 }
// <Scene quality={ quality }> follows scale, shadows, shadowMapSize and effects; your own keys and levels are laid over the rows
```

A uniform may be a `{ value }` box, a signal or computed, or a function; the renderer reads it
when it draws: `uniforms: { uSteps: quality.use('steps'), uTime: () => clock.elapsed }`.

## Frames for tests

```js
readFrame(api) → { width, height, data }          // draws now; RGBA bytes, top row first
packFrame(frame) → { width, height, data: base64 } // to cross from the page to the test
// in the test: import { matchGolden, compareFrames } from '@ozsarman/clarityjs/golden'
```

## The clock (`@ozsarman/clarityjs/game-loop`)

```js
const stop = frame((dt, elapsed) => { … })    // inside a component: stops on unmount
clock.pause()  clock.resume()  clock.paused  clock.step(1 / 60)  clock.advance(seconds, dt = 1 / 60)  clock.timeScale  clock.elapsed (can be set)  clock.request()
clock.drive(source)   // frames from somewhere else (a headset): source(callback) calls callback(now) once; null: the window again.  clock.driven
```

## Why a picture was drawn (the handle from `onCreated`)

```js
api.why                             // ['mesh "ship": position', 'frame() callbacks are running']: who asked for the last picture
api.invalidate('my reason')         // ask for one, and say who asks
api.watch((f) => { … })             // every picture: { frame, time, dt, why, calls, triangles, culled }; returns stop()
```

A scene that should rest and does not: read `api.why`. The same asker in every frame is the cause
(a `frame()` callback left running, a prop bound to a signal that changes every frame, `frameloop="always"`).

## In a headset (WebXR)

```js
import { Scene, XRController, immersive } from '@clarity-js/gl'
// <Scene xr={ immersive } onCreated={ (api) => { scene = api } }> … <XRController hand="right" ray>…</XRController> </Scene>
await scene.xr.supported('immersive-vr')            // or 'immersive-ar'
scene.xr.enter('immersive-vr', { features, scale, space })   // from a click.  scene.xr.exit()
scene.xr.presenting.get()                           // a signal
scene.xr.place([x, 0, z], turn)                     // where the player stands (default: under the scene's camera).  scene.xr.origin: a Node
scene.xr.controller('right')                        // { hand, connected (signal), grip: Node, ray: Node, hit, source,
                                                    //   tracked (signal), joints, radii, joint(name): Node, pinch, pinching (signal), fist, squeezing, holding (signals), hold (mat4) }
xrTouch(scene.xr, { hands, finger = 'index-finger-tip', radius = 0.012, click = false })   // a fingertip as a pointer: meshes get onPoke / onPokeMove / onPokeEnd (and onClick with click)
xrGrab(scene.xr, node, { reach = 0.05, hands, onGrab, onMove, onDrop(node, velocity) })     // picked up by a pinch, a fist or a squeeze near it
<XRTouch hand finger radius click />   <XRGrab reach hand onGrab onMove onDrop> …meshes… </XRGrab>   closest(root, point, { reach }) → { node, point, normal, distance } | null
xrDepth(scene.xr, { hides = true, show = 0 })   // AR depth sensing: the room hides what is behind it → { active, width, height, metres(x, y), stop() }; <XRDepth hides show />
scene.xr.hitTest({ from: 'viewer' })                // AR: { node, found (signal), matrix, anchor(), stop() }
scene.xr.onSelect((event, controller) => {})        // every press; returns its undoing.  scene.xr.want('depth-sensing')
createLens({ bloom: 0.6, exposure: 1, vignette: 0, grain: 0, samples: 4, tone: 'hill' })   // a ready lens for <Scene effects>; used in VR too
```

Metres. The trigger is `on:click` on the mesh pointed at; pointing is `onPointerOver` / `onPointerOut`; the event has
`e.controller`. `frame()` callbacks run on the headset's beat. In AR the background is not drawn. A scene with `xr` is
WebGL2. A headset for tests: `installFakeXR(globalThis)` from `tests/runtime/xr-fake.js` in the framework's repository.

## Models, bones and animation

```js
const model = await loadGLTF(url | bytes | json, { lights, castShadow, receiveShadow, baseUrl, fetch, decodeImage })
model.scene            // a Node: root.add(model.scene), <Primitive object={ model.scene } />
model.nodes  model.meshes  model.materials  model.skins  model.clips  model.names  model.find(name)
model.bounds           // { min, max, center, radius } standing still: enough to place a camera
model.dispose()

const anim = createAnimator(model)                 // or createAnimator({ clips }) for clips written in code
anim.play(name, { loop = true, fade = 0.25, speed = 1, from = 0 })   anim.stop(fade)   anim.seek(t)   anim.update(dt)
anim.names  anim.current  anim.time  anim.duration  anim.playing  anim.fading  anim.speed  anim.onFinish = (name) => …
sample(track, t, out)                              // one track's value at a time

<Model src="/models/fox.glb" animation={ gait } loop speed={ 1 } fade={ 0.25 } castShadow receiveShadow onLoad={ (model, animator) => … } />

new Skin(joints /* Nodes */, inverse /* 16 numbers a joint, or null */)   // node.skin = skin
// the geometry says which bones move each corner: skinIndex and skinWeight, four numbers each
SKIN                                               // GLSL for your own vertex shader: `mat4 m = skinned(modelMatrix);`
```

A clip is `{ name, duration, tracks: [{ node, path: 'position' | 'quaternion' | 'scale', times, values, mode: 'LINEAR' | 'STEP' | 'CUBICSPLINE', size }] }`.
`standard()`, `basic()`, `textured()` and the shadow pass all move with bones; a mesh with no
skin costs nothing. Read from glTF: meshes, the node tree, metallic-roughness materials and
their pictures, skins, morph targets (`model.morphs`, `model.morph(name, value)`), the cameras
and lights in the file (`model.cameras`, `model.lights`: data with their nodes), animations of
position / rotation / scale / morph weights; models packed by meshoptimizer (gltfpack), with
`KHR_mesh_quantization` and `KHR_texture_transform`; the numbers of clear coat, sheen,
iridescence and anisotropy (as `physical()`), transmission with ior and volume (as glass: add
the `refraction()` pass to see it bent), and `EXT_mesh_gpu_instancing`; meshes packed by Draco
(`KHR_draco_mesh_compression`: nothing to set up). Pictures in KTX2 files (`KHR_texture_basisu`): call `useKTX2()` once
before loading; both kinds of Basis picture (UASTC, ETC1S) are read.

KTX2 pictures:

```js
await loadKTX2(source, { renderer, filter = 'linear', wrap = 'repeat', anisotropy = 1, srgb, pixels = false, fetch })   // → Texture (+ .orientation)
parseKTX2(bytes) → { width, height, format, kind, srgb, basis, supercompression, orientation, keys, levels: [{ offset, length, size, width, height }], … }
await readKTX2(bytes) → the same, and data: [level bytes, largest first]
await openKTX2(bytes, { renderer, srgb, rgba, pixels }) → { width, height, format, data, srgb, mipmap, packed, orientation }
useKTX2()                                // once: loadGLTF() and <Model> then read KTX2 pictures (KHR_texture_basisu)
decodeUASTC(blocks, width, height) → RGBA8 (+ .bad)   // UASTC blocks (16 bytes for 4 × 4 pixels) to pixels
packUASTC(blocks, width, height) → ASTC 4 × 4 blocks  // the same picture as a GPU that reads ASTC takes it
bc7UASTC(blocks, width, height) → BC7 blocks          // for a GPU that reads BC7 and not ASTC (desktops); near, not exact
decodeETC1S(books, colour, second, width, height, { as = 'alpha' }) → RGBA8   // an ETC1S picture's slices; books: { endpointCount, selectorCount, endpoints, selectors, tables }
packETC1S(books, colour, width, height, alpha?) → ETC1 blocks (8 bytes a block; with alpha ETC2 RGBA, 16)   // the same colours as a GPU that reads ETC2 takes them; alpha near
bcETC1S(books, colour, width, height, alpha?) → BC1 blocks (8 bytes a block; with alpha BC3, 16)            // for a GPU that reads BC and not ETC2 (desktops); near, not exact
unzstd(bytes, { size }) → Uint8Array     // Zstandard, opened (no dictionaries)
```
Read: plain 8-bit and float formats (R11G11B10 and RGB9E5 too); BC1 / BC3 / BC4 / BC5 / BC6H / BC7 / ETC2 / ASTC of every block size where the GPU reads them; UASTC and
ETC1S / BasisLZ (opened to pixels; with their levels in the file they stay packed where the named
renderer's GPU reads the kind: UASTC as ASTC, or as the nearest BC7 blocks where only BC7 is read; ETC1S as ETC2 (with alpha too), or as the nearest BC1 / BC3 blocks where BC is read and ETC2 is not; `pixels: true` opens them, exactly); levels plain, Zstandard or zlib. Not
read: BC4, BC5, ASTC in other block sizes, cube maps, texture video.

Other formats give the same kind of model:

```js
await loadOBJ(source, { lights, mtl, baseUrl, fetch, decodeImage, anisotropy, castShadow, receiveShadow, bumpIsNormal, up, material })   // + model.missing
await loadSTL(source, { lights, color = '#ffffff', roughness = 0.6, metalness = 0, smooth = 0, up = 'y', material, castShadow, receiveShadow })
await loadPLY(source, { lights, color, roughness, metalness, up, material, pointSize = 2, castShadow, receiveShadow })   // no faces: a cloud of points
await loadDRC(source, { …as loadPLY })   // a Draco file (.drc) on its own: a mesh, or a point cloud told in order (k-d tree clouds: refused by name)
parseOBJ(text, { curveSteps }) → { meshes: [{ name, object, group, material, position, normal, uv, color }], lines: [{ name, object, group, material, position }], libraries }   // lines: `l` and free curves (bezier, bspline, cardinal; rat), as pairs of ends
parseMTL(text) → { name: { color, emissive, roughness, metalness, opacity, map, emissiveMap, normalMap, bump, clamp } }
parseSTL(bytes | text) → { name, triangles, position, normal, color }
parsePLY(bytes | text) → { vertices, faces, position, normal, uv, color, index, comments, elements }
pointsMaterial(lights, { color, size })   // for a Geometry with mode: 'points'
```
source: a URL, bytes, or the file's text. up: 'z' stands up a file whose z is up.
