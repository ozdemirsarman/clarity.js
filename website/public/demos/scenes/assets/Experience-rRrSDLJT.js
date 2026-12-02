import{N as G,aa as io,G as Je,E as he,ab as vt,_ as so,y as de,q as gt,e as I,d as Ie,i as ve,b as D,g as xt,f as Se,H as ro,r as co,u as lo,w as ie,J as We,x as uo,K as Re,L as wt,s as po,k as fe,M as fo}from"./exhibits-CBuLzkEn.js";import{S as ho}from"./Space-DkGvlMTw.js";import{l as mo,S as vo,a as go,p as xo,f as Ze,s as wo}from"./studies-nOuIE9gF.js";import{b as yo}from"./zoom-CkfOS-ea.js";import{m as Mo}from"./volume-BojFHtnX.js";import{a as Ve,r as bo}from"./audio-C4-km5kM.js";import"./passes-Ce-UH_B6.js";import"./particles-DWK_l-k-.js";const ko=Math.PI*2,ae=(e,t,i)=>Math.min(i,Math.max(t,e)),_e=e=>Math.atan2(Math.sin(e),Math.cos(e)),re=(e,t)=>Math.hypot(e.x-t.x,e.z-t.z),Be=(e,t,i,n)=>e+(t-e)*(1-Math.exp(-i*n)),yt=7.5,Ce=[{phase:.18,rest:.54,x:.76,z:.17},{phase:.68,rest:.54,x:.76,z:-.17},{phase:0,rest:-.55,x:-.35,z:.18},{phase:.5,rest:-.55,x:-.35,z:-.18}],ot=e=>.86+.29*e,Et=e=>.62-.08*e,Ft=e=>.44+1.1*e+.62*e*e,Lt=Array.from({length:40},(e,t)=>{const i=ko*t/40;return{x:2.85*Math.sin(i),z:1.74*(1-Math.cos(i))}});function At(e,t,i,n,l,o,a){const s=Ce[l],r=s.rest+n*(s.x-s.rest);return{id:a,foot:l,t:o,heading:i,x:e+Math.cos(i)*r-Math.sin(i)*s.z,z:t+Math.sin(i)*r+Math.cos(i)*s.z}}function Po(){const t=Ft(.44),i=[],n=2.31;for(let l=0;l<3;l++)for(const o of[2,0,3,1]){const a=(l+Ce[o].phase-n)*ot(.44)/t;if(a>0)continue;const s=a*t/2.85,r=Math.atan2(1.74*Math.sin(s),2.85*Math.cos(s));i.push(At(2.85*Math.sin(s),1.74*(1-Math.cos(s)),r,1,o,a,i.length+1))}return{time:0,x:0,z:0,heading:0,stride:n,pace:.44,velocity:t,activity:1,charge:0,palette:0,look:.08,orbit:0,tilt:0,zoom:.5,view:0,paused:!1,mode:"wander",status:"Roaming",lure:null,route:[],prints:i,footfalls:i.length,pulses:0,found:0,laps:0,trailStarted:!1,waypoint:1,sniffUntil:-1,sniff:0}}function Nt(e){return e&&Number.isFinite(e.x)&&Number.isFinite(e.z)?{x:ae(e.x,-6.5,6.5),z:ae(e.z,-6.5,6.5)}:null}function zo(e){if(!Array.isArray(e))return[];const t=[];for(const l of e){const o=Nt(l);o&&(!t.length||re(t.at(-1),o)>=.14)&&t.push(o)}if(t.length>2&&re(t[0],t.at(-1))<.16&&t.pop(),t.length<=32)return t;const i=[0];for(let l=1;l<t.length;l++)i.push(i[l-1]+re(t[l-1],t[l]));let n=1;return Array.from({length:32},(l,o)=>{const a=o*i.at(-1)/31;for(;i[n]<a&&n<i.length-1;)n++;const s=(a-i[n-1])/(i[n]-i[n-1]);return{x:t[n-1].x+(t[n].x-t[n-1].x)*s,z:t[n-1].z+(t[n].z-t[n-1].z)*s}})}function _o(e,t){let i=0;for(let n=1;n<t.length;n++)re(e,t[n])<re(e,t[i])&&(i=n);return i}function qt(e){const t=e.route.length?e.route:Lt;e.mode=e.route.length?"trail":"wander",e.status=e.route.length?"Following trail":"Roaming",e.waypoint=_o(e,t),e.lure=null,e.sniffUntil=-1}function Co(e,t,i){const n={...e};if(t==="lure"){const l=Nt(i);if(!l)return e;n.lure=l,n.mode="lure",n.status="Following light",n.sniffUntil=-1,n.charge=1,n.pulses++}else if(t==="route"){const l=zo(i);if(l.length<2)return e;n.route=l,n.waypoint=0,n.laps=0,n.trailStarted=!1,n.mode="trail",n.status="Following trail",n.sniffUntil=-1,n.lure=null,n.charge=1,n.pulses++}else if(t==="clear")n.route=[],n.laps=0,n.trailStarted=!1,qt(n);else if(t==="pause")n.paused=typeof i=="boolean"?i:!n.paused;else if(t==="pulse")n.charge=1,n.pulses++;else if(Number.isFinite(i))if(t==="pace"||t==="zoom")n[t]=ae(i,0,1);else if(t==="view"||t==="palette")n[t]=ae(Math.round(i),0,2);else if(t==="tilt")n.tilt=ae(i,-1,1);else if(t==="orbit")n.orbit=_e(i);else return e;else return e;return n}function Eo(e,t){const i=e.x,n=e.z,l=e.heading,o=e.stride;e.time+=t,e.charge*=Math.exp(-2.5*t),e.status==="Investigating"&&e.time>=e.sniffUntil&&qt(e);const a=e.route.length?e.route:Lt;if(e.mode!=="lure"){const y=(e.waypoint+1)%a.length,q=Math.min(.22,.29*re(a[e.waypoint],a[y]));re(e,a[e.waypoint])<q&&(e.mode==="trail"&&e.waypoint===0&&(e.trailStarted&&e.laps++,e.trailStarted=!0),e.waypoint=y)}const s=e.lure||a[e.waypoint],r=re(e,s),c=r<.045?l:Math.atan2(s.z-e.z,s.x-e.x),d=_e(c-l),f=t*(2.35+1.6*Math.min(1,Math.abs(d)));e.heading=_e(l+ae(d,-f,f)),e.mode==="lure"&&e.sniffUntil<0&&r<.88&&Math.abs(d)<.22&&(e.status="Investigating",e.sniffUntil=e.time+2.65,e.found++,e.charge=.85);const u=e.status==="Investigating",h=e.mode==="lure"?ae((r-.81)*2.8,.1,1):1,m=Math.max(.035,Math.cos(d)),x=u?0:Ft(e.pace)*h*m;e.velocity=Be(e.velocity,x,x<e.velocity?7.5:3.8,t),e.activity=Be(e.activity,ae(e.velocity/.35,0,1),8,t),e.sniff=Be(e.sniff,u?1:0,4,t);const w=e.lure?ae(d*1.65,-1,1):.19*Math.sin(.93*e.time)+.07*Math.cos(.46*e.time);e.look=Be(e.look,w,5,t);const v=e.velocity*t,g=l+.5*_e(e.heading-l);e.x+=Math.cos(g)*v,e.z+=Math.sin(g)*v,e.stride+=v/ot(e.pace);for(let y=0;y<Ce.length;y++){const q=Ce[y].phase,j=Math.floor(o-q)+1+q;if(j>e.stride||e.activity<.13)continue;const C=(j-o)/(e.stride-o),b=At(i+C*(e.x-i),n+C*(e.z-n),l+C*_e(e.heading-l),e.activity,y,e.time-(1-C)*t,++e.footfalls);e.prints=[...e.prints,b]}}function Fo(e,t){if(e.paused||!Number.isFinite(t)||t<=0)return e;const i={...e},n=Math.min(.25,t),l=Math.max(1,Math.ceil(n*120-1e-8));for(let o=0;o<l;o++)Eo(i,n/l);return i.prints[0]?.t<i.time-yt&&(i.prints=i.prints.filter(o=>o.t>=i.time-yt)),i}const Mt=Math.PI*2,ge=(e,t,i)=>Math.max(t,Math.min(i,e)),jt=e=>e*e*(3-2*e),De=Ce,Oe=De.map((e,t)=>{const i=e.z;return t<2?[[.42,.79,i*.83],[.32,.515,i],[.5,.171,i],[e.rest,.065,i]]:[[-.57,.785,i*.82],[-.34,.515,i],[-.69,.271,i],[e.rest,.065,i]]}),ye=[[-.73,.79,0],[-.91,.78,.01],[-1.08,.684,.04],[-1.26,.55,.07],[-1.44,.443,.109],[-1.62,.431,.13],[-1.78,.513,.128],[-1.88,.64,.107]],xe=ye,ne={legs:2,tail:18,ears:26,count:28};function Lo(e,t,i,n=1){const l=De[e],o=((t-l.phase)%1+1)%1,a=Et(i),s=ot(i),r=o<a?o:a*(1-jt((o-a)/(1-a))),c=o<a?0:Math.sin(Math.PI*(o-a)/(1-a))**1.52;return[l.rest+n*(l.x-l.rest-s*r),.065+n*c*(.118+.157*i),l.z]}function Ao(){const e=new G,t=[],i=new Float32Array(ne.count*16);function n(r){const c=new G;e.add(c),t.push(c),c.position=r.slice();const d=(t.length-1)*16;i[d]=i[d+5]=i[d+10]=i[d+15]=1,i[d+12]=-r[0],i[d+13]=-r[1],i[d+14]=-r[2]}n([0,.74,0]),n([.555,.884,0]);for(const r of Oe)for(const c of r)n(c);for(const r of ye)n(r);for(const r of[1,-1])n([.74,1.186,.146*r]);const l=new io(t,i),o=De.map(r=>[r.rest,.065,r.z]);function a(r,c,d,f,u){const h=t[r];h.position=f,h.rotation=[0,0,Math.atan2(u[1]-f[1],u[0]-f[0])-Math.atan2(d[1]-c[1],d[0]-c[0])]}function s(r){const c=r.time||0,d=r.stride||0,f=ge(r.pace??.42,0,1),u=ge(r.activity??1,0,1),h=Mt*d,m=1-u,x=ge(r.look||0,-1,1),w=u*(.014+.021*f)*Math.cos(h*2+.36)+m*.008*Math.sin(c*2.1),v=u*(.02+.028*f)*Math.sin(h*2+.25);t[0].position=[0,.74+w,0],t[0].rotation=[.021*u*Math.sin(h),0,v*.35];const g=[.555+u*.016*Math.sin(2*h),.884+.6*w,.01*u*Math.sin(h)],y=ge(r.sniff||0,0,1),q=ge(r.observerTurn||0,-.42,.42)*(1-.78*Math.abs(x))-.27*x+.022*Math.sin(c*.72),j=-.028+u*.019*Math.cos(h*2)+.012*Math.sin(c*1.71)-y*(.54+.054*Math.sin(c*6.2));t[1].position=g,t[1].rotation=[u*.01*Math.sin(h),q,j];for(let b=0;b<4;b++){const k=Oe[b],A=Lo(b,d,f,u),_=((d-De[b].phase)%1+1)%1;o[b]=A;const M=Et(f),E=_<=M?0:Math.sin(Math.PI*(_-M)/(1-M)),F=[k[0][0]+.025*u*Math.cos(Mt*_+.33),k[0][1]+w,k[0][2]],L=b<2?.112:.246,z=(b<2?-.37:-.6)+(b<2?-.9:-.6)*E*u,N=[A[0]+L*Math.sin(z),A[1]+L*Math.cos(z),A[2]],T=N[0]-F[0],X=N[1]-F[1],B=Math.max(.001,Math.hypot(T,X)),J=b<2?.307:.354,S=b<2?.394:.428,te=ge((J*J-S*S+B*B)/(2*B),0,J),le=(b<2?-1:1)*Math.sqrt(Math.max(1e-4,J*J-te*te)),K=[F[0]+(T*te-X*le)/B,F[1]+(X*te+T*le)/B,k[1][2]],W=ne.legs+4*b;a(W,k[0],k[1],F,K),a(W+1,k[1],k[2],K,N),a(W+2,k[2],k[3],N,A),t[W+3].position=A,t[W+3].rotation=[0,0,-.4*E*u]}let C=null;for(let b=0;b<ye.length;b++){const k=ye[b],A=b/(ye.length-1),_=jt(A),M=[k[0]+_*(.125+.1*Math.sin(c*.88+1)),k[1]+w*(1-A)+_*(.143+.17*Math.sin(c*1.17-1*A)-.08*u*Math.cos(h-.7)),k[2]+_*(.22+.3*Math.sin(c*1.4-A*1.7)+.17*x)],E=t[ne.tail+b];if(E.position=M,C){const F=ye[b-1],L=t[ne.tail+b-1];L.rotation=[0,Math.atan2(-(M[2]-C[2]),M[0]-C[0])-Math.atan2(-(k[2]-F[2]),k[0]-F[0]),Math.atan2(M[1]-C[1],Math.hypot(M[0]-C[0],M[2]-C[2]))-Math.atan2(k[1]-F[1],Math.hypot(k[0]-F[0],k[2]-F[2]))]}C=M}e.updateWorld();for(let b=0;b<2;b++){const k=b===0?1:-1,A=t[ne.ears+b],_=t[1].world,M=.74-.555,E=1.186-.884,F=.146*k;A.position=[_[0]*M+_[4]*E+_[8]*F+_[12],_[1]*M+_[5]*E+_[9]*F+_[13],_[2]*M+_[6]*E+_[10]*F+_[14]];const L=Math.max(0,Math.cos(c*1.37+2.4*b))**18*Math.sin(c*11+b);A.rotation=[t[1].rotation[0]+k*.036*L,q+k*.069*L-.09*x,j]}e.updateWorld(),l.update()}return s({}),{skin:l,contacts:o,update:s}}const nt=2*Math.PI,ce=(e,t,i)=>e+(t-e)*i,se=(e,t,i)=>{const n=Math.max(0,Math.min(1,(i-e)/(t-e)));return n*n*(3-2*n)},H=e=>{const t=Math.hypot(...e)||1;return e.map(i=>i/t)},Ge=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],bt=(e,t,i)=>e.map((n,l)=>ce(n,t[l],i)),V=(e,t,i)=>{const n=Math.max(0,i-Math.abs(e-t));return Math.min(e,t)-n*n/(4*i)},ee=(e,t,i,n,l,o)=>(Math.sqrt(e*e/(n*n)+t*t/(l*l)+i*i/(o*o))-1)*Math.min(n,l,o),we=(e,t,i,n,l,o,a,s=1)=>{const r=l[0]-n[0],c=l[1]-n[1],d=(l[2]-n[2])*s,f=e-n[0],u=t-n[1],h=(i-n[2])*s,m=Math.max(0,Math.min(1,(f*r+u*c+h*d)/(r*r+c*c+d*d)));return Math.sqrt((f-m*r)**2+(u-m*c)**2+(h-m*d)**2)-ce(o,a,m)},No=[.422,.745,0],qo=[.675,1.048,0];function O(e,t,i){const n=Math.abs(i);let l=2;if(t>.36&&e<.8){const o=.025*Math.cos((e+.08)*3.05);l=ee(e+.035,t-.726-o,i,.618,.239,.213),l=V(l,ee(e-.302,t-.705,i,.307,.271,.218),.055),l=V(l,ee(e+.529,t-.742,i,.327,.273,.225),.063),e>.18&&(l=V(l,we(e,t,i,No,qo,.2,.153,1.05),.08));const a=e>0?.135:.165;l=V(l,ee(e-(e>0?.384:-.525),t-.714,n-.145,a,.225,.092),.049)}if(e>.479&&t>.81){const o=e-.765,a=t-1.072;let s=ee(o-.085*a,a,i,.244,.198,.218);s=V(s,ee(e-.841,t-1.004,n-.09,.156,.112,.124),.034),s=V(s,ee(e-.963,t-.997,n-.071,.099,.067,.077),.018),s=V(s,ee(e-.953,t-.953,i,.089,.054,.086),.018),s=V(s,we(e,t,n,[.89,1.143,.082],[.831,1.142,.174],.036,.03),.014),s=V(s,we(e,t,i,[.913,1.101,0],[1.03,1.025,0],.049,.034,1.2),.022),l=V(l,s,.061)}if(t<.96&&e>-.88&&e<.825){const o=e>-.032,a=Oe[o?0:2],s=o?[.105,.073,.037,.045]:[.145,.099,.05,.048];let r=we(e,t,n,a[0],a[1],s[0],s[1],o?1.12:1.28);r=V(r,we(e,t,n,a[1],a[2],s[1]*.96,s[2],1.08),.022),r=V(r,we(e,t,n,a[2],a[3],s[2],s[3],1.03),.012);const c=a[3],d=e-c[0];if(t<.16){r=V(r,ee(d-.026,t-.063,n-c[2],.095,.048,.057),.019);for(let f=-1;f<=1;f++)r=V(r,ee(d-.077+Math.abs(f)*.012,t-.043,n-c[2]-f*.031,.048,.031,.0225),.006);r=Math.max(r,.015-t)}l=V(l,r,.059)}return l}const at=e=>[e,0,0,0,1,0,0,0],it=(e,t,i)=>[e,t,0,0,1-i,i,0,0];function Tt(e,t,i){if(t>.87&&e>.45){const w=se(.49,.72,e+.46*(t-1));return it(0,1,w)}const n=(e<-.05?2:0)+(i>=0?0:1),l=ne.legs+4*n,o=Oe[n],a=t>o[1][1]?0:t>o[2][1]?1:2,s=Math.max(0,Math.min(1,(t-o[a+1][1])/(o[a][1]-o[a+1][1]))),r=ce(o[a+1][0],o[a][0],s),c=ce(o[a+1][2],o[a][2],s),d=n<2?.146:.193,f=Math.hypot((e-r)/d,(i-c)/(.112+.022*(n>=2))),u=1-se(.7,1.49,f),h=(1-se(.62,.9,t))*ce(1,u,se(.335,.426,t));if(h<=.001)return at(0);let m=0,x=1;return t>o[1][1]-.073?(m=0,x=se(o[1][1]-.073,o[1][1]+.073,t)):t>o[2][1]-.043?(m=1,x=se(o[2][1]-.043,o[2][1]+.043,t)):(m=2,x=se(.075,o[2][1]-.041,t)),[l+m,l+m+1,0,0,h*x,h*(1-x),1-h,0]}class Ut{p=[];n=[];uv=[];kind=[];joints=[];weights=[];indices=[];vertex(t,i,n,l,o){const a=this.p.length/3;return this.p.push(...t),this.n.push(...i),this.uv.push(...n),this.kind.push(l),this.joints.push(o[0],o[1],o[2],o[3]),this.weights.push(o[4],o[5],o[6],o[7]),a}grid(t,i,n){const l=this.p.length/3;for(let o=0;o<=i;o++)for(let a=0;a<=t;a++)if(n(a/t,o/i),a&&o){const s=l+o*(t+1)+a;this.indices.push(s-t-2,s-t-1,s,s-t-2,s,s-1)}}tube(t,i,n,l,o=6){const a=this.p.length/3;for(let s=0;s<t.length;s++){const r=s/(t.length-1),c=t[Math.max(0,s-1)],d=t[Math.min(t.length-1,s+1)],f=H(d.map((x,w)=>x-c[w])),u=H(Ge(f,Math.abs(f[2])<.91?[0,0,1]:[0,1,0])),h=Ge(f,u),m=typeof l=="function"?l(r):l;for(let x=0;x<=o;x++){const w=x/o*nt,v=u.map((y,q)=>y*Math.cos(w)+h[q]*Math.sin(w)),g=t[s].map((y,q)=>y+i[s]*v[q]);if(this.vertex(g,v,[x/o,r],n,m),x&&s){const y=a+s*(o+1)+x;this.indices.push(y-o-2,y-o-1,y,y-o-2,y,y-1)}}}}geo(){const t=(n,l)=>({data:new Float32Array(n),size:l}),i=new Je({attributes:{position:t(this.p,3),normal:t(this.n,3),uv:t(this.uv,2),part:t(this.kind,1),jointIds:t(this.joints,4),weights:t(this.weights,4)},index:this.p.length/3>65535?new Uint32Array(this.indices):new Uint16Array(this.indices)});return i.bounds={center:[-.34,.75,0],radius:2.25},i}}function jo(e){const i=[-.956,-.044,-.346],n=121,l=80,o=41,a=n*l,s=new Float32Array(n*l*o),r=new Int32Array(s.length);r.fill(-1);for(let x=0;x<o;x++)for(let w=0;w<l;w++)for(let v=0;v<n;v++)s[v+w*n+x*a]=O(i[0]+v*.0175,i[1]+w*.0175,i[2]+x*.0175);const c=[0,1,0,1,0,1,0,1],d=[0,0,1,1,0,0,1,1],f=[0,0,0,0,1,1,1,1],u=c.map((x,w)=>x+d[w]*n+f[w]*a),h=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],m=new Float32Array(8);for(let x=0;x<o-1;x++)for(let w=0;w<l-1;w++)for(let v=0;v<n-1;v++){const g=v+w*n+x*a;let y=0;for(let M=0;M<8;M++)m[M]=s[g+u[M]],m[M]<0&&(y|=1<<M);if(!y||y===255)continue;let q=0,j=0,C=0,b=0;for(const[M,E]of h){if(m[M]<0==m[E]<0)continue;const F=m[M]/(m[M]-m[E]);b++,q+=ce(c[M],c[E],F),j+=ce(d[M],d[E],F),C+=ce(f[M],f[E],F)}const k=[i[0]+(v+q/b)*.0175,i[1]+(w+j/b)*.0175,i[2]+(x+C/b)*.0175],A=.003,_=H([O(k[0]+A,k[1],k[2])-O(k[0]-A,k[1],k[2]),O(k[0],k[1]+A,k[2])-O(k[0],k[1]-A,k[2]),O(k[0],k[1],k[2]+A)-O(k[0],k[1],k[2]-A)]);if(r[g]=e.vertex(k,_,[0,0],0,Tt(...k)),!(!v||!w||!x))for(const[M,E,F]of[[1,n,a],[2,a,1],[4,1,n]]){if(m[0]<0==m[M]<0)continue;const L=r[g],z=r[g-E],N=r[g-E-F],T=r[g-F];Math.min(z,N,T)<0||(m[0]<0?e.indices.push(L,z,N,L,N,T):e.indices.push(L,T,N,L,N,z))}}}function Ke(e,t){const i=[];for(let n=0;n<=t;n++){const l=n/t,o=1-l;i.push(e[0].map((a,s)=>o**3*a+3*l*o*o*e[1][s]+3*l*l*o*e[2][s]+l**3*e[3][s]))}return i}function kt(e,t,i,n,l){e.grid(14,9,(o,a)=>{const s=o*nt,r=(a-.5)*Math.PI,c=[Math.cos(s)*Math.cos(r),Math.sin(r),Math.sin(s)*Math.cos(r)];e.vertex(t.map((d,f)=>d+c[f]*i[f]),H(c.map((d,f)=>d/i[f])),[o,a],n,l)})}function To(e,t){const i=[.935,1.106,t*.151],n=at(1),l=H([.74,.12,t*.66]),o=H([-.664,.055,t*.744]),a=H(Ge(o,l)).map(r=>r*t);function s(r,c,d=0){const f=Math.max(0,1-r*r)**.82,u=c*f*(c>0?.04:.033)+.011*r,h=.024*(1-r*r)*(1-c*c)+d;return i.map((m,x)=>m+o[x]*(r*.081)+a[x]*u+l[x]*h)}e.grid(29,13,(r,c)=>{const d=2*r-1,f=2*c-1,u=H(l.map((h,m)=>h+d*.39*o[m]+f*.42*a[m]));e.vertex(s(d,f,.005),u,[d,f*(1-d*d)+.15*d],3,n)});for(const r of[-1,1]){const c=[],d=[];for(let f=0;f<=22;f++){const u=-1+2*f/22;c.push(s(u,r,.006)),d.push(95e-5+.003*(1-u*u)*(r>0?1:.75))}e.tube(c,d,r>0?9.3:9.05,n,7)}}function Uo(e,t,i){const n=o=>it(1,ne.ears+i,se(0,.65,o)),l=(o,a,s)=>{const r=(1-a)**.82,c=Math.sin(Math.PI*a),d=t*(.109+.108*a+.102*o*r-(s?0:.017)*(1-a)),f=1.083+.333*a+.016*(1-a)*(1-o*o)+.031*(1-o)*.5*(1-a),u=.035*(1-o*o)*c;return[.797-.089*a-.077*o*r-.018*o*o*r+(s?.018*r-u:-.097*r-.039*c),f,d]};for(const o of[!0,!1])e.grid(21,19,(a,s)=>{const r=2*a-1,c=l(r,s,o),d=l(Math.min(1,r+.003),s,o),f=l(r,Math.min(1,s+.003),o),u=H(Ge(d.map((h,m)=>h-c[m]),f.map((h,m)=>h-c[m])));e.vertex(c,u.map(h=>h*(o?-t:t)),[r,s],o?2:0,n(s))});for(const o of[-1,1]){e.grid(5,23,(r,c)=>{const d=l(o,c,!0),f=l(o,c,!1),u=bt(d,f,r);u[2]+=t*o*.015*Math.sin(r*Math.PI)*(1-c),e.vertex(u,H([.08-.8*r,.28,t*o]),[o,c],0,n(c))});const a=[],s=[];for(let r=0;r<=19;r++){const c=r/19;a.push(l(o,c,!0)),s.push(.002+(.008+.004*Math.sin(Math.PI*c))*(1-c))}e.tube(a,s,0,n,8)}for(let o=0;o<17;o++){const a=.14+o*.027,s=(o%2?1:-1)*(.88+.06*Math.sin(o)),r=l(s,a,!0),c=l(s*.45,a+.16,!0);e.tube([r,bt(r,c,.56).map((d,f)=>d+(f===0?.004:0)),c],[.001,.0012,15e-5],7,n(a),4)}}function Io(e){const t=at(1);for(const[i,n]of[1,-1].entries()){Uo(e,n,i),To(e,n);for(let o=0;o<9;o++){const a=Math.floor(o/3),s=o%3,r=[1.007+.009*s,.99+.016*a+.003*Math.cos(o),n*(.106+.007*s)],c=[.889+.086*Math.cos(o*1.68),.869+.026*o+.032*Math.sin(o*2.23),n*(.346+.166*((o*.618+.24)%1))],d=[r[0]+.019+.014*Math.sin(o*2),r[1]+.017+.008*Math.cos(o),n*(.169+.012*s)],f=[c[0]+.062,c[1]+.047-.008*a,n*(Math.abs(c[2])-.08)];e.tube(Ke([r,d,f,c],9),Array.from({length:10},(u,h)=>.00155*(1-h/9)+15e-5),5+.024*o,t,5),kt(e,r,[.006,.004,.005],6,t)}for(let o=0;o<3;o++){const a=[.861-o*.015,1.165+o*.004,n*(.143+.015*o)],s=[.84-o*.042,1.26+o*.039,n*(.238+o*.016)];e.tube(Ke([a,[a[0]+.017,1.202,n*.186],[s[0]+.028,s[1]-.015,s[2]-.015*n],s],7),Array.from({length:8},(r,c)=>.00175*(1-c/7)+15e-5),5,t,4)}const l=Ke([[1.06,.988,0],[1.052,.968,n*.016],[1.033,.967,n*.055],[1.014,.98,n*.088]],13);e.tube(l,l.map((o,a)=>.0023+.0011*Math.sin(a/13*Math.PI)),4,t,5)}e.grid(24,13,(i,n)=>{const l=i*nt,o=n,a=Math.cos(l),s=Math.sin(l),r=.048*a*(.77+.23*s)*o,c=1.019+.03*s*o+.008*Math.abs(a)*o,d=[1.045+.026*(1-o*o)-.002*s,c,r];e.vertex(d,H([1,s*o*.55,a*o*.63]),[a*o,s*o],8,t)});for(const i of[-1,1])kt(e,[1.061,1.021,i*.024],[.0035,.006,.01],4,t);e.tube([[1.061,1.003,0],[1.06,.994,0],[1.06,.984,0]],[.0024,.0026,.0015],4,t,6)}function So(e){const t=[],i=[],n=xe.length;for(let l=0;l<n-1;l++)for(let o=0;o<5;o++){const a=o/5,s=(l+a)/(n-1),r=xe[Math.max(0,l-1)],c=xe[l],d=xe[l+1],f=xe[Math.min(n-1,l+2)];t.push(c.map((u,h)=>.5*(2*u+(-r[h]+d[h])*a+(2*r[h]-5*u+4*d[h]-f[h])*a*a+(-r[h]+3*u-3*d[h]+f[h])*a**3))),i.push(.084*(1-.68*s)*Math.min(1,(1-s)*9)**.42)}t.push(xe.at(-1)),i.push(.002),e.tube(t,i,1,l=>{const o=l*(n-1),a=Math.min(n-2,Math.floor(o));return it(ne.tail+a,ne.tail+a+1,o-a)},22)}function Wo(e){const t=new Ut,i=[],n=[];let l=0,o=172604;function a(){return o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296}for(let s=0;s<e.indices.length;s+=3){const r=e.indices[s],c=e.indices[s+1],d=e.indices[s+2];if(e.kind[r]>2||e.kind[c]>2||e.kind[d]>2)continue;const f=r*3,u=c*3,h=d*3,m=e.p[u]-e.p[f],x=e.p[u+1]-e.p[f+1],w=e.p[u+2]-e.p[f+2],v=e.p[h]-e.p[f],g=e.p[h+1]-e.p[f+1],y=e.p[h+2]-e.p[f+2];l+=Math.hypot(x*y-w*g,w*v-m*y,m*g-x*v),n.push(s),i.push(l)}for(let s=0;s<14400;s++){const r=a()*l;let c=0,d=n.length-1;for(;c<d;){const M=c+d>>1;i[M]<r?c=M+1:d=M}const f=n[c],u=e.indices.slice(f,f+3),h=Math.sqrt(a()),m=a(),x=[1-h,h*(1-m),h*m],w=[0,0,0],v=[0,0,0],g=new Map;for(let M=0;M<3;M++){const E=u[M],F=x[M];for(let L=0;L<3;L++)w[L]+=e.p[E*3+L]*F,v[L]+=e.n[E*3+L]*F;for(let L=0;L<4;L++){const z=E*4+L,N=e.joints[z],T=e.weights[z]*F;T>0&&g.set(N,(g.get(N)||0)+T)}}const y=a(),j=.0015+.018*a()**7,C=w.map((M,E)=>M+v[E]*j),b=[...g].sort((M,E)=>E[1]-M[1]).slice(0,4);for(;b.length<4;)b.push([0,0]);const k=b.reduce((M,E)=>M+E[1],0),A=[...b.map(M=>M[0]),...b.map(M=>M[1]/k)],_=t.p.length/3;for(const M of[[-1,-1],[1,-1],[1,1],[-1,1]])t.vertex(C,v,M,y,A);t.indices.push(_,_+1,_+2,_,_+2,_+3)}return t.geo()}function Ro(e){let t=42152;const i=()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296);function n(o,a){let s=o.slice(),r=[0,1,0];for(let c=0;c<10;c++){const d=O(...s),f=s[0],u=s[1],h=s[2],m=.0025,x=[O(f+m,u,h)-O(f-m,u,h),O(f,u+m,h)-O(f,u-m,h),O(f,u,h+m)-O(f,u,h-m)],w=Math.hypot(...x)/(2*m);if(r=H(x),Math.abs(d)<3e-4||w<.05)break;const v=Math.max(-.05,Math.min(.05,d/w));s=s.map((g,y)=>g-r[y]*v)}return s.map((c,d)=>c+a*r[d])}const l=[{p:[[.93,1.129,.112],[.885,1.183,.153],[.771,1.167,.213],[.723,1.121,.21]],d:[.002,.0044,9e-4],n:6,power:1},{p:[[.938,1.08,.116],[.918,1.055,.166],[.811,1.044,.236],[.735,1.07,.215]],d:[.0022,.0052,9e-4],n:9,power:.87},{p:[[1.021,.99,.065],[.965,.978,.133],[.848,.972,.225],[.749,.995,.188]],d:[8e-4,.0046,.0022],n:10,power:.95},{p:[[1.038,1.01,.052],[1.011,1.03,.086],[.982,1.031,.135],[.955,1.033,.148]],d:[5e-4,.0031,.0019],n:7,power:.82},{p:[[.816,.938,.145],[.674,.888,.165],[.626,.659,.176],[.535,.483,.121]],d:[.0023,-.0018,.0071],n:14,power:1.29},{p:[[.551,.501,.09],[.476,.561,.201],[.291,.761,.222],[.36,.914,.188]],d:[.008,.0025,.0038],n:9,power:.94},{p:[[.66,.93,.035],[.574,.807,.053],[.574,.607,.063],[.484,.453,.067]],d:[.002,0,.0057],n:8,power:.91},{p:[[.425,.941,.138],[.191,.97,.169],[-.262,.864,.184],[-.478,.93,.159]],d:[.002,.0045,.0039],n:12,power:.79},{p:[[.187,.809,.212],[-.007,.837,.225],[-.22,.653,.179],[-.456,.641,.18]],d:[.004,.0041,.0014],n:7,power:.43},{p:[[.201,.534,.153],[.045,.486,.178],[-.161,.529,.182],[-.296,.588,.153]],d:[.005,.0022,.0031],n:6,power:.65},{p:[[-.331,.864,.178],[-.503,.979,.219],[-.73,.839,.212],[-.659,.65,.228]],d:[.0041,.0045,.0015],n:10,power:.99},{p:[[-.59,.863,.219],[-.567,.729,.265],[-.314,.627,.231],[-.337,.516,.242]],d:[.0045,.0017,.0031],n:8,power:.68},{p:[[-.355,.511,.224],[-.426,.428,.226],[-.659,.342,.215],[-.677,.276,.2]],d:[.0028,.0012,.0023],n:6,power:.75},{p:[[-.688,.283,.201],[-.665,.212,.208],[-.583,.114,.201],[-.495,.061,.21]],d:[.0021,.0011,.0022],n:6,power:.83},{p:[[.424,.758,.213],[.33,.643,.251],[.324,.512,.221],[.385,.378,.215]],d:[.0046,.0011,.004],n:8,power:.79},{p:[[.383,.402,.211],[.436,.291,.211],[.48,.223,.202],[.52,.121,.184]],d:[.0024,.001,.0026],n:7,power:.83}];for(const o of[-1,1])for(const a of l)for(let s=0;s<a.n;s++){const r=s-(a.n-1)/2,c=i(),d=25,f=64e-5+.00123*i()**2,u=.105*i(),h=1-.1*i(),m=[],x=[];for(let w=0;w<=d;w++){const v=w/d,g=u+(h-u)*v,y=1-g,q=a.p[0].map((C,b)=>y**3*C+3*g*y*y*a.p[1][b]+3*g*g*y*a.p[2][b]+g**3*a.p[3][b]),j=.38+.72*Math.sin(g*Math.PI)+.14*Math.sin(g*4.4+c*8);for(let C=0;C<3;C++)q[C]+=a.d[C]*(r*j+.55*Math.sin(g*10+c*3));q[2]*=o,m.push(n(q,.0026+.0017*c)),x.push(f*(.12+.88*Math.sin(Math.PI*v)**.48))}e.tube(m,x,10+a.power*.67+c*.12,w=>Tt(...m[Math.min(d,Math.round(w*d))]),5)}}const It=`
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
}`,st=`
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
}`,Vo=`
in vec3 vWorld,vNorm,vRest;in float vPart;in vec2 vUv;
uniform vec3 cameraPosition,uPhosphor,uIris;
uniform vec4 uFeline;
out vec4 pixel;
${st}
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
}`,Bo=It.replace("void main(){",st+`
void main(){`).replace("gl_Position=projectionMatrix*viewMatrix*w;",`
  vec4 eye=viewMatrix*w;
  float r=(.0008+.0012*part+.0026*pow(part,6.))*(1.+1.5*sites(position)*smoothstep(.74,.99,part));
  eye.xy+=uv*r;
  gl_Position=projectionMatrix*eye;
`),Do=`
in vec3 vWorld,vNorm,vRest;in vec2 vUv;in float vPart;
uniform vec3 cameraPosition,uPhosphor;
uniform vec4 uFeline;
out vec4 pixel;
${st}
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
}`,Pt=[[.012,1.02,.252],[1.13,.45,.055],[.62,.238,1.12]],zt=[[.37,.87,.46],[1.17,.93,.37],[.84,.74,1.3]];function Oo(){const e=Ao(),t=new Ut;jo(t),So(t),Io(t),Ro(t);const i={uFelineJoints:{value:e.skin.texture},uPhosphor:{value:Pt[0]},uIris:{value:zt[0]},uFeline:{value:[0,.5,0,0]}},n=t.geo(),l=new G(n,he({vertex:It,fragment:Vo,uniforms:i,cull:"none"}));l.name="Articulated phosphor coat, orbital lenses and vibrissae";const o=Wo(t),a=new G(o,he({vertex:Bo,fragment:Do,uniforms:i,cull:"none",blend:"add",depthWrite:!1}));a.name="Suspended phosphor grains",a.order=3;const s=new G;s.name="Nocturne · luminous domestic cat",s.add(l,a);function r(c={}){e.update(c);const d=Math.max(0,Math.min(2,c.palette|0));i.uPhosphor.value=Pt[d],i.uIris.value=zt[d],i.uFeline.value=[c.time||0,c.charge??.5,c.pace??.45,c.sniff||0]}return r({}),{node:s,update:r,contacts:e.contacts,dispose(){n.dispose(),o.dispose(),e.skin.dispose()}}}const St=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],Go=`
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
}`,Xo=`in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 surface;
void main(){ vec4 w=modelMatrix*vec4(position,1.);surface=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;function Jo(e){const i=new Je({attributes:{position:{data:[-44,0,-44,44,0,-44,44,0,44,-44,0,-44,44,0,44,-44,0,44]}}}),n=new G(i,he({vertex:Xo,fragment:Go,uniforms:e,depthWrite:!1,cull:"none"}));return n.name="Brushed obsidian · etched field grid",n.order=-30,n}const $o=`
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
}`,Ho=`in vec2 uv; in float flicker; uniform vec3 uBeam;out vec4 pixel;
void main(){float r=dot(uv,uv);if(r>1.)discard;
 vec3 c=uBeam*.68*exp(-4.*r)+mix(uBeam,vec3(1.),.45)*.87*exp(-19.*r);
 pixel=vec4(c*flicker,1.);}`;function Yo(e){let t=e;return()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)}function Zo(e){const t=Yo(543182),i=470,n=[],l=[];for(let s=0;s<i;s++){const r=t()*2*Math.PI,c=.14+2.65*t()**.58;s<310?n.push(Math.cos(r)*c,.04+1.15*t()**2,Math.sin(r)*c,.04+.1*t()):n.push(-1.15+1.6*t(),.76+.25*t(),(t()-.5)*.62,-.21-.18*t()),l.push(t(),t(),t(),t())}const o=new Je({instances:i,attributes:{position:{data:St},drift:{data:n,size:4,instanced:!0},seed:{data:l,size:4,instanced:!0}}}),a=new G(o,he({vertex:$o,fragment:Ho,uniforms:e,blend:"add",depthWrite:!1,cull:"none"}));return a.cull=!1,a.name="Airborne ions",a.order=6,a}const Ko=`
in vec3 position;in vec4 mark;in vec2 toe;uniform mat4 viewMatrix,projectionMatrix;
out vec2 uv;out float age;out float side;
void main(){
 uv=position.xy;
 float c=cos(mark.z),s=sin(mark.z),width=.083*(toe.x>=2.?.92:1.);
 vec2 local=vec2(uv.x*.108,uv.y*width);
 vec2 ground=mark.xy+vec2(c*local.x-s*local.y,s*local.x+c*local.y);
 age=mark.w;side=toe.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(ground.x,.008,ground.y,1.);
}`,Qo=`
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
}`,en=`
in vec3 position;in vec4 ends;uniform mat4 viewMatrix,projectionMatrix;out vec2 uv;
void main(){
 vec2 a=ends.xy,b=ends.zw,delta=b-a;float l=max(length(delta),.0001);
 vec2 normal=vec2(-delta.y,delta.x)/l;float f=position.x*.5+.5;
 vec2 pt=mix(a,b,f)+normal*position.y*.023;
 uv=vec2(f*l,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(pt.x,.016,pt.y,1.);
}`,tn=`
in vec2 uv;uniform vec4 uLab;uniform vec3 uBeam;out vec4 pixel;
void main(){float along=.28+.72*smoothstep(.34,.66,.5+.5*cos(uv.x*42.-uLab.x*2.5));float energy=exp(-5.*uv.y*uv.y)*along;pixel=vec4(uBeam*.48*energy,1.);}
`,on=`
in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 uBeacon,uLab;out vec2 uv;out float altitude;
void main(){
 float t=uLab.x;altitude=.31+.058*sin(t*3.1);
 vec3 p=vec3(uBeacon.x+.032*sin(t*5.1),altitude,uBeacon.y+.042*cos(t*3.6));
 vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*.137;uv=position.xy;
 gl_Position=projectionMatrix*v;
}`,nn=`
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
}`,an=`
in vec3 position;uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uBeacon;out vec2 uv;
void main(){uv=position.xy;vec2 p=uBeacon.xy+uv*.38;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.014,p.y,1.);}
`,sn=`
in vec2 uv;uniform vec4 uLab;uniform vec3 uBeam;out vec4 pixel;
void main(){float r=length(uv);if(r>.99)discard;
 float halo=exp(-r*r*4.5)*.10+exp(-r*r*32.)*.29;
 float w=fract(uLab.x*.8);
 float pulse=exp(-abs(r-w)*53.)*.23*(1.-w);
 pixel=vec4(mix(uBeam,vec3(1.,.65,.2),.48)*(halo+pulse),1.);
}`;function rn(e){const i=new Float32Array(256),n=new Float32Array(64*2),l=new Float32Array(64*4),o=new G,a=[];function s(u,h,m,x={},w=!1){const v=new Je({attributes:{position:{data:St},...x},instances:w?0:void 0}),g=new G(v,he({vertex:h,fragment:m,uniforms:e,blend:"add",depthWrite:!1,cull:"none"}));return g.cull=!1,g.order=5,g.name=u,o.add(g),a.push(v),g}const r=s("Feline phosphor impressions",Ko,Qo,{mark:{data:i,size:4,instanced:!0,dynamic:!0},toe:{data:n,size:2,instanced:!0,dynamic:!0}},!0),c=s("Drawn light trail",en,tn,{ends:{data:l,size:4,instanced:!0,dynamic:!0}},!0),d=s("Firefly beacon",on,nn),f=s("Firefly landing glow",an,sn);return{root:o,update(u,h){const m=u.prints||[],x=Math.min(64,m.length);for(let g=0;g<x;g++){const y=m[m.length-x+g];i.set([y.x,y.z,y.heading,h-y.t],g*4),n.set([y.foot,y.foot%2===0?1:-1],g*2)}r.visible=x>0,r.geometry.instances=x,r.geometry.touch("mark"),r.geometry.touch("toe");const w=u.route||[],v=Math.max(0,Math.min(64,w.length-1));for(let g=0;g<v;g++)l.set([w[g].x,w[g].z,w[g+1].x,w[g+1].z],g*4);c.visible=v>0,c.geometry.instances=v,c.geometry.touch("ends"),d.visible=f.visible=!!u.lure,u.lure&&(e.uBeacon.value=[u.lure.x,u.lure.z,0,0])},dispose(){for(const u of a)u.dispose()}}}function cn(e){const t={value:vt.create()},i={value:0},n=new Map,l=[];function o(c){if(n.has(c))return n.get(c);const d=c.vertex.replace(/void\s+main\s*\(/,"void drawCoat(")+`
uniform mat4 uWetInverse; uniform float uWetTime; out vec3 wetPoint;
void main(){
 drawCoat(); vec4 reflected=uWetInverse*gl_Position;
 wetPoint=reflected.xyz/reflected.w;float depth=max(0.,-wetPoint.y);
 float wave=sin(wetPoint.z*42.+wetPoint.x*21.+uWetTime*.62)+.45*sin(wetPoint.x*77.-uWetTime);
 gl_Position.x+=wave*depth*.0048*gl_Position.w;
}`,f=c.fragment.match(/\bout\s+vec4\s+(\w+)\s*;/)[1],u=c.fragment.replace(/void\s+main\s*\(/,"void shadeCoat(")+`
in vec3 wetPoint; uniform float uWetTime;
void main(){
 shadeCoat();
 float depth=abs(wetPoint.y),sheet=.5+.5*sin(24.*wetPoint.z+18.*wetPoint.x+uWetTime*.38
          +.8*sin(9.*wetPoint.x-11.*wetPoint.z));
 float veil=.08+.92*smoothstep(.24,.92,sheet);
 float reflectance=(.228*exp(-depth*2.31)+.006)*mix(1.,veil,smoothstep(.03,.34,depth));
 ${f}.rgb*=vec3(.88,.98,1.04)*reflectance;
}`,h=he({vertex:d,fragment:u,uniforms:{...c.uniforms,uWetInverse:t,uWetTime:i},defines:c.defines,depthTest:!0,depthWrite:!1,cull:"none",blend:"add"}),m=he({vertex:d,fragment:"out vec4 depthOnly;void main(){depthOnly=vec4(0.);}",uniforms:h.uniforms,defines:h.defines,depthTest:!0,depthWrite:!0,colorWrite:!1,cull:"none"}),x={colour:h,depth:m};return n.set(c,x),x}function a(c){const d=c.material?o(c.material):null,f=new G(c.geometry,d?.colour);if(d&&c.geometry){const u=new G(c.geometry,d.depth);u.name="Mirror occlusion",u.order=-20,u.cull=!1,f.add(u)}f.cull=!1,f.name=c.name?"Reflection · "+c.name:"Reflected joint",f.order=-9+Math.min(6,c.order*.05),l.push([c,f]);for(const u of c.children)f.add(a(u));return f}const s=new G;s.scale=[1,-1,1],s.position=[0,-.007,0],s.add(a(e));function r(c,d){for(const[f,u]of l)u.position=f.position,u.rotation=f.rotation,u.scale=f.scale,u.quaternion=f.quaternion,u.visible=f.visible;c&&vt.invert(t.value,c.viewProjection),i.value=d}return{node:s,update:r}}const Qe=[[.028,1,.33],[1,.47,.08],[.58,.23,1]],_t=[[.018,.26,.09],[.32,.13,.032],[.145,.07,.27]],et={fov:36,near:.045,far:75,position:[2.5,1.25,-2.7],lookAt:[0,.65,0]},tt=(e,t,i)=>Math.min(i,Math.max(t,e));function ln(){return{data:Mo([48,32,40],(t,i,n)=>{const l=(t-.5)*2,o=(i-.5)*2,a=(n-.5)*2,s=Math.max(0,1-l*l)*Math.max(0,1-o*o)*Math.max(0,1-a*a),r=.34+.17*Math.sin(5.7*t+1.6*Math.sin(n*5))+.11*Math.cos(n*7-t*3.4),c=i-r,d=a+.27*Math.sin(6*t+5*c),f=Math.exp(-28*c*c-3.8*d*d),u=.64+.15*Math.sin(12*t+3*Math.cos(6*n+8*i))+.13*Math.cos(13*n+10*t*t)+.08*Math.sin(20*i+3*Math.sin(7*t)),h=.52+.48*Math.sin(12*t+11*n+17*i+2.7*Math.sin(6.8*n+2*Math.sin(t*9))+1.7*Math.sin(13*t-7*n)),m=.25+.75*h*h;return Math.max(0,s*f*u*m)}),beams:[{id:0,name:"Laminar field mist"},{id:1,name:"Low phosphor vapour"}],steps:22,sunSteps:0,density:1.7,settings(t={}){const i=t.x||0,n=t.z||0,l=t.time||0,o=_t[t.palette]||_t[0];return[{position:[i-1.2,.17,n+1.67],rotation:[0,.41,.03],offset:[-3.2,-.6,-.95],scale:[6.4,2.28,1.9],color:o,opacity:.32+.05*Math.sin(l*.36)},{position:[i+.68,-.03,n-1.65],rotation:[0,-.62,.04],offset:[-2.3,-.36,-.81],scale:[4.6,1.2,1.62],color:o,opacity:.215+.038*Math.cos(l*.41)}]}}}function un(){const e=new G,t=Oo(),i=new G,n={uLab:{value:[0,0,0,0]},uCat:{value:[0,0,0,.5]},uBeam:{value:Qe[0]},uBeacon:{value:[0,0,0,0]},uWave:{value:[0,0,0,0]}};i.name="Living phosphor specimen",i.add(t.node);const l=cn(i),o=Jo(n),a=Zo(n),s=rn(n);e.add(o,l.node,i,s.root,a);let r=-1,c=0,d=0;function f(u={},h=0,m=1,x){const w=u.time??h,v=u.x??0,g=u.z??0,y=u.heading??0,q=tt(w-r,0,.1);r<0||w<r-.01?c=y:c+=Math.atan2(Math.sin(y-c),Math.cos(y-c))*(1-Math.exp(-q*5.4)),r=w;const j=u.palette??0,C=u.charge??.48;n.uLab.value=[w,j,u.activity||0,u.pace||0],n.uCat.value=[v,g,y,C],n.uBeam.value=Qe[j]||Qe[0],u.pulses!==void 0&&u.pulses!==d&&(n.uWave.value=[v,g,w,1],d=u.pulses),i.position=[v,0,g],i.rotation=[0,-y,0];const b=c-.63+(u.orbit||0),k=Math.atan2(Math.sin(y-b),Math.cos(y-b)),A=(u.view??0)===0&&u.mode!=="lure"?tt(k*.7,-.34,.34)*Math.max(0,Math.cos(k*.68)):0;if(t.update({...u,time:w,observerTurn:A}),s.update(u,w),x&&!u.drawing){const _=u.view??0,M=u.orbit||0,E=tt(u.zoom??.5,0,1),F=u.tilt||0,L=Math.max(1,.81/Math.max(.48,m));let z,N,T,X=v,B=g,J,S;if(_===2)if(z=(7.05-2.6*E)*Math.max(1,1/m),N=-.61+M,T=1.17+F*.19,J=.07,S=0,u.route?.length>1){const W=[v,...u.route.map(Y=>Y.x)],$=[g,...u.route.map(Y=>Y.z)],Me=Math.max(...W)-Math.min(...W),Q=Math.max(...$)-Math.min(...$);X=(Math.min(...W)+Math.max(...W))*.5,B=(Math.min(...$)+Math.max(...$))*.5,z=Math.max(z,(1+.08*(.5-E))*(Math.hypot(Me,Q)+1.6)/(.85*Math.min(1,m)))}else u.lure&&(X+=(u.lure.x-v)*.16,B+=(u.lure.z-g)*.16);else _===1?(z=(5.5-2.1*E)*L,N=c-1.28+M,T=.29+F*.24,J=.63,S=.025):(z=(4.12-1.22*E)*L,N=b,T=.205+F*.22,J=.65,S=.067);if(_!==2){const W=Math.abs(Math.sin(N-y)),$=Math.abs(Math.cos(N-y)),Q=(3.06*W+.56*$)/(.92*m*2*Math.tan(36*Math.PI/360));z=Math.max(z,Q*(1.12-.29*E));const Y=.32*W*W;X-=Y*Math.cos(y),B-=Y*Math.sin(y)}const te=z*Math.cos(T),le=_===2?47:36,K=m>1.12?2*z*Math.tan(le*Math.PI/360)*m*S:0;X-=Math.sin(N)*K,B+=Math.cos(N)*K,x.perspective(le,m,et.near,et.far),x.place([X+te*Math.cos(N),Math.max(.28,J+z*Math.sin(T)),B+te*Math.sin(N)],[X,J,B])}l.update(x,w)}return{root:e,camera:et,volume:ln(),lighting:{background:"#02060a",sky:"#a7e9db",ground:"#122b2e",sun:"#b4ffee",ambient:.65,intensity:1.45,position:[3,5,-4]},lens:{bloom:.32,threshold:.69,levels:4,exposure:1.04,grain:0},update:f,dispose(){t.dispose(),o.geometry.dispose(),a.geometry.dispose(),s.dispose()}}}const Xe=24e3,pn=[293.66,369.99,220,246.94],dn={layers:[{wave:"noise",seed:217,time:6,filter:510,highpass:130,attack:1.5,release:1.7,volume:.16},{wave:"sine",freq:73.416,time:6,attack:1.5,release:2.1,volume:.1},{wave:"sine",freq:110.1,time:6,attack:2,release:2,volume:.06}]};function fn(e){const t=pn[e];return{layers:[{wave:"noise",seed:503+49*e,freq:1450,time:.091,highpass:90,filter:[1460,210],attack:.006,release:.079,volume:.27},{wave:"sine",freq:[98+4*e,48],time:.12,attack:.003,release:.108,volume:.33},{wave:"triangle",freq:t,time:.29,filter:[1470,400],attack:.012,release:.25,volume:.125},{wave:"sine",freq:t*2.995,time:.36,at:.013,attack:.016,release:.29,volume:.048}]}}function Ct(e){const t=e?440:369.99;return{layers:[{wave:"sine",freq:[t*.996,t],time:.78,attack:.015,release:.69,volume:.37},{wave:"triangle",freq:t*1.5,time:.86,at:.064,filter:[2700,770],attack:.032,release:.73,volume:.17},{wave:"sine",freq:t*2,time:.66,at:.113,attack:.044,release:.54,volume:.085},{wave:"noise",seed:721,time:.29,highpass:1900,filter:[4100,900],attack:.08,release:.17,volume:.054}]}}function hn(){const t=new Float32Array(Xe*4);for(let i=0;i<t.length;i++){const n=i/Xe,l=.5-.5*Math.cos(2*Math.PI*n/4),o=2*Math.PI*(27*n+.7*Math.sin(2*Math.PI*n/4)),a=.44*Math.sin(o)+.26*Math.sin(2*o-.28)+.15*Math.sin(3*o+.72)+.07*Math.sin(5*o),s=.42+.58*Math.pow(.5+.5*Math.cos(o-.5),2);t[i]=(.2+.8*l)*s*a}return t}function mn(){const e=Ve.bus("Afterglow"),t=new Map;let i=!1,n=null,l=!1,o=null,a=null,s=null,r=!0,c=-1,d=-1,f=-1;function u(v,g){if(!t.has(v)){const y=typeof g=="function"?g():bo(g,Xe);t.set(v,Ve.sound(y,{name:v,bus:e.name,sampleRate:Xe,gap:0}))}return t.get(v)}function h(v,g){const y=!g&&!v.paused&&i;if(e.muted=!!g,!y)o&&(o.stop(.08),o=null),a&&(a.stop(.1),a=null);else{o||(o=u("Night air",dn).play({loop:!0,volume:.14,fadeIn:.35})),a||(a=u("Purr",hn).play({loop:!0,volume:0,fadeIn:.22}));const q=.025+.43*v.sniff+.039*v.charge;if(Math.abs(a.volume-q)>.003&&(a.volume=q),c>=0&&v.footfalls>c)for(let j=v.prints.length-1;j>=0;j--){const C=v.prints[j];if(C.id<=c||v.time-C.t>.16)break;const b=C.foot%2?-.22:.22;u("Paw "+C.foot,fn(C.foot)).play({volume:.2+.36*v.pace,pan:b,detune:12*Math.sin(C.id*2.4)})}d>=0&&d!==v.pulses&&u("Lure",Ct(!1)).play({volume:.44}),f>=0&&f!==v.found&&u("Answer",Ct(!0)).play({volume:.33})}c=v.footfalls,d=v.pulses,f=v.found}function m(v,g=!1){l||!v||(s=v,r=g,h(v,g))}function x(){return l?Promise.resolve(!1):i&&Ve.state==="running"?Promise.resolve(!0):(n||(n=Ve.unlock().then(v=>l?!1:(i=v==="running",s&&h(s,r),i)).catch(()=>!1).finally(()=>{n=null})),n)}function w(){l=!0;for(const v of t.values())v.stop(.06);t.clear(),a=null,o=null,s=null}return{update:m,wake:x,dispose:w}}function zn({children:e}={}){return so(()=>{const t=["Portrait","Wide","Overhead"],i=["Phosphor","Amber","Ultraviolet"],n="https://x.com/zavrenn/status/2127696848978932159",l=new URLSearchParams(location.search).has("gpu"),o=mn(),a=de(Po()),s=de("guide"),r=de([]),c=de(mo()),d=de(!1),f=de(!gt.peek()),u=de("");let h=null,m=null,x=null,w=0;const v=wt(()=>r.get().length?{...a.get(),route:r.get(),drawing:!0}:a.get());function g(p){u.set(p),clearTimeout(w),w=setTimeout(()=>{u.set("")},2200)}function y(){a.get().paused&&z("pause",!1)}function q(){po(!f.get()),f.set(!gt.peek()),f.get()&&o.wake(),o.update(a.get(),!f.get())}function j(){document.querySelector(".study-notes").showModal()}function C(){xo("afterglow")&&g("Still saved")}function b(p){const P=document.hidden||!!document.querySelector(".study-notes")?.open;!P&&!(h&&s.get()==="trail")&&a.set(Fo(a.get(),p)),o.update(a.get(),P||!f.get())}function k(){return a.get().heading+.53}function A(p){if(p.length<2){g("Draw a longer trail");return}y(),z("route",p),c.set(a.get().route.map(P=>({x:P.x,z:P.z}))),wo(c.get()),s.set("guide"),g("Trail saved")}function _(){const p=Array.from({length:18},(P,R)=>({x:2.4*Math.cos(R*Math.PI/9),z:1.6*Math.sin(R*Math.PI/9)}));A(p)}function M(p){if(!(p.button!==0||!p.isPrimary||h)){if(p.currentTarget.setPointerCapture(p.pointerId),h={id:p.pointerId,x:p.clientX,y:p.clientY,angle:a.get().orbit,tilt:a.get().tilt,moved:!1},s.get()==="trail"){const P=Ze(p.currentTarget,p.clientX,p.clientY);r.set(P?[P]:[])}f.get()&&o.wake()}}function E(p){if(!h||p.pointerId!==h.id)return;const P=p.clientX-h.x,R=p.clientY-h.y;if(Math.hypot(P,R)>4&&(h.moved=!0),!h.moved)return;if(s.get()==="guide"){z("orbit",h.angle-P/p.currentTarget.clientWidth*5.8),z("tilt",h.tilt+R/p.currentTarget.clientHeight*1.8);return}const U=Ze(p.currentTarget,p.clientX,p.clientY),ze=r.get().at(-1);U&&(!ze||Math.hypot(U.x-ze.x,U.z-ze.z)>.13)&&(r.get().length>=32&&r.set(r.get().filter((vn,mt)=>mt%2===0||mt===31)),r.set([...r.get(),U]))}function F(p,P=!1){if(!h||h.id!==p.pointerId)return;const R=h.moved;if(h=null,P){r.set([]);return}if(s.get()==="trail"){A(r.get()),r.set([]);return}if(!R){const U=Ze(p.currentTarget,p.clientX,p.clientY);U?(y(),z("lure",U)):g("Place the firefly on the floor")}}function L(p){if(!document.querySelector(".study-notes")?.open){if(p.key==="Escape"){d.set(!1),h=null,r.set([]),N("guide");return}p.target.closest(".study-input")&&(p.code==="Space"&&(p.preventDefault(),p.repeat||z("pause")),p.key==="Enter"&&(p.preventDefault(),p.repeat||(s.get()==="trail"?_():T())),(p.key==="ArrowLeft"||p.key==="ArrowRight")&&(p.preventDefault(),z("orbit",a.get().orbit+(p.key==="ArrowLeft"?-.12:.12))),(p.key==="ArrowUp"||p.key==="ArrowDown")&&(p.preventDefault(),z("zoom",a.get().zoom+(p.key==="ArrowUp"?.07:-.07))))}}function z(p,P){a.set(Co(a.get(),p,P))}function N(p){r.set([]),h=null,s.set(p),p==="trail"&&z("view",2)}function T(){y(),z("lure",{x:a.get().x+2.1*Math.cos(k()),z:a.get().z+2.1*Math.sin(k())})}function X(){c.get().length&&(y(),z("route",c.get()),s.set("guide"))}const B=vo({series:"Motion studies",sound:f,toggleSound:q,notes:j}),J=ho({builder:un,picture:v,clock:wt(()=>a.get().time),label:"A walking cat made of phosphorescent filaments",failureMessage:"Enable graphics acceleration and reload to view the study."}),S=document.createElement("div");I(()=>Ie(S,"study-input "+(s.get()==="trail"?"drawing":""))),S.setAttribute("tabindex","0"),S.setAttribute("role","group"),S.setAttribute("aria-label","Interactive ground. Click to guide the cat, drag to orbit, or press Enter to call a firefly."),S.addEventListener("pointerdown",p=>{M(p)}),S.addEventListener("pointermove",p=>{E(p)}),S.addEventListener("pointerup",p=>{F(p)}),S.addEventListener("pointercancel",p=>{F(p,!0)}),S.addEventListener("lostpointercapture",p=>{F(p,!0)});const te=document.createElement("i"),le=ve(()=>a.get().paused?"Paused":a.get().status),K=document.createElement("span");K.className="study-status",K.appendChild(te),K.appendChild(le);const W=document.createElement("span");I(()=>Ie(W,a.get().paused?"play-mark":"pause-mark"));const $=document.createElement("button");$.className="study-icon",I(()=>{D($,"aria-label",a.get().paused?"Resume motion":"Pause motion")}),I(()=>{D($,"title",a.get().paused?"Resume motion":"Pause motion")}),$.addEventListener("click",p=>{z("pause")}),$.appendChild(W);const Me=document.createElement("span");Me.className="frame-mark";const Q=document.createElement("button");Q.className="study-icon",I(()=>{D(Q,"aria-label",d.get()?"Show controls":"Focus view")}),I(()=>{D(Q,"title",d.get()?"Show controls":"Focus view")}),Q.addEventListener("click",p=>{d.set(!d.get())}),Q.appendChild(Me);const Y=document.createElement("div");Y.className="view-tools",Y.appendChild($),Y.appendChild(Q);const Ee=document.createElement("div");Ee.className="study-topline",Ee.appendChild(K),Ee.appendChild(Y);const Wt=document.createTextNode("Felis catus"),$e=document.createElement("p");$e.className="study-latin",$e.appendChild(Wt);const Rt=document.createTextNode("Afterglow"),Vt=document.createTextNode("."),rt=document.createElement("span");rt.appendChild(Vt);const He=document.createElement("h1");He.appendChild(Rt),He.appendChild(rt);const Bt=ve(()=>s.get()==="trail"?"Draw a path across the floor.":"Tap the floor to send a firefly. Drag to orbit."),ct=document.createElement("p");ct.appendChild(Bt);const be=document.createElement("div");be.className="study-caption",be.appendChild($e),be.appendChild(He),be.appendChild(ct);const Dt=xt(()=>t,null,(p,P)=>{const R=ve(()=>p.get()),U=document.createElement("button");return I(()=>{D(U,"aria-pressed",a.get().view===P.get()?"true":"false")}),U.addEventListener("click",ze=>{z("view",P.get())}),U.appendChild(R),fe(U)}),Fe=document.createElement("div");Fe.className="study-views",Fe.setAttribute("aria-label","Camera"),Fe.appendChild(Dt);const Ot=Se(()=>!!u.get(),()=>{const p=ve(()=>u.get()),P=document.createElement("span");return P.setAttribute("role","status"),P.className="study-toast",P.appendChild(p),fe(P)}),oe=document.createElement("section");oe.className="study-stage",oe.setAttribute("aria-label","Live feline study"),oe.appendChild(J),oe.appendChild(S),oe.appendChild(Ee),oe.appendChild(be),oe.appendChild(Fe),oe.appendChild(Ot);const Gt=document.createTextNode("Interaction"),lt=document.createElement("h2");lt.appendChild(Gt);const Xt=document.createTextNode("Guide"),Le=document.createElement("button");I(()=>{D(Le,"aria-pressed",s.get()==="guide"?"true":"false")}),Le.addEventListener("click",p=>{N("guide")}),Le.appendChild(Xt);const Jt=document.createTextNode("Draw trail"),Ae=document.createElement("button");I(()=>{D(Ae,"aria-pressed",s.get()==="trail"?"true":"false")}),Ae.addEventListener("click",p=>{N("trail")}),Ae.appendChild(Jt);const Ne=document.createElement("div");Ne.className="button-row",Ne.appendChild(Le),Ne.appendChild(Ae);const $t=Se(()=>s.get()==="trail",()=>{const p=document.createTextNode("Trace a loop ↗"),P=document.createElement("button");return P.addEventListener("click",R=>{_()}),P.appendChild(p),fe(P)},()=>{const p=document.createTextNode("Call firefly ↗"),P=document.createElement("button");return P.addEventListener("click",R=>{T()}),P.appendChild(p),fe(P)}),Ht=Se(()=>c.get().length>0,()=>{const p=document.createTextNode("Replay trail"),P=document.createElement("button");return P.addEventListener("click",R=>{X()}),P.appendChild(p),fe(P)}),Yt=Se(()=>a.get().mode!=="wander",()=>{const p=document.createTextNode("Roam"),P=document.createElement("button");return P.addEventListener("click",R=>{z("clear")}),P.appendChild(p),fe(P)}),ke=document.createElement("div");ke.className="dock-links",ke.appendChild($t),ke.appendChild(Ht),ke.appendChild(Yt);const Pe=document.createElement("div");Pe.className="dock-cell",Pe.appendChild(lt),Pe.appendChild(Ne),Pe.appendChild(ke);const Zt=document.createTextNode("Pace"),ut=document.createElement("h2");ut.appendChild(Zt);const Kt=ve(()=>a.get().pace<.49?"Walk":"Trot"),pt=document.createElement("output");pt.appendChild(Kt);const qe=document.createElement("div");qe.className="control-line",qe.appendChild(ut),qe.appendChild(pt);const ue=document.createElement("input");ue.setAttribute("aria-label","Pace"),ue.setAttribute("type","range"),ue.setAttribute("min","0"),ue.setAttribute("max","100"),I(()=>{ro(ue,"value",Math.round(a.get().pace*100))}),ue.addEventListener("input",p=>{z("pace",Number(p.target.value)/100)});const je=document.createElement("div");je.className="dock-cell",je.appendChild(qe),je.appendChild(ue);const Qt=document.createTextNode("Spectrum"),dt=document.createElement("h2");dt.appendChild(Qt);const eo=xt(()=>i,null,(p,P)=>{const R=document.createElement("i"),U=document.createElement("button");return I(()=>Ie(U,"swatch s"+P.get())),I(()=>{D(U,"aria-label",p.get())}),I(()=>{D(U,"title",p.get())}),I(()=>{D(U,"aria-pressed",a.get().palette===P.get()?"true":"false")}),U.addEventListener("click",ze=>{z("palette",P.get())}),U.appendChild(R),fe(U)}),to=ve(()=>i[a.get().palette]),ft=document.createElement("span");ft.appendChild(to);const Te=document.createElement("div");Te.className="swatches",Te.appendChild(eo),Te.appendChild(ft);const Ue=document.createElement("div");Ue.className="dock-cell",Ue.appendChild(dt),Ue.appendChild(Te);const oo=document.createTextNode("Save still "),no=document.createTextNode("↓"),ht=document.createElement("span");ht.appendChild(no);const me=document.createElement("button");me.className="save-still",me.setAttribute("aria-label","Save still"),me.addEventListener("click",p=>{C()}),me.appendChild(oo),me.appendChild(ht);const Ye=document.createElement("div");Ye.className="dock-cell photo-cell",Ye.appendChild(me);const pe=document.createElement("section");pe.className="study-dock",pe.setAttribute("aria-label","Motion controls"),pe.appendChild(Pe),pe.appendChild(je),pe.appendChild(Ue),pe.appendChild(Ye);const ao=go({title:"Afterglow",text:"A four-footed light study. Each footfall leaves an impression that fades on the reflective floor. Place a firefly to draw the cat closer, or sketch a route in the overhead view and replay it.",keys:"Focus the stage. Use ← and → to orbit, ↑ and ↓ to zoom, Space to pause, and Enter to call a firefly or trace a loop. Scroll or pinch to zoom.",source:n,author:"Phosphor by Mohamed",sibling:"/demos/Verdigris.html",siblingName:"Verdigris",gpu:l}),Z=document.createElement("article");return I(()=>Ie(Z,"study afterglow"+(d.get()?" quiet-view":""))),I(()=>{D(Z,"data-mode",a.get().mode)}),I(()=>{D(Z,"data-steps",a.get().footfalls)}),I(()=>{D(Z,"data-path",a.get().route.length)}),I(()=>{D(Z,"data-palette",a.get().palette)}),Z.appendChild(B),Z.appendChild(oe),Z.appendChild(pe),Z.appendChild(ao),co(()=>{const p=document.querySelector(".study-input");x=yo(p,()=>a.get().zoom,P=>z("zoom",P),()=>{h=null,r.set([])}),m=fo(b),window.addEventListener("keydown",L)}),lo(()=>{x?.(),m?.(),o.dispose(),clearTimeout(w),window.removeEventListener("keydown",L)}),Z.__clarity_ai__={component:"Experience",readable:{world:()=>{const p=Re(a.get());return ie({type:"read",component:"Experience",field:"world",value:p}),p},tool:()=>{const p=Re(s.get());return ie({type:"read",component:"Experience",field:"tool",value:p}),p}},snapshot:()=>{const p={world:Re(a.get()),tool:Re(s.get())};return ie({type:"snapshot",component:"Experience",value:p}),p},read(p){if(Object.prototype.hasOwnProperty.call(this.readable,p))return this.readable[p]();uo("Experience",p,"read")},actionable:{act:(...p)=>(ie({type:"act",component:"Experience",action:"act",args:p}),We(()=>z(...p))),changeTool:(...p)=>(ie({type:"act",component:"Experience",action:"changeTool",args:p}),We(()=>N(...p))),callLight:(...p)=>(ie({type:"act",component:"Experience",action:"callLight",args:p}),We(()=>T(...p))),replay:(...p)=>(ie({type:"act",component:"Experience",action:"replay",args:p}),We(()=>X(...p)))},act(p,...P){if(Object.prototype.hasOwnProperty.call(this.actionable,p))return this.actionable[p](...P);throw ie({type:"unknown_action",component:"Experience",action:p}),new Error("[Clarity AI] Unknown action '"+p+"' on Experience. Declared: act, changeTool, callLight, replay")},params:{act:["id","value"],changeTool:["value"],callLight:[],replay:[]},batch(p){return p(this)},forbidden:[]},Z},"Experience")}export{zn as Experience,zn as default};
