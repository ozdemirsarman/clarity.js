import { material, Node } from '@clarity-js/gl'
import { Mesh, TAU, add, between, mul, rng, unit } from './mesh.js'
import { optics, surfaceV } from './shader.js'

const fragment=`
in vec3 vP,vN,vLocal;in vec2 vUv;in vec4 vTag;
uniform vec4 uLook,uWalk;uniform vec3 cameraPosition;
out vec4 pixel;
${optics}
void main(){
 float k=vTag.x;
 vec3 P=vLocal,N=normalize(vN),V=normalize(cameraPosition-vP);
 vec3 L=normalize(vec3(-.68,.70,.48)),H=normalize(L+V);
 float ndl=max(0.,dot(N,L)),rim=pow(1.-max(0.,dot(N,V)),2.0);
 float fiber=fbS(P.xy*91.+P.z*62.),fine=noiseS(P.xy*630.+P.z*398.);
 vec3 umber=vec3(.10,.039,.023),rust=vec3(.67,.283,.094),cream=vec3(1.02,.84,.56),ink=vec3(.022,.017,.015);
 vec3 coat=umber;
 float shin=.21;
 if(k<.5){
   vec2 q=vec2(P.x/.146,(P.y+.098)/.214);
   float y=q.y,x=abs(q.x);
   float undulate=.036*sin(y*27.)+.020*sin(y*53.)+.035*(fiber-.5);
   float leaf=.28+.17*sin((y+.95)*1.9)+undulate;
   float folium=1.-smoothstep(leaf-.035,leaf+.010,x);
   coat=mix(vec3(.81,.314,.061),vec3(.194,.049,.019),folium);
   float scallop=1.-smoothstep(.013,.073,abs(x-leaf));
   coat=mix(coat,cream,scallop*.80);
   float spine=(1.-smoothstep(.030,.085,abs(q.x+.020*sin(y*16.))))*(1.-smoothstep(.55,.86,abs(y+.01)));
   float crossbar=(1.-smoothstep(.015,.067,abs(y-.22+.12*q.x*q.x)))*(1.-smoothstep(.30,.48,x));
   float spot=0.;
   for(int i=0;i<4;i++){
     float a=float(i);vec2 d=(vec2(x,y)-vec2(.49+.11*cos(a*1.5),-.52+a*.29))*vec2(1.,1.5);
     spot=max(spot,1.-smoothstep(.036,.110,length(d)));
   }
   float ivory=max(max(spine,crossbar),spot);
   coat=mix(coat,cream,ivory*smoothstep(.10,.33,fiber));
   float chev=1.-smoothstep(.035,.14,abs(fract(3.1*(y+.45*x))-.53));
   coat*=.75+.25*fiber-.15*chev*folium;
   coat=mix(umber,coat,smoothstep(-.64,.25,N.z));
 }else if(k<1.5){
   float hairs=sin(112.*vUv.x+7.*sin(8.*vUv.y)+14.*fiber);
   float eyeBand=1.-smoothstep(.18,.78,abs(P.x)/.111);
   coat=mix(vec3(.525,.304,.146),vec3(.209,.127,.083),eyeBand);
   coat*=.79+.21*hairs;shin=.32;
 }else if(k<2.5){coat=vec3(.011,.018,.019);shin=1.8;}
 else if(k<3.5){coat=mix(vec3(.116,.061,.044),vec3(.37,.212,.099),fiber);shin=.43;}
 else if(k<9.5){coat=vec3(.58,.412,.226);shin=.08;}
 else if(k<10.5){
   float t=vTag.z;
   float band=sin(t*37.+vTag.y*.33)+.32*sin(t*81.+vTag.y);
   coat=mix(ink,mix(vec3(.40,.203,.073),cream,.34+.48*fiber),smoothstep(-.29,.13,band));
   float joint=1.-smoothstep(.013,.047,min(abs(t-.39),abs(t-.69)));
   coat=mix(coat,vec3(.179,.089,.044),joint);
   shin=.35;
 }else{coat=mix(rust,cream,.34);shin=.15;}
 coat*=.78+.26*fiber+.12*fine;
 float shine=pow(max(.0,dot(N,H)),k>1.5&&k<2.5?55.:22.)*shin;
 vec3 c=coat*(.235+.93*ndl)+vec3(1.,.80,.42)*shine+vec3(.57,.35,.18)*rim*(.11+.47*ndl);
 c=weatherS(c,uLook.x);
 if(k<1.5)c+=vec3(.09,.096,.105)*uLook.x*.25*rim;
 pixel=vec4(c,1.);
}`
const footPlan=[
 [[.083,.134,.133],[.153,.234,.193],[.320,.390,.200],[.319,.589,.048],[.365,.683,-.004]],
 [[.093,.110,.118],[.210,.163,.175],[.438,.241,.189],[.535,.351,.041],[.657,.389,-.003]],
 [[.091,.065,.110],[.167,.028,.152],[.383,-.010,.158],[.470,-.179,.033],[.563,-.205,-.003]],
 [[.088,.027,.111],[.157,-.080,.176],[.280,-.282,.189],[.331,-.427,.059],[.450,-.533,-.004]]
]
function segmentPoints(a,b,ra,rb,part){
 const result=[]
 for(let j=0;j<=8;j++){
   const t=j/8,point=between(a,b,t)
   point[2]+=.010*Math.sin(t*Math.PI)*(part===2?-1:1)
   point.push((ra*(1.-t)+rb*t)*(.91+.12*Math.sin(Math.PI*t)))
   result.push(point)
 }
 return result
}
export function createSpider(uniforms){
 const m=new Mesh(),random=rng(1467)
 m.ball([0,-.094,.157],[.148,.22,.117],0,0,27,36,d=>[.93+.19*d[1],1,1+.06*Math.cos(5*Math.atan2(d[1],d[0]))])
 m.ball([0,.113,.112],[.107,.132,.078],1,0,23,30,d=>[1.-.15*d[1],1,1])
 // Spinnerets, pedipalps, jaws and the curved rows of eight ocelli.
 for(const s of [-1,1]){
  m.ball([s*.024,-.296,.110],[.018,.033,.018],3)
  m.ball([s*.028,.222,.103],[.033,.041,.032],3)
  m.tube([[s*.036,.238,.123,.013],[s*.047,.264,.103,.010],[s*.035,.281,.091,.003]],3,0,8)
  m.tube([[s*.060,.179,.113,.018],[s*.100,.222,.089,.016],[s*.098,.263,.106,.010],[s*.076,.278,.085,.004]],3,0,8)
  for(const [x,y,z,r] of [[.014,.218,.161,.011],[.043,.208,.164,.010],[.075,.186,.152,.011],[.081,.174,.154,.009]])m.ball([s*x,y,z],[r,r*.95,r],2,0,7,10)
 }
 for(let row=0;row<4;row++)for(const side of [-1,1]){
   const leg=2*row+(side>0?1:0),arr=footPlan[row].map((p,j)=>[side*(p[0]+(side<0&&j>1?.052*Math.sin(row*3.1+j):0)),p[1]+(side<0?-.014*j+.027*Math.sin(row+j):0),p[2]])
   const radius=[.020,.019,.014,.007,.002]
   for(let j=0;j<4;j++){
     const a=arr[j],b=arr[j+1],start=[0,.14,.41,.76,1][j],end=[0,.14,.41,.76,1][j+1]
     m.tube(segmentPoints(a,b,radius[j],radius[j+1],j),10,leg,9,f=>[10,leg,start+(end-start)*f,0])
     for(let h=0;h<(j===0?7:14);h++){
       const t=.05+.9*random(),point=between(a,b,t),angle=random()*TAU
       const tip=add(point,[side*(.013+.026*random())*Math.cos(angle),(.01+.016*random())*Math.sin(angle),.012+.012*random()])
       const q=start+(end-start)*t
       m.tube([[...point,.0013],[...tip,.00016]],11,leg,3,()=>[11,leg,q,0])
     }
   }
 }
 // Abdominal hairs catch the backlight around the silhouette.
 for(let i=0;i<360;i++){
   const y=random()*2-1,theta=random()*TAU,dir=[Math.sqrt(1-y*y)*Math.cos(theta),y,Math.sqrt(1-y*y)*Math.sin(theta)]
   const p=[.148*dir[0]*(.93+.19*y),-.094+.22*y,.157+.117*dir[2]]
   const v=unit(add(dir,[0,-.55,.03])),tip=add(p,mul(v,.006+.010*random()))
   m.tube([[...p,.0010],[...tip,.00012]],4,0,3)
 }
 const geometry=m.geometry(),node=new Node(geometry,material({vertex:surfaceV,fragment,uniforms,cull:'none'}))
 node.name='A garden spider with eight jointed legs'
 return {node,geometry}
}
