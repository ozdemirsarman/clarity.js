import {audio,renderSound} from '@clarity-js/audio'
export function forestAudio(){
 const sampleRate=22050,beds=new Map(),cache=new Map(),shots=new Set()
 let on=false,closed=false,lastCall=-1,lastPhrase=-1
 function buffer(id,layers,loop=false){
  if(!cache.has(id)){let data=renderSound({layers},sampleRate)
   if(loop){const n=1100,len=data.length-n,out=data.slice(0,len);for(let i=0;i<n;i++)out[i]=out[i]*i/n+data[len+i]*(1-i/n);data=out}
   cache.set(id,audio.sound(data,{name:'Borrowed Light / '+id,sampleRate}))}
  return cache.get(id)
 }
 function bird(id,f,volume,pan){
  const layers=[{wave:'sine',freq:[f*.74,f],time:.129,attack:.026,release:.095,volume:.35},{wave:'sine',freq:[f*.94,f*.77],at:.14,time:.20,attack:.022,release:.16,volume:.27}]
  const v=buffer(id,layers).play({volume,pan});shots.add(v);v.ended.then(()=>shots.delete(v))
 }
 function stop(){for(const v of beds.values())v.stop(.12);beds.clear();for(const v of shots)v.stop(.1);shots.clear()}
 function update(s){
  if(!on||closed||s.paused||document.hidden){if(beds.size)stop();return}if(audio.state!=='running')return
  for(const [id,f,v] of [['leaves',1900,.13*s.dawn+.065*s.dusk+.018],['night air',5900,.018+.085*s.night]]){
   if(!beds.has(id))beds.set(id,buffer(id,[{wave:'noise',seed:f,filter:f,highpass:id==='leaves'?125:3800,time:3.1,volume:.34}],true).play({loop:true,volume:0,fadeIn:.3}))
   beds.get(id).volume=v*(.82+.18*Math.sin(s.time*.7))
  }
  const phrase=Math.floor(s.time/4.2)
  if(phrase!==lastPhrase){lastPhrase=phrase;if(s.dawn>.25||s.dusk>.4)bird('warbler'+(phrase%3),[2150,2670,3050][phrase%3],.25*s.dawn+.12*s.dusk,Math.sin(3*phrase)*.68)}
  if(lastCall!==s.call){if(lastCall>=0)bird('wing chime',990,.13,0);lastCall=s.call}
 }
 return {async set(value){on=value;if(value){try{await audio.unlock()}catch{}}else stop()},update,dispose(){closed=true;stop()}}
}
