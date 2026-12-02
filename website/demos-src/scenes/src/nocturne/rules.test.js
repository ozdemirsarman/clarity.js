import test from 'node:test'
import assert from 'node:assert/strict'
import {createWalk, advanceWalk, walkAction, PAWS, printLife} from './motion.js'

const run = (start, seconds, hz = 60) => {
  let s = start
  for (let i = 0; i < Math.round(seconds*hz); i++) s = advanceWalk(s, 1/hz)
  return s
}

test('four anatomical contacts follow gait order and leave independent impressions', () => {
  let s = createWalk()
  const last = s.footfalls, order = []
  for (let i = 0; i < 480; i++) {
    const old = s
    s = advanceWalk(s, 1/120)
    if (s.footfalls === old.footfalls) continue
    const stamp = s.prints.at(-1), leg = PAWS[stamp.foot]
    const f = (stamp.t-old.time)/(s.time-old.time)
    const x = old.x + f*(s.x-old.x), z = old.z + f*(s.z-old.z)
    assert.ok(Math.abs(stamp.x - (x + Math.cos(stamp.heading)*leg.x - Math.sin(stamp.heading)*leg.z)) < 1e-6)
    assert.ok(Math.abs(stamp.z - (z + Math.sin(stamp.heading)*leg.x + Math.cos(stamp.heading)*leg.z)) < 1e-6)
    order.push(stamp.foot)
  }
  assert.deepEqual(order.slice(0,8), [3,1,2,0,3,1,2,0])
  assert.equal(s.footfalls - last, order.length)
  const fast = run(walkAction(createWalk(),'pace',1), 20)
  const slow = run(walkAction(createWalk(),'pace',0), 20)
  assert.ok(fast.footfalls - last > 2.7 * (slow.footfalls-last))
  assert.ok(fast.prints.every(mark => fast.time-mark.t <= printLife))
  assert.ok(fast.prints.length < 72)
})

test('sniffs a light behind its starting pose, settles, then resumes its drawn trail', () => {
  const trail = [{x:1,z:2},{x:-1,z:2},{x:-1,z:0}]
  let s = walkAction(createWalk(),'route',trail)
  s = walkAction(s,'lure',{x:-2.3,z:-1.5})
  const original = s
  while(s.time < 10 && s.status !== 'Investigating') s = advanceWalk(s, 1/60)
  assert.equal(s.status,'Investigating')
  const nose = {x:s.x+.85*Math.cos(s.heading), z:s.z+.85*Math.sin(s.heading)}
  assert.ok(Math.hypot(nose.x-s.lure.x, nose.z-s.lure.z)<.24)
  assert.equal(s.found,1)
  s = run(s,1)
  assert.ok(s.activity<.06 && s.sniff>.96)
  s = run(s,2)
  assert.equal(s.status,'Following trail')
  assert.equal(s.lure,null)
  assert.deepEqual(s.route,trail)
  assert.equal(original.time,0)
  assert.equal(original.footfalls,createWalk().footfalls)
})

test('a dense closed gesture covers its full extent when reduced and loops across its starting point', () => {
  const dense = Array.from({length:170}, (_,i)=>({x:2*Math.cos(i*.031),z:1.6*Math.sin(i*.031)}))
  dense.push({...dense[0]})
  let s = walkAction(createWalk(),'route',dense)
  assert.equal(s.route.length,32)
  assert.ok(s.route.some(p=>p.z < -1.45))
  assert.ok(s.route.some(p=>p.x < -1.95))
  s = run(s,34)
  assert.ok(s.laps>=2)
  assert.equal(s.mode,'trail')
  const cleared=walkAction(s,'clear')
  assert.deepEqual(cleared.route,[])
  assert.equal(cleared.status,'Roaming')
  assert.equal(cleared.footfalls,s.footfalls)
})

test('same gait runs at 30 and 120 Hz; pausing preserves exact position, footprints and light envelope', () => {
  const p = walkAction(createWalk(),'lure',{x:3,z:3})
  const a = run(p,12,30), b = run(p,12,120)
  for (const prop of ['x','z','time','stride','heading','footfalls','found']) assert.ok(Math.abs(a[prop]-b[prop])<1e-8)
  const held = walkAction(a,'pause',true)
  assert.equal(advanceWalk(held,4),held)
  assert.equal(walkAction(held,'pause').paused,false)
  assert.ok(advanceWalk(p,.1).charge<p.charge)
})

test('unusable coordinates and short gestures preserve the current trail', () => {
  const s = walkAction(createWalk(),'route',[{x:-1,z:-1},{x:2,z:1}])
  for (const bad of [null,{},[{x:NaN,z:0}],[{x:1,z:0},{x:1.015,z:.01}]]) assert.equal(walkAction(s,'route',bad),s)
  assert.equal(walkAction(s,'lure',{x:1,z:Infinity}),s)
  assert.deepEqual(walkAction(s,'lure',{x:100,z:-99}).lure,{x:6.5,z:-6.5})
  assert.equal(walkAction(s,'zoom',-1).zoom,0)
  assert.equal(walkAction(s,'palette',10).palette,2)
  assert.equal(advanceWalk(s,NaN),s)
})

test('even a two-point trail turns around at both ends before counting a lap', () => {
  let s=walkAction(createWalk(),'route',[{x:0,z:0},{x:2.5,z:0}])
  let min=0,max=0,returned=false
  for(let i=0;i<720;i++) {
    s=advanceWalk(s,1/60); min=Math.min(min,s.x); max=Math.max(max,s.x)
    if (s.laps>0) returned=true
    if (!returned && s.waypoint===0) assert.equal(s.laps,0)
  }
  assert.ok(max>2.3 && min<.1 && returned)
})

test('walks a path as one smooth line: no snap turns at its points, no slowing where it need not', () => {
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a))
  const loop = Array.from({length:18}, (_,i)=>({x:2.4*Math.cos(i*Math.PI/9), z:1.6*Math.sin(i*Math.PI/9)}))
  for (const start of [createWalk(), walkAction(createWalk(),'pace',1), walkAction(createWalk(),'route',loop)]) {
    let s = run(start, 3), change = 0, most = 0, last = null, slow = Infinity, fast = 0
    for (let i = 0; i < 600; i++) {
      const n = advanceWalk(s, 1/60), rate = turn(n.heading - s.heading) * 60
      if (last !== null) change += Math.abs(rate - last)
      last = rate; most = Math.max(most, Math.abs(rate)); slow = Math.min(slow, n.velocity); fast = Math.max(fast, n.velocity); s = n
    }
    // the old walk turned in jerks at every point of the path: ~15 rad/s of change a second and 2.7 rad/s turns
    assert.ok(change / 10 < 2 && most < 2.2, 'smooth turning: ' + (change / 10).toFixed(2) + ' ' + most.toFixed(2))
    assert.ok(slow > .95 * fast, 'an even pace on a gentle path: ' + slow.toFixed(3) + ' ' + fast.toFixed(3))
  }
})

test('a paw on the ground stays where it came down while the body walks and turns over it', async () => {
  const {createRig} = await import('./felineRig.js')
  const rig = createRig()
  const room = (s, p) => [s.x + Math.cos(s.heading)*p[0] - Math.sin(s.heading)*p[2], s.z + Math.sin(s.heading)*p[0] + Math.cos(s.heading)*p[2]]
  let s = run(createWalk(), 2); rig.update(s)
  let was = rig.contacts.map(c => room(s, c)), phase = PAWS.map(f => ((s.stride - f.phase)%1 + 1)%1)
  const slips = []
  for (let i = 0; i < 600; i++) {
    s = advanceWalk(s, 1/60); rig.update(s)
    const now = rig.contacts.map(c => room(s, c))
    for (let k = 0; k < 4; k++) {
      const ph = ((s.stride - PAWS[k].phase)%1 + 1)%1, down = .62 - .08*s.pace
      if (ph < down && phase[k] < down && phase[k] <= ph) slips.push(Math.hypot(now[k][0]-was[k][0], now[k][1]-was[k][1]) * 60)
      phase[k] = ph
    }
    was = now
  }
  slips.sort((a, b) => a - b)
  assert.ok(slips[slips.length >> 1] < 1e-9)
  assert.ok(slips[Math.floor(slips.length * .9)] < .5, 'nine in ten frames a planted paw is still or nearly (the old rig: 1.36 m/s): ' + slips[Math.floor(slips.length * .9)])
})
