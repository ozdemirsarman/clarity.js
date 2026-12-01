import test from 'node:test'
import assert from 'node:assert/strict'
import { work } from './work.js'

test('twelve separately editable panes, named patterns and undo',()=>{
  const frame=work.initial()
  let s=work.apply(frame,'design',1)
  assert.equal(work.metrics(s)[0].value,'Coast')
  const preset=[...s.panes]
  for(let i=0;i<12;i++){
    s=work.apply(s,'selected',i+1)
    s=work.apply(s,'color',(preset[i]+1)%5)
  }
  assert.deepEqual(s.panes,preset.map(c=>(c+1)%5))
  assert.equal(work.metrics(s)[0].value,'Your own design')
  for(let i=0;i<12;i++)s=work.apply(s,'undo')
  assert.deepEqual(s.panes,preset)
  assert.equal(work.apply(s,'design','__proto__'),s)
})

test('joining locks the glass, preserves lighting controls and survives restoration',()=>{
  let s=work.apply(work.initial(),'design',2)
  s=work.apply(s,'solder')
  for(const key of ['color','design','selected','undo'])assert.equal(work.apply(s,key,2),s)
  s=work.apply(s,'sun',65)
  s=work.apply(s,'brightness',55)
  const restored=work.restore(JSON.parse(JSON.stringify(work.save(s))))
  assert.deepEqual(work.view(restored),work.view(s))
  assert.equal(s.brightness,.55)
  assert.equal(s.sun,65)
  assert.equal(work.actions(restored)[0].key,'open')
  const open=work.apply(restored,'open')
  assert.notEqual(work.apply(open,'color',3).panes[0],s.panes[0])
  assert.deepEqual(work.restore({panes:[-1]}),work.initial())
})

test('empty canvas or released pointer leaves selected pane intact',()=>{
  const s=work.initial()
  assert.equal(work.pointer(s,{phase:'down'}),s)
  assert.equal(work.pointer(s,{phase:'up'}),s)
})

test('picking glass follows all twelve clockwise sectors on the window plane',()=>{
  const s=work.initial()
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const point={phase:'down',ray:{origin:[Math.sin(a),2.51+Math.cos(a),4],direction:[0,0,-1]}}
    assert.equal(work.pointer(s,point).selected,i)
    assert.equal(work.pointer({...s,soldered:true},point).selected,0)
  }
  assert.equal(work.pointer(s,{phase:'down',ray:{origin:[6,6,4],direction:[0,0,-1]}}),s)
})
