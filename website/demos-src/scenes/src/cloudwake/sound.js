import {audio,renderSound} from '@clarity-js/audio'
const rate=22050
export function portSound(){
 const clips=new Map(),tails=new Set()
 let bed=null,enabled=false,quiet=false,disposed=false,generation=0,lastBeat=-1,lastCut=-1
 function baked(key,layers,loop=false){
  if(!clips.has(key)){
   let pcm=renderSound({layers},rate)
   if(loop){
    const n=1200,body=pcm.slice(0,pcm.length-n)
    for(let i=0;i<n;i++)body[i]=pcm[body.length+i]*(1-i/n)+body[i]*i/n
    pcm=body
   }
   clips.set(key,audio.sound(pcm,{name:'Cloudwake / '+key,sampleRate:rate}))
  }
  return clips.get(key)
 }
 function stop(){
  bed?.stop(.09);bed=null
  for(const v of tails)v.stop(.07)
  tails.clear()
 }
 function ready(){return !disposed&&enabled&&!quiet&&!document.hidden&&audio.state==='running'}
 function play(key,layers,volume=.50,pan=0){
  if(!ready())return
  const voice=baked(key,layers).play({volume,pan});tails.add(voice);voice.ended.then(()=>tails.delete(voice))
 }
 function start(){
  if(!ready()||bed)return
  bed=baked('cloud harbour',[{wave:'noise',seed:412,time:5.8,highpass:54,filter:540,volume:.33},{wave:'noise',seed:233,time:5.8,highpass:670,filter:1750,volume:.10},{wave:'sine',freq:82.4,time:5.8,volume:.036}],true).play({loop:true,volume:.28,pan:-.10,fadeIn:.5})
 }
 function bell(key,notes,vol){
  const layers=notes.flatMap(([f,at])=>[{wave:'sine',freq:[f*1.008,f],time:1.08,at,attack:.007,release:.98,volume:.48},{wave:'triangle',freq:f*2.51,time:.18,at,attack:.002,release:.176,volume:.10}])
  play(key,layers,vol)
 }
 function cue(result,kind){
  if(result==='wrong'){play('wood',[{wave:'triangle',freq:[260,163],time:.105,release:.1,volume:.40},{wave:'noise',seed:33,filter:1650,time:.032,release:.029,volume:.24}],.48);return}
  if(result==='complete'){
   bell('boarding bells',[[440,0],[554.37,.13],[659.25,.27],[880,.45]],.52)
   play('airship whistle',[{wave:'sine',freq:[292,345],at:.62,time:1.45,attack:.32,release:.84,volume:.34},{wave:'triangle',freq:[437,515],at:.68,time:1.24,attack:.27,release:.86,filter:900,volume:.12}],.36,.48)
   return
  }
  if(result==='depart'){bell('departure',[[659.25,0],[440,.27]],.44);return}
  const f=[440,493.88,554.37][kind]||440;bell('porcelain '+kind,[[f,0],[f*1.5,.115]],.43)
 }
 return {
  async enable(on){enabled=on;const turn=++generation;if(!on){stop();return}try{await audio.unlock()}catch{}if(turn===generation)start()},
  pause(value){quiet=value||document.hidden;if(quiet)stop();else start()},
  tick(t){if(!ready())return;start();const beat=Math.floor(t/1.125)
   const cut=Math.floor((2.68*t+.38*Math.sin(.47*t)-1.57)/(2*Math.PI))
   if(lastCut!==cut){lastCut=cut;play('knife on hinoki',[{wave:'noise',seed:22,filter:1600,time:.043,release:.041,volume:.31},{wave:'triangle',freq:[390,180],time:.065,release:.063,volume:.18}],.21,-.18)}
   if(beat===lastBeat)return;lastBeat=beat
   const scale=[220,0,329.63,0,293.66,0,0,246.94,0,0,369.99,0,329.63,0,0,0],f=scale[beat%scale.length]
   if(f)play('harp '+f,[{wave:'triangle',freq:[f*1.012,f],time:.83,attack:.006,release:.79,filter:1400,volume:.32},{wave:'sine',freq:f*2,time:.36,release:.35,volume:.12}],.21,beat%3*.15-.15)
  },cue,dispose(){disposed=true;++generation;stop();clips.clear()}
 }
}
