// Input points use the same bottom-left coordinate system as the liquid and the GPU.
export function tubPoint(x, y, aspect = 1.6, out = []) {
  const scale = Math.min(aspect, 2.15)
  const side = Math.min(aspect * .426, .87)
  const u = (x - .5) * scale / (2 * side) + .5
  const v = (y - .5) / .8 + .5
  if (u < 0 || u > 1 || v < 0 || v > 1) return null
  out[0] = u
  out[1] = v
  return out
}

export const fragment = /* glsl */ `
in vec2 vUv;out vec4 ink;
uniform vec2 uResolution,uFx;uniform vec4 uA,uB,uC;uniform float uTime;uniform sampler2D tField;

float hashM(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);}
float noiseM(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashM(i),hashM(i+vec2(1,0)),f.x),mix(hashM(i+vec2(0,1)),hashM(i+1.),f.x),f.y);}
float fbmM(vec2 p){return noiseM(p)*.56+noiseM(p*2.13+7.)*.28+noiseM(p*4.41-13.)*.16;}
float aaM(float d){float w=max(.00036,.66*fwidth(d));return 1.-smoothstep(-w,w,d);}
float boxM(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float segM(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;return aaM(length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-w);}
vec3 dyeM(int c){
 if(c==0)return vec3(.065,.155,.250);
 if(c==1)return vec3(.055,.455,.435);
 if(c==2)return vec3(.740,.240,.191);
 if(c==3)return vec3(.785,.562,.238);
 if(c==4)return vec3(.883,.806,.643);
 return vec3(.369,.195,.317);
}
vec4 readM(int i){return texelFetch(tField,ivec2(i%32,i/32),0);}
vec3 marbling(vec2 coordinate,float metric,float pixel,float printed){
 vec2 size=vec2(metric,1.);
 vec2 p=coordinate*size;
 float density=fbmM(p*19.);
 vec2 water=vec2(noiseM(p*vec2(91.,38.)),noiseM(p*vec2(48.,83.)+16.))-.5;
 p+=water*.0019*(1.-printed);
 vec3 base=vec3(.831,.782,.625)*(.96+.077*density);
 vec3 color=base;
 int count=int(uA.x+.5);
 for(int n=0;n<72;n++){
   int i=count-1-n;if(i<0)break;
   vec4 a=readM(2*i),b=readM(2*i+1);
   vec2 center=a.yz*size;float r=max(a.w,.0015);int type=int(a.x+.5);
   if(type==1){
     // Inverse area-preserving radial map for a drop expanding at the surface.
     vec2 d=p-center;float radius=max(.00001,length(d));vec2 axis=d/radius;
     float seed=float(i)*1.293+uB.y*.023;
     float scallop=sin(axis.x*7.3+axis.y*3.9+seed)*.030+sin(axis.y*13.-axis.x*9.+seed*2.)*.017;
     float edge=r*(1.+scallop)+.0014*sin(p.x*285.+p.y*173.+seed);
     float t=radius/max(.001,edge);
     if(t<1.){
       int pigment=int(b.x+.5);vec3 solid=dyeM(pigment);
       float grain=fbmM(p*54.+seed),cloud=fbmM((p-center)*vec2(14.,21.)+vec2(seed,5.));
       // Settled pigment concentrates at the meniscus, with uneven pale filaments
       // just behind it. Later stylus and comb passes warp these strata together.
       vec2 sw=d/max(.002,r);
       float strata=t+.066*sin(sw.y*6.2+sw.x*3.7+seed)*(.4+.6*t)+.041*sin(sw.x*10.-sw.y*3.+seed);
       float feather=.006+.009*grain;
       float thread=exp(-abs(strata-(.836+.043*sin(seed)))/feather);
       float twin=exp(-abs(strata-(.877+.043*sin(seed)))/(.004+feather*.38));
       float inner=exp(-abs(strata-.658)/(.012+.007*grain))*smoothstep(.61,.91,cloud);
       float edgeLine=smoothstep(.951,.984,t);
       float darkLine=exp(-abs(t-.931)/(.010+.004*grain));
       color=solid*(.83+.23*cloud+.105*grain);
       color=mix(color,base, (.15+.30*cloud)*thread+.22*twin+.18*inner);
       color=mix(color,solid*.53,darkLine*.63+edgeLine*.21);
       color=mix(color,base*.92,edgeLine*.45);
       break;
     }
     p=center+d*sqrt(max(.00001,1.-edge*edge/(radius*radius)));
   } else {
     // Reconstruct the path before the tool pass. Each tine has its own
     // smooth lateral falloff and advects previously laid drops along the drag.
     vec2 stroke=b.yz*size;float span=length(stroke);
     if(span>.0001){
       vec2 axis=stroke/span,normal=vec2(-axis.y,axis.x);vec2 v=p-center;
       float x=dot(v,axis),y=dot(v,normal);
       float width=type==3?max(r*.52,.021):max(r*.91,.024);
       float longitudinal=smoothstep(-width*2.9,width*1.4,x)*(1.-smoothstep(span-width*.28,span+width*2.4,x));
       float crossFlow=exp(-abs(y)/width*1.4);
       float side=y;
       if(type==3){
         float spacing=clamp(b.w,.025,.26);
         side=(fract(y/spacing+.5)-.5)*spacing;
         float teeth=exp(-abs(side)/(spacing*.205));
         crossFlow=teeth*exp(-max(0.,abs(y)-max(.31,r*2.4))/.19);
       }
       float travel=span*(type==3?.63:.74)*crossFlow*longitudinal;
       p-=axis*travel;
       p-=normal*sign(side)*width*.19*crossFlow*longitudinal*sin(clamp(x/span,0.,1.)*6.283);
     }
   }
 }
 float dust=hashM(floor(coordinate*size/pixel));
 float fiber=noiseM(coordinate*vec2(510.*metric,132.))*.53+noiseM(coordinate*vec2(204.*metric,407.))*.47;
 float glint=uFx.x*(1.-printed)*.027*pow(.5+.5*sin(coordinate.y*71.+coordinate.x*24.+density*12.+sin(uTime*.18)*.37),7.);
 color=color*(.976+.047*dust)+glint*vec3(.65,.87,.88);
 vec3 cellulose=vec3(.929,.865,.702);
 vec3 dry=mix(color,cellulose,.081+.103*fiber+.029*dust);
 dry+=(fiber-.5)*.066;
 return mix(color,dry,printed);
}
vec3 timberM(vec2 p){
 float swirl=.013*sin(p.x*8.4)+.008*sin(p.x*21.+p.y*8.)+.010*noiseM(p*13.);
 float grain=noiseM(vec2(p.x*15.,(p.y+swirl)*315.));
 float layers=fbmM(vec2(p.x*3.8,(p.y+.018*sin(p.x*5.))*46.));
 float fine=sin((p.y+swirl+layers*.007)*735.);
 vec3 c=mix(vec3(.118,.073,.051),vec3(.343,.213,.123),.54*layers+.38*grain+.08*fine);
 float join=abs(fract((p.y+.079)/.186+.5)-.5)*.186;
 c*=.72+.28*smoothstep(.0007,.004,join);
 return c;
}
vec3 implementM(vec3 c,vec2 p,vec2 a,vec2 b,float w,int brush){
 vec2 h=b-a;float u=dot(p-a,h)/dot(h,h);
 float perpendicular=((p.x-a.x)*h.y-(p.y-a.y)*h.x)/length(h);
 float d=abs(perpendicular),u1=clamp(u,0.,1.);
 float radius=w*(.72+.28*sin(u1*2.));
 if(brush==1)radius*=mix(.27,1.,smoothstep(0.,.094,u1))*(1.-.83*smoothstep(.83,1.,u1));
 else radius*=mix(.07,1.,smoothstep(.08,.22,u1));
 float m=aaM(max(d-radius,max(-u,u-1.)*length(h)));
 float shaft=clamp(.82-.60*perpendicular/max(radius,.001),0.,1.35);
 vec3 rod=vec3(.50,.285,.116)*shaft;
 float ferrule=1.-smoothstep(.144,.151,u1);
 if(brush==1){
  rod=mix(rod,vec3(.47,.42,.32)*shaft,ferrule);
  float hairs=smoothstep(.004,.052,u1)*(1.-smoothstep(.079,.094,u1));
  rod=mix(rod,vec3(.16,.086,.054)*(.76+.24*sin(perpendicular*5100.)),hairs);
 }else{
  rod=mix(rod,vec3(.68,.61,.45)*shaft,1.-smoothstep(.23,.24,u1));
  rod=mix(rod,vec3(.69,.42,.18)*shaft,step(.24,u1)*(1.-step(.29,u1)));
 }
 c*=1.-.33*segM(p-vec2(.003,-.005),a,b,w*.93);
 return mix(c,rod,m);
}
void main(){
 float aspect=uResolution.x/max(1.,uResolution.y),display=min(aspect,2.15);
 vec2 p=(vUv-.5)*vec2(display,1.);float halfX=min(aspect*.426,.87);
 vec2 halfSize=vec2(halfX,.4),uv=p/(halfSize*2.)+.5;
 float pixel=1./max(120.,uResolution.y);
 float paper=step(.5,uA.z);float d=boxM(p,halfSize,.010);
 float shadow=1.-smoothstep(.017,.060,boxM(p-vec2(.011,-.018),halfSize+.018,.022));
 float panel=fbmM(vec2(p.x*4.+2.,p.y*7.));
 vec3 c=timberM(p)*(.87+.32*panel)*(1.-shadow*.71);
 float rim=aaM(d-.024);float s=clamp(d/.024,0.,1.);
 float brushed=noiseM(p*vec2(890.,336.));
 vec3 metal=mix(vec3(.189,.122,.075),vec3(.581,.424,.236),(.45+.55*sin(s*10.-1.))*(.83+.17*brushed));
 metal+=vec3(.24,.2,.11)*exp(-abs(s-.80)*23.)+vec3(.14,.12,.075)*exp(-abs(s-.23)*48.);
 metal*=.84+.18*noiseM(p*65.);c=mix(c,metal,rim*(1.-paper));
 vec2 corner=abs(p)-(halfSize+vec2(.006,.006));
 float screw=length(corner);float screws=aaM(screw-.0042);
 c=mix(c,vec3(.66,.49,.28)*(.75+.25*sign(corner.y)),screws*(1.-paper));
 c*=1.-.62*segM(corner,vec2(-.0022,-.0013),vec2(.0022,.0013),.00054)*(1.-paper);
 float sheetEdge=(noiseM(p*vec2(144.,327.))-.5)*.0023;
 float sheet=aaM(boxM(p-vec2(.001,.0008),halfSize+.015,.004)+sheetEdge);
 vec3 cotton=vec3(.886,.817,.676)*(.93+.073*brushed);
 c=mix(c,cotton,sheet*paper);
 if(d<.001){
  vec3 paint=marbling(uv,halfX/.4,pixel/.8,paper);
  float bank=exp(-max(0.,-d)*166.);
  paint*=1.-.29*bank*(1.-paper);
  paint+=vec3(.18,.20,.15)*exp(-abs(d+.0027)*580.)*(1.-paper);
  float wetReflection=.018*exp(-abs(uv.x*.58+uv.y-.92)*5.);
  paint+=vec3(.74,.87,.85)*wetReflection*(1.-paper)*uFx.x;
  c=mix(c,paint,aaM(d));
 }
 if(uC.w>.5 && paper<.5){
   vec2 pointer=(uC.xy-.5)*(2.*halfSize);
   vec2 delta=p-pointer;float circle=length(delta),angle=uC.z;
   vec2 dir=vec2(cos(angle),sin(angle));
   float guide=aaM(abs(circle-.012)-.00085)+segM(delta,dir*.015,dir*.030,.001);
   c=mix(c,vec3(.99,.935,.724),clamp(guide,0.,1.));
 }
 // Horsehair pigment brush and steel stylus lie on either side of the basin.
 c=implementM(c,p,vec2(-halfX-.045,-.335),vec2(-halfX-.072,.280),.0083,1);
 c=implementM(c,p,vec2(halfX+.036,.344),vec2(halfX+.074,-.305),.0068,0);
 float vignette=dot(vUv-.5,vUv-.5);c*=1.-.21*vignette;
 ink=vec4(clamp(c,0.,1.),1.);
}
`
