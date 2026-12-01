import assert from 'node:assert/strict'
import test from 'node:test'
import { composeText, typeset } from './glyphs.js'
import { work } from './work.js'

test('Turkish sorts preserve dotted and dotless I, and carry separate marks',()=>{
  assert.equal(composeText('ışığa'),'IŞIĞA')
  assert.equal(composeText('iğüşöç'),'IĞÜŞÖÇ')
  assert.equal(composeText('VE 123456789'),'VE 12345')
  for(const [marked,plain] of [['İ','I'],['Ğ','G'],['Ü','U'],['Ş','S'],['Ö','O'],['Ç','C']]){
    assert.notDeepEqual(typeset(marked),typeset(plain))
  }
})
test('a freshly inked forme can be pressed once, reopened and printed again',()=>{
  let s=work.initial()
  assert.equal(work.apply(s,'pull'),s)
  s=work.apply(s,'inkRoll')
  s=work.apply(s,'pressure',70)
  assert.equal(s.inked,true)
  s=work.apply(s,'pull')
  assert.equal(s.impression,1)
  assert.equal(work.apply(s,'pull'),s)
  s=work.tick(s,.7)
  assert.equal(s.phase,1)
  assert.equal(work.restore(work.save(s)).phase,2)
  s=work.tick(s,1)
  assert.equal(s.phase,2)
  assert.match(work.metrics(s)[2].value,/\/100$/)
  assert.deepEqual(work.restore(work.save(s)),s)
  s=work.apply(s,'next')
  assert.equal(s.impression,1)
  assert.equal(s.inked,false)
  s=work.apply(s,'inkRoll')
  s=work.apply(s,'load',0)
  assert.equal(s.inked,false)
  assert.equal(work.apply(s,'inkRoll'),s)
})
