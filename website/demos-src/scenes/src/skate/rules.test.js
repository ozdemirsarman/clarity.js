import test from 'node:test'
import assert from 'node:assert/strict'
import {newRide,pop,tickRide,nextFeature} from './ride.js'
const simulate=(s,seconds)=>{for(let i=0;i<Math.ceil(seconds*120);i++)tickRide(s,1/120)}
test('the demonstration clears successive rooftops and physically connects its rail',()=>{
 const s=newRide();simulate(s,45);assert.ok(s.cleared>=8);assert.ok(s.grinds>=4);assert.ok(s.distance>315);assert.equal(s.bailAt,0)
})
test('missed gaps return to an approach, and a manual kickflip crosses the real gap',()=>{
 const s=newRide(false);simulate(s,2.5);assert.ok(s.bailAt>=21);simulate(s,.8);assert.ok(s.distance<20)
 s.distance=18.3;s.land=0;assert.ok(pop(s,'kickflip'));assert.equal(pop(s,'ollie'),false);simulate(s,1.15)
 assert.ok(s.distance>24);assert.equal(s.cleared,1);assert.ok(s.score>=200);assert.equal(s.jump,0)
})
test('rail capture needs both the correct line and a descending board',()=>{
 for(const [x,expected] of [[1.42,true],[-1.42,false]]){
  const s=newRide(false);s.distance=33.5;s.x=x;pop(s,'ollie');simulate(s,1)
  assert.equal(Boolean(s.grind),expected);assert.equal(s.ground,expected?.42:0)
 }
 assert.equal(nextFeature(73).meters,20)
})

test('approaching the rail at wheel height catches the trucks',()=>{
 const s=newRide(false);s.distance=36.8;s.x=1.42;simulate(s,.15);assert.ok(s.bail);assert.equal(s.label,'railmiss')
})
