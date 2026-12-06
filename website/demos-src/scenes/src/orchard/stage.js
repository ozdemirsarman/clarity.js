import {loadTexture} from '@clarity-js/gl'
import {picture,pictureHeader} from '../exhibit/picture.js'
import {param,bound} from '../exhibit/graphics.js'
import art from './orchard.webp'
import insects from './moths.webp'

const branches=[[.067,.434],[.181,.455],[.896,.505]]
const fragment=pictureHeader+`
uniform sampler2D specimens;
uniform vec4 destination,bloom;
vec2 tree(int j){if(j==0)return vec2(.067,.434);if(j==1)return vec2(.181,.455);return vec2(.896,.505);}
float halo(vec2 p,vec2 a,vec2 r){return exp(-oval(p,a,r));}
vec2 flight(int j,float t){
 float k=float(j);float lead=j==6?1.:0.;
 float a=t*(.14+clock.y*.13)*(1.+.026*k)+k*2.399;
 vec2 normal=vec2(.50+.32*sin(a)*(.96-lead*.18),.329+.155*sin(a*1.64+k*.96));
 if(j==6)normal=vec2(.499+.172*sin(t*.18),.336+.068*sin(t*.31));
 normal+=vec2(.016*cos(t*.8+k),.016*sin(t*.92+k*1.78));
 vec2 nest=destination.xy+vec2(.041*sin(t*1.02+k*1.05),.045*cos(t*1.06+k*1.28));
 return mix(normal,nest,destination.z*(.77+.21*(1.-lead)));
}
void main(){
 vec2 p=photoUv();float t=clock.x;
 // Only the high boughs move under the wind, leaving the masonry grounded.
 float sides=smoothstep(.20,.46,abs(p.x-.5))*(1.-smoothstep(.51,.78,p.y));
 vec2 src=p+vec2(.0019*sin(p.y*8.+t*.84),.0012*cos(t*.67+7.*p.x))*sides*(.25+clock.y);
 vec3 c=texture(plate,src).rgb;
 float specks=0.;
 for(int j=0;j<3;j++){
  vec2 a=tree(j);float lit=j==0?bloom.x:(j==1?bloom.y:bloom.z);
  float pulse=.91+.09*sin(t*2.+float(j));
  float chosen=1.-step(.49,abs(clock.z-float(j)));
  c+=vec3(.15,.094,.011)*halo(p,a,vec2(.038,.063))*chosen;
  c+=vec3(.35,.29,.07)*halo(p,a,vec2(.048,.073))*lit*pulse;
  c+=vec3(.33,.23,.02)*halo(p,a,vec2(.021,.032))*lit;
 }
 for(int i=0;i<20;i++){
  float k=float(i);float life=fract(t*(.22+.030*mod(k,3.))+k*.61803);
  vec2 drift=destination.xy+vec2(sin(k*8.1+life*2.4)*(.016+.084*life),.023-life*.17);
  float dotSize=.0012+.0006*mod(k,3.);
  specks+=halo(p,drift,vec2(dotSize,dotSize*1.3333))*sin(life*3.14159);
 }
 c+=vec3(.68,.47,.07)*specks*destination.z;
 for(int j=0;j<7;j++){
  float k=float(j);vec2 center=flight(j,t);
  float scale=j==6?.181:(.047+.010*mod(k+2.,5.));
  float phase=t*(3.75+.65*clock.y)+k*2.12;
  float spread=.53+.47*(.5+.5*cos(phase));
  float angle=.24*sin(t*.82+k)+.46*cos(.44*t+k*1.6);
  vec2 rel=(p-center)*vec2(1.,.75)/scale;
  if(abs(rel.x)>.82||abs(rel.y)>.77)continue;
  vec2 q=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*rel;
  q.x/=spread;
  q.y+=.085*abs(q.x)*sin(phase);
  vec2 coord=q/vec2(1.,.90625)+.5;
  if(all(greaterThanEqual(coord,vec2(0.)))&&all(lessThanEqual(coord,vec2(1.)))){
   coord=clamp(coord,vec2(.0019),vec2(.9981));
   vec2 inside=min(coord,1.-coord);
   float trim=smoothstep(.004,.018,min(inside.x,inside.y));
   vec4 moth=textureLod(specimens,vec2((coord.x+mod(k,3.))/3.,coord.y),j==6?.1:1.0);
   float fold=.91+.11*cos(phase+sign(q.x)*.67)+.04*smoothstep(.0,.4,abs(q.x));
   c=mix(c,moth.rgb*fold+vec3(.035,.012,.002)*clamp(sin(phase),0.,1.),moth.a*trim);
  }
 }
 pixel=vec4(c,1.);
}
`
export function createStage(){
 const specimens=param(null),destination=param([.067,.434,0,0]),bloom=param([0,0,0,0])
 const garden=picture(art,4/3,'Kite Orchard • foil-stamped paper moths',fragment,{specimens,destination,bloom})
 const lit=[0,0,0],warm=[0,0,0]
 let closed=false,action=0,target=0,selection=0,started=-Infinity,phase=0,focus=.5
 const ready=loadTexture(insects,{filter:'linear',wrap:'clamp',srgb:false}).then(tex=>{if(closed)tex.dispose();else specimens.value=tex})
 return {...garden,ready:Promise.all([garden.ready,ready]),update(s,api){
  selection=s.preset
  if(s.action!==action){action=s.action;target=s.preset;started=s.time}
  const elapsed=s.time-started,progress=bound(elapsed/1.9,0,1),release=1-bound((elapsed-3.1)/2.7,0,1)
  phase=Number.isFinite(elapsed)?progress*progress*(3-2*progress)*release*release*(3-2*release):0
  if(action&&elapsed>=1.82)lit[target]=1
  const k=1-Math.exp(-s.dt*3.1)
  for(let j=0;j<3;j++)warm[j]+=(lit[j]-warm[j])*k
  const point=branches[action&&elapsed<5.8?target:s.preset]
  const mobileFocus=phase*.83+.16
  focus+=((.5+(point[0]-.5)*mobileFocus)-focus)*k
  garden.update(s,api,[focus,.45])
  destination.value=[point[0],point[1],phase,0]
  bloom.value=[...warm,0]
  const count=lit.reduce((a,b)=>a+b,0)
  if(action&&elapsed<1.82)return s.tr?'Güveler dalı buluyor…':'Moths approaching the branch…'
  return s.tr?('Yanan fenerler · '+count+' / 3'):('Lanterns awake · '+count+' / 3')
 },tap(x,y){const [u,v]=garden.at(x,y);return Math.hypot(u-branches[selection][0],v-branches[selection][1])<.084},dispose(){closed=true;specimens.value?.dispose();garden.dispose()}}
}
