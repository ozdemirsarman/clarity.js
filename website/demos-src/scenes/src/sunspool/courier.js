import {Geometry,Node,loadTexture,material} from '@clarity-js/gl'
import sheetUrl from './courier.webp'

const TAU=Math.PI*2
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
const param=value=>({value})
const cells=[
 [6,6,289,490],[518,6,126,402],[1030,6,174,483],[1542,6,419,197],
 [6,518,465,166],[518,518,490,363],[1030,518,339,355],[1542,518,396,490],
]

// The atlas holds the original cut-paper coat, paired sleeves and boots, brush tail and red silk.
// A common subdivided surface lets elbows, knees and ankles bend through the drawn material.
const vertex=`
in vec3 position;in vec2 uv;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 rect,shape,socket,angles,offset,flutter;
out vec2 atlasUV;
vec2 turn(vec2 v,float theta) {float c=cos(theta),s=sin(theta);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
vec2 localAt(vec2 q) {return vec2((q.x-shape.z)*shape.x,(shape.w-q.y)*shape.y);}
void main(){
 vec2 q=localAt(uv),elbow=localAt(socket.xy),ankle=localAt(socket.zw);
 vec2 upper=turn(q,angles.x);
 vec2 lower=turn(elbow,angles.x)+turn(q-elbow,angles.y);
 vec2 foot=turn(elbow,angles.x)+turn(ankle-elbow,angles.y)+turn(q-ankle,angles.z);
 vec2 base=mix(upper,lower,smoothstep(socket.y-.057,socket.y+.057,uv.y));
 base=mix(base,foot,smoothstep(socket.w-.046,socket.w+.046,uv.y));
 float loose=pow(1.-uv.x,1.55);
 base.y+=loose*flutter.x*(sin(flutter.y+4.25*uv.x)+.37*sin(1.43*flutter.y+6.1*uv.x));
 base.x+=loose*flutter.z*cos(flutter.y+3.*uv.x);
 vec4 world=modelMatrix*vec4(offset.xy+base,offset.z+flutter.w*loose*sin(flutter.y),1.);
 gl_Position=projectionMatrix*viewMatrix*world;
 atlasUV=rect.xy+uv*rect.zw;
}`
const fragment=`
in vec2 atlasUV;
uniform sampler2D inkPlate;uniform vec4 ink;
out vec4 pixel;
void main(){
 vec4 color=texture(inkPlate,atlasUV);
 if(color.a<.035)discard;
 pixel=vec4(color.rgb*ink.rgb,color.a*ink.a);
}`

function skinGrid() {
 const points=[],uv=[],indices=[],cols=12,rows=32
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  points.push(x/cols,1-y/rows,0);uv.push(x/cols,y/rows)
  if(x&&y){const n=y*(cols+1)+x;indices.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1)}
 }
 return new Geometry({attributes:{position:{size:3,data:new Float32Array(points)},uv:{size:2,data:new Float32Array(uv)}},index:new Uint16Array(indices)})
}

// Angles are measured forwards from vertical down in the camera-facing plane.
function strideLeg(t,hipY) {
 const stance=.54,reach=1.69*stance*.5
 let stepX,sole,shoeAngle
 if(t<stance){
  const w=t/stance
  stepX=mix(reach,-reach,w);sole=0
  shoeAngle=.22*(1-ease(0,.33,w))-.73*ease(.63,1,w)
 }else{
  const u=(t-stance)/(1-stance),s=ease(0,1,u)
  stepX=mix(-reach,reach,s)-.078*Math.sin(TAU*u)
  sole=.335*Math.pow(Math.sin(u*Math.PI),.84)
  shoeAngle=mix(-.73,.22,s)-.43*Math.sin(Math.PI*u)
 }
 const heel=rotate(-.044,-.125,shoeAngle),toe=rotate(.189,-.119,shoeAngle)
 return toLeg(stepX,sole-hipY-Math.min(heel[1],toe[1]),shoeAngle)
}
function toLeg(dx,dy,foot){
 const thigh=.438,calf=.354
 const distance=clamp(Math.hypot(dx,dy),.10,thigh+calf-.001)
 const projected=(thigh*thigh-calf*calf+distance*distance)/(2*distance)
 const side=Math.sqrt(Math.max(.000001,thigh*thigh-projected*projected))
 const angle=Math.atan2(dx,-dy),upper=angle+Math.atan2(side,projected)
 const knee=rotate(0,-thigh,upper),target=rotate(0,-distance,angle)
 return [upper,Math.atan2(target[0]-knee[0],knee[1]-target[1]),foot,0]
}
function mixAngles(a,b,u){return [mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u),0]}

export function createCourier(){
 const root=new Node(),body=new Node(),grid=skinGrid(),plate=param(null)
 const pieces=[],straight=[.5,2,.5,3]
 let disposed=false
 root.name='Sunspool • courier';root.add(body)
 const ready=loadTexture(sheetUrl,{srgb:false,filter:'linear',wrap:'clamp',anisotropy:4}).then(tex=>{if(disposed)tex.dispose();else plate.value=tex})
 function part(name,cell,height,pivot,joints,depth,tint=[1,1,1]){
  const [x,y,w,h]=cells[cell],u={
   inkPlate:plate,rect:param([x/2048,y/1024,w/2048,h/1024]),shape:param([height*w/h,height,...pivot]),
   socket:param(joints),angles:param([0,0,0,0]),offset:param([0,0,depth,0]),flutter:param([0,0,0,0]),ink:param([...tint,1])
  }
  const node=new Node(grid,material({vertex,fragment,uniforms:u,blend:'alpha',depthWrite:false,cull:'none'}))
  node.name=name;node.cull=false;node.order=80+pieces.length;body.add(node);pieces.push(node)
  return {u,node,depth}
 }
 const legJoints=[.347,.496,.332,.872],armJoints=[.424,.509,.552,.765]
 const farLeg=part('Indigo trousers · far',2,.943,[.36,.032],legJoints,-.052,[.74,.76,.79])
 const farArm=part('Courier sleeve · far',1,.7,[.42,.099],armJoints,-.042,[.75,.77,.81])
 const tail=part('Fennec brush tail',3,.380,[.96,.48],straight,-.035)
 const scarf=part('Forked scarf · red silk',4,.293,[.932,.495],straight,-.029)
 const nearLeg=part('Indigo trousers · near',2,.943,[.36,.032],legJoints,0)
 const coat=part('Fennec · face, coat and sun spool',0,1.084,[.492,.878],straight,.024)
 const nearArm=part('Courier sleeve · near',1,.7,[.42,.099],armJoints,.036)
 const wide=part('Clearing the parapet',5,1.30,[.505,.58],straight,.052)
 const tuck=part('Somersault · gathered knees',6,1.115,[.54,.61],straight,.054)
 const salute=part('Raise the bronze sun spool',7,1.90,[.639,.596],straight,.055)
 function place(part,x,y,angles,opacity=1,flutter=[0,0,0,0]){
  part.node.visible=opacity>.001
  if(!part.node.visible)return
  part.u.offset.value=[x,y,part.depth,0];part.u.angles.value=angles
  part.u.flutter.value=flutter
  const ink=part.u.ink.value
  if(ink[3]!==opacity)part.u.ink.value=[ink[0],ink[1],ink[2],opacity]
 }
 const rigid=angle=>[angle,angle,angle,0]
 function update(s){
  const time=s.time,air=clamp(s.air||0),fin=s.phase==='finish',flying=s.phase==='flight',fall=s.phase==='fall'
  const stride=((s.stride||0)%1+1)%1,ang=TAU*stride,land=clamp(s.landing||0),soft=s.soft
  let hip=.792-.040*Math.cos(ang*2)-.13*land
  if(flying||fall)hip=.795
  if(fin)hip=.768
  root.position=[s.x,s.y+hip,.012];body.rotation=[0,0,s.spin||0]
  const breeze=soft?0:time*9.3
  const rising=flying?ease(0,.15,air)*(1-ease(.84,1,air)):0
  const somersault=s.leg===1||Math.abs(s.spin||0)>.16
  const flightPose=flying?ease(.105,.20,air)*(1-ease(.78,.90,air)):0
  // Only the most compact middle of the second jump uses the painted tuck.
  // The rig stretches away from (and returns to) the same hip pivot on either side.
  const acrobat=somersault?flightPose:0
  const leap=somersault?0:flightPose
  const victory=fin?ease(.06,.35,s.finishAge??1):0
  const paint=Math.max(acrobat,leap,victory),alpha=1-paint
  const lean=fin?-.01:fall?.32:-.176-.035*Math.sin(ang*2)-.14*land-rising*(somersault?.36:.65)
  const shoulders=rotate(-.029,.314,lean),throat=rotate(.077,.469,lean)
  const animateLeg=(part,t,layer)=>{
   const run=strideLeg(t,hip)
   const jump=somersault&&flying?toLeg(layer===1?.20:.035,-.23,-.63):layer===1?toLeg(.61,-.31,.20):toLeg(-.53,-.44,-.94)
   const posed=fin?toLeg(layer*.19,-hip+.132,0):mixAngles(run,jump,fall?.96:rising)
   place(part,layer*.048,0,posed,alpha)
  }
  animateLeg(nearLeg,stride,1);animateLeg(farLeg,(stride+.5)%1,-1)
  const animateArm=(part,t,layer)=>{
   const swing=-.125-.94*Math.cos(TAU*t),fore=swing+1.17+.27*Math.sin(TAU*t)
   const arc=fall?.72:rising
   const upper=fin?layer*.27:mix(swing,layer===1?1.53:-1.24,arc)
   const wrist=fin?upper+.23:mix(fore,layer===1?1.75:-.57,arc)
   place(part,shoulders[0]+layer*.017,shoulders[1], [upper,wrist,wrist-.135,0],alpha)
  }
  animateArm(nearArm,stride,1);animateArm(farArm,(stride+.5)%1,-1)
  place(coat,0,0,rigid(lean),alpha)
  place(tail,-.088,.02,rigid(.11*Math.sin(ang-.35)+.075*land),alpha,[soft?0:.041,breeze*.59,.008,.009])
  place(scarf,throat[0],throat[1],rigid(-.035+.057*Math.cos(ang)),alpha,[soft?0:.066,breeze,.016,.017])
  place(wide,0,0,rigid(-.075+.13*(air-.5)),leap,[soft?0:.037,breeze,.01,0])
  place(tuck,0,.005,rigid(-.055),acrobat,[soft?0:.021,breeze,.005,0])
  place(salute,0,0,rigid(fin&&!soft?.012*Math.sin((s.finishAge??0)*2):0),victory,[soft?0:.012,breeze*.52,.003,0])
 }
 return {root,ready,update,dispose(){disposed=true;plate.value?.dispose();grid.dispose()}}
}
