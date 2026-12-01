import { Geometry, Node, material } from '@clarity-js/gl'
import { Batch, geology, canopyShade } from './land.js'
import { botany } from './botany.js'
import { cascades, lavaSheets, sparks } from './fluids.js'
import { terrainVert,terrainFrag,emberVert,emberFrag,skyVert,skyFrag } from './shaders.js'

export function sculpt(){
  const root=new Node(),geometries=[]
  const cycle={value:[0,0,.72,.2]},weather={value:[.36,0,0,0]},sky={value:[1.6,0,0,0]}
  const uniforms={uCycle:cycle,uWeather:weather}
  const terrain=material({vertex:terrainVert,fragment:terrainFrag,uniforms,cull:'none'})
  function piece(name,geometry,mat){
    const n=new Node(geometry,mat);n.name=name;n.cull=false;root.add(n);geometries.push(geometry)
  }
  piece('Hazy ridges behind the caldera',new Geometry({attributes:{position:{data:[-1,-1,0,3,-1,0,-1,3,0]}}}),material({vertex:skyVert,fragment:skyFrag,uniforms:{uSky:sky},cull:'none',depthWrite:false}))
  const walls=new Batch(),liquid=new Batch(),grove=new Batch(),crowns=[]
  botany(grove,crowns)
  geology(walls,liquid)
  canopyShade(walls,crowns)
  piece('Mossy banks and a break of columnar basalt',walls.geometry(),terrain)
  cascades(liquid)
  lavaSheets(liquid)
  piece('A spiral riverbed, a wave of lava and overflow spillways',liquid.geometry(),terrain)
  piece('A fern grove, palms and flowering trees',grove.geometry(),terrain)
  piece('Lava spray, embers and pollen drifting in the air',sparks(),material({vertex:emberVert,fragment:emberFrag,uniforms,cull:'none',blend:'alpha',depthWrite:false}))
  const camera={fov:31.8,near:.12,far:45,position:[.40,3.60,10.16],lookAt:[0,.20,0]}
  function update(p={},time=0,aspect=1.62,cam){
    const phase=p.phase??0,theta=(p.orbit??0)+.035,zoom=p.zoom??.52
    cycle.value=[phase,time,p.heat??.72,p.eruption??.2];weather.value=[p.rain??.36,p.season??0,0,0];sky.value=[aspect,theta,0,0]
    if(!cam)return
    const portrait=Math.max(1,1.04/Math.max(.38,aspect))
    const distance=(11.8-zoom*3.5)*portrait
    const rise=.20+.61*Math.sin(phase+.10)
    const y=rise+distance*(.366+.036*Math.cos(theta)+(p.tilt??0)*.37)
    cam.place([distance*Math.sin(theta),y,distance*Math.cos(theta)],[0,rise,0])
  }
  return {root,camera,lighting:{background:'#152b30'},lens:{exposure:1.00,bloom:.21,threshold:.97,levels:4},update,dispose(){for(const g of geometries)g.dispose()}}
}
