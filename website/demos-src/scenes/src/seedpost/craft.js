import {Node,material} from '@clarity-js/gl'
import {Batch,TAU,add,mul,tube} from './craftSolid.js'
import {buildHead} from './craftHead.js'
import {buildBasket} from './craftBasket.js'

const vertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 uWeather;out vec3 localP,wP,wN,albedo;out float kind;
void main(){
 vec3 p=position;
 if(spec.x>4.5&&spec.x<5.5){
   float s=spec.y,wave=4.8*s-2.8*uWeather.x+spec.w*.72;
   float flutter=s*s*(.34+.64*uWeather.y+.55*uWeather.z);
   p.y+=flutter*(.048*sin(wave)+.011*sin(1.75*wave+.65));
   p.z+=flutter*(.035*cos(wave*.93)+.010*spec.z*sin(wave));
 }
 vec4 world=modelMatrix*vec4(p,1.);localP=p;wP=world.xyz;wN=normalize(mat3(modelMatrix)*normal);albedo=paint;kind=spec.x;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment=`
in vec3 localP,wP,wN,albedo;in float kind;
uniform vec4 uWeather;uniform vec3 cameraPosition;out vec4 pixel;
float hash(vec3 x){x=fract(x*.1031);x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
void main(){
 vec3 n=normalize(wN),v=normalize(cameraPosition-wP),l=normalize(vec3(-.49,.78,.48));
 float nl=dot(n,l),sky=.5+.5*n.y;
 float warm=1.-uWeather.w*.40;
 vec3 k=mix(vec3(.96,.98,1.08),vec3(1.23,1.02,.71),warm);
 vec3 ambient=mix(vec3(.18,.21,.29),vec3(.53,.59,.61),sky);
 float shade=smoothstep(-.12,.58,nl);
 float grain=hash(floor(localP*218.));
 float rim=pow(1.-abs(dot(v,n)),4.);
 float wall=length(localP.xz*vec2(1.,1.22));
 float contact=1.-.31*(1.-smoothstep(.006,.105,abs(localP.y-.111)))*(1.-smoothstep(.19,.35,wall));
 vec3 c=albedo*(ambient+k*(.09+.63*shade+.24*max(0.,nl)))*(.897+.145*grain)*contact;
 if(kind>1.5&&kind<2.5)c*=.80+.20*smoothstep(-.9,.6,sin(localP.y*315.+localP.x*61.+localP.z*69.));
 if(kind>2.5&&kind<3.5)c+=k*(.55*pow(max(0.,dot(normalize(l+v),n)),38.)+.08*rim);
 if(kind>3.5&&kind<4.5)c=albedo*(1.62+.12*sin(10.2*uWeather.x)+rim*.36);
 if(kind>4.5&&kind<5.5)c+=albedo*.23*rim;
 c+=vec3(.095,.079,.047)*rim*smoothstep(-.20,.74,nl);
 pixel=vec4(c,1.);
}`

function stalk(batch){
 const col=[.102,.099,.061],root=[0,3.15,0]
 const points=Array.from({length:23},(_,j)=>{const t=j/22;return [.054*Math.sin(Math.PI*t*1.25)-.014*t,.93+2.18*t,.023*Math.sin(Math.PI*t*2.)]})
 tube(batch,points,points.map((_,i)=>.010+.006*i/22+.003*Math.sin(i*.13)),col,2,10)
 for(let i=0;i<2;i++){
   const strand=points.map((p,j)=>{const a=i*Math.PI+j*.28;const r=.0095+.006*j/22;return add(p,[r*Math.cos(a),0,r*Math.sin(a)])})
   tube(batch,strand,strand.map(()=>.0023),[.203,.178,.104],2,4)
 }
 for(let j=0;j<11;j++){
   const a=TAU*j/11,d=[Math.cos(a),0,Math.sin(a)]
   const b=add(root,mul(d,.08)),tip=add(root,add(mul(d,.170),[0,-.145-(j%3)*.013,0]))
   const across=mul([-d[2],0,d[0]],.034)
   batch.face([b,add(add(b,mul(d,.077)),across),tip,add(add(b,mul(d,.077)),mul(across,-1))],[.207,.189,.076],2,.45)
 }
}
export function createCraft(){
 const root=new Node(),rig=new Node(),batch=new Batch()
 root.name='Dandelion postal aerostat';rig.name='Stem and seed crown'
 const uniforms={uWeather:{value:[0,.4,0,.3]}}
 const painted=material({vertex,fragment,uniforms,cull:'none'}),crown=buildHead(batch,uniforms)
 stalk(batch)
 const crownSolid=batch.geometry(),head=new Node(crownSolid,painted);head.name='Calyx, seed coats and twined stem'
 rig.add(head,crown);root.add(rig)
 const gondola=new Batch();buildBasket(gondola)
 const basketGeo=gondola.geometry(),basket=new Node(basketGeo,painted)
 basket.name='Woven mail gondola and courier';root.add(basket)
 return {root,update(p={}){
   const t=p.time??0,wind=p.wind??.4,gust=p.gust??0,lean=p.lean??0,lift=p.lift??0
   uniforms.uWeather.value=[t,wind,gust,p.sun??.3]
   const sway=.022*Math.sin(t*1.12)+.011*Math.sin(2.01*t+.3)
   rig.rotation[2]=-.033*lean+sway*(.19+wind*.66+gust*.7)
   rig.rotation[0]=.008*Math.sin(t*1.29)*(.4+wind)+.012*lift
   basket.rotation[2]=.052*lean+.017*Math.sin(t*1.14-.7)*(.22+wind)
   basket.rotation[0]=.012*Math.sin(t*1.29-.8)*(.35+wind)
 },dispose(){crown.geometry.dispose();crownSolid.dispose();basketGeo.dispose()}}
}
