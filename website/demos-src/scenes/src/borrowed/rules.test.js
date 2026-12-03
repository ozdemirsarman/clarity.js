import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hours,beginning,drift,visit,summon} from './forest.js'
function run(s,seconds){for(let i=0;i<Math.ceil(seconds*60);i++)s=drift(s,1/60);return s}
test('three hours, each with its own visitor, and the light fades from one to the next',()=>{
 assert.deepEqual(hours.map(h=>h.species),['monarch','morpho','luna'])
 let s=beginning()
 assert.equal(s.species,'monarch');assert.equal(s.dawn,1)
 s=visit(s,1);assert.equal(s.species,'morpho');assert.equal(s.phase,1)
 const half=run(s,.4);assert.ok(half.dawn<1&&half.dawn>0&&half.dusk>0&&half.dusk<1,'between the two hours')
 const there=run(s,6);assert.ok(there.dusk>.99&&there.dawn<.01&&there.night<.01)
 assert.equal(visit(s,7),s,'an hour that does not exist changes nothing')
})
test('a call brings the visitor again and is remembered once; a paused forest does not move',()=>{
 let s=summon(summon(beginning()))
 assert.equal(s.call,2);assert.deepEqual(s.seen,['monarch'])
 s=summon(visit(s,2));assert.deepEqual(s.seen,['monarch','luna']);assert.equal(s.call,4)
 const held={...s,paused:true};assert.equal(drift(held,1),held)
 assert.equal(visit(held,0).paused,false,'choosing an hour starts the flight again')
})
test('reduced motion changes the hour quickly, and a long frame is one short step',()=>{
 const slow=drift(visit(beginning(),2),1/60),quick=drift(visit(beginning(true),2),1/60)
 assert.ok(quick.night>slow.night*2)
 assert.ok(Math.abs(drift(beginning(),5).time-.12)<1e-9)
})
