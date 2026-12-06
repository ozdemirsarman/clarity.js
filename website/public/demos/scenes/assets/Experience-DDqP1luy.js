import{a as h}from"./Scene-DoSXU_Wf.js";import{S as P}from"./Studio-Wil_NUVS.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";const p={A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[28,18,17,17,17,18,28],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14]," ":[0,0,0,0,0,0,0],"-":[0,0,0,31,0,0,0],"!":[4,4,4,4,4,0,4],".":[0,0,0,0,0,0,4]},b={Ç:"C",Ğ:"G",İ:"I",Ö:"O",Ş:"S",Ü:"U"};let m=null,s=null;function f(e){return String(e??"").normalize("NFC").toUpperCase().replace(/[^A-ZÇĞİÖŞÜ0-9 !.\-]/g,"").slice(0,8)}function w(e){if(m===e)return s;const r=new Uint8Array(32*32*4);for(let t=0;t<e.length;t++){const o=e[t],c=p[b[o]||o]||p[" "],v=[...o==="Ğ"?[17,14]:[o==="Ö"||o==="Ü"?10:o==="İ"?4:0,0],...c,o==="Ç"||o==="Ş"?4:0];for(let i=0;i<v.length;i++)for(let l=0;l<5;l++)v[i]&16>>l&&(r[(i*48+t*6+l)*4]=255)}return m=e,s=r,s}const k=[{value:0,label:"Lamp black",color:"#242728"},{value:1,label:"Vermilion",color:"#bc4029"},{value:2,label:"Cobalt",color:"#345c9d"}],y=[{value:0,label:"Sunrise"},{value:1,label:"Wave"},{value:2,label:"Star"}],d=[{pressure:64,load:62},{pressure:57,load:52},{pressure:53,load:46}],g=1.48,x=()=>({text:"ECHO",ink:1,motif:0,pressure:64,load:60,phase:0,inked:!1,progress:0,impression:0});function a(e,r,t,o){return Number.isFinite(e)?Math.min(t,Math.max(r,Math.round(e))):o}function q(e){const r=x();return!e||typeof e!="object"||(r.text=typeof e.text=="string"?f(e.text):r.text,r.ink=a(e.ink,0,2,r.ink),r.motif=a(e.motif,0,2,r.motif),r.pressure=a(e.pressure,0,100,r.pressure),r.load=a(e.load,0,100,r.load),r.impression=a(e.impression,0,999999,0),r.phase=r.impression>0&&(e.phase===1||e.phase===2)?2:0,r.inked=r.phase===0&&!!e.inked&&r.text.trim().length>0&&r.load>0,r.progress=r.phase===2?1:0),r}function u(e){const r=d[e.motif],t=Math.round(100-.76*Math.abs(e.pressure-r.pressure)-.82*Math.abs(e.load-r.load));return e.load===0||e.pressure===0?0:Math.max(0,t)}function T(e){const r=d[e.motif];return e.pressure<r.pressure-13?"Too little contact: raise the pressure.":e.pressure>r.pressure+15?"The letters bite too deep: lower the pressure.":e.load<r.load-11?"The fine lines are faint: add ink.":e.load>r.load+13?"The counters are filling in: use less ink.":"Even colour, crisp edges on the letters."}function S(e,r,t){if(r==="next"&&e.phase===2)return{...e,phase:0,progress:0,inked:!1};if(e.phase!==0)return e;if(r==="inkRoll"&&e.text.trim()&&e.load>0&&!e.inked)return{...e,inked:!0};if(r==="pull"&&e.inked&&e.text.trim())return{...e,phase:1,progress:0,impression:e.impression+1};if(r==="text"){const n=f(t);return n===e.text?e:{...e,text:n,inked:!1}}if(!["ink","motif","pressure","load"].includes(r))return e;const c=a(t,0,r==="ink"||r==="motif"?2:100,e[r]);return c===e[r]?e:{...e,[r]:c,inked:r==="pressure"&&e.inked}}function A(e,r){if(e.phase!==1)return e;const t=Math.min(1,e.progress+Math.max(0,r)/g);return{...e,progress:t,phase:t>=1?2:1,inked:t<1}}const B={layers:[{wave:"noise",freq:1800,filter:[850,210],highpass:70,time:.32,attack:.06,release:.1,volume:.24,seed:289},{wave:"noise",freq:2e3,filter:[280,760],highpass:110,at:.3,time:.27,attack:.05,release:.08,volume:.17,seed:135}]},M={layers:[{wave:"triangle",freq:[162,46],time:.31,attack:.04,release:.2,volume:.2},{wave:"noise",freq:430,filter:[510,120],at:.57,time:.2,release:.18,volume:.36,seed:42},{wave:"sine",freq:[120,46],at:.57,time:.33,attack:.002,release:.32,volume:.32},{wave:"noise",freq:940,filter:[340,730],at:1.14,time:.24,attack:.04,release:.12,volume:.12,seed:94}]},z={id:"lead-type",title:"Lead Type",type:"Letterpress workshop",theme:"paper",accent:"#a63828",intro:"Set your headline in metal type. Ink the roller, pull the press and look at the impression left in the paper.",sceneLabel:"A type case, a hand-set letterpress and a sheet of printing paper",panel:"Composing bench",exportLabel:"Save the picture as PNG",initial:x,restore:q,save:e=>({...e}),apply:S,tick:A,controls(e){const r=e.phase!==0;return[{key:"text",kind:"text",label:"Poster headline",value:e.text,max:8,disabled:r},{key:"motif",label:"Block",value:e.motif,options:y,disabled:r},{key:"ink",label:"Ink",value:e.ink,options:k,disabled:r},{key:"load",kind:"range",label:"Ink on the roller",value:e.load,min:0,max:100,display:e.load+"%",disabled:r},{key:"pressure",kind:"range",label:"Press pressure",value:e.pressure,min:0,max:100,display:e.pressure+"%",disabled:r}]},actions(e){return e.phase===2?[{key:"next",label:"Set a new print",primary:!0}]:[{key:"inkRoll",label:e.inked?"The forme is inked":"Ink the roller",primary:!e.inked,disabled:e.phase===1||e.inked||!e.text.trim()||e.load===0},{key:"pull",label:e.phase===1?"The press is running":"Pull the press",primary:e.inked,disabled:e.phase!==0||!e.inked}]},metrics(e){return[{label:"Print",value:String(e.impression).padStart(2,"0")},{label:"Forme",value:e.phase===2?"Proof":e.phase===1?"On the press":e.inked?"Inked":"Being set"},{label:"Impression",value:e.phase===2?u(e)+"/100":"—"}]},status(e){return e.phase===2?T(e):e.phase===1?"The paper is pressed onto the forme.":e.text.trim()?e.load?e.inked?"The forme is ready. Set the pressure and pull the press.":"You can set up to eight letters.":"Raise the load to put ink on the roller.":"Type a headline to set in the forme."},view(e){return{a:[e.ink,e.pressure/100,e.phase,e.load/100],b:[e.motif,e.impression,e.progress,Math.max(1,e.text.length*6-1)],c:[e.inked?1:0,u(e)/100,0,0],field:w(e.text)}},tone(e,r,t){return r===t?null:e==="inkRoll"?B:e==="pull"?M:null}},C=`
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution;uniform vec2 uFx;uniform vec4 uA,uB,uC;uniform float uTime;uniform sampler2D tField;
float hashP(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float nP(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashP(i),hashP(i+vec2(1,0)),f.x),mix(hashP(i+vec2(0,1)),hashP(i+1.),f.x),f.y);}
float aaP(float d){float w=max(.00055,.65*fwidth(d));return 1.-smoothstep(-w,w,d);}
float sdBoxP(vec2 p,vec2 h,float r){vec2 v=abs(p)-h+r;return length(max(v,0.))+min(max(v.x,v.y),0.)-r;}
float boxP(vec2 p,vec2 h,float r){return aaP(sdBoxP(p,h,r));}
float diskP(vec2 p,float r){return aaP(length(p)-r);}
float ringP(vec2 p,float r,float width){return aaP(abs(length(p)-r)-width);}
float lineP(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;return aaP(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-w);}
vec2 rotP(vec2 p,float a){return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
vec3 brassP(vec2 p){return mix(vec3(.29,.205,.119),vec3(.78,.643,.400),.5+.34*sin(31.*p.x-13.*p.y)+.13*nP(p*210.));}
float labelBit(int code,int row){
 int m=0;
 if(code==0){m=row==0?6:(row==3?15:(row==1||row==2?9:9));} // A
 if(code==1){m=(row==0||row==3||row==6)?14:9;} // B
 if(code==2){m=(row==0||row==6)?7:(row==1||row==2?8:(row==3?6:1));} // S
 if(code==3){m=(row==0||row==6)?9:(row==1||row==5?10:(row==2||row==4?12:8));} // K
 if(code==4){m=(row==0||row==6)?14:4;} // I
 if(code==5){m=row==6?15:(row==0||row==3?14:8);} // E
 if(code==6){m=row==6?15:8;} // L
 if(code==7){m=row==0?15:4;} // T
 if(code==8){m=(row==0||row==6)?6:9;} // O
 if(code==9){m=(row==0||row==3)?14:(row<3?9:(row==4?12:(row==5?10:9)));} // R
 if(code==10){m=(row==0||row==3)?14:(row<3?9:8);} // P
 if(code==11){m=(row==0||row==6)?15:9;} // 0
 if(code==12){m=row==6?14:(row==1?12:4);} // 1
 if(code==13){m=row==0?14:(row<3?1:(row==3?6:(row<6?8:15)));} // 2
 if(code==14){m=(row==0||row==3||row==6)?14:1;} // 3
 if(code==15){m=row==3?15:(row<3?9:1);}
 if(code==16){m=(row==0||row==3)?15:(row<3?8:(row==6?14:1));}
 if(code==17){m=row==0?6:(row<3?8:(row==3?14:(row==6?6:9)));}
 if(code==18){m=row==0?15:(row<3?1:(row==3?2:4));}
 if(code==19){m=(row==0||row==3||row==6)?6:9;}
 if(code==20){m=row==0?6:(row<3?9:(row==3?7:(row==6?6:1)));}
 return float(m);
}
float letterP(vec2 uv,int code){
 if(uv.x<0.||uv.y<0.||uv.x>=1.||uv.y>=1.)return 0.;
 int ix=int(floor(uv.x*4.0));int row=int(floor((1.-uv.y)*7.0));
 return mod(floor(labelBit(code,row)/exp2(float(3-ix))),2.);
}
float wordP(vec2 p){
 int k=int(floor(p.x*5.));float x=fract(p.x*5.)/0.79;
 int code=k==0?10:(k==1?9:(k==2?5:2));
 if(p.x<0.||p.x>=1.)return 0.;
 return letterP(vec2(x,p.y),code);
}
float titleP(vec2 uv) {
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
 int width=max(1,int(uB.w+.5));int x=int(uv.x*float(width)),y=min(9,int((1.-uv.y)*10.));
 int index=y*48+x;return texelFetch(tField,ivec2(index%32,index/32),0).r;
}
float waveP(vec2 p,float off){return .039*sin(p.x*11.+off)+.038*sin(p.x*4.3+off*.5)+.019*sin(p.x*24.+off);}
float artP(vec2 p,int style){
 float cut=0.;float edge=boxP(p,vec2(.44,.29),.001);
 if(style==0){
   float sun=diskP(p-vec2(.12,.094),.117);
   float iris=ringP(p-vec2(.12,.094),.133,.0024);
   float mountain=-.009+.064*sin(p.x*5.1-.9)+.047*sin(p.x*13.+.3)+.023*sin(p.x*29.);
   float fore=-.103+.036*sin(p.x*6.+.5)+.042*sin(p.x*15.2);
   float ridge=aaP(p.y-mountain);
   float land=aaP(p.y-fore);
   float gouge=abs(fract((p.y-fore)*53.+.39*nP(p*vec2(9.,2.)))-.50);
   float etch=1.-smoothstep(.03,.15,gouge);
   cut=max(sun,iris);
   cut=max(cut,ridge*(.28+.54*(1.-smoothstep(.10,.25,abs(fract((p.y-mountain)*62.+p.x*7.)-.50)))));
   cut=mix(cut,1.-etch*.94,land);
   for(int i=0;i<16;i++){float a=.12+float(i)*.191;vec2 dir=vec2(cos(a),sin(a));vec2 c=vec2(.12,.094);
     cut=max(cut,lineP(p,c+dir*.153,c+dir*(.17+.031*mod(float(i),3.)),.0017));}
 }else if(style==1){
   float moon=diskP(p-vec2(-.23,.14),.074);cut=moon;
   for(int i=0;i<9;i++){float f=float(i);float y=-.261+f*.061+waveP(p,f*.58);
     cut=max(cut,aaP(abs(p.y-y)-(.002+.006*(.5+.5*sin(p.x*23.+f)))));}
   vec2 curl=p-vec2(.145,.036);float ang=atan(curl.y,curl.x);
   cut=max(cut,aaP(abs(length(curl)-(.091+.013*ang))-.006)*step(-2.5,ang));
 }else{
   vec2 q=p-vec2(.02,.0);
   float an=atan(q.y,q.x),r=length(q);float shell=.113+.067*pow(.5+.5*cos(an*8.),3.);
   cut=aaP(r-shell)*(1.-diskP(q,.057));
   cut=max(cut,ringP(q,.198,.003));cut=max(cut,ringP(q,.205,.002));
   for(int i=0;i<18;i++){float a=float(i)*.349066;vec2 d=vec2(cos(a),sin(a));
     cut=max(cut,lineP(q,d*.221,d*(.246+.022*mod(float(i),2.)),.0017));}
   vec2 stars=p*vec2(12.,16.);vec2 cell=fract(stars)-.5;
   cut=max(cut,diskP(cell,.052+.054*hashP(floor(stars)))*step(.23,r));
 }
 return cut*edge;
}
vec3 impression(vec2 p,vec3 dye){
 vec2 uv=p/vec2(.57,.772); // paper space, centre at zero
 float tooth=hashP(floor(p*1500.));float fibre=nP(p*vec2(171.,900.));
 vec3 sheet=vec3(.909,.843,.707)*(.965+.037*nP(p*17.)+.027*(tooth-.5)+.019*(fibre-.5));
 float framed=aaP(abs(max(abs(uv.x)/.45,abs(uv.y)/.456)-1.)-.0038);
 float frame2=aaP(abs(max(abs(uv.x)/.437,abs(uv.y)/.447)-1.)-.0019);
 float mark=max(framed,frame2);
 // Letterpress device and its letterspaced maker's mark.
 vec2 seal=uv-vec2(-.322,.37);
 float rosette=ringP(seal,.032,.0017);
 float a=atan(seal.y,seal.x);rosette=max(rosette,aaP(abs(length(seal)-(.022+.004*cos(a*9.)))-.0018));
 mark=max(mark,rosette);mark=max(mark,wordP((uv-vec2(-.260,.350))/vec2(.165,.037)));
 mark=max(mark,lineP(uv,vec2(-.045,.37),vec2(.36,.37),.0024));
 mark=max(mark,lineP(uv,vec2(-.36,.301),vec2(.36,.301),.0018));
 float num=max(0.,floor(uB.y));int ones=int(mod(num,10.));
 float amount=letterP((uv-vec2(.26,-.382))/vec2(.027,.039),11+int(mod(floor(num/10.),10.)));
 amount=max(amount,letterP((uv-vec2(.298,-.382))/vec2(.027,.039),11+ones));
 mark=max(mark,amount);
 float width=min(.73,.094*max(5.,uB.w/5.6));float title=titleP((uv-vec2(-width*.5,.121))/vec2(width,.152));
 mark=max(mark,title);
 mark=max(mark,lineP(uv,vec2(-.36,.105),vec2(.36,.105),.003));
 mark=max(mark,artP((uv-vec2(0.,-.108))*vec2(1.14,1.52),int(uB.x+.5)));
 mark=max(mark,lineP(uv,vec2(-.36,-.315),vec2(.36,-.315),.002));
 vec2 ding=rotP(uv-vec2(-.326,-.365),.785398);
 mark=max(mark,boxP(ding,vec2(.012),.001));mark=max(mark,lineP(uv,vec2(-.285,-.365),vec2(.10,-.365),.0018));
 vec2 nearTip=abs(uv)-vec2(.468,.468);
 mark=max(mark,min(.76,max(lineP(nearTip,vec2(-.012,0),vec2(.012,0),.0013),lineP(nearTip,vec2(0,-.012),vec2(0,.012),.0013))));
 float force=clamp(uA.y,0.,1.),load=clamp(uA.w,0.,1.);
 float pigment=(.63+.26*load+.11*force)*mix(1.,smoothstep(0.,.62,force),step(.5,uA.z));
 float pits=smoothstep(.64+.27*load+.05*force,.99,tooth)*(.63-.40*force);
 float edgeLift=(.063+.102*(1.-force))*smoothstep(.56,.91,nP(p*vec2(120.,38.)));
 return mix(sheet,dye,clamp(mark*(pigment-pits-edgeLift),0.,1.));
}
vec3 benchP(vec2 p){
 float wood=.48+.20*sin(p.y*126.+9.3*nP(p*vec2(3.,26.)))+.12*sin(p.y*377.+38.*nP(p*vec2(2.2,9.3)));
 float board=1.-smoothstep(.003,.007,abs(fract((p.y+.015)*3.9)-.5));
 vec3 col=mix(vec3(.229,.154,.118),vec3(.414,.296,.211),wood)*(.91+.13*nP(p*vec2(3.,12.)));
 col*=1.-.55*board;col+=vec3(.057,.045,.031)*smoothstep(.18,.9,nP(p*vec2(2.,230.)));
 return col;
}
vec3 sortsP(vec2 p){
 vec2 q=rotP(p-vec2(.503,.078),-.065);
 float tray=boxP(q,vec2(.169,.305),.005);
 vec3 col=benchP(p);
 col=mix(col,vec3(.090,.070,.063),boxP(q-vec2(.01,-.014),vec2(.177,.312),.009)*.64);
 col=mix(col,vec3(.348,.237,.153),tray);col=mix(col,vec3(.113,.107,.103),boxP(q,vec2(.157,.292),.002));
 vec2 grid=(q+vec2(.145,.280))/vec2(.072,.081);vec2 f=fract(grid)-.5;vec2 id=floor(grid);
 float inside=boxP(q-vec2(0.,-.004),vec2(.145,.279),.002);
 float choice=hashP(id+9.);
 float cubby=boxP(f,vec2(.45,.44),.025);
 vec3 trayPaint=mix(vec3(.449,.312,.212),vec3(.122,.106,.099),cubby);
 if(choice>.115){
   vec2 block=rotP(f,(choice-.5)*.19);
   trayPaint=mix(trayPaint,vec3(.095,.103,.100),boxP(block-vec2(.023,-.04),vec2(.370,.369),.027));
   float face=boxP(block,vec2(.354,.344),.019);
   trayPaint=mix(trayPaint,vec3(.356,.376,.340)*(.85+.19*choice),face);
   trayPaint+=vec3(.113,.115,.093)*lineP(block,vec2(-.34,.324),vec2(.335,.324),.013);
   vec2 letter=(block+vec2(.194,.264))/vec2(.380,.527);letter.x=1.-letter.x;
   int glyph=int(floor(choice*11.));float raised=letterP(letter,glyph);
   trayPaint=mix(trayPaint,vec3(.704,.698,.575)*(.87+.14*nP(p*186.)),raised);
 }
 return mix(col,trayPaint,inside);
}
vec3 rollerP(vec2 p,vec3 under,vec3 dye){
 vec2 q=rotP(p-vec2(-.485,.103),-.198);
 float stone=boxP(q,vec2(.131,.234),.009);
 vec3 col=mix(under,vec3(.073,.077,.076),boxP(q-vec2(.010,-.010),vec2(.133,.239),.012)*.7);
 col=mix(col,vec3(.295,.306,.279)*(.92+.1*nP(q*172.)),stone);
 vec2 stain=q-vec2(.005,-.014);
 float wash=boxP(stain,vec2(.102,.175),.015)*smoothstep(.03,.67,nP(stain*vec2(9.,61.))+.10);
 col=mix(col,mix(dye,vec3(.18,.188,.164),.32),wash*(.62+.33*uC.x));
 vec2 r=rotP(q-vec2(-.014,.060+.088*uC.x),.12);
 float rubber=boxP(r,vec2(.112,.043),.017);
 float bracket=max(lineP(r,vec2(-.118,-.001),vec2(-.103,-.092),.0045),lineP(r,vec2(.118,-.001),vec2(.097,-.092),.0045));
 bracket=max(bracket,lineP(r,vec2(-.103,-.092),vec2(.097,-.092),.0045));
 bracket=max(bracket,lineP(r,vec2(0.,-.091),vec2(0.,-.132),.010));
 col=mix(col,brassP(r),bracket);
 col=mix(col,vec3(.077,.070,.064),boxP(r-vec2(.004,-.177),vec2(.023,.067),.018));
 col=mix(col,mix(vec3(.32,.185,.104),vec3(.63,.384,.216),.5+.5*cos(r.x*123.)),boxP(r-vec2(0.,-.173),vec2(.020,.065),.018));
 vec3 tread=mix(vec3(.066,.071,.068),dye,.58)*(.57+.85*exp(-pow((r.y-.016)/.012,2.)));
 tread+=vec3(.106,.104,.088)*exp(-pow((r.y-.014)/.008,2.));
 col=mix(col,tread,rubber);
 for(int i=0;i<2;i++){
   float s=float(i)*2.-1.;col=mix(col,brassP(r),diskP(r-vec2(s*.118,.0),.012));
 }
 return col;
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y);
 vec2 p=(vUv-.5)*vec2(aspect,1.);float zoom=clamp(aspect/1.50,.67,1.10);p/=zoom;
 vec3 dye=uA.x<.5?vec3(.114,.128,.127):(uA.x<1.5?vec3(.685,.181,.113):vec3(.135,.26,.476));
 vec3 col=sortsP(p);col=rollerP(p,col,dye);
 vec2 bed=rotP(p-vec2(-.009,-.007),-.016);
 col=mix(col,vec3(.081,.078,.071),boxP(bed-vec2(.013,-.014),vec2(.340,.434),.015)*.67);
 col=mix(col,mix(vec3(.249,.256,.232),vec3(.48,.472,.399),nP(bed*120.)),boxP(bed,vec2(.336,.429),.011));
 col=mix(col,vec3(.126,.150,.143),boxP(bed,vec2(.326,.419),.007));
 col=mix(col,brassP(bed)*.67,boxP(bed,vec2(.314,.405),.005));
 col=mix(col,vec3(.105,.133,.125),boxP(bed,vec2(.309,.400),.002));
 for(int i=0;i<4;i++){
   vec2 bolt=vec2(mod(float(i),2.)*2.-1.,i<2?-1.:1.)*vec2(.317,.410);
   col=mix(col,brassP(bed)*1.08,diskP(bed-bolt,.006));
   col=mix(col,vec3(.19,.174,.138),lineP(bed-bolt,vec2(-.003,-.002),vec2(.003,.002),.0008));
 }
 float pull=step(1.5,uA.z);
 vec2 paper=rotP(bed-vec2(pull*.013,pull*.011),mix(.021,-.038,pull));
 col=mix(col,vec3(.059,.070,.062),boxP(paper-vec2(.005,-.006),vec2(.287,.389),.002)*.64);
 float paperMask=boxP(paper,vec2(.285,.386),.0012);
 col=mix(col,impression(paper,dye),paperMask);
 // Chase grippers stay on the fixed bed when the pulled sheet is lifted.
 for(int i=0;i<2;i++){
   vec2 grip=bed-vec2(float(i)*.34-.17,.391);
   col=mix(col,vec3(.112,.129,.124),boxP(grip,vec2(.039,.013),.005));
   col=mix(col,brassP(grip),boxP(grip+vec2(0.,.004),vec2(.027,.012),.003));
 }
 if(uA.z>.5 && uA.z<1.5){
   vec2 bar=bed-vec2(0.,mix(.415,-.415,clamp(uB.z,0.,1.)));
   col=mix(col,vec3(.071,.076,.070),boxP(bar-vec2(.004,-.012),vec2(.334,.041),.009)*.48);
   float platen=boxP(bar,vec2(.335,.034),.009);
   col=mix(col,mix(vec3(.124,.170,.166),vec3(.497,.504,.430),exp(-pow((bar.y-.009)/.008,2.))),platen);
   col=mix(col,brassP(bar),boxP(bar,vec2(.063,.022),.003));
 }
 // Pica gauge with engraved marks tucked below the type case.
 vec2 ruler=rotP(p-vec2(.528,-.324),.18);
 col=mix(col,brassP(ruler),boxP(ruler,vec2(.155,.032),.002));
 float ticks=aaP(abs(fract(ruler.x*92.)-.5)-.055)*step(-.023,ruler.y)*step(ruler.y,-.005+.013*step(.8,fract(ruler.x*18.4+.5)));
 col=mix(col,vec3(.190,.174,.134),ticks*boxP(ruler,vec2(.150,.03),.001));
 col*=.955+.045*sin(p.x*3.-p.y*2.);col*=1.-.19*dot(vUv-.5,vUv-.5);
 ink=vec4(clamp(col,0.,1.),1.);
}`;function _({children:e}={}){return h(()=>P({work:z,shader:C}),"Experience")}export{_ as Experience,_ as default};
