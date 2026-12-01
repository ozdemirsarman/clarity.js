import { Geometry, Node, material } from '@clarity-js/gl'
import { Mesh, TAU, between, rng, unit } from './mesh.js'
import { woodland } from './woodland.js'
import { optics,surfaceV } from './shader.js'

const backgroundV=`
in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 vPlane;
void main(){vPlane=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`
const backgroundF=`
in vec2 vPlane;uniform vec4 uLook;uniform sampler2D uWood;out vec4 pixel;
${optics}
void main(){
 float t=uLook.z;
 vec2 uv=vPlane/vec2(16.,11.2)+.5;
 uv+=vec2(sin(uv.y*22.+t*.36)*.00072,cos(uv.x*18.+t*.20)*.00050);
 vec3 c=texture(uWood,uv).rgb;
 float edge=dot((uv-.5)*vec2(1.1,1.),(uv-.5)*vec2(1.1,1.));
 c*=1.-.53*smoothstep(.04,.48,edge);
 c=weatherS(c,uLook.x);
 pixel=vec4(c,1.);
}`

const forestF=`
in vec3 vP,vN,vLocal;in vec2 vUv;in vec4 vTag;
uniform vec4 uLook;uniform vec3 cameraPosition;out vec4 pixel;
${optics}
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=normalize(vec3(-.65,.70,.32));
 float s=vTag.y,k=vTag.x,light=max(.0,dot(N,L)),rim=pow(1.-max(.0,dot(V,N)),2.);
 vec3 c;
 if(k<.5){
  vec2 cell=vec2(vUv.x*17.,vUv.y*21.);
  float distortion=fbS(cell*vec2(.65,.67)+s)*1.8+.17*sin(cell.y*2.);
  float fold=abs(fract(cell.x+distortion)-.5);
  float fissure=smoothstep(.035,.235,fold);
  float pit=fbS(vec2(cell.x*3.1,cell.y*5.2)+s*4.);
  float chips=noiseS(vec2(cell.x*11.,cell.y*18.));
  float xlight=smoothstep(.15,.88,N.x+.40);
  vec3 bark=mix(vec3(.027,.016,.010),vec3(.253,.117,.052),(.23+.77*pit)*(.29+.71*fissure));
  float plates=fbS(vec2(cell.x*6.,cell.y*2.5)+2.7);
  float crossCut=exp(-22.*abs(fract(cell.y*1.05+.33*sin(cell.x)+pit*.9)-.45));
  bark*=.55+.52*plates-.31*crossCut;
  bark+=vec3(.084,.063,.041)*exp(-pow((fold-.22)/.12,2.))*(.2+.8*pit);
  float bloom=fbS(vec2(cell.x*.91,cell.y*2.3)+vec2(53.6,14.1))+N.y*.065;
  float lichen=smoothstep(.55,.65,bloom+.055*chips-.045*(1.-fissure));
  vec3 moss=mix(vec3(.051,.083,.018),vec3(.263,.296,.115),chips);
  c=mix(bark,moss,lichen*(.53+.40*chips));
  c*=.44+.78*light+.14*xlight;
  c+=vec3(.75,.531,.251)*rim*(.17+.25*light);
 }else if(k<1.5){
  float vein=exp(-abs(vUv.x)*28.);
  float net=abs(fract(vUv.y*7.-.86*abs(vUv.x))-.5);
  float lateral=1.-smoothstep(.02,.13,net);
  float grain=noiseS(vP.xy*105.);
  vec3 leaf=mix(vec3(.118,.190,.060),vec3(.463,.477,.143),vTag.z);
  c=leaf*(.63+.22*grain+.13*(1.-abs(vUv.x)));
  c=mix(c,vec3(.512,.549,.211),vein*.52+lateral*.24);
  c*=.61+.47*abs(dot(N,L));c+=vec3(.429,.304,.112)*pow(abs(vUv.x),5.)*.35;
 }else{
  float t=vUv.y;c=mix(vec3(.173,.250,.079),vec3(.486,.522,.196),t)*(.66+.24*vTag.y);
 }
 c=weatherS(c,uLook.x);
 pixel=vec4(c,1.);
}`

function twig(m,points,seed,segments,sides=22){
 const p=[]
 for(let j=0;j<points.length-1;j++){
  const start=points[j],end=points[j+1]
  for(let i=0;i<segments;i++){
   const t=i/segments,q=between(start,end,t)
   const hump=Math.sin(Math.PI*t)
   q[0]+=.018*hump*Math.sin(j*1.62+seed);q[2]+=.015*hump*Math.cos(j+seed)
   p.push(q)
  }
 }
 p.push(points.at(-1));m.tube(p,0,seed,sides,null,sides>12?.075:.03)
 return p
}
function leaf(m,base,dx,dy,dz,width,seed,variant){
 // Toothed margins, a raised midrib and bowed tips identify the leaves at close focus.
 const N=14,mag=Math.hypot(dx,dy),nx=-dy/mag,ny=dx/mag
 const start=m.p.length/3
 for(let j=0;j<=N;j++){
  const t=j/N,mid=[base[0]+dx*t,base[1]+dy*t-.08*mag*t*t,base[2]+dz*t+.065*mag*Math.sin(Math.PI*t)]
  for(let k=-1;k<=1;k++){
   const tooth=j%2?.88:1.04,w=width*Math.pow(Math.sin(Math.PI*t),.75)*tooth
   m.vertex([mid[0]+k*nx*w,mid[1]+k*ny*w,mid[2]-Math.abs(k)*w*.27],[nx*k*.21,ny*k*.21,.95],[k,t],[1,seed,variant,0])
   if(j&&k>-1){const i=start+j*3+k+1;m.strip(i-4,i-3,i,i-1)}
  }
 }
}
function sprig(m,base,dx,dy,z,random){
 const end=[base[0]+dx,base[1]+dy,base[2]+z]
 const run=twig(m,[[...base,.021],[base[0]+dx*.48,base[1]+dy*.56,base[2]+z*.6,.012],[...end,.003]],random()*88,3,7)
 for(let j=1;j<run.length;j++){
   const p=run[j],side=j%2?1:-1,t=j/(run.length-1),size=(.16+.30*random())*(1.-.55*t)
   const angle=Math.atan2(dy,dx)+side*(.66+.49*random())
   leaf(m,p,Math.cos(angle)*size,Math.sin(angle)*size,.07*random()-.016,size*(.204+.073*random()),random(),random())
 }
}
export function createForest(uniforms){
 const root=new Node(),rnd=rng(27104),m=new Mesh()
 const bark=twig(m,[[-3.98,-4.2,-.67,.56],[-3.02,-2.58,-.62,.46],[-2.70,-1.23,-.50,.397],[-2.62,-.54,-.39,.36],[-2.53,-.11,-.35,.342],[-2.42,.33,-.44,.322],[-2.15,1.13,-.41,.28],[-1.61,2.38,-.32,.225],[-.74,3.62,-.44,.155],[.04,4.35,-.59,.080]],4,7,36)
 twig(m,[[-2.69,-1.19,-.50,.19],[-2.98,-.60,-.42,.154],[-3.26,-.06,-.52,.115],[-3.46,.73,-.59,.086],[-3.95,1.59,-.69,.058],[-4.63,2.40,-.89,.036]],24,6,21)
 twig(m,[[-2.17,1.11,-.40,.101],[-2.48,1.34,-.42,.084],[-2.89,1.76,-.49,.074],[-3.42,2.18,-.40,.051],[-4.02,2.32,-.48,.025]],15,5,14)
 twig(m,[[2.37,-3.78,-.35,.088],[2.73,-2.04,-.18,.077],[2.91,-.56,-.11,.059],[3.51,.84,-.28,.042],[4.10,2.46,-.38,.018]],21,5,14)
 twig(m,[[2.90,-.56,-.11,.035],[2.71,.23,-.13,.019],[2.86,.76,-.15,.008]],10,5,11)
 twig(m,[[-3.90,-4.05,-.65,.10],[-2.71,-3.69,-.53,.075],[-1.62,-3.50,-.46,.050],[-.65,-3.26,-.29,.025],[-.27,-3.15,-.23,.008]],72,5,12)
 // Close moss grows in irregular islands along the lit edge of the bark.
 for(let i=0;i<1450;i++){
   const t=Math.floor(rnd()*(bark.length-1)),p=between(bark[t],bark[t+1],rnd()),a=rnd()*TAU
   if(Math.sin(t*.77+Math.sin(a*2.))<-.11)continue
   const n=[Math.cos(a),.22,Math.sin(a)],w=.003+.008*rnd(),len=.013+.04*rnd()
   const x=p[0]+p[3]*n[0]*1.01,y=p[1],z=p[2]+p[3]*n[2]*1.01
   const start=m.p.length/3
   m.vertex([x-w,y,z],n,[0,0],[2,rnd(),0,0]);m.vertex([x+w,y,z],n,[1,0],[2,rnd(),0,0])
   m.vertex([x+len*n[0],y+len*(.3+rnd()),z+len*n[2]],n,[.5,1],[2,rnd(),0,0]);m.indices.push(start,start+1,start+2)
 }
 for(const b of [[-1.68,2.25,-.26,.78,.40],[-2.38,.53,-.34,-.84,.64],[-2.71,-1.23,-.41,.48,.56],[-2.97,-2.41,-.45,-.55,.70],[-2.49,-.11,-.40,.50,.62],[-2.16,1.14,-.40,.57,.16],[2.67,-2.28,-.12,.75,.31],[3.04,-.23,-.14,.52,.61],[2.76,.46,-.13,-.30,.32],[3.50,.77,-.27,.76,-.04]])sprig(m,b.slice(0,3),b[3],b[4],.028,rnd)
 const vegetation=m.geometry(),tree=new Node(vegetation,material({vertex:surfaceV,fragment:forestF,uniforms,cull:'none'}))
 tree.name='Branches with moss, bark and leaves';root.add(tree)
 const back=new Geometry({attributes:{position:{data:new Float32Array([-48,-35,-5.8,48,-35,-5.8,48,35,-5.8,-48,-35,-5.8,48,35,-5.8,-48,35,-5.8])}}})
 const environment=woodland()
 const canopy=new Node(back,material({vertex:backgroundV,fragment:backgroundF,uniforms:{...uniforms,uWood:{value:environment}},cull:'none'}))
 canopy.name='The grove out of focus, and its bokeh';root.add(canopy)
 return {root,environment,dispose(){vegetation.dispose();back.dispose();environment.dispose()}}
}
