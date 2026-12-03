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
| `puzzle-grid` | a board of cells and one move at a time: `match` colours, `push` crates onto marks, switch `lights` off, `slide` tiles into order | `swap(x, y, dir)`, `move(dir)`, `press(x, y)` |
| `platformer` | run and jump through ledges, coins, walkers and spikes to the door (`settings`: gravity, jump, speed, accel, coyote, buffer, lives, enemySpeed) | `input(dir, jump)`, `left`, `right`, `stop`, `jump`, `release` |
| `blank` | no kit: setup, step, actions and won/lost are all yours | yours |

A platformer map is one string a row: `#` ground, `-` ledge, `@` start, `o` coin, `E` walker, `^` spikes,
`D` door, `C` checkpoint. A push map: `#` wall, `.` mark, `$` crate, `*` crate on a mark, `@` keeper.

Looks: `flat`, `pastel`, `pixel`, `neon-night`, `ink-sketch`, `toy-plastic`, `paper-marbling`.

## Bots, checks and fitting

Three bots play: `random`, `greedy` (one move ahead) and `planner` (search for push and slide, algebra for
lights, two moves ahead for match; candidate jumps with a look ahead for the platformer). `play()` gives each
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

`@clarity-js/engine/node` writes and reads game folders: `createGame({ pitch, dir })`, `readGame(dir)`,
`playGame(dir)`, `formatReport(report)`.

## For an agent

`npx clarity mcp --make` gives an agent `game_kits`, `game_new`, `game_validate` and `game_play` beside the
tools for writing Clarity. `npx clarity game kits | new | play | validate` does the same from a shell, with
`--json` for a script.

MIT © Özdemir Şarman
