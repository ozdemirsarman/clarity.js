import { dialAt, switchAt } from './art.js'

const stations=[
  {name:'Quay Jazz',type:'Late-night jazz trio',frequency:907,angle:-28,hint:'90–92 MHz · aerial to the left'},
  {name:'Telegraph',type:'Strings in 7/8',frequency:982,angle:18,hint:'97–99 MHz · aerial a little to the right'},
  {name:'Moonlight',type:'Night ambience',frequency:1046,angle:51,hint:'104–106 MHz · aerial to the right'}
]
const low=875,high=1080,span=high-low+1,rate=48
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const valid=(v,min,max,fallback)=>Number.isFinite(v)?clamp(Math.round(v),min,max):fallback
const mhz=v=>(v/10).toFixed(1)
function initial(){
  return {on:false,frequency:903,antenna:-9,volume:64,found:[false,false,false],memory:[null,null,null],scan:0,target:0,remainder:0,drag:false}
}
function nearest(f){
  let index=0
  for(let i=1;i<stations.length;i++)if(Math.abs(f-stations[i].frequency)<Math.abs(f-stations[index].frequency))index=i
  return index
}
export function receiver(s){
  const index=nearest(s.frequency),station=stations[index]
  const tuning=Math.exp(-.5*((s.frequency-station.frequency)/3.2)**2)
  const orientation=.18+.82*Math.exp(-.5*((s.antenna-station.angle)/34)**2)
  return {on:s.on,index,signal:s.on?tuning*orientation:0,volume:s.volume/100}
}
function lock(s){
  const {index,signal}=receiver(s)
  return s.on&&signal>=.74&&Math.abs(s.frequency-stations[index].frequency)<=1?index:-1
}
function discover(s){
  const index=lock(s)
  if(index<0||s.found[index])return s
  const found=[...s.found];found[index]=true
  return {...s,found}
}
function restore(data){
  const s=initial()
  if(!data||typeof data!=='object')return s
  const memory=stations.map((station,i)=>{
    const m=data.memory?.[i]
    if(!Number.isInteger(m?.frequency)||Math.abs(m.frequency-station.frequency)>1||!Number.isFinite(m.antenna))return null
    return {frequency:m.frequency,antenna:valid(m.antenna,-75,75,0)}
  })
  return {...s,frequency:valid(data.frequency,low,high,s.frequency),antenna:valid(data.antenna,-75,75,s.antenna),
    volume:valid(data.volume,0,100,s.volume),found:stations.map((st,i)=>!!memory[i]||data.found?.[i]===true),memory}
}
function save(s){return {frequency:s.frequency,antenna:s.antenna,volume:s.volume,found:s.found,memory:s.memory}}
function travel(a,b,dir){return ((b-a)*dir+span)%span||span}
function search(s,dir){
  const target=stations.reduce((best,v)=>travel(s.frequency,v.frequency,dir)<travel(s.frequency,best.frequency,dir)?v:best).frequency
  return {...s,scan:dir,target,remainder:0,drag:false}
}
function tune(s,frequency){
  return discover({...s,frequency:clamp(Math.round(frequency),low,high),scan:0,remainder:0})
}
function apply(s,key,value){
  if(key==='power')return discover({...s,on:!s.on,drag:false,scan:0,remainder:0})
  if(key==='memory'&&Number.isInteger(value)&&s.memory[value]){
    const m=s.memory[value]
    return discover({...s,on:true,frequency:m.frequency,antenna:m.antenna,scan:0,remainder:0,drag:false})
  }
  if(key==='volume'&&Number.isFinite(value))return {...s,volume:valid(value,0,100,s.volume)}
  if(!s.on)return s
  if(key==='frequency'&&Number.isFinite(value))return tune(s,value*10)
  if(key==='antenna'&&Number.isFinite(value))return discover({...s,antenna:valid(value,-75,75,s.antenna)})
  if(key==='up'||key==='down')return tune(s,s.frequency+(key==='up'?1:-1))
  if(key==='next'||key==='prev')return search(s,key==='next'?1:-1)
  if(key==='halt')return {...s,scan:0,remainder:0}
  if(key==='store'){
    const index=lock(s)
    if(index<0||s.scan)return s
    const memory=[...s.memory];memory[index]={frequency:s.frequency,antenna:s.antenna}
    return {...s,memory}
  }
  return s
}
function tick(s,dt){
  if(!s.on||!s.scan||dt<=0)return s
  const progress=s.remainder+dt*rate,steps=Math.floor(progress)
  if(steps>=travel(s.frequency,s.target,s.scan))return tune(s,s.target)
  const frequency=low+((s.frequency-low+s.scan*steps)%span+span)%span
  return {...s,frequency,remainder:progress-steps}
}
function pointer(s,p){
  if(p.phase==='down'){
    if(switchAt(p.x,p.y,p.aspect))return apply(s,'power')
    if(!s.on)return s
    const value=dialAt(p.x,p.y,p.aspect)
    if(value===null||!Number.isFinite(value))return s
    return {...tune(s,low+value*(high-low)),drag:true}
  }
  if(!s.drag)return s
  if(p.phase==='cancel')return {...s,drag:false}
  const value=dialAt(p.x,p.y,p.aspect,true)
  const next=Number.isFinite(value)?tune(s,low+value*(high-low)):s
  return p.phase==='up'?{...next,drag:false}:next
}
function status(s){
  if(!s.on)return s.memory.some(Boolean)?'Switch the radio on or touch a stored station. The last frequency and aerial setting were kept.':'Switch the radio on. Turn the dial or start a search. The first station is between 90 and 92 MHz; lean the aerial to the left.'
  if(s.scan)return s.scan>0?'Searching up the band.':'Searching down the band.'
  const {index}=receiver(s),station=stations[index],saved=s.memory.filter(Boolean).length
  if(lock(s)>=0){
    if(saved===3)return 'All three stations are stored. '+station.name+' · '+station.type+'.'
    if(s.memory[index]){
      const next=stations.find((p,i)=>!s.memory[i])
      return station.name+' is stored. The next station: '+next.hint+'.'
    }
    return station.name+' · '+station.type+'. A clear signal. You can store this setting.'
  }
  if(Math.abs(s.frequency-station.frequency)<=1){
    const turn=s.antenna<station.angle?'right':'left'
    return 'A carrier. Turn the aerial '+turn+' to clear the signal.'
  }
  if(Math.abs(s.frequency-station.frequency)<=5)return 'A station is near. Turn the dial '+(s.frequency<station.frequency?'up':'down')+', or fine-tune in steps of 0.1 MHz.'
  return 'Only static. Search for the next station. The nearest one: '+station.hint+'.'
}
export const tuner={
  id:'radio-night',title:'Radio Night',type:'Late-night stations',theme:'night',accent:'#e6bc7c',
  intro:'Three stations are out there in the dark. Turn the dial, point the aerial and store the stations you find in the radio’s memory.',
  panel:'Receiver',sceneLabel:'A table radio with a lit FM dial, a volume knob and a power switch',
  initial,restore,save,apply,tick,pointer,status,
  controls:s=>[
    {key:'frequency',kind:'range',label:'FM frequency',value:s.frequency/10,min:87.5,max:108,step:.1,display:mhz(s.frequency)+' MHz',disabled:!s.on},
    {key:'antenna',kind:'range',label:'Aerial angle',value:s.antenna,min:-75,max:75,display:(s.antenna>0?'+':'')+s.antenna+'°',disabled:!s.on},
    {key:'volume',kind:'range',label:'Volume',value:s.volume,min:0,max:100,display:s.volume+'%'},
    {key:'memory',label:'Station memory',value:s.memory.findIndex(m=>s.on&&m?.frequency===s.frequency&&m.antenna===s.antenna),
      options:s.memory.map((m,i)=>({value:i,label:(i+1)+' · '+(m?stations[i].name:'Empty'),disabled:!m}))}
  ],
  actions(s){
    const list=[{key:'power',label:s.on?'Switch off':'Switch on',primary:!s.on}]
    if(!s.on)return list
    list.push({key:'down',label:'−0.1 MHz',disabled:s.frequency===low},{key:'up',label:'+0.1 MHz',disabled:s.frequency===high})
    if(s.scan)list.push({key:'halt',label:'Stop searching',primary:true})
    else list.push({key:'prev',label:'Search down'},{key:'next',label:'Search up'})
    const index=lock(s),m=s.memory[index]
    const saved=m&&m.frequency===s.frequency&&m.antenna===s.antenna
    list.push({key:'store',label:saved?'Stored':'Store this station',primary:index>=0&&!saved,disabled:index<0||!!s.scan||!!saved})
    return list
  },
  metrics(s){
    const {signal,index}=receiver(s)
    return [{label:'Station',value:s.on?(s.found[index]&&signal>.38?stations[index].name:signal>.16?'Carrier':'Static'):'Off'},
      {label:'Signal',value:Math.round(signal*100)+'%'},{label:'Found',value:s.found.filter(Boolean).length+' / 3'},{label:'Stored',value:s.memory.filter(Boolean).length+' / 3'}]
  },
  view(s){
    const {index,signal}=receiver(s)
    return {a:[s.frequency/10,s.antenna,s.volume/100,Number(s.on)],b:[index,signal,s.memory.filter(Boolean).length,s.scan],
      c:[Number(!!s.memory[0]),Number(!!s.memory[1]),Number(!!s.memory[2]),0]}
  }
}
