import {Geometry,Node,material} from '@clarity-js/gl'

// The clearing is the light aperture. Each sample asks whether a point along
// the view ray can see it. The nonuniform spacing samples more densely near
// the canopy, where thin branches contribute the highest-frequency shadows.
export const opticsGLSL = `
vec3 rayLight(vec2 uv, vec3 base) {
  vec2 delta=uv-uSun;
  vec2 metres=delta*vec2(uAspect,1.);
  float r=length(metres);
  float below=1.-smoothstep(-.10,.28,delta.y);
  float drift=uTime*(1.-uSoft)*.065;
  float haze=.52+.18*sin(8.4*metres.x+6.1*metres.y+drift)
                +.14*sin(12.1*metres.y-4.3*metres.x-drift*1.52)
                +.095*sin(dot(metres,vec2(19.3,3.1))+drift*.63);
  float scatter=0.;
  float portals=0.;
  vec2 radial=delta/max(.035,r);
  float edge=0.;
  for (int i=0;i<11;i++) {
    float t=(float(i)+.5)/11.;
    float along=.065+.915*t*t;
    vec2 sampleUV=uSun+delta*along;
    float gap=clamp(forestSky(sampleUV),0.,1.);
    scatter+=gap*(1.27-.54*t);
    if(i<6){
      // A wreath of leaves around the actual opening casts narrow, long
      // columns. Sample at fixed optical radii so the shadow retains its angle.
      float radius=.070+.018*float(i);
      portals+=forestSky(uSun+radial*radius);
    }
    edge+=gap*(.5-t);
  }
  scatter=clamp(scatter/11.,0.,1.);
  // Small shifts of the sun relative to an opening reveal different columns.
  // A little ambient sky scattering remains when the solar disc is eclipsed.
  float source=clamp(forestSky(uSun),0.,1.);
  float brightness=dot(base,vec3(.25,.61,.14));
  float hole=forestSky(uv);
  float aperture=clamp(.10+.82*hole+.22*brightness,0.,1.);
  float volumeMask=pow(scatter,1.65)*(.42+.58*source);
  float layer=(.86+.38*haze)*(.55+below*.64)*exp(-r*.88);
  float shadowContrast=1.-smoothstep(.43,.99,brightness)*.78;
  float iris=smoothstep(.23,.84,portals/6.);
  // The first world-space aperture is partly veiled by a second, nearer
  // tier of twigs. Sample three wider radii to break its long fan into
  // visible and shadowed shafts.
  float branches=.40*forestSky(uSun+radial*.21+vec2(-.032,.065))+
                 .36*forestSky(uSun+radial*.29+vec2(-.035,.062))+
                 .24*forestSky(uSun+radial*.37+vec2(-.037,.060));
  float gaps=.30+.70*smoothstep(.27,.84,branches);
  float shafts=volumeMask*layer*shadowContrast*(.31+1.65*iris*iris*gaps);
  shafts+=pow(iris,3.)*gaps*exp(-r*1.85)*(.09+.29*below)*shadowContrast;
  shafts+=max(0.,edge/11.)*.37*exp(-r*1.4);
  float nearSource=exp(-r*6.2);
  vec3 shaftTint=mix(vec3(.33,.63,.64),vec3(.84,.87,.67),nearSource)*uMix.x+
                 mix(vec3(.58,.49,.72),vec3(1.03,.69,.47),nearSource)*uMix.y+
                 vec3(.24,.47,.70)*uMix.z;
  vec3 hot=vec3(1.,.93,.70)*uMix.x+vec3(1.,.64,.33)*uMix.y+vec3(.67,.84,1.)*uMix.z;

  // Finite angular radius, a forward-scattering aureole, and the unresolved
  // disc are separate terms. The sharp solar source remains behind foliage.
  float core=exp(-r*r/0.000057)*aperture*source;
  float aureole=(.46*exp(-r*18.)+.30*exp(-r*5.4))*(.13+.87*source);
  aureole*=.31+.69*aperture;
  vec3 exposure=shaftTint*(shafts*1.45)+hot*(aureole+core*1.66);
  exposure*=uPower*(1.-.30*uMix.z);
  return base+(vec3(1.)-base)*(vec3(1.)-exp(-max(vec3(0.),exposure)));
}
`

const dustVertex=`
in vec3 position;
in vec4 seed;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 uAir;
uniform vec4 uWeather;
uniform vec2 uLamp;
out vec2 vLocal; out vec3 vTint; out vec4 vParticle;
void main(){
  float t=uAir.x, aspect=uAir.y, power=uAir.z, soft=uAir.w;
  float night=uWeather.z, autumn=uWeather.y;
  float depth=seed.w;
  float firefly=step(.70,seed.x)*night;
  float phase=t*(.075+.085*seed.z)+seed.y*43.95;
  // Pollen describes an airy rising helix. Fireflies make short flights and
  // pause between them. Every particle has a persistent three-dimensional seed.
  float wind=(1.-soft);
  float cycle=fract(seed.z+t*(.008+.014*seed.w)*wind);
  vec3 centre=vec3((seed.y-.50)*6.4*aspect,(cycle-.50)*6.0,(seed.w-.5)*4.7);
  centre.x+=wind*(sin(phase)*(.09+.14*depth)+.115*sin(t*.31+seed.w*78.)*firefly);
  centre.y+=wind*cos(phase*1.83+seed.x*43.)*(.055+.12*firefly);
  centre.z+=wind*sin(phase*.79)*.13;
  vec4 eye=viewMatrix*vec4(centre,1.);
  vec4 clip=projectionMatrix*eye;
  vec2 screen=.5+.5*clip.xy/max(.05,clip.w);
  vec2 sunDelta=(screen-uLamp)*vec2(aspect,1.);
  float backlight=exp(-1.55*length(sunDelta));
  float litSide=.48+.52*smoothstep(-.4,.23,-sunDelta.y);
  float blink=1.-smoothstep(.04,.38,abs(fract(seed.y+t*(.12+.075*seed.z)*wind)-.5));
  float nearBlur=smoothstep(.59,1.,depth);
  float radius=mix(.0026,.0086,depth*depth)*(.76+.70*seed.x);
  radius+=firefly*(.011+.026*blink);
  float tilt=phase*.79; vec2 q=position.xy;
  vec2 axis=vec2(cos(tilt),sin(tilt));
  float fibre=step(.82,seed.z)*(1.-firefly);
  vec2 shape=vec2(q.x*(1.+fibre*1.25),q.y*(1.-.28*fibre));
  eye.xy+=radius*(axis*shape.x+vec2(-axis.y,axis.x)*shape.y);
  gl_Position=projectionMatrix*eye;
  float twinkle=.58+.42*pow(.5+.5*sin(phase*2.24),2.);
  float envelope=smoothstep(.0,.07,cycle)*(1.-smoothstep(.92,1.,cycle));
  float scattering=(.14+.86*backlight*litSide)*(.30+.70*power)*twinkle;
  float energy=mix(scattering*(.45+.65*seed.x)*(1.-night*.86),(.09+.91*blink),firefly)*envelope;
  vec3 dust=mix(vec3(.86,.88,.68),vec3(1.,.69,.40),autumn);
  vTint=mix(dust,vec3(.62,1.,.28),firefly);
  vParticle=vec4(energy,nearBlur,firefly,blink); vLocal=q;
}`
const dustFragment=`
in vec2 vLocal;in vec3 vTint;in vec4 vParticle;out vec4 ink;
void main(){
 float rr=dot(vLocal,vLocal);if(rr>1.)discard;
 float edge=1.-smoothstep(.46,1.,rr);
 float pollen=exp(-rr*mix(2.6,4.6,vParticle.y))*edge;
 float lamp=.16*exp(-rr*3.4)+.83*exp(-rr*36.);
 float density=mix(pollen,lamp*edge,vParticle.z);
 float alpha=vParticle.x*density;
 if(alpha<.003)discard;
 ink=vec4((vTint+vec3(vParticle.z*.28*exp(-rr*50.)))*alpha,alpha);
}`

export function createAir(){
  const count=240, points=[-1,-1,0, 1,-1,0, 1,1,0, -1,-1,0, 1,1,0, -1,1,0]
  let state=16643
  const data=Float32Array.from({length:4*count},()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296})
  const geom=new Geometry({instances:count,attributes:{position:{size:3,data:points},seed:{size:4,instanced:true,data}}})
  const uniforms={uAir:{value:[0,1,.8,0]},uWeather:{value:[1,0,0,0]},uLamp:{value:[.57,.68]}}
  const root=new Node(geom,material({vertex:dustVertex,fragment:dustFragment,uniforms,blend:'add',depthWrite:false,depthTest:true,cull:'none'}))
  root.name='Backlit pollen and canopy fireflies';root.order=32;root.cull=false
  return {root,update(s){
    uniforms.uAir.value=[s.time,s.aspect||1,s.power??.8,s.soft?1:0]
    uniforms.uWeather.value=[s.dawn??1,s.dusk||0,s.night||0,0]
    uniforms.uLamp.value=s.sun||[.57,.68]
  },dispose(){geom.dispose()}}
}
