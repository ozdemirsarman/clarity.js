import {ISLANDS,islandY} from './terrainWorld.js'
import {treeLocations,inCreek} from './terrainMesh.js'

// Each canopy projects a soft, wind-dappled ellipsoid and a much thinner
// trunk into the light. Rays use the same moving sun as the sky and foliage.
const glNumber=n=>Number(n).toFixed(3)
const shadows=ISLANDS.filter(i=>i.hero).map(i=>{
  const clusters=treeLocations(i).filter(([x,z])=>!inCreek(i,i.x+x,i.z+z)).map(([x,z,h])=>{
    const wx=i.x+x,wz=i.z+z,y=islandY(i,wx,wz)
    return `trans*=treeShadow(wp,L,vec3(${[wx,y,wz].map(glNumber).join(',')}),${glNumber(h)},holes);`
  }).join('\n')
  return `if(distance(wp.xz,vec2(${glNumber(i.x)},${glNumber(i.z)}))<${glNumber(i.r*1.16)}){${clusters}}`
}).join('else ')
export const sharedLight=`
uniform vec4 uIsles;
float thash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float soilNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(thash(i),thash(i+vec3(1,0,0)),f.x),mix(thash(i+vec3(0,1,0)),thash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(thash(i+vec3(0,0,1)),thash(i+vec3(1,0,1)),f.x),mix(thash(i+vec3(0,1,1)),thash(i+1.),f.x),f.y),f.z);
}
vec3 solar(){
 float noon=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 return normalize(mix(vec3(-.41,.19,-.89),vec3(-.45,.65,-.68),noon));
}
vec3 sunTint(){
 float noon=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 return mix(mix(vec3(1.34,.84,.41),vec3(1.38,.63,.51),smoothstep(1.1,2.,uIsles.y)),vec3(1.13,1.15,1.08),noon);
}
float ellipsoidRay(vec3 pos,vec3 direction,vec3 center,vec3 radii){
 vec3 p=(pos-center)/radii,ray=direction/radii;
 float t=max(0.,-dot(p,ray)/dot(ray,ray)),d=dot(p+ray*t,p+ray*t);
 return 1.-smoothstep(.22,1.10,d);
}
float treeShadow(vec3 p,vec3 L,vec3 foot,float h,float holes){
 float crown=ellipsoidRay(p,L,foot+vec3(.18,h*.70,.025),vec3(h*.24,h*.31,h*.205));
 float trunk=ellipsoidRay(p,L,foot+vec3(.065,h*.24,.036),vec3(h*.017,h*.33,h*.021));
 return 1.-max(.69*trunk,crown*(.49+.47*holes));
}
float terrainShade(vec3 wp,vec3 L,bool withBuilding){
 if(wp.y<9.||wp.y>31.)return 1.;
 float holes=smoothstep(.34,.70,soilNoise(vec3(wp.xz*3.87+.018*uIsles.x,2.3))*.61+soilNoise(vec3(wp.xz*10.1,3.4))*.39);
 float trans=1.;${shadows}
 if(withBuilding&&distance(wp.xz,vec2(-2.85,.30))<20.){
  vec3 q0=(vec3(-4.59,12.62,-.90)-wp)/L,q1=(vec3(-1.12,15.26,1.49)-wp)/L;
  vec3 lo=min(q0,q1),hi=max(q0,q1);float nearT=max(.02,max(lo.x,max(lo.y,lo.z))),farT=min(hi.x,min(hi.y,hi.z));
  float roof=ellipsoidRay(wp,L,vec3(-2.85,15.35,.30),vec3(1.8,1.13,.83));
  trans*=1.-.84*max(smoothstep(-.15,.23,farT-nearT),roof);
 }
 return trans;
}
vec3 airPerspective(vec3 c,float d){
 float day=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 vec3 haze=mix(mix(vec3(.56,.46,.41),vec3(.58,.39,.45),smoothstep(1.1,2.,uIsles.y)),vec3(.39,.58,.72),day);
 float amount=clamp(1.-exp(-max(0.,d-29.)*(.0047-day*.0011)),0.,.81);
 float below=1.-smoothstep(-2.,6.,cameraPosition.y);
 vec3 cloud=mix(mix(vec3(.42,.31,.29),vec3(.47,.26,.29),smoothstep(1.,2.,uIsles.y)),vec3(.40,.49,.61),day);
 return mix(mix(c,haze,amount),cloud,below*clamp(1.-exp(-max(0.,d-3.)*.048),0.,.82));
}`
export const creekWater=`
vec3 creekWater(vec2 uv,vec3 P,vec3 N,vec3 V){
  vec3 sun=sunTint(),L=solar();float stream=uv.y*19.;
  float velocity=.66+.48*smoothstep(.68,1.,uv.y);
  float f=soilNoise(vec3(uv.x*6.,stream*.63-uIsles.x*.43*velocity,1.7));
  float filament=soilNoise(vec3(uv.x*33.+2.8*f,stream*.74-uIsles.x*.78*velocity,6.3));
  float ripple=sin(stream*4.2+f*12.+filament*2.3-uIsles.x*2.0),fres=pow(1.-abs(dot(N,V)),3.0);
  float foam=smoothstep(.74,.97,filament+.10*f)*(.43+.57*smoothstep(.27,.95,abs(uv.x*2.-1.)));
  vec3 c=mix(vec3(.008,.038,.034),vec3(.068,.142,.125),.29+.37*f+.27*fres);
  c+=sun*(.039+.13*fres)*smoothstep(.50,1.,ripple)*smoothstep(.51,.78,f);
  vec2 reflection=reflect(-V,normalize(N+vec3(.068*(filament-.5),0.,.065*(f-.5)))).xz;
  float skyGlint=.5+.5*dot(reflection,normalize(L.xz));
  vec3 skyReflection=mix(vec3(.098,.13,.156),sun*.335,pow(skyGlint,6.));
  c=mix(c,skyReflection,.06+.26*fres);
  float pebbles=soilNoise(P*vec3(9.,2.,12.));
  c=mix(c,vec3(.11,.122,.068)*(.53+.59*pebbles),smoothstep(.67,.99,abs(uv.x*2.-1.))*.51);
  c+=vec3(.31,.34,.30)*foam;
 return c;
}`
export const surfaceVertex=`
in vec3 position,normal,paint;in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform vec4 uIsles;
out vec3 vP,vN,vPaint;out vec4 vSpec;
void main(){
 vec3 p=position;float k=spec.x;
 if(k>3.5&&k<4.9){float w=(.15+.85*uIsles.z)*spec.a;p.x+=w*(.065*sin(1.44*uIsles.x+.42*p.z)+.036*sin(2.23*uIsles.x+p.y));p.z+=w*.028*cos(1.39*uIsles.x+.71*p.x);}
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vPaint=paint;vSpec=spec;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
export const surfaceFragment=`
in vec3 vP,vN,vPaint;in vec4 vSpec;uniform vec3 cameraPosition;out vec4 pixel;
${sharedLight}
${creekWater}
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=solar(),sun=sunTint();
 float k=vSpec.x,day=1.-smoothstep(.05,.98,abs(uIsles.y-1.));
 float nL=max(0.,dot(N,L)),hemi=.44+.56*max(0.,N.y);
 vec3 amb=mix(vec3(.27,.29,.34),vec3(.39,.46,.56),day)*(.69+.46*hemi);
 vec3 c=vPaint;
 if(k<.5){
  float mast=soilNoise(vP*.46),flake=soilNoise(vP*2.4+2.9*mast),grain=soilNoise(vP*14.1+2.7*flake);
  vec3 p=vP+vec3(mast*1.48,flake*.175,mast*.66);
  float a=sin(dot(p,vec3(.61,2.63,-.45))+1.5*mast+.57*sin(vP.x*1.14+vP.z*.48));
  float stratum=smoothstep(-.43,.51,a),seam=(1.-smoothstep(.017,.105,abs(a+.33)))*smoothstep(.31,.77,flake);
  float fracture=soilNoise(vec3(vP.x*1.92+vP.y*.38,vP.y*.29,vP.z*1.52-vP.y*.32));
  float joint=exp(-73.*abs(fracture-.457))*smoothstep(.37,.72,mast);
  c=mix(c*vec3(.613,.651,.69),c*vec3(1.32,1.16,1.08),.18+.50*mast+.29*stratum);
  c*=.72+.42*flake+.14*grain-.30*seam-.30*joint;
  c+=vec3(.10,.080,.063)*exp(-53.*abs(fracture-.48))*smoothstep(.37,.7,mast)*(.52+.48*grain);
  float moss=smoothstep(.68,.84,mast+.18*flake)*smoothstep(.76,1.,vSpec.y);
  c=mix(c,vec3(.109,.155,.048)*(.61+.65*grain),moss*.77);
  // Turbulent foliation resolves to the same shading at either side of a
  // polygon. Ravines darken into recesses below each projecting stratum.
  float grit=soilNoise(vP*vec3(5.9,12.2,4.7)+mast*2.1),ledge=sin(dot(p,vec3(.71,7.9,-.51))+flake*3.0);
  float fissure=pow(max(0.,1.-abs(ledge)),3.3)*smoothstep(.25,.69,flake);
  c*=.72+.49*grit-.41*fissure;
  float cavity=clamp(.19+.79*vSpec.y+.14*stratum-.24*(1.-flake),.22,1.);
  float side=max(0.,dot(N,normalize(vec3(-.87,.19,.28))));
  vec3 skyFill=mix(vec3(.085,.095,.109),vec3(.19,.236,.32),day)*(.54+.45*hemi);
  c*=skyFill+sun*(.022+.25*side+.96*nL)*cavity;
  c+=sun*vec3(.121,.064,.020)*(.37+.63*grit)*(.17+.83*max(nL,side*.71))*smoothstep(.52,.83,mast+.17*flake)*smoothstep(.70,1.,vSpec.y);
  c+=vec3(.003,.004,.005)*(.22+.78*flake)*(1.-nL);
  c+=vPaint*(.12+.31*max(N.y,0.))*max(0.,k)*2.5;
 }else if(k<1.5){
  float dry=soilNoise(vP*.48)+.24*soilNoise(vP*3.3),litter=soilNoise(vP*18.);
  c=mix(c*vec3(.66,.91,.77),vec3(.38,.32,.105),smoothstep(.27,.99,dry));
  c*=.71+.40*soilNoise(vP*6.4)+.20*litter;
  c*=amb*.71+sun*(.35+1.04*max(nL,.13))*vSpec.y*terrainShade(vP,L,true);
 }else if(k<2.5){
  c=creekWater(vSpec.zw,vP,N,V);
 }else if(k<3.5){
  float bark=soilNoise(vP*vec3(23.,3.5,19.)),plate=soilNoise(vP*vec3(7.,1.4,6.));
  c*=.70+.40*bark+.19*plate;c*=amb+.19*sun+.99*sun*nL;
 }else if(k<4.9){
  float gran=soilNoise(vP*17.);float front=.42+.58*abs(dot(N,L));
  c*=.81+.25*gran;c*=amb*.65+sun*(front*.68+.07)*(.16+.84*pow(vSpec.y,2.0));
  c+=sun*c*.35*pow(max(0.,dot(V,-L)),3.);
 }else if(k<5.5){
  float timber=soilNoise(vP*vec3(12.,3.1,19.));c*=.83+.26*timber;c*=amb+sun*(.11+nL*1.01);
 }else if(k<6.5){
  float weave=soilNoise(vP*18.7);c*=.90+.16*weave;c*=amb+sun*(.14+1.15*nL)*terrainShade(vP,L,false);
 }else if(k<7.5){
  float glint=.5+.5*sin(vP.x*17.+vP.z*6.);c=c*(.55+.45*glint)*(1.-.52*day)+vec3(.092,.075,.061)*day;
 }else{
  float s=soilNoise(vP*21.);c*=.89+.21*s;c*=amb+sun*(.21+.96*abs(dot(N,L)));
 }
 pixel=vec4(airPerspective(c,distance(cameraPosition,vP)),1.);
}`
