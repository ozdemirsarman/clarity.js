import {Node,Geometry,material} from '@clarity-js/gl'
import {Batch,profile,box as block,tube,TAU} from '../seedpost/craftSolid.js'
const red=[.84,.208,.075],cream=[.89,.82,.64],rubber=[.107,.148,.144],zinc=[.55,.62,.61],iron=[.252,.292,.288],solar=[.078,.137,.197],lens=[.98,.58,.16]
function drum(b,x,z,levels,color,kind=1,vertices=54){
 profile(b,[x,0,z],levels.map(([y,r])=>[y,r,r]),color,kind,0,vertices)
}
function pipe(b,pts,r,c=zinc,k=3){tube(b,pts,pts.map(()=>r),c,k,8)}
function ring(b,x,y,z,R,r,col,k=3,count=48){
 const pts=Array.from({length:count+1},(_,i)=>[x+Math.cos(i*TAU/count)*R,y,z+Math.sin(i*TAU/count)*R])
 pipe(b,pts,r,col,k)
}
function buoyBody(){
 const b=new Batch()
 // Tapered, ballasted float with marine growth at its waterline, welded seams,
 // a rubbed rubber fender, an inset non-slip deck and hot-dipped deck fittings.
 drum(b,0,0,[[-.78,.12],[-.71,.38],[-.51,.62],[-.24,.78],[.09,.79],[.17,.77],[.18,.73]],rubber,2)
 drum(b,0,0,[[.085,.785],[.16,.796],[.59,.693],[.70,.611],[.714,.586],[.714,.001]],red)
 for(const [y,r] of [[.13,.80],[.18,.791],[.43,.741],[.67,.632]])ring(b,0,y,0,r,.012,y<.2?rubber:red,y<.2?2:1)
 drum(b,0,0,[[.708,.565],[.724,.551],[.724,.001]],iron,2)
 for(let i=0;i<12;i++){
  const a=i*TAU/12,x=Math.cos(a)*.57,z=Math.sin(a)*.57
  drum(b,x,z,[[.71,.023],[.732,.024],[.743,.016]],zinc,3,6)
 }
 for(let i=0;i<3;i++){
  const a=TAU*i/3+.34,dx=Math.cos(a),dz=Math.sin(a)
  pipe(b,[[dx*.64,.45,dz*.64],[dx*.68,.74,dz*.68],[dx*.66,.86,dz*.66],[dx*.57,.88,dz*.57],[dx*.49,.81,dz*.49]],.022,iron)
 }
 // Three truss legs with real cross-bracing rather than a transparent card.
 const corners=[],angle=.35
 for(let i=0;i<3;i++){
  const a=angle+i*TAU/3;corners.push([Math.cos(a),Math.sin(a)])
 }
 const P=(c,y,r)=>[c[0]*r,y,c[1]*r]
 for(let i=0;i<3;i++){
  const c=corners[i],j=corners[(i+1)%3]
  drum(b,.30*c[0],.30*c[1],[[.721,.08],[.753,.082],[.762,.063]],cream,6,9)
  pipe(b,[P(c,.75,.30),P(c,1.71,.148),P(c,2.00,.14)],.038,cream,6)
  pipe(b,[P(c,.81,.294),P(j,1.50,.18)],.017,zinc)
  pipe(b,[P(j,.81,.294),P(c,1.50,.18)],.015,zinc)
  pipe(b,[P(c,1.55,.18),P(j,1.55,.18)],.022,cream,6)
 }
 // Tilted marine solar panels with cell etching and raised aluminium frames.
 for(const angle of [.98,3.22]){
  const n=[Math.cos(angle),Math.sin(angle)],right=[-n[1],n[0]]
  function point(x,y){const r=.355-.080*y;return [n[0]*r+right[0]*x,1.20+y,n[1]*r+right[1]*x]}
  const corners=[point(-.218,-.234),point(.218,-.234),point(.218,.234),point(-.218,.234)]
  b.face(corners,solar,4,1,[[0,0],[1,0],[1,1],[0,1]],[n[0],.08,n[1]])
  pipe(b,[...corners,corners[0]],.012,zinc)
  for(let y of [-.20,.20])pipe(b,[[n[0]*.16,1.19+y,n[1]*.16],point(0,y)],.015,iron)
 }
 drum(b,0,0,[[1.97,.17],[1.995,.19],[2.04,.19],[2.052,.118]],iron,3)
 drum(b,0,0,[[2.034,.111],[2.077,.124],[2.21,.108],[2.251,.08],[2.26,.001]],lens,5)
 for(let i=0;i<4;i++){const a=i*TAU/4+.1,c=Math.cos(a),s=Math.sin(a);pipe(b,[[c*.142,2.025,s*.142],[c*.132,2.222,s*.132],[c*.078,2.27,s*.078]],.010,iron)}
 ring(b,0,2.24,0,.116,.010,iron)
 pipe(b,[[-.165,1.83,.10],[-.188,2.0,.12],[-.205,2.64,.13]],.009,zinc)
 drum(b,-.205,.13,[[2.62,.018],[2.657,.018],[2.665,.004]],rubber,2,8)
 // Two small anemometer cups carried by a separate bearing above the lantern.
 pipe(b,[[0,2.255,0],[0,2.35,0]],.011,zinc)
 for(let i=0;i<3;i++){const a=i*TAU/3+.31,x=Math.cos(a)*.119,z=Math.sin(a)*.119;pipe(b,[[0,2.346,0],[x,2.346,z]],.007,zinc);drum(b,x,z,[[2.329,.014],[2.35,.026],[2.362,.024]],rubber,2,9)}
 return b.geometry()
}
function drifterBody(){
 const b=new Batch(),orange=[.98,.43,.095]
 drum(b,0,0,[[-.21,.090],[-.140,.218],[.033,.255],[.105,.244],[.18,.17],[.202,.095],[.202,.001]],orange,1,34)
 ring(b,0,.015,0,.254,.024,rubber,2)
 drum(b,0,0,[[.161,.168],[.188,.146],[.192,.131]],cream,6,34)
 pipe(b,[[0,.189,0],[0,.646,0]],.012,zinc)
 b.face([[0,.61,0],[.194,.566,.015],[.014,.485,.011]],cream,6,1)
 drum(b,0,0,[[.20,.077],[.232,.075],[.266,.054],[.277,.001]],lens,5,22)
 return b.geometry()
}
const metalVertex=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 wp,norm,tint,local;out vec4 tag;
void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;local=position;norm=normalize(mat3(modelMatrix)*normal);tint=paint;tag=spec;gl_Position=projectionMatrix*viewMatrix*w;}`
const metalFragment=`
in vec3 wp,norm,tint,local;in vec4 tag;uniform vec3 cameraPosition;uniform vec4 lightState;out vec4 pixel;
float hash(vec2 p){vec3 q=fract(vec3(p.x,p.y,p.x)*.1031);q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float rect(vec2 p,vec2 r){return 1.-smoothstep(-.006,.003,max(abs(p.x)-r.x,abs(p.y)-r.y));}
float stencil(vec2 p){
 float frame=rect(p-vec2(-.20,0.),vec2(.135,.225))*(1.-rect(p-vec2(-.20,0.),vec2(.075,.157)));
 frame*=smoothstep(.008,.025,abs(p.y));
 float seven=max(rect(p-vec2(.135,.20),vec2(.15,.029)),rect(vec2(p.x-(.12+p.y*.40),p.y),vec2(.030,.21)));
 return max(frame,seven);
}
void main(){
 float m=lightState.y,t=lightState.x;vec3 N=normalize(norm),V=normalize(cameraPosition-wp),sun=m>.5&&m<1.5?normalize(vec3(.40,.235,-.9)):normalize(vec3(.66,.345,-.76));
 float light=max(dot(N,sun),0.),edge=pow(1.-max(dot(N,V),0.),3.7),gloss=0.;
 vec3 c=tint;
 vec2 p=vec2(atan(local.z,local.x),local.y);float grit=hash(floor(p*540.));
 if(tag.x<1.5){
  float rubbed=smoothstep(.81,.975,grit)*(.40+.57*pow(.5+.5*sin(p.x*14.+local.y*3.4),9.));
  c=mix(c,vec3(.63,.44,.26),rubbed*.51);
  if(local.y>.27&&local.y<.59){
   float arc=atan(local.x,local.z);vec2 type=vec2(arc*2.42,(local.y-.431)*3.50);
   c=mix(c,vec3(.95,.85,.61),stencil(type)*(.82+.16*grit));
  }
  gloss=.20;
 }else if(tag.x<2.5){c*=.74+.36*grit;gloss=.28;}
 else if(tag.x<3.5){gloss=.88;c*=.9+.11*grit;}
 else if(tag.x<4.5){
  vec2 cell=abs(fract(tag.zw*vec2(6.,9.))-.5);
  float line=smoothstep(.42,.49,max(cell.x,cell.y));
  c=mix(c,vec3(.39,.53,.61),line*.65);gloss=.90;
 }else if(tag.x<5.5){gloss=.9;c=mix(c,vec3(1.,.88,.46),.42+.28*sin(local.y*105.));}
 float wet=1.-smoothstep(.0,.16,local.y);
 float specular=pow(max(dot(N,normalize(V+sun)),0.),mix(21.,75.,gloss));
 vec3 shading=vec3(.38,.48,.54)+vec3(.15,.17,.17)*(.5+.5*N.y)+vec3(.75,.64,.47)*light;
 if(m>.5&&m<1.5)shading=vec3(.10,.17,.26)+vec3(.38,.46,.62)*light;
 if(m>1.5)shading=vec3(.48,.57,.61)+vec3(.31,.32,.33)*(.5+.5*N.y);
 c*=shading*(1.-wet*.16);c+=vec3(.65,.72,.74)*specular*gloss+.075*edge;
 if(tag.x>4.5&&tag.x<5.5){float pulse=pow(.5+.5*cos(t*2.48),13.);c+=vec3(1.,.48,.10)*pulse*(m>.5?1.25:.55);}
 pixel=vec4(clamp(c,0.,1.),1.);
}`
const glareVertex=`
in vec2 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 lightState;out vec2 uv;out float pulse;
void main(){vec4 p=viewMatrix*modelMatrix*vec4(0.,2.14,0.,1.);pulse=pow(.5+.5*cos(lightState.x*2.48),13.);p.xy+=position*(.23+.29*pulse);uv=position;gl_Position=projectionMatrix*p;}`
const glareFragment=`in vec2 uv;in float pulse;uniform vec4 lightState;out vec4 pixel;void main(){float a=exp(-dot(uv,uv)*7.)*(1.-smoothstep(.50,1.,length(uv)));pixel=vec4(vec3(.88,.41,.11)*a*pulse*(lightState.y>.5?.86:.10),0.);}`
export function createInstruments(){
 const lightState={value:[0,0,0,0]},mat=material({vertex:metalVertex,fragment:metalFragment,uniforms:{lightState},cull:'none'})
 const data=buoyBody(),small=drifterBody(),root=new Node(),main=new Node(data,mat)
 main.name='Number 07 · autonomous sea station';main.cull=false;root.add(main)
 const disc=new Geometry({attributes:{position:{size:2,data:[-1,-1,1,-1,1,1,-1,1]}},index:new Uint16Array([0,1,2,0,2,3])})
 const glow=new Node(disc,material({vertex:glareVertex,fragment:glareFragment,uniforms:{lightState},cull:'none',blend:'add',depthWrite:false}))
 glow.name='Rotating amber warning light';glow.cull=false;glow.order=30;main.add(glow)
 const drifters=Array.from({length:5},(_,i)=>{const n=new Node(small,mat);n.name='Surface drifter '+(i+1);n.visible=false;n.cull=false;root.add(n);return n})
 return {root,main,drifters,mode(t,m){lightState.value=[t,m,0,0]},dispose(){data.dispose();small.dispose();disc.dispose()}}
}
