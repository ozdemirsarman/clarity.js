import {Node,Geometry,material,loadTexture} from '@clarity-js/gl'
import {Batch,profile,tube,random} from '../seedpost/craftSolid.js'
import mineralURL from './roof-mineral.webp'

const PERIOD=72
const ROOF=0,WALL=1,PLINTH=2,METAL=3,SLOTS=4,ROTOR=5,CITY=6,COAT=7,INK=8
const honey=[.76,.62,.39],sand=[.66,.62,.45],verdigris=[.31,.42,.32],lead=[.27,.36,.35]
const dark=[.095,.16,.17],lacquer=[.53,.245,.15],tin=[.58,.62,.52],cream=[.91,.77,.50]
const intervals=[[0,21,-.63,8.42],[23.15,56,.90,8.74],[58.5,72,-.29,7.06]]
const shade=(c,k)=>c.map(v=>v*k)
function plate(m,x,y,d,w,l,c,kind){
 m.face([[x-w*.5,y,-d+l*.5],[x+w*.5,y,-d+l*.5],[x+w*.5,y,-d-l*.5],[x-w*.5,y,-d-l*.5]],c,kind,1,[[0,0],[1,0],[1,1],[0,1]],[0,1,0])
}
function block(m,x,y,d,w,h,l,c,k=PLINTH){
 const x0=x-w*.5,x1=x+w*.5,y0=y-h*.5,y1=y+h*.5,z0=-d-l*.5,z1=-d+l*.5
 m.face([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],c,k,1,null,[0,1,0])
 m.face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],c,k,1,null,[0,-1,0])
 m.face([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],c,k,1,null,[1,0,0])
 m.face([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],c,k,1,null,[-1,0,0])
 m.face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],c,k,1,null,[0,0,1])
 m.face([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],c,k,1,null,[0,0,-1])
}
function plumbing(m,points,r,c,k=METAL,sides=9){tube(m,points,points.map(()=>r),c,k,sides)}
function upright(m,x,d,levels,c,k=METAL,steps=18){profile(m,[x,0,-d],levels.map(([y,r])=>[y,r,r]),c,k,0,steps)}

// A convex projection and a narrow independent penumbra ground each prop.
// Shared roof coordinates keep the shadows fixed over wraps and motion.
function shadowOutline(cloud){
 const px=cloud.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const hull=ps=>{const s=[];for(const p of ps){while(s.length>1&&cross(s[s.length-2],s[s.length-1],p)<=.0000001)s.pop();s.push(p)}return s.slice(0,-1)}
 return [...hull(px),...hull([...px].reverse())]
}
function addShadow(b,corners,strength=.70){
 const contour=shadowOutline(corners.map(([x,y,z])=>[x+.58*y,z+2.80*y]));if(contour.length<3)return
 const center=contour.reduce((a,p)=>[a[0]+p[0]/contour.length,a[1]+p[1]/contour.length],[0,0]);
 const v=p=>{let i=b.a.length;b.p.push(p[0],.006,p[1]);return i}
 const vertex=(p,k)=>{const i=v(p);b.a.push(k);return i}
 const mid=vertex(center,strength),inner=[],outer=[]
 for(const p of contour){const dx=p[0]-center[0],dz=p[1]-center[1],s=Math.max(.035,Math.hypot(dx,dz));inner.push(vertex(p,strength));outer.push(vertex([p[0]+.055*dx/s,p[1]+.13*dz/s],0))}
 for(let i=0;i<inner.length;i++){const j=(i+1)%inner.length;b.i.push(mid,inner[i],inner[j],inner[i],outer[i],outer[j],inner[i],outer[j],inner[j])}
}
function boxShadow(b,x,d,w,l,bottom,top,power=.68){
 const c=[];for(const y of [bottom,top])for(const sx of [-1,1])for(const sz of [-1,1])c.push([x+sx*w/2,y,-d+sz*l/2]);addShadow(b,c,power)
}
function fan(m,x,d,y,r){
 upright(m,x,d,[[y,r*1.04],[y+.031,r*1.04],[y+.048,r*.95]],dark,METAL,26)
 const ring=[];for(let i=0;i<=36;i++){const a=i*Math.PI/18;ring.push([x+r*.98*Math.cos(a),y+.055,-d+r*.98*Math.sin(a)])}plumbing(m,ring,.012,tin,METAL,5)
 // Local round fan face carries fan blades, concentric rings and four grille braces in the shader.
 const center=m.vertex([x,y+.054,-d],[0,1,0],tin,ROTOR,1,.5,.5),edge=[]
 for(let i=0;i<36;i++){const a=i*Math.PI/18,cs=Math.cos(a),sn=Math.sin(a);edge.push(m.vertex([x+r*.92*cs,y+.054,-d+r*.92*sn],[0,1,0],tin,ROTOR,1,.5+.5*cs,.5+.5*sn))}
 for(let i=0;i<edge.length;i++)m.index.push(center,edge[(i+1)%edge.length],edge[i]);
}
function airHandler(m,b,x,d,size,paired=false){
 const w=size,l=paired?1.57*w:1.20*w,h=.60*w,footH=.13
 block(m,x,.052,d,w+.11,.1,l+.1,dark,METAL)
 for(const j of [-1,1])block(m,x,footH*.5+.065,d+j*l*.33,w*.94,footH,.075,lead,METAL)
 block(m,x,footH+h*.5,d,w,h,l,shade(sand,1.05),SLOTS)
 block(m,x,footH+h+.025,d,w+.055,.05,l+.055,tin,METAL)
 block(m,x,footH+.04,d,w+.04,.065,l+.04,lead,METAL)
 for(const s of [-1,1]){
  for(const e of [-1,1])block(m,x+s*w*.492,footH+h*.5,d+e*l*.477,.034,h,.039,tin,METAL)
 }
 if(paired){for(const j of [-1,1])fan(m,x,d+j*l*.236,footH+h+.048,Math.min(w*.365,l*.217))}
 else fan(m,x,d,footH+h+.048,w*.39)
 // Flanged services exit the rear of the casing, then bend down into the membrane.
 for(const j of [-1,1]){const xx=x+j*w*.22,z=-d+l*.51;plumbing(m,[[xx,.29,z],[xx,.29,z+.12],[xx,.25,z+.20],[xx,.18,z+.225],[xx,.085,z+.225]],.029,lead);block(m,xx,.059,-z-.225,.19,.10,.19,lead)}
 boxShadow(b,x,d,w,l,0,h+footH+.05,.72)
}
function stack(m,b,x,d,h,r){
 block(m,x,.025,d,r*3,.05,r*3,dark,METAL)
 upright(m,x,d,[[.025,r*1.20],[.074,r*1.18],[.12,r],[h-.09,r],[h-.06,r*1.10],[h-.043,r],[h,r]],tin,METAL)
 upright(m,x,d,[[h-.062,r*.78],[h+.065,r*.78],[h+.12,r*1.55],[h+.144,r*1.58],[h+.186,.01]],verdigris,METAL)
 boxShadow(b,x,d,2*r,2*r,0,h+.115,.61)
}
function parapet(m,b,side,a,e,center,width){
 let cursor=a
 while(cursor<e-.05){const len=Math.min(e-cursor,2.7),d=cursor+len*.5;const x=center+side*(width*.5-.06)
  block(m,x,.144,d,.155,.288,len-.014,sand,PLINTH)
  block(m,x,.294,d,.212,.044,len-.019,honey,METAL)
  block(m,x+side*.036,.023,d,.224,.042,len-.018,lead,METAL)
  cursor+=len
 }
 boxShadow(b,center+side*(width*.5-.06),(a+e)*.5,.153,e-a,0,.295,.54)
}
function building(m,a,e,zone,x,w){
 const d=(a+e)/2,l=e-a,h=47+zone*8
 block(m,x,-h/2-.033,d,w-.08,h,l-.024,[.74,.65,.45],WALL)
 plate(m,x,0,d,w,l,[.8,.69,.48],ROOF)
 block(m,x,-.135,d,w+.095,.225,l+.018,shade(sand,1.12),PLINTH)
 block(m,x,-.38,d,w+.045,.095,l-.009,verdigris,METAL)
 for(let level=1;level<=Math.floor(h/3.08);level++){
  const yy=-level*3.08
  // Continuous floor ledges and deeper open bays give the tower a real silhouette at the roof gap.
  block(m,x,yy,d,w+.19,.175,l+.10,zone===1?tin:sand,PLINTH)
  if(level<=10){
   for(const s of [-1,1])for(let bd=a+3.28;bd<e-1;bd+=7.22){
    block(m,x+s*(w*.5+.12),yy+.17,bd,.49,.22,2.54,shade(sand,.92),PLINTH)
    block(m,x+s*(w*.5+.33),yy+.59,bd,.074,.68,2.50,verdigris,METAL)
    for(const end of [-1,1])block(m,x+s*(w*.5+.12),yy+.60,bd+end*1.22,.43,.68,.065,sand,PLINTH)
   }
  }
 }
 for(const s of [-1,1])for(let dd=a+.10;dd<e;dd+=7.22){block(m,x+s*(w*.5-.02),-h*.50,dd,.17,h-.32,.15,shade(sand,1.09),PLINTH)}
 // Offset condensers, downpipes and metal brackets interrupt the repeated window bays.
 for(const side of [-1,1]){
  const wall=x+side*(w*.5),pos=wall+side*.18;
  for(let j=0;j<3;j++){
   const di=a+3.0+3.85*j;if(di>e-1.2)continue
   const level=1+(zone+j)%3,yy=-level*3.08-1.09
   block(m,pos,yy,di,.34,.52,.73,[.53,.55,.45],SLOTS)
   block(m,pos,yy-.30,di,.40,.06,.79,lead,METAL)
   for(const f of [-1,1])block(m,wall+side*.15,yy-.39,di+f*.23,.28,.19,.034,lead,METAL)
   const z=-di+.35;plumbing(m,[[pos,yy+.07,z],[pos,yy+.07,z+.15],[wall+side*.10,yy+.07,z+.23],[wall+side*.10,yy-.84,z+.23],[wall,yy-.87,z+.22]],.031,lead,METAL,6)
  }
  const pipeZ=-a-1.02
  plumbing(m,[[wall+side*.10,-.39,pipeZ],[wall+side*.10,-.63,pipeZ],[wall+side*.13,-.87,pipeZ+.21],[wall+side*.13,-18.2,pipeZ+.21]],.047,tin,METAL,8)
 }
 // Glazed stairwell on offset end, bright lip over the cobalt valley.
 for(const edge of [a,e]){if(edge>0&&edge<PERIOD)block(m,x,-.045,edge,w,.08,.102,honey,METAL)}
}
function rail(m,b){
 const x=1.42
 for(const d of [37.4,40.42,43.60,46.58]){
  block(m,x,.026,d,.246,.052,.21,dark,METAL)
  for(const s of [-1,1])block(m,x+s*.084,.058,d,.022,.02,.04,tin,METAL)
  plumbing(m,[[x,.045,-d],[x,.401,-d]],.032,lead,METAL,12)
  boxShadow(b,x,d,.067,.067,0,.413,.63)
 }
 const pts=[[x,.337,-37],[x,.379,-37.01],[x,.398,-37.042],[x,.399,-37.10],[x,.399,-46.90],[x,.398,-46.958],[x,.379,-46.99],[x,.336,-47]]
 plumbing(m,pts,.023,[.88,.72,.46],METAL,14)
 boxShadow(b,x,42,.054,9.98,.38,.42,.60)
}
function hatch(m,b,x,d){
 block(m,x,.052,d,.89,.10,1.32,lead,METAL);block(m,x,.089,d,.76,.050,1.19,verdigris,SLOTS)
 for(const s of [-1,1])block(m,x-.34,.117,d+s*.36,.12,.053,.15,[.60,.55,.39],METAL)
 plumbing(m,[[x+.31,.11,-d-.12],[x+.31,.16,-d-.12],[x+.31,.16,-d+.12],[x+.31,.11,-d+.12]],.014,cream,METAL,6)
 boxShadow(b,x,d,.88,1.30,.01,.105,.52)
}
function stencil(m,x,d,n){
 // Numbered service bays use sprayed metal stencil cuts and a registration cross.
 const tone=[.27,.36,.29],height=.72,width=.38,stroke=.074
 function dash(xx,yy,w,h){plate(m,x+xx,.015,d+yy,w,h,tone,INK)}
 const digit=(xx,num)=>{
  const bits=({0:[0,1,2,3,4,5],1:[1,2],2:[0,1,6,4,3],3:[0,1,2,3,6],7:[0,1,2]})[num]
  for(const k of bits){
   if(k===0||k===6||k===3){const yy=k===0?height/2:k===3?-height/2:0
    dash(xx-width*.16,yy,width*.34,stroke);dash(xx+width*.215,yy,width*.27,stroke)
   }else{const sx=k===1||k===2?1:-1,sy=k===1||k===5?1:-1;dash(xx+sx*width*.46,sy*height*.25,stroke,height*.385)}
  }
 }
 digit(-.24,0);digit(.25,n);dash(-.56,0,.021,.95);dash(-.59,.46,.12,.019);dash(-.59,-.46,.12,.019)
}
function marks(m){
 // Modest offset landing stripes and worn service labels identify the three roof spans.
 const c=[.87,.82,.54]
 stencil(m,1.81,2.00,7);stencil(m,2.18,26.33,2);stencil(m,-1.85,62.04,3)
 for(const d of [20.45,55.45]){
  for(const s of [-1,1])for(let i=0;i<4;i++){const x=s*(2.54+i*.20);m.face([[x-.045,.013,-d],[x+.055,.013,-d],[x+.055+s*.175,.013,-d+.37],[x-.045+s*.175,.013,-d+.37]],c,INK,1,null,[0,1,0])}
 }
 for(const d of [4.45,26.1,63.4]){
  const count=d<10?1:d<30?2:3,x=-2.27
  for(let i=0;i<count;i++){const xx=x+i*.185;plate(m,xx,.014,d,.095,.70,c,INK)}
  plate(m,x+.13,.014,d-.44,.77,.046,c,INK);plate(m,x-.15,.014,d,.035,.91,c,INK)
 }
}
function waterTower(m,x,d,y){
 const base=[x,y,-d],body=[.44,.37,.26]
 for(const a of [-1,1])for(const s of [-1,1]){
  plumbing(m,[[x+a*1.11,y,-d+s*1.11],[x+a*.86,y+2.86,-d+s*.86]],.081,dark,METAL,6)
  plumbing(m,[[x+a*1.07,y+.41,-d+s*1.07],[x-a*.89,y+2.44,-d+s*.89]],.037,lead,METAL,5)
 }
 profile(m,base,[[2.49,.85,.85],[2.78,1.32,1.32],[2.92,1.34,1.34],[4.96,1.34,1.34],[5.04,1.42,1.42],[5.69,.055,.055]],body,METAL,0,26)
 for(const h of [3.04,3.69,4.35,4.86])profile(m,base,[[h,1.36,1.36],[h+.038,1.36,1.36]],dark,METAL,0,26)
}
function satellite(m,x,d,w,l,top,idx){
 const col=[[.39,.48,.41],[.36,.44,.42],[.53,.46,.32],[.47,.53,.39]][idx%4],height=38+(idx%4)*5
 block(m,x,top-height*.5,d,w,height,l,col,CITY)
 block(m,x,top-.16,d,w+.23,.36,l+.23,lead,METAL)
 for(let level=1;level<Math.min(12,Math.floor(height/3.1));level++){
  if(idx%3===1&&level%2===1)continue
  block(m,x,top-3.10*level,d,w+.17,.15,l+.20,shade(col,1.10),PLINTH)
 }
 block(m,x+.3,top+.64,d+l*.22,w*.43,1.30,Math.min(3.7,l*.43),shade(col,.8),SLOTS)
 if(idx%4===0)waterTower(m,x-w*.21,d-l*.15,top+.02)
}
function district(m){
 const rng=random(351083)
 // Heights are kept below the playable roof to expose the sunset and the drop.
 satellite(m,-15.8,14.5,7.1,8.8,-8.7,0)
 satellite(m,-9.1,39.4,6.5,19.2,-2.59,14)
 satellite(m,18.6,32.2,8.2,14.1,-7.5,1)
 satellite(m,11.5,60.0,8.1,18.25,-2.85,13)
 satellite(m,-25,55.5,9.7,13.1,-15.6,2)
 satellite(m,32.5,8,8,7.7,-17.3,3)
 for(let i=0;i<8;i++){
  const side=i%2?1:-1
  satellite(m,side*(45+29*rng()),8+61*rng(),4.4+6*rng(),5.1+8*rng(),-22+10*rng(),4+i)
 }
}
function sculpture(){
 const m=new Batch(),sh={p:[],a:[],i:[]}
 for(let i=0;i<intervals.length;i++){
  const [a,e,center,width]=intervals[i];building(m,a,e,i,center,width)
  for(const side of [-1,1])parapet(m,sh,side,a+.15,e-.15,center,width)
 }
 airHandler(m,sh,-2.65,9.2,.97,true)
 stack(m,sh,2.83,4.65,.62,.13);stack(m,sh,-2.92,16.87,.91,.155)
 hatch(m,sh,2.49,13.81)
 airHandler(m,sh,2.64,30.45,1.06,true);stack(m,sh,-2.82,33.62,.69,.147)
 rail(m,sh);hatch(m,sh,-2.89,43.9)
 airHandler(m,sh,-2.72,51.2,.80,false);stack(m,sh,2.92,52.35,.63,.112)
 airHandler(m,sh,2.72,66.13,.83,false);stack(m,sh,-2.88,69.50,.76,.12)
 // Narrow conduit runs link the plant enclosures to their curb and stand clear of the rider.
 for(const [x,d,len] of [[-3.28,10.4,10.6],[3.23,32.3,9.1],[-3.24,47.23,6.9],[3.26,64.1,5.6]]){
  for(const shift of [-.048,.048])plumbing(m,[[x+shift,.103,-d+.5*len],[x+shift,.103,-d-.5*len+.21],[x+shift,.08,-d-.5*len+.09],[x+shift,.035,-d-.5*len]],.024,tin,METAL,7)
  for(let n=1;n<len;n+=1.85)block(m,x,.072,d-.5*len+n,.25,.11,.063,dark,METAL)
 }
 marks(m);district(m)
 const shadowGeometry=new Geometry({attributes:{position:{data:new Float32Array(sh.p)},softness:{size:1,data:new Float32Array(sh.a)}},index:new Uint32Array(sh.i)})
 return [m.geometry(),shadowGeometry]
}
// A boulevard made of straight tower spans. Interpolating the plan only at joints
// keeps each facade planar. The skating frame advances and gently turns with the boulevard.
const plan=`
float survey(float s){return 5.36*sin(s*.049)+2.83*sin(s*.088+.62);}
float street(float s){
 float start=floor(s/72.)*72.,p=s-start,a=start,b=start+22.06;
 if(p>57.24){a=start+57.24;b=start+72.;}
 else if(p>22.06){a=start+22.06;b=start+57.24;}
 return mix(survey(a),survey(b),(s-a)/(b-a));
}
float bend(float ahead,float now){
 float heading=(survey(now+16.)-survey(now-16.))/32.;
 float phase=mod(now,72.);
 float railApproach=smoothstep(29.,36.8,phase)*(1.-smoothstep(47.1,53.,phase));
 heading=mix(heading,(street(now+1.)-street(now-1.))*.5,railApproach);
 return street(now+ahead)-street(now)-ahead*heading;
}`
const vertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 viewMatrix,modelMatrix,projectionMatrix;out vec3 local,world,N,tint;out vec4 tag;out float distanceZ;uniform float travel;
${plan}
void main(){vec4 p=modelMatrix*vec4(position,1.);p.x+=bend(-p.z,travel);vec4 eye=viewMatrix*p;local=position;world=p.xyz;N=normal;tint=paint;tag=spec;distanceZ=-eye.z;gl_Position=projectionMatrix*eye;}`
const fragment=`
in vec3 local,world,N,tint;in vec4 tag;in float distanceZ;uniform sampler2D mineral;uniform vec3 cameraPosition;uniform float tick;out vec4 ink;
float H(vec2 st){vec3 t=fract(vec3(st.xyx)*vec3(.1031,.11369,.13787));t+=dot(t,t.yxz+19.19);return fract((t.x+t.y)*t.z);}
float band(float n,float a,float b,float aa){return smoothstep(a-aa,a+aa,n)*(1.-smoothstep(b-aa,b+aa,n));}
float stripe(float d,float width,float aa){return 1.-smoothstep(width,width+aa,abs(d));}
float seam(float x,float wide,float aa){return stripe((fract(x+.5)-.5),wide,aa);}
void main(){
 vec3 norm=normalize(N),sun=normalize(vec3(-.18,.33,-.925)),viewdir=normalize(cameraPosition-world),c=tint;
 float k=tag.x,farFade=1.-exp(-max(distanceZ-12.,0.)*.004),sunlight=max(0.,dot(norm,sun));
 vec2 face=abs(norm.x)>.52?local.zy:local.xy;
 if(k<.5){
  vec2 p=local.xz,texUV=p*.20;
  vec3 raw=texture(mineral,texUV).rgb;
  vec3 second=texture(mineral,p.yx*.072+vec2(.35,.12)).rgb;
  float m=dot(raw,vec3(.32,.50,.18)),m2=dot(second,vec3(.32,.50,.18));
  float softMineral=dot(textureLod(mineral,texUV,3.).rgb,vec3(.32,.50,.18));
  float pigment=mix(m,softMineral,.52);
  float row=floor((p.y+.7)/3.58);vec2 panel=vec2((p.x+row*.71)/2.72,(p.y+.7)/3.58);
  float age=H(floor(panel)),d=-p.y;
  float stain=.48+.28*sin(d*.183+.82*sin(d*.37)+.48*p.x)+.21*cos(.47*d-.82*p.x);
  float green=smoothstep(.37,.94,.29+stain*.66+2.50*(.59-m2)+1.44*(.57-pigment)+.19*(age-.5));
  vec3 warm=mix(vec3(.835,.665,.395),vec3(.97,.778,.408),.37+m*.50);
  vec3 cooled=mix(vec3(.33,.455,.318),vec3(.65,.66,.385),m);
  c=mix(warm,cooled,green*.84)*(.73+.51*pigment+.06*m2+.10*(age-.5));
  vec2 aa=max(fwidth(panel),vec2(.0005));
  float sx=seam(panel.x,.0018,aa.x*1.2),sz=seam(panel.y,.0018,aa.y*1.2);
  float grout=max(sx,sz)*(1.-smoothstep(.12,.37,max(aa.x,aa.y)));
  float rim=max(seam(panel.x+.0032,.001,aa.x),seam(panel.y-.0035,.001,aa.y));
  c*=1.-.24*grout;c+=vec3(.088,.072,.039)*rim*(1.-grout);
  // Wind-deposited verdigris, sealant repairs and wheel-polished concrete have different roughness.
  float sideGrad=smoothstep(1.65,3.59,abs(p.x));float tide=pow(mix(m,.8*m2+.2*m,.5),2.);
  c=mix(c,vec3(.27,.40,.275)+.22*m,sideGrad*(.15+.37*tide));
  vec2 edit=(p-vec2(-1.79,-12.45))/vec2(.84,1.56);float repair=1.-smoothstep(.93,1.02,max(abs(edit.x),abs(edit.y))+.05*(m-.5));
  vec2 paper=(p-vec2(1.73,-49.18))/vec2(.54,1.80);repair=max(repair,1.-smoothstep(.93,1.02,max(abs(paper.x),abs(paper.y))));
  c=mix(c,c*vec3(.67,.77,.73),repair*.62);
  float skim=pow(max(0.,dot(normalize(viewdir+sun),norm)),7.);
  c+=vec3(.177,.116,.036)*skim*(.36+.74*m);
 }else if(k<1.5||(k>5.5&&k<6.5)){
  // The rear face lies in cool skylight. Chamfered reveals spill warm light over the far jamb.
  float main=1.-step(5.,k);vec2 uv=face/vec2(mix(1.65,1.80,main),3.08)+vec2(.15,.0);
  vec2 ff=fract(uv),aa=clamp(fwidth(uv),vec2(.0007),vec2(.18)),cell=floor(uv);
  float grime=texture(mineral,face*vec2(.115,.032)).g;
  float streak=texture(mineral,face*vec2(.117,.012)+vec2(.29,.2)).g;
  float renderAge=H(vec2(cell.x,floor(cell.y*.50))),rain=(.07-.16*streak)+.09*(renderAge-.42);

  c=tint*(vec3(.20,.30,.32)+vec3(.87,.69,.38)*(sunlight*.86+.25*max(norm.y,0.))+.12*abs(norm.x))*(.74+.39*grime+rain);
  c+=vec3(.127,.080,.031)*max(norm.x,0.)*(.60+grime);
  c+=vec3(.052,.082,.108)*max(norm.z,0.)*(.7+.44*streak);
  float pane=band(ff.x,.125,.85,aa.x)*band(ff.y,.255,.823,aa.y)*step(abs(norm.y),.45);
  float bevel=band(ff.x,.10,.87,aa.x)*band(ff.y,.218,.84,aa.y)*step(abs(norm.y),.45);
  c=mix(c,vec3(.071,.12,.13)*(1.+.30*grime),bevel*.83);
  float glazing=H(cell+27.);
  float reflection=.5+.5*sin(face.x*.50+world.y*.13+grime*3.7);
  vec3 glass=mix(vec3(.054,.133,.192),vec3(.126,.305,.343),ff.y+.22*reflection+.12*grime);
  glass+=vec3(.098,.043,.068)*reflection*ff.y;
  glass*=.88+.21*glazing;

  float curtain=step(.53,glazing)*smoothstep(.19,.98,ff.x+.27*glazing)*(.34+.5*H(cell+14.2));
  glass=mix(glass,vec3(.44,.48,.38),curtain);
  glass=mix(glass,vec3(.81,.57,.287),step(.925,glazing)*(.75+.20*ff.y));
  glass*=1.-.54*stripe(ff.x-.479,.011,aa.x);
  c=mix(c,glass,pane);c+=vec3(.116,.092,.051)*band(ff.y,.211,.238,aa.y)*band(ff.x,.08,.91,aa.x);
  c*=1.-.14*band(ff.x,.10,.89,aa.x)*band(ff.y,.16,.215,aa.y);
  c+=vec3(.046,.034,.027)*band(ff.x,.113,.13,aa.x)*band(ff.y,.25,.82,aa.y);

 }else if(k<2.5){
  float grain=texture(mineral,(abs(norm.y)>.51?local.xz:face)*.42).g;
  c=tint*(vec3(.26,.38,.36)+vec3(.90,.72,.40)*(sunlight+.39*max(norm.y,0.)))*(.79+.35*grain);
 }else if(k<4.5){
  float gleam=pow(max(0.,dot(norm,normalize(sun+viewdir))),25.);float sky=max(0.,norm.y)*.35+.16*max(0.,-norm.z);
  c=tint*(vec3(.24,.38,.405)+vec3(.92,.72,.34)*(sunlight+sky))+.08*vec3(.77,.39,.34)*abs(norm.x)+vec3(.58,.41,.16)*gleam;
  if(k>3.5&&abs(norm.y)<.45){
   float wave=fract(face.y*26.);float vent=band(wave,.11,.58,clamp(fwidth(face.y)*21.,.018,.4));
   float split=band(fract(face.x*2.35),.035,.91,clamp(fwidth(face.x)*2.3,.01,.31));
   c=mix(c,vec3(.09,.15,.16),vent*split*.72);
  }
 }else if(k<5.5){
  vec2 q=2.*(tag.zw-.5);float r=length(q),a=atan(q.y,q.x);float blade=sin(a*6.+r*2.45-tick*2.3);
  c=mix(vec3(.076,.125,.145),vec3(.22,.283,.247),smoothstep(-.08,.18,blade));
  float groove=max(seam(r*5.9,.060,max(.035,fwidth(r)*5.0)),max(stripe(q.x,.025,fwidth(q.x)),stripe(q.y,.025,fwidth(q.y))));
  c=mix(c,vec3(.59,.57,.39),groove*.91);c=mix(c,vec3(.60,.55,.36),1.-smoothstep(.108,.14,r));
 }else if(k>7.5){
  float wear=texture(mineral,local.xz*1.07).g;
  float chip=smoothstep(.58,.69,wear)*.56;c=mix(tint*(.87+.22*wear),vec3(.78,.67,.425),chip);
 }else{c=tint;}
 float low=1.-exp(-max(-world.y-6.,0.)*.022);vec3 air=mix(vec3(.20,.32,.43),vec3(.065,.225,.30),low);
 c=mix(c,air,min(.74,.67*farFade+.37*low));ink=vec4(clamp(c,vec3(.01),vec3(1.)),1.);
}`
const shadowVertex=`in vec3 position;in float softness;uniform mat4 modelMatrix,projectionMatrix,viewMatrix;uniform float travel;out float soft;out vec2 absolute;
${plan}
void main(){soft=softness;absolute=position.xz;vec4 p=modelMatrix*vec4(position,1.);p.x+=bend(-p.z,travel);gl_Position=projectionMatrix*viewMatrix*p;}`
const shadowFragment=`in float soft;in vec2 absolute;out vec4 ink;void main(){
 float d=mod(-absolute.y,72.),x=absolute.x;
 float center=d<21.01?-.63:(d<56.01?.90:-.29),w=d<21.01?4.21:(d<56.01?4.37:3.53);
 if(abs(x-center)>w||(d>21.&&d<23.15)||(d>56.&&d<58.5))discard;
 ink=vec4(.061,.146,.168,soft);
}`

export function createRoofs(){
 const root=new Node(),tick={value:0},travel={value:0},stone={value:null},instances=[]
 const [shape,shadeMesh]=sculpture()
 const opaque=material({vertex,fragment,uniforms:{tick,mineral:stone,travel},cull:'none'})
 const shadow=material({vertex:shadowVertex,fragment:shadowFragment,blend:'alpha',depthWrite:false,cull:'none',uniforms:{travel}})
 // Three identical contiguous periods. Relocate behind-camera copies beyond the far plane.
 for(let i=-1;i<=2;i++){
  const group=new Node(),concrete=new Node(shape,opaque),cast=new Node(shadeMesh,shadow)
  concrete.cull=false;cast.cull=false;concrete.name='Sunset residential roof, cooling plant and enamel grind rail';cast.name='Roof plant contact and projected shadows';cast.order=2
  group.name='Brutalist slab tower '+i;group.add(concrete,cast);root.add(group);instances.push(group)
 }
 let dead=false
 const ready=loadTexture(mineralURL,{srgb:false,wrap:'repeat',anisotropy:8}).then(tex=>{if(dead)tex.dispose();else stone.value=tex})
 function update(state){const d=state.distance||0,cycle=((d%PERIOD)+PERIOD)%PERIOD;tick.value=state.time||0;travel.value=d
  for(let i=0;i<instances.length;i++)instances[i].position=[0,0,cycle-(i-1)*PERIOD]
 }
 update({});return {root,ready,update,dispose(){dead=true;stone.value?.dispose();shape.dispose();shadeMesh.dispose()}}
}
