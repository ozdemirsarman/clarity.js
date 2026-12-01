import test from 'node:test'
import assert from 'node:assert/strict'
import {work} from './work.js'
const act=(s,key,value)=>work.apply(s,key,value)
const advance=s=>act(s,'wait')
const start=()=>act(work.initial(),'start')

test('first groups, route selection, train capacity and route warning',()=>{
  let s=start()
  s=act(s,'route',1)
  let n=act(s,'board')
  assert.equal(n.next,0)
  assert.equal(n.mistakes,1)
  n=work.pointer(n,{phase:'down',x:.25,y:.45})
  assert.equal(n.selected,0)
  n=act(n,'board')
  assert.deepEqual(n.onboard,[2,0])
  n=act(n,'route',1)
  n=act(n,'board')
  assert.deepEqual(n.onboard,[2,3])
  const amber=act(n,'depart')
  assert.equal(amber.delivered,0)
  assert.equal(amber.mistakes,2)
  n=act(n,'route',0);n=act(n,'board');n=act(n,'depart')
  assert.equal(n.delivered,4)
  assert.equal(n.points,24)
  assert.equal(work.view(n).b[2],1)
  assert.ok(work.view(advance(n)).b[2]<1)
})

test('the whole scheduled shift can be completed correctly through public actions',()=>{
  let s=start()
  const route=(i)=>{s=act(s,'route',i)}
  const board=()=>{const n=s.next;s=act(s,'board');assert.equal(s.next,n+1)}
  const depart=()=>{const n=s.delivered;s=act(s,'depart');assert.ok(s.delivered>n)}
  const waitUntil=(predicate)=>{let i=0;while(!predicate()&&i++<18)s=advance(s);assert.ok(predicate())}
  const signal=()=>!!work.view(s).c[2+s.selected]
  board();route(1);board();route(0);board();depart()
  route(1);waitUntil(()=>s.elapsed>=5);board();waitUntil(signal);depart()
  waitUntil(()=>s.elapsed>=9&&work.view(s).b[3]===0);board()
  route(0);waitUntil(()=>s.elapsed>=14);board();waitUntil(signal);depart()
  route(1);waitUntil(signal);depart()
  waitUntil(()=>s.elapsed>=23&&work.view(s).b[3]===0);board()
  route(0);waitUntil(()=>s.elapsed>=27);board();waitUntil(signal);depart()
  route(1);waitUntil(signal);depart()
  assert.equal(s.phase,3)
  assert.equal(s.delivered,16)
  assert.equal(s.mistakes,0)
  assert.ok(s.elapsed<=60)
  assert.equal(work.restore(work.save(s)).best,s.points)
  assert.equal(act(s,'again').phase,1)
})

test('pause and simulation speed, finite deadline, immutable best',()=>{
  let s=act(start(),'speed',2)
  s=work.tick(s,1);assert.equal(s.elapsed,2)
  s=act(s,'pause');assert.equal(work.tick(s,88),s)
  s=act(s,'resume');s=work.tick(s,100)
  assert.equal(s.elapsed,120);assert.equal(s.phase,4)
  assert.equal(act(s,'board'),s)
  assert.equal(work.restore({best:-1}).best,0)
})

test('a group stays together when the selected train has insufficient seats',()=>{
  let s=start()
  s=act(s,'board')
  s=act(s,'route',1);s=act(s,'board')
  s=act(s,'route',0);s=act(s,'board')
  s=act(s,'route',1);s=work.tick(s,9);s=act(s,'board')
  const n=act(s,'board')
  assert.equal(s.onboard[1],4)
  assert.equal(n.next,s.next)
  assert.equal(n.onboard,s.onboard)
  assert.equal(n.mistakes,s.mistakes+1)
})
