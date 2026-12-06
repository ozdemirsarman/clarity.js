import{a as Lt,s as K,d as ge,e as r,b as u,c as Ye,g as S,i as zt,j as At,l as V,x as at,m as It,y as D,z as Rt,v as Gt,h as ae,f as Ht}from"./Scene-DoSXU_Wf.js";import{W as Xt}from"./World-xJ075lIt.js";import{l as Yt}from"./pack-DBj5YB0I.js";import{p as F,s as jt,b as we,v as Dt}from"./graphics-BXfy5bke.js";import{a as Be,r as Ft}from"./audio-C4-km5kM.js";const Ut="/demos/scenes/assets/airships-CqXtZb6U.webp",Vt=Ut,rt=1.5;function Wt(v){const l=2*v-1;return .795-.057*l*l-.004*(v-.5)}const Bt=`
float cwPatch(vec2 p, vec2 center, vec2 radius) {
 vec2 d=(p-center)/radius;
 return 1.-smoothstep(.59,1.,dot(d,d));
}
float cwLine(vec2 p,vec2 a,vec2 b,float radius) {
 vec2 delta=b-a;
 vec2 q=p-a-delta*clamp(dot(p-a,delta)/dot(delta,delta),0.,1.);
 return 1.-smoothstep(radius*.38,radius,length(q));
}
vec2 cwHinge(vec2 p,vec2 pivot,float angle) {
 vec2 d=p-pivot;
 return vec2(d.x*cos(angle)-d.y*sin(angle),d.x*sin(angle)+d.y*cos(angle))+pivot-p;
}
float cwBlink(float t,float offset) {
 float f=mod(t+offset,4.71);
 return smoothstep(.0,.095,f)*(1.-smoothstep(.104,.238,f));
}
vec2 cwEye(vec2 p,vec2 at,vec2 radius,float blink) {
 vec2 d=p-at;
 float mask=cwPatch(p,at,radius);
 // Squeeze the painted open eye into its lash and restore the open line after the blink.
 return vec2(0.,d.y*1.77*blink*mask);
}
float cwRail(float x) {
 float u=x*2.-1.;
 return .795-.057*u*u-.004*(x-.5);
}
vec3 cwVessel(vec3 color,vec2 xy,vec2 origin,vec2 size,vec2 slot,float tilt) {
 vec2 q=xy-origin;
 vec2 center=size*.5;
 vec2 turned=q+cwHinge(q,center,tilt);
 if(turned.x<=.01||turned.y<=.01||turned.x>=size.x-.01||turned.y>=size.y-.01)return color;
 vec4 flight=textureLod(airshipRig,(slot+clamp(turned,vec2(.5),size-.5))/vec2(256.,128.),0.);
 vec2 edge=min(turned,size-turned);flight.a*=smoothstep(.45,2.,min(edge.x,edge.y));
 return mix(color,flight.rgb,flight.a);
}
vec3 movingPort(vec2 p,float t,float service,float celebration,float guest,float voyage,float vesselOpacity){
 vec2 size=vec2(1536.,1024.);
 vec2 xy=p*size;
 float serve=clamp(service,0.,1.),party=clamp(celebration,0.,1.);
 float pandaGreet=serve*(1.-step(.49,abs(guest)));
 float hareGreet=serve*(1.-step(.49,abs(guest-1.)));
 float mothGreet=serve*(1.-step(.49,abs(guest-2.)));
 vec2 q=xy;

 // Turn the neck around its base while the beak and brow share the same rigid motion.
 float neck=cwPatch(xy,vec2(678.,285.),vec2(160.,131.));
 float bill=cwLine(xy,vec2(746.,317.),vec2(798.,469.),27.);
 float crest=cwLine(xy,vec2(550.,267.),vec2(718.,185.),43.);
 float egret=max(neck,max(bill,crest));
 float chop=.5+.5*sin(t*2.68+.38*sin(t*.47));
 float nod=.018+.028*sin(t*1.14)+.028*chop-serve*.103;
 q+=cwHinge(xy,vec2(635.,437.),nod)*egret;
 q.y+=cwPatch(xy,vec2(590.,471.),vec2(197.,99.))*2.2*sin(t*1.17);

 // The near wing feathers and knife rise together; the planted cutting board stays fixed.
 float wrist=max(cwPatch(xy,vec2(542.,556.),vec2(93.,67.)),
                 cwLine(xy,vec2(594.,580.),vec2(644.,645.),13.));
 float stroke=.009+.071*chop+.157*serve;
 q+=cwHinge(xy,vec2(433.,522.),stroke)*wrist;
 float otherWing=cwPatch(xy,vec2(757.,609.),vec2(84.,54.));
 q.x+=otherWing*(2.8*sin(t*1.3)+8.2*serve);
 q.y+=otherWing*(2.5*cos(t*1.19)+7.7*serve);

 // The mail pilot tips her goggles, the hare looks down from the chart,
 // and the moth pivots the wings independently of its book.
 float panda=cwPatch(xy,vec2(228.,399.),vec2(151.,117.));
 q+=cwHinge(xy,vec2(219.,477.),.015*sin(t*1.09)-.108*pandaGreet)*panda;
 q.y+=(1.6*sin(t*.94)+1.6*pandaGreet)*cwPatch(xy,vec2(160.,574.),vec2(136.,90.));
 q.y+=cwEye(q,vec2(276.,413.),vec2(14.,8.),cwBlink(t,.9)).y;
 float hare=cwPatch(xy,vec2(1036.,396.),vec2(83.,77.));
 q+=cwHinge(xy,vec2(1057.,462.),.032*sin(t*.79)+.112*hareGreet)*hare;
 float leftEar=cwLine(xy,vec2(1030.,361.),vec2(1065.,233.),25.);
 float rightEar=cwLine(xy,vec2(1050.,365.),vec2(1144.,259.),23.);
 q+=cwHinge(xy,vec2(1030.,368.),.020*sin(t*1.7)+.046*hareGreet)*leftEar;
 q+=cwHinge(xy,vec2(1044.,370.),.027*sin(t*1.45+.9)-.052*hareGreet)*rightEar;
 q.y+=cwEye(q,vec2(1035.,380.),vec2(14.,8.),cwBlink(t,2.35)).y;
 q.y+=cwPatch(xy,vec2(1076.,536.),vec2(112.,50.))*(1.7*sin(t*1.11)+4.4*hareGreet);
 float wingL=cwPatch(xy,vec2(1265.,412.),vec2(84.,90.));
 float wingR=cwPatch(xy,vec2(1463.,366.),vec2(112.,112.));
 float flap=.012+.021*sin(t*.85);
 q+=cwHinge(xy,vec2(1342.,439.),flap+.085*mothGreet)*wingL;
 q+=cwHinge(xy,vec2(1378.,424.),-flap-.078*mothGreet)*wingR;
 q+=cwHinge(xy,vec2(1364.,499.),.015*sin(t*1.25)-.063*mothGreet)*cwPatch(xy,vec2(1356.,437.),vec2(73.,69.));
 q.y+=cwEye(q,vec2(1369.,425.),vec2(17.,8.),cwBlink(t,3.4)).y;

 // Wind travels along free fabric edges and lantern tassels from their fastenings.
 float flag=cwPatch(xy,vec2(349.,198.),vec2(65.,27.))*smoothstep(285.,343.,xy.x);
 q.y+=flag*(3.4*sin(xy.x*.067-t*2.8)+1.5*sin(xy.x*.1-t*3.2));
 float hanging=cwPatch(xy,vec2(492.,273.),vec2(22.,43.))+
               cwPatch(xy,vec2(880.,270.),vec2(22.,51.))+
               cwPatch(xy,vec2(1219.,250.),vec2(20.,48.));
 q.x+=hanging*(2.65*sin(t*1.53+xy.y*.019)+.90*sin(t*2.3));
 float awning=cwPatch(xy,vec2(120.,134.),vec2(105.,80.))+cwPatch(xy,vec2(1468.,146.),vec2(82.,87.));
 q.y+=awning*2.2*sin(xy.x*.032-t*1.69);

 // Slow movement in the distant cloud banks leaves the hard building and lantern outlines stationary.
 float cloud=cwPatch(xy,vec2(592.,157.),vec2(56.,67.))+
             cwPatch(xy,vec2(881.,381.),vec2(72.,61.))+
             cwPatch(xy,vec2(1262.,306.),vec2(77.,44.));
 q.x+=cloud*(3.3*sin(t*.13)+1.9*sin(t*.21+.78));
 vec3 c=texture(pavilion,clamp(q/size,vec2(.0001),vec2(.9999))).rgb;

 // Move the blue ceramic links under the plates, wrapping through a matched tile period.
 // The timber edge and gilded rail come from the original, unshifted artwork.
 float lane=(p.y-cwRail(p.x));
 float belt=1.-smoothstep(.032,.041,abs(lane));
 if(belt>.001){
   float x0=.318,x1=.624;
   float tileX=x0+mod(p.x-x0-t*.032,x1-x0);
   vec2 bandUV=vec2(tileX,cwRail(tileX)+lane);
   vec3 moving=textureLod(pavilion,bandUV,0.).rgb;
   float seam=1.-smoothstep(x0,x0+.011,tileX);
   float wrapUV=x1+tileX-x0;
   moving=mix(moving,textureLod(pavilion,vec2(wrapUV,cwRail(wrapUV)+lane),0.).rgb,seam);
   // Keep the broad light pools and depth of the fixed station, move its fine grout and glaze.
   vec3 replacement=moving*(.87+.24*clamp((1.-p.x)*.93,0.,1.));
   c=mix(c,replacement,belt*.94);
 }

 // Painted independent airship cutouts pass behind the practical lanterns.
 vec2 airXY=xy;
 float skyline=1.-max(cwPatch(xy,vec2(884.,111.),vec2(135.,110.)),
                     cwPatch(xy,vec2(1220.,174.),vec2(72.,64.)));
 vec3 flying=cwVessel(c,airXY,
   vec2(1013.+31.*sin(t*.115)+voyage*400.,65.+5.3*sin(t*.26)-voyage*142.),vec2(162.,116.),vec2(0.),.022*sin(t*.24));
 flying=mix(c,flying,vesselOpacity);
 flying=cwVessel(flying,airXY,
   vec2(950.-35.*sin(t*.106+.05),175.+4.9*sin(t*.28+.28)),vec2(90.,59.),vec2(164.,0.),-.023*sin(t*.24+.5));
 c=mix(c,flying,skyline);

 // Steam issues from the vent in the specific copper cooker, behind the metal lid.
 float rise=531.-xy.y;
 if(rise>0.&&rise<102.){
  float steam=0.;
  for(int j=0;j<3;j++){
   float k=float(j);
   float center=1201.+(1.8+.073*rise)*sin(rise*.060-t*.94+k*1.05)+.034*rise;
   float spread=1.7+.025*rise+k*.4;
   float ribbon=(xy.x-center)/spread;
   steam+=exp(-ribbon*ribbon)*smoothstep(0.,13.,rise)*(1.-smoothstep(34.,101.,rise))*(.58+.37*sin(rise*.070-t*1.23+k));
  }
  c=mix(c,vec3(.98,.939,.833),clamp(steam*.13,0.,.38));
 }
 float glow=cwPatch(xy,vec2(883.,112.),vec2(141.,121.))+
            cwPatch(xy,vec2(493.,164.),vec2(85.,78.))+
            cwPatch(xy,vec2(1218.,172.),vec2(74.,67.));
 c+=vec3(.049,.026,.011)*glow*(.5+.27*sin(t*1.48)+.16*sin(t*2.73)+party*.8);
 return clamp(c,0.,1.);
}
vec3 environmentColor(vec2 p,float t,float service,float celebration,float guest){return movingPort(p,t,service,celebration,guest,0.,1.);}
`,lt=rt*.53,st=377/384;function Ot(v,l){if(!l||l[3]<0||l[2]<=0)return!1;const p=l[2],H=(v[0]-l[0])/p,Y=(v[1]-l[1])/(p*lt)+st-.517;return(H/.495)**2+(Y/.473)**2<=1}const Kt=`
vec3 paintedPlate(vec3 col, vec2 p, vec4 item,float reverseArt) {
  if (item.w < 0. || item.z <= 0.) return col;
  float width = item.z;
  vec2 at = (p - item.xy) / vec2(width, width * ${lt.toFixed(6)})
          + vec2(.5, ${st.toFixed(6)});
  if (at.x < -.11 || at.x > 1.11 || at.y < -.01 || at.y > 1.21) return col;

  // Two penumbras ground the foot of the dish on the slatted carrier.
  vec2 footprint = (at - vec2(.518,.92)) / vec2(.425,.108);
  vec2 contact = (at - vec2(.5,.925)) / vec2(.329,.064);
  float shade = .24 * exp(-1.7 * dot(footprint,footprint))
              + .23 * exp(-1.6 * dot(contact,contact));
  col *= vec3(1.) - shade * vec3(.81,.86,.91);

  if (at.x < 0. || at.x >= 1. || at.y < 0. || at.y >= 1.) return col;
  float artX=mix(at.x,1.-at.x,reverseArt);
  vec2 tc = vec2((item.w + artX) / 3., at.y);
  vec4 enamel = textureLod(foodAtlas, tc, .85);

  // The glazed rim catches amber light as it moves under the lanterns.
  float lamp = .5 + .5*cos((p.x-.215)*16.);
  float rim = smoothstep(.70,.92,at.y);
  vec3 lit = enamel.rgb * vec3(.955+.055*lamp, .954+.033*lamp, .947+.010*lamp);
  lit += vec3(.024,.015,.006) * lamp * rim;
  return mix(col, lit, enamel.a);
}

vec3 drawPlate(vec3 col,vec2 p,vec4 item){return paintedPlate(col,p,item,0.);}
vec3 drawDishes(vec3 color, vec2 p) {
  color = drawPlate(color, p, item0);
  color = drawPlate(color, p, item1);
  color = drawPlate(color, p, item2);
  color = paintedPlate(color,p,item3,1.);
  color = paintedPlate(color,p,item4,1.);
  return paintedPlate(color,p,item5,1.);
}
`,dt="/demos/scenes/assets/pavilion-CkUxJhN6.webp",$t="/demos/scenes/assets/dishes-1KVytsit.webp",Jt=[1.03,.99,1.05,.96,1.04,.98],Zt=[[.128,.69],[.603,.701],[.909,.653]],Qt=[.326,.587,.778],Pe=()=>[0,0,0,-1],Me=1.23,en=`
in vec2 uv;
uniform sampler2D pavilion,airshipRig,foodAtlas;
uniform vec4 framing,signalState,wrongMark,itinerary,livery;
uniform vec4 item0,item1,item2,item3,item4,item5,delivery0,delivery1,delivery2;
out vec4 pixel;
`+Bt+Kt+`
float cwTwinkle(vec2 p){vec2 a=abs(p);return (1.-smoothstep(.0,1.,a.x+a.y))*(1.-smoothstep(.0,.22,min(a.x,a.y)));}
void main(){
 vec2 p=framing.xy+(uv-.5)*framing.zw;
 float t=signalState.x,service=signalState.y,celebration=signalState.z;
 vec3 c=movingPort(clamp(p,0.,1.),t,service,celebration,signalState.w,itinerary.x,itinerary.y);
 c=drawDishes(c,p);
 c=paintedPlate(c,p,delivery0,livery.x);c=paintedPlate(c,p,delivery1,livery.y);c=paintedPlate(c,p,delivery2,livery.z);
 if(wrongMark.w>.01){
  vec2 q=(p-wrongMark.xy)/vec2(wrongMark.z*.53,wrongMark.z*.23);
  float r=length(q);float ink=1.-smoothstep(.022,.068,abs(r-1.));
  c=mix(c,vec3(.97,.56,.22),ink*wrongMark.w*.80);
 }
 if(celebration>.001){
  for(int j=0;j<18;j++){
   float id=float(j),speed=.085+.004*mod(id,8.);
   float cycle=fract(t*speed+id*.61803);
   vec2 site=vec2(fract(id*.7564+.057*sin(t*.32+id)+.072*cycle),.045+cycle*.71);
   vec2 d=(p-site)/vec2(.0025+.0016*mod(id,3.),.004+.0015*mod(id,4.));
   float spark=cwTwinkle(d)*sin(cycle*3.14159)*celebration;
   c=mix(c,mix(vec3(1.,.88,.47),vec3(1.,.69,.64),fract(id*.32)),spark*.83);
  }
 }
 pixel=vec4(c,1.);
}
`;function tn(){const v=Array.from({length:6},()=>F(Pe())),l=Array.from({length:3},()=>F(Pe())),p=F([.5,.5,1,1]),H=F([0,0,0,0]),Y=F([0,0,0,0]),$=F([0,1,0,0]),k=F([0,0,0,0]),f=F(null),s=F(null),A=F(null),P={framing:p,signalState:H,wrongMark:Y,itinerary:$,livery:k,pavilion:f,airshipRig:s,foodAtlas:A};v.forEach((c,d)=>{P["item"+d]=c}),l.forEach((c,d)=>{P["delivery"+d]=c});const I=jt("Cloudwake • the kaiten counter",en,P);let T=!1,n=0,L=0,U=0,o=-1/0,a=-1/0,g=.49,m=-1/0,y=-1,R=0,_=1,ye=!0,qe=-1/0;const q=new Map,xe=[];async function be(c,d){const h=await Yt(c,{srgb:!1,wrap:"clamp",filter:"linear",anisotropy:2});T?h.dispose():d.value=h}const je=Promise.all([be(dt,f),be($t,A),be(Vt,s)]);function i(c){return Math.floor((R+.13+c*Me/6)/Me)}function ce(c){const d=R+.13+c*Me/6,h=d-Math.floor(d/Me)*Me-.108;return[h,Wt(h)+.019,(.115+.018*(1-Math.min(1,Math.abs(2*h-1))))*Jt[c],(c+_-1)%3]}function ke(c){let d=-1,h=1/0;for(let C=0;C<v.length;C++){const N=v[C].value;if(N[3]!==c)continue;const z=Math.abs(N[0]-p.value[0]);z<h&&(h=z,d=C)}return d}return{root:I.node,ready:je,update(c,d){n=c.time,R+=c.dt*.032;const h=c.aspect,C=h/rt,N=c.zoom||1,z=Math.min(1,C)/N,W=Math.min(1,1/C)/N,Ne=n-o<1.35?U:Math.min(L,2),Se=h<1.2?L===3&&n-o>2.4?.49:Qt[Ne]:.5;ye?(g=Se,ye=!1):g+=(Se-g)*(1-Math.exp(-Math.max(0,c.dt)*2.2));const De=we(g+c.yaw*.34,z/2,1-z/2),Te=we(.534-c.pitch*.18,W/2,1-W/2);p.value=[De,Te,z,W];for(let M=0;M<6;M++)v[M].value=q.get(M)===i(M)?Pe():ce(M);for(let M=0;M<3;M++){const X=xe[M];if(!X){l[M].value=Pe();continue}const ie=we((n-X.at)/1.04,0,1),re=ie*ie*(3-2*ie),le=Zt[M];l[M].value=[X.from[0]+(le[0]-X.from[0])*re,X.from[1]+(le[1]-X.from[1])*re-.087*Math.sin(ie*Math.PI),X.from[2]+(.079-X.from[2])*re,X.kind]}const Le=n-o,ze=Le<1.8?Math.sin(Math.PI*Le/1.8):0,J=n-a,Ae=J<8?Math.min(1,J*1.9)*Math.min(1,(8-J)*.55):0;H.value=[n,ze,Ae,U];const Ie=Number.isFinite(a),_e=Ie?we((J-.65)/5.2,0,1):we((n-qe)/3.8,0,1),oe=_e*_e*(3-2*_e);$.value=Ie?[oe,we((1-oe)*3.1,0,1),0,0]:[-.32*(1-oe),Math.min(1,.12+oe*2.8),0,0];const j=n-m,Z=y>=0?v[y].value:Pe();Y.value=[Z[0],Z[1]-Z[2]*.2,Z[2],Z[3]>=0&&j<1.1?1-j/1.1:0],Dt(d,h,42,[0,0,4],[0,0,0])},tap(c,d){const h=p.value,C=[h[0]+(c-.5)*h[2],h[1]+(d-.5)*h[3]];for(let N=5;N>=0;N--)if(v[N].value[3]>=0&&Ot(C,v[N].value))return{kind:v[N].value[3],slot:N};return null},miss(c,d){y=d>=0?d:ke(c),m=n},serve(c,d,h){const C=h>=0?h:ke(c),N=C>=0?[...v[C].value]:[p.value[0],.804,.132,c];C>=0&&q.set(C,i(C)),k.value=k.value.map((z,W)=>W===d?+(C>=3):z),xe[d]={at:n,from:N,kind:c},L=d+1,U=d,o=n,L===3&&(a=n),m=-1/0},reset(c){qe=n,ye=!0,_=c,L=0,U=0,xe.length=0,q.clear(),o=-1/0,a=-1/0,m=-1/0},dispose(){T=!0,f.value?.dispose(),s.value?.dispose(),A.value?.dispose(),I.dispose()}}}const ct=22050;function nn(){const v=new Map,l=new Set;let p=null,H=!1,Y=!1,$=!1,k=0,f=-1,s=-1;function A(o,a,g=!1){if(!v.has(o)){let m=Ft({layers:a},ct);if(g){const R=m.slice(0,m.length-1200);for(let _=0;_<1200;_++)R[_]=m[R.length+_]*(1-_/1200)+R[_]*_/1200;m=R}v.set(o,Be.sound(m,{name:"Cloudwake / "+o,sampleRate:ct}))}return v.get(o)}function P(){p?.stop(.09),p=null;for(const o of l)o.stop(.07);l.clear()}function I(){return!$&&H&&!Y&&!document.hidden&&Be.state==="running"}function T(o,a,g=.5,m=0){if(!I())return;const y=A(o,a).play({volume:g,pan:m});l.add(y),y.ended.then(()=>l.delete(y))}function n(){!I()||p||(p=A("cloud harbour",[{wave:"noise",seed:412,time:5.8,highpass:54,filter:540,volume:.33},{wave:"noise",seed:233,time:5.8,highpass:670,filter:1750,volume:.1},{wave:"sine",freq:82.4,time:5.8,volume:.036}],!0).play({loop:!0,volume:.28,pan:-.1,fadeIn:.5}))}function L(o,a,g){const m=a.flatMap(([y,R])=>[{wave:"sine",freq:[y*1.008,y],time:1.08,at:R,attack:.007,release:.98,volume:.48},{wave:"triangle",freq:y*2.51,time:.18,at:R,attack:.002,release:.176,volume:.1}]);T(o,m,g)}function U(o,a){if(o==="wrong"){T("wood",[{wave:"triangle",freq:[260,163],time:.105,release:.1,volume:.4},{wave:"noise",seed:33,filter:1650,time:.032,release:.029,volume:.24}],.48);return}if(o==="complete"){L("boarding bells",[[440,0],[554.37,.13],[659.25,.27],[880,.45]],.52),T("airship whistle",[{wave:"sine",freq:[292,345],at:.62,time:1.45,attack:.32,release:.84,volume:.34},{wave:"triangle",freq:[437,515],at:.68,time:1.24,attack:.27,release:.86,filter:900,volume:.12}],.36,.48);return}if(o==="depart"){L("departure",[[659.25,0],[440,.27]],.44);return}const g=[440,493.88,554.37][a]||440;L("porcelain "+a,[[g,0],[g*1.5,.115]],.43)}return{async enable(o){H=o;const a=++k;if(!o){P();return}try{await Be.unlock()}catch{}a===k&&n()},pause(o){Y=o||document.hidden,Y?P():n()},tick(o){if(!I())return;n();const a=Math.floor(o/1.125),g=Math.floor((2.68*o+.38*Math.sin(.47*o)-1.57)/(2*Math.PI));if(s!==g&&(s=g,T("knife on hinoki",[{wave:"noise",seed:22,filter:1600,time:.043,release:.041,volume:.31},{wave:"triangle",freq:[390,180],time:.065,release:.063,volume:.18}],.21,-.18)),a===f)return;f=a;const m=[220,0,329.63,0,293.66,0,0,246.94,0,0,369.99,0,329.63,0,0,0],y=m[a%m.length];y&&T("harp "+y,[{wave:"triangle",freq:[y*1.012,y],time:.83,attack:.006,release:.79,filter:1400,volume:.32},{wave:"sine",freq:y*2,time:.36,release:.35,volume:.12}],.21,a%3*.15-.15)},cue:U,dispose(){$=!0,++k,P(),v.clear()}}}const ot=[{en:"Salmon nigiri",tr:"Somon nigiri",short:["Salmon","Somon"]},{en:"Tamago nigiri",tr:"Tamago nigiri",short:["Tamago","Tamago"]},{en:"Cucumber maki",tr:"Salatalık maki",short:["Maki","Maki"]}],Oe=[{name:"Aki",role:["Mail pilot","Posta pilotu"]},{name:"Nao",role:["Mapmaker","Haritacı"]},{name:"Lune",role:["Astronomer","Gökbilimci"]}],it=[[0,1,2],[2,0,1],[1,2,0],[0,2,1],[1,0,2],[2,1,0]];function an(v,l){return l>=Oe.length?-1:it[(v-1)%it.length][l]}const cn="/demos/scenes/assets/salmon-CjkA8Vko.webp",on="/demos/scenes/assets/tamago-MEPcmR62.webp",rn="/demos/scenes/assets/maki-TP-dlMKW.webp",ln="/demos/scenes/assets/aki-CrHyJg18.webp",sn="/demos/scenes/assets/nao-C0f0wIxU.webp",dn="/demos/scenes/assets/lune-DghRXy7-.webp";function fn({children:v}={}){return Lt(()=>{const l=tn(),p=nn(),H=matchMedia("(prefers-reduced-motion: reduce)"),Y=[ln,sn,dn],$=[cn,on,rn],k=K(!1),f=K("loading"),s=K(0),A=K(1),P=K("ready"),I=K(!1),T=K(!1),n=K({paused:H.matches,soft:H.matches,zoom:1,yaw:0,pitch:0}),L=Rt(()=>an(A.get(),s.get()));let U=!1,o,a=null,g=null,m,y=!1,R=!1;const _=new Map,ye=()=>l,qe={update(e){p.pause(e.paused),p.tick(e.time)}};function q(e){n.set({...n.get(),...e}),p.pause(n.get().paused)}function xe(e){R||f.set(e)}function be(e){o=e}function je(){}function i(e,t){return k.get()?t:e}function ce(e,t=-1){if(f.get()!=="live"||s.get()>=3)return;n.get().paused&&q({paused:!1});const b=!U&&!T.get();b&&T.set(!0);function E(w){b?p.enable(!0).then(()=>p.cue(w,e)):p.cue(w,e)}if(e!==L.get()){l.miss(e,t),P.set("wrong"),E("wrong");return}l.serve(e,s.get(),t),s.set(s.get()+1),P.set(s.get()===3?"complete":"served"),E(P.get())}function ke(){f.get()!=="live"||s.get()!==3||(A.set(A.get()+1),l.reset(A.get()),s.set(0),P.set("ready"),q({paused:!1,zoom:1,yaw:0,pitch:0}),p.cue("depart",0))}function c(){f.get()==="live"&&q({paused:!n.get().paused})}function d(){U=!0,T.set(!T.get()),p.enable(T.get()),p.pause(n.get().paused)}function h(){k.set(!k.get()),document.documentElement.lang=k.get()?"tr":"en"}function C(){m?.open||(m=document.querySelector(".cw-guide"),y=n.get().paused,q({paused:!0}),m.showModal())}function N(){q({paused:y}),m=null}function z(e,t,b){return Math.min(b,Math.max(t,e))}function W(){const[e,t]=_.values();return Math.max(1,Math.hypot(e[0]-t[0],e[1]-t[1]))}function Ne(e){const t=e.currentTarget.getBoundingClientRect();return[(e.clientX-t.left)/t.width,(e.clientY-t.top)/t.height]}function Se(e){if(!(f.get()!=="live"||e.button!==0)){if(e.currentTarget.setPointerCapture(e.pointerId),_.set(e.pointerId,[e.clientX,e.clientY]),_.size===2){g={d:W(),z:n.get().zoom},a=null;return}a={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:n.get().yaw,pitch:n.get().pitch,moved:!1}}}function De(e){if(!_.has(e.pointerId)){e.pointerType==="mouse"&&f.get()==="live"&&e.currentTarget.classList.toggle("cw-over",!!l.tap(...Ne(e)));return}if(_.set(e.pointerId,[e.clientX,e.clientY]),g&&_.size===2){q({zoom:z(g.z*W()/g.d,1,1.75)});return}if(!a||e.pointerId!==a.id)return;const t=e.clientX-a.x,b=e.clientY-a.y;Math.abs(t)+Math.abs(b)>5&&(a.moved=!0),a.moved&&q({yaw:z(a.yaw-t/e.currentTarget.clientWidth*1.95,-2.2,2.2),pitch:z(a.pitch+b/e.currentTarget.clientHeight*1.45,-1.2,1.2)})}function Te(e,t=!1){if(_.delete(e.pointerId),_.size<2&&(g=null),a?.id!==e.pointerId)return;const b=!a.moved&&!t;if(a=null,b){const E=Ne(e),w=o?.tap(E[0],E[1]);w&&ce(w.kind,w.slot)}}function Le(e){e.preventDefault(),q({zoom:z(n.get().zoom-Math.sign(e.deltaY)*.085,1,1.75)})}function ze(e){if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||m?.open)return;const t=e.key.toLowerCase();if(t==="escape"){I.set(!1);return}if(t==="f"){I.set(!I.get());return}if(t==="i"){C();return}if(t==="m"){d();return}if(t==="p"){c();return}if(f.get()==="live"){if(/^[1-3]$/.test(t)){ce(Number(t)-1);return}if(t==="home"){e.preventDefault(),q({zoom:1,yaw:0,pitch:0});return}t.startsWith("arrow")&&(e.preventDefault(),q(t==="arrowleft"||t==="arrowright"?{yaw:z(n.get().yaw+(t==="arrowright"?.25:-.25),-2.2,2.2)}:{pitch:z(n.get().pitch+(t==="arrowup"?.18:-.18),-1.2,1.2)}))}}function J(){p.pause(n.get().paused)}function Ae(e){q({soft:e.matches,paused:e.matches||n.get().paused})}function Ie(e){ce(Math.floor(Number(e)))}const _e=Xt({factory:ye,title:"Cloudwake Sushi",settings:n,onMode:xe,onStatus:je,onBridge:be,audio:qe}),oe=ge(()=>f.get()!=="live",()=>{const e=document.createElement("div");return e.className="cw-poster",Gt(e,"background-image:url("+dt+")"),ae(e)}),j=document.createElement("div");j.className="cw-touch",j.addEventListener("pointerdown",e=>{Se(e)}),j.addEventListener("pointermove",e=>{De(e)}),j.addEventListener("pointerup",e=>{Te(e)}),j.addEventListener("pointercancel",e=>{Te(e,!0)}),j.addEventListener("wheel",e=>{Le(e)});const Z=document.createTextNode("C"),M=document.createElement("i");M.setAttribute("aria-hidden","true"),M.appendChild(Z);const X=document.createTextNode("Clarity"),ie=document.createTextNode("GL"),re=document.createElement("sup");re.appendChild(ie);const le=document.createElement("span");le.appendChild(X),le.appendChild(re);const Re=document.createElement("div");Re.className="cw-mark",Re.appendChild(M),Re.appendChild(le);const pt=document.createElement("b"),ut=document.createElement("b"),mt=document.createElement("b"),vt=document.createElement("b"),se=document.createElement("i");se.className="cw-eq",se.appendChild(pt),se.appendChild(ut),se.appendChild(mt),se.appendChild(vt);const Q=document.createElement("button");Q.className="cw-sound",Q.addEventListener("click",e=>{d()}),r(()=>{u(Q,"aria-pressed",T.get()?"true":"false")}),r(()=>{u(Q,"aria-label",i("Sound","Ses"))}),r(()=>{u(Q,"title",i("Sound (M)","Ses (M)"))}),Q.appendChild(se);const Ke=document.createElement("i");r(()=>Ye(Ke,n.get().paused?"cw-play":"cw-bars"));const B=document.createElement("button");B.className="cw-pause",r(()=>{f.get()!=="live"?B.setAttribute("disabled",""):B.removeAttribute("disabled")}),B.addEventListener("click",e=>{c()}),r(()=>{u(B,"aria-label",n.get().paused?i("Resume","Sürdür"):i("Pause","Duraklat"))}),r(()=>{u(B,"title",i("Pause (P)","Duraklat (P)"))}),B.appendChild(Ke);const ht=S(()=>k.get()?"EN":"TR"),Ce=document.createElement("button");Ce.className="cw-locale",Ce.addEventListener("click",e=>{h()}),r(()=>{u(Ce,"aria-label",i("Türkçe","English"))}),Ce.appendChild(ht);const $e=document.createElement("i");$e.className="cw-expand";const de=document.createElement("button");de.className="cw-cinema",de.addEventListener("click",e=>{I.set(!0)}),r(()=>{u(de,"aria-label",i("Cinema view","Sinema görünümü"))}),r(()=>{u(de,"title",i("Cinema (F)","Sinema (F)"))}),de.appendChild($e);const pe=document.createElement("nav");r(()=>{u(pe,"aria-label",i("Scene controls","Sahne kontrolleri"))}),pe.appendChild(Q),pe.appendChild(B),pe.appendChild(Ce),pe.appendChild(de);const Ge=document.createElement("header");Ge.className="cw-top",Ge.appendChild(Re),Ge.appendChild(pe);const ft=ge(()=>I.get(),()=>{const e=document.createElement("i");e.className="cw-expand";const t=document.createElement("button");return t.className="cw-back cw-cinema",t.addEventListener("click",b=>{I.set(!1)}),r(()=>{u(t,"aria-label",i("Show controls","Kontrolleri göster"))}),t.appendChild(e),ae(t)}),ee=document.createElement("div");ee.className="cw-stage",ee.appendChild(_e),ee.appendChild(oe),ee.appendChild(j),ee.appendChild(Ge),ee.appendChild(ft);const gt=document.createTextNode("Cloudwake "),wt=document.createTextNode("Sushi"),Je=document.createElement("em");Je.appendChild(wt);const Fe=document.createElement("h1");Fe.appendChild(gt),Fe.appendChild(Je);const yt=S(()=>f.get()==="loading"?i("Opening the counter…","Tezgâh açılıyor…"):f.get()!=="live"?i("Enable graphics acceleration to play.","Oynamak için grafik hızlandırmayı aç."):i("Find the traveller’s dish on the belt.","Fişteki tabağı banttan seç.")),Ze=document.createElement("p");Ze.appendChild(yt);const He=document.createElement("div");He.className="cw-title",He.appendChild(Fe),He.appendChild(Ze);const xt=ge(()=>s.get()<3,()=>{const e=document.createElement("img");e.className="cw-face",r(()=>{u(e,"src",Y[Math.min(2,s.get())])}),e.setAttribute("alt","");const t=S(()=>Oe[Math.min(2,s.get())].name),b=document.createTextNode(" "),E=document.createTextNode("·"),w=document.createElement("span");w.appendChild(E);const ne=document.createTextNode(" "),fe=S(()=>Oe[Math.min(2,s.get())].role[k.get()?1:0]),x=document.createElement("p");x.appendChild(t),x.appendChild(b),x.appendChild(w),x.appendChild(ne),x.appendChild(fe);const O=S(()=>ot[Math.max(0,L.get())][k.get()?"tr":"en"]),nt=document.createElement("h2");nt.appendChild(O);const Tt=S(()=>P.get()==="wrong"?i("Try the dish on the ticket.","Fişteki yemeği tekrar dene."):i("Passenger","Yolcu")+" "+Math.min(3,s.get()+1)+" / 3"),We=document.createElement("span");r(()=>Ye(We,"cw-message"+(P.get()==="wrong"?" cw-alert":""))),We.appendChild(Tt);const Ee=document.createElement("div");return Ee.className="cw-request",Ee.appendChild(x),Ee.appendChild(nt),Ee.appendChild(We),ae(e,Ee)}),bt=ge(()=>s.get()===3,()=>{const e=document.createTextNode("✓"),t=document.createElement("div");t.className="cw-seal",t.setAttribute("aria-hidden","true"),t.appendChild(e);const b=S(()=>i("All three aboard","Üç yolcu da hazır")),E=document.createElement("p");E.appendChild(b);const w=S(()=>i("Orders served","Servis tamam")),ne=document.createElement("h2");ne.appendChild(w);const fe=S(()=>i("The airship is departing.","Zeplin havalanıyor.")),x=document.createElement("span");x.className="cw-message",x.appendChild(fe);const O=document.createElement("div");return O.className="cw-request",O.appendChild(E),O.appendChild(ne),O.appendChild(x),ae(t,O)}),ue=document.createElement("section");r(()=>Ye(ue,"cw-ticket"+(s.get()===3?" cw-filled":""))),ue.setAttribute("aria-live","polite"),ue.setAttribute("aria-atomic","true"),ue.appendChild(xt),ue.appendChild(bt);const kt=ge(()=>s.get()<3,()=>{const e=Ht(()=>ot,null,(b,E)=>{const w=document.createElement("img");r(()=>{u(w,"src",$[E.get()])}),w.setAttribute("alt","");const ne=S(()=>b.get().short[k.get()?1:0]),fe=document.createElement("span");fe.appendChild(ne);const x=document.createElement("button");return x.className="cw-dish",r(()=>{u(x,"data-kind",E.get())}),r(()=>{f.get()!=="live"?x.setAttribute("disabled",""):x.removeAttribute("disabled")}),x.addEventListener("click",O=>{ce(E.get())}),r(()=>{u(x,"title",b.get()[k.get()?"tr":"en"]+" ("+(E.get()+1)+")")}),r(()=>{u(x,"aria-label",i("Serve ","Servis et · ")+b.get()[k.get()?"tr":"en"])}),x.appendChild(w),x.appendChild(fe),ae(x)}),t=document.createElement("div");return t.className="cw-choices",t.setAttribute("role","group"),r(()=>{u(t,"aria-label",i("Serve a plate","Tabak servis et"))}),t.appendChild(e),ae(t)}),_t=ge(()=>s.get()===3,()=>{const e=S(()=>i("Next departure","Sonraki sefer")),t=document.createTextNode(" "),b=document.createTextNode("→"),E=document.createElement("span");E.appendChild(b);const w=document.createElement("button");return w.className="cw-replay",w.addEventListener("click",ne=>{ke()}),w.appendChild(e),w.appendChild(t),w.appendChild(E),ae(w)}),Xe=document.createElement("div");Xe.className="cw-menu",Xe.appendChild(kt),Xe.appendChild(_t);const Ct=document.createTextNode("?"),me=document.createElement("button");me.className="cw-info",r(()=>{u(me,"aria-label",i("How to play","Nasıl oynanır"))}),r(()=>{u(me,"title",i("How to play (I)","Nasıl oynanır (I)"))}),me.addEventListener("click",e=>{C()}),me.appendChild(Ct);const ve=document.createElement("footer");ve.className="cw-dock",ve.appendChild(He),ve.appendChild(ue),ve.appendChild(Xe),ve.appendChild(me);const Et=S(()=>i("At the counter","Tezgâhta")),Qe=document.createElement("h2");Qe.appendChild(Et);const Pt=S(()=>i("Read the traveller’s ticket, then tap the matching plate on the conveyor. You can also choose a dish below or use keys 1–3. Serve all three travellers to send their airship on its way.","Yolcunun fişini oku. Banttan eşleşen tabağa dokun. Alttaki tabaklardan birini seçebilir veya 1–3 tuşlarını da kullanabilirsin. Üç yolcuya servis yaptığında zeplin kalkar.")),et=document.createElement("p");et.appendChild(Pt);const Mt=S(()=>i("Drag to look around. Scroll or pinch to zoom. P pauses, M controls sound and F opens cinema view.","Bakışını sürükleyerek değiştir. Tekerlek veya iki parmakla yakınlaş. P duraklatır, M sesi, F sinema görünümünü açar.")),tt=document.createElement("p");tt.appendChild(Mt);const qt=S(()=>i("Visual inspiration","Görsel esin kaynağı")),Nt=document.createTextNode(" ↗"),he=document.createElement("a");he.setAttribute("href","https://x.com/wan_nwan_n2351/status/2129127154537689294"),he.setAttribute("target","_blank"),he.setAttribute("rel","noopener noreferrer"),he.appendChild(qt),he.appendChild(Nt);const St=S(()=>i("Close","Kapat")),Ue=document.createElement("button");Ue.addEventListener("click",e=>{m.close()}),Ue.appendChild(St);const Ve=document.createElement("div");Ve.appendChild(he),Ve.appendChild(Ue);const te=document.createElement("dialog");te.className="cw-guide",te.addEventListener("close",e=>{N()}),te.appendChild(Qe),te.appendChild(et),te.appendChild(tt),te.appendChild(Ve);const G=document.createElement("article");return r(()=>Ye(G,"cw"+(I.get()?" cw-full":""))),r(()=>{u(G,"data-mode",f.get())}),r(()=>{u(G,"data-order",L.get())}),r(()=>{u(G,"data-served",s.get())}),r(()=>{u(G,"data-round",A.get())}),r(()=>{u(G,"data-result",P.get())}),r(()=>{u(G,"data-paused",n.get().paused?"yes":"no")}),r(()=>{u(G,"lang",k.get()?"tr":"en")}),G.appendChild(ee),G.appendChild(ve),G.appendChild(te),zt(()=>{window.addEventListener("keydown",ze),document.addEventListener("visibilitychange",J),H.addEventListener("change",Ae)}),At(()=>{R=!0,window.removeEventListener("keydown",ze),document.removeEventListener("visibilitychange",J),H.removeEventListener("change",Ae),p.dispose()}),G.__clarity_ai__={component:"Experience",readable:{order:()=>{const e=D(L.get());return V({type:"read",component:"Experience",field:"order",value:e}),e},served:()=>{const e=D(s.get());return V({type:"read",component:"Experience",field:"served",value:e}),e},round:()=>{const e=D(A.get());return V({type:"read",component:"Experience",field:"round",value:e}),e},result:()=>{const e=D(P.get());return V({type:"read",component:"Experience",field:"result",value:e}),e},mode:()=>{const e=D(f.get());return V({type:"read",component:"Experience",field:"mode",value:e}),e}},snapshot:()=>{const e={order:D(L.get()),served:D(s.get()),round:D(A.get()),result:D(P.get()),mode:D(f.get())};return V({type:"snapshot",component:"Experience",value:e}),e},read(e){if(Object.prototype.hasOwnProperty.call(this.readable,e))return this.readable[e]();It("Experience",e,"read")},actionable:{plate:(...e)=>(V({type:"act",component:"Experience",action:"plate",args:e}),at(()=>Ie(...e))),replay:(...e)=>(V({type:"act",component:"Experience",action:"replay",args:e}),at(()=>ke(...e)))},act(e,...t){if(Object.prototype.hasOwnProperty.call(this.actionable,e))return this.actionable[e](...t);throw V({type:"unknown_action",component:"Experience",action:e}),new Error("[Clarity AI] Unknown action '"+e+"' on Experience. Declared: plate, replay")},params:{},batch(e){return e(this)},forbidden:[]},G},"Experience")}export{fn as Experience,fn as default};
