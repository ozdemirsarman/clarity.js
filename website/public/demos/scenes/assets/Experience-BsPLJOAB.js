import{a as bo,f as $,g as F,b as C,e as p,u as Ee,d as Fe,v as ke,i as xo,j as wo,l as z,x as V,m as _o,y as U,s as P,z as se,h as D,c as Ve,A as Co}from"./Scene-DoSXU_Wf.js";import{s as Ft,m as de,f as Eo}from"./exhibits-CBQ6lAdf.js";import{S as Fo}from"./Screen-3J90HBNo.js";import{a as ko,r as No}from"./audio-C4-km5kM.js";const So=`
in vec2 vUv;
uniform vec2 uResolution;
uniform vec2 uFx;
uniform float uTime;
uniform vec4 uA,uB;
out vec4 ink;

float hsh(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19); return fract((h.x+h.y)*h.z);
}
float noiseF(vec2 p) {
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+1.),f.x),f.y);
}
float mottled(vec2 p) {return .55*noiseF(p)+.30*noiseF(p*2.1+3.2)+.15*noiseF(p*4.3-1.7);}
float aaF(float d) {return 1.-smoothstep(-.0015,.0015,d);}
float rectF(vec2 p,vec2 halfSize) {vec2 q=abs(p)-halfSize;return aaF(max(q.x,q.y));}
float ovalF(vec2 p,vec2 radius) {return 1.-smoothstep(.983,1.02,length(p/radius));}
float lineF(vec2 p,vec2 a,vec2 b,float r) {vec2 ab=b-a;return aaF(length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.))-r);}
float bell(vec2 p,vec2 r) {vec2 q=p/r;return exp(-dot(q,q));}
float archF(vec2 p,float w,float height) {
  return max(rectF(p-vec2(0.,(height-w)*.5),vec2(w,(height-w)*.5)),ovalF(p-vec2(0.,height-w),vec2(w)));
}
float ironBars(vec2 p,float period,float width) {
  return 1.-smoothstep(width,width+.015,abs(fract(p.x/period+.5)-.5)*period);
}
vec3 masonry(vec2 p,vec3 color) {
  vec2 cell=p*vec2(1.28,3.3); cell.x+=.5*mod(floor(cell.y),2.);
  vec2 edge=min(fract(cell),1.-fract(cell));
  float mortar=(1.-smoothstep(.011,.043,min(edge.x,edge.y)))*.15;
  return color*(.62+.43*mottled(p*1.9)+.14*hsh(floor(cell))-.43*mortar)+vec3(.066,.078,.065)*mortar;
}
vec3 wallF(vec2 p,float side) {
  float bay=mod(p.x,2.75)-1.375;
  vec2 w=vec2(bay,p.y-.27);
  float lamp=mod(floor(p.x/2.75)+side,3.);
  vec3 base=masonry(p,side<0.?vec3(.26,.38,.395):vec3(.275,.355,.35));
  float light=bell(w-vec2(.04,1.6),vec2(1.4,2.7));
  base+=vec3(.14,.084,.041)*light;
  float drain=1.-smoothstep(.036,.060,abs(abs(bay)-1.17));
  base=mix(base,vec3(.072,.128,.14),drain);
  base+=vec3(.18,.24,.23)*(1.-smoothstep(.008,.020,abs(bay-1.14)));
  base=mix(base,vec3(.095,.153,.158),rectF(vec2(0.,p.y-.19),vec2(1.,.13)));
  base=mix(base,vec3(.44,.465,.40),rectF(vec2(0.,p.y-.31),vec2(1.,.025)));
  base=mix(base,vec3(.37,.421,.395),archF(w+vec2(0.,.055),.94,3.14));
  base=mix(base,vec3(.08,.119,.127),archF(w,.845,3.0));
  float glass=archF(w-vec2(0.,.11),.754,2.77);
  float warm=step(.5,lamp);
  vec3 window=mix(vec3(.14,.27,.30),vec3(.83,.54,.29),warm);
  window*=.57+.39*noiseF(vec2(p.x*7.,.42*p.y))+.16*light;
  window+=vec3(.12,.073,.028)*ovalF(vec2(abs(bay)-.39,w.y-1.23),vec2(.13,.40))*warm;
  float shade=.65+.35*smoothstep(.01,.60,w.y);
  base=mix(base,window*shade,glass);
  float bars=max(ironBars(vec2(bay,0.),.51,.023),rectF(vec2(0.,w.y-1.78),vec2(1.,.038)));
  bars=max(bars,rectF(vec2(0.,w.y-.30),vec2(1.,.034)));
  base=mix(base,vec3(.105,.151,.153),glass*bars);
  float hilite=(1.-smoothstep(.02,.045,abs(w.y-3.22)))*(1.-smoothstep(.88,.99,abs(bay)));
  base+=vec3(.18,.16,.13)*hilite;
  float cornice=1.-smoothstep(.05,.08,abs(p.y-3.62));
  base=mix(base,vec3(.10,.19,.20),cornice);
  base+=vec3(.16,.18,.16)*(1.-smoothstep(.016,.033,abs(p.y-3.53)));
  vec2 upper=vec2(bay,mod(max(p.y-3.76,0.),2.07)-1.05);
  float windowTop=rectF(upper,vec2(.64,.75))*step(3.77,p.y);
  base=mix(base,vec3(.095,.187,.209)+vec3(.24,.175,.095)*step(.72,hsh(vec2(floor(p.x/2.75),floor(p.y/2.07)))),windowTop);
  base=mix(base,vec3(.284,.344,.33),windowTop*max(rectF(vec2(0.,upper.y-.09),vec2(1.,.037)),rectF(vec2(bay,0.),vec2(.028,1.))));
  return base;
}
vec3 wetGround(vec2 p,float t) {
  vec2 stones=p*vec2(1.9,2.35);stones.x+=.5*mod(floor(stones.y),2.);
  vec2 seam=min(fract(stones),1.-fract(stones));
  float joint=1.-smoothstep(.015,.068,min(seam.x,seam.y));
  float ripple=noiseF(vec2(p.x*2.4,p.y*19.0+t*.22));
  vec3 base=vec3(.146,.254,.27)*(.72+.41*hsh(floor(stones))+.24*mottled(p*2.));
  float strip=exp(-abs(p.x+.08+.19*sin(p.y*.9)+.42*(ripple-.5))*2.1);
  float side=exp(-abs(abs(p.x)-2.5+.42*(ripple-.5))*1.55);
  base+=vec3(.41,.274,.115)*strip*(.17+.95*ripple*ripple);
  base+=vec3(.24,.16,.078)*side*ripple;
  base+=vec3(.074,.165,.175)*ripple*(1.-strip);
  return base*(1.-.46*joint);
}
float rainF(vec2 p,float t,float scale) {
  vec2 q=vec2(p.x+.17*p.y,p.y)*scale;
  float c=floor(q.x), seed=hsh(vec2(c,2.2));
  float line=1.-smoothstep(.015,.069,abs(fract(q.x)-(.15+.69*seed)));
  float streak=fract(q.y*.26+t*(2.4+seed)+seed*12.);
  return line*smoothstep(.58,.64,streak)*(1.-smoothstep(.64,.97,streak));
}
float walker(vec2 p,float t) {
  float walk=t*5.0, sway=.012*sin(walk);p.y-=abs(sin(walk))*.016;
  float umbrella=ovalF(p-vec2(.0,.44+sway),vec2(.292,.167))*step(.431+sway+.012*cos(p.x*38.),p.y);
  umbrella=max(umbrella,lineF(p,vec2(.015,.435+sway),vec2(.03,.153),.007));
  float head=ovalF(p-vec2(-.025,.337),vec2(.05,.062));
  float torso=rectF(vec2(p.x+.028+(p.y-.16)*.12,p.y-.17),vec2(.052+.048*(1.-smoothstep(.04,.3,p.y)),.128));
  float arms=lineF(p,vec2(-.03,.255),vec2(.044,.171),.026);
  arms=max(arms,lineF(p,vec2(.044,.171),vec2(.033,.237),.019));
  float stride=.090*sin(walk);
  float legs=max(lineF(p,vec2(-.06,.052),vec2(-.066+stride,-.154),.021),lineF(p,vec2(.005,.05),vec2(-.006-stride,-.151),.024));
  legs=max(legs,ovalF(p-vec2(-.048+stride,-.155),vec2(.040,.017)));
  legs=max(legs,ovalF(p-vec2(.014-stride,-.157),vec2(.044,.018)));
  return max(max(umbrella,head),max(max(torso,arms),legs));
}
vec3 alley(vec2 uv,float t){
  vec2 p=uv;p.x+=.024*sin(t*.32);
  vec3 eye=vec3(-.58+.092*t,1.74,-.20+.17*t);
  vec3 ray=normalize(vec3(p.x-.035,p.y-.075,1.52));
  float hit=(13.6-eye.z)/ray.z;
  int surf=0;
  float side=ray.x<0.?-1.:1.;
  float wallDist=(side*3.05-eye.x)/(abs(ray.x)<.0001?.0001:ray.x);
  if(wallDist>0. && wallDist<hit){surf=1;hit=wallDist;}
  if(ray.y<-.0001){float groundDist=-eye.y/ray.y;if(groundDist<hit){surf=2;hit=groundDist;}}
  vec3 pos=eye+ray*hit;
  vec3 col=vec3(.2,.38,.40);
  if(surf==2) {col=wetGround(pos.xz,t);}
  else if(surf==1){col=wallF(pos.zy+vec2(side*1.35,0.),side);}
  else {
    col=masonry(pos.xy,vec3(.275,.438,.443));
    vec2 d=pos.xy-vec2(.57,.1);
    col=mix(col,vec3(.415,.431,.365),archF(d+vec2(0.,.07),1.07,3.21));
    col=mix(col,vec3(.122,.218,.229),archF(d,.95,3.11));
    col=mix(col,vec3(.97,.677,.367)*(.73+.21*noiseF(pos.xy*3.)),archF(d-vec2(0.,.10),.8,2.88));
    col=mix(col,vec3(.29,.254,.194),archF(d-vec2(0.,.10),.8,2.88)*max(rectF(vec2(d.x,0.),vec2(.035,3.)),rectF(vec2(0.,d.y-2.08),vec2(1.,.036))));
    col+=vec3(.45,.23,.08)*bell(d-vec2(0.,2.),vec2(2.25,2.65));
    float stoneBand=rectF(vec2(0.,pos.y-3.69),vec2(1.,.08));
    col=mix(col,vec3(.18,.29,.29),stoneBand);
    vec2 hi=vec2(mod(pos.x+1.16,2.30)-1.15,mod(pos.y-3.8,2.03)-.95);
    col=mix(col,vec3(.179,.32,.326),rectF(hi,vec2(.55,.67))*step(3.85,pos.y));
  }
  float distanceFade=1.-exp(-.038*hit);
  col=mix(col,vec3(.405,.555,.534),distanceFade*.59*uFx.x);
  if(surf!=2){col*=.77+.23*smoothstep(.0,2.1,pos.y);}
  // Hanging incandescent lamps recede toward the arch. A little light travels through the rain.
  for(int i=0;i<5;i++){
    float j=float(i);float z=2.9+j*2.38-eye.z;
    vec2 lamp=vec2((-.22+.2*sin(j*1.8)-eye.x)*1.52/z+.035,(3.22-eye.y)*1.52/z+.075);
    float size=1.52/z;
    col+=vec3(.91,.52,.16)*bell(p-lamp,vec2(.19*size))*.55*uFx.x;
    col=mix(col,vec3(.155,.178,.152),rectF(p-lamp-vec2(0.,.101*size),vec2(.151,.048)*size));
    col=mix(col,vec3(1.,.885,.61),ovalF(p-lamp,vec2(.075,.092)*size));
    float lineY=lamp.y+.16*size+.035*(p.x-lamp.x)*(p.x-lamp.x);
    col=mix(col,vec3(.111,.186,.189),(1.-smoothstep(.0012,.003,abs(p.y-lineY)))*.84);
  }
  vec2 origin=vec2(-.84+.158*t,-.485+.026*t);
  float sc=.91-.034*t;
  vec2 actor=(p-origin)/sc;
  vec2 reflection=vec2(actor.x,-actor.y-.32);
  col=mix(col,vec3(.08,.155,.163),walker(reflection,t)*.36*step(actor.y,-.16));
  col=mix(col,vec3(.056,.104,.118)+vec3(.048,.059,.038)*smoothstep(-.25,.10,actor.x),walker(actor,t));
  float rim=ovalF(actor-vec2(0.,.448+.012*sin(t*5.)),vec2(.287,.160))-ovalF(actor-vec2(0.,.443+.012*sin(t*5.)),vec2(.284,.158));
  col+=vec3(.29,.37,.32)*max(0.,rim)*step(.53,actor.y);
  return col;
}
vec3 bootShot(vec2 p,float t) {
  vec3 col=mix(vec3(.164,.299,.326),vec3(.415,.489,.426),smoothstep(-.3,.73,p.y));
  vec2 bg=vec2(p.x*2.2+t*.46,p.y*2.2+.15);
  col=mix(col,wallF(bg,1.),.56*smoothstep(-.22,.0,p.y));
  col=mix(col,wetGround(vec2(p.x*2.5+t*.52,(p.y+.51)*4.5),t)+vec3(.045,.064,.06),1.-smoothstep(-.12,-.03,p.y));
  col+=vec3(.25,.168,.054)*bell(p-vec2(.55,.27),vec2(.83,.72));
  for(int i=0;i<2;i++) {
    float phase=(t-6.4)*3.926991+float(i)*3.141593;
    float hipX=float(i)*.09-.09;
    float x=hipX+.43*sin(phase);
    float lift=.25*max(0.,-cos(phase));
    vec2 foot=vec2(x,-.45+lift);
    vec2 q=p-foot;
    float limb=lineF(p,vec2(hipX,.98),vec2(x-.08,.27+lift),.128);
    limb=max(limb,lineF(p,vec2(x-.08,.27+lift),foot+vec2(-.04,.11),.110));
    float coat=rectF(vec2(p.x-hipX+.05*(p.y-.63),p.y-.79),vec2(.159,.40));
    vec3 cloth=mix(vec3(.072,.123,.142),vec3(.171,.205,.204),float(i)*.73);
    col=mix(col,cloth*(.8+.24*noiseF(p*vec2(40.,4.))),max(limb,coat));
    float boot=rectF(q-vec2(-.061,.135),vec2(.115,.145));
    boot=max(boot,ovalF(q-vec2(.076,.014),vec2(.26,.091)));
    float outsole=rectF(q-vec2(.07,-.043),vec2(.243,.029));
    boot=max(boot,outsole);
    vec3 leather=vec3(.108,.126,.126)+vec3(.19,.137,.076)*bell(q-vec2(.11,.054),vec2(.20,.055));
    col=mix(col,leather*(.88+.16*noiseF(q*68.)),boot);
    col=mix(col,vec3(.30,.273,.207),outsole*rectF(vec2(0.,q.y+.029),vec2(1.,.011)));
    for(int j=0;j<3;j++){
      float k=float(j);
      col=mix(col,vec3(.47,.422,.309),lineF(q,vec2(-.063,.092+.048*k),vec2(.026,.122+.043*k),.005));
    }
    float impact=fract((t-6.4)/1.6+float(i)*.5);float age=impact*1.6;
    vec2 ring=(p-vec2(hipX+.12+(age*.37),-.539))*vec2(1.,3.5);
    float ripple=1.-smoothstep(.002,.012,abs(length(ring)-(.04+age*.47)));
    col+=vec3(.23,.32,.31)*ripple*(1.-smoothstep(.03,.64,age));
  }
  return col;
}
vec3 doorShot(vec2 p,float t) {
  float push=1.+.025*(t-12.);
  vec2 q=p/push+vec2(.0,1.13);
  float opening=smoothstep(13.85,16.14,t);
  vec3 col=masonry(q*2.4,vec3(.26,.36,.36));
  col+=vec3(.28,.139,.038)*bell(q-vec2(.72,1.66),vec2(.72,1.1));
  // Dressed stone jambs, oil-varnished timber and an engraved round brass lock.
  float outside=archF(q,.66,2.13);
  col=mix(col,vec3(.52,.494,.39)*(.81+.25*noiseF(q*20.)),outside);
  col=mix(col,vec3(.165,.202,.181),archF(q-vec2(0.,.035),.603,2.02));
  float interior=archF(q-vec2(0.,.062),.565,1.946);
  vec3 room=mix(vec3(.75,.435,.197),vec3(.997,.822,.54),smoothstep(.05,1.86,q.y));
  room+=vec3(.10,.072,.037)*bell(q-vec2(.16,1.17),vec2(.40,.64));
  
  // A room beyond the threshold: blue dawn through a transom, a wooden shelf, and the last key.
  room*=.90+.12*mottled(q*vec2(13.,3.));
  float paperStripe=1.-smoothstep(.020,.067,abs(fract(q.x*18.+.11*sin(q.y*10.))-.5));
  room-=vec3(.040,.035,.026)*paperStripe;
  vec2 inner=q-vec2(.48,1.24);
  float casement=rectF(inner,vec2(.218,.378));
  room=mix(room,vec3(.42,.265,.15),casement);
  room=mix(room,mix(vec3(.59,.756,.728),vec3(.315,.554,.58),smoothstep(-.3,.32,inner.y)),rectF(inner,vec2(.186,.346)));
  float mullion=max(rectF(vec2(inner.x,inner.y),vec2(.011,.35)),rectF(inner-vec2(0.,.10),vec2(.197,.012)));
  room=mix(room,vec3(.48,.319,.19),mullion);
  room=mix(room,vec3(.881,.662,.398),rectF(inner+vec2(0.,.39),vec2(.249,.021)));
  float rail=rectF(q-vec2(-.18,1.54),vec2(.186,.038));
  room=mix(room,vec3(.45,.28,.154),rail);
  room=mix(room,vec3(.40,.247,.131),rectF(q-vec2(.0,.76),vec2(.65,.016)));
  room=mix(room,vec3(.586,.386,.204),rectF(q-vec2(0.,.35),vec2(.70,.35)));
  float woodTrim=rectF(vec2(mod(q.x+.17,.24)-.12,q.y-.36),vec2(.093,.27));
  room=mix(room,vec3(.48,.304,.164)*(.85+.14*noiseF(q*vec2(74.,2.))),woodTrim);
  room=mix(room,vec3(.92,.662,.34),rectF(q-vec2(.0,.74),vec2(.65,.014)));
  float keyBob=.012*sin((t-14.)*2.);
  vec2 key=q-vec2(-.06+keyBob,1.29);
  float hook=lineF(q,vec2(-.063,1.56),vec2(-.06+keyBob,1.37),.004);
  float bow=clamp(ovalF(key-vec2(0.,.055),vec2(.053,.062))-ovalF(key-vec2(0.,.056),vec2(.032,.038)),0.,1.);
  float ward=max(lineF(key,vec2(.004,-.001),vec2(.036,-.184),.011),rectF(key-vec2(.057,-.159),vec2(.030,.014)));
  ward=max(ward,rectF(key-vec2(.073,-.177),vec2(.010,.026)));
  room=mix(room,vec3(.394,.251,.129),max(hook,max(bow,ward)));
  room+=vec3(.239,.164,.057)*lineF(key,vec2(-.017,.103),vec2(.010,.103),.005);
  float stairs=1.-smoothstep(.015,.080,abs(fract(q.y*14.)-.4));
  room=mix(room,vec3(.36,.24,.138),stairs*(1.-smoothstep(.06,.32,q.y)));

  float panelWidth=1.132*(1.-opening*.89);
  float panelL=-.566;
  float u=(q.x-panelL)/panelWidth;
  vec2 panel=vec2(u,q.y);
  float grain=noiseF(panel*vec2(112.,3.))*.13+.85;
  vec3 wood=mix(vec3(.24,.141,.083),vec3(.495,.295,.151),mottled(panel*vec2(9.,1.4)))*grain;
  float recessed=rectF(panel-vec2(.5,.70),vec2(.395,.48));
  wood=mix(wood,wood*.52,recessed);
  wood=mix(wood,vec3(.362,.216,.112)*grain,rectF(panel-vec2(.50,.70),vec2(.371,.447)));
  float fan=ovalF((panel-vec2(.5,1.51))*vec2(1.24,.87),vec2(.51,.49))*step(1.46,q.y);
  wood=mix(wood,vec3(.79,.572,.307)*(.76+.24*noiseF(panel*vec2(22.,6.))),fan);
  for(int i=0;i<5;i++){
    float a=float(i)*.785398;
    wood=mix(wood,vec3(.28,.212,.139),fan*lineF(panel,vec2(.5,1.46),vec2(.5+.66*cos(a),1.46+.68*sin(a)),.010));
  }
  float brass=rectF(panel-vec2(.84,1.),vec2(.037,.113))+ovalF(panel-vec2(.84,1.09),vec2(.054,.061));
  wood=mix(wood,vec3(.71,.50,.248)*(.82+.18*cos(panel.x*66.)),min(1.,brass));
  wood=mix(wood,vec3(.136,.107,.076),ovalF(panel-vec2(.84,1.01),vec2(.011,.020)));
  wood=mix(wood,vec3(.92,.656,.325),lineF(panel,vec2(.854,1.085),vec2(.921,1.09-.047*sin(clamp((t-13.42)*4.,0.,3.14159))),.014));
  room=mix(room,wood,step(0.,u)*step(u,1.));
  col=mix(col,room,interior);
  float lamp=bell(q-vec2(.88,1.73),vec2(.132,.154));
  col+=vec3(.59,.34,.125)*lamp;
  vec2 sconce=q-vec2(.88,1.72);
  col=mix(col,vec3(.19,.235,.206),rectF(sconce+vec2(0.,.095),vec2(.019,.067)));
  col=mix(col,vec3(.265,.271,.207),rectF(sconce,vec2(.068,.093)));
  col=mix(col,vec3(.98,.822,.53),rectF(sconce,vec2(.052,.071)));
  col=mix(col,vec3(.29,.30,.22),rectF(sconce-vec2(0.,.105),vec2(.077,.016)));
  col=mix(col,vec3(.49,.49,.35),rectF(sconce,vec2(.005,.074)));
  float groove=1.-smoothstep(.004,.013,abs(q.y-.38));
  col=mix(col,vec3(.18,.26,.255),groove*(1.-outside));
  vec2 tag=q-vec2(-.85,1.32);
  col=mix(col,vec3(.59,.495,.322),rectF(tag,vec2(.121,.079)));
  col=mix(col,vec3(.18,.263,.249),rectF(tag,vec2(.111,.069)));
  float numeral=max(lineF(tag,vec2(-.054,.026),vec2(-.032,.049),.006),lineF(tag,vec2(-.032,.049),vec2(-.032,-.041),.006));
  numeral=max(numeral,max(lineF(tag,vec2(.012,.045),vec2(.072,.045),.006),lineF(tag,vec2(.072,.045),vec2(.028,-.042),.006)));
  col=mix(col,vec3(.895,.803,.605),numeral);
  return col;
}
void main() {
  float aspect=uResolution.x/max(1.,uResolution.y);
  vec2 p=(vUv-.5)*2.*vec2(aspect,1.);
  float t=clamp(uTime,0.,18.);
  vec3 c;
  if(t<6.) c=alley(p,t);
  else if(t<12.) c=bootShot(p,t);
  else c=doorShot(p,t);
  float rain=.58*rainF(p,t,29.)+.40*rainF(p+.23,t+.13,47.);
  c+=vec3(.25,.33,.32)*rain*uFx.y*(1.-smoothstep(13.2,15.6,t));
  float vign=1.-.17*dot(vUv-.5,vUv-.5)*2.;
  c*=vign;
  float mono=dot(c,vec3(.25,.58,.17));
  if(uA.x>.5 && uA.x<1.5)c=mix(vec3(.018,.034,.04),vec3(.92,.945,.925),smoothstep(.055,.85,mono));
  if(uA.x>=1.5)c=c*vec3(1.095,.985,.86)+vec3(.014,.005,.0);
  c+=(hsh(floor(vUv*uResolution*.82)+floor(t*12.))-.5)*.022;
  ink=vec4(clamp(c,0.,1.),1.);
}`,E=18,K=24,Nt=["Natural","Suspense","Calm"],Ne=[{key:"step",name:"Steps",tint:"#dfb884"},{key:"rain",name:"Rain",tint:"#76b3b5"},{key:"door",name:"Door",tint:"#d68f79"}],Pe=[{key:"stone",track:"step",name:"Wet stone",length:.32},{key:"boot",track:"step",name:"Heavy boot",length:.49},{key:"felt",track:"step",name:"Soft sole",length:.28},{key:"drizzle",track:"rain",name:"Drizzle",length:6},{key:"rainfall",track:"rain",name:"Under the eaves",length:6},{key:"storm",track:"rain",name:"Downpour",length:6},{key:"latch",track:"door",name:"Latch",length:.42},{key:"hinge",track:"door",name:"Rusty hinge",length:2.4},{key:"wood",track:"door",name:"Wooden door",length:1.6}],Z=Object.fromEntries(Pe.map(t=>[t.key,t])),To=t=>typeof t=="string"&&/^local-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t),St=96,Ao=[0,3,6,9,12,15,18],qo=["Passage","Footsteps","Threshold"],Ue=(t,l,n)=>Math.min(n,Math.max(l,t));function tt(t){return Ue(Math.round((Number(t)||0)*K)/K,0,E)}function Ke(t){return Math.min(E-1/K,tt(t))}function Ze(t){const l=Math.round(tt(t)*K);return String(Math.floor(l/K)).padStart(2,"0")+"·"+String(l%K).padStart(2,"0")}function Mo(t){const l=[],n=(a,r,i)=>l.push({id:t+"-"+l.length,sample:a,time:Ke(r),gain:i}),s=[6.4,7.2,8,8.8,9.6,10.4,11.2];return t===1?([0,6,12].forEach((a,r)=>n("storm",a,r===2?.47:.81)),[2.15,3.29,4.15,...s].forEach((a,r)=>n("boot",a,r<3?.39:.78)),n("latch",13.5,.92),n("hinge",14,.91)):t===2?([0,6,12].forEach((a,r)=>n("drizzle",a,r===2?.23:.46)),s.forEach((a,r)=>n("felt",a,.47+r*.023)),n("latch",13.5,.36),n("wood",14,.55)):([0,6,12].forEach((a,r)=>n("rainfall",a,r===2?.35:.6)),s.forEach((a,r)=>n("stone",a,.59+r*.032)),n("latch",13.5,.78),n("wood",14,.72)),l}function kt(t){let l;try{l=JSON.parse(t?.getItem("clarity-foley-v1")||"null")}catch{}return{mood:Number.isInteger(l?.mood)?Ue(l.mood,0,2):0,scores:Nt.map((n,s)=>{const a=l?.scores?.[s];if(!Array.isArray(a))return Mo(s);const r=new Set;return a.slice(0,St).filter(i=>!i||typeof i.id!="string"||!i.id||r.has(i.id)||!Object.hasOwn(Z,i.sample)&&!To(i.sample)||!Number.isFinite(i.time)||!Number.isFinite(i.gain)?!1:(r.add(i.id),!0)).map(i=>({id:i.id,sample:i.sample,time:Ke(i.time),gain:Ue(i.gain,0,1)}))})}}function Lo(t,l,n){try{return t?.setItem("clarity-foley-v1",JSON.stringify({mood:l,scores:n})),!0}catch{return!1}}const Ro=22050;let me;function ot(){return me||(me=new Promise((t,l)=>{const n=indexedDB.open("clarity-foley-files",1);n.onupgradeneeded=()=>{n.result.createObjectStore("library",{keyPath:"key"}),n.result.createObjectStore("recordings")},n.onerror=()=>l(n.error),n.onsuccess=()=>{n.result.onversionchange=()=>{n.result.close(),me=null},t(n.result)}}).catch(t=>{throw me=null,t}),me)}async function Tt(t,l){const n=await ot();return new Promise((s,a)=>{const r=n.transaction(t),i=l?r.objectStore(t).get(l):r.objectStore(t).getAll();r.oncomplete=()=>s(i.result),r.onabort=()=>a(r.error)})}const jo=()=>Tt("library");async function zo(t){const l=await Tt("recordings",t);if(!l?.length)throw new Error("No audio was found in the file.");return Float32Array.from(l,n=>n/32768)}async function Do(t,l){const n=await ot();return new Promise((s,a)=>{const r=n.transaction(["library","recordings"],"readwrite");r.objectStore("library").add(t),r.objectStore("recordings").add(l,t.key),r.oncomplete=s,r.onabort=()=>a(r.error)})}function Oo(t,l,n){if(!t.length||!t.numberOfChannels||!Number.isFinite(t.sampleRate)||t.sampleRate<=0||!Ne.some(u=>u.key===n))throw new Error("Not a valid recording.");const s=Math.min(Ro,t.sampleRate),a=t.sampleRate/s,r=Math.min(t.length,Math.floor(E*t.sampleRate)),i=new Int16Array(Math.max(1,Math.floor(r/a))),v=Array.from({length:t.numberOfChannels},(u,g)=>t.getChannelData(g));for(let u=0;u<i.length;u++){const g=Math.floor(u*a),x=Math.min(r,Math.max(g+1,Math.floor((u+1)*a)));let f=0;for(const R of v)for(let w=g;w<x;w++)f+=R[w];i[u]=Math.round(Math.max(-1,Math.min(1,f/((x-g)*v.length)))*32767)}return{pcm:i,key:"local-"+crypto.randomUUID(),name:Array.from(l.name||"Recording").slice(0,120).join(""),track:n,sampleRate:s,length:i.length/s}}async function Io(t){const l=await ot();return new Promise((n,s)=>{const a=l.transaction(["library","recordings"],"readwrite");a.objectStore("library").delete(t),a.objectStore("recordings").delete(t),a.oncomplete=n,a.onabort=()=>s(a.error)})}const At=22050,et=new Map;function Bo(t){const l=t==="storm",n=t==="drizzle",s=[{wave:"noise",seed:l?112:183,time:6,attack:.045,release:.09,volume:n?.095:l?.4:.22,highpass:n?3600:700,filter:n?6750:5100},{wave:"noise",seed:77,freq:l?145:240,time:6,attack:.12,release:.14,volume:n?.024:l?.19:.075,filter:l?310:565}];let a=n?963:l?691:356;const r=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296),i=n?42:l?155:95;for(let v=0;v<i;v++){const u=r()*5.91,g=900+r()*2500,x=.04+r()*(l?.12:.16);s.push({wave:"sine",freq:[g,g*1.55],at:u,time:.018+r()*.035,attack:.001,release:.045,volume:x}),v%3===0&&s.push({wave:"noise",seed:v+2,at:u,time:.019,attack:.001,release:.018,volume:x,filter:4200})}return{time:6,layers:s}}function Po(t){const l=t==="boot"?1.2:t==="felt"?.57:.91,n=Z[t].length;return{time:n,layers:[{wave:"sine",freq:[t==="boot"?120:170,44],time:n*.7,attack:.005,release:n*.63,volume:.64*l},{wave:"noise",seed:23,time:.1,highpass:t==="felt"?140:640,filter:t==="felt"?950:4100,attack:.003,release:.09,volume:.56*l},{wave:"noise",seed:83,at:.074,time:n-.081,filter:[t==="stone"?5e3:2200,620],highpass:310,attack:.018,release:n*.46,volume:(t==="stone"?.52:.35)*l},{wave:"sine",freq:[345,80],at:.073,time:.067,release:.06,volume:.18*l}]}}function Uo(t){return t==="latch"?{time:.42,layers:[{wave:"noise",seed:64,filter:4800,time:.052,attack:.001,release:.049,volume:.8},{freq:[2700,1660],time:.08,attack:.001,release:.078,volume:.4},{freq:[1050,290],at:.119,time:.15,attack:.002,release:.145,volume:.48},{wave:"noise",seed:14,at:.12,time:.1,highpass:1400,filter:5500,release:.09,volume:.43}]}:t==="hinge"?{time:2.4,layers:[{wave:"saw",freq:[132,213],time:2.25,attack:.19,release:.46,filter:[480,1220],vibrato:[1.6,5.1],volume:.22},{wave:"triangle",freq:[279,696],at:.12,time:2.08,attack:.19,release:.47,vibrato:[.7,7.4],volume:.2},{wave:"noise",freq:[750,1200],seed:8,at:.25,time:1.65,attack:.18,release:.41,filter:1100,volume:.13},{wave:"noise",seed:3,at:2.22,time:.15,filter:[2100,120],release:.14,volume:.52}]}:{time:1.6,layers:[{wave:"triangle",freq:[135,111],at:.06,time:1.08,attack:.12,release:.32,vibrato:[.5,8.2],volume:.18},{wave:"noise",seed:71,time:1.17,attack:.09,release:.34,filter:[1190,400],volume:.29},{freq:[97,43],at:1.19,time:.38,attack:.004,release:.36,volume:.74},{wave:"noise",seed:7,at:1.19,time:.16,filter:[2410,280],release:.155,volume:.54}]}}function qt(t){if(!et.has(t)){const l=Z[t].track;et.set(t,No(l==="rain"?Bo(t):l==="step"?Po(t):Uo(t),At))}return et.get(t)}function Mt(t){const n=[];for(let a=0;a<56;a++){const r=Math.floor(a*t.length/56),i=Math.max(r+1,Math.floor((a+1)*t.length/56));let v=0;for(let u=r;u<i;u++){const g=t[u];v+=g*g}n.push(Math.sqrt(v/(i-r)))}const s=Math.max(.001,...n);return n.map((a,r)=>{const i=1+7*a/s;return"M"+(2*r+1)+" "+(9-i).toFixed(1)+"v"+(2*i).toFixed(1)}).join(" ")}const Ko=t=>Mt(qt(t)),Xo=Object.fromEntries(Pe.map(t=>[t.key,Ko(t.key)]));function Ho(t=ko,l=()=>{}){const n=t.bus("foley-room"),s=new Map,a=new Map;let r=null,i=null,v=!1,u=0;const g=new Map,x=new Map,f=new Set;function R(d){g.set(d.key,d)}function w(d,I,B){return v||s.set(d,t.sound(I,{name:"foley-"+d,bus:n.name,sampleRate:B,gap:0,voices:96})),s.get(d)}function S(d){if(s.has(d))return s.get(d);if(Object.hasOwn(Z,d))return w(d,qt(d),At);const I=g.get(d);return I&&!f.has(d)&&!x.has(d)&&x.set(d,zo(d).then(B=>w(d,B,I.sampleRate)).catch(()=>{f.add(d),v||l()}).finally(()=>x.delete(d))),null}function O(){for(const d of a.values())d.stop(.012);a.clear()}function k(){u++,r?.stop(.025),r=null,O()}function T(){return t.state==="running"?Promise.resolve():(i||(i=t.unlock().finally(()=>{i=null})),i)}function ee(d,I,B,_){if(n.muted=_,!B||_||v||I>=E){O();return}if(t.state!=="running")return;const ue=new Set;for(const A of d){const q=I-A.time,X=(Z[A.sample]||g.get(A.sample))?.length;if(!(!X||q<0||q>=X||A.gain===0)&&(ue.add(A.id),!a.has(A.id))){const ve=S(A.sample);ve&&a.set(A.id,ve.play({offset:q,volume:A.gain,fadeIn:q>.045?.012:0}))}}for(const[A,q]of a)ue.has(A)||(q.stop(.014),a.delete(A))}async function pe(d,I=.8){k();const B=u;if(await T(),v||B!==u||n.muted)return;f.delete(d);const _=S(d)||await x.get(d);_&&!v&&B===u&&!n.muted&&(r=_.play({volume:I,fadeIn:.004}))}async function Xe(d){if(await T(),!t.context)throw new Error("The audio device could not open.");return t.context.decodeAudioData(await d.arrayBuffer())}return{sync:ee,silence:k,unlock:T,audition:pe,decode:Xe,register:R,warm:S,forget(d){g.delete(d),s.delete(d),f.delete(d)},setMuted(d){n.muted=d,d&&k()},dispose(){v=!0,k()}}}function $o({children:t}={}){return bo(()=>{const l=kt(window.localStorage),n=Ho(void 0,()=>{i.set("The local recording could not be read.")});let s=!1;const a=P([]),r=P("step"),i=P(""),v=P(!1),u=se(()=>({...Z,...Object.fromEntries(a.get().map(e=>[e.key,e]))})),g=P(l.scores),x=P(l.mood),f=P(2.5),R=P(!1),w=P(""),S=P("stone"),O=P(""),k=se(()=>g.get()[x.get()]),T=se(()=>k.get().find(e=>e.id===w.get())),ee=se(()=>u.get()[T.get()?.sample||S.get()]||Z.stone),pe=se(()=>g.get().some(e=>e.some(o=>o.sample===S.get()))),Xe=se(()=>Math.min(2,Math.floor(f.get()/6)));let d=0,I=0,B=null,_=null;function ue(){Lo(localStorage,x.get(),g.get())||O.set("This browser could not save the mix.")}function A(e){g.set(g.get().map((o,c)=>c===x.get()?e:o)),ue()}function q(){R.set(!1),n.silence()}function X(){R.get()&&(f.set(Math.min(E,d+(performance.now()-I)/1e3)),n.sync(k.get(),f.get(),!0,de.get()),f.get()>=E&&q())}function ve(e,o){q(),de.get()&&Ft(!0),n.audition(e,o).catch(()=>{O.set("The audio device could not open.")})}function nt(e){w.set(""),S.set(e),r.set(u.get()[e].track),ve(e,.8),O.set("")}function at(e){const o=new Map(a.get().map(c=>[c.key,c]));for(const c of e)o.set(c.key,c),n.register(c);a.set([...o.values()])}async function Lt(e){const o=e.files?.[0];if(e.value="",!o||v.get())return;if(o.size>32*1024*1024){i.set("Choose an audio file of 32 MB or less.");return}const c=r.get();v.set(!0),i.set("Opening the audio file…");try{let m;try{m=Oo(await n.decode(o),o,c)}catch{s||i.set("The audio file could not open. Choose a supported audio file.");return}if(s)return;const{pcm:M,...b}=m;if(b.wave=Mt(M),await Do(b,M),s)return;at([b]),w.set(""),S.set(b.key),q(),O.set(""),i.set(b.name+" · "+b.length.toLocaleString("en-GB",{maximumFractionDigits:2})+" s · "+Ne.find(y=>y.key===c).name)}catch{s||i.set("The file could not be saved to the local library. Check the browser’s storage.")}finally{s||v.set(!1)}}async function Rt(){const e=a.get().find(o=>o.key===S.get());if(!(!e||v.get())){if(pe.get()||kt(localStorage).scores.some(o=>o.some(c=>c.sample===e.key))){i.set("This recording is used in a mix.");return}v.set(!0);try{if(await Io(e.key),s)return;q(),n.forget(e.key),a.set(a.get().filter(o=>o.key!==e.key)),S.get()===e.key&&(w.set(""),S.set(Pe.find(o=>o.track===e.track).key)),i.set(e.name+" was removed from the library.")}catch{s||i.set("The recording could not be removed from the library.")}finally{s||v.set(!1)}}}function ct(e){if(e.button!==0)return;const o=e.currentTarget.getBoundingClientRect();H((e.clientX-o.left)*E/o.width),_={kind:"scrub",left:o.left,width:o.width,pointer:e.pointerId},e.currentTarget.setPointerCapture(e.pointerId)}function jt(e,o){if(e.button!==0)return;const c=e.currentTarget.parentElement.getBoundingClientRect().width;Te(o),e.currentTarget.focus({preventScroll:!0}),_={kind:"cue",x:e.clientX,width:c,time:f.get(),pointer:e.pointerId},e.currentTarget.setPointerCapture(e.pointerId)}function lt(e){!_||_.pointer!==e.pointerId||(_.kind==="scrub"?H((e.clientX-_.left)*E/_.width):Math.abs(e.clientX-_.x)>=2&&Ae("time",_.time+(e.clientX-_.x)*E/_.width))}function Se(e){e.pointerId===_?.pointer&&(_=null)}function rt(e){Eo.peek()||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.("input,select,textarea")||(e.code==="Space"&&e.target.tagName!=="BUTTON"&&(e.preventDefault(),e.repeat||He()),(e.key==="ArrowLeft"||e.key==="ArrowRight")&&(e.preventDefault(),H(f.get()+(e.key==="ArrowRight"?1:-1)*(e.shiftKey?1:1/K))),(e.key==="Home"||e.key==="End")&&(e.preventDefault(),H(e.key==="Home"?0:E)),(e.key==="Delete"||e.key==="Backspace")&&e.target.closest?.(".fy-clip")&&(e.preventDefault(),Ge()))}function it(){n.setMuted(de.get()),R.get()&&!de.get()&&(n.unlock().catch(()=>{}),X())}function st(){document.hidden&&q()}function H(e){q(),f.set(tt(e))}function He(){if(R.get()){X(),q();return}f.get()>=E&&f.set(0),localStorage.getItem("clarity-sound")===null&&Ft(!0),n.silence(),de.get()||n.unlock().catch(()=>{}),d=f.get(),I=performance.now(),R.set(!0),X()}function dt(e){!Number.isInteger(e)||e<0||e>2||x.get()===e||(n.silence(),w.set(""),x.set(e),O.set(""),ue(),R.get()&&X())}function Te(e){const o=k.get().find(c=>c.id===e);o&&(w.set(e),S.set(o.sample),r.set(u.get()[o.sample].track),H(o.time),O.set(""))}function mt(){if(k.get().length>=St){O.set("This mix is full. Remove an effect before adding a new sound.");return}const e={id:crypto.randomUUID(),sample:ee.get().key,time:Ke(f.get()),gain:T.get()?.gain??.75};A([...k.get(),e]),Te(e.id)}function Ae(e,o){if(!T.get()||o===""||o==null)return;const c={...T.get()};if(e==="time"&&Number.isFinite(Number(o)))c.time=Ke(o);else if(e==="gain"&&Number.isFinite(Number(o)))c.gain=Ue(Number(o),0,1);else if(e==="sample"&&u.get()[o]?.track===ee.get().track)c.sample=o;else return;c[e]!==T.get()[e]&&(q(),A(k.get().map(m=>m.id===c.id?c:m)),S.set(c.sample),e==="time"&&f.set(c.time))}function Ge(){T.get()&&(q(),A(k.get().filter(e=>e.id!==w.get())),w.set(""),O.set(""))}const zt=document.createTextNode("The Foley "),Dt=document.createTextNode("Room"),pt=document.createElement("em");pt.appendChild(Dt);const We=document.createElement("h1");We.appendChild(zt),We.appendChild(pt);const Ot=document.createTextNode("Sound design"),ut=document.createElement("span");ut.appendChild(Ot);const It=$(()=>Nt,null,(e,o)=>{const c=F(()=>e.get()),m=document.createElement("button");return m.addEventListener("click",M=>{dt(o.get())}),p(()=>{C(m,"aria-pressed",x.get()===o.get()?"true":"false")}),m.appendChild(c),D(m)}),te=document.createElement("div");te.className="fy-moods",te.setAttribute("role","group"),te.setAttribute("aria-label","Sound design"),te.appendChild(ut),te.appendChild(It);const qe=document.createElement("header");qe.className="fy-head",qe.appendChild(We),qe.appendChild(te);const Bt=Fo({shader:So,clock:f,a:[0,0,0,0],label:"The short film The Last Key"}),Pt=document.createTextNode("SHORT FILM"),vt=document.createElement("span");vt.appendChild(Pt);const Ut=document.createTextNode("The Last Key"),ft=document.createElement("h2");ft.appendChild(Ut);const Me=document.createElement("div");Me.className="fy-film-caption",Me.appendChild(vt),Me.appendChild(ft);const Kt=F(()=>qo[Xe.get()]),Ye=document.createElement("span");Ye.className="fy-shot",Ye.appendChild(Kt);const fe=document.createElement("div");fe.className="fy-screen",fe.appendChild(Bt),fe.appendChild(Me),fe.appendChild(Ye);const Xt=F(()=>R.get()?"Ⅱ":"▶"),Je=document.createElement("span");Je.setAttribute("aria-hidden","true"),Je.appendChild(Xt);const Ht=document.createTextNode(" "),Gt=F(()=>R.get()?"Pause":"Play the film"),oe=document.createElement("button");oe.className="fy-play",oe.addEventListener("click",e=>{He()}),oe.appendChild(Je),oe.appendChild(Ht),oe.appendChild(Gt);const Wt=document.createTextNode("↤"),ne=document.createElement("button");ne.className="fy-back",ne.setAttribute("title","Back to the start"),ne.setAttribute("aria-label","Back to the start"),ne.addEventListener("click",e=>{H(0)}),ne.appendChild(Wt);const G=document.createElement("input");G.setAttribute("type","range"),G.setAttribute("aria-label","Film position"),G.setAttribute("min","0"),C(G,"max",E),C(G,"step",1/K),p(()=>{Ee(G,"value",f.get())}),G.addEventListener("input",e=>{H(e.target.value)});const Yt=F(()=>Ze(f.get())),Jt=document.createTextNode(" "),$t=document.createTextNode("/ 18·00"),ht=document.createElement("small");ht.appendChild($t);const he=document.createElement("output");he.className="fy-clock",he.appendChild(Yt),he.appendChild(Jt),he.appendChild(ht);const ae=document.createElement("div");ae.className="fy-transport",ae.appendChild(oe),ae.appendChild(ne),ae.appendChild(G),ae.appendChild(he);const ge=document.createElement("section");ge.className="fy-screening",ge.setAttribute("aria-label","Film monitor"),ge.appendChild(fe),ge.appendChild(ae);const Qt=document.createTextNode("Sound bank"),gt=document.createElement("h2");gt.appendChild(Qt);const Vt=document.createTextNode("MONO"),yt=document.createElement("span");yt.appendChild(Vt);const Le=document.createElement("div");Le.className="fy-case-head",Le.appendChild(gt),Le.appendChild(yt);const Zt=document.createTextNode("Pick a sound and listen, then put it in its place in the film."),bt=document.createElement("p");bt.appendChild(Zt);const eo=$(()=>Ne,e=>e?.key,(e,o)=>{const c=F(()=>e.get().name),m=document.createElement("span");m.appendChild(c);const M=$(()=>Pe.filter(N=>N.track===e.get().key),N=>N?.key,(N,h)=>{const re=F(()=>N.get().name),j=document.createElement("button");return p(()=>Ve(j,S.get()===N.get().key?"active":"")),p(()=>{C(j,"aria-label","Listen to "+N.get().name)}),p(()=>{C(j,"title","Listen to "+N.get().name)}),j.addEventListener("click",J=>{nt(N.get().key)}),j.appendChild(re),D(j)}),b=document.createElement("div");b.appendChild(M);const y=document.createElement("div");return y.className="fy-sample-row",p(()=>ke(y,"--tint:"+e.get().tint)),y.appendChild(m),y.appendChild(b),D(y)}),$e=document.createElement("div");$e.className="fy-library",$e.appendChild(eo);const to=document.createTextNode("Add a sound of your own"),xt=document.createElement("span");xt.appendChild(to);const W=document.createElement("input");W.className="fy-file",W.setAttribute("type","file"),W.setAttribute("aria-label","Add a sound of your own"),W.setAttribute("accept","audio/*,.wav,.mp3,.m4a,.aac,.ogg,.flac,.aif,.aiff,.webm"),p(()=>{v.get()?W.setAttribute("disabled",""):W.removeAttribute("disabled")}),W.addEventListener("change",e=>{Lt(e.target)});const Re=document.createElement("label");Re.className="fy-import-file",Re.appendChild(xt),Re.appendChild(W);const oo=$(()=>Ne,e=>e?.key,(e,o)=>{const c=F(()=>e.get().name),m=document.createElement("option");return p(()=>{Ee(m,"value",e.get().key)}),m.appendChild(c),D(m)}),Q=document.createElement("select");Q.appendChild(oo),Q.setAttribute("aria-label","Track for the recording"),p(()=>{Ee(Q,"value",r.get())}),p(()=>{v.get()?Q.setAttribute("disabled",""):Q.removeAttribute("disabled")}),Q.addEventListener("change",e=>{r.set(e.target.value)});const je=document.createElement("div");je.className="fy-import-controls",je.appendChild(Re),je.appendChild(Q);const no=Fe(()=>a.get().length>0,()=>{const e=$(()=>a.get(),c=>c?.key,(c,m)=>{const M=F(()=>c.get().name),b=document.createElement("button");return p(()=>Ve(b,"fy-personal-sample"+(S.get()===c.get().key?" active":""))),p(()=>{C(b,"data-sample",c.get().key)}),p(()=>{C(b,"aria-label",c.get().name+" dinle")}),p(()=>{C(b,"aria-pressed",S.get()===c.get().key?"true":"false")}),b.addEventListener("click",y=>{nt(c.get().key)}),b.appendChild(M),D(b)},a),o=document.createElement("div");return o.className="fy-personal",o.setAttribute("aria-label","Your sounds"),o.appendChild(e),D(o)}),ao=Fe(()=>!!ee.get().wave,()=>{const e=document.createTextNode("Remove from the library"),o=document.createElement("button");return o.className="fy-forget",p(()=>{v.get()||pe.get()?o.setAttribute("disabled",""):o.removeAttribute("disabled")}),p(()=>{C(o,"title",pe.get()?"First remove this recording’s effects from the mixes.":"Delete the local recording")}),o.addEventListener("click",c=>{Rt()}),o.appendChild(e),D(o)}),co=Fe(()=>i.get(),()=>{const e=F(()=>i.get()),o=document.createElement("p");return o.className="fy-import-status",o.setAttribute("role","status"),o.appendChild(e),D(o)}),ce=document.createElement("div");ce.className="fy-import",ce.appendChild(je),ce.appendChild(no),ce.appendChild(ao),ce.appendChild(co);const lo=document.createTextNode("＋ Add effect "),ro=F(()=>Ze(f.get())),wt=document.createElement("span");wt.appendChild(ro);const ye=document.createElement("button");ye.className="fy-add",ye.addEventListener("click",e=>{mt()}),ye.appendChild(lo),ye.appendChild(wt);const Y=document.createElement("aside");Y.className="fy-case",Y.setAttribute("aria-label","Sound bank"),Y.appendChild(Le),Y.appendChild(bt),Y.appendChild($e),Y.appendChild(ce),Y.appendChild(ye);const io=document.createTextNode("Sound tracks"),_t=document.createElement("h2");_t.appendChild(io);const so=F(()=>k.get().length),mo=document.createTextNode(" "),po=F(()=>k.get().length===1?"effect":"effects"),uo=document.createTextNode(" · 24 frames/s"),be=document.createElement("span");be.appendChild(so),be.appendChild(mo),be.appendChild(po),be.appendChild(uo);const ze=document.createElement("div");ze.className="fy-score-head",ze.appendChild(_t),ze.appendChild(be);const vo=document.createTextNode("SES"),Ct=document.createElement("span");Ct.appendChild(vo);const fo=$(()=>Ao,null,(e,o)=>{const c=F(()=>String(e.get()).padStart(2,"0")),m=document.createElement("b");return p(()=>ke(m,"left:"+e.get()/E*100+"%")),m.appendChild(c),D(m)}),Qe=document.createElement("div");Qe.addEventListener("pointerdown",e=>{ct(e)}),Qe.appendChild(fo);const De=document.createElement("div");De.className="fy-row fy-ruler",De.appendChild(Ct),De.appendChild(Qe);const ho=$(()=>Ne,e=>e?.key,(e,o)=>{const c=document.createElement("i"),m=F(()=>e.get().name),M=document.createElement("span");M.className="fy-track-label",M.appendChild(c),M.appendChild(m);const b=$(()=>k.get().filter(h=>u.get()[h.sample]?.track===e.get().key),h=>h?.id,(h,re)=>{const j=document.createElementNS("http://www.w3.org/2000/svg","path");p(()=>{C(j,"d",u.get()[h.get().sample].wave||Xo[h.get().sample])});const J=document.createElementNS("http://www.w3.org/2000/svg","svg");p(()=>{C(J,"viewBox","0 0 "+112*Math.min(1,(E-h.get().time)/u.get()[h.get().sample].length)+" 18")}),J.setAttribute("preserveAspectRatio","none"),J.setAttribute("aria-hidden","true"),J.appendChild(j);const L=document.createElement("button");return p(()=>Ve(L,"fy-clip"+(w.get()===h.get().id?" chosen":""))),p(()=>{C(L,"data-cue",h.get().id)}),p(()=>{C(L,"data-sample",h.get().sample)}),p(()=>{C(L,"data-at",h.get().time)}),p(()=>ke(L,"left:"+h.get().time/E*100+"%;width:"+Math.min(u.get()[h.get().sample].length,E-h.get().time)/E*100+"%")),p(()=>{C(L,"aria-label",u.get()[h.get().sample].name+", "+Ze(h.get().time))}),p(()=>{C(L,"aria-pressed",w.get()===h.get().id?"true":"false")}),L.addEventListener("pointerdown",ie=>{ie.stopPropagation(),jt(ie,h.get().id)}),L.addEventListener("click",ie=>{ie.detail===0&&Te(h.get().id)}),L.appendChild(J),D(L)}),y=document.createElement("div");y.className="fy-bed",p(()=>{C(y,"data-track",e.get().key)}),y.addEventListener("pointerdown",h=>{ct(h)}),y.appendChild(b);const N=document.createElement("div");return N.className="fy-row",p(()=>ke(N,"--tint:"+e.get().tint)),N.appendChild(M),N.appendChild(y),D(N)}),Et=document.createElement("i");p(()=>ke(Et,"left:"+f.get()/E*100+"%"));const Oe=document.createElement("div");Oe.className="fy-needle-bed",Oe.setAttribute("aria-hidden","true"),Oe.appendChild(Et);const xe=document.createElement("div");xe.className="fy-sheet",xe.appendChild(De),xe.appendChild(ho),xe.appendChild(Oe);const go=Fe(()=>T.get(),()=>{const e=F(()=>ee.get().name),o=document.createElement("strong");o.appendChild(e);const c=document.createTextNode("Time (s) "),m=document.createElement("input");m.setAttribute("aria-label","Effect time"),m.setAttribute("type","number"),C(m,"step",1/K),m.setAttribute("min","0"),C(m,"max",E-1/K),p(()=>{Ee(m,"value",Number(T.get().time.toFixed(3)))}),m.addEventListener("change",Ce=>{Ae("time",Ce.target.value)});const M=document.createElement("label");M.appendChild(c),M.appendChild(m);const b=document.createTextNode("Level "),y=document.createElement("input");y.setAttribute("aria-label","Effect level"),y.setAttribute("type","range"),y.setAttribute("min","0"),y.setAttribute("max","100"),p(()=>{Ee(y,"value",Math.round(T.get().gain*100))}),y.addEventListener("input",Ce=>{Ae("gain",Ce.target.value/100)});const N=F(()=>Math.round(T.get().gain*100)),h=document.createTextNode("%"),re=document.createElement("span");re.appendChild(N),re.appendChild(h);const j=document.createElement("label");j.appendChild(b),j.appendChild(y),j.appendChild(re);const J=document.createTextNode("Listen"),L=document.createElement("button");L.addEventListener("click",Ce=>{ve(T.get().sample,T.get().gain)}),L.appendChild(J);const ie=document.createTextNode("Remove effect"),Be=document.createElement("button");return Be.className="fy-del",Be.addEventListener("click",Ce=>{Ge()}),Be.appendChild(ie),D(o,M,j,L,Be)},()=>{const e=document.createTextNode("Select an effect on a track and drag it to line its sound up with a frame."),o=document.createElement("p");return o.appendChild(e),D(o)}),yo=Fe(()=>O.get(),()=>{const e=F(()=>O.get()),o=document.createElement("p");return o.setAttribute("role","status"),o.appendChild(e),D(o)}),Ie=document.createElement("div");Ie.className="fy-edit",Ie.appendChild(go),Ie.appendChild(yo);const le=document.createElement("section");le.className="fy-score",le.setAttribute("aria-label","Sound timeline"),le.appendChild(ze),le.appendChild(xe),le.appendChild(Ie);const we=document.createElement("div");we.className="fy-grid",we.appendChild(ge),we.appendChild(Y),we.appendChild(le);const _e=document.createElement("article");return _e.className="fy-room",_e.appendChild(qe),_e.appendChild(we),xo(()=>{n.setMuted(de.get()),B=Co(X),jo().then(e=>{if(s)return;at(e);const o=new Set(g.get().flat().map(c=>c.sample));for(const c of e)o.has(c.key)&&n.warm(c.key)}).catch(()=>{s||i.set("The local sound library could not open.")}),window.addEventListener("pointermove",lt),window.addEventListener("pointerup",Se),window.addEventListener("pointercancel",Se),window.addEventListener("keydown",rt),window.addEventListener("clarity-sound",it),document.addEventListener("visibilitychange",st)}),wo(()=>{s=!0,B?.(),n.dispose(),window.removeEventListener("pointermove",lt),window.removeEventListener("pointerup",Se),window.removeEventListener("pointercancel",Se),window.removeEventListener("keydown",rt),window.removeEventListener("clarity-sound",it),document.removeEventListener("visibilitychange",st)}),_e.__clarity_ai__={component:"Experience",readable:{mood:()=>{const e=U(x.get());return z({type:"read",component:"Experience",field:"mood",value:e}),e},playhead:()=>{const e=U(f.get());return z({type:"read",component:"Experience",field:"playhead",value:e}),e},running:()=>{const e=U(R.get());return z({type:"read",component:"Experience",field:"running",value:e}),e},cues:()=>{const e=U(k.get());return z({type:"read",component:"Experience",field:"cues",value:e}),e},selected:()=>{const e=U(w.get());return z({type:"read",component:"Experience",field:"selected",value:e}),e}},snapshot:()=>{const e={mood:U(x.get()),playhead:U(f.get()),running:U(R.get()),cues:U(k.get()),selected:U(w.get())};return z({type:"snapshot",component:"Experience",value:e}),e},read(e){if(Object.prototype.hasOwnProperty.call(this.readable,e))return this.readable[e]();_o("Experience",e,"read")},actionable:{selectMood:(...e)=>(z({type:"act",component:"Experience",action:"selectMood",args:e}),V(()=>dt(...e))),seek:(...e)=>(z({type:"act",component:"Experience",action:"seek",args:e}),V(()=>H(...e))),toggle:(...e)=>(z({type:"act",component:"Experience",action:"toggle",args:e}),V(()=>He(...e))),addCue:(...e)=>(z({type:"act",component:"Experience",action:"addCue",args:e}),V(()=>mt(...e))),selectCue:(...e)=>(z({type:"act",component:"Experience",action:"selectCue",args:e}),V(()=>Te(...e))),edit:(...e)=>(z({type:"act",component:"Experience",action:"edit",args:e}),V(()=>Ae(...e))),removeCue:(...e)=>(z({type:"act",component:"Experience",action:"removeCue",args:e}),V(()=>Ge(...e)))},act(e,...o){if(Object.prototype.hasOwnProperty.call(this.actionable,e))return this.actionable[e](...o);throw z({type:"unknown_action",component:"Experience",action:e}),new Error("[Clarity AI] Unknown action '"+e+"' on Experience. Declared: selectMood, seek, toggle, addCue, selectCue, edit, removeCue")},params:{selectMood:["index"],seek:["t"],toggle:[],addCue:[],selectCue:["id"],edit:["key","value"],removeCue:[]},batch(e){return e(this)},forbidden:[]},_e},"Experience")}export{$o as Experience,$o as default};
