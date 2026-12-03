// @clarity-js/engine (E1): game.json and its schema, the puzzle-grid and platformer kits, the bots, play() and
// fit(), a game from one sentence, the folder it is written as, `clarity game` and the game tools of
// `clarity mcp --make`. And E1's gate: twenty pitches nobody touches, at least sixteen ready.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  kits, loadGame, play, fit, newGame, readPitch, titleOf, validateGame, jsonPlaces, runBot, solveLights, search,
  platformerLevel, pushLevel, levelsFor, LOOKS, KITS, STYLES,
} from '@clarity-js/engine'
import { createGame, readGame, playGame, formatReport } from '@clarity-js/engine/node'
import { createRng } from '@ozsarman/clarityjs/sim'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const CLI = path.join(REPO, 'src/cli.js')
const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-engine-')))

const base = (kit, levels, more = {}) => ({ engine: 1, title: 'Test', kit, rules: 'rules.js', levels, ...more })

test('game.json: a good one passes; each mistake has its path, its line in the text, and what to write', () => {
  const good = base('puzzle-grid', [{ id: 'l1', goal: 'match', size: [6, 6], moves: 12, target: 300 }], { look: { style: 'pastel', palette: ['#ffcce0', '#c9e4ff'] } })
  assert.equal(validateGame(good).ok, true)
  const text = JSON.stringify({ ...good, kit: 'rpg', levels: [{ id: 'l1', goal: 'match', moves: 0 }], look: { style: 'grunge', palette: ['#fff', '#000000'] }, extra: 1 }, null, 2)
  const v = validateGame(text)
  assert.equal(v.ok, false)
  const by = Object.fromEntries(v.errors.map((e) => [e.path, e]))
  assert.match(by.kit.message, /puzzle-grid, platformer, top-down, shmup, racing, card-board, explore-3d, physics-toy, blank/)
  assert.equal(by.kit.fix, '"kit": "platformer"')
  assert.equal(by.kit.line, text.split('\n').findIndex((l) => l.includes('"kit"')) + 1)
  assert.ok(by['look.style'] && by['look.palette[0]'], 'the style and the short colour')
  assert.equal(by['look.palette[0]'].fix, 'write it as #rrggbb')
  assert.equal(v.warnings[0].path, 'extra', 'an unknown field is kept, and said')
  // not JSON at all: where
  const broken = validateGame('{\n  "engine": 1,\n  "title": "x"\n  "kit": "blank"\n}')
  assert.equal(broken.ok, false); assert.equal(broken.errors[0].line, 4)
  // a platformer map without its door; a push map with more crates than marks
  const pm = validateGame(base('platformer', [{ map: ['@   ', '####'] }]))
  assert.match(pm.errors[0].message, /needs 1/)
  const push = validateGame(base('puzzle-grid', [{ goal: 'push', map: ['#####', '#@$$#', '#.  #', '#####'] }]))
  assert.match(push.errors.map((e) => e.message).join(), /2 crates and 1 marks/)
  // someone else's character in the pitch: a warning, not a refusal
  assert.match(validateGame({ ...good, pitch: 'Mario jumps on mushrooms' }).warnings[0].message, /make your own/)
  assert.equal(jsonPlaces('{"a":{"b":[1,{"c":2}]}}').get('a.b[1].c'), 18)
  assert.deepEqual(KITS, ['puzzle-grid', 'platformer', 'top-down', 'shmup', 'racing', 'card-board', 'explore-3d', 'physics-toy', 'blank'])
  for (const s of STYLES) assert.ok(LOOKS[s]?.palette.length >= 4, s)
})

test('puzzle-grid: four goals, the same game on the same seed, moves that undo with snapshot/restore', () => {
  for (const goal of ['match', 'push', 'lights', 'slide']) {
    const g = loadGame(base('puzzle-grid', [{ goal }]))
    const a = g.make(0, 7), b = g.make(0, 7)
    assert.deepEqual(a.report().cells, b.report().cells, goal + ': one seed, one board')
    const legal = a.legal()
    assert.ok(legal.length > 0, goal + ': something to do')
    const snap = a.snapshot()
    a.act(legal[0].act, ...legal[0].args); a.step(1 / 60)
    assert.equal(a.report().used, 1, goal + ': a move is counted')
    a.restore(snap)
    assert.equal(a.report().used, 0)
    assert.deepEqual(a.report().cells, b.report().cells, goal + ': restored')
  }
  // lights out by algebra: the presses it finds switch everything off
  const lights = loadGame(base('puzzle-grid', [{ goal: 'lights', size: [5, 5], presses: 7 }])).make(0, 3)
  const r = lights.report(), presses = solveLights(r.cells, r.w, r.h)
  assert.ok(presses, 'solvable (it was made by presses)')
  for (const i of presses) lights.act('press', i % r.w, Math.floor(i / r.w))
  assert.equal(lights.report().lit, 0); assert.equal(lights.report().won, true)
  // a push level made by pulling crates back from their marks: search finds the way
  const rng = createRng('push')
  const map = pushLevel(rng, { crates: 2 })
  assert.equal((map.join('').match(/[$*]/g) ?? []).length, 2, map.join('\n'))
  const push = loadGame(base('puzzle-grid', [{ goal: 'push', map, moves: 80 }])).make(0, 1)
  const path_ = search(push, { budget: 40000 })
  assert.ok(path_?.length > 0, 'a way exists')
})

test('platformer: the runner runs, jumps, falls into a gap and loses a life; a made level is finished by the planner', () => {
  const g = loadGame(base('platformer', [{ map: ['          ', '          ', '@    o   D', '###  #####'] }]))
  const sim = g.make(0, 1)
  const x0 = sim.report().x
  sim.act('input', 'right', false)
  for (let i = 0; i < 30; i++) sim.step(1 / 60)
  assert.ok(sim.report().x > x0 + 1, 'it runs')
  sim.act('input', 'right', true); sim.step(1 / 60)
  assert.ok(sim.report().vy < 0, 'it jumps (up is minus)')
  const fall = g.make(0, 2)
  fall.act('input', 'right', false)
  for (let i = 0; i < 240 && fall.report().deaths === 0; i++) { fall.step(1 / 60); if (fall.report().x > 3.2) fall.act('input', 'stop', false) }
  assert.equal(fall.report().deaths, 1, 'walked into the gap')
  assert.ok(fall.report().lives < 3)
  // a level by the generator, seeds 1..3: the planner finishes most
  let won = 0
  for (let s = 1; s <= 3; s++) {
    const map = platformerLevel(createRng('lv' + s), { length: 40, gaps: 2, walkers: 1, spikes: 1 })
    const lg = loadGame(base('platformer', [{ map }]))
    if (runBot((seed) => lg.make(0, seed), { bot: 'planner', seed: s, seconds: 90 }).won) won++
  }
  assert.ok(won >= 2, `the planner finished ${won} of 3`)
})

test('bots: the same seed plays the same game; random rarely finishes a puzzle, the planner does', () => {
  const g = loadGame(base('puzzle-grid', [{ goal: 'slide', size: [3, 3], shuffle: 30, moves: 80 }]))
  const one = runBot((s) => g.make(0, s), { bot: 'greedy', seed: 4 })
  const two = runBot((s) => g.make(0, s), { bot: 'greedy', seed: 4 })
  assert.deepEqual(one, two)
  const planner = [1, 2, 3].map((s) => runBot((x) => g.make(0, x), { bot: 'planner', seed: s }))
  assert.ok(planner.every((r) => r.won && !r.error), JSON.stringify(planner))
  const random = [1, 2, 3].map((s) => runBot((x) => g.make(0, x), { bot: 'random', seed: s }))
  assert.ok(random.filter((r) => r.won).length <= 1)
  assert.match(runBot((s) => g.make(0, s), { bot: 'oracle' }).error, /no bot "oracle"/)
})

test('rules.js: hooks change the kit — a rule of the game\'s own wins it, an action of its own, a broken rule is reported', () => {
  const g = base('puzzle-grid', [{ goal: 'lights', size: [4, 4], presses: 3 }])
  const rules = { won: (s) => s.used >= 2, actions: { flip(s) { s.cells = s.cells.map((v) => (v ? 0 : 1)) } } }
  const sim = loadGame(g, rules).make(0, 1)
  sim.act('flip'); sim.act('flip')
  const legal = sim.legal(); sim.act(legal[0].act, ...legal[0].args); sim.act(legal[1].act, ...legal[1].args); sim.step(1 / 60)
  assert.equal(sim.report().won, true, 'won by its own rule')
  const report = play(loadGame(g, { setup() { throw new Error('rules broke') } }), { seeds: 1, bots: ['planner'], fixes: false })
  assert.equal(report.ok, false)
  assert.match(report.checks[0].why, /rules broke/)
})

test('a sentence → a game: the kit, the goal and the look are read from it; its levels are played and fitted', () => {
  assert.deepEqual([readPitch('Push the tea glasses onto the tray marks').goal, readPitch('A short platformer across neon rooftops').kit, readPitch('Switch off the lanterns').goal, readPitch('Slide the mosaic tiles').goal], ['push', 'platformer', 'lights', 'slide'])
  assert.equal(readPitch('a pastel puzzle').style, 'pastel')
  assert.equal(readPitch('neon night runner').style, 'neon-night')
  assert.equal(titleOf('Switch off every lantern in the night market'), 'Lantern Night Market')
  assert.equal(titleOf('A calm marbling puzzle for one finger on the phone'), 'Calm Marbling')
  const { game, rules } = newGame({ pitch: 'Match spices in a busy bazaar, hard' })
  assert.equal(validateGame(game).ok, true)
  assert.equal(game.kit, 'puzzle-grid'); assert.equal(game.levels[0].goal, 'match')
  assert.match(rules, /export default/)
  // too hard a target: fit lowers it until the planner finishes
  const tuned = game.levels[0].target
  const hard = JSON.parse(JSON.stringify(game)); hard.levels = [{ ...hard.levels[0], target: Math.round(tuned * 1.8) }]
  const before = play(loadGame(hard), { seeds: 3 })
  assert.equal(before.ok, false)
  const fail = before.checks.find((c) => c.name === 'l1 can be finished')
  assert.equal(fail.pass, false)
  const after = fit(hard, {}, { seeds: 3, rounds: 6 })
  assert.ok(after.rounds.length >= 1, 'it changed something')
  assert.ok(after.game.levels[0].target < tuned * 1.8)
  assert.equal(after.report.ok, true, 'and then it is ready')
  assert.equal(levelsFor({ kit: 'platformer', hard: 0 }, createRng('x')).length, 3)
  const ks = kits().map((k) => k.name)
  assert.deepEqual(ks, ['puzzle-grid', 'platformer', 'top-down', 'shmup', 'racing', 'card-board', 'explore-3d', 'physics-toy', 'blank'])
})

test('the folder: createGame writes a game that runs; readGame, playGame and formatReport read it back', async () => {
  const dir = tmp()
  const made = await createGame({ pitch: 'Push the boxes in a cosy bakery, soft colours', dir: path.join(dir, 'bakery'), seeds: 3 })
  assert.deepEqual(made.files.sort(), ['README.md', 'game.json', 'index.html', 'main.js', 'package.json', 'rules.js', 'style.css'])
  assert.equal(made.game.look.style, 'pastel')
  const back = await readGame(made.dir)
  assert.equal(back.validation.ok, true)
  assert.equal(typeof back.rules, 'object')
  const report = await playGame(made.dir, { seeds: 3 })
  assert.equal(report.ok, true, formatReport(report))
  assert.match(formatReport(report), /^Ready: "/)
  await assert.rejects(createGame({ pitch: 'again', dir: made.dir }), /already has a game\.json/)
  const pkg = JSON.parse(fs.readFileSync(path.join(made.dir, 'package.json'), 'utf8'))
  assert.ok(pkg.dependencies['@clarity-js/engine'] && pkg.dependencies['@ozsarman/clarityjs'])
  assert.match(fs.readFileSync(path.join(made.dir, 'main.js'), 'utf8'), /mountGame\(app, game, rules\)/)
})

test('clarity game: kits, new, validate and play from the command line, with exit codes', () => {
  const dir = tmp()
  const run = (...a) => spawnSync(process.execPath, [CLI, 'game', ...a], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } })
  let r = run('kits')
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /puzzle-grid — Puzzle on a grid/); assert.match(r.stdout, /gravity 42 tiles\/s²/)
  r = run('new', 'Turn off the candles in a quiet chapel', '--dir', 'chapel', '--seeds', '3')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /"Candles Chapel" \(puzzle-grid, flat\) in chapel\//)
  assert.match(r.stdout, /✓ l1 can be finished/)
  r = run('validate', 'chapel', '--json')
  assert.equal(r.status, 0); assert.equal(JSON.parse(r.stdout).ok, true)
  r = run('play', 'chapel', '--seeds', '2', '--json')
  assert.equal(r.status, 0); assert.equal(JSON.parse(r.stdout).levels.length, 3)
  const file = path.join(dir, 'chapel/game.json')
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('"kit": "puzzle-grid"', '"kit": "puzzles"'))
  r = run('validate', 'chapel')
  assert.equal(r.status, 1)
  assert.match(r.stdout, /kit \(line \d+\): kit must be one of/)
  r = run('play', 'chapel')
  assert.equal(r.status, 1); assert.match(r.stdout, /game\.json has mistakes/)
  r = run('new')
  assert.equal(r.status, 1); assert.match(r.stderr, /Say what the game is/)
})

test('clarity mcp --make: game_kits, game_new, game_validate and game_play; a folder outside the project is refused', async () => {
  const M = await import('../../src/mcp.js')
  const root = tmp()
  const s = M.createMcpServer({ make: true, root, port: 0 })
  const call = async (name, args = {}) => (await s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result
  const names = (await s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result.tools.map((t) => t.name)
  for (const n of ['game_kits', 'game_new', 'game_validate', 'game_play']) assert.ok(names.includes(n), n)
  let r = await call('game_kits')
  assert.equal(r.structuredContent.kits.length, 9)
  r = await call('game_new', { pitch: 'Slide the tiles of a broken mosaic back into place' })
  assert.equal(r.isError, false, r.content[0].text)
  assert.equal(r.structuredContent.dir, 'tiles-mosaic')
  assert.ok(fs.existsSync(path.join(root, 'tiles-mosaic/game.json')))
  assert.match(r.content[0].text, /__clarity_ai__/)
  r = await call('game_validate', { dir: 'tiles-mosaic' })
  assert.equal(r.isError, false); assert.match(r.content[0].text, /no mistakes/)
  r = await call('game_validate', { text: '{"engine": 2}' })
  assert.equal(r.isError, true); assert.match(r.content[0].text, /engine must be 1/)
  r = await call('game_play', { dir: 'tiles-mosaic', seeds: 2, bots: ['planner'] })
  assert.equal(r.isError, false, r.content[0].text)
  assert.equal(r.structuredContent.ok, true)
  r = await call('game_new', { pitch: 'A pixel run', dir: '../elsewhere' })
  assert.equal(r.isError, true); assert.match(r.content[0].text, /outside the project/)
  r = await call('game_play', { dir: '/etc' })
  assert.equal(r.isError, true)
})

// E1's gate (from the engine's design): twenty pitches → games nobody touches; at least sixteen ready.
const PITCHES = [
  'A calm marbling puzzle for one finger on the phone',
  'A short ink-sketch platformer through a windy orchard',
  'Push the tea glasses onto the tray marks',
  'Switch off every lantern in the night market',
  'Slide the tiles of a broken mosaic back into place',
  'Hop across neon rooftops collecting batteries, fast',
  'Match spices in a busy bazaar, hard',
  'A pixel art run through a toy factory',
  'Sort crates in a rainy harbour warehouse',
  'Light up the stars of a constellation, relaxing',
  'A pastel candy match game for kids',
  'Jump over spikes in an ink sketch castle',
  'A retro sliding puzzle of an old map',
  'Push the boxes in a cosy bakery, soft colours',
  'A night runner leaping over market stalls',
  'Turn off the candles in a quiet chapel',
  'Match gemstones in a deep mine with few moves',
  'A plastic toy platformer with walkers and coins',
  'Rebuild the sliding mosaic of a sea turtle, tough',
  'A zen puzzle of matching koi colours in a pond',
]

test('E1 gate: 20 one-sentence pitches, nobody touching them — at least 16 are ready', { timeout: 600000 }, () => {
  const rows = [], kinds = new Set()
  let ready = 0
  for (const p of PITCHES) {
    const { game } = newGame({ pitch: p })
    kinds.add(game.kit + (game.levels[0].goal ? '/' + game.levels[0].goal : ''))
    const r = fit(game, {}, { seeds: 3 })
    if (r.report.ok) ready++
    rows.push(`${r.report.ok ? 'ready' : 'NOT  '} ${game.kit}${game.levels[0].goal ? '/' + game.levels[0].goal : ''} "${game.title}"`)
  }
  assert.ok(ready >= 16, `${ready}/20 ready:\n${rows.join('\n')}`)
  // kinds: both kits and every puzzle goal are among them
  for (const k of ['platformer', 'puzzle-grid/match', 'puzzle-grid/push', 'puzzle-grid/lights', 'puzzle-grid/slide']) assert.ok(kinds.has(k), k)
})
