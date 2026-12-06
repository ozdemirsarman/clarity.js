import {Node,loadTexture} from '@clarity-js/gl'
import {param,screen,bound,view} from './graphics.js'
export function picture(url,ratio,name,fragment,extra={},pixel=false){
 const root=new Node(),plate=param(null),frame=param([.5,.5,1,1]),clock=param([0,0,0,0]),viewpoint=param([0,0,0,0])
 const uniforms={plate,frame,clock,viewpoint,...extra}
 const shader=screen(name,fragment,uniforms)
 root.add(shader.node)
 let dead=false
 const ready=loadTexture(url,{srgb:false,wrap:'clamp',filter:pixel?'nearest':'linear',anisotropy:pixel?1:4}).then(tex=>{if(dead)tex.dispose();else plate.value=tex})
 function update(s,api,focus=[.5,.49]){
  const r=s.aspect/ratio,scale=Math.max(1,s.zoom*1.04),sx=Math.min(1,r)/scale,sy=Math.min(1,1/r)/scale
  const cx=bound(focus[0]+s.yaw*.25,sx/2,1-sx/2),cy=bound(focus[1]-s.pitch*.13,sy/2,1-sy/2)
  frame.value=[cx,cy,sx,sy];clock.value=[s.time,s.level,s.preset,s.action];viewpoint.value=[s.yaw,s.pitch,s.aspect,s.soft?0:1]
  view(api,s.aspect,44,[0,0,4],[0,0,0])
 }
 function at(x,y){const [cx,cy,sx,sy]=frame.value;return [cx+(x-.5)*sx,cy+(y-.5)*sy]}
 return {root,ready,update,at,frame,clock,viewpoint,dispose(){dead=true;plate.value?.dispose();shader.dispose()}}
}
export const pictureHeader=`
in vec2 uv;uniform sampler2D plate;uniform vec4 frame,clock,viewpoint;out vec4 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 photoUv(){return frame.xy+(uv-.5)*frame.zw;}
float oval(vec2 p,vec2 center,vec2 axes){vec2 q=(p-center)/axes;return dot(q,q);}
float lineDist(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),.000001),0.,1.));}
`
