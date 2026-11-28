# The template: a game in three files

`template/` is the smallest game with every part in place: a ball you steer over a floor, gems
to collect, thirty seconds on the clock. It is built and played by an agent in this repository's
end-to-end tests, so it is known to run. Copy the folder, rename, and replace the rules.

| File | What it is | Lines |
|---|---|---|
| `template/sim.js` | the rules: seeded, stepped, with `events` and `report()` | 40 |
| `template/engine.js` | the picture: floor, ball, gems, sparks, lens, camera, shake | 65 |
| `template/Game.clarity` | the page: HUD, start button, pointer steering, sound, the AI contract, `window.clarity` | 65 |
| `template/sim.test.js` | the rules tested in Node: `node sim.test.js` | 15 |

`engine.js` imports recipes from the other skills in this pack (`build.js`, `lens.js`,
`particles.js`, `juice.js`) by relative path; when you copy the template out, copy those files
too and fix the paths.

## What to notice in it

- **`sim.js` knows nothing about the screen.** `move(x, z)` is the only input, `step(dt)` the
  only way time passes, `events` the only way it says something happened, `report()` the only
  thing the page and an agent read.
- **`engine.js` keeps nodes in step with the sim by id**: nodes for gems that are new, none for
  gems that are gone. It drains `sim.events` once a step and turns each into sparks, shake and a
  callback for the page (`listen`).
- **The tree is placed with `<Primitive>`** and the scene is given the same `lights`, so the sun
  and sky nodes inside it are read, and `standard()` materials are lit and shadowed.
- **The page copies `report()` into state ten times a second**, not sixty.
- **Steering is one line of geometry**: `camera.toGround(x, y, 0)` gives the point on the floor
  under the finger; the ball is told to go that way.
- **An agent plays it** with `clarity.game().read('view')` and `act('move', dx, dz)`: read where
  the gems are, steer to the nearest. That bot is the end-to-end test.

## Growing it

1. Change the rules in `sim.js` first and make `sim.test.js` pass: a new thing to avoid, a way to
   lose, levels. Play it with a bot in Node before drawing anything.
2. Give every new event a picture and a sound in `engine.js` and `Game.clarity`
   (`clarity-gl-vfx`: an event is several layers and three beats).
3. Add what the new rules need to `report()` and to `ai:actionable`, and extend the bot.
4. Then make it look finished (`clarity-gl-polish`).
