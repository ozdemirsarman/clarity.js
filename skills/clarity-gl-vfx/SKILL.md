---
name: clarity-gl-vfx
description: Build visual effects with Clarity.js's own renderer, @clarity-js/gl - particles (smoke, steam, rain, snow, sparks, embers, dust), lightning and energy bolts, fire and flames, water ripples and wakes, bloom and a graded HDR lens, heat haze, screen shake, flashes, hit-stop. Use when something in a Clarity.js 3D scene should burn, spark, splash, glow, explode, strike or otherwise feel alive, or when an effect looks flat.
---

# clarity-gl-vfx: effects that feel like something happened

The recipes in `recipes/` are complete modules that import only `@clarity-js/gl`. Copy the ones
you need next to your code. Every one is used, unchanged, by Storm in a Tea Glass
(`website/demos-src/src/teastorm/`), which is the worked example for this skill.

| Recipe | Makes | One-line use |
|---|---|---|
| `recipes/lens.js` | the HDR lens: bloom, tone mapping, grade, vignette, grain, flash, chromatic aberration, heat haze | `<Scene effects={ createLens() } />` |
| `recipes/particles.js` | a pool of particles in one draw call; looks `puff`, `glow`, `streak` | `p.emit({ position, velocity, life, size, color })` |
| `recipes/bolt.js` | lightning between two points, with forks, flicker and a `flash` to drive lights | `bolts.strike(from, to)` |
| `recipes/flame.js` | procedural flames on upright cards, no texture | `fire.set(0, { position, width, height })` |
| `recipes/ripples.js` | water that remembers: drops, wakes, waves that bounce (a feedback texture) | `pond.drop(u, v, radius, strength)` |
| `recipes/juice.js` | timing: `damp`, `spring`, `createPulse`, `createShake`, `createHitStop` | `shake.add(0.6); stop.hold(0.07)` |

## Start with the lens

Effects are light, and light brighter than white only looks bright if something blooms it.
Without a lens a spark is a flat orange dot. So the first step of any effect is:

```js
import { createLens } from './recipes/lens.js'
const lens = createLens({ quality: 'high', background: [0.01, 0.012, 0.02] })   // linear colour
lens.look.bloom = 0.6; lens.look.vignette = 0.6
```
```clarity
<Scene effects={ lens } … />
```

Under a lens every material stays linear (HDR) and the lens tone-maps once. `lens.look` is read
every frame: `exposure`, `bloom`, `vignette`, `grain`, `saturation`, `contrast`, `shadows` and
`lights` (two tints: the grade), `flash` (light over the whole picture), `aberration` (a blow),
`heat: [x, y, radius, strength]` (hot air at a point of the screen, 0 … 1).
`lens.before = ({ renderer, scene, camera, dt }) => …` runs each frame before the scene is drawn,
with the renderer: the place for feedback steps (`pond.step()`). It lowers its own resolution on
slow devices.

How bright is bright (linear, with `threshold: 1`): a lit white wall 0.7 · a lamp you look at
3–6 · embers 2–4 · a flame's core 6 · a spark 8–15 · lightning's core 20. Colour survives bloom
only if one channel stays well below the others: `[8, 3, 0.4]` blooms orange, `[8, 8, 8]` white.

## An effect is layers and time, not one sprite

Before writing any code, list the layers. A lightning strike in the tea glass is eight things:

| Layer | What | Recipe |
|---|---|---|
| the thing itself | a forked bolt, the leader running down in 1/30 s | `bolt.js` |
| light on the world | a flash that lights the scene from where the bolt is | your materials read `bolts.flash` |
| light in the lens | a faint whole-screen flash, a beat of aberration | `lens.look.flash`, `lens.look.aberration` |
| debris | sparks where it lands, a splash | `particles.js` (`streak`, additive) |
| a mark left behind | rings spreading on the water | `ripples.js` |
| camera | a short shake | `createShake` |
| time | three frames of hit-stop | `createHitStop` |
| sound | a crack at once, a rumble after | the game skill's `sfx.js` |

And every effect has three beats: **anticipation** (charge builds, the cloud darkens: a tenth
of a second to a second), **the hit** (one to three frames, the brightest and fastest moment),
**the aftermath** (smoke, ripples, embers, an afterglow: several times longer than the hit).
An effect that looks flat is almost always missing the first or the last, not the middle.

Rules of thumb:

- **Fast in, slow out.** Things appear in 1–3 frames and leave over 0.3–2 s.
- **Size and brightness vary** by ±30–50 % between particles. Uniform particles read as a pattern.
- **Additive for light, alpha for matter.** Fire, sparks, magic: `blend: 'add'`. Smoke, dust,
  rain, snow: `blend: 'alpha'` (with `sort: true` when puffs overlap).
- **Something in the scene must answer.** A fire that lights nothing looks pasted on: drive a
  `<PointLight>` (or a uniform your materials read) from the effect, with a flicker.
- **Seed the randomness** that decides what happens (the game skill's `random.js`); use
  `Math.random()` only for looks.

## Particles

```js
import { createParticles } from './recipes/particles.js'
const sparks = createParticles({ max: 300, look: 'streak', blend: 'add', stretch: 0.04 })
const smoke = createParticles({ max: 120, look: 'puff', blend: 'alpha', sort: true, key: [1.2, 1.0, 0.8], ambient: [0.25, 0.25, 0.3] })
world.add(smoke.node, sparks.node)

function burst(at) {
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * 6.283, up = 1 + Math.random() * 3, out = 0.5 + Math.random() * 2
    sparks.emit({ position: at, velocity: [Math.cos(a) * out, up, Math.sin(a) * out], life: 0.3 + Math.random() * 0.5,
      size: [0.012, 0.004], color: [9, 4, 0.8, 1], colorEnd: [3, 0.4, 0.05, 0], gravity: 6, drag: 1.5 })
  }
}
frame((dt) => { sparks.update(dt); smoke.update(dt, scene.camera) })     // the camera only for `sort`
```

`emit` takes `position`, `velocity`, `life` (seconds), `size` (a number or `[birth, death]`),
`color` and `colorEnd` (`[r, g, b, a]`, linear), `rotation`, `spin`, `drag`, `gravity` (negative
rises). Options: `max`, `look`, `blend`, `sort`, `order`, `fade: [in, out]`, `stretch` (streaks),
`key` / `ambient` / `keyDir` / `shape` (how puffs are lit and how ragged they are),
`force(i, state, dt)` (your own wind or orbit, per particle), `screen: true` when there is no lens.
`particles.uniforms.uFlash` / `uFlashColor` light puffs from a point: lightning inside a cloud.

Emit a steady stream with an accumulator, so the rate does not depend on the frame rate:
`acc += rate * dt; while (acc >= 1) { acc -= 1; emit(…) }`.

Settings for rain, snow, smoke, steam, sparks, embers, dust, splashes, mist and magic are in
`references/cookbook.md`.

## Lightning, fire, water

```js
import { createBolts } from './recipes/bolt.js'
const bolts = createBolts({ max: 400, color: [3, 5, 14], core: [18, 20, 26], width: 0.03 })
world.add(bolts.node)
bolts.strike([0, 3, 0], [0.2, 0, 0.1], { random: rand, branches: 3, jag: 0.22 })
frame((dt) => { bolts.update(dt); U.uFlash.value[3] = bolts.flash })       // 0 … about 1: light the world with it
```
`makeBolt(from, to, random, { jag, detail, branches, fork })` is the shape alone (8 numbers a
piece): use it for cracks, roots, veins and rivers too.

```js
import { createFlames } from './recipes/flame.js'
const fire = createFlames({ max: 8 })
world.add(fire.node)
for (let i = 0; i < 5; i++) fire.set(i, { position: [Math.cos(i * 1.26) * 0.1, 0, Math.sin(i * 1.26) * 0.1], width: 0.16, height: 0.5 + 0.3 * (i % 2), seed: i })
fire.count = 5
frame((dt) => fire.update(dt))                    // fire.uniforms.uLook.value = [speed, spirit, power]
```
A fire is three to seven tongues of different heights, embers (`glow`, additive, rising), smoke
above (`puff`), a flickering light, and heat haze from the lens.

```js
import { createRipples, WATER } from './recipes/ripples.js'
lens.before = ({ renderer }) => {
  pond ??= createRipples(renderer, { size: 128, round: true })
  pond.step(); U.tWater.value = pond.uniform.value
}
pond?.drop(0.5, 0.5, 0.04, -0.5)                  // u, v across the surface, radius, strength (negative pushes down)
```
In the surface's shader paste `${WATER}` and read `waterHeight(tWater, uv)`,
`waterSlope(tWater, uv, uWaterTexel)`, `waterFoam(tWater, uv)`. Move the vertices by the height
and tilt the normal by the slope: the reflection does the rest. `pond.alive` is false on a device
that cannot draw into float textures (the pond stays flat).

## Juice

```js
import { damp, createShake, createPulse, createHitStop } from './recipes/juice.js'
const shake = createShake({ amount: 0.07 }), jolt = createPulse({ decay: 0.18 }), stop = createHitStop()
// on impact
shake.add(0.55); jolt.fire(1); stop.hold(0.05)
// every frame
sim.step(dt * stop.update(dt))                    // the world holds its breath; effects keep the plain dt
jolt.update(dt); lens.look.aberration = jolt.value * 0.14
shake.update(dt); shake.apply(camera, eye, target)        // in place of camera.place(eye, target)
x = damp(x, goal, 6, dt)                          // anything that should follow smoothly, at any frame rate
```
Shake is trauma squared: 0.2 a knock, 0.6 a blast. More than about 0.1 world units of `amount`
at a normal camera distance is too much on a phone. Respect `prefers-reduced-motion`: scale
shake and flash to zero when it is set.

## Draw order

Blended things are not sorted for you. A scheme that works: solid 0 · far side of glass 1 ·
water and liquids 2–5 · flames 9 · bolts 10 · smoke and mist 12–20 · near side of glass 40.
Set `node.order` (every recipe takes `order`).

## Budgets (a phone, 60 frames a second)

About 2 000 live particles in total, 500 bolt pieces, 16 flames, one ripple texture of 96–128
pixels stepped two or three times a frame, one lens. Smoke that fills the screen is the expensive
one: a few big puffs beat many small ones. Check `api.stats` and the polish skill's capture script.

## Reference

`references/cookbook.md`: tested settings for common particles, and how the eight weathers of
Storm in a Tea Glass are layered.
