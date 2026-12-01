import test from 'node:test'
import assert from 'node:assert/strict'
import { work, measure } from './work.js'

test('symmetric and cambered profiles produce different zero-angle lift',()=>{
  const neutral={...work.initial(),angle:0}
  assert.equal(measure({...neutral,profile:0}).cl,0)
  assert.ok(measure({...neutral,profile:1}).cl>0)
  assert.ok(measure({...neutral,profile:2}).cd>measure({...neutral,profile:0}).cd)
  assert.ok(measure({...neutral,profile:0,angle:-6}).cl<0)
})
test('the critical angle precedes falling lift and increasing drag at stall',()=>{
  const s={...work.initial(),profile:0}
  const peak=measure({...s,angle:13}),stalled=measure({...s,angle:24})
  assert.ok(stalled.stalled)
  assert.ok(stalled.cl<peak.cl&&stalled.cd>peak.cd)
  assert.ok(stalled.ratio<peak.ratio)
  assert.equal(stalled.separation,1)
  assert.ok(work.status({...s,angle:24}).startsWith('Stall'))
})
test('doubling speed quadruples dynamic pressure at constant coefficients',()=>{
  const s={...work.initial(),speed:12}
  const a=measure(s),b=measure({...s,speed:24})
  assert.equal(b.q,4*a.q)
  assert.equal(a.cl,b.cl)
})
test('two captured settings remain independent, report signed B minus A and can be restored',()=>{
  let s=work.apply(work.initial(),'A')
  const ref=s.A
  s=work.apply(s,'profile',0);s=work.apply(s,'angle',-8);s=work.apply(s,'mode',1)
  s=work.apply(s,'B')
  assert.equal(s.A,ref)
  assert.ok(work.metrics(s).at(-1).value.startsWith('-'))
  assert.deepEqual(work.restore(JSON.parse(JSON.stringify(work.save(s)))),s)
  assert.equal(work.apply(s,'recallA').profile,ref.profile)
  const recalled=work.apply(s,'recallB')
  assert.equal(recalled.angle,-8)
  assert.deepEqual(work.view(recalled).a,[0,-8,18,1])
  assert.deepEqual(work.view(recalled).c,[ref.angle,ref.profile,measure(ref).cl,1])
  const clear=work.apply(s,'clear')
  assert.equal(clear.A,null);assert.equal(clear.B,null);assert.equal(clear.angle,-8)
  assert.equal(work.restore({angle:100,A:{angle:12}}).A,null)
})
