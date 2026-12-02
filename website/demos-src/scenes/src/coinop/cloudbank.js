import {Node,Geometry,material} from '@clarity-js/gl'
import {Batch,random} from '../seedpost/craftSolid.js'
import {lightningField} from './streetLightning.js'
import {box} from '../lantern/harbourShade.js'

const skyV=`in vec3 position;out vec2 plane;void main(){plane=position.xy;gl_Position=vec4(plane,.99999,1.);}`
const skyF=`
in vec2 plane;uniform vec3 east,up,forward,skyEye;uniform vec2 lens;uniform vec4 climate;out vec4 ink;
float hash(vec2 q){vec3 p=fract(vec3(q.xyx)*vec3(.103,.119,.127));p+=dot(p,p.yzx+19.11);return fract((p.x+p.y)*p.z);}
float noise(vec2 q){vec2 b=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);}
float mass(vec2 p){return .53*noise(p)+.26*noise(p*2.05+vec2(6.,4.))+.14*noise(p*4.06-6.)+.07*noise(p*8.51+7.);}
${lightningField}
void main(){
 vec3 r=normalize(forward+lens.y*(east*lens.x*plane.x+up*plane.y));
 float elevation=clamp(r.y,.0,1.);
 vec2 st=r.xz/(.17+elevation)*1.8+vec2(climate.x*.014,-climate.x*.006);
 float cloud=mass(st+vec2(.63*mass(st*1.7),.4*mass(st+3.)));
 float lower=mass(st*1.64-8.3);
 vec3 sky=mix(vec3(.058,.040,.083),vec3(.006,.010,.027),smoothstep(-.02,.75,r.y));
 sky+=vec3(.045,.044,.079)*cloud*cloud*(.5+.5*lower);
 sky+=vec3(.051,.020,.032)*exp(-abs(r.y-.04)*9.)*lower;
 if(r.z<-.06){
  vec2 p=skyEye.xy+r.xy*((-24.-skyEye.z)/r.z);p.x-=20.;
  float t=climate.z;
  if(t>.001){
   float energy=boltLight(p,climate.w);
   float spread=exp(-abs(p.x)*.30);
   sky+=vec3(.17,.23,.45)*(.16+.72*cloud)*t+vec3(.079,.061,.15)*spread*cloud*t;
   sky+=vec3(2.51,2.75,3.7)*energy*t;
  }
 }
 ink=vec4(sky,1.);
}`
const cityVertex=`in vec3 position,paint,normal;out vec3 pigment;out vec3 n;uniform mat4 viewMatrix,projectionMatrix;void main(){pigment=paint;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const cityFragment=`in vec3 pigment,n;uniform vec4 climate;out vec4 ink;void main(){ink=vec4(pigment*(.65+.55*max(n.y,0.))+.12*climate.z*vec3(.55,.63,.9),1.);}`
function blocks(){
 const b=new Batch(),r=random(7383)
 for(let i=0;i<18;i++){
  const x=i*4.73-32,w=2.1+2.6*r(),h=6+13*r()+(i===12?6:0),z=-31-r()*9
  box(b,[x,h*.5,z],[w,h,3.2],i%2?[.022,.026,.043]:[.032,.030,.055])
  box(b,[x+.2,h+.3,z],[w*.64,.69,1.8],[.029,.034,.052])
  if(i%3===0)box(b,[x+.6,h+1.6,z],[.047,2.7,.05],[.024,.025,.039])
  for(let j=0;j<Math.floor(h/.85);j++)for(let k=0;k<Math.floor(w/.53);k++)if(r()>.88){
   box(b,[x-w/2+.32+k*.52,1+j*.77,z+1.608],[.26,.21,.022],r()>.55?[.19,.113,.071]:[.096,.126,.151])
  }
 }
 return b.geometry()
}
export function clouds(){
 const u={climate:{value:[0,0,0,0]},east:{value:[1,0,0]},up:{value:[0,1,0]},forward:{value:[0,0,-1]},skyEye:{value:[0,0,0]},lens:{value:[1,.3]}}
 const tri=new Geometry({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}}),buildings=blocks()
 const sky=new Node(tri,material({vertex:skyV,fragment:skyF,uniforms:u,cull:'none',depthTest:false,depthWrite:false}));sky.cull=false;sky.order=-300
 const city=new Node(buildings,material({vertex:cityVertex,fragment:cityFragment,uniforms:{climate:u.climate},cull:'none'}))
 const root=new Node();root.add(sky,city);root.name='Clouds above the Los Angeles rooftops'
 return {root,update(p,cam,aspect){const m=cam.world;u.east.value=[m[0],m[1],m[2]];u.up.value=[m[4],m[5],m[6]];u.forward.value=[-m[8],-m[9],-m[10]];u.skyEye.value=cam.position;u.lens.value=[aspect,Math.tan(cam.fov*Math.PI/360)];u.climate.value=[p.time,p.storm,p.bolt,p.strikes]},dispose(){tri.dispose();buildings.dispose()}}
}
