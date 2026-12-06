import{G as Ce,N as q,r as pe,T as Me,a as Ue,P as gt,S as xt,d as je,e as E,B as J,i as Be,j as qe,s as D,b as S,h as _e,g as z,f as wt,u as yt,c as bt,l as N,x as de,m as Mt,y as ue,z as _t,v as Ct,A as kt}from"./Scene-DoSXU_Wf.js";import{l as Et}from"./pack-DBj5YB0I.js";import{B as Tt}from"./exhibits-CBQ6lAdf.js";import{t as j,p as R}from"./craftSolid-C6SkJ0DG.js";import{B as St}from"./land-D1LXvfpu.js";import{a as be,r as At}from"./audio-C4-km5kM.js";const Pt=`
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
`,zt=`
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
}`,Nt=`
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
}`;function Lt(){const r=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0];let l=16643;const a=Float32Array.from({length:4*240},()=>(l=Math.imul(l,1664525)+1013904223>>>0,l/4294967296)),g=new Ce({instances:240,attributes:{position:{size:3,data:r},seed:{size:4,instanced:!0,data:a}}}),d={uAir:{value:[0,1,.8,0]},uWeather:{value:[1,0,0,0]},uLamp:{value:[.57,.68]}},p=new q(g,pe({vertex:zt,fragment:Nt,uniforms:d,blend:"add",depthWrite:!1,depthTest:!0,cull:"none"}));return p.name="Backlit pollen and canopy fireflies",p.order=32,p.cull=!1,{root:p,update(c){d.uAir.value=[c.time,c.aspect||1,c.power??.8,c.soft?1:0],d.uWeather.value=[c.dawn??1,c.dusk||0,c.night||0,0],d.uLamp.value=c.sun||[.57,.68]},dispose(){g.dispose()}}}const Ft=`
in vec3 position;
out vec2 vScreen;
void main(){
  vScreen=.5+.5*position.xy;
  gl_Position=vec4(position.xy,.9999,1.);
}`,Wt=`
uniform sampler2D uForest, uTransmission;
uniform vec3 uRight, uUp, uForward, uMix;
uniform vec2 uFrustum, uSun, uWind;
uniform float uAspect, uTime, uPower, uSoft;

vec2 canopyUV(vec2 screen) {
  vec2 q=(screen-vec2(.57,.68))*2.*uFrustum+vec2(.16224,.1824);
  vec3 d=uForward+q.x*uRight+q.y*uUp;
  vec2 p=d.xy/max(.20,d.z);
  // Compress only the farthest peripheral rays, beyond the widest part of
  // the cone normally seen on screen, to stay inside the capture during a drag.
  vec2 a=abs(p);
  vec2 limit=vec2(2.54,1.63);
  vec2 start=vec2(1.60,1.04);
  vec2 excess=max(vec2(0.),a-start);
  p=sign(p)*(min(a,start)+excess/(1.+excess/(limit-start)));
  return vec2(.5+p.x/5.10,.5-p.y/3.28);
}

float forestSky(vec2 screen) {
  return texture(uTransmission,canopyUV(screen)).r;
}

vec3 forestColor(vec2 screen){
  vec2 p=canopyUV(screen);
  float openSky=texture(uTransmission,p).r;
  // The upper boughs bend in a slow gust, while thick dark trunks stay still.
  float bend=(.24+.76*openSky)*smoothstep(.08,.98,screen.y);
  vec2 leafWind=uWind*(sin(p.y*47.+p.x*35.)+.50*sin(91.*p.y-20.*p.x))*bend;
  vec3 plate=texture(uForest,p+leafWind).rgb;
  float l=dot(plate,vec3(.2126,.7152,.0722));
  float sky=smoothstep(.74,.97,l)*smoothstep(.78,.98,(plate.b+.01)/(plate.g+.01));
  vec2 offset=(screen-uSun)*vec2(uAspect,1.);
  float clearing=exp(-dot(offset*offset,vec2(8.6,3.3)));
  float middle=exp(-dot(offset*offset,vec2(2.4,2.)));
  float rim=.5+.5*clamp((plate.g-plate.b)*5.,0.,1.);

  vec3 leaves=pow(plate,vec3(1.72,1.85,1.94))*vec3(.45,.66,.53);
  vec3 daylight=leaves*(.35+.40*middle+.82*clearing)*rim+
                vec3(.004,.013,.015)+vec3(.013,.033,.030)*l*middle;
  vec3 horizon=mix(vec3(.065,.19,.22),vec3(.89,.89,.68),pow(clearing,1.30));
  daylight=mix(daylight,horizon,sky);

  vec3 evening=pow(plate,vec3(1.80))*vec3(.37,.49,.54)*(.30+.41*middle+.79*clearing)+vec3(.008,.013,.029);
  evening=mix(evening,mix(vec3(.13,.19,.36),vec3(.91,.62,.42),pow(clearing,.79)),sky);

  vec3 midnight=pow(plate,vec3(1.80))*vec3(.115,.236,.285)*(.33+.42*middle+.66*clearing)+vec3(.003,.009,.020);
  midnight=mix(midnight,mix(vec3(.039,.089,.17),vec3(.39,.53,.63),clearing),sky);
  return daylight*uMix.x+evening*uMix.y+midnight*uMix.z;
}`,Ut=`
in vec2 vScreen;
out vec4 result;
${Wt}
${Pt}
void main(){
  vec3 light=rayLight(vScreen,forestColor(vScreen));
  vec2 edge=abs(vScreen-.5)*2.;
  float portrait=1.-smoothstep(.76,1.24,uAspect);
  float falloff=smoothstep(.16,1.26,dot(edge*edge,vec2(.76,.18)));
  result=vec4(light*(1.-falloff*(.07+.48*portrait)),1.);
}`;function Le(s){return new Me({width:1,height:1,format:"rgba8",filter:"linear",wrap:"clamp",data:new Uint8Array([...s,255])})}function jt(){const s=Le([12,27,23]),r=Le([0,0,0]),l={uForest:{value:s},uTransmission:{value:r},uRight:{value:[1,0,0]},uUp:{value:[0,1,0]},uForward:{value:[0,0,1]},uFrustum:{value:[1.35,.76]},uSun:{value:[.57,.68]},uWind:{value:[0,0]},uAspect:{value:16/9},uTime:{value:0},uPower:{value:.82},uSoft:{value:0},uMix:{value:[1,0,0]}},a=new Ce({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}}),g=new q(a,pe({vertex:Ft,fragment:Ut,uniforms:l,depthTest:!1,depthWrite:!1,cull:"none"}));g.cull=!1,g.order=-1e3;let d=!1;function p(u,o){return Et(Tt+"borrowed/"+u,{srgb:!1,wrap:"clamp"}).then(i=>{if(d){i.dispose(),i.data?.close?.();return}o.value.dispose(),o.value=i})}const c=typeof matchMedia=="function"&&matchMedia("(max-width: 900px)").matches,b=Promise.all([p(c?"canopy-2k.webp":"canopy.webp",l.uForest),p("canopy-sky.webp",l.uTransmission)]);return{root:g,ready:b,update(u){const o=u.time??0,i=u.soft?0:1,t=Math.max(.15,u.aspect||1),n=Math.min(.76,1.38/t);l.uFrustum.value=[n*t,n];const m=(u.azimuth||0)*.76+.006*i*Math.sin(o*.145),v=(u.elevation||0)*.86+.005*i*Math.sin(o*.11),y=Math.cos(m),f=Math.sin(m),h=Math.cos(v),w=Math.sin(v);l.uRight.value=[y,0,-f],l.uUp.value=[-f*w,h,-y*w],l.uForward.value=[f*h,w,y*h],l.uWind.value=[39e-5*i*Math.sin(o*.73),24e-5*i*Math.sin(o*.49+.5)],l.uMix.value=[u.dawn,u.dusk,u.night],l.uTime.value=o,l.uSun.value=u.sun,l.uAspect.value=t,l.uPower.value=u.power,l.uSoft.value=1-i},dispose(){d=!0,a.dispose();for(const{value:u}of[l.uForest,l.uTransmission])u.dispose(),u.data?.close?.()}}}const Bt=[[[19,243],[63,197],[160,133],[267,77],[365,37],[422,26],[447,32],[451,49],[442,83],[422,127],[398,168],[367,211],[329,244],[283,267],[218,282],[132,282],[59,269],[22,258]],[[19,267],[76,236],[158,220],[231,222],[292,246],[321,275],[317,296],[303,314],[290,334],[271,346],[253,365],[231,374],[209,391],[187,395],[164,405],[141,403],[118,407],[91,396],[72,381],[54,358],[37,326],[24,287]]],qt=[[[19,242],[57,196],[139,134],[235,75],[346,35],[427,25],[454,35],[462,55],[458,89],[444,135],[434,178],[411,198],[393,223],[365,236],[343,253],[313,258],[278,269],[228,275],[132,277],[51,265]],[[18,258],[90,230],[186,212],[278,224],[329,249],[355,274],[358,303],[347,319],[342,341],[325,355],[311,377],[291,384],[272,402],[249,404],[223,421],[200,418],[175,430],[154,424],[127,425],[108,412],[85,402],[66,383],[45,342],[26,298]]],Rt=[[[19,245],[63,199],[123,152],[202,111],[293,69],[377,38],[443,18],[477,14],[466,36],[439,60],[413,101],[397,148],[369,192],[331,226],[277,249],[210,260],[120,266],[41,260]],[[19,263],[83,227],[166,209],[246,219],[292,245],[313,280],[304,314],[286,334],[257,352],[226,366],[195,378],[169,405],[147,448],[123,487],[99,510],[80,516],[96,499],[108,479],[119,446],[126,407],[122,379],[100,364],[78,352],[54,325],[34,290]]],Re={monarch:Bt,morpho:qt,luna:Rt},Dt="/demos/scenes/assets/wingsAtlas-BSdcYHtO.webp",Fe=Object.keys(Re),It=Math.PI*2,B=s=>({value:s}),We=(s,r,l)=>Math.max(r,Math.min(l,s));function Vt(s){const r=[],l=s.length;for(let a=0;a<l;a++){const g=[l-1,0,1,2].map(d=>s[(a+d)%l]);for(let d=0;d<8;d++){const p=d/8;r.push([0,1].map(c=>{const[b,u,o,i]=g.map(t=>t[c]);return .5*(2*u+(-b+o)*p+(2*b-5*u+4*o-i)*p*p+(-b+3*u-3*o+i)*p*p*p)}))}}return r}function Gt(s,r,l){const a=Vt(s),g=[],d=[],p=[],c=a.map(t=>t[1]),b=Math.min(...c),u=Math.max(...c),o=Math.ceil((u-b)/3),i=20;for(let t=0;t<=o;t++){const n=b+1e-5+(u-b-2e-5)*t/o,m=[];for(let f=0;f<a.length;f++){const h=a[f],w=a[(f+1)%a.length];h[1]>n!=w[1]>n&&m.push(h[0]+(w[0]-h[0])*(n-h[1])/(w[1]-h[1]))}const v=Math.min(...m),y=Math.max(...m);for(let f=0;f<=i;f++){const h=v+(y-v)*f/i;if(g.push((h-18)/425,(250-n)/425,l===0?.017:-.019),d.push((r+h/512)/3,(l+n/544)/2),t&&f){const w=g.length/3-1,C=w-i-2;p.push(C,w-1,w,C,w,C+1)}}}return new Ce({attributes:{position:{data:new Float32Array(g)},uv:{size:2,data:new Float32Array(d)}},index:new Uint16Array(p)})}const Ot=`
in vec3 position;
in vec2 uv;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 hinge,lead;
out vec2 tex;
out vec3 worldPos;
out vec2 screenPos;
out float span;
void main(){
  float x=position.x, y=position.y;
  // A folding wing twists as the flight muscles reverse. Trailing edges
  // lag at the tip, with a particularly soft response along the moth's tails.
  // The forewing's trailing edge lies over the hindwing and carries it. Where the
  // two overlap they beat as one sheet; the hindwing's own, later beat takes over
  // only towards its trailing edge. (Beating apart there, one passed through the
  // other twice a beat, and the dark band between them jumped.)
  vec4 h=mix(lead,hinge,1.-smoothstep(-.34,-.09,y));
  float lag=h.z*(.09+.18*x)*clamp(.35-y,.0,1.);
  float rip=.012*sin(13.*y+3.*x+h.w)*x*x;
  float z=position.z+.14*x*(1.-x)-.072*x*x+.018*sin(5.*y+4.*x)*x+rip;
  float angle=h.y+lag+.12*x*h.z;
  vec3 p=vec3(h.x*(x*cos(angle)-z*sin(angle)),y,x*sin(angle)+z*cos(angle));
  vec4 w=modelMatrix*vec4(p,1.);
  worldPos=w.xyz;span=x;tex=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
  screenPos=.5+.5*gl_Position.xy/gl_Position.w;
}`,Ht=`
in vec2 tex;
in vec3 worldPos;
in vec2 screenPos;
in float span;
uniform sampler2D membranePlate;
uniform float species;
uniform vec4 hour;
uniform vec2 lamp;
uniform float aspect;
uniform vec3 cameraPosition;
out vec4 pixel;
void main(){
 vec3 p=texture(membranePlate,tex).rgb;
 vec3 v=normalize(cameraPosition-worldPos);
 vec3 n=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
 n=faceforward(n,-v,n);
 vec3 l=normalize(vec3(lamp.x*2.-1.,.12+lamp.y*.73,-.72));
 float cosine=clamp(dot(v,n),.0,1.);
 float transmission=max(0.,-dot(l,n));
 float sky=clamp(.55+.37*n.y+.15*n.x,.0,1.);
 vec2 delta=(screenPos-lamp)*vec2(aspect,1.);
 float vicinity=exp(-dot(delta,delta)*9.);
 float scatter=hour.w*(.17+.83*transmission)*(.53+.65*vicinity);
 float ripple=.5+.5*sin(6.*worldPos.x+3.*worldPos.y+1.2*sin(4.*worldPos.y-1.8*worldPos.z));
 float lit=.52+.20*sky+.39*scatter+.085*ripple-.055*span*span;
 float luminosity=dot(p,vec3(.30,.57,.13));
 float face=clamp((luminosity-.15)*2.8,0.,1.);
 vec3 colour;
 if(species<.5){
   colour=p*lit*mix(vec3(1.01,.95,.91),vec3(1.12,1.04,.90),scatter);
   colour+=face*vec3(.14,.085,.023)*transmission*hour.w*vicinity;
   colour+=vec3(.095,.036,.013)*scatter*scatter*(1.-face)*span;
 }else if(species<1.5){
   float spectral=clamp(.05+.62*cosine+.33*sin(span*7.+n.x*4.8),.0,1.);
   vec3 high=p*mix(vec3(1.48,.54,1.26),vec3(.73,1.25,1.09),spectral);
   colour=mix(p,high,face)*lit;
   colour+=face*pow(max(.0,dot(n,normalize(v+vec3(-.4,.40,.55)))),7.)*vec3(.034,.12,.17);
 }else{
   colour=p*lit*vec3(.98,1.015,1.);
   colour+=face*(.24+.76*scatter)*vec3(.075,.094,.060);
 }
 float rim=pow(1.-cosine,2.4);
 colour+=rim*(.014+.095*face)*mix(vec3(1.,.79,.48),vec3(.61,.84,.96),hour.z);
 pixel=vec4(min(vec3(1.),colour),1.);
}`,Kt=`
in vec3 position,normal,paint;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 pigment;
out vec3 worldNormal;
void main(){vec4 p=modelMatrix*vec4(position,1.);pigment=paint;worldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,Yt=`
in vec3 pigment;
in vec3 worldNormal;
uniform vec4 hour;
out vec4 pixel;
void main(){vec3 n=normalize(worldNormal);float lit=max(0.,dot(n,normalize(vec3(-.48,.68,.75))));float edge=pow(1.-abs(n.z),2.);
 pixel=vec4(pigment*(.55+.57*lit)+vec3(.11,.09,.066)*edge*(.5+.5*hour.w),1.);}`;function Xt(s){const r=s===2,l=s===0,a=r?[.62,.59,.44]:[.104,.087,.074],g=r?[.43,.39,.3]:[.073,.067,.066],d=r?[.87,.84,.67]:[.46,.39,.29],p=r?[.89,.86,.7]:[.87,.8,.65],c=new St;j(c,[[0,-.35,-.013],[0,-.315,0],[0,-.245,.014],[0,-.18,.03],[0,-.1,.042],[0,-.035,.045],[0,.035,.04]],[.005,.016,.026,.03,.034,.029,.021].map(o=>o*(r?1.25:1)),a,0,12),R(c,[0,.032,.06],[r?.065:.048,r?.113:.09,.048],a),R(c,[0,.132,.064],[r?.045:.038,.048,.038],g);for(const o of[-1,1]){R(c,[o*.029,.139,.079],[.021,.024,.016],r?[.24,.22,.19]:[.145,.134,.124]),R(c,[o*.031-.002,.146,.093],[.006,.006,.003],d),j(c,[[o*.009,.158,.066],[o*.014,.183,.078],[o*.025,.19,.082]],[.009,.005,.001],d,0,6);const i=[];for(let t=0;t<13;t++){const n=t/12;i.push([o*(.015+.07*n+.1*n*n),.151+.245*n-.069*n*n,.054+.05*Math.sin(n*Math.PI)])}if(j(c,i,i.map((t,n)=>r?.0046-.0023*n/12:.0033-.0011*n/12),g,0,6),r)for(let t=2;t<12;t++){const n=i[t],m=.035*Math.sin(t*Math.PI/13);for(const v of[-1,1])j(c,[n,[n[0]+v*o*m*.55,n[1]+m*.57,n[2]+.003],[n[0]+v*o*m,n[1]+m*.94,n[2]]],[.0027,.0024,5e-4],d,0,5)}else j(c,[i[10],i[11],i[12],[i[12][0]+o*.007,i[12][1]+.005,i[12][2]-.004]],[.0031,.007,.006,.0012],a,0,7);for(let t=0;t<3;t++){const n=.068-t*.054;j(c,[[o*.018,n,.029],[o*(.045+t*.01),n-.022,-.01],[o*(.079+t*.012),n+.016-t*.018,-.04],[o*(.117+t*.014),n-.003-t*.025,-.052]],[.006,.0048,.0033,9e-4],g,0,5)}if(l){for(const[t,n,m,v]of[[.022,.091,.006,.011],[.026,.057,.006,.012],[.03,.019,.005,.009],[.021,-.015,.005,.007],[.018,.15,.004,.006]])R(c,[o*t,n,.1],[m,v,.003],p);for(let t=0;t<5;t++)R(c,[o*.015,-.071-t*.045,.066-t*.006],[.004,.006,.002],d)}}const u=r?180:58;for(let o=0;o<u;o++){const i=o*2.39996323,t=.103*Math.sin(o*4.158),n=Math.sqrt(Math.max(.04,1-(t/.109)**2)),m=(r?.061:.044)*n*Math.cos(i),v=.06+.042*n*Math.sin(i);j(c,[[m,.035+t,v],[m*1.14,.031+t,v+.005],[m*1.19,.026+t-.01*Math.sin(o),v+.005]],[r?.0028:.0017,.0016,3e-4],o%4===0?d:a,0,4)}return c.geometry()}function Zt(){const s=new q,r=B([1,0,0,.82]),l=B([.57,.68]),a=B(1),g=B(new Me({width:1,height:1,data:new Uint8Array([203,133,72,255])})),d=new Image;let p=!0,c=0,b=-1.65;d.onload=()=>{if(!p)return;const i=g.value;g.value=new Me({width:d.naturalWidth,height:d.naturalHeight,data:d,mipmap:!0,anisotropy:4}),i.dispose()},d.src=Dt;const u=pe({vertex:Kt,fragment:Yt,uniforms:{hour:r},cull:"none"}),o=Fe.map((i,t)=>{const n=new q,m=[],v=Re[i].map((f,h)=>Gt(f,t,h)),y=new q(Xt(t),u);y.cull=!1,y.order=9;for(const f of[-1,1]){const h=[B([f,0,0,0]),B([f,0,0,0])];for(const w of[1,0]){const C=h[w],P=pe({vertex:Ot,fragment:Ht,cull:"none",uniforms:{membranePlate:g,hinge:C,lead:h[0],species:B(t),hour:r,lamp:l,aspect:a}}),x=new q(v[w],P);x.cull=!1,x.order=w===0?8:7,n.add(x),m.push({side:f,part:w,hinge:C})}}return n.add(y),s.add(n),n.visible=t===0,{group:n,joints:m,shapes:v,torso:y}});return{root:s,update(i){const t=i.time,n=Math.max(0,Fe.indexOf(i.species)),m=i.soft;i.call!==c&&(c=i.call,b=t);const v=t-b,y=Math.exp(-((v-2.65)**2)/4.5),f=We(i.aspect,.38,3.2),h=m?.15:1,w=.5+.5*Math.sin(t*.66+.9),C=We((w-.47)*2.75,0,1),P=t*[2.52,2.2,2.02][n]*It+.2*Math.sin(t*1.8)+.2,x=t*.56,L=(.76+.15*Math.min(2,f))*Math.min(1,f*1.05)*(1+.25*y),A=o[n];for(const F of o)F.group.visible=F===A;s.position=[(.06+.34*Math.sin(x*.78+.4)*h+.071*Math.sin(x*2.18)*h)*Math.min(f,2.25)-i.azimuth*.4,.05+h*(.295*Math.sin(x*.97)+.064*Math.sin(x*2.1+.9))-.18*i.elevation,-.64+.9*y+h*.17*Math.sin(x*.57)],s.scale=[L,L,L],s.rotation=[-.17+.11*Math.cos(x*.76)*h,-.19+.4*Math.sin(x*.93+.33)*h,-.42+.46*Math.sin(x*.8)*h+.09*Math.cos(x*1.95)*h],r.value=[i.dawn,i.dusk,i.night,i.power],l.value=i.sun,a.value=f;for(const{side:F,part:ee,hinge:I}of A.joints){const k=P-ee*.27+F*.035*Math.sin(t*.89),me=.086+(.5-.5*Math.cos(k))*(1-.81*C)*.91*h+.084*Math.sin(x*.61)+ee*.065;I.value=[F,me,Math.sin(k)*(.9-.65*C)*h,k*.51]}},dispose(){p=!1,d.onload=null,g.value.dispose();for(const i of o){i.torso.geometry.dispose();for(const t of i.shapes)t.dispose()}}}}const $t="/demos/scenes/assets/dawnStill-COwr-UE6.webp",Jt="/demos/scenes/assets/duskStill-qjZSA4_9.webp",Qt="/demos/scenes/assets/nightStill-od8zD70K.webp";function ea({stateOfForest:s,onMode:r,children:l}={}){return Ue(()=>{const a=[$t,Jt,Qt],g=D("loading"),d=jt(),p=Zt(),c=Lt(),b=new q().add(d.root,p.root,c.root),u={position:[0,0,5],lookAt:[0,0,0],fov:43.6,near:.05,far:90};let o,i,t,n=!1;function m(x){n||(g.set(x),J(r)(x))}function v(){if(o)return;const x=document.querySelector(".bl-world canvas");x&&!new URLSearchParams(location.search).has("gpu")&&!x.getContext("webgl2")?m("still"):x&&!o&&(t=setTimeout(()=>{o||m("still")},3500))}function y(x){if(!o)return;const L=o.canvas.clientWidth/Math.max(1,o.canvas.clientHeight),A={...x,aspect:L};d.update(A),c.update(A),p.update(A),o.invalidate("light study")}function f(x){o=x,i=new ResizeObserver(()=>y(J(s))),i.observe(o.canvas),y(J(s)),d.ready.then(()=>{n||(o.render(),requestAnimationFrame(()=>{n||m("live")}))}).catch(()=>m("still"))}const h=document.createDocumentFragment(),w=gt({object:b}),C=xt({camera:u,label:"Sun through the forest canopy with butterflies in flight",frameloop:"demand",dpr:1.3,background:"#102523",antialias:!0,onCreated:f,children:{default:[w]}});h.appendChild(C);const P=je(()=>g.get()!=="live",()=>{const x=document.createElement("img");return x.className="bl-poster",E(()=>{S(x,"src",a[J(s).phase])}),x.setAttribute("alt","A butterfly in light breaking through a forest canopy."),_e(x)});return h.appendChild(P),E(()=>{y(J(s))}),Be(()=>{t=setTimeout(v,1200)}),qe(()=>{n=!0,clearTimeout(t),i?.disconnect(),d.dispose(),c.dispose(),p.dispose()}),h},"World")}const Q=[{id:"dawn",name:"First light",species:"monarch",label:"Monarch",colour:"#f1bd72"},{id:"dusk",name:"Blue hour",species:"morpho",label:"Blue morpho",colour:"#89c3dc"},{id:"night",name:"Moonrise",species:"luna",label:"Luna moth",colour:"#bace9d"}];function ta(s=!1){return{phase:0,time:0,dawn:1,dusk:0,night:0,species:"monarch",azimuth:0,elevation:0,sun:[.57,.68],power:.82,call:0,paused:!1,soft:s,seen:[]}}function aa(s,r){if(s.paused)return s;const l=Math.min(.12,Math.max(0,r)),a=1-Math.exp(-l*(s.soft?6.8:2));return{...s,time:s.time+l,dawn:s.dawn+(+(s.phase===0)-s.dawn)*a,dusk:s.dusk+(+(s.phase===1)-s.dusk)*a,night:s.night+(+(s.phase===2)-s.night)*a}}function na(s,r){return Q[r]?{...s,phase:r,species:Q[r].species,paused:!1,call:s.call+1}:s}function oa(s){return{...s,call:s.call+1,paused:!1,seen:[...new Set([...s.seen,s.species])]}}function ia(){const r=new Map,l=new Map,a=new Set;let g=!1,d=!1,p=-1,c=-1;function b(t,n,m=!1){if(!l.has(t)){let v=At({layers:n},22050);if(m){const f=v.length-1100,h=v.slice(0,f);for(let w=0;w<1100;w++)h[w]=h[w]*w/1100+v[f+w]*(1-w/1100);v=h}l.set(t,be.sound(v,{name:"Borrowed Light / "+t,sampleRate:22050}))}return l.get(t)}function u(t,n,m,v){const y=[{wave:"sine",freq:[n*.74,n],time:.129,attack:.026,release:.095,volume:.35},{wave:"sine",freq:[n*.94,n*.77],at:.14,time:.2,attack:.022,release:.16,volume:.27}],f=b(t,y).play({volume:m,pan:v});a.add(f),f.ended.then(()=>a.delete(f))}function o(){for(const t of r.values())t.stop(.12);r.clear();for(const t of a)t.stop(.1);a.clear()}function i(t){if(!g||d||t.paused||document.hidden){r.size&&o();return}if(be.state!=="running")return;for(const[m,v,y]of[["leaves",1900,.13*t.dawn+.065*t.dusk+.018],["night air",5900,.018+.085*t.night]])r.has(m)||r.set(m,b(m,[{wave:"noise",seed:v,filter:v,highpass:m==="leaves"?125:3800,time:3.1,volume:.34}],!0).play({loop:!0,volume:0,fadeIn:.3})),r.get(m).volume=y*(.82+.18*Math.sin(t.time*.7));const n=Math.floor(t.time/4.2);n!==c&&(c=n,(t.dawn>.25||t.dusk>.4)&&u("warbler"+n%3,[2150,2670,3050][n%3],.25*t.dawn+.12*t.dusk,Math.sin(3*n)*.68)),p!==t.call&&(p>=0&&u("wing chime",990,.13,0),p=t.call)}return{async set(t){if(g=t,t)try{await be.unlock()}catch{}else o()},update:i,dispose(){d=!0,o()}}}function ma({children:s}={}){return Ue(()=>{const r=matchMedia("(prefers-reduced-motion: reduce)"),l=ia(),a=D(ta(r.matches)),g=D(!1),d=D(!1),p=D("loading"),c=D(""),b=new URLSearchParams(location.search).has("gpu");let u,o,i;const t=_t(()=>Q[a.get().phase]);function n(e){c.set(e),clearTimeout(i),i=setTimeout(()=>c.set(""),2300)}function m(e){p.set(e)}function v(){g.set(!g.get()),l.set(g.get())}function y(e){a.set(na(a.get(),e)),n(Q[e].label+" in flight")}function f(){a.set(oa(a.get())),n(t.get().label+" approaching")}function h(e){!e.isPrimary||e.button!==0||(u={id:e.pointerId,x:e.clientX,y:e.clientY,a:a.get().azimuth,h:a.get().elevation,moved:!1},e.currentTarget.setPointerCapture(e.pointerId))}function w(e){if(u?.id!==e.pointerId)return;const M=(e.clientX-u.x)/e.currentTarget.clientWidth,Z=(e.clientY-u.y)/e.currentTarget.clientHeight;Math.hypot(M,Z)>.008&&(u.moved=!0),u.moved&&a.set({...a.get(),azimuth:Math.max(-.52,Math.min(.52,u.a-M*.86)),elevation:Math.max(-.28,Math.min(.28,u.h+Z*.58))})}function C(e){if(u?.id===e.pointerId){if(!u.moved){const M=e.currentTarget.getBoundingClientRect();a.set({...a.get(),sun:[Math.max(.08,Math.min(.92,(e.clientX-M.left)/M.width)),Math.max(.1,Math.min(.93,1-(e.clientY-M.top)/M.height))]})}u=null}}function P(e){if(!(e.ctrlKey||e.altKey||e.metaKey||e.target.closest("input")||document.querySelector("dialog[open]"))){if(e.key==="Escape"){d.set(!1);return}e.repeat||("123".includes(e.key)&&e.key.length===1&&y(+e.key-1),p.get()!=="still"&&e.key.toLowerCase()==="c"&&f(),p.get()!=="still"&&e.key.toLowerCase()==="p"&&a.set({...a.get(),paused:!a.get().paused}),e.key.startsWith("Arrow")&&(e.preventDefault(),a.set({...a.get(),azimuth:Math.max(-.52,Math.min(.52,a.get().azimuth+(e.key==="ArrowRight"?.065:e.key==="ArrowLeft"?-.065:0))),elevation:Math.max(-.28,Math.min(.28,a.get().elevation+(e.key==="ArrowUp"?.045:e.key==="ArrowDown"?-.045:0)))})))}}function x(e,M){a.set({...a.get(),sun:[Math.max(.08,Math.min(.92,Number(e))),Math.max(.1,Math.min(.93,Number(M)))]})}function L(e){a.set({...a.get(),power:Math.max(0,Math.min(1,Number(e)))})}function A(e){a.set({...a.get(),soft:e.matches})}function F(){document.querySelector(".bl-notes").showModal()}const ee=ea({stateOfForest:a,onMode:m}),I=document.createElement("div");I.className="bl-world",I.appendChild(ee);const k=document.createElement("div");k.className="bl-look",k.setAttribute("tabindex","0"),k.setAttribute("role","group"),k.setAttribute("aria-label","Forest view. Drag or use the arrow keys to look around. Tap to place the light."),k.addEventListener("pointerdown",e=>{h(e)}),k.addEventListener("pointermove",e=>{w(e)}),k.addEventListener("pointerup",e=>{C(e)}),k.addEventListener("pointercancel",e=>{u=null});const ke=document.createTextNode("Clarity"),me=document.createTextNode("GL"),Ee=document.createElement("span");Ee.appendChild(me);const V=document.createElement("button");V.className="bl-brand",V.addEventListener("click",e=>{F()}),V.appendChild(ke),V.appendChild(Ee);const De=z(()=>g.get()?"Sound on":"Sound off"),te=document.createElement("button");E(()=>{S(te,"aria-pressed",g.get()?"true":"false")}),te.addEventListener("click",e=>{v()}),te.appendChild(De);const Ie=z(()=>a.get().paused?"Play":"Pause"),G=document.createElement("button");G.className="bl-flight",E(()=>{S(G,"aria-label",a.get().paused?"Resume flight":"Pause flight")}),G.addEventListener("click",e=>{a.set({...a.get(),paused:!a.get().paused})}),G.appendChild(Ie);const Ve=z(()=>d.get()?"Show controls":"Focus view"),he=document.createElement("button");he.addEventListener("click",e=>{d.set(!d.get())}),he.appendChild(Ve);const ae=document.createElement("div");ae.appendChild(te),ae.appendChild(G),ae.appendChild(he);const ne=document.createElement("header");ne.className="bl-head",ne.appendChild(V),ne.appendChild(ae);const Ge=document.createTextNode("Canopy study"),Te=document.createElement("p");Te.appendChild(Ge);const Oe=document.createTextNode("Borrowed "),He=document.createTextNode("Light"),Se=document.createElement("em");Se.appendChild(He);const fe=document.createElement("h1");fe.appendChild(Oe),fe.appendChild(Se);const Ke=z(()=>p.get()==="still"?"Still view · Choose an hour to explore the canopy.":"Drag to look around. Tap to move the light."),Ae=document.createElement("small");Ae.appendChild(Ke);const O=document.createElement("div");O.className="bl-title",O.appendChild(Te),O.appendChild(fe),O.appendChild(Ae);const Ye=wt(()=>Q,null,(e,M)=>{const Z=document.createElement("i");E(()=>Ct(Z,"background:"+e.get().colour));const vt=z(()=>e.get().name),$=document.createElement("button");return E(()=>{S($,"aria-pressed",a.get().phase===M.get()?"true":"false")}),$.addEventListener("click",sa=>{y(M.get())}),$.appendChild(Z),$.appendChild(vt),_e($)}),H=document.createElement("div");H.className="bl-hours",H.setAttribute("role","group"),H.setAttribute("aria-label","Hour of day"),H.appendChild(Ye);const Xe=document.createTextNode("Light "),W=document.createElement("input");W.setAttribute("aria-label","Light strength"),W.setAttribute("type","range"),W.setAttribute("min","0"),W.setAttribute("max","100"),E(()=>{yt(W,"value",Math.round(a.get().power*100))}),W.addEventListener("input",e=>{a.set({...a.get(),power:Number(e.target.value)/100})});const ve=document.createElement("label");ve.appendChild(Xe),ve.appendChild(W);const Ze=document.createTextNode("Call "),$e=z(()=>t.get().label.toLowerCase()),Je=document.createTextNode(" "),Qe=document.createTextNode("↗"),Pe=document.createElement("span");Pe.appendChild(Qe);const U=document.createElement("button");U.className="bl-call",U.addEventListener("click",e=>{f()}),U.appendChild(Ze),U.appendChild($e),U.appendChild(Je),U.appendChild(Pe);const oe=document.createElement("div");oe.className="bl-bottom",oe.appendChild(ve),oe.appendChild(U);const ie=document.createElement("div");ie.className="bl-instrument",ie.appendChild(H),ie.appendChild(oe);const se=document.createElement("div");se.className="bl-controls",se.appendChild(O),se.appendChild(ie);const et=je(()=>!!c.get()&&!d.get(),()=>{const e=z(()=>c.get()),M=document.createElement("div");return M.className="bl-notice",M.setAttribute("role","status"),M.appendChild(e),_e(M)}),tt=document.createTextNode("×"),re=document.createElement("button");re.setAttribute("aria-label","Close notes"),re.addEventListener("click",e=>{e.currentTarget.closest("dialog").close()}),re.appendChild(tt);const at=document.createTextNode("Borrowed Light"),ze=document.createElement("h2");ze.appendChild(at);const nt=document.createTextNode("Three encounters under a forest canopy. Choose an hour and call the butterfly into the light. Keys 1–3 change the hour, C calls a visitor and P pauses flight."),Ne=document.createElement("p");Ne.appendChild(nt);const ot=document.createTextNode("Rendered live in Clarity GL, with sound from Clarity Audio. "),it=document.createTextNode("Open in "),st=z(b?"WebGL2":"WebGPU"),rt=document.createTextNode(" ↗"),K=document.createElement("a");S(K,"href",location.pathname+(b?"":"?gpu")),K.appendChild(it),K.appendChild(st),K.appendChild(rt);const ge=document.createElement("p");ge.appendChild(ot),ge.appendChild(K);const lt=document.createTextNode("Inspiration · "),ct=document.createTextNode("Yuri Artiukh · Forest light ↗"),Y=document.createElement("a");Y.setAttribute("href","https://x.com/threejs/status/2128478520854896650"),Y.setAttribute("target","_blank"),Y.setAttribute("rel","noopener noreferrer"),Y.appendChild(ct);const xe=document.createElement("p");xe.appendChild(lt),xe.appendChild(Y);const dt=document.createTextNode("The canopy is a photograph: Greg Zaal’s "),ut=document.createTextNode("Mossy Forest"),X=document.createElement("a");X.setAttribute("href","https://polyhaven.com/a/mossy_forest"),X.setAttribute("target","_blank"),X.setAttribute("rel","noopener noreferrer"),X.appendChild(ut);const pt=document.createTextNode(" from Poly Haven (CC0). The wings are our own paintings and geometry."),le=document.createElement("p");le.appendChild(dt),le.appendChild(X),le.appendChild(pt);const mt=document.createTextNode("Clarity.js showcase"),we=document.createElement("a");we.setAttribute("href","/showcase"),we.appendChild(mt);const ht=document.createTextNode(" · "),ft=document.createTextNode("Visit Coral Passage →"),ye=document.createElement("a");ye.setAttribute("href","/demos/CoralPassage.html"),ye.appendChild(ft);const ce=document.createElement("p");ce.appendChild(we),ce.appendChild(ht),ce.appendChild(ye);const T=document.createElement("dialog");T.className="bl-notes",T.setAttribute("aria-label","Field notes"),T.appendChild(re),T.appendChild(ze),T.appendChild(Ne),T.appendChild(ge),T.appendChild(xe),T.appendChild(le),T.appendChild(ce);const _=document.createElement("article");return E(()=>bt(_,"bl"+(d.get()?" bl-focus":"")+(p.get()==="still"?" bl-still":""))),E(()=>{S(_,"data-render",p.get())}),E(()=>{S(_,"data-hour",t.get().id)}),E(()=>{S(_,"data-species",a.get().species)}),E(()=>{S(_,"data-call",a.get().call)}),E(()=>{S(_,"data-time",a.get().time.toFixed(2))}),_.appendChild(I),_.appendChild(k),_.appendChild(ne),_.appendChild(se),_.appendChild(et),_.appendChild(T),Be(()=>{o=kt(e=>{!document.hidden&&!document.querySelector("dialog[open]")&&a.set(aa(a.get(),e)),l.update(a.get())}),window.addEventListener("keydown",P),r.addEventListener("change",A)}),qe(()=>{o?.(),clearTimeout(i),l.dispose(),window.removeEventListener("keydown",P),r.removeEventListener("change",A)}),_.__clarity_ai__={component:"Experience",readable:{s:()=>{const e=ue(a.get());return N({type:"read",component:"Experience",field:"s",value:e}),e},mode:()=>{const e=ue(p.get());return N({type:"read",component:"Experience",field:"mode",value:e}),e}},snapshot:()=>{const e={s:ue(a.get()),mode:ue(p.get())};return N({type:"snapshot",component:"Experience",value:e}),e},read(e){if(Object.prototype.hasOwnProperty.call(this.readable,e))return this.readable[e]();Mt("Experience",e,"read")},actionable:{choose:(...e)=>(N({type:"act",component:"Experience",action:"choose",args:e}),de(()=>y(...e))),call:(...e)=>(N({type:"act",component:"Experience",action:"call",args:e}),de(()=>f(...e))),light:(...e)=>(N({type:"act",component:"Experience",action:"light",args:e}),de(()=>x(...e))),power:(...e)=>(N({type:"act",component:"Experience",action:"power",args:e}),de(()=>L(...e)))},act(e,...M){if(Object.prototype.hasOwnProperty.call(this.actionable,e))return this.actionable[e](...M);throw N({type:"unknown_action",component:"Experience",action:e}),new Error("[Clarity AI] Unknown action '"+e+"' on Experience. Declared: choose, call, light, power")},params:{},batch(e){return e(this)},forbidden:[]},_},"Experience")}export{ma as Experience,ma as default};
