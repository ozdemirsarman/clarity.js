import{N as L,r as B,G as Fe,T as ao,a as io,s as Pe,g as z,e as b,c as Xe,b as N,f as ut,d as Se,u as so,i as co,j as ro,l as ze,x as lo,m as po,y as mt,z as $,h as K,A as uo}from"./Scene-DoSXU_Wf.js";import{S as mo}from"./Space-rUtInjue.js";import{S as fo,a as ho,p as vo}from"./studies-z9FJigGx.js";import{b as go}from"./zoom-CkfOS-ea.js";import{m as ft,s as xo}from"./exhibits-CBQ6lAdf.js";import{a as pe,r as yo}from"./audio-C4-km5kM.js";import{l as wo}from"./passes-BX7BgYP9.js";import{m as ko}from"./volume-D8ZISMwW.js";import{a as bo,s as _o,b as Co,d as Mo,l as Eo,c as No}from"./car-DQ5qyCYk.js";import{B as kt,r as tt}from"./land-D1LXvfpu.js";import{p as $e,a as Ke,t as Po}from"./craftSolid-C6SkJ0DG.js";import{b as d}from"./harbourShade-a8qnqvra.js";import"./particles-BeuKmXQO.js";const qe=[{id:"rain",label:"Rain"},{id:"storm",label:"Thunderstorm"},{id:"sleet",label:"Sleet"},{id:"snow",label:"Snow"}],bt=[{id:"street",label:"Street"},{id:"coupe",label:"Coupe"},{id:"skyline",label:"Skyline"},{id:"cabinet",label:"Cabinet"}],H=[0,-1,1,0,1,-1,0,1],Te=(e,o=0,t=1)=>Math.min(t,Math.max(o,e)),J=(e,o,t,n)=>o+(e-o)*Math.exp(-t*n);function _t(e){return Number.isInteger(e)&&e>=0&&e<=H.length?e:0}function Ct(e=0,o=!1){return{time:0,mode:"rain",view:"street",intensity:.74,wind:-.38,rain:.74,sleet:0,snow:0,storm:0,cover:0,bolt:0,since:14,strikes:0,thunder:0,nextStrike:1/0,soft:!!o,lights:0,neon:1,paused:!1,orbit:0,zoom:.5,game:"attract",run:0,gate:0,lane:0,player:0,progress:0,hits:0,result:0,best:_t(e)}}function Mt(e){if(e.since<3.4||e.paused)return e;const o=e.strikes+1;return{...e,strikes:o,since:0,bolt:e.soft?.16:.97,nextStrike:e.time+7.2+3.2*(.5+.5*Math.sin(o*5.14))}}function So(e,o,t){switch(o){case"weather":return!qe.some(n=>n.id===t)||t===e.mode?e:{...e,mode:t,nextStrike:t==="storm"?e.time+.85:1/0};case"strike":return e.mode==="storm"?Mt(e):e;case"light":return{...e,lights:e.lights?0:1};case"neon":return{...e,neon:e.neon?0:1};case"intensity":case"zoom":return Number.isFinite(t)?{...e,[o]:Te(t)}:e;case"wind":return Number.isFinite(t)?{...e,wind:Te(t,-1,1)}:e;case"orbit":return Number.isFinite(t)?{...e,orbit:Te(t,-.78,.86)}:e;case"view":return bt.some(n=>n.id===t)?{...e,view:t,orbit:0}:e;case"pause":return{...e,paused:!e.paused};case"coin":return e.game==="running"?{...e,view:"cabinet",orbit:0}:{...e,game:"running",view:"cabinet",orbit:0,paused:!1,run:0,progress:0,lane:0,player:0,gate:0,hits:0,result:0};case"lane":return e.game==="running"&&!e.paused&&Number.isFinite(t)?{...e,lane:Te(e.lane+Math.sign(t),-1,1)}:e;default:return e}}function zo(e,o){if(!Number.isFinite(o)||o<=0||e.paused)return e;const t=Math.min(o,.16),n=e.time+t,i=e.since+t,s=e.intensity,a=e.mode==="rain"||e.mode==="storm";let c={...e,time:n,since:i,rain:J(e.rain,a?s:0,t,2.1),sleet:J(e.sleet,e.mode==="sleet"?s:0,t,1.8),snow:J(e.snow,e.mode==="snow"?s:0,t,1.65),storm:J(e.storm,e.mode==="storm"?1:0,t,2),cover:J(e.cover,e.mode==="snow"?s:e.mode==="sleet"?.32*s:0,t,e.mode==="snow"?.22:.32),bolt:Math.exp(-i*(e.soft?3.5:5.1))*(e.soft?.16:.96),thunder:e.since<.91&&i>=.91?e.strikes:e.thunder};if(c.mode==="storm"&&n>=c.nextStrike&&(c=Mt(c)),e.game!=="running")return c;c.run+=t,c.player=J(e.player,e.lane,t,8.7);const u=2.55,m=e.progress+t/u;if(m<1)return{...c,progress:m,result:Math.abs(e.result)*Math.exp(-3.7*t)*Math.sign(e.result)};const f=Math.abs(c.player-H[e.gate])<.4,p=e.hits+Number(f),r=e.gate+1,v=r===H.length;return{...c,gate:r,hits:p,progress:v?1:m-1,result:f?1:-1,game:v?"finished":"running",best:v?Math.max(c.best,p):c.best}}const Et="Midnight Replay",ht=24e3,Je=new Map;function vt(e,o,t=!1){if(!Je.has(e)){let n=yo({layers:o},ht);if(t){const s=n.length-1800,a=n.slice(0,s);for(let c=0;c<1800;c++){const u=c/1800*Math.PI*.5;a[c]=n[s+c]*Math.cos(u)+n[c]*Math.sin(u)}n=a}Je.set(e,pe.sound(n,{name:e,bus:Et,sampleRate:ht}))}return Je.get(e)}const To=[{wave:"noise",time:4.25,seed:317,filter:3550,highpass:180,volume:.33},{wave:"noise",time:4.25,seed:1871,filter:8900,highpass:3200,volume:.15}],Lo=[{wave:"noise",time:4.5,seed:771,filter:490,highpass:75,volume:.4},{wave:"noise",time:4.5,seed:7717,filter:960,highpass:520,volume:.065}],Ao=[{wave:"sine",freq:58,time:4.2,volume:.21},{wave:"triangle",freq:119,time:4.2,filter:300,volume:.075},{wave:"noise",filter:1140,highpass:330,time:4.2,seed:514,volume:.13}],qo=[{wave:"noise",seed:1981,filter:[1200,160],highpass:29,time:2.85,attack:.027,release:2.67,volume:.61},{wave:"triangle",freq:[105,36],time:2,attack:.06,release:1.92,volume:.29},{wave:"noise",seed:928,at:.38,filter:[570,76],time:2.7,attack:.105,release:2.55,volume:.38}],Ro=[{wave:"noise",seed:804,filter:4820,highpass:1410,time:.073,attack:.002,release:.068,volume:.48},{wave:"sine",freq:[1420,810],time:.039,release:.031,volume:.17}],Do=[{wave:"sine",freq:1650,time:.12,attack:.004,release:.11,volume:.33},{wave:"triangle",at:.083,freq:2218,time:.22,attack:.004,release:.2,volume:.27}];function gt(e){return[{wave:"triangle",freq:e,time:.14,attack:.004,release:.12,volume:.36},{wave:"square",freq:e*.5,time:.1,filter:1300,attack:.012,release:.08,volume:.08}]}function jo(){const e=pe.bus(Et),o=new Set,t=new Map;let n,i,s,a=!1;function c(){for(const r of t.values())r.stop(.16);t.clear();for(const r of o)r.stop(.1);o.clear()}function u(r,v,y,x=0){t.has(r)||t.set(r,vt(r,v,!0).play({volume:y,loop:!0,pan:x,fadeIn:.18}));const w=t.get(r);Math.abs(w.volume-y)>.003&&(w.volume=y)}function m(r,v,y,x=0,w=1){const C=vt(r,v).play({volume:y,pan:x,rate:w});o.add(C),C.ended.then(()=>o.delete(C))}function f(r,v){if(a)return;i=[r,v];const y=v||r.paused;if(e.muted!==y&&(e.muted=y),y||pe.state!=="running")t.size&&c(),!y&&navigator.userActivation?.hasBeenActive&&pe.state==="waiting"&&p();else{const x=r.view==="cabinet",w=x?.43:1;if(u("Water in the gutter",To,w*(.018+.61*r.rain+.22*r.sleet),-.27),u("The empty road",Lo,w*(.035+.31*r.snow+.15*r.storm+.1*Math.abs(r.wind)),.27),u("The cabinet transformer",Ao,(x?.2:.07)*(.6+.4*r.neon)),n){r.thunder!==n.thunder&&m("Thunder from the east",qo,.94,.34);const C=Math.floor(r.time*8);C!==Math.floor(n.time*8)&&r.sleet>.02&&Math.sin(C*2.21)>.15&&m("Pellets on the bonnet",Ro,r.sleet*(.14+.09*Math.cos(C*4.1)),Math.sin(C*5.1)*.76,.89+.23*Math.cos(C*1.13)),n.game!=="running"&&r.game==="running"&&m("Coin return",Do,.54);const A=Math.floor(r.time*(r.game==="running"?3.5:1.75));if(A!==Math.floor(n.time*(r.game==="running"?3.5:1.75))){const q=[196,247,294,370,330,247,220,196][A%8];m("Night Run "+q,gt(q),x?.29:.04,.2)}if(r.gate!==n.gate&&r.gate>0){const q=r.result>0?784:104;m("Checkpoint "+q,gt(q),.56)}}}n=r}function p(){return!a&&!s&&(s=pe.unlock().then(()=>{i&&!a&&f(...i)}).finally(()=>{s=null})),s}return{update:f,wake:p,dispose(){a=!0,c()}}}const Wo=[3.65,5,-.2],Fo=[-1.11,2.86,-1.7],De=[1.9,.235,.745],Q=[1.56,.32,.41],Io=[.105,.82,.94],xt=[.99,.58,.14],R=[.093,.093,.114],je=[.58,.62,.6];function g(e,o,t,n=R,i=3,s=6){Po(e,o,o.map(()=>t),n,i,s)}const Vo={A:["0,0 0,.65 .42,1 .58,1 1,.65 1,0",".05,.43 .95,.43"],R:["0,0 0,1 .71,1 .99,.85 .99,.63 .72,.50 0,.50",".49,.50 1,0"],C:[".98,.85 .79,1 .23,1 0,.78 0,.22 .23,0 .79,0 .98,.15"],D:["0,0 0,1 .59,1 .98,.73 .98,.26 .62,0 .05,0"],E:[".98,.99 0,.99 0,0 .99,0",".05,.51 .76,.51"],P:["0,0 0,1 .75,1 1,.82 1,.62 .74,.47 .05,.47"],L:["0,1 0,0 1,0"],Y:["0,1 .48,.53 .99,1",".48,.53 .48,0"],O:[".19,0 0,.22 0,.78 .2,1 .77,1 1,.78 1,.23 .78,0 .19,0"],N:["0,0 0,1 1,0 1,1"],2:["0,.82 .23,1 .78,1 1,.78 1,.63 0,.10 0,0 1,0"],5:["1,1 0,1 0,.53 .72,.53 1,.36 1,.16 .77,0 .16,0 0,.13"]};function We(e,o,t,n,i,s,a,c){for(const u of Vo[o]||[]){const m=u.split(" ").map(p=>{const[r,v]=p.split(",").map(Number);return[t[0]+r*i*n[0],t[1]+v*s,t[2]+r*i*n[1]]});g(e,m,c*1.22,[.115,.052,.083],0,5);const f=[-n[1]*c,0,n[0]*c];g(e,m.map(p=>[p[0]+f[0],p[1],p[2]+f[2]]),c,a,5,6)}}function Go(e){const[o,t,n]=Fo,i=(a,c=48)=>Array.from({length:c+1},(u,m)=>{const f=Math.PI*2*m/c;return[o+a*Math.cos(f),t+a*Math.sin(f)]}),s=i(.5,40).slice(0,-1);e.face(s.map(([a,c])=>[a,c,n]),[.118,.056,.102],3,1,null,[0,0,1]),g(e,i(.5).map(([a,c])=>[a,c,n-.035]),.042,[.105,.05,.09],3,8);for(const a of[.6,2.55,3.75,5.65]){const c=Math.cos(a),u=Math.sin(a);g(e,[[o+.47*c,t+.47*u,-1.8],[o+.47*c,t+.47*u,n-.04]],.016,R,3,6)}g(e,i(.44).map(([a,c])=>[a,c,n+.045]),.019,De,5,7),g(e,i(.365,40).map(([a,c])=>[a,c,n+.04]),.012,Q,5,6);for(let a=0;a<4;a++)We(e,"PLAY"[a],[o-.2975+a*.155,t-.1,n+.05],[1,0],.13,.2,De,.0165);for(let a=0;a<3;a++)g(e,[[o-.09+a*.07,t-.235,n+.045],[o-.05+a*.07,t-.235,n+.045]],.01,Q,5)}function Oo(e){d(e,[1.48,2.66,-1.744],[3.97,.64,.13],[.1,.076,.102],3),d(e,[1.48,2.998,-1.727],[4.03,.047,.2],je,3),d(e,[1.48,2.335,-1.726],[4.04,.036,.19],je,3);for(let o=0;o<6;o++)We(e,"REPLAY"[o],[.21+o*.425,2.491,-1.666],[1,0],.29,.304,o<2?De:Q,.018);for(const o of[0,.069])g(e,[[-.37,2.605+o,-1.665],[-.09,2.605+o,-1.665]],.012,De,5),g(e,[[2.92,2.605+o,-1.665],[3.25,2.605+o,-1.665]],.012,Q,5)}function Bo(e){const[o,t,n]=Wo;g(e,[[o+.13,3.9,-1.82],[o+.1,4.7,-1.76],[o+.04,5.2,-1.58],[o,5.29,-1.29],[o,5.29,-.51],[o,5.23,n],[o,5.1,n]],.046,R,3,9),g(e,[[o,4.47,-1.76],[o,5.21,-.78]],.023,R,3,7),d(e,[o,4.35,-1.764],[.21,.63,.08],[.116,.115,.14],3);const i=[o,t+.15,n],s=[[.1,.05],[.075,.12],[-.032,.245],[-.078,.267],[-.09,.22]];for(let a=1;a<s.length;a++)for(let c=0;c<20;c++){const u=(m,f)=>{const[p,r]=s[m],v=f*Math.PI/10;return[i[0]+r*Math.cos(v),i[1]+p,i[2]+r*.8*Math.sin(v)]};e.face([u(a-1,c),u(a-1,c+1),u(a,c+1),u(a,c)],a===3?[.32,.286,.22]:R,3,1)}d(e,[o,t+.034,n],[.312,.061,.23],[1,.67,.285],6)}function Ho(e){d(e,[3.08,1.53,-2.21],[.56,.31,.032],[.196,.137,.115],3);for(const i of[3.08-.204,3.08+.204])g(e,[[i,1.53+.155,-2.21],[i,1.53+.6,-2.21]],.006,R,3,5);for(let i=0;i<2;i++)We(e,"25"[i],[3.08-.173+.14*i,1.53-.073,-2.21+.019],[1,0],.103,.153,[.553,.303,.132],.006);We(e,"C",[3.08+.12,1.53-.025,-2.21+.019],[1,0],.058,.077,[.59,.35,.16],.004),g(e,[[3.08+.147,1.53-.049,-2.21+.025],[3.08+.147,1.53+.079,-2.21+.025]],.0036,[.62,.38,.2],5,4)}function Yo(e,o,t,n){const i=[Io,Q,xt][n],s=n===1?[.07,.058,.093]:[.051,.072,.096],a=[[0,-.3],[0,.34],[.78,.34],[.87,.41],[.96,.415],[1.025,.27],[1.027,.096],[1.53,-.102],[1.65,.252],[1.91,.252],[1.96,.185],[1.96,-.29]],c=(p,r,v)=>[o+p*.35,.17+r,t+v];for(const p of[-1,1])e.face(a.map(([r,v])=>c(p,r,v)),n===1?[.27,.07,.143]:[.085,.17,.235],0,1,null,[p,0,0]),g(e,a.slice(1,-1).map(([r,v])=>c(p,r,v)),.016,i.map(r=>r*.43),3,4);for(let p=0;p<a.length;p++){const[r,v]=a[p],[y,x]=a[(p+1)%a.length];e.face([c(-1,r,v),c(1,r,v),c(1,y,x),c(-1,y,x)],s,16,1)}const u=(p,r,v,y,x,w,C)=>{e.face([[o-p,r,t+y],[o+p,r,t+y],[o+p,v,t+x],[o-p,v,t+x]],w,C,1,[[0,0],[1,0],[1,1],[0,1]],[0,.22,1])},m=p=>.159+(p-1.276)*(-.15/.385);u(.308,1.225,1.713,m(1.225)-.007,m(1.713)-.007,[.021,.023,.035],16),u(.259,1.276,1.661,.159,.009,i,8+n);const f=(p,r,v)=>[o+p,r,t+m(r)+v];for(const p of[-1,1])e.face([f(p*.31,1.224,.007),f(p*.31,1.716,.007),f(p*.262,1.662,.002),f(p*.262,1.275,.002)],[.051,.055,.071],16,1,null,[p*.74,.24,.62]);for(const[p,r]of[[1.224,1.275],[1.716,1.662]])e.face([f(-.31,p,.007),f(.31,p,.007),f(.262,r,.002),f(-.262,r,.002)],[.06,.06,.071],16,1,null,[0,p<r?.72:-.58,.7]);for(const p of[-1,1])for(const r of[1.247,1.691])$e(e,f(p*.288,r,.01),[.008,.008,.004],[.217,.212,.201],3);u(.3,1.865,2.022,.26,.26,i,11+n);for(const p of[1.845,2.039])d(e,[o,p,t+.268],[.67,.032,.041],[.139,.145,.172],3);for(const p of[-.204,-.19,.171,.187])g(e,[[o+p,1.13,t+.385],[o+p-.073,1.183,t+.272]],.005,i.map(r=>r*.45),3,4);Ke(e,[o-.133,1.127,t+.315],[[0,.059,.059],[.015,.056,.056],[.026,.041,.041]],[.119,.106,.117],3,0,16),g(e,[[o-.133,1.149,t+.315],[o-.143,1.233,t+.313]],.012,[.39,.41,.42],3,9),$e(e,[o-.143,1.24,t+.313],[.038,.039,.038],n===1?[.79,.14,.18]:i,3);for(let p=0;p<3;p++){const r=o+.054+p*.065,v=t+.336-p%2*.029,y=1.135;Ke(e,[r,y,v],[[0,.032,.032],[.009,.032,.032],[.011,.025,.025]],[.103,.104,.12],3,0,14),Ke(e,[r,y+.008,v],[[0,.024,.024],[.009,.024,.024],[.014,.019,.019],[.016,.003,.003]],p===1?xt:Q,3,0,14)}for(const p of[-.31,.31])$e(e,[o+p,1.148,t+.328],[.008,.004,.008],[.37,.4,.36],3);d(e,[o,.73,t+.353],[.217,.29,.021],[.046,.043,.052],3);for(const p of[-1,1])d(e,[o+p*.045,.787,t+.371],[.048,.075,.012],[.7,.12,.057],5),d(e,[o+p*.045,.793,t+.38],[.023,.013,.012],[.04,.02,.01],0)}function Uo(e){Go(e),Oo(e),Bo(e),Ho(e);for(let o=0;o<3;o++)Yo(e,.28+o*1.03,-2.35,o)}const Y=[.218,.242,.257],ue=[.371,.359,.352],me=[.14,.138,.152],G=[.3,.287,.292];function Qe(e,o,t,n,i,s){d(e,[o,t,n+s/2],[i,.15,.18],G,1),d(e,[o,t,n-s/2],[i,.15,.18],G,1);for(const a of[-1,1])d(e,[o+a*i/2,t,n],[.15,.14,s],G,1);for(const a of[-1,1])d(e,[o,t+.108,n+a*s/2],[i+.22,.055,.255],ue,3),d(e,[o+a*i/2,t+.104,n],[.25,.056,s+.15],ue,3)}function Xo(e,o,t,n,i=2.05){g(e,[[o,t,n],[o,t+i,n]],.027,R,3,7);const s=t+i-.18;g(e,[[o-.87,s,n],[o+.73,s+.08,n]],.019,Y,3);for(let a=0;a<8;a++){const c=o-.67+a*.168,u=s+.013+a*.008,m=.46-a*.024;g(e,[[c,u,n-m],[c,u,n+m]],.01,Y,3,5)}for(const a of[-.78,.78])g(e,[[o,t+.67,n],[o+a,t+.01,n+.34]],.008,me,3,4);g(e,[[o+.028,s-.051,n],[o+.064,t+.95,n-.07],[o+.11,t+.23,n-.11],[o+.28,t+.02,n-.15]],.01,me,3,5)}function Ze(e,o,t,n,i){d(e,[o,t+.058,n],[i+.13,.104,.82],me,1),d(e,[o,t+.426,n],[i,.691,.72],Y,3),d(e,[o,t+.802,n],[i+.065,.072,.78],ue,3),d(e,[o-.095*i,t+.445,n+.373],[i*.66,.444,.037],me,3);for(let s=0;s<7;s++)d(e,[o-.095*i,t+.268+s*.058,n+.403],[i*.6,.022,.048],Y,3);d(e,[o+i*.366,t+.407,n+.374],[i*.2,.531,.031],G,3)}function et(e,o,t,n,i){g(e,[[o,t,n],[o,t+i*.72,n],[o,t+i*.96,n+i*.06],[o,t+i*1.05,n+i*.19],[o,t+i*1.05,n+i*.34]],.097*i,Y,3,11),g(e,[[o,t+i*1.05,n+i*.329],[o,t+i*1.05,n+i*.359]],.114*i,ue,3,11),d(e,[o,t+.04,n],[i*.33,.074,i*.32],me,3)}function $o(e,o){for(const[t,n,i]of[[-3.59,1.82,!1],[-.18,1.9,!0],[3.49,1.52,!1]])o(e,t,8.05,-1.942,n,1.58,i);for(const t of[-3.59,-.18,3.49])for(let n=0;n<7;n++){const i=t===3.49?1.42:1.67;t===-.18&&n>3||d(e,[t,8.71-n*.145,-1.825],[i,.038,.029],[.22,.21,.228],3)}d(e,[.04,9.64,-1.94],[11.33,.081,.2],G,1),d(e,[.04,9.76,-1.934],[11.35,.121,.25],[.286,.277,.285],1);for(let t=0;t<29;t++)d(e,[-5.35+t*.387,9.69,-1.861],[.114,.176,.133],G,1);Qe(e,.04,10.09,-4.08,11.28,4.25),d(e,[1.96,10.645,-4.26],[2.2,1.23,1.81],[.24,.224,.243],1),d(e,[1.95,11.293,-4.26],[2.35,.076,1.92],[.237,.229,.241],3),d(e,[1.83,10.6,-3.344],[.67,1.07,.07],[.148,.161,.173],3),d(e,[1.83,10.67,-3.287],[.44,.49,.032],[.103,.115,.123],3);for(let t=0;t<7;t++)d(e,[1.83,10.45+t*.067,-3.265],[.42,.019,.022],Y,3);Xo(e,-2.77,10.09,-3.02),Ze(e,-.57,10.08,-2.66,1.45),et(e,-3.9,10.07,-3.69,.91);for(let t=0;t<2;t++){const n=4.89+t*.2;g(e,[[n,6.5,-1.8],[n,9.83,-1.8],[n,10.24,-1.84],[n,10.3,-2.13],[n,10.12,-2.27]],.029,Y,3,7)}for(let t=0;t<3;t++)d(e,[4.99,7.17+t*1.03,-1.79],[.34,.055,.083],ue,3);d(e,[12.15,8.07,-2.614],[11.1,3.05,.085],[.288,.23,.243],17);for(const[t,n]of[[7.76,1.15],[10.17,1.4],[12.6,1.41],[15.13,1.44],[17,.94]])o(e,t,8.3,-2.555,n,1.52,t===12.6);for(const t of[6.75,9.11,11.37,13.87,16.21,17.5])d(e,[t,8.81,-2.549],[.145,4.64,.14],[.318,.269,.279],1);d(e,[12.14,10.95,-2.583],[11.11,.165,.22],G,1),Qe(e,12.14,11.475,-5.04,11.12,4.9),Ze(e,8.22,11.46,-3.26,1.77),Ze(e,12.09,11.46,-4.83,2.07),et(e,7.32,11.47,-4.94,1.43),Qe(e,-10.65,8.63,-4.77,8.55,5.51),et(e,-7.56,8.59,-3.66,1.22);for(const t of[-13.55,-11.46,-9.68,-7.74])o(e,t,7.11,-2.04,1.15,1.26)}const Ko=[.56,.48,.5],ot=[.34,.344,.354],T=[.153,.143,.174],nt=[.052,.055,.085],yt=[.294,.204,.167];function Le(e,o,t,n,i,s=-1.94,a=Ko,c=1){d(e,[(o+t)*.5,(n+i)*.5,s],[t-o,i-n,.28],a,c)}function O(e,o,t,n,i,s,a,c=4){e.face([[o-i/2,t-s/2,n],[o+i/2,t-s/2,n],[o+i/2,t+s/2,n],[o-i/2,t+s/2,n]],a,c,1,[[0,0],[1,0],[1,1],[0,1]],[0,0,1])}function Nt(e,o,t,n,i,s){d(e,[o,t,n],[i+.09,s+.09,.091],ot,3),d(e,[o,t,n+.035],[i,s,.082],nt,0);const a=Math.ceil(s/.087);for(let c=1;c<a;c++)d(e,[o,t-s*.5+c*s/a,n+.081],[i-.041,.027,.04],[.225,.222,.236],3)}function Re(e,o,t,n,i,s,a=!1){d(e,[o,t,n-.02],[i+.13,s+.18,.19],ot,1),d(e,[o,t,n+.056],[i,s,.085],nt,3),O(e,o,t,n+.103,i-.069,s-.075,a?[.42,.28,.16]:[.15,.141,.191],a?14:4);for(const c of[-1,1])d(e,[o+c*i*.22,t,n+.12],[.036,s,.044],T,3);d(e,[o,t+s*.08,n+.123],[i,.047,.049],T,3),d(e,[o,t-.5*s-.07,n+.07],[i+.27,.1,.29],T,1)}function Jo(e){d(e,[-2.48,.22,-1.96],[1.51,.124,.77],ot,1),d(e,[-2.48,1.47,-2.317],[1.49,2.51,.08],nt,0),d(e,[-2.53,1.4,-2.237],[1.15,2.32,.09],T,3),O(e,-2.53,1.58,-2.179,.92,1.57,[.18,.104,.212],4),O(e,-2.53,2.46,-2.175,.93,.15,[.264,.086,.254],15),d(e,[-2.53,.474,-2.165],[.92,.31,.028],[.208,.189,.199],3),d(e,[-2.083,1.31,-2.147],[.033,.46,.052],je,3),d(e,[-3.225,1.5,-1.995],[.13,2.55,.59],T,1),d(e,[-1.721,1.5,-1.995],[.13,2.55,.59],T,1),d(e,[-2.473,2.78,-1.99],[1.67,.16,.61],T,1),O(e,-2.49,1.74,-2.163,.345,.137,[.6,.28,.32],15),d(e,[-3.148,1.47,-1.762],[.088,.148,.047],R,3),d(e,[-3.148,1.475,-1.729],[.022,.035,.012],[.76,.26,.084],6)}function Qo(e){for(const[o,t]of[[-5.58,-3.29],[-1.66,-.56],[3.58,5.68]])Le(e,o,t,.15,3.46);Le(e,-.56,3.58,.16,.52),Le(e,-.56,3.58,2.3,3.46),Le(e,-3.29,-1.66,2.74,3.46),d(e,[1.51,1.57,-3.91],[4.25,2.8,.13],[.173,.114,.163],0),d(e,[1.5,.189,-2.86],[4.2,.06,2.09],[.182,.134,.179],3);for(const o of[-.55,3.591])d(e,[o,1.49,-2.91],[.09,2.57,2.26],[.239,.154,.188],0);d(e,[1.51,2.46,-2.84],[4.13,.18,2.28],[.113,.09,.119],0),d(e,[1.52,.519,-1.78],[4.28,.085,.37],[.283,.25,.259],3),d(e,[1.52,.57,-1.788],[4.2,.046,.135],T,3);for(const o of[-.525,.786,1.837,3.54])d(e,[o,1.434,-1.806],[.043,1.74,.082],T,3),d(e,[o-.014,1.435,-1.754],[.009,1.73,.021],[.492,.386,.416],3);d(e,[1.5,2.124,-1.788],[4.11,.053,.074],T,3);for(const[o,t]of[[.125,1.25],[1.32,.97],[2.674,1.57]])O(e,o,2.221,-1.816,t,.147,[.252,.144,.234],4);for(let o=0;o<27;o++)d(e,[-.49+o*.152,.326,-1.792],[.144,.306,.039],o%2?[.276,.214,.235]:[.302,.236,.252],1);d(e,[1.51,3.464,-1.958],[11.33,.128,.41],[.368,.323,.346],1),d(e,[.05,3.566,-1.986],[11.35,.086,.429],[.483,.409,.398],3),Jo(e),g(e,[[-5.05,7.9,-1.92],[-5.05,3.79,-1.92],[-4.98,3.53,-1.696],[-4.98,.44,-1.682],[-5.03,.248,-1.551]],.062,[.225,.201,.223],3,10);for(const o of[.57,1.42,2.4,3.07,4.98,6.47])d(e,[-5.02,o,o>3.5?-1.921:-1.65],[.173,.05,.089],je,3);g(e,[[-4.64,3.38,-1.731],[-4.62,1.15,-1.732],[-4.61,.98,-1.723],[-3.41,.96,-1.722]],.015,yt),Nt(e,4.71,2.15,-1.79,1.025,.493);for(let o=0;o<2;o++)d(e,[4.33+o*.445,1.05,-1.732],[.31,.43,.12],o?R:[.199,.239,.214],3),g(e,[[4.32+o*.46,.85,-1.726],[4.32+o*.46,.47,-1.716],[4.24+o*.46,.34,-1.703]],.016,yt);O(e,3.91,1.62,-1.785,.39,.64,[.51,.32,.147],15),O(e,4.25,1.67,-1.785,.23,.38,[.39,.47,.44],15)}function Zo(e){d(e,[.04,6.83,-4.08],[11.23,6.48,4.24],[.266,.233,.281],1);for(const[t,n,i,s]of[[-3.61,1.65,1.25,!1],[.23,1.84,1.36,!1],[3.9,1.56,1.3,!0]])Re(e,t,5.32,-1.942,n,i,s);for(const t of[-4.95,-1.74,2.05,5.03])d(e,[t,6.81,-1.932],[.067,6.33,.072],[.186,.174,.213],1);d(e,[.03,6.37,-1.933],[11.25,.101,.25],[.36,.304,.322],1),Nt(e,-4.03,3.979,-1.903,.77,.39),d(e,[-10.65,4.29,-4.77],[8.54,8.6,5.52],[.154,.156,.191],1),d(e,[12.14,5.73,-5.04],[11.1,11.45,4.89],[.184,.18,.217],1),d(e,[-6.02,4.26,-6.33],[.86,8.52,.28],[.105,.108,.138],1),d(e,[6.14,3.83,-5.35],[.933,7.64,.39],[.096,.102,.129],1);for(const t of[-13.57,-11.74,-9.65,-7.74])Re(e,t,4.38,-2.04,1.02,1.4);for(const t of[8.16,10.24,12.6,14.95,17.09])Re(e,t,4.82,-2.67,1.24,1.5);for(const[t,n,i]of[[-8.79,2.64,-1.99],[8.85,3.03,-2.57],[13.07,2.16,-2.57]]){d(e,[t,1.53,i],[n,2.7,.16],[.15,.154,.174],3);for(let s=0;s<26;s++)d(e,[t,.24+s*.098,i+.1],[n,.036,.036],[.249,.239,.261],3)}const o=[[-9,5.66,-2],[-5.031,5.04,-1.82],[.02,5.6,-1.86],[4.92,5.17,-1.84],[9.2,6.33,-2.55]];for(let t=0;t<o.length-1;t++){const n=o[t],i=o[t+1],s=[];for(let a=0;a<=12;a++){const c=a/12;s.push(n.map((u,m)=>u+(i[m]-u)*c-(m===1?.34*Math.sin(Math.PI*c):0)))}g(e,s,.018,[.077,.078,.101],3)}}function en(e){Zo(e),Qo(e),$o(e,Re)}const tn=`
in vec3 position,normal,paint;
in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 skies;
out vec3 worldP,worldN,painted;
out vec4 surface;
void main(){
 vec3 pos=position;
 if(spec.y<0.){
  float upper=smoothstep(.59,.96,pos.y);
  float breathe=.006*sin(skies.x*1.73)+.003*sin(skies.x*.62);
  pos.y+=breathe*upper+.014*skies.w*upper;
  pos.z+=(.004*sin(skies.x*1.71)-.018*skies.w)*upper;
 }
 vec4 w=modelMatrix*vec4(pos,1.);
 worldP=w.xyz;worldN=normalize(mat3(modelMatrix)*normal);painted=paint;surface=spec;
 gl_Position=projectionMatrix*viewMatrix*w;
}`,on=`
in vec3 worldP,worldN,painted;in vec4 surface;
uniform vec4 skies;uniform vec4 power;uniform vec3 cameraPosition;
out vec4 pixel;
float grit(vec2 v){vec3 p=fract(vec3(v.x,v.y,v.x)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float mottle(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(grit(i),grit(i+vec2(1.,0.)),f.x),mix(grit(i+vec2(0.,1.)),grit(i+1.),f.x),f.y);}
float fall(vec3 d,float slope){return 1./(1.+dot(d,d)*slope);}
float fresnel(vec3 N,vec3 V){return pow(1.-abs(dot(N,V)),3.);}
float soot(vec3 p){
 vec2 u=p.xy;
 float grain=grit(floor(u*109.));
 float drip=mottle(vec2(u.x*7.15,u.y*.49))*.56+mottle(vec2(u.x*25.,u.y*.66))*.44;
 float dirt=.27*mottle(u*1.78)+.25*mottle(u*.52)+.25*drip+.23*grain;
 return .68+.64*dirt;
}
vec3 plaster(vec3 c,vec3 P,vec3 N){
 vec2 u=abs(N.z)>.65?P.xy:P.zy;
 float chips=mottle(u*4.2)*.65+mottle(u*15.3)*.30+grit(floor(u*92.))*.05;
 float abrasion=smoothstep(.665,.79,chips);
 float plasterLine=1.-smoothstep(.008,.022,abs(fract((u.y+.24)*3.19)-.5));
 float bricks=abs(fract(u.x*2.67+.5*mod(floor((u.y+.24)*3.19+.5),2.))-.5);
 float joint=max(plasterLine,1.-smoothstep(.006,.034,bricks));
 float exposed=abrasion*(.37+.63*(1.-smoothstep(.35,2.,P.y)))*step(.7,abs(N.z));
 c=mix(c,c*vec3(.86,.65,.67)*(1.-.25*joint),exposed);
 return c*soot(P)*(.955+.045*grit(floor(u*194.)));
}
vec3 pixelGame(float kind,vec2 uv,vec3 hue,float t){
 vec2 dots=floor(uv*vec2(43.,35.));
 vec2 q=(dots+.5)/vec2(43.,35.);
 if(kind>10.5){
  vec2 pos=floor(uv*vec2(60.,12.));float v=step(.49,fract(pos.x*.124+sin(pos.y*.82)*.11));
  float wedge=smoothstep(.05,.62,abs(q.x-.5)*1.4+.22*sin(q.x*18.+q.y*5.));
  float bar=step(.26,q.y)*step(q.y,.74)*step(.23,q.x)*step(q.x,.77)*v;
  return hue*(.066+.38*wedge+.68*bar);
 }
 float scan=.88+.12*mod(dots.y,2.);
 vec3 c=vec3(.019,.021,.046)+hue*.028;
 if(kind<8.5){
  float row=floor((dots.y-15.)/5.);vec2 cell=mod(dots-vec2(floor(2.*sin(t*2.1)),0.),vec2(8.,5.));
  float alien=step(14.,dots.y)*step(dots.y,29.)*step(1.,cell.x)*step(cell.x,5.)*step(1.,cell.y)*step(cell.y,3.);
  alien*=1.-step(cell.y,1.)*step(2.,cell.x)*step(cell.x,4.);
  alien*=1.-step(3.,cell.y)*step(abs(cell.x-3.),.1);
  c+=hue*alien*(.55+.18*row);
  float ship=step(abs(dots.x-(19.+floor(13.*sin(t*.86)))),max(0.,5.-dots.y))*step(1.,dots.y)*step(dots.y,5.);
  c+=vec3(.98,.66,.27)*ship;
  c+=hue*step(abs(dots.x-(19.+floor(13.*sin(t*.86-.6)))),.6)*step(abs(dots.y-mod(t*19.,25.)),1.3);
 }else if(kind<9.5){
  float h=.65,center=.48+.10*sin(t+q.y*4.);
  float mountain=.71+.09*sin(floor(q.x*28.)*.37)+.056*cos(q.x*23.);
  c+=hue*smoothstep(mountain+.01,mountain+.08,q.y)*.18;
  float edge=abs(abs(q.x-center)-max(0.,h-q.y)*.70);
  c+=hue*(1.-smoothstep(.012,.036,edge))*step(q.y,h);
  c+=vec3(.85,.57,.23)*step(abs(q.x-center),.027)*step(q.y,h)*step(.5,fract(t*1.8+1./max(.15,h-q.y)));
 }else{
  float star=step(.965,grit(dots+vec2(0.,floor(t*2.))))*.68;
  vec2 cell=floor(vec2(dots.x/5.,dots.y/3.));
  c+=vec3(star)+hue*step(21.,dots.y)*step(dots.y,30.)*step(.7,mod(dots.x,5.))*step(.6,mod(dots.y,3.))*(.48+.45*grit(cell));
  c+=vec3(.30,.80,.91)*step(abs(dots.y-4.),.6)*step(abs(dots.x-22.-11.*sin(t*.73)),4.3);
  c+=vec3(.90)*step(length(q-vec2(.5+.28*sin(t*1.2),.39+.27*cos(t*1.8))),.036);
 }
 return c*scan;
}
void main(){
 vec3 P=worldP,N=normalize(worldN),V=normalize(cameraPosition-P);
 float kind=surface.x,t=skies.x,wet=skies.y,ice=skies.z,bolt=skies.w,neon=power.x;
 vec3 signD=P-vec3(-1.11,2.86,-1.45),warmD=P-vec3(3.65,5.,-.2);
 float mag=fall(signD*vec3(1.08,.79,1.1),2.14)*neon;
 float insideCase=(1.-smoothstep(-.18,.14,P.z+1.89))*step(-.53,P.x)*step(P.x,3.58)*step(P.y,2.35);
 float lower=1.-smoothstep(-.15,.38,warmD.y);
 float cone=smoothstep(.32,.85,-normalize(warmD+vec3(.0001)).y);
 float amber=fall(warmD,.28)*mix(.035,.70,cone*cone)*lower;
 float caseGlow=fall((P-vec3(1.42,1.51,-2.34))*vec3(.62,1,1.6),1.55)*neon;
 vec3 moon=vec3(.024,.026,.061)+vec3(.048,.059,.112)*max(dot(N,normalize(vec3(-.44,.84,.31))),0.);
 vec3 light=moon+vec3(1.20,.068,.465)*mag+vec3(.82,.435,.195)*amber+vec3(.058,.064,.115)*caseGlow;
 light+=bolt*vec3(.73,.82,1.09)*(.43+.57*max(dot(N,normalize(vec3(-.55,.79,.39))),0.));
 // Depth of the window and its fascia shield the cabinets from the marquee.
 light*=1.-.51*insideCase;
 for(int i=0;i<3;i++){
  vec3 cPos=vec3(.28+float(i)*1.03,1.50,-2.17);
  vec3 hue=i==0?vec3(.10,.69,.84):i==1?vec3(.66,.14,.53):vec3(.86,.44,.13);
  light+=insideCase*hue*.37*fall(P-cPos,11.)*(.94+.06*sin(t*1.73+float(i)));
 }
 vec3 c=painted*light;
 if(kind>.5&&kind<1.5){
  c=plaster(c,P,N);
  float bottomAO=.76+.24*smoothstep(.02,.63,P.y);
  float capShadow=1.-.26*exp(-abs(P.y-3.39)*10.)*(1.-smoothstep(3.34,3.55,P.y));
  c*=bottomAO*capShadow;
  float grime=1.-smoothstep(.09,.45,P.y);
  c*=1.-.16*grime;
 }else if(kind>1.5&&kind<2.5){
  c*=.82+.14*mottle(P.xz*vec2(22.,9.))+.10*grit(floor(P.xz*140.));
  c+=vec3(.038,.059,.091)*wet*pow(max(0.,dot(N,normalize(V+normalize(vec3(-.3,.88,-.2))))),20.);
 }else if(kind>2.5&&kind<3.5){
  c+=vec3(.85,.37,.43)*mag*(.065+.22*fresnel(N,V))+.1*vec3(.47,.52,.58)*fresnel(N,V);
 }else if(kind>3.5&&kind<4.5){
  float blind=step(.78,fract(P.y*16.));
  c*=.45+.48*blind;
  c+=vec3(.10,.095,.19)*fresnel(N,V)+vec3(.33,.035,.17)*mag*wet*(.32+.4*mottle(P.xy*vec2(40.,2.)));
 }else if(kind>4.5&&kind<5.5){
  c=painted*(.016+neon*(1.36+.61*max(0.,dot(N,V))));
 }else if(kind>5.5&&kind<6.5){
  c=painted*1.86;
 }else if(kind>6.5&&kind<7.5){
  c=painted*(.92+.16*sin(t*2.)+.07*cos(t*4.91));
 }else if(kind>7.5&&kind<13.5){
  c=pixelGame(kind,surface.zw,painted,t)*(.44+.54*neon);
 }else if(kind>13.5&&kind<14.5){
  c=painted*(.13+.18*step(.26,fract(P.y*14.)))*(.8+.2*sin(P.x*2.));
 }else if(kind>14.5&&kind<15.5){
  vec2 uv=surface.zw;
  float stripes=step(.38,uv.y)*step(uv.y,.63)*step(.2,uv.x)*step(uv.x,.81)*step(.34,fract(uv.x*7.));
  float circle=1.-smoothstep(.12,.14,length((uv-vec2(.52,.73))*vec2(1.,1.73)));
  float rule=step(.13,uv.y)*step(uv.y,.23)*step(.17,uv.x)*step(uv.x,.82)*step(.43,fract(uv.y*29.));
  c*=.56+.7*max(max(stripes,circle),rule);
 }else if(kind>16.5){
  vec2 brick=P.xy*vec2(2.36,6.1);brick.x+=.50*mod(floor(brick.y),2.);
  vec2 grid=fract(brick);float joint=1.-smoothstep(.0,.076,min(min(grid.x,1.-grid.x),min(grid.y,1.-grid.y)));
  c=mix(c*(.79+.33*grit(floor(brick))),c*1.18,joint)*soot(P);
 }else if(kind>15.5){
  float seam=grit(floor(P.yz*260.))*.09+.91;
  c=c*seam+fresnel(N,V)*vec3(.018,.016,.022);
 }
 float onTop=smoothstep(.40,.90,N.y);
 float snow=ice*onTop*(1.-step(P.z,-1.76)*step(P.y,2.96));
 float crystals=mottle(P.xz*7.2);
 c=mix(c,(vec3(.64,.73,.88)*light+vec3(.032,.038,.046))*(.73+.32*crystals),clamp(snow*1.90-(1.-crystals)*.52,0.,1.)*.94);
 // Dither follows pigment rather than time, keeping masonry still through each flash.
 c*=.979+.042*grit(floor(P.xy*103.)+floor(P.z*106.));
 pixel=vec4(c,1.);
}`;function nn(){const e=new kt;en(e),Uo(e);const o={value:new Float32Array([0,1,0,0])},t={value:new Float32Array([1,0,0,0])},n=e.geometry(),i=new L(n,B({vertex:tn,fragment:on,uniforms:{skies:o,power:t},cull:"none"}));return i.name="Midnight Replay coin arcade and its street",{root:i,update(s){o.value[0]=s.time||0,o.value[1]=s.rain||0,o.value[2]=s.cover||0,o.value[3]=s.bolt||0,t.value[0]=s.neon??1},dispose(){n.dispose()}}}const an=`
in vec3 position;in vec4 seed,scatter;
uniform mat4 viewMatrix,projectionMatrix;uniform vec4 skyWater,streetLight;uniform vec3 squall;
out vec2 uv;out vec3 pigment;out float opacity,shape,habit;
float shelter(vec3 w){
 return 1.;
}
void main(){
 float t=skyWater.x,rain=skyWater.y,ice=skyWater.z,snow=skyWater.w;
 float kind=scatter.w,flash=streetLight.w;
 float wind=squall.x,storm=squall.y,phase=seed.z,lo=seed.y;
 float span=9.5;
 vec3 w=vec3(scatter.x,0.,scatter.y);
 float speed=5.52+3.65*lo,stretch=.10+.21*seed.x,halfWidth=.0051+.0036*phase;
 float density=rain+.43*ice;
 float age=fract(t*speed/span+phase);
 float frequency=1.21+seed.x*.86;
 float rainSlip=.012+wind*(.121+.085*storm);
 float snowDrift=0.;
 shape=kind;habit=seed.x;uv=position.xy;
 if(kind>.5&&kind<1.5){
  speed=2.6+2.5*lo;age=fract(t*speed/span+phase);
  stretch=.010+.019*seed.x;halfWidth=.007+.009*phase;density=ice;
  rainSlip=wind*.32+.062*sign(wind);
 }
 if(kind>1.5&&kind<2.5){
  speed=.48+.71*lo;age=fract(t*speed/span+phase);
  stretch=.014+.037*seed.x;halfWidth=.012+.031*seed.x;density=snow;
  rainSlip=.025+.31*wind;
  snowDrift=.15*sin(t*frequency+seed.z*54.)+.105*sin(t*.65+scatter.x*1.3);
 }
 float roof=step(-1.84,w.z)*step(w.z,.434)*.16;
 w.y=roof+(1.-age)*span;w.x+=age*span*rainSlip+snowDrift;w.z+=snowDrift*.47;
 if(kind>2.5){
  float life=fract(t*(1.28+seed.x*1.65)+seed.z*9.);
  density=rain*.74+ice;
  float rebound=step(life,.45);
  float u=clamp(life/.45,0.,1.);
  vec2 radial=vec2(cos(seed.z*38.7),sin(seed.z*38.7));
  w.xz=vec2(scatter.x,scatter.y)+radial*u*(.023+.066*seed.y);
  float base=step(w.z,.44)*.16;
  float carBox=step(abs(w.x-.65),2.19)*step(abs(w.z-1.68),.79);
  w.y=base+.008+sin(u*3.14159)*(.019+.054*seed.y)*(.77+.85*ice);
  stretch=(.006+.018*(1.-u))*(.67+.65*seed.y);halfWidth=.0053+.004*seed.y;
  density*=rebound*(1.-carBox);age=u;
  rainSlip=-radial.x*.21;
 }
 float neon=exp(-.14*length((w-vec3(-1.11,2.86,-1.45))*vec3(.9,.51,.72))*length((w-vec3(-1.11,2.86,-1.45))*vec3(.9,.51,.72)))*streetLight.y;
 vec3 l=w-vec3(3.65,4.52,-.20);float lamp=exp(-dot(l.xz,l.xz)/(1.+.30*max(0.,-l.y)))*exp(-.20*max(0.,l.y));
 float sideHaze=exp(-.15*abs(w.z-1.5));
 pigment=mix(vec3(.20,.225,.30),vec3(.62,.31,.52),neon*.79);
 pigment=mix(pigment,vec3(1.16,.78,.43),lamp);
 opacity=(.084+.088*seed.w+.13*neon+.27*lamp+.055*sideHaze)*(1.+.47*storm);
 if(kind>.5&&kind<2.5){
  pigment=mix(vec3(.50,.59,.77),vec3(1.12,.50,.80),neon*.61);
  pigment=mix(pigment,vec3(1.12,.84,.58),lamp*.85);
  opacity=.46+.28*lo+.21*neon;
 }
 if(kind>2.5){opacity=(.16+.29*lo+.14*lamp+.11*neon)*(1.-.63*age);pigment+=.054;}
 pigment+=flash*vec3(.45,.55,.90);
 opacity*=density*shelter(w)*smoothstep(.001,.045,density);
 if(seed.w>clamp(.12+1.17*density,0.,1.))opacity=0.;
 vec4 eye=viewMatrix*vec4(w,1.);
 vec2 local=position.xy;
 if(kind>1.5&&kind<2.5){
   float a=t*(.57+lo)+phase*37.;float co=cos(a),si=sin(a);
   vec2 rotated=vec2(local.x*co-local.y*si,local.x*si+local.y*co);
   eye.xy+=rotated*vec2(halfWidth,stretch);
 }else{
   vec4 tip=viewMatrix*vec4(w+vec3(-rainSlip,1.,0.)*stretch,1.);
   vec2 dir=normalize(tip.xy-eye.xy+vec2(.00001,.00001));vec2 side=vec2(dir.y,-dir.x);
   eye.xy+=side*(halfWidth*local.x)+(tip.xy-eye.xy)*local.y;
 }
 gl_Position=projectionMatrix*eye;
}
`,sn=`
in vec2 uv;in vec3 pigment;in float opacity,shape,habit;out vec4 pixel;
void main(){
 float mask=0.;
 if(shape<.5){
  float across=1.-smoothstep(.31,1.,abs(uv.x));
  mask=across*(.25+.75*smoothstep(-1.,.69,uv.y))*(1.-smoothstep(.78,1.,uv.y));
 }else if(shape<1.5){
  mask=1.-smoothstep(.41,1.,abs(uv.x)*.74+abs(uv.y)*.72);
 }else if(shape<2.5){
  float r=length(uv),a=atan(uv.y,uv.x);float lobe=.57+.15*habit+(.08+.15*habit)*pow(.5+.5*cos(6.*a+1.4*habit),2.)+.06*sin(3.*a+habit*8.);
  mask=(1.-smoothstep(lobe-.16,lobe+.065,r))*(.82+.18*cos(uv.y*6.));
 }else{mask=(1.-smoothstep(.23,1.,length(uv)));}
 float a=mask*opacity;if(a<.009)discard;pixel=vec4(pigment,a);
}
`,cn=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0];function Ae(e,o,t,n){const i=[],s=[];for(let u=0;u<e;u++){i.push(t(),t(),t(),t());const m=(t()-.49)*24,f=-2.18+12.5*t();s.push(m,f,t(),o)}const a=new Fe({instances:e,attributes:{position:{size:3,data:cn},seed:{size:4,data:new Float32Array(i),instanced:!0},scatter:{size:4,data:new Float32Array(s),instanced:!0}}}),c=new L(a,n);return c.cull=!1,c.order=34+o,c}function rn(e){const o=tt(8252153),t=B({vertex:an,fragment:sn,uniforms:e,cull:"none",blend:"alpha",depthWrite:!1}),n=[Ae(5800,0,o,t),Ae(2600,1,o,t),Ae(3100,2,o,t),Ae(2200,3,o,t)],i=["Rain curtains","Falling sleet pellets","Windborne snow crystals","Rebounding drops and grains"];return n.forEach((s,a)=>{s.name=i[a]}),{nodes:n,update(s){const a=s.view!=="cabinet";n[0].visible=a&&s.rain+.43*s.sleet>.007,n[1].visible=a&&s.sleet>.007,n[2].visible=a&&s.snow>.007,n[3].visible=a&&s.rain+s.sleet>.007},dispose(){n.forEach(s=>s.geometry.dispose())}}}function ln(){const e=new L,o=bo(),t=_o(),n={value:[0,.75,0,0]},i={value:[0,1,0,0]},s={value:[.4,0,.8]},a={value:0},c={skyWater:n,streetLight:i,squall:s},u=new L(t,B({vertex:Co,fragment:Mo,uniforms:{...c,strike:a,asphalt:{value:o}},cull:"none"}));u.name="Drainage hollows, wet asphalt and chipped red kerbstone";const m=rn(c);return e.add(u,...m.nodes),{root:e,update(f){n.value=[f.time,f.rain,f.sleet,f.snow],i.value=[f.cover,f.neon,f.lights,f.bolt],s.value=[f.wind,f.storm,f.intensity],a.value=f.strikes??0,m.update(f)},dispose(){t.dispose(),m.dispose(),o.dispose()}}}const dn={A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]};function pn(){const e=new Uint8Array(10240);return["NIGHT RUN","INSERT COIN","FINISH","GATE"].forEach((o,t)=>{const n=Math.floor((80-o.length*6+1)/2);for(let i=0;i<o.length;i++)for(let s=0;s<7;s++)for(let a=0;a<5;a++){const c=(dn[o[i]]?.[6-s]??0)&16>>a,u=((t*8+s)*80+n+i*6+a)*4;c&&e.fill(255,u,u+4)}}),new ao({width:80,height:32,data:e,filter:"nearest"})}const un=`
in vec3 position;in vec2 uv;out vec2 crt;uniform mat4 viewMatrix,projectionMatrix;
void main(){crt=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`,mn=`
in vec2 crt;out vec4 result;uniform sampler2D tType;uniform vec4 uDrive,uRace,uSign;
float rect(vec2 uv,vec2 center,vec2 size){vec2 d=abs(uv-center)-size*.5;return 1.-step(0.,max(d.x,d.y));}
float typeLine(vec2 q,float row,float y,float scale){
 vec2 tex=(q-vec2(.5,y))/vec2(.94*scale,.114*scale)+.5;
 if(min(tex.x,tex.y)<0.||max(tex.x,tex.y)>1.)return 0.;
 return texture(tType,vec2(tex.x,(row+tex.y*.94)*.25)).r;
}
void main(){
 vec2 p=(floor(crt*vec2(154.,112.))+.5)/vec2(154.,112.);
 float t=uDrive.x,lane=uDrive.y,at=uDrive.z,goal=uDrive.w,mode=uRace.x;
 vec3 c=mix(vec3(.115,.017,.18),vec3(.012,.009,.066),p.y);
 float horizon=.61,sun=step(length((p-vec2(.61,.677))*vec2(1.,.91)),.115)*step(.27,fract(p.y*67.));
 c=mix(c,mix(vec3(.84,.075,.16),vec3(1.6,.72,.12),clamp((p.y-.59)*5.,0.,1.)),sun);
 float far=.613+.063*sin(p.x*12.15)+.035*cos(p.x*25.2)+.014*sin(p.x*53.6);
 if(p.y<far)c=vec3(.103,.043,.197);
 float blocks=floor(p.x*28.);float skyline=.61+.063*fract(sin(blocks*25.1)*453.1);
 if(p.y<skyline)c=mix(vec3(.032,.016,.07),vec3(.16,.07,.14),step(.82,fract(p.x*123.))*step(.52,fract(p.y*103.)));
 if(p.y<horizon){
  float d=(horizon-p.y)/horizon;float bend=.055*sin(t*.31+d*1.8)*(1.-d);
  float roadX=p.x-.5-bend,halfWidth=.045+.65*d;float z=1./(.055+d);
  c=mix(vec3(.12,.028,.144),vec3(.019,.044,.089),step(abs(roadX),halfWidth));
  float edge=step(abs(abs(roadX)-halfWidth),.003+.012*d);
  c=mix(c,mix(vec3(.94,.09,.23),vec3(.19,.72,.73),step(.5,fract(z-t*1.4))),edge);
  float mark=step(abs(abs(roadX)-halfWidth/3.),.0018+.006*d)*step(.51,fract(z*.92-t*1.2));
  c=mix(c,vec3(.56,.72,.78),mark);
  float gateY=horizon-.058-.455*at*at;
  float dep=(horizon-gateY)/horizon;float w=.045+.65*dep;
  float gx=.5+.055*sin(t*.31+dep*1.8)*(1.-dep)+goal*w*.655;
  float h=.038+dep*.102,gw=w*.56;
  float posts=rect(p,vec2(gx,gateY+h),vec2(gw+.015,.006+.012*dep))+rect(vec2(abs(p.x-gx),p.y),vec2(gw*.5,gateY+h*.53),vec2(.009+.011*dep,h));
  c=mix(c,vec3(.19,1.15,.73),clamp(posts,0.,1.));
  vec2 car=(p-vec2(.5+lane*.328,.115))/vec2(.13,.10);
  if(abs(car.x)<.87&&car.y>-.40&&car.y<.36)c=vec3(.53,.13,.21);
  if(abs(car.x)<.64-.29*max(0.,car.y-.34)&&car.y>=.36&&car.y<.68)c=vec3(.15,.49,.60);
  if(abs(car.x)<.98&&abs(car.x)>.67&&car.y<.14&&car.y>-.52)c=vec3(.025,.021,.055);
  if(abs(car.x)<.83&&abs(car.x)>.38&&car.y>-.13&&car.y<.10&&fract(abs(car.x)*7.)>.26)c=vec3(1.7,.13,.09);
  if(abs(car.x)<.84&&abs(car.y+.24)<.04)c=vec3(.65,.72,.75);
 }
 float title=typeLine(p,mode>1.5?2.:0.,.85,mode<.5?1.07:.77);
 c=mix(c,vec3(1.25,.68,.33),title);
 if(mode<.5)c=mix(c,vec3(.27,.92,.88),typeLine(p,1.,.33,.73)*(.78+.22*sin(t*3.)));
 else {
  for(int i=0;i<8;i++){float f=float(i);float pip=rect(p,vec2(.30+f*.057,.959),vec2(.040,.020));
   c=mix(c,f<uRace.y?vec3(.17,1.0,.66):vec3(.26,.14,.28),pip);}
 }
 c+=vec3(.04,.19,.09)*max(0.,uSign.x)+vec3(.20,.015,.01)*max(0.,-uSign.x);
 float edge=pow(max(.0,16.*crt.x*crt.y*(1.-crt.x)*(1.-crt.y)),.25);
 c*=edge*(.87+.13*mod(floor(p.y*112.),2.))*(.95+.035*sin(60.*p.y-t*2.));
 result=vec4(c,1.);
}`;function fn(){const e=[0,0,1,0,1,1,0,1],o=.006,t=new Fe({attributes:{position:{size:3,data:[1.051,1.276,-2.191+o,1.569,1.276,-2.191+o,1.569,1.661,-2.341+o,1.051,1.661,-2.341+o]},uv:{size:2,data:e}},index:new Uint16Array([0,1,2,0,2,3])}),n=pn(),i={tType:{value:n},uDrive:{value:[0,0,0,0]},uRace:{value:[0,0,0,0]},uSign:{value:[0,0,0,0]}},s=new L(t,B({vertex:un,fragment:mn,uniforms:i,cull:"none"}));return s.name="Playable Night Run CRT",{root:s,update(a){const c=a.game==="attract",u=a.time*.4;i.uDrive.value=[a.time,c?.73*Math.sin(u*1.2):a.player,c?u%1:a.progress,c?H[Math.floor(u)%8]:H[Math.min(7,a.gate)]],i.uRace.value=[c?0:a.game==="running"?1:2,a.hits,a.gate,a.best],i.uSign.value=[a.result,0,0,0]},dispose(){t.dispose(),n.dispose()}}}const hn=`
in vec3 position;in vec4 seed;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 weather;uniform vec3 breeze;
out vec2 uv;out float energy,flake;out vec3 tint;
void main(){
 float rain=weather.y,sleet=weather.z,snow=weather.w;
 flake=step(.37,seed.w)*snow;float slow=clamp(snow*.98,0.,1.);
 float phase=fract(seed.x+weather.x*mix(.90+.59*seed.y,.12+.13*seed.y,slow));
 float angle=6.28318*seed.z+.21*sin(weather.x*.45+seed.x*18.)*slow;
 float r=sqrt(seed.y)*(.12+.70*phase);vec3 p=vec3(3.65+cos(angle)*r,4.96-phase*4.64,-.20+sin(angle)*r*.78);
 p.x+=phase*breeze.x*.28+slow*.13*sin(weather.x*2.5+14.*seed.w);
 vec4 eye=viewMatrix*vec4(p,1.);vec3 dir=mat3(viewMatrix)*vec3(.19*breeze.x,1.,.012);vec2 axis=normalize(dir.xy);
 vec2 edge=vec2(axis.y,-axis.x);float width=(.0027+.0031*seed.w)*(1.+1.65*slow);
 float len=mix(.018+.052*seed.z,.008+.012*seed.z,max(slow,sleet*.6));
 eye.xy+=edge*position.x*width+axis*position.y*len;
 uv=position.xy;float column=exp(-2.15*seed.y)*exp(-phase*1.35);
 energy=(rain+.66*sleet+.68*snow)*column*(.31+.63*seed.w)*smoothstep(0.,.018,phase)*(1.-smoothstep(.83,1.,phase));
 tint=mix(vec3(1.49,.70,.26),vec3(2.1,1.41,.69),seed.w);gl_Position=projectionMatrix*eye;
}`,vn=`
in vec2 uv;in float energy,flake;in vec3 tint;out vec4 ink;
void main(){float g=exp(-2.8*uv.x*uv.x-1.23*uv.y*uv.y);
 g*=mix(.51+.49*uv.y,1.,flake);float a=energy*g;if(a<.01)discard;ink=vec4(tint,a);}
`;function gn(){const e=tt(7905),o=Array.from({length:460},()=>[e(),e(),e(),e()]).flat(),t=new Fe({instances:460,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,data:o,instanced:!0}}}),n={weather:{value:[0,1,0,0]},breeze:{value:[0,0,0]}},i=new L(t,B({vertex:hn,fragment:vn,uniforms:n,blend:"add",depthWrite:!1,cull:"none"}));return i.name="Backlit drops under the sodium lamp",i.cull=!1,i.order=41,{root:i,update(s){i.visible=s.view!=="cabinet"&&s.intensity>.007,n.weather.value=[s.time,s.rain,s.sleet,s.snow],n.breeze.value=[s.wind,0,0]},dispose(){t.dispose()}}}const xn="in vec3 position;out vec2 plane;void main(){plane=position.xy;gl_Position=vec4(plane,.99999,1.);}",yn=`
in vec2 plane;uniform vec3 east,up,forward,skyEye;uniform vec2 lens;uniform vec4 climate;out vec4 ink;
float hash(vec2 q){vec3 p=fract(vec3(q.xyx)*vec3(.103,.119,.127));p+=dot(p,p.yzx+19.11);return fract((p.x+p.y)*p.z);}
float noise(vec2 q){vec2 b=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);}
float mass(vec2 p){return .53*noise(p)+.26*noise(p*2.05+vec2(6.,4.))+.14*noise(p*4.06-6.)+.07*noise(p*8.51+7.);}
${Eo}
void main(){
 vec3 r=normalize(forward+lens.y*(east*lens.x*plane.x+up*plane.y));
 float elevation=clamp(r.y,.0,1.);
 vec2 st=r.xz/(.17+elevation)*1.8+vec2(climate.x*.014,-climate.x*.006);
 float cloud=mass(st+vec2(.63*mass(st*1.7),.4*mass(st+3.)));
 float lower=mass(st*1.64-8.3);
 vec3 sky=mix(vec3(.058,.040,.083),vec3(.006,.010,.027),smoothstep(-.02,.75,r.y));
 sky+=vec3(.045,.044,.079)*cloud*cloud*(.5+.5*lower);
 sky+=vec3(.051,.020,.032)*exp(-abs(r.y-.04)*9.)*lower;
 if(r.z<-.06){
  vec2 p=skyEye.xy+r.xy*((-24.-skyEye.z)/r.z);p.x-=20.;
  float t=climate.z;
  if(t>.001){
   float energy=boltLight(p,climate.w);
   float spread=exp(-abs(p.x)*.30);
   sky+=vec3(.17,.23,.45)*(.16+.72*cloud)*t+vec3(.079,.061,.15)*spread*cloud*t;
   sky+=vec3(2.51,2.75,3.7)*energy*t;
  }
 }
 ink=vec4(sky,1.);
}`,wn="in vec3 position,paint,normal;out vec3 pigment;out vec3 n;uniform mat4 viewMatrix,projectionMatrix;void main(){pigment=paint;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",kn="in vec3 pigment,n;uniform vec4 climate;out vec4 ink;void main(){ink=vec4(pigment*(.65+.55*max(n.y,0.))+.12*climate.z*vec3(.55,.63,.9),1.);}";function bn(){const e=new kt,o=tt(7383);for(let t=0;t<18;t++){const n=t*4.73-32,i=2.1+2.6*o(),s=6+13*o()+(t===12?6:0),a=-31-o()*9;d(e,[n,s*.5,a],[i,s,3.2],t%2?[.022,.026,.043]:[.032,.03,.055]),d(e,[n+.2,s+.3,a],[i*.64,.69,1.8],[.029,.034,.052]),t%3===0&&d(e,[n+.6,s+1.6,a],[.047,2.7,.05],[.024,.025,.039]);for(let c=0;c<Math.floor(s/.85);c++)for(let u=0;u<Math.floor(i/.53);u++)o()>.88&&d(e,[n-i/2+.32+u*.52,1+c*.77,a+1.608],[.26,.21,.022],o()>.55?[.19,.113,.071]:[.096,.126,.151])}return e.geometry()}function _n(){const e={climate:{value:[0,0,0,0]},east:{value:[1,0,0]},up:{value:[0,1,0]},forward:{value:[0,0,-1]},skyEye:{value:[0,0,0]},lens:{value:[1,.3]}},o=new Fe({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}}),t=bn(),n=new L(o,B({vertex:xn,fragment:yn,uniforms:e,cull:"none",depthTest:!1,depthWrite:!1}));n.cull=!1,n.order=-300;const i=new L(t,B({vertex:wn,fragment:kn,uniforms:{climate:e.climate},cull:"none"})),s=new L;return s.add(n,i),s.name="Clouds above the Los Angeles rooftops",{root:s,update(a,c,u){const m=c.world;e.east.value=[m[0],m[1],m[2]],e.up.value=[m[4],m[5],m[6]],e.forward.value=[-m[8],-m[9],-m[10]],e.skyEye.value=c.position,e.lens.value=[u,Math.tan(c.fov*Math.PI/360)],e.climate.value=[a.time,a.storm,a.bolt,a.strikes]},dispose(){o.dispose(),t.dispose()}}}const Cn={fov:21,near:.045,far:160,position:[-7.5,6.8,13.8],lookAt:[0,1.25,-.2]},wt={street:[.44,.27,19.4,24,.8,1.3,.25],coupe:[-.78,.285,10.12,22.6,.4,.66,1.61],skyline:[-.47,-.235,19,48.6,1,5.37,-.4],cabinet:[-.018,.283,1.53,29.4,1.31,1.48,-2.255]};function Mn(){const e=`
 in vec2 vUv;uniform sampler2D tColor;uniform vec2 uPixel,uGrid;out vec4 result;
 void main(){
  vec2 cells=uGrid;vec2 id=floor(vUv*cells);vec2 uv=(id+.5)/cells;
  vec3 c=texture(tColor,uv).rgb;
  float seed=fract(sin(dot(mod(id,vec2(197.,193.)),vec2(37.17,91.03)))*11953.231);
  float check=mod(id.x+2.*id.y,4.)*.25-.375;
  float l=dot(c,vec3(.26,.57,.17));
  float ink=(seed-.5)*(.016+.014*smoothstep(.1,.52,l))+check*.012;
  vec3 printed=floor(clamp(c+ink,0.,1.)*82.+.5)/82.;
  result=vec4(mix(c,printed,.80),1.);
 }`,o={value:[720,560]};return wo(e,{stage:"screen",uniforms:{uGrid:o},update(t){const n=Math.min(590,Math.max(360,t.height/t.pixelRatio*.85));o.value=[Math.round(n*t.width/t.height),n]}})}function En(){return{data:ko([20,32,20],(t,n,i)=>{const s=1-n,a=.055+.47*Math.pow(s,.8),c=((t-.5)**2+(i-.5)**2)/(a*a),u=Math.min(1,Math.max(0,(n-.08)/.71));return Math.exp(-4.5*c)*u*u*(3-2*u)*Math.min(1,(1-n)*28)*(.73+.12*Math.sin(13*t+17*n-5*i)+.12*Math.cos(9*i-5*n))*(.55+n*.45)}),beams:[{id:0,name:"Streetlight in precipitation"},{id:1,name:"Near coupe headlight"},{id:2,name:"Far coupe headlight"}],density:2.9,steps:25,sunSteps:0,settings(t={}){const n=(t.rain||0)+.8*(t.sleet||0)+.6*(t.snow||0),i=[{position:[3.65,.06,-.2],rotation:[-.045,0,0],offset:[-1.34,0,-1.34],scale:[2.68,4.93,2.68],color:[1.8,.89,.36],opacity:.13+.5*n}];for(const s of[1.095,2.265])i.push({position:[-1.61,.54,s],rotation:[0,0,-1.5],offset:[-.44,-3.6,-.44],scale:[.88,3.6,.88],color:[1.34,1.07,.69],opacity:t.lights*(.08+.21*n)||0});return i}}}function Nn(){const e=new L,o=No(),t=nn(),n=ln(),i=fn(),s=_n(),a=gn(),c=Ct();o.root.position=[.65,.011,1.68],e.add(s.root,n.root,t.root,o.root,i.root,a.root);let u,m,f,p=0;return{root:e,camera:Cn,volume:En(),lighting:{background:"#0f101c",sky:"#8d80ae",ground:"#2d2638",sun:"#b6c8d5",position:[-5,8,3],ambient:.55,intensity:.95},lens:{passes:[Mn()],threshold:.89,knee:.45,bloom:.19,exposure:.99,levels:4,samples:1,vignette:.065,grain:0},update(r,v,y,x){if(r=r?.mode?r:c,o.update(r),t.update(r),i.update(r),a.update(r),!x){n.update(r);return}const w=r.view,C=wt[w]||wt.street;w!==u&&(m=f,u=w,p=r.time);const A=m&&!r.soft&&!r.paused?Math.min(1,(r.time-p)/.8):1,q=A*A*(3-2*A);f=A<1?C.map((Oe,xe)=>m[xe]+(Oe-m[xe])*q):C;const[Ie,Z,Ve,fe,he,ee,te]=f,Ge=r.soft||w==="cabinet"?0:.068*Math.sin(r.time*.105)-.021*Math.cos(r.time*.137),ve=Ie+(w==="cabinet"?.19:1)*r.orbit+Ge,ge=Math.max(1,(w==="cabinet"?.83:w==="coupe"?1.1:1.17)/Math.max(.28,y)),U=Ve*(w==="skyline"?Math.min(1.23,ge):ge)*Math.exp((.5-r.zoom)*(w==="cabinet"?.31:.72)),k=Math.max(.95,ee+U*Math.sin(Z));x.perspective(fe,y,.045,160),x.place([he+Math.sin(ve)*U*Math.cos(Z),k,te+Math.cos(ve)*U*Math.cos(Z)],[he,ee,te]),n.update(r,x),s.update(r,x,y)},dispose(){o.dispose(),t.dispose(),n.dispose(),i.dispose(),s.dispose(),a.dispose()}}}function Vn({children:e}={}){return io(()=>{const o="clarity.midnight-replay.night-run.v1";function t(){try{return _t(JSON.parse(localStorage.getItem(o)))}catch{return 0}}const n=jo(),i=new URLSearchParams(location.search).has("gpu"),s=matchMedia("(prefers-reduced-motion: reduce)"),a=Pe(Ct(t(),s.matches)),c=Pe(!ft.peek()),u=Pe(!1),m=Pe("");let f,p,r,v;const y=$(()=>qe.find(l=>l.id===a.get().mode).label),x=$(()=>a.get().game==="running"),w=$(()=>a.get().game==="finished"),C=$(()=>a.get().lane===-1?"Left":a.get().lane===1?"Right":"Centre"),A=$(()=>H[Math.min(a.get().gate,7)]===-1?"Left":H[Math.min(a.get().gate,7)]===1?"Right":"Centre");function q(l){m.set(l),clearTimeout(v),v=setTimeout(()=>{m.set("")},1800)}function Ie(){document.querySelector('dialog[aria-label="Field notes"]').showModal()}function Z(){vo("midnight-replay")&&q("Photograph saved")}function Ve(){xo(!c.get()),c.set(!ft.peek()),c.get()&&n.wake(),n.update(a.get(),!c.get())}function fe(){c.get()&&n.wake(),k("coin"),n.update(a.get(),!c.get())}function he(l){const h=document.hidden||!!document.querySelector("dialog[open]");if(!h){const E=a.get(),_=zo(E,l);if(a.set(_),E.game==="running"&&_.game==="finished"){const P=Math.max(t(),_.best);a.set({..._,best:P});try{localStorage.setItem(o,JSON.stringify(P))}catch{}}}n.update(a.get(),h||!c.get())}function ee(l){l.key===o&&a.set({...a.get(),best:Math.max(a.get().best,t())})}function te(l){a.set({...a.get(),soft:l.matches})}function Ge(l){l.button!==0||!l.isPrimary||(l.currentTarget.setPointerCapture(l.pointerId),l.currentTarget.focus({preventScroll:!0}),r={id:l.pointerId,x:l.clientX,orbit:a.get().orbit,moved:!1},c.get()&&n.wake())}function ve(l){if(r?.id!==l.pointerId)return;const h=l.clientX-r.x;Math.abs(h)>5&&(r.moved=!0),r.moved&&k("orbit",r.orbit-h/l.currentTarget.clientWidth*1.75)}function ge(l){if(r?.id===l.pointerId){if(!r.moved&&x.get()&&a.get().view==="cabinet"){const h=l.currentTarget.getBoundingClientRect();k("lane",l.clientX<h.left+h.width/2?-1:1)}r=null}}function U(l){if(l.ctrlKey||l.metaKey||l.altKey||l.target.closest("input,select,textarea")||document.querySelector("dialog[open]"))return;if(l.key==="Escape"){u.set(!1);return}const h=l.key.toLowerCase();if(h==="arrowleft"||h==="arrowright"){if(l.target.closest("button,a")&&!x.get())return;l.preventDefault();const E=h==="arrowright"?1:-1;x.get()&&!l.repeat?k("lane",E):x.get()||k("orbit",a.get().orbit+.058*E);return}l.repeat||(["1","2","3","4"].includes(h)&&k("weather",qe[Number(h)-1].id),h==="l"&&k("light"),h==="p"&&k("pause"),h==="c"&&fe(),h==="t"&&k("strike"))}function k(l,h){a.set(So(a.get(),l,h))}const Oe=fo({series:"Night studies",sound:c,toggleSound:Ve,notes:Ie}),xe=mo({builder:Nn,picture:a,clock:$(()=>a.get().time),label:"A coupe parked outside a neon arcade at night in changing weather",failureMessage:"Enable graphics acceleration and reload to open the street."}),S=document.createElement("div");S.className="study-input",S.setAttribute("role","group"),S.setAttribute("aria-label","Street camera. Drag to look around. Scroll or pinch to zoom. Tap either side to steer during a cabinet run."),S.setAttribute("tabindex","0"),S.addEventListener("pointerdown",l=>{Ge(l)}),S.addEventListener("pointermove",l=>{ve(l)}),S.addEventListener("pointerup",l=>{ge(l)}),S.addEventListener("pointercancel",l=>{r=null}),S.addEventListener("lostpointercapture",l=>{r=null});const Pt=document.createElement("i"),St=z(()=>a.get().paused?"Paused":y.get()),ye=document.createElement("span");ye.className="study-status",ye.appendChild(Pt),ye.appendChild(St);const at=document.createElement("span");b(()=>Xe(at,a.get().paused?"play-mark":"pause-mark"));const oe=document.createElement("button");oe.className="study-icon",b(()=>{N(oe,"aria-label",a.get().paused?"Resume motion":"Pause motion")}),oe.addEventListener("click",l=>{k("pause")}),oe.appendChild(at);const it=document.createElement("span");it.className="frame-mark";const ne=document.createElement("button");ne.className="study-icon",b(()=>{N(ne,"aria-label",u.get()?"Show controls":"Focus view")}),ne.addEventListener("click",l=>{u.set(!u.get())}),ne.appendChild(it);const we=document.createElement("div");we.className="view-tools",we.appendChild(oe),we.appendChild(ne);const ke=document.createElement("div");ke.className="study-topline",ke.appendChild(ye),ke.appendChild(we);const zt=ut(()=>bt,null,(l,h)=>{const E=z(()=>l.get().label),_=document.createElement("button");return b(()=>{N(_,"aria-pressed",a.get().view===l.get().id?"true":"false")}),_.addEventListener("click",P=>{k("view",l.get().id)}),_.appendChild(E),K(_)}),ae=document.createElement("div");ae.className="study-views",ae.setAttribute("role","group"),ae.setAttribute("aria-label","Camera views"),ae.appendChild(zt);const Tt=Se(()=>!!m.get(),()=>{const l=z(()=>m.get()),h=document.createElement("div");return h.setAttribute("role","status"),h.className="study-toast",h.appendChild(l),K(h)}),D=document.createElement("section");D.className="study-stage",D.setAttribute("aria-label","Live arcade street"),D.appendChild(xe),D.appendChild(S),D.appendChild(ke),D.appendChild(ae),D.appendChild(Tt);const Lt=document.createTextNode("Midnight "),At=document.createTextNode("Replay"),st=document.createElement("em");st.appendChild(At);const Be=document.createElement("h1");Be.appendChild(Lt),Be.appendChild(st);const qt=document.createTextNode("Coin-op street "),Rt=document.createTextNode("/"),ct=document.createElement("span");ct.appendChild(Rt);const Dt=document.createTextNode(" 2 a.m."),be=document.createElement("p");be.appendChild(qt),be.appendChild(ct),be.appendChild(Dt);const _e=document.createElement("div");_e.className="arc-title",_e.appendChild(Be),_e.appendChild(be);const jt=document.createTextNode("Weather"),rt=document.createElement("h2");rt.appendChild(jt);const Wt=ut(()=>qe,null,(l,h)=>{const E=document.createElement("i");E.setAttribute("aria-hidden","true"),b(()=>Xe(E,"wx "+l.get().id));const _=z(()=>l.get().label),P=document.createElement("button");return b(()=>{N(P,"aria-pressed",a.get().mode===l.get().id?"true":"false")}),P.addEventListener("click",I=>{k("weather",l.get().id)}),P.appendChild(E),P.appendChild(_),K(P)}),He=document.createElement("div");He.className="forecast",He.appendChild(Wt);const Ft=document.createTextNode("Intensity"),lt=document.createElement("span");lt.appendChild(Ft);const F=document.createElement("input");F.setAttribute("aria-label","Precipitation intensity"),F.setAttribute("type","range"),F.setAttribute("min","0"),F.setAttribute("max","100"),b(()=>{so(F,"value",Math.round(a.get().intensity*100))}),F.addEventListener("input",l=>{k("intensity",Number(l.target.value)/100)});const It=z(()=>Math.round(a.get().intensity*100)),Vt=document.createTextNode("%"),Ye=document.createElement("output");Ye.appendChild(It),Ye.appendChild(Vt);const ie=document.createElement("label");ie.className="arc-range",ie.appendChild(lt),ie.appendChild(F),ie.appendChild(Ye);const Gt=Se(()=>a.get().mode==="storm",()=>{const l=document.createTextNode("Trigger lightning"),h=document.createElement("button");return h.className="arc-strike",b(()=>{a.get().since<3.4||a.get().paused?h.setAttribute("disabled",""):h.removeAttribute("disabled")}),h.addEventListener("click",E=>{k("strike")}),h.appendChild(l),K(h)}),X=document.createElement("section");X.className="arc-weather",X.appendChild(rt),X.appendChild(He),X.appendChild(ie),X.appendChild(Gt);const Ot=document.createTextNode("Lights"),dt=document.createElement("h2");dt.appendChild(Ot);const Bt=document.createElement("i"),Ht=document.createTextNode("Headlights"),se=document.createElement("button");b(()=>{N(se,"aria-pressed",a.get().lights?"true":"false")}),se.addEventListener("click",l=>{k("light")}),se.appendChild(Bt),se.appendChild(Ht);const Yt=document.createElement("i"),Ut=document.createTextNode("Arcade neon"),ce=document.createElement("button");b(()=>{N(ce,"aria-pressed",a.get().neon?"true":"false")}),ce.addEventListener("click",l=>{k("neon")}),ce.appendChild(Yt),ce.appendChild(Ut);const Ce=document.createElement("div");Ce.className="lamp-keys",Ce.appendChild(se),Ce.appendChild(ce);const Me=document.createElement("section");Me.className="arc-lights",Me.appendChild(dt),Me.appendChild(Ce);const Xt=document.createTextNode("Night Run"),pt=document.createElement("h2");pt.appendChild(Xt);const $t=document.createTextNode("Best "),Kt=z(()=>a.get().best),Jt=document.createTextNode(" / 8"),Ee=document.createElement("span");Ee.appendChild($t),Ee.appendChild(Kt),Ee.appendChild(Jt);const Ne=document.createElement("div");Ne.className="cab-heading",Ne.appendChild(pt),Ne.appendChild(Ee);const Qt=Se(()=>!x.get(),()=>{const l=z(()=>w.get()?"Run complete · "+a.get().hits+" of 8 gates.":"Play the racing cabinet in the window."),h=document.createElement("p");h.appendChild(l);const E=z(()=>w.get()?"Play again":"Insert coin"),_=document.createTextNode(" "),P=document.createTextNode("↗"),I=document.createElement("span");I.setAttribute("aria-hidden","true"),I.appendChild(P);const W=document.createElement("button");return W.className="insert",W.addEventListener("click",V=>{fe()}),W.appendChild(E),W.appendChild(_),W.appendChild(I),K(h,W)}),Zt=Se(()=>x.get(),()=>{const l=z(()=>"Gate "+(a.get().gate+1)+" / 8 · Aim "+A.get().toLowerCase()),h=document.createElement("p");h.className="gate-readout",h.appendChild(l);const E=document.createTextNode("←"),_=document.createElement("button");_.setAttribute("aria-label","Steer left"),b(()=>{a.get().lane===-1?_.setAttribute("disabled",""):_.removeAttribute("disabled")}),_.addEventListener("click",no=>{k("lane",-1)}),_.appendChild(E);const P=z(()=>C.get()),I=document.createElement("span");I.appendChild(P);const W=document.createTextNode("→"),V=document.createElement("button");V.setAttribute("aria-label","Steer right"),b(()=>{a.get().lane===1?V.setAttribute("disabled",""):V.removeAttribute("disabled")}),V.addEventListener("click",no=>{k("lane",1)}),V.appendChild(W);const de=document.createElement("div");return de.className="lane-keys",de.appendChild(_),de.appendChild(I),de.appendChild(V),K(h,de)}),re=document.createElement("section");re.className="arc-game",re.appendChild(Ne),re.appendChild(Qt),re.appendChild(Zt);const eo=document.createTextNode("Save still "),to=document.createTextNode("↓"),Ue=document.createElement("span");Ue.setAttribute("aria-hidden","true"),Ue.appendChild(to);const le=document.createElement("button");le.className="arc-photo",le.addEventListener("click",l=>{Z()}),le.appendChild(eo),le.appendChild(Ue);const j=document.createElement("aside");j.className="arc-console",j.setAttribute("aria-label","Street controls"),j.appendChild(_e),j.appendChild(X),j.appendChild(Me),j.appendChild(re),j.appendChild(le);const oo=ho({title:"Midnight Replay",text:"Weather moves across one street in a continuous shot. Rain breaks the neon reflection, sleet throws ice off the road, and snow collects on the coupe and the pavement. The window cabinet plays Night Run. Steer the car through eight gates to set a local high score.",keys:"1–4 change the weather. L switches the coupe’s headlights, T calls lightning during a thunderstorm, and P pauses. Drag to turn the camera and scroll or pinch to zoom. C inserts a coin. The arrow keys steer during Night Run.",author:"Eddie Lee · Heavy rain in LA",source:"https://x.com/eddietree/status/2127925348516176049",sibling:"/demos/SeaBath.html",siblingName:"The Sea Bath",gpu:i}),M=document.createElement("article");return b(()=>Xe(M,"study coinop"+(u.get()?" quiet-view":""))),b(()=>{N(M,"data-weather",a.get().mode)}),b(()=>{N(M,"data-view",a.get().view)}),b(()=>{N(M,"data-game",a.get().game)}),b(()=>{N(M,"data-gate",a.get().gate)}),b(()=>{N(M,"data-hits",a.get().hits)}),b(()=>{N(M,"data-best",a.get().best)}),b(()=>{N(M,"data-lightning",a.get().strikes)}),b(()=>{N(M,"data-cover",a.get().cover.toFixed(3))}),b(()=>{N(M,"data-time",a.get().time.toFixed(2))}),M.appendChild(Oe),M.appendChild(D),M.appendChild(j),M.appendChild(oo),co(()=>{f=uo(he),p=go(document.querySelector(".study-input"),()=>a.get().zoom,l=>k("zoom",l),()=>{r=null}),window.addEventListener("keydown",U),window.addEventListener("storage",ee),s.addEventListener("change",te)}),ro(()=>{f?.(),p?.(),n.dispose(),clearTimeout(v),window.removeEventListener("keydown",U),window.removeEventListener("storage",ee),s.removeEventListener("change",te)}),M.__clarity_ai__={component:"Experience",readable:{s:()=>{const l=mt(a.get());return ze({type:"read",component:"Experience",field:"s",value:l}),l}},snapshot:()=>{const l={s:mt(a.get())};return ze({type:"snapshot",component:"Experience",value:l}),l},read(l){if(Object.prototype.hasOwnProperty.call(this.readable,l))return this.readable[l]();po("Experience",l,"read")},actionable:{act:(...l)=>(ze({type:"act",component:"Experience",action:"act",args:l}),lo(()=>k(...l)))},act(l,...h){if(Object.prototype.hasOwnProperty.call(this.actionable,l))return this.actionable[l](...h);throw ze({type:"unknown_action",component:"Experience",action:l}),new Error("[Clarity AI] Unknown action '"+l+"' on Experience. Declared: act")},params:{act:["id","v"]},batch(l){return l(this)},forbidden:[]},M},"Experience")}export{Vn as Experience,Vn as default};
