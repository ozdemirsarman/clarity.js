import {audio,renderSound} from '@clarity-js/audio'
import {tones} from './tide.js'

export function createSoundscape(){
  const rate=24000,cache=new Map(),voices=new Set(),beds=[]
  let enabled=false,dead=false,epoch=0,quietNow=false
  function sound(id,layers,loop=false){
    if(cache.has(id))return cache.get(id)
    let pcm=renderSound({layers},rate)
    if(loop){
      const n=1600,last=pcm.length-n,body=pcm.slice(0,last)
      for(let i=0;i<n;i++)body[i]=pcm[last+i]*(1-i/n)+body[i]*i/n
      pcm=body
    }
    const clip=audio.sound(pcm,{name:'Vesper Mere / '+id,sampleRate:rate})
    cache.set(id,clip);return clip
  }
  function mute(){
    for(const v of beds.splice(0))v.stop(.16)
    for(const v of voices)v.stop(.09)
    voices.clear()
  }
  function play(clip,opts){
    const v=clip.play(opts);voices.add(v);v.ended.then(()=>voices.delete(v))
  }
  function bellLayers(i){
    const f=tones[i].hz
    return [[1,.50,3.1],[2.4,.19,1.95],[3.02,.13,1.7],[4.21,.082,.94],[5.52,.028,.57]]
      .map(([ratio,volume,time],j)=>({wave:'sine',freq:f*ratio,at:j*.0013,attack:.003+j*.0008,release:time*.95,time,volume}))
  }
  async function set(on){
    enabled=on;const version=++epoch
    if(!on){mute();return}
    try{await audio.unlock()}catch{}
    if(version===epoch&&enabled)ambience(quietNow)
  }
  function ambience(quiet){
    quietNow=quiet
    if(!enabled||dead||quiet||document.hidden){if(beds.length||voices.size)mute();return}
    if(audio.state!=='running'||beds.length)return
    const water=sound('blackwater',[{wave:'noise',seed:408,time:4.8,volume:.52,filter:640,highpass:58},{wave:'sine',time:4.8,freq:52,volume:.075}],true)
    const grotto=sound('limestone air',[{wave:'noise',time:5.6,seed:182,highpass:720,filter:1680,volume:.26}],true)
    beds.push(water.play({loop:true,volume:.28,pan:-.24,fadeIn:.65}),grotto.play({loop:true,volume:.19,pan:.34,fadeIn:.85}))
  }
  async function bell(note,final){
    const version=epoch
    if(!enabled||dead||document.hidden)return
    try{await audio.unlock()}catch{return}
    if(!enabled||version!==epoch||dead||document.hidden)return
    const pan=[-.48,.05,.49][note],layers=bellLayers(note)
    play(sound('bell '+note,layers),{volume:.58,pan})
    play(sound('cave return '+note,layers.map(l=>({...l,at:l.at+.29,volume:l.volume*.75,filter:1500}))),{volume:.23,pan:-pan})
    if(final){
      const call=sound('ray answer',[{wave:'sine',freq:[116,174],time:2.35,at:.42,attack:.67,release:1.38,volume:.46},{wave:'triangle',freq:[234,264],time:2.65,at:.8,attack:1.15,release:1.3,filter:760,volume:.21},{wave:'noise',seed:42,filter:880,time:1.52,at:1.1,attack:.58,release:.83,volume:.17}])
      play(call,{volume:.55,pan:-.16})
    }
  }
  return {set,bell,ambience,dispose(){dead=true;enabled=false;epoch++;mute();cache.clear()}}
}
