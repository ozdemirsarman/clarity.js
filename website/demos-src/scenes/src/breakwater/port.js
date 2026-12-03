import {BASE} from '../shared/exhibits.js'
import {Node,Geometry,Texture,material,loadTexture,box as skyCube} from '@clarity-js/gl'
import {Batch,random,box} from '../seedpost/craftSolid.js'
import {asphaltTexture} from '../coinop/streetSurface.js'
import {center} from './race.js'
import {beam,streetLamp,loadingCrane,suspension,beacon,quay,feeder} from './portLandmarks.js'
import {skyVertex,skyFragment,surfaceVertex,surfaceFragment,glowVertex,glowFragment} from './portShaders.js'

const ink=[.117,.151,.165], slab=[.228,.252,.248], curb=[.286,.299,.278]
const boxPalette=[[.48,.205,.123],[.242,.327,.326],[.185,.269,.338],[.537,.336,.161],[.385,.388,.339],[.413,.190,.146]]
const white=[.9,.88,.72],corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
const labelV=`in vec3 position;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 st;out float dist;
void main(){st=uv;vec4 p=viewMatrix*modelMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;}`
const labelF=`in vec2 st;in float dist;uniform sampler2D glyphs;out vec4 ink;
void main(){vec4 t=texture(glyphs,st);if(t.a<.38)discard;
float age=1.-exp(-max(0.,dist-12.)*.00245);vec3 c=t.rgb*mix(.60,.88,step(st.y,.499));
ink=vec4(pow(max(mix(c,vec3(.221,.265,.297),age*.84),vec3(0.)),vec3(2.1))*.62,1.);}`
const sweepV=`in vec3 position;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 st;
void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
const sweepF=`in vec2 st;out vec4 ink;void main(){float s=.14*(1.-st.x)*(1.-st.x)*pow(max(0.,1.-abs(st.y)),2.);
ink=vec4(vec3(.98,.82,.55)*s,s);}`

class Section{
 constructor(start){this.start=start;this.mesh=new Batch();this.glows={p:[],shape:[],tint:[],index:[]};this.signs={p:[],uv:[],index:[]}}
 glow(p,r,c,e){
  const data=this.glows,off=data.p.length/3
  for(const [x,y] of corners){data.p.push(...p);data.shape.push(x,y,r,e);data.tint.push(...c)}
  data.index.push(off,off+1,off+2,off,off+2,off+3)
 }
 label(points,row){
  const data=this.signs,off=data.p.length/3
  points.forEach((p,i)=>{data.p.push(...p);data.uv.push(i===1||i===2?.998:.002, (row+(i<2?.991:.009))/8)})
  data.index.push(off,off+1,off+2,off,off+2,off+3)
 }
}
function cargo(b,x,y,d,depth,wide,colour,id){
 const a=x-wide/2,z=-d,lo=z-depth/2,hi=z+depth/2, h=2.48
 const r=x+wide/2,v=y+h,m=b.mesh,uv=[[0,0],[1,0],[1,1],[0,1]]
 const side=(ps,n)=>m.face(ps,colour,3,id,uv,n)
 side([[a,y,hi],[a,y,lo],[a,v,lo],[a,v,hi]],[-1,0,0])
 side([[r,y,lo],[r,y,hi],[r,v,hi],[r,v,lo]],[1,0,0])
 side([[r,y,hi],[a,y,hi],[a,v,hi],[r,v,hi]],[0,0,1])
 side([[a,y,lo],[r,y,lo],[r,v,lo],[a,v,lo]],[0,0,-1])
 side([[a,v,lo],[r,v,lo],[r,v,hi],[a,v,hi]],[0,1,0])
 if(id%3!==0){
  const signW=Math.min(depth*.77,6.75),bottom=y+.43,top=bottom+signW*.25,edge=r+.022
  b.label([[edge,bottom,z+signW/2],[edge,bottom,z-signW/2],[edge,top,z-signW/2],[edge,top,z+signW/2]],4+id%4)
 }
}
function portal(b,d,label){
 const m=b.mesh,x=center(d),z=-d,w=6.7,y=6.7
 for(const side of [-1,1]){
  box(m,[x+side*w,.25,z],[.79,.5,1.23],slab,5)
  for(const f of [-.45,.45])beam(m,[x+side*w,.45,z+f],[x+side*w,y+.43,z+f],.16,ink)
  for(let j=0;j<6;j++)beam(m,[x+side*w,j+.67,z-.45],[x+side*w,j+1.65,z+.45],.10,ink)
 }
 for(const f of [-.48,.48])for(const e of [0,1.15])beam(m,[x-w,y+e,z+f],[x+w,y+e,z+f],.19,ink)
 for(let j=-6;j<6;j++)beam(m,[x+j,y,z+.48],[x+j+1,y+1.15,z+.48],.14,slab)
 const sw=7.30,sh=sw/4,yy=y+.46
 box(m,[x,yy,z+.53],[sw+.12,sh+.12,.12],ink,5)
 b.label([[x-sw/2,yy-sh/2,z+.60],[x+sw/2,yy-sh/2,z+.60],[x+sw/2,yy+sh/2,z+.60],[x-sw/2,yy+sh/2,z+.60]],label)
 for(const side of [-1,1]){
  const xp=x+side*4.87
  box(m,[xp,yy,z+.51],[1.65,1.09,.20],ink,5)
  for(let i=0;i<3;i++){
   const p=[xp+.42*(i-1),yy,z+.65],c=label===3?[.85,.64,.32]:[.30,.92,.72]
   box(m,p,[.21,.22,.07],c,6);b.glow(p,.65,c,.95)
  }
  b.glow([x+side*3.31,yy+.88,z+.73],.73,[.9,.81,.52],.72)
 }
}
function geometry(b,d){
 const m=b.mesh,next=d+5
 const at=(dist,lane,h)=>[center(dist)+lane,h,-dist]
 const strip=(l,r,hl,hr,c,k)=>m.face([at(d,l,hl),at(d,r,hr),at(next,r,hr),at(next,l,hl)],c,k,1)
 const bridge=d>=315&&d<=628, shore=d<319||d>679
 strip(-6.18,6.18,0,0,[0,0,0],0)
 for(const side of [-1,1]){
  strip(side*6.16,side*6.72,.07,.09,slab,5)
  strip(side*6.17,side*6.33,.13,.52,curb,4)
  strip(side*6.33,side*6.38,.52,.72,curb,4)
  strip(side*6.38,side*6.62,.72,.72,curb,4)
  strip(side*6.62,side*6.76,.72,.03,curb,4)
  if(d%10===0){
   const p=at(d+.31,side*6.34,.57),c=side<0?[.97,.51,.155]:[.45,.74,.82]
   box(m,p,[.079,.085,.25],c,6);b.glow(p,.31,c,.72)
  }
 }
 for(const side of [-1,1]){
  const bank=side<0?49:79;
  strip(side*bank,side*210,-.10,-.13,[.116,.146,.158],5)
  strip(side*bank,side*(bank+.01),-1.48,-.09,[.219,.239,.232],5)
 }
 if(!bridge){strip(-7.1,shore?-54:-15,-.15,-.16,ink,5);strip(6.72,shore?9.5:7.,-.12,-.12,ink,5)}
 if(d%10===0&&bridge)for(const side of [-1,1]){
  const p=[center(d)+side*6.92,.72,-d];beam(m,p,[p[0],1.35,p[2]],.09,ink)
  beam(m,[p[0],1.28,p[2]],[center(d+10)+side*6.92,1.28,-d-10],.085,slab)
 }
}
function city(b,rng,d,side){
 const m=b.mesh
 for(let row=0;row<2;row++){
  const x=center(d)+side*(side<0?54:93)+side*(rng()*28+row*35)
  const w=5+rng()*10,h=7+Math.pow(rng(),1.2)*25+row*8,z=-(d+rng()*17)
  const c=[.082+rng()*.052,.121+rng()*.036,.146+rng()*.04]
  box(m,[x,h/2-1,z],[w,h,9+rng()*15],c,2)
  if(rng()>.24)box(m,[x+.5,h+1.2,z],[w*.66,4.4,6.8],c,2)
  if(rng()>.55){
   beam(m,[x,h+2,z],[x,h+9,z],.11,ink)
   b.glow([x,h+9,z],1.35,[.97,.21,.13],.9)
  }
 }
}
function dockShed(b,d){
 const m=b.mesh,x=center(d)-24,z=-d
 box(m,[x,2.34,z],[20,4.7,14],[.189,.223,.232],5)
 box(m,[x,4.78,z],[20.65,.26,14.63],ink,5)
 for(let j=0;j<4;j++){
  const xx=x-7.35+j*4.85
  box(m,[xx,2.0,z+7.04],[3.72,3.4,.10],ink,5)
  for(let k=0;k<6;k++)box(m,[xx,.48+k*.54,z+7.106],[3.55,.04,.08],slab,5)
  b.glow([xx,4.12,z+7.16],1.4,[.85,.71,.44],.92)
 }
}
function buildPort(){
 const rng=random(46123),sections=[]
 for(let start=-100;start<=1100;start+=100)sections.push(new Section(start))
 const here=d=>sections[Math.max(0,Math.min(sections.length-1,Math.floor((d+100)/100)))]
 for(let d=-65;d<1170;d+=5)geometry(here(d),d)
 // The water bed sits below the road deck so that the two never z-fight.
 for(const b of sections){
  const m=b.mesh,a=b.start,z=a+100
  m.face([[-300,-1.47,-a],[300,-1.47,-a],[300,-1.47,-z],[-300,-1.47,-z]],[0,0,0],1,1)
 }
 for(let i=-2;i<38;i++)for(const side of [-1,1]){
  const d=i*31+(side<0?11:27);streetLamp(here(d),center,d,side)
 }
 for(let d=-18;d<1120;d+=13){
  if(d>303&&d<648)continue
  for(let row=0;row<2;row++){
   if(rng()<.19)continue
   const x=center(d)-11.0-row*3.5-rng()*2.8,tiers=1+Math.floor(rng()*2.94)
   for(let h=0;h<tiers;h++){
    const id=Math.floor(rng()*500)
    cargo(here(d),x,h*2.55-.10,d+rng()*.42,11.8,2.48,boxPalette[id%boxPalette.length],id)
   }
  }
 }
 for(let d=-13;d<1170;d+=15)for(const side of [-1,1])if(rng()>.18)city(here(d),rng,d,side)
 for(const d of [76,165,249,719,849,1070])dockShed(here(d),d)
 for(const [i,d] of [23,88,147,223,301,658,750,1092].entries())loadingCrane(here(d),center,d,i,i===2||i===4||i===6)
 for(const [i,d] of [23,88,147,223,301,658,750,1092].entries())quay(here(d),center,d,i===2||i===4||i===6?-1:1)
 for(const d of [35,234,729,938])feeder(here(d),center,d)
 for(const [d,row] of [[21,0],[353,1],[697,2],[994,3]])portal(here(d),d,row)
 suspension(here(449),center,356,582)
 const light=beacon(here(865),center,865)
 return {sections,light}
}
function sweep(){
 const p=[],uv=[]
 // Crossed fan planes keep the concentrated core and broad, soft beam visible
 // above the horizon as the lantern revolves.
 for(const [y,z] of [[1,0],[0,1],[.707,.707],[-.707,.707]]){
  const a=[0,0,0],b=[74,y*7,z*7],c=[74,-y*7,-z*7]
  p.push(...a,...b,...c);uv.push(0,0,1,1,1,-1)
 }
 return new Geometry({attributes:{position:{data:p},uv:{size:2,data:uv}}})
}
export function createPort(){
 const root=new Node(),tide={value:[0,0,0,0]},grit=asphaltTexture()
 const surface=material({vertex:surfaceVertex,fragment:surfaceFragment,uniforms:{tide,grit:{value:grit}},cull:'none'})
 const halo=material({vertex:glowVertex,fragment:glowFragment,blend:'add',depthWrite:false,cull:'none'})
 const empty=new Texture({width:1,height:1,data:Uint8Array.of(0,0,0,0)}),glyphs={value:empty}
 const labels=material({vertex:labelV,fragment:labelF,uniforms:{glyphs},cull:'none'})
 const assets=[grit,empty],geometries=[]
 let dead=false
 loadTexture(BASE+'breakwater/quay-markings.webp',{wrap:'clamp',srgb:false,anisotropy:4}).then(tex=>{
  if(dead)tex.dispose();else{assets.push(tex);glyphs.value=tex}
 }).catch(()=>{})
 const add=(parent,geo,mat,name,order=0)=>{const n=new Node(geo,mat);n.name=name;n.order=order;parent.add(n);geometries.push(geo);return n}
 const sky=add(root,new Geometry({attributes:{position:{data:skyCube(2,2,2)}}}),material({vertex:skyVertex,fragment:skyFragment,uniforms:{tide},cull:'none',depthTest:false,depthWrite:false}),'Cloud banks above the outer anchorage',-100)
 sky.cull=false
 const {sections,light}=buildPort(),chunks=[]
 for(const section of sections){
  const node=new Node();root.add(node)
  add(node,section.mesh.geometry(),surface,'Pier steelwork, wet course and navigable water')
  const g=section.glows
  if(g.index.length){
   const lamps=add(node,new Geometry({attributes:{position:{data:g.p},lightData:{size:4,data:g.shape},lightTint:{data:g.tint}},index:new Uint32Array(g.index)}),halo,'Sodium and mercury-vapour lamp halos',12);lamps.cull=false
  }
  const s=section.signs
  if(s.index.length)add(node,new Geometry({attributes:{position:{data:s.p},uv:{size:2,data:s.uv}},index:new Uint32Array(s.index)}),labels,'Port authority wayfinding and container stencils')
  chunks.push({start:section.start,node})
 }
 const lens=add(root,sweep(),material({vertex:sweepV,fragment:sweepF,blend:'add',depthWrite:false,cull:'none'}),'Rotating sector light',10)
 lens.position=light;lens.cull=false
 return {root,update(s){
  const d=s.distance||0;root.position[2]=d;tide.value=[s.time,d,s.x||0,s.speed||0]
  for(const chunk of chunks){const bridge=chunk.start===400;chunk.node.visible=chunk.start+(bridge?220:140)>d&&chunk.start<d+440}
  lens.visible=d>540;lens.rotation[1]=-.72+(s.soft?0:s.time*.38)
 },dispose(){dead=true;for(const g of geometries)g.dispose();for(const a of assets)a.dispose()}}
}
