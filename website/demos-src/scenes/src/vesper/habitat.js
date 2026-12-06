import {Geometry, Node, loadTexture, material} from '@clarity-js/gl'
import colorURL from './cavern.webp'
import depthURL from './cavern-field.webp'
import vaultURL from './cavern-vault.webp'
import vaultDepthURL from './cavern-vault-depth.webp'

const aimLength=Math.hypot(8.5,.75)
const pitchSin=.75/aimLength, pitchCos=8.5/aimLength
const halfHeight=Math.tan(21*Math.PI/180),halfWidth=halfHeight*16/9
const farInverse=1/70, depthRange=1/3.1-farInverse
const uniform=value=>({value})
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))

// Image coordinates use a top-left origin, both for the lake and the rock relief.
// Scale relative depth to the real horizontal shoreline at y = 0.
function referencePoint(u,v,d){
 const across=(2*u-1)*halfWidth,up=(1-2*v)*halfHeight
 return [d*across,2.45+d*(-pitchSin+up*pitchCos),8.5+d*(-pitchCos-up*pitchSin)]
}

function depthReader(field){
 const tmp=document.createElement('canvas')
 tmp.width=field.width;tmp.height=field.height
 const ctx=tmp.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(field,0,0)
 const data=ctx.getImageData(0,0,tmp.width,tmp.height).data,w=tmp.width,h=tmp.height
 return function read(u,v){
  const x=clamp(u,0,.999999)*(w-1),y=clamp(v,0,.999999)*(h-1)
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,k=(ix+iy*w)*4
  const a=data[k]+(data[k+4]-data[k])*fx
  const b=data[k+4*w]+(data[k+4*w+4]-data[k+4*w])*fx
  return 1/(farInverse+(a+(b-a)*fy)*depthRange/255)
 }
}

const vaultFrame=[.034790,.259668,.930656,.523694]
const reflect=x=>1-Math.abs(1-(((x%2)+2)%2))
function makeRelief(field,vaultDepth){
 const mainRead=depthReader(field),outerRead=depthReader(vaultDepth)
 function read(u,v){
  const d=mainRead(u,v),outside=Math.max(-u,u-1,-v,v-1)
  if(outside<=0)return d
  const a=reflect(vaultFrame[0]+vaultFrame[2]*u),b=reflect(vaultFrame[1]+vaultFrame[3]*v)
  const water=clamp((v-1.03)*8,0,1)
  const down=pitchSin-(1-2*v)*halfHeight*pitchCos
  const other=outerRead(a,b)*(1-water)+water*2.58/Math.max(.1,down)
  return d+(other-d)*clamp(outside*37,0,1)
 }
 const project=(u,v)=>referencePoint(u,v,read(u,v))
 // The shoulder of the portrait camera exposes the adjoining ceiling and near water.
 // These rings sample an independently extended, registered square survey of the cave.
 const margin=[.008,.018,.034,.055,.08,.12,.16,.20,.25,.30,.36,.43,.52,.64,.80,1.02,1.36,1.72,2.10]
 const axis=across=>[...margin.toReversed().map(x=>-x),...Array.from({length:across+1},(_,i)=>i/across),...margin.map(x=>1+x)]
 const sx=axis(246),sy=axis(137),nx=sx.length,ny=sy.length
 const pos=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2)
 const index=new Uint16Array((nx-1)*(ny-1)*6)
 let offset=0
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const i=y*nx+x,u=sx[x],v=sy[y]
  pos.set(project(u,v),3*i);uv.set([u,v],2*i)
  if(x===0||y===0)continue
  const tl=i-nx-1,tr=i-nx,bl=i-1
  if(Math.abs(pos[3*tl+2]-pos[3*i+2])<Math.abs(pos[3*tr+2]-pos[3*bl+2]))
   index.set([tl,bl,i,tl,i,tr],offset)
  else index.set([tl,bl,tr,tr,bl,i],offset)
  offset+=6
 }
 return {geometry:new Geometry({attributes:{position:{size:3,data:pos},uv:{size:2,data:uv}},index}),project}
}

const terrainVertex=`
in vec3 position;in vec2 uv;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 night,tones;
out vec2 vSite;out vec3 vWorld;
float footprint(vec2 q,vec2 center,vec2 halfAxes){vec2 p=(q-center)/halfAxes;return exp(-dot(p,p)*1.72);}
void main(){
 vec3 p=position;float t=night.x;
 // As the mycelium responds, the stems bend towards the cavern mouth.
 // Modulate around the stem attachments so the rock beneath them stays put.
 float high=footprint(uv,vec2(.286,.205),vec2(.195,.116));
 float farCap=footprint(uv,vec2(.383,.431),vec2(.063,.052));
 float movement=sin(t*.74+uv.x*4.4)*.012+sin(t*.39)*.006;
 p.x+=(high+farCap)*night.w*(movement+.021*tones.x*sin(t*3.6));
 p.y+=high*night.w*(.008*sin(t*.78+uv.y*6.)+.016*tones.y);
 vWorld=p;vSite=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const terrainFragment=`
in vec2 vSite;in vec3 vWorld;
uniform vec3 cameraPosition;uniform sampler2D caveColor,caveDepth,caveVault;
uniform vec4 night,tones;
out vec4 pixel;
float field(vec2 p,vec2 center,vec2 radius){
 vec2 q=(p-center)/radius;return exp(-dot(q,q));
}
float cone(vec3 pos,vec3 axis,float width,float spread,vec3 rd,float travel){
 // Integrate the glowing core across the view segment, shortening the path
 // automatically when a stalactite or the near bank crosses the shaft.
 vec3 offset=cameraPosition-pos;
 vec3 q=offset-axis*dot(axis,offset),v=rd-axis*dot(axis,rd);
 float ray=clamp(-dot(q,v)/max(dot(v,v),.0001),0.,travel);
 float along=dot(offset+ray*rd,axis);
 float radius=width+spread*max(0.,along);
 vec3 perp=q+v*ray;
 return exp(-dot(perp,perp)/max(radius*radius,.004))*smoothstep(0.,1.8,along)
       *(1.-smoothstep(5.,15.,along))*smoothstep(.1,1.6,ray)*min(1.,radius/max(.15,length(v)));
}
void main(){
 vec2 uv=vSite;vec3 maps=texture(caveDepth,uv).rgb;
 vec3 c=texture(caveColor,uv).rgb;
 float fringe=max(max(-uv.x,uv.x-1.),max(-uv.y,uv.y-1.));
 // Only the original central image carries the high-frequency scene detail.
 // Overscan fades to the registered photographic extension instead of reflecting the canopy.
 if(fringe>-.002) {
  vec2 outer=vec2(.034790,.259668)+uv*vec2(.930656,.523694);
  outer=1.-abs(1.-mod(outer+2.,2.));
  c=mix(c,texture(caveVault,outer).rgb,smoothstep(-.002,.007,fringe));
  maps.b*=1.-smoothstep(.0,.02,fringe);
 }
 float t=night.x,s=night.w,excitation=night.y,em=maps.b;
 float blue=field(uv,vec2(.278,.218),vec2(.197,.132));
 float reed=field(uv,vec2(.248,.442),vec2(.136,.078));
 float ember=field(uv,vec2(.092,.565),vec2(.136,.113));
 float glass=field(uv,vec2(.383,.444),vec2(.082,.076));
 // Follow real radial gill direction outward from the stem–cap junction.
 vec2 q=uv-vec2(.254,.267);q.x*=1.7778;
 float radius=length(q);float ray=atan(q.y,q.x);
 float traveling=.5+.5*sin(radius*54.-t*2.20+sin(ray*4.)*.62);
 float small=.5+.5*sin(t*.88+radius*8.+uv.y*7.);
 float light=blue*(.046*small+tones.y*(.09+.20*traveling)+excitation*.060)
            +reed*(.039*small+tones.x*.28)+glass*(.03+tones.y*.21);
 c+=light*em*vec3(.30,.65,.79)*(1.-c*.50);
 c+=ember*em*(.05*small+tones.z*(.13+.26*traveling))*vec3(.83,.43,.105);
 // Amber and aquamarine bleed into nearby rock on every call.
 c+=vec3(.043,.030,.010)*tones.z*field(uv,vec2(.21,.56),vec2(.39,.38))*(1.-maps.g);
 c+=vec3(.008,.037,.054)*tones.y*field(uv,vec2(.25,.29),vec2(.36,.35))*(1.-maps.g);
 vec3 delta=vWorld-cameraPosition;float travel=length(delta);vec3 rd=delta/max(.001,travel);
 float shaft=cone(vec3(8.6,4.38,-12.2),normalize(vec3(-.53,-.54,.41)),.23,.09,rd,travel)
           +.42*cone(vec3(8.95,4.34,-12.4),normalize(vec3(-.57,-.54,.4)),.10,.065,rd,travel);
 float mist=field(uv,vec2(.755,.484),vec2(.17,.080));
 float drift=sin(vWorld.x*.49-vWorld.z*.31+t*.19)+.42*cos(vWorld.z*.50+t*.25);
 c+=vec3(.094,.072,.040)*shaft*(.61+.15*drift)*s;
 c+=vec3(.024,.046,.057)*mist*(.32+.14*drift+.34*excitation)*s;
 pixel=vec4(c*mix(1.,.32,night.z),1.);
}`

const sporeVertex=`
in vec3 position;in vec4 spawn;in vec4 drift;
uniform mat4 viewMatrix,projectionMatrix;uniform vec4 night,tones;
out vec2 vUv;out vec3 vTint;out float vPower;
void main(){
 float t=night.x,phase=drift.x*6.28318,excitation=night.y;
 vec3 p=spawn.xyz;float driftTime=t*mix(.038,.077,drift.w);
 float rise=fract(driftTime+drift.w);
 p.y+=rise*(.32+.65*drift.y);
 p.x+=sin(t*.39+phase+p.z)*(.05+.13*drift.y);
 p.z+=cos(t*.32+phase+p.x)*.16;
 vec4 q=viewMatrix*vec4(p,1.);
 float flash=.5+.5*sin(t*1.11+phase+rise*2.);
 float fade=smoothstep(0.,.20,rise)*(1.-smoothstep(.77,1.,rise));
 float r=(.006+.009*drift.y)*(.7+.35*flash);
 r=max(r,-q.z*.00055);
 q.xy+=position.xy*r*vec2(1.0+.34*drift.x,.94);
 gl_Position=projectionMatrix*q;vUv=position.xy;
 vec3 tint=mix(vec3(.34,.92,.90),vec3(.98,.64,.34),spawn.w);
 vTint=mix(tint,vec3(.73,.68,1.),smoothstep(.87,.99,drift.z)*.73);
 vPower=fade*(.26+.41*flash+.24*excitation)*night.w;
}`
const sporeFragment=`
in vec2 vUv;in vec3 vTint;in float vPower;out vec4 pixel;
void main(){float d=dot(vUv,vUv);if(d>1.)discard;
 float a=vPower*(exp(-d*12.)+.24*exp(-d*3.))*(1.-smoothstep(.5,1.,d));
 pixel=vec4(vTint*a,a);
}`
function makeSpores(project,uniforms){
 let seed=672039
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const spots=[[.253,.320,.23,.20],[.120,.479,.16,.18],[.415,.439,.14,.11],[.677,.48,.28,.14]]
 const count=155,spawns=[],drifts=[]
 for(let i=0;i<count;i++){
  const a=spots[Math.floor(next()*spots.length)]
  const u=a[0]+(next()-.5)*a[2],v=a[1]+(next()-.5)*a[3]
  const q=project(u,v),d=.72+next()*.23
  const p=[q[0]*d,2.45+(q[1]-2.45)*d,8.5+(q[2]-8.5)*d]
  spawns.push(...p,Math.min(1,Math.max(0,(.52-u)*1.65+next()*.42)))
  drifts.push(next(),next(),next(),next())
 }
 const g=new Geometry({instances:count,attributes:{
  position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},
  spawn:{size:4,instanced:true,data:Float32Array.from(spawns)},
  drift:{size:4,instanced:true,data:Float32Array.from(drifts)}}})
 const n=new Node(g,material({vertex:sporeVertex,fragment:sporeFragment,uniforms,blend:'add',depthWrite:false,cull:'none'}))
 n.cull=false;n.name='Fungal spore fall';n.order=18;return n
}

export function createHabitat(){
 const root=new Node(),night=uniform([0,0,0,1]),tones=uniform([0,0,0,0])
 const uniforms={caveColor:uniform(null),caveDepth:uniform(null),caveVault:uniform(null),night,tones}
 let dead=false,surface,spores,project=(u,v)=>referencePoint(u,v,12)
 const clear=tex=>{tex?.dispose();tex?.data?.close?.()}
 const ready=Promise.all([colorURL,depthURL,vaultURL,vaultDepthURL].map(url=>loadTexture(url,{srgb:false,wrap:'clamp',anisotropy:4}))).then(([color,field,vault,vaultDepth])=>{
  if(dead){[color,field,vault,vaultDepth].forEach(clear);return}
  uniforms.caveColor.value=color;uniforms.caveDepth.value=field;uniforms.caveVault.value=vault
  const relief=makeRelief(field.data,vaultDepth.data);clear(vaultDepth);project=relief.project
  surface=new Node(relief.geometry,material({vertex:terrainVertex,fragment:terrainFragment,uniforms,cull:'none'}))
  surface.cull=false;surface.order=-28;surface.name='Mere banks, canopy and cave vault'
  spores=makeSpores(project,{night,tones})
  root.add(surface,spores)
 })
 return {root,ready,get reflection(){return uniforms.caveColor.value},get field(){return uniforms.caveDepth.value},get vault(){return uniforms.caveVault.value},
  vaultFrame,
  project(u,v){return project(u,v)},
  update(t,state={}){
   night.value=[t,state.signal??0,state.lens??0,state.soft?.42:1]
   const beats=state.chimes??[-100,-100,-100]
   tones.value=[...beats.map(time=>Math.exp(-Math.max(0,t-time)*1.05)),0]
  },dispose(){dead=true;surface?.geometry.dispose();spores?.geometry.dispose();clear(uniforms.caveColor.value);clear(uniforms.caveDepth.value);clear(uniforms.caveVault.value)}}
}
