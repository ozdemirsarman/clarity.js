// @clarity-js/export: what `clarity export godot` does without Chrome or Godot. Stage 2: what the scene is (its
// files, what each is called in Godot and what to keep of it, its page's parts and states) is found in the scene
// itself, with nothing written by hand about it; the scene's own code then goes to GDScript by js2gd, and the page's
// markup becomes a table of bindings, each with the state it reads. Stage 3: the game's own Godot files (the host, its
// gamepad, game.tscn) are made from templates. All of it is held to the files proven in Godot (test/skate/): a change
// in the tool that changes them shows here first. Stage 4: the scene is played in Node from a seed and written down
// (the one trace, the same for any scene), and the report names the carried functions the play never entered. The
// steps that need Chrome and Godot (the dumps, the import, the Godot test that plays the trace, the pictures) run on
// a machine that has them. Stage 5: a second scene written another way (Breakwater Run): a page with computed
// values, a <list> and a function written in its markup, a component with an effect, rules the page's whole state
// comes from, a best time kept in localStorage, and making functions whose per-frame code holds on to what the code
// that builds the meshes worked out: those things are taken from the play, their making is not carried.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { exportGodot, parseArgs, main, STEPS } from '../../packages/clarity-export/src/index.js'
import { padOf, suggestPad } from '../../packages/clarity-export/src/host.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const PKG = path.join(REPO, 'packages/clarity-export')
const SKATE = path.join(REPO, 'website/demos-src/scenes/src/skate')
const CONFIG = path.join(PKG, 'pilot/skate/clarity.export.json')
const BREAKWATER = path.join(REPO, 'website/demos-src/scenes/src/breakwater')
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
  // the pause has a key as well as its button (P), and the sound one (M): the pad's Start comes from it
  assert.equal(f.ui.pause.key, 'p')
  assert.deepEqual(f.ui.states.map((s) => s.also ?? []), [['key m'], ['key p'], [], []])
  // the game's own files, and the gamepad the page's keys suggest when the scene's folder has no file
  assert.deepEqual(f.host.files, ['skate_game.gd', 'skate_pad.gd', 'game.tscn'])
  assert.deepEqual(f.host.holder, { tag: 'World', part: 'as/world/World', file: 'World.clarity' })
  assert.deepEqual(f.host.pad.pad, { A: ' ', Start: 'p', stick: ['ArrowLeft', 'ArrowRight', 'ArrowUp'] })
  assert.deepEqual(f.host.pad.unbound, ['Escape', 'f', 'i', '?', 'm', 'c', 'r', 'x', 'a', 'd'])
  // the sound needs no file of rules any more: its clips are made as the scene is played
  assert.deepEqual([f.sound.file, f.sound.maker], ['sound.js', 'makeSkateSound'])
  assert.match(f.sound.from, /its clips are made as the scene is played/)
  assert.equal(f.play, null)      // --discover does not play the scene
  assert.deepEqual(r.steps, [])
  fs.rmSync(dir, { recursive: true, force: true })
})

test('Afterglow Skate: the code step carries every file as the pilot proved it, and the page table says what each binding reads', { timeout: 240000 }, () => {
  const dir = tmp()
  const r = exportGodot({ scene: SKATE, config: CONFIG, out: path.join(dir, 'project'), work: path.join(dir, 'work'), steps: ['code'] })
  assert.equal(r.error, undefined, r.error)
  // the camera is World's own (world_auto.gd): it is not lifted out on its own any more
  assert.deepEqual(r.carried, ['world_auto.gd', 'page_auto.gd', 'sky_auto.gd', 'roofs_auto.gd', 'rider_auto.gd', 'ride_auto.gd', 'sound_auto.gd'])
  // the file by hand holds only the pad's buttons the source cannot say, the app's id and a test of its own: nothing of the scene
  assert.deepEqual(r.found.fromFile, [])
  const p = r.found.host.pad
  assert.deepEqual(Object.keys(p.pad).filter((k) => p.from[k] === 'file'), ['stick', 'X', 'Y', 'Select'])
  assert.deepEqual(p.unbound, ['Escape', 'f', 'i', '?', 'm', 'r', 'ArrowUp', 'a', 'd'])
  assert.deepEqual(p.unknown, [])
  // the host, the gamepad and game.tscn: made, and the same as the ones proven in Godot (the pad says the same 645
  // keys and clicks as the one written by hand did, over 3,122 joypad events)
  for (const f of [...r.carried, 'page-bindings.json', 'skate_game.gd', 'skate_pad.gd', 'game.tscn']) {
    assert.equal(fs.readFileSync(path.join(dir, 'work/game', f), 'utf8'), fs.readFileSync(path.join(PKG, 'test/skate', f), 'utf8'), `${f} is not what the pilot proved`)
  }
  const table = JSON.parse(fs.readFileSync(path.join(dir, 'work/game/page-bindings.json'), 'utf8'))
  assert.deepEqual(table.state, ['settings', 'run', 'mode', 'tr', 'audible', 'cinema'])
  for (const b of [...table.bindings, ...table.children]) for (const s of b.reads) assert.ok(table.state.includes(s), `${b.fn} reads ${s}`)
  // the component in the page is handed `settings`, and functions: what those functions read does not count
  assert.deepEqual(table.children.map((c) => c.reads), [['settings']])
  // during a ride only the bindings that read `run` are worked out again
  assert.equal(table.bindings.filter((b) => b.reads.includes('run')).length, 13)
  // stage 4: the scene was played from a seed and written down, for Godot to play the same steps
  const trace = JSON.parse(fs.readFileSync(path.join(dir, 'work/game/play-trace.json'), 'utf8'))
  assert.deepEqual([trace.format, trace.version, trace.seed, trace.view], ['clarity-play-trace', 2, 20261224, [1280, 800]])
  assert.ok(trace.steps.length > 500 && trace.ticks > 120 * 60 && trace.seconds > 60, `${trace.steps.length} steps, ${trace.ticks} frames, ${trace.seconds} s`)
  // frames of other lengths too (another screen's pace, a stalled frame), each said as a fraction
  assert.deepEqual([...new Set(trace.steps.filter((s) => s.s[0] === 'time' && s.s.length === 4).map((s) => `${s.s[2]}/${s.s[3]}`))].sort(), ['1/144', '1/30', '1/4', '1/60', '1/90', '9/200'])
  // every part that takes a click was clicked
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'work/out/play-found.json'), 'utf8')).notClicked, [])
  const kinds = new Set(trace.steps.map((s) => s.s[0]))
  for (const k of ['look', 'time', 'click', 'press', 'key', 'screen', 'blur', 'hidden', 'resize', 'again', 'end']) assert.ok(kinds.has(k), `no ${k} step`)
  // skate's making functions are carried as code (their making hangs on nothing the meshes' code worked out): nothing is taken from the play
  assert.ok(r.found.code.every((c) => !c.taken) && !fs.existsSync(path.join(dir, 'work/game/made.json')))
  // what a person can do is what the scene itself says: its clicks, its keys, the part that collects touches
  const keysPlayed = new Set(trace.steps.filter((s) => s.s[0] === 'key').map((s) => s.s[2]))
  assert.deepEqual([...keysPlayed].sort(), [...r.found.ui.tried.keys].sort())
  assert.deepEqual(trace.surface.map((s) => [s[0], s[2]]), ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].map((t) => [t, 'as/touch']))
  assert.ok(trace.steps.some((s) => s.o?.includes('as/notes')), 'the dialog was never open')
  // what was written down: the page, the camera, the audio, what the code changes on what it draws
  assert.ok(trace.steps.some((s) => s.c?.some((c) => c[0] === 'place')) && trace.steps.some((s) => s.a?.some((c) => c[1] === 'play')))
  assert.ok(trace.watch.includes('2.1|u|tPose') && trace.steps.filter((s) => s.w).every((s) => s.w.length === trace.watch.length))
  const play = r.found.play
  // the six clips, in the order the play first made them
  assert.deepEqual([...play.clips].sort(), ['expansion-joint.wav', 'roof-wind.wav', 'steel.wav', 'tail-snap.wav', 'truck-impact.wav', 'urethane.wav'])
  for (const f of play.clips) assert.ok(fs.statSync(path.join(dir, 'work/out/skate/sound', f)).size > 44, f)
  // what the trace does not hold is said: carried functions the play never entered, an event by its part
  assert.ok(play.never.includes('Experience.clarity: reduced'), play.never.join(', '))
  assert.ok(play.never.some((n) => /^Experience\.clarity: on:lostpointercapture of /.test(n)), play.never.join(', '))
  assert.ok(!play.never.some((n) => /ride\.js|sound\.js: update|World\.clarity: draw/.test(n)), play.never.join(', '))
  assert.match(r.report, /played in Node from seed 20261224: \d+ steps/)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('Breakwater Run: computed values, a list, an effect, a best time kept, and what the making functions hold taken from the play', { timeout: 240000 }, () => {
  const dir = tmp()
  const r = exportGodot({ scene: BREAKWATER, config: path.join(PKG, 'pilot/breakwater/clarity.export.json'), out: path.join(dir, 'project'), work: path.join(dir, 'work'), steps: ['code'] })
  assert.equal(r.error, undefined, r.error)
  const f = r.found
  // the title is the page's own heading: the <Scene label> is a sentence about the picture
  assert.deepEqual([f.name.value, f.title.value, f.title.from, f.background.value, f.page], ['breakwater', 'Breakwater Run', '<h1> in Experience.clarity', '#28404a', 'BreakwaterRun'])
  assert.deepEqual(r.carried, ['world_auto.gd', 'page_auto.gd', 'port_auto.gd', 'vehicles_auto.gd', 'traffic_auto.gd', 'race_auto.gd', 'sound_auto.gd', 'exhibits_auto.gd', 'car_auto.gd'])
  // the making functions whose making could not be carried: their kept code is code, what it holds is taken from the play
  const taken = Object.fromEntries(f.code.filter((c) => c.taken).map((c) => [c.file, c.taken]))
  assert.deepEqual(taken, {
    'port.js': { createPort: ['root', 'tide', 'assets', 'geometries', 'dead', 'chunks', 'lens'] },
    'vehicles.js': { plate: ['texture', 'g'], createVehicles: ['root', 'player', 'other', 'car', 'uniforms', 'tag', 'otherTag', 'shadow', 'ghostShadow', 'spray'] },
    'traffic.js': { createTraffic: ['root', 'entries', 'geometries'] },
    // not called by any kept code: a name of createVehicles() holds the car it made, so its file comes along
    '../coinop/car.js': { createCar: ['root', 'conditions', 'lamps', 'body', 'windows', 'wiper', 'phase', 'last'] },
  })
  assert.match(f.code.find((c) => c.file === 'port.js').asCode, /new Section/)
  assert.match(f.code.find((c) => c.file === '../coinop/car.js').asCode, /held by a name taken from the play/)
  // the rules and the sound are carried as code, whole
  assert.ok(!f.code.find((c) => c.file === 'race.js').taken && !f.code.find((c) => c.file === 'sound.js').taken)
  const made = JSON.parse(fs.readFileSync(path.join(dir, 'work/game/made.json'), 'utf8'))
  assert.equal(made.format, 'clarity-made')
  assert.deepEqual(made.classes, { 'port.js#createPort': 'res://breakwater/game/port_auto.gd', 'vehicles.js#plate': 'res://breakwater/game/vehicles_auto.gd', 'vehicles.js#createVehicles': 'res://breakwater/game/vehicles_auto.gd',
    'traffic.js#createTraffic': 'res://breakwater/game/traffic_auto.gd', '../coinop/car.js#createCar': 'res://breakwater/game/car_auto.gd' })
  // a thing that hands back numbers only (a run of the race) is not a made thing; the two number plates are two
  assert.deepEqual(made.instances.map((i) => i.maker).filter((m) => !/Experience|World/.test(m)).sort(), ['../coinop/car.js#createCar', 'port.js#createPort', 'sound.js#makeAudio', 'traffic.js#createTraffic', 'vehicles.js#createVehicles', 'vehicles.js#plate', 'vehicles.js#plate'])
  const port = made.instances.find((i) => i.maker === 'port.js#createPort'), at = (v) => made.objects[v.$]
  // a node is told by its place under what the component draws; the list of sections holds each one's start and its node
  assert.deepEqual([at(port.closure.root).k, at(port.closure.root).path], ['node', [0]])
  assert.deepEqual(at(port.closure.chunks).v.map((c) => at(c).v.start), [-100, 0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100])
  assert.ok(at(port.closure.chunks).v.every((c) => at(at(c).v.node).k === 'node'))
  // what cannot be written down is said so, and no kept code holds it
  assert.equal(at(port.closure.sections).k, 'array'); assert.match(at(at(port.closure.sections).v[0]).why, /^a Section/)
  // the page: live when the part that is there only while it loads goes; no state that flips a class
  assert.deepEqual(f.ui.live, { component: 'World', part: 'bw/world/World', prop: 'onGraphics', index: 0, arg: 'live', gone: 'bw/world/poster' })
  assert.deepEqual(f.ui.skip.map((s) => s.part), ['bw/world', 'bw/world/poster'])
  assert.deepEqual(f.ui.later.map((l) => l.part), ['bw/top/topbuttons/button2', 'bw/count', 'bw/clock', 'bw/feedback', 'bw/intro2', 'bw/pause', 'bw/touch', 'bw/notes'])
  assert.deepEqual(f.ui.states, [])
  assert.deepEqual(f.ui.tried.keys, [' ', 'Enter', 'p', 'Escape', 'r', 'ArrowUp', 'w', 'ArrowDown', 's', 'ArrowLeft', 'a', 'ArrowRight', 'd'])
  assert.deepEqual(f.host.pad.pad, { A: ' ', stick: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], Start: 'p' })
  assert.deepEqual(f.lens, { exposure: 1.12, bloom: 0.2, threshold: 0.91, tone: 'hill', levels: 3, samples: 1, from: 'createLens({…}) in World.clarity' })
  // the page's table: the rows of the <list> have one part and one binding, which gives a value for each row
  const table = JSON.parse(fs.readFileSync(path.join(dir, 'work/game/page-bindings.json'), 'utf8'))
  assert.deepEqual(table.bindings.filter((b) => b.rows).map((b) => [b.part, b.kind, b.name]), [['bw/foot/gauges/revs/hot', 'attr', 'class']])
  assert.equal(table.parts['bw/foot/gauges/revs/hot'].rows, true)
  assert.deepEqual(table.state, ['s', 'muted', 'paused', 'graphics'])
  // a computed value is a function of the lifted script, its uses calls; an effect runs when the component is made and when it is handed its props
  const page = fs.readFileSync(path.join(dir, 'work/out/page.js'), 'utf8'), world = fs.readFileSync(path.join(dir, 'work/out/world.js'), 'utf8')
  assert.match(page, /function rev\(\)\{return \(rpm\(s\)\)\}/); assert.match(page, /rev\(\)>=\.875&&rev\(\)<=\.958/)
  assert.match(page, /function given_0_onGraphics\(value\)\{graphics=value\?'ready':'unavailable'\}/)
  assert.match(page, /\(slots\)\.map\(\(slot,_i\)=>/)
  assert.match(world, /function effect_0\(\)\{draw\(picture\)\}/); assert.match(world, /function props\(given\)\{[^}]*;effect_0\(\)\}/); assert.match(world, /\n effect_0\(\)\n return \{/)
  // the play: a race run to its end, its best time kept, the page put away and made again, the best time read back
  const trace = JSON.parse(fs.readFileSync(path.join(dir, 'work/game/play-trace.json'), 'utf8'))
  const phase = table.bindings.find((b) => b.name === 'data-phase').fn
  const phases = trace.steps.filter((s) => s.b && phase in s.b).map((s) => s.b[phase])
  assert.deepEqual(phases.slice(0, 4), ['ready', 'countdown', 'run', 'finish'])
  const kept = trace.steps.filter((s) => s.k)
  assert.ok(kept.length >= 1 && Number(kept[0].k['clarity.breakwater.pb.1']) > 20, JSON.stringify(kept.map((s) => s.k)))
  const again = trace.steps.findIndex((s) => s.s[0] === 'again')
  assert.ok(again > 0 && trace.steps.slice(again, again + 2).some((s) => Object.values(s.b ?? {}).some((v) => typeof v === 'string' && /^Personal best \d+:\d\d\.\d\d$/.test(v))), 'the best time was not read back when the page was made again')
  // a binding on a part that is not there has no value: the lane of a service vehicle when none is near
  const lane = table.bindings.find((b) => b.part === 'bw/clock/traffic' && b.kind === 'text').fn
  assert.ok(!trace.steps.some((s) => s.b?.[lane] === '!'))
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'work/out/play-found.json'), 'utf8')).notClicked, [])
  assert.deepEqual([...f.play.clips].sort(), ['coupe-engine.wav', 'rain-on-wet-tarmac.wav', 'timing-lamp-440.wav', 'timing-lamp-880.wav', 'transmission.wav'])
  // every file made is the one proven in Godot (test/breakwater/): the play test there came to 0 differ
  for (const g of [...r.carried, 'page-bindings.json', 'breakwater_game.gd', 'breakwater_pad.gd', 'game.tscn']) {
    assert.equal(fs.readFileSync(path.join(dir, 'work/game', g), 'utf8'), fs.readFileSync(path.join(PKG, 'test/breakwater', g), 'utf8'), `${g} is not what was proven in Godot`)
  }
  fs.rmSync(dir, { recursive: true, force: true })
})

test('the gamepad: suggested by the page\'s keys, the file over it button by button, and what the page does not know is said', () => {
  const found = { tried: { keys: ['Enter', 'q', 'ArrowUp', 'ArrowDown'] }, pause: { state: 'paused', sel: '[data-part="hud/pause"]', key: null } }
  const table = { events: [{ part: 'hud/pause', event: 'click' }, { part: 'hud/go', event: 'click' }] }
  assert.deepEqual(suggestPad(found), { A: 'Enter', Start: 'click hud/pause', stick: ['', '', 'ArrowUp', 'ArrowDown'] })
  const p = padOf(found, { B: 'q', Start: null, X: 'z', Y: 'click hud/gone', Select: 'click hud/go' }, table)
  assert.deepEqual(p.pad, { A: 'Enter', stick: ['', '', 'ArrowUp', 'ArrowDown'], B: 'q', X: 'z', Y: 'click hud/gone', Select: 'click hud/go' })
  assert.deepEqual(p.unknown, ['X: z (the page does not listen for it)', 'Y: click hud/gone (no part of that name takes a click)'])
  assert.deepEqual(p.unbound, [])
  assert.throws(() => padOf(found, { Z: 'q' }, table), /no button Z/)
  assert.throws(() => padOf(found, { stick: 'ArrowUp' }, table), /stick is the arrows/)
})
