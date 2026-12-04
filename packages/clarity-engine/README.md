# @clarity-js/engine

A game engine for AI agents, on [Clarity.js](https://clarity-js.com). Say what the game is in one sentence and
it starts making it: the kit, the goal and the look are read from the sentence, levels are made and checked,
bots play every level, what fails is changed, and only then is the game handed over — as a folder you can run.

```sh
npx clarity game new "Push the tea glasses onto the tray marks"
```

```
"Glasses Tray Marks" (puzzle-grid, flat) in glasses-tray-marks/: game.json, rules.js, index.html, style.css, main.js, package.json, README.md
Ready: "Glasses Tray Marks" (puzzle-grid)
  l1: random 0%, greedy 50% in 10 moves, planner 100% in 9 moves
  l2: random 0%, greedy 50% in 21 moves, planner 100% in 16 moves
  l3: random 0%, greedy 0%, planner 100% in 22 moves
  ✓ starts and does not break: every bot played every level to its end
  ✓ l1 can be finished: the planner finished 100% of 4 games
  ✓ gets harder: later levels take as long or longer
  ✓ not finished by chance: random moves rarely finish the first level
```

```sh
npm install @clarity-js/engine @ozsarman/clarityjs
```

## A game is two files

**game.json** is plain data: the kit, the look, the feel, the levels and the checks. An agent writes it and
reads it; `clarity game validate` says what is wrong in it, with the line and what to write instead.

```json
{
  "engine": 1,
  "title": "Lantern Night Market",
  "pitch": "Switch off every lantern in the night market",
  "kit": "puzzle-grid",
  "look": { "style": "neon-night", "palette": ["#0b0f2b", "#ff2e88", "#29f0ff", "#b8ff3c", "#ffd23f"], "camera": "top" },
  "feel": { "pace": "steady", "input": ["tap", "arrows"], "device": "any" },
  "rules": "rules.js",
  "levels": [
    { "id": "l1", "goal": "lights", "size": [4, 4], "presses": 3 },
    { "id": "l2", "goal": "lights", "size": [5, 5], "presses": 5 }
  ],
  "checks": { "bots": ["random", "greedy", "planner"], "finish": ">= 0.7" }
}
```

**rules.js** is the kit's hooks, changed where the game differs. Every hook is optional; keep it plain data and
the seeded `ctx.rng` (no DOM, no `Math.random`), so a seed always plays the same game.

```js
export default {
  setup(state, ctx, level) {},                 // after the kit has set the level up
  step(state, dt, ctx) {},                     // every 1/60 s
  actions: { hint(state, ctx) {} },            // actions of your own, beside the kit's
  won: (state) => state.used <= 10 && state.cells.every((v) => !v),
  lost: (state) => false,
  score: (state) => state.score,
}
```

## Kits

| kit | what it makes | actions |
|---|---|---|
| `puzzle-grid` | a board and one move at a time: `match` colours, `push` crates onto marks, switch `lights` off, `slide` tiles into order | `swap(x, y, dir)`, `move(dir)`, `press(x, y)` |
| `platformer` | run and jump past ledges, coins, walkers and spikes to the door (coyote time, a jump buffer) | `input(dir, jump)` |
| `top-down` | walk four ways through rooms, swing at chasers and sentries, a key for the locked door, gems, the way out | `input(dx, dy, attack)`, `attack(dx, dy)` |
| `shmup` | a ship that fires by itself, waves (line, vee, sine, dive, column), aimed shots, power-ups, a boss (ring, fan, spiral) | `input(dx, dy, focus)` |
| `racing` | a closed track from control points, a car that grips and runs wide, laps, rivals whose pace is tuned by playing | `input(steer, throttle)` |
| `card-board` | `shed` (match the colour or the number, empty your hand first) or `line` (tokens in a row) against a rival that thinks | `play(i, color)`, `draw()`, `drop(col)` |
| `explore-3d` | an island drawn as a diorama: find what was lost, ask the one who knows, bring it home; fog, slopes, water | `input(dx, dy, talk)`, `talk()` |
| `physics-toy` | `topple` a tower with a few throws, or `stack` pieces to a height — on Clarity's own physics | `throw(angle, power)`, `drop(x)` |
| `blank` | no kit: setup, step, actions and won/lost are all yours | yours |

Maps are one string a row. Platformer: `#` ground, `-` ledge, `@` start, `o` coin, `E` walker, `^` spikes,
`D` door, `C` checkpoint. Top-down: `#` wall, `.` floor, `@` start, `X` way out, `E` chaser, `S` sentry, `k` key,
`L` locked door, `h` heart, `o` gem. Push: `#` wall, `.` mark, `$` crate, `*` crate on a mark, `@` keeper.
`kits()` (or `clarity game kits`) lists each kit's settings with their ranges.

**Looks** are recipes: `flat`, `pastel`, `pixel`, `neon-night`, `ink-sketch`, `toy-plastic`, `paper-marbling`,
`low-poly-diorama`, each a palette, a background, an ink and a finish — corners (`radius`), `glow`, `gloss`,
`outline`, a `pattern` (marble, hatch, bevel) and, in 3D, `shade`. game.json's `look` changes any of them:
`{ "style": "pastel", "radius": 0.4, "glow": 0.2 }`.

## Your own art

The kits draw shapes in the game's look. `platformer`, `top-down` and `shmup` draw pictures instead when
game.json has `art`: a sheet of frames, and which frames stand for which part of the game.

```json
"art": {
  "sheet": "art/sheet.png",
  "frame": [16, 16],
  "fps": 8,
  "sprites": {
    "hero": { "idle": 0, "run": [1, 2, 3, 4], "jump": 5, "fall": 6, "size": [1, 1.5] },
    "coin": [10, 11, 12, 13],
    "walker": [14, 15],
    "ground": 16, "grass": 17
  }
}
```

`sheet` is the picture's address from the page (or a `data:` address). `frame` cuts it as a grid, numbered across
and then down from 0; `frames: { "tree": [x, y, width, height] }` names rectangles instead. A part is one frame,
frames shown in turn, or a list for each thing it does; `size` is how many cells wide and high it is drawn
(standing on its cell's lower edge), `fps` its own pace. Pixels stay hard (`"smooth": true` for painted art).
**A part with no picture keeps its shape**, so art can come one piece at a time.

| kit | parts |
|---|---|
| `platformer` | `hero` (idle, run, jump, fall), `walker`, `coin`, `ground` (earth), `grass` (the top of the ground), `ledge`, `spikes`, `door`, `doorOpen`, `flag`, `flagOn` |
| `top-down` | `hero` (idle, walk, attack, hurt), `chaser`, `sentry`, `wall`, `wallFront` (a wall with floor below it), `floor`, `locked`, `exit`, `exitOpen`, `key`, `gem`, `heart`, `shot` |
| `shmup` | `ship`, `foe` (line, vee, sine, dive, column), `boss`, `shot`, `bullet`, `item` |

Things that face a way are mirrored by themselves. `clarity game validate` checks the art like the rest of
game.json: a part the kit does not have, or a frame that is not there, is told with its line and what to write.
`clarity gen sprite` makes sheets. In code: `createArt(game.art, { image })` → `art.draw(context, part, x, y, w,
h, { state, t, flip })`, `ART_ROLES`, `checkArt(art, kit)`.

For a game drawn by the GPU instead (thousands of sprites, tile maps from the Tiled editor, a camera that
follows, parallax): `<Sprites>`, `<Tilemap>` and `<Camera2D>` in `@clarity-js/gl`.

## Bots, checks and fitting

Three bots play every kit: `random`, `greedy` (the move that does best now) and `planner` (search for push and
slide, algebra for lights, two moves ahead for match, candidate jumps for the platformer, ways through the rooms
for top-down, moves tried ahead against the bullets for the shmup, the racing line and the braking points for a
race, games played out to the end for cards and a look ahead for tokens, the unknown explored for explore-3d, and
throws tried on a copy of the physics for the toy). `play()` gives each
level's finish rate, time or moves and where the runner died, and the checks:

- **starts and does not break** — every bot played every level to its end;
- **every level can be finished** — the planner finishes at least `checks.finish` of its games; a failing
  level comes with the smallest change that makes it pass (more moves, a lower target, more time);
- **gets harder**, **not finished by chance** — soft: said, not failed.

`fit()` plays, applies those changes and plays again until every check passes.

## In code

```js
import { newGame, loadGame, play, fit, kits, validateGame } from '@clarity-js/engine'

const { game, rules } = newGame({ pitch: 'A short platformer across neon rooftops' })
const report = play(loadGame(game))          // { ok, checks, levels }
const { game: better } = fit(game)           // until it is ready
```

```js
import { mountGame } from '@clarity-js/engine/view'
import game from './game.json'
import rules from './rules.js'

mountGame(document.getElementById('app'), game, rules)
```

The view draws on a canvas in the game's look and is played with keys, touch (a pad on a phone), a gamepad —
or by an agent: its `__clarity_ai__` contract reads `state`, `level`, `levels`, `title` and `legal` and does the
kit's actions, `restart` and `next`, which is what `clarity mcp` reads and plays. It steps on Clarity's shared
clock, so a test or an agent can hold time and step it.

`@clarity-js/engine/editor` is a level editor for a page: maps are painted cell by cell, every other level is a
form of its numbers; Play tries the level where it is edited, Ask the bots says how often each finishes it and
what to change, and Download gives back game.json. clarity-js.com/make is that editor with a game maker.

```js
import { mountEditor } from '@clarity-js/engine/editor'
mountEditor(document.getElementById('editor'), game, rules, { onChange: (game) => save(game) })
```

`@clarity-js/engine/node` writes and reads game folders: `createGame({ pitch, dir })`, `readGame(dir)`,
`playGame(dir)`, `formatReport(report)`.

## Sound

Music is composed for the game from its title and a mood (`calm`, `playful`, `tense`, or `none`): chords, a bass,
a melody in the mood's scale and drums for the livelier ones, scheduled on Web Audio's clock. Effects are
synthesized for what happens (a jump, a coin, a hit, a cleared row, a win). No files and nobody's samples: the
same seed is the same tune. `"sound": { "music": "calm", "sfx": true, "volume": 0.6 }`; M (or the speaker button)
mutes. `compose({ seed, mood })` gives the notes as data; `renderMusic(song, seconds)` draws them offline.

## Export

```sh
npx clarity game export --target html        # one file: code, look and sound inside; opens from the disk
npx clarity game export --target itch        # a zip for itch.io (index.html at its root, paths relative)
npx clarity game export --target pwa         # installable: a manifest, icons from the palette, offline
npx clarity game export --target desktop     # an Electron shell: npm install && npm start
npx clarity game export --target capacitor   # a phone app's www/: npx cap add android
npx clarity game export --target quest       # installable in the Quest's browser, full screen
npx clarity game export --target web         # a static folder
```

Every target comes from one build of the folder (its Vite, or esbuild). Electron and Capacitor are not
downloaded: the folder has their package.json, and installing is the next step.

## The editor and an agent

The editor's Easier and Harder take the kit's smallest change (`levelChanges(game, level, 'harder')`) and ask the
bots again. A request written in it ("hide a gem behind the first door") waits in its contract: an agent
connected through `clarity mcp` reads `requests` and answers with `setLevel(index, level, note)`, which is checked
like any game.json and comes in as a step that Undo takes back.

## For an agent

`npx clarity mcp --make` gives an agent `game_kits`, `game_new`, `game_validate`, `game_play` and `game_export`
beside the tools for writing Clarity. `npx clarity game kits | new | play | validate | export` does the same from a
shell, with `--json` for a script.

MIT © Özdemir Şarman
