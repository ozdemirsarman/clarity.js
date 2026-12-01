import { Geometry, Node, material } from '@clarity-js/gl'
import { rng } from './mesh.js'
import { optics } from './shader.js'

const quad=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0])
const pieces=8
const threadV=`
in vec3 position,startP,endP;in vec4 strand;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uLook;
out vec2 vUv;out vec4 vStrand;out vec3 vP;
void main(){
 vec3 d=endP-startP;float t=.5+.5*position.y;
 vec3 p=mix(startP,endP,t);
 vec2 ortho=normalize(vec2(-d.y,d.x)+vec2(.0000003,0.));
 float width=.0038+.00125*strand.x+.0010*strand.w;
 p.xy+=ortho*(position.x*width);
 vP=p;vUv=vec2(position.x,t);vStrand=strand;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`
const threadF=`
in vec2 vUv;in vec4 vStrand;in vec3 vP;uniform vec4 uLook,uPulse;out vec4 color;
${optics}
void main(){
 float edge=abs(vUv.x);
 float pulse=exp(-abs(length(vP.xy-uPulse.xy)-uPulse.z*2.85)*11.)*exp(-uPulse.z*1.9)*uPulse.w;
 float scatter=.48+.52*smoothstep(-.72,.85,sin(vP.x*1.7+vP.y*.58+vStrand.y*1.6));
 float center=exp(-edge*edge*3.8);
 vec3 c=mix(vec3(.36,.38,.29),vec3(.93,.80,.48),scatter);
 c=mix(c,vec3(.65,.83,.87),clamp(uLook.x,0.,1.));c=mix(c,vec3(.47,.68,.94),clamp(uLook.x-1.,0.,1.));
 c+=vec3(.9,.70,.35)*pulse;
 float alpha=(.17+.33*scatter+.12*vStrand.x+.11*vStrand.w+.20*pulse)*center;
 color=vec4(c,alpha);
}`
const dewV=`
in vec3 position,centerP;in vec4 pearl;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uLook;out vec2 vUv;out vec4 vPearl;out vec3 vP;
void main(){
 vec3 p=centerP;float r=pearl.x*(.53+.56*uLook.y);
 float presence=smoothstep(pearl.z-.115,pearl.z+.005,uLook.y)*smoothstep(0.,.055,uLook.y);
 p.xy+=position.xy*r*vec2(.98,1.04+.12*pearl.w)*presence;p.y-=r*.20;p.z+=.009;
 vP=centerP;vUv=position.xy;vPearl=pearl;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`
const dewF=`
in vec2 vUv;in vec4 vPearl;in vec3 vP;uniform vec4 uLook,uPulse;uniform sampler2D uWood;out vec4 color;
${optics}
void main(){
 vec2 p=vUv;float rr=dot(p,p);if(rr>1.)discard;
 float z=sqrt(max(.0,1.-rr));vec3 N=vec3(p,z);
 float F=.045+.955*pow(1.-z,3.);
 // The inverted canopy is visible below the equator of every bead; the glint
 // on the upper-left side follows the common light, independent of bead size.
 vec2 envCenter=vec2(.50,.51)+vP.xy/vec2(16.,11.2);
 vec2 bend=p*(.48+.25*z)*vec2(.91,1.);
 vec3 grove=texture(uWood,clamp(envCenter-bend,vec2(.008),vec2(.992))).rgb;
 vec3 mirror=texture(uWood,clamp(envCenter+bend*1.25+vec2(-.11,.13),vec2(.008),vec2(.992))).rgb;
 // Sky enters the lower hemisphere through the top of the water lens.
 float horizon=smoothstep(.0,.46,-p.y+.11*sin(p.x*6.+vP.y*1.5));
 vec3 transmitted=grove*(.86+.62*horizon)+vec3(.012,.017,.014);
 vec3 c=weatherS(mix(transmitted,mirror,F*.79),uLook.x);
 vec3 key=mix(vec3(1.,.78,.47),vec3(.63,.87,1.),clamp(uLook.x*.57,0.,1.));
 float variation=vPearl.y*.12;
 vec3 lamp=normalize(vec3(-.43+variation,.51+variation,.76));
 float sunDot=max(0.,dot(N,lamp));
 float flash=pow(sunDot,24.);
 float glint=pow(sunDot,135.);
 float caustic=exp(-38.*abs(length(p-vec2(.10,-.25))-.66))*smoothstep(.16,.60,-p.y);
 float angle=vP.x*.95+vP.y*1.6+vPearl.y*11.+.29*sin(uLook.z*.32);
 float fire=.5+.5*smoothstep(-.6,.9,cos(angle));
 c+=key*(1.28*flash+3.8*glint+.74*caustic)*fire;
 c+=vec3(1.,.71,.28)*pow(max(0.,dot(N,normalize(vec3(.22,-.58,.78)))),26.)*fire*(1.-clamp(uLook.x,0.,1.))*.60;
 float rimLight=.2+.8*max(0.,dot(normalize(p+vec2(.0001)),normalize(vec2(-.5,.85))));
 c+=key*(F*.56*rimLight);
 float pulse=exp(-abs(length(vP.xy-uPulse.xy)-uPulse.z*2.85)*13.)*exp(-uPulse.z*1.9)*uPulse.w;
 c+=key*(pulse*.68);
 float alpha=(1.-smoothstep(.82,1.,rr))*(.88+.12*F);
 color=vec4(c,alpha);
}`

// Each highlight is attached to the sun-facing surface of its bead. The
// broad optical halo and its bright core taper independently in the lens.
const glintV=`
in vec3 position,centerP;in vec4 pearl;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uLook;
out vec2 vUv;out float vLight;
void main(){
 float wet=smoothstep(pearl.z-.115,pearl.z+.005,uLook.y)*smoothstep(0.,.055,uLook.y);
 float r=pearl.x*(.53+.56*uLook.y)*wet;
 vec3 p=centerP;
 float axis=p.x-.36*p.y-.85;
 float ray=.37+.63*exp(-.66*axis*axis);
 float glancing=.5+.5*cos(p.x*1.13+p.y*1.57+pearl.y*24.+.52*sin(uLook.z*.31+p.y*.17));
 float fire=.08+.92*smoothstep(.32,.92,glancing);
 float bias=smoothstep(.21,.97,pearl.w);
 vLight=ray*fire*(.28+.72*bias)*(.98-.24*min(2.,uLook.x));
 p.xy+=r*vec2(-.39,.38);
 float extent=wet*(.014+r*(1.75+1.12*bias));
 p.xy+=position.xy*extent;p.z+=.021;
 vUv=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`
const glintF=`
in vec2 vUv;in float vLight;uniform vec4 uLook;out vec4 color;
void main(){
 float q=dot(vUv,vUv);if(q>1.)discard;
 float aureole=exp(-8.2*q)*(1.-smoothstep(.55,1.,q));
 float core=exp(-82.*q);
 float spike=(exp(-pow(abs(vUv.x)*52.,1.26)-abs(vUv.y)*10.)+exp(-pow(abs(vUv.y)*52.,1.26)-abs(vUv.x)*10.))*.12;
 vec3 gold=mix(vec3(1.12,.63,.19),vec3(.37,.68,1.),min(1.,.58*uLook.x));
 vec3 white=mix(vec3(1.36,1.14,.80),vec3(.77,1.00,1.37),min(1.,.58*uLook.x));
 vec3 c=(gold*(.79*aureole)+white*(2.6*core+spike))*vLight;
 color=vec4(c,1.);
}`

function instances(count,a,b,shape=quad){
 const geometry=new Geometry({attributes:{position:{data:shape},...a,...b},count:shape.length/3,instances:count})
 geometry.bounds={center:[0,0,0],radius:9}
 return geometry
}
function attr(count,size=3,dynamic=true){return {data:new Float32Array(count*size),size,instanced:true,dynamic}}
export function createThreads(sim,uniforms){
 const edgeCount=sim.edges.length/2,rnd=rng(81331)
 // The pinned vertices are the eight junctions where the capture web gives
 // way to bridge lines. These terminate at bark or at a twig beyond the orb.
 const bridgeEnds=[[-.54,3.83,-.31],[3.98,2.22,-.33],[3.11,-.12,-.10],[2.65,-2.64,-.19],[-.65,-3.26,-.28],[-2.73,-1.44,-.13],[-2.59,1.45,-.32],[-1.67,2.40,-.14]]
 const pinned=[]
 for(let i=0;i<sim.pinned.length;i++)if(sim.pinned[i])pinned.push(i)
 const bridgeCount=Math.min(bridgeEnds.length,pinned.length),instanceCount=edgeCount+bridgeCount
 const strandInfo=new Float32Array(instanceCount*4),rest=sim.restPositions
 const restEnds=new Float32Array(instanceCount*6)
 for(let e=0;e<edgeCount;e++){
   const a=sim.edges[2*e]*3,b=sim.edges[2*e+1]*3
   for(let k=0;k<3;k++){restEnds[e*6+k]=rest[a+k];restEnds[e*6+3+k]=rest[b+k]}
 }
 for(let i=0;i<bridgeCount;i++){
   const id=edgeCount+i,anchor=pinned[i]*3
   restEnds.set(rest.subarray(anchor,anchor+3),6*id)
   restEnds.set(bridgeEnds[i],6*id+3);strandInfo.set([2,.71,.5,.35],4*id)
 }
 const beads=[]
 function moisture(x,y){
   const field=.49+.26*Math.sin(x*1.91+y*1.67+.72*Math.sin(y*1.46))+
     .21*Math.sin(y*3.28-x*.97+.8*Math.cos(x*2.3))+.09*Math.cos(x*4.4+y*2.6)
   const t=Math.min(1,Math.max(0,(field-.23)/.57))
   return t*t*(3-2*t)
 }
 for(let e=0;e<edgeCount;e++){
   const kind=sim.edgeKinds[e],i=sim.edges[e*2]*3,j=sim.edges[2*e+1]*3
   const P=sim.restPositions,len=Math.hypot(P[i]-P[j],P[i+1]-P[j+1],P[i+2]-P[j+2])
   strandInfo.set([kind,rnd(),rnd(),moisture((P[j]+P[i])*.5,(P[j+1]+P[i+1])*.5)],4*e)
   const count=Math.ceil(len*(7.7+4.3*rnd()))
   for(let n=0;n<count;n++){
     const t=(n+.13+.74*rnd())/count
     const humidity=moisture(P[i]+(P[j]-P[i])*t,P[i+1]+(P[j+1]-P[i+1])*t)
     if(rnd()>.057+.92*humidity)continue
     const large=rnd(),radius=.004+.007*rnd()+(.017+.010*humidity)*Math.pow(large,4)+.013*(large>.97)
     beads.push({edge:e,t,radius,threshold:.03+.87*Math.pow(rnd(),1.43),glint:rnd(),weight:rnd()})
   }
 }
 // Isolated capillary drops collect at low spots in the outer capture lines.
 for(const [x,y,r] of [[1.36,.82,.067],[-1.02,-.75,.061],[-1.57,.48,.059],[.73,-1.51,.074],[1.89,-.23,.049]]){
   let best=-1,dist=Infinity
   for(let e=0;e<edgeCount;e++){
     if(sim.edgeKinds[e]!==0)continue
     const i=3*sim.edges[2*e],j=3*sim.edges[2*e+1],p=sim.restPositions
     const dx=.5*(p[i]+p[j])-x,dy=.5*(p[i+1]+p[j+1])-y
     if(dx*dx+dy*dy<dist){dist=dx*dx+dy*dy;best=e}
   }
   if(best>=0)beads.push({edge:best,t:.5,radius:r,threshold:.42,glint:rnd(),weight:.95})
 }
 // Reconstruct smooth capture spirals through the spring junctions. Tangents
 // come from the preceding and following silk segment of the same family.
 const incident=Array.from({length:sim.pinned.length},()=>[])
 for(let e=0;e<edgeCount;e++)for(let side=0;side<2;side++)incident[sim.edges[2*e+side]].push(e)
 const lengths=new Float32Array(instanceCount)
 const sampleCount=pieces+1
 const arches=new Float32Array(instanceCount*sampleCount*3),ownWeight=new Float32Array(instanceCount*sampleCount)
 const waterWeight=new Float32Array(ownWeight.length)
 const strand=attr(instanceCount*pieces,4,false),start=attr(instanceCount*pieces),end=attr(instanceCount*pieces)
 for(let e=0;e<instanceCount;e++){
   const at=e*6,kind=strandInfo[e*4],chord=[0,1,2].map(k=>restEnds[at+3+k]-restEnds[at+k])
   const length=Math.hypot(...chord)
   lengths[e]=length
   const correction=[0,1].map(side=>{
     if(e>=edgeCount)return [0,0,0]
     const node=sim.edges[2*e+side],sign=side===0?-1:1
     let best=.16,other=null
     for(const neighbor of incident[node]){
       if(neighbor===e||sim.edgeKinds[neighbor]!==kind)continue
       const a=sim.edges[2*neighbor],b=sim.edges[2*neighbor+1],ix=3*(a===node?b:a)
       const v=[0,1,2].map(k=>(rest[ix+k]-rest[3*node+k])*sign)
       const l=Math.hypot(...v)||1
       const score=(chord[0]*v[0]+chord[1]*v[1]+chord[2]*v[2])/(length*l||1)
       if(score>best){best=score;other=v.map(n=>n/l)}
     }
     if(!other)return [0,0,0]
     const tangent=chord.map((v,k)=>v/(length||1)+other[k])
     const scale=length/(Math.hypot(...tangent)||1)
     return tangent.map((v,k)=>v*scale-chord[k])
   })
   for(let i=0;i<=pieces;i++){
     const sample=e*sampleCount+i,t=i/pieces,h0=t*(1.-t)*(1.-t),h1=-t*t*(1.-t)
     for(let k=0;k<3;k++)arches[3*sample+k]=h0*correction[0][k]+h1*correction[1][k]
     const slack=kind===0?.019:kind===1?.008:.014
     ownWeight[sample]=Math.sin(Math.PI*t)*length*slack*(.66+.78*strandInfo[4*e+1])
     if(i<pieces)for(let k=0;k<4;k++)strand.data[(e*pieces+i)*4+k]=strandInfo[4*e+k]
   }
 }
 const silk=instances(instanceCount*pieces,{startP:start,endP:end},{strand})
 const line=new Node(silk,material({vertex:threadV,fragment:threadF,uniforms,blend:'alpha',depthWrite:false,cull:'none'}))
 line.name='Live silk threads'
 const centers=attr(beads.length),pearls=attr(beads.length,4,false)
 beads.forEach((bead,i)=>{
   pearls.data.set([bead.radius,bead.glint,bead.threshold,bead.weight],i*4)
   const f=bead.t*pieces,segment=Math.min(pieces-1,Math.floor(f))
   bead.segment=bead.edge*pieces+segment;bead.within=f-segment
   // The Green function of a stretched filament with fixed ends under a
   // point load: displacement is continuous, with a slope change at the bead.
   const stringTension=sim.edgeKinds[bead.edge]===0?1.:.49
   bead.load=lengths[bead.edge]*stringTension*Math.min(.88,7000*bead.radius**3)
 })
 let lastWetness=-1
 function weighWater(wetness){
   if(wetness===lastWetness)return
   lastWetness=wetness
   waterWeight.fill(0)
   for(const bead of beads){
     const threshold=Math.max(0,Math.min(1,(wetness-bead.threshold+.115)/.12))
     const presence=threshold*threshold*(3.-2.*threshold)*Math.min(1,wetness/.055)
     const load=bead.load*((.53+.56*wetness)*presence)**3
     if(load===0)continue
     const offset=bead.edge*sampleCount
     for(let i=1;i<pieces;i++){
       const t=i/pieces
       waterWeight[offset+i]+=load*Math.min(t*(1.-bead.t),bead.t*(1.-t))
     }
   }
 }
 const drops=instances(beads.length,{centerP:centers},{pearl:pearls})
 const wet=new Node(drops,material({vertex:dewV,fragment:dewF,uniforms,blend:'alpha',depthWrite:false,cull:'none'}))
 wet.name='Lenses of water on the thread'
 const glints=new Node(drops,material({vertex:glintV,fragment:glintF,uniforms,blend:'add',depthWrite:false,cull:'none'}))
 glints.name='Points of light the drops scatter';glints.order=2
 const root=new Node();root.add(line);root.add(wet);root.add(glints)
 function update(wetness=.80){
   weighWater(wetness)
   const p=sim.positions,edges=sim.edges
   for(let e=0;e<instanceCount;e++){
     const fixed=e>=edgeCount,at=e*6
     const i=fixed?at:3*edges[e*2],j=fixed?at+3:3*edges[e*2+1]
     const source=fixed?restEnds:p
     const cut=!fixed&&!sim.alive[e]
     const x=cut?-95:source[i],y=cut?-95:source[i+1],z=cut?-95:source[i+2]
     const dx=cut?0:source[j]-x,dy=cut?0:source[j+1]-y,dz=cut?0:source[j+2]-z
     const tension=cut?0:Math.min(1.14,lengths[e]**2/(dx*dx+dy*dy+dz*dz||1))
     let lastX=x,lastY=y,lastZ=z
     for(let k=1;k<=pieces;k++){
       const t=k/pieces,sample=e*sampleCount+k,n=(e*pieces+k-1)*3
       const sag=(ownWeight[sample]+waterWeight[sample])*tension
       const vx=x+t*dx+arches[sample*3]*tension
       const vy=y+t*dy+arches[sample*3+1]*tension-sag
       const vz=z+t*dz+arches[sample*3+2]*tension+.18*sag
       start.data[n]=lastX;start.data[n+1]=lastY;start.data[n+2]=lastZ
       end.data[n]=vx;end.data[n+1]=vy;end.data[n+2]=vz
       lastX=vx;lastY=vy;lastZ=vz
     }
   }
   // Sample the exact tessellated centerline used by the GPU. Changing the
   // humidity, stretching a spring or cutting it keeps each drop attached.
   for(let n=0;n<beads.length;n++){
     const bead=beads[n],base=3*bead.segment
     for(let k=0;k<3;k++)centers.data[3*n+k]=start.data[base+k]+(end.data[base+k]-start.data[base+k])*bead.within
   }
   silk.touch('startP');silk.touch('endP');drops.touch('centerP')
 }
 update()
 return {root,update,dispose(){silk.dispose();drops.dispose()}}
}
