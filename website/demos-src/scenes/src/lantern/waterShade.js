// The same GLSL sources drive Clarity's WebGL2 and WebGPU material paths.
const noise=`
float marineHash(vec2 p){
 p=fract(p*vec2(.1031,.1197)); p+=dot(p,p.yx+21.31); return fract(p.x*p.y);
}
float waterNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(marineHash(cell),marineHash(cell+vec2(1.,0.)),f.x),mix(marineHash(cell+vec2(0.,1.)),marineHash(cell+vec2(1.)),f.x),f.y);
}
`
const refraction=`
vec3 refractedPoint(vec3 p,float clock){
 float submerged=clamp(-p.y,0.,2.);
 p.x+=submerged*(.014*sin(4.*p.x+2.2*p.z+clock*1.8)+.012*sin(2.7*p.z-clock*1.24));
 p.z+=submerged*(.018*sin(3.4*p.z-1.5*p.x+clock*1.73)+.011*cos(2.4*p.x+clock));
 return p;
}
`
const bottom=`
float marineFloor(vec2 p){
 float shore=min((length(p/vec2(6.,4.)+vec2(0.,1.75))-1.)*2.4,(length((p-vec2(-10.,6.))/vec2(2.7,2.1))-1.)*1.68);
 vec2 r=p-vec2(6.5,5.1);
 float lagoon=exp(-dot(r*r,vec2(1./53.,1./32.)));
 float depth=1.95+.038*length(p)+.41*sin(.41*p.x+.23*p.y)+.22*sin(.67*p.y-.14*p.x)-1.1*lagoon;
 return -min(max(.18,shore+.36),depth)-min(8.,max(0.,length(p)-23.)*.13);
}
`
export const floorVertex=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${bottom}${refraction}
void main(){
 vec3 p=refractedPoint(position,marine.x);
 worldP=p;tint=vec3(.71,.74,.53);species=-1.;
 nor=normalize(vec3(marineFloor(p.xz-vec2(.04,0.))-marineFloor(p.xz+vec2(.04,0.)),.08,marineFloor(p.xz-vec2(0.,.04))-marineFloor(p.xz+vec2(0.,.04))));
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`
export const reefVertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${bottom}${refraction}
void main(){
 vec3 p=position;
 if(spec.x>1.5){
  float top=clamp((p.y-marineFloor(p.xz))*.9,0.,.55);
  p.x+=.058*top*sin(p.z*2.+marine.x*1.45);p.z+=.027*top*sin(p.x*5.+marine.x*1.8);
 }
 p=refractedPoint(p,marine.x);worldP=p;nor=normal;tint=paint;species=spec.x;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`
export const fishVertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${bottom}${refraction}
void main(){
 float t=marine.x,seed=spec.y,group=spec.x;
 float phase=t*(.34+.027*group)+1.91*group+.028*seed;
 vec2 track=vec2(cos(phase)*1.43,sin(phase)*.86);
 vec2 heading=normalize(vec2(-1.43*sin(phase),.86*cos(phase)));
 vec2 center=spec.zw+track+vec2(sin(t*.96+seed)*.07,cos(t*.87+seed)*.08);
 vec3 local=position; local.z+=smoothstep(-.03,.22,-local.x)*.045*sin(t*12.+seed+local.x*14.);
 vec3 p=vec3(center.x,max(marineFloor(center)+.17,-.42-.10*sin(seed))+.053*sin(seed+t*1.9),center.y);
 p.xz+=vec2(heading.x*local.x-heading.y*local.z,heading.y*local.x+heading.x*local.z);
 p.y+=local.y; p=refractedPoint(p,t);
 worldP=p;nor=vec3(heading.x*normal.x-heading.y*normal.z,normal.y,heading.y*normal.x+heading.x*normal.z);
 tint=paint;species=5.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`
const contactShadows=`
float waterShade(vec2 p,float depth){
 vec2 forward=vec2(sin(vessel.z),cos(vessel.z));
 vec2 offset=p-vessel.xy-vec2(.33,.23)*(depth+.23);
 vec2 boat=vec2(dot(offset,vec2(forward.y,-forward.x)),dot(offset,forward));
 float hull=exp(-pow(length(boat/vec2(.76+depth*.12,1.49+depth*.16)),4.));
 vec2 dock=p-vec2(1.27+.27*depth,-1.40+.19*depth);
 vec2 edge=abs(dock)-vec2(.78,2.75);
 float pier=1.-smoothstep(-.17,.32+.15*depth,length(max(edge,vec2(0.)))+min(max(edge.x,edge.y),0.));
 return max(hull*.83,pier*.72);
}
`
export const underFragment=`
in vec3 worldP,nor,tint;in float species;out vec4 pixel;uniform vec4 marine;uniform vec3 cameraPosition;uniform sampler2D reefShadow;uniform vec4 vessel;
${contactShadows}
${noise}
float causticLens(vec2 p,float t){
 vec2 warp=vec2(sin(p.y*1.21+t*.51)+.55*cos(p.x*1.92-t*.34),sin(p.x*.98-t*.59)+.54*sin(p.y*1.52+t*.42));
 vec2 q=p+.47*warp+.11*vec2(sin(3.68*p.x+2.31*p.y-t*.40),cos(3.42*p.y-1.67*p.x+t*.37));
 float a=sin(q.x*2.73+1.13*sin(q.y*2.17+t*.76)+t*.59);
 float b=cos(q.y*2.37+1.31*cos(q.x*2.43-t*.71)-t*.53);
 float c=sin(1.87*q.x-2.21*q.y+.92*cos(q.y*1.56+t*.49));
 float edge=min(abs(a+b*.78),abs(c+.67*b));
 return exp(-edge*edge*51.)*.67+exp(-edge*edge*370.)*.33;
}
void main(){
 float sun=marine.y,storm=marine.z,night=smoothstep(.48,.94,sun),dusk=1.-abs(2.*sun-1.);
 vec3 P=worldP,N=normalize(nor),L=normalize(vec3(-.48,.83,.29));
 float depth=max(0.,-P.y),range=length(cameraPosition-P);
 vec2 q=P.xz+P.y*vec2(.32,.21);
 float floorMask=1.-step(-.5,species),coarse=waterNoise(q*.37)+.37*waterNoise(q*1.06);
 vec2 reefBake=texture(reefShadow,P.xz/38.+.5).rg;
 float fleck=waterNoise(q*12.7+waterNoise(q*3.14));
 float grains=waterNoise(q*50.),wrinkles=sin(19.*q.y+4.*q.x+1.2*sin(q.x*2.)+3.*waterNoise(q*.57));
 float dunes=sin(.89*q.x-.97*q.y+1.5*sin(q.y*.53)+1.3*coarse);
 vec3 sand=mix(vec3(.45,.59,.44),vec3(.91,.84,.62),clamp(.44+.3*dunes+.22*(coarse-.5),0.,1.));
 float rubble=reefBake.y*smoothstep(.18,.82,.69*fleck+.31*coarse);
 sand=mix(sand,vec3(.26,.38,.31),rubble*.74);
 sand*=.92+.056*wrinkles+.084*(grains-.5);
 sand+=vec3(.19,.22,.12)*reefBake.y*smoothstep(.70,.88,grains)*(.3+.7*fleck);
 float sponge=1.-smoothstep(.03,.1,abs(species-1.));
 float pore=waterNoise(P.xz*89.+P.y*vec2(29.,74.));
 vec3 tissue=pow(clamp(tint,vec3(.001),vec3(1.28)),vec3(1.75))*(1.-sponge*.30*smoothstep(.64,.89,pore));
 tissue*=mix(.83,1.18,smoothstep(-.10,.76,N.y));
 vec3 c=mix(tissue,sand*(.59+.41*reefBake.x),floorMask);
 float light=.51+.42*max(dot(N,L),0.)+.10*max(N.y,0.);
 float caustic=causticLens(q*1.51,marine.x)*(.43+.51*waterNoise(q*.83+marine.x*.064))+.15*causticLens(q*2.81+.84,marine.x*1.18);
 float attenuation=exp(-.30*depth)*mix(1.,.39,storm)*mix(1.,.13,night);
 c*=light*(.92+.12*coarse);
 c+=vec3(.68,.99,.84)*caustic*attenuation*(.26+.22*floorMask)*(.42+.58*max(N.y,0.));
 float fresnel=1.-abs(normalize(cameraPosition-P).y);
 vec3 dyed=c*exp(-depth*vec3(.38,.12,.08));
 c=mix(vec3(.006,.29,.22),dyed,exp(-.27*depth*(1.+fresnel)));
 float shade=waterShade(P.xz,depth),cloudShade=waterNoise(q*.21+waterNoise(q*.47));
 vec3 depthColour=mix(vec3(.25,.56,.55),vec3(.12,.35,.34),smoothstep(1.1,3.5,depth));
 c*=mix(vec3(.90,.88,.83),depthColour,floorMask);
 c*=mix(vec3(1.),vec3(.25,.45,.51),shade);
 c*=1.-floorMask*.36*smoothstep(.44,.87,cloudShade);

 c=mix(c,c*vec3(.71,.91,1.08)+vec3(.022,.04,.066),storm*.73);
 c=mix(c,c*vec3(1.,.83,.73),dusk*.46);
 c=mix(c,vec3(.003,.018,.041)+c*vec3(.039,.093,.143),night);
 float lamp=exp(-.22*length(P.xz-vec2(1.,.4))*length(P.xz-vec2(1.,.4)));
 c+=vec3(.23,.12,.035)*night*lamp;
 c=mix(c,mix(vec3(.17,.53,.56),vec3(.036,.087,.12),night),smoothstep(32.,118.,range)*.74);
 pixel=vec4(c,1.);
}`

export const wave=`
float swell(vec2 q,float t,float storm){
 float a=sin(.92*q.x+.59*q.y-t*1.2);
 float b=sin(-1.28*q.x+1.64*q.y+t*1.55+.44*a);
 float c=sin(2.4*q.x+1.09*q.y-t*1.87+.62*b);
 return (.032+.071*storm)*a+(.022+.052*storm)*b+(.012+.029*storm)*c;
}
`
export const surfaceVertex=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 surfaceP;
${wave}
void main(){vec3 p=position;p.y=.025+swell(p.xz,marine.x,marine.z);surfaceP=p;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`
export const surfaceFragment=`
in vec3 surfaceP;out vec4 pixel;uniform vec3 cameraPosition;
uniform sampler2D spectrum;uniform vec4 marine, vessel, trail0, trail1, trail2, trail3, trail4, trail5;
${wave}${bottom}${noise}${contactShadows}
float shoreDistance(vec2 q,vec2 radii){
 vec2 v=q/radii;float a=atan(v.y,v.x);
 return (length(v)-(1.+.04*sin(3.*a+.4)+.025*cos(5.*a-1.)))*min(radii.x,radii.y);
}
float contactFoam(vec2 p,float t,float noiseValue){
 float d=min(shoreDistance(p-vec2(0.,-7.),vec2(6.,4.)),shoreDistance(p-vec2(-10.,6.),vec2(2.7,2.1)));
 float breaker=d-.095*sin(t*1.56+p.y*.59)-.12*(noiseValue-.47);
 float inshore=1.-smoothstep(.04,.28,abs(breaker-.08));
 float wash=exp(-max(0.,breaker)*1.44)*(.5+.5*sin(breaker*14.-t*2.8+.64*sin(p.x*2.+p.y)))*smoothstep(-.01,.17,d);
 return max(inshore,wash*.68);
}
vec2 trailSection(vec2 p,vec4 a,vec4 b){
 vec2 ab=b.xy-a.xy;float span=dot(ab,ab);
 float h=clamp(dot(p-a.xy,ab)/max(span,.0001),0.,1.);
 float age=mix(a.z,b.z,h),density=mix(a.w,b.w,h);
 float offset=length(p-(a.xy+ab*h));
 float gating=step(.001,span)*density;
 float fan=.20+min(age,6.)*.29;
 float outer=exp(-pow(abs(offset-fan)/(.13+.055*age),2.));
 float inner=exp(-offset*offset/(.055+.16*age));
 return vec2(outer,inner)*exp(-age*.44)*gating;
}
float tugEdge(vec2 hull,float lengthwise,float beam){
 float along=clamp(hull.y/lengthwise,-1.,1.);
 float width=beam*pow(max(0.,1.-along*along),along<0.?.39:.70)*(1.-.14*along);
 return max(abs(hull.x)-width,abs(hull.y)-lengthwise);
}
void main(){
 float time=marine.x,sun=marine.y,storm=marine.z,night=smoothstep(.48,.94,sun),dusk=1.-abs(2.*sun-1.);
 vec2 p=surfaceP.xz;
 vec3 eye=normalize(cameraPosition-surfaceP);
 float distanceToEye=length(cameraPosition-surfaceP);
 float dx=swell(p+vec2(.05,0.),time,storm)-swell(p-vec2(.05,0.),time,storm);
 float dz=swell(p+vec2(0.,.05),time,storm)-swell(p-vec2(0.,.05),time,storm);
 float grade=waterNoise(p*.92+vec2(time*.15,-time*.13));
 vec2 disorder=vec2(waterNoise(p*1.76+time*.075),waterNoise(p*2.37-vec2(time*.084,0.)));

 vec2 q=p+vec2(.37*sin(p.y*.95+time*.47)+.12*sin(2.2*p.x-.93*p.y-time*.72),.41*sin(p.x*.69-time*.40)+.17*sin(1.67*p.y+.70*p.x+time*.62));
 q+=disorder*.51;
 float a=3.61*q.x+5.07*q.y+time*2.47+.94*sin(q.x*2.4-time*.68);
 float b=-5.38*q.x+4.12*q.y-time*2.15+1.3*sin(.75*q.y+time*.76);
 float c=11.3*q.x+7.33*q.y+time*3.4+1.4*sin(q.y*3.2-time);
 float fine=1.-smoothstep(16.,62.,distanceToEye);
 vec2 capillary=vec2(.18*cos(a)-.12*cos(b)+.055*cos(c)*fine,.245*cos(a)+.13*cos(b)+.037*cos(c)*fine);
 vec2 finetex=vec2(cos(18.4*q.x-12.6*q.y+time*4.3+2.1*sin(q.y*4.1+time)),cos(13.7*q.y+14.3*q.x-time*3.5+1.5*sin(q.x*5.2-time)));
 vec2 waveUv=q*.221+vec2(-.035,.021)*time;
 vec3 swellMap=texture(spectrum,waveUv).rgb;
 vec3 rippleMap=texture(spectrum,vec2(q.y*.400+.09*q.x,-q.x*.459)+vec2(.027,-.043)*time).rgb;
 vec2 tinySlope=(swellMap.xy-.5)*.55+vec2(.5-rippleMap.y,rippleMap.x-.5)*.32;
 capillary=capillary*.58+tinySlope*(.58+.88*grade)+finetex*(.025+.041*grade)*fine;capillary*=mix(.31,1.,1.-smoothstep(32.,135.,distanceToEye));
 vec3 N=normalize(vec3(-dx*10.-capillary.x*(.65+grade*.63),1.,-dz*10.-capillary.y*(.65+grade*.63)));
 vec3 lightDir=normalize(mix(vec3(-.49,.79,-.35),vec3(-.85,.30,-.42),dusk));
 vec3 H=normalize(eye+lightDir);
 float specular=pow(max(dot(N,H),0.),195.)*.50+pow(max(dot(N,H),0.),690.)*.90;
 float depth=max(0.,-marineFloor(p)),baseF=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 float shallow=exp(-depth*.57);
 vec3 water=mix(vec3(.002,.135,.137),vec3(.025,.39,.29),shallow);
 water*=.87+.19*grade+.11*N.y-.13*N.z;
 water*=.73+.4*waterNoise(p*.31+disorder*.16);
 float undulation=(swellMap.z-.53)*(.22+.22*storm)+(rippleMap.z-.5)*.12;
 water*=1.+undulation;
 float localShadow=waterShade(p,0.);water*=mix(vec3(1.),vec3(.20,.38,.44),localShadow);
 float cloud=waterNoise(p*.19+vec2(time*.035,0.))*.67+waterNoise(p*.53-vec2(0.,time*.045))*.33;
 vec3 sky=mix(vec3(.17,.43,.48),vec3(.45,.67,.65),cloud);
 water=mix(water,sky,clamp(.027+baseF*.63+.039*grade,0.,1.));
 water=mix(water,water*vec3(1.17,.89,.76)+vec3(.063,.012,0.),dusk*.76);
 water=mix(water,mix(vec3(.093,.252,.306),vec3(.36,.52,.56),grade+baseF*.25),storm*.72);
 water=mix(water,mix(vec3(.003,.014,.041),vec3(.028,.071,.108),baseF+grade*.25),night);
 vec3 stars=mix(vec3(1.,.98,.76),vec3(1.,.64,.35),dusk);
 stars=mix(stars,vec3(.49,.76,.94),night);float shine=specular*(1.-.69*storm)*mix(.62,1.,grade)*mix(1.,.54,night);
 shine*=smoothstep(.24,.72,disorder.x)*(.25+.75*disorder.y)*(1.-localShadow*.85);
 water+=stars*shine*.89;
 float grain=waterNoise(q*7.1+vec2(time*.62,-time*.53))*.64+waterNoise(q*19.-time*.57)*.36;
 float breakers=contactFoam(p,time,grade);
 vec2 boatOffset=p-vessel.xy,forward=vec2(sin(vessel.z),cos(vessel.z));
 vec2 hull=vec2(dot(boatOffset,vec2(forward.y,-forward.x)),dot(boatOffset,forward));
 float hullDist=tugEdge(hull,1.43,.58);
 vec2 towardEye=vec2(dot(eye.xz,vec2(forward.y,-forward.x)),dot(eye.xz,forward))/max(.16,eye.y);
 float underHull=min(hullDist,min(tugEdge(hull-towardEye*.18,1.33,.49),tugEdge(hull-towardEye*.36,1.16,.32)));
 float meniscus=1.-smoothstep(-.025,.25,underHull);
 // Integrate reflected sightlines against the red topside and lamp-lit wheelhouse.
 vec3 reflected=reflect(-eye,N);
 vec2 incident=vec2(dot(reflected.xz,vec2(forward.y,-forward.x)),dot(reflected.xz,forward))/max(.20,reflected.y);
 vec2 redAt=hull+incident*.17,railAt=hull+incident*.38,wallAt=hull+incident*.74;
 float topside=1.-smoothstep(-.15,.31,tugEdge(redAt,1.49,.65));
 float rail=1.-smoothstep(-.16,.28,tugEdge(railAt,1.51,.67));
 vec2 wheelBox=abs(wallAt-vec2(0.,.13))-vec2(.43,.48);
 float wheelhouse=1.-smoothstep(-.1,.26,max(wheelBox.x,wheelBox.y));
 vec3 reflectedPaint=mix(vec3(.22,.046,.021),vec3(.36,.23,.084),rail*.74);
 reflectedPaint=mix(reflectedPaint,mix(vec3(.33,.18,.034),vec3(.30,.16,.049),night),wheelhouse*.88);
 float mirrored=max(max(topside*.83,rail*.72),wheelhouse*.69)*smoothstep(-.07,.29,reflected.y);
 float mirrorAmount=mirrored*(.23+.53*(1.-clamp(eye.y,0.,1.)))*(.74+.26*swellMap.z);
 water=mix(water,reflectedPaint*(1.-.72*night),mirrorAmount);


 float hullRing=exp(-pow(abs(hullDist-.037-.017*sin(time*3.+hull.y*2.))/.067,2.));
 float bow=exp(-pow(abs(hullDist-.14)/.15,2.))*(.45+.55*smoothstep(-.9,.8,hull.y));
 vec2 tail=vec2(0.);
 tail=max(tail,trailSection(p,trail0,trail1));tail=max(tail,trailSection(p,trail1,trail2));
 tail=max(tail,trailSection(p,trail2,trail3));tail=max(tail,trailSection(p,trail3,trail4));tail=max(tail,trailSection(p,trail4,trail5));
 float engine=clamp(abs(vessel.w)*.61,0.,1.);
 float churn=tail.x*smoothstep(.24,.66,grain)*.96+tail.y*smoothstep(.40,.73,grain)*.79;
 float skin=pow(max(0.,.42*cos(a)+.35*cos(b)+.22*cos(c)+.19*(grade-.5)),5.);
 float froth=max(max(breakers*smoothstep(.21,.67,grain),churn),hullRing*(.33+.34*engine)*(.46+.81*grain)+bow*engine*.57);
 froth=max(froth,skin*(.17+.74*storm)*smoothstep(.29,.65,grain));
 vec2 quay=p-vec2(.12,1.07);
 float ribbon=exp(-abs(quay.x+.20*sin(6.*quay.y+time))/.39)*exp(-abs(quay.y)*.57);
 vec2 beam=p-vec2(-2.24,-7.95);
 vec2 beamDir=vec2(cos(.54*time+.72),sin(.54*time+.72));
 float litSea=pow(max(0.,dot(normalize(beam+vec2(.0001)),beamDir)),34.)*smoothstep(4.,7.,length(beam))*exp(-max(0.,length(beam)-7.)*.15);
 water+=vec3(.78,.43,.115)*night*ribbon*(.19+.89*skin);
 water+=vec3(.36,.29,.13)*night*litSea*(.11+.32*skin+.19*max(N.z,0.));
 float grazing=clamp((1.-eye.y)*.65,0.,1.);
 float crest=.58*cos(a)+.31*cos(b)+.14*cos(c)+.28*(disorder.x-.50);
 float lace=smoothstep(.61,.84,swellMap.z)*smoothstep(.46,.72,rippleMap.z);
 float glimmer=(.22*smoothstep(.57,.81,crest)+.39*lace)*smoothstep(.37,.70,grain)*(.40+.66*grazing)*(1.-localShadow);
 water+=mix(vec3(.71,.85,.68),vec3(.25,.42,.57),night)*glimmer;
 froth=max(froth,smoothstep(.74,.96,crest)*smoothstep(.49,.73,grain)*(.13+.48*storm));

 vec3 white=mix(vec3(.90,.98,.91),vec3(.26,.49,.56),night);
 water=mix(water,white,clamp(froth*1.14,0.,.91));
 float opacity=clamp(.17+.17*(1.-shallow)+.46*baseF+.14*storm+.12*night+.59*froth+.66*shine,.14,.98);
 // Oblique sightlines travel through metres of water before they reach sand.
 // A shallow eye must lose the bottom before the far clip plane intersects it.
 float offshore=smoothstep(9.5,20.,length(p-vec2(0.,-.9)));
 float penetration=smoothstep(.13,.55,eye.y)*(1.-offshore);
 penetration*=1.-.98*meniscus;
 opacity=mix(1.,opacity,penetration);opacity=max(opacity,mirrorAmount*.63);
 water*=mix(vec3(1.),vec3(.57,.78,.79),meniscus*.62);

 vec3 horizon=mix(vec3(.23,.42,.47),vec3(.016,.045,.078),night);
 water=mix(water,horizon,smoothstep(46.,170.,distanceToEye)*.73);
 pixel=vec4(water,opacity);
}`
