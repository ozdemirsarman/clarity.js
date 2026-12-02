import {makeVolume} from '@clarity-js/gl'

// The Fresnel lens sends a widening cone through the salt haze. The density
// field rotates as one body so the streaks stay locked to the lantern.
export function beaconVolume(){
 const data=makeVolume([38,18,18],(x,y,z)=>{
  const radius=.065+.43*x,dy=y-.5,dz=z-.5
  const radial=(dy*dy+dz*dz)/(radius*radius)
  return Math.exp(-3.9*radial)*Math.min(1,x*25,(1-x)*5)*(.88+.12*Math.cos(16*x+12*dz))*(1-.48*x)
 })
 return {data,beams:[{id:0,name:'Rotating lighthouse haze'}],density:1.65,steps:24,sunSteps:0,
  settings(p={}){const a=.54*(p.time||0)+.72,sun=p.sun||0
   return [{position:[-2.24,4.69,-7.95],rotation:[0,-a,-.045],offset:[.21,-.89,-.89],scale:[12.2,1.78,1.78],color:[1,.79,.41],opacity:.36*Math.max(0,(sun-.30)/.70)}]}
 }
}
