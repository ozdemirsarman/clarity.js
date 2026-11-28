# Shader patterns

Each pattern says what it is for, shows the lines that matter, and points at a file where it
runs. `recipes/surfaces.js` has four of them as finished materials (`glassPair`, `liquid`,
`forceField`, `dissolving`) and the studio that lights them (`createStudio`, `STUDIO`).

## A studio as a function

Instead of an environment map, write the room: `studio(d)` returns what a mirror sees in
direction `d`. Soft boxes are rectangles of light around a direction; every shiny material calls
the same function, so reflections agree and a light is moved by changing one uniform.

```glsl
float softBox(vec3 d, vec3 n, float halfWidth, float halfHeight) {      // n: towards the lamp
  float w = dot(d, n);
  if (w <= 0.0) return 0.0;
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), n)), u = cross(n, r);
  vec2 p = vec2(dot(d, r), dot(d, u)) / w;
  return smoothstep(halfWidth, halfWidth * 0.35, abs(p.x)) * smoothstep(halfHeight, halfHeight * 0.6, abs(p.y));
}
vec3 studio(vec3 d) {
  vec3 c = uAmbient * (0.5 + 1.1 * smoothstep(-0.3, 0.9, d.y));
  c += softBox(d, uKeyDir, 0.15, 0.5) * uKey * 5.0;       // the lamp itself is far brighter than what it lights
  c += softBox(d, uFillDir, 0.1, 0.36) * uFill * 3.5;
  return c;
}
// use:  c += studio(reflect(-V, N)) * fresnel(N, V, 0.04);
```

Tall narrow boxes at eye height (`halfWidth 0.05, halfHeight 1.0`) give the long streaks down a
bottle or a glass. A dim gradient for the floor stops undersides going black.
Runs in: `recipes/surfaces.js` (`STUDIO`), `website/demos-src/src/teastorm/glsl.js` (`ROOM`).

## A glass shell

Glass is almost nothing face-on and a mirror at its edge: reflection × Fresnel, alpha from
Fresnel. Draw a hollow thing twice from one geometry (far wall, contents, near wall).

```glsl
float F = fresnel(N, V, 0.04);
o = vec4(studio(reflect(-V, N)), clamp(F * 1.15 + 0.015, 0.0, 1.0) * uSide);    // uSide: 1 near wall, 0.45 far wall
```
```js
const [far, near] = glassPair(geometry, studio)     // cull 'front' at order 1, cull 'back' at order 40
```
A thick rim or foot gathers light: add a little key colour and alpha where the local height is
near the lip. Frost, dirt and condensation are a noise mask that raises alpha and swaps in a
matte white.

## Light through a coloured liquid

The colour of tea, wine or sea water is not a colour: it is how fast each of red, green and blue
dies with distance (Beer's law). Thin liquid is pale and yellow-ish, deep liquid dark and red.

```glsl
float chord = 2.0 * length(vW.xz - uCentre.xz) * clamp(dot(N, V), 0.0, 1.0);   // how much liquid the eye looks through
vec3 through = exp(-uAbsorb * chord);                                             // tea: uAbsorb = vec3(2.3, 9.0, 22.0)
vec3 c = lightFromBehind * through;
```
Light it from **behind**: a liquid lit from the front is mud. Multiply `chord` by a slow noise
(`0.82 + 0.36 * fbm(…)`) and it swirls. Runs in: `liquid()`, and `BODY_F` in the tea glass.

## A surface that moves, with normals that follow

Move the vertex by a height, then find the normal from the heights next to it.

```glsl
float height(vec2 p) { return 0.08 * sin(p.x * 3.0 + uTime) * cos(p.y * 2.3 - uTime * 0.7); }
// vertex
vec3 p = position; p.y += height(p.xz);
float e = 0.02;
vec3 n = normalize(vec3(height(p.xz - vec2(e, 0.0)) - height(p.xz + vec2(e, 0.0)), 2.0 * e, height(p.xz - vec2(0.0, e)) - height(p.xz + vec2(0.0, e))));
```
With a ripple texture the two differences are `waterSlope()` (the vfx skill's `ripples.js`).
Compute the normal in the fragment shader when the waves are finer than the mesh. The mesh needs
enough vertices to bend: the models skill's `disc(rings, segments)`.

## A dissolve (and its opposite: frost, rust, growth)

One noise value per point, one threshold that moves. Where noise < threshold the surface is gone
(`discard`); in a thin band above the threshold it glows.

```glsl
float n = fbm(vL * 3.0);                                   // vL: local position, so the pattern travels with the thing
if (dissolve(n, uAmount, 0.06) < 0.5) discard;
c += fire(0.35 + 0.65 * burn(n, uAmount, 0.06)) * burn(n, uAmount, 0.06);
```
Mix the noise with height (`mix(n, vL.y * 0.5 + 0.5, 0.7)`) and it climbs or drains instead of
going all over at once. The same mask blended instead of discarded is frost creeping over glass.

## A force field

Additive, both faces (`cull: 'none'`, `depthWrite: false`): a rim (`pow(1 - |N·V|, 2.5)`), a
pattern (voronoi cell walls laid on from three sides), and rings that run outward from where it
was hit: `exp(-(distance(P, hit) - age * speed)² * 30) * exp(-age * 2.5)`.
Runs in: `forceField()`; call `material.hit(point)` and `material.update(dt)`.

## Wood, stone, cloth: patterns from stretched noise

Wood is noise stretched along the grain and pulled about by more noise:

```glsl
vec2 g = vW.xz * vec2(1.3, 9.0);
float grain = fbm(g + fbm(g * 0.6) * 2.4), pores = vnoise(vW.xz * vec2(18.0, 160.0));
vec3 wood = mix(vec3(0.085, 0.036, 0.014), vec3(0.23, 0.105, 0.04), grain) * (0.82 + 0.25 * pores);
```
Marble: `sin(p.x * 4.0 + fbm(p) * 6.0)`. Brushed metal: noise stretched 1 : 80 along the brush,
used to wobble the normal before `reflect`. Cobbles and scales: `voronoi(p).y` (the distance to
the cell wall) for the gaps, `voronoi(p).x` for a dome on each cell.
Runs in: `SOLID_F` in the tea glass (table, saucer, spoon, sugar from one shader with `defines`).

## A contact shadow without a shadow map

Under one object on a table, a soft dark ellipse pushed away from the key light is enough:

```glsl
float standShadow(vec2 p, float size) {
  vec2 c = -uKeyDir.xz / uKeyDir.y * 0.42;                // where the shadow's middle falls
  vec2 q = p - c; q = vec2(dot(q, normalize(c)), dot(q, vec2(-c.y, c.x) / length(c)));
  return 1.0 - 0.8 * exp(-dot(q / vec2(size * 1.9, size), q / vec2(size * 1.9, size)));
}
```

## Many copies, each a little different

In an instanced vertex shader the copy's own place is `instanceMatrix[3].xyz`: hash it for a
random number per copy (phase of a sway, a tint, a size) without any extra attribute.

```glsl
float own = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
p.x += sin(uTime * 1.3 + own * 6.28) * 0.08 * position.y * position.y;      // sway more at the tip, none at the foot
```
