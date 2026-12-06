import {loadTexture} from '@clarity-js/gl'
import {picture,pictureHeader} from '../exhibit/picture.js'
import {param,bound} from '../exhibit/graphics.js'
import art from './workshop.webp'
import sprite from './wren.png'
import printArt from './impression.png'

const stations=[.306,.54,.797]
const perches=[.551,.575,.414]
const workDuration=8.2
const fragment=pictureHeader+`
uniform sampler2D birdAtlas,impression;
uniform vec4 bird,press,stock;
float glow(vec2 p,vec2 pos,float size){vec2 delta=(p-pos)*vec2(1.77778,1.);return exp(-dot(delta,delta)/(size*size));}
float hatch(vec2 a){return mod(floor(a.x)+floor(a.y),2.);}
float luma(vec2 p){return dot(texture(plate,p).rgb,vec3(.299,.587,.114));}
float chart(vec2 p){
 float ink=0.;
 vec2 a=vec2(.18,.62),b=vec2(.32,.34),c=vec2(.51,.58),d=vec2(.63,.25),e=vec2(.79,.37);
 float line=min(min(lineDist(p,a,b),lineDist(p,b,c)),min(lineDist(p,c,d),lineDist(p,d,e)));
 ink=max(1.-smoothstep(.008,.021,line),1.-smoothstep(.009,.024,abs(length((p-.5)*vec2(1.,.49))-.32)));
 float star=min(min(length(p-a),length(p-b)),min(min(length(p-c),length(p-d)),length(p-e)));
 ink=max(ink,1.-smoothstep(.026,.046,star));
 if(abs(p.y-.80)<.021&&p.x>.18&&p.x<.41)ink=max(ink,.76);
 return ink;
}
void main(){
 vec2 texel=vec2(704.,396.);
 vec2 p=(floor(photoUv()*texel)+.5)/texel;
 float t=clock.x,force=clock.y,run=press.x,cycle=press.y;
 vec2 wheel=(p-vec2(.822,.579))/vec2(.0565,.104);float rim=length(wheel);
 vec2 q=p;
 if(rim<.96&&run>.5){
  float ang=atan(wheel.y,wheel.x)-press.w;vec2 turn=vec2(.822,.579)+vec2(.0565,.104)*rim*vec2(cos(ang),sin(ang));
  float fixedArm=smoothstep(.004,.010,lineDist(p,vec2(.753,.646),vec2(.818,.592)));
  q=mix(q,turn,fixedArm*smoothstep(.15,.23,rim));
 }
 vec3 base=texture(plate,q).rgb;
 if(p.x>.267&&p.x<.34&&p.y>.605&&p.y<.67&&run>.5){
  float bands=mod(floor(p.y*396.)+floor(press.w*2.),6.);
  base+=vec3(.14,.055,.099)*max(0.,1.-abs(bands-2.))*.48;
 }
 // Two passes of ink reveal the chart on the trapezoidal platen.
 float py=(p.y-.645)/.037;float px=(p.x-.500)/mix(.114,.148,clamp(py,0.,1.))+.5;
 if(py>=0.&&py<=1.&&px>=0.&&px<=1.){
  vec2 paper=vec2(px,py);
  float reveal=1.-smoothstep(stock.x-.015,stock.x+.015,paper.x);
  float ink=chart(paper)*reveal;
  vec3 pigment=mix(vec3(.19,.20,.30),vec3(.44,.18,.25),step(.5,hatch(floor(p*texel))));
  base=mix(base,pigment,ink*.94);
  if(run>.5&&cycle>.36&&cycle<.85){float crossbar=1.-smoothstep(.011,.032,abs(px-stock.x));base=mix(base,vec3(.36,.22,.19),crossbar*.49);}
 }
 // Light falls on the original colored pixel clusters in response to their local relief.
 vec2 lamp=bird.xy+vec2(.048*bird.w,.003);vec2 dif=(lamp-p)*vec2(1.77778,1.);
 vec2 grad=vec2(luma(q+vec2(1./704.,0.))-luma(q-vec2(1./704.,0.)),luma(q+vec2(0.,1./396.))-luma(q-vec2(0.,1./396.)));
 float incidence=clamp(.58+dot(normalize(dif+vec2(.0005)),grad)*1.4,.16,1.25);
 float beam=glow(p,lamp,.178)*incidence*(.24+1.12*force);
 vec3 col=base*vec3(.81,.84,.93)*(1.+.12*force)+beam*(base*vec3(1.1,.63,.18)+vec3(.046,.021,.001));
 for(int i=0;i<3;i++){
  float x=.245+float(i)*.254;
  float lampOn=.30+.68*max(0.,1.-abs(stock.z-float(i)));
  float z=clamp((p.y-.281)/.45,0.,1.);
  float cone=(1.-smoothstep(.032+.145*z,.08+.21*z,abs(p.x-x)))*smoothstep(.28,.37,p.y)*(1.-smoothstep(.57,.81,p.y));
  col+=vec3(.11,.077,.032)*cone*lampOn*force;
  col+=vec3(.69,.40,.13)*glow(p,vec2(x,.279),.032)*lampOn*force;
 }
 if(p.y<.48&&p.x>.185&&p.x<.81){float stars=hash(floor(p*texel));col+=vec3(.23,.21,.32)*step(.9983,stars)*(.45+.5*sin(t*1.7+stars*2000.));}
 float paperDust=hash(floor(p*vec2(275.,151.)+vec2(-t*1.5,t*1.12)));
 col+=vec3(.44,.28,.11)*step(.994,paperDust)*glow(p,lamp,.14);
 // Fresh stock lifts from the platen into the drying clips after the final pull.
 float lift=stock.w;
 if(lift>.003){
  vec2 sheetMid=vec2(.499,mix(.657,.458,lift));
  vec2 extent=vec2(.18,mix(.029,.204,lift));
  vec2 paperUV=(p-sheetMid)/extent+.5;
  vec2 edge=abs((p-sheetMid-vec2(.004,.008))/extent)-.5;
  float shade=(1.-smoothstep(-.01,.042,max(edge.x,edge.y)))*lift;
  col*=1.-.41*shade;
  if(all(greaterThanEqual(paperUV,vec2(0.)))&&all(lessThan(paperUV,vec2(1.)))){
   vec3 sheet=textureLod(impression,clamp(paperUV,vec2(.001),vec2(.999)),0.).rgb;
   float curl=.92+.07*sin(paperUV.y*3.14159+lift*.5);
   col=mix(col,sheet*curl*(.86+.19*force),smoothstep(.003,.12,lift));
  }
  if(lift>.96&&abs(abs(p.x-.499)-.066)<.0037&&p.y>.349&&p.y<.368){
   col=abs(p.x-.499)<.0665?vec3(.82,.57,.29):vec3(.35,.27,.30);
  }
 }
 // Draw the jointed enamel wren on an exact, nearest-neighbour sprite grid.
 vec2 sz=vec2(.133,.207);
 vec2 birdUV=(p-bird.xy)/sz+.5;
 if(bird.w<0.)birdUV.x=1.-birdUV.x;
 if(all(greaterThanEqual(birdUV,vec2(0.)))&&all(lessThan(birdUV,vec2(1.)))){
  vec2 cell=(floor(birdUV*vec2(52.,46.))+.5)/vec2(52.,46.);
  vec4 body=texture(birdAtlas,vec2((bird.z+cell.x)/8.,cell.y));
  col=mix(col,body.rgb*(.86+.21*force)+vec3(.039,.016,.0),body.a);
 }
 col+=vec3(.88,.54,.20)*glow(p,lamp,.013)*(.4+.6*force);
 pixel=vec4(col,1.);
}
`

export function createStage(){
 const bird=param([.306,.56,4,1]),press=param([0,0,0,0]),stock=param([0,0,0,0]),birdAtlas=param(null),impression=param(null)
 const room=picture(art,16/9,'Mothlight Press • print room and clockwork wren',fragment,{bird,press,stock,birdAtlas,impression},true)
 let disposed=false,index=0,lastAction=0,printed=0,start=-Infinity,head=0,travelStart=0,travelLength=0
 let x=stations[0],y=perches[0],from=x,fromY=y,face=1,focus=x,shaft=0,finished=true
 const spriteReady=loadTexture(sprite,{srgb:false,filter:'nearest',wrap:'clamp'}).then(tex=>{if(disposed)tex.dispose();else birdAtlas.value=tex})
 const proofReady=loadTexture(printArt,{srgb:false,filter:'nearest',wrap:'clamp'}).then(tex=>{if(disposed)tex.dispose();else impression.value=tex})
 return {...room,ready:Promise.all([room.ready,spriteReady,proofReady]),update(s,api){
  if(s.action!==lastAction){lastAction=s.action;start=s.time;finished=false}
  const cycle=bound((s.time-start)/workDuration,0,1),running=!finished&&cycle<1
  if(!finished&&!running){finished=true;printed++}
  const next=running?(cycle<.31?0:cycle<.70?1:2):s.preset
  if(next!==index){index=next;from=x;fromY=y;travelStart=s.time;travelLength=.40+Math.abs(stations[next]-x)*2.95;face=stations[next]>=x?1:-1}
  const u=travelLength?bound((s.time-travelStart)/travelLength,0,1):1
  const eased=u*u*(3-2*u)
  x=from+(stations[index]-from)*eased
  if(u===1)face=index===2?-1:1
  const bob=Math.sin(Math.PI*u)
  y=fromY+(perches[index]-fromY)*eased-.115*bob+.003*Math.sin(s.time*2.8)
  const pose=u<1?Math.floor(s.time*12)%4:4+Math.floor(s.time*(running?7:2.5))%4
  bird.value=[x,y,pose,face]
  head=running?cycle:printed?1:0
  if(running)shaft+=s.dt*(cycle>.7?9:4)
  press.value=[running?1:0,head,printed,shaft]
  const reveal=running?bound((head-.38)/.49,0,1):printed?1:0
  const drying=running?bound((head-.805)/.195,0,1):Number(printed>0)
  stock.value=[reveal,printed,index,drying*drying*(3-2*drying)]
  const k=1-Math.exp(-s.dt*3.3)
  const holdPaper=s.time-start>workDuration*.82&&s.time-start<workDuration+2.8
  focus+=((holdPaper?.499:x*.78+.50*.22)-focus)*k
  room.update(s,api,[focus,.52])
  if(!lastAction)return s.tr?'İlk baskı için hazır':'Ready for the first impression'
  if(running)return s.tr?['Merdane mürekkebi alıyor','Gök haritası hizalanıyor','Kâğıt presten çıkıyor'][next]:['Inking the roller','Registering the sky chart','Pulling the impression'][next]
  return s.tr?('Basım tamamlandı · '+printed):('Impressions pulled · '+printed)
 },dispose(){disposed=true;birdAtlas.value?.dispose();impression.value?.dispose();room.dispose()}}
}
