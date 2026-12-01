import { Node, makeVolume } from '@clarity-js/gl'
import { createForest } from './forest.js'
import { createSpider } from './spider.js'
import { createThreads } from './threads.js'

const camera={fov:36,near:.06,far:65,position:[.18,.18,8.8],lookAt:[-.24,.04,0]}
export function silkPointOnRay(ray){
  if(!ray?.origin||!ray.direction||Math.abs(ray.direction[2])<.000001)return null
  const d=-ray.origin[2]/ray.direction[2]
  return d>=0?{x:ray.origin[0]+ray.direction[0]*d,y:ray.origin[1]+ray.direction[1]*d}:null
}
export function sculpt(){
 const mist=makeVolume([18,24,12],(x,y,z)=>{
   const across=x-.48-.06*Math.sin(y*5.+z*2.),dz=z-.5
   const ends=Math.sin(Math.PI*y)
   return Math.exp(-22.*across*across-18.*dz*dz)*ends*ends*(.66+.24*Math.cos(across*26.+y*3.))
 })
 const fog={data:mist,beams:[{id:0,name:'Dawn through the leaves'},{id:1,name:'Thin side light'}],
   density:1.55,steps:14,sunSteps:0,settings(p={}){
     const mood=p.lightMode??0,gain=mood===0?1:mood===1?.23:.44
     const color=mood===2?[.26,.43,.92]:[1.,.68,.25]
     return [[-1.61,1.88],[.05,.58]].map(([x,width],i)=>({position:[x,-3.8,-1.6-i*.46],rotation:[0,0,.39],offset:[-.5*width,0,-.28],scale:[width,8.5,.68],color,opacity:gain*(i?.132:.17)}))
   }}
 const root=new Node(),uLook={value:[0,.80,0,0]},uPulse={value:[0,0,90,0]},uWalk={value:[0,0,0,0]}
 const uniforms={uLook,uPulse,uWalk},forest=createForest(uniforms),spider=createSpider(uniforms)
 root.add(forest.root);root.add(spider.node)
 let simulation=null,threads=null,heading=0
 return {root,camera,volume:fog,particles:{count:43,rate:4,seed:69,position:[-1.4,1.,-.9],spread:[3.1,2.4,.94],velocity:[.047,-.025,.013],velocitySpread:[.063,.037,.023],turbulence:.027,lifetime:[4,10],size:[.009,.002],color:['#f1d58e','#c1af70'],opacity:[.34,0]},lighting:{background:'#28382e'},lens:{exposure:1,bloom:.075,threshold:.91,grain:0,levels:3},
  update(p,time,aspect,cam){
    const sim=p.sim
    if(sim&&simulation!==sim){
      if(threads){root.remove(threads.root);threads.dispose()}
      simulation=sim;threads=createThreads(sim,{...uniforms,uWood:{value:forest.environment}});root.add(threads.root)
    }
    if(!simulation)return
    threads.update(p.dew??.80)
    const spiderState=simulation.spider
    if(Number.isFinite(spiderState.heading))heading=spiderState.heading
    spider.node.position=[spiderState.x,spiderState.y,spiderState.z+.009]
    spider.node.rotation=[0,0,-heading]
    uWalk.value=[spiderState.walk,Math.min(1,spiderState.speed*3.5),0,0]
    uLook.value=[Number(p.lightMode)||0,p.dew??.80,time,0]
    const hit=simulation.impulse
    uPulse.value=hit?[hit.x,hit.y,hit.age,Math.min(1,hit.strength)]:[0,0,90,0]
    // At high magnification the lens follows the hunter, so details of its
    // abdomen and articulated legs stay in focus while it follows a vibration.
    const zoom=Math.max(0,Math.min(1,Number(p.zoom)||0)),portrait=aspect<1
    const extent=portrait?Math.min(4.6,2.78/Math.max(.5,aspect)):2.87
    const height=extent*(1.-.64*zoom),distance=height/Math.tan(camera.fov*Math.PI/360)
    const cx=(-.34*(1.-zoom)*(portrait?.1:1))+spiderState.x*zoom*.84
    const cy=.02+spiderState.y*zoom*.84
    if(cam){cam.perspective(camera.fov,aspect,camera.near,camera.far);cam.place([cx+.91+.065*Math.sin(time*.14),cy+.33,distance],[cx,cy,0])}
  },
  dispose(){threads?.dispose();spider.geometry.dispose();forest.dispose()}
 }
}
