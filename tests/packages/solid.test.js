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
import { readSolid, buildSolid, checkSolid, sectionSolid, clearance, SolidError } from '../../packages/clarity-gl/src/solid.js'
import { thin } from '../../packages/clarity-gl/src/clusters.js'
import zlib from 'node:zlib'
import { solidGLB, solidPicture, solidPNG, solidSTL, solid3MF, solidSTEP, sectionSVG, sectionPicture, sectionPNG, readGLB, decodePNG } from '../../packages/clarity-gl/assets/index.js'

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
  bad('sphere 1 | repeat 1 0 0', 1, /repeat takes how many more each way/)
  bad('sphere 1 | ring 1', 1, /ring takes how many there are all the way round/)
  bad('sphere 1 | half up', 1, /half takes the side that is kept \(top, bottom, right, left, front, back\)/)
  bad('prism 1 2', 1, /prism takes 3 numbers \(width height depth\)/)
  bad('polygon 2 1 1', 1, /polygon takes how many sides it has \(3 to 24\)/)
  bad('box 1 1 1 | half top 2', 1, /half top: nothing of the shape is on that side of 2 \(it goes from -0\.5 to 0\.5 there\)/)
  bad('expect rooms some', 1, /expect rooms is a number/)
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
  const r = buildSolid(FLANGE), full = buildSolid(FLANGE, { tolerance: 0, sharp: false })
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
  assert.deepEqual(apart.problems[0].where.map((v) => +v.toFixed(1) + 0), [0, 0.7, 0])
  said('plate = box 4 0.4 2\nhole = cylinder 0.25 0.2 | at 0 0.3 0\nexpect holes 1\nplate - hole', /It has 0 holes through it, and 1 was expected \(line 3\)/, /does not go all the way through/)
  said('box 1 1 1 - box 2 2 2', /Nothing is left/)
  said('sphere 1 & sphere 1 | at 5 0 0', /Nothing is left: the shapes crossed with & do not meet/)
  said('box 1 1 1 - ( box 2 2 2 | at 0 0.2 0 )', /Nothing is left: there is no solid anywhere/, /crossed with & \(or cut with `half`\) do not meet/)
  said('a = box 1 1 1\nb = box 1 1 1 | at 1.05 0 0\nexpect pieces 2\nexpect clearance a b >= 0.1\na + b', /a and b are 0\.05 apart at the nearest, and at least 0\.1 was expected \(line 4\)/)
  said('sphere 1\nexpect volume < 2', /Its volume is 4\.1\d+, and < 2 was expected/)
  said('a = box 1 1 1\nb = box 1 1 1 | at 0.5 0 0\nexpect pieces 2\na + b', /It is 1 piece, and 2 were expected: parts that were to stay apart have run together/, /nearer than about 0\.0\d+ \(a cell and a half of the grid at this detail\), are one piece/)
  // a closed room inside is found (a surface of its own, inside out): not a piece, and said for what it is
  const room = said('sphere 1 - sphere 0.5', /There is an empty room closed inside the solid/, /`shell` makes a closed skin[\s\S]*or say `expect rooms 1`/)
  assert.deepEqual([room.problems.length, room.report.pieces, room.report.rooms], [1, 1, 1])
  assert.equal(buildSolid('sphere 1 - sphere 0.5\nexpect rooms 1').ok, true)
  said('box 1 1 1\nexpect rooms 1', /There are 0 closed rooms inside the solid, and 1 was expected \(line 2\)/)
  // what may only follow from another thing is said to
  assert.match(buildSolid('a = torus 1 0.2\nb = box 0.2 0.2 0.2 | at 3 0 0\na + b\nexpect holes 2').problems[1].fix, /^This may only follow from what is said above: mend that first\. Otherwise: A cut does not go/)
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

test('solid, edges as sharp as the formula has them: a box is twelve triangles and exactly its volume, turned or not; a rounded edge stays round; a rim is on its circle', () => {
  const tris = (text, o) => buildSolid(text, o).report
  const box = tris('box 2 1 1'), turned = tris('box 1.93 0.77 1.21 | turn 13 27 41'), soft = tris('box 1.93 0.77 1.21 | turn 13 27 41', { sharp: false })
  assert.deepEqual([box.triangles, +box.volume.toFixed(5), turned.triangles], [12, 2, 12])
  within(turned.volume, 1.93 * 0.77 * 1.21, 2e-5, 'a turned box, with its edges')
  assert.ok(soft.triangles > 500 && Math.abs(soft.volume - 1.93 * 0.77 * 1.21) > 1e-3, 'the same from the grid alone: its edges cut off, a cell wide')
  assert.deepEqual([tris('octahedron 1').triangles, tris('prism 2 1 0.5').volume], [8, 0.5])
  // every corner of what was made is on the solid's surface
  const plate = buildSolid('plate = box 4 0.4 2\nholes = cylinder 0.25 1 | at 1.5 0 0.6 | mirror xz\nplate - holes\nexpect holes 4'), P = plate.closed.position
  let off = 0
  for (let i = 0; i < P.length; i += 3) off = Math.max(off, Math.abs(plate.shape.distance(P[i], P[i + 1], P[i + 2])))
  assert.ok(plate.ok && off < plate.report.cell * 0.06, `a corner is ${off / plate.report.cell} of a cell from the surface`)
  within(plate.report.volume, 3.2 - 4 * Math.PI * 0.0625 * 0.4, 2e-3, 'a plate with four holes')
  // a rim: the corners that came to it are on its circle, and the lid is flat to it
  const can = buildSolid('cylinder 0.5 1', { tolerance: 0 }), C = can.closed.position
  let rim = 0, worst = 0
  for (let i = 0; i < C.length; i += 3) if (Math.abs(C[i + 1] - 0.5) < 1e-6) { const r = Math.hypot(C[i], C[i + 2]); worst = Math.max(worst, r - 0.5); if (Math.abs(r - 0.5) < can.report.cell * 0.05) rim++; }
  assert.ok(rim > 100 && Math.abs(worst) < can.report.cell * 0.05, `${rim} corners on the rim, the lid reaches ${worst / can.report.cell} of a cell past it`)
  within(can.report.volume, Math.PI / 4, 2e-4, 'a can, every triangle kept')
  // round 0.1 is round: the solid has the volume of a block with rounded edges, not of one with sharp ones
  within(tris('box 2 1 1 | round 0.1').volume, 2 + 0.2 * 5 + Math.PI * 0.01 * 4 + 4 / 3 * Math.PI * 0.001, 2e-3, 'a rounded block')
  // a flat side with a bay in it (the top of two walls and the one between them): its triangles cover it once, none over another
  const bay = buildSolid('side = box 0.02 1.8 0.3 | at 0.39 0 0 | mirror x\nback = box 0.8 1.8 0.02 | at 0 0 -0.14\nside + back').closed
  let over = 0, under = 0
  for (let t = 0; t < bay.index.length; t += 3) { const [a, b, c] = [bay.index[t] * 3, bay.index[t + 1] * 3, bay.index[t + 2] * 3], Q = bay.position; if ([a, b, c].some((v) => Math.abs(Q[v + 1] - 0.9) > 1e-4)) continue; const area = ((Q[b + 2] - Q[a + 2]) * (Q[c] - Q[a]) - (Q[b] - Q[a]) * (Q[c + 2] - Q[a + 2])) / 2; if (area > 0) over += area; else under -= area }
  assert.ok(under < 1e-6 && Math.abs(over - 0.0272) < 0.001, `the top of a bay: ${over} facing up (0.0272 is its area), ${under} facing down`)
  // a point: a cone's, where every corner near it came to stand, is there once
  const cone = buildSolid('cone 0.5 1').closed.position
  let tip = 0
  for (let i = 0; i < cone.length; i += 3) if (cone[i + 1] > 0.4999) tip++
  assert.equal(tip, 1)
})

test('solid, the language, further: a roof, a half, a ring of copies, a row round a shape that was moved, and the colour of each triangle', () => {
  const made = (text, o) => { const r = buildSolid(text, o); assert.deepEqual([r.ok, r.problems], [true, []], text); return r }
  // repeat: the copies stand round the shape where it is; wider than the step, they are joined one by one
  const row = made('box 2.12 0.3 1.52 | at 0 -0.45 0 | repeat 0 0.45 0 3\nexpect pieces 7').report
  assert.deepEqual([row.size.map((v) => +v.toFixed(2)), +row.min[1].toFixed(2), +row.volume.toFixed(3)], [[2.12, 3, 1.52], -1.95, +(7 * 2.12 * 0.3 * 1.52).toFixed(3)])
  assert.deepEqual(made('box 1 1 1 | repeat 0.8 0 0 2').report.size, [4.2, 1, 1])
  assert.throws(() => readSolid('box 1 1 1 | repeat 0.5 0.5 0.5 3'), /the copies overlap, and there are too many/)
  // ring: six holes round a disc and one in its middle
  assert.equal(made('disc = cylinder 1 0.2\nhole = cylinder 0.16 0.5 | at 0.6 0 0 | ring 6\ndisc - hole - cylinder 0.18 0.5\nexpect holes 7').report.holes, 7)
  assert.deepEqual(readSolid('sphere 0.1 | at 1 0 0 | ring 4 z').shape.extent().max.map((v) => +v.toFixed(3)), [1.1, 1.1, 0.1])
  // half: the side named is kept, cut through the middle or where said, and the flat of the cut has the shape's colour
  const bowl = made('sphere 0.3 | color #3377cc | half bottom')
  assert.deepEqual([bowl.report.pieces, +bowl.report.max[1].toFixed(4) + 0], [1, 0])
  within(bowl.report.volume, 2 / 3 * Math.PI * 0.027, 0.01, 'half a ball')
  assert.deepEqual(bowl.shape.colorAt(0, 0, 0).map((v) => +v.toFixed(2)), sdf.sphere(1).color('#3377cc').colorAt(0, 0, 0).map((v) => +v.toFixed(2)))
  assert.deepEqual([made('box 2 1 1 | half left 0.5').report.size, made('box 2 1 1 | half front').report.size, made('box 2 1 1 | half top 0.25').report.size], [[1.5, 1, 1], [2, 1, 0.5], [2, 0.25, 1]])
  assert.equal(+made('box 2 1 1 | half right 0.5').report.min[0].toFixed(4), 0.5)
  // what is left of a half knows how large it is: something set down on it stands on the cut
  assert.deepEqual(readSolid('a = sphere 1 | half bottom\nb = box 0.2 0.2 0.2 | on a top').parts.b.extent().min.map((v) => +v.toFixed(3) + 0), [-0.1, 0, -0.1])
  // shell: the wall is inside the surface (the shape stays its size), closed until it is opened; a cup is a shell with its top off
  const cup = made('cylinder 0.5 1 | shell 0.05 | half bottom 0.4'), skin = buildSolid('box 1 1 1 | shell 0.1')
  assert.deepEqual([cup.report.rooms, cup.report.size.map((v) => +v.toFixed(3)), skin.report.rooms, skin.report.size], [0, [1, 0.9, 1], 1, [1, 1, 1]])
  within(skin.report.volume, 1 - 0.8 ** 3, 1e-3, 'a box with a wall a tenth thick')
  assert.ok(cup.shape.distance(0, 0.2, 0) > 0 && cup.shape.distance(0.47, 0.2, 0) < 0 && cup.shape.distance(0, -0.47, 0) < 0, 'empty inside, with a wall and a floor')
  // polygon: six flat sides, a flat one to the front; across the flats it is narrower than across the corners
  const hex = made('polygon 6 0.5 0.2').report
  assert.deepEqual([hex.size.map((v) => +v.toFixed(3)), hex.triangles], [[1, 0.2, 0.866], 20])
  within(hex.volume, 6 * 0.25 * Math.sqrt(3) / 4 * 0.2, 1e-4, 'a six-sided bar')
  // turn: counter-clockwise seen from the far end of the axis; with several angles z is first
  const where = (t) => readSolid('sphere 0.1 | at 1 0 0 | ' + t).shape.extent().max.map((v) => +v.toFixed(2) + 0)
  assert.deepEqual([where('turn 0 0 90'), where('turn 0 90 0'), where('turn 0 90 90')], [[0.1, 1.1, 0.1], [0.1, 0.1, -0.9], [0.1, 1.1, 0.1]])
  // prism: a roof on a house, of its own colour
  const house = made('house = box 2 1.2 1.6 | color #d8c8a0\nroof = prism 2.3 0.9 1.9 | on house top -0.01 | color #a03020\nhouse + roof')
  assert.deepEqual(house.report.size, [2.3, 2.09, 1.9])
  assert.ok(house.shape.distance(0, 1.45, 0) < 0 && house.shape.distance(1, 1.4, 0) > 0, 'under the ridge there is roof, beside it there is air')
  // each triangle is one colour, the one the formula has there: two colours in the drawing, and none between
  const seen = new Set()
  for (let i = 0; i < house.mesh.color.length; i += 3) seen.add([...house.mesh.color.subarray(i, i + 3)].map((v) => v.toFixed(3)).join())
  assert.equal(seen.size, 2)
  for (let t = 0; t < house.mesh.index.length; t += 3) { const [a, b, c] = [...house.mesh.index.subarray(t, t + 3)].map((v) => [...house.mesh.color.subarray(v * 3, v * 3 + 3)].join()); assert.ok(a === b && b === c, 'a triangle of two colours') }
  // where a flat side lies in the grid, nothing is left over beside it
  assert.equal(checkSolid(bowl.closed).pieces.length, 1)
})

test('solid, cut through: the outline of the solid in a flat cut, what is cut out of it, its area; as a drawing and as a picture in the colours of the parts', () => {
  const r = buildSolid('plate = box 4 0.4 2 | color #808890\nholes = cylinder 0.25 1 | at 1.5 0 0.6 | mirror xz\nknob = sphere 0.3 | on plate top -0.05 | color #e24a4a\nplate - holes + knob\nexpect holes 4')
  const plan = sectionSolid(r.closed, { axis: 'y', at: 0.1 })
  assert.deepEqual([plan.axis, plan.at, plan.across, plan.up, plan.outlines.length, plan.outlines.map((o) => o.hole), plan.outlines[0].points.length], ['y', 0.1, 'x', 'z', 5, [false, true, true, true, true], 4])
  assert.deepEqual(plan.size.map((v) => +v.toFixed(4)), [4, 2])
  within(plan.area, 8 - 4 * Math.PI * 0.0625, 2e-3, 'the plate less its four holes')
  const front = sectionSolid(r.closed, { axis: 'z' }), side = sectionSolid(r.closed, { axis: 'x', at: 1.5 })
  assert.deepEqual([front.at, front.outlines.length, front.across, front.up, side.outlines.length, side.across], [0, 1, 'x', 'y', 3, 'z'])   // through the middle; at x = 1.5 the two holes leave three pieces of plate
  within(front.area, 4 * 0.4 + Math.PI * 0.09 * 0.93, 0.02, 'the plate and the knob on it')
  assert.deepEqual([sectionSolid(r.closed, { axis: 'y', at: 5 }).outlines.length, sectionSolid(r.closed, { axis: 'y', at: 5 }).area], [0, 0])
  assert.throws(() => sectionSolid(r.closed, { axis: 'w' }), /a cut faces along x, y or z/)
  const svg = sectionSVG(plan)
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 302"/)
  assert.match(svg, /fill-rule="evenodd"/); assert.match(svg, /y = 0\.1 · 4 × 2 \(x across, z up\) · area 7\.2\d+ · 4 cut out/)
  assert.equal(svg.match(/M/g).length, 5)
  // the picture: grey plate, red knob, and nothing where a hole is
  const pic = sectionPicture(r.shape, r.report, { axis: 'z', size: 200 }), at = (x, y) => [...pic.data.subarray((y * pic.width + x) * 4, (y * pic.width + x) * 4 + 3)]
  const px = (u, v) => at(Math.round(12 + (u - r.report.min[0]) * 176 / 4), Math.round(12 + (r.report.max[1] - v) * 176 / 4))
  const [grey, red, air] = [px(-1, 0), px(0, 0.5), px(1, 0.6)]
  assert.ok(grey[0] < 200 && Math.abs(grey[0] - grey[2]) < 30 && red[0] > 150 && red[1] < 100 && air.every((v) => v > 230), `${grey} / ${red} / ${air}`)
  assert.equal(decodePNG(sectionPNG(r.shape, r.report, { axis: 'y', size: 128 })).width, 128)
})

test('solid, files for a printer and a drawing program: an .stl that is closed, a .3mf with its colours, a .step in which a box is six sides, twelve edges and eight corners', () => {
  const r = buildSolid(FLANGE), n = r.closed.index.length / 3
  // .stl: standing on z, in millimetres when asked; every edge met by one going the other way
  const stl = Buffer.from(solidSTL(r.closed, { scale: 1000, name: 'flange' }))
  assert.deepEqual([stl.length, stl.readUInt32LE(80), stl.subarray(0, 5).toString() === 'solid'], [84 + n * 50, n, false])
  const edges = new Map(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (let t = 0; t < n; t++) {
    const c = [0, 1, 2].map((k) => [0, 1, 2].map((a) => stl.readFloatLE(84 + t * 50 + 12 + k * 12 + a * 4)))
    for (const p of c) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]) }
    for (let k = 0; k < 3; k++) { const key = c[k] + '>' + c[(k + 1) % 3]; edges.set(key, (edges.get(key) ?? 0) + 1) }
  }
  for (const [key, count] of edges) assert.equal(edges.get(key.split('>').reverse().join('>')), count, 'an edge with nothing across it')
  assert.deepEqual(hi.map((v, a) => Math.round((v - lo[a]) / 10)), [410, 210, 105])      // (x, what was depth, what was height)
  // .3mf: a zip of three files; the model's corners once, its triangles in two colours
  const zip = Buffer.from(solid3MF(r.closed, { shape: r.shape, name: 'flange' })), files = {}
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50;) { const size = zip.readUInt32LE(at + 18), name = zip.subarray(at + 30, at + 30 + zip.readUInt16LE(at + 26)).toString(), from = at + 30 + name.length; files[name] = zlib.inflateRawSync(zip.subarray(from, from + size)).toString(); assert.equal(zlib.crc32 ? zlib.crc32(files[name]) : zip.readUInt32LE(at + 14), zip.readUInt32LE(at + 14)); at = from + size }
  assert.deepEqual(Object.keys(files), ['[Content_Types].xml', '_rels/.rels', '3D/3dmodel.model'])
  const model = files['3D/3dmodel.model']
  assert.match(model, /<model unit="millimeter"/); assert.match(files['_rels/.rels'], /Target="\/3D\/3dmodel\.model"/)
  assert.deepEqual([model.match(/<vertex /g).length, model.match(/<triangle /g).length, model.match(/<base /g).length], [r.closed.position.length / 3, n, 2])
  assert.ok(model.includes('p1="0"') && model.includes('p1="1"') && /displaycolor="#[0-9A-F]{6}"/.test(model))
  // .step: what is flat is one side
  const cube = solidSTEP(buildSolid('box 2 1 1').closed, { name: 'cube' })
  assert.deepEqual([cube.solids, cube.sides, cube.edges, cube.corners, cube.rooms], [1, 6, 12, 8, 0])
  assert.match(cube.text, /^ISO-10303-21;\nHEADER;[\s\S]*FILE_SCHEMA\(\('AUTOMOTIVE_DESIGN[\s\S]*MANIFOLD_SOLID_BREP\('cube',#\d+\)[\s\S]*END-ISO-10303-21;\n$/)
  assert.match(cube.text, /CARTESIAN_POINT\('',\(1000\.,500\.,500\.\)\)/)
  // every line is there that another names, every edge is gone along once each way, every outline closes, and Euler's count is that of a solid with these holes
  const told = (text) => {
    const ents = new Map([...text.matchAll(/#(\d+)=(.*?);\n/g)].map((m) => [+m[1], m[2]])), of = (k) => [...ents].filter(([, b]) => b.startsWith(k + '('))
    for (const body of ents.values()) for (const m of body.matchAll(/#(\d+)/g)) assert.ok(ents.has(+m[1]), 'a line that is not there: #' + m[1])
    const way = new Map(), ends = (id) => { const [, e, s] = /ORIENTED_EDGE\('',\*,\*,#(\d+),\.(T|F)\.\)/.exec(ents.get(id)), [, a, b] = /EDGE_CURVE\('',#(\d+),#(\d+)/.exec(ents.get(+e)); way.set(e + s, (way.get(e + s) ?? 0) + 1); return s === 'T' ? [a, b] : [b, a] }
    const loops = of('EDGE_LOOP')
    for (const [, body] of loops) { const es = [...body.matchAll(/#(\d+)/g)].map((m) => ends(+m[1])); es.forEach((e, i) => assert.equal(e[1], es[(i + 1) % es.length][0], 'an outline that does not close')) }
    for (const [id] of of('EDGE_CURVE')) assert.deepEqual([way.get(id + 'T'), way.get(id + 'F')], [1, 1])
    const faces = of('ADVANCED_FACE').length
    return { faces, euler: of('VERTEX_POINT').length - of('EDGE_CURVE').length + faces - (loops.length - faces), solids: of('MANIFOLD_SOLID_BREP').length }
  }
  assert.deepEqual(told(cube.text), { faces: 6, euler: 2, solids: 1 })
  const plate = buildSolid('plate = box 4 0.4 2\nholes = cylinder 0.25 1 | at 1.5 0 0.6 | mirror xz\nplate - holes\nexpect holes 4'), step = solidSTEP(plate.closed)
  assert.deepEqual([told(step.text).euler, told(step.text).faces], [2 - 2 * 4, step.sides])
  assert.equal((step.text.match(/FACE_BOUND\(/g) ?? []).length, 8, 'the plate\'s two sides have four openings each')
  // two pieces are two solids; a closed room is left out, and said
  const two = solidSTEP(buildSolid('a = box 1 1 1\nb = sphere 0.4 | on a top 0.2\na + b\nexpect pieces 2').closed)
  assert.deepEqual([two.solids, told(two.text).euler, told(two.text).solids], [2, 4, 2])
  assert.deepEqual([solidSTEP(buildSolid('box 2 2 2 - box 1 1 1\nexpect rooms 1').closed).rooms, solidSTEP(buildSolid('box 2 2 2 - box 1 1 1\nexpect rooms 1').closed).sides], [1, 6])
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
  // each of the four has its name written in its corner
  const big = solidPicture(r.mesh, { size: 128 }), inked = (q) => { let k = 0; for (let y = 4; y < 16; y++) for (let x = 4; x < 48; x++) { const o = (((q >> 1) * 128 + y) * 256 + (q & 1) * 128 + x) * 4; if (big.data[o] === 110 && big.data[o + 1] === 110) k++ } return k }
  assert.ok([0, 1, 2, 3].every((q) => inked(q) > 30) && inked(3) > inked(2), `the names are written: ${[0, 1, 2, 3].map(inked)}`)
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
  // other files, by their endings; a cut; and what was said of them
  const more = cli(['props/flange.solid', '--out', 'out/flange.stl,out/flange.3mf', '--out', 'out/flange.step', '--scale', '100', '--section', 'y=0.1', '--json']), said = JSON.parse(more.stdout)
  assert.deepEqual([more.status, said.outs, said.section.file, said.section.outlines, said.section.cutOut, said.section.across, said.section.size], [0, ['out/flange.stl', 'out/flange.3mf', 'out/flange.step'], 'props/flange.section.png', 5, 4, 'x', [4.1, 2.1]])
  assert.deepEqual(JSON.parse(cli(['props/flange.solid', '--section', 'y=0.1', '--section', 'z', '--json']).stdout).sections.map((x) => x.file), ['props/flange.section.y0.1.png', 'props/flange.section.z.png'])
  assert.deepEqual([fs.readFileSync(path.join(dir, 'out/flange.stl')).readUInt32LE(80) > 100, fs.readFileSync(path.join(dir, 'out/flange.3mf')).readUInt32LE(0), fs.readFileSync(path.join(dir, 'out/flange.step'), 'utf8').startsWith('ISO-10303-21;'), decodePNG(fs.readFileSync(path.join(dir, 'props/flange.section.png'))).width > 300], [true, 0x04034b50, true, true])
  assert.equal(fs.existsSync(path.join(dir, 'props/flange.glb.bak')), false)
  const plain = cli(['props/flange.solid', '--out', 'out/f.stl', '--section', 'z', '--section-out', 'out/f.svg'])
  assert.match(plain.stdout, /out\/f\.stl\s+4\.1 × 1\.0[45]\d* × 2\.1[\s\S]*the solid stands on z, and one unit is 1000 mm \(--scale\)[\s\S]*Cut at z = 0: 1 outline · 4\.1 × 1\.0\d* \(x across, y up\) · area \d\.\d+: out\/f\.svg/)
  assert.match(fs.readFileSync(path.join(dir, 'out/f.svg'), 'utf8'), /^<svg /)
  assert.match(cli(['props/flange.solid', '--out', 'flange.obj']).stderr, /a solid is written as \.glb \(for a scene\), \.stl or \.3mf \(for a printer\) or \.step/)
  assert.match(cli(['props/flange.solid', '--section', 'up']).stderr, /--section takes the way the cut faces/)
  const unread = cli(['-', '--json'], 'box 1 2\n')
  assert.deepEqual([unread.status, JSON.parse(unread.stdout).problems[0].what], [1, 'line 1: box takes width height depth, or one size'])
  assert.match(cli(['nothing.solid']).stderr, /There is no nothing\.solid/)
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-solid-bare-'))
  assert.match(spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'model', '-'], { cwd: bare, encoding: 'utf8', input: 'sphere 1\n' }).stderr, /clarity model needs @clarity-js\/gl in the project: npm install @clarity-js\/gl/)
  fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(bare, { recursive: true, force: true })
})
