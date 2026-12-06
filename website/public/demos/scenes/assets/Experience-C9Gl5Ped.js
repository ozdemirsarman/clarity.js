import{N as $,r as U,G,T as Z,a as ee}from"./Scene-DoSXU_Wf.js";import{w as te,V as oe}from"./works-DPVfRdNy.js";import{b as ae}from"./shapes-DuwaalrD.js";import{l as se}from"./pack-DBj5YB0I.js";import{a as ie,t as ne}from"./craftSolid-C6SkJ0DG.js";import{B as X,T as j}from"./land-D1LXvfpu.js";import"./World-xJ075lIt.js";import"./audio-C4-km5kM.js";const H=[[.597,-.802,.55,.48,.63],[.93,-.368,.86,.231,1.83],[.221,.975,.35,.238,-.36],[-.43,-.903,1.34,.111,2.78],[.799,.601,2.13,.058,.42],[-.88,.475,3.1,.034,1.07],[.391,-.921,.165,.32,3.1]],ce=(o,l)=>(.52+.89*o)*(l===2?1.5:l===1?.8:1);function I(o,l,c,r,t){const e=ce(r,t),s=.33+.47*r;let a=0,i=0,n=0;for(const[m,p,d,z,S]of H){const u=d*(m*o+p*l)-Math.sqrt(9.81*d)*c*.78+S,f=Math.sin(u),g=d*Math.cos(u)*(1+s*2*f)*z*e;a+=z*e*(f+s*(f*f-.5)),i+=g*m,n+=g*p}return[a,i,n]}const re=`
vec3 swell(vec2 p,float t,float wind,float mode){
 float amplitude=(.52+.89*wind)*(mode>1.5?1.50:(mode>.5?.80:1.));
 float steep=.33+.47*wind;
 vec3 field=vec3(0.);
 ${H.map(([o,l,c,r,t],e)=>`vec2 axis${e}=vec2(${o},${l});
 float ph${e}=dot(p,axis${e})*${c}-${(Math.sqrt(9.81*c)*.78).toFixed(6)}*t+${t};
 float s${e}=sin(ph${e});
 field+=${r}*vec3(s${e}+steep*(s${e}*s${e}-.5),axis${e}*${c}*cos(ph${e})*(1.+steep*2.*s${e}));`).join(`
`)}
 return field*amplitude;
}`,le="/demos/scenes/assets/trade-sky-12Ba_bNi.webp",T=o=>({value:o}),A=2*Math.PI;function me(){const c=new Uint8Array(589824);let r=318791;const t=()=>(r=Math.imul(1664525,r)+1013904223>>>0)/4294967296,e=Array.from({length:23*23},()=>[.14+.72*t(),.14+.72*t()]),s=Array.from({length:24},(a,i)=>{const n=6*Math.pow(9,i/23),m=-.72+(t()-.5)*2.55;return[Math.round(Math.cos(m)*n),Math.round(Math.sin(m)*n),t()*A,.52*Math.pow(.945,i)]});for(let a=0;a<384;a++)for(let i=0;i<384;i++){const n=i/384,m=a/384,p=n+.023*Math.sin(A*(n*2-m))+.015*Math.sin(A*(n+3*m)),d=m+.028*Math.sin(A*(n*2+m*2))+.012*Math.sin(A*(n*2-m*3));let z=0,S=0,u=0;for(const[w,y,q,x]of s){const M=Math.sin(A*(w*p+y*d)+q),b=Math.hypot(w,y);z+=x*M*w/b,S+=x*M*y/b,u+=x*M}let f=10,g=10;const _=p*23,N=d*23,Y=Math.floor(_),B=Math.floor(N);for(let w=-1;w<=1;w++)for(let y=-1;y<=1;y++){const q=Y+y,x=B+w,M=e[(x%23+23)%23*23+(q%23+23)%23],b=q+M[0]-_,P=x+M[1]-N,L=b*b+P*P;L<f?(g=f,f=L):L<g&&(g=L)}const D=(i+a*384)*4;c[D]=128+Math.round(118*Math.tanh(z*.7)),c[D+1]=128+Math.round(118*Math.tanh(S*.7)),c[D+2]=255*Math.max(0,1-(Math.sqrt(g)-Math.sqrt(f))*3.4),c[D+3]=128+122*Math.tanh(u*.37)}return new Z({width:384,height:384,data:c,format:"rgba8",filter:"linear",wrap:"repeat",mipmap:!0})}const J=`
uniform sampler2D weatherMap;uniform vec4 seaState;
vec3 lightDir(float m){return m>.5&&m<1.5?normalize(vec3(.40,.235,-.9)):normalize(vec3(.66,.345,-.76));}
float randCell(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
vec3 skyLight(vec3 rd,float showStars){
 float t=seaState.x,m=seaState.y;rd=normalize(rd);
 float az=atan(rd.x,-rd.z),el=asin(clamp(rd.y,-1.,1.));
 float horizontal=.51+az*.240+.006*sin(t*.008);
 horizontal=1.-abs(1.-mod(horizontal+2.,2.));
 vec2 uv=vec2(horizontal,clamp(.947-max(el,0.)*.95,.01,.948));
 vec3 cloud=texture(weatherMap,uv).rgb;
 float cloudL=dot(cloud,vec3(.26,.52,.22)),air=exp(-max(0.,el)*7.);
 float cone=max(dot(rd,lightDir(m)),0.);
 if(m<.5){
  return cloud*.89+vec3(1.,.88,.70)*(.15*pow(cone,23.)+.50*pow(cone,400.)+.92*smoothstep(.99978,.99994,cone));
 }
 if(m<1.5){
  vec3 c=mix(vec3(.012,.026,.075),vec3(.065,.113,.189),air);
  c+=vec3(.073,.102,.164)*pow(cloudL,3.)+.22*vec3(.43,.57,1.)*pow(cone,48.);
  c+=vec3(.81,.88,1.)*(.12*pow(cone,700.)+smoothstep(.99911,.99944,cone));
  if(showStars>.5){vec2 g=vec2(az,el)*115.;vec2 f=fract(g)-.5;float star=randCell(floor(g));
   c+=vec3(.56,.68,.91)*step(.985,star)*(1.-smoothstep(.045,.17,length(f)))*smoothstep(.04,.31,el)*(1.-cloudL*.8);}
  return c;
 }
 float ceiling=texture(weatherMap,vec2(1.-uv.x,clamp(uv.y*.82+.025*sin(az+t*.035),.01,.94))).r;
 vec3 storm=mix(vec3(.075,.115,.15),vec3(.54,.57,.58),.60*cloudL+.27*ceiling);
 return mix(storm,vec3(.49,.55,.57),air*.63);
}
`;function pe(){const c=[],r=[];for(let t=0;t<=124;t++){const e=t===0?0:.16*(Math.exp(t/124*Math.log(7501))-1);for(let s=0;s<=256;s++){const a=s/256*A;if(c.push(e*Math.sin(a),0,e*Math.cos(a)),s&&t){const i=t*257+s;r.push(i-256-2,i-1,i,i-256-2,i,i-256-1)}}}return new G({attributes:{position:{size:3,data:new Float32Array(c)}},index:new Uint16Array(r)})}const fe=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 seaState;
uniform vec3 cameraPosition;
out vec3 wPos;out vec3 swellData;
${re}
void main(){
 vec2 p=position.xz+cameraPosition.xz;
 vec3 wave=swell(p,seaState.x,seaState.z,seaState.y);
 wPos=vec3(p.x,wave.x,p.y);swellData=wave;
 gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
}`,ve=`
in vec3 wPos,swellData;uniform sampler2D foamMap;uniform vec3 cameraPosition;uniform vec4 buoyPose;out vec4 pixel;
${J}
void main(){
 float t=seaState.x,mode=seaState.y,wind=seaState.z;
 vec2 p=wPos.xz;float dist=distance(wPos,cameraPosition);
 vec4 crosswind=texture(foamMap,p*.088+vec2(-t*.020,t*.012));
 vec4 chop=texture(foamMap,vec2(p.x*.53+p.y*.85,-p.x*.85+p.y*.53)*.181+vec2(-.032*t,-.014*t));
 float nearFade=exp(-dist*.019);
 vec2 lean=swellData.yz+(crosswind.rg-.50)*(.26+.18*wind)*(.44+.56*nearFade)+(chop.rg-.50)*(.16+.11*wind)*nearFade;
 vec3 n=normalize(vec3(-lean.x,1.,-lean.y)),toEye=normalize(cameraPosition-wPos);
 vec3 reflected=reflect(-toEye,n);reflected.y=max(reflected.y,.003);
 vec3 refl=skyLight(reflected,0.);
 vec3 sun=lightDir(mode);float nv=clamp(dot(toEye,n),0.,1.),fres=.036+.964*pow(1.-nv,4.7);
 float sunDot=max(dot(sun,n),0.);
 float thickness=(.54+.34*sunDot+.13*swellData.x)+.11*(crosswind.a-.5);
 float shelf=smoothstep(.14,1.05,swellData.x)*.47+.27+.19*sin(.105*p.y+.105*p.x+2.);
 vec3 sea=mix(vec3(.011,.159,.224),vec3(.031,.439,.434),clamp(shelf,0.,1.))*thickness;
 vec3 c=mix(sea,refl,.19+.78*fres);
 if(mode>.5&&mode<1.5){sea=mix(vec3(.006,.026,.060),vec3(.012,.093,.13),shelf)*thickness;c=mix(sea,refl,.13+.83*fres);}
 if(mode>1.5){sea=mix(vec3(.046,.117,.143),vec3(.171,.285,.29),shelf)*thickness;c=mix(sea,refl,.19+.78*fres);}
 // A small buoy interrupts skylight; its broken red and charcoal reflection
 // follows the same microfacet normals as the sun path.
 vec2 toMarker=buoyPose.xz-p,ray=reflected.xz;
 float travel=dot(toMarker,ray)/max(.02,dot(ray,ray));
 float castY=travel*reflected.y+wPos.y-buoyPose.y;
 float radius=castY<.32?.55:.35;
 float marker=(1.-smoothstep(radius*.56,radius+.13,length(toMarker-travel*ray)))*smoothstep(.02,.35,travel)*(1.-smoothstep(.42,1.65,castY))*smoothstep(-.25,.05,castY);
 c=mix(c,mode>.5&&mode<1.5?vec3(.090,.023,.025):vec3(.31,.073,.046),marker*(.37+.37*fres));
 vec3 halfVector=normalize(toEye+sun);float ndh=max(dot(n,halfVector),0.);
 float glitter=pow(ndh,370.)*(.76+.42*wind)+.15*pow(ndh,38.);
 c+=(mode<.5?vec3(1.,.92,.75):mode<1.5?vec3(.57,.74,1.):vec3(.14,.15,.15))*glitter;
 // Crest breaking depends on the wave height and wind-facing slope. Use a
 // different moving domain for the bubble structure and the dispersed streaks.
 float gain=(.52+.89*wind)*(mode>1.5?1.5:mode>.5?.8:1.);
 float ridge=swellData.x/max(gain,.2)+.50*dot(swellData.yz,vec2(.7,-.714))/max(gain,.2);
 vec4 froth=texture(foamMap,p*.34+crosswind.rg*.096-vec2(.055,-.031)*t);
 vec4 wash=texture(foamMap,p*.052+vec2(t*.008,-t*.013));
 float ring=abs(length((p-buoyPose.xz)*vec2(1.,.95))-.76);
 float collar=exp(-ring*ring*36.)*(.52+.48*chop.a);
 float front=smoothstep(.49,.76,ridge+.31*(wash.a-.5)+.19*wind+.23*(mode>1.5?1.:0.));
 vec2 flowed=vec2(.81*p.x+.59*p.y,-.59*p.x+.81*p.y)*vec2(.71,1.26);
 vec4 bubbles=texture(foamMap,flowed+froth.rg*.083+vec2(-.062,.031)*t);
 float broken=smoothstep(.22,.79,.42*froth.a+.37*wash.a+.21*bubbles.b);
 float filaments=smoothstep(.38,.85,froth.b)*(.18+.51*bubbles.a);
 float spume=clamp((front+collar*.69)*(.09+.64*broken+.21*bubbles.b+.20*filaments)+
   smoothstep(.84,.96,wash.a)*smoothstep(.63,.85,bubbles.b)*.23,0.,.95);
 vec3 foam=mix(vec3(.67,.79,.80),vec3(.94,.96,.93),sunDot);
 if(mode>.5&&mode<1.5)foam=mix(vec3(.09,.16,.24),vec3(.36,.49,.62),sunDot);
 if(mode>1.5)foam=mix(vec3(.47,.57,.58),vec3(.77,.81,.79),sunDot);
 c=mix(c,foam,spume);
 float haze=1.-exp(-max(0.,dist-17.)*(mode>1.5?.0062:.0024));
 vec3 farSky=skyLight(normalize(vec3(wPos.x-cameraPosition.x,.007,wPos.z-cameraPosition.z)),0.);
 c=mix(c,farSky,haze*.64);
 pixel=vec4(clamp(c,0.,1.),1.);
}`,de=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;out vec3 direction;
void main(){direction=position;vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position=vec4(clip.xy,clip.w*.99998,clip.w);}
`,he=`in vec3 direction;out vec4 pixel;${J}
void main(){pixel=vec4(clamp(skyLight(normalize(direction),1.),0.,1.),1.);}`;function ue(){const o=T([0,0,.6,0]),l=T([0,0,0,0]),c=T(null),r=me(),t=new $,e=new $(pe(),U({vertex:fe,fragment:ve,uniforms:{seaState:o,buoyPose:l,weatherMap:c,foamMap:T(r)},cull:"none"}));e.name="Wind-driven open sea",e.cull=!1;const s=new $(new G({attributes:{position:{size:3,data:ae(2,2,2)}}}),U({vertex:de,fragment:he,uniforms:{weatherMap:c,seaState:o},cull:"none",depthTest:!1,depthWrite:!1}));s.name="Maritime cloud panorama",s.order=-800,s.cull=!1,t.add(e,s);let a=!1;const i=se(le,{srgb:!1,wrap:"clamp",anisotropy:4}).then(n=>{a?n.dispose():c.value=n});return{root:t,ready:i,update(n,m,p,d){o.value=[n,m,p,0],l.value=[...d,0]},dispose(){a=!0,c.value?.dispose(),r.dispose(),e.geometry.dispose(),s.geometry.dispose()}}}const W=[.84,.208,.075],E=[.89,.82,.64],F=[.107,.148,.144],k=[.55,.62,.61],V=[.252,.292,.288],xe=[.078,.137,.197],R=[.98,.58,.16];function h(o,l,c,r,t,e=1,s=54){ie(o,[l,0,c],r.map(([a,i])=>[a,i,i]),t,e,0,s)}function v(o,l,c,r=k,t=3){ne(o,l,l.map(()=>c),r,t,8)}function C(o,l,c,r,t,e,s,a=3,i=48){const n=Array.from({length:i+1},(m,p)=>[l+Math.cos(p*j/i)*t,c,r+Math.sin(p*j/i)*t]);v(o,n,e,s,a)}function ge(){const o=new X;h(o,0,0,[[-.78,.12],[-.71,.38],[-.51,.62],[-.24,.78],[.09,.79],[.17,.77],[.18,.73]],F,2),h(o,0,0,[[.085,.785],[.16,.796],[.59,.693],[.7,.611],[.714,.586],[.714,.001]],W);for(const[t,e]of[[.13,.8],[.18,.791],[.43,.741],[.67,.632]])C(o,0,t,0,e,.012,t<.2?F:W,t<.2?2:1);h(o,0,0,[[.708,.565],[.724,.551],[.724,.001]],V,2);for(let t=0;t<12;t++){const e=t*j/12,s=Math.cos(e)*.57,a=Math.sin(e)*.57;h(o,s,a,[[.71,.023],[.732,.024],[.743,.016]],k,3,6)}for(let t=0;t<3;t++){const e=j*t/3+.34,s=Math.cos(e),a=Math.sin(e);v(o,[[s*.64,.45,a*.64],[s*.68,.74,a*.68],[s*.66,.86,a*.66],[s*.57,.88,a*.57],[s*.49,.81,a*.49]],.022,V)}const l=[],c=.35;for(let t=0;t<3;t++){const e=c+t*j/3;l.push([Math.cos(e),Math.sin(e)])}const r=(t,e,s)=>[t[0]*s,e,t[1]*s];for(let t=0;t<3;t++){const e=l[t],s=l[(t+1)%3];h(o,.3*e[0],.3*e[1],[[.721,.08],[.753,.082],[.762,.063]],E,6,9),v(o,[r(e,.75,.3),r(e,1.71,.148),r(e,2,.14)],.038,E,6),v(o,[r(e,.81,.294),r(s,1.5,.18)],.017,k),v(o,[r(s,.81,.294),r(e,1.5,.18)],.015,k),v(o,[r(e,1.55,.18),r(s,1.55,.18)],.022,E,6)}for(const t of[.98,3.22]){let a=function(n,m){const p=.355-.08*m;return[e[0]*p+s[0]*n,1.2+m,e[1]*p+s[1]*n]};const e=[Math.cos(t),Math.sin(t)],s=[-e[1],e[0]],i=[a(-.218,-.234),a(.218,-.234),a(.218,.234),a(-.218,.234)];o.face(i,xe,4,1,[[0,0],[1,0],[1,1],[0,1]],[e[0],.08,e[1]]),v(o,[...i,i[0]],.012,k);for(let n of[-.2,.2])v(o,[[e[0]*.16,1.19+n,e[1]*.16],a(0,n)],.015,V)}h(o,0,0,[[1.97,.17],[1.995,.19],[2.04,.19],[2.052,.118]],V,3),h(o,0,0,[[2.034,.111],[2.077,.124],[2.21,.108],[2.251,.08],[2.26,.001]],R,5);for(let t=0;t<4;t++){const e=t*j/4+.1,s=Math.cos(e),a=Math.sin(e);v(o,[[s*.142,2.025,a*.142],[s*.132,2.222,a*.132],[s*.078,2.27,a*.078]],.01,V)}C(o,0,2.24,0,.116,.01,V),v(o,[[-.165,1.83,.1],[-.188,2,.12],[-.205,2.64,.13]],.009,k),h(o,-.205,.13,[[2.62,.018],[2.657,.018],[2.665,.004]],F,2,8),v(o,[[0,2.255,0],[0,2.35,0]],.011,k);for(let t=0;t<3;t++){const e=t*j/3+.31,s=Math.cos(e)*.119,a=Math.sin(e)*.119;v(o,[[0,2.346,0],[s,2.346,a]],.007,k),h(o,s,a,[[2.329,.014],[2.35,.026],[2.362,.024]],F,2,9)}return o.geometry()}function we(){const o=new X;return h(o,0,0,[[-.21,.09],[-.14,.218],[.033,.255],[.105,.244],[.18,.17],[.202,.095],[.202,.001]],[.98,.43,.095],1,34),C(o,0,.015,0,.254,.024,F,2),h(o,0,0,[[.161,.168],[.188,.146],[.192,.131]],E,6,34),v(o,[[0,.189,0],[0,.646,0]],.012,k),o.face([[0,.61,0],[.194,.566,.015],[.014,.485,.011]],E,6,1),h(o,0,0,[[.2,.077],[.232,.075],[.266,.054],[.277,.001]],R,5,22),o.geometry()}const ye=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 wp,norm,tint,local;out vec4 tag;
void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;local=position;norm=normalize(mat3(modelMatrix)*normal);tint=paint;tag=spec;gl_Position=projectionMatrix*viewMatrix*w;}`,Me=`
in vec3 wp,norm,tint,local;in vec4 tag;uniform vec3 cameraPosition;uniform vec4 lightState;out vec4 pixel;
float hash(vec2 p){vec3 q=fract(vec3(p.x,p.y,p.x)*.1031);q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float rect(vec2 p,vec2 r){return 1.-smoothstep(-.006,.003,max(abs(p.x)-r.x,abs(p.y)-r.y));}
float stencil(vec2 p){
 float frame=rect(p-vec2(-.20,0.),vec2(.135,.225))*(1.-rect(p-vec2(-.20,0.),vec2(.075,.157)));
 frame*=smoothstep(.008,.025,abs(p.y));
 float seven=max(rect(p-vec2(.135,.20),vec2(.15,.029)),rect(vec2(p.x-(.12+p.y*.40),p.y),vec2(.030,.21)));
 return max(frame,seven);
}
void main(){
 float m=lightState.y,t=lightState.x;vec3 N=normalize(norm),V=normalize(cameraPosition-wp),sun=m>.5&&m<1.5?normalize(vec3(.40,.235,-.9)):normalize(vec3(.66,.345,-.76));
 float light=max(dot(N,sun),0.),edge=pow(1.-max(dot(N,V),0.),3.7),gloss=0.;
 vec3 c=tint;
 vec2 p=vec2(atan(local.z,local.x),local.y);float grit=hash(floor(p*540.));
 if(tag.x<1.5){
  float rubbed=smoothstep(.81,.975,grit)*(.40+.57*pow(.5+.5*sin(p.x*14.+local.y*3.4),9.));
  c=mix(c,vec3(.63,.44,.26),rubbed*.51);
  if(local.y>.27&&local.y<.59){
   float arc=atan(local.x,local.z);vec2 type=vec2(arc*2.42,(local.y-.431)*3.50);
   c=mix(c,vec3(.95,.85,.61),stencil(type)*(.82+.16*grit));
  }
  gloss=.20;
 }else if(tag.x<2.5){c*=.74+.36*grit;gloss=.28;}
 else if(tag.x<3.5){gloss=.88;c*=.9+.11*grit;}
 else if(tag.x<4.5){
  vec2 cell=abs(fract(tag.zw*vec2(6.,9.))-.5);
  float line=smoothstep(.42,.49,max(cell.x,cell.y));
  c=mix(c,vec3(.39,.53,.61),line*.65);gloss=.90;
 }else if(tag.x<5.5){gloss=.9;c=mix(c,vec3(1.,.88,.46),.42+.28*sin(local.y*105.));}
 float wet=1.-smoothstep(.0,.16,local.y);
 float specular=pow(max(dot(N,normalize(V+sun)),0.),mix(21.,75.,gloss));
 vec3 shading=vec3(.38,.48,.54)+vec3(.15,.17,.17)*(.5+.5*N.y)+vec3(.75,.64,.47)*light;
 if(m>.5&&m<1.5)shading=vec3(.10,.17,.26)+vec3(.38,.46,.62)*light;
 if(m>1.5)shading=vec3(.48,.57,.61)+vec3(.31,.32,.33)*(.5+.5*N.y);
 c*=shading*(1.-wet*.16);c+=vec3(.65,.72,.74)*specular*gloss+.075*edge;
 if(tag.x>4.5&&tag.x<5.5){float pulse=pow(.5+.5*cos(t*2.48),13.);c+=vec3(1.,.48,.10)*pulse*(m>.5?1.25:.55);}
 pixel=vec4(clamp(c,0.,1.),1.);
}`,be=`
in vec2 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 lightState;out vec2 uv;out float pulse;
void main(){vec4 p=viewMatrix*modelMatrix*vec4(0.,2.14,0.,1.);pulse=pow(.5+.5*cos(lightState.x*2.48),13.);p.xy+=position*(.23+.29*pulse);uv=position;gl_Position=projectionMatrix*p;}`,ze="in vec2 uv;in float pulse;uniform vec4 lightState;out vec4 pixel;void main(){float a=exp(-dot(uv,uv)*7.)*(1.-smoothstep(.50,1.,length(uv)));pixel=vec4(vec3(.88,.41,.11)*a*pulse*(lightState.y>.5?.86:.10),0.);}";function Pe(){const o={value:[0,0,0,0]},l=U({vertex:ye,fragment:Me,uniforms:{lightState:o},cull:"none"}),c=ge(),r=we(),t=new $,e=new $(c,l);e.name="Number 07 · autonomous sea station",e.cull=!1,t.add(e);const s=new G({attributes:{position:{size:2,data:[-1,-1,1,-1,1,1,-1,1]}},index:new Uint16Array([0,1,2,0,2,3])}),a=new $(s,U({vertex:be,fragment:ze,uniforms:{lightState:o},cull:"none",blend:"add",depthWrite:!1}));a.name="Rotating amber warning light",a.cull=!1,a.order=30,e.add(a);const i=Array.from({length:5},(n,m)=>{const p=new $(r,l);return p.name="Surface drifter "+(m+1),p.visible=!1,p.cull=!1,t.add(p),p});return{root:t,main:e,drifters:i,mode(n,m){o.value=[n,m,0,0]},dispose(){c.dispose(),r.dispose(),s.dispose()}}}function ke(){const o=new $,l=ue(),c=Pe();o.name="Sounding Line / ocean station",o.add(l.root,c.root);let r=0;const t=[];function e(a,i,n,m,p,d,z=0){const[S,u,f]=I(i,n,m,p,d);return a.position=[i,S+z,n],a.rotation=[-Math.atan(f)*.83,.19+.071*Math.sin(m*.21),Math.atan(u)*.83],a.position}function s(a,i){const n=a.time??0,m=a.preset??0,p=Math.max(0,Math.min(1,a.level??.62)),d=a.yaw??0,z=a.pitch??0,S=a.zoom||1,u=a.aspect||1.6,f=Math.max(0,Math.min(1,(1.28-u)/.69)),g=.33+d*.93,_=(10.45+f*1.5)/S,N=I(3.5,9.2,n*.8,p,m)[0],Y=[Math.sin(g)*_,2.6+.31*N+.18*f,Math.cos(g)*_],B=[.92*(1-f)+.18*f,.81+z*2.65+.15*N,-.78],D=45+f*11;(Math.abs(i.camera.fov-D)>.001||Math.abs(i.camera.aspect-u)>1e-4)&&i.camera.perspective(D,u,.065,1600),i.camera.place(Y,B);const w=-.15+.21*Math.sin(n*.29),y=-.27+.14*Math.cos(n*.41),q=e(c.main,w,y,n,p,m,-.16);l.update(n,m,p,q),c.mode(n,m),(a.action??0)!==r&&(r=a.action??0,r>0?(t.push({id:r,when:n}),t.length>c.drifters.length&&t.shift()):t.length=0);for(let x=0;x<c.drifters.length;x++){const M=c.drifters[x],b=t[x];if(!b){M.visible=!1;continue}const P=Math.max(0,n-b.when),L=b.id%2?1:-1;M.visible=P<75;const K=1.28+Math.min(6,P*(.114+.058*p)),O=1.22+Math.sin(P*.43+b.id)*.33-Math.min(8,P*.095),Q=P<.8?Math.sin(P/.8*Math.PI)*.83:0;e(M,w+L*K,y+O,n,p,m,Q)}}return{root:o,ready:l.ready,update:s,dispose(){l.dispose(),c.dispose()}}}const Se="/demos/scenes/assets/poster-DCbD94Jq.webp";function Ne({children:o}={}){return ee(()=>{const l=te.find(r=>r.id==="sounding");return oe({design:l,factory:ke,poster:Se})},"Experience")}export{Ne as Experience,Ne as default};
