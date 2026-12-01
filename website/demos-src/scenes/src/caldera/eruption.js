const turn = 2 * Math.PI
const unit = x => Math.min(1,Math.max(0,x))

export const climates = [
  {name:'Garden',heat:.64,rain:.28},
  {name:'Monsoon',heat:.33,rain:.95},
  {name:'Red ember',heat:.97,rain:.07}
]
export function initialGarden(){
  return {time:0,phase:0,heat:climates[0].heat,rain:climates[0].rain,eruption:0,pulseAge:-1,
    orbit:0,tilt:0,zoom:.46,season:0,rotating:true,paused:false}
}
export function advanceGarden(s,dt){
  if(s.paused||dt<=0||!Number.isFinite(dt))return s
  const step=Math.min(dt,.1)
  let age=s.pulseAge<0?-1:s.pulseAge+step
  if(age>=8)age=-1
  const surge=age<0?0:Math.min(1,.12+age*2.2)*Math.exp(-Math.max(0,age-1.7)*.61)
  return {...s,time:s.time+step,pulseAge:age,eruption:surge,
    phase:(s.phase+step*(.17+.24*s.heat+.55*surge)*(1-.33*s.rain))%turn,
    orbit:s.rotating?(s.orbit+step*.054)%turn:s.orbit}
}
export function gardenAction(s,id,value){
  if(id==='climate'&&Number.isInteger(value)&&climates[value]){
    const c=climates[value];return {...s,season:value,heat:c.heat,rain:c.rain}
  }
  if(id==='erupt')return {...s,paused:false,pulseAge:0,eruption:.12}
  if(id==='rotate')return {...s,rotating:!s.rotating}
  if(id==='pause')return {...s,paused:!s.paused}
  if(id==='resetView')return {...s,zoom:.46,orbit:0,tilt:0,rotating:true}
  if(!Number.isFinite(value))return s
  if(id==='tilt')return {...s,tilt:Math.max(-1,Math.min(1,value))}
  if(id==='orbit')return {...s,orbit:((value%turn)+turn)%turn,rotating:false}
  if(['heat','rain','zoom'].includes(id))return {...s,[id]:unit(value)}
  return s
}
