import {Node,Geometry,box,material,Texture,loadTexture} from '@clarity-js/gl'
import {wavesGLSL} from './waves.js'
import skyURL from './trade-sky.webp'
const u=value=>({value})
const tau=2*Math.PI

// Periodic microscopic slope map. The third channel bakes cell-wall distance
// to distinguish open sea foam from its bright bubble rims at close range.
function capillaries(){
 const size=384,tiles=23,data=new Uint8Array(size*size*4)
 let state=318791
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const cells=Array.from({length:tiles*tiles},()=>[.14+.72*random(),.14+.72*random()])
 const waves=Array.from({length:24},(_,i)=>{
  const f=6*Math.pow(9,i/23),angle=-.72+(random()-.5)*2.55
  return [Math.round(Math.cos(angle)*f),Math.round(Math.sin(angle)*f),random()*tau,.52*Math.pow(.945,i)]
 })
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const X=x/size,Y=y/size
  const warpX=X+.023*Math.sin(tau*(X*2-Y))+.015*Math.sin(tau*(X+3*Y))
  const warpY=Y+.028*Math.sin(tau*(X*2+Y*2))+.012*Math.sin(tau*(X*2-Y*3))
  let sx=0,sy=0,volume=0
  for(const [ax,ay,pow,amp] of waves){
   const s=Math.sin(tau*(ax*warpX+ay*warpY)+pow),l=Math.hypot(ax,ay)
   sx+=amp*s*ax/l;sy+=amp*s*ay/l;volume+=amp*s
  }
  let a=10,b=10;const cx=warpX*tiles,cy=warpY*tiles,ix=Math.floor(cx),iy=Math.floor(cy)
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const gx=ix+i,gy=iy+j,p=cells[((gy%tiles+tiles)%tiles)*tiles+(gx%tiles+tiles)%tiles]
   const dx=gx+p[0]-cx,dy=gy+p[1]-cy,d=dx*dx+dy*dy
   if(d<a){b=a;a=d}else if(d<b)b=d
  }
  const k=(x+y*size)*4
  data[k]=128+Math.round(118*Math.tanh(sx*.70));data[k+1]=128+Math.round(118*Math.tanh(sy*.70))
  data[k+2]=255*Math.max(0,1-(Math.sqrt(b)-Math.sqrt(a))*3.4)
  data[k+3]=128+122*Math.tanh(volume*.37)
 }
 return new Texture({width:size,height:size,data,format:'rgba8',filter:'linear',wrap:'repeat',mipmap:true})
}
const skyCommon=`
uniform sampler2D weatherMap;uniform vec4 seaState;
vec3 lightDir(float m){return m>.5&&m<1.5?normalize(vec3(.40,.235,-.9)):normalize(vec3(.66,.345,-.76));}
float randCell(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
vec3 skyLight(vec3 rd,float showStars){
 float t=seaState.x,m=seaState.y;rd=normalize(rd);
 float az=atan(rd.x,-rd.z),el=asin(clamp(rd.y,-1.,1.));
 float horizontal=.51+az*.240+.006*sin(t*.008);
 horizontal=1.-abs(1.-mod(horizontal+2.,2.));
 vec2 uv=vec2(horizontal,clamp(.947-max(el,0.)*.95,.01,.948));
 vec3 cloud=texture(weatherMap,uv).rgb;
 float cloudL=dot(cloud,vec3(.26,.52,.22)),air=exp(-max(0.,el)*7.);
 float cone=max(dot(rd,lightDir(m)),0.);
 if(m<.5){
  return cloud*.89+vec3(1.,.88,.70)*(.15*pow(cone,23.)+.50*pow(cone,400.)+.92*smoothstep(.99978,.99994,cone));
 }
 if(m<1.5){
  vec3 c=mix(vec3(.012,.026,.075),vec3(.065,.113,.189),air);
  c+=vec3(.073,.102,.164)*pow(cloudL,3.)+.22*vec3(.43,.57,1.)*pow(cone,48.);
  c+=vec3(.81,.88,1.)*(.12*pow(cone,700.)+smoothstep(.99911,.99944,cone));
  if(showStars>.5){vec2 g=vec2(az,el)*115.;vec2 f=fract(g)-.5;float star=randCell(floor(g));
   c+=vec3(.56,.68,.91)*step(.985,star)*(1.-smoothstep(.045,.17,length(f)))*smoothstep(.04,.31,el)*(1.-cloudL*.8);}
  return c;
 }
 float ceiling=texture(weatherMap,vec2(1.-uv.x,clamp(uv.y*.82+.025*sin(az+t*.035),.01,.94))).r;
 vec3 storm=mix(vec3(.075,.115,.15),vec3(.54,.57,.58),.60*cloudL+.27*ceiling);
 return mix(storm,vec3(.49,.55,.57),air*.63);
}
`
function seaGrid(){
 const sectors=256,rings=124,pos=[],indices=[]
 // A polar mesh allocates its triangles to the photographed foreground.
 for(let j=0;j<=rings;j++){
  const r=j===0?0:.16*(Math.exp(j/rings*Math.log(1+1200/.16))-1)
  for(let i=0;i<=sectors;i++){const a=i/sectors*tau;pos.push(r*Math.sin(a),0,r*Math.cos(a))
   if(i&&j){const k=j*(sectors+1)+i;indices.push(k-sectors-2,k-1,k,k-sectors-2,k,k-sectors-1)}}
 }
 return new Geometry({attributes:{position:{size:3,data:new Float32Array(pos)}},index:new Uint16Array(indices)})
}

const waterVertex=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 seaState;
uniform vec3 cameraPosition;
out vec3 wPos;out vec3 swellData;
${wavesGLSL}
void main(){
 vec2 p=position.xz+cameraPosition.xz;
 vec3 wave=swell(p,seaState.x,seaState.z,seaState.y);
 wPos=vec3(p.x,wave.x,p.y);swellData=wave;
 gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
}`
const waterFragment=`
in vec3 wPos,swellData;uniform sampler2D foamMap;uniform vec3 cameraPosition;uniform vec4 buoyPose;out vec4 pixel;
${skyCommon}
void main(){
 float t=seaState.x,mode=seaState.y,wind=seaState.z;
 vec2 p=wPos.xz;float dist=distance(wPos,cameraPosition);
 vec4 crosswind=texture(foamMap,p*.088+vec2(-t*.020,t*.012));
 vec4 chop=texture(foamMap,vec2(p.x*.53+p.y*.85,-p.x*.85+p.y*.53)*.181+vec2(-.032*t,-.014*t));
 float nearFade=exp(-dist*.019);
 vec2 lean=swellData.yz+(crosswind.rg-.50)*(.26+.18*wind)*(.44+.56*nearFade)+(chop.rg-.50)*(.16+.11*wind)*nearFade;
 vec3 n=normalize(vec3(-lean.x,1.,-lean.y)),toEye=normalize(cameraPosition-wPos);
 vec3 reflected=reflect(-toEye,n);reflected.y=max(reflected.y,.003);
 vec3 refl=skyLight(reflected,0.);
 vec3 sun=lightDir(mode);float nv=clamp(dot(toEye,n),0.,1.),fres=.036+.964*pow(1.-nv,4.7);
 float sunDot=max(dot(sun,n),0.);
 float thickness=(.54+.34*sunDot+.13*swellData.x)+.11*(crosswind.a-.5);
 float shelf=smoothstep(.14,1.05,swellData.x)*.47+.27+.19*sin(.105*p.y+.105*p.x+2.);
 vec3 sea=mix(vec3(.011,.159,.224),vec3(.031,.439,.434),clamp(shelf,0.,1.))*thickness;
 vec3 c=mix(sea,refl,.19+.78*fres);
 if(mode>.5&&mode<1.5){sea=mix(vec3(.006,.026,.060),vec3(.012,.093,.13),shelf)*thickness;c=mix(sea,refl,.13+.83*fres);}
 if(mode>1.5){sea=mix(vec3(.046,.117,.143),vec3(.171,.285,.29),shelf)*thickness;c=mix(sea,refl,.19+.78*fres);}
 // A small buoy interrupts skylight; its broken red and charcoal reflection
 // follows the same microfacet normals as the sun path.
 vec2 toMarker=buoyPose.xz-p,ray=reflected.xz;
 float travel=dot(toMarker,ray)/max(.02,dot(ray,ray));
 float castY=travel*reflected.y+wPos.y-buoyPose.y;
 float radius=castY<.32?.55:.35;
 float marker=(1.-smoothstep(radius*.56,radius+.13,length(toMarker-travel*ray)))*smoothstep(.02,.35,travel)*(1.-smoothstep(.42,1.65,castY))*smoothstep(-.25,.05,castY);
 c=mix(c,mode>.5&&mode<1.5?vec3(.090,.023,.025):vec3(.31,.073,.046),marker*(.37+.37*fres));
 vec3 halfVector=normalize(toEye+sun);float ndh=max(dot(n,halfVector),0.);
 float glitter=pow(ndh,370.)*(.76+.42*wind)+.15*pow(ndh,38.);
 c+=(mode<.5?vec3(1.,.92,.75):mode<1.5?vec3(.57,.74,1.):vec3(.14,.15,.15))*glitter;
 // Crest breaking depends on the wave height and wind-facing slope. Use a
 // different moving domain for the bubble structure and the dispersed streaks.
 float gain=(.52+.89*wind)*(mode>1.5?1.5:mode>.5?.8:1.);
 float ridge=swellData.x/max(gain,.2)+.50*dot(swellData.yz,vec2(.7,-.714))/max(gain,.2);
 vec4 froth=texture(foamMap,p*.34+crosswind.rg*.096-vec2(.055,-.031)*t);
 vec4 wash=texture(foamMap,p*.052+vec2(t*.008,-t*.013));
 float ring=abs(length((p-buoyPose.xz)*vec2(1.,.95))-.76);
 float collar=exp(-ring*ring*36.)*(.52+.48*chop.a);
 float front=smoothstep(.49,.76,ridge+.31*(wash.a-.5)+.19*wind+.23*(mode>1.5?1.:0.));
 vec2 flowed=vec2(.81*p.x+.59*p.y,-.59*p.x+.81*p.y)*vec2(.71,1.26);
 vec4 bubbles=texture(foamMap,flowed+froth.rg*.083+vec2(-.062,.031)*t);
 float broken=smoothstep(.22,.79,.42*froth.a+.37*wash.a+.21*bubbles.b);
 float filaments=smoothstep(.38,.85,froth.b)*(.18+.51*bubbles.a);
 float spume=clamp((front+collar*.69)*(.09+.64*broken+.21*bubbles.b+.20*filaments)+
   smoothstep(.84,.96,wash.a)*smoothstep(.63,.85,bubbles.b)*.23,0.,.95);
 vec3 foam=mix(vec3(.67,.79,.80),vec3(.94,.96,.93),sunDot);
 if(mode>.5&&mode<1.5)foam=mix(vec3(.09,.16,.24),vec3(.36,.49,.62),sunDot);
 if(mode>1.5)foam=mix(vec3(.47,.57,.58),vec3(.77,.81,.79),sunDot);
 c=mix(c,foam,spume);
 float haze=1.-exp(-max(0.,dist-17.)*(mode>1.5?.0062:.0024));
 vec3 farSky=skyLight(normalize(vec3(wPos.x-cameraPosition.x,.007,wPos.z-cameraPosition.z)),0.);
 c=mix(c,farSky,haze*.64);
 pixel=vec4(clamp(c,0.,1.),1.);
}`
const skyVertex=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;out vec3 direction;
void main(){direction=position;vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position=vec4(clip.xy,clip.w*.99998,clip.w);}
`
const skyFragment=`in vec3 direction;out vec4 pixel;${skyCommon}
void main(){pixel=vec4(clamp(skyLight(normalize(direction),1.),0.,1.),1.);}`

export function createSea(){
 const state=u([0,0,.60,0]),pose=u([0,0,0,0]),map=u(null),foam=capillaries(),root=new Node()
 const water=new Node(seaGrid(),material({vertex:waterVertex,fragment:waterFragment,uniforms:{seaState:state,buoyPose:pose,weatherMap:map,foamMap:u(foam)},cull:'none'}))
 water.name='Wind-driven open sea';water.cull=false
 const shell=new Node(new Geometry({attributes:{position:{size:3,data:box(2,2,2)}}}),material({vertex:skyVertex,fragment:skyFragment,uniforms:{weatherMap:map,seaState:state},cull:'none',depthTest:false,depthWrite:false}))
 shell.name='Maritime cloud panorama';shell.order=-800;shell.cull=false;root.add(water,shell)
 let retired=false
 const ready=loadTexture(skyURL,{srgb:false,wrap:'clamp',anisotropy:4}).then(x=>{if(retired)x.dispose();else map.value=x})
 return {root,ready,update(t,m,w,p){state.value=[t,m,w,0];pose.value=[...p,0]},dispose(){retired=true;map.value?.dispose();foam.dispose();water.geometry.dispose();shell.geometry.dispose()}}
}
