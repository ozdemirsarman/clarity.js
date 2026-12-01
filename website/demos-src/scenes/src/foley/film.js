// Son Anahtar. Each shot is drawn at the transport's time, including the rainfall and footfalls.
export const fragment = /* glsl */ `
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
}`
