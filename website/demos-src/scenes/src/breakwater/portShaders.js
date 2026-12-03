// Lighting is evaluated in course coordinates so that wet reflections and
// architectural lights stay attached to their sources along the entire run.
const noise = `
float H(vec2 q){vec3 p=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1.,0.)),f.x),mix(H(i+vec2(0.,1.)),H(i+1.),f.x),f.y);}
`
export const skyVertex=`in vec3 position;uniform mat4 projectionMatrix,viewMatrix;out vec3 ray;
void main(){ray=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=vec4(clip.xy,.99998*clip.w,clip.w);}`
export const skyFragment=`
in vec3 ray;uniform vec4 tide;out vec4 ink;
${noise}
float cloud(vec2 q){return .53*N(q)+.27*N(q*2.03+17.2)+.13*N(q*4.07-6.)+.07*N(q*8.21);}
void main(){
 vec3 dir=normalize(ray);float elevation=dir.y;float nearH=exp(-max(0.,elevation)*5.4);
 vec2 q=dir.xz/(.21+max(0.,elevation))*1.35+vec2(tide.x*.002,0.);
 float vapour=cloud(q+vec2(cloud(q+4.),.58*cloud(q*1.47)));
 float lower=cloud(q*2.2-5.);float warm=exp(-2.9*pow(abs(dir.x+.54),2.));
 vec3 horizon=mix(vec3(.235,.276,.327),vec3(.49,.331,.283),warm*.87);
 vec3 sky=mix(vec3(.041,.078,.145),horizon,nearH);
 sky+=vec3(.095,.112,.125)*(vapour-.48)*1.45;
 sky*=1.-.38*smoothstep(.50,.75,vapour)*smoothstep(.0,.19,elevation);
 sky+=vec3(.145,.095,.060)*warm*nearH*smoothstep(.37,.63,lower);
 vec3 moon=normalize(vec3(.48,.37,-1.));float disc=length(dir-moon);
 float moonClear=.82-.49*smoothstep(.59,.72,vapour);
 sky+=moonClear*vec3(.72,.83,.91)*(.95*(1.-smoothstep(.0105,.012,disc))+.17*exp(-disc*16.)+.06*exp(-disc*4.));
 // A far shoreline remains on the horizon beyond the navigable harbour.
 float az=atan(dir.x,-dir.z);float h=elevation;
 for(int k=0;k<2;k++){
  float row=float(k),x=(az+.7)*mix(75.,112.,row)+14.4*row;
  float key=floor(x),f=fract(x),roof=.012+pow(H(vec2(key,row+27.)),2.)*.080;
  float edge=.004+fwidth(h);float mass=(1.-smoothstep(roof-edge,roof+edge,h))*(1.-smoothstep(.43,.49,abs(f-.5)));
  vec3 skyline=mix(vec3(.14,.184,.229),vec3(.106,.144,.183),row);
  float floorY=h*776.;float win=step(.52,H(vec2(floor(f*9.)+key*9.,floor(floorY))))*(1.-smoothstep(.16,.36,abs(fract(floorY)-.5)))*(1.-smoothstep(.16,.42,abs(fract(f*9.)-.5)));
  sky=mix(sky,skyline+win*vec3(.35,.27,.17)*.65,mass*.9);
 }
 ink=vec4(pow(max(sky,vec3(0.)),vec3(2.22))*.70,1.);
}`

export const surfaceVertex=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
out vec3 P;out vec3 norm;out vec3 tone;out vec4 flag;out float rangeZ;
void main(){P=position;norm=normal;tone=paint;flag=spec;vec4 eye=viewMatrix*modelMatrix*vec4(position,1.);rangeZ=-eye.z;gl_Position=projectionMatrix*eye;}
`
export const surfaceFragment=`
in vec3 P;in vec3 norm;in vec3 tone;in vec4 flag;in float rangeZ;
uniform sampler2D grit;uniform vec4 tide;uniform vec3 cameraPosition;
out vec4 ink;
${noise}
float course(float d){return 7.*sin(d/105.)+13.*sin(d/270.);}
float ribbon(float v,float w,float aa){return 1.-smoothstep(w,w+aa,abs(v));}
float band(float v,float a,float b,float aa){return smoothstep(a-aa,a+aa,v)*(1.-smoothstep(b-aa,b+aa,v));}
vec3 fog(vec3 c){float a=1.-exp(-max(rangeZ-12.,0.)*.00245);return mix(c,vec3(.221,.265,.297),a*.84);}
vec3 lampTint(float side){return mix(vec3(1.,.51,.212),vec3(.45,.77,.90),step(0.,side));}
void main(){
 float k=flag.x;float d=-P.z;float x=P.x-course(d);float t=tide.x;vec3 c=tone;
 if(k<.5){
  vec2 q=P.xz;vec4 broad=texture(grit,q*.062),chip=texture(grit,q*.94);
  float rough=chip.g;float wet=smoothstep(.28,.71,broad.r*.62+texture(grit,q*vec2(.14,.034)).b*.38);
  float aa=max(.016,fwidth(x));
  c=mix(vec3(.074,.101,.126),vec3(.104,.128,.141),rough)*(.78+.45*broad.r+.16*chip.b);
  float tyre=exp(-pow((mod(x+1.7,3.4)-.85)/.23,2.))+exp(-pow((mod(x+1.7,3.4)-2.55)/.23,2.));
  c*=1.-tyre*.105;
  float dash=band(fract((d+1.)/8.),.06,.56,.045);
  float paint=ribbon(abs(x)-1.7,.054,aa)*dash;
  float edge=ribbon(abs(x)-5.53,.080,aa);
  float grid=band(d,-3.95,-3.32,.015)*mod(floor((x+6.)*2.)+floor((d+3.95)*3.14),2.);
  grid+=band(d,994.5,995.2,.03)*mod(floor((x+6.)*2.)+floor((d-994.5)*3.),2.);
  float wear=.62+.31*chip.b;
  c=mix(c,vec3(.48,.55,.57),clamp((paint+grid)*wear,0.,.85));
  c=mix(c,vec3(.68,.55,.29),edge*wear);
  vec3 eye=cameraPosition;eye.z-=tide.y;float mirror=max(.03,eye.y-P.y);
  float wav=(broad.g-.5)*1.25+(rough-.5)*.30;
  for(int j=0;j<2;j++){
   float side=float(j)*2.-1.;float h=7.1;float spacing=31.;float off=mix(11.,27.,float(j));
   // Reflecting a local lamp in the road mirrors its position below the plane.
   // The camera-to-mirrored-lamp line intersects the asphalt at this position.
   float targetD=d+(d+eye.z)*h/mirror;
   float lampD=floor((targetD-off)/spacing+.5)*spacing+off;
   float amount=mirror/(mirror+h);
   float lx=course(lampD)+side*5.65;
   float rx=mix(eye.x,lx,amount);
   float rz=mix(-eye.z,lampD,amount);
   
   float width=.27+.011*max(0.,rangeZ);
   float streak=exp(-pow((P.x-rx+wav*.73)/width,2.))*exp(-abs(d-rz)*(.16+.12*rough));
   float lamppool=exp(-.042*pow(P.x-(course(d)+side*5.55),2.))*(.38+.62*pow(max(.0,cos((d-off)*.20268)),2.));
   float lines=.22+.85*wet+.31*smoothstep(.37,.70,chip.g);
   c+=lampTint(side)*(lamppool*.071+streak*.49*lines);
  }
  float bridge=band(d,355.,575.,18.);
  vec2 noiseQ=vec2(x*.40+rough*.8,d*.12);
  float lateral=exp(-pow((abs(x)-4.54+wav)/.70,2.));
  c+=bridge*vec3(.105,.29,.31)*lateral*(.73+.65*wet)*(.36+.64*N(noiseQ));
  // The low twin headlights pick out aggregate in front of the leading car.
  float lit=exp(-pow((x-tide.z)/4.55,2.))*band(d-tide.y,.4,34.,4.)*exp(-max(0.,d-tide.y)*.035);
  c+=vec3(.121,.145,.157)*lit*(.48+.52*rough);
 }else if(k<1.5){
  vec2 q=P.xz;float a=texture(grit,q*vec2(.023,.095)+vec2(t*.008,t*.004)).g;
  float b=texture(grit,q*vec2(.064,.23)-vec2(0.,t*.013)).b;
  float wave=sin(q.x*.78+q.y*1.12+t*1.3+a*5.);
  float crosswave=sin(q.x*.23-q.y*2.3+t*.97+b*4.);
  float rip=smoothstep(.51,.8,.45*a+.35*b+.12*wave+.08*crosswave);
  float facing=clamp(1.-8./max(8.,rangeZ),0.,1.);
  c=mix(vec3(.032,.085,.113),vec3(.110,.195,.232),facing*(.55+.43*b))*(.83+.24*a);
  float columns=pow(.5+.5*sin(P.x*.117+.068*P.z+.58*wave),13.)*pow(.5+.5*sin(P.x*.33-.1*crosswave),2.);
  c+=rip*columns*(vec3(.95,.59,.27)+vec3(-.53,.04,.52)*step(.6,b));
  c+=vec3(.091,.161,.179)*rip*(.20+.80*facing);
  vec3 eye=cameraPosition;eye.z-=tide.y;
  float level=eye.y+1.47;
  // Near-vertical glints come from floodlights on the opposite side of the basin.
  float target=d+(d+eye.z)*10./level;
  float lightD=floor((target-12.)/41.+.5)*41.+12.;
  float fraction=level/(level+10.);
  for(int i=0;i<2;i++){
   float side=float(i)*2.-1.;
   float sourceX=course(lightD)+side*(i==0?61.:85.);
   float mirrorX=mix(eye.x,sourceX,fraction),mirrorD=mix(-eye.z,lightD,fraction);
   float pattern=.19+.81*smoothstep(-.28,.86,wave*.62+crosswave*.38);
   float glint=exp(-abs(P.x-mirrorX+(wave+crosswave)*.63)*.22-abs(d-mirrorD)*.053);
   c+=lampTint(side)*glint*pattern*(.63+.37*a);
  }
 }else if(k<2.5){
  // Lit offices have individually occupied rooms and continuous dark mullions.
  vec2 wall=vec2(abs(norm.z)>.53?P.x:P.z,P.y);
  vec2 tile=wall/vec2(2.3,2.65);vec2 cell=floor(tile);vec2 f=fract(tile);
  float win=band(f.x,.11,.82,.045)*band(f.y,.30,.68,.06)*step(.46,H(cell+flag.y));
  float mullion=1.-.73*ribbon(f.x-.49,.017,.015);
  float blind=.37+.63*step(.36,H(cell+53.3)+f.y*.34);
  win*=mix(1.,mullion*blind,clamp(1.-fwidth(tile.x)*3.,0.,1.));
  float floors=H(vec2(floor(cell.y*.42),flag.y));
  vec3 light=mix(vec3(.80,.58,.35),vec3(.48,.72,.79),H(cell+31.));
  float amount=1.-smoothstep(.22,.83,max(fwidth(tile.x),fwidth(tile.y)));
  c=tone*(.63+.32*abs(norm.x))+.018*N(wall*.18);
  float intensity=.17+.50*pow(floors,1.55)+.28*pow(H(cell+52.),5.);
  c+=win*light*intensity*amount*step(abs(norm.y),.5);
 }else if(k<3.5){
  // Pressed steel corrugations, grime below the eaves and worn corner rails.
  vec2 wall=vec2(abs(norm.x)>.6?P.z:P.x,P.y);
  float kxy=wall.x*3.1;
  float corr=mix(.82,1.14,smoothstep(.15,.33,fract(kxy))*(1.-smoothstep(.65,.79,fract(kxy))));
  float aa=1.-smoothstep(.18,.58,fwidth(kxy));corr=mix(.96,corr,aa);
  float edge=max(ribbon(flag.w-.045,.018,.016),ribbon(flag.w-.963,.020,.012));
  c=tone*(.76+.24*abs(norm.x)+.22*max(norm.y,0.))*corr;
  c*=.78+.32*texture(grit,wall*vec2(.041,.16)).g;c+=edge*vec3(.068,.069,.067);
  if(abs(norm.x)<.4&&abs(norm.y)<.45){
   float locks=ribbon(abs(flag.z-.5)-.226,.018,.012)+ribbon(flag.z-.50,.010,.010);
   c=mix(c,vec3(.17,.19,.19),clamp(locks,0.,1.)*.68);
  }
 }else if(k<4.5){
  float chevron=band(fract((d+P.y*1.52)*.54),.1,.48,.045);
  float yellow=step(.75,fract((d+13.)/28.))*chevron;
  c=mix(tone,vec3(.50,.37,.14),yellow)*(.84+.25*texture(grit,P.yz*.22).g);
  c*=.78+.24*max(norm.y,0.)+.14*abs(norm.x);
 }else if(k<5.5){
  c=tone*(.64+.39*max(0.,dot(normalize(norm),normalize(vec3(-.51,.69,.48))))+.23*abs(norm.x));
  c+=vec3(.027,.039,.046)*max(0.,norm.y);
 }else{c=tone;}
 if(k>1.5&&k<5.5){
  float y=P.y;
  float nearLamp=exp(-abs(mod(d-11.+15.5,31.)-15.5)*.19);
  float nearLampR=exp(-abs(mod(d-27.+15.5,31.)-15.5)*.18);
  vec3 a=vec3(.22,.35,.46);
  vec3 key=vec3(1.12,.68,.40)*nearLamp*exp(-abs(x+6.)*.075)+vec3(.41,.79,.94)*nearLampR*exp(-abs(x-6.)*.10);
  float skyFace=.4+.6*max(0.,norm.y);
  float heightFade=exp(-abs(y-5.)*.080);
  float painted=step(2.55,k);
  c*=mix(vec3(1.),a*(.76+.44*skyFace)+key*(.81+.25*abs(norm.x))*heightFade,painted);
  float elevation=band(P.y,5.,29.,2.);
  float crane=step(.18,tone.r-tone.b)*smoothstep(13.,21.,abs(x))*elevation;
  float grazing=clamp(.55+.28*norm.x+.18*norm.z,0.,1.);
  c+=crane*tone*vec3(.98,.77,.51)*grazing*(.58+.42*cos(d*.21+P.y*.18));
  vec3 beaconWash=vec3(.38,.48,.53)*exp(-length(vec2(x-26.,d-865.))*.095);
  c+=beaconWash*tone*max(.15,abs(norm.z))*(1.-smoothstep(20.,24.,P.y));
 }
 vec3 outputColor=pow(max(fog(c),vec3(0.)),vec3(2.10))*.85;
 if(k>5.5)outputColor=mix(outputColor,tone*1.55,exp(-max(0.,rangeZ)*.0035)*.86);
 ink=vec4(outputColor,1.);
}`
export const glowVertex=`
in vec3 position;in vec4 lightData;in vec3 lightTint;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec2 local;out vec3 tint;out float energy;
void main(){vec4 eye=viewMatrix*modelMatrix*vec4(position,1.);local=lightData.xy;tint=lightTint;
 // A minimum angular footprint keeps distant navigation lights from aliasing.
 float radius=max(lightData.z,-eye.z*.0022);eye.xy+=local*radius;
 energy=lightData.w*exp(-max(0.,-eye.z-30.)*.0033);gl_Position=projectionMatrix*eye;}
`
export const glowFragment=`in vec2 local;in vec3 tint;in float energy;out vec4 ink;
void main(){float r=length(local);if(r>=1.)discard;
 float halo=exp(-r*5.1)*.45+exp(-r*r*215.)*.85;
 halo+=.095*exp(-abs(local.y)*66.-abs(local.x)*4.4);
 float intensity=energy*halo*(1.-smoothstep(.67,1.,r));ink=vec4(tint*intensity,intensity);}`
