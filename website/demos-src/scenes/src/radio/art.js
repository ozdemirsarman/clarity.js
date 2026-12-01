function local(x,y,aspect){
  const width=Math.min(aspect,2.15),half=Math.min(aspect*.44,.86)
  return [(x-.5)*width*.69/half,y-.445]
}
export function dialAt(x,y,aspect=1.6,drag=false){
  const [a,b]=local(x,y,aspect)
  if(!drag&&(a<-.020||a>.609||b<-.026||b>.198))return null
  return Math.max(0,Math.min(1,(a-.015)/.561))
}
export function switchAt(x,y,aspect=1.6){
  const [a,b]=local(x,y,aspect)
  return Math.abs(a-.030)<.037&&Math.abs(b+.131)<.052
}

// Engraved station lettering, dial numbers and maker's mark, in the same
// material coordinates as the needles and glass. No browser or atlas text.
const letters={
  '0':['01110','10001','10011','10101','11001','10001','01110'],
  '1':['00100','01100','00100','00100','00100','00100','01110'],
  '2':['01110','10001','00001','00010','00100','01000','11111'],
  '3':['11110','00001','00001','01110','00001','00001','11110'],
  '4':['00010','00110','01010','10010','11111','00010','00010'],
  '5':['11111','10000','10000','11110','00001','00001','11110'],
  '6':['01110','10000','10000','11110','10001','10001','01110'],
  '7':['11111','00001','00010','00100','01000','01000','01000'],
  '8':['01110','10001','10001','01110','10001','10001','01110'],
  '9':['01110','10001','10001','01111','00001','00001','01110'],
  A:['01110','10001','10001','11111','10001','10001','10001'],
  C:['01111','10000','10000','10000','10000','10000','01111'],
  E:['11111','10000','10000','11110','10000','10000','11111'],
  F:['11111','10000','10000','11110','10000','10000','10000'],
  G:['01111','10000','10000','10111','10001','10001','01111'],
  H:['10001','10001','10001','11111','10001','10001','10001'],
  I:['01110','00100','00100','00100','00100','00100','01110'],
  L:['10000','10000','10000','10000','10000','10000','11111'],
  M:['10001','11011','10101','10101','10001','10001','10001'],
  R:['11110','10001','10001','11110','10100','10010','10001'],
  S:['01111','10000','10000','01110','00001','00001','11110'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  Y:['10001','10001','01010','00100','00100','00100','00100'],
  N:['10001','11001','10101','10011','10001','10001','10001'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  P:['11110','10001','10001','11110','10000','10000','10000'],
  Q:['01110','10001','10001','10001','10101','10010','01101'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  V:['10001','10001','10001','10001','10001','01010','00100'],
  Z:['11111','00001','00010','00100','01000','10000','11111']
}
function lettering(word){
  const cols=[]
  for(const c of word){
    for(let x=0;x<5;x++)cols.push(letters[c].reduce((n,row,y)=>n|(row[x]==='1'?1<<(6-y):0),0))
    cols.push(0)
  }
  const groups=new Map()
  cols.forEach((bits,i)=>{if(bits){if(!groups.has(bits))groups.set(bits,[]);groups.get(bits).push(i)}})
  const weight=[...groups].map(([bits,ids])=>'if('+ids.map(i=>'j=='+i).join('||')+') col='+bits+';').join('')
  return 'float word'+word+'(vec2 p,vec2 ctr,float cell){vec2 uv=(p-ctr)/cell+vec2('+((cols.length-1)/2).toFixed(1)+',3.5);if(uv.x<0.||uv.x>='+String(cols.length)+'.||uv.y<0.||uv.y>=7.)return 0.;int j=int(uv.x),col=0;'+weight+'return float((col>>int(uv.y)) & 1);}'
}
const marks=['88','92','96','100','104','108','CLARITY','FM','MHZ','QUAY','TELEGRAPH','MOON','VOLUME','TUNING'].map(lettering).join('\n')
export const fragment=/* glsl */ `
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
${marks}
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
}`
