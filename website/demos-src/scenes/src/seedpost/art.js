import {Node} from '@clarity-js/gl'
import {createAir} from './air.js'
import {createCraft} from './craft.js'
import {createHarbors} from './harbors.js'
import {createChimes} from './chimes.js'

const camera={fov:35,near:.045,far:290,position:[-3.45,5.6,8.46],lookAt:[0,2.0,0]}
const radians=Math.PI/180
// All framing is relative to the traveling mail basket, including a transition
// in progress. Hand-dragged orbit and wheel zoom remain direct throughout.
const frames={
  deck:[-.655,15.5,35,9.35,2.0,.66],
  wide:[-.655,25,39,12.6,1.67,.66],
  canopy:[-.655,12,31,6.2,3.0,.89],
  courier:[.65,14,32,2.20,.235,1.06],
}

export function sculpt(){
  const root=new Node(),air=createAir(),craft=createCraft(),harbors=createHarbors(),chimes=createChimes()
  root.add(air.root,harbors.root,chimes.root,craft.root)
  let view,departure=0,start,current
  function update(p={},clock=0,aspect=1,cam){
    const x=p.x??0,y=p.y??.35,z=p.z??0,time=p.time??clock
    craft.root.position=[x,y,z]
    craft.update(p);harbors.update(p);chimes.update(p)
    if(!cam)return
    const request=Object.hasOwn(frames,p.view)?p.view:'deck'
    const frame=frames[request],offset=request==='deck'?(aspect>1.15?-.23:.085):request==='wide'?.20:request==='canopy'?-.13:-.055
    const target=[...frame,offset]
    if(view!==request){
      const animated=!!current&&!p.paused&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      view=request;start=animated?current:null;departure=time
    }
    const elapsed=time-departure
    const ratio=start&&elapsed>=0&&!p.paused?Math.min(1,elapsed/.65):1
    const soften=ratio*ratio*(3-2*ratio)
    current=ratio<1?target.map((v,i)=>start[i]+soften*(v-start[i])):target
    if(ratio===1)start=null
    const azimuth=current[0]+(p.orbit||0),tilt=current[1]*radians,fov=current[2]
    const distance=current[3]*Math.exp((.5-(p.zoom??.5))*.64)*Math.max(1,current[5]/Math.max(.33,aspect))
    const right=[Math.cos(azimuth),0,-Math.sin(azimuth)]
    const look=[x+right[0]*current[6],y+current[4],z+right[2]*current[6]]
    const side=Math.cos(tilt)*distance
    const eye=[look[0]+Math.sin(azimuth)*side,look[1]+Math.sin(tilt)*distance,look[2]+Math.cos(azimuth)*side]
    cam.perspective(fov,Math.max(.28,aspect),camera.near,camera.far);cam.place(eye,look)
    air.update({...p,time},cam,aspect)
  }
  return {root,camera,
    lighting:{background:'#748691',sky:'#ece8d6',ground:'#596169',sun:'#fff0c8',position:[-5,8,5],intensity:1.8,ambient:.72},
    lens:{threshold:1.36,exposure:.97,bloom:.060,levels:3,samples:1,grain:0},
    update,dispose(){air.dispose();craft.dispose();harbors.dispose();chimes.dispose()},
  }
}
