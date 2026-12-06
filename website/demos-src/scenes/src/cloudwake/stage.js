import {loadTexture} from '@clarity-js/gl'
import {screen,param,bound,view} from '../exhibit/graphics.js'
import {environmentGLSL,artRatio,railY,flightRigUrl} from './environment.js'
import {dishesGLSL,plateHit} from './dishes.js'
import pavilionUrl from './pavilion.webp'
import foodUrl from './dishes.webp'

const handCut=[1.03,.99,1.05,.96,1.04,.98]
const docks=[[.128,.690],[.603,.701],[.909,.653]]
const faces=[.326,.587,.778]
const empty=()=>[0,0,0,-1]
const loopWidth=1.23
const fragment=`
in vec2 uv;
uniform sampler2D pavilion,airshipRig,foodAtlas;
uniform vec4 framing,signalState,wrongMark,itinerary,livery;
uniform vec4 item0,item1,item2,item3,item4,item5,delivery0,delivery1,delivery2;
out vec4 pixel;
`+environmentGLSL+dishesGLSL+`
float cwTwinkle(vec2 p){vec2 a=abs(p);return (1.-smoothstep(.0,1.,a.x+a.y))*(1.-smoothstep(.0,.22,min(a.x,a.y)));}
void main(){
 vec2 p=framing.xy+(uv-.5)*framing.zw;
 float t=signalState.x,service=signalState.y,celebration=signalState.z;
 vec3 c=movingPort(clamp(p,0.,1.),t,service,celebration,signalState.w,itinerary.x,itinerary.y);
 c=drawDishes(c,p);
 c=paintedPlate(c,p,delivery0,livery.x);c=paintedPlate(c,p,delivery1,livery.y);c=paintedPlate(c,p,delivery2,livery.z);
 if(wrongMark.w>.01){
  vec2 q=(p-wrongMark.xy)/vec2(wrongMark.z*.53,wrongMark.z*.23);
  float r=length(q);float ink=1.-smoothstep(.022,.068,abs(r-1.));
  c=mix(c,vec3(.97,.56,.22),ink*wrongMark.w*.80);
 }
 if(celebration>.001){
  for(int j=0;j<18;j++){
   float id=float(j),speed=.085+.004*mod(id,8.);
   float cycle=fract(t*speed+id*.61803);
   vec2 site=vec2(fract(id*.7564+.057*sin(t*.32+id)+.072*cycle),.045+cycle*.71);
   vec2 d=(p-site)/vec2(.0025+.0016*mod(id,3.),.004+.0015*mod(id,4.));
   float spark=cwTwinkle(d)*sin(cycle*3.14159)*celebration;
   c=mix(c,mix(vec3(1.,.88,.47),vec3(1.,.69,.64),fract(id*.32)),spark*.83);
  }
 }
 pixel=vec4(c,1.);
}
`

export function createCounter(){
 const items=Array.from({length:6},()=>param(empty())),deliveries=Array.from({length:3},()=>param(empty()))
 const framing=param([.5,.5,1,1]),signalState=param([0,0,0,0]),wrongMark=param([0,0,0,0])
 const itinerary=param([0,1,0,0]),livery=param([0,0,0,0])
 const pavilion=param(null),airshipRig=param(null),foodAtlas=param(null)
 const uniforms={framing,signalState,wrongMark,itinerary,livery,pavilion,airshipRig,foodAtlas}
 items.forEach((slot,i)=>{uniforms['item'+i]=slot})
 deliveries.forEach((slot,i)=>{uniforms['delivery'+i]=slot})
 const layer=screen('Cloudwake • the kaiten counter',fragment,uniforms)
 let closed=false,time=0,currentSeat=0,lastSeat=0,lastServe=-Infinity,finale=-Infinity,focus=.49,wrongTime=-Infinity,wrongSlot=-1
 let offset=0,round=1,initial=true,arrival=-Infinity
 const hiddenLap=new Map(),transactions=[]
 async function bind(url,target){
  const tex=await loadTexture(url,{srgb:false,wrap:'clamp',filter:'linear',anisotropy:2})
  if(closed)tex.dispose();else target.value=tex
 }
 const ready=Promise.all([bind(pavilionUrl,pavilion),bind(foodUrl,foodAtlas),bind(flightRigUrl,airshipRig)])
 function lap(i){return Math.floor((offset+.13+i*loopWidth/6)/loopWidth)}
 function position(i){
  const travel=offset+.13+i*loopWidth/6,x=travel-Math.floor(travel/loopWidth)*loopWidth-.108
  return [x,railY(x)+.019,(.115+.018*(1-Math.min(1,Math.abs(2*x-1))))*handCut[i],((i+round-1)%3)]
 }
 function slotFor(kind){
  let choice=-1,distance=Infinity
  for(let i=0;i<items.length;i++){
   const a=items[i].value
   if(a[3]!==kind)continue
   const diff=Math.abs(a[0]-framing.value[0])
   if(diff<distance){distance=diff;choice=i}
  }
  return choice
 }
 return {
  root:layer.node,ready,
  update(s,api){
   time=s.time;offset+=s.dt*.032
   const aspect=s.aspect,viewRatio=aspect/artRatio
   const zoom=s.zoom||1,spanX=Math.min(1,viewRatio)/zoom,spanY=Math.min(1,1/viewRatio)/zoom
   const seat=time-lastServe<1.35?lastSeat:Math.min(currentSeat,2)
   const focusTarget=aspect<1.20?(currentSeat===3&&time-lastServe>2.4?.49:faces[seat]):.50
   if(initial){focus=focusTarget;initial=false}else focus+=(focusTarget-focus)*(1-Math.exp(-Math.max(0,s.dt)*2.2))
   const cx=bound(focus+s.yaw*.34,spanX/2,1-spanX/2)
   // At cinema-wide ratios preserve the chef's face and the whole front rail.
   const cy=bound(.534-s.pitch*.18,spanY/2,1-spanY/2)
   framing.value=[cx,cy,spanX,spanY]
   for(let i=0;i<6;i++)items[i].value=hiddenLap.get(i)===lap(i)?empty():position(i)
   for(let i=0;i<3;i++){
    const move=transactions[i]
    if(!move){deliveries[i].value=empty();continue}
    const a=bound((time-move.at)/1.04,0,1),blend=a*a*(3-2*a),to=docks[i]
    deliveries[i].value=[
     move.from[0]+(to[0]-move.from[0])*blend,
     move.from[1]+(to[1]-move.from[1])*blend-.087*Math.sin(a*Math.PI),
     move.from[2]+(.079-move.from[2])*blend,move.kind]
   }
   const dt=time-lastServe,stir=dt<1.8?Math.sin(Math.PI*dt/1.8):0
   const age=time-finale,feast=age<8?Math.min(1,age*1.9)*Math.min(1,(8-age)*.55):0
   signalState.value=[time,stir,feast,lastSeat]
   const departed=Number.isFinite(finale)
   const u=departed?bound((age-.65)/5.2,0,1):bound((time-arrival)/3.8,0,1)
   const eased=u*u*(3-2*u)
   itinerary.value=departed?[eased,bound((1.-eased)*3.1,0,1),0,0]:[-.32*(1-eased),Math.min(1,.12+eased*2.8),0,0]
   const warn=time-wrongTime,wrong=wrongSlot>=0?items[wrongSlot].value:empty()
   wrongMark.value=[wrong[0],wrong[1]-wrong[2]*.20,wrong[2],wrong[3]>=0&&warn<1.1?1-warn/1.1:0]
   view(api,aspect,42,[0,0,4],[0,0,0])
  },
  tap(u,v){
   const f=framing.value,p=[f[0]+(u-.5)*f[2],f[1]+(v-.5)*f[3]]
   for(let i=5;i>=0;i--)if(items[i].value[3]>=0&&plateHit(p,items[i].value))return {kind:items[i].value[3],slot:i}
   return null
  },
  miss(kind,slot){wrongSlot=slot>=0?slot:slotFor(kind);wrongTime=time},
  serve(kind,seat,slot){
   const id=slot>=0?slot:slotFor(kind)
   const from=id>=0?[...items[id].value]:[framing.value[0],.804,.132,kind]
   if(id>=0)hiddenLap.set(id,lap(id))
   livery.value=livery.value.map((v,i)=>i===seat?Number(id>=3):v)
   transactions[seat]={at:time,from,kind};currentSeat=seat+1;lastSeat=seat;lastServe=time
   if(currentSeat===3)finale=time
   wrongTime=-Infinity
  },
  reset(n){arrival=time;initial=true;round=n;currentSeat=0;lastSeat=0;transactions.length=0;hiddenLap.clear();lastServe=-Infinity;finale=-Infinity;wrongTime=-Infinity},
  dispose(){closed=true;pavilion.value?.dispose();airshipRig.value?.dispose();foodAtlas.value?.dispose();layer.dispose()}
 }
}
