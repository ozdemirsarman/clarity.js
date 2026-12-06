export const basicVertex=`
in vec3 position,normal;in vec4 mark;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP,vWorld,vN;out vec4 vMark;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vWorld=w.xyz;vN=mat3(modelMatrix)*normal;vMark=mark;gl_Position=projectionMatrix*viewMatrix*w;}`
export const colors=`
vec3 spectrum(float f){return mix(mix(vec3(.115,.84,.89),vec3(.59,.28,1.),clamp(f,0.,1.)),vec3(1.,.52,.19),clamp(f-1.,0.,1.));}
vec3 medusa(float f,float id){vec3 pearl=mix(vec3(.65,.94,.98),vec3(1.,.45,.64),smoothstep(.13,.85,fract(id*.64+.81)));
 vec3 violet=mix(vec3(.42,.43,1.),vec3(1.,.29,.81),.37+.49*sin(id*7.+.7));
 vec3 gold=mix(vec3(1.,.54,.18),vec3(1.,.84,.58),fract(id*.6+.2));return mix(mix(pearl,violet,clamp(f,0.,1.)),gold,clamp(f-1.,0.,1.));}`
const noise=`
float hash21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grains(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);}`
export const instrumentFrag=`in vec3 vP,vWorld,vN;in vec4 vMark;uniform sampler2D chamber,plate;uniform vec3 cameraPosition;uniform vec4 water;out vec4 pixel;`+noise+colors+`
void main(){
 vec3 eye=normalize(cameraPosition-vWorld),n=normalize(vN);n=dot(n,eye)<0.?-n:n;
 vec3 key=normalize(vec3(-.61,.65,.54)),r=reflect(-eye,n);float edge=pow(1.-max(0.,dot(eye,n)),2.7);
 float kind=vMark.x,broad=grains(vP.xy*9.+vP.z*7.),grain=grains(vP.xy*220.+vP.z*53.);
 vec2 envUv=vec2(.53+.53*r.x,.53-.42*r.y);vec3 env=texture(chamber,clamp(envUv,.002,.998)).rgb;
 float light=.41+.56*max(dot(n,key),0.)+.12*(.5+.5*n.y)+.10*max(dot(n,normalize(vec3(.57,.23,-.38))),0.);
 float strip=pow(max(dot(r,normalize(vec3(-.42,.69,.61))),0.),23.);
 float rim=pow(max(dot(r,normalize(vec3(.69,.45,.379))),0.),31.);
 vec3 c;
 if(kind<.5){
  c=mix(vec3(.047,.147,.168),vec3(.086,.266,.263),.26+.60*broad)*light;
  c+=env*(.115+.34*edge)+vec3(1.,.85,.65)*strip*.51+vec3(.41,.83,.90)*rim*.48;
  c+=.012*(grain-.5);
 }else{
  float patina=pow(clamp(.33*broad+.67*grains(vP.xy*23.+vP.z*6.),0.,1.),3.);
  vec3 gold=mix(vec3(.66,.332,.135),vec3(.97,.70,.387),.25+.44*broad);
  c=mix(gold,vec3(.18,.28,.24),patina*.70)*light;
  c*=.94+.083*grain;c+=env*(.20+.32*edge)+vec3(1.,.85,.56)*strip*.79+vec3(.59,.82,.97)*rim*.52;
  if(kind>1.5&&kind<2.5){
   vec2 q=vP.xy-vec2(0,.14);float a=atan(q.y,q.x)/6.28318+.5;
   float dash=1.-smoothstep(.09,.23,abs(fract(a*160.+.5)-.5)*2.);
   float deep=step(.75,fract(a*32.));float radius=length(q);
   c*=1.-.58*dash*(1.-smoothstep(1.060+.007*deep,1.068+.009*deep,radius));
  }
  if(kind>2.5&&kind<3.5){float s=abs((vMark.y-.63)*6.28);float slot=(1.-smoothstep(.065,.13,abs(sin(s))))*smoothstep(.0,.35,vMark.z);c*=1.-.63*slot;}
  if(kind>3.5&&kind<4.5){
   vec2 q=(vP.xy-vec2(.51,-1.161))/.084;float a=atan(q.y,q.x),rad=length(q);
   c=vec3(.88,.835,.66)*(.81+.11*grain);float ticks=(1.-smoothstep(.09,.19,abs(sin(25.*a))))*smoothstep(.66,.73,rad);
   vec2 dir=vec2(cos(1.25-water.z*.67),sin(1.25-water.z*.67));float needle=(1.-smoothstep(.025,.052,abs(q.x*dir.y-q.y*dir.x)))*smoothstep(-.14,-.07,dot(q,dir))*(1.-smoothstep(.65,.75,rad));
   c=mix(c,vec3(.11,.14,.13),max(ticks,needle));c=mix(c,vec3(.61,.28,.17),1.-smoothstep(.05,.10,rad));
  }
  if(kind>4.5){vec2 tuv=(vP.xy-vec2(-.338,-1.208))/vec2(.596,.088);if(tuv.x>=0.&&tuv.x<=1.&&tuv.y>=0.&&tuv.y<=1.){float ink=texture(plate,vec2(tuv.x,1.-tuv.y)).r;c=mix(c,vec3(.067,.125,.122),ink*.96);}}
 }
 pixel=vec4(clamp(c,0.,1.),1.);
}`
export const backFrag=`in vec3 vP,vWorld,vN;in vec4 vMark;uniform vec4 water;out vec4 pixel;`+noise+colors+`
void main(){
 vec2 q=vP.xy-vec2(0,.14),p=q*.99;float r=length(q),t=water.x;vec3 tint=spectrum(water.y);
 float caustic=sin(p.x*13.+p.y*7.+t*.6+1.75*sin(p.y*8.-t*.28))+sin(p.x*6.-p.y*13.-t*.31+1.61*cos(p.y*5.+p.x*4.));
 caustic=exp(-8.5*abs(caustic));
 float filament=exp(-15.*abs((sin(p.y*8.+1.7*sin(p.x*6.+t*.12))+sin(p.y*10.+p.x*5.-t*.24))));
 float brim=pow(smoothstep(.69,1.,r),2.)*(.64+.36*cos(atan(q.y,q.x)+.6));
 float lamp=exp(-3.*length(q-vec2(-.46,.61)))+.7*exp(-3.5*length(q-vec2(.45,-.60)));
 float wedge=smoothstep(-.94,.83,p.y)*(.50+.5*sin(p.x*19.+p.y*3.+t*.08));
 vec3 c=vec3(.021,.046,.095)+tint*(.063+.088*lamp+.15*brim+.017*wedge);
 c+=tint*(.067*caustic+.044*filament)*(.40+.60*pow(r,2.))*(.71+.29*water.z);
 vec2 h1=(q-vec2(-.26,.32))*vec2(1.,1.1),h2=(q-vec2(.37,.25))*vec2(1.,1.12);
 c+=.050*medusa(water.y,0.)*exp(-13.*dot(h1,h1))+.033*medusa(water.y,1.)*exp(-20.*dot(h2,h2));
 c+=tint*water.w*.12*(.68+.32*cos(21.*r-t*4.));pixel=vec4(c,1.);
}`
export const glassFrag=`in vec3 vP,vWorld,vN;in vec4 vMark;uniform sampler2D chamber;uniform vec3 cameraPosition;uniform vec4 water;out vec4 pixel;`+colors+`
void main(){
 vec2 p=vP.xy-vec2(0,.14);float r=length(p);
 vec3 n=normalize(vec3(.49*p,1.)),e=normalize(cameraPosition-vWorld),refl=reflect(-e,n);
 vec3 echo=texture(chamber,clamp(vec2(.60+.53*refl.x,.42-.40*refl.y),.002,.998)).rgb;
 vec2 v=(p-vec2(-.34,.79));float oval=length(vec2(v.x+.53*v.y,v.y*1.88));
 float streak=exp(-pow((oval-.535)*34.,2.))*smoothstep(.07,.49,p.y)*(1.-smoothstep(-.68,.03,p.x));
 float boundary=pow(smoothstep(.87,.979,r),2.);vec3 c=echo*1.07+vec3(.61,.82,.94)*streak;
 c=mix(c,spectrum(water.y)*.80+.18,boundary*.86);float a=.096+.42*boundary+.26*streak;
 pixel=vec4(c,a);
}`
export const roomFrag=`in vec2 uv;uniform sampler2D chamber;uniform vec4 framing,bench;out vec4 pixel;
void main(){vec2 st=(uv-.5)*framing.xy+.5+framing.zw;vec3 c=texture(chamber,clamp(st,.0,1.)).rgb;
 vec2 shadow=(uv-bench.xy)*bench.zw;
 c*=1.-.50*exp(-dot(shadow,shadow));pixel=vec4(c,1.);}`
