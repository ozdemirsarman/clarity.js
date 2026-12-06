import {Node,material} from '@clarity-js/gl'
import {TAU,PI,clamp,mix,add,sub,mul,dot,cross,unit,tint,randomSequence,vertebralFrame,ring,radial,Skin,Field,organTemplate} from './anatomy.js'
import {skinVertex,organVertex,fragment} from './tissue.js'

const wine=[.60,.095,.16],coral=[1.,.36,.38],apricot=[1.,.67,.34],rose=[.94,.39,.47],shell=[1.,.88,.67],plum=[.38,.15,.46]
const cobalt=[.072,.139,.80],azure=[.20,.33,.98],indigo=[.09,.06,.38],lilac=[.71,.62,.89],ivory=[.985,.936,.798]
const templates={}
function organs(name){
 if(!templates[name]){
  const density={cilia:[6,4],club:[8,9],pearl:[9,7],scale:[10,9]}[name]
  templates[name]=organTemplate(name,...density)
 }
 return new Field(templates[name])
}
function fiber(kit,p,axis,w,l,c,ao,seed,aspect=1,guide){kit.put(p,axis,w,l,w*aspect,c,ao,seed,guide)}
function shellClosure(skin,path,radius,color,kind){
 const rings=116
 skin.patch(rings,44,(u,v)=>ring(vertebralFrame(path,u),radius(u),v*TAU,.97),color,kind,{loopV:true,flip:true})
}
// Ridges travel around a continuous mantle rather than meeting at a primitive joint.
// Each free margin folds back over itself as longitudinal growth exceeds the base.
function vermilion(rand){
 const phase=rand()*TAU,bias=rand()-.5,wave=.54+rand()*.12
 const path=t=>{
  const s=t*2-1
  return [1.39*s,.12*s+wave*Math.sin(s*3.68+phase*.055)+.074*Math.sin(s*5.7+phase),
   .22*Math.cos(s*3.2+.25)+.092*Math.sin(s*5.6+phase*.3)]
 }
 const radius=t=>{
  const end=Math.min(clamp(t*8.4),clamp((1-t)*8.8))
  return (.293+.035*Math.sin(t*TAU*1.37+phase)+.055*Math.cos(t*TAU*.77))*
   Math.sqrt(Math.max(.00002,1-(1-end)**2))
 }
 const skin=new Skin(),hairs=organs('cilia')
 const blush=(t,a)=>tint(wine,coral,clamp(.48+.33*Math.sin(a+.43)+.18*Math.cos(t*9+phase)+.075*Math.cos(a*3-t*12)))
 shellClosure(skin,path,radius,(t,v)=>[...blush(t,v*TAU),.78+.11*Math.sin(v*TAU),0],0)
 const layers=[
  {base:-.70,spread:-.79,h:.25,phase:.86,tip:[.98,.736,.409],root:[.86,.29,.13]},
  {base:-.42,spread:.61,h:.25,phase:2.63,tip:[1.,.815,.54],root:[.97,.435,.22]},
  {base:.34,spread:.90,h:.177,phase:.09,tip:[.947,.70,.79],root:[.625,.20,.38]},
 ]
 for(const [index,l] of layers.entries()){
  const folds=20.9+1.55*index+4*bias
  const pleat=(u,v)=>{
   const env=Math.pow(Math.max(0,Math.sin(PI*u)),.40)
   const turn=TAU*(folds*u+.22*Math.sin(u*TAU*2.25+phase)+.055*Math.sin(u*TAU*5.5))+l.phase
   const crest=Math.sin(turn),backfold=Math.cos(turn+.18)
   const t=clamp(u+env*(.0103*crest+.0018*Math.sin(2*turn+.7))*v*v)
   const frame=vertebralFrame(path,t)
   const base=l.base+.25*Math.sin(t*TAU*1.30+phase*.4)+.11*Math.sin(8*t+phase)
   const phi=base+env*(l.spread*v+.215*backfold*v*v+.068*Math.cos(2*turn)*v**3)
   const growth=env*(l.h*v+(.060*crest+.014*Math.sin(2*turn-.46))*v*v)
   return ring(frame,radius(t)*.978+growth,phi,.97)
  }
  skin.patch(480,21,pleat,(u,v)=>{
   const turn=TAU*(folds*u+.22*Math.sin(u*TAU*2.25+phase)+.055*Math.sin(u*TAU*5.5))+l.phase
   let c=tint(l.root,l.tip,v**1.65)
   if(index===2)c=tint(c,plum,.47*(.5+.5*Math.cos(u*8.7+phase))*(1-v*.45))
   c=tint(c,index===2?[.94,.83,.89]:shell,.82*clamp((v-.885)/.115))
   return [...c,.72+.23*v+.050*Math.sin(turn-.1),phase]
  },1)
  // The rolled lip gives the free edge a continuous cross section. Its two sides
  // catch opposite softboxes as each fold turns through the light.
  skin.patch(505,7,(u,v)=>{
   const at=clamp(u,.0001,.9999),end=pleat(at,1),tangent=unit(sub(pleat(at+.00007,1),pleat(at-.00007,1)))
   const breadth=unit(sub(pleat(at,1),pleat(at,.98))),side=unit(cross(tangent,breadth)),up=unit(cross(side,tangent))
   const r=(index===2?.0076:.0058)*(.48+.52*Math.sin(PI*u)**.32)
   return add(end,add(mul(up,r*Math.cos(v*TAU)),mul(side,r*Math.sin(v*TAU))))
  },(u,v)=>{
   const c=index===2?tint([.79,.59,.75],[.83,.93,.83],.50+.46*Math.sin(TAU*v+9*u)):tint(apricot,shell,.79)
   return [...c,.91,u]
  },1,{loopV:true})
 }
 const count=11200
 for(let i=0;i<count;i++){
  const t=(i+.45+.46*rand())/count,frame=vertebralFrame(path,t),a=(i*.61803398875+.06*rand())*TAU,taper=radius(t)/.32
  const zone=.11+.2*Math.sin(t*TAU*1.3+phase*.4)
  if(Math.cos(a-zone)>.91&&rand()>.13)continue
  const n=radial(frame,a,.97),twist=unit(add(n,add(mul(frame.axis,.12*Math.sin(2*a+5*t)+.15*(rand()-.35)),mul(frame.up,-.03))))
  const hair=.023+(.022+.020*rand())*taper*(.51+.49*Math.abs(Math.sin(a))**2)
  const c=tint(blush(t,a),[1.,.51,.50],.50+.28*rand())
  fiber(hairs,ring(frame,radius(t)*.994,a,.97),twist,.0046+.0036*rand(),hair*1.15,c,.82+.08*rand(),rand(),.91)
 }
 return {skin,parts:[[hairs,4,.24]],name:'Vermilion Fold'}
}

function cobaltColony(rand){
 const skin=new Skin(),polyps=organs('pearl'),clubs=organs('club'),cilia=organs('cilia')
 const phase=rand()*TAU
 // Principal bodies touch along a tilted, asymmetric axis; the pale budding
 // bands live along the creases between the bodies, away from the velvet faces.
 const scaffold=[
  [-.15,-.08,-.10,.92,.62,.57],[-.81,-.12,.16,.55,.47,.44],[-1.13,.08,-.08,.35,.36,.36],
  [.54,.22,.06,.60,.48,.47],[1.04,.09,-.07,.39,.35,.39],[.13,.48,-.13,.52,.38,.38],
  [-.46,.33,-.29,.43,.35,.31],[.16,-.37,.22,.47,.30,.33],[-.26,-.10,.27,.47,.34,.36]
 ]
 const lobes=scaffold.map(([x,y,z,w,h,d],i)=>{
  const seed=rand()*TAU,size=.93+rand()*.14
  return {p:[x+(rand()-.5)*.14,y+(rand()-.5)*.12+.16*x,z],s:[w*size,h*size,d*size],seed,i}
 })
 function point(l,u,v){
  const a=u*TAU,b=v*PI,h=Math.sin(b),up=Math.cos(b),petal=.032*Math.sin(3*a+1.25*up+l.seed)+.016*Math.cos(5*a-up*3)
  const swell=1+petal*h
  return add(l.p,[l.s[0]*h*Math.cos(a)*swell,l.s[1]*(up-.32*Math.pow(Math.max(up,0),8)+.055*Math.sin(a+.15)*h),l.s[2]*h*Math.sin(a)*swell])
 }
 const normal=(l,u,v)=>unit(cross(sub(point(l,u+.001,v),point(l,u-.001,v)),sub(point(l,u,v+.001),point(l,u,v-.001))))
 function depthIn(l,p){const dx=(p[0]-l.p[0])/l.s[0],dy=(p[1]-l.p[1])/l.s[1],dz=(p[2]-l.p[2])/l.s[2];return dx*dx+dy*dy+dz*dz}
 function exposure(l,p){let near=3;for(const other of lobes)if(other!==l)near=Math.min(near,depthIn(other,p));return near}
 for(const l of lobes){
  const base=tint(cobalt,azure,.17+.45*rand())
  skin.patch(64,43,(u,v)=>point(l,u,v),(u,v)=>{
   const p=point(l,u,v),e=exposure(l,p),c=tint(base,indigo,.28*clamp((1.2-e)*4)+.15*(1-Math.sin(v*PI)))
   return [...c,.66+.34*clamp((e-.85)*2.8),l.seed]
  },2,{loopU:true})
  const limit=Math.ceil(1700*l.s[0]*l.s[1]/.45)
  for(let i=0;i<limit;i++){
   const u=(i*.61803399+.014*rand())%1,v=Math.acos(1-2*(i+rand())/limit)/PI
   const p=point(l,u,v),e=exposure(l,p)
   if(e<.92)continue
   const n=normal(l,u,v),r=rand()
   const band=Math.sin(TAU*u+2.2*v+l.seed*.54)
   if((e<1.31&&r<.38)||(v<.30&&v>.20&&r<.58)||(v>.52&&v<.76&&band>.72&&r<.18)){
    const size=(.030+.042*rand())*(.80+.21*Math.sin(PI*v))
    const c=tint(ivory,lilac,.07+.41*rand())
    fiber(polyps,sub(p,mul(n,size*.25)),n,size*.52,size*1.38,c,.81,rand(),1.12)
    if(rand()<.26){
     const branch=unit(add(n,mul(unit(cross(n,[.1,1,.02])),.72)))
     fiber(polyps,p,branch,size*.42,size,c,.74,rand())
    }
   }else if(e>1.04)fiber(cilia,p,n,.0040+.0028*r,.015+.013*rand(),tint(base,azure,.35),.76,rand(),.85)
  }
  if(l.i===0||l.i===7||l.i===8)continue
  for(let i=0;i<30;i++){
   const u=rand(),v=.035+.17*Math.sqrt(rand()),p=point(l,u,v),e=exposure(l,p)
   if(e<.95)continue
   const n=unit(add(normal(l,u,v),[.16*Math.sin(u*TAU),.47,.17*Math.cos(u*TAU)]))
   const extent=.095+.18*rand()
   fiber(clubs,p,n,.010+.009*rand(),extent,tint(azure,lilac,.56+.40*rand()),.81,rand(),.95)
   const head=add(p,mul(n,extent*.9));fiber(polyps,head,n,.020*extent/.21,.055*extent/.21,tint(lilac,ivory,.36+.45*rand()),.92,rand(),1.02)
  }
 }
 return {skin,parts:[[polyps,5,.08],[clubs,6,.86],[cilia,2,.24]],name:'Cobalt Colony'}
}

function pearlPlume(rand){
 const skin=new Skin(),scales=organs('scale'),filaments=organs('club'),buds=organs('pearl')
 const seed=rand()*TAU,turns=.83+.065*rand()
 const path=t=>{
  const a=TAU*(mix(-.40,-.40+turns,t))+.055*Math.sin(t*10+seed),r=mix(1.29,.38,t)
  return [1.15*r*Math.cos(a)-.15,r*Math.sin(a)*.85+.19,.19*Math.sin(1.25*a+seed*.17)+.35*t]
 }
 const radius=t=>{
  const terminal=clamp(Math.min(t*13,(1-t)*8))
  return (.215+.11*Math.sin(PI*t)**.7+.032*Math.cos(t*TAU*1.37+seed))*
   Math.sqrt(Math.max(.00004,1-(1-terminal)**2))
 }
 const body=(u,v)=>[...tint([.143,.115,.090],[.46,.56,.34],.34+.29*Math.sin(TAU*v+.6)+.18*Math.cos(11*u+seed)),.8,seed]
 shellClosure(skin,path,radius,body,3)
 const rings=48
 for(let j=1;j<rings;j++){
  const u=j/rings,frame=vertebralFrame(path,u),r=radius(u),amount=Math.max(7,Math.floor(17*r/.30))
  for(let i=0;i<amount;i++){
   const a=TAU*(i+.51*(j%2))/amount+.46*Math.sin(u*5+seed)+.36*u
   const p=ring(frame,r*.987,a,.97),n=radial(frame,a,.97),across=unit(cross(n,frame.axis))
   const growth=unit(add(mul(frame.axis,-.84+(rand()-.5)*.1),add(mul(n,.60+.16*Math.sin(a+1)),mul(across,.13*Math.sin(9*u+seed)))))
   const interior=(.5+.5*Math.cos(a+.46))*(.6+.4*Math.sin(PI*u))
   if(interior>.72){
    const c=tint([.30,.35,.18],[.57,.65,.31],rand())
    fiber(buds,p,n,.030+.024*rand(),.053+.043*rand(),c,.56,rand(),1.12)
    if(rand()<.85){
     const dir=unit(add(n,mul(frame.axis,.46))),length=.09+.22*rand()
     fiber(filaments,p,dir,.005+.005*rand(),length,tint(c,[.93,.87,.63],.66),.75,rand())
     fiber(buds,add(p,mul(dir,length*.91)),dir,.009+.008*rand(),.040,[.96,.75,.36],.93,rand())
    }
    continue
   }
   let col=tint([.68,.67,.56],[.98,.925,.78],.4+.56*rand())
   if(u>.70)col=tint(col,[.79,.85,.65],.27)
   if(interior>.55)col=tint(col,[.56,.62,.42],.19+.18*rand())
   const wide=r*Math.PI/amount*(1.06+.14*rand()),len=(.140+.079*Math.sin(PI*u)+.022*rand())*(.86+.18*(1-interior))
   scales.put(p,growth,wide,len,.087+.019*rand(),col,.51+.12*(1-interior),rand(),across)
  }
 }
 return {skin,parts:[[scales,7,.085],[filaments,6,.7],[buds,5,.12]],name:'Pearl Plume'}
}

export function createSpecimen(family=0,seed=1){
 const type=Number.isFinite(Number(family))?Math.max(0,Math.min(2,Math.round(Number(family)))):0
 const rand=randomSequence(seed),build=[vermilion,cobaltColony,pearlPlume][type]
 const specimen=build(rand),root=new Node(),rhythm={value:[0,.8,rand()*TAU,type]},geometries=[]
 function node(geometry,vertex,extras,label){
  const mat=material({vertex,fragment,uniforms:{rhythm,...extras},cull:'none'})
  const n=new Node(geometry,mat);n.cull=false;n.name=label;root.add(n);geometries.push(geometry)
 }
 root.name=specimen.name
 node(specimen.skin.geometry(),skinVertex,{},specimen.name+' · mantle')
 for(const [field,kind,flutter] of specimen.parts){
  if(field.anchors.length)node(field.geometry(),organVertex,{organ:{value:[kind,flutter,0,0]}},specimen.name+' · '+['cuticle','frill','velvet','pith','cilia','buds','filaments','scales'][kind])
 }
 let dead=false
 return {root,ready:Promise.resolve(),update({time=0,activity=.8}={}){
  if(dead)return
  const a=Number.isFinite(activity)?Math.max(0,Math.min(2,activity)):1
  rhythm.value=[time,.48+.47*a,rhythm.value[2],type]
 },dispose(){if(dead)return;dead=true;for(const g of geometries)g.dispose()}}
}
