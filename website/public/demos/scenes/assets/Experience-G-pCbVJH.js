import{N as Q,r as be,G as Ge,T as Ot,t as Ia,a as qa,s as Re,g as U,e as W,c as jt,b as X,d as xo,f as yo,u as go,v as wo,i as ja,j as Wa,l as ye,x as Wt,m as Da,y as vt,z as Ue,h as xt,A as Va}from"./Scene-DoSXU_Wf.js";import{S as Ra}from"./Space-rUtInjue.js";import{S as Ua,a as Ba,p as Ha}from"./studies-z9FJigGx.js";import{m as Mo,s as Ya}from"./exhibits-CBQ6lAdf.js";import{b as I,r as _o,t as A,a as K,w as $a,c as Ga,i as Pe,I as kt,d as No,e as Ke,f as Yt,g as $t,h as Ka,p as F,j as Ct,l as Za,k as Eo,m as Oa}from"./terrainMesh-DGngCGD1.js";import{T as Y,B as So,b as ce,u as Xa,r as Ja}from"./land-D1LXvfpu.js";import{a as Ye,r as Xt}from"./audio-C4-km5kM.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";const V=[.142,.083,.047],B=[.3,.18,.085],yt=[.72,.66,.46],Se=[.102,.134,.143],ne=[.32,.3,.26],Gt=[.51,.285,.092],Kt=[2.9,1.43,.38];function O(e,t,a,o,n=V){K(e,[t,a],[o,o*.96],n,5,5)}function ge(e,t,a,o,n,i,c=0){const d=(m,r,p)=>[t+m*Math.cos(c)-p*Math.sin(c),a+r,o+m*Math.sin(c)+p*Math.cos(c)],s=(m,r,p,v,h,x,u,f)=>I(e,d(m,r,p),[v,h,x],u,f,c);s(0,0,0,n+.15,i+.15,.07,V,5),s(0,0,.044,n,i,.027,Kt,7);for(const m of[-n*.5,n*.5])s(m,0,.076,.052,i+.1,.056,B,5);for(const m of[-i*.5,0,i*.5])s(0,m,.082,n+.1,.044,.058,V,5);s(0,0,.084,.042,i,.057,V,5),s(0,-i*.5-.087,.042,n+.28,.088,.21,B,5)}function Qa(e,t,a,o,n,i,c,d){const s=a+c;for(const m of[-1,1]){const r=(v,h,x=0)=>[t+v,s-c*h+x,o+m*h*i/2],p=[0,i/2/Math.hypot(i/2,c),m*c/Math.hypot(i/2,c)];e.face([r(-n/2,0),r(n/2,0),r(n/2,1),r(-n/2,1)],Se,6,.9,null,p);for(let v=0;v<9;v++){const h=v/9,x=(v+1)/9,u=.33;for(let f=-n*.5-v%2*u*.5;f<n*.5;f+=u){const w=Math.max(-n*.5,f),y=Math.min(n*.5,f+u-.012);if(y<=w)continue;const M=A(Se,.79+.36*d());e.face([r(w,h,.012),r(y,h,.012),r(y,x,.04+.018*d()),r(w,x,.039)],M,6,.8,null,p)}}O(e,r(-n*.5,1,-.017),r(n*.5,1,-.017),.071,V);for(const v of[-n*.5,n*.5])O(e,r(v,0,.03),r(v,1,.022),.075,B)}O(e,[t-n*.5-.05,s+.036,o],[t+n*.5+.05,s+.036,o],.074,Se)}function en(e,t,a){const o=t.x-2.85,n=t.z+.3,i=13.08,c=3.42,d=2.38,s=2.07;I(e,[o,i-.43,n],[c+.17,1.06,d+.14],ne,0);for(const g of[-1,1])for(let z=0;z<9;z++){const C=o-c*.5+(z+.5)*c/9;_o(e,[C,i-.15,n+g*d*.5],[.22,.22,.14],A(ne,.65+.45*a()),a)}I(e,[o,i+s/2,n],[c,s,d],yt,6);for(const g of[-1,1]){const z=o+g*c/2,C=n+g*d/2;e.face([[z,i+s,n-d/2],[z,i+s,n+d/2],[z,i+s+1.27,n]],yt,6,.8,null,[g,0,0]);for(const N of[n-d/2,n+d/2])I(e,[z,i+s*.5,N],[.12,s+.1,.12],V,5);I(e,[o,i+.14,C],[c+.08,.16,.09],B),I(e,[o,i+s-.06,C],[c+.14,.14,.13],V),I(e,[z,i+s*.99,n],[.09,.13,d+.1],V),I(e,[z,i+s+.56,n],[.09,1.05,.085],B);for(const N of[-1,1])O(e,[z,i+s,n+N*d*.44],[z,i+s+.82,n+N*.22],.048,B)}Qa(e,o,i+s,n,c+.6,d+.6,1.37,a);const m=n+d*.5+.035,r=o+.39;I(e,[r,i+.76,m+.02],[.77,1.57,.11],V);for(let g=0;g<4;g++)I(e,[r+(g-1.5)*.15,i+.68,m+.084],[.145,1.29,.055],A(B,.8+.15*(g%2)),5);ge(e,r,i+1.42,m+.068,.55,.24),I(e,[r+.218,i+.79,m+.13],[.082,.082,.066],Gt,6),ge(e,o-1.02,i+1.19,m,.67,.83),ge(e,o+1.3,i+1.22,m,.38,.69),ge(e,o+c/2+.037,i+1.08,n,.79,.8,-Math.PI/2),ge(e,o-c/2-.037,i+1.09,n,.59,.82,Math.PI/2),ge(e,o-.72,i+1.1,n-d*.5-.043,.77,.79,Math.PI);for(const g of[-.5,.92])I(e,[o+g,i+s*.53,m-.006],[.07,s-.12,.074],B);for(let g=0;g<3;g++)I(e,[r,i-.414+g*.107,m+.55-g*.14],[.99,.21,.62-g*.07],A(ne,.89+.06*g),0);const p=o-.58,v=n+d*.43,h=i+s+.046,x=n-.07,u=1,f=.54;I(e,[p,h+.235,(v+x)*.5],[u,.49,v-x],yt,6),e.face([[p-u*.5,h+.46,v],[p+u*.5,h+.46,v],[p,h+.46+f,v]],yt,6,.7,null,[0,0,1]),ge(e,p,h+.3,v+.026,.58,.45);for(const g of[-1,1]){const z=p+g*.65,C=h+1.06,N=v+.12;e.face([[p,C,N],[z,h+.42,N],[z,h+.42,x],[p,C,x]],Se,6,.7,null,[g*.6,.8,0]),O(e,[p,C,N],[z,h+.42,N],.057,B)}const w=[o+.94,i+s+1.12,n-.24];I(e,w,[.43,1.55,.45],[.31,.185,.124],6);for(let g=0;g<7;g++)I(e,[w[0],w[1]-.63+g*.207,w[2]],[.445,.025,.465],ne,6);I(e,[w[0],w[1]+.8,w[2]],[.56,.14,.54],Se,6);for(let g=0;g<3;g++)for(let z=0;z<5-g;z++){const C=n-.63+z*.215+g*.104,N=i+.13+g*.19,q=o-c*.5-.38,T=q+.57+.13*a();K(e,[[q,N,C],[T,N,C]],[.11,.114],A(V,.72+.45*a()),3,8);const L=Array.from({length:8},(pe,ae)=>[q-.002,N+.1*Math.cos(Y*ae/8),C+.1*Math.sin(Y*ae/8)]);e.face(L,B,5,.8,null,[-1,0,0])}const y=[r+.55,i+1.6,m+.24];I(e,y,[.14,.2,.13],Kt,7);for(const g of[-1,1])I(e,[y[0],y[1]+g*.12,y[2]],[.22,.057,.22],V);const M=o-1.35,b=n-.47,k=i+s+.8,_=k+1.36;K(e,[[M,k,b],[M,_-.55,b]],[.31,.27],Se,6,8),K(e,[[M,_-.56,b],[M,_-.075,b]],[.31,.31],Kt,7,8);for(let g=0;g<8;g++){const z=Y*g/8,C=M+.312*Math.cos(z),N=b+.312*Math.sin(z);O(e,[C,_-.55,N],[C,_-.075,N],.034,V)}K(e,[[M,_-.12,b],[M,_-.056,b],[M,_+.28,b],[M,_+.48,b]],[.42,.43,.055,.023],Gt,6,8);for(let g=0;g<9;g++){const z=o-1.5+g*.14,C=n+d*.5+.56;K(e,[[z,i-.06,C],[z+.015,i+.36,C]],[.057,.05],B,5,6)}O(e,[o-1.62,i+.24,n+d*.5+.58],[o-.32,i+.24,n+d*.5+.58],.038,V)}function tn(e,t,a){const o=$a.find(s=>s.island===t),n=Ga(o,.665),i=3.65,c=1.15,d=(s,m,r)=>[n[0]-o.dz*s+o.dx*m,n[1]+.37+r+.41*(1-(2*s/i)**2),n[2]+o.dx*s+o.dz*m];for(const s of[-c*.5,c*.5]){const m=[];for(let r=0;r<=6;r++){const p=(r/6-.5)*i,v=d(p,s,0),h=d(p,s,.67);r%2===0&&(O(e,v,h,.052,B),r>0&&m.push(d(p-i/12,s,.51)),m.push(h)),r<6&&O(e,d(p,s,-.13),d(p+i/6,s,-.13),.092,V)}K(e,m,m.map(()=>.022),[.44,.336,.171],5,5)}for(let s=0;s<18;s++){const m=((s+.5)/18-.5)*i,r=i/36-.008,p=d(m-r,-c*.5,0),v=d(m+r,-c*.5,0),h=d(m-r,c*.5,0),x=d(m+r,c*.5,0);e.face([p,h,x,v],A(B,.8+.3*a()),5,.7,null,[0,1,0])}for(const s of[-1,1]){const m=d(s*i*.53,0,-.08);I(e,m,[.78,.36,1.4],ne,0,Math.atan2(o.dx,-o.dz));for(let r=0;r<4;r++){const p=d(s*(i*.57+.2*r),0,-.15-.11*r);_o(e,p,[.58,.19,.37],ne,a)}}}function on(e,t,a,o){const n=t.x,i=t.z,c=Pe(t,n,i)+.22,d=c+2.48,s=1.88,m=2.57;for(const x of[-1,1]){const u=n+x*(s+m)*.5;for(let f=0;f<7;f++){const w=f===0?1.2:f===6?.98:.79+f%2*.08;I(e,[u+.035*(a()-.5),c-.16+(f+.5)*.367,i],[w,.356,f%2?.94:1.1],A(ne,.66+.32*a()),0,(a()-.5)*.022)}I(e,[u,d-.07,i],[1.1,.21,1.22],A(ne,.82),0)}const r=15;for(let x=0;x<r;x++){const u=Math.PI*x/r+.0025,f=Math.PI*(x+1)/r-.0025,w=x===(r-1)/2,y=s-(w?.083:0),M=m+(w?.19:0),b=w?.65:.55,k=(g,z,C)=>[n+z*Math.cos(g),d+z*Math.sin(g),i+C*b],_=A(ne,.75+.42*a());for(const g of[-1,1])e.face([k(u,y,g),k(u,M,g),k(f,M,g),k(f,y,g)],_,0,.87,null,[0,0,g]);e.face([k(u,M,-1),k(f,M,-1),k(f,M,1),k(u,M,1)],_,0,1,null,[Math.cos((u+f)*.5),Math.sin((u+f)*.5),0]),e.face([k(f,y,-1),k(u,y,-1),k(u,y,1),k(f,y,1)],A(_,.73),0,.71,null,[-Math.cos((u+f)*.5),-Math.sin((u+f)*.5),0]);for(const g of[u,f])e.face([k(g,y,-1),k(g,M,-1),k(g,M,1),k(g,y,1)],A(_,.86),0,.78)}const p=[n,d+m+.86,i+.16];O(e,[n,d+m,i],p,.086,V);const v=new So;for(let x=0;x<6;x++){const u=Y*x/6,f=(y,M,b)=>[y*Math.cos(u)-M*Math.sin(u),y*Math.sin(u)+M*Math.cos(u),b];O(v,[0,0,.015],f(.92,0,.02),.025,Gt);const w=[f(.33,0,0),f(.86,0,.02),f(.93,.28,.13),f(.39,.17,.095)];v.face(w,x%2?[.69,.42,.14]:[.59,.33,.1],8,.8),O(v,w[1],w[2],.021,B)}const h=new Q(v.geometry(),o);return h.position=p,h.name="Wind Gate · brass wind rose",{node:h,update:x=>{h.rotation=[0,0,(x.time||0)*(.44+.75*(x.wind??.44))]}}}function an(e,t,a,o){return t.id==="beacon"&&en(e,t,a),t.id==="split"&&tn(e,t,a),t.id==="gate"?on(e,t,a,o):null}const Be=e=>Number(e).toFixed(3),nn=kt.filter(e=>e.hero).map(e=>{const t=No(e).filter(([a,o])=>!Ke(e,e.x+a,e.z+o)).map(([a,o,n])=>{const i=e.x+a,c=e.z+o,d=Pe(e,i,c);return`trans*=treeShadow(wp,L,vec3(${[i,d,c].map(Be).join(",")}),${Be(n)},holes);`}).join(`
`);return`if(distance(wp.xz,vec2(${Be(e.x)},${Be(e.z)}))<${Be(e.r*1.16)}){${t}}`}).join("else "),Jt=`
uniform vec4 uIsles;
float thash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float soilNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(thash(i),thash(i+vec3(1,0,0)),f.x),mix(thash(i+vec3(0,1,0)),thash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(thash(i+vec3(0,0,1)),thash(i+vec3(1,0,1)),f.x),mix(thash(i+vec3(0,1,1)),thash(i+1.),f.x),f.y),f.z);
}
vec3 solar(){
 float noon=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 return normalize(mix(vec3(-.41,.19,-.89),vec3(-.45,.65,-.68),noon));
}
vec3 sunTint(){
 float noon=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 return mix(mix(vec3(1.34,.84,.41),vec3(1.38,.63,.51),smoothstep(1.1,2.,uIsles.y)),vec3(1.13,1.15,1.08),noon);
}
float ellipsoidRay(vec3 pos,vec3 direction,vec3 center,vec3 radii){
 vec3 p=(pos-center)/radii,ray=direction/radii;
 float t=max(0.,-dot(p,ray)/dot(ray,ray)),d=dot(p+ray*t,p+ray*t);
 return 1.-smoothstep(.22,1.10,d);
}
float treeShadow(vec3 p,vec3 L,vec3 foot,float h,float holes){
 float crown=ellipsoidRay(p,L,foot+vec3(.18,h*.70,.025),vec3(h*.24,h*.31,h*.205));
 float trunk=ellipsoidRay(p,L,foot+vec3(.065,h*.24,.036),vec3(h*.017,h*.33,h*.021));
 return 1.-max(.69*trunk,crown*(.49+.47*holes));
}
float terrainShade(vec3 wp,vec3 L,bool withBuilding){
 if(wp.y<9.||wp.y>31.)return 1.;
 float holes=smoothstep(.34,.70,soilNoise(vec3(wp.xz*3.87+.018*uIsles.x,2.3))*.61+soilNoise(vec3(wp.xz*10.1,3.4))*.39);
 float trans=1.;${nn}
 if(withBuilding&&distance(wp.xz,vec2(-2.85,.30))<20.){
  vec3 q0=(vec3(-4.59,12.62,-.90)-wp)/L,q1=(vec3(-1.12,15.26,1.49)-wp)/L;
  vec3 lo=min(q0,q1),hi=max(q0,q1);float nearT=max(.02,max(lo.x,max(lo.y,lo.z))),farT=min(hi.x,min(hi.y,hi.z));
  float roof=ellipsoidRay(wp,L,vec3(-2.85,15.35,.30),vec3(1.8,1.13,.83));
  trans*=1.-.84*max(smoothstep(-.15,.23,farT-nearT),roof);
 }
 return trans;
}
vec3 airPerspective(vec3 c,float d){
 float day=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 vec3 haze=mix(mix(vec3(.56,.46,.41),vec3(.58,.39,.45),smoothstep(1.1,2.,uIsles.y)),vec3(.39,.58,.72),day);
 float amount=clamp(1.-exp(-max(0.,d-29.)*(.0047-day*.0011)),0.,.81);
 float below=1.-smoothstep(-2.,6.,cameraPosition.y);
 vec3 cloud=mix(mix(vec3(.42,.31,.29),vec3(.47,.26,.29),smoothstep(1.,2.,uIsles.y)),vec3(.40,.49,.61),day);
 return mix(mix(c,haze,amount),cloud,below*clamp(1.-exp(-max(0.,d-3.)*.048),0.,.82));
}`,Po=`
vec3 creekWater(vec2 uv,vec3 P,vec3 N,vec3 V){
  vec3 sun=sunTint(),L=solar();float stream=uv.y*19.;
  float velocity=.66+.48*smoothstep(.68,1.,uv.y);
  float f=soilNoise(vec3(uv.x*6.,stream*.63-uIsles.x*.43*velocity,1.7));
  float filament=soilNoise(vec3(uv.x*33.+2.8*f,stream*.74-uIsles.x*.78*velocity,6.3));
  float ripple=sin(stream*4.2+f*12.+filament*2.3-uIsles.x*2.0),fres=pow(1.-abs(dot(N,V)),3.0);
  float foam=smoothstep(.74,.97,filament+.10*f)*(.43+.57*smoothstep(.27,.95,abs(uv.x*2.-1.)));
  vec3 c=mix(vec3(.008,.038,.034),vec3(.068,.142,.125),.29+.37*f+.27*fres);
  c+=sun*(.039+.13*fres)*smoothstep(.50,1.,ripple)*smoothstep(.51,.78,f);
  vec2 reflection=reflect(-V,normalize(N+vec3(.068*(filament-.5),0.,.065*(f-.5)))).xz;
  float skyGlint=.5+.5*dot(reflection,normalize(L.xz));
  vec3 skyReflection=mix(vec3(.098,.13,.156),sun*.335,pow(skyGlint,6.));
  c=mix(c,skyReflection,.06+.26*fres);
  float pebbles=soilNoise(P*vec3(9.,2.,12.));
  c=mix(c,vec3(.11,.122,.068)*(.53+.59*pebbles),smoothstep(.67,.99,abs(uv.x*2.-1.))*.51);
  c+=vec3(.31,.34,.30)*foam;
 return c;
}`,sn=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 uIsles;
out vec3 vP,vN,vPaint;out vec4 vSpec;
void main(){
 vec3 p=position;float k=spec.x;
 if(k>3.5&&k<4.9){float w=(.15+.85*uIsles.z)*spec.a;p.x+=w*(.065*sin(1.44*uIsles.x+.42*p.z)+.036*sin(2.23*uIsles.x+p.y));p.z+=w*.028*cos(1.39*uIsles.x+.71*p.x);}
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vPaint=paint;vSpec=spec;
 gl_Position=projectionMatrix*viewMatrix*w;
}`,rn=`
in vec3 vP,vN,vPaint;in vec4 vSpec;uniform vec3 cameraPosition;out vec4 pixel;
${Jt}
${Po}
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=solar(),sun=sunTint();
 float k=vSpec.x,day=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 float nL=max(0.,dot(N,L)),hemi=.44+.56*max(0.,N.y);
 vec3 amb=mix(vec3(.27,.29,.34),vec3(.39,.46,.56),day)*(.69+.46*hemi);
 vec3 c=vPaint;
 if(k<.5){
  float mast=soilNoise(vP*.46),flake=soilNoise(vP*2.4+2.9*mast),grain=soilNoise(vP*14.1+2.7*flake);
  vec3 p=vP+vec3(mast*1.48,flake*.175,mast*.66);
  float a=sin(dot(p,vec3(.61,2.63,-.45))+1.5*mast+.57*sin(vP.x*1.14+vP.z*.48));
  float stratum=smoothstep(-.43,.51,a),seam=(1.-smoothstep(.017,.105,abs(a+.33)))*smoothstep(.31,.77,flake);
  float fracture=soilNoise(vec3(vP.x*1.92+vP.y*.38,vP.y*.29,vP.z*1.52-vP.y*.32));
  float joint=exp(-73.*abs(fracture-.457))*smoothstep(.37,.72,mast);
  c=mix(c*vec3(.613,.651,.69),c*vec3(1.32,1.16,1.08),.18+.50*mast+.29*stratum);
  c*=.72+.42*flake+.14*grain-.30*seam-.30*joint;
  c+=vec3(.10,.080,.063)*exp(-53.*abs(fracture-.48))*smoothstep(.37,.7,mast)*(.52+.48*grain);
  float moss=smoothstep(.68,.84,mast+.18*flake)*smoothstep(.76,1.,vSpec.y);
  c=mix(c,vec3(.109,.155,.048)*(.61+.65*grain),moss*.77);
  // Turbulent foliation resolves to the same shading at either side of a
  // polygon. Ravines darken into recesses below each projecting stratum.
  float grit=soilNoise(vP*vec3(5.9,12.2,4.7)+mast*2.1),ledge=sin(dot(p,vec3(.71,7.9,-.51))+flake*3.0);
  float fissure=pow(max(0.,1.-abs(ledge)),3.3)*smoothstep(.25,.69,flake);
  c*=.72+.49*grit-.41*fissure;
  float cavity=clamp(.19+.79*vSpec.y+.14*stratum-.24*(1.-flake),.22,1.);
  float side=max(0.,dot(N,normalize(vec3(-.87,.19,.28))));
  vec3 skyFill=mix(vec3(.085,.095,.109),vec3(.19,.236,.32),day)*(.54+.45*hemi);
  c*=skyFill+sun*(.022+.25*side+.96*nL)*cavity;
  c+=sun*vec3(.121,.064,.020)*(.37+.63*grit)*(.17+.83*max(nL,side*.71))*smoothstep(.52,.83,mast+.17*flake)*smoothstep(.70,1.,vSpec.y);
  c+=vec3(.003,.004,.005)*(.22+.78*flake)*(1.-nL);
  c+=vPaint*(.12+.31*max(N.y,0.))*max(0.,k)*2.5;
 }else if(k<1.5){
  float dry=soilNoise(vP*.48)+.24*soilNoise(vP*3.3),litter=soilNoise(vP*18.);
  c=mix(c*vec3(.66,.91,.77),vec3(.38,.32,.105),smoothstep(.27,.99,dry));
  c*=.71+.40*soilNoise(vP*6.4)+.20*litter;
  c*=amb*.71+sun*(.35+1.04*max(nL,.13))*vSpec.y*terrainShade(vP,L,true);
 }else if(k<2.5){
  c=creekWater(vSpec.zw,vP,N,V);
 }else if(k<3.5){
  float bark=soilNoise(vP*vec3(23.,3.5,19.)),plate=soilNoise(vP*vec3(7.,1.4,6.));
  c*=.70+.40*bark+.19*plate;c*=amb+.19*sun+.99*sun*nL;
 }else if(k<4.9){
  float gran=soilNoise(vP*17.);float front=.42+.58*abs(dot(N,L));
  c*=.81+.25*gran;c*=amb*.65+sun*(front*.68+.07)*(.16+.84*pow(vSpec.y,2.0));
  c+=sun*c*.35*pow(max(0.,dot(V,-L)),3.);
 }else if(k<5.5){
  float timber=soilNoise(vP*vec3(12.,3.1,19.));c*=.83+.26*timber;c*=amb+sun*(.11+nL*1.01);
 }else if(k<6.5){
  float weave=soilNoise(vP*18.7);c*=.90+.16*weave;c*=amb+sun*(.14+1.15*nL)*terrainShade(vP,L,false);
 }else if(k<7.5){
  float glint=.5+.5*sin(vP.x*17.+vP.z*6.);c=c*(.55+.45*glint)*(1.-.52*day)+vec3(.092,.075,.061)*day;
 }else{
  float s=soilNoise(vP*21.);c*=.89+.21*s;c*=amb+sun*(.21+.96*abs(dot(N,L)));
 }
 pixel=vec4(airPerspective(c,distance(cameraPosition,vP)),1.);
}`;function bo(e,t,a,o,n,i,c,d){const s=d?38:17;for(let m=0;m<s;m++){const r=c()*Y,p=c()*2-1,v=Math.cbrt(c()),h=Math.sqrt(1-p*p),x=[t[0]+a*v*h*Math.cos(r),t[1]+a*.55*v*p,t[2]+a*.78*v*h*Math.sin(r)],u=Ct(.31+.57*(x[1]-n)/o+.15*p+.13*Math.cos(r-.53),0,1),f=c(),w=ce([.065,.117,.026],i>.59?[.47,.33,.066]:[.298,.325,.083],Ct(.74*u+.21*f,0,1)),y=o*(d?.02+.016*c():.027+.024*c()),M=y*(.44+.28*c()),b=Y*c(),k=[Math.cos(b),.09+.38*c(),Math.sin(b)],_=[-Math.sin(b),.18*(c()-.5),Math.cos(b)],g=F(x,A(k,-y)),z=F(x,A(k,y*.93)),C=F(x,[0,y*.13,0]),N=F(x,A(_,M)),q=F(x,A(_,-M)),T=Xa([-.27*k[0]+.14*Math.cos(b),.88,-.27*k[2]+.17*Math.sin(b)]),L=e.pos.length/3;e.vertex(g,T,A(w,.76),4,u,0,.68),e.vertex(N,T,w,4,u,-1,.91),e.vertex(C,T,w,4,u,0,1),e.vertex(z,T,A(w,1.12),4,u,0,1),e.vertex(q,T,A(w,.84),4,u,1,.88),e.index.push(L,L+1,L+2,L+1,L+3,L+2,L+3,L+4,L+2,L+4,L,L+2)}}function ln(e,t,a,o,n,i){const c=Y*o,d=[Math.cos(c)*a*.088,0,Math.sin(c)*a*.078],s=ce([.138,.105,.078],[.241,.235,.192],o*.8),m=h=>[t[0]+d[0]*h*h+.07*a*Math.sin(h*3+o)*h,t[1]+h*a,t[2]+d[2]*h*h],r=a*(.018+.007*o),p=9;if(K(e,Array.from({length:p},(h,x)=>m(x/(p-1))),Array.from({length:p},(h,x)=>r*(1.05-(x/(p-1))**.7)),s,3,i?10:6),i)for(let h=0;h<5;h++){const x=h*Y/5+o,u=[Math.cos(x),0,Math.sin(x)],f=F(t,A(u,r*(2.9+n())));K(e,[[t[0],t[1]+.34,t[2]],F(F(t,A(u,r*.8)),[0,.14,0]),f],[r*.57,r*.62,.023],s,3,6)}const v=i?20:13;for(let h=0;h<v;h++){const x=.25+.729*(h+.35*n())/v,u=c+h*2.3999+.36*(n()-.5),f=(.115+.82*Math.sin(Math.PI*(x-.18)/.85)**.57)*(.176+.095*n())*a,w=[Math.cos(u),0,Math.sin(u)],y=[-Math.sin(u),0,Math.cos(u)],M=m(x),b=F(F(M,A(w,f*.51)),[0,.051*a,0]),k=F(F(M,A(w,f)),[.04*a,f*.25+.058*a,0]);K(e,[M,b,k],[r*(.37+.21*(1-x)),r*.21,r*.04],s,3,i?6:5);for(let _=0;_<(i?3:2);_++){const g=_===0?-1:1,z=ce(b,k,.18+.31*_),C=f*(.19+.21*n()),N=F(F(F(z,A(y,g*C)),A(w,C*.58)),[0,.024*a+.063*a*n(),0]),q=F(ce(z,N,.67),[0,-.022*a,0]);K(e,[z,q,N],[r*.16,r*.086,.008],s,3,4);const T=a*(.081+.044*n())*(.47+.85*(1-x+.31));bo(e,N,T,a,t[1],o,n,i)}bo(e,k,a*(.061+.038*n()),a,t[1],o,n,i)}}function cn(e,t,a){const o=t.id==="beacon"?[[-4.58,1.79,.61],[-1.01,1.4,.45],[-4.79,-.49,.48],[-.64,-1.63,.52]]:[];for(let n=0;n<(t.hero?23:4);n++){const i=a()*Y,c=(.35+.63*a())*Yt(t,i);o.push([Math.cos(i)*c,Math.sin(i)*c,.2+.38*a()])}for(const[n,i,c]of o){const d=t.x+n,s=t.z+i;if(Ke(t,d,s)||!$t(t,n,i)&&!t.hero)continue;const m=Pe(t,d,s)-.025,r=[d,m,s],p=t.hero?17:7;for(let v=0;v<p;v++){const h=v*2.4+a()*.55,x=[Math.cos(h),0,Math.sin(h)],u=[-x[2],0,x[0]],f=(.22+.79*a())*c,w=F(r,[x[0]*f,.8*c*(.86-.67*f/c+.27*a()),x[2]*f]),y=ce(r,w,.58);K(e,[r,y,w],[.019,.012,.0035],[.115,.121,.054],3,3);for(let M=0;M<7;M++){const b=ce(y,w,M/7),k=ce([.045,.075,.023],[.21,.235,.077],.09+.75*M/7+.15*a());for(const _ of[-1,1]){const g=F(F(b,A(u,_*c*(.15+.095*a()))),[x[0]*c*.076,.06*c,x[2]*c*.076]);e.face([b,F(ce(b,g,.53),[0,c*.033,0]),g],k,4,.51+.3*M/7,null,[0,1,0])}}}}if(t.hero)for(let n=0;n<215;n++){const i=a()*Y,c=(.35+.6*a())*Yt(t,i),d=Math.cos(i)*c,s=Math.sin(i)*c,m=t.x+d,r=t.z+s;if(Ke(t,m,r)||!$t(t,d,s))continue;const p=.23+.3*a(),v=Pe(t,m,r),h=[m+.045,v+p,r+.017];K(e,[[m,v,r],h],[.0065,.004],[.2,.21,.057],3,3);const u=a(),f=u<.65?[.58,.55,.31]:u<.85?[.73,.46,.094]:[.33,.23,.31];for(let w=0;w<5;w++){const y=Y*w/5,M=.038*Math.cos(y),b=.038*Math.sin(y),k=.019,_=F(h,[M,.016+.015*a(),b]);e.face([h,F(_,[-b*.28,k,M*.28]),F(_,[M*.29,.007,b*.29]),F(_,[b*.28,k*.6,-M*.28])],f,4,.9,null,[0,1,0])}}}function dn(e,t,a,o){cn(e,t,o);for(const[n,i,c]of a){const d=t.x+n,s=t.z+i;Ke(t,d,s)||ln(e,[d,Pe(t,d,s)-.039,s],c,o(),o,t.hero)}}const un=`
in vec3 position,origin;in vec4 form;in vec2 habitat;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec3 cameraPosition;
uniform vec4 uIsles;
out vec3 vP,vN;out vec4 vGrass;
void main(){
 float h=form.y,w=form.x,dir=form.z,seed=form.w,t=position.y;
 vec2 across=vec2(cos(dir),sin(dir)),lean=vec2(-across.y,across.x);
 vec2 q=origin.xz;
 float gust=.55*sin(.71*q.x+.41*q.y+1.8*uIsles.x)+.25*sin(1.38*q.y-.36*q.x+2.49*uIsles.x)+.20*cos(seed*12.+3.06*uIsles.x);
 vec2 drift=(lean*(.18+.33*seed)+vec2(.55,.31)*(.15+uIsles.z*(.57+.45*gust)))*h*t*t;
 vec3 world=origin+vec3(across.x*position.x*w+lean.x*position.z*w*.31+drift.x,h*t,across.y*position.x*w+lean.y*position.z*w*.31+drift.y);
 vN=normalize(vec3(lean.x*(.43+.30*position.x),.54+.29*t,lean.y*(.43+.30*position.x)));
 vP=world;vGrass=vec4(t,habitat,seed);
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(world,1.);
}`,pn=`
in vec3 vP,vN;in vec4 vGrass;uniform vec3 cameraPosition;out vec4 pixel;
${Jt}
void main(){
 float t=vGrass.x,shadow=vGrass.y,dry=vGrass.z,seed=vGrass.w;vec3 L=solar(),V=normalize(cameraPosition-vP);
 vec3 grass=mix(vec3(.065,.128,.029),vec3(.258,.239,.061),dry*.79);
 grass=mix(grass*.58,mix(vec3(.237,.328,.072),vec3(.59,.464,.135),dry),pow(t,.87));
 grass*=.79+.37*seed;
 vec3 a=vec3(.23,.24,.24)*(.43+.44*t+.23*shadow);
 float light=abs(dot(normalize(vN),L)),trans=pow(max(0.,dot(V,-L)),2.5);
 float castShadow=terrainShade(vP,L,true);
 vec3 c=grass*(a+sunTint()*(.23+.77*light+.53*trans*t)*shadow*shadow*castShadow);
 c+=sunTint()*pow(max(0.,dot(normalize(vN+vec3(0,.55,0)),normalize(V+L))),20.)*.081*t*t*shadow*castShadow;
 pixel=vec4(airPerspective(c,distance(cameraPosition,vP)),1.);
}`,hn=[-1,0,0,0,0,.85,1,0,0,-.77,.57,0,0,.57,1,.77,.57,0,0,1,0],mn=[0,3,1,1,3,4,1,4,2,2,4,5,3,6,4,4,6,5];function fn(e){return be({vertex:un,fragment:pn,uniforms:e,cull:"none"})}function vn(e,t,a,o){const n=[],i=[],c=[],d=Math.round(e.r*e.r*(e.hero?40:7));for(let r=0;r<d;r++){const p=Y*t(),v=Math.sqrt(t()),h=v*Yt(e,p),x=e.x+h*Math.cos(p),u=e.z+h*Math.sin(p);if(!$t(e,x-e.x,u-e.z)||Ke(e,x,u))continue;const f=Ka(e,x-e.x,u-e.z,a),w=Ct(.48+.21*Math.sin(1.1*x+.73*u)+.14*Math.sin(1.57*u-.6*x)+.16*t(),0,1),y=t()*Y,M=(.14+.23*t())*(.84+.41*w),b=e.hero?6+Math.floor(5*t()):3;for(let k=0;k<b;k++){const _=y+Y*t(),g=(.015+.14*t())*v,z=x+g*Math.cos(_),C=u+g*Math.sin(_);n.push(z,Pe(e,z,C)-.023,C),i.push(.013+.018*t(),M*(.66+.64*t()),y+(t()-.5)*3.7,t()),c.push(f,Ct(w+.23*t(),0,1))}}const s=new Ge({attributes:{position:{data:new Float32Array(hn)},origin:{data:new Float32Array(n),instanced:!0},form:{data:new Float32Array(i),size:4,instanced:!0},habitat:{data:new Float32Array(c),size:2,instanced:!0}},index:new Uint16Array(mn),instances:n.length/3});s.bounds={center:[e.x,e.y+e.r*.12,e.z],radius:e.r*1.42};const m=new Q(s,o);return m.name=e.id+" · wind combed meadow",m}function xn(){const e=new Q,t={uIsles:{value:[0,0,.44,0]}},a=be({vertex:sn,fragment:rn,uniforms:t,cull:"none"}),o=fn(t),n=[],i=[];for(let d=0;d<kt.length;d++){const s=kt[d],m=Ja(726146+d*9387),r=new So,p=No(s);Za(r,s,m,p);const v=an(r,s,m,a);v&&(e.add(v.node),n.push(v.node.geometry),i.push(v)),dn(r,s,p,m);const h=vn(s,m,p,o);e.add(h),n.push(h.geometry);const x=r.geometry(),u=new Q(x,a);u.name=s.id+" · cliff and crown",e.add(u),n.push(x)}function c(d={}){t.uIsles.value=[d.time||0,d.sunBlend??d.sun??0,d.wind??.44,0];for(const s of i)s.update(d)}return{root:e,update:c,dispose(){for(const d of n)d.dispose()}}}const J=144,we=48,Zt=112,zt=-10,yn=12,le=Zt/J,gt=(yn-zt)/we,wt=e=>(e%J+J)%J,Dt=(e,t,a)=>(a*we+t)*J+e;function gn(){const e=new Float32Array(J*we*J);let t=406873;const a=()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296);function o(m,r,p,v,h,x,u){const f=Math.max(v,x),w=Math.sin(u),y=Math.cos(u),M=Math.floor((m-f)/le),b=Math.ceil((m+f)/le),k=Math.floor((p-f)/le),_=Math.ceil((p+f)/le),g=Math.max(0,Math.floor((r-h-zt)/gt)),z=Math.min(we-1,Math.ceil((r+h-zt)/gt));for(let C=k;C<=_;C++){const N=(C+.5)*le-p,q=wt(C);for(let T=M;T<=b;T++){const L=(T+.5)*le-m,pe=wt(T),ae=(L*y+N*w)/v,se=(N*y-L*w)/x,ie=1-ae*ae-se*se;if(!(ie<=0))for(let he=g;he<=z;he++){const Je=(zt+(he+.5)*gt-r)/h,Qe=Math.max(0,Math.min(1,(ie-Je*Je)*1.53)),me=Dt(pe,he,q);e[me]=Math.max(e[me],Qe)+Math.min(e[me],Qe)*.012}}}}for(let m=0;m<7;m++)for(let r=0;r<7;r++){const p=(r+.18+.67*a())*Zt/7,v=(m+.13+.74*a())*Zt/7,h=5.7+a()*5,x=-.8+5.25*Math.pow(a(),1.4),u=a()*6.28;o(p,-4.2,v,h*1.53,5,h*1.22,u),o(p,x-2.8,v,h*.82,4.4+a()*1.5,h*.84,u);const f=6+Math.floor(a()*4);for(let w=0;w<f;w++){const y=w*6.283/f+a()*.64,M=h*(.41+.43*a()),b=h*(.35+.3*a()),k=p+Math.cos(y)*M,_=v+Math.sin(y)*M,g=x-2.3-M/h*1.3+a()*2.1;o(k,g,_,b,2.3+b*.42,b*(.8+a()*.36),y);for(let z=0;z<4;z++){const C=y+a()*5.8,N=b*(.36+.42*a()),q=b*(.32+.21*a());o(k+Math.cos(C)*N,g+1.23+a()*b*.36,_+Math.sin(C)*N,q,1.2+q*.45,q*(.8+.31*a()),C)}}}const n=new Uint8Array(e.length*4),i=(m,r,p,v)=>{let h=0;for(const[x,u,f,w]of v)r+u>=we||(h+=e[Dt(wt(m+x),Math.max(0,r+u),wt(p+f))]*w);return 255*Math.exp(-h*.21)};function c(m){const r=[.82,2,3.8,6.3,10,15.4,23,34];return r.map((p,v)=>[Math.round(m[0]*p/le),Math.round(m[1]*p/gt),Math.round(m[2]*p/le),p-(r[v-1]||0)])}const d=c([-.423,.158,-.892]),s=c([-.41,.6,-.684]);for(let m=0;m<J;m++)for(let r=0;r<we;r++)for(let p=0;p<J;p++){const v=Dt(p,r,m),h=v*4,x=e[v];n[h]=Math.min(255,Math.round(x*255)),n[h+1]=x>.004?i(p,r,m,d):255,n[h+2]=x>.004?i(p,r,m,s):255,n[h+3]=255}return new Ot({width:J,height:we,depth:J,data:n,format:"rgba8",filter:"linear",wrap:"repeat"})}function wn(e){const o=new Uint8Array(36e4),n=[[-.423,.158,-.892],[-.41,.6,-.684]];for(let i=0;i<n.length;i++){const[c,d,s]=n[i];for(const m of e){const{x:r,y:p,z:v,r:h,aspect:x}=m;for(let u=0;u<=15;u++){const f=u/15,w=p+h*(-1.27+f*1.41),y=r+(2-w)*c/d,M=v+(2-w)*s/d,b=h*(.17+.83*Math.pow(f,.62)),k=b*x,_=.85+.048*Math.abs(w-2)/d,g=Math.max(0,Math.floor((.5+(y-b-_*2)/450)*300)),z=Math.min(299,Math.ceil((.5+(y+b+_*2)/450)*300)),C=Math.max(0,Math.floor((.5+(M-k-_*2)/450)*300)),N=Math.min(299,Math.ceil((.5+(M+k+_*2)/450)*300));for(let q=C;q<=N;q++)for(let T=g;T<=z;T++){const L=((T+.5)/300-.5)*450-y,pe=((q+.5)/300-.5)*450-M,ae=(Math.sqrt(L*L/(b*b)+pe*pe/(k*k))-1)*Math.min(b,k),se=Math.max(0,Math.min(1,.56-ae/(2.2*_))),ie=(q*300+T)*4+i;o[ie]=Math.max(o[ie],Math.round(se*se*(3-2*se)*255))}}}}return new Ot({width:300,height:300,format:"rgba8",filter:"linear",wrap:"clamp",data:o})}const zo=`in vec3 position; out vec2 screen;
void main(){screen=position.xy;gl_Position=vec4(position.xy,.999998,1.);}`,Mn=`
in vec2 screen;out vec4 pixel;
uniform sampler3D tWater,tEddy;uniform sampler2D tShadow;
uniform vec3 cameraPosition,uFront,uSide,uUp,uSun,uZenith,uHorizon,uSolar,uPool,uLit;
uniform vec4 uFrame;uniform vec2 uClip;
float tumbling(vec3 p){return textureLod(tEddy,p,0.).r;}
float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float islandEclipse(vec3 p){
 vec2 low=p.xz+vec2(-.423,-.892)*((2.-p.y)/.158);
 vec2 high=p.xz+vec2(-.41,-.684)*((2.-p.y)/.60);
 return mix(textureLod(tShadow,low/450.+.5,0.).r,textureLod(tShadow,high/450.+.5,0.).g,uFrame.w);
}
vec3 atmosphere(vec3 d,float mu){
 float h=clamp(d.y,0.,1.);
 float solarSide=smoothstep(-.25,.98,dot(normalize(d.xz+vec2(.0001)),normalize(uSun.xz)));
 vec3 horizon=mix(uHorizon*.57+uZenith*.74,uHorizon,solarSide);
 vec3 air=mix(uZenith,horizon,exp(-h*(8.7-2.2*solarSide)));
 float halo=exp(-17.*max(0.,1.-mu));
 air+=uSolar*(.21*halo+1.35*exp(-95.*(1.-mu))+.43*exp(-540.*(1.-mu)));
 float disc=1.-smoothstep(.009,.017,length(d-uSun));
 air+=vec3(1.,.86,.58)*disc*11.;
 // Wind-combed cirrus is well above the low cumulus field. Parallax comes
 // from looking into a separate, high plane and from its own wind velocity.
 if(d.y>-.01){
  vec2 c=d.xz/(max(.023,d.y)+.064)+cameraPosition.xz*.00048;
  float veil=tumbling(vec3(c*vec2(.028,.165)+vec2(.47,uFrame.z*.00032),.46));
  float feather=tumbling(vec3(c*vec2(.11,.83)+vec2(veil*.35,.15),.69));
  float streak=tumbling(vec3(c*vec2(.18,.89)+vec2(veil*.94,.22+feather*.19),.37));
  float high=smoothstep(.39,.69,.50*veil+.34*feather+.16*streak)*smoothstep(.008,.14,d.y);
  vec3 icy=mix(uZenith*.66+uHorizon*.25,uHorizon*.64+uSolar*.24,halo);
  air=mix(air,icy,high*(.28+.24*halo));
 }
 return air;
}
void main(){
 vec3 rd=normalize(uFront+(uSide*screen.x*uFrame.x+uUp*screen.y)*uFrame.y);
 vec3 ro=cameraPosition;
 float mu=clamp(dot(rd,uSun),-1.,1.);
 vec3 sky=atmosphere(rd,mu);
 float limit=350.;float entry=0.;float exitAt=0.;
 if(abs(rd.y)>.0001){float a=(12.-ro.y)/rd.y;float b=(-9.7-ro.y)/rd.y;entry=max(0.,min(a,b));exitAt=min(limit,max(a,b));}
 else if(ro.y>-9.7&&ro.y<12.){exitAt=limit;}
 vec3 light=vec3(0.);float through=1.;float depthDistance=10000.;
 float azimuth=dot(normalize(rd.xz+vec2(.0001)),normalize(uSun.xz));
 float around=smoothstep(.41,.99,azimuth),towards=pow(max(mu,0.),7.);
 float layer=.5+.5*sin(atan(rd.x,rd.z)*37.+2.4*sin(atan(rd.x,rd.z)*19.3));
 float ribbon=smoothstep(.30,.98,layer)*exp(-14.*abs(rd.y-uSun.y*.22))*around;
 if(exitAt>entry){
  float jitter=dither(gl_FragCoord.xy)-.5;
  float at=entry+max(.13,.46+.097*jitter);
  for(int i=0;i<127;i++){
   if(at>exitAt||through<.012)break;
   vec3 world=ro+at*rd;
   vec3 p=world+vec3(uFrame.z*.12,0.,uFrame.z*.047);
   float gap=clamp(.37+at*.009,.37,2.60);
   // The broad lobes are baked as actual water volumes. A turbulent displacement
   // deforms their surface; the fine eddy only erodes the edges of those lobes.
   float bend=tumbling(p*.027+vec3(.17,.42,.6));
   float fine=tumbling(p*.073+vec3(.1,.35,uFrame.z*.001));
   vec3 sampleAt=p+vec3(3.4*(bend-.49),4.3*(bend-.48)+1.95*(fine-.48),2.65*(fine-.48));
   vec4 water=textureLod(tWater,vec3(sampleAt.x/112.,clamp((sampleAt.y+10.)/22.,.012,.988),sampleAt.z/112.),0.);
   float density=max(0.,water.r-(.15+.55*(fine-.48)+.30*(bend-.48)))*1.39;
   if(density>.008){
    float sunPath=mix(water.g,water.b,uFrame.w);
    float ahead=textureLod(tWater,vec3((sampleAt.x+uSun.x*1.5)/112.,clamp((sampleAt.y+10.+uSun.y*1.5)/22.,.012,.988),(sampleAt.z+uSun.z*1.5)/112.),0.).r;
    float face=clamp(.73+1.62*(water.r-ahead)+.72*(fine-.48),.40,1.18);
    float lit=clamp(pow(max(.0001,sunPath),.89)*face,0.,1.02);
    float up=smoothstep(-5.8,6.9,sampleAt.y);
    vec3 shade=uPool*(.43+.42*up)+uHorizon*(.009+.026*up);
    vec3 silver=uLit*(.19+1.14*lit)*(.68+.40*up);
    float eclipse=islandEclipse(world);
    lit*=1.-.86*eclipse;
    vec3 c=shade*(1.-.12*eclipse)+silver*lit;
    c+=uSolar*(.07+.32*towards)*lit*lit*(.51+.49*(1.-density*.42));
    c*=.87+.23*smoothstep(.23,.77,fine);
    float haze=1.-exp(-at*(.00125+.00085*around));
    c=mix(c,uHorizon*(.64+.19*around)+uSolar*(.12+.24*towards),haze*.69);
    float alpha=1.-exp(-density*gap*.91);
    light+=through*alpha*c;through*=1.-alpha;
    if(through<.42&&depthDistance>9000.)depthDistance=at;
   }
   at+=gap;
  }
 }
 float below=1.-smoothstep(-.28,.033,rd.y);
 float horizonHaze=exp(-abs(rd.y)*12.)*.75;
 light=mix(light,(1.-through)*(uHorizon*.83+uSolar*(.088+.14*towards)),horizonHaze);
 vec3 marine=mix(uPool*(.88+.17*around),uHorizon*.81+uSolar*.16*towards,exp(-max(0.,-rd.y)*4.9));
 vec3 farColour=mix(sky,marine,below);
 vec3 colour=light+through*farColour;
 // Sunbeams cross the gaps between the island shadows. The forward phase
 // peak restricts most of the effect to sightlines that look into the sun.
 float reach=min(depthDistance,100.);
 if(around>.18&&ro.y<36.&&reach>4.){
   float shade=0.;
   for(int k=0;k<5;k++){
    vec3 airP=ro+rd*(float(k)+.5)*reach/5.;
    shade+=islandEclipse(airP)*(1.-smoothstep(14.,36.,airP.y))*(1.-.085*float(k));
   }
   shade*=.25;float phase=around*(.12+.88*pow(max(mu,0.),12.));
   colour*=1.-shade*phase*(1.-exp(-reach*.022))*.23;
   colour+=uSolar*(1.-shade)*phase*(1.-exp(-reach*.018))*.068;
 }
 colour+=uSolar*ribbon*.025;
 if(ro.y<3.6){float immersion=(1.-smoothstep(-4.,3.6,ro.y))*.48;colour=mix(colour,uPool+uHorizon*.12,immersion);}
 pixel=vec4(colour,1.);
 float distanceZ=depthDistance*max(.01,dot(rd,uFront));
 gl_FragDepth=depthDistance>9000.?.999999:clamp(uClip.y*(distanceZ-uClip.x)/(distanceZ*(uClip.y-uClip.x)),0.,.999998);
}`,bn=`in vec2 screen;out vec4 pixel;uniform sampler3D tWater,tEddy;
uniform vec3 cameraPosition,uFront,uSide,uUp,uPool,uLit;uniform vec4 uFrame;
void main(){
 vec3 ray=normalize(uFront+(uSide*screen.x*uFrame.x+uUp*screen.y)*uFrame.y);
 float depth=0.;float scatter=0.;
 for(int k=0;k<7;k++){
   float distance=.45+.43*float(k*k+1);
   vec3 p=cameraPosition+ray*distance+vec3(uFrame.z*.12,0.,uFrame.z*.047);
   float curl=textureLod(tEddy,p*.048,0.).r-.50;
   vec3 q=vec3(p.x/112.,clamp((p.y+10.+1.62*curl)/22.,.015,.984),p.z/112.);
   vec4 w=textureLod(tWater,q,0.);
   float mass=max(0.,w.r-.20-curl*.29)*(1.-smoothstep(7.,11.,p.y));
   float weight=exp(-.097*distance);
   depth+=mass*weight;scatter+=mass*weight*mix(w.g,w.b,uFrame.w);
 }
 float fade=1.-smoothstep(3.,9.,cameraPosition.y);
 float alpha=(1.-exp(-depth*.48))*fade*.67;
 if(alpha<.003)discard;
 vec3 shade=uPool*.64+uLit*(.055+.18*scatter/max(depth,.0001));
 pixel=vec4(shade,alpha);
}`,Vt=[{sun:[-.423,.158,-.892],zenith:[.035,.096,.2],horizon:[1.24,.52,.19],solar:[2.82,1.13,.18],pool:[.078,.105,.231],lit:[1.62,.85,.51]},{sun:[-.41,.6,-.684],zenith:[.025,.185,.48],horizon:[.73,1.22,1.52],solar:[1.52,1.54,1.33],pool:[.18,.36,.57],lit:[1.47,1.63,1.75]},{sun:[-.423,.158,-.892],zenith:[.075,.063,.23],horizon:[1.28,.43,.31],solar:[2.14,.58,.29],pool:[.2,.139,.35],lit:[1.48,.73,.77]}],zn=(e,t,a)=>e.map((o,n)=>o+(t[n]-o)*a);function kn(){const e=gn(),t=wn(kt),a=new Ot({width:48,height:48,depth:48,format:"r8",data:Ia(48,127),wrap:"repeat",filter:"linear"}),o=new Ge({attributes:{position:{data:[-1,-1,0,3,-1,0,-1,3,0],size:3}}}),n={tShadow:{value:t},tWater:{value:e},tEddy:{value:a},uFront:{value:[0,0,-1]},uSide:{value:[1,0,0]},uUp:{value:[0,1,0]},uFrame:{value:[1,.5,0,0]},uClip:{value:[.15,480]}};for(const d of["sun","zenith","horizon","solar","pool","lit"])n["u"+d[0].toUpperCase()+d.slice(1)]={value:Vt[0][d]};const i=new Q(o,be({vertex:zo,fragment:Mn,uniforms:n,cull:"none",depthTest:!0,depthWrite:!0}));i.name="Maritime cumulus and high cirrus",i.order=-200,i.cull=!1;const c=new Q(o,be({vertex:zo,fragment:bn,uniforms:n,cull:"none",blend:"alpha",depthTest:!1,depthWrite:!1}));return c.order=140,c.name="Near-field condensate",c.cull=!1,c.visible=!1,i.add(c),{node:i,update(d,s,m,r){c.visible=s.position[1]<9;const p=Math.min(2,Math.max(0,d.sunBlend??d.sun??0)),v=Math.floor(p),h=Math.ceil(p),x=p-v;for(const f of["sun","zenith","horizon","solar","pool","lit"])n["u"+f[0].toUpperCase()+f.slice(1)].value=zn(Vt[v][f],Vt[h][f],x);n.uSun.value=Cn(n.uSun.value);const u=s.world;n.uSide.value=[u[0],u[1],u[2]],n.uUp.value=[u[4],u[5],u[6]],n.uFront.value=[-u[8],-u[9],-u[10]],n.uFrame.value=[r,Math.tan(s.fov*Math.PI/360),m*(.32+.92*(d.wind??.45)),1-Math.abs(1-p)],n.uClip.value=[s.near,s.far]},dispose(){o.dispose(),e.dispose(),a.dispose(),t.dispose()}}}function Cn(e){let t=Math.hypot(...e);return e.map(a=>a/t)}const _n=`
in vec3 position,lip;in vec4 channel,ribbon;
uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAir;
out vec3 world,bendNormal;out vec4 surface;out vec2 creekUV;
void main(){
 float s=position.y,t=uAir.x,wind=uAir.y,seed=ribbon.z,drop=channel.w;
 vec2 along=channel.xy,across=vec2(-along.y,along.x);
 float wiggle=sin(13.*s+seed+.77*t)*.68+sin(21.*s+4.7*seed-.36*t)*.24;
 float spread=1.+s*(.18*sin(9.*s+seed-t*.77)-.19)+.48*s*s;
 float lateral=(ribbon.x+position.x*ribbon.y*spread)*.5*channel.z+wiggle*channel.z*(.055*s+.205*s*s);
 // Horizontal momentum carries each band over the lip; y then follows a
 // ballistic arc, so the drawn and shaded water both accelerate under gravity.
 float launch=(channel.z*.93+.42)*(1.+ribbon.w*.25*sin(seed*11.));
 float billow=channel.z*(.12+.15*s)*(1.-position.x*position.x)*mix(1.,.46,ribbon.w);
 float breath=sin(s*15.-t*2.2+seed+position.x*.91)*(.016+.19*s*s);
 vec2 move=along*(launch*s+.31*(1.-exp(-s*11.))-.095+(billow+breath)*smoothstep(0.,.25,s)+channel.z*.044*sin(5.*position.x+seed)*s);
 move+=vec2(.45,.18)*wind*s*s*(1.+.07*drop);
 float fall=max(0.,(s-.053)/.947);
 float yy=lip.y+.0195+.025*(1.-position.x*position.x)+s*.037*sin(8.*position.x+seed)-drop*fall*fall;
 float slope=2.*drop*fall/.947,run=launch+3.41*exp(-11.*s);
 bendNormal=normalize(vec3(along.x*slope,run,along.y*slope));
 float travel=length(move)+drop*fall*fall*.63;
 creekUV=vec2(.5+.5*(ribbon.x+position.x*ribbon.y),1.+travel/(drop*.81));
 world=vec3(lip.x+move.x+across.x*lateral, yy, lip.z+move.y+across.y*lateral);
 world.xz+=along*(.014+.038*s)*ribbon.w;
 surface=vec4(position.x,s,seed,ribbon.w);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,Nn=`
in vec3 world,bendNormal;in vec2 creekUV;in vec4 surface;uniform vec4 uAir;uniform vec3 uWater,uSunColour;uniform vec3 cameraPosition;
out vec4 pixel;
${Jt}
${Po}
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
float fine(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
void main(){
 float x=surface.x,s=surface.y,seed=surface.z,braid=surface.w,t=uAir.x;
 float curl=.18*sin(s*19.+seed+cos(t*.53))+.13*sin(s*33.-.7*t+2.85*seed);
 float f=fine(vec2(x*(2.9+5.7*(1.-braid)) +curl+seed,s*12.-t*3.7+seed));
 float g=fine(vec2(x*(5.1+15.*(1.-braid))+curl*.81,s*30.-t*8.7+seed));
 float sheet=smoothstep(.11,.85,f*.67+.33*g);
 float edge=1.-smoothstep(mix(.95,.70+.09*f,braid),1.,abs(x));
 float lace=smoothstep(.18,.78,f+(.44-s)*.19);
 float continuity=.42+.58*smoothstep(.23,.71,.63*f+.37*g);
 float alpha=edge*mix(.15+.33*sheet,.18+.48*sheet,braid)*continuity*mix(.72,1.,lace)*(1.-smoothstep(.83,.988,s));
 float glare=pow(smoothstep(.42,.93,g*.43+.57*f),3.);
 float birth=.115+.23*fine(vec2(x*3.45+seed,.36*t+seed))+.052*sin(5.6*x-.47*t);
 float oxygen=smoothstep(birth,birth+.21,s+.09*(f-.5));
 float thread=pow(clamp(.18+.85*f+.32*(g-.5),0.,1.),2.05);
 float lipSun=pow(max(0.,1.-abs(s-.12)*6.1),2.)*smoothstep(.48,.87,g);
 vec3 c=uWater*(.23+.64*sheet)+uSunColour*(.045+1.27*thread+1.9*glare);
 // The river remains a single green body while it bends over the rock.
 // Air enters unevenly from its two free surfaces, so the pale strands begin
 // at staggered heights and never form a white line across the lip.
 vec3 N=normalize(bendNormal+vec3(.030*(f-.5),0.,.042*(g-.5))*smoothstep(.035,.24,s));
 vec3 river=creekWater(creekUV,world,N,normalize(cameraPosition-world));
 river+=uSunColour*(.089*glare+.053*lipSun)*smoothstep(.047,.19,s);
 float innerFilm=pow(clamp(.18+f*.72+.47*g,0.,1.),5.);
 river+=uWater*innerFilm*.10*smoothstep(.085,.33,s);
 c=mix(river,c,oxygen);
 if(braid<.5){
   alpha=edge*mix(.986,alpha/max(.001,edge),oxygen)*(1.-smoothstep(.83,.988,s));
 }else{alpha*=oxygen;}
 c+=uSunColour*pow(max(0.,1.-abs(x)),2.)*braid*oxygen*(.031+.33*glare);
 float air=1.-exp(-max(0.,length(cameraPosition-world)-29.)*.0047);c=mix(c,uWater*.81+uSunColour*.27,air*.7);
 if(alpha<.012)discard;pixel=vec4(c,alpha);
}`,En=`
in vec3 position,lip;in vec4 channel,dropInfo;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAir;
out vec2 uv;out vec2 light;
void main(){
 float t=uAir.x,n=dropInfo.x,kind=dropInfo.w;
 float speed=(.43+.16*dropInfo.z)*sqrt(11./channel.w);
 float s=fract(t*speed+n);vec2 dir=channel.xy,tangent=vec2(-dir.y,dir.x);
 float e=s*s,wave=sin(n*119.+s*10.+t*.37);
 float width=channel.z*(.54+.61*s+(kind*.87)*s*s);
 vec2 lateral=tangent*(dropInfo.y-.5)*width;
 vec2 along=dir*((channel.z+.36)*s+.85*e*(.4+dropInfo.z)+kind*e*1.10);
 vec2 drift=vec2(.45,.18)*uAir.y*e*(1.+.06*channel.w+1.5*kind);
 vec3 at=lip+vec3(lateral.x+along.x+drift.x+.08*sin(n*91.+s*8.)*s, -channel.w*e, lateral.y+along.y+drift.y+.068*wave*s);
 vec4 v=viewMatrix*vec4(at,1.);
 float minor=(.005+.014*dropInfo.z)*(.72+s)*sqrt(channel.z)+kind*(.13+.23*n)*s;
 float major=minor*(2.+1.7*s-kind*2.2);
 v.xy+=position.xy*vec2(minor,major);uv=position.xy;
 light=vec2(smoothstep(.31+.07*dropInfo.z,.56,s)*(1.-smoothstep(.70,.97,s)),kind);gl_Position=projectionMatrix*v;
}`,Sn=`in vec2 uv,light;uniform vec3 uSunColour,uWater;out vec4 pixel;
void main(){float r=dot(uv,uv);if(r>1.)discard;float a=pow(1.-r,1.7)*light.x*mix(.56,.089,light.y);pixel=vec4(uWater*.65+uSunColour*mix(1.7,.68,light.y),a);}`,Pn=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0];function An(){const e=[],t=[];for(let n=0;n<33;n++)for(let i=0;i<7;i++)e.push(i/6*2-1,n/32,0);for(let n=0;n<32;n++)for(let i=0;i<6;i++){const c=n*7+i;t.push(c,c+7,c+1,c+1,c+7,c+7+1)}return{positions:e,index:t}}function Ne(e,t){return{size:e,data:new Float32Array(t),instanced:!0}}function Ln(){const e=new Q,t={lip:[],channel:[],extras:[]},a={lip:[],channel:[],extras:[]};let o=78343257;const n=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296);for(const v of Eo){let h=function(u,f){u.lip.push(v.x,v.y,v.z),u.channel.push(v.dx,v.dz,v.width,v.drop),u.extras.push(...f)};h(t,[0,1,n()*40,0]);const x=v.width>1?12:8;for(let u=0;u<x;u++)h(t,[-.93+(u+.5)*1.86/x,.053+.108*n(),n()*59,1]);for(let u=0;u<185;u++)h(a,[n(),n(),n(),u%6===0?1:0])}const{positions:i,index:c}=An(),d=new Ge({attributes:{position:{data:i,size:3},lip:Ne(3,t.lip),channel:Ne(4,t.channel),ribbon:Ne(4,t.extras)},index:new Uint16Array(c),instances:t.lip.length/3}),s=new Ge({attributes:{position:{data:Pn,size:3},lip:Ne(3,a.lip),channel:Ne(4,a.channel),dropInfo:Ne(4,a.extras)},instances:a.lip.length/3}),m={uIsles:{value:[0,0,.5,0]},uAir:{value:[0,.5,0,0]},uSunColour:{value:[1.3,.95,.57]},uWater:{value:[.42,.62,.8]}},r=new Q(d,be({vertex:_n,fragment:Nn,uniforms:m,blend:"alpha",cull:"none",depthTest:!0,depthWrite:!1}));r.order=21,r.cull=!1,r.name="Gravity sheets and lace at eight river mouths";const p=new Q(s,be({vertex:En,fragment:Sn,uniforms:m,blend:"alpha",cull:"none",depthTest:!0,depthWrite:!1}));return p.order=22,p.cull=!1,p.name="Waterfall droplets and hanging spray",e.add(r,p),{root:e,update(v,h){const x=Math.max(0,Math.min(2,v.sunBlend??v.sun??0)),u=1-Math.abs(1-x),f=Math.max(0,x-1);m.uIsles.value=[h,x,v.wind??.5,0],m.uAir.value=[h,v.wind??.5,u,f],m.uWater.value=[.2+.09*u,.37+.24*u-.08*f,.47+.33*u],m.uSunColour.value=[1.83-.47*u,.96+.42*u-.22*f,.36+.94*u+.08*f]},dispose(){d.dispose(),s.dispose()}}}const Fn=`
in vec3 position, roost;
in vec4 orbit;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec2 weather;
out float plumage;
void main() {
  float t = weather.x, a = orbit.x + t * orbit.w;
  float bank = .22 + .18 * sin(a*2. + orbit.x);
  float beat = sin(20.2*t + 7.1*orbit.x - 2.5*abs(position.x));
  float flap = beat * smoothstep(-.3,.6,sin(1.8*t+4.3*orbit.x));
  float h = orbit.y * cos(a), z = orbit.z * sin(a);
  vec3 centre = roost + vec3(h, .8*sin(2.*a+orbit.x*.3), z);
  vec2 tangent = normalize(vec2(-orbit.y*sin(a), orbit.z*cos(a)));
  vec2 crosswise = vec2(-tangent.y,tangent.x);
  vec3 p = position;
  p.y += abs(p.x)*(.13+flap*.62) + bank*p.x;
  vec2 horizontal = p.x*crosswise + p.z*tangent;
  gl_Position = projectionMatrix*viewMatrix*vec4(centre+vec3(horizontal.x,p.y,horizontal.y),1.);
  plumage = clamp(.25+position.y*3.+.30*flap+.28*position.x+.12*weather.y,0.,1.);
}`,Tn=`
in float plumage;out vec4 pixel;
void main(){pixel=vec4(mix(vec3(.024,.029,.033),vec3(.31,.29,.235),plumage),1.);}
`;function In(){const e=[],t=(r,p,v)=>e.push(...r,...p,...v),a=[0,-.041,.065],o=[0,.045,-.033],n=[0,0,.205];for(const r of[-1,1]){const p=[.05*r,.018,.081],v=[.043*r,.003,-.123],h=[.223*r,.031,.072],x=[.183*r,.014,-.038],u=[.42*r,-.022,-.143],f=[.087*r,.004,-.272];t(n,p,a),t(p,n,o),t(v,a,p),t(p,o,v),t(p,h,x),t(p,x,v),t(h,u,x),t(v,f,[0,.005,-.155]),t(v,[0,.005,-.155],o)}const i=[],c=[];for(const[r,p,v,h,x]of[[1,18,1,4,1.8],[26,22,-28,4,4.1],[-27,29,-45,5,.4]])for(let u=0;u<h;u++){const f=u*1.78+x;i.push(r+.82*Math.cos(f),p+.77*Math.sin(f),v+.97*Math.cos(2.1*f)),c.push(x+u*.29+u%2*.16,8.8+u*.83,6.4+u*.73,.3+u*.009)}const d=new Ge({attributes:{position:{size:3,data:e},roost:{size:3,data:new Float32Array(i),instanced:!0},orbit:{size:4,data:new Float32Array(c),instanced:!0}},instances:i.length/3}),s={weather:{value:[0,0]}},m=new Q(d,be({vertex:Fn,fragment:Tn,uniforms:s,cull:"none"}));return m.name="Swifts riding the thermals",m.cull=!1,{node:m,update(r,p){s.weather.value=[r,1-Math.abs(1-p)]},dispose(){d.dispose()}}}const Rt={fov:54,near:.12,far:480,position:[4,19,25],lookAt:[0,13.7,0]};function qn(){const e=new Q,t=kn(),a=xn(),o=Ln(),n=In();return e.add(t.node,a.root,o.root,n.node),{root:e,camera:Rt,lighting:{background:"#a7b2cc",sky:"#c1d8f0",ground:"#695842",sun:"#ffdda1",intensity:2,ambient:.76,position:[-42,16,-89]},lens:{bloom:.115,threshold:1.45,exposure:1,levels:4,samples:1,grain:0},update(i={},c=0,d=1,s){const m=i.x??4,r=i.y??19,p=i.z??25,v=i.time??c;if(s){const h=i.yaw??-.159,x=i.pitch??-.205,u=i.roll??0,f=Math.sin,w=Math.cos,y=[f(h)*w(x),f(x),-w(h)*w(x)],M=[w(h),0,f(h)],k=[-f(h)*f(x),w(x),w(h)*f(x)].map((_,g)=>_*w(u)+M[g]*f(u));s.perspective(d<.9?63:54,Math.max(.25,d),Rt.near,Rt.far),s.place([m,r,p],[m+y[0],r+y[1],p+y[2]],k),t.update(i,s,v,d)}a.update({...i,time:v}),o.update(i,v),n.update(v,i.sunBlend??i.sun??0)},dispose(){t.dispose(),o.dispose(),a.dispose(),n.dispose()}}}const D=(e,t,a)=>Math.min(a,Math.max(t,e)),Mt=e=>Math.atan2(Math.sin(e),Math.cos(e)),$e=(e,t,a,o)=>e+(t-e)*(1-Math.exp(-a*o)),He=e=>Number.isFinite(e)?D(e,-1,1):0,Ze=(e,t)=>Math.hypot(e.x-t.x,e.y-t.y,e.z-t.z),de=(e,t,a)=>({x:e,y:t,z:a}),Ee=[{id:"beacon",name:"Beacon House",x:0,y:12,z:0,radius:11,eye:5.3,focus:de(-2.65,16.4,.35)},{id:"falls",name:"Split Falls",x:30,y:16,z:-28,radius:13.4,eye:3.2,focus:de(28.1,15.8,-22)},{id:"gate",name:"Wind Gate",x:-29,y:21,z:-43,radius:10.7,eye:5,focus:de(-29,25.8,-43)}],Qt=e=>Ee.find(t=>t.id===e),Ao=[[[4,19,25],[-.4,13.7,.4]],[[-.5,16.5,13.3],[-2,15.4,.8]],[[-6.9,16.3,6],[-2.85,16.2,.3]],[[-7.6,17.1,-1.4],[-2.65,16.4,.4]],[[-4.2,20.3,-7.5],[6,15.5,-5]],[[7,19.4,-12.4],[25.3,15.9,-20.5]],[[22.3,14.1,-15.2],[27.8,14.9,-21.2]],[[33.3,15,-16.3],[29.5,16,-20.5]],[[42.3,21,-23],[30,17.6,-26]],[[37.8,23.3,-35.9],[28,18.4,-29.3]],[[18.2,25,-41.3],[-14,22.5,-35.9]],[[-8.2,27.8,-34.9],[-27.2,24,-41.6]],[[-24.6,25.6,-33.7],[-29,25.8,-43]],[[-28.8,25.4,-41.8],[-29.2,25.8,-54.5]],[[-29.5,25.8,-50.3],[-28,25,-58.5]],[[-40,30.3,-58.2],[-29.7,24.6,-43.7]],[[-53,31.4,-40.4],[-28.6,21.9,-37.7]],[[-43,24,-11.2],[-16.8,13.9,1.7]],[[-27.6,18.8,12],[-15.1,11.4,8.5]],[[-10.7,21.5,28.9],[-.6,13.7,.8]]],Oe=Ao.length,bt=(e,t)=>Ao[(e+Oe)%Oe][t];function Xe(e,t,a=0){const o=bt(e-1,a),n=bt(e,a),i=bt(e+1,a),c=bt(e+2,a),d=s=>.5*(2*n[s]+(-o[s]+i[s])*t+(2*o[s]-5*n[s]+4*i[s]-c[s])*t*t+(-o[s]+3*n[s]-3*i[s]+c[s])*t*t*t);return de(d(0),d(1),d(2))}const H=[];let ue=0;for(let e=0;e<Oe;e++)for(let t=0;t<20;t++){const a=Xe(e,t/20);H.length&&(ue+=Ze(a,H.at(-1))),H.push({...a,d:ue,u:e+t/20})}ue+=Ze(H.at(-1),H[0]);H.push({...H[0],d:ue,u:Oe});function ko(e){e=(e%ue+ue)%ue;let t=0,a=H.length-1;for(;a-t>1;){const s=a+t>>1;H[s].d<=e?t=s:a=s}const o=H[t],n=H[a],i=(e-o.d)/(n.d-o.d),c=o.u+i*(n.u-o.u),d=Math.min(Oe-1,Math.floor(c));return{position:Xe(d,c-d),focus:Xe(d,c-d,1)}}function jn(e){let t=0,a=1/0;for(let o=0;o<H.length-1;o++){const n=Ze(H[o],e);n<a&&(t=o,a=n)}return H[t].d}function Lo(e,t){const a=t.x-e.x,o=t.z-e.z;return{yaw:Math.atan2(a,-o),pitch:Math.atan2(t.y-e.y,Math.max(.001,Math.hypot(a,o)))}}function Fo(e){return Array.isArray(e)?[...new Set(e.filter(t=>Qt(t)))]:[]}function To(e=[]){const t=Xe(0,0),a=Lo(t,Xe(0,0,1)),o=Fo(e);return{...t,...a,time:0,roll:0,velocity:0,vx:0,vy:0,vz:0,lookYaw:0,lookPitch:0,paused:!1,mode:"tour",status:"Scenic flight",selected:"beacon",sun:0,sunBlend:0,wind:.4,speed:.43,visited:o,visitCount:0,lastVisit:null,visiting:null,dwell:0,travel:0,railDistance:0,orbitAngle:0,nearWater:0,waterPan:0,altitude:t.y,clearance:t.y}}function Wn(e,t,a){const o={...e};if(t==="free")o.mode="free",o.status="Free flight";else if(t==="tour")o.mode="tour",o.status="Scenic flight",o.railDistance=jn(o),o.lookYaw=0,o.lookPitch=0;else if(t==="destination"){const n=Qt(a);if(!n)return e;o.selected=n.id,o.mode="approach",o.status="Approaching "+n.name,o.lookYaw=0,o.lookPitch=0,o.orbitAngle=Math.atan2(o.z-n.z,o.x-n.x)}else if(t==="pause")o.paused=typeof a=="boolean"?a:!o.paused;else if(t==="restore")o.visited=Fo(a);else{if(t==="reset")return{...To(o.visited),speed:o.speed,sun:o.sun,sunBlend:o.sunBlend,wind:o.wind};if(t==="look"){if(!Number.isFinite(a?.yaw)||!Number.isFinite(a?.pitch))return e;o.mode="free",o.status="Free flight",o.lookYaw+=a.yaw,o.lookPitch=D(o.pitch+o.lookPitch+a.pitch,-1.08,1)-o.pitch}else if(Number.isFinite(a))if(t==="speed"||t==="wind")o[t]=D(a,0,1);else if(t==="sun")o.sun=D(Math.round(a),0,2),o.paused&&(o.sunBlend=o.sun);else return e;else return e}return o}function Ut(e,t,a){const o=a(e,t);let n=Number.isFinite(o)?o+.92:-1/0;return Math.abs(e+2.85)<2.25&&Math.abs(t-.3)<1.68&&(n=Math.max(n,19.7)),Math.abs(t+43)<.82&&Math.abs(Math.abs(e+29)-2.35)<.74&&(n=Math.max(n,28.8)),n}function Dn(e,t,a){const o=e.x,n=e.y,i=e.z;let c=D(e.x+e.vx*t,-119,119),d=D(e.z+e.vz*t,-169,82);const s=Ut(c+e.vx*.6,d+e.vz*.6,a);Number.isFinite(s)&&s>e.y-.5&&(e.vy=Math.max(e.vy,D((s+.55-e.y)*2,0,15)));let m=Ut(c,d,a);m>e.y+Math.max(.21,e.vy*t+.08)&&(c=e.x,d=e.z,e.vx*=.83,e.vz*=.83,e.vy=Math.max(e.vy,4.5),m=Ut(c,d,a)),e.x=c,e.z=d,e.y=D(Math.max(e.y+e.vy*t,m),2.4,68),e.altitude=e.y,e.clearance=Number.isFinite(m)?e.y-m+.92:e.y-2.4;const r=Math.hypot(e.x-o,e.y-n,e.z-i);e.travel+=r,e.velocity=r/t,(c===-119&&e.vx<0||c===119&&e.vx>0)&&(e.vx=0),(d===-169&&e.vz<0||d===82&&e.vz>0)&&(e.vz=0),(e.y===68&&e.vy>0||e.y<=Math.max(2.4,m)&&e.vy<0)&&(e.vy=0)}function Vn(e,t,a){const o=2.9+5.3*e.speed,n=e.yaw,i=He(a.forward),c=He(a.right),d=He(a.lift),s=He(a.yaw),m=He(a.pitch);(i||c||d||s||m)&&(e.mode="free",e.status="Free flight");let r,p,v,h,x;if(e.mode==="free"){const f=1-Math.exp(-22*t),w=e.lookYaw*f,y=e.lookPitch*f;e.lookYaw-=w,e.lookPitch-=y,e.yaw=Mt(e.yaw+s*t*1.4+w),e.pitch=D(e.pitch+m*t*1.16+y,-1.08,1);const M=(2.8+10.8*e.speed)*(a.boost?1.85:1),b=Math.cos(e.yaw),k=Math.sin(e.yaw),_=Math.cos(e.pitch),g=i*k*_+c*b,z=-i*b*_+c*k,C=i*Math.sin(e.pitch)+d,N=M/Math.max(1,Math.hypot(g,C,z));r=N*g,p=N*C,v=N*z,h=3.45,x=.14*c+.12*s+.072*w/t}else{let f,w,y=de(0,0,0),M=o*1.8;if(e.mode==="tour"){e.railDistance=(e.railDistance+t*o)%ue;const z=ko(e.railDistance),C=ko(e.railDistance+.25);f=z.position,w=z.focus,y=de((C.position.x-f.x)*4*o,(C.position.y-f.y)*4*o,(C.position.z-f.z)*4*o)}else{const z=Qt(e.selected);e.mode==="orbit"&&(e.orbitAngle+=t*(.095+.12*e.speed));const C=e.orbitAngle;if(f=de(z.x+z.radius*Math.cos(C),z.y+z.eye+.76*Math.sin(2*C+.7),z.z+z.radius*Math.sin(C)),e.mode==="approach"&&(M=Math.min(12.5+4.6*e.speed,3.4+Ze(e,f)*1.4),Ze(e,f)<1.15&&(e.mode="orbit",e.status="Circling "+z.name)),e.mode==="orbit"){const N=.095+.12*e.speed;y=de(-z.radius*Math.sin(C)*N,1.52*Math.cos(2*C+.7)*N,z.radius*Math.cos(C)*N)}w=z.focus}const b=Lo(e,w),k=Mt(b.yaw-e.yaw),_=b.pitch-e.pitch;e.yaw=Mt(e.yaw+D(k*2.45,-1.16,1.16)*t),e.pitch=D(e.pitch+D(_*2.25,-.82,.82)*t,-1.08,1),r=y.x+(f.x-e.x)*1.65,p=y.y+(f.y-e.y)*1.65,v=y.z+(f.z-e.z)*1.65;const g=Math.min(1,M/Math.max(.001,Math.hypot(r,p,v)));r*=g,p*=g,v*=g,h=3.3,x=.14*Mt(e.yaw-n)/t}const u=.055*e.wind*Math.sin(.77*e.time+.028*e.z);e.roll=$e(e.roll,D(x+u,-.25,.25),2.6,t),e.vx=$e(e.vx,r,h,t),e.vy=$e(e.vy,p,h,t),e.vz=$e(e.vz,v,h,t)}function Rn(e,t){const a=Ee.find(o=>!e.visited.includes(o.id)&&Math.hypot(e.x-o.x,e.z-o.z)<o.radius+1.4&&Math.abs(e.y-(o.y+o.eye))<7.4);if(!a){e.dwell=0,e.visiting=null;return}e.visiting!==a.id&&(e.visiting=a.id,e.dwell=0),e.dwell+=t,e.dwell>.32&&(e.visited=[...e.visited,a.id],e.visitCount++,e.lastVisit=a.id,e.dwell=0)}function Un(e){let t=0,a=0;for(const o of Eo){const n=o.x-e.x,i=o.z-e.z,c=e.y-D(e.y,o.y-o.drop,o.y),d=Math.hypot(n,c,i),s=o.width/2.1/(1+.0095*d*d);t+=s,a+=s*(n*Math.cos(e.yaw)+i*Math.sin(e.yaw))/Math.max(1,d)}e.nearWater=D(t,0,1),e.waterPan=D(a/Math.max(.001,t),-.82,.82)}function Bn(e,t,a={},o=Oa){if(e.paused||!Number.isFinite(t)||t<=0)return e;const n={...e},i=Math.min(.25,t),c=Math.max(1,Math.ceil(i*60-1e-8)),d=i/c;for(let s=0;s<c;s++)n.time+=d,n.sunBlend=$e(n.sunBlend,n.sun,2.8,d),Vn(n,d,a),Dn(n,d,o),Rn(n,d);return Un(n),n}const Me=24e3,Io="The Cloudward Isles",Bt=new Map;function Ht(e,t){return Bt.has(e)||Bt.set(e,Ye.sound(t(),{name:e,bus:Io,sampleRate:Me,gap:0})),Bt.get(e)}function qo(e,t){const a=Math.floor(.24*Me),o=Math.round(e*Me),n=Xt({layers:t.map(c=>({...c,time:(o+a)/Me,attack:.002,release:.002}))},Me),i=n.slice(0,o);for(let c=0;c<a;c++){const d=c/a*Math.PI*.5;i[c]=n[o+c]*Math.cos(d)+i[c]*Math.sin(d)}return i}const Hn=()=>qo(4.3,[{wave:"noise",seed:801,freq:1090,highpass:61,filter:310,volume:.25},{wave:"noise",seed:8807,highpass:510,filter:2150,volume:.15},{wave:"noise",seed:608,freq:218,highpass:38,filter:125,volume:.08}]),Yn=()=>qo(3.6,[{wave:"noise",seed:410,freq:1100,filter:380,highpass:67,volume:.44},{wave:"noise",seed:149,filter:5870,highpass:750,volume:.41},{wave:"noise",seed:1418,freq:7200,filter:2790,highpass:1100,volume:.2}]),$n=[[[1600,2440,0,.15],[2040,1630,.18,.13],[1950,2860,.52,.13]],[[450,462,0,.45],[684,687,.53,.38]],[[385,272,0,.33],[290,272,.52,.3],[260,254,.91,.39]]];function Gn(e){return Xt({layers:$n[e].map(([t,a,o,n])=>({wave:"sine",freq:[t,a],at:o,time:n,vibrato:[e===0?.63:.16,e===0?11:4],attack:e===0?.043:.11,release:n*.53,volume:e===0?.22:.24,noise:e===1?.06:.018,filter:e===0?4900:1700}))},Me)}const jo={beacon:369.99,falls:554.37,gate:246.94};function Kn(e){const t=jo[e];return Xt({layers:[{wave:"triangle",freq:t,time:1.42,filter:[1850,510],attack:.032,release:1.28,volume:.4},{wave:"sine",freq:t*2.015,time:.77,at:.015,attack:.024,release:.68,volume:.19},{wave:"sine",freq:t*1.499,time:1.36,at:.28,attack:.065,release:1.2,volume:.21}]},Me)}function Co(e,t,a,o){Math.abs(e.volume-t)>.002&&(e.volume=t),Math.abs(e.pan-a)>.009&&(e.pan=a),Math.abs(e.rate-o)>.008&&(e.rate=o)}function Zn(){const e=Ye.bus(Io),t=new Set;let a,o,n,i=!0,c=!1,d=null,s=0,m=0,r=-1,p=0;function v(){a?.stop(.09),o?.stop(.09),a=null,o=null;for(const y of t)y.stop(.08);t.clear()}function h(y,M,b,k){const _=Ht(y,M).play({volume:b,pan:k});t.add(_),_.ended.then(()=>t.delete(_))}function x(y,M){const b=M||y.paused;if(e.muted!==b&&(e.muted=b),b||Ye.state!=="running"){a&&v(),m=y.visitCount,p=y.time+.65;return}a||(a=Ht("Trade wind",Hn).play({loop:!0,pan:.01,volume:.14,fadeIn:.13}),o=Ht("Cascades",Yn).play({loop:!0,pan:.01,volume:.01,fadeIn:.18}),p=y.time+.65);const k=(1+Math.sin(y.time*.48+.014*y.z))*.5,_=y.sunBlend,g=Math.min(1,Math.max(0,y.y/56)),z=Math.min(1,y.velocity/15);if(Co(a,.085+.22*y.wind+.07*g+.14*z+.04*k,.29*Math.sin(y.time*.21+y.yaw),.76+.19*y.wind+.12*g+.18*z+.06*Math.sin(_*Math.PI/2)),Co(o,.022+.65*Math.pow(y.nearWater,1.22),y.waterPan,.94+.054*k),y.visitCount>m&&jo[y.lastVisit]&&h(y.lastVisit+" signal",()=>Kn(y.lastVisit),.34,.1),(y.time<s||r>=0&&r!==y.sun)&&(p=y.time+.35),y.time>=p){const C=["Dawn swift","Noon reed","Evening dove"][y.sun];h(C,()=>Gn(y.sun),.2*(1-.4*y.nearWater),.48*Math.cos(.31*y.time)),p=y.time+8.5+2.6*y.sun+1.65*Math.sin(.62*y.time)}m=y.visitCount,s=y.time,r=y.sun}function u(y,M=!1){c||!y||(n=y,i=M,!M&&!y.paused&&Ye.state==="waiting"&&globalThis.navigator?.userActivation?.hasBeenActive&&f(),x(y,M))}function f(){return c?Promise.resolve(!1):(d||(d=Ye.unlock().then(y=>c?!1:(n&&x(n,i),y==="running")).catch(()=>!1).finally(()=>{d=null})),d)}function w(){c=!0,v(),n=null}return{wake:f,update:u,dispose:w}}function is({children:e}={}){return qa(()=>{const t="clarity.cloudward.log.1";function a(){try{const l=JSON.parse(localStorage.getItem(t));return Array.isArray(l)?l:[]}catch{return[]}}function o(l){try{localStorage.setItem(t,JSON.stringify(l))}catch{}}const n=["First light","High sun","Afterglow"],i=["N","NE","E","SE","S","SW","W","NW"],c=l=>(l+48)/94*100,d=l=>(l+62)/96*100,s=Re(To(a())),m=Re(!1),r=Re(!1),p=Re(!Mo.peek()),v=Re(""),h=Zn(),x=new URLSearchParams(location.search).has("gpu");let u=new Set,f=null,w=null,y=null,M=null,b=0;const k=Ue(()=>(Math.round(s.get().yaw*180/Math.PI)%360+360)%360),_=Ue(()=>i[Math.round(k.get()/45)%8]),g=Ue(()=>Ee.find(l=>l.id===s.get().selected)||Ee[0]),z=Ue(()=>Math.round(Math.hypot(s.get().x-g.get().x,s.get().y-g.get().y,s.get().z-g.get().z)));function C(l){v.set(l),clearTimeout(b),b=setTimeout(()=>{v.set("")},2500)}function N(){u.clear(),f=null,w=null,y=null}function q(){Ya(!p.get()),p.set(!Mo.peek()),p.get()&&h.wake(),h.update(s.get(),!p.get())}function T(){N(),r.set(!0),document.querySelector(".flight-map").showModal()}function L(){document.querySelector(".flight-map")?.close(),r.set(!1)}function pe(){N(),document.querySelector('.study-notes[aria-label="Field notes"]').showModal()}function ae(){Ha("the-cloudward-isles")&&C("Still saved")}function se(l){const E=document.hidden||r.get()||!!document.querySelector('.study-notes[aria-label="Field notes"]')?.open;if(!E){const R=s.get().visited.length,S=j=>u.has(j)?1:0,Z={forward:S("KeyW")-S("KeyS")+(w?.y||0),right:S("KeyD")-S("KeyA")+(w?.x||0),lift:S("KeyR")-S("KeyF")+(y?.dir||0),yaw:S("ArrowRight")-S("ArrowLeft"),pitch:S("ArrowUp")-S("ArrowDown"),boost:u.has("ShiftLeft")||u.has("ShiftRight")};if(s.set(Bn(s.get(),l,Z)),s.get().visited.length>R){o(s.get().visited);const j=Ee.find(xe=>xe.id===s.get().visited.at(-1));j&&C(j.name+" entered in the flight log")}}h.update(s.get(),E||!p.get())}function ie(l){if(!(document.querySelector('.study-notes[aria-label="Field notes"]')?.open||r.get())){if(l.key==="Escape"){m.set(!1),N();return}if(l.target.closest(".study-input")){if(l.code==="Space"){l.preventDefault(),l.repeat||$("pause");return}if(l.code==="KeyM"){l.repeat||T();return}["KeyW","KeyS","KeyA","KeyD","KeyR","KeyF","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","ShiftLeft","ShiftRight"].includes(l.code)&&(l.preventDefault(),s.get().paused&&$("pause",!1),u.add(l.code))}}}function he(l){u.delete(l.code)}function Je(l){l.button!==0||f||(l.currentTarget.setPointerCapture(l.pointerId),f={id:l.pointerId,x:l.clientX,y:l.clientY},p.get()&&h.wake())}function Qe(l){if(f?.id!==l.pointerId)return;const E=l.clientX-f.x,R=l.clientY-f.y;!E&&!R||(Ae(),$("look",{yaw:E*.004,pitch:-R*.004}),f={id:l.pointerId,x:l.clientX,y:l.clientY})}function me(l){f?.id===l.pointerId&&(f=null)}function Wo(l){l.button===0&&(Ae(),l.currentTarget.setPointerCapture(l.pointerId),w={id:l.pointerId,x:0,y:0},eo(l))}function eo(l){if(w?.id!==l.pointerId)return;const E=l.currentTarget.getBoundingClientRect(),R=(l.clientX-E.left-E.width/2)/(E.width*.39),S=(E.top+E.height/2-l.clientY)/(E.height*.39),Z=Math.max(1,Math.hypot(R,S));w={id:l.pointerId,x:R/Z,y:S/Z},l.currentTarget.style.setProperty("--jx",R/Z*17+"px"),l.currentTarget.style.setProperty("--jy",-S/Z*17+"px")}function _t(l){w?.id===l.pointerId&&(w=null,l.currentTarget.style.setProperty("--jx","0px"),l.currentTarget.style.setProperty("--jy","0px"))}function to(l,E){l.button===0&&(Ae(),l.currentTarget.setPointerCapture(l.pointerId),y={id:l.pointerId,dir:E})}function ze(l){y?.id===l.pointerId&&(y=null)}function $(l,E){s.set(Wn(s.get(),l,E)),(l==="tour"||l==="reset"||l==="pause")&&N()}function oo(l){N(),$("destination",l),s.get().paused&&$("pause",!1),L()}function Ae(){$("free"),s.get().paused&&$("pause",!1)}const Do=Ua({series:"Flight studies",sound:p,toggleSound:q,notes:pe}),Vo=Ra({builder:qn,picture:s,clock:Ue(()=>s.get().time),label:"Sunlit floating islands, waterfalls and rolling clouds",failureMessage:"Enable graphics acceleration and reload to fly through the isles."}),ee=document.createElement("div");ee.className="study-input",ee.setAttribute("role","group"),ee.setAttribute("tabindex","0"),ee.setAttribute("aria-label","Flight deck. Drag to look. Use W A S D to fly, R and F to rise and descend."),ee.addEventListener("pointerdown",l=>{Je(l)}),ee.addEventListener("pointermove",l=>{Qe(l)}),ee.addEventListener("pointerup",l=>{me(l)}),ee.addEventListener("pointercancel",l=>{me(l)}),ee.addEventListener("lostpointercapture",l=>{me(l)});const Ro=document.createElement("i"),Uo=U(()=>s.get().paused?"Paused":s.get().status),et=document.createElement("span");et.className="study-status",et.appendChild(Ro),et.appendChild(Uo);const Bo=U(()=>_.get()),Ho=document.createTextNode(" "),Yo=U(()=>String(k.get()).padStart(3,"0")),$o=document.createTextNode("° "),Go=document.createTextNode("·"),ao=document.createElement("b");ao.appendChild(Go);const Ko=document.createTextNode(" "),Zo=U(()=>Math.round(s.get().y)),Oo=document.createTextNode(" m"),te=document.createElement("span");te.className="flight-reading",te.appendChild(Bo),te.appendChild(Ho),te.appendChild(Yo),te.appendChild($o),te.appendChild(ao),te.appendChild(Ko),te.appendChild(Zo),te.appendChild(Oo);const no=document.createElement("span");W(()=>jt(no,s.get().paused?"play-mark":"pause-mark"));const Le=document.createElement("button");Le.className="study-icon",W(()=>{X(Le,"aria-label",s.get().paused?"Resume flight":"Pause flight")}),Le.addEventListener("click",l=>{$("pause")}),Le.appendChild(no);const so=document.createElement("span");so.className="frame-mark";const Fe=document.createElement("button");Fe.className="study-icon",W(()=>{X(Fe,"aria-label",m.get()?"Show controls":"Focus view")}),Fe.addEventListener("click",l=>{m.set(!m.get())}),Fe.appendChild(so);const tt=document.createElement("div");tt.className="view-tools",tt.appendChild(Le),tt.appendChild(Fe);const Te=document.createElement("div");Te.className="study-topline",Te.appendChild(et),Te.appendChild(te),Te.appendChild(tt);const Xo=document.createTextNode("An airborne atlas"),Nt=document.createElement("p");Nt.className="study-latin",Nt.appendChild(Xo);const Jo=document.createTextNode("The Cloudward Isles"),Qo=document.createTextNode("."),io=document.createElement("span");io.appendChild(Qo);const Et=document.createElement("h1");Et.appendChild(Jo),Et.appendChild(io);const ea=U(()=>s.get().mode==="free"?"Drag to look. Fly with WASD or the touch controls.":"Follow the air current, or chart a course of your own."),ro=document.createElement("p");ro.appendChild(ea);const Ie=document.createElement("div");Ie.className="study-caption",Ie.appendChild(Nt),Ie.appendChild(Et),Ie.appendChild(ro);const ta=xo(()=>s.get().mode==="free",()=>{const l=document.createElement("i"),E=document.createElement("div");E.className="flight-stick",E.setAttribute("role","group"),E.setAttribute("aria-label","Touch flight joystick"),E.addEventListener("pointerdown",P=>{Wo(P)}),E.addEventListener("pointermove",P=>{eo(P)}),E.addEventListener("pointerup",P=>{_t(P)}),E.addEventListener("pointercancel",P=>{_t(P)}),E.addEventListener("lostpointercapture",P=>{_t(P)}),E.appendChild(l);const R=document.createTextNode("↑"),S=document.createElement("button");S.setAttribute("aria-label","Climb"),S.addEventListener("pointerdown",P=>{to(P,1)}),S.addEventListener("pointerup",P=>{ze(P)}),S.addEventListener("pointercancel",P=>{ze(P)}),S.addEventListener("lostpointercapture",P=>{ze(P)}),S.appendChild(R);const Z=document.createTextNode("↓"),j=document.createElement("button");j.setAttribute("aria-label","Descend"),j.addEventListener("pointerdown",P=>{to(P,-1)}),j.addEventListener("pointerup",P=>{ze(P)}),j.addEventListener("pointercancel",P=>{ze(P)}),j.addEventListener("lostpointercapture",P=>{ze(P)}),j.appendChild(Z);const xe=document.createElement("div");xe.className="altimeter",xe.appendChild(S),xe.appendChild(j);const ft=document.createElement("div");return ft.className="pilot-touch",ft.appendChild(E),ft.appendChild(xe),xt(ft)}),oa=document.createTextNode("Flight chart "),aa=document.createTextNode("↗"),lo=document.createElement("span");lo.appendChild(aa);const qe=document.createElement("button");qe.className="map-toggle",qe.addEventListener("click",l=>{T()}),qe.appendChild(oa),qe.appendChild(lo);const St=document.createElement("div");St.className="study-views",St.appendChild(qe);const na=xo(()=>!!v.get(),()=>{const l=U(()=>v.get()),E=document.createElement("span");return E.setAttribute("role","status"),E.className="study-toast",E.appendChild(l),xt(E)}),oe=document.createElement("section");oe.className="study-stage",oe.setAttribute("aria-label","Live sky archipelago"),oe.appendChild(Vo),oe.appendChild(ee),oe.appendChild(Te),oe.appendChild(Ie),oe.appendChild(ta),oe.appendChild(St),oe.appendChild(na);const sa=document.createTextNode("Pilot"),co=document.createElement("h2");co.appendChild(sa);const ia=document.createTextNode("Guided tour"),ot=document.createElement("button");W(()=>{X(ot,"aria-pressed",s.get().mode==="tour"?"true":"false")}),ot.addEventListener("click",l=>{$("tour")}),ot.appendChild(ia);const ra=document.createTextNode("Free flight"),at=document.createElement("button");W(()=>{X(at,"aria-pressed",s.get().mode==="free"?"true":"false")}),at.addEventListener("click",l=>{Ae()}),at.appendChild(ra);const nt=document.createElement("div");nt.className="button-row",nt.appendChild(ot),nt.appendChild(at);const la=document.createTextNode("Flight log · "),ca=U(()=>s.get().visited.length),da=document.createTextNode("/3"),je=document.createElement("button");je.addEventListener("click",l=>{T()}),je.appendChild(la),je.appendChild(ca),je.appendChild(da);const Pt=document.createElement("div");Pt.className="dock-links",Pt.appendChild(je);const We=document.createElement("div");We.className="dock-cell",We.appendChild(co),We.appendChild(nt),We.appendChild(Pt);const ua=document.createTextNode("Sky light"),uo=document.createElement("h2");uo.appendChild(ua);const pa=yo(()=>n,null,(l,E)=>{const R=U(()=>l.get()),S=document.createElement("button");return W(()=>{X(S,"aria-pressed",s.get().sun===E.get()?"true":"false")}),S.addEventListener("click",Z=>{$("sun",E.get())}),S.appendChild(R),xt(S)}),At=document.createElement("div");At.className="sky-palette",At.appendChild(pa);const st=document.createElement("div");st.className="dock-cell",st.appendChild(uo),st.appendChild(At);const ha=document.createTextNode("Airspeed"),po=document.createElement("h2");po.appendChild(ha);const ma=U(()=>Math.round(s.get().velocity*10)/10),fa=document.createTextNode(" m/s"),Lt=document.createElement("output");Lt.appendChild(ma),Lt.appendChild(fa);const it=document.createElement("div");it.className="control-line",it.appendChild(po),it.appendChild(Lt);const fe=document.createElement("input");fe.setAttribute("aria-label","Airspeed"),fe.setAttribute("type","range"),fe.setAttribute("min","0"),fe.setAttribute("max","100"),W(()=>{go(fe,"value",Math.round(s.get().speed*100))}),fe.addEventListener("input",l=>{$("speed",Number(l.target.value)/100)});const rt=document.createElement("div");rt.className="dock-cell",rt.appendChild(it),rt.appendChild(fe);const va=document.createTextNode("Wind"),ho=document.createElement("h2");ho.appendChild(va);const xa=U(()=>Math.round(s.get().wind*100)),ya=document.createTextNode("%"),Ft=document.createElement("output");Ft.appendChild(xa),Ft.appendChild(ya);const lt=document.createElement("div");lt.className="control-line",lt.appendChild(ho),lt.appendChild(Ft);const ve=document.createElement("input");ve.setAttribute("aria-label","Wind"),ve.setAttribute("type","range"),ve.setAttribute("min","0"),ve.setAttribute("max","100"),W(()=>{go(ve,"value",Math.round(s.get().wind*100))}),ve.addEventListener("input",l=>{$("wind",Number(l.target.value)/100)});const ct=document.createElement("div");ct.className="dock-cell",ct.appendChild(lt),ct.appendChild(ve);const ga=document.createTextNode("Save still "),wa=document.createTextNode("↓"),mo=document.createElement("span");mo.appendChild(wa);const ke=document.createElement("button");ke.className="save-still",ke.setAttribute("aria-label","Save still"),ke.addEventListener("click",l=>{ae()}),ke.appendChild(ga),ke.appendChild(mo);const Tt=document.createElement("div");Tt.className="dock-cell photo-cell",Tt.appendChild(ke);const re=document.createElement("section");re.className="study-dock",re.setAttribute("aria-label","Flight controls"),re.appendChild(We),re.appendChild(st),re.appendChild(rt),re.appendChild(ct),re.appendChild(Tt);const Ma=document.createTextNode("Navigation"),It=document.createElement("span");It.className="study-label",It.appendChild(Ma);const ba=document.createTextNode("×"),dt=document.createElement("button");dt.setAttribute("aria-label","Close chart"),dt.addEventListener("click",l=>{L()}),dt.appendChild(ba);const ut=document.createElement("div");ut.className="notes-line",ut.appendChild(It),ut.appendChild(dt);const za=document.createTextNode("Flight chart"),fo=document.createElement("h2");fo.appendChild(za);const ka=document.createTextNode("Select an island to fly there. Pass nearby to enter it in your log."),vo=document.createElement("p");vo.appendChild(ka);const Ca=document.createTextNode("N ↑"),qt=document.createElement("span");qt.className="north-mark",qt.appendChild(Ca);const _a=yo(()=>Ee,null,(l,E)=>{const R=document.createElement("i"),S=U(()=>l.get().name),Z=document.createElement("span");Z.appendChild(S);const j=document.createElement("button");return W(()=>{X(j,"aria-label","Fly to "+l.get().name)}),W(()=>jt(j,"isle-pin"+(s.get().visited.includes(l.get().id)?" charted":""))),W(()=>wo(j,"left:"+c(l.get().x)+"%;top:"+d(l.get().z)+"%")),j.addEventListener("click",xe=>{oo(l.get().id)}),j.appendChild(R),j.appendChild(Z),xt(j)}),pt=document.createElement("i");pt.className="pilot-pin",pt.setAttribute("aria-label","Your position"),W(()=>wo(pt,"left:"+Math.max(2,Math.min(98,c(s.get().x)))+"%;top:"+Math.max(2,Math.min(98,d(s.get().z)))+"%;transform:translate(-50%,-50%) rotate("+k.get()+"deg)"));const De=document.createElement("div");De.className="archipelago-chart",De.appendChild(qt),De.appendChild(_a),De.appendChild(pt);const Na=document.createTextNode("Charted "),Ea=U(()=>s.get().visited.length),Sa=document.createTextNode(" / 3"),ht=document.createElement("span");ht.appendChild(Na),ht.appendChild(Ea),ht.appendChild(Sa);const Pa=U(()=>g.get().name),Aa=document.createTextNode(" · "),La=U(()=>z.get()),Fa=document.createTextNode(" m"),Ve=document.createElement("span");Ve.appendChild(Pa),Ve.appendChild(Aa),Ve.appendChild(La),Ve.appendChild(Fa);const mt=document.createElement("div");mt.className="map-log",mt.appendChild(ht),mt.appendChild(Ve);const Ce=document.createElement("article");Ce.appendChild(ut),Ce.appendChild(fo),Ce.appendChild(vo),Ce.appendChild(De),Ce.appendChild(mt);const _e=document.createElement("dialog");_e.className="study-notes flight-map",_e.setAttribute("aria-label","Flight chart"),_e.addEventListener("close",l=>{r.set(!1)}),_e.addEventListener("click",l=>{l.target===l.currentTarget&&L()}),_e.appendChild(Ce);const Ta=Ba({title:"The Cloudward Isles",text:"Fly between three inhabited shelves of rock above a moving cloud deck. The guided tour passes their landmarks. On the flight chart, choose a destination for an approach and a slow orbit. Your flight log stays in this browser.",keys:"Focus the scene to fly. W and S control forward and reverse, A and D strafe, R and F change altitude. Arrow keys look around, Shift boosts, Space pauses, and M opens the chart. On touch screens use the flight stick, altitude arrows and a drag to look.",source:"https://x.com/prasenx/status/2125637810011201981",author:"Sky Islands by Prasenjit",sibling:"/demos/DandelionPost.html",siblingName:"Dandelion Post",gpu:x}),G=document.createElement("article");return W(()=>jt(G,"study cloudward"+(m.get()?" quiet-view":""))),W(()=>{X(G,"data-mode",s.get().mode)}),W(()=>{X(G,"data-sun",s.get().sun)}),W(()=>{X(G,"data-selected",s.get().selected)}),W(()=>{X(G,"data-visits",s.get().visited.length)}),W(()=>{X(G,"data-altitude",s.get().y.toFixed(1))}),G.appendChild(Do),G.appendChild(oe),G.appendChild(re),G.appendChild(_e),G.appendChild(Ta),ja(()=>{M=Va(se),window.addEventListener("keydown",ie),window.addEventListener("keyup",he),window.addEventListener("blur",N),document.addEventListener("visibilitychange",N)}),Wa(()=>{M?.(),clearTimeout(b),h.dispose(),window.removeEventListener("keydown",ie),window.removeEventListener("keyup",he),window.removeEventListener("blur",N),document.removeEventListener("visibilitychange",N)}),G.__clarity_ai__={component:"Experience",readable:{flight:()=>{const l=vt(s.get());return ye({type:"read",component:"Experience",field:"flight",value:l}),l},chart:()=>{const l=vt(r.get());return ye({type:"read",component:"Experience",field:"chart",value:l}),l}},snapshot:()=>{const l={flight:vt(s.get()),chart:vt(r.get())};return ye({type:"snapshot",component:"Experience",value:l}),l},read(l){if(Object.prototype.hasOwnProperty.call(this.readable,l))return this.readable[l]();Da("Experience",l,"read")},actionable:{act:(...l)=>(ye({type:"act",component:"Experience",action:"act",args:l}),Wt(()=>$(...l))),go:(...l)=>(ye({type:"act",component:"Experience",action:"go",args:l}),Wt(()=>oo(...l))),enterFree:(...l)=>(ye({type:"act",component:"Experience",action:"enterFree",args:l}),Wt(()=>Ae(...l)))},act(l,...E){if(Object.prototype.hasOwnProperty.call(this.actionable,l))return this.actionable[l](...E);throw ye({type:"unknown_action",component:"Experience",action:l}),new Error("[Clarity AI] Unknown action '"+l+"' on Experience. Declared: act, go, enterFree")},params:{act:["id","val"],go:["id"],enterFree:[]},batch(l){return l(this)},forbidden:[]},G},"Experience")}export{is as Experience,is as default};
