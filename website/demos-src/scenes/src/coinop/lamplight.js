import {Geometry,Node,material} from '@clarity-js/gl'
import {random} from '../seedpost/craftSolid.js'

// Drops come into view as they cross the lamp's narrow bright axis. The streak
// is projected in world space, so its direction stays upright around the street.
const vertex=`
in vec3 position;in vec4 seed;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 weather;uniform vec3 breeze;
out vec2 uv;out float energy,flake;out vec3 tint;
void main(){
 float rain=weather.y,sleet=weather.z,snow=weather.w;
 flake=step(.37,seed.w)*snow;float slow=clamp(snow*.98,0.,1.);
 float phase=fract(seed.x+weather.x*mix(.90+.59*seed.y,.12+.13*seed.y,slow));
 float angle=6.28318*seed.z+.21*sin(weather.x*.45+seed.x*18.)*slow;
 float r=sqrt(seed.y)*(.12+.70*phase);vec3 p=vec3(3.65+cos(angle)*r,4.96-phase*4.64,-.20+sin(angle)*r*.78);
 p.x+=phase*breeze.x*.28+slow*.13*sin(weather.x*2.5+14.*seed.w);
 vec4 eye=viewMatrix*vec4(p,1.);vec3 dir=mat3(viewMatrix)*vec3(.19*breeze.x,1.,.012);vec2 axis=normalize(dir.xy);
 vec2 edge=vec2(axis.y,-axis.x);float width=(.0027+.0031*seed.w)*(1.+1.65*slow);
 float len=mix(.018+.052*seed.z,.008+.012*seed.z,max(slow,sleet*.6));
 eye.xy+=edge*position.x*width+axis*position.y*len;
 uv=position.xy;float column=exp(-2.15*seed.y)*exp(-phase*1.35);
 energy=(rain+.66*sleet+.68*snow)*column*(.31+.63*seed.w)*smoothstep(0.,.018,phase)*(1.-smoothstep(.83,1.,phase));
 tint=mix(vec3(1.49,.70,.26),vec3(2.1,1.41,.69),seed.w);gl_Position=projectionMatrix*eye;
}`
const fragment=`
in vec2 uv;in float energy,flake;in vec3 tint;out vec4 ink;
void main(){float g=exp(-2.8*uv.x*uv.x-1.23*uv.y*uv.y);
 g*=mix(.51+.49*uv.y,1.,flake);float a=energy*g;if(a<.01)discard;ink=vec4(tint,a);}
`
export function lampRain(){
 const rng=random(7905),data=Array.from({length:460},()=>[rng(),rng(),rng(),rng()]).flat()
 const geo=new Geometry({instances:460,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,data,instanced:true}}})
 const u={weather:{value:[0,1,0,0]},breeze:{value:[0,0,0]}}
 const root=new Node(geo,material({vertex,fragment,uniforms:u,blend:'add',depthWrite:false,cull:'none'}))
 root.name='Backlit drops under the sodium lamp';root.cull=false;root.order=41
 return {root,update(p){root.visible=p.view!=='cabinet'&&p.intensity>.007;u.weather.value=[p.time,p.rain,p.sleet,p.snow];u.breeze.value=[p.wind,0,0]},dispose(){geo.dispose()}}
}
