import { makeVolume } from '@clarity-js/gl'

// Coloured air scatters in twelve small regions, one behind each pane, instead
// of filling the nave. The fixed voxel field is shared across every sun angle.
const colors=[
  [.110,.324,.840],[.812,.165,.180],[.950,.565,.184],
  [.113,.652,.438],[.551,.343,.824]
]
export function roseVolume(){
  const data=makeVolume([30,22,18],(x,y,z)=>{
    const dx=x-.5,dz=z-.5
    const t=y*y*(3-2*y)
    const spread=1.16-.35*t
    const envelope=Math.exp(-13.2*dx*dx/(spread*spread)-17.8*dz*dz)
    const rib=x+.145*(z-.5)+.017*Math.sin(8*z+2*t)
    const central=Math.exp(-Math.pow((rib-.48)/.18,2))
    const edge=Math.exp(-Math.pow((rib-.735)/.062,2))
    const fine=.86+.14*Math.cos(21*dz+7*dx+2.3*t)
    const ends=Math.min(1,y/.065,(1-y)/.095)
    return envelope*(.14+.64*central+.37*edge)*fine*ends
  })
  const beams=Array.from({length:12},(_,id)=>{
    const az=id*Math.PI/6,r=.73+.105*Math.cos(3*az-.31)
    return {id,name:'Glass pane '+(id+1),x:r*Math.sin(az),height:2.51+r*Math.cos(az),width:.53+.067*Math.sin(2*az+.2)}
  })
  return {data,beams,density:3.15,steps:18,sunSteps:0,settings(p={}){
    const sun=(p.sun??-22)*Math.PI/180
    const dx=.58*Math.sin(sun),dz=.351+.059*Math.cos(sun)
    const stretch=Math.hypot(dx,1,dz)
    const rotation=[-Math.atan2(dz,1),0,Math.asin(dx/stretch)]
    const intensity=Math.max(0,Math.min(1,p.brightness??.84))
    return beams.map(({id,x,height,width})=>({
      position:[x+height*dx,.017,.13+height*dz],rotation,offset:[-width/2,0,-.129],
      scale:[width,(height-.017)*stretch,.258],color:colors[p.panes?.[id]??2],
      opacity:(.137+.310*intensity)*intensity,
    }))
  }}
}
