import test from 'node:test'
import assert from 'node:assert/strict'
import { createWeb } from './simulation.js'

const tick = (web, frames, hz=60, wind=0) => {
  for(let i=0;i<frames;i++)web.update(1/hz,wind)
}
const point = (web,id) => Array.from(web.positions.subarray(id*3,id*3+3))
const near = (a,b,tolerance=1e-5) => assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`)
const segmentIndex = (web,e,end) => web.edges[2*e+end]

test('the continuous capture strand winds across supported radials to fixed outer anchors',()=>{
  const a=createWeb(),b=createWeb(),other=createWeb(138)
  assert.deepEqual(a.positions,b.positions)
  assert.notDeepEqual(a.positions,other.positions)
  const spiral=[]
  a.edgeKinds.forEach((kind,e)=>{if(kind===0)spiral.push(e)})
  assert.ok(spiral.length>500)
  for(let i=1;i<spiral.length;i++)assert.equal(segmentIndex(a,spiral[i-1],1),segmentIndex(a,spiral[i],0))
  assert.ok(a.pinned.reduce((sum,x)=>sum+x,0)>=6)
  assert.ok(a.edgeKinds.includes(1)&&a.edgeKinds.includes(2))
  assert.equal(a.pluck(20,20),false)
  assert.equal(a.grab(NaN,1),false)
})

test('a local pluck propagates across silk with a delay, damps out, and leaves the anchors fixed',()=>{
  const w=createWeb(),[x,y]=point(w,300)
  const displacement=(min,max)=>{
    let z=0
    for(let k=0;k<w.positions.length;k+=3){
      const d=Math.hypot(w.restPositions[k]-x,w.restPositions[k+1]-y)
      if(d>=min&&d<max)z=Math.max(z,Math.abs(w.positions[k+2]-w.restPositions[k+2]))
    }
    return z
  }
  assert.ok(w.pluck(x,y))
  w.update(1/90,0)
  assert.ok(displacement(0,.15)>.02)
  assert.ok(displacement(.95,1.15)<.0001)
  tick(w,25,90)
  assert.ok(displacement(.95,1.15)>.006)
  tick(w,650)
  assert.ok(w.energy<.003)
  for(let i=0;i<w.pinned.length;i++){
    if(w.pinned[i])assert.deepEqual(point(w,i),Array.from(w.restPositions.subarray(3*i,3*i+3)))
  }
})

test('short drags stretch intact silk; pulling harder tears threads that remain cut until mended',()=>{
  const w=createWeb(),[x,y]=point(w,318)
  const pos=w.positions, edges=w.edges, alive=w.alive
  assert.ok(w.grab(x,y))
  w.drag(x+.36,y+.12)
  tick(w,18)
  assert.equal(w.broken,0)
  near(w.positions[318*3],x+.36)
  w.drag(x+1.1,y+.18)
  assert.ok(w.broken>1)
  assert.equal(w.broken,w.alive.length-w.alive.reduce((sum,val)=>sum+val,0))
  const broken=w.alive.slice()
  w.release()
  tick(w,210)
  assert.deepEqual(w.alive,broken)
  assert.ok(w.positions.every(Number.isFinite))
  w.mend()
  assert.equal(w.positions,pos);assert.equal(w.edges,edges);assert.equal(w.alive,alive)
  assert.deepEqual(w.positions,w.restPositions)
  assert.equal(w.broken,0);assert.equal(w.held,false);assert.equal(w.spider.node,0)
})

test('the spider senses a vibration, travels along live edges, reaches the target, and returns home',()=>{
  const w=createWeb()
  assert.ok(w.pluck(1.4,.55))
  const target=w.target
  assert.ok(target>0)
  assert.equal(w.status,'sensing')
  assert.equal(w.spider.walk,0)
  let steps=0
  for(let i=0;i<220;i++){
    w.update(1/90,0)
    const {edge,x,y,z}=w.spider
    if(edge<0)continue
    steps++
    assert.equal(w.alive[edge],1)
    const a=point(w,segmentIndex(w,edge,0)), b=point(w,segmentIndex(w,edge,1))
    const ab=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
    near(ab,Math.hypot(a[0]-x,a[1]-y,a[2]-z)+Math.hypot(b[0]-x,b[1]-y,b[2]-z))
  }
  assert.ok(steps>50)
  assert.equal(w.status,'feeding')
  assert.equal(w.spider.node,target)
  const journey=w.spider.walk
  assert.ok(journey>1.4)
  tick(w,550)
  assert.equal(w.status,'rest')
  assert.equal(w.spider.node,0)
  assert.ok(w.spider.walk>journey*1.8)
})

test('the fixed-step solver behaves consistently on different displays and bounds long frame gaps',()=>{
  const a=createWeb(),b=createWeb()
  a.pluck();b.pluck()
  tick(a,180,60,.51);tick(b,90,30,.51)
  assert.deepEqual(a.positions,b.positions)
  near(a.spider.walk,b.spider.walk)
  a.update(Infinity);a.update(-7);a.update(1000,14)
  assert.ok(a.positions.every(v=>Number.isFinite(v)&&Math.abs(v)<4))
})
