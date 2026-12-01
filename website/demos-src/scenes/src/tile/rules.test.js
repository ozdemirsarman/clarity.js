import test from 'node:test'
import assert from 'node:assert/strict'
import {work} from './work.js'
const act=(s,key,value)=>work.apply(s,key,value)
const finish=s=>work.tick(act(s,'fire'),20)
test('all nine tiles support independent motif, pigment and clockwise quarter turns',()=>{
  let s=work.initial()
  const original=structuredClone(s.tiles)
  for(let i=0;i<9;i++){
    s=act(s,'tile',i)
    s=act(s,'motif',(original[i].motif+1)%3)
    s=act(s,'turn',(original[i].turn+1)%4)
    s=act(s,'palette',(original[i].palette+1)%3)
  }
  assert.ok(s.tiles.every((t,i)=>t.motif!==original[i].motif&&t.turn!==original[i].turn&&t.palette!==original[i].palette))
  assert.deepEqual(work.controls(s)[0].options.map(o=>o.tile.color),s.tiles.map(t=>t.palette))
})
test('temperature rises, holds and cools to ambient; maturity persists after cooling',()=>{
  let s=act(work.initial(),'fire')
  const stages=[],temperatures=[],mature=[]
  let passed=0
  while(s.phase!==4&&passed<15){
    const previous=s;s=work.tick(s,.05);passed+=.05
    const v=work.view(s)
    if(stages.at(-1)!==s.phase)stages.push(s.phase)
    if(s.phase===2)assert.equal(v.temperature,970)
    if(s.phase===3)mature.push(v.maturity)
    if(s.phase===1)temperatures.push(v.temperature)
    if(s.phase===4)assert.ok(work.checkpoint(s,previous))
  }
  assert.deepEqual(stages,[1,2,3,4])
  assert.ok(passed>5&&passed<9)
  assert.ok(temperatures.every((t,i,a)=>i===0||t>=a[i-1]))
  assert.ok(mature.every(n=>Math.abs(n)<1e-8))
  assert.equal(work.view(s).temperature,24)
  assert.equal(work.view(s).peak,970)
  assert.equal(work.view(s).quality,100)
})
test('underfire, balanced and overfire are distinct; glaze and hold alter maturity at fixed target',()=>{
  const base=work.initial()
  const low=finish(act(base,'target',880)),best=finish(base),high=finish(act(base,'target',1060))
  assert.equal(work.view(low).maturity,-1);assert.equal(work.view(high).maturity,1)
  assert.ok(work.status(low).includes('Underfired'));assert.ok(work.status(high).includes('Overfired'))
  assert.ok(work.status(best).includes('balanced'))
  assert.ok(work.view(finish(act(base,'hold',1))).maturity<work.view(finish(act(base,'hold',5))).maturity)
  assert.ok(work.view(finish(act(base,'glaze',1))).maturity<work.view(finish(act(base,'glaze',2))).maturity)
})
test('restoring a hot kiln resumes in phase; the last fired panel and new draft remain independent',()=>{
  let s=work.tick(act(work.initial(),'fire'),4)
  const hot=work.restore(JSON.parse(JSON.stringify(work.save(s))))
  assert.deepEqual(work.view(hot),work.view(s))
  s=work.tick(hot,20)
  assert.equal(s.phase,4)
  assert.equal(act(s,'motif',1),s)
  s=act(s,'edit');s=act(s,'motif',1)
  s=work.restore(work.save(s));s=act(s,'inspect')
  assert.equal(work.view(s).tiles[4].motif,0)
  s=act(s,'light',57);assert.equal(work.view(s).lightAngle,57)
  s=act(s,'back');assert.equal(work.view(s).tiles[4].motif,1)
})
test('rays select the front faces in reading order; the kiln and frame are outside',()=>{
  const s=work.initial()
  for(let i=0;i<9;i++){
    const x=-.63+(i%3-1)*.712,y=1.57+(1-Math.floor(i/3))*.712
    const p={phase:'down',ray:{origin:[x,y,4],direction:[0,0,-1]}}
    assert.equal(work.pointer(s,p).selected,i)
  }
  const outside={phase:'down',ray:{origin:[4,4,5],direction:[0,0,-1]}}
  assert.equal(work.pointer(s,outside),s)
})
