import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceFlight,createFlight,flightAction,landmarks} from './flight.js'
import {terrainHeight} from './terrainWorld.js'

const step = 1/60
function run(state,secs,input={},hz=60,heightAt) {
  for(let i=0;i<Math.round(secs*hz);i++) state=advanceFlight(state,1/hz,input,heightAt)
  return state
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const openAir=()=>({...flightAction(createFlight(),'free'),x:78,y:36,z:28,yaw:0,pitch:0,wind:0})

test('the continuous tour clears terrain and frames the cottage, cascade faces and arch bore',()=>{
  const start=createFlight()
  assert.deepEqual([start.x,start.y,start.z],[4,19,25])
  assert.deepEqual(start.visited,[])
  let s=start, framedHouse=false, framedFalls=false, flewThroughArch=false, laps=0, d=s.railDistance
  for(let i=0;i<60*144;i++){
    const last=s
    s=advanceFlight(s,step)
    assert.ok(distance(s,last)<.24)
    assert.ok(s.y-terrainHeight(s.x,s.z)>=.919)
    assert.ok(Math.abs(s.roll)<=.25)
    if(s.railDistance<d)laps++
    d=s.railDistance
    for(const site of landmarks){
      const dx=site.focus.x-s.x,dy=site.focus.y-s.y,dz=site.focus.z-s.z
      const facing=(dx*Math.sin(s.yaw)*Math.cos(s.pitch)+dy*Math.sin(s.pitch)-dz*Math.cos(s.yaw)*Math.cos(s.pitch))/Math.hypot(dx,dy,dz)
      if(site.id==='beacon' && Math.hypot(dx,dz)<8 && facing>.75)framedHouse=true
      if(site.id==='falls' && Math.hypot(dx,dz)<11 && s.y<site.y && facing>.75)framedFalls=true
    }
    if(Math.abs(s.z+43)<.25 && Math.abs(s.x+29)<1 && s.y>23.4&&s.y<27.2)flewThroughArch=true
  }
  assert.ok(laps>=2)
  assert.ok(framedHouse && framedFalls && flewThroughArch)
  assert.deepEqual(s.visited,['beacon','falls','gate'])
  assert.equal(s.visitCount,3)
  assert.equal(start.time,0)
  assert.deepEqual(start.visited,[])
})

test('course choices reach a physically visited orbit, retain target heading and can rejoin the nearest rail',()=>{
  let s=createFlight()
  for(const site of [landmarks[1],landmarks[2],landmarks[0]]){
    const before=s
    s=flightAction(s,'destination',site.id)
    assert.equal(distance(before,s),0);assert.equal(s.mode,'approach')
    for(let i=0;i<1200 && s.mode!=='orbit';i++)s=advanceFlight(s,step)
    assert.equal(s.mode,'orbit')
    const arrived=s
    s=run(s,5)
    assert.ok(distance(s,arrived)>4)
    assert.ok(Math.abs(Math.hypot(s.x-site.x,s.z-site.z)-site.radius)<.65)
    const desired=Math.atan2(site.focus.x-s.x,-(site.focus.z-s.z))
    assert.ok(Math.cos(s.yaw-desired)>.98)
    assert.ok(s.visited.includes(site.id))
    assert.equal(s.selected,site.id)
  }
  const before=s
  s=advanceFlight(flightAction(s,'tour'),step)
  assert.ok(distance(before,s)<.20)
  assert.equal(s.mode,'tour')
  assert.equal(s.visitCount,3)
  assert.deepEqual(new Set(s.visited),new Set(['beacon','gate','falls']))
})

test('manual axes, drag, steering bank and boost are inertial, bounded and relative to the camera',()=>{
  const start=openAir(), east=run(start,2,{right:1}), straight=run(start,2,{forward:1})
  assert.ok(east.x>start.x+8 && Math.abs(east.z-start.z)<.001 && east.roll>.12)
  assert.ok(straight.z<start.z-8 && Math.abs(straight.x-start.x)<.001)
  const first=advanceFlight(start,step,{forward:1})
  assert.ok(first.velocity>0 && first.velocity<straight.velocity*.12)
  const boost=run(start,2,{forward:1,boost:true})
  assert.ok(boost.velocity>1.8*straight.velocity)
  const brake=run(straight,2.5)
  assert.ok(brake.velocity<.004 && brake.z<straight.z)
  const angled=run(flightAction(start,'look',{yaw:Math.PI/2,pitch:.47}),.75)
  assert.ok(Math.abs(angled.yaw-Math.PI/2)<.001 && Math.abs(angled.pitch-.47)<.001)
  const diagonal=run(angled,1,{forward:1,lift:1,right:1})
  assert.ok(diagonal.y>angled.y && diagonal.x>angled.x && diagonal.z>angled.z)
  assert.ok(diagonal.velocity<=straight.velocity+.01)
  const auto=advanceFlight(createFlight(),step,{yaw:1})
  assert.equal(auto.mode,'free')
})

test('a rising shelf prevents penetration and the altimeter reports a true stop at the flight ceiling',()=>{
  const shelf=(x,z)=>z< -4?21:2
  let s={...openAir(),x:55,y:8,z:0,speed:1}
  for(let i=0;i<240;i++){
    s=advanceFlight(s,step,{forward:1},shelf)
    assert.ok(s.y>=shelf(s.x,s.z)+.919)
  }
  assert.ok(s.z< -15 && s.y>21)
  const ceiling=run({...openAir(),y:67},2,{lift:1})
  assert.equal(ceiling.y,68)
  assert.equal(ceiling.velocity,0)
})

test('the flight log checks 3D proximity and dwell time, preserves known IDs and avoids repeated events',()=>{
  let s={...openAir(),x:0,z:0,y:45}
  s=run(s,2)
  assert.deepEqual(s.visited,[])
  s={...s,x:4,z:4,y:18}
  assert.deepEqual(run(s,.2).visited,[])
  s=run(s,1)
  assert.deepEqual(s.visited,['beacon']);assert.equal(s.lastVisit,'beacon')
  assert.equal(run(s,1).visitCount,1)
  const saved=createFlight(['gate','bad','gate','beacon'])
  assert.deepEqual(saved.visited,['gate','beacon'])
  assert.deepEqual(flightAction(saved,'restore',['falls',false,'falls']).visited,['falls'])
  assert.deepEqual(flightAction(saved,'reset').visited,saved.visited)
})

test('sun transitions, pause, hydration and the cascade sound field agree across frame rates',()=>{
  const root=flightAction(createFlight(),'sun',2)
  const first=advanceFlight(root,step)
  assert.ok(first.sunBlend>0 && first.sunBlend<.25)
  const a=run(root,3.5,{},30),b=run(root,3.5,{},60)
  for(const key of ['time','x','y','z','yaw','pitch','sunBlend','railDistance'])assert.ok(Math.abs(a[key]-b[key])<1e-7)
  const held=flightAction(a,'pause',true)
  assert.equal(advanceFlight(held,.2,{right:1}),held)
  assert.equal(flightAction(held,'sun',1).sunBlend,1)
  assert.equal(flightAction(held,'wind',8).wind,1)
  assert.equal(flightAction(held,'speed',-1).speed,0)
  assert.equal(flightAction(held,'destination','missing'),held)
  const far=advanceFlight(openAir(),step), near=advanceFlight({...openAir(),x:28,y:14,z:-19},step)
  assert.ok(near.nearWater>.9 && far.nearWater<.15)
  const reverse=advanceFlight({...near,yaw:Math.PI},step)
  assert.ok(Math.abs(reverse.waterPan+near.waterPan)<1e-5)
})
