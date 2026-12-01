import { Node } from '@clarity-js/gl'
import { createIslands } from './islands.js'
import { createSky } from './sky.js'
import { createFalls } from './falls.js'
import { createSwifts } from './swifts.js'

const camera={fov:54,near:.12,far:480,position:[4,19,25],lookAt:[0,13.7,0]}
export function sculpt(){
  const root=new Node(),sky=createSky(),islands=createIslands(),falls=createFalls(),swifts=createSwifts()
  root.add(sky.node,islands.root,falls.root,swifts.node)
  return {root,camera,lighting:{background:'#a7b2cc',sky:'#c1d8f0',ground:'#695842',sun:'#ffdda1',intensity:2,ambient:.76,position:[-42,16,-89]},lens:{bloom:.115,threshold:1.45,exposure:1.0,levels:4,samples:1,grain:0},
    update(p={},clock=0,aspect=1,cam){
      const x=p.x??4,y=p.y??19,z=p.z??25,time=p.time??clock
      if(cam){
        const yaw=p.yaw??-.159,pitch=p.pitch??-.205,roll=p.roll??0
        const sin=Math.sin,cos=Math.cos,forward=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)]
        const side=[cos(yaw),0,sin(yaw)],upper=[-sin(yaw)*sin(pitch),cos(pitch),cos(yaw)*sin(pitch)]
        const up=upper.map((v,i)=>v*cos(roll)+side[i]*sin(roll))
        cam.perspective(aspect<.9?63:54,Math.max(.25,aspect),camera.near,camera.far)
        cam.place([x,y,z],[x+forward[0],y+forward[1],z+forward[2]],up)
        sky.update(p,cam,time,aspect)
      }
      islands.update({...p,time});falls.update(p,time);swifts.update(time,p.sunBlend??p.sun??0)
    },dispose(){sky.dispose();falls.dispose();islands.dispose();swifts.dispose()}}
}
