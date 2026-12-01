import test from 'node:test'
import assert from 'node:assert/strict'
import {work} from './work.js'
const act=(s,k,v)=>work.apply(s,k,v)
function print(s,seconds){
  s=act(s,'expose')
  s=work.tick(s,s.exposure*.28+seconds)
  if(s.phase===2)s=act(s,'stop')
  return act(s,'fix')
}
test('five test-strip exposures lead back to settings without exposing the working paper',()=>{
  let s=act(work.initial(),'strip')
  const options=work.controls(s)[0].options
  assert.equal(options.length,5);assert.ok(options.every(v=>!v.disabled))
  assert.equal(work.view(s).a[3],5)
  s=act(s,'step',3)
  assert.equal(s.exposure,7.1);assert.equal(s.phase,0);assert.equal(s.last,null)
  s=act(s,'exposure',2);s=act(s,'strip')
  assert.ok(work.controls(s)[0].options[0].disabled)
  assert.equal(act(s,'step',0),s)
})
test('lamp finishes before the bath, interrupted clock can resume, stop freezes current density',()=>{
  let s=act(work.initial(),'expose')
  s=work.tick(s,.6);assert.ok(s.lit>0&&s.lit<1);assert.equal(s.phase,1)
  assert.equal(act(s,'fix'),s)
  s=work.restore(JSON.parse(JSON.stringify(work.save(s))))
  s=work.tick(s,1.4)
  assert.equal(s.phase,2);assert.ok(Math.abs(s.development-.1)<1e-8)
  s=act(s,'stop');assert.equal(work.tick(s,100),s)
  s=act(s,'fix')
  assert.equal(s.phase,4);assert.equal(s.last.no,1);assert.equal(work.view(s).clock,0)
})
test('early, balanced and long development affect recorded density and feedback',()=>{
  const early=print(work.initial(),.6),balanced=print(work.initial(),3.72),late=print(work.initial(),7)
  assert.ok(work.status(early).includes('pale'))
  assert.ok(work.status(balanced).includes('balanced'))
  assert.ok(work.status(late).includes('dark'))
  assert.equal(work.view(early).b[0],early.last.development)
  assert.ok(work.view(balanced).b[2]>work.view(early).b[2])
  assert.ok(work.view(late).b[0]===1)
})
test('previous print and its original settings can be inspected while new work stays intact',()=>{
  let s=print(work.initial(),2)
  const first=s.last
  s=act(s,'again');s=act(s,'negative',2);s=act(s,'contrast',84)
  s=act(s,'inspect');assert.equal(work.view(s).a[0],0)
  s=act(s,'back');assert.equal(s.negative,2);assert.equal(s.contrast,84)
  s=print(s,3);s=work.restore(work.save(s))
  assert.equal(s.last.no,2);assert.deepEqual(s.previous,first)
  s=act(s,'inspect');assert.equal(work.view(s).a[3],4);assert.equal(work.view(s).a[0],0)
  s=act(s,'back');assert.equal(work.view(s).a[0],2)
})
test('a section can be chosen directly on the photographic paper',()=>{
  const strip=act(work.initial(),'strip')
  assert.equal(work.pointer(strip,{phase:'down',x:.5,y:.51,aspect:1.5}).exposure,7.1)
  assert.equal(work.pointer(strip,{phase:'down',x:.99,y:.98,aspect:1.5}),strip)
})
