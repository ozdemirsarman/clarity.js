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
test('A tow is never inside the hull: not when the tug stops, backs or turns hard, not when driven at a float, not against the shore',()=>{
  const hull={half:.86,round:.62},shapes=[{half:0,round:.64},{half:.53,round:.46},{half:0,round:.6}]
  const lim=(n,a,b)=>Math.min(b,Math.max(a,n))
  const near=(ax,az,bx,bz,px,pz)=>{const ex=bx-ax,ez=bz-az,t=lim(((px-ax)*ex+(pz-az)*ez)/(ex*ex+ez*ez||1),0,1);return [ax+ex*t,az+ez*t]}
  const gap=(a0,a1,b0,b1)=>Math.min(...[[b0,near(...a0,...a1,...b0)],[b1,near(...a0,...a1,...b1)],[near(...b0,...b1,...a0),a0],[near(...b0,...b1,...a1),a1]].map(([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1])))
  let worst=0
  const into=s=>{const c=s.cargo,sh=shapes[s.job],fx=Math.sin(s.heading),fz=Math.cos(s.heading),cx=Math.sin(c.yaw),cz=Math.cos(c.yaw)
    return hull.round+sh.round-gap([s.x-fx*hull.half,s.z-fz*hull.half],[s.x+fx*hull.half,s.z+fz*hull.half],[c.x-cx*sh.half,c.z-cz*sh.half],[c.x+cx*sh.half,c.z+cz*sh.half])}
  const go=(s,n)=>{for(let i=0;i<n;i++){s=advance(s,1/30);if(s.phase!=='landed')worst=Math.max(worst,into(s))}return s}
  for(let job=0;job<jobs.length;job++){
    let s=launch(jobs.map((_,i)=>i<job))
    s=command(s,'plot');for(let i=0;i<1400&&!inRange(s);i++)s=advance(s,1/30)
    s=command(s,'line')
    s=go(command(s,'throttle',1),90);s=go(command(s,'throttle',0),60)
    s=go(command(s,'throttle',-1),60);s=go(command(s,'throttle',0),30)
    s=go(command(command(s,'throttle',1),'steer',1),120);s=go(command(s,'steer',-1),120)
    s=go(command(s,'plot'),600)
  }
  go(command(launch(),'point',{x:7.7,z:5.4}),300)
  // the old rules let a tow sail 1.26 m into the hull
  assert(worst<.05,'deepest overlap '+worst.toFixed(3))
})
