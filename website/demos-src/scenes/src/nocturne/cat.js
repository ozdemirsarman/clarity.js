import { Node, material } from '@clarity-js/gl'
import { createRig } from './felineRig.js'
import { FelineMesh,sculptBody,sculptFace,sculptTail,luminousDust,sculptCurrents } from './felineSculpt.js'

const vertex=`
in vec3 position,normal;
in vec2 uv;in float part;in vec4 jointIds,weights;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform sampler2D uFelineJoints;
out vec3 vWorld,vNorm,vRest;
out vec2 vUv;out float vPart;
mat4 jointAt(float id){
 int j=int(id+.5);
 return mat4(texelFetch(uFelineJoints,ivec2(0,j),0),texelFetch(uFelineJoints,ivec2(1,j),0),
  texelFetch(uFelineJoints,ivec2(2,j),0),texelFetch(uFelineJoints,ivec2(3,j),0));
}
void main(){
 mat4 bones=jointAt(jointIds.x)*weights.x;
 if(weights.y>.0)bones+=jointAt(jointIds.y)*weights.y;
 if(weights.z>.0)bones+=jointAt(jointIds.z)*weights.z;
 mat4 world=modelMatrix*bones;vec4 w=world*vec4(position,1.);
 vWorld=w.xyz;vNorm=normalize(mat3(world)*normal);vRest=position;vPart=part;vUv=uv;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const emissionSites=`
float sites(vec3 p) {
 float z=abs(p.z);
 vec3 ruff=vec3((p.x-.470)/.103,(p.y-.500)/.073,(z-.092)/.099);
 vec3 jaw=vec3((p.x-.888)/.113,(p.y-.966)/.045,(z-.140)/.070);
 vec3 brow=vec3((p.x-.862)/.087,(p.y-1.146)/.039,(z-.162)/.068);
 vec3 shoulder=vec3((p.x-.426)/.151,(p.y-.864)/.122,(z-.176)/.084);
 vec3 toe=vec3((p.x-(p.x>0.?.568:-.529))/.083,(p.y-.075)/.051,(z-.174)/.064);
 float one=1.5*exp(-dot(ruff,ruff))+.57*exp(-dot(jaw,jaw))+.43*exp(-dot(brow,brow));
 float two=.86*exp(-dot(shoulder,shoulder))+1.09*exp(-dot(toe,toe));
 return one+two;
}`
const fragment=`
in vec3 vWorld,vNorm,vRest;in float vPart;in vec2 vUv;
uniform vec3 cameraPosition,uPhosphor,uIris;
uniform vec4 uFeline;
out vec4 pixel;
${emissionSites}
float hashF(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noiseF(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hashF(i),hashF(i+vec2(1,0)),f.x),mix(hashF(i+vec2(0,1)),hashF(i+1.),f.x),f.y);
}
// Successive bright lengths of each curved filament have unique dropouts.
// Sampling in bind coordinates keeps the coat attached to the skin and paws.
vec2 filament(vec2 uv,float seed){
 float row=floor(uv.y);
 float lane=fract(uv.y)-.5;
 float line=exp(-21.*lane*lane)*smoothstep(.38,.84,noiseF(vec2(uv.x*.74,row+seed)));
 float xx=uv.x+hashF(vec2(row,seed));
 vec2 tile=vec2(floor(xx),row);
 float grit=hashF(tile+seed);
 vec2 delta=vec2((fract(xx)-(.28+.42*hashF(tile+27.)))*1.8,lane*1.65);
 float fleck=exp(-14.*dot(delta,delta))*smoothstep(.25,.95,grit);
 return vec2(line,fleck);
}
void main(){
 vec3 P=vRest,N=normalize(vNorm),V=normalize(cameraPosition-vWorld);
 float edge=1.-abs(dot(N,V));float rim=pow(edge,2.45);
 vec3 key=normalize(vec3(.52,.80,.48)),back=normalize(vec3(-.70,.5,-.47));
 float keyLight=.5+.5*dot(N,key),fill=max(0.,dot(N,back));
 float t=uFeline.x,charge=uFeline.y;
 vec3 crest=mix(uPhosphor,vec3(.92,1.,.92),.30);
 vec3 c=vec3(0.);
 if(vPart<1.5){
  float leg=(1.-smoothstep(.40,.72,P.y))*(1.-smoothstep(.70,.89,P.x));
  float face=smoothstep(.52,.78,P.x)*smoothstep(.80,.98,P.y);
  float wx=P.x+.045*sin(4.1*P.x+8.*P.y)+.027*sin(8.4*P.z+3.5*P.x);
  float wz=abs(P.z),surfaceV=P.y+.32*wz+.045*sin(wx*6.+wz*4.);
  vec2 grainUV=vec2(wx*88.+2.*sin(surfaceV*23.),surfaceV*118.+4.8*sin(wx*5.8+.37*sin(11.*surfaceV)));
  vec2 legUV=vec2(P.y*90.,(P.x+.62*wz)*103.+2.3*sin(P.y*11.));
  grainUV=mix(grainUV,legUV,leg);
  vec2 cheek=vec2((P.x-1.02)*84.,(P.y-.998)*97.);
  float cheekArc=length(vec2((P.x-.995)*.74,P.y-1.001)+vec2(0.,(wz-.135)*.32));
  vec2 headUV=vec2(cheek.x+4.8*cheek.y*.05,cheekArc*117.+.9*sin(wz*17.));
  grainUV=mix(grainUV,headUV,face);
  if(vPart>.5)grainUV=vec2(vUv.y*77.,vUv.x*47.+2.4*sin(vUv.y*9.+vUv.x*6.28));
  vec2 silk=filament(grainUV,4.7);
  float w=sin(26.*P.x+4.8*sin(4.6*P.y+7.4*wz)+1.1*sin(10.*P.x-5.*P.y));
  float stripe=smoothstep(.04,.89,w)*smoothstep(.46,.74,P.y)*(1.-face);
  float faceMark=smoothstep(.03,.93,sin((P.y+.22*wz)*71.+3.2*sin(14.*(P.x-.84))))*face;
  float seal=.44+.43*keyLight+.11*fill+.10*noiseF(P.xy*13.+P.z*6.);
  float trace=.004+.025*rim+.014*keyLight*keyLight;
  float breakup=noiseF(P.xy*7.5+vec2(wz*8.1,P.x*2.5));
  float core=(.0018+.014*silk.x+.18*silk.y)*seal*(.29+.99*breakup)*(.96-.75*stripe-.34*faceMark);
  float wave=.50+.50*cos(6.3*P.x-1.55*t+4.03*P.y+2.8*wz);
  float energy=core*(.68+.32*wave+.59*charge)+rim*(.078+.28*silk.x+1.0*silk.y);
  float lace=pow(edge,5.8)*(.03+.44*silk.x+.90*silk.y)*(.45+.85*breakup);
  float flow=P.x*12.2+3.3*P.y+2.6*sin(4.7*P.y+4.3*wz)+.48*sin(P.x*8.2);
  float capillary=exp(-15.*abs(sin(flow)))*smoothstep(.38,.85,breakup)*smoothstep(.50,.85,P.y)*(1.-face);
  energy+=capillary*(.09+.12*rim);
  float pad=exp(-dot(vec3((P.x-.992)/.071,(P.y-1.006)/.068,(wz-.075)/.072),vec3((P.x-.992)/.071,(P.y-1.006)/.068,(wz-.075)/.072)));
  energy+=pad*(.038+.37*silk.y);
  float impulse=exp(-12.*abs(sin(1.17*t-2.0*P.x-.7*P.y)))*charge;
  energy+=impulse*(.021+.19*silk.y+.058*rim);
  c=uPhosphor*(trace*.22+energy*1.08)+crest*(lace+.019*pow(keyLight,4.)*silk.y);
  // Light concentrates at the ruff and in the struck toe pads before
  // threading up the foreleg. The contour remains visible between surges.
  float pawLight=exp(-max(0.,P.y-.066)*24.)*(1.-smoothstep(.080,.16,abs(wz-.174)));
  float ruff=exp(-dot(vec3((P.x-.493)/.206,(P.y-.68)/.137,(wz-.068)/.155),vec3((P.x-.493)/.206,(P.y-.68)/.137,(wz-.068)/.155)));
  float scap=exp(-dot(vec2((P.x-.264)/.31,(P.y-.89)/.116),vec2((P.x-.264)/.31,(P.y-.89)/.116)))*smoothstep(.062,.17,wz);
  float brine=(.43+.38*breakup+.25*wave)*(.66+.80*rim+1.2*silk.y);
  float reservoirs=(.16*pawLight+.060*ruff+.041*scap)*brine*(.52+.67*charge);
  float sitesLight=sites(P)*(.23+.78*silk.y+.35*silk.x)*(.75+.35*charge);
  c+=uPhosphor*sitesLight+.35*crest*sitesLight*(.3+.7*silk.y);
  c+=uPhosphor*reservoirs+crest*(reservoirs*.74*silk.x+.085*rim*seal);
  c+=vec3(.001,.005,.004)*(.6+keyLight);
 }else if(vPart<2.5){
  float u=vUv.x,y=vUv.y;
  float edgeEar=pow(abs(u),5.)+.46*pow(y,4.);
  float tufts=pow(max(0.,cos(82.*u+.9*sin((y+.15*abs(u))*19.)+8.*y)),15.);
  float pulse=noiseF(vec2(u*38.,y*23.));
  c=uPhosphor*(.024+.69*edgeEar+.22*tufts*pulse+.082*rim)+uIris*.048*(1.-abs(u))*sin(y*3.14);
 }else if(vPart<3.5){
  vec2 q=vUv;float irisR=length(vec2(q.x*1.32,q.y*.79));
  float iris=smoothstep(.04,.34,irisR)*(1.-smoothstep(.55,.86,irisR));
  float spokes=.55+.45*sin(atan(q.y*.53,q.x)*78.+1.8*sin(irisR*27.));
  float pupil=1.-smoothstep(.089,.142,abs(q.x+.055*q.y)/(.20+.80*sqrt(max(0.,1.-q.y*q.y))));
  float limbus=1.-smoothstep(.68,.94,abs(q.x));
  float perimeter=exp(-pow((irisR-.71)/.047,2.));
  float caustic=exp(-pow((irisR-.69)/.042,2.))*(.13+.52*smoothstep(-.4,.65,-q.y+.18*q.x));
  c=uPhosphor*(.0018+(.006+.031*pow(spokes,3.))*iris+caustic)*limbus;
  float slitEdge=exp(-pow((abs(q.x+.055*q.y)-(.045+.040*sqrt(max(0.,1.-q.y*q.y))))/.028,2.))*(1.-smoothstep(.52,.91,abs(q.y)));
  c=mix(c,vec3(.0003,.001,.001),pupil)+uPhosphor*.26*slitEdge;
  float spark=exp(-330.*dot(q-vec2(-.28,.43),q-vec2(-.28,.43)))+.24*exp(-420.*dot(q-vec2(.15,-.50),q-vec2(.15,-.50)));
  c+=mix(uPhosphor,vec3(.83,1.60,.99),.46)*spark*.81;
 }else if(vPart<4.5){c=uPhosphor*.015+crest*.036*rim;}
 else if(vPart<5.5){c=mix(uPhosphor,crest,.24)*(.61+.36*(1.-vUv.y))*(.55+.32*keyLight)*(1.-(vPart-5.)*1.34);}
 else if(vPart<6.5){c=uPhosphor*.019;}
 else if(vPart<7.5){c=crest*(.17+.23*rim);}
 else if(vPart<8.7){
  float grain=noiseF(vUv*71.);
  float border=smoothstep(.71,.98,length(vUv));
  float bridge=exp(-abs(vUv.x)*35.)*smoothstep(.25,.97,vUv.y);
  c=mix(uPhosphor,uIris,.19)*(.008+.030*grain+.09*rim+.017*keyLight+.75*border+.23*bridge);
 }else if(vPart<9.7){
  float d=vUv.y;
  float shape=.42+.50*pow(max(0.,sin(3.14159*d)),.55);
  float flash=exp(-pow((d-.29)/.115,2.));
  float woven=.64+.34*noiseF(vec2(d*133.,vPart*19.));
  c=mix(uPhosphor,vec3(.80,1.48,1.0),.17+.11*flash)*shape*woven*(.85+.46*(vPart-9.)+.85*flash);
 }else{
  float seed=(vPart-10.)*59.,u=vUv.y;
  float segmentation=noiseF(vec2(u*41.+seed,seed*.91));
  float span=.52+.48*sin(u*10.2-seed+.28*uFeline.x);
  float spark=pow(max(0.,cos(u*83.+seed-1.75*uFeline.x)),15.);
  float pulses=smoothstep(.20,.72,segmentation);
  float current=pow(max(.03,vPart-10.),2.)*(.065+.65*span+.54*pulses)*(.23+.93*pulses)+1.1*spark*pulses;
  current*=.60+.83*sites(P);
  c=mix(uPhosphor,crest,.25+.35*spark)*current*(.54+.59*charge);
 }
 pixel=vec4(c,1.);
}`
const grainVertex=vertex.replace('void main(){',emissionSites+'\nvoid main(){').replace('gl_Position=projectionMatrix*viewMatrix*w;',`
  vec4 eye=viewMatrix*w;
  float r=(.0008+.0012*part+.0026*pow(part,6.))*(1.+1.5*sites(position)*smoothstep(.74,.99,part));
  eye.xy+=uv*r;
  gl_Position=projectionMatrix*eye;
`)
const grainFragment=`
in vec3 vWorld,vNorm,vRest;in vec2 vUv;in float vPart;
uniform vec3 cameraPosition,uPhosphor;
uniform vec4 uFeline;
out vec4 pixel;
${emissionSites}
void main(){
 float r2=dot(vUv,vUv);if(r2>1.)discard;
 vec3 N=normalize(vNorm),V=normalize(cameraPosition-vWorld);
 float rim=pow(1.-abs(dot(N,V)),1.30);
 float viewGate=smoothstep(-.35,.18,dot(N,V));
 float cluster=.48+.52*sin(vRest.x*11.4+vRest.y*16.9+2.*sin(vRest.y*9.+vRest.z*5.1));
 float life=.5+.5*cos(vPart*56.+uFeline.x*(.5+vPart)+vRest.x*4.5);
 float luminous=(.016+.45*rim+.11*pow(cluster,4.))*(.39+.61*life)*(.4+2.*pow(vPart,3.))*viewGate;
 float hot=sites(vRest)*smoothstep(.44,.97,vPart)*viewGate;
 luminous+=hot*(1.40+1.4*life);
 float kernel=exp(-3.4*r2)*(1.-smoothstep(.6,1.,r2));
 vec3 c=mix(uPhosphor,vec3(.77,1.28,.91),.095*vPart+.24*rim+.25*min(1.,hot))*kernel*luminous*(.82+.45*uFeline.y);
 pixel=vec4(c,1.);
}`
const palette=[[.012,1.02,.252],[1.13,.45,.055],[.62,.238,1.12]]
const eyes=[[.37,.87,.46],[1.17,.93,.37],[.84,.74,1.3]]

export function createCat(){
  const rig=createRig(),mesh=new FelineMesh()
  sculptBody(mesh);sculptTail(mesh);sculptFace(mesh);sculptCurrents(mesh)
  const uniforms={uFelineJoints:{value:rig.skin.texture},uPhosphor:{value:palette[0]},uIris:{value:eyes[0]},uFeline:{value:[0,.5,0,0]}}
  const geo=mesh.geo(),surface=new Node(geo,material({vertex,fragment,uniforms,cull:'none'}))
  surface.name='Articulated phosphor coat, orbital lenses and vibrissae'
  const grainGeo=luminousDust(mesh),grains=new Node(grainGeo,material({vertex:grainVertex,fragment:grainFragment,uniforms,cull:'none',blend:'add',depthWrite:false}))
  grains.name='Suspended phosphor grains';grains.order=3
  const node=new Node();node.name='Nocturne · luminous domestic cat';node.add(surface,grains)
  function update(p={}){
    rig.update(p)
    const mode=Math.max(0,Math.min(2,p.palette|0));uniforms.uPhosphor.value=palette[mode];uniforms.uIris.value=eyes[mode]
    uniforms.uFeline.value=[p.time||0,p.charge??.5,p.pace??.45,p.sniff||0]
  }
  update({})
  return {node,update,contacts:rig.contacts,dispose(){geo.dispose();grainGeo.dispose();rig.skin.dispose()}}
}
