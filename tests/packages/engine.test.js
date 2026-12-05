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
  platformerLevel, pushLevel, levelsFor, LOOKS, KITS, STYLES, lookOf,
  topdownLevel, shmupLevel, trackPoints, buildTrack, exploreLevel, toppleLevel, stackLevel, tuneRace,
  compose, MOODS, EFFECTS, EVENT_SOUNDS, moodOf, levelChanges, createArt, checkArt, ART_ROLES,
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

const one = (kit, level, more = {}) => loadGame({ engine: 1, title: 'T', kit, rules: 'rules.js', levels: [level], ...more })
const rate = (g, bot, seeds = 4, o = {}) => { let w = 0; for (let s = 1; s <= seeds; s++) if (runBot((sd) => g.make(0, sd), { bot, seed: s, ...o }).won) w++; return w / seeds }

test('top-down: rooms joined by corridors with a locked door and its key; a swing beats a chaser; a key opens the door; the planner gets out', () => {
  const map = topdownLevel(createRng('td-test'), { rooms: 4, chasers: 2, sentries: 1, gems: 2, locked: true })
  const all = map.join('')
  for (const ch of '@XkL') assert.equal(all.split(ch).length - 1, 1, ch + ' once: ' + map.join('\n'))
  const g = one('top-down', { map })
  assert.equal(g.game.levels[0].map.length, map.length)
  assert.ok(rate(g, 'planner') >= 0.75, 'the planner gets out')
  assert.equal(rate(g, 'greedy'), 0, 'walking straight at it does not: there are walls')
  // a small room: a chaser beside the walker is struck twice and is gone
  const room = one('top-down', { map: ['#######', '#@E..X#', '#######'] }, { settings: { cooldown: 0.1 } }).make(0, 1)
  room.act('attack', 1, 0); for (let i = 0; i < 12; i++) room.step(1 / 60); room.act('attack', 1, 0); room.step(1 / 60)
  assert.equal(room.report().enemies, 0)
  // the key, then the door
  const door = one('top-down', { map: ['#######', '#@k.LX#', '#######'] }).make(0, 1)
  door.act('input', 1, 0, false); for (let i = 0; i < 240 && !door.state.won; i++) door.step(1 / 60)
  assert.equal(door.state.won, true, 'through the door with the key')
  assert.match(validateGame({ engine: 1, title: 'T', kit: 'top-down', rules: 'rules.js', levels: [{ map: ['####', '#@LX', '####'] }] }).errors[0].message, /1 locked doors and 0 keys/)
})

test('shmup: waves come at their time, the ship moves and fires by itself, a shot costs a life, the boss falls; the planner finishes', () => {
  const level = shmupLevel(createRng('sh-test'), { length: 20, density: 1, fire: 0.4, bossHp: 30 })
  assert.ok(level.waves.length >= 3 && level.boss.hp === 30)
  const g = one('shmup', level)
  const sim = g.make(0, 1)
  sim.act('input', -1, 0, false); for (let i = 0; i < 60; i++) sim.step(1 / 60)
  assert.ok(sim.report().x < 4.5 - 2, 'it moved left')
  assert.ok(sim.state.shots.length > 0, 'it fires by itself')
  for (let i = 0; i < 180; i++) sim.step(1 / 60)
  assert.ok(sim.report().foes > 0 || sim.report().killed > 0, 'the first wave came')
  const life = sim.report().lives
  sim.state.hurt = 0; sim.state.bullets.push({ x: sim.state.x, y: sim.state.y, vx: 0, vy: 0, r: 0.2 }); sim.step(1 / 60)
  assert.equal(sim.report().lives, life - 1, 'a shot costs a life')
  assert.ok(rate(g, 'planner', 3, { seconds: 120 }) >= 0.66, 'the planner beats the boss')
  assert.ok(rate(g, 'random', 3, { seconds: 120 }) < 1)
})

test('racing: a closed track, a car that speeds up and slows on the grass, laps counted, rivals tuned so a careful driver finishes where it must', () => {
  const pts = trackPoints(createRng('rc-test'), { points: 9, radius: 50 })
  const tr = buildTrack(pts)
  assert.ok(tr.total > 200 && tr.n === 240)
  const level = tuneRace({ track: pts, width: 9, laps: 1, rivals: 3, place: 1 })
  assert.ok(level.rivalPace > 0.5 && level.rivalPace < 1.1, 'a pace: ' + level.rivalPace)
  const g = one('racing', level)
  const sim = g.make(0, 1)
  sim.act('input', 0, 1); for (let i = 0; i < 120; i++) sim.step(1 / 60)
  const fast = sim.report().speed
  assert.ok(fast > 10, 'it speeds up: ' + fast)
  sim.state.x += Math.cos(sim.state.h + Math.PI / 2) * 9; sim.state.y += Math.sin(sim.state.h + Math.PI / 2) * 9
  for (let i = 0; i < 60; i++) sim.step(1 / 60)
  assert.equal(sim.report().offTrack, true); assert.ok(sim.report().speed < fast, 'the grass slows it')
  assert.equal(rate(g, 'planner', 3, { seconds: 300 }), 1, 'the planner wins')
  assert.ok(rate(g, 'random', 3, { seconds: 300 }) === 0)
})

test('card-board: shed by colour or number against a rival, four in a row against one that looks ahead; the planner wins most', () => {
  const shed = one('card-board', { goal: 'shed', hand: 5, rival: 0, extra: 1 })
  const sim = shed.make(0, 3)
  const r = sim.report(), legal = sim.legal()
  assert.equal(r.hand.length, 5)
  assert.ok(legal.some((m) => m.act === 'draw'), 'drawing is always allowed')
  const bad = r.hand.findIndex((k) => k.c >= 0 && k.c !== r.color && k.r !== r.top.r)
  if (bad >= 0) assert.equal(sim.act('play', bad), false, 'a card that does not fit is refused')
  const before = sim.report().rivals[0]
  sim.act(legal[0].act, ...legal[0].args)
  assert.notEqual(sim.report().used, 0)
  assert.ok(sim.report().rivals[0] !== before || sim.report().top !== r.top, 'the rival answered')
  let won = 0; for (let s = 1; s <= 12; s++) if (runBot((sd) => shed.make(0, sd), { bot: 'planner', seed: s }).won) won++
  assert.ok(won >= 8, `the planner won ${won} of 12`)
  const line = one('card-board', { goal: 'line', size: [7, 6], inRow: 4, rival: 1 })
  const l = line.make(0, 1)
  for (const c of [3, 3, 3]) l.act('drop', c)
  assert.equal(l.report().cells.filter((v) => v === 1).length, 3)
  assert.equal(rate(line, 'planner', 6), 1, 'the planner beats a rival that looks one move ahead')
  assert.equal(rate(line, 'random', 6), 0)
})

test('explore-3d: an island whose items can all be reached from home; the one who knows tells where; the planner brings everything back', () => {
  const level = exploreLevel(createRng('ex-test'), { size: 28, items: 3, trees: 40, npcs: 1 })
  assert.equal(level.heights.length, 28 * 28)
  assert.equal(level.things.filter((t) => t.kind === 'item').length, 3)
  const g = one('explore-3d', level)
  assert.equal(validateGame(g.game).ok, true)
  const sim = g.make(0, 1)
  const npc = sim.state.npcs[0]
  sim.state.x = npc.x + 1; sim.state.y = npc.y
  assert.equal(sim.act('talk'), true)
  assert.match(sim.report().said, /(north|south|east|west)/)
  assert.ok(sim.report().hint, 'a hint where the nearest is')
  assert.equal(rate(g, 'planner', 2, { seconds: 300 }), 1)
  assert.equal(rate(g, 'random', 2, { seconds: 120 }), 0)
})

test('physics-toy: a throw topples a tower on the kit physics, a snapshot puts every body back, pieces stack to a height', () => {
  const level = toppleLevel(createRng('pt-test'), { floors: 2, towers: 1, shots: 3, distance: 12 })
  const g = one('physics-toy', level)
  const sim = g.make(0, 1)
  for (let i = 0; i < 30; i++) sim.step(1 / 60)
  const at = () => sim.report().bodies.map((b) => `${b.x},${b.y}`).join(' ')
  const snap = sim.snapshot(), before = at()
  sim.act('throw', 20, 1); for (let i = 0; i < 240; i++) sim.step(1 / 60)
  assert.notEqual(at().split(' ').slice(0, level.blocks.length).join(' '), before.split(' ').slice(0, level.blocks.length).join(' '), 'something moved')
  sim.restore(snap)
  assert.equal(at(), before, 'restored, body by body')
  assert.equal(rate(g, 'planner', 2, { seconds: 60 }), 1, 'the planner topples it')
  const stack = one('physics-toy', stackLevel(createRng('st-test'), { pieces: 5, platform: 3 }))
  assert.equal(rate(stack, 'planner', 2, { seconds: 60 }), 1, 'and stacks it')
})

test('looks are recipes: a style\'s palette and finish, and what game.json changes in it', () => {
  const base = lookOf({ look: { style: 'toy-plastic' } })
  assert.equal(base.radius, 0.28); assert.equal(base.gloss, 0.35)
  const mine = lookOf({ look: { style: 'toy-plastic', radius: 0.45, glow: 0.3, pattern: 'hatch', palette: ['#111111', '#eeeeee'] } })
  assert.deepEqual([mine.radius, mine.glow, mine.pattern, mine.palette.length], [0.45, 0.3, 'hatch', 2])
  for (const st of STYLES) assert.ok(LOOKS[st] && typeof LOOKS[st].radius === 'number', st)
  const v = validateGame({ engine: 1, title: 'T', kit: 'puzzle-grid', rules: 'rules.js', levels: [{}], look: { style: 'flat', glow: 3, pattern: 'zigzag' } })
  assert.deepEqual(v.errors.map((e) => e.path), ['look.glow', 'look.pattern'])
  assert.equal(readPitch('A low-poly diorama of a harbour').style, 'low-poly-diorama')
})

test('music is composed from the seed in the mood\'s scale; every event the kits send has an effect or is quiet on purpose', () => {
  const a = compose({ seed: 'Lanterns', mood: 'calm', bars: 8 }), b = compose({ seed: 'Lanterns', mood: 'calm', bars: 8 })
  assert.deepEqual(a, b, 'the same seed, the same tune')
  assert.notDeepEqual(compose({ seed: 'Other', mood: 'calm' }).notes, a.notes)
  assert.equal(a.beats, 32); assert.equal(a.bpm, MOODS.calm.bpm)
  const inScale = (song) => song.notes.filter((n) => n.note).every((n) => MOODS[song.mood].scale.includes((((n.note - MOODS[song.mood].root) % 12) + 12) % 12))
  for (const mood of Object.keys(MOODS)) assert.ok(inScale(compose({ seed: 3, mood })), mood + ': every note in its scale')
  assert.equal(a.notes.some((n) => n.voice === 'kick'), false, 'calm has no drums'); assert.ok(compose({ seed: 1, mood: 'tense' }).notes.some((n) => n.voice === 'kick'))
  assert.equal(moodOf({ sound: { music: 'none' } }), null); assert.equal(moodOf({ feel: { pace: 'calm' } }), 'calm')
  for (const name of Object.values(EVENT_SOUNDS).filter(Boolean)) assert.ok(EFFECTS[name], name)
  assert.deepEqual(validateGame({ engine: 1, title: 'T', kit: 'puzzle-grid', rules: 'rules.js', levels: [{}], sound: { music: 'loud', volume: 3 } }).errors.map((e) => e.path), ['sound.music', 'sound.volume'])
  assert.equal(newGame({ pitch: 'A calm marbling puzzle' }).game.sound.music, 'calm')
})

test('every kit has a smaller change each way for its levels, and what it makes still validates', () => {
  for (const k of kits()) {
    if (k.name === 'blank') continue
    for (const p of k.examples.slice(0, 1)) {
      const { game } = newGame({ pitch: p })
      const lv = game.levels[1] ?? game.levels[0]
      for (const way of ['easier', 'harder']) {
        const list = levelChanges(game, lv, way)
        assert.ok(list.length > 0, `${k.name}: something ${way}`)
        for (const c of list) assert.equal(validateGame({ ...game, levels: [{ ...lv, ...c.change }] }).ok, true, `${k.name} ${way}: ${c.say}`)
      }
    }
  }
  // harder is harder: a lights level with more presses takes the planner more moves
  const lv = { goal: 'lights', size: [5, 5], presses: 3 }
  const [h] = levelChanges('puzzle-grid', lv, 'harder')
  const moves = (l) => runBot((sd) => one('puzzle-grid', l).make(0, sd), { bot: 'planner', seed: 2 }).moves
  assert.ok(moves({ ...lv, ...h.change }) > moves(lv))
})

test('export: a zip that reads back, a PNG with its signature, one HTML file with everything inside, the folder for each target', async () => {
  const X = await import('../../src/game-export.js')
  const files = { 'index.html': Buffer.from('<p>hi</p>'), 'a/b.txt': Buffer.from('x'.repeat(5000)) }
  const back = X.unzip(X.zip(files))
  assert.deepEqual(Object.keys(back), ['index.html', 'a/b.txt']); assert.equal(back['a/b.txt'].toString(), 'x'.repeat(5000))
  assert.equal(X.crc32(Buffer.from('123456789')).toString(16), 'cbf43926')
  const icon = X.gameIcon({ look: { palette: ['#111111', '#ff0000', '#00ff00', '#0000ff', '#ffffff'] } }, 64)
  assert.deepEqual([...icon.slice(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); assert.equal(icon.readUInt32BE(16), 64)
  const one_ = X.inline({ 'index.html': Buffer.from('<head><link rel="stylesheet" href="./s.css"><script type="module" src="./g.js"></script></head>'), 's.css': Buffer.from('p{}'), 'g.js': Buffer.from('console.log("</script>")') })
  assert.ok(one_.includes('<style>') && one_.includes('<script type="module">') && one_.includes('<\\/script>') && !one_.includes('src='))
  assert.throws(() => X.inline({ 'index.html': Buffer.from('<img src="./pic.png">') }), /still outside the one file: \.\/pic\.png/)
  // a game folder as it is installed (Clarity linked, the engine copied), built with esbuild (no Vite in it)
  const dir = tmp()
  await createGame({ pitch: 'Switch off every lantern in the night market', dir: path.join(dir, 'g'), seeds: 2 })
  const g = path.join(dir, 'g')
  fs.mkdirSync(path.join(g, 'node_modules/@ozsarman'), { recursive: true }); fs.mkdirSync(path.join(g, 'node_modules/@clarity-js'), { recursive: true })
  fs.symlinkSync(REPO, path.join(g, 'node_modules/@ozsarman/clarityjs'), 'junction')
  fs.cpSync(path.join(REPO, 'packages/clarity-engine'), path.join(g, 'node_modules/@clarity-js/engine'), { recursive: true })
  const html = await X.exportGame({ dir: g, target: 'html' })
  assert.equal(html.by, 'esbuild'); assert.equal(html.files[0].name, 'lantern-night-market.html')
  const page = fs.readFileSync(path.join(html.out, html.files[0].name), 'utf8')
  assert.ok(page.includes('<script type="module">') && !/src="\.\/game\.js"/.test(page) && page.includes('mountGame') === false, 'one file, bundled')
  const itch = await X.exportGame({ dir: g, target: 'itch' })
  const z = X.unzip(fs.readFileSync(path.join(itch.out, itch.files[0].name)))
  assert.ok(z['index.html'] && z['game.js'], Object.keys(z).join())
  assert.ok(!/(src|href)="\//.test(z['index.html'].toString()), 'paths inside the zip are relative')
  const pwa = await X.exportGame({ dir: g, target: 'pwa' })
  const names = pwa.files.map((f) => f.name)
  for (const f of ['manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'register-sw.js', 'index.html']) assert.ok(names.includes(f), f)
  assert.match(fs.readFileSync(path.join(pwa.out, 'index.html'), 'utf8'), /rel="manifest"/)
  const desk = await X.exportGame({ dir: g, target: 'desktop' })
  assert.ok(desk.files.some((f) => f.name === 'main.cjs') && desk.files.some((f) => f.name === 'app/index.html'))
  assert.equal(JSON.parse(fs.readFileSync(path.join(desk.out, 'package.json'), 'utf8')).main, 'main.cjs')
  const cap = await X.exportGame({ dir: g, target: 'capacitor' })
  assert.equal(JSON.parse(fs.readFileSync(path.join(cap.out, 'capacitor.config.json'), 'utf8')).webDir, 'www')
  const quest = await X.exportGame({ dir: g, target: 'quest' })
  assert.equal(JSON.parse(fs.readFileSync(path.join(quest.out, 'manifest.webmanifest'), 'utf8')).display, 'fullscreen')
  await assert.rejects(X.exportGame({ dir: g, target: 'floppy' }), /No target "floppy"/)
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

// E2's gate: the bots finish every kit — each kit's example pitches, nobody touching them.
test('E2 gate: every kit\'s example pitches become games the bots finish', { timeout: 900000 }, () => {
  const rows = [], byKit = {}
  for (const k of kits()) {
    if (k.name === 'blank') continue
    byKit[k.name] = 0
    for (const p of k.examples) {
      const { game } = newGame({ pitch: p })
      assert.equal(game.kit, k.name, `"${p}" is read as ${game.kit}`)
      const r = fit(game, {}, { seeds: 4 })
      if (r.report.ok) byKit[k.name]++
      rows.push(`${r.report.ok ? 'ready' : 'NOT  '} ${k.name} "${game.title}"`)
    }
  }
  const total = Object.values(byKit).reduce((a, b) => a + b, 0)
  for (const [k, n] of Object.entries(byKit)) assert.ok(n >= 2, `${k}: ${n} of 3 ready\n${rows.join('\n')}`)
  assert.ok(total >= 23, `${total} of 25 ready\n${rows.join('\n')}`)
})

test('art: a game\'s own pictures stand for the kit\'s parts — a frame by time and by what the part is doing, mirrored, sized in cells; a part without one says so', () => {
  // a canvas stand-in that writes down what it is asked to draw
  const calls = [], c = { imageSmoothingEnabled: true, save() { calls.push('save') }, restore() { calls.push('restore') }, translate(x, y) { calls.push(`translate ${x},${y}`) }, scale(x, y) { calls.push(`scale ${x},${y}`) }, drawImage(img, ...a) { calls.push('draw ' + a.join() + (c.imageSmoothingEnabled ? ' smooth' : '')) } }
  const image = { width: 64, height: 32 }
  const art = createArt({ sheet: 'x.png', frame: [16, 16], fps: 10, sprites: { coin: [4, 5, 6], ground: 2, hero: { idle: 0, run: [1, 2, 3], size: [1, 2], fps: 20 } } }, { image })
  assert.equal(art.ready, true)
  assert.equal(art.draw(c, 'ground', 10, 20, 32, 32), true)
  assert.equal(calls.pop(), 'draw 32,0,16,16,10,20,32,32', 'frame 2 of a grid of 16s, into the box, with hard pixels')
  assert.equal(c.imageSmoothingEnabled, true, 'the canvas is left as it was')
  // frames in turn, ten a second; a key sets one coin off from the next
  const seen = [0, 0.1, 0.2, 0.3].map((t) => { art.draw(c, 'coin', 0, 0, 16, 16, { t }); return calls.pop().split(' ')[1].split(',')[0] })
  assert.deepEqual(seen, ['0', '16', '32', '0'], 'the second row of the sheet, one frame after another, round again')
  art.draw(c, 'coin', 0, 0, 16, 16, { t: 0, key: 1 }); assert.match(calls.pop(), /^draw 16,16,/)
  // what it is doing chooses the frames; something it has no frames for falls back to standing still
  art.draw(c, 'hero', 100, 100, 20, 20, { state: 'run', t: 0.05 })
  assert.equal(calls.pop(), 'draw 32,0,16,16,100,80,20,40', 'running at its own 20 a second; two cells high, standing on the box\'s lower edge')
  art.draw(c, 'hero', 100, 100, 20, 20, { state: 'swim' }); assert.match(calls.pop(), /^draw 0,0,16,16,/)
  // mirrored: drawn through a flip about the box
  calls.length = 0
  art.draw(c, 'ground', 10, 20, 32, 32, { flip: true })
  assert.deepEqual(calls, ['save', 'translate 42,20', 'scale -1,1', 'draw 32,0,16,16,0,0,32,32', 'restore'])
  assert.equal(art.draw(c, 'door', 0, 0, 16, 16), false, 'no picture for it: the kit draws its shape')
  assert.equal(art.has('coin') && !art.has('door'), true)
  // frames by name, and smoothed for painted art
  const named = createArt({ sheet: 'x.png', smooth: true, frames: { tree: [8, 4, 30, 40] }, sprites: { ledge: 'tree' } }, { image })
  named.draw(c, 'ledge', 0, 0, 10, 10); assert.equal(calls.pop(), 'draw 8,4,30,40,0,0,10,10 smooth')
  assert.equal(createArt(null), null); assert.equal(createArt({ sprites: {} }), null, 'no sheet: no art')
})

test('art in game.json: checked like the rest — a part the kit does not have, a thing a part does not do and a frame that is not there are told with what to write', () => {
  const good = base('platformer', [{ id: 'l1', map: ['@  D', '####'] }], { art: { sheet: 'a.png', frame: [16, 16], sprites: { hero: { idle: 0, run: [1, 2] }, coin: [3, 4], ground: 5 } } })
  assert.equal(validateGame(good).ok, true, JSON.stringify(validateGame(good).errors))
  assert.deepEqual(checkArt(good.art, 'platformer'), [])
  const by = (art, kit = 'platformer') => Object.fromEntries(checkArt(art, kit).map(([p, m, f]) => [p, m + (f ? ' → ' + f : '')]))
  let e = by({ frame: [16, 16], sprites: { dragon: 1, hero: { swim: 2, size: [1] }, coin: 'gold', ground: -1 } })
  assert.match(e['art.sheet'], /address of a picture/)
  assert.match(e['art.sprites.dragon'], /no part called "dragon" → one of hero, walker, coin/)
  assert.match(e['art.sprites.hero.swim'], /does not do "swim" → one of idle, run, jump, fall/)
  assert.match(e['art.sprites.hero.size'], /\[width, height\] in cells/)
  assert.match(e['art.sprites.coin'], /no frame is called "gold"/)
  assert.match(e['art.sprites.ground'], /not a frame/)
  e = by({ sheet: 'a.png', sprites: { ship: 0 } }, 'shmup')
  assert.match(e['art.frame'], /how the picture is cut/)
  e = by({ sheet: 'a.png', frames: { a: [0, 0, 8] }, sprites: { ship: 'a' } }, 'shmup')
  assert.match(e['art.frames.a'], /\[x, y, width, height\]/)
  assert.match(by({ sheet: 'a.png', frame: [8, 8] }, 'shmup')['art.sprites'], /which frames stand for which part of the game → "sprites": \{ "ship": 0 \}/)
  // through validateGame: an error has its line; a kit that draws by itself only warns
  const text = JSON.stringify({ ...good, art: { ...good.art, sprites: { dragon: 1 } } }, null, 2), v = validateGame(text)
  assert.equal(v.ok, false); assert.equal(v.errors[0].path, 'art.sprites.dragon'); assert.equal(typeof v.errors[0].line, 'number')
  const race = validateGame(base('racing', [{ id: 'l1', points: [[0, 0], [10, 0], [10, 10], [0, 10]], laps: 1 }], { art: good.art }))
  assert.match(race.warnings.find((w) => w.path === 'art').message, /racing kit draws its own shapes: art is read by platformer, top-down, shmup/)
  assert.deepEqual(Object.keys(ART_ROLES), ['platformer', 'top-down', 'shmup'])
})
