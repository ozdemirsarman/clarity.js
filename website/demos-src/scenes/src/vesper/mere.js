import {Geometry,Node,Texture,material} from '@clarity-js/gl'
import {makeHull,makeBell,chimeAnchors,bellOffset,lampPoint} from './skiff.js'
import {skiffVertex,skiffFragment,waterVertex,waterFragment,glowVertex,glowFragment,sprayVertex,sprayFragment,veilVertex,veilFragment} from './mereShaders.js'

const uniform=value=>({value})
const quad=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0])
function xform(m,p){
 return [0,1,2].map(k=>m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2]+m[12+k])
}
const absentRing=[0,0,-1000,0]
function sprayGeometry(){
 const seeds=[],count=88
 // Ribbons from the two wing edges separate into droplets with different speeds.
 for(let i=0;i<count;i++)seeds.push((i+.5)/count,(i*.618034+.32)%1,(i*.414214+.19)%1,(i*.732051+.11)%1)
 return new Geometry({instances:count,attributes:{position:{data:quad},droplet:{size:4,instanced:true,data:new Float32Array(seeds)}}})
}
function sheetGeometry(){
 const points=[],count=70
 for(const side of [-1,1])for(let i=0;i<count;i++){
  const a=i/count,b=(i+1)/count
  points.push(a,0,side,b,0,side,b,1,side,a,0,side,b,1,side,a,1,side)
 }
 return new Geometry({attributes:{position:{data:points}}})
}

export function createMere(initialHabitat=null){
 const root=new Node(),skiff=new Node()
 skiff.name='Vesper / hand-built listening skiff'
 const waterTime=uniform([0,0,0,0]),lamp=uniform([1.19,.67,.66,1.]),body=uniform([0,-.10,.8,.25])
 const solidMaterial=material({vertex:skiffVertex,fragment:skiffFragment,cull:'none',uniforms:{boatTime:waterTime,lamp,mirrored:uniform(0)}})
 const reflectionMaterial=material({vertex:skiffVertex,fragment:skiffFragment,blend:'alpha',depthWrite:false,cull:'none',uniforms:{boatTime:waterTime,lamp,mirrored:uniform(1)}})
 const geometries=[]
 function physicalPart(geometry,name){
  geometries.push(geometry)
  const object=new Node(),surface=new Node(geometry,solidMaterial),reflected=new Node(geometry,reflectionMaterial)
  // Reflected vertices travel below the bounds of the source mesh.
  reflected.cull=false;reflected.order=4;surface.name=name;reflected.name=name+' / reflection'
  return object.add(surface,reflected)
 }
 const hull=physicalPart(makeHull(),'Copper-stitched strakes and lantern')
 skiff.add(hull)
 const bells=chimeAnchors.map((anchor,i)=>{
  const bell=physicalPart(makeBell(i),'Tuned bronze bell '+(i+1));bell.position=[...anchor];skiff.add(bell);return bell
 })
 const black=new Texture({width:1,height:1,data:new Uint8Array([9,20,26,255])})
 const mask=new Texture({width:1,height:1,data:new Uint8Array([0,255,0,255])})
 const lakePlate=uniform(black),lakeField=uniform(mask),lakeVault=uniform(black),vaultFrame=uniform([.034790,.259668,.930656,.523694])
 const strikes=Array.from({length:4},()=>uniform(absentRing)),impact=uniform(absentRing)
 const waterGeo=new Geometry({attributes:{position:{data:[-90,0,44,90,0,44,90,0,-125,-90,0,44,90,0,-125,-90,0,-125]}}})
 const lakeMat=material({vertex:waterVertex,fragment:waterFragment,blend:'alpha',depthWrite:false,cull:'none',
  uniforms:{lakePlate,lakeField,lakeVault,vaultFrame,boatTime:waterTime,lamp,body,impact,ringA:strikes[0],ringB:strikes[1],ringC:strikes[2],ringD:strikes[3]}})
 const lake=new Node(waterGeo,lakeMat)
 lake.name='Vesper / blackwater reflection and capillary waves';lake.order=18;lake.cull=false
 const spriteGeo=new Geometry({attributes:{position:{data:quad}}})
 const droplets=sprayGeometry(),sheet=sheetGeometry()
 const waterEffect=(geom,vertex,fragment)=>new Node(geom,material({vertex,fragment,uniforms:{boatTime:waterTime,impact},blend:'alpha',depthWrite:false,cull:'none'}))
 const spray=waterEffect(droplets,sprayVertex,sprayFragment),veil=waterEffect(sheet,veilVertex,veilFragment)
 spray.order=25;veil.order=24;spray.cull=veil.cull=false;spray.visible=veil.visible=false
 spray.name='Twin fans of water droplets';veil.name='Breaking capillary sheets'
 const glow=new Node(spriteGeo,material({vertex:glowVertex,fragment:glowFragment,uniforms:{lamp},blend:'add',depthWrite:false,cull:'none'}))
 glow.name='Amber oil-light scattering';glow.order=26;glow.cull=false
 root.add(skiff,lake,glow,veil,spray);geometries.push(waterGeo,spriteGeo,droplets,sheet)
 let habitat=initialHabitat,contacts=[[1.5,.84,.68],[1.88,.91,.60],[2.27,.96,.57]],phase=0
 return {root,
  linkHabitat(source){habitat=source},
  bells(){return contacts},
  update(t,state={},drifter={}){
   const signal=state.signal??0,breach=state.breach??0,soft=state.soft?.24:1
   waterTime.value=[t,signal,breach,state.stage??0]
   if(habitat?.reflection)lakePlate.value=habitat.reflection
   if(habitat?.field)lakeField.value=habitat.field
   if(habitat?.vault){lakeVault.value=habitat.vault;vaultFrame.value=habitat.vaultFrame}
   const times=state.chimes??[],p=drifter?.p??[-.25,-.12,1.1]
   body.value=[p[0],p[1],p[2],drifter?.intensity??.32]
   // Save each contact in world space. The surface keeps spreading from this
   // point even after the animal has left it.
   if(state.arrival===undefined||state.arrival<0){phase=0}
   else if((phase===0&&p[1]>.018)||(phase===1&&state.arrival>7&&p[1]<.063)){
    impact.value=[p[0],p[2],t,phase];phase++
   }
   const impactAge=t-impact.value[2]
   spray.visible=veil.visible=!state.soft&&impactAge>=0&&impactAge<1.4
   const rings=state.rings??[]
   for(let i=0;i<strikes.length;i++){
    const e=rings[rings.length-1-i]
    strikes[i].value=e?[e.x,e.z,e.time,e.note]:absentRing
   }
   const bob=soft*(.012*Math.sin(t*1.12)+.0066*Math.sin(t*1.83)+signal*.010*Math.sin(t*2.1))
   skiff.position=[1.82+.034*soft*Math.sin(t*.32),.010+bob,.69+.026*soft*Math.sin(t*.52)]
   skiff.rotation=[soft*.013*Math.sin(t*.91+.6),-.16+.026*soft*Math.sin(t*.38),soft*.013*Math.sin(t*1.02+.53)]
   for(let i=0;i<bells.length;i++){
    const age=t-(times[i]??-100),sw=age>=0&&age<3?Math.exp(-age*2.0)*Math.sin(age*(11.+i*1.55)):0
    bells[i].rotation=[.041*sw+.009*Math.sin(t*.77+i),0,soft*(.51*sw+.017*Math.sin(t*.65+i*.9))]
   }
   skiff.updateWorld(null)
   const lp=xform(skiff.world,lampPoint),flame=.986+.030*Math.sin(5.7*t+.34*Math.sin(1.7*t))+.017*Math.cos(8.8*t)+.075*signal
   lamp.value=[...lp,flame]
   contacts=bells.map((b,i)=>xform(b.world,bellOffset(i)))
  },
  dispose(){for(const g of geometries)g.dispose();black.dispose();mask.dispose()}
 }
}
