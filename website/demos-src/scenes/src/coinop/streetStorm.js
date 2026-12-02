import {Geometry,Node,material} from '@clarity-js/gl'
import {random} from '../caldera/land.js'

const spriteVertex=`
in vec3 position;in vec4 seed,scatter;
uniform mat4 viewMatrix,projectionMatrix;uniform vec4 skyWater,streetLight;uniform vec3 squall;
out vec2 uv;out vec3 pigment;out float opacity,shape,habit;
float shelter(vec3 w){
 return 1.;
}
void main(){
 float t=skyWater.x,rain=skyWater.y,ice=skyWater.z,snow=skyWater.w;
 float kind=scatter.w,flash=streetLight.w;
 float wind=squall.x,storm=squall.y,phase=seed.z,lo=seed.y;
 float span=9.5;
 vec3 w=vec3(scatter.x,0.,scatter.y);
 float speed=5.52+3.65*lo,stretch=.10+.21*seed.x,halfWidth=.0051+.0036*phase;
 float density=rain+.43*ice;
 float age=fract(t*speed/span+phase);
 float frequency=1.21+seed.x*.86;
 float rainSlip=.012+wind*(.121+.085*storm);
 float snowDrift=0.;
 shape=kind;habit=seed.x;uv=position.xy;
 if(kind>.5&&kind<1.5){
  speed=2.6+2.5*lo;age=fract(t*speed/span+phase);
  stretch=.010+.019*seed.x;halfWidth=.007+.009*phase;density=ice;
  rainSlip=wind*.32+.062*sign(wind);
 }
 if(kind>1.5&&kind<2.5){
  speed=.48+.71*lo;age=fract(t*speed/span+phase);
  stretch=.014+.037*seed.x;halfWidth=.012+.031*seed.x;density=snow;
  rainSlip=.025+.31*wind;
  snowDrift=.15*sin(t*frequency+seed.z*54.)+.105*sin(t*.65+scatter.x*1.3);
 }
 float roof=step(-1.84,w.z)*step(w.z,.434)*.16;
 w.y=roof+(1.-age)*span;w.x+=age*span*rainSlip+snowDrift;w.z+=snowDrift*.47;
 if(kind>2.5){
  float life=fract(t*(1.28+seed.x*1.65)+seed.z*9.);
  density=rain*.74+ice;
  float rebound=step(life,.45);
  float u=clamp(life/.45,0.,1.);
  vec2 radial=vec2(cos(seed.z*38.7),sin(seed.z*38.7));
  w.xz=vec2(scatter.x,scatter.y)+radial*u*(.023+.066*seed.y);
  float base=step(w.z,.44)*.16;
  float carBox=step(abs(w.x-.65),2.19)*step(abs(w.z-1.68),.79);
  w.y=base+.008+sin(u*3.14159)*(.019+.054*seed.y)*(.77+.85*ice);
  stretch=(.006+.018*(1.-u))*(.67+.65*seed.y);halfWidth=.0053+.004*seed.y;
  density*=rebound*(1.-carBox);age=u;
  rainSlip=-radial.x*.21;
 }
 float neon=exp(-.14*length((w-vec3(-1.11,2.86,-1.45))*vec3(.9,.51,.72))*length((w-vec3(-1.11,2.86,-1.45))*vec3(.9,.51,.72)))*streetLight.y;
 vec3 l=w-vec3(3.65,4.52,-.20);float lamp=exp(-dot(l.xz,l.xz)/(1.+.30*max(0.,-l.y)))*exp(-.20*max(0.,l.y));
 float sideHaze=exp(-.15*abs(w.z-1.5));
 pigment=mix(vec3(.20,.225,.30),vec3(.62,.31,.52),neon*.79);
 pigment=mix(pigment,vec3(1.16,.78,.43),lamp);
 opacity=(.084+.088*seed.w+.13*neon+.27*lamp+.055*sideHaze)*(1.+.47*storm);
 if(kind>.5&&kind<2.5){
  pigment=mix(vec3(.50,.59,.77),vec3(1.12,.50,.80),neon*.61);
  pigment=mix(pigment,vec3(1.12,.84,.58),lamp*.85);
  opacity=.46+.28*lo+.21*neon;
 }
 if(kind>2.5){opacity=(.16+.29*lo+.14*lamp+.11*neon)*(1.-.63*age);pigment+=.054;}
 pigment+=flash*vec3(.45,.55,.90);
 opacity*=density*shelter(w)*smoothstep(.001,.045,density);
 if(seed.w>clamp(.12+1.17*density,0.,1.))opacity=0.;
 vec4 eye=viewMatrix*vec4(w,1.);
 vec2 local=position.xy;
 if(kind>1.5&&kind<2.5){
   float a=t*(.57+lo)+phase*37.;float co=cos(a),si=sin(a);
   vec2 rotated=vec2(local.x*co-local.y*si,local.x*si+local.y*co);
   eye.xy+=rotated*vec2(halfWidth,stretch);
 }else{
   vec4 tip=viewMatrix*vec4(w+vec3(-rainSlip,1.,0.)*stretch,1.);
   vec2 dir=normalize(tip.xy-eye.xy+vec2(.00001,.00001));vec2 side=vec2(dir.y,-dir.x);
   eye.xy+=side*(halfWidth*local.x)+(tip.xy-eye.xy)*local.y;
 }
 gl_Position=projectionMatrix*eye;
}
`
const spriteFragment=`
in vec2 uv;in vec3 pigment;in float opacity,shape,habit;out vec4 pixel;
void main(){
 float mask=0.;
 if(shape<.5){
  float across=1.-smoothstep(.31,1.,abs(uv.x));
  mask=across*(.25+.75*smoothstep(-1.,.69,uv.y))*(1.-smoothstep(.78,1.,uv.y));
 }else if(shape<1.5){
  mask=1.-smoothstep(.41,1.,abs(uv.x)*.74+abs(uv.y)*.72);
 }else if(shape<2.5){
  float r=length(uv),a=atan(uv.y,uv.x);float lobe=.57+.15*habit+(.08+.15*habit)*pow(.5+.5*cos(6.*a+1.4*habit),2.)+.06*sin(3.*a+habit*8.);
  mask=(1.-smoothstep(lobe-.16,lobe+.065,r))*(.82+.18*cos(uv.y*6.));
 }else{mask=(1.-smoothstep(.23,1.,length(uv)));}
 float a=mask*opacity;if(a<.009)discard;pixel=vec4(pigment,a);
}
`
const corners=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]
function sprites(count,kind,rng,coat){
 const seeds=[],placement=[]
 for(let i=0;i<count;i++){
  seeds.push(rng(),rng(),rng(),rng())
  const x=(rng()-.49)*24,z=-2.18+12.5*rng()
  placement.push(x,z,rng(),kind)
 }
 const geo=new Geometry({instances:count,attributes:{
  position:{size:3,data:corners},seed:{size:4,data:new Float32Array(seeds),instanced:true},
  scatter:{size:4,data:new Float32Array(placement),instanced:true},
 }})
 const node=new Node(geo,coat);node.cull=false;node.order=34+kind
 return node
}
export function makeWeather(uniforms){
 const rng=random(8252153),coat=material({vertex:spriteVertex,fragment:spriteFragment,uniforms,cull:'none',blend:'alpha',depthWrite:false})
 const nodes=[sprites(5800,0,rng,coat),sprites(2600,1,rng,coat),sprites(3100,2,rng,coat),sprites(2200,3,rng,coat)]
 const names=['Rain curtains','Falling sleet pellets','Windborne snow crystals','Rebounding drops and grains']
 nodes.forEach((n,i)=>{n.name=names[i]})
 return {nodes,update(p){
  const outside=p.view!=='cabinet'
  nodes[0].visible=outside&&p.rain+.43*p.sleet>.007
  nodes[1].visible=outside&&p.sleet>.007
  nodes[2].visible=outside&&p.snow>.007
  nodes[3].visible=outside&&p.rain+p.sleet>.007
 },dispose(){nodes.forEach(n=>n.geometry.dispose())}}
}
