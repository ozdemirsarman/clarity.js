---
name: clarity-gl-game
description: Structure a small 3D game or interactive toy in Clarity.js with its own renderer, @clarity-js/gl - a pure simulation, a picture layer, a .clarity page with HUD and controls, the frame clock, pointer and touch input, seeded randomness, Web Audio sound with no files, the AI contract (ai:readable, ai:actionable) so agents can play, and deterministic tests. Use when building anything in Clarity.js with rules, input, score, sound or an agent, not just a scene to look at.
---

# clarity-gl-game: rules, input, sound, agents, tests

A Clarity game is three layers that only talk downward. Keep them in three places and everything
else in this skill follows: the game can run without a screen, be replayed, be tested in
milliseconds, and be played by an agent through the same door as a person.

```
Game.clarity      the page: state for the HUD, buttons, the AI contract, frame(). Knows the other two.
game/engine.js    the picture: nodes, materials, effects, camera. Reads the sim. No DOM.
game/sim.js       the rules: plain numbers and arrays. No DOM, no renderer, no Math.random, no clock.
```

Worked example: `website/demos-src/src/TeaStorm.clarity` and `teastorm/{sim,engine,weather,world,audio,ui}.js`.
`template/` is a complete small game in this shape to start from (`template/sim.js`,
`template/engine.js`, `template/Game.clarity`, `template/sim.test.js`); `references/template.md`
walks through it.

## The simulation

```js
import { seeded } from './recipes/random.js'

export function createSim({ seed = 1 } = {}) {
  const rand = seeded(seed)
  const sim = {
    t: 0, score: 0, over: false, player: { x: 0, z: 0 }, things: [],
    events: [],                                   // what happened this step, for the picture and the sound
    move(x, z) { /* an input: change what the player wants */ },
    step(dt) {
      if (sim.over) return
      sim.t += dt
      /* move things, find collisions, spawn with rand(), push { type: 'hit', x, z } into sim.events */
    },
    report() { return { score: sim.score, over: sim.over, x: +sim.player.x.toFixed(2), things: sim.things.length } },
  }
  return sim
}
```

- **All chance comes from the seed** (`recipes/random.js`: `rand()`, `rand.range(a, b)`,
  `rand.int(n)`, `rand.pick(list)`, `rand.sign()`, `rand.fork()` for looks). Same seed and same
  inputs, same game: that is what makes a test possible and a bug reproducible.
- **Inputs are method calls** (`sim.move(x, z)`, `sim.fire()`), never reads of the keyboard.
- **Things that happen are events**, not flags: the engine and the sound drain `sim.events`.
- **`report()` is the small, rounded summary** an agent (and the HUD) reads: a dozen numbers, not
  the whole world.
- Clamp `dt` (`Math.min(dt, 0.05)`) so a hidden tab does not teleport everything. If the rules
  are sensitive to step size (stacking, fast bullets), step in fixed slices:
  `acc += dt; while (acc >= 1 / 120) { tick(1 / 120); acc -= 1 / 120 }`.

## The picture

`createGame({ quality })` builds the node tree once and returns
`{ root, lights, lens, sim, step(dt, aspect), reset(), attach(api), dispose() }`. `step` advances the sim, drains
its events into effects (`clarity-gl-vfx`), moves nodes to match, and places the camera. It
never touches the DOM or component state.

Move things by writing to `node.position` / `node.quaternion` in place. Follow smoothly with
`damp(a, b, rate, dt)` (vfx skill, `juice.js`), never with `a += (b - a) * 0.1` (that depends on
the frame rate).

## The page

```clarity
import { Scene, Primitive } from '@clarity-js/gl'
import { frame, clock } from '@ozsarman/clarityjs/game-loop'

component Game() {
  state status = "title"            // "title" | "playing" | "over"
  state score = 0
  state view = { score: 0, over: false, x: 0, things: 0 }

  ai:readable   = [status, score, view]
  ai:actionable = [start, move, fire]

  const game = createGame({ quality: "high" })
  let sceneApi = null
  let sync = 0

  action start() { game.reset(); status = "playing" }
  action move(x, z) { if (status === "playing") game.sim.move(x, z) }
  action fire() { if (status === "playing") game.sim.fire() }

  function tick(dt) {
    if (status === "playing") game.step(dt, sceneApi ? sceneApi.camera.aspect : 1)
    sync = sync + dt
    if (sync < 0.1) return                      // the page hears from the game ten times a second, not sixty
    sync = 0
    view = game.sim.report()
    if (score !== view.score) score = view.score
    if (view.over && status === "playing") status = "over"
  }

  onMount { frame((dt) => tick(dt)) }

  render {
    <div class="game">
      <Scene lights={ game.lights } effects={ game.lens } shadows dpr={ 1.5 } camera={ { fov: 40, near: 0.3, far: 200 } }
             onCreated={ (api) => { sceneApi = api; game.attach(api) } }>
        <Primitive object={ game.root } />
      </Scene>
      <div class="hud"><b data-testid="score">{ score }</b></div>
      <when cond={ status !== "playing" }>
        <div class="overlay"><button data-testid="start" on:click={ start() }>{ status === "over" ? "Again" : "Play" }</button></div>
      </when>
    </div>
  }
}
```

- **`action`s are the verbs.** A person's button and an agent's `act()` call the same action.
  Helpers that only serve the UI (toggle sound, open a menu) are plain `function`s: agents cannot
  call those.
- **State is for what the page shows.** Copy from the sim a few times a second, and only write a
  state when its value changed. The 3D picture reads the sim directly, every frame.
- **The HUD is HTML** on top of the canvas: text stays sharp, it is accessible, and it is styled
  with CSS. Use `data-testid` on what tests press and read.
- Text the player reads lives in one object (`TEXT`), not scattered through the markup.

## The AI contract: agents play through the same door

`ai:readable` lists the state an agent may read, `ai:actionable` the actions it may call. Nothing
else is reachable. Expose the door on `window.clarity` so tools outside the page can find it:

```js
import { aiDiscover, getAIAuditLog } from '@ozsarman/clarityjs/runtime'
import { clock } from '@ozsarman/clarityjs/game-loop'
globalThis.clarity = { aiDiscover, getAIAuditLog, clock, game: () => aiDiscover().find((c) => c.component === 'Game') ?? null }
```
```js
const g = window.clarity.game()
g.read('view')            // a copy: mutating it changes nothing
g.act('move', 0.5, -1)    // runs the action, logged in the audit log
```

Design the contract like an API for a colleague: readable state that is enough to play well
(positions, what is near, what is allowed now), actions with plain arguments (numbers, names),
units in the game's own terms. If a person can see it on screen, an agent should be able to read
it. Then write a bot that plays only through `read` and `act`
(`website/demos-src/src/teastorm/brewBot.js` is 30 lines): if the bot cannot win, the contract is
missing something. That bot is also your best end-to-end test.

## Input: one thumb first

Design for a phone held upright, then add the keyboard. Use Pointer Events on the canvas (they
cover mouse, touch and pen) and set `canvas.style.touchAction = 'none'`.

```js
const where = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)] }
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId)
  const [x, y] = where(e), p = sceneApi.camera.toGround(x, y, 0)      // the point on the ground under the finger, or null
  if (p) move(p[0], p[2])
})
```
To click on things themselves, give the scene `events={ pointerEvents }` and write `on:click` on
the mesh (the scenes skill). `camera.toGround(x, y, height)` and `camera.ray(x, y)` turn a touch into a place in the world;
`camera.project(point)` goes the other way (a label over a thing). Tell a tap from a drag by
distance and time (under ~10 px and 350 ms is a tap). Controls go in the bottom third of the
screen, at least 44 px, away from the very edge. For keys, sticks and an on-screen joystick use
`createInput()` from `@ozsarman/clarityjs/input` and read it with `.peek()` inside `frame()`.

## Sound with no files: `recipes/sfx.js`

```js
import { createSfx } from './recipes/sfx.js'
const sfx = createSfx({ volume: 0.8, reverb: 0.3 })
// in the start action (a browser only lets sound begin from a tap or a click):
sfx.start()
sfx.tone(660, { dur: 0.25, glideTo: 990, type: 'triangle', gain: 0.1 })           // pick-up
sfx.burst(0.5, { from: 1200, to: 60, gain: 0.7 })                                 // thud: noise through a closing filter
const wind = sfx.bed({ color: 'brown', filter: 'bandpass', freq: 420, gain: 0 })  // a sound that goes on
frame(() => wind.set({ gain: speed * 0.05, freq: 320 + speed * 70 }))             // … and follows the game
```
Three layers make a game sound finished: a **bed** that follows the state (wind, engine, rain),
**events** (one or two short sounds per thing that happens, pitch varied ±5 %), and a **reward**
(a rising chime: one note higher for each success). Keep gains low (0.05–0.2) and let the reverb
join them. Give the player a mute button (`sfx.setMuted(true)`); `suspend()` when the tab hides.

## Tests

**The sim, in Node** (milliseconds, no browser): step it with fixed `dt` and assert on numbers.

```js
const a = createSim({ seed: 3 }), b = createSim({ seed: 3 })
for (let i = 0; i < 600; i++) { a.step(1 / 60); b.step(1 / 60) }
assert.deepEqual(a.report(), b.report())                 // the same seed plays the same game
```
Also: every win and lose condition can be reached; nothing goes out of bounds or to NaN after ten
minutes of steps; an input when it is not allowed does nothing.

**The page, in a browser** (Playwright): open it, `clarity.clock.pause()`, then drive it by
contract and by hand-stepping the clock, so the test does not depend on how fast the machine is:

```js
await page.evaluate(() => { const c = window.clarity; c.clock.pause(); c.game().act('start') })
await page.evaluate(() => { const c = window.clarity, g = c.game(); for (let i = 0; i < 300; i++) { g.act('move', 1, 0); c.clock.step(1 / 60) } })
expect(await page.evaluate(() => window.clarity.game().read('score'))).toBeGreaterThan(0)
```
Assert too that something was drawn (`scene.stats.calls > 0`), that there were no page errors,
and that an action not in `ai:actionable` is refused. The polish skill's `capture.mjs` uses the
same stepping to take pictures.

**A run, kept and played again** (`@ozsarman/clarityjs/replay`): `recordSim(sim)` keeps the seed,
every step and every action; `rec.stop()` gives a tape (plain JSON) and `replaySim(createGame, tape)`
takes a new simulation through the same run and throws if it ends anywhere else. Keep the tape
of a bug, or of a winning game, beside the tests. For a game that reads `createInput()` in
`frame()`, `recordPage({ input })` and `replayPage(tape, { input })` do the same with the clock's
frames and the keys.

**A picture, kept and compared** (`@ozsarman/clarityjs/golden`): at a fixed moment
(`clock.pause()`, then a counted number of `clock.step(1 / 60)`), `packFrame(readFrame(sceneApi))`
gives the picture, and in the test `matchGolden('tests/golden/level-1.png', frame, { threshold: 8, tolerance: 0.002 })`
compares it with the one kept there (the first run writes it; `CLARITY_UPDATE_GOLDEN=1` rewrites
it when the change is meant).

## Before calling it done

- [ ] `sim.js` imports nothing but the random recipe; a Node test plays a whole game.
- [ ] Every button is an `action` in `ai:actionable`; a bot wins through `read` / `act` alone.
- [ ] Playable with one thumb on a 390×844 screen; playable with the keyboard.
- [ ] A title, a way to lose or finish, a way to start again; the first ten seconds teach the
      game without text.
- [ ] Sound starts on the first tap, can be muted, and stops when the tab is hidden.
- [ ] Pausing the clock freezes everything; `prefers-reduced-motion` calms shake and flashes.
