import {Node,lensPass,makeVolume} from '@clarity-js/gl'
import {createCar} from './car.js'
import {createFacade} from './facade.js'
import {createStreet} from './street.js'
import {gameScreen} from './cabinet.js'
import {lampRain} from './lamplight.js'
import {clouds} from './cloudbank.js'
import {openNight} from './night.js'

const camera={fov:21,near:.045,far:160,position:[-7.5,6.8,13.8],lookAt:[0,1.25,-.2]}
const frames={
 street:[.44,.27,19.4,24.0,.80,1.30,.25],
 coupe:[-.78,.285,10.12,22.6,.40,.66,1.61],
 skyline:[-.47,-.235,19.0,48.6,1.0,5.37,-.40],
 cabinet:[-.018,.283,1.53,29.4,1.31,1.48,-2.255],
}
function stipple(){
 const frag=`
 in vec2 vUv;uniform sampler2D tColor;uniform vec2 uPixel,uGrid;out vec4 result;
 void main(){
  vec2 cells=uGrid;vec2 id=floor(vUv*cells);vec2 uv=(id+.5)/cells;
  vec3 c=texture(tColor,uv).rgb;
  float seed=fract(sin(dot(mod(id,vec2(197.,193.)),vec2(37.17,91.03)))*11953.231);
  float check=mod(id.x+2.*id.y,4.)*.25-.375;
  float l=dot(c,vec3(.26,.57,.17));
  float ink=(seed-.5)*(.016+.014*smoothstep(.1,.52,l))+check*.012;
  vec3 printed=floor(clamp(c+ink,0.,1.)*82.+.5)/82.;
  result=vec4(mix(c,printed,.80),1.);
 }`
 const grid={value:[720,560]}
 return lensPass(frag,{stage:'screen',uniforms:{uGrid:grid},update(f){const cells=Math.min(590,Math.max(360,f.height/f.pixelRatio*.85));grid.value=[Math.round(cells*f.width/f.height),cells]}})
}
function mist(){
 const data=makeVolume([20,32,20],(x,y,z)=>{
  const dy=1-y,r=.055+.47*Math.pow(dy,.80)
  const d=((x-.5)**2+(z-.5)**2)/(r*r)
  const base=Math.min(1,Math.max(0,(y-.08)/.71))
  return Math.exp(-4.5*d)*base*base*(3-2*base)*Math.min(1,(1-y)*28)*(.73+.12*Math.sin(13*x+17*y-5*z)+.12*Math.cos(9*z-5*y))*(.55+y*.45)
 })
 const beams=[{id:0,name:'Streetlight in precipitation'},{id:1,name:'Near coupe headlight'},{id:2,name:'Far coupe headlight'}]
 return {data,beams,density:2.9,steps:25,sunSteps:0,
  settings(p={}){
   const wet=(p.rain||0)+.8*(p.sleet||0)+.6*(p.snow||0)
   const settings=[{position:[3.65,.06,-.20],rotation:[-.045,0,0],offset:[-1.34,0,-1.34],scale:[2.68,4.93,2.68],color:[1.8,.89,.36],opacity:.13+.50*wet}]
   for(const z of [1.095,2.265])settings.push({position:[-1.61,.54,z],rotation:[0,0,-1.50],offset:[-.44,-3.6,-.44],scale:[.88,3.6,.88],color:[1.34,1.07,.69],opacity:p.lights*(.08+.21*wet)||0})
   return settings
  }}

}
export function sculpt(){
 const root=new Node(),car=createCar(),facade=createFacade(),street=createStreet(),crt=gameScreen(),sky=clouds(),drops=lampRain(),initial=openNight()
 car.root.position=[.65,.011,1.68];root.add(sky.root,street.root,facade.root,car.root,crt.root,drops.root)
 let oldView,start,current,at=0
 return {root,camera,volume:mist(),
 lighting:{background:'#0f101c',sky:'#8d80ae',ground:'#2d2638',sun:'#b6c8d5',position:[-5,8,3],ambient:.55,intensity:.95},
 lens:{passes:[stipple()],threshold:.89,knee:.45,bloom:.19,exposure:.99,levels:4,samples:1,vignette:.065,grain:0},
 update(p,clock,aspect,cam){
  p=p?.mode?p:initial
  car.update(p);facade.update(p);crt.update(p);drops.update(p)
  if(!cam){street.update(p);return}
  const view=p.view,goal=frames[view]||frames.street
  if(view!==oldView){start=current;oldView=view;at=p.time}
  const k=start&&!p.soft&&!p.paused?Math.min(1,(p.time-at)/.8):1,e=k*k*(3-2*k)
  current=k<1?goal.map((n,i)=>start[i]+(n-start[i])*e):goal
  const [yaw,tilt,distance,fov,x,y,z]=current
  const sway=p.soft||view==='cabinet'?0:.068*Math.sin(p.time*.105)-.021*Math.cos(p.time*.137)
  const az=yaw+(view==='cabinet'?.19:1)*p.orbit+sway
  const fit=Math.max(1,(view==='cabinet'?.83:view==='coupe'?1.10:1.17)/Math.max(.28,aspect))
  const d=distance*(view==='skyline'?Math.min(1.23,fit):fit)*Math.exp((.5-p.zoom)*(view==='cabinet'?.31:.72))
  const eyeY=Math.max(.95,y+d*Math.sin(tilt))
  cam.perspective(fov,aspect,.045,160);cam.place([x+Math.sin(az)*d*Math.cos(tilt),eyeY,z+Math.cos(az)*d*Math.cos(tilt)],[x,y,z])
  street.update(p,cam);sky.update(p,cam,aspect)
 },dispose(){car.dispose();facade.dispose();street.dispose();crt.dispose();sky.dispose();drops.dispose()}}
}
