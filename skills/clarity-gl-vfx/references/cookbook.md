# Effects cookbook

Settings that are known to look right, taken from Storm in a Tea Glass
(`website/demos-src/src/teastorm/weather.js`). There the thing you look at (a tea glass) is one
unit tall and the camera stands about four units away. For a scene `k` times larger, multiply
positions, velocities, sizes and gravity by `k`; lives, rates per second and colours stay.

`rnd()` is a random number 0 … 1. Colours are linear `[r, g, b, a]`. A rate is particles a second:
emit with an accumulator (`acc += rate * dt; while (acc >= 1) { acc -= 1; emit() }`).

## Pools

| What | `createParticles` options |
|---|---|
| steam | `{ max: 110, look: 'puff', sort: true, fade: [0.25, 0.65], key: [0.85, 0.74, 0.6], ambient: [0.1, 0.09, 0.1], shape: [1.7, 0.95, 1.1] }` |
| storm cloud | `{ max: 70, look: 'puff', sort: true, fade: [0.3, 0.35], key: [0.42, 0.44, 0.5], ambient: [0.1, 0.11, 0.15], shape: [1.5, 0.75, 0.5] }` |
| cold mist on the ground | `{ max: 60, look: 'puff', sort: true, fade: [0.35, 0.5], key: [0.4, 0.5, 0.62], ambient: [0.16, 0.2, 0.26], shape: [1.3, 0.8, 0.4] }` |
| smoke over fire | `{ max: 60, look: 'puff', sort: true, fade: [0.25, 0.6], key: [0.5, 0.3, 0.16], ambient: [0.08, 0.06, 0.05], shape: [1.9, 0.9, 1.4] }` |
| rain | `{ max: 420, look: 'streak', fade: [0.05, 0.05], stretch: 0.03 }` |
| splashes, spray, chips | `{ max: 260, look: 'streak', fade: [0.02, 0.5], stretch: 0.025 }` |
| sparks and embers | `{ max: 320, look: 'streak', blend: 'add', fade: [0.02, 0.6], stretch: 0.035 }` |
| snow | `{ max: 520, look: 'glow', fade: [0.1, 0.1] }` |

`key` and `ambient` are how a puff is lit: set `key` to your scene's main light (colour ×
strength) and `ambient` to its shadows, and `keyDir` to the direction towards that light. A puff
lit like the room belongs in the room; a white puff in a dark room is a sticker.
`shape: [grain, ragged, churn]`: steam is ragged and churns (1.7, 0.95, 1.1), a cloud is rounder
and slow (1.5, 0.75, 0.5).

## Emitters

| What | Rate | `emit({ … })` |
|---|---|---|
| steam off a hot surface | 16 | `position` on the surface · `velocity: [x * 0.25, 0.2 + rnd() * 0.22, z * 0.25]` · `life: 2.2 + rnd() * 1.4` · `size: [0.035, 0.17 + rnd() * 0.09]` · `color: [1, 1, 1, 0.1 + 0.06 * rnd()]` → `colorEnd: [1, 1, 1, 0]` · `drag: 0.5` · `gravity: -0.05` · `spin: ±0.4` |
| a cloud that stays | 9, and 30 while it has fewer than 20 puffs | `velocity`: a slow turn · `life: 5 + rnd() * 3` · `size: [0.17 … 0.25, 0.27 … 0.37]` · `color: [0.3, 0.33, 0.42, 0.5]` × a random darkness 0.5 … 1 · `spin: ±0.08` |
| rain | 330 | `position` under the cloud · `velocity: [0.12, -(3.4 + rnd() * 0.9), 0.04]` · `life`: the height it falls ÷ its speed, so it ends where it lands · `size: 0.0045` · `color: [0.75, 0.84, 1, 0.42]` |
| a splash where a drop lands | 7 at once | `velocity`: out 0.15 … 0.65, up 0.7 … 1.8 · `life: 0.3 + rnd() * 0.3` · `size: 0.007 + rnd() * 0.005` · `gravity: 5.5` · the colour of the liquid, alpha 0.75 |
| sparks from an impact | 46 at once | `velocity`: out 0.5 … 2.7 all round, up −0.4 … 2 · `life: 0.2 + rnd() * 0.45` · `size: 0.006 + rnd() * 0.006` · `color: [5, 7, 14, 1]` → `[1.5, 2.5, 8, 1]` (electric) or `[9, 4, 0.8, 1]` → `[3, 0.4, 0.05, 0]` (hot metal) · `gravity: 3.2` · `drag: 2.4` |
| embers rising from fire | 34 | `velocity: [±0.15, 0.5 + rnd() * 0.9, ±0.15]` · `life: 0.7 + rnd() * 1.1` · `size: 0.004 + rnd() * 0.005` · `color: [7, 2.6, 0.5, 1]` → `[2, 0.25, 0.02, 1]` · `gravity: -0.35` · `drag: 0.8` |
| smoke above a flame | 7 | `velocity: [x * 0.4, 0.3 + rnd() * 0.2, z * 0.4]` · `life: 2.4 + rnd() * 1.2` · `size: [0.06, 0.26 + rnd() * 0.1]` · `color: [0.2, 0.15, 0.12, 0.3]` → `[0.12, 0.1, 0.1, 0]` · `drag: 0.4` · `gravity: -0.05` · `spin: ±0.3` |
| snow | 85 | `position` anywhere above · `velocity: [±0.06, -(0.3 + rnd() * 0.2), ±0.06]` · `life: 7` · `size: 0.006 + rnd() * 0.007` · `color: [0.92, 0.96, 1, 0.9]` · `drag: 0.2` |
| mist creeping outward | 7 | `position` near the ground · `velocity`: outward at 0.09 · `life: 4.5 + rnd() * 2` · `size: [0.1, 0.34]` · `color: [0.8, 0.88, 1, 0.11]` → alpha 0 · `drag: 0.25` |

Things that make particles belong:

- **They end where they land.** Give rain a `life` of exactly its fall, or end a particle early
  by setting `state.age[i] = state.life[i]` when it reaches the ground (snow that lies).
- **The air moves them.** A `force(i, s, dt)` that adds a little of a shared wind or a turn round
  an axis to `s.v` makes eight pools read as one weather.
- **They are lit by events.** `pool.uniforms.uFlash.value = [x, y, z, reach]` and `uFlashColor`
  light every puff near a point: lightning inside a cloud, an explosion in smoke.

## Lightning

`createBolts({ max: 420, color: [3, 5.5, 15], core: [20, 22, 28], width: 0.034 })`, then per strike
`bolts.strike(from, to, { random, branches: 3, jag: 0.2, detail: 5, life: 0.42, fork: 0.5 })`.
Start it **inside** the cloud, not at its edge. Half the time add a second, weaker bolt that goes
sideways through the cloud (`{ branches: 1, detail: 4, life: 0.22, power: 0.5, width: 0.7 }`).
Then: 46 sparks where it lands, a puff of steam if it hit water, `shake.add(0.55)`,
`stop.hold(0.05)`, `lens.look.flash = [0.012, 0.018, 0.035] × bolts.flash`,
`lens.look.aberration = jolt.value * 0.14`, a ripple (`pond.drop(u, v, 0.07, -0.5)`), and the
world's materials lit from the bolt's midpoint by `bolts.flash`. Warm colours for fire-lightning:
`color: [14, 5, 1]`, `core: [26, 20, 12]`.

## Fire

`createFlames({ max: 9, speed: 1.25, spirit: 0.6 })` (`spirit` 0 for wood and candles: all
orange; 0.6 for alcohol and gas: a blue foot). Nine tongues: one in the middle (0.105 wide, 0.52
tall), three on a ring of 0.09, five on a ring of 0.17, each `height × (0.85 + 0.15 × sin(t × (5 + i) + i × 2.1))`.
`uLook.value[2]` (power) 0.6 at rest. Add embers and smoke from the table above, a warm light
`[3.4, 1.35, 0.32] × (0.8 + 0.2 × sin(t × 11.3) × sin(t × 7.1 + 1.3))`, and heat haze:
`lens.look.heat = [screenX, screenY, 0.2, 1]` at the point `camera.project()` gives for a spot
just above the flames.

## Water

`createRipples(renderer, { size: 96, round: true, speed: 0.48, damping: 0.992 })`, stepped three
times a frame. A raindrop: `drop(u, v, 0.03, -0.1)`. A tap or a sugar cube: `drop(u, v, 0.05, -0.42)`.
A wake behind something moving: a small drop (`0.06, 0.06`) every half unit it travels.
Ice: `pond.damping = 0.85` (waves die at once). In the surface shader:
`vec2 s = waterSlope(tWater, uv, uWaterTexel) * k; vec3 N = normalize(vec3(-s.x, 1.0, -s.y));`
with `k` chosen so the steepest ripple tilts the normal about 30°.

## The eight weathers, as layers

| Weather | At rest | Stirred |
|---|---|---|
| calm | steam (puffs), slow ripples from drops, warm key light | a whirlpool: the surface sinks in the vertex shader, steam is carried round by a `force` |
| storm | a cloud of 20–70 dark puffs, rain streaks, splashes, bolts every few seconds, the lamp dimmed 60 %, blue shadows in the grade | a waterspout: a twisted additive tube from tea to cloud, spray thrown off its foot, mist drawn up |
| frost | snow (glow), mist creeping over the table, frost patterns in the glass shader (noise + voronoi cracks), a cooler grade | a blizzard: a `force` puts every flake on its own ring and height round the glass |
| fire | nine flames, embers, smoke, a flickering light, heat haze | a fire whirl: the flames lean into one column, a second twisted tube with the `FIRE` ramp, more embers |

Each row is five to eight cheap layers. None of them alone looks like the weather; together,
moving at different speeds, they do.
