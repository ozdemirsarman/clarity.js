import {audio,renderSound} from '@clarity-js/audio'
const sampleRate=24000,busName='Lantern Harbour',samples=new Map()
function sound(name,layers,loop){
 if(!samples.has(name)){
  let wave=renderSound({layers},sampleRate)
  if(loop){
   const n=1600,len=wave.length-n,mix=wave.slice(0,len)
   for(let i=0;i<n;i++)mix[i]=wave[len+i]*Math.cos(i/n*Math.PI/2)+wave[i]*Math.sin(i/n*Math.PI/2)
   wave=mix
  }
  samples.set(name,audio.sound(wave,{name,bus:busName,sampleRate}))
 }
 return samples.get(name)
}
const surf=[{wave:'noise',time:4.5,seed:713,highpass:80,filter:1700,volume:.48},{wave:'noise',time:4.5,seed:917,highpass:1700,filter:5100,volume:.09}]
const motor=[{wave:'triangle',freq:42,time:2.5,volume:.4},{wave:'sine',freq:84,time:2.5,volume:.25},{wave:'sawtooth',freq:21,time:2.5,filter:330,volume:.2}]
const whistle=[{wave:'triangle',freq:[303,333],attack:.16,time:.91,release:.22,volume:.45},{wave:'sine',freq:[454,499],attack:.19,time:.99,release:.26,volume:.2},{wave:'noise',time:.66,attack:.14,filter:1800,highpass:720,volume:.09}]
const bell=[1,2.68,4.13].map((n,i)=>({wave:'sine',freq:637*n,time:1.38-i*.22,attack:.005,release:1.20-i*.22,volume:.42/(i+1)}))
export function createSound(){
 const bus=audio.bus(busName),ones=new Set()
 let wash,engine,last,latest,unlocking,closed=false
 function halt(){wash?.stop(.12);engine?.stop(.12);wash=null;engine=null;for(const voice of ones)voice.stop(.1);ones.clear()}
 function ring(name,layers){const v=sound(name,layers,false).play({volume:.6});ones.add(v);v.ended.then(()=>ones.delete(v))}
 function update(s,mute){
  if(closed)return
  latest=[s,mute];const silent=mute||s.paused
  if(bus.muted!==silent)bus.muted=silent
  if(silent||audio.state!=='running'){
   if(wash)halt()
   if(!silent&&navigator.userActivation?.hasBeenActive&&audio.state==='waiting')wake()
  }else{
   if(!wash){wash=sound('Water against the pier',surf,true).play({loop:true,volume:.13});engine=sound('Harbour diesel',motor,true).play({loop:true,volume:.05})}
   wash.volume=.13+.18*s.weather+.045*Math.sin(s.time*.8)
   engine.volume=.065+Math.abs(s.speed)*.076;engine.rate=.84+Math.abs(s.speed)*.19
   if(last&&s.horn>last.horn+.04)ring('Brass steam whistle',whistle)
   if(last&&last.phase!==s.phase&&s.phase==='landed')ring('Landing bell',bell)
  }
  last=s
 }
 function wake(){if(!closed&&!unlocking)unlocking=audio.unlock().then(()=>{if(latest&&!closed)update(...latest)}).finally(()=>{unlocking=null});return unlocking}
 return {update,wake,dispose(){closed=true;halt()}}
}
