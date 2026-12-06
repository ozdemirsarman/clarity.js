import{a as H}from"./Scene-DoSXU_Wf.js";import{S as T}from"./Studio-Wil_NUVS.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";function A(e,t,a=1.6){const o=Math.min(a,2.15),r=o*.5,i=r*.072,v=(r-i)*.744,h=(e-.5)*o+r-i-v,u=t-.506,s=(h+u*.036)/(2*(v-.06))+.5,m=(u-h*.018)/.632+.5;return s>=0&&s<1&&m>=0&&m<=1?Math.floor(s*5):-1}const S=`
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution,uFx;uniform vec4 uA,uB,uC;uniform float uTime;

float hd(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float nd(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hd(i),hd(i+vec2(1,0)),f.x),mix(hd(i+vec2(0,1)),hd(i+1.),f.x),f.y);}
float fd(vec2 p){return nd(p)*.5+nd(p*2.07+17.)*.27+nd(p*4.23-31.)*.15+nd(p*8.44+3.)*.08;}
float aaD(float d){float e=max(.00048,.6*fwidth(d));return 1.-smoothstep(-e,e,d);}
float bx(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float bar(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;return aaD(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-w);}
float ringD(vec2 p,float radius,float w){return aaD(abs(length(p)-radius)-w);}
float rectD(vec2 p,vec2 halfSize,float r){return aaD(bx(p,halfSize,r));}
float lineD(float v,float stepSize,float w){return aaD(abs(fract(v/stepSize+.5)-.5)*stepSize-w);}
float skyD(vec2 q,float gray){
 float layers=fd(q*vec2(4.3,8.9)+4.*fd(q*vec2(2.8,3.3)));
 float cloud=fd(q*vec2(11.,27.)+.8*layers);
 float threads=nd(q*vec2(29.,83.)+layers*4.);
 return clamp(gray+(layers-.48)*.60+(cloud-.5)*.24+(threads-.5)*.041,0.,1.);
}
float lighthouse(vec2 q){
 float x=q.x,y=q.y,horizon=.448;
 float tone=skyD(q,.74-.25*y);
 float glow=exp(-length((q-vec2(.64,.636))*vec2(2.2,4.6))*2.1);
 tone+=.20*glow;
 float distant=.438+.018*sin(x*8.+2.)+.034*fd(vec2(x*13.,5.));
 tone=mix(tone,.49+.10*nd(q*vec2(83.,29.)),aaD(y-distant));
 if(y<horizon){
  float near=(horizon-y)/horizon;
  float surf=fd(q*vec2(34.,211.)+vec2(0.,near*3.));
  tone=.51-.16*near+.18*surf+.14*glow;
  tone+=.18*smoothstep(.60,.77,surf)*(.36+.64*near);
 }
 // Rocky promontory: cross-bedded seams, fractured faces and foamy tide line.
 float coast=.120+.038*sin(x*6.+1.)+.279*smoothstep(.34,.77,x)+.047*fd(vec2(x*14.,4.));
 float bluff=.055*fd(vec2(x*42.,2.))+.013*nd(vec2(x*195.,7.));
 float terrace=.427+.012*sin(x*9.)+.013*nd(vec2(x*69.,5.));
 float headland=smoothstep(.51,.65,x)*(1.-smoothstep(.856,.997,x));
 float rockEdge=mix(coast+bluff,max(coast+bluff,terrace),headland);
 float foam=fd(q*vec2(27.,77.));tone=mix(tone,.71+.23*foam,exp(-abs(y-rockEdge+.014)*64.)*smoothstep(.36,.58,foam));
 float stone=fd(vec2(x*18.+y*19.,y*63.-x*12.));
 float fissure=fd(vec2(x*37.-y*31.,y*86.));
 float cliff=.105+.295*stone+.17*fissure;
 cliff-=.15*smoothstep(.52,.68,abs(sin((y+x*.29+stone*.035)*152.)));
 cliff+=.22*exp(-abs(y-rockEdge+.012)*46.)*stone;
 tone=mix(tone,cliff,aaD(y-rockEdge));
 // Keeper's quarters, slate roof, chimney, casement windows and masonry plinth.
 vec2 house=q-vec2(.777,.460);
 float houseWall=rectD(house,vec2(.068,.039),.001);
 tone=mix(tone,.69+.099*nd(q*120.)-.09*lineD(q.y,.009,.0007),houseWall);
 float roof=aaD(max(abs(house.x)-.081,max(house.y-.065+.25*abs(house.x),.030-house.y)));
 tone=mix(tone,.23+.12*nd(q*vec2(72.,201.)),roof);
 tone=mix(tone,.28,rectD(house-vec2(.046,.065),vec2(.005,.016),.001));
 for(int j=0;j<3;j++){vec2 w=house-vec2(-.044+float(j)*.040,.002);
 tone=mix(tone,.14+.1*lineD(w.x,.008,.0008),rectD(w,vec2(.008,.013),.001));}
 // Tapered tower and lantern, photographed from below on the headland.
 vec2 z=q-vec2(.678,.427);float height=.27;
 float radius=mix(.039,.024,clamp(z.y/height,0.,1.));
 float tower=aaD(max(abs(z.x)-radius,max(-z.y,z.y-height)));
 float cylindrical=.56+.31*clamp(-z.x/radius+.43,0.,1.)+.047*nd(q*177.);
 cylindrical-=.058*lineD(z.y,.021,.00075);
 cylindrical-=.235*step(.105,z.y)*(1.-step(.145,z.y));
 tone=mix(tone,cylindrical,tower);
 tone=mix(tone,.162,rectD(z-vec2(-.002,.055),vec2(.005,.010),.002));
 tone=mix(tone,.195,rectD(z-vec2(.003,.197),vec2(.004,.011),.002));
 tone=mix(tone,.18,rectD(z-vec2(0,height),vec2(.039,.005),.002));
 tone=mix(tone,.21,bar(z,vec2(-.039,.291),vec2(.039,.291),.0016));
 float balcony=rectD(z-vec2(0,.282),vec2(.038,.010),.001)*lineD(z.x,.012,.0011);
 tone=mix(tone,.265,balcony);
 float cage=rectD(z-vec2(0,.303),vec2(.023,.023),.001);
 tone=mix(tone,.981-.55*lineD(z.x+.001,.014,.0016),cage);
 float roofLamp=aaD(max(.322-z.y,z.y-(.347-.74*abs(z.x))));
 tone=mix(tone,.123+.13*nd(q*83.),roofLamp);
 tone=mix(tone,.22,bar(z,vec2(0,.343),vec2(0,.360),.0015));
 // Two distant seabirds give scale without sharing the silhouette of the lantern.
 for(int j=0;j<2;j++){vec2 k=q-vec2(.325+float(j)*.056,.718+float(j)*.038);
 float bird=aaD(max(abs(k.x)-.014,abs(k.y-(.004-.12*abs(k.x)-13.*k.x*k.x))-.0009));
 tone=mix(tone,.30,bird);}
 return tone;
}
float cityD(vec2 q){
 float x=q.x,y=q.y;vec2 vp=vec2(.472,.471);
 float g=skyD(q,.739-.14*y);
 float side=x<vp.x?-1.:1.;float d=abs(x-vp.x);
 float top=vp.y+d*(side<0.?1.53:1.17)+.038*nd(vec2(floor(5./(d+.07)),19.));
 float low=vp.y-d*(side<0.?.44:.52);
 if(y<vp.y){float wet=fd(q*vec2(29.,112.));g=.29+.26*wet+.13*(1.-y);float reflection=fd(q*vec2(53.,9.));g+=.22*smoothstep(.48,.80,reflection)*(1.-.4*wet);}
 if(y<top && y>low){
  float depth=.64/(d+.044);float su=fract(depth),sy=(y-low)/(d+.01);
  float building=hd(vec2(floor(depth),12.));
  g=.31+.32*building+.09*fd(q*vec2(106.,67.));
  float floorIndex=floor(sy/.31);float wy=fract(sy/.31),wx=fract(su*4.);
  float win=step(.18,wx)*step(wx,.78)*step(.19,wy)*step(wy,.79);
  float glass=.09+.27*hd(vec2(floor(depth*4.),floorIndex));
  g=mix(g,glass+.125*step(.43,wx)*step(wx,.50),win);
  g+=.17*step(.105,wy)*step(wy,.16)-.11*step(.81,wy)*step(wy,.87);
  g-=.13*step(.96,su);
  if(sy<.28)g=.135+.23*step(.64,fract(depth*3.))+.13*nd(q*80.);
 }
 if(y<vp.y){
  float rail=abs(d-(vp.y-y)*.52);g=mix(g,.80,aaD(rail-.0007-(vp.y-y)*.003));
  g*=1.-.26*aaD(abs(d-(vp.y-y)*.535)-.003);
 }
 g=mix(g,.24,bar(q,vec2(0,.97),vec2(.62,.469),.0012));
 g=mix(g,.29,bar(q,vec2(1.,1.01),vec2(.425,.475),.0010));
 g=mix(g,.205,bar(q,vec2(0,.746),vec2(.93,.825),.001));
 // Three-quarter streetcar. The side runs back along the rails.
 float t=clamp((x-.467)/.156,0.,1.);
 float sideTop=mix(.55,.715,t),sideBottom=mix(.403,.256,t);
 float carSide=aaD(max(max(.467-x,x-.625),max(y-sideTop,sideBottom-y)));
 float v=(y-sideBottom)/(sideTop-sideBottom);float panels=fract(1.45/(x-.467+.16));
 float wall=.30+.12*nd(q*117.)+.1*t;
 if(v>.42 && v<.84)wall=mix(.13,.39,step(.14,panels)*step(panels,.87));
 if(abs(v-.39)<.021 || v>.92)wall=.65;
 g=mix(g,wall,carSide);
 vec2 front=q-vec2(.686,.484);
 float body=rectD(front,vec2(.079,.231),.034);
 float enamel=.275+.12*fd(q*48.)+.115*(1.-smoothstep(0.,.08,abs(front.x)));
 enamel+=.23*exp(-abs(front.y+.091)*200.);
 g=mix(g,enamel,body);
 float roof=rectD(front-vec2(0,.206),vec2(.084,.020),.015);g=mix(g,.191+.12*nd(q*87.),roof);
 for(int j=0;j<2;j++){vec2 w=front-vec2(-.031+float(j)*.064,.047);
 g=mix(g,.735,rectD(w,vec2(.029,.064),.007));
 g=mix(g,.115+.28*fd(q*vec2(28.,11.))+.122*smoothstep(-.012,.032,w.x+w.y*.34),rectD(w,vec2(.025,.060),.005));}
 vec2 signPos=front-vec2(0,.153);g=mix(g,.804,rectD(signPos,vec2(.055,.017),.004));
 float type=rectD(signPos,vec2(.041,.006),.0005)*step(.36,fract((signPos.x+signPos.y*.28)*104.));
 g=mix(g,.18,type);
 vec2 lamp=front-vec2(0,-.116);g=mix(g,.144,aaD(length(lamp)-.019));
 g=mix(g,.94,aaD(length(lamp)-.014));g+=.087*exp(-length(lamp)*48.);
 g=mix(g,.124,rectD(front-vec2(0,-.193),vec2(.084,.011),.008));
 g=mix(g,.23,bar(q,vec2(.704,.702),vec2(.546,.835),.0024));
 g=mix(g,.23,bar(q,vec2(.546,.835),vec2(.500,.828),.0014));
 // Cast-iron street lamps and pedestrians along the wet pavement.
 for(int j=0;j<3;j++){float h=.19*pow(.59,float(j));vec2 l=q-vec2(.205+(.346-.346*pow(.68,float(j))),.44-float(2-j)*.019);
 g=mix(g,.16,bar(l,vec2(0,0),vec2(0,h),.0024*pow(.75,float(j))));
 float glass=rectD(l-vec2(0,h),vec2(h*.061,h*.087),.003);g=mix(g,.864,glass);}
 return g;
}
float twig(vec2 p,vec2 a,vec2 b,float r,float s){
 vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return aaD(length(p-a-d*t)-mix(r,s,t));
}
float orchard(vec2 q){
 float x=q.x,y=q.y;
 float g=skyD(q,.852-.261*y);float back=.40+.09*fd(vec2(x*3.1,7.))+.035*sin(x*5.8);
 g=mix(g,.47+.16*fd(q*vec2(65.,30.)),aaD(y-back));
 float field=.329+.060*sin(x*5.+.7)+.018*nd(vec2(x*17.,11.));
 float h=field-y;float stone=fd(q*vec2(78.,37.));
 float terrace=.39+.25*stone+.16*nd(q*vec2(31.,130.));
 terrace-=.12*pow(.5+.5*cos((y+x*.16+.055*sin(x*6.))*float(135)),6.);
 g=mix(g,terrace,aaD(-h));
 vec2 root=vec2(.542,.226),joint=vec2(.508,.489);
 vec2 foot=q-root;float shadow=exp(-dot((foot-vec2(-.08,-.009))*vec2(5.,48.),(foot-vec2(-.08,-.009))*vec2(5.,48.)));
 g*=1.-.45*shadow;
 float bark=fd(q*vec2(123.,40.)+2.*nd(q*22.));
 float trunk=twig(q,root+vec2(-.032,0),joint+vec2(.018,.013),.032,.025);
 trunk=max(trunk,twig(q,root+vec2(.027,0),joint+vec2(.018,.013),.012,.026));
 float barkTone=.123+.20*bark+.093*smoothstep(.21,.74,nd(q*vec2(217.,61.)));
 g=mix(g,barkTone,trunk);
 float crowns=0.,twigs=0.;
 for(int j=0;j<10;j++){
   float i=float(j),k=i/9.;
   float ax=mix(-.334,.319,k);vec2 a=joint+vec2(.018*sin(i*2.1),-.048+.046*sin(i*1.3));
   vec2 end=vec2(.54+ax,.774-.12*abs(ax)/.33+.035*sin(i*2.4));
   vec2 elbow=mix(a,end,.53)+vec2(.035*sin(i*2.4),-.022-.034*cos(i*.83));
   twigs=max(twigs,twig(q,a,elbow,.021-.006*abs(k-.5),.010));
   twigs=max(twigs,twig(q,elbow,end,.010,.0024));
   for(int j2=0;j2<3;j2++){
     float f=float(j2)-1.;vec2 bud=mix(elbow,end,.70+.16*abs(f))+vec2(.052*f,.023+.022*sin(f*2.+i));
     twigs=max(twigs,twig(q,mix(elbow,end,.35),bud,.005,.0011));
     vec2 leaf=(q-bud)/vec2(.067+.017*cos(i),.062+.016*sin(i+f));
     crowns=max(crowns,1.-length(leaf));
   }
 }
 g=mix(g,barkTone,twigs);
 float foliage=fd(q*vec2(78.,67.)+nd(q*24.)*3.);
 float holes=nd(q*vec2(225.,142.));
 float leafy=smoothstep(-.066,.12,crowns+.83*(foliage-.53)+.21*(holes-.49));
 float leaves=.115+.32*foliage+.135*holes+.12*nd(q*vec2(56.,119.));
 leaves+=.13*smoothstep(.63,.84,holes);
 g=mix(g,leaves,leafy);
 return g;
}
float photoD(vec2 q,int subject){
 float v=.5;if(subject==0)v=lighthouse(q);else if(subject==1)v=cityD(q);else v=orchard(q);
 float vig=dot(q-.5,q-.5);
 float stock=hd(floor(q*vec2(1260.,946.)))-.5;
 return clamp(v*(1.026-.19*vig)+stock*.053,.014,.984);
}
float silver(float source,float ratio,float contrast,float dev){
 // Paper density follows a continuous characteristic curve in exposure stops.
 float mid=log2((clamp(source,.014,.986)+.029)/(1.030-clamp(source,.014,.986)));
 float development=clamp(dev,0.,1.);float shifts=log2(max(.065,ratio));
 float base=1./(1.+exp2(-(mid*(.75+contrast*1.13)-shifts*1.72-(development-.62)*2.7)));
 float reveal=smoothstep(.015,.590,development);
 return mix(.952,clamp(.028+base*.945-.12*max(0.,development-.70),.011,.984),reveal);
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y);
 vec2 p=(vUv-.5)*vec2(min(aspect,2.15),1.);
 float side=min(aspect,2.15)*.5;float margin=side*.072;
 float test=uA.w;int subject=int(uA.x+.5);
 float grain=hd(floor(p*1100.));
 float surface=fd(p*vec2(37.,85.));float lamp=exp(-length((p-vec2(-side*.64,.449))*vec2(1.3,1.9))*2.8);
 vec3 c=mix(vec3(.065,.043,.041),vec3(.225,.103,.071),surface)*(.72+.26*grain)+vec3(.175,.016,.006)*lamp;
 float rib=lineD(p.y,.044,.0007);c*=1.-.14*rib;
 vec2 trayHalf=vec2((side-margin)*.744,.389);vec2 center=vec2(-side+margin+trayHalf.x,.006);
 vec2 s=p-center;float tray=bx(s,trayHalf,.032);
 c*=1.-.68*(1.-smoothstep(.015,.046,bx(s-vec2(.012,-.018),trayHalf,.030)));
 float rimD=clamp(-tray/.028,0.,1.);
 vec3 rim=mix(vec3(.26,.127,.092),vec3(.60,.410,.288),.5+.5*sin(rimD*8.+.4));
 rim*=.76+.24*surface;c=mix(c,rim,aaD(tray));
 vec3 bath=vec3(.137,.063,.049)+vec3(.116,.038,.014)*(fd(p*22.)+.36*lamp);
 float shine=exp(-abs(tray+.028)*127.);bath+=vec3(.29,.097,.052)*shine;
 c=mix(c,bath,aaD(tray+.020));
 vec2 sheetH=trayHalf-vec2(.044,.050);vec2 paperQ=s+vec2(s.y*.036,-s.x*.018);
 float edge=bx(paperQ,sheetH,.002);
 c*=1.-.36*aaD(bx(paperQ-vec2(.004,-.006),sheetH+.002,.003));
 float fixedPaper=step(3.5,test)*(1.-step(4.5,test));
 vec3 stock=mix(vec3(.76,.557,.425),vec3(.865,.836,.759),fixedPaper);
 c=mix(c,stock*(.97+.031*grain),aaD(edge));
 vec2 ph=sheetH-vec2(.016,.023);vec2 q=paperQ/(2.*ph)+.5;
 if(q.x>=0. && q.x<=1. && q.y>=0. && q.y<=1.){
   float negative=photoD(q,subject);
   float ratio=max(.065,uA.y/5.),contrast=clamp(uA.z,0.,1.),dev=uB.x;
   if(test<.5 || test>4.5)dev=.62;
   if(test>.5 && test<1.5)dev=.01+.115*uB.y;
   if(test>4.5)ratio*=exp2((min(4.,floor(q.x*5.))-2.)*.5);
   float v=silver(negative,ratio,contrast,dev);
   vec3 print=mix(vec3(.020,.021,.021),stock,vec3(v));
   if(test<.5)print=mix(vec3(.035,.023,.020),vec3(.853,.768,.662),v);
   float wave=sin(q.y*53.+q.x*12.+uTime*.68+surface*8.);
   float reflect=.031*pow(.5+.5*wave,8.)*uFx.x;
   if(test>=1.5 && test<3.5)print+=vec3(1.,.39,.25)*reflect;
   if(test>4.5)print*=1.-.33*lineD(q.x,.2,.0012);
   c=print;
 }
 // A steel pair of spring tongs bridges the bath; its jaws remain outside the image.
 vec2 tongA=center+vec2(-trayHalf.x+.018,-trayHalf.y-.046);
 vec2 tongB=center+vec2(trayHalf.x*.26,-trayHalf.y-.035);
 vec2 tongC=center+vec2(trayHalf.x*.58,-trayHalf.y+.009);
 float steel=bar(p,tongA,tongB,.0050)+bar(p,tongB,tongC,.004)+bar(p,tongA+vec2(0,.002),tongC+vec2(-.016,-.013),.0038);
 c=mix(c,vec3(.59,.39,.30)*(.71+.38*surface),clamp(steel,0.,1.));
 c=mix(c,vec3(.86,.655,.506),bar(p,tongA+vec2(0,.002),tongB+vec2(0,.002),.0010));
 c=mix(c,vec3(.238,.135,.105),bar(p,tongC-vec2(.030,.006),tongC+vec2(.004,.004),.0052)+bar(p,tongC-vec2(.046,.019),tongC-vec2(.012,.011),.0048));
 // The enlarger's optical head has a knurled focusing collar and coated glass.
 float accessoryWidth=side-(center.x+trayHalf.x);
 vec2 opticCenter=vec2(side-accessoryWidth*.485,.240);float rad=min(.142,accessoryWidth*.39);
 vec2 op=(p-opticCenter)/rad;float rr=length(op);float theta=atan(op.y,op.x);
 c*=1.-.55*(1.-smoothstep(.92,1.33,length(op-vec2(.09,-.12))));
 float knurl=pow(.5+.5*cos(theta*78.),2.);
 vec3 barrel=vec3(.20,.145,.120)*(.62+.38*knurl)+.04*surface;
 c=mix(c,barrel,aaD(rr-1.));
 c=mix(c,vec3(.323,.222,.173),aaD(rr-.895));c=mix(c,vec3(.10,.072,.066),aaD(rr-.855));
 float ticks=step(.85,cos(theta*36.))*step(.701,rr)*step(rr,.825);
 c=mix(c,vec3(.70,.567,.434),ticks);
 c=mix(c,vec3(.31,.242,.202),aaD(rr-.680));
 float lens=aaD(rr-.642);vec3 coating=vec3(.104,.105,.106)+vec3(.160,.059,.052)*exp(-length(op-vec2(-.20,.22))*5.);
 coating*=.67+.33*pow(.5+.5*cos(theta*7.),2.);coating+=vec3(.17,.145,.10)*exp(-abs(rr-.494)*45.);
 c=mix(c,coating,lens);c=mix(c,vec3(.044,.044,.042),aaD(rr-.268));
 c+=vec3(.69,.44,.26)*.43*exp(-length((op-vec2(-.26,.306))*vec2(1.,3.))*17.)*lens;
 // A strip of original negatives is held to a little red inspection light.
 vec2 contactCenter=vec2(opticCenter.x,-.193);vec2 filmH=vec2(rad*.77,.187);
 vec2 k=p-contactCenter;float holder=bx(k,filmH+vec2(.016,.014),.007);
 c=mix(c,vec3(.207,.135,.094),aaD(holder));
 c=mix(c,vec3(.722,.272,.118)*(.86+.14*surface),rectD(k,filmH+vec2(.007,.005),.003));
 if(abs(k.x)<filmH.x && abs(k.y)<filmH.y){
  c=vec3(.139,.055,.031);
  float pitch=.116;float cell=floor((k.y+filmH.y)/pitch);float cy=fract((k.y+filmH.y)/pitch)-.5;
  vec2 tiny=vec2(k.x/(1.45*filmH.x)+.5,cy*1.11+.5);
  if(tiny.x>0. && tiny.x<1. && tiny.y>0. && tiny.y<1.){
   int subjectOnStrip=(int(cell)+subject)%3;float neg=1.-photoD(tiny,subjectOnStrip);
   c=mix(vec3(.133,.048,.024),vec3(.888,.526,.249),neg);
  }
  float perfor=rectD(vec2(abs(k.x)-.864*filmH.x,(fract((k.y+.004)/.032)-.5)*.032),vec2(.0057,.010),.002);
  c=mix(c,vec3(.78,.36,.173),perfor);
 }
 float vignette=dot(vUv-.5,vUv-.5);
 c*=1.-.22*vignette;ink=vec4(clamp(c,0.,1.),1.);
}
`,f=[{value:0,label:"Lighthouse"},{value:1,label:"Tram"},{value:2,label:"Olive Tree"}],b=[.5,Math.SQRT1_2,1,Math.SQRT2,2],C=["−1","−½","0","+½","+1"],M=["Negative","Exposure","Developer","Stop bath","Fixed print","Test strip"],w=6,E=.28;function q(){return{negative:0,exposure:5,contrast:50,phase:0,lit:0,development:0,last:null,previous:null,inspecting:!1}}function k(e,t,a){return Math.min(a,Math.max(t,e))}function n(e,t,a,o){return Number.isFinite(e)?k(e,t,a):o}function D(e){return Math.round(e*10)/10}function c(e){return e.toFixed(1)}function l(e){return{negative:Math.round(n(e?.negative,0,2,0)),exposure:D(n(e?.exposure,2,10,5)),contrast:Math.round(n(e?.contrast,0,100,50))}}function d(e){return!e||!Number.isFinite(e.development)||!Number.isInteger(e.no)||e.no<1?null:{...l(e),development:n(e.development,0,1,0),no:e.no}}function B(e){const t=q();if(!e||typeof e!="object")return t;const a=d(e.last),o=d(e.previous);let r=Math.round(n(e.phase,0,5,0));return r===4&&!a&&(r=0),{...l(e),phase:r,lit:n(e.lit,0,1,0),development:n(e.development,0,1,0),last:a,previous:o,inspecting:!1}}function p(e){return e.inspecting?e.phase===4?e.previous:e.last:e}function j(e){return Math.log2(e.exposure/5)+2.05*(e.development-.62)}function x(e){return Math.round(k(100-41*Math.abs(j(e))-28*Math.abs(e.development-.62)-.24*Math.abs(e.contrast-50),0,100))}function g(e){const t=j(e);return t<-.4?"A pale print. A longer exposure or bath deepens the shadows.":t>.4?"A dark print. A shorter exposure or bath separates the light tones.":e.contrast>77?"A hard print. Lower the contrast to open up the middle tones.":e.contrast<23?"A soft print. Raise the contrast to separate the lights and darks.":"A balanced print. The highlights and the deep shadows both read."}function z(e,t){return D(e.exposure*b[t])}function y(e,t,a){if(t==="back"&&e.inspecting)return{...e,inspecting:!1};if(e.inspecting)return e;if(t==="inspect"&&(e.phase===0&&e.last||e.phase===4&&e.previous))return{...e,inspecting:!0};if(e.phase===0){if((t==="negative"||t==="exposure"||t==="contrast")&&Number.isFinite(a))return{...e,...l({...e,[t]:a})};if(t==="strip")return{...e,phase:5,lit:1,development:.62};if(t==="expose")return{...e,phase:1,lit:0,development:0}}if(e.phase===5){if(t==="cancel")return{...e,phase:0,lit:0,development:0};if(t==="step"&&Number.isInteger(a)&&a>=0&&a<5){const o=z(e,a);if(o>=2&&o<=10)return{...e,exposure:o,phase:0,lit:0,development:0}}}if(e.phase===2&&t==="stop")return{...e,phase:3};if(e.phase===3&&t==="fix"){const o={...l(e),development:e.development,no:(e.last?.no||0)+1};return{...e,phase:4,last:o,previous:e.last}}return e.phase===4&&t==="again"?{...e,phase:0,lit:0,development:0}:e}function P(e,t){if(e.inspecting||t<=0||e.phase!==1&&e.phase!==2)return e;let a=t;if(e.phase===1){const r=e.exposure*E,i=(1-e.lit)*r;if(a<i)return{...e,lit:e.lit+a/r};a-=i,e={...e,lit:1,phase:2}}const o=Math.min(1,e.development+a/w);return{...e,development:o,phase:o>=1?3:2}}function F(e){if(e.inspecting){const t=p(e);return"Archive · "+f[t.negative].label+" · Print "+t.no+". "+g(t)}return e.phase===5?"Compare the strips from left to right. Touch the band you like, between 2 and 10 seconds, to work with that exposure.":e.phase===0?"On the left is a proof of the frame you chose, on the right the strip of negatives. A test strip shows the same frame at five exposure times.":e.phase===1?"The enlarger light is exposing the paper.":e.phase===2?"The picture is appearing in the bath. Stop the development when it reaches the density you want.":e.phase===3?"Development has stopped. Fix the print to keep the picture.":"Print "+e.last.no+" · "+g(e)}const N={layers:[{wave:"noise",filter:[1700,410],time:.08,release:.075,volume:.055,seed:310},{freq:220,time:.08,release:.06,volume:.025}]},L={layers:[{wave:"noise",filter:[660,1470],time:.37,attack:.05,release:.23,volume:.075,seed:28},{freq:[430,310],at:.07,time:.13,release:.1,volume:.032}]},R={layers:[{freq:350,time:.09,release:.07,volume:.038},{wave:"noise",filter:[1860,520],time:.18,attack:.01,release:.16,volume:.055,seed:95}]},W={id:"darkroom",title:"Darkroom",type:"Gelatin silver print",theme:"night",accent:"#f29a83",intro:"Choose a negative and find your exposure on a test strip. Watch the shadows form in the bath, then stop and fix the picture when you like it.",panel:"Enlarger and bath",sceneLabel:"A negative, the exposure table and the photographic bath",exportLabel:"Save the picture as PNG",initial:q,restore:B,save:e=>({...e,inspecting:!1}),apply:y,tick:P,status:F,pointer(e,t){return e.inspecting||e.phase!==5||t.phase!=="down"?e:y(e,"step",A(t.x,t.y,t.aspect))},controls(e){return e.inspecting?[]:e.phase===5?[{key:"step",label:"Pick an exposure from the strip",value:-1,options:b.map((t,a)=>{const o=z(e,a);return{value:a,label:C[a]+" EV · "+c(o)+" s",disabled:o<2||o>10}})}]:e.phase!==0?[]:[{key:"negative",label:"Negative",value:e.negative,options:f},{key:"exposure",kind:"range",label:"Exposure time",min:2,max:10,step:.1,value:e.exposure,display:c(e.exposure)+" s"},{key:"contrast",kind:"range",label:"Contrast",min:0,max:100,value:e.contrast,display:e.contrast+"%"}]},actions(e){if(e.inspecting)return[{key:"back",label:"Back to my work",primary:!0}];if(e.phase===0){const a=[{key:"strip",label:"Make a test strip"},{key:"expose",label:"Expose the paper",primary:!0}];return e.last&&a.push({key:"inspect",label:"Look at the last print"}),a}if(e.phase===1)return[{key:"exposing",label:"Exposing…",disabled:!0}];if(e.phase===2)return[{key:"stop",label:"Stop development",primary:!0}];if(e.phase===3)return[{key:"fix",label:"Fix the print",primary:!0}];if(e.phase===5)return[{key:"cancel",label:"Back to the settings"}];const t=[{key:"again",label:"Prepare a new print",primary:!0}];return e.previous&&t.push({key:"inspect",label:"Look at the previous print"}),t},metrics(e){const t=p(e),a=e.inspecting?4:e.phase,o=[{label:"Stage",value:M[a]},{label:"Negative",value:f[t.negative].label},{label:"Exposure",value:c(a===1?e.lit*t.exposure:t.exposure)+" s"}];return(a===2||a===3||a===4)&&o.push({label:"Development",value:c(t.development*w)+" s"}),a===4&&o.push({label:"Tonal balance",value:x(t)+" / 100"}),o},view(e){const t=p(e),a=e.inspecting?4:e.phase;return{clock:a===4?0:void 0,a:[t.negative,t.exposure,t.contrast/100,a],b:[t.development,e.inspecting?1:e.lit,x(t)/100,0],c:[0,0,0,0]}},tone(e,t,a){return t===a?null:e==="expose"||e==="strip"?N:e==="stop"?L:e==="fix"?R:null}};function X({children:e}={}){return H(()=>T({work:W,shader:S}),"Experience")}export{X as Experience,X as default};
