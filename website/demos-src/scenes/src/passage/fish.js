import { Geometry, Node, Texture, material, parseGLB } from '@clarity-js/gl'
import { fishVertex, fishFragment } from './fishShader.js'
import headCrops from './headCrops.json'
import { BASE } from '../shared/exhibits.js'

// The models, their head pictures and the field guide's thumbnails are the Fish Kit of Nachat's Aquarium (CC0 1.0):
// public/passage/credits.json. The meshes and their swim channels are the kit's own; only the colour maps were made smaller.
const FISH=BASE+'passage/fish/',HEADS=BASE+'passage/heads/'

const widths = {SCALAR:1,VEC2:2,VEC3:3}
const types = {5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const box = value => ({value})

function accessor(doc, binary, id){
  const a=doc.accessors[id], view=doc.bufferViews[a.bufferView], Type=types[a.componentType]
  const width=widths[a.type]
  if(!Type||!width||view.byteStride)throw Error('Unsupported reef model layout')
  return new Type(binary.buffer,binary.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*width)
}

function stablePhase(key){
  let hash=2166136261
  for(const c of String(key))hash=Math.imul(hash^c.charCodeAt(0),16777619)
  return (hash>>>0)/4294967296
}

async function makeAtlas(blob,width){
  let bitmap
  try {
    const decode={imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}
    bitmap=await createImageBitmap(blob,decode)
    if(bitmap.width>width){
      const original=bitmap
      try{bitmap=await createImageBitmap(original,{...decode,resizeWidth:width,resizeHeight:Math.round(original.height*width/original.width),resizeQuality:'high'})}
      finally{original.close()}
    }
  }catch{
    const image=new Image(),url=URL.createObjectURL(blob)
    try{
      image.src=url;await image.decode()
      const canvas=document.createElement('canvas'); canvas.width=Math.min(width,image.naturalWidth); canvas.height=Math.round(image.naturalHeight*canvas.width/image.naturalWidth)
      const context=canvas.getContext('2d');context.drawImage(image,0,0,canvas.width,canvas.height)
      const pixels=context.getImageData(0,0,canvas.width,canvas.height)
      return new Texture({width:canvas.width,height:canvas.height,data:new Uint8Array(pixels.data),format:'rgba8',filter:'linear',wrap:'clamp',mipmap:true,anisotropy:4})
    }finally{URL.revokeObjectURL(url)}
  }
  return new Texture({width:bitmap.width,height:bitmap.height,data:bitmap,format:'rgba8',filter:'linear',wrap:'clamp',mipmap:true,anisotropy:4})
}

async function readSpecies(id,signal){
  const source=FISH+encodeURIComponent(id)+'.glb'
  const res=await fetch(source,{signal})
  if(!res.ok)throw Error(id+' '+res.status)
  const {json,bin}=parseGLB(await res.arrayBuffer())
  const animal=json.nodes.find(n=>n.extras?.swim),swim=animal.extras.swim
  const primitive=json.meshes[animal.mesh].primitives[0], at=primitive.attributes
  const read=key=>accessor(json,bin,at[key])
  // Keep picking and bounds in the same forward-facing space as the drawn fish.
  // The swim shader converts to the artist's longitudinal convention for bending.
  const sourcePosition=read('POSITION'),fin=read('_FIN'),position=new Float32Array(sourcePosition.length)
  let bottom=Infinity,top=-Infinity
  for(let i=0;i<position.length;i+=3){
    position[i]=-sourcePosition[i+2]/swim.length
    position[i+1]=sourcePosition[i+1]/swim.length
    position[i+2]=sourcePosition[i]/swim.length
    if(fin[i]===0){
      bottom=Math.min(bottom,position[i+1]);top=Math.max(top,position[i+1])
    }
  }
  const raw=read('_PIV'),pivot=new Float32Array(raw.length)
  for(let i=0;i<raw.length;i+=3){
    pivot[i]=raw[i]/swim.length
    pivot[i+1]=raw[i+2]/swim.length
    pivot[i+2]=-raw[i+1]/swim.length
  }
  const image=json.images[0],view=json.bufferViews[image.bufferView],start=view.byteOffset||0
  // The heroes retain their full atlas. On the small reef residents the
  // 1024-wide atlas preserves pattern detail and avoids allocating >300 MiB.
  const texture=await makeAtlas(new Blob([bin.subarray(start,start+view.byteLength)],{type:image.mimeType}),id==='nanyouhagi'?2048:1024)
  // Each original photo and its matching closed operculum share the same
  // pixel crop in the kit. Work in undistorted model space on either flank.
  const [cx,cy,w,h]=headCrops[id], [ox,oy,k]=swim.photo
  const photoMap=[(ox-cx)/w,(oy-cy)/h,k*swim.length/w,k*swim.length/h]
  const response=await fetch(HEADS+encodeURIComponent(id)+'.webp',{signal})
  if(!response.ok)throw Error(id+' head '+response.status)
  const headTexture=await makeAtlas(await response.blob(),w)
  const geometry=new Geometry({attributes:{
      position:{data:position},normal:{data:read('NORMAL')},uv:{data:read('TEXCOORD_0'),size:2},
      fin:{data:fin},pivot:{data:pivot}
    },index:accessor(json,bin,primitive.indices)})
  geometry.bounds={center:[0,0,0],radius:.94}
  return {texture,headTexture,geometry,swim,photoMap,bodyProfile:[bottom,top,Number(id==='nanyouhagi'),Number(id==='debasuzume')],dispose(){geometry.dispose();for(const t of [texture,headTexture]){t.dispose();t.data?.close?.()}}}
}

function mountFish(actor,base,root){
  const swim=base.swim,phase=stablePhase(actor.key)
  const anchored=actor.species.includes('chinanago')||actor.species==='nishikianago'
  const uniforms={
    atlas:box(base.texture),headAtlas:box(base.headTexture),stroke:box(new Float32Array([0,phase,.6,0])),
    anatomy:box([...swim.env,swim.lambda]),bodyProfile:box(base.bodyProfile),photoMap:box(base.photoMap),
    warmSpecies:box([Number(actor.species==='kakurekumanomi'),Number(actor.species==='minokasago')]),
    traits:box([swim.snout/swim.length,Number(anchored),Number(actor.species==='mandarin'),phase*6.283])
  }
  function surface(transparent){
    const materialSpec={vertex:fishVertex,fragment:fishFragment,uniforms:{...uniforms,layer:box(Number(transparent))},cull:'none'}
    if(transparent){materialSpec.blend='alpha';materialSpec.depthWrite=false}
    return new Node(base.geometry,material(materialSpec))
  }
  const body=surface(false),membrane=surface(true)
  root.add(body,membrane)
  root.name=actor.key;root.reefSpecies=actor.species;body.reefSpecies=actor.species;membrane.reefSpecies=actor.species;root.scale=[actor.length,actor.length,actor.length]
  body.name=actor.species+' • body';membrane.name=actor.species+' • fins'
  return {root,stroke:uniforms.stroke,swim,phase,cycle:phase}
}

/** All actor instances of a species share its original geometry and authored colour atlas. */
export function createFishSchool(actors,onProgress){
  const root=new Node(),unique=[...new Set(actors.map(a=>a.species))]
  const bases=new Map(),fish=new Array(actors.length),controller=new AbortController()
  const slots=actors.map(actor=>{const node=new Node();node.visible=false;node.reefSpecies=actor.species;return node})
  root.add(...slots)
  let nextIndex=0,done=0,disposed=false,lastTime=null,latestPoses=null,latestOptions,latestTime=0

  function update(time,poses,opts={}){
    latestPoses=poses;latestOptions=opts;latestTime=time
    const dt=lastTime==null?0:Math.max(0,Math.min(.25,time-lastTime))
    lastTime=time
    if(!poses)return
    for(let i=0;i<fish.length;i++){
      const f=fish[i],pose=poses[i];if(!f||!pose)continue
      const dir=pose.dir,p=pose.p,beat=pose.beat??1
      const ry=Math.atan2(dir[0],dir[2]),rx=-Math.atan2(dir[1],Math.hypot(dir[0],dir[2]))
      f.root.position[0]=p[0];f.root.position[1]=p[1];f.root.position[2]=p[2]
      f.root.rotation[0]=rx;f.root.rotation[1]=ry;f.root.rotation[2]=pose.bank||0
      f.root.visible=pose.visible!==false
      const frequency=(.42+.40*beat)*f.swim.freq
      f.cycle+=dt*frequency*(opts.soft ? .65 : 1)
      const stroke=f.stroke.value
      stroke[0]=time;stroke[1]=f.cycle;stroke[2]=f.swim.amp*(.58+.46*beat)
    }
  }

  async function next(){
    while(!disposed&&nextIndex<unique.length){
      const id=unique[nextIndex++],base=await readSpecies(id,controller.signal)
      if(disposed){base.dispose();return}
      bases.set(id,base)
      for(let i=0;i<actors.length;i++)if(actors[i].species===id){
        fish[i]=mountFish(actors[i],base,slots[i])
      }
      if(latestPoses)update(latestTime,latestPoses,latestOptions)
      onProgress?.(++done,unique.length)
    }
  }
  const ready=Promise.all(Array.from({length:Math.min(4,unique.length)},next)).then(()=>true)
  return {root,ready,update,dispose(){
    disposed=true;controller.abort()
    for(const b of bases.values())b.dispose()
    bases.clear()
  }}
}
