import {Geometry,Node,material} from '@clarity-js/gl'
import {seeded} from './airPaint.js'

const seedVertex=`
in vec3 position,opposite,anchor;in vec2 widthAndInk;in vec4 drift;
uniform mat4 viewMatrix,projectionMatrix;uniform vec4 climate;
out float ink,opacity;
vec3 suspend(vec3 v,float turn,float tilt){
 float c=cos(tilt),s=sin(tilt);
 vec3 p=vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);
 c=cos(turn);s=sin(turn);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
}
void main(){
 float t=climate.x,phase=drift.y,tide=(.30+.83*climate.z)*t,wind=sin(.15*tide+phase);
 float dy=.26*sin(t*.76+phase)+.14*cos(t*.42+phase);
 vec3 base=anchor+vec3(2.0*sin(.081*tide+phase)+.53*climate.w,.47*wind+dy,.62*cos(.14*tide+phase));
 float angle=.32*t+phase,lean=.31+.58*wind+climate.w*.48;
 vec3 P=base+suspend(position,angle,lean)*drift.x;
 vec3 Q=base+suspend(opposite,angle,lean)*drift.x;
 vec4 a=viewMatrix*vec4(P,1.),b=viewMatrix*vec4(Q,1.);
 vec2 d=b.xy-a.xy;vec2 normal=vec2(-d.y,d.x)/max(.00001,length(d));
 a.xy+=normal*widthAndInk.x*(.0045*drift.x+.00027*max(0.,-a.z));
 gl_Position=projectionMatrix*a;ink=widthAndInk.y;
 opacity=(.54+.41*drift.z)*smoothstep(.9,2.6,-a.z)*(1.-smoothstep(35.,64.,-a.z));
}`
const seedsFragment=`in float ink,opacity;out vec4 pixel;
void main(){vec3 c=mix(vec3(.23,.17,.104),vec3(1.08,1.11,1.0),ink);pixel=vec4(c,opacity);}`
const birdVertex=`in vec3 position,anchor;in vec4 drift;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 climate;
out float depth;
void main(){
 float t=climate.x,a=drift.y+t*.072*drift.w;
 vec3 center=anchor+vec3(6.3*cos(a),.72*sin(a*2.+drift.x),3.9*sin(a));
 vec2 f=normalize(vec2(-6.3*sin(a),3.9*cos(a))),side=vec2(-f.y,f.x);
 vec3 p=position;p.y+=.52*p.x+.63*abs(p.x)*sin(8.5*t+2.*drift.y-abs(p.x))*smoothstep(-.72,.23,sin(t*1.7+drift.y));
 vec2 at=p.x*side+p.z*f;vec4 v=viewMatrix*vec4(center+vec3(at.x,p.y,at.y)*drift.x,1.);
 gl_Position=projectionMatrix*v;depth=-v.z;
}`
const birdFragment=`in float depth;out vec4 pixel;
void main(){pixel=vec4(mix(vec3(.070,.090,.113),vec3(.23,.30,.35),smoothstep(21.,78.,depth)),1.);}`

export function createAirborne(climate){
 const root=new Node(),random=seeded(204822),positions=[],other=[],traits=[],anchors=[],drifts=[]
 const segment=(a,b,width,ink)=>{
   for(const [p,q,s] of [[a,b,-1],[a,b,1],[b,a,-1],[a,b,-1],[b,a,-1],[b,a,1]]){
     positions.push(...p);other.push(...q);traits.push(s*width,ink)
   }
 }
 segment([0,-.22,0],[.013,-.16,.003],1.9,0)
 segment([.013,-.16,.003],[0,.105,0],.62,.61)
 for(let i=0;i<19;i++){
   const a=i*6.2832/19+.09*random(),r=.113+.058*random(),h=.17+.09*random()
   const mid=[r*.58*Math.cos(a),h*.89,r*.58*Math.sin(a)],end=[r*Math.cos(a),h,r*Math.sin(a)]
   segment([0,.105,0],mid,.59,.88);segment(mid,end,.50,1.)
 }
 for(let i=0;i<99;i++){
   const x=-33+random()*58,y=-5+random()*18,z=-46+random()*58
   if(Math.hypot(x,z)<1.9)continue
   anchors.push(x,y,z);drifts.push(.58+.75*random(),6.28*random(),random(),0)
 }
 const inst=(size,values)=>({size,data:new Float32Array(values),instanced:true})
 const sg=new Geometry({attributes:{position:{size:3,data:positions},opposite:{size:3,data:other},widthAndInk:{size:2,data:traits},anchor:inst(3,anchors),drift:inst(4,drifts)},instances:anchors.length/3})
 const seeds=new Node(sg,material({vertex:seedVertex,fragment:seedsFragment,uniforms:{climate},blend:'alpha',depthWrite:false,cull:'none'}))
 seeds.cull=false;seeds.order=8;seeds.name='Loose pappus drifting between stations'
 const wings=[],perches=[],glides=[]
 const tri=(a,b,c)=>wings.push(...a,...b,...c)
 for(const d of [-1,1]){
   const head=[0,0,.18],back=[d*.07,.025,.07],tail=[.045*d,.015,-.24],joint=[.38*d,.085,-.02],pin=[.77*d,-.06,-.20],edge=[.32*d,.024,-.105]
   tri(head,back,tail);tri(head,tail,[0,.036,-.19]);tri(back,joint,edge);tri(joint,pin,edge);tri(back,edge,tail)
 }
 for(const [x,y,z] of [[-18,7,-36],[13,9,-26],[11,-1,29],[-30,5,2]]){
   for(let i=0;i<6;i++){perches.push(x+i*.55,y+(random()-.5)*1.36,z+i*.38);glides.push(.51+.4*random(),i*.46+1.5*random(),random(),.85+.24*random())}
 }
 const bg=new Geometry({attributes:{position:{size:3,data:wings},anchor:inst(3,perches),drift:inst(4,glides)},instances:perches.length/3})
 const birds=new Node(bg,material({vertex:birdVertex,fragment:birdFragment,uniforms:{climate},cull:'none'}))
 birds.name='Kites on distant thermals';birds.cull=false;root.add(birds,seeds)
 return {node:root,dispose(){sg.dispose();bg.dispose()}}
}
