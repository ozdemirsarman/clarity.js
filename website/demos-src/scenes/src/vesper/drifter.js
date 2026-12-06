import { Geometry, Node, loadTexture, material } from '@clarity-js/gl'
import membraneURL from './opal.webp'

const tau = Math.PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = v => { const f = clamp(v, 0, 1); return f*f*(3-2*f) }
const box = value => ({value})

// The disc is one continuous volume. Both skins meet at the lips of the
// pectoral fins. Its centre thickens into a propulsive trunk without a joint.
function skinPoint(u, chord, face) {
  const s = Math.abs(u), lift = Math.sin(Math.PI*chord)
  const x = 1.57*u
  const front = .675 - .10*s - .53*s**1.49 - .49*s**3
  const scallop = .039*Math.sin(34*s+1.12)*Math.sin(Math.PI*s)**1.7
  const back = -.97 + .47*s - .08*Math.sin(1.49*Math.PI*s)**2 + .30*Math.sin(Math.PI*s)**1.55 + scallop*.69
  const middle = (front+back)*.5, half = (front-back)*.5*(1-ease((s-.785)/.215))
  const z = middle + half*(1-2*chord)
  const body = Math.exp(-((s/.184)**2.04))
  const crest = .058*(1-s)*Math.sin(Math.PI*(.91*chord+.055))
  const muscle = (.039*(1-s*s) + .149*body)*Math.pow(Math.max(0,lift),.68)
  return [x, crest+face*muscle + .035*s*s - .043*s*chord, z]
}

function rayGeometry() {
  const xyz=[], attributes=[], index=[]
  const vert=(p,u,v,kind,side=1)=>{xyz.push(...p);attributes.push(u,v,kind,side);return xyz.length/3-1}
  const patch=(cols,rows,at,reverse=false)=>{
    const start=xyz.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      at(i/cols,j/rows)
      if(i&&j){
        const d=start+j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1
        if(reverse)index.push(a,d,b,a,c,d);else index.push(a,b,d,a,d,c)
      }
    }
  }
  for(const face of [1,-1])patch(96,36,(col,v)=>{
    const u=2*col-1
    vert(skinPoint(u,v,face),u,v,0,face)
  },face<0)

  // Tubes use an orthogonal ring frame, including around the curled tips.
  function tube(curve,radius,kind,side,segments,slices,flatten=1) {
    patch(slices,segments,(a,v)=>{
      const p=curve(v),prev=curve(Math.max(0,v-.001)),next=curve(Math.min(1,v+.001))
      let dx=next[0]-prev[0],dy=next[1]-prev[1],dz=next[2]-prev[2]
      const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l
      const horiz=Math.hypot(dx,dz)||1,nx=dz/horiz,nz=-dx/horiz
      const bx=dy*nz,by=dz*nx-dx*nz,bz=-dy*nx,r=radius(v),co=Math.cos(tau*a)*r,si=Math.sin(tau*a)*r*flatten
      vert([p[0]+co*nx+si*bx,p[1]+si*by,p[2]+co*nz+si*bz],a,v,kind,side)
    })
  }

  // Pair of sensory lobes, branchial slits and swept dorsal fins.
  for(const side of [-1,1]) {
    tube(v=>[side*(.142+.148*Math.sin(v*2.80)),.014+.088*v+.102*v**2+.019*Math.sin(v*4),.525+.291*Math.sin(v*2.45)],
      v=>.065*(1-v)**.74+.0005,1,side,36,12,.59)
    for(let j=0;j<5;j++)tube(v=>{
      const u=side*(.095+.104*v),c=.36+j*.055-.09*v*v
      const p=skinPoint(u,c,-1);p[1]-=.002;return p
    },v=>.009*(Math.sin(Math.PI*v)**.65+.04),6,side,20,6,.62)
    tube(v=>[side*(.044+.042*v+.14*v*v+.049*Math.sin(4.3*v)),.027-.051*v+.12*v*v,-.58-1.49*v-.17*v*v],
      v=>.044*(1-v)**.79+.0014,3,side,66,10,.72)
    patch(22,8,(v,w)=>{
      const h=Math.sin(Math.PI*v)**1.35*w*(1-w*.48)
      vert([side*(.034+.047*w+.055*v),.113-.125*v+h*.28,-.26-.54*v],v,w,5,side)
    })
  }
  const mouth=v=>[(v-.5)*.28,-.004-.021*Math.sin(Math.PI*v),.669+.020*Math.cos((v-.5)*Math.PI)]
  tube(mouth,v=>.0095*(.12+Math.sin(Math.PI*v)),6,1,22,7,.6)

  function eye(side) {
    const point=skinPoint(.117*side,.16,1)
    const center=[point[0]+.008*side,point[1]+.012,point[2]+.024]
    patch(25,14,(u,v)=>{
      const a=tau*u,b=Math.PI*v,sv=Math.sin(b),dx=Math.cos(a)*sv,dy=Math.cos(b),dz=Math.sin(a)*sv
      vert([center[0]+.061*dx,center[1]+.048*dy,center[2]+.058*dz],dx*side,dy,2,dz)
    })
  }
  eye(-1);eye(1)
  const g=new Geometry({attributes:{position:{data:new Float32Array(xyz)},detail:{size:4,data:new Float32Array(attributes)}},index:new Uint16Array(index)})
  g.bounds={center:[0,0,-.45],radius:2.4}
  return g
}

const rayVertex = `
in vec3 position;
in vec4 detail;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 current;
uniform float mirror;
uniform vec3 cameraPosition;
out vec3 vWorld,vLocal;
out vec4 vSkin;
void main(){
 vec3 p=position;
 float t=current.x,s=abs(p.x)*.637;
 float flap=t*2.20+.49*sin(t*.67)+current.z*.71;
 float span=pow(s,1.32);
 float side=sign(p.x);
 float chord=mix(detail.y,.48,smoothstep(.79,1.,s));
 float wave=sin(flap-2.11*s+side*.085-1.35*chord);
 float second=sin(flap*.5-2.3*s+1.68*chord);
 if(detail.z<.5){
   float fold=.18+.35*wave+.11*second;
   p.y+=span*fold+span*.27*current.z+.085*s*chord*sin(flap-3.3*s-2.31*chord);
   p.z+=.105*span*sin(flap-3.33*s-2.09*chord);
   p.x*=1.-.063*span*(1.-wave)*.5;
 }else if(detail.z>2.5&&detail.z<3.5){
   float u=chord;
   p.x+=u*u*(.29*sin(t*1.57-5.8*u+.43*detail.w)+.147*detail.w*sin(t*.81-5.5*u));
   p.y+=u*u*(.19*sin(t*1.74-4.56*u+.59*detail.w)+.14*detail.w)+.10*u*current.z;
   if(detail.w>0.){p.z+=.39*u*u*(1.-current.z);p.x+=.16*u*u*(1.-current.z);}
 }else if(detail.z>.5&&detail.z<1.5){
   p.x+=detail.w*.012*chord*sin(t*2.4+.8*detail.w);
   p.y+=.012*chord*cos(t*2.3);
 }
 vec4 w=modelMatrix*vec4(p,1.);
 if(detail.z>2.5&&detail.z<3.5){
   // The filament drags through the water after the trunk has turned. Solve its
   // elevation in world space to retain buoyancy as the body banks over it.
   float signY=1.-2.*mirror;
   float centre=(modelMatrix*vec4(0.,0.,0.,1.)).y;
   float bath=(detail.w>0.?.55:.21)*detail.y*(1.-current.z);
   float freeEnd=centre+signY*(.035+.082*sin(t*1.3-detail.y*4.+detail.w*.65)-bath-.96*current.z*detail.y);
   w.y=mix(w.y,freeEnd,smoothstep(.05,.96,detail.y)*.90);
 }
 vWorld=w.xyz;vLocal=position;vSkin=detail;
 if(mirror>.5){w.x+=.021*sin(w.z*15.+w.x*5.-t*1.7)+.014*sin(w.z*37.+t*1.2);}
 vec4 clip=projectionMatrix*viewMatrix*w;
 if(mirror>.5||w.y<-.018){
   // The terrain plate reconstructs very shallow water. Depth-test against the
   // real shore along the eye ray while retaining the ray's refracted image.
   float inset=mirror>.5?.022:.035+.020*clamp(-w.y,0.,1.);
   float k=(cameraPosition.y+inset)/max(.01,cameraPosition.y-w.y);
   vec3 hit=mix(cameraPosition,w.xyz,k);
   vec4 surface=projectionMatrix*viewMatrix*vec4(hit,1.);
   clip.z=surface.z*clip.w/surface.w;
 }
 gl_Position=clip;
}`

const rayFragment = `
in vec3 vWorld,vLocal;
in vec4 vSkin;
uniform vec4 current;
uniform vec3 cameraPosition;
uniform float mirror;
uniform sampler2D opal;
out vec4 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.73,291.35)))*15374.324);}
void main(){
 float t=current.x,call=current.y,reveal=current.z,lum=current.w;
 float kind=vSkin.z,s=abs(vSkin.x),v=vSkin.y,side=vSkin.w;
 vec3 V=normalize(cameraPosition-vWorld);
 vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(-.42,.81,.37)),H=normalize(L+V);
 float fres=pow(1.-max(0.,dot(N,V)),2.1);
 float key=max(0.,dot(N,L)),gloss=pow(max(0.,dot(N,H)),38.);
 vec3 col=vec3(.1,.3,.34);
 float a=1.;
 if(kind<.5){
   float wave0=sin(s*12.4-v*6.3+sin(v*9.+s*4.)*.54);
   float irid=.5+.5*sin(s*7.5+v*2.19+N.x*3.4+fres*2.1+.38*wave0);
   vec3 lapis=vec3(.028,.102,.174),teal=vec3(.064,.32,.36),violet=vec3(.279,.222,.453);
   col=mix(lapis,mix(teal,violet,irid),.30+.63*key);
   // An original dorsal pigment atlas follows the chord of the moving fin.
   vec2 coord=vec2(.04+.87*s+.029*sin(v*3.3)*v,.05+.87*v+.035*sin(s*5.8));
   coord+=sign(vSkin.x)*.015*vec2(sin(5.*v),cos(3.*s));
   vec3 film=texture(opal,coord).rgb;
   float pigment=dot(film,vec3(.24,.65,.11)), light=.54+.6*key;
   vec3 dyed=film*vec3(.89,1.11,1.13)*light;
   col=mix(col,dyed,.76)+max(0.,pigment-.32)*vec3(.04,.17,.18);
   // Tendons fan backwards from each shoulder. Finer rays branch between them;
   // their depth under the epidermis changes the local light transmission.
   float q=(s+.09*v+.039*sin(v*3.7+s*3.)+.071*v*v*(1.-s))*22.5;
   float ribD=abs(fract(q+.5)-.5);
   float ribs=exp(-ribD*22.)*smoothstep(.042,.22,v)*smoothstep(.07,.26,s);
   float ribPhase=q*2.+v*.941+.27*sin(v*8.+s*8.);
   float rays=exp(-abs(fract(ribPhase+.5)-.5)*24.)*smoothstep(.27,.87,v);
   float scute=(.5+.5*cos((s*98.+v*2.)*6.283))*(.5+.5*cos((v*38.+s*3.)*6.283));
   float pores=hash(floor(vec2(s*438.,v*203.)))-.5;
   float etched=ribs+ .30*rays;
   col*=.93+.036*scute+pores*.067-etched*.16;
   col+=etched*mix(vec3(.044,.111,.097),vec3(.076,.169,.19),irid);
   float pulse=exp(-pow((v+s*.67-fract(t*.24)*1.86+.17)*5.8,2.));
   float scallop=.011*sin(s*31.)+.007*sin(s*82.);
   float trim=exp(-pow((v-.909-scallop)*54.,2.))*smoothstep(.19,.33,s);
   float leading=exp(-pow((v-.023)*62.,2.))*.40+exp(-pow((v-.087-.026*sin(s*13.))*54.,2.))*.16;
   float dusk=1.-smoothstep(.005,.36,s);
   col*=1.-.26*dusk;
   col+=trim*vec3(.25,.32,.36)*(.45+.60*pulse+.28*call);
   col+=leading*mix(vec3(.31,.24,.105),vec3(.14,.33,.39),s)*(.38+.79*key);
   // Three constellations of irregular photophores; low-tide marks run along
   // the margin, with a sparser, blue-green population across the shoulder.
   float arc=.55+.155*sin(s*5.25+.36)-.12*s+.035*sin(s*18.);
   vec2 cells=vec2(s*15.5,(v-arc)*16.);
   vec2 id=floor(cells+.5),vcell=fract(cells+.5)-.5;
   float seed=hash(id+vec2(14.2,7.2));
   vcell-=vec2(.10*sin(seed*71.3),.19*cos(seed*43.1));
   vcell.x*=.85;vcell.y*=1.22;
   float radius=(.068+.133*seed)*clamp(1.-abs(id.y)*.13,.25,1.);
   float keep=step(.56,seed)+step(abs(id.y),.1);
   float dots=(1.-smoothstep(radius,radius+.070,length(vcell)))*min(1.,keep)*smoothstep(.11,.25,s)*smoothstep(.02,.16,v)*(1.-smoothstep(.89,.99,v));
   float halo=exp(-dot(vcell,vcell)/(.012+radius*.10))*min(1.,keep)*smoothstep(.19,.34,s)*smoothstep(.14,.31,v)*(1.-smoothstep(.77,.98,v))*.12;
   vec3 fire=mix(vec3(.16,.85,.70),vec3(.93,.67,.39),smoothstep(.68,.93,seed));
   col+=(dots+halo)*fire*(.26+.62*pulse+.69*call+.18*reveal);
   // A broken lunar ocellus sits amongst the real opalescent skin grains.
   vec2 oval=(vec2(s,v)-vec2(.55,.60))*vec2(7.7,12.6);
   oval.y+=.44*oval.x+.19*oval.x*oval.x;
   float ringR=length(oval)+.040*sin(oval.x*8.+oval.y*3.);
   float ring=exp(-pow((ringR-.95)*8.4,2.))*.47+exp(-pow((ringR-1.19)*14.,2.))*.22;
   float crescent=clamp(.47-.48*oval.y+.14*sin(oval.x*4.),.03,1.);
   col+=ring*crescent*mix(vec3(.07,.29,.29),vec3(.48,.29,.13),.39+.4*irid)*(.52+.59*call+.47*pulse);
   col+=exp(-dot(oval,oval)*11.)*vec3(.25,.75,.68)*(.36+.62*call);
   // Raised dorsal crest; pigments along the trunk taper smoothly into the tail.
   float ridge=exp(-s*s*630.)*sin(v*3.14);
   float chevrons=exp(-pow(sin(v*23.+s*28.)*5.,2.))*exp(-pow((s-.13)*6.9,2.));
   col+=ridge*vec3(.14,.37,.34)*(.61+.22*cos(t*1.31-v*17.))+.066*chevrons*vec3(1.,.82,.63);
   float thin=smoothstep(.43,.96,s)*smoothstep(.33,.92,v);
   col+=thin*mix(vec3(.05,.12,.21),vec3(.20,.115,.27),fres);
   if(side<0.)col=col*vec3(.49,.62,.72)+vec3(.007,.021,.029);
   a=1.-.27*thin;
 }else if(kind<1.5){
   float fold=.5+.5*cos(vSkin.x*18.85);
   col=mix(vec3(.038,.095,.125),vec3(.36,.58,.50),.11+.82*fold*fold)+vec3(.25,.132,.037)*v*v;
 }else if(kind<2.5){
   vec3 d=normalize(vec3(vSkin.x,vSkin.y,vSkin.w));
   float dist=length((d-vec3(.38,.75,.53)).xz);
   float ring=1.-smoothstep(.04,.20,abs(dist-.46));
   col=mix(vec3(.006,.016,.025),vec3(1.,.69,.30),ring);
   float glint=exp(-dot(d-vec3(.20,.91,.37),d-vec3(.20,.91,.37))*13.);
   col+=glint*vec3(.67,.97,1.)+vec3(.016,.07,.085)*pow(max(d.y,0.),3.);
   float catchlight=pow(max(0.,dot(N,H)),92.);
   col+=vec3(.92,.99,.96)*catchlight;
 }else if(kind<3.5){
   float pearl=pow(.5+.5*cos(v*75.-t*2.2+side),12.);
   col=mix(vec3(.11,.26,.32),vec3(.30,.73,.68),v)+vec3(.42,.29,.15)*pearl*(.42+.61*reveal);
 }else if(kind<5.5){
   float ray=.5+.5*cos(vSkin.x*43.);
   col=mix(vec3(.054,.15,.19),vec3(.24,.55,.53),ray*.26+vSkin.y*.48);
 }else{ col=vec3(.016,.057,.088); }
 col*=.75+.31*key;
 col+=gloss*vec3(.23,.27,.25)+fres*vec3(.05,.094,.13);
 col*=.90+.20*lum;
 if(mirror<.5){
   float bath=1.-exp(-max(0.,-vWorld.y-.025)*1.86);
   col=mix(col,vec3(.021,.081,.101),bath*.63);
   a*=1.-.39*bath;
 }
 if(mirror>.5){
   float y=-vWorld.y;if(y<.04)discard;
   float ripple=.43+.23*sin(vWorld.z*28.+vWorld.x*3.-t*1.9)+.13*sin(vWorld.z*63.+t*2.);
   col=mix(col,col*vec3(.41,.63,.87),.67);
   a*=clamp(ripple*smoothstep(.04,.43,y)*(.18+.47*reveal),0.,.55);
 }
 pixel=vec4(col,a);
}`

// During a call the wing edge sheds charged water beads. They leave the skin
// in a hanging arc, then fall back under gravity. Hard centres and diffuse
// outer skirts keep each droplet small at rest and luminous in the breach.
function makeDroplets(current,emission){
  let randomState=73019
  const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296}
  const count=128,seed=Float32Array.from({length:count*4},random)
  const geometry=new Geometry({instances:count,attributes:{
    position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,instanced:true,data:seed}
  }})
  const vertex=`
    in vec3 position;
    in vec4 seed;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    uniform vec4 current;uniform float emission;
    out vec2 vCut;
    out float life,hot;
    out vec3 tint;
    void main(){
      float t=current.x,call=current.y,rise=current.z;
      float u=fract(t*(.37+.24*seed.w)+seed.z),side=seed.y<.5?-1.:1.;
      float span=.17+.83*seed.x;
      float beat=t*2.20+.49*sin(t*.67)+rise*.71;
      float angle=beat-2.11*span-1.35*.67+side*.085;
      vec3 edge=vec3(side*1.53*span,.025+pow(span,1.32)*(.18+.35*sin(angle)+rise*.25),-.46-.11*span);
      edge.x+=side*u*(.13+.53*seed.z)*(.51+.85*rise);
      edge.z-=u*(.30+.80*seed.y);
      vec3 w=(modelMatrix*vec4(edge,1.)).xyz;
      w.x+=u*.18*sin(t*.90+seed.z*13.);
      w.y+=(.20+.88*rise)*sin(3.14159*u)*(.23+.87*seed.w)-u*u*(.29+.67*rise);
      vec4 eye=viewMatrix*vec4(w,1.);
      float size=(.010+.034*seed.y*seed.y)*(.79+.36*rise)*(.45+.55*sin(3.14159*u));
      eye.xy+=position.xy*size;
      gl_Position=projectionMatrix*eye;vCut=position.xy;
      life=smoothstep(.02,.18,u)*(1.-smoothstep(.55,1.,u))*
          emission*(.19*call+.61*rise)*(.30+.70*seed.z);
      hot=.47+.53*pow(.5+.5*sin(t*(1.45+2.*seed.y)+seed.z*28.),2.);
      tint=mix(vec3(.25,.88,.90),vec3(.82,.55,1.),seed.y);
      if(seed.w>.81)tint=mix(tint,vec3(1.,.83,.53),.8);
    }`
  const fragment=`
    in vec2 vCut;in float life,hot;in vec3 tint;out vec4 pixel;
    void main(){float r=dot(vCut,vCut);if(r>1.)discard;
      float core=exp(-r*17.),halo=exp(-r*3.9);
      float glow=(core+.26*halo)*(1.-smoothstep(.71,1.,r))*life*hot;
      pixel=vec4(tint*glow,glow);}
    `
  const node=new Node(geometry,material({vertex,fragment,uniforms:{current,emission},blend:'add',depthWrite:false,cull:'none'}))
  node.name='Vesper ray · phosphorescent wake';node.cull=false;node.order=16
  return node
}

export function createDrifter() {
  const root=new Node(),body=new Node(),waterMirror=new Node(),reflection=new Node()
  const geometry=rayGeometry(),swim=box([0,0,0,.39]),opal=box(null)
  let closed=false
  const ready=loadTexture(membraneURL,{srgb:false,wrap:'clamp',anisotropy:4}).then(tex=>{
    if(closed){tex.dispose();tex.data?.close?.()}else opal.value=tex
  })
  const coat=(mirror)=>material({vertex:rayVertex,fragment:rayFragment,uniforms:{current:swim,mirror:box(mirror),opal},blend:'alpha',cull:'none',depthWrite:!mirror})
  const animal=new Node(geometry,coat(0)),image=new Node(geometry,coat(1))
  animal.order=13;image.order=10;animal.cull=false;image.cull=false
  animal.name='Vesper ray · opaline membrane';image.name='Vesper ray · reflected light'
  body.name='Vesper ray';body.add(animal);reflection.add(image);waterMirror.add(reflection);waterMirror.scale=[1,-1,1]
  const emission=box(0),droplets=makeDroplets(swim,emission);body.add(droplets)
  root.add(waterMirror,body)
  const position=[0,0,0],attitude=[0,0,0]
  body.position=reflection.position=position;body.rotation=reflection.rotation=attitude
  function update(t,state={}){
    const rise=clamp(state.breach||0,0,1),intensity=clamp(state.signal||0,0,1),arr=state.arrival??-1
    const turn=arr>=0?ease((arr-1.5)/6.7):0
    const arc=Math.sin(Math.PI*turn),drift=t*.37,walk=.52*Math.sin(drift)+.13*Math.sin(.73*drift+.34)
    position[0]=-.44+walk+rise*(-.72+1.23*turn+.12*Math.sin(t*.77))
    position[1]=-.102+.039*Math.sin(t*.84)+rise*(1.18+.18*arc)
    position[2]=.61+.47*Math.cos(drift)+.22*Math.sin(.66*drift)+rise*(.13+.48*arc)
    // Nose tucked downward while gliding, then the back, face and articulated
    // pectoral lobes move into the light as the animal turns at the crest.
    const liftOff=1-ease((arr-1.35)/2.1),landing=ease((arr-6.6)/2.3)
    attitude[0]=.34+.20*Math.cos(drift-.45)+rise*(-.98*liftOff+.13*arc+.36*landing)
    attitude[1]=.49+.20*Math.sin(t*.8)+rise*(-.59+.71*turn)
    attitude[2]=-.17+.16*Math.cos(drift+.66)+rise*.62*Math.sin(2.6*turn+.30)
    // At the waterline turn one shoulder toward the bank and lift the rostrum.
    // The near eye catches the watch-lantern; the two tails trail sideways.
    attitude[0]-=(.30+.038*Math.cos(drift))*(1-rise)
    attitude[1]+=.27*(1-rise)
    attitude[2]-=.32*(1-rise)
    const size=.93-.13*(1-ease(((state.aspect??1.78)-.47)/.53))
    body.scale=reflection.scale=[size,size,size]
    const light=.38+.22*(1+Math.sin(t*1.3))*.5+rise*.31+intensity*.11
    swim.value=[t,intensity,rise,light]
    emission.value=ease((arr-2.4)/1.15)*(1-ease((arr-6.7)/1.2));droplets.visible=emission.value>.005
    waterMirror.visible=rise>.04
    return {p:position,intensity:light}
  }
  update(0)
  return {root,ready,update,dispose(){closed=true;geometry.dispose();droplets.geometry.dispose();opal.value?.dispose();opal.value?.data?.close?.()}}
}
