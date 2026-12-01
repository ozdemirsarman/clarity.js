// Underglaze brushwork. The ornament is resolved in tile coordinates,
// so quarter turns rotate every stem, leaf tip, scallop and border together.
export const brushwork=/* glsl */ `
float hs(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float noiseS(vec2 p){return ns(p)*.55+ns(p*2.04+7.)*.28+ns(p*4.29-3.)*.17;}
float maskS(float d){float w=max(.001,.60*fwidth(d));return 1.-smoothstep(-w,w,d);}
float strokeS(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/max(.00001,dot(ab,ab)),0.,1.));}
float bezS(vec2 p,vec2 a,vec2 b,vec2 c,float w){float dist=8.;vec2 prev=a;
 for(int i=1;i<=7;i++){float t=float(i)/7.;vec2 next=mix(mix(a,b,t),mix(b,c,t),t);dist=min(dist,strokeS(p,prev,next));prev=next;}
 return maskS(dist-w);
}
vec2 rotS(vec2 p,float a){return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
float tearS(vec2 p,float lengthY,float width){
 float y=p.y/lengthY;float widthHere=width*pow(max(0.,sin(clamp(y,0.,1.)*3.14159)),.84)*(.77+.35*(1.-y));
 return max(abs(p.x)-widthHere,max(-p.y,p.y-lengthY));
}
vec3 flowerS(vec3 ground,vec2 p,vec3 dark,vec3 accent,vec3 leaf,int species){
 vec3 paper=ground;float brush=0.;
 // A sinuous stalk with two lanceolate saz leaves. Their interior contour
 // follows the same curved axis as the silhouette.
 vec2 stemTop=vec2(.07,.13);
 brush=max(brush,bezS(p,vec2(-.25,-.76),vec2(.22,-.35),stemTop,.019));
 brush=max(brush,bezS(p,vec2(-.19,-.66),vec2(-.26,-.29),vec2(-.48,-.142),.013));
 brush=max(brush,bezS(p,vec2(-.032,-.515),vec2(.27,-.486),vec2(.42,-.262),.012));
 ground=mix(ground,dark,brush);
 for(int j=0;j<2;j++){
   float signS=j==0?-1.:1.;
   vec2 start=j==0?vec2(-.19,-.64):vec2(-.03,-.515);
   vec2 end=j==0?vec2(-.53,-.045):vec2(.53,-.126);
   vec2 axis=normalize(end-start),nx=vec2(axis.y,-axis.x);float len=length(end-start);
   vec2 v=p-start;float y=dot(v,axis),fraction=clamp(y/len,0.,1.);float x=dot(v,nx)-signS*.079*sin(fraction*3.14159);
   float serration=.008*pow(.5+.5*cos(fraction*61.),3.);
   float distance=tearS(vec2(x,y),len,.089+serration);
   ground=mix(ground,dark,maskS(distance));
   ground=mix(ground,leaf,maskS(distance+.014));
   ground=mix(ground,paper,maskS(abs(x+signS*.010*sin(fraction*6.))-.007)*maskS(distance+.015));
   float hatch=abs(fract((y+abs(x)*.68)/.059+.5)-.5)*.059;
   ground=mix(ground,dark,maskS(hatch-.0039)*maskS(distance+.025)*.80);
 }
 if(species==0){
   vec2 h=rotS(p-stemTop,-.20);
   float y=h.y;float base=tearS(vec2(h.x,y),.542,.136);
   float lobes=base;
   for(int j=0;j<2;j++){float s=j==0?-1.:1.;vec2 l=vec2(h.x-s*(.028+.177*max(y,0.)/.55),y+.010);
      lobes=min(lobes,tearS(l,.465,.066));}
   ground=mix(ground,dark,maskS(lobes));ground=mix(ground,accent,maskS(lobes+.016));
   float vein=bezS(h,vec2(0,.025),vec2(.047,.27),vec2(.002,.469),.009);
   for(int j=0;j<2;j++){float s=j==0?-1.:1.;vein=max(vein,bezS(h,vec2(0,.036),vec2(.119*s,.230),vec2(.178*s,.396),.006));}
   ground=mix(ground,paper,vein*maskS(lobes+.018));
   for(int j=0;j<3;j++){float s=float(j)-1.;
    vec2 l=rotS(h-vec2(0,-.020),s*.42);
    ground=mix(ground,leaf,maskS(tearS(l,.157-.042*abs(s),.023)));}
 }else{
   vec2 h=rotS(p-vec2(.054,.095),-.145);float y=h.y;
   float a=atan(h.x,h.y),rr=length(h);
   float outer=.427+.026*cos(a*32.)+.008*cos(a*59.);
   float petal=max(rr-outer,max(abs(a)-1.07,.091-y));
   ground=mix(ground,dark,maskS(petal));ground=mix(ground,accent,maskS(petal+.015));
   float fold=abs(fract(a/.203+.5)-.5)*.203*rr;
   float flutes=maskS(fold-.007)*smoothstep(.116,.257,rr);
   float concentric=abs(rr-.268-.013*cos(a*33.));flutes=max(flutes,maskS(concentric-.007));
   ground=mix(ground,paper,flutes*maskS(petal+.018));
   for(int j=0;j<5;j++){float t=(float(j)-2.)*.215;vec2 v=rotS(h,t);float sepal=tearS(v,.207-.018*abs(t),.039);
    ground=mix(ground,dark,maskS(sepal));ground=mix(ground,leaf,maskS(sepal+.011));}
 }
 // Small secondary bud balances the main blossom.
 float side=bezS(p,vec2(-.07,-.48),vec2(-.381,-.139),vec2(-.398,.208),.010);
 ground=mix(ground,dark,side);
 vec2 bud=rotS(p-vec2(-.396,.190),.22);
 float budD=tearS(bud,.198,.066);ground=mix(ground,dark,maskS(budD));ground=mix(ground,accent,maskS(budD+.012));
 ground=mix(ground,paper,maskS(abs(bud.x+.018*sin(bud.y*13.))-.005)*maskS(budD+.015));
 return ground;
}
vec3 arabesqueS(vec3 paper,vec2 p,vec3 dark,vec3 accent,vec3 leaf){
 vec3 c=paper;float a=atan(p.y,p.x);float r=length(p);
 // Eight-petal hatayi, four split-leaves and alternating enamel drop inlays.
 for(int j=0;j<2;j++){
   float n=j==0?8.:4.;float a0=j==0?0.:.392699;
   float sector=mod(a+a0+3.14159/n,6.283185/n)-3.14159/n;
   vec2 q=vec2(sin(sector)*r,cos(sector)*r);
   float t=j==0?.175:.45;vec2 u=q-vec2(0,t);
   float d=tearS(u,j==0?.300:.258,j==0?.092:.105);
   c=mix(c,dark,maskS(d));c=mix(c,j==0?accent:leaf,maskS(d+.013));
   c=mix(c,paper,maskS(tearS(u-vec2(0,.050),j==0?.162:.137,.025)+.002));
 }
 float blossom=.163+.034*cos(8.*a);
 c=mix(c,dark,maskS(r-blossom));c=mix(c,leaf,maskS(r-blossom+.015));
 c=mix(c,accent,maskS(r-.097));c=mix(c,paper,maskS(r-.046));c=mix(c,dark,maskS(r-.021));
 float ribbon=abs(r-(.56+.063*cos(4.*a+.56*sin(4.*a))));c=mix(c,dark,maskS(ribbon-.010));
 float dotArc=abs(fract(a*5.09296+.5)-.5)*r*.19635;
 c=mix(c,accent,maskS(length(vec2(r-.694,dotArc))-.017));return c;
}
vec3 paintS(vec2 coord,int motif,int turn,int palette,vec3 ivory){
 vec2 p=coord;
 if(turn==1)p=vec2(-coord.y,coord.x);if(turn==2)p=-coord;if(turn==3)p=vec2(coord.y,-coord.x);
 p+=.006*vec2(ns(p*49.)-.5,ns(p*41.+7.)-.5);
 vec3 navy=vec3(.012,.049,.221),turq=vec3(.012,.357,.365),red=vec3(.645,.064,.033);
 vec3 accent=palette==0?navy:palette==1?turq:red;
 vec3 leaf=palette==1?vec3(.058,.236,.335):turq;
 vec3 c=ivory;float border=max(abs(p.x),abs(p.y));
 c=mix(c,navy,maskS(abs(border-.927)-.012));
 c=mix(c,turq,maskS(abs(border-.872)-.008));c=mix(c,navy,maskS(abs(border-.816)-.010));
 if(border>.824 && border<.921){
  vec2 k=abs(p.x)>abs(p.y)?p.yx:p.xy;float f=fract((k.x+.88)/.147)-.5;
  float d=abs(abs(f)*.102+abs(abs(k.y)-.866)-.031);
  c=mix(c,accent,maskS(d-.007));c=mix(c,red,maskS(length(vec2(f*.137,abs(k.y)-.866))-.0075));
 }
 if(border<.807){
  if(motif<2)c=flowerS(c,p,navy,accent,leaf,motif);else c=arabesqueS(c,p,navy,accent,leaf);
  if(motif<2){
    // Paired corner sprays with painted double leaves, red berries and a
    // five-lobed rosette. They frame the tulip without repeating its outline.
    vec2 f=vec2(abs(p.x),p.y);float vine=bezS(f,vec2(.700,-.654),vec2(.690,-.049),vec2(.598,.327),.009);
    vine=max(vine,bezS(f,vec2(.598,.327),vec2(.505,.674),vec2(.264,.696),.009));
    c=mix(c,navy,vine);
    for(int j=0;j<4;j++){
      float t=float(j)/3.;vec2 center=vec2(.668-.073*t,-.499+.738*t);
      vec2 q=rotS(f-center,-.63),q2=rotS(f-center-vec2(-.001,.028),.66);
      float d=min(tearS(q,.122,.026),tearS(q2,.101,.023));
      c=mix(c,navy,maskS(d));c=mix(c,turq,maskS(d+.006));
      c=mix(c,red,maskS(length(f-center-vec2(.045,.005))-.017));
    }
    vec2 bloom=f-vec2(.51,.518);float a=atan(bloom.y,bloom.x),r=length(bloom);
    float edge=.087+.021*cos(a*6.);c=mix(c,navy,maskS(r-edge));c=mix(c,red,maskS(r-edge+.010));
    c=mix(c,ivory,maskS(r-.035));c=mix(c,navy,maskS(r-.016));
    vec2 pip=rotS(f-vec2(.361,.674),.94);c=mix(c,turq,maskS(tearS(pip,.096,.030)));
  }
  vec2 corner=abs(p)-vec2(.748,.748);float ring=abs(length(corner)-.094);
  c=mix(c,turq,maskS(ring-.009)*step(corner.x,0.)*step(corner.y,0.));
  c=mix(c,red,maskS(length(corner)-.019));
 }
 return c;
}
`
