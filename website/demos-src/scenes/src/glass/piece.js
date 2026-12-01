// A handblown tulip glass: the lathe owns the visible thickness, turned foot, rounded
// lip and inner bowl. All four are rebuilt from the same nine measurements the game uses.
import {
  Node, Geometry, material, glass, standard, physical, linear, LIGHTS,
  cylinder, lathe, torus, ground, translate, scale, rotateZ, normals,
} from '@clarity-js/gl'

const HEIGHT = 2.15
const SEGMENTS = 96
const SAMPLE = [.462,.469,.604,.548,.480,.481,.522,.615,.684]
const COLORS = {
  kehribar:{ tint:'#ffdc9e', body:[.85,.45,.115], thread:[.66,.28,.047] },
  turkuaz:{ tint:'#9ef9ea', body:[.075,.66,.53], thread:[.025,.38,.347] },
  yakut:{ tint:'#ffaaa0', body:[.66,.073,.086], thread:[.37,.025,.049] },
}
const TAU = Math.PI*2
const SMOOTH_ROWS=56
function limit(v,l=0,r=1) { return Math.min(r,Math.max(l,v)) }
function ease(x){const t=limit(x);return t*t*(3-2*t)}
function radiusAt(profile,h){
  const x=limit(h)*8, a=Math.min(7,Math.floor(x)), t=x-a
  const y0=profile[a],y1=profile[a+1],delta=y1-y0
  const m0=a>0?.5*(y1-profile[a-1]):delta
  const m1=a<7?.5*(profile[a+2]-y0):delta
  // Limit the tangent near a local maximum so a worked waist cannot invert the wall.
  const d0=m0*delta>0?Math.sign(delta)*Math.min(Math.abs(m0),3*Math.abs(delta)):0
  const d1=m1*delta>0?Math.sign(delta)*Math.min(Math.abs(m1),3*Math.abs(delta)):0
  return limit((2*t*t*t-3*t*t+1)*y0+(t*t*t-2*t*t+t)*d0+(-2*t*t*t+3*t*t)*y1+(t*t*t-t*t)*d1,.085,1.30)
}
function turnedSurface(){
  const rings=[], bands=[]
  const add=(y,factor=1,inset=0,face=0)=>rings.push({y,factor,inset,face})
  function group(fn){const start=rings.length;fn();bands.push([start,rings.length])}
  // Inside first. The optical pass renders the front shell over it.
  group(()=>{
    for(let i=SMOOTH_ROWS;i>=4;i--)add(HEIGHT*i/SMOOTH_ROWS,1,-.035,1)
    add(.124,.98,-.041,1);add(.113,.83,-.040,1);add(.109,.59,-.028,1);add(.108,.30,-.010,1);add(.108,.002,0,1)
  })
  group(()=>{
    add(.006,.002,0,.52);add(.006,.55,0,.52);add(.007,.81,0,.52);add(.014,.93,.005,.5)
    add(.030,.982,.017,.40);add(.049,.995,.023,.29);add(.070,1,.010,.18);add(.092,1,0,0)
    for(let i=3;i<SMOOTH_ROWS;i++)add(HEIGHT*i/SMOOTH_ROWS)
    add(HEIGHT-.020,1,.002,.2);add(HEIGHT-.011,1,.005,.5);add(HEIGHT-.003,1,.002,.8)
    add(HEIGHT+.004,1,-.006,1.25);add(HEIGHT+.009,1,-.019,1.4);add(HEIGHT+.003,1,-.026,1.25)
    add(HEIGHT-.002,1,-.033,1.16);add(HEIGHT-.011,1,-.036,1.04);add(HEIGHT-.021,1,-.035,1.0)
  })
  const stride=SEGMENTS+1,n=rings.length*stride,positions=new Float32Array(n*3),normal=new Float32Array(n*3)
  const uv=new Float32Array(n*2),surface=new Float32Array(n),index=[]
  const sn=new Float32Array(stride),cs=new Float32Array(stride)
  const ripple=new Float32Array(n),dripple=new Float32Array(n),radii=new Float32Array(n)
  const prev=new Uint16Array(rings.length),next=new Uint16Array(rings.length)
  for(let j=0;j<stride;j++){sn[j]=Math.sin(TAU*j/SEGMENTS);cs[j]=Math.cos(TAU*j/SEGMENTS)}
  for(const [from,to] of bands){
    for(let i=from;i<to;i++){
      prev[i]=Math.max(i-1,from);next[i]=Math.min(i+1,to-1)
      for(let j=0;j<=SEGMENTS;j++){
        const k=i*stride+j,theta=TAU*j/SEGMENTS,h=limit(rings[i].y/HEIGHT)
        const fade=ease(h/.09)*ease((1-h)/.085)
        const foot=Math.exp(-(((h-.062)/.047)**4)), footPhase=15*theta-h*72
        const a=11*(theta+h*.545-Math.sin(h*3.5)*.14), b=theta*3-h*4.83
        ripple[k]=fade*(.0065*Math.cos(a)+.0026*Math.cos(b))+foot*.014*Math.cos(footPhase)
        dripple[k]=fade*(-.0715*Math.sin(a)-.0078*Math.sin(b))-foot*.21*Math.sin(footPhase)
        uv[2*k]=j/SEGMENTS;uv[2*k+1]=h;surface[k]=rings[i].face
        if(i+1<to&&j<SEGMENTS)index.push(k,k+1,k+stride+1,k,k+stride+1,k+stride)
      }
    }
  }
  const geometry=new Geometry({attributes:{
    position:{data:positions,dynamic:true},normal:{data:normal,dynamic:true},
    uv:{size:2,data:uv},skinSide:{size:1,data:surface},
  },index:new Uint16Array(index)})
  function shape(profile,leanX=0,leanZ=0) {
    for(let i=0;i<rings.length;i++){
      const ring=rings[i],h=ring.y/HEIGHT
      const footWaist=1-.10*Math.exp(-(((h-.082)/.048)**2))+.04*Math.exp(-(((h-.025)/.021)**2))
      const rr=radiusAt(profile,h)*footWaist*ring.factor+ring.inset
      for(let j=0;j<stride;j++){
        const k=i*stride+j,R=Math.max(.0005,rr*(1+ripple[k]));radii[k]=R
        const h2=(ring.y/HEIGHT)**2
        positions[k*3]=sn[j]*R+leanX*h2;positions[k*3+1]=ring.y;positions[k*3+2]=cs[j]*R+leanZ*h2
      }
    }
    for(let i=0;i<rings.length;i++){
      const dy=rings[next[i]].y-rings[prev[i]].y
      for(let j=0;j<stride;j++){
        const k=i*stride+j, dRadius=radii[next[i]*stride+j]-radii[prev[i]*stride+j]
        const wr=dripple[k]/(1+ripple[k])
        const nx=(sn[j]-cs[j]*wr)*dy,ny=-dRadius,nz=(cs[j]+sn[j]*wr)*dy
        const inv=1/(Math.hypot(nx,ny,nz)||1)
        normal[k*3]=nx*inv;normal[k*3+1]=ny*inv;normal[k*3+2]=nz*inv
      }
    }
    geometry.touch('position');geometry.touch('normal')
  }
  shape(SAMPLE)
  return {geometry,shape}
}
const glassVertex=`
  in vec3 position;in vec3 normal;in vec2 uv;in float skinSide;
  uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
  out vec3 vW;out vec3 vN;out vec2 skinUV;out float wall;out float eyeDepth;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);vW=world.xyz;vN=mat3(modelMatrix)*normal;
    skinUV=uv;wall=skinSide;vec4 e=viewMatrix*world;eyeDepth=-e.z;gl_Position=projectionMatrix*e;
  }`
function vesselMaterial(lights) {
  const heat={value:.48}, tint={value:COLORS.kehribar.body}, thread={value:COLORS.kehribar.thread}
  const active={value:.50},working={value:0},clock={value:0}
  const base=material({cull:'back',blend:'alpha',depthWrite:false,uniforms:{
    ...lights.uniforms,uHeat:heat,uPigment:tint,uRibbon:thread,uBand:active,uWorking:working,uTurnTime:clock,
  },vertex:glassVertex,fragment:`
    ${LIGHTS}
    in vec3 vW;in vec3 vN;in vec2 skinUV;in float wall;in float eyeDepth;
    uniform vec3 cameraPosition;uniform float uHeat;uniform vec3 uPigment;uniform vec3 uRibbon;
    uniform float uBand;uniform float uWorking;uniform float uTurnTime;
    out vec4 frag;
    float eased(float a,float b,float q){return smoothstep(a,b,q);}
    // Large strip lights and the furnace aperture are reflected in the curved wall.
    float panel(vec3 r,vec3 n,vec3 right,vec3 up,float w,float h,float blur){
      float d=dot(r,n);if(d<.12)return 0.;
      vec2 p=vec2(dot(r,right),dot(r,up))/d;vec2 e=abs(p)-vec2(w,h);
      return 1.-smoothstep(-blur,blur,max(e.x,e.y));
    }
    void main(){
      vec3 N=normalize(vN),V=normalize(cameraPosition-vW);
      vec3 R=reflect(-V,N);float y=skinUV.y;
      float nv=abs(dot(N,V));float edge=pow(1.-nv,3.);
      // Elliptical ribs turn with the worked glass. Their thin, discontinuous lines are
      // caught light in the glass wall; the rim and heavy foot carry their own glints.
      float path=skinUV.x*11.+y*.92-.25*sin(y*3.7);
      float d=abs(fract(path)-.5);float line=(1.-smoothstep(.004,.022,d))*smoothstep(.06,.22,y)*(1.-smoothstep(.75,.97,y));
      float enamel=.52+.48*sin(skinUV.x*6.283+y*5.);
      float foot=exp(-y*33.),lip=smoothstep(.971,.996,y);
      float zone=exp(-pow((y-uBand)*3.8,2.));
      float hot=smoothstep(.41,.97,uHeat);float breath=.97+.03*sin(uTurnTime*5.+y*3.);float fire=hot*(.24+.68*zone+.13*foot)*(1.+uWorking*.16*breath);
      float moire=.50+.50*sin(6.283*(skinUV.x*3.-y*.62)+.57*sin(path*1.58));
      vec3 pigment=mix(uPigment,uRibbon,.28+.36*moire);
      vec3 own=min(shade(pigment*.048,N,vW,V,.23,.04,1.),vec3(.63,.55,.48));
      own+=vec3(.012,.015,.015)*(1.-edge)+edge*mix(vec3(.14,.17,.16),uPigment,.34);
      own+=uRibbon*(.12*line+.21*foot);
      vec3 rightOne=normalize(vec3(.77,0.,.64)),n1=normalize(vec3(-.64,.04,.77));
      float warm=panel(R,n1,rightOne,vec3(0.,1.,0.),.074,.64,.027);
      float slit=panel(R,normalize(vec3(.17,.06,.984)),normalize(vec3(.984,0.,-.17)),vec3(0.,1.,0.),.015,.73,.009);
      float white=panel(R,normalize(vec3(.86,.18,-.47)),normalize(vec3(-.47,0.,-.86)),vec3(0.,1.,0.),.038,.82,.016);
      float edgecard=panel(R,normalize(vec3(-.83,.22,-.51)),normalize(vec3(-.51,0.,.83)),vec3(0.,1.,0.),.042,.43,.014);
      own+=vec3(2.61,.78,.16)*warm+vec3(1.46,.89,.43)*slit+vec3(1.33,1.33,1.18)*white+vec3(.38,.68,.86)*edgecard;
      float footBorder=exp(-pow((y-.028)/.012,2.))+exp(-pow((y-.121)/.010,2.));
      float footSpiral=exp(-pow((y-.073)/.044,4.))*(1.-smoothstep(.008,.071,abs(fract(skinUV.x*15.-y*11.5)-.5)));
      float around=.32+.68*pow(abs(sin(skinUV.x*8.+.8)),2.);
      own+=vec3(1.65,.72,.19)*(lip*.84+footBorder*.60+footSpiral*.64)*around;
      own+=line*(.02+white*.22)+footSpiral*(edge+.2)*vec3(.69,.38,.16);
      vec3 incand=mix(vec3(1.10,.072,.008),vec3(4.08,1.52,.15),zone*.87+foot*.12);
      own+=incand*fire*(.72+.28*moire);
      float dots=fract(sin(dot(floor(vec2(skinUV.x*77.,y*69.)),vec2(91.73,17.21)))*4522.8);
      vec2 grain=fract(vec2(skinUV.x*77.,y*69.))-.5;
      float bubble=step(.982,dots)*(1.-smoothstep(.10,.24,length(grain)));
      own+=vec3(.45,.56,.57)*bubble*(.3+edge);
      float density=.043+.14*edge+.038*foot+.14*footBorder+.21*footSpiral+.26*lip+.42*fire+warm*.45+white*.39+slit*.28;
      frag=vec4(finish(own,eyeDepth),clamp(density,0.,.86));
    }`})
  return {surf:glass(base,{ior:1.52,thickness:.34,tint:COLORS.kehribar.tint,frost:0,edge:1.18}),heat,tint,thread,active,working,clock}
}
function solid(tris,mat,crease=42){
  const p=new Float32Array(tris)
  return new Node(new Geometry({attributes:{position:{data:p},normal:{data:normals(p,crease)}}}),mat)
}
function joinParts(...parts){
  const result=[]
  for(const part of parts)for(const value of part)result.push(value)
  return result
}
function support(lights) {
  const base=new Node()
  const iron=physical(lights,{color:'#384044',metalness:.74,roughness:.35,clearcoat:.16})
  const brass=physical(lights,{color:'#a9773d',metalness:.68,roughness:.32,clearcoat:.22})
  const dark=standard(lights,{color:'#262b28',metalness:.39,roughness:.60})
  // A compact spindle meets the pontil mark under the foot. Collars and the fixed socket
  // of the bench remain distinct from the rotating glass.
  base.add(solid(lathe([[.001,-.57],[.245,-.57],[.284,-.54],[.283,-.493],[.211,-.466],[.154,-.431],[.133,-.230],[.103,-.200],[.082,-.12],[.062,-.074],[.041,-.049],[.001,-.046]],64),iron))
  base.add(solid(joinParts(
    lathe([[.120,-.419],[.157,-.415],[.158,-.387],[.139,-.374]],56),
    lathe([[.098,-.229],[.12,-.225],[.12,-.206],[.103,-.20]],56)
  ),brass))
  base.add(solid(translate(cylinder(.068,.091,40,{top:.058}),0,-.080,0),dark))
  // Long, oxidised iron handle extends from the collar to the bench edge on the left.
  const handle=solid(translate(rotateZ(cylinder(.040,2.20,28),Math.PI/2-.026),-1.10,-.163,-.04),iron)
  const grip=solid(translate(rotateZ(cylinder(.063,.58,28,{top:.054}),Math.PI/2-.026),-1.85,-.186,-.04),dark)
  const collar=solid(translate(rotateZ(cylinder(.063,.11,24),Math.PI/2-.026),-1.51,-.175,-.04),brass)
  base.add(handle,grip,collar)
  return base
}
function caustic(){
  const foot={value:.46},power={value:.85}
  const mat=material({cull:'none',blend:'add',depthWrite:false,uniforms:{uFoot:foot,uPower:power},
    vertex:`in vec3 position;out vec2 xy;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
      void main(){xy=position.xz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragment:`in vec2 xy;uniform float uFoot;uniform float uPower;out vec4 o;
      void main(){
        vec2 p=xy-vec2(.025,.055);float a=atan(p.y,p.x),r=length(p*vec2(.86,1.14));
        float size=uFoot+.17+.055*sin(a*3.+1.)+.027*sin(a*7.3+1.7);
        float rim=exp(-pow((r-size)/.031,2.))+ .47*exp(-pow((r-(size+.095))/.022,2.));
        float lightFoot=exp(-pow((r-uFoot*.78)/.025,2.))*.61;
        float inter=pow(.5+.5*cos(12.*a+1.1*sin(a*4.)+r*14.),10.)*exp(-pow((r-size)/.16,2.));
        float focus=.16+.84*pow(.5+.5*cos(a*3.-2.45),2.);
        float beam=(rim*.35+lightFoot*.29+inter*.58)*focus*uPower;
        vec3 light=vec3(1.85,.65,.13)*beam;
        o=vec4(light,1.);
      }`})
  const node=new Node(new Geometry({attributes:{position:{data:new Float32Array(ground(2.7,2.7))}}}),mat)
  node.position[1]=.026;node.order=2
  return {node,foot,power}
}
function teaSurface(lights){
  const radial=72,section=22,cap=10,nrows=section+cap+3,stride=radial+1
  const p=new Float32Array(nrows*stride*3),norm=new Float32Array(p.length),uv=new Float32Array(nrows*stride*2),indices=[]
  const sin=new Float32Array(stride),cos=new Float32Array(stride)
  for(let j=0;j<stride;j++){sin[j]=Math.sin(TAU*j/radial);cos[j]=Math.cos(TAU*j/radial)}
  for(let i=0;i<nrows;i++)for(let j=0;j<stride;j++){
    const k=i*stride+j
    if(i+1<nrows&&j<radial)indices.push(k,k+1,k+stride+1,k,k+stride+1,k+stride)
  }
  const geo=new Geometry({attributes:{position:{data:p,dynamic:true},normal:{data:norm,dynamic:true},uv:{data:uv,size:2,dynamic:true}},index:new Uint16Array(indices)})
  const swirl={value:0},clock={value:0}
  const surf=material({uniforms:{...lights.uniforms,uTeaMoving:swirl,uTeaClock:clock},vertex:`
    in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;
    out vec3 vW;out vec3 vN;out vec2 coords;out float depth;
    void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;coords=uv;vec4 e=viewMatrix*w;depth=-e.z;gl_Position=projectionMatrix*e;}`,
    fragment:`
    ${LIGHTS}
    uniform vec3 cameraPosition;uniform float uTeaMoving;uniform float uTeaClock;
    in vec3 vW;in vec3 vN;in vec2 coords;in float depth;out vec4 o;
    void main(){
      vec3 N=normalize(vN),V=normalize(cameraPosition-vW);
      float top=step(1.001,coords.y),rad=clamp(coords.y-1.01,0.,1.);
      float rip=sin(length(vW.xz-vec2(-.12,.01))*48.-uTeaClock*11.)*exp(-length(vW.xz-vec2(-.12,.01))*3.);
      N=normalize(N+vec3(.065*rip,0.,.035*rip)*top*uTeaMoving);
      vec3 R=reflect(-V,N);
      float edge=pow(1.-abs(dot(N,V)),2.);
      vec3 deep=vec3(.090,.017,.003),trans=vec3(.73,.142,.008);
      vec3 base=mix(deep,trans,.17+.55*edge+.28*(1.-top)*(1.-clamp(coords.y,0.,1.)));
      base=mix(base,mix(vec3(.116,.027,.006),vec3(.60,.245,.041),smoothstep(.68,1.,rad)),top*.85);
      vec3 lit=shade(base,N,vW,V,.16,.04,1.)+base*.35;
      lit+=pow(max(dot(R,normalize(vec3(-.54,.41,.75))),0.),42.)*vec3(1.94,.73,.14);
      lit+=pow(max(dot(R,normalize(vec3(.27,.56,-.78))),0.),65.)*vec3(1.49,1.55,1.26);
      lit+=top*(1.-smoothstep(.008,.026,abs(rad-.95)))*vec3(.37,.19,.047);
      o=vec4(finish(lit,depth),1.);
    }`})
  const node=new Node(geo,surf);node.visible=false
  function fill(profile,amount,leanX,leanZ){
    const bottom=.122,level=bottom+(HEIGHT*.85-bottom)*limit(amount)
    const rr=new Float32Array(nrows),yy=new Float32Array(nrows)
    for(let i=0;i<nrows;i++){
      if(i<=section){
        yy[i]=bottom+(level-bottom)*i/section
        rr[i]=Math.max(.021,radiusAt(profile,yy[i]/HEIGHT)-.048)
      }else{
        const t=(i-section)/(nrows-1-section)
        rr[i]=Math.max(.001,(radiusAt(profile,level/HEIGHT)-.049)*(1-t))
        yy[i]=level-.011+.011*Math.exp(-t*33.)
      }
    }
    for(let i=0;i<nrows;i++){
      const l=Math.max(0,i-1),r=Math.min(nrows-1,i+1),dy=yy[r]-yy[l],dr=rr[r]-rr[l]
      const slope=Math.hypot(dy,dr)||1,height=yy[i]/HEIGHT
      for(let j=0;j<stride;j++) {
        const k=i*stride+j,rad=rr[i],h2=height*height
        p[k*3]=sin[j]*rad+leanX*h2;p[k*3+1]=yy[i];p[k*3+2]=cos[j]*rad+leanZ*h2
        norm[k*3]=sin[j]*dy/slope;norm[k*3+1]=-dr/slope;norm[k*3+2]=cos[j]*dy/slope
        uv[k*2]=j/radial;uv[k*2+1]=i<=section?i/section:1.01+rr[i]/rr[section]
      }
    }
    geo.touch('position');geo.touch('normal');geo.touch('uv')
  }
  return {node,fill,swirl,clock}
}
function teaService(lights) {
  const pivot=new Node()
  const copper=physical(lights,{color:'#b0784a',metalness:.71,roughness:.28,clearcoat:.52,clearcoatRoughness:.15})
  const enamel=physical(lights,{color:'#2e5350',metalness:.51,roughness:.29,clearcoat:.77})
  const wood=standard(lights,{color:'#543a2e',roughness:.36,metalness:.10})
  const body=solid(lathe([[.001,0],[.23,.015],[.37,.09],[.45,.20],[.45,.31],[.398,.42],[.315,.47],[.31,.506],[.001,.506]],64),copper)
  pivot.add(body)
  pivot.add(solid(lathe([[.29,.471],[.37,.485],[.332,.519],[.24,.568],[.093,.593],[.001,.595]],64),enamel))
  pivot.add(solid(lathe([[.035,.589],[.048,.625],[.078,.647],[.065,.677],[.001,.687]],40),wood))
  // A curved, hollow spout is lofted along its centreline; the same endpoint anchors the stream.
  const ridge=[[.27,.18,.118],[.40,.24,.106],[.54,.33,.085],[.65,.46,.059],[.75,.51,.052],[.81,.50,.055]]
  const pos=[],count=20
  function edge(k,j,scale){
    const [x,y,r]=ridge[k],a=ridge[Math.max(0,k-1)],b=ridge[Math.min(ridge.length-1,k+1)]
    const tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1,angle=TAU*j/count
    return [x-ty/l*r*Math.cos(angle)*scale,y+tx/l*r*Math.cos(angle)*scale,Math.sin(angle)*r*scale]
  }
  for(let k=0;k<ridge.length-1;k++)for(let j=0;j<count;j++){
    const a=edge(k,j,1),b=edge(k,j+1,1),c=edge(k+1,j+1,1),d=edge(k+1,j,1)
    pos.push(...a,...b,...c,...a,...c,...d)
  }
  const last=ridge.length-1
  for(let j=0;j<count;j++){
    const a=edge(last,j,1),b=edge(last,j+1,1),c=edge(last,j+1,.76),d=edge(last,j,.76)
    pos.push(...a,...b,...c,...a,...c,...d)
  }
  pivot.add(solid(pos,copper,66))
  const handle=solid(scale(torus(.209,.047,34,8),1,1,.81),wood)
  handle.rotation[0]=Math.PI/2;handle.position=[-.402,.29,0];pivot.add(handle)
  const stream=solid(cylinder(.019,1,18,{top:.026}),
    physical(lights,{color:'#a74216',roughness:.13,metalness:.14,clearcoat:.83,emissive:'#a53c0c',emissiveIntensity:.16}))
  pivot.visible=false;stream.visible=false
  return {pivot,stream}
}

export function createPiece(lights){
  const root=new Node(),spindle=new Node(),wall=turnedSurface(),optics=vesselMaterial(lights)
  const vessel=new Node(wall.geometry,optics.surf), pontil=support(lights),tea=teaSurface(lights),service=teaService(lights),footprint=caustic()
  spindle.add(vessel,tea.node);root.add(footprint.node,pontil,spindle,service.pivot,service.stream)
  let lastProfile=null,lastColor=null,lastLX=0,lastLZ=0,lastFill=-1,lastShapeTime=-10,elapsed=0,pourHold=0
  function update(dt,time,r={}){
    elapsed+=Math.max(0,Math.min(dt,.18))
    const ready=!r.status||r.status==='ready',finished=r.status==='finished'
    const profile=ready?SAMPLE:(r.profile?.length===9?r.profile:SAMPLE)
    const lx=ready?0:limit(Number(r.leanX)||0,-.22,.22),lz=ready?0:limit(Number(r.leanZ)||0,-.22,.22)
    const needsShape=!lastProfile||Math.abs(lx-lastLX)+Math.abs(lz-lastLZ)>.0008||profile.some((v,i)=>Math.abs(v-lastProfile[i])>.0008)
    const redraw=needsShape&&(!lastProfile||finished||elapsed-lastShapeTime>1/35)
    if(redraw) {
      wall.shape(profile,lx,lz)
      lastProfile=Array.from(profile);lastLX=lx;lastLZ=lz;lastShapeTime=elapsed
    }
    spindle.rotation[1]=ready?time*.14:(Number(r.rotation)||0)
    const lift=r.status==='working'?.222:.028
    spindle.position[1]+=(lift-spindle.position[1])*Math.min(1,dt*4.6)
    pontil.position[1]=.249
    pontil.visible=r.status==='working'
    footprint.foot.value=profile[0]||.45
    footprint.power.value=(r.status==='working'?.53:.81)*(finished?.76:1)
    const color=COLORS[r.color]||COLORS.kehribar
    if(color!==lastColor){
      optics.surf.glass.tint=color.tint;optics.tint.value=color.body;optics.thread.value=color.thread;lastColor=color
    }
    optics.heat.value=ready?.10:finished?.06:limit(Number(r.heat)||0)
    optics.working.value=r.reheating?1:0;optics.clock.value=time
    optics.active.value=ready?.35:([.25,.50,.86][r.band]??.5)
    optics.surf.glass.thickness=finished?.48:.69+.06*optics.heat.value
    const amount=finished?limit(Number(r.pour)||0):0
    tea.node.visible=amount>.006;tea.clock.value=time;tea.swirl.value=finished&&amount<.995?1:0
    if(tea.node.visible&&(redraw||Math.abs(lastFill-amount)>.0009)){
      tea.fill(profile,amount,lx,lz);lastFill=amount
    }
    if(!finished){lastFill=-1;pourHold=0}
    // The pot tips over the rim only during the pour; the last drop releases and it rises away.
    const pouring=finished&&amount>.002&&amount<.999
    if(pouring)pourHold=1;else pourHold=Math.max(0,pourHold-Math.min(dt,.15)*2)
    service.pivot.visible=pourHold>.001
    if(service.pivot.visible){
      const tilt=-.74*ease(amount/.07)*ease((1.08-amount)/.12),c=Math.cos(tilt),s=Math.sin(tilt)
      service.pivot.rotation[2]=tilt
      const away=.48*(1-pourHold)
      service.pivot.position=[-.99-away,2.81+away,-.125]
      const tx=service.pivot.position[0]+.81*c-.50*s,ty=service.pivot.position[1]+.81*s+.50*c
      const level=.122+(HEIGHT*.85-.122)*amount
      service.stream.position=[tx,(ty+level)/2,-.125]
      service.stream.scale=[ease(amount/.025)*ease((1-amount)/.035),Math.max(.01,ty-level),1]
    }
    service.stream.visible=pouring
  }
  update(0,0,{status:'ready'})
  function dispose(){
    const visit=(n)=>{n.geometry?.dispose();n.children.forEach(visit)}
    visit(root)
  }
  return {root,update,dispose}
}
