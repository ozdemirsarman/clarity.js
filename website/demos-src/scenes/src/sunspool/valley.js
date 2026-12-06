import {loadTexture} from '@clarity-js/gl'
import {finishX} from './route.js'
import {param,screen,bound} from '../exhibit/graphics.js'
import panorama from './valley.webp'

const frag=`
in vec2 uv;uniform sampler2D valley;uniform vec4 windowUV,weather;out vec4 pixel;
float srFeather(vec2 p,vec2 a,vec2 b,float width){
 vec2 d=b-a;float u=clamp(dot(p-a,d)/dot(d,d),0.,1.);
 return (1.-smoothstep(width*.28,width,length(p-a-u*d)))*(.36+.64*sin(u*3.14159));
}
void main(){
 vec2 p=windowUV.xy+(uv-.5)*windowUV.zw;
 float t=weather.x;
 // Warm rising air distorts only the far roofs and aqueduct below the horizon.
 float mirage=smoothstep(.49,.58,p.y)*(1.-smoothstep(.74,.91,p.y));
 vec2 sampleAt=p+vec2(.00052*sin(p.y*165.+t*1.9),.00043*sin(p.x*79.-t*1.15))*mirage;
 vec3 color=texture(valley,clamp(sampleAt,0.,1.)).rgb;
 for(int j=0;j<7;j++){
  float k=float(j),phase=fract(t*.0095+k*.141+.08);
  vec2 bird=vec2(phase,.22+.059*sin(k*1.54+t*.19)+.013*cos(phase*12.));
  vec2 q=(p-bird)*vec2(2.50,1.);float size=.0046+.003*fract(k*.676);
  q/=size;float wing=.26+.59*sin(t*(3.7+.11*k)+k*2.6);
  float left=srFeather(q,vec2(0.,.09),vec2(-.65,-wing),.115);
  float tip=srFeather(q,vec2(-.65,-wing),vec2(-1.15,-wing+.10),.092);
  float right=srFeather(q,vec2(0.,.09),vec2(.78,-wing*.66),.114);
  color=mix(color,vec3(.20,.14,.23),max(left,max(tip,right))*.67);
 }
 // The last signal arrives at the distant observatory and kindles its windows.
 float signal=weather.y;
 vec2 lamp=(p-vec2(.795,.111))*vec2(2.50,1.);
 float glint=exp(-length(lamp)*100.)+.45*exp(-abs(lamp.y)*1300.-abs(lamp.x)*34.);
 color+=vec3(1.,.72,.265)*glint*signal;
 for(int j=0;j<6;j++){
  float k=float(j);vec2 pin=vec2(.615+.049*k,.559-.049*k+.023*sin(k*4.2));
  float fire=exp(-length((p-pin)*vec2(2.50,1.))*615.);
  color+=vec3(.76,.50,.12)*fire*smoothstep(k*.11,k*.11+.21,signal);
 }
 pixel=vec4(color,1.);
}
`
export function createValley(){
 const valley=param(null),windowUV=param([.39,.5,.77,.9]),weather=param([0,0,0,0])
 const layer=screen('Sunspool • the painted valley and distant swifts',frag,{valley,windowUV,weather})
 let disposed=false
 const ready=loadTexture(panorama,{srgb:false,wrap:'clamp',filter:'linear',anisotropy:2}).then(texture=>{if(disposed)texture.dispose();else valley.value=texture})
 return {root:layer.node,ready,update(s){
  const ratio=s.aspect/2.5006,spanY=Math.min(.98,1/ratio)*(.86+.08*s.wide-.07*s.close),spanX=ratio*spanY
  const progress=bound(s.x/finishX,0,1),pan=.28+.42*progress+.026*s.wide+.012*s.close
  const cx=bound(pan,spanX/2,1-spanX/2),cy=bound(.54+.018*s.wide-.015*s.baseY,spanY/2,1-spanY/2)
  windowUV.value=[cx,cy,spanX,spanY];weather.value=[s.time,Math.min(1,s.finishAge*.72),s.lit,0]
 },dispose(){disposed=true;valley.value?.dispose();layer.dispose()}}
}
