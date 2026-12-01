import { Geometry, LIGHTS, Node, linear, material, sphere } from '@clarity-js/gl'
import { createSky, createStars, noise } from './universe-sky.js'

const orbitTypes={ringed:0,ice:1,moon:2,rock:3,ocean:4,lava:5}
const unit=(v)=>{const l=Math.hypot(...v);return v.map(c=>c/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const axis=unit([.980,-.199,0]), tangent=unit([-.047,-.232,.972])
const ringNormal=unit(cross(axis,tangent))
const shared=/* glsl */ `
const vec3 sunVector=vec3(-.866,.372,.334);
const vec3 ringX=vec3(.980,-.199,0.);
const vec3 ringY=vec3(-.047,-.232,.972);
const vec3 ringN=vec3(.193,.953,.236);
`

const bodyVertex=/* glsl */ `
in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vLocal,vWorld; out float vDepth;
void main(){
 vLocal=position;
 vec4 w=modelMatrix*vec4(position,1.),v=viewMatrix*w;vWorld=w.xyz;vDepth=-v.z;
 gl_Position=projectionMatrix*v;
}`

const planetFragment=/* glsl */ `
in vec3 vLocal,vWorld;in float vDepth;out vec4 o;
uniform vec3 cameraPosition,uBase;uniform float uKind,uSeed,uCosmosTime,uAtmos;
${LIGHTS}
${noise}
${shared}
vec2 crater(vec2 uv,float salt){
 vec2 cell=floor(uv),f=fract(uv);float bowl=0.,lip=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 k=vec2(float(x),float(y)), id=cell+k;
   vec2 centre=vec2(hashSky(id+salt),hashSky(id+salt+vec2(39.5,3.6)))*.75+.12;
   float r=.15+.29*hashSky(id+salt+vec2(9.,.1));
   float d=length(k+centre-f)/r, ring=exp(-pow((d-.89)*6.8,2.));
   bowl+=.47*(1.-smoothstep(.60,.90,d));lip+=ring*(.65+.35*centre.x);
 }
 return vec2(bowl,lip);
}
vec2 longitudeLatitude(vec3 n){return vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)));}
float dustVeins(vec2 uv){return abs(fbmSpace(uv*3.64+1.8*fbmSpace(uv*2.1))- .496);}
vec2 shearEddy(vec2 uv,vec2 centre,vec2 extent,float spin) {
 vec2 rel=vec2(atan(sin(uv.x-centre.x),cos(uv.x-centre.x)),uv.y-centre.y);
 vec2 e=rel/extent;float f=dot(e,e);
 float rotateBy=spin*exp(-f*1.15);
 float cs=cos(rotateBy),sn=sin(rotateBy);
 return uv+(mat2(cs,sn,-sn,cs)*e-e)*extent;
}
void main(){
 vec3 S=normalize(vLocal),N=S,V=normalize(cameraPosition-vWorld),L=normalize(sunVector);
 // The spin axis is rolled in the picture. All latitude bands remain locked to it.
 vec3 A=vec3(.942*S.x+.336*S.y,-.336*S.x+.942*S.y,S.z);
 vec2 uv=longitudeLatitude(A); float lat=uv.y,lon=uv.x+uCosmosTime*.020+uSeed*.17-.34;
 float slow=uCosmosTime*.010,em=0.,shine=.035, bump=0.;
 vec3 colour=uBase;vec3 air=vec3(.31,.51,.88), emission=vec3(0.);
 if(uKind<.5){
   vec2 airUV=vec2(lon,lat);
   airUV=shearEddy(airUV,vec2(-.51,-.21),vec2(.41,.17),2.6);
   airUV=shearEddy(airUV,vec2(.42,.41),vec2(.29,.095),-2.21);
   airUV=shearEddy(airUV,vec2(-.98,.18),vec2(.23,.10),2.61);
   airUV=shearEddy(airUV,vec2(-.90,-.50),vec2(.28,.092),-2.65);
   airUV=shearEddy(airUV,vec2(.25,-.50),vec2(.25,.085),2.38);
   airUV=shearEddy(airUV,vec2(.67,.07),vec2(.30,.11),-2.18);
   airUV.y+=.031*sin(airUV.x*5.2+airUV.y*16.)+.016*sin(airUV.x*11.-airUV.y*26.);
   vec2 weather=vec2(airUV.x*2.10,airUV.y*9.3);
   float large=fbmSpace(weather+vec2(slow,0.));
   float whorl=fbmSpace(vec2(airUV.x*4.31,airUV.y*17.4)+vec2(large*1.83,large*1.55));
   float folded=fbmSpace(vec2(airUV.x*7.25+whorl*4.2,airUV.y*15.8+3.9*large));
   float latitude=airUV.y+.034*sin(airUV.x*3.9+airUV.y*7.)+.074*(large-.5)+.067*(whorl-.5)+.037*(folded-.5);
   float belt=.5+.5*sin(latitude*21.+1.88*sin(latitude*7.7));
   float ribbons=.5+.5*sin(latitude*65.+4.65*whorl+1.18*sin(lon*1.7+lat*9.8));
   float wisps=fbmSpace(vec2(airUV.x*9.2,airUV.y*50.)+vec2(large*6.2,whorl*3.1));
   vec3 clay=vec3(.205,.092,.045),sand=vec3(.55,.298,.131), cream=vec3(.79,.60,.366);
   colour=mix(clay,sand,smoothstep(.05,.90,belt*.77+whorl*.23));
   colour=mix(colour,cream,smoothstep(.55,.96,belt*.45+ribbons*.26+wisps*.47));
   colour=mix(colour,vec3(.30,.27,.26),.60*smoothstep(.88,1.39,abs(lat)));
   float thread=.5+.5*sin(latitude*183.+13.5*whorl+8.2*folded+1.8*sin(lon*9.));
   float narrow=.5+.5*sin(latitude*324.+14.*folded+9.*wisps);
   float strand=.5+.5*sin(63.*folded+32.5*whorl+11.3*large+latitude*44.);
   colour*=.70+.29*wisps+.09*ribbons+.05*thread+.095*strand;
   colour=mix(colour,vec3(.80,.62,.40),.16*smoothstep(.64,.91,.49*thread+.27*strand+.24*narrow));
   vec2 eye=vec2(atan(sin(lon+.54),cos(lon+.54))*1.03,(lat+.22)*2.66);
   float ell=length(eye),theta=atan(eye.y,eye.x);
   float storm=smoothstep(.25,.14,ell+(.024*whorl+.015*wisps-.02));
   float stormNoise=fbmSpace(vec2(ell*24.+whorl*4.,sin(theta)*2.8+cos(theta)*2.1+ell*33.));
   float strokes=.5+.5*sin(ell*105.-theta*2.6+stormNoise*9.6+whorl*6.1+4.8*folded);
   vec3 spot=mix(vec3(.232,.075,.028),vec3(.63,.251,.082),strokes*.53+.47*smoothstep(.19,.04,ell));
   colour=mix(colour,mix(colour,spot,.62+.24*stormNoise),storm*.93);
   float eyewall=exp(-pow((ell-.239)*29.,2.));colour=mix(colour,cream,eyewall*.45);
   colour=mix(colour,colour*(uBase+vec3(.56,.65,.72)),.24);
   // Real occultation by the broad B ring and its Cassini division.
   float d=dot(L,ringN), at=-dot(S,ringN)/(abs(d)>.0001?d:.0001);
   vec3 ringHit=S+L*at; float rr=length(ringHit);
   float castBand=step(.0,at)*smoothstep(1.26,1.45,rr)*(1.-smoothstep(2.12,2.23,rr));
   castBand*=1.-.77*smoothstep(.0,.026,.033-abs(rr-1.85));
   colour*=1.-.49*castBand;air=vec3(.34,.53,.82);
 }else if(uKind<1.5){
   float currents=fbmSpace(vec2(lon*2.2,lat*9.)+vec2(slow+.8*uSeed,0.));
   float jets=.5+.5*sin(lat*38.+4.5*currents+sin(lon*3.9+lat*7.));
   float plume=fbmSpace(vec2(lon*6.1,lat*18.)+currents*3.);
   colour=mix(uBase*.27,vec3(.37,.64,.78),.30+.50*currents+.19*jets);
   colour=mix(colour,vec3(.74,.85,.94),smoothstep(.55,.79,plume+jets*.14)*.58);
   air=vec3(.165,.67,1.21);shine=.096;
 }else if(uKind<3.5){
   float moon=1.-step(2.5,uKind);
   vec2 rock=vec2(lon*2.45,lat*3.0)+uSeed;
   float continents=fbmSpace(rock*.87), ejecta=fbmSpace(rock*5.5+2.2*continents);
   vec2 craterA=crater(rock*1.9,uSeed+5.),craterB=crater(rock*5.1,uSeed+31.);
   float b=.64*craterA.x+.36*craterB.x,lip=.71*craterA.y+.29*craterB.y;
   colour=mix(uBase*.29,uBase*1.10,smoothstep(.24,.73,continents));
   colour*=.67+.40*ejecta+.32*lip-.48*b;
   colour+=vec3(.085,.075,.067)*lip;
   colour=mix(colour,vec3(.59,.43,.32),.13*(1.-moon)*smoothstep(.58,.77,ejecta));
   bump=.007*(ejecta+lip*.9-b*1.8);
   air=mix(vec3(.344,.261,.251),vec3(.21,.24,.32),moon);shine=.028;
 }else if(uKind<4.5){
   vec2 world=vec2(lon*1.64,lat*2.17)+uSeed;
   float elevation=fbmSpace(world+vec2(.53*fbmSpace(world*2.12),0.));
   float land=smoothstep(.48,.54,elevation+.12*abs(lat));
   float waves=fbmSpace(world*5.0+3.*elevation);
   vec3 sea=mix(vec3(.012,.11,.17),vec3(.094,.39,.37),smoothstep(.31,.52,elevation));
   vec3 coast=mix(vec3(.22,.32,.18),vec3(.56,.49,.29),waves);
   colour=mix(sea,coast,land);shine=.34*(1.-land)+.04*land;
   float low=fbmSpace(vec2(lon*3.8+slow,lat*6.3)+sin(lat*3.1));
   float storm=fbmSpace(world*6.+vec2(low*2.4,low*3.));
   float cover=smoothstep(.48,.70,low+.20*(storm-.4));
   colour=mix(colour,vec3(.83,.88,.85),cover*.87);
   colour=mix(colour,vec3(.72,.87,.90),smoothstep(1.04,1.46,abs(lat)));air=vec3(.25,.67,1.03);
 }else{
   vec2 basalt=vec2(lon*2.29,lat*2.85)+uSeed;
   float faults=dustVeins(basalt), cooling=fbmSpace(basalt*4.6);
   float crust=smoothstep(.008,.038,faults), ash=fbmSpace(basalt*2.38+cooling);
   colour=mix(vec3(.042,.036,.041),vec3(.26,.125,.089),ash);
   float heat=(1.-crust)*smoothstep(.29,.64,ash+.16*cooling);
   float hot=.82+.18*sin(slow*21.+lon*3.42+lat*4.75);
   emission=vec3(2.4,.42,.055)*heat*hot;air=vec3(1.1,.28,.072);bump=.005*(cooling+ash);
 }
 if(bump!=0.){
   vec3 dx=dFdx(vWorld),dy=dFdy(vWorld),r1=cross(dy,N),r2=cross(N,dx);
   float det=dot(dx,r1);N=normalize(abs(det)*N-sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2));
 }
 float nl=dot(N,L), scatter=smoothstep(-.12,.39,nl);
 float diffuse=pow(max(0.,nl),.86);
 vec3 night=colour*vec3(.013,.020,.043);
 vec3 c=night+colour*diffuse*vec3(1.25,1.07,.93)*1.19;
 float limb=pow(1.-max(dot(N,V),0.),3.23);
 float airAmount=(uKind>1.5&&uKind<3.5)?.12:1.;
 c+=uAtmos*air*limb*(.037+.33*scatter)*airAmount;
 c+=vec3(.99,.90,.78)*shine*pow(max(dot(N,normalize(L+V)),0.),uKind>3.5&&uKind<4.5?58.:24.);
 c+=emission;
 o=vec4(finish(c,vDepth),1.);
}`

const ringFragment=/* glsl */ `
in vec2 vRing;in float vDepth;in vec3 vPoint;out vec4 o;
uniform float uCosmosTime;
${LIGHTS}
${shared}
float gauss(float x,float w){return exp(-x*x/(w*w));}
float fineBand(float r,float k,float phase){ return sin(r*k+phase)*(1.-smoothstep(.7,2.75,fwidth(r)*k)); }
void main(){
 float r=length(vRing), phi=atan(vRing.y,vRing.x);
 float C=smoothstep(1.15,1.29,r)*(1.-smoothstep(1.49,1.56,r));
 float B=smoothstep(1.36,1.45,r)*(1.-smoothstep(1.82,1.855,r));
 float A=smoothstep(1.886,1.902,r)*(1.-smoothstep(2.15,2.21,r));
 float F=gauss(r-2.258,.007);
 float grain=.50+.15*fineBand(r,111.,2.1*sin(r*28.))+.19*fineBand(r,307.,sin(r*57.)*2.)+.12*fineBand(r,661.,sin(r*171.)*2.)+.06*fineBand(r,1190.,0.);
 float spokes=.93+.07*sin(phi*11.+r*6.+uCosmosTime*.026);
 float tau=(.20*C+.88*B+.59*A+.37*F)*(.51+.49*grain);
 tau*=1.-.70*gauss(r-2.065,.009);
 tau*=1.-.78*gauss(r-1.524,.011);
 vec3 col=mix(vec3(.26,.155,.093),vec3(.73,.533,.335),B*.94+A*.55);
 col*=spokes*(.68+.46*grain)*(1.-.23*gauss(r-1.64,.025)-.19*gauss(r-2.009,.016));
 float axisDist=dot(vPoint,sunVector);
 float miss=length(vPoint-sunVector*axisDist);
 float shadow=axisDist<0.?1.-smoothstep(.93,1.04,miss):0.;
 col*=1.-.91*shadow;
 col+=vec3(.074,.054,.045)*(1.-shadow);
 o=vec4(finish(col,vDepth),clamp(tau,0.,.92));
}`

function ringGeometry(){
  const positions=[],uv=[],steps=300
  const radial=(angle,r)=>[Math.cos(angle)*r,Math.sin(angle)*r]
  for(let i=0;i<steps;i++){
    const a=i/steps*Math.PI*2,b=(i+1)/steps*Math.PI*2
    const sa=radial(a,1.14),sb=radial(b,1.14),ta=radial(a,2.277),tb=radial(b,2.277)
    for(const q of [sa,ta,tb,sa,tb,sb]){
      uv.push(q[0],q[1])
      positions.push(axis[0]*q[0]+tangent[0]*q[1],axis[1]*q[0]+tangent[1]*q[1],axis[2]*q[0]+tangent[2]*q[1])
    }
  }
  return new Geometry({attributes:{position:{data:new Float32Array(positions)},ringCoord:{data:new Float32Array(uv),size:2}}})
}

function makeBody(lights,sphereGeometry,ringGeo,common){
  const u={...lights.uniforms,...common,uKind:{value:0},uSeed:{value:0},uBase:{value:[1,.7,.5]}}
  const solid=new Node(sphereGeometry,material({vertex:bodyVertex,fragment:planetFragment,uniforms:u}))
  const ring=new Node(ringGeo,material({
    vertex: /* glsl */ `in vec3 position;in vec2 ringCoord;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 vRing;out float vDepth;out vec3 vPoint;
    void main(){vPoint=position;vRing=ringCoord;vec4 v=viewMatrix*modelMatrix*vec4(position,1.);vDepth=-v.z;gl_Position=projectionMatrix*v;}`,
    fragment:ringFragment,uniforms:u,cull:'none',blend:'alpha',depthWrite:false,
  }))
  ring.order=11
  const shell=new Node(sphereGeometry,material({
    vertex:bodyVertex,
    fragment: /* glsl */ `
in vec3 vLocal,vWorld;in float vDepth;out vec4 o;
uniform vec3 cameraPosition;uniform float uKind,uAtmos;
${LIGHTS}
${shared}
void main(){
 vec3 N=normalize(vLocal),V=normalize(cameraPosition-vWorld);
 float q=clamp(abs(dot(N,V)),0.,1.);
 float strength=smoothstep(.012,.295,q)*smoothstep(.47,.04,q);
 float day=smoothstep(-.21,.48,dot(N,sunVector));
 vec3 c=uKind<.5?vec3(.31,.62,1.12):uKind<1.5?vec3(.24,.64,1.31):uKind<3.5?vec3(.30,.29,.35):uKind<4.5?vec3(.19,.58,1.28):vec3(1.2,.25,.045);
 float a=uKind>1.5&&uKind<3.5?.10:.71;
 o=vec4(finish(c*strength*(.10+.90*day),vDepth),a*uAtmos*strength);
 }`,
    uniforms:u,cull:'front',blend:'add',depthWrite:false,
  }))
  shell.scale=[1.015,1.015,1.015];shell.order=10
  const root=new Node();root.add(solid,shell,ring)
  return {root,ring,shell,u}
}

export function createUniverse(lights){
  const root=new Node(),time={value:0},atmos={value:1},system={value:0}
  const uniforms={uCosmosTime:time,uAtmos:atmos,uSystem:system}
  const sky=createSky(lights,uniforms),stars=createStars(lights,uniforms)
  const sphereGeo=new Geometry({attributes:{position:{data:new Float32Array(sphere(1,12))}}}),ringGeo=ringGeometry()
  const bodies=[0,1,2].map(()=>makeBody(lights,sphereGeo,ringGeo,uniforms))
  root.add(sky,stars,...bodies.map(b=>b.root))
  let active=-1,wasIntro=false,wasPortrait=false
  function update(dt,t,r={}){
    time.value=t;atmos.value=r.atmosphere===false?0:1
    const planets=r.planets??[]
    const id=r.levelIndex??0
    const isIntro=r.status==='ready' && id===0
    const portrait=typeof window!=='undefined' && window.innerHeight>window.innerWidth
    if(id!==active || wasIntro!==isIntro || wasPortrait!==portrait || bodies.some((b,i)=>b.root.visible!==(i<planets.length))){
      active=id;system.value=id;wasIntro=isIntro;wasPortrait=portrait
      for(const [i,b] of bodies.entries()){
        const p=planets[i];b.root.visible=Boolean(p)
        if(!p)continue
        b.root.name=p.kind+' • '+(i+1)
        const hero=isIntro&&i===0
        const scale=p.radius*(hero?(portrait?2.13:2.71):1)
        b.root.position=hero?(portrait?[1.10,p.y,-2.45]:[1.65,.37,-2.35]):[p.x,p.y,0]
        b.root.scale=[scale,scale,scale]
        b.u.uKind.value=orbitTypes[p.kind]??3;b.u.uBase.value=linear(p.color??'#95a5bc');b.u.uSeed.value=id*1.27+i*2.14
        b.ring.visible=p.kind==='ringed'
      }
    }
    for(const b of bodies)b.shell.visible=atmos.value>0
  }
  update(0,0,{})
  return {root,update,dispose(){sphereGeo.dispose();ringGeo.dispose();sky.geometry.dispose();stars.geometry.dispose()}}
}
