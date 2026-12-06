import { Geometry, Node, Texture, material } from '@clarity-js/gl'

const TAU=Math.PI*2, PI=Math.PI
const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n))
const mix=(a,b,t)=>a+(b-a)*t
const add=(a,b)=>a.map((v,i)=>v+b[i])
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const mul=(a,k)=>a.map(v=>v*k)
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>mul(a,1/(Math.hypot(...a)||1))
const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const uniform=value=>({value})
const color={jacket:0,calico:1,pants:2,skin:3,hair:4,cap:5,stitch:6,rubber:7,canvas:8,leather:9,metal:10,maple:11,wheel:12,grip:13,sole:14,graphic:15,indigo:16,cuff:17,denim:18,eye:19,brim:20}
const joint={torso:0,pelvis:1,head:2,upperArm:[3,6],foreArm:[4,7],hand:[5,8],thigh:[9,12],shin:[10,13],shoe:[11,14],board:15}
const partCount=16
// Model units are metres. The long double-kick deck uses standard-size wheels and hangers.
const deckHalfLength=.53
const truckOffset=.28

// Every panel, stitch and wheel shares one indexed mesh. The per-vertex part id
// selects its animated frame from a native Clarity floating-point texture.
function makeStitchery(){
 const positions=[],normals=[],details=[],index=[]
 function surface(part,ink,nu,nv,form){
  const base=positions.length/3
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const u=i/nu,v=j/nv,h=.001
   const p=form(u,v),du=sub(form(u+h,v),form(u-h,v)),dv=sub(form(u,clamp(v+h)),form(u,clamp(v-h)))
   let n=unit(cross(du,dv));if(!n.every(Number.isFinite))n=[0,1,0]
   positions.push(...p);normals.push(...n);details.push(part,ink,u,v)
   if(i&&j){const a=base+j*(nu+1)+i,b=a-nu-1;index.push(a-1,b-1,b,a-1,b,a)}
  }
 }
 function levelsAt(rows,v){
  const t=clamp(v)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(t))
  return interpolate(rows[i],rows[i+1],t-i)
 }
 function loft(part,ink,rows,opts={}){
  const {sides=34,rings=(rows.length-1)*3,fold=0,offset=[0,0,0],tailoring=false,shoulder=false}=opts
  surface(part,ink,sides,rings,(u,v)=>{
   const [y,rx,rz,ox=0,oz=0]=levelsAt(rows,v),a=TAU*u
   const ripple=1+fold*(.46*Math.sin(6*a+.9*Math.sin(v*8))+.29*Math.cos(9*a-2.6*v)+.16*Math.sin(13*a+1.5*v))*(.45+.55*Math.sin(PI*v))
   const hem=tailoring?Math.exp(-Math.max(0,y)*17)*(.010*Math.sin(3*a+.7)+.008*Math.cos(5*a)-.019*Math.cos(a)):0
   const drape=tailoring?.0039*Math.cos(18*a+14*y+.70*Math.sin(a))*Math.sin(PI*v)+.0040*Math.sin(22*y+4*a)*Math.sin(PI*v):0
   const sleeve=shoulder?.90:1
   return [offset[0]+ox+(rx*ripple+drape)*Math.sin(a)*sleeve,offset[1]+y+hem,offset[2]+oz+(rz*ripple+drape)*Math.cos(a)*sleeve]
  })
 }
 function oval(part,ink,center,radii,angle=0){
  surface(part,ink,24,14,(u,v)=>{
   const a=TAU*u,b=PI*(v-.5),r=Math.cos(b),h=radii[0]*r*Math.sin(a),d=radii[2]*r*Math.cos(a)
   return [center[0]+Math.cos(angle)*h+Math.sin(angle)*d,center[1]+radii[1]*Math.sin(b),center[2]-Math.sin(angle)*h+Math.cos(angle)*d]
  })
 }
 function line(part,ink,points,r,width=r){
  surface(part,ink,9,Math.max(3,(points.length-1)*3),(u,v)=>{
   const p=levelsAt(points,v),axis=unit(sub(levelsAt(points,clamp(v+.012)),levelsAt(points,clamp(v-.012))))
   const nx=unit(cross(axis,Math.abs(axis[1])>.90?[1,0,0]:[0,1,0])),nz=cross(nx,axis)
   const a=TAU*u;return add(p,add(mul(nx,r*Math.sin(a)),mul(nz,width*Math.cos(a))))
  })
 }
 // The jacket bags at the hem and yoke. Each cuff is gathered around a
 // smaller sleeve opening, with a dark pocket lip and overlaid piping.
 const torso=joint.torso
 loft(torso,color.jacket,[[.001,.139,.091,0,.005],[.012,.154,.104,0,.010],[.036,.168,.112,0,.016],[.062,.177,.118,0,.019],[.105,.184,.129,-.003,.022],[.16,.177,.121,-.005,.022],[.216,.185,.132,.003,.021],[.28,.196,.137,.004,.017],[.328,.201,.132,0,.010],[.358,.199,.123,.002,.003],[.386,.184,.109,.002,-.003],[.409,.153,.090,0,-.008],[.432,.084,.074,0,-.009]],{fold:.057,sides:56,tailoring:true})
 loft(torso,color.cuff,[[.003,.148,.103],[.013,.160,.108],[.031,.166,.112],[.042,.166,.112]],{fold:.034,tailoring:true,offset:[0,0,.012]})
 loft(torso,color.indigo,[[.410,.084,.074],[.432,.093,.081],[.462,.082,.073],[.469,.077,.066]],{offset:[0,0,-.009]})
 for(const side of [-1,1]){
  line(torso,color.indigo,[[.104*side,.073,-.100],[.124*side,.104,-.098],[.151*side,.150,-.077]],.0035)
  line(torso,color.stitch,[[.089*side,.409,.082],[.125*side,.39,.096],[.171*side,.361,.085],[.213*side,.340,.036]],.0038)
 }
 line(torso,color.indigo,[[0,.027,-.098],[0,.13,-.113],[0,.25,-.119],[0,.34,-.128],[0,.405,-.095],[0,.442,-.084]],.0035)
 loft(joint.pelvis,color.pants,[[-.118,.115,.087],[-.097,.156,.114],[-.043,.166,.122],[.023,.157,.115],[.063,.143,.095]],{fold:.04,offset:[0,0,.011]})
 for(const side of [-1,1]){
  const points=[[.031*side,-.019,.128],[.107*side,-.017,.112],[.109*side,-.070,.106],[.074*side,-.086,.112],[.033*side,-.070,.121],[.031*side,-.019,.128]]
  line(joint.pelvis,color.denim,points,.003)
 }
 const head=joint.head
 loft(head,color.skin,[[-.096,.051,.052,0,.018],[-.043,.052,.055,0,.011],[.005,.056,.064,0,0],[.042,.06,.067,0,-.007]])
 loft(head,color.skin,[[.013,.035,.064,0,-.017],[.025,.053,.078,0,-.016],[.052,.073,.084,0,-.013],[.083,.084,.092,0,-.007],[.116,.085,.098,0,-.008],[.150,.091,.105,0,-.001],[.185,.092,.101,0,.003],[.219,.083,.088,0,.004],[.246,.052,.062,0,.003],[.255,.010,.011,0,.003]],{sides:44})
 for(const side of [-1,1]){
  oval(head,color.skin,[.084*side,.105,.006],[.016,.027,.017])
  oval(head,color.denim,[.092*side,.098,.007],[.004,.011,.007])
  line(head,color.hair,[[.023*side,.132,-.099],[.046*side,.133,-.095],[.064*side,.128,-.084]],.0038)
  oval(head,color.eye,[.042*side,.120,-.096],[.006,.004,.0015])
 }
 oval(head,color.skin,[0,.093,-.101],[.017,.029,.023])
 line(head,color.denim,[[-.018,.061,-.09],[0,.059,-.099],[.019,.061,-.091]],.0023)
 // Short waves with a nape silhouette and individually traced sideburns.
 surface(head,color.hair,42,12,(u,v)=>{
  const a=TAU*u,front=(1-Math.cos(a))*.5
  const edge=.058+.098*front+.013*Math.cos(5*a)+.004*Math.cos(17*a)
  const y=mix(edge,.173,v),k=Math.sin(PI*(.13+.71*v))
  const r=.093-.007*v*v+.0028*Math.cos(13*a+3*v)*k
  return [r*Math.sin(a),y,.008+r*1.10*Math.cos(a)]
 })
 for(const side of [-1,1])oval(head,color.hair,[.080*side,.109,-.044],[.010,.017,.010])
 loft(head,color.cap,[[.149,.095,.098,0,.008],[.155,.101,.106,0,.006],[.172,.100,.107,0,.003],[.194,.098,.104,0,.003],[.220,.087,.098,0,.008],[.241,.072,.083,0,.010],[.252,.050,.062,0,.012],[.260,.019,.027,0,.014]],{fold:.025,sides:42})
 // Brim's thin laminated bill casts a real profile beyond the face.
 surface(head,color.brim,28,5,(u,v)=>{
  const side=u*2-1,bow=Math.sqrt(Math.max(0,1-clamp(Math.abs(side))**2))
  return [.094*side,.159-.016*v+.011*bow-.010*side*side,-.034-.065*bow-v*(.020+.049*bow)]
 })
 oval(head,color.cap,[0,.258,.012],[.010,.006,.009])
 for(const side of [-1,1])line(head,color.cuff,[[.071*side,.167,.081],[.067*side,.20,.080],[.046*side,.232,.067],[.021*side,.254,.037]],.0020)
 // Limb sections are socketed beyond the bending joint. The patterned cloth
 // forms all the way around each knee and elbow when the pose changes.
 for(let leg=0;leg<2;leg++){
  const arm=joint.upperArm[leg],fore=joint.foreArm[leg],hand=joint.hand[leg],th=joint.thigh[leg],sh=joint.shin[leg],shoe=joint.shoe[leg]
  loft(arm,color.jacket,[[-.040,.035,.039],[-.020,.070,.073],[.003,.085,.087],[.030,.085,.085],[.072,.080,.083],[.13,.075,.073],[.18,.068,.072],[.210,.064,.060],[.241,.055,.053],[.264,.041,.045]],{fold:.094,shoulder:true})
  loft(fore,color.jacket,[[-.027,.040,.043],[-.008,.061,.061],[.023,.065,.064],[.064,.061,.057],[.109,.054,.056],[.16,.055,.052],[.188,.051,.049],[.21,.046,.043],[.217,.042,.040]],{fold:.094,shoulder:true})
  loft(fore,color.cuff,[[.196,.047,.047],[.203,.050,.048],[.218,.042,.041],[.232,.036,.037]],{fold:.075})
  loft(hand,color.skin,[[-.015,.029,.027],[.006,.031,.026],[.030,.033,.023],[.055,.034,.021],[.079,.032,.016],[.095,.023,.015]],{sides:22})
  for(let finger=0;finger<4;finger++){
   const x=(finger-1.50)*.015,z=.0015*Math.sin(finger),y=.080+Math.sin(finger*1.1)*.005
   line(hand,color.skin,[[x,y,z],[x*1.05,y+.020,z+.001],[x*1.08,y+.034-Math.abs(finger-1.2)*.007,z+.008]],.0078)
  }
  line(hand,color.skin,[[.025,.035,.004],[.043,.055,.002],[.047,.068,.010],[.043,.077,.016]],.0102)
  loft(th,color.pants,[[-.047,.078,.077],[-.013,.103,.108],[.050,.104,.111],[.13,.100,.113],[.225,.095,.105],[.295,.093,.096],[.343,.089,.095],[.371,.073,.086],[.392,.063,.070],[.410,.043,.061]],{fold:.060,sides:34})
  loft(sh,color.pants,[[-.050,.053,.068],[-.022,.083,.09],[.014,.087,.089],[.045,.087,.09],[.101,.078,.081],[.164,.081,.082],[.226,.073,.081],[.280,.067,.075],[.317,.073,.080],[.33,.070,.075],[.345,.063,.069],[.361,.066,.072],[.370,.058,.065]],{fold:.09})
  // Canvas high-top, double vulcanized foxing, toecap, suede heel, six laces.
  function shoeShell(ink,rows){
   surface(shoe,ink,44,(rows.length-1)*3,(u,v)=>{
    const [y,w,l,cz,toe]=levelsAt(rows,v),a=u*TAU,co=Math.cos(a),sn=Math.sin(a),f=(1-co)*.5
    const x=w*Math.sign(sn)*Math.pow(Math.abs(sn),.79)*(1-.11*f)
    const z=cz+l*Math.sign(co)*Math.pow(Math.abs(co),.89)
    return [x,y+toe*f*f,z]
   })
  }
  surface(shoe,color.rubber,40,6,(u,v)=>{
   const a=-u*TAU,co=Math.cos(a),si=Math.sin(a),r=.001+.999*v,tip=(1-co)*.5
   return [.045*si*r,.001+.011*tip*tip*r,-.029+.124*co*r]
  })
  shoeShell(color.sole,[[.001,.044,.126,-.029,.011],[.005,.049,.133,-.028,.011],[.012,.053,.135,-.028,.012],[.017,.054,.135,-.028,.012],[.024,.054,.134,-.029,.011],[.028,.052,.132,-.029,.011]])
  shoeShell(color.canvas,[[.026,.051,.130,-.029,.012],[.035,.051,.126,-.029,.011],[.044,.050,.123,-.028,.008],[.056,.047,.111,-.022,.001],[.068,.045,.087,-.010,-.005],[.082,.045,.074,.006,-.001],[.102,.044,.061,.016,.002],[.114,.042,.055,.017,0]])
  for(const side of [-1,1]){
   line(shoe,color.leather,[[.049*side,.051,-.092],[.051*side,.056,-.072],[.049*side,.059,-.047],[.048*side,.071,-.011],[.046*side,.076,.025]],.0048)
   line(shoe,color.stitch,[[.048*side,.045,-.080],[.051*side,.045,-.046],[.052*side,.049,.002],[.050*side,.056,.015],[.047*side,.055,.049]],.0022)
  }
  for(let lace=0;lace<5;lace++){
   const z=-.089+.016*lace,y=.058+.0064*lace
   line(shoe,color.stitch,[[-.025,y-.005,z],[0,y+.001,z+.005],[.025,y-.004,z+.011]],.0025)
   line(shoe,color.stitch,[[.025,y-.004,z],[-.002,y+.002,z+.006],[-.025,y-.005,z+.010]],.0025)
  }
 }
 const board=joint.board
 const deck=(u,v,depth=0)=>{
  const a=u*2-1,x=v*2-1
  const tip=clamp((Math.abs(a)-.73)/.27),w=.106*(1-.04*Math.cos(a*PI))*
    Math.max(.018,Math.sqrt(1-tip*tip))
  return [w*x,.095+depth+.054*tip*tip+.0076*x*x*(1-.62*tip),deckHalfLength*a]
 }
 surface(board,color.grip,82,14,(a,b)=>deck(a,b,.002))
 surface(board,color.graphic,82,14,(a,b)=>deck(a,1-b,-.011))
 for(const side of [0,1])surface(board,color.maple,82,6,(u,v)=>deck(u,side,mix(-.011,.002,v)))
 // Eight flush bolts, polished hangers, bushings, urethane and deep wheel wells.
 for(const z of [-truckOffset,truckOffset]){
  for(const x of [-.034,.034])for(const offset of [-.022,.022])oval(board,color.metal,[x,.101,z+offset],[.004,.002,.004])
  line(board,color.metal,[[0,.050,z+.024],[0,.077,z],[0,.080,z-.024]],.016)
  line(board,color.rubber,[[0,.059,z+.012],[0,.074,z+.018]],.021)
  line(board,color.metal,[[-.092,.030,z],[-.048,.035,z],[0,.041,z],[.049,.035,z],[.092,.030,z]],.012)
  for(const dir of [-1,1]){
   surface(board,color.wheel,34,12,(u,v)=>{
    const [x,r]=levelsAt([[-.018,.019],[-.014,.027],[-.010,.029],[.009,.029],[.013,.028],[.018,.023],[.019,.012]],v)
    return [dir*(.088+x),.030+r*Math.sin(TAU*u),z+r*Math.cos(TAU*u)]
   })
   oval(board,color.rubber,[dir*.106,.030,z],[.0013,.013,.013]);oval(board,color.metal,[dir*.108,.030,z],[.002,.0066,.0066])
  }
 }
 const geometry=new Geometry({attributes:{position:{data:new Float32Array(positions)},normal:{data:new Float32Array(normals)},tailor:{size:4,data:new Float32Array(details)}},index:new Uint32Array(index)})
 geometry.bounds={center:[0,.9,0],radius:2};return geometry
}

const riderVertex=`
in vec3 position,normal;in vec4 tailor;
uniform sampler2D tPose;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec4 vTailor;out vec3 vN,vP,vWorld;
void main(){
 int r=int(tailor.x+.5);
 mat4 frame=mat4(texelFetch(tPose,ivec2(0,r),0),texelFetch(tPose,ivec2(1,r),0),texelFetch(tPose,ivec2(2,r),0),texelFetch(tPose,ivec2(3,r),0));
 vec4 world=modelMatrix*frame*vec4(position,1.);
 vP=position;vN=normalize(mat3(modelMatrix)*mat3(frame)*normal);vTailor=tailor;vWorld=world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const riderFragment=`
in vec3 vN,vP,vWorld;in vec4 vTailor;uniform vec3 cameraPosition;uniform float wheelTurn;
out vec4 pixel;
float rnd(vec2 q){return fract(sin(dot(q,vec2(127.13,371.91)))*43758.33);}
float stroke(float d,float w){return 1.-smoothstep(w-.001,w+.001,abs(d));}
void main(){
 float ink=vTailor.y,part=vTailor.x,u=vTailor.z,v=vTailor.w;
 vec3 p=vP,N=normalize(vN),eye=normalize(cameraPosition-vWorld);
 vec3 plum=vec3(.45,.057,.190),wine=vec3(.287,.032,.112),cream=vec3(.99,.871,.663),red=vec3(1.,.234,.177),navy=vec3(.075,.068,.174);
 vec3 c=cream;float shine=.0,texturePower=.012;
 if(ink<.5){
  if(part<.5){
   float yoke=.161+.094*abs(p.x)+.085*max(0.,-p.z)+.009*sin(u*12.);
   c=mix(plum,cream,smoothstep(yoke-.001,yoke+.001,p.y));
   c=mix(c,red,1.-smoothstep(.004,.006,abs(p.y-yoke+.014)));
   c=mix(c,wine,.32*stroke(p.y-yoke+.005,.002));
   // Screen-printed sunrise. Its lower half breaks into horizontal bars. The
   // wider horizon at the shoulder fades where the fabric turns into the side.
   if(p.z>.063){
    vec2 q=(p.xy-vec2(.0,.281))/vec2(.090,.077);float d=length(q);
    float lines=smoothstep(-.12,.12,sin(q.y*29.));
    float disk=(1.-smoothstep(.855,.875,d))*mix(lines,1.,smoothstep(-.02,.12,q.y));
    c=mix(c,wine,disk);c=mix(c,red,(1.-smoothstep(.36,.38,length(q-vec2(-.25,.17))))*disk);
    float wave=abs(q.y+.47+.05*sin(q.x*6.));
    c=mix(c,cream,(1.-smoothstep(.035,.06,wave))*disk);
    c=mix(c,wine,(1.-smoothstep(.010,.034,abs(d-1.03)))*smoothstep(-.35,.05,q.y));
   }
   c*=.985+.045*sin(48.*p.x+3.*sin(19.*p.y))+.036*cos(68.*p.y+1.5*sin(p.x*19.));
   float side=smoothstep(.092,.17,abs(p.x));float pleat=.5+.5*sin(74.*p.y+41.*p.x+12.*p.z+2.*sin(p.y*19.));
   c*=1.-side*.085*pow(pleat,3.);
   c+=vec3(.045,.032,.035)*side*pow(1.-pleat,4.);
  }else{
   bool upper=part<3.5||(part>5.5&&part<6.5);
   float panel=upper?smoothstep(.43,.45,v):1.;
   c=mix(cream,plum,panel);
   float band=upper?(1.-smoothstep(.036,.046,abs(v-.60))):0.;
   c=mix(c,red,band);c*=.985+.045*cos(6.283*(u*8.+v*.7));
  }
 }else if(ink<1.5)c=cream;
 else if(ink<2.5){
  c=mix(vec3(.095,.097,.198),vec3(.172,.164,.273),.5+.5*cos(u*6.28-1.1));
  c+=vec3(.045,.027,.047)*max(.0,cos(37.*v+4.7*sin(u*6.28)+part));
  float seam=min(abs(u-.23),abs(u-.73));c*=1.-.24*(1.-smoothstep(.002,.009,seam));
 }else if(ink<3.5){c=vec3(.72,.414,.297);texturePower=.006;}
 else if(ink<4.5){c=vec3(.116,.064,.079)+.018*cos(u*117.-v*4.1)+.036*pow(.5+.5*cos(u*67.-2.*v),4.);shine=.15;}
 else if(ink<5.5){c=mix(vec3(.77,.115,.126),vec3(1.,.277,.125),smoothstep(.0,.4,-cos(u*6.283)));c*=1.-.24*(1.-smoothstep(.02,.065,abs(sin(3.141593*u*6.))));}
 else if(ink<6.5)c=cream;
 else if(ink<7.5)c=navy;
 else if(ink<8.5)c=vec3(.790,.788,.748);
 else if(ink<9.5)c=wine;
 else if(ink<10.5){c=vec3(.586,.573,.567);shine=.77;texturePower=.001;}
 else if(ink<11.5){c=mix(vec3(.75,.443,.197),vec3(.980,.755,.445),smoothstep(-.3,.3,sin(v*38.)));}
 else if(ink<12.5){
  c=vec3(1.,.841,.445);float rim=1.-smoothstep(.019,.041,abs(v-.79));
  float mark=smoothstep(.63,.78,cos(6.283*u-wheelTurn))*smoothstep(.66,.82,v);
  c=mix(c,red,clamp(.52*rim+.91*mark,0.,1.));shine=.24;
 }
 else if(ink<13.5){float dust=rnd(floor(p.xz*900.));c=mix(vec3(.094,.100,.131),vec3(.231,.236,.260),dust*.48);c+=.092*stroke(abs(p.z)/${deckHalfLength}-.70,.007);}
 else if(ink<14.5){c=vec3(.954,.877,.716);c*=1.-.55*(1.-smoothstep(.055,.13,abs(v-.53)));}
 else if(ink<15.5){
  c=mix(vec3(.96,.18,.126),wine,smoothstep(-.05,.05,sin(p.z*21.+p.x*36.)));
  c=mix(c,vec3(1.,.818,.432),1.-smoothstep(.004,.011,abs(length((p.xz-vec2(.0,-.075))*vec2(1.,.4))-.073)));
  float scuff=smoothstep(.77,1.,abs(p.z)/${deckHalfLength})*rnd(floor(800.*p.xz));c=mix(c,cream,scuff);
 }else if(ink<16.5)c=navy;
 else if(ink<17.5)c=mix(wine,plum,.4+.25*sin(u*220.));
 else if(ink<18.5)c=vec3(.495,.286,.245);
 else if(ink<19.5)c=vec3(.083,.061,.073);
 else {c=mix(plum,vec3(.97,.24,.137),smoothstep(.1,.7,N.y));}
 vec3 sun=normalize(vec3(-.18,.33,-.925));float key=max(0.,dot(N,sun));
 float sky=.5+.5*N.y,edge=pow(1.-max(0.,dot(N,eye)),3.2);
 float rear=max(0.,dot(N,normalize(vec3(.8,.22,.55))));
 vec3 light=vec3(.53,.48,.62)+vec3(.14,.16,.23)*sky+vec3(.12,.08,.078)*rear+vec3(.66,.39,.13)*key;
 float spec=pow(max(0.,dot(N,normalize(sun+eye))),mix(19.,59.,shine));
 float weave=(rnd(floor(vP.xy*1100.+vP.zy*360.))-.5)*texturePower;
 c=c*light+weave+vec3(1.,.60,.28)*(shine*spec*.74+edge*(.082+.18*key));
 pixel=vec4(clamp(c,0.,1.),1.);
}`

function makePose(){
 const numbers=new Float32Array(partCount*16)
 const texture=new Texture({width:4,height:partCount,data:numbers,format:'rgba32f',filter:'nearest'})
 const right=yaw=>[Math.cos(yaw),0,-Math.sin(yaw)],back=yaw=>[Math.sin(yaw),0,Math.cos(yaw)]
 const mats=[]
 function frame(id,point,x,y,z){
  const at=id*16
  numbers.set([...x,0,...y,0,...z,0,...point,1],at)
  mats[id]={p:point,x,y,z}
 }
 function oriented(id,base,yaw,pitch=0,roll=0){
  const X=right(yaw),Z=back(yaw),Y=[0,1,0]
  const x=add(mul(X,Math.cos(roll)),mul(Y,Math.sin(roll))),up=sub(mul(Y,Math.cos(roll)),mul(X,Math.sin(roll)))
  const y=add(mul(up,Math.cos(pitch)),mul(Z,Math.sin(pitch)))
  const z=sub(mul(Z,Math.cos(pitch)),mul(up,Math.sin(pitch)))
  frame(id,base,x,y,z)
 }
 function from(id,p){const m=mats[id];return add(m.p,add(mul(m.x,p[0]),add(mul(m.y,p[1]),mul(m.z,p[2]))))}
 function align(id,a,b,hint,length){
  const ay=unit(sub(b,a)),az=unit(cross(hint,ay)),ax=unit(cross(ay,az))
  frame(id,a,ax,mul(ay,Math.hypot(...sub(b,a))/length),az)
 }
 function elbow(orHip,target,l0,l1,pole){
  const d=sub(target,orHip),l=Math.max(.001,Math.hypot(...d)),axis=mul(d,1/l)
  const toward=unit(sub(pole,mul(axis,dot(axis,pole))))
  const along=clamp((l*l+l0*l0-l1*l1)/(2*l),.003,l0),bend=Math.sqrt(Math.max(.0001,l0*l0-along*along))
  return add(orHip,add(mul(axis,along),mul(toward,bend)))
 }
 function solve(s){
  const t=s.time||0,steer=clamp(s.lean||0,-1,1),air=clamp(s.air||0),loft=(s.jump||0)>.014||s.trick==='ollie'||s.trick==='kickflip'
  const tuck=loft?Math.sin(PI*air):0,land=clamp(s.land||0),grind=clamp(s.grind||0),push=clamp(s.push||0),pedal=Math.sin(PI*push)
  const breath=Math.sin(t*2.75)*.004,ankleRock=Math.sin(t*3.1)*.010
  const shoulderYaw=1.00+.10*Math.sin(t*1.6)+.19*steer+(.58*Math.sin(TAU*(air-.02))-.65)*tuck-.76*grind+.14*pedal
  const pelvisYaw=1.15+.075*steer-.10*tuck
  const hips=[.014+steer*.080-pedal*.042,.798-.105*tuck-.154*land-.047*pedal-.052*grind+breath,.004+pedal*.045]
  oriented(joint.pelvis,hips,pelvisYaw,.02,.015+steer*.07)
  const waist=add(hips,[.003,.016,-.016])
  oriented(joint.torso,waist,shoulderYaw,-.295-.21*tuck-.155*land+.028*Math.sin(t*2.),steer*.16-.06+.055*pedal+.26*tuck+.19*grind)
  const neck=from(joint.torso,[0,.440,-.005])
  oriented(joint.head,neck,.06+.19*Math.sin(t*.62)+.17*steer-.13*tuck-.26*grind,-.06-.05*tuck+.08*land,steer*.13+.060*tuck)
  const tailPop=loft?Math.sin(air*2.*PI)*Math.exp(-air*2.4):0
  const spin=s.trick==='kickflip'?TAU*(air<.12?0:air>.87?1:(air-.12)/.75):0
  const pitch=.052*grind+.365*tailPop+(loft&&s.trick==='kickflip'?.082*tuck:0)
  const boardLift=tuck*.032
  oriented(joint.board,[0,boardLift,0],steer*.056+grind*.11,pitch,steer*.11+spin)
  const facing=mul(back(pelvisYaw),-1)
  for(const side of [0,1]){
   const sign=side?1:-1,lead=side===1,hip=from(joint.pelvis,[sign*.103,-.029,0])
   const basic=[lead?.008:-.018,0,lead?-.235:.234]
   const sweep=lead?0:pedal
   // An ollie keeps both soles close to the griptape. A kickflip gives the deck room to rotate.
   const footClearance=s.trick==='kickflip'?(lead?.160:.115):(lead?.011:.020)
   const feet=[basic[0]+steer*.005+sweep*.183+(lead?.027:-.058)*tuck,
    .101+footClearance*tuck+sweep*(.04+.085*Math.max(0.,Math.cos(TAU*(push-.78))))+boardLift+(lead?1:-1)*pitch*.22,
    basic[2]+(lead?-.047:.046)*tuck+sweep*(.016+.64*(push-.21))+ankleRock*.26]
   oriented(joint.shoe[side],feet,(lead?.90:1.36)+steer*.044-sweep*.95,-.021+.29*sweep*(push-.35)-.06*tuck,steer*.065+(lead?-.10:.05)*tuck)
   const ankle=from(joint.shoe[side],[0,.072,.016])
   const kneePole=unit(add(facing,[0,0,lead?-.34:.18]))
   const knee=elbow(hip,ankle,.377,.350,kneePole)
   align(joint.thigh[side],hip,knee,right(pelvisYaw),.377)
   align(joint.shin[side],knee,ankle,right(pelvisYaw),.350)
   const shoulder=from(joint.torso,[sign*.169,.352,-.003]),wide=.174+(lead?.115:.035)*tuck+(lead?.105:-.075)*grind
   const armSide=right(shoulderYaw)
   const wrist=add(shoulder,add(mul(armSide,sign*(wide+.029*Math.sin(t*2.1+sign)+.05*Math.abs(steer))),[
     -.031-(lead?.082:.025)*tuck+.072*steer+(lead?-.060:.060)*pedal,
     -.355+(lead?.372:.110)*tuck+(lead?.385:.060)*grind+.046*lead+.089*land+(lead?-.13:.11)*steer,
     (lead?-.085:.135)+(lead?-.142:.151)*tuck+(lead?-.074:.086)*grind+(lead?-.19:.18)*pedal
   ]))
   const pole=unit(add(mul(back(shoulderYaw),lead?.37:1.0),add(mul(armSide,sign*(lead?.88:.62)),[0,lead?-.21:.28,0])))
   const armJoint=elbow(shoulder,wrist,.249,.220,pole)
   align(joint.upperArm[side],shoulder,armJoint,armSide,.249)
   align(joint.foreArm[side],armJoint,wrist,armSide,.220)
   const fingerDir=unit(add(mul(unit(sub(wrist,armJoint)),lead?.78:.50),[.04*sign,-.47+.28*lead*(tuck+grind),-.04-.13*lead*(tuck+grind)]))
   align(joint.hand[side],wrist,add(wrist,mul(fingerDir,.11)),unit(add(mul(armSide,sign),mul(back(shoulderYaw),lead?.5:-.79))),.11)
  }
  texture.touch()
 }
 return {texture,solve,from}
}

function makeShadow(){
 // One pass shades the entire umbra. Limbs overlap without accumulating ink;
 // their world heights set both the physical displacement and the penumbra.
 const pieces=new Float32Array(4*2*20)
 const texture=new Texture({width:2,height:20,data:pieces,format:'rgba32f',filter:'nearest'})
 const course=uniform(0)
 const shape=new Geometry({attributes:{position:{data:[-3,0,-1,4,0,-1,4,0,11,-3,0,-1,4,0,11,-3,0,11]}}})
 const vertex=`in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 vFloor;
  void main(){vec4 w=modelMatrix*vec4(position,1.);vFloor=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`
 const fragment=`in vec2 vFloor;uniform sampler2D strokes;uniform float course;out vec4 pixel;
 void main(){
  float d=mod(course-vFloor.y,72.);
  float center=d<21.?-.63:d<56.?.90:-.29;
  float width=d<21.?8.42:d<56.?8.74:7.06;
  if(abs(vFloor.x-center)>.5*width||(d>21.&&d<23.15)||(d>56.&&d<58.50))discard;
  float coverage=0.;
  for(int i=0;i<20;i++){
   vec4 a=texelFetch(strokes,ivec2(0,i),0),b=texelFetch(strokes,ivec2(1,i),0);
   vec2 ab=b.xy-a.xy;float t=clamp(dot(vFloor-a.xy,ab)/max(dot(ab,ab),.00001),0.,1.);
   float radius=mix(a.z,b.z,t),pen=.010+.022*mix(a.w,b.w,t);
   float dist=length(vFloor-mix(a.xy,b.xy,t));coverage=max(coverage,1.-smoothstep(radius-pen,radius+pen,dist));
  }
  if(coverage<.01)discard;
  pixel=vec4(.069,.072,.161,coverage*.66);
 }`
 const root=new Node(shape,material({vertex,fragment,uniforms:{strokes:uniform(texture),course},blend:'alpha',depthWrite:false,cull:'none'}))
 root.name='Afterglow · articulated sunset shadow';root.order=8;root.cull=false
 function update(s,pose){
  const base=(s.ground||0)+(s.jump||0),x=s.x||0;let i=0
  function point(p,w){const h=Math.max(0,p[1]+base);return [x+p[0]+h*.55,p[2]+h*2.80,w,h]}
  function segment(id,a,b,ra,rb=ra){pieces.set(point(pose.from(id,a),ra),i++*4);pieces.set(point(pose.from(id,b),rb),i++*4)}
  segment(joint.torso,[0,.03,0],[0,.33,0],.144,.194)
  segment(joint.torso,[0,.33,0],[0,.433,0],.19,.065)
  segment(joint.pelvis,[0,-.08,0],[0,.02,0],.124,.155)
  segment(joint.head,[0,.02,0],[0,.15,.013],.054,.092)
  segment(joint.head,[0,.15,0],[0,.239,0],.088,.064)
  segment(joint.head,[0,.155,-.141],[0,.159,-.043],.074,.091)
  segment(joint.board,[0,.091,.1-deckHalfLength],[0,.091,deckHalfLength-.1],.1)
  segment(joint.board,[0,.141,.035-deckHalfLength],[0,.141,deckHalfLength-.035],.046)
  for(const k of [0,1]){
   segment(joint.upperArm[k],[0,0,0],[0,.240,0],.073,.056)
   segment(joint.foreArm[k],[0,0,0],[0,.217,0],.062,.041)
   segment(joint.hand[k],[0,0,0],[0,.118,0],.032,.019)
   segment(joint.thigh[k],[0,0,0],[0,.379,0],.1,.078)
   segment(joint.shin[k],[0,0,0],[0,.350,0],.08,.062)
   segment(joint.shoe[k],[0,.04,-.129],[0,.053,.077],.054,.045)
  }
  course.value=s.distance||0;root.position=[0,.007-base,0];texture.touch()
 }
 return {root,update,dispose(){texture.dispose();shape.dispose()}}
}

function sparks(){
 const count=36,seeds=[]
 for(let i=0;i<count;i++){seeds.push((i+.5)/count,Math.sin(i*91.43)*.5+.5,Math.sin(i*57.13+.51)*.5+.5,Math.sin(i*14.81+.82)*.5+.5)}
 const shape=new Geometry({instances:count,attributes:{position:{data:[-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0]},seed:{size:4,data:seeds,instanced:true}}})
 const info=uniform([0,0,0,0]),frontContact=uniform([0,0,0]),rearContact=uniform([0,0,0])
 const vertex=`in vec3 position;in vec4 seed;uniform vec4 emission;uniform vec3 frontContact,rearContact;uniform mat4 viewMatrix,projectionMatrix;
 out vec2 vCut;out float vHeat;
 void main(){
  float f=fract(emission.x*(2.2+seed.z*1.6)+seed.x);
  vec3 origin=seed.w>.21?rearContact:frontContact;
  vec3 dir=vec3((seed.y-.55)*.56,.34+.94*seed.z,.60+1.2*seed.w);
  vec3 p=origin+dir*f;p.y-=1.03*f*f;
  vec3 prev=p+normalize(vec3(dir.x,dir.y-2.06*f,dir.z))*(.009+.082*seed.z)*(1.-f);
  vec3 eye=(viewMatrix*vec4(mix(p,prev,position.y),1.)).xyz;
  vec3 ray=(viewMatrix*vec4(dir.x,dir.y-2.06*f,dir.z,0.)).xyz;
  vec2 across=normalize(vec2(-ray.y,ray.x)+.0001);eye.xy+=across*position.x*(.001+.003*seed.z);
  gl_Position=projectionMatrix*vec4(eye,1.);vCut=position.xy;vHeat=(1.-f)*emission.z;
 }`
 const fragment=`in vec2 vCut;in float vHeat;out vec4 pixel;void main(){float a=(1.-abs(vCut.x))*(1.-vCut.y*.4)*vHeat;if(a<.015)discard;pixel=vec4(mix(vec3(1.,.19,.06),vec3(1.,.85,.39),vHeat),a);}`
 const node=new Node(shape,material({vertex,fragment,uniforms:{emission:info,frontContact,rearContact},depthWrite:false,cull:'none',blend:'alpha'}))
 node.order=11;node.cull=false;node.name='Afterglow · hot truck filings'
 return {node,update(s,pose){
  node.visible=!!s.grind
  if(!node.visible)return
  const base=[s.x||0,(s.ground||0)+(s.jump||0),0]
  frontContact.value=add(base,pose.from(joint.board,[0,.03,-truckOffset]))
  rearContact.value=add(base,pose.from(joint.board,[0,.03,truckOffset]))
  info.value=[s.time||0,0,s.grind,0]
 },dispose(){shape.dispose()}}
}

export function createRider(){
 const root=new Node(),geometry=makeStitchery(),pose=makePose(),shadow=makeShadow(),filings=sparks()
 const wheelTurn=uniform(0)
 const model=new Node(geometry,material({vertex:riderVertex,fragment:riderFragment,uniforms:{tPose:uniform(pose.texture),wheelTurn},cull:'none'}))
 model.cull=false;model.name='Afterglow · stitched jacket, rider and maple deck';model.order=2
 root.name='Afterglow rider';root.add(shadow.root,model,filings.node)
 function update(s){
  pose.solve(s);root.position=[s.x||0,(s.ground||0)+(s.jump||0),0]
  wheelTurn.value=((s.distance||0)/.029)%TAU
  shadow.update(s,pose);filings.update(s,pose)
 }
 update({})
 return {root,ready:Promise.resolve(),update,dispose(){geometry.dispose();pose.texture.dispose();shadow.dispose();filings.dispose()}}
}
