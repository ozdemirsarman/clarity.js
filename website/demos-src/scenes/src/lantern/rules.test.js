import test from 'node:test'
import assert from 'node:assert/strict'
import {launch,command,advance,inRange,jobs} from './pilot.js'
function run(s,n){for(let i=0;i<n;i++)s=advance(s,1/30);return s}
test('Three physical tows make a complete harbour shift',()=>{
  let s=launch()
  for(let i=0;i<jobs.length;i++){
    for(const phase of ['search','tow']){
      assert.equal(s.phase,phase)
      s=command(s,'plot')
      for(let j=0;j<1400&&!inRange(s);j++)s=advance(s,1/30)
      assert(inRange(s),phase+' '+i+' '+JSON.stringify([s.x,s.z,s.cargo,s.path]))
      s=command(s,'line')
    }
    assert.equal(s.phase,'landed');s=command(s,'next')
  }
  assert.deepEqual(s.log,[true,true,true])
})
test('Helm, release, weather, pause and history use real simulation state',()=>{
  let s=launch([false,'true',0]);assert.deepEqual(s.log,[false,false,false])
  s=command(s,'plot');s=command(s,'steer',1);assert.equal(s.path.length,0)
  s=run(command(s,'throttle',1),35);assert(s.speed>1&&s.wake.length>2)
  s=run(command(s,'sky','night'),120);assert(s.sun>.98)
  s=command(s,'pause');assert.equal(run(s,10),s);s=command(s,'pause')
  s=command(s,'point',{x:0,z:-7});assert.equal(s.path.length,0)
  s=command(s,'point',{x:4,z:-13});assert(s.path.length>1)
  s=launch();s=run(command(s,'plot'),200);s=command(s,'line');assert.equal(s.phase,'tow')
  s=command(s,'release');assert.equal(s.phase,'search');assert.equal(command(s,'line').phase,'tow')
})
