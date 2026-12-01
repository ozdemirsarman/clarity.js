import { CASTS, Geometry, LIGHTS, Node, Texture, loadTexture, box, cylinder, lathe, linear, material, normals, rotateX, rotateY, scale, sphere, torus } from '@clarity-js/gl'
import { BASE } from '../shared/exhibits.js'

const TAU=Math.PI*2
const fireCentre=[2.25,1.70,-2.24]
const WOOD=1, BRICK=2, IRON=3, COPPER=4, MORTAR=5, GLASS=6, FIRE=7, SOOT=8, BULB=9, WALL=10, PANE=12

function randomise(seed){
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

const workshopVertex=/* glsl */ `
in vec3 position,normal,color;
in vec2 surface;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vWorld,vNormal,vColor; out vec2 vSurface; out float vDepth;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 vWorld=w.xyz; vNormal=mat3(modelMatrix)*normal; vColor=color; vSurface=surface;
 vec4 v=viewMatrix*w; vDepth=-v.z; gl_Position=projectionMatrix*v;
}`

const workshopFragment=/* glsl */ `
in vec3 vWorld,vNormal,vColor; in vec2 vSurface; in float vDepth;
uniform vec3 cameraPosition; uniform float uHeatTime;
uniform sampler2D uBenchMap; uniform float uMapLoaded; uniform vec3 uGlassState;
out vec4 o;
${LIGHTS}
float rand(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
float n2(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
}
float fb(vec2 v){return .56*n2(v)+.28*n2(v*2.03+3.17)+.16*n2(v*4.10+18.4);}
void main(){
 vec3 p=vWorld,N=normalize(vNormal),V=normalize(cameraPosition-p),A=vColor;
 vec3 lightP=vec3(2.25,1.70,-2.24), L=normalize(lightP-p);
 float t=uHeatTime, kind=vSurface.x, ownLight=vSurface.y, bright=0., metal=.0, rough=.78;
 vec2 uv=abs(N.y)>.68?p.xz:(abs(N.x)>.70?p.zy:p.xy);
 float bump=0., patina=fb(uv*2.3), grain=n2(uv*47.);
 vec3 tint=vec3(1.);
 if(kind<1.5){
   // Long pores, medullary rays and knots follow the plank, with fine steel-tool marks across its grain.
   vec2 wuv=abs(N.y)>.72?p.xz:p.xy;
   float longWarp=n2(wuv*vec2(.78,2.1)+.5)*.34+.087*sin(wuv.x*1.8+.56);
   float knots=exp(-dot((wuv-vec2(-.90,.47))*vec2(.93,4.8),(wuv-vec2(-.90,.47))*vec2(.93,4.8)));
   knots+=.85*exp(-dot((wuv-vec2(1.71,-.75))*vec2(1.30,6.7),(wuv-vec2(1.71,-.75))*vec2(1.30,6.7)));
   float rings=.5+.5*sin(wuv.y*71.+longWarp*51.+9.1*knots+2.3*sin(wuv.x*1.7+wuv.y*12.));
   float fibre=fb(vec2(wuv.x*7.3,wuv.y*138.+longWarp*40.));
   float pores=smoothstep(.66,.87,fibre), growth=smoothstep(.33,.89,rings);
   float scratches=pow(abs(sin(wuv.x*91.+wuv.y*34.+7.3*n2(wuv*.85))),52.)*smoothstep(.60,.82,n2(wuv*5.8));
   A*=.65+.30*fibre+.18*growth; A*=1.-.22*pores;
   A+=vec3(.086,.048,.020)*scratches;
   float stain=1.-.48*exp(-dot((p.xz-vec2(-.33,.12))*vec2(1.14,1.48),(p.xz-vec2(-.33,.12))*vec2(1.14,1.48)));
   A*=stain;
   A=mix(A,vec3(.056,.049,.038),.26*patina);
   A*=1.-.18*knots;
   rough=.45+.28*fibre; bump=.00052*(growth+fibre);
   if(p.y>-.32 && p.y<.05){
     vec3 sampleColor=texture(uBenchMap,wuv*vec2(.28,.41)+vec2(.15,.04)).rgb;
     float textureLuma=dot(sampleColor,vec3(.25,.58,.17));
     A=mix(A,A*.19+sampleColor*.69,uMapLoaded);
     rough=mix(rough,.31+.38*textureLuma,uMapLoaded);
     bump+=.0017*textureLuma*uMapLoaded;
   }
 }else if(kind<2.5||kind>9.5&&kind<10.5){
   if(kind>9.5){
     vec2 grid=uv*vec2(2.32,4.6); grid.x+=.5*mod(floor(grid.y),2.);
     vec2 f=fract(grid); float d=min(min(f.x,1.-f.x)*1.9,min(f.y,1.-f.y));
     float mortar=1.-smoothstep(.035,.071,d+.022*(fb(uv*8.)-.5));
     A*=.71+.44*rand(floor(grid));
     A=mix(A,vec3(.059,.046,.034),mortar*.78);
     bump+=.006*(1.-mortar);
   }
   float grit=fb(uv*vec2(29.,37.)), spots=smoothstep(.61,.85,n2(uv*93.));
   A*=.57+.70*patina+.28*grit;
   A=mix(A,vec3(.022,.018,.017),spots*.27);
   A=mix(A,vec3(.034,.025,.021),.28*patina);
   float soot=.33+.67*smoothstep(.25,1.55,length((p.xy-vec2(2.25,1.69))*vec2(.95,.98)));
   if(p.z < -2.01 && p.z > -3.35 && p.x>.49)A*=soot;
   rough=.94; bump+=.00138*(grit+patina);
 }else if(kind<4.6){
   metal=kind<3.5?.73:.81;rough=.25+.27*patina;
   float scuff=pow(abs(sin(uv.x*188.+uv.y*61.+3.*n2(uv*.8))),35.)*grain;
   A*=.63+.56*patina+scuff*.25;bump=.001*grain;
   if(p.y<.04 && p.y>0. && abs(p.x)<.95 && abs(p.z)<.9){
     float worn=dot(texture(uBenchMap,uv*vec2(.39,.53)+vec2(.473,.68)).rgb,vec3(.25,.58,.17));
     A*=mix(1.,.75+worn*.91,uMapLoaded);rough=.35+.23*patina+.19*worn;
   }
 }else if(kind<5.5){
   A*=.69+.52*patina+.14*grain;bump=.0025*grain;
 }else if(kind<6.5){
   float rim=pow(1.-abs(dot(N,V)),2.5);vec3 R=reflect(-V,N);
   float forge=pow(max(0.,dot(R,normalize(lightP-p))),12.);
   float strip=exp(-pow((R.x+.51)*7.5,2.))*smoothstep(-.68,.36,R.y);
   float fineStrip=exp(-pow((R.x-.28)*22.,2.))*.70;
   vec3 c=A*(.15+.73*rim)+vec3(.68,.29,.095)*forge+vec3(.39,.44,.39)*(strip+fineStrip)*(.3+.7*rim);
   o=vec4(finish(c,vDepth),1.);return;
 }else if(kind<7.5){
   vec2 q=p.xy-vec2(2.25,1.70);
   float conv=fb(q*vec2(4.8,1.7)+vec2(t*.19,-t*.68));
   float tongue=fb(q*vec2(10.5,3.5)+vec2(t*.35,-t*1.53)+conv*2.);
   float heat=clamp(.79-.56*length(q*vec2(.95,.83))+.61*(conv-.47)+.37*(tongue-.5),0.,1.);
   float strands=smoothstep(.49,.81,tongue+.15*(conv-.5));
   vec3 c=mix(vec3(.48,.025,.001),vec3(2.15,.29,.012),smoothstep(.13,.64,heat));
   c=mix(c,vec3(3.70,1.05,.082),strands*smoothstep(.45,.77,heat));
   c*=.91+.10*sin(t*5.2+conv*6.);
   c*=.67+.33*(1.-smoothstep(.12,.76,q.y+.29*abs(q.x)));
   o=vec4(finish(c,vDepth),1.);return;
 }else if(kind<8.5){
   A*=.43+.62*patina; A+=vec3(.057,.011,.002)*grain; rough=.93;
 }else if(kind<9.5){
   o=vec4(finish(A*ownLight,vDepth),1.);return;
 }else if(kind>11.5){
   float smear=fb(uv*vec2(2.0,4.3)), drip=fb(uv*vec2(14.2,1.4));
   float light=clamp(.20+.44*(p.y-2.2)+.43*smear+.13*drip,0.,1.);
   vec3 c=mix(vec3(.01,.022,.028),vec3(.14,.20,.18),light)*(.66+.34*patina);
   o=vec4(finish(c,vDepth),1.);return;
 }else{
   A*=.76+.16*grain+.16*patina;
 }
 if(bump!=0.){
   vec3 dx=dFdx(p),dy=dFdy(p);
   vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);
   N=normalize(abs(det)*N - sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2));
 }
 float dist=distance(lightP,p);
 float irrad=(1.16+.085*sin(t*4.2)+.10*sin(t*6.8+.5))/(.66+dist*dist*.65);
 float receive=.16+.84*max(0.,dot(N,L));
 vec3 c=shade(A,N,p,V,rough,metal,sunShadow(p,N))+A*.055;
 c+=A*vec3(1.75,.58,.135)*receive*irrad;
 if(kind<2.5 || kind>9.5){
   float ambient=1.-.31*smoothstep(2.,5.1,abs(p.z));
   float furnaceShoulder=smoothstep(.49,1.90,length((p.xy-vec2(2.25,1.7))*vec2(.95,1.21)));
   if(kind>1.5 && kind<2.5)c*=mix(1.,.46,furnaceShoulder);
   if(p.z < -4.4 && p.x<.25){
     float s=min(abs(p.y-1.04),min(abs(p.y-2.16),abs(p.y-3.22)));
     ambient*=.58+.42*smoothstep(.0,.41,s);
   }
   c*=ambient;
 }
 // Cooled scales and a few edges in the arch radiate. Light falls off inside the bore.
 c+=vec3(1.26,.193,.017)*ownLight*(.85+.15*sin(t*3.+p.x*2.));
 if(N.y>.64 && p.y<.052 && p.y>-.10){
   // The furnace shines through the transparent waist and base toward the
   // front-left. Profile, reheat and tea fill alter the width and attenuation.
   vec2 lightAxis=normalize(vec2(-.74,.78)), crossCast=vec2(-lightAxis.y,lightAxis.x);
   vec2 local=p.xz-vec2(-.03,-.01);
   float along=dot(local,lightAxis), side=dot(local,crossCast);
   float width=.40+.49*uGlassState.z+max(0.,along)*.073;
   float pulse=.012*sin(t*1.18+along*5.)+.025*(patina-.5);
   float envelope=exp(-max(0.,along)*1.08)*smoothstep(-.24,.04,along);
   float a=side/(width+.12);
   float lineA=exp(-abs(abs(a)-(.63+.13*sin(along*6.65+.5)+pulse))*24.);
   float lineB=exp(-abs(a-.31*sin(along*6.4+1.)-.12*cos(along*12.5))*26.);
   float arcs=exp(-abs(sin(along*12.7-.81*a*a+1.9*pulse)) * 13.5)*(1.-smoothstep(.57,1.1,abs(a)));
   float speck=.64+.36*n2(uv*35.);
   c+=vec3(1.24,.44,.088)*envelope*(lineA*.76+lineB*.43+arcs*.31)*speck*(.83+.36*uGlassState.x)*(1.-.51*uGlassState.y);
   float furnaceCast=exp(-pow((p.x-1.35-.32*p.z)*2.,2.))*(.84+.16*sin(8.5*p.z+4.5*patina));
   c+=vec3(.20,.063,.012)*furnaceCast*(.38+.62*patina);
 }
 c=mix(c,vec3(.022,.015,.014),smoothstep(6.8,15.,distance(p,cameraPosition))*.09);
 o=vec4(finish(max(c,0.),vDepth),1.);
}`

class WorkshopBatch {
  constructor(){
    this.vertices=[];this.colors=[];this.surface=[];this.normal=[];this.cache=new Map()
  }
  add(triangles,color,kind,glow=0,crease=0) {
    if(!this.cache.has(color))this.cache.set(color,linear(color))
    const rgb=this.cache.get(color), n=normals(triangles,crease)
    for(let i=0;i<triangles.length;i+=3){
      this.vertices.push(triangles[i],triangles[i+1],triangles[i+2])
      this.normal.push(n[i],n[i+1],n[i+2]);this.surface.push(kind,glow);this.colors.push(...rgb)
    }
  }
  mesh(tris,x,y,z,color,kind,glow=0,crease=0){
    for(let i=0;i<tris.length;i+=3){tris[i]+=x;tris[i+1]+=y;tris[i+2]+=z}
    this.add(tris,color,kind,glow,crease)
  }
  block(x,y,z,w,h,d,color,kind,glow=0){this.mesh(box(w,h,d),x,y,z,color,kind,glow)}
  rod(a,b,radius,color,kind,sides=9,top=radius){
    const D=b.map((n,i)=>n-a[i]), len=Math.hypot(...D), axis=D.map(v=>v/len)
    const side=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0]
    const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const xx=cross(side,axis), xl=Math.hypot(...xx), X=xx.map(v=>v/xl), Z=cross(X,axis)
    const tris=cylinder(radius,len,sides,{top})
    for(let i=0;i<tris.length;i+=3){
      const x=tris[i],y=tris[i+1]+len*.5,z=tris[i+2]
      for(let k=0;k<3;k++)tris[i+k]=a[k]+X[k]*x+axis[k]*y+Z[k]*z
    }
    this.add(tris,color,kind)
  }
  toNode(lights,time,uniforms){
    const geo=new Geometry({attributes:{
      position:{data:new Float32Array(this.vertices)}, normal:{data:new Float32Array(this.normal)}, color:{data:new Float32Array(this.colors)}, surface:{data:new Float32Array(this.surface),size:2},
    }})
    return new Node(geo,material({vertex:workshopVertex,fragment:workshopFragment,uniforms:{...lights.uniforms,...uniforms,uHeatTime:time},cull:'none'}))
  }
}

function wedge(a,b,r,R,z0,z1,cx,cy) {
  const p=(ang,rad,z)=>[cx+Math.cos(ang)*rad,cy+Math.sin(ang)*rad,z]
  const f=[p(a,r,z0),p(b,r,z0),p(b,R,z0),p(a,R,z0)]
  const k=[p(a,r,z1),p(b,r,z1),p(b,R,z1),p(a,R,z1)]
  const quad=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d]
  const tri=[...quad(f[0],f[3],f[2],f[1]),...quad(k[0],k[1],k[2],k[3])]
  for(let j=0;j<4;j++)tri.push(...quad(f[j],f[(j+1)%4],k[(j+1)%4],k[j]))
  return tri
}

function brickOven(b,rng){
  const cx=fireCentre[0], cy=1.57, zf=fireCentre[2],pick=(list)=>list[Math.floor(rng()*list.length)]
  const firebrick=['#8b5039','#a96343','#7c4734','#754334','#9b593c','#80503d','#aa6e4f']
  const fireClay=['#8c674c','#a7835e','#997455','#7d5e4a']
  // The front arch really is hollow. Successive rings recede into a glowing refractory tunnel.
  for(let depth=0;depth<4;depth++){
    const z=zf-depth*.174, r=.73-depth*.026
    for(let j=0;j<17;j++){
      const angle=(j+.5)*Math.PI/17
      const rOuter=depth===0?r+.26:r+.16
      b.add(wedge(j*Math.PI/17+.006,(j+1)*Math.PI/17-.006,r,rOuter,z+.03,z-.16,cx,cy),
        depth===0?pick(firebrick):pick(fireClay),BRICK,depth===0?.017:(.11+.04*depth)*(.8+.2*Math.sin(angle)))
    }
  }
  for(const side of [-1,1])for(let row=0;row<3;row++)for(let back=0;back<4;back++){
    b.block(cx+side*.858,1.03+(row+.5)*.18,zf-back*.174-.05,.25,.164,.17,pick(firebrick),BRICK,back*.054)
  }
  b.block(cx,1.043,zf-.19,1.82,.12,.92,'#886047',BRICK,.085)
  b.block(cx,.95,zf+.01,2.22,.10,.91,'#3b3633',IRON)
  // Segmental brickwork around the opening; behind it a masonry barrel shoulders into the flue.
  for(let row=0;row<14;row++){
    const y=.16+row*.205, inside=Math.max(.0,.996**2-(y-cy)**2)
    const gap=y<cy && y>1.? .99 : y>=cy&&inside>0? Math.sqrt(inside):0
    const roofNarrow=Math.max(0.,y-2.28), half=1.61-roofNarrow*.39
    const start=-half-.37*((row%2)*.5)
    for(let i=0;i<10;i++){
      const left=Math.max(-half,start+i*.39), right=Math.min(half,start+(i+1)*.39-.017)
      if(right-left<.04)continue
      const spans=gap?[[left,Math.min(right,-gap)],[Math.max(left,gap),right]]:[[left,right]]
      for(const [l,r] of spans)if(r-l>.055)b.block(cx+(l+r)/2,y,zf-.30-(.11+rng()*.025),(r-l)*.995,.184,.35,pick(firebrick),BRICK)
    }
  }
  for(const side of [-1,1]){
    const sx=cx+side*1.51
    for(let row=0;row<13;row++)for(let i=0;i<5;i++){
      const z=zf-.57-i*.37-(row%2)*.18
      b.block(sx-(.05*Math.max(row-10,0))*side,.15+row*.202,z,.26,.185,.35,pick(firebrick),BRICK)
    }
  }
  b.block(cx,-.04,zf-1.1,3.35,.25,2.62,'#4c4239',MORTAR)
  b.block(cx,2.96,zf-1.09,2.61,.22,2.22,'#534036',BRICK)
  b.block(cx,3.12,zf-1.25,2.12,.18,1.94,'#493d35',BRICK)
  b.block(cx,3.33,zf-1.36,1.55,.29,1.50,'#46392f',BRICK)
  b.rod([cx,3.43,zf-1.35],[cx,6.2,zf-1.35],.43,'#372f2c',IRON,20,.35)
  for(const y of [3.63,4.13,4.88,5.57])b.mesh(torus(.43-(y-3.63)*.026,.033,22,6),cx,y,zf-1.35,'#51443b',IRON)
  // A scorching recess with individual carbonised coals at the threshold.
  b.block(cx,1.73,zf-.74,1.43,1.39,.07,'#ffae3b',FIRE)
  for(let k=0;k<27;k++){
    const x=cx+(rng()-.5)*1.35, z=zf-.06-rng()*.56
    b.mesh(scale(sphere(.115+rng()*.085,1),1,.38+rng()*.24,.71),x,1.12,z,pick(['#3c2822','#4e3024','#713421']),SOOT,.13+rng()*.80)
  }
  // Forged bands grip the shell; bolts and rivets catch the rim light.
  for(const x of [cx-1.30,cx+1.28]){
    for(const y of [.47,.93,2.59]){
      b.block(x,y,zf-.165,.30,.095,.032,'#443d35',IRON)
      for(const hand of [-1,1])b.rod([x+hand*.11,y,zf-.16],[x+hand*.11,y,zf-.12],.035,'#766050',IRON,6)
    }
  }
}

function bench(b,rng) {
  const d=3.5,w=6.75,z0=.04
  for(let row=0;row<8;row++){
    const z=z0-d/2+(row+.5)*d/8, depth=d/8-.014
    const height=.176+(rng()-.5)*.007
    b.block(0,-height/2,z,w,height,depth,['#78472d','#845235','#73472e','#8f5839','#70452e','#955f3e','#70442d','#855337'][row],WOOD)
  }
  b.block(0,-.27,z0+1.63,w-.12,.22,.16,'#603d2a',WOOD)
  for(const side of [-1,1])for(const end of [-1,1]){
    b.block(side*3.03,-.66,end*1.48,.25,1.27,.22,'#583928',WOOD)
  }
  for(let j=0;j<8;j++)for(const x of [-3.15,-2.91,2.93,3.16]){
    const z=z0-d/2+(j+.5)*d/8
    b.rod([x,.002,z],[x,.012,z],.024,'#453c31',IRON,8)
  }
  // Recessed, slightly rounded square of marver steel directly below the piece.
  b.block(-.03,.012,-.014,1.68,.024,1.51,'#4b4744',IRON)
}

function toolsOnBench(b){
  const tong=(ox,oz,angle)=>{
    const at=(x,y,z)=>[ox+x*Math.cos(angle)-z*Math.sin(angle),y,oz+x*Math.sin(angle)+z*Math.cos(angle)]
    for(const s of [-1,1]){
      const pts=[[0,.076,s*.084],[.41,.084,s*.068],[.66,.079,-s*.03],[.91,.079,-s*.122],[1.20,.071,-s*.148],[1.24,.07,-s*.087]]
      for(let i=1;i<pts.length;i++)b.rod(at(...pts[i-1]),at(...pts[i]),i<3?.025:.021,'#66625c',IRON,8)
      b.rod(at(-.28,.075,s*.086),at(.07,.078,s*.084),.046,'#71503b',WOOD,12,.041)
    }
    b.rod(at(.61,.059,.0),at(.61,.115,.0),.045,'#ae8752',COPPER,11)
  }
  tong(.64,.84,-.49)
  // Wood shaping block with a scorched spoon, brass collar and a handle polished by use.
  b.rod([-2.27,.089,-.09],[-1.30,.11,-.32],.072,'#7d5538',WOOD,12,.077)
  b.rod([-1.45,.11,-.284],[-1.29,.11,-.32],.084,'#a27a45',COPPER,12)
  b.mesh(rotateY(scale(sphere(.31,2),1.30,.23,.70),-.27),-1.13,.11,-.37,'#4d392b',WOOD,0,35)
  // A broad brass jack with curved jaws sits at the lip of the bench.
  const points=(s)=>[[-2.81,.112,1.48+s*.095],[-2.27,.126,1.26+s*.114],[-1.90,.134,1.07+s*.16],[-1.52,.153,.91+s*.162],[-1.22,.136,.82+s*.093]]
  for(const sign of [-1,1]){
    const curve=points(sign)
    for(let j=1;j<curve.length;j++)b.rod(curve[j-1],curve[j],j>2?.048:.041,'#ae7c42',COPPER,12)
  }
  b.rod([-2.72,.078,1.36],[-2.72,.16,1.36],.057,'#5c4a39',IRON,10)
  b.rod([-2.91,.15,.37],[-1.44,.18,.10],.046,'#585047',IRON,12)
  b.mesh(scale(sphere(.128,2),1.32,.91,.87),-1.42,.17,.093,'#ab6a22',GLASS,0,50)
  // Long punties with heat-blue steel tips, resting on a two-prong bench jack.
  for(let i=0;i<3;i++){
    const z=-.87-i*.128
    b.rod([.97,.125,z],[2.74,.14,z-.25],.024,'#626461',IRON,8)
    b.rod([2.74,.14,z-.25],[2.94,.143,z-.277],.040,'#715243',WOOD,9)
  }
  b.rod([-2.70,.05,.93],[-1.76,.047,.70],.030,'#877763',IRON,9)
  b.mesh(rotateX(torus(.113,.019,21,6),Math.PI/2),-2.78,.052,.95,'#a58260',COPPER)
}

function rearWall(b,rng){
  b.block(0,1.76,-5.32,13.3,6.7,.22,'#75503e',WALL)
  b.block(-5.93,1.73,-1.21,.22,6.62,8.46,'#684838',WALL)
  b.block(0,-1.31,-.43,14,.15,11.7,'#514036',MORTAR)
  for(const x of [-5.75,-2.77,.43,4.82]){
    b.block(x,2.05,-5.10,.17,6.4,.24,'#49372b',WOOD)
    b.block(x,4.68,-2.43,.19,.37,6.5,'#4c392d',WOOD)
  }
  for(const y of [1.14,2.26,3.32]){
    b.block(-2.71,y,-4.70,2.83,.11,.68,'#785035',WOOD)
    for(const x of [-3.78,-1.66]){
      b.rod([x,y-.05,-4.47],[x,y-.43,-4.95],.031,'#514b42',IRON)
      b.block(x,y-.21,-5.02,.05,.43,.035,'#514b42',IRON)
    }
    const shades=['#4e6662','#716548','#3c6260','#64716e','#80674a','#526b69']
    for(let j=0;j<7;j++){
      if((j+Math.round(y*10))%6===0 || (y<2.7 && j>4))continue
      const x=-3.81+j*.39+rng()*.09, z=-4.68-rng()*.12
      const h=.37+rng()*.43, radius=.088+rng()*.071
      const profile=[[0,0],[radius*.84,.015],[radius,.047],[radius*.95,h*.56],[radius*.79,h*.67],[radius*.36,h*.78],[radius*.35,h*.95],[radius*.46,h*.965],[radius*.46,h],[radius*.30,h]]
      const variant=(j+Math.round(y*4))%5
      const form=variant===0 ? [[0,0],[.61,.018],[.66,.07],[1.16,.21],[1.29,.39],[1.14,.55],[.60,.65],[.26,.72],[.25,.93],[.39,.96],[.36,1.0],[.24,1.0]]
        :variant===1 ? [[0,0],[.91,.02],[1.13,.07],[1.12,.24],[.87,.45],[.28,.67],[.22,.91],[.33,.94],[.34,.99],[.20,1]]
        :variant===2 ? [[0,0],[.77,.02],[.80,.09],[.72,.17],[.93,.25],[.89,.35],[.64,.42],[.71,.51],[.87,.57],[.74,.66],[.29,.74],[.27,.94],[.37,.97],[.29,1.0]]
        :variant===3 ? [[0,0],[1.07,.02],[1.12,.09],[1.10,.49],[.99,.55],[.52,.63],[.49,.67],[.65,.70],[.62,.75],[.49,.78],[.45,.94],[.60,.96],[.60,1.0],[.44,1.0]] :null
      const outline=form?form.map(([r,v])=>[r*radius,v*h]):profile
      b.mesh(lathe(outline,18),x,y+.056,z,shades[Math.floor(rng()*shades.length)],GLASS,0,40)
    }
  }
  // An old apothecary-style tryout cabinet is set against the side wall:
  // carved arcade, brass finials and coloured ewers, all in real perspective.
  const cabinetX=-5.18, cabinetZ=-.84
  b.block(cabinetX-.32,1.56,cabinetZ,.17,3.87,2.80,'#554331',WOOD)
  for(const z of [cabinetZ-1.37,cabinetZ,cabinetZ+1.37]){
    b.block(cabinetX+.09,1.57,z,.50,3.72,.126,'#69503a',WOOD)
    b.rod([cabinetX+.36,.47,z],[cabinetX+.36,3.25,z],.054,'#766347',WOOD,14,.042)
    for(const y of [.67,1.55,2.63,3.18])b.rod([cabinetX+.36,y,z],[cabinetX+.36,y+.062,z],.073,'#a28252',COPPER,14)
  }
  for(const y of [.64,1.48,2.45,3.32]){
    b.block(cabinetX+.02,y,cabinetZ,.72,.105,2.88,'#796143',WOOD)
    b.block(cabinetX+.39,y+.018,cabinetZ,.033,.042,2.93,'#92774b',COPPER)
  }
  for(const pane of [-1,1])for(let i=0;i<13;i++){
    const a=Math.PI*i/13,aa=Math.PI*(i+1)/13,z=cabinetZ+pane*.685, rad=.645
    const A=[cabinetX+.32,2.63+Math.sin(a)*.55,z+Math.cos(a)*rad],B=[cabinetX+.32,2.63+Math.sin(aa)*.55,z+Math.cos(aa)*rad]
    b.rod(A,B,.058,'#806d4d',WOOD,8)
  }
  const jewel=['#69394e','#3b486d','#326267','#a06c49','#394f77','#845b44']
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
    const z=cabinetZ+(col-2)*.49+(rng()-.5)*.07,y=[.696,1.535,2.504][row],h=.48+rng()*.21,rad=.14+rng()*.033
    const profile=[[0,0],[.71,.01],[.78,.06],[.63,.13],[1.07,.21],[1.19,.37],[1.03,.50],[.59,.62],[.25,.70],[.22,.90],[.42,.96],[.42,1],[.30,1]]
    b.mesh(lathe(profile.map(([r,q])=>[r*rad,q*h]),19),cabinetX+.04,y,z,jewel[(2*row+col)%jewel.length],GLASS,0,38)
    if(col%2===0){
      const handle=rotateY(torus(.088,.017,16,6),Math.PI/2)
      b.mesh(handle,cabinetX+.15,y+.347,z+.07,jewel[(2*row+col)%jewel.length],GLASS,0,46)
    }
  }
  // A high dusty clerestory, amber frames against the last blue outside light.
  b.block(-4.78,3.02,-5.125,1.43,2.02,.13,'#3f392f',WOOD)
  for(let j=0;j<3;j++)for(let row=0;row<4;row++){
    const shade=['#80978d','#657b78','#8f9d87','#526967'][(j+row)%4]
    b.block(-5.21+j*.423,2.32+row*.445,-5.029,.382,.405,.055,shade,PANE)
  }
  for(const x of [-4.24,-4.16]){
    b.block(x,1.87,-5.028,.031,.51,.035,'#9f7951',COPPER)
  }
  // Slim hammer silhouettes and reserve irons hanging in front of the masonry.
  for(let i=0;i<7;i++){
    const x=-.00+i*.17, y=2.59
    b.mesh(rotateX(torus(.056,.012,15,5),Math.PI*.5),x,y,-4.92,'#896544',IRON)
    b.rod([x,y-.02,-4.92],[x-.14+i*.009,1.47+i*.035,-4.84],.022,'#5c5b51',IRON)
  }
}

export function createWorkshop(lights){
  const rng=randomise(1913), batch=new WorkshopBatch(), root=new Node(), time={value:0}
  rearWall(batch,rng)
  bench(batch,rng)
  brickOven(batch,rng)
  toolsOnBench(batch)
  const white=new Texture({width:1,height:1,data:new Uint8Array([255,255,255,255])})
  let grainMap=null,disposed=false
  const uniforms={uBenchMap:{value:white},uMapLoaded:{value:0},uGlassState:{value:[.77,0,.47]}}
  if(typeof document!=='undefined')loadTexture(BASE + 'bench-grain.webp',{srgb:true,wrap:'repeat',anisotropy:4}).then(map=>{
    if(disposed){map.dispose();return}
    grainMap=map;uniforms.uBenchMap.value=map;uniforms.uMapLoaded.value=1
  }).catch(()=>{})
  const surroundings=batch.toNode(lights,time,uniforms)
  surroundings.layers|=CASTS
  surroundings.name='Workshop • brick furnace, marver table and the master\'s tools'
  root.add(surroundings)
  const forge=new Node();forge.position=[2.22,1.70,-1.94]
  forge.light={kind:'point',color:'#ff953b',intensity:7,distance:8,decay:1.7};root.add(forge)
  const rim=new Node();rim.position=[-3.6,3.04,-3.85]
  rim.light={kind:'point',color:'#b1c5c9',intensity:2.8,distance:7,decay:1.8};root.add(rim)
  return {
    root,
    update(dt,t,r={}){
      time.value=t
      const g=uniforms.uGlassState.value
      g[0]=r.heat??.77;g[1]=r.pour??0;g[2]=r.profile?.[4]??.47
      forge.light.intensity=7+.36*Math.sin(t*4.2)+.21*Math.sin(t*7.3)
    },
    dispose(){disposed=true;grainMap?.dispose();white.dispose();surroundings.geometry.dispose()},
  }
}
