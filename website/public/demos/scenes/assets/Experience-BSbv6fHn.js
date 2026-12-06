import{G as tt,r as ot,N as De,T as Rt,a as Ot,e as z,c as dt,d as et,g as I,b as ae,f as Xt,u as Re,i as jt,j as Yt,l as D,x as Ce,m as Ht,y as H,s as P,z as pt,v as Bt,h as Ee,A as Wt}from"./Scene-DoSXU_Wf.js";import{S as Gt}from"./Space-rUtInjue.js";import{S as Kt,a as Jt,p as Qt,r as Zt}from"./studies-z9FJigGx.js";import{b as $t}from"./zoom-CkfOS-ea.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./exhibits-CBQ6lAdf.js";const ue=Math.PI,ht=2*ue,Ae=(i,t=0,l=1)=>Math.max(t,Math.min(l,i));function ut(i){return i=Ae(i),i*i*(3-2*i)}function Ne(i,t,l){const c=(i-.5)*2.52+.046*Math.sin(2.8*t)-.018,v=ht*((i-.5)*19+.072*Math.sin(6.5*i+4*t)+.055*Math.cos(19*i-1.5*t)),k=(.5+.5*Math.cos(v))**1.7,d=2.47-.2*Math.abs(2*i-1)**2+.045*Math.sin(7*c)+.026*Math.sin(12*c),p=.11+t*(d+.075*(k-.47)*t**5),x=p*Math.sin(c)*.86+.045*Math.sin(3*t)*t-.035,s=-1.18+p*Math.cos(c)+.028*Math.sin(4*c+t),g=Math.sin(ue*t)**.91,y=(k-.36)*(.028+.101*t)*ut(t*6)*(.7+.3*Math.sin(ue*t)),f=.01*Math.cos(92*t+2.4*Math.sin(5*c)+.55*Math.sin(18*c))*ut(t*5),C=.023*Math.sin(7*c+4*t)+.022*Math.sin(11*c-5*t),a=.055*Math.sin(2*c)+.125*t+.09*Math.sin(c)*t+l*((l===1?.48:.3)*g+.038+.046*t+y+f+C*g);return[x,s,a]}function eo(i,t,l){const c=i(Ae(t-3e-4),l),v=i(Ae(t+3e-4),l),k=i(t,Ae(l-3e-4)),d=i(t,Ae(l+3e-4)),p=v[0]-c[0],x=v[1]-c[1],s=v[2]-c[2],g=d[0]-k[0],y=d[1]-k[1],f=d[2]-k[2],C=x*f-s*y,a=s*g-p*f,o=p*y-x*g,n=Math.hypot(C,a,o)||1;return[C/n,a/n,o/n]}function to(i,t,l){const c=i*(.1+.92*t)*(1-.1*l)-.03,v=-1.24+.09*t+.58*l*(1-.21*t)+.08*Math.sin(ue*t)*l+.022*Math.cos(16*t)*l,k=.04-.14*t+.042*Math.cos(22*t+l*5)*l+.045*Math.sin(ue*l);return[c,v,k]}function oo(){const i=[],t=[],l=[],c=[],v=[],k=[];function d(a,o,n,u,M,E=!0){const b=i.length/3;for(let r=0;r<=n;r++)for(let w=0;w<=o;w++){const _=w/o,N=r/n,S=eo(a,_,N);i.push(...a(_,N)),t.push(S[0]*u,S[1]*u,S[2]*u),l.push(_,N),c.push(...M(_,N))}for(let r=0;r<n;r+=10)for(let w=0;w<o;w+=12){const _=[1/0,1/0,1/0],N=[-1/0,-1/0,-1/0],S=v.length;for(let B=r;B<Math.min(r+10,n);B++)for(let O=w;O<Math.min(w+12,o);O++){const m=b+B*(o+1)+O,A=m+o+1;v.push(m,m+1,A,A,m+1,A+1);for(const R of[m,m+1,A,A+1])for(let V=0;V<3;V++){const L=i[R*3+V];_[V]=Math.min(_[V],L),N[V]=Math.max(N[V],L)}}E&&k.push({min:_,max:N,start:S,end:v.length})}}const p=(a,o,n)=>[.005+.49*a+(n<0?.5:0),.005+.99*o];for(const a of[1,-1])d((o,n)=>Ne(o,n,a),228,86,a,(o,n)=>p(o,n,a));const x=(a,o,n)=>a.map((u,M)=>u+(o[M]-u)*n);d((a,o)=>x(Ne(a,1,1),Ne(a,1,-1),o),228,2,1,(a,o)=>p(a,1,o>.5?-1:1));for(const a of[0,1])d((o,n)=>x(Ne(a,o,1),Ne(a,o,-1),n),64,2,a===1?1:-1,(o,n)=>p(a,o,n>.5?-1:1));for(const a of[-1,1])d((o,n)=>to(a,o,n),44,18,a,(o,n)=>p(a>0?.84+.15*o:.16-.15*o,.01+.22*n,1));d((a,o)=>{const n=ht*a,u=(o-.5)*ue,M=Math.cos(u),E=.94+.06*Math.cos(n*3+u);return[-.05+.33*M*Math.cos(n)*E,-1.074+.176*Math.sin(u)+.035*M*Math.cos(n),.006+.245*M*Math.sin(n)*E]},66,30,-1,(a,o)=>[.203+.041*a,.011+.064*o]);const s=new Float32Array(i),g=new Float32Array(c),y=new Uint32Array(v),f=new tt({attributes:{position:{data:s},normal:{data:new Float32Array(t)},uv:{data:new Float32Array(l),size:2},stamp:{data:g,size:2}},index:y});function C(a){if(!a)return null;const o=a.origin,n=a.direction,u=o[0],M=o[1],E=o[2],b=n[0],r=n[1],w=n[2];let _=1/0,N=null;for(const S of k){let B=0,O=_;for(let m=0;m<3;m++){if(Math.abs(n[m])<1e-9){(o[m]<S.min[m]||o[m]>S.max[m])&&(O=-1);continue}const A=(S.min[m]-o[m])/n[m],R=(S.max[m]-o[m])/n[m];B=Math.max(B,Math.min(A,R)),O=Math.min(O,Math.max(A,R))}if(!(O<B))for(let m=S.start;m<S.end;m+=3){const A=y[m],R=y[m+1],V=y[m+2],L=3*A,Q=3*R,ie=3*V,re=s[Q]-s[L],se=s[Q+1]-s[L+1],he=s[Q+2]-s[L+2],me=s[ie]-s[L],fe=s[ie+1]-s[L+1],Z=s[ie+2]-s[L+2],U=r*Z-w*fe,ce=w*me-b*Z,ve=b*fe-r*me,$=re*U+se*ce+he*ve;if(Math.abs($)<1e-8)continue;const ge=u-s[L],xe=M-s[L+1],q=E-s[L+2],W=(ge*U+xe*ce+q*ve)/$;if(W<0||W>1)continue;const ze=xe*he-q*se,Se=q*re-ge*he,ee=ge*se-xe*re,G=(b*ze+r*Se+w*ee)/$;if(G<0||W+G>1)continue;const X=(me*ze+fe*Se+Z*ee)/$;X<0||X>=_||(_=X,N={u:g[A*2]*(1-W-G)+g[R*2]*W+g[V*2]*G,v:g[A*2+1]*(1-W-G)+g[R*2+1]*W+g[V*2+1]*G})}}return N}return{geometry:f,pick:C}}const no=`
in vec3 position,normal;
in vec2 uv,stamp;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP,vLocal,vNormal;
out vec2 vUV,vStamp,vScreen;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vP=w.xyz;vLocal=position;vNormal=normalize(mat3(modelMatrix)*normal);
  vUV=uv;vStamp=stamp;
  vec4 clip=projectionMatrix*viewMatrix*w;
  vScreen=clip.xw;
  gl_Position=clip;
}`,ao=`
in vec3 vP,vLocal,vNormal;
in vec2 vUV,vStamp,vScreen;
uniform sampler2D uMarks;
uniform vec4 uFinish;
uniform float uCompare;
uniform vec3 cameraPosition;
out vec4 pixel;

float hashM(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float grainM(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hashM(i),hashM(i+vec2(1,0)),f.x),mix(hashM(i+vec2(0,1)),hashM(i+1.),f.x),f.y);
}
float fbM(vec2 p){
  return .53*grainM(p)+.27*grainM(vec2(p.x*1.77+p.y,p.y*1.77-p.x)+9.3)
          +.135*grainM(p*4.18-5.7)+.065*grainM(p*8.37+27.);
}
// Tiny polygonal fissures only form inside the thickest carbonate islands.
float cracksM(vec2 p){
  vec2 i=floor(p),f=fract(p);
  float a=4.,b=4.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y));
    vec2 jitter=vec2(hashM(i+o),hashM(i+o+31.77));
    vec2 d=o+.17+.66*jitter-f;
    float v=dot(d,d);
    b=min(b,max(v,a));a=min(a,v);
  }
  return sqrt(b)-sqrt(a);
}
mat2 rotM(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hammerMarksM(vec2 p){
  vec2 base=floor(p),f=fract(p);
  float depth=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y)),cell=base+o;
    vec2 at=.12+.76*vec2(hashM(cell+3.04),hashM(cell+23.1));
    float r=hashM(cell+9.4), w=hashM(cell-2.7);
    vec2 d=rotM((r-.5)*4.8)*(f-o-at);
    d/=vec2(.32+.26*w,.23+.15*r);
    float bed=max(0.,1.-dot(d,d));
    depth+=bed*bed*(.28+.72*r)*smoothstep(.12,.53,w);
  }
  return depth;
}

// Reflected soft boxes are integrated over the local roughness of the copper.
// A dark flag splits the large warm bank, the strip from camera-right is cool.
float boxM(vec3 D,vec3 axis,vec2 halfSize,float penumbra){
  vec3 front=normalize(axis),right=normalize(cross(vec3(0,1,0),front));
  vec3 up=cross(front,right);
  float facing=dot(D,front);
  vec2 q=abs(vec2(dot(D,right),dot(D,up))/max(.01,facing))-halfSize;
  float sd=length(max(q,vec2(0)))+min(max(q.x,q.y),0.);
  return (1.-smoothstep(-penumbra,penumbra,sd))*smoothstep(.04,.23,facing);
}
vec3 studioM(vec3 r,float rough,float angle){
  r.xz=rotM(angle)*r.xz;
  float b=.025+rough*rough*.58;
  vec3 base=mix(vec3(.038,.044,.057),vec3(.36,.36,.39),smoothstep(-.32,.98,r.y));
  base+=vec3(.19,.115,.047)*(1.-smoothstep(-.90,.10,r.y));
  float key=boxM(r,vec3(-.76,.65,.95),vec2(.43,.83),b*1.8);
  float bar=boxM(r,vec3(.84,.16,.79),vec2(.078,.84),b);
  float crown=boxM(r,vec3(.04,1.,-.28),vec2(.74,.28),b*1.8);
  float back=boxM(r,vec3(-.70,-.12,-.68),vec2(.22,.70),b);
  float flag=boxM(r,vec3(-.60,.34,.98),vec2(.088,.91),b*1.5);
  base+=vec3(1.90,1.79,1.68)*key*(1.-.92*flag);
  base+=vec3(1.42,1.60,1.75)*bar+vec3(1.12,1.24,1.32)*crown;
  return base+vec3(1.17,.72,.42)*back;
}
void main(){
  float age=uFinish.x,angle=uFinish.y,brushed=uFinish.z;
  vec2 mask=texture(uMarks,vStamp).rg;
  float wipeOn=uCompare*step(.5+.5*vScreen.x/max(.0001,vScreen.y),uFinish.w);
  float weather=clamp(age*(1.-mask.r)+.65*mask.g,0.,1.);
  weather*=1.-wipeOn;
  vec3 P=vLocal;
  // Local coordinates run through both faces. Warping uses mill-scale
  // structures so oxidation stays fixed as the object or inspection light moves.
  vec2 q=P.xy+P.z*vec2(.31,.21);
  vec2 warp=vec2(fbM(q*2.23+4.3),fbM(q*2.05-19.7))-.5;
  float large=fbM(q*2.46+warp*2.15+vec2(6.2,14.8));
  float mid=fbM(q*10.2+warp*3.1+large*2.6);
  float rind=fbM(q*31.7+5.*warp+mid*.92);
  float grit=grainM(q*170.8+23.3*warp);
  float dust=grainM(q*385.5+mid*2.);
  float rib=.5+.5*cos(6.283185*((vUV.x-.5)*19.+.028*sin(8.3*vUV.y)+.018*sin(18.*vUV.y+vUV.x*8.)));
  float lip=smoothstep(.88,.997,vUV.y)*(1.-smoothstep(.994,1.,vUV.y)*.33);
  float recess=(1.-rib)*smoothstep(.02,.45,vUV.y);
  float seed=.494+1.42*(large-.5)+.47*(mid-.5)+.27*(rind-.5)+.075*(grit-.5)+.105*recess+.110*lip;
  float threshold=1.06-.98*weather+.050*sin(3.14159*weather)+.20*mask.r+.28*wipeOn;
  float depth=seed-threshold;
  float feather=.021+.045*smoothstep(.51,.70,mid+.18*(large-.5))*(1.-.67*recess);
  float patina=smoothstep(-feather,.022+.40*(feather-.021),depth)*smoothstep(.016,.082,weather);
  float oxideAge=smoothstep(.025,.20,weather);
  float film=smoothstep(-.235,-.075,depth)*oxideAge;
  float fringe=smoothstep(-.087,-.025,depth)*(1.-smoothstep(.006,.060,depth))*oxideAge;
  float boundary=(1.-smoothstep(.002,.052,abs(depth-.014)))*oxideAge;
  float plates=cracksM(q*29.+warp*2.24+vec2(.43*mid, .87*rind));
  float cracked=smoothstep(.02,.16,depth)*smoothstep(.40,.63,mid+.19*(rind-.5));
  float seam=(1.-smoothstep(.008,.047,plates))*cracked;
  float chalk=smoothstep(.06,.31,depth+.19*(rind-.54)+.09*(grit-.55));
  float streak=grainM(vec2(q.x*38.+warp.x*2.,q.y*8.));
  float darkPore=smoothstep(.71,.86,grit+.23*(rind-.5));
  float speck=smoothstep(.74,.94,dust)*smoothstep(.43,.70,rind);

  vec2 hinge=P.xy-vec2(0,-1.18);
  float radius=length(hinge*vec2(.85,1.));
  float concentric=radius*64.+.42*grainM(q*7.)+.16*sin(9.*vUV.x);
  float groove=(.5+.5*cos(6.283185*concentric))*(1.-smoothstep(.18,.50,fwidth(concentric)));
  float trace=pow(groove,6.)*(.42+.58*grainM(vec2(vUV.x*140.,radius*3.)));
  float filing=grainM(vec2(vUV.x*250.,radius*9.+warp.y))*2.-1.;
  float fineTrail=grainM(vec2(vUV.x*70.+2.1*mid, radius*373.));
  fineTrail=(fineTrail-.5)*(1.-smoothstep(.45,1.85,fwidth(radius*373.)));
  float broadHammer=grainM(q*21.8+3.*warp),tool=grainM(q*43.2+large);
  float scars=trace+.32*filing+.22*darkPore;
  float bath=pow(smoothstep(-.035,.21,depth),.77);
  float crustHeight=.021*bath+.0038*rind+.00070*grit-.0011*darkPore+.00020*speck-.0024*seam;
  // Shallow growth rings from casting survive between hammer strokes. On
  // worked passages the tool flattens their regular highlights into facets.
  float a=(vUV.x-.5)*2.52+.046*sin(2.8*vUV.y)-.018;
  float casting=.010*cos(92.*vUV.y+2.4*sin(5.*a)+.55*sin(18.*a))*smoothstep(0.,.2,vUV.y);
  float applyOnValve=1.-smoothstep(.001,.010,abs(vStamp.y-(.005+.99*vUV.y)));
  float worked=(.17+.69*smoothstep(-.45,.85,P.x))*(.62+.38*large)*applyOnValve;
  float stampDepth=hammerMarksM(rotM(.53)*q*7.7+warp*1.8);
  float height=mix(.0028*broadHammer+.0012*tool-.00077*scars+.00050*fineTrail,crustHeight,patina);
  height-=worked*(casting*abs(normalize(vNormal).z)+.0072*stampDepth)*(1.-patina);
  height+=.0031*fringe;
  vec3 N=normalize(vNormal),V=normalize(cameraPosition-vP);
  N*=dot(N,V)<0.?-1.:1.;
  vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx);
  float det=dot(dx,r1);
  N=normalize(abs(det)*N-sign(det)*(dFdx(height)*r1+dFdy(height)*r2)+vec3(.00000000001));

  float effectiveRough=clamp(.15+.54*brushed+.16*weather*(.28+.72*recess)+.09*(mid-.5)-.09*mask.r,.07,.78);
  float nv=clamp(dot(N,V),0.,1.);
  vec3 R=reflect(-V,N);
  vec3 reflection=studioM(R,effectiveRough,angle);
  vec3 L=normalize(vec3(-.60,.83,.85));
  L.xz=rotM(-angle)*L.xz;
  float diffuse=.5+.5*dot(N,L);
  float shadow=1.-.23*recess*(.65+.35*large);
  vec3 copper=mix(vec3(.73,.118,.059),vec3(.99,.332,.140),.21+.47*mid+.12*tool);
  copper=mix(copper,vec3(.485,.094,.064),film*.64);
  copper*=1.-.19*weather*recess-.21*fringe;
  vec3 fresnel=copper+(1.-copper)*pow(1.-nv,4.8);
  vec3 metal=reflection*fresnel*(.86-.19*effectiveRough);
  metal+=copper*(.087+.085*diffuse+.085*weather)*mix(.70,1.2,mid);
  metal*=1.-(.13*trace-.065*fineTrail)*(.55+.45*brushed);
  metal=mix(metal,vec3(.055,.026,.022)*(.55+.55*diffuse)+.24*metal,fringe*(.70+.18*rind));

  // Dark malachite develops beneath the powderier, blue-green upper crust.
  // Delaminated rims and shadowed pinholes break its thin silhouette.
  float mineralTone=smoothstep(.25,.72,mid+.14*(streak-.5));
  vec3 verdigris=mix(vec3(.014,.086,.074),vec3(.057,.285,.246),mineralTone);
  verdigris=mix(verdigris,vec3(.112,.427,.353),.56*chalk+.13*rind);
  float powder=smoothstep(.56,.80,rind+.045*(grit-.5)+.10*chalk);
  verdigris=mix(verdigris,vec3(.312,.569,.448),powder*(.25+.44*chalk));
  float shellac=1.-smoothstep(.01,.105,depth);
  verdigris=mix(verdigris,vec3(.014,.058,.049)*(1.+.36*mid),.64*shellac);
  vec3 illum=vec3(.237,.289,.294)+vec3(.95,.85,.74)*max(0.,dot(N,L));
  illum+=vec3(.16,.21,.22)*max(0.,dot(N,normalize(vec3(.74,.06,-.59))));
  vec3 oxide=verdigris*illum*mix(.91,1.06,grit);
  oxide*=1.-.19*darkPore-.36*seam;
  oxide+=vec3(.13,.18,.11)*speck*(.07+.42*chalk)*(.22+.49*diffuse);
  oxide+=vec3(.025,.042,.041)*reflection*(.16+.56*pow(1.-nv,2.));
  vec3 finalColor=mix(metal,oxide,patina)*(1.-.18*boundary);
  pixel=vec4(finalColor*shadow,1.);
}`;function io(i){const t={value:new Float32Array([.48,-.48,.36,.5])},l={value:0};return{material:ot({vertex:no,fragment:ao,cull:"none",uniforms:{uMarks:{value:i},uFinish:t,uCompare:l}}),update(v={}){t.value[0]=v.age??.48,t.value[1]=v.light??-.48,t.value[2]=v.roughness??.36,t.value[3]=v.split??.5,l.value=v.compare?1:0}}}const Oe={fov:32,near:.05,far:64,position:[1.2,1.2,5.8],lookAt:[0,.05,0]},ro=`
in vec3 position;out vec2 xy;
void main(){xy=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`,so=`
in vec2 xy;uniform vec4 uStudio;out vec4 col;
void main(){vec2 p=xy;
 float pool=exp(-dot(p-vec2(-.28,.43),p-vec2(-.28,.43))*.52);
 vec3 c=mix(vec3(.350,.274,.224),vec3(1.02,.892,.714),pool);
 c+=vec3(.085,.079,.067)*exp(-7.*pow(p.y+.36,2.));
 col=vec4(c,1.);}`,co=`
in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 plane;
void main(){plane=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,lo=`
in vec3 plane;uniform vec4 uStudio;out vec4 col;
void main(){
 vec2 p=plane.xz;
 float angle=uStudio.x;vec2 castOffset=vec2(-cos(angle)*.46,-sin(angle)*.48-.18);
 vec2 s=p-castOffset;
 float shadow=.39*exp(-dot(s*vec2(1.,1.68),s*vec2(1.,1.68))*.86);
 shadow+=.46*exp(-p.x*p.x*2.3-p.y*p.y*21.);
 col=vec4(vec3(.122,.094,.072),shadow*.90);}`;function po(i,t){return function(){const c=new De,v=io(t.texture),k={value:[-.48,0,0,0]},d=new tt({attributes:{position:{data:[-1,-1,0,3,-1,0,-1,3,0]}}}),p=new tt({attributes:{position:{data:[-52,-1.25,-52,52,-1.25,-52,52,-1.25,52,-52,-1.25,-52,52,-1.25,52,-52,-1.25,52]}}}),x=new De(i.geometry,v.material),s=new De(d,ot({vertex:ro,fragment:so,uniforms:{uStudio:k},depthWrite:!1,cull:"none"})),g=new De(p,ot({vertex:co,fragment:lo,uniforms:{uStudio:k},cull:"none",blend:"alpha",depthWrite:!1}));s.cull=!1,g.cull=!1,x.cull=!1,c.add(s),c.add(g),c.add(x);function y(f,C,a,o){if(v.update(f),k.value=[f.light??-.48,0,0,0],!o)return;const n=f.zoom??.4,u=f.orbit??.22,M=f.tilt??.11,E=(7.23-2.55*n)*Math.max(1,1.47/Math.max(.46,a)),b=.08+.5*M,r=a>1.2?.115*E:0,w=E*Math.cos(b),_=-r*Math.cos(u),N=r*Math.sin(u);o.perspective(Oe.fov,a,Oe.near,Oe.far),o.place([_+Math.sin(u)*w,.03+E*Math.sin(b),N+Math.cos(u)*w],[_,.03,N])}return{root:c,camera:Oe,lighting:{background:"#b6a99b"},lens:{bloom:.04,threshold:1.25,exposure:1,levels:3},update:y,dispose(){d.dispose(),p.dispose(),i.geometry.dispose()}}}}const pe=512,Xe=256;function uo(){const i=new Uint8Array(pe*Xe*4),t=new Rt({width:pe,height:Xe,data:i,filter:"linear",wrap:"clamp"}),l=[];let c=null;function v(){c?.size&&(l.push(c),l.length>16&&l.shift()),c=null}function k(p,x=!1){if(!p)return!1;c||(c=new Map);const s=p.u*pe,g=p.v*Xe,y=Math.min(46,14/(.25+.8*p.v)),f=18,C=p.u<.5?0:pe/2,a=C+pe/2-1;let o=!1;for(let n=Math.max(0,Math.floor(g-f));n<=Math.min(Xe-1,Math.ceil(g+f));n++)for(let u=Math.max(C,Math.floor(s-y));u<=Math.min(a,Math.ceil(s+y));u++){const M=Math.hypot((u+.5-s)/y,(n+.5-g)/f);if(M>=1)continue;const E=Math.min(1,(1-M)*2.1),b=4*(n*pe+u),r=Math.round(255*E*E*(3-2*E)),w=x?Math.min(i[b],255-r):Math.max(i[b],r),_=x?Math.max(i[b+1],r):Math.min(i[b+1],255-r);w===i[b]&&_===i[b+1]||(c.has(b)||c.set(b,i[b]+256*i[b+1]),i[b]=w,i[b+1]=_,o=!0)}return o&&t.touch(),o}function d(){v();const p=l.pop();if(p){for(const[x,s]of p)i[x]=s&255,i[x+1]=s>>8;t.touch()}}return{texture:t,dab:k,finish:v,undo:d,get strokes(){return l.length},dispose(){t.dispose()}}}function yo({children:i}={}){return Ot(()=>{const t=uo(),l=oo(),c=po(l,t),v="https://x.com/aqua_ne0n/status/2127785060942086653",k=new URLSearchParams(location.search).has("gpu"),d=P(.48),p=P(-.48),x=P(.36),s=P(.23),g=P(.13),y=P(.4),f=P(0),C=P(!1),a=P(!1),o=P(.5),n=P("orbit"),u=P(!1),M=P(0),E=P(""),b=["Orbit","Burnish","Salt"];let r=null,w=null,_=null,N=0;const S=pt(()=>({age:d.get(),light:p.get(),roughness:x.get(),orbit:s.get(),tilt:g.get(),zoom:y.get(),time:f.get(),compare:a.get(),split:o.get()})),B=pt(()=>d.get()<.12?"Bare copper":d.get()<.38?"First oxide":d.get()<.76?"Patina forming":"Mineral crust");function O(e){E.set(e),clearTimeout(N),N=setTimeout(()=>{E.set("")},2200)}function m(e){document.hidden||document.querySelector(".study-notes")?.open||(C.get()&&(d.set(Math.min(1,d.get()+Math.min(.08,e)*.068)),d.get()>=1&&C.set(!1)),f.set(f.peek()+Math.min(.08,e)))}function A(){r&&(t.finish(),M.set(t.strokes),r=null)}function R(e,h,Y){const T=l.pick(Zt(e,h,Y));return T?(t.dab(T,n.get()==="salt"),f.set(f.peek()+1e-5),!0):!1}function V(e){e.button!==0||!e.isPrimary||r||(e.currentTarget.setPointerCapture(e.pointerId),r={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,orbit:s.get(),tilt:g.get()},n.get()!=="orbit"&&R(e.currentTarget,e.clientX,e.clientY))}function L(e){if(r?.id!==e.pointerId)return;const h=e.clientX-r.x,Y=e.clientY-r.y;if(n.get()==="orbit"){s.set(r.orbit-h/e.currentTarget.clientWidth*5.2),g.set(Math.max(-.48,Math.min(1,r.tilt+Y/e.currentTarget.clientHeight*1.8)));return}const T=Math.min(24,Math.ceil(Math.hypot(e.clientX-r.lastX,e.clientY-r.lastY)/5));for(let ne=1;ne<=T;ne++)R(e.currentTarget,r.lastX+(e.clientX-r.lastX)*ne/T,r.lastY+(e.clientY-r.lastY)*ne/T);r.lastX=e.clientX,r.lastY=e.clientY}function Q(e){r?.id===e.pointerId&&A()}function ie(){if(n.get()==="orbit"){s.set(.23),g.set(.13),y.set(.4);return}for(let e=0;e<16;e++)t.dab({u:.245+e*.0023,v:.65+e*.004},n.get()==="salt");t.finish(),M.set(t.strokes),f.set(f.peek()+1e-5)}function re(e){if(!document.querySelector(".study-notes")?.open){if(e.key==="Escape"){u.set(!1),Z("orbit");return}e.target.closest(".study-input")&&((e.key==="ArrowLeft"||e.key==="ArrowRight")&&(e.preventDefault(),s.set(s.peek()+(e.key==="ArrowRight"?.12:-.12))),(e.key==="ArrowUp"||e.key==="ArrowDown")&&(e.preventDefault(),U("zoom",y.get()+(e.key==="ArrowUp"?.07:-.07))),e.code==="Space"&&(e.preventDefault(),e.repeat||ce()),e.key==="Enter"&&!e.repeat&&(e.preventDefault(),ie()))}}function se(e){const h=e.currentTarget,Y=h.closest(".study-stage").getBoundingClientRect();if(e.type==="pointerdown"){if(e.button!==0)return;h.setPointerCapture(e.pointerId)}else if(!h.hasPointerCapture(e.pointerId))return;U("split",(e.clientX-Y.left)/Y.width)}function he(e){["ArrowLeft","ArrowRight","Home","End"].includes(e.key)&&(e.preventDefault(),e.key==="Home"||e.key==="End"?U("split",e.key==="Home"?.03:.97):U("split",o.get()+(e.key==="ArrowLeft"?-.025:.025)))}function me(){Qt("verdigris")&&O("Still saved")}function fe(){document.querySelector(".study-notes").showModal()}function Z(e){["orbit","burnish","salt"].includes(e)&&(A(),n.set(e))}function U(e,h){Number.isFinite(h)&&(e==="age"&&(d.set(Math.max(0,Math.min(1,h))),C.set(!1)),e==="zoom"&&y.set(Math.max(0,Math.min(1,h))),e==="light"&&p.set(Math.max(-Math.PI,Math.min(Math.PI,h))),e==="roughness"&&x.set(Math.max(0,Math.min(1,h))),e==="split"&&o.set(Math.max(.03,Math.min(.97,h))))}function ce(){!C.get()&&d.get()>.997&&d.set(0),C.set(!C.get())}function ve(){a.set(!a.get())}function $(){A(),t.undo(),M.set(t.strokes),f.set(f.peek()+1e-5)}const ge=Kt({series:"Material studies",notes:fe}),xe=Gt({builder:c,picture:S,clock:f,label:"A fluted copper scallop with islands of turquoise patina",failureMessage:"Enable graphics acceleration and reload to view the specimen."}),q=document.createElement("div");z(()=>dt(q,"study-input "+(n.get()==="orbit"?"":"drawing"))),q.setAttribute("role","group"),q.setAttribute("tabindex","0"),q.setAttribute("aria-label","Copper specimen. Drag to orbit or brush the metal with the selected tool."),q.addEventListener("pointerdown",e=>{V(e)}),q.addEventListener("pointermove",e=>{L(e)}),q.addEventListener("pointerup",e=>{Q(e)}),q.addEventListener("pointercancel",e=>{Q(e)}),q.addEventListener("lostpointercapture",e=>{Q(e)});const W=et(()=>a.get(),()=>{const e=document.createTextNode("Bare"),h=document.createElement("span");h.appendChild(e);const Y=document.createTextNode("Treated"),T=document.createElement("span");T.appendChild(Y);const ne=document.createTextNode("↔"),F=document.createElement("div");F.className="wipe-grip",F.setAttribute("role","slider"),F.setAttribute("tabindex","0"),F.setAttribute("aria-label","Move comparison divider"),F.setAttribute("aria-valuemin","3"),F.setAttribute("aria-valuemax","97"),z(()=>{ae(F,"aria-valuenow",Math.round(o.get()*100))}),F.addEventListener("pointerdown",ke=>{se(ke)}),F.addEventListener("pointermove",ke=>{se(ke)}),F.addEventListener("keydown",ke=>{he(ke)}),F.appendChild(ne);const de=document.createElement("div");return de.className="compare-line",z(()=>Bt(de,"left:"+o.get()*100+"%")),de.appendChild(h),de.appendChild(T),de.appendChild(F),Ee(de)}),ze=document.createElement("i"),Se=I(()=>B.get()),ee=document.createElement("span");ee.className="study-status",ee.appendChild(ze),ee.appendChild(Se);const G=document.createElement("span");G.className="frame-mark";const X=document.createElement("button");X.className="study-icon",z(()=>{ae(X,"aria-label",u.get()?"Show controls":"Focus view")}),z(()=>{ae(X,"title",u.get()?"Show controls":"Focus view")}),X.addEventListener("click",e=>{u.set(!u.get())}),X.appendChild(G);const je=document.createElement("div");je.className="view-tools",je.appendChild(X);const Le=document.createElement("div");Le.className="study-topline",Le.appendChild(ee),Le.appendChild(je);const mt=document.createTextNode("Copper, salt & light"),Ye=document.createElement("p");Ye.className="study-latin",Ye.appendChild(mt);const ft=document.createTextNode("Verdigris"),vt=document.createTextNode("."),nt=document.createElement("span");nt.appendChild(vt);const He=document.createElement("h1");He.appendChild(ft),He.appendChild(nt);const gt=I(()=>n.get()==="orbit"?"Drag to turn the specimen. Scroll or pinch to examine.":n.get()==="burnish"?"Brush the shell to reveal fresh copper.":"Brush the shell to seed new mineral deposits."),at=document.createElement("p");at.appendChild(gt);const be=document.createElement("div");be.className="study-caption",be.appendChild(Ye),be.appendChild(He),be.appendChild(at);const xt=I(()=>a.get()?"Close comparison":"Compare surfaces"),qe=document.createElement("button");z(()=>{ae(qe,"aria-pressed",a.get()?"true":"false")}),qe.addEventListener("click",e=>{ve()}),qe.appendChild(xt);const Be=document.createElement("div");Be.className="study-views",Be.appendChild(qe);const bt=et(()=>!!E.get(),()=>{const e=I(()=>E.get()),h=document.createElement("span");return h.className="study-toast",h.setAttribute("role","status"),h.appendChild(e),Ee(h)}),j=document.createElement("section");j.className="study-stage",j.setAttribute("aria-label","Live copper specimen"),j.appendChild(xe),j.appendChild(q),j.appendChild(W),j.appendChild(Le),j.appendChild(be),j.appendChild(Be),j.appendChild(bt);const Mt=document.createTextNode("Surface tool"),it=document.createElement("h2");it.appendChild(Mt);const yt=Xt(()=>b,null,(e,h)=>{const Y=I(()=>e.get()),T=document.createElement("button");return z(()=>{ae(T,"aria-pressed",n.get()===e.get().toLowerCase()?"true":"false")}),T.addEventListener("click",ne=>{Z(e.get().toLowerCase())}),T.appendChild(Y),Ee(T)}),We=document.createElement("div");We.className="button-row",We.appendChild(yt);const wt=I(()=>n.get()==="orbit"?"Reset view":"Apply sample stroke"),Ge=document.createElement("button");Ge.addEventListener("click",e=>{ie()}),Ge.appendChild(wt);const _t=document.createTextNode("Undo stroke"),Me=document.createElement("button");z(()=>{M.get()?Me.removeAttribute("disabled"):Me.setAttribute("disabled","")}),Me.addEventListener("click",e=>{$()}),Me.appendChild(_t);const Te=document.createElement("div");Te.className="dock-links",Te.appendChild(Ge),Te.appendChild(Me);const ye=document.createElement("div");ye.className="dock-cell",ye.appendChild(it),ye.appendChild(We),ye.appendChild(Te);const kt=document.createTextNode("Oxidation"),rt=document.createElement("h2");rt.appendChild(kt);const Ct=I(()=>Math.round(d.get()*100)),Et=document.createTextNode("%"),Ke=document.createElement("output");Ke.appendChild(Ct),Ke.appendChild(Et);const Pe=document.createElement("div");Pe.className="control-line",Pe.appendChild(rt),Pe.appendChild(Ke);const te=document.createElement("input");te.setAttribute("aria-label","Oxidation"),te.setAttribute("type","range"),te.setAttribute("min","0"),te.setAttribute("max","100"),z(()=>{Re(te,"value",Math.round(d.get()*100))}),te.addEventListener("input",e=>{U("age",Number(e.target.value)/100)});const Nt=I(()=>C.get()?"Pause growth":d.get()>=.997?"Regrow patina":"Grow patina"),At=document.createTextNode(" "),zt=I(()=>C.get()?"Ⅱ":"▷"),we=document.createElement("button");we.addEventListener("click",e=>{ce()}),we.appendChild(Nt),we.appendChild(At),we.appendChild(zt);const Je=document.createElement("div");Je.className="dock-links",Je.appendChild(we);const _e=document.createElement("div");_e.className="dock-cell",_e.appendChild(Pe),_e.appendChild(te),_e.appendChild(Je);const St=document.createTextNode("Raking light"),st=document.createElement("h2");st.appendChild(St);const Lt=I(()=>Math.round(p.get()*180/Math.PI)),qt=document.createTextNode("°"),Qe=document.createElement("output");Qe.appendChild(Lt),Qe.appendChild(qt);const Ve=document.createElement("div");Ve.className="control-line",Ve.appendChild(st),Ve.appendChild(Qe);const oe=document.createElement("input");oe.setAttribute("aria-label","Light angle"),oe.setAttribute("type","range"),oe.setAttribute("min","-180"),oe.setAttribute("max","180"),z(()=>{Re(oe,"value",Math.round(p.get()*180/Math.PI))}),oe.addEventListener("input",e=>{U("light",Number(e.target.value)*Math.PI/180)});const Ue=document.createElement("div");Ue.className="dock-cell",Ue.appendChild(Ve),Ue.appendChild(oe);const Tt=I(()=>a.get()?"Comparison wipe":"Roughness"),ct=document.createElement("h2");ct.appendChild(Tt);const Pt=I(()=>Math.round((a.get()?o.get():x.get())*100)),Vt=document.createTextNode("%"),Ze=document.createElement("output");Ze.appendChild(Pt),Ze.appendChild(Vt);const Fe=document.createElement("div");Fe.className="control-line",Fe.appendChild(ct),Fe.appendChild(Ze);const Ut=et(()=>a.get(),()=>{const e=document.createElement("input");return e.setAttribute("aria-label","Comparison wipe"),e.setAttribute("type","range"),e.setAttribute("min","3"),e.setAttribute("max","97"),z(()=>{Re(e,"value",Math.round(o.get()*100))}),e.addEventListener("input",h=>{U("split",Number(h.target.value)/100)}),Ee(e)},()=>{const e=document.createElement("input");return e.setAttribute("aria-label","Roughness"),e.setAttribute("type","range"),e.setAttribute("min","0"),e.setAttribute("max","100"),z(()=>{Re(e,"value",Math.round(x.get()*100))}),e.addEventListener("input",h=>{U("roughness",Number(h.target.value)/100)}),Ee(e)}),Ie=document.createElement("div");Ie.className="dock-cell",Ie.appendChild(Fe),Ie.appendChild(Ut);const Ft=document.createTextNode("Save still "),It=document.createTextNode("↓"),lt=document.createElement("span");lt.appendChild(It);const le=document.createElement("button");le.className="save-still",le.setAttribute("aria-label","Save still"),le.addEventListener("click",e=>{me()}),le.appendChild(Ft),le.appendChild(lt);const $e=document.createElement("div");$e.className="dock-cell photo-cell",$e.appendChild(le);const J=document.createElement("section");J.className="study-dock",J.setAttribute("aria-label","Material controls"),J.appendChild(ye),J.appendChild(_e),J.appendChild(Ue),J.appendChild(Ie),J.appendChild($e);const Dt=Jt({title:"Verdigris",text:"A copper casting in the form of a scallop. Oxidation builds across the flutes, changing their relief, colour and reflectivity. Salt encourages mineral deposits. Burnishing removes the crust where your brush touches the metal. Compare surfaces to see the untreated casting under the same light.",keys:"Focus the specimen. Use ← and → to turn it, ↑ and ↓ to zoom, Space to grow or pause the patina, and Enter to apply the selected tool. Undo stroke reverses one brush gesture.",source:v,author:"Moss by frida",sibling:"/demos/CloudwardIsles.html",siblingName:"The Cloudward Isles",gpu:k}),K=document.createElement("article");return z(()=>dt(K,"study verdigris"+(u.get()?" quiet-view":""))),z(()=>{ae(K,"data-strokes",M.get())}),z(()=>{ae(K,"data-tool",n.get())}),K.appendChild(ge),K.appendChild(j),K.appendChild(J),K.appendChild(Dt),jt(()=>{w=$t(document.querySelector(".study-input"),()=>y.get(),e=>U("zoom",e),A),_=Wt(m),window.addEventListener("keydown",re)}),Yt(()=>{w?.(),_?.(),clearTimeout(N),t.dispose(),window.removeEventListener("keydown",re)}),K.__clarity_ai__={component:"Experience",readable:{age:()=>{const e=H(d.get());return D({type:"read",component:"Experience",field:"age",value:e}),e},roughness:()=>{const e=H(x.get());return D({type:"read",component:"Experience",field:"roughness",value:e}),e},light:()=>{const e=H(p.get());return D({type:"read",component:"Experience",field:"light",value:e}),e},compare:()=>{const e=H(a.get());return D({type:"read",component:"Experience",field:"compare",value:e}),e},strokes:()=>{const e=H(M.get());return D({type:"read",component:"Experience",field:"strokes",value:e}),e}},snapshot:()=>{const e={age:H(d.get()),roughness:H(x.get()),light:H(p.get()),compare:H(a.get()),strokes:H(M.get())};return D({type:"snapshot",component:"Experience",value:e}),e},read(e){if(Object.prototype.hasOwnProperty.call(this.readable,e))return this.readable[e]();Ht("Experience",e,"read")},actionable:{select:(...e)=>(D({type:"act",component:"Experience",action:"select",args:e}),Ce(()=>Z(...e))),change:(...e)=>(D({type:"act",component:"Experience",action:"change",args:e}),Ce(()=>U(...e))),process:(...e)=>(D({type:"act",component:"Experience",action:"process",args:e}),Ce(()=>ce(...e))),undo:(...e)=>(D({type:"act",component:"Experience",action:"undo",args:e}),Ce(()=>$(...e))),comparison:(...e)=>(D({type:"act",component:"Experience",action:"comparison",args:e}),Ce(()=>ve(...e)))},act(e,...h){if(Object.prototype.hasOwnProperty.call(this.actionable,e))return this.actionable[e](...h);throw D({type:"unknown_action",component:"Experience",action:e}),new Error("[Clarity AI] Unknown action '"+e+"' on Experience. Declared: select, change, process, undo, comparison")},params:{select:["v"],change:["id","value"],process:[],undo:[],comparison:[]},batch(e){return e(this)},forbidden:[]},K},"Experience")}export{yo as Experience,yo as default};
