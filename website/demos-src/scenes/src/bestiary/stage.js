import {Node} from '@clarity-js/gl'
import {createSpecimen} from './specimens.js'
import {screen,param,view} from '../exhibit/graphics.js'
export function createStage(){
 const root=new Node(),light=param([0,0,0,0])
 const backdrop=screen('Diffusion paper and specimen umbra',`
  in vec2 uv;uniform vec4 light;out vec4 pixel;
  void main(){vec2 q=(uv-vec2(.48,.44))*vec2(light.y,1.);
   vec3 hi=mix(vec3(.80,.80,.77),vec3(.71,.78,.83),step(.5,light.x));
   vec3 lo=mix(vec3(.46,.485,.48),vec3(.30,.38,.41),step(1.5,light.x));
   vec3 c=mix(lo,hi,exp(-dot(q,q)*1.05));vec2 sh=(uv-vec2(.50,.72))*vec2(5.,18.);
   c-=.083*exp(-dot(sh,sh))*light.z;float grain=fract(sin(dot(floor(uv*1291.),vec2(12.7,61.1)))*4375.);
   pixel=vec4(c+(.5-grain)*.009,1.);}
 `,{light})
 root.add(backdrop.node);let body=null,last='',seed=0
 return {root,ready:Promise.resolve(),update(s,api){
  const key=s.preset+'-'+s.action
  if(key!==last){seed=37+s.action*197;const next=createSpecimen(s.preset,seed);if(body){root.remove(body.root);body.dispose()}body=next;root.add(body.root);last=key}
  const fit=Math.max(1,1.39/s.aspect),dist=4.37*fit/s.zoom
  const a=s.yaw*2.75+(s.soft?0:.23*Math.sin(s.time*.16)),p=s.pitch*.64+.10
  view(api,s.aspect,39,[dist*Math.sin(a)*Math.cos(p),dist*Math.sin(p),dist*Math.cos(a)*Math.cos(p)],[0,0,0])
  body.root.rotation=[.075*Math.sin(s.time*.25)*s.level,.05*Math.sin(s.time*.31),-.045+.03*Math.cos(s.time*.17)]
  body.update({time:s.time,activity:s.level*1.95});light.value=[s.preset,s.aspect,s.zoom,0]
  return (s.tr?'Numune ':'Specimen ')+String(seed).padStart(3,'0')
 },dispose(){body?.dispose();backdrop.dispose()}}
}
