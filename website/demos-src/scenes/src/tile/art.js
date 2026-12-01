import { Geometry,LIGHTS,Node,box,lathe,material,normals,sphere } from '@clarity-js/gl'
import { brushwork } from './ceramics.js'

const tau=Math.PI*2, CX=-.63,CY=1.57,STEP=.712,HALF=.346,FRONT=.546
const camera={fov:31.5,near:.09,far:34,position:[1.17,2.30,5.96],lookAt:[.018,1.42,0]}
const materialId={face:0,clay:1,wood:2,brass:3,brick:4,stone:5,pit:6,flame:7,coal:8,jar:9}
const at=(i)=>[CX+(i%3-1)*STEP,CY+(1-Math.floor(i/3))*STEP]
export function tileOnRay(ray){
  if(!ray?.origin||!ray.direction||Math.abs(ray.direction[2])<.000001)return -1
  const k=(FRONT-ray.origin[2])/ray.direction[2];if(k<0)return -1
  const x=ray.origin[0]+k*ray.direction[0],y=ray.origin[1]+k*ray.direction[1]
  const column=Math.round((x-CX)/STEP)+1,row=1-Math.round((y-CY)/STEP)
  if(row<0||row>2||column<0||column>2)return -1
  const id=row*3+column,[a,b]=at(id);return Math.abs(a-x)<HALF&&Math.abs(b-y)<HALF?id:-1
}
const sphereData=sphere(1,1)
class Mesh{
  points=[];site=[];coordinates=[];species=[]
  tri(a,b,c,k,idx=-1,uv=[[0,0],[0,0],[0,0]]){
    this.points.push(...a,...b,...c);this.site.push(idx,idx,idx);this.species.push(k,k,k)
    this.coordinates.push(...uv[0],...uv[1],...uv[2])
  }
  quad(a,b,c,d,k,idx=-1,uv=[[0,0],[0,0],[0,0],[0,0]]){
    this.tri(a,b,c,k,idx,[uv[0],uv[1],uv[2]]);this.tri(a,c,d,k,idx,[uv[0],uv[2],uv[3]])
  }
  shape(arr,pos,size,k,idx=-1,angle=0){
    const sn=Math.sin(angle),cs=Math.cos(angle)
    for(let i=0;i<arr.length;i+=3){
      const x=arr[i]*size[0],y=arr[i+1]*size[1]
      this.points.push(pos[0]+x*cs-y*sn,pos[1]+x*sn+y*cs,pos[2]+arr[i+2]*size[2]);this.species.push(k);this.site.push(idx);this.coordinates.push(0,0)
    }
  }
  box(p,s,k,idx=-1,angle=0){this.shape(box(1,1,1),p,s,k,idx,angle)}
  oval(p,s,k,idx=-1,angle=0){this.shape(sphereData,p,s,k,idx,angle)}
  pot(profile,p,s,idx){this.shape(lathe(profile,32),p,s,materialId.jar,idx)}
}
function tiles(m){
  const {face,clay,wood,brass}=materialId
  m.box([CX,CY,.385],[2.255,2.255,.19],wood)
  for(const side of [-1,1]){
    m.box([CX+side*1.12,CY,.463],[.026,2.26,.027],brass)
    m.box([CX,CY+side*1.12,.463],[2.26,.026,.027],brass)
  }
  // Individually bowed tiles with rounded shoulders. The outer ring slopes
  // into the ceramic body so changing the light sweeps a real physical bevel.
  const n=12
  for(let id=0;id<9;id++){
    const [cx,cy]=at(id)
    const surface=(u,v)=>{
      const a=Math.max(Math.abs(u),Math.abs(v)),b=Math.min(Math.abs(u),Math.abs(v))
      const soften=.019*Math.pow(a*b,8.)
      const x=u*(HALF-soften),y=v*(HALF-soften)
      const z=FRONT+.011*(1.-u*u)*(1.-v*v)-.025*Math.pow(a,14.)+.0018*Math.sin(4*u+id)*Math.cos(v*4-id)
      return [cx+x,cy+y,z]
    }
    for(let j=0;j<n;j++)for(let k=0;k<n;k++){
      const x=k*2/n-1,y=j*2/n-1,x1=x+2/n,y1=y+2/n
      m.quad(surface(x,y),surface(x1,y),surface(x1,y1),surface(x,y1),face,id,[[x,y],[x1,y],[x1,y1],[x,y1]])
    }
    for(let i=0;i<n;i++)for(let edge=0;edge<4;edge++){
      const t=-1+2*i/n,t1=t+2/n;const a=edge===0?surface(t,-1):edge===1?surface(1,t):edge===2?surface(t,1):surface(-1,t)
      const b=edge===0?surface(t1,-1):edge===1?surface(1,t1):edge===2?surface(t1,1):surface(-1,t1)
      m.quad(a,b,[b[0],b[1],.47],[a[0],a[1],.47],clay,id)
    }
  }
  // Aged brass corner straps keep the framed board steady on a walnut stand.
  for(const s of [-1,1]){
    m.box([CX+s*.779,.355,.31],[.092,.54,.155],wood,-1,s*.135)
    m.box([CX+s*.814,.215,.395],[.232,.067,.52],wood)
    m.box([CX+s*1.067,.502,.52],[.156,.032,.034],brass)
    m.box([CX+s*1.117,.548,.52],[.032,.131,.034],brass)
  }
}
function theatre(m){
  const {brick,wood,brass,stone,pit,flame,coal}=materialId
  m.quad([-7,-.05,4],[7,-.05,4],[7,-.05,-3],[-7,-.05,-3],stone,2)
  m.quad([-7,-.04,-1.1],[7,-.04,-1.1],[7,5,-1.1],[-7,5,-1.1],brick,-1)
  // The mouth, deep reveals, arch ring and voussoirs are separate solids.
  const x=1.42,base=.33,spring=1.38,r=.685,outer=.93,z=-.785
  m.box([x,.17,-.44],[1.83,.31,.81],brick,1)
  for(const side of [-1,1])m.box([x+side*.815,.83,-.45],[.225,1.23,.57],brick,1)
  m.box([x,.22,-.35],[2.16,.19,1.24],stone,0)
  m.box([x,.318,-.13],[1.83,.070,.86],stone,0)
  m.quad([x-r,base,z+.022],[x+r,base,z+.022],[x+r,spring,z+.022],[x-r,spring,z+.022],pit,0)
  for(let j=0;j<40;j++){
    const a=j*Math.PI/40,b=(j+1)*Math.PI/40
    const pos=(a,r,z)=>[x+r*Math.cos(a),spring+r*Math.sin(a),z]
    m.tri([x,spring,z+.022],pos(a,r+.014,z+.022),pos(b,r+.014,z+.022),pit,0)
  }
  for(const side of [-1,1]){
    const fore=x+side*r,back=x+side*(r-.065);
    m.quad([fore,base,.175],[back,base,z],[back,spring,z],[fore,spring,.175],pit,1)
  }
  m.quad([x-r,base+.014,.20],[x+r,base+.014,.20],[x+r-.060,base+.014,z],[x-r+.060,base+.014,z],pit,2)
  for(let i=0;i<17;i++){
    const a=i*Math.PI/17+.009,b=(i+1)*Math.PI/17-.009
    const pos=(a,r,d)=>[x+r*Math.cos(a),spring+r*Math.sin(a),d]
    const raised=i===8?.043:0,front=.182+raised
    m.quad(pos(a,r,front),pos(a,outer+raised,front),pos(b,outer+raised,front),pos(b,r,front),brick,i+4)
    m.quad(pos(a,r,z),pos(a,r,front),pos(b,r,front),pos(b,r,z),pit,1)
    m.quad(pos(a,outer,z),pos(b,outer,z),pos(b,outer,front),pos(a,outer,front),brick,i+2)
    for(const t of [a,b])m.quad(pos(t,r,z),pos(t,outer,z),pos(t,outer+raised,front),pos(t,r,front),brick,i+3)
  }
  for(const s of [-1,1])for(let j=0;j<6;j++){
    m.box([x+s*(r+.122),base+.086+j*.176,-.018],[.241,.166,.401],brick,j*2+(s>0?3:0))
  }
  m.box([x,base+.025,.188],[r*2,.066,.360],pit,2)
  for(let j=0;j<5;j++){
    const xx=x-.52+.235*j;
    m.oval([xx,.429,-.145+.050*Math.sin(j*2.3)],[.234,.054,.060],coal,j+19,j%2?-.24:.28)
  }
  for(let j=0;j<9;j++)m.box([x-.55+j*.14,.390,-.056],[.023,.022,.43],coal,45+j)
  for(let i=0;i<18;i++){
    const r=(i*75%19)/19,y=(i*7%9)/9
    m.oval([x-.55+1.14*r,.416+.07*y,.067-.1*y],[.106,.034+.036*y,.077],coal,i)
  }
  for(let j=0;j<9;j++){
    const cx=x-.53+j*.135,h=.17+.25*Math.abs(Math.sin(j*42.)),w=.060+.011*Math.cos(j)
    const zf=-.015-.06*Math.sin(j*3)
    const bands=8
    for(let i=0;i<bands;i++){const a=i/bands,b=(i+1)/bands;
      const loop=(t,s)=>[cx+.052*Math.sin(t*4+j)+s*w*Math.pow(1.-t,.70),.446+h*t,zf]
      m.quad(loop(a,-1),loop(a,1),loop(b,1),loop(b,-1),flame,j,[[0,a],[1,a],[1,b],[0,b]])}
  }
  // A workshop shelf and two turned vessels carry the glaze colours off the tiles.
  for(const s of [-1,1])m.box([-2.20+s*.31,.165,.06],[.07,.36,.26],wood)
  m.box([-2.22,.366,.1],[1.10,.081,.71],wood)
  m.pot([[0,0],[.11,0],[.125,.04],[.156,.12],[.157,.23],[.093,.30],[.058,.31],[.056,.39],[.07,.40],[.071,.418],[.041,.418]],[-2.39,.409,.11],[1,1,1],0)
  m.pot([[.076,0],[.086,.035],[.103,.09],[.083,.167],[.071,.177],[.071,.192],[.04,.192]],[-2.04,.409,.23],[1,1,1],1)
  for(let i=0;i<4;i++){const a=(i-1.5)*.1;m.box([-2.04+.016*i,.690,.235+.015*i],[.010,.222+.03*i,.010],wood,-1,a)}
  m.box([1.48,.156,.30],[2.33,.091,1.05],wood)
  for(let i=0;i<3;i++){const p=[2.387,.66+i*.29,.276];m.oval(p,[.027,.027,.024],brass)}
}
const vertex=`
in vec3 position,normal;in vec2 coord;in float kind,site;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;out vec3 vP,vN;out vec2 vUV;out float vK,vI,vD;
uniform vec4 uFiring;uniform float uClock;
void main(){vec3 local=position;
 if(kind>6.5&&kind<7.5){float h=coord.y;local.x+=.028*h*sin(uClock*3.+site*2.+h*6.);local.y+=.040*h*sin(uClock*3.6+site);}
 vec4 a=modelMatrix*vec4(local,1.);vec4 b=viewMatrix*a;vP=a.xyz;vN=mat3(modelMatrix)*normal;vUV=coord;vK=kind;vI=site;vD=-b.z;gl_Position=projectionMatrix*b;}`
const fragment=`
in vec3 vP,vN;in vec2 vUV;in float vK,vI,vD;out vec4 outColor;
uniform vec4 uTiles0,uTiles1,uTiles2,uFiring,uFinish;uniform float uClock;uniform vec3 cameraPosition;
${LIGHTS}
${brushwork}
float packedS(int id){if(id<4)return uTiles0[id];if(id<8)return uTiles1[id-4];return uTiles2.x;}
void main(){
 vec3 p=vP,N=normalize(vN),V=normalize(cameraPosition-p);
 float k=vK,phase=uFiring.x,heat=uFiring.y,mature=uFiring.z,glaze=uFiring.w,angle=uFinish.x*.0174533;
 float warmth=.074+heat*.926;float tex=noiseS(p.xy*15.+p.z*6.);
 vec3 lamp=normalize(vec3(.92*sin(angle)-.22,.54,.80+.30*cos(angle)));
 vec3 L=normalize(vec3(-.64,.76,.72));float direct=max(0.,dot(N,L));vec3 c=vec3(.25);
 if(k<.5){
   int id=int(vI+.5),pack=int(packedS(id)+.5);int motif=pack%3,turn=(pack/3)%4,palette=pack/12;
   float fired=phase>3.5?1.:phase>2.5?.66:phase>1.5?.36*heat:heat*.17;
   float dusty=phase<.5?.034:(1.-fired)*.13;
   float absorb=mix(.81,1.,fired);float grain=noiseS(vUV*34.+float(id));
   vec3 bisque=vec3(.809,.687,.515);
   vec3 ivory=mix(vec3(.859,.801,.661),vec3(.939,.898,.783),fired);
   if(glaze>1.5)ivory=mix(ivory,vec3(.676,.825,.697),.49+.26*fired);
   c=paintS(vUV,motif,turn,palette,ivory);
   c=mix(c,bisque,dusty*(.76+.22*grain));c*=.981+.045*grain;
   if(phase>2.5){
     float under=max(0.,-mature),over=max(0.,mature);
     float run=pow(max(0.,sin(vUV.x*36.+2.*ns(vec2(vUV.x*17.,2.)))),18.)*smoothstep(.12,.90,-vUV.y);
     c=mix(c,c*vec3(.48,.56,.47),run*over*.66);
     c=mix(c,bisque,.27*under);
     c=mix(c,vec3(.435,.262,.119)*(.73+.49*grain),over*(.246+.22*smoothstep(.52,.78,grain)));
   }
   // Wavy hand-applied glaze breaks the reflection from the movable strip light.
   vec3 gn=normalize(N+vec3(.016*sin(vUV.y*10.+grain*2.),.014*sin(vUV.x*12.+grain),0.));
   float gloss=glaze>.5&&glaze<1.5?.41:.91;gloss*=(.21+.79*fired)*(1.-.83*max(0.,-mature));
   vec3 refl=reflect(-V,gn);
   float x=dot(refl,normalize(vec3(cos(angle),0.,-sin(angle))))+.14;
   float y=refl.y-.30-.22*sin(angle);
   float softBox=exp(-x*x*61.-y*y*7.4);
   float stripe=exp(-pow((p.x+.63-.87*sin(angle)+.28*(p.y-1.57))/.135,2.));
   float edge=max(abs(vUV.x),abs(vUV.y));
   float velvet=.83+.17*max(.0,dot(gn,lamp));
   c*=velvet*absorb;c+=vec3(.963,.886,.708)*gloss*(.247*softBox+.088*stripe);
   float bevel=pow(max(0.,dot(gn,normalize(V+lamp))),24.);
   c+=vec3(.87,.82,.65)*bevel*gloss*(.09+.48*smoothstep(.85,1.,edge));
   float mark=1.-step(.1,abs(float(id)-uFinish.y));
   c=mix(c,vec3(.746,.482,.186),mark*.64*maskS(abs(edge-.968)-.007));
 }else if(k<1.5){c=vec3(.600,.387,.206)*(.65+.21*direct+.16*tex);}
 else if(k<2.5){
   float grain=ns(vec2(p.x*11.+p.z*6.,p.y*143.+ns(p.xy*9.)*3.));
   c=mix(vec3(.079,.041,.025),vec3(.218,.117,.048),grain)*(.52+.36*direct);
 }else if(k<3.5){float gl=pow(max(0.,dot(N,normalize(L+V))),19.);c=vec3(.511,.346,.153)*(.55+.53*direct)+vec3(.540,.410,.219)*gl;}
 else if(k<4.5){
   float wall=1.-step(-.5,vI);vec2 brick=p.xy*vec2(2.45,4.45);brick.x+=mod(floor(brick.y),2.)*.50;
   vec2 d=min(fract(brick),1.-fract(brick));float mortar=1.-smoothstep(.002,.047,min(d.x,d.y));
   float seed=wall>.5?hs(floor(brick)):hs(vec2(vI,2.));
   vec3 clay=mix(vec3(.257,.130,.075),vec3(.507,.286,.144),seed*.45+tex*.56);
   clay=mix(clay,vec3(.170,.154,.121),.70*mortar*wall);
   float mask=dot((p.xy-vec2(1.42,1.08))*vec2(.65,.62),(p.xy-vec2(1.42,1.08))*vec2(.65,.62));
   float soot=exp(-max(0.,p.y-2.15)*2.)*exp(-abs(p.x-1.42)*.8);
   c=clay*(wall>.5?.177:.388)*(.56+.44*abs(dot(N,L)))*(.89+.18*tex)*(1.-.26*soot);
   c*=.72+.29*exp(-abs(p.x-.62)*.89);
   c+=vec3(.239,.084,.018)*exp(-mask)*warmth;
 }else if(k<5.5){
   float speck=noiseS(p.xz*24.);float joint=0.;
   if(vI>1.5){vec2 tile=p.xz*vec2(1.35,1.81);tile.x+=.5*mod(floor(tile.y),2.);vec2 d=min(fract(tile),1.-fract(tile));joint=1.-smoothstep(.002,.026,min(d.x,d.y));}
   c=mix(vec3(.087,.077,.066),vec3(.21,.165,.125),speck)*(.50+.24*direct)*(1.-.30*joint);
   float occlusion=exp(-pow((p.x+.64)/1.15,2.)-pow((p.z-.33)/.47,2.));
   c*=1.-.53*occlusion;
 }else if(k<6.5){
   vec2 f=p.xy-vec2(1.42,.50);float wall=exp(-f.x*f.x*2.4-max(.0,f.y)*2.1);
   vec2 interior=vI>1.5?p.xz:vI>.5?vec2(p.z,p.y):p.xy;
   vec2 b=interior*vec2(3.5,5.6);b.x+=.5*mod(floor(b.y),2.);vec2 ed=min(fract(b),1.-fract(b));
   float joint=1.-smoothstep(.003,.043,min(ed.x,ed.y));
   float ash=.52+.42*hs(floor(b))+.34*tex;
   float depth=clamp((p.z+.79)/.99,0.,1.);
   float sidewall=vI>.5?1.:0.;
   c=vec3(.019,.014,.012)*ash*(.87-.61*joint)*(.75+depth*.69*sidewall);
   c+=vec3(.515,.155,.043)*wall*(.057+heat*.92)*(.26+.69*ash)*(1.-.63*joint);
   c+=vec3(.052,.033,.023)*depth*depth*sidewall*(1.-joint*.45);
 }else if(k<7.5){
   if(heat<.16)discard;
   float h=vUV.y;float jitter=ns(vec2(vUV.x*7.+vI,vUV.y*4.-uClock*1.6));
   if(h>heat*1.20+.063*jitter)discard;
   float curl=ns(vec2(vUV.x*4.1+vI,vUV.y*5.6-uClock*1.95));
   float skirt=abs(vUV.x-.49+(.064+.080*h)*sin(11.*h-uClock*2.6+vI))*2.;
   float fray=skirt+.22*(curl-.42)+.13*h;
   if(fray>.96)discard;
   float core=(1.-smoothstep(.15,.73,skirt))*(1.-smoothstep(.28,.91,h))*(.65+.35*curl);
   vec3 mantle=mix(vec3(.596,.075,.005),vec3(1.285,.380,.024),(1.-smoothstep(.48,.96,fray))*(.70+.30*jitter));
   c=mix(mantle,vec3(1.64,.853,.230),core)*(.51+.68*heat);
   c+=vec3(.35,.213,.054)*exp(-abs(skirt-.29-.12*sin(h*9.+uClock*1.65))*9.)*(1.-h);
 }else if(k<8.5){
   float crack=pow(max(.0,1.-abs(sin(p.x*59.+p.y*91.+tex*4.))),6.);
   float side=.33+.65*max(.0,dot(N,normalize(vec3(-.41,.69,.52))));
   c=vec3(.097,.049,.035)*(.50+.67*tex)*side+vec3(.72,.146,.012)*warmth*(.025+.77*crack)*( .58+.42*side);
 }else{
   vec3 base=vI<.5?vec3(.058,.184,.279):vec3(.185,.505,.457);
   float band=pow(.5+.5*cos(p.y*103.),12.);c=mix(base,vec3(.696,.669,.475),band*.74)*(.66+.50*direct)+vec3(.48,.45,.34)*pow(max(.0,dot(N,normalize(L+V))),29.);
 }
 float ambient=exp(-length(vec2(p.x-1.42,p.y-.61))*1.45);
 if(k<5.5)c+=vec3(.180,.061,.014)*heat*ambient;
 outColor=vec4(finish(max(c,vec3(0.)),vD),1.);
}`
export function sculpt(lights){
  const mesh=new Mesh();theatre(mesh);tiles(mesh)
  const v=new Float32Array(mesh.points)
  const geometry=new Geometry({attributes:{position:{data:v},normal:{data:normals(v,.83)},coord:{size:2,data:new Float32Array(mesh.coordinates)},kind:{size:1,data:new Float32Array(mesh.species)},site:{size:1,data:new Float32Array(mesh.site)}}})
  const uniform=()=>({value:[0,0,0,0]})
  const t0=uniform(),t1=uniform(),t2=uniform(),firing=uniform(),finish=uniform(),clock={value:0}
  const uniforms={...lights.uniforms,uTiles0:t0,uTiles1:t1,uTiles2:t2,uFiring:firing,uFinish:finish,uClock:clock}
  const root=new Node(geometry,material({vertex,fragment,uniforms,cull:'none'}));root.name='Nine tiles, the kiln arch, a bed of coals and glaze pots'
  return {root,camera,lighting:{background:'#27241e',sun:'#ffe2ad',sky:'#fff0d9',ground:'#655342',position:[-4,6,4.4]},lens:{exposure:1.05,bloom:.16,threshold:.97},
    particles:{enabled:p=>p?.phase>0&&p?.phase<4&&p.heat>.32,count:55,rate:10,position:[1.42,.62,-.01],spread:[.47,.12,.12],velocity:[.004,.22,.014],velocitySpread:[.033,.072,.02],lifetime:[1.3,3.4],color:['#f8a84d','#bd6735'],size:[.015,.003],opacity:[.65,0]},
    update(p,time){const cells=p.tiles||[];for(let i=0;i<9;i++){const cell=cells[i]||{};const pack=(cell.motif||0)+3*(cell.turn||0)+12*(cell.palette||0);[t0,t1,t2][i>>2].value[i%4]=pack}
      firing.value=[p.phase||0,p.heat||0,p.maturity||0,p.glaze||0];finish.value=[p.lightAngle||0,p.selected??-1,p.quality||0,0];clock.value=time||0},
    dispose(){geometry.dispose()}}
}
