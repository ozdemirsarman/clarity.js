import { LIGHTS, Node, material } from '@clarity-js/gl'
import { Mesh, tau } from './mesh.js'

const C={
  wood:[.63,.338,.153],skin:[.876,.551,.284],cheek:[.747,.301,.186],dark:[.091,.047,.039],
  hair:[.128,.077,.058],eye:[.94,.839,.637],pupil:[.023,.052,.045],green:[.071,.330,.271],
  velvet:[.436,.051,.078],wine:[.266,.032,.052],gold:[.78,.518,.208],cream:[.884,.757,.520],
  red:[.682,.177,.134],boot:[.15,.080,.063],curtain:[.379,.045,.075],night:[.049,.111,.143]
}
const camera={fov:33,near:.07,far:45,position:[0,2.07,6.18],lookAt:[0,1.71,0]}
const keys=['leftHand','rightHand','bow','leftKnee','rightKnee','head']
const add=(a,b)=>a.map((v,i)=>v+b[i])
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const scale=(a,k)=>a.map(v=>v*k)
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const range=(v,l,h)=>Math.min(h,Math.max(l,v))
const direction=(a,b)=>{const v=sub(b,a);return scale(v,1/(Math.hypot(...v)||1))}
function aim(node,a,b){
  // Rotate local +Y to the link direction; the model is built along that axis.
  const d=direction(a,b),h=Math.sqrt((1+d[1])*2)
  node.position=a;node.quaternion=h>.00001?[d[2]/h,0,-d[0]/h,h*.5]:[1,0,0,0]
}
function layout(p={}){
  const bow=range(p.bow??.08,0,1),head=range(p.head??0,-1,1)
  const chest=[0,1.54-.14*bow,.04+.16*bow]
  const crown=[0,2.12-.38*bow,.10+.42*bow]
  const set={chest,crown,bow,head,sides:[]}
  const anchor={}
  for(const s of [-1,1]){
    const hand=range(p[s<0?'leftHand':'rightHand']??(s<0?.29:.57),0,1),knee=range(p[s<0?'leftKnee':'rightKnee']??.10,0,1)
    const shoulder=add(chest,[s*.326,.158,-.008])
    const upper=.31+1.70*hand,lower=-.12+2.74*hand
    const elbow=add(shoulder,[s*.373*Math.sin(upper),-.373*Math.cos(upper),.039+.027*hand])
    const wrist=add(elbow,[s*.331*Math.sin(lower),-.331*Math.cos(lower),.056+.064*hand])
    const hip=[s*.155,1.093-.040*bow,.018],kneePos=add(hip,[s*(.054+.067*knee),-.440+.260*knee,.060+.30*knee])
    const ankle=add(kneePos,[-s*.017,-.434+.113*knee,-.031-.255*knee])
    set.sides.push({s,hand,knee,shoulder,elbow,wrist,hip,kneePos,ankle})
    anchor[s<0?'leftHand':'rightHand']=[wrist,[s*1.075,3.215+.028*s,.040]]
    anchor[s<0?'leftKnee':'rightKnee']=[kneePos,[s*.525,3.215+.028*s,.065]]
  }
  anchor.bow=[add(chest,[.106,.20,.153]),[.257,3.23,.13]]
  anchor.head=[add(crown,[-.008,.452,-.106]),[-.163,3.22,-.02]]
  set.anchor=anchor;return set
}
function distanceToRay(ray,a,b){
  const v=sub(b,a),u=ray.direction,r=sub(a,ray.origin),uv=dot(u,v),d=dot(v,v)-uv*uv
  const t=d>.0001?range((uv*dot(u,r)-dot(v,r))/d,0,1):0
  const pos=add(r,scale(v,t)),s=Math.max(0,dot(pos,u))
  return Math.hypot(...sub(pos,scale(u,s)))
}
export function puppetControlOnRay(ray,picture){
  if(!ray?.origin||!ray.direction)return null
  const pos=layout(picture?.pose||picture);let choice=null,best=.124
  for(const key of keys){
    const [a,b]=pos.anchor[key]
    const tip=distanceToRay(ray,a,add(a,[.001,0,0]))
    const segment=distanceToRay(ray,a,b)
    const value=Math.min(tip-.034,segment+.022)
    if(value<best){best=value;choice=key}
  }
  return choice
}
function headMesh(m){
  m.oval([0,.002,.006],[.254,.292,.217],C.skin,0,.03,2)
  m.oval([-.008,-.13,.067],[.190,.167,.176],C.skin,0,-.05,2)
  m.oval([0,-.194,.118],[.127,.076,.124],C.skin)
  for(const s of [-1,1]){
    m.oval([s*.244,-.005,-.001],[.060,.085,.052],C.skin,0,s*.23)
    m.oval([s*.257,-.004,.036],[.031,.050,.015],C.cheek)
    m.oval([s*.160,-.034,.154],[.072,.047,.044],C.cheek,0,s*.22)
    m.oval([s*.095,.052,.187],[.073,.047,.035],C.eye,0,s*.09,2)
    m.oval([s*.087,.054,.218],[.026,.035,.016],C.pupil)
    m.oval([s*.087-.008,.066,.232],[.007,.009,.004],C.eye)
    m.tube(path(8,t=>[s*(.047+.112*t),.111+.028*Math.sin(t*Math.PI)-.012*t,.207-.043*t]),[.011,.015,.018,.019,.018,.016,.013,.009,.004],C.hair)
    m.tube(path(12,t=>[s*(.017+.132*t),-.076-.019*Math.sin(t*Math.PI)+.025*t*t,.228-.062*t]),path(12,t=>.023*(1-t)+.004),C.hair)
    for(let j=0;j<5;j++){const a=(j/4)*1.9-.35;
      m.oval([s*(.207+.025*Math.cos(a)),.085+.115*Math.sin(a),-.039-.070*j/4],[.049,.075,.045],C.hair,0,-s*.38)}
  }
  m.oval([0,.015,.211],[.039,.080,.060],C.skin,0,-.10,2)
  m.oval([-.006,-.023,.258],[.061,.043,.081],C.skin,0,-.08,2)
  m.tube([[-.056,-.135,.207],[-.019,-.145,.218],[.016,-.145,.218],[.061,-.122,.198]], [.004,.008,.007,.003],C.wine)
  // A turned, eccentric hat with ribbon, hatpin and engraved feather vanes.
  m.turn([[0,0],[.296,0],[.30,.017],[.275,.029],[0,.031]],[.005,.197,.005],[1,1,.82],C.green,1,36,-.13)
  m.turn([[.195,0],[.190,.043],[.159,.223],[.109,.25],[0,.25]],[-.016,.213,-.016],[1,1,.86],C.green,1,28,-.13)
  m.turn([[.196,0],[.190,.056]],[-.019,.220,-.015],[1,1,.88],C.wine,1,28,-.13)
  m.oval([.129,.247,.122],[.024,.027,.016],C.gold,2)
  const stem=path(12,t=>[.14+.10*t+.041*Math.sin(t*Math.PI),.257+.279*t,.103-.050*t]);m.tube(stem,.005,C.gold,2)
  for(let j=1;j<12;j++){const t=j/13,x=.14+.10*t+.041*Math.sin(t*Math.PI),y=.257+.279*t;
    const w=.048*Math.sin(Math.PI*t);m.oval([x-w*.2,y+.010,.090-.05*t],[w,.039,.009],j%3?C.red:C.gold,1,-.49)}
}
function costume(m){
  m.turn([[0,-.432],[.270,-.428],[.283,-.38],[.204,-.15],[.246,.16],[.196,.218],[0,.222]],[0,0,0],[1,1,.69],C.green,1,32)
  // Gold-edged doublet, brocade waistcoat and five real gilt buttons.
  m.triangle([-.135,.201,.120],[.131,.201,.123],[.034,-.233,.165],C.cream,1)
  for(const s of [-1,1]){
    m.tube([[s*.164,.198,.120],[s*.117,.049,.157],[s*.043,-.180,.163],[s*.040,-.393,.190]], [.009,.011,.009,.008],C.gold,2)
    m.oval([s*.260,.136,.005],[.109,.081,.136],C.wine,1,0,2)
    m.oval([s*.267,.153,.021],[.118,.041,.143],C.gold,2)
    for(let j=0;j<7;j++){const a=(j/6)*Math.PI;m.tube([[s*(.262+.090*Math.cos(a)),.150,.10*Math.sin(a)],[s*(.266+.101*Math.cos(a)),.082,.12*Math.sin(a)]],.006,C.cream,1)}
  }
  for(let j=0;j<5;j++)m.oval([.026,.103-.058*j,.163],[.012,.012,.011],C.gold,2)
  m.turn([[.187,-.07],[.211,-.069],[.221,-.012],[.212,-.002]],[0,-.12,.002],[1,1,.78],C.wine,1,28)
  m.block([.013,-.155,.165],[.079,.055,.013],C.gold,2)
  m.turn([[.09,0],[.118,.10],[.086,.17]],[0,.155,.004],[1,1,.91],C.skin,0,22)
  for(let i=0;i<17;i++){
    const a=tau*i/17;m.oval([.137*Math.sin(a),.213+.022*Math.cos(a*3.),.106*Math.cos(a)],[.072,.035,.061],C.cream,1,.28*Math.sin(a),1)
  }
}
function jointMark(m,y,r){
  m.oval([0,y,0],[r,r,r],C.wood)
  m.oval([0,y,r*.88],[r*.36,r*.36,r*.17],C.gold,2)
  m.tube([[-r*.16,y-r*.09,r*1.035],[r*.17,y+r*.10,r*1.035]],r*.023,C.dark)
}
function link(m,kind){
  if(kind==='arm'){
    m.turn([[0,0],[.088,.025],[.114,.115],[.091,.213],[.059,.347],[.052,.370]],[0,0,0],[1,1,.93],C.velvet,1)
    m.turn([[.089,0],[.092,.021]],[0,.188,0],[1,1,.95],C.gold,2)
  }else if(kind==='sleeve'){
    jointMark(m,0,.064)
    m.turn([[.047,.037],[.067,.128],[.085,.243],[.071,.315]],[0,0,0],[1,1,.94],C.green,1)
    m.turn([[.084,0],[.079,.048]],[0,.251,0],[1,1,.95],C.gold,2)
    m.turn([[.073,0],[.081,.037]],[0,.296,0],[1,1,.94],C.cream,1)
  }else if(kind==='leg'){
    m.turn([[.075,0],[.129,.058],[.137,.150],[.121,.246],[.076,.382],[.057,.428]],[0,0,0],[1,1,1.07],C.wine,1)
    for(let j=0;j<8;j++){const a=j*tau/8;m.tube(path(7,t=>{const r=.082+.053*Math.sin(t*Math.PI);return [r*Math.sin(a),.009+.378*t,r*Math.cos(a)]}),.007,C.gold,2)}
  }else{
    jointMark(m,0,.066);
    m.turn([[.046,.020],[.066,.102],[.055,.281],[.044,.430]],[0,0,0],[1,1,1],C.cream,1)
    for(let j=0;j<5;j++){const y=.07+j*.055,r=.060-.0025*j;m.turn([[r,0],[r*.995,.026]],[0,y,0],[1,1,1],C.velvet,1,16)}
  }
}
function handMesh(m,s){
  m.oval([0,-.002,0],[.062,.082,.044],C.skin,0,-s*.15,2)
  m.oval([-s*.058,.002,.016],[.030,.058,.029],C.skin,0,-s*.42)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.026,h=.030+.026*Math.sin((j+.3)/4*Math.PI)
    m.oval([x,-.065-h*.22,.018],[.016,h,.021],C.skin,0,-.14*s)
  }
}
function bootMesh(m,s){
  m.oval([0,.015,-.005],[.077,.103,.085],C.boot)
  m.oval([s*.024,-.039,.079],[.097,.059,.162],C.boot,0,-s*.07,2)
  m.oval([s*.050,-.032,.197],[.065,.044,.071],C.boot)
  m.block([0,.012,.126],[.070,.031,.015],C.gold,2)
}
function stage(m){
  m.quad([-5,0,4],[5,0,4],[5,0,-3.60],[-5,0,-3.60],[.351,.206,.104],3)
  m.quad([-5,0,-2.60],[5,0,-2.60],[5,4.8,-2.60],[-5,4.8,-2.60],C.night,4)
  // Hand-painted scenic flats, gilded crescent and stars in the miniature theatre.
  for(let j=0;j<37;j++){
    const x=-4.31+j*.243,h=.34+.41*(.5+.5*Math.sin(j*41.9))+.16*(.5+.5*Math.cos(j*11.7))
    const z=-2.36+.054*Math.cos(j*5.);m.block([x,h*.5,z],[.252,h,.045],[.049,.091,.106],4)
    m.triangle([x-.154,h,z+.024],[x+.152,h,z+.024],[x+.034,h+.073+.15*Math.abs(Math.sin(j)),z+.024],[.073,.124,.131],4)
    for(let k=0;k<2;k++)if((j+k)%3===1)m.block([x+(k-.5)*.073,h*.66,z+.027],[.027,.051,.008],[.369,.268,.141],2)
  }
  const mx=-1.24,my=2.71
  for(let j=0;j<28;j++){const t=j/28,u=(j+1)/28
    const arc=f=>{const a=-1.33+2.66*f;return [mx-.248*Math.cos(a),my+.272*Math.sin(a),-2.47]}
    const ins=f=>{const a=-1.33+2.66*f;return [mx-.136*Math.cos(a)+.008,my+.272*Math.sin(a),-2.47]}
    m.quad(arc(t),arc(u),ins(u),ins(t),[.685,.507,.263],2)
  }
  for(let i=0;i<46;i++){
    const x=3.8*Math.sin(i*9.37),y=.92+2.8*(.5+.5*Math.sin(i*104.2))
    if(Math.hypot(x-mx,y-my)<.32)continue
    const r=.012+.018*(.5+.5*Math.sin(i*6.25));m.quad([x-r*.65,y,-2.49],[x,y-r*1.6,-2.49],[x+r*.65,y,-2.49],[x,y+r*1.6,-2.49],[.549,.429,.246],2)
  }
  for(const s of [-1,1]){
    // Velvet panels are folded meshes whose tieback narrows their silhouette.
    const edge=t=>1.36+.55*Math.sin(t*Math.PI)-.20*t+.074*Math.sin(t*Math.PI*2.)
    const drape=(t,f)=>{const x=edge(t)+(3.75-edge(t))*f;
      const wav=Math.cos(f*10.55*Math.PI+.44*t+.55*Math.sin(t*4.1))
      return [s*x,.024+3.77*t,.31+.249*wav*(.61+.39*Math.abs(t-.46)*2.)-.17*f+.035*Math.sin(t*13.+f*7.)]}
    for(let i=0;i<28;i++)for(let k=0;k<64;k++){
      const t=i/28,u=(i+1)/28,f=k/64,g=(k+1)/64
      m.quad(drape(t,f),drape(u,f),drape(u,g),drape(t,g),C.curtain,1)
    }
    m.tube(path(46,t=>add(drape(t,.006),[0,0,.026])),.014,C.gold,2,7)
    m.tube(path(46,t=>add(drape(t,.016),[0,0,.032])),.007,C.cream,2,6)
    const rope=path(30,t=>[s*(1.78+1.47*t),1.68-.255*Math.sin(Math.PI*t)+.14*t,.66-.22*t])
    m.tube(rope,.034,C.gold,2,10)
    const xt=s*1.84;m.tube([[xt,1.67,.65],[xt-s*.067,1.48,.649],[xt-s*.047,1.30,.631]],.019,C.gold,2)
    m.oval([xt-s*.047,1.292,.630],[.053,.068,.049],C.gold,2)
    m.turn([[.066,-.16],[.048,-.05],[.022,0]],[xt-s*.047,1.276,.631],[1,1,.82],C.gold,2,18)
  }
  // Shallow pelmet and its scalloped bullion fringe, above the working crossbar.
  for(let j=0;j<3;j++){
    const center=(j-1)*1.87
    const val=(t,v)=>[center+(t-.5)*1.96,3.57+.265*v-.226*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.81),.05+.07*Math.cos(t*12.)+.18*v]
    for(let i=0;i<28;i++)m.quad(val(i/28,0),val((i+1)/28,0),val((i+1)/28,1),val(i/28,1),C.wine,1)
    m.tube(path(28,t=>val(t,0)),.022,C.gold,2)
    for(let i=0;i<32;i++){const a=val(i/31,0);m.tube([a,add(a,[.003,-.040,.009])],.006,C.gold,2,5)}
  }
  m.tube([[-1.145,3.184,.04],[1.143,3.245,.04]],.036,C.wood,0,12)
  m.tube([[0,3.21,-.244],[0,3.21,.329]],.033,C.wood,0,10)
  for(const x of [-1.1,-.53,.25,.53,1.10])m.oval([x,3.215+x*.027,.046],[.037,.042,.040],C.gold,2)
  m.tube([[0,3.22,.04],[0,3.90,.04]],.014,C.dark)
}
const vertex=`
in vec3 position,normal,paint;in float surface;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
out vec3 vP,vN,vColor,vLocal;out float vType,vDepth;
void main(){vec4 world=modelMatrix*vec4(position,1.);vec4 eye=viewMatrix*world;vP=world.xyz;vN=mat3(modelMatrix)*normal;vLocal=position;vColor=paint;vType=surface;vDepth=-eye.z;gl_Position=projectionMatrix*eye;}`
const fragment=`
in vec3 vP,vN,vColor,vLocal;in float vType,vDepth;uniform vec3 cameraPosition;uniform float uSelected;uniform vec4 uShadowL,uShadowR,uShadowK,uShadowH;out vec4 outColor;
${LIGHTS}
float hashP(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float noiseP(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashP(i),hashP(i+vec2(1,0)),f.x),mix(hashP(i+vec2(0,1)),hashP(i+1.),f.x),f.y);}
float segShadow(vec2 p,vec2 a,vec2 b,float r){
 vec2 d=b-a;float k=clamp(dot(p-a,d)/max(.0001,dot(d,d)),0.,1.);
 return exp(-pow(length(p-a-k*d)/r,2.));
}
void main(){
 vec3 p=vP,N=normalize(vN),V=normalize(cameraPosition-p);float k=vType;
 vec3 L=normalize(uSunDir.xyz),halfway=normalize(V+L);float nd=max(0.,dot(N,L));
 float rough=noiseP(vLocal.xy*vec2(62.,157.)+vLocal.z*43.);
 float vignette=.80+.20*exp(-dot(p.xy-vec2(0.,1.65),p.xy-vec2(0.,1.65))*.3);
 vec3 c=vColor;
 if(k>2.5&&k<3.5){
   vec2 tile=vec2(p.x/.255,p.z/1.70);tile.y+=.37*mod(floor(tile.x),3.);vec2 edges=min(fract(tile),1.-fract(tile));
   float joint=1.-smoothstep(.0,.016,min(edges.x,edges.y*5.));
   float grain=noiseP(p.xz*vec2(111.,9.)+noiseP(p.xz*3.));
   float light=exp(-p.x*p.x*.78-(p.z-.03)*(p.z-.03)*.75);
   float shadow=exp(-p.x*p.x*8.-(p.z+.09)*(p.z+.09)*5.7);
   c*=vec3(1.,.93,.82)*(.28+.13*hashP(floor(tile))+.14*grain+.92*light)*(.97-.40*joint)*(1.-.50*shadow);
 }else if(k>3.5&&k<4.5){
   float backdrop=.42+.60*exp(-dot((p.xy-vec2(.43,1.89))*vec2(.45,.32),(p.xy-vec2(.43,1.89))*vec2(.45,.32)));
   c*=backdrop*(.87+.17*noiseP(p.xy*4.5));
   vec2 shadowPoint=p.xy-vec2(.76,-.24);
   float castShade=segShadow(shadowPoint,vec2(0.,1.15),uShadowH.xy,.253);
   castShade=max(castShade,segShadow(shadowPoint,uShadowH.xy,uShadowH.zw,.163));
   castShade=max(castShade,segShadow(shadowPoint,uShadowH.zw,uShadowH.zw+vec2(0,.27),.245));
   castShade=max(castShade,segShadow(shadowPoint,vec2(-.26,1.62),uShadowL.xy,.107));
   castShade=max(castShade,segShadow(shadowPoint,uShadowL.xy,uShadowL.zw,.084));
   castShade=max(castShade,segShadow(shadowPoint,vec2(.26,1.62),uShadowR.xy,.107));
   castShade=max(castShade,segShadow(shadowPoint,uShadowR.xy,uShadowR.zw,.084));
   castShade=max(castShade,segShadow(shadowPoint,vec2(-.14,1.10),uShadowK.xy,.11));
   castShade=max(castShade,segShadow(shadowPoint,vec2(.14,1.10),uShadowK.zw,.11));
   c*=1.-.52*castShade;
   c*=.67+.35*exp(-pow((p.x+.36)*.69,2.)-pow((p.y-2.38)*.49,2.));
 }else if(k>9.){
   float chosen=1.-step(.1,abs(k-10.-uSelected));c=mix(vec3(.40,.330,.224),vec3(.98,.717,.319),chosen)*(.73+.25*max(0.,dot(N,V)));
 }else{
   float ao=.36+.68*nd;float rim=pow(1.-max(0.,dot(N,V)),2.25);
   float spec=pow(max(0.,dot(N,halfway)),k>1.5?19.:26.);
   c*=ao*(.94+.12*rough);
   if(k<.5){float wood=noiseP(vLocal.xy*vec2(119.,13.)+vLocal.z*16.);c*=.94+.080*wood;c+=vec3(.18,.119,.071)*spec;}
   else if(k<1.5){c*=.77+.16*rough;c+=vColor*(.23*rim+.16*spec);
     if(vColor.g>vColor.r*2. && abs(p.x)<.31 && p.y<1.81){
       vec2 d=vLocal.xy*vec2(18.,21.);float weave=abs(sin((d.x+d.y)*3.14159)*sin((d.x-d.y)*3.14159));
       float stitch=pow(max(0.,1.-6.5*abs(weave-.37)),8.);
       c+=vec3(.082,.074,.038)*stitch;}
   }
   else{c+=(vec3(.710,.533,.282)*spec+.10*vColor*rim);}
   c*=vignette;c+=vec3(.033,.051,.055)*max(0.,dot(N,normalize(vec3(2.,.8,-1.))))*rim;
 }
 outColor=vec4(finish(max(c,vec3(0.)),vDepth),1.);
}`
export function sculpt(lights){
  const select={value:-1};const shadows=Array.from({length:4},()=>({value:[0,0,0,0]}));const mat=material({vertex,fragment,uniforms:{...lights.uniforms,uSelected:select,uShadowL:shadows[0],uShadowR:shadows[1],uShadowK:shadows[2],uShadowH:shadows[3]},cull:'none'})
  const root=new Node(),geos=[]
  function piece(name,fn){const m=new Mesh();fn(m);const n=m.node(mat);n.name=name;root.add(n);geos.push(n.geometry);return n}
  piece('Velvet stage, scenery, control cross and wooden floor',stage)
  const head=piece('Carved face, feather and hat',headMesh),chest=piece('Gold-braided jacket',costume)
  const limbs=[-1,1].map(s=>({arm:piece('Shoulder and upper arm',m=>link(m,'arm')),sleeve:piece('Turning elbow and cuff',m=>link(m,'sleeve')),
    hand:piece(s<0?'Left hand':'Right hand',m=>handMesh(m,s)),leg:piece('Embroidered breeches',m=>link(m,'leg')),shin:piece('Knee and stocking',m=>link(m,'shin')),
    boot:piece('Buckled shoe',m=>bootMesh(m,s))}))
  const strings=keys.map((key,i)=>piece('Control string · '+key,m=>m.tube([[0,0,0],[0,1,0]],.0047,C.cream,10+i,6)))
  function update(p={}){
    const r=layout(p.pose);select.value=keys.indexOf(p.active)
    const flat=(a,b)=>[a[0],a[1],b[0],b[1]]
    shadows[0].value=flat(r.sides[0].elbow,r.sides[0].wrist);shadows[1].value=flat(r.sides[1].elbow,r.sides[1].wrist)
    shadows[2].value=flat(r.sides[0].kneePos,r.sides[1].kneePos);shadows[3].value=flat(r.chest,r.crown)
    chest.position=r.chest;chest.rotation=[r.bow*.67,0,.018]
    head.position=r.crown;head.rotation=[r.bow*.71-.05,.88*r.head,-.045-.07*r.head]
    r.sides.forEach((a,i)=>{
      const n=limbs[i];aim(n.arm,a.shoulder,a.elbow);aim(n.sleeve,a.elbow,a.wrist)
      n.hand.position=a.wrist;n.hand.rotation=[-.12,-.23*a.s,-a.s*a.hand*.90]
      aim(n.leg,a.hip,a.kneePos);n.leg.scale[1]=Math.hypot(...sub(a.kneePos,a.hip))/.435
      aim(n.shin,a.kneePos,a.ankle);n.shin.scale[1]=Math.hypot(...sub(a.ankle,a.kneePos))/.434
      n.boot.position=a.ankle;n.boot.rotation=[-.26*a.knee,.20*a.s,.06*a.s]
    })
    keys.forEach((key,i)=>{const [a,b]=r.anchor[key];const n=strings[i];aim(n,a,b);n.scale[1]=Math.hypot(...sub(b,a))})
  }
  update()
  return {root,camera,lighting:{background:'#17292f',position:[-3.9,6.8,5.7],sun:'#ffd4a0',ground:'#64444d',sky:'#e5e8d4',ambient:.72,intensity:1.6},
    particles:{count:76,rate:9,position:[0,1.69,.12],spread:[1.62,1.35,.65],velocity:[.018,-.037,.006],velocitySpread:[.020,.032,.012],size:[.009,.003],opacity:[.30,0]},
    lens:{exposure:1.04,bloom:.13,threshold:1.04},update,dispose(){for(const geo of geos)geo.dispose()}}
}
