import{T as pe,G as de,E as me,N as E}from"./exhibits-BD7atfrX.js";import{r as ve,u as ee,T as H,B as J}from"./land-DJ9Tslul.js";import{p as O,c as re,d as Y,t as ge}from"./craftSolid-CL26_fpK.js";import{b as R}from"./harbourShade-BJc3U79n.js";const ue=`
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
`;function Re(){const t=new Uint8Array(262144),p=ve(692052),l=[4,9,22,53].map(o=>({size:o,field:Float32Array.from({length:o*o},()=>p())}));function s({size:o,field:n},m,c){const r=m*o/256,a=c*o/256,i=Math.floor(r),v=Math.floor(a),d=r-i,u=a-v,b=d*d*(3-2*d),x=u*u*(3-2*u),g=(y,k)=>n[k%o*o+y%o];return(g(i,v)*(1-b)+g(i+1,v)*b)*(1-x)+(g(i,v+1)*(1-b)+g(i+1,v+1)*b)*x}for(let o=0;o<256;o++)for(let n=0;n<256;n++){const[m,c,r,a]=l.map(v=>s(v,n,o)),i=(o*256+n)*4;t[i]=Math.round(255*(.39*m+.36*c+.17*r+.08*a)),t[i+1]=Math.round(255*(.48*r+.33*a+.19*p())),t[i+2]=Math.round(255*(.3*c+.42*r+.28*a)),t[i+3]=Math.round(255*p())}return new pe({width:256,height:256,data:t,wrap:"repeat",filter:"linear",mipmap:!0,anisotropy:4})}function je(){const e=[],t=[];function p(o,n,m,c,r){for(const a of[o,n,m,o,m,c])e.push(...a),t.push(r)}const l=[[-45,.16],[.354,.16],[.41,.149],[.441,.12],[.45,.033],[.482,.012],[.622,-.017],[.71,-.016],[.91,0],[120,0]],s=[1,2,2,3,3,4,4,4,0];for(let o=1;o<l.length;o++){const[n,m]=l[o-1],[c,r]=l[o];p([-120,m,n],[-120,r,c],[120,r,c],[120,m,n],s[o-1])}return new de({attributes:{position:{size:3,data:e},facies:{size:1,data:t}}})}const Ae=`
in vec3 position;in float facies;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
out vec3 W;out float kind;
void main(){vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;kind=facies;gl_Position=projectionMatrix*viewMatrix*p;}
`,Se=`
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
${ue}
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
`,h={paint:0,bright:1,rubber:2,glass:3,inside:4,head:5,tail:6,amber:7,alloy:8,plate:9},f={paint:[.158,.255,.315],flank:[.127,.215,.273],inset:[.07,.119,.148],mouth:[.015,.024,.036],chrome:[.52,.58,.62],dull:[.27,.295,.31],black:[.025,.033,.044],tyre:[.035,.04,.048],blackwall:[.022,.026,.033],glass:[.041,.081,.115],badge:[.82,.79,.69],leather:[.075,.073,.079],lamp:[.73,.73,.6],red:[.56,.025,.035],amber:[.7,.3,.07]},w=(e,t,p,l,s=h.bright,o=7)=>ge(e,t,t.map(()=>p),l,s,o);function se(e,t,p,l,s,o,n,m,c,r=36){const a=Array.from({length:r+1},(i,v)=>{const d=H*v/r;return t.map((u,b)=>u+p[b]*s*Math.cos(d)+l[b]*o*Math.sin(d))});w(e,a,n,m,c,7)}function q(e,t,p,l,s){let o=ee(re(Y(t[1],t[0]),Y(t.at(-1),t[0])));o[0]*s[0]+o[1]*s[1]+o[2]*s[2]<0&&(o=o.map(n=>-n)),e.face(t,p,l,1,null,o)}function P(e,t,p,l,s,o,n){let m;for(const c of t){const r=p.map(a=>{const i=l(c,a),v=1e-4,d=ee(re(Y(l(c+v,a),l(c-v,a)),Y(l(c,a+v),l(c,a-v)))),u=s(i);if(d[0]*u[0]+d[1]*u[1]+d[2]*u[2]<0)for(let b=0;b<3;b++)d[b]*=-1;return e.vertex(i,d,o,n,1,c,a)});if(m)for(let a=1;a<p.length;a++)e.index.push(m[a-1],r[a-1],r[a],m[a-1],r[a],m[a]);m=r}}const S=(e,t,p)=>Array.from({length:p+1},(l,s)=>e+(t-e)*s/p),U=[[-2.244,.755,.653,.693],[-2.18,.824,.704,.724],[-2.014,.857,.733,.733],[-1.7,.889,.753,.741],[-1.38,.904,.77,.75],[-.98,.876,.787,.779],[-.6,.845,.802,.814],[-.27,.843,.813,.799],[.15,.845,.815,.792],[.56,.862,.817,.803],[.82,.898,.835,.812],[1.04,.914,.87,.823],[1.38,.912,.874,.836],[1.75,.889,.867,.831],[2.08,.866,.851,.811],[2.24,.82,.832,.801]];function C(e,t){const p=U.findIndex(o=>o[0]>e);if(p===0)return U[0][t];if(p<0)return U.at(-1)[t];const l=U[p-1],s=U[p];return l[t]+(s[t]-l[t])*(e-l[0])/(s[0]-l[0])}const le=(e,t,p)=>Math.min(p,Math.max(t,e)),$=e=>(e=le(e,0,1),e*e*(3-2*e)),Q=[-1.37,1.37],ie=.319,j=.361;function oe(e){let t=.214+.009*Math.cos(e*1.9);for(const p of Q){const l=e-p;Math.abs(l)<=j&&(t=Math.max(t,ie+Math.sqrt(Math.max(0,j*j-l*l))))}return e<-1.91&&(t+=.104*$((-1.91-e)/.34)),e>1.85&&(t+=.076*$((e-1.85)/.39)),t}function Z(e,t,p){const l=le((t-.2)/(C(e,2)-.2),0,1),s=.028*Math.sin(l*Math.PI)-.067*(1-l)**2-.018*$((l-.91)/.09);return p*(C(e,1)+s)}const K=(e,t)=>{const p=.054*(1-$((e+.77)/.23))+.01,l=t*C(e,1)*.978,s=p*Math.exp(-(((Math.abs(t)-.79)/.155)**2))*Math.max(0,1-t*t),o=C(e,3)*(1-t*t)+C(e,2)*t*t+s;return[e,o,l]};function be(e){const t=new Set([...S(-2.244,2.24,84),...U.map(l=>l[0])]);for(const l of Q){for(let s=0;s<=40;s++)t.add(l+j*Math.cos(Math.PI*s/40));t.add(l-j-.001),t.add(l+j+.001)}const p=[...t].sort((l,s)=>l-s).filter((l,s,o)=>s===0||l-o[s-1]>1e-6);P(e,p,S(-1,1,30),K,()=>[0,1,0],f.paint,h.paint);for(const l of[-1,1]){P(e,p,[0,.07,.16,.3,.5,.7,.84,.93,1],(r,a)=>{const i=oe(r)+(C(r,2)-oe(r))*a;return[r,i,Z(r,i,l)]},()=>[0,0,l],f.flank,h.paint);for(const r of Q){const a=S(0,Math.PI,36).map(i=>{const v=r+j*Math.cos(i),d=ie+j*Math.sin(i);return[v,d,Z(v,d,l)+l*.005]});w(e,a,.01,f.paint,h.paint);for(let i=1;i<a.length;i++){const v=a[i-1],d=a[i],u=.092*l;q(e,[v,d,[d[0],d[1],d[2]-u],[v[0],v[1],v[2]-u]],f.black,h.rubber,[r-(v[0]+d[0])*.5,-.5,0])}}const o=(r,a=.0055,i=f.mouth,v=h.inside)=>w(e,r.map(([d,u])=>[d,u,Z(d,u,l)+l*.005]),a,i,v);o([[-.64,.79],[-.625,.66],[-.57,.38],[-.49,.284],[-.41,.27],[.65,.266],[.736,.303],[.775,.49],[.791,.706],[.819,.821]]),o([[-2.06,.7],[-1.2,.712],[.4,.716],[1.6,.712],[2.1,.7]],.0072,f.chrome,h.alloy);for(const r of[.254,.275,.29])o([[-.97,r],[-.65,r],[.72,r],[.983,r+.032]],.006,r===.275?f.chrome:f.dull,h.alloy);const n=Z(.555,.729,l);w(e,[[.51,.74,n+l*.014],[.523,.755,n+l*.035],[.649,.756,n+l*.033],[.663,.744,n+l*.008]],.012,f.chrome),O(e,[.628,.698,n+l*.005],[.013,.013,.013],f.dull,h.alloy);const m=S(-2.17,-.625,31).map(r=>{const a=K(r,l*.714);return a[1]+=.003,a});w(e,m,.0051,f.mouth,h.inside);const c=S(-.62,.62,26).map(r=>{const a=K(-.608,r/C(-.608,1));return a[1]+=.004,a});l>0&&w(e,c,.0048,f.mouth,h.inside)}}function xe(e){be(e)}function A(e,t,p,l,s,o,n,m,c=42){const r=[];for(let a=0;a<o.length;a++){const[i,v]=o[a],d=o[Math.max(0,a-1)],u=o[Math.min(a+1,o.length-1)],b=u[0]-d[0],x=u[1]-d[1],g=[];for(let k=0;k<c;k++){const M=H*k/c,_=Math.cos(M),ce=Math.sin(M),te=p.map((V,L)=>V*_+l[L]*ce),fe=t.map((V,L)=>V+te[L]*i+s[L]*v),he=ee(te.map((V,L)=>V*x-s[L]*b));g.push(e.vertex(fe,he,n,m,1,k/c,a/(o.length-1)))}const y=r.at(-1);if(y)for(let k=0;k<c;k++){const M=(k+1)%c;e.index.push(y[k],g[k],g[M],y[k],g[M],y[M])}r.push(g)}}const W=[1,0,0],I=[0,1,0],X=[0,0,1],F=[-1,0,0];function ye(e,t,p){const l=[t,.319,p*.758],s=[0,0,p],o=(n,m,c)=>[t+n,.319+m,p*(.758+c)];A(e,l,W,I,s,[[.219,-.088],[.283,-.095],[.309,-.083],[.319,-.05],[.319,.058],[.313,.082],[.303,.095],[.276,.104],[.226,.106],[.204,.095],[.175,.063]],f.blackwall,h.rubber,70);for(let n=0;n<60;n++){const m=H*n/60,c=(r,a,i)=>o(i*Math.cos(r),i*Math.sin(r),a);w(e,[c(m-.016,-.065,.316),c(m+.007,.009,.32),c(m+.014,.063,.318)],.0028,f.tyre,h.rubber,5)}se(e,o(0,0,.102),W,I,.275,.275,.0029,[.107,.112,.118],h.rubber,62),A(e,l,W,I,s,[[.215,.093],[.21,.115],[.202,.118],[.194,.11],[.177,.086],[.143,.059],[.001,.054]],f.chrome,h.bright,58),A(e,l,W,I,s,[[.173,.065],[.16,.069],[.001,.064]],f.black,h.inside);for(let n=0;n<5;n++){const m=H*n/5+.3,c=(x,g,y)=>o(x*Math.cos(g),x*Math.sin(g),y),r=c(.061,m-.48,.106),a=c(.061,m+.48,.106),i=c(.162,m-.19,.092),v=c(.169,m+.21,.092),d=c(.139,m,.126),u=c(.064,m,.137);q(e,[r,i,d,u],f.chrome,h.bright,s),q(e,[u,d,v,a],f.dull,h.alloy,s);const b=c(.074,m+.57,.117);O(e,b,[.01,.01,.008],f.chrome,h.bright)}A(e,l,W,I,s,[[.066,.112],[.062,.139],[.045,.152],[.002,.151]],f.chrome,h.bright,32)}function we(e){const p=[[-.735,.665],[-.7,.69],[.7,.69],[.735,.665],[.735,.415],[.7,.388],[-.7,.388],[-.735,.415]].map(([s,o])=>[-2.253,o,s]);q(e,p,f.mouth,h.inside,F),w(e,[...p,p[0]],.014,f.chrome,h.bright,7);for(let s=-17;s<=17;s++){const o=s*.041;Math.abs(Math.abs(o)-.465)<.2||w(e,[[-2.256,.4,o],[-2.256,.675,o]],.003,[.105,.118,.13],h.alloy,5)}for(const s of[.455,.535,.615])w(e,[[-2.258,s,-.69],[-2.258,s,.69]],.0052,[.16,.19,.2],h.alloy,5);w(e,[[-2.262,.535,-.25],[-2.262,.535,.25]],.009,f.chrome);for(const s of[-1,1]){const o=(r,a,i=-2.242)=>[i,a,s*r];q(e,[o(.735,.69),o(.83,.672),o(.835,.43),o(.735,.392)],f.paint,h.paint,F);for(const[r,a,i,v]of[[.585,.54,.088,0],[.365,.54,.088,0]]){const d=[-2.262,a,s*r];A(e,d,X,I,F,[[i*1.22,-.012],[i*1.16,.019],[i*1.08,.034],[i*1,.019]],f.mouth,h.inside,40),A(e,d,X,I,F,[[i*1.08,.018],[i*1.04,.031],[i*.91,.038]],f.chrome,h.bright,36),A(e,d,X,I,F,[[i*.93,.03],[i*.7,.046],[i*.24,.051],[1e-4,.053]],v?[.49,.45,.27]:f.lamp,h.head,38);for(let u=-3;u<=3;u++){const b=u*i*.205,x=Math.sqrt(i*i*.84-b*b)*.84;w(e,[[d[0]-.048,a-x,d[2]+b],[d[0]-.055,a,d[2]+b],[d[0]-.048,a+x,d[2]+b]],.0019,[.49,.5,.45],h.head,4)}}const n=[o(0,.352,-2.307),o(.4,.364,-2.314),o(.724,.369,-2.321),o(.832,.395,-2.252),o(.854,.411,-2.05)];for(let r=1;r<n.length;r++){const a=n[r-1],i=n[r],v=(d,u,b)=>[d[0]+b,d[1]+u,d[2]];q(e,[v(a,.029,.012),v(i,.029,.012),i,a],f.chrome,h.bright,[-1,.5,s*.26]),q(e,[a,i,v(i,-.046,.009),v(a,-.046,.009)],f.dull,h.bright,[-1,-.12,s*.22])}const m=[-2.227,.277,s*.575];R(e,m,[.041,.051,.147],f.chrome,h.bright),R(e,[m[0]-.023,m[1],m[2]],[.014,.036,.125],f.amber,h.amber);const c=(r,a,i=0)=>[2.231+.052*(a-.5)+i,a,s*r];q(e,[c(0,.8),c(.807,.829),c(.819,.393),c(.72,.3),c(0,.31)],f.paint,h.paint,W),q(e,[c(0,.742,.009),c(.773,.772,.009),c(.755,.454,.009),c(0,.441,.009)],f.inset,h.paint,W);{const r=[c(.2,.675,.019),c(.745,.69,.019),c(.735,.53,.019),c(.2,.515,.019)];w(e,[...r,r[0]],.011,f.chrome,h.bright),q(e,r.map(a=>[a[0]+.005,a[1],a[2]]),f.red,h.tail,W);for(let a=1;a<=3;a++){const i=a/4,v=r[0].map((u,b)=>u*(1-i)+r[3][b]*i),d=r[1].map((u,b)=>u*(1-i)+r[2][b]*i);v[0]+=.009,d[0]+=.009,w(e,[v,d],.003,[.32,.016,.035],h.tail,5)}}w(e,[c(0,.413,.09),c(.69,.424,.09),c(.827,.433,.06),[2.15,.457,s*.86]],.033,f.chrome);for(const r of[.563,.649])A(e,[2.189,.228,s*r],X,I,W,[[.034,0],[.034,.096],[.029,.106],[.022,.099],[.021,.07]],f.chrome,h.bright,24)}const l=(s,o,n,m)=>[m+.052*Math.abs(o)**2,n+.014*Math.abs(o),o*s];for(const s of[-1,1]){const o=(n,m,c)=>l(s,n,m,c);q(e,[o(0,.33,-2.258),o(.665,.346,-2.267),o(.788,.345,-2.226),o(.763,.228,-2.181),o(.526,.199,-2.178),o(.284,.206,-2.197),o(0,.224,-2.198)],f.flank,h.paint,[-1,-.15,.12*s]),q(e,[o(.763,.228,-2.181),o(.788,.345,-2.226),[-2.14,.387,.85*s],[-1.98,.236,.841*s]],f.flank,h.paint,[-.3,-.06,s]);for(let n=0;n<3;n++)w(e,[o(.24,.252+n*.019,-2.231),o(.475,.249+n*.019,-2.215)],.0044,f.black,h.rubber,5)}O(e,[2.245,.6,0],[.022,.034,.034],f.chrome,h.bright),R(e,[-2.31,.259,0],[.025,.116,.26],f.black,h.inside),R(e,[-2.324,.259,0],[.004,.092,.231],f.badge,h.plate);for(const s of[-.069,-.044,-.009,.028,.06])R(e,[-2.329,.26,s],[.006,.047,.012],f.mouth,h.inside)}function ke(e){for(const t of[-1.37,1.37])for(const p of[-1,1])ye(e,t,p);we(e)}const z=S(0,1,12),D=S(-1,1,18),T=(e,t,p)=>e.map((l,s)=>l+(t[s]-l)*p);function G(e,t){const p=1-e*e;return[-.624+.522*t+.045*e*e,.816+.46*t+.022*p,(.753-.175*t)*e]}function ae(e,t){return[-.102+.754*t+e*e*(.045+.014*t),1.276-.019*t+.04*(1-e*e)+.035*Math.sin(Math.PI*t),e*(.578+.015*Math.sin(Math.PI*t)-.009*t)]}function N(e,t){return[.652+.059*e*e+(.53-.03*e*e)*t,1.257+.04*(1-e*e)-(.43+.03*(1-e*e))*t+.022*Math.sin(Math.PI*t),e*(.569+.05*t)]}function B(e,t,p=.01){w(e,t,p*1.18,f.black,h.rubber);const l=t.map(([s,o,n])=>[s,o+.77*p,n+Math.sign(n)*p*.47]);w(e,l,.71*p,f.chrome,h.bright)}function qe(e,t){P(t,D,z,G,()=>[-.65,.73,0],f.glass,h.glass),P(e,D,z,ae,()=>[0,1,0],f.paint,h.paint),P(t,D,z,N,()=>[.39,.92,0],f.glass,h.glass);for(const n of[G,N])for(const m of[0,1])B(e,D.map(c=>n(c,m)),.009);for(const n of[-1,1]){B(e,z.map(g=>G(n,g)),.018),B(e,z.map(g=>ae(n,g)),.009),B(e,z.map(g=>N(n,g)),.012);const m=G(n,0),c=G(n,1),r=[.733,.82,n*.795],a=[.534,1.263,n*.581],i=(g,y)=>T(T(m,r,g),T(c,a,g),y);P(t,z,z,i,()=>[0,.36,n],f.glass,h.glass),B(e,[m,r],.01),B(e,[c,a],.011),B(e,[a,r],.017),P(e,z,z,(g,y)=>{const k=T(a,r,y),M=N(n,y),_=T(k,M,g);return _[2]+=n*.045*Math.sin(Math.PI*g)*Math.sin(Math.PI*y),_},()=>[0,.39,n],f.paint,h.paint),P(e,z,z,(g,y)=>{const k=N(n,y),M=[.7+.52*y,1.24-.405*y,n*(.612+.2*y)];return T(k,M,g)},()=>[0,.6,n],f.paint,h.paint),P(e,z,z,(g,y)=>{const k=T(r,[1.25,.845,n*.85],g),M=N(n,g);return T(k,M,y)},()=>[0,.5,n],f.paint,h.paint);const u=[i(.3,.015),i(.19,.982)];B(e,u,.006);const b=[-.487,.906,n*.969];w(e,[[-.47,.806,n*.833],[-.456,.839,n*.908],[-.481,.896,n*.955]],.017,f.chrome,h.bright),O(e,b,[.072,.044,.09],f.chrome,h.bright),q(e,[[b[0]+.04,.938,n*.9],[b[0]+.052,.936,n*1.021],[b[0]+.052,.881,n*1.017],[b[0]+.039,.883,n*.905]],f.dull,h.glass,[1,0,0]);const x=.337*n;R(e,[.18,.894,x],[.36,.11,.361],f.leather,h.inside),q(e,[[.4,.889,x-.182],[.47,1.113,x-.155],[.47,1.113,x+.155],[.4,.889,x+.182]],f.leather,h.inside,[1,.1,0]),q(e,[[.356,.884,x+.174],[.421,1.105,x+.149],[.421,1.105,x-.149],[.356,.884,x-.174]],f.leather,h.inside,[-1,0,0]);for(let g=1;g<6;g++)w(e,[[.359+.01*g,.887+.034*g,x-.138],[.359+.01*g,.887+.034*g,x+.138]],.0045,f.black,h.rubber,5);w(e,[[.361,.884,x-.167],[.426,1.105,x-.144],[.448,1.118,x],[.426,1.105,x+.144],[.361,.884,x+.167]],.009,f.black,h.rubber)}R(e,[-.417,.887,0],[.293,.137,1.32],f.black,h.inside);const p=[-.238,.987,.337],l=[0,0,1],s=[.29,.957,0];se(e,p,l,s,.128,.128,.01,f.black,h.rubber,36);for(let n=0;n<3;n++){const m=H*n/3+.12,c=p.map((r,a)=>r+.116*(l[a]*Math.cos(m)+s[a]*Math.sin(m)));w(e,[p,c],.008,f.dull,h.alloy)}w(e,[[-.05,.843,0],[-.019,.918,.022]],.009,f.chrome),O(e,[-.019,.921,.022],[.017,.017,.017],f.black,h.rubber);const o=[-.122,1.215,0];w(e,[[-.15,1.26,0],o],.005,f.dull,h.alloy),R(e,o,[.038,.042,.164],f.black,h.rubber)}function ze(e){for(let t=0;t<2;t++){const p=11+t;w(e,[[0,0,.008],[.028,.032,.019],[.186,.078,.021],[.256,.054,.014]],.0063,f.dull,p),w(e,[[.133,.059,.012],[.238,.062,.014],[.389,.054,.014]],.009,f.black,p)}}const Me=`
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
}`,Pe=`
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
}`;function ne(e,t=!1){return me({vertex:Me,fragment:Pe,uniforms:e,cull:"none",...t?{blend:"alpha",depthWrite:!1}:{}})}function Ce(){const e=new E;e.name="Two-door coupe, 1960s";const t=new J,p=new J;xe(t),ke(t),qe(t,p);const l=new J;ze(l);const s={value:new Float32Array([0,.74,0,0])},o={value:new Float32Array([0,1,0,0])},n={conditions:s,lamps:o},m=ne(n),c=new E(t.geometry(),m),r=new E(p.geometry(),ne(n,!0)),a=new E(l.geometry(),m);c.name="Stamped steel, brightwork, wheels and driver compartment",r.name="Curved windshield, rear and door glazing",a.name="Twin rain-sensitive windshield wipers",a.cull=!1,r.order=6,e.add(c,a,r);let i=0,v=null;return{root:e,update(d={}){const u=d.time||0,b=d.rain??.74,x=Math.min(1,b+(d.sleet||0)*.83);v!==null&&u<v&&(i=0);const g=v===null?0:Math.min(.2,Math.max(0,u-v));x>.05?i=(i+g*(2.1+3.1*x))%(Math.PI*2):i>.001&&(i=Math.min(Math.PI*2,i+g*4.3)%(Math.PI*2)),v=u;const y=s.value,k=o.value;y[0]=u,y[1]=x,y[2]=d.cover||0,y[3]=d.bolt||0,k[0]=d.lights||0,k[1]=d.neon??1,k[3]=i},dispose(){c.geometry.dispose(),r.geometry.dispose(),a.geometry.dispose()}}}export{Re as a,Ae as b,Ce as c,Se as d,ue as l,je as s};
