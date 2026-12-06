export const tones = [
  {name:'Reed',tr:'Kamış',pitch:'D',hz:293.665,color:'#94ead1'},
  {name:'Glass',tr:'Cam',pitch:'A',hz:440,color:'#96c6ff'},
  {name:'Ember',tr:'Köz',pitch:'E',hz:659.255,color:'#ffc88e'}
]
export const encounterLength = 13
const clamp = v => Math.max(0,Math.min(1,v))
const ease = v => { const k=clamp(v);return k*k*(3-2*k) }
export function initialTide(){
  return {mask:0,chimes:[-100,-100,-100],rings:[],started:-100,encounters:0,last:-100}
}
export function strike(s,n,t,point){
  if(!Number.isInteger(n)||n<0||n>=tones.length||t-s.last<.105)return s
  const mask=s.mask|(1<<n),times=[...s.chimes]
  times[n]=t
  const reached=mask===7&&s.mask!==7
  const rings=[...s.rings.filter(r=>t-r.time<8),{time:t,note:n,x:point.x,z:point.z}].slice(-10)
  return {...s,mask,chimes:times,rings,last:t,started:reached?t:s.started,encounters:s.encounters+Number(reached)}
}
export function evolve(s,t){
  return s.mask===7&&t-s.started>=encounterLength?{...s,mask:0,started:-100}:s
}
export function pulse(s,t){
  const stage=Number(!!(s.mask&1))+Number(!!(s.mask&2))+Number(!!(s.mask&4))
  const arrival=s.mask===7?Math.max(0,t-s.started):-1
  const breach=arrival<0?0:ease(arrival/2.1)*(1-ease((arrival-7.0)/3.2))
  const resonance=s.chimes.reduce((v,c)=>v+Math.exp(-Math.max(0,t-c)*.76),0)
  const fade=arrival<0?1:1-ease((arrival-9)/4)
  return {stage,arrival,breach,signal:clamp((stage*.16+resonance*.20)*fade)}
}
