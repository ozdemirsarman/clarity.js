import {Node,Geometry,material} from '@clarity-js/gl'
import {param} from '../exhibit/graphics.js'
import {terraces} from './route.js'
const worldVertex=`
in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec3 wp;
void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const shade=`
in vec3 wp;uniform vec4 foot;out vec4 pixel;
float seg(vec2 p,vec2 a,vec2 b,float r,float blur){
 vec2 d=b-a;float u=clamp(dot(p-a,d)/dot(d,d),0.,1.);return 1.-smoothstep(r,r+blur,length(p-a-u*d));
}
void main(){
 float h=max(0.,foot.y-wp.y);
 vec2 p=wp.xz-vec2(foot.x+.47*h,.09+.13*h);
 float blur=.075+.10*h,stepPhase=sin(foot.z*6.2832),stride=stepPhase*(.28+.04*cos(foot.z*12.56));
 float legs=max(seg(p,vec2(stride,.035),vec2(.49,.15),.072,blur),seg(p,vec2(-stride,-.03),vec2(.49,.15),.069,blur));
 float body=seg(p,vec2(.43,.15),vec2(.91,.21),.141,blur);
 float head=seg(p,vec2(.93,.215),vec2(1.05,.22),.112,blur);
 float tail=seg(p,vec2(.47,.14),vec2(-.02,.27+sin(foot.z*6.283)*.06),.086,blur);
 float a=max(max(legs,body),max(head,tail))*.32*exp(-h*.37);
 float contact=exp(-dot(p/vec2(.41,.16),p/vec2(.41,.16))*1.8-h*3.)*.23;
 if(a+contact<.008)discard;pixel=vec4(.17,.087,.119,min(.48,a+contact));
}`
const dustVertex=`
in vec2 position;in vec4 origin;in vec4 flight;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 clock;out vec2 q;out vec2 fade;
void main(){
 float age=clock.x-origin.w,life=flight.w;
 float u=clamp(age/life,0.,1.);float rad=(.017+.049*u)*abs(flight.z);
 vec3 p=origin.xyz+vec3(flight.x*age,flight.y*age-1.36*age*age,.08*u);
 p.xy+=position*rad;q=position;fade=vec2(age<0.||age>life?0.:(1.-u)*(1.-u),flight.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const dustFrag=`
in vec2 q,fade;out vec4 pixel;
void main(){
 float a=(1.-smoothstep(.30,1.,length(q*vec2(.9,1.12))))*fade.x;
 if(a<.035)discard;
 pixel=vec4(mix(vec3(.91,.64,.34),vec3(1.,.89,.59),fract(abs(fade.y)*3.2)),a*.64);
}`
export function createFootprints(){
 const root=new Node(),foot=param([0,0,0,0]),clock=param([0,0,0,0])
 const pts=[],indices=[]
 for(const {start,end,y} of terraces){
  const off=pts.length/3;pts.push(start,y+.032,-1.28,end,y+.032,-1.28,end,y+.032,1.25,start,y+.032,1.25)
  indices.push(off,off+1,off+2,off,off+2,off+3)
 }
 const floor=new Geometry({attributes:{position:{size:3,data:new Float32Array(pts)}},index:new Uint16Array(indices)})
 const shadow=new Node(floor,material({vertex:worldVertex,fragment:shade,uniforms:{foot},blend:'alpha',depthWrite:false,cull:'none'}));shadow.name='Sunspool • foot contact and projected shadow';shadow.cull=false;shadow.order=4
 const count=60,origins=new Float32Array(count*4),flights=new Float32Array(count*4)
 for(let i=0;i<count;i++){origins[i*4+3]=-100;flights[i*4+3]=1}
 const geom=new Geometry({attributes:{
  position:{size:2,data:[-1,-1,1,-1,1,1,-1,1]},
  origin:{size:4,data:origins,instanced:true,dynamic:true},
  flight:{size:4,data:flights,instanced:true,dynamic:true}},
  index:new Uint16Array([0,1,2,0,2,3]),instances:count})
 const motes=new Node(geom,material({vertex:dustVertex,fragment:dustFrag,uniforms:{clock},blend:'alpha',depthWrite:false,cull:'none'}));motes.name='Sunspool • windblown landing dust';motes.order=9;motes.cull=false
 root.add(shadow,motes)
 let head=0,step=-1,event=-1,oldTime=-1
 const fract=x=>x-Math.floor(x)
 function burst(s,n,power){
  for(let i=0;i<n;i++){
   const a=fract(Math.sin((head+11)*57.)*4329.),b=fract(Math.sin((head+31)*21.7)*9832.)
   const index=4*(head++%count)
   origins.set([s.x-.10+(a-.5)*.22,s.y+.056,.08+(b-.5)*.16,s.time],index)
   flights.set([(-.15-1.1*a)*power,(.36+.84*b)*power,.68+.78*a,.26+.32*b],index)
  }
  geom.touch('origin').touch('flight')
 }
 return {root,update(s){
  if(s.time<oldTime){for(let i=0;i<count;i++)origins[i*4+3]=-100;geom.touch('origin');event=-1;step=-1}
  oldTime=s.time;foot.value=[s.x,s.y,s.stride,0];clock.value=[s.time,0,0,0]
  if(!s.soft){
   const k=Math.floor(s.x/.845)
   if(s.phase==='run'&&step!==k){step=k;burst(s,4,.66)}
   if(s.event!==event){event=s.event;if(s.lastEvent==='land')burst(s,17,1.25);else if(s.lastEvent==='leap'||s.lastEvent==='flip')burst(s,8,.96)}
  }
 },dispose(){floor.dispose();geom.dispose()}}
}
