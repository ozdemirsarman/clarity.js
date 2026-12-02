import {Node} from '@clarity-js/gl'
import {Batch,createBody} from './carBody.js'
import {createTrim} from './carTrim.js'
import {cabin,wipers} from './carCabin.js'
import {carPaint} from './carPaint.js'

export function createCar(){
 const root=new Node();root.name='Two-door coupe, 1960s'
 const sheet=new Batch(),glass=new Batch()
 createBody(sheet);createTrim(sheet);cabin(sheet,glass)
 const arms=new Batch();wipers(arms)
 const conditions={value:new Float32Array([0,.74,0,0])},lamps={value:new Float32Array([0,1,0,0])}
 const uniforms={conditions,lamps},opaque=carPaint(uniforms)
 const body=new Node(sheet.geometry(),opaque),windows=new Node(glass.geometry(),carPaint(uniforms,true)),wiper=new Node(arms.geometry(),opaque)
 body.name='Stamped steel, brightwork, wheels and driver compartment';windows.name='Curved windshield, rear and door glazing'
 wiper.name='Twin rain-sensitive windshield wipers';wiper.cull=false;windows.order=6
 root.add(body,wiper,windows)
 let phase=0,last=null
 return {root,update(p={}){
  const t=p.time||0,rain=p.rain??.74,wet=Math.min(1,rain+(p.sleet||0)*.83)
  if(last!==null&&t<last)phase=0
  const dt=last===null?0:Math.min(.2,Math.max(0,t-last))
  if(wet>.05)phase=(phase+dt*(2.1+3.1*wet))%(Math.PI*2)
  else if(phase>.001)phase=Math.min(Math.PI*2,phase+dt*4.3)%(Math.PI*2)
  last=t;const a=conditions.value,b=lamps.value
  a[0]=t;a[1]=wet;a[2]=p.cover||0;a[3]=p.bolt||0;b[0]=p.lights||0;b[1]=p.neon??1;b[3]=phase
 },dispose(){body.geometry.dispose();windows.geometry.dispose();wiper.geometry.dispose()}}
}
