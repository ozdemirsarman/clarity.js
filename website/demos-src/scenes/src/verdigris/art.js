import {Node,Geometry,material} from '@clarity-js/gl'
import {makeShell} from './shell.js'
import {createMetal} from './metal.js'
const camera={fov:32,near:.05,far:64,position:[1.2,1.2,5.8],lookAt:[0,.05,0]}
const backgroundV=`
in vec3 position;out vec2 xy;
void main(){xy=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`
const backgroundF=`
in vec2 xy;uniform vec4 uStudio;out vec4 col;
void main(){vec2 p=xy;
 float pool=exp(-dot(p-vec2(-.28,.43),p-vec2(-.28,.43))*.52);
 vec3 c=mix(vec3(.350,.274,.224),vec3(1.02,.892,.714),pool);
 c+=vec3(.085,.079,.067)*exp(-7.*pow(p.y+.36,2.));
 col=vec4(c,1.);}`
const floorV=`
in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 plane;
void main(){plane=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
const floorF=`
in vec3 plane;uniform vec4 uStudio;out vec4 col;
void main(){
 vec2 p=plane.xz;
 float angle=uStudio.x;vec2 castOffset=vec2(-cos(angle)*.46,-sin(angle)*.48-.18);
 vec2 s=p-castOffset;
 float shadow=.39*exp(-dot(s*vec2(1.,1.68),s*vec2(1.,1.68))*.86);
 shadow+=.46*exp(-p.x*p.x*2.3-p.y*p.y*21.);
 col=vec4(vec3(.122,.094,.072),shadow*.90);}`
export function studio(shell,surface){
 return function sculpt(){
  const root=new Node(),metal=createMetal(surface.texture),look={value:[-.48,0,0,0]}
  const sky=new Geometry({attributes:{position:{data:[-1,-1,0,3,-1,0,-1,3,0]}}})
  const floor=new Geometry({attributes:{position:{data:[-52,-1.25,-52,52,-1.25,-52,52,-1.25,52,-52,-1.25,-52,52,-1.25,52,-52,-1.25,52]}}})
  const node=new Node(shell.geometry,metal.material),bg=new Node(sky,material({vertex:backgroundV,fragment:backgroundF,uniforms:{uStudio:look},depthWrite:false,cull:'none'}))
  const ground=new Node(floor,material({vertex:floorV,fragment:floorF,uniforms:{uStudio:look},cull:'none',blend:'alpha',depthWrite:false}))
  bg.cull=false;ground.cull=false;node.cull=false
  root.add(bg);root.add(ground);root.add(node)
  function update(p,t,aspect,cam){
   metal.update(p);look.value=[p.light??-.48,0,0,0]
   if(!cam)return
   const zoom=p.zoom??.4,orbit=p.orbit??.22,tilt=p.tilt??.11
   const dist=(7.23-2.55*zoom)*Math.max(1,1.47/Math.max(.46,aspect)),elev=.08+.50*tilt
   const side=aspect>1.2?.115*dist:0,h=dist*Math.cos(elev),cx=-side*Math.cos(orbit),cz=side*Math.sin(orbit)
   cam.perspective(camera.fov,aspect,camera.near,camera.far)
   cam.place([cx+Math.sin(orbit)*h,.03+dist*Math.sin(elev),cz+Math.cos(orbit)*h],[cx,.03,cz])
  }
  return {root,camera,lighting:{background:'#b6a99b'},lens:{bloom:.04,threshold:1.25,exposure:1,levels:3},update,dispose(){sky.dispose();floor.dispose();shell.geometry.dispose()}}
 }
}
export {makeShell}
