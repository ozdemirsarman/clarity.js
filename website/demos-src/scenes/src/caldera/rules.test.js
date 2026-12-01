import test from 'node:test'
import assert from 'node:assert/strict'
import {initialGarden,advanceGarden,gardenAction} from './eruption.js'
test('the lava surge peaks, cools and then returns to normal flow',()=>{
  let s=gardenAction(initialGarden(),'erupt')
  for(let i=0;i<60;i++)s=advanceGarden(s,1/60)
  assert(s.eruption>.98)
  for(let i=0;i<480;i++)s=advanceGarden(s,1/60)
  assert.equal(s.pulseAge,-1);assert.equal(s.eruption,0)
})
test('rain slows the front, pause freezes time and orbit drag releases automatic tracking',()=>{
  const initial=initialGarden()
  assert(advanceGarden(gardenAction(initial,'rain',1),.05).phase<advanceGarden(gardenAction(initial,'rain',0),.05).phase)
  const paused=gardenAction(initial,'pause');assert.equal(advanceGarden(paused,.05),paused)
  const drag=gardenAction(initial,'orbit',-1)
  assert(!drag.rotating);assert.equal(advanceGarden(drag,.05).orbit,drag.orbit)
})
