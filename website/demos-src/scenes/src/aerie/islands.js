import { Node,material } from '@clarity-js/gl'
import { ISLANDS } from './terrainWorld.js'
import { Batch,random,treeLocations,landform } from './terrainMesh.js'
import { structures } from './terrainArchitecture.js'
import { woodlands,grassMaterial,meadows } from './terrainFlora.js'
import { surfaceVertex,surfaceFragment } from './terrainLight.js'
export {waterfalls,terrainHeight,ISLANDS} from './terrainWorld.js'

export function createIslands(){
  const root=new Node(),uniforms={uIsles:{value:[0,0,.44,0]}}
  const surface=material({vertex:surfaceVertex,fragment:surfaceFragment,uniforms,cull:'none'})
  const grasses=grassMaterial(uniforms),resources=[],moving=[]
  for(let j=0;j<ISLANDS.length;j++){
    const i=ISLANDS[j],rng=random(726146+j*9387),batch=new Batch(),trees=treeLocations(i)
    landform(batch,i,rng,trees)
    const detail=structures(batch,i,rng,surface)
    if(detail){root.add(detail.node);resources.push(detail.node.geometry);moving.push(detail)}
    woodlands(batch,i,trees,rng)
    const meadow=meadows(i,rng,trees,grasses);root.add(meadow);resources.push(meadow.geometry)
    const geo=batch.geometry(),node=new Node(geo,surface)
    node.name=i.id+' · cliff and crown';root.add(node);resources.push(geo)
  }
  function update(p={}){uniforms.uIsles.value=[p.time||0,p.sunBlend??p.sun??0,p.wind??.44,0];for(const part of moving)part.update(p)}
  return {root,update,dispose(){for(const geo of resources)geo.dispose()}}
}
