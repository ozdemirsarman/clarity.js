import {audio,renderSound} from '@clarity-js/audio'
import {rpm} from './race.js'
export function makeAudio(){
 let allowed=false,closed=false,motor,wind,lastGear=1,lastCue='',clips=new Map(),voices=new Set()
 function clip(name,layers,loop=false){
  if(!clips.has(name)){
   const rate=22050;let samples=renderSound({layers},rate)
   if(loop){const edge=800,end=samples.length-edge,data=samples.slice(0,end);for(let i=0;i<edge;i++)data[i]=(samples[end+i]*(edge-i)+data[i]*i)/edge;samples=data}
   clips.set(name,audio.sound(samples,{name,sampleRate:rate}))
  }
  return clips.get(name)
 }
 function stop(){motor?.stop(.08);wind?.stop(.12);motor=wind=null;for(const v of voices)v.stop(.07);voices.clear()}
 function hit(name,layers,v){const x=clip(name,layers).play({volume:v});voices.add(x);x.ended.then(()=>voices.delete(x))}
 return {async toggle(v){allowed=v;if(v){try{await audio.unlock()}catch{}}else stop()},
  update(s,paused){if(!allowed||closed||document.hidden||paused){if(motor)stop();return}if(audio.state!=='running')return
   if(!motor)motor=clip('Coupe engine',[
    {wave:'saw',freq:42,time:2,filter:430,volume:.19},{wave:'triangle',freq:63,time:2,volume:.38},
    {wave:'sine',freq:84,time:2,volume:.39},{wave:'saw',freq:126,time:2,filter:580,volume:.075},
    {wave:'noise',seed:58,filter:430,time:2,volume:.12}],true).play({loop:true,volume:0})
   if(!wind)wind=clip('Rain on wet tarmac',[{wave:'noise',seed:25,filter:3000,highpass:490,time:2.8,volume:.29}],true).play({loop:true,volume:0})
   const rev=s.phase==='finish'?.28:rpm(s);motor.rate=.67+2.8*rev;motor.volume=.25+.28*rev;wind.volume=.09+s.speed*.0011
   if(lastGear!==s.gear&&s.phase==='run')hit('Transmission',[{wave:'noise',seed:8,filter:1300,time:.12,attack:.004,release:.09,volume:.45},{wave:'sine',freq:[170,51],time:.14,release:.12,volume:.62}],.38)
   const cue=s.phase==='countdown'?String(Math.ceil(s.countdown)):s.phase
   if(cue!==lastCue&&(s.phase==='countdown'||s.phase==='run')){const f=s.phase==='run'?880:440;hit('Timing lamp '+f,[{wave:'sine',freq:f,time:.12,release:.08,volume:.4}],.35)}
   lastGear=s.gear;lastCue=cue
  },dispose(){closed=true;stop();clips.clear()}}
}
