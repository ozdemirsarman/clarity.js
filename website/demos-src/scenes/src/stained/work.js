import { paneOnRay } from './art.js'

const palette=[
  {value:0,label:'Cobalt',color:'#4768ca'},{value:1,label:'Ruby',color:'#ce3955'},
  {value:2,label:'Amber',color:'#f1b545'},{value:3,label:'Turquoise',color:'#34b6ac'},
  {value:4,label:'Lilac',color:'#b082d6'}
]
const designs=[
  {value:0,label:'Rose',panes:[1,2,0,4,1,3,1,2,0,4,1,3]},
  {value:1,label:'Coast',panes:[0,3,4,0,2,3,0,3,4,0,2,3]},
  {value:2,label:'Sunset',panes:[2,1,4,2,1,0,2,1,4,2,1,0]}
]
const options=designs.map(({value,label})=>({value,label}))
function initial(){
  return {panes:[...designs[0].panes],selected:0,sun:-22,brightness:.84,soldered:false,history:[]}
}
function clampInt(value,min,max,original){
  return Number.isFinite(value)?Math.min(max,Math.max(min,Math.round(value))):original
}
function validPanes(panes){
  return Array.isArray(panes)&&panes.length===12&&panes.every(n=>Number.isInteger(n)&&n>=0&&n<palette.length)
}
function matches(a,b){return a.every((v,i)=>v===b[i])}
function restore(data){
  if(!data||!validPanes(data.panes))return initial()
  return {
    panes:[...data.panes],selected:clampInt(data.selected,0,11,0),sun:clampInt(data.sun,-65,65,-22),
    brightness:Number.isFinite(data.brightness)?Math.max(0,Math.min(1,data.brightness)):.84,
    soldered:data.soldered===true,history:Array.isArray(data.history)?data.history.filter(validPanes).slice(-12).map(p=>[...p]):[]
  }
}
function place(s,panes){
  return matches(s.panes,panes)?s:{...s,panes,history:[...s.history.slice(-11),s.panes]}
}
function apply(s,key,value){
  if(key==='sun')return {...s,sun:clampInt(value,-65,65,s.sun)}
  if(key==='brightness')return {...s,brightness:clampInt(value,0,100,s.brightness*100)/100}
  if(key==='open'&&s.soldered)return {...s,soldered:false}
  if(s.soldered)return s
  if(key==='selected')return {...s,selected:clampInt(value,1,12,s.selected+1)-1}
  if(key==='color'){
    const color=clampInt(value,0,palette.length-1,s.panes[s.selected])
    return place(s,s.panes.map((c,i)=>i===s.selected?color:c))
  }
  if(key==='design'&&Number.isInteger(value)&&value>=0&&value<designs.length)return place(s,[...designs[value].panes])
  if(key==='undo'&&s.history.length)return {...s,panes:s.history.at(-1),history:s.history.slice(0,-1)}
  if(key==='solder')return {...s,soldered:true}
  return s
}
function number(n){return String(n+1).padStart(2,'0')}
function angles(n){return (n>0?'+':'')+n+'°'}
const glass = frequency=>({layers:[
  {freq:frequency,time:.23,attack:.003,release:.22,volume:.115},
  {freq:frequency*2.69,time:.12,attack:.001,release:.115,volume:.055},
  {freq:frequency*4.03,time:.08,release:.08,volume:.03}
]})
const notes=[glass(471),glass(558),glass(628),glass(704),glass(836)]
const joining={layers:[
  {wave:'noise',filter:[1900,3600],highpass:900,seed:506,time:.38,attack:.08,release:.15,volume:.10},
  {freq:531,time:.52,at:.24,attack:.003,release:.51,volume:.10},
  {freq:796,time:.62,at:.28,attack:.003,release:.60,volume:.07}
]}
export const work={
  id:'stained-glass',title:'Stained Glass',type:'Coloured glass workshop',theme:'night',accent:'#d5b26e',
  intro:'Touch the panes of the rose window and choose their colours. Turn the sun and the coloured light moves across the stone floor.',
  panel:'Glass and light',exportLabel:'Save the window as PNG',sceneLabel:'A rose window and the stone floor its coloured light falls on',
  initial,restore,save:s=>s,apply,
  view(s){return {panes:s.panes,selected:s.selected,sun:s.sun,brightness:s.brightness,soldered:s.soldered}},
  pointer(s,p){
    if(s.soldered||p.phase!=='down'||!p.ray)return s
    const index=paneOnRay(p.ray)
    return Number.isInteger(index)&&index>=0&&index<12?{...s,selected:index}:s
  },
  controls(s){
    const disabled=s.soldered
    return [
      {key:'design',label:'Starting design',value:designs.findIndex(d=>matches(d.panes,s.panes)),options,disabled},
      {key:'selected',kind:'range',label:'Selected pane',min:1,max:12,value:s.selected+1,display:number(s.selected)+' / 12',disabled},
      {key:'color',label:'Glass colour',value:s.panes[s.selected],options:palette,disabled},
      {key:'sun',kind:'range',label:'Sun angle',min:-65,max:65,value:s.sun,display:angles(s.sun)},
      {key:'brightness',kind:'range',label:'Light strength',min:0,max:100,value:Math.round(s.brightness*100),display:Math.round(s.brightness*100)+'%'}
    ]
  },
  actions(s){return s.soldered?[{key:'open',label:'Open the leads again',primary:true}]:[
    {key:'solder',label:'Solder the joints',primary:true},{key:'undo',label:'Undo the colour',disabled:!s.history.length}
  ]},
  metrics(s){return [
    {label:'Design',value:designs.find(d=>matches(d.panes,s.panes))?.label||'Your own design'},
    {label:'Colours',value:String(new Set(s.panes).size)},
    {label:'Joints',value:s.soldered?'Soldered':'Open'}
  ]},
  status(s){return s.soldered?'The window is finished. Change the sun angle to move the light.':'Pane '+number(s.selected)+' · '+palette[s.panes[s.selected]].label+'. Touch another pane of the window.'},
  tone(key,s,before){if(s===before)return null;if(key==='solder')return joining;if(key==='color'||key==='design'||key==='undo')return notes[s.panes[s.selected]];return null}
}
