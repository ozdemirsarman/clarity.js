import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,bestScore,command,gates,openNight} from './night.js'
function run(s,seconds){for(let i=0;i<Math.ceil(seconds*60);i++)s=advance(s,1/60);return s}
test('Rain, thunderstorms, sleet and snow change precipitation and surface independently',()=>{
 let s=run(command(openNight(),'weather','sleet'),4)
 assert(s.sleet>.72&&s.rain<.01&&s.snow<.01&&s.cover>.1)
 s=run(command(s,'weather','snow'),11);assert(s.snow>.73&&s.cover>.67&&s.sleet<.01)
 s=run(command(s,'intensity',0),6);assert(s.snow<.001&&s.cover<.21)
 s=run(command(command(s,'weather','rain'),'intensity',1),5);assert(s.rain>.99&&s.cover<.05)
})
test('Lightning precedes thunder, with interval, reduced-flash and pause handling',()=>{
 let s=run(command(openNight(),'weather','storm'),1)
 assert.equal(s.strikes,1);assert(s.bolt>.25);assert.equal(s.thunder,0);assert.equal(command(s,'strike'),s)
 s=run(s,1);assert.equal(s.thunder,1);s=run(s,3)
 s=command(s,'strike');assert.equal(s.strikes,2);assert(s.bolt>.9)
 const pause=command(s,'pause');assert.equal(run(pause,2),pause)
 s=run(command(s,'weather','snow'),16);assert.equal(s.strikes,2)
 assert(run(command(openNight(0,true),'weather','storm'),1).bolt<.17)
})
test('Real cabinet controls score eight gates and retain the highest run',()=>{
 let s=command(openNight(2),'coin')
 for(let i=0;i<gates.length;i++){
  while(s.lane!==gates[i])s=command(s,'lane',gates[i]-s.lane)
  while(s.gate===i)s=advance(s,1/60)
 }
 assert.equal(s.game,'finished');assert.equal(s.hits,8);assert.equal(s.best,8)
 s=run(command(s,'coin'),21);assert.equal(s.hits,3);assert.equal(s.best,8)
 assert.equal(bestScore(-1),0);assert.equal(bestScore('8'),0)
})
