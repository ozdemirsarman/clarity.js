export const skiffVertex=`
in vec3 position,normal,paint;
in vec4 spec;
uniform mat4 viewMatrix,modelMatrix,projectionMatrix;
uniform vec4 boatTime;
uniform vec3 cameraPosition;
uniform float mirrored;
out vec3 originalP,worldP,hullNormal,timber;
out float finish;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 originalP=position;worldP=p.xyz;hullNormal=normalize(mat3(modelMatrix)*normal);
 timber=paint;finish=spec.x;
 if(mirrored>.5){
  p.y=-p.y-.012;
  float height=max(0.,-p.y);
  p.x+=height*(.009*sin(p.z*15.+boatTime.x*1.44)+.013*sin(p.y*23.-boatTime.x*1.85));
  p.z+=.015*height*cos(boatTime.x*1.36+p.x*14.);
 }
 vec4 clip=projectionMatrix*viewMatrix*p;
 if(mirrored>.5){
  // The photographed lakebed is a shallow opaque relief. The eye sees a
  // reflected point THROUGH the surface beneath it, not through that lakebed.
  // Write the point at the ray/surface intersection while retaining the
  // reflected clip x,y. Real banks and objects still occlude it normally.
  float k=(cameraPosition.y+.022)/max(.01,cameraPosition.y-p.y);
  vec3 hit=mix(cameraPosition,p.xyz,k);
  vec4 atSurface=projectionMatrix*viewMatrix*vec4(hit,1.);
  clip.z=atSurface.z*clip.w/atSurface.w;
 }
 gl_Position=clip;
}`
export const skiffFragment=`
in vec3 originalP,worldP,hullNormal,timber;
in float finish;
uniform vec4 boatTime,lamp;
uniform float mirrored;
uniform vec3 cameraPosition;
out vec4 ink;
float noise3(vec3 p){p=fract(p*.103);p+=dot(p,p.zyx+31.7);return fract((p.x+p.y)*p.z);}
void main(){
 if(mirrored>.5&&worldP.y<0.)discard;
 vec3 n=normalize(hullNormal),v=normalize(cameraPosition-worldP);
 vec3 delta=lamp.xyz-worldP;
 float r2=dot(delta,delta);
 vec3 light=normalize(delta+vec3(.00001)),moon=normalize(vec3(-.51,.68,.70));
 float lambert=max(0.,dot(n,light)),key=max(0.,dot(n,moon));
 float attenuation=1.17/(1.+r2*3.25);
 float facing=abs(dot(v,n)),edge=pow(1.-min(facing,1.),2.7);
 vec3 reflected=reflect(-v,n);
 float grazing=pow(max(0.,dot(n,normalize(light+v))),38.);
 float tiny=pow(max(0.,dot(n,normalize(moon+v))),73.);
 vec3 warm=vec3(1.,.63,.29)*lamp.w;
 vec3 sky=vec3(.21,.32,.37)+vec3(.28,.36,.42)*key;
 vec3 c=timber*sky+timber*warm*(.21+1.53*lambert)*attenuation;
 float fiber=.5+.5*sin(originalP.x*13.+sin(16.*originalP.z+8.*originalP.x)+originalP.y*295.);
 if(finish<.5){
  c*=.90+.15*fiber+.037*noise3(floor(originalP*350.));
  c+=vec3(.009,.025,.030)*edge+warm*grazing*attenuation*.21;
  float lampFoot=exp(-abs(worldP.x-lamp.x)*2.7-abs(worldP.z-lamp.z)*1.55);
  c+=vec3(.125,.056,.016)*lampFoot*smoothstep(.02,.27,worldP.y);
  float waterEdge=.016*sin(worldP.x*10.3+boatTime.x*1.05)+.009*sin(worldP.z*24.-boatTime.x*1.7);
  float wet=1.-smoothstep(waterEdge-.014,waterEdge+.048,worldP.y);
  c*=1.-.25*wet;
  c+=exp(-abs(worldP.y-waterEdge-.016)*95.)*(.17+.55*lampFoot)*vec3(.126,.195,.198);
 }else if(finish<1.5){
  float left=.5+.5*sin(4.8*reflected.x-2.1*reflected.z);
  float grotto=exp(-abs(reflected.y-.37-.16*sin(reflected.x*8.))*7.)*(.35+.65*left);
  c=timber*vec3(.21,.23,.27)+timber*(.33*key+grotto*.74)+vec3(.10,.26,.32)*edge;
  c+=warm*attenuation*(.18+lambert*.58+2.0*grazing)+vec3(.48,.71,.75)*tiny;
  float band=sin(originalP.y*490.+originalP.x*4.);
  c*=.967+.027*band;
 }else if(finish<2.5){c=vec3(1.31,1.09,.68)*lamp.w;}
 else if(finish<3.5){c*=.96+.07*sin(originalP.x*366.)*cos(originalP.z*347.);}
 else if(finish<4.5){c*=.91+.13*cos(originalP.x*284.+originalP.z*260.+originalP.y*331.);}
 else if(finish<5.5){
  float glassRim=pow(1.-facing,1.4);
  // The flame is seen through a six-sided amber chimney. Measure the
  // silhouette projected perpendicular to the view to retain the bright
  // central flame and the smoked glass whichever side the lens approaches.
  vec3 offset=worldP-lamp.xyz;
  float across=dot(offset.xz,normalize(vec2(v.z,-v.x)));
  float h=offset.y;
  float flicker=.005*sin(boatTime.x*5.4+h*15.);
  float width=.026*clamp(1.-2.8*(h+.025),.24,1.4);
  float core=exp(-pow((across-flicker)/width,2.)-pow((h+.012)/.090,4.));
  float aura=exp(-across*across/.0047-pow((h+.007)/.18,2.));
  float rail=.5+.5*cos(19.*atan(offset.z,offset.x));
  c=mix(vec3(.51,.248,.078),vec3(1.12,.617,.19),.61*aura+.15*rail+.23*glassRim);
  c+=core*vec3(.53,.55,.43)+glassRim*vec3(.063,.084,.077)+vec3(.13,.19,.16)*tiny;
  c*=lamp.w;
 }else{
  c=vec3(.72,.41,.16)*(.61+.34*key+.18*edge)+vec3(.09,.17,.12)*grazing;
 }
 if(mirrored>.5){
  float mm=worldP.y;
  float fleck=.58+.23*sin(worldP.y*69.+worldP.x*5.+boatTime.x*1.7)+.16*sin(worldP.y*118.-worldP.x*8.-boatTime.x*2.3);
  float glassLine=smoothstep(.20,.76,fleck);
  if(finish>1.5&&finish<2.5||finish>4.5)fleck*=.23+.91*glassLine;
  c=mix(vec3(.017,.055,.063),c*vec3(.72,.79,.81),.81);
  ink=vec4(c,clamp((.78-.17*mm)*fleck,.035,.78));
 }else{ink=vec4(clamp(c,vec3(0.),vec3(1.40)),1.);}
}`
export const waterVertex=`
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 surfaceP;
void main(){vec4 p=modelMatrix*vec4(position,1.);surfaceP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`
export const waterFragment=`
in vec3 surfaceP;
uniform vec3 cameraPosition;
uniform vec4 boatTime,lamp,body,ringA,ringB,ringC,ringD,impact;
uniform sampler2D lakePlate,lakeField,lakeVault;
uniform vec4 vaultFrame;
out vec4 ink;
vec2 reference(vec3 q){
 vec3 v=q-vec3(0.,2.45,8.5);
 float depth=max(.35,dot(v,vec3(0.,-.087894,-.99613)));
 return vec2(.5+.5*v.x/(depth*.682425),.5-.5*dot(v,vec3(0.,.99613,-.087894))/(depth*.383864));
}
float filmNoise(vec2 x){
 x=fract(x*vec2(.1231,.1127));x+=dot(x,x.yx+23.71);return fract((x.x+.12)*x.y);}
vec3 ringWave(vec2 p,vec4 ev,float t){
 float time=t-ev.z;
 float dist=distance(p,ev.xy);
 float r=(1.03+.084*ev.w)*time;
 float bead=dist-r;
 float w=.035+.025*max(time,0.);
 float env=smoothstep(0.,.13,time)*(1.-smoothstep(2.0,4.8,time))*exp(-max(0.,time)*.35);
 float crest=exp(-bead*bead/(w*w))*env;
 float train=dist-r+.16+.045*time;
 float echo=exp(-train*train/(w*w*.85))*env*.48;
 vec2 dir=(p-ev.xy)/max(.03,dist);
 return vec3(dir*(crest-echo),crest+echo);
}
void main(){
 vec2 p=surfaceP.xz;
 vec2 uv=reference(surfaceP);
 float watermask=mix(texture(lakeField,uv).g,.93,smoothstep(1.0,1.20,uv.y));
 if(watermask<.012)discard;
 float t=boatTime.x;
 float dist=length(cameraPosition-surfaceP);
 float farfade=clamp(8./max(3.,dist),.10,1.);
 float a=sin(p.x*5.7+p.y*7.2-t*1.13+.53*sin(p.y*2.3+t*.32));
 float b=sin(p.y*14.1-p.x*1.8+t*1.32+.65*sin(p.x*1.83+p.y*3.9));
 float c=sin(p.y*28.1+p.x*2.9-t*1.86+.57*sin(p.x*6.9-t*.55));
 vec2 slope=vec2(.61*a+.28*b,.30*a+.46*b+.24*c);
 vec3 rings=ringWave(p,ringA,t)+ringWave(p,ringB,t)+ringWave(p,ringC,t)+ringWave(p,ringD,t);
 rings+=ringWave(p,impact,t)*.84;
 float bodyDist=distance(p,body.xz);
 float drift=bodyDist*11.-t*2.44;
 float wake=exp(-bodyDist*.92)*smoothstep(.15,.55,bodyDist)*(.29+.71*body.w);
 slope+=wake*vec2(cos(drift),sin(drift))*.47+rings.xy*1.24;
 vec2 warp=farfade*slope*vec2(.0023,.0087);
 vec2 uv2=clamp(uv+warp,vec2(.002),vec2(.998));
 vec3 source=texture(lakePlate,uv2).rgb;
 vec3 nearcol=texture(lakePlate,uv2+vec2(.0008*farfade,-.0007)).rgb;
 vec2 full=vaultFrame.xy+vaultFrame.zw*(uv+warp);
 float outside=max(max(-uv.x,uv.x-1.),max(-uv.y,uv.y-1.));
 float rim=max(max(-full.x,full.x-1.),max(-full.y,full.y-1.));
 vec3 portrait=mix(texture(lakeVault,clamp(full,vec2(.001),vec2(.999))).rgb,vec3(.014,.039,.057),smoothstep(-.002,.20,rim));
 vec3 waterColor=mix(mix(source,nearcol,.21),portrait,smoothstep(-.003,.015,outside));
 // The ripple changes which glints of the grotto are returned to the eye.
 float silver=pow(max(0.,b*.50+c*.50),10.)*farfade;
 waterColor+=vec3(.031,.073,.077)*silver;
 vec3 fromLamp=cameraPosition-vec3(lamp.x,-lamp.y,lamp.z);
 vec2 lightPoint=cameraPosition.xz-fromLamp.xz*cameraPosition.y/fromLamp.y;
 vec2 blot=p-lightPoint;
 float elong=exp(-blot.x*blot.x/(.016+.067*abs(blot.y))-.52*blot.y*blot.y);
 float line=pow(clamp(.49+.32*b+.22*c+.11*a,0.,1.),5.);
 float gild=elong*line*(.54+.46*smoothstep(-.3,.9,blot.y));
 waterColor+=lamp.w*vec3(.94,.50,.168)*(gild*.79+elong*.046);
 float ringCut=.50+.27*sin(6.85*p.x+2.32*p.y+.55*sin(9.9*p.y-.40*t))+.23*sin(4.2*p.y-4.37*p.x+.46*t);
 float silverRing=(.22+.78*smoothstep(.20,.70,ringCut))*(.62+.22*b+.16*sin(p.x*4.+p.y*3.5));
 waterColor+=rings.z*silverRing*(vec3(.16,.42,.48)+vec3(.24,.09,.0)*elong*.8);
 waterColor+=vec3(.025,.108,.131)*exp(-1.7*bodyDist)*body.w*(.47+.53*silver);
 // Alpha varies physically with the swimmer's clearance from the film. The
 // original painted darkness remains visible where the mirror is unlit.
 float drifter=exp(-pow(bodyDist/1.25,3.))*(1.-smoothstep(.10,.48,body.y));
 float base=mix(.62,.27,drifter);
 vec2 boatShadow=(p-vec2(lamp.x+.61,lamp.z-.04))/vec2(1.28,.77);
 float mirrorOpen=exp(-dot(boatShadow,boatShadow)*1.28);
 base*=1.-.54*mirrorOpen;
 base=mix(base,.99,smoothstep(1.15,1.80,uv.y));
 float alpha=watermask*(base+min(.37,.66*rings.z+.49*gild));
 ink=vec4(waterColor,min(.97,alpha));
}`
export const glowVertex=`
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 lamp;
out vec2 point;
void main(){
 point=position.xy;vec4 pos=viewMatrix*vec4(lamp.xyz,1.);
 pos.xy+=point*.36;
 gl_Position=projectionMatrix*pos;
}`
export const glowFragment=`
in vec2 point;uniform vec4 lamp;out vec4 ink;
void main(){
 float d=length(point);if(d>1.)discard;
 float s=(1.-smoothstep(.55,1.,d))*(.078*exp(-d*d*3.8)+.082*exp(-d*d*20.));
 ink=vec4(vec3(1.,.55,.225)*s*lamp.w,1.);
}`

export const sprayVertex=`
in vec3 position;in vec4 droplet;
uniform vec4 boatTime,impact;
uniform mat4 projectionMatrix,viewMatrix;
out vec2 uvDrop;out float life,weight;
void main(){
 float age=boatTime.x-impact.z-droplet.w*.18;
 float t=max(0.,age),side=droplet.x<.5?-1.:1.;
 float phi=(droplet.x-.5)*5.0;
 vec2 dir=normalize(vec2(side*(.66+.38*droplet.y),sin(phi*4.)*.72));
 vec2 radial=vec2(side*.34,.32)+dir*(.38+droplet.y*.94);
 vec2 locus=impact.xy+radial+t*dir*(.11+.81*droplet.z);
 float speed=(1.02+1.97*droplet.z)*(impact.w<.5?1.:.80);
 float y=.015+speed*t-2.31*t*t;
 life=smoothstep(.005,.046,age)*(1.-smoothstep(speed/2.31-.085,speed/2.31+.025,t))*step(.008,y);
 vec4 eye=viewMatrix*vec4(locus.x,y,locus.y,1.);
 vec2 axis=normalize(vec2(dir.x*.55,speed-4.62*t)+vec2(.0001,0.));
 vec2 across=vec2(-axis.y,axis.x);
 float size=(.0068+.0083*droplet.y)*(1.+.22*droplet.z);
 eye.xy+=(position.x*across+position.y*axis*(1.28+.62*abs(speed-4.62*t)))*size;
 uvDrop=position.xy;weight=droplet.w;
 gl_Position=projectionMatrix*eye;
}`
export const sprayFragment=`
in vec2 uvDrop;in float life,weight;out vec4 ink;
void main(){
 float r=dot(uvDrop,uvDrop);if(r>1.||life<.008)discard;
 float rim=smoothstep(.31,.77,r);
 float spark=exp(-dot(uvDrop-vec2(-.33,.37),uvDrop-vec2(-.33,.37))*6.7);
 vec3 c=mix(vec3(.061,.245,.29),vec3(.41,.75,.77),rim)+vec3(.62,.64,.56)*spark;
 c=mix(c,c*vec3(1.23,1.,.73),weight*.53);
 ink=vec4(c,(.28+.51*rim+.29*spark)*(1.-smoothstep(.82,1.,r))*life);
}`

export const veilVertex=`
in vec3 position;
uniform vec4 boatTime,impact;
uniform mat4 viewMatrix,projectionMatrix;
out vec2 foamUv;out float fallTime;
void main(){
 float age=boatTime.x-impact.z;
 float t=clamp(age,0.,1.6);
 float a=position.x,y=position.y,side=position.z;
 float phase=(a-.45)*2.21;
 float crestShape=sin(a*3.14159);
 float crestSpeed=1.03+1.46*crestShape+.32*sin(16.6*a+side*1.7)+.14*cos(33.*a+side);
 float scallop=.25+.75*pow(.5+.5*cos(a*26.7+1.2*sin(a*7.81+side)),.70);
 float crest=.50*clamp(crestSpeed*t-2.12*t*t,0.,1.3)*scallop;
 vec2 d=vec2(cos(phase)*side,sin(phase)*.71);
 vec2 p=impact.xy+vec2(side*.42,.31)+d*((.48+.49*a)+(.34+.51*y)*t);
 p+=d*(.11*crest*sin(1.39*y));
 foamUv=vec2(a,y);fallTime=age;
 gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.005+crest*y,p.y,1.);
}`
export const veilFragment=`
in vec2 foamUv;in float fallTime;out vec4 ink;
void main(){
 float a=foamUv.x,y=foamUv.y;
 float splitAt=.5+.5*cos(a*26.7+1.2*sin(a*7.81)+.32*y);
 if(splitAt<.17+.11*y)discard;
 float life=smoothstep(.025,.15,fallTime)*(1.-smoothstep(.59,1.06,fallTime));
 float tapered=smoothstep(0.,.16,a)*(1.-smoothstep(.83,1.,a));
 float lane=.5+.5*sin(37.*a+2.7*sin(17.2*a)+2.6*y);
 float tear=smoothstep(.1,.62,lane+.4*(1.-y)-.43*fallTime);
 float edge=1.-.12*(.5+.5*sin(37.*a+3.1*sin(16.6*a)+1.3*fallTime));
 if(y>edge)discard;
 float rim=exp(-pow((edge-y)*10.,2.));
 float fillet=pow(lane,7.)*smoothstep(.13,.7,y);
 float split=.5+.5*sin(29.*a+4.4*sin(11.3*a+.47)+.55*y);
 float lace=mix(1.,smoothstep(.22,.72,split),smoothstep(.25,.94,y));
 float alpha=life*tapered*tear*lace*(.17+.50*rim+.36*fillet);
 if(alpha<.008)discard;
 ink=vec4(mix(vec3(.078,.30,.34),vec3(.77,.95,.94),.73*rim+.25*fillet),alpha);
}`
