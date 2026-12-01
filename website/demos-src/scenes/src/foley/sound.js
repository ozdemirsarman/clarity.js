import { audio, renderSound } from '@clarity-js/audio'
import { SAMPLES, byKey, DURATION } from './rules.js'
import { readRecording } from './files.js'

const rate = 22050
const bank=new Map()
function raindrops(key) {
  const heavy=key==='storm', light=key==='drizzle'
  const layers=[
    {wave:'noise',seed:heavy?112:183,time:6,attack:.045,release:.09,volume:light?.095:heavy?.40:.22,highpass:light?3600:700,filter:light?6750:5100},
    {wave:'noise',seed:77,freq:heavy?145:240,time:6,attack:.12,release:.14,volume:light?.024:heavy?.19:.075,filter:heavy?310:565}
  ]
  let seed=light?963:heavy?691:356
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const drops=light?42:heavy?155:95
  for(let i=0;i<drops;i++){
    const at=random()*5.91, pitch=900+random()*2500, strength=.04+random()*(heavy?.12:.16)
    layers.push({wave:'sine',freq:[pitch,pitch*1.55],at,time:.018+random()*.035,attack:.001,release:.045,volume:strength})
    if(i%3===0)layers.push({wave:'noise',seed:i+2,at,time:.019,attack:.001,release:.018,volume:strength,filter:4200})
  }
  return {time:6,layers}
}
function foot(key) {
  const strength=key==='boot'?1.2:key==='felt'?.57:.91, length=byKey[key].length
  return {time:length,layers:[
    {wave:'sine',freq:[key==='boot'?120:170,44],time:length*.70,attack:.005,release:length*.63,volume:.64*strength},
    {wave:'noise',seed:23,time:.10,highpass:key==='felt'?140:640,filter:key==='felt'?950:4100,attack:.003,release:.09,volume:.56*strength},
    {wave:'noise',seed:83,at:.074,time:length-.081,filter:[key==='stone'?5000:2200,620],highpass:310,attack:.018,release:length*.46,volume:(key==='stone'?.52:.35)*strength},
    {wave:'sine',freq:[345,80],at:.073,time:.067,release:.06,volume:.18*strength}
  ]}
}
function door(key){
  if(key==='latch')return {time:.42,layers:[
    {wave:'noise',seed:64,filter:4800,time:.052,attack:.001,release:.049,volume:.8},
    {freq:[2700,1660],time:.08,attack:.001,release:.078,volume:.40},
    {freq:[1050,290],at:.119,time:.15,attack:.002,release:.145,volume:.48},
    {wave:'noise',seed:14,at:.12,time:.10,highpass:1400,filter:5500,release:.09,volume:.43}
  ]}
  if(key==='hinge')return {time:2.4,layers:[
    {wave:'saw',freq:[132,213],time:2.25,attack:.19,release:.46,filter:[480,1220],vibrato:[1.6,5.1],volume:.22},
    {wave:'triangle',freq:[279,696],at:.12,time:2.08,attack:.19,release:.47,vibrato:[.7,7.4],volume:.20},
    {wave:'noise',freq:[750,1200],seed:8,at:.25,time:1.65,attack:.18,release:.41,filter:1100,volume:.13},
    {wave:'noise',seed:3,at:2.22,time:.15,filter:[2100,120],release:.14,volume:.52}
  ]}
  return {time:1.6,layers:[
    {wave:'triangle',freq:[135,111],at:.06,time:1.08,attack:.12,release:.32,vibrato:[.5,8.2],volume:.18},
    {wave:'noise',seed:71,time:1.17,attack:.09,release:.34,filter:[1190,400],volume:.29},
    {freq:[97,43],at:1.19,time:.38,attack:.004,release:.36,volume:.74},
    {wave:'noise',seed:7,at:1.19,time:.16,filter:[2410,280],release:.155,volume:.54}
  ]}
}
export function samplesFor(key){
  if(!bank.has(key)){
    const track=byKey[key].track
    bank.set(key,renderSound(track==='rain'?raindrops(key):track==='step'?foot(key):door(key),rate))
  }
  return bank.get(key)
}
export function wavePath(data){
  const count=56,points=[]
  for(let i=0;i<count;i++){
    const start=Math.floor(i*data.length/count),end=Math.max(start+1,Math.floor((i+1)*data.length/count))
    let energy=0
    for(let j=start;j<end;j++){const v=data[j];energy+=v*v}
    points.push(Math.sqrt(energy/(end-start)))
  }
  const max=Math.max(.001,...points)
  return points.map((p,i)=>{const y=1+7*p/max;return 'M'+(2*i+1)+' '+(9-y).toFixed(1)+'v'+(2*y).toFixed(1)}).join(' ')
}
export const waveform=key=>wavePath(samplesFor(key))
export const waveforms=Object.fromEntries(SAMPLES.map(s=>[s.key,waveform(s.key)]))

// Voices pick up at the sample covered by the playhead even when playback starts inside rain or a door.
export function createFoleyAudio(system=audio,onReadError=()=>{}){
  const bus=system.bus('foley-room'), sounds=new Map(), active=new Map()
  let preview=null, unlocking=null, disposed=false, auditionGeneration=0
  const personal=new Map(),opening=new Map(),failed=new Set()
  function register(meta){personal.set(meta.key,meta)}
  function bind(key,data,sampleRate){
    if(!disposed)sounds.set(key,system.sound(data,{name:'foley-'+key,bus:bus.name,sampleRate,gap:0,voices:96}))
    return sounds.get(key)
  }
  function soundFor(key){
    if(sounds.has(key))return sounds.get(key)
    if(Object.hasOwn(byKey,key))return bind(key,samplesFor(key),rate)
    const file=personal.get(key)
    if(file&&!failed.has(key)&&!opening.has(key)){
      opening.set(key,readRecording(key).then(data=>bind(key,data,file.sampleRate)).catch(()=>{
        failed.add(key);if(!disposed)onReadError()
      }).finally(()=>opening.delete(key)))
    }
    return null
  }
  function clear(){for(const v of active.values())v.stop(.012);active.clear()}
  function silence(){auditionGeneration++;preview?.stop(.025);preview=null;clear()}
  function unlock(){
    if(system.state==='running')return Promise.resolve()
    if(!unlocking)unlocking=system.unlock().finally(()=>{unlocking=null})
    return unlocking
  }
  function sync(cues,t,playing,muted){
    bus.muted=muted
    if(!playing||muted||disposed||t>=DURATION){clear();return}
    if(system.state!=='running')return
    const live=new Set()
    for(const cue of cues){
      const offset=t-cue.time
      const duration=(byKey[cue.sample]||personal.get(cue.sample))?.length
      if(!duration||offset<0||offset>=duration||cue.gain===0)continue
      live.add(cue.id)
      if(!active.has(cue.id)){
        const clip=soundFor(cue.sample)
        if(clip)active.set(cue.id,clip.play({offset,volume:cue.gain,fadeIn:offset>.045?.012:0}))
      }
    }
    for(const [id,v] of active)if(!live.has(id)){v.stop(.014);active.delete(id)}
  }
  async function audition(key,gain=.8){
    silence()
    const generation=auditionGeneration
    await unlock()
    if(disposed||generation!==auditionGeneration||bus.muted)return
    failed.delete(key)
    const clip=soundFor(key)||await opening.get(key)
    if(clip&&!disposed&&generation===auditionGeneration&&!bus.muted)preview=clip.play({volume:gain,fadeIn:.004})
  }
  async function decode(file){
    await unlock()
    if(!system.context)throw new Error('The audio device could not open.')
    return system.context.decodeAudioData(await file.arrayBuffer())
  }
  return {sync,silence,unlock,audition,decode,register,warm:soundFor,forget(key){personal.delete(key);sounds.delete(key);failed.delete(key)},setMuted(v){bus.muted=v;if(v)silence()},dispose(){disposed=true;silence()}}
}
