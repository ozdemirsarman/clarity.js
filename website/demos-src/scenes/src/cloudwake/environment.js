import airships from './airships.webp'

export const flightRigUrl=airships
export const artRatio=1.5

// Center of the slate bed. Source UV starts at the upper left of the illustration.
export function railY(x) {
 const across=2*x-1
 return .795-.057*across*across-.004*(x-.5)
}

export const environmentGLSL=`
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
`
