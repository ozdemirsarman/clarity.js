import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRun,ignite,tick,shift,steer,spacing,length,rpm,sector} from './race.js'
function finish(style,frame=1/60){
 let s=ignite(newRun())
 for(let i=0;i<10000&&s.phase!=='finish';i++){s=tick(s,frame);if(style==='timed'){if(s.distance>480&&s.lane===0)s=steer(s,1);if(rpm(s)>.901)s=shift(s)}}
 return s
}
test('timed shifts beat the dock rival and the first-gear run finishes behind',()=>{
 const won=finish('timed'),lost=finish('idle')
 assert.ok(won.won&&!lost.won);assert.equal(won.perfect,5);assert.equal(won.distance,length);assert.equal(won.best,won.elapsed)
 assert.equal(ignite(won).best,won.elapsed);assert.equal(ignite(won).distance,0);assert.equal(ignite(won).gear,1)
})
test('stable race length and result at different update rates',()=>{
 const a=finish('timed',1/30),b=finish('timed',1/120)
 assert.equal(a.won,b.won);assert.ok(Math.abs(a.elapsed-b.elapsed)<.12)
})
test('gearbox lock, redline protection, discrete lanes and slipstream contact',()=>{
 const running={...newRun(),phase:'run',speed:55,foe:14}
 const g=shift(running);assert.equal(g.gear,2);assert.equal(g.perfect,1);assert.equal(shift(g).gear,2)
 const h={...g,lock:0,speed:88};assert.equal(shift(h,-1).gear,2)
 let lane=steer(steer(running,1),1);assert.equal(lane.lane,1)
 for(let i=0;i<10;i++)lane=tick(lane,1/60)
 assert.ok(lane.x>0&&lane.x<spacing)
 const near=tick({...running,lane:1,x:spacing,foe:3.1},1/60);assert.ok(near.contact>0)
 const drafting=tick({...running,lane:1,x:spacing},1/60);assert.ok(drafting.draft>0)
 assert.equal(sector(400),1);assert.equal(sector(890),2)
})

test('working vehicles move predictably, enforce spacing and permit a lane-change pass',()=>{
 const original={...newRun(),phase:'run',elapsed:12,distance:625,speed:210,gear:5}
 const following=tick(original,1/20);assert.ok(following.speed<=37.08+.001)
 assert.ok(following.traffic[1].d-following.distance>=4.849)
 assert.equal(original.traffic[1].d,505)
 let clear={...following,x:spacing,lane:1};for(let i=0;i<180;i++)clear=tick(clear,1/60)
 assert.ok(clear.distance>clear.traffic[1].d)
})
