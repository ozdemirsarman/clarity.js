const TAU = 2 * Math.PI
const STEP = 1 / 90
const SPOKES = 31
const TURNS = 19
const CAPTURE = 0
const RADIAL = 1
const FRAME = 2

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

function seeded(seed) {
  let bits = seed >>> 0
  return () => {
    bits = (Math.imul(bits, 1664525) + 1013904223) >>> 0
    return bits / 4294967296
  }
}

// A single capture thread winds successively onto the next spoke. Its final
// segment on each revolution lies one full pitch above the preceding turn.
function spin(seed) {
  const random = seeded(seed)
  const points = []
  const pairs = []
  const kinds = []
  const fixed = []
  function point(x, y, z, pinned = false) {
    fixed.push(pinned ? 1 : 0)
    points.push(x, y, z)
    return fixed.length - 1
  }
  function connect(a, b, kind) {
    pairs.push(a, b)
    kinds.push(kind)
  }
  const hub = point(-.065, .095, .085)
  const spokes = Array.from({length:SPOKES}, (_, i) => {
    const a = TAU * (i + (random() - .5) * .35) / SPOKES
    const radius = .93 + .049 * Math.cos(3*a-.5) + .037 * Math.sin(5*a+.8) + .035*random()
    return { a, x:2.80 * radius * Math.sin(a), y:2.65 * radius * Math.cos(a), phase:random()*TAU }
  })
  let previous = -1
  const lastOnSpoke = new Uint16Array(SPOKES)
  for (let turn = 0; turn < TURNS; turn++) {
    for (let i = 0; i < SPOKES; i++) {
      const s = spokes[i]
      const u = (turn + i/SPOKES) / TURNS
      const f = .038 + .914 * u + .0047*Math.sin(s.phase + 4.8*u) + .0044*Math.sin(3*s.a + 8*u)
      const bow = Math.sin(Math.PI*f) * (.034*Math.sin(s.phase+3*f) + .016*Math.sin(6*s.a))
      const x = points[0] * (1-f) + s.x*f + Math.cos(s.a)*bow
      const y = points[1] * (1-f) + s.y*f - Math.sin(s.a)*bow
      const z = .085*(1-f) + .042*f*Math.sin(2*s.a) + .017*Math.sin(9*f+s.phase)*f
      const here = point(x, y, z)
      connect(lastOnSpoke[i], here, RADIAL)
      if (previous >= 0) connect(previous, here, CAPTURE)
      previous = here
      lastOnSpoke[i] = here
    }
  }
  const rim = spokes.map((s,i) => {
    const id = point(s.x, s.y, .052*Math.sin(s.a*2))
    connect(lastOnSpoke[i], id, RADIAL)
    return id
  })
  for (let i = 0; i < rim.length; i++) connect(rim[i], rim[(i+1)%SPOKES], FRAME)
  for (const i of [0,4,8,12,16,21,25,28]) {
    const s = spokes[i], scale = 1.12 + .13*random()
    const anchor = point(s.x*scale, s.y*scale, .14*Math.sin(2*s.a + .6), true)
    connect(rim[i], anchor, FRAME)
    if (i%2 === 0) connect(rim[(i+1)%SPOKES], anchor, FRAME)
  }
  return { restPositions:Float32Array.from(points), edges:Uint16Array.from(pairs),
    edgeKinds:Uint8Array.from(kinds), pinned:Uint8Array.from(fixed), hub }
}

export function createWeb(seed = 9147) {
  const {restPositions, edges, edgeKinds, pinned, hub} = spin(seed)
  const positions = restPositions.slice()
  const prev = restPositions.slice()
  const count = pinned.length
  const alive = new Uint8Array(edgeKinds.length).fill(1)
  const restLength = new Float32Array(alive.length)
  const neighbours = Array.from({length:count}, () => [])
  const transverse = new Float32Array(count)
  const windPattern = new Float32Array(count)
  const distance = (arr,a,b) => Math.hypot(arr[a*3]-arr[b*3],arr[a*3+1]-arr[b*3+1],arr[a*3+2]-arr[b*3+2])
  for (let e=0; e<alive.length; e++) {
    const a=edges[2*e], b=edges[2*e+1]
    neighbours[a].push({node:b,edge:e})
    neighbours[b].push({node:a,edge:e})
    restLength[e]=distance(restPositions,a,b)
  }
  // The hub carries many spokes and has greater effective mass than a spiral junction.
  const transverseMass = Float32Array.from(neighbours, links => 1 / Math.max(1, links.length / 4))
  for(let i=0;i<count;i++) windPattern[i]=Math.sin(restPositions[i*3]*1.13+restPositions[i*3+1]*.92)
  const spider = {x:0,y:0,z:0,heading:.42,speed:0,walk:0,alert:0,node:hub,edge:-1}
  let hold=null, clock=0, accumulator=0, plucks=0
  let path=[], next=-1, traverse=0, delay=0, linger=0, returning=false
  const web = {
    positions, restPositions, edges, alive, edgeKinds, pinned, spider,
    target:-1, status:'rest', energy:0, broken:0, held:false, impulse:null, lastBreak:null,
    grab, drag, release, pluck, mend, update
  }

  function nearestThread(x,y,tolerance=.24) {
    if(!Number.isFinite(x)||!Number.isFinite(y)) return -1
    let best=tolerance*tolerance, result=-1
    for (let e=0;e<alive.length;e++) {
      if (!alive[e]) continue
      const a=edges[e*2], b=edges[e*2+1], p=a*3, q=b*3
      const dx=positions[q]-positions[p], dy=positions[q+1]-positions[p+1]
      const vx=x-positions[p], vy=y-positions[p+1]
      const t=clamp((vx*dx+vy*dy)/(dx*dx+dy*dy || 1),0,1)
      const d=(vx-t*dx)**2+(vy-t*dy)**2
      if (d>=best) continue
      const candidate=t<.5?a:b
      result=pinned[candidate]?(candidate===a?b:a):candidate
      best=d
    }
    return result
  }

  // A* follows surviving strands. A disconnected fragment cannot summon the spider.
  function threadRoute(start,target) {
    if(start===target) return []
    const remaining=new Set([start]), visited=new Uint8Array(count)
    const parent=new Int16Array(count).fill(-1)
    const cost=new Float64Array(count).fill(Infinity), rank=cost.slice()
    cost[start]=0;rank[start]=distance(positions,start,target)
    while(remaining.size) {
      let u=-1,best=Infinity
      for (const n of remaining) if(rank[n]<best){best=rank[n];u=n}
      if(u===target){
        const route=[]
        for(let n=target;n!==start;n=parent[n]) route.push(n)
        return route.reverse()
      }
      remaining.delete(u);visited[u]=1
      for(const {node,edge} of neighbours[u]){
        if(!alive[edge]||visited[node]||pinned[node])continue
        const candidate=cost[u]+distance(positions,u,node)
        if(candidate>=cost[node])continue
        parent[node]=u;cost[node]=candidate
        rank[node]=candidate+distance(positions,node,target)
        remaining.add(node)
      }
    }
    return null
  }
  function plan(target, sensing) {
    const route=threadRoute(next>=0?next:spider.node,target)
    if(!route)return false
    path=route;web.target=target
    const travel=distance(positions,next>=0?next:spider.node,target)
    delay=sensing ? .10+travel*.09 : 0
    web.status=sensing?'sensing':'tracking'
    spider.alert=sensing?1:.3
    return true
  }
  function disturb(node,strength){
    const j=node*3,x=positions[j],y=positions[j+1]
    web.impulse={x,y,age:0,strength}
    // Apply velocity rather than moving the whole web. Distant nodes only
    // receive the disturbance through their still-connected neighbours.
    for(let i=0;i<count;i++){
      if(pinned[i])continue
      const k=i*3,dx=positions[k]-x,dy=positions[k+1]-y,d2=dx*dx+dy*dy
      if(d2>.13)continue
      const kick=STEP*strength*Math.exp(-d2/.026)
      prev[k+2]-=kick*3.9;prev[k]+=kick*.36
    }
    returning=false
    plan(node,true)
  }

  function pluck(x,y,strength=1){
    if(!Number.isFinite(strength))return false
    if(x==null&&y==null){
      const a=1.05+plucks*2.39996,r=1.42+.38*Math.sin(plucks*1.7)
      plucks++;x=Math.sin(a)*r;y=Math.cos(a)*r
    }
    const node=nearestThread(x,y)
    if(node<0)return false
    disturb(node,clamp(strength,.15,2.1))
    return true
  }
  function grab(x,y){
    const node=nearestThread(x,y)
    if(node<0)return false
    if(hold)release()
    const j=3*node
    hold={node,originX:positions[j],originY:positions[j+1],originZ:positions[j+2],x:positions[j],y:positions[j+1],z:positions[j+2],
      offsetX:positions[j]-x,offsetY:positions[j+1]-y,torn:false}
    web.held=true
    disturb(node,.7)
    return true
  }
  function tear(){
    const g=hold, damaged=[]
    // The weaker capture spiral yields before the structural frame. Fast, long
    // drags can also sever one radial, leaving a visible wedge under tension.
    const j=g.node*3, ox=restPositions[j],oy=restPositions[j+1]
    const dx=g.x-g.originX,dy=g.y-g.originY
    for (let e=0;e<alive.length;e++) {
      if(!alive[e]||edgeKinds[e]===FRAME)continue
      const a=edges[e*2],b=edges[e*2+1]
      const axial=a===g.node||b===g.node
      const px=(restPositions[a*3]+restPositions[b*3])*.5-ox
      const py=(restPositions[a*3+1]+restPositions[b*3+1])*.5-oy
      if(edgeKinds[e]===RADIAL && (!axial || Math.hypot(dx,dy)<1.12))continue
      const near=Math.hypot(px,py)
      if(!axial && near>.43)continue
      const ex=restPositions[b*3]-restPositions[a*3],ey=restPositions[b*3+1]-restPositions[a*3+1]
      const tension=Math.abs(dx*ex+dy*ey)/(restLength[e]||1)
      if(!axial && (near>.28 || tension<.26))continue
      damaged.push({e,score:(axial?2:0)+tension-near*1.7})
    }
    damaged.sort((a,b)=>b.score-a.score)
    let cut=0,radialsCut=0
    for(const {e} of damaged){
      if(cut>=7)break
      if(edgeKinds[e]===RADIAL && radialsCut>=1)continue
      alive[e]=0;cut++
      if(edgeKinds[e]===RADIAL)radialsCut++
      const a=edges[2*e],b=edges[2*e+1]
      for(const [n,other] of [[a,b],[b,a]]){
        if(pinned[n])continue
        const k=n*3,u=other*3
        prev[k]-=.18*(positions[k]-positions[u]);prev[k+1]-=.18*(positions[k+1]-positions[u+1])
        prev[k+2]-=.014
      }
    }
    web.broken+=cut;g.torn=true
    if(cut)web.lastBreak={x:g.x,y:g.y,count:cut,age:0}
    if(spider.edge>=0 && !alive[spider.edge]){
      if(traverse>.5)spider.node=next
      next=-1;spider.edge=-1;traverse=0
    }
    if(web.target>=0&&!plan(web.target,false)){
      web.target=-1;web.status='rest';path=[];spider.alert=0
    }
  }
  function drag(x,y){
    if(!hold||!Number.isFinite(x)||!Number.isFinite(y))return false
    let dx=x+hold.offsetX-hold.originX,dy=y+hold.offsetY-hold.originY
    const d=Math.hypot(dx,dy)
    if(d>1.75){dx*=1.75/d;dy*=1.75/d}
    hold.x=hold.originX+dx;hold.y=hold.originY+dy
    hold.z=hold.originZ+Math.min(.52,d*.38)
    if(d>.83&&!hold.torn)tear()
    return true
  }
  function release(){
    if(!hold)return false
    const g=hold,k=3*g.node
    positions[k]=g.x;positions[k+1]=g.y;positions[k+2]=g.z
    prev[k]=g.x+.08*(g.x-g.originX);prev[k+1]=g.y+.08*(g.y-g.originY);prev[k+2]=g.z+.014
    hold=null;web.held=false
    return true
  }

  function step(dt,wind){
    clock+=dt
    const wave=Math.sin(clock*1.78)+.42*Math.sin(clock*3.24+.66)
    const cross=Math.sin(clock*.97-.7)
    transverse.fill(0)
    for(let e=0;e<alive.length;e++){
      if(!alive[e])continue
      const a=edges[2*e],b=edges[2*e+1]
      const z=(positions[3*b+2]-restPositions[3*b+2])-(positions[3*a+2]-restPositions[3*a+2])
      const pull=z*(edgeKinds[e]===RADIAL?155:88)/Math.max(.09,restLength[e])
      transverse[a]+=pull;transverse[b]-=pull
    }
    const heldNode=hold?.node, dt2=dt*dt
    let kinetic=0
    for(let i=0;i<count;i++){
      if(pinned[i])continue
      const j=i*3
      if(i===heldNode){
        positions[j]=hold.x;positions[j+1]=hold.y;positions[j+2]=hold.z
        continue
      }
      const x=positions[j],y=positions[j+1],z=positions[j+2]
      const vx=(x-prev[j])*.979,vy=(y-prev[j+1])*.979,vz=(z-prev[j+2])*.984
      prev[j]=x;prev[j+1]=y;prev[j+2]=z
      const pattern=windPattern[i]
      positions[j]=x+vx+dt2*((restPositions[j]-x)*6+wind*(wave+pattern*cross)*.52)
      positions[j+1]=y+vy+dt2*((restPositions[j+1]-y)*6+wind*(wave*pattern+cross)*.24)
      positions[j+2]=z+vz+dt2*(transverse[i]*transverseMass[i]+(restPositions[j+2]-z)*6+wind*.72*(wave*(1+.4*pattern)+cross*.51))
      kinetic+=vx*vx+vy*vy+vz*vz
    }
    for(let pass=0;pass<3;pass++){
      for(let e=0;e<alive.length;e++){
        if(!alive[e])continue
        const a=edges[2*e],b=edges[2*e+1],j=a*3,k=b*3
        const wa=pinned[a]||a===heldNode?0:1,wb=pinned[b]||b===heldNode?0:1
        if(wa+wb===0)continue
        const dx=positions[k]-positions[j],dy=positions[k+1]-positions[j+1],dz=positions[k+2]-positions[j+2]
        const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||.00001
        const extension=len-restLength[e]
        const stiff=edgeKinds[e]===CAPTURE ? .38 : .72
        // Silk takes tension well but buckles under compression.
        const adjust=extension/len*stiff*(extension<0 ? .38 : 1)/(wa+wb)
        if(wa){positions[j]+=dx*adjust;positions[j+1]+=dy*adjust;positions[j+2]+=dz*adjust}
        if(wb){positions[k]-=dx*adjust;positions[k+1]-=dy*adjust;positions[k+2]-=dz*adjust}
      }
    }
    web.energy=Math.min(1,Math.sqrt(kinetic/count)*240)
    if(web.impulse)web.impulse.age+=dt
    if(web.lastBreak)web.lastBreak.age+=dt
    moveSpider(dt)
  }
  function moveSpider(dt){
    if(web.status==='sensing'){
      delay-=dt
      if(delay<=0)web.status='tracking'
    }
    if(web.status==='feeding'){
      linger-=dt
      if(linger<=0&&!hold){
        returning=true
        if(!plan(hub,false)){web.target=-1;web.status='rest';returning=false}
      }
    }
    let travelled=0
    if(web.status==='tracking'){
      let budget=dt*(returning ? .71 : 1.30)
      while(budget>0){
        if(next<0){
          if(!path.length){
            web.status=returning?'rest':'feeding'
            if(returning)web.target=-1
            linger=4.8;break
          }
          next=path.shift()
          spider.edge=neighbours[spider.node].find(n=>n.node===next&&alive[n.edge])?.edge??-1
          if(spider.edge<0){next=-1;path=[];web.status='rest';web.target=-1;break}
        }
        const segment=Math.max(.001,distance(positions,spider.node,next))
        const used=Math.min(budget,segment*(1-traverse))
        traverse+=used/segment;budget-=used;travelled+=used
        const a=3*spider.node,b=3*next
        const heading=Math.atan2(positions[b]-positions[a],positions[b+1]-positions[a+1])
        const angle=heading-spider.heading
        spider.heading+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*14)
        if(traverse<.99999)break
        spider.node=next;next=-1;spider.edge=-1;traverse=0
      }
    }
    const a=3*spider.node,b=next>=0?3*next:a
    spider.x=positions[a]+(positions[b]-positions[a])*traverse
    spider.y=positions[a+1]+(positions[b+1]-positions[a+1])*traverse
    spider.z=positions[a+2]+(positions[b+2]-positions[a+2])*traverse
    spider.speed=travelled/dt;spider.walk+=travelled
    spider.alert=Math.max(0,spider.alert-dt*(web.status==='rest' ? .7 : .14))
  }
  function update(dt,wind=.25){
    if(!Number.isFinite(dt)||dt<=0)return
    accumulator+=Math.min(dt,.12)
    const breeze=Number.isFinite(wind)?clamp(wind,0,1):0
    while(accumulator+1e-9>=STEP){step(STEP,breeze);accumulator-=STEP}
  }
  function mend(){
    positions.set(restPositions);prev.set(restPositions);alive.fill(1)
    hold=null;clock=0;accumulator=0;plucks=0;path=[];next=-1;traverse=0;returning=false
    web.status='rest';web.target=-1;web.broken=0;web.held=false;web.energy=0;web.impulse=null;web.lastBreak=null
    Object.assign(spider,{x:positions[hub*3],y:positions[hub*3+1],z:positions[hub*3+2],heading:.42,speed:0,walk:0,alert:0,node:hub,edge:-1})
  }
  mend()
  return web
}
