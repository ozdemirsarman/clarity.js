import test from 'node:test'
import assert from 'node:assert/strict'
import {initialTide,strike,pulse,evolve} from './tide.js'
const at={x:1,z:2}
test('three different pitches call one visitor in any order',()=>{
 let s=initialTide()
 for(const [i,n] of [2,0,2,1,0].entries())s=strike(s,n,i*.21,at)
 assert.equal(s.encounters,1);assert.equal(s.started,.63);assert.equal(s.rings.length,5)
 assert.equal(pulse(s,3).breach,1);assert.equal(pulse(s,12).breach,0)
 assert.equal(evolve(s,14).mask,0);assert.equal(evolve(s,14).encounters,1)
})
test('a repeated key and simultaneous touches cannot fake a chord',()=>{
 let s=strike(initialTide(),0,1,at)
 assert.equal(strike(s,1,1.04,at),s);assert.equal(strike(s,9,2,at),s)
 s=strike(s,0,1.21,at)
 assert.equal(pulse(s,2).stage,1);assert.equal(pulse(s,2).arrival,-1)
})
