import test from 'node:test'
import assert from 'node:assert/strict'
import { tuner as work, receiver } from './model.js'
const act=(s,key,value)=>work.apply(s,key,value)
const start=()=>act(work.initial(),'power')
function seek(s,dir){
  s=act(s,dir)
  while(s.scan)s=work.tick(s,.13)
  return s
}
test('manual tuning is quantized to tenths, direction controls physical reception and volume is independent',()=>{
  let s=start()
  s=act(s,'frequency',90.68);assert.equal(s.frequency,907)
  s=act(s,'antenna',-28);assert.equal(receiver(s).signal,1)
  const fixed=receiver(s).signal
  s=act(s,'volume',25);assert.equal(receiver(s).signal,fixed);assert.equal(receiver(s).volume,.25)
  s=act(s,'antenna',70);assert.ok(receiver(s).signal<.3)
  s=act(s,'frequency',200);assert.equal(s.frequency,1080)
  s=act(s,'down');assert.equal(s.frequency,1079)
  s=act(s,'power');assert.equal(receiver(s).signal,0)
})
test('a complete sweep finds three stations, records their individual antennas and recalls each one',()=>{
  let s=start()
  const frequencies=[907,982,1046]
  for(const [i,angle] of [-28,18,51].entries()){
    s=seek(s,'next')
    assert.equal(s.frequency,frequencies[i])
    s=act(s,'antenna',angle);s=act(s,'store')
    assert.ok(s.memory[i]);assert.equal(s.found[i],true)
  }
  assert.match(work.status(s),/All three stations are stored/)
  s=work.restore(JSON.parse(JSON.stringify(work.save(s))))
  assert.equal(s.on,false);assert.equal(s.frequency,1046)
  for(const i of [2,0,1]){
    s=act(s,'memory',i)
    assert.equal(s.frequency,frequencies[i]);assert.equal(receiver(s).index,i)
    assert.equal(receiver(s).signal,1)
  }
})
test('reverse search wraps once, seeking stops at the same frequency for long and short frames',()=>{
  let s=act(start(),'frequency',87.5)
  s=seek(s,'prev');assert.equal(s.frequency,1046)
  const next=act(s,'next')
  assert.equal(work.tick(next,100).frequency,907)
  assert.equal(seek(s,'next').frequency,907)
  const stopped=act(work.tick(next,.1),'halt')
  assert.equal(work.tick(stopped,99),stopped)
})
test('weak or off-station audio cannot be memorised; malformed memory is discarded',()=>{
  let s=act(start(),'frequency',101)
  assert.equal(act(s,'store'),s)
  s=act(s,'frequency',104.6);s=act(s,'antenna',-70)
  assert.equal(act(s,'store'),s)
  assert.deepEqual(work.restore({memory:[{frequency:1046,antenna:0},null,0]}).memory,[null,null,null])
})
test('the physical switch works when the set is off and dial drag reaches either edge',()=>{
  const radioOff=work.initial(),on=work.pointer(radioOff,{phase:'down',x:.519,y:.314,aspect:1.55})
  assert.ok(on.on)
  const down=work.pointer(on,{phase:'down',x:.72,y:.50,aspect:1.55})
  assert.ok(down.drag)
  const high=work.pointer(down,{phase:'move',x:1,y:.75,aspect:1.55})
  assert.equal(high.frequency,1080)
  const low=work.pointer(high,{phase:'up',x:0,y:.12,aspect:1.55})
  assert.equal(low.frequency,875);assert.equal(low.drag,false)
})
