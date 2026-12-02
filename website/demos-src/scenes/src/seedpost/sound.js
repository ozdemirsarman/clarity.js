import {audio, renderSound} from '@clarity-js/audio'

const sampleRate=24000, busName='Dandelion Post'
const sounds=new Map()
function voice(name,layers,options){
  if(!sounds.has(name)){
    const samples=renderSound({layers},sampleRate)
    if(options.loop){
      const n=Math.min(3600,Math.floor(samples.length*.14)),length=samples.length-n
      const loop=samples.slice(0,length)
      for(let i=0;i<n;i++){const a=i/n*Math.PI/2;loop[i]=samples[length+i]*Math.cos(a)+samples[i]*Math.sin(a)}
      sounds.set(name,audio.sound(loop,{name,bus:busName,sampleRate}))
    }else sounds.set(name,audio.sound(samples,{name,bus:busName,sampleRate}))
  }
  return sounds.get(name).play(options)
}
const air=[{wave:'noise',seed:5271,time:4.6,filter:840,highpass:72,attack:.002,release:.002,volume:.45},
  {wave:'noise',seed:6801,time:4.6,filter:2800,highpass:1050,attack:.002,release:.002,volume:.075}]
const chime=f=>[1,2.01,2.73,4.17].map((h,i)=>({wave:'sine',freq:f*h,time:1.7/(1+i*.44),
  attack:i===0?.012:.003,release:1.6/(1+i*.44),volume:[.50,.19,.105,.052][i]}))
function letterChord(f){
  return [1,1.25,1.5].flatMap((h,i)=>chime(f*h).map(n=>({...n,at:i*.15,volume:n.volume*.62})))
}
export function createSound(){
  const bus=audio.bus(busName),tones=new Set()
  let bed,previous,request,latest,closed=false
  function stop(){
    bed?.stop(.13);bed=null
    for(const v of tones)v.stop(.12)
    tones.clear()
  }
  function strike(name,layers,pan=0){
    const v=voice(name,layers,{volume:.60,pan})
    tones.add(v);v.ended.then(()=>tones.delete(v))
  }
  function update(s,quiet){
    latest=[s,quiet];if(closed)return
    const silent=quiet||s.paused
    if(bus.muted!==silent)bus.muted=silent
    if(silent||audio.state!=='running'){
      if(bed)stop()
      if(!silent&&navigator.userActivation?.hasBeenActive&&audio.state==='waiting')wake()
    }else{
      if(!bed)bed=voice('Silk in the wind',air,{loop:true,volume:.08,fadeIn:.25})
      const vol=.14+.19*s.wind+.26*s.gust
      if(Math.abs(bed.volume-vol)>.002)bed.volume=vol
      const pan=s.lean*.55+.14*Math.sin(s.time*.25);if(Math.abs(bed.pan-pan)>.012)bed.pan=pan
      if(previous&&s.phase==='sailing'&&previous.phase!=='sailing')strike('Unmoor',letterChord(246.94),-.14)
      if(previous&&s.stamps>previous.stamps)strike('Wind bell '+s.lastBell,chime([523.25,659.26,783.99][s.lastBell]),s.drift*.65)
      if(previous&&s.phase==='arrived'&&previous.phase==='sailing')strike('Quayside '+s.to,letterChord([329.63,392,440][s.to]))
    }
    previous=s
  }
  function wake(){
    if(!request&&!closed)request=audio.unlock().then(()=>{if(latest&&!closed)update(...latest)}).finally(()=>{request=null})
    return request
  }
  return {wake,update,dispose(){closed=true;stop()}}
}
