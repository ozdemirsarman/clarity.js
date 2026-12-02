import {Node,material} from '@clarity-js/gl'
import {Batch} from '../seedpost/craftSolid.js'
import {arcadeSigns} from './facadeSigns.js'
import {buildStreet} from './facadeStreet.js'

const vertex=`
in vec3 position,normal,paint;
in vec4 spec;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 skies;
out vec3 worldP,worldN,painted;
out vec4 surface;
void main(){
 vec3 pos=position;
 if(spec.y<0.){
  float upper=smoothstep(.59,.96,pos.y);
  float breathe=.006*sin(skies.x*1.73)+.003*sin(skies.x*.62);
  pos.y+=breathe*upper+.014*skies.w*upper;
  pos.z+=(.004*sin(skies.x*1.71)-.018*skies.w)*upper;
 }
 vec4 w=modelMatrix*vec4(pos,1.);
 worldP=w.xyz;worldN=normalize(mat3(modelMatrix)*normal);painted=paint;surface=spec;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
in vec3 worldP,worldN,painted;in vec4 surface;
uniform vec4 skies;uniform vec4 power;uniform vec3 cameraPosition;
out vec4 pixel;
float grit(vec2 v){vec3 p=fract(vec3(v.x,v.y,v.x)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float mottle(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(grit(i),grit(i+vec2(1.,0.)),f.x),mix(grit(i+vec2(0.,1.)),grit(i+1.),f.x),f.y);}
float fall(vec3 d,float slope){return 1./(1.+dot(d,d)*slope);}
float fresnel(vec3 N,vec3 V){return pow(1.-abs(dot(N,V)),3.);}
float soot(vec3 p){
 vec2 u=p.xy;
 float grain=grit(floor(u*109.));
 float drip=mottle(vec2(u.x*7.15,u.y*.49))*.56+mottle(vec2(u.x*25.,u.y*.66))*.44;
 float dirt=.27*mottle(u*1.78)+.25*mottle(u*.52)+.25*drip+.23*grain;
 return .68+.64*dirt;
}
vec3 plaster(vec3 c,vec3 P,vec3 N){
 vec2 u=abs(N.z)>.65?P.xy:P.zy;
 float chips=mottle(u*4.2)*.65+mottle(u*15.3)*.30+grit(floor(u*92.))*.05;
 float abrasion=smoothstep(.665,.79,chips);
 float plasterLine=1.-smoothstep(.008,.022,abs(fract((u.y+.24)*3.19)-.5));
 float bricks=abs(fract(u.x*2.67+.5*mod(floor((u.y+.24)*3.19+.5),2.))-.5);
 float joint=max(plasterLine,1.-smoothstep(.006,.034,bricks));
 float exposed=abrasion*(.37+.63*(1.-smoothstep(.35,2.,P.y)))*step(.7,abs(N.z));
 c=mix(c,c*vec3(.86,.65,.67)*(1.-.25*joint),exposed);
 return c*soot(P)*(.955+.045*grit(floor(u*194.)));
}
vec3 pixelGame(float kind,vec2 uv,vec3 hue,float t){
 vec2 dots=floor(uv*vec2(43.,35.));
 vec2 q=(dots+.5)/vec2(43.,35.);
 if(kind>10.5){
  vec2 pos=floor(uv*vec2(60.,12.));float v=step(.49,fract(pos.x*.124+sin(pos.y*.82)*.11));
  float wedge=smoothstep(.05,.62,abs(q.x-.5)*1.4+.22*sin(q.x*18.+q.y*5.));
  float bar=step(.26,q.y)*step(q.y,.74)*step(.23,q.x)*step(q.x,.77)*v;
  return hue*(.066+.38*wedge+.68*bar);
 }
 float scan=.88+.12*mod(dots.y,2.);
 vec3 c=vec3(.019,.021,.046)+hue*.028;
 if(kind<8.5){
  float row=floor((dots.y-15.)/5.);vec2 cell=mod(dots-vec2(floor(2.*sin(t*2.1)),0.),vec2(8.,5.));
  float alien=step(14.,dots.y)*step(dots.y,29.)*step(1.,cell.x)*step(cell.x,5.)*step(1.,cell.y)*step(cell.y,3.);
  alien*=1.-step(cell.y,1.)*step(2.,cell.x)*step(cell.x,4.);
  alien*=1.-step(3.,cell.y)*step(abs(cell.x-3.),.1);
  c+=hue*alien*(.55+.18*row);
  float ship=step(abs(dots.x-(19.+floor(13.*sin(t*.86)))),max(0.,5.-dots.y))*step(1.,dots.y)*step(dots.y,5.);
  c+=vec3(.98,.66,.27)*ship;
  c+=hue*step(abs(dots.x-(19.+floor(13.*sin(t*.86-.6)))),.6)*step(abs(dots.y-mod(t*19.,25.)),1.3);
 }else if(kind<9.5){
  float h=.65,center=.48+.10*sin(t+q.y*4.);
  float mountain=.71+.09*sin(floor(q.x*28.)*.37)+.056*cos(q.x*23.);
  c+=hue*smoothstep(mountain+.01,mountain+.08,q.y)*.18;
  float edge=abs(abs(q.x-center)-max(0.,h-q.y)*.70);
  c+=hue*(1.-smoothstep(.012,.036,edge))*step(q.y,h);
  c+=vec3(.85,.57,.23)*step(abs(q.x-center),.027)*step(q.y,h)*step(.5,fract(t*1.8+1./max(.15,h-q.y)));
 }else{
  float star=step(.965,grit(dots+vec2(0.,floor(t*2.))))*.68;
  vec2 cell=floor(vec2(dots.x/5.,dots.y/3.));
  c+=vec3(star)+hue*step(21.,dots.y)*step(dots.y,30.)*step(.7,mod(dots.x,5.))*step(.6,mod(dots.y,3.))*(.48+.45*grit(cell));
  c+=vec3(.30,.80,.91)*step(abs(dots.y-4.),.6)*step(abs(dots.x-22.-11.*sin(t*.73)),4.3);
  c+=vec3(.90)*step(length(q-vec2(.5+.28*sin(t*1.2),.39+.27*cos(t*1.8))),.036);
 }
 return c*scan;
}
void main(){
 vec3 P=worldP,N=normalize(worldN),V=normalize(cameraPosition-P);
 float kind=surface.x,t=skies.x,wet=skies.y,ice=skies.z,bolt=skies.w,neon=power.x;
 vec3 signD=P-vec3(-1.11,2.86,-1.45),warmD=P-vec3(3.65,5.,-.2);
 float mag=fall(signD*vec3(1.08,.79,1.1),2.14)*neon;
 float insideCase=(1.-smoothstep(-.18,.14,P.z+1.89))*step(-.53,P.x)*step(P.x,3.58)*step(P.y,2.35);
 float lower=1.-smoothstep(-.15,.38,warmD.y);
 float cone=smoothstep(.32,.85,-normalize(warmD+vec3(.0001)).y);
 float amber=fall(warmD,.28)*mix(.035,.70,cone*cone)*lower;
 float caseGlow=fall((P-vec3(1.42,1.51,-2.34))*vec3(.62,1,1.6),1.55)*neon;
 vec3 moon=vec3(.024,.026,.061)+vec3(.048,.059,.112)*max(dot(N,normalize(vec3(-.44,.84,.31))),0.);
 vec3 light=moon+vec3(1.20,.068,.465)*mag+vec3(.82,.435,.195)*amber+vec3(.058,.064,.115)*caseGlow;
 light+=bolt*vec3(.73,.82,1.09)*(.43+.57*max(dot(N,normalize(vec3(-.55,.79,.39))),0.));
 // Depth of the window and its fascia shield the cabinets from the marquee.
 light*=1.-.51*insideCase;
 for(int i=0;i<3;i++){
  vec3 cPos=vec3(.28+float(i)*1.03,1.50,-2.17);
  vec3 hue=i==0?vec3(.10,.69,.84):i==1?vec3(.66,.14,.53):vec3(.86,.44,.13);
  light+=insideCase*hue*.37*fall(P-cPos,11.)*(.94+.06*sin(t*1.73+float(i)));
 }
 vec3 c=painted*light;
 if(kind>.5&&kind<1.5){
  c=plaster(c,P,N);
  float bottomAO=.76+.24*smoothstep(.02,.63,P.y);
  float capShadow=1.-.26*exp(-abs(P.y-3.39)*10.)*(1.-smoothstep(3.34,3.55,P.y));
  c*=bottomAO*capShadow;
  float grime=1.-smoothstep(.09,.45,P.y);
  c*=1.-.16*grime;
 }else if(kind>1.5&&kind<2.5){
  c*=.82+.14*mottle(P.xz*vec2(22.,9.))+.10*grit(floor(P.xz*140.));
  c+=vec3(.038,.059,.091)*wet*pow(max(0.,dot(N,normalize(V+normalize(vec3(-.3,.88,-.2))))),20.);
 }else if(kind>2.5&&kind<3.5){
  c+=vec3(.85,.37,.43)*mag*(.065+.22*fresnel(N,V))+.1*vec3(.47,.52,.58)*fresnel(N,V);
 }else if(kind>3.5&&kind<4.5){
  float blind=step(.78,fract(P.y*16.));
  c*=.45+.48*blind;
  c+=vec3(.10,.095,.19)*fresnel(N,V)+vec3(.33,.035,.17)*mag*wet*(.32+.4*mottle(P.xy*vec2(40.,2.)));
 }else if(kind>4.5&&kind<5.5){
  c=painted*(.016+neon*(1.36+.61*max(0.,dot(N,V))));
 }else if(kind>5.5&&kind<6.5){
  c=painted*1.86;
 }else if(kind>6.5&&kind<7.5){
  c=painted*(.92+.16*sin(t*2.)+.07*cos(t*4.91));
 }else if(kind>7.5&&kind<13.5){
  c=pixelGame(kind,surface.zw,painted,t)*(.44+.54*neon);
 }else if(kind>13.5&&kind<14.5){
  c=painted*(.13+.18*step(.26,fract(P.y*14.)))*(.8+.2*sin(P.x*2.));
 }else if(kind>14.5&&kind<15.5){
  vec2 uv=surface.zw;
  float stripes=step(.38,uv.y)*step(uv.y,.63)*step(.2,uv.x)*step(uv.x,.81)*step(.34,fract(uv.x*7.));
  float circle=1.-smoothstep(.12,.14,length((uv-vec2(.52,.73))*vec2(1.,1.73)));
  float rule=step(.13,uv.y)*step(uv.y,.23)*step(.17,uv.x)*step(uv.x,.82)*step(.43,fract(uv.y*29.));
  c*=.56+.7*max(max(stripes,circle),rule);
 }else if(kind>16.5){
  vec2 brick=P.xy*vec2(2.36,6.1);brick.x+=.50*mod(floor(brick.y),2.);
  vec2 grid=fract(brick);float joint=1.-smoothstep(.0,.076,min(min(grid.x,1.-grid.x),min(grid.y,1.-grid.y)));
  c=mix(c*(.79+.33*grit(floor(brick))),c*1.18,joint)*soot(P);
 }else if(kind>15.5){
  float seam=grit(floor(P.yz*260.))*.09+.91;
  c=c*seam+fresnel(N,V)*vec3(.018,.016,.022);
 }
 float onTop=smoothstep(.40,.90,N.y);
 float snow=ice*onTop*(1.-step(P.z,-1.76)*step(P.y,2.96));
 float crystals=mottle(P.xz*7.2);
 c=mix(c,(vec3(.64,.73,.88)*light+vec3(.032,.038,.046))*(.73+.32*crystals),clamp(snow*1.90-(1.-crystals)*.52,0.,1.)*.94);
 // Dither follows pigment rather than time, keeping masonry still through each flash.
 c*=.979+.042*grit(floor(P.xy*103.)+floor(P.z*106.));
 pixel=vec4(c,1.);
}`
export function createFacade(){
 const b=new Batch()
 buildStreet(b)
 arcadeSigns(b)
 const skies={value:new Float32Array([0,1,0,0])},power={value:new Float32Array([1,0,0,0])}
 const geo=b.geometry(),root=new Node(geo,material({vertex,fragment,uniforms:{skies,power},cull:'none'}))
 root.name='Midnight Replay coin arcade and its street'
 return {root,update(p){skies.value[0]=p.time||0;skies.value[1]=p.rain||0;skies.value[2]=p.cover||0;skies.value[3]=p.bolt||0;power.value[0]=p.neon??1},dispose(){geo.dispose()}}
}
