import {Geometry,Node,box,loadTexture,material} from '@clarity-js/gl'
import cloudscape from './cobalt-sky.webp'
import cumulus from './cumulus.webp'

const boxUniform=value=>({value})

const skyVertex=`
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec3 cameraPosition;
out vec3 vRay;
void main(){
 vRay=position;
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 gl_Position=vec4(clip.xy,clip.w*.99995,clip.w);
}`

const skyFragment=`
in vec3 vRay;
uniform sampler2D survey;
uniform vec4 wind;
out vec4 pixel;
void main(){
 vec3 ray=normalize(vRay);
 float azimuth=atan(ray.x,-ray.z);
 float altitude=asin(clamp(ray.y,-1.,1.));
 vec2 uv=vec2(.50-(azimuth+.225)/1.46,.402-altitude/1.17);
 // The chase and side cameras share one registered panoramic survey.
 // 1,774 original columns continue into 1,224 newly photographed side columns.
 uv.x=abs(uv.x);
 uv.y-=.094*smoothstep(.034,.31,altitude);
 // From roof level the far cloud deck is foreshortened above the forest.
 uv.y+=.148*smoothstep(.018,.18,-altitude)*(1.-.55*smoothstep(.32,.68,-altitude));
 float nearField=smoothstep(.45,1.,uv.y);
 uv.x+=nearField*(.008*sin(wind.y*.011)+.002*sin(wind.x*.16+uv.y*13.));
 uv.y+=nearField*.005*sin(wind.y*.009+uv.x*3.7);
 vec3 c=texture(survey,clamp(uv*vec2(.59172782,1.),vec2(.001),vec2(.999))).rgb;
 // The shaded trees in the opening have much less blue-green separation
 // than the clouds. The luma-aware mask keeps their silhouettes readable.
 float lower=smoothstep(.35,.60,uv.y);
 float land=lower*(1.-smoothstep(.075,.17,c.b-c.g))*smoothstep(.015,.07,c.g-c.r);
 float blue=smoothstep(.065,.27,c.b-max(c.r,c.g))*(1.-land);
 float lit=smoothstep(.23,.53,c.b);
 float shadow=lower*(1.-lit);
 c=mix(c,c*vec3(.69,.75,.88),shadow);
 c=mix(c,vec3(c.r*.75+.002,c.g*.72+.012,c.b*.43+.005),land*.68);
 c.g+=blue*(.018+.112*lower)*(.18+.82*lit);
 c.b+=blue*(.09+.23*lower)*(.12+.88*lit);
 float magenta=smoothstep(.20,.59,c.r-c.g)*(1.-smoothstep(.14,.44,c.g));
 c.b+=magenta*.20;
 pixel=vec4(c,1.);
}`

const bankVertex=`
in vec2 position;
in vec4 center;
in vec4 shape;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 wind;
out vec2 vUv;
out vec2 vWeather;
void main(){
 vec2 uv=position*.5+.5;
 float shear=.06*shape.w*position.y;
 vec3 p=center.xyz;
 p.x+=(position.x+shear)*center.w;
 p.y+=(position.y+.035*sin(uv.x*8.+shape.w*3.+wind.x*.16))*shape.x;
 // The near and far edges of a bank occupy noticeably different depths on a carve.
 p.z+=position.x*shape.w*center.w*.24;
 vUv=vec2(shape.z>0.?uv.x:1.-uv.x,1.-uv.y);
 vWeather=vec2(shape.y,shape.w);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const bankFragment=`
in vec2 vUv,vWeather;
uniform sampler2D vapor;
out vec4 pixel;
void main(){
 vec4 c=texture(vapor,vUv);
 float edge=clamp(min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))*30.,0.,1.);
 float alpha=c.a*vWeather.x*edge;
 if(alpha<.012)discard;
 vec3 graded=c.rgb;
 float blue=smoothstep(.075,.28,c.b-max(c.r,c.g));
 float lit=smoothstep(.20,.62,c.b);
 graded*=mix(vec3(.72,.74,.88),vec3(1.),lit);
 graded+=vec3(.003,.035,.14)*blue*lit;
 float cool=.16+.10*vWeather.y;
 graded=mix(graded,graded*vec3(.68,.86,1.)+vec3(.012,.026,.068),cool);
 pixel=vec4(graded,alpha);
}`

function random(id,channel){
 const n=Math.sin(id*83.412+channel*23.913)*43758.5453
 return n-Math.floor(n)
}

const bankCount=12,spacing=19
function createBanks(texture,wind){
 const centers=new Float32Array(bankCount*4),shapes=new Float32Array(bankCount*4)
 const geometry=new Geometry({attributes:{
  position:{size:2,data:[-1,-1,1,-1,1,1,-1,1]},
  center:{size:4,data:centers,instanced:true,dynamic:true},
  shape:{size:4,data:shapes,instanced:true,dynamic:true}
 },index:new Uint16Array([0,1,2,0,2,3]),instances:bankCount})
 const node=new Node(geometry,material({vertex:bankVertex,fragment:bankFragment,uniforms:{wind,vapor:boxUniform(texture)},blend:'alpha',cull:'none',depthWrite:false}))
 node.cull=false;node.order=1;node.name='Windborne cumulus banks'
 function update(distance){
  // Integer IDs are attached to the route. Sort by those IDs before instancing so
  // every closer translucent edge blends over its neighbour as the skater passes.
  const segment=Math.floor(distance/spacing)
  for(let i=0;i<bankCount;i++){
   const id=segment+(bankCount-i-2)
   const z=distance-id*spacing-5+random(id,0)*5
   const sign=Math.abs(id%2)===0?-1:1
   const width=12+random(id,1)*17
   const centerX=sign*(width+16+random(id,2)*18)
   const height=width*(.27+random(id,3)*.13)
   const y=-height-4.5-random(id,4)*8
   const near=Math.max(0,Math.min(1,(-z+8)/15))
   const far=Math.max(0,Math.min(1,(z+183)/23))
   centers.set([centerX,y,z,width],i*4)
   shapes.set([height,near*far*(.34+.34*random(id,5)),sign,random(id,6)*2-1],i*4)
  }
  geometry.touch('center').touch('shape')
 }
 return {node,update}
}

function release(texture){
 texture?.dispose()
 texture?.data?.close?.()
}

export function createSky(){
 const root=new Node(),wind=boxUniform([0,0,0,0])
 root.name='Cobalt inversion'
 let dead=false,panorama=null,bankMap=null,dome=null,banks=null
 const ready=Promise.all([cloudscape,cumulus].map(url=>loadTexture(url,{srgb:false,wrap:'clamp',anisotropy:2}))).then(textures=>{
  if(dead){textures.forEach(release);return}
  panorama=textures[0];bankMap=textures[1]
  const shell=new Geometry({attributes:{position:{size:3,data:box(2,2,2)}}})
  dome=new Node(shell,material({vertex:skyVertex,fragment:skyFragment,uniforms:{survey:boxUniform(panorama),wind},cull:'none',depthTest:false,depthWrite:false}))
  dome.name='Solar horizon';dome.order=-1000;dome.cull=false
  banks=createBanks(bankMap,wind);banks.update(0)
  root.add(dome,banks.node)
 })
 return {
  root,ready,
  update(state){
   const t=state.time??0,d=state.distance??0
   wind.value=[t,d,0,0]
   banks?.update(d)
  },
  dispose(){
   dead=true
   dome?.geometry.dispose();banks?.node.geometry.dispose()
   release(panorama);release(bankMap)
  }
 }
}
