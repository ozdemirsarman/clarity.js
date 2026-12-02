import {Geometry,Node,Texture,material} from '@clarity-js/gl'
import {gates} from './night.js'

// A five-pixel-wide ROM font keeps the cabinet titles and counters crisp on its glass.
const font={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],
 I:[31,4,4,4,4,4,31],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
 Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
}
function labels(){
 const data=new Uint8Array(80*32*4)
 ;['NIGHT RUN','INSERT COIN','FINISH','GATE'].forEach((s,row)=>{
   const left=Math.floor((80-s.length*6+1)/2)
   for(let k=0;k<s.length;k++)for(let y=0;y<7;y++)for(let x=0;x<5;x++){
    const v=(font[s[k]]?.[6-y]??0)&(16>>x),i=((row*8+y)*80+left+k*6+x)*4
    if(v)data.fill(255,i,i+4)
   }
 })
 return new Texture({width:80,height:32,data,filter:'nearest'})
}
const vertex=`
in vec3 position;in vec2 uv;out vec2 crt;uniform mat4 viewMatrix,projectionMatrix;
void main(){crt=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`
const fragment=`
in vec2 crt;out vec4 result;uniform sampler2D tType;uniform vec4 uDrive,uRace,uSign;
float rect(vec2 uv,vec2 center,vec2 size){vec2 d=abs(uv-center)-size*.5;return 1.-step(0.,max(d.x,d.y));}
float typeLine(vec2 q,float row,float y,float scale){
 vec2 tex=(q-vec2(.5,y))/vec2(.94*scale,.114*scale)+.5;
 if(min(tex.x,tex.y)<0.||max(tex.x,tex.y)>1.)return 0.;
 return texture(tType,vec2(tex.x,(row+tex.y*.94)*.25)).r;
}
void main(){
 vec2 p=(floor(crt*vec2(154.,112.))+.5)/vec2(154.,112.);
 float t=uDrive.x,lane=uDrive.y,at=uDrive.z,goal=uDrive.w,mode=uRace.x;
 vec3 c=mix(vec3(.115,.017,.18),vec3(.012,.009,.066),p.y);
 float horizon=.61,sun=step(length((p-vec2(.61,.677))*vec2(1.,.91)),.115)*step(.27,fract(p.y*67.));
 c=mix(c,mix(vec3(.84,.075,.16),vec3(1.6,.72,.12),clamp((p.y-.59)*5.,0.,1.)),sun);
 float far=.613+.063*sin(p.x*12.15)+.035*cos(p.x*25.2)+.014*sin(p.x*53.6);
 if(p.y<far)c=vec3(.103,.043,.197);
 float blocks=floor(p.x*28.);float skyline=.61+.063*fract(sin(blocks*25.1)*453.1);
 if(p.y<skyline)c=mix(vec3(.032,.016,.07),vec3(.16,.07,.14),step(.82,fract(p.x*123.))*step(.52,fract(p.y*103.)));
 if(p.y<horizon){
  float d=(horizon-p.y)/horizon;float bend=.055*sin(t*.31+d*1.8)*(1.-d);
  float roadX=p.x-.5-bend,halfWidth=.045+.65*d;float z=1./(.055+d);
  c=mix(vec3(.12,.028,.144),vec3(.019,.044,.089),step(abs(roadX),halfWidth));
  float edge=step(abs(abs(roadX)-halfWidth),.003+.012*d);
  c=mix(c,mix(vec3(.94,.09,.23),vec3(.19,.72,.73),step(.5,fract(z-t*1.4))),edge);
  float mark=step(abs(abs(roadX)-halfWidth/3.),.0018+.006*d)*step(.51,fract(z*.92-t*1.2));
  c=mix(c,vec3(.56,.72,.78),mark);
  float gateY=horizon-.058-.455*at*at;
  float dep=(horizon-gateY)/horizon;float w=.045+.65*dep;
  float gx=.5+.055*sin(t*.31+dep*1.8)*(1.-dep)+goal*w*.655;
  float h=.038+dep*.102,gw=w*.56;
  float posts=rect(p,vec2(gx,gateY+h),vec2(gw+.015,.006+.012*dep))+rect(vec2(abs(p.x-gx),p.y),vec2(gw*.5,gateY+h*.53),vec2(.009+.011*dep,h));
  c=mix(c,vec3(.19,1.15,.73),clamp(posts,0.,1.));
  vec2 car=(p-vec2(.5+lane*.328,.115))/vec2(.13,.10);
  if(abs(car.x)<.87&&car.y>-.40&&car.y<.36)c=vec3(.53,.13,.21);
  if(abs(car.x)<.64-.29*max(0.,car.y-.34)&&car.y>=.36&&car.y<.68)c=vec3(.15,.49,.60);
  if(abs(car.x)<.98&&abs(car.x)>.67&&car.y<.14&&car.y>-.52)c=vec3(.025,.021,.055);
  if(abs(car.x)<.83&&abs(car.x)>.38&&car.y>-.13&&car.y<.10&&fract(abs(car.x)*7.)>.26)c=vec3(1.7,.13,.09);
  if(abs(car.x)<.84&&abs(car.y+.24)<.04)c=vec3(.65,.72,.75);
 }
 float title=typeLine(p,mode>1.5?2.:0.,.85,mode<.5?1.07:.77);
 c=mix(c,vec3(1.25,.68,.33),title);
 if(mode<.5)c=mix(c,vec3(.27,.92,.88),typeLine(p,1.,.33,.73)*(.78+.22*sin(t*3.)));
 else {
  for(int i=0;i<8;i++){float f=float(i);float pip=rect(p,vec2(.30+f*.057,.959),vec2(.040,.020));
   c=mix(c,f<uRace.y?vec3(.17,1.0,.66):vec3(.26,.14,.28),pip);}
 }
 c+=vec3(.04,.19,.09)*max(0.,uSign.x)+vec3(.20,.015,.01)*max(0.,-uSign.x);
 float edge=pow(max(.0,16.*crt.x*crt.y*(1.-crt.x)*(1.-crt.y)),.25);
 c*=edge*(.87+.13*mod(floor(p.y*112.),2.))*(.95+.035*sin(60.*p.y-t*2.));
 result=vec4(c,1.);
}`
export function gameScreen(){
 const uv=[0,0,1,0,1,1,0,1],z=.006
 const glass=new Geometry({attributes:{position:{size:3,data:[1.051,1.276,-2.191+z,1.569,1.276,-2.191+z,1.569,1.661,-2.341+z,1.051,1.661,-2.341+z]},uv:{size:2,data:uv}},index:new Uint16Array([0,1,2,0,2,3])})
 const texture=labels(),uniforms={tType:{value:texture},uDrive:{value:[0,0,0,0]},uRace:{value:[0,0,0,0]},uSign:{value:[0,0,0,0]}}
 const root=new Node(glass,material({vertex,fragment,uniforms,cull:'none'}));root.name='Playable Night Run CRT'
 return {root,update(p){
  const attract=p.game==='attract',demo=p.time*.40
  uniforms.uDrive.value=[p.time,attract?.73*Math.sin(demo*1.2):p.player,attract?demo%1:p.progress,attract?gates[Math.floor(demo)%8]:gates[Math.min(7,p.gate)]]
  uniforms.uRace.value=[attract?0:p.game==='running'?1:2,p.hits,p.gate,p.best];uniforms.uSign.value=[p.result,0,0,0]
 },dispose(){glass.dispose();texture.dispose()}}
}
