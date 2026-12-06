import {Node} from '@clarity-js/gl'
import {surfaceAt} from './waves.js'
import {createSea} from './sea.js'
import {createInstruments} from './instruments.js'

export function createStage(){
 const root=new Node(),sea=createSea(),instruments=createInstruments()
 root.name='Sounding Line / ocean station';root.add(sea.root,instruments.root)
 let lastAction=0
 const casts=[]
 function floatAt(node,x,z,t,wind,m,lift=0){
  const [y,sx,sz]=surfaceAt(x,z,t,wind,m)
  node.position=[x,y+lift,z]
  node.rotation=[-Math.atan(sz)*.83,.19+.071*Math.sin(t*.21),Math.atan(sx)*.83]
  return node.position
 }
 function update(s,api){
  const t=s.time??0,m=s.preset??0,wind=Math.max(0,Math.min(1,s.level??.62))
  const yaw=s.yaw??0,pitch=s.pitch??0,zoom=s.zoom||1,aspect=s.aspect||1.6
  const close=Math.max(0,Math.min(1,(1.28-aspect)/.69))
  const bearing=.33+yaw*.93,range=(10.45+close*1.5)/zoom
  const bob=surfaceAt(3.5,9.2,t*.80,wind,m)[0]
  const eye=[Math.sin(bearing)*range,2.60+.31*bob+.18*close,Math.cos(bearing)*range]
  const look=[.92*(1.-close)+.18*close,.81+pitch*2.65+.15*bob,-.78]
  const fov=45+close*11
  if(Math.abs(api.camera.fov-fov)>.001||Math.abs(api.camera.aspect-aspect)>.0001)api.camera.perspective(fov,aspect,.065,1600)
  api.camera.place(eye,look)
  const x=-.15+.21*Math.sin(t*.29),z=-.27+.14*Math.cos(t*.41)
  const base=floatAt(instruments.main,x,z,t,wind,m,-.16)
  sea.update(t,m,wind,base);instruments.mode(t,m)
  if((s.action??0)!==lastAction){
   lastAction=s.action??0
   if(lastAction>0){casts.push({id:lastAction,when:t});if(casts.length>instruments.drifters.length)casts.shift()}
   else casts.length=0
  }
  for(let i=0;i<instruments.drifters.length;i++){
   const node=instruments.drifters[i],cast=casts[i]
   if(!cast){node.visible=false;continue}
   const age=Math.max(0,t-cast.when),side=cast.id%2?1:-1
   node.visible=age<75
   const dx=1.28+Math.min(6.,age*(.114+.058*wind)),dz=1.22+Math.sin(age*.43+cast.id)*.33-Math.min(8.,age*.095)
   const lift=age<.80?Math.sin(age/.8*Math.PI)*.83:0
   floatAt(node,x+side*dx,z+dz,t,wind,m,lift)
  }
 }
 return {root,ready:sea.ready,update,dispose(){sea.dispose();instruments.dispose()}}
}
