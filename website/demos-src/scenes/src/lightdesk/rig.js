import { Geometry, Node, box, cylinder, linear, material, normals, plane, quat, rotateX, standard, translate } from '@clarity-js/gl'
import { createRearHaze } from './rig-air.js'
import { apertureFragment, apertureVertex, beamFragment, beamVertex, footprintFragment, footprintVertex } from './rig-shaders.js'

const radians = (degrees) => degrees * Math.PI / 180
const source = (channel, position, end, spread, spot = false) => ({channel,position,end,spread,spot})

// Four sets of moving heads. Back fans, booms, floor washes and overhead specials
// each pan about their own yokes and share a gel and dimmer with the timeline.
const mounts = [
  ...[-4.70,-1.12,1.12,4.70].map((x,i)=>source(0,[x,4.71,-1.7],
    [Math.abs(x)<1.2?Math.sign(x)*2.08:x*.63,0,-.55+Math.abs(x)*.065],.106,[1,2].includes(i))),
  ...[-1,1].flatMap(sign=>[
    source(1,[sign*3.21,4.72,-1.69],[sign*1.15,0,-.23],.098,true),
    source(1,[sign*5.03,.49,-.06],[sign*.46,3.31,-2.78],.074),
  ]),
  ...[-3.8,-1.87,1.87,3.8].map((x,i)=>source(2,[x,.22,-2.48],
    [x*1.34,4.95,-3.22],.151,[0,3].includes(i))),
  ...[-1,1].map(sign=>source(3,[sign*2.12,4.79,-1.95],[sign*1.72,0,-.39],.136,true)),
]
const defaultLook = [
  {color:'#ad6dff',intensity:.86,angle:10},
  {color:'#5b90ff',intensity:.63,angle:-10},
  {color:'#9956ff',intensity:.68,angle:18},
  {color:'#ffccaa',intensity:.44,angle:2},
]
function geometry(vertices,lit=false){
  const attributes={position:{data:new Float32Array(vertices)}}
  if(lit)attributes.normal={data:normals(vertices,48)}
  return new Geometry({attributes})
}
function targetOf(fixture,angle){
  const [x,y,z]=fixture.position, [tx,ty,tz]=fixture.end
  const s=Math.sign(x), tilt=radians(angle)
  const mainReach=fixture.channel===0?3.52:fixture.channel===1?1.53:fixture.channel===2?2.7:2.15
  const fanDir=fixture.channel===0 && Math.abs(x)>1.2?-1:1
  const across=fanDir*s*mainReach*Math.sin(tilt)
  if(fixture.channel===1 && ty>0) return [tx+across*.43,ty+Math.sin(tilt)*1.7,tz]
  return [tx+across,ty,tz+(1-Math.cos(tilt))*(fixture.channel===2?-.77:.84)]
}
function glowMaterial(vertex,fragment,uniforms,cull='none'){
  return material({vertex,fragment,uniforms,cull,blend:'add',depthWrite:false})
}
export function createRig(lights){
  const root=new Node(), time={value:0}
  root.name='Moving stage fixtures'
  const quad=geometry(plane(2,2)),tube=geometry(rotateX(cylinder(1,1,24),Math.PI/2))
  const fixtureMetal=standard(lights,{color:'#353747',roughness:.37,metalness:.41})
  const back = translate(rotateX(cylinder(.165,.28,12,{top:.14}),Math.PI/2),0,0,-.19)
  const collar=translate(rotateX(cylinder(.176,.062,14),Math.PI/2),0,0,-.07)
  const frame=geometry([...back,...collar],true)
  const yoke=geometry([...translate(box(.036,.32,.10),-.20,.09,0),...translate(box(.036,.32,.10),.20,.09,0),...translate(box(.44,.058,.11),0,.24,0)],true)
  const rearHaze=createRearHaze(time)
  root.add(rearHaze.node)
  const units=mounts.map((mount,index)=>{
    const uniforms={uOrigin:{value:mount.position},uEnd:{value:mount.end},uDimmer:{value:0},uGel:{value:[1,1,1]},
      uSpread:{value:mount.spread},uKind:{value:mount.channel},uTime:time}
    const volume=new Node(tube,glowMaterial(beamVertex,beamFragment,uniforms,'back'))
    const glow=new Node(quad,glowMaterial(apertureVertex,apertureFragment,uniforms))
    volume.order=6; glow.order=10
    const head=new Node(frame,fixtureMetal)
    head.position=mount.position; head.quaternion=quat.create()
    const support=new Node(yoke,fixtureMetal)
    support.position=mount.position
    if(mount.channel===2)support.rotation[2]=Math.PI
    root.add(head,support,volume,glow)
    const pool=mount.end[1]===0?new Node(quad,glowMaterial(footprintVertex,footprintFragment,uniforms)):null
    if(pool){pool.order=1;root.add(pool)}
    let lamp=null
    if(mount.spot){
      lamp=new Node();lamp.name='Stage spot '+(index+1);lamp.position=mount.position
      lamp.light={kind:'spot',color:'#ffffff',intensity:0,target:mount.end,angle:13,penumbra:.51,distance:18,reach:18,decay:1.35}
      root.add(lamp)
    }
    return {mount,uniforms,head,lamp,volume,glow,pool}
  })
  let prev=null,hasAir=true
  function setLook(look=defaultLook,haze=true){
    const next=Array.isArray(look)?look:defaultLook
    if(prev===next && hasAir===haze)return
    prev=next;hasAir=haze
    rearHaze.node.visible=haze && next.some(channel=>channel.intensity>.002)
    for(let i=0;i<next.length && i<4;i++)rearHaze.gel(i,linear(next[i].color),next[i].intensity)
    for(const f of units){
      const {mount,uniforms,head,lamp,volume,glow,pool}=f
      const state=next[mount.channel]||defaultLook[mount.channel]
      const intensity=Math.max(0,Math.min(1,state.intensity))
      const gel=linear(state.color),end=targetOf(mount,state.angle)
      const relative=mount.channel===1?(mount.end[1]>0?.55:.90):mount.channel===3?.27:1
      uniforms.uEnd.value=end;uniforms.uDimmer.value=intensity*relative;uniforms.uGel.value=gel
      const direction=end.map((n,i)=>n-mount.position[i])
      quat.look(head.quaternion,direction)
      if(lamp){
        lamp.light.target=end;lamp.light.color=gel;lamp.light.intensity=intensity*(mount.channel===2?38:49)
        lamp.light.angle=Math.atan(mount.spread)*180/Math.PI+7
      }
      volume.visible=haze && intensity>.002
      glow.visible=intensity>.002
      if(pool)pool.visible=intensity>.002
    }
  }
  setLook(defaultLook)
  return {root,setLook,tick(dt){time.value=(time.value+dt)%4096},dispose(){
    rearHaze.dispose()
    for(const g of [quad,tube,yoke,frame])g.dispose()
  }}
}

// A bank of ground fog with persistent rolling curls. The native Volume adds
// small advected detail while the larger density field stays in the room.
function hash(x,y,z){
  const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453
  return v-Math.floor(v)
}
function cloudy(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const smooth=t=>t*t*(3-2*t),u=smooth(x-i),v=smooth(y-j),w=smooth(z-k)
  const mix=(a,b,t)=>a+(b-a)*t
  const layer=dz=>mix(mix(hash(i,j,k+dz),hash(i+1,j,k+dz),u),mix(hash(i,j+1,k+dz),hash(i+1,j+1,k+dz),u),v)
  return mix(layer(0),layer(1),w)
}
export function fogDensity(x,y,z){
  const a=cloudy(x*6.4,y*2.1,z*1.15)
  const b=cloudy(x*16.2+2*a,y*5.8+.8*a,z*2.8)
  const c=cloudy(x*35+b*2,y*10+a*2,z*4.7)
  const field=cloudy(x*8.4+1.5*a,y*4.7+b*.70,z*1.0)
  const weave=Math.pow(1-Math.abs(Math.sin(39*field+9*b+4.8*x)),2.5)
  const height=.094+.26*a*a+.095*b+.055*c+.038*weave
  const top=Math.max(0,Math.min(1,(height-y)*5.2))
  const banks=Math.max(0,Math.min(1,x*18,(1-x)*18,z*10,(1-z)*10))
  const curl=Math.max(0,(a*.47+b*.31+c*.22-.32)*2.55)
  const low=Math.exp(-y*13.5)*(.17+.28*b+.39*weave)
  return banks*(low+top*curl*curl*(.34+1.32*weave))
}
export function fogTint(look){
  const sample=Array.isArray(look)?look:defaultLook
  const fan=linear(sample[0].color),wash=linear(sample[2].color)
  return fan.map((v,i)=>1.12*v*sample[0].intensity+.77*wash[i]*sample[2].intensity)
}
