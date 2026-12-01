import { stripAt } from './art.js'

const negatives=[{value:0,label:'Lighthouse'},{value:1,label:'Tram'},{value:2,label:'Olive Tree'}]
const factors=[.5,Math.SQRT1_2,1,Math.SQRT2,2]
const stops=['−1','−½','0','+½','+1']
const stages=['Negative','Exposure','Developer','Stop bath','Fixed print','Test strip']
const bathSeconds=6
const clockScale=.28
function initial(){return {negative:0,exposure:5,contrast:50,phase:0,lit:0,development:0,last:null,previous:null,inspecting:false}}
function clamp(v,min,max){return Math.min(max,Math.max(min,v))}
function read(value,min,max,otherwise){
  return Number.isFinite(value)?clamp(value,min,max):otherwise
}
function tenths(value){return Math.round(value*10)/10}
function format(n){return n.toFixed(1)}
function settings(s){
  return {negative:Math.round(read(s?.negative,0,2,0)),exposure:tenths(read(s?.exposure,2,10,5)),contrast:Math.round(read(s?.contrast,0,100,50))}
}
function record(data){
  if(!data||!Number.isFinite(data.development)||!Number.isInteger(data.no)||data.no<1)return null
  return {...settings(data),development:read(data.development,0,1,0),no:data.no}
}
function restore(data){
  const s=initial()
  if(!data||typeof data!=='object')return s
  const last=record(data.last),previous=record(data.previous)
  let phase=Math.round(read(data.phase,0,5,0))
  if(phase===4&&!last)phase=0
  return {...settings(data),phase,lit:read(data.lit,0,1,0),development:read(data.development,0,1,0),last,previous,inspecting:false}
}
function visible(s){return s.inspecting?(s.phase===4?s.previous:s.last):s}
function density(p){return Math.log2(p.exposure/5)+2.05*(p.development-.62)}
function balance(p){
  return Math.round(clamp(100-41*Math.abs(density(p))-28*Math.abs(p.development-.62)-.24*Math.abs(p.contrast-50),0,100))
}
function printInfo(p){
  const d=density(p)
  if(d<-.4)return 'A pale print. A longer exposure or bath deepens the shadows.'
  if(d>.4)return 'A dark print. A shorter exposure or bath separates the light tones.'
  if(p.contrast>77)return 'A hard print. Lower the contrast to open up the middle tones.'
  if(p.contrast<23)return 'A soft print. Raise the contrast to separate the lights and darks.'
  return 'A balanced print. The highlights and the deep shadows both read.'
}
function testExposure(s,index){return tenths(s.exposure*factors[index])}
function apply(s,key,value){
  if(key==='back'&&s.inspecting)return {...s,inspecting:false}
  if(s.inspecting)return s
  if(key==='inspect'&&(s.phase===0&&s.last||s.phase===4&&s.previous))return {...s,inspecting:true}
  if(s.phase===0){
    if((key==='negative'||key==='exposure'||key==='contrast')&&Number.isFinite(value))return {...s,...settings({...s,[key]:value})}
    if(key==='strip')return {...s,phase:5,lit:1,development:.62}
    if(key==='expose')return {...s,phase:1,lit:0,development:0}
  }
  if(s.phase===5){
    if(key==='cancel')return {...s,phase:0,lit:0,development:0}
    if(key==='step'&&Number.isInteger(value)&&value>=0&&value<5){
      const exposure=testExposure(s,value)
      if(exposure>=2&&exposure<=10)return {...s,exposure,phase:0,lit:0,development:0}
    }
  }
  if(s.phase===2&&key==='stop')return {...s,phase:3}
  if(s.phase===3&&key==='fix'){
    const last={...settings(s),development:s.development,no:(s.last?.no||0)+1}
    return {...s,phase:4,last,previous:s.last}
  }
  if(s.phase===4&&key==='again')return {...s,phase:0,lit:0,development:0}
  return s
}
function tick(s,dt){
  if(s.inspecting||dt<=0||(s.phase!==1&&s.phase!==2))return s
  let remaining=dt
  if(s.phase===1){
    const seconds=s.exposure*clockScale
    const left=(1-s.lit)*seconds
    if(remaining<left)return {...s,lit:s.lit+remaining/seconds}
    remaining-=left
    s={...s,lit:1,phase:2}
  }
  const development=Math.min(1,s.development+remaining/bathSeconds)
  return {...s,development,phase:development>=1?3:2}
}
function status(s){
  if(s.inspecting){const p=visible(s);return 'Archive · '+negatives[p.negative].label+' · Print '+p.no+'. '+printInfo(p)}
  if(s.phase===5)return 'Compare the strips from left to right. Touch the band you like, between 2 and 10 seconds, to work with that exposure.'
  if(s.phase===0)return 'On the left is a proof of the frame you chose, on the right the strip of negatives. A test strip shows the same frame at five exposure times.'
  if(s.phase===1)return 'The enlarger light is exposing the paper.'
  if(s.phase===2)return 'The picture is appearing in the bath. Stop the development when it reaches the density you want.'
  if(s.phase===3)return 'Development has stopped. Fix the print to keep the picture.'
  return 'Print '+s.last.no+' · '+printInfo(s)
}
const light={layers:[{wave:'noise',filter:[1700,410],time:.08,release:.075,volume:.055,seed:310},{freq:220,time:.08,release:.06,volume:.025}]}
const water={layers:[{wave:'noise',filter:[660,1470],time:.37,attack:.05,release:.23,volume:.075,seed:28},{freq:[430,310],at:.07,time:.13,release:.10,volume:.032}]}
const shutter={layers:[{freq:350,time:.09,release:.07,volume:.038},{wave:'noise',filter:[1860,520],time:.18,attack:.01,release:.16,volume:.055,seed:95}]}
export const work={
  id:'darkroom',title:'Darkroom',type:'Gelatin silver print',theme:'night',accent:'#f29a83',
  intro:'Choose a negative and find your exposure on a test strip. Watch the shadows form in the bath, then stop and fix the picture when you like it.',
  panel:'Enlarger and bath',sceneLabel:'A negative, the exposure table and the photographic bath',exportLabel:'Save the picture as PNG',
  initial,restore,save:s=>({...s,inspecting:false}),apply,tick,status,
  pointer(s,p){
    if(s.inspecting||s.phase!==5||p.phase!=='down')return s
    return apply(s,'step',stripAt(p.x,p.y,p.aspect))
  },
  controls(s){
    if(s.inspecting)return []
    if(s.phase===5)return [{key:'step',label:'Pick an exposure from the strip',value:-1,options:factors.map((f,i)=>{
      const value=testExposure(s,i)
      return {value:i,label:stops[i]+' EV · '+format(value)+' s',disabled:value<2||value>10}
    })}]
    if(s.phase!==0)return []
    return [{key:'negative',label:'Negative',value:s.negative,options:negatives},
      {key:'exposure',kind:'range',label:'Exposure time',min:2,max:10,step:.1,value:s.exposure,display:format(s.exposure)+' s'},
      {key:'contrast',kind:'range',label:'Contrast',min:0,max:100,value:s.contrast,display:s.contrast+'%'}]
  },
  actions(s){
    if(s.inspecting)return [{key:'back',label:'Back to my work',primary:true}]
    if(s.phase===0){
      const list=[{key:'strip',label:'Make a test strip'},{key:'expose',label:'Expose the paper',primary:true}]
      if(s.last)list.push({key:'inspect',label:'Look at the last print'})
      return list
    }
    if(s.phase===1)return [{key:'exposing',label:'Exposing…',disabled:true}]
    if(s.phase===2)return [{key:'stop',label:'Stop development',primary:true}]
    if(s.phase===3)return [{key:'fix',label:'Fix the print',primary:true}]
    if(s.phase===5)return [{key:'cancel',label:'Back to the settings'}]
    const list=[{key:'again',label:'Prepare a new print',primary:true}]
    if(s.previous)list.push({key:'inspect',label:'Look at the previous print'})
    return list
  },
  metrics(s){
    const p=visible(s),phase=s.inspecting?4:s.phase
    const values=[{label:'Stage',value:stages[phase]},{label:'Negative',value:negatives[p.negative].label},
      {label:'Exposure',value:format(phase===1?s.lit*p.exposure:p.exposure)+' s'}]
    if(phase===2||phase===3||phase===4)values.push({label:'Development',value:format(p.development*bathSeconds)+' s'})
    if(phase===4)values.push({label:'Tonal balance',value:balance(p)+' / 100'})
    return values
  },
  view(s){
    const p=visible(s),phase=s.inspecting?4:s.phase
    return {clock:phase===4?0:undefined,a:[p.negative,p.exposure,p.contrast/100,phase],
      b:[p.development,s.inspecting?1:s.lit,balance(p)/100,0],c:[0,0,0,0]}
  },
  tone(key,after,before){
    if(after===before)return null
    return key==='expose'||key==='strip'?light:key==='stop'?water:key==='fix'?shutter:null
  }
}
