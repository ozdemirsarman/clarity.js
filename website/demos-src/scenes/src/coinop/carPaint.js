import {material} from '@clarity-js/gl'
const vertex=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 conditions,lamps;out vec3 localP,worldP,surfN,pigment;out float finish;
void main(){
 vec3 p=position,n=normal;float k=spec.x;
 if(k>10.5){
  float driver=step(11.5,k);float s=lamps.w;
  float arc=.035+(1.45+.06*driver)*(.5-.5*cos(s+.065*driver));
  float z=mix(-.56,.122,driver)+p.x*cos(arc)-p.y*sin(arc);
  float slide=p.x*sin(arc)+p.y*cos(arc),h=.027+slide/.695;
  float w=.753-.175*h;float u=z/w;
  p=vec3(-.624+.522*h+.045*u*u-.008, .816+.460*h+.022*(1.-u*u)+p.z,z);n=vec3(-.65,.74,.06*u);k=4.;
 }
 if(k<1.5){p.y+=smoothstep(.40,.86,n.y)*conditions.z*(.007+.005*sin(p.x*11.+p.z*5.));}
 vec4 w=modelMatrix*vec4(p,1.);worldP=w.xyz;localP=p;surfN=normalize(mat3(modelMatrix)*n);pigment=paint;finish=k;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
in vec3 localP,worldP,surfN,pigment;in float finish;uniform vec4 conditions,lamps;uniform vec3 cameraPosition;out vec4 colour;
float hash(vec3 p){p=fract(p*vec3(.103,.113,.137));p+=dot(p,p.yzx+21.4);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 float back=mix(mix(hash(a),hash(a+vec3(1.,0.,0.)),t.x),mix(hash(a+vec3(0.,1.,0.)),hash(a+vec3(1.,1.,0.)),t.x),t.y);
 float fore=mix(mix(hash(a+vec3(0.,0.,1.)),hash(a+vec3(1.,0.,1.)),t.x),mix(hash(a+vec3(0.,1.,1.)),hash(a+1.),t.x),t.y);
 return mix(back,fore,t.z);}
float band(float x,float width,float fade){return 1.-smoothstep(width,width+fade,abs(x));}
vec3 neonField(vec3 p,vec3 r,float wet,float rough){
 // Intersect the reflected ray with the shopfront. Bent fender and hood
 // normals break its luminous blade and marquee into differently sized streaks.
 float hit=(-1.74-p.z)/min(-.06,r.z);vec2 q=(p+r*hit).xy;
 q+=wet*.032*vec2(sin(p.x*45.+p.z*68.),sin(p.z*54.+p.y*21.));
 float gate=smoothstep(-.025,.16,-r.z)*smoothstep(-.05,.2,hit);
 float pink=exp(-pow((q.x+.65)/(.44+rough),2.)-pow((q.y-2.54)/(1.23+rough),2.));
 float magenta=band(q.y-2.45,.012,.31+rough)*band(q.x-1.4,1.87,.62+rough);
 float aqua=band(q.y-2.15,.035,.11+rough)*band(q.x-1.38,1.8,.5);
 float mottled=.78+.22*noise(vec3(q*.91,1.2));
 return (vec3(.47,.016,.164)*pink+vec3(.29,.022,.132)*magenta+vec3(.013,.060,.082)*aqua)*gate*mottled;
}
void main(){
 vec3 n=normalize(surfN),v=normalize(cameraPosition-worldP),r=reflect(-v,n);
 float wet=conditions.y,cover=conditions.z,flash=conditions.w,head=lamps.x,neon=lamps.y;
 vec3 moon=normalize(vec3(-.51,.81,.34)),signLight=normalize(vec3(-.47,.52,-.86));
 vec3 sodium=normalize(vec3(.48,.83,-.23));float nl=max(dot(n,moon),0.),sky=.5+.5*n.y;
 float fres=pow(1.-clamp(dot(n,v),0.,1.),3.6),nm=max(dot(n,signLight),0.);
 float flakes=hash(floor(localP*249.));float dither=hash(vec3(floor(gl_FragCoord.xy),1.));
 float hue=.70+.28*sky;
 vec3 c=pigment*(vec3(.079,.092,.121)+vec3(.226,.284,.361)*(nl*.69+sky*.25));
 c+=pigment*vec3(.38,.074,.209)*nm*neon*.58;
 c+=pigment*vec3(.30,.214,.136)*.34*max(dot(n,sodium),0.);
 c*=.925+.089*flakes;
 float chrome=1.-smoothstep(.1,.5,abs(finish-1.)),alloy=1.-smoothstep(.1,.5,abs(finish-8.)),paint=1.-step(.5,finish),glass=1.-smoothstep(.1,.5,abs(finish-3.));
 float gloss=paint*.82+chrome+alloy*.43+glass*.90;
 vec3 env=neonField(worldP,r,wet,mix(.035,.15,1.-gloss));
 float fine=abs(n.y)>.55?noise(localP*47.):noise(localP*vec3(62.,15.,62.));
 vec3 skyReflection=mix(vec3(.014,.019,.028),vec3(.120,.165,.220),smoothstep(-.19,.88,r.y));
 float beam=pow(max(0.,dot(r,normalize(vec3(.44,.75,-.32)))),mix(37.,77.,wet));
 float edge=pow(max(0.,dot(r,normalize(vec3(-.46,.50,.69)))),32.);
 if(paint>.5){
  c+=skyReflection*(.13+.23*fres)+env*(.13+wet*.59)*neon*(.59+.51*fine);
  float weathering=.5+.5*sin(localP.z*39.+localP.x*67.+fine*15.);
  float droplets=smoothstep(.746,.864,fine)*smoothstep(.57,.77,weathering);
  c+=wet*droplets*vec3(.064,.071,.080)*(.34+.66*sky);
  c*=1.-.12*smoothstep(.18,.86,localP.z)*smoothstep(.17,.61,.77-localP.y);
  c+=vec3(.32,.18,.104)*beam*(.17+.21*wet)+vec3(.091,.12,.16)*edge;
  // Interrupted horizontal shine from the arcade strip across the hood shoulder.
  float hood=(1.-smoothstep(-.65,-.51,localP.x))*smoothstep(.67,.739,localP.y)*smoothstep(.56,.95,n.y);
  // The clearcoat carries one image of the bright joint between the arcade
  // tubes. Its position follows the angle halfway between eye and source.
  vec3 fromBlade=normalize(vec3(-1.11,2.86,-1.45)-worldP);
  vec3 h=normalize(v+fromBlade);
  vec3 h0=normalize(normalize(vec3(-.56,.445,.70))+normalize(vec3(.13,2.27,-2.98)));
  vec2 slope=h.xz/max(.12,h.y)-h0.xz/max(.12,h0.y);
  vec2 q=localP.xz-vec2(-1.51,.11)-slope*vec2(.39,.35);
  q=vec2(q.x+.29*q.y,q.y-.22*q.x);
  float grain=noise(vec3(localP.x*74.,1.3,localP.z*58.));
  float run=noise(vec3(localP.x*32.+.11*conditions.x,3.9,localP.z*29.));
  float etch=.016*(grain-.5)+.022*(run-.5);
  float needle=exp(-pow((q.x+etch)/.046,2.)-pow(q.y/.132,2.));
  float halo=exp(-pow(q.x/.124,2.)-pow(q.y/.174,2.));
  float glint=0.;
  vec2 bead=localP.xz*vec2(34.,31.);
  vec2 tile=floor(bead);
  vec2 offset=vec2(hash(vec3(tile,2.61)),hash(vec3(tile,7.98)))*.60+.20;
  vec2 bubble=(fract(bead)-offset)*vec2(1.14,.87);
  float meniscus=exp(-33.*dot(bubble+vec2(.070,-.062),bubble+vec2(.070,-.062)));
  float rind=1.-smoothstep(.18,.32,length(bubble));
  vec2 spray=q/vec2(.27,.28);
  glint=exp(-dot(spray,spray))*meniscus*smoothstep(.31,.62,grain)*
        smoothstep(.63,.79,hash(vec3(tile,4.49)));
  float echo=exp(-pow((q.x+.081+etch)/.015,2.)-pow((q.y-.101)/.064,2.))+
             .54*exp(-pow((q.x-.114+etch)/.013,2.)-pow((q.y+.056)/.078,2.));
  float strength=neon*wet*hood*(1.-smoothstep(.16,.68,cover));
  c+=strength*(vec3(.32,.002,.13)*halo+vec3(1.37,.045,.51)*needle*(.18+1.34*grain)*(1.-.56*rind)+
              vec3(3.30,1.14,2.18)*glint+vec3(.50,.022,.235)*echo*(.17+run));
 }else if(chrome>.5||alloy>.5){
  float horizon=band(r.y-.12,.043,.16);
  c+=mix(.5,1.,chrome)*(skyReflection*(.72+fres*.35)+horizon*vec3(.10,.113,.145)+env*.85*neon+beam*vec3(.50,.34,.19));
 }else if(glass>.5){
  c=vec3(.018,.036,.054)+skyReflection*.34+env*(.25+.46*fres)*neon;
  c+=vec3(.095,.128,.19)*pow(max(n.y,0.),2.)*.20;
 }else if(finish>4.5&&finish<5.5){
  float mainLens=step(.475,abs(localP.z));
  vec2 lens=vec2(abs(localP.z)-mix(.365,.585,mainLens),localP.y-.54)/.088;
  float ring=length(lens),rimLight=band(ring-.755,.017,.115)*(.46+.54*max(0.,-lens.y));
  float flute=.5+.5*cos(lens.x*44.+.42*sin(lens.y*7.));
  float bulb=exp(-dot(lens-vec2(.03,-.09),lens-vec2(.03,-.09))*49.);
  float flare=exp(-pow((lens.x+.20)/.275,2.)-pow((lens.y-.45)/.18,2.));
  c=mix(vec3(.074,.072,.049),vec3(.044,.058,.068),mainLens)*(.57+.65*max(0.,lens.y)+.23*flute);
  c+=vec3(.19,.206,.212)*(rimLight+.39*flare+.51*bulb)+vec3(.042,.041,.03)*flute*smoothstep(.12,.65,ring);
  c+=head*vec3(2.65,1.88,1.08)*(.61+.13*flute+.34*bulb+.12*rimLight);
 }else if(finish>5.5&&finish<6.5){
  c=pigment*vec3(.40,.48,.55)+vec3(.064,.003,.005);c+=head*vec3(.75,.015,.008);
 }else if(finish>6.5&&finish<7.5){c=pigment*(.60+1.16*head);}
 c+=flash*(pigment*vec3(.79,.85,1.16)*(.12+.88*nl)+skyReflection*.065*gloss);
 float coating=0.;
 if(paint>.5||glass>.5||chrome>.5||alloy>.5){
  float lifting=smoothstep(.35,.89,n.y);
  float crystals=.63*noise(localP*vec3(13.,18.,15.))+.24*noise(localP*42.)+.13*flakes;
  float drift=crystals*.46+cover*(.91+.14*noise(localP*2.7));
  coating=smoothstep(.47,.64,drift)*smoothstep(.03,.21,cover)*lifting;
  if(glass>.5){
   float border=smoothstep(.42,.70,abs(localP.z))+.70*(1.-smoothstep(.847,.955,localP.y));
   float track=smoothstep(.22,.73,abs(localP.z+.08))*.65+.18;
   coating*=clamp(.14+border*.65+crystals*.20,0.,.97)*mix(1.,track,smoothstep(.03,.53,wet));
  }
  vec3 ice=mix(vec3(.26,.313,.395),vec3(.50,.59,.69),crystals)*(.68+.36*nl+flash*.56);
  ice+=neon*vec3(.096,.015,.047)*nm;
  c=mix(c,ice,coating);
 }
 c+=vec3((dither-.5)*.0024);c=max(c,vec3(.0004));
 float alpha=1.;
 if(glass>.5)alpha=clamp(.54+.21*fres+coating*.28,.48,.97);
 colour=vec4(c,alpha);
}`
export function carPaint(uniforms,glazing=false){return material({vertex,fragment,uniforms,cull:'none',...(glazing?{blend:'alpha',depthWrite:false}:{})})}
