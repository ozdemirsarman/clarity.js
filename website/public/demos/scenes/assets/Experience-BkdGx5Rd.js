import{G as Re,N as Ie,r as ge,a as pt,g as H,e as R,b as $,f as ft,c as ut,i as mt,j as vt,l as fe,x as ht,m as yt,y as De,s as We,z as ue,h as xt,A as wt}from"./Scene-DoSXU_Wf.js";import{b as bt}from"./zoom-CkfOS-ea.js";import{S as gt}from"./Space-rUtInjue.js";import{c as Ct,R as Ce}from"./controls-CD_3uKvb.js";import{m as Ue,f as ke}from"./exhibits-CBQ6lAdf.js";import{E as A,S as P,s as X,c as Fe,a as y,m as g,b as I,d as L,e as W,p as ee,r as Pe,w as D,g as T,T as M,f as _e,h as kt,i as Mt,B as Me}from"./land-D1LXvfpu.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";const K=[.237,.169,.119],Se=[.049,.245,.118],me=[.125,.429,.183],Ee=[.455,.612,.222],Ge=[[.911,.38,.467],[1,.66,.702],[.997,.798,.763],[.762,.292,.405],[.908,.492,.635]];function k(n){return[Math.cos(n),0,Math.sin(n)]}function G(n,o,a,t,e,r,s,l=3){const p=y(I(o,a,.47),[0,.12*e,0]),m=y(p,g(t,e)),u=y(p,g(t,-e)),h=y(p,[0,e*.46,0]);n.face([o,m,h],L(r,.88),l,s,[[.5,0],[0,.5],[.5,.48]]),n.face([m,a,h],L(r,.93),l,s,[[0,.5],[.5,1],[.5,.48]]),n.face([o,h,u],L(r,1.04),l,s,[[.5,0],[.5,.48],[1,.5]]),n.face([h,a,u],L(r,1.08),l,s,[[.5,.48],[.5,1],[1,.5]])}function ze(n,o,a,t,e,r,s,l,p,m){const u=k(a),h=k(a+Math.PI/2),d=i=>y(o,y(g(u,t*i),[0,e*Math.sin(i*Math.PI*.96)-r*i*i,0])),v=Array.from({length:6},(i,f)=>d(f/5));W(n,v,[.008,.007,.006,.005,.003,8e-4].map(i=>i*t),L(s,.76),3,l,null,3);for(let i=0;i<p;i++){const f=(i+.7)/(p+.85),x=Math.pow(Math.sin(Math.PI*(f*.94+.018)),.76);for(const w of[-1,1]){const C=d(f+(w>0?.013:0)),_=t*m*x*(.94+.09*Math.sin(i*3.2+w)),E=y(C,y(g(h,w*_),y(g(u,_*(.32+.73*f)),[0,-_*(.32+f*.6),0])));G(n,C,E,u,t*(.017+.035*x),L(s,.84+.23*f+.05*w),l)}}}function _t(n,o,a,t,e,r){const s=T(o,a),l=e()*M,p=k(l),m=.08+.16*e(),u=Array.from({length:8},(i,f)=>{const x=f/7;return y(s,y(g(p,t*m*x*x),[0,t*x,0]))}),h=t*(.031+.006*e());W(n,u,u.map((i,f)=>h*(1.25-.47*f/7)),K,2,o,e,8);for(let i=2;i<13;i+=2){const f=i/14,x=y(s,y(g(p,t*m*f*f),[0,t*f,0]));W(n,[x,y(x,[0,t*.023,0])],[h*(1.24-.4*f),h*(1.08-.38*f)],L(K,1.48),2,o,e,7)}const d=u[7],v=8+Math.floor(e()*3);r.push({p:d,width:t*.87,t:o});for(let i=0;i<v;i++){const f=l+i*M/v+e()*.29,x=t*(.72+.21*e()),w=I(me,Ee,e()*.5);ze(n,d,f,x,t*(.19+.12*e()),t*(.11+.21*e()),w,o,10+Math.floor(e()*4),.23)}for(let i=0;i<3;i++){const f=l+i*M/3;ze(n,d,f,t*.48,t*.33,t*.025,I(me,Ee,.69),o,7,.21)}}function Et(n,o,a,t,e){const r=T(o,a,.012),s=5+Math.floor(e()*3),l=e()*M;for(let p=0;p<s;p++){const m=l+M*p/s+.27*e(),u=t*(.78+.34*e());ze(n,r,m,u,u*(.45+.14*e()),u*.029,I(Se,Ee,.13+.4*e()),o,5+Math.floor(e()*3),.24)}}function zt(n,o,a,t,e){const r=T(o,a),s=5+Math.floor(e()*2),l=e()*M,p=y(r,[0,t*.26,0]);W(n,[r,p],[.032*t,.024*t],[.307,.401,.156],2,o);for(let m=0;m<s;m++){const u=l+m*M/s+e()*.23,h=k(u),d=k(u+Math.PI/2),v=t*(.48+e()*.29),i=I([.078,.339,.181],[.441,.635,.236],e()*.8),f=[];for(let x=0;x<=9;x++){const w=x/9,C=.145*t*Math.sin(Math.PI*w)**.72,_=y(p,y(g(h,v*w),[0,t*(.79*w-.65*w*w),0])),E=b=>y(_,y(g(d,C*b),[0,-C*(.26+.11*Math.cos(w*26+b)),0]));if(f.push([E(-1),_,E(1)]),!!x)for(let b=0;b<2;b++){const N=f[x-1],S=f[x],z=L(i,b?.91:1.14);if(x===4+m%3&&b===m%2){n.face([N[b],N[b+1],S[b+(b===0?1:0)]],z,3,o);continue}n.face([N[b],N[b+1],S[b+1],S[b]],z,3,o,[[b*.5,(x-1)/9],[(b+1)*.5,(x-1)/9],[(b+1)*.5,w],[b*.5,w]])}}}}function Ne(n,o,a,t,e,r,s=0){const l=k(r),p=k(r+Math.PI/2),m=a*.3;for(let u=0;u<5;u++){const h=u*M/5,d=y(g(l,Math.cos(h)),g(p,Math.sin(h))),v=y(g(l,-Math.sin(h)),g(p,Math.cos(h))),i=y(o,g(d,.6*a)),f=y(i,g(v,a*.315)),x=y(i,g(v,-a*.315)),w=y(o,y(g(d,a),[0,m+s*d[0]+a*.34*Math.sin(r+h),0]));n.face([o,x,w,f],L(t,.92+.11*Math.cos(h+r)),4,e)}}function Pt(n,o,a,t,e,r){const s=[],p=[-.75,-.34,.22,.72,.95],m=[.29,.82,1,.72,.27],u=r()*M,h=Array.from({length:9},()=>.82+.3*r());for(let d=0;d<5;d++){const v=[];for(let i=0;i<9;i++){const f=u+i*M/9+.12*d,x=h[i]*m[d],w=Math.cos(f)*x,C=Math.sin(f)*x,_=p[d]+.1*Math.sin(f*3+d),E=[w*(1.1-.29*d),_*1.8,C*(1.1-.29*d)],b=Math.hypot(...E);v.push(n.vertex(y(o,[w*a,_*a*.66,C*a]),E.map(N=>N/b),L(t,.86+.08*d+.079*r()),4.3,e))}if(s.push(v),!!d)for(let i=0;i<9;i++){const f=(i+1)%9,x=s[d-1];n.index.push(x[i],x[f],v[i],v[i],x[f],v[f])}}}function St(n,o,a,t,e,r){const s=T(o,a),l=e()*M,p=k(l),m=y(s,y(g(p,.075*t),[0,.66*t,0]));W(n,[s,y(s,y(g(p,.095*t),[0,.33*t,0])),m],[.075*t,.057*t,.039*t],K,2,o),r.push({p:m,width:t*.71,t:o});const u=7;for(let h=0;h<u;h++){const d=h/(u-1),v=l+h*2.39996,i=(.62-.36*d)*t,f=I(s,m,.62+.36*d),x=k(v),w=y(f,y(g(x,i*.59),[0,.07*t,0])),C=y(f,y(g(x,i),[0,(.23+.15*d)*t,0]));W(n,[f,w,C],[.031*t,.022*t,.008*t],K,2,o,e,5);for(let _=0;_<4;_++){const E=v+(.85+.33*e())*(_%2?-1:1),b=(.13+.17*e())*t,N=I(w,C,.27+.52*e()),S=y(N,y(g(k(E),b),[0,.11*t,0]));W(n,[N,S],[.012*t,.004*t],K,2,o,e,4);for(let z=0;z<8;z++){const q=e()*M,V=(.035+.125*e())*t,F=y(S,[Math.cos(q)*V,(.015+.075*e())*t,Math.sin(q)*V]);Pt(n,F,(.051+.061*e())*t,I([.429,.118,.23],[.819,.347,.441],e()),o,e)}for(let z=0;z<19;z++){const q=e()*M,V=e()*.19,F=(.11+.13*e())*Math.sqrt(e())*t,ve=y(S,[Math.cos(q)*F,(V-.045)*t-.27*F,Math.sin(q)*F]);Ne(n,ve,t*(.043+.045*e()),Ge[Math.floor(e()*Ge.length)],o,e()*M,t*.024*(e()-.35))}for(let z=0;z<3;z++){const q=y(S,y(g(k(E+z),t*.14),[0,t*.07,0]));G(n,S,q,k(E+z+1.57),t*.022,Se,o)}}}}function Nt(n,o,a,t){const e=T(o,a,.012),r=.085+.15*t(),s=t()*M,l=5+Math.floor(t()*3);for(let p=0;p<l;p++){const m=s+p*2.41,u=r*(.47+.51*t()),h=I([.163,.324,.139],[.5,.613,.203],t()*.84);G(n,e,y(e,y(g(k(m),u),[0,u*(.43+.68*t()),0])),k(m+Math.PI/2),u*.14,h,o)}if(!(t()>.4))for(let p=0;p<2;p++){const m=y(e,[(t()-.5)*r,r*(.74+t()*.64),(t()-.5)*r]);W(n,[e,m],[.004,.002],[.255,.416,.151],2,o,t,3),Ne(n,m,.025+.032*t(),t()<.48?[.959,.539,.157]:[.993,.373,.283],o,t()*M,.01)}}function Tt(n,o){for(let a=0;a<325;a++){const t=P+o()*(A-P),e=o()<.84?1:-1,r=e*(D(t)+.016),s=T(t,r,-.04),l=.2+.68*o()**1.9,p=.031+.04*o(),m=[];for(let u=0;u<=7;u++){const h=u/7,d=ee(t+p*h*Math.sin(3.2*h+a),r+e*(.049+.028*Math.sin(h*8.2+a)),Ve(s,t)-l*h);if(m.push(d),u===0||o()>.75)continue;const v=k(t+(u%2?1.4:-1.46)),i=y(d,y(g(v,.035+.05*o()),[0,-.05-.04*o(),0]));G(n,d,i,k(t),.019,I(Se,me,.3+.26*o()),t)}W(n,m,m.map((u,h)=>.006*(1-h/9)),[.202,.284,.102],3,t,o,3)}}function Ve(n,o){return n[1]-ee(o,0)[1]}function At(n,o){const a=Pe(682921),t=(e,r)=>{const s=D(e)-(.16+.18*a());return Math.abs(r*s-X(e))<Fe(e)+.1?-r*s:r*s};for(let e=P+.38;e<A-.2;e+=1.13+.28*a()){const r=t(e,a()<.65?-1:1);_t(n,e,r,.66+.52*a(),a,o)}for(let e=P+.77;e<A-.2;e+=1.04+.61*a()){const r=t(e,a()<.43?-1:1);zt(n,e,r,.58+.49*a(),a)}for(const e of[-12.4,-9.05,-4.21,-1.81,2.39,6.81,10.23,13.11])e<P||e>A||St(n,e,t(e,e===2.39?1:-1),e===2.39?1.26:.68+.35*a(),a,o);for(let e=P+.1;e<A-.15;e+=.265+.12*a()){const r=a()<.51?-1:1,s=t(e,r);Et(n,e,s,.25+.23*a(),a)}for(let e=0;e<1020;e++){const r=P+a()*(A-P),s=(a()*2-1)*D(r);Math.abs(s-X(r))<Fe(r)+.082||Nt(n,r,s,a)}for(let e=0;e<165;e++){const r=P+a()*(A-P),s=t(r,a()<.6?1:-1),l=T(r,s),p=a()*M,m=.17+.17*a();for(let u=0;u<9;u++){const h=p+u*2.39996,d=m*(.53+.67*a()),v=k(h),i=y(l,y(g(v,d*.29),[0,d*.27,0])),f=y(l,y(g(v,d),[0,d*(.42+a()*.42),0])),x=I([.045,.222,.126],[.238,.467,.174],a());G(n,l,i,k(h+1.57),d*.061,L(x,.88),r),G(n,i,f,k(h+1.57),d*(.16+.062*a()),x,r)}}for(let e=P+.18;e<A-.1;e+=.92+.62*a()){const r=a()<.77?1:-1;for(let s=0;s<5;s++){const l=e+(a()-.5)*.15,p=r*(D(l)-.1-.18*a()),m=T(l,p),u=.12+.15*a(),h=k(a()*M),d=y(m,y(g(h,u*.26),[0,u,0]));W(n,[m,y(m,[0,u*.52,0]),d],[.007,.005,.002],L(me,.89),2,l,a,4);for(let v=0;v<5;v++){const i=v*M/5+s,f=k(i),x=.045+.046*a(),w=y(d,y(g(f,x),[0,x*(.3+.76*a()),0]));G(n,d,w,k(i+Math.PI/2),x*.34,v%2?[.92,.236,.166]:[.98,.43,.245],l,4)}Ne(n,d,.019,[.972,.686,.183],l,s,.003)}}for(let e=P+.08;e<A;e+=.27+.72*a()){const r=a()<.8?1:-1,s=.18+.29*a(),l=D(e);for(let p=0;p<7;p++){const m=e+(a()-.5)*.094,u=s*(.38+.9*a()),h=[];for(let d=0;d<=7;d++){const v=d/7,i=(p-3)*.014*v+.015*Math.sin(v*7+p),f=ee(m+i,r*(l+.036+.108*Math.sin(v*2.85)),Ve(T(m,r*l),m)-u*v+.03);if(h.push(f),d===0)continue;const x=m+(d%2?1.33:-1.33),w=k(x),C=y(f,y(g(w,.055+.054*a()),[0,-.045-.054*a(),0]));G(n,f,C,k(x+1.57),.027+.015*a(),I([.075,.256,.12],[.296,.458,.175],a()),e)}W(n,h,h.map((d,v)=>.007*(1-v/9)),[.132,.261,.111],3,e,a,3)}}Tt(n,a)}const Be=[-13.14,-11.3,-8.06,-6.18,-3.33,-1.05,.33,1.43,3.53,5.64,7.78,9.95,12.1,13.94];function Oe(n){const o=n-.036,a=T(n,D(n),.015),t=n-M,e=_e(n)+D(n),r=Math.min(D(t)-.06,Math.max(X(t),e-_e(t)-.07)),s=T(o-M,r,.024);return{lip:a,impact:s,landing:r}}function qt(n){for(const o of Be){const a=X(o),t=D(o),{lip:e,impact:r}=Oe(o),s=[];for(let l=0;l<=33;l++){const p=l<9?l/9:1+(l-9)/24,m=p<1,u=Math.max(0,p-1),h=(o===1.43?.075:.033)*(m?1+.35*Math.sin(p*Math.PI):.88-.23*u+.38*u**3);if(s.push(Array.from({length:14},(d,v)=>{const i=v/13,f=o+h*(2*i-1)+.04*Math.sin(Math.min(1,p)*3.1);let x;if(m)x=T(f,a+(t-a)*p,.021);else{const w=f-.036*u+.008*Math.sin(u*11+o)*(u+.2),C=_e(o)+t,_=Math.hypot(r[0],r[2]),E=C+(_-C)*u**1.4+.132*(1-Math.exp(-9*u))*(1-u),b=e[1]+(r[1]-e[1])*u+.013*Math.sin(i*18+p)*u;x=[Math.cos(w)*E,b,Math.sin(w)*E]}return n.vertex(x,m?[0,1,0]:[Math.cos(f),.18,Math.sin(f)],[1,1,1],6,o,i,p)})),l)for(let d=0;d<13;d++){const v=s[l-1][d],i=s[l][d],f=s[l][d+1],x=s[l-1][d+1];n.index.push(v,i,f,v,f,x)}}}}function jt(n){const o=Pe(502999);for(let a=0;a<1950;a++){const t=P+(A-P)*o(),e=X(t)+(o()-.5)*.4,r=ee(t,e,.045),s=o(),l=o()*M,p=[];for(let m=0;m<=11;m++){const u=m/11;if(p.push([-1,1].map(h=>n.vertex(r,[0,1,0],[h,s,e],7,t,l,u))),m){const[h,d]=p[m-1],[v,i]=p[m];n.index.push(h,v,i,h,i,d)}}}}function Lt(){const n=Pe(92585),o=[],a=[],t=[],e=[];function r(s,l,p,m){const u=n(),h=n()*M,d=o.length/3;for(const[v,i]of[[-1,-1],[1,-1],[1,1],[-1,1]])o.push(...s),t.push(v,i),a.push(l,u,h,p+m);e.push(d,d+1,d+2,d,d+2,d+3)}for(let s=0;s<7100;s++){const l=P+(A-P)*n(),p=X(l)+(n()-.5)*.42;r(ee(l,p,.115),l,s<5450?0:4,s<5450?.006+.015*n()**1.6:.075+.12*n())}for(let s=0;s<780;s++){const l=P+(A-P)*n(),p=(2*n()-1)*D(l);r(T(l,p,.15+n()*.85),l,1,.006+.01*n())}for(let s=0;s<1650;s++){const l=P+(A-P)*n(),p=(2*n()-1)*D(l)*1.74;r(T(l,p,.12+n()*1.2),l,2,.004+.005*n())}for(const s of Be){const{impact:l}=Oe(s);for(let p=0;p<81;p++)r(l,s,3,.006+.01*n())}return new Re({attributes:{position:{data:new Float32Array(o)},corner:{size:2,data:new Float32Array(t)},seed:{size:4,data:new Float32Array(a)}},index:new Uint32Array(e)})}const Te=`
float h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float field(vec2 p){vec2 q=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(q),h2(q+vec2(1.,0.)),f.x),mix(h2(q+vec2(0.,1.)),h2(q+vec2(1.,1.)),f.x),f.y);}
float front(float t){return atan(sin(.54*t-.88-uCycle.x),cos(.54*t-.88-uCycle.x));}
float burn(float d){return smoothstep(-1.19,-.64,d)*(1.-smoothstep(.025,.16+uCycle.w*.11,d));}
`,It=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 uCycle,uWeather;
out vec3 vP,vN,vPaint;out vec4 vSpec;out float vDepth;
${Te}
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
}`,Dt=`
in vec3 vP,vN,vPaint;in vec4 vSpec;in float vDepth;
uniform vec4 uCycle,uWeather;uniform vec3 cameraPosition;out vec4 outColor;
${Te}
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
}`,Wt=`
in vec3 position;in vec2 corner;in vec4 seed;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform vec4 uCycle,uWeather;out vec2 vUv;out float vEnergy,vType,vTint;
${Te}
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
}`,Ut=`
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
}`,Ft=`
in vec3 position;out vec2 vPlane;
void main(){vPlane=position.xy;gl_Position=vec4(position.xy,.99998,1.);}
`,Gt=`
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
}`;function Rt(){const n=new Ie,o=[],a={value:[0,0,.72,.2]},t={value:[.36,0,0,0]},e={value:[1.6,0,0,0]},r={uCycle:a,uWeather:t},s=ge({vertex:It,fragment:Dt,uniforms:r,cull:"none"});function l(i,f,x){const w=new Ie(f,x);w.name=i,w.cull=!1,n.add(w),o.push(f)}l("Hazy ridges behind the caldera",new Re({attributes:{position:{data:[-1,-1,0,3,-1,0,-1,3,0]}}}),ge({vertex:Ft,fragment:Gt,uniforms:{uSky:e},cull:"none",depthWrite:!1}));const p=new Me,m=new Me,u=new Me,h=[];At(u,h),kt(p,m),Mt(p,h),l("Mossy banks and a break of columnar basalt",p.geometry(),s),qt(m),jt(m),l("A spiral riverbed, a wave of lava and overflow spillways",m.geometry(),s),l("A fern grove, palms and flowering trees",u.geometry(),s),l("Lava spray, embers and pollen drifting in the air",Lt(),ge({vertex:Wt,fragment:Ut,uniforms:r,cull:"none",blend:"alpha",depthWrite:!1}));const d={fov:31.8,near:.12,far:45,position:[.4,3.6,10.16],lookAt:[0,.2,0]};function v(i={},f=0,x=1.62,w){const C=i.phase??0,_=(i.orbit??0)+.035,E=i.zoom??.52;if(a.value=[C,f,i.heat??.72,i.eruption??.2],t.value=[i.rain??.36,i.season??0,0,0],e.value=[x,_,0,0],!w)return;const b=Math.max(1,1.04/Math.max(.38,x)),N=(11.8-E*3.5)*b,S=.2+.61*Math.sin(C+.1),z=S+N*(.366+.036*Math.cos(_)+(i.tilt??0)*.37);w.place([N*Math.sin(_),z,N*Math.cos(_)],[0,S,0])}return{root:n,camera:d,lighting:{background:"#152b30"},lens:{exposure:1,bloom:.21,threshold:.97,levels:4},update:v,dispose(){for(const i of o)i.dispose()}}}const Q=2*Math.PI,Vt=n=>Math.min(1,Math.max(0,n)),Z=[{name:"Garden",heat:.64,rain:.28},{name:"Monsoon",heat:.33,rain:.95},{name:"Red ember",heat:.97,rain:.07}];function Bt(){return{time:0,phase:0,heat:Z[0].heat,rain:Z[0].rain,eruption:0,pulseAge:-1,orbit:0,tilt:0,zoom:.46,season:0,rotating:!0,paused:!1}}function Ot(n,o){if(n.paused||o<=0||!Number.isFinite(o))return n;const a=Math.min(o,.1);let t=n.pulseAge<0?-1:n.pulseAge+a;t>=8&&(t=-1);const e=t<0?0:Math.min(1,.12+t*2.2)*Math.exp(-Math.max(0,t-1.7)*.61);return{...n,time:n.time+a,pulseAge:t,eruption:e,phase:(n.phase+a*(.17+.24*n.heat+.55*e)*(1-.33*n.rain))%Q,orbit:n.rotating?(n.orbit+a*.054)%Q:n.orbit}}function Ht(n,o,a){if(o==="climate"&&Number.isInteger(a)&&Z[a]){const t=Z[a];return{...n,season:a,heat:t.heat,rain:t.rain}}return o==="erupt"?{...n,paused:!1,pulseAge:0,eruption:.12}:o==="rotate"?{...n,rotating:!n.rotating}:o==="pause"?{...n,paused:!n.paused}:o==="resetView"?{...n,zoom:.46,orbit:0,tilt:0,rotating:!0}:Number.isFinite(a)?o==="tilt"?{...n,tilt:Math.max(-1,Math.min(1,a))}:o==="orbit"?{...n,orbit:(a%Q+Q)%Q,rotating:!1}:["heat","rain","zoom"].includes(o)?{...n,[o]:Vt(a)}:n:n}function ao({children:n}={}){return pt(()=>{const o=We(Bt()),a=We(!1),t=Ct("caldera");let e=null,r=null,s=null;function l(){t.wake(),t.sync(o.get(),Ue.peek()||document.hidden||!!ke.peek())}function p(c){const j=document.hidden||!!ke.peek();j||o.set(Ot(o.get(),c)),t.sync(o.get(),j||Ue.peek())}function m(c){c.button!==0||!c.isPrimary||e||(c.currentTarget.setPointerCapture(c.pointerId),e={id:c.pointerId,x:c.clientX,y:c.clientY,orbit:o.get().orbit,tilt:o.get().tilt,width:c.currentTarget.clientWidth,height:c.currentTarget.clientHeight})}function u(c){if(e?.id!==c.pointerId)return;const j=c.clientX-e.x;Math.abs(j)>2&&v("orbit",e.orbit-j/e.width*4.3);const de=c.clientY-e.y;Math.abs(de)>2&&v("tilt",e.tilt+de/e.height*2.4)}function h(c){e?.id===c.pointerId&&(e=null)}function d(c){if(c.key==="Escape"&&a.get()){a.set(!1);return}ke.peek()||!c.target.closest(".field-input")||((c.key==="ArrowLeft"||c.key==="ArrowRight")&&(c.preventDefault(),v("orbit",o.get().orbit+(c.key==="ArrowRight"?.11:-.11))),(c.key==="ArrowUp"||c.key==="ArrowDown")&&(c.preventDefault(),v("tilt",o.get().tilt+(c.key==="ArrowUp"?.1:-.1))),c.code==="Space"&&(c.preventDefault(),c.repeat||v("pause")),c.key==="Enter"&&!c.repeat&&(c.preventDefault(),v("erupt")))}function v(c,j){o.set(Ht(o.get(),c,j)),c==="erupt"?t.burst():t.wake()}const i=gt({builder:Rt,picture:o,clock:ue(()=>o.get().time),label:"Lava, waterfalls and plants on a spiral basalt garden"}),f=document.createElement("div");f.className="field-input",f.setAttribute("tabindex","0"),f.setAttribute("role","group"),f.setAttribute("aria-label","Turn the garden. Arrow keys turn it, Enter starts an eruption, Space pauses."),f.addEventListener("pointerdown",c=>{m(c)}),f.addEventListener("pointermove",c=>{u(c)}),f.addEventListener("pointerup",c=>{h(c)}),f.addEventListener("pointercancel",c=>{h(c)}),f.addEventListener("lostpointercapture",c=>{h(c)});const x=document.createElement("i"),w=H(()=>o.get().paused?"Paused":o.get().pulseAge>=0?"Eruption":"Lava flowing"),C=document.createElement("span");C.className="field-stamp",C.setAttribute("role","status"),C.appendChild(x),C.appendChild(w);const _=H(()=>o.get().paused?"▶":"Ⅱ"),E=document.createElement("span");E.setAttribute("aria-hidden","true"),E.appendChild(_);const b=document.createElement("button");b.className="field-icon",R(()=>{$(b,"aria-label",o.get().paused?"Resume":"Pause")}),R(()=>{$(b,"title",o.get().paused?"Resume":"Pause")}),b.addEventListener("click",c=>{v("pause")}),b.appendChild(E);const N=document.createElement("span");N.className="ico expand";const S=document.createElement("button");S.className="field-icon",R(()=>{$(S,"aria-label",a.get()?"Show the controls":"Enlarge the scene")}),R(()=>{$(S,"title",a.get()?"Show the controls":"Enlarge the scene")}),S.addEventListener("click",c=>{a.set(!a.get())}),S.appendChild(N);const z=document.createElement("div");z.className="field-view-tools",z.appendChild(b),z.appendChild(S);const q=document.createElement("div");q.className="field-top",q.appendChild(C),q.appendChild(z);const V=document.createTextNode("Drag to walk round the garden"),F=document.createElement("span");F.className="hint",F.appendChild(V);const ve=H(()=>String(Math.floor(o.get().time/60)).padStart(2,"0")),He=document.createTextNode(":"),$e=H(()=>String(Math.floor(o.get().time)%60).padStart(2,"0")),Y=document.createElement("span");Y.className="field-clock",Y.appendChild(ve),Y.appendChild(He),Y.appendChild($e);const te=document.createElement("div");te.className="field-caption",te.appendChild(F),te.appendChild(Y);const B=document.createElement("div");B.className="field-view",B.appendChild(i),B.appendChild(f),B.appendChild(q),B.appendChild(te);const Xe=document.createTextNode("Volcanic diorama"),he=document.createElement("div");he.className="field-kicker",he.appendChild(Xe);const Ye=document.createTextNode("Ember "),Je=document.createElement("br"),Ke=document.createTextNode("Garden"),Ae=document.createElement("em");Ae.appendChild(Ke);const oe=document.createElement("h1");oe.appendChild(Ye),oe.appendChild(Je),oe.appendChild(Ae);const Qe=document.createTextNode("Wake the lava, call the rain. Follow water and fire round to the far side of the spiral."),qe=document.createElement("p");qe.appendChild(Qe);const ne=document.createElement("header");ne.appendChild(he),ne.appendChild(oe),ne.appendChild(qe);const Ze=document.createTextNode("Climate"),je=document.createElement("h2");je.appendChild(Ze);const et=ft(()=>Z,null,(c,j)=>{const de=H(()=>c.get().name),pe=document.createElement("button");return R(()=>{$(pe,"aria-pressed",o.get().season===j.get()?"true":"false")}),pe.addEventListener("click",$t=>{v("climate",j.get())}),pe.appendChild(de),xt(pe)}),ye=document.createElement("div");ye.className="field-segment",ye.appendChild(et);const ae=document.createElement("div");ae.className="field-section wide",ae.appendChild(je),ae.appendChild(ye);const tt=Ce({name:"Heat of the flow",amount:ue(()=>o.get().heat),change:c=>v("heat",c)}),ot=Ce({name:"Rain",amount:ue(()=>o.get().rain),change:c=>v("rain",c)}),nt=document.createTextNode("Start an eruption "),at=document.createTextNode("↗"),xe=document.createElement("span");xe.setAttribute("aria-hidden","true"),xe.appendChild(at);const J=document.createElement("button");J.className="field-main",J.addEventListener("click",c=>{v("erupt")}),J.appendChild(nt),J.appendChild(xe);const we=document.createElement("div");we.className="field-section wide",we.appendChild(J);const it=Ce({name:"Closeness",amount:ue(()=>o.get().zoom),change:c=>v("zoom",c)}),ct=document.createTextNode("Turn by itself"),ie=document.createElement("button");R(()=>{$(ie,"aria-pressed",o.get().rotating?"true":"false")}),ie.addEventListener("click",c=>{v("rotate")}),ie.appendChild(ct);const st=document.createTextNode("First view"),be=document.createElement("button");be.addEventListener("click",c=>{v("resetView")}),be.appendChild(st);const ce=document.createElement("div");ce.className="field-buttons",ce.appendChild(ie),ce.appendChild(be);const se=document.createElement("div");se.className="field-section wide",se.appendChild(it),se.appendChild(ce);const lt=document.createTextNode("Where the lava front is"),Le=document.createElement("span");Le.appendChild(lt);const rt=H(()=>String(Math.round(o.get().phase*180/Math.PI)%360).padStart(3,"0")),dt=document.createTextNode("°"),le=document.createElement("output");le.className="field-number",le.appendChild(rt),le.appendChild(dt);const re=document.createElement("div");re.className="field-read",re.appendChild(Le),re.appendChild(le);const U=document.createElement("aside");U.className="field-controls",U.setAttribute("aria-label","Garden controls"),U.appendChild(ne),U.appendChild(ae),U.appendChild(tt),U.appendChild(ot),U.appendChild(we),U.appendChild(se),U.appendChild(re);const O=document.createElement("article");return R(()=>ut(O,"field-work caldera"+(a.get()?" immersed":""))),O.setAttribute("data-world","caldera"),O.appendChild(B),O.appendChild(U),mt(()=>{s=bt(document.querySelector(".caldera .field-input"),()=>o.get().zoom,c=>v("zoom",c),()=>{e=null}),r=wt(p),window.addEventListener("keydown",d),window.addEventListener("clarity-sound",l),document.addEventListener("visibilitychange",l)}),vt(()=>{s?.(),r?.(),t.dispose(),window.removeEventListener("keydown",d),window.removeEventListener("clarity-sound",l),document.removeEventListener("visibilitychange",l)}),O.__clarity_ai__={component:"Experience",readable:{garden:()=>{const c=De(o.get());return fe({type:"read",component:"Experience",field:"garden",value:c}),c}},snapshot:()=>{const c={garden:De(o.get())};return fe({type:"snapshot",component:"Experience",value:c}),c},read(c){if(Object.prototype.hasOwnProperty.call(this.readable,c))return this.readable[c]();yt("Experience",c,"read")},actionable:{change:(...c)=>(fe({type:"act",component:"Experience",action:"change",args:c}),ht(()=>v(...c)))},act(c,...j){if(Object.prototype.hasOwnProperty.call(this.actionable,c))return this.actionable[c](...j);throw fe({type:"unknown_action",component:"Experience",action:c}),new Error("[Clarity AI] Unknown action '"+c+"' on Experience. Declared: change")},params:{change:["id","value"]},batch(c){return c(this)},forbidden:[]},O},"Experience")}export{ao as Experience,ao as default};
