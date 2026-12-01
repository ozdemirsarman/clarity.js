export const DURATION = 18
export const FPS = 24
export const MOODS = ['Natural', 'Suspense', 'Calm']
export const TRACKS = [
  {key:'step', name:'Steps', tint:'#dfb884'},
  {key:'rain', name:'Rain', tint:'#76b3b5'},
  {key:'door', name:'Door', tint:'#d68f79'},
]
export const SAMPLES = [
  {key:'stone', track:'step', name:'Wet stone', length:.32},
  {key:'boot', track:'step', name:'Heavy boot', length:.49},
  {key:'felt', track:'step', name:'Soft sole', length:.28},
  {key:'drizzle', track:'rain', name:'Drizzle', length:6},
  {key:'rainfall', track:'rain', name:'Under the eaves', length:6},
  {key:'storm', track:'rain', name:'Downpour', length:6},
  {key:'latch', track:'door', name:'Latch', length:.42},
  {key:'hinge', track:'door', name:'Rusty hinge', length:2.4},
  {key:'wood', track:'door', name:'Wooden door', length:1.6},
]
export const byKey = Object.fromEntries(SAMPLES.map(s=>[s.key,s]))
export const personalKey=key=>typeof key==='string'&&/^local-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)
export const CUE_LIMIT = 96
export const MARKS = [0,3,6,9,12,15,18]
export const SHOTS = ['Passage', 'Footsteps', 'Threshold']
export const clamp = (v,min,max)=>Math.min(max,Math.max(min,v))
export function frameTime(time){return clamp(Math.round((Number(time)||0)*FPS)/FPS,0,DURATION)}
export function clipTime(time){return Math.min(DURATION-1/FPS,frameTime(time))}
export function stamp(time){const f=Math.round(frameTime(time)*FPS);return String(Math.floor(f/FPS)).padStart(2,'0')+'·'+String(f%FPS).padStart(2,'0')}
export function makeScore(index) {
  const cues=[]
  const put=(sample,time,gain)=>cues.push({id:index+'-'+cues.length,sample,time:clipTime(time),gain})
  const steps=[6.4,7.2,8,8.8,9.6,10.4,11.2]
  if(index===1){
    ;[0,6,12].forEach((t,i)=>put('storm',t,i===2?.47:.81))
    ;[2.15,3.29,4.15,...steps].forEach((t,i)=>put('boot',t,i<3?.39:.78))
    put('latch',13.5,.92);put('hinge',14,.91)
  }else if(index===2){
    ;[0,6,12].forEach((t,i)=>put('drizzle',t,i===2?.23:.46))
    steps.forEach((t,i)=>put('felt',t,.47+i*.023))
    put('latch',13.5,.36);put('wood',14,.55)
  }else{
    ;[0,6,12].forEach((t,i)=>put('rainfall',t,i===2?.35:.60))
    steps.forEach((t,i)=>put('stone',t,.59+i*.032))
    put('latch',13.5,.78);put('wood',14,.72)
  }
  return cues
}
export function loadSession(store) {
  let raw
  try{raw=JSON.parse(store?.getItem('clarity-foley-v1')||'null')}catch{}
  return {mood: Number.isInteger(raw?.mood)?clamp(raw.mood,0,2):0,
    scores:MOODS.map((_,i)=>{
      const cues=raw?.scores?.[i]
      if(!Array.isArray(cues))return makeScore(i)
      const ids=new Set()
      return cues.slice(0,CUE_LIMIT).filter(c=>{
        if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||(!Object.hasOwn(byKey,c.sample)&&!personalKey(c.sample))||!Number.isFinite(c.time)||!Number.isFinite(c.gain))return false
        ids.add(c.id);return true
      }).map(c=>({id:c.id,sample:c.sample,time:clipTime(c.time),gain:clamp(c.gain,0,1)}))
    })}
}
export function saveSession(store,mood,scores){try{store?.setItem('clarity-foley-v1',JSON.stringify({mood,scores}));return true}catch{return false}}
