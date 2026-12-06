import {Node} from '@clarity-js/gl'
import {createAurora} from './sky.js'
import {createShore} from './shore.js'
import {view} from '../exhibit/graphics.js'
export function createStage(){
 const sky=createAurora(),shore=createShore(),root=new Node().add(sky.root,shore.root)
 let old=0,arrival=-100,phase=0
 return {root,ready:Promise.all([sky.ready,shore.ready]),update(s,api){
  if(s.action!==old){arrival=s.time;old=s.action}
  const age=s.time-arrival,boost=age<9?Math.sin(Math.PI*age/9)**.7:0
  phase+=s.dt*(1+boost*1.7)
  const yaw=s.yaw*.205,p=.192+s.pitch*.079
  view(api,s.aspect,(59+13*Math.max(0,1-s.aspect)/.55)/s.zoom,[0,1.6,0],[Math.sin(yaw)*Math.cos(p),1.6+Math.sin(p),-Math.cos(yaw)*Math.cos(p)])
  const state={...s,time:phase,formation:s.preset,intensity:Math.min(1.4,.05+s.level*.94+.56*boost)}
  sky.update(state);shore.update(state)
  return boost>.10?(s.tr?'Güneş atımı gölün üzerinde':'Solar pulse over the lake'):''
 },dispose(){sky.dispose();shore.dispose()}}
}
