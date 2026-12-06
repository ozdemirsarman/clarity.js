import{G as O,N as T,r as tt,a as ot}from"./Scene-DoSXU_Wf.js";import{w as et,V as st}from"./works-DPVfRdNy.js";import{s as it,v as nt,p as at}from"./graphics-BXfy5bke.js";import"./World-xJ075lIt.js";import"./audio-C4-km5kM.js";const f=Math.PI*2,V=Math.PI,q=(t,s=0,n=1)=>Math.max(s,Math.min(n,t)),Y=(t,s,n)=>t+(s-t)*n,N=(t,s)=>[t[0]+s[0],t[1]+s[1],t[2]+s[2]],E=(t,s)=>[t[0]-s[0],t[1]-s[1],t[2]-s[2]],w=(t,s)=>[t[0]*s,t[1]*s,t[2]*s],ct=(t,s)=>t[0]*s[0]+t[1]*s[1]+t[2]*s[2],A=(t,s)=>[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]],z=t=>w(t,1/(Math.hypot(...t)||1)),F=(t,s,n)=>[Y(t[0],s[0],n),Y(t[1],s[1],n),Y(t[2],s[2],n)];function rt(t){let s=(Number(t)||0)>>>0;return()=>(s=1664525*s+1013904223>>>0,s/4294967296)}function Z(t,s){const n=z(E(t(s+4e-4),t(s-4e-4))),p=z(A([0,0,1],n)),v=z(A(n,p));return{p:t(s),axis:n,up:p,face:v}}function j(t,s,n,p=1){return N(t.p,N(w(t.up,s*Math.cos(n)),w(t.face,s*Math.sin(n)*p)))}function Q(t,s,n=1){return z(N(w(t.up,Math.cos(s)),w(t.face,Math.sin(s)/n)))}class H{constructor(){this.pos=[],this.norm=[],this.albedo=[],this.detail=[],this.tris=[]}patch(s,n,p,v,u,{loopU:c=!1,loopV:l=!1,flip:y=!1}={}){const g=this.pos.length/3,d=[];for(let e=0;e<=n;e++)for(let i=0;i<=s;i++)d.push(p(i/s,e/n));const o=(e,i)=>d[i*(s+1)+e];for(let e=0;e<=n;e++)for(let i=0;i<=s;i++){const h=i/s,r=e/n,a=E(o(i===s?c?1:s:i+1,e),o(i?i-1:c?s-1:0,e)),m=E(o(i,e===n?l?1:n:e+1),o(i,e?e-1:l?n-1:0)),M=z(y?A(m,a):A(a,m)),x=o(i,e),b=v(h,r);if(this.pos.push(...x),this.norm.push(...M),this.albedo.push(b[0],b[1],b[2],b[3]??1),this.detail.push(u,h,r,b[4]??0),i<s&&e<n){const C=g+e*(s+1)+i,k=C+1,P=C+s+1,I=P+1;y?this.tris.push(C,P,k,k,P,I):this.tris.push(C,k,P,k,I,P)}}}geometry(){return new O({attributes:{position:{size:3,data:Float32Array.from(this.pos)},normal:{size:3,data:Float32Array.from(this.norm)},pigment:{size:4,data:Float32Array.from(this.albedo)},anatomy:{size:4,data:Float32Array.from(this.detail)}},index:Uint32Array.from(this.tris)})}}class ht{constructor(s){this.template=s,this.anchors=[],this.x=[],this.y=[],this.z=[],this.colors=[]}put(s,n,p,v,u,c,l,y,g){const d=z(n),o=g||(Math.abs(d[1])>.88?[1,0,0]:[0,1,0]),e=z(E(o,w(d,ct(o,d)))),i=z(A(e,d));this.anchors.push(...s,y),this.x.push(...w(e,p)),this.y.push(...w(d,v)),this.z.push(...w(i,u)),this.colors.push(c[0],c[1],c[2],l)}geometry(){const{attributes:s,index:n}=this.template,p=(v,u)=>({size:u,instanced:!0,data:Float32Array.from(v)});return new O({instances:this.anchors.length/4,attributes:{...s,anchor:p(this.anchors,4),axisX:p(this.x,3),axisY:p(this.y,3),axisZ:p(this.z,3),coat:p(this.colors,4)},index:n})}}function lt(t,s,n){const p=new H,v=(c,l)=>{if(t==="scale"){const d=f*c,o=Math.pow(Math.max(1e-4,Math.sin(V*Math.pow(l,1.18))),.64);return[Math.cos(d)*o,l,.15*o*Math.sin(d)+.23*Math.sin(l*V)-.31*l*l]}const y=c*f;let g;return t==="club"?g=.22*(1-l)+.22+.61*Math.pow(Math.max(0,Math.sin(Math.PI*q((l-.47)/.53))),.78):t==="pearl"?g=Math.pow(Math.max(1e-6,Math.sin(V*Math.pow(l,.78))),.66):g=Math.max(.006,1-l)**.53*(.84+.16*Math.sin(l*V)),t==="club"&&(g*=Math.min(1,(1-l)*18+.005)),[Math.cos(y)*g+.31*l*l,l,Math.sin(y)*g+.16*l*l]};p.patch(s,n,v,()=>[1,1,1],0,{loopU:!0});const u=p.geometry();return{attributes:{position:u.attributes.position,normal:u.attributes.normal,anatomy:u.attributes.anatomy},index:u.index.data}}const R=`
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 rhythm;
out vec3 vWorld,vN,vLocal;
out vec4 vColor,vForm;
vec3 breathe(vec3 p){
 float t=rhythm.x,amount=rhythm.y;float wave=sin(p.x*2.7+p.z*.9+t*1.04+rhythm.z);
 float b=amount*(.65+.35*sin(t*.31+rhythm.z));
 float a=b*(.085*wave+.026*sin(p.y*5.-t*.72));
 float c=cos(a),s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;
 p.y+=b*.064*sin(p.x*3.25+t*.82+rhythm.z);
 p.z+=b*.052*sin(p.x*2.1-t*.91+rhythm.z*.4);
 p.x+=b*.025*cos(p.y*3.5+t*.67+p.z*.8);
 return p;
}
void finishVertex(vec3 p,vec3 n,vec4 pigment,vec4 form){
 vec3 bent=breathe(p),x=breathe(p+vec3(.001,0.,0.))-bent,y=breathe(p+vec3(0.,.001,0.))-bent,z=breathe(p+vec3(0.,0.,.001))-bent;
 vec4 world=modelMatrix*vec4(bent,1.);
 vWorld=world.xyz;vLocal=p;vN=mat3(modelMatrix)*(x*n.x+y*n.y+z*n.z)*1000.;vColor=pigment;vForm=form;
 gl_Position=projectionMatrix*viewMatrix*world;
}
`,pt=`
in vec3 position,normal;in vec4 pigment,anatomy;
`+R+`
void main(){finishVertex(position,normal,pigment,anatomy);}
`,mt=`
in vec3 position,normal,axisX,axisY,axisZ;in vec4 anatomy,anchor,coat;
uniform vec4 organ;
`+R+`
void main(){
 float tip=anatomy.z;vec3 local=position;
 float flutter=sin(rhythm.x*2.4+anchor.x*12.+anchor.z*9.+anchor.w*4.);
 local.x+=flutter*rhythm.y*tip*tip*organ.y;
 vec3 p=anchor.xyz+axisX*local.x+axisY*local.y+axisZ*local.z;
 vec3 n=normalize(axisX*normal.x/max(dot(axisX,axisX),.000001)+axisY*normal.y/max(dot(axisY,axisY),.000001)+axisZ*normal.z/max(dot(axisZ,axisZ),.000001));
 float ao=mix(coat.w,min(1.,coat.w+.38),tip);
 finishVertex(p,n,vec4(coat.rgb,ao),vec4(organ.x,anatomy.y,tip,anchor.w));
}
`,ut=`
in vec3 vWorld,vN,vLocal;in vec4 vColor,vForm;uniform vec3 cameraPosition;
out vec4 pixel;
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1)),f.x),f.y),f.z);
}
void main(){
 vec3 E=normalize(cameraPosition-vWorld),n=normalize(vN);
 n=dot(n,E)<0.?-n:n;
 vec3 p=vLocal;float kind=vForm.x,u=vForm.y,v=vForm.z,occlusion=vColor.a;
 vec3 color=vColor.rgb;float rough=.53,trans=.10,iridescence=0.;
 float granule=noise3(p*76.);
 if(kind<.5){
  float veins=noise3(p*14.+.85*noise3(p*6.));color*=.82+.23*veins+.105*granule;
  rough=.61;trans=.24;color+=vec3(.055,.013,.014)*granule;
 }else if(kind<1.5){
  float fold=mix(.89,1.12,noise3(p*26.));color*=fold;
  float veins=abs(sin(v*73.+u*239.+2.*sin(u*83.)));
  color+=vec3(.044,.020,.014)*pow(1.-veins,7.);rough=.24;trans=.66;iridescence=.28;
 }else if(kind<2.5){
  color*=.83+.12*granule+.13*noise3(p*13.);rough=.80;trans=.12;color+=vec3(.011,.032,.073)*granule;
 }else if(kind<3.5){color*=.86+.19*noise3(p*19.);rough=.61;trans=.15;
 }else if(kind<4.5){
  float fringe=pow(max(0.,v),3.);color=mix(color,vec3(.99,.67,.62),.33*fringe);rough=.55;trans=.40;
 }else if(kind<5.5){
  color*=.95+.09*granule;color+=.04*pow(v,4.);rough=.49;trans=.48;
 }else if(kind<6.5){
  color*=.89+.11*noise3(p*32.);rough=.32;trans=.38;iridescence=.10;
 }else{
  float line=abs(sin(u*6.283));float edge=pow(v,3.);
  color*=.91+.09*noise3(p*44.);color=mix(color,vec3(1.,.95,.86),.23*edge);
  color+=vec3(.032,.022,.012)*(1.-smoothstep(.0,.16,line));rough=.43;trans=.59;iridescence=.23;
 }
 vec3 key=normalize(vec3(-.46,.79,.51)),back=normalize(vec3(.50,.49,-.71)),bounce=normalize(vec3(.76,-.24,.58));
 float k=dot(n,key),b=max(0.,dot(n,back)),fill=max(0.,dot(n,bounce)),up=.5+.5*n.y;
 float edge=pow(1.-max(0.,dot(n,E)),2.6);
 float diffuse=.385+.13*up+.59*max(0.,k)+.096*fill+.21*b;
 vec3 outColor=color*diffuse*mix(.67,1.,occlusion)+vec3(.014,.010,.020)*occlusion;
 outColor+=color*vec3(1.,.67,.50)*trans*(.12+.30*b)*(.24+.76*edge);
 vec3 H=normalize(key+E);float power=mix(108.,16.,rough);
 float spec=pow(max(dot(n,H),0.),power)*(.48-.30*rough);
 float broad=pow(max(dot(n,H),0.),12.)*.062;
 outColor+=vec3(1.,.97,.90)*(spec*.78+broad)*occlusion;
 outColor+=vec3(.40,.48,.62)*(edge*(.10+.20*b))*(.45+.55*occlusion);
 outColor+=iridescence*edge*vec3(.2+.25*sin(u*16.+v*5.),.53,.48)*(.45+.55*b);
 pixel=vec4(clamp(outColor,0.,1.),1.);
}
`,ft=[.6,.095,.16],Mt=[1,.36,.38],xt=[1,.67,.34],J=[1,.88,.67],vt=[.38,.15,.46],dt=[.072,.139,.8],_=[.2,.33,.98],yt=[.09,.06,.38],U=[.71,.62,.89],K=[.985,.936,.798],G={};function X(t){if(!G[t]){const s={cilia:[6,4],club:[8,9],pearl:[9,7],scale:[10,9]}[t];G[t]=lt(t,...s)}return new ht(G[t])}function S(t,s,n,p,v,u,c,l,y=1,g){t.put(s,n,p,v,p*y,u,c,l,g)}function $(t,s,n,p,v){t.patch(116,44,(c,l)=>j(Z(s,c),n(c),l*f,.97),p,v,{loopV:!0,flip:!0})}function bt(t){const s=t()*f,n=t()-.5,p=.54+t()*.12,v=o=>{const e=o*2-1;return[1.39*e,.12*e+p*Math.sin(e*3.68+s*.055)+.074*Math.sin(e*5.7+s),.22*Math.cos(e*3.2+.25)+.092*Math.sin(e*5.6+s*.3)]},u=o=>{const e=Math.min(q(o*8.4),q((1-o)*8.8));return(.293+.035*Math.sin(o*f*1.37+s)+.055*Math.cos(o*f*.77))*Math.sqrt(Math.max(2e-5,1-(1-e)**2))},c=new H,l=X("cilia"),y=(o,e)=>F(ft,Mt,q(.48+.33*Math.sin(e+.43)+.18*Math.cos(o*9+s)+.075*Math.cos(e*3-o*12)));$(c,v,u,(o,e)=>[...y(o,e*f),.78+.11*Math.sin(e*f),0],0);const g=[{base:-.7,spread:-.79,h:.25,phase:.86,tip:[.98,.736,.409],root:[.86,.29,.13]},{base:-.42,spread:.61,h:.25,phase:2.63,tip:[1,.815,.54],root:[.97,.435,.22]},{base:.34,spread:.9,h:.177,phase:.09,tip:[.947,.7,.79],root:[.625,.2,.38]}];for(const[o,e]of g.entries()){const i=20.9+1.55*o+4*n,h=(r,a)=>{const m=Math.pow(Math.max(0,Math.sin(V*r)),.4),M=f*(i*r+.22*Math.sin(r*f*2.25+s)+.055*Math.sin(r*f*5.5))+e.phase,x=Math.sin(M),b=Math.cos(M+.18),C=q(r+m*(.0103*x+.0018*Math.sin(2*M+.7))*a*a),k=Z(v,C),I=e.base+.25*Math.sin(C*f*1.3+s*.4)+.11*Math.sin(8*C+s)+m*(e.spread*a+.215*b*a*a+.068*Math.cos(2*M)*a**3),L=m*(e.h*a+(.06*x+.014*Math.sin(2*M-.46))*a*a);return j(k,u(C)*.978+L,I,.97)};c.patch(480,21,h,(r,a)=>{const m=f*(i*r+.22*Math.sin(r*f*2.25+s)+.055*Math.sin(r*f*5.5))+e.phase;let M=F(e.root,e.tip,a**1.65);return o===2&&(M=F(M,vt,.47*(.5+.5*Math.cos(r*8.7+s))*(1-a*.45))),M=F(M,o===2?[.94,.83,.89]:J,.82*q((a-.885)/.115)),[...M,.72+.23*a+.05*Math.sin(m-.1),s]},1),c.patch(505,7,(r,a)=>{const m=q(r,1e-4,.9999),M=h(m,1),x=z(E(h(m+7e-5,1),h(m-7e-5,1))),b=z(E(h(m,1),h(m,.98))),C=z(A(x,b)),k=z(A(C,x)),P=(o===2?.0076:.0058)*(.48+.52*Math.sin(V*r)**.32);return N(M,N(w(k,P*Math.cos(a*f)),w(C,P*Math.sin(a*f))))},(r,a)=>[...o===2?F([.79,.59,.75],[.83,.93,.83],.5+.46*Math.sin(f*a+9*r)):F(xt,J,.79),.91,r],1,{loopV:!0})}const d=11200;for(let o=0;o<d;o++){const e=(o+.45+.46*t())/d,i=Z(v,e),h=(o*.61803398875+.06*t())*f,r=u(e)/.32,a=.11+.2*Math.sin(e*f*1.3+s*.4);if(Math.cos(h-a)>.91&&t()>.13)continue;const m=Q(i,h,.97),M=z(N(m,N(w(i.axis,.12*Math.sin(2*h+5*e)+.15*(t()-.35)),w(i.up,-.03)))),x=.023+(.022+.02*t())*r*(.51+.49*Math.abs(Math.sin(h))**2),b=F(y(e,h),[1,.51,.5],.5+.28*t());S(l,j(i,u(e)*.994,h,.97),M,.0046+.0036*t(),x*1.15,b,.82+.08*t(),t(),.91)}return{skin:c,parts:[[l,4,.24]],name:"Vermilion Fold"}}function gt(t){const s=new H,n=X("pearl"),p=X("club"),v=X("cilia");t()*f;const c=[[-.15,-.08,-.1,.92,.62,.57],[-.81,-.12,.16,.55,.47,.44],[-1.13,.08,-.08,.35,.36,.36],[.54,.22,.06,.6,.48,.47],[1.04,.09,-.07,.39,.35,.39],[.13,.48,-.13,.52,.38,.38],[-.46,.33,-.29,.43,.35,.31],[.16,-.37,.22,.47,.3,.33],[-.26,-.1,.27,.47,.34,.36]].map(([o,e,i,h,r,a],m)=>{const M=t()*f,x=.93+t()*.14;return{p:[o+(t()-.5)*.14,e+(t()-.5)*.12+.16*o,i],s:[h*x,r*x,a*x],seed:M,i:m}});function l(o,e,i){const h=e*f,r=i*V,a=Math.sin(r),m=Math.cos(r),x=1+(.032*Math.sin(3*h+1.25*m+o.seed)+.016*Math.cos(5*h-m*3))*a;return N(o.p,[o.s[0]*a*Math.cos(h)*x,o.s[1]*(m-.32*Math.pow(Math.max(m,0),8)+.055*Math.sin(h+.15)*a),o.s[2]*a*Math.sin(h)*x])}const y=(o,e,i)=>z(A(E(l(o,e+.001,i),l(o,e-.001,i)),E(l(o,e,i+.001),l(o,e,i-.001))));function g(o,e){const i=(e[0]-o.p[0])/o.s[0],h=(e[1]-o.p[1])/o.s[1],r=(e[2]-o.p[2])/o.s[2];return i*i+h*h+r*r}function d(o,e){let i=3;for(const h of c)h!==o&&(i=Math.min(i,g(h,e)));return i}for(const o of c){const e=F(dt,_,.17+.45*t());s.patch(64,43,(h,r)=>l(o,h,r),(h,r)=>{const a=l(o,h,r),m=d(o,a);return[...F(e,yt,.28*q((1.2-m)*4)+.15*(1-Math.sin(r*V))),.66+.34*q((m-.85)*2.8),o.seed]},2,{loopU:!0});const i=Math.ceil(1700*o.s[0]*o.s[1]/.45);for(let h=0;h<i;h++){const r=(h*.61803399+.014*t())%1,a=Math.acos(1-2*(h+t())/i)/V,m=l(o,r,a),M=d(o,m);if(M<.92)continue;const x=y(o,r,a),b=t(),C=Math.sin(f*r+2.2*a+o.seed*.54);if(M<1.31&&b<.38||a<.3&&a>.2&&b<.58||a>.52&&a<.76&&C>.72&&b<.18){const k=(.03+.042*t())*(.8+.21*Math.sin(V*a)),P=F(K,U,.07+.41*t());if(S(n,E(m,w(x,k*.25)),x,k*.52,k*1.38,P,.81,t(),1.12),t()<.26){const I=z(N(x,w(z(A(x,[.1,1,.02])),.72)));S(n,m,I,k*.42,k,P,.74,t())}}else M>1.04&&S(v,m,x,.004+.0028*b,.015+.013*t(),F(e,_,.35),.76,t(),.85)}if(!(o.i===0||o.i===7||o.i===8))for(let h=0;h<30;h++){const r=t(),a=.035+.17*Math.sqrt(t()),m=l(o,r,a);if(d(o,m)<.95)continue;const x=z(N(y(o,r,a),[.16*Math.sin(r*f),.47,.17*Math.cos(r*f)])),b=.095+.18*t();S(p,m,x,.01+.009*t(),b,F(_,U,.56+.4*t()),.81,t(),.95);const C=N(m,w(x,b*.9));S(n,C,x,.02*b/.21,.055*b/.21,F(U,K,.36+.45*t()),.92,t(),1.02)}}return{skin:s,parts:[[n,5,.08],[p,6,.86],[v,2,.24]],name:"Cobalt Colony"}}function wt(t){const s=new H,n=X("scale"),p=X("club"),v=X("pearl"),u=t()*f,c=.83+.065*t(),l=o=>{const e=f*Y(-.4,-.4+c,o)+.055*Math.sin(o*10+u),i=Y(1.29,.38,o);return[1.15*i*Math.cos(e)-.15,i*Math.sin(e)*.85+.19,.19*Math.sin(1.25*e+u*.17)+.35*o]},y=o=>{const e=q(Math.min(o*13,(1-o)*8));return(.215+.11*Math.sin(V*o)**.7+.032*Math.cos(o*f*1.37+u))*Math.sqrt(Math.max(4e-5,1-(1-e)**2))};$(s,l,y,(o,e)=>[...F([.143,.115,.09],[.46,.56,.34],.34+.29*Math.sin(f*e+.6)+.18*Math.cos(11*o+u)),.8,u],3);const d=48;for(let o=1;o<d;o++){const e=o/d,i=Z(l,e),h=y(e),r=Math.max(7,Math.floor(17*h/.3));for(let a=0;a<r;a++){const m=f*(a+.51*(o%2))/r+.46*Math.sin(e*5+u)+.36*e,M=j(i,h*.987,m,.97),x=Q(i,m,.97),b=z(A(x,i.axis)),C=z(N(w(i.axis,-.84+(t()-.5)*.1),N(w(x,.6+.16*Math.sin(m+1)),w(b,.13*Math.sin(9*e+u))))),k=(.5+.5*Math.cos(m+.46))*(.6+.4*Math.sin(V*e));if(k>.72){const D=F([.3,.35,.18],[.57,.65,.31],t());if(S(v,M,x,.03+.024*t(),.053+.043*t(),D,.56,t(),1.12),t()<.85){const W=z(N(x,w(i.axis,.46))),B=.09+.22*t();S(p,M,W,.005+.005*t(),B,F(D,[.93,.87,.63],.66),.75,t()),S(v,N(M,w(W,B*.91)),W,.009+.008*t(),.04,[.96,.75,.36],.93,t())}continue}let P=F([.68,.67,.56],[.98,.925,.78],.4+.56*t());e>.7&&(P=F(P,[.79,.85,.65],.27)),k>.55&&(P=F(P,[.56,.62,.42],.19+.18*t()));const I=h*Math.PI/r*(1.06+.14*t()),L=(.14+.079*Math.sin(V*e)+.022*t())*(.86+.18*(1-k));n.put(M,C,I,L,.087+.019*t(),P,.51+.12*(1-k),t(),b)}}return{skin:s,parts:[[n,7,.085],[p,6,.7],[v,5,.12]],name:"Pearl Plume"}}function zt(t=0,s=1){const n=Number.isFinite(Number(t))?Math.max(0,Math.min(2,Math.round(Number(t)))):0,p=rt(s),v=[bt,gt,wt][n],u=v(p),c=new T,l={value:[0,.8,p()*f,n]},y=[];function g(o,e,i,h){const r=tt({vertex:e,fragment:ut,uniforms:{rhythm:l,...i},cull:"none"}),a=new T(o,r);a.cull=!1,a.name=h,c.add(a),y.push(o)}c.name=u.name,g(u.skin.geometry(),pt,{},u.name+" · mantle");for(const[o,e,i]of u.parts)o.anchors.length&&g(o.geometry(),mt,{organ:{value:[e,i,0,0]}},u.name+" · "+["cuticle","frill","velvet","pith","cilia","buds","filaments","scales"][e]);let d=!1;return{root:c,ready:Promise.resolve(),update({time:o=0,activity:e=.8}={}){if(d)return;const i=Number.isFinite(e)?Math.max(0,Math.min(2,e)):1;l.value=[o,.48+.47*i,l.value[2],n]},dispose(){if(!d){d=!0;for(const o of y)o.dispose()}}}}function kt(){const t=new T,s=at([0,0,0,0]),n=it("Diffusion paper and specimen umbra",`
  in vec2 uv;uniform vec4 light;out vec4 pixel;
  void main(){vec2 q=(uv-vec2(.48,.44))*vec2(light.y,1.);
   vec3 hi=mix(vec3(.80,.80,.77),vec3(.71,.78,.83),step(.5,light.x));
   vec3 lo=mix(vec3(.46,.485,.48),vec3(.30,.38,.41),step(1.5,light.x));
   vec3 c=mix(lo,hi,exp(-dot(q,q)*1.05));vec2 sh=(uv-vec2(.50,.72))*vec2(5.,18.);
   c-=.083*exp(-dot(sh,sh))*light.z;float grain=fract(sin(dot(floor(uv*1291.),vec2(12.7,61.1)))*4375.);
   pixel=vec4(c+(.5-grain)*.009,1.);}
 `,{light:s});t.add(n.node);let p=null,v="",u=0;return{root:t,ready:Promise.resolve(),update(c,l){const y=c.preset+"-"+c.action;if(y!==v){u=37+c.action*197;const i=zt(c.preset,u);p&&(t.remove(p.root),p.dispose()),p=i,t.add(p.root),v=y}const g=Math.max(1,1.39/c.aspect),d=4.37*g/c.zoom,o=c.yaw*2.75+(c.soft?0:.23*Math.sin(c.time*.16)),e=c.pitch*.64+.1;return nt(l,c.aspect,39,[d*Math.sin(o)*Math.cos(e),d*Math.sin(e),d*Math.cos(o)*Math.cos(e)],[0,0,0]),p.root.rotation=[.075*Math.sin(c.time*.25)*c.level,.05*Math.sin(c.time*.31),-.045+.03*Math.cos(c.time*.17)],p.update({time:c.time,activity:c.level*1.95}),s.value=[c.preset,c.aspect,c.zoom,0],(c.tr?"Numune ":"Specimen ")+String(u).padStart(3,"0")},dispose(){p?.dispose(),n.dispose()}}}const Ft="/demos/scenes/assets/poster-C38tFHha.webp";function At({children:t}={}){return ot(()=>{const s=et.find(p=>p.id==="bestiary");return st({design:s,factory:kt,poster:Ft})},"Experience")}export{At as Experience,At as default};
