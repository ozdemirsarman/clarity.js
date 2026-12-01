const noise=`
float h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float field(vec2 p){vec2 q=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(q),h2(q+vec2(1.,0.)),f.x),mix(h2(q+vec2(0.,1.)),h2(q+vec2(1.,1.)),f.x),f.y);}
float front(float t){return atan(sin(.54*t-.88-uCycle.x),cos(.54*t-.88-uCycle.x));}
float burn(float d){return smoothstep(-1.19,-.64,d)*(1.-smoothstep(.025,.16+uCycle.w*.11,d));}
`
export const terrainVert=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 uCycle,uWeather;
out vec3 vP,vN,vPaint;out vec4 vSpec;out float vDepth;
${noise}
void main(){
 vec3 p=position;float k=spec.x;float d=front(spec.y);float hot=burn(d);
 if(k>2.5&&k<4.5){float sway=.013*(.68+uWeather.x*.53)*sin(1.35*uCycle.y+3.*p.y+p.z*2.02);p.x+=sway;p.z+=.58*sway;}
 if(k>4.5&&k<5.5){
   float head=d-.044*(1.-spec.z*spec.z)+.059*spec.z+.025*sin(spec.z*6.+uCycle.y*3.);
   float mass=exp(-head*head*81.);
   float crest=(.42+.49*uCycle.w)*mass*(.91+.09*cos(spec.z*9.+uCycle.y*4.));
   p.xz+=vec2(-sin(spec.y),cos(spec.y))*(.27+.17*uCycle.w)*mass*(1.-.65*spec.z*spec.z);
   p.y+=(crest+.024*hot+(.007+.018*uWeather.x)*sin(spec.y*25.-uCycle.y*2.8+spec.z*2.7))*(1.-.66*spec.z*spec.z);
 }
 if(k>5.5 && k<6.5 && spec.w>1.){
   float f=spec.w-1.;float eddy=sin(f*16.-uCycle.y*3.7+spec.y)*.012+sin(f*29.-uCycle.y*7.1+spec.z*5.)*.005;
   p.x+=f*eddy;p.z+=f*eddy*.63;
 }
 if(k>6.5){
   float scatter=paint.y,u=spec.w;float liftGate=exp(-d*d/(.018+.017*uCycle.w));
   float pulse=.58+.42*sin(uCycle.y*(2.1+scatter*1.4)+scatter*42.);
   float width=(.013+.045*scatter)*(.22+.78*sin(u*3.14159))*(1.-.60*u);
   float arc=(.24+.48*scatter*scatter+.49*uCycle.w)*pulse;
   vec3 along=vec3(cos(spec.z),0.,sin(spec.z)),across=vec3(-sin(spec.z),0.,cos(spec.z));
   float travel=(.21+.48*scatter)*(.70+.35*uCycle.w);
   p+=liftGate*(along*(travel*u*(.72+.28*sin(u*3.14159)))+across*(paint.x*width+.040*sin(u*7.+uCycle.y*2.+spec.y)*u)+vec3(0.,.04+arc*sin(u*3.14159)+.027*u,0.));
 }
 vP=p;vN=normal;vPaint=paint;vSpec=spec;vec4 eye=viewMatrix*modelMatrix*vec4(p,1.);vDepth=-eye.z;gl_Position=projectionMatrix*eye;
}`
export const terrainFrag=`
in vec3 vP,vN,vPaint;in vec4 vSpec;in float vDepth;
uniform vec4 uCycle,uWeather;uniform vec3 cameraPosition;out vec4 outColor;
${noise}
// Distance between the nearest two warped mineral cells delineates interrupted
// oblique fractures. Each joint has its own face tilt and a fresh pale edge.
vec3 fracture(vec2 p){
 vec2 cell=floor(p),local=fract(p),face=vec2(0.);float near1=10.,near2=10.;
 for(int y=-1;y<=1;y++){
   for(int x=-1;x<=1;x++){
     vec2 g=vec2(float(x),float(y));vec2 id=cell+g;
     vec2 offset=vec2(h2(id+4.),h2(id+19.));
     vec2 delta=g+.16+.68*offset-local;float ds=dot(delta,delta);
     if(ds<near1){near2=near1;near1=ds;face=offset-.5;}else{near2=min(near2,ds);}
   }
 }
 return vec3(sqrt(near2)-sqrt(near1),face);
}
void main(){
 float k=vSpec.x;float t=vSpec.y;float d=front(t);float hot=burn(d);float time=uCycle.y;float warmth=uCycle.z;
 vec3 n=normalize(vN);vec3 viewDir=normalize(cameraPosition-vP);
 if(k>2.5&&k<4.5&&dot(n,viewDir)<0.)n=-n;
 vec3 light=normalize(vec3(-.62,.91,.52));vec3 fill=normalize(vec3(.52,.19,-.88));vec3 halfDir=normalize(light+viewDir);
 float shine=pow(max(0.,dot(n,halfDir)),31.);float rim=pow(1.-abs(dot(n,viewDir)),2.7);
 vec3 c=pow(max(vPaint,vec3(.0001)),vec3(1.72));
 float ambient=.385+.245*max(n.y,0.);float sun=.89*max(0.,dot(n,light));
 float farTint=clamp((vDepth-8.)*.070,0.,.47);
 float depthInBank=t*.345+.071*sin(t*2.10)+.053*cos(t*.77)+.14-vP.y;
 if(k<.5){
   vec2 rockUV=vec2(dot(vP.xz,vec2(.68,.57)),vP.y);
   float grain=field(rockUV*vec2(66.,94.)),vein=field(rockUV*vec2(8.,21.)),scar=field(rockUV*vec2(4.,52.)+vein*1.4);
   c*=.63+.40*vein+.28*grain;
   c+=vec3(.031,.040,.040)*smoothstep(.64,.93,scar)*(.24+vein);
   float lichen=smoothstep(.48,.84,vein*.73+grain*.27)*(1.-smoothstep(-.04,.48,depthInBank));
   c=mix(c,vec3(.032,.085,.046)*(.66+.68*grain),lichen*.72);
   c*=ambient+sun;c+=vec3(.046,.075,.08)*rim*max(0.,dot(n,fill));
   if(k>.10){
     vec2 axes=vec2(dot(vP.xz,vec2(.78,-.64))+.23*vP.y,vP.y+.20*dot(vP.xz,vec2(.42,.90)));
     float bed=field(axes*7.2+.5);vec3 joint=fracture(axes*vec2(3.4,6.3)+vec2(.48*bed,.34*vein));
     vec3 cutNormal=normalize(n+vec3(joint.y*.78,.27*joint.z,.51*joint.z));
     float skyGate=.42+.58*max(0.,dot(cutNormal,normalize(vec3(-.52,.21,.83))));
     float split=1.-smoothstep(.008,.064,joint.x);
     float cut=smoothstep(.019,.091,joint.x)*(1.-smoothstep(.093,.166,joint.x));
     float mineral=.40+.60*vein;float steppe=smoothstep(.26,.80,bed+.22*joint.y);
     c+=vec3(.021,.024,.035)*skyGate*(.30+.49*mineral+.58*steppe);
     c+=vec3(.016,.017,.023)*cut*skyGate*mineral+.011*vec3(.81,.82,1.)*steppe*grain;
     c*=1.-.46*split*mineral;
     float heated=exp(-abs(d+.18)*3.7-max(0.,depthInBank)*1.9);
     c+=vec3(.128,.036,.0055)*heated*(.32+.68*warmth)*(.32+.55*steppe+.34*cut);
   }
 }else if(k<1.5){
   float lich=field(vP.xz*8.+vec2(vP.y)),fibre=field(vP.xz*56.);
   float duff=field(vP.xz*3.8+lich*1.2),tuft=field(vP.xz*23.+vec2(lich*4.,duff*3.));
   c=mix(c,vec3(.109,.135,.043),.37*smoothstep(.41,.80,duff));
   c*=.66+.34*lich+.31*fibre;c*=.66+.65*(max(n.y,0.)*.54+max(0.,dot(n,light))*.46);
   c+=vec3(.032,.048,.009)*smoothstep(.47,.85,tuft)*(.28+.72*fibre);
   c*=1.-vSpec.w*(.70+.26*field(vP.xz*27.));
 }else if(k<2.5){
   float grain=field(vec2(dot(vP.xz,vec2(1.,.54))*112.,vP.y*12.));
   c*=.69+.46*grain;c*=ambient+sun;
 }else if(k<4.5){
   float season=uWeather.y;
   if(k<3.5){
     vec3 autumn=vec3(.79,.31,.064)*(c.r*.88+c.g*.91);
     c=mix(c,c*vec3(.74,1.,1.27),.83*smoothstep(.05,.93,season)*(1.-smoothstep(1.,1.9,season)));
     c=mix(c,autumn,.66*smoothstep(1.,1.94,season));
     float blade=1.-smoothstep(.015,.13,abs(vSpec.z-.5));
     float veins=.5+.5*sin(47.*vSpec.w+9.*abs(vSpec.z-.5));
     c*=.92+.08*veins;c+=vec3(.042,.061,.018)*blade*(.35+.65*max(n.y,0.));
   }else{
     c=mix(c,c*vec3(1.28,.71,.48),.62*smoothstep(.1,.96,season)*(1.-smoothstep(1.,1.9,season)));
     c=mix(c,c*vec3(.81,.96,1.24),.76*smoothstep(1.,1.93,season));
   }
   if(k>4.15){
     vec2 beds=vP.xz*58.+vP.y*vec2(13.,41.);
     vec2 id=floor(beds);vec2 uv=fract(beds)-.5+vec2(h2(id+3.)-.5,h2(id+17.)-.5)*.24;
     float ray=atan(uv.y,uv.x);float bloom=1.-smoothstep(.22,.36,length(uv)-.065*cos(ray*5.+h2(id)*6.));
     float clump=field(vP.xz*35.+vP.y*17.);
     if(clump<.28 && bloom<.43)discard;
     c*=.40+.68*bloom+.28*clump;
     c+=vec3(.30,.128,.139)*bloom*pow(h2(id+7.),2.)*(.4+.6*clump);
   }
   c*=.31+.19*max(n.y,0.)+.86*max(0.,dot(n,light))+.16*abs(dot(n,fill));
   c+=c*(.16+.30*uWeather.x)*shine+vec3(.015,.032,.012)*rim;
   c=mix(c,vec3(.062,.036,.026),hot*(.23+.42*warmth));
 }
 if(k<4.5){
   float bankCenter=.295*exp(-pow(t-1.50,2.)/.31)+2.07+.16*sin(t*.56+.5)+.104*sin(2.31*t+.81)+.035+.15*sin(1.37*t+.85)+.036*sin(4.3*t);
   float reach=exp(-abs(length(vP.xz)-bankCenter)*2.8-max(0.,depthInBank)*3.);
   float bounce=exp(-abs(d+.16)*3.9)*(.34+.69*warmth)*(1.+.62*uCycle.w)*reach;
   c+=vec3(.30,.043,.0015)*bounce*(.63+.32*max(0.,1.-n.y))*(.82+.18*sin(time*5.+t*13.));
   c=mix(c,vec3(.029,.067,.075),farTint*.56);
 }else if(k<5.5){
   float side=vSpec.z;vec2 flow=vec2(t*9.4-time*.43,side*2.7);
   float cell=field(flow*2.5+vec2(field(flow*1.8),.4*time));float m=field(flow*5.6+cell*2.);
   float flowline=.5+.5*sin(t*60.+side*17.-time*2.8+field(flow)*9.);
   float rip=smoothstep(.90,.999,flowline)*(.16+.84*cell);
   vec3 stream=mix(vec3(.003,.035,.043),vec3(.010,.167,.146),cell*.74+.26*abs(side));
   stream+=vec3(.043,.138,.135)*rip*(.36+uWeather.x*.58)+vec3(.044,.073,.050)*pow(cell,5.);
   float foam=smoothstep(.855,.982,abs(side))*(.34+.66*field(flow*6.2));
   stream+=vec3(.042,.130,.095)*foam;
   float cracks=abs(cell-.47);float ridges=1.-smoothstep(.022,.145,cracks);
   float skin=field(vec2(t*28.-time*.38,side*4.3)+cell*4.);
   vec3 magma=mix(vec3(.175,.003,.0004),vec3(1.88,.183,.002),smoothstep(.26,.78,m));
   magma+=vec3(1.90,.56,.009)*pow(ridges,1.9)+vec3(.28,.040,.001)*flowline;
   float plates=smoothstep(.51,.74,skin)*smoothstep(.1,.95,abs(side)*.76+.33*(1.-smoothstep(-.82,-.1,d)));
   magma=mix(magma,vec3(.073,.014,.009)+vec3(.131,.016,.002)*ridges,plates*.92);
   magma*=.67+.68*warmth+.48*uCycle.w;
   float core=hot*(.91+.09*sin(t*55.+side*4.+time));float crust=smoothstep(-1.76,-.94,d)*(1.-smoothstep(-.83,-.41,d));
   vec3 obsidian=mix(vec3(.019,.021,.027),vec3(.083,.058,.048),m)+vec3(.682,.080,.006)*ridges*crust;
   c=mix(stream,obsidian,crust*.95);
   c=mix(c,magma,clamp(core+.23*(field(flow*4.)-.4)*hot,0.,1.));
 }else if(k<6.5){
   float q=vSpec.w;float u=vSpec.z;float wet=uWeather.x;
   float strand=field(vec2(u*19.+.71*sin(q*6.9),q*6.9-time*2.55));
   float thread=.5+.5*sin(u*75.+1.1*sin(q*30.-time*6.)+q*2.-time*2.4);
   float ragged=field(vec2(u*8.+sin(q*8.+time),q*10.-time*3.5));
   float gap=abs(sin(u*14.+.61*sin(q*13.-time*2.6)+.26*sin(q*29.+time*2.3)));
   if(q>1.025 && (abs(u-.5)>.11+.21*wet+.084*strand+.055*ragged || gap<(.065+.20*(q-1.))*(1.-wet*.58) || (ragged<.21&&thread<.64)))discard;
   float rib=smoothstep(.72,.995,thread);
   c=mix(vec3(.007,.076,.070),vec3(.071,.370,.340),.16+.60*strand+.24*rib);
   c+=vec3(.23,.38,.33)*rib*strand+.10*pow(strand,4.);
   float molten=field(vec2(u*5.+.75*sin(q*12.-time*3.),q*9.-time*8.));
   vec3 pour=mix(vec3(.69,.040,.002),vec3(2.07,.33,.003),molten)+vec3(.97,.33,.007)*rib*(.48+.52*strand);
   c=mix(c,pour,hot*(.84+.14*warmth));
 }
 if(k>6.5){
   float u=vSpec.w,seed=vPaint.g;
   float groove=field(vec2(u*6.-time*1.3,seed*10.));
   float rim=smoothstep(.56,1.,abs(vPaint.r));
   c=mix(vec3(.59,.023,.001),vec3(2.10,.249,.006),groove)+vec3(.94,.404,.012)*rim*(.37+.63*groove);
 }
 outColor=vec4(max(c,vec3(0.)),1.);
}`
export const emberVert=`
in vec3 position;in vec2 corner;in vec4 seed;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform vec4 uCycle,uWeather;out vec2 vUv;out float vEnergy,vType,vTint;
${noise}
void main(){
 float t=seed.x;float rnd=seed.y;float time=uCycle.y;float d=front(t);float kind=floor(seed.w);float size=fract(seed.w);
 float boost=uCycle.w;float rain=uWeather.x;float u=fract(time*(.55+.54*rnd)+rnd*37.);float wave=sin(u*3.14159);
 float hot=exp(-pow(d/(.13+boost*.16),2.))+.06*burn(d);vec3 p=position;vec2 shape=vec2(1.);
 if(kind<.5){
   float arc=(.20+.72*rnd+.69*boost)*(.54+uCycle.z*.66);float r=wave*arc*(.17+.30*rnd);
   p+=vec3(cos(seed.z)*r,4.*u*(1.-u)*arc,sin(seed.z)*r);
   size*=sqrt(max(0.,hot))*(.51+.77*wave);vEnergy=hot*wave;shape.y=1.38;
 }else if(kind<1.5){
   p+=vec3(.18*sin(time*.37+seed.z),.15*sin(time*.51+rnd*30.),.15*cos(seed.z+time*.31));
   size*=.47+.56*max(0.,sin(time*.61+rnd*25.));vEnergy=.59;shape.y=.66;
 }else if(kind<2.5){
   float fall=fract(time*(1.4+rnd)+rnd*23.);p.y+=1.6-fall*2.4;p.x-=fall*.20;
   vEnergy=smoothstep(.35,.90,rain)*(.22+.47*rnd)*wave;shape=vec2(.34,4.4);size*=vEnergy;
 }else if(kind<3.5){
   float radius=u*(.083+.21*rnd)*(.61+.65*rain);p+=vec3(cos(seed.z)*radius,.015+4.*u*(1.-u)*(.034+.105*rnd),sin(seed.z)*radius);
   vEnergy=wave*(.32+.61*rain);shape=vec2(.86,.72);
 }else{
   float lift=(.25+.88*rnd+.35*boost)*u;float w=sin(seed.z+u*3.5);
   p+=vec3((cos(seed.z)*.13+w*.16+u*.23)*u,lift,sin(seed.z)*u*.12);
   size*=sqrt(max(0.,hot))*(.31+.97*u);vEnergy=hot*wave*(.22+.35*rain);
 }
 vec4 eye=viewMatrix*modelMatrix*vec4(p,1.);eye.xy+=corner*size*shape;
 gl_Position=projectionMatrix*eye;vUv=corner;vType=kind;vTint=rnd;
}`
export const emberFrag=`
in vec2 vUv;in float vEnergy,vType,vTint;out vec4 outColor;
void main(){
 float d=dot(vUv,vUv);if(d>1.||vEnergy<.027)discard;
 vec3 c=vec3(1.);float alpha=1.-smoothstep(.50,1.,d);
 if(vType<.5)c=mix(vec3(2.22,.12,.002),vec3(3.21,.68,.023),vTint)*(.71+.53*(1.-d));
 else if(vType<1.5){c=mix(vec3(.32,.41,.16),vec3(.67,.31,.39),vTint);alpha*=.66;}
 else if(vType<2.5){c=vec3(.18,.36,.37);alpha*=vEnergy*.61;}
 else if(vType<3.5){c=mix(vec3(.090,.26,.23),vec3(.57,.83,.76),vTint);alpha*=vEnergy;}
 else{
   float lobes=.75+.20*sin(vUv.x*7.+vTint*12.)*sin(vUv.y*6.+vTint*17.);
   c=mix(vec3(.28,.25,.21),vec3(.49,.54,.51),vTint);alpha=pow(max(0.,1.-d),2.2)*lobes*vEnergy*.46;
 }
 outColor=vec4(c,alpha);
}`
export const skyVert=`
in vec3 position;out vec2 vPlane;
void main(){vPlane=position.xy;gl_Position=vec4(position.xy,.99998,1.);}
`
export const skyFrag=`
in vec2 vPlane;uniform vec4 uSky;out vec4 outColor;
float hashS(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nS(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashS(i),hashS(i+vec2(1.,0.)),f.x),mix(hashS(i+vec2(0.,1.)),hashS(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec2 p=vPlane;vec2 a=vec2(p.x*uSky.x+uSky.y*.24,p.y);float veils=nS(a*2.6+1.)*.59+nS(a*5.3+3.)*.27+nS(a*10.2+1.6)*.14;
 float light=exp(-dot((p-vec2(-.54,.40))*vec2(.93,1.28),(p-vec2(-.54,.40))*vec2(.93,1.28))*1.72);
 vec3 col=mix(vec3(.012,.033,.048),vec3(.065,.145,.149),light*(.54+.46*veils));
 float beam=exp(-pow((a.x+p.y*.41+.8)/.21,2.))+.50*exp(-pow((a.x+p.y*.49+1.26)/.12,2.));
 col+=vec3(.013,.027,.019)*beam*veils;
 for(int i=0;i<3;i++){
   float fi=float(i);float x=a.x*(1.+fi*.38)+uSky.y*.05*fi+12.*fi;
   float line=-.66-.15*fi+.50*nS(vec2(x*1.4,fi*5.))+.089*nS(vec2(x*4.9,fi*11.));
   float ridge=1.-smoothstep(line-.008,line+.022,p.y);
   col=mix(col,mix(vec3(.026,.064,.072),vec3(.015,.037,.044),fi*.44),ridge*(.34+.17*fi));
 }
 col*=1.-.22*min(1.,dot(p*vec2(.63,.6),p*vec2(.63,.6)));
 outColor=vec4(col,1.);
}`
