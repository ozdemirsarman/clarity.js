import{G as De,N as Oe,E as Se,_ as mt,i as Z,e as J,b as ee,g as yt,d as xt,r as wt,u as gt,w as ye,F as bt,x as Mt,H as He,y as $e,I as xe,k as kt,J as Ct,q as Xe,o as Te}from"./exhibits-BD8S6Q13.js";import{c as _t,S as Et,R as je,b as zt}from"./controls-BctpvG8V.js";import"./passes-DgbAAU4r.js";import"./volume-BlsZ8qo4.js";import"./audio-BXs6UBhB.js";const P=Math.PI*2,A=-P*2.28,j=P*2.26,x=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],z=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],ne=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],ge=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],be=e=>z(e,1/(Math.hypot(...e)||1)),L=(e,t,n)=>e.map((a,o)=>a+(t[o]-a)*n);function Ce(e){return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function Me(e){return 2.07+.16*Math.sin(e*.56+.5)+.104*Math.sin(2.31*e+.81)}function I(e){return .843+.1*Math.sin(1.49*e-.39)+.054*Math.cos(3.18*e)}function Pt(e){return e*.345+.071*Math.sin(e*2.1)+.053*Math.cos(e*.77)}function H(e){return .035+.295*Math.exp(-((e-1.5)**2)/.31)+.15*Math.sin(1.37*e+.85)+.036*Math.sin(4.3*e)}function ce(e){return .224+.115*Math.exp(-((e-1.55)**2)/.39)+.047*Math.sin(2.29*e+1.4)+.031*Math.cos(4.83*e)}function V(e,t,n=0){const a=Me(e)+t;return[a*Math.cos(e),Pt(e)+n,a*Math.sin(e)]}function we(e,t){const n=Math.min(1,Math.max(0,(Math.abs(t-H(e))-ce(e))/.19)),a=.049*Math.sin(e*6.7+t*9)+.025*Math.cos(e*15.1-t*12.6)+.017*Math.sin(e*28+t*31);return-.061+n*(.23+a+.036*Math.cos(e*2.6+t*4.3))}function F(e,t,n=0){return V(e,t,we(e,t)+n)}const q=(e,t)=>e.map(n=>n*t);class qe{constructor(){this.pos=[],this.tint=[],this.nor=[],this.p=[],this.index=[]}vertex(t,n,a,o,h,u=0,d=0){let p=this.pos.length/3;return this.pos.push(t[0],t[1],t[2]),this.nor.push(...n),this.tint.push(...a),this.p.push(o,h,u,d),p}face(t,n,a,o,h=null,u=null){let d=u||be(ge(ne(t[1],t[0]),ne(t[2],t[0])));!u&&d[0]===0&&d[1]===0&&d[2]===0&&t.length>3&&(d=be(ge(ne(t[2],t[0]),ne(t[3],t[0]))));const p=this.pos.length/3;for(let l=0;l<t.length;l++)this.vertex(t[l],d,n,a,o,h?.[l]?.[0]||0,h?.[l]?.[1]||0);for(let l=1;l<t.length-1;l++)this.index.push(p,p+l,p+l+1)}geometry(){return new De({attributes:{position:{data:new Float32Array(this.pos)},normal:{data:new Float32Array(this.nor)},paint:{data:new Float32Array(this.tint)},spec:{data:new Float32Array(this.p),size:4}},index:new Uint32Array(this.index)})}}const At=[.183,.218,.221],Nt=[.118,.258,.112];function Ye(e,t,n,a,o,h,u,d,p){const l=[],s=6+Math.floor(p()*2),f=p()*P,r=Array.from({length:s},()=>.75+p()*.33);for(let i=0;i<3;i++){const c=[-.32,.31,.91][i],v=[.76,1,.58][i],y=[];for(let w=0;w<s;w++){const g=f+w*P/s,C=r[w]*v*(.9+p()*.17);y.push([t[0]+Math.cos(g)*n*C,t[1]+a*(c+(p()-.5)*.16),t[2]+Math.sin(g)*o*C])}l.push(y)}for(let i=0;i<2;i++)for(let c=0;c<s;c++){const v=(c+1)%s;e.face([l[i][v],l[i][c],l[i+1][c],l[i+1][v]],q(u,.78+.29*p()+i*.075),d,h)}e.face([...l[2]].reverse(),q(u,1.04),d,h)}function B(e,t,n,a,o,h,u,d=6){const p=[];for(let l=0;l<t.length;l++){const s=be(ne(t[Math.min(l+1,t.length-1)],t[Math.max(l-1,0)])),f=be(ge(s,Math.abs(s[2])>.85?[1,0,0]:[0,0,1])),r=ge(s,f);p.push(Array.from({length:d},(i,c)=>x(t[l],x(z(f,Math.cos(c*P/d)*n[l]),z(r,Math.sin(c*P/d)*n[l])))))}for(let l=1;l<p.length;l++)for(let s=0;s<d;s++){const f=(s+1)%d;e.face([p[l-1][s],p[l-1][f],p[l][f],p[l][s]],q(a,.88+.13*Math.cos(s*2+l*.6)),o,h)}}function St(e,t){const n=Ce(526782),a=630,o=11,h=[.135,.271,.128],u=[],d=[];for(let s=0;s<=a;s++){const f=A+(j-A)*s/a,r=I(f),i=H(f),c=ce(f),v=[-r,-r*.83,(-r+i-c)*.5,i-c-.12,i-c-.02,i-.08,i+.08,i+c+.02,i+c+.12,(r+i+c)*.5,r*.88,r];if(u.push(v.map(g=>F(f,g))),d.push(Array.from({length:10},(g,C)=>{const k=C/9*2-1;return t.vertex(V(f,i+c*k*1.13,.012+.012*(1-k*k)),[0,1,0],[1,1,1],5,f,k,0)})),s===0)continue;const y=u[s-1],w=u[s];for(let g=0;g<o;g++){const C=g>3&&g<7?At:h;e.face([y[g],w[g],w[g+1],y[g+1]],q(C,.965+.055*n()),g>3&&g<7?0:1,f)}for(let g=0;g<9;g++){const C=d[s-1][g],k=d[s][g],M=d[s-1][g+1],N=d[s][g+1];t.index.push(C,k,N,C,N,M)}}for(const s of[-1,1]){let f=A;for(;f<j;){const r=f,i=.103+.33*n()**1.25,c=Math.min(j,r+i),v=.001+.005*n(),y=(n()-.5)*.06,w=.049+.092*n(),g=n()*P,C=.32+.13*n(),k=2+Math.ceil((c-r)/.082),M=[0,.11,.25,.52,.75,1],N=[];for(let b=0;b<=k;b++){const E=b/k,D=r+v+(c-r-2*v)*E,S=[];for(let U=0;U<M.length;U++){const W=M[U],G=D+W*y,Y=(.89+.28*Math.sin(9.3*G+.61*s)+.13*Math.cos(22.4*G))*C,K=[.001,.043,w,w*.54,-.08,-.2][U],$=.029*Math.sin(14.8*G+W*8+g)+.017*Math.sin(G*34-3.7*W),_e=s*(I(G)+K+W*$);S.push(V(G,_e,we(G,s*I(G))-.01-W*Y))}N.push(S)}const _=L([.165,.205,.214],[.298,.32,.319],n());for(let b=0;b<k;b++)for(let E=0;E<M.length-1;E++){const D=N[b],S=N[b+1],U=E<2,W=U?L([.136,.245,.113],[.235,.3,.139],.65*n()):_,G=q(W,[.89,.82,1,.77,.68][E]*(.93+.12*Math.sin(r*4.98+b*.29+g)));e.face([D[E],S[E],S[E+1],D[E+1]],G,U?1:.21,(r+c)*.5)}for(const b of[N[0],N[N.length-1]]){const E=b===N[0]?r:c,D=V(E,s*(I(E)-.21),-.183);for(let S=0;S<b.length-1;S++)e.face([b[S],b[S+1],D],q(_,.65),.21,E)}f=c}for(let r=A+.07;r<j;r+=.49+.91*n()){const i=2+Math.floor(n()*6),c=.17+.37*n();let v=r;for(let y=0;y<i&&v<j;y++){const w=.016+.047*n()**1.3,g=.068+.087*n(),C=.18+.24*Math.sin((y+.6)/(i+.3)*Math.PI)+c*(.52+.46*n()),k=[],M=(n()-.5)*.065;for(let _=0;_<4;_++){const b=[0,.24,.78,1][_],E=[.78,1,.9,.52][_],D=[];for(let S=0;S<6;S++){const U=S*P/6,W=v+w*Math.cos(U)*E+M*b,G=s*(I(W)+.055+.85*g*Math.sin(U)*E-.045*b);D.push(V(W,G,we(W,s*I(W))-.088-b*C+.018*Math.sin(y+S*1.5)))}k.push(D)}const N=L([.137,.17,.178],[.296,.329,.335],n()*.83);for(let _=1;_<4;_++)for(let b=0;b<6;b++){const E=(b+1)%6;e.face([k[_-1][b],k[_-1][E],k[_][E],k[_][b]],q(N,(.85+.16*n())*(_===3?.71:1)),0,v)}e.face(k[0],q(Nt,.93),1,v),v+=w*1.92}}}for(let s=0;s<470;s++){const f=A+n()*(j-A),r=n()<.71?1:-1,i=I(f),c=n(),v=r*(i+.022+.046*n()),y=.071+.143*n()**1.5,w=V(f,v,we(f,r*i)-.024-(c<.65?0:.04+.17*n())),g=c<.65?L([.088,.204,.1],[.211,.284,.117],n()):L([.126,.163,.169],[.285,.301,.294],n());Ye(e,w,y*1.27,y*(.24+.37*n()),y*.84,f,g,c<.65?1:0,n)}const p=[-1,-.82,-.49,0,.42,.77,1];let l;for(let s=0;s<=a;s++){const f=A+(j-A)*s/a,r=p.map(i=>{const c=Math.abs(i),v=.041*Math.sin(f*7+i*4)+.021*Math.cos(f*14.6+i*6),y=.037*Math.abs(Math.sin(f*13+i*5+Math.sin(f*3))),w=-.431+.194*c**1.49-.051*Math.cos(f*4.7+i*.62)+v*(1-.54*c)-y;return V(f,i*(I(f)-.12),w)});if(l)for(let i=0;i<p.length-1;i++){const c=.9+.14*Math.sin(f*3.9+.52*i)+.09*Math.cos(f*9.4-i);e.face([l[i],r[i],r[i+1],l[i+1]],q([.151,.161,.181],c),.29,f)}l=r}for(let s=0;s<640;s++){const f=A+n()*(j-A),r=(n()<.52?-1:1)*(.36+n()*.38),i=.04+.16*n()**3;Math.abs(r-H(f))<ce(f)*.8||Ye(e,F(f,r),i,i*(.55+n()*.65),i*(.67+.37*n()),f,L([.173,.21,.22],[.437,.433,.379],n()),0,n)}}function Tt(e,t){for(let n=0;n<e.pos.length/3;n++){const a=e.pos[n*3],o=e.pos[n*3+1],h=e.pos[n*3+2],u=e.p[n*4+1];let d=0;for(const p of t){if(Math.abs(u-p.t)>1.6)continue;const l=p.p[1]-o;if(l<=0||l>2.65)continue;const s=(a-p.p[0]-.37*l)/p.width,f=(h-p.p[2]+.25*l)/p.width,r=s*s+f*f;r>=1||(d=Math.max(d,(1-r)**1.6*.79))}e.p[n*4+3]=d}}const oe=[.237,.169,.119],Fe=[.049,.245,.118],ke=[.125,.429,.183],Ie=[.455,.612,.222],Je=[[.911,.38,.467],[1,.66,.702],[.997,.798,.763],[.762,.292,.405],[.908,.492,.635]];function T(e){return[Math.cos(e),0,Math.sin(e)]}function X(e,t,n,a,o,h,u,d=3){const p=x(L(t,n,.47),[0,.12*o,0]),l=x(p,z(a,o)),s=x(p,z(a,-o)),f=x(p,[0,o*.46,0]);e.face([t,l,f],q(h,.88),d,u,[[.5,0],[0,.5],[.5,.48]]),e.face([l,n,f],q(h,.93),d,u,[[0,.5],[.5,1],[.5,.48]]),e.face([t,f,s],q(h,1.04),d,u,[[.5,0],[.5,.48],[1,.5]]),e.face([f,n,s],q(h,1.08),d,u,[[.5,.48],[.5,1],[1,.5]])}function Le(e,t,n,a,o,h,u,d,p,l){const s=T(n),f=T(n+Math.PI/2),r=c=>x(t,x(z(s,a*c),[0,o*Math.sin(c*Math.PI*.96)-h*c*c,0])),i=Array.from({length:6},(c,v)=>r(v/5));B(e,i,[.008,.007,.006,.005,.003,8e-4].map(c=>c*a),q(u,.76),3,d,null,3);for(let c=0;c<p;c++){const v=(c+.7)/(p+.85),y=Math.pow(Math.sin(Math.PI*(v*.94+.018)),.76);for(const w of[-1,1]){const g=r(v+(w>0?.013:0)),C=a*l*y*(.94+.09*Math.sin(c*3.2+w)),k=x(g,x(z(f,w*C),x(z(s,C*(.32+.73*v)),[0,-C*(.32+v*.6),0])));X(e,g,k,s,a*(.017+.035*y),q(u,.84+.23*v+.05*w),d)}}}function jt(e,t,n,a,o,h){const u=F(t,n),d=o()*P,p=T(d),l=.08+.16*o(),s=Array.from({length:8},(c,v)=>{const y=v/7;return x(u,x(z(p,a*l*y*y),[0,a*y,0]))}),f=a*(.031+.006*o());B(e,s,s.map((c,v)=>f*(1.25-.47*v/7)),oe,2,t,o,8);for(let c=2;c<13;c+=2){const v=c/14,y=x(u,x(z(p,a*l*v*v),[0,a*v,0]));B(e,[y,x(y,[0,a*.023,0])],[f*(1.24-.4*v),f*(1.08-.38*v)],q(oe,1.48),2,t,o,7)}const r=s[7],i=8+Math.floor(o()*3);h.push({p:r,width:a*.87,t});for(let c=0;c<i;c++){const v=d+c*P/i+o()*.29,y=a*(.72+.21*o()),w=L(ke,Ie,o()*.5);Le(e,r,v,y,a*(.19+.12*o()),a*(.11+.21*o()),w,t,10+Math.floor(o()*4),.23)}for(let c=0;c<3;c++){const v=d+c*P/3;Le(e,r,v,a*.48,a*.33,a*.025,L(ke,Ie,.69),t,7,.21)}}function qt(e,t,n,a,o){const h=F(t,n,.012),u=5+Math.floor(o()*3),d=o()*P;for(let p=0;p<u;p++){const l=d+P*p/u+.27*o(),s=a*(.78+.34*o());Le(e,h,l,s,s*(.45+.14*o()),s*.029,L(Fe,Ie,.13+.4*o()),t,5+Math.floor(o()*3),.24)}}function It(e,t,n,a,o){const h=F(t,n),u=5+Math.floor(o()*2),d=o()*P,p=x(h,[0,a*.26,0]);B(e,[h,p],[.032*a,.024*a],[.307,.401,.156],2,t);for(let l=0;l<u;l++){const s=d+l*P/u+o()*.23,f=T(s),r=T(s+Math.PI/2),i=a*(.48+o()*.29),c=L([.078,.339,.181],[.441,.635,.236],o()*.8),v=[];for(let y=0;y<=9;y++){const w=y/9,g=.145*a*Math.sin(Math.PI*w)**.72,C=x(p,x(z(f,i*w),[0,a*(.79*w-.65*w*w),0])),k=M=>x(C,x(z(r,g*M),[0,-g*(.26+.11*Math.cos(w*26+M)),0]));if(v.push([k(-1),C,k(1)]),!!y)for(let M=0;M<2;M++){const N=v[y-1],_=v[y],b=q(c,M?.91:1.14);if(y===4+l%3&&M===l%2){e.face([N[M],N[M+1],_[M+(M===0?1:0)]],b,3,t);continue}e.face([N[M],N[M+1],_[M+1],_[M]],b,3,t,[[M*.5,(y-1)/9],[(M+1)*.5,(y-1)/9],[(M+1)*.5,w],[M*.5,w]])}}}}function Ue(e,t,n,a,o,h,u=0){const d=T(h),p=T(h+Math.PI/2),l=n*.3;for(let s=0;s<5;s++){const f=s*P/5,r=x(z(d,Math.cos(f)),z(p,Math.sin(f))),i=x(z(d,-Math.sin(f)),z(p,Math.cos(f))),c=x(t,z(r,.6*n)),v=x(c,z(i,n*.315)),y=x(c,z(i,-n*.315)),w=x(t,x(z(r,n),[0,l+u*r[0]+n*.34*Math.sin(h+f),0]));e.face([t,y,w,v],q(a,.92+.11*Math.cos(f+h)),4,o)}}function Lt(e,t,n,a,o,h){const u=[],p=[-.75,-.34,.22,.72,.95],l=[.29,.82,1,.72,.27],s=h()*P,f=Array.from({length:9},()=>.82+.3*h());for(let r=0;r<5;r++){const i=[];for(let c=0;c<9;c++){const v=s+c*P/9+.12*r,y=f[c]*l[r],w=Math.cos(v)*y,g=Math.sin(v)*y,C=p[r]+.1*Math.sin(v*3+r),k=[w*(1.1-.29*r),C*1.8,g*(1.1-.29*r)],M=Math.hypot(...k);i.push(e.vertex(x(t,[w*n,C*n*.66,g*n]),k.map(N=>N/M),q(a,.86+.08*r+.079*h()),4.3,o))}if(u.push(i),!!r)for(let c=0;c<9;c++){const v=(c+1)%9,y=u[r-1];e.index.push(y[c],y[v],i[c],i[c],y[v],i[v])}}}function Dt(e,t,n,a,o,h){const u=F(t,n),d=o()*P,p=T(d),l=x(u,x(z(p,.075*a),[0,.66*a,0]));B(e,[u,x(u,x(z(p,.095*a),[0,.33*a,0])),l],[.075*a,.057*a,.039*a],oe,2,t),h.push({p:l,width:a*.71,t});const s=7;for(let f=0;f<s;f++){const r=f/(s-1),i=d+f*2.39996,c=(.62-.36*r)*a,v=L(u,l,.62+.36*r),y=T(i),w=x(v,x(z(y,c*.59),[0,.07*a,0])),g=x(v,x(z(y,c),[0,(.23+.15*r)*a,0]));B(e,[v,w,g],[.031*a,.022*a,.008*a],oe,2,t,o,5);for(let C=0;C<4;C++){const k=i+(.85+.33*o())*(C%2?-1:1),M=(.13+.17*o())*a,N=L(w,g,.27+.52*o()),_=x(N,x(z(T(k),M),[0,.11*a,0]));B(e,[N,_],[.012*a,.004*a],oe,2,t,o,4);for(let b=0;b<8;b++){const E=o()*P,D=(.035+.125*o())*a,S=x(_,[Math.cos(E)*D,(.015+.075*o())*a,Math.sin(E)*D]);Lt(e,S,(.051+.061*o())*a,L([.429,.118,.23],[.819,.347,.441],o()),t,o)}for(let b=0;b<19;b++){const E=o()*P,D=o()*.19,S=(.11+.13*o())*Math.sqrt(o())*a,U=x(_,[Math.cos(E)*S,(D-.045)*a-.27*S,Math.sin(E)*S]);Ue(e,U,a*(.043+.045*o()),Je[Math.floor(o()*Je.length)],t,o()*P,a*.024*(o()-.35))}for(let b=0;b<3;b++){const E=x(_,x(z(T(k+b),a*.14),[0,a*.07,0]));X(e,_,E,T(k+b+1.57),a*.022,Fe,t)}}}}function Ft(e,t,n,a){const o=F(t,n,.012),h=.085+.15*a(),u=a()*P,d=5+Math.floor(a()*3);for(let p=0;p<d;p++){const l=u+p*2.41,s=h*(.47+.51*a()),f=L([.163,.324,.139],[.5,.613,.203],a()*.84);X(e,o,x(o,x(z(T(l),s),[0,s*(.43+.68*a()),0])),T(l+Math.PI/2),s*.14,f,t)}if(!(a()>.4))for(let p=0;p<2;p++){const l=x(o,[(a()-.5)*h,h*(.74+a()*.64),(a()-.5)*h]);B(e,[o,l],[.004,.002],[.255,.416,.151],2,t,a,3),Ue(e,l,.025+.032*a(),a()<.48?[.959,.539,.157]:[.993,.373,.283],t,a()*P,.01)}}function Ut(e,t){for(let n=0;n<325;n++){const a=A+t()*(j-A),o=t()<.84?1:-1,h=o*(I(a)+.016),u=F(a,h,-.04),d=.2+.68*t()**1.9,p=.031+.04*t(),l=[];for(let s=0;s<=7;s++){const f=s/7,r=V(a+p*f*Math.sin(3.2*f+n),h+o*(.049+.028*Math.sin(f*8.2+n)),Ke(u,a)-d*f);if(l.push(r),s===0||t()>.75)continue;const i=T(a+(s%2?1.4:-1.46)),c=x(r,x(z(i,.035+.05*t()),[0,-.05-.04*t(),0]));X(e,r,c,T(a),.019,L(Fe,ke,.3+.26*t()),a)}B(e,l,l.map((s,f)=>.006*(1-f/9)),[.202,.284,.102],3,a,t,3)}}function Ke(e,t){return e[1]-V(t,0)[1]}function Wt(e,t){const n=Ce(682921),a=(o,h)=>{const u=I(o)-(.16+.18*n());return Math.abs(h*u-H(o))<ce(o)+.1?-h*u:h*u};for(let o=A+.38;o<j-.2;o+=1.13+.28*n()){const h=a(o,n()<.65?-1:1);jt(e,o,h,.66+.52*n(),n,t)}for(let o=A+.77;o<j-.2;o+=1.04+.61*n()){const h=a(o,n()<.43?-1:1);It(e,o,h,.58+.49*n(),n)}for(const o of[-12.4,-9.05,-4.21,-1.81,2.39,6.81,10.23,13.11])o<A||o>j||Dt(e,o,a(o,o===2.39?1:-1),o===2.39?1.26:.68+.35*n(),n,t);for(let o=A+.1;o<j-.15;o+=.265+.12*n()){const h=n()<.51?-1:1,u=a(o,h);qt(e,o,u,.25+.23*n(),n)}for(let o=0;o<1020;o++){const h=A+n()*(j-A),u=(n()*2-1)*I(h);Math.abs(u-H(h))<ce(h)+.082||Ft(e,h,u,n)}for(let o=0;o<165;o++){const h=A+n()*(j-A),u=a(h,n()<.6?1:-1),d=F(h,u),p=n()*P,l=.17+.17*n();for(let s=0;s<9;s++){const f=p+s*2.39996,r=l*(.53+.67*n()),i=T(f),c=x(d,x(z(i,r*.29),[0,r*.27,0])),v=x(d,x(z(i,r),[0,r*(.42+n()*.42),0])),y=L([.045,.222,.126],[.238,.467,.174],n());X(e,d,c,T(f+1.57),r*.061,q(y,.88),h),X(e,c,v,T(f+1.57),r*(.16+.062*n()),y,h)}}for(let o=A+.18;o<j-.1;o+=.92+.62*n()){const h=n()<.77?1:-1;for(let u=0;u<5;u++){const d=o+(n()-.5)*.15,p=h*(I(d)-.1-.18*n()),l=F(d,p),s=.12+.15*n(),f=T(n()*P),r=x(l,x(z(f,s*.26),[0,s,0]));B(e,[l,x(l,[0,s*.52,0]),r],[.007,.005,.002],q(ke,.89),2,d,n,4);for(let i=0;i<5;i++){const c=i*P/5+u,v=T(c),y=.045+.046*n(),w=x(r,x(z(v,y),[0,y*(.3+.76*n()),0]));X(e,r,w,T(c+Math.PI/2),y*.34,i%2?[.92,.236,.166]:[.98,.43,.245],d,4)}Ue(e,r,.019,[.972,.686,.183],d,u,.003)}}for(let o=A+.08;o<j;o+=.27+.72*n()){const h=n()<.8?1:-1,u=.18+.29*n(),d=I(o);for(let p=0;p<7;p++){const l=o+(n()-.5)*.094,s=u*(.38+.9*n()),f=[];for(let r=0;r<=7;r++){const i=r/7,c=(p-3)*.014*i+.015*Math.sin(i*7+p),v=V(l+c,h*(d+.036+.108*Math.sin(i*2.85)),Ke(F(l,h*d),l)-s*i+.03);if(f.push(v),r===0)continue;const y=l+(r%2?1.33:-1.33),w=T(y),g=x(v,x(z(w,.055+.054*n()),[0,-.045-.054*n(),0]));X(e,v,g,T(y+1.57),.027+.015*n(),L([.075,.256,.12],[.296,.458,.175],n()),o)}B(e,f,f.map((r,i)=>.007*(1-i/9)),[.132,.261,.111],3,o,n,3)}}Ut(e,n)}const Qe=[-13.14,-11.3,-8.06,-6.18,-3.33,-1.05,.33,1.43,3.53,5.64,7.78,9.95,12.1,13.94];function Ze(e){const t=e-.036,n=F(e,I(e),.015),a=e-P,o=Me(e)+I(e),h=Math.min(I(a)-.06,Math.max(H(a),o-Me(a)-.07)),u=F(t-P,h,.024);return{lip:n,impact:u,landing:h}}function Gt(e){for(const t of Qe){const n=H(t),a=I(t),{lip:o,impact:h}=Ze(t),u=[];for(let d=0;d<=33;d++){const p=d<9?d/9:1+(d-9)/24,l=p<1,s=Math.max(0,p-1),f=(t===1.43?.075:.033)*(l?1+.35*Math.sin(p*Math.PI):.88-.23*s+.38*s**3);if(u.push(Array.from({length:14},(r,i)=>{const c=i/13,v=t+f*(2*c-1)+.04*Math.sin(Math.min(1,p)*3.1);let y;if(l)y=F(v,n+(a-n)*p,.021);else{const w=v-.036*s+.008*Math.sin(s*11+t)*(s+.2),g=Me(t)+a,C=Math.hypot(h[0],h[2]),k=g+(C-g)*s**1.4+.132*(1-Math.exp(-9*s))*(1-s),M=o[1]+(h[1]-o[1])*s+.013*Math.sin(c*18+p)*s;y=[Math.cos(w)*k,M,Math.sin(w)*k]}return e.vertex(y,l?[0,1,0]:[Math.cos(v),.18,Math.sin(v)],[1,1,1],6,t,c,p)})),d)for(let r=0;r<13;r++){const i=u[d-1][r],c=u[d][r],v=u[d][r+1],y=u[d-1][r+1];e.index.push(i,c,v,i,v,y)}}}}function Rt(e){const t=Ce(502999);for(let n=0;n<1950;n++){const a=A+(j-A)*t(),o=H(a)+(t()-.5)*.4,h=V(a,o,.045),u=t(),d=t()*P,p=[];for(let l=0;l<=11;l++){const s=l/11;if(p.push([-1,1].map(f=>e.vertex(h,[0,1,0],[f,u,o],7,a,d,s))),l){const[f,r]=p[l-1],[i,c]=p[l];e.index.push(f,i,c,f,c,r)}}}}function Vt(){const e=Ce(92585),t=[],n=[],a=[],o=[];function h(u,d,p,l){const s=e(),f=e()*P,r=t.length/3;for(const[i,c]of[[-1,-1],[1,-1],[1,1],[-1,1]])t.push(...u),a.push(i,c),n.push(d,s,f,p+l);o.push(r,r+1,r+2,r,r+2,r+3)}for(let u=0;u<7100;u++){const d=A+(j-A)*e(),p=H(d)+(e()-.5)*.42;h(V(d,p,.115),d,u<5450?0:4,u<5450?.006+.015*e()**1.6:.075+.12*e())}for(let u=0;u<780;u++){const d=A+(j-A)*e(),p=(2*e()-1)*I(d);h(F(d,p,.15+e()*.85),d,1,.006+.01*e())}for(let u=0;u<1650;u++){const d=A+(j-A)*e(),p=(2*e()-1)*I(d)*1.74;h(F(d,p,.12+e()*1.2),d,2,.004+.005*e())}for(const u of Qe){const{impact:d}=Ze(u);for(let p=0;p<81;p++)h(d,u,3,.006+.01*e())}return new De({attributes:{position:{data:new Float32Array(t)},corner:{size:2,data:new Float32Array(a)},seed:{size:4,data:new Float32Array(n)}},index:new Uint32Array(o)})}const We=`
float h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float field(vec2 p){vec2 q=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(q),h2(q+vec2(1.,0.)),f.x),mix(h2(q+vec2(0.,1.)),h2(q+vec2(1.,1.)),f.x),f.y);}
float front(float t){return atan(sin(.54*t-.88-uCycle.x),cos(.54*t-.88-uCycle.x));}
float burn(float d){return smoothstep(-1.19,-.64,d)*(1.-smoothstep(.025,.16+uCycle.w*.11,d));}
`,Bt=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 uCycle,uWeather;
out vec3 vP,vN,vPaint;out vec4 vSpec;out float vDepth;
${We}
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
}`,Ot=`
in vec3 vP,vN,vPaint;in vec4 vSpec;in float vDepth;
uniform vec4 uCycle,uWeather;uniform vec3 cameraPosition;out vec4 outColor;
${We}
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
}`,Ht=`
in vec3 position;in vec2 corner;in vec4 seed;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform vec4 uCycle,uWeather;out vec2 vUv;out float vEnergy,vType,vTint;
${We}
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
}`,$t=`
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
}`,Xt=`
in vec3 position;out vec2 vPlane;
void main(){vPlane=position.xy;gl_Position=vec4(position.xy,.99998,1.);}
`,Yt=`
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
}`;function Jt(){const e=new Oe,t=[],n={value:[0,0,.72,.2]},a={value:[.36,0,0,0]},o={value:[1.6,0,0,0]},h={uCycle:n,uWeather:a},u=Se({vertex:Bt,fragment:Ot,uniforms:h,cull:"none"});function d(c,v,y){const w=new Oe(v,y);w.name=c,w.cull=!1,e.add(w),t.push(v)}d("Hazy ridges behind the caldera",new De({attributes:{position:{data:[-1,-1,0,3,-1,0,-1,3,0]}}}),Se({vertex:Xt,fragment:Yt,uniforms:{uSky:o},cull:"none",depthWrite:!1}));const p=new qe,l=new qe,s=new qe,f=[];Wt(s,f),St(p,l),Tt(p,f),d("Mossy banks and a break of columnar basalt",p.geometry(),u),Gt(l),Rt(l),d("A spiral riverbed, a wave of lava and overflow spillways",l.geometry(),u),d("A fern grove, palms and flowering trees",s.geometry(),u),d("Lava spray, embers and pollen drifting in the air",Vt(),Se({vertex:Ht,fragment:$t,uniforms:h,cull:"none",blend:"alpha",depthWrite:!1}));const r={fov:31.8,near:.12,far:45,position:[.4,3.6,10.16],lookAt:[0,.2,0]};function i(c={},v=0,y=1.62,w){const g=c.phase??0,C=(c.orbit??0)+.035,k=c.zoom??.52;if(n.value=[g,v,c.heat??.72,c.eruption??.2],a.value=[c.rain??.36,c.season??0,0,0],o.value=[y,C,0,0],!w)return;const M=Math.max(1,1.04/Math.max(.38,y)),N=(11.8-k*3.5)*M,_=.2+.61*Math.sin(g+.1),b=_+N*(.366+.036*Math.cos(C)+(c.tilt??0)*.37);w.place([N*Math.sin(C),b,N*Math.cos(C)],[0,_,0])}return{root:e,camera:r,lighting:{background:"#152b30"},lens:{exposure:1,bloom:.21,threshold:.97,levels:4},update:i,dispose(){for(const c of t)c.dispose()}}}const ae=2*Math.PI,Kt=e=>Math.min(1,Math.max(0,e)),se=[{name:"Garden",heat:.64,rain:.28},{name:"Monsoon",heat:.33,rain:.95},{name:"Red ember",heat:.97,rain:.07}];function Qt(){return{time:0,phase:0,heat:se[0].heat,rain:se[0].rain,eruption:0,pulseAge:-1,orbit:0,tilt:0,zoom:.46,season:0,rotating:!0,paused:!1}}function Zt(e,t){if(e.paused||t<=0||!Number.isFinite(t))return e;const n=Math.min(t,.1);let a=e.pulseAge<0?-1:e.pulseAge+n;a>=8&&(a=-1);const o=a<0?0:Math.min(1,.12+a*2.2)*Math.exp(-Math.max(0,a-1.7)*.61);return{...e,time:e.time+n,pulseAge:a,eruption:o,phase:(e.phase+n*(.17+.24*e.heat+.55*o)*(1-.33*e.rain))%ae,orbit:e.rotating?(e.orbit+n*.054)%ae:e.orbit}}function en(e,t,n){if(t==="climate"&&Number.isInteger(n)&&se[n]){const a=se[n];return{...e,season:n,heat:a.heat,rain:a.rain}}return t==="erupt"?{...e,paused:!1,pulseAge:0,eruption:.12}:t==="rotate"?{...e,rotating:!e.rotating}:t==="pause"?{...e,paused:!e.paused}:t==="resetView"?{...e,zoom:.46,orbit:0,tilt:0,rotating:!0}:Number.isFinite(n)?t==="tilt"?{...e,tilt:Math.max(-1,Math.min(1,n))}:t==="orbit"?{...e,orbit:(n%ae+ae)%ae,rotating:!1}:["heat","rain","zoom"].includes(t)?{...e,[t]:Kt(n)}:e:e}function rn({children:e}={}){return mt(()=>{const t=$e(Qt()),n=$e(!1),a=_t("caldera");let o=null,h=null,u=null;function d(){a.wake(),a.sync(t.get(),Xe.peek()||document.hidden||!!Te.peek())}function p(m){const R=document.hidden||!!Te.peek();R||t.set(Zt(t.get(),m)),a.sync(t.get(),R||Xe.peek())}function l(m){m.button!==0||!m.isPrimary||o||(m.currentTarget.setPointerCapture(m.pointerId),o={id:m.pointerId,x:m.clientX,y:m.clientY,orbit:t.get().orbit,tilt:t.get().tilt,width:m.currentTarget.clientWidth,height:m.currentTarget.clientHeight})}function s(m){if(o?.id!==m.pointerId)return;const R=m.clientX-o.x;Math.abs(R)>2&&i("orbit",o.orbit-R/o.width*4.3);const ve=m.clientY-o.y;Math.abs(ve)>2&&i("tilt",o.tilt+ve/o.height*2.4)}function f(m){o?.id===m.pointerId&&(o=null)}function r(m){if(m.key==="Escape"&&n.get()){n.set(!1);return}Te.peek()||!m.target.closest(".field-input")||((m.key==="ArrowLeft"||m.key==="ArrowRight")&&(m.preventDefault(),i("orbit",t.get().orbit+(m.key==="ArrowRight"?.11:-.11))),(m.key==="ArrowUp"||m.key==="ArrowDown")&&(m.preventDefault(),i("tilt",t.get().tilt+(m.key==="ArrowUp"?.1:-.1))),m.code==="Space"&&(m.preventDefault(),m.repeat||i("pause")),m.key==="Enter"&&!m.repeat&&(m.preventDefault(),i("erupt")))}function i(m,R){t.set(en(t.get(),m,R)),m==="erupt"?a.burst():a.wake()}const c=Et({builder:Jt,picture:t,clock:xe(()=>t.get().time),label:"Lava, waterfalls and plants on a spiral basalt garden"}),v=document.createElement("div");v.className="field-input",v.setAttribute("tabindex","0"),v.setAttribute("role","group"),v.setAttribute("aria-label","Turn the garden. Arrow keys turn it, Enter starts an eruption, Space pauses."),v.addEventListener("pointerdown",m=>{l(m)}),v.addEventListener("pointermove",m=>{s(m)}),v.addEventListener("pointerup",m=>{f(m)}),v.addEventListener("pointercancel",m=>{f(m)}),v.addEventListener("lostpointercapture",m=>{f(m)});const y=document.createElement("i"),w=Z(()=>t.get().paused?"Paused":t.get().pulseAge>=0?"Eruption":"Lava flowing"),g=document.createElement("span");g.className="field-stamp",g.setAttribute("role","status"),g.appendChild(y),g.appendChild(w);const C=Z(()=>t.get().paused?"▶":"Ⅱ"),k=document.createElement("span");k.setAttribute("aria-hidden","true"),k.appendChild(C);const M=document.createElement("button");M.className="field-icon",J(()=>{ee(M,"aria-label",t.get().paused?"Resume":"Pause")}),J(()=>{ee(M,"title",t.get().paused?"Resume":"Pause")}),M.addEventListener("click",m=>{i("pause")}),M.appendChild(k);const N=document.createElement("span");N.className="ico expand";const _=document.createElement("button");_.className="field-icon",J(()=>{ee(_,"aria-label",n.get()?"Show the controls":"Enlarge the scene")}),J(()=>{ee(_,"title",n.get()?"Show the controls":"Enlarge the scene")}),_.addEventListener("click",m=>{n.set(!n.get())}),_.appendChild(N);const b=document.createElement("div");b.className="field-view-tools",b.appendChild(M),b.appendChild(_);const E=document.createElement("div");E.className="field-top",E.appendChild(g),E.appendChild(b);const D=document.createTextNode("Drag to walk round the garden"),S=document.createElement("span");S.className="hint",S.appendChild(D);const U=Z(()=>String(Math.floor(t.get().time/60)).padStart(2,"0")),W=document.createTextNode(":"),G=Z(()=>String(Math.floor(t.get().time)%60).padStart(2,"0")),Y=document.createElement("span");Y.className="field-clock",Y.appendChild(U),Y.appendChild(W),Y.appendChild(G);const K=document.createElement("div");K.className="field-caption",K.appendChild(S),K.appendChild(Y);const $=document.createElement("div");$.className="field-view",$.appendChild(c),$.appendChild(v),$.appendChild(E),$.appendChild(K);const _e=document.createTextNode("Volcanic diorama"),Ee=document.createElement("div");Ee.className="field-kicker",Ee.appendChild(_e);const et=document.createTextNode("Ember "),tt=document.createElement("br"),nt=document.createTextNode("Garden"),Ge=document.createElement("em");Ge.appendChild(nt);const ie=document.createElement("h1");ie.appendChild(et),ie.appendChild(tt),ie.appendChild(Ge);const ot=document.createTextNode("Wake the lava, call the rain. Follow water and fire round to the far side of the spiral."),Re=document.createElement("p");Re.appendChild(ot);const re=document.createElement("header");re.appendChild(Ee),re.appendChild(ie),re.appendChild(Re);const at=document.createTextNode("Climate"),Ve=document.createElement("h2");Ve.appendChild(at);const ct=yt(()=>se,null,(m,R)=>{const ve=Z(()=>m.get().name),me=document.createElement("button");return J(()=>{ee(me,"aria-pressed",t.get().season===R.get()?"true":"false")}),me.addEventListener("click",tn=>{i("climate",R.get())}),me.appendChild(ve),kt(me)}),ze=document.createElement("div");ze.className="field-segment",ze.appendChild(ct);const le=document.createElement("div");le.className="field-section wide",le.appendChild(Ve),le.appendChild(ze);const st=je({name:"Heat of the flow",amount:xe(()=>t.get().heat),change:m=>i("heat",m)}),it=je({name:"Rain",amount:xe(()=>t.get().rain),change:m=>i("rain",m)}),rt=document.createTextNode("Start an eruption "),lt=document.createTextNode("↗"),Pe=document.createElement("span");Pe.setAttribute("aria-hidden","true"),Pe.appendChild(lt);const te=document.createElement("button");te.className="field-main",te.addEventListener("click",m=>{i("erupt")}),te.appendChild(rt),te.appendChild(Pe);const Ae=document.createElement("div");Ae.className="field-section wide",Ae.appendChild(te);const dt=je({name:"Closeness",amount:xe(()=>t.get().zoom),change:m=>i("zoom",m)}),ft=document.createTextNode("Turn by itself"),de=document.createElement("button");J(()=>{ee(de,"aria-pressed",t.get().rotating?"true":"false")}),de.addEventListener("click",m=>{i("rotate")}),de.appendChild(ft);const pt=document.createTextNode("First view"),Ne=document.createElement("button");Ne.addEventListener("click",m=>{i("resetView")}),Ne.appendChild(pt);const fe=document.createElement("div");fe.className="field-buttons",fe.appendChild(de),fe.appendChild(Ne);const pe=document.createElement("div");pe.className="field-section wide",pe.appendChild(dt),pe.appendChild(fe);const ut=document.createTextNode("Where the lava front is"),Be=document.createElement("span");Be.appendChild(ut);const ht=Z(()=>String(Math.round(t.get().phase*180/Math.PI)%360).padStart(3,"0")),vt=document.createTextNode("°"),ue=document.createElement("output");ue.className="field-number",ue.appendChild(ht),ue.appendChild(vt);const he=document.createElement("div");he.className="field-read",he.appendChild(Be),he.appendChild(ue);const O=document.createElement("aside");O.className="field-controls",O.setAttribute("aria-label","Garden controls"),O.appendChild(re),O.appendChild(le),O.appendChild(st),O.appendChild(it),O.appendChild(Ae),O.appendChild(pe),O.appendChild(he);const Q=document.createElement("article");return J(()=>xt(Q,"field-work caldera"+(n.get()?" immersed":""))),Q.setAttribute("data-world","caldera"),Q.appendChild($),Q.appendChild(O),wt(()=>{u=zt(document.querySelector(".caldera .field-input"),()=>t.get().zoom,m=>i("zoom",m),()=>{o=null}),h=Ct(p),window.addEventListener("keydown",r),window.addEventListener("clarity-sound",d),document.addEventListener("visibilitychange",d)}),gt(()=>{u?.(),h?.(),a.dispose(),window.removeEventListener("keydown",r),window.removeEventListener("clarity-sound",d),document.removeEventListener("visibilitychange",d)}),Q.__clarity_ai__={component:"Experience",readable:{garden:()=>{const m=He(t.get());return ye({type:"read",component:"Experience",field:"garden",value:m}),m}},snapshot:()=>{const m={garden:He(t.get())};return ye({type:"snapshot",component:"Experience",value:m}),m},read(m){if(Object.prototype.hasOwnProperty.call(this.readable,m))return this.readable[m]();Mt("Experience",m,"read")},actionable:{change:(...m)=>(ye({type:"act",component:"Experience",action:"change",args:m}),bt(()=>i(...m)))},act(m,...R){if(Object.prototype.hasOwnProperty.call(this.actionable,m))return this.actionable[m](...R);throw ye({type:"unknown_action",component:"Experience",action:m}),new Error("[Clarity AI] Unknown action '"+m+"' on Experience. Declared: change")},params:{change:["id","value"]},batch(m){return m(this)},forbidden:[]},Q},"Experience")}export{rn as Experience,rn as default};
