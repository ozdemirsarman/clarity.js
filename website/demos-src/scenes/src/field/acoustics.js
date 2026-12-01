import {audio,renderSound} from '@clarity-js/audio'
import {muted,setSound} from '../shared/exhibits.js'

const sampleRate=22050
const beds={
  lava:{layers:[
    {wave:'noise',seed:315,filter:225,highpass:36,time:4,attack:.15,release:.17,volume:.38},
    {wave:'noise',freq:78,seed:1937,filter:470,time:4,attack:.20,release:.22,volume:.18},
    {wave:'sine',freq:52.5,time:4,attack:.16,release:.20,volume:.045}
  ]},
  water:{layers:[
    {wave:'noise',seed:490,filter:2200,highpass:650,time:4,attack:.20,release:.20,volume:.19},
    {wave:'noise',seed:848,filter:970,highpass:200,time:4,attack:.24,release:.25,volume:.15}
  ]},
  air:{layers:[{wave:'noise',seed:539,filter:670,highpass:120,time:5,attack:.3,release:.3,volume:.18}]}
}
const pitches=[174.61,196,233.08,261.63,293.66,349.23,392,466.16,523.25]
export function createFieldAudio(type){
  const clips=new Map(),loops=new Map()
  const bus=audio.bus(type+'-sesi')
  let disposed=false,ready=false,pending=null,latest=null,quiet=true
  function clip(name,recipe){
    if(!clips.has(name))clips.set(name,audio.sound(renderSound(recipe,sampleRate),{name:type+' '+name,bus:bus.name,sampleRate,gap:0}))
    return clips.get(name)
  }
  function adjust(name,level){
    if(!loops.has(name))loops.set(name,clip(name,beds[name]).play({loop:true,volume:0,fadeIn:.22}))
    const voice=loops.get(name)
    if(Math.abs(voice.volume-level)>.003)voice.volume=level
  }
  function sync(p,silent){
    latest=p;quiet=silent;bus.muted=silent
    if(disposed||!ready||!p)return
    if(silent||p.paused){
      for(const v of loops.values())v.stop(.09)
      loops.clear();return
    }
    if(type==='caldera'){
      adjust('lava',.37+.4*p.heat+.19*p.eruption)
      adjust('water',.13+.63*p.rain)
    }else adjust('air',.13+.53*p.wind)
  }
  function wake(preferSound=false){
    if(disposed)return Promise.resolve(false)
    if(preferSound && localStorage.getItem('clarity-sound')===null)setSound(true)
    if(muted.peek())return Promise.resolve(false)
    if(ready)return Promise.resolve(true)
    if(!pending)pending=audio.unlock().then(r=>{
      ready=r==='running'
      if(!disposed&&ready&&latest)sync(latest,quiet)
      return ready&&!disposed
    }).catch(()=>false).finally(()=>{pending=null})
    return pending
  }
  async function pluck(x,y,power=1){
    if(!await wake(true)||disposed||muted.peek())return
    const i=Math.min(8,Math.max(0,Math.round(3.2+x*.83+y*.64))),f=pitches[i]
    clip('tel-'+i,{layers:[
      {freq:f,wave:'triangle',filter:[3200,f*.9],time:.71,attack:.002,release:.68,volume:.39},
      {freq:2.012*f,time:.33,attack:.003,release:.318,volume:.23},
      {freq:3.98*f,time:.17,attack:.002,release:.165,volume:.11}
    ]}).play({volume:.30+.52*power,pan:Math.max(-.8,Math.min(.8,x*.26))})
  }
  async function burst(){
    if(!await wake(true)||disposed||muted.peek())return
    clip('patlama',{layers:[
      {wave:'noise',seed:736,time:1.7,attack:.055,release:1.56,filter:[1140,130],volume:.44},
      {freq:[93,36],time:1.4,attack:.025,release:1.32,volume:.35},
      {wave:'noise',seed:54,time:.46,attack:.008,release:.44,highpass:2100,volume:.17}
    ]}).play({volume:.82})
  }
  function dispose(){disposed=true;for(const v of loops.values())v.stop(.05);loops.clear();for(const sound of clips.values())sound.stop(.03);clips.clear()}
  return {wake,sync,pluck,burst,dispose}
}
