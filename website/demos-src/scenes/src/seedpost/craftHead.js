import {Geometry,Node,material} from '@clarity-js/gl'
import {TAU,add,mul,unit,blend,random,frameAround,tube,pebble} from './craftSolid.js'

const centre=[0,3.15,0], golden=Math.PI*(3-Math.sqrt(5))
const filamentV=`
in vec3 position,startHair,bendHair,endHair;
in vec4 silk;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 uWeather;
out vec4 thread;out float edge,coverage;
vec3 flex(vec3 p){
  vec3 r=p-vec3(0.,3.15,0.);
  float radius=length(r),outer=smoothstep(.42,1.42,radius);
  float ripple=sin(uWeather.x*2.1+4.7*r.y+3.8*r.z)+.37*sin(uWeather.x*3.7-9.4*r.x);
  return p+vec3(.029*ripple,.006*ripple,.011*sin(uWeather.x*1.4+4.8*r.x))*outer*(.34+uWeather.y*1.35+1.7*uWeather.z);
}
void main(){
  float t=position.y,s=1.-t;
  vec3 p=s*s*startHair+2.*s*t*bendHair+t*t*endHair;
  vec3 dir=normalize(s*(bendHair-startHair)+t*(endHair-bendHair));
  vec4 view=viewMatrix*modelMatrix*vec4(flex(p),1.);
  vec3 vdir=mat3(viewMatrix*modelMatrix)*dir;
  vec2 normal=vec2(-vdir.y,vdir.x)/max(.001,length(vdir.xy));
  float trueWidth=silk.x*mix(1.,.39,t*t),halfWidth=max(trueWidth,-view.z*.00091);
  view.xy+=normal*position.x*halfWidth;
  gl_Position=projectionMatrix*view;
  vec3 radial=normalize(p-vec3(0.,3.15,0.));
  float key=.5+.5*dot(radial,normalize(vec3(.62,.74,-.32)));
  float lit=clamp(.77*smoothstep(.08,.88,key)+.28*silk.z,0.,1.);
  vec3 cool=vec3(.110,.153,.183),cream=mix(vec3(1.16,1.09,.936),vec3(1.13,1.24,1.31),uWeather.w*.32);
  vec3 ivory=mix(cool,cream,lit)*(.74+.34*silk.z);
  vec3 root=mix(vec3(.063,.047,.033),vec3(.39,.326,.202),key);
  float ivoryAmount=silk.w<.75?mix(.035,.84,smoothstep(.01,.60,t)):silk.w;
  thread=vec4(mix(root,ivory,ivoryAmount),silk.y*mix(.60,.99,smoothstep(.13,.76,key)));
  edge=position.x;coverage=min(1.,trueWidth/halfWidth);
}`
const filamentF=`in vec4 thread;in float edge,coverage;out vec4 pixel;
void main(){float a=(1.-smoothstep(.40,1.,abs(edge)))*thread.a*coverage;
 if(a<.012)discard;pixel=vec4(thread.rgb,a);}`
const attribute=(data,size)=>({data:new Float32Array(data),size,instanced:true})
export function buildHead(solid,uniforms){
  const rand=random(238412),start=[],mid=[],end=[],silk=[]
  function strand(a,b,c,w,alpha,light,white){
    start.push(...a);mid.push(...b);end.push(...c);silk.push(w,alpha,light,white)
  }
  pebble(solid,centre,[.192,.194,.195],[.052,.035,.025],2)
  const seeds=177
  for(let i=0;i<seeds;i++){
    const sy=1-2*(i+.5)/seeds,az=i*golden+(rand()-.5)*.13,ring=Math.sqrt(1-sy*sy)
    const d=unit([ring*Math.cos(az),sy+(rand()-.5)*.029,ring*Math.sin(az)])
    const [U,V]=frameAround(d),oh=TAU*rand(),side=add(mul(U,Math.cos(oh)),mul(V,Math.sin(oh)))
    const pos=(r,l=0)=>add(centre,add(mul(d,r),mul(side,l)))
    const reach=.89+.18*rand(),bend=.017+(rand()-.5)*.075
    const husk=.191+.028*rand(), base=pos(.164),rib=pos(husk*.95),neck=pos(husk+.037,bend*.15),umbel=pos(reach,bend)
    const nut=blend([.019,.012,.009],[.105,.067,.038],rand())
    tube(solid,[base,pos(.181),rib,pos(husk),neck],[.014,.023,.021,.011,.003],nut,2,7)
    strand(neck,pos((reach+husk)*.52,bend*.25),umbel,.0054+.00175*rand(),.77+.16*rand(),rand(),.48)
    const phase=rand()*TAU,count=22+Math.floor(12*rand()),spread=.19+.085*rand(),curl=(rand()-.4)*.67
    for(let j=0;j<count;j++){
      const a=phase+TAU*(j+.41*rand())/count,lat=add(mul(U,Math.cos(a)),mul(V,Math.sin(a)))
      const tipDir=add(mul(U,Math.cos(a+curl*.34)),mul(V,Math.sin(a+curl*.34)))
      const reachOut=spread*(.68+.55*rand()),raise=.17+.14*rand(),extra=(rand()-.46)*.062
      const ctrl=add(umbel,add(mul(d,raise*.34),mul(lat,reachOut*.71)))
      const tip=add(umbel,add(mul(d,raise),mul(tipDir,reachOut+extra)))
      const lit=rand(),w=.0022+.00255*rand()
      strand(umbel,ctrl,tip,w,.78+.16*rand(),lit,1.)
      if(j%3===0){
        const part=add(mul(umbel,.09),add(mul(ctrl,.42),mul(tip,.49)))
        const end2=add(tip,add(mul(tipDir,.025),mul(side,.016+.016*rand())))
        strand(part,add(part,mul(d,.055)),end2,w*.58,.59,lit,.98)
      }
    }
  }
  const strip=[],idx=[]
  for(let j=0;j<=3;j++){
    strip.push(-1,j/3,0,1,j/3,0)
    if(j){const k=j*2;idx.push(k-2,k-1,k,k,k-1,k+1)}
  }
  const geometry=new Geometry({attributes:{position:{data:strip,size:3},startHair:attribute(start,3),bendHair:attribute(mid,3),endHair:attribute(end,3),silk:attribute(silk,4)},index:new Uint16Array(idx),instances:silk.length/4})
  const node=new Node(geometry,material({vertex:filamentV,fragment:filamentF,uniforms,cull:'none',blend:'alpha',depthTest:true,depthWrite:false}))
  node.name='Silken pappi and long pale beaks';node.cull=false;node.order=32
  return node
}
