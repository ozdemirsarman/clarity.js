import {Geometry,Texture} from '@clarity-js/gl'
import {random} from '../caldera/land.js'
import {lightningField} from './streetLightning.js'

// Each channel comes from a different scale of aggregate. The field repeats
// seamlessly, including its first derivatives where wetness crosses a tile.
export function asphaltTexture(){
  const n=256,texels=new Uint8Array(n*n*4),rng=random(692052)
  const fields=[4,9,22,53].map(size=>({size,field:Float32Array.from({length:size*size},()=>rng())}))
  function sample({size,field},x,z){
    const i=x*size/n,j=z*size/n,ix=Math.floor(i),iz=Math.floor(j)
    const a=i-ix,b=j-iz,u=a*a*(3-2*a),v=b*b*(3-2*b)
    const at=(i,j)=>field[(j%size)*size+i%size]
    return (at(ix,iz)*(1-u)+at(ix+1,iz)*u)*(1-v)+(at(ix,iz+1)*(1-u)+at(ix+1,iz+1)*u)*v
  }
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const [patch,bed,aggregate,chips]=fields.map(f=>sample(f,x,z)),i=(z*n+x)*4
    texels[i]=Math.round(255*(.39*patch+.36*bed+.17*aggregate+.08*chips))
    texels[i+1]=Math.round(255*(.48*aggregate+.33*chips+.19*rng()))
    texels[i+2]=Math.round(255*(.30*bed+.42*aggregate+.28*chips))
    texels[i+3]=Math.round(255*rng())
  }
  return new Texture({width:n,height:n,data:texels,wrap:'repeat',filter:'linear',mipmap:true,anisotropy:4})
}
export function streetGeometry(){
  const pos=[],facies=[]
  function quad(a,b,c,d,k){
    for(const p of [a,b,c,a,c,d]){pos.push(...p);facies.push(k)}
  }
  // A sloping rain gutter and the worn rounded nose of the raised curb
  // preserve a thin bright silhouette at all three camera angles.
  const section=[[-45,.16],[.354,.16],[.410,.149],[.441,.120],[.45,.033],[.482,.012],[.622,-.017],[.71,-.016],[.91,0],[120,0]]
  const kinds=[1,2,2,3,3,4,4,4,0]
  for(let n=1;n<section.length;n++){
    const [z0,y0]=section[n-1],[z1,y1]=section[n]
    quad([-120,y0,z0],[-120,y1,z1],[120,y1,z1],[120,y0,z0],kinds[n-1])
  }
  return new Geometry({attributes:{position:{size:3,data:pos},facies:{size:1,data:facies}}})
}

export const streetVertex=`
in vec3 position;in float facies;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
out vec3 W;out float kind;
void main(){vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;kind=facies;gl_Position=projectionMatrix*viewMatrix*p;}
`
export const streetFragment=`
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
${lightningField}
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
`
