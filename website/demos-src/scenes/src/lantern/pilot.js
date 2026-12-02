export const jobs=[
  {name:'The mail float',object:'mail float',x:7.7,z:5.4,berth:'Post landing',dock:[3.1,1.5]},
  {name:'The lost skiff',object:'skiff',x:-6.4,z:5.8,berth:'West landing',dock:[-1.3,1.5]},
  {name:'Lift the ghost net',object:'net float',x:9.8,z:8.8,berth:'Net loft',dock:[3.1,1.5]},
]
export const weathers={day:[0,0],amber:[.5,.04],squall:[.24,1],night:[1,0]}
export const views=['harbour','wheelhouse','reef','chart']
const limit=(n,a,b)=>Math.min(b,Math.max(a,n))
const angle=n=>Math.atan2(Math.sin(n),Math.cos(n))
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const inside=(x,z)=>Math.abs(x)>18||Math.abs(z)>18||(x/6.65)**2+((z+7)/4.78)**2<1||((x+10)/3.02)**2+((z-6)/2.45)**2<1||(x>-.05&&x<2.03&&z>=-4.9&&z<2.02)
function clear(a,b){
  const steps=Math.ceil(gap(a,b)/.25)
  for(let i=1;i<=steps;i++)if(inside(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false
  return true
}
const detours=Array.from({length:18},(_,i)=>({x:7.35*Math.cos(i*Math.PI/9),z:-7+5.4*Math.sin(i*Math.PI/9)}))
for(let i=0;i<12;i++)detours.push({x:-10+3.65*Math.cos(i*Math.PI/6),z:6+3.02*Math.sin(i*Math.PI/6)})
detours.push({x:-.55,z:2.65},{x:2.58,z:2.65})
function course(a,b){
  if(clear(a,b))return [b]
  const nodes=[a,b,...detours.filter(n=>!inside(n.x,n.z))],dist=nodes.map(()=>Infinity),prev=[],visited=new Set()
  dist[0]=0
  for(;;){
    let u=-1
    for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&Number.isFinite(dist[i])&&(u<0||dist[i]<dist[u]))u=i
    if(u<0)return []
    if(u===1)break
    visited.add(u)
    for(let i=1;i<nodes.length;i++){
      const length=dist[u]+gap(nodes[u],nodes[i])
      if(!visited.has(i)&&length<dist[i]&&clear(nodes[u],nodes[i])){dist[i]=length;prev[i]=u}
    }
  }
  const path=[]
  for(let i=1;i!==0;i=prev[i])path.unshift(nodes[i])
  return path
}
export function readLog(value){return jobs.map((_,i)=>value?.[i]===true)}
function cargo(i){return {x:jobs[i].x,z:jobs[i].z,vx:0,vz:0,yaw:[.34,-.83,.24][i]}}
export function launch(record){
  const log=readLog(record),job=Math.max(0,log.indexOf(false))
  return {x:4.2,z:2.9,heading:1.10,speed:0,time:0,turn:0,gas:0,lean:0,job,phase:'search',cargo:cargo(job),log,
    path:[],courseType:'',weather:0,sun:0,sky:'day',view:'harbour',zoom:.5,orbit:0,horn:0,paused:false,wake:[],wakeTick:0}
}
export function destination(s){
  const [x,z]=jobs[s.job].dock
  return s.phase==='tow'?{x,z}:s.cargo
}
export function inRange(s){
  const job=jobs[s.job]
  if(s.phase==='tow')return Math.hypot(s.cargo.x-job.dock[0],s.cargo.z-job.dock[1])<3.15 && Math.hypot(s.x-job.dock[0],s.z-job.dock[1])<3.3
  return s.phase==='search'&&gap(s,s.cargo)<2.6
}
function navigate(s,target,type){
  if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.z)||inside(target.x,target.z))return s
  const path=course(s,{x:target.x,z:target.z})
  if(!path.length)return s
  return {...s,path,courseType:type,gas:0,turn:0,paused:false}
}
export function command(s,id,v){
  if(id==='view'&&views.includes(v))return {...s,view:v,orbit:0}
  if(id==='sky'&&Object.hasOwn(weathers,v))return {...s,sky:v}
  if(id==='pause')return {...s,paused:!s.paused,gas:0,turn:0}
  if(id==='horn')return {...s,horn:1}
  if(id==='orbit'&&Number.isFinite(v))return {...s,orbit:angle(v)}
  if(id==='zoom'&&Number.isFinite(v))return {...s,zoom:limit(v,0,1)}
  if(id==='steer'||id==='throttle'){
    if(!Number.isFinite(v))return s
    return {...s,[id==='steer'?'turn':'gas']:limit(v,-1,1),...(v?{path:[],courseType:''}:{})}
  }
  if(id==='point')return navigate(s,v,'point')
  if(id==='plot'&&s.phase!=='landed')return navigate(s,destination(s),'job')
  if(id==='stop')return {...s,path:[],courseType:'',gas:0,turn:0}
  if(id==='line'&&inRange(s)){
    if(s.phase==='tow')return {...s,phase:'landed',log:s.log.map((n,i)=>n||i===s.job),path:[],courseType:'',gas:0,turn:0}
    return {...s,phase:'tow',path:[],courseType:'',gas:0,turn:0}
  }
  if(id==='release'&&s.phase==='tow')return {...s,phase:'search',path:[],courseType:''}
  if(id==='next'&&s.phase==='landed'){
    const job=(s.job+1)%jobs.length
    return {...s,job,phase:'search',cargo:cargo(job),path:[],courseType:''}
  }
  return s
}
export function stern(s){return {x:s.x-1.28*Math.sin(s.heading),z:s.z-1.28*Math.cos(s.heading)}}
// The hull and each tow as the shapes the water sees from above: a line down the middle with a round edge
// (the tug 2.94 m long and 1.28 m wide; the mail raft 1.16 m square, the skiff 1.96 m by 0.91 m, the net float
// 1.2 m across). half: half the straight part along the bow-stern line, round: the radius round it.
const hull={half:.86,round:.62}
export const tows=[{half:0,round:.64},{half:.53,round:.46},{half:0,round:.6}]
function nearest(ax,az,bx,bz,px,pz){
  const ex=bx-ax,ez=bz-az,t=limit(((px-ax)*ex+(pz-az)*ez)/(ex*ex+ez*ez||1),0,1)
  return [ax+ex*t,az+ez*t]
}
// the two closest points of two segments in the plane (each checked against the other's ends: enough for shapes
// that do not cross, which is what the push below keeps them from doing)
function closest(a0,a1,b0,b1){
  let best=null
  for(const [p,q] of [[b0,nearest(...a0,...a1,...b0)],[b1,nearest(...a0,...a1,...b1)],[nearest(...b0,...b1,...a0),a0],[nearest(...b0,...b1,...a1),a1]]){
    const d=Math.hypot(p[0]-q[0],p[1]-q[1])
    if(!best||d<best.d)best={d,on:q,at:p}
  }
  return best
}
// A tow is never inside the hull: where the two would overlap it is set beside the hull, and it keeps none of its
// speed towards it (the same with the hull driven into a tow that floats free). A tow held against the shore
// cannot give way: then the tug is the one stopped beside it.
function keepApart(c,shape,x,z,heading,speed){
  const kept=apart(c,shape,x,z,heading,speed)
  if(!kept.blocked)return {c:kept.c,x,z,speed}
  const bx=x-kept.nx*kept.push,bz=z-kept.nz*kept.push
  return inside(bx,bz)?{c:kept.c,x,z,speed:0}:{c:kept.c,x:bx,z:bz,speed:Math.sin(heading)*kept.nx+Math.cos(heading)*kept.nz>0?Math.min(speed,0):Math.max(speed,0)}
}
function apart(c,shape,x,z,heading,speed){
  const fx=Math.sin(heading),fz=Math.cos(heading),cx=Math.sin(c.yaw),cz=Math.cos(c.yaw)
  const hit=closest([x-fx*hull.half,z-fz*hull.half],[x+fx*hull.half,z+fz*hull.half],[c.x-cx*shape.half,c.z-cz*shape.half],[c.x+cx*shape.half,c.z+cz*shape.half])
  const need=hull.round+shape.round+.03
  if(hit.d>=need)return {c}
  let nx=hit.at[0]-hit.on[0],nz=hit.at[1]-hit.on[1],n=Math.hypot(nx,nz)
  if(n<1e-6){nx=c.x-x;nz=c.z-z;n=Math.hypot(nx,nz)||1}
  nx/=n;nz/=n
  const push=need-hit.d,vin=(c.vx-fx*speed)*nx+(c.vz-fz*speed)*nz
  const out={...c,x:c.x+nx*push,z:c.z+nz*push}
  if(vin<0){out.vx=c.vx-vin*nx;out.vz=c.vz-vin*nz}
  if(!inside(out.x,out.z))return {c:out}
  return {c:{...c,vx:0,vz:0},blocked:true,nx,nz,push}
}
function integrate(s,dt){
  const time=s.time+dt
  let {path,courseType,gas,turn}=s
  if(path.length){
    const target=path[0],d=gap(s,target),final=path.length===1
    if(d<(final?.38:.28)||(courseType==='job'&&inRange(s))){
      path=path.slice(1);if(!path.length)courseType=''
      gas=0;turn=0
    }else{
      const error=angle(Math.atan2(target.x-s.x,target.z-s.z)-s.heading)
      turn=limit(error*2.0,-1,1)
      gas=limit(d*.58,.18,.96)*Math.max(0,Math.cos(error))**4
    }
  }
  const factor=1-Math.exp(-dt*(gas?1.5:3.15))
  let speed=s.speed+(gas*(gas<0?1.5:s.phase==='tow'?2.65:3.35)-s.speed)*factor
  const heading=angle(s.heading+turn*dt*(1.23+.17*Math.abs(speed)))
  let x=s.x+Math.sin(heading)*speed*dt,z=s.z+Math.cos(heading)*speed*dt
  if(inside(x,z)){
    if(!inside(s.x,z))x=s.x
    else if(!inside(x,s.z))z=s.z
    else {x=s.x;z=s.z;speed=0}
    if(path.length)path=course({x,z},path.at(-1))
  }
  const c={...s.cargo},tow=s.phase==='tow'
  if(tow){
    const anchor=stern({x,z,heading}),dx=anchor.x-c.x,dz=anchor.z-c.z,dist=Math.hypot(dx,dz)||.001
    const pull=Math.max(0,dist-.85)*11
    c.vx+=dt*pull*dx/dist;c.vz+=dt*pull*dz/dist
    // The hull displaces its tow when turning across a slack line.
    const bx=c.x-x,bz=c.z-z,bd=Math.hypot(bx,bz)||.001,k=Math.max(0,1.58-bd)*10
    c.vx+=dt*k*bx/bd;c.vz+=dt*k*bz/bd
    c.yaw=angle(c.yaw+angle(Math.atan2(dx,dz)-c.yaw)*Math.min(1,dt*2))
  }
  c.vx*=Math.exp(-dt*(tow?1.85:2.8));c.vz*=Math.exp(-dt*(tow?1.85:2.8))
  if(!inside(c.x+c.vx*dt,c.z+c.vz*dt)){c.x+=c.vx*dt;c.z+=c.vz*dt}else{c.vx=0;c.vz=0}
  if(s.phase!=='landed'){const k=keepApart(c,tows[s.job],x,z,heading,speed);Object.assign(c,k.c);x=k.x;z=k.z;speed=k.speed}
  let wake=s.wake.map(n=>({...n,age:n.age+dt})).filter(n=>n.age<4.8),wakeTick=s.wakeTick+dt
  if(wakeTick>=.16&&Math.abs(speed)>.19){
    wakeTick=0;wake=[...wake.slice(-23),{...stern({x,z,heading}),age:0}]
  }
  const [sun,weather]=weathers[s.sky],fade=1-Math.exp(-1.65*dt)
  return {...s,time,x,z,speed,heading,lean:s.lean+(turn*speed*.10-s.lean)*Math.min(1,dt*3),cargo:c,path,courseType,wake,wakeTick,
    sun:s.sun+(sun-s.sun)*fade,weather:s.weather+(weather-s.weather)*fade,horn:Math.max(0,s.horn-dt*.91)}
}
export function advance(s,dt){
  if(s.paused||!Number.isFinite(dt)||dt<=0)return s
  const elapsed=Math.min(dt,.15),count=Math.ceil(elapsed/.035)
  for(let i=0;i<count;i++)s=integrate(s,elapsed/count)
  return s
}
