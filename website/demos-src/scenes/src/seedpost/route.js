export const stations = [
  {name:'Walnut Quay', x:0, y:.35, z:0, initials:'WQ', letter:'A pressed fern for the keeper of the bell garden.'},
  {name:'Bellflower Reach', x:-17, y:1.1, z:-12, initials:'BR', letter:'A map of the night wind for the lighthouse keeper.'},
  {name:'Thistle Light', x:3, y:3, z:-30, initials:'TL', letter:'A note for home, folded around a thistle seed.'},
]
export const bellTimes = [.27,.53,.77]
const paths = [[-.86,.07,.82],[.75,-.83,.03],[.08,.80,-.84]]
const durations = [20,23,24]
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x))
const mix = (a,b,t) => a+(b-a)*t
const smooth = t => t*t*(3-2*t)

export function readBook(value) {
  const marks=stations.map((_,i)=>{
    const n=value?.marks?.[i]
    return Number.isInteger(n)&&n>=0&&n<=3?n:-1
  })
  const dock=Number.isInteger(value?.dock)&&stations[value.dock]?value.dock:0
  return {dock,marks}
}
export function openRoute(book) {
  const {dock,marks}=readBook(book), {x,y,z}=stations[dock]
  return {x,y,z, from:dock, to:(dock+1)%3, time:0, phase:'moored', paused:false,
    progress:0, wind:.48, sun:.38, gust:0, lift:0, trim:0, drift:0, lean:0, stamps:0,
    bells:[0,0,0], marks, zoom:.5, orbit:0, view:'deck', lastBell:-1}
}
export function currentPoint(from,t,drift=0) {
  const a=stations[from], b=stations[(from+1)%3], u=1-t
  // All piers project west. Curved departure and approach legs keep the
  // basket on the open-water side of both berths, even on the return leg.
  const curve=(a,c,d,b)=>u*u*u*a+3*u*u*t*c+3*u*t*t*d+t*t*t*b
  const x=curve(a.x,a.x-6.8,b.x-8,b.x)
  const z=curve(a.z,a.z+1,b.z+2,b.z)
  const dx=3*u*u*(-6.8)+6*t*u*(b.x-8-(a.x-6.8))+3*t*t*8
  const dz=3*u*u+6*t*u*(b.z+2-(a.z+1))-6*t*t
  const n=Math.hypot(dx,dz)||1
  const sweep=3.05*drift*Math.min(1,Math.sin(Math.PI*t)*2.75)
  return {x:x-dz/n*sweep,y:mix(a.y,b.y,smooth(t))+Math.sin(Math.PI*t)*3.25,z:z+dx/n*sweep}
}
export function bellLane(from,id){return paths[from][id]}
export function bellPoint(from,id){return currentPoint(from,bellTimes[id],bellLane(from,id))}
export function nextBell(s){return s.bells.indexOf(0)}
export function bearingName(n){return n<-.35?'Port':n>.35?'Starboard':'Centre'}

export function command(s,id,v) {
  if(id==='dispatch'&&s.phase!=='sailing'){
    const from=s.phase==='arrived'?s.to:s.from
    return {...s,...currentPoint(from,0),from,to:(from+1)%3,phase:'sailing',paused:false,
      progress:0,stamps:0,bells:[0,0,0],lastBell:-1,trim:0,drift:0,lean:0,gust:.28,lift:0}
  }
  if(id==='gust'&&s.phase==='sailing'&&!s.paused)return {...s,gust:1}
  if(id==='pause')return {...s,paused:typeof v==='boolean'?v:!s.paused}
  if(id==='view'&&['deck','canopy','courier','wide'].includes(v))return {...s,view:v}
  if(!Number.isFinite(v))return s
  if(id==='trim'&&s.phase==='sailing')return {...s,trim:clamp(v,-1,1)}
  if(id==='orbit')return {...s,orbit:Math.atan2(Math.sin(v),Math.cos(v))}
  if(['wind','sun','zoom'].includes(id))return {...s,[id]:clamp(v,0,1)}
  return s
}
export function advance(s,dt) {
  if(s.paused||!Number.isFinite(dt)||dt<=0)return s
  const step=Math.min(dt,.125), time=s.time+step
  if(s.phase!=='sailing'){
    const dock=stations[s.phase==='arrived'?s.to:s.from]
    return {...s,time,x:dock.x,y:dock.y+.024*Math.sin(time*1.7),z:dock.z,
      lean:s.lean*Math.exp(-2.8*step),lift:s.lift*Math.exp(-3.5*step)}
  }
  const gust=s.gust*Math.exp(-step*.95), speed=(.72+.83*s.wind+.94*gust)/durations[s.from]
  const progress=Math.min(1,s.progress+step*speed)
  const drift=mix(s.drift,s.trim,1-Math.exp(-step*2.6))
  const p=currentPoint(s.from,progress,drift), wave=Math.sin(Math.PI*progress)
  const lift=(.33+gust*.6)*wave
  p.y+=wave*(.07*Math.sin(time*1.6)+gust*.27)
  const lean=mix(s.lean,(s.trim-drift)*.86+drift*.28+.083*Math.sin(1.8*time)*wave,1-Math.exp(-3.4*step))
  let bells=s.bells, stamps=s.stamps, lastBell=s.lastBell
  for(let i=0;i<bellTimes.length;i++){
    if(!bells[i]&&s.progress<bellTimes[i]&&progress>=bellTimes[i]){
      const atBell=mix(s.drift,drift,(bellTimes[i]-s.progress)/(progress-s.progress))
      const hit=Math.abs(atBell-bellLane(s.from,i))*3.05<=1.10
      bells=bells.slice();bells[i]=hit?1:-1
      if(hit){stamps++;lastBell=i}
    }
  }
  const n={...s,...p,time,progress,drift,gust,lift,lean,bells,stamps,lastBell}
  if(progress===1){
    const marks=s.marks.slice();marks[s.to]=Math.max(marks[s.to],stamps)
    const {x,y,z}=stations[s.to]
    return {...n,x,y,z,phase:'arrived',gust:0,marks}
  }
  return n
}
