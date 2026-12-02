import {Node,material} from '@clarity-js/gl'
import {grid,makeReef,makeFish,makeRippleSpectrum} from './waterReef.js'
import {floorVertex,reefVertex,fishVertex,underFragment,surfaceVertex,surfaceFragment} from './waterShade.js'

export function createSea(){
  const root=new Node(),geometries=[]
  const {reef,shadows}=makeReef()
  const marine={value:[0,0,0,0]},vessel={value:[4.2,2.9,0,0]}
  const spectrum=makeRippleSpectrum()
  const waterUniforms={marine,vessel,spectrum:{value:spectrum}}
  const trail=Array.from({length:6},(_,i)=>{
    const item={value:[0,0,0,0]}
    waterUniforms['trail'+i]=item
    return item
  })
  function addLayer(name,geo,vertex,fragment,uniforms,transparent=false){
    const shader=material({vertex,fragment,uniforms,cull:'none',...(transparent?{blend:'alpha',depthWrite:false}:{})})
    const node=new Node(geo,shader)
    node.name=name;node.cull=false
    if(transparent)node.order=7
    root.add(node);geometries.push(geo)
  }
  const underwater={marine,vessel,reefShadow:{value:shadows}}
  addLayer('Sand bars with moving caustics',grid(118,true),floorVertex,underFragment,underwater)
  addLayer('Gorgonians, tube sponges and living reef',reef,reefVertex,underFragment,underwater)
  addLayer('Lagoon wrasses and butterflyfish',makeFish(),fishVertex,underFragment,underwater)
  addLayer('Refracting tide, shorebreak and propeller wake',grid(192),surfaceVertex,surfaceFragment,waterUniforms,true)
  function update(p){
    marine.value[0]=p.time??0;marine.value[1]=p.sun??0;marine.value[2]=p.weather??0
    const x=p.x??4.2,z=p.z??2.9,heading=p.heading??0,speed=p.speed??0
    vessel.value[0]=x;vessel.value[1]=z;vessel.value[2]=heading;vessel.value[3]=speed
    const wake=p.wake??[],count=wake.length
    for(let j=0;j<trail.length;j++){
      const k=count-1-Math.round(j*(count-1)/(trail.length-1)),sample=wake[k],out=trail[j].value
      if(sample){
        out[0]=sample.x;out[1]=sample.z;out[2]=Math.max(0,sample.age??j*.54)
        out[3]=Math.min(1,Math.max(.32,Math.abs(speed)*.58))
      }else{out[0]=x;out[1]=z;out[2]=0;out[3]=0}
    }
  }
  return {root,update,dispose(){for(const item of geometries)item.dispose();shadows.dispose();spectrum.dispose()}}
}
