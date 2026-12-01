import { puppetControlOnRay } from './art.js'

const threads=[
  {value:'leftHand',label:'Left hand'},{value:'rightHand',label:'Right hand'},{value:'bow',label:'Body'},
  {value:'leftKnee',label:'Left knee'},{value:'rightKnee',label:'Right knee'},{value:'head',label:'Head'}
]
const channels=threads.map(t=>t.value)
const speeds=[{value:.65,label:'Slow'},{value:1,label:'Normal'},{value:1.6,label:'Fast'}]
const beat=1.5
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const rest={leftHand:.23,rightHand:.26,bow:.09,leftKnee:.10,rightKnee:.12,head:-.08}
function frame(name,pose){return {name,pose:{...rest,...pose}}}
function initial(){
  return {poses:[frame('Ready',{}),frame('Wave',{leftHand:.43,rightHand:1,bow:.12,leftKnee:.14,rightKnee:.33,head:.68}),
    frame('Bow',{leftHand:.65,rightHand:.50,bow:.94,leftKnee:.56,rightKnee:.51,head:-.22})],
    selected:0,active:'rightHand',speed:1,mode:'edit',position:0,finished:false,drag:null}
}
function name(value){return typeof value==='string'?Array.from(value).slice(0,17).join(''):''}
function readPose(p){
  if(!p||channels.some(k=>!Number.isFinite(p[k])))return null
  const result={}
  for(const key of channels)result[key]=clamp(p[key],key==='head'?-1:0,1)
  return result
}
function save(s){
  return {poses:s.poses,selected:s.selected,active:s.active,speed:s.speed,
    position:s.position,mode:s.mode==='play'?'pause':s.mode,finished:s.finished}
}
function restore(data){
  const s=initial()
  if(!Array.isArray(data?.poses)||data.poses.length<2||data.poses.length>8)return s
  const poses=data.poses.map((item,i)=>frame(name(item?.name).trim()||'Pose '+(i+1),readPose(item?.pose)||rest))
  const selected=Number.isInteger(data.selected)?clamp(data.selected,0,poses.length-1):0
  return {...s,poses,selected,position:Number.isFinite(data.position)?clamp(data.position,0,poses.length-1):selected,
    active:channels.includes(data.active)?data.active:s.active,speed:speeds.some(v=>v.value===data.speed)?data.speed:1,
    mode:data.mode==='pause'?'pause':'edit',finished:data.finished===true}
}
function label(s,i){return s.poses[i].name.trim()||'Untitled pose'}
function updateFrame(s,change){
  const poses=[...s.poses]
  poses[s.selected]={...poses[s.selected],...change}
  return {...s,poses,finished:false}
}
function pull(s,key,amount){
  const pose=s.poses[s.selected].pose,value=clamp(Math.round(amount*100)/100,key==='head'?-1:0,1)
  return value===pose[key]?s:updateFrame(s,{pose:{...pose,[key]:value}})
}
function apply(s,key,value){
  if(key==='speed'&&speeds.some(v=>v.value===value))return {...s,speed:value}
  if(key==='play')return {...s,mode:'play',position:0,finished:false,drag:null}
  if(key==='pause'&&s.mode==='play')return {...s,mode:'pause'}
  if(key==='continue'&&s.mode==='pause')return {...s,mode:'play'}
  if(key==='edit'&&s.mode!=='edit'){
    const selected=clamp(Math.round(s.position),0,s.poses.length-1)
    return {...s,mode:'edit',selected,position:selected,finished:false}
  }
  if(s.mode!=='edit')return s
  if(key==='pose'&&Number.isInteger(value)&&value>=0&&value<s.poses.length)return {...s,selected:value,position:value,drag:null,finished:false}
  if(key==='active'&&channels.includes(value))return {...s,active:value,drag:null}
  if(key==='amount'&&Number.isFinite(value))return pull(s,s.active,value/100)
  if(key==='name'&&typeof value==='string')return updateFrame(s,{name:name(value)})
  if(key==='add'&&s.poses.length<8){
    const poses=[...s.poses],selected=s.selected+1
    poses.splice(selected,0,frame('New pose',s.poses[s.selected].pose))
    return {...s,poses,selected,position:selected,drag:null,finished:false}
  }
  if(key==='remove'&&s.poses.length>2){
    const poses=s.poses.filter((v,i)=>i!==s.selected),selected=Math.min(s.selected,poses.length-1)
    return {...s,poses,selected,position:selected,drag:null,finished:false}
  }
  return s
}
function tick(s,dt){
  if(s.mode!=='play'||dt<=0)return s
  const last=s.poses.length-1,position=s.position+dt*s.speed/beat
  if(position>=last)return {...s,mode:'edit',position:last,selected:last,finished:true}
  return {...s,position}
}
function interpolated(s){
  if(s.mode==='edit')return s.poses[s.selected].pose
  const index=Math.floor(s.position),p=s.poses[index].pose,q=s.poses[Math.min(index+1,s.poses.length-1)].pose
  const f=s.position-index,w=f*f*(3-2*f),result={}
  for(const key of channels)result[key]=p[key]+(q[key]-p[key])*w
  return result
}
function view(s){
  return {pose:interpolated(s),playing:s.mode==='play',selected:s.mode==='edit'?s.selected:Math.floor(s.position),
    active:s.mode==='edit'?s.active:null,phase:s.position/(s.poses.length-1),clock:s.mode==='edit'?undefined:s.position*beat}
}
function pointer(s,p){
  if(s.mode!=='edit')return s
  if(p.phase==='down'){
    const key=p.ray&&puppetControlOnRay(p.ray,view(s))
    if(!channels.includes(key))return s
    return {...s,active:key,drag:{x:p.x,y:p.y,key,origin:s.poses[s.selected].pose[key]}}
  }
  if(!s.drag)return s
  const d=s.drag,delta=d.key==='head'?(p.x-d.x)*4.1:(p.y-d.y)*(d.key==='bow'?-2.7:2.7)
  if(p.phase==='cancel')return {...pull(s,d.key,d.origin),drag:null}
  const next=pull(s,d.key,d.origin+delta)
  return p.phase==='up'?{...next,drag:null}:next
}
const strand={layers:[{wave:'triangle',freq:[680,552],time:.16,attack:.005,release:.14,volume:.055}]}
const cue={layers:[{freq:523,time:.15,release:.14,volume:.065},{freq:784,at:.14,time:.25,release:.22,volume:.055}]}
export const work={
  id:'puppeteer',title:'The Puppeteer',type:'String theatre',theme:'night',accent:'#e4ba86',
  intro:'Pull a string to pose your puppet. Add a new move to the pose strip and rehearse its bow on stage.',
  panel:'The puppeteer’s bench',sceneLabel:'A wooden marionette worked by six control strings on a theatre stage',
  initial,restore,save,apply,tick,view,pointer,
  controls(s){
    const editing=s.mode==='edit',current=editing?s.selected:Math.round(s.position)
    const items=[{kind:'pose',key:'pose',label:'Pose strip',value:current,disabled:!editing,
      options:s.poses.map((p,i)=>({value:i,label:(i+1)+' · '+label(s,i),pose:p.pose}))}]
    if(editing){
      const value=Math.round(s.poses[s.selected].pose[s.active]*100)
      items.push({kind:'text',key:'name',label:'Pose name',value:s.poses[s.selected].name,max:17},
        {key:'active',label:'Control string',value:s.active,options:threads},
        {kind:'range',key:'amount',label:'String position',min:s.active==='head'?-100:0,max:100,value,display:(value>0&&s.active==='head'?'+':'')+value+'%'})
    }
    items.push({key:'speed',label:'Rehearsal speed',value:s.speed,options:speeds})
    return items
  },
  actions(s){
    if(s.mode==='play')return [{key:'pause',label:'Pause the rehearsal',primary:true},{key:'edit',label:'Back to editing'}]
    if(s.mode==='pause')return [{key:'continue',label:'Carry on rehearsing',primary:true},{key:'play',label:'Rehearse from the start'},{key:'edit',label:'Back to editing'}]
    return [{key:'play',label:s.finished?'Rehearse again':'Rehearse',primary:true},
      {key:'add',label:'Add a pose after',disabled:s.poses.length>=8},{key:'remove',label:'Delete this pose',disabled:s.poses.length<=2}]
  },
  metrics(s){
    const slot=s.mode==='edit'?s.selected:Math.floor(s.position)
    return [{label:'Stage',value:s.mode==='play'?'Rehearsal':s.mode==='pause'?'Paused':s.finished?'Rehearsal over':'Editing poses'},
      {label:'Pose',value:(slot+1)+' / '+s.poses.length},{label:'Rehearsal length',value:((s.poses.length-1)*beat/s.speed).toFixed(1)+' s'}]
  },
  status(s){
    if(s.mode==='pause')return 'The rehearsal is paused. Carry on from where it stopped, or edit the nearest pose.'
    if(s.mode==='play')return 'Rehearsal · '+label(s,Math.floor(s.position))+' → '+label(s,Math.min(Math.floor(s.position)+1,s.poses.length-1))
    const key=threads.find(t=>t.value===s.active).label
    const movement=s.active==='head'?'left or right':s.active==='bow'?'down to bend forward':'up to lift'
    return (s.finished?'The rehearsal is over. ':'')+'Pose '+(s.selected+1)+' · '+label(s,s.selected)+'. Pull the '+key.toLowerCase()+' string '+movement+', or set it with the slider.'
  },
  tone(key,after,before){return after===before?null:key==='play'||key==='continue'?cue:key==='add'||key==='active'?strand:null}
}
