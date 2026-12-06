// The rider stays at world Z=0 while the rooftops travel underneath.
// A single length repeats without resetting the travelled distance.
export const length = 72
export const gaps = [[21,23.15],[56,58.5]]
const rail = { x:1.42, start:37, end:47, height:.42 }
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value))
const wave=phase=>4*phase*(1-phase)
export function newRide(auto=true){
 return {auto,time:0,distance:5,x:0,lean:0,speed:7.1,ground:0,jump:0,air:0,trick:'',push:0,land:0,grind:0,
  airTime:0,airLength:0,takeoff:0,steer:0,bail:0,bailAt:0,railFrom:0,lastAuto:'',score:0,cleared:0,grinds:0,
  event:'',eventId:0,eventTime:-10,label:'',lastSeam:-1}
}
function signal(s,cue,label){s.event=cue;s.label=label;s.eventId++;s.eventTime=s.time}
export function pop(s,style){
 if(s.airLength||s.bail||s.land>.84)return false
 s.airTime=0;s.air=0;s.airLength=style==='kickflip'?1.04:.94;s.takeoff=s.ground
 s.trick=style==='kickflip'?'kickflip':'ollie';s.grind=0;s.ground=0;s.push=0
 signal(s,'pop',s.trick)
 return true
}
export function nextFeature(distance){
 const position=distance%length
 if(position<21)return {kind:'gap',meters:21-position}
 if(position<23.15)return {kind:'gap',meters:0}
 if(position<37)return {kind:'rail',meters:37-position}
 if(position<47)return {kind:'rail',meters:0}
 if(position<56)return {kind:'gap',meters:56-position}
 if(position<58.5)return {kind:'gap',meters:0}
 return {kind:'gap',meters:93-position}
}
function pilot(s,p,lap){
 const target=p>25&&p<47.8?rail.x:.57*Math.sin(s.distance*.13)
 s.steer=clamp((target-s.x)*1.95,-1,1)
 let which='',style='ollie'
 if(p>18.2&&p<20.8){which='first';style='kickflip'}
 if(p>33.1&&p<36.8)which='rail'
 if(p>53.6&&p<55.9){which='last';style=lap%2?'kickflip':'ollie'}
 if(which&&s.lastAuto!==lap+which&&pop(s,style))s.lastAuto=lap+which
}
function miss(s,label='miss'){
 s.bail=.72;s.bailAt=s.distance;s.airLength=0;s.grind=0;s.push=0;s.trick='';s.score=0
 signal(s,'miss',label)
}
export function tickRide(s,dt){
 s.time+=dt
 if(s.bail>0){
  s.bail=Math.max(0,s.bail-dt)
  s.jump=-.62*(1-s.bail/.72)**2
  if(!s.bail){s.distance=s.bailAt-7;s.jump=0;s.ground=0;s.x=0;s.lean=0;s.land=.55}
  return
 }
 const p=s.distance%length,lap=Math.floor(s.distance/length)
 if(s.auto)pilot(s,p,lap)
 const previous=s.distance
 s.speed=7.15+.30*Math.sin(s.distance*.063)
 s.distance+=s.speed*dt
 const track=s.distance%length
 const targetLean=s.grind?0:s.steer
 s.lean+=(targetLean-s.lean)*(1-Math.exp(-dt*8.5))
 s.x=clamp(s.x+s.lean*4.3*dt,-1.93,1.93)
 s.land=Math.max(0,s.land-dt*2.9)
 if(s.grind){
  s.x+=(rail.x-s.x)*Math.min(1,dt*18)
  if(track>=rail.end||track<rail.start){
   s.ground=rail.height;pop(s,'ollie')
   s.score+=Math.round((s.distance-s.railFrom)*20);s.grinds++;signal(s,'railout','railout')
  }
 }
 if(s.airLength){
  s.airTime+=dt;s.air=clamp(s.airTime/s.airLength,0,1)
  const h=(s.trick==='kickflip'?1.08:.92)*wave(s.air)+s.takeoff*(1-s.air)
  s.jump=h
  if(s.air>.52&&h<=rail.height&&track>=rail.start&&track<rail.end-.35&&Math.abs(s.x-rail.x)<.43){
   s.grind=1;s.airLength=0;s.air=0;s.jump=0;s.ground=rail.height;s.trick='grind';s.railFrom=s.distance
   signal(s,'rail','rail')
  }else if(s.air>=1){
   if(gaps.some(([a,b])=>track>=a&&track<b)){miss(s);return}
   const style=s.trick
   s.score+=style==='kickflip'?120:60;s.trick='';s.air=0;s.airLength=0;s.jump=0;s.ground=0;s.land=1
   signal(s,'land',style==='kickflip'?'flipland':'ollieland')
  }
 }
 if(!s.grind&&!s.airLength&&track>=rail.start&&track<rail.end-.2&&Math.abs(s.x-rail.x)<.15){miss(s,'railmiss');return}
 for(const [start,end] of gaps){
  if(track>=start&&track<end&&!s.airLength){miss(s);return}
  if(previous<lap*length+end&&s.distance>=lap*length+end){s.cleared++;s.score+=80}
 }
 const phase=(s.distance+3)%13/13
 s.push=!s.airLength&&!s.grind&&s.land<.2&&phase<.35?phase/.35:0
 const seam=Math.floor(s.distance/4.8)
 if(seam!==s.lastSeam){s.lastSeam=seam;if(!s.airLength&&!s.grind&&s.time-s.eventTime>.4){s.event='seam';s.eventId++}}
}
