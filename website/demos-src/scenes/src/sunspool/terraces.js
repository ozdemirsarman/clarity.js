import {Node,Geometry,Texture,material,loadTexture} from '@clarity-js/gl'
import {Batch,box,profile,tube,pebble,TAU} from '../seedpost/craftSolid.js'
import {terraces} from './route.js'
import materialsURL from './terrace-materials.webp'
import valleyURL from './valley.webp'

const WALL=0,PAVING=1,TILE=2,CARVED=3,CUT=4,BRASS=5,WOOD=6,GLASS=7,WOVEN=8,FLAT=9
const white=[1,.99,.98],cream=[1.04,1.025,.97],clay=[.81,.70,.68],blue=[.12,.37,.36],ink=[.15,.20,.23]
const bronze=[.69,.43,.185],gold=[.95,.70,.34],darkGold=[.37,.245,.13],timber=[.40,.25,.17]
const reds=[[.67,.21,.14],[.165,.37,.397],[.63,.41,.16]]
const at=(x,y,z)=>[x,y,z]
const shade=(c,t)=>c.map(v=>v*t)
function block(b,x,y,z,w,h,d,c=white,k=CUT){
 const first=b.nor.length
 box(b,at(x,y,z),[w,h,d],c,k)
 for(let j=first;j<b.nor.length;j++)b.nor[j]*=-1
}
function rod(b,a,z,r,c,k=BRASS,n=8){tube(b,[a,z],[r,r],c,k,n)}
function wire(b,p,r,c,k=BRASS,n=7){tube(b,p,p.map(()=>r),c,k,n)}
function column(b,x,y,z,steps,c=bronze,k=BRASS,n=32){profile(b,at(x,y,z),steps.map(([h,r])=>[h,r,r]),c,k,0,n)}
function washer(b,x,y,z,r,w,c=gold){
 const path=Array.from({length:49},(_,i)=>{const a=TAU*i/48;return at(x+r*Math.cos(a),y+r*Math.sin(a),z)})
 wire(b,path,w,c)
}
function wedge(b,front,back,c,k){
 b.face(front,c,k,1,null,[0,0,1])
 b.face([...back].reverse(),c,k,1,null,[0,0,-1])
 for(let j=0;j<front.length;j++){const n=(j+1)%front.length;b.face([front[j],back[j],back[n],front[n]],c,k,1)}
}
function arcStone(b,x,y,z,r,h,depth,colour){
 const n=16,rib=Math.min(.19,r*.19)
 const p=(i,outer,zz)=>{const a=Math.PI*i/n;return [x+Math.cos(a)*(r+outer),y+Math.sin(a)*(h+outer)*(1-.16*Math.abs(Math.cos(a))),zz]}
 const roof=y+h+.28
 for(let i=0;i<n;i++){
  const l=p(i,rib,z),r1=p(i+1,rib,z)
  const outer=[l,r1,[r1[0],roof,z],[l[0],roof,z]]
  wedge(b,outer,outer.map(([xx,yy])=>[xx,yy,z-depth]),colour,WALL)
  const fore=z+.055+.012*Math.sin(2.6*i)
  const vous=[p(i,0,fore),p(i+1,0,fore),p(i+1,rib,fore),p(i,rib,fore)]
  wedge(b,vous,vous.map(([xx,yy])=>[xx,yy,z-depth+.017]),shade(cream,.91+.075*(i%3)/2),CUT)
 }
 const key=[at(x-.103,y+h-.04,z+.078),at(x+.103,y+h-.04,z+.078),at(x+.162,y+h+.25,z+.078),at(x-.162,y+h+.25,z+.078)]
 wedge(b,key,key.map(([xx,yy])=>at(xx,yy,z-.025)),cream,CUT)
}
function archGallery(b,t,index){
 const {start:a,end:e,y}=t,front=[1.24,1.08,.94,1.3][index],rear=[-4.5,-4.9,-3.8,-5.5][index]
 const w=e-a,mid=(e+a)/2,d=front-rear,z=(front+rear)/2,n=Math.max(3,Math.round(w/[3.4,3.02,3.02,3.46][index])),step=w/n
 const spring=y-[2.22,2.55,2.38,2.56][index],archH=y-.63-spring,openW=step*.37
 const pier=step-2*openW
 // The crown of each arcade is supported by extruded voussoirs and piers; the canyon
 // remains visible through the lower bridge decks.
 block(b,mid,y-10.3,z,w-.35,8.6,d-.5,clay,WALL)
 block(b,mid,spring-3.85,z,w-.15,.33,d-.17,white,CUT)
 for(const zz of [front-.11,rear+.32]){
  for(let j=0;j<n;j++){
   const xx=a+step*(j+.5);arcStone(b,xx,spring,zz,openW,archH,.43,index===2?clay:white)
  }
  for(let j=0;j<=n;j++){
   const side=j===0||j===n,pw=side?pier*.5:pier,xx=a+j*step+(j===0?pw*.5:j===n?-pw*.5:0)
   block(b,xx,spring-1.83,zz-.20,pw,3.92,.48,shade(white,.97-.07*(j%2)),WALL)
   block(b,xx,spring+archH*.50,zz-.22,pw-.02,archH+.14,.44,white,WALL)
   block(b,xx,spring-.025,zz-.17,pw+.15,.155,.63,cream,CUT)
   block(b,xx,spring-.173,zz-.16,pw+.077,.095,.55,clay,CUT)
   block(b,xx,spring-3.56,zz-.18,pw+.19,.22,.68,cream,CUT)
   if(!side){block(b,xx,spring-2.07,zz+.044,pw*.52,2.47,.07,white,index===1||index===3?TILE:CARVED)}
  }
 }
 // The opened ends expose roof planks over a thick transverse abutment.
 for(const xx of [a+.12,e-.12]){
  block(b,xx,spring-1.42,z,.24,4.15,d-.48,shade(white,.91),WALL)
  block(b,xx,y-1.10,z,.265,1.4,d-.22,white,WALL)
 }
 // Ashlar roofing edge, shadow joint, glazed tesserae, carved soffit and slate coping.
 block(b,mid,y-.39,z,w,.36,d,white,WALL)
 block(b,mid,y-.47,z,w+.055,.095,d+.055,shade(cream,.92),CUT)
 block(b,mid,y-.335,z,w+.078,.17,d+.078,white,index===0||index===2?CARVED:TILE)
 block(b,mid,y-.225,z,w+.12,.049,d+.12,index===1?gold:cream,index===1?BRASS:CUT)
 block(b,mid,y-.154,z,w+.165,.101,d+.165,cream,CUT)
 block(b,mid,y-.065,z,w,.13,d,white,PAVING)
 for(let j=0;j<n*2;j++){
  const xx=a+(j+.5)*step*.5
  block(b,xx,y-.55,front+.015,.14,.20,.24,white,CUT)
  block(b,xx,y-.66,front-.026,.11,.09,.16,shade(cream,.92),CUT)
 }
 // An inlaid twin edge and luminous alternating chevrons mark the take-off line.
 if(index===1||index===3){
  block(b,mid,y+.006,front-.29,w-.1,.008,.13,white,TILE)
 }
 for(const zz of [front-.17,rear+.16])block(b,mid,y+.009,zz,w-.04,.014,.033,darkGold,BRASS)
 if(index<3){
  const k=e-1.52
  for(const zz of [-.55,.63])block(b,k+.69,y+.011,zz,1.4,.016,.045,gold,BRASS)
  for(let j=0;j<3;j++){
   const xx=k+.22+.42*j,width=.205,tip=.113,zz=.03,col=j===2?gold:blue
   const q=(x,z)=>at(x,y+.019,z)
   b.face([q(xx-width,zz-.45),q(xx-width+tip,zz-.45),q(xx+width,zz),q(xx+width-tip,zz)],col,BRASS,1,null,[0,1,0])
   b.face([q(xx+width-tip,zz),q(xx+width,zz),q(xx-width+tip,zz+.45),q(xx-width,zz+.45)],col,BRASS,1,null,[0,1,0])
  }
 }
 return {front,rear}
}
function post(b,x,y,z,height){
 column(b,x,y,z,[[0,.105],[.08,.11],[.10,.07],[height-.1,.045],[height,.065],[height+.055,.001]],bronze,BRASS,14)
}
function ropes(b,points,sag,flags){
 for(let i=0;i<points.length-1;i++){
  const [x,y,z]=points[i],[xx,yy,zz]=points[i+1]
  const lerp=(t)=>at(x+t*(xx-x),y+t*(yy-y)-Math.sin(Math.PI*t)*sag,z+t*(zz-z))
  wire(b,Array.from({length:15},(_,j)=>lerp(j/14)),.009,ink,WOOD,5)
  if(!flags)continue
  for(let j=1;j<10;j++){
   const a=lerp((j-.32)/10),c=lerp((j+.32)/10),tip=[(a[0]+c[0])*.5-.031,(a[1]+c[1])*.5-.20-.046*Math.sin(j*1.8),(a[2]+c[2])*.5+.08]
   b.face([a,c,tip],reds[j%3],WOVEN,1,[[0,0],[1,0],[.5,1]],[0,0,1])
  }
 }
}
function lantern(b,x,y,z,s){
 column(b,x,y,z,[[0,.23*s],[.06*s,.23*s],[.10*s,.15*s],[.60*s,.14*s],[.65*s,.20*s],[.69*s,.19*s],[.83*s,.03*s],[.91*s,.001]],darkGold,BRASS,8)
 column(b,x,y,z,[[.12*s,.149*s],[.55*s,.159*s],[.59*s,.15*s]],gold,BRASS,8)
 for(let j=0;j<4;j++){const a=j*Math.PI*.5+.37;rod(b,at(x+.16*s*Math.cos(a),y+.12*s,z+.16*s*Math.sin(a)),at(x+.16*s*Math.cos(a),y+.60*s,z+.16*s*Math.sin(a)),.012*s,ink,BRASS)}
}
function windcatcher(b,x,y,z,h,s){
 block(b,x,y+.09,z,s*1.24,.18,s*1.14,white,CUT)
 block(b,x,y+h*.32,z,s,h*.65,s*.84,white,WALL)
 block(b,x,y+h*.61,z,s*1.07,.13,s*.94,white,TILE)
 const lower=y+h*.65,top=y+h-.23
 for(const dx of [-1,1])for(const dz of [-1,1])block(b,x+dx*s*.442,(lower+top)/2,z+dz*s*.369,s*.13,top-lower,s*.105,cream,CUT)
 block(b,x,(lower+top)*.5,z-s*.23,s*.71,(top-lower)*.93,.10,ink,WOOD)
 for(let j=0;j<4;j++){
  block(b,x,lower+.13+(top-lower-.17)*j/4,z+s*.335,s*.73,.069,s*.11,timber,WOOD)
 }
 block(b,x,top+.012,z,s*1.03,.095,s*.89,clay,CUT)
 block(b,x,top+.126,z,s*1.16,.13,s*.98,cream,CUT)
 column(b,x,top+.18,z,[[0,s*.6],[s*.085,s*.52],[s*.15,s*.17],[s*.28,.012]],bronze,BRASS,4)
}
function platformFurnishings(b,t,i,rear){
 const {start:a,end:e,y}=t
 if(i===0){
  windcatcher(b,-4,y,-3.4,2.3,1.36)
  const pts=[[-1.2,1.45,-3.6],[4.9,1.45,-3.62]];for(const p of pts)post(b,p[0],y,p[2],p[1]);ropes(b,pts,.27,true)
  for(const dx of [2.5,6.75])lantern(b,dx,y,-2.10,.8)
 }else if(i===1){
  for(const x of [a+1.16,e-1.04])windcatcher(b,x,y,rear+.58,2.05,.79)
  const ps=[[a+1.16,y+1.5,rear+.69],[e-1.04,y+1.5,rear+.69]];ropes(b,ps,.32,true)
 }else if(i===2){
  // A carpenter's cable drum and lifting pulley over the third bridge.
  const hx=e-2.82,hz=rear+.77
  for(const zz of [hz-.28,hz+.28]){
   rod(b,[hx-.58,y,zz],[hx,y+1.08,zz],.065,timber,WOOD)
   rod(b,[hx+.58,y,zz],[hx,y+1.08,zz],.065,timber,WOOD)
   washer(b,hx,y+.94,zz,.46,.06,darkGold)
   for(let k=0;k<6;k++){const v=TAU*k/6;rod(b,[hx,y+.94,zz],[hx+.40*Math.cos(v),y+.94+.40*Math.sin(v),zz],.027,bronze)}
  }
  for(let j=0;j<10;j++)washer(b,hx,y+.94,hz-.2+j*.046,.213,.022,timber)
  lantern(b,a+.84,y,rear+1.3,.86)
 }else{
  for(const x of [a+.94,48.6]){post(b,x,y,rear+.75,1.72);lantern(b,x+.46,y,rear+1.15,.91)}
  ropes(b,[[a+.94,y+1.65,rear+.75],[48.6,y+1.65,rear+.75]],.49,true)
  windcatcher(b,47.3,y,rear+.70,3.09,1.47)
 }
}
const stations=[
 {x:12.85,z:-2.12,h:1.51,r:.69}, {x:25.95,z:-2.26,h:1.70,r:.84}, {x:39.65,z:-2.24,h:2.02,r:1.05}
]
function socket(b,i){
 const {x,z,h,r}=stations[i],y=terraces[i+1].y
 column(b,x,y,z,[[0,r*.78],[.08,r*.78],[.13,r*.69],[.19,r*.69],[.21,r*.57]],white,CARVED,12)
 column(b,x,y+.21,z,[[0,r*.61],[.06,r*.64],[.09,r*.5],[.15,r*.5],[.19,r*.24],[.26,r*.18],[h*.38,r*.14]],bronze,BRASS,28)
 column(b,x,y+.27,z,[[.02,r*.53],[.029,r*.53],[.045,r*.46]],blue,BRASS,32)
 for(const side of [-1,1]){
  const path=[at(x,y+.30,z),at(x+side*r*.27,y+.45,z),at(x+side*r*.93,y+h-r*.59,z),at(x+side*r*1.09,y+h-.20*r,z),at(x+side*r*1.09,y+h,z)]
  tube(b,path,[.094,.075,.057,.067,.062],bronze,BRASS,12)
  rod(b,[x+side*.97*r,y+h,z],[x+side*1.18*r,y+h,z],r*.09,gold)
  pebble(b,at(x+side*r*1.13,y+h,z),[.064,.065,.067],gold,BRASS)
 }
 for(let j=0;j<16;j++){
  const a=TAU*j/16,xx=x+r*.57*Math.cos(a),zz=z+r*.57*Math.sin(a)
  column(b,xx,y+.257,zz,[[0,.024],[.023,.022],[.025,.001]],gold,BRASS,6)
 }
}
function optics(i){
 const b=new Batch(),{r}=stations[i],N=96,radial=7,rings=[]
 for(let j=0;j<=radial;j++){
  const f=Math.max(.001,j/radial),row=[]
  for(let k=0;k<=N;k++){
   const a=TAU*k/N,xx=f*Math.cos(a),yy=f*Math.sin(a)
   row.push(b.vertex([xx*r,yy*r,.035+r*.103*f*f],[-xx*.20,-yy*.20,1],[1,1,1],GLASS,1,xx*.5+.5,yy*.5+.5))
  }
  if(j)for(let k=0;k<N;k++)b.index.push(rings[j-1][k],row[k],row[k+1],rings[j-1][k],row[k+1],rings[j-1][k+1])
  rings.push(row)
 }
 washer(b,0,0,.10*r,r*1.009,.047*r,darkGold)
 washer(b,0,0,.145*r,r*.96,.025*r,gold)
 washer(b,0,0,-.004,r*1.047,.029*r,bronze)
 for(let k=0;k<36;k++){
  const angle=TAU*k/36,ray=(len,z)=>at(r*len*Math.cos(angle),r*len*Math.sin(angle),z*r)
  rod(b,ray(.975,.173),ray(k%3===0?1.065:1.008,.181),r*(k%3===0?.015:.009),gold,BRASS,5)
 }
 for(let k=0;k<8;k++){
  const a=TAU*k/8+TAU/16
  rod(b,[0,0,-.17*r],[.94*r*Math.cos(a),.94*r*Math.sin(a),.04*r],.033*r,bronze)
 }
 if(i===2){
  const orbit=Array.from({length:73},(_,k)=>{const a=TAU*k/72;return [1.20*r*Math.cos(a),1.20*r*Math.sin(a),0]})
  wire(b,orbit,.026*r,gold)
  for(let k=0;k<12;k++){
   const a=TAU*k/12,ray=q=>[q*r*Math.cos(a),q*r*Math.sin(a),.01*r]
   rod(b,ray(1.048),ray(1.196),k%3===0?.024:.012,bronze)
  }
  const meridian=Array.from({length:65},(_,k)=>{const a=TAU*k/64;return [1.09*r*Math.cos(a)+.18*r*Math.sin(a),.48*r*Math.sin(a),-.84*r*Math.sin(a)]})
  wire(b,meridian,.021*r,bronze)
 }
 return b.geometry()
}
// Project the individual bronze, cloth and masonry silhouettes onto the decks. The map
// uses world coordinates so cut-outs between posts, rope shadows and thin rims survive.
function roofShadows(furniture){
 const w=2048,h=256,data=new Uint8Array(w*h)
 function triangle(a,b,c){
  const lx=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),rx=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])))
  const ly=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),ry=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])))
  const v0=b[0]-a[0],v1=b[1]-a[1],v2=c[0]-a[0],v3=c[1]-a[1],det=v0*v3-v1*v2
  if(Math.abs(det)<.001)return
  for(let y=ly;y<=ry;y++)for(let x=lx;x<=rx;x++){
   const dx=x+.5-a[0],dy=y+.5-a[1],u=(dx*v3-dy*v2)/det,v=(v0*dy-v1*dx)/det
   if(u>=0&&v>=0&&u+v<=1)data[y*w+x]=255
  }
 }
 for(let i=0;i<furniture.length;i++){
  const b=furniture[i],base=terraces[i].y
  const project=(x,y,z)=>[(x+15+(y-base)*.81)*w/70,(z+5.8+(y-base)*.31)*h/7.55]
  const coords=[]
  for(let j=0;j<b.pos.length;j+=3)coords.push(project(b.pos[j],b.pos[j+1],b.pos[j+2]))
  for(let k=0;k<b.index.length;k+=3)triangle(coords[b.index[k]],coords[b.index[k+1]],coords[b.index[k+2]])
  if(i>0){
   const {x,h,z,r}=stations[i-1],mid=project(x,base+h,z)
   const petal=(a)=>project(x+r*.96*Math.cos(a),base+h+r*.96*Math.sin(a),z+.11*r)
   for(let j=0;j<52;j++)triangle(mid,petal(j*TAU/52),petal((j+1)*TAU/52))
  }
 }
 const horiz=new Uint8Array(w*h),blur=new Uint8Array(w*h)
 const kernel=[1,4,6,4,1]
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  let sum=0;for(let k=-2;k<=2;k++)sum+=kernel[k+2]*data[y*w+x+k]
  horiz[y*w+x]=sum/16
 }
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  let sum=0;for(let k=-2;k<=2;k++)sum+=kernel[k+2]*horiz[(y+k)*w+x]
  blur[y*w+x]=sum/16
 }
 return new Texture({width:w,height:h,data:blur,format:'r8',filter:'linear',wrap:'clamp',mipmap:false})
}
const surfaceVert=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform float tick;out vec3 wp,norm,pigment;out vec4 layer;
void main(){
 vec3 p=position;
 if(spec.x>7.5&&spec.x<8.5){p.z+=spec.w*(.06+.10*sin(tick*3.1+p.x*2.35));p.x+=spec.w*.047*cos(tick*2.65+p.x*3.8);}
 vec4 world=modelMatrix*vec4(p,1.);wp=world.xyz;norm=(modelMatrix*vec4(normal,0.)).xyz;pigment=paint;layer=spec;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const surfaceFrag=`
in vec3 wp,norm,pigment;in vec4 layer;uniform sampler2D quarry,roofShade,mirrorSky;
uniform float tick,glow;uniform vec3 cameraPosition;out vec4 pixel;
void main(){
 vec3 n=normalize(norm);float k=layer.x;vec3 eye=normalize(cameraPosition-wp);
 vec3 sun=normalize(vec3(-.64,.70,-.25));float lamp=max(0.,dot(n,sun));
 vec3 c=pigment;vec2 face=wp.xy;
 if(abs(n.x)>.60)face=wp.zy;
 if(abs(n.y)>.65)face=wp.xz;
 vec2 tile=face*vec2(.21,-.23),offset=vec2(0.);
 if(k>.5&&k<1.5){tile=face*vec2(.20,.23);offset=vec2(0.,.5);}
 if(k>1.5&&k<2.5){tile=face*vec2(.80,-.86);offset=vec2(.5,0.);}
 if(k>2.5&&k<3.5){tile=face*vec2(.34,-.90);offset=vec2(.5,.5);}
 vec2 span=fwidth(tile);float level=clamp(log2(max(1.,max(span.x,span.y)*493.)),0.,6.);
 vec3 sampleColor=textureLod(quarry,offset+vec2(.004)+fract(tile)*.492,level).rgb;
 float sunlight=.77+.27*lamp+.050*max(0.,n.y)-.14*max(0.,-n.y);
 if(k<3.5){c*=sampleColor;}
 else if(k<4.5){c*=mix(vec3(.82,.64,.46),sampleColor,.38);}
 else if(k<5.5){
  vec3 h=normalize(eye+sun);float gleam=pow(max(0.,dot(n,h)),19.);
  c*=.76+.22*n.y+.08*(.5+.5*sin(64.*face.x+71.*face.y));
  c+=vec3(.77,.56,.21)*gleam;
 }else if(k<6.5){
  float grain=.5+.5*sin(face.x*25.+sin(face.y*9.)*3.4);c*=.81+.15*grain;
 }else if(k<7.5){
  vec2 q=layer.zw*2.-1.;float r=length(q);vec3 R=reflect(-eye,n);
  // A low, softly curved concave glass reflects this valley's own skyline.
  vec2 refl=vec2(.70-.28*q.x+.11*R.x,.49-.49*q.y+.10*R.y);
  vec3 scenery=textureLod(mirrorSky,clamp(refl,vec2(.004),vec2(.996)),1.25).rgb;
  float luma=dot(scenery,vec3(.24,.62,.14));
  vec3 silver=mix(vec3(.055,.17,.20),vec3(.84,.94,.81),smoothstep(.13,.85,luma));
  vec3 glass=mix(silver,scenery, .29);
  float rim=smoothstep(.72,.985,r);
  float etched=1.-smoothstep(.003,.012,min(abs(r-.892),abs(r-.81)));
  float sheen=pow(max(.0,1.-abs(q.x*.88+q.y*.30+.62+.25*R.x)),26.);
  c=glass*(1.-.24*rim)+vec3(.48,.34,.16)*etched+.17*sheen;
  float core=exp(-r*r*34.);float star=exp(-abs(q.y)*118.-abs(q.x)*5.5)+exp(-abs(q.x)*102.-abs(q.y)*6.6);
  c=mix(c,vec3(1.,.84,.52),glow*(.06+.74*core))+glow*vec3(.98,.78,.48)*(star+.12*sheen);
  sunlight=1.;
 }else if(k<8.5){
  float warp=.5+.5*sin(layer.z*176.+layer.w*8.);c*=.95+.05*warp;
 }
 float deck=wp.x<9.?0.:(wp.x<21.?1.15:(wp.x<34.?2.55:4.05));
 float below=deck-wp.y;
 if(k<4.5&&n.y>.61&&abs(below)<.04){
  float shade=textureLod(roofShade,vec2((wp.x+15.)/70.,(wp.z+5.8)/7.55),0.).r;
  c*=mix(vec3(1.),vec3(.58,.62,.70),shade);
 }
 if(k<4.5&&abs(n.y)<.55&&below>.28){
  float ledge=exp(-abs(below-.58)*5.2);
  c*=vec3(.91,.92,.95)*(1.-.15*ledge);
 }
 c*=sunlight;
 pixel=vec4(c,1.);
}`
const shaftVert=`in vec3 position;in vec2 uv;uniform mat4 viewMatrix,projectionMatrix;out vec2 beamUV;
void main(){beamUV=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const shaftFrag=`in vec2 beamUV;uniform float glow,tick;out vec4 pixel;
void main(){
 float d=abs(2.*beamUV.y-1.);float fall=exp(-d*d*4.8);float core=exp(-d*d*110.);
 float arrival=smoothstep(beamUV.x*.42,beamUV.x*.42+.17,glow);
 float pulse=.83+.17*cos(6.28*(beamUV.x*2.-tick*.35));
 float a=arrival*(.18*fall+.49*core)*pulse;
 pixel=vec4(vec3(1.,.76+.16*core,.36+.26*core)*a,a);
}`
function shaft(a,b,width){
 const points=[],uv=[],indices=[];
 for(const side of [[0,1,0],[0,.30,.954]]){
  const j=points.length/3
  for(let k=0;k<4;k++){
   const tip=k>=2,p=tip?b:a,w=(tip?1.38:.64)*width*(k%2===0?-1:1);
   points.push(p[0]+side[0]*w,p[1]+side[1]*w,p[2]+side[2]*w);uv.push(tip?1:0,k%2)
  }
  indices.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 return new Geometry({attributes:{position:{size:3,data:new Float32Array(points)},uv:{size:2,data:new Float32Array(uv)}},index:new Uint16Array(indices)})
}
export function createTerraces(){
 const root=new Node(),geom=[],tick={value:0},quarry={value:null},lights=stations.map(()=>({value:0}))
 const mirrorSky={value:null},roofShade={value:null}
 const surface=(glow)=>material({vertex:surfaceVert,fragment:surfaceFrag,uniforms:{quarry,roofShade,mirrorSky,tick,glow},cull:'none'})
 const body=new Batch(),furn=[]
 for(let i=0;i<terraces.length;i++){
  const {rear}=archGallery(body,terraces[i],i),b=new Batch()
  platformFurnishings(b,terraces[i],i,rear)
  if(i>0)socket(b,i-1)
  furn.push(b)
 }
 roofShade.value=roofShadows(furn)
 for(const b of furn){
  const first=body.pos.length/3
  for(const key of ['pos','tint','nor','p'])for(const v of b[key])body[key].push(v)
  for(const ix of b.index)body.index.push(first+ix)
 }
 const masonry=body.geometry();geom.push(masonry)
 const buildings=new Node(masonry,surface({value:0}));buildings.name='Sunspool • vaulted sandstone terraces';root.add(buildings)
 const coords=stations.map(({x,z,h},i)=>at(x,terraces[i+1].y+h,z))
 const mirrors=stations.map((s,i)=>{
  const g=optics(i),n=new Node(g,surface(lights[i]));geom.push(g)
  n.position=coords[i];n.name='Sunspool • heliograph '+(i+1);root.add(n);return n
 })
 const beams=stations.map((s,i)=>{
  const g=shaft(coords[i],coords[i+1]??at(coords[i][0]+17,coords[i][1]+7.1,-11.9),i===2?.235:.135)
  const m=material({vertex:shaftVert,fragment:shaftFrag,uniforms:{tick,glow:lights[i]},blend:'add',depthWrite:false,cull:'none'})
  const n=new Node(g,m);geom.push(g);n.name='Sunspool • reflected relay '+(i+1);n.order=8;n.visible=false;n.cull=false;root.add(n);return n
 })
 let dead=false,previous=-1;
 const ready=Promise.all([[quarry,materialsURL],[mirrorSky,valleyURL]].map(async ([uniform,url])=>{
  const texture=await loadTexture(url,{srgb:false,filter:'linear',wrap:'clamp',anisotropy:4})
  if(dead)texture.dispose();else uniform.value=texture
 }))
 return {root,ready,update(s){
  const restart=s.time<previous,dt=previous<0?0:Math.max(0,Math.min(.1,s.time-previous));tick.value=s.time;previous=s.time;
  for(let i=0;i<3;i++){
   const l=lights[i],lit=s.lit>i;if(restart||!lit)l.value=0;
   if(lit)l.value=Math.min(1,l.value+(s.soft?1:dt*1.75))
   const a=l.value*l.value*(3.-2.*l.value);
   mirrors[i].rotation=[-.125+.15*a,(-.76+i*.12)*(1.-a)+(.17-i*.13)*a,.035-.028*i];
   beams[i].visible=lit&&l.value>.002;
  }
 },dispose(){dead=true;quarry.value?.dispose();mirrorSky.value?.dispose();roofShade.value?.dispose();for(const g of geom)g.dispose()}}
}
