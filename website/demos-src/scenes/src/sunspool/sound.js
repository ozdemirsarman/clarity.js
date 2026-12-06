import {audio,renderSound} from '@clarity-js/audio'
export function relaySound(){
 const bank=new Map(),tails=new Set(),beds=[]
 let enabled=false,dead=false,lastEvent=-1,lastStep=-1,lastPhrase=-1,lastTime=-1
 function sound(key,layers,loop=false){
  if(bank.has(key))return bank.get(key)
  const rate=22050;let samples=renderSound({layers},rate)
  if(loop){const n=1250,body=samples.slice(0,samples.length-n);for(let i=0;i<n;i++)body[i]=samples[body.length+i]*(1-i/n)+body[i]*i/n;samples=body}
  const s=audio.sound(samples,{name:'Sunspool / '+key,sampleRate:rate});bank.set(key,s);return s
 }
 function hush(){for(const b of beds.splice(0))b.stop(.08);for(const b of tails)b.stop(.075);tails.clear()}
 function pluck(key,tones,gain,pan=0){
  const layers=tones.flatMap(([f,delay])=>[
   {wave:'triangle',freq:[f*1.009,f],filter:1740,at:delay,time:.65,attack:.007,release:.59,volume:.38},
   {wave:'sine',freq:f*2.004,at:delay,time:.28,release:.265,volume:.19}])
  hit(key,layers,gain,pan)
 }
 function hit(key,layers,volume,pan=0){
  const voice=sound(key,layers).play({volume,pan});tails.add(voice);voice.ended.then(()=>tails.delete(voice))
 }
 function update(r,paused){
  if(dead||!enabled||paused||document.hidden){if(beds.length||tails.size)hush();return}
  if(audio.state!=='running')return
  if(!beds.length){
   beds.push(sound('wind across the tiles',[{wave:'noise',seed:51,time:4.8,highpass:100,filter:1200,volume:.37},{wave:'noise',seed:19,time:4.8,highpass:340,filter:3000,volume:.075}],true).play({loop:true,volume:.25,pan:-.12,fadeIn:.33}))
   beds.push(sound('sympathetic strings',[{wave:'sine',freq:73.42,time:5.2,volume:.17},{wave:'triangle',freq:110.0,time:5.2,filter:276,volume:.062}],true).play({loop:true,volume:.25,pan:.18,fadeIn:.28}))
  }
  if(r.time<lastTime){lastEvent=-1;lastPhrase=-1;lastStep=-1}
  lastTime=r.time
  const foot=Math.floor(r.x/.845)
  if(r.phase==='run'&&lastStep!==foot){
   lastStep=foot;const i=Math.abs(foot%4)
   hit('sandstone '+i,[{wave:'noise',seed:39+i,filter:1160+90*i,highpass:82,time:.08,release:.077,volume:.50},{wave:'sine',freq:[144+i*6,78],time:.081,release:.078,volume:.32}],.32,(i%2-.5)*.22)
  }
  const beat=Math.floor(r.time/.57)
  if(beat!==lastPhrase){
   lastPhrase=beat;const f=[220,0,0,261.63,0,0,293.66,0,329.63,0,0,0,293.66,0,0,196][beat%16]
   if(f)pluck('travelling tune '+f,[[f,0]],.21,-.25)
  }
  if(r.event===lastEvent)return
  lastEvent=r.event
  if(r.lastEvent==='land'){
   const f=[0,293.66,369.99,440][r.lit]
   hit('brass mirror '+r.lit,[{wave:'sine',freq:[f*1.012,f],time:1.56,attack:.012,release:1.38,volume:.47},{wave:'sine',freq:f*2.72,time:.67,release:.61,volume:.12},{wave:'noise',seed:45,time:.11,filter:1600,release:.1,volume:.38}],.53,.25)
  }else if(r.lastEvent==='leap'||r.lastEvent==='flip'){
   hit('silk in air',[{wave:'noise',seed:29,highpass:280,filter:2440,time:.43,attack:.08,release:.33,volume:.38}],.40,-.1)
  }else if(r.lastEvent==='miss'){pluck('missed edge',[[196,0],[146.83,.17]],.35)}
  else if(r.lastEvent==='finish'){pluck('horizon answers',[[293.66,0],[369.99,.16],[440,.31],[587.33,.56],[739.99,1.12]],.64,.35)}
 }
 return {async set(value){enabled=value;if(!value){hush();return}try{await audio.unlock()}catch{}},update,hush,dispose(){dead=true;hush();bank.clear()}}
}
