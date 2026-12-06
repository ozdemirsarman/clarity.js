import{N as Y,$ as fn,G as tt,r as ye,a0 as zt,a as hn,s as ve,e as S,c as Xe,g as ke,b as J,f as _t,d as $e,u as mn,i as vn,j as gn,l as le,x as Je,m as xn,y as He,z as Ct,h as ge,A as wn}from"./Scene-DoSXU_Wf.js";import{S as yn}from"./Space-rUtInjue.js";import{l as Mn,S as bn,a as kn,p as Pn,f as at,s as zn}from"./studies-z9FJigGx.js";import{b as _n}from"./zoom-CkfOS-ea.js";import{m as Et,s as Cn}from"./exhibits-CBQ6lAdf.js";import{m as En}from"./volume-D8ZISMwW.js";import{a as Ye,r as Fn}from"./audio-C4-km5kM.js";import"./passes-BX7BgYP9.js";import"./particles-BeuKmXQO.js";const Ln=Math.PI*2,ee=(e,t,i)=>Math.min(i,Math.max(t,e)),_e=e=>Math.atan2(Math.sin(e),Math.cos(e)),we=(e,t)=>Math.hypot(e.x-t.x,e.z-t.z),Ne=(e,t,i,o)=>e+(t-e)*(1-Math.exp(-i*o)),Ft=7.5,qe=[{phase:.18,rest:.54,x:.76,z:.17},{phase:.68,rest:.54,x:.76,z:-.17},{phase:0,rest:-.55,x:-.35,z:.18},{phase:.5,rest:-.55,x:-.35,z:-.18}],ut=e=>.86+.29*e,Wt=e=>.62-.08*e,Rt=e=>.44+1.1*e+.62*e*e,Vt=Array.from({length:40},(e,t)=>{const i=Ln*t/40;return{x:2.85*Math.sin(i),z:1.74*(1-Math.cos(i))}});function Bt(e,t,i,o,r,n,a){const s=qe[r],c=s.rest+o*(s.x-s.rest);return{id:a,foot:r,t:n,heading:i,x:e+Math.cos(i)*c-Math.sin(i)*s.z,z:t+Math.sin(i)*c+Math.cos(i)*s.z}}function An(){const t=Rt(.44),i=[],o=2.31;for(let r=0;r<3;r++)for(const n of[2,0,3,1]){const a=(r+qe[n].phase-o)*ut(.44)/t;if(a>0)continue;const s=a*t/2.85,c=Math.atan2(1.74*Math.sin(s),2.85*Math.cos(s));i.push(Bt(2.85*Math.sin(s),1.74*(1-Math.cos(s)),c,1,n,a,i.length+1))}return{time:0,x:0,z:0,heading:0,stride:o,pace:.44,velocity:t,activity:1,charge:0,palette:0,look:.08,orbit:0,tilt:0,zoom:.5,view:0,paused:!1,mode:"wander",status:"Roaming",lure:null,route:[],prints:i,footfalls:i.length,pulses:0,found:0,laps:0,trailStarted:!1,waypoint:1,sniffUntil:-1,sniff:0,along:0,approach:!1,spin:0}}function Dt(e){return e&&Number.isFinite(e.x)&&Number.isFinite(e.z)?{x:ee(e.x,-6.5,6.5),z:ee(e.z,-6.5,6.5)}:null}function Nn(e){if(!Array.isArray(e))return[];const t=[];for(const r of e){const n=Dt(r);n&&(!t.length||we(t.at(-1),n)>=.14)&&t.push(n)}if(t.length>2&&we(t[0],t.at(-1))<.16&&t.pop(),t.length<=32)return t;const i=[0];for(let r=1;r<t.length;r++)i.push(i[r-1]+we(t[r-1],t[r]));let o=1;return Array.from({length:32},(r,n)=>{const a=n*i.at(-1)/31;for(;i[o]<a&&o<i.length-1;)o++;const s=(a-i[o-1])/(i[o]-i[o-1]);return{x:t[o-1].x+(t[o].x-t[o-1].x)*s,z:t[o-1].z+(t[o].z-t[o-1].z)*s}})}const Lt=new WeakMap;function je(e){let t=Lt.get(e);if(!t){const i=[0];for(let o=1;o<e.length;o++)i.push(i[o-1]+we(e[o-1],e[o]));t={at:i,total:Math.max(1e-6,i.at(-1)+we(e.at(-1),e[0]))},Lt.set(e,t)}return t}const dt=(e,t)=>(e%t+t)%t;function pt(e,t,i){let o=e.length-1;for(;o>0&&t.at[o]>i;)o--;return o}function Ze(e,t){const i=je(e);t=dt(t,i.total);const o=pt(e,i,t),r=e[o],n=e[(o+1)%e.length],a=(o+1<e.length?i.at[o+1]:i.total)-i.at[o],s=a>1e-9?(t-i.at[o])/a:0;return{x:r.x+(n.x-r.x)*s,z:r.z+(n.z-r.z)*s}}function qn(e,t,i,o=.25,r=1.2){const n=je(t);let a=null;for(let s=0;s<t.length;s++){const c=t[s],l=t[(s+1)%t.length],f=l.x-c.x,u=l.z-c.z,d=(s+1<t.length?n.at[s+1]:n.total)-n.at[s],h=d>1e-9?ee(((e.x-c.x)*f+(e.z-c.z)*u)/(f*f+u*u),0,1):0,v=n.at[s]+h*d;let m=dt(v-i,n.total);if(m>n.total-o&&(m-=n.total),m>r||m<-o)continue;const x=Math.hypot(e.x-(c.x+f*h),e.z-(c.z+u*h))+.05*Math.max(0,m);(!a||x<a.gap)&&(a={gap:x,forward:m})}return a?Math.max(0,a.forward):0}function jn(e,t){const i=je(t);let o=0,r=1/0;for(let n=0;n<t.length;n++){const a=t[n],s=t[(n+1)%t.length],c=s.x-a.x,l=s.z-a.z,f=c||l?ee(((e.x-a.x)*c+(e.z-a.z)*l)/(c*c+l*l),0,1):0,u=Math.hypot(e.x-(a.x+c*f),e.z-(a.z+l*f));u<r&&(r=u,o=i.at[n]+f*((n+1<t.length?i.at[n+1]:i.total)-i.at[n]))}return o}const At=new WeakMap;function Ot(e){if(e.length<5)return e;let t=At.get(e);if(!t){const i=e.length;t=e.map((o,r)=>{const n=e[(r-1+i)%i],a=e[(r+1)%i];return{x:.5*o.x+.25*(n.x+a.x),z:.5*o.z+.25*(n.z+a.z)}}),At.set(e,t)}return t}function Gt(e){const t=e.route.length?Ot(e.route):Vt;e.mode=e.route.length?"trail":"wander",e.status=e.route.length?"Following trail":"Roaming",e.along=jn(e,t),e.waypoint=pt(t,je(t),e.along),e.approach=!1,e.lure=null,e.sniffUntil=-1}function In(e,t,i){const o={...e};if(t==="lure"){const r=Dt(i);if(!r)return e;o.lure=r,o.mode="lure",o.status="Following light",o.sniffUntil=-1,o.charge=1,o.pulses++}else if(t==="route"){const r=Nn(i);if(r.length<2)return e;o.route=r,o.waypoint=0,o.along=0,o.approach=!0,o.laps=0,o.trailStarted=!1,o.mode="trail",o.status="Following trail",o.sniffUntil=-1,o.lure=null,o.charge=1,o.pulses++}else if(t==="clear")o.route=[],o.laps=0,o.trailStarted=!1,Gt(o);else if(t==="pause")o.paused=typeof i=="boolean"?i:!o.paused;else if(t==="pulse")o.charge=1,o.pulses++;else if(Number.isFinite(i))if(t==="pace"||t==="zoom")o[t]=ee(i,0,1);else if(t==="view"||t==="palette")o[t]=ee(Math.round(i),0,2);else if(t==="tilt")o.tilt=ee(i,-1,1);else if(t==="orbit")o.orbit=_e(i);else return e;else return e;return o}function Tn(e,t){const i=e.x,o=e.z,r=e.heading,n=e.stride;e.time+=t,e.charge*=Math.exp(-2.5*t),e.status==="Investigating"&&e.time>=e.sniffUntil&&Gt(e);const a=e.route.length?Ot(e.route):Vt;let s=e.lure,c=1/0;if(e.mode!=="lure"){const N=je(a);if(e.approach&&(s=a[0],we(e,s)<.3&&(e.approach=!1,e.along=0,e.trailStarted=!0)),!e.approach){const j=e.along;e.along=dt(j+qn(e,a,j),N.total),e.along<j-N.total/2&&e.mode==="trail"&&e.laps++,e.waypoint=(pt(a,N,e.along)+1)%a.length;const A=.3+.45*e.velocity,L=Ze(a,e.along),E=Ze(a,e.along+A/2),W=Ze(a,e.along+A),q=Math.abs(_e(Math.atan2(W.z-E.z,W.x-E.x)-Math.atan2(E.z-L.z,E.x-L.x)));s=Ze(a,e.along+A*(1-.65*Math.min(1,q/Math.PI))),c=q>.001?2.1*(A/2)/q:1/0}}const l=we(e,s),f=l<.045?r:Math.atan2(s.z-e.z,s.x-e.x),u=_e(f-r),d=2.35+1.6*Math.min(1,Math.abs(u));e.spin=Ne(e.spin||0,ee(u*6,-d,d),16,t),e.heading=_e(r+e.spin*t),e.mode==="lure"&&e.sniffUntil<0&&l<.88&&Math.abs(u)<.22&&(e.status="Investigating",e.sniffUntil=e.time+2.65,e.found++,e.charge=.85);const h=e.status==="Investigating",v=e.mode==="lure"?ee((l-.81)*2.8,.1,1):1,m=e.mode==="lure"?Math.max(.035,Math.cos(u)):.3+.7*Math.max(0,Math.cos(u)),x=h?0:Math.min(Rt(e.pace),Math.max(.35,c))*v*m;e.velocity=Ne(e.velocity,x,x<e.velocity?7.5:3.8,t),e.activity=Ne(e.activity,ee(e.velocity/.35,0,1),8,t),e.sniff=Ne(e.sniff,h?1:0,4,t);const w=e.lure?ee(u*1.65,-1,1):.19*Math.sin(.93*e.time)+.07*Math.cos(.46*e.time);e.look=Ne(e.look,w,5,t);const g=e.velocity*t,y=r+.5*_e(e.heading-r);e.x+=Math.cos(y)*g,e.z+=Math.sin(y)*g,e.stride+=g/ut(e.pace);for(let N=0;N<qe.length;N++){const j=qe[N].phase,A=Math.floor(n-j)+1+j;if(A>e.stride||e.activity<.13)continue;const L=(A-n)/(e.stride-n),E=Bt(i+L*(e.x-i),o+L*(e.z-o),r+L*_e(e.heading-r),e.activity,N,e.time-(1-L)*t,++e.footfalls);e.prints=[...e.prints,E]}}function Un(e,t){if(e.paused||!Number.isFinite(t)||t<=0)return e;const i={...e},o=Math.min(.25,t),r=Math.max(1,Math.ceil(o*120-1e-8));for(let n=0;n<r;n++)Tn(i,o/r);return i.prints[0]?.t<i.time-Ft&&(i.prints=i.prints.filter(n=>n.t>=i.time-Ft)),i}const Nt=Math.PI*2,ie=(e,t,i)=>Math.max(t,Math.min(i,e)),lt=e=>e*e*(3-2*e),xe=qe,Ke=xe.map((e,t)=>{const i=e.z;return t<2?[[.42,.79,i*.83],[.32,.515,i],[.5,.171,i],[e.rest,.065,i]]:[[-.57,.785,i*.82],[-.34,.515,i],[-.69,.271,i],[e.rest,.065,i]]}),Ce=[[-.73,.79,0],[-.91,.78,.01],[-1.08,.684,.04],[-1.26,.55,.07],[-1.44,.443,.109],[-1.62,.431,.13],[-1.78,.513,.128],[-1.88,.64,.107]],Pe=Ce,se={legs:2,tail:18,ears:26,count:28};function Sn(e,t,i,o=1){const r=xe[e],n=((t-r.phase)%1+1)%1,a=Wt(i),s=ut(i),c=n<a?n:a*(1-lt((n-a)/(1-a))),l=n<a?0:Math.sin(Math.PI*(n-a)/(1-a))**1.52;return[r.rest+o*(r.x-r.rest-s*c),.065+o*l*(.118+.157*i),r.z]}function Wn(){const e=new Y,t=[],i=new Float32Array(se.count*16);function o(u){const d=new Y;e.add(d),t.push(d),d.position=u.slice();const h=(t.length-1)*16;i[h]=i[h+5]=i[h+10]=i[h+15]=1,i[h+12]=-u[0],i[h+13]=-u[1],i[h+14]=-u[2]}o([0,.74,0]),o([.555,.884,0]);for(const u of Ke)for(const d of u)o(d);for(const u of Ce)o(u);for(const u of[1,-1])o([.74,1.186,.146*u]);const r=new fn(t,i),n=xe.map(u=>[u.rest,.065,u.z]),a=xe.map(()=>null),s=xe.map(()=>[0,0]),c=xe.map(()=>-1);function l(u,d,h,v,m){const x=t[u];x.position=v,x.rotation=[0,0,Math.atan2(m[1]-v[1],m[0]-v[0])-Math.atan2(h[1]-d[1],h[0]-d[0])]}function f(u){const d=u.time||0,h=u.stride||0,v=ie(u.pace??.42,0,1),m=ie(u.activity??1,0,1),x=Nt*h,w=1-m,g=ie(u.look||0,-1,1),y=m*(.014+.021*v)*Math.cos(x*2+.36)+w*.008*Math.sin(d*2.1),N=m*(.02+.028*v)*Math.sin(x*2+.25);t[0].position=[0,.74+y,0],t[0].rotation=[.021*m*Math.sin(x),0,N*.35];const j=[.555+m*.016*Math.sin(2*x),.884+.6*y,.01*m*Math.sin(x)],A=ie(u.sniff||0,0,1),L=ie(u.observerTurn||0,-.42,.42)*(1-.78*Math.abs(g))-.27*g+.022*Math.sin(d*.72),E=-.028+m*.019*Math.cos(x*2)+.012*Math.sin(d*1.71)-A*(.54+.054*Math.sin(d*6.2));t[1].position=j,t[1].rotation=[m*.01*Math.sin(x),L,E];const W=Number.isFinite(u.x)&&Number.isFinite(u.z)&&Number.isFinite(u.heading),q=Math.cos(u.heading||0),_=Math.sin(u.heading||0);for(let M=0;M<4;M++){const C=Ke[M],b=((h-xe[M].phase)%1+1)%1,k=Wt(v);let P=Sn(M,h,v,m);if(W&&m>.13&&b<k){(!a[M]||c[M]>=k||c[M]>b)&&(a[M]=[u.x+q*P[0]-_*P[2],u.z+_*P[0]+q*P[2]]);const oe=a[M][0]-u.x,Ie=a[M][1]-u.z,nt=q*oe+_*Ie,Te=-_*oe+q*Ie,Me=ie(nt-P[0],-.2,.2),Ue=ie(Te-P[2],-.14,.14);P=[P[0]+Me,P[1],P[2]+Ue],s[M]=[Me,Ue]}else if(a[M]=null,b>=k){const oe=1-lt(ie((b-k)/((1-k)*.7),0,1));P=[P[0]+s[M][0]*oe,P[1],P[2]+s[M][1]*oe]}else s[M]=[0,0];c[M]=b,n[M]=P;const R=b<=k?0:Math.sin(Math.PI*(b-k)/(1-k)),I=[C[0][0]+.025*m*Math.cos(Nt*b+.33),C[0][1]+y,C[0][2]],D=M<2?.112:.246,V=(M<2?-.37:-.6)+(M<2?-.9:-.6)*R*m,ne=[P[0]+D*Math.sin(V),P[1]+D*Math.cos(V),P[2]],re=ne[0]-I[0],K=ne[1]-I[1],B=Math.max(.001,Math.hypot(re,K)),U=M<2?.307:.354,ce=M<2?.394:.428,O=ie((U*U-ce*ce+B*B)/(2*B),0,U),$=(M<2?-1:1)*Math.sqrt(Math.max(1e-4,U*U-O*O)),pe=[I[0]+(re*O-K*$)/B,I[1]+(K*O+re*$)/B,C[1][2]],fe=se.legs+4*M;l(fe,C[0],C[1],I,pe),l(fe+1,C[1],C[2],pe,ne),l(fe+2,C[2],C[3],ne,P),t[fe+3].position=P,t[fe+3].rotation=[0,0,-.4*R*m]}let F=null;for(let M=0;M<Ce.length;M++){const C=Ce[M],b=M/(Ce.length-1),k=lt(b),P=[C[0]+k*(.125+.1*Math.sin(d*.88+1)),C[1]+y*(1-b)+k*(.143+.17*Math.sin(d*1.17-1*b)-.08*m*Math.cos(x-.7)),C[2]+k*(.22+.3*Math.sin(d*1.4-b*1.7)+.17*g)],R=t[se.tail+M];if(R.position=P,F){const I=Ce[M-1],D=t[se.tail+M-1];D.rotation=[0,Math.atan2(-(P[2]-F[2]),P[0]-F[0])-Math.atan2(-(C[2]-I[2]),C[0]-I[0]),Math.atan2(P[1]-F[1],Math.hypot(P[0]-F[0],P[2]-F[2]))-Math.atan2(C[1]-I[1],Math.hypot(C[0]-I[0],C[2]-I[2]))]}F=P}e.updateWorld();for(let M=0;M<2;M++){const C=M===0?1:-1,b=t[se.ears+M],k=t[1].world,P=.74-.555,R=1.186-.884,I=.146*C;b.position=[k[0]*P+k[4]*R+k[8]*I+k[12],k[1]*P+k[5]*R+k[9]*I+k[13],k[2]*P+k[6]*R+k[10]*I+k[14]];const D=Math.max(0,Math.cos(d*1.37+2.4*M))**18*Math.sin(d*11+M);b.rotation=[t[1].rotation[0]+C*.036*D,L+C*.069*D-.09*g,E]}e.updateWorld(),r.update()}return f({}),{skin:r,contacts:n,update:f}}const ft=2*Math.PI,de=(e,t,i)=>e+(t-e)*i,ue=(e,t,i)=>{const o=Math.max(0,Math.min(1,(i-e)/(t-e)));return o*o*(3-2*o)},Z=e=>{const t=Math.hypot(...e)||1;return e.map(i=>i/t)},Qe=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],qt=(e,t,i)=>e.map((o,r)=>de(o,t[r],i)),X=(e,t,i)=>{const o=Math.max(0,i-Math.abs(e-t));return Math.min(e,t)-o*o/(4*i)},te=(e,t,i,o,r,n)=>(Math.sqrt(e*e/(o*o)+t*t/(r*r)+i*i/(n*n))-1)*Math.min(o,r,n),ze=(e,t,i,o,r,n,a,s=1)=>{const c=r[0]-o[0],l=r[1]-o[1],f=(r[2]-o[2])*s,u=e-o[0],d=t-o[1],h=(i-o[2])*s,v=Math.max(0,Math.min(1,(u*c+d*l+h*f)/(c*c+l*l+f*f)));return Math.sqrt((u-v*c)**2+(d-v*l)**2+(h-v*f)**2)-de(n,a,v)},Rn=[.422,.745,0],Vn=[.675,1.048,0];function H(e,t,i){const o=Math.abs(i);let r=2;if(t>.36&&e<.8){const n=.025*Math.cos((e+.08)*3.05);r=te(e+.035,t-.726-n,i,.618,.239,.213),r=X(r,te(e-.302,t-.705,i,.307,.271,.218),.055),r=X(r,te(e+.529,t-.742,i,.327,.273,.225),.063),e>.18&&(r=X(r,ze(e,t,i,Rn,Vn,.2,.153,1.05),.08));const a=e>0?.135:.165;r=X(r,te(e-(e>0?.384:-.525),t-.714,o-.145,a,.225,.092),.049)}if(e>.479&&t>.81){const n=e-.765,a=t-1.072;let s=te(n-.085*a,a,i,.244,.198,.218);s=X(s,te(e-.841,t-1.004,o-.09,.156,.112,.124),.034),s=X(s,te(e-.963,t-.997,o-.071,.099,.067,.077),.018),s=X(s,te(e-.953,t-.953,i,.089,.054,.086),.018),s=X(s,ze(e,t,o,[.89,1.143,.082],[.831,1.142,.174],.036,.03),.014),s=X(s,ze(e,t,i,[.913,1.101,0],[1.03,1.025,0],.049,.034,1.2),.022),r=X(r,s,.061)}if(t<.96&&e>-.88&&e<.825){const n=e>-.032,a=Ke[n?0:2],s=n?[.105,.073,.037,.045]:[.145,.099,.05,.048];let c=ze(e,t,o,a[0],a[1],s[0],s[1],n?1.12:1.28);c=X(c,ze(e,t,o,a[1],a[2],s[1]*.96,s[2],1.08),.022),c=X(c,ze(e,t,o,a[2],a[3],s[2],s[3],1.03),.012);const l=a[3],f=e-l[0];if(t<.16){c=X(c,te(f-.026,t-.063,o-l[2],.095,.048,.057),.019);for(let u=-1;u<=1;u++)c=X(c,te(f-.077+Math.abs(u)*.012,t-.043,o-l[2]-u*.031,.048,.031,.0225),.006);c=Math.max(c,.015-t)}r=X(r,c,.059)}return r}const ht=e=>[e,0,0,0,1,0,0,0],mt=(e,t,i)=>[e,t,0,0,1-i,i,0,0];function Xt(e,t,i){if(t>.87&&e>.45){const x=ue(.49,.72,e+.46*(t-1));return mt(0,1,x)}const o=(e<-.05?2:0)+(i>=0?0:1),r=se.legs+4*o,n=Ke[o],a=t>n[1][1]?0:t>n[2][1]?1:2,s=Math.max(0,Math.min(1,(t-n[a+1][1])/(n[a][1]-n[a+1][1]))),c=de(n[a+1][0],n[a][0],s),l=de(n[a+1][2],n[a][2],s),f=o<2?.146:.193,u=Math.hypot((e-c)/f,(i-l)/(.112+.022*(o>=2))),d=1-ue(.7,1.49,u),h=(1-ue(.62,.9,t))*de(1,d,ue(.335,.426,t));if(h<=.001)return ht(0);let v=0,m=1;return t>n[1][1]-.073?(v=0,m=ue(n[1][1]-.073,n[1][1]+.073,t)):t>n[2][1]-.043?(v=1,m=ue(n[2][1]-.043,n[2][1]+.043,t)):(v=2,m=ue(.075,n[2][1]-.041,t)),[r+v,r+v+1,0,0,h*m,h*(1-m),1-h,0]}class $t{p=[];n=[];uv=[];kind=[];joints=[];weights=[];indices=[];vertex(t,i,o,r,n){const a=this.p.length/3;return this.p.push(...t),this.n.push(...i),this.uv.push(...o),this.kind.push(r),this.joints.push(n[0],n[1],n[2],n[3]),this.weights.push(n[4],n[5],n[6],n[7]),a}grid(t,i,o){const r=this.p.length/3;for(let n=0;n<=i;n++)for(let a=0;a<=t;a++)if(o(a/t,n/i),a&&n){const s=r+n*(t+1)+a;this.indices.push(s-t-2,s-t-1,s,s-t-2,s,s-1)}}tube(t,i,o,r,n=6){const a=this.p.length/3;for(let s=0;s<t.length;s++){const c=s/(t.length-1),l=t[Math.max(0,s-1)],f=t[Math.min(t.length-1,s+1)],u=Z(f.map((m,x)=>m-l[x])),d=Z(Qe(u,Math.abs(u[2])<.91?[0,0,1]:[0,1,0])),h=Qe(u,d),v=typeof r=="function"?r(c):r;for(let m=0;m<=n;m++){const x=m/n*ft,w=d.map((y,N)=>y*Math.cos(x)+h[N]*Math.sin(x)),g=t[s].map((y,N)=>y+i[s]*w[N]);if(this.vertex(g,w,[m/n,c],o,v),m&&s){const y=a+s*(n+1)+m;this.indices.push(y-n-2,y-n-1,y,y-n-2,y,y-1)}}}}geo(){const t=(o,r)=>({data:new Float32Array(o),size:r}),i=new tt({attributes:{position:t(this.p,3),normal:t(this.n,3),uv:t(this.uv,2),part:t(this.kind,1),jointIds:t(this.joints,4),weights:t(this.weights,4)},index:this.p.length/3>65535?new Uint32Array(this.indices):new Uint16Array(this.indices)});return i.bounds={center:[-.34,.75,0],radius:2.25},i}}function Bn(e){const i=[-.956,-.044,-.346],o=121,r=80,n=41,a=o*r,s=new Float32Array(o*r*n),c=new Int32Array(s.length);c.fill(-1);for(let m=0;m<n;m++)for(let x=0;x<r;x++)for(let w=0;w<o;w++)s[w+x*o+m*a]=H(i[0]+w*.0175,i[1]+x*.0175,i[2]+m*.0175);const l=[0,1,0,1,0,1,0,1],f=[0,0,1,1,0,0,1,1],u=[0,0,0,0,1,1,1,1],d=l.map((m,x)=>m+f[x]*o+u[x]*a),h=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],v=new Float32Array(8);for(let m=0;m<n-1;m++)for(let x=0;x<r-1;x++)for(let w=0;w<o-1;w++){const g=w+x*o+m*a;let y=0;for(let _=0;_<8;_++)v[_]=s[g+d[_]],v[_]<0&&(y|=1<<_);if(!y||y===255)continue;let N=0,j=0,A=0,L=0;for(const[_,F]of h){if(v[_]<0==v[F]<0)continue;const M=v[_]/(v[_]-v[F]);L++,N+=de(l[_],l[F],M),j+=de(f[_],f[F],M),A+=de(u[_],u[F],M)}const E=[i[0]+(w+N/L)*.0175,i[1]+(x+j/L)*.0175,i[2]+(m+A/L)*.0175],W=.003,q=Z([H(E[0]+W,E[1],E[2])-H(E[0]-W,E[1],E[2]),H(E[0],E[1]+W,E[2])-H(E[0],E[1]-W,E[2]),H(E[0],E[1],E[2]+W)-H(E[0],E[1],E[2]-W)]);if(c[g]=e.vertex(E,q,[0,0],0,Xt(...E)),!(!w||!x||!m))for(const[_,F,M]of[[1,o,a],[2,a,1],[4,1,o]]){if(v[0]<0==v[_]<0)continue;const C=c[g],b=c[g-F],k=c[g-F-M],P=c[g-M];Math.min(b,k,P)<0||(v[0]<0?e.indices.push(C,b,k,C,k,P):e.indices.push(C,P,k,C,k,b))}}}function it(e,t){const i=[];for(let o=0;o<=t;o++){const r=o/t,n=1-r;i.push(e[0].map((a,s)=>n**3*a+3*r*n*n*e[1][s]+3*r*r*n*e[2][s]+r**3*e[3][s]))}return i}function jt(e,t,i,o,r){e.grid(14,9,(n,a)=>{const s=n*ft,c=(a-.5)*Math.PI,l=[Math.cos(s)*Math.cos(c),Math.sin(c),Math.sin(s)*Math.cos(c)];e.vertex(t.map((f,u)=>f+l[u]*i[u]),Z(l.map((f,u)=>f/i[u])),[n,a],o,r)})}function Dn(e,t){const i=[.935,1.106,t*.151],o=ht(1),r=Z([.74,.12,t*.66]),n=Z([-.664,.055,t*.744]),a=Z(Qe(n,r)).map(c=>c*t);function s(c,l,f=0){const u=Math.max(0,1-c*c)**.82,d=l*u*(l>0?.04:.033)+.011*c,h=.024*(1-c*c)*(1-l*l)+f;return i.map((v,m)=>v+n[m]*(c*.081)+a[m]*d+r[m]*h)}e.grid(29,13,(c,l)=>{const f=2*c-1,u=2*l-1,d=Z(r.map((h,v)=>h+f*.39*n[v]+u*.42*a[v]));e.vertex(s(f,u,.005),d,[f,u*(1-f*f)+.15*f],3,o)});for(const c of[-1,1]){const l=[],f=[];for(let u=0;u<=22;u++){const d=-1+2*u/22;l.push(s(d,c,.006)),f.push(95e-5+.003*(1-d*d)*(c>0?1:.75))}e.tube(l,f,c>0?9.3:9.05,o,7)}}function On(e,t,i){const o=n=>mt(1,se.ears+i,ue(0,.65,n)),r=(n,a,s)=>{const c=(1-a)**.82,l=Math.sin(Math.PI*a),f=t*(.109+.108*a+.102*n*c-(s?0:.017)*(1-a)),u=1.083+.333*a+.016*(1-a)*(1-n*n)+.031*(1-n)*.5*(1-a),d=.035*(1-n*n)*l;return[.797-.089*a-.077*n*c-.018*n*n*c+(s?.018*c-d:-.097*c-.039*l),u,f]};for(const n of[!0,!1])e.grid(21,19,(a,s)=>{const c=2*a-1,l=r(c,s,n),f=r(Math.min(1,c+.003),s,n),u=r(c,Math.min(1,s+.003),n),d=Z(Qe(f.map((h,v)=>h-l[v]),u.map((h,v)=>h-l[v])));e.vertex(l,d.map(h=>h*(n?-t:t)),[c,s],n?2:0,o(s))});for(const n of[-1,1]){e.grid(5,23,(c,l)=>{const f=r(n,l,!0),u=r(n,l,!1),d=qt(f,u,c);d[2]+=t*n*.015*Math.sin(c*Math.PI)*(1-l),e.vertex(d,Z([.08-.8*c,.28,t*n]),[n,l],0,o(l))});const a=[],s=[];for(let c=0;c<=19;c++){const l=c/19;a.push(r(n,l,!0)),s.push(.002+(.008+.004*Math.sin(Math.PI*l))*(1-l))}e.tube(a,s,0,o,8)}for(let n=0;n<17;n++){const a=.14+n*.027,s=(n%2?1:-1)*(.88+.06*Math.sin(n)),c=r(s,a,!0),l=r(s*.45,a+.16,!0);e.tube([c,qt(c,l,.56).map((f,u)=>f+(u===0?.004:0)),l],[.001,.0012,15e-5],7,o(a),4)}}function Gn(e){const t=ht(1);for(const[i,o]of[1,-1].entries()){On(e,o,i),Dn(e,o);for(let n=0;n<9;n++){const a=Math.floor(n/3),s=n%3,c=[1.007+.009*s,.99+.016*a+.003*Math.cos(n),o*(.106+.007*s)],l=[.889+.086*Math.cos(n*1.68),.869+.026*n+.032*Math.sin(n*2.23),o*(.346+.166*((n*.618+.24)%1))],f=[c[0]+.019+.014*Math.sin(n*2),c[1]+.017+.008*Math.cos(n),o*(.169+.012*s)],u=[l[0]+.062,l[1]+.047-.008*a,o*(Math.abs(l[2])-.08)];e.tube(it([c,f,u,l],9),Array.from({length:10},(d,h)=>.00155*(1-h/9)+15e-5),5+.024*n,t,5),jt(e,c,[.006,.004,.005],6,t)}for(let n=0;n<3;n++){const a=[.861-n*.015,1.165+n*.004,o*(.143+.015*n)],s=[.84-n*.042,1.26+n*.039,o*(.238+n*.016)];e.tube(it([a,[a[0]+.017,1.202,o*.186],[s[0]+.028,s[1]-.015,s[2]-.015*o],s],7),Array.from({length:8},(c,l)=>.00175*(1-l/7)+15e-5),5,t,4)}const r=it([[1.06,.988,0],[1.052,.968,o*.016],[1.033,.967,o*.055],[1.014,.98,o*.088]],13);e.tube(r,r.map((n,a)=>.0023+.0011*Math.sin(a/13*Math.PI)),4,t,5)}e.grid(24,13,(i,o)=>{const r=i*ft,n=o,a=Math.cos(r),s=Math.sin(r),c=.048*a*(.77+.23*s)*n,l=1.019+.03*s*n+.008*Math.abs(a)*n,f=[1.045+.026*(1-n*n)-.002*s,l,c];e.vertex(f,Z([1,s*n*.55,a*n*.63]),[a*n,s*n],8,t)});for(const i of[-1,1])jt(e,[1.061,1.021,i*.024],[.0035,.006,.01],4,t);e.tube([[1.061,1.003,0],[1.06,.994,0],[1.06,.984,0]],[.0024,.0026,.0015],4,t,6)}function Xn(e){const t=[],i=[],o=Pe.length;for(let r=0;r<o-1;r++)for(let n=0;n<5;n++){const a=n/5,s=(r+a)/(o-1),c=Pe[Math.max(0,r-1)],l=Pe[r],f=Pe[r+1],u=Pe[Math.min(o-1,r+2)];t.push(l.map((d,h)=>.5*(2*d+(-c[h]+f[h])*a+(2*c[h]-5*d+4*f[h]-u[h])*a*a+(-c[h]+3*d-3*f[h]+u[h])*a**3))),i.push(.084*(1-.68*s)*Math.min(1,(1-s)*9)**.42)}t.push(Pe.at(-1)),i.push(.002),e.tube(t,i,1,r=>{const n=r*(o-1),a=Math.min(o-2,Math.floor(n));return mt(se.tail+a,se.tail+a+1,n-a)},22)}function $n(e){const t=new $t,i=[],o=[];let r=0,n=172604;function a(){return n=Math.imul(n,1664525)+1013904223>>>0,n/4294967296}for(let s=0;s<e.indices.length;s+=3){const c=e.indices[s],l=e.indices[s+1],f=e.indices[s+2];if(e.kind[c]>2||e.kind[l]>2||e.kind[f]>2)continue;const u=c*3,d=l*3,h=f*3,v=e.p[d]-e.p[u],m=e.p[d+1]-e.p[u+1],x=e.p[d+2]-e.p[u+2],w=e.p[h]-e.p[u],g=e.p[h+1]-e.p[u+1],y=e.p[h+2]-e.p[u+2];r+=Math.hypot(m*y-x*g,x*w-v*y,v*g-m*w),o.push(s),i.push(r)}for(let s=0;s<14400;s++){const c=a()*r;let l=0,f=o.length-1;for(;l<f;){const _=l+f>>1;i[_]<c?l=_+1:f=_}const u=o[l],d=e.indices.slice(u,u+3),h=Math.sqrt(a()),v=a(),m=[1-h,h*(1-v),h*v],x=[0,0,0],w=[0,0,0],g=new Map;for(let _=0;_<3;_++){const F=d[_],M=m[_];for(let C=0;C<3;C++)x[C]+=e.p[F*3+C]*M,w[C]+=e.n[F*3+C]*M;for(let C=0;C<4;C++){const b=F*4+C,k=e.joints[b],P=e.weights[b]*M;P>0&&g.set(k,(g.get(k)||0)+P)}}const y=a(),j=.0015+.018*a()**7,A=x.map((_,F)=>_+w[F]*j),L=[...g].sort((_,F)=>F[1]-_[1]).slice(0,4);for(;L.length<4;)L.push([0,0]);const E=L.reduce((_,F)=>_+F[1],0),W=[...L.map(_=>_[0]),...L.map(_=>_[1]/E)],q=t.p.length/3;for(const _ of[[-1,-1],[1,-1],[1,1],[-1,1]])t.vertex(A,w,_,y,W);t.indices.push(q,q+1,q+2,q,q+2,q+3)}return t.geo()}function Jn(e){let t=42152;const i=()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296);function o(n,a){let s=n.slice(),c=[0,1,0];for(let l=0;l<10;l++){const f=H(...s),u=s[0],d=s[1],h=s[2],v=.0025,m=[H(u+v,d,h)-H(u-v,d,h),H(u,d+v,h)-H(u,d-v,h),H(u,d,h+v)-H(u,d,h-v)],x=Math.hypot(...m)/(2*v);if(c=Z(m),Math.abs(f)<3e-4||x<.05)break;const w=Math.max(-.05,Math.min(.05,f/x));s=s.map((g,y)=>g-c[y]*w)}return s.map((l,f)=>l+a*c[f])}const r=[{p:[[.93,1.129,.112],[.885,1.183,.153],[.771,1.167,.213],[.723,1.121,.21]],d:[.002,.0044,9e-4],n:6,power:1},{p:[[.938,1.08,.116],[.918,1.055,.166],[.811,1.044,.236],[.735,1.07,.215]],d:[.0022,.0052,9e-4],n:9,power:.87},{p:[[1.021,.99,.065],[.965,.978,.133],[.848,.972,.225],[.749,.995,.188]],d:[8e-4,.0046,.0022],n:10,power:.95},{p:[[1.038,1.01,.052],[1.011,1.03,.086],[.982,1.031,.135],[.955,1.033,.148]],d:[5e-4,.0031,.0019],n:7,power:.82},{p:[[.816,.938,.145],[.674,.888,.165],[.626,.659,.176],[.535,.483,.121]],d:[.0023,-.0018,.0071],n:14,power:1.29},{p:[[.551,.501,.09],[.476,.561,.201],[.291,.761,.222],[.36,.914,.188]],d:[.008,.0025,.0038],n:9,power:.94},{p:[[.66,.93,.035],[.574,.807,.053],[.574,.607,.063],[.484,.453,.067]],d:[.002,0,.0057],n:8,power:.91},{p:[[.425,.941,.138],[.191,.97,.169],[-.262,.864,.184],[-.478,.93,.159]],d:[.002,.0045,.0039],n:12,power:.79},{p:[[.187,.809,.212],[-.007,.837,.225],[-.22,.653,.179],[-.456,.641,.18]],d:[.004,.0041,.0014],n:7,power:.43},{p:[[.201,.534,.153],[.045,.486,.178],[-.161,.529,.182],[-.296,.588,.153]],d:[.005,.0022,.0031],n:6,power:.65},{p:[[-.331,.864,.178],[-.503,.979,.219],[-.73,.839,.212],[-.659,.65,.228]],d:[.0041,.0045,.0015],n:10,power:.99},{p:[[-.59,.863,.219],[-.567,.729,.265],[-.314,.627,.231],[-.337,.516,.242]],d:[.0045,.0017,.0031],n:8,power:.68},{p:[[-.355,.511,.224],[-.426,.428,.226],[-.659,.342,.215],[-.677,.276,.2]],d:[.0028,.0012,.0023],n:6,power:.75},{p:[[-.688,.283,.201],[-.665,.212,.208],[-.583,.114,.201],[-.495,.061,.21]],d:[.0021,.0011,.0022],n:6,power:.83},{p:[[.424,.758,.213],[.33,.643,.251],[.324,.512,.221],[.385,.378,.215]],d:[.0046,.0011,.004],n:8,power:.79},{p:[[.383,.402,.211],[.436,.291,.211],[.48,.223,.202],[.52,.121,.184]],d:[.0024,.001,.0026],n:7,power:.83}];for(const n of[-1,1])for(const a of r)for(let s=0;s<a.n;s++){const c=s-(a.n-1)/2,l=i(),f=25,u=64e-5+.00123*i()**2,d=.105*i(),h=1-.1*i(),v=[],m=[];for(let x=0;x<=f;x++){const w=x/f,g=d+(h-d)*w,y=1-g,N=a.p[0].map((A,L)=>y**3*A+3*g*y*y*a.p[1][L]+3*g*g*y*a.p[2][L]+g**3*a.p[3][L]),j=.38+.72*Math.sin(g*Math.PI)+.14*Math.sin(g*4.4+l*8);for(let A=0;A<3;A++)N[A]+=a.d[A]*(c*j+.55*Math.sin(g*10+l*3));N[2]*=n,v.push(o(N,.0026+.0017*l)),m.push(u*(.12+.88*Math.sin(Math.PI*w)**.48))}e.tube(v,m,10+a.power*.67+l*.12,x=>Xt(...v[Math.min(f,Math.round(x*f))]),5)}}const Jt=`
in vec3 position,normal;
in vec2 uv;in float part;in vec4 jointIds,weights;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform sampler2D uFelineJoints;
out vec3 vWorld,vNorm,vRest;
out vec2 vUv;out float vPart;
mat4 jointAt(float id){
 int j=int(id+.5);
 return mat4(texelFetch(uFelineJoints,ivec2(0,j),0),texelFetch(uFelineJoints,ivec2(1,j),0),
  texelFetch(uFelineJoints,ivec2(2,j),0),texelFetch(uFelineJoints,ivec2(3,j),0));
}
void main(){
 mat4 bones=jointAt(jointIds.x)*weights.x;
 if(weights.y>.0)bones+=jointAt(jointIds.y)*weights.y;
 if(weights.z>.0)bones+=jointAt(jointIds.z)*weights.z;
 mat4 world=modelMatrix*bones;vec4 w=world*vec4(position,1.);
 vWorld=w.xyz;vNorm=normalize(mat3(world)*normal);vRest=position;vPart=part;vUv=uv;
 gl_Position=projectionMatrix*viewMatrix*w;
}`,vt=`
float sites(vec3 p) {
 float z=abs(p.z);
 vec3 ruff=vec3((p.x-.470)/.103,(p.y-.500)/.073,(z-.092)/.099);
 vec3 jaw=vec3((p.x-.888)/.113,(p.y-.966)/.045,(z-.140)/.070);
 vec3 brow=vec3((p.x-.862)/.087,(p.y-1.146)/.039,(z-.162)/.068);
 vec3 shoulder=vec3((p.x-.426)/.151,(p.y-.864)/.122,(z-.176)/.084);
 vec3 toe=vec3((p.x-(p.x>0.?.568:-.529))/.083,(p.y-.075)/.051,(z-.174)/.064);
 float one=1.5*exp(-dot(ruff,ruff))+.57*exp(-dot(jaw,jaw))+.43*exp(-dot(brow,brow));
 float two=.86*exp(-dot(shoulder,shoulder))+1.09*exp(-dot(toe,toe));
 return one+two;
}`,Hn=`
in vec3 vWorld,vNorm,vRest;in float vPart;in vec2 vUv;
uniform vec3 cameraPosition,uPhosphor,uIris;
uniform vec4 uFeline;
out vec4 pixel;
${vt}
float hashF(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noiseF(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hashF(i),hashF(i+vec2(1,0)),f.x),mix(hashF(i+vec2(0,1)),hashF(i+1.),f.x),f.y);
}
// Successive bright lengths of each curved filament have unique dropouts.
// Sampling in bind coordinates keeps the coat attached to the skin and paws.
vec2 filament(vec2 uv,float seed){
 float row=floor(uv.y);
 float lane=fract(uv.y)-.5;
 float line=exp(-21.*lane*lane)*smoothstep(.38,.84,noiseF(vec2(uv.x*.74,row+seed)));
 float xx=uv.x+hashF(vec2(row,seed));
 vec2 tile=vec2(floor(xx),row);
 float grit=hashF(tile+seed);
 vec2 delta=vec2((fract(xx)-(.28+.42*hashF(tile+27.)))*1.8,lane*1.65);
 float fleck=exp(-14.*dot(delta,delta))*smoothstep(.25,.95,grit);
 return vec2(line,fleck);
}
void main(){
 vec3 P=vRest,N=normalize(vNorm),V=normalize(cameraPosition-vWorld);
 float edge=1.-abs(dot(N,V));float rim=pow(edge,2.45);
 vec3 key=normalize(vec3(.52,.80,.48)),back=normalize(vec3(-.70,.5,-.47));
 float keyLight=.5+.5*dot(N,key),fill=max(0.,dot(N,back));
 float t=uFeline.x,charge=uFeline.y;
 vec3 crest=mix(uPhosphor,vec3(.92,1.,.92),.30);
 vec3 c=vec3(0.);
 if(vPart<1.5){
  float leg=(1.-smoothstep(.40,.72,P.y))*(1.-smoothstep(.70,.89,P.x));
  float face=smoothstep(.52,.78,P.x)*smoothstep(.80,.98,P.y);
  float wx=P.x+.045*sin(4.1*P.x+8.*P.y)+.027*sin(8.4*P.z+3.5*P.x);
  float wz=abs(P.z),surfaceV=P.y+.32*wz+.045*sin(wx*6.+wz*4.);
  vec2 grainUV=vec2(wx*88.+2.*sin(surfaceV*23.),surfaceV*118.+4.8*sin(wx*5.8+.37*sin(11.*surfaceV)));
  vec2 legUV=vec2(P.y*90.,(P.x+.62*wz)*103.+2.3*sin(P.y*11.));
  grainUV=mix(grainUV,legUV,leg);
  vec2 cheek=vec2((P.x-1.02)*84.,(P.y-.998)*97.);
  float cheekArc=length(vec2((P.x-.995)*.74,P.y-1.001)+vec2(0.,(wz-.135)*.32));
  vec2 headUV=vec2(cheek.x+4.8*cheek.y*.05,cheekArc*117.+.9*sin(wz*17.));
  grainUV=mix(grainUV,headUV,face);
  if(vPart>.5)grainUV=vec2(vUv.y*77.,vUv.x*47.+2.4*sin(vUv.y*9.+vUv.x*6.28));
  vec2 silk=filament(grainUV,4.7);
  float w=sin(26.*P.x+4.8*sin(4.6*P.y+7.4*wz)+1.1*sin(10.*P.x-5.*P.y));
  float stripe=smoothstep(.04,.89,w)*smoothstep(.46,.74,P.y)*(1.-face);
  float faceMark=smoothstep(.03,.93,sin((P.y+.22*wz)*71.+3.2*sin(14.*(P.x-.84))))*face;
  float seal=.44+.43*keyLight+.11*fill+.10*noiseF(P.xy*13.+P.z*6.);
  float trace=.004+.025*rim+.014*keyLight*keyLight;
  float breakup=noiseF(P.xy*7.5+vec2(wz*8.1,P.x*2.5));
  float core=(.0018+.014*silk.x+.18*silk.y)*seal*(.29+.99*breakup)*(.96-.75*stripe-.34*faceMark);
  float wave=.50+.50*cos(6.3*P.x-1.55*t+4.03*P.y+2.8*wz);
  float energy=core*(.68+.32*wave+.59*charge)+rim*(.078+.28*silk.x+1.0*silk.y);
  float lace=pow(edge,5.8)*(.03+.44*silk.x+.90*silk.y)*(.45+.85*breakup);
  float flow=P.x*12.2+3.3*P.y+2.6*sin(4.7*P.y+4.3*wz)+.48*sin(P.x*8.2);
  float capillary=exp(-15.*abs(sin(flow)))*smoothstep(.38,.85,breakup)*smoothstep(.50,.85,P.y)*(1.-face);
  energy+=capillary*(.09+.12*rim);
  float pad=exp(-dot(vec3((P.x-.992)/.071,(P.y-1.006)/.068,(wz-.075)/.072),vec3((P.x-.992)/.071,(P.y-1.006)/.068,(wz-.075)/.072)));
  energy+=pad*(.038+.37*silk.y);
  float impulse=exp(-12.*abs(sin(1.17*t-2.0*P.x-.7*P.y)))*charge;
  energy+=impulse*(.021+.19*silk.y+.058*rim);
  c=uPhosphor*(trace*.22+energy*1.08)+crest*(lace+.019*pow(keyLight,4.)*silk.y);
  // Light concentrates at the ruff and in the struck toe pads before
  // threading up the foreleg. The contour remains visible between surges.
  float pawLight=exp(-max(0.,P.y-.066)*24.)*(1.-smoothstep(.080,.16,abs(wz-.174)));
  float ruff=exp(-dot(vec3((P.x-.493)/.206,(P.y-.68)/.137,(wz-.068)/.155),vec3((P.x-.493)/.206,(P.y-.68)/.137,(wz-.068)/.155)));
  float scap=exp(-dot(vec2((P.x-.264)/.31,(P.y-.89)/.116),vec2((P.x-.264)/.31,(P.y-.89)/.116)))*smoothstep(.062,.17,wz);
  float brine=(.43+.38*breakup+.25*wave)*(.66+.80*rim+1.2*silk.y);
  float reservoirs=(.16*pawLight+.060*ruff+.041*scap)*brine*(.52+.67*charge);
  float sitesLight=sites(P)*(.23+.78*silk.y+.35*silk.x)*(.75+.35*charge);
  c+=uPhosphor*sitesLight+.35*crest*sitesLight*(.3+.7*silk.y);
  c+=uPhosphor*reservoirs+crest*(reservoirs*.74*silk.x+.085*rim*seal);
  c+=vec3(.001,.005,.004)*(.6+keyLight);
 }else if(vPart<2.5){
  float u=vUv.x,y=vUv.y;
  float edgeEar=pow(abs(u),5.)+.46*pow(y,4.);
  float tufts=pow(max(0.,cos(82.*u+.9*sin((y+.15*abs(u))*19.)+8.*y)),15.);
  float pulse=noiseF(vec2(u*38.,y*23.));
  c=uPhosphor*(.024+.69*edgeEar+.22*tufts*pulse+.082*rim)+uIris*.048*(1.-abs(u))*sin(y*3.14);
 }else if(vPart<3.5){
  vec2 q=vUv;float irisR=length(vec2(q.x*1.32,q.y*.79));
  float iris=smoothstep(.04,.34,irisR)*(1.-smoothstep(.55,.86,irisR));
  float spokes=.55+.45*sin(atan(q.y*.53,q.x)*78.+1.8*sin(irisR*27.));
  float pupil=1.-smoothstep(.089,.142,abs(q.x+.055*q.y)/(.20+.80*sqrt(max(0.,1.-q.y*q.y))));
  float limbus=1.-smoothstep(.68,.94,abs(q.x));
  float perimeter=exp(-pow((irisR-.71)/.047,2.));
  float caustic=exp(-pow((irisR-.69)/.042,2.))*(.13+.52*smoothstep(-.4,.65,-q.y+.18*q.x));
  c=uPhosphor*(.0018+(.006+.031*pow(spokes,3.))*iris+caustic)*limbus;
  float slitEdge=exp(-pow((abs(q.x+.055*q.y)-(.045+.040*sqrt(max(0.,1.-q.y*q.y))))/.028,2.))*(1.-smoothstep(.52,.91,abs(q.y)));
  c=mix(c,vec3(.0003,.001,.001),pupil)+uPhosphor*.26*slitEdge;
  float spark=exp(-330.*dot(q-vec2(-.28,.43),q-vec2(-.28,.43)))+.24*exp(-420.*dot(q-vec2(.15,-.50),q-vec2(.15,-.50)));
  c+=mix(uPhosphor,vec3(.83,1.60,.99),.46)*spark*.81;
 }else if(vPart<4.5){c=uPhosphor*.015+crest*.036*rim;}
 else if(vPart<5.5){c=mix(uPhosphor,crest,.24)*(.61+.36*(1.-vUv.y))*(.55+.32*keyLight)*(1.-(vPart-5.)*1.34);}
 else if(vPart<6.5){c=uPhosphor*.019;}
 else if(vPart<7.5){c=crest*(.17+.23*rim);}
 else if(vPart<8.7){
  float grain=noiseF(vUv*71.);
  float border=smoothstep(.71,.98,length(vUv));
  float bridge=exp(-abs(vUv.x)*35.)*smoothstep(.25,.97,vUv.y);
  c=mix(uPhosphor,uIris,.19)*(.008+.030*grain+.09*rim+.017*keyLight+.75*border+.23*bridge);
 }else if(vPart<9.7){
  float d=vUv.y;
  float shape=.42+.50*pow(max(0.,sin(3.14159*d)),.55);
  float flash=exp(-pow((d-.29)/.115,2.));
  float woven=.64+.34*noiseF(vec2(d*133.,vPart*19.));
  c=mix(uPhosphor,vec3(.80,1.48,1.0),.17+.11*flash)*shape*woven*(.85+.46*(vPart-9.)+.85*flash);
 }else{
  float seed=(vPart-10.)*59.,u=vUv.y;
  float segmentation=noiseF(vec2(u*41.+seed,seed*.91));
  float span=.52+.48*sin(u*10.2-seed+.28*uFeline.x);
  float spark=pow(max(0.,cos(u*83.+seed-1.75*uFeline.x)),15.);
  float pulses=smoothstep(.20,.72,segmentation);
  float current=pow(max(.03,vPart-10.),2.)*(.065+.65*span+.54*pulses)*(.23+.93*pulses)+1.1*spark*pulses;
  current*=.60+.83*sites(P);
  c=mix(uPhosphor,crest,.25+.35*spark)*current*(.54+.59*charge);
 }
 pixel=vec4(c,1.);
}`,Yn=Jt.replace("void main(){",vt+`
void main(){`).replace("gl_Position=projectionMatrix*viewMatrix*w;",`
  vec4 eye=viewMatrix*w;
  float r=(.0008+.0012*part+.0026*pow(part,6.))*(1.+1.5*sites(position)*smoothstep(.74,.99,part));
  eye.xy+=uv*r;
  gl_Position=projectionMatrix*eye;
`),Zn=`
in vec3 vWorld,vNorm,vRest;in vec2 vUv;in float vPart;
uniform vec3 cameraPosition,uPhosphor;
uniform vec4 uFeline;
out vec4 pixel;
${vt}
void main(){
 float r2=dot(vUv,vUv);if(r2>1.)discard;
 vec3 N=normalize(vNorm),V=normalize(cameraPosition-vWorld);
 float rim=pow(1.-abs(dot(N,V)),1.30);
 float viewGate=smoothstep(-.35,.18,dot(N,V));
 float cluster=.48+.52*sin(vRest.x*11.4+vRest.y*16.9+2.*sin(vRest.y*9.+vRest.z*5.1));
 float life=.5+.5*cos(vPart*56.+uFeline.x*(.5+vPart)+vRest.x*4.5);
 float luminous=(.016+.45*rim+.11*pow(cluster,4.))*(.39+.61*life)*(.4+2.*pow(vPart,3.))*viewGate;
 float hot=sites(vRest)*smoothstep(.44,.97,vPart)*viewGate;
 luminous+=hot*(1.40+1.4*life);
 float kernel=exp(-3.4*r2)*(1.-smoothstep(.6,1.,r2));
 vec3 c=mix(uPhosphor,vec3(.77,1.28,.91),.095*vPart+.24*rim+.25*min(1.,hot))*kernel*luminous*(.82+.45*uFeline.y);
 pixel=vec4(c,1.);
}`,It=[[.012,1.02,.252],[1.13,.45,.055],[.62,.238,1.12]],Tt=[[.37,.87,.46],[1.17,.93,.37],[.84,.74,1.3]];function Kn(){const e=Wn(),t=new $t;Bn(t),Xn(t),Gn(t),Jn(t);const i={uFelineJoints:{value:e.skin.texture},uPhosphor:{value:It[0]},uIris:{value:Tt[0]},uFeline:{value:[0,.5,0,0]}},o=t.geo(),r=new Y(o,ye({vertex:Jt,fragment:Hn,uniforms:i,cull:"none"}));r.name="Articulated phosphor coat, orbital lenses and vibrissae";const n=$n(t),a=new Y(n,ye({vertex:Yn,fragment:Zn,uniforms:i,cull:"none",blend:"add",depthWrite:!1}));a.name="Suspended phosphor grains",a.order=3;const s=new Y;s.name="Nocturne · luminous domestic cat",s.add(r,a);function c(l={}){e.update(l);const f=Math.max(0,Math.min(2,l.palette|0));i.uPhosphor.value=It[f],i.uIris.value=Tt[f],i.uFeline.value=[l.time||0,l.charge??.5,l.pace??.45,l.sniff||0]}return c({}),{node:s,update:c,contacts:e.contacts,dispose(){o.dispose(),n.dispose(),e.skin.dispose()}}}const Ht=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],Qn=`
in vec3 surface; uniform vec3 cameraPosition; uniform vec4 uLab; uniform vec4 uCat; uniform vec4 uWave; uniform vec3 uBeam; out vec4 pixel;
float hash2(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
float fineGrid(vec2 uv,float width){
 vec2 deriv=max(fwidth(uv),vec2(.00015)),edge=abs(fract(uv+.5)-.5);
 vec2 nearLine=vec2(1.)-smoothstep(deriv*(width-.45),deriv*(width+.45),edge);
 return max(nearLine.x,nearLine.y);
}
void main(){
 vec2 p=surface.xz;
 vec2 rel=p-uCat.xy;
 float cs=cos(uCat.z),sn=sin(uCat.z);
 vec2 local=vec2(dot(rel,vec2(cs,sn)),dot(rel,vec2(-sn,cs)));
 float len=length(rel),range=length(cameraPosition-surface),time=uLab.x;
 float breath=.5+.5*cos(time*.59+local.x*.9);
 float pool=exp(-local.x*local.x*.72-local.y*local.y*2.);
 float grain=noise2(p*vec2(64.,17.));
 float brushed=noise2(p*vec2(7.5,83.)+vec2(noise2(p*2.3),0.));
 float wax=noise2(p*1.7)*.66+noise2(p*5.1+.4)*.34;
 float fresnel=pow(1.-clamp(normalize(cameraPosition-surface).y,0.,1.),2.);
 vec3 base=vec3(.0012,.0018,.0023)+uBeam*(.00085+.0020*wax+.0015*grain);
 base+=uBeam*pool*(.007+.015*wax+.005*brushed)*(.85+.22*breath);
 float skim=exp(-abs(local.y+.10*sin(local.x*1.8))*(2.9+2.*wax))*exp(-.4*abs(local.x+.25));
 base+=uBeam*skim*(.011+.030*fresnel)*(.26+.8*brushed);
 float field=exp(-.040*len*len)*exp(-.018*max(0.,range-4.));
 vec2 track=p+vec2(.04*sin(.87*p.y+time*.064)+.022*sin(3.4*p.y+2.1),.035*sin(.63*p.x-.58));
 track+=.027*exp(-len*.7)*sin(rel.yx*4.1-time*.75);
 float line=fineGrid(track/.78,1.04);
 vec2 cell=abs(fract(track/.78+.5)-.5);
 float tick=(1.-smoothstep(.014,.022,cell.x))*(1.-smoothstep(.034,.06,cell.y))+
            (1.-smoothstep(.034,.06,cell.x))*(1.-smoothstep(.014,.022,cell.y));
 vec2 micro=track*16./.78; vec2 sp=fwidth(micro);
 float dotCell=length((fract(micro+.5)-.5)/max(sp,vec2(.006)));
 float engraving=(1.-smoothstep(.27,1.15,dotCell))*(1.-smoothstep(.30,.90,max(sp.x,sp.y)));
 float printLight=.28+.38*wax+.45*pool;
 base+=uBeam*field*(line*.10*printLight+tick*.034+engraving*.025);
 float age=time-uWave.z;
 float radius=length(p-uWave.xy);
 float band=exp(-pow((radius-age*2.15)/(.045+.03*min(3.,age)),2.));
 float wake=exp(-abs(radius-age*2.15+.19)*6.);
 base+=uBeam*(band*(.032+.32*line+.16*engraving)+.017*wake)*exp(-age*.91)*uWave.w;
 float distanceFade=1.-smoothstep(3.,17.,range);
 pixel=vec4(base*distanceFade,1.);
}`,eo=`in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 surface;
void main(){ vec4 w=modelMatrix*vec4(position,1.);surface=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;function to(e){const i=new tt({attributes:{position:{data:[-44,0,-44,44,0,-44,44,0,44,-44,0,-44,44,0,44,-44,0,44]}}}),o=new Y(i,ye({vertex:eo,fragment:Qn,uniforms:e,depthWrite:!1,cull:"none"}));return o.name="Brushed obsidian · etched field grid",o.order=-30,o}const no=`
in vec3 position; in vec4 drift; in vec4 seed; uniform mat4 viewMatrix,projectionMatrix;
uniform vec4 uLab,uCat; out vec2 uv; out float flicker;
void main(){
 float t=uLab.x,age=fract(seed.y+t*abs(drift.w));
 float a=seed.z*6.28318+t*.14+sin(t*.16+seed.x);
 vec2 path=vec2(sin(a+2.*age),cos(a+.7*age));
 vec3 p=vec3(uCat.x+drift.x,drift.y,uCat.y+drift.z);
 p.xz+=path*(.075+.19*age);p.y+=age*age*1.10+.04*sin(a+age);
 if(drift.w<0.){
  float c=cos(uCat.z),s=sin(uCat.z);
  vec2 wake=vec2(drift.x-(.24+.55*seed.x)*age,drift.z+.17*age*path.y);
  p=vec3(uCat.x+c*wake.x-s*wake.y,drift.y+age*(.30+.50*seed.w)+.032*path.x,uCat.y+s*wake.x+c*wake.y);
 }
 float visible=smoothstep(0.,.12,age)*(1.-smoothstep(.76,1.,age));
 float sparking=pow(.52+.48*sin(seed.x*34.+t*(.72+seed.w)),5.);
 flicker=visible*(.08+sparking)*(.6+.65*uCat.w)*(drift.w<0.?1.9:1.);
 vec4 lens=viewMatrix*vec4(p,1.);
 float size=(.0028+.008*pow(seed.w,4.))*(.80+sparking*.65);
 lens.xy+=position.xy*size;uv=position.xy;gl_Position=projectionMatrix*lens;
}`,oo=`in vec2 uv; in float flicker; uniform vec3 uBeam;out vec4 pixel;
void main(){float r=dot(uv,uv);if(r>1.)discard;
 vec3 c=uBeam*.68*exp(-4.*r)+mix(uBeam,vec3(1.),.45)*.87*exp(-19.*r);
 pixel=vec4(c*flicker,1.);}`;function ao(e){let t=e;return()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)}function io(e){const t=ao(543182),i=470,o=[],r=[];for(let s=0;s<i;s++){const c=t()*2*Math.PI,l=.14+2.65*t()**.58;s<310?o.push(Math.cos(c)*l,.04+1.15*t()**2,Math.sin(c)*l,.04+.1*t()):o.push(-1.15+1.6*t(),.76+.25*t(),(t()-.5)*.62,-.21-.18*t()),r.push(t(),t(),t(),t())}const n=new tt({instances:i,attributes:{position:{data:Ht},drift:{data:o,size:4,instanced:!0},seed:{data:r,size:4,instanced:!0}}}),a=new Y(n,ye({vertex:no,fragment:oo,uniforms:e,blend:"add",depthWrite:!1,cull:"none"}));return a.cull=!1,a.name="Airborne ions",a.order=6,a}const so=`
in vec3 position;in vec4 mark;in vec2 toe;uniform mat4 viewMatrix,projectionMatrix;
out vec2 uv;out float age;out float side;
void main(){
 uv=position.xy;
 float c=cos(mark.z),s=sin(mark.z),width=.083*(toe.x>=2.?.92:1.);
 vec2 local=vec2(uv.x*.108,uv.y*width);
 vec2 ground=mark.xy+vec2(c*local.x-s*local.y,s*local.x+c*local.y);
 age=mark.w;side=toe.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(ground.x,.008,ground.y,1.);
}`,ro=`
in vec2 uv;in float age;in float side;uniform vec3 uBeam;out vec4 pixel;
float oval(vec2 p,vec2 center,vec2 size,float tilt){
 vec2 d=p-center;float c=cos(tilt),s=sin(tilt);
 return length(vec2(c*d.x+s*d.y,-s*d.x+c*d.y)/size)-1.;
}
void main(){
 if(age<0.||age>7.5)discard;
 vec2 p=vec2(uv.x,uv.y*side);
 float central=oval(p,vec2(-.20,.015),vec2(.34,.42),0.);
 central=min(central,oval(p,vec2(-.38,.235),vec2(.19,.245),.20));
 central=min(central,oval(p,vec2(-.39,-.218),vec2(.19,.245),-.20));
 float toes=min(oval(p,vec2(.26,-.52),vec2(.193,.148), .44),oval(p,vec2(.55,-.185),vec2(.19,.15), .12));
 toes=min(toes,oval(p,vec2(.49,.195),vec2(.206,.154),-.17));
 toes=min(toes,oval(p,vec2(.195,.51),vec2(.186,.142),-.57));
 float shape=min(central,toes);
 float edge=max(fwidth(shape),.045);
 float body=1.-smoothstep(-edge,edge,shape),rim=exp(-abs(shape)*5.);
 float heat=exp(-age*.41)*(1.-smoothstep(5.8,7.5,age));
 float dust=.75+.25*sin(uv.y*87.+sin(uv.x*55.))*sin(uv.x*61.);
 float glint=exp(-1.8*max(shape,0.));
 vec3 c=uBeam*heat*(body*.50*dust+rim*.47+glint*.10);
 c+=mix(uBeam,vec3(1.),.48)*body*.86*exp(-age*2.);
 pixel=vec4(c,1.);
}`,co=`
in vec3 position;in vec4 ends;uniform mat4 viewMatrix,projectionMatrix;out vec2 uv;
void main(){
 vec2 a=ends.xy,b=ends.zw,delta=b-a;float l=max(length(delta),.0001);
 vec2 normal=vec2(-delta.y,delta.x)/l;float f=position.x*.5+.5;
 vec2 pt=mix(a,b,f)+normal*position.y*.023;
 uv=vec2(f*l,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(pt.x,.016,pt.y,1.);
}`,lo=`
in vec2 uv;uniform vec4 uLab;uniform vec3 uBeam;out vec4 pixel;
void main(){float along=.28+.72*smoothstep(.34,.66,.5+.5*cos(uv.x*42.-uLab.x*2.5));float energy=exp(-5.*uv.y*uv.y)*along;pixel=vec4(uBeam*.48*energy,1.);}
`,uo=`
in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 uBeacon,uLab;out vec2 uv;out float altitude;
void main(){
 float t=uLab.x;altitude=.31+.058*sin(t*3.1);
 vec3 p=vec3(uBeacon.x+.032*sin(t*5.1),altitude,uBeacon.y+.042*cos(t*3.6));
 vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*.137;uv=position.xy;
 gl_Position=projectionMatrix*v;
}`,po=`
in vec2 uv;in float altitude;uniform vec3 uBeam;uniform vec4 uLab;out vec4 pixel;
void main(){
 float r=length(uv);
 if(r>=1.)discard;
 float w=sin(uLab.x*17.);
 vec2 wing=vec2(abs(uv.x)-.22,uv.y-.15-w*.06);
 float wings=exp(-32.*wing.x*wing.x-200.*pow(wing.y-.40*wing.x,2.));
 vec3 warm=mix(uBeam,vec3(1.,.72,.27),.76);
 float flare=exp(-r*r*12.)*.25+exp(-r*r*71.)*1.9+exp(-r*r*240.)*3.;
 pixel=vec4(warm*flare+vec3(.75,.98,.76)*wings*.55*(.64+.36*w),1.);
}`,fo=`
in vec3 position;uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uBeacon;out vec2 uv;
void main(){uv=position.xy;vec2 p=uBeacon.xy+uv*.38;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.014,p.y,1.);}
`,ho=`
in vec2 uv;uniform vec4 uLab;uniform vec3 uBeam;out vec4 pixel;
void main(){float r=length(uv);if(r>.99)discard;
 float halo=exp(-r*r*4.5)*.10+exp(-r*r*32.)*.29;
 float w=fract(uLab.x*.8);
 float pulse=exp(-abs(r-w)*53.)*.23*(1.-w);
 pixel=vec4(mix(uBeam,vec3(1.,.65,.2),.48)*(halo+pulse),1.);
}`;function mo(e){const i=new Float32Array(256),o=new Float32Array(64*2),r=new Float32Array(64*4),n=new Y,a=[];function s(d,h,v,m={},x=!1){const w=new tt({attributes:{position:{data:Ht},...m},instances:x?0:void 0}),g=new Y(w,ye({vertex:h,fragment:v,uniforms:e,blend:"add",depthWrite:!1,cull:"none"}));return g.cull=!1,g.order=5,g.name=d,n.add(g),a.push(w),g}const c=s("Feline phosphor impressions",so,ro,{mark:{data:i,size:4,instanced:!0,dynamic:!0},toe:{data:o,size:2,instanced:!0,dynamic:!0}},!0),l=s("Drawn light trail",co,lo,{ends:{data:r,size:4,instanced:!0,dynamic:!0}},!0),f=s("Firefly beacon",uo,po),u=s("Firefly landing glow",fo,ho);return{root:n,update(d,h){const v=d.prints||[],m=Math.min(64,v.length);for(let g=0;g<m;g++){const y=v[v.length-m+g];i.set([y.x,y.z,y.heading,h-y.t],g*4),o.set([y.foot,y.foot%2===0?1:-1],g*2)}c.visible=m>0,c.geometry.instances=m,c.geometry.touch("mark"),c.geometry.touch("toe");const x=d.route||[],w=Math.max(0,Math.min(64,x.length-1));for(let g=0;g<w;g++)r.set([x[g].x,x[g].z,x[g+1].x,x[g+1].z],g*4);l.visible=w>0,l.geometry.instances=w,l.geometry.touch("ends"),f.visible=u.visible=!!d.lure,d.lure&&(e.uBeacon.value=[d.lure.x,d.lure.z,0,0])},dispose(){for(const d of a)d.dispose()}}}function vo(e){const t={value:zt.create()},i={value:0},o=new Map,r=[];function n(l){if(o.has(l))return o.get(l);const f=l.vertex.replace(/void\s+main\s*\(/,"void drawCoat(")+`
uniform mat4 uWetInverse; uniform float uWetTime; out vec3 wetPoint;
void main(){
 drawCoat(); vec4 reflected=uWetInverse*gl_Position;
 wetPoint=reflected.xyz/reflected.w;float depth=max(0.,-wetPoint.y);
 float wave=sin(wetPoint.z*42.+wetPoint.x*21.+uWetTime*.62)+.45*sin(wetPoint.x*77.-uWetTime);
 gl_Position.x+=wave*depth*.0048*gl_Position.w;
}`,u=l.fragment.match(/\bout\s+vec4\s+(\w+)\s*;/)[1],d=l.fragment.replace(/void\s+main\s*\(/,"void shadeCoat(")+`
in vec3 wetPoint; uniform float uWetTime;
void main(){
 shadeCoat();
 float depth=abs(wetPoint.y),sheet=.5+.5*sin(24.*wetPoint.z+18.*wetPoint.x+uWetTime*.38
          +.8*sin(9.*wetPoint.x-11.*wetPoint.z));
 float veil=.08+.92*smoothstep(.24,.92,sheet);
 float reflectance=(.228*exp(-depth*2.31)+.006)*mix(1.,veil,smoothstep(.03,.34,depth));
 ${u}.rgb*=vec3(.88,.98,1.04)*reflectance;
}`,h=ye({vertex:f,fragment:d,uniforms:{...l.uniforms,uWetInverse:t,uWetTime:i},defines:l.defines,depthTest:!0,depthWrite:!1,cull:"none",blend:"add"}),v=ye({vertex:f,fragment:"out vec4 depthOnly;void main(){depthOnly=vec4(0.);}",uniforms:h.uniforms,defines:h.defines,depthTest:!0,depthWrite:!0,colorWrite:!1,cull:"none"}),m={colour:h,depth:v};return o.set(l,m),m}function a(l){const f=l.material?n(l.material):null,u=new Y(l.geometry,f?.colour);if(f&&l.geometry){const d=new Y(l.geometry,f.depth);d.name="Mirror occlusion",d.order=-20,d.cull=!1,u.add(d)}u.cull=!1,u.name=l.name?"Reflection · "+l.name:"Reflected joint",u.order=-9+Math.min(6,l.order*.05),r.push([l,u]);for(const d of l.children)u.add(a(d));return u}const s=new Y;s.scale=[1,-1,1],s.position=[0,-.007,0],s.add(a(e));function c(l,f){for(const[u,d]of r)d.position=u.position,d.rotation=u.rotation,d.scale=u.scale,d.quaternion=u.quaternion,d.visible=u.visible;l&&zt.invert(t.value,l.viewProjection),i.value=f}return{node:s,update:c}}const st=[[.028,1,.33],[1,.47,.08],[.58,.23,1]],Ut=[[.018,.26,.09],[.32,.13,.032],[.145,.07,.27]],rt={fov:36,near:.045,far:75,position:[2.5,1.25,-2.7],lookAt:[0,.65,0]},ct=(e,t,i)=>Math.min(i,Math.max(t,e));function go(){return{data:En([48,32,40],(t,i,o)=>{const r=(t-.5)*2,n=(i-.5)*2,a=(o-.5)*2,s=Math.max(0,1-r*r)*Math.max(0,1-n*n)*Math.max(0,1-a*a),c=.34+.17*Math.sin(5.7*t+1.6*Math.sin(o*5))+.11*Math.cos(o*7-t*3.4),l=i-c,f=a+.27*Math.sin(6*t+5*l),u=Math.exp(-28*l*l-3.8*f*f),d=.64+.15*Math.sin(12*t+3*Math.cos(6*o+8*i))+.13*Math.cos(13*o+10*t*t)+.08*Math.sin(20*i+3*Math.sin(7*t)),h=.52+.48*Math.sin(12*t+11*o+17*i+2.7*Math.sin(6.8*o+2*Math.sin(t*9))+1.7*Math.sin(13*t-7*o)),v=.25+.75*h*h;return Math.max(0,s*u*d*v)}),beams:[{id:0,name:"Laminar field mist"},{id:1,name:"Low phosphor vapour"}],steps:22,sunSteps:0,density:1.7,settings(t={}){const i=t.x||0,o=t.z||0,r=t.time||0,n=Ut[t.palette]||Ut[0];return[{position:[i-1.2,.17,o+1.67],rotation:[0,.41,.03],offset:[-3.2,-.6,-.95],scale:[6.4,2.28,1.9],color:n,opacity:.32+.05*Math.sin(r*.36)},{position:[i+.68,-.03,o-1.65],rotation:[0,-.62,.04],offset:[-2.3,-.36,-.81],scale:[4.6,1.2,1.62],color:n,opacity:.215+.038*Math.cos(r*.41)}]}}}function xo(){const e=new Y,t=Kn(),i=new Y,o={uLab:{value:[0,0,0,0]},uCat:{value:[0,0,0,.5]},uBeam:{value:st[0]},uBeacon:{value:[0,0,0,0]},uWave:{value:[0,0,0,0]}};i.name="Living phosphor specimen",i.add(t.node);const r=vo(i),n=to(o),a=io(o),s=mo(o);e.add(n,r.node,i,s.root,a);let c=-1,l=0,f=0;function u(d={},h=0,v=1,m){const x=d.time??h,w=d.x??0,g=d.z??0,y=d.heading??0,N=ct(x-c,0,.1);c<0||x<c-.01?l=y:l+=Math.atan2(Math.sin(y-l),Math.cos(y-l))*(1-Math.exp(-N*5.4)),c=x;const j=d.palette??0,A=d.charge??.48;o.uLab.value=[x,j,d.activity||0,d.pace||0],o.uCat.value=[w,g,y,A],o.uBeam.value=st[j]||st[0],d.pulses!==void 0&&d.pulses!==f&&(o.uWave.value=[w,g,x,1],f=d.pulses),i.position=[w,0,g],i.rotation=[0,-y,0];const L=l-.63+(d.orbit||0),E=Math.atan2(Math.sin(y-L),Math.cos(y-L)),W=(d.view??0)===0&&d.mode!=="lure"?ct(E*.7,-.34,.34)*Math.max(0,Math.cos(E*.68)):0;if(t.update({...d,time:x,observerTurn:W}),s.update(d,x),m&&!d.drawing){const q=d.view??0,_=d.orbit||0,F=ct(d.zoom??.5,0,1),M=d.tilt||0,C=Math.max(1,.81/Math.max(.48,v));let b,k,P,R=w,I=g,D,V;if(q===2)if(b=(7.05-2.6*F)*Math.max(1,1/v),k=-.61+_,P=1.17+M*.19,D=.07,V=0,d.route?.length>1){const B=[w,...d.route.map($=>$.x)],U=[g,...d.route.map($=>$.z)],ce=Math.max(...B)-Math.min(...B),O=Math.max(...U)-Math.min(...U);R=(Math.min(...B)+Math.max(...B))*.5,I=(Math.min(...U)+Math.max(...U))*.5,b=Math.max(b,(1+.08*(.5-F))*(Math.hypot(ce,O)+1.6)/(.85*Math.min(1,v)))}else d.lure&&(R+=(d.lure.x-w)*.16,I+=(d.lure.z-g)*.16);else q===1?(b=(5.5-2.1*F)*C,k=l-1.28+_,P=.29+M*.24,D=.63,V=.025):(b=(4.12-1.22*F)*C,k=L,P=.205+M*.22,D=.65,V=.067);if(q!==2){const B=Math.abs(Math.sin(k-y)),U=Math.abs(Math.cos(k-y)),O=(3.06*B+.56*U)/(.92*v*2*Math.tan(36*Math.PI/360));b=Math.max(b,O*(1.12-.29*F));const $=.32*B*B;R-=$*Math.cos(y),I-=$*Math.sin(y)}const ne=b*Math.cos(P),re=q===2?47:36,K=v>1.12?2*b*Math.tan(re*Math.PI/360)*v*V:0;R-=Math.sin(k)*K,I+=Math.cos(k)*K,m.perspective(re,v,rt.near,rt.far),m.place([R+ne*Math.cos(k),Math.max(.28,D+b*Math.sin(P)),I+ne*Math.sin(k)],[R,D,I])}r.update(m,x)}return{root:e,camera:rt,volume:go(),lighting:{background:"#02060a",sky:"#a7e9db",ground:"#122b2e",sun:"#b4ffee",ambient:.65,intensity:1.45,position:[3,5,-4]},lens:{bloom:.32,threshold:.69,levels:4,exposure:1.04,grain:0},update:u,dispose(){t.dispose(),n.geometry.dispose(),a.geometry.dispose(),s.dispose()}}}const et=24e3,wo=[293.66,369.99,220,246.94],yo={layers:[{wave:"noise",seed:217,time:6,filter:510,highpass:130,attack:1.5,release:1.7,volume:.16},{wave:"sine",freq:73.416,time:6,attack:1.5,release:2.1,volume:.1},{wave:"sine",freq:110.1,time:6,attack:2,release:2,volume:.06}]};function Mo(e){const t=wo[e];return{layers:[{wave:"noise",seed:503+49*e,freq:1450,time:.091,highpass:90,filter:[1460,210],attack:.006,release:.079,volume:.27},{wave:"sine",freq:[98+4*e,48],time:.12,attack:.003,release:.108,volume:.33},{wave:"triangle",freq:t,time:.29,filter:[1470,400],attack:.012,release:.25,volume:.125},{wave:"sine",freq:t*2.995,time:.36,at:.013,attack:.016,release:.29,volume:.048}]}}function St(e){const t=e?440:369.99;return{layers:[{wave:"sine",freq:[t*.996,t],time:.78,attack:.015,release:.69,volume:.37},{wave:"triangle",freq:t*1.5,time:.86,at:.064,filter:[2700,770],attack:.032,release:.73,volume:.17},{wave:"sine",freq:t*2,time:.66,at:.113,attack:.044,release:.54,volume:.085},{wave:"noise",seed:721,time:.29,highpass:1900,filter:[4100,900],attack:.08,release:.17,volume:.054}]}}function bo(){const t=new Float32Array(et*4);for(let i=0;i<t.length;i++){const o=i/et,r=.5-.5*Math.cos(2*Math.PI*o/4),n=2*Math.PI*(27*o+.7*Math.sin(2*Math.PI*o/4)),a=.44*Math.sin(n)+.26*Math.sin(2*n-.28)+.15*Math.sin(3*n+.72)+.07*Math.sin(5*n),s=.42+.58*Math.pow(.5+.5*Math.cos(n-.5),2);t[i]=(.2+.8*r)*s*a}return t}function ko(){const e=Ye.bus("Afterglow"),t=new Map;let i=!1,o=null,r=!1,n=null,a=null,s=null,c=!0,l=-1,f=-1,u=-1;function d(w,g){if(!t.has(w)){const y=typeof g=="function"?g():Fn(g,et);t.set(w,Ye.sound(y,{name:w,bus:e.name,sampleRate:et,gap:0}))}return t.get(w)}function h(w,g){const y=!g&&!w.paused&&i;if(e.muted=!!g,!y)n&&(n.stop(.08),n=null),a&&(a.stop(.1),a=null);else{n||(n=d("Night air",yo).play({loop:!0,volume:.14,fadeIn:.35})),a||(a=d("Purr",bo).play({loop:!0,volume:0,fadeIn:.22}));const N=.025+.43*w.sniff+.039*w.charge;if(Math.abs(a.volume-N)>.003&&(a.volume=N),l>=0&&w.footfalls>l)for(let j=w.prints.length-1;j>=0;j--){const A=w.prints[j];if(A.id<=l||w.time-A.t>.16)break;const L=A.foot%2?-.22:.22;d("Paw "+A.foot,Mo(A.foot)).play({volume:.2+.36*w.pace,pan:L,detune:12*Math.sin(A.id*2.4)})}f>=0&&f!==w.pulses&&d("Lure",St(!1)).play({volume:.44}),u>=0&&u!==w.found&&d("Answer",St(!0)).play({volume:.33})}l=w.footfalls,f=w.pulses,u=w.found}function v(w,g=!1){r||!w||(s=w,c=g,h(w,g))}function m(){return r?Promise.resolve(!1):i&&Ye.state==="running"?Promise.resolve(!0):(o||(o=Ye.unlock().then(w=>r?!1:(i=w==="running",s&&h(s,c),i)).catch(()=>!1).finally(()=>{o=null})),o)}function x(){r=!0;for(const w of t.values())w.stop(.06);t.clear(),a=null,n=null,s=null}return{update:v,wake:m,dispose:x}}function jo({children:e}={}){return hn(()=>{const t=["Portrait","Wide","Overhead"],i=["Phosphor","Amber","Ultraviolet"],o="https://x.com/zavrenn/status/2127696848978932159",r=new URLSearchParams(location.search).has("gpu"),n=ko(),a=ve(An()),s=ve("guide"),c=ve([]),l=ve(Mn()),f=ve(!1),u=ve(!Et.peek()),d=ve("");let h=null,v=null,m=null,x=0;const w=Ct(()=>c.get().length?{...a.get(),route:c.get(),drawing:!0}:a.get());function g(p){d.set(p),clearTimeout(x),x=setTimeout(()=>{d.set("")},2200)}function y(){a.get().paused&&b("pause",!1)}function N(){Cn(!u.get()),u.set(!Et.peek()),u.get()&&n.wake(),n.update(a.get(),!u.get())}function j(){document.querySelector(".study-notes").showModal()}function A(){Pn("afterglow")&&g("Still saved")}function L(p){const z=document.hidden||!!document.querySelector(".study-notes")?.open;!z&&!(h&&s.get()==="trail")&&a.set(Un(a.get(),p)),n.update(a.get(),z||!u.get())}function E(){return a.get().heading+.53}function W(p){if(p.length<2){g("Draw a longer trail");return}y(),b("route",p),l.set(a.get().route.map(z=>({x:z.x,z:z.z}))),zn(l.get()),s.set("guide"),g("Trail saved")}function q(){const p=Array.from({length:18},(z,G)=>({x:2.4*Math.cos(G*Math.PI/9),z:1.6*Math.sin(G*Math.PI/9)}));W(p)}function _(p){if(!(p.button!==0||!p.isPrimary||h)){if(p.currentTarget.setPointerCapture(p.pointerId),h={id:p.pointerId,x:p.clientX,y:p.clientY,angle:a.get().orbit,tilt:a.get().tilt,moved:!1},s.get()==="trail"){const z=at(p.currentTarget,p.clientX,p.clientY);c.set(z?[z]:[])}u.get()&&n.wake()}}function F(p){if(!h||p.pointerId!==h.id)return;const z=p.clientX-h.x,G=p.clientY-h.y;if(Math.hypot(z,G)>4&&(h.moved=!0),!h.moved)return;if(s.get()==="guide"){b("orbit",h.angle-z/p.currentTarget.clientWidth*5.8),b("tilt",h.tilt+G/p.currentTarget.clientHeight*1.8);return}const T=at(p.currentTarget,p.clientX,p.clientY),Ae=c.get().at(-1);T&&(!Ae||Math.hypot(T.x-Ae.x,T.z-Ae.z)>.13)&&(c.get().length>=32&&c.set(c.get().filter((Po,Pt)=>Pt%2===0||Pt===31)),c.set([...c.get(),T]))}function M(p,z=!1){if(!h||h.id!==p.pointerId)return;const G=h.moved;if(h=null,z){c.set([]);return}if(s.get()==="trail"){W(c.get()),c.set([]);return}if(!G){const T=at(p.currentTarget,p.clientX,p.clientY);T?(y(),b("lure",T)):g("Place the firefly on the floor")}}function C(p){if(!document.querySelector(".study-notes")?.open){if(p.key==="Escape"){f.set(!1),h=null,c.set([]),k("guide");return}p.target.closest(".study-input")&&(p.code==="Space"&&(p.preventDefault(),p.repeat||b("pause")),p.key==="Enter"&&(p.preventDefault(),p.repeat||(s.get()==="trail"?q():P())),(p.key==="ArrowLeft"||p.key==="ArrowRight")&&(p.preventDefault(),b("orbit",a.get().orbit+(p.key==="ArrowLeft"?-.12:.12))),(p.key==="ArrowUp"||p.key==="ArrowDown")&&(p.preventDefault(),b("zoom",a.get().zoom+(p.key==="ArrowUp"?.07:-.07))))}}function b(p,z){a.set(In(a.get(),p,z))}function k(p){c.set([]),h=null,s.set(p),p==="trail"&&b("view",2)}function P(){y(),b("lure",{x:a.get().x+2.1*Math.cos(E()),z:a.get().z+2.1*Math.sin(E())})}function R(){l.get().length&&(y(),b("route",l.get()),s.set("guide"))}const I=bn({series:"Motion studies",sound:u,toggleSound:N,notes:j}),D=yn({builder:xo,picture:w,clock:Ct(()=>a.get().time),label:"A walking cat made of phosphorescent filaments",failureMessage:"Enable graphics acceleration and reload to view the study."}),V=document.createElement("div");S(()=>Xe(V,"study-input "+(s.get()==="trail"?"drawing":""))),V.setAttribute("tabindex","0"),V.setAttribute("role","group"),V.setAttribute("aria-label","Interactive ground. Click to guide the cat, drag to orbit, or press Enter to call a firefly."),V.addEventListener("pointerdown",p=>{_(p)}),V.addEventListener("pointermove",p=>{F(p)}),V.addEventListener("pointerup",p=>{M(p)}),V.addEventListener("pointercancel",p=>{M(p,!0)}),V.addEventListener("lostpointercapture",p=>{M(p,!0)});const ne=document.createElement("i"),re=ke(()=>a.get().paused?"Paused":a.get().status),K=document.createElement("span");K.className="study-status",K.appendChild(ne),K.appendChild(re);const B=document.createElement("span");S(()=>Xe(B,a.get().paused?"play-mark":"pause-mark"));const U=document.createElement("button");U.className="study-icon",S(()=>{J(U,"aria-label",a.get().paused?"Resume motion":"Pause motion")}),S(()=>{J(U,"title",a.get().paused?"Resume motion":"Pause motion")}),U.addEventListener("click",p=>{b("pause")}),U.appendChild(B);const ce=document.createElement("span");ce.className="frame-mark";const O=document.createElement("button");O.className="study-icon",S(()=>{J(O,"aria-label",f.get()?"Show controls":"Focus view")}),S(()=>{J(O,"title",f.get()?"Show controls":"Focus view")}),O.addEventListener("click",p=>{f.set(!f.get())}),O.appendChild(ce);const $=document.createElement("div");$.className="view-tools",$.appendChild(U),$.appendChild(O);const pe=document.createElement("div");pe.className="study-topline",pe.appendChild(K),pe.appendChild($);const fe=document.createTextNode("Felis catus"),oe=document.createElement("p");oe.className="study-latin",oe.appendChild(fe);const Ie=document.createTextNode("Afterglow"),nt=document.createTextNode("."),Te=document.createElement("span");Te.appendChild(nt);const Me=document.createElement("h1");Me.appendChild(Ie),Me.appendChild(Te);const Ue=ke(()=>s.get()==="trail"?"Draw a path across the floor.":"Tap the floor to send a firefly. Drag to orbit."),gt=document.createElement("p");gt.appendChild(Ue);const Ee=document.createElement("div");Ee.className="study-caption",Ee.appendChild(oe),Ee.appendChild(Me),Ee.appendChild(gt);const Yt=_t(()=>t,null,(p,z)=>{const G=ke(()=>p.get()),T=document.createElement("button");return S(()=>{J(T,"aria-pressed",a.get().view===z.get()?"true":"false")}),T.addEventListener("click",Ae=>{b("view",z.get())}),T.appendChild(G),ge(T)}),Se=document.createElement("div");Se.className="study-views",Se.setAttribute("aria-label","Camera"),Se.appendChild(Yt);const Zt=$e(()=>!!d.get(),()=>{const p=ke(()=>d.get()),z=document.createElement("span");return z.setAttribute("role","status"),z.className="study-toast",z.appendChild(p),ge(z)}),ae=document.createElement("section");ae.className="study-stage",ae.setAttribute("aria-label","Live feline study"),ae.appendChild(D),ae.appendChild(V),ae.appendChild(pe),ae.appendChild(Ee),ae.appendChild(Se),ae.appendChild(Zt);const Kt=document.createTextNode("Interaction"),xt=document.createElement("h2");xt.appendChild(Kt);const Qt=document.createTextNode("Guide"),We=document.createElement("button");S(()=>{J(We,"aria-pressed",s.get()==="guide"?"true":"false")}),We.addEventListener("click",p=>{k("guide")}),We.appendChild(Qt);const en=document.createTextNode("Draw trail"),Re=document.createElement("button");S(()=>{J(Re,"aria-pressed",s.get()==="trail"?"true":"false")}),Re.addEventListener("click",p=>{k("trail")}),Re.appendChild(en);const Ve=document.createElement("div");Ve.className="button-row",Ve.appendChild(We),Ve.appendChild(Re);const tn=$e(()=>s.get()==="trail",()=>{const p=document.createTextNode("Trace a loop ↗"),z=document.createElement("button");return z.addEventListener("click",G=>{q()}),z.appendChild(p),ge(z)},()=>{const p=document.createTextNode("Call firefly ↗"),z=document.createElement("button");return z.addEventListener("click",G=>{P()}),z.appendChild(p),ge(z)}),nn=$e(()=>l.get().length>0,()=>{const p=document.createTextNode("Replay trail"),z=document.createElement("button");return z.addEventListener("click",G=>{R()}),z.appendChild(p),ge(z)}),on=$e(()=>a.get().mode!=="wander",()=>{const p=document.createTextNode("Roam"),z=document.createElement("button");return z.addEventListener("click",G=>{b("clear")}),z.appendChild(p),ge(z)}),Fe=document.createElement("div");Fe.className="dock-links",Fe.appendChild(tn),Fe.appendChild(nn),Fe.appendChild(on);const Le=document.createElement("div");Le.className="dock-cell",Le.appendChild(xt),Le.appendChild(Ve),Le.appendChild(Fe);const an=document.createTextNode("Pace"),wt=document.createElement("h2");wt.appendChild(an);const sn=ke(()=>a.get().pace<.49?"Walk":"Trot"),yt=document.createElement("output");yt.appendChild(sn);const Be=document.createElement("div");Be.className="control-line",Be.appendChild(wt),Be.appendChild(yt);const he=document.createElement("input");he.setAttribute("aria-label","Pace"),he.setAttribute("type","range"),he.setAttribute("min","0"),he.setAttribute("max","100"),S(()=>{mn(he,"value",Math.round(a.get().pace*100))}),he.addEventListener("input",p=>{b("pace",Number(p.target.value)/100)});const De=document.createElement("div");De.className="dock-cell",De.appendChild(Be),De.appendChild(he);const rn=document.createTextNode("Spectrum"),Mt=document.createElement("h2");Mt.appendChild(rn);const cn=_t(()=>i,null,(p,z)=>{const G=document.createElement("i"),T=document.createElement("button");return S(()=>Xe(T,"swatch s"+z.get())),S(()=>{J(T,"aria-label",p.get())}),S(()=>{J(T,"title",p.get())}),S(()=>{J(T,"aria-pressed",a.get().palette===z.get()?"true":"false")}),T.addEventListener("click",Ae=>{b("palette",z.get())}),T.appendChild(G),ge(T)}),ln=ke(()=>i[a.get().palette]),bt=document.createElement("span");bt.appendChild(ln);const Oe=document.createElement("div");Oe.className="swatches",Oe.appendChild(cn),Oe.appendChild(bt);const Ge=document.createElement("div");Ge.className="dock-cell",Ge.appendChild(Mt),Ge.appendChild(Oe);const un=document.createTextNode("Save still "),dn=document.createTextNode("↓"),kt=document.createElement("span");kt.appendChild(dn);const be=document.createElement("button");be.className="save-still",be.setAttribute("aria-label","Save still"),be.addEventListener("click",p=>{A()}),be.appendChild(un),be.appendChild(kt);const ot=document.createElement("div");ot.className="dock-cell photo-cell",ot.appendChild(be);const me=document.createElement("section");me.className="study-dock",me.setAttribute("aria-label","Motion controls"),me.appendChild(Le),me.appendChild(De),me.appendChild(Ge),me.appendChild(ot);const pn=kn({title:"Afterglow",text:"A four-footed light study. Each footfall leaves an impression that fades on the reflective floor. Place a firefly to draw the cat closer, or sketch a route in the overhead view and replay it.",keys:"Focus the stage. Use ← and → to orbit, ↑ and ↓ to zoom, Space to pause, and Enter to call a firefly or trace a loop. Scroll or pinch to zoom.",source:o,author:"Phosphor by Mohamed",sibling:"/demos/Verdigris.html",siblingName:"Verdigris",gpu:r}),Q=document.createElement("article");return S(()=>Xe(Q,"study afterglow"+(f.get()?" quiet-view":""))),S(()=>{J(Q,"data-mode",a.get().mode)}),S(()=>{J(Q,"data-steps",a.get().footfalls)}),S(()=>{J(Q,"data-path",a.get().route.length)}),S(()=>{J(Q,"data-palette",a.get().palette)}),Q.appendChild(I),Q.appendChild(ae),Q.appendChild(me),Q.appendChild(pn),vn(()=>{const p=document.querySelector(".study-input");m=_n(p,()=>a.get().zoom,z=>b("zoom",z),()=>{h=null,c.set([])}),v=wn(L),window.addEventListener("keydown",C)}),gn(()=>{m?.(),v?.(),n.dispose(),clearTimeout(x),window.removeEventListener("keydown",C)}),Q.__clarity_ai__={component:"Experience",readable:{world:()=>{const p=He(a.get());return le({type:"read",component:"Experience",field:"world",value:p}),p},tool:()=>{const p=He(s.get());return le({type:"read",component:"Experience",field:"tool",value:p}),p}},snapshot:()=>{const p={world:He(a.get()),tool:He(s.get())};return le({type:"snapshot",component:"Experience",value:p}),p},read(p){if(Object.prototype.hasOwnProperty.call(this.readable,p))return this.readable[p]();xn("Experience",p,"read")},actionable:{act:(...p)=>(le({type:"act",component:"Experience",action:"act",args:p}),Je(()=>b(...p))),changeTool:(...p)=>(le({type:"act",component:"Experience",action:"changeTool",args:p}),Je(()=>k(...p))),callLight:(...p)=>(le({type:"act",component:"Experience",action:"callLight",args:p}),Je(()=>P(...p))),replay:(...p)=>(le({type:"act",component:"Experience",action:"replay",args:p}),Je(()=>R(...p)))},act(p,...z){if(Object.prototype.hasOwnProperty.call(this.actionable,p))return this.actionable[p](...z);throw le({type:"unknown_action",component:"Experience",action:p}),new Error("[Clarity AI] Unknown action '"+p+"' on Experience. Declared: act, changeTool, callLight, replay")},params:{act:["id","value"],changeTool:["value"],callLight:[],replay:[]},batch(p){return p(this)},forbidden:[]},Q},"Experience")}export{jo as Experience,jo as default};
