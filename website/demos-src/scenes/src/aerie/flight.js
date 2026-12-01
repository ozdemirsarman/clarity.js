import { terrainHeight, waterfalls } from './terrainWorld.js'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const near = (a,b,k,dt) => a + (b-a)*(1-Math.exp(-k*dt))
const axis = v => Number.isFinite(v) ? clamp(v,-1,1) : 0
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const vector = (x,y,z) => ({x,y,z})

export const landmarks = [
  {id:'beacon',name:'Beacon House',x:0,y:12,z:0,radius:11.0,eye:5.3,focus:vector(-2.65,16.4,.35)},
  {id:'falls',name:'Split Falls',x:30,y:16,z:-28,radius:13.4,eye:3.2,focus:vector(28.1,15.8,-22.0)},
  {id:'gate',name:'Wind Gate',x:-29,y:21,z:-43,radius:10.7,eye:5.0,focus:vector(-29,25.8,-43)},
]
const place = id => landmarks.find(p=>p.id===id)

// Each camera key has its own sightline. The near deck pass attends the cottage,
// the next orbits beneath both cascades, and the northern leg looks through the arch.
const keys = [
  [[4,19,25],[-.4,13.7,.4]], [[-.5,16.5,13.3],[-2.0,15.4,.8]],
  [[-6.9,16.3,6],[-2.85,16.2,.3]], [[-7.6,17.1,-1.4],[-2.65,16.4,.4]],
  [[-4.2,20.3,-7.5],[6,15.5,-5]], [[7.0,19.4,-12.4],[25.3,15.9,-20.5]],
  [[22.3,14.1,-15.2],[27.8,14.9,-21.2]], [[33.3,15.0,-16.3],[29.5,16.0,-20.5]],
  [[42.3,21,-23.0],[30,17.6,-26]], [[37.8,23.3,-35.9],[28,18.4,-29.3]],
  [[18.2,25,-41.3],[-14,22.5,-35.9]], [[-8.2,27.8,-34.9],[-27.2,24.0,-41.6]],
  [[-24.6,25.6,-33.7],[-29,25.8,-43]], [[-28.8,25.4,-41.8],[-29.2,25.8,-54.5]],
  [[-29.5,25.8,-50.3],[-28.0,25.0,-58.5]], [[-40.0,30.3,-58.2],[-29.7,24.6,-43.7]],
  [[-53,31.4,-40.4],[-28.6,21.9,-37.7]], [[-43.0,24,-11.2],[-16.8,13.9,1.7]],
  [[-27.6,18.8,12],[-15.1,11.4,8.5]], [[-10.7,21.5,28.9],[-.6,13.7,.8]],
]
const count = keys.length
const knot = (i,track) => keys[(i+count)%count][track]
function curve(i,t,track=0) {
  const a=knot(i-1,track),b=knot(i,track),c=knot(i+1,track),d=knot(i+2,track)
  const val=n=>.5*(2*b[n]+(-a[n]+c[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(-a[n]+3*b[n]-3*c[n]+d[n])*t*t*t)
  return vector(val(0),val(1),val(2))
}
const samples = []
let length=0
for(let i=0;i<count;i++)for(let j=0;j<20;j++){
  const pos=curve(i,j/20)
  if(samples.length)length+=distance(pos,samples.at(-1))
  samples.push({...pos,d:length,u:i+j/20})
}
length+=distance(samples.at(-1),samples[0])
samples.push({...samples[0],d:length,u:count})

function rail(d) {
  d=((d%length)+length)%length
  let lo=0,hi=samples.length-1
  while(hi-lo>1){const m=(hi+lo)>>1;if(samples[m].d<=d)lo=m;else hi=m}
  const a=samples[lo],b=samples[hi],f=(d-a.d)/(b.d-a.d)
  const u=a.u+f*(b.u-a.u),i=Math.min(count-1,Math.floor(u))
  return {position:curve(i,u-i),focus:curve(i,u-i,1)}
}
function nearestRail(s) {
  let k=0,closest=Infinity
  for(let i=0;i<samples.length-1;i++){
    const d=distance(samples[i],s)
    if(d<closest){k=i;closest=d}
  }
  return samples[k].d
}
function aimAt(s,target) {
  const dx=target.x-s.x,dz=target.z-s.z
  return {yaw:Math.atan2(dx,-dz),pitch:Math.atan2(target.y-s.y,Math.max(.001,Math.hypot(dx,dz)))}
}
function allowedVisits(list) {
  return Array.isArray(list)?[...new Set(list.filter(id=>place(id)))]:[]
}
export function createFlight(visited=[]) {
  const pos=curve(0,0),goal=aimAt(pos,curve(0,0,1)),seen=allowedVisits(visited)
  return {...pos,...goal,time:0,roll:0,velocity:0,vx:0,vy:0,vz:0,lookYaw:0,lookPitch:0,
    paused:false,mode:'tour',status:'Scenic flight',selected:'beacon',sun:0,sunBlend:0,wind:.40,speed:.43,
    visited:seen,visitCount:0,lastVisit:null,visiting:null,dwell:0,
    travel:0,railDistance:0,orbitAngle:0,nearWater:0,waterPan:0,altitude:pos.y,clearance:pos.y,
  }
}
export function flightAction(state,id,value) {
  const s={...state}
  if(id==='free'){
    s.mode='free';s.status='Free flight'
  }else if(id==='tour'){
    s.mode='tour';s.status='Scenic flight';s.railDistance=nearestRail(s);s.lookYaw=0;s.lookPitch=0
  }else if(id==='destination'){
    const p=place(value)
    if(!p)return state
    s.selected=p.id;s.mode='approach';s.status='Approaching '+p.name;s.lookYaw=0;s.lookPitch=0
    s.orbitAngle=Math.atan2(s.z-p.z,s.x-p.x)
  }else if(id==='pause'){
    s.paused=typeof value==='boolean'?value:!s.paused
  }else if(id==='restore'){
    s.visited=allowedVisits(value)
  }else if(id==='reset'){
    return {...createFlight(s.visited),speed:s.speed,sun:s.sun,sunBlend:s.sunBlend,wind:s.wind}
  }else if(id==='look'){
    if(!Number.isFinite(value?.yaw)||!Number.isFinite(value?.pitch))return state
    s.mode='free';s.status='Free flight'
    s.lookYaw+=value.yaw
    s.lookPitch=clamp(s.pitch+s.lookPitch+value.pitch,-1.08,1.0)-s.pitch
  }else if(Number.isFinite(value)){
    if(id==='speed'||id==='wind')s[id]=clamp(value,0,1)
    else if(id==='sun'){s.sun=clamp(Math.round(value),0,2);if(s.paused)s.sunBlend=s.sun}
    else return state
  }else return state
  return s
}

function safeFloor(x,z,heightAt) {
  const ground=heightAt(x,z)
  let y=Number.isFinite(ground)?ground+.92:-Infinity
  // A valley in the terrain height field can still contain a roof or masonry.
  // Keep the archway itself open between its two load-bearing pillars.
  if(Math.abs(x+2.85)<2.25 && Math.abs(z-.30)<1.68)y=Math.max(y,19.7)
  if(Math.abs(z+43)<.82 && Math.abs(Math.abs(x+29)-2.35)<.74)y=Math.max(y,28.8)
  return y
}

function placeCamera(s,dt,heightAt) {
  const oldX=s.x,oldY=s.y,oldZ=s.z
  let x=clamp(s.x+s.vx*dt,-119,119),z=clamp(s.z+s.vz*dt,-169,82)
  const future=safeFloor(x+s.vx*.60,z+s.vz*.60,heightAt)
  if(Number.isFinite(future) && future>s.y-.5) s.vy=Math.max(s.vy,clamp((future+.55-s.y)*2.0,0,15))
  let floor=safeFloor(x,z,heightAt)
  if(floor>s.y+Math.max(.21, s.vy*dt+.08)){
    x=s.x;z=s.z;s.vx*=.83;s.vz*=.83
    s.vy=Math.max(s.vy,4.5)
    floor=safeFloor(x,z,heightAt)
  }
  s.x=x;s.z=z;s.y=clamp(Math.max(s.y+s.vy*dt,floor),2.4,68)
  s.altitude=s.y
  s.clearance=Number.isFinite(floor)?s.y-floor+.92:s.y-2.4
  const moved=Math.hypot(s.x-oldX,s.y-oldY,s.z-oldZ)
  s.travel+=moved
  s.velocity=moved/dt
  if ((x===-119 && s.vx<0)||(x===119 && s.vx>0)) s.vx=0
  if ((z===-169 && s.vz<0)||(z===82 && s.vz>0)) s.vz=0
  if ((s.y===68 && s.vy>0)||(s.y<=Math.max(2.4,floor) && s.vy<0)) s.vy=0
}

function navigate(s,dt,input) {
  const cruise=2.9+5.3*s.speed, before=s.yaw
  const movement=axis(input.forward),slide=axis(input.right),rise=axis(input.lift)
  const yaw=axis(input.yaw),pitch=axis(input.pitch)
  if(movement||slide||rise||yaw||pitch){
    s.mode='free';s.status='Free flight'
  }
  let vx,vy,vz,rate,bank
  if(s.mode==='free'){
    const consume=1-Math.exp(-22*dt), drag=s.lookYaw*consume, tilt=s.lookPitch*consume
    s.lookYaw-=drag;s.lookPitch-=tilt
    s.yaw=wrap(s.yaw+yaw*dt*1.40+drag)
    s.pitch=clamp(s.pitch+pitch*dt*1.16+tilt,-1.08,1.0)
    const maxSpeed=(2.8+10.8*s.speed)*(input.boost?1.85:1)
    const ca=Math.cos(s.yaw),sa=Math.sin(s.yaw),cp=Math.cos(s.pitch)
    const dx=movement*sa*cp+slide*ca, dz=-movement*ca*cp+slide*sa, dy=movement*Math.sin(s.pitch)+rise
    const scale=maxSpeed/Math.max(1,Math.hypot(dx,dy,dz))
    vx=scale*dx;vy=scale*dy;vz=scale*dz
    rate=3.45;bank=.14*slide+.12*yaw+.072*drag/dt
  }else{
    let goal, focus, feed=vector(0,0,0),speedCap=cruise*1.8
    if(s.mode==='tour'){
      s.railDistance=(s.railDistance+dt*cruise)%length
      const r=rail(s.railDistance),ahead=rail(s.railDistance+.25)
      goal=r.position;focus=r.focus
      feed=vector((ahead.position.x-goal.x)*4*cruise,(ahead.position.y-goal.y)*4*cruise,(ahead.position.z-goal.z)*4*cruise)
    }else{
      const site=place(s.selected)
      if(s.mode==='orbit')s.orbitAngle+=dt*(.095+.12*s.speed)
      const a=s.orbitAngle
      goal=vector(site.x+site.radius*Math.cos(a),site.y+site.eye+.76*Math.sin(2*a+.7),site.z+site.radius*Math.sin(a))
      if(s.mode==='approach'){
        speedCap=Math.min(12.5+4.6*s.speed,3.4+distance(s,goal)*1.4)
        if(distance(s,goal)<1.15){s.mode='orbit';s.status='Circling '+site.name}
      }
      if(s.mode==='orbit'){
        const angular=.095+.12*s.speed
        feed=vector(-site.radius*Math.sin(a)*angular,1.52*Math.cos(2*a+.7)*angular,site.radius*Math.cos(a)*angular)
      }
      focus=site.focus
    }
    const look=aimAt(s,focus)
    const yawError=wrap(look.yaw-s.yaw),pitchError=look.pitch-s.pitch
    s.yaw=wrap(s.yaw+clamp(yawError*2.45,-1.16,1.16)*dt)
    s.pitch=clamp(s.pitch+clamp(pitchError*2.25,-.82,.82)*dt,-1.08,1.0)
    vx=feed.x+(goal.x-s.x)*1.65
    vy=feed.y+(goal.y-s.y)*1.65
    vz=feed.z+(goal.z-s.z)*1.65
    const k=Math.min(1,speedCap/Math.max(.001,Math.hypot(vx,vy,vz)))
    vx*=k;vy*=k;vz*=k
    rate=3.30;bank=.14*wrap(s.yaw-before)/dt
  }
  const breeze=.055*s.wind*Math.sin(.77*s.time+.028*s.z)
  s.roll=near(s.roll,clamp(bank+breeze,-.25,.25),2.6,dt)
  s.vx=near(s.vx,vx,rate,dt);s.vy=near(s.vy,vy,rate,dt);s.vz=near(s.vz,vz,rate,dt)
}

function chart(s,dt) {
  const site=landmarks.find(p=>!s.visited.includes(p.id)&&Math.hypot(s.x-p.x,s.z-p.z)<p.radius+1.40&&Math.abs(s.y-(p.y+p.eye))<7.4)
  if(!site){s.dwell=0;s.visiting=null;return}
  if(s.visiting!==site.id){s.visiting=site.id;s.dwell=0}
  s.dwell+=dt
  if(s.dwell>.32){
    s.visited=[...s.visited,site.id];s.visitCount++;s.lastVisit=site.id;s.dwell=0
  }
}
function soundField(s){
  let sum=0,pan=0
  for(const w of waterfalls){
    const dx=w.x-s.x,dz=w.z-s.z,dy=s.y-clamp(s.y,w.y-w.drop,w.y)
    const d=Math.hypot(dx,dy,dz),level=(w.width/2.1)/(1+.0095*d*d)
    sum+=level;pan+=level*(dx*Math.cos(s.yaw)+dz*Math.sin(s.yaw))/Math.max(1,d)
  }
  s.nearWater=clamp(sum,0,1)
  s.waterPan=clamp(pan/Math.max(.001,sum),-.82,.82)
}

export function advanceFlight(state,dt,input={},heightAt=terrainHeight) {
  if(state.paused||!Number.isFinite(dt)||dt<=0)return state
  const s={...state},span=Math.min(.25,dt),slices=Math.max(1,Math.ceil(span*60-1e-8)),step=span/slices
  for(let i=0;i<slices;i++){
    s.time+=step
    s.sunBlend=near(s.sunBlend,s.sun,2.80,step)
    navigate(s,step,input);placeCamera(s,step,heightAt);chart(s,step)
  }
  soundField(s)
  return s
}
