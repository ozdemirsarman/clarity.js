import {audio,renderSound} from '@clarity-js/audio'
const busName='Midnight Replay',sampleRate=24000,assets=new Map()
function instrument(name,layers,loop=false){
 if(!assets.has(name)){
  let samples=renderSound({layers},sampleRate)
  if(loop){
   const overlap=1800,length=samples.length-overlap,out=samples.slice(0,length)
   for(let i=0;i<overlap;i++){const a=i/overlap*Math.PI*.5;out[i]=samples[length+i]*Math.cos(a)+samples[i]*Math.sin(a)}
   samples=out
  }
  assets.set(name,audio.sound(samples,{name,bus:busName,sampleRate}))
 }
 return assets.get(name)
}
const rain=[{wave:'noise',time:4.25,seed:317,filter:3550,highpass:180,volume:.33},{wave:'noise',time:4.25,seed:1871,filter:8900,highpass:3200,volume:.15}]
const snow=[{wave:'noise',time:4.5,seed:771,filter:490,highpass:75,volume:.40},{wave:'noise',time:4.5,seed:7717,filter:960,highpass:520,volume:.065}]
const street=[{wave:'sine',freq:58,time:4.2,volume:.21},{wave:'triangle',freq:119,time:4.2,filter:300,volume:.075},{wave:'noise',filter:1140,highpass:330,time:4.2,seed:514,volume:.13}]
const rumble=[{wave:'noise',seed:1981,filter:[1200,160],highpass:29,time:2.85,attack:.027,release:2.67,volume:.61},{wave:'triangle',freq:[105,36],time:2.0,attack:.06,release:1.92,volume:.29},{wave:'noise',seed:928,at:.38,filter:[570,76],time:2.7,attack:.105,release:2.55,volume:.38}]
const pellet=[{wave:'noise',seed:804,filter:4820,highpass:1410,time:.073,attack:.002,release:.068,volume:.48},{wave:'sine',freq:[1420,810],time:.039,release:.031,volume:.17}]
const coin=[{wave:'sine',freq:1650,time:.12,attack:.004,release:.11,volume:.33},{wave:'triangle',at:.083,freq:2218,time:.22,attack:.004,release:.2,volume:.27}]
function tone(freq){return [{wave:'triangle',freq,time:.14,attack:.004,release:.12,volume:.36},{wave:'square',freq:freq*.5,time:.10,filter:1300,attack:.012,release:.08,volume:.08}]}
export function createSound(){
 const bus=audio.bus(busName),voices=new Set(),beds=new Map()
 let last,latest,unlocking,closed=false
 function stop(){for(const v of beds.values())v.stop(.16);beds.clear();for(const v of voices)v.stop(.1);voices.clear()}
 function bed(name,layers,volume,pan=0){
  if(!beds.has(name))beds.set(name,instrument(name,layers,true).play({volume,loop:true,pan,fadeIn:.18}))
  const v=beds.get(name);if(Math.abs(v.volume-volume)>.003)v.volume=volume
 }
 function hit(name,layers,volume,pan=0,rate=1){
  const v=instrument(name,layers).play({volume,pan,rate});voices.add(v);v.ended.then(()=>voices.delete(v))
 }
 function update(s,mute){
  if(closed)return
  latest=[s,mute];const silent=mute||s.paused
  if(bus.muted!==silent)bus.muted=silent
  if(silent||audio.state!=='running'){
   if(beds.size)stop()
   if(!silent&&navigator.userActivation?.hasBeenActive&&audio.state==='waiting')wake()
  }else{
   const cab=s.view==='cabinet',outside=cab?.43:1
   bed('Water in the gutter',rain,outside*(.018+.61*s.rain+.22*s.sleet),-.27)
   bed('The empty road',snow,outside*(.035+.31*s.snow+.15*s.storm+.10*Math.abs(s.wind)),.27)
   bed('The cabinet transformer',street,(cab?.20:.07)*(.60+.4*s.neon))
   if(last){
    if(s.thunder!==last.thunder)hit('Thunder from the east',rumble,.94,.34)
    const tick=Math.floor(s.time*8)
    if(tick!==Math.floor(last.time*8)&&s.sleet>.02&&Math.sin(tick*2.21)>.15)hit('Pellets on the bonnet',pellet,s.sleet*(.14+.09*Math.cos(tick*4.1)),Math.sin(tick*5.1)*.76,.89+.23*Math.cos(tick*1.13))
    if(last.game!=='running'&&s.game==='running')hit('Coin return',coin,.54)
    const beat=Math.floor(s.time*(s.game==='running'?3.5:1.75))
    if(beat!==Math.floor(last.time*(s.game==='running'?3.5:1.75))){
     const f=[196,247,294,370,330,247,220,196][beat%8]
     hit('Night Run '+f,tone(f),cab?.29:.040,.20)
    }
    if(s.gate!==last.gate&&s.gate>0){const f=s.result>0?784:104;hit('Checkpoint '+f,tone(f),.56)}
   }
  }
  last=s
 }
 function wake(){if(!closed&&!unlocking)unlocking=audio.unlock().then(()=>{if(latest&&!closed)update(...latest)}).finally(()=>{unlocking=null});return unlocking}
 return {update,wake,dispose(){closed=true;stop()}}
}
