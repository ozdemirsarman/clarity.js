// A solid said in a few lines (@clarity-js/gl, solid.js): the language, the box worked out from the formula, the
// triangles and the check, the files, and the command.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { sdf } from '../../packages/clarity-gl/src/sdf.js'
import { readSolid, buildSolid, checkSolid, clearance, SolidError } from '../../packages/clarity-gl/src/solid.js'
import { thin } from '../../packages/clarity-gl/src/clusters.js'
import { solidGLB, solidPicture, solidPNG, readGLB, decodePNG } from '../../packages/clarity-gl/assets/index.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FLANGE = `
// a plate with four holes and a knob
w = 4
plate  = box w 0.4 2 | round 0.05 | color #8a8f98
holes  = cylinder 0.25 1 | at 1.5 0 0.6 | mirror xz
knob   = sphere 0.3 | on plate top -0.05 | color #e24a4a
expect holes 4
expect volume > 3.5
plate - holes + knob
`
const within = (got, want, share, what) => assert.ok(Math.abs(got - want) <= Math.abs(want) * share, `${what}: ${got}, and ${want} was expected (within ${share * 100}%)`)

test('solid, the language: parts and numbers by name, shapes moved and joined, what is expected; a line that cannot be read says which and why', () => {
  const r = readSolid(FLANGE)
  assert.deepEqual([Object.keys(r.parts), r.numbers, r.expects.map((e) => [e.what, e.op ?? null, e.value, e.line])], [['plate', 'holes', 'knob'], { w: 4 }, [['holes', null, 4, 7], ['volume', '>', 3.5, 8]]])
  // the plate is where it was said to be, the knob stands on its top (sunk 0.05), and a hole is empty
  assert.ok(r.shape.distance(0, 0, 0) < 0 && r.shape.distance(1.5, 0, 0.6) > 0 && r.shape.distance(-1.5, 0, -0.6) > 0)
  assert.deepEqual(r.parts.knob.extent().min.map((v) => +v.toFixed(3)), [-0.3, 0.2, -0.3])
  // with no line of its own, the solid is the last part named; a part named result is the solid
  assert.equal(readSolid('a = box 1 1 1\nb = sphere 2').shape.kind, 'sphere')
  assert.equal(readSolid('result = box 1 1 1\nb = sphere 2').shape.kind, 'box')
  // a + b + c is one joining of three, so that a soft seam is the same between all; degrees, not radians
  const j = readSolid('( sphere 1 + box 1 + cone 1 2 ) | smooth 0.2').shape
  assert.deepEqual([j.kind, j.kids.length, j.args.k], ['join', 3, 0.2])
  within(readSolid('box 2 1 1 | turn 0 90 0').shape.extent().max[2], 1, 1e-6, 'a quarter turn')
  const bad = (text, line, said) => assert.throws(() => readSolid(text), (e) => e instanceof SolidError && e.line === line && said.test(e.message), text)
  bad('box 1 2', 1, /box takes width height depth, or one size/)
  bad('a = box 1\nspere 1', 2, /"spere" is not a shape \(sphere, box, .*\) nor a part named above/)
  bad('a = box 1 1 1 | on b top', 1, /on is a part named above; there is no "b"/)
  bad('a = box 1\nb = box 1 | on a upwards', 2, /on a takes a side: top, bottom, right, left, front, back/)
  bad('box 1 1 1 -box 2 2 2', 1, /a cut is written with a space on both sides: a - b/)
  bad('box 1 1 1 | smooth 0.2', 1, /smooth softens the seam of shapes joined with \+ - &/)
  bad('sphere 1 | color red', 1, /color takes a colour as #rgb or #rrggbb/)
  bad('sphere 1 | repeat 1 0 0', 1, /repeat takes how many each way/)
  bad('expect holes many', 1, /expect holes is a number, not "many"/)
  bad('box = sphere 1', 1, /"box" is a word of the language/)
  bad('x = 3\nx', 2, /"x" is a number, and a shape was expected/)
  bad('sphere 0', 1, /a size is more than 0/)
  bad('( sphere 1 + box 1', 1, /a \( is not closed/)
  assert.throws(() => readSolid('// nothing here\n'), /there is no shape in this text/)
})

test('solid, the box from the formula: exact for plain shapes moved, rounded, mirrored and joined; never too small for a turned, twisted, repeated or cut one', () => {
  const r3 = (b) => [b.min.map((v) => +v.toFixed(3)), b.max.map((v) => +v.toFixed(3))]
  assert.deepEqual(r3(sdf.box([4, 0.4, 2]).round(0.05).extent()), [[-2.05, -0.25, -1.05], [2.05, 0.25, 1.05]])
  assert.deepEqual(r3(sdf.cylinder(0.25, 1).at([1.5, 0, 0.6]).mirror('xz').extent()), [[-1.75, -0.5, -0.85], [1.75, 0.5, 0.85]])
  assert.deepEqual(r3(sdf.union(sdf.sphere(1), sdf.box(1).at([3, 0, 0])).extent()), [[-1, -1, -1], [3.5, 1, 1]])
  assert.deepEqual(r3(sdf.intersect(sdf.sphere(1), sdf.plane(0)).extent()), [[-1, -1, -1], [1, 0, 1]])
  assert.deepEqual(r3(sdf.sphere(0.4).repeat([1, 0, 0], 2).extent()), [[-2.4, -0.4, -0.4], [2.4, 0.4, 0.4]])
  assert.equal(sdf.sphere(0.4).repeat([1, 0, 0]).extent().max[0], Infinity)
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  for (const s of [sdf.torus(1, 0.3).turn([0.7, 0.2, 1.1]).at([0.3, -1, 2]), sdf.box([1, 2, 0.5]).twist(1.2), sdf.sphere(0.4).repeat([1, 0, 1], 2), sdf.subtract(sdf.box(2), sdf.sphere(1.2)).smooth(0.2), sdf.capsule(2, 0.3).scale(1.5).turn([1, 0, 0.5]).shell(0.1)]) {
    const b = s.extent()
    let inside = 0
    for (let i = 0; i < 20000; i++) {
      const p = [0, 1, 2].map((a) => b.min[a] - 1 + rnd() * (b.max[a] - b.min[a] + 2))
      if (s.distance(...p) >= 0) continue
      inside++
      assert.ok(p.every((v, a) => v >= b.min[a] - 1e-6 && v <= b.max[a] + 1e-6), `${s.kind}: a point of the shape is outside its box`)
    }
    assert.ok(inside > 50, `${s.kind}: the trial met the shape (${inside})`)
  }
})

test('solid, made and checked: closed, one piece, the holes that were cut, its volume; far fewer triangles than the grid gave, and still the same solid', () => {
  const r = buildSolid(FLANGE), full = buildSolid(FLANGE, { tolerance: 0 })
  assert.deepEqual([r.ok, r.problems, r.report.pieces, r.report.holes, r.report.watertight], [true, [], 1, 4, true])
  assert.deepEqual(r.report.size.map((v) => +v.toFixed(2)), [4.1, 1.05, 2.1])
  assert.ok(full.report.triangles > 20000 && r.report.triangles < full.report.triangles / 5, `thinned: ${full.report.triangles} → ${r.report.triangles}`)
  within(r.report.volume, full.report.volume, 0.01, 'the thinned solid\'s volume')
  // what is drawn has a corner once for each side of a sharp edge; what is closed has every corner once
  assert.ok(r.mesh.position.length > r.closed.position.length)
  assert.equal(checkSolid(r.closed).watertight, true)
  assert.equal(r.mesh.color.length, r.mesh.position.length)
  for (let i = 0; i < r.mesh.normal.length; i += 3) within(Math.hypot(r.mesh.normal[i], r.mesh.normal[i + 1], r.mesh.normal[i + 2]), 1, 1e-3, 'a normal\'s length')
  // volumes against what arithmetic gives: a ball, and a block with a round hole through it
  within(buildSolid('sphere 1').report.volume, 4 / 3 * Math.PI, 0.01, 'a ball')
  const drilled = buildSolid('box 2 1 2 - cylinder 0.5 2\nexpect holes 1')
  assert.equal(drilled.ok, true)
  within(drilled.report.volume, 4 - Math.PI * 0.25, 0.015, 'a drilled block')
  // a torus has one hole, two that are linked have two and are two pieces
  assert.deepEqual([buildSolid('torus 1 0.25').report.holes, buildSolid('a = torus 1 0.2\nb = torus 1 0.2 | turn 90 0 0 | at 1 0 0\nexpect pieces 2\na + b').report.holes], [1, 2])
  // thin(): to a distance; a corner goes only onto one of its own kind
  const ball = sdf.sphere(1).mesh({ bounds: { min: [-1.1, -1.1, -1.1], max: [1.1, 1.1, 1.1] }, cell: 0.05 }), less = thin(ball.position, ball.index, { limit: 0.01 })
  assert.ok(less.index.length < ball.index.length / 2 && less.error <= 0.01 + 1e-9, `a ball thinned to a hundredth: ${ball.index.length / 3} → ${less.index.length / 3}, ${less.error}`)
  assert.equal(thin(ball.position, ball.index, { limit: 0.01, group: Int32Array.from({ length: ball.position.length / 3 }, (_, i) => i) }).index.length, ball.index.length, 'no two corners of a kind: nothing moves')
})

test('solid, what is wrong is said with where and how to mend it, and nothing is kept', () => {
  const said = (text, pattern, fix) => { const r = buildSolid(text); assert.equal(r.ok, false, text); assert.ok(r.problems.some((p) => pattern.test(p.what) && (!fix || fix.test(p.fix))), JSON.stringify(r.problems)); return r }
  const apart = said('plate = box 4 0.4 2\nknob = sphere 0.3 | on plate top 0.2\nplate + knob', /It is 2 separate pieces, and 1 was expected: a part does not touch the rest\. Near \(0, 0\.7, 0\)\./, /give it a small negative gap.*or say `expect pieces 2`/)
  assert.deepEqual(apart.problems[0].where.map((v) => +v.toFixed(1)), [0, 0.7, 0])
  said('plate = box 4 0.4 2\nhole = cylinder 0.25 0.2 | at 0 0.3 0\nexpect holes 1\nplate - hole', /It has 0 holes through it, and 1 was expected \(line 3\)/, /does not go all the way through/)
  said('box 1 1 1 - box 2 2 2', /Nothing is left/)
  said('sphere 1 & sphere 1 | at 5 0 0', /Nothing is left: the shapes crossed with & do not meet/)
  said('a = box 1 1 1\nb = box 1 1 1 | at 1.05 0 0\nexpect pieces 2\nexpect clearance a b >= 0.1\na + b', /a and b are 0\.05 apart at the nearest, and at least 0\.1 was expected \(line 4\)/)
  said('sphere 1\nexpect volume < 2', /Its volume is 4\.1\d+, and < 2 was expected/)
  said('a = box 1 1 1\nb = box 1 1 1 | at 0.5 0 0\nexpect pieces 2\na + b', /It is 1 piece, and 2 were expected: parts that were to stay apart have run together/)
  // a closed room inside is found (it is a piece that is inside out)
  said('sphere 1 - sphere 0.5\nexpect pieces 2', /A piece is inside out \(an empty room closed in the solid\)/)
  const gap = clearance(sdf.sphere(1), sdf.sphere(1).at([3, 0, 0]))
  within(gap.distance, 1, 0.02, 'two balls a unit apart'); within(gap.at[0], 1, 0.02, 'where they are nearest')
  assert.equal(clearance(sdf.sphere(1), sdf.sphere(1).at([1, 0, 0])).distance, 0)
})

test('solid, colours: a part keeps its colour; a hole drilled with a shape of no colour is the plate\'s colour inside, one cut with a painted shape takes that colour', () => {
  const r = readSolid('plate = box 4 0.4 2 | color #808080\nhole = cylinder 0.25 1\nslot = box 1 0.2 0.3 | at 0 0.2 -0.6 | color #0000ff\nknob = sphere 0.3 | on plate top -0.05 | color #ff0000\nplate - hole - slot + knob')
  const c = (x, y, z) => r.shape.colorAt(x, y, z).map((v) => +v.toFixed(2))
  const grey = sdf.box(1).color('#808080').colorAt(0, 0, 0).map((v) => +v.toFixed(2))
  assert.deepEqual(c(0.24, 0, 0), grey, 'the wall of the hole')
  assert.deepEqual(c(0, 0.11, -0.6), [0, 0, 1], 'the floor of the slot')
  assert.deepEqual(c(0, 0.5, 0), [1, 0, 0], 'the knob')
  // keep() by itself, in JavaScript and in the shader
  const cut = sdf.subtract(sdf.box(2).color('#ff0000'), sdf.sphere(1.2))
  assert.deepEqual([cut.colorAt(0.9, 0, 0), cut.keep().colorAt(0.9, 0, 0)], [[1, 1, 1], [1, 0, 0]])
  assert.match(cut.keep().glsl().code, /vec4 r\d+ = vec4\(r\d+\.rgb, r\d+\.a\);/)
  assert.throws(() => sdf.sphere(1).keep(), /keep\(\) is for a subtract/)
  // the same text is a shape <SDF> draws as it is
  assert.match(r.shape.glsl().code, /vec4 sdMap\(vec3 p\)/)
})

test('solid, the files: a .glb that reads back as it was written, and a picture from four sides in which each side shows the solid', () => {
  const r = buildSolid(FLANGE), glb = solidGLB(r.mesh, { name: 'flange', roughness: 0.4 }), back = readGLB(glb)
  const prim = back.json.meshes[0].primitives[0], acc = back.json.accessors
  assert.deepEqual([back.json.asset.version, back.json.nodes[0].name, Object.keys(prim.attributes), back.json.materials[0].pbrMetallicRoughness.roughnessFactor], ['2.0', 'flange', ['POSITION', 'NORMAL', 'COLOR_0'], 0.4])
  assert.deepEqual([acc[prim.attributes.POSITION].count, acc[prim.indices].count], [r.mesh.position.length / 3, r.mesh.index.length])
  assert.deepEqual(acc[prim.attributes.POSITION].min.map((v) => +v.toFixed(2)), [-2.05, -0.25, -1.05])
  const view = back.json.bufferViews[acc[prim.attributes.POSITION].bufferView], first = new Float32Array(back.bin.buffer.slice(back.bin.byteOffset + view.byteOffset, back.bin.byteOffset + view.byteOffset + 12))
  assert.deepEqual([...first], [...r.mesh.position.subarray(0, 3)])
  assert.ok(back.json.bufferViews.every((v) => v.byteOffset % 4 === 0))
  const pic = solidPicture(r.mesh, { size: 96 }), png = decodePNG(solidPNG(r.mesh, { size: 96 }))
  assert.deepEqual([pic.width, pic.height, pic.sides, png.width], [192, 192, ['front', 'right', 'top', 'corner'], 192])
  assert.deepEqual([...png.data.subarray(0, 64)], [...pic.data.subarray(0, 64)])
  const drawn = [0, 0, 0, 0], red = [0, 0, 0, 0], bg = [...pic.data.subarray(0, 3)]
  for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
    if (x === 96 || y === 96) continue
    const o = (y * 192 + x) * 4, q = (y < 96 ? 0 : 2) + (x < 96 ? 0 : 1)
    if (pic.data[o] !== bg[0] || pic.data[o + 1] !== bg[1] || pic.data[o + 2] !== bg[2]) drawn[q]++
    if (pic.data[o] > 150 && pic.data[o + 1] < 90 && pic.data[o + 2] < 90) red[q]++
  }
  assert.ok(drawn.every((n) => n > 150) && red.every((n) => n > 5), `each side shows the plate and its red knob: ${drawn} / ${red}`)
  assert.ok(drawn[2] > drawn[0] * 2, 'from above the plate is far larger than from the front')
})

test('solid, the command: clarity model checks, writes the .glb and the picture, and writes no model when the solid is wrong', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-solid-'))
  fs.mkdirSync(path.join(dir, 'node_modules/@ozsarman'), { recursive: true }); fs.mkdirSync(path.join(dir, 'node_modules/@clarity-js'), { recursive: true })
  fs.symlinkSync(REPO, path.join(dir, 'node_modules/@ozsarman/clarityjs'), 'junction')
  fs.cpSync(path.join(REPO, 'packages/clarity-gl'), path.join(dir, 'node_modules/@clarity-js/gl'), { recursive: true })   // (a copy: a linked package looks for the core beside its real place)
  fs.writeFileSync(path.join(dir, 'package.json'), '{ "name": "props", "type": "module" }')
  const cli = (args, input) => spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'model', ...args], { cwd: dir, encoding: 'utf8', input, env: { ...process.env, NO_COLOR: '1' } })
  fs.mkdirSync(path.join(dir, 'props')); fs.writeFileSync(path.join(dir, 'props/flange.solid'), FLANGE)
  const made = cli(['props/flange.solid', '--picture', 'props/flange.png'])
  assert.equal(made.status, 0, made.stderr)
  assert.match(made.stdout, /props\/flange\.glb\s+4\.1 × 1\.0[45]\d* × 2\.1 · \d+ triangles · 1 piece · 4 holes · volume 3\.9\d*/)
  assert.equal(readGLB(fs.readFileSync(path.join(dir, 'props/flange.glb'))).json.nodes[0].name, 'flange')
  assert.equal(decodePNG(fs.readFileSync(path.join(dir, 'props/flange.png'))).width, 512)
  const wrong = cli(['-', '--out', 'knob.glb', '--picture', 'knob.png'], 'plate = box 4 0.4 2\nknob = sphere 0.3 | on plate top 0.2\nplate + knob\n')
  assert.equal(wrong.status, 1)
  assert.match(wrong.stderr + wrong.stdout, /Not written: one thing is wrong with the solid\.[\s\S]*It is 2 separate pieces[\s\S]*A picture of it as it is: knob\.png/)
  assert.deepEqual([fs.existsSync(path.join(dir, 'knob.glb')), fs.existsSync(path.join(dir, 'knob.png'))], [false, true])
  const j = cli(['-', '--json', '--out', 'out/cube.glb'], 'box 1 1 1 | round 0.1\n'), told = JSON.parse(j.stdout)
  assert.deepEqual([j.status, told.ok, told.out, told.report.pieces, fs.existsSync(path.join(dir, 'out/cube.glb'))], [0, true, 'out/cube.glb', 1, true])
  const unread = cli(['-', '--json'], 'box 1 2\n')
  assert.deepEqual([unread.status, JSON.parse(unread.stdout).problems[0].what], [1, 'line 1: box takes width height depth, or one size'])
  assert.match(cli(['nothing.solid']).stderr, /There is no nothing\.solid/)
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-solid-bare-'))
  assert.match(spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'model', '-'], { cwd: bare, encoding: 'utf8', input: 'sphere 1\n' }).stderr, /clarity model needs @clarity-js\/gl in the project: npm install @clarity-js\/gl/)
  fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(bare, { recursive: true, force: true })
})
