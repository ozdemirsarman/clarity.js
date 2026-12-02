import{T as Jt,G as Be,N as U,E as le,b as bn,z as gt,r as vo,j as K,e as R,f as xo,d as J,h as wt,g as It,u as Pn,v as _n,x as Ye,J as go,y as Nn,K as wo,L as je,s as En,l as qe,M as Cn}from"./exhibits-ouZsB_qs.js";import{S as jn}from"./Space-qX4EPqz1.js";import{S as qn,a as Tn,p as Sn,r as Ln}from"./studies-CeiG5MI-.js";import{b as An}from"./zoom-CkfOS-ea.js";import{t as $,p as F,a as D,b as W,d as yo,c as Bt}from"./craftSolid-Da1ps92X.js";import{j as Ut,B as Se,T as q,u as _e,c as P,r as Me,b as Q,m as L}from"./land-zFo9HWqz.js";import{m as Fn}from"./volume-ewLBFIVw.js";import{a as Qe,r as In}from"./audio-C4-km5kM.js";import"./passes-C4me1i08.js";import"./particles-DFW5NxQS.js";const we=[{name:"The mail float",object:"mail float",x:7.7,z:5.4,berth:"Post landing",dock:[3.1,1.5]},{name:"The lost skiff",object:"skiff",x:-6.4,z:5.8,berth:"West landing",dock:[-1.3,1.5]},{name:"Lift the ghost net",object:"net float",x:9.8,z:8.8,berth:"Net loft",dock:[3.1,1.5]}],Eo={day:[0,0],amber:[.5,.04],squall:[.24,1],night:[1,0]},Hn=["harbour","wheelhouse","reef","chart"],nt=(e,t,a)=>Math.min(a,Math.max(t,e)),et=e=>Math.atan2(Math.sin(e),Math.cos(e)),_t=(e,t)=>Math.hypot(e.x-t.x,e.z-t.z),xe=(e,t)=>Math.abs(e)>18||Math.abs(t)>18||(e/6.65)**2+((t+7)/4.78)**2<1||((e+10)/3.02)**2+((t-6)/2.45)**2<1||e>-.05&&e<2.03&&t>=-4.9&&t<2.02;function Mo(e,t){const a=Math.ceil(_t(e,t)/.25);for(let n=1;n<=a;n++)if(xe(e.x+(t.x-e.x)*n/a,e.z+(t.z-e.z)*n/a))return!1;return!0}const Qt=Array.from({length:18},(e,t)=>({x:7.35*Math.cos(t*Math.PI/9),z:-7+5.4*Math.sin(t*Math.PI/9)}));for(let e=0;e<12;e++)Qt.push({x:-10+3.65*Math.cos(e*Math.PI/6),z:6+3.02*Math.sin(e*Math.PI/6)});Qt.push({x:-.55,z:2.65},{x:2.58,z:2.65});function Co(e,t){if(Mo(e,t))return[t];const a=[e,t,...Qt.filter(r=>!xe(r.x,r.z))],n=a.map(()=>1/0),l=[],s=new Set;for(n[0]=0;;){let r=-1;for(let c=0;c<a.length;c++)!s.has(c)&&Number.isFinite(n[c])&&(r<0||n[c]<n[r])&&(r=c);if(r<0)return[];if(r===1)break;s.add(r);for(let c=1;c<a.length;c++){const h=n[r]+_t(a[r],a[c]);!s.has(c)&&h<n[c]&&Mo(a[r],a[c])&&(n[c]=h,l[c]=r)}}const o=[];for(let r=1;r!==0;r=l[r])o.unshift(a[r]);return o}function jo(e){return we.map((t,a)=>e?.[a]===!0)}function qo(e){return{x:we[e].x,z:we[e].z,vx:0,vz:0,yaw:[.34,-.83,.24][e]}}function To(e){const t=jo(e),a=Math.max(0,t.indexOf(!1));return{x:4.2,z:2.9,heading:1.1,speed:0,time:0,turn:0,gas:0,lean:0,job:a,phase:"search",cargo:qo(a),log:t,path:[],courseType:"",weather:0,sun:0,sky:"day",view:"harbour",zoom:.5,orbit:0,horn:0,paused:!1,wake:[],wakeTick:0}}function Rt(e){const[t,a]=we[e.job].dock;return e.phase==="tow"?{x:t,z:a}:e.cargo}function eo(e){const t=we[e.job];return e.phase==="tow"?Math.hypot(e.cargo.x-t.dock[0],e.cargo.z-t.dock[1])<3.15&&Math.hypot(e.x-t.dock[0],e.z-t.dock[1])<3.3:e.phase==="search"&&_t(e,e.cargo)<2.6}function zo(e,t,a){if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.z)||xe(t.x,t.z))return e;const n=Co(e,{x:t.x,z:t.z});return n.length?{...e,path:n,courseType:a,gas:0,turn:0,paused:!1}:e}function Vn(e,t,a){if(t==="view"&&Hn.includes(a))return{...e,view:a,orbit:0};if(t==="sky"&&Object.hasOwn(Eo,a))return{...e,sky:a};if(t==="pause")return{...e,paused:!e.paused,gas:0,turn:0};if(t==="horn")return{...e,horn:1};if(t==="orbit"&&Number.isFinite(a))return{...e,orbit:et(a)};if(t==="zoom"&&Number.isFinite(a))return{...e,zoom:nt(a,0,1)};if(t==="steer"||t==="throttle")return Number.isFinite(a)?{...e,[t==="steer"?"turn":"gas"]:nt(a,-1,1),...a?{path:[],courseType:""}:{}}:e;if(t==="point")return zo(e,a,"point");if(t==="plot"&&e.phase!=="landed")return zo(e,Rt(e),"job");if(t==="stop")return{...e,path:[],courseType:"",gas:0,turn:0};if(t==="line"&&eo(e))return e.phase==="tow"?{...e,phase:"landed",log:e.log.map((n,l)=>n||l===e.job),path:[],courseType:"",gas:0,turn:0}:{...e,phase:"tow",path:[],courseType:"",gas:0,turn:0};if(t==="release"&&e.phase==="tow")return{...e,phase:"search",path:[],courseType:""};if(t==="next"&&e.phase==="landed"){const n=(e.job+1)%we.length;return{...e,job:n,phase:"search",cargo:qo(n),path:[],courseType:""}}return e}function Wt(e){return{x:e.x-1.28*Math.sin(e.heading),z:e.z-1.28*Math.cos(e.heading)}}const Je={half:.86,round:.62},Dn=[{half:0,round:.64},{half:.53,round:.46},{half:0,round:.6}];function yt(e,t,a,n,l,s){const o=a-e,r=n-t,c=nt(((l-e)*o+(s-t)*r)/(o*o+r*r||1),0,1);return[e+o*c,t+r*c]}function On(e,t,a,n){let l=null;for(const[s,o]of[[a,yt(...e,...t,...a)],[n,yt(...e,...t,...n)],[yt(...a,...n,...e),e],[yt(...a,...n,...t),t]]){const r=Math.hypot(s[0]-o[0],s[1]-o[1]);(!l||r<l.d)&&(l={d:r,on:o,at:s})}return l}function $n(e,t,a,n,l,s){const o=Bn(e,t,a,n,l,s);if(!o.blocked)return{c:o.c,x:a,z:n,speed:s};const r=a-o.nx*o.push,c=n-o.nz*o.push;return xe(r,c)?{c:o.c,x:a,z:n,speed:0}:{c:o.c,x:r,z:c,speed:Math.sin(l)*o.nx+Math.cos(l)*o.nz>0?Math.min(s,0):Math.max(s,0)}}function Bn(e,t,a,n,l,s){const o=Math.sin(l),r=Math.cos(l),c=Math.sin(e.yaw),h=Math.cos(e.yaw),d=On([a-o*Je.half,n-r*Je.half],[a+o*Je.half,n+r*Je.half],[e.x-c*t.half,e.z-h*t.half],[e.x+c*t.half,e.z+h*t.half]),u=Je.round+t.round+.03;if(d.d>=u)return{c:e};let i=d.at[0]-d.on[0],f=d.at[1]-d.on[1],p=Math.hypot(i,f);p<1e-6&&(i=e.x-a,f=e.z-n,p=Math.hypot(i,f)||1),i/=p,f/=p;const m=u-d.d,v=(e.vx-o*s)*i+(e.vz-r*s)*f,M={...e,x:e.x+i*m,z:e.z+f*m};return v<0&&(M.vx=e.vx-v*i,M.vz=e.vz-v*f),xe(M.x,M.z)?{c:{...e,vx:0,vz:0},blocked:!0,nx:i,nz:f,push:m}:{c:M}}function Un(e,t){const a=e.time+t;let{path:n,courseType:l,gas:s,turn:o}=e;if(n.length){const x=n[0],g=_t(e,x),z=n.length===1;if(g<(z?.38:.28)||l==="job"&&eo(e))n=n.slice(1),n.length||(l=""),s=0,o=0;else{const b=et(Math.atan2(x.x-e.x,x.z-e.z)-e.heading);o=nt(b*2,-1,1),s=nt(g*.58,.18,.96)*Math.max(0,Math.cos(b))**4}}const r=1-Math.exp(-t*(s?1.5:3.15));let c=e.speed+(s*(s<0?1.5:e.phase==="tow"?2.65:3.35)-e.speed)*r;const h=et(e.heading+o*t*(1.23+.17*Math.abs(c)));let d=e.x+Math.sin(h)*c*t,u=e.z+Math.cos(h)*c*t;xe(d,u)&&(xe(e.x,u)?xe(d,e.z)?(d=e.x,u=e.z,c=0):u=e.z:d=e.x,n.length&&(n=Co({x:d,z:u},n.at(-1))));const i={...e.cargo},f=e.phase==="tow";if(f){const x=Wt({x:d,z:u,heading:h}),g=x.x-i.x,z=x.z-i.z,b=Math.hypot(g,z)||.001,N=Math.max(0,b-.85)*11;i.vx+=t*N*g/b,i.vz+=t*N*z/b;const A=i.x-d,E=i.z-u,C=Math.hypot(A,E)||.001,T=Math.max(0,1.58-C)*10;i.vx+=t*T*A/C,i.vz+=t*T*E/C,i.yaw=et(i.yaw+et(Math.atan2(g,z)-i.yaw)*Math.min(1,t*2))}if(i.vx*=Math.exp(-t*(f?1.85:2.8)),i.vz*=Math.exp(-t*(f?1.85:2.8)),xe(i.x+i.vx*t,i.z+i.vz*t)?(i.vx=0,i.vz=0):(i.x+=i.vx*t,i.z+=i.vz*t),e.phase!=="landed"){const x=$n(i,Dn[e.job],d,u,h,c);Object.assign(i,x.c),d=x.x,u=x.z,c=x.speed}let p=e.wake.map(x=>({...x,age:x.age+t})).filter(x=>x.age<4.8),m=e.wakeTick+t;m>=.16&&Math.abs(c)>.19&&(m=0,p=[...p.slice(-23),{...Wt({x:d,z:u,heading:h}),age:0}]);const[v,M]=Eo[e.sky],y=1-Math.exp(-1.65*t);return{...e,time:a,x:d,z:u,speed:c,heading:h,lean:e.lean+(o*c*.1-e.lean)*Math.min(1,t*3),cargo:i,path:n,courseType:l,wake:p,wakeTick:m,sun:e.sun+(v-e.sun)*y,weather:e.weather+(M-e.weather)*y,horn:Math.max(0,e.horn-t*.91)}}function Rn(e,t){if(e.paused||!Number.isFinite(t)||t<=0)return e;const a=Math.min(t,.15),n=Math.ceil(a/.035);for(let l=0;l<n;l++)e=Un(e,a/n);return e}const Wn=[[7.8,5.8,1.45],[6.1,6.5,.96],[8.8,4.2,1.12],[6.7,3.1,.75],[9.95,7.2,.92],[3.8,4.95,.85],[5.25,1.05,.72],[4.3,6.7,.91],[3.1,7.85,.74],[.85,5.6,.71],[2.9,2.4,.55],[7.1,1.85,.6],[-6.8,4.4,.85],[-8.4,7.3,1.1],[-11.8,8.8,.8],[-3.3,-1.4,.66],[5.9,-4.9,.72],[8.45,-7.6,1.1],[-7.1,-5.1,.92],[-4.1,10.4,.9]];function Gt(e,t){const a=Math.hypot(e/6,(t+7)/4),n=Math.hypot((e+10)/2.7,(t-6)/2.1),l=Math.min((a-1)*2.4,(n-1)*1.68),s=Math.exp(-((e-6.5)**2/53+(t-5.1)**2/32)),o=1.95+.038*Math.hypot(e,t)+.41*Math.sin(.41*e+.23*t)+.22*Math.sin(.67*t-.14*e)-1.1*s;return-Math.min(Math.max(.18,l+.36),o)-Math.min(8,Math.max(0,Math.hypot(e,t)-23)*.13)}function ko(e,t=!1){const a=[],n=[];function l(s){const o=s/e*2-1,r=Math.abs(o);return Math.sign(o)*(r*30+Math.pow(r,8)*48+Math.pow(r,30)*165)}for(let s=0;s<=e;s++)for(let o=0;o<=e;o++){const r=l(o),c=l(s);if(a.push(r,t?Gt(r,c):0,c),s&&o){const h=s*(e+1)+o,d=h-e-2;n.push(d,h-1,h,d,h,d+1)}}return new Be({attributes:{position:{data:new Float32Array(a)}},index:new Uint32Array(n)})}function ge(e,t){return e.map(a=>a*t)}function re(e,t,a,n){return[e[0]+Math.cos(t)*a,e[1]+n,e[2]+Math.sin(t)*a]}function Gn(e,t,a,n){const l=n()*q,s=[Math.cos(l),Math.sin(l)],o=n()<.6?[.96,.25,.34]:[.85,.33,.65];function r(c,h,d,u){const i=d*Math.cos(h),f=d*Math.sin(h),p=P(c,[f*s[0],i,f*s[1]]),m=P(c,[f*s[0]*.45-.013*s[1],i*.53,f*s[1]*.45+.013*s[0]]);return $(e,[c,m,p],[d*.115,d*.083,d*(u?.068:.019)],ge(o,1.16-.105*u),2,5),u>0&&(r(p,h*.7+.28+n()*.52,d*(.59+n()*.16),u-1),r(p,h*.7-.28-n()*.52,d*(.59+n()*.16),u-1)),p}for(let c=-1;c<=1;c++)r(t,c*.81,.255*a,3)}function Xn(e,t,a,n){const l=n()<.48?[.63,.32,.88]:[.89,.4,.61];for(let s=0;s<5;s++){const o=s*q/5+n()*.4,r=s?.15*a:0,c=re(t,o,r,0),h=(.3+n()*.39)*a,d=(.08+n()*.055)*a,u=[],i=10,f=.23*h;for(const[v,M,y]of[[0,.66,.53],[.36,.7,.76],[.76,.98,.9],[.92,1,1],[1,.9,1.32],[.97,.6,1.13],[.8,.5,.29],[.58,.27,.17]]){const x=[];for(let g=0;g<i;g++){const z=g*q/i,b=d*M*(1+.07*Math.sin(z*3+s)),N=[c[0]+Math.cos(z)*b+Math.cos(o)*f*v,c[1]+v*h+.018*a*Math.sin(z*3+s)*v,c[2]+Math.sin(z)*b+Math.sin(o)*f*v],A=u.length>4?-1:1,E=_e([Math.cos(z)*A,u.length===4?.85:.16,Math.sin(z)*A]);x.push(e.vertex(N,E,ge(l,y),1,0))}if(u.length){const g=u.at(-1);for(let z=0;z<i;z++){const b=(z+1)%i;e.index.push(g[z],x[z],x[b],g[z],x[b],g[b])}}u.push(x)}const p=e.vertex([c[0]+Math.cos(o)*f*.58,c[1]+.571*h,c[2]+Math.sin(o)*f*.58],[0,1,0],[.066,.035,.091],1,0),m=u.at(-1);for(let v=0;v<i;v++)e.index.push(p,m[(v+1)%i],m[v])}}function Zn(e,t,a,n){const l=n()<.7?[.56,.83,.19]:[.25,.75,.69],s=n()*q;for(let o=0;o<5;o++){let r;const c=s+o*2.39,h=re(t,c,o*.037*a,.047*a*o);for(let d=0;d<=6;d++){const u=[],i=d/6;for(let f=0;f<28;f++){const p=q*f/28,m=Math.cos(p*(5+o%2)+o)+.43*Math.sin(p*9+1.4*o),v=a*(.29+.03*o)*(.012+i)*(1+.14*m*i),M=re(h,p,v,a*(.04+i*i*(.11+.086*m)+.13*i*Math.cos(p-c))),y=.58*i+.36*i*m,x=_e([-y*Math.cos(p),1,-y*Math.sin(p)]);u.push(e.vertex(M,x,ge(l,.49+.51*i+(d===6?.19:0)+.06*Math.cos(7*p)*i),3,0))}if(r)for(let f=0;f<28;f++){const p=(f+1)%28;e.index.push(r[f],u[p],u[f],r[f],r[p],u[p])}r=u}}}function Kn(e,t,a,n){const l=n()<.52?[.99,.49,.25]:[.84,.76,.28];for(let s=0;s<8;s++){const o=n()*q,r=.19*Math.sqrt(n())*a,c=re(t,o,r,0),h=a*(.21+.25*n()),d=re(c,o,.065*a,h*.46),u=re(c,o,.12*a,h*.95);$(e,[c,d,u,P(u,[0,h*.1,0])],[.069*a,.062*a,.043*a,.013*a],ge(l,.8+.31*n()),2,6),s%2===0&&$(e,[d,re(d,o+.9,.075*a,.1*a),re(d,o+.8,.12*a,.19*a)],[.044*a,.033*a,.012*a],l,2,6)}}function Yn(e,t,a,n){for(let l=0;l<10;l++){const s=n()*q,o=a*(.14+.37*n()),r=a*(.02+.018*n()),c=re(t,s,.11*a*n(),0),h=ge([.27,.55,.26],.75+.45*n()),d=[Math.cos(s+1.57)*r,0,Math.sin(s+1.57)*r],u=re(c,s,.11*a,o*.65),i=re(c,s,.22*a,o);e.face([P(c,d),P(c,d.map(f=>-f)),P(u,d.map(f=>-f*.6)),P(u,d.map(f=>f*.6))],h,4,0),e.face([P(u,d.map(f=>f*.6)),P(u,d.map(f=>-f*.6)),i],h,4,0)}}function Jn(){const e=new Se,t=Me(290623),a=[Gn,Xn,Zn,Kn,Yn],n=384,l=38,s=new Uint8Array(n*n*4);for(let c=0;c<s.length;c+=4)s[c]=255,s[c+3]=255;function o(c,h,d,u,i,f){const p=(c/l+.5)*n,m=(h/l+.5)*n,v=d*n/l,M=u*n/l;for(let y=Math.max(0,Math.floor(m-2*M));y<=Math.min(n-1,Math.ceil(m+2*M));y++)for(let x=Math.max(0,Math.floor(p-2*v));x<=Math.min(n-1,Math.ceil(p+2*v));x++){const g=((x+.5-p)/v)**2+((y+.5-m)/M)**2;if(g>4)continue;const z=(y*n+x)*4+f,b=i*Math.exp(-g*1.75);s[z]=f===0?Math.round(s[z]*(1-b)):Math.min(255,s[z]+Math.round(b*255))}}for(const[c,h,d]of Wn){const u=t()*q,i=d>1.1?15:8;o(c,h,d*1.7,d*1.25,.79,1);for(let f=0;f<i;f++){const p=u+f*2.4+(.5-t())*.26,m=d*Math.sqrt(f/i)*1.42,v=c+Math.cos(p)*m,M=h+Math.sin(p)*m*.76,y=Gt(v,M),x=d*(.56+.36*t()),g=Math.min(.2,.14*x),z=[v,y+.02,M];Ut(e,z,(.22+.15*t())*x,g,(.2+.19*t())*x,p,[.34,.46,.36],0,t),o(v+.13*x,M-.07*x,.42*x,.34*x,.66,0);const b=[v,y+g*.8,M];a[(f+Math.floor(u))%a.length](e,b,Math.min(x,Math.max(.28,(-b[1]-.11)/.73)),t)}for(let f=0;f<10;f++){const p=t()*q,m=d*(.6+t()*1.1),v=c+Math.cos(p)*m,M=h+Math.sin(p)*m*.73,y=.065+.14*t();o(v+.04,M-.02,y*1.2,y,.44,0),Ut(e,[v,Gt(v,M),M],y,y*.5,y*.7,p,[.56,.59,.42],0,t)}}const r=new Jt({width:n,height:n,data:s,filter:"linear"});return{reef:e.geometry(),shadows:r}}function Qn(){const e=new Se,t=Me(51564),a=[[6,4.3,17],[8.2,6.7,17],[4.25,7.3,13],[-7.5,6.8,13],[1.9,2.9,9],[7.6,-3.6,9]];function n(s,o,r,c){const h=t()*q,d=.18*o,u=.083*o,i=.043*o,f=(y,x,g)=>[y*d,x*u,g*i],p=(y,x,g)=>e.vertex(y,x,g,c,h,s[0],s[2]),m=[];for(const[y,x]of[[-.87,.12],[-.61,.68],[-.48,.83],[-.34,.94],[-.14,1],[.13,.98],[.31,.88],[.43,.79],[.54,.69],[.69,.58],[.89,.04]]){const g=[];for(let z=0;z<8;z++){const b=z*q/8,N=Math.cos(b),A=Math.sin(b),E=.72+.16*(N+1)+.07*Math.sin(y*12);let C=ge(r,E);c%3===0&&(y===-.48||y===.43)&&(C=C.map(T=>.18+.23*T)),c%3===1&&Math.abs(N)<.25&&(C=[.18,.32,.49]),c%3===2&&(y===-.34||y===.31)&&(C=[.98,.87,.61]),N<-.68&&(C=C.map((T,I)=>T*.68+[.92,.88,.68][I]*.32)),g.push(p(f(y,x*N,x*A),_e([y*.58,N,A*1.4]),C))}if(m.length){const z=m.at(-1);for(let b=0;b<8;b++){const N=(b+1)%8;e.index.push(z[b],g[N],g[b],z[b],z[N],g[N])}}m.push(g)}function v(y,x){const g=y.map(z=>p(f(...z),[0,.5,.8],x));for(let z=1;z<g.length-1;z++)e.index.push(g[0],g[z],g[z+1])}const M=[.97,.66,.23];v([[-.77,0,0],[-1.41,.83,0],[-1.26,0,0],[-1.41,-.8,0]],ge(M,.94)),v([[.31,.8,0],[-.23,1.43,0],[-.51,.62,0]],ge(r,.9)),v([[.17,0,.8],[-.28,-.45,1.64],[-.42,-.16,.87]],M);for(const y of[-1,1])v([[.45,.31,y*.8],[.57,.15,y*.75],[.47,.01,y*.83],[.36,.15,y*.87]],[.034,.068,.091])}const l=[[1,.75,.095],[.28,.74,.98],[.95,.55,.34],[1,.88,.47],[.28,.88,.78],[.31,.69,1]];for(let s=0;s<a.length;s++){const[o,r,c]=a[s];for(let h=0;h<c;h++){const d=(h%5-2)*.44+(t()-.5)*.27,u=(Math.floor(h/5)-1.5)*.37+(t()-.5)*.32;n([o+d,0,r+u],.68+t()*.63,ge(l[s],.88+.14*t()),s)}}return e.geometry()}function ea(){const t=new Float32Array(36864),a=Me(17704),n=[];for(let s=0;s<33;s++){const o=2+Math.floor(a()*(s<10?8:s<23?18:31)),r=(a()-.5)*.92+(s%4===0?1.37:.49),c=Math.round(o*Math.cos(r)),h=Math.round(o*Math.sin(r));n.push([c,h,a()*q,(.62+a()*.44)/Math.pow(o,1.54)])}for(let s=0;s<192;s++)for(let o=0;o<192;o++){let r=0;const c=o*q/192,h=s*q/192;for(const[d,u,i,f]of n)r+=f*Math.sin(d*c+u*h+i);t[s*192+o]=r}const l=new Uint8Array(192*192*4);for(let s=0;s<192;s++)for(let o=0;o<192;o++){const r=(s*192+o)*4,c=(t[s*192+(o+1)%192]-t[s*192+(o+192-1)%192])*192/19,h=(t[(s+1)%192*192+o]-t[(s+192-1)%192*192+o])*192/19;l[r]=128+Math.round(124*Math.tanh(c*.46)),l[r+1]=128+Math.round(124*Math.tanh(h*.46)),l[r+2]=Math.round(128+121*Math.tanh(t[s*192+o]*2.4)),l[r+3]=255}return new Jt({width:192,height:192,data:l,wrap:"repeat",filter:"linear",mipmap:!0,anisotropy:4})}const So=`
float marineHash(vec2 p){
 p=fract(p*vec2(.1031,.1197)); p+=dot(p,p.yx+21.31); return fract(p.x*p.y);
}
float waterNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(marineHash(cell),marineHash(cell+vec2(1.,0.)),f.x),mix(marineHash(cell+vec2(0.,1.)),marineHash(cell+vec2(1.)),f.x),f.y);
}
`,to=`
vec3 refractedPoint(vec3 p,float clock){
 float submerged=clamp(-p.y,0.,2.);
 p.x+=submerged*(.014*sin(4.*p.x+2.2*p.z+clock*1.8)+.012*sin(2.7*p.z-clock*1.24));
 p.z+=submerged*(.018*sin(3.4*p.z-1.5*p.x+clock*1.73)+.011*cos(2.4*p.x+clock));
 return p;
}
`,Nt=`
float marineFloor(vec2 p){
 float shore=min((length(p/vec2(6.,4.)+vec2(0.,1.75))-1.)*2.4,(length((p-vec2(-10.,6.))/vec2(2.7,2.1))-1.)*1.68);
 vec2 r=p-vec2(6.5,5.1);
 float lagoon=exp(-dot(r*r,vec2(1./53.,1./32.)));
 float depth=1.95+.038*length(p)+.41*sin(.41*p.x+.23*p.y)+.22*sin(.67*p.y-.14*p.x)-1.1*lagoon;
 return -min(max(.18,shore+.36),depth)-min(8.,max(0.,length(p)-23.)*.13);
}
`,ta=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${Nt}${to}
void main(){
 vec3 p=refractedPoint(position,marine.x);
 worldP=p;tint=vec3(.71,.74,.53);species=-1.;
 nor=normalize(vec3(marineFloor(p.xz-vec2(.04,0.))-marineFloor(p.xz+vec2(.04,0.)),.08,marineFloor(p.xz-vec2(0.,.04))-marineFloor(p.xz+vec2(0.,.04))));
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`,oa=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${Nt}${to}
void main(){
 vec3 p=position;
 if(spec.x>1.5){
  float top=clamp((p.y-marineFloor(p.xz))*.9,0.,.55);
  p.x+=.058*top*sin(p.z*2.+marine.x*1.45);p.z+=.027*top*sin(p.x*5.+marine.x*1.8);
 }
 p=refractedPoint(p,marine.x);worldP=p;nor=normal;tint=paint;species=spec.x;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
}`,na=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 worldP,nor,tint;out float species;
${Nt}${to}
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
}`,Lo=`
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
`,Ht=`
in vec3 worldP,nor,tint;in float species;out vec4 pixel;uniform vec4 marine;uniform vec3 cameraPosition;uniform sampler2D reefShadow;uniform vec4 vessel;
${Lo}
${So}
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
}`,oo=`
float swell(vec2 q,float t,float storm){
 float a=sin(.92*q.x+.59*q.y-t*1.2);
 float b=sin(-1.28*q.x+1.64*q.y+t*1.55+.44*a);
 float c=sin(2.4*q.x+1.09*q.y-t*1.87+.62*b);
 return (.032+.071*storm)*a+(.022+.052*storm)*b+(.012+.029*storm)*c;
}
`,aa=`
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 marine;
out vec3 surfaceP;
${oo}
void main(){vec3 p=position;p.y=.025+swell(p.xz,marine.x,marine.z);surfaceP=p;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,sa=`
in vec3 surfaceP;out vec4 pixel;uniform vec3 cameraPosition;
uniform sampler2D spectrum;uniform vec4 marine, vessel, trail0, trail1, trail2, trail3, trail4, trail5;
${oo}${Nt}${So}${Lo}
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
}`;function ia(){const e=new U,t=[],{reef:a,shadows:n}=Jn(),l={value:[0,0,0,0]},s={value:[4.2,2.9,0,0]},o=ea(),r={marine:l,vessel:s,spectrum:{value:o}},c=Array.from({length:6},(i,f)=>{const p={value:[0,0,0,0]};return r["trail"+f]=p,p});function h(i,f,p,m,v,M=!1){const y=le({vertex:p,fragment:m,uniforms:v,cull:"none",...M?{blend:"alpha",depthWrite:!1}:{}}),x=new U(f,y);x.name=i,x.cull=!1,M&&(x.order=7),e.add(x),t.push(f)}const d={marine:l,vessel:s,reefShadow:{value:n}};h("Sand bars with moving caustics",ko(118,!0),ta,Ht,d),h("Gorgonians, tube sponges and living reef",a,oa,Ht,d),h("Lagoon wrasses and butterflyfish",Qn(),na,Ht,d),h("Refracting tide, shorebreak and propeller wake",ko(192),aa,sa,r,!0);function u(i){l.value[0]=i.time??0,l.value[1]=i.sun??0,l.value[2]=i.weather??0;const f=i.x??4.2,p=i.z??2.9,m=i.heading??0,v=i.speed??0;s.value[0]=f,s.value[1]=p,s.value[2]=m,s.value[3]=v;const M=i.wake??[],y=M.length;for(let x=0;x<c.length;x++){const g=y-1-Math.round(x*(y-1)/(c.length-1)),z=M[g],b=c[x].value;z?(b[0]=z.x,b[1]=z.z,b[2]=Math.max(0,z.age??x*.54),b[3]=Math.min(1,Math.max(.32,Math.abs(v)*.58))):(b[0]=f,b[1]=p,b[2]=0,b[3]=0)}}return{root:e,update:u,dispose(){for(const i of t)i.dispose();n.dispose(),o.dispose()}}}const Te=[[0,-7,6,4],[-10,6,2.7,2.1]],Mt=e=>1+.04*Math.sin(3*e+.4)+.025*Math.cos(5*e-1),zt=(e,t,a)=>{const n=Math.min(1,Math.max(0,(a-e)/(t-e)));return n*n*(3-2*n)};function Ao(e,t,a){return(a?.32:.47)*(1-zt(.56,1.02,e))-.005-Math.max(0,e-1)*(3.65+2.1*Math.max(0,e-1))+Math.pow(Math.max(0,1-e),2)*(.048*Math.sin(3*t)+.036*Math.cos(t*2))+.028*Math.sin(e*23+t*2)*zt(.23,.64,e)*(1-zt(.72,1,e))}function se(e,t,a=Te[0]){const n=(e-a[0])/a[2],l=(t-a[1])/a[3],s=Math.atan2(l,n);return Ao(Math.hypot(n,l)/Mt(s),s,a===Te[1])}const ra=[[.065,.197,.019],[.091,.277,.028],[.043,.152,.024],[.133,.31,.032],[.058,.243,.032]];function ca(e,t,a,n,l,s,o,r,c){const h=[Math.cos(a),0,Math.sin(a)],d=[-h[2],0,h[0]],u=.1*Math.sin(c),i=m=>P(P(t,L(h,n*m)),[d[0]*u*n*m*m,n*(l*Math.sin(m*1.65)-s*m*m),d[2]*u*n*m*m]),f=m=>o*(.1+.9*Math.pow(Math.sin(Math.PI*(.03+.96*m)),.73));for(const m of[-1,1])for(let v=0;v<16;v++){const M=v/16,y=(v+1)/16,x=g=>P(P(i(g),L(d,m*f(g)*.68)),[0,-f(g)*.19,0]);e.face([i(M),x(M),x(y),i(y)],L(r,m>0?.98:.78),6,M,null,[d[0]*m*.28,.93,d[2]*m*.28])}const p=Array.from({length:13},(m,v)=>i(v/12));$(e,p,p.map((m,v)=>.038*(1-v/13)+.005),Q(r,[.51,.46,.1],.53),6,5);for(const m of[-1,1])for(let v=0;v<13;v++){const M=(v+.12)/13,y=i(M),x=i(Math.min(1,M+.077)),g=i(M+.038),z=o*(.12+.9*Math.pow(Math.sin(Math.PI*(.08+.89*M)),.65))*(.93+.11*Math.sin(c+3*v+m)),b=P(P(g,L(d,z*m)),P(L(h,n*(.065+.076*M)),[0,-z*(.51+.36*M),0])),N=P(g,L(d,z*.48*m));N[1]-=.108*z;const A=L(r,.78+.18*Math.sin(v*1.8+c)+.13*(m>0)),E=[m*d[0]*.22,.9,m*d[2]*.22];e.face([y,x,N],L(A,1.14),6,M,null,E),e.face([y,N,b],A,6,M,null,E),e.face([N,x,b],L(A,.9),6,M,null,E)}}function la(e,t,a,n,l,s,o){const r=Me(s),c=se(t,a,o),h=[Math.cos(l),0,Math.sin(l)],d=[t,c-.025,a],u=m=>P(P(d,L(h,n*(.25*m*m-.095*Math.sin(m*Math.PI)))),[0,m*n,0]),i=Math.round(n*7);for(let m=0;m<i;m++){const v=m/i,M=(m+1)/i,y=n*(.029+.02*(1-v)+.021*Math.pow(1-v,8)),x=[u(v),u(v+.014),u(M)];$(e,x,[y*1.05,y*1.12,y*.94],Q([.27,.13,.046],[.48,.29,.105],.22+.56*r()),2,11)}const f=u(1),p=r()*q;for(let m=0;m<11;m++){const v=n*(.47+.22*r()),M=p+m*2.4,y=.6+.42*r(),x=.63+.52*r();ca(e,f,M,v,y,x,n*(.087+.023*r()),ra[m%5],r()*8)}for(let m=0;m<4;m++){const v=m*2.4+p;F(e,P(f,[.115*Math.cos(v),-.075-m*.034,.115*Math.sin(v)]),[.077,.11,.078],[.32,.2,.055],0)}}function da(e,t,a,n,l,s){const o=se(t,a,s);for(let r=0;r<9;r++){const c=r*2.4+l(),h=n*(.45+l()*.5),d=n*.12,u=[Math.cos(c),0,Math.sin(c)],i=[t,o,a],f=P(i,[u[0]*h*.44,h*.58,u[2]*h*.44]),p=P(i,[u[0]*h,h*(.46+l()*.51),u[2]*h]),m=[-u[2]*d,.012,u[0]*d],v=Q([.054,.18,.055],[.22,.4,.084],l());e.face([i,P(f,m),p,f],v,6,1,null,[.2,.91,.1]),e.face([f,p,P(f,L(m,-1)),i],L(v,.72),6,1,null,[-.2,.91,-.1])}}function ha(e){const t=Me(411282);for(const[a,n]of Te.entries()){const[l,s,o,r]=n,c=[],h=100;for(let d=0;d<=30;d++){const u=d<=22?d/22*1.04:1.04+(d-22)*.084,i=[];for(let f=0;f<h;f++){const p=f*q/h,m=Mt(p),v=l+Math.cos(p)*o*u*m,M=s+Math.sin(p)*r*u*m,y=Ao(u,p,a),x=(se(v+.03,M,n)-se(v-.03,M,n))/.06,g=(se(v,M+.03,n)-se(v,M-.03,n))/.06,z=Q([.57,.344,.145],[.77,.538,.26],.49+.25*Math.sin(v*1.4+M)+.14*Math.cos(v-M*2)),b=Q(z,[.46,.34,.18],zt(.87,1.09,u)*.7);i.push(e.vertex([v,y,M],[-x,1,-g],b,1,1))}if(d)for(let f=0;f<h;f++){let p=(f+1)%h,m=c[d-1];e.index.push(m[f],i[p],i[f],m[f],m[p],i[p])}c.push(i)}for(let d=0;d<(a?30:78);d++){const u=t()*q,i=.75+.245*t(),f=l+o*Math.cos(u)*i*Mt(u),p=s+r*Math.sin(u)*i*Mt(u),m=.028+.08*t();F(e,[f,se(f,p,n)+.006,p],[m,m*.32,m*(.6+.4*t())],Q([.7,.58,.38],[.4,.33,.23],t()),0,t()*q)}}for(const[a,n,l,s,o,r]of[[-4.15,-5.9,3.53,2.31,144,0],[-.68,-9.35,3.48,1.41,601,0],[3.96,-7.75,3.04,-.75,6648,0],[-11.05,5.68,2.2,2.6,771,1]])la(e,a,n,l,s,o,Te[r]);for(const[a,n,l,s]of[[-4.1,-6.1,.54,0],[-4.55,-5.7,.34,0],[-4.42,-7.95,.63,0],[-2.8,-8.6,.44,0],[2.85,-8.9,.61,0],[3.68,-7.85,.53,0],[3.95,-6,.31,0],[-.48,-9.43,.56,0],[-11.38,5.7,.34,1],[-11.42,5.28,.26,1]])da(e,a,n,l,t,Te[s]);for(const[a,n,l,s,o]of[[-3.26,-8.95,.65,.72,0],[-4,-8.08,.56,.44,0],[3.13,-9.42,.69,.62,0],[-11.96,6.63,.44,.71,1],[-11.67,6.87,.52,.35,1],[-10.4,4.46,.56,1.08,1],[-10.79,4.51,.32,.55,1],[-8.19,6.9,.22,.44,1]]){const r=Q([.28,.32,.3],[.43,.42,.36],t());Ut(e,[a,se(a,n,Te[o])-.05,n],l,s,l*.7,0,r,0,t)}}function fa(e){const a=new Uint8Array(1048576),n=e.pos,l=e.index,s=new Float32Array(n.length/3),o=new Float32Array(s.length);for(const[r,c,h]of[[0,.61,.46],[1,1.1,.52]]){for(let d=0;d<s.length;d++){const u=n[d*3+1];s[d]=(n[d*3]+c*u+14)*512/23-.5,o[d]=(n[d*3+2]+h*u+12)*512/22-.5}for(let d=0;d<l.length;d+=3){const u=l[d],i=l[d+1],f=l[d+2];if(e.p[u*4]===1)continue;const p=s[u],m=o[u],v=s[i]-p,M=o[i]-m,y=s[f]-p,x=o[f]-m,g=v*x-M*y;if(Math.abs(g)<1e-4)continue;const z=Math.max(0,Math.ceil(Math.min(p,s[i],s[f]))),b=Math.min(511,Math.floor(Math.max(p,s[i],s[f]))),N=Math.max(0,Math.ceil(Math.min(m,o[i],o[f]))),A=Math.min(511,Math.floor(Math.max(m,o[i],o[f]))),E=n[u*3+1],C=n[i*3+1]-E,T=n[f*3+1]-E;for(let I=N;I<=A;I++)for(let V=z;V<=b;V++){const Y=V-p,te=I-m,ae=(Y*x-te*y)/g,de=(v*te-M*Y)/g;if(ae<0||de<0||ae+de>1)continue;const oe=Math.round(Math.max(0,E+ae*C+de*T)*40),he=(V+I*512)*4+r;oe>a[he]&&(a[he]=Math.min(255,oe))}}}return new Jt({width:512,height:512,data:a,filter:"linear"})}function j(e,t,a,n,l=0,s=0){const o=[],r=Math.cos(s),c=Math.sin(s);for(const h of[-1,1])for(const d of[-1,1])for(const u of[-1,1]){const i=u*a[0]/2,f=d*a[2]/2;o.push([t[0]+i*r-f*c,t[1]+h*a[1]/2,t[2]+i*c+f*r])}for(const h of[[1,5,7,3],[0,2,6,4],[4,6,7,5],[2,0,1,3],[2,3,7,6],[1,0,4,5]])e.face(h.map(d=>o[d]),n,l,1)}const ze=[.91,.76,.48],ie=[.95,.9,.73],Ve=[.68,.058,.027],ve=[.06,.068,.066],tt=[.62,.38,.105],bo=[.058,.29,.239],kt=[-2.24,4.69,-7.95];function O(e,t,a,n,l,s=0,o=8){$(e,[t,a],[n,n],l,s,o)}function X(e,t,a,n,l,s,o,r=0,c=32){D(e,[t,n,a],[[s[0][0],.001,.001],...s.map(([h,d])=>[h,l*d,l*d]),[s.at(-1)[0],.001,.001]],o,r,0,c)}function be(e,t,a,n,l,s=0,o=28){const r=Array.from({length:o+1},(c,h)=>P(t,[Math.cos(q*h/o)*a,0,Math.sin(q*h/o)*a]));$(e,r,r.map(()=>n),l,s,7)}function bt(e,t,a,n,l,s,o=0){const r=Array.from({length:13},(c,h)=>{const d=h/12;return[t[0]+d*(a[0]-t[0]),t[1]+d*(a[1]-t[1])-4*n*d*(1-d),t[2]+d*(a[2]-t[2])]});return $(e,r,r.map(()=>l),s,o,6),r}function ua(e){const[t,,a]=kt,n=o=>.86-(o-.45)*.09;X(e,t,a,.32,1.08,[[0,.97],[.13,1],[.27,.94],[.29,.92]],[.51,.47,.35]),X(e,t,a,.55,1.02,[[0,.98],[.07,1],[.18,.91],[.2,.87]],ie);const l=[[.73,1.4,ze],[1.4,2.1,Ve],[2.1,2.83,ie],[2.83,3.55,Ve],[3.55,3.88,ie]];for(const[o,r,c]of l)D(e,[t,0,a],[[o,n(o),n(o)],[r,n(r),n(r)]],c,3,0,48);for(const[o,r]of[.78,1.09,1.4,1.75,2.1,2.46,2.83,3.19,3.55,3.86].entries()){const c=o===0||o===1||o===4||o===5||o===8||o===9?ze:Ve,h=n(r);D(e,[t,0,a],[[r-.011,h*.998,h*.998],[r,h*1.009,h*1.009],[r+.013,h,h]],L(c,.81),3,0,48)}j(e,[t,.6,a+.86],[.79,.14,.68],[.53,.48,.34]),j(e,[t,.72,a+.86],[.67,.12,.47],ze),j(e,[t,1.03,a+.79],[.48,.64,.09],[.32,.19,.069],2);const s=.245;for(let o=0;o<11;o++){const r=o*Math.PI/11,c=(o+1)*Math.PI/11,h=(d,u,i)=>[t+Math.cos(d)*u,1.35+Math.sin(d)*u,a+i];e.face([h(r,s,.831),h(r,.32,.831),h(c,.32,.831),h(c,s,.831)],o%3?ze:ie,3,1,null,[0,0,1]),e.face([[t,1.344,a+.822],h(r,s,.822),h(c,s,.822)],[.32,.19,.069],2,1,null,[0,0,1])}for(const o of[-1,1])j(e,[t+.29*o,1.065,a+.79],[.09,.62,.11],ze);for(const o of[.91,1.23])j(e,[t,o,a+.85],[.35,.038,.033],ve,4);F(e,[t+.16,1.09,a+.868],[.035,.04,.025],tt,4);for(const[o,r]of[[1.72,.2],[2.5,1.29],[3.23,.58]]){const c=Math.cos(r),h=Math.sin(r),d=n(o),u=-r,i=f=>[t+c*(d+f),o,a+h*(d+f)];j(e,i(.006),[.085,.39,.25],ze,0,u),j(e,i(.049),[.027,.29,.17],[.098,.28,.24],5,u),j(e,i(.068),[.014,.021,.18],ve,0,u)}X(e,t,a,3.85,.8,[[0,.73],[.11,.82],[.19,.99],[.26,1],[.3,.95]],ie),X(e,t,a,4.08,.81,[[0,.99],[.045,1],[.075,.94]],[.28,.14,.075],4);for(let o=0;o<18;o++){const r=q*o/18,c=.745,h=t+Math.cos(r)*c,d=a+Math.sin(r)*c;O(e,[h,4.14,d],[h,4.48,d],.019,ve,4,6)}for(const o of[4.27,4.47])be(e,[t,o,a],.746,.019,ve,4);X(e,t,a,4.13,.56,[[0,1],[.06,.99],[.11,.93]],[.31,.151,.053],4);for(let o=0;o<8;o++){const r=q*o/8+.1,c=t+.5*Math.cos(r),h=a+.5*Math.sin(r);O(e,[c,4.22,h],[c,5.05,h],.037,ve,4)}for(const o of[4.26,4.46,4.93,5.02])be(e,[t,o,a],.495,o===4.46?.013:.027,ve,4,8);X(e,t,a,4.29,.22,[[0,.94],[.065,1],[.115,.65]],tt,4),F(e,kt,[.202,.298,.202],[1,.64,.23],8);for(let o=0;o<7;o++){const r=(o-3)*.066,c=.21*Math.sqrt(1-(r/.34)**2);be(e,[t,kt[1]+r,a],c,.017,[.98,.77,.37],8,22)}X(e,t,a,5,.67,[[0,.95],[.045,1],[.09,.92],[.17,.74],[.3,.37],[.35,.2],[.39,.1]],Ve,4,24),be(e,[t,5.049,a],.652,.023,[.32,.087,.035],4),O(e,[t,5.36,a],[t,5.7,a],.026,ve,4),F(e,[t,5.51,a],[.078,.083,.078],tt,4),O(e,[t-.22,5.64,a],[t+.23,5.64,a],.019,ve,4),e.face([[t+.08,5.66,a],[t+.24,5.75,a],[t+.24,5.66,a]],tt,4,1,null,[0,0,1])}function pa(e){const t=Me(72092),a=1.66,n=-7.05,l=1.3,s=.93,o=1.98,r=[.58,.34,.15],c=[.46,.24,.08],h=[.78,.59,.31],d=[.17,.49,.38],u=[.73,.092,.044];j(e,[a,.57,n],[2.85,.26,2.07],[.46,.44,.33]),j(e,[a,1.28,n],[l*2,1.45,s*2],h,2);for(let g=0;g<11;g++){const z=.66+.119*g,b=L(h,.9+.1*t());for(const N of[-1,1])j(e,[a,z,n+N*.936],[2.62,.026,.026],b,2),j(e,[a+N*1.306,z,n],[.026,.026,1.86],b,2)}for(const g of[-1,1])for(const z of[-1,1])j(e,[a+g*l,1.29,n+z*s],[.082,1.47,.082],ie,2);for(const g of[-1,1]){const z=a+g*l;e.face([[z,1.97,n-s],[z,1.97,n+s],[z,2.83,n]],h,2,1,null,[g,0,0])}const i=1.105,f=1.5,p=2.87,m=(g,z,b,N=0)=>[a+g,p-(p-o)*b/i+N,n+z*b];for(const g of[-1,1]){const z=[0,.8,.64*g];e.face([m(-f,g,0),m(f,g,0),m(f,g,i),m(-f,g,i)],[.31,.077,.034],0,1,null,z),j(e,[a,o-.045,n+i*g],[3.06,.136,.11],c,2);for(let b=0;b<5;b++){const N=.219*b,A=b%2?-1:0,E=.223;for(let C=A;C<14;C++){let T=Math.max(-f,-f+(C+(b%2?.5:0))*E),I=Math.min(f,-f+(C+1+(b%2?.5:0))*E);if(I-T<.038)continue;const V=.008,Y=T+V,te=I-V,ae=Math.min(i+.025,N+.251+.015*t());let de=Q([.35,.041,.023],[.78,.145,.057],.22+.76*t()),oe=null;for(let he=0;he<6;he++){const st=he/5,pe=Y+(te-Y)*st,Ne=.054*Math.sin(Math.PI*st)+.019,Ee=[m(pe,g,N,Ne),m(pe,g,ae,Ne+.014),m(pe,g,ae,Ne-.017)];oe&&(e.face([oe[0],Ee[0],Ee[1],oe[1]],L(de,.85+.19*Math.sin(Math.PI*(he-.5)/5)),0,1,null,[.48*Math.cos(Math.PI*(he-.5)/5),.78,.57*g]),e.face([oe[1],Ee[1],Ee[2],oe[2]],L(de,.64),0,1,null,[0,-.12,g])),oe=Ee}}}for(const b of[-f,f])O(e,m(b,g,0),m(b,g,i,.012),.045,r,2)}for(let g=0;g<13;g++){const z=a-1.52+g*.239;O(e,[z,p+.047,n],[z+.23,p+.047,n],.091,Q([.46,.074,.032],u,t()),0,12)}const v=a+.63,M=n-.26;j(e,[v,2.99,M],[.31,.78,.32],[.36,.176,.094],3);for(let g=0;g<5;g++){const z=2.64+g*.147;j(e,[v,z,M],[.328,.017,.337],ze),j(e,[v+(g%2?.07:-.07),z+.079,M+.16],[.017,.14,.014],ze)}j(e,[v,3.4,M],[.41,.12,.41],Ve,3),j(e,[v,3.462,M],[.255,.008,.255],ve);const y=(g,z,b,N=!1)=>{const A=(C,T,I)=>N?[g+I,z+T,b+C]:[g+C,z+T,b+I],E=(C,T,I,V,Y,te,ae,de=0)=>j(e,A(C,T,I),N?[te,Y,V]:[V,Y,te],ae,de);E(0,0,0,.83,.79,.07,c,2),E(0,0,.046,.68,.63,.05,d,5);for(const C of[-.32,0,.32])E(C,0,.081,.029,.65,.025,ie);for(const C of[-.308,0,.308])E(0,C,.082,.69,.029,.027,ie);for(const C of[-1,1]){E(C*.55,0,.017,.223,.72,.093,bo,2);for(let T=0;T<7;T++)E(C*.55,-.26+.085*T,.078,.168,.042,.035,[.099,.39,.31],2)}E(0,-.389,.039,.9,.073,.18,ie)},x=n+s+.01;y(a-.56,1.39,x),y(a+l+.009,1.38,n+.07,!0),j(e,[a+.68,1.07,x+.016],[.72,1.16,.08],c,2),j(e,[a+.68,1.07,x+.078],[.59,1.055,.041],bo,2);for(let g=0;g<4;g++)j(e,[a+.49+g*.123,1.07,x+.102],[.02,1.02,.009],[.071,.325,.253],2);j(e,[a+.68,1.31,x+.105],[.33,.34,.023],d,5),j(e,[a+.68,1.31,x+.121],[.027,.344,.02],ie),F(e,[a+.903,1.03,x+.139],[.034,.04,.028],tt,4),j(e,[a+.67,.573,x+.22],[.9,.16,.42],[.54,.42,.25]);for(let g=0;g<11;g++){const z=a-1.35+g*.246,b=z+.245,N=g%2===0?Ve:ie,A=E=>1.958-.236*E-.04*Math.sin(Math.PI*E);for(let E=0;E<4;E++){const C=E/4,T=(E+1)/4;e.face([[z,A(C),x+.72*C],[b,A(C),x+.72*C],[b,A(T),x+.72*T],[z,A(T),x+.72*T]],N,7,1,null,[0,.96,.26])}for(let E=0;E<5;E++){const C=E/5,T=(E+1)/5,I=V=>[z+(b-z)*V,1.654-.073*Math.sin(Math.PI*V),x+.72];e.face([[I(C)[0],A(1),x+.72],[I(T)[0],A(1),x+.72],I(T),I(C)],L(N,.88),7,1,null,[0,0,1])}}for(const g of[-1,1])O(e,[a+1.33*g,.46,x+.7],[a+1.33*g,1.754,x+.7],.027,c,2)}function ma(e){ua(e),pa(e)}const ye=[.46,.255,.104],Oe=[.251,.145,.074],Le=[.58,.37,.13],De=[.077,.088,.083],ot=[.54,.4,.2],Xt=[.93,.85,.63],Fo=[.77,.062,.036],Io=[[.12,1.88,1.07],[1.87,1.81,-2.01],[.12,1.78,-4.13]];function va(e,t,a,n){X(e,t,a,-.49,.108,[[0,.83],[.52,1],[.85+.47,1],[.85+.49,.93]],Oe,2,12),be(e,[t,.68,a],.11,.015,[.3,.28,.22],4,12),X(e,t,a,.785,.126,[[0,.97],[.042,1],[.061,.93]],ye,2,12)}function xa(e,[t,a,n]){X(e,t,n,.54,.095,[[0,1],[.08,1],[.109,.7],[.14,.44]],De,4,12),O(e,[t,.65,n],[t,a-.3,n],.024,De,4),X(e,t,n,a-.38,.07,[[0,.8],[.045,1],[.07,.8]],Le,4),X(e,t,n,a-.32,.096,[[0,.7],[.034,.92],[.07,1],[.241,.86],[.26,.72]],[.94,.72,.3],8,8);for(let l=0;l<4;l++){const s=l*q/4+.4;O(e,[t+.089*Math.cos(s),a-.29,n+.089*Math.sin(s)],[t+.08*Math.cos(s),a-.07,n+.08*Math.sin(s)],.014,De,4)}X(e,t,n,a-.075,.134,[[0,.82],[.018,1],[.054,.75],[.092,.24]],De,4,8),F(e,[t,a+.025,n],[.03,.03,.03],Le,4)}function Vt(e,t,a,n,l,s=0,o=ye){const r=(h,d,u)=>[t+Math.cos(s)*h-Math.sin(s)*u,a+d,n+Math.sin(s)*h+Math.cos(s)*u],c=(h,d,u,i,f,p,m)=>j(e,r(h,d,u),[i,f,p],m,2,s);c(0,l*.48,0,l*.95,l*.91,l*.92,Oe);for(let h=0;h<4;h++)c(0,l*(.15+.215*h),0,l,.19*l,l,L(o,.8+.1*(h%3))),c(l*(-.36+.24*h),l*.962,0,l*.222,l*.085,l,L(o,.86+.06*(h%3)));for(const h of[-1,1])for(const d of[-1,1])c(h*.445*l,l*.48,d*.49*l,l*.1,l,.062*l,o);for(const h of[-1,1])O(e,r(-l*.44,l*.1,h*l*.52),r(l*.44,l*.87,h*l*.52),l*.043,o,2,4)}function ga(e,t,a,n){const l=Array.from({length:29},(s,o)=>[t,a+Math.sin(o*q/28)*.18,n+Math.cos(o*q/28)*.18]);$(e,l,l.map(()=>.067),[.046,.059,.059],0,9),bt(e,[t-.12,.62,n],[t,a+.16,n],.035,.016,ot)}function wa(e){const t=Me(63898),a=-4.91,n=1.33,l=[-4.73,-3.11,-1.4,.23,1.16];for(const s of[.3,1.7])j(e,[s,.382,(a+n)*.5],[.158,.216,n-a],Oe,2);for(let s=0;s<30;s++){const o=a+(s+.5)*(n-a)/30,r=Q([.35,.207,.101],[.69,.47,.235],.17+.7*t());j(e,[1+.013*(t()-.5),.49+.01*t(),o],[1.79+.043*t(),.11,(n-a)/30-.013],r,2,(t()-.5)*.012);for(const c of[.26,1.74])X(e,c,o,.551,.021,[[0,.95],[.006,1]],[.14,.13,.09],4,6)}for(const s of[.13,1.87])for(const o of l)va(e,s,o);for(const s of l)j(e,[1,.31,s],[2,.175,.136],Oe,2);for(const s of[.12,1.88])for(let o=1;o<l.length;o++){const r=l[o-1],c=l[o];O(e,[s,-.067,r],[s,.373,c],.044,Oe,2,6)}for(let s=1;s<l.length;s++){const o=l[s-1],r=l[s];for(const c of[.9,.735])bt(e,[.13,c,o],[.13,c,r],c===.9?.1:.064,.018,ot)}for(const s of[-3.17,-.8,.82])ga(e,1.962,.215,s);for(const s of[.39,1.59])X(e,s,1.14,.545,.108,[[0,1],[.033,.99],[.046,.67],[.133,.65],[.151,.89],[.196,.84]],De,4,12);for(let s=0;s<3;s++)be(e,[1.49,.572+.022*s,.68],.146-s*.008,.017,ot,2,22);bt(e,[1.63,.58,.68],[1.76,.57,.26],.015,.016,ot);for(const s of[-.5,-.14]){const o=[[1.66,.565,s],[1.83,.68,s],[2.02,.65,s],[2.055,.5,s],[2.06,-.31,s]];$(e,o,o.map(()=>.025),Le,4,8)}for(const s of[.39,.18,-.03,-.24])O(e,[2.06,s,-.5],[2.06,s,-.14],.022,Le,4);Vt(e,.53,.546,-3.6,.48,-.07),Vt(e,.51,1.019,-3.58,.35,.15,[.63,.28,.12]),Vt(e,1.36,.548,-4.32,.45,.05,[.5,.34,.125]);for(const s of Io)xa(e,s)}function ya(e,t,a){const n=se(t,a),l=n+1.6,s=1.05;O(e,[t,n-.03,a],[t,l+.05,a],.03,[.58,.32,.104],2);const o=[t,l,a],r=12,c=(h,d,u)=>[t+d*Math.cos(h),l+u,a+d*Math.sin(h)];for(let h=0;h<r;h++){const d=q*h/r,u=q*(h+1)/r,i=h%2===0?Fo:Xt;for(let f=0;f<5;f++){const p=f/5,m=(f+1)/5,v=d+(u-d)*p,M=d+(u-d)*m,y=g=>-.335+.028*Math.sin(g*Math.PI),x=g=>-.105+.018*Math.sin(g*Math.PI);e.face([o,c(v,s*.63,x(p)),c(M,s*.63,x(m))],i,7,1,null,[Math.cos((v+M)/2)*.28,.94,Math.sin((v+M)/2)*.28]),e.face([c(v,s*.63,x(p)),c(v,s,y(p)),c(M,s,y(m)),c(M,s*.63,x(m))],i,7,1,null,[Math.cos((v+M)/2)*.45,.85,Math.sin((v+M)/2)*.45]),e.face([c(v,s,y(p)),c(v,s,y(p)-.06-.06*Math.sin(Math.PI*p)),c(M,s,y(m)-.06-.06*Math.sin(Math.PI*m)),c(M,s,y(m))],L(i,.91),7,1,null,[Math.cos((v+M)/2),.1,Math.sin((v+M)/2)])}O(e,[t,l-.37,a],c(d,s*.74,-.218),.01,[.63,.47,.26],0,5)}F(e,[t,l+.04,a],[.067,.086,.067],Le,4);for(const[h,d,u]of[[.37,.22,.32],[-.42,.37,-.2]]){const i=(f,p,m)=>[t+h+f*Math.cos(u)-m*Math.sin(u),n+p,a+d+f*Math.sin(u)+m*Math.cos(u)];for(const f of[-1,1])O(e,i(f*.2,.035,.24),i(f*.2,.62,-.22),.021,ye,2),O(e,i(f*.2,.04,-.24),i(f*.2,.28,.22),.021,ye,2);for(let f=0;f<5;f++){const p=-.18+f*.072,m=f%2?[.081,.41,.33]:Xt;e.face([i(p,.28,.2),i(p+.071,.28,.2),i(p+.071,.2,-.01),i(p,.2,-.01)],m,7,1,null,[0,1,0]),e.face([i(p,.2,-.01),i(p+.071,.2,-.01),i(p+.071,.59,-.21),i(p,.59,-.21)],m,7,1,null,[0,.55,.78])}}}function Ma(e){const l=se(-9.24,6.26,Te[1])+.045,s=(d,u,i)=>[-9.24+Math.cos(-.71)*d-Math.sin(-.71)*i,l+u+.1*i,6.26+Math.sin(-.71)*d+Math.cos(-.71)*i],o=[[],[]],r=15,c=[.45,.208,.071],h=[.49,.27,.117];for(let d=0;d<=r;d++){const u=d/r,i=(u-.5)*2.12,f=.39*Math.pow(Math.sin(Math.PI*u),.68)+.018,p=.11*Math.pow(Math.abs(2*u-1),4);for(const[x,g]of[-1,1].entries())o[x].push(s(g*f,.385+p,i));if(!d)continue;const m=(d-1)/r,v=(m-.5)*2.12,M=.39*Math.pow(Math.sin(Math.PI*m),.68)+.018,y=.11*Math.pow(Math.abs(2*m-1),4);for(const x of[-1,1])for(let g=0;g<4;g++){const z=g/4,b=(g+1)/4,N=(C,T,I,V)=>s(x*T*(.26+.74*Math.sqrt(C)),.025+C*.36+V,I);e.face([N(z,M,v,y),N(b,M,v,y),N(b,f,i,p),N(z,f,i,p)],L(c,.72+.12*g),2,1,null,[x*Math.cos(-.71),.22,x*Math.sin(-.71)]);const A=N(b,M,v,y),E=N(b,f,i,p);O(e,A,E,.009,[.31,.153,.058],2,5)}}for(const d of o)$(e,d,d.map(()=>.031),[.71,.43,.192],2,8);for(const d of[-.4,.22,.62]){const u=.333*(1-d*d),i=s(-u,.295,d),f=s(u,.295,d);e.face([i,f,s(u,.295,d+.118),s(-u,.295,d+.118)],h,2,1,null,[0,1,0])}for(let d=0;d<5;d++){const u=(d-2)*.074,i=.66-.12*Math.abs(d-2);e.face([s(u-.029,.095,-i),s(u+.029,.095,-i),s(u+.029,.095,i),s(u-.029,.095,i)],L(h,.68+d*.06),2,1,null,[0,1,0])}O(e,s(-.21,.37,-.77),s(.18,.4,.48),.022,ye,2),e.face([s(.18,.4,.47),s(.26,.398,.52),s(.31,.399,.79),s(.23,.4,.81)],ye,2,1,null,[0,1,0])}function za(e){const t=[-.76,2.44,-4.78],a=[1.94,2.53,-3.41];for(const s of[t,a])O(e,[s[0],.34,s[2]],s,.026,ye,2),F(e,s,[.056,.058,.056],Le,4);const n=s=>[t[0]+(a[0]-t[0])*s,t[1]+(a[1]-t[1])*s-1.2*s*(1-s),t[2]+(a[2]-t[2])*s];bt(e,t,a,.3,.014,ot);const l=[Fo,[.92,.53,.077],[.065,.43,.42],Xt];for(let s=0;s<9;s++){const o=.055+s*.104,r=n(o),c=n(o+.062),h=n(o+.04);h[1]-=.212+s%3*.016,h[2]+=.038,e.face([r,h,c],l[s%4],7,1,null,[-.38,.12,.92])}}function ka(e){const t=(u,i)=>se(u,i);function a(u,i,f,p){const m=t(u,i);X(e,u,i,m,f,[[0,.76],[.05*p,.85],[.27*p,.97],[.55*p,1],[.84*p,.92],[p,.82]],ye,2,15);for(const v of[.13,.5,.87])be(e,[u,m+v*p,i],f*(v===.5?1.006:.91),.018,De,4,15);be(e,[u,m+p,i],f*.8,.015,Le,4,15)}a(3.27,-6.05,.238,.53),a(3.56,-6.29,.183,.4);const n=1.2,l=-5.51,s=t(n,l);for(const u of[-1,1])for(const i of[-1,1])j(e,[n+u*.41,s+.235,l+i*.2],[.056,.47,.057],Oe,2);j(e,[n,s+.47,l],[.99,.08,.49],ye,2);for(const u of[-1,1])j(e,[n,s+.59,l+u*.217],[.9,.155,.033],[.64,.2,.065],2);for(const u of[-1,1])j(e,[n+.438*u,s+.59,l],[.029,.155,.43],[.69,.27,.1],2);for(let u=0;u<5;u++){const i=n+(u-2)*.155,f=l+(u%2?.014:-.025),p=u%2?[.36,.53,.47]:[.56,.63,.53];F(e,[i,s+.625,f],[.057,.041,.135],p,4,.26);const m=s+.633;e.face([[i,m,f-.108],[i-.064,m,f-.187],[i+.078,m,f-.161]],p,4,1,null,[0,1,0])}const o=[-3.86,t(-3.86,-5.88),-5.88],r=1.24,c=(u,i,f)=>[o[0]+i+.14*u,o[1]+u*r,o[2]+f-.19*u],h=[0,.12,.3,.55,.76,.94,1],d=[.065,.17,.215,.222,.18,.079,.009];for(let u=0;u<h.length-1;u++)for(let i=0;i<6;i++){const f=h[u],p=h[u+1],m=i/6*2-1,v=(i+1)/6*2-1,M=i===2||i===3?[.94,.8,.44]:[.054,.46,.37],y=(x,g,z)=>c(x,z*g,.047*(1-z*z));e.face([y(f,d[u],m),y(f,d[u],v),y(p,d[u+1],v),y(p,d[u+1],m)],M,4,1,null,[.08,.1,1])}for(const[u,i,f,p]of[[2.37,-5.57,.35,.24],[2.13,-5.14,.32,.21],[1.81,-4.89,.29,.15]])F(e,[u,t(u,i)+.014,i],[f,.047,p],[.56,.46,.31],0,.33)}function ba(e){wa(e),ya(e,-2.77,-4.82),za(e),Ma(e),ka(e)}const Pa=`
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
}`,_a=`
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
}`,Na=`
in vec3 position;uniform vec3 cameraPosition;uniform vec4 harbour;
uniform mat4 projectionMatrix,viewMatrix;out vec2 beamUV;
void main(){
 float a=.54*harbour.x+.72;vec3 origin=vec3(-2.24,4.69,-7.95),aim=normalize(vec3(cos(a),-.045,sin(a)));
 vec3 center=origin+aim*(.20+position.x*12.);
 vec3 side=normalize(cross(aim,normalize(cameraPosition-center)));
 vec3 p=center+side*position.y*(.105+1.00*position.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);beamUV=position.xy;
}`,Ea=`
in vec2 beamUV;uniform vec4 harbour;out vec4 pixel;
void main(){
 float u=beamUV.x,v=abs(beamUV.y);
 float body=(1.-smoothstep(.02,1.,v))*(1.-smoothstep(.0,1.,u));
 float strength=smoothstep(.25,.88,harbour.y)*(.65+.53*harbour.z);
 float density=.19+.30*exp(-u*5.)+.030*pow(sin(u*15.-harbour.x*.47),2.);
 pixel=vec4(vec3(1.14,.89,.47)*density*strength*body,0.);
}`,Ca=`
in vec3 position,source;in float size;uniform mat4 projectionMatrix,viewMatrix;out vec2 halo;
void main(){vec4 eye=viewMatrix*vec4(source,1.);eye.xy+=position.xy*size;eye.z+=.064;halo=position.xy;gl_Position=projectionMatrix*eye;}`,ja=`
in vec2 halo; uniform vec4 harbour;out vec4 pixel;
void main(){float r=dot(halo,halo);float light=(exp(-r*6.)*.14+exp(-r*27.)*.23)*(1.-smoothstep(.35,1.,r));pixel=vec4(vec3(1.23,.75,.31)*light*smoothstep(.26,.83,harbour.y),0.);}`;function qa(){const e=new U,t=new Se,a={value:[0,0,0,0]},n={harbour:a};ha(t),ma(t),ba(t);const l=fa(t);n.orchardShadow={value:l};const s=t.geometry(),o=new U(s,le({vertex:Pa,fragment:_a,uniforms:n,cull:"none"}));o.name="Beacon tower, tiled pilot house, coconut palms and timber landing",e.add(o);const r=new Be({attributes:{position:{size:3,data:[0,-1,0,1,-1,0,1,1,0,0,-1,0,1,1,0,0,1,0]}}}),c=new U(r,le({vertex:Na,fragment:Ea,uniforms:n,depthWrite:!1,blend:"add",cull:"none"}));c.name="Rotating Fresnel light",c.cull=!1,c.order=61;const h=[],d=[],u=[];for(const[p,m]of[[kt,.85],...Io.map(([v,M,y])=>[[v,M-.18,y],.42])])for(const[v,M]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])h.push(...p),d.push(v,M,0),u.push(m);const i=new Be({attributes:{position:{size:3,data:d},source:{size:3,data:h},size:{size:1,data:u}}}),f=new U(i,le({vertex:Ca,fragment:ja,uniforms:n,depthWrite:!1,blend:"add",cull:"none"}));return f.cull=!1,f.order=62,f.name="Harbour lantern halos",e.add(c,f),{root:e,update(p){a.value=[p.time,p.sun,p.weather,0],c.visible=p.sun>.25,f.visible=p.sun>.25},dispose(){s.dispose(),r.dispose(),i.dispose(),l.dispose()}}}const ee={enamel:0,wood:1,rubber:3,glass:4,rope:5,cloth:7},k={vermilion:[.69,.092,.05],oxblood:[.31,.042,.032],ivory:[.924,.775,.505],marigold:[.91,.41,.061],orange:[.84,.231,.025],gold:[.76,.533,.212],brass:[.56,.33,.094],cream:[.934,.836,.616],ink:[.052,.091,.094],dark:[.036,.049,.05],steel:[.272,.35,.339],tire:[.048,.056,.054],teak:[.43,.238,.1],vein:[.218,.111,.04],cord:[.512,.336,.167],glass:[.028,.348,.326],glow:[1.08,.823,.406]};function S(e,t,a,n,l=0,s=8){$(e,t,t.map(()=>a),n,l,s)}function ne(e,t,a,n,l,s,o=0,r=32,c=8){const[h,d,u]=a,i=_e(Bt(a,Math.abs(d)>.85?[1,0,0]:[0,1,0])),f=Bt(a,i),p=[];for(let m=0;m<r;m++){const v=q*m/r,M=P(L(i,Math.cos(v)),L(f,Math.sin(v))),y=[];for(let x=0;x<c;x++){const g=q*x/c,z=P(L(M,Math.cos(g)),L([h,d,u],Math.sin(g)));y.push(e.vertex(P(t,P(L(M,n),L(z,l))),z,s,o,1,m/r,x/c))}p.push(y)}for(let m=0;m<r;m++)for(let v=0;v<c;v++){const M=p[m],y=p[(m+1)%r],x=(v+1)%c;e.index.push(M[v],M[x],y[x],M[v],y[x],y[v])}}function Pt(e){return Math.pow(Math.max(0,1-e*e),e<0?.39:.7)*(1-.14*e)}function ce(e){return .07*e*e+.086*Math.max(0,e)**4}function He(e,t,a,n){const l=Math.cos(e);return[Math.sign(Math.sin(e))*Pt(l)*a,t+ce(l),l*n+Math.min(0,t)*(.36*Math.max(0,l)**3-.18*Math.max(0,-l)**2)]}function Ta(e,t,a,n,l=ee.enamel){const o=[];for(let r=0;r<2;r++){const c=r===0?t:a,h=[];for(let d=0;d<88;d++){const u=d*q/88,i=He(u,...c),f=yo(He(u+.001,...c),He(u-.001,...c)),p=yo(He(u,...a),He(u,...t)),m=_e(Bt(f,p));h.push(e.vertex(i,m,n,l,1,d/88,r))}o.push(h)}for(let r=0;r<88;r++){const c=(r+1)%88;e.index.push(o[0][r],o[0][c],o[1][c],o[0][r],o[1][c],o[1][r])}}function Sa(e){const t=k,a=[[[-.42,.115,1.06],t.oxblood],[[-.34,.357,1.23],t.oxblood],[[-.19,.491,1.36],t.vermilion],[[.069,.612,1.465],t.vermilion],[[.093,.62,1.472],t.cream],[[.113,.625,1.479],t.oxblood],[[.19,.647,1.495],t.vermilion],[[.222,.658,1.504],t.gold],[[.347,.674,1.51],t.ivory],[[.373,.684,1.518],t.marigold],[[.385,.699,1.526],t.orange],[[.425,.699,1.527],t.orange],[[.444,.684,1.518],t.marigold],[[.448,.646,1.484],t.marigold],[[.424,.632,1.466],t.brass],[[.332,.61,1.447],t.ivory]];for(let l=1;l<a.length;l++)Ta(e,a[l-1][0],a[l][0],a[l][1]);const n=l=>.5+.5*Math.cos(54.7*l);for(let l=0;l<64;l++){const s=-1+2*l/64,o=-1+2*(l+1)/64,r=[[-1,s],[-1,o],[1,o],[1,s]].map(([c,h])=>[c*.638*Pt(h),.353+ce(h),h*1.47]);if(e.face(r,Q(t.teak,[.526,.32,.15],.64*n(l)),ee.wood,1,null,[0,1,0]),l%2===0&&Math.abs(s)<.99){const c=.633*Pt(s);e.face([[-c,.354+ce(s),s*1.47],[-c,.354+ce(s),s*1.47+.003],[c,.354+ce(s),s*1.47+.003],[c,.354+ce(s),s*1.47]],t.vein,0,1,null,[0,1,0])}}}function La(e){const t=k;for(const s of[-1,1])for(const o of[-1.012,-.53,.67,.99]){const r=o/1.526,c=s*Pt(r)*.696,h=[c+s*.018,.165+ce(r),o],d=_e([s,.018,.55*r]),u=.116+(o>.8?.008:0);ne(e,h,d,u,.059,t.tire,ee.rubber);for(const i of[.043,.057])ne(e,P(h,L(d,i)),d,u+.017,.0065,[.063,.072,.067],3,32,6);ne(e,P(h,L(d,.032)),d,u-.043,.005,t.ink,3,24,5);for(const i of[-.042,.042]){const f=[[c-s*.049,.437+ce(r),o+i*1.8],[c+s*.031,.396+ce(r),o+i*1.37],[c+s*.066,.31+ce(r),o+i],[c+s*.039,.27+ce(r),o+i*.8]];S(e,f,.008,t.cord,ee.rope,6)}}const a=-1.02,n=1.02,l=160;for(let s=0;s<3;s++){const o=[];for(let r=0;r<=l;r++){const c=a+(n-a)*r/l,h=He(c,.345,.696,1.532),d=_e([Math.sin(c)*1.38,0,Math.cos(c)]),u=(c-a)*72+s*q/3;o.push(P(h,P(L(d,.014*Math.cos(u)),[0,.014*Math.sin(u),0])))}S(e,o,.023,Q(t.gold,t.cord,s*.19),ee.rope,6)}}const Aa={L:["100","100","100","100","111"],A:["010","101","111","101","101"],N:["101","111","111","111","101"],T:["111","010","010","010","010"],E:["111","100","110","100","111"],R:["110","101","110","101","101"]};function Fa(e){for(const t of[-1,1]){const a=t*.673,n=.28,l=.007;W(e,[a,n,l],[.012,.11,.62],k.brass,2),W(e,[t*.681,n,l],[.009,.09,.595],k.ink,0);const s="LANTERN",o=.0138,r=(s.length*4-1)*o;for(let c=0;c<s.length;c++){const h=Aa[s[c]];for(let d=0;d<5;d++)for(let u=0;u<3;u++)if(h[d][u]==="1"){const i=t*(r*.5-(c*4+u+.5)*o),f=n+(2-d)*o;e.face([[t*.688,f-o*.5,i-o*.5],[t*.688,f+o*.5,i-o*.5],[t*.688,f+o*.5,i+o*.5],[t*.688,f-o*.5,i+o*.5]],k.cream,0,1,null,[t,0,0])}}for(const c of[-.266,.266])W(e,[t*.688,n,c],[.004,.015,.015],k.gold,2)}}function Ia(e){Sa(e),La(e),Fa(e)}function no(e,t,a){const n=[];for(let l=0;l<4;l++){const s=[1,-1,-1,1][l]*(e*.5-a),o=[1,1,-1,-1][l]*(t*.5-a);for(let r=0;r<=5;r++){const c=(l+r/5)*q*.25;n.push([s+Math.cos(c)*a,o+Math.sin(c)*a])}}return n}function Zt(e,t,a){let n;for(const[s,o,r,c,h,d=0,u=0]of a){const i=no(o,r,c).map(([f,p])=>[f,s,t+p+u]);if(n)for(let f=0;f<i.length;f++){const p=(f+1)%i.length;e.face([n[f],i[f],i[p],n[p]],h,d,1)}n=i}const l=a.at(-1);e.face([...n].reverse(),l[4],l[5]??0,1,null,[0,1,0])}function Kt(e,t,a,n,l,s,o,r,c){let h;for(const[d,u,i,f,p,m=0]of r){const v=no(l+d,s+u,o+i).map(([y,x])=>P(t,P(L(a,y),P([0,x,0],L(n,f))))),M=v.map(y=>[y[0]*a[0]+y[2]*a[2],y[1]]);if(h)for(let y=0;y<v.length;y++){const x=(y+1)%v.length;e.face([h[y],v[y],v[x],h[x]],p,m,1)}(!c||m===ee.glass)&&(c||e).face(v,p,m,1,M,n),h=v}}const Ha=[.088,.126,.116],Va=[.78,.341,.055];function Dt(e,t,a,n,l,s,o){Kt(e,a,n,l,s,o,.071,[[.012,.012,.006,0,Va],[-.005,-.005,-.002,.012,k.gold,2],[-.029,-.029,-.008,.017,Ha],[-.041,-.041,-.014,.02,k.glass,ee.glass]],t)}function Da(e,t){Zt(e,.155,[[.352,.903,.996,.109,k.ink],[.387,.933,1.014,.119,k.ink],[.411,.923,1.004,.114,k.marigold],[.48,.919,1,.115,k.orange],[.528,.909,.993,.116,k.marigold],[1.078,.859,.96,.122,k.orange,9],[1.124,.861,.964,.118,k.marigold]]);for(const o of[-1,1]){for(const d of[.562,.584])S(e,[[o*.454,d,-.18],[o*.454,d,.501]],.0028,[.556,.261,.066],ee.wood,5);const r=[o,0,0],c=[0,0,-o];for(const d of[.001,.355])Dt(e,t,[o*.449,.817,d],c,r,.29,.377);Kt(e,[o*.443,.542,-.137],c,r,.186,.194,.012,[[0,0,0,.01,k.gold,2],[-.016,-.016,0,.014,k.brass]]);for(let d=.496;d<=.597;d+=.02)S(e,[[o*.461,d,-.202],[o*.461,d,-.071]],.005,k.dark,0,5);S(e,[[o*.44,.543,.343],[o*.466,.54,.343],[o*.466,.548,.41],[o*.44,.549,.41]],.008,k.brass,2);const h=[o*.468,1.08,.211];F(e,h,[.037,.023,.053],o>0?[.13,.82,.35]:[1.02,.029,.014],6),W(e,[o*.449,1.108,.211],[.082,.018,.12],k.ink,2)}for(const o of[-1,1])Dt(e,t,[o*.194,.815,.646],[1,0,0],[0,0,1],.343,.379);for(const o of[-1,1]){const r=.19*o;S(e,[[r-.096,.678,.669],[r+.036,.819,.67]],.0055,k.dark,2,5),S(e,[[r-.003,.776,.673],[r+.082,.869,.674]],.0055,k.ink,2,5)}Kt(e,[.121,.716,-.34],[1,0,0],[0,0,-1],.283,.543,.026,[[0,0,0,.003,k.dark],[-.028,-.02,-.008,.012,k.teak,1]]),Dt(e,null,[.118,.822,-.357],[1,0,0],[0,0,-1],.225,.235),S(e,[[.218,.694,-.354],[.218,.694,-.381],[.18,.695,-.381]],.008,k.gold,2);const n=[-.225,.808,-.349];F(e,n,[.107,.107,.02],k.glass,ee.glass),ne(e,P(n,[0,0,-.015]),[0,0,-1],.1,.017,k.brass,2,32,8),Zt(e,.155,[[1.099,.957,1.075,.148,k.dark],[1.124,1.069,1.194,.168,k.ink],[1.183,1.064,1.19,.168,k.dark],[1.202,1.039,1.17,.159,k.ink],[1.214,.986,1.121,.146,k.ink]]);const l=no(.973,1.095,.132),s=l.map(([o,r])=>[o,1.278,.155+r]);S(e,[...s,s[0]],.0098,k.cream,2,7);for(let o=0;o<l.length;o+=3){const[r,c]=l[o];S(e,[[r,1.208,.155+c],[r,1.279,.155+c]],.009,k.steel,2,6)}}function Oa(e){const t=[-.096,1.214,-.072];D(e,t,[[0,.166,.16],[.019,.172,.169],[.033,.149,.146],[.07,.139,.137],[.082,.128,.125]],k.ink,2),D(e,t,[[.08,.127,.124],[.112,.123,.119],[.537,.109,.109,0,-.046]],k.dark,2),D(e,t,[[.356,.118,.116,0,-.03],[.368,.12,.118,0,-.031],[.414,.115,.113,0,-.034],[.419,.112,.109,0,-.035]],k.marigold),D(e,t,[[.426,.115,.112,0,-.035],[.437,.115,.111,0,-.036]],k.cream),D(e,t,[[.504,.113,.11,0,-.044],[.526,.131,.124,0,-.044],[.597,.136,.13,0,-.052],[.614,.128,.124,0,-.054],[.615,.096,.093,0,-.054]],k.ink,2),D(e,t,[[.558,.094,.091,0,-.05],[.61,.096,.093,0,-.054]],k.dark),F(e,P(t,[0,.552,-.05]),[.096,.005,.092],[.011,.016,.014]);for(let o=0;o<8;o++){const r=o*q/8;F(e,[t[0]+.151*Math.cos(r),1.24,t[2]+.146*Math.sin(r)],[.009,.007,.009],k.brass,2)}S(e,[[.068,1.217,-.215],[.071,1.399,-.214],[.108,1.429,-.211],[.108,1.57,-.211]],.018,k.brass,2),D(e,[.108,1.53,-.211],[[0,.022,.022],[.024,.031,.031],[.078,.031,.031],[.093,.023,.023],[.097,.005,.005]],k.gold,2,0,14);const a=[.133,1.216,.296];$(e,[a,P(a,[0,.529,-.025]),P(a,[0,.712,-.04])],[.016,.011,.007],k.ivory,2),F(e,P(a,[0,.715,-.04]),[.019,.019,.019],k.gold,2),S(e,[[-.067,1.63,.276],[.32,1.634,.276]],.009,k.brass,2);for(const o of[-.39,.4])S(e,[[o,1.27,.528],[.132,1.806,.259]],.0038,k.cord,ee.rope,5);const n=[];for(let o=0;o<=18;o++){const r=o/18,c=[];for(let h=0;h<=6;h++){const d=h/6,u=.132-.094*r+.053*r*Math.sin(r*7),i=.258-.425*r,f=1.909-.036*r-(.141-.023*r)*d,m=Math.abs(d-.5)<.2?k.ivory:k.orange;c.push(e.vertex([u,f,i],[1,.08,.12],m,ee.cloth,r,d,0))}if(n.push(c),o)for(let h=1;h<c.length;h++)e.index.push(n[o-1][h-1],c[h-1],c[h],n[o-1][h-1],c[h],n[o-1][h])}const l=[0,1.263,.683];for(const o of[-.102,.102])S(e,[[o,1.218,.603],[o,1.299,.659]],.015,k.brass,2);$(e,[P(l,[0,.038,-.04]),P(l,[0,.046,.005]),P(l,[0,.05,.062])],[.052,.078,.079],k.cream,2,24);const s=P(l,[0,.05,.065]);F(e,s,[.07,.07,.011],k.glow,6),ne(e,s,[0,0,1],.074,.005,k.brass,2,24,5)}function $a(e){const t=[0,.41,-1.36];D(e,t,[[0,.114,.094],[.014,.126,.105],[.023,.113,.096],[.046,.067,.062],[.126,.063,.058],[.137,.092,.085],[.158,.093,.085],[.167,.077,.072],[.168,.002,.002]],k.ink,2,0,20),ne(e,P(t,[0,.067,0]),[0,1,0],.072,.012,k.cord,5,20,6);const a=.565,n=-.902;for(const s of[-.182,.182])W(e,[s,.463,n],[.092,.191,.207],k.ink,2),W(e,[s,.383,n],[.147,.015,.293],k.steel,2),ne(e,[s,a,n],[1,0,0],.099,.017,k.brass,2,24,6);$(e,[[-.199,a,n],[.198,a,n]],[.07,.07],k.brass,2,16);const l=Array.from({length:176},(s,o)=>{const r=o/175,c=r*q*10;return[-.145+.29*r,a+.085*Math.cos(c),n+.085*Math.sin(c)]});S(e,l,.016,k.cord,ee.rope,6),S(e,[[.206,a,n],[.248,a,n],[.248,a+.096,n+.024],[.303,a+.096,n+.024]],.012,k.gold,2),S(e,[[.143,a,n-.083],[.102,.482,-1.045],[.078,.435,-1.17],[.037,.477,-1.28]],.013,k.cord,5);for(const s of[-1,1]){const o=.382*s;W(e,[o,.4,-.935],[.081,.02,.16],k.steel,2),S(e,[[o,.408,-.935],[o,.46,-.935]],.022,k.dark,2),S(e,[[o,.465,-1.014],[o,.473,-.935],[o,.464,-.851]],.017,k.ink,2)}Zt(e,-.518,[[.354,.62,.247,.045,k.dark],[.384,.608,.239,.045,k.marigold],[.403,.606,.237,.044,k.teak,1]]);for(let s=0;s<8;s++)S(e,[[-.243+s*.07,.407,-.608],[-.243+s*.07,.407,-.433]],.005,k.vein,0,5)}function Ba(e){const t=[.18,.482,1.028];D(e,t,[[-.085,.074,.074],[-.076,.096,.096],[-.061,.068,.068],[.063,.06,.06],[.073,.095,.095],[.086,.091,.091],[.09,.006,.006]],k.ink,2,0,19);for(let o=0;o<4;o++)ne(e,P(t,[0,-.051+o*.027,0]),[0,1,0],.064,.015,k.cord,ee.rope,22,6);for(const o of[-1,1]){const r=[.315*o,.444,.963];S(e,[r,P(r,[0,.193,0])],.014,k.steel,2),S(e,[[o*.421,.56,.756],[o*.383,.671,.826],[o*.312,.645,.971],[o*.214,.62,1.138],[o*.105,.624,1.298]],.012,k.ivory,2,7),S(e,[[o*.111,.487,1.289],[o*.111,.624,1.289]],.013,k.steel,2,6)}const a=-.202,n=.493,l=.842;ne(e,[a,n,l],[0,.925,.38],.094,.033,[.885,.177,.073],0,36,9);for(let o=0;o<4;o++){const r=o*q/4+.36,c=.095,h=Array.from({length:5},(d,u)=>{const i=r+(u-2)*.068;return[a+c*Math.cos(i),n-c*.38*Math.sin(i),l+c*.925*Math.sin(i)]});S(e,h,.034,k.cream,0,9)}ne(e,P([0,.287,1.509],[0,.019,0]),[0,.018,1],.039,.01,k.brass,2,21,7),S(e,[[0,.299,1.52],[.012,.222,1.529],[.026,.058,1.47]],.013,k.ink,2),S(e,[[-.042,.238,1.526],[.075,.233,1.523]],.013,k.ink,2),S(e,[[-.117,.125,1.448],[-.074,.076,1.469],[.024,.053,1.473],[.105,.098,1.445],[.131,.151,1.432]],.013,k.ink,2)}function Ua(e,t){Da(e,t),Ra(e),Oa(e),$a(e),Ba(e)}function Ra(e){const a=[.28,.135,.055],n=[.079,.171,.182],l=[.685,.359,.179],s=[.85,.788,.553];W(e,[0,1.079,.153],[.838,.024,.909],[.279,.166,.079],10),W(e,[0,.49,.156],[.838,.02,.914],a,10),W(e,[.396,.605,.003],[.031,.23,.507],[.204,.142,.063],10),W(e,[.389,.704,-.002],[.045,.03,.523],k.gold,10),W(e,[.205,.58,-.155],[.308,.065,.178],n,10),W(e,[.205,.657,-.215],[.311,.147,.049],n,10),W(e,[.192,.871,-.292],[.278,.217,.019],a,10),W(e,[.192,.871,-.28],[.251,.194,.009],s,10),S(e,[[.091,.815,-.272],[.137,.841,-.272],[.152,.866,-.272],[.21,.854,-.272],[.227,.887,-.272],[.292,.91,-.272]],.004,[.175,.323,.269],10,5),ne(e,[-.18,.966,-.28],[0,0,1],.048,.007,k.gold,10,24,6),F(e,[-.18,.966,-.283],[.046,.046,.009],s,10),S(e,[[-.18,.99,-.27],[-.18,.966,-.269],[-.157,.962,-.269]],.0035,k.ink,10,5);const o=[.217,.85,.206];S(e,[P(o,[0,.128,0]),P(o,[0,.223,0])],.0055,k.brass,10,6),D(e,o,[[0,.037,.037],[.007,.043,.043],[.015,.031,.031]],k.brass,10,0,18),D(e,o,[[.011,.022,.022],[.032,.028,.028],[.06,.023,.023],[.081,.012,.012]],[1.41,.676,.168],6,0,18),D(e,o,[[.069,.013,.013],[.079,.066,.066],[.094,.073,.073],[.108,.031,.031],[.124,.015,.015],[.127,.001,.001]],n,10,0,20);const r=e.pos.length,c=-.209,h=.144;D(e,[c,.529,h],[[0,.052,.041],[.067,.077,.063],[.138,.1,.067],[.23,.103,.067,0,.005],[.246,.083,.063],[.274,.046,.042]],n,10,0,18);for(const p of[.64,.662,.684]){const m=.097+(p-.64)*.14;D(e,[c,p,h],[[0,m,.067],[.007,m,.068]],s,10,0,18)}const d=[c,.857,h+.013];F(e,d,[.076,.091,.069],l,10),F(e,P(d,[0,-.022,.045]),[.062,.058,.034],[.5,.387,.26],10);for(const p of[-1,1])F(e,P(d,[.073*p,-.001,0]),[.012,.025,.017],l,10),F(e,P(d,[p*.032,.01,.059]),[.008,.009,.008],k.dark,10),S(e,[P(d,[p*.02,.027,.06]),P(d,[p*.048,.029,.053])],.005,[.201,.13,.082],10,5);F(e,P(d,[0,-.004,.072]),[.022,.023,.02],l,10),D(e,d,[[.046,.069,.068],[.057,.083,.075],[.089,.084,.074,0,-.005],[.108,.063,.06,0,-.01],[.115,.008,.008]],s,10,0,20),D(e,d,[[.045,.077,.071],[.055,.079,.074]],n,10,0,20),F(e,P(d,[0,.047,.064]),[.069,.008,.039],k.ink,10),F(e,P(d,[0,.064,.073]),[.011,.012,.003],k.gold,10),D(e,[c,.784,h],[[0,.049,.041],[.013,.052,.044],[.026,.046,.04]],[.65,.07,.037],10,0,16);for(const p of[-1,1]){const m=[c+p*.068,.712,h+.167],v=[[c+p*.085,.75,h+.007],[c+p*.122,.68,h+.084],m];$(e,v,[.028,.026,.019],n,10,12),F(e,m,[.023,.019,.021],l,10)}for(let p=r+1;p<e.pos.length;p+=3)e.pos[p]-=.032;W(e,[.016,.539,.488],[.637,.092,.17],[.305,.171,.083],10);const u=[c,.703,.426],i=_e([0,.23,-.97]),f=.106;S(e,[[c,.576,.532],u],.016,k.brass,10),ne(e,u,i,f,.011,a,10,28,7);for(let p=0;p<6;p++){const m=q*p/6,v=P(u,[f*Math.cos(m),f*.974*Math.sin(m),f*.23*Math.sin(m)]);S(e,[u,v],.0055,k.brass,10,5)}F(e,u,[.019,.019,.015],k.gold,10),W(e,[.159,.608,.48],[.153,.033,.12],k.ink,10);for(let p=0;p<2;p++)F(e,[.121+p*.066,.628,.488],[.023,.008,.027],s,10);S(e,[[.259,.586,.495],[.278,.665,.477]],.007,k.brass,10),F(e,[.279,.665,.477],[.012,.013,.012],k.orange,10)}const Ho=`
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
}`,Wa=`
in vec3 hullP,worldP,surfNormal,basePaint;in float finish;
uniform vec4 uTug,uMotion;uniform vec3 cameraPosition;out vec4 pixel;
${oo}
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
}`;function Ga(e){return le({vertex:Ho,fragment:Wa,uniforms:e,cull:"none"})}const Xa=`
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
}`;function Za(e){return le({vertex:Ho,fragment:Xa,uniforms:e,cull:"none",blend:"alpha",depthWrite:!1})}const Ka=`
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
}`,Ya=`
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
}`;function Ja(e){const t=[],a=[],n=(o,r,c=[0,0,0])=>{for(const h of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])t.push(...c),a.push(o,r,...h)};for(let o=0;o<8;o++)n(0,o/8);for(let o=0;o<6;o++)n(1,o/6);n(2,0,[0,1.313,.759]),n(3,0,[-.47,1.08,.211]),n(4,0,[.47,1.08,.211]);const l=new Be({attributes:{position:{size:3,data:new Float32Array(t)},particle:{size:4,data:new Float32Array(a)}}}),s=new U(l,le({vertex:Ka,fragment:Ya,uniforms:e,cull:"none",blend:"alpha",depthWrite:!1}));return s.name="Stack exhaust, brass whistle steam and navigation lantern halos",s.cull=!1,s.order=14,s}function Qa(){const e=new U,t=new U,a=new Se,n=new Se;e.name="Little Lantern, working harbour tug",t.name="Floating hull";const l=new Float32Array(4),s=new Float32Array([0,1,0,10]),o={uTug:{value:l},uMotion:{value:s}};Ia(a),Ua(a,n);const r=a.geometry(),c=new U(r,Ga(o)),h=Ja(o),d=new U(n.geometry(),Za(o));d.order=11,d.name="Sea-glass glazing around the working helm",c.name="Enamel hull, timber working deck and wheelhouse",t.add(c,d,h),e.add(t);let u=0,i=-100,f=-1;return{root:e,update(p={}){const m=p.time??0,v=p.sun??0,M=p.weather??0,y=p.speed??0,x=p.heading??0,g=Number(p.horn??0);m<f&&(i=-100),g>0&&(u<=0||g>u+.15)&&(i=m),f=m,u=g,l[0]=m,l[1]=v,l[2]=M,l[3]=y,s[0]=Math.sin(x),s[1]=Math.cos(x),s[2]=g,s[3]=m-i;const z=p.x??0,b=p.z??0;t.position[1]=(.021+.045*M)*Math.sin(1.82*m+z*.25+b*.22)+.011*Math.sin(2.31*m-b*.27),t.rotation[0]=(.021+.05*M)*Math.sin(1.75*m+b*.3)+.01*Math.min(2,Math.abs(y)),t.rotation[2]=(.02+.073*M)*Math.sin(1.39*m+z*.42)+.41*Math.max(-.55,Math.min(.55,p.lean??0))},dispose(){r.dispose(),d.geometry.dispose(),h.geometry.dispose()}}}const ke=[.42,.21,.078],Pe=[.62,.355,.13],Yt=[.047,.081,.087],e0=[.45,.32,.15],at=[.83,.77,.57],$e=(e,t,a,n,l)=>$(e,[t,a],[n,n],l,0,7),t0=`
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
}`,o0=`
in vec3 shade,worldP,worldN;uniform vec2 sky;out vec4 ink;
void main(){vec3 n=normalize(worldN);float k=max(0.,dot(n,normalize(vec3(-.45,.85,.42))));
 vec3 sun=mix(vec3(1.16,1.02,.78),vec3(.085,.115,.20),sky.x);
 vec3 amb=mix(vec3(.40,.52,.53),vec3(.045,.08,.14),sky.x);
 float grit=.96+.04*sin(32.*worldP.x+88.*worldP.z+3.*sin(worldP.y*89.));
 ink=vec4(shade*(amb+sun*(.18+.84*k))*(1.-.28*sky.y)*grit,1.);
}`;function n0(e){for(let t=0;t<6;t++)j(e,[(t-2.5)*.178,.105,0],[.166,.21,1.13],t%2?Pe:ke);for(const t of[-.44,.44])j(e,[0,.21,t],[1.16,.083,.085],Yt);for(const[t,a,n]of[[-.195,.1,.57],[.245,-.13,.4]]){j(e,[t,.2+n*.5,a],[n,n,n],ke);for(let r=0;r<4;r++)j(e,[t+(r-1.5)*n*.245,.204+n,a],[n*.23,.022,n],r%2?Pe:ke);for(const r of[-1,1])for(const c of[-.38,.38])j(e,[t+n*c,.21+n*.52,a+r*n*.506],[.042,n,.026],Pe),j(e,[t,.21+n*(c+.49),a+r*n*.51],[n,.041,.025],Pe);j(e,[t,.21+n*.57,a+n*.528],[n*.43,n*.23,.018],at);const l=.236+n,s=n*.48,o=n*.3;j(e,[t,l,a],[s,.014,o],at),$e(e,[t-s*.48,l+.012,a-o*.47],[t,l+.012,a+o*.16],.006,ke),$e(e,[t,l+.012,a+o*.16],[t+s*.48,l+.012,a-o*.47],.006,ke),F(e,[t,l+.015,a+o*.13],[.02,.008,.017],[.67,.064,.031]);for(const r of[-1,1]){const c=.2+n;$e(e,[t-n*.46,c-n*.88,a+r*n*.51],[t+n*.46,c-n*.08,a+r*n*.51],.019,ke)}for(const r of[-.27,.27])j(e,[t+r*n,.222+n,a],[.028,.017,n],Yt)}}function a0(e){const t=[[0,.02],[.13,.34],[.29,.44],[.38,.455]],a=(n,l,s)=>{const o=n/16,r=t[l][0],c=t[l][1];return[s*Math.pow(Math.sin(o*Math.PI),.62)*c,r+.115*(2*o-1)**4,(o-.5)*1.96]};for(const n of[-1,1])for(let l=0;l<16;l++)for(let s=0;s<3;s++){const o=a(l,s,n),r=a(l+1,s,n),c=a(l+1,s+1,n),h=a(l,s+1,n);e.face([o,r,c,h],s===2?at:s===1?[.048,.28,.29]:[.075,.15,.18],0,1)}for(const n of[-1,1])$(e,Array.from({length:17},(l,s)=>a(s,3,n)),Array(17).fill(.032),Pe,0,7);for(const n of[-.45,0,.42])j(e,[0,.26,n],[.6-n*n,.055,.15],ke);$e(e,[-.29,.32,-.54],[.28,.32,.57],.026,Pe),j(e,[0,.12,0],[.32,.07,1.34],ke)}function s0(e){for(let t=0;t<17;t++){const a=t*q/17;F(e,[Math.cos(a)*.55,.068,Math.sin(a)*.45],[.104,.105,.083],t%3===0?Pe:at,0,a)}for(let t=-4;t<=4;t++)for(const a of[0,1]){const n=t*.102,l=Math.sqrt(1-(n/.5)**2),s=Array.from({length:10},(o,r)=>{let c=(r/9-.5)*l;return a?[n,.045-.12*Math.sin(Math.PI*r/9),c]:[c,.044-.12*Math.sin(Math.PI*r/9),n]});$(e,s,s.map(()=>.012),[.06,.14,.105],0,4)}$e(e,[0,.01,0],[0,.81,0],.022,Yt),e.face([[0,.78,0],[.31,.65,.012],[0,.56,0]],[.91,.24,.028],0,1)}function Po(e,t,a){D(e,[t,0,a],[[-.065,.093,.093],[.03,.13,.13],[.2,.08,.08],[.22,.01,.01]],at,0,0,12),$e(e,[t,.045,a],[t,.16,a],.095,[.59,.17,.048])}function i0(){const e=new U,t={value:[0,0]},a={value:[0,0,0,0]},n={value:[0,0,1,0]},l=le({vertex:t0,fragment:o0,uniforms:{sky:t,endA:a,endB:n},cull:"none"}),s=h=>{const d=new Se;return h(d),new U(d.geometry(),l)},o=[n0,a0,s0].map(s),r=s(h=>{Po(h,-.68,0),Po(h,.68,0)}),c=s(h=>{const d=[];for(let u=0;u<=30;u++){d.push([]);for(let i=0;i<=6;i++)d[u].push(h.vertex([0,0,0],[0,1,0],u%3===0?Pe:e0,8,1,u/30,i/6))}for(let u=0;u<30;u++)for(let i=0;i<6;i++){const f=d[u],p=d[u+1];h.index.push(f[i],p[i],p[i+1],f[i],p[i+1],f[i+1])}});return c.cull=!1,c.name="Wet hemp towline",e.add(...o,r,c),{root:e,update(h){const d=h.time,u=h.cargo;if(!u)return;const i=.024*Math.sin(d*2+u.x),f=we[h.job];o.forEach((m,v)=>{m.visible=h.job===v,m.position=[u.x,i,u.z],m.rotation=[.023*Math.sin(d*1.7+u.z),u.yaw,.032*Math.cos(d*1.92+u.x)]}),r.visible=h.phase==="tow",r.position=[f.dock[0],.023*Math.sin(d*2),f.dock[1]],c.visible=h.phase==="tow",t.value=[h.sun,h.weather];const p=Wt(h);a.value=[p.x,.43,p.z,0],n.value=[u.x,.19+i,u.z,Math.max(.035,.23-.07*Math.hypot(p.x-u.x,p.z-u.z))]},dispose(){for(const h of[...o,r,c])h.geometry.dispose()}}}function r0(){return{data:Fn([38,18,18],(t,a,n)=>{const l=.065+.43*t,s=a-.5,o=n-.5,r=(s*s+o*o)/(l*l);return Math.exp(-3.9*r)*Math.min(1,t*25,(1-t)*5)*(.88+.12*Math.cos(16*t+12*o))*(1-.48*t)}),beams:[{id:0,name:"Rotating lighthouse haze"}],density:1.65,steps:24,sunSteps:0,settings(t={}){const a=.54*(t.time||0)+.72,n=t.sun||0;return[{position:[-2.24,4.69,-7.95],rotation:[0,-a,-.045],offset:[.21,-.89,-.89],scale:[12.2,1.78,1.78],color:[1,.79,.41],opacity:.36*Math.max(0,(n-.3)/.7)}]}}}const c0=`
in vec3 position,normal,paint;in vec4 spec;uniform vec4 climate;uniform mat4 viewMatrix,projectionMatrix;
out vec3 base,worldP,worldN;out float creature;
void main(){vec3 p=position;creature=step(1.,spec.x);
 if(creature>.5){
  float id=spec.y,t=climate.x;float a=t*(.105+.018*id)+id*1.93;
  p.y+=spec.z*(.055*sin(t*(5.1+.46*id)+id*8.)+.093*cos(a*1.35));
  float angle=atan(3.9*cos(a),-2.3*sin(a));p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;
  p+=vec3(-1.+3.9*sin(a)+id*.6,2.9+id*.27+.23*sin(2.*a),-2.8+2.3*cos(a)+id*.59);
 }base=paint;worldP=p;worldN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,l0=`
in vec3 base,worldP,worldN;in float creature;uniform vec4 climate;uniform vec3 cameraPosition;out vec4 colour;
void main(){vec3 n=normalize(worldN);float sun=climate.y,storm=climate.z;
 float directional=max(.0,dot(n,normalize(vec3(-.51,.75,.37))));vec3 c=base*(.59+.56*directional);
 float d=length(worldP-cameraPosition);
 if(creature<.5){vec3 mist=mix(vec3(.38,.61,.65),vec3(.091,.136,.205),sun);
 c=mix(c,mist,clamp(.38+.002*d+storm*.24,0.,.88));}
 else c*=1.-.35*storm;
 c*=mix(vec3(1.),vec3(.15,.21,.32),sun);
 colour=vec4(c,1.);
}`;function d0(e,t){const a=[[-29,-57,19,7,5.3],[23,-67,16,7.5,4.2],[56,-29,9,5,4.7],[-66,26,17,5.7,3.3],[27,71,22,7.9,4.8],[-9,72,8,4.4,2.1],[-65,-13,8,5.3,2.4]];for(const[n,l,s,o,r]of a){const h=t()*q,d=[],u=(i,f)=>Math.max(0,1-i*i-f*f)**.77*(.56+.24*Math.sin(i*5.8+h)+.18*Math.cos(i*9.3-f*3.9+h)+.09*Math.sin(f*11+i*7.8));for(let i=0;i<=8;i++){const f=(8-i)/8,p=[];for(let m=0;m<39;m++){const v=m*q/39,M=Math.cos(v)*f,y=Math.sin(v)*f,x=1+.08*Math.sin(3*v+h)+.052*Math.cos(6*v-.72);p.push([n+M*s*x,-.24+r*u(M,y)+(i&&f?t()*.16:0),l+y*o*x])}d.push(p)}for(let i=1;i<d.length;i++)for(let f=0;f<39;f++){const p=(f+1)%39,m=.32*t()+.45*(Math.sin(f*.45+h)*.5+.5),v=i===1?[.29,.365,.303]:Q([.092,.23,.215],[.21,.34,.245],m);e.face([d[i-1][f],d[i][f],d[i][p],d[i-1][p]],v,0,1)}}}function h0(e){for(let t=0;t<5;t++){const a=[.85,.79,.59],n=[.86,.91,.86],l=[.095,.113,.104],s=(r,c,h=0)=>e.vertex(r,[0,1,0],c,1,t,h,0),o=(r,c,h)=>e.index.push(...r.map((d,u)=>s(d,c[u],h[u])));for(const r of[-1,1]){const c=(p,m,v)=>[r*p,m,v],h=c(.028,0,.055),d=c(.032,-.005,-.075),u=c(.205,.046,.05),i=c(.2,.041,-.018),f=c(.361,-.016,-.102);o([h,u,d],[a,n,a],[0,.48,0]),o([d,u,i],[a,n,n],[0,.48,.56]),o([u,f,i],[n,l,n],[.48,1,.56])}o([[-.043,.01,-.135],[0,.048,.15],[.043,.01,-.135]],[n,a,n],[0,0,0]),o([[-.027,.029,.1],[0,.031,.191],[.027,.029,.1]],[n,[.71,.48,.16],n],[0,0,0])}}function f0(){const e=new Se;d0(e,Me(6709)),h0(e);const t=e.geometry(),a={value:[0,0,0,0]},n=new U(t,le({vertex:c0,fragment:l0,uniforms:{climate:a},cull:"none"}));return n.name="Outer islands and wheeling terns",n.cull=!1,{root:n,update(l){a.value=[l.time,l.sun,l.weather,0]},dispose(){t.dispose()}}}const u0="in vec3 position;out vec2 plane;void main(){plane=position.xy;gl_Position=vec4(plane,.999998,1.);}",p0=`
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
}`,m0=`in vec3 position,seed;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 rain;out float alpha;
void main(){float y=mod(seed.y-rain.x*9.,7.);vec3 w=vec3(rain.y+seed.x+(7.-y)*.27,y,rain.z+seed.z);
vec4 p=viewMatrix*vec4(w,1.);p.xy+=vec2(position.x*.008-position.y*.06,position.y*.18);alpha=rain.w*(.16+.11*sin(seed.y));gl_Position=projectionMatrix*p;}`,v0="in float alpha;out vec4 colour;void main(){colour=vec4(.65,.83,.84,alpha);}";function x0(){const e=new U,t={value:[0,0,0,0]},a={value:[0,0,0,0]},n={air:t,side:{value:[1,0,0]},up:{value:[0,1,0]},forward:{value:[0,0,-1]},lens:{value:[1,.4]}},l=new Be({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}}),s=new U(l,le({vertex:u0,fragment:p0,uniforms:n,depthWrite:!1,depthTest:!1,cull:"none"}));s.cull=!1,s.order=-320;const o=Me(428),r=Array.from({length:450},()=>[(o()-.5)*19,o()*22,(o()-.5)*19]).flat(),c=new Be({instances:450,attributes:{position:{size:3,data:[-1,0,0,1,0,0,1,1,0,-1,0,0,1,1,0,-1,1,0]},seed:{size:3,data:r,instanced:!0}}}),h=new U(c,le({vertex:m0,fragment:v0,uniforms:{rain:a},cull:"none",blend:"alpha",depthWrite:!1}));return h.name="Passing rain",h.cull=!1,h.order=88,e.add(s,h),{root:e,update(d,u,i){const f=u.world;n.side.value=[f[0],f[1],f[2]],n.up.value=[f[4],f[5],f[6]],n.forward.value=[-f[8],-f[9],-f[10]],n.lens.value=[i,Math.tan(u.fov*Math.PI/360)],t.value=[d.time,d.sun,d.weather,0],h.visible=d.weather>.02,a.value=[d.time,d.x,d.z,d.weather]},dispose(){l.dispose(),c.dispose()}}}const g0={fov:34,near:.06,far:200,position:[8,6,16],lookAt:[2,.9,0]},_o={harbour:{yaw:.72,tilt:.405,distance:16,fov:36,back:3.05,left:1.45,height:2.05},wheelhouse:{yaw:.26,tilt:.235,distance:5.8,fov:33,back:.05,left:0,height:.86},reef:{yaw:.38,tilt:1.06,distance:5.9,fov:39,back:0,left:0,height:-.19},chart:{yaw:0,tilt:1.24,distance:20.2,fov:44,back:1.4,left:.2,height:0}};function w0(){const e=new U,t=ia(),a=qa(),n=Qa(),l=i0(),s=x0(),o=f0();e.add(s.root,o.root,t.root,a.root,l.root,n.root);let r,c,h,d=0;const u=To();return{root:e,camera:g0,volume:r0(),lighting:{background:"#7cc7dc",sky:"#fff1d7",ground:"#50938e",sun:"#ffebbe",intensity:1.8,ambient:.85},lens:{bloom:.091,threshold:1.12,exposure:.94,levels:3,samples:1,grain:0},update(i,f,p,m){if(i=i?.cargo?i:u,n.root.position=[i.x,0,i.z],n.root.rotation[1]=i.heading,n.update(i),a.update(i),l.update(i),t.update(i),o.update(i),!m)return;const v=i.view,M=_o[v]||_o.harbour,y=v==="reef"?{...M,left:i.x-7.09,back:i.z-6.78}:M;h!==v&&(c=r,h=v,d=i.time);let x=c&&!i.paused?Math.min(1,(i.time-d)/.66):1;globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches&&(x=1);const g=x*x*(3-2*x);r=Object.fromEntries(Object.entries(y).map(([Y,te])=>[Y,x<1?c[Y]+(te-c[Y])*g:te]));const{yaw:z,tilt:b,back:N,left:A,height:E,fov:C}=r,T=z+i.orbit,I=[i.x-A,E,i.z-N],V=r.distance*Math.exp((.5-i.zoom)*1.04)*Math.max(1,.85/Math.max(.28,p));m.perspective(C,Math.max(.28,p),.06,200),m.place([I[0]+V*Math.cos(b)*Math.sin(T),E+V*Math.sin(b),I[2]+V*Math.cos(b)*Math.cos(T)],I),s.update(i,m,p)},dispose(){for(const i of[t,a,n,l,s,o])i.dispose()}}}const No=24e3,Vo="Lantern Harbour",Ot=new Map;function $t(e,t,a){if(!Ot.has(e)){let n=In({layers:t},No);if(a){const s=n.length-1600,o=n.slice(0,s);for(let r=0;r<1600;r++)o[r]=n[s+r]*Math.cos(r/1600*Math.PI/2)+n[r]*Math.sin(r/1600*Math.PI/2);n=o}Ot.set(e,Qe.sound(n,{name:e,bus:Vo,sampleRate:No}))}return Ot.get(e)}const y0=[{wave:"noise",time:4.5,seed:713,highpass:80,filter:1700,volume:.48},{wave:"noise",time:4.5,seed:917,highpass:1700,filter:5100,volume:.09}],M0=[{wave:"triangle",freq:42,time:2.5,volume:.4},{wave:"sine",freq:84,time:2.5,volume:.25},{wave:"sawtooth",freq:21,time:2.5,filter:330,volume:.2}],z0=[{wave:"triangle",freq:[303,333],attack:.16,time:.91,release:.22,volume:.45},{wave:"sine",freq:[454,499],attack:.19,time:.99,release:.26,volume:.2},{wave:"noise",time:.66,attack:.14,filter:1800,highpass:720,volume:.09}],k0=[1,2.68,4.13].map((e,t)=>({wave:"sine",freq:637*e,time:1.38-t*.22,attack:.005,release:1.2-t*.22,volume:.42/(t+1)}));function b0(){const e=Qe.bus(Vo),t=new Set;let a,n,l,s,o,r=!1;function c(){a?.stop(.12),n?.stop(.12),a=null,n=null;for(const i of t)i.stop(.1);t.clear()}function h(i,f){const p=$t(i,f,!1).play({volume:.6});t.add(p),p.ended.then(()=>t.delete(p))}function d(i,f){if(r)return;s=[i,f];const p=f||i.paused;e.muted!==p&&(e.muted=p),p||Qe.state!=="running"?(a&&c(),!p&&navigator.userActivation?.hasBeenActive&&Qe.state==="waiting"&&u()):(a||(a=$t("Water against the pier",y0,!0).play({loop:!0,volume:.13}),n=$t("Harbour diesel",M0,!0).play({loop:!0,volume:.05})),a.volume=.13+.18*i.weather+.045*Math.sin(i.time*.8),n.volume=.065+Math.abs(i.speed)*.076,n.rate=.84+Math.abs(i.speed)*.19,l&&i.horn>l.horn+.04&&h("Brass steam whistle",z0),l&&l.phase!==i.phase&&i.phase==="landed"&&h("Landing bell",k0)),l=i}function u(){return!r&&!o&&(o=Qe.unlock().then(()=>{s&&!r&&d(...s)}).finally(()=>{o=null})),o}return{update:d,wake:u,dispose(){r=!0,c()}}}function A0({children:e}={}){return bn(()=>{const t="clarity.lantern-harbour.shift.v1",a=new URLSearchParams(location.search).has("gpu");function n(){try{return JSON.parse(localStorage.getItem(t))}catch{return[]}}function l(w,_){return w.map((B,H)=>B||jo(_)[H])}function s(){const w=l(i.get().log,n());i.set({...i.get(),log:w});try{localStorage.setItem(t,JSON.stringify(w))}catch{}}function o(w){w.key===t&&i.set({...i.get(),log:l(i.get().log,n())})}const r=b0(),c=new Set,h=[{id:"harbour",label:"Harbour"},{id:"wheelhouse",label:"Close-up"},{id:"reef",label:"Reef"},{id:"chart",label:"Chart"}],d=[{id:"day",label:"Daylight"},{id:"amber",label:"Golden hour"},{id:"squall",label:"Squall"},{id:"night",label:"Night watch"}],u=[{id:"port",icon:"←",label:"Turn to port"},{id:"ahead",icon:"↑",label:"Engine ahead"},{id:"astern",icon:"↓",label:"Engine astern"},{id:"starboard",icon:"→",label:"Turn to starboard"}],i=gt(To(n())),f=gt(!vo.peek()),p=gt(!1),m=gt("");let v=null,M=null,y=null,x=0,g=0;const z=je(()=>we[i.get().job]),b=je(()=>eo(i.get())),N=je(()=>i.get().log.filter(Boolean).length),A=je(()=>i.get().phase==="landed"?"Next job":i.get().phase==="tow"?"Land the tow":"Hook line"),E=je(()=>i.get().phase==="landed"?"Delivered to "+z.get().berth:i.get().phase==="tow"?"Tow to "+z.get().berth:"Find the "+z.get().object),C=je(()=>Math.round(10*Math.hypot(Rt(i.get()).x-i.get().x,Rt(i.get()).z-i.get().z))/10);function T(w){m.set(w),clearTimeout(x),x=setTimeout(()=>{m.set("")},2400)}function I(){const w=i.get().phase;Z(w==="landed"?"next":"line"),i.get().phase==="landed"&&i.get().phase!==w&&(s(),T("Tow landed at "+z.get().berth)),i.get().phase==="tow"&&w==="search"&&T("Line secured")}function V(){i.get().path.length?Z("stop"):Z("plot")}function Y(){document.querySelector('dialog[aria-label="Field notes"]').showModal()}function te(){document.querySelector(".harbour-log").showModal()}function ae(){document.querySelector(".harbour-log").close()}function de(){En(!f.get()),f.set(!vo.peek()),f.get()&&r.wake(),r.update(i.get(),!f.get())}function oe(){f.get()&&r.wake(),Z("horn"),r.update(i.get(),!f.get())}function he(){Sn("lantern-harbour")&&T("Photograph saved")}function st(w){const _=document.hidden||!!document.querySelector("dialog[open]");_||i.set(Rn(i.get(),w)),r.update(i.get(),_||!f.get())}function pe(){Z("steer",Number(c.has("port"))-Number(c.has("starboard"))),Z("throttle",Number(c.has("ahead"))-Number(c.has("astern")))}function Ne(){c.clear(),pe(),y=null}function Ee(w,_){w.button===0&&(w.currentTarget.setPointerCapture(w.pointerId),c.add(_),pe(),f.get()&&r.wake())}function Ue(w){c.delete(w),pe()}function Do(w,_){w.detail===0&&(clearTimeout(g),Ne(),c.add(_),pe(),g=setTimeout(()=>Ue(_),300))}function Oo(w){!w.isPrimary||w.button!==0||(w.currentTarget.focus({preventScroll:!0}),w.currentTarget.setPointerCapture(w.pointerId),y={id:w.pointerId,x:w.clientX,y:w.clientY,orbit:i.get().orbit,moved:!1},f.get()&&r.wake())}function $o(w){if(y?.id!==w.pointerId)return;const _=w.clientX-y.x;Math.hypot(_,w.clientY-y.y)>6&&(y.moved=!0),y.moved&&Z("orbit",y.orbit-_/w.currentTarget.clientWidth*5.7)}function Bo(w){if(y?.id===w.pointerId){if(!y.moved){const _=Ln(w.currentTarget,w.clientX,w.clientY);if(_&&_.direction[1]<-.018){const B=-_.origin[1]/_.direction[1],H=i.get();B>0&&Z("point",{x:_.origin[0]+B*_.direction[0],z:_.origin[2]+B*_.direction[2]}),H===i.get()&&T("Choose open water within the chart")}}y=null}}const Et={w:"ahead",arrowup:"ahead",s:"astern",arrowdown:"astern",a:"port",arrowleft:"port",d:"starboard",arrowright:"starboard"};function ao(w){if(w.ctrlKey||w.metaKey||w.altKey||document.querySelector("dialog[open]"))return;if(w.key==="Escape"){p.set(!1);return}if(w.target.closest("button,a,input,select")&&(!Et[w.key.toLowerCase()]||w.key.startsWith("Arrow")))return;const _=w.key.toLowerCase(),B=Et[_];if(B){w.preventDefault(),c.add(B),pe();return}w.repeat||(_==="h"&&oe(),_==="p"&&Z("pause"),w.code==="Space"&&(w.preventDefault(),b.get()||i.get().phase==="landed"?I():V()))}function so(w){const _=Et[w.key.toLowerCase()];_&&c.has(_)&&Ue(_)}function Z(w,_){i.set(Vn(i.get(),w,_))}const Uo=qn({series:"Harbour pilot",notes:Y,sound:f,toggleSound:de}),Ro=jn({builder:w0,picture:i,clock:je(()=>i.get().time),label:"An ochre tug works the turquoise shallows beneath a striped island lighthouse",failureMessage:"Enable graphics acceleration and reload to visit the harbour."}),fe=document.createElement("div");fe.className="study-input",fe.setAttribute("role","group"),fe.setAttribute("tabindex","0"),fe.setAttribute("aria-label","Pilot the tug. Tap open water to set a course, drag to orbit, scroll or pinch to zoom."),fe.addEventListener("pointerdown",w=>{Oo(w)}),fe.addEventListener("pointermove",w=>{$o(w)}),fe.addEventListener("pointerup",w=>{Bo(w)}),fe.addEventListener("pointercancel",w=>{y=null}),fe.addEventListener("lostpointercapture",w=>{y=null});const Wo=document.createElement("i"),Go=K(()=>i.get().paused?"Motion paused":i.get().path.length?"Course set":i.get().phase==="tow"?"Line secured":"In harbour"),Xo=document.createTextNode(" "),Zo=K(()=>(Math.abs(i.get().speed)*1.94).toFixed(1)),Ko=document.createTextNode(" kn"),it=document.createElement("span");it.className="speed",it.appendChild(Zo),it.appendChild(Ko);const Ae=document.createElement("span");Ae.className="study-status",Ae.appendChild(Wo),Ae.appendChild(Go),Ae.appendChild(Xo),Ae.appendChild(it);const io=document.createElement("span");R(()=>xo(io,i.get().paused?"play-mark":"pause-mark"));const Re=document.createElement("button");Re.className="study-icon",R(()=>{J(Re,"aria-label",i.get().paused?"Resume motion":"Pause motion")}),Re.addEventListener("click",w=>{Z("pause")}),Re.appendChild(io);const ro=document.createElement("span");ro.className="frame-mark";const We=document.createElement("button");We.className="study-icon",R(()=>{J(We,"aria-label",p.get()?"Show controls":"Focus view")}),We.addEventListener("click",w=>{p.set(!p.get())}),We.appendChild(ro);const rt=document.createElement("div");rt.className="view-tools",rt.appendChild(Re),rt.appendChild(We);const ct=document.createElement("div");ct.className="study-topline",ct.appendChild(Ae),ct.appendChild(rt);const Yo=document.createTextNode("Little Lantern "),Jo=document.createTextNode("Harbour"),co=document.createElement("em");co.appendChild(Jo);const Ct=document.createElement("h1");Ct.appendChild(Yo),Ct.appendChild(co);const jt=document.createElement("div");jt.className="study-caption",jt.appendChild(Ct);const Qo=wt(()=>h,null,(w,_)=>{const B=K(()=>w.get().label),H=document.createElement("button");return R(()=>{J(H,"aria-pressed",i.get().view===w.get().id?"true":"false")}),H.addEventListener("click",ue=>{Z("view",w.get().id)}),H.appendChild(B),qe(H)}),lt=document.createElement("div");lt.className="study-views",lt.setAttribute("aria-label","Camera views"),lt.appendChild(Qo);const en=It(()=>!!m.get(),()=>{const w=K(()=>m.get()),_=document.createElement("div");return _.className="study-toast",_.setAttribute("role","status"),_.appendChild(w),qe(_)}),me=document.createElement("section");me.className="study-stage",me.setAttribute("aria-label","Live harbour"),me.appendChild(Ro),me.appendChild(fe),me.appendChild(ct),me.appendChild(jt),me.appendChild(lt),me.appendChild(en);const tn=document.createTextNode("Harbour dispatch"),qt=document.createElement("span");qt.className="pilot-label",qt.appendChild(tn);const on=K(()=>z.get().name),lo=document.createElement("h2");lo.appendChild(on);const nn=K(()=>E.get()),an=K(()=>i.get().phase==="landed"?"":b.get()?" · Alongside":" · "+C.get().toFixed(1)+" m"),Tt=document.createElement("p");Tt.appendChild(nn),Tt.appendChild(an);const sn=It(()=>i.get().phase!=="landed",()=>{const w=K(()=>i.get().path.length?"Cancel course":"Plot course"),_=document.createElement("button");return _.className="plot",_.addEventListener("click",B=>{V()}),_.appendChild(w),qe(_)}),rn=K(()=>A.get()),Fe=document.createElement("button");Fe.className="line",R(()=>{!b.get()&&i.get().phase!=="landed"?Fe.setAttribute("disabled",""):Fe.removeAttribute("disabled")}),Fe.addEventListener("click",w=>{I()}),Fe.appendChild(rn);const cn=It(()=>i.get().phase==="tow",()=>{const w=document.createTextNode("Release"),_=document.createElement("button");return _.className="cast-off",_.addEventListener("click",B=>{Z("release")}),_.appendChild(w),qe(_)}),Ge=document.createElement("div");Ge.className="job-actions",Ge.appendChild(sn),Ge.appendChild(Fe),Ge.appendChild(cn);const Ie=document.createElement("div");Ie.className="pilot-job",Ie.appendChild(qt),Ie.appendChild(lo),Ie.appendChild(Tt),Ie.appendChild(Ge);const ln=document.createTextNode("Manual helm"),ho=document.createElement("h2");ho.appendChild(ln);const dn=wt(()=>u,null,(w,_)=>{const B=K(()=>w.get().icon),H=document.createElement("button");return R(()=>{J(H,"aria-label",w.get().label)}),R(()=>{J(H,"title",w.get().label)}),H.addEventListener("pointerdown",ue=>{Ee(ue,w.get().id)}),H.addEventListener("pointerup",ue=>{Ue(w.get().id)}),H.addEventListener("pointercancel",ue=>{Ue(w.get().id)}),H.addEventListener("lostpointercapture",ue=>{Ue(w.get().id)}),H.addEventListener("click",ue=>{Do(ue,w.get().id)}),H.appendChild(B),qe(H)}),St=document.createElement("div");St.className="helm-pads",St.appendChild(dn);const hn=document.createTextNode("Sound whistle"),dt=document.createElement("button");dt.className="whistle",dt.addEventListener("click",w=>{oe()}),dt.appendChild(hn);const Xe=document.createElement("div");Xe.className="pilot-block",Xe.appendChild(ho),Xe.appendChild(St),Xe.appendChild(dt);const fn=document.createTextNode("Weather"),fo=document.createElement("h2");fo.appendChild(fn);const un=wt(()=>d,null,(w,_)=>{const B=K(()=>w.get().label),H=document.createElement("button");return R(()=>{J(H,"aria-pressed",i.get().sky===w.get().id?"true":"false")}),H.addEventListener("click",ue=>{Z("sky",w.get().id)}),H.appendChild(B),qe(H)}),Lt=document.createElement("div");Lt.className="weather-keys",Lt.appendChild(un);const ht=document.createElement("div");ht.className="pilot-block",ht.appendChild(fo),ht.appendChild(Lt);const pn=document.createTextNode("Ship’s log "),mn=K(()=>N.get()),vn=document.createTextNode("/3"),At=document.createElement("span");At.appendChild(mn),At.appendChild(vn);const ft=document.createElement("button");ft.addEventListener("click",w=>{te()}),ft.appendChild(pn),ft.appendChild(At);const xn=document.createTextNode("Save still ↓"),ut=document.createElement("button");ut.setAttribute("aria-label","Save still"),ut.addEventListener("click",w=>{he()}),ut.appendChild(xn);const pt=document.createElement("div");pt.className="pilot-archive",pt.appendChild(ft),pt.appendChild(ut);const Ce=document.createElement("section");Ce.className="pilot-desk",Ce.setAttribute("aria-label","Pilot station"),Ce.appendChild(Ie),Ce.appendChild(Xe),Ce.appendChild(ht),Ce.appendChild(pt);const gn=document.createTextNode("Little Lantern Harbour"),Ft=document.createElement("span");Ft.className="pilot-label",Ft.appendChild(gn);const wn=document.createTextNode("×"),mt=document.createElement("button");mt.setAttribute("aria-label","Close ship’s log"),mt.addEventListener("click",w=>{ae()}),mt.appendChild(wn);const vt=document.createElement("div");vt.className="notes-line",vt.appendChild(Ft),vt.appendChild(mt);const yn=document.createTextNode("Ship’s log"),uo=document.createElement("h2");uo.appendChild(yn);const Mn=K(()=>N.get()===3?"All three tows are home. The harbour is yours to explore.":"Every tow you land is recorded here."),po=document.createElement("p");po.appendChild(Mn);const zn=wt(()=>we,null,(w,_)=>{const B=K(()=>w.get().name),H=document.createElement("strong");H.appendChild(B);const ue=K(()=>i.get().log[_.get()]?"Delivered":w.get().berth),mo=document.createElement("span");mo.appendChild(ue);const xt=document.createElement("div");return xt.className="log-entry",xt.appendChild(H),xt.appendChild(mo),qe(xt)}),Ze=document.createElement("article");Ze.appendChild(vt),Ze.appendChild(uo),Ze.appendChild(po),Ze.appendChild(zn);const Ke=document.createElement("dialog");Ke.className="study-notes harbour-log",Ke.setAttribute("aria-label","Ship’s log"),Ke.addEventListener("click",w=>{w.target===w.currentTarget&&ae()}),Ke.appendChild(Ze);const kn=Tn({title:"Little Lantern Harbour",text:"A mail float, a loose skiff and a discarded fishing net await your tug. Plot a course or tap the sea to sail. Hook the line alongside the tow, then plot again to return to the landing. Land the tow when both the boat and its cargo reach the berth.",keys:"W and S run the engine ahead or astern. A and D turn the bow to port or starboard. The arrow keys do the same. Space handles the current job, H sounds the whistle and P pauses. Drag to orbit and scroll or pinch to zoom.",source:"https://x.com/thommie99/status/2127764092320637128",author:"Thommie’s WebGPU tugboat",sibling:"/demos/Afterglow.html",siblingName:"Afterglow",gpu:a}),G=document.createElement("article");return R(()=>xo(G,"study lantern"+(p.get()?" quiet-view":""))),R(()=>{J(G,"data-phase",i.get().phase)}),R(()=>{J(G,"data-job",i.get().job)}),R(()=>{J(G,"data-ready",b.get()?"yes":"no")}),R(()=>{J(G,"data-view",i.get().view)}),R(()=>{J(G,"data-sky",i.get().sky)}),R(()=>{J(G,"data-logged",N.get())}),R(()=>{J(G,"data-position",i.get().x.toFixed(2)+","+i.get().z.toFixed(2))}),R(()=>{J(G,"data-course",i.get().courseType)}),G.appendChild(Uo),G.appendChild(me),G.appendChild(Ce),G.appendChild(Ke),G.appendChild(kn),Pn(()=>{M=An(document.querySelector(".study-input"),()=>i.get().zoom,w=>Z("zoom",w),()=>{y=null}),v=Cn(st),window.addEventListener("keydown",ao),window.addEventListener("keyup",so),window.addEventListener("blur",Ne),window.addEventListener("storage",o)}),_n(()=>{v?.(),M?.(),r.dispose(),clearTimeout(x),clearTimeout(g),window.removeEventListener("keydown",ao),window.removeEventListener("keyup",so),window.removeEventListener("blur",Ne),window.removeEventListener("storage",o)}),G.__clarity_ai__={component:"Experience",readable:{s:()=>{const w=wo(i.get());return Ye({type:"read",component:"Experience",field:"s",value:w}),w}},snapshot:()=>{const w={s:wo(i.get())};return Ye({type:"snapshot",component:"Experience",value:w}),w},read(w){if(Object.prototype.hasOwnProperty.call(this.readable,w))return this.readable[w]();Nn("Experience",w,"read")},actionable:{act:(...w)=>(Ye({type:"act",component:"Experience",action:"act",args:w}),go(()=>Z(...w))),work:(...w)=>(Ye({type:"act",component:"Experience",action:"work",args:w}),go(()=>I(...w)))},act(w,..._){if(Object.prototype.hasOwnProperty.call(this.actionable,w))return this.actionable[w](..._);throw Ye({type:"unknown_action",component:"Experience",action:w}),new Error("[Clarity AI] Unknown action '"+w+"' on Experience. Declared: act, work")},params:{act:["id","v"]},batch(w){return w(this)},forbidden:[]},G},"Experience")}export{A0 as Experience,A0 as default};
