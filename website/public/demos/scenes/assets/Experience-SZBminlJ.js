import{N as h,G as y,r as x,T as j,a as G}from"./Scene-DoSXU_Wf.js";import{w as F,V as T}from"./works-DPVfRdNy.js";import{b as _}from"./shapes-DuwaalrD.js";import{l as L}from"./pack-DBj5YB0I.js";import{p as k,t as v,a as u,b as D}from"./craftSolid-C6SkJ0DG.js";import{B as V}from"./land-D1LXvfpu.js";import{v as S}from"./graphics-BXfy5bke.js";import"./World-xJ075lIt.js";import"./audio-C4-km5kM.js";const P=t=>({value:t});function W(){const i=new Uint8Array(262144);let l=189412;const c=()=>(l=Math.imul(l,1664525)+1013904223>>>0)/4294967296,n=[4,9,24,64,128].map(e=>({side:e,data:Float32Array.from({length:e*e},c)}));function r(e,s,p){const o=s*e.side,a=p*e.side,d=Math.floor(o),f=Math.floor(a),w=(m,q)=>e.data[q%e.side*e.side+m%e.side],z=m=>m*m*(3-2*m),g=z(o-d),M=z(a-f);return((1-g)*w(d,f)+g*w(d+1,f))*(1-M)+((1-g)*w(d,f+1)+g*w(d+1,f+1))*M}for(let e=0;e<256;e++)for(let s=0;s<256;s++){const p=4*(e*256+s),o=n.map(a=>r(a,s/256,e/256));i[p]=255*(.53*o[0]+.29*o[1]+.13*o[2]+.05*o[3]),i[p+1]=255*(.58*o[2]+.29*o[3]+.13*o[4]),i[p+2]=255*(.37*o[2]+.41*o[3]+.22*o[4]),i[p+3]=255}return new j({width:256,height:256,data:i,format:"rgba8",filter:"linear",wrap:"repeat",mipmap:!1})}const I=`
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec3 cameraPosition;
out vec3 sight;
void main(){
 sight=position;
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 gl_Position=vec4(clip.xy,clip.w*.99995,clip.w);
}`,U=`
in vec3 sight; uniform sampler2D airNoise; uniform vec4 weather;
out vec4 pixel;
float hash(vec2 p){
 vec3 v=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.11369,.13787));
 v+=dot(v,v.yzx+19.19);
 return fract((v.x+v.y)*v.z);
}
vec3 stars(vec2 plane,float scale,float threshold){
 vec2 grid=plane*scale,cell=floor(grid),f=fract(grid);
 float r=hash(cell+11.7),u=hash(cell+44.1),v=hash(cell+77.5);
 vec2 d=f-mix(vec2(.17),vec2(.83),vec2(u,v));
 float radius=mix(.046,.148,pow(hash(cell+1.8),5.));
 float dist=length(d);
 float core=1.-smoothstep(radius*.12,radius+.052,dist);
 float halo=exp(-dist*dist/(.004+radius*radius)*.55);
 float lum=(.36+.60*pow(hash(cell+19.),3.2))*step(threshold,r);
 return mix(vec3(.61,.79,1.),vec3(1.,.75,.66),hash(cell+28.1))*(core+halo*.12)*lum;
}
void main(){
 vec3 d=normalize(sight);float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.));
 vec2 p=vec2(az,el);
 vec3 haze=texture(airNoise,p*vec2(.73,.65)+vec2(.13,.32)).rgb;
 float dusk=exp(-abs(el)*4.8);
 vec3 col=mix(vec3(.035,.048,.087),vec3(.165,.181,.208),dusk);
 float lime=exp(-abs(el-.019)*9.5)*(.20+.80*pow(.5+.5*sin(az*3.7+.80*sin(az*5.)+weather.x*.015+1.1),2.));
 col+=vec3(.023,.185,.091)*lime*(.60+.8*haze.r)*(.38+.90*weather.z);
 float cap=clamp(el*1.25,0.,1.);col=mix(col,vec3(.037,.018,.085),cap*.62);
 float vapor=pow(clamp((haze.r-.33)*2.3,0.,1.),1.6);
 col+=vec3(.041,.021,.052)*vapor*(.3+.7*(1.-dusk));
 float rise=smoothstep(-.020,.14,el);
 vec2 skyGrid=vec2(az*cos(el*.48),el);
 col+=(stars(skyGrid,109.,.62)+stars(skyGrid+vec2(.32,.77),63.,.91))*rise;
 float grain=hash(floor(gl_FragCoord.xy))-.5;
 pixel=vec4(col+grain*.010,1.);
}`;function $(){const l=[],c=[];for(let n=0;n<4;n++){const r=l.length/3;for(let e=0;e<=25;e++)for(let s=0;s<=432;s++){const p=e/25;if(l.push((s/432-.5)*4,-.19+4.65*p*p,n),e>0&&s>0){const o=r+e*433+s;c.push(o-1,o,o-432-1,o-1,o-432-1,o-432-2)}}}return new y({attributes:{position:{size:3,data:new Float32Array(l)}},index:new Uint16Array(c)})}const b=`
vec4 polarPath(float u,float b,float t,float f,float detail){
 float phase=t*.102;
 float secondary=step(.8,b);
 float slow=sin(u*2.75-.52*phase)+.43*sin(u*5.6+.4*phase);
 float wave=7.20*u+.67*sin(3.2*u+phase*.32)+.84*phase;
 float az,el,energy,slant;
 if(f<.5){
  // An oblique curtain stretches away from the observer, turning back over
  // itself. The second branch crosses at a different apparent altitude.
  wave+=b*1.13;
  az=u+.170*sin(wave)+.036*sin(2.14*wave-.3*phase)+.025*slow;
  el=.243+.221*sin(1.95*u-.32+phase*.21)+.073*cos(wave-.32)+.030*cos(wave*2.19)+.018*detail;
  el+=b*.093+.032*b*sin(3.*u+1.50*b);
  energy=mix(1.,.27,secondary)*exp(-.34*b);
  slant=-.59;
 }else if(f<1.5){
  // A coronal fan: related nested folded pleats sweep towards magnetic zenith.
  wave=9.3*u+1.6*sin(u*3.4+.86*b+phase*.19)+b*1.42+phase*.94;
  az=u+.150*sin(wave)+.052*sin(wave*1.98+.25*b);
  el=.260+.190*cos(u*3.75+.62+phase*.16)+.078*sin(wave+.72)+.036*cos(wave*1.83)+.025*detail-b*.042;
  energy=exp(-.42*b)*.75;
  slant=.47;
 }else{
  // A steep, twisting rift with a detached, dimmer arc on its lower flank.
  float spiral=u*5.7+.38*sin(u*2.8-.71*phase)-phase*.39+b*.57;
  az=.040+.106*u+.172*sin(spiral)+.047*sin(spiral*2.37+1.64)+.019*sin(spiral*4.19)+.042*b;
  el=.338+.47*u+.060*sin(u*5.4+phase*.26)+.034*cos(spiral*2.1)+.015*detail+b*.044;
  energy=mix(1.04,.37,secondary)*exp(-.40*b)*smoothstep(-.86,-.46,u)*(1.-smoothstep(1.23,1.87,u));
  slant=-.76;
 }
 el=max(.026,el);
 return vec4(az,el,energy,slant);
}`,B=b+`
vec3 auroraWater(vec3 rd,float t,float formation,float intensity){
 rd=normalize(rd);
 float az=atan(rd.x,-rd.z),alt=asin(clamp(rd.y,-1.,1.));
 float dusk=exp(-abs(alt)*4.8);
 vec3 col=mix(vec3(.035,.048,.087),vec3(.165,.181,.208),dusk);
 float lime=exp(-abs(alt-.019)*9.5)*(.20+.80*pow(.5+.5*sin(az*3.7+.80*sin(az*5.)+t*.015+1.1),2.));
 col+=vec3(.025,.198,.091)*lime*(.38+.90*intensity);
 float light=0.;
 for(int i=0;i<9;i++){
  float u=az+(float(i)-4.)*.085;
  if(formation>1.5)u=-.72+float(i)*.18;
  vec4 q=polarPath(u,0.,t,formation,0.);
  float dist=1./tan(q.y),h=tan(alt)*dist-1.;
  float offset=q.x+q.w*max(h,0.)/dist-az;
  float side=exp(-offset*offset*150.);
  float edge=exp(-h*h*18.);
  float tail=exp(-max(h,0.)*1.6)*smoothstep(-.30,.06,h);
  light+=side*(.90*edge+.77*tail)*.42*q.z*smoothstep(.018,.083,q.y);
 }
 return col+vec3(.82,.13,.50)*(.06+1.46*intensity)*light;
}`,C=`
in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform vec3 cameraPosition;
uniform sampler2D airNoise;uniform vec4 weather;
out vec4 flux;out vec3 optical;
${b}
void main(){
 float u=position.x,h=position.y,b=position.z,t=weather.x,f=weather.y;
 float phase=t*.102;
 float detail=texture(airNoise,vec2(u*.77+.051*b+phase*.010,b*.27+.093*phase)).g-.5;
 vec4 fold=polarPath(u,b,t,f,detail);
 float az=fold.x,el=fold.y,energy=fold.z,slant=fold.w;
 float slow=sin(u*2.75-.52*phase)+.43*sin(u*5.6+.4*phase);
 float dist=1./tan(el);
 float ridge=sin(u*44.+slow*.67+phase)+.52*sin(u*101.-phase*.42+b*.83);
 float ripple=detail*.082+.019*ridge+.016*sin(u*37.+1.6*sin(u*14.+phase)+phase);
 float height=h+ripple;
 vec3 p=vec3(sin(az)*dist+slant*max(height,0.),1.+height,-cos(az)*dist+.77*max(height,0.));
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+normalize(p)*5.,1.);
 gl_Position=vec4(clip.xy,clip.w*.99991,clip.w);
 flux=vec4(u,h,b,energy);
 optical=vec3(el,az,detail);
}`,E=`
in vec4 flux;in vec3 optical;uniform sampler2D airNoise; uniform vec4 weather;out vec4 pixel;
void main(){
 float u=flux.x,h=flux.y,b=flux.z,t=weather.x,phase=t*.075;
 // The flux tubes are tall and thin. Their brightness is correlated through
 // altitude, while the broad curtain drifts and slowly changes folds.
 float lift=max(h,0.);
 float bend=.008*lift*sin(u*9.+t*.12+b)+.003*sin(lift*3.+t*.16);
 vec2 q=vec2(u+b*.27+bend+t*.0027,b*.193+t*.014+.032*lift);
 vec4 rough=texture(airNoise,q*vec2(2.37,.45));
 vec4 thread=texture(airNoise,q*vec2(7.7,1.1));
 vec4 broad=texture(airNoise,vec2(.35*u+.17*b,.14*t*.07+.11*lift+.31*b));
 float filaments=.53+.36*rough.g+.42*smoothstep(.42,.77,thread.g)+.14*pow(thread.b,2.);
 float localGain=.60+.76*smoothstep(.27,.73,broad.r);
 float stem=exp(-lift*(1.25+.68*(1.-broad.r)))*smoothstep(-.155,.075,h);
 float lower=exp(-pow((h-.035)/(.050+.055*rough.r),2.));
 float skirt=exp(-pow((h+.009)/.245,2.));
 float penumbra=exp(-pow((h+.002)/.125,2.));
 float under=smoothstep(-.19,-.07,h);
 float upper=1.-smoothstep(2.25,4.10,h);
 float fade=smoothstep(.018,.083,optical.x);
 float I=flux.w*localGain*fade*under*upper*(.06+1.46*weather.z);
 vec3 veil=mix(vec3(.55,.072,.305),vec3(.37,.080,.40),smoothstep(.16,1.80,lift));
 vec3 col=veil*stem*filaments+.20*skirt*vec3(.87,.09,.42);
 col+=vec3(.74,.50,.48)*lower*(.13+1.02*smoothstep(.33,.71,rough.g))+vec3(.33,.043,.20)*penumbra*.34;
 pixel=vec4(col*I*.86,0.);
}`;function H(){const t=[];for(let i=0;i<4;i++)for(let l=0;l<2;l++)for(let c=0;c<113;c++)t.push((c/112-.5)*4,i,l);return new y({attributes:{position:{size:2,data:[-1,-1,1,-1,1,1,-1,1]},sampleAt:{size:3,data:new Float32Array(t),instanced:!0}},index:new Uint16Array([0,1,2,0,2,3]),instances:t.length/3})}const R=`
in vec2 position;in vec3 sampleAt;uniform vec4 weather;uniform vec3 cameraPosition;
uniform mat4 projectionMatrix,viewMatrix;uniform sampler2D airNoise;
out vec2 falloff;out float brightness;out vec3 direction;
${b}
void main(){
 float t=weather.x,u=sampleAt.x,b=sampleAt.y,layer=sampleAt.z;
 vec4 n=texture(airNoise,vec2(.49*u+.1*b,.013*t+.28*b));
 vec4 q=polarPath(u,b,t,weather.y,n.g-.5);
 float dist=1./tan(q.y),height=.05+.58*layer+.17*(n.r-.5);
 vec3 dir=normalize(vec3(sin(q.x)*dist+q.w*height,1.+height,-cos(q.x)*dist+.77*height));
 vec3 side=normalize(cross(dir,vec3(0.,1.,0.))),up=normalize(cross(side,dir));
 float width=.108+.096*layer+.041*n.g,depth=.096+.108*layer+.051*n.r;
 vec3 p=dir+side*width*position.x+up*depth*position.y;
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+p*5.,1.);
 gl_Position=vec4(clip.xy,clip.w*.99993,clip.w);
 falloff=position;direction=p;
 brightness=q.z*smoothstep(.03,.085,q.y)*(.026+.32*weather.z)*(.40+.47*n.r)*(1.-.34*layer);
}`,Q=`
in vec2 falloff;in float brightness;in vec3 direction;uniform sampler2D airNoise;uniform vec4 weather;out vec4 pixel;
void main(){
 float g=dot(falloff,falloff);if(g>1.)discard;
 vec3 rd=normalize(direction);vec2 coords=vec2(atan(rd.x,-rd.z),asin(clamp(rd.y,-1.,1.)));
 vec3 n=texture(airNoise,coords*vec2(.72,.95)+vec2(weather.x*.008,0.)).rgb;
 float plume=exp(-g*3.5)*(1.-smoothstep(.45,1.,g))*(.59+.83*n.r+.21*n.g);
 pixel=vec4(vec3(.54,.11,.26)*plume*brightness,0.);
}`;function Z(){const t=new h,i=W(),l=P([0,0,.74,0]),c={weather:l,airNoise:P(i)},n=new y({attributes:{position:{size:3,data:_(2,2,2)}}}),r=new h(n,x({vertex:I,fragment:U,uniforms:c,cull:"none",depthTest:!1,depthWrite:!1}));r.name="Arctic air and star field",r.cull=!1,r.order=-5e3;const e=H(),s=new h(e,x({vertex:R,fragment:Q,uniforms:c,cull:"none",blend:"add",depthWrite:!1}));s.name="Polar atmospheric scattering",s.order=-4950,s.cull=!1;const p=$(),o=new h(p,x({vertex:C,fragment:E,uniforms:c,cull:"none",blend:"add",depthWrite:!1}));return o.name="Folded oxygen and nitrogen emission curtains",o.cull=!1,o.order=-4900,t.add(r,s,o),{root:t,ready:Promise.resolve(),update(a){l.value=[a.time??0,a.formation??0,a.intensity??.74,0]},dispose(){n.dispose(),p.dispose(),e.dispose(),i.dispose()}}}const J="/demos/scenes/assets/lakeshore-CHe0yZgP.webp",N=t=>({value:t}),A=1.6,K=[-1.4,0,-17.35];function O(){const t=[],i=[];for(let n=0;n<=82;n++)for(let r=0;r<=160;r++){const e=(r/160-.5)*3.04,s=-.98+1.33*n/82,p=s<0?Math.min(75,A/Math.max(1e-4,-Math.sin(s))):75+8*Math.sin(s*6);if(t.push(Math.sin(e)*Math.cos(s)*p,A+Math.sin(s)*p,-Math.cos(e)*Math.cos(s)*p),r&&n){const o=n*161+r;i.push(o-160-2,o-160-1,o,o-160-2,o,o-1)}}return new y({attributes:{position:{size:3,data:new Float32Array(t)}},index:new Uint16Array(i)})}const X=`
in vec3 position; uniform mat4 projectionMatrix,viewMatrix;
out vec3 world;
void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`,Y=`
in vec3 world; uniform vec3 cameraPosition; uniform vec4 wind;
uniform sampler2D shoreline; out vec4 pixel;
`+B+`
void main(){
 vec3 rd=normalize(world-vec3(0.,1.6,0.));float az=atan(rd.x,-rd.z);
 float altitude=asin(clamp(rd.y,-1.,1.)),down=max(0.,-altitude);
 float dep=mix(2.62*down,.21+.61*(down-.08),smoothstep(.065,.102,down));
 vec2 uv=vec2(.5+az/2.29,.519+dep-1.59*max(0.,altitude));
 uv.x=1.-abs(1.-mod(uv.x,2.));uv.y=clamp(uv.y,.001,.999);
 vec4 s=texture(shoreline,uv);
 if(s.a<.205)discard;
 float river=smoothstep(.42,.745,s.a)*(1.-smoothstep(.775,.995,s.a));
 float snow=smoothstep(.78,.995,s.a);
 float l=dot(s.rgb,vec3(.26,.57,.17)),intensity=wind.z;
 float shimmer=(.78+.17*cos(az*5.+wind.x*.094+wind.y*.7)+.05*sin(world.x*.39+wind.x*.18));
 vec3 dark=s.rgb*vec3(.61,.69,.77);
 vec3 color=dark+vec3(.325,.005,.117)*l*intensity*shimmer;
 // The overcast albedo in the capture is lit again by the selected magnetic activity.
 vec3 frozen=s.rgb*vec3(.55,.57,.66)+l*mix(vec3(.10,.09,.12),vec3(.56,.105,.31),intensity)*shimmer;
 color=mix(color,frozen,snow);
 if(river>.001){
  // Project real water ripples in metres. Distant frequencies are integrated
  // through their footprint, keeping the far reflection continuous during panning.
  vec2 st=world.xz;float t=wind.x;
  vec2 slope=vec2(0.);
  vec2 k=vec2(.50,3.1);float a=dot(k,st)+.51*sin(st.x*.48)-t*1.19;
  slope+=k*(.013*cos(a)/(1.+3.8*fwidth(a)));
  k=vec2(-1.4,5.65);a=dot(k,st)+.69*sin(st.x*.63+st.y*.21)+t*1.47;
  slope+=k*(.009*cos(a)/(1.+3.7*fwidth(a)));
  k=vec2(1.8,10.75);a=dot(k,st)-t*2.12;
  slope+=k*(.0035*cos(a)/(1.+3.7*fwidth(a)));
  vec3 reflected=reflect(normalize(world-cameraPosition),normalize(vec3(-slope.x,1.,-slope.y)));
  reflected.y=max(.010,reflected.y);reflected=normalize(reflected);
  vec3 skyLight=auroraWater(reflected,t,wind.y,intensity);
  float rippleLight=.78+.22*cos(st.y*2.6+2.*slope.y-t*.61)/(1.+fwidth(st.y)*5.);
  vec3 base=texture(shoreline,uv+vec2(slope.x*.0025,slope.y*.004)).rgb;
  vec3 lake=base*vec3(.50,.57,.67)+skyLight*vec3(.67,.51,.60)*rippleLight;
  color=mix(color,lake,river);
 }
 // A dispersed contact shadow holds the witness against the granular snow.
 vec2 boot=(world.xz-vec2(-1.40,-17.35))*vec2(1.85,1.28);
 color*=1.-.29*exp(-dot(boot,boot)*2.8)*snow;
 pixel=vec4(color,1.);
}`;function ee(){const t=new V,i=[.105,.09,.145],l=[.07,.076,.114],c=[.064,.075,.098],n=[.142,.116,.155],r=[.045,.05,.064],e=[.13,.16,.18];for(const a of[-1,1]){const d=a*.102,f=a*.068;k(t,[d,.091,f-.04],[.088,.089,.152],r),v(t,[[d,.15,f],[d-.008,.25,f],[d*.9,.48,f-.022],[d*.74,.74,f-.006],[d*.67,.85,.001]],[.071,.073,.081,.114,.112],c,0,13)}u(t,[0,0,0],[[.72,.203,.145],[.735,.211,.155],[.79,.215,.16],[.82,.197,.155],[.86,.211,.162],[.91,.207,.161],[.95,.197,.149],[.99,.214,.163],[1.04,.219,.164],[1.08,.208,.151],[1.13,.224,.165],[1.18,.231,.169],[1.225,.22,.155],[1.255,.218,.153],[1.3,.235,.163],[1.33,.243,.159],[1.37,.199,.136],[1.4,.112,.098]],i,0,-.16,24),v(t,[[-.203,1.32,0],[-.258,1.21,.014],[-.287,1.097,-.078],[-.256,1.16,-.16],[-.151,1.36,-.22]],[.074,.104,.086,.076,.049],l,0,13),v(t,[[.202,1.324,0],[.254,1.24,.012],[.29,1.164,-.064],[.26,1.24,-.14],[.14,1.386,-.193]],[.079,.098,.087,.07,.049],i,0,13);for(const a of[-1,1])k(t,[a*.115,1.393,-.205],[.054,.062,.06],r);u(t,[0,0,0],[[1.31,.137,.123],[1.37,.163,.144],[1.419,.151,.15],[1.445,.108,.108]],n,0,-.2,20),u(t,[0,0,-.015],[[1.4,.061,.061],[1.435,.082,.073],[1.473,.101,.098],[1.52,.102,.11],[1.571,.094,.103],[1.61,.05,.061]],l,0,-.16,20),u(t,[0,0,-.009],[[1.513,.108,.106],[1.527,.117,.114],[1.552,.116,.113],[1.562,.105,.106],[1.6,.103,.101],[1.637,.078,.08],[1.658,.036,.039],[1.663,.011,.011]],n,0,-.1,19),u(t,[.012,0,.128],[[.884,.109,.058],[.931,.15,.08],[1,.152,.094],[1.166,.15,.1],[1.205,.139,.089],[1.236,.102,.057]],l,0,-.1,17);for(const a of[-1,1])v(t,[[a*.105,.949,.195],[a*.117,1.12,.208],[a*.113,1.211,.19],[a*.119,1.285,.134]],[.009,.01,.01,.011],n,0,5);D(t,[.035,1.42,-.23],[.17,.116,.078],r,0,-.04),v(t,[[.045,1.42,-.23],[.045,1.42,-.326]],[.042,.047],e,0,12),v(t,[[.041,1.397,-.244],[.045,.991,-.253]],[.009,.011],e,0,7);for(const a of[[-.26,.02,-.09],[.37,.02,-.14],[.011,.02,-.6]])v(t,[[.045,1.166,-.253],a],[.012,.007],e,0,7);return{geometry:t.geometry(),vertex:"in vec3 position,normal,paint;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 n,col;void main(){n=normal;col=paint;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}",fragment:"in vec3 n,col;uniform vec4 wind;out vec4 pixel;void main(){vec3 N=normalize(n);float rim=pow(1.-abs(N.z),2.7);float top=max(N.y,0.);float edge=max(dot(N,normalize(vec3(-.65,.54,-.6))),0.);pixel=vec4(col*(.48+.39*top)+vec3(.18,.037,.109)*(.43*edge+.32*rim)*wind.z,1.);}"}}function te(){const t=new h,i=N([0,0,.74,0]),l=N(null),c=O(),n=ee(),r=new h(c,x({vertex:X,fragment:Y,uniforms:{wind:i,shoreline:l},cull:"none"}));r.name="Norwegian lake, open water and snowfield",r.cull=!1,r.visible=!1,r.order=-100;const e=new h(n.geometry,x({vertex:n.vertex,fragment:n.fragment,uniforms:{wind:i},cull:"none"}));e.name="Photographer on the snow",e.position=K,e.rotation=[0,-.23,0],e.cull=!1,e.order=2,t.add(r,e);let s=!1;const p=a=>{a?.dispose(),a?.data?.close?.()},o=L(J,{srgb:!1,wrap:"clamp",anisotropy:4}).then(a=>{s?p(a):(l.value=a,r.visible=!0)});return{root:t,ready:o,update(a){i.value=[a.time??0,a.formation??0,a.intensity??.74,0]},dispose(){s=!0,p(l.value),c.dispose(),n.geometry.dispose()}}}function oe(){const t=Z(),i=te(),l=new h().add(t.root,i.root);let c=0,n=-100,r=0;return{root:l,ready:Promise.all([t.ready,i.ready]),update(e,s){e.action!==c&&(n=e.time,c=e.action);const p=e.time-n,o=p<9?Math.sin(Math.PI*p/9)**.7:0;r+=e.dt*(1+o*1.7);const a=e.yaw*.205,d=.192+e.pitch*.079;S(s,e.aspect,(59+13*Math.max(0,1-e.aspect)/.55)/e.zoom,[0,1.6,0],[Math.sin(a)*Math.cos(d),1.6+Math.sin(d),-Math.cos(a)*Math.cos(d)]);const f={...e,time:r,formation:e.preset,intensity:Math.min(1.4,.05+e.level*.94+.56*o)};return t.update(f),i.update(f),o>.1?e.tr?"Güneş atımı gölün üzerinde":"Solar pulse over the lake":""},dispose(){t.dispose(),i.dispose()}}}const ae="/demos/scenes/assets/poster-bnTuTgiQ.webp";function he({children:t}={}){return G(()=>{const i=F.find(c=>c.id==="boreal");return T({design:i,factory:oe,poster:ae})},"Experience")}export{he as Experience,he as default};
