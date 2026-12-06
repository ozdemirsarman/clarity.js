import{G as _,N as W,r as $,L as X,a as J}from"./Scene-DoSXU_Wf.js";import{S as Q}from"./Studio-Wil_NUVS.js";import{n as Z,b as ee,l as te,c as ae}from"./shapes-DuwaalrD.js";import"./Screen-3J90HBNo.js";import"./exhibits-CBQ6lAdf.js";import"./Space-rUtInjue.js";import"./passes-BX7BgYP9.js";import"./volume-D8ZISMwW.js";import"./particles-BeuKmXQO.js";import"./audio-C4-km5kM.js";const oe=`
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
`,y=-.63,T=1.57,A=.712,C=.346,G=.546,re={fov:31.5,near:.09,far:34,position:[1.17,2.3,5.96],lookAt:[.018,1.42,0]},P={face:0,clay:1,wood:2,brass:3,brick:4,stone:5,pit:6,flame:7,coal:8,jar:9},H=e=>[y+(e%3-1)*A,T+(1-Math.floor(e/3))*A];function ie(e){if(!e?.origin||!e.direction||Math.abs(e.direction[2])<1e-6)return-1;const t=(G-e.origin[2])/e.direction[2];if(t<0)return-1;const a=e.origin[0]+t*e.direction[0],r=e.origin[1]+t*e.direction[1],n=Math.round((a-y)/A)+1,l=1-Math.round((r-T)/A);if(l<0||l>2||n<0||n>2)return-1;const p=l*3+n,[b,f]=H(p);return Math.abs(b-a)<C&&Math.abs(f-r)<C?p:-1}const ne=ae(1,1);class le{points=[];site=[];coordinates=[];species=[];tri(t,a,r,n,l=-1,p=[[0,0],[0,0],[0,0]]){this.points.push(...t,...a,...r),this.site.push(l,l,l),this.species.push(n,n,n),this.coordinates.push(...p[0],...p[1],...p[2])}quad(t,a,r,n,l,p=-1,b=[[0,0],[0,0],[0,0],[0,0]]){this.tri(t,a,r,l,p,[b[0],b[1],b[2]]),this.tri(t,r,n,l,p,[b[0],b[2],b[3]])}shape(t,a,r,n,l=-1,p=0){const b=Math.sin(p),f=Math.cos(p);for(let d=0;d<t.length;d+=3){const u=t[d]*r[0],i=t[d+1]*r[1];this.points.push(a[0]+u*f-i*b,a[1]+u*b+i*f,a[2]+t[d+2]*r[2]),this.species.push(n),this.site.push(l),this.coordinates.push(0,0)}}box(t,a,r,n=-1,l=0){this.shape(ee(1,1,1),t,a,r,n,l)}oval(t,a,r,n=-1,l=0){this.shape(ne,t,a,r,n,l)}pot(t,a,r,n){this.shape(te(t,32),a,r,P.jar,n)}}function se(e){const{face:t,clay:a,wood:r,brass:n}=P;e.box([y,T,.385],[2.255,2.255,.19],r);for(const p of[-1,1])e.box([y+p*1.12,T,.463],[.026,2.26,.027],n),e.box([y,T+p*1.12,.463],[2.26,.026,.027],n);const l=12;for(let p=0;p<9;p++){const[b,f]=H(p),d=(u,i)=>{const h=Math.max(Math.abs(u),Math.abs(i)),s=Math.min(Math.abs(u),Math.abs(i)),o=.019*Math.pow(h*s,8),c=u*(C-o),m=i*(C-o),v=G+.011*(1-u*u)*(1-i*i)-.025*Math.pow(h,14)+.0018*Math.sin(4*u+p)*Math.cos(i*4-p);return[b+c,f+m,v]};for(let u=0;u<l;u++)for(let i=0;i<l;i++){const h=i*2/l-1,s=u*2/l-1,o=h+2/l,c=s+2/l;e.quad(d(h,s),d(o,s),d(o,c),d(h,c),t,p,[[h,s],[o,s],[o,c],[h,c]])}for(let u=0;u<l;u++)for(let i=0;i<4;i++){const h=-1+2*u/l,s=h+2/l,o=i===0?d(h,-1):i===1?d(1,h):i===2?d(h,1):d(-1,h),c=i===0?d(s,-1):i===1?d(1,s):i===2?d(s,1):d(-1,s);e.quad(o,c,[c[0],c[1],.47],[o[0],o[1],.47],a,p)}}for(const p of[-1,1])e.box([y+p*.779,.355,.31],[.092,.54,.155],r,-1,p*.135),e.box([y+p*.814,.215,.395],[.232,.067,.52],r),e.box([y+p*1.067,.502,.52],[.156,.032,.034],n),e.box([y+p*1.117,.548,.52],[.032,.131,.034],n)}function ce(e){const{brick:t,wood:a,brass:r,stone:n,pit:l,flame:p,coal:b}=P;e.quad([-7,-.05,4],[7,-.05,4],[7,-.05,-3],[-7,-.05,-3],n,2),e.quad([-7,-.04,-1.1],[7,-.04,-1.1],[7,5,-1.1],[-7,5,-1.1],t,-1);const f=1.42,d=.33,u=1.38,i=.685,h=.93,s=-.785;e.box([f,.17,-.44],[1.83,.31,.81],t,1);for(const o of[-1,1])e.box([f+o*.815,.83,-.45],[.225,1.23,.57],t,1);e.box([f,.22,-.35],[2.16,.19,1.24],n,0),e.box([f,.318,-.13],[1.83,.07,.86],n,0),e.quad([f-i,d,s+.022],[f+i,d,s+.022],[f+i,u,s+.022],[f-i,u,s+.022],l,0);for(let o=0;o<40;o++){const c=o*Math.PI/40,m=(o+1)*Math.PI/40,v=(k,x,g)=>[f+x*Math.cos(k),u+x*Math.sin(k),g];e.tri([f,u,s+.022],v(c,i+.014,s+.022),v(m,i+.014,s+.022),l,0)}for(const o of[-1,1]){const c=f+o*i,m=f+o*(i-.065);e.quad([c,d,.175],[m,d,s],[m,u,s],[c,u,.175],l,1)}e.quad([f-i,d+.014,.2],[f+i,d+.014,.2],[f+i-.06,d+.014,s],[f-i+.06,d+.014,s],l,2);for(let o=0;o<17;o++){const c=o*Math.PI/17+.009,m=(o+1)*Math.PI/17-.009,v=(g,w,j)=>[f+w*Math.cos(g),u+w*Math.sin(g),j],k=o===8?.043:0,x=.182+k;e.quad(v(c,i,x),v(c,h+k,x),v(m,h+k,x),v(m,i,x),t,o+4),e.quad(v(c,i,s),v(c,i,x),v(m,i,x),v(m,i,s),l,1),e.quad(v(c,h,s),v(m,h,s),v(m,h,x),v(c,h,x),t,o+2);for(const g of[c,m])e.quad(v(g,i,s),v(g,h,s),v(g,h+k,x),v(g,i,x),t,o+3)}for(const o of[-1,1])for(let c=0;c<6;c++)e.box([f+o*(i+.122),d+.086+c*.176,-.018],[.241,.166,.401],t,c*2+(o>0?3:0));e.box([f,d+.025,.188],[i*2,.066,.36],l,2);for(let o=0;o<5;o++){const c=f-.52+.235*o;e.oval([c,.429,-.145+.05*Math.sin(o*2.3)],[.234,.054,.06],b,o+19,o%2?-.24:.28)}for(let o=0;o<9;o++)e.box([f-.55+o*.14,.39,-.056],[.023,.022,.43],b,45+o);for(let o=0;o<18;o++){const c=o*75%19/19,m=o*7%9/9;e.oval([f-.55+1.14*c,.416+.07*m,.067-.1*m],[.106,.034+.036*m,.077],b,o)}for(let o=0;o<9;o++){const c=f-.53+o*.135,m=.17+.25*Math.abs(Math.sin(o*42)),v=.06+.011*Math.cos(o),k=-.015-.06*Math.sin(o*3),x=8;for(let g=0;g<x;g++){const w=g/x,j=(g+1)/x,I=(U,Y)=>[c+.052*Math.sin(U*4+o)+Y*v*Math.pow(1-U,.7),.446+m*U,k];e.quad(I(w,-1),I(w,1),I(j,1),I(j,-1),p,o,[[0,w],[1,w],[1,j],[0,j]])}}for(const o of[-1,1])e.box([-2.2+o*.31,.165,.06],[.07,.36,.26],a);e.box([-2.22,.366,.1],[1.1,.081,.71],a),e.pot([[0,0],[.11,0],[.125,.04],[.156,.12],[.157,.23],[.093,.3],[.058,.31],[.056,.39],[.07,.4],[.071,.418],[.041,.418]],[-2.39,.409,.11],[1,1,1],0),e.pot([[.076,0],[.086,.035],[.103,.09],[.083,.167],[.071,.177],[.071,.192],[.04,.192]],[-2.04,.409,.23],[1,1,1],1);for(let o=0;o<4;o++){const c=(o-1.5)*.1;e.box([-2.04+.016*o,.69,.235+.015*o],[.01,.222+.03*o,.01],a,-1,c)}e.box([1.48,.156,.3],[2.33,.091,1.05],a);for(let o=0;o<3;o++){const c=[2.387,.66+o*.29,.276];e.oval(c,[.027,.027,.024],r)}}const fe=`
in vec3 position,normal;in vec2 coord;in float kind,site;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;out vec3 vP,vN;out vec2 vUV;out float vK,vI,vD;
uniform vec4 uFiring;uniform float uClock;
void main(){vec3 local=position;
 if(kind>6.5&&kind<7.5){float h=coord.y;local.x+=.028*h*sin(uClock*3.+site*2.+h*6.);local.y+=.040*h*sin(uClock*3.6+site);}
 vec4 a=modelMatrix*vec4(local,1.);vec4 b=viewMatrix*a;vP=a.xyz;vN=mat3(modelMatrix)*normal;vUV=coord;vK=kind;vI=site;vD=-b.z;gl_Position=projectionMatrix*b;}`,pe=`
in vec3 vP,vN;in vec2 vUV;in float vK,vI,vD;out vec4 outColor;
uniform vec4 uTiles0,uTiles1,uTiles2,uFiring,uFinish;uniform float uClock;uniform vec3 cameraPosition;
${X}
${oe}
float packedS(int id){if(id<4)return uTiles0[id];if(id<8)return uTiles1[id-4];return uTiles2.x;}
void main(){
 vec3 p=vP,N=normalize(vN),V=normalize(cameraPosition-p);
 float k=vK,phase=uFiring.x,heat=uFiring.y,mature=uFiring.z,glaze=uFiring.w,angle=uFinish.x*.0174533;
 float warmth=.074+heat*.926;float tex=noiseS(p.xy*15.+p.z*6.);
 vec3 lamp=normalize(vec3(.92*sin(angle)-.22,.54,.80+.30*cos(angle)));
 vec3 L=normalize(vec3(-.64,.76,.72));float direct=max(0.,dot(N,L));vec3 c=vec3(.25);
 if(k<.5){
   int id=int(vI+.5),pack=int(packedS(id)+.5);int motif=pack%3,turn=(pack/3)%4,palette=pack/12;
   float fired=phase>3.5?1.:phase>2.5?.66:phase>1.5?.36*heat:heat*.17;
   float dusty=phase<.5?.034:(1.-fired)*.13;
   float absorb=mix(.81,1.,fired);float grain=noiseS(vUV*34.+float(id));
   vec3 bisque=vec3(.809,.687,.515);
   vec3 ivory=mix(vec3(.859,.801,.661),vec3(.939,.898,.783),fired);
   if(glaze>1.5)ivory=mix(ivory,vec3(.676,.825,.697),.49+.26*fired);
   c=paintS(vUV,motif,turn,palette,ivory);
   c=mix(c,bisque,dusty*(.76+.22*grain));c*=.981+.045*grain;
   if(phase>2.5){
     float under=max(0.,-mature),over=max(0.,mature);
     float run=pow(max(0.,sin(vUV.x*36.+2.*ns(vec2(vUV.x*17.,2.)))),18.)*smoothstep(.12,.90,-vUV.y);
     c=mix(c,c*vec3(.48,.56,.47),run*over*.66);
     c=mix(c,bisque,.27*under);
     c=mix(c,vec3(.435,.262,.119)*(.73+.49*grain),over*(.246+.22*smoothstep(.52,.78,grain)));
   }
   // Wavy hand-applied glaze breaks the reflection from the movable strip light.
   vec3 gn=normalize(N+vec3(.016*sin(vUV.y*10.+grain*2.),.014*sin(vUV.x*12.+grain),0.));
   float gloss=glaze>.5&&glaze<1.5?.41:.91;gloss*=(.21+.79*fired)*(1.-.83*max(0.,-mature));
   vec3 refl=reflect(-V,gn);
   float x=dot(refl,normalize(vec3(cos(angle),0.,-sin(angle))))+.14;
   float y=refl.y-.30-.22*sin(angle);
   float softBox=exp(-x*x*61.-y*y*7.4);
   float stripe=exp(-pow((p.x+.63-.87*sin(angle)+.28*(p.y-1.57))/.135,2.));
   float edge=max(abs(vUV.x),abs(vUV.y));
   float velvet=.83+.17*max(.0,dot(gn,lamp));
   c*=velvet*absorb;c+=vec3(.963,.886,.708)*gloss*(.247*softBox+.088*stripe);
   float bevel=pow(max(0.,dot(gn,normalize(V+lamp))),24.);
   c+=vec3(.87,.82,.65)*bevel*gloss*(.09+.48*smoothstep(.85,1.,edge));
   float mark=1.-step(.1,abs(float(id)-uFinish.y));
   c=mix(c,vec3(.746,.482,.186),mark*.64*maskS(abs(edge-.968)-.007));
 }else if(k<1.5){c=vec3(.600,.387,.206)*(.65+.21*direct+.16*tex);}
 else if(k<2.5){
   float grain=ns(vec2(p.x*11.+p.z*6.,p.y*143.+ns(p.xy*9.)*3.));
   c=mix(vec3(.079,.041,.025),vec3(.218,.117,.048),grain)*(.52+.36*direct);
 }else if(k<3.5){float gl=pow(max(0.,dot(N,normalize(L+V))),19.);c=vec3(.511,.346,.153)*(.55+.53*direct)+vec3(.540,.410,.219)*gl;}
 else if(k<4.5){
   float wall=1.-step(-.5,vI);vec2 brick=p.xy*vec2(2.45,4.45);brick.x+=mod(floor(brick.y),2.)*.50;
   vec2 d=min(fract(brick),1.-fract(brick));float mortar=1.-smoothstep(.002,.047,min(d.x,d.y));
   float seed=wall>.5?hs(floor(brick)):hs(vec2(vI,2.));
   vec3 clay=mix(vec3(.257,.130,.075),vec3(.507,.286,.144),seed*.45+tex*.56);
   clay=mix(clay,vec3(.170,.154,.121),.70*mortar*wall);
   float mask=dot((p.xy-vec2(1.42,1.08))*vec2(.65,.62),(p.xy-vec2(1.42,1.08))*vec2(.65,.62));
   float soot=exp(-max(0.,p.y-2.15)*2.)*exp(-abs(p.x-1.42)*.8);
   c=clay*(wall>.5?.177:.388)*(.56+.44*abs(dot(N,L)))*(.89+.18*tex)*(1.-.26*soot);
   c*=.72+.29*exp(-abs(p.x-.62)*.89);
   c+=vec3(.239,.084,.018)*exp(-mask)*warmth;
 }else if(k<5.5){
   float speck=noiseS(p.xz*24.);float joint=0.;
   if(vI>1.5){vec2 tile=p.xz*vec2(1.35,1.81);tile.x+=.5*mod(floor(tile.y),2.);vec2 d=min(fract(tile),1.-fract(tile));joint=1.-smoothstep(.002,.026,min(d.x,d.y));}
   c=mix(vec3(.087,.077,.066),vec3(.21,.165,.125),speck)*(.50+.24*direct)*(1.-.30*joint);
   float occlusion=exp(-pow((p.x+.64)/1.15,2.)-pow((p.z-.33)/.47,2.));
   c*=1.-.53*occlusion;
 }else if(k<6.5){
   vec2 f=p.xy-vec2(1.42,.50);float wall=exp(-f.x*f.x*2.4-max(.0,f.y)*2.1);
   vec2 interior=vI>1.5?p.xz:vI>.5?vec2(p.z,p.y):p.xy;
   vec2 b=interior*vec2(3.5,5.6);b.x+=.5*mod(floor(b.y),2.);vec2 ed=min(fract(b),1.-fract(b));
   float joint=1.-smoothstep(.003,.043,min(ed.x,ed.y));
   float ash=.52+.42*hs(floor(b))+.34*tex;
   float depth=clamp((p.z+.79)/.99,0.,1.);
   float sidewall=vI>.5?1.:0.;
   c=vec3(.019,.014,.012)*ash*(.87-.61*joint)*(.75+depth*.69*sidewall);
   c+=vec3(.515,.155,.043)*wall*(.057+heat*.92)*(.26+.69*ash)*(1.-.63*joint);
   c+=vec3(.052,.033,.023)*depth*depth*sidewall*(1.-joint*.45);
 }else if(k<7.5){
   if(heat<.16)discard;
   float h=vUV.y;float jitter=ns(vec2(vUV.x*7.+vI,vUV.y*4.-uClock*1.6));
   if(h>heat*1.20+.063*jitter)discard;
   float curl=ns(vec2(vUV.x*4.1+vI,vUV.y*5.6-uClock*1.95));
   float skirt=abs(vUV.x-.49+(.064+.080*h)*sin(11.*h-uClock*2.6+vI))*2.;
   float fray=skirt+.22*(curl-.42)+.13*h;
   if(fray>.96)discard;
   float core=(1.-smoothstep(.15,.73,skirt))*(1.-smoothstep(.28,.91,h))*(.65+.35*curl);
   vec3 mantle=mix(vec3(.596,.075,.005),vec3(1.285,.380,.024),(1.-smoothstep(.48,.96,fray))*(.70+.30*jitter));
   c=mix(mantle,vec3(1.64,.853,.230),core)*(.51+.68*heat);
   c+=vec3(.35,.213,.054)*exp(-abs(skirt-.29-.12*sin(h*9.+uClock*1.65))*9.)*(1.-h);
 }else if(k<8.5){
   float crack=pow(max(.0,1.-abs(sin(p.x*59.+p.y*91.+tex*4.))),6.);
   float side=.33+.65*max(.0,dot(N,normalize(vec3(-.41,.69,.52))));
   c=vec3(.097,.049,.035)*(.50+.67*tex)*side+vec3(.72,.146,.012)*warmth*(.025+.77*crack)*( .58+.42*side);
 }else{
   vec3 base=vI<.5?vec3(.058,.184,.279):vec3(.185,.505,.457);
   float band=pow(.5+.5*cos(p.y*103.),12.);c=mix(base,vec3(.696,.669,.475),band*.74)*(.66+.50*direct)+vec3(.48,.45,.34)*pow(max(.0,dot(N,normalize(L+V))),29.);
 }
 float ambient=exp(-length(vec2(p.x-1.42,p.y-.61))*1.45);
 if(k<5.5)c+=vec3(.180,.061,.014)*heat*ambient;
 outColor=vec4(finish(max(c,vec3(0.)),vD),1.);
}`;function de(e){const t=new le;ce(t),se(t);const a=new Float32Array(t.points),r=new _({attributes:{position:{data:a},normal:{data:Z(a,.83)},coord:{size:2,data:new Float32Array(t.coordinates)},kind:{size:1,data:new Float32Array(t.species)},site:{size:1,data:new Float32Array(t.site)}}}),n=()=>({value:[0,0,0,0]}),l=n(),p=n(),b=n(),f=n(),d=n(),u={value:0},i={...e.uniforms,uTiles0:l,uTiles1:p,uTiles2:b,uFiring:f,uFinish:d,uClock:u},h=new W(r,$({vertex:fe,fragment:pe,uniforms:i,cull:"none"}));return h.name="Nine tiles, the kiln arch, a bed of coals and glaze pots",{root:h,camera:re,lighting:{background:"#27241e",sun:"#ffe2ad",sky:"#fff0d9",ground:"#655342",position:[-4,6,4.4]},lens:{exposure:1.05,bloom:.16,threshold:.97},particles:{enabled:s=>s?.phase>0&&s?.phase<4&&s.heat>.32,count:55,rate:10,position:[1.42,.62,-.01],spread:[.47,.12,.12],velocity:[.004,.22,.014],velocitySpread:[.033,.072,.02],lifetime:[1.3,3.4],color:["#f8a84d","#bd6735"],size:[.015,.003],opacity:[.65,0]},update(s,o){const c=s.tiles||[];for(let m=0;m<9;m++){const v=c[m]||{},k=(v.motif||0)+3*(v.turn||0)+12*(v.palette||0);[l,p,b][m>>2].value[m%4]=k}f.value=[s.phase||0,s.heat||0,s.maturity||0,s.glaze||0],d.value=[s.lightAngle||0,s.selected??-1,s.quality||0,0],u.value=o||0},dispose(){r.dispose()}}}const ue=[{value:0,label:"Tulip"},{value:1,label:"Carnation"},{value:2,label:"Rumi scroll"}],ve=[{value:0,label:"Cobalt",color:"#28588b"},{value:1,label:"Turquoise",color:"#209c9a"},{value:2,label:"Coral",color:"#c95642"}],q=[{value:0,label:"Clear",ideal:970},{value:1,label:"Satin",ideal:990},{value:2,label:"Celadon",ideal:950}],he=[0,1,2,3].map(e=>({value:e,label:e*90+"°"})),L=["Draft","Heating","Soaking","Cooling","Fired panel"],M=24,z=(e,t,a)=>Math.max(t,Math.min(a,e)),S=(e,t,a,r)=>Number.isFinite(e)?z(Math.round(e),t,a):r,D=e=>e*e*(3-2*e);function me(){return[[2,0,0],[0,0,2],[2,1,0],[1,3,1],[0,0,0],[1,1,1],[2,3,0],[0,2,2],[2,2,0]].map(([e,t,a])=>({motif:e,turn:t,palette:a}))}function B(){return{tiles:me(),selected:4,glaze:0,target:970,hold:3,elapsed:0,phase:0,lightAngle:-24,last:null,review:!1}}function K(e){return!Array.isArray(e?.tiles)||e.tiles.length!==9||!e.tiles.every(t=>t&&Number.isInteger(t.motif)&&t.motif>=0&&t.motif<=2&&Number.isInteger(t.turn)&&t.turn>=0&&t.turn<=3&&Number.isInteger(t.palette)&&t.palette>=0&&t.palette<=2)?null:{tiles:e.tiles.map(t=>({motif:t.motif,turn:t.turn,palette:t.palette})),glaze:S(e.glaze,0,2,0),target:S(e.target,880,1060,970),hold:S(e.hold,1,5,3)}}function V(e){const t=3+(e.target-880)/460,a=.36+e.hold*.36,r=2.65;return{heatSeconds:t,soakSeconds:a,coolingSeconds:r,total:t+a+r}}function F(e){const{heatSeconds:t,soakSeconds:a,coolingSeconds:r,total:n}=V(e),l=e.phase===0?0:e.phase===4?n:z(e.elapsed,0,n),p=z((l-t)/a,0,1),b=z((l-t-a)/r,0,1),f=M+(e.target-M)*D(z(l/t,0,1)),d=f-(f-M)*D(b),u=z((f-q[e.glaze].ideal+12*(p*e.hold-3))/80,-1,1);return{temperature:Math.round(d),peak:Math.round(f),heat:(d-M)/(1060-M),maturity:u,quality:Math.round(100-72*Math.abs(u)),progress:l/n}}function E(e,t){const a=V(e);return t>=a.total?4:t>=a.heatSeconds+a.soakSeconds?3:t>=a.heatSeconds?2:1}function be(e){const t=B(),a=K(e);if(!a)return t;const r={...t,...a,selected:S(e.selected,0,8,4),lightAngle:S(e.lightAngle,-65,65,-24),last:K(e.last)},n=S(e.phase,0,4,0);return r.elapsed=z(Number.isFinite(e.elapsed)?e.elapsed:0,0,V(r).total),r.phase=n===0?0:n===4?4:E(r,r.elapsed),r.phase===4&&!r.last&&(r.last=a),r}function xe(e){return{...e,review:!1}}function N(e){return e.review?{...e,...e.last,phase:4}:e}function ge(e){const t=F(e).maturity;return t<-.23?"Underfired":t>.23?"Overfired":"Balanced glaze"}function O(e,t,a){if(t==="light"&&Number.isFinite(a))return{...e,lightAngle:S(a,-65,65,e.lightAngle)};if(e.review)return t==="back"?{...e,review:!1}:e;if(e.phase===4&&t==="edit")return{...e,phase:0,elapsed:0};if(e.phase!==0)return e;if(t==="inspect"&&e.last)return{...e,review:!0};if(t==="tile"&&Number.isInteger(a)&&a>=0&&a<9)return{...e,selected:a};if((t==="motif"||t==="turn"||t==="palette")&&Number.isInteger(a)&&a>=0&&a<=(t==="turn"?3:2)){const r=[...e.tiles];return r[e.selected]={...r[e.selected],[t]:a},{...e,tiles:r}}return t==="glaze"&&Number.isInteger(a)&&a>=0&&a<3?{...e,glaze:a}:t==="target"&&Number.isFinite(a)?{...e,target:S(Math.round(a/10)*10,880,1060,e.target)}:t==="hold"&&Number.isFinite(a)?{...e,hold:S(a,1,5,e.hold)}:t==="fire"?{...e,phase:1,elapsed:0}:e}function ke(e,t){if(e.phase<1||e.phase>3||t<=0)return e;const a=Math.min(e.elapsed+t,V(e).total),r=E(e,a),n={...e,elapsed:a,phase:r};return r===4&&(n.last={tiles:e.tiles,glaze:e.glaze,target:e.target,hold:e.hold}),n}function ye(e,t){return e.phase!==0||e.review||t.phase!=="down"||!t.ray?e:O(e,"tile",ie(t.ray,R(e)))}function R(e){const t=N(e);return{tiles:t.tiles,selected:t.selected,glaze:t.glaze,phase:t.phase,target:t.target,hold:t.hold,lightAngle:t.lightAngle,...F(t)}}const Se={layers:[{freq:856,time:.16,attack:.002,release:.15,volume:.073},{freq:1910,time:.08,release:.075,volume:.033}]},we={layers:[{wave:"noise",filter:[800,190],time:.33,attack:.044,release:.2,volume:.085,seed:84},{wave:"triangle",freq:[140,69],time:.17,attack:.005,release:.14,volume:.085}]},ze={id:"tile-kiln",title:"Tile Kiln",type:"Iznik pattern workshop",theme:"paper",accent:"#377784",intro:"Lay out the motifs of nine tiles, choose a glaze and start a quickened firing. Look at the cooled surface under a moving light.",panel:"Pattern and firing",sceneLabel:"An Iznik panel of nine patterned tiles in front of the kiln",exportLabel:"Save the panel as PNG",initial:B,restore:be,save:xe,apply:O,tick:ke,pointer:ye,view:R,checkpoint:(e,t)=>e.phase===4&&t.phase!==4,controls(e){const t=[],a=N(e);if(!e.review&&e.phase===0){const r=e.tiles[e.selected];t.push({kind:"tile",key:"tile",label:"Choose a tile",value:e.selected,options:e.tiles.map((n,l)=>({value:l,label:String(l+1),tile:{...n,color:n.palette}}))},{key:"motif",label:"Motif",value:r.motif,options:ue},{key:"turn",label:"Turn",value:r.turn,options:he},{key:"palette",label:"Underglaze colour",value:r.palette,options:ve},{key:"glaze",label:"Glaze",value:e.glaze,options:q},{kind:"range",key:"target",label:"Peak temperature",min:880,max:1060,step:10,value:e.target,display:e.target+" °C"},{kind:"range",key:"hold",label:"Soak",min:1,max:5,value:e.hold,display:e.hold+" / 5"})}return t.push({kind:"range",key:"light",label:"Inspection light",min:-65,max:65,value:a.lightAngle,display:(a.lightAngle>0?"+":"")+a.lightAngle+"°"}),t},actions(e){if(e.review)return[{key:"back",label:"Back to the draft",primary:!0}];if(e.phase===4)return[{key:"edit",label:"Rework the panel",primary:!0}];if(e.phase>0)return[{key:"busy",label:L[e.phase]+"…",disabled:!0}];const t=[{key:"fire",label:"Fire the kiln",primary:!0}];return e.last&&t.push({key:"inspect",label:"Look at the last fired panel"}),t},metrics(e){const t=N(e),a=F(t),r=[{label:"Kiln",value:L[t.phase]},{label:"Temperature",value:a.temperature+" °C"},{label:"Surface",value:t.phase===4?ge(t):q[t.glaze].label}];return t.phase===0&&r.push({label:"Tile",value:e.selected+1+" / 9"}),t.phase>0&&t.phase<4&&r.push({label:"Firing",value:Math.round(a.progress*100)+"%"}),t.phase===4&&r.push({label:"Peak",value:t.target+" °C"}),r},status(e){const t=N(e);if(t.phase===1)return"The kiln is heating. Tile and glaze climb together towards the peak temperature.";if(t.phase===2)return"The peak temperature is reached. The glaze matures while the kiln soaks.";if(t.phase===3)return"The tiles are cooling. When the kiln is back to room temperature you can inspect the panel.";if(t.phase===4){const a=F(t).maturity;return(e.review?"Last panel · ":"")+(a<-.23?"Underfired. The glaze stayed dry and matt.":a>.23?"Overfired. The glaze ran at the edges and the colours faded.":"A balanced glaze. Move the light to see the reflection slide over the motifs.")}return"In this model a "+q[e.glaze].label.toLowerCase()+" glaze comes out balanced at "+q[e.glaze].ideal+" °C with a soak of 3/5."},tone(e,t,a){return t===a?null:e==="fire"?we:e==="motif"||e==="turn"||e==="palette"?Se:null}};function Ue({children:e}={}){return J(()=>Q({work:ze,sculpt:de}),"Experience")}export{Ue as Experience,Ue as default};
