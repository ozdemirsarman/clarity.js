import {Node,material} from '@clarity-js/gl'
import {Loom,add,sub,mul,cross,unit} from './fabrication.js'
import {colors} from './optics.js'
const tau=Math.PI*2
const uniform=value=>({value})
function bell(u,v,inner=0){
 const a=tau*u,b=.013+v*(1.72-.03*inner)
 const pleat=Math.cos(16*a+.29*Math.sin(4*a)),spread=Math.sin(b)
 const r=(.294-.012*inner)*spread*(1+.030*pleat*spread**3+.014*Math.sin(6*a+.7))
 return [r*Math.cos(a),.255*Math.cos(b)-.009*inner+.024*pleat*v**3+.009*Math.sin(7*a+.5)*v*v,r*Math.sin(a)]
}
function bodies(){
 const membrane=new Loom(),arms=new Loom()
 membrane.sheet(112,34,0,(u,v)=>bell(u,v),()=>0,true)
 membrane.sheet(112,23,1,(u,v)=>bell(u,v,1),()=>0,true)
 // Rolled velum and 16 radial canals, with fine bifurcations towards the lip.
 membrane.arcTube(u=>bell(u,1),.0051,2,144,7)
 for(let i=0;i<16;i++){
  const base=i/16
  const track=v=>bell(base+.011*Math.sin(v*4.6+i*.4),.09+.89*v)
  arms.arcTube(track,u=>.002+.0018*Math.sin(u*Math.PI),3,26,5)
  for(const side of [-1,1])arms.arcTube(t=>bell(base+.011*Math.sin((.65+.35*t)*4.6+i*.4)+side*.013*t*t,.66+.32*t),.0015,3,11,5)
 }
 // Four gonads, bent into luminous horseshoes around the oral opening.
 for(let i=0;i<4;i++){
  const a=tau*i/4+.26,dist=.076
  arms.arcTube(t=>{
   const b=(.12+.78*t)*tau,r=.043*Math.cos(b)+dist,h=.032*Math.sin(b)
   return [r*Math.cos(a)-h*Math.sin(a),.129+.012*Math.cos(b)+.010*Math.cos(2*b),r*Math.sin(a)+h*Math.cos(a)]
  },t=>.006+.004*Math.sin(t*Math.PI),4,35,7)
 }
 for(let i=0;i<4;i++){
  const a=i*tau/4
  // Folded oral blades have broad lace-like edges and a narrow attached stem.
  arms.sheet(64,10,5,(u,v)=>{
   const height=u*(.48+.065*Math.sin(a+.2)),w=(v*2-1)*(.012+.050*Math.sin(Math.PI*u)**.7),angle=a+u*3.97+.37*Math.sin(u*7+i),
    r=.026+.046*u+.014*Math.cos(u*8+i),frill=Math.sin(34*u+1.3*Math.sin(8*u+i))*w*w*9.
   return [r*Math.cos(angle)+w*Math.cos(angle+.92)+frill*Math.cos(angle),.015-height+.027*Math.cos(27*u+i)*(v-.5),r*Math.sin(angle)+w*Math.sin(angle+.92)+frill*Math.sin(angle)]
  })
 }
 for(let i=0;i<34;i++){
  const a=tau*i/34+.048*Math.sin(i*6.77),length=.32+.39*(.5+.5*Math.sin(i*67.27))**.68
  const start=bell(a/tau,.97)
  arms.arcTube(t=>{
   const drift=.040*t+.035*Math.sin(6*t+i*.9)*t,angle=a+.21*Math.sin(7.3*t+i*.65)*t-.45*t
   const rad=Math.hypot(start[0],start[2])*(1-.28*t)+drift
   return [Math.cos(angle)*rad,start[1]-length*t,Math.sin(angle)*rad]
  },t=>(.0022+.0014*(.5+.5*Math.sin(i*3.21)))*(1-.73*t),6,25,5)
 }
 return [membrane.geometry(),arms.geometry()]
}
const vertex=`
in vec3 position,normal;in vec4 mark;uniform vec4 water,swim;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vN,vWorld,vLocal;out vec4 vMark;out float vId;
vec3 contract(vec3 p){
 float phase=swim.x,tail=clamp(-p.y*1.5,0.,1.),wave=sin(phase-tail*.93),rad=.96+.126*wave*(1.-.28*tail);
 p.xz*=rad;p.y*=1.02-.145*wave;p.y+=.021*cos(phase*.98)*(1.-tail);
 p.x+=tail*tail*(.080*sin(5.7*tail-phase*.87+swim.y)+.044*water.z*cos(phase*.65+tail*9.));
 p.z+=tail*tail*.074*cos(6.7*tail-phase*.74+swim.y);return p;
}
void main(){vec3 p=contract(position),n=normalize(normal+vec3(.000001));vec4 world=modelMatrix*vec4(p,1.);
 vec3 d=contract(position+n*.002)-p;vN=mat3(modelMatrix)*d;vWorld=world.xyz;vLocal=position;vMark=mark;vId=swim.y;
 gl_Position=projectionMatrix*viewMatrix*world;}`
const common=`in vec3 vN,vWorld,vLocal;in vec4 vMark;in float vId;uniform vec4 water;uniform vec3 cameraPosition;out vec4 pixel;`+colors
const membraneFrag=common+`
void main(){vec3 n=normalize(vN),eye=normalize(cameraPosition-vWorld);float edge=pow(1.-abs(dot(n,eye)),2.15),u=vMark.y,v=vMark.z,k=vMark.x;
 vec3 tint=medusa(water.y,vId);float rib=pow(.5+.5*cos(u*100.53+.79*sin(v*8.+u*25.)),7.);
 float tiny=pow(.5+.5*sin(u*292.+sin(v*42.)*.9),5.)*smoothstep(.5,.9,v);
 float rim=pow(smoothstep(.74,.995,v),2.);
 float reflectL=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.36,.74,.57)))),18.);
 vec3 c=mix(tint,vec3(1.,.94,.90),.16+.36*edge)+.20*reflectL+water.w*tint*.19;
 float alpha=(.151+.34*edge+.14*rib+.078*tiny+.24*rim)*(k>.5?.68:1.);
 if(k>1.5){c=tint*.88+.28;alpha=.66;}
 pixel=vec4(c,clamp(alpha,0.,.95));}`
const armsFrag=common+`
void main(){float k=vMark.x,u=vMark.y,v=vMark.z;vec3 tint=medusa(water.y,vId),n=normalize(vN),eye=normalize(cameraPosition-vWorld);
 float edge=pow(1.-abs(dot(n,eye)),2.);vec3 c=tint;float a=.64;
 if(k<3.5){c=mix(tint,vec3(.98,.97,1.),.28);a=.405;}
 else if(k<4.5){c=mix(tint,vec3(1.,.71,.48),.23)+.24;a=.95;}
 else if(k<5.5){float blade=.40+.60*pow(abs(v*2.-1.),2.);c=tint*(.83+.21*sin(33.*u+v*3.))+.22*edge;a=.27+.36*blade;}
 else {c=mix(tint,vec3(.94,.92,1.),.25+.24*u);a=.64-.31*u;}
 pixel=vec4(c+tint*.19*water.w,a);}`
export function createSwarm(water){
 const shapes=bodies(),root=new Node(),jellies=[]
 const lanes=[
  [-.26,.32,.010,.94,.28], [.38,.26,-.026,.71,2.72], [.06,-.25,.032,.63,4.1],[-.55,-.17,-.085,.48,1.6],[.54,-.24,-.099,.46,5.34]
 ]
 for(const [id,lane] of lanes.entries()){
  const group=new Node(),swim=uniform([0,id,0,0])
  for(let i=0;i<2;i++){
   const mat=material({vertex,fragment:i?armsFrag:membraneFrag,uniforms:{swim,water},cull:'none',blend:'alpha',depthWrite:false})
   const n=new Node(shapes[i],mat);n.cull=false;n.order=13+(i?0:1)-id*.04;n.name=i?'Oral lace and radial canals':'Translucent bell and velum';group.add(n)
  }
  group.name='Medusa '+(id+1);root.add(group);jellies.push({group,lane,swim,id})
 }
 return {root,update(clock,flow,pulse){
  for(const {group,lane,swim,id} of jellies){
   const [cx,cy,z,size,phase]=lane,t=clock*(.25+.027*id)+phase
   const a=t*.53,wx=.097*(.72+.28*flow),wy=.103*(.74+.26*flow)
   group.position=[cx+wx*Math.sin(a*1.56+phase),.14+cy+wy*Math.cos(a*1.14+phase)+.022*Math.sin(t*4.),z+.012*Math.sin(a+id)]
   group.scale=[size,size,size];group.rotation=[.53*Math.sin(a+.16)+.19, t*.08+phase, .33*Math.sin(a*1.4+phase)+.12*Math.cos(t)]
   swim.value=[clock*(1.56+.17*id)+phase+pulse*.65,id,0,0]
  }
 },dispose(){for(const shape of shapes)shape.dispose()}}
}
