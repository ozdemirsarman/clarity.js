import {Node} from '@clarity-js/gl'
import {createSea} from './water.js'
import {createHarbour} from './harbour.js'
import {createTug} from './tug.js'
import {createCargo} from './cargo.js'
import {beaconVolume} from './beacon.js'
import {createHorizon} from './horizon.js'
import {createSky} from './sky.js'
import {launch} from './pilot.js'

const camera={fov:34,near:.06,far:200,position:[8,6,16],lookAt:[2,.9,0]}
const frames={
  harbour:{yaw:.72,tilt:.405,distance:16.0,fov:36,back:3.05,left:1.45,height:2.05},
  wheelhouse:{yaw:.26,tilt:.235,distance:5.8,fov:33,back:.05,left:0,height:.86},
  reef:{yaw:.38,tilt:1.06,distance:5.9,fov:39,back:0,left:0,height:-.19},
  chart:{yaw:0,tilt:1.24,distance:20.2,fov:44,back:1.4,left:.2,height:0},
}
export function sculpt(){
 const root=new Node(),sea=createSea(),yard=createHarbour(),tug=createTug(),cargo=createCargo(),sky=createSky(),horizon=createHorizon()
 root.add(sky.root,horizon.root,sea.root,yard.root,cargo.root,tug.root)
 let current,start,view,changeTime=0
 const initial=launch()
 return {root,camera,volume:beaconVolume(),lighting:{background:'#7cc7dc',sky:'#fff1d7',ground:'#50938e',sun:'#ffebbe',intensity:1.8,ambient:.85},
 lens:{bloom:.091,threshold:1.12,exposure:.94,levels:3,samples:1,grain:0},
 update(p,clock,aspect,cam){
   p=p?.cargo?p:initial
   tug.root.position=[p.x,0,p.z];tug.root.rotation[1]=p.heading
   tug.update(p);yard.update(p);cargo.update(p);sea.update(p);horizon.update(p)
   if(!cam)return
   const id=p.view,template=frames[id]||frames.harbour
   const frame=id==='reef'?{...template,left:p.x-7.09,back:p.z-6.78}:template
   if(view!==id){start=current;view=id;changeTime=p.time}
   let ratio=start&&!p.paused?Math.min(1,(p.time-changeTime)/.66):1
   if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)ratio=1
   const t=ratio*ratio*(3-2*ratio)
   current=Object.fromEntries(Object.entries(frame).map(([k,v])=>[k,ratio<1?start[k]+(v-start[k])*t:v]))
   const {yaw,tilt,back,left,height,fov}=current,az=yaw+p.orbit
   const look=[p.x-left,height,p.z-back],dist=current.distance*Math.exp((.5-p.zoom)*1.04)*Math.max(1,.85/Math.max(.28,aspect))
   cam.perspective(fov,Math.max(.28,aspect),.06,200)
   cam.place([look[0]+dist*Math.cos(tilt)*Math.sin(az),height+dist*Math.sin(tilt),look[2]+dist*Math.cos(tilt)*Math.cos(az)],look)
   sky.update(p,cam,aspect)
 },dispose(){for(const item of [sea,yard,tug,cargo,sky,horizon])item.dispose()}}
}
