import { audio, noteToHz, renderSound } from '@clarity-js/audio'
import { setSound } from '../shared/exhibits.js'

const rate=22050
const cache=new Map()
const hz=noteToHz

function session(seconds){
  const pcm=new Float32Array(Math.round(seconds*rate))
  const voices=new Map()
  function add(at,tag,recipe,gain=1){
    let phrase=voices.get(tag)
    if(!phrase){phrase=renderSound(recipe,rate);voices.set(tag,phrase)}
    const offset=Math.round(at*rate)
    for(let i=0;i<phrase.length;i++)pcm[(offset+i)%pcm.length]+=phrase[i]*gain
  }
  return {pcm,add}
}
function pluck(f,t){
  return {layers:[
    {freq:f,wave:'triangle',time:t,attack:.004,release:t*.91,filter:[Math.min(4100,f*7),Math.max(180,f*1.3)],volume:.43},
    {freq:f*2.005,time:t*.55,attack:.002,release:t*.52,volume:.15},
    {freq:f*3.01,time:t*.3,attack:.001,release:t*.289,volume:.074}
  ]}
}
function key(f){
  return {layers:[
    {freq:f,time:1.15,attack:.008,release:1.04,volume:.34,vibrato:[.025,3.1]},
    {freq:f*2.001,time:.52,attack:.003,release:.49,volume:.13},
    {freq:f*4.02,time:.19,attack:.002,release:.18,volume:.055}
  ]}
}
// An eight-bar trio. The ride lands late on swung offbeats and the piano leaves space for the lead.
function quay(){
  const beat=60/104,take=session(beat*32)
  const chords=[
    ['D2','A2',['F3','A3','C4','E4']],['G2','D3',['F3','B3','D4','A4']],
    ['C2','G2',['E3','G3','B3','D4']],['A1','E2',['G3','Bb3','C#4','E4']],
    ['D2','A2',['F3','A3','C4','E4']],['Db2','Ab2',['F3','Ab3','B3','Eb4']],
    ['C2','G2',['E3','G3','A3','D4']],['A1','E2',['G3','C#4','E4','Bb4']]
  ]
  const phrases=[
    [[.67,'A4'],[1.67,'C5'],[2,'E5']],[[.67,'D5'],[2.67,'B4']],
    [[0,'G4'],[1.67,'E4'],[3,'G4']],[[1.67,'Bb4'],[2.67,'C#5']],
    [[0,'D5'],[1.67,'F5'],[3,'E5']],[[.67,'Eb5'],[2,'Ab4']],
    [[0,'G4'],[1.67,'D5']],[[.67,'B4'],[2.67,'C#5'],[3.67,'A4']]
  ]
  chords.forEach(([root,fifth,voicing],bar)=>{
    const t=bar*beat*4
    for(let i=0;i<4;i++){
      const bass=hz([root,fifth,root,fifth][i])
      take.add(t+i*beat,'b'+bass,pluck(bass,.46),i%2?.91:1.22)
      const brush={wave:'noise',seed:23+i*31,time:i%2?.17:.07,attack:.012,release:i%2?.15:.052,highpass:2500,filter:6200,volume:i%2?.125:.095}
      take.add(t+(i+.025)*beat,'h'+i,brush)
      if(i%2)take.add(t+(i+.66)*beat,'ride',{wave:'noise',seed:79,time:.075,attack:.002,release:.071,highpass:4300,volume:.053})
    }
    for(const n of voicing){
      const f=hz(n)
      take.add(t+.67*beat,'k'+f,key(f),.56)
      if(bar%2===0)take.add(t+2.73*beat,'k'+f,key(f),.39)
    }
    for(const [offset,n] of phrases[bar]){
      const f=hz(n)
      const reed={layers:[{wave:'triangle',freq:f,time:.36,attack:.046,release:.13,filter:2050,vibrato:[.10,4.8],volume:.34},
        {freq:f*2,time:.34,attack:.043,release:.12,volume:.075},{wave:'noise',seed:44,time:.065,attack:.009,release:.05,filter:2100,volume:.028}]}
      take.add(t+offset*beat,'r'+n,reed)
    }
  })
  return take.pcm
}
// A short 2+2+3 line for paired strings. Successive picks alternate the bright and dark courses.
function wire(){
  const unit=60/126,take=session(unit*7*4)
  const melody=[
    ['D4','Eb4','F#4','G4','A4','G4','F#4'],['Eb4',null,'D4','A3','D4','F#4','G4'],
    ['A4','Bb4','A4','G4','F#4','Eb4','D4'],['G4',null,'F#4','Eb4','D4',null,'A3']
  ]
  melody.forEach((notes,bar)=>notes.forEach((n,i)=>{
    const t=(bar*7+i)*unit
    if(n){
      const f=hz(n),accent=i===0||i===2||i===4?1:.76
      take.add(t,'p'+n,pluck(f,.64),accent)
      take.add(t+.012,'p2'+n,pluck(f*1.0036,.52),.63*accent)
      take.add(t+.15,'p'+n,pluck(f,.64),.115)
      if(i===4)take.add(t+unit*.58,'p2'+n,pluck(f*1.0036,.52),.50)
    }
    if(i===0||i===4)take.add(t,'drone',pluck(hz('D3'),.93),.78)
    if(i===0||i===2||i===4)take.add(t,'drum',{layers:[
      {freq:[119,63],time:.20,attack:.004,release:.18,volume:.31},
      {wave:'noise',filter:[1450,360],time:.085,attack:.001,release:.08,volume:.21,seed:238}]},i===0?1:.68)
  }))
  return take.pcm
}
// Long bowed partials and a returning pair of glass bells, without a drum pulse.
function moon(){
  const bar=4.1,take=session(4*bar),rows=[
    ['F2','C3','G3','A3'],['Eb2','Bb2','F3','G3'],['Bb1','F2','C3','D3'],['C2','G2','D3','A3']
  ]
  rows.forEach((chord,i)=>{
    for(const [j,n] of chord.entries()){
      const f=hz(n),t=bar*1.46
      const pad={layers:[{freq:f,time:t,attack:1.1,release:2.2,volume:.24,vibrato:[.04,.54]},
        {wave:'triangle',freq:f*1.0045,time:t,attack:1.7,release:2.45,filter:[610,350],volume:.14},
        {freq:f*2.001,time:t,attack:1.4,release:2,volume:.031}]}
      take.add(i*bar+.09*j,'a'+n,pad)
    }
    for(const [j,n] of [i%2?'G5':'C5',i%2?'D5':'A4'].entries()){
      const f=hz(n),bell={layers:[
        {freq:f,time:1.7,attack:.015,release:1.65,volume:.19},
        {freq:f*2.71,time:.68,attack:.008,release:.65,volume:.041}]}
      const at=i*bar+(j?2.73:.91);take.add(at,'m'+n,bell);take.add(at+.37,'m'+n,bell,.31)
    }
  })
  return take.pcm
}

const shows=[quay,wire,moon]
function programme(index){
  if(cache.has(index))return cache.get(index)
  const pcm=shows[index]()
  let peak=.01,energy=0
  for(const sample of pcm){peak=Math.max(peak,Math.abs(sample));energy+=sample*sample}
  const master=Math.min(.83/peak,.15/Math.sqrt(energy/pcm.length))
  const narrow=new Float32Array(pcm.length)
  let previous=0,low=0
  for(let i=0;i<pcm.length;i++){
    pcm[i]*=master
    // A distant carrier loses treble. Mix its bandwidth-limited copy with the clear programme.
    low+=.16*(pcm[i]-low);previous+=.045*(low-previous)
    narrow[i]=1.55*(low-.75*previous)
  }
  const result=[pcm,narrow].map((data,j)=>audio.sound(data,{name:'FM '+index+' '+j,bus:'night-radio',sampleRate:rate,gap:0}))
  cache.set(index,result)
  return result
}
function noise(){
  if(!cache.has('hiss')){
    const pcm=renderSound({time:1.7,layers:[
      {wave:'noise',seed:517,time:1.7,attack:.035,release:.035,highpass:530,filter:5100,volume:.42},
      {wave:'noise',freq:164,time:1.7,seed:324,attack:.025,release:.025,filter:940,volume:.12}
    ]},rate)
    cache.set('hiss',audio.sound(pcm,{name:'FM static',bus:'night-radio',sampleRate:rate,gap:0}))
  }
  return cache.get('hiss')
}
export function createRadioAudio(read){
  let unlocked=false,unlocking=null,disposed=false,current=-1,hiss=null,station=[],last=null,quiet=true
  function stop(){
    hiss?.stop(.035);hiss=null
    for(const voice of station)voice.stop(.045)
    station=[];current=-1
  }
  function gain(voice,level){
    if(Math.abs(voice.volume-level)>.0002)voice.volume=level
  }
  function loop(clip){
    return clip.play({loop:true,volume:0,offset:audio.context.currentTime%clip.duration,fadeIn:.06})
  }
  function sync(state,muted){
    last=state;quiet=muted
    const {on,index,signal,volume}=read(state)
    if(!on||muted||!unlocked||audio.state!=='running'||disposed){if(hiss)stop();return}
    if(!hiss)hiss=loop(noise())
    const strength=Math.max(0,Math.min(1,signal)),level=Math.max(0,Math.min(1,volume))
    if(index!==current){
      for(const v of station)v.stop(.055)
      station=[];current=index
    }
    if(strength>.003&&index>=0&&index<shows.length&&!station.length)station=programme(index).map(loop)
    if(station.length){
      gain(station[0],level*strength*strength)
      gain(station[1],level*strength*(1-strength)*1.45)
    }
    gain(hiss,level*(.013+.88*(1-strength)**1.7))
  }
  function gesture(state){
    if(!read(state).on||disposed)return
    if(localStorage.getItem('clarity-sound')===null)setSound(true)
    if(!unlocked&&!unlocking){
      unlocking=audio.unlock().then(result=>{
        if(disposed)return
        unlocked=result==='running'
        if(last)sync(last,quiet)
      }).catch(()=>{}).finally(()=>{unlocking=null})
    }
  }
  return {gesture,sync,dispose(){disposed=true;stop()}}
}
