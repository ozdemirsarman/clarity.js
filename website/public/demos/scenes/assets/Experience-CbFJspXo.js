import{T as Kt,G as Oe,N as U,E as le,b as kn,z as vt,r as uo,j as K,e as R,f as mo,d as J,h as xt,g as At,u as zn,v as bn,x as Ye,J as vo,y as Pn,K as xo,L as Ce,s as _n,l as je,M as Nn}from"./exhibits-ouZsB_qs.js";import{S as En}from"./Space-qX4EPqz1.js";import{S as Cn,a as jn,p as qn,r as Tn}from"./studies-CeiG5MI-.js";import{b as Sn}from"./zoom-CkfOS-ea.js";import{t as B,p as F,a as D,b as W,d as go,c as $t}from"./craftSolid-Da1ps92X.js";import{j as Bt,B as Se,T as q,u as Pe,c as P,r as ye,b as Q,m as L}from"./land-zFo9HWqz.js";import{m as Ln}from"./volume-ewLBFIVw.js";import{a as Je,r as An}from"./audio-C4-km5kM.js";import"./passes-C4me1i08.js";import"./particles-DFW5NxQS.js";const ge=[{name:"The mail float",object:"mail float",x:7.7,z:5.4,berth:"Post landing",dock:[3.1,1.5]},{name:"The lost skiff",object:"skiff",x:-6.4,z:5.8,berth:"West landing",dock:[-1.3,1.5]},{name:"Lift the ghost net",object:"net float",x:9.8,z:8.8,berth:"Net loft",dock:[3.1,1.5]}],_o={day:[0,0],amber:[.5,.04],squall:[.24,1],night:[1,0]},Fn=["harbour","wheelhouse","reef","chart"],Mt=(e,t,n)=>Math.min(n,Math.max(t,e)),Qe=e=>Math.atan2(Math.sin(e),Math.cos(e)),bt=(e,t)=>Math.hypot(e.x-t.x,e.z-t.z),qe=(e,t)=>Math.abs(e)>18||Math.abs(t)>18||(e/6.65)**2+((t+7)/4.78)**2<1||((e+10)/3.02)**2+((t-6)/2.45)**2<1||e>-.05&&e<2.03&&t>=-4.9&&t<2.02;function wo(e,t){const n=Math.ceil(bt(e,t)/.25);for(let o=1;o<=n;o++)if(qe(e.x+(t.x-e.x)*o/n,e.z+(t.z-e.z)*o/n))return!1;return!0}const Yt=Array.from({length:18},(e,t)=>({x:7.35*Math.cos(t*Math.PI/9),z:-7+5.4*Math.sin(t*Math.PI/9)}));for(let e=0;e<12;e++)Yt.push({x:-10+3.65*Math.cos(e*Math.PI/6),z:6+3.02*Math.sin(e*Math.PI/6)});Yt.push({x:-.55,z:2.65},{x:2.58,z:2.65});function No(e,t){if(wo(e,t))return[t];const n=[e,t,...Yt.filter(r=>!qe(r.x,r.z))],o=n.map(()=>1/0),l=[],i=new Set;for(o[0]=0;;){let r=-1;for(let c=0;c<n.length;c++)!i.has(c)&&Number.isFinite(o[c])&&(r<0||o[c]<o[r])&&(r=c);if(r<0)return[];if(r===1)break;i.add(r);for(let c=1;c<n.length;c++){const h=o[r]+bt(n[r],n[c]);!i.has(c)&&h<o[c]&&wo(n[r],n[c])&&(o[c]=h,l[c]=r)}}const a=[];for(let r=1;r!==0;r=l[r])a.unshift(n[r]);return a}function Eo(e){return ge.map((t,n)=>e?.[n]===!0)}function Co(e){return{x:ge[e].x,z:ge[e].z,vx:0,vz:0,yaw:[.34,-.83,.24][e]}}function jo(e){const t=Eo(e),n=Math.max(0,t.indexOf(!1));return{x:4.2,z:2.9,heading:1.1,speed:0,time:0,turn:0,gas:0,lean:0,job:n,phase:"search",cargo:Co(n),log:t,path:[],courseType:"",weather:0,sun:0,sky:"day",view:"harbour",zoom:.5,orbit:0,horn:0,paused:!1,wake:[],wakeTick:0}}function Ot(e){const[t,n]=ge[e.job].dock;return e.phase==="tow"?{x:t,z:n}:e.cargo}function Jt(e){const t=ge[e.job];return e.phase==="tow"?Math.hypot(e.cargo.x-t.dock[0],e.cargo.z-t.dock[1])<3.15&&Math.hypot(e.x-t.dock[0],e.z-t.dock[1])<3.3:e.phase==="search"&&bt(e,e.cargo)<2.6}function yo(e,t,n){if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.z)||qe(t.x,t.z))return e;const o=No(e,{x:t.x,z:t.z});return o.length?{...e,path:o,courseType:n,gas:0,turn:0,paused:!1}:e}function In(e,t,n){if(t==="view"&&Fn.includes(n))return{...e,view:n,orbit:0};if(t==="sky"&&Object.hasOwn(_o,n))return{...e,sky:n};if(t==="pause")return{...e,paused:!e.paused,gas:0,turn:0};if(t==="horn")return{...e,horn:1};if(t==="orbit"&&Number.isFinite(n))return{...e,orbit:Qe(n)};if(t==="zoom"&&Number.isFinite(n))return{...e,zoom:Mt(n,0,1)};if(t==="steer"||t==="throttle")return Number.isFinite(n)?{...e,[t==="steer"?"turn":"gas"]:Mt(n,-1,1),...n?{path:[],courseType:""}:{}}:e;if(t==="point")return yo(e,n,"point");if(t==="plot"&&e.phase!=="landed")return yo(e,Ot(e),"job");if(t==="stop")return{...e,path:[],courseType:"",gas:0,turn:0};if(t==="line"&&Jt(e))return e.phase==="tow"?{...e,phase:"landed",log:e.log.map((o,l)=>o||l===e.job),path:[],courseType:"",gas:0,turn:0}:{...e,phase:"tow",path:[],courseType:"",gas:0,turn:0};if(t==="release"&&e.phase==="tow")return{...e,phase:"search",path:[],courseType:""};if(t==="next"&&e.phase==="landed"){const o=(e.job+1)%ge.length;return{...e,job:o,phase:"search",cargo:Co(o),path:[],courseType:""}}return e}function Ut(e){return{x:e.x-1.28*Math.sin(e.heading),z:e.z-1.28*Math.cos(e.heading)}}function Hn(e,t){const n=e.time+t;let{path:o,courseType:l,gas:i,turn:a}=e;if(o.length){const x=o[0],g=bt(e,x),k=o.length===1;if(g<(k?.38:.28)||l==="job"&&Jt(e))o=o.slice(1),o.length||(l=""),i=0,a=0;else{const b=Qe(Math.atan2(x.x-e.x,x.z-e.z)-e.heading);a=Mt(b*2,-1,1),i=Mt(g*.58,.18,.96)*Math.max(0,Math.cos(b))**4}}const r=1-Math.exp(-t*(i?1.5:3.15));let c=e.speed+(i*(i<0?1.5:e.phase==="tow"?2.65:3.35)-e.speed)*r;const h=Qe(e.heading+a*t*(1.23+.17*Math.abs(c)));let d=e.x+Math.sin(h)*c*t,f=e.z+Math.cos(h)*c*t;qe(d,f)&&(qe(e.x,f)?qe(d,e.z)?(d=e.x,f=e.z,c=0):f=e.z:d=e.x,o.length&&(o=No({x:d,z:f},o.at(-1))));const s={...e.cargo},p=e.phase==="tow";if(p){const x=Ut({x:d,z:f,heading:h}),g=x.x-s.x,k=x.z-s.z,b=Math.hypot(g,k)||.001,N=Math.max(0,b-.85)*11;s.vx+=t*N*g/b,s.vz+=t*N*k/b;const A=s.x-d,E=s.z-f,C=Math.hypot(A,E)||.001,T=Math.max(0,1.58-C)*10;s.vx+=t*T*A/C,s.vz+=t*T*E/C,s.yaw=Qe(s.yaw+Qe(Math.atan2(g,k)-s.yaw)*Math.min(1,t*2))}s.vx*=Math.exp(-t*(p?1.85:2.8)),s.vz*=Math.exp(-t*(p?1.85:2.8)),qe(s.x+s.vx*t,s.z+s.vz*t)?(s.vx=0,s.vz=0):(s.x+=s.vx*t,s.z+=s.vz*t);let u=e.wake.map(x=>({...x,age:x.age+t})).filter(x=>x.age<4.8),m=e.wakeTick+t;m>=.16&&Math.abs(c)>.19&&(m=0,u=[...u.slice(-23),{...Ut({x:d,z:f,heading:h}),age:0}]);const[v,M]=_o[e.sky],y=1-Math.exp(-1.65*t);return{...e,time:n,x:d,z:f,speed:c,heading:h,lean:e.lean+(a*c*.1-e.lean)*Math.min(1,t*3),cargo:s,path:o,courseType:l,wake:u,wakeTick:m,sun:e.sun+(v-e.sun)*y,weather:e.weather+(M-e.weather)*y,horn:Math.max(0,e.horn-t*.91)}}function Vn(e,t){if(e.paused||!Number.isFinite(t)||t<=0)return e;const n=Math.min(t,.15),o=Math.ceil(n/.035);for(let l=0;l<o;l++)e=Hn(e,n/o);return e}const Dn=[[7.8,5.8,1.45],[6.1,6.5,.96],[8.8,4.2,1.12],[6.7,3.1,.75],[9.95,7.2,.92],[3.8,4.95,.85],[5.25,1.05,.72],[4.3,6.7,.91],[3.1,7.85,.74],[.85,5.6,.71],[2.9,2.4,.55],[7.1,1.85,.6],[-6.8,4.4,.85],[-8.4,7.3,1.1],[-11.8,8.8,.8],[-3.3,-1.4,.66],[5.9,-4.9,.72],[8.45,-7.6,1.1],[-7.1,-5.1,.92],[-4.1,10.4,.9]];function Rt(e,t){const n=Math.hypot(e/6,(t+7)/4),o=Math.hypot((e+10)/2.7,(t-6)/2.1),l=Math.min((n-1)*2.4,(o-1)*1.68),i=Math.exp(-((e-6.5)**2/53+(t-5.1)**2/32)),a=1.95+.038*Math.hypot(e,t)+.41*Math.sin(.41*e+.23*t)+.22*Math.sin(.67*t-.14*e)-1.1*i;return-Math.min(Math.max(.18,l+.36),a)-Math.min(8,Math.max(0,Math.hypot(e,t)-23)*.13)}function Mo(e,t=!1){const n=[],o=[];function l(i){const a=i/e*2-1,r=Math.abs(a);return Math.sign(a)*(r*30+Math.pow(r,8)*48+Math.pow(r,30)*165)}for(let i=0;i<=e;i++)for(let a=0;a<=e;a++){const r=l(a),c=l(i);if(n.push(r,t?Rt(r,c):0,c),i&&a){const h=i*(e+1)+a,d=h-e-2;o.push(d,h-1,h,d,h,d+1)}}return new Oe({attributes:{position:{data:new Float32Array(n)}},index:new Uint32Array(o)})}function xe(e,t){return e.map(n=>n*t)}function re(e,t,n,o){return[e[0]+Math.cos(t)*n,e[1]+o,e[2]+Math.sin(t)*n]}function $n(e,t,n,o){const l=o()*q,i=[Math.cos(l),Math.sin(l)],a=o()<.6?[.96,.25,.34]:[.85,.33,.65];function r(c,h,d,f){const s=d*Math.cos(h),p=d*Math.sin(h),u=P(c,[p*i[0],s,p*i[1]]),m=P(c,[p*i[0]*.45-.013*i[1],s*.53,p*i[1]*.45+.013*i[0]]);return B(e,[c,m,u],[d*.115,d*.083,d*(f?.068:.019)],xe(a,1.16-.105*f),2,5),f>0&&(r(u,h*.7+.28+o()*.52,d*(.59+o()*.16),f-1),r(u,h*.7-.28-o()*.52,d*(.59+o()*.16),f-1)),u}for(let c=-1;c<=1;c++)r(t,c*.81,.255*n,3)}function Bn(e,t,n,o){const l=o()<.48?[.63,.32,.88]:[.89,.4,.61];for(let i=0;i<5;i++){const a=i*q/5+o()*.4,r=i?.15*n:0,c=re(t,a,r,0),h=(.3+o()*.39)*n,d=(.08+o()*.055)*n,f=[],s=10,p=.23*h;for(const[v,M,y]of[[0,.66,.53],[.36,.7,.76],[.76,.98,.9],[.92,1,1],[1,.9,1.32],[.97,.6,1.13],[.8,.5,.29],[.58,.27,.17]]){const x=[];for(let g=0;g<s;g++){const k=g*q/s,b=d*M*(1+.07*Math.sin(k*3+i)),N=[c[0]+Math.cos(k)*b+Math.cos(a)*p*v,c[1]+v*h+.018*n*Math.sin(k*3+i)*v,c[2]+Math.sin(k)*b+Math.sin(a)*p*v],A=f.length>4?-1:1,E=Pe([Math.cos(k)*A,f.length===4?.85:.16,Math.sin(k)*A]);x.push(e.vertex(N,E,xe(l,y),1,0))}if(f.length){const g=f.at(-1);for(let k=0;k<s;k++){const b=(k+1)%s;e.index.push(g[k],x[k],x[b],g[k],x[b],g[b])}}f.push(x)}const u=e.vertex([c[0]+Math.cos(a)*p*.58,c[1]+.571*h,c[2]+Math.sin(a)*p*.58],[0,1,0],[.066,.035,.091],1,0),m=f.at(-1);for(let v=0;v<s;v++)e.index.push(u,m[(v+1)%s],m[v])}}function On(e,t,n,o){const l=o()<.7?[.56,.83,.19]:[.25,.75,.69],i=o()*q;for(let a=0;a<5;a++){let r;const c=i+a*2.39,h=re(t,c,a*.037*n,.047*n*a);for(let d=0;d<=6;d++){const f=[],s=d/6;for(let p=0;p<28;p++){const u=q*p/28,m=Math.cos(u*(5+a%2)+a)+.43*Math.sin(u*9+1.4*a),v=n*(.29+.03*a)*(.012+s)*(1+.14*m*s),M=re(h,u,v,n*(.04+s*s*(.11+.086*m)+.13*s*Math.cos(u-c))),y=.58*s+.36*s*m,x=Pe([-y*Math.cos(u),1,-y*Math.sin(u)]);f.push(e.vertex(M,x,xe(l,.49+.51*s+(d===6?.19:0)+.06*Math.cos(7*u)*s),3,0))}if(r)for(let p=0;p<28;p++){const u=(p+1)%28;e.index.push(r[p],f[u],f[p],r[p],r[u],f[u])}r=f}}}function Un(e,t,n,o){const l=o()<.52?[.99,.49,.25]:[.84,.76,.28];for(let i=0;i<8;i++){const a=o()*q,r=.19*Math.sqrt(o())*n,c=re(t,a,r,0),h=n*(.21+.25*o()),d=re(c,a,.065*n,h*.46),f=re(c,a,.12*n,h*.95);B(e,[c,d,f,P(f,[0,h*.1,0])],[.069*n,.062*n,.043*n,.013*n],xe(l,.8+.31*o()),2,6),i%2===0&&B(e,[d,re(d,a+.9,.075*n,.1*n),re(d,a+.8,.12*n,.19*n)],[.044*n,.033*n,.012*n],l,2,6)}}function Rn(e,t,n,o){for(let l=0;l<10;l++){const i=o()*q,a=n*(.14+.37*o()),r=n*(.02+.018*o()),c=re(t,i,.11*n*o(),0),h=xe([.27,.55,.26],.75+.45*o()),d=[Math.cos(i+1.57)*r,0,Math.sin(i+1.57)*r],f=re(c,i,.11*n,a*.65),s=re(c,i,.22*n,a);e.face([P(c,d),P(c,d.map(p=>-p)),P(f,d.map(p=>-p*.6)),P(f,d.map(p=>p*.6))],h,4,0),e.face([P(f,d.map(p=>p*.6)),P(f,d.map(p=>-p*.6)),s],h,4,0)}}function Wn(){const e=new Se,t=ye(290623),n=[$n,Bn,On,Un,Rn],o=384,l=38,i=new Uint8Array(o*o*4);for(let c=0;c<i.length;c+=4)i[c]=255,i[c+3]=255;function a(c,h,d,f,s,p){const u=(c/l+.5)*o,m=(h/l+.5)*o,v=d*o/l,M=f*o/l;for(let y=Math.max(0,Math.floor(m-2*M));y<=Math.min(o-1,Math.ceil(m+2*M));y++)for(let x=Math.max(0,Math.floor(u-2*v));x<=Math.min(o-1,Math.ceil(u+2*v));x++){const g=((x+.5-u)/v)**2+((y+.5-m)/M)**2;if(g>4)continue;const k=(y*o+x)*4+p,b=s*Math.exp(-g*1.75);i[k]=p===0?Math.round(i[k]*(1-b)):Math.min(255,i[k]+Math.round(b*255))}}for(const[c,h,d]of Dn){const f=t()*q,s=d>1.1?15:8;a(c,h,d*1.7,d*1.25,.79,1);for(let p=0;p<s;p++){const u=f+p*2.4+(.5-t())*.26,m=d*Math.sqrt(p/s)*1.42,v=c+Math.cos(u)*m,M=h+Math.sin(u)*m*.76,y=Rt(v,M),x=d*(.56+.36*t()),g=Math.min(.2,.14*x),k=[v,y+.02,M];Bt(e,k,(.22+.15*t())*x,g,(.2+.19*t())*x,u,[.34,.46,.36],0,t),a(v+.13*x,M-.07*x,.42*x,.34*x,.66,0);const b=[v,y+g*.8,M];n[(p+Math.floor(f))%n.length](e,b,Math.min(x,Math.max(.28,(-b[1]-.11)/.73)),t)}for(let p=0;p<10;p++){const u=t()*q,m=d*(.6+t()*1.1),v=c+Math.cos(u)*m,M=h+Math.sin(u)*m*.73,y=.065+.14*t();a(v+.04,M-.02,y*1.2,y,.44,0),Bt(e,[v,Rt(v,M),M],y,y*.5,y*.7,u,[.56,.59,.42],0,t)}}const r=new Kt({width:o,height:o,data:i,filter:"linear"});return{reef:e.geometry(),shadows:r}}function Gn(){const e=new Se,t=ye(51564),n=[[6,4.3,17],[8.2,6.7,17],[4.25,7.3,13],[-7.5,6.8,13],[1.9,2.9,9],[7.6,-3.6,9]];function o(i,a,r,c){const h=t()*q,d=.18*a,f=.083*a,s=.043*a,p=(y,x,g)=>[y*d,x*f,g*s],u=(y,x,g)=>e.vertex(y,x,g,c,h,i[0],i[2]),m=[];for(const[y,x]of[[-.87,.12],[-.61,.68],[-.48,.83],[-.34,.94],[-.14,1],[.13,.98],[.31,.88],[.43,.79],[.54,.69],[.69,.58],[.89,.04]]){const g=[];for(let k=0;k<8;k++){const b=k*q/8,N=Math.cos(b),A=Math.sin(b),E=.72+.16*(N+1)+.07*Math.sin(y*12);let C=xe(r,E);c%3===0&&(y===-.48||y===.43)&&(C=C.map(T=>.18+.23*T)),c%3===1&&Math.abs(N)<.25&&(C=[.18,.32,.49]),c%3===2&&(y===-.34||y===.31)&&(C=[.98,.87,.61]),N<-.68&&(C=C.map((T,I)=>T*.68+[.92,.88,.68][I]*.32)),g.push(u(p(y,x*N,x*A),Pe([y*.58,N,A*1.4]),C))}if(m.length){const k=m.at(-1);for(let b=0;b<8;b++){const N=(b+1)%8;e.index.push(k[b],g[N],g[b],k[b],k[N],g[N])}}m.push(g)}function v(y,x){const g=y.map(k=>u(p(...k),[0,.5,.8],x));for(let k=1;k<g.length-1;k++)e.index.push(g[0],g[k],g[k+1])}const M=[.97,.66,.23];v([[-.77,0,0],[-1.41,.83,0],[-1.26,0,0],[-1.41,-.8,0]],xe(M,.94)),v([[.31,.8,0],[-.23,1.43,0],[-.51,.62,0]],xe(r,.9)),v([[.17,0,.8],[-.28,-.45,1.64],[-.42,-.16,.87]],M);for(const y of[-1,1])v([[.45,.31,y*.8],[.57,.15,y*.75],[.47,.01,y*.83],[.36,.15,y*.87]],[.034,.068,.091])}const l=[[1,.75,.095],[.28,.74,.98],[.95,.55,.34],[1,.88,.47],[.28,.88,.78],[.31,.69,1]];for(let i=0;i<n.length;i++){const[a,r,c]=n[i];for(let h=0;h<c;h++){const d=(h%5-2)*.44+(t()-.5)*.27,f=(Math.floor(h/5)-1.5)*.37+(t()-.5)*.32;o([a+d,0,r+f],.68+t()*.63,xe(l[i],.88+.14*t()),i)}}return e.geometry()}function Xn(){const t=new Float32Array(36864),n=ye(17704),o=[];for(let i=0;i<33;i++){const a=2+Math.floor(n()*(i<10?8:i<23?18:31)),r=(n()-.5)*.92+(i%4===0?1.37:.49),c=Math.round(a*Math.cos(r)),h=Math.round(a*Math.sin(r));o.push([c,h,n()*q,(.62+n()*.44)/Math.pow(a,1.54)])}for(let i=0;i<192;i++)for(let a=0;a<192;a++){let r=0;const c=a*q/192,h=i*q/192;for(const[d,f,s,p]of o)r+=p*Math.sin(d*c+f*h+s);t[i*192+a]=r}const l=new Uint8Array(192*192*4);for(let i=0;i<192;i++)for(let a=0;a<192;a++){const r=(i*192+a)*4,c=(t[i*192+(a+1)%192]-t[i*192+(a+192-1)%192])*192/19,h=(t[(i+1)%192*192+a]-t[(i+192-1)%192*192+a])*192/19;l[r]=128+Math.round(124*Math.tanh(c*.46)),l[r+1]=128+Math.round(124*Math.tanh(h*.46)),l[r+2]=Math.round(128+121*Math.tanh(t[i*192+a]*2.4)),l[r+3]=255}return new Kt({width:192,height:192,data:l,wrap:"repeat",filter:"linear",mipmap:!0,anisotropy:4})}const qo=`
float marineHash(vec2 p){
 p=fract(p*vec2(.1031,.1197)); p+=dot(p,p.yx+21.31); return fract(p.x*p.y);
}
float waterNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(marineHash(cell),marineHash(cell+vec2(1.,0.)),f.x),mix(marineHash(cell+vec2(0.,1.)),marineHash(cell+vec2(1.)),f.x),f.y);
}
`,Qt=`
vec3 refractedPoint(vec3 p,float clock){
 float submerged=clamp(-p.y,0.,2.);
 p.x+=submerged*(.014*sin(4.*p.x+2.2*p.z+clock*1.8)+.012*sin(2.7*p.z-clock*1.24));
 p.z+=submerged*(.018*sin(3.4*p.z-1.5*p.x+clock*1.73)+.011*cos(2.4*p.x+clock));
 return p;
}
`,Pt=`
float marineFloor(vec2 p){
 float shore=min((length(p/vec2(6.,4.)+vec2(0.,1.75))-1.)*2.4,(length((p-vec2(-10.,6.))/vec2(2.7,2.1))-1.)*1.68);
 vec2 r=p-vec2(6.5,5.1);
 float lagoon=exp(-dot(r*r,vec2(1./53.,1./32.)));
 float depth=1.95+.038*length(p)+.41*sin(.41*p.x+.23*p.y)+.22*sin(.67*p.y-.14*p.x)-1.1*lagoon;
 return -min(max(.18,shore+.36),depth)-min(8.,max(0.,length(p)-23.)*.13);
}
`,Zn=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${Pt}${Qt}
void main(){
 vec3 p=refractedPoint(position,marine.x);
 worldP=p;tint=vec3(.71,.74,.53);species=-1.;
 nor=normalize(vec3(marineFloor(p.xz-vec2(.04,0.))-marineFloor(p.xz+vec2(.04,0.)),.08,marineFloor(p.xz-vec2(0.,.04))-marineFloor(p.xz+vec2(0.,.04))));
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`,Kn=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${Pt}${Qt}
void main(){
 vec3 p=position;
 if(spec.x>1.5){
  float top=clamp((p.y-marineFloor(p.xz))*.9,0.,.55);
  p.x+=.058*top*sin(p.z*2.+marine.x*1.45);p.z+=.027*top*sin(p.x*5.+marine.x*1.8);
 }
 p=refractedPoint(p,marine.x);worldP=p;nor=normal;tint=paint;species=spec.x;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`,Yn=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${Pt}${Qt}
void main(){
 float t=marine.x,seed=spec.y,group=spec.x;
 float phase=t*(.34+.027*group)+1.91*group+.028*seed;
 vec2 track=vec2(cos(phase)*1.43,sin(phase)*.86);
 vec2 heading=normalize(vec2(-1.43*sin(phase),.86*cos(phase)));
 vec2 center=spec.zw+track+vec2(sin(t*.96+seed)*.07,cos(t*.87+seed)*.08);
 vec3 local=position; local.z+=smoothstep(-.03,.22,-local.x)*.045*sin(t*12.+seed+local.x*14.);
 vec3 p=vec3(center.x,max(marineFloor(center)+.17,-.42-.10*sin(seed))+.053*sin(seed+t*1.9),center.y);
 p.xz+=vec2(heading.x*local.x-heading.y*local.z,heading.y*local.x+heading.x*local.z);
 p.y+=local.y; p=refractedPoint(p,t);
 worldP=p;nor=vec3(heading.x*normal.x-heading.y*normal.z,normal.y,heading.y*normal.x+heading.x*normal.z);
 tint=paint;species=5.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`,To=`
float waterShade(vec2 p,float depth){
 vec2 forward=vec2(sin(vessel.z),cos(vessel.z));
 vec2 offset=p-vessel.xy-vec2(.33,.23)*(depth+.23);
 vec2 boat=vec2(dot(offset,vec2(forward.y,-forward.x)),dot(offset,forward));
 float hull=exp(-pow(length(boat/vec2(.76+depth*.12,1.49+depth*.16)),4.));
 vec2 dock=p-vec2(1.27+.27*depth,-1.40+.19*depth);
 vec2 edge=abs(dock)-vec2(.78,2.75);
 float pier=1.-smoothstep(-.17,.32+.15*depth,length(max(edge,vec2(0.)))+min(max(edge.x,edge.y),0.));
 return max(hull*.83,pier*.72);
}
`,Ft=`
in vec3 worldP,nor,tint;in float species;out vec4 pixel;uniform vec4 marine;uniform vec3 cameraPosition;uniform sampler2D reefShadow;uniform vec4 vessel;
${To}
${qo}
float causticLens(vec2 p,float t){
 vec2 warp=vec2(sin(p.y*1.21+t*.51)+.55*cos(p.x*1.92-t*.34),sin(p.x*.98-t*.59)+.54*sin(p.y*1.52+t*.42));
 vec2 q=p+.47*warp+.11*vec2(sin(3.68*p.x+2.31*p.y-t*.40),cos(3.42*p.y-1.67*p.x+t*.37));
 float a=sin(q.x*2.73+1.13*sin(q.y*2.17+t*.76)+t*.59);
 float b=cos(q.y*2.37+1.31*cos(q.x*2.43-t*.71)-t*.53);
 float c=sin(1.87*q.x-2.21*q.y+.92*cos(q.y*1.56+t*.49));
 float edge=min(abs(a+b*.78),abs(c+.67*b));
 return exp(-edge*edge*51.)*.67+exp(-edge*edge*370.)*.33;
}
void main(){
 float sun=marine.y,storm=marine.z,night=smoothstep(.48,.94,sun),dusk=1.-abs(2.*sun-1.);
 vec3 P=worldP,N=normalize(nor),L=normalize(vec3(-.48,.83,.29));
 float depth=max(0.,-P.y),range=length(cameraPosition-P);
 vec2 q=P.xz+P.y*vec2(.32,.21);
 float floorMask=1.-step(-.5,species),coarse=waterNoise(q*.37)+.37*waterNoise(q*1.06);
 vec2 reefBake=texture(reefShadow,P.xz/38.+.5).rg;
 float fleck=waterNoise(q*12.7+waterNoise(q*3.14));
 float grains=waterNoise(q*50.),wrinkles=sin(19.*q.y+4.*q.x+1.2*sin(q.x*2.)+3.*waterNoise(q*.57));
 float dunes=sin(.89*q.x-.97*q.y+1.5*sin(q.y*.53)+1.3*coarse);
 vec3 sand=mix(vec3(.45,.59,.44),vec3(.91,.84,.62),clamp(.44+.3*dunes+.22*(coarse-.5),0.,1.));
 float rubble=reefBake.y*smoothstep(.18,.82,.69*fleck+.31*coarse);
 sand=mix(sand,vec3(.26,.38,.31),rubble*.74);
 sand*=.92+.056*wrinkles+.084*(grains-.5);
 sand+=vec3(.19,.22,.12)*reefBake.y*smoothstep(.70,.88,grains)*(.3+.7*fleck);
 float sponge=1.-smoothstep(.03,.1,abs(species-1.));
 float pore=waterNoise(P.xz*89.+P.y*vec2(29.,74.));
 vec3 tissue=pow(clamp(tint,vec3(.001),vec3(1.28)),vec3(1.75))*(1.-sponge*.30*smoothstep(.64,.89,pore));
 tissue*=mix(.83,1.18,smoothstep(-.10,.76,N.y));
 vec3 c=mix(tissue,sand*(.59+.41*reefBake.x),floorMask);
 float light=.51+.42*max(dot(N,L),0.)+.10*max(N.y,0.);
 float caustic=causticLens(q*1.51,marine.x)*(.43+.51*waterNoise(q*.83+marine.x*.064))+.15*causticLens(q*2.81+.84,marine.x*1.18);
 float attenuation=exp(-.30*depth)*mix(1.,.39,storm)*mix(1.,.13,night);
 c*=light*(.92+.12*coarse);
 c+=vec3(.68,.99,.84)*caustic*attenuation*(.26+.22*floorMask)*(.42+.58*max(N.y,0.));
 float fresnel=1.-abs(normalize(cameraPosition-P).y);
 vec3 dyed=c*exp(-depth*vec3(.38,.12,.08));
 c=mix(vec3(.006,.29,.22),dyed,exp(-.27*depth*(1.+fresnel)));
 float shade=waterShade(P.xz,depth),cloudShade=waterNoise(q*.21+waterNoise(q*.47));
 vec3 depthColour=mix(vec3(.25,.56,.55),vec3(.12,.35,.34),smoothstep(1.1,3.5,depth));
 c*=mix(vec3(.90,.88,.83),depthColour,floorMask);
 c*=mix(vec3(1.),vec3(.25,.45,.51),shade);
 c*=1.-floorMask*.36*smoothstep(.44,.87,cloudShade);

 c=mix(c,c*vec3(.71,.91,1.08)+vec3(.022,.04,.066),storm*.73);
 c=mix(c,c*vec3(1.,.83,.73),dusk*.46);
 c=mix(c,vec3(.003,.018,.041)+c*vec3(.039,.093,.143),night);
 float lamp=exp(-.22*length(P.xz-vec2(1.,.4))*length(P.xz-vec2(1.,.4)));
 c+=vec3(.23,.12,.035)*night*lamp;
 c=mix(c,mix(vec3(.17,.53,.56),vec3(.036,.087,.12),night),smoothstep(32.,118.,range)*.74);
 pixel=vec4(c,1.);
}`,eo=`
float swell(vec2 q,float t,float storm){
 float a=sin(.92*q.x+.59*q.y-t*1.2);
 float b=sin(-1.28*q.x+1.64*q.y+t*1.55+.44*a);
 float c=sin(2.4*q.x+1.09*q.y-t*1.87+.62*b);
 return (.032+.071*storm)*a+(.022+.052*storm)*b+(.012+.029*storm)*c;
}
`,Jn=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 surfaceP;
${eo}
void main(){vec3 p=position;p.y=.025+swell(p.xz,marine.x,marine.z);surfaceP=p;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,Qn=`
in vec3 surfaceP;out vec4 pixel;uniform vec3 cameraPosition;
uniform sampler2D spectrum;uniform vec4 marine, vessel, trail0, trail1, trail2, trail3, trail4, trail5;
${eo}${Pt}${qo}${To}
float shoreDistance(vec2 q,vec2 radii){
 vec2 v=q/radii;float a=atan(v.y,v.x);
 return (length(v)-(1.+.04*sin(3.*a+.4)+.025*cos(5.*a-1.)))*min(radii.x,radii.y);
}
float contactFoam(vec2 p,float t,float noiseValue){
 float d=min(shoreDistance(p-vec2(0.,-7.),vec2(6.,4.)),shoreDistance(p-vec2(-10.,6.),vec2(2.7,2.1)));
 float breaker=d-.095*sin(t*1.56+p.y*.59)-.12*(noiseValue-.47);
 float inshore=1.-smoothstep(.04,.28,abs(breaker-.08));
 float wash=exp(-max(0.,breaker)*1.44)*(.5+.5*sin(breaker*14.-t*2.8+.64*sin(p.x*2.+p.y)))*smoothstep(-.01,.17,d);
 return max(inshore,wash*.68);
}
vec2 trailSection(vec2 p,vec4 a,vec4 b){
 vec2 ab=b.xy-a.xy;float span=dot(ab,ab);
 float h=clamp(dot(p-a.xy,ab)/max(span,.0001),0.,1.);
 float age=mix(a.z,b.z,h),density=mix(a.w,b.w,h);
 float offset=length(p-(a.xy+ab*h));
 float gating=step(.001,span)*density;
 float fan=.20+min(age,6.)*.29;
 float outer=exp(-pow(abs(offset-fan)/(.13+.055*age),2.));
 float inner=exp(-offset*offset/(.055+.16*age));
 return vec2(outer,inner)*exp(-age*.44)*gating;
}
float tugEdge(vec2 hull,float lengthwise,float beam){
 float along=clamp(hull.y/lengthwise,-1.,1.);
 float width=beam*pow(max(0.,1.-along*along),along<0.?.39:.70)*(1.-.14*along);
 return max(abs(hull.x)-width,abs(hull.y)-lengthwise);
}
void main(){
 float time=marine.x,sun=marine.y,storm=marine.z,night=smoothstep(.48,.94,sun),dusk=1.-abs(2.*sun-1.);
 vec2 p=surfaceP.xz;
 vec3 eye=normalize(cameraPosition-surfaceP);
 float distanceToEye=length(cameraPosition-surfaceP);
 float dx=swell(p+vec2(.05,0.),time,storm)-swell(p-vec2(.05,0.),time,storm);
 float dz=swell(p+vec2(0.,.05),time,storm)-swell(p-vec2(0.,.05),time,storm);
 float grade=waterNoise(p*.92+vec2(time*.15,-time*.13));
 vec2 disorder=vec2(waterNoise(p*1.76+time*.075),waterNoise(p*2.37-vec2(time*.084,0.)));

 vec2 q=p+vec2(.37*sin(p.y*.95+time*.47)+.12*sin(2.2*p.x-.93*p.y-time*.72),.41*sin(p.x*.69-time*.40)+.17*sin(1.67*p.y+.70*p.x+time*.62));
 q+=disorder*.51;
 float a=3.61*q.x+5.07*q.y+time*2.47+.94*sin(q.x*2.4-time*.68);
 float b=-5.38*q.x+4.12*q.y-time*2.15+1.3*sin(.75*q.y+time*.76);
 float c=11.3*q.x+7.33*q.y+time*3.4+1.4*sin(q.y*3.2-time);
 float fine=1.-smoothstep(16.,62.,distanceToEye);
 vec2 capillary=vec2(.18*cos(a)-.12*cos(b)+.055*cos(c)*fine,.245*cos(a)+.13*cos(b)+.037*cos(c)*fine);
 vec2 finetex=vec2(cos(18.4*q.x-12.6*q.y+time*4.3+2.1*sin(q.y*4.1+time)),cos(13.7*q.y+14.3*q.x-time*3.5+1.5*sin(q.x*5.2-time)));
 vec2 waveUv=q*.221+vec2(-.035,.021)*time;
 vec3 swellMap=texture(spectrum,waveUv).rgb;
 vec3 rippleMap=texture(spectrum,vec2(q.y*.400+.09*q.x,-q.x*.459)+vec2(.027,-.043)*time).rgb;
 vec2 tinySlope=(swellMap.xy-.5)*.55+vec2(.5-rippleMap.y,rippleMap.x-.5)*.32;
 capillary=capillary*.58+tinySlope*(.58+.88*grade)+finetex*(.025+.041*grade)*fine;capillary*=mix(.31,1.,1.-smoothstep(32.,135.,distanceToEye));
 vec3 N=normalize(vec3(-dx*10.-capillary.x*(.65+grade*.63),1.,-dz*10.-capillary.y*(.65+grade*.63)));
 vec3 lightDir=normalize(mix(vec3(-.49,.79,-.35),vec3(-.85,.30,-.42),dusk));
 vec3 H=normalize(eye+lightDir);
 float specular=pow(max(dot(N,H),0.),195.)*.50+pow(max(dot(N,H),0.),690.)*.90;
 float depth=max(0.,-marineFloor(p)),baseF=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 float shallow=exp(-depth*.57);
 vec3 water=mix(vec3(.002,.135,.137),vec3(.025,.39,.29),shallow);
 water*=.87+.19*grade+.11*N.y-.13*N.z;
 water*=.73+.4*waterNoise(p*.31+disorder*.16);
 float undulation=(swellMap.z-.53)*(.22+.22*storm)+(rippleMap.z-.5)*.12;
 water*=1.+undulation;
 float localShadow=waterShade(p,0.);water*=mix(vec3(1.),vec3(.20,.38,.44),localShadow);
 float cloud=waterNoise(p*.19+vec2(time*.035,0.))*.67+waterNoise(p*.53-vec2(0.,time*.045))*.33;
 vec3 sky=mix(vec3(.17,.43,.48),vec3(.45,.67,.65),cloud);
 water=mix(water,sky,clamp(.027+baseF*.63+.039*grade,0.,1.));
 water=mix(water,water*vec3(1.17,.89,.76)+vec3(.063,.012,0.),dusk*.76);
 water=mix(water,mix(vec3(.093,.252,.306),vec3(.36,.52,.56),grade+baseF*.25),storm*.72);
 water=mix(water,mix(vec3(.003,.014,.041),vec3(.028,.071,.108),baseF+grade*.25),night);
 vec3 stars=mix(vec3(1.,.98,.76),vec3(1.,.64,.35),dusk);
 stars=mix(stars,vec3(.49,.76,.94),night);float shine=specular*(1.-.69*storm)*mix(.62,1.,grade)*mix(1.,.54,night);
 shine*=smoothstep(.24,.72,disorder.x)*(.25+.75*disorder.y)*(1.-localShadow*.85);
 water+=stars*shine*.89;
 float grain=waterNoise(q*7.1+vec2(time*.62,-time*.53))*.64+waterNoise(q*19.-time*.57)*.36;
 float breakers=contactFoam(p,time,grade);
 vec2 boatOffset=p-vessel.xy,forward=vec2(sin(vessel.z),cos(vessel.z));
 vec2 hull=vec2(dot(boatOffset,vec2(forward.y,-forward.x)),dot(boatOffset,forward));
 float hullDist=tugEdge(hull,1.43,.58);
 vec2 towardEye=vec2(dot(eye.xz,vec2(forward.y,-forward.x)),dot(eye.xz,forward))/max(.16,eye.y);
 float underHull=min(hullDist,min(tugEdge(hull-towardEye*.18,1.33,.49),tugEdge(hull-towardEye*.36,1.16,.32)));
 float meniscus=1.-smoothstep(-.025,.25,underHull);
 // Integrate reflected sightlines against the red topside and lamp-lit wheelhouse.
 vec3 reflected=reflect(-eye,N);
 vec2 incident=vec2(dot(reflected.xz,vec2(forward.y,-forward.x)),dot(reflected.xz,forward))/max(.20,reflected.y);
 vec2 redAt=hull+incident*.17,railAt=hull+incident*.38,wallAt=hull+incident*.74;
 float topside=1.-smoothstep(-.15,.31,tugEdge(redAt,1.49,.65));
 float rail=1.-smoothstep(-.16,.28,tugEdge(railAt,1.51,.67));
 vec2 wheelBox=abs(wallAt-vec2(0.,.13))-vec2(.43,.48);
 float wheelhouse=1.-smoothstep(-.1,.26,max(wheelBox.x,wheelBox.y));
 vec3 reflectedPaint=mix(vec3(.22,.046,.021),vec3(.36,.23,.084),rail*.74);
 reflectedPaint=mix(reflectedPaint,mix(vec3(.33,.18,.034),vec3(.30,.16,.049),night),wheelhouse*.88);
 float mirrored=max(max(topside*.83,rail*.72),wheelhouse*.69)*smoothstep(-.07,.29,reflected.y);
 float mirrorAmount=mirrored*(.23+.53*(1.-clamp(eye.y,0.,1.)))*(.74+.26*swellMap.z);
 water=mix(water,reflectedPaint*(1.-.72*night),mirrorAmount);


 float hullRing=exp(-pow(abs(hullDist-.037-.017*sin(time*3.+hull.y*2.))/.067,2.));
 float bow=exp(-pow(abs(hullDist-.14)/.15,2.))*(.45+.55*smoothstep(-.9,.8,hull.y));
 vec2 tail=vec2(0.);
 tail=max(tail,trailSection(p,trail0,trail1));tail=max(tail,trailSection(p,trail1,trail2));
 tail=max(tail,trailSection(p,trail2,trail3));tail=max(tail,trailSection(p,trail3,trail4));tail=max(tail,trailSection(p,trail4,trail5));
 float engine=clamp(abs(vessel.w)*.61,0.,1.);
 float churn=tail.x*smoothstep(.24,.66,grain)*.96+tail.y*smoothstep(.40,.73,grain)*.79;
 float skin=pow(max(0.,.42*cos(a)+.35*cos(b)+.22*cos(c)+.19*(grade-.5)),5.);
 float froth=max(max(breakers*smoothstep(.21,.67,grain),churn),hullRing*(.33+.34*engine)*(.46+.81*grain)+bow*engine*.57);
 froth=max(froth,skin*(.17+.74*storm)*smoothstep(.29,.65,grain));
 vec2 quay=p-vec2(.12,1.07);
 float ribbon=exp(-abs(quay.x+.20*sin(6.*quay.y+time))/.39)*exp(-abs(quay.y)*.57);
 vec2 beam=p-vec2(-2.24,-7.95);
 vec2 beamDir=vec2(cos(.54*time+.72),sin(.54*time+.72));
 float litSea=pow(max(0.,dot(normalize(beam+vec2(.0001)),beamDir)),34.)*smoothstep(4.,7.,length(beam))*exp(-max(0.,length(beam)-7.)*.15);
 water+=vec3(.78,.43,.115)*night*ribbon*(.19+.89*skin);
 water+=vec3(.36,.29,.13)*night*litSea*(.11+.32*skin+.19*max(N.z,0.));
 float grazing=clamp((1.-eye.y)*.65,0.,1.);
 float crest=.58*cos(a)+.31*cos(b)+.14*cos(c)+.28*(disorder.x-.50);
 float lace=smoothstep(.61,.84,swellMap.z)*smoothstep(.46,.72,rippleMap.z);
 float glimmer=(.22*smoothstep(.57,.81,crest)+.39*lace)*smoothstep(.37,.70,grain)*(.40+.66*grazing)*(1.-localShadow);
 water+=mix(vec3(.71,.85,.68),vec3(.25,.42,.57),night)*glimmer;
 froth=max(froth,smoothstep(.74,.96,crest)*smoothstep(.49,.73,grain)*(.13+.48*storm));

 vec3 white=mix(vec3(.90,.98,.91),vec3(.26,.49,.56),night);
 water=mix(water,white,clamp(froth*1.14,0.,.91));
 float opacity=clamp(.17+.17*(1.-shallow)+.46*baseF+.14*storm+.12*night+.59*froth+.66*shine,.14,.98);
 // Oblique sightlines travel through metres of water before they reach sand.
 // A shallow eye must lose the bottom before the far clip plane intersects it.
 float offshore=smoothstep(9.5,20.,length(p-vec2(0.,-.9)));
 float penetration=smoothstep(.13,.55,eye.y)*(1.-offshore);
 penetration*=1.-.98*meniscus;
 opacity=mix(1.,opacity,penetration);opacity=max(opacity,mirrorAmount*.63);
 water*=mix(vec3(1.),vec3(.57,.78,.79),meniscus*.62);

 vec3 horizon=mix(vec3(.23,.42,.47),vec3(.016,.045,.078),night);
 water=mix(water,horizon,smoothstep(46.,170.,distanceToEye)*.73);
 pixel=vec4(water,opacity);
}`;function ea(){const e=new U,t=[],{reef:n,shadows:o}=Wn(),l={value:[0,0,0,0]},i={value:[4.2,2.9,0,0]},a=Xn(),r={marine:l,vessel:i,spectrum:{value:a}},c=Array.from({length:6},(s,p)=>{const u={value:[0,0,0,0]};return r["trail"+p]=u,u});function h(s,p,u,m,v,M=!1){const y=le({vertex:u,fragment:m,uniforms:v,cull:"none",...M?{blend:"alpha",depthWrite:!1}:{}}),x=new U(p,y);x.name=s,x.cull=!1,M&&(x.order=7),e.add(x),t.push(p)}const d={marine:l,vessel:i,reefShadow:{value:o}};h("Sand bars with moving caustics",Mo(118,!0),Zn,Ft,d),h("Gorgonians, tube sponges and living reef",n,Kn,Ft,d),h("Lagoon wrasses and butterflyfish",Gn(),Yn,Ft,d),h("Refracting tide, shorebreak and propeller wake",Mo(192),Jn,Qn,r,!0);function f(s){l.value[0]=s.time??0,l.value[1]=s.sun??0,l.value[2]=s.weather??0;const p=s.x??4.2,u=s.z??2.9,m=s.heading??0,v=s.speed??0;i.value[0]=p,i.value[1]=u,i.value[2]=m,i.value[3]=v;const M=s.wake??[],y=M.length;for(let x=0;x<c.length;x++){const g=y-1-Math.round(x*(y-1)/(c.length-1)),k=M[g],b=c[x].value;k?(b[0]=k.x,b[1]=k.z,b[2]=Math.max(0,k.age??x*.54),b[3]=Math.min(1,Math.max(.32,Math.abs(v)*.58))):(b[0]=p,b[1]=u,b[2]=0,b[3]=0)}}return{root:e,update:f,dispose(){for(const s of t)s.dispose();o.dispose(),a.dispose()}}}const Te=[[0,-7,6,4],[-10,6,2.7,2.1]],gt=e=>1+.04*Math.sin(3*e+.4)+.025*Math.cos(5*e-1),wt=(e,t,n)=>{const o=Math.min(1,Math.max(0,(n-e)/(t-e)));return o*o*(3-2*o)};function So(e,t,n){return(n?.32:.47)*(1-wt(.56,1.02,e))-.005-Math.max(0,e-1)*(3.65+2.1*Math.max(0,e-1))+Math.pow(Math.max(0,1-e),2)*(.048*Math.sin(3*t)+.036*Math.cos(t*2))+.028*Math.sin(e*23+t*2)*wt(.23,.64,e)*(1-wt(.72,1,e))}function ie(e,t,n=Te[0]){const o=(e-n[0])/n[2],l=(t-n[1])/n[3],i=Math.atan2(l,o);return So(Math.hypot(o,l)/gt(i),i,n===Te[1])}const ta=[[.065,.197,.019],[.091,.277,.028],[.043,.152,.024],[.133,.31,.032],[.058,.243,.032]];function oa(e,t,n,o,l,i,a,r,c){const h=[Math.cos(n),0,Math.sin(n)],d=[-h[2],0,h[0]],f=.1*Math.sin(c),s=m=>P(P(t,L(h,o*m)),[d[0]*f*o*m*m,o*(l*Math.sin(m*1.65)-i*m*m),d[2]*f*o*m*m]),p=m=>a*(.1+.9*Math.pow(Math.sin(Math.PI*(.03+.96*m)),.73));for(const m of[-1,1])for(let v=0;v<16;v++){const M=v/16,y=(v+1)/16,x=g=>P(P(s(g),L(d,m*p(g)*.68)),[0,-p(g)*.19,0]);e.face([s(M),x(M),x(y),s(y)],L(r,m>0?.98:.78),6,M,null,[d[0]*m*.28,.93,d[2]*m*.28])}const u=Array.from({length:13},(m,v)=>s(v/12));B(e,u,u.map((m,v)=>.038*(1-v/13)+.005),Q(r,[.51,.46,.1],.53),6,5);for(const m of[-1,1])for(let v=0;v<13;v++){const M=(v+.12)/13,y=s(M),x=s(Math.min(1,M+.077)),g=s(M+.038),k=a*(.12+.9*Math.pow(Math.sin(Math.PI*(.08+.89*M)),.65))*(.93+.11*Math.sin(c+3*v+m)),b=P(P(g,L(d,k*m)),P(L(h,o*(.065+.076*M)),[0,-k*(.51+.36*M),0])),N=P(g,L(d,k*.48*m));N[1]-=.108*k;const A=L(r,.78+.18*Math.sin(v*1.8+c)+.13*(m>0)),E=[m*d[0]*.22,.9,m*d[2]*.22];e.face([y,x,N],L(A,1.14),6,M,null,E),e.face([y,N,b],A,6,M,null,E),e.face([N,x,b],L(A,.9),6,M,null,E)}}function na(e,t,n,o,l,i,a){const r=ye(i),c=ie(t,n,a),h=[Math.cos(l),0,Math.sin(l)],d=[t,c-.025,n],f=m=>P(P(d,L(h,o*(.25*m*m-.095*Math.sin(m*Math.PI)))),[0,m*o,0]),s=Math.round(o*7);for(let m=0;m<s;m++){const v=m/s,M=(m+1)/s,y=o*(.029+.02*(1-v)+.021*Math.pow(1-v,8)),x=[f(v),f(v+.014),f(M)];B(e,x,[y*1.05,y*1.12,y*.94],Q([.27,.13,.046],[.48,.29,.105],.22+.56*r()),2,11)}const p=f(1),u=r()*q;for(let m=0;m<11;m++){const v=o*(.47+.22*r()),M=u+m*2.4,y=.6+.42*r(),x=.63+.52*r();oa(e,p,M,v,y,x,o*(.087+.023*r()),ta[m%5],r()*8)}for(let m=0;m<4;m++){const v=m*2.4+u;F(e,P(p,[.115*Math.cos(v),-.075-m*.034,.115*Math.sin(v)]),[.077,.11,.078],[.32,.2,.055],0)}}function aa(e,t,n,o,l,i){const a=ie(t,n,i);for(let r=0;r<9;r++){const c=r*2.4+l(),h=o*(.45+l()*.5),d=o*.12,f=[Math.cos(c),0,Math.sin(c)],s=[t,a,n],p=P(s,[f[0]*h*.44,h*.58,f[2]*h*.44]),u=P(s,[f[0]*h,h*(.46+l()*.51),f[2]*h]),m=[-f[2]*d,.012,f[0]*d],v=Q([.054,.18,.055],[.22,.4,.084],l());e.face([s,P(p,m),u,p],v,6,1,null,[.2,.91,.1]),e.face([p,u,P(p,L(m,-1)),s],L(v,.72),6,1,null,[-.2,.91,-.1])}}function ia(e){const t=ye(411282);for(const[n,o]of Te.entries()){const[l,i,a,r]=o,c=[],h=100;for(let d=0;d<=30;d++){const f=d<=22?d/22*1.04:1.04+(d-22)*.084,s=[];for(let p=0;p<h;p++){const u=p*q/h,m=gt(u),v=l+Math.cos(u)*a*f*m,M=i+Math.sin(u)*r*f*m,y=So(f,u,n),x=(ie(v+.03,M,o)-ie(v-.03,M,o))/.06,g=(ie(v,M+.03,o)-ie(v,M-.03,o))/.06,k=Q([.57,.344,.145],[.77,.538,.26],.49+.25*Math.sin(v*1.4+M)+.14*Math.cos(v-M*2)),b=Q(k,[.46,.34,.18],wt(.87,1.09,f)*.7);s.push(e.vertex([v,y,M],[-x,1,-g],b,1,1))}if(d)for(let p=0;p<h;p++){let u=(p+1)%h,m=c[d-1];e.index.push(m[p],s[u],s[p],m[p],m[u],s[u])}c.push(s)}for(let d=0;d<(n?30:78);d++){const f=t()*q,s=.75+.245*t(),p=l+a*Math.cos(f)*s*gt(f),u=i+r*Math.sin(f)*s*gt(f),m=.028+.08*t();F(e,[p,ie(p,u,o)+.006,u],[m,m*.32,m*(.6+.4*t())],Q([.7,.58,.38],[.4,.33,.23],t()),0,t()*q)}}for(const[n,o,l,i,a,r]of[[-4.15,-5.9,3.53,2.31,144,0],[-.68,-9.35,3.48,1.41,601,0],[3.96,-7.75,3.04,-.75,6648,0],[-11.05,5.68,2.2,2.6,771,1]])na(e,n,o,l,i,a,Te[r]);for(const[n,o,l,i]of[[-4.1,-6.1,.54,0],[-4.55,-5.7,.34,0],[-4.42,-7.95,.63,0],[-2.8,-8.6,.44,0],[2.85,-8.9,.61,0],[3.68,-7.85,.53,0],[3.95,-6,.31,0],[-.48,-9.43,.56,0],[-11.38,5.7,.34,1],[-11.42,5.28,.26,1]])aa(e,n,o,l,t,Te[i]);for(const[n,o,l,i,a]of[[-3.26,-8.95,.65,.72,0],[-4,-8.08,.56,.44,0],[3.13,-9.42,.69,.62,0],[-11.96,6.63,.44,.71,1],[-11.67,6.87,.52,.35,1],[-10.4,4.46,.56,1.08,1],[-10.79,4.51,.32,.55,1],[-8.19,6.9,.22,.44,1]]){const r=Q([.28,.32,.3],[.43,.42,.36],t());Bt(e,[n,ie(n,o,Te[a])-.05,o],l,i,l*.7,0,r,0,t)}}function sa(e){const n=new Uint8Array(1048576),o=e.pos,l=e.index,i=new Float32Array(o.length/3),a=new Float32Array(i.length);for(const[r,c,h]of[[0,.61,.46],[1,1.1,.52]]){for(let d=0;d<i.length;d++){const f=o[d*3+1];i[d]=(o[d*3]+c*f+14)*512/23-.5,a[d]=(o[d*3+2]+h*f+12)*512/22-.5}for(let d=0;d<l.length;d+=3){const f=l[d],s=l[d+1],p=l[d+2];if(e.p[f*4]===1)continue;const u=i[f],m=a[f],v=i[s]-u,M=a[s]-m,y=i[p]-u,x=a[p]-m,g=v*x-M*y;if(Math.abs(g)<1e-4)continue;const k=Math.max(0,Math.ceil(Math.min(u,i[s],i[p]))),b=Math.min(511,Math.floor(Math.max(u,i[s],i[p]))),N=Math.max(0,Math.ceil(Math.min(m,a[s],a[p]))),A=Math.min(511,Math.floor(Math.max(m,a[s],a[p]))),E=o[f*3+1],C=o[s*3+1]-E,T=o[p*3+1]-E;for(let I=N;I<=A;I++)for(let V=k;V<=b;V++){const Y=V-u,te=I-m,ae=(Y*x-te*y)/g,de=(v*te-M*Y)/g;if(ae<0||de<0||ae+de>1)continue;const oe=Math.round(Math.max(0,E+ae*C+de*T)*40),he=(V+I*512)*4+r;oe>n[he]&&(n[he]=Math.min(255,oe))}}}return new Kt({width:512,height:512,data:n,filter:"linear"})}function j(e,t,n,o,l=0,i=0){const a=[],r=Math.cos(i),c=Math.sin(i);for(const h of[-1,1])for(const d of[-1,1])for(const f of[-1,1]){const s=f*n[0]/2,p=d*n[2]/2;a.push([t[0]+s*r-p*c,t[1]+h*n[1]/2,t[2]+s*c+p*r])}for(const h of[[1,5,7,3],[0,2,6,4],[4,6,7,5],[2,0,1,3],[2,3,7,6],[1,0,4,5]])e.face(h.map(d=>a[d]),o,l,1)}const Me=[.91,.76,.48],se=[.95,.9,.73],Ve=[.68,.058,.027],ve=[.06,.068,.066],et=[.62,.38,.105],ko=[.058,.29,.239],yt=[-2.24,4.69,-7.95];function $(e,t,n,o,l,i=0,a=8){B(e,[t,n],[o,o],l,i,a)}function X(e,t,n,o,l,i,a,r=0,c=32){D(e,[t,o,n],[[i[0][0],.001,.001],...i.map(([h,d])=>[h,l*d,l*d]),[i.at(-1)[0],.001,.001]],a,r,0,c)}function ze(e,t,n,o,l,i=0,a=28){const r=Array.from({length:a+1},(c,h)=>P(t,[Math.cos(q*h/a)*n,0,Math.sin(q*h/a)*n]));B(e,r,r.map(()=>o),l,i,7)}function kt(e,t,n,o,l,i,a=0){const r=Array.from({length:13},(c,h)=>{const d=h/12;return[t[0]+d*(n[0]-t[0]),t[1]+d*(n[1]-t[1])-4*o*d*(1-d),t[2]+d*(n[2]-t[2])]});return B(e,r,r.map(()=>l),i,a,6),r}function ra(e){const[t,,n]=yt,o=a=>.86-(a-.45)*.09;X(e,t,n,.32,1.08,[[0,.97],[.13,1],[.27,.94],[.29,.92]],[.51,.47,.35]),X(e,t,n,.55,1.02,[[0,.98],[.07,1],[.18,.91],[.2,.87]],se);const l=[[.73,1.4,Me],[1.4,2.1,Ve],[2.1,2.83,se],[2.83,3.55,Ve],[3.55,3.88,se]];for(const[a,r,c]of l)D(e,[t,0,n],[[a,o(a),o(a)],[r,o(r),o(r)]],c,3,0,48);for(const[a,r]of[.78,1.09,1.4,1.75,2.1,2.46,2.83,3.19,3.55,3.86].entries()){const c=a===0||a===1||a===4||a===5||a===8||a===9?Me:Ve,h=o(r);D(e,[t,0,n],[[r-.011,h*.998,h*.998],[r,h*1.009,h*1.009],[r+.013,h,h]],L(c,.81),3,0,48)}j(e,[t,.6,n+.86],[.79,.14,.68],[.53,.48,.34]),j(e,[t,.72,n+.86],[.67,.12,.47],Me),j(e,[t,1.03,n+.79],[.48,.64,.09],[.32,.19,.069],2);const i=.245;for(let a=0;a<11;a++){const r=a*Math.PI/11,c=(a+1)*Math.PI/11,h=(d,f,s)=>[t+Math.cos(d)*f,1.35+Math.sin(d)*f,n+s];e.face([h(r,i,.831),h(r,.32,.831),h(c,.32,.831),h(c,i,.831)],a%3?Me:se,3,1,null,[0,0,1]),e.face([[t,1.344,n+.822],h(r,i,.822),h(c,i,.822)],[.32,.19,.069],2,1,null,[0,0,1])}for(const a of[-1,1])j(e,[t+.29*a,1.065,n+.79],[.09,.62,.11],Me);for(const a of[.91,1.23])j(e,[t,a,n+.85],[.35,.038,.033],ve,4);F(e,[t+.16,1.09,n+.868],[.035,.04,.025],et,4);for(const[a,r]of[[1.72,.2],[2.5,1.29],[3.23,.58]]){const c=Math.cos(r),h=Math.sin(r),d=o(a),f=-r,s=p=>[t+c*(d+p),a,n+h*(d+p)];j(e,s(.006),[.085,.39,.25],Me,0,f),j(e,s(.049),[.027,.29,.17],[.098,.28,.24],5,f),j(e,s(.068),[.014,.021,.18],ve,0,f)}X(e,t,n,3.85,.8,[[0,.73],[.11,.82],[.19,.99],[.26,1],[.3,.95]],se),X(e,t,n,4.08,.81,[[0,.99],[.045,1],[.075,.94]],[.28,.14,.075],4);for(let a=0;a<18;a++){const r=q*a/18,c=.745,h=t+Math.cos(r)*c,d=n+Math.sin(r)*c;$(e,[h,4.14,d],[h,4.48,d],.019,ve,4,6)}for(const a of[4.27,4.47])ze(e,[t,a,n],.746,.019,ve,4);X(e,t,n,4.13,.56,[[0,1],[.06,.99],[.11,.93]],[.31,.151,.053],4);for(let a=0;a<8;a++){const r=q*a/8+.1,c=t+.5*Math.cos(r),h=n+.5*Math.sin(r);$(e,[c,4.22,h],[c,5.05,h],.037,ve,4)}for(const a of[4.26,4.46,4.93,5.02])ze(e,[t,a,n],.495,a===4.46?.013:.027,ve,4,8);X(e,t,n,4.29,.22,[[0,.94],[.065,1],[.115,.65]],et,4),F(e,yt,[.202,.298,.202],[1,.64,.23],8);for(let a=0;a<7;a++){const r=(a-3)*.066,c=.21*Math.sqrt(1-(r/.34)**2);ze(e,[t,yt[1]+r,n],c,.017,[.98,.77,.37],8,22)}X(e,t,n,5,.67,[[0,.95],[.045,1],[.09,.92],[.17,.74],[.3,.37],[.35,.2],[.39,.1]],Ve,4,24),ze(e,[t,5.049,n],.652,.023,[.32,.087,.035],4),$(e,[t,5.36,n],[t,5.7,n],.026,ve,4),F(e,[t,5.51,n],[.078,.083,.078],et,4),$(e,[t-.22,5.64,n],[t+.23,5.64,n],.019,ve,4),e.face([[t+.08,5.66,n],[t+.24,5.75,n],[t+.24,5.66,n]],et,4,1,null,[0,0,1])}function ca(e){const t=ye(72092),n=1.66,o=-7.05,l=1.3,i=.93,a=1.98,r=[.58,.34,.15],c=[.46,.24,.08],h=[.78,.59,.31],d=[.17,.49,.38],f=[.73,.092,.044];j(e,[n,.57,o],[2.85,.26,2.07],[.46,.44,.33]),j(e,[n,1.28,o],[l*2,1.45,i*2],h,2);for(let g=0;g<11;g++){const k=.66+.119*g,b=L(h,.9+.1*t());for(const N of[-1,1])j(e,[n,k,o+N*.936],[2.62,.026,.026],b,2),j(e,[n+N*1.306,k,o],[.026,.026,1.86],b,2)}for(const g of[-1,1])for(const k of[-1,1])j(e,[n+g*l,1.29,o+k*i],[.082,1.47,.082],se,2);for(const g of[-1,1]){const k=n+g*l;e.face([[k,1.97,o-i],[k,1.97,o+i],[k,2.83,o]],h,2,1,null,[g,0,0])}const s=1.105,p=1.5,u=2.87,m=(g,k,b,N=0)=>[n+g,u-(u-a)*b/s+N,o+k*b];for(const g of[-1,1]){const k=[0,.8,.64*g];e.face([m(-p,g,0),m(p,g,0),m(p,g,s),m(-p,g,s)],[.31,.077,.034],0,1,null,k),j(e,[n,a-.045,o+s*g],[3.06,.136,.11],c,2);for(let b=0;b<5;b++){const N=.219*b,A=b%2?-1:0,E=.223;for(let C=A;C<14;C++){let T=Math.max(-p,-p+(C+(b%2?.5:0))*E),I=Math.min(p,-p+(C+1+(b%2?.5:0))*E);if(I-T<.038)continue;const V=.008,Y=T+V,te=I-V,ae=Math.min(s+.025,N+.251+.015*t());let de=Q([.35,.041,.023],[.78,.145,.057],.22+.76*t()),oe=null;for(let he=0;he<6;he++){const nt=he/5,ue=Y+(te-Y)*nt,_e=.054*Math.sin(Math.PI*nt)+.019,Ne=[m(ue,g,N,_e),m(ue,g,ae,_e+.014),m(ue,g,ae,_e-.017)];oe&&(e.face([oe[0],Ne[0],Ne[1],oe[1]],L(de,.85+.19*Math.sin(Math.PI*(he-.5)/5)),0,1,null,[.48*Math.cos(Math.PI*(he-.5)/5),.78,.57*g]),e.face([oe[1],Ne[1],Ne[2],oe[2]],L(de,.64),0,1,null,[0,-.12,g])),oe=Ne}}}for(const b of[-p,p])$(e,m(b,g,0),m(b,g,s,.012),.045,r,2)}for(let g=0;g<13;g++){const k=n-1.52+g*.239;$(e,[k,u+.047,o],[k+.23,u+.047,o],.091,Q([.46,.074,.032],f,t()),0,12)}const v=n+.63,M=o-.26;j(e,[v,2.99,M],[.31,.78,.32],[.36,.176,.094],3);for(let g=0;g<5;g++){const k=2.64+g*.147;j(e,[v,k,M],[.328,.017,.337],Me),j(e,[v+(g%2?.07:-.07),k+.079,M+.16],[.017,.14,.014],Me)}j(e,[v,3.4,M],[.41,.12,.41],Ve,3),j(e,[v,3.462,M],[.255,.008,.255],ve);const y=(g,k,b,N=!1)=>{const A=(C,T,I)=>N?[g+I,k+T,b+C]:[g+C,k+T,b+I],E=(C,T,I,V,Y,te,ae,de=0)=>j(e,A(C,T,I),N?[te,Y,V]:[V,Y,te],ae,de);E(0,0,0,.83,.79,.07,c,2),E(0,0,.046,.68,.63,.05,d,5);for(const C of[-.32,0,.32])E(C,0,.081,.029,.65,.025,se);for(const C of[-.308,0,.308])E(0,C,.082,.69,.029,.027,se);for(const C of[-1,1]){E(C*.55,0,.017,.223,.72,.093,ko,2);for(let T=0;T<7;T++)E(C*.55,-.26+.085*T,.078,.168,.042,.035,[.099,.39,.31],2)}E(0,-.389,.039,.9,.073,.18,se)},x=o+i+.01;y(n-.56,1.39,x),y(n+l+.009,1.38,o+.07,!0),j(e,[n+.68,1.07,x+.016],[.72,1.16,.08],c,2),j(e,[n+.68,1.07,x+.078],[.59,1.055,.041],ko,2);for(let g=0;g<4;g++)j(e,[n+.49+g*.123,1.07,x+.102],[.02,1.02,.009],[.071,.325,.253],2);j(e,[n+.68,1.31,x+.105],[.33,.34,.023],d,5),j(e,[n+.68,1.31,x+.121],[.027,.344,.02],se),F(e,[n+.903,1.03,x+.139],[.034,.04,.028],et,4),j(e,[n+.67,.573,x+.22],[.9,.16,.42],[.54,.42,.25]);for(let g=0;g<11;g++){const k=n-1.35+g*.246,b=k+.245,N=g%2===0?Ve:se,A=E=>1.958-.236*E-.04*Math.sin(Math.PI*E);for(let E=0;E<4;E++){const C=E/4,T=(E+1)/4;e.face([[k,A(C),x+.72*C],[b,A(C),x+.72*C],[b,A(T),x+.72*T],[k,A(T),x+.72*T]],N,7,1,null,[0,.96,.26])}for(let E=0;E<5;E++){const C=E/5,T=(E+1)/5,I=V=>[k+(b-k)*V,1.654-.073*Math.sin(Math.PI*V),x+.72];e.face([[I(C)[0],A(1),x+.72],[I(T)[0],A(1),x+.72],I(T),I(C)],L(N,.88),7,1,null,[0,0,1])}}for(const g of[-1,1])$(e,[n+1.33*g,.46,x+.7],[n+1.33*g,1.754,x+.7],.027,c,2)}function la(e){ra(e),ca(e)}const we=[.46,.255,.104],$e=[.251,.145,.074],Le=[.58,.37,.13],De=[.077,.088,.083],tt=[.54,.4,.2],Wt=[.93,.85,.63],Lo=[.77,.062,.036],Ao=[[.12,1.88,1.07],[1.87,1.81,-2.01],[.12,1.78,-4.13]];function da(e,t,n,o){X(e,t,n,-.49,.108,[[0,.83],[.52,1],[.85+.47,1],[.85+.49,.93]],$e,2,12),ze(e,[t,.68,n],.11,.015,[.3,.28,.22],4,12),X(e,t,n,.785,.126,[[0,.97],[.042,1],[.061,.93]],we,2,12)}function ha(e,[t,n,o]){X(e,t,o,.54,.095,[[0,1],[.08,1],[.109,.7],[.14,.44]],De,4,12),$(e,[t,.65,o],[t,n-.3,o],.024,De,4),X(e,t,o,n-.38,.07,[[0,.8],[.045,1],[.07,.8]],Le,4),X(e,t,o,n-.32,.096,[[0,.7],[.034,.92],[.07,1],[.241,.86],[.26,.72]],[.94,.72,.3],8,8);for(let l=0;l<4;l++){const i=l*q/4+.4;$(e,[t+.089*Math.cos(i),n-.29,o+.089*Math.sin(i)],[t+.08*Math.cos(i),n-.07,o+.08*Math.sin(i)],.014,De,4)}X(e,t,o,n-.075,.134,[[0,.82],[.018,1],[.054,.75],[.092,.24]],De,4,8),F(e,[t,n+.025,o],[.03,.03,.03],Le,4)}function It(e,t,n,o,l,i=0,a=we){const r=(h,d,f)=>[t+Math.cos(i)*h-Math.sin(i)*f,n+d,o+Math.sin(i)*h+Math.cos(i)*f],c=(h,d,f,s,p,u,m)=>j(e,r(h,d,f),[s,p,u],m,2,i);c(0,l*.48,0,l*.95,l*.91,l*.92,$e);for(let h=0;h<4;h++)c(0,l*(.15+.215*h),0,l,.19*l,l,L(a,.8+.1*(h%3))),c(l*(-.36+.24*h),l*.962,0,l*.222,l*.085,l,L(a,.86+.06*(h%3)));for(const h of[-1,1])for(const d of[-1,1])c(h*.445*l,l*.48,d*.49*l,l*.1,l,.062*l,a);for(const h of[-1,1])$(e,r(-l*.44,l*.1,h*l*.52),r(l*.44,l*.87,h*l*.52),l*.043,a,2,4)}function fa(e,t,n,o){const l=Array.from({length:29},(i,a)=>[t,n+Math.sin(a*q/28)*.18,o+Math.cos(a*q/28)*.18]);B(e,l,l.map(()=>.067),[.046,.059,.059],0,9),kt(e,[t-.12,.62,o],[t,n+.16,o],.035,.016,tt)}function pa(e){const t=ye(63898),n=-4.91,o=1.33,l=[-4.73,-3.11,-1.4,.23,1.16];for(const i of[.3,1.7])j(e,[i,.382,(n+o)*.5],[.158,.216,o-n],$e,2);for(let i=0;i<30;i++){const a=n+(i+.5)*(o-n)/30,r=Q([.35,.207,.101],[.69,.47,.235],.17+.7*t());j(e,[1+.013*(t()-.5),.49+.01*t(),a],[1.79+.043*t(),.11,(o-n)/30-.013],r,2,(t()-.5)*.012);for(const c of[.26,1.74])X(e,c,a,.551,.021,[[0,.95],[.006,1]],[.14,.13,.09],4,6)}for(const i of[.13,1.87])for(const a of l)da(e,i,a);for(const i of l)j(e,[1,.31,i],[2,.175,.136],$e,2);for(const i of[.12,1.88])for(let a=1;a<l.length;a++){const r=l[a-1],c=l[a];$(e,[i,-.067,r],[i,.373,c],.044,$e,2,6)}for(let i=1;i<l.length;i++){const a=l[i-1],r=l[i];for(const c of[.9,.735])kt(e,[.13,c,a],[.13,c,r],c===.9?.1:.064,.018,tt)}for(const i of[-3.17,-.8,.82])fa(e,1.962,.215,i);for(const i of[.39,1.59])X(e,i,1.14,.545,.108,[[0,1],[.033,.99],[.046,.67],[.133,.65],[.151,.89],[.196,.84]],De,4,12);for(let i=0;i<3;i++)ze(e,[1.49,.572+.022*i,.68],.146-i*.008,.017,tt,2,22);kt(e,[1.63,.58,.68],[1.76,.57,.26],.015,.016,tt);for(const i of[-.5,-.14]){const a=[[1.66,.565,i],[1.83,.68,i],[2.02,.65,i],[2.055,.5,i],[2.06,-.31,i]];B(e,a,a.map(()=>.025),Le,4,8)}for(const i of[.39,.18,-.03,-.24])$(e,[2.06,i,-.5],[2.06,i,-.14],.022,Le,4);It(e,.53,.546,-3.6,.48,-.07),It(e,.51,1.019,-3.58,.35,.15,[.63,.28,.12]),It(e,1.36,.548,-4.32,.45,.05,[.5,.34,.125]);for(const i of Ao)ha(e,i)}function ua(e,t,n){const o=ie(t,n),l=o+1.6,i=1.05;$(e,[t,o-.03,n],[t,l+.05,n],.03,[.58,.32,.104],2);const a=[t,l,n],r=12,c=(h,d,f)=>[t+d*Math.cos(h),l+f,n+d*Math.sin(h)];for(let h=0;h<r;h++){const d=q*h/r,f=q*(h+1)/r,s=h%2===0?Lo:Wt;for(let p=0;p<5;p++){const u=p/5,m=(p+1)/5,v=d+(f-d)*u,M=d+(f-d)*m,y=g=>-.335+.028*Math.sin(g*Math.PI),x=g=>-.105+.018*Math.sin(g*Math.PI);e.face([a,c(v,i*.63,x(u)),c(M,i*.63,x(m))],s,7,1,null,[Math.cos((v+M)/2)*.28,.94,Math.sin((v+M)/2)*.28]),e.face([c(v,i*.63,x(u)),c(v,i,y(u)),c(M,i,y(m)),c(M,i*.63,x(m))],s,7,1,null,[Math.cos((v+M)/2)*.45,.85,Math.sin((v+M)/2)*.45]),e.face([c(v,i,y(u)),c(v,i,y(u)-.06-.06*Math.sin(Math.PI*u)),c(M,i,y(m)-.06-.06*Math.sin(Math.PI*m)),c(M,i,y(m))],L(s,.91),7,1,null,[Math.cos((v+M)/2),.1,Math.sin((v+M)/2)])}$(e,[t,l-.37,n],c(d,i*.74,-.218),.01,[.63,.47,.26],0,5)}F(e,[t,l+.04,n],[.067,.086,.067],Le,4);for(const[h,d,f]of[[.37,.22,.32],[-.42,.37,-.2]]){const s=(p,u,m)=>[t+h+p*Math.cos(f)-m*Math.sin(f),o+u,n+d+p*Math.sin(f)+m*Math.cos(f)];for(const p of[-1,1])$(e,s(p*.2,.035,.24),s(p*.2,.62,-.22),.021,we,2),$(e,s(p*.2,.04,-.24),s(p*.2,.28,.22),.021,we,2);for(let p=0;p<5;p++){const u=-.18+p*.072,m=p%2?[.081,.41,.33]:Wt;e.face([s(u,.28,.2),s(u+.071,.28,.2),s(u+.071,.2,-.01),s(u,.2,-.01)],m,7,1,null,[0,1,0]),e.face([s(u,.2,-.01),s(u+.071,.2,-.01),s(u+.071,.59,-.21),s(u,.59,-.21)],m,7,1,null,[0,.55,.78])}}}function ma(e){const l=ie(-9.24,6.26,Te[1])+.045,i=(d,f,s)=>[-9.24+Math.cos(-.71)*d-Math.sin(-.71)*s,l+f+.1*s,6.26+Math.sin(-.71)*d+Math.cos(-.71)*s],a=[[],[]],r=15,c=[.45,.208,.071],h=[.49,.27,.117];for(let d=0;d<=r;d++){const f=d/r,s=(f-.5)*2.12,p=.39*Math.pow(Math.sin(Math.PI*f),.68)+.018,u=.11*Math.pow(Math.abs(2*f-1),4);for(const[x,g]of[-1,1].entries())a[x].push(i(g*p,.385+u,s));if(!d)continue;const m=(d-1)/r,v=(m-.5)*2.12,M=.39*Math.pow(Math.sin(Math.PI*m),.68)+.018,y=.11*Math.pow(Math.abs(2*m-1),4);for(const x of[-1,1])for(let g=0;g<4;g++){const k=g/4,b=(g+1)/4,N=(C,T,I,V)=>i(x*T*(.26+.74*Math.sqrt(C)),.025+C*.36+V,I);e.face([N(k,M,v,y),N(b,M,v,y),N(b,p,s,u),N(k,p,s,u)],L(c,.72+.12*g),2,1,null,[x*Math.cos(-.71),.22,x*Math.sin(-.71)]);const A=N(b,M,v,y),E=N(b,p,s,u);$(e,A,E,.009,[.31,.153,.058],2,5)}}for(const d of a)B(e,d,d.map(()=>.031),[.71,.43,.192],2,8);for(const d of[-.4,.22,.62]){const f=.333*(1-d*d),s=i(-f,.295,d),p=i(f,.295,d);e.face([s,p,i(f,.295,d+.118),i(-f,.295,d+.118)],h,2,1,null,[0,1,0])}for(let d=0;d<5;d++){const f=(d-2)*.074,s=.66-.12*Math.abs(d-2);e.face([i(f-.029,.095,-s),i(f+.029,.095,-s),i(f+.029,.095,s),i(f-.029,.095,s)],L(h,.68+d*.06),2,1,null,[0,1,0])}$(e,i(-.21,.37,-.77),i(.18,.4,.48),.022,we,2),e.face([i(.18,.4,.47),i(.26,.398,.52),i(.31,.399,.79),i(.23,.4,.81)],we,2,1,null,[0,1,0])}function va(e){const t=[-.76,2.44,-4.78],n=[1.94,2.53,-3.41];for(const i of[t,n])$(e,[i[0],.34,i[2]],i,.026,we,2),F(e,i,[.056,.058,.056],Le,4);const o=i=>[t[0]+(n[0]-t[0])*i,t[1]+(n[1]-t[1])*i-1.2*i*(1-i),t[2]+(n[2]-t[2])*i];kt(e,t,n,.3,.014,tt);const l=[Lo,[.92,.53,.077],[.065,.43,.42],Wt];for(let i=0;i<9;i++){const a=.055+i*.104,r=o(a),c=o(a+.062),h=o(a+.04);h[1]-=.212+i%3*.016,h[2]+=.038,e.face([r,h,c],l[i%4],7,1,null,[-.38,.12,.92])}}function xa(e){const t=(f,s)=>ie(f,s);function n(f,s,p,u){const m=t(f,s);X(e,f,s,m,p,[[0,.76],[.05*u,.85],[.27*u,.97],[.55*u,1],[.84*u,.92],[u,.82]],we,2,15);for(const v of[.13,.5,.87])ze(e,[f,m+v*u,s],p*(v===.5?1.006:.91),.018,De,4,15);ze(e,[f,m+u,s],p*.8,.015,Le,4,15)}n(3.27,-6.05,.238,.53),n(3.56,-6.29,.183,.4);const o=1.2,l=-5.51,i=t(o,l);for(const f of[-1,1])for(const s of[-1,1])j(e,[o+f*.41,i+.235,l+s*.2],[.056,.47,.057],$e,2);j(e,[o,i+.47,l],[.99,.08,.49],we,2);for(const f of[-1,1])j(e,[o,i+.59,l+f*.217],[.9,.155,.033],[.64,.2,.065],2);for(const f of[-1,1])j(e,[o+.438*f,i+.59,l],[.029,.155,.43],[.69,.27,.1],2);for(let f=0;f<5;f++){const s=o+(f-2)*.155,p=l+(f%2?.014:-.025),u=f%2?[.36,.53,.47]:[.56,.63,.53];F(e,[s,i+.625,p],[.057,.041,.135],u,4,.26);const m=i+.633;e.face([[s,m,p-.108],[s-.064,m,p-.187],[s+.078,m,p-.161]],u,4,1,null,[0,1,0])}const a=[-3.86,t(-3.86,-5.88),-5.88],r=1.24,c=(f,s,p)=>[a[0]+s+.14*f,a[1]+f*r,a[2]+p-.19*f],h=[0,.12,.3,.55,.76,.94,1],d=[.065,.17,.215,.222,.18,.079,.009];for(let f=0;f<h.length-1;f++)for(let s=0;s<6;s++){const p=h[f],u=h[f+1],m=s/6*2-1,v=(s+1)/6*2-1,M=s===2||s===3?[.94,.8,.44]:[.054,.46,.37],y=(x,g,k)=>c(x,k*g,.047*(1-k*k));e.face([y(p,d[f],m),y(p,d[f],v),y(u,d[f+1],v),y(u,d[f+1],m)],M,4,1,null,[.08,.1,1])}for(const[f,s,p,u]of[[2.37,-5.57,.35,.24],[2.13,-5.14,.32,.21],[1.81,-4.89,.29,.15]])F(e,[f,t(f,s)+.014,s],[p,.047,u],[.56,.46,.31],0,.33)}function ga(e){pa(e),ua(e,-2.77,-4.82),va(e),ma(e),xa(e)}const wa=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 harbour;
out vec3 worldP,worldN,pigment;out float kind;
void main(){
 vec3 p=position;
 if(spec.x>5.5&&spec.x<6.5){
  float wind=.021+.066*harbour.z;
  float leaf=clamp((p.y-.86)*.44,0.,1.);
  p.x+=wind*leaf*(sin(p.z*1.4+p.x*.84+harbour.x*1.53)+.30*sin(p.x*2.-harbour.x*2.07));
  p.z+=wind*.42*leaf*sin(p.x*1.35+harbour.x*1.61);
 }
 vec4 w=modelMatrix*vec4(p,1.);worldP=w.xyz;worldN=normalize(mat3(modelMatrix)*normal);pigment=paint;kind=spec.x;
 gl_Position=projectionMatrix*viewMatrix*w;
}`,ya=`
in vec3 worldP,worldN,pigment;in float kind;uniform vec4 harbour;uniform vec3 cameraPosition;uniform sampler2D orchardShadow;out vec4 pixel;
float sandHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+31.32);return fract((p.x+p.y)*p.z);}
float shadowOval(vec2 d,vec2 r){float s=dot(d/r,d/r);return exp(-1.68*s);}
float atlasBlock(vec3 p,vec2 slope,float late,float bias){
 vec2 uv=(p.xz+slope*p.y+vec2(14.,12.))/vec2(23.,22.);
 vec2 s=vec2(.00165,.00165);float base=(p.y+bias)*40./255.;
 vec2 a=texture(orchardShadow,uv+vec2(-s.x,-s.y)).rg;
 vec2 b=texture(orchardShadow,uv+vec2(s.x,-s.y)).rg;
 vec2 c=texture(orchardShadow,uv+vec2(-s.x,s.y)).rg;
 vec2 d=texture(orchardShadow,uv+s).rg;
 vec4 heights=mix(vec4(a.x,b.x,c.x,d.x),vec4(a.y,b.y,c.y,d.y),late);
 return dot(smoothstep(vec4(base),vec4(base+.012),heights),vec4(.25));
}
float nearLamp(vec3 p,vec3 l){vec3 d=p-l;float r2=dot(d,d);float hood=1.-.87*smoothstep(.10,.74,d.y);return hood*(1.-smoothstep(2.5,12.,r2))/(1.+2.6*r2);}
void main(){
 vec3 P=worldP,N=normalize(worldN),V=normalize(cameraPosition-P);
 float sun=harbour.y,night=smoothstep(.38,.96,sun),dusk=sin(sun*3.14159),wet=harbour.z;
 vec3 L=normalize(mix(vec3(-.50,.82,-.38),vec3(-.80,.73,-.38),dusk));
 vec3 H=normalize(L+V);float ndl=dot(N,L),sky=.5+.5*N.y;
 vec3 direct=mix(vec3(1.12,1.03,.83),vec3(1.20,.71,.40),dusk);
 vec3 ambient=mix(vec3(.223,.24,.235),vec3(.48,.54,.54),sky);
 float diffuse=max(0.,ndl),soft=smoothstep(-.26,.39,ndl);
 vec3 lighting=ambient+direct*(.15*soft+.59*diffuse+.064);
 vec3 moon=vec3(.057,.083,.135)+vec3(.115,.176,.29)*max(0.,dot(N,normalize(vec3(.37,.50,-.70))))+.032*sky;
 lighting=mix(lighting,moon,night)*(1.-.20*wet);
 float cast0=atlasBlock(P,vec2(.61,.46),0.,kind>.5&&kind<1.5?.025:.079);
 float cast1=atlasBlock(P,vec2(1.10,.52),1.,kind>.5&&kind<1.5?.025:.088);
 float occluded=mix(cast0,cast1,dusk);
 float shadeCut=occluded*(1.-.50*wet)*(1.-.83*night);
 lighting*=mix(vec3(1.),vec3(.34,.43,.47),shadeCut);
 vec3 c=pigment*lighting;
 float grit=sandHash(floor(P*151.));
 if(kind>.5&&kind<1.5){
  if(P.y<-.025 && smoothstep(.026,.235,-P.y)>sandHash(vec3(floor(P.xz*140.),14.)))discard;
  float tower=shadowOval(P.xz-vec2(-2.24,-7.95),vec2(1.65,1.55));
  float house=shadowOval(P.xz-vec2(1.66,-7.05),vec2(2.1,1.56));
  float shade=shadowOval(P.xz-vec2(-2.54,-5.06),vec2(1.09,.89));
  float ferns=shadowOval(P.xz-vec2(-4.40,-6.22),vec2(1.15,.87))+shadowOval(P.xz-vec2(4.18,-8.22),vec2(1.27,.78));
  float palm=shadowOval(P.xz-vec2(-10.89,5.26),vec2(.90,.69));
  float dory=shadowOval(P.xz-vec2(-9.21,6.26),vec2(.76,.98));
  c*=1.-clamp(.58*max(max(tower,house),dory)+.34*shade+.26*(ferns+palm),0.,.66);
  c*=.922+.099*grit+.021*sin(20.*P.x+7.*P.z+1.7*sin(P.z*2.6));
 }else if(kind>1.5&&kind<2.5){
  float fibres=sin(P.x*9.+P.z*169.+P.y*107.+2.*sin(P.x*2.9+P.z)+2.*sin(P.z*7.));
  c*=.961+.028*fibres+.031*grit;
 }else if(kind>2.5&&kind<3.5){
  float renderGrain=sin(P.x*58.+P.y*17.)*cos(P.z*33.-P.y*39.);
  c*=.965+.026*grit+.015*renderGrain;
 }else if(kind>3.5&&kind<4.5){
  c+=mix(direct,vec3(.17,.29,.44),night)*(.27*pow(max(0.,dot(H,N)),38.)+.027*pow(1.-abs(dot(V,N)),3.));
 }else if(kind>4.5&&kind<5.5){
  vec3 skyGlass=mix(c*.40,vec3(.20,.48,.48),.52+.27*sky)+.11*pow(1.-abs(dot(N,V)),3.);
  c=mix(skyGlass,vec3(1.25,.67,.19)*(.82+.12*grit),smoothstep(.28,.80,sun));
 }else if(kind>5.5&&kind<6.5){
  c+=pigment*vec3(.29,.32,.085)*abs(dot(N,V))*(1.-night);c*=.96+.045*grit;
 }else if(kind>7.5){
  c=mix(pigment*(.83+.24*sky),vec3(2.2,1.50,.56)*(.97+.03*sin(harbour.x*3.6)),smoothstep(.28,.77,sun));
 }
 if(kind<7.5){
  float pool=nearLamp(P,vec3(.12,1.65,1.07))+nearLamp(P,vec3(1.87,1.57,-2.01))+nearLamp(P,vec3(.12,1.54,-4.13));
  pool+=1.40*nearLamp(P,vec3(1.06,1.39,-6.02))+1.16*nearLamp(P,vec3(3.03,1.4,-6.96));
  c+=pigment*vec3(1.47,.68,.14)*pool*night;
  vec3 lampVector=P-vec3(-2.24,4.69,-7.95);
  float a=.54*harbour.x+.72;
  float focus=dot(normalize(lampVector),normalize(vec3(cos(a),-.045,sin(a))));
  c+=vec3(1.0,.64,.24)*pigment*night*pow(max(0.,focus),38.)/(1.+.043*dot(lampVector,lampVector));
 }
 float haze=clamp(1.-exp(-(.003+.026*wet)*max(0.,length(cameraPosition-P)-5.)),0.,.53);
 c=mix(c,mix(vec3(.46,.64,.67),vec3(.071,.101,.16),night),haze);
 pixel=vec4(c,1.);
}`,Ma=`
in vec3 position;uniform vec3 cameraPosition;uniform vec4 harbour;
uniform mat4 projectionMatrix,viewMatrix;out vec2 beamUV;
void main(){
 float a=.54*harbour.x+.72;vec3 origin=vec3(-2.24,4.69,-7.95),aim=normalize(vec3(cos(a),-.045,sin(a)));
 vec3 center=origin+aim*(.20+position.x*12.);
 vec3 side=normalize(cross(aim,normalize(cameraPosition-center)));
 vec3 p=center+side*position.y*(.105+1.00*position.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);beamUV=position.xy;
}`,ka=`
in vec2 beamUV;uniform vec4 harbour;out vec4 pixel;
void main(){
 float u=beamUV.x,v=abs(beamUV.y);
 float body=(1.-smoothstep(.02,1.,v))*(1.-smoothstep(.0,1.,u));
 float strength=smoothstep(.25,.88,harbour.y)*(.65+.53*harbour.z);
 float density=.19+.30*exp(-u*5.)+.030*pow(sin(u*15.-harbour.x*.47),2.);
 pixel=vec4(vec3(1.14,.89,.47)*density*strength*body,0.);
}`,za=`
in vec3 position,source;in float size;uniform mat4 projectionMatrix,viewMatrix;out vec2 halo;
void main(){vec4 eye=viewMatrix*vec4(source,1.);eye.xy+=position.xy*size;eye.z+=.064;halo=position.xy;gl_Position=projectionMatrix*eye;}`,ba=`
in vec2 halo; uniform vec4 harbour;out vec4 pixel;
void main(){float r=dot(halo,halo);float light=(exp(-r*6.)*.14+exp(-r*27.)*.23)*(1.-smoothstep(.35,1.,r));pixel=vec4(vec3(1.23,.75,.31)*light*smoothstep(.26,.83,harbour.y),0.);}`;function Pa(){const e=new U,t=new Se,n={value:[0,0,0,0]},o={harbour:n};ia(t),la(t),ga(t);const l=sa(t);o.orchardShadow={value:l};const i=t.geometry(),a=new U(i,le({vertex:wa,fragment:ya,uniforms:o,cull:"none"}));a.name="Beacon tower, tiled pilot house, coconut palms and timber landing",e.add(a);const r=new Oe({attributes:{position:{size:3,data:[0,-1,0,1,-1,0,1,1,0,0,-1,0,1,1,0,0,1,0]}}}),c=new U(r,le({vertex:Ma,fragment:ka,uniforms:o,depthWrite:!1,blend:"add",cull:"none"}));c.name="Rotating Fresnel light",c.cull=!1,c.order=61;const h=[],d=[],f=[];for(const[u,m]of[[yt,.85],...Ao.map(([v,M,y])=>[[v,M-.18,y],.42])])for(const[v,M]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])h.push(...u),d.push(v,M,0),f.push(m);const s=new Oe({attributes:{position:{size:3,data:d},source:{size:3,data:h},size:{size:1,data:f}}}),p=new U(s,le({vertex:za,fragment:ba,uniforms:o,depthWrite:!1,blend:"add",cull:"none"}));return p.cull=!1,p.order=62,p.name="Harbour lantern halos",e.add(c,p),{root:e,update(u){n.value=[u.time,u.sun,u.weather,0],c.visible=u.sun>.25,p.visible=u.sun>.25},dispose(){i.dispose(),r.dispose(),s.dispose(),l.dispose()}}}const ee={enamel:0,wood:1,rubber:3,glass:4,rope:5,cloth:7},z={vermilion:[.69,.092,.05],oxblood:[.31,.042,.032],ivory:[.924,.775,.505],marigold:[.91,.41,.061],orange:[.84,.231,.025],gold:[.76,.533,.212],brass:[.56,.33,.094],cream:[.934,.836,.616],ink:[.052,.091,.094],dark:[.036,.049,.05],steel:[.272,.35,.339],tire:[.048,.056,.054],teak:[.43,.238,.1],vein:[.218,.111,.04],cord:[.512,.336,.167],glass:[.028,.348,.326],glow:[1.08,.823,.406]};function S(e,t,n,o,l=0,i=8){B(e,t,t.map(()=>n),o,l,i)}function ne(e,t,n,o,l,i,a=0,r=32,c=8){const[h,d,f]=n,s=Pe($t(n,Math.abs(d)>.85?[1,0,0]:[0,1,0])),p=$t(n,s),u=[];for(let m=0;m<r;m++){const v=q*m/r,M=P(L(s,Math.cos(v)),L(p,Math.sin(v))),y=[];for(let x=0;x<c;x++){const g=q*x/c,k=P(L(M,Math.cos(g)),L([h,d,f],Math.sin(g)));y.push(e.vertex(P(t,P(L(M,o),L(k,l))),k,i,a,1,m/r,x/c))}u.push(y)}for(let m=0;m<r;m++)for(let v=0;v<c;v++){const M=u[m],y=u[(m+1)%r],x=(v+1)%c;e.index.push(M[v],M[x],y[x],M[v],y[x],y[v])}}function zt(e){return Math.pow(Math.max(0,1-e*e),e<0?.39:.7)*(1-.14*e)}function ce(e){return .07*e*e+.086*Math.max(0,e)**4}function He(e,t,n,o){const l=Math.cos(e);return[Math.sign(Math.sin(e))*zt(l)*n,t+ce(l),l*o+Math.min(0,t)*(.36*Math.max(0,l)**3-.18*Math.max(0,-l)**2)]}function _a(e,t,n,o,l=ee.enamel){const a=[];for(let r=0;r<2;r++){const c=r===0?t:n,h=[];for(let d=0;d<88;d++){const f=d*q/88,s=He(f,...c),p=go(He(f+.001,...c),He(f-.001,...c)),u=go(He(f,...n),He(f,...t)),m=Pe($t(p,u));h.push(e.vertex(s,m,o,l,1,d/88,r))}a.push(h)}for(let r=0;r<88;r++){const c=(r+1)%88;e.index.push(a[0][r],a[0][c],a[1][c],a[0][r],a[1][c],a[1][r])}}function Na(e){const t=z,n=[[[-.42,.115,1.06],t.oxblood],[[-.34,.357,1.23],t.oxblood],[[-.19,.491,1.36],t.vermilion],[[.069,.612,1.465],t.vermilion],[[.093,.62,1.472],t.cream],[[.113,.625,1.479],t.oxblood],[[.19,.647,1.495],t.vermilion],[[.222,.658,1.504],t.gold],[[.347,.674,1.51],t.ivory],[[.373,.684,1.518],t.marigold],[[.385,.699,1.526],t.orange],[[.425,.699,1.527],t.orange],[[.444,.684,1.518],t.marigold],[[.448,.646,1.484],t.marigold],[[.424,.632,1.466],t.brass],[[.332,.61,1.447],t.ivory]];for(let l=1;l<n.length;l++)_a(e,n[l-1][0],n[l][0],n[l][1]);const o=l=>.5+.5*Math.cos(54.7*l);for(let l=0;l<64;l++){const i=-1+2*l/64,a=-1+2*(l+1)/64,r=[[-1,i],[-1,a],[1,a],[1,i]].map(([c,h])=>[c*.638*zt(h),.353+ce(h),h*1.47]);if(e.face(r,Q(t.teak,[.526,.32,.15],.64*o(l)),ee.wood,1,null,[0,1,0]),l%2===0&&Math.abs(i)<.99){const c=.633*zt(i);e.face([[-c,.354+ce(i),i*1.47],[-c,.354+ce(i),i*1.47+.003],[c,.354+ce(i),i*1.47+.003],[c,.354+ce(i),i*1.47]],t.vein,0,1,null,[0,1,0])}}}function Ea(e){const t=z;for(const i of[-1,1])for(const a of[-1.012,-.53,.67,.99]){const r=a/1.526,c=i*zt(r)*.696,h=[c+i*.018,.165+ce(r),a],d=Pe([i,.018,.55*r]),f=.116+(a>.8?.008:0);ne(e,h,d,f,.059,t.tire,ee.rubber);for(const s of[.043,.057])ne(e,P(h,L(d,s)),d,f+.017,.0065,[.063,.072,.067],3,32,6);ne(e,P(h,L(d,.032)),d,f-.043,.005,t.ink,3,24,5);for(const s of[-.042,.042]){const p=[[c-i*.049,.437+ce(r),a+s*1.8],[c+i*.031,.396+ce(r),a+s*1.37],[c+i*.066,.31+ce(r),a+s],[c+i*.039,.27+ce(r),a+s*.8]];S(e,p,.008,t.cord,ee.rope,6)}}const n=-1.02,o=1.02,l=160;for(let i=0;i<3;i++){const a=[];for(let r=0;r<=l;r++){const c=n+(o-n)*r/l,h=He(c,.345,.696,1.532),d=Pe([Math.sin(c)*1.38,0,Math.cos(c)]),f=(c-n)*72+i*q/3;a.push(P(h,P(L(d,.014*Math.cos(f)),[0,.014*Math.sin(f),0])))}S(e,a,.023,Q(t.gold,t.cord,i*.19),ee.rope,6)}}const Ca={L:["100","100","100","100","111"],A:["010","101","111","101","101"],N:["101","111","111","111","101"],T:["111","010","010","010","010"],E:["111","100","110","100","111"],R:["110","101","110","101","101"]};function ja(e){for(const t of[-1,1]){const n=t*.673,o=.28,l=.007;W(e,[n,o,l],[.012,.11,.62],z.brass,2),W(e,[t*.681,o,l],[.009,.09,.595],z.ink,0);const i="LANTERN",a=.0138,r=(i.length*4-1)*a;for(let c=0;c<i.length;c++){const h=Ca[i[c]];for(let d=0;d<5;d++)for(let f=0;f<3;f++)if(h[d][f]==="1"){const s=t*(r*.5-(c*4+f+.5)*a),p=o+(2-d)*a;e.face([[t*.688,p-a*.5,s-a*.5],[t*.688,p+a*.5,s-a*.5],[t*.688,p+a*.5,s+a*.5],[t*.688,p-a*.5,s+a*.5]],z.cream,0,1,null,[t,0,0])}}for(const c of[-.266,.266])W(e,[t*.688,o,c],[.004,.015,.015],z.gold,2)}}function qa(e){Na(e),Ea(e),ja(e)}function to(e,t,n){const o=[];for(let l=0;l<4;l++){const i=[1,-1,-1,1][l]*(e*.5-n),a=[1,1,-1,-1][l]*(t*.5-n);for(let r=0;r<=5;r++){const c=(l+r/5)*q*.25;o.push([i+Math.cos(c)*n,a+Math.sin(c)*n])}}return o}function Gt(e,t,n){let o;for(const[i,a,r,c,h,d=0,f=0]of n){const s=to(a,r,c).map(([p,u])=>[p,i,t+u+f]);if(o)for(let p=0;p<s.length;p++){const u=(p+1)%s.length;e.face([o[p],s[p],s[u],o[u]],h,d,1)}o=s}const l=n.at(-1);e.face([...o].reverse(),l[4],l[5]??0,1,null,[0,1,0])}function Xt(e,t,n,o,l,i,a,r,c){let h;for(const[d,f,s,p,u,m=0]of r){const v=to(l+d,i+f,a+s).map(([y,x])=>P(t,P(L(n,y),P([0,x,0],L(o,p))))),M=v.map(y=>[y[0]*n[0]+y[2]*n[2],y[1]]);if(h)for(let y=0;y<v.length;y++){const x=(y+1)%v.length;e.face([h[y],v[y],v[x],h[x]],u,m,1)}(!c||m===ee.glass)&&(c||e).face(v,u,m,1,M,o),h=v}}const Ta=[.088,.126,.116],Sa=[.78,.341,.055];function Ht(e,t,n,o,l,i,a){Xt(e,n,o,l,i,a,.071,[[.012,.012,.006,0,Sa],[-.005,-.005,-.002,.012,z.gold,2],[-.029,-.029,-.008,.017,Ta],[-.041,-.041,-.014,.02,z.glass,ee.glass]],t)}function La(e,t){Gt(e,.155,[[.352,.903,.996,.109,z.ink],[.387,.933,1.014,.119,z.ink],[.411,.923,1.004,.114,z.marigold],[.48,.919,1,.115,z.orange],[.528,.909,.993,.116,z.marigold],[1.078,.859,.96,.122,z.orange,9],[1.124,.861,.964,.118,z.marigold]]);for(const a of[-1,1]){for(const d of[.562,.584])S(e,[[a*.454,d,-.18],[a*.454,d,.501]],.0028,[.556,.261,.066],ee.wood,5);const r=[a,0,0],c=[0,0,-a];for(const d of[.001,.355])Ht(e,t,[a*.449,.817,d],c,r,.29,.377);Xt(e,[a*.443,.542,-.137],c,r,.186,.194,.012,[[0,0,0,.01,z.gold,2],[-.016,-.016,0,.014,z.brass]]);for(let d=.496;d<=.597;d+=.02)S(e,[[a*.461,d,-.202],[a*.461,d,-.071]],.005,z.dark,0,5);S(e,[[a*.44,.543,.343],[a*.466,.54,.343],[a*.466,.548,.41],[a*.44,.549,.41]],.008,z.brass,2);const h=[a*.468,1.08,.211];F(e,h,[.037,.023,.053],a>0?[.13,.82,.35]:[1.02,.029,.014],6),W(e,[a*.449,1.108,.211],[.082,.018,.12],z.ink,2)}for(const a of[-1,1])Ht(e,t,[a*.194,.815,.646],[1,0,0],[0,0,1],.343,.379);for(const a of[-1,1]){const r=.19*a;S(e,[[r-.096,.678,.669],[r+.036,.819,.67]],.0055,z.dark,2,5),S(e,[[r-.003,.776,.673],[r+.082,.869,.674]],.0055,z.ink,2,5)}Xt(e,[.121,.716,-.34],[1,0,0],[0,0,-1],.283,.543,.026,[[0,0,0,.003,z.dark],[-.028,-.02,-.008,.012,z.teak,1]]),Ht(e,null,[.118,.822,-.357],[1,0,0],[0,0,-1],.225,.235),S(e,[[.218,.694,-.354],[.218,.694,-.381],[.18,.695,-.381]],.008,z.gold,2);const o=[-.225,.808,-.349];F(e,o,[.107,.107,.02],z.glass,ee.glass),ne(e,P(o,[0,0,-.015]),[0,0,-1],.1,.017,z.brass,2,32,8),Gt(e,.155,[[1.099,.957,1.075,.148,z.dark],[1.124,1.069,1.194,.168,z.ink],[1.183,1.064,1.19,.168,z.dark],[1.202,1.039,1.17,.159,z.ink],[1.214,.986,1.121,.146,z.ink]]);const l=to(.973,1.095,.132),i=l.map(([a,r])=>[a,1.278,.155+r]);S(e,[...i,i[0]],.0098,z.cream,2,7);for(let a=0;a<l.length;a+=3){const[r,c]=l[a];S(e,[[r,1.208,.155+c],[r,1.279,.155+c]],.009,z.steel,2,6)}}function Aa(e){const t=[-.096,1.214,-.072];D(e,t,[[0,.166,.16],[.019,.172,.169],[.033,.149,.146],[.07,.139,.137],[.082,.128,.125]],z.ink,2),D(e,t,[[.08,.127,.124],[.112,.123,.119],[.537,.109,.109,0,-.046]],z.dark,2),D(e,t,[[.356,.118,.116,0,-.03],[.368,.12,.118,0,-.031],[.414,.115,.113,0,-.034],[.419,.112,.109,0,-.035]],z.marigold),D(e,t,[[.426,.115,.112,0,-.035],[.437,.115,.111,0,-.036]],z.cream),D(e,t,[[.504,.113,.11,0,-.044],[.526,.131,.124,0,-.044],[.597,.136,.13,0,-.052],[.614,.128,.124,0,-.054],[.615,.096,.093,0,-.054]],z.ink,2),D(e,t,[[.558,.094,.091,0,-.05],[.61,.096,.093,0,-.054]],z.dark),F(e,P(t,[0,.552,-.05]),[.096,.005,.092],[.011,.016,.014]);for(let a=0;a<8;a++){const r=a*q/8;F(e,[t[0]+.151*Math.cos(r),1.24,t[2]+.146*Math.sin(r)],[.009,.007,.009],z.brass,2)}S(e,[[.068,1.217,-.215],[.071,1.399,-.214],[.108,1.429,-.211],[.108,1.57,-.211]],.018,z.brass,2),D(e,[.108,1.53,-.211],[[0,.022,.022],[.024,.031,.031],[.078,.031,.031],[.093,.023,.023],[.097,.005,.005]],z.gold,2,0,14);const n=[.133,1.216,.296];B(e,[n,P(n,[0,.529,-.025]),P(n,[0,.712,-.04])],[.016,.011,.007],z.ivory,2),F(e,P(n,[0,.715,-.04]),[.019,.019,.019],z.gold,2),S(e,[[-.067,1.63,.276],[.32,1.634,.276]],.009,z.brass,2);for(const a of[-.39,.4])S(e,[[a,1.27,.528],[.132,1.806,.259]],.0038,z.cord,ee.rope,5);const o=[];for(let a=0;a<=18;a++){const r=a/18,c=[];for(let h=0;h<=6;h++){const d=h/6,f=.132-.094*r+.053*r*Math.sin(r*7),s=.258-.425*r,p=1.909-.036*r-(.141-.023*r)*d,m=Math.abs(d-.5)<.2?z.ivory:z.orange;c.push(e.vertex([f,p,s],[1,.08,.12],m,ee.cloth,r,d,0))}if(o.push(c),a)for(let h=1;h<c.length;h++)e.index.push(o[a-1][h-1],c[h-1],c[h],o[a-1][h-1],c[h],o[a-1][h])}const l=[0,1.263,.683];for(const a of[-.102,.102])S(e,[[a,1.218,.603],[a,1.299,.659]],.015,z.brass,2);B(e,[P(l,[0,.038,-.04]),P(l,[0,.046,.005]),P(l,[0,.05,.062])],[.052,.078,.079],z.cream,2,24);const i=P(l,[0,.05,.065]);F(e,i,[.07,.07,.011],z.glow,6),ne(e,i,[0,0,1],.074,.005,z.brass,2,24,5)}function Fa(e){const t=[0,.41,-1.36];D(e,t,[[0,.114,.094],[.014,.126,.105],[.023,.113,.096],[.046,.067,.062],[.126,.063,.058],[.137,.092,.085],[.158,.093,.085],[.167,.077,.072],[.168,.002,.002]],z.ink,2,0,20),ne(e,P(t,[0,.067,0]),[0,1,0],.072,.012,z.cord,5,20,6);const n=.565,o=-.902;for(const i of[-.182,.182])W(e,[i,.463,o],[.092,.191,.207],z.ink,2),W(e,[i,.383,o],[.147,.015,.293],z.steel,2),ne(e,[i,n,o],[1,0,0],.099,.017,z.brass,2,24,6);B(e,[[-.199,n,o],[.198,n,o]],[.07,.07],z.brass,2,16);const l=Array.from({length:176},(i,a)=>{const r=a/175,c=r*q*10;return[-.145+.29*r,n+.085*Math.cos(c),o+.085*Math.sin(c)]});S(e,l,.016,z.cord,ee.rope,6),S(e,[[.206,n,o],[.248,n,o],[.248,n+.096,o+.024],[.303,n+.096,o+.024]],.012,z.gold,2),S(e,[[.143,n,o-.083],[.102,.482,-1.045],[.078,.435,-1.17],[.037,.477,-1.28]],.013,z.cord,5);for(const i of[-1,1]){const a=.382*i;W(e,[a,.4,-.935],[.081,.02,.16],z.steel,2),S(e,[[a,.408,-.935],[a,.46,-.935]],.022,z.dark,2),S(e,[[a,.465,-1.014],[a,.473,-.935],[a,.464,-.851]],.017,z.ink,2)}Gt(e,-.518,[[.354,.62,.247,.045,z.dark],[.384,.608,.239,.045,z.marigold],[.403,.606,.237,.044,z.teak,1]]);for(let i=0;i<8;i++)S(e,[[-.243+i*.07,.407,-.608],[-.243+i*.07,.407,-.433]],.005,z.vein,0,5)}function Ia(e){const t=[.18,.482,1.028];D(e,t,[[-.085,.074,.074],[-.076,.096,.096],[-.061,.068,.068],[.063,.06,.06],[.073,.095,.095],[.086,.091,.091],[.09,.006,.006]],z.ink,2,0,19);for(let a=0;a<4;a++)ne(e,P(t,[0,-.051+a*.027,0]),[0,1,0],.064,.015,z.cord,ee.rope,22,6);for(const a of[-1,1]){const r=[.315*a,.444,.963];S(e,[r,P(r,[0,.193,0])],.014,z.steel,2),S(e,[[a*.421,.56,.756],[a*.383,.671,.826],[a*.312,.645,.971],[a*.214,.62,1.138],[a*.105,.624,1.298]],.012,z.ivory,2,7),S(e,[[a*.111,.487,1.289],[a*.111,.624,1.289]],.013,z.steel,2,6)}const n=-.202,o=.493,l=.842;ne(e,[n,o,l],[0,.925,.38],.094,.033,[.885,.177,.073],0,36,9);for(let a=0;a<4;a++){const r=a*q/4+.36,c=.095,h=Array.from({length:5},(d,f)=>{const s=r+(f-2)*.068;return[n+c*Math.cos(s),o-c*.38*Math.sin(s),l+c*.925*Math.sin(s)]});S(e,h,.034,z.cream,0,9)}ne(e,P([0,.287,1.509],[0,.019,0]),[0,.018,1],.039,.01,z.brass,2,21,7),S(e,[[0,.299,1.52],[.012,.222,1.529],[.026,.058,1.47]],.013,z.ink,2),S(e,[[-.042,.238,1.526],[.075,.233,1.523]],.013,z.ink,2),S(e,[[-.117,.125,1.448],[-.074,.076,1.469],[.024,.053,1.473],[.105,.098,1.445],[.131,.151,1.432]],.013,z.ink,2)}function Ha(e,t){La(e,t),Va(e),Aa(e),Fa(e),Ia(e)}function Va(e){const n=[.28,.135,.055],o=[.079,.171,.182],l=[.685,.359,.179],i=[.85,.788,.553];W(e,[0,1.079,.153],[.838,.024,.909],[.279,.166,.079],10),W(e,[0,.49,.156],[.838,.02,.914],n,10),W(e,[.396,.605,.003],[.031,.23,.507],[.204,.142,.063],10),W(e,[.389,.704,-.002],[.045,.03,.523],z.gold,10),W(e,[.205,.58,-.155],[.308,.065,.178],o,10),W(e,[.205,.657,-.215],[.311,.147,.049],o,10),W(e,[.192,.871,-.292],[.278,.217,.019],n,10),W(e,[.192,.871,-.28],[.251,.194,.009],i,10),S(e,[[.091,.815,-.272],[.137,.841,-.272],[.152,.866,-.272],[.21,.854,-.272],[.227,.887,-.272],[.292,.91,-.272]],.004,[.175,.323,.269],10,5),ne(e,[-.18,.966,-.28],[0,0,1],.048,.007,z.gold,10,24,6),F(e,[-.18,.966,-.283],[.046,.046,.009],i,10),S(e,[[-.18,.99,-.27],[-.18,.966,-.269],[-.157,.962,-.269]],.0035,z.ink,10,5);const a=[.217,.85,.206];S(e,[P(a,[0,.128,0]),P(a,[0,.223,0])],.0055,z.brass,10,6),D(e,a,[[0,.037,.037],[.007,.043,.043],[.015,.031,.031]],z.brass,10,0,18),D(e,a,[[.011,.022,.022],[.032,.028,.028],[.06,.023,.023],[.081,.012,.012]],[1.41,.676,.168],6,0,18),D(e,a,[[.069,.013,.013],[.079,.066,.066],[.094,.073,.073],[.108,.031,.031],[.124,.015,.015],[.127,.001,.001]],o,10,0,20);const r=e.pos.length,c=-.209,h=.144;D(e,[c,.529,h],[[0,.052,.041],[.067,.077,.063],[.138,.1,.067],[.23,.103,.067,0,.005],[.246,.083,.063],[.274,.046,.042]],o,10,0,18);for(const u of[.64,.662,.684]){const m=.097+(u-.64)*.14;D(e,[c,u,h],[[0,m,.067],[.007,m,.068]],i,10,0,18)}const d=[c,.857,h+.013];F(e,d,[.076,.091,.069],l,10),F(e,P(d,[0,-.022,.045]),[.062,.058,.034],[.5,.387,.26],10);for(const u of[-1,1])F(e,P(d,[.073*u,-.001,0]),[.012,.025,.017],l,10),F(e,P(d,[u*.032,.01,.059]),[.008,.009,.008],z.dark,10),S(e,[P(d,[u*.02,.027,.06]),P(d,[u*.048,.029,.053])],.005,[.201,.13,.082],10,5);F(e,P(d,[0,-.004,.072]),[.022,.023,.02],l,10),D(e,d,[[.046,.069,.068],[.057,.083,.075],[.089,.084,.074,0,-.005],[.108,.063,.06,0,-.01],[.115,.008,.008]],i,10,0,20),D(e,d,[[.045,.077,.071],[.055,.079,.074]],o,10,0,20),F(e,P(d,[0,.047,.064]),[.069,.008,.039],z.ink,10),F(e,P(d,[0,.064,.073]),[.011,.012,.003],z.gold,10),D(e,[c,.784,h],[[0,.049,.041],[.013,.052,.044],[.026,.046,.04]],[.65,.07,.037],10,0,16);for(const u of[-1,1]){const m=[c+u*.068,.712,h+.167],v=[[c+u*.085,.75,h+.007],[c+u*.122,.68,h+.084],m];B(e,v,[.028,.026,.019],o,10,12),F(e,m,[.023,.019,.021],l,10)}for(let u=r+1;u<e.pos.length;u+=3)e.pos[u]-=.032;W(e,[.016,.539,.488],[.637,.092,.17],[.305,.171,.083],10);const f=[c,.703,.426],s=Pe([0,.23,-.97]),p=.106;S(e,[[c,.576,.532],f],.016,z.brass,10),ne(e,f,s,p,.011,n,10,28,7);for(let u=0;u<6;u++){const m=q*u/6,v=P(f,[p*Math.cos(m),p*.974*Math.sin(m),p*.23*Math.sin(m)]);S(e,[f,v],.0055,z.brass,10,5)}F(e,f,[.019,.019,.015],z.gold,10),W(e,[.159,.608,.48],[.153,.033,.12],z.ink,10);for(let u=0;u<2;u++)F(e,[.121+u*.066,.628,.488],[.023,.008,.027],i,10);S(e,[[.259,.586,.495],[.278,.665,.477]],.007,z.brass,10),F(e,[.279,.665,.477],[.012,.013,.012],z.orange,10)}const Fo=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uTug;
out vec3 hullP,worldP,surfNormal,basePaint;out float finish;
void main(){
  vec3 p=position,n=normal;
  if(spec.x>6.5&&spec.x<7.5){
    float f=spec.y,w=spec.z,phase=f*6.9-uTug.x*(3.6+uTug.z*.9);
    p.x+=f*(.052+.014*uTug.z)*sin(phase+w*.65);
    p.y+=f*.024*cos(.85*phase+.8*w);n.z+=f*.72*cos(phase+w*.65);
  }
  vec4 world=modelMatrix*vec4(p,1.);
  hullP=p;worldP=world.xyz;surfNormal=normalize(mat3(modelMatrix)*n);basePaint=paint;finish=spec.x;
  gl_Position=projectionMatrix*viewMatrix*world;
}`,Da=`
in vec3 hullP,worldP,surfNormal,basePaint;in float finish;
uniform vec4 uTug,uMotion;uniform vec3 cameraPosition;out vec4 pixel;
${eo}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float rounded(vec2 point,vec2 dims,float r){vec2 d=abs(point)-dims+r;return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;}
float cover(vec3 o,vec3 d,float height,vec2 center,vec2 extent,float corner,float penumbra){
  float t=(height-o.y)/max(.20,d.y);
  vec2 at=o.xz+d.xz*t-center;
  return (1.-smoothstep(-.015,penumbra,rounded(at,extent,corner)))*smoothstep(.015,.11,t);
}
void main(){
  if(finish>8.5&&finish<9.5){
    vec2 sideUV=vec2(min(abs(hullP.z-.001),abs(hullP.z-.355)),hullP.y-.817);
    vec2 frontUV=vec2(abs(hullP.x)-.194,hullP.y-.815);
    if((abs(hullP.x)>.405 && rounded(sideUV,vec2(.139,.182),.065)<0.) ||
       (hullP.z>.598 && rounded(frontUV,vec2(.165,.183),.064)<0.))discard;
  }
  float night=smoothstep(.49,1.,uTug.y),dusk=sin(clamp(uTug.y,0.,1.)*3.14159),storm=uTug.z;
  vec3 n=normalize(surfNormal),v=normalize(cameraPosition-worldP);
  vec3 l=normalize(mix(vec3(-.45,.91,.56),vec3(-.85,.31,.37),dusk));
  vec3 localL=vec3(uMotion.y*l.x-uMotion.x*l.z,l.y,uMotion.x*l.x+uMotion.y*l.z);
  float cabin=cover(hullP,localL,1.19,vec2(0.,.155),vec2(.523,.589),.145,.041);
  float stackShade=cover(hullP,localL,1.81,vec2(-.096,-.121),vec2(.117),.110,.058);
  float shadow=1.-max(.72*cabin,.61*stackShade)*(1.-.58*storm);
  float NdotL=max(0.,dot(n,l)),sky=.5+.5*n.y,facing=clamp(dot(n,v),0.,1.);
  vec3 sun=mix(vec3(1.17,1.025,.831),vec3(1.57,.737,.353),dusk);
  sun=mix(sun,vec3(.675,.788,.891),.72*storm);
  vec3 ambient=mix(vec3(.18,.276,.277),vec3(.576,.657,.671),sky);
  ambient=mix(ambient,vec3(.19,.292,.328),.40*storm);
  float bevel=pow(1.-facing,4.5),h=clamp(dot(n,normalize(v+l)),0.,1.);
  float grain=hash(floor(hullP*337.));
  vec3 col=basePaint*(ambient+sun*(.10+.69*NdotL+.10*smoothstep(-.085,.12,dot(n,l)))*shadow);
  col*=.966+.060*grain;
  if(finish<.5){
    float enamel=pow(h,42.);
    col+=sun*(.23*enamel+.032*bevel)*shadow;
    float seam=1.-smoothstep(.002,.028,abs(hullP.y-.475));
    col*=1.-.059*seam;
  }else if(finish<1.5){
    float fiber=sin(hullP.z*312.+sin(hullP.x*11.9)*1.6+sin(hullP.x*21.+hullP.z*18.));
    col*=.93+.060*fiber+.03*grain;
    col+=sun*.10*pow(h,27.)*shadow;
  }else if(finish<2.5){
    col+=sun*.51*pow(h,63.)*shadow+vec3(.116,.114,.088)*bevel;
  }else if(finish<3.5){
    col+=vec3(.05,.057,.050)*pow(h,10.)*shadow;
  }else if(finish<4.5){
    vec3 refl=reflect(-v,n);
    float brightSky=smoothstep(-.23,.47,refl.y),ripple=.5+.5*sin(refl.x*6.5+refl.z*4.1);
    float canopy=smoothstep(-.125,.072,refl.y-(-.038+.06*sin(11.*refl.x+4.*refl.z)+.041*sin(21.*refl.z-8.*refl.x)));
    vec3 glass=mix(vec3(.018,.150,.127),vec3(.111,.543,.526),.21+.49*canopy+.30*brightSky);
    glass+=vec3(.078,.123,.097)*pow(clamp(dot(refl,normalize(vec3(-.65,.47,.38))),0.,1.),6.);
    glass*=.90+.09*ripple+.09*smoothstep(.61,.99,hullP.y);
    col=mix(col,glass,.79)+vec3(.27,.31,.22)*bevel+sun*.83*pow(h,86.)*shadow;
  }else if(finish<5.5){
    col*=.93+.097*grain;
  }else if(finish<6.5){
    col=basePaint*(1.03+.69*night+.07*bevel);
  }
  float waterBounce=pow(max(0.,1.-abs(n.y)),1.3)*(1.-smoothstep(.12,.65,hullP.y));
  col+=vec3(.012,.045,.036)*waterBounce*(1.-night);
  vec3 moon=basePaint*(vec3(.126,.204,.269)+vec3(.155,.202,.286)*max(0.,dot(n,normalize(vec3(-.56,.58,-.42)))));
  float spill=exp(-5.4*distance(hullP,vec3(0.,.87,.64)))+.82*exp(-6.3*distance(hullP,vec3(.43,.83,.12)))+.82*exp(-6.3*distance(hullP,vec3(-.43,.83,.12)));
  moon+=basePaint*vec3(.94,.418,.118)*spill+vec3(.047,.073,.094)*bevel;
  if(finish>3.5&&finish<4.5){
    float glow=.69+.22*smoothstep(.60,.99,hullP.y)+.06*sin(hullP.z*8.+hullP.x*9.);
    moon=mix(vec3(.81,.368,.089),vec3(1.22,.760,.264),glow)+.06*bevel;
  }
  if(finish>5.5&&finish<6.5)moon=basePaint*(2.36+.1*sin(uTug.x*3.2));
  if(finish>9.5){
    col=basePaint*(vec3(.419,.394,.312)+vec3(.76,.714,.536)*max(0.,dot(n,normalize(vec3(-.44,.64,.62)))));
    vec3 bulb=vec3(.217,.905,.206)-hullP;
    float lampLight=.42+.95*max(0.,dot(n,normalize(bulb)))*exp(-1.7*length(bulb));
    moon=basePaint*(vec3(.278,.188,.091)+vec3(1.59,.979,.386)*lampLight);
  }
  if(finish>8.5&&finish<9.5&&dot(n,v)<0.){
    vec3 lining=mix(vec3(.054,.121,.110),vec3(.213,.251,.184),smoothstep(.61,1.07,hullP.y));
    col=lining*(.88+.105*grain);
    moon=lining*vec3(1.06,.69,.31)+vec3(.093,.049,.012);
  }
  float seaLevel=.025+swell(worldP.xz,uTug.x,storm);
  float immersion=seaLevel-worldP.y;
  float wet=smoothstep(-.028,.014,immersion),depth=max(0.,immersion);
  vec3 tide=mix(vec3(.012,.102,.102),vec3(.019,.057,.082),storm);
  vec3 soaked=col*vec3(.32,.50,.48);
  col=mix(col,mix(tide,soaked,exp(-19.*depth)),wet);
  moon=mix(moon,mix(vec3(.006,.024,.035),moon*.47,exp(-14.*depth)),wet);
  float sparkle=.5+.5*sin(worldP.z*17.1+worldP.x*4.9+2.2*uTug.x)*sin(worldP.x*8.3-worldP.z*2.4-uTug.x);
  float meniscus=(1.-smoothstep(.003,.021,abs(immersion-.002)))*(.11+.48*smoothstep(.31,.81,sparkle));
  col=mix(col,vec3(.467,.690,.629),meniscus);moon=mix(moon,vec3(.088,.189,.214),meniscus);
  pixel=vec4(mix(col,moon,.91*night),1.);
}`;function $a(e){return le({vertex:Fo,fragment:Da,uniforms:e,cull:"none"})}const Ba=`
in vec3 hullP,worldP,surfNormal,basePaint;in float finish;
uniform vec4 uTug,uMotion;uniform vec3 cameraPosition;out vec4 pixel;
void main(){
  vec3 n=normalize(surfNormal),v=normalize(cameraPosition-worldP),r=reflect(-v,n);
  float night=smoothstep(.40,1.,uTug.y),fresnel=pow(1.-abs(dot(n,v)),3.4);
  float bank=.047*sin(10.5*r.x+5.3*r.z)+.027*sin(21.2*r.z-4.1*r.x);
  float sky=smoothstep(-.10+bank,.09+bank,r.y),crest=smoothstep(.09,.72,r.y);
  vec3 reflectSky=mix(vec3(.027,.162,.152),vec3(.122,.58,.543),sky);
  reflectSky+=vec3(.104,.135,.104)*crest;
  float vertical=dot(hullP.xz,vec2(.867,.73))+(hullP.y-.808)*.35;
  float film=cos((vertical+.02*sin(vertical*18.))*53.);
  reflectSky+=vec3(.049,.067,.055)*smoothstep(.70,.99,film)*smoothstep(.54,1.046,hullP.y);
  float glare=pow(max(0.,dot(r,normalize(vec3(-.65,.49,.43)))),15.);
  vec3 c=reflectSky+vec3(.29,.306,.236)*fresnel+vec3(.42,.367,.223)*glare;
  c=mix(c,vec3(.118,.189,.222)+vec3(.088,.107,.111)*sky+.1*fresnel,.92*night);
  float opacity=mix(.49+.23*sky+.16*fresnel,.22+.30*fresnel,night);
  pixel=vec4(c,opacity);
}`;function Oa(e){return le({vertex:Fo,fragment:Ba,uniforms:e,cull:"none",blend:"alpha",depthWrite:!1})}const Ua=`
in vec3 position;in vec4 particle;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uTug,uMotion;
out vec2 uv;out float phase,kind,life;out vec3 tone;
void main(){
  kind=particle.x;phase=particle.y*51.3;
  float speed=min(abs(uTug.w)*.31,1.);float t=uTug.x;
  float a=fract(particle.y+t*(.29+.09*speed));
  vec3 p;float radius;
  tone=vec3(.53,.57,.54);
  if(kind<.5){
    p=vec3(-.096+.096*a*a+.036*a*sin(a*8.+phase),1.82+.99*a,-.126-(.33+.76*speed)*a*a);
    radius=.047+.142*a;life=.27*sin(a*3.14159)*(.55+.45*speed);tone=mix(vec3(.47,.464,.406),vec3(.86,.87,.83),a);
  }else if(kind<1.5){
    a=(uMotion.w-.39*particle.y)*1.02;
    float f=clamp(a,0.,1.);
    p=vec3(.108+.119*f*f+.046*f*sin(8.*f+phase),1.631+f*.98,-.211-.49*f*f);
    radius=.039+.150*f;life=sin(f*3.14159)*.57*step(0.,a)*step(a,1.);
    tone=mix(vec3(.91,.91,.80),vec3(.81,.865,.88),f);
  }else{
    p=position;radius=kind<2.5?.27:.15;
    tone=kind<2.5?vec3(1.21,.729,.258):(kind<3.5?vec3(1.22,.079,.033):vec3(.116,1.08,.414));
    life=smoothstep(.48,.94,uTug.y);
  }
  vec4 eye=viewMatrix*modelMatrix*vec4(p,1.);
  uv=particle.zw;eye.xy+=uv*radius;gl_Position=projectionMatrix*eye;
}`,Ra=`
in vec2 uv;in float phase,kind,life;in vec3 tone;uniform vec4 uTug;out vec4 pixel;
void main(){
  if(life<.001)discard;
  float r=length(uv),opacity;
  if(kind<1.5){
    float edge=.86+.09*sin(phase+uv.x*6.+uv.y*2.+uTug.x*.59)+.082*sin(phase*1.9+uv.y*8.-uv.x*4.);
    opacity=(1.-smoothstep(.22,edge,r))*life;
  }else{
    opacity=exp(-5.4*r*r)*(1.-smoothstep(.58,1.,r))*.39*life;
  }
  if(opacity<.002)discard;
  pixel=vec4(tone,opacity);
}`;function Wa(e){const t=[],n=[],o=(a,r,c=[0,0,0])=>{for(const h of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])t.push(...c),n.push(a,r,...h)};for(let a=0;a<8;a++)o(0,a/8);for(let a=0;a<6;a++)o(1,a/6);o(2,0,[0,1.313,.759]),o(3,0,[-.47,1.08,.211]),o(4,0,[.47,1.08,.211]);const l=new Oe({attributes:{position:{size:3,data:new Float32Array(t)},particle:{size:4,data:new Float32Array(n)}}}),i=new U(l,le({vertex:Ua,fragment:Ra,uniforms:e,cull:"none",blend:"alpha",depthWrite:!1}));return i.name="Stack exhaust, brass whistle steam and navigation lantern halos",i.cull=!1,i.order=14,i}function Ga(){const e=new U,t=new U,n=new Se,o=new Se;e.name="Little Lantern, working harbour tug",t.name="Floating hull";const l=new Float32Array(4),i=new Float32Array([0,1,0,10]),a={uTug:{value:l},uMotion:{value:i}};qa(n),Ha(n,o);const r=n.geometry(),c=new U(r,$a(a)),h=Wa(a),d=new U(o.geometry(),Oa(a));d.order=11,d.name="Sea-glass glazing around the working helm",c.name="Enamel hull, timber working deck and wheelhouse",t.add(c,d,h),e.add(t);let f=0,s=-100,p=-1;return{root:e,update(u={}){const m=u.time??0,v=u.sun??0,M=u.weather??0,y=u.speed??0,x=u.heading??0,g=Number(u.horn??0);m<p&&(s=-100),g>0&&(f<=0||g>f+.15)&&(s=m),p=m,f=g,l[0]=m,l[1]=v,l[2]=M,l[3]=y,i[0]=Math.sin(x),i[1]=Math.cos(x),i[2]=g,i[3]=m-s;const k=u.x??0,b=u.z??0;t.position[1]=(.021+.045*M)*Math.sin(1.82*m+k*.25+b*.22)+.011*Math.sin(2.31*m-b*.27),t.rotation[0]=(.021+.05*M)*Math.sin(1.75*m+b*.3)+.01*Math.min(2,Math.abs(y)),t.rotation[2]=(.02+.073*M)*Math.sin(1.39*m+k*.42)+.41*Math.max(-.55,Math.min(.55,u.lean??0))},dispose(){r.dispose(),d.geometry.dispose(),h.geometry.dispose()}}}const ke=[.42,.21,.078],be=[.62,.355,.13],Zt=[.047,.081,.087],Xa=[.45,.32,.15],ot=[.83,.77,.57],Be=(e,t,n,o,l)=>B(e,[t,n],[o,o],l,0,7),Za=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 endA,endB;out vec3 shade,worldP,worldN;
void main(){vec3 p=position;
 if(spec.x>7.5){
  float t=spec.z;vec3 axis=normalize(endB.xyz-endA.xyz+vec3(.0001,0.,0.));
  vec3 side=normalize(cross(axis,vec3(0.,1.,0.)));vec3 up=normalize(cross(side,axis));
  float phi=spec.w*6.283185;vec3 n=cos(phi)*side+sin(phi)*up;
  p=mix(endA.xyz,endB.xyz,t)+n*.024;p.y-=sin(t*3.14159)*endB.w;worldN=n;
 }else{worldN=normalize(mat3(modelMatrix)*normal);}
 vec4 w=modelMatrix*vec4(p,1.);worldP=w.xyz;shade=paint;gl_Position=projectionMatrix*viewMatrix*w;
}`,Ka=`
in vec3 shade,worldP,worldN;uniform vec2 sky;out vec4 ink;
void main(){vec3 n=normalize(worldN);float k=max(0.,dot(n,normalize(vec3(-.45,.85,.42))));
 vec3 sun=mix(vec3(1.16,1.02,.78),vec3(.085,.115,.20),sky.x);
 vec3 amb=mix(vec3(.40,.52,.53),vec3(.045,.08,.14),sky.x);
 float grit=.96+.04*sin(32.*worldP.x+88.*worldP.z+3.*sin(worldP.y*89.));
 ink=vec4(shade*(amb+sun*(.18+.84*k))*(1.-.28*sky.y)*grit,1.);
}`;function Ya(e){for(let t=0;t<6;t++)j(e,[(t-2.5)*.178,.105,0],[.166,.21,1.13],t%2?be:ke);for(const t of[-.44,.44])j(e,[0,.21,t],[1.16,.083,.085],Zt);for(const[t,n,o]of[[-.195,.1,.57],[.245,-.13,.4]]){j(e,[t,.2+o*.5,n],[o,o,o],ke);for(let r=0;r<4;r++)j(e,[t+(r-1.5)*o*.245,.204+o,n],[o*.23,.022,o],r%2?be:ke);for(const r of[-1,1])for(const c of[-.38,.38])j(e,[t+o*c,.21+o*.52,n+r*o*.506],[.042,o,.026],be),j(e,[t,.21+o*(c+.49),n+r*o*.51],[o,.041,.025],be);j(e,[t,.21+o*.57,n+o*.528],[o*.43,o*.23,.018],ot);const l=.236+o,i=o*.48,a=o*.3;j(e,[t,l,n],[i,.014,a],ot),Be(e,[t-i*.48,l+.012,n-a*.47],[t,l+.012,n+a*.16],.006,ke),Be(e,[t,l+.012,n+a*.16],[t+i*.48,l+.012,n-a*.47],.006,ke),F(e,[t,l+.015,n+a*.13],[.02,.008,.017],[.67,.064,.031]);for(const r of[-1,1]){const c=.2+o;Be(e,[t-o*.46,c-o*.88,n+r*o*.51],[t+o*.46,c-o*.08,n+r*o*.51],.019,ke)}for(const r of[-.27,.27])j(e,[t+r*o,.222+o,n],[.028,.017,o],Zt)}}function Ja(e){const t=[[0,.02],[.13,.34],[.29,.44],[.38,.455]],n=(o,l,i)=>{const a=o/16,r=t[l][0],c=t[l][1];return[i*Math.pow(Math.sin(a*Math.PI),.62)*c,r+.115*(2*a-1)**4,(a-.5)*1.96]};for(const o of[-1,1])for(let l=0;l<16;l++)for(let i=0;i<3;i++){const a=n(l,i,o),r=n(l+1,i,o),c=n(l+1,i+1,o),h=n(l,i+1,o);e.face([a,r,c,h],i===2?ot:i===1?[.048,.28,.29]:[.075,.15,.18],0,1)}for(const o of[-1,1])B(e,Array.from({length:17},(l,i)=>n(i,3,o)),Array(17).fill(.032),be,0,7);for(const o of[-.45,0,.42])j(e,[0,.26,o],[.6-o*o,.055,.15],ke);Be(e,[-.29,.32,-.54],[.28,.32,.57],.026,be),j(e,[0,.12,0],[.32,.07,1.34],ke)}function Qa(e){for(let t=0;t<17;t++){const n=t*q/17;F(e,[Math.cos(n)*.55,.068,Math.sin(n)*.45],[.104,.105,.083],t%3===0?be:ot,0,n)}for(let t=-4;t<=4;t++)for(const n of[0,1]){const o=t*.102,l=Math.sqrt(1-(o/.5)**2),i=Array.from({length:10},(a,r)=>{let c=(r/9-.5)*l;return n?[o,.045-.12*Math.sin(Math.PI*r/9),c]:[c,.044-.12*Math.sin(Math.PI*r/9),o]});B(e,i,i.map(()=>.012),[.06,.14,.105],0,4)}Be(e,[0,.01,0],[0,.81,0],.022,Zt),e.face([[0,.78,0],[.31,.65,.012],[0,.56,0]],[.91,.24,.028],0,1)}function zo(e,t,n){D(e,[t,0,n],[[-.065,.093,.093],[.03,.13,.13],[.2,.08,.08],[.22,.01,.01]],ot,0,0,12),Be(e,[t,.045,n],[t,.16,n],.095,[.59,.17,.048])}function e0(){const e=new U,t={value:[0,0]},n={value:[0,0,0,0]},o={value:[0,0,1,0]},l=le({vertex:Za,fragment:Ka,uniforms:{sky:t,endA:n,endB:o},cull:"none"}),i=h=>{const d=new Se;return h(d),new U(d.geometry(),l)},a=[Ya,Ja,Qa].map(i),r=i(h=>{zo(h,-.68,0),zo(h,.68,0)}),c=i(h=>{const d=[];for(let f=0;f<=30;f++){d.push([]);for(let s=0;s<=6;s++)d[f].push(h.vertex([0,0,0],[0,1,0],f%3===0?be:Xa,8,1,f/30,s/6))}for(let f=0;f<30;f++)for(let s=0;s<6;s++){const p=d[f],u=d[f+1];h.index.push(p[s],u[s],u[s+1],p[s],u[s+1],p[s+1])}});return c.cull=!1,c.name="Wet hemp towline",e.add(...a,r,c),{root:e,update(h){const d=h.time,f=h.cargo;if(!f)return;const s=.024*Math.sin(d*2+f.x),p=ge[h.job];a.forEach((m,v)=>{m.visible=h.job===v,m.position=[f.x,s,f.z],m.rotation=[.023*Math.sin(d*1.7+f.z),f.yaw,.032*Math.cos(d*1.92+f.x)]}),r.visible=h.phase==="tow",r.position=[p.dock[0],.023*Math.sin(d*2),p.dock[1]],c.visible=h.phase==="tow",t.value=[h.sun,h.weather];const u=Ut(h);n.value=[u.x,.43,u.z,0],o.value=[f.x,.19+s,f.z,Math.max(.035,.23-.07*Math.hypot(u.x-f.x,u.z-f.z))]},dispose(){for(const h of[...a,r,c])h.geometry.dispose()}}}function t0(){return{data:Ln([38,18,18],(t,n,o)=>{const l=.065+.43*t,i=n-.5,a=o-.5,r=(i*i+a*a)/(l*l);return Math.exp(-3.9*r)*Math.min(1,t*25,(1-t)*5)*(.88+.12*Math.cos(16*t+12*a))*(1-.48*t)}),beams:[{id:0,name:"Rotating lighthouse haze"}],density:1.65,steps:24,sunSteps:0,settings(t={}){const n=.54*(t.time||0)+.72,o=t.sun||0;return[{position:[-2.24,4.69,-7.95],rotation:[0,-n,-.045],offset:[.21,-.89,-.89],scale:[12.2,1.78,1.78],color:[1,.79,.41],opacity:.36*Math.max(0,(o-.3)/.7)}]}}}const o0=`
in vec3 position,normal,paint;in vec4 spec;uniform vec4 climate;uniform mat4 viewMatrix,projectionMatrix;
out vec3 base,worldP,worldN;out float creature;
void main(){vec3 p=position;creature=step(1.,spec.x);
 if(creature>.5){
  float id=spec.y,t=climate.x;float a=t*(.105+.018*id)+id*1.93;
  p.y+=spec.z*(.055*sin(t*(5.1+.46*id)+id*8.)+.093*cos(a*1.35));
  float angle=atan(3.9*cos(a),-2.3*sin(a));p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;
  p+=vec3(-1.+3.9*sin(a)+id*.6,2.9+id*.27+.23*sin(2.*a),-2.8+2.3*cos(a)+id*.59);
 }base=paint;worldP=p;worldN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,n0=`
in vec3 base,worldP,worldN;in float creature;uniform vec4 climate;uniform vec3 cameraPosition;out vec4 colour;
void main(){vec3 n=normalize(worldN);float sun=climate.y,storm=climate.z;
 float directional=max(.0,dot(n,normalize(vec3(-.51,.75,.37))));vec3 c=base*(.59+.56*directional);
 float d=length(worldP-cameraPosition);
 if(creature<.5){vec3 mist=mix(vec3(.38,.61,.65),vec3(.091,.136,.205),sun);
 c=mix(c,mist,clamp(.38+.002*d+storm*.24,0.,.88));}
 else c*=1.-.35*storm;
 c*=mix(vec3(1.),vec3(.15,.21,.32),sun);
 colour=vec4(c,1.);
}`;function a0(e,t){const n=[[-29,-57,19,7,5.3],[23,-67,16,7.5,4.2],[56,-29,9,5,4.7],[-66,26,17,5.7,3.3],[27,71,22,7.9,4.8],[-9,72,8,4.4,2.1],[-65,-13,8,5.3,2.4]];for(const[o,l,i,a,r]of n){const h=t()*q,d=[],f=(s,p)=>Math.max(0,1-s*s-p*p)**.77*(.56+.24*Math.sin(s*5.8+h)+.18*Math.cos(s*9.3-p*3.9+h)+.09*Math.sin(p*11+s*7.8));for(let s=0;s<=8;s++){const p=(8-s)/8,u=[];for(let m=0;m<39;m++){const v=m*q/39,M=Math.cos(v)*p,y=Math.sin(v)*p,x=1+.08*Math.sin(3*v+h)+.052*Math.cos(6*v-.72);u.push([o+M*i*x,-.24+r*f(M,y)+(s&&p?t()*.16:0),l+y*a*x])}d.push(u)}for(let s=1;s<d.length;s++)for(let p=0;p<39;p++){const u=(p+1)%39,m=.32*t()+.45*(Math.sin(p*.45+h)*.5+.5),v=s===1?[.29,.365,.303]:Q([.092,.23,.215],[.21,.34,.245],m);e.face([d[s-1][p],d[s][p],d[s][u],d[s-1][u]],v,0,1)}}}function i0(e){for(let t=0;t<5;t++){const n=[.85,.79,.59],o=[.86,.91,.86],l=[.095,.113,.104],i=(r,c,h=0)=>e.vertex(r,[0,1,0],c,1,t,h,0),a=(r,c,h)=>e.index.push(...r.map((d,f)=>i(d,c[f],h[f])));for(const r of[-1,1]){const c=(u,m,v)=>[r*u,m,v],h=c(.028,0,.055),d=c(.032,-.005,-.075),f=c(.205,.046,.05),s=c(.2,.041,-.018),p=c(.361,-.016,-.102);a([h,f,d],[n,o,n],[0,.48,0]),a([d,f,s],[n,o,o],[0,.48,.56]),a([f,p,s],[o,l,o],[.48,1,.56])}a([[-.043,.01,-.135],[0,.048,.15],[.043,.01,-.135]],[o,n,o],[0,0,0]),a([[-.027,.029,.1],[0,.031,.191],[.027,.029,.1]],[o,[.71,.48,.16],o],[0,0,0])}}function s0(){const e=new Se;a0(e,ye(6709)),i0(e);const t=e.geometry(),n={value:[0,0,0,0]},o=new U(t,le({vertex:o0,fragment:n0,uniforms:{climate:n},cull:"none"}));return o.name="Outer islands and wheeling terns",o.cull=!1,{root:o,update(l){n.value=[l.time,l.sun,l.weather,0]},dispose(){t.dispose()}}}const r0="in vec3 position;out vec2 plane;void main(){plane=position.xy;gl_Position=vec4(plane,.999998,1.);}",c0=`
in vec2 plane;uniform vec3 side,up,forward;uniform vec2 lens;uniform vec4 air;out vec4 colour;
float hash(vec2 q){return fract(sin(dot(q,vec2(73.31,219.43)))*21614.151);}
float noise(vec2 q){vec2 a=floor(q);vec2 t=fract(q);t=t*t*(3.-2.*t);return mix(mix(hash(a),hash(a+vec2(1.,0.)),t.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),t.x),t.y);}
float clouds(vec2 q){return .52*noise(q)+.265*noise(q*2.05+4.)+.14*noise(q*4.19-8.)+.075*noise(q*8.41+12.);}
void main(){vec3 ray=normalize(forward+lens.y*(side*lens.x*plane.x+up*plane.y));float h=max(0.,ray.y);
 vec3 sky=mix(vec3(.58,.85,.91),vec3(.055,.39,.68),smoothstep(-.02,.81,h));
 vec3 night=mix(vec3(.075,.124,.21),vec3(.008,.018,.055),smoothstep(-.04,.67,h));
 vec3 n=normalize(vec3(-.67,.25,-.45));float b=max(0.,dot(n,ray));
 sky+=vec3(.5,.30,.115)*pow(b,13.)+vec3(2.7,2.25,1.45)*smoothstep(.9988,.99955,b);
 sky=mix(sky,vec3(.15,.23,.27)+.06*h,air.z*.84);sky=mix(sky,night,air.y);
 vec2 stars=ray.xz/(.72+h)*293.;float star=step(.982,hash(floor(stars)))*(1.-smoothstep(.041,.29,length(fract(stars)-.5)));
 sky+=vec3(.78,.82,.75)*star*air.y*smoothstep(.025,.23,h);
 float dusk=sin(air.y*3.141593);vec3 duskLight=normalize(vec3(-.63,.075,-.68));float glow=max(dot(ray,duskLight),0.);
 sky=mix(sky,mix(vec3(.92,.445,.22),vec3(.19,.22,.37),smoothstep(-.02,.45,h)),dusk*.72*(1.-air.z*.7));
 sky+=dusk*(vec3(.71,.308,.102)*pow(glow,12.)+vec3(2.5,1.15,.47)*smoothstep(.9987,.99955,glow))*(1.-air.z);
 float moon=max(0.,dot(ray,normalize(vec3(.24,.385,-.79))));
 sky+=air.y*(vec3(.076,.098,.135)*pow(moon,22.)+vec3(.98,.91,.69)*smoothstep(.99915,.99965,moon));
 vec2 q=ray.xz/(.16+h)*2.20+vec2(air.x*.010,air.x*.0023);float cloud=clouds(q);
 float cover=smoothstep(.50-.09*air.z,.635-.07*air.z,cloud)*smoothstep(.012,.17,h);
 vec3 cotton=mix(vec3(.48,.64,.72),vec3(1.,1.03,.99),smoothstep(.48,.75,cloud));cotton=mix(cotton,vec3(.18,.24,.29),air.z*.80);cotton=mix(cotton,vec3(.10,.14,.21),air.y);
 cotton=mix(cotton,vec3(.95,.57,.41),dusk*.49*(1.-air.z));sky=mix(sky,cotton,cover*.92);colour=vec4(sky,1.);
}`,l0=`in vec3 position,seed;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 rain;out float alpha;
void main(){float y=mod(seed.y-rain.x*9.,7.);vec3 w=vec3(rain.y+seed.x+(7.-y)*.27,y,rain.z+seed.z);
vec4 p=viewMatrix*vec4(w,1.);p.xy+=vec2(position.x*.008-position.y*.06,position.y*.18);alpha=rain.w*(.16+.11*sin(seed.y));gl_Position=projectionMatrix*p;}`,d0="in float alpha;out vec4 colour;void main(){colour=vec4(.65,.83,.84,alpha);}";function h0(){const e=new U,t={value:[0,0,0,0]},n={value:[0,0,0,0]},o={air:t,side:{value:[1,0,0]},up:{value:[0,1,0]},forward:{value:[0,0,-1]},lens:{value:[1,.4]}},l=new Oe({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}}),i=new U(l,le({vertex:r0,fragment:c0,uniforms:o,depthWrite:!1,depthTest:!1,cull:"none"}));i.cull=!1,i.order=-320;const a=ye(428),r=Array.from({length:450},()=>[(a()-.5)*19,a()*22,(a()-.5)*19]).flat(),c=new Oe({instances:450,attributes:{position:{size:3,data:[-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0]},seed:{size:3,data:r,instanced:!0}}}),h=new U(c,le({vertex:l0,fragment:d0,uniforms:{rain:n},cull:"none",blend:"alpha",depthWrite:!1}));return h.name="Passing rain",h.cull=!1,h.order=88,e.add(i,h),{root:e,update(d,f,s){const p=f.world;o.side.value=[p[0],p[1],p[2]],o.up.value=[p[4],p[5],p[6]],o.forward.value=[-p[8],-p[9],-p[10]],o.lens.value=[s,Math.tan(f.fov*Math.PI/360)],t.value=[d.time,d.sun,d.weather,0],h.visible=d.weather>.02,n.value=[d.time,d.x,d.z,d.weather]},dispose(){l.dispose(),c.dispose()}}}const f0={fov:34,near:.06,far:200,position:[8,6,16],lookAt:[2,.9,0]},bo={harbour:{yaw:.72,tilt:.405,distance:16,fov:36,back:3.05,left:1.45,height:2.05},wheelhouse:{yaw:.26,tilt:.235,distance:5.8,fov:33,back:.05,left:0,height:.86},reef:{yaw:.38,tilt:1.06,distance:5.9,fov:39,back:0,left:0,height:-.19},chart:{yaw:0,tilt:1.24,distance:20.2,fov:44,back:1.4,left:.2,height:0}};function p0(){const e=new U,t=ea(),n=Pa(),o=Ga(),l=e0(),i=h0(),a=s0();e.add(i.root,a.root,t.root,n.root,l.root,o.root);let r,c,h,d=0;const f=jo();return{root:e,camera:f0,volume:t0(),lighting:{background:"#7cc7dc",sky:"#fff1d7",ground:"#50938e",sun:"#ffebbe",intensity:1.8,ambient:.85},lens:{bloom:.091,threshold:1.12,exposure:.94,levels:3,samples:1,grain:0},update(s,p,u,m){if(s=s?.cargo?s:f,o.root.position=[s.x,0,s.z],o.root.rotation[1]=s.heading,o.update(s),n.update(s),l.update(s),t.update(s),a.update(s),!m)return;const v=s.view,M=bo[v]||bo.harbour,y=v==="reef"?{...M,left:s.x-7.09,back:s.z-6.78}:M;h!==v&&(c=r,h=v,d=s.time);let x=c&&!s.paused?Math.min(1,(s.time-d)/.66):1;globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches&&(x=1);const g=x*x*(3-2*x);r=Object.fromEntries(Object.entries(y).map(([Y,te])=>[Y,x<1?c[Y]+(te-c[Y])*g:te]));const{yaw:k,tilt:b,back:N,left:A,height:E,fov:C}=r,T=k+s.orbit,I=[s.x-A,E,s.z-N],V=r.distance*Math.exp((.5-s.zoom)*1.04)*Math.max(1,.85/Math.max(.28,u));m.perspective(C,Math.max(.28,u),.06,200),m.place([I[0]+V*Math.cos(b)*Math.sin(T),E+V*Math.sin(b),I[2]+V*Math.cos(b)*Math.cos(T)],I),i.update(s,m,u)},dispose(){for(const s of[t,n,o,l,i,a])s.dispose()}}}const Po=24e3,Io="Lantern Harbour",Vt=new Map;function Dt(e,t,n){if(!Vt.has(e)){let o=An({layers:t},Po);if(n){const i=o.length-1600,a=o.slice(0,i);for(let r=0;r<1600;r++)a[r]=o[i+r]*Math.cos(r/1600*Math.PI/2)+o[r]*Math.sin(r/1600*Math.PI/2);o=a}Vt.set(e,Je.sound(o,{name:e,bus:Io,sampleRate:Po}))}return Vt.get(e)}const u0=[{wave:"noise",time:4.5,seed:713,highpass:80,filter:1700,volume:.48},{wave:"noise",time:4.5,seed:917,highpass:1700,filter:5100,volume:.09}],m0=[{wave:"triangle",freq:42,time:2.5,volume:.4},{wave:"sine",freq:84,time:2.5,volume:.25},{wave:"sawtooth",freq:21,time:2.5,filter:330,volume:.2}],v0=[{wave:"triangle",freq:[303,333],attack:.16,time:.91,release:.22,volume:.45},{wave:"sine",freq:[454,499],attack:.19,time:.99,release:.26,volume:.2},{wave:"noise",time:.66,attack:.14,filter:1800,highpass:720,volume:.09}],x0=[1,2.68,4.13].map((e,t)=>({wave:"sine",freq:637*e,time:1.38-t*.22,attack:.005,release:1.2-t*.22,volume:.42/(t+1)}));function g0(){const e=Je.bus(Io),t=new Set;let n,o,l,i,a,r=!1;function c(){n?.stop(.12),o?.stop(.12),n=null,o=null;for(const s of t)s.stop(.1);t.clear()}function h(s,p){const u=Dt(s,p,!1).play({volume:.6});t.add(u),u.ended.then(()=>t.delete(u))}function d(s,p){if(r)return;i=[s,p];const u=p||s.paused;e.muted!==u&&(e.muted=u),u||Je.state!=="running"?(n&&c(),!u&&navigator.userActivation?.hasBeenActive&&Je.state==="waiting"&&f()):(n||(n=Dt("Water against the pier",u0,!0).play({loop:!0,volume:.13}),o=Dt("Harbour diesel",m0,!0).play({loop:!0,volume:.05})),n.volume=.13+.18*s.weather+.045*Math.sin(s.time*.8),o.volume=.065+Math.abs(s.speed)*.076,o.rate=.84+Math.abs(s.speed)*.19,l&&s.horn>l.horn+.04&&h("Brass steam whistle",v0),l&&l.phase!==s.phase&&s.phase==="landed"&&h("Landing bell",x0)),l=s}function f(){return!r&&!a&&(a=Je.unlock().then(()=>{i&&!r&&d(...i)}).finally(()=>{a=null})),a}return{update:d,wake:f,dispose(){r=!0,c()}}}function C0({children:e}={}){return kn(()=>{const t="clarity.lantern-harbour.shift.v1",n=new URLSearchParams(location.search).has("gpu");function o(){try{return JSON.parse(localStorage.getItem(t))}catch{return[]}}function l(w,_){return w.map((O,H)=>O||Eo(_)[H])}function i(){const w=l(s.get().log,o());s.set({...s.get(),log:w});try{localStorage.setItem(t,JSON.stringify(w))}catch{}}function a(w){w.key===t&&s.set({...s.get(),log:l(s.get().log,o())})}const r=g0(),c=new Set,h=[{id:"harbour",label:"Harbour"},{id:"wheelhouse",label:"Close-up"},{id:"reef",label:"Reef"},{id:"chart",label:"Chart"}],d=[{id:"day",label:"Daylight"},{id:"amber",label:"Golden hour"},{id:"squall",label:"Squall"},{id:"night",label:"Night watch"}],f=[{id:"port",icon:"←",label:"Turn to port"},{id:"ahead",icon:"↑",label:"Engine ahead"},{id:"astern",icon:"↓",label:"Engine astern"},{id:"starboard",icon:"→",label:"Turn to starboard"}],s=vt(jo(o())),p=vt(!uo.peek()),u=vt(!1),m=vt("");let v=null,M=null,y=null,x=0,g=0;const k=Ce(()=>ge[s.get().job]),b=Ce(()=>Jt(s.get())),N=Ce(()=>s.get().log.filter(Boolean).length),A=Ce(()=>s.get().phase==="landed"?"Next job":s.get().phase==="tow"?"Land the tow":"Hook line"),E=Ce(()=>s.get().phase==="landed"?"Delivered to "+k.get().berth:s.get().phase==="tow"?"Tow to "+k.get().berth:"Find the "+k.get().object),C=Ce(()=>Math.round(10*Math.hypot(Ot(s.get()).x-s.get().x,Ot(s.get()).z-s.get().z))/10);function T(w){m.set(w),clearTimeout(x),x=setTimeout(()=>{m.set("")},2400)}function I(){const w=s.get().phase;Z(w==="landed"?"next":"line"),s.get().phase==="landed"&&s.get().phase!==w&&(i(),T("Tow landed at "+k.get().berth)),s.get().phase==="tow"&&w==="search"&&T("Line secured")}function V(){s.get().path.length?Z("stop"):Z("plot")}function Y(){document.querySelector('dialog[aria-label="Field notes"]').showModal()}function te(){document.querySelector(".harbour-log").showModal()}function ae(){document.querySelector(".harbour-log").close()}function de(){_n(!p.get()),p.set(!uo.peek()),p.get()&&r.wake(),r.update(s.get(),!p.get())}function oe(){p.get()&&r.wake(),Z("horn"),r.update(s.get(),!p.get())}function he(){qn("lantern-harbour")&&T("Photograph saved")}function nt(w){const _=document.hidden||!!document.querySelector("dialog[open]");_||s.set(Vn(s.get(),w)),r.update(s.get(),_||!p.get())}function ue(){Z("steer",Number(c.has("port"))-Number(c.has("starboard"))),Z("throttle",Number(c.has("ahead"))-Number(c.has("astern")))}function _e(){c.clear(),ue(),y=null}function Ne(w,_){w.button===0&&(w.currentTarget.setPointerCapture(w.pointerId),c.add(_),ue(),p.get()&&r.wake())}function Ue(w){c.delete(w),ue()}function Ho(w,_){w.detail===0&&(clearTimeout(g),_e(),c.add(_),ue(),g=setTimeout(()=>Ue(_),300))}function Vo(w){!w.isPrimary||w.button!==0||(w.currentTarget.focus({preventScroll:!0}),w.currentTarget.setPointerCapture(w.pointerId),y={id:w.pointerId,x:w.clientX,y:w.clientY,orbit:s.get().orbit,moved:!1},p.get()&&r.wake())}function Do(w){if(y?.id!==w.pointerId)return;const _=w.clientX-y.x;Math.hypot(_,w.clientY-y.y)>6&&(y.moved=!0),y.moved&&Z("orbit",y.orbit-_/w.currentTarget.clientWidth*5.7)}function $o(w){if(y?.id===w.pointerId){if(!y.moved){const _=Tn(w.currentTarget,w.clientX,w.clientY);if(_&&_.direction[1]<-.018){const O=-_.origin[1]/_.direction[1],H=s.get();O>0&&Z("point",{x:_.origin[0]+O*_.direction[0],z:_.origin[2]+O*_.direction[2]}),H===s.get()&&T("Choose open water within the chart")}}y=null}}const _t={w:"ahead",arrowup:"ahead",s:"astern",arrowdown:"astern",a:"port",arrowleft:"port",d:"starboard",arrowright:"starboard"};function oo(w){if(w.ctrlKey||w.metaKey||w.altKey||document.querySelector("dialog[open]"))return;if(w.key==="Escape"){u.set(!1);return}if(w.target.closest("button,a,input,select")&&(!_t[w.key.toLowerCase()]||w.key.startsWith("Arrow")))return;const _=w.key.toLowerCase(),O=_t[_];if(O){w.preventDefault(),c.add(O),ue();return}w.repeat||(_==="h"&&oe(),_==="p"&&Z("pause"),w.code==="Space"&&(w.preventDefault(),b.get()||s.get().phase==="landed"?I():V()))}function no(w){const _=_t[w.key.toLowerCase()];_&&c.has(_)&&Ue(_)}function Z(w,_){s.set(In(s.get(),w,_))}const Bo=Cn({series:"Harbour pilot",notes:Y,sound:p,toggleSound:de}),Oo=En({builder:p0,picture:s,clock:Ce(()=>s.get().time),label:"An ochre tug works the turquoise shallows beneath a striped island lighthouse",failureMessage:"Enable graphics acceleration and reload to visit the harbour."}),fe=document.createElement("div");fe.className="study-input",fe.setAttribute("role","group"),fe.setAttribute("tabindex","0"),fe.setAttribute("aria-label","Pilot the tug. Tap open water to set a course, drag to orbit, scroll or pinch to zoom."),fe.addEventListener("pointerdown",w=>{Vo(w)}),fe.addEventListener("pointermove",w=>{Do(w)}),fe.addEventListener("pointerup",w=>{$o(w)}),fe.addEventListener("pointercancel",w=>{y=null}),fe.addEventListener("lostpointercapture",w=>{y=null});const Uo=document.createElement("i"),Ro=K(()=>s.get().paused?"Motion paused":s.get().path.length?"Course set":s.get().phase==="tow"?"Line secured":"In harbour"),Wo=document.createTextNode(" "),Go=K(()=>(Math.abs(s.get().speed)*1.94).toFixed(1)),Xo=document.createTextNode(" kn"),at=document.createElement("span");at.className="speed",at.appendChild(Go),at.appendChild(Xo);const Ae=document.createElement("span");Ae.className="study-status",Ae.appendChild(Uo),Ae.appendChild(Ro),Ae.appendChild(Wo),Ae.appendChild(at);const ao=document.createElement("span");R(()=>mo(ao,s.get().paused?"play-mark":"pause-mark"));const Re=document.createElement("button");Re.className="study-icon",R(()=>{J(Re,"aria-label",s.get().paused?"Resume motion":"Pause motion")}),Re.addEventListener("click",w=>{Z("pause")}),Re.appendChild(ao);const io=document.createElement("span");io.className="frame-mark";const We=document.createElement("button");We.className="study-icon",R(()=>{J(We,"aria-label",u.get()?"Show controls":"Focus view")}),We.addEventListener("click",w=>{u.set(!u.get())}),We.appendChild(io);const it=document.createElement("div");it.className="view-tools",it.appendChild(Re),it.appendChild(We);const st=document.createElement("div");st.className="study-topline",st.appendChild(Ae),st.appendChild(it);const Zo=document.createTextNode("Little Lantern "),Ko=document.createTextNode("Harbour"),so=document.createElement("em");so.appendChild(Ko);const Nt=document.createElement("h1");Nt.appendChild(Zo),Nt.appendChild(so);const Et=document.createElement("div");Et.className="study-caption",Et.appendChild(Nt);const Yo=xt(()=>h,null,(w,_)=>{const O=K(()=>w.get().label),H=document.createElement("button");return R(()=>{J(H,"aria-pressed",s.get().view===w.get().id?"true":"false")}),H.addEventListener("click",pe=>{Z("view",w.get().id)}),H.appendChild(O),je(H)}),rt=document.createElement("div");rt.className="study-views",rt.setAttribute("aria-label","Camera views"),rt.appendChild(Yo);const Jo=At(()=>!!m.get(),()=>{const w=K(()=>m.get()),_=document.createElement("div");return _.className="study-toast",_.setAttribute("role","status"),_.appendChild(w),je(_)}),me=document.createElement("section");me.className="study-stage",me.setAttribute("aria-label","Live harbour"),me.appendChild(Oo),me.appendChild(fe),me.appendChild(st),me.appendChild(Et),me.appendChild(rt),me.appendChild(Jo);const Qo=document.createTextNode("Harbour dispatch"),Ct=document.createElement("span");Ct.className="pilot-label",Ct.appendChild(Qo);const en=K(()=>k.get().name),ro=document.createElement("h2");ro.appendChild(en);const tn=K(()=>E.get()),on=K(()=>s.get().phase==="landed"?"":b.get()?" · Alongside":" · "+C.get().toFixed(1)+" m"),jt=document.createElement("p");jt.appendChild(tn),jt.appendChild(on);const nn=At(()=>s.get().phase!=="landed",()=>{const w=K(()=>s.get().path.length?"Cancel course":"Plot course"),_=document.createElement("button");return _.className="plot",_.addEventListener("click",O=>{V()}),_.appendChild(w),je(_)}),an=K(()=>A.get()),Fe=document.createElement("button");Fe.className="line",R(()=>{!b.get()&&s.get().phase!=="landed"?Fe.setAttribute("disabled",""):Fe.removeAttribute("disabled")}),Fe.addEventListener("click",w=>{I()}),Fe.appendChild(an);const sn=At(()=>s.get().phase==="tow",()=>{const w=document.createTextNode("Release"),_=document.createElement("button");return _.className="cast-off",_.addEventListener("click",O=>{Z("release")}),_.appendChild(w),je(_)}),Ge=document.createElement("div");Ge.className="job-actions",Ge.appendChild(nn),Ge.appendChild(Fe),Ge.appendChild(sn);const Ie=document.createElement("div");Ie.className="pilot-job",Ie.appendChild(Ct),Ie.appendChild(ro),Ie.appendChild(jt),Ie.appendChild(Ge);const rn=document.createTextNode("Manual helm"),co=document.createElement("h2");co.appendChild(rn);const cn=xt(()=>f,null,(w,_)=>{const O=K(()=>w.get().icon),H=document.createElement("button");return R(()=>{J(H,"aria-label",w.get().label)}),R(()=>{J(H,"title",w.get().label)}),H.addEventListener("pointerdown",pe=>{Ne(pe,w.get().id)}),H.addEventListener("pointerup",pe=>{Ue(w.get().id)}),H.addEventListener("pointercancel",pe=>{Ue(w.get().id)}),H.addEventListener("lostpointercapture",pe=>{Ue(w.get().id)}),H.addEventListener("click",pe=>{Ho(pe,w.get().id)}),H.appendChild(O),je(H)}),qt=document.createElement("div");qt.className="helm-pads",qt.appendChild(cn);const ln=document.createTextNode("Sound whistle"),ct=document.createElement("button");ct.className="whistle",ct.addEventListener("click",w=>{oe()}),ct.appendChild(ln);const Xe=document.createElement("div");Xe.className="pilot-block",Xe.appendChild(co),Xe.appendChild(qt),Xe.appendChild(ct);const dn=document.createTextNode("Weather"),lo=document.createElement("h2");lo.appendChild(dn);const hn=xt(()=>d,null,(w,_)=>{const O=K(()=>w.get().label),H=document.createElement("button");return R(()=>{J(H,"aria-pressed",s.get().sky===w.get().id?"true":"false")}),H.addEventListener("click",pe=>{Z("sky",w.get().id)}),H.appendChild(O),je(H)}),Tt=document.createElement("div");Tt.className="weather-keys",Tt.appendChild(hn);const lt=document.createElement("div");lt.className="pilot-block",lt.appendChild(lo),lt.appendChild(Tt);const fn=document.createTextNode("Ship’s log "),pn=K(()=>N.get()),un=document.createTextNode("/3"),St=document.createElement("span");St.appendChild(pn),St.appendChild(un);const dt=document.createElement("button");dt.addEventListener("click",w=>{te()}),dt.appendChild(fn),dt.appendChild(St);const mn=document.createTextNode("Save still ↓"),ht=document.createElement("button");ht.setAttribute("aria-label","Save still"),ht.addEventListener("click",w=>{he()}),ht.appendChild(mn);const ft=document.createElement("div");ft.className="pilot-archive",ft.appendChild(dt),ft.appendChild(ht);const Ee=document.createElement("section");Ee.className="pilot-desk",Ee.setAttribute("aria-label","Pilot station"),Ee.appendChild(Ie),Ee.appendChild(Xe),Ee.appendChild(lt),Ee.appendChild(ft);const vn=document.createTextNode("Little Lantern Harbour"),Lt=document.createElement("span");Lt.className="pilot-label",Lt.appendChild(vn);const xn=document.createTextNode("×"),pt=document.createElement("button");pt.setAttribute("aria-label","Close ship’s log"),pt.addEventListener("click",w=>{ae()}),pt.appendChild(xn);const ut=document.createElement("div");ut.className="notes-line",ut.appendChild(Lt),ut.appendChild(pt);const gn=document.createTextNode("Ship’s log"),ho=document.createElement("h2");ho.appendChild(gn);const wn=K(()=>N.get()===3?"All three tows are home. The harbour is yours to explore.":"Every tow you land is recorded here."),fo=document.createElement("p");fo.appendChild(wn);const yn=xt(()=>ge,null,(w,_)=>{const O=K(()=>w.get().name),H=document.createElement("strong");H.appendChild(O);const pe=K(()=>s.get().log[_.get()]?"Delivered":w.get().berth),po=document.createElement("span");po.appendChild(pe);const mt=document.createElement("div");return mt.className="log-entry",mt.appendChild(H),mt.appendChild(po),je(mt)}),Ze=document.createElement("article");Ze.appendChild(ut),Ze.appendChild(ho),Ze.appendChild(fo),Ze.appendChild(yn);const Ke=document.createElement("dialog");Ke.className="study-notes harbour-log",Ke.setAttribute("aria-label","Ship’s log"),Ke.addEventListener("click",w=>{w.target===w.currentTarget&&ae()}),Ke.appendChild(Ze);const Mn=jn({title:"Little Lantern Harbour",text:"A mail float, a loose skiff and a discarded fishing net await your tug. Plot a course or tap the sea to sail. Hook the line alongside the tow, then plot again to return to the landing. Land the tow when both the boat and its cargo reach the berth.",keys:"W and S run the engine ahead or astern. A and D turn the bow to port or starboard. The arrow keys do the same. Space handles the current job, H sounds the whistle and P pauses. Drag to orbit and scroll or pinch to zoom.",source:"https://x.com/thommie99/status/2127764092320637128",author:"Thommie’s WebGPU tugboat",sibling:"/demos/Afterglow.html",siblingName:"Afterglow",gpu:n}),G=document.createElement("article");return R(()=>mo(G,"study lantern"+(u.get()?" quiet-view":""))),R(()=>{J(G,"data-phase",s.get().phase)}),R(()=>{J(G,"data-job",s.get().job)}),R(()=>{J(G,"data-ready",b.get()?"yes":"no")}),R(()=>{J(G,"data-view",s.get().view)}),R(()=>{J(G,"data-sky",s.get().sky)}),R(()=>{J(G,"data-logged",N.get())}),R(()=>{J(G,"data-position",s.get().x.toFixed(2)+","+s.get().z.toFixed(2))}),R(()=>{J(G,"data-course",s.get().courseType)}),G.appendChild(Bo),G.appendChild(me),G.appendChild(Ee),G.appendChild(Ke),G.appendChild(Mn),zn(()=>{M=Sn(document.querySelector(".study-input"),()=>s.get().zoom,w=>Z("zoom",w),()=>{y=null}),v=Nn(nt),window.addEventListener("keydown",oo),window.addEventListener("keyup",no),window.addEventListener("blur",_e),window.addEventListener("storage",a)}),bn(()=>{v?.(),M?.(),r.dispose(),clearTimeout(x),clearTimeout(g),window.removeEventListener("keydown",oo),window.removeEventListener("keyup",no),window.removeEventListener("blur",_e),window.removeEventListener("storage",a)}),G.__clarity_ai__={component:"Experience",readable:{s:()=>{const w=xo(s.get());return Ye({type:"read",component:"Experience",field:"s",value:w}),w}},snapshot:()=>{const w={s:xo(s.get())};return Ye({type:"snapshot",component:"Experience",value:w}),w},read(w){if(Object.prototype.hasOwnProperty.call(this.readable,w))return this.readable[w]();Pn("Experience",w,"read")},actionable:{act:(...w)=>(Ye({type:"act",component:"Experience",action:"act",args:w}),vo(()=>Z(...w))),work:(...w)=>(Ye({type:"act",component:"Experience",action:"work",args:w}),vo(()=>I(...w)))},act(w,..._){if(Object.prototype.hasOwnProperty.call(this.actionable,w))return this.actionable[w](..._);throw Ye({type:"unknown_action",component:"Experience",action:w}),new Error("[Clarity AI] Unknown action '"+w+"' on Experience. Declared: act, work")},params:{act:["id","v"]},batch(w){return w(this)},forbidden:[]},G},"Experience")}export{C0 as Experience,C0 as default};
