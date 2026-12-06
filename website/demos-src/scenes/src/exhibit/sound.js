import {audio,renderSound} from '@clarity-js/audio'
// Each instrument uses its own tuning, noise spectrum and rhythmic envelope.
const recipes={
 bestiary:[71,390,1450,.19],boreal:[89,880,3850,.25],ember:[110,215,1080,.12],bellwater:[130.81,460,1950,.16],
 sounding:[55,610,3000,.46],orchard:[174.61,620,2500,.18],orrery:[98,320,1200,.19],pixel:[146.83,450,1540,.13]}
export function makeSound(id){
 const [f,lo,hi,air]=recipes[id],cache=new Map(),beds=[],voices=new Set(),rate=22050
 let enabled=false,paused=false,dead=false,epoch=0,lastBeat=-1,printAction=0,printStart=-Infinity
 function clip(key,layers,loop=false){
  if(cache.has(key))return cache.get(key)
  let pcm=renderSound({layers},rate)
  if(loop){const n=1200,cut=pcm.length-n,body=pcm.slice(0,cut);for(let i=0;i<n;i++)body[i]=pcm[cut+i]*(1-i/n)+body[i]*i/n;pcm=body}
  const value=audio.sound(pcm,{name:id+' / '+key,sampleRate:rate});cache.set(key,value);return value
 }
 function quiet(){for(const v of beds.splice(0))v.stop(.10);for(const v of voices)v.stop(.1);voices.clear();lastBeat=-1}
 function start(){
  if(dead||!enabled||paused||document.hidden||audio.state!=='running'||beds.length)return
  beds.push(clip('air',[{wave:'noise',seed:178,time:4.9,filter:hi,highpass:lo,volume:air},{wave:'noise',seed:88,time:4.9,filter:lo,volume:.32}],true).play({loop:true,volume:.31,pan:-.2,fadeIn:.42}))
  beds.push(clip('resonance',[{wave:'sine',freq:f*.5,time:4.55,volume:.20},{wave:'sine',freq:f*.75,time:4.55,volume:.069}],true).play({loop:true,volume:.19,pan:.2,fadeIn:.65}))
 }
 function note(key,layers,vol,pan=0){if(!enabled||paused||dead||audio.state!=='running')return;const v=clip(key,layers).play({volume:vol,pan});voices.add(v);v.ended.then(()=>voices.delete(v))}
 function cue(p){
  const base=f*[1,1.25,1.5][p%3]
  const physical=id==='pixel'||id==='ember'||id==='bellwater'
  note('cue'+p,[{wave:physical?'triangle':'sine',freq:[base*2.02,base*2],time:1.22,attack:.012,release:1.05,volume:.41},{wave:'sine',freq:base*3,time:1.8,at:.09,attack:.06,release:1.50,volume:.17},{wave:'noise',seed:25,filter:1450,time:.19,attack:.006,release:.17,volume:physical?.43:.15}],.53)
 }
 function update(s){
  if(dead)return
  paused=s.paused||document.hidden
  if(paused||!enabled){if(beds.length||voices.size)quiet();return}
  start()
  if(beds.length){beds[0].volume=.17+s.level*.33;beds[1].volume=.13+s.level*.065}
  if(id==='pixel'&&s.action!==printAction){printAction=s.action;printStart=s.time}
  const pulse=id==='ember'&&s.action%2===1,printer=id==='pixel'&&s.time-printStart<8.2
  if(pulse||printer){
   const beat=Math.floor(s.time/(pulse?.48:.73))
   if(beat!==lastBeat){lastBeat=beat;const j=beat%8,mul=[1,1.5,1.25,1.875,1,1.25,1.5,1.125][j]
    note('phrase'+j,[{wave:pulse?'triangle':'sine',freq:f*2*mul,time:.52,attack:.015,release:.45,volume:.4},{wave:'noise',seed:j+80,time:.036,filter:1100,volume:.26,release:.034}],.41,(j%3-1)*.23)}
  }
 }
 return {async set(v){enabled=v;const version=++epoch;if(!v){quiet();return}try{await audio.unlock()}catch{}if(version===epoch)start()},cue,update,quiet,dispose(){dead=true;enabled=false;epoch++;quiet();cache.clear()}}
}
