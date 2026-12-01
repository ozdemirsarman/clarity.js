import { Geometry, LIGHTS, Node, material } from '@clarity-js/gl'
import { cityGeometry } from './harbour-city.js'
import { createEveningSky, createWater } from './harbour-water.js'

// A small flock is batched. Each bird banks round its own loop and its outer wing
// folds further than the shoulder; the tips are darker than the silver underside.
function gulls(lights,uniforms) {
  const positions=[], flight=[], pigments=[]
  function triangle(a,b,c,bird,tone){
    for(const p of [a,b,c]){
      positions.push(...p)
      flight.push(...bird)
      pigments.push(tone)
    }
  }
  for(let i=0;i<8;i++){
    const bird=[i,((i*17)%13)*.39,((i*11)%7)*.19]
    const head=[.25,.025,0], belly=[-.22,0,0]
    triangle(head,[-.09,0,-.067],belly,bird,.55)
    triangle(head,belly,[-.09,0,.067],bird,.55)
    for(const sign of [-1,1]){
      const shoulder=[.006,0,sign*.045], elbow=[.066,.072,sign*.39]
      const inner=[-.105,.050,sign*.42],tip=[-.16,.096,sign*.73]
      triangle(shoulder,elbow,inner,bird,.70)
      triangle(shoulder,inner,belly,bird,.57)
      triangle(elbow,tip,inner,bird,.31)
      triangle(belly,[-.36,.035,sign*.11],[-.13,.01,sign*.036],bird,.41)
    }
  }
  const geo=new Geometry({attributes:{
    position:{data:new Float32Array(positions)}, flight:{data:new Float32Array(flight)},
    pigment:{data:new Float32Array(pigments),size:1},
  }})
  const mat=material({
    uniforms:{...lights.uniforms,...uniforms},cull:'none',
    vertex: /* glsl */ `
in vec3 position,flight; in float pigment; out float vTone,vDepth;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uHarbourTime;
void main(){
 float i=flight.x,t=uHarbourTime,ang=t*(.048+.002*i)+i*.71;
 vec3 p=position*(.74+.12*flight.z);
 p.y+=sin(t*(3.1+.19*i)+i*2.)*pow(abs(p.z),1.39)*.39;
 float heading=atan(-sin(ang)*2.3,cos(ang)*3.);
 vec2 local=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*p.xz;
 vec3 center=vec3(-12.+i*2.1+sin(ang)*9.,5.95+flight.y*.52+sin(ang*.86)*.37,-13.+flight.z+cos(ang)*6.);
 vec4 v=viewMatrix*modelMatrix*vec4(center+vec3(local.x,p.y,local.y),1.);
 vDepth=-v.z; vTone=pigment;gl_Position=projectionMatrix*v;
}`,
    fragment: /* glsl */ `
in float vTone,vDepth;out vec4 o;
${LIGHTS}
void main(){o=vec4(finish(vec3(.92,.88,.77)*vTone,vDepth),1.);}`,
  })
  const node=new Node(geo,mat)
  node.cull=false
  return node
}

export function createHarbour(lights, options = {}) {
  const root=new Node()
  const uniforms={uHarbourTime:{value:0},uShip:{value:[0,0,0,0]}}
  const sky=createEveningSky(lights,uniforms)
  const water=createWater(lights,uniforms)
  const city=cityGeometry(lights,options)
  const birds=gulls(lights,uniforms)
  root.add(sky,water,city,birds)
  return {
    root,
    update(dt,time,ship){
      uniforms.uHarbourTime.value=time
      const u=uniforms.uShip.value
      u[0]=ship.x;u[1]=ship.z;u[2]=ship.heading;u[3]=ship.speed
    },
    dispose(){
      for(const node of [sky,water,city,birds])node.geometry.dispose()
    },
  }
}
