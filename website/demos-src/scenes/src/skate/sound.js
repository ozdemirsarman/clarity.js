import {audio,renderSound} from '@clarity-js/audio'

export function makeSkateSound(){
 const clips=new Map(),hits=new Set()
 let on=false,dead=false,wheels,air,steel,seq=-1
 function clip(key,layers,loop=false){
  if(clips.has(key))return clips.get(key)
  const hz=24000
  let pcm=renderSound({layers},hz)
  if(loop){const n=1200,cut=pcm.length-n,out=pcm.slice(0,cut);for(let i=0;i<n;i++)out[i]=pcm[cut+i]*(1-i/n)+pcm[i]*(i/n);pcm=out}
  const source=audio.sound(pcm,{name:'Afterglow / '+key,sampleRate:hz})
  clips.set(key,source);return source
 }
 function quiet(){
  for(const v of [wheels,air,steel])v?.stop(.07)
  wheels=air=steel=null
  for(const v of hits)v.stop(.06)
  hits.clear()
 }
 function hit(name,layers,volume){
  const voice=clip(name,layers).play({volume})
  hits.add(voice);voice.ended.then(()=>hits.delete(voice))
 }
 function update(s,paused){
  if(!on||paused||document.hidden||dead){if(wheels||hits.size)quiet();seq=s.eventId;return}
  if(audio.state!=='running')return
  if(!wheels){
   wheels=clip('urethane',[
    {wave:'noise',seed:41,time:3.27,highpass:95,filter:820,volume:.62},
    {wave:'triangle',freq:64,time:3.27,volume:.15},{wave:'noise',seed:6,time:3.27,highpass:520,filter:1680,volume:.18}],true).play({loop:true,volume:0})
   air=clip('roof wind',[{wave:'noise',seed:94,time:3.64,highpass:150,filter:2100,volume:.50}],true).play({loop:true,volume:.16,pan:-.16})
   steel=clip('steel',[{wave:'noise',seed:527,time:2.2,highpass:920,filter:4150,volume:.49},{wave:'saw',freq:387,time:2.2,filter:1200,volume:.11}],true).play({loop:true,volume:0})
  }
  wheels.volume=(s.airLength||s.bail) ? .018 : s.grind ? .08 : .34+.06*Math.abs(s.lean)
  wheels.rate=s.speed/7*(1+.012*Math.sin(s.distance*7));air.volume=.14+.045*s.jump;steel.volume=s.grind?.49:0
  if(s.eventId===seq)return
  seq=s.eventId
  if(s.event==='seam')hit('expansion joint',[{wave:'noise',seed:8,time:.045,attack:.001,release:.043,filter:1400,volume:.49},{wave:'noise',seed:6,at:.048,time:.042,release:.040,filter:1100,volume:.36}],.36)
  if(s.event==='pop')hit('tail snap',[{wave:'noise',seed:36,time:.083,highpass:790,filter:5500,release:.078,volume:.68},{wave:'triangle',freq:[710,188],time:.072,release:.064,volume:.59}],.66)
  if(s.event==='land'||s.event==='rail'||s.event==='miss')hit('truck impact',[{wave:'noise',seed:31,time:.12,filter:2700,release:.11,volume:.63},{wave:'sine',freq:[172,61],time:.12,release:.108,volume:.65},{wave:'noise',seed:99,at:.043,time:.062,filter:3400,release:.059,volume:.30}],s.event==='miss'?.74:.6)
 }
 return {async set(value){on=value;if(!on){quiet();return}try{await audio.unlock()}catch{}},update,
  silence(){quiet()},dispose(){dead=true;on=false;quiet();clips.clear()}}
}
