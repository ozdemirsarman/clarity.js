import {Geometry, Node, loadTexture, material} from '@clarity-js/gl'
import colourURL from './reef-panorama.webp'
import fieldURL from './reef-field.webp'
import fanURL from './reef-fan.webp'
import sandURL from './reef-sand.webp'
import fanDepthURL from './reef-fan-depth.webp'

const eyeZ=6.7, halfHeight=Math.tan(43.6*Math.PI/360), halfWidth=halfHeight*16/9
const box=value=>({value})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// The red channel holds estimated inverse depth. Reconstruct each point down
// its original viewing ray, retaining the unclipped overhangs and the sand slope.
// The original composition was registered within a wider environment using
// 1,790 matching image features. This contiguous margin is visible on turns.
const original=[.193265,.217957,.612372,.612232]
const fanRect=[.067716,.159401,.293924,.485361]
function reliefGeometry(image,layer=[0,0,1,1],isFan=false){
  const canvas=document.createElement('canvas')
  canvas.width=image.width;canvas.height=image.height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0)
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height),w=canvas.width,h=canvas.height
  function distance(u,v){
    const px=clamp(u*(w-1),0,w-1.001),py=clamp(v*(h-1),0,h-1.001)
    const i=Math.floor(px),j=Math.floor(py),fx=px-i,fy=py-j,k=(j*w+i)*4
    const a=data[k]*(1-fx)+data[k+4]*fx,b=data[k+w*4]*(1-fx)+data[k+w*4+4]*fx
    const n=(a*(1-fy)+b*fy)/255
    return 1/(1/36+(1/8.3-1/36)*Math.pow(n,.52))
  }
  const steps=(n,margin)=>[
    ...Array.from({length:12},(_,i)=>-margin*(1-i/12)**1.5),
    ...Array.from({length:n+1},(_,i)=>i/n),
    ...Array.from({length:12},(_,i)=>1+margin*((i+1)/12)**1.5)]
  const us=isFan?steps(80,0):steps(322,.63),vs=isFan?steps(76,0):steps(185,.48),nx=us.length,ny=vs.length
  const pos=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2)
  const index=new Uint32Array((nx-1)*(ny-1)*6)
  let idx=0
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const u=us[x],v=vs[y],k=y*nx+x
    const wrap=(v)=>v<0?Math.min(1,-v*.60):v>1?Math.max(0,1-(v-1)*.60):v
    const sampleX=wrap(u),sampleY=wrap(v)
    const d=distance(sampleX,sampleY)
    const pu=(layer[0]+u*layer[2]-original[0])/original[2]
    const pv=(layer[1]+v*layer[3]-original[1])/original[3]
    pos.set([(2*pu-1)*d*halfWidth,(1-2*pv)*d*halfHeight,eyeZ-d],3*k)
    uv.set([sampleX,sampleY],2*k)
    if(x===0||y===0)continue
    const a=k-nx-1,b=k-nx,c=k-1
    // Choose the shorter depth diagonal at occluding branch silhouettes.
    if(Math.abs(pos[a*3+2]-pos[k*3+2])<Math.abs(pos[b*3+2]-pos[c*3+2]))
      index.set([a,b,k,a,k,c],idx)
    else index.set([a,b,c,c,b,k],idx)
    idx+=6
  }
  return {geometry:new Geometry({attributes:{position:{size:3,data:pos},uv:{size:2,data:uv}},index}),distance}
}

const coastVertex=`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 focusPlane;
out vec2 vUv;out vec3 vWorld;
void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;vUv=uv;
 // At macro distances single-view relief lacks the backs of the tiny polyps.
 // Retreat toward their reference projection while keeping the subject's exact
 // contact depth. This behaves like a soft telephoto environmental backplate.
 vec3 fromReference=vWorld-vec3(0.,0.,6.7);
 float z=mix(-fromReference.z,focusPlane.y,focusPlane.x);
 vec3 projected=vec3(0.,0.,6.7)+fromReference*z/max(1.,-fromReference.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(projected,1.);
}`
const coastFragment=`
in vec2 vUv;in vec3 vWorld;
uniform sampler2D reefPhoto, reefField;
uniform vec3 cameraPosition;
uniform vec4 focusPlane;
uniform vec4 reefTime, shadeA, shadeB, bearingA, bearingB;
out vec4 ink;
float sat(float x){return clamp(x,0.,1.);}
float shade(vec4 fish,vec4 dir,float t){
 vec3 p=vWorld;float lift=fish.y-p.y;
 // Shadows pass through the water obliquely; the sand, rock and cave are
 // independent world-space receivers. Distance softens the ray footprint.
 vec2 center=fish.xz+vec2(.54,-.83)*lift;
 vec2 d=p.xz-center;vec2 fw=normalize(dir.xy+vec2(.00001,.00002));
 float len=max(.001,fish.w),along=dot(d,fw)/len,side=dot(d,vec2(-fw.y,fw.x))/len;
 float err=.024+max(0.,lift)*.019;
 float body=length(vec2((along-.055)/.39,side/.165));
 float mask=1.-smoothstep(.73,1.19+err*2.,body);
 float tail=1.-smoothstep(.035,.09+err,abs(side-.031*sin(t*6.+dir.w))-max(0.,(-along-.38)*.55));
 tail*=smoothstep(-.56,-.47,along)*(1.-smoothstep(-.34,-.21,along));
 return max(mask,tail)*exp(-max(0.,lift)*.25)*smoothstep(-.08,.18,lift);
}
// Integrate a soft diagonal light column along the actual camera-to-surface
// segment. Near rock shortens the path while the distant blue channel fills.
float lightColumn(vec2 top,float radius,vec3 viewRay,float travel,float t){
 vec2 lean=vec2(.47,-.16);
 vec2 x=cameraPosition.xz-top-lean*(3.7-cameraPosition.y);
 vec2 ray=viewRay.xz+lean*viewRay.y;
 float aa=dot(ray,ray)+.0008,where=clamp(-dot(x,ray)/aa,0.,travel);
 vec2 nearest=x+where*ray;
 float d2=dot(nearest,nearest)/(radius*radius);
 float h=cameraPosition.y+where*viewRay.y;
 float flicker=.78+.22*sin(t*.53+where*.28+top.x*5.);
 return exp(-d2*2.4)*clamp(where*.30,0.,1.)*smoothstep(-4.4,-.6,h)*flicker;
}
float burrow(vec2 ref,vec2 center){
 vec2 offset=(ref-center)*vec2(1.777,1.);
 float r=length(offset/vec2(.0033,.0019));
 return (1.-smoothstep(.63,1.16,r))*.62;
}
void main(){
 vec2 uv=vUv;vec2 ref=(uv-vec2(.193265,.217957))/vec2(.612372,.612232);vec3 field=texture(reefField,uv).rgb;
 float t=reefTime.x,activity=reefTime.y;
 vec2 wave=vec2(sin(uv.y*71.+uv.x*35.+t*1.40)+.54*sin(uv.x*82.-t*1.11),
                sin(uv.x*43.+uv.y*19.+t*.81)+.38*sin(uv.y*87.-t*1.37));
 vec2 flow=activity*field.b*wave*vec2(.0028,.0033);
 // Give soft anemone tentacles a travelling bend while their feet stay on rock.
 vec2 apos=(ref-vec2(.105,.754))/vec2(.15,.131);
 float anemone=exp(-dot(apos,apos)*2.);
 flow+=anemone*activity*vec2(.0026*sin(t*.81+uv.y*67.+uv.x*19.),.0012*cos(t*.7+uv.x*46.));
 vec2 tap=uv+flow*.612;vec3 c=texture(reefPhoto,tap).rgb;
 // Circle of confusion increases where the remote coral is off the focal plane.
 float blur=focusPlane.x*(.00038+.00035*clamp(abs(6.7-vWorld.z-focusPlane.y)/5.,0.,1.));
 vec2 b=vec2(blur,blur*1.77);
 if(blur>.00015){c=.32*c+.17*(texture(reefPhoto,tap+vec2(b.x,b.y)).rgb+
  texture(reefPhoto,tap-b).rgb+texture(reefPhoto,tap+vec2(b.x,-b.y)).rgb+texture(reefPhoto,tap+vec2(-b.x,b.y)).rgb);}
 vec2 wash=vec2(.0065*sin(t*.80+uv.y*26.)+.004*sin(t*.43+uv.x*24.),
                  .0055*sin(t*.64+uv.x*31.)+.003*cos(t*.93+uv.y*27.))*activity;
 // Transfer only the extracted caustic light, preserving the stationary sand grain.
 float refracted=texture(reefField,uv+wash*.612).g;
 c+=vec3(1.0,.91,.75)*(refracted-field.g)*.82;
 c+=vec3(.072,.070,.051)*refracted*sin(t*.83+uv.x*17.-uv.y*13.)*activity;
 float shadow=max(shade(shadeA,bearingA,t),shade(shadeB,bearingB,t));
 c*=1.-shadow*.43;
 c*=1.-max(burrow(ref,vec2(.43,.75)),max(burrow(ref,vec2(.57,.81)),burrow(ref,vec2(.65,.78))));
 vec3 delta=vWorld-cameraPosition;float travel=length(delta);vec3 ray=delta/max(.001,travel);
 float rays=lightColumn(vec2(-4.,-5.1),.43,ray,travel,t)+.54*lightColumn(vec2(-4.55,-5.62),.20,ray,travel,t)
            +.48*lightColumn(vec2(-3.45,-4.95),.22,ray,travel,t);
 c+=vec3(.068,.100,.092)*rays*activity*(1.-c);
 ink=vec4(clamp(c,0.,1.),1.);
}`

const particleVertex=`
in vec3 position;in vec4 seed;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 reefTime;
out vec2 vLocal;out float vAlpha;out vec3 vTint;
void main(){
 float t=reefTime.x*reefTime.y;
 float phi=seed.z*6.283;vec3 p=vec3(-8.5+17.*seed.x, -3.5+7.0*seed.y,3.1-19.2*seed.w);
 p.x+=.44*sin(.17*t+phi)+.125*sin(.61*t+seed.y*23.);
 p.y+=.17*cos(.28*t+seed.x*16.)+.08*sin(.73*t+phi);
 p.z+=.34*cos(.15*t+seed.z*16.);
 vec4 eye=viewMatrix*vec4(p,1.);
 float size=.0023+.0068*pow(seed.w,2.)+.005*(1.-smoothstep(.0,1.9,-eye.z));
 size=max(size,-eye.z*.00031);
 float warm=exp(-pow((p.x+.37*p.y+2.8)/2.0,2.));
 float pulse=.38+.62*pow(.5+.5*cos(phi+t*.44),2.);
 eye.xy+=position.xy*size*vec2(1.+.24*seed.y,.9);
 gl_Position=projectionMatrix*eye;vLocal=position.xy;
 vAlpha=(.11+.20*seed.w+.25*warm)*pulse*smoothstep(.3,2.,-eye.z);
 vTint=mix(vec3(.49,.84,.89),vec3(1.,.91,.72),warm);
}`
const particleFragment=`
in vec2 vLocal;in vec3 vTint;in float vAlpha;out vec4 ink;
void main(){float r=dot(vLocal,vLocal);if(r>1.)discard;float a=vAlpha*exp(-5.5*r)*(1.-smoothstep(.5,1.,r));ink=vec4(a*vTint,a);}`
function seaSnow(uniform){
 let state=609808
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const count=420,data=Float32Array.from({length:count*4},random)
 const geo=new Geometry({instances:count,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,instanced:true,data}}})
 const mat=material({vertex:particleVertex,fragment:particleFragment,uniforms:{reefTime:uniform},blend:'add',cull:'none',depthWrite:false})
 const node=new Node(geo,mat);node.cull=false;node.order=21;node.name='Suspended plankton in the current'
 return node
}

// The fan's narrow branches occlude a separately restored water layer. Keeping
// gaps transparent prevents foreground texture stretching into the distant channel.
const fanFragment=`
in vec2 vUv;in vec3 vWorld;uniform sampler2D fanPhoto;uniform vec4 reefTime,focusPlane;out vec4 ink;
void main(){
 float tip=(1.-smoothstep(.18,.90,vUv.y));float t=reefTime.x;
 vec2 flow=vec2(.0017*sin(t*.55+vUv.y*11.),.0014*cos(t*.84+vUv.x*13.))*tip*reefTime.y;
 vec2 uv=clamp(vUv+flow,vec2(.001),vec2(.999));vec4 fan=texture(fanPhoto,uv);
 if(fan.a<.46)discard;
 vec3 c=fan.rgb;
 ink=vec4(c,1.);
}`

// Each garden eel emerges from a small funnel in an actual bed. Its geometry
// meets the moving tail; the near camera resolves individual carbonate grains.
const burrows=[
 ['chinanago',.430,.750,-7.96],
 ['nishikianago',.570,.810,-7.23],
 ['gamingchinanago',.650,.780,-7.62]
]
function eelBed(station,uniforms){
 const [,u,v,z]=station,d=eyeZ-z,base=[(u*2-1)*d*halfWidth,(1-v*2)*d*halfHeight,z]
 const rings=[0,.024,.033,.042,.055,.073,.094,.120,.153,.205,.27,.38,.54,.77,1.1,1.6,2.3,3.2,4.5,6,8]
 const n=72,pos=[],coords=[],index=[]
 for(let j=0;j<rings.length;j++)for(let k=0;k<=n;k++){
  const th=k/n*Math.PI*2,r=rings[j],x=Math.cos(th)*r,z=Math.sin(th)*r
  const lip=.056*Math.exp(-(((r-.094)/.054)**2))*(1+.15*Math.cos(4*th)+.09*Math.sin(7*th))
  const depression=-.09*Math.exp(-((r/.050)**2))
  const undulation=.012*Math.sin(x*6.4+.27*z)*Math.sin(z*4.6-.31*x)*Math.min(1,r*1.8)
  pos.push(base[0]+x,base[1]-.075*z+.020+lip+depression+undulation,base[2]+z);coords.push(x,z)
  if(j&&k){const i=j*(n+1)+k;index.push(i-n-2,i-n-1,i,i-n-2,i,i-1)}
 }
 const geo=new Geometry({attributes:{position:{size:3,data:new Float32Array(pos)},uv:{size:2,data:new Float32Array(coords)}},index:new Uint16Array(index)})
 const mat=material({vertex:bedVertex,fragment:bedFragment,uniforms,blend:'alpha',depthWrite:true,cull:'none'})
 const node=new Node(geo,mat);node.cull=false;node.order=-16;node.visible=false;node.name='Carbonate sand and garden eel burrow'
 return node
}
const bedVertex=`
 in vec3 position; in vec2 uv; uniform mat4 viewMatrix, projectionMatrix;
 out vec3 vWorld;out vec2 vLocal;
 void main(){vWorld=position;vLocal=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`
const bedFragment=`
 in vec3 vWorld;in vec2 vLocal;uniform sampler2D reefPhoto,reefField,grain;
 uniform vec4 reefTime,bedFade;out vec4 ink;
 void main(){
  float t=reefTime.x,dist=length(vLocal);
  float depth=6.7-vWorld.z;
  vec2 src=vec2(.5+vWorld.x/(2.0*depth*.711069), .5-vWorld.y/(2.0*depth*.399976));
  vec2 frame=vec2(.193265,.217957)+src*vec2(.612372,.612232);
  vec3 albedo=texture(reefPhoto,frame).rgb;
  vec2 current=vec2(.0033*sin(t*.65+frame.y*28.)+.0015*sin(t*.44+frame.x*20.),
                    .0030*sin(t*.54+frame.x*31.)+.0013*cos(t*.87+frame.y*29.))*reefTime.y;
  float ripple=texture(reefField,frame+current).g-texture(reefField,frame).g;
  albedo+=vec3(.83,.78,.64)*ripple;
  // The minute fragments have separate density and size at two scales.
  vec2 p=vWorld.xz;vec3 grains=texture(grain,p/1.28).rgb;
  float second=texture(grain,p*.54+vec2(.19,.42)).g-.59;
  vec3 mineral=vec3(.69,.63,.49)+(grains-vec3(.63,.59,.51))*1.24+vec3(second*.32);
  float irradiance=dot(albedo,vec3(.24,.57,.19));
  vec3 color=mix(albedo,mineral*(.24+irradiance*1.03)*vec3(.85,1.02,1.10),.75);
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));if(N.y<0.)N=-N;
  color*=.83+.31*dot(N,normalize(vec3(-.67,.88,-.30)));
  float dark=1.-smoothstep(.035,.077,dist);
  color=mix(color,vec3(.084,.080,.055),dark*.93);
  vec2 contact=vLocal-vec2(.025,-.012);
  float bodyShadow=exp(-dot(contact*vec2(9.,18.),contact*vec2(9.,18.)))*.22;
  color*=1.-bodyShadow;
  float farAlpha=1.-smoothstep(1.9,4.6,dist),alpha=bedFade.x*farAlpha;
  if(alpha<.01)discard;
  ink=vec4(clamp(color,0.,1.),alpha);
 }`

export function createHabitat(){
 const root=new Node(),clock=box([0,1,0,0]),particles=seaSnow(clock),focus=box([0,14,0,0])
 const u={reefPhoto:box(null),reefField:box(null),reefTime:clock,focusPlane:focus,shadeA:box([0,0,0,0]),shadeB:box([0,0,0,0]),bearingA:box([1,0,0,0]),bearingB:box([1,0,0,0])}
 const substrate=box(null),beds=burrows.map(b=>{const fade=box([0,0,0,0]);return {id:b[0],fade,node:eelBed(b,{reefPhoto:u.reefPhoto,reefField:u.reefField,grain:substrate,reefTime:clock,bedFade:fade})}})
 const mat=material({vertex:coastVertex,fragment:coastFragment,uniforms:u,cull:'none'})
 const polyps={fanPhoto:box(null),reefTime:clock,focusPlane:focus}
 const fanMat=material({vertex:coastVertex,fragment:fanFragment,uniforms:polyps,cull:'none'})
 root.name='Coral passage, caustic sand and reef overhang';root.add(particles,...beds.map(b=>b.node))
 let coastline,fan,depthAt,dead=false,previousTime=null,blend=0,plane=14
 const clearTexture=t=>{t?.dispose();t?.data?.close?.()}
 const ready=Promise.all([colourURL,fieldURL,fanURL,fanDepthURL,sandURL].map((url,i)=>loadTexture(url,{srgb:false,wrap:i===4?'repeat':'clamp',anisotropy:i%2===0?4:1}))).then(([photo,field,branches,fanDepth,sand])=>{
   if(dead){for(const tex of [photo,field,branches,fanDepth,sand])clearTexture(tex);return}
   substrate.value=sand;u.reefPhoto.value=photo;u.reefField.value=field;polyps.fanPhoto.value=branches
   const bed=reliefGeometry(field.data)
   coastline=new Node(bed.geometry,mat);depthAt=bed.distance
   coastline.name='Depth-reconstructed coral terraces, cave and sand';coastline.cull=false;coastline.order=-20
   fan=new Node(reliefGeometry(fanDepth.data,fanRect,true).geometry,fanMat);clearTexture(fanDepth)
   fan.name='Independently swaying gorgonian silhouette';fan.cull=false;fan.order=-18
   root.add(coastline,fan)
 })
 function setShadow(shadow,axis,i,opts){
   const pose=opts.poses?.[i],actor=opts.actors?.[i]
   if(!pose||!actor)return
   const [x,y,z]=pose.p;shadow.value=[x,y,z,actor.length];axis.value=[pose.dir[0],pose.dir[2],0,i*1.3]
 }
 return {root,ready,update(t,opts={}){
   clock.value=[t,opts.soft?.42:1,0,0]
   const selected=opts.selected??opts.focusIndex??-1,pose=opts.poses?.[selected],now=performance.now()/1000
   const dt=opts.dt??(previousTime===null?1:now-previousTime)
   const k=opts.soft?1:1-Math.exp(-Math.min(.25,Math.max(0,dt))*7.4);previousTime=now
   let targetBlend=0,targetDepth=14
   if(pose&&depthAt){
     const actor=opts.actors[selected],isBurrow=pose.anchored&&actor.species!=='utsubo'
     const contact=isBurrow?pose.p.map((v,i)=>v-pose.dir[i]*actor.length*.40):pose.p
     const d=eyeZ-contact[2],u=.5+.5*contact[0]/(d*halfWidth),v=.5-.5*contact[1]/(d*halfHeight)
     targetDepth=Math.max(d+(isBurrow?5.5:.83),depthAt(original[0]+u*original[2],original[1]+v*original[3]))
     targetBlend=.97
   }
   for(const b of beds){const on=opts.actors?.[selected]?.species===b.id?1:0;const val=b.fade.value[0]+(on-b.fade.value[0])*k;b.fade.value=[val,0,0,0];b.node.visible=val>.01}
   blend+=(targetBlend-blend)*k;plane+=(targetDepth-plane)*k;focus.value=[blend,plane,0,0]
   setShadow(u.shadeA,u.bearingA,0,opts);setShadow(u.shadeB,u.bearingB,1,opts)
  },dispose(){dead=true;particles.geometry.dispose();for(const b of beds)b.node.geometry.dispose();clearTexture(substrate.value);coastline?.geometry.dispose();fan?.geometry.dispose();clearTexture(u.reefPhoto.value);clearTexture(u.reefField.value);clearTexture(polyps.fanPhoto.value)}}
}
