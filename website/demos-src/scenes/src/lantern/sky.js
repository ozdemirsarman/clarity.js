import {Node,Geometry,material} from '@clarity-js/gl'
import {random} from '../caldera/land.js'
const skyV=`in vec3 position;out vec2 plane;void main(){plane=position.xy;gl_Position=vec4(plane,.999998,1.);}`
const skyF=`
in vec2 plane;uniform vec3 side,up,forward;uniform vec2 lens;uniform vec4 air;out vec4 colour;
float hash(vec2 q){return fract(sin(dot(q,vec2(73.31,219.43)))*21614.151);}
float noise(vec2 q){vec2 a=floor(q);vec2 t=fract(q);t=t*t*(3.-2.*t);return mix(mix(hash(a),hash(a+vec2(1.,0.)),t.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),t.x),t.y);}
float clouds(vec2 q){return .52*noise(q)+.265*noise(q*2.05+4.)+.14*noise(q*4.19-8.)+.075*noise(q*8.41+12.);}
void main(){vec3 ray=normalize(forward+lens.y*(side*lens.x*plane.x+up*plane.y));float h=max(0.,ray.y);
 vec3 sky=mix(vec3(.58,.85,.91),vec3(.055,.39,.68),smoothstep(-.02,.81,h));
 vec3 night=mix(vec3(.075,.124,.21),vec3(.008,.018,.055),smoothstep(-.04,.67,h));
 vec3 n=normalize(vec3(-.67,.25,-.45));float b=max(0.,dot(n,ray));
 sky+=vec3(.5,.30,.115)*pow(b,13.)+vec3(2.7,2.25,1.45)*smoothstep(.9988,.99955,b);
 sky=mix(sky,vec3(.15,.23,.27)+.06*h,air.z*.84);sky=mix(sky,night,air.y);
 vec2 stars=ray.xz/(.72+h)*293.;float star=step(.982,hash(floor(stars)))*(1.-smoothstep(.041,.29,length(fract(stars)-.5)));
 sky+=vec3(.78,.82,.75)*star*air.y*smoothstep(.025,.23,h);
 float dusk=sin(air.y*3.141593);vec3 duskLight=normalize(vec3(-.63,.075,-.68));float glow=max(dot(ray,duskLight),0.);
 sky=mix(sky,mix(vec3(.92,.445,.22),vec3(.19,.22,.37),smoothstep(-.02,.45,h)),dusk*.72*(1.-air.z*.7));
 sky+=dusk*(vec3(.71,.308,.102)*pow(glow,12.)+vec3(2.5,1.15,.47)*smoothstep(.9987,.99955,glow))*(1.-air.z);
 float moon=max(0.,dot(ray,normalize(vec3(.24,.385,-.79))));
 sky+=air.y*(vec3(.076,.098,.135)*pow(moon,22.)+vec3(.98,.91,.69)*smoothstep(.99915,.99965,moon));
 vec2 q=ray.xz/(.16+h)*2.20+vec2(air.x*.010,air.x*.0023);float cloud=clouds(q);
 float cover=smoothstep(.50-.09*air.z,.635-.07*air.z,cloud)*smoothstep(.012,.17,h);
 vec3 cotton=mix(vec3(.48,.64,.72),vec3(1.,1.03,.99),smoothstep(.48,.75,cloud));cotton=mix(cotton,vec3(.18,.24,.29),air.z*.80);cotton=mix(cotton,vec3(.10,.14,.21),air.y);
 cotton=mix(cotton,vec3(.95,.57,.41),dusk*.49*(1.-air.z));sky=mix(sky,cotton,cover*.92);colour=vec4(sky,1.);
}`
const rainV=`in vec3 position,seed;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 rain;out float alpha;
void main(){float y=mod(seed.y-rain.x*9.,7.);vec3 w=vec3(rain.y+seed.x+(7.-y)*.27,y,rain.z+seed.z);
vec4 p=viewMatrix*vec4(w,1.);p.xy+=vec2(position.x*.008-position.y*.06,position.y*.18);alpha=rain.w*(.16+.11*sin(seed.y));gl_Position=projectionMatrix*p;}`
const rainF=`in float alpha;out vec4 colour;void main(){colour=vec4(.65,.83,.84,alpha);}`
export function createSky(){
 const root=new Node(),air={value:[0,0,0,0]},rain={value:[0,0,0,0]},uniforms={air,side:{value:[1,0,0]},up:{value:[0,1,0]},forward:{value:[0,0,-1]},lens:{value:[1,.4]}}
 const panel=new Geometry({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}})
 const sky=new Node(panel,material({vertex:skyV,fragment:skyF,uniforms,depthWrite:false,depthTest:false,cull:'none'}));sky.cull=false;sky.order=-320
 const rng=random(428),seeds=Array.from({length:450},()=>[(rng()-.5)*19,rng()*22,(rng()-.5)*19]).flat()
 const drops=new Geometry({instances:450,attributes:{position:{size:3,data:[-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0]},seed:{size:3,data:seeds,instanced:true}}})
 const shower=new Node(drops,material({vertex:rainV,fragment:rainF,uniforms:{rain},cull:'none',blend:'alpha',depthWrite:false}));shower.name='Passing rain';shower.cull=false;shower.order=88;root.add(sky,shower)
 return {root,update(p,cam,aspect){const m=cam.world;uniforms.side.value=[m[0],m[1],m[2]];uniforms.up.value=[m[4],m[5],m[6]];uniforms.forward.value=[-m[8],-m[9],-m[10]];uniforms.lens.value=[aspect,Math.tan(cam.fov*Math.PI/360)];air.value=[p.time,p.sun,p.weather,0];shower.visible=p.weather>.02;rain.value=[p.time,p.x,p.z,p.weather]},dispose(){panel.dispose();drops.dispose()}}
}
