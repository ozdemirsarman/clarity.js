import {audio,renderSound} from '@clarity-js/audio'

export function reefAudio(){
 const rate=22050,buffers=new Map(),beds=new Map(),shots=new Set()
 let enabled=false,closed=false,last=-1
 function sound(id,layers,loop=false){
  if(buffers.has(id))return buffers.get(id)
  let data=renderSound({layers},rate)
  if(loop){const n=1800,end=data.length-n,tail=data.subarray(end);data=data.slice(0,end)
   for(let i=0;i<n;i++){const mix=i/n;data[i]=mix*data[i]+(1-mix)*tail[i]}}
  const result=audio.sound(data,{name:'Coral Passage / '+id,sampleRate:rate})
  buffers.set(id,result);return result
 }
 function stop(){for(const v of beds.values())v.stop(.16);beds.clear();for(const v of shots)v.stop(.08);shots.clear()}
 function play(t,quiet){
  if(closed||!enabled||quiet||document.hidden){if(beds.size||shots.size)stop();return}
  if(audio.state!=='running')return
  const bedsInfo=[
   ['surface',[{wave:'noise',time:4.7,seed:509,highpass:60,filter:910,volume:.54},{wave:'sine',freq:54,time:4.7,volume:.045}],.21+.025*Math.sin(t*.5)],
   ['current',[{wave:'noise',time:4.1,seed:1994,filter:260,volume:.59},{wave:'triangle',freq:71,time:4.1,filter:240,volume:.028}],.22+.035*Math.sin(t*.25+.4)]
  ]
  for(const [id,layers,volume] of bedsInfo){if(!beds.has(id))beds.set(id,sound(id,layers,true).play({loop:true,volume:0,fadeIn:.9}));beds.get(id).volume=volume}
  const step=Math.floor(t/.47)
  if(step!==last){last=step;const seed=(Math.imul(step+17,16807)>>>0)%97
   if(seed<51){const v=sound('reef crackle '+seed%3,[{wave:'noise',time:.014,seed:90+seed%3,filter:3800,volume:.60,attack:.001,release:.013},{wave:'sine',freq:[1290+seed%3*170,360],at:.002,time:.030,release:.026,volume:.17}]).play({volume:.17+seed*.0016,pan:Math.sin(step*3.21)*.8});shots.add(v);v.ended.then(()=>shots.delete(v))}}
 }
 return {async enable(v){enabled=v;if(!v){stop();return}try{await audio.unlock()}catch{}},play,dispose(){closed=true;stop();buffers.clear()}}
}
