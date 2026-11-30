/**
 * The game template: `npm create clarity -- --game`.
 *
 * A small 3D game that is whole: rules kept apart from the page (so they are tested and balanced
 * with no browser), a scene drawn by @clarity-js/gl, keys, gamepad, an on-screen stick and tilt,
 * sound from @clarity-js/audio, particles, and a contract an AI agent can play it through.
 * It is a starting point to change, not a framework to learn.
 */

'use strict';

function gameFiles(opts) {
  const files = {};
  const local = opts.localRoot ? (name) => `file:${opts.localRoot}/packages/${name}` : null;

  files['package.json'] = JSON.stringify({
    name: opts.projectName,
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
      test: 'node --test',
      lint: 'clarity lint .',
      balance: 'clarity balance src/rules.js --seeds 24 --seconds 150',
    },
    dependencies: {
      '@ozsarman/clarityjs': opts.clarityDep,
      '@clarity-js/gl': local ? local('clarity-gl') : opts.glDep,
      '@clarity-js/audio': local ? local('clarity-audio') : opts.audioDep,
    },
    devDependencies: { vite: '^5.0.0' },
  }, null, 2) + '\n';

  files['vite.config.js'] =
`import { defineConfig } from 'vite';
import clarity from '@ozsarman/clarityjs/vite';

export default defineConfig({
  plugins: [clarity()],
  // one copy of the runtime, whoever asks for it (the renderer does too): state made in one place is seen in the other
  resolve: { dedupe: ['@ozsarman/clarityjs'] },
});
`;

  files['index.html'] =
`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, user-scalable=no" />
    <meta name="theme-color" content="#0b1020" />
    <title>${opts.projectName}</title>
    <link rel="stylesheet" href="/src/styles.css" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
`;

  files['src/main.js'] =
`import { mount } from '@ozsarman/clarityjs';
import { aiDiscover } from '@ozsarman/clarityjs/runtime';
import { clock } from '@ozsarman/clarityjs/game-loop';
import { connectAgent } from '@ozsarman/clarityjs/agent';
import { describeView } from '@clarity-js/gl';
import { Game } from './Game.clarity';

mount(Game, document.getElementById('app'));

// A door for you, in the console:
//   clarity.game().act('start'); clarity.game().act('steer', 1, 0); clarity.game().read('score')
//   clarity.clock.pause(); clarity.clock.step(1 / 60)
globalThis.clarity = { aiDiscover, clock, game: () => aiDiscover().find((c) => c.component === 'Game') ?? null };

// And one for an AI agent (Claude Code, Claude Desktop, Cursor …), over MCP:
//   npx clarity mcp --open http://localhost:5173
// It does nothing unless the page is opened with ?agent in its address, which that command does.
connectAgent({ view: () => describeView(document.querySelector('.game-scene')) });
`;

  files['src/styles.css'] = STYLES;
  files['src/rules.js'] = RULES;
  files['src/Game.clarity'] = GAME;
  files['test/rules.test.js'] = TEST;
  files['README.md'] = readme(opts);
  files['.gitignore'] = 'node_modules\ndist\n.DS_Store\n*.local\n';
  Object.assign(files, require('./templates').agentFiles(opts));
  return files;
}

// ─── the rules ──────────────────────────────────────────────────────────────────

const RULES = `// The rules of the game, and nothing else: plain numbers, chance from a seed, no page and no clock.
// The page (Game.clarity) shows what report() says and passes on what the player does. Because the
// rules stand alone, they run the same in a browser, in \`npm test\` and under \`npm run balance\`,
// and the same seed always plays the same game.

import { createSim } from '@ozsarman/clarityjs/sim'

/** Half the side of the square field. */
export const FIELD = 6
const SPEED = 6.5          // how fast the player goes at full tilt
const REACH = 0.85         // how near a spark must be to be caught
const SHARDS_EVERY = 6     // another shard joins every so many sparks

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// somewhere on the field that is not right on top of the player
function somewhere(rng, player, least = 2.5) {
  for (let i = 0; i < 20; i++) {
    const at = { x: rng.range(-FIELD + 0.6, FIELD - 0.6), z: rng.range(-FIELD + 0.6, FIELD - 0.6) }
    if (far(at, player) >= least) return at
  }
  return { x: -player.x, z: -player.z }
}

export const createGame = ({ seed = 1 } = {}) => createSim({
  seed,
  setup: () => ({ status: 'ready', score: 0, best: 0, lives: 3, shield: 0, ids: 0, player: { x: 0, z: 0, vx: 0, vz: 0 }, steer: { x: 0, z: 0 }, sparks: [], shards: [] }),

  step(s, dt, { rng, emit }) {
    if (s.status !== 'playing') return
    const p = s.player
    // the player eases towards where it is steered, and stays on the field
    let ix = s.steer.x, iz = s.steer.z
    const len = Math.hypot(ix, iz)
    if (len > 1) { ix /= len; iz /= len }
    const k = Math.min(1, dt * 9)
    p.vx += (ix * SPEED - p.vx) * k
    p.vz += (iz * SPEED - p.vz) * k
    p.x = clamp(p.x + p.vx * dt, -FIELD, FIELD)
    p.z = clamp(p.z + p.vz * dt, -FIELD, FIELD)
    if (s.shield > 0) s.shield = Math.max(0, s.shield - dt)

    // sparks: catch one and another appears somewhere else; every few, the field gets more dangerous
    for (const spark of s.sparks) {
      if (far(spark, p) > REACH) continue
      s.score++
      emit({ type: 'spark', x: spark.x, z: spark.z, score: s.score })
      Object.assign(spark, somewhere(rng, p), { id: ++s.ids })
      if (s.score % SHARDS_EVERY === 0) s.shards.push(newShard(s, rng))
    }

    // shards drift across the field, turning a little towards the player, and bounce off its edges
    const pace = 1.2 + s.score * 0.04
    for (const shard of s.shards) {
      const want = Math.atan2(p.z - shard.z, p.x - shard.x)
      let turn = want - shard.heading
      if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2
      shard.heading += clamp(turn, -0.4 * dt, 0.4 * dt)
      shard.x += Math.cos(shard.heading) * pace * dt
      shard.z += Math.sin(shard.heading) * pace * dt
      if (Math.abs(shard.x) > FIELD) { shard.x = clamp(shard.x, -FIELD, FIELD); shard.heading = Math.PI - shard.heading }
      if (Math.abs(shard.z) > FIELD) { shard.z = clamp(shard.z, -FIELD, FIELD); shard.heading = -shard.heading }
      if (s.shield === 0 && far(shard, p) < 0.9) {
        s.lives--
        s.shield = 1.5                                   // a moment in which nothing more can hurt
        const d = far(shard, p) || 0.01
        p.vx = ((p.x - shard.x) / d) * 8; p.vz = ((p.z - shard.z) / d) * 8
        emit({ type: 'hit', x: p.x, z: p.z, lives: s.lives })
        if (s.lives <= 0) { s.status = 'over'; s.best = Math.max(s.best, s.score); s.steer = { x: 0, z: 0 }; emit({ type: 'over', score: s.score }) }
      }
    }
  },

  // what a player (or an agent) may do
  actions: {
    start(s, { rng, emit }) {
      Object.assign(s, { status: 'playing', score: 0, lives: 3, shield: 2, player: { x: 0, z: 0, vx: 0, vz: 0 }, steer: { x: 0, z: 0 }, sparks: [], shards: [] })
      for (let i = 0; i < 4; i++) s.sparks.push({ id: ++s.ids, ...somewhere(rng, s.player) })
      s.shards.push(newShard(s, rng))
      emit({ type: 'start' })
    },
    steer(s, _ctx, x, z) { s.steer.x = clamp(Number(x) || 0, -1, 1); s.steer.z = clamp(Number(z) || 0, -1, 1) },
  },

  // what the page shows and what an agent reads
  report: (s) => ({
    status: s.status, score: s.score, best: s.best, lives: s.lives, shield: s.shield,
    player: { x: s.player.x, z: s.player.z },
    sparks: s.sparks.map((k) => ({ id: k.id, x: k.x, z: k.z })),
    shards: s.shards.map((k) => ({ id: k.id, x: k.x, z: k.z })),
  }),
})

function newShard(s, rng) {
  const at = somewhere(rng, s.player, 5)
  return { id: ++s.ids, x: at.x, z: at.z, heading: rng.range(0, Math.PI * 2) }
}

/**
 * A player made of rules: go to the nearest spark, and lean away from any shard that is close.
 * Tests and \`npm run balance\` play with it; it sees only what report() gives, as an agent would.
 */
export function advise(report) {
  if (report.status !== 'playing') return { act: 'start' }
  const p = report.player
  let best = null
  for (const spark of report.sparks) if (!best || far(spark, p) < far(best, p)) best = spark
  let x = best ? best.x - p.x : 0, z = best ? best.z - p.z : 0
  const len = Math.hypot(x, z) || 1
  x /= len; z /= len
  for (const shard of report.shards) {
    const d = far(shard, p)
    if (d < 2.4) { const push = (2.4 - d) * 1.6; x += ((p.x - shard.x) / (d || 0.01)) * push; z += ((p.z - shard.z) / (d || 0.01)) * push }
  }
  return { act: 'steer', x: clamp(x, -1, 1), z: clamp(z, -1, 1) }
}

/** The game is over. */
export const done = (report) => report.status === 'over'
`;

// ─── the page ───────────────────────────────────────────────────────────────────

const GAME = `// The page: it shows what the rules say and passes on what the player does.
//
// One frame() callback moves the rules on and copies their report into state; everything on
// screen is bound to that state. Sounds and sparks are set off by what the rules say happened
// (their events), so the rules never know there is a screen.
//
// An agent can play too: ai:readable is what it may see, ai:actionable what it may do.
//   clarity.game().act('start')        (src/main.js opens that door)

import { Scene, Mesh, Group, HemisphereLight, DirectionalLight, PointLight, Environment, Particles, createQuality, accessible } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'
import { createInput, createTilt, vibrate } from '@ozsarman/clarityjs/input'
import { audio, sfx, tune } from '@clarity-js/audio'
import { createGame, FIELD } from './rules.js'

component Game() {
  state status = "ready"
  state score = 0
  state best = 0
  state lives = 3
  state shield = 0
  state player = { x: 0, z: 0 }
  state sparks = []
  state shards = []
  state spin = 0
  state sound = true
  state tilting = false
  state said = ""
  state touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches
  ref stickEl

  computed hearts = "♥".repeat(Math.max(0, lives))
  computed camera = { fov: 46, position: [player.x * 0.4, 13, player.z * 0.4 + 9.5], lookAt: [player.x * 0.4, 0, player.z * 0.4 + 0.4] }

  ai:readable   = [status, score, lives, player, sparks, shards]
  ai:actionable = [start, steer]

  const game = createGame({ seed: Date.now() % 100000 })
  const input = createInput()
  const tilt = createTilt(input, { max: 25 })
  const quality = createQuality()
  const caught = audio.sound(sfx.coin(2))
  const hurt = audio.sound(sfx.hurt(1))
  const began = audio.sound(sfx.powerup(3), { volume: 0.6 })
  const ended = audio.sound(tune("E4 C4 A3 -", { step: 0.16, wave: "triangle", volume: 0.35 }), { name: "over" })
  let burst = null
  let agent = false
  let sx = 0
  let sz = 0

  action start() {
    game.start()
    show()                             // at once, not at the next frame: an agent that holds the clock sees what its move did
  }

  action steer(x, z) {
    agent = true                       // an agent has taken the controls: the keys stand back until the next start by hand
    game.steer(x, z)
  }

  function play() {
    agent = false
    sx = 0
    sz = 0
    audio.unlock()
    game.start()
    show()
  }

  // what the rules say, copied into state: everything on screen follows from here
  function show() {
    const r = game.report()
    status = r.status
    score = r.score
    best = r.best
    lives = r.lives
    shield = r.shield
    player = r.player
    sparks = r.sparks
    shards = r.shards
  }

  function tick(dt) {
    spin = spin + dt
    if (!agent) {
      const x = input.axis("x").peek(), z = input.axis("y").peek()
      if (x !== sx || z !== sz) { sx = x; sz = z; game.steer(x, z) }      // told only when it changes: every move is kept in the game's log
    }
    game.step(Math.min(dt, 0.05))
    // what happened this frame: sounds, a burst of sparks, a buzz
    for (const e of game.events.splice(0)) {
      if (e.type === "spark") { caught.play({ rate: [0.96, 1.06] }); said = "Spark caught. Score " + e.score; if (burst) { burst.node.position = [e.x, 0.6, e.z]; burst.emit(36) } }
      else if (e.type === "hit") { hurt.play(); vibrate(60); said = "Hit by a shard. Lives left: " + e.lives }
      else if (e.type === "start") { began.play(); said = "The game has begun" }
      else if (e.type === "over") { ended.play(); vibrate([40, 60, 120]); said = "Out of lives. Final score " + e.score }
    }
    show()
  }

  function toggleSound() {
    sound = !sound
    audio.muted = !sound
  }

  function useTilt() {
    tilt.enable().then((on) => { tilting = on })
  }

  onMount {
    frame((dt) => tick(dt))
    input.onPress("Space", () => { if (status !== "playing") play() })
    input.onPress("Enter", () => { if (status !== "playing") play() })
    if (stickEl) input.joystick(stickEl)
  }

  render {
    <div class="game">
      <Scene class="game-scene" quality={ quality } shadows antialias background="#0b1020"
             fog={ { color: "#0b1020", near: 16, far: 40 } } camera={ camera }
             a11y={ accessible } label="A dark field seen from above, with golden sparks to catch and blue shards to avoid" announce={ said }>
        <Environment sky={ { top: "#1b2a6b", horizon: "#3a4c9a", ground: "#0b1020", strength: 0.5 } } />
        <HemisphereLight color="#8fa4ff" groundColor="#0b0b18" intensity={ 0.5 } />
        <DirectionalLight position={ [6, 14, 8] } intensity={ 1.6 } castShadow shadowCameraSize={ 11 } />

        <Mesh name="field" geometry="ground" args={ [FIELD * 2 + 1.4, FIELD * 2 + 1.4] } color="#141b3a" roughness={ 0.9 } receiveShadow />

        <Group name="player" position={ [player.x, 0.5, player.z] }>
          <Mesh geometry="sphere" args={ [0.45, 4] } color="#d7f6ff" emissive={ shield > 0 && status === "playing" ? "#ff5577" : "#28c8ff" }
                emissiveIntensity={ shield > 0 ? 1 + Math.sin(spin * 30) * 0.6 : 0.9 } roughness={ 0.3 } castShadow />
          <PointLight color="#58dcff" intensity={ 6 } distance={ 6 } position={ [0, 0.8, 0] } />
        </Group>

        <list items={ sparks } key="id">
          <Mesh name={ "spark-" + item.id } geometry="octahedron" args={ [0.3] } position={ [item.x, 0.6 + Math.sin(spin * 2.6 + item.id) * 0.12, item.z] }
                rotation={ [0, spin * 1.8 + item.id, 0] } color="#ffe08a" emissive="#ffae00" emissiveIntensity={ 1.5 } castShadow />
        </list>

        <list items={ shards } key="id">
          <Mesh name={ "shard-" + item.id } geometry="octahedron" args={ [0.5] } position={ [item.x, 0.62, item.z] }
                rotation={ [spin * 1.2, spin * 2 + item.id, 0] } color="#9fd8ff" emissive="#2a6bff" emissiveIntensity={ 1.1 } castShadow />
        </list>

        <Particles count={ 400 } rate={ 0 } lifetime={ [0.3, 0.7] } velocity={ [0, 2.2, 0] } velocitySpread={ 2.4 } gravity={ [0, -6, 0] }
                   size={ [0.16, 0] } color={ ["#fff1b8", "#ff9d00"] } ref={ (p) => { burst = p } } />
      </Scene>

      <div class="hud">
        <span class="hud-score" data-testid="score">{ score }</span>
        <span class="hud-lives" aria-label={ lives + " lives" }>{ hearts }</span>
        <button class="hud-btn" on:click={ toggleSound() } aria-pressed={ sound ? "true" : "false" }>{ sound ? "Sound on" : "Sound off" }</button>
      </div>

      <when cond={ status !== "playing" }>
        <div class="card">
          <h1>{ status === "over" ? "Out of lives" : "Catch the sparks" }</h1>
          <when cond={ status === "over" }>
            <p class="card-score">{ score + (score === 1 ? " spark" : " sparks") + " · best " + best }</p>
          </when>
          <p>{ "Gather the golden sparks. Keep clear of the blue shards: three touches and it is over." }</p>
          <button class="card-btn" data-testid="start" on:click={ play() }>{ status === "over" ? "Play again" : "Start" }</button>
          <p class="card-keys">{ touch ? "Drag the stick, or tilt the phone" : "Arrows, WASD or a gamepad · Space to start" }</p>
          <when cond={ touch && !tilting }>
            <button class="hud-btn" on:click={ useTilt() }>{ "Steer by tilting" }</button>
          </when>
        </div>
      </when>

      <div class="stick" ref={ stickEl } style={ touch ? "" : "display:none" }>
        <i style={ \`transform:translate(\${input.stick.get().x * 30}px, \${input.stick.get().y * 30}px)\` }></i>
      </div>
    </div>
  }
}
`;

const STYLES = `:root { color-scheme: dark; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
html, body, #app { margin: 0; height: 100%; background: #0b1020; color: #e8ecff; overflow: hidden; }
.game { position: relative; height: 100%; touch-action: none; user-select: none; -webkit-user-select: none; }
.game-scene { position: absolute; inset: 0; }
.hud { position: absolute; top: max(12px, env(safe-area-inset-top)); left: 16px; right: 16px; display: flex; align-items: center; gap: 16px; pointer-events: none; }
.hud-score { font-size: 2rem; font-weight: 700; font-variant-numeric: tabular-nums; min-width: 2ch; }
.hud-lives { color: #ff6b8a; font-size: 1.4rem; letter-spacing: 0.15em; flex: 1; }
.hud-btn { pointer-events: auto; font: inherit; font-size: 0.85rem; color: inherit; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 999px; padding: 0.4rem 0.9rem; cursor: pointer; }
.card { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(86vw, 360px); padding: 1.6rem 1.8rem; text-align: center; background: rgba(11, 16, 32, 0.86); border: 1px solid rgba(143, 164, 255, 0.35); border-radius: 16px; backdrop-filter: blur(6px); }
.card h1 { margin: 0 0 0.4rem; font-size: 1.5rem; }
.card p { margin: 0.5rem 0; line-height: 1.45; color: #c3cbef; }
.card-score { font-size: 1.1rem; color: #ffe08a !important; }
.card-btn { font: inherit; font-weight: 700; font-size: 1.05rem; color: #0b1020; background: #ffd35a; border: 0; border-radius: 12px; padding: 0.7rem 2rem; margin: 0.6rem 0 0.2rem; cursor: pointer; }
.card-keys { font-size: 0.85rem; opacity: 0.8; }
.stick { position: absolute; left: 24px; bottom: max(24px, env(safe-area-inset-bottom)); width: 110px; height: 110px; border-radius: 50%; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.25); }
.stick i { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; background: rgba(255, 255, 255, 0.35); }
@media (prefers-reduced-motion: reduce) { .card { backdrop-filter: none; } }
`;

// ─── the test ───────────────────────────────────────────────────────────────────

const TEST = `// The rules, played with no browser. \`npm test\`
import test from 'node:test'
import assert from 'node:assert/strict'
import { runSim, balance } from '@ozsarman/clarityjs/sim'
import { createGame, advise, done, FIELD } from '../src/rules.js'

test('nothing moves until the game is started', () => {
  const game = createGame({ seed: 1 })
  for (let i = 0; i < 120; i++) game.step(1 / 60)
  const r = game.report()
  assert.equal(r.status, 'ready')
  assert.equal(r.sparks.length, 0)
})

test('the same seed plays the same game', () => {
  const a = runSim(createGame, { seed: 7, seconds: 30, policy: advise })
  const b = runSim(createGame, { seed: 7, seconds: 30, policy: advise })
  const c = runSim(createGame, { seed: 8, seconds: 30, policy: advise })
  assert.deepEqual(a.report, b.report)
  assert.notDeepEqual(a.report.sparks, c.report.sparks)
})

test('steering moves the player, and the field keeps it in', () => {
  const game = createGame({ seed: 2 })
  game.start()
  game.steer(1, 0)
  for (let i = 0; i < 600; i++) game.step(1 / 60)
  const r = game.report()
  assert.ok(r.player.x > FIELD - 0.01 && r.player.x <= FIELD, 'held at the edge: ' + r.player.x)
})

test('a spark that is reached is caught, and another takes its place', () => {
  const game = createGame({ seed: 3 })
  game.start()
  const spark = game.report().sparks[0]
  Object.assign(game.state.player, { x: spark.x, z: spark.z })
  game.step(1 / 60)
  const r = game.report()
  assert.equal(r.score, 1)
  assert.equal(r.sparks.length, 4)
  assert.ok(game.events.some((e) => e.type === 'spark'))
})

test('a shard costs a life, not twice in the same moment, and the third ends the game', () => {
  const game = createGame({ seed: 4 })
  game.start()
  const touch = () => { const s = game.state; s.shield = 0; Object.assign(s.shards[0], { x: s.player.x + 0.2, z: s.player.z }); game.step(1 / 60) }
  touch()
  assert.equal(game.report().lives, 2)
  Object.assign(game.state.shards[0], { x: game.state.player.x, z: game.state.player.z })
  game.step(1 / 60)
  assert.equal(game.report().lives, 2, 'shielded for a moment after a hit')
  touch(); touch()
  assert.equal(game.report().status, 'over')
  assert.ok(done(game.report()))
})

test('on every seed a careful player catches sparks before the game ends', () => {
  const { summary } = balance(createGame, { seeds: 24, seconds: 150, policy: advise, until: done, measure: (r) => ({ score: r.score }) })
  assert.equal(summary.done, 24, 'every game comes to an end')
  assert.ok(summary.time.min >= 12, 'nobody loses before they have played: the shortest game lasted ' + summary.time.min + ' s')
  assert.ok(summary.measures.score.min >= 10, 'the weakest game: ' + JSON.stringify(summary.measures.score))
  assert.ok(summary.measures.score.median >= 20, 'a usual game: ' + JSON.stringify(summary.measures.score))
})
`;

function readme(opts) {
  return `# ${opts.projectName}

A small 3D game built with [Clarity.js](https://clarity-js.com): catch the sparks, keep clear of
the shards. It is a starting point: change the rules, the look and the sounds until it is yours.

\`\`\`bash
npm install
npm run dev        # play it
npm test           # the rules, played with no browser
npm run balance    # 24 games on 24 seeds: how they went
npm run build      # the page, ready to host (dist/)
\`\`\`

## How it is put together

| File | What it is |
|---|---|
| \`src/rules.js\` | The game itself: plain numbers and chance from a seed. No page, no clock. \`createGame()\`, a player made of rules (\`advise\`), and \`done\`. |
| \`src/Game.clarity\` | The page: a \`<Scene>\` bound to state, the HUD, the controls. Each frame it moves the rules on, copies their report into state, and turns their events into sounds, sparks and a buzz. |
| \`test/rules.test.js\` | Plays the rules in Node: the same seed gives the same game, a hit costs a life, a careful player scores on every seed. |

Keeping the rules apart from the page is what makes the rest possible: tests need no browser,
\`npm run balance\` can play dozens of games in a second, and a replay is a seed and a list of moves.

## What is in it

- **3D** by [\`@clarity-js/gl\`](https://www.npmjs.com/package/@clarity-js/gl): meshes, lights and shadows as markup, particles on the GPU, light from a sky, one dial for quality.
- **Input** from \`@ozsarman/clarityjs/input\`: arrows, WASD, a gamepad, an on-screen stick, and tilt on a phone. A hit makes the phone or the gamepad buzz.
- **Sound** by [\`@clarity-js/audio\`](https://www.npmjs.com/package/@clarity-js/audio): every sound is made from numbers, so there are no files to ship. It starts on the first tap, as browsers require.
- **Agents can play.** \`ai:readable\` lists what an agent may see and \`ai:actionable\` what it may do, and nothing else is open to it. Any agent that speaks MCP (Claude Code, Claude Desktop, Cursor …) plays through \`clarity mcp\`:

  \`\`\`bash
  npm run dev
  npx clarity mcp --open http://localhost:5173      # as the agent's MCP server: { "command": "npx", "args": ["clarity", "mcp"] }
  \`\`\`

  It can read the game, act, hold the clock and step it frame by frame, ask what is on screen in words, and look at a picture. The same door is in the browser console: \`clarity.game().act('steer', 1, 0)\`.
- **A screen reader is told** what happens (a spark caught, a hit, the final score), through \`<Scene a11y announce>\`.

## Making it yours

- New rules go in \`src/rules.js\` first, with a test beside them. Emit an event for anything the page should react to.
- \`npm run balance\` after every change of numbers: it tells you whether the game is still fair on every seed, not only on the one you tried.
- A coding agent can do all of this with you: the Clarity skills (\`clarity-game\`, \`clarity-gl\`) say how.
`;
}

module.exports = { gameFiles };
