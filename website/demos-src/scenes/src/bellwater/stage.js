import {Geometry,Node,loadTexture,material} from '@clarity-js/gl'
import {architecture,footbridge,bascule,ferry,parcel} from './architecture.js'
import glassURL from './glasshouses.webp'

const u=value=>({value}),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
const routeX=10.4,routeZ=6.6,radius=2.0
const horizontal=2*(routeX-radius),vertical=2*(routeZ-radius),turn=Math.PI*radius*.5
const perimeter=2*(horizontal+vertical)+4*turn
const docks=[{name:['Fern House','Eğrelti Evi'],coordinate:horizontal/2+3,station:[3,.65,4.32]},
 {name:['Orchid Pier','Orkide İskelesi'],coordinate:horizontal+2*turn+vertical+(horizontal/2-4.2),station:[4.2,.65,-8.91]},
 {name:['Seed Loft','Tohum Ambarı'],coordinate:2*horizontal+3*turn+vertical+(vertical/2+.35),station:[-12.62,.65,.35]}]
function along(value){
 let d=((value%perimeter)+perimeter)%perimeter
 const X=routeX-radius,Z=routeZ-radius
 const arc=(cx,cz,a)=>[cx+radius*Math.cos(a),cz+radius*Math.sin(a),Math.sin(a),-Math.cos(a)]
 if(d<horizontal)return [-X+d,routeZ,1,0];d-=horizontal
 if(d<turn)return arc(X,Z,Math.PI/2-d/radius);d-=turn
 if(d<vertical)return [routeX,Z-d,0,-1];d-=vertical
 if(d<turn)return arc(X,-Z,-d/radius);d-=turn
 if(d<horizontal)return [X-d,-routeZ,-1,0];d-=horizontal
 if(d<turn)return arc(-X,-Z,-Math.PI/2-d/radius);d-=turn
 if(d<vertical)return [-routeX,-Z+d,0,1];d-=vertical
 return arc(-X,Z,-Math.PI-d/radius)
}
const coords=`
float hash21(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float grain(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1.,0)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);}
float footprint(vec2 p,vec2 center,vec2 ext){return length(max(abs(p-center)-ext,0.));}
float pool(vec3 p,vec3 lamp){vec3 d=p-lamp;return 1./(1.+dot(d,d)*.60);}
vec3 dockLight(vec3 p){return vec3(pool(p,vec3(3.,2.2,3.48)),pool(p,vec3(4.2,2.2,-9.8)),pool(p,vec3(-13.6,2.0,.35)));}
`
const townVertex=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 tide;uniform float mirror;
out vec3 wp,n,c;out vec4 properties;out vec3 local;
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;
wp=w;n=normalize(mat3(modelMatrix)*normal);c=paint;properties=spec;local=position;
if(mirror>.5){w.y=-w.y;float deep=max(0.,-w.y);w.x+=sin(w.z*7.8+tide.x*1.51)*.036*deep;w.z+=sin(w.x*4.65-tide.x*.99)*.058*deep;}
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
`
const townFragment=`
in vec3 wp,n,c,local;in vec4 properties;uniform sampler2D glassMap;
uniform vec4 tide,delivered;uniform vec3 cameraPosition;uniform float mirror;
out vec4 pixel;`+coords+`
void main(){
 if(mirror>.5&&wp.y<.015)discard;
 vec3 N=normalize(n),sun=normalize(vec3(-.6,.82,.34)),eye=normalize(cameraPosition-wp);
 float kind=properties.x,key=max(0.,dot(N,sun)),top=max(0.,N.y),fres=pow(1.-abs(dot(N,eye)),2.3);
 float d=length(cameraPosition-wp),baseLight=.20+.27*top+.24*key;
 vec3 nearDock=dockLight(wp),interior=vec3(1.04,.60,.23);
 float pools=pool(wp,vec3(4.66,2.78,3.36))+pool(wp,vec3(-2.69,2.78,3.36))+pool(wp,vec3(6.78,2.78,-2.68))+pool(wp,vec3(-6.82,2.78,2.82))+pool(wp,vec3(-1.85,2.78,-9.8))+pool(wp,vec3(6.24,2.78,-9.75))+pool(wp,vec3(-13.67,2.78,1.94))+pool(wp,vec3(-2.4,2.78,9.92));
 vec3 newLight=vec3(.28,.69,.38)*nearDock.x*delivered.x+vec3(.89,.31,.59)*nearDock.y*delivered.y+vec3(.77,.50,.21)*nearDock.z*delivered.z;
 vec3 light=vec3(.72,.84,1.12)*baseLight+interior*pools*1.57+newLight*1.26;
 vec3 col=c*light;
 vec2 vertical=abs(N.z)>abs(N.x)?wp.xy:wp.zy;
 if(kind<3.5){
  bool paving=kind>2.5,brick=kind>1.5&&!paving;
  vec2 q=(paving?wp.xz:vertical)/(paving?vec2(.67,.37):brick?vec2(.44,.175):vec2(.97,.42));
  float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 id=floor(q),f=fract(q);
  vec2 edge=min(f,1.-f);float joint=smoothstep(.02,.07,min(edge.x,edge.y));float stone=hash21(id+vec2(12.14,38.6));
  float grainy=grain(wp.xz*44.+wp.y*24.51);vec3 base=c;
  if(brick)base*=mix(vec3(.81,.72,.65),vec3(1.27,1.14,1.08),stone);
  else base*=.83+.28*stone;
  base=mix(base*.59+vec3(.031,.034,.037),base,joint)*(.92+.12*grainy);
  col=base*light;
  if(paving){
   float e1=footprint(wp.xz,vec2(.4,.56),vec2(3.12,1.55)),e2=footprint(wp.xz,vec2(4.25,.36),vec2(1.95,1.22));
   float e3=footprint(wp.xz,vec2(-4.42,-.26),vec2(1.59,1.64)),e4=footprint(wp.xz,vec2(4.18,-12.4),vec2(3.40,2.05));
   float e5=footprint(wp.xz,vec2(-15.85,.13),vec2(1.91,2.96));
   float occ=.45+.55*smoothstep(.015,1.18,min(min(e1,e2),min(min(e3,e4),e5)));
   float wet=.22+.64*smoothstep(.39,.77,grain(wp.xz*.95)+.09*grain(wp.xz*9.3));
   col*=mix(vec3(.43,.54,.67),vec3(.78,.80,.84),.22+pools*.17)*occ;
   col+=wet*(vec3(.040,.083,.11)*fres+interior*pow(max(.0,pools-.23),1.74)*.51+newLight*.31)*(joint*.6+.4);
  }
  if(!paving&&wp.y<1.)col*=mix(vec3(.36,.47,.43),vec3(1.),smoothstep(-.11,.96,wp.y));
 }else if(kind<4.5){
  float fibers=.77+.19*grain(local.xz*vec2(39.,3.5)+local.y*7.)+.08*sin(local.x*75.+grain(local.zy*4.)*11.);
  col=c*light*fibers+vec3(.045,.023,.012)*fres;
 }else if(kind<6.5){
  col=c*light*(.86+.21*grain(wp.xz*11.+wp.y*2.));float gl=pow(max(0.,dot(N,normalize(sun+eye))),23.);
  col+=vec3(.19,.29,.28)*fres*.51+vec3(.61,.45,.27)*gl;
 }else if(kind<8.5){col=c*(light+vec3(.07,.15,.08)*key)+fres*.035;}
 else if(kind<9.5){vec2 xy=abs(N.y)>.25?wp.xz:vertical;vec3 patina=texture(glassMap,vec2(.504)+.49*fract(xy*.31)).rgb;
  col=patina*vec3(.71,.91,.98)*(.64+.31*key)+c*.11+fres*.061+interior*pools*.11;
 }else if(kind<12.5){
  float id=floor(kind-9.5);vec2 uv=clamp(vec2(fract(properties.z-.0001),properties.w),vec2(.01),vec2(.99));
  vec2 at=id<.5?vec2(0.):id<1.5?vec2(.5,0.):vec2(0.,.5);
  vec3 tex=texture(glassMap,at+.5*uv).rgb;
  float open=id<.5?delivered.x:id<1.5?delivered.y:delivered.z;
  float sw=.91+.035*sin(tide.x*1.03+wp.x)+.021*sin(tide.x*3.3-wp.z*.54);
  col=(tex*vec3(.97,1.11,1.04)*(.99+open*.22)*sw+tex*tex*(.49+open*.35))*(.91+.14*key);
  float sheen=.045+.13*fres;col=mix(col,vec3(.25,.40,.43)+light*.10,sheen);
 }else if(kind>13.5&&kind<14.5){col=vec3(1.,.69,.34)*(.94+.06*sin(tide.x*2.4+wp.z));}
 if(mirror>.5){col=col*vec3(.48,.61,.67)+vec3(.006,.030,.037);}
 col=mix(col,vec3(.086,.131,.179),min(.68,max(0.,d-11.)*.013));
 pixel=vec4(clamp(col,0.,1.),1.);
}`
const waterVertex=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix;out vec3 wp;
void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`
const waterFragment=`
in vec3 wp;uniform vec3 cameraPosition;uniform vec4 tide,craft,delivered;out vec4 pixel;`+coords+`
float flame(vec2 p,vec2 source,float t){vec2 d=p-source,cam=normalize(cameraPosition.xz-source);
 float f=dot(d,cam),s=abs(d.x*cam.y-d.y*cam.x);return exp(-s*s/(.17+.14*max(f,0.))-.29*abs(f)) *smoothstep(-.90,.20,f);}
void main(){
 vec2 p=wp.xz;float t=tide.x;
 float w=sin(p.y*13.+p.x*2.4-t*1.25+1.7*grain(p*.47)),v=sin(p.x*4.2-p.y*9.1+t*1.52+2.0*grain(p*.29));
 float water=.37+.24*w+.19*v+.14*sin(p.y*24.-p.x*3.3+t*2.21);
 float sparkling=smoothstep(.44,.89,water),l=flame(p,vec2(4.66,3.36),t)+flame(p,vec2(-2.69,3.36),t)+flame(p,vec2(6.78,-2.68),t)+flame(p,vec2(-6.82,2.82),t)+flame(p,vec2(6.24,-9.75),t)+flame(p,vec2(-13.67,1.94),t)+flame(p,vec2(-2.4,9.92),t)+flame(p,craft.xy,t)*.72;
 vec2 keel=p-craft.xy;vec2 dir=craft.zw;
 float ahead=dot(keel,dir),side=dot(keel,vec2(-dir.y,dir.x));float aft=max(-ahead,0.);
 float wake=exp(-8.*pow(abs(side)-.19*aft-.24,2.)-.45*aft)*(1.-smoothstep(-.4,.3,ahead))*tide.z;
 float crest=smoothstep(.43,.92,sin(aft*11.-t*4.0+side*3.4))*.77+.23;
 vec3 c=vec3(.009,.105,.126)+vec3(.015,.067,.068)*(water+.3*grain(p*.31));
 c+=vec3(.75,.35,.10)*l*(.13+.68*sparkling);
 c+=vec3(.18,.35,.30)*wake*crest+vec3(.053,.086,.076)*sparkling;
 float clear=.39+.14*(1.-water)+.12*wake;
 pixel=vec4(c,clear);
}`
const glowVertex=`
in vec2 position;in vec4 lamp;in vec3 tint;uniform mat4 viewMatrix,projectionMatrix;out vec2 p;out vec3 col;
void main(){vec3 eye=(viewMatrix*vec4(lamp.xyz,1.)).xyz;eye.xy+=position*lamp.w;
gl_Position=projectionMatrix*vec4(eye,1.);p=position;col=tint;}`
const glowFragment=`
in vec2 p;in vec3 col;out vec4 pixel;void main(){float r=dot(p,p);if(r>=1.)discard;
pixel=vec4(col*(.16*exp(-r*5.)+.19*exp(-r*23.))*(1.-smoothstep(.49,1.,r)),0.);}`
function glows(lights){
 const one=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]
 const lamps=new Float32Array(lights.length*4),cols=new Float32Array(lights.length*3)
 lights.forEach((p,i)=>{lamps.set(p.slice(0,4),4*i);cols.set(p.slice(4,7),3*i)})
 const geom=new Geometry({instances:lights.length,attributes:{position:{size:2,data:one},lamp:{size:4,data:lamps,instanced:true},tint:{size:3,data:cols,instanced:true}}})
 const node=new Node(geom,material({vertex:glowVertex,fragment:glowFragment,uniforms:{},blend:'add',depthWrite:false,cull:'none'}))
 node.cull=false;node.order=20;node.name='Amber gas-lamp halos'
 return {node,geom}
}
const markerVertex=`
in vec2 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 xy;void main(){xy=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position.x,0.,position.y,1.);}`
const markerFragment=`
in vec2 xy;uniform vec4 tide;out vec4 pixel;void main(){float r=length(xy);float ring=1.-smoothstep(.017,.046,abs(r-.64));float r2=.32+.50*fract(tide.x*.43);float pulse=1.-smoothstep(.01,.035,abs(r-r2));vec3 c=mix(vec3(1.,.58,.20),vec3(.71,.95,.65),.5+.5*cos(tide.x*.85));pixel=vec4(c*(ring*.35+pulse*.18*(1.-fract(tide.x*.43))),0.);}`
function makeMarker(tide){
 const geom=new Geometry({attributes:{position:{size:2,data:[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]}}})
 const node=new Node(geom,material({vertex:markerVertex,fragment:markerFragment,uniforms:{tide},blend:'add',depthWrite:false,cull:'none'}));node.cull=false;node.order=12;node.name='Harbour lantern mooring signal'
 return {geom,node}
}

export function createStage(){
 const root=new Node(),tide=u([0,.7,0,0]),craft=u([0,0,1,0]),ledger=u([0,0,0,0]),atlas=u(null)
 const scene=architecture(),bridge=footbridge(),left=bascule(1),right=bascule(-1),hull=ferry(),letter=parcel()
 const all=[scene.geometry,bridge,left,right,hull,letter]
 const street=material({vertex:townVertex,fragment:townFragment,uniforms:{tide,delivered:ledger,glassMap:atlas,mirror:u(0)},cull:'none'})
 const reflected=material({vertex:townVertex,fragment:townFragment,uniforms:{tide,delivered:ledger,glassMap:atlas,mirror:u(1)},cull:'none'})
 const pairs=all.map((geom,i)=>{
  const object=new Node(geom,street),mirror=new Node(geom,reflected),group=new Node()
  object.cull=false;mirror.cull=false;mirror.order=-8;object.order=0;object.name=['Glasshouse district','Orchid footbridge','Copper bascule west','Copper bascule east','Copper lantern ferry','Illuminated parcel in transit'][i]
  group.add(mirror,object);root.add(group);return group
 })
 pairs[5].visible=false
 pairs[2].position=[7.40,.96,-.55];pairs[3].position=[13.08,.96,-.55]
 const floor=new Geometry({attributes:{position:{size:3,data:[-75,-.018,-75,75,-.018,-75,75,-.018,75,-75,-.018,-75,75,-.018,75,-75,-.018,75]}}})
 const water=new Node(floor,material({vertex:waterVertex,fragment:waterFragment,uniforms:{tide,craft,delivered:ledger},blend:'alpha',depthWrite:false,cull:'none'}));water.name='Tidal canal with moving specular wakes';water.cull=false;water.order=9;root.add(water)
 const lamps=glows(scene.glows),mark=makeMarker(tide);root.add(lamps.node,mark.node)
 let closed=false
 const free=tex=>{tex?.dispose();tex?.data?.close?.()}
 const ready=loadTexture(glassURL,{srgb:false,wrap:'clamp',anisotropy:4}).then(tex=>{if(closed)free(tex);else atlas.value=tex})
 let distance=2.8,action=0,goal=-1,port=0,arrived=-1,bits=0,speed=0,open=0,at=0
 let viewX=-5.,viewZ=5.,first=true
 return {root,ready,update(s,api){
  const t=s.time??0,dt=Math.min(.12,Math.max(0,s.dt??0)),level=s.level??.7,chosen=clamp(s.preset|0,0,2),tr=!!s.tr
  if(s.action!==action&&s.action!=null){
   action=s.action
   if(bits===7)bits=0
   if(!(bits&(1<<chosen))){
    port=chosen
    let remain=(docks[port].coordinate-distance%perimeter+perimeter)%perimeter
    if(remain<.12||remain>perimeter-.12)remain=0
    goal=distance+remain;arrived=-1
   }
  }
  if(goal>=0){
   const remain=goal-distance,cruise=1.55+4.7*level
   speed=Math.min(cruise,speed+dt*(2.2+level),Math.sqrt(Math.max(.004,5.4*remain)))
   distance=Math.min(goal,distance+speed*dt)
   if(goal-distance<.025){distance=goal;goal=-1;bits|=1<<port;arrived=port;speed=0;at=t}
  }else speed=0
  const [x,z,dx,dz]=along(distance),bob=.022*Math.sin(t*1.42+distance*.19)+.007*Math.sin(t*2.4-distance*.36)
  pairs[4].position=[x,.042+bob,z];pairs[4].rotation=[.012*Math.cos(t*1.2),Math.atan2(-dx,-dz),.014*Math.sin(t*.9)]
  const bridgeRange=Math.hypot(x-10.4,z+.55),lift=1.-clamp((bridgeRange-3.32)/2.38,0,1)
  open+= (lift-open)*(1.-Math.exp(-dt*3.1));pairs[2].rotation=[0,0,open*1.20];pairs[3].rotation=[0,0,-open*1.20]
  tide.value=[t,level,speed/5.4,chosen];craft.value=[x,z,dx,dz]
  ledger.value=[bits&1?1:0,bits&2?1:0,bits&4?1:0,0]
  const buoy=docks[chosen].station;mark.node.position=[buoy[0],.02,buoy[2]+(chosen===0?.98:chosen===1?-.90:0)]
  let flight=arrived>=0?t-at:9
  if(flight<2.0){
   const f=clamp(flight/1.55,0,1),ease=f*f*(3.-2.*f),berth=docks[arrived].station
   pairs[5].visible=true;pairs[5].position=[mix(x+dx*.81,berth[0],ease),mix(.71,.56,ease)+Math.sin(Math.PI*f)*1.11,mix(z+dz*.81,berth[2],ease)]
   pairs[5].rotation=[.12*Math.sin(Math.PI*f),t*.32,.14*Math.sin(Math.PI*f)]
  }else pairs[5].visible=false
  if(chosen===2)mark.node.position=[buoy[0]+1.14,.02,buoy[2]]
  const aspect=s.aspect||1.777,yaw=(s.yaw??0)*.64,pitch=s.pitch??0,zoom=clamp(s.zoom??1,.72,1.4)
  const targetX=x*.72,targetZ=z*.80-.46
  if(first){viewX=targetX;viewZ=targetZ;first=false}else{const k=1.-Math.exp(-Math.max(dt,.016)*3.25);viewX=mix(viewX,targetX,k);viewZ=mix(viewZ,targetZ,k)}
  const angle=.49+yaw,portrait=clamp((1.18-aspect)/.72,0,1),rad=(14.35+portrait*2.65)/zoom
  const eye=[viewX+rad*Math.sin(angle),1.03+(9.46+portrait*1.8+pitch*2.75)/zoom,viewZ+rad*Math.cos(angle)],aim=[viewX,1.05,viewZ]
  api.camera.perspective(43+portrait*11,aspect,.07,140).place(eye,aim)
  const num=(bits&1)+((bits>>1)&1)+((bits>>2)&1),dest=docks[port].name[tr?1:0]
  if(goal>=0)return tr?dest+' · yolda · '+Math.ceil(goal-distance)+' m':dest+' · en route · '+Math.ceil(goal-distance)+' m'
  if(bits===7)return tr?'3/3 · Bütün seralar aydınlandı. Yeni tur için fener gönder.':'3/3 · All glasshouses lit. Dispatch to start a new round.'
  if(arrived>=0&&t-at<4)return tr?dest+' · fener teslim edildi · '+num+'/3':dest+' · lantern delivered · '+num+'/3'
  if(bits&(1<<chosen))return tr?'Bu seranın feneri yanıyor · '+num+'/3':'This glasshouse is lit · '+num+'/3'
  return tr?'İskele seç ve fener gönder · '+num+'/3':'Choose a pier and dispatch a lantern · '+num+'/3'
 },dispose(){closed=true;free(atlas.value);for(const g of [...all,floor,lamps.geom,mark.geom])g.dispose()}}
}
