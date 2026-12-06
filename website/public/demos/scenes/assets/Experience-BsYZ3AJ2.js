import{a as Z}from"./Scene-DoSXU_Wf.js";import{S as _}from"./Studio-Wil_NUVS.js";import{a as M,r as D,n as W}from"./audio-C4-km5kM.js";import{s as $}from"./exhibits-CBQ6lAdf.js";import"./Screen-3J90HBNo.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";const b=22050,q=new Map,h=W;function z(e){const a=new Float32Array(Math.round(e*b)),t=new Map;function r(n,o,c,s=1){let i=t.get(o);i||(i=D(c,b),t.set(o,i));const l=Math.round(n*b);for(let f=0;f<i.length;f++)a[(l+f)%a.length]+=i[f]*s}return{pcm:a,add:r}}function y(e,a){return{layers:[{freq:e,wave:"triangle",time:a,attack:.004,release:a*.91,filter:[Math.min(4100,e*7),Math.max(180,e*1.3)],volume:.43},{freq:e*2.005,time:a*.55,attack:.002,release:a*.52,volume:.15},{freq:e*3.01,time:a*.3,attack:.001,release:a*.289,volume:.074}]}}function j(e){return{layers:[{freq:e,time:1.15,attack:.008,release:1.04,volume:.34,vibrato:[.025,3.1]},{freq:e*2.001,time:.52,attack:.003,release:.49,volume:.13},{freq:e*4.02,time:.19,attack:.002,release:.18,volume:.055}]}}function J(){const e=.5769230769230769,a=z(e*32),t=[["D2","A2",["F3","A3","C4","E4"]],["G2","D3",["F3","B3","D4","A4"]],["C2","G2",["E3","G3","B3","D4"]],["A1","E2",["G3","Bb3","C#4","E4"]],["D2","A2",["F3","A3","C4","E4"]],["Db2","Ab2",["F3","Ab3","B3","Eb4"]],["C2","G2",["E3","G3","A3","D4"]],["A1","E2",["G3","C#4","E4","Bb4"]]],r=[[[.67,"A4"],[1.67,"C5"],[2,"E5"]],[[.67,"D5"],[2.67,"B4"]],[[0,"G4"],[1.67,"E4"],[3,"G4"]],[[1.67,"Bb4"],[2.67,"C#5"]],[[0,"D5"],[1.67,"F5"],[3,"E5"]],[[.67,"Eb5"],[2,"Ab4"]],[[0,"G4"],[1.67,"D5"]],[[.67,"B4"],[2.67,"C#5"],[3.67,"A4"]]];return t.forEach(([n,o,c],s)=>{const i=s*e*4;for(let l=0;l<4;l++){const f=h([n,o,n,o][l]);a.add(i+l*e,"b"+f,y(f,.46),l%2?.91:1.22);const d={wave:"noise",seed:23+l*31,time:l%2?.17:.07,attack:.012,release:l%2?.15:.052,highpass:2500,filter:6200,volume:l%2?.125:.095};a.add(i+(l+.025)*e,"h"+l,d),l%2&&a.add(i+(l+.66)*e,"ride",{wave:"noise",seed:79,time:.075,attack:.002,release:.071,highpass:4300,volume:.053})}for(const l of c){const f=h(l);a.add(i+.67*e,"k"+f,j(f),.56),s%2===0&&a.add(i+2.73*e,"k"+f,j(f),.39)}for(const[l,f]of r[s]){const d=h(f),E={layers:[{wave:"triangle",freq:d,time:.36,attack:.046,release:.13,filter:2050,vibrato:[.1,4.8],volume:.34},{freq:d*2,time:.34,attack:.043,release:.12,volume:.075},{wave:"noise",seed:44,time:.065,attack:.009,release:.05,filter:2100,volume:.028}]};a.add(i+l*e,"r"+f,E)}}),a.pcm}function K(){const e=.47619047619047616,a=z(e*7*4);return[["D4","Eb4","F#4","G4","A4","G4","F#4"],["Eb4",null,"D4","A3","D4","F#4","G4"],["A4","Bb4","A4","G4","F#4","Eb4","D4"],["G4",null,"F#4","Eb4","D4",null,"A3"]].forEach((r,n)=>r.forEach((o,c)=>{const s=(n*7+c)*e;if(o){const i=h(o),l=c===0||c===2||c===4?1:.76;a.add(s,"p"+o,y(i,.64),l),a.add(s+.012,"p2"+o,y(i*1.0036,.52),.63*l),a.add(s+.15,"p"+o,y(i,.64),.115),c===4&&a.add(s+e*.58,"p2"+o,y(i*1.0036,.52),.5)}(c===0||c===4)&&a.add(s,"drone",y(h("D3"),.93),.78),(c===0||c===2||c===4)&&a.add(s,"drum",{layers:[{freq:[119,63],time:.2,attack:.004,release:.18,volume:.31},{wave:"noise",filter:[1450,360],time:.085,attack:.001,release:.08,volume:.21,seed:238}]},c===0?1:.68)})),a.pcm}function X(){const a=z(16.4);return[["F2","C3","G3","A3"],["Eb2","Bb2","F3","G3"],["Bb1","F2","C3","D3"],["C2","G2","D3","A3"]].forEach((r,n)=>{for(const[o,c]of r.entries()){const s=h(c),i=4.1*1.46,l={layers:[{freq:s,time:i,attack:1.1,release:2.2,volume:.24,vibrato:[.04,.54]},{wave:"triangle",freq:s*1.0045,time:i,attack:1.7,release:2.45,filter:[610,350],volume:.14},{freq:s*2.001,time:i,attack:1.4,release:2,volume:.031}]};a.add(n*4.1+.09*o,"a"+c,l)}for(const[o,c]of[n%2?"G5":"C5",n%2?"D5":"A4"].entries()){const s=h(c),i={layers:[{freq:s,time:1.7,attack:.015,release:1.65,volume:.19},{freq:s*2.71,time:.68,attack:.008,release:.65,volume:.041}]},l=n*4.1+(o?2.73:.91);a.add(l,"m"+c,i),a.add(l+.37,"m"+c,i,.31)}}),a.pcm}const B=[J,K,X];function ee(e){if(q.has(e))return q.get(e);const a=B[e]();let t=.01,r=0;for(const l of a)t=Math.max(t,Math.abs(l)),r+=l*l;const n=Math.min(.83/t,.15/Math.sqrt(r/a.length)),o=new Float32Array(a.length);let c=0,s=0;for(let l=0;l<a.length;l++)a[l]*=n,s+=.16*(a[l]-s),c+=.045*(s-c),o[l]=1.55*(s-.75*c);const i=[a,o].map((l,f)=>M.sound(l,{name:"FM "+e+" "+f,bus:"night-radio",sampleRate:b,gap:0}));return q.set(e,i),i}function ae(){if(!q.has("hiss")){const e=D({time:1.7,layers:[{wave:"noise",seed:517,time:1.7,attack:.035,release:.035,highpass:530,filter:5100,volume:.42},{wave:"noise",freq:164,time:1.7,seed:324,attack:.025,release:.025,filter:940,volume:.12}]},b);q.set("hiss",M.sound(e,{name:"FM static",bus:"night-radio",sampleRate:b,gap:0}))}return q.get("hiss")}function te(e){let a=!1,t=null,r=!1,n=-1,o=null,c=[],s=null,i=!0;function l(){o?.stop(.035),o=null;for(const u of c)u.stop(.045);c=[],n=-1}function f(u,p){Math.abs(u.volume-p)>2e-4&&(u.volume=p)}function d(u){return u.play({loop:!0,volume:0,offset:M.context.currentTime%u.duration,fadeIn:.06})}function E(u,p){s=u,i=p;const{on:P,index:R,signal:Y,volume:Q}=e(u);if(!P||p||!a||M.state!=="running"||r){o&&l();return}o||(o=d(ae()));const g=Math.max(0,Math.min(1,Y)),N=Math.max(0,Math.min(1,Q));if(R!==n){for(const V of c)V.stop(.055);c=[],n=R}g>.003&&R>=0&&R<B.length&&!c.length&&(c=ee(R).map(d)),c.length&&(f(c[0],N*g*g),f(c[1],N*g*(1-g)*1.45)),f(o,N*(.013+.88*(1-g)**1.7))}function O(u){!e(u).on||r||(localStorage.getItem("clarity-sound")===null&&$(!0),!a&&!t&&(t=M.unlock().then(p=>{r||(a=p==="running",s&&E(s,i))}).catch(()=>{}).finally(()=>{t=null})))}return{gesture:O,sync:E,dispose(){r=!0,l()}}}function H(e,a,t){const r=Math.min(t,2.15),n=Math.min(t*.44,.86);return[(e-.5)*r*.69/n,a-.445]}function C(e,a,t=1.6,r=!1){const[n,o]=H(e,a,t);return!r&&(n<-.02||n>.609||o<-.026||o>.198)?null:Math.max(0,Math.min(1,(n-.015)/.561))}function ne(e,a,t=1.6){const[r,n]=H(e,a,t);return Math.abs(r-.03)<.037&&Math.abs(n+.131)<.052}const re={0:["01110","10001","10011","10101","11001","10001","01110"],1:["00100","01100","00100","00100","00100","00100","01110"],2:["01110","10001","00001","00010","00100","01000","11111"],3:["11110","00001","00001","01110","00001","00001","11110"],4:["00010","00110","01010","10010","11111","00010","00010"],5:["11111","10000","10000","11110","00001","00001","11110"],6:["01110","10000","10000","11110","10001","10001","01110"],7:["11111","00001","00010","00100","01000","01000","01000"],8:["01110","10001","10001","01110","10001","10001","01110"],9:["01110","10001","10001","01111","00001","00001","01110"],A:["01110","10001","10001","11111","10001","10001","10001"],C:["01111","10000","10000","10000","10000","10000","01111"],E:["11111","10000","10000","11110","10000","10000","11111"],F:["11111","10000","10000","11110","10000","10000","10000"],G:["01111","10000","10000","10111","10001","10001","01111"],H:["10001","10001","10001","11111","10001","10001","10001"],I:["01110","00100","00100","00100","00100","00100","01110"],L:["10000","10000","10000","10000","10000","10000","11111"],M:["10001","11011","10101","10101","10001","10001","10001"],R:["11110","10001","10001","11110","10100","10010","10001"],S:["01111","10000","10000","01110","00001","00001","11110"],T:["11111","00100","00100","00100","00100","00100","00100"],Y:["10001","10001","01010","00100","00100","00100","00100"],N:["10001","11001","10101","10011","10001","10001","10001"],O:["01110","10001","10001","10001","10001","10001","01110"],P:["11110","10001","10001","11110","10000","10000","10000"],Q:["01110","10001","10001","10001","10101","10010","01101"],U:["10001","10001","10001","10001","10001","10001","01110"],V:["10001","10001","10001","10001","10001","01010","00100"],Z:["11111","00001","00010","00100","01000","10000","11111"]};function oe(e){const a=[];for(const n of e){for(let o=0;o<5;o++)a.push(re[n].reduce((c,s,i)=>c|(s[o]==="1"?1<<6-i:0),0));a.push(0)}const t=new Map;a.forEach((n,o)=>{n&&(t.has(n)||t.set(n,[]),t.get(n).push(o))});const r=[...t].map(([n,o])=>"if("+o.map(c=>"j=="+c).join("||")+") col="+n+";").join("");return"float word"+e+"(vec2 p,vec2 ctr,float cell){vec2 uv=(p-ctr)/cell+vec2("+((a.length-1)/2).toFixed(1)+",3.5);if(uv.x<0.||uv.x>="+String(a.length)+".||uv.y<0.||uv.y>=7.)return 0.;int j=int(uv.x),col=0;"+r+"return float((col>>int(uv.y)) & 1);}"}const ce=["88","92","96","100","104","108","CLARITY","FM","MHZ","QUAY","TELEGRAPH","MOON","VOLUME","TUNING"].map(oe).join(`
`),le=`
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution,uFx;uniform vec4 uA,uB,uC;uniform float uTime;
float hr(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float nr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hr(i),hr(i+vec2(1,0)),f.x),mix(hr(i+vec2(0,1)),hr(i+vec2(1)),f.x),f.y);}
float fr(vec2 p){return nr(p)*.55+nr(p*2.10+3.2)*.28+nr(p*4.19-8.7)*.17;}
float aaR(float d){float w=max(.00045,.65*fwidth(d));return 1.-smoothstep(-w,w,d);}
float edgeR(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(0.,max(d.x,d.y))-r;}
float boxR(vec2 p,vec2 h,float r){return aaR(edgeR(p,h,r));}
float wireR(vec2 p,vec2 a,vec2 b,float w){vec2 ab=b-a;return aaR(length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.))-w);}
float ringR(vec2 p,float r,float w){return aaR(abs(length(p)-r)-w);}
float periodR(float x,float span,float w){return aaR(abs(fract(x/span+.5)-.5)*span-w);}
${ce}
vec3 veneer(vec2 p){
 float bend=.008*sin(p.x*6.7)+.014*sin(p.x*13.+p.y*4.)+.035*exp(-length((p-vec2(-.42,.17))*vec2(3.,12.))*2.);
 float knot=fr(vec2(p.x*3.,(p.y+bend)*18.)),year=p.y+bend+.017*knot;
 float streak=nr(vec2(p.x*19.,year*274.)),grain=nr(vec2(p.x*51.,year*789.));
 float curl=sin(year*211.+5.*knot+2.7*nr(vec2(p.x*9.,year*59.)));
 return mix(vec3(.173,.081,.041),vec3(.530,.274,.125),clamp(.31*knot+.40*streak+.155*grain+.071*curl,0.,1.));
}
vec3 knob(vec3 dst,vec2 q,float rad,float setting){
 vec2 l=q/rad;float r=length(l),a=atan(l.y,l.x);
 float shadow=exp(-3.*max(0.,length(l-vec2(.086,-.131))-.88));dst*=1.-.62*shadow;
 float lathe=sin(r*rad*3010.);float fall=clamp(.69-.42*l.x+.60*l.y,0.,1.);
 vec3 brass=mix(vec3(.186,.119,.076),vec3(.757,.606,.407),fall);
 dst=mix(dst,brass*.67,aaR(r-1.11));dst=mix(dst,vec3(.115,.089,.071),aaR(r-1.025));
 vec3 bevel=brass*(.739+.25*cos(a*65.))+.068*lathe;dst=mix(dst,bevel,aaR(r-.966));
 vec3 spun=mix(vec3(.348,.224,.141),vec3(.738,.596,.415),.48+.30*cos(a+2.15)+.15*cos(3.*a-.3));
 spun+=.034*lathe+.018*(nr(q*456.)-.5);
 dst=mix(dst,brass*1.075,aaR(r-.820));dst=mix(dst,spun,aaR(r-.784));
 float dialAngle=mix(-2.42,2.42,setting);vec2 ray=vec2(sin(dialAngle),cos(dialAngle));
 dst=mix(dst,vec3(.114,.102,.089),wireR(l,ray*.50,ray*.76,.047));
 dst+=vec3(.11,.085,.046)*ringR(l,.62,.011);
 return dst;
}
vec3 room(vec2 p,float side){
 float n=fr(p*vec2(5.,6.));vec3 c=mix(vec3(.037,.047,.050),vec3(.116,.114,.109),n);
 float dusk=exp(-length((p-vec2(.48,.38))*vec2(1.5,2.1))*2.4);
 c+=vec3(.019,.067,.109)*dusk;
 float night=boxR(p-vec2(.47,.405),vec2(.485,.253),.005);
 float moon=exp(-dot((p-vec2(.68,.386))*vec2(2.7,3.5),(p-vec2(.68,.386))*vec2(2.7,3.5))*3.7);
 vec3 sky=mix(vec3(.079,.132,.157),vec3(.245,.352,.394),moon)*(.82+.36*fr(p*6.8));
 float hz=.225+.057*nr(vec2(floor(p.x*37.),51.));
 sky=mix(sky,vec3(.059,.115,.139),aaR(p.y-hz));
 float lamps=step(.964,hr(floor(p*vec2(97.,103.))))*aaR(p.y-hz);
 sky+=vec3(.559,.361,.120)*lamps;
 float glass=.05*nr(p*vec2(173.,16.));sky+=glass;
 c=mix(c,sky,night);
 c=mix(c,vec3(.045,.072,.077),night*max(periodR(p.x-.019,.327,.008),periodR(p.y-.228,.233,.009)));
 // Rain on glass; particles and light reflections have independent native toggles.
 float raindrop=nr(p*vec2(241.,42.)+vec2(0.,uTime*.06));
 c+=night*uFx.y*vec3(.051,.063,.059)*smoothstep(.71,.89,raindrop);
 float glow=exp(-dot((p-vec2(-.58,.30))*vec2(2.8,3.9),(p-vec2(-.58,.30))*vec2(2.8,3.9))*1.7);
 c+=vec3(.221,.105,.037)*glow;
 float shelf=aaR(p.y+.30);vec3 table=veneer(p*vec2(.76,1.96))*.69;
 table*=.81+.34*nr(p*vec2(3.,28.));return mix(c,table,shelf);
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y),display=min(aspect,2.15),halfWidth=min(aspect*.44,.86);
 vec2 p=(vUv-.5)*vec2(display,1.);
 vec2 q=vec2(p.x*.69/halfWidth,p.y+.055);
 float on=clamp(uA.w,0.,1.),frequency=clamp((uA.x-87.5)/20.5,0.,1.),signal=clamp(uB.y,0.,1.);
 vec3 c=room(p,display*.5);
 // Telescopic aerial with four real tube sections, pivot and adjustable angle.
 vec2 socket=vec2(.461,.258);float theta=radians(uA.y);
 vec2 aerial=vec2(sin(theta),cos(theta));
 vec2 end=socket+aerial*.270;
 for(int i=0;i<4;i++){
  float n=float(i);vec2 a=mix(socket,end,n/4.),b=mix(socket,end,(n+1.)/4.);
  float r=.0038-.00056*n;
  c=mix(c,vec3(.34,.348,.318),wireR(q,a,b,r));c=mix(c,vec3(.72,.700,.585),wireR(q,a+vec2(-.001,.0006),b+vec2(-.001,.0006),r*.32));
 }
 c=mix(c,vec3(.62,.61,.51),aaR(length(q-end)-.0056));
 // Subtle shadow of the case on the French-polished table.
 float baseShadow=exp(-pow(abs(q.x)/.749,8.)-pow((q.y+.294)/.074,2.));c*=1.-.69*baseShadow;
 for(int j=0;j<2;j++){float s=j==0?-1.:1.;
  c=mix(c,vec3(.135,.079,.046),boxR(q-vec2(s*.515,-.302),vec2(.062,.041),.014));
  c=mix(c,vec3(.301,.217,.130),boxR(q-vec2(s*.515,-.331),vec2(.063,.004),.001));}
 vec2 caseHalf=vec2(.69,.285);
 float shell=edgeR(q,caseHalf,.059);
 c*=1.-.49*(1.-smoothstep(.002,.035,edgeR(q-vec2(.011,-.015),caseHalf,.059)));
 float d=-shell;float roll=smoothstep(-.001,.016,d);
 vec3 wood=veneer(q);float shade=.87+.22*clamp(q.y/.5+.48,0.,1.)-.125*smoothstep(.03,.17,q.x);
 wood*=shade*(.47+.58*roll);
 wood+=vec3(.145,.091,.043)*exp(-abs(d-.008)*235.)+vec3(.069,.048,.032)*exp(-abs(q.y-.262)*220.);
 c=mix(c,wood,aaR(shell));
 float lip=abs(edgeR(q,caseHalf-vec2(.031,.027),.035));
 c=mix(c,vec3(.179,.113,.067),aaR(lip-.003));c+=vec3(.151,.104,.060)*exp(-lip*550.);
 c=mix(c,vec3(.358,.259,.153),boxR(q-vec2(.461,.280),vec2(.025,.009),.004));
 // Acoustic grille: an actual dark circular driver is visible through the woven screen.
 vec2 speaker=q-vec2(-.344,.003);float grille=edgeR(speaker,vec2(.265,.211),.021);
 float spRadius=length(speaker/vec2(.202,.170));
 c=mix(c,vec3(.164,.111,.067),aaR(grille-.008));
 c=mix(c,vec3(.65,.490,.267),aaR(grille-.004));
 float woof=.35+.62*smoothstep(.24,1.26,spRadius)+.14*exp(-abs(spRadius-.70)*11.);
 float l=sin((speaker.x+speaker.y*.17)*842.+.9*sin(speaker.y*399.));float weft=sin(speaker.y*982.);
 vec3 cloth=mix(vec3(.150,.131,.092),vec3(.606,.502,.324),.40+.30*l+.23*weft);
 cloth*=woof*(.78+.25*nr(speaker*79.));cloth+=vec3(.222,.153,.076)*pow(max(0.,l),4.)*step(.1,weft);
 c=mix(c,cloth,aaR(grille));c*=1.-.24*aaR(abs(grille+.004)-.003);
 for(int j=0;j<4;j++){
   float yy=-.151+float(j)*.093;float trim=boxR(speaker-vec2(0,yy),vec2(.260,.0032),.0027);
   c=mix(c,vec3(.44,.337,.196)*(.76+.39*smoothstep(yy-.003,yy+.003,speaker.y)),trim);
 }
 // Maker's badge mounted proud of the grille.
 vec2 mark=speaker-vec2(-.131,-.140);
 c=mix(c,vec3(.135,.161,.130),boxR(mark,vec2(.073,.019),.003));
 c+=vec3(.35,.274,.134)*aaR(abs(edgeR(mark,vec2(.072,.018),.002))-.0012);
 c=mix(c,vec3(.802,.646,.361),wordCLARITY(mark,vec2(0),.00285));
 vec2 dial=q-vec2(.294,.085);float de=edgeR(dial,vec2(.312,.110),.011);
 c=mix(c,vec3(.102,.079,.055),aaR(de-.009));
 vec3 surround=vec3(.491,.379,.234)*(.78+.23*clamp(dial.y/.13+.6,0.,1.));
 c=mix(c,surround,aaR(de-.005));c=mix(c,vec3(.145,.125,.089),aaR(de));
 if(de<-.006){
  float lamp=exp(-abs(dial.x+.30)*4.4)+.79*exp(-abs(dial.x-.30)*4.9);
  vec3 glass=mix(vec3(.179,.183,.139),vec3(.354,.313,.183),lamp*.35+on*.47);
  glass+=on*lamp*vec3(.105,.072,.019);glass*=.94+.086*nr(q*vec2(160.,93.));
  float baseline=.094,scalePos=(q.x-.015)/.561*20.5+87.5;
  float fine=periodR(scalePos,.25,.021)*step(.065,q.y)*step(q.y,.094);
  float major=periodR(scalePos,1.,.030)*step(.051,q.y)*step(q.y,.094);
  float lineMark=max(fine,major)*step(87.45,scalePos)*step(scalePos,108.04);
  lineMark=max(lineMark,boxR(q-vec2(.2955,.094),vec2(.2805,.0012),.0002));
  vec3 engraved=mix(vec3(.691,.670,.493),vec3(1.,.865,.526),on);
  glass=mix(glass,engraved,lineMark);
  float nums=word88(q,vec2(.0287,.125),.0026)+word92(q,vec2(.1382,.125),.0026)+word96(q,vec2(.2476,.125),.0026)+word100(q,vec2(.3571,.125),.0026)+word104(q,vec2(.4666,.125),.0026)+word108(q,vec2(.576,.125),.0026);
  float legend=wordFM(q,vec2(.031,.166),.0025)+wordMHZ(q,vec2(.554,.165),.0020);
  glass=mix(glass,engraved,clamp(nums+legend,0.,1.));
  float named=wordQUAY(q,vec2(.105,.025),.00189)+wordTELEGRAPH(q,vec2(.308,.025),.00189)+wordMOON(q,vec2(.483,.025),.00189);
  glass=mix(glass,mix(engraved,vec3(.928,.678,.386),.55),clamp(named,0.,1.));
  for(int i=0;i<3;i++){
   float fm=i==0?90.7:i==1?98.2:104.6;float xx=.015+.561*(fm-87.5)/20.5;
   float preset=uC[i];glass=mix(glass,vec3(.796,.430,.230),boxR(q-vec2(xx,.042),vec2(.0024,.005),.001));
   glass+=vec3(.573,.312,.112)*preset*exp(-length((q-vec2(xx,.008))*vec2(1.,2.))*280.);
  }
  float x=.015+.561*frequency;
  glass*=1.-.29*exp(-abs(q.x-x-.004)*190.);
  glass=mix(glass,vec3(.817,.223,.134)+on*vec3(.16,.08,.023),boxR(q-vec2(x,.086),vec2(.0020,.088),.001));
  glass=mix(glass,vec3(.818,.520,.242),boxR(q-vec2(x,.169),vec2(.010,.0060),.001));
  float glare=.033+.032*exp(-abs(q.x*.37+q.y-.195)*52.);
  glass+=vec3(.80,.91,.91)*glare*uFx.x;
  glass*=1.-.24*exp(-abs(de+.006)*145.);
  c=glass;
 }
 // Latching rocker switch with its mechanically changing position.
 vec2 toggle=q-vec2(.030,-.131);
 c=mix(c,vec3(.665,.512,.288),boxR(toggle,vec2(.023,.040),.005));
 c=mix(c,vec3(.061,.060,.050),boxR(toggle,vec2(.019,.036),.004));
 vec2 rocker=toggle-vec2(0,mix(-.007,.007,on));
 c=mix(c,mix(vec3(.178,.179,.148),vec3(.371,.362,.289),smoothstep(-.024,.025,rocker.y)),boxR(rocker,vec2(.015,.025),.003));
 c+=vec3(.14,.12,.08)*boxR(rocker-vec2(0,.017),vec2(.011,.001),.0004);
 vec2 eye=q-vec2(.152,-.122);float er=length(eye);
 c=mix(c,vec3(.486,.383,.241),aaR(er-.045));c=mix(c,vec3(.095,.119,.102),aaR(er-.039));
 float fan=atan(eye.x,eye.y);float wedge=smoothstep(.18,.47,abs(fan)-(1.-signal)*1.01);
 vec3 phosphor=mix(vec3(.065,.117,.090),vec3(.243,.821,.417)*(.48+.52*wedge),on);
 c=mix(c,phosphor*(.83+.19*exp(-abs(er-.027)*78.)),aaR(er-.031));c=mix(c,vec3(.127,.158,.118),aaR(er-.008));
 c+=vec3(.214,.257,.168)*exp(-length((eye-vec2(-.012,.017))*vec2(1.,2.))*188.);
 c=knob(c,q-vec2(.309,-.137),.055,clamp(uA.z,0.,1.));c=knob(c,q-vec2(.518,-.129),.071,frequency);
 float engrave=wordVOLUME(q,vec2(.309,-.223),.0019)+wordTUNING(q,vec2(.518,-.225),.0019);
 c=mix(c,vec3(.760,.591,.346),clamp(engrave,0.,1.));
 float v=dot(vUv-.5,vUv-.5);c*=1.-.26*v;ink=vec4(clamp(c,0.,1.),1.);
}`,m=[{name:"Quay Jazz",type:"Late-night jazz trio",frequency:907,angle:-28,hint:"90–92 MHz · aerial to the left"},{name:"Telegraph",type:"Strings in 7/8",frequency:982,angle:18,hint:"97–99 MHz · aerial a little to the right"},{name:"Moonlight",type:"Night ambience",frequency:1046,angle:51,hint:"104–106 MHz · aerial to the right"}],v=875,k=1080,w=k-v+1,ie=48,L=(e,a,t)=>Math.min(t,Math.max(a,e)),x=(e,a,t,r)=>Number.isFinite(e)?L(Math.round(e),a,t):r,se=e=>(e/10).toFixed(1);function U(){return{on:!1,frequency:903,antenna:-9,volume:64,found:[!1,!1,!1],memory:[null,null,null],scan:0,target:0,remainder:0,drag:!1}}function fe(e){let a=0;for(let t=1;t<m.length;t++)Math.abs(e-m[t].frequency)<Math.abs(e-m[a].frequency)&&(a=t);return a}function A(e){const a=fe(e.frequency),t=m[a],r=Math.exp(-.5*((e.frequency-t.frequency)/3.2)**2),n=.18+.82*Math.exp(-.5*((e.antenna-t.angle)/34)**2);return{on:e.on,index:a,signal:e.on?r*n:0,volume:e.volume/100}}function G(e){const{index:a,signal:t}=A(e);return e.on&&t>=.74&&Math.abs(e.frequency-m[a].frequency)<=1?a:-1}function S(e){const a=G(e);if(a<0||e.found[a])return e;const t=[...e.found];return t[a]=!0,{...e,found:t}}function ue(e){const a=U();if(!e||typeof e!="object")return a;const t=m.map((r,n)=>{const o=e.memory?.[n];return!Number.isInteger(o?.frequency)||Math.abs(o.frequency-r.frequency)>1||!Number.isFinite(o.antenna)?null:{frequency:o.frequency,antenna:x(o.antenna,-75,75,0)}});return{...a,frequency:x(e.frequency,v,k,a.frequency),antenna:x(e.antenna,-75,75,a.antenna),volume:x(e.volume,0,100,a.volume),found:m.map((r,n)=>!!t[n]||e.found?.[n]===!0),memory:t}}function me(e){return{frequency:e.frequency,antenna:e.antenna,volume:e.volume,found:e.found,memory:e.memory}}function T(e,a,t){return((a-e)*t+w)%w||w}function ve(e,a){const t=m.reduce((r,n)=>T(e.frequency,n.frequency,a)<T(e.frequency,r.frequency,a)?n:r).frequency;return{...e,scan:a,target:t,remainder:0,drag:!1}}function F(e,a){return S({...e,frequency:L(Math.round(a),v,k),scan:0,remainder:0})}function I(e,a,t){if(a==="power")return S({...e,on:!e.on,drag:!1,scan:0,remainder:0});if(a==="memory"&&Number.isInteger(t)&&e.memory[t]){const r=e.memory[t];return S({...e,on:!0,frequency:r.frequency,antenna:r.antenna,scan:0,remainder:0,drag:!1})}if(a==="volume"&&Number.isFinite(t))return{...e,volume:x(t,0,100,e.volume)};if(!e.on)return e;if(a==="frequency"&&Number.isFinite(t))return F(e,t*10);if(a==="antenna"&&Number.isFinite(t))return S({...e,antenna:x(t,-75,75,e.antenna)});if(a==="up"||a==="down")return F(e,e.frequency+(a==="up"?1:-1));if(a==="next"||a==="prev")return ve(e,a==="next"?1:-1);if(a==="halt")return{...e,scan:0,remainder:0};if(a==="store"){const r=G(e);if(r<0||e.scan)return e;const n=[...e.memory];return n[r]={frequency:e.frequency,antenna:e.antenna},{...e,memory:n}}return e}function de(e,a){if(!e.on||!e.scan||a<=0)return e;const t=e.remainder+a*ie,r=Math.floor(t);if(r>=T(e.frequency,e.target,e.scan))return F(e,e.target);const n=v+((e.frequency-v+e.scan*r)%w+w)%w;return{...e,frequency:n,remainder:t-r}}function pe(e,a){if(a.phase==="down"){if(ne(a.x,a.y,a.aspect))return I(e,"power");if(!e.on)return e;const n=C(a.x,a.y,a.aspect);return n===null||!Number.isFinite(n)?e:{...F(e,v+n*(k-v)),drag:!0}}if(!e.drag)return e;if(a.phase==="cancel")return{...e,drag:!1};const t=C(a.x,a.y,a.aspect,!0),r=Number.isFinite(t)?F(e,v+t*(k-v)):e;return a.phase==="up"?{...r,drag:!1}:r}function he(e){if(!e.on)return e.memory.some(Boolean)?"Switch the radio on or touch a stored station. The last frequency and aerial setting were kept.":"Switch the radio on. Turn the dial or start a search. The first station is between 90 and 92 MHz; lean the aerial to the left.";if(e.scan)return e.scan>0?"Searching up the band.":"Searching down the band.";const{index:a}=A(e),t=m[a],r=e.memory.filter(Boolean).length;if(G(e)>=0){if(r===3)return"All three stations are stored. "+t.name+" · "+t.type+".";if(e.memory[a]){const n=m.find((o,c)=>!e.memory[c]);return t.name+" is stored. The next station: "+n.hint+"."}return t.name+" · "+t.type+". A clear signal. You can store this setting."}return Math.abs(e.frequency-t.frequency)<=1?"A carrier. Turn the aerial "+(e.antenna<t.angle?"right":"left")+" to clear the signal.":Math.abs(e.frequency-t.frequency)<=5?"A station is near. Turn the dial "+(e.frequency<t.frequency?"up":"down")+", or fine-tune in steps of 0.1 MHz.":"Only static. Search for the next station. The nearest one: "+t.hint+"."}const ge={id:"radio-night",title:"Radio Night",type:"Late-night stations",theme:"night",accent:"#e6bc7c",intro:"Three stations are out there in the dark. Turn the dial, point the aerial and store the stations you find in the radio’s memory.",panel:"Receiver",sceneLabel:"A table radio with a lit FM dial, a volume knob and a power switch",initial:U,restore:ue,save:me,apply:I,tick:de,pointer:pe,status:he,controls:e=>[{key:"frequency",kind:"range",label:"FM frequency",value:e.frequency/10,min:87.5,max:108,step:.1,display:se(e.frequency)+" MHz",disabled:!e.on},{key:"antenna",kind:"range",label:"Aerial angle",value:e.antenna,min:-75,max:75,display:(e.antenna>0?"+":"")+e.antenna+"°",disabled:!e.on},{key:"volume",kind:"range",label:"Volume",value:e.volume,min:0,max:100,display:e.volume+"%"},{key:"memory",label:"Station memory",value:e.memory.findIndex(a=>e.on&&a?.frequency===e.frequency&&a.antenna===e.antenna),options:e.memory.map((a,t)=>({value:t,label:t+1+" · "+(a?m[t].name:"Empty"),disabled:!a}))}],actions(e){const a=[{key:"power",label:e.on?"Switch off":"Switch on",primary:!e.on}];if(!e.on)return a;a.push({key:"down",label:"−0.1 MHz",disabled:e.frequency===v},{key:"up",label:"+0.1 MHz",disabled:e.frequency===k}),e.scan?a.push({key:"halt",label:"Stop searching",primary:!0}):a.push({key:"prev",label:"Search down"},{key:"next",label:"Search up"});const t=G(e),r=e.memory[t],n=r&&r.frequency===e.frequency&&r.antenna===e.antenna;return a.push({key:"store",label:n?"Stored":"Store this station",primary:t>=0&&!n,disabled:t<0||!!e.scan||!!n}),a},metrics(e){const{signal:a,index:t}=A(e);return[{label:"Station",value:e.on?e.found[t]&&a>.38?m[t].name:a>.16?"Carrier":"Static":"Off"},{label:"Signal",value:Math.round(a*100)+"%"},{label:"Found",value:e.found.filter(Boolean).length+" / 3"},{label:"Stored",value:e.memory.filter(Boolean).length+" / 3"}]},view(e){const{index:a,signal:t}=A(e);return{a:[e.frequency/10,e.antenna,e.volume/100,Number(e.on)],b:[a,t,e.memory.filter(Boolean).length,e.scan],c:[+!!e.memory[0],+!!e.memory[1],+!!e.memory[2],0]}}},ye={...ge,makeAudio:()=>te(A)};function Ee({children:e}={}){return Z(()=>_({work:ye,shader:le}),"Experience")}export{Ee as Experience,Ee as default};
