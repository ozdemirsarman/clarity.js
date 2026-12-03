export const length=1000, spacing=3.45
export const center=d=>7*Math.sin(d/105)+13*Math.sin(d/270)
export const heading=d=>Math.atan(7/105*Math.cos(d/105)+13/270*Math.cos(d/270))
export const sections=['Dockyards','Signal Bridge','Outer Light']
export const sector=d=>d<350?0:d<690?1:2
const services=[{start:108,lane:-1,speed:12.4},{start:505,lane:0,speed:10.3}]
export function approaching(s){
 const cars=s.traffic.filter(v=>v.d>s.distance-1&&v.d-s.distance<100)
 return cars.find(v=>v.lane===s.lane)||cars[0]
}
const caps=[0,62,104,148,191,232,266]
const pull=[0,24,22,18,13,10,7.5]
export const rpm=s=>s.phase==='ready'||s.phase==='countdown'?.19+.014*Math.sin(s.time*7):Math.min(1,.25+.75*s.speed/caps[s.gear])
export const band=r=>r>=.875&&r<=.958?'perfect':r>.958?'late':'early'
export const clockText=t=>Number.isFinite(t)?(Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')):'—'
export function newRun(best=null,soft=false){
 return {phase:'ready',time:0,elapsed:0,countdown:0,gear:1,speed:0,distance:0,foe:2.4,foeTime:null,lane:0,x:0,foeLane:1,
  traffic:services.map(v=>({d:v.start,lane:v.lane})),flash:0,lock:0,contact:0,perfect:0,draft:0,shifts:0,feedback:'',feedbackLeft:0,best,won:false,soft}
}
export function ignite(s){
 if(s.phase!=='ready'&&s.phase!=='finish')return s
 return {...newRun(s.best,s.soft),phase:'countdown',countdown:2.7}
}
export function steer(s,dx){
 if(s.phase!=='run')return s
 return {...s,lane:Math.min(1,Math.max(-1,s.lane+Math.sign(dx)))}
}
export function shift(s,dir=1){
 if(s.phase!=='run'||s.lock>0||s.gear+dir<1||s.gear+dir>6)return s
 if(dir<0&&s.speed>caps[s.gear-1]*.97)return {...s,feedback:'Too fast to downshift',feedbackLeft:1.1}
 const quality=dir>0?band(rpm(s)):'down'
 const perfect=quality==='perfect'
 return {...s,gear:s.gear+dir,shifts:s.shifts+1,perfect:s.perfect+Number(perfect),flash:perfect?.48:.15,
  speed:s.speed+(perfect?5:quality==='early'?-Math.min(s.speed*.11,6):0),
  lock:perfect?.12:quality==='early'?.53:.27,feedback:{perfect:'Perfect shift',early:'Early shift',late:'Late shift',down:'Downshift'}[quality],feedbackLeft:1.12}
}
function simulate(s,dt){
 s.time+=dt
 if(s.phase==='countdown'){
  s.countdown-=dt
  if(s.countdown<=0){s.phase='run';s.feedback='Go';s.feedbackLeft=.84}
  return
 }
 if(s.phase!=='run')return
 const previous=s.distance
 s.elapsed+=dt
 for(let i=0;i<s.traffic.length;i++)s.traffic[i].d=services[i].start+services[i].speed*s.elapsed
 s.lock=Math.max(0,s.lock-dt);s.flash=Math.max(0,s.flash-dt);s.contact=Math.max(0,s.contact-dt);s.feedbackLeft-=dt
 s.x+=(s.lane*spacing-s.x)*(1-Math.exp(-dt*5.7))
 const gap=s.foe-s.distance,lateral=Math.abs(s.foeLane*spacing-s.x)
 const inWake=gap>4&&gap<35&&lateral<1.55
 s.draft+=(Number(inWake)-s.draft)*(1-Math.exp(-dt*2.8))
 const torque=.78+.22*Math.sin(Math.PI*Math.min(1,s.speed/caps[s.gear]))
 if(!s.lock)s.speed=Math.min(caps[s.gear],s.speed+(pull[s.gear]*torque+5.2*s.draft)*dt)
 s.distance+=s.speed/3.6*dt
 const vFoe=(58.4*(1-Math.exp(-s.elapsed/6.15))+.22*Math.sin(s.elapsed*.9))
 s.foe+=vFoe*dt
 if(s.foe>=length&&s.foeTime===null)s.foeTime=s.elapsed-(s.foe-length)/vFoe
 if(s.contact===0&&s.distance<s.foe&&gap<4.1&&gap>1&&lateral<1.40){
  s.speed=Math.max(0,Math.min(s.speed*.91,vFoe*3.6-3));s.distance=Math.min(s.distance,s.foe-3.85)
  s.feedback='Pull out to pass';s.feedbackLeft=1.15;s.contact=.75
 }
 for(let i=0;i<s.traffic.length;i++){
  const car=s.traffic[i],clearance=car.d-s.distance
  if(Math.abs(s.x-spacing*car.lane)>=1.65||clearance<0||clearance>4.85)continue
  // Hold a physical gap while the player's lane still intersects the wagon.
  s.distance=Math.min(s.distance,car.d-4.85)
  s.speed=Math.min(s.speed,services[i].speed*3.6)
  if(s.contact<=0){s.contact=.86;s.feedback='Service vehicle · change lane';s.feedbackLeft=1.25}
 }
 if(s.distance>=length){
  s.elapsed-=dt*(s.distance-length)/Math.max(.0001,s.distance-previous)
  s.won=s.foeTime===null||s.elapsed<s.foeTime;s.phase='finish';s.distance=length
  s.best=s.best===null?s.elapsed:Math.min(s.elapsed,s.best)
 }
}
export function tick(prev,delta){
 const s={...prev,traffic:prev.traffic.map(car=>({...car}))};let remaining=Math.min(.25,Math.max(0,delta))
 while(remaining>1e-8){const dt=Math.min(remaining,1/90);simulate(s,dt);remaining-=dt}
 return s
}
