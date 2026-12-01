import { composeText, typeset } from './glyphs.js'

const inks = [
  {value:0,label:'Lamp black',color:'#242728'},
  {value:1,label:'Vermilion',color:'#bc4029'},
  {value:2,label:'Cobalt',color:'#345c9d'}
]
const motifs = [{value:0,label:'Sunrise'},{value:1,label:'Wave'},{value:2,label:'Star'}]
const profiles=[{pressure:64,load:62},{pressure:57,load:52},{pressure:53,load:46}]
const pressSeconds=1.48

const initial = () => ({text:'ECHO',ink:1,motif:0,pressure:64,load:60,phase:0,inked:false,progress:0,impression:0})
function integer(n,min,max,fallback){
  return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):fallback
}
function restore(data){
  const s=initial()
  if(!data||typeof data!=='object')return s
  s.text=typeof data.text==='string'?composeText(data.text):s.text
  s.ink=integer(data.ink,0,2,s.ink)
  s.motif=integer(data.motif,0,2,s.motif)
  s.pressure=integer(data.pressure,0,100,s.pressure)
  s.load=integer(data.load,0,100,s.load)
  s.impression=integer(data.impression,0,999999,0)
  s.phase=s.impression>0 && (data.phase===1||data.phase===2)?2:0
  s.inked=s.phase===0 && !!data.inked && s.text.trim().length>0 && s.load>0
  s.progress=s.phase===2?1:0
  return s
}

function quality(s) {
  const target=profiles[s.motif]
  const score=Math.round(100-.76*Math.abs(s.pressure-target.pressure)-.82*Math.abs(s.load-target.load))
  return s.load===0||s.pressure===0?0:Math.max(0,score)
}
function judgement(s) {
  const target=profiles[s.motif]
  if(s.pressure<target.pressure-13)return 'Too little contact: raise the pressure.'
  if(s.pressure>target.pressure+15)return 'The letters bite too deep: lower the pressure.'
  if(s.load<target.load-11)return 'The fine lines are faint: add ink.'
  if(s.load>target.load+13)return 'The counters are filling in: use less ink.'
  return 'Even colour, crisp edges on the letters.'
}
function apply(s,key,value){
  if(key==='next'&&s.phase===2)return {...s,phase:0,progress:0,inked:false}
  if(s.phase!==0)return s
  if(key==='inkRoll'&&s.text.trim()&&s.load>0&&!s.inked)return {...s,inked:true}
  if(key==='pull'&&s.inked&&s.text.trim())return {...s,phase:1,progress:0,impression:s.impression+1}
  if(key==='text'){
    const text=composeText(value)
    return text===s.text?s:{...s,text,inked:false}
  }
  if(!['ink','motif','pressure','load'].includes(key))return s
  const upper=key==='ink'||key==='motif'?2:100
  const next=integer(value,0,upper,s[key])
  return next===s[key]?s:{...s,[key]:next,inked:key==='pressure'&&s.inked}
}
function tick(s,dt) {
  if(s.phase!==1)return s
  const progress=Math.min(1,s.progress+Math.max(0,dt)/pressSeconds)
  return {...s,progress,phase:progress>=1?2:1,inked:progress<1}
}
const roller = {layers:[
  {wave:'noise',freq:1800,filter:[850,210],highpass:70,time:.32,attack:.06,release:.10,volume:.24,seed:289},
  {wave:'noise',freq:2000,filter:[280,760],highpass:110,at:.30,time:.27,attack:.05,release:.08,volume:.17,seed:135}
]}
const impression = {layers:[
  {wave:'triangle',freq:[162,46],time:.31,attack:.04,release:.20,volume:.2},
  {wave:'noise',freq:430,filter:[510,120],at:.57,time:.20,release:.18,volume:.36,seed:42},
  {wave:'sine',freq:[120,46],at:.57,time:.33,attack:.002,release:.32,volume:.32},
  {wave:'noise',freq:940,filter:[340,730],at:1.14,time:.24,attack:.04,release:.12,volume:.12,seed:94}
]}
export const work={
  id:'lead-type',title:'Lead Type',type:'Letterpress workshop',theme:'paper',accent:'#a63828',
  intro:'Set your headline in metal type. Ink the roller, pull the press and look at the impression left in the paper.',
  sceneLabel:'A type case, a hand-set letterpress and a sheet of printing paper',panel:'Composing bench',exportLabel:'Save the picture as PNG',
  initial,restore,save:s=>({...s}),apply,tick,
  controls(s){
    const disabled=s.phase!==0
    return [
      {key:'text',kind:'text',label:'Poster headline',value:s.text,max:8,disabled},
      {key:'motif',label:'Block',value:s.motif,options:motifs,disabled},
      {key:'ink',label:'Ink',value:s.ink,options:inks,disabled},
      {key:'load',kind:'range',label:'Ink on the roller',value:s.load,min:0,max:100,display:s.load+'%',disabled},
      {key:'pressure',kind:'range',label:'Press pressure',value:s.pressure,min:0,max:100,display:s.pressure+'%',disabled}
    ]
  },
  actions(s){
    if(s.phase===2)return [{key:'next',label:'Set a new print',primary:true}]
    return [
      {key:'inkRoll',label:s.inked?'The forme is inked':'Ink the roller',primary:!s.inked,disabled:s.phase===1||s.inked||!s.text.trim()||s.load===0},
      {key:'pull',label:s.phase===1?'The press is running':'Pull the press',primary:s.inked,disabled:s.phase!==0||!s.inked}
    ]
  },
  metrics(s){return [
    {label:'Print',value:String(s.impression).padStart(2,'0')},
    {label:'Forme',value:s.phase===2?'Proof':s.phase===1?'On the press':s.inked?'Inked':'Being set'},
    {label:'Impression',value:s.phase===2?quality(s)+'/100':'—'}
  ]},
  status(s){
    if(s.phase===2)return judgement(s)
    if(s.phase===1)return 'The paper is pressed onto the forme.'
    if(!s.text.trim())return 'Type a headline to set in the forme.'
    if(!s.load)return 'Raise the load to put ink on the roller.'
    if(s.inked)return 'The forme is ready. Set the pressure and pull the press.'
    return 'You can set up to eight letters.'
  },
  view(s){return {a:[s.ink,s.pressure/100,s.phase,s.load/100],b:[s.motif,s.impression,s.progress,Math.max(1,s.text.length*6-1)],c:[s.inked?1:0,quality(s)/100,0,0],field:typeset(s.text)}},
  tone(key,after,before){if(after===before)return null;return key==='inkRoll'?roller:key==='pull'?impression:null}
}
