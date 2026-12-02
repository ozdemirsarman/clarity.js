import {Node,material} from '@clarity-js/gl'
import {Batch,random,TAU,blend} from '../seedpost/craftSolid.js'

const vert=`
in vec3 position,normal,paint;in vec4 spec;uniform vec4 climate;uniform mat4 viewMatrix,projectionMatrix;
out vec3 base,worldP,worldN;out float creature;
void main(){vec3 p=position;creature=step(1.,spec.x);
 if(creature>.5){
  float id=spec.y,t=climate.x;float a=t*(.105+.018*id)+id*1.93;
  p.y+=spec.z*(.055*sin(t*(5.1+.46*id)+id*8.)+.093*cos(a*1.35));
  float angle=atan(3.9*cos(a),-2.3*sin(a));p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;
  p+=vec3(-1.+3.9*sin(a)+id*.6,2.9+id*.27+.23*sin(2.*a),-2.8+2.3*cos(a)+id*.59);
 }base=paint;worldP=p;worldN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const frag=`
in vec3 base,worldP,worldN;in float creature;uniform vec4 climate;uniform vec3 cameraPosition;out vec4 colour;
void main(){vec3 n=normalize(worldN);float sun=climate.y,storm=climate.z;
 float directional=max(.0,dot(n,normalize(vec3(-.51,.75,.37))));vec3 c=base*(.59+.56*directional);
 float d=length(worldP-cameraPosition);
 if(creature<.5){vec3 mist=mix(vec3(.38,.61,.65),vec3(.091,.136,.205),sun);
 c=mix(c,mist,clamp(.38+.002*d+storm*.24,0.,.88));}
 else c*=1.-.35*storm;
 c*=mix(vec3(1.),vec3(.15,.21,.32),sun);
 colour=vec4(c,1.);
}`
function islands(b,rng){
 // Broken forested ridges and low tidal flats leave open water between channels.
 const groups=[[-29,-57,19,7,5.3],[23,-67,16,7.5,4.2],[56,-29,9,5,4.7],[-66,26,17,5.7,3.3],[27,71,22,7.9,4.8],[-9,72,8,4.4,2.1],[-65,-13,8,5.3,2.4]]
 for(const [cx,cz,rx,rz,height] of groups){
  const n=39,phase=rng()*TAU,rows=[]
  const h=(x,z)=>Math.max(0,1-x*x-z*z)**.77*(.56+.24*Math.sin(x*5.8+phase)+.18*Math.cos(x*9.3-z*3.9+phase)+.09*Math.sin(z*11.+x*7.8))
  for(let j=0;j<=8;j++){
   const r=(8-j)/8,row=[]
   for(let i=0;i<n;i++){
    const a=i*TAU/n,xx=Math.cos(a)*r,zz=Math.sin(a)*r,k=1+.08*Math.sin(3*a+phase)+.052*Math.cos(6*a-.72)
    row.push([cx+xx*rx*k,-.24+height*h(xx,zz)+(j&&r?rng()*.16:0),cz+zz*rz*k])
   }rows.push(row)
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
   const k=(i+1)%n,patch=.32*rng()+.45*(Math.sin(i*.45+phase)*.5+.5)
   const color=j===1?[.29,.365,.303]:blend([.092,.23,.215],[.21,.34,.245],patch)
   b.face([rows[j-1][i],rows[j][i],rows[j][k],rows[j-1][k]],color,0,1)
  }
 }
}
function gulls(b){
 for(let i=0;i<5;i++){
  const pale=[.85,.79,.59],white=[.86,.91,.86],tips=[.095,.113,.104]
  const vertex=(xyz,color,weight=0)=>b.vertex(xyz,[0,1,0],color,1,i,weight,0)
  const triangle=(pts,colors,weight)=>b.index.push(...pts.map((p,j)=>vertex(p,colors[j],weight[j])))
  for(const sign of [-1,1]){
   const point=(x,y,z)=>[sign*x,y,z]
   const root=point(.028,0,.055),rear=point(.032,-.005,-.075),wrist=point(.205,.046,.05),elbow=point(.20,.041,-.018),tip=point(.361,-.016,-.102)
   triangle([root,wrist,rear],[pale,white,pale],[0,.48,0]);triangle([rear,wrist,elbow],[pale,white,white],[0,.48,.56]);triangle([wrist,tip,elbow],[white,tips,white],[.48,1,.56])
  }
  triangle([[-.043,.01,-.135],[0,.048,.15],[.043,.01,-.135]],[white,pale,white],[0,0,0])
  triangle([[-.027,.029,.10],[0,.031,.191],[.027,.029,.10]],[white,[.71,.48,.16],white],[0,0,0])
 }
}
export function createHorizon(){
 const batch=new Batch();islands(batch,random(6709));gulls(batch)
 const geo=batch.geometry(),climate={value:[0,0,0,0]},root=new Node(geo,material({vertex:vert,fragment:frag,uniforms:{climate},cull:'none'}))
 root.name='Outer islands and wheeling terns';root.cull=false
 return {root,update(p){climate.value=[p.time,p.sun,p.weather,0]},dispose(){geo.dispose()}}
}
