// @clarity-js/export: what `clarity export godot` does without Chrome or Godot. Stage 2: what the scene is (its
// files, what each is called in Godot and what to keep of it, its page's parts and states) is found in the scene
// itself, with nothing written by hand about it; the scene's own code then goes to GDScript by js2gd, and the page's
// markup becomes a table of bindings, each with the state it reads. Both are held to the files the pilot's run proved
// in Godot (test/skate/): a change in the tool that changes them shows here first. The steps that need Chrome and
// Godot (the dumps, the import, the six Godot tests) run on a machine that has them.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { exportGodot, parseArgs, main, STEPS } from '../../packages/clarity-export/src/index.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const PKG = path.join(REPO, 'packages/clarity-export')
const SKATE = path.join(REPO, 'website/demos-src/scenes/src/skate')
const CONFIG = path.join(PKG, 'pilot/skate/clarity.export.json')
const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-export-')))

test('the arguments: values, flags, the scene', () => {
  const o = parseArgs(['scenes/skate', '--out', 'x', '--no-check', '--steps', 'code,build', '--name', 'A Game', '--discover'])
  assert.deepEqual(o, { _: ['scenes/skate'], out: 'x', noCheck: true, steps: 'code,build', name: 'A Game', discover: true })
  assert.throws(() => parseArgs(['--out']), /--out needs a value/)
  assert.deepEqual(STEPS, ['dump', 'page', 'sound', 'code', 'build', 'import', 'test'])
})

test('clarity export: Godot only, for now; --discover says what a scene is and what cannot be carried yet', async () => {
  const said = []
  const quiet = { log: (m) => said.push(m), err: (m) => said.push(m) }
  assert.equal(await main(['unity'], quiet), 1)
  assert.match(said.at(-1), /comes after Godot/)
  const dir = tmp()
  // Vesper Mere: found from its own source, and what the tool still has to learn is said, not guessed around
  assert.equal(await main(['godot', path.join(REPO, 'website/demos-src/scenes/src/vesper'), '--discover', '--out', path.join(dir, 'vesper')], quiet), 1)
  assert.match(said.at(-1), /"Vesper Mere" \(<Scene label> in World\.clarity\); #071825/)
  assert.match(said.at(-1), /cannot yet: .*<list> is not carried yet/)
  const cli = spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'export', 'help'], { encoding: 'utf8' })
  assert.match(cli.stdout, /clarity export godot <scene folder>/)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('Afterglow Skate: everything run.sh knew by hand is found in the scene', { timeout: 60000 }, () => {
  const dir = tmp()
  const r = exportGodot({ scene: SKATE, out: path.join(dir, 'project'), work: path.join(dir, 'work'), discover: true })
  assert.equal(r.error, undefined, r.error)
  assert.equal(r.ok, true)
  const f = r.found
  assert.deepEqual([f.name.value, f.title.value, f.background.value, f.page], ['skate', 'Afterglow Skate', '#302c76', 'AfterglowSkate'])
  assert.deepEqual(f.fromFile, [])
  assert.deepEqual(f.code.map((c) => [c.file, c.as, c.out]), [
    ['World.clarity', 'SkateWorld', 'world_auto.gd'], ['Experience.clarity', 'SkatePage', 'page_auto.gd'],
    ['sky.js', 'SkateSky', 'sky_auto.gd'], ['roofs.js', 'SkateRoofs', 'roofs_auto.gd'], ['rider.js', 'SkateRider', 'rider_auto.gd'],
    ['ride.js', 'res://skate/game/ride_auto.gd', 'ride_auto.gd'], ['sound.js', 'SkateSound', 'sound_auto.gd']])
  // what to keep: what a function gives back, but not a promise of pictures the exporter carried as data
  assert.match(f.code.find((c) => c.file === 'rider.js').keep, /^createRider\(\): root, update, dispose \(left out: ready, a promise\)$/)
  assert.match(f.code.find((c) => c.file === 'sound.js').keep, /^makeSkateSound\(\): set, update, silence, dispose$/)
  // roofs.js imports another scene's file, but the code it keeps never reaches it
  assert.deepEqual(f.notCarried, ['../seedpost/craftSolid.js', '../caldera/land.js'])
  // the page, tried in Node
  assert.equal(f.ui.root, 'as')
  assert.deepEqual(f.ui.live, { component: 'World', part: 'as/world/World', prop: 'onLoad', index: 0 })
  assert.deepEqual(f.ui.skip.map((s) => s.part), ['as/world', 'as/poster', 'as/touch'])
  assert.deepEqual(f.ui.later.map((l) => [l.part, l.open ?? null, l.close ?? null]), [['as/caption/span', null, null], ['as/notes', 'as/foot/console/options/help', 'as/notes/div/button']])
  assert.deepEqual(f.ui.states.map((s) => [s.name, s.go]), [['audible', 'click [data-part="as/head/tools/sound"]'], ['paused', 'click [data-part="as/head/tools/pause"]'],
    ['tr', 'click [data-part="as/head/tools/locale"]'], ['cinema', 'key f']])
  assert.equal(f.ui.pause.sel, '[data-part="as/head/tools/pause"]')
  assert.deepEqual([f.sound.file, f.sound.maker, f.sound.rules], ['sound.js', 'makeSkateSound', 'ride.js'])
  assert.deepEqual(r.steps, [])
  fs.rmSync(dir, { recursive: true, force: true })
})

test('Afterglow Skate: the code step carries every file as the pilot proved it, and the page table says what each binding reads', { timeout: 120000 }, () => {
  const dir = tmp()
  const r = exportGodot({ scene: SKATE, config: CONFIG, out: path.join(dir, 'project'), work: path.join(dir, 'work'), steps: ['code'] })
  assert.equal(r.error, undefined, r.error)
  // the camera is World's own (world_auto.gd): it is not lifted out on its own any more
  assert.deepEqual(r.carried, ['world_auto.gd', 'page_auto.gd', 'sky_auto.gd', 'roofs_auto.gd', 'rider_auto.gd', 'ride_auto.gd', 'sound_auto.gd'])
  // the file by hand holds only what stages 3 and 4 take over: nothing of the scene
  assert.deepEqual(r.found.fromFile, [])
  for (const f of [...r.carried, 'page-bindings.json']) {
    assert.equal(fs.readFileSync(path.join(dir, 'work/game', f), 'utf8'), fs.readFileSync(path.join(PKG, 'test/skate', f), 'utf8'), `${f} is not what the pilot proved`)
  }
  const table = JSON.parse(fs.readFileSync(path.join(dir, 'work/game/page-bindings.json'), 'utf8'))
  assert.deepEqual(table.state, ['settings', 'run', 'mode', 'tr', 'audible', 'cinema'])
  for (const b of [...table.bindings, ...table.children]) for (const s of b.reads) assert.ok(table.state.includes(s), `${b.fn} reads ${s}`)
  // the component in the page is handed `settings`, and functions: what those functions read does not count
  assert.deepEqual(table.children.map((c) => c.reads), [['settings']])
  // during a ride only the bindings that read `run` are worked out again
  assert.equal(table.bindings.filter((b) => b.reads.includes('run')).length, 13)
  fs.rmSync(dir, { recursive: true, force: true })
})
