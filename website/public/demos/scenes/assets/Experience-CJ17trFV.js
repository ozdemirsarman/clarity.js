import{a as j}from"./Scene-DoSXU_Wf.js";import{S}from"./Studio-Wil_NUVS.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";const n=["Dock","Hill"],A=["#5dd8ce","#ff896d"],k=4,v=120,s=16,M=7,u=3,x=[{at:0,line:0,size:2},{at:0,line:1,size:3},{at:0,line:0,size:2},{at:5,line:1,size:1},{at:9,line:1,size:2},{at:14,line:0,size:1},{at:23,line:1,size:3},{at:27,line:0,size:2}],p=x.reduce((e,t)=>e+t.size,0);function w(e=0){return{phase:0,elapsed:0,selected:0,speed:1,onboard:[0,0],leftAt:[-100,-100],lastSlot:[-2,-2],next:0,delivered:0,points:0,mistakes:0,best:e,notice:""}}function U(e){return w(Number.isSafeInteger(e?.best)&&e.best>=0?e.best:0)}function f(e,t,c=e.elapsed){const o=c-t*s/2,a=Math.floor(o/s),i=o-a*s,l=i<M&&a!==e.lastSlot[t]&&c-e.leftAt[t]>=u;return{open:l,slot:a,wait:l?0:s-i}}function B(e){return x.slice(e.next).filter(t=>t.at<=e.elapsed)}function d(e){const t=x[e.next];return t?.at<=e.elapsed?t:null}function q(e,t){const c=Math.min(v,e.elapsed+t);return c>=v?{...e,elapsed:c,phase:4,notice:""}:{...e,elapsed:c}}function g(e,t){return{...e,points:Math.max(0,e.points-2),mistakes:e.mistakes+1,notice:t}}function C(e){const t=d(e);if(!t)return e;const c=e.selected;if(e.elapsed-e.leftAt[c]<u)return e;if(c!==t.line)return g(e,"The points are set for the wrong line. This group is going to "+n[t.line]+".");const o=k-e.onboard[c];if(o<t.size)return g(e,"The group has "+t.size+" people and the train has "+o+" seats left. Send the "+n[c]+" train first.");const a=[...e.onboard];return a[c]+=t.size,{...e,onboard:a,next:e.next+1,notice:t.size+" passengers boarded the "+n[c]+" train."}}function D(e){const t=e.selected,c=e.onboard[t],o=f(e,t);if(!c)return e;if(!o.open)return g(e,"The signal is still red. Skip to the next move to wait for the departure.");const a=[...e.onboard],i=[...e.leftAt],l=[...e.lastSlot];a[t]=0,i[t]=e.elapsed,l[t]=o.slot;const m=e.delivered+c,y=c===k;let b=e.points+c*5+(y?4:0);const z="The "+n[t]+" train left with "+c+" passengers."+(y?" Full train +4.":"");return m===p&&(b+=Math.ceil(v-e.elapsed)+(e.mistakes===0?10:0)),{...e,onboard:a,leftAt:i,lastSlot:l,delivered:m,points:b,notice:z,phase:m===p?3:1,best:m===p?Math.max(b,e.best):e.best}}function F(e){const t=x.find(l=>l.at>e.elapsed+.001),c=f(e,e.selected),o=c.open?s-(e.elapsed-e.selected*s/2-c.slot*s):c.wait,a=e.leftAt[e.selected]+u-e.elapsed,i=Math.min(t?t.at-e.elapsed:1/0,o,a>.001?a:1/0,v-e.elapsed);return{...q(e,i),notice:""}}function T(e,t,c){return t==="start"&&e.phase===0?{...e,phase:1}:t==="again"&&(e.phase===3||e.phase===4)?{...w(e.best),phase:1}:t==="speed"&&(c===1||c===2)?{...e,speed:c}:t==="pause"&&e.phase===1?{...e,phase:2}:t==="resume"&&e.phase===2?{...e,phase:1}:e.phase!==1?e:t==="route"&&(c===0||c===1)?{...e,selected:c,notice:""}:t==="board"?C(e):t==="depart"?D(e):t==="wait"?F(e):e}function N(e,t){return e.phase===1&&t>0?q(e,t*e.speed):e}function E(e){const t=Math.ceil(e);return Math.floor(t/60)+":"+String(t%60).padStart(2,"0")}function I(e){const t=d(e);return t?n[t.line]+" · "+t.size+(t.size===1?" person":" people"):e.next===x.length?"Queue empty":"Waiting for a group"}function R(e){const t=f(e,e.selected);return t.open?"Clear to depart":"Departure in "+Math.ceil(t.wait)+" s"}function V(e){return e.phase===0?"The first group is going to Dock. Start the shift and board the two passengers at platform 1."+(e.best?" Best shift: "+e.best+" points.":""):e.phase===2?"The shift is paused.":e.phase===3?"All 16 passengers got where they were going. "+e.points+" points · Best "+e.best+" points."+(e.mistakes===0?" No mistakes +10.":""):e.phase===4?"The shift is over. "+e.delivered+" / "+p+" passengers arrived. "+e.points+" points.":(e.notice?e.notice+" ":"")+n[e.selected]+" · "+R(e)+" · "+e.points+" points."}const H=[{value:1,label:"Normal"},{value:2,label:"Fast"}];function W(e){return[{key:"route",label:"Points / platform",value:e.selected,disabled:e.phase!==1,options:n.map((t,c)=>({value:c,label:c+1+" · "+t+" "+e.onboard[c]+"/"+k,color:A[c]}))},{key:"speed",label:"Shift speed",value:e.speed,options:H,disabled:e.phase>=3}]}function P(e){return e.phase===0?[{key:"start",label:"Start the shift",primary:!0}]:e.phase===2?[{key:"resume",label:"Resume the shift",primary:!0}]:e.phase>=3?[{key:"again",label:"New shift",primary:!0}]:[{key:"board",label:"Board the next group",primary:!!d(e),disabled:!d(e)||e.elapsed-e.leftAt[e.selected]<u},{key:"depart",label:"Send the "+n[e.selected]+" train",disabled:!e.onboard[e.selected]},{key:"wait",label:"Skip to the next move"},{key:"pause",label:"Pause"}]}function X(e){const t=new Uint8Array(4096),c=B(e);return c.forEach((o,a)=>{const i=a*4;t[i]=o.line===0?128:255,t[i+1]=Math.round(o.size*255/4),t[i+2]=o.at?Math.min(255,Math.round(255*Math.max(0,1-(e.elapsed-o.at)/1.5))):0,t[i+3]=a===0?255:0}),{clock:e.elapsed,a:[e.selected,e.phase,e.elapsed,v],b:[...e.onboard,...e.leftAt.map(o=>Math.max(0,1-(e.elapsed-o)/u))],c:[d(e)?.line??-1,c.reduce((o,a)=>o+a.size,0),Number(f(e,0).open),Number(f(e,1).open)],field:t}}const r=(e,t=0,c=.21,o=.11)=>({freq:e,at:t,time:c,volume:o,attack:.004,release:c-.01}),h={start:{layers:[r(587),r(880,.16)]},board:{layers:[r(830,0,.1,.085),r(1174,.08,.14,.07)]},depart:{layers:[r(784),r(523,.2),{wave:"noise",filter:[350,1450],at:.23,time:.42,attack:.12,release:.24,volume:.08,seed:306}]},error:{layers:[r(219,0,.1,.08),r(196,.11,.13,.07)]},finish:{layers:[r(523),r(659,.14),r(784,.28),r(1046,.44,.42,.1)]}},_={id:"interchange",title:"Interchange",type:"Metro dispatch game",theme:"night",accent:"#66d7c7",intro:"Get 16 passengers onto the Dock and Hill lines in two minutes. Send the four-seat trains while their signal is green.",panel:"Dispatch desk",sceneLabel:"An underground interchange where the Dock and Hill trains wait",initial:w,restore:U,save:e=>({best:e.best}),apply:T,tick:N,controls:W,actions:P,status:V,view:X,pointer(e,t){return t.phase!=="down"||e.phase!==1||t.y<.26||t.y>.65?e:t.x>=.12&&t.x<=.39?T(e,"route",0):t.x>=.61&&t.x<=.88?T(e,"route",1):e},metrics:e=>[{label:"Next group",value:I(e)},{label:"Arrived",value:e.delivered+" / "+p},{label:"Time left",value:E(v-e.elapsed)}],tone(e,t,c){return t===c?null:t.mistakes>c.mistakes?h.error:t.phase===3&&c.phase!==3?h.finish:h[e]||(e==="again"?h.start:null)}},G=`
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution,uFx;uniform float uTime;uniform vec4 uA,uB,uC;uniform sampler2D tField;
float hT(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float nT(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hT(i),hT(i+vec2(1,0)),f.x),mix(hT(i+vec2(0,1)),hT(i+1.),f.x),f.y);}
float maskT(float d){float w=max(.00046,.58*fwidth(d));return 1.-smoothstep(-w,w,d);}
float boxT(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return maskT(length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
float diskT(vec2 p,float r){return maskT(length(p)-r);}
float segT(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return maskT(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r);}
float bandT(float x,float c,float w){return maskT(abs(x-c)-w);}
float shadeT(vec2 p,vec2 r){vec2 q=p/r;return exp(-dot(q,q));}
vec3 turquoise(){return vec3(.105,.544,.529);}vec3 coral(){return vec3(.823,.341,.259);}
vec3 lampT(vec2 p,vec2 r,vec3 shade){return shade*(shadeT(p,r)+.20*shadeT(p,r*3.))*uFx.x;}
float cellT(int id,int row){
 int s=0;
 if(id==0){s=row==0||row==4?5:(row==2?4:6);}  // K
 if(id==1){s=row==0||row==4?7:2;} // I
 if(id==2){s=row<2?5:2;} // Y
 if(id==3){s=row==0?7:2;} // T
 if(id==4){s=row==0||row==2||row==4?7:4;} // E
 if(id==5){s=row==0||row==2?6:(row==1?5:4);} // P
 if(id==6){s=row==0||row==4?6:5;} // D
 if(id==7){s=row==2?7:5;} // H
 if(id==8){s=row==4?7:4;} // L
 if(id==9){s=row==0||row==4?7:5;} // O
 if(id==10){s=row==0||row==4?7:4;} // C
 return float(s);
}
float textT(vec2 uv,int route){
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
 int index=int(uv.x*4.);float x=fract(uv.x*4.)/.76;if(x>=1.)return 0.;
 int id=route==0?(index==0?6:(index==1?9:(index==2?10:0))):(index==0?7:(index==1?1:8));
 return mod(floor(cellT(id,int((1.-uv.y)*5.))/exp2(2.-floor(x*3.))),2.);
}
vec3 travelerT(vec2 p,vec3 col,vec3 accent,float variant){
 float h=.90+.14*variant;p.y/=h;float lean=.065*(variant-.5);p.x-=lean*p.y;
 vec3 dark=vec3(.11,.16,.175);vec3 coat=mix(accent,vec3(.72,.65,.51),.18*variant);
 float leg=max(segT(p,vec2(-.104,.53),vec2(-.14,.04),.060),segT(p,vec2(.083,.52),vec2(.140,.04),.060));
 col=mix(col,dark,leg);
 col=mix(col,dark,max(boxT(p-vec2(-.13,.020),vec2(.107,.034),.020),boxT(p-vec2(.16,.020),vec2(.101,.034),.020)));
 col=mix(col,coat,boxT(p-vec2(0.,.70),vec2(.19,.236),.085));
 col=mix(col,coat*.79,segT(p,vec2(-.13,.84),vec2(-.215,.54),.050));
 col=mix(col,vec3(.76,.583,.425),diskT(p-vec2(-.217,.493),.044));
 col=mix(col,mix(vec3(.80,.653,.504),vec3(.58,.418,.302),variant),diskT(p-vec2(.0,1.034),.116));
 col=mix(col,dark,diskT(p-vec2(-.012,1.077),.117)*step(1.056-.19*p.x,p.y));
 if(variant>.48){
   col=mix(col,dark,boxT(p-vec2(.221,.415),vec2(.117,.104),.016));
   col=mix(col,accent,boxT(p-vec2(.219,.414),vec2(.09,.074),.011));
 }else{col=mix(col,vec3(.84,.756,.548),segT(p,vec2(-.133,.875),vec2(.13,.535),.018));}
 return col;
}
vec3 panelsT(vec2 p){
 vec2 tile=p*vec2(14.,26.);tile.x+=.5*mod(floor(tile.y),2.);
 vec2 joints=min(fract(tile),1.-fract(tile));
 float seam=1.-smoothstep(.005,.051,min(joints.x,joints.y));
 return mix(vec3(.47,.575,.545)*(.81+.15*hT(floor(tile))+.10*nT(p*39.)),vec3(.275,.351,.332),seam);
}
vec3 architecture(vec2 p,float t){
 vec3 c=panelsT(p);
 // Recessed twin portals. Clinker vaults sit beneath the fluted roof girders.
 float side=p.x<0.?-1.:1.;vec2 q=vec2(abs(p.x),p.y);
 vec2 w=(q-vec2(.344,.052))/vec2(.268,.287);
 float arch=max(boxT(w-vec2(0.,-.31),vec2(1.,.31),.015),diskT(w,1.));
 float ar=length(w);
 c=mix(c,vec3(.69,.652,.528),max(arch,diskT(w,1.10)*step(0.,w.y)));
 c=mix(c,vec3(.210,.309,.321)*(.74+.22*nT(q*34.)),arch);
 float aperture=max(boxT(w-vec2(0.,-.30),vec2(.83,.33),.01),diskT(w,.83));
 c=mix(c,vec3(.085,.164,.191)*(.83+.21*nT(w*5.)),aperture);
 float vous=bandT(ar,1.032,.032)*step(0.,w.y);
 float joints=bandT(fract(atan(w.y,w.x)*7.5),.50,.031);
 c=mix(c,vec3(.49,.468,.390),vous*(.34+.59*joints));
 for(int j=0;j<5;j++){
   float f=float(j),r=.79-.12*f;
   c=mix(c,vec3(.306,.372,.345)*(.86-.10*f),bandT(ar,r,.014)*step(0.,w.y));
 }
 // Glazed tile frieze and sturdy platform support columns.
 float fascia=boxT(p-vec2(0.,.357),vec2(1.,.031),.002);
 c=mix(c,vec3(.173,.302,.310),fascia);
 c+=vec3(.19,.185,.145)*(bandT(p.y,.385,.003)+bandT(p.y,.327,.003));
 float column=boxT(vec2(q.x-.661,p.y-.080),vec2(.049,.252),.004);
 c=mix(c,mix(vec3(.31,.387,.365),vec3(.67,.659,.537),.48+.45*cos((q.x-.661)*67.)),column);
 c=mix(c,vec3(.260,.340,.33),boxT(q-vec2(.661,.298),vec2(.082,.022),.004));
 c=mix(c,vec3(.575,.595,.493),boxT(q-vec2(.661,.323),vec2(.094,.012),.002));
 vec2 cable=p-vec2(0.,.435+.027*p.x*p.x);
 c=mix(c,vec3(.22,.287,.28),bandT(cable.y,0.,.002));
 // Central staircase beyond the island, with a perspective strip on each tread.
 vec2 stair=p-vec2(0.,.10);
 float width=.044+.23*clamp(.19-stair.y,0.,.5);
 float gate=boxT(stair-vec2(0.,.02),vec2(.071,.112),.028);
 c=mix(c,vec3(.172,.265,.27),gate);
 float steps=step(abs(stair.x),width)*step(-.086,stair.y)*step(stair.y,.034);
 c=mix(c,mix(vec3(.38,.426,.402),vec3(.62,.63,.539),smoothstep(.39,.67,fract(stair.y*94.))),steps);
 c=mix(c,vec3(.726,.683,.497),segT(stair,vec2(-.041,.055),vec2(-.079,-.08),.003)+segT(stair,vec2(.041,.055),vec2(.079,-.08),.003));
 // Enamel route boards with lettering cut directly into the artwork.
 vec2 plate=q-vec2(.343,.260);
 c=mix(c,vec3(.10,.173,.185),boxT(plate-vec2(.002,-.005),vec2(.099,.027),.006));
 c=mix(c,side<0.?turquoise():coral(),boxT(plate,vec2(.095,.024),.005));
 vec2 lettering=(vec2(p.x-side*.343,p.y-.26)+vec2(.066,.014))/vec2(.134,.027);
 c=mix(c,vec3(.958,.892,.710),textT(lettering,side<0.?0:1));
 for(int i=0;i<4;i++){
   float k=float(i);vec2 at=vec2(side*(.12+.143*k),.418+.008*k);
   c=mix(c,vec3(.23,.305,.30),segT(p,at+vec2(0.,.041),at,.002));
   c+=lampT(p-at,vec2(.043,.027),vec3(.32,.232,.112));
   c=mix(c,vec3(.925,.806,.562),boxT(p-at,vec2(.030,.007),.006));
 }
 // Station clock, including individual brass minute ticks.
 vec2 clock=p-vec2(0.,.263);
 c=mix(c,vec3(.135,.233,.244),diskT(clock,.063));
 c=mix(c,vec3(.721,.646,.441),diskT(clock,.057));
 c=mix(c,vec3(.869,.824,.668),diskT(clock,.052));
 float a=atan(clock.x,clock.y),r=length(clock);
 c=mix(c,vec3(.23,.287,.263),step(.042,r)*step(r,.05)*smoothstep(.83,.99,cos(a*12.)));
 c=mix(c,vec3(.156,.23,.224),segT(clock,vec2(0.),vec2(sin(t*.052),cos(t*.052))*.039,.0025));
 c=mix(c,vec3(.285,.293,.240),segT(clock,vec2(0.),vec2(-.021,.008),.003));
 c=mix(c,coral(),diskT(clock,.005));return c;
}
vec3 groundT(vec2 p,vec3 old){
 float d=clamp((.083-p.y)/.62,0.,1.);float scale=.12+.89*d;
 float zone=step(p.y,.084);
 float halfW=.052+.30*d,track=1.-smoothstep(.078,.086,abs(abs(p.x)/scale-.74));
 float island=step(abs(p.x),halfW);
 float lane=abs(p.x)/scale;
 vec2 floorUV=vec2(p.x/(scale+.045)*9.,2.9/(d+.156));
 vec2 tile=floorUV;tile.x+=.5*mod(floor(tile.y),2.);vec2 joint=min(fract(tile),1.-fract(tile));
 float grout=1.-smoothstep(.004,.045,min(joint.x,joint.y));
 vec3 concrete=vec3(.475,.498,.433)*(.86+.15*hT(floor(tile))+.07*nT(p*200.))*(1.-.27*grout);
 vec3 trackbed=vec3(.12,.16,.16)*(.85+.32*nT(floorUV*14.));
 float sleeper=bandT(fract(floorUV.y*1.40),.5,.12);
 trackbed=mix(trackbed,vec3(.256,.238,.193),sleeper);
 float rails=max(bandT(lane,.59,.012),bandT(lane,.89,.014));
 trackbed=mix(trackbed,vec3(.543,.571,.50),rails);
 vec3 c=mix(trackbed,concrete,island);
 float edge=abs(abs(p.x)-halfW);
 float strip=1.-smoothstep(.009*scale,.019*scale,edge-.008*scale);
 c=mix(c,vec3(.847,.677,.328),strip);
 float dots=step(.7,fract(floorUV.y*8.))*step(.65,fract(floorUV.x*7.));
 c=mix(c,vec3(.54,.405,.206),strip*dots*.64);
 float shadow=.40*shadeT(vec2(abs(p.x)-.49,p.y+.255),vec2(.152,.027));
 c*=1.-shadow;
 float reflected=shadeT(vec2(abs(p.x)-.485,p.y+.287),vec2(.114,.043))*(.22+.50*nT(p*vec2(23.,134.)));
 c+=mix(turquoise(),coral(),step(0.,p.x))*.23*reflected;
 return mix(old,c,zone);
}
vec3 carriage(vec2 coord,vec3 c,int line,float ride,float seats,float t){
 float side=line==0?-1.:1.;vec2 p=vec2(side*coord.x,coord.y);
 // The departing train runs forward. Its replacement advances from the portal.
 float k=1.,offset=0.;
 if(ride>.55){float f=(1.-ride)/.45;k=1.+f*f*2.70;offset=.26*f*f;}
 else if(ride>.001){float f=1.-ride/.55;k=.13+.87*smoothstep(0.,1.,f);}
 vec2 vanish=vec2(.29,.095);
 p=(p-vanish-vec2(offset,-offset*.38))/k+vanish;
 vec3 color=line==0?turquoise():coral();
 vec2 nose=vec2(.483,-.090);
 vec2 q=p-nose;float nearX=nose.x-.129;
 // Converging carriage side, divided into vestibules and lit passenger windows.
 float along=clamp((p.x-.292)/(nearX-.292),0.,1.);
 float roof=mix(.113,.090,along),base=mix(.066,-.254,along);
 float wall=step(.292,p.x)*step(p.x,nearX+.010)*step(base,p.y)*step(p.y,roof);
 vec3 flank=mix(color*.39,color*.68,along);
 float y=(p.y-base)/max(.01,roof-base);
 float bays=fract(8.0*(1.-1./(1.+along*5.0)));
 float lit=step(.18,bays)*step(bays,.88)*step(.48,y)*step(y,.85);
 flank=mix(flank,mix(vec3(.44,.492,.428),vec3(.816,.691,.463),along),lit);
 flank=mix(flank,vec3(.111,.183,.184),step(.44,y)*step(y,.48));
 flank=mix(flank,vec3(.78,.724,.533),step(.21,y)*step(y,.251));
 c=mix(c,flank,wall);
 c=mix(c,vec3(.086,.127,.129),boxT(q-vec2(.001,-.015),vec2(.143,.163),.048));
 float frame=boxT(q,vec2(.141,.159),.049);
 vec3 enamel=color*(.78+.25*smoothstep(-.13,.09,q.y)+.11*cos(q.x*17.));
 enamel+=vec3(.106,.117,.104)*exp(-pow((q.x+.119)/.008,2.));
 c=mix(c,enamel,frame);
 for(int k=0;k<6;k++){
   float sx=-.076+.03*float(k);c=mix(c,vec3(.115,.191,.191),boxT(q-vec2(sx,.144),vec2(.009,.002),.001));
 }
 c=mix(c,vec3(.583,.630,.533),boxT(q-vec2(0.,.155),vec2(.082,.002),.0015));
 float upper=boxT(q-vec2(0.,.057),vec2(.126,.076),.027);
 c=mix(c,vec3(.174,.236,.222),upper);
 float wind=boxT(q-vec2(0.,.045),vec2(.111,.053),.016);
 vec3 windcol=mix(vec3(.166,.257,.266),vec3(.493,.525,.462),smoothstep(-.019,.095,q.y));
 windcol+=vec3(.105,.108,.081)*smoothstep(.64,.70,fract(q.x*5.0+q.y*3.4));
 // Small warm silhouettes seen through the cab screen grow with the actual onboard count.
 for(int i=0;i<4;i++){float x=-.077+.049*float(i);
   if(float(i)<seats){windcol=mix(windcol,vec3(.147,.201,.194),diskT(q-vec2(x,.025),.009)+boxT(q-vec2(x,.010),vec2(.012,.012),.005));}}
 c=mix(c,windcol,wind);c=mix(c,vec3(.169,.232,.219),segT(q,vec2(.004,-.003),vec2(.004,.096),.002));
 c=mix(c,vec3(.126,.159,.157),boxT(q-vec2(.0,.115),vec2(.063,.013),.004));
 vec2 sign=(vec2(side*q.x,q.y-.115)+vec2(.040,.008))/vec2(.081,.016);
 c=mix(c,vec3(.951,.780,.409),textT(sign,line));
 c=mix(c,vec3(.851,.793,.617),boxT(q+vec2(0.,.055),vec2(.136,.008),.005));
 c=mix(c,vec3(.18,.207,.187),boxT(q+vec2(0.,.115),vec2(.096,.017),.009));
 for(int i=0;i<2;i++){
   vec2 h=q-vec2((float(i)*2.-1.)*.104,-.073);c+=lampT(h,vec2(.032),vec3(.205,.136,.048));
   c=mix(c,vec3(.295,.291,.214),diskT(h,.021));c=mix(c,vec3(.986,.843,.501),diskT(h,.014));}
 c=mix(c,vec3(.134,.173,.166),segT(q,vec2(-.076,.001),vec2(-.032,.036),.002));
 c=mix(c,vec3(.605,.598,.488),boxT(q+vec2(0.,.144),vec2(.108,.004),.003));
 for(int j=0;j<2;j++){
   float x=(float(j)*2.-1.)*.124;
   c=mix(c,vec3(.58,.608,.510),segT(q,vec2(x,-.036),vec2(x,-.004),.0028));
   c=mix(c,vec3(.305,.34,.294),diskT(q-vec2(x,-.045),.003));
 }
 float roundel=abs(length(q-vec2(0.,-.025))-.009);
 c=mix(c,vec3(.88,.799,.592),maskT(roundel-.0017));
 float grille=boxT(q+vec2(0.,.08),vec2(.042,.011),.002);
 c=mix(c,vec3(.111,.162,.150),grille*step(.42,fract(q.y*205.)));
 return c;
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y);
 vec2 p=(vUv-.5)*vec2(aspect,1.)/clamp(aspect/1.58,.66,1.18);
 float t=uA.z;vec3 c=groundT(p,architecture(p,t));
 c=carriage(p,c,0,uB.z,uB.x,t);c=carriage(p,c,1,uB.w,uB.y,t);
 for(int i=0;i<8;i++){
   int j=7-i;vec4 group=texelFetch(tField,ivec2(j,0),0);
   if(group.r>.1){
     float f=float(j);float d=1.-f/10.;
     float y=-.38+f*.040, x=mix(-.051,.038,mod(f,2.));float sc=.043+.035*d;
     vec3 tone=group.r<.74?turquoise():coral();int count=int(group.g*4.+.5);
     for(int k=0;k<4;k++){
       if(k<count){float kf=float(k);vec2 pos=vec2(x+(kf-(float(count)-1.)*.5)*sc*.49,y+.003*mod(kf,2.));
         float bob=group.b*.013*abs(sin(t*7.+f+kf));vec2 body=(p-pos-vec2(0.,bob))/sc;
         c=mix(c,vec3(.204,.238,.218),shadeT(p-pos,vec2(sc*.25,sc*.079))*.62);
         c=travelerT(body,c,tone,hT(vec2(f,kf)));}}
   }
 }
 // Both enamel gate posts show their line and actual permission to depart.
 for(int i=0;i<2;i++){
   float s=float(i)*2.-1.;vec2 g=p-vec2(s*.246,-.243);
   bool chosen=abs(uA.x-float(i))<.4;float clear=i==0?uC.z:uC.w;
   c=mix(c,vec3(.199,.266,.247),boxT(g+vec2(0,.043),vec2(.008,.072),.003));
   c=mix(c,vec3(.118,.170,.166),boxT(g-vec2(0,.030),vec2(.022,.035),.006));
   c=mix(c,chosen?vec3(.922,.763,.395):vec3(.516,.547,.462),boxT(g-vec2(0,.062),vec2(.024,.005),.002));
   vec3 signal=clear>.5?vec3(.569,.869,.573):vec3(.959,.478,.240);
   c+=lampT(g-vec2(0,.039),vec2(.018),signal*.16);c=mix(c,signal,diskT(g-vec2(0,.039),.011));
 }
 c*=.98-.18*dot(vUv-.5,vUv-.5);c+=(hT(floor(vUv*uResolution))-.5)*.023;
 ink=vec4(clamp(c,0.,1.),1.);
}`;function te({children:e}={}){return j(()=>S({work:_,shader:G}),"Experience")}export{te as Experience,te as default};
