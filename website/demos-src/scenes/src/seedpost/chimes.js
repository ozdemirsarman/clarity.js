import {Node,material} from '@clarity-js/gl'
import {Batch,profile,tube,pebble} from './craftSolid.js'
import {bellPoint} from './route.js'

function windbell(){
  const b=new Batch(),brass=[.58,.331,.088],reed=[.32,.15,.05],vein=[.38,.22,.075]
  profile(b,[0,0,0],[[-.17,.126,.126],[-.152,.145,.145],[-.126,.129,.129],[-.094,.104,.104],
    [-.03,.084,.084],[.062,.067,.067],[.094,.05,.05],[.105,.018,.018]],brass,0)
  tube(b,[[0,.1,0],[.022,.31,0],[0,.56,0]],[.013,.008,.009],reed)
  tube(b,[[0,.08,0],[.01,-.17,0]],[.008,.01],reed)
  pebble(b,[.012,-.184,0],[.028,.039,.027],brass)
  for(const hand of [-1,1]){
    const spine=t=>[hand*(.54*t+.035),.55+.24*t-.17*t*t,.17*t-.19*t*t]
    const point=(t,v)=>{const p=spine(t),broad=.112*Math.pow(Math.sin(Math.PI*t),.68)
      return [p[0],p[1]+v*broad*.42,p[2]+v*broad]}
    for(let j=0;j<18;j++){
      const a=j/18,c=(j+1)/18
      for(const h of [-1,1])b.face([point(a,0),point(a,h),point(c,h),point(c,0)],h>0?[.94,.60,.21]:[.73,.37,.095],1,1)
      if(j%3===1)tube(b,[point(a,0),point(c,.56),point(Math.min(1,c+.026),.85)],[.0025,.0018,.0006],vein)
    }
    tube(b,Array.from({length:11},(_,i)=>spine(i/10)),Array.from({length:11},(_,i)=>.012-.009*i/10),vein)
  }
  return b.geometry()
}
const vertex=`
in vec3 position,normal,paint;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 n,colour,world;
void main(){vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;n=mat3(modelMatrix)*normal;colour=paint;gl_Position=projectionMatrix*viewMatrix*w;}`
const fragment=`
in vec3 n,colour,world;uniform vec3 cameraPosition;out vec4 pixel;
void main(){vec3 N=normalize(n),L=normalize(vec3(-.46,.73,.51)),V=normalize(cameraPosition-world);
float ndl=abs(dot(N,L));float glint=pow(abs(dot(N,normalize(L+V))),28.);
pixel=vec4(colour*(.48+.78*ndl)+vec3(1.4,1.13,.73)*glint*.83,1.);}`
export function createChimes(){
  const root=new Node(),geo=windbell(),mat=material({vertex,fragment,cull:'none'})
  const bells=Array.from({length:3},(_,i)=>{const b=new Node(geo,mat);b.name='Brass post bell '+(i+1);root.add(b);return b})
  let from=-1
  return {root,update(p){
    root.visible=p.phase==='sailing'
    if(!root.visible)return
    for(let i=0;i<bells.length;i++){
      const b=bells[i]
      if(from!==p.from){const a=bellPoint(p.from,i);b.position=[a.x,a.y+.2,a.z]}
      b.rotation=[.10*Math.cos(p.time*1.9+i),p.time*.64+i*2.7,.15*Math.sin(p.time*2.05+i)]
      b.visible=p.bells[i]!==1
    }
    from=p.from
  },dispose(){geo.dispose()}}
}
