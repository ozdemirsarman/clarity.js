import{E as oe,N as I,T as Jt,G as De,b as Vo,z as Qe,r as Dt,j as V,e as C,f as bt,d as L,h as Ft,g as et,H as Uo,u as Go,v as Oo,x as tt,J as Ho,y as Xo,K as Vt,L as ge,s as Yo,l as xe,M as $o}from"./exhibits-Cc77i2NR.js";import{S as Ko}from"./Space-BKZm-O6z.js";import{S as Zo,a as Jo,p as Qo}from"./studies-D8K7tTfA.js";import{b as ea}from"./zoom-CkfOS-ea.js";import{a as Ae,r as ta}from"./audio-C4-km5kM.js";import{l as oa}from"./passes-CPpw9mQ4.js";import{m as aa}from"./volume-De5Wnkjv.js";import{p as te,c as Qt,d as dt,t as eo,a as kt}from"./craftSolid-BFm4m-SN.js";import{u as Nt,T as Re,B as Ie,r as mt}from"./land-D7fJBNFg.js";import{b as m}from"./harbourShade-CVwz0kcM.js";import"./particles-By3ucXZQ.js";const ct=[{id:"rain",label:"Rain"},{id:"storm",label:"Thunderstorm"},{id:"sleet",label:"Sleet"},{id:"snow",label:"Snow"}],to=[{id:"street",label:"Street"},{id:"coupe",label:"Coupe"},{id:"skyline",label:"Skyline"},{id:"cabinet",label:"Cabinet"}],fe=[0,-1,1,0,1,-1,0,1],ot=(e,t=0,o=1)=>Math.min(o,Math.max(t,e)),ye=(e,t,o,a)=>t+(e-t)*Math.exp(-o*a);function oo(e){return Number.isInteger(e)&&e>=0&&e<=fe.length?e:0}function ao(e=0,t=!1){return{time:0,mode:"rain",view:"street",intensity:.74,wind:-.38,rain:.74,sleet:0,snow:0,storm:0,cover:0,bolt:0,since:14,strikes:0,thunder:0,nextStrike:1/0,soft:!!t,lights:0,neon:1,paused:!1,orbit:0,zoom:.5,game:"attract",run:0,gate:0,lane:0,player:0,progress:0,hits:0,result:0,best:oo(e)}}function no(e){if(e.since<3.4||e.paused)return e;const t=e.strikes+1;return{...e,strikes:t,since:0,bolt:e.soft?.16:.97,nextStrike:e.time+7.2+3.2*(.5+.5*Math.sin(t*5.14))}}function na(e,t,o){switch(t){case"weather":return!ct.some(a=>a.id===o)||o===e.mode?e:{...e,mode:o,nextStrike:o==="storm"?e.time+.85:1/0};case"strike":return e.mode==="storm"?no(e):e;case"light":return{...e,lights:e.lights?0:1};case"neon":return{...e,neon:e.neon?0:1};case"intensity":case"zoom":return Number.isFinite(o)?{...e,[t]:ot(o)}:e;case"wind":return Number.isFinite(o)?{...e,wind:ot(o,-1,1)}:e;case"orbit":return Number.isFinite(o)?{...e,orbit:ot(o,-.78,.86)}:e;case"view":return to.some(a=>a.id===o)?{...e,view:o,orbit:0}:e;case"pause":return{...e,paused:!e.paused};case"coin":return e.game==="running"?{...e,view:"cabinet",orbit:0}:{...e,game:"running",view:"cabinet",orbit:0,paused:!1,run:0,progress:0,lane:0,player:0,gate:0,hits:0,result:0};case"lane":return e.game==="running"&&!e.paused&&Number.isFinite(o)?{...e,lane:ot(e.lane+Math.sign(o),-1,1)}:e;default:return e}}function sa(e,t){if(!Number.isFinite(t)||t<=0||e.paused)return e;const o=Math.min(t,.16),a=e.time+o,s=e.since+o,i=e.intensity,n=e.mode==="rain"||e.mode==="storm";let r={...e,time:a,since:s,rain:ye(e.rain,n?i:0,o,2.1),sleet:ye(e.sleet,e.mode==="sleet"?i:0,o,1.8),snow:ye(e.snow,e.mode==="snow"?i:0,o,1.65),storm:ye(e.storm,e.mode==="storm"?1:0,o,2),cover:ye(e.cover,e.mode==="snow"?i:e.mode==="sleet"?.32*i:0,o,e.mode==="snow"?.22:.32),bolt:Math.exp(-s*(e.soft?3.5:5.1))*(e.soft?.16:.96),thunder:e.since<.91&&s>=.91?e.strikes:e.thunder};if(r.mode==="storm"&&a>=r.nextStrike&&(r=no(r)),e.game!=="running")return r;r.run+=o,r.player=ye(e.player,e.lane,o,8.7);const f=2.55,d=e.progress+o/f;if(d<1)return{...r,progress:d,result:Math.abs(e.result)*Math.exp(-3.7*o)*Math.sign(e.result)};const p=Math.abs(r.player-fe[e.gate])<.4,l=e.hits+Number(p),c=e.gate+1,h=c===fe.length;return{...r,gate:c,hits:l,progress:h?1:d-1,result:p?1:-1,game:h?"finished":"running",best:h?Math.max(r.best,l):r.best}}const so="Midnight Replay",Ut=24e3,Mt=new Map;function Gt(e,t,o=!1){if(!Mt.has(e)){let a=ta({layers:t},Ut);if(o){const i=a.length-1800,n=a.slice(0,i);for(let r=0;r<1800;r++){const f=r/1800*Math.PI*.5;n[r]=a[i+r]*Math.cos(f)+a[r]*Math.sin(f)}a=n}Mt.set(e,Ae.sound(a,{name:e,bus:so,sampleRate:Ut}))}return Mt.get(e)}const ia=[{wave:"noise",time:4.25,seed:317,filter:3550,highpass:180,volume:.33},{wave:"noise",time:4.25,seed:1871,filter:8900,highpass:3200,volume:.15}],ra=[{wave:"noise",time:4.5,seed:771,filter:490,highpass:75,volume:.4},{wave:"noise",time:4.5,seed:7717,filter:960,highpass:520,volume:.065}],ca=[{wave:"sine",freq:58,time:4.2,volume:.21},{wave:"triangle",freq:119,time:4.2,filter:300,volume:.075},{wave:"noise",filter:1140,highpass:330,time:4.2,seed:514,volume:.13}],la=[{wave:"noise",seed:1981,filter:[1200,160],highpass:29,time:2.85,attack:.027,release:2.67,volume:.61},{wave:"triangle",freq:[105,36],time:2,attack:.06,release:1.92,volume:.29},{wave:"noise",seed:928,at:.38,filter:[570,76],time:2.7,attack:.105,release:2.55,volume:.38}],da=[{wave:"noise",seed:804,filter:4820,highpass:1410,time:.073,attack:.002,release:.068,volume:.48},{wave:"sine",freq:[1420,810],time:.039,release:.031,volume:.17}],pa=[{wave:"sine",freq:1650,time:.12,attack:.004,release:.11,volume:.33},{wave:"triangle",at:.083,freq:2218,time:.22,attack:.004,release:.2,volume:.27}];function Ot(e){return[{wave:"triangle",freq:e,time:.14,attack:.004,release:.12,volume:.36},{wave:"square",freq:e*.5,time:.1,filter:1300,attack:.012,release:.08,volume:.08}]}function fa(){const e=Ae.bus(so),t=new Set,o=new Map;let a,s,i,n=!1;function r(){for(const c of o.values())c.stop(.16);o.clear();for(const c of t)c.stop(.1);t.clear()}function f(c,h,x,y=0){o.has(c)||o.set(c,Gt(c,h,!0).play({volume:x,loop:!0,pan:y,fadeIn:.18}));const b=o.get(c);Math.abs(b.volume-x)>.003&&(b.volume=x)}function d(c,h,x,y=0,b=1){const w=Gt(c,h).play({volume:x,pan:y,rate:b});t.add(w),w.ended.then(()=>t.delete(w))}function p(c,h){if(n)return;s=[c,h];const x=h||c.paused;if(e.muted!==x&&(e.muted=x),x||Ae.state!=="running")o.size&&r(),!x&&navigator.userActivation?.hasBeenActive&&Ae.state==="waiting"&&l();else{const y=c.view==="cabinet",b=y?.43:1;if(f("Water in the gutter",ia,b*(.018+.61*c.rain+.22*c.sleet),-.27),f("The empty road",ra,b*(.035+.31*c.snow+.15*c.storm+.1*Math.abs(c.wind)),.27),f("The cabinet transformer",ca,(y?.2:.07)*(.6+.4*c.neon)),a){c.thunder!==a.thunder&&d("Thunder from the east",la,.94,.34);const w=Math.floor(c.time*8);w!==Math.floor(a.time*8)&&c.sleet>.02&&Math.sin(w*2.21)>.15&&d("Pellets on the bonnet",da,c.sleet*(.14+.09*Math.cos(w*4.1)),Math.sin(w*5.1)*.76,.89+.23*Math.cos(w*1.13)),a.game!=="running"&&c.game==="running"&&d("Coin return",pa,.54);const M=Math.floor(c.time*(c.game==="running"?3.5:1.75));if(M!==Math.floor(a.time*(c.game==="running"?3.5:1.75))){const q=[196,247,294,370,330,247,220,196][M%8];d("Night Run "+q,Ot(q),y?.29:.04,.2)}if(c.gate!==a.gate&&c.gate>0){const q=c.result>0?784:104;d("Checkpoint "+q,Ot(q),.56)}}}a=c}function l(){return!n&&!i&&(i=Ae.unlock().then(()=>{s&&!n&&p(...s)}).finally(()=>{i=null})),i}return{update:p,wake:l,dispose(){n=!0,r()}}}const g={paint:0,bright:1,rubber:2,glass:3,inside:4,head:5,tail:6,amber:7,alloy:8,plate:9},v={paint:[.158,.255,.315],flank:[.127,.215,.273],inset:[.07,.119,.148],mouth:[.015,.024,.036],chrome:[.52,.58,.62],dull:[.27,.295,.31],black:[.025,.033,.044],tyre:[.035,.04,.048],blackwall:[.022,.026,.033],glass:[.041,.081,.115],badge:[.82,.79,.69],leather:[.075,.073,.079],lamp:[.73,.73,.6],red:[.56,.025,.035],amber:[.7,.3,.07]},P=(e,t,o,a,s=g.bright,i=7)=>eo(e,t,t.map(()=>o),a,s,i);function io(e,t,o,a,s,i,n,r,f,d=36){const p=Array.from({length:d+1},(l,c)=>{const h=Re*c/d;return t.map((x,y)=>x+o[y]*s*Math.cos(h)+a[y]*i*Math.sin(h))});P(e,p,n,r,f,7)}function W(e,t,o,a,s){let i=Nt(Qt(dt(t[1],t[0]),dt(t.at(-1),t[0])));i[0]*s[0]+i[1]*s[1]+i[2]*s[2]<0&&(i=i.map(n=>-n)),e.face(t,o,a,1,null,i)}function G(e,t,o,a,s,i,n){let r;for(const f of t){const d=o.map(p=>{const l=a(f,p),c=1e-4,h=Nt(Qt(dt(a(f+c,p),a(f-c,p)),dt(a(f,p+c),a(f,p-c)))),x=s(l);if(h[0]*x[0]+h[1]*x[1]+h[2]*x[2]<0)for(let y=0;y<3;y++)h[y]*=-1;return e.vertex(l,h,i,n,1,f,p)});if(r)for(let p=1;p<o.length;p++)e.index.push(r[p-1],d[p-1],d[p],r[p-1],d[p],r[p]);r=d}}const ce=(e,t,o)=>Array.from({length:o+1},(a,s)=>e+(t-e)*s/o),be=[[-2.244,.755,.653,.693],[-2.18,.824,.704,.724],[-2.014,.857,.733,.733],[-1.7,.889,.753,.741],[-1.38,.904,.77,.75],[-.98,.876,.787,.779],[-.6,.845,.802,.814],[-.27,.843,.813,.799],[.15,.845,.815,.792],[.56,.862,.817,.803],[.82,.898,.835,.812],[1.04,.914,.87,.823],[1.38,.912,.874,.836],[1.75,.889,.867,.831],[2.08,.866,.851,.811],[2.24,.82,.832,.801]];function le(e,t){const o=be.findIndex(i=>i[0]>e);if(o===0)return be[0][t];if(o<0)return be.at(-1)[t];const a=be[o-1],s=be[o];return a[t]+(s[t]-a[t])*(e-a[0])/(s[0]-a[0])}const ro=(e,t,o)=>Math.min(o,Math.max(t,e)),pt=e=>(e=ro(e,0,1),e*e*(3-2*e)),Ct=[-1.37,1.37],co=.319,Q=.361;function Ht(e){let t=.214+.009*Math.cos(e*1.9);for(const o of Ct){const a=e-o;Math.abs(a)<=Q&&(t=Math.max(t,co+Math.sqrt(Math.max(0,Q*Q-a*a))))}return e<-1.91&&(t+=.104*pt((-1.91-e)/.34)),e>1.85&&(t+=.076*pt((e-1.85)/.39)),t}function at(e,t,o){const a=ro((t-.2)/(le(e,2)-.2),0,1),s=.028*Math.sin(a*Math.PI)-.067*(1-a)**2-.018*pt((a-.91)/.09);return o*(le(e,1)+s)}const qt=(e,t)=>{const o=.054*(1-pt((e+.77)/.23))+.01,a=t*le(e,1)*.978,s=o*Math.exp(-(((Math.abs(t)-.79)/.155)**2))*Math.max(0,1-t*t),i=le(e,3)*(1-t*t)+le(e,2)*t*t+s;return[e,i,a]};function ha(e){const t=new Set([...ce(-2.244,2.24,84),...be.map(a=>a[0])]);for(const a of Ct){for(let s=0;s<=40;s++)t.add(a+Q*Math.cos(Math.PI*s/40));t.add(a-Q-.001),t.add(a+Q+.001)}const o=[...t].sort((a,s)=>a-s).filter((a,s,i)=>s===0||a-i[s-1]>1e-6);G(e,o,ce(-1,1,30),qt,()=>[0,1,0],v.paint,g.paint);for(const a of[-1,1]){G(e,o,[0,.07,.16,.3,.5,.7,.84,.93,1],(d,p)=>{const l=Ht(d)+(le(d,2)-Ht(d))*p;return[d,l,at(d,l,a)]},()=>[0,0,a],v.flank,g.paint);for(const d of Ct){const p=ce(0,Math.PI,36).map(l=>{const c=d+Q*Math.cos(l),h=co+Q*Math.sin(l);return[c,h,at(c,h,a)+a*.005]});P(e,p,.01,v.paint,g.paint);for(let l=1;l<p.length;l++){const c=p[l-1],h=p[l],x=.092*a;W(e,[c,h,[h[0],h[1],h[2]-x],[c[0],c[1],c[2]-x]],v.black,g.rubber,[d-(c[0]+h[0])*.5,-.5,0])}}const i=(d,p=.0055,l=v.mouth,c=g.inside)=>P(e,d.map(([h,x])=>[h,x,at(h,x,a)+a*.005]),p,l,c);i([[-.64,.79],[-.625,.66],[-.57,.38],[-.49,.284],[-.41,.27],[.65,.266],[.736,.303],[.775,.49],[.791,.706],[.819,.821]]),i([[-2.06,.7],[-1.2,.712],[.4,.716],[1.6,.712],[2.1,.7]],.0072,v.chrome,g.alloy);for(const d of[.254,.275,.29])i([[-.97,d],[-.65,d],[.72,d],[.983,d+.032]],.006,d===.275?v.chrome:v.dull,g.alloy);const n=at(.555,.729,a);P(e,[[.51,.74,n+a*.014],[.523,.755,n+a*.035],[.649,.756,n+a*.033],[.663,.744,n+a*.008]],.012,v.chrome),te(e,[.628,.698,n+a*.005],[.013,.013,.013],v.dull,g.alloy);const r=ce(-2.17,-.625,31).map(d=>{const p=qt(d,a*.714);return p[1]+=.003,p});P(e,r,.0051,v.mouth,g.inside);const f=ce(-.62,.62,26).map(d=>{const p=qt(-.608,d/le(-.608,1));return p[1]+=.004,p});a>0&&P(e,f,.0048,v.mouth,g.inside)}}function ua(e){ha(e)}function ee(e,t,o,a,s,i,n,r,f=42){const d=[];for(let p=0;p<i.length;p++){const[l,c]=i[p],h=i[Math.max(0,p-1)],x=i[Math.min(p+1,i.length-1)],y=x[0]-h[0],b=x[1]-h[1],w=[];for(let q=0;q<f;q++){const E=Re*q/f,B=Math.cos(E),Me=Math.sin(E),ae=o.map((j,D)=>j*B+a[D]*Me),ue=t.map((j,D)=>j+ae[D]*l+s[D]*c),ne=Nt(ae.map((j,D)=>j*b-s[D]*y));w.push(e.vertex(ue,ne,n,r,1,q/f,p/(i.length-1)))}const M=d.at(-1);if(M)for(let q=0;q<f;q++){const E=(q+1)%f;e.index.push(M[q],w[q],w[E],M[q],w[E],M[E])}d.push(w)}}const O=[1,0,0],H=[0,1,0],nt=[0,0,1],Le=[-1,0,0];function ma(e,t,o){const a=[t,.319,o*.758],s=[0,0,o],i=(n,r,f)=>[t+n,.319+r,o*(.758+f)];ee(e,a,O,H,s,[[.219,-.088],[.283,-.095],[.309,-.083],[.319,-.05],[.319,.058],[.313,.082],[.303,.095],[.276,.104],[.226,.106],[.204,.095],[.175,.063]],v.blackwall,g.rubber,70);for(let n=0;n<60;n++){const r=Re*n/60,f=(d,p,l)=>i(l*Math.cos(d),l*Math.sin(d),p);P(e,[f(r-.016,-.065,.316),f(r+.007,.009,.32),f(r+.014,.063,.318)],.0028,v.tyre,g.rubber,5)}io(e,i(0,0,.102),O,H,.275,.275,.0029,[.107,.112,.118],g.rubber,62),ee(e,a,O,H,s,[[.215,.093],[.21,.115],[.202,.118],[.194,.11],[.177,.086],[.143,.059],[.001,.054]],v.chrome,g.bright,58),ee(e,a,O,H,s,[[.173,.065],[.16,.069],[.001,.064]],v.black,g.inside);for(let n=0;n<5;n++){const r=Re*n/5+.3,f=(b,w,M)=>i(b*Math.cos(w),b*Math.sin(w),M),d=f(.061,r-.48,.106),p=f(.061,r+.48,.106),l=f(.162,r-.19,.092),c=f(.169,r+.21,.092),h=f(.139,r,.126),x=f(.064,r,.137);W(e,[d,l,h,x],v.chrome,g.bright,s),W(e,[x,h,c,p],v.dull,g.alloy,s);const y=f(.074,r+.57,.117);te(e,y,[.01,.01,.008],v.chrome,g.bright)}ee(e,a,O,H,s,[[.066,.112],[.062,.139],[.045,.152],[.002,.151]],v.chrome,g.bright,32)}function va(e){const o=[[-.735,.665],[-.7,.69],[.7,.69],[.735,.665],[.735,.415],[.7,.388],[-.7,.388],[-.735,.415]].map(([s,i])=>[-2.253,i,s]);W(e,o,v.mouth,g.inside,Le),P(e,[...o,o[0]],.014,v.chrome,g.bright,7);for(let s=-17;s<=17;s++){const i=s*.041;Math.abs(Math.abs(i)-.465)<.2||P(e,[[-2.256,.4,i],[-2.256,.675,i]],.003,[.105,.118,.13],g.alloy,5)}for(const s of[.455,.535,.615])P(e,[[-2.258,s,-.69],[-2.258,s,.69]],.0052,[.16,.19,.2],g.alloy,5);P(e,[[-2.262,.535,-.25],[-2.262,.535,.25]],.009,v.chrome);for(const s of[-1,1]){const i=(d,p,l=-2.242)=>[l,p,s*d];W(e,[i(.735,.69),i(.83,.672),i(.835,.43),i(.735,.392)],v.paint,g.paint,Le);for(const[d,p,l,c]of[[.585,.54,.088,0],[.365,.54,.088,0]]){const h=[-2.262,p,s*d];ee(e,h,nt,H,Le,[[l*1.22,-.012],[l*1.16,.019],[l*1.08,.034],[l*1,.019]],v.mouth,g.inside,40),ee(e,h,nt,H,Le,[[l*1.08,.018],[l*1.04,.031],[l*.91,.038]],v.chrome,g.bright,36),ee(e,h,nt,H,Le,[[l*.93,.03],[l*.7,.046],[l*.24,.051],[1e-4,.053]],c?[.49,.45,.27]:v.lamp,g.head,38);for(let x=-3;x<=3;x++){const y=x*l*.205,b=Math.sqrt(l*l*.84-y*y)*.84;P(e,[[h[0]-.048,p-b,h[2]+y],[h[0]-.055,p,h[2]+y],[h[0]-.048,p+b,h[2]+y]],.0019,[.49,.5,.45],g.head,4)}}const n=[i(0,.352,-2.307),i(.4,.364,-2.314),i(.724,.369,-2.321),i(.832,.395,-2.252),i(.854,.411,-2.05)];for(let d=1;d<n.length;d++){const p=n[d-1],l=n[d],c=(h,x,y)=>[h[0]+y,h[1]+x,h[2]];W(e,[c(p,.029,.012),c(l,.029,.012),l,p],v.chrome,g.bright,[-1,.5,s*.26]),W(e,[p,l,c(l,-.046,.009),c(p,-.046,.009)],v.dull,g.bright,[-1,-.12,s*.22])}const r=[-2.227,.277,s*.575];m(e,r,[.041,.051,.147],v.chrome,g.bright),m(e,[r[0]-.023,r[1],r[2]],[.014,.036,.125],v.amber,g.amber);const f=(d,p,l=0)=>[2.231+.052*(p-.5)+l,p,s*d];W(e,[f(0,.8),f(.807,.829),f(.819,.393),f(.72,.3),f(0,.31)],v.paint,g.paint,O),W(e,[f(0,.742,.009),f(.773,.772,.009),f(.755,.454,.009),f(0,.441,.009)],v.inset,g.paint,O);{const d=[f(.2,.675,.019),f(.745,.69,.019),f(.735,.53,.019),f(.2,.515,.019)];P(e,[...d,d[0]],.011,v.chrome,g.bright),W(e,d.map(p=>[p[0]+.005,p[1],p[2]]),v.red,g.tail,O);for(let p=1;p<=3;p++){const l=p/4,c=d[0].map((x,y)=>x*(1-l)+d[3][y]*l),h=d[1].map((x,y)=>x*(1-l)+d[2][y]*l);c[0]+=.009,h[0]+=.009,P(e,[c,h],.003,[.32,.016,.035],g.tail,5)}}P(e,[f(0,.413,.09),f(.69,.424,.09),f(.827,.433,.06),[2.15,.457,s*.86]],.033,v.chrome);for(const d of[.563,.649])ee(e,[2.189,.228,s*d],nt,H,O,[[.034,0],[.034,.096],[.029,.106],[.022,.099],[.021,.07]],v.chrome,g.bright,24)}const a=(s,i,n,r)=>[r+.052*Math.abs(i)**2,n+.014*Math.abs(i),i*s];for(const s of[-1,1]){const i=(n,r,f)=>a(s,n,r,f);W(e,[i(0,.33,-2.258),i(.665,.346,-2.267),i(.788,.345,-2.226),i(.763,.228,-2.181),i(.526,.199,-2.178),i(.284,.206,-2.197),i(0,.224,-2.198)],v.flank,g.paint,[-1,-.15,.12*s]),W(e,[i(.763,.228,-2.181),i(.788,.345,-2.226),[-2.14,.387,.85*s],[-1.98,.236,.841*s]],v.flank,g.paint,[-.3,-.06,s]);for(let n=0;n<3;n++)P(e,[i(.24,.252+n*.019,-2.231),i(.475,.249+n*.019,-2.215)],.0044,v.black,g.rubber,5)}te(e,[2.245,.6,0],[.022,.034,.034],v.chrome,g.bright),m(e,[-2.31,.259,0],[.025,.116,.26],v.black,g.inside),m(e,[-2.324,.259,0],[.004,.092,.231],v.badge,g.plate);for(const s of[-.069,-.044,-.009,.028,.06])m(e,[-2.329,.26,s],[.006,.047,.012],v.mouth,g.inside)}function ga(e){for(const t of[-1.37,1.37])for(const o of[-1,1])ma(e,t,o);va(e)}const A=ce(0,1,12),st=ce(-1,1,18),Z=(e,t,o)=>e.map((a,s)=>a+(t[s]-a)*o);function We(e,t){const o=1-e*e;return[-.624+.522*t+.045*e*e,.816+.46*t+.022*o,(.753-.175*t)*e]}function Xt(e,t){return[-.102+.754*t+e*e*(.045+.014*t),1.276-.019*t+.04*(1-e*e)+.035*Math.sin(Math.PI*t),e*(.578+.015*Math.sin(Math.PI*t)-.009*t)]}function we(e,t){return[.652+.059*e*e+(.53-.03*e*e)*t,1.257+.04*(1-e*e)-(.43+.03*(1-e*e))*t+.022*Math.sin(Math.PI*t),e*(.569+.05*t)]}function J(e,t,o=.01){P(e,t,o*1.18,v.black,g.rubber);const a=t.map(([s,i,n])=>[s,i+.77*o,n+Math.sign(n)*o*.47]);P(e,a,.71*o,v.chrome,g.bright)}function xa(e,t){G(t,st,A,We,()=>[-.65,.73,0],v.glass,g.glass),G(e,st,A,Xt,()=>[0,1,0],v.paint,g.paint),G(t,st,A,we,()=>[.39,.92,0],v.glass,g.glass);for(const n of[We,we])for(const r of[0,1])J(e,st.map(f=>n(f,r)),.009);for(const n of[-1,1]){J(e,A.map(w=>We(n,w)),.018),J(e,A.map(w=>Xt(n,w)),.009),J(e,A.map(w=>we(n,w)),.012);const r=We(n,0),f=We(n,1),d=[.733,.82,n*.795],p=[.534,1.263,n*.581],l=(w,M)=>Z(Z(r,d,w),Z(f,p,w),M);G(t,A,A,l,()=>[0,.36,n],v.glass,g.glass),J(e,[r,d],.01),J(e,[f,p],.011),J(e,[p,d],.017),G(e,A,A,(w,M)=>{const q=Z(p,d,M),E=we(n,M),B=Z(q,E,w);return B[2]+=n*.045*Math.sin(Math.PI*w)*Math.sin(Math.PI*M),B},()=>[0,.39,n],v.paint,g.paint),G(e,A,A,(w,M)=>{const q=we(n,M),E=[.7+.52*M,1.24-.405*M,n*(.612+.2*M)];return Z(q,E,w)},()=>[0,.6,n],v.paint,g.paint),G(e,A,A,(w,M)=>{const q=Z(d,[1.25,.845,n*.85],w),E=we(n,w);return Z(q,E,M)},()=>[0,.5,n],v.paint,g.paint);const x=[l(.3,.015),l(.19,.982)];J(e,x,.006);const y=[-.487,.906,n*.969];P(e,[[-.47,.806,n*.833],[-.456,.839,n*.908],[-.481,.896,n*.955]],.017,v.chrome,g.bright),te(e,y,[.072,.044,.09],v.chrome,g.bright),W(e,[[y[0]+.04,.938,n*.9],[y[0]+.052,.936,n*1.021],[y[0]+.052,.881,n*1.017],[y[0]+.039,.883,n*.905]],v.dull,g.glass,[1,0,0]);const b=.337*n;m(e,[.18,.894,b],[.36,.11,.361],v.leather,g.inside),W(e,[[.4,.889,b-.182],[.47,1.113,b-.155],[.47,1.113,b+.155],[.4,.889,b+.182]],v.leather,g.inside,[1,.1,0]),W(e,[[.356,.884,b+.174],[.421,1.105,b+.149],[.421,1.105,b-.149],[.356,.884,b-.174]],v.leather,g.inside,[-1,0,0]);for(let w=1;w<6;w++)P(e,[[.359+.01*w,.887+.034*w,b-.138],[.359+.01*w,.887+.034*w,b+.138]],.0045,v.black,g.rubber,5);P(e,[[.361,.884,b-.167],[.426,1.105,b-.144],[.448,1.118,b],[.426,1.105,b+.144],[.361,.884,b+.167]],.009,v.black,g.rubber)}m(e,[-.417,.887,0],[.293,.137,1.32],v.black,g.inside);const o=[-.238,.987,.337],a=[0,0,1],s=[.29,.957,0];io(e,o,a,s,.128,.128,.01,v.black,g.rubber,36);for(let n=0;n<3;n++){const r=Re*n/3+.12,f=o.map((d,p)=>d+.116*(a[p]*Math.cos(r)+s[p]*Math.sin(r)));P(e,[o,f],.008,v.dull,g.alloy)}P(e,[[-.05,.843,0],[-.019,.918,.022]],.009,v.chrome),te(e,[-.019,.921,.022],[.017,.017,.017],v.black,g.rubber);const i=[-.122,1.215,0];P(e,[[-.15,1.26,0],i],.005,v.dull,g.alloy),m(e,i,[.038,.042,.164],v.black,g.rubber)}function ya(e){for(let t=0;t<2;t++){const o=11+t;P(e,[[0,0,.008],[.028,.032,.019],[.186,.078,.021],[.256,.054,.014]],.0063,v.dull,o),P(e,[[.133,.059,.012],[.238,.062,.014],[.389,.054,.014]],.009,v.black,o)}}const wa=`
in vec3 position,normal,paint;in vec4 spec;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 conditions,lamps;out vec3 localP,worldP,surfN,pigment;out float finish;
void main(){
 vec3 p=position,n=normal;float k=spec.x;
 if(k>10.5){
  float driver=step(11.5,k);float s=lamps.w;
  float arc=.035+(1.45+.06*driver)*(.5-.5*cos(s+.065*driver));
  float z=mix(-.56,.122,driver)+p.x*cos(arc)-p.y*sin(arc);
  float slide=p.x*sin(arc)+p.y*cos(arc),h=.027+slide/.695;
  float w=.753-.175*h;float u=z/w;
  p=vec3(-.624+.522*h+.045*u*u-.008, .816+.460*h+.022*(1.-u*u)+p.z,z);n=vec3(-.65,.74,.06*u);k=4.;
 }
 if(k<1.5){p.y+=smoothstep(.40,.86,n.y)*conditions.z*(.007+.005*sin(p.x*11.+p.z*5.));}
 vec4 w=modelMatrix*vec4(p,1.);worldP=w.xyz;localP=p;surfN=normalize(mat3(modelMatrix)*n);pigment=paint;finish=k;
 gl_Position=projectionMatrix*viewMatrix*w;
}`,ba=`
in vec3 localP,worldP,surfN,pigment;in float finish;uniform vec4 conditions,lamps;uniform vec3 cameraPosition;out vec4 colour;
float hash(vec3 p){p=fract(p*vec3(.103,.113,.137));p+=dot(p,p.yzx+21.4);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 float back=mix(mix(hash(a),hash(a+vec3(1.,0.,0.)),t.x),mix(hash(a+vec3(0.,1.,0.)),hash(a+vec3(1.,1.,0.)),t.x),t.y);
 float fore=mix(mix(hash(a+vec3(0.,0.,1.)),hash(a+vec3(1.,0.,1.)),t.x),mix(hash(a+vec3(0.,1.,1.)),hash(a+1.),t.x),t.y);
 return mix(back,fore,t.z);}
float band(float x,float width,float fade){return 1.-smoothstep(width,width+fade,abs(x));}
vec3 neonField(vec3 p,vec3 r,float wet,float rough){
 // Intersect the reflected ray with the shopfront. Bent fender and hood
 // normals break its luminous blade and marquee into differently sized streaks.
 float hit=(-1.74-p.z)/min(-.06,r.z);vec2 q=(p+r*hit).xy;
 q+=wet*.032*vec2(sin(p.x*45.+p.z*68.),sin(p.z*54.+p.y*21.));
 float gate=smoothstep(-.025,.16,-r.z)*smoothstep(-.05,.2,hit);
 float pink=exp(-pow((q.x+.65)/(.44+rough),2.)-pow((q.y-2.54)/(1.23+rough),2.));
 float magenta=band(q.y-2.45,.012,.31+rough)*band(q.x-1.4,1.87,.62+rough);
 float aqua=band(q.y-2.15,.035,.11+rough)*band(q.x-1.38,1.8,.5);
 float mottled=.78+.22*noise(vec3(q*.91,1.2));
 return (vec3(.47,.016,.164)*pink+vec3(.29,.022,.132)*magenta+vec3(.013,.060,.082)*aqua)*gate*mottled;
}
void main(){
 vec3 n=normalize(surfN),v=normalize(cameraPosition-worldP),r=reflect(-v,n);
 float wet=conditions.y,cover=conditions.z,flash=conditions.w,head=lamps.x,neon=lamps.y;
 vec3 moon=normalize(vec3(-.51,.81,.34)),signLight=normalize(vec3(-.47,.52,-.86));
 vec3 sodium=normalize(vec3(.48,.83,-.23));float nl=max(dot(n,moon),0.),sky=.5+.5*n.y;
 float fres=pow(1.-clamp(dot(n,v),0.,1.),3.6),nm=max(dot(n,signLight),0.);
 float flakes=hash(floor(localP*249.));float dither=hash(vec3(floor(gl_FragCoord.xy),1.));
 float hue=.70+.28*sky;
 vec3 c=pigment*(vec3(.079,.092,.121)+vec3(.226,.284,.361)*(nl*.69+sky*.25));
 c+=pigment*vec3(.38,.074,.209)*nm*neon*.58;
 c+=pigment*vec3(.30,.214,.136)*.34*max(dot(n,sodium),0.);
 c*=.925+.089*flakes;
 float chrome=1.-smoothstep(.1,.5,abs(finish-1.)),alloy=1.-smoothstep(.1,.5,abs(finish-8.)),paint=1.-step(.5,finish),glass=1.-smoothstep(.1,.5,abs(finish-3.));
 float gloss=paint*.82+chrome+alloy*.43+glass*.90;
 vec3 env=neonField(worldP,r,wet,mix(.035,.15,1.-gloss));
 float fine=abs(n.y)>.55?noise(localP*47.):noise(localP*vec3(62.,15.,62.));
 vec3 skyReflection=mix(vec3(.014,.019,.028),vec3(.120,.165,.220),smoothstep(-.19,.88,r.y));
 float beam=pow(max(0.,dot(r,normalize(vec3(.44,.75,-.32)))),mix(37.,77.,wet));
 float edge=pow(max(0.,dot(r,normalize(vec3(-.46,.50,.69)))),32.);
 if(paint>.5){
  c+=skyReflection*(.13+.23*fres)+env*(.13+wet*.59)*neon*(.59+.51*fine);
  float weathering=.5+.5*sin(localP.z*39.+localP.x*67.+fine*15.);
  float droplets=smoothstep(.746,.864,fine)*smoothstep(.57,.77,weathering);
  c+=wet*droplets*vec3(.064,.071,.080)*(.34+.66*sky);
  c*=1.-.12*smoothstep(.18,.86,localP.z)*smoothstep(.17,.61,.77-localP.y);
  c+=vec3(.32,.18,.104)*beam*(.17+.21*wet)+vec3(.091,.12,.16)*edge;
  // Interrupted horizontal shine from the arcade strip across the hood shoulder.
  float hood=(1.-smoothstep(-.65,-.51,localP.x))*smoothstep(.67,.739,localP.y)*smoothstep(.56,.95,n.y);
  // The clearcoat carries one image of the bright joint between the arcade
  // tubes. Its position follows the angle halfway between eye and source.
  vec3 fromBlade=normalize(vec3(-1.11,2.86,-1.45)-worldP);
  vec3 h=normalize(v+fromBlade);
  vec3 h0=normalize(normalize(vec3(-.56,.445,.70))+normalize(vec3(.13,2.27,-2.98)));
  vec2 slope=h.xz/max(.12,h.y)-h0.xz/max(.12,h0.y);
  vec2 q=localP.xz-vec2(-1.51,.11)-slope*vec2(.39,.35);
  q=vec2(q.x+.29*q.y,q.y-.22*q.x);
  float grain=noise(vec3(localP.x*74.,1.3,localP.z*58.));
  float run=noise(vec3(localP.x*32.+.11*conditions.x,3.9,localP.z*29.));
  float etch=.016*(grain-.5)+.022*(run-.5);
  float needle=exp(-pow((q.x+etch)/.046,2.)-pow(q.y/.132,2.));
  float halo=exp(-pow(q.x/.124,2.)-pow(q.y/.174,2.));
  float glint=0.;
  vec2 bead=localP.xz*vec2(34.,31.);
  vec2 tile=floor(bead);
  vec2 offset=vec2(hash(vec3(tile,2.61)),hash(vec3(tile,7.98)))*.60+.20;
  vec2 bubble=(fract(bead)-offset)*vec2(1.14,.87);
  float meniscus=exp(-33.*dot(bubble+vec2(.070,-.062),bubble+vec2(.070,-.062)));
  float rind=1.-smoothstep(.18,.32,length(bubble));
  vec2 spray=q/vec2(.27,.28);
  glint=exp(-dot(spray,spray))*meniscus*smoothstep(.31,.62,grain)*
        smoothstep(.63,.79,hash(vec3(tile,4.49)));
  float echo=exp(-pow((q.x+.081+etch)/.015,2.)-pow((q.y-.101)/.064,2.))+
             .54*exp(-pow((q.x-.114+etch)/.013,2.)-pow((q.y+.056)/.078,2.));
  float strength=neon*wet*hood*(1.-smoothstep(.16,.68,cover));
  c+=strength*(vec3(.32,.002,.13)*halo+vec3(1.37,.045,.51)*needle*(.18+1.34*grain)*(1.-.56*rind)+
              vec3(3.30,1.14,2.18)*glint+vec3(.50,.022,.235)*echo*(.17+run));
 }else if(chrome>.5||alloy>.5){
  float horizon=band(r.y-.12,.043,.16);
  c+=mix(.5,1.,chrome)*(skyReflection*(.72+fres*.35)+horizon*vec3(.10,.113,.145)+env*.85*neon+beam*vec3(.50,.34,.19));
 }else if(glass>.5){
  c=vec3(.018,.036,.054)+skyReflection*.34+env*(.25+.46*fres)*neon;
  c+=vec3(.095,.128,.19)*pow(max(n.y,0.),2.)*.20;
 }else if(finish>4.5&&finish<5.5){
  float mainLens=step(.475,abs(localP.z));
  vec2 lens=vec2(abs(localP.z)-mix(.365,.585,mainLens),localP.y-.54)/.088;
  float ring=length(lens),rimLight=band(ring-.755,.017,.115)*(.46+.54*max(0.,-lens.y));
  float flute=.5+.5*cos(lens.x*44.+.42*sin(lens.y*7.));
  float bulb=exp(-dot(lens-vec2(.03,-.09),lens-vec2(.03,-.09))*49.);
  float flare=exp(-pow((lens.x+.20)/.275,2.)-pow((lens.y-.45)/.18,2.));
  c=mix(vec3(.074,.072,.049),vec3(.044,.058,.068),mainLens)*(.57+.65*max(0.,lens.y)+.23*flute);
  c+=vec3(.19,.206,.212)*(rimLight+.39*flare+.51*bulb)+vec3(.042,.041,.03)*flute*smoothstep(.12,.65,ring);
  c+=head*vec3(2.65,1.88,1.08)*(.61+.13*flute+.34*bulb+.12*rimLight);
 }else if(finish>5.5&&finish<6.5){
  c=pigment*vec3(.40,.48,.55)+vec3(.064,.003,.005);c+=head*vec3(.75,.015,.008);
 }else if(finish>6.5&&finish<7.5){c=pigment*(.60+1.16*head);}
 c+=flash*(pigment*vec3(.79,.85,1.16)*(.12+.88*nl)+skyReflection*.065*gloss);
 float coating=0.;
 if(paint>.5||glass>.5||chrome>.5||alloy>.5){
  float lifting=smoothstep(.35,.89,n.y);
  float crystals=.63*noise(localP*vec3(13.,18.,15.))+.24*noise(localP*42.)+.13*flakes;
  float drift=crystals*.46+cover*(.91+.14*noise(localP*2.7));
  coating=smoothstep(.47,.64,drift)*smoothstep(.03,.21,cover)*lifting;
  if(glass>.5){
   float border=smoothstep(.42,.70,abs(localP.z))+.70*(1.-smoothstep(.847,.955,localP.y));
   float track=smoothstep(.22,.73,abs(localP.z+.08))*.65+.18;
   coating*=clamp(.14+border*.65+crystals*.20,0.,.97)*mix(1.,track,smoothstep(.03,.53,wet));
  }
  vec3 ice=mix(vec3(.26,.313,.395),vec3(.50,.59,.69),crystals)*(.68+.36*nl+flash*.56);
  ice+=neon*vec3(.096,.015,.047)*nm;
  c=mix(c,ice,coating);
 }
 c+=vec3((dither-.5)*.0024);c=max(c,vec3(.0004));
 float alpha=1.;
 if(glass>.5)alpha=clamp(.54+.21*fres+coating*.28,.48,.97);
 colour=vec4(c,alpha);
}`;function Yt(e,t=!1){return oe({vertex:wa,fragment:ba,uniforms:e,cull:"none",...t?{blend:"alpha",depthWrite:!1}:{}})}function ka(){const e=new I;e.name="Two-door coupe, 1960s";const t=new Ie,o=new Ie;ua(t),ga(t),xa(t,o);const a=new Ie;ya(a);const s={value:new Float32Array([0,.74,0,0])},i={value:new Float32Array([0,1,0,0])},n={conditions:s,lamps:i},r=Yt(n),f=new I(t.geometry(),r),d=new I(o.geometry(),Yt(n,!0)),p=new I(a.geometry(),r);f.name="Stamped steel, brightwork, wheels and driver compartment",d.name="Curved windshield, rear and door glazing",p.name="Twin rain-sensitive windshield wipers",p.cull=!1,d.order=6,e.add(f,p,d);let l=0,c=null;return{root:e,update(h={}){const x=h.time||0,y=h.rain??.74,b=Math.min(1,y+(h.sleet||0)*.83);c!==null&&x<c&&(l=0);const w=c===null?0:Math.min(.2,Math.max(0,x-c));b>.05?l=(l+w*(2.1+3.1*b))%(Math.PI*2):l>.001&&(l=Math.min(Math.PI*2,l+w*4.3)%(Math.PI*2)),c=x;const M=s.value,q=i.value;M[0]=x,M[1]=b,M[2]=h.cover||0,M[3]=h.bolt||0,q[0]=h.lights||0,q[1]=h.neon??1,q[3]=l},dispose(){f.geometry.dispose(),d.geometry.dispose(),p.geometry.dispose()}}}const Ma=[3.65,5,-.2],qa=[-1.11,2.86,-1.7],ft=[1.9,.235,.745],ke=[1.56,.32,.41],za=[.105,.82,.94],$t=[.99,.58,.14],X=[.093,.093,.114],ht=[.58,.62,.6];function z(e,t,o,a=X,s=3,i=6){eo(e,t,t.map(()=>o),a,s,i)}const Pa={A:["0,0 0,.65 .42,1 .58,1 1,.65 1,0",".05,.43 .95,.43"],R:["0,0 0,1 .71,1 .99,.85 .99,.63 .72,.50 0,.50",".49,.50 1,0"],C:[".98,.85 .79,1 .23,1 0,.78 0,.22 .23,0 .79,0 .98,.15"],D:["0,0 0,1 .59,1 .98,.73 .98,.26 .62,0 .05,0"],E:[".98,.99 0,.99 0,0 .99,0",".05,.51 .76,.51"],P:["0,0 0,1 .75,1 1,.82 1,.62 .74,.47 .05,.47"],L:["0,1 0,0 1,0"],Y:["0,1 .48,.53 .99,1",".48,.53 .48,0"],O:[".19,0 0,.22 0,.78 .2,1 .77,1 1,.78 1,.23 .78,0 .19,0"],N:["0,0 0,1 1,0 1,1"],2:["0,.82 .23,1 .78,1 1,.78 1,.63 0,.10 0,0 1,0"],5:["1,1 0,1 0,.53 .72,.53 1,.36 1,.16 .77,0 .16,0 0,.13"]};function ut(e,t,o,a,s,i,n,r){for(const f of Pa[t]||[]){const d=f.split(" ").map(l=>{const[c,h]=l.split(",").map(Number);return[o[0]+c*s*a[0],o[1]+h*i,o[2]+c*s*a[1]]});z(e,d,r*1.22,[.115,.052,.083],0,5);const p=[-a[1]*r,0,a[0]*r];z(e,d.map(l=>[l[0]+p[0],l[1],l[2]+p[2]]),r,n,5,6)}}function _a(e){const[t,o,a]=qa,s=(n,r=48)=>Array.from({length:r+1},(f,d)=>{const p=Math.PI*2*d/r;return[t+n*Math.cos(p),o+n*Math.sin(p)]}),i=s(.5,40).slice(0,-1);e.face(i.map(([n,r])=>[n,r,a]),[.118,.056,.102],3,1,null,[0,0,1]),z(e,s(.5).map(([n,r])=>[n,r,a-.035]),.042,[.105,.05,.09],3,8);for(const n of[.6,2.55,3.75,5.65]){const r=Math.cos(n),f=Math.sin(n);z(e,[[t+.47*r,o+.47*f,-1.8],[t+.47*r,o+.47*f,a-.04]],.016,X,3,6)}z(e,s(.44).map(([n,r])=>[n,r,a+.045]),.019,ft,5,7),z(e,s(.365,40).map(([n,r])=>[n,r,a+.04]),.012,ke,5,6);for(let n=0;n<4;n++)ut(e,"PLAY"[n],[t-.2975+n*.155,o-.1,a+.05],[1,0],.13,.2,ft,.0165);for(let n=0;n<3;n++)z(e,[[t-.09+n*.07,o-.235,a+.045],[t-.05+n*.07,o-.235,a+.045]],.01,ke,5)}function Ca(e){m(e,[1.48,2.66,-1.744],[3.97,.64,.13],[.1,.076,.102],3),m(e,[1.48,2.998,-1.727],[4.03,.047,.2],ht,3),m(e,[1.48,2.335,-1.726],[4.04,.036,.19],ht,3);for(let t=0;t<6;t++)ut(e,"REPLAY"[t],[.21+t*.425,2.491,-1.666],[1,0],.29,.304,t<2?ft:ke,.018);for(const t of[0,.069])z(e,[[-.37,2.605+t,-1.665],[-.09,2.605+t,-1.665]],.012,ft,5),z(e,[[2.92,2.605+t,-1.665],[3.25,2.605+t,-1.665]],.012,ke,5)}function Na(e){const[t,o,a]=Ma;z(e,[[t+.13,3.9,-1.82],[t+.1,4.7,-1.76],[t+.04,5.2,-1.58],[t,5.29,-1.29],[t,5.29,-.51],[t,5.23,a],[t,5.1,a]],.046,X,3,9),z(e,[[t,4.47,-1.76],[t,5.21,-.78]],.023,X,3,7),m(e,[t,4.35,-1.764],[.21,.63,.08],[.116,.115,.14],3);const s=[t,o+.15,a],i=[[.1,.05],[.075,.12],[-.032,.245],[-.078,.267],[-.09,.22]];for(let n=1;n<i.length;n++)for(let r=0;r<20;r++){const f=(d,p)=>{const[l,c]=i[d],h=p*Math.PI/10;return[s[0]+c*Math.cos(h),s[1]+l,s[2]+c*.8*Math.sin(h)]};e.face([f(n-1,r),f(n-1,r+1),f(n,r+1),f(n,r)],n===3?[.32,.286,.22]:X,3,1)}m(e,[t,o+.034,a],[.312,.061,.23],[1,.67,.285],6)}function Ea(e){m(e,[3.08,1.53,-2.21],[.56,.31,.032],[.196,.137,.115],3);for(const s of[3.08-.204,3.08+.204])z(e,[[s,1.53+.155,-2.21],[s,1.53+.6,-2.21]],.006,X,3,5);for(let s=0;s<2;s++)ut(e,"25"[s],[3.08-.173+.14*s,1.53-.073,-2.21+.019],[1,0],.103,.153,[.553,.303,.132],.006);ut(e,"C",[3.08+.12,1.53-.025,-2.21+.019],[1,0],.058,.077,[.59,.35,.16],.004),z(e,[[3.08+.147,1.53-.049,-2.21+.025],[3.08+.147,1.53+.079,-2.21+.025]],.0036,[.62,.38,.2],5,4)}function Sa(e,t,o,a){const s=[za,ke,$t][a],i=a===1?[.07,.058,.093]:[.051,.072,.096],n=[[0,-.3],[0,.34],[.78,.34],[.87,.41],[.96,.415],[1.025,.27],[1.027,.096],[1.53,-.102],[1.65,.252],[1.91,.252],[1.96,.185],[1.96,-.29]],r=(l,c,h)=>[t+l*.35,.17+c,o+h];for(const l of[-1,1])e.face(n.map(([c,h])=>r(l,c,h)),a===1?[.27,.07,.143]:[.085,.17,.235],0,1,null,[l,0,0]),z(e,n.slice(1,-1).map(([c,h])=>r(l,c,h)),.016,s.map(c=>c*.43),3,4);for(let l=0;l<n.length;l++){const[c,h]=n[l],[x,y]=n[(l+1)%n.length];e.face([r(-1,c,h),r(1,c,h),r(1,x,y),r(-1,x,y)],i,16,1)}const f=(l,c,h,x,y,b,w)=>{e.face([[t-l,c,o+x],[t+l,c,o+x],[t+l,h,o+y],[t-l,h,o+y]],b,w,1,[[0,0],[1,0],[1,1],[0,1]],[0,.22,1])},d=l=>.159+(l-1.276)*(-.15/.385);f(.308,1.225,1.713,d(1.225)-.007,d(1.713)-.007,[.021,.023,.035],16),f(.259,1.276,1.661,.159,.009,s,8+a);const p=(l,c,h)=>[t+l,c,o+d(c)+h];for(const l of[-1,1])e.face([p(l*.31,1.224,.007),p(l*.31,1.716,.007),p(l*.262,1.662,.002),p(l*.262,1.275,.002)],[.051,.055,.071],16,1,null,[l*.74,.24,.62]);for(const[l,c]of[[1.224,1.275],[1.716,1.662]])e.face([p(-.31,l,.007),p(.31,l,.007),p(.262,c,.002),p(-.262,c,.002)],[.06,.06,.071],16,1,null,[0,l<c?.72:-.58,.7]);for(const l of[-1,1])for(const c of[1.247,1.691])te(e,p(l*.288,c,.01),[.008,.008,.004],[.217,.212,.201],3);f(.3,1.865,2.022,.26,.26,s,11+a);for(const l of[1.845,2.039])m(e,[t,l,o+.268],[.67,.032,.041],[.139,.145,.172],3);for(const l of[-.204,-.19,.171,.187])z(e,[[t+l,1.13,o+.385],[t+l-.073,1.183,o+.272]],.005,s.map(c=>c*.45),3,4);kt(e,[t-.133,1.127,o+.315],[[0,.059,.059],[.015,.056,.056],[.026,.041,.041]],[.119,.106,.117],3,0,16),z(e,[[t-.133,1.149,o+.315],[t-.143,1.233,o+.313]],.012,[.39,.41,.42],3,9),te(e,[t-.143,1.24,o+.313],[.038,.039,.038],a===1?[.79,.14,.18]:s,3);for(let l=0;l<3;l++){const c=t+.054+l*.065,h=o+.336-l%2*.029,x=1.135;kt(e,[c,x,h],[[0,.032,.032],[.009,.032,.032],[.011,.025,.025]],[.103,.104,.12],3,0,14),kt(e,[c,x+.008,h],[[0,.024,.024],[.009,.024,.024],[.014,.019,.019],[.016,.003,.003]],l===1?$t:ke,3,0,14)}for(const l of[-.31,.31])te(e,[t+l,1.148,o+.328],[.008,.004,.008],[.37,.4,.36],3);m(e,[t,.73,o+.353],[.217,.29,.021],[.046,.043,.052],3);for(const l of[-1,1])m(e,[t+l*.045,.787,o+.371],[.048,.075,.012],[.7,.12,.057],5),m(e,[t+l*.045,.793,o+.38],[.023,.013,.012],[.04,.02,.01],0)}function Ta(e){_a(e),Ca(e),Na(e),Ea(e);for(let t=0;t<3;t++)Sa(e,.28+t*1.03,-2.35,t)}const he=[.218,.242,.257],je=[.371,.359,.352],Be=[.14,.138,.152],de=[.3,.287,.292];function zt(e,t,o,a,s,i){m(e,[t,o,a+i/2],[s,.15,.18],de,1),m(e,[t,o,a-i/2],[s,.15,.18],de,1);for(const n of[-1,1])m(e,[t+n*s/2,o,a],[.15,.14,i],de,1);for(const n of[-1,1])m(e,[t,o+.108,a+n*i/2],[s+.22,.055,.255],je,3),m(e,[t+n*s/2,o+.104,a],[.25,.056,i+.15],je,3)}function La(e,t,o,a,s=2.05){z(e,[[t,o,a],[t,o+s,a]],.027,X,3,7);const i=o+s-.18;z(e,[[t-.87,i,a],[t+.73,i+.08,a]],.019,he,3);for(let n=0;n<8;n++){const r=t-.67+n*.168,f=i+.013+n*.008,d=.46-n*.024;z(e,[[r,f,a-d],[r,f,a+d]],.01,he,3,5)}for(const n of[-.78,.78])z(e,[[t,o+.67,a],[t+n,o+.01,a+.34]],.008,Be,3,4);z(e,[[t+.028,i-.051,a],[t+.064,o+.95,a-.07],[t+.11,o+.23,a-.11],[t+.28,o+.02,a-.15]],.01,Be,3,5)}function Pt(e,t,o,a,s){m(e,[t,o+.058,a],[s+.13,.104,.82],Be,1),m(e,[t,o+.426,a],[s,.691,.72],he,3),m(e,[t,o+.802,a],[s+.065,.072,.78],je,3),m(e,[t-.095*s,o+.445,a+.373],[s*.66,.444,.037],Be,3);for(let i=0;i<7;i++)m(e,[t-.095*s,o+.268+i*.058,a+.403],[s*.6,.022,.048],he,3);m(e,[t+s*.366,o+.407,a+.374],[s*.2,.531,.031],de,3)}function _t(e,t,o,a,s){z(e,[[t,o,a],[t,o+s*.72,a],[t,o+s*.96,a+s*.06],[t,o+s*1.05,a+s*.19],[t,o+s*1.05,a+s*.34]],.097*s,he,3,11),z(e,[[t,o+s*1.05,a+s*.329],[t,o+s*1.05,a+s*.359]],.114*s,je,3,11),m(e,[t,o+.04,a],[s*.33,.074,s*.32],Be,3)}function Wa(e,t){for(const[o,a,s]of[[-3.59,1.82,!1],[-.18,1.9,!0],[3.49,1.52,!1]])t(e,o,8.05,-1.942,a,1.58,s);for(const o of[-3.59,-.18,3.49])for(let a=0;a<7;a++){const s=o===3.49?1.42:1.67;o===-.18&&a>3||m(e,[o,8.71-a*.145,-1.825],[s,.038,.029],[.22,.21,.228],3)}m(e,[.04,9.64,-1.94],[11.33,.081,.2],de,1),m(e,[.04,9.76,-1.934],[11.35,.121,.25],[.286,.277,.285],1);for(let o=0;o<29;o++)m(e,[-5.35+o*.387,9.69,-1.861],[.114,.176,.133],de,1);zt(e,.04,10.09,-4.08,11.28,4.25),m(e,[1.96,10.645,-4.26],[2.2,1.23,1.81],[.24,.224,.243],1),m(e,[1.95,11.293,-4.26],[2.35,.076,1.92],[.237,.229,.241],3),m(e,[1.83,10.6,-3.344],[.67,1.07,.07],[.148,.161,.173],3),m(e,[1.83,10.67,-3.287],[.44,.49,.032],[.103,.115,.123],3);for(let o=0;o<7;o++)m(e,[1.83,10.45+o*.067,-3.265],[.42,.019,.022],he,3);La(e,-2.77,10.09,-3.02),Pt(e,-.57,10.08,-2.66,1.45),_t(e,-3.9,10.07,-3.69,.91);for(let o=0;o<2;o++){const a=4.89+o*.2;z(e,[[a,6.5,-1.8],[a,9.83,-1.8],[a,10.24,-1.84],[a,10.3,-2.13],[a,10.12,-2.27]],.029,he,3,7)}for(let o=0;o<3;o++)m(e,[4.99,7.17+o*1.03,-1.79],[.34,.055,.083],je,3);m(e,[12.15,8.07,-2.614],[11.1,3.05,.085],[.288,.23,.243],17);for(const[o,a]of[[7.76,1.15],[10.17,1.4],[12.6,1.41],[15.13,1.44],[17,.94]])t(e,o,8.3,-2.555,a,1.52,o===12.6);for(const o of[6.75,9.11,11.37,13.87,16.21,17.5])m(e,[o,8.81,-2.549],[.145,4.64,.14],[.318,.269,.279],1);m(e,[12.14,10.95,-2.583],[11.11,.165,.22],de,1),zt(e,12.14,11.475,-5.04,11.12,4.9),Pt(e,8.22,11.46,-3.26,1.77),Pt(e,12.09,11.46,-4.83,2.07),_t(e,7.32,11.47,-4.94,1.43),zt(e,-10.65,8.63,-4.77,8.55,5.51),_t(e,-7.56,8.59,-3.66,1.22);for(const o of[-13.55,-11.46,-9.68,-7.74])t(e,o,7.11,-2.04,1.15,1.26)}const Aa=[.56,.48,.5],Et=[.34,.344,.354],U=[.153,.143,.174],St=[.052,.055,.085],Kt=[.294,.204,.167];function it(e,t,o,a,s,i=-1.94,n=Aa,r=1){m(e,[(t+o)*.5,(a+s)*.5,i],[o-t,s-a,.28],n,r)}function pe(e,t,o,a,s,i,n,r=4){e.face([[t-s/2,o-i/2,a],[t+s/2,o-i/2,a],[t+s/2,o+i/2,a],[t-s/2,o+i/2,a]],n,r,1,[[0,0],[1,0],[1,1],[0,1]],[0,0,1])}function lo(e,t,o,a,s,i){m(e,[t,o,a],[s+.09,i+.09,.091],Et,3),m(e,[t,o,a+.035],[s,i,.082],St,0);const n=Math.ceil(i/.087);for(let r=1;r<n;r++)m(e,[t,o-i*.5+r*i/n,a+.081],[s-.041,.027,.04],[.225,.222,.236],3)}function lt(e,t,o,a,s,i,n=!1){m(e,[t,o,a-.02],[s+.13,i+.18,.19],Et,1),m(e,[t,o,a+.056],[s,i,.085],St,3),pe(e,t,o,a+.103,s-.069,i-.075,n?[.42,.28,.16]:[.15,.141,.191],n?14:4);for(const r of[-1,1])m(e,[t+r*s*.22,o,a+.12],[.036,i,.044],U,3);m(e,[t,o+i*.08,a+.123],[s,.047,.049],U,3),m(e,[t,o-.5*i-.07,a+.07],[s+.27,.1,.29],U,1)}function Ia(e){m(e,[-2.48,.22,-1.96],[1.51,.124,.77],Et,1),m(e,[-2.48,1.47,-2.317],[1.49,2.51,.08],St,0),m(e,[-2.53,1.4,-2.237],[1.15,2.32,.09],U,3),pe(e,-2.53,1.58,-2.179,.92,1.57,[.18,.104,.212],4),pe(e,-2.53,2.46,-2.175,.93,.15,[.264,.086,.254],15),m(e,[-2.53,.474,-2.165],[.92,.31,.028],[.208,.189,.199],3),m(e,[-2.083,1.31,-2.147],[.033,.46,.052],ht,3),m(e,[-3.225,1.5,-1.995],[.13,2.55,.59],U,1),m(e,[-1.721,1.5,-1.995],[.13,2.55,.59],U,1),m(e,[-2.473,2.78,-1.99],[1.67,.16,.61],U,1),pe(e,-2.49,1.74,-2.163,.345,.137,[.6,.28,.32],15),m(e,[-3.148,1.47,-1.762],[.088,.148,.047],X,3),m(e,[-3.148,1.475,-1.729],[.022,.035,.012],[.76,.26,.084],6)}function Ra(e){for(const[t,o]of[[-5.58,-3.29],[-1.66,-.56],[3.58,5.68]])it(e,t,o,.15,3.46);it(e,-.56,3.58,.16,.52),it(e,-.56,3.58,2.3,3.46),it(e,-3.29,-1.66,2.74,3.46),m(e,[1.51,1.57,-3.91],[4.25,2.8,.13],[.173,.114,.163],0),m(e,[1.5,.189,-2.86],[4.2,.06,2.09],[.182,.134,.179],3);for(const t of[-.55,3.591])m(e,[t,1.49,-2.91],[.09,2.57,2.26],[.239,.154,.188],0);m(e,[1.51,2.46,-2.84],[4.13,.18,2.28],[.113,.09,.119],0),m(e,[1.52,.519,-1.78],[4.28,.085,.37],[.283,.25,.259],3),m(e,[1.52,.57,-1.788],[4.2,.046,.135],U,3);for(const t of[-.525,.786,1.837,3.54])m(e,[t,1.434,-1.806],[.043,1.74,.082],U,3),m(e,[t-.014,1.435,-1.754],[.009,1.73,.021],[.492,.386,.416],3);m(e,[1.5,2.124,-1.788],[4.11,.053,.074],U,3);for(const[t,o]of[[.125,1.25],[1.32,.97],[2.674,1.57]])pe(e,t,2.221,-1.816,o,.147,[.252,.144,.234],4);for(let t=0;t<27;t++)m(e,[-.49+t*.152,.326,-1.792],[.144,.306,.039],t%2?[.276,.214,.235]:[.302,.236,.252],1);m(e,[1.51,3.464,-1.958],[11.33,.128,.41],[.368,.323,.346],1),m(e,[.05,3.566,-1.986],[11.35,.086,.429],[.483,.409,.398],3),Ia(e),z(e,[[-5.05,7.9,-1.92],[-5.05,3.79,-1.92],[-4.98,3.53,-1.696],[-4.98,.44,-1.682],[-5.03,.248,-1.551]],.062,[.225,.201,.223],3,10);for(const t of[.57,1.42,2.4,3.07,4.98,6.47])m(e,[-5.02,t,t>3.5?-1.921:-1.65],[.173,.05,.089],ht,3);z(e,[[-4.64,3.38,-1.731],[-4.62,1.15,-1.732],[-4.61,.98,-1.723],[-3.41,.96,-1.722]],.015,Kt),lo(e,4.71,2.15,-1.79,1.025,.493);for(let t=0;t<2;t++)m(e,[4.33+t*.445,1.05,-1.732],[.31,.43,.12],t?X:[.199,.239,.214],3),z(e,[[4.32+t*.46,.85,-1.726],[4.32+t*.46,.47,-1.716],[4.24+t*.46,.34,-1.703]],.016,Kt);pe(e,3.91,1.62,-1.785,.39,.64,[.51,.32,.147],15),pe(e,4.25,1.67,-1.785,.23,.38,[.39,.47,.44],15)}function ja(e){m(e,[.04,6.83,-4.08],[11.23,6.48,4.24],[.266,.233,.281],1);for(const[o,a,s,i]of[[-3.61,1.65,1.25,!1],[.23,1.84,1.36,!1],[3.9,1.56,1.3,!0]])lt(e,o,5.32,-1.942,a,s,i);for(const o of[-4.95,-1.74,2.05,5.03])m(e,[o,6.81,-1.932],[.067,6.33,.072],[.186,.174,.213],1);m(e,[.03,6.37,-1.933],[11.25,.101,.25],[.36,.304,.322],1),lo(e,-4.03,3.979,-1.903,.77,.39),m(e,[-10.65,4.29,-4.77],[8.54,8.6,5.52],[.154,.156,.191],1),m(e,[12.14,5.73,-5.04],[11.1,11.45,4.89],[.184,.18,.217],1),m(e,[-6.02,4.26,-6.33],[.86,8.52,.28],[.105,.108,.138],1),m(e,[6.14,3.83,-5.35],[.933,7.64,.39],[.096,.102,.129],1);for(const o of[-13.57,-11.74,-9.65,-7.74])lt(e,o,4.38,-2.04,1.02,1.4);for(const o of[8.16,10.24,12.6,14.95,17.09])lt(e,o,4.82,-2.67,1.24,1.5);for(const[o,a,s]of[[-8.79,2.64,-1.99],[8.85,3.03,-2.57],[13.07,2.16,-2.57]]){m(e,[o,1.53,s],[a,2.7,.16],[.15,.154,.174],3);for(let i=0;i<26;i++)m(e,[o,.24+i*.098,s+.1],[a,.036,.036],[.249,.239,.261],3)}const t=[[-9,5.66,-2],[-5.031,5.04,-1.82],[.02,5.6,-1.86],[4.92,5.17,-1.84],[9.2,6.33,-2.55]];for(let o=0;o<t.length-1;o++){const a=t[o],s=t[o+1],i=[];for(let n=0;n<=12;n++){const r=n/12;i.push(a.map((f,d)=>f+(s[d]-f)*r-(d===1?.34*Math.sin(Math.PI*r):0)))}z(e,i,.018,[.077,.078,.101],3)}}function Ba(e){ja(e),Ra(e),Wa(e,lt)}const Da=`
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
}`,Fa=`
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
}`;function Va(){const e=new Ie;Ba(e),Ta(e);const t={value:new Float32Array([0,1,0,0])},o={value:new Float32Array([1,0,0,0])},a=e.geometry(),s=new I(a,oe({vertex:Da,fragment:Fa,uniforms:{skies:t,power:o},cull:"none"}));return s.name="Midnight Replay coin arcade and its street",{root:s,update(i){t.value[0]=i.time||0,t.value[1]=i.rain||0,t.value[2]=i.cover||0,t.value[3]=i.bolt||0,o.value[0]=i.neon??1},dispose(){a.dispose()}}}const po=`
float strikeHash(vec2 p){p=fract(p*vec2(.1031,.1197));p+=dot(p,p.yx+21.31);return fract(p.x*p.y);}
float wireSegment(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;float h=clamp(dot(p-a,d)/max(.00001,dot(d,d)),0.,1.);return length(p-(a+h*d));
}
vec2 leaderNode(float k,float id){
 float y=3.8+k*.85;
 float sway=1.05*sin(y*.26+1.32+id*.55)+.60*sin(y*.61-.41+id*.76);
 float stepX=.93*(strikeHash(vec2(k+4.3,id+1.7))-.50);
 return vec2(sway+stepX,y);
}
float branchWalk(vec2 p,float anchor,float reach,float drop,float side,float tag,float id){
 vec2 start=leaderNode(anchor,id);
 float qy=(start.y-p.y)/drop*8.;
 if(qy< -1.8||qy>9.8)return 99.;
 float idx=clamp(floor(qy),0.,7.);
 float d=99.;
 for(int i=0;i<3;i++){
  float j=clamp(idx+float(i)-1.,0.,7.);
  vec2 a=vec2(0.),b=vec2(0.);
  for(int endId=0;endId<2;endId++){
   float n=j+float(endId),u=n*.125;
   // The first branch vertex is exactly its junction on the channel.
   float width=reach*u+.46*sin(u*6.7)*(1.-u)+.57*sin(3.14159*u)*(strikeHash(vec2(n+tag,id+tag))-.5);
   float y= -drop*u;
   vec2 v=start+vec2(side*width,y);
   if(endId==0)a=v;else b=v;
  }
  d=min(d,wireSegment(p,a,b));
 }
 return d;
}
float boltLight(vec2 p,float strikeId){
 if(p.y<3.2||p.y>35.1||abs(p.x)>9.)return 0.;
 float k=clamp(floor((p.y-3.8)/.85),0.,35.);
 float mainWire=99.;
 for(int i=0;i<3;i++){
  float j=clamp(k+float(i)-1.,0.,35.);
  mainWire=min(mainWire,wireSegment(p,leaderNode(j,strikeId),leaderNode(j+1.,strikeId)));
 }
 float handed=step(.50,strikeHash(vec2(strikeId,3.77)))*2.-1.;
 float a=branchWalk(p,31.,4.61,5.63,handed,6.19,strikeId);
 float b=branchWalk(p,25.,3.91,7.08,-handed,12.6,strikeId);
 float c=branchWalk(p,20.,3.15,5.21,handed,5.78,strikeId);
 float branch=min(a,min(b+.017,c+.026));
 return exp(-mainWire*16.)+.15*exp(-mainWire*3.9)+.78*exp(-branch*20.)+.083*exp(-branch*5.);
}
`;function Ua(){const t=new Uint8Array(262144),o=mt(692052),a=[4,9,22,53].map(i=>({size:i,field:Float32Array.from({length:i*i},()=>o())}));function s({size:i,field:n},r,f){const d=r*i/256,p=f*i/256,l=Math.floor(d),c=Math.floor(p),h=d-l,x=p-c,y=h*h*(3-2*h),b=x*x*(3-2*x),w=(M,q)=>n[q%i*i+M%i];return(w(l,c)*(1-y)+w(l+1,c)*y)*(1-b)+(w(l,c+1)*(1-y)+w(l+1,c+1)*y)*b}for(let i=0;i<256;i++)for(let n=0;n<256;n++){const[r,f,d,p]=a.map(c=>s(c,n,i)),l=(i*256+n)*4;t[l]=Math.round(255*(.39*r+.36*f+.17*d+.08*p)),t[l+1]=Math.round(255*(.48*d+.33*p+.19*o())),t[l+2]=Math.round(255*(.3*f+.42*d+.28*p)),t[l+3]=Math.round(255*o())}return new Jt({width:256,height:256,data:t,wrap:"repeat",filter:"linear",mipmap:!0,anisotropy:4})}function Ga(){const e=[],t=[];function o(i,n,r,f,d){for(const p of[i,n,r,i,r,f])e.push(...p),t.push(d)}const a=[[-45,.16],[.354,.16],[.41,.149],[.441,.12],[.45,.033],[.482,.012],[.622,-.017],[.71,-.016],[.91,0],[120,0]],s=[1,2,2,3,3,4,4,4,0];for(let i=1;i<a.length;i++){const[n,r]=a[i-1],[f,d]=a[i];o([-120,r,n],[-120,d,f],[120,d,f],[120,r,n],s[i-1])}return new De({attributes:{position:{size:3,data:e},facies:{size:1,data:t}}})}const Oa=`
in vec3 position;in float facies;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
out vec3 W;out float kind;
void main(){vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;kind=facies;gl_Position=projectionMatrix*viewMatrix*p;}
`,Ha=`
in vec3 W;in float kind;uniform sampler2D asphalt;
uniform vec4 skyWater,streetLight;uniform vec3 squall,cameraPosition;uniform float strike;out vec4 pixel;
float rnd(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float between(float lo,float hi,float x,float feather){
 return smoothstep(lo-feather,lo+feather,x)*(1.-smoothstep(hi-feather,hi+feather,x));
}
float ellipse(vec2 q,vec2 radii){vec2 d=q/radii;return dot(d,d);}
float softBox(vec2 p,vec2 halfSize,float width){
 vec2 d=abs(p)-halfSize;return 1.-smoothstep(-width,width,max(d.x,d.y));
}
float sdLine(vec2 p,vec2 a,vec2 b){
 vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));
}
vec3 ripple(vec2 p,float t,float offset){
 vec2 cell=floor(p),f=fract(p);
 float h=rnd(cell+offset),h2=rnd(cell+vec2(12.7,42.3)+offset);
 vec2 r=f-(vec2(h,h2)*.43+.285);
 float age=fract(t*(.85+.28*h2)+h*22.5+offset),s=length(r);
 float alive=smoothstep(.018,.09,age)*(1.-smoothstep(.43,.94,age));
 float front=s-.32*age;
 float ring=exp(-front*front/(.000055+.00019*age));
 float inner=exp(-pow((front+.028)/.012,2.));
 return vec3(r/(s+.001)*(ring-.53*inner),ring)*alive;
}
float spot(vec3 r,vec3 to,float spread){vec3 d=r-normalize(to);return exp(-dot(d,d)*spread);}
${po}
void main(){
 vec2 q=W.xz;float time=skyWater.x,rain=skyWater.y,sleet=skyWater.z,snow=skyWater.w;
 float cover=streetLight.x,neon=streetLight.y,lamps=streetLight.z,flash=streetLight.w;
 vec4 ground=texture(asphalt,q*.087),pebbles=texture(asphalt,q*.61),sand=texture(asphalt,q*2.06);
 float coarse=ground.r,grain=pebbles.g,chip=sand.a;
 float walk=between(.75,1.25,kind,.1),kerb=between(1.6,3.4,kind,.12);
 float gutter=exp(-24.*abs(q.y-.64));
 vec2 insideCar=q-vec2(.65,1.68);float under=exp(-.92*pow(ellipse(insideCar,vec2(2.39,.96)),2.));
 float depression=coarse*.74+.17*ground.b+.09*grain;
 // Gutter water seeps along the crown of the road and fills irregular
 // depressions. Outside those connected pools very little light is reflected.
 float poolOne=exp(-.53*ellipse(q-vec2(-2.62,2.96),vec2(1.77,1.03)));
 float poolTwo=exp(-.64*ellipse(q-vec2(.25,5.36),vec2(1.88,.68)));
 float poolThree=exp(-.54*ellipse(q-vec2(2.59,1.15),vec2(2.18,.36)));
 float sump=.91*poolOne+.57*poolTwo+.52*poolThree+.42*gutter;
 float groove=depression+.16*ground.b+.047*sin(3.6*q.y+.9*sin(2.31*q.x))+.58*sump;
 float basins=smoothstep(.699,.800,groove);
 // Two low aggregate ridges interrupt the broad roadside depression.
 // Their narrow exposed crowns separate the reflected bands of the sign.
 float rill=q.y+.106*q.x+.086*sin(2.37*q.x+.37)+.063*(pebbles.b-.5);
 float ridgeA=(1.-smoothstep(.012,.105,abs(rill-2.20)))*(.58+.42*ground.b);
 float seamB=rill+.112*sin(2.97*q.x+1.4)+.041*sin(8.3*q.x);
 float ridgeB=(1.-smoothstep(.022,.128,abs(seamB-2.78)))*(.75+.23*grain);
 float ridges=max(ridgeA,ridgeB);
 float shoreBreak=ridges*smoothstep(.23,.68,poolOne);
 basins*=1.-.94*shoreBreak;
 float waterEdge=(1.-smoothstep(.009,.027,abs(groove-.749)))*step(.55,q.y);
 float wet=clamp(.045+.88*basins+.23*gutter+.09*sleet,0.,1.);
 float violet=exp(-.082*ellipse(q-vec2(-1.11,-1.3),vec2(1.18,1.0)));
 float amber=exp(-.112*ellipse(q-vec2(3.65,-.20),vec2(1.38,1.30)));
 vec3 shade=mix(vec3(.0064,.0084,.015),vec3(.034,.038,.050),.48*coarse+.52*grain);
 shade*=.79+.37*grain+.12*(chip-.5);
 vec3 concrete=vec3(.036,.033,.048)*(.69+.49*coarse+.14*chip);
 float slab=min(abs(fract((q.x+.38)/1.61+.5)-.5)*1.61,abs(fract((q.y+.15)/1.23+.5)-.5)*1.23);
 concrete*=.63+.37*smoothstep(.004,.029,slab);
 shade=mix(shade,concrete,walk);
 float edging=step(1.4,kind)*step(kind,3.4);
 vec3 kerbStone=mix(vec3(.040,.039,.046),vec3(.066,.064,.072),ground.g);
 float worn=smoothstep(.45,.71,ground.b*.61+sand.b*.39+max(0.,.10-W.y)*.9);
 vec3 lip=mix(kerbStone,vec3(.050,.047,.056),worn);
 shade=mix(shade,lip,edging);
 vec2 crackUV=q-vec2(-1.98,3.45);float a=abs(crackUV.y-.22*crackUV.x-.036*sin(q.x*8.)-.019*sin(q.x*17.));
 float crack=(1.-smoothstep(.005,.026,a))*between(-1.7,1.84,crackUV.x,.22);
 float drain=softBox((q-vec2(-2.38,.665))/vec2(1.,.86),vec2(.37,.12),.012);
 float grate=between(.17,.74,fract((q.x+2.38)*13.5),.09)*between(-.081,.081,q.y-.665,.008);
 shade*=1.-.41*crack;shade=mix(shade,mix(vec3(.07,.077,.083),vec3(.008,.011,.017),grate),drain);
 float disc=length((q-vec2(3.76,3.24))*vec2(1.,1.009));
 float lid=1.-smoothstep(.293,.303,disc);
 float chequer=step(.71,fract((q.x+q.y)*18.5))*step(.45,fract((q.x-q.y)*16.5));
 shade=mix(shade,vec3(.044,.05,.061)*(.7+.30*chequer+.26*chip),lid);
 shade+=vec3(.036,.032,.026)*(1.-smoothstep(.004,.017,abs(disc-.315)));
 // Orange lamps illuminate the grain, but water in the low parts carries
 // the inverted and wind-broken images of the neon tubes and front windows.
 shade+=vec3(.035,.0035,.025)*neon*violet+vec3(.026,.015,.006)*amber;
 shade+=waterEdge*vec3(.006,.007,.010)*(.40+.60*grain);
 float nearWheel=min(abs(q.x+.72),abs(q.x-2.02));
 float wheelZ=min(abs(q.y-.91),abs(q.y-2.45));
 float tyreContact=exp(-ellipse(vec2(nearWheel,wheelZ),vec2(.23,.17)));
 shade*=(1.-.73*under)*(1.-.62*tyreContact);
 float exposed=1.-.90*under;
 float impacts=clamp(rain+.64*sleet,0.,1.)*exposed;
 vec3 ring=ripple(q*3.8,time*1.81,13.52)+.68*ripple(q.yx*5.24+4.7,time*2.20,44.13);
 vec2 broad=(texture(asphalt,q*vec2(.31,.61)+time*vec2(.015,-.049)).gb-.5)*2.;
 vec2 shortwaves=(texture(asphalt,q*vec2(1.06,1.93)-time*vec2(.071,.067)).gb-.5)*2.;
 vec2 rough=(broad*.084+shortwaves*.041)*(1.+.47*rain+.39*squall.y)+ring.xy*.035*impacts;
 rough+=(pebbles.gb-.5)*(.18-.16*wet);
 vec3 N=normalize(vec3(rough.x,1.,rough.y));
 vec3 V=normalize(cameraPosition-W),R=reflect(-V,N);
 float yUp=max(.075,R.y);
 vec2 pink=W.xz+R.xz*(2.86-W.y)/yUp-vec2(-1.11,-1.45);
 float glow=exp(-.50*ellipse(pink,vec2(.92,1.13)))+.24*exp(-.25*ellipse(pink,vec2(1.26,1.8)));
 float glint=exp(-.88*ellipse(pink,vec2(.235,.64)));
 vec2 towardSign=normalize(vec2(-1.11,-1.45)-cameraPosition.xz);
 vec2 flatImage=W.xz-V.xz*(2.86-W.y)/max(.075,V.y)-vec2(-1.11,-1.45);
 float crossImage=abs(dot(flatImage,vec2(towardSign.y,-towardSign.x)));
 float core=.09+.91*exp(-1.68*crossImage*crossImage);
 // The coin sign hangs flat on the pier: two rings of tube round four
 // letters. Rays are traced to its plane, so the image keeps the sign's
 // height and parallax as the viewer moves along the street.
 float signT=(-1.66-W.z)/min(-.04,R.z);
 vec3 signHit=W+R*max(0.,signT);
 vec2 coin=signHit.xy-vec2(-1.11,2.86);
 float radius=length(coin);
 float insideSign=1.-smoothstep(.47,.53,radius);
 float border=exp(-pow((radius-.44)/.032,2.))+.55*exp(-pow((radius-.365)/.026,2.));
 float bar=1.-smoothstep(.05,.38,abs(fract((coin.x+.30)*6.45)-.51));
 float letters=softBox(coin,vec2(.30,.10),.03)*max(bar,.53*exp(-abs(coin.y)*24.));
 float tubing=(.73*border+letters)*insideSign*step(.001,signT);
 // Trace the shallow ray down to the games-room glazing. The bars and gaps
 // break the mirrored marquee into separate islands across rough surfaces.
 float wallT=(-1.8-W.z)/min(-.04,R.z);vec3 wall=W+R*max(0.,wallT);
 float frontage=softBox(wall.xy-vec2(1.25,1.61),vec2(1.72,.58),.19);
 float mullions=.34+.66*smoothstep(.019,.16,abs(fract((wall.x+.15)*1.02+.5)-.5));
 float panels=frontage*mullions;
 float sign=exp(-pow((wall.y-2.23)/.20,2.))*between(-.35,2.76,wall.x,.19);
 vec3 reflections=neon*core*(vec3(.277,.004,.141)*glow+vec3(1.82,.104,.85)*glint+vec3(1.28,.092,.60)*tubing);
 reflections*=1.-.42*shoreBreak;
 reflections+=neon*panels*mix(vec3(.056,.012,.092),vec3(.012,.067,.086),.5+.5*sin(4.3*wall.x));
 reflections+=neon*sign*vec3(.096,.027,.072);
 vec2 onAmber=W.xz+R.xz*(5.-W.y)/yUp-vec2(3.65,-.20);
 reflections+=vec3(.14,.072,.031)*exp(-.74*ellipse(onAmber,vec2(.40,.80)))+vec3(.044,.020,.009)*exp(-.33*ellipse(onAmber,vec2(.85,1.1)));
 // Upward rays striking the coupe also carry its dark silhouette and
 // paired lamps. Two broad stations form the flank and the roof.
 vec2 onBody=W.xz+R.xz*(.63-W.y)/yUp-vec2(.65,1.68);
 float mirrorCar=softBox(onBody,vec2(2.16,.77),.18);
 vec2 onCab=W.xz+R.xz*(1.09-W.y)/yUp-vec2(.86,1.68);
 float mirrorCab=softBox(onCab,vec2(1.18,.69),.18);
 float mirror=max(mirrorCar,mirrorCab)*step(.55,q.y);
 reflections*=1.-.90*mirror;
 reflections+=vec3(.007,.011,.019)*mirror;
 // In moving water the rim dissolves into a few cool slivers of light
 // adjacent to the tread. No complete second wheel survives in the puddle.
 float treadGlint=exp(-ellipse(vec2(nearWheel,wheelZ),vec2(.27,.31)))*smoothstep(.47,.68,grain+.19*shortwaves.y);
 reflections*=1.-.51*tyreContact;
 reflections+=vec3(.023,.033,.046)*treadGlint*(1.-.76*mirror);
 float head=spot(R,vec3(-1.61,.54,1.095)-W,138.)+spot(R,vec3(-1.61,.54,2.265)-W,138.);
 float fan=exp(-pow((q.y-1.12)/(.19+.12*max(0.,-1.52-q.x)),2.))+exp(-pow((q.y-2.24)/(.19+.12*max(0.,-1.52-q.x)),2.));
 float beam=fan*exp(-.46*abs(q.x+1.85))*(1.-smoothstep(-1.85,-1.45,q.x));
 reflections+=lamps*vec3(.72,.52,.30)*(head+.22*beam);
 float glisten=(.094+1.24*wet)*(.53+.53*ground.b+.15*grain);
 glisten=mix(glisten,.18+.27*wet,walk);
 reflections*=glisten*(1.-.73*under);
 shade+=reflections*(1.-.48*edging);
 
 vec3 ringColour=mix(vec3(.048,.056,.078),vec3(.24,.055,.165),violet*neon);
 shade+=ringColour*max(0.,ring.z)*impacts*(.20+.78*wet);
 shade+=vec3(.08,.08,.105)*pow(max(0.,grain*.6+chip*.4-.50)*2.,3.)*(.18+.70*wet);
 // Small ice beads collect along the crown of the gutter, leaving the
 // polished tracks and patches of pooled liquid open between them.
 float lanes=min(abs(q.y-.91),abs(q.y-2.45));
 float tyre=exp(-pow(lanes/.14,2.))*(.52+.48*smoothstep(-5.,.12,q.x));
 float swept=walk*(1.-smoothstep(.21,.86,abs(q.x+2.35)))*between(-1.78,.28,q.y,.20);
 float grainIce=smoothstep(.66,.85,pebbles.g*.48+chip*.52);
 float slush=sleet*clamp(.06+.33*gutter+.21*grainIce+.27*ground.b,.02,.79);
 shade=mix(shade,vec3(.155,.18,.23)*(.69+.43*chip)+vec3(.052,.012,.037)*neon*violet,slush*(1.-.72*tyre)*(1.-under));
 float drift=clamp(cover*(1.18+.29*gutter+.20*walk)-.30-.58*tyre-.52*swept+.81*(ground.r-.5)+.41*(pebbles.g-.5)+.19*(chip-.5),0.,1.);
 drift=smoothstep(.007,.49,drift)*(1.-.96*under);
 vec3 powder=vec3(.192,.222,.297)*(.66+.29*ground.b+.18*chip);
 powder+=vec3(.32,.048,.193)*neon*violet+vec3(.23,.127,.043)*amber;
 powder*=1.-.22*tyre;
 shade=mix(shade,powder,drift);
 if(flash>.0005){
  vec3 thunderRay=reflect(-V,normalize(vec3(rough.x*.040,1.,rough.y*.040)));
  float cloudPlane=max(0.,(-24.-W.z)/min(-.05,thunderRay.z));
  vec3 reflectedSky=W+thunderRay*cloudPlane;
  float filament=boltLight(vec2(reflectedSky.x-20.,reflectedSky.y),strike);
  shade+=flash*(vec3(.082,.119,.26)*(.64+.33*wet)*(1.-.70*under)+vec3(1.08,1.4,2.10)*filament*(.05+.95*wet)*(1.-drift)*(1.-.90*mirror));
 }
 pixel=vec4(max(shade,vec3(.001)),1.);
}
`,Xa=`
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
`,Ya=`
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
`,$a=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0];function rt(e,t,o,a){const s=[],i=[];for(let f=0;f<e;f++){s.push(o(),o(),o(),o());const d=(o()-.49)*24,p=-2.18+12.5*o();i.push(d,p,o(),t)}const n=new De({instances:e,attributes:{position:{size:3,data:$a},seed:{size:4,data:new Float32Array(s),instanced:!0},scatter:{size:4,data:new Float32Array(i),instanced:!0}}}),r=new I(n,a);return r.cull=!1,r.order=34+t,r}function Ka(e){const t=mt(8252153),o=oe({vertex:Xa,fragment:Ya,uniforms:e,cull:"none",blend:"alpha",depthWrite:!1}),a=[rt(5800,0,t,o),rt(2600,1,t,o),rt(3100,2,t,o),rt(2200,3,t,o)],s=["Rain curtains","Falling sleet pellets","Windborne snow crystals","Rebounding drops and grains"];return a.forEach((i,n)=>{i.name=s[n]}),{nodes:a,update(i){const n=i.view!=="cabinet";a[0].visible=n&&i.rain+.43*i.sleet>.007,a[1].visible=n&&i.sleet>.007,a[2].visible=n&&i.snow>.007,a[3].visible=n&&i.rain+i.sleet>.007},dispose(){a.forEach(i=>i.geometry.dispose())}}}function Za(){const e=new I,t=Ua(),o=Ga(),a={value:[0,.75,0,0]},s={value:[0,1,0,0]},i={value:[.4,0,.8]},n={value:0},r={skyWater:a,streetLight:s,squall:i},f=new I(o,oe({vertex:Oa,fragment:Ha,uniforms:{...r,strike:n,asphalt:{value:t}},cull:"none"}));f.name="Drainage hollows, wet asphalt and chipped red kerbstone";const d=Ka(r);return e.add(f,...d.nodes),{root:e,update(p){a.value=[p.time,p.rain,p.sleet,p.snow],s.value=[p.cover,p.neon,p.lights,p.bolt],i.value=[p.wind,p.storm,p.intensity],n.value=p.strikes??0,d.update(p)},dispose(){o.dispose(),d.dispose(),t.dispose()}}}const Ja={A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]};function Qa(){const e=new Uint8Array(10240);return["NIGHT RUN","INSERT COIN","FINISH","GATE"].forEach((t,o)=>{const a=Math.floor((80-t.length*6+1)/2);for(let s=0;s<t.length;s++)for(let i=0;i<7;i++)for(let n=0;n<5;n++){const r=(Ja[t[s]]?.[6-i]??0)&16>>n,f=((o*8+i)*80+a+s*6+n)*4;r&&e.fill(255,f,f+4)}}),new Jt({width:80,height:32,data:e,filter:"nearest"})}const en=`
in vec3 position;in vec2 uv;out vec2 crt;uniform mat4 viewMatrix,projectionMatrix;
void main(){crt=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`,tn=`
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
}`;function on(){const e=[0,0,1,0,1,1,0,1],t=.006,o=new De({attributes:{position:{size:3,data:[1.051,1.276,-2.191+t,1.569,1.276,-2.191+t,1.569,1.661,-2.341+t,1.051,1.661,-2.341+t]},uv:{size:2,data:e}},index:new Uint16Array([0,1,2,0,2,3])}),a=Qa(),s={tType:{value:a},uDrive:{value:[0,0,0,0]},uRace:{value:[0,0,0,0]},uSign:{value:[0,0,0,0]}},i=new I(o,oe({vertex:en,fragment:tn,uniforms:s,cull:"none"}));return i.name="Playable Night Run CRT",{root:i,update(n){const r=n.game==="attract",f=n.time*.4;s.uDrive.value=[n.time,r?.73*Math.sin(f*1.2):n.player,r?f%1:n.progress,r?fe[Math.floor(f)%8]:fe[Math.min(7,n.gate)]],s.uRace.value=[r?0:n.game==="running"?1:2,n.hits,n.gate,n.best],s.uSign.value=[n.result,0,0,0]},dispose(){o.dispose(),a.dispose()}}}const an=`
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
}`,nn=`
in vec2 uv;in float energy,flake;in vec3 tint;out vec4 ink;
void main(){float g=exp(-2.8*uv.x*uv.x-1.23*uv.y*uv.y);
 g*=mix(.51+.49*uv.y,1.,flake);float a=energy*g;if(a<.01)discard;ink=vec4(tint,a);}
`;function sn(){const e=mt(7905),t=Array.from({length:460},()=>[e(),e(),e(),e()]).flat(),o=new De({instances:460,attributes:{position:{size:3,data:[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]},seed:{size:4,data:t,instanced:!0}}}),a={weather:{value:[0,1,0,0]},breeze:{value:[0,0,0]}},s=new I(o,oe({vertex:an,fragment:nn,uniforms:a,blend:"add",depthWrite:!1,cull:"none"}));return s.name="Backlit drops under the sodium lamp",s.cull=!1,s.order=41,{root:s,update(i){s.visible=i.view!=="cabinet"&&i.intensity>.007,a.weather.value=[i.time,i.rain,i.sleet,i.snow],a.breeze.value=[i.wind,0,0]},dispose(){o.dispose()}}}const rn="in vec3 position;out vec2 plane;void main(){plane=position.xy;gl_Position=vec4(plane,.99999,1.);}",cn=`
in vec2 plane;uniform vec3 east,up,forward,skyEye;uniform vec2 lens;uniform vec4 climate;out vec4 ink;
float hash(vec2 q){vec3 p=fract(vec3(q.xyx)*vec3(.103,.119,.127));p+=dot(p,p.yzx+19.11);return fract((p.x+p.y)*p.z);}
float noise(vec2 q){vec2 b=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);}
float mass(vec2 p){return .53*noise(p)+.26*noise(p*2.05+vec2(6.,4.))+.14*noise(p*4.06-6.)+.07*noise(p*8.51+7.);}
${po}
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
}`,ln="in vec3 position,paint,normal;out vec3 pigment;out vec3 n;uniform mat4 viewMatrix,projectionMatrix;void main(){pigment=paint;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",dn="in vec3 pigment,n;uniform vec4 climate;out vec4 ink;void main(){ink=vec4(pigment*(.65+.55*max(n.y,0.))+.12*climate.z*vec3(.55,.63,.9),1.);}";function pn(){const e=new Ie,t=mt(7383);for(let o=0;o<18;o++){const a=o*4.73-32,s=2.1+2.6*t(),i=6+13*t()+(o===12?6:0),n=-31-t()*9;m(e,[a,i*.5,n],[s,i,3.2],o%2?[.022,.026,.043]:[.032,.03,.055]),m(e,[a+.2,i+.3,n],[s*.64,.69,1.8],[.029,.034,.052]),o%3===0&&m(e,[a+.6,i+1.6,n],[.047,2.7,.05],[.024,.025,.039]);for(let r=0;r<Math.floor(i/.85);r++)for(let f=0;f<Math.floor(s/.53);f++)t()>.88&&m(e,[a-s/2+.32+f*.52,1+r*.77,n+1.608],[.26,.21,.022],t()>.55?[.19,.113,.071]:[.096,.126,.151])}return e.geometry()}function fn(){const e={climate:{value:[0,0,0,0]},east:{value:[1,0,0]},up:{value:[0,1,0]},forward:{value:[0,0,-1]},skyEye:{value:[0,0,0]},lens:{value:[1,.3]}},t=new De({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}}),o=pn(),a=new I(t,oe({vertex:rn,fragment:cn,uniforms:e,cull:"none",depthTest:!1,depthWrite:!1}));a.cull=!1,a.order=-300;const s=new I(o,oe({vertex:ln,fragment:dn,uniforms:{climate:e.climate},cull:"none"})),i=new I;return i.add(a,s),i.name="Clouds above the Los Angeles rooftops",{root:i,update(n,r,f){const d=r.world;e.east.value=[d[0],d[1],d[2]],e.up.value=[d[4],d[5],d[6]],e.forward.value=[-d[8],-d[9],-d[10]],e.skyEye.value=r.position,e.lens.value=[f,Math.tan(r.fov*Math.PI/360)],e.climate.value=[n.time,n.storm,n.bolt,n.strikes]},dispose(){t.dispose(),o.dispose()}}}const hn={fov:21,near:.045,far:160,position:[-7.5,6.8,13.8],lookAt:[0,1.25,-.2]},Zt={street:[.44,.27,19.4,24,.8,1.3,.25],coupe:[-.78,.285,10.12,22.6,.4,.66,1.61],skyline:[-.47,-.235,19,48.6,1,5.37,-.4],cabinet:[-.018,.283,1.53,29.4,1.31,1.48,-2.255]};function un(){const e=`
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
 }`,t={value:[720,560]};return oa(e,{stage:"screen",uniforms:{uGrid:t},update(o){const a=Math.min(590,Math.max(360,o.height/o.pixelRatio*.85));t.value=[Math.round(a*o.width/o.height),a]}})}function mn(){return{data:aa([20,32,20],(o,a,s)=>{const i=1-a,n=.055+.47*Math.pow(i,.8),r=((o-.5)**2+(s-.5)**2)/(n*n),f=Math.min(1,Math.max(0,(a-.08)/.71));return Math.exp(-4.5*r)*f*f*(3-2*f)*Math.min(1,(1-a)*28)*(.73+.12*Math.sin(13*o+17*a-5*s)+.12*Math.cos(9*s-5*a))*(.55+a*.45)}),beams:[{id:0,name:"Streetlight in precipitation"},{id:1,name:"Near coupe headlight"},{id:2,name:"Far coupe headlight"}],density:2.9,steps:25,sunSteps:0,settings(o={}){const a=(o.rain||0)+.8*(o.sleet||0)+.6*(o.snow||0),s=[{position:[3.65,.06,-.2],rotation:[-.045,0,0],offset:[-1.34,0,-1.34],scale:[2.68,4.93,2.68],color:[1.8,.89,.36],opacity:.13+.5*a}];for(const i of[1.095,2.265])s.push({position:[-1.61,.54,i],rotation:[0,0,-1.5],offset:[-.44,-3.6,-.44],scale:[.88,3.6,.88],color:[1.34,1.07,.69],opacity:o.lights*(.08+.21*a)||0});return s}}}function vn(){const e=new I,t=ka(),o=Va(),a=Za(),s=on(),i=fn(),n=sn(),r=ao();t.root.position=[.65,.011,1.68],e.add(i.root,a.root,o.root,t.root,s.root,n.root);let f,d,p,l=0;return{root:e,camera:hn,volume:mn(),lighting:{background:"#0f101c",sky:"#8d80ae",ground:"#2d2638",sun:"#b6c8d5",position:[-5,8,3],ambient:.55,intensity:.95},lens:{passes:[un()],threshold:.89,knee:.45,bloom:.19,exposure:.99,levels:4,samples:1,vignette:.065,grain:0},update(c,h,x,y){if(c=c?.mode?c:r,t.update(c),o.update(c),s.update(c),n.update(c),!y){a.update(c);return}const b=c.view,w=Zt[b]||Zt.street;b!==f&&(d=p,f=b,l=c.time);const M=d&&!c.soft&&!c.paused?Math.min(1,(c.time-l)/.8):1,q=M*M*(3-2*M);p=M<1?w.map((vt,Ue)=>d[Ue]+(vt-d[Ue])*q):w;const[E,B,Me,ae,ue,ne,j]=p,D=c.soft||b==="cabinet"?0:.068*Math.sin(c.time*.105)-.021*Math.cos(c.time*.137),Fe=E+(b==="cabinet"?.19:1)*c.orbit+D,Ve=Math.max(1,(b==="cabinet"?.83:b==="coupe"?1.1:1.17)/Math.max(.28,x)),me=Me*(b==="skyline"?Math.min(1.23,Ve):Ve)*Math.exp((.5-c.zoom)*(b==="cabinet"?.31:.72)),_=Math.max(.95,ne+me*Math.sin(B));y.perspective(ae,x,.045,160),y.place([ue+Math.sin(Fe)*me*Math.cos(B),_,j+Math.cos(Fe)*me*Math.cos(B)],[ue,ne,j]),a.update(c,y),i.update(c,y,x)},dispose(){t.dispose(),o.dispose(),a.dispose(),s.dispose(),i.dispose(),n.dispose()}}}function Cn({children:e}={}){return Vo(()=>{const t="clarity.midnight-replay.night-run.v1";function o(){try{return oo(JSON.parse(localStorage.getItem(t)))}catch{return 0}}const a=fa(),s=new URLSearchParams(location.search).has("gpu"),i=matchMedia("(prefers-reduced-motion: reduce)"),n=Qe(ao(o(),i.matches)),r=Qe(!Dt.peek()),f=Qe(!1),d=Qe("");let p,l,c,h;const x=ge(()=>ct.find(u=>u.id===n.get().mode).label),y=ge(()=>n.get().game==="running"),b=ge(()=>n.get().game==="finished"),w=ge(()=>n.get().lane===-1?"Left":n.get().lane===1?"Right":"Centre"),M=ge(()=>fe[Math.min(n.get().gate,7)]===-1?"Left":fe[Math.min(n.get().gate,7)]===1?"Right":"Centre");function q(u){d.set(u),clearTimeout(h),h=setTimeout(()=>{d.set("")},1800)}function E(){document.querySelector('dialog[aria-label="Field notes"]').showModal()}function B(){Qo("midnight-replay")&&q("Photograph saved")}function Me(){Yo(!r.get()),r.set(!Dt.peek()),r.get()&&a.wake(),a.update(n.get(),!r.get())}function ae(){r.get()&&a.wake(),_("coin"),a.update(n.get(),!r.get())}function ue(u){const k=document.hidden||!!document.querySelector("dialog[open]");if(!k){const T=n.get(),N=sa(T,u);if(n.set(N),T.game==="running"&&N.game==="finished"){const R=Math.max(o(),N.best);n.set({...N,best:R});try{localStorage.setItem(t,JSON.stringify(R))}catch{}}}a.update(n.get(),k||!r.get())}function ne(u){u.key===t&&n.set({...n.get(),best:Math.max(n.get().best,o())})}function j(u){n.set({...n.get(),soft:u.matches})}function D(u){u.button!==0||!u.isPrimary||(u.currentTarget.setPointerCapture(u.pointerId),u.currentTarget.focus({preventScroll:!0}),c={id:u.pointerId,x:u.clientX,orbit:n.get().orbit,moved:!1},r.get()&&a.wake())}function Fe(u){if(c?.id!==u.pointerId)return;const k=u.clientX-c.x;Math.abs(k)>5&&(c.moved=!0),c.moved&&_("orbit",c.orbit-k/u.currentTarget.clientWidth*1.75)}function Ve(u){if(c?.id===u.pointerId){if(!c.moved&&y.get()&&n.get().view==="cabinet"){const k=u.currentTarget.getBoundingClientRect();_("lane",u.clientX<k.left+k.width/2?-1:1)}c=null}}function me(u){if(u.ctrlKey||u.metaKey||u.altKey||u.target.closest("input,select,textarea")||document.querySelector("dialog[open]"))return;if(u.key==="Escape"){f.set(!1);return}const k=u.key.toLowerCase();if(k==="arrowleft"||k==="arrowright"){if(u.target.closest("button,a")&&!y.get())return;u.preventDefault();const T=k==="arrowright"?1:-1;y.get()&&!u.repeat?_("lane",T):y.get()||_("orbit",n.get().orbit+.058*T);return}u.repeat||(["1","2","3","4"].includes(k)&&_("weather",ct[Number(k)-1].id),k==="l"&&_("light"),k==="p"&&_("pause"),k==="c"&&ae(),k==="t"&&_("strike"))}function _(u,k){n.set(na(n.get(),u,k))}const vt=Zo({series:"Night studies",sound:r,toggleSound:Me,notes:E}),Ue=Ko({builder:vn,picture:n,clock:ge(()=>n.get().time),label:"A coupe parked outside a neon arcade at night in changing weather",failureMessage:"Enable graphics acceleration and reload to open the street."}),F=document.createElement("div");F.className="study-input",F.setAttribute("role","group"),F.setAttribute("aria-label","Street camera. Drag to look around. Scroll or pinch to zoom. Tap either side to steer during a cabinet run."),F.setAttribute("tabindex","0"),F.addEventListener("pointerdown",u=>{D(u)}),F.addEventListener("pointermove",u=>{Fe(u)}),F.addEventListener("pointerup",u=>{Ve(u)}),F.addEventListener("pointercancel",u=>{c=null}),F.addEventListener("lostpointercapture",u=>{c=null});const fo=document.createElement("i"),ho=V(()=>n.get().paused?"Paused":x.get()),Ge=document.createElement("span");Ge.className="study-status",Ge.appendChild(fo),Ge.appendChild(ho);const Tt=document.createElement("span");C(()=>bt(Tt,n.get().paused?"play-mark":"pause-mark"));const qe=document.createElement("button");qe.className="study-icon",C(()=>{L(qe,"aria-label",n.get().paused?"Resume motion":"Pause motion")}),qe.addEventListener("click",u=>{_("pause")}),qe.appendChild(Tt);const Lt=document.createElement("span");Lt.className="frame-mark";const ze=document.createElement("button");ze.className="study-icon",C(()=>{L(ze,"aria-label",f.get()?"Show controls":"Focus view")}),ze.addEventListener("click",u=>{f.set(!f.get())}),ze.appendChild(Lt);const Oe=document.createElement("div");Oe.className="view-tools",Oe.appendChild(qe),Oe.appendChild(ze);const He=document.createElement("div");He.className="study-topline",He.appendChild(Ge),He.appendChild(Oe);const uo=Ft(()=>to,null,(u,k)=>{const T=V(()=>u.get().label),N=document.createElement("button");return C(()=>{L(N,"aria-pressed",n.get().view===u.get().id?"true":"false")}),N.addEventListener("click",R=>{_("view",u.get().id)}),N.appendChild(T),xe(N)}),Pe=document.createElement("div");Pe.className="study-views",Pe.setAttribute("role","group"),Pe.setAttribute("aria-label","Camera views"),Pe.appendChild(uo);const mo=et(()=>!!d.get(),()=>{const u=V(()=>d.get()),k=document.createElement("div");return k.setAttribute("role","status"),k.className="study-toast",k.appendChild(u),xe(k)}),Y=document.createElement("section");Y.className="study-stage",Y.setAttribute("aria-label","Live arcade street"),Y.appendChild(Ue),Y.appendChild(F),Y.appendChild(He),Y.appendChild(Pe),Y.appendChild(mo);const vo=document.createTextNode("Midnight "),go=document.createTextNode("Replay"),Wt=document.createElement("em");Wt.appendChild(go);const gt=document.createElement("h1");gt.appendChild(vo),gt.appendChild(Wt);const xo=document.createTextNode("Coin-op street "),yo=document.createTextNode("/"),At=document.createElement("span");At.appendChild(yo);const wo=document.createTextNode(" 2 a.m."),Xe=document.createElement("p");Xe.appendChild(xo),Xe.appendChild(At),Xe.appendChild(wo);const Ye=document.createElement("div");Ye.className="arc-title",Ye.appendChild(gt),Ye.appendChild(Xe);const bo=document.createTextNode("Weather"),It=document.createElement("h2");It.appendChild(bo);const ko=Ft(()=>ct,null,(u,k)=>{const T=document.createElement("i");T.setAttribute("aria-hidden","true"),C(()=>bt(T,"wx "+u.get().id));const N=V(()=>u.get().label),R=document.createElement("button");return C(()=>{L(R,"aria-pressed",n.get().mode===u.get().id?"true":"false")}),R.addEventListener("click",ie=>{_("weather",u.get().id)}),R.appendChild(T),R.appendChild(N),xe(R)}),xt=document.createElement("div");xt.className="forecast",xt.appendChild(ko);const Mo=document.createTextNode("Intensity"),Rt=document.createElement("span");Rt.appendChild(Mo);const se=document.createElement("input");se.setAttribute("aria-label","Precipitation intensity"),se.setAttribute("type","range"),se.setAttribute("min","0"),se.setAttribute("max","100"),C(()=>{Uo(se,"value",Math.round(n.get().intensity*100))}),se.addEventListener("input",u=>{_("intensity",Number(u.target.value)/100)});const qo=V(()=>Math.round(n.get().intensity*100)),zo=document.createTextNode("%"),yt=document.createElement("output");yt.appendChild(qo),yt.appendChild(zo);const _e=document.createElement("label");_e.className="arc-range",_e.appendChild(Rt),_e.appendChild(se),_e.appendChild(yt);const Po=et(()=>n.get().mode==="storm",()=>{const u=document.createTextNode("Trigger lightning"),k=document.createElement("button");return k.className="arc-strike",C(()=>{n.get().since<3.4||n.get().paused?k.setAttribute("disabled",""):k.removeAttribute("disabled")}),k.addEventListener("click",T=>{_("strike")}),k.appendChild(u),xe(k)}),ve=document.createElement("section");ve.className="arc-weather",ve.appendChild(It),ve.appendChild(xt),ve.appendChild(_e),ve.appendChild(Po);const _o=document.createTextNode("Lights"),jt=document.createElement("h2");jt.appendChild(_o);const Co=document.createElement("i"),No=document.createTextNode("Headlights"),Ce=document.createElement("button");C(()=>{L(Ce,"aria-pressed",n.get().lights?"true":"false")}),Ce.addEventListener("click",u=>{_("light")}),Ce.appendChild(Co),Ce.appendChild(No);const Eo=document.createElement("i"),So=document.createTextNode("Arcade neon"),Ne=document.createElement("button");C(()=>{L(Ne,"aria-pressed",n.get().neon?"true":"false")}),Ne.addEventListener("click",u=>{_("neon")}),Ne.appendChild(Eo),Ne.appendChild(So);const $e=document.createElement("div");$e.className="lamp-keys",$e.appendChild(Ce),$e.appendChild(Ne);const Ke=document.createElement("section");Ke.className="arc-lights",Ke.appendChild(jt),Ke.appendChild($e);const To=document.createTextNode("Night Run"),Bt=document.createElement("h2");Bt.appendChild(To);const Lo=document.createTextNode("Best "),Wo=V(()=>n.get().best),Ao=document.createTextNode(" / 8"),Ze=document.createElement("span");Ze.appendChild(Lo),Ze.appendChild(Wo),Ze.appendChild(Ao);const Je=document.createElement("div");Je.className="cab-heading",Je.appendChild(Bt),Je.appendChild(Ze);const Io=et(()=>!y.get(),()=>{const u=V(()=>b.get()?"Run complete · "+n.get().hits+" of 8 gates.":"Play the racing cabinet in the window."),k=document.createElement("p");k.appendChild(u);const T=V(()=>b.get()?"Play again":"Insert coin"),N=document.createTextNode(" "),R=document.createTextNode("↗"),ie=document.createElement("span");ie.setAttribute("aria-hidden","true"),ie.appendChild(R);const K=document.createElement("button");return K.className="insert",K.addEventListener("click",re=>{ae()}),K.appendChild(T),K.appendChild(N),K.appendChild(ie),xe(k,K)}),Ro=et(()=>y.get(),()=>{const u=V(()=>"Gate "+(n.get().gate+1)+" / 8 · Aim "+M.get().toLowerCase()),k=document.createElement("p");k.className="gate-readout",k.appendChild(u);const T=document.createTextNode("←"),N=document.createElement("button");N.setAttribute("aria-label","Steer left"),C(()=>{n.get().lane===-1?N.setAttribute("disabled",""):N.removeAttribute("disabled")}),N.addEventListener("click",Fo=>{_("lane",-1)}),N.appendChild(T);const R=V(()=>w.get()),ie=document.createElement("span");ie.appendChild(R);const K=document.createTextNode("→"),re=document.createElement("button");re.setAttribute("aria-label","Steer right"),C(()=>{n.get().lane===1?re.setAttribute("disabled",""):re.removeAttribute("disabled")}),re.addEventListener("click",Fo=>{_("lane",1)}),re.appendChild(K);const Te=document.createElement("div");return Te.className="lane-keys",Te.appendChild(N),Te.appendChild(ie),Te.appendChild(re),xe(k,Te)}),Ee=document.createElement("section");Ee.className="arc-game",Ee.appendChild(Je),Ee.appendChild(Io),Ee.appendChild(Ro);const jo=document.createTextNode("Save still "),Bo=document.createTextNode("↓"),wt=document.createElement("span");wt.setAttribute("aria-hidden","true"),wt.appendChild(Bo);const Se=document.createElement("button");Se.className="arc-photo",Se.addEventListener("click",u=>{B()}),Se.appendChild(jo),Se.appendChild(wt);const $=document.createElement("aside");$.className="arc-console",$.setAttribute("aria-label","Street controls"),$.appendChild(Ye),$.appendChild(ve),$.appendChild(Ke),$.appendChild(Ee),$.appendChild(Se);const Do=Jo({title:"Midnight Replay",text:"Weather moves across one street in a continuous shot. Rain breaks the neon reflection, sleet throws ice off the road, and snow collects on the coupe and the pavement. The window cabinet plays Night Run. Steer the car through eight gates to set a local high score.",keys:"1–4 change the weather. L switches the coupe’s headlights, T calls lightning during a thunderstorm, and P pauses. Drag to turn the camera and scroll or pinch to zoom. C inserts a coin. The arrow keys steer during Night Run.",author:"Eddie Lee · Heavy rain in LA",source:"https://x.com/eddietree/status/2127925348516176049",sibling:"/demos/SeaBath.html",siblingName:"The Sea Bath",gpu:s}),S=document.createElement("article");return C(()=>bt(S,"study coinop"+(f.get()?" quiet-view":""))),C(()=>{L(S,"data-weather",n.get().mode)}),C(()=>{L(S,"data-view",n.get().view)}),C(()=>{L(S,"data-game",n.get().game)}),C(()=>{L(S,"data-gate",n.get().gate)}),C(()=>{L(S,"data-hits",n.get().hits)}),C(()=>{L(S,"data-best",n.get().best)}),C(()=>{L(S,"data-lightning",n.get().strikes)}),C(()=>{L(S,"data-cover",n.get().cover.toFixed(3))}),C(()=>{L(S,"data-time",n.get().time.toFixed(2))}),S.appendChild(vt),S.appendChild(Y),S.appendChild($),S.appendChild(Do),Go(()=>{p=$o(ue),l=ea(document.querySelector(".study-input"),()=>n.get().zoom,u=>_("zoom",u),()=>{c=null}),window.addEventListener("keydown",me),window.addEventListener("storage",ne),i.addEventListener("change",j)}),Oo(()=>{p?.(),l?.(),a.dispose(),clearTimeout(h),window.removeEventListener("keydown",me),window.removeEventListener("storage",ne),i.removeEventListener("change",j)}),S.__clarity_ai__={component:"Experience",readable:{s:()=>{const u=Vt(n.get());return tt({type:"read",component:"Experience",field:"s",value:u}),u}},snapshot:()=>{const u={s:Vt(n.get())};return tt({type:"snapshot",component:"Experience",value:u}),u},read(u){if(Object.prototype.hasOwnProperty.call(this.readable,u))return this.readable[u]();Xo("Experience",u,"read")},actionable:{act:(...u)=>(tt({type:"act",component:"Experience",action:"act",args:u}),Ho(()=>_(...u)))},act(u,...k){if(Object.prototype.hasOwnProperty.call(this.actionable,u))return this.actionable[u](...k);throw tt({type:"unknown_action",component:"Experience",action:u}),new Error("[Clarity AI] Unknown action '"+u+"' on Experience. Declared: act")},params:{act:["id","v"]},batch(u){return u(this)},forbidden:[]},S},"Experience")}export{Cn as Experience,Cn as default};
