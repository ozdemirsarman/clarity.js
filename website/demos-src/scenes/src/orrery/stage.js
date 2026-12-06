import {Geometry,Node,Texture,loadTexture,material} from '@clarity-js/gl'
import {screen,view} from '../exhibit/graphics.js'
import {instrument,porthole} from './fabrication.js'
import {basicVertex,instrumentFrag,backFrag,glassFrag,roomFrag,colors} from './optics.js'
import {createSwarm} from './medusae.js'
import roomURL from './observatory.webp'

const uniform=value=>({value})
function makerPlate(){
 const label=document.createElement('canvas');label.width=640;label.height=96
 const ctx=label.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,640,96)
 ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 43px Georgia, serif';ctx.fillText('T I D A L   O R R E R Y',320,53)
 ctx.font='15px monospace';ctx.fillText('PELAGIC  INSTRUMENTS   /   No. VII',320,82)
 return new Texture({width:label.width,height:label.height,data:label,srgb:false,wrap:'clamp',mipmap:true})
}
function plankton(water){
 const count=142,seed=[]
 for(let i=0;i<count;i++)seed.push((i+.5)/count,((i*67)%157)/157,((i*13)%59)/59,((i*73)%101)/101)
 const geometry=new Geometry({instances:count,attributes:{position:{data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},samplePoint:{size:4,instanced:true,data:Float32Array.from(seed)}}})
 const vertex=`in vec3 position;in vec4 samplePoint;uniform vec4 water;uniform mat4 viewMatrix,projectionMatrix;out vec2 shape;out float heat;
 void main(){float t=water.x*.075,angle=samplePoint.y*6.28318+t*(.37+samplePoint.z*.44),r=.91*sqrt(samplePoint.x);vec3 p=vec3(r*cos(angle),.14+r*sin(angle),-.205+samplePoint.w*.37);vec4 v=viewMatrix*vec4(p,1.);float radius=.0012+.0025*samplePoint.w;v.xy+=position.xy*radius;shape=position.xy;heat=.21+.58*samplePoint.z+.16*sin(t+samplePoint.x*25.);gl_Position=projectionMatrix*v;}`
 const fragment=`in vec2 shape;in float heat;uniform vec4 water;out vec4 pixel;`+colors+`void main(){float a=1.-smoothstep(.15,1.,length(shape));pixel=vec4(.31+.6*spectrum(water.y),a*heat*.76);}`
 const node=new Node(geometry,material({vertex,fragment,uniforms:{water},blend:'alpha',depthWrite:false,cull:'none'}));node.name='Suspended plankton';node.cull=false;node.order=16
 return {node,dispose(){geometry.dispose()}}
}
export function createStage(){
 const root=new Node(),water=uniform([0,0,.55,0]),framing=uniform([1,1,0,0]),bench=uniform([.5,.9,3.9,22]),plate=makerPlate(),chamber=uniform(null)
 const room=screen('Marine archive · twilight observatory',roomFrag,{chamber,framing,bench},-999)
 const types=[instrument(),porthole('back'),porthole('glass')]
 const body=new Node(types[0],material({vertex:basicVertex,fragment:instrumentFrag,uniforms:{chamber,water,plate:uniform(plate)},cull:'none'}))
 const backing=new Node(types[1],material({vertex:basicVertex,fragment:backFrag,uniforms:{water},cull:'none'}))
 const lens=new Node(types[2],material({vertex:basicVertex,fragment:glassFrag,uniforms:{chamber,water},cull:'none',blend:'alpha',depthWrite:false}))
 body.name='Cast enamel flow chamber, copper vernier and brass work';backing.name='Indigo water and caustic field';lens.name='Curved museum glass with reflected room';lens.order=20
 body.cull=backing.cull=lens.cull=false
 const swarm=createSwarm(water),snow=plankton(water)
 root.add(room.node,body,backing,swarm.root,snow.node,lens)
 let dead=false,clock=0,prior=-1,pulse=-100,selected=0,last=0
 const ready=loadTexture(roomURL,{srgb:false,wrap:'clamp',anisotropy:4}).then(tex=>{if(dead)tex.dispose();else chamber.value=tex})
 return {root,ready,update(s,api){
  const aspect=s.aspect||1.6,dt=Math.max(0,Math.min(.1,s.dt??(s.time-last))),t=s.time||0,level=s.level??.6
  if(s.action!==prior){if(prior>=0)pulse=t;prior=s.action}
  const burst=Math.exp(-Math.max(0,t-pulse)*1.56),ease=1.-Math.exp(-dt*6.)
  selected=s.paused?Number(s.preset||0):selected+(Number(s.preset||0)-selected)*ease;clock+=dt*(.48+level*1.58+1.64*burst)
  water.value=[clock,selected,level,burst];swarm.update(clock,level,burst)
  const yaw=s.yaw||0,pitch=s.pitch||0,zoom=s.zoom||1
  const fov=34.,distance=(5.05/zoom)*Math.max(1,.96/aspect),angle=.102+yaw*.43
  const targetY=aspect<.8?-.36:-.08
  view(api,aspect,fov,[Math.sin(angle)*distance,.22+pitch*.72,Math.cos(angle)*distance],[0,targetY,0],36)
  // Project the actual foot to the bench. A portrait crop brings the work surface
  // upward, keeping the instrument grounded as the frame or lens changes.
  const matrix=api.camera.viewProjection,footY=-1.318,footZ=.10
  const w=footY*matrix[7]+footZ*matrix[11]+matrix[15]
  const footX=.5+.5*(footY*matrix[4]+footZ*matrix[8]+matrix[12])/w
  const contact=.5-.5*(footY*matrix[5]+footZ*matrix[9]+matrix[13])/w
  const portrait=Math.max(0,Math.min(1,(.97-aspect)/.4))
  const roomAspect=1672/941,scale=.965-.28*portrait,sy=Math.min(1,roomAspect/aspect)*scale
  const shelf=contact-(.17-.085*portrait)
  const shift=.725-((shelf-.5)*sy+.5)
  framing.value=[Math.min(1,aspect/roomAspect)*scale,sy,yaw*.014,Math.max(-.5*(1-sy),Math.min(.5*(1-sy),shift))]
  bench.value=[footX,contact,3.8-.88*portrait,26.]
  last=t
  return ''
 },dispose(){
  if(dead)return;dead=true;room.dispose();plate.dispose();chamber.value?.dispose();for(const g of types)g.dispose();swarm.dispose();snow.dispose()
 }}
}
