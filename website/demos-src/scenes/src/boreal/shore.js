import {Geometry,Node,loadTexture,material} from '@clarity-js/gl'
import {Batch,profile,tube,pebble,box} from '../seedpost/craftSolid.js'
import {auroraReflectionGLSL} from './sky.js'
import shoreImage from './lakeshore.webp'

const u=value=>({value})
const eyeHeight=1.6
const observer=[-1.40,0,-17.35]

function bankRelief(){
 const pos=[],idx=[],cols=160,rows=82
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const az=(i/cols-.5)*3.04
  const el=-.98+1.33*j/rows
  const distance=el<0?Math.min(75,eyeHeight/Math.max(.0001,-Math.sin(el))):75+8*Math.sin(el*6)
  pos.push(Math.sin(az)*Math.cos(el)*distance,eyeHeight+Math.sin(el)*distance,-Math.cos(az)*Math.cos(el)*distance)
  if(i&&j){const n=j*(cols+1)+i;idx.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)}
 }
 return new Geometry({attributes:{position:{size:3,data:new Float32Array(pos)}},index:new Uint16Array(idx)})
}

const surveyVertex=`
in vec3 position; uniform mat4 projectionMatrix,viewMatrix;
out vec3 world;
void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`
const surveyFragment=`
in vec3 world; uniform vec3 cameraPosition; uniform vec4 wind;
uniform sampler2D shoreline; out vec4 pixel;
`+auroraReflectionGLSL+`
void main(){
 vec3 rd=normalize(world-vec3(0.,1.6,0.));float az=atan(rd.x,-rd.z);
 float altitude=asin(clamp(rd.y,-1.,1.)),down=max(0.,-altitude);
 float dep=mix(2.62*down,.21+.61*(down-.08),smoothstep(.065,.102,down));
 vec2 uv=vec2(.5+az/2.29,.519+dep-1.59*max(0.,altitude));
 uv.x=1.-abs(1.-mod(uv.x,2.));uv.y=clamp(uv.y,.001,.999);
 vec4 s=texture(shoreline,uv);
 if(s.a<.205)discard;
 float river=smoothstep(.42,.745,s.a)*(1.-smoothstep(.775,.995,s.a));
 float snow=smoothstep(.78,.995,s.a);
 float l=dot(s.rgb,vec3(.26,.57,.17)),intensity=wind.z;
 float shimmer=(.78+.17*cos(az*5.+wind.x*.094+wind.y*.7)+.05*sin(world.x*.39+wind.x*.18));
 vec3 dark=s.rgb*vec3(.61,.69,.77);
 vec3 color=dark+vec3(.325,.005,.117)*l*intensity*shimmer;
 // The overcast albedo in the capture is lit again by the selected magnetic activity.
 vec3 frozen=s.rgb*vec3(.55,.57,.66)+l*mix(vec3(.10,.09,.12),vec3(.56,.105,.31),intensity)*shimmer;
 color=mix(color,frozen,snow);
 if(river>.001){
  // Project real water ripples in metres. Distant frequencies are integrated
  // through their footprint, keeping the far reflection continuous during panning.
  vec2 st=world.xz;float t=wind.x;
  vec2 slope=vec2(0.);
  vec2 k=vec2(.50,3.1);float a=dot(k,st)+.51*sin(st.x*.48)-t*1.19;
  slope+=k*(.013*cos(a)/(1.+3.8*fwidth(a)));
  k=vec2(-1.4,5.65);a=dot(k,st)+.69*sin(st.x*.63+st.y*.21)+t*1.47;
  slope+=k*(.009*cos(a)/(1.+3.7*fwidth(a)));
  k=vec2(1.8,10.75);a=dot(k,st)-t*2.12;
  slope+=k*(.0035*cos(a)/(1.+3.7*fwidth(a)));
  vec3 reflected=reflect(normalize(world-cameraPosition),normalize(vec3(-slope.x,1.,-slope.y)));
  reflected.y=max(.010,reflected.y);reflected=normalize(reflected);
  vec3 skyLight=auroraWater(reflected,t,wind.y,intensity);
  float rippleLight=.78+.22*cos(st.y*2.6+2.*slope.y-t*.61)/(1.+fwidth(st.y)*5.);
  vec3 base=texture(shoreline,uv+vec2(slope.x*.0025,slope.y*.004)).rgb;
  vec3 lake=base*vec3(.50,.57,.67)+skyLight*vec3(.67,.51,.60)*rippleLight;
  color=mix(color,lake,river);
 }
 // A dispersed contact shadow holds the witness against the granular snow.
 vec2 boot=(world.xz-vec2(-1.40,-17.35))*vec2(1.85,1.28);
 color*=1.-.29*exp(-dot(boot,boot)*2.8)*snow;
 pixel=vec4(color,1.);
}`

function photographer(){
 const b=new Batch(),coat=[.105,.090,.145],panel=[.070,.076,.114],leg=[.064,.075,.098],hood=[.142,.116,.155],boot=[.045,.050,.064],metal=[.13,.16,.18]
 // Slightly staggered hiking trousers, gaiters and the compressed folds of a down parka.
 for(const side of [-1,1]){
  const x=side*.102,z=side*.068
  pebble(b,[x,.091,z-.04],[.088,.089,.152],boot)
  tube(b,[[x,.15,z],[x-.008,.25,z],[x*.9,.48,z-.022],[x*.74,.74,z-.006],[x*.67,.85,.001]],[.071,.073,.081,.114,.112],leg,0,13)
 }
 profile(b,[0,0,0],[[.720,.203,.145],[.735,.211,.155],[.79,.215,.16],[.82,.197,.155],[.86,.211,.162],[.91,.207,.161],[.95,.197,.149],[.99,.214,.163],[1.04,.219,.164],[1.08,.208,.151],[1.13,.224,.165],[1.18,.231,.169],[1.225,.22,.155],[1.255,.218,.153],[1.30,.235,.163],[1.33,.243,.159],[1.37,.199,.136],[1.40,.112,.098]],coat,0,-.16,24)
 // Both hands are joined around a compact camera at eye height.
 tube(b,[[-.203,1.32,0],[-.258,1.21,.014],[-.287,1.097,-.078],[-.256,1.16,-.16],[-.151,1.36,-.22]],[.074,.104,.086,.076,.049],panel,0,13)
 tube(b,[[.202,1.324,0],[.254,1.24,.012],[.29,1.164,-.064],[.26,1.24,-.14],[.14,1.386,-.193]],[.079,.098,.087,.07,.049],coat,0,13)
 for(const side of [-1,1])pebble(b,[side*.115,1.393,-.205],[.054,.062,.060],boot)
 profile(b,[0,0,0],[[1.31,.137,.123],[1.37,.163,.144],[1.419,.151,.15],[1.445,.108,.108]],hood,0,-.2,20)
 profile(b,[0,0,-.015],[[1.40,.061,.061],[1.435,.082,.073],[1.473,.101,.098],[1.52,.102,.11],[1.571,.094,.103],[1.61,.05,.061]],panel,0,-.16,20)
 profile(b,[0,0,-.009],[[1.513,.108,.106],[1.527,.117,.114],[1.552,.116,.113],[1.562,.105,.106],[1.600,.103,.101],[1.637,.078,.080],[1.658,.036,.039],[1.663,.011,.011]],hood,0,-.1,19)
 // Hiking pack silhouette, two load straps, and a chest-height travel tripod.
 profile(b,[.012,0,.128],[[.884,.109,.058],[.931,.15,.080],[1.00,.152,.094],[1.166,.150,.10],[1.205,.139,.089],[1.236,.102,.057]],panel,0,-.10,17)
 for(const side of [-1,1])tube(b,[[side*.105,.949,.195],[side*.117,1.120,.208],[side*.113,1.211,.19],[side*.119,1.285,.134]],[.009,.010,.010,.011],hood,0,5)
 box(b,[.035,1.42,-.23],[.17,.116,.078],boot,0,-.04)
 tube(b,[[.045,1.42,-.23],[.045,1.42,-.326]],[.042,.047],metal,0,12)
 tube(b,[[.041,1.397,-.244],[.045,.991,-.253]],[.009,.011],metal,0,7)
 for(const foot of [[-.26,.02,-.09],[.37,.02,-.14],[.011,.02,-.6]])tube(b,[[.045,1.166,-.253],foot],[.012,.007],metal,0,7)
 const geometry=b.geometry()
 const vertex=`in vec3 position,normal,paint;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 n,col;void main(){n=normal;col=paint;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
 const fragment=`in vec3 n,col;uniform vec4 wind;out vec4 pixel;void main(){vec3 N=normalize(n);float rim=pow(1.-abs(N.z),2.7);float top=max(N.y,0.);float edge=max(dot(N,normalize(vec3(-.65,.54,-.6))),0.);pixel=vec4(col*(.48+.39*top)+vec3(.18,.037,.109)*(.43*edge+.32*rim)*wind.z,1.);}`
 return {geometry,vertex,fragment}
}

export function createShore(){
 const root=new Node(),wind=u([0,0,.74,0]),plate=u(null),relief=bankRelief(),figure=photographer()
 const terrain=new Node(relief,material({vertex:surveyVertex,fragment:surveyFragment,uniforms:{wind,shoreline:plate},cull:'none'}))
 terrain.name='Norwegian lake, open water and snowfield';terrain.cull=false;terrain.visible=false;terrain.order=-100
 const witness=new Node(figure.geometry,material({vertex:figure.vertex,fragment:figure.fragment,uniforms:{wind},cull:'none'}))
 witness.name='Photographer on the snow';witness.position=observer;witness.rotation=[0,-.23,0];witness.cull=false;witness.order=2
 root.add(terrain,witness)
 let dead=false
 const free=tex=>{tex?.dispose();tex?.data?.close?.()}
 const ready=loadTexture(shoreImage,{srgb:false,wrap:'clamp',anisotropy:4}).then(texture=>{
  if(dead)free(texture)
  else{plate.value=texture;terrain.visible=true}
 })
 return {root,ready,update(s){wind.value=[s.time??0,s.formation??0,s.intensity??.74,0]},
  dispose(){dead=true;free(plate.value);relief.dispose();figure.geometry.dispose()}}
}
