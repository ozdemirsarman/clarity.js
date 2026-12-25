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
// A third (Rose Meridian, one of eight scenes that share one Viewer): a page that only hands on to a component is read
// as that component; the rows of its <list> take clicks, it has a slider, a wheel and keys it only asks about.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { exportGodot, parseArgs, main, STEPS } from '../../packages/clarity-export/src/index.js'
import { padOf, suggestPad } from '../../packages/clarity-export/src/host.js'
import { readThrough } from '../../packages/clarity-export/src/wrapper.js'
import { classesPlayed } from '../../packages/clarity-export/src/godot.js'
import { translate, lensShaders, compatibilityShows, compatibilityMeant } from '../../packages/clarity-export/godot/tools/translate.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const PKG = path.join(REPO, 'packages/clarity-export')
const SKATE = path.join(REPO, 'website/demos-src/scenes/src/skate')
const CONFIG = path.join(PKG, 'pilot/skate/clarity.export.json')
const BREAKWATER = path.join(REPO, 'website/demos-src/scenes/src/breakwater')
const BOREAL = path.join(REPO, 'website/demos-src/scenes/src/boreal')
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
  // (a click on a row of its <list> and a computed value over two lines are carried since stage 5; these are not yet)
  assert.match(said.at(-1), /cannot yet: World\.clarity: .*forEach with more than the item/)
  assert.match(said.at(-1), /cannot yet: Experience\.clarity: .*the operator &/)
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
  assert.deepEqual(f.lens, { exposure: 1.12, bloom: 0.2, threshold: 0.91, tone: 'hill', levels: 3, samples: 1, dpr: 1.25, from: 'createLens({…}) in World.clarity' })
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

test('Rose Meridian (boreal): a page that only hands on is read as the component it draws; rows that take clicks, a slider, a wheel, keys it only asks about', { timeout: 240000 }, () => {
  const dir = tmp()
  // nothing is said by hand for this scene: there is no file for it at all
  const r = exportGodot({ scene: BOREAL, out: path.join(dir, 'project'), work: path.join(dir, 'work'), steps: ['code'] })
  assert.equal(r.error, undefined, r.error)
  const f = r.found
  // its name is written nowhere (no <Scene label>, the heading is worked out): the words of the page's <h1> as it first shows
  assert.deepEqual([f.name.value, f.title.value, f.title.from, f.background.value, f.page], ['boreal', 'Rose Meridian', "the page's <h1> as it first shows (pv/foot/word/h1)", '#12141f', 'RoseMeridian'])
  assert.deepEqual([f.fromFile, f.byHand], [[], null])
  assert.deepEqual(r.carried, ['world_auto.gd', 'page_auto.gd', 'works_auto.gd', 'stage_auto.gd', 'sound_auto.gd', 'sky_auto.gd', 'shore_auto.gd', 'graphics_auto.gd'])
  // Experience.clarity only draws <Viewer design factory poster/>: the page is Viewer's script and markup, given what Experience gives it
  assert.ok(f.notes.includes('the page only draws <Viewer>: it is carried as ../exhibit/Viewer.clarity, given what the page gives it (design, factory, poster)'), f.notes.join('\n'))
  const read = fs.readFileSync(path.join(dir, 'work/out/page-read.clarity'), 'utf8')
  assert.match(read, /^import \{World\} from "\.\.\/exhibit\/World\.clarity"\nimport \{makeSound\} from "\.\.\/exhibit\/sound\.js"/)
  assert.ok(!read.includes('Viewer') && /\ncomponent Experience\(\)\{\n/.test(read))
  assert.match(read, / const design=works\.find\(w=>w\.id==='boreal'\)\n const factory=\(createStage\)\n const reduce=matchMedia/)      // design={design} and poster={poster} are the page's own names already
  assert.deepEqual(f.host.holder, { tag: 'World', part: 'pv/world/World', file: '../exhibit/World.clarity' })
  // World draws <Primitive object={stage.root}/>: a thing of a name's
  assert.match(fs.readFileSync(path.join(dir, 'work/out/world.js'), 'utf8'), /return \{mount,cleanup,props,created:attach,scene:stage\.root\}/)
  // the sky's making paints a picture by code (new Uint8Array): what its update() holds is taken from the play
  assert.deepEqual(Object.fromEntries(f.code.filter((c) => c.taken).map((c) => [c.file, c.taken])), { 'sky.js': { createAurora: ['root', 'noise', 'weather', 'shell', 'glow', 'pleats'] } })
  // update(state, api) hands the scene's api to a function of another file (view): that call is kept and the file carried
  const gd = (g) => fs.readFileSync(path.join(dir, 'work/game', g), 'utf8')
  assert.match(gd('stage_auto.gd'), /\n\t\tBorealGraphics\.view\(api, s\.get\("aspect"\), /)
  assert.match(gd('graphics_auto.gd'), /api\.get\("camera"\)\.place\(eye, target\)/)
  assert.ok(f.code.find((c) => c.file === '../exhibit/graphics.js').keep === 'view(): *' && f.notCarried.includes('../seedpost/craftSolid.js'))
  // the page's table: a click on a row of the <list> says which row, and how many rows there are is asked of the page
  const table = JSON.parse(gd('page-bindings.json')), page = fs.readFileSync(path.join(dir, 'work/out/page.js'), 'utf8')
  assert.deepEqual(table.events.filter((e) => e.rows).map((e) => [e.part, e.event]), [['pv/foot/instrument/tabs/button', 'click']])
  assert.equal(table.parts['pv/foot/instrument/tabs/button'].count, 'count_0')
  assert.match(page, /function count_0\(\)\{return \(design\.presets\)\.length\}\n function on_\d+\(e,row_\)\{const i=row_;change\(i\)\}/)
  assert.deepEqual(table.parts['pv/foot/instrument/slider/input'].input, { type: 'range', min: '0', max: '100', step: '1' })
  // the keys: those the handler names, then those it only asks about (/^[1-3]$/.test(k), k.startsWith('arrow'))
  assert.deepEqual(f.ui.tried.keys, ['Escape', 'm', 'i', 'f', 'p', ' ', 'Home', 'ArrowLeft', 'ArrowRight', 'ArrowUp', '1', '2', '3', 'ArrowDown'])
  assert.deepEqual(f.host.pad.pad, { A: ' ', Start: 'p', stick: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] })
  assert.match(gd('page_auto.gd'), /JS\.regex_test\("\^\[1-3\]\$", "", k\)/); assert.match(gd('page_auto.gd'), /JS\.str_\(k\)\.begins_with\("arrow"\)/)
  // data taken out of a list may lack a field (design.toggle), a table with names is asked by name (recipes[id]), a list is emptied (splice)
  assert.match(gd('page_auto.gd'), /JS\.truthy\(design\.get\("toggle"\)\)/); assert.match(gd('sound_auto.gd'), /BorealSound\.recipes\.get\(id\)/); assert.match(gd('sound_auto.gd'), /for v in JS\.splice\(beds, 0\.0\):/)
  assert.deepEqual(f.ui.states.map((s) => s.name), ['audible', 'paused', 'tr', 'cinema'])
  assert.deepEqual(f.ui.live, { component: 'World', part: 'pv/world/World', prop: 'onMode', index: 0 })
  // the play: every row clicked, the slider set, the wheel turned and two fingers on the layer that hears it
  const trace = JSON.parse(gd('play-trace.json')), steps = trace.steps.map((s) => s.s)
  assert.deepEqual(trace.surface.map((s) => [s[0], s[2]]), ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel'].map((t) => [t, 'pv/touch']))
  assert.deepEqual([...new Set(steps.filter((s) => s[0] === 'click' && s[1] === 'pv/foot/instrument/tabs/button').map((s) => s[2]))].sort(), [0, 1, 2])
  const set = steps.filter((s) => s[0] === 'press' && s[2] === 'input')
  assert.ok(set.length >= 3 && set.every((s) => s[1] === 'pv/foot/instrument/slider/input' && /^\d+$/.test(s[3].value) && Number(s[3].value) <= 100), JSON.stringify(set.slice(0, 4)))
  assert.ok(steps.some((s) => s[0] === 'screen' && s[1] === 'wheel' && Math.abs(s[4].deltaY) === 100) && steps.some((s) => s[0] === 'screen' && s[4]?.pointerId === 2))
  assert.deepEqual([...new Set(steps.filter((s) => s[0] === 'key').map((s) => s[2]))].sort(), [...f.ui.tried.keys].sort())
  const notes = JSON.parse(fs.readFileSync(path.join(dir, 'work/out/play-found.json'), 'utf8'))
  assert.deepEqual(notes.notClicked, [])
  assert.deepEqual([...f.play.clips].sort(), ['air.wav', 'cue0.wav', 'cue1.wav', 'cue2.wav', 'resonance.wav'])
  // the camera is asked for its angle when the scene starts and again when the page is made again (a new camera)
  const again = trace.steps.findIndex((s) => s.s[0] === 'again')
  assert.ok(trace.steps[0].c?.[0][0] === 'perspective' || trace.steps.slice(0, 3).some((s) => s.c?.some((c) => c[0] === 'perspective')))
  assert.ok(again > 0 && trace.steps[again].c?.some((c) => c[0] === 'perspective'), 'the page made again did not ask its new camera for its angle')
  // every file made is the one proven in Godot (test/boreal/): the play test there came to 0 differ
  for (const g of [...r.carried, 'page-bindings.json', 'boreal_game.gd', 'boreal_pad.gd', 'game.tscn']) {
    assert.equal(gd(g), fs.readFileSync(path.join(PKG, 'test/boreal', g), 'utf8'), `${g} is not what was proven in Godot`)
  }
  fs.rmSync(dir, { recursive: true, force: true })
})

test('a page that only hands on: read through, or said why not; a page with markup of its own is left as it is', () => {
  const dir = tmp(), w = (name, text) => { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), text); return path.join(dir, name) }
  w('shared/Frame.clarity', `import {Node} from '@clarity-js/gl'\nimport {tone} from './tone.js'\nimport './frame.css'\ncomponent Frame(title,make,loud){\n state on=false\n const stage=make()\n onMount{tone(title)}\n render{<main class="fr"><h1>{title}</h1></main>}\n}\n`)
  // what it hands on becomes names of the page's; the component's imports are found from where the page is; one both import is written once
  const page = w('scene/Experience.clarity', `import {Frame} from '../shared/Frame.clarity'\nimport {Node} from '@clarity-js/gl'\nimport {build} from './build.js'\ncomponent Experience(){\n const title='A'+'B'\n render{<Frame title={title} make={build} loud/>}\n}\n`)
  const r = readThrough(page, { repo: REPO })
  assert.deepEqual(r.through, [{ tag: 'Frame', file: path.join(dir, 'shared/Frame.clarity'), given: ['title', 'make', 'loud'] }])
  assert.equal(r.text, `import {tone} from "../shared/tone.js"\nimport "../shared/frame.css"\nimport {Node} from '@clarity-js/gl'\nimport {build} from './build.js'\ncomponent Experience(){\n\n const title='A'+'B'\n const make=(build)\n const loud=true\n state on=false\n const stage=make()\n onMount{tone(title)}\n render{<main class="fr"><h1>{title}</h1></main>}\n\n}\n`)
  // a page with markup of its own, and one that draws a component that is not the scene's own
  assert.equal(readThrough(w('own/Experience.clarity', `import {Frame} from '../shared/Frame.clarity'\ncomponent Experience(){\n render{<div><Frame title="x"/></div>}\n}\n`), { repo: REPO }), null)
  assert.equal(readThrough(w('gl/Experience.clarity', `import {Scene} from '@clarity-js/gl'\ncomponent Experience(){\n render{<Scene label="x"/>}\n}\n`), { repo: REPO }), null)
  // what cannot be read through is said, not guessed around
  const why = (text) => readThrough(w('no/Experience.clarity', text), { repo: REPO }).why
  assert.match(why(`import {Frame} from '../shared/Frame.clarity'\ncomponent Experience(){\n state n=0\n render{<Frame title={n}/>}\n}\n`), /has state, effects or onMount of its own/)
  assert.match(why(`import {Frame} from '../shared/Frame.clarity'\ncomponent Experience(){\n const stage=1\n render{<Frame title="x"/>}\n}\n`), /both call something stage/)
  assert.match(why(`import {Frame} from '../shared/Frame.clarity'\ncomponent Experience(){\n render{<Frame title="x" colour="red"/>}\n}\n`), /hands it colour, which Frame does not take/)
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

test('the picture: what Godot\'s Compatibility renderer does to a written colour is undone before it is written', () => {
  // as that renderer shows a colour written as it is: a dark one darker, a faint one not at all
  assert.equal(Math.round(compatibilityShows(51 / 255) * 255), 50)
  assert.equal(compatibilityShows(4 / 255), 0)
  assert.equal(compatibilityShows(6 / 255), 0)
  // and as it shows the one written for it: the colour meant, all the way down to black
  for (let v = 0; v <= 255; v++) assert.ok(Math.abs(compatibilityShows(compatibilityMeant(v / 255)) * 255 - v) < 1e-3, `${v} of 255 comes back as itself`)
  assert.ok(compatibilityShows(compatibilityMeant(0.4 / 255)) * 255 > 0.39, 'a light too faint for one step of 255 is still there to be added up')
  assert.equal(compatibilityMeant(7), compatibilityMeant(1))
  // the shader says the same: the screen's branch goes through it, with the numbers of the function above
  const made = translate({ vertex: 'in vec3 position; uniform mat4 projectionMatrix, viewMatrix; void main(){ gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragment: 'out vec4 pixel; void main(){ pixel = vec4(.02, .01, .03, 0.); }', blend: 'add', depthWrite: false, cull: 'none' }, { position: { size: 3 }, others: [] })
  assert.match(made.code, /ALBEDO = OUTPUT_IS_SRGB \? clarity_screen_as_meant\(pixel\.rgb\) : clarity_screen_to_linear\(pixel\.rgb\);/)
  assert.match(made.code, /for \(int i = 0; i < 3; i\+\+\) \{ x -= \(x \* \(x \* \(x \* 0\.305306011 \+ 0\.682171111\) \+ 0\.012522878\) - light\) \/ \(x \* \(x \* 0\.915918033 \+ 1\.364342222\) \+ 0\.012522878\); \}/)
  assert.match(made.code, /ALPHA = 1\.0;/)
})

test('the lens: a scene drawn through one writes its light, and the lens\'s own shaders are the steps of fx.js', () => {
  const scene = { vertex: 'in vec3 position; void main(){ gl_Position = vec4(position, 1.); }', fragment: 'out vec4 pixel; void main(){ pixel = vec4(4., .01, .03, 0.); }', blend: 'add', depthWrite: false, cull: 'none' }
  const mesh = { position: { size: 3 }, others: [] }
  const through = translate(scene, mesh, {}, { exposure: 1.12, tone: 'hill' }).code
  assert.match(through, /uniform bool clarity_light = false;/)
  assert.match(through, /if \(clarity_light\) \{ ALBEDO = OUTPUT_IS_SRGB \? clarity_light_as_meant\(pixel\.rgb\) : max\(pixel\.rgb, vec3\(0\.0\)\); \}\n else \{ vec3 clarity_shown = clarity_lens\(pixel\.rgb\);/)
  // light is not cut off at 1: only the colour of the screen is
  assert.match(/vec3 clarity_light_as_meant[^}]*\}/.exec(through)[0], /c = max\(c, vec3\(0\.0\)\);/)
  // a scene without a lens knows nothing of one
  assert.doesNotMatch(translate(scene, mesh).code, /lens|clarity_light/)

  // the steps, held to the renderer's own source: the same text once its names are Godot's
  const fx = fs.readFileSync(path.join(REPO, 'packages/clarity-gl/src/fx.js'), 'utf8')
  const names = { tSrc: 'picture', tColor: 'picture', tBloom: 'glow', tLow: 'low', tHigh: 'high', vUv: 'UV', uTexel: 'texel', uThreshold: 'threshold', uKnee: 'knee', uSpread: 'spread', uExposure: 'exposure', uVignette: 'vignette', uGrain: 'grain', uTime: 'time', gl_FragCoord: 'FRAGCOORD' }
  const plain = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\b\w+\b/g, (w) => names[w] ?? w).replace(/\bo = vec4/g, 'COLOR = vec4').replace(/first > 0\.5|uFirst > 0\.5/g, 'first').replace(/\s+/g, '').replace(/,0\.0\),1\.0\);/g, ',vec3(0.0)),1.0);')
  const body = (s, head) => { const i = s.indexOf('{', s.indexOf(head)); let d = 0, j = i; do { if (s[j] === '{') d++; else if (s[j] === '}') d--; j++ } while (d); return s.slice(i, j) }
  const chunk = (name) => { const i = fx.indexOf(`const ${name} = /* glsl */`); return fx.slice(i, fx.indexOf('`;', i)) }
  const made = lensShaders({ tone: 'hill' })
  for (const f of ['float luma', 'vec3 pre', 'void main']) assert.equal(plain(body(made.down, f.replace('main', 'fragment'))), plain(body(chunk('BLOOM_DOWN'), f)), `down: ${f}`)
  assert.equal(plain(body(made.up, 'void fragment')), plain(body(chunk('BLOOM_UP'), 'void main')))
  assert.equal(plain(body(made.film, 'float hash12')), plain(body(fx.slice(fx.indexOf('hash: /* glsl */')), 'float hash12')))
  assert.match(plain(body(made.film, 'void fragment')), /c\*=exposure\*\(1\.0-vignette\*dot\(d,d\)\*2\.0\);/)
  assert.ok(plain(fx).includes('c*=exposure*(1.0-vignette*dot(d,d)*2.0);'), 'createLens still takes the exposure and the corners so')
  // each film curve is its own; one it does not know is the materials' own
  assert.notEqual(lensShaders({ tone: 'aces' }).film, made.film)
  assert.notEqual(lensShaders({ tone: 'none' }).film, made.film)
  assert.equal(lensShaders({}).film, made.film)
})

test('a class the markup works out: every value the play gave it, for the page to be measured under', () => {
  const bindings = [
    { part: 'a/bar', kind: 'attr', name: 'class', rows: true, fn: 'bind_1' },
    { part: 'a/note', kind: 'attr', name: 'class', fn: 'bind_2' },
    { part: 'a/same', kind: 'attr', name: 'class', fn: 'bind_3' },
    { part: 'a/note', kind: 'attr', name: 'style', fn: 'bind_4' },
    { part: 'a/note', kind: 'text', slot: 0, fn: 'bind_5' },
  ]
  const trace = { steps: [
    { s: ['look'], b: { bind_1: ['hot ', '', ''], bind_2: 'note ', bind_3: 'still', bind_4: 'left:3%', bind_5: 'go' } },
    { s: ['time', 4], b: { bind_1: ['hot ', 'hot  window', 'limit'], bind_2: null } },
    { s: ['time', 4], b: { bind_2: 'note green' } },
    { s: ['end'] },
  ] }
  assert.deepEqual(classesPlayed(bindings, trace), { 'a/bar': ['', 'hot', 'hot window', 'limit'], 'a/note': ['note', 'note green'] })
  assert.deepEqual(classesPlayed(bindings, { steps: [] }), {})
})

test('a component with actions, a style{} and a computed value in brackets is lifted as plain JavaScript', async () => {
  const dir = tmp(), file = path.join(dir, 'Lamp.clarity'), out = path.join(dir, 'lamp.mjs')
  fs.writeFileSync(file, `component Lamp(step){
 state level=.2
 state on=false
 computed picture=({level,on})
 action change(value){level=Math.min(1,value)}
 action async later(){change(step)}
 function toggle(){on=!on;change(level+step)}
 render{<p class="lamp" on:click={toggle()}>{picture.level}</p>}
 style {
  .lamp{color:#fff}
  .lamp::after{content:"}"}
 }
}
`)
  const lift = spawnSync(process.execPath, [path.join(PKG, 'tools/component-of.mjs'), file, out, '--page', path.join(dir, 'table.json')], { encoding: 'utf8', env: { ...process.env, CLARITY_REPO: REPO } })
  assert.equal(lift.status, 0, lift.stdout + lift.stderr)
  const text = fs.readFileSync(out, 'utf8')
  assert.match(text, /^ function change\(value\)\{level=Math\.min\(1,value\)\}$/m)
  assert.match(text, /^ async function later\(\)\{change\(step\)\}$/m)
  assert.match(text, /^ function picture\(\)\{return \(\(\{level,on\}\)\)\}$/m)
  assert.doesNotMatch(text, /style|\.lamp|\baction\b/)
  // and it does what the component does: the words before and after its click
  const lamp = (await import(pathToFileURL(out).href)).Lamp(.5)
  assert.equal(lamp.bind_0(), .2)
  lamp.on_0({})
  assert.equal(lamp.bind_0(), .7)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('the workshops (nine scenes that share one Studio): the page is read as the Studio it hands on to', () => {
  const nine = ['darkroom', 'marble', 'press', 'puppet', 'radio', 'stained', 'tile', 'transit', 'wind']
  for (const s of nine) {
    const r = readThrough(path.join(REPO, `website/demos-src/scenes/src/${s}/Experience.clarity`), { repo: REPO })
    assert.equal(r?.why, undefined, `${s}: ${r?.why}`)
    assert.deepEqual(r.through.map((t) => t.tag), ['Studio'], s)
  }
})
