import {Node,material} from '@clarity-js/gl'
import {Batch,TAU,tube,pebble,profile} from '../seedpost/craftSolid.js'
import {box} from './harbourShade.js'
import {stern,jobs} from './pilot.js'

const timber=[.42,.21,.078],honey=[.62,.355,.13],iron=[.047,.081,.087],rope=[.45,.32,.15],chalk=[.83,.77,.57]
const pole=(b,a,z,r,color)=>tube(b,[a,z],[r,r],color,0,7)
const vertex=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 endA,endB;out vec3 shade,worldP,worldN;
void main(){vec3 p=position;
 if(spec.x>7.5){
  float t=spec.z;vec3 axis=normalize(endB.xyz-endA.xyz+vec3(.0001,0.,0.));
  vec3 side=normalize(cross(axis,vec3(0.,1.,0.)));vec3 up=normalize(cross(side,axis));
  float phi=spec.w*6.283185;vec3 n=cos(phi)*side+sin(phi)*up;
  p=mix(endA.xyz,endB.xyz,t)+n*.024;p.y-=sin(t*3.14159)*endB.w;worldN=n;
 }else{worldN=normalize(mat3(modelMatrix)*normal);}
 vec4 w=modelMatrix*vec4(p,1.);worldP=w.xyz;shade=paint;gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
in vec3 shade,worldP,worldN;uniform vec2 sky;out vec4 ink;
void main(){vec3 n=normalize(worldN);float k=max(0.,dot(n,normalize(vec3(-.45,.85,.42))));
 vec3 sun=mix(vec3(1.16,1.02,.78),vec3(.085,.115,.20),sky.x);
 vec3 amb=mix(vec3(.40,.52,.53),vec3(.045,.08,.14),sky.x);
 float grit=.96+.04*sin(32.*worldP.x+88.*worldP.z+3.*sin(worldP.y*89.));
 ink=vec4(shade*(amb+sun*(.18+.84*k))*(1.-.28*sky.y)*grit,1.);
}`
function mail(b){
 for(let i=0;i<6;i++)box(b,[(i-2.5)*.178,.105,0],[.166,.21,1.13],i%2?honey:timber)
 for(const z of [-.44,.44])box(b,[0,.21,z],[1.16,.083,.085],iron)
 for(const [x,z,size] of [[-.195,.10,.57],[.245,-.13,.4]]){
  box(b,[x,.20+size*.5,z],[size,size,size],timber)
  for(let i=0;i<4;i++)box(b,[x+(i-1.5)*size*.245,.204+size,z],[size*.23,.022,size],i%2?honey:timber)
  for(const sy of [-1,1])for(const off of [-.38,.38]){
   box(b,[x+size*off,.21+size*.52,z+sy*size*.506],[.042,size,.026],honey)
   box(b,[x,.21+size*(off+.49),z+sy*size*.51],[size,.041,.025],honey)
  }
  box(b,[x,.21+size*.57,z+size*.528],[size*.43,size*.23,.018],chalk)
  const top=.236+size
  const width=size*.48,depth=size*.30
  box(b,[x,top,z],[width,.014,depth],chalk)
  pole(b,[x-width*.48,top+.012,z-depth*.47],[x,top+.012,z+depth*.16],.006,timber)
  pole(b,[x,top+.012,z+depth*.16],[x+width*.48,top+.012,z-depth*.47],.006,timber)
  pebble(b,[x,top+.015,z+depth*.13],[.020,.008,.017],[.67,.064,.031])
  for(const sign of [-1,1]){
    const y=.20+size
    pole(b,[x-size*.46,y-size*.88,z+sign*size*.51],[x+size*.46,y-size*.08,z+sign*size*.51],.019,timber)
  }
  for(const u of [-.27,.27])box(b,[x+u*size,.222+size,z],[.028,.017,size],iron)
 }
}
function skiff(b){
 const levels=[[0,.02],[.13,.34],[.29,.44],[.38,.455]]
 const outline=(i,j,side)=>{const t=i/16,y=levels[j][0],w=levels[j][1];return [side*Math.pow(Math.sin(t*Math.PI),.62)*w,y+.115*(2*t-1)**4,(t-.5)*1.96]}
 for(const side of [-1,1])for(let i=0;i<16;i++)for(let j=0;j<3;j++){
   const a=outline(i,j,side),d=outline(i+1,j,side),e=outline(i+1,j+1,side),f=outline(i,j+1,side)
   b.face([a,d,e,f],j===2?chalk:j===1?[.048,.28,.29]:[.075,.15,.18],0,1)
 }
 for(const side of [-1,1])tube(b,Array.from({length:17},(_,i)=>outline(i,3,side)),Array(17).fill(.032),honey,0,7)
 for(const z of [-.45,0,.42])box(b,[0,.26,z],[.60-(z*z),.055,.15],timber)
 pole(b,[-.29,.32,-.54],[.28,.32,.57],.026,honey)
 box(b,[0,.12,0],[.32,.07,1.34],timber)
}
function net(b){
 for(let i=0;i<17;i++){
   const a=i*TAU/17
   pebble(b,[Math.cos(a)*.55,.068,Math.sin(a)*.45],[.104,.105,.083],i%3===0?honey:chalk,0,a)
 }
 for(let i=-4;i<=4;i++)for(const axis of [0,1]){
   const off=i*.102,len=Math.sqrt(1-(off/.5)**2)
   const pts=Array.from({length:10},(_,j)=>{let u=(j/9-.5)*len;return axis?[off,.045-.12*Math.sin(Math.PI*j/9),u]:[u,.044-.12*Math.sin(Math.PI*j/9),off]})
   tube(b,pts,pts.map(()=>.012),[.06,.14,.105],0,4)
 }
 pole(b,[0,.01,0],[0,.81,0],.022,iron)
 b.face([[0,.78,0],[.31,.65,.012],[0,.56,0]],[.91,.24,.028],0,1)
}
function bitt(b,x,z){
 profile(b,[x,0,z],[[-.065,.093,.093],[.03,.13,.13],[.20,.08,.08],[.22,.01,.01]],chalk,0,0,12)
 pole(b,[x,.045,z],[x,.16,z],.095,[.59,.17,.048])
}
export function createCargo(){
 const root=new Node(),light={value:[0,0]},a={value:[0,0,0,0]},b={value:[0,0,1,0]}
 const coat=material({vertex,fragment,uniforms:{sky:light,endA:a,endB:b},cull:'none'})
 const build=fn=>{const batch=new Batch();fn(batch);return new Node(batch.geometry(),coat)}
 const objects=[mail,skiff,net].map(build),mooring=build(m=>{bitt(m,-.68,0);bitt(m,.68,0)})
 const line=build(m=>{
   const grid=[]
   for(let i=0;i<=30;i++){grid.push([]);for(let j=0;j<=6;j++)grid[i].push(m.vertex([0,0,0],[0,1,0],i%3===0?honey:rope,8,1,i/30,j/6))}
   for(let i=0;i<30;i++)for(let j=0;j<6;j++){const u=grid[i],v=grid[i+1];m.index.push(u[j],v[j],v[j+1],u[j],v[j+1],u[j+1])}
 })
 line.cull=false;line.name='Wet hemp towline';root.add(...objects,mooring,line)
 return {root,update(p){
   const t=p.time,c=p.cargo;if(!c)return
   const y=.024*Math.sin(t*2+c.x),job=jobs[p.job]
   objects.forEach((n,i)=>{n.visible=p.job===i;n.position=[c.x,y,c.z];n.rotation=[.023*Math.sin(t*1.7+c.z),c.yaw,.032*Math.cos(t*1.92+c.x)]})
   mooring.visible=p.phase==='tow';mooring.position=[job.dock[0],.023*Math.sin(t*2),job.dock[1]]
   line.visible=p.phase==='tow';light.value=[p.sun,p.weather]
   const st=stern(p);a.value=[st.x,.43,st.z,0];b.value=[c.x,.19+y,c.z,Math.max(.035,.23-.07*Math.hypot(st.x-c.x,st.z-c.z))]
 },dispose(){for(const n of [...objects,mooring,line])n.geometry.dispose()}}
}
