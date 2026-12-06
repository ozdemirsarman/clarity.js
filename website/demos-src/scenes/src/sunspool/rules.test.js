import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,advance,jump,cue,terraces} from './route.js'
const until=(r,fn)=>{for(let i=0;i<4200&&!fn(r);i++)advance(r,1/120);assert(fn(r))}
test('the film lands on every terrace, executes one full rotation and reaches the relay',()=>{
 const r=newRun(),hit=[];let turn=0
 while(r.time<24&&r.phase!=='finish'){const prior=r.lit;advance(r,1/120);if(r.lit>prior)hit.push(r.y);turn=Math.min(turn,r.spin);assert(Number.isFinite(r.y))}
 assert.deepEqual(hit,terraces.slice(1).map(t=>t.y));assert(turn<-6.27);assert.equal(r.phase,'finish')
})
test('manual miss returns to the last terrace and buffered jumps still complete the route',()=>{
 const r=newRun(false);assert.equal(jump(r),false);until(r,s=>s.miss===1);until(r,s=>s.phase==='run')
 for(let i=0;i<3;i++){
  until(r,s=>terraces[s.index].end-s.x<2.14);assert(jump(r));until(r,s=>s.phase==='flight')
  assert.equal(jump(r),false);until(r,s=>s.lit>i)
 }
 until(r,s=>cue(s)==='finish');assert.equal(r.miss,1)
})
