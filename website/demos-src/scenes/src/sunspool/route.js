export const terraces=[
 {start:-15,end:8,y:0},
 {start:10.55,end:20,y:1.15},
 {start:23,end:32.5,y:2.55},
 {start:35.7,end:55,y:4.05},
]
export const finishX=42.15
const speed=3.65,gateLength=1.82
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function newRun(auto=true){
 return {auto,time:0,x:.20,y:0,baseY:0,index:0,leg:0,phase:'run',stride:.13,air:0,spin:0,landing:0,finishAge:0,lit:0,
  miss:0,event:0,lastEvent:'start',sinceEvent:0,takeX:0,takeY:0,landX:0,fallAge:0,jumpQueued:false}
}
export function gapAhead(r){return r.index>=3?0:Math.max(0,terraces[r.index].end-r.x)}
export function cue(r){
 if(r.phase==='flight')return 'air'
 if(r.phase==='fall')return 'miss'
 if(r.phase==='finish')return 'finish'
 return r.index<3&&gapAhead(r)<=gateLength?'jump':'early'
}
function note(r,name){r.event++;r.lastEvent=name;r.sinceEvent=0}
function takeoff(r){
 r.leg=r.index;r.takeX=r.x;r.takeY=terraces[r.index].y;r.landX=terraces[r.index+1].start+.86
 r.phase='flight';r.air=0;r.jumpQueued=false;note(r,r.leg===1?'flip':'leap')
}
export function jump(r){
 if(r.phase!=='run'||r.index===3)return false
 if(cue(r)==='jump'){takeoff(r);return true}
 if(gapAhead(r)<=gateLength+.6){r.jumpQueued=true;note(r,'buffered');return true}
 note(r,'early');return false
}
export function advance(r,dt){
 r.time+=dt;r.sinceEvent+=dt;r.landing=Math.max(0,r.landing-dt*3.4)
 if(r.phase==='finish'){r.finishAge+=dt;return}
 if(r.phase==='fall'){
  r.fallAge+=dt;r.x+=dt*1.40;r.y=r.takeY-.35*r.fallAge-6.4*r.fallAge*r.fallAge
  if(r.fallAge>.78){r.x=terraces[r.index].end-5.5;r.y=terraces[r.index].y;r.baseY=r.y;r.phase='run';r.stride=.13;r.air=0;r.spin=0;note(r,'retry')}
  return
 }
 if(r.phase==='flight'){
  r.x=Math.min(r.landX,r.x+dt*4.22)
  const u=clamp((r.x-r.takeX)/(r.landX-r.takeX),0,1),destination=terraces[r.leg+1].y
  r.air=u;r.baseY=r.takeY+(destination-r.takeY)*u;r.y=r.baseY+4*(r.leg===1?1.85:r.leg===2?1.6:1.28)*u*(1-u)
  const twist=clamp((u-.10)/.78,0,1)
  r.spin=r.leg===1?-Math.PI*2*twist*twist*(3-2*twist):0
  if(u>=1){r.index++;r.lit=r.index;r.y=destination;r.baseY=destination;r.phase='run';r.stride=.25;r.spin=0;r.air=0;r.landing=1;note(r,'land')}
  return
 }
 const edge=terraces[r.index].end,pace=!r.auto&&r.index<3&&edge-r.x<2.75?2.8:speed
 r.x+=dt*pace;r.stride=(r.stride+dt*pace/1.69)%1
 if(r.index===3){
  if(r.x>=finishX){r.x=finishX;r.phase='finish';r.finishAge=0;note(r,'finish')}
 }else if(r.auto&&edge-r.x<=.96||r.jumpQueued&&edge-r.x<=gateLength){takeoff(r)}
 else if(r.x>=edge+.08){r.phase='fall';r.fallAge=0;r.takeY=r.y;r.leg=r.index;r.jumpQueued=false;r.miss++;note(r,'miss')}
}
