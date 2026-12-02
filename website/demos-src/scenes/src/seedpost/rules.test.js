import test from 'node:test'
import assert from 'node:assert/strict'
import {openRoute,advance,command,stations,bellTimes,bellLane,currentPoint,nextBell,readBook} from './route.js'
function fly(s,steer){
  s=command(s,'dispatch')
  for(let i=0;i<4000&&s.phase==='sailing';i++){
    const next=nextBell(s)
    if(next>=0)s=command(s,'trim',steer(s.from,next))
    s=advance(s,1/60)
  }
  assert.equal(s.phase,'arrived')
  return s
}
test('Three real landings close the circuit and stamp every addressed letter',()=>{
 let s=openRoute()
 for(let i=0;i<3;i++){
   s=fly(s,bellLane);assert.equal(s.to,(i+1)%3);assert.equal(s.stamps,3)
   const {x,y,z}=stations[s.to];assert.deepEqual([s.x,s.y,s.z],[x,y,z])
 }
 assert.deepEqual(s.marks,[3,3,3]);assert.equal(readBook({dock:s.to,marks:s.marks}).dock,0)
})
test('Missing a bell still delivers the letter and a return run preserves the best score',()=>{
 let s=fly(openRoute(),()=>1)
 assert.equal(s.stamps,1);assert.equal(s.marks[1],1)
 s=fly(openRoute({dock:0,marks:[1,3,0]}),()=>-1)
 assert.equal(s.marks[1],3)
})
test('Pause freezes gusts and transport; gusts accelerate the trip and provide lift',()=>{
 const s=command(openRoute(),'dispatch'), p=command(s,'pause')
 assert.equal(advance(p,1),p);assert.equal(command(p,'gust'),p)
 let boosted=command(s,'gust'),plain=s
 for(let i=0;i<30;i++){boosted=advance(boosted,1/60);plain=advance(plain,1/60)}
 assert.ok(boosted.progress>plain.progress);assert.ok(boosted.lift>plain.lift)
})
test('Untrusted saved book entries and out-of-range control values are bounded',()=>{
 assert.deepEqual(readBook({dock:-7,marks:[4,0,'3']}),{dock:0,marks:[-1,0,-1]})
 const s=openRoute();assert.equal(command(s,'zoom',2).zoom,1);assert.equal(command(s,'wind',NaN),s)
 assert.equal(command(s,'trim',1),s);assert.equal(bellTimes.length,3)
 for(let k=0;k<3;k++)for(const t of [0,1]){
   const site=stations[(k+t)%3],p=currentPoint(k,t,.95)
   assert.ok(Math.hypot(p.x-site.x,p.y-site.y,p.z-site.z)<1e-7)
 }
})
