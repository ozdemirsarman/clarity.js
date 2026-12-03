---
name: clarity-game
description: Make a whole game with Clarity.js, from an idea to a game that is played, replay-tested and balanced - the one-page design, rules kept apart from the page, a first playable in an hour, numbers tuned by playing hundreds of games with no browser, replays as tests, sound, phone controls, accessibility, and agents that play it over MCP. Use it when someone asks for a game (or a prototype, a jam entry, a playable toy) to be made with Clarity.js, or to finish, balance, test or ship one. The other clarity-gl skills say how to draw and build; this one says in what order, and when each step is done.
---

# clarity-game: from an idea to a game that is played

A game is finished when someone who did not make it can play it, lose, want another go, and
when you can prove it still works after every change. This skill is the order to work in and
the test for each step. For how to draw, model, add effects and polish, it sends you to the
other skills (`clarity-gl`, `clarity-gl-game`, `clarity-gl-vfx`, `clarity-gl-models`,
`clarity-gl-shaders`, `clarity-gl-polish`).

**The rule everything else rests on: the rules of the game live apart from the page.** Plain
numbers, chance from a seed, no DOM, no clock of their own (`createSim`). Then the game runs
without a screen, the same seed plays the same game, a test takes milliseconds, a hundred games
can be played to see whether it is fair, and a person and an agent play through the same door.

```sh
npm create clarity@latest my-game -- --game     # a small whole game in this shape, to change
cd my-game && npm install && npm run dev
```

Start from that, not from an empty folder: it has the rules, the page, the tests, the sound,
the controls and the agent's door already joined up.

When the game fits a kit (a puzzle on a grid: match, push, lights, slide; or a platformer), the
engine goes further: `npx clarity game new "<the game in one sentence>"` writes `game.json` and
`rules.js` with levels bots have already finished, and `npx clarity game play` re-checks them after
every change (with `clarity mcp --make`: `game_new`, `game_play`). Change the data and the hooks
there; the first playable (step 3) is done, so go on from step 4.

`references/design.md` is the one-page design to fill in first; `references/checklist.md` is what "done" means, to go through last.

## 1. One page before any code (15 minutes)

Fill in `references/design.md`. It asks for five things and nothing else:

1. **The verb.** What the player does, in one word, with one thumb or one stick: steer, aim,
   place, flip, time a jump. If it takes two sentences, it is two games.
2. **The loop.** What happens every ten seconds: do the verb, something answers, a number
   moves. And what ends a game.
3. **The pressure.** What makes it harder as it goes: more of something, less time, a faster pace.
4. **The numbers.** Every quantity in the rules, named, with a first guess and its unit. These
   become the constants at the top of `rules.js`, and they are what you tune in step 4.
5. **The target.** How long a first game should last (a minute?), how long a good one, and
   the score a careful player should reach. Without a target you cannot balance.

Say the design back to the person in five lines and get a yes before building.

## 2. The rules, played with no browser (the first hour)

Write `src/rules.js` with `createSim` from `@ozsarman/clarityjs/sim`. State is plain data;
`step(state, dt, { rng, emit })` moves the world; `actions` are everything a player may do;
`report` is what is shown and read. Chance comes from `rng` and nowhere else: never
`Math.random()`, never `Date.now()`.

```js
export const createGame = ({ seed = 1 } = {}) => createSim({
  seed,
  setup: ({ rng }) => ({ status: 'ready', score: 0, /* … */ }),
  step(s, dt, { rng, emit }) { /* move things; emit({ type: 'hit', x, z }) for anything the page should react to */ },
  actions: { start(s, ctx) { /* … */ }, steer(s, ctx, x, z) { /* … */ } },
  report: (s) => ({ status: s.status, score: s.score, /* what a player can see: no more */ }),
})
export function advise(report) { /* a player made of rules: what would a sensible person do here? */ }
export const done = (report) => report.status === 'over'
```

Write `advise` now, not later. It is a few lines (go to the nearest good thing, lean away from
the nearest bad one) and everything after this step needs it: tests, balance, the attract mode,
the agent's first opponent. It sees only `report()`, as a person sees only the screen.

**Done when** `npm test` plays the rules in Node: the same seed gives the same game, each rule
has a test that sets the state up and takes one step, and `advise` reaches the end of a game.

## 3. The first playable (the second hour)

The page (`src/Game.clarity`) does three things each frame and nothing else: pass the input to
the rules, `game.step(dt)`, copy `game.report()` into state. Everything on screen is bound to
that state. Sounds, bursts and buzzes are set off by the rules' events
(`for (const e of game.events.splice(0))`), so the rules never know there is a screen.

- Boxes and balls are enough. Do not model, texture or light anything yet.
- Wire the controls for a phone first: an on-screen stick (`input.joystick`), then keys and a
  gamepad, which `input.axis('x')` already joins. One thumb must be enough to play.
- Declare the contract: `ai:readable` is what a player can see, `ai:actionable` what a player
  can do. Nothing else. An action shows its effect at once (call the function that copies the
  report into state), so an agent that holds the clock sees what its move did.

**Done when** a person who has not seen it plays a whole game on a phone without being told how.
Watch them. Where they hesitate is the next thing to fix, before anything is made pretty.

## 4. Balance it by playing hundreds of games (do this every time a number changes)

```sh
npm run balance                                    # clarity balance src/rules.js --seeds 24 --seconds 90
node scripts/playtest.mjs src/rules.js --length 30..90 --score 10.. --seeds 48
```

`clarity balance` plays one game a seed with `advise` and prints how each went.
`scripts/playtest.mjs` (copy it into the project) does the same and judges the result against
the targets from step 1, in words: too short, too long, unfair on some seeds, a score nobody
reaches. It exits with 1 when a target is missed, so it can stand in CI.

Read the spread, not the middle. A game that lasts 40 seconds in the median and 4 on one seed
in ten is a game that sometimes kills the player before they have done anything: find that seed
(`--seeds 7`), watch it, and fix the rule (a grace period, a fairer place to appear), not the
number. `references/design.md` ends with what to change for each kind of imbalance.

**Done when** every seed gives a game inside the target, and a careless player (make a second,
worse `advise`) still gets a few points before losing.

## 5. Make it feel like something (now, not before)

In this order, each one tested by playing:

1. **Answer every action within a frame**: a sound, a flash, a bounce. `@clarity-js/audio`:
   `audio.sound(sfx.coin())`, played from the event, with `rate: [0.95, 1.05]` so it does not
   sound like a machine. A burst: `<Particles rate={ 0 } ref={ … } />` and `emit(40)` where it
   happened. A buzz: `vibrate(40)`. See `clarity-gl-vfx` for shake, pulse and hit-stop.
2. **Say the state without words**: the thing in danger changes colour, the thing wanted glows.
3. **Then the look**: `clarity-gl-models` for shapes with no model files, `<Environment sky>`
   for light, `clarity-gl-shaders` for one surface that is yours, `clarity-gl-polish` for the
   review loop with screenshots. One strong idea for the look, carried everywhere.
4. **The words on screen**: score and lives in the page's own HTML (it is crisp, it is
   accessible, it costs nothing); `<Text>` only for words that belong in the world.

Keep `quality={ createQuality() }` on the `<Scene>` from the start and test on a real phone at
every step. A game that is smooth on a laptop and stutters on a phone is not finished.

## 6. Prove it, so it stays working

- **Rules**: the tests from step 2, plus one for every bug found by playing.
- **A replay as a test**: record a good game once, keep the tape, replay it in a test. It fails
  the moment the rules change by accident.
  ```js
  import { recordSim, replaySim } from '@ozsarman/clarityjs/replay'
  const rec = recordSim(game); /* play */ const tape = rec.stop()      // JSON: keep it beside the tests
  replaySim(createGame, tape)                                          // throws if the run no longer ends the same
  ```
  When a rule changes on purpose, record again. A bug report is a tape, too.
- **The page**: one browser test that starts a game, plays it through the contract with the
  clock held (`clock.pause()`, act, `clock.step(1 / 60)`), and reads the score off the page.
- **The picture** (when the look matters): a golden frame at a fixed moment
  (`matchGolden` from `@ozsarman/clarityjs/golden`, `readFrame` from `@clarity-js/gl`).
- **Balance in CI**: `node scripts/playtest.mjs …` with the targets.

## 7. Open it to everyone and everything

- **Without a mouse, without eyes**: `<Scene a11y={ accessible } label="…" announce={ said }>`
  and a `label` on every mesh that can be pressed. Announce what happens (a point, a hit, the
  end). Buttons in the page are real `<button>`s. Do not hang meaning on colour alone.
- **Agents**: `connectAgent({ view: () => describeView(sceneEl) })` in `main.js`. Then
  `npx clarity mcp --open http://localhost:5173` lets any agent that speaks MCP read the game,
  act, hold the clock and step it, and ask what is on screen. Try it: have an agent play ten
  games and tell you what was unclear. It is the cheapest playtester there is.
- **The first touch**: sound waits for it (the audio package takes care); tilt needs a tap
  that asks (`createTilt(input).enable()` from a button).

## 8. Ship

`npm run build` and host `dist/`. Before that, go through `references/checklist.md` line by
line. The usual gaps: no way to mute, the game unplayable in portrait (or landscape), a first
ten seconds in which nothing happens, a loss that feels unfair, no reason to play again.

## What goes wrong

| It looks like | It is | Do |
|---|---|---|
| Different results from the same seed | `Math.random()`, `Date.now()`, or state kept outside the simulation | chance from `rng` only; time from `dt` only |
| A replay that drifts | the page changes the rules' state directly | everything through an action |
| An agent's move does nothing | the clock is held and the page only updates in its frame | copy the report into state inside the action too |
| Fair for you, impossible for others | tuned on one seed, by its maker | `playtest.mjs` on 48 seeds, and a worse `advise` |
| Smooth on the laptop only | no quality dial, too much overdraw | `createQuality()`, fewer see-through things, `upscaler()` |
| Sounds piling into a bang | one sound started many times in a frame | the audio package's `gap`; one event, one sound |
