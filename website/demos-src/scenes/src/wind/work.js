import { profiles } from './profiles.js'

// Dynamic pressure q = ½ρv² (NASA Glenn, The Lift Equation).
const airDensity=1.225
const modes=[{value:0,label:'Smoke'},{value:1,label:'Pressure'}]
const defaultSettings={profile:1,angle:6,speed:18,mode:0}
function limits(x,min,max){
  return Math.min(max,Math.max(min,x))
}
function readSetting(value,key,min,max){
  return Number.isFinite(value)?limits(Math.round(value),min,max):defaultSettings[key]
}
function settings(s){
  return {profile:readSetting(s?.profile,'profile',0,2),angle:readSetting(s?.angle,'angle',-15,24),
    speed:readSetting(s?.speed,'speed',5,40),mode:readSetting(s?.mode,'mode',0,1)}
}
function validPoint(p){return p&&Object.keys(defaultSettings).every(k=>Number.isFinite(p[k]))?settings(p):null}
function initial(){return {...defaultSettings,A:null,B:null}}
function restore(s){return {...settings(s),A:validPoint(s?.A),B:validPoint(s?.B)}}
export function measure(s){
  const p=profiles[s.profile]
  const relative=s.angle-p.zeroLift
  const magnitude=Math.abs(relative)
  const excess=magnitude-p.stall
  // The post-stall branch is continuous with the attached branch at its peak.
  const liftMagnitude=excess<=0?p.slope*magnitude:p.slope*p.stall*(.62+.38*Math.exp(-excess/4.5))
  const cl=Math.sign(relative)*liftMagnitude
  const separation=limits((excess+2)/9,0,1)
  const cd=p.baseDrag+.033*cl*cl+.29*separation*separation
  return {cl,cd,separation,stalled:excess>0,ratio:cl/cd,q:.5*airDensity*s.speed*s.speed}
}
function apply(s,key,value){
  if(Object.hasOwn(defaultSettings,key)&&Number.isFinite(value))return {...s,...settings({...s,[key]:value})}
  if(key==='A'||key==='B')return {...s,[key]:settings(s)}
  if(key==='recallA'&&s.A)return {...s,...s.A}
  if(key==='recallB'&&s.B)return {...s,...s.B}
  if(key==='clear'&&(s.A||s.B))return {...s,A:null,B:null}
  return s
}
function number(v,places){return v.toFixed(places)}
function signed(v,places=0){const rounded=Number(v.toFixed(places));return (rounded>0?'+':'')+number(rounded,places)}
function snapshot(label,p){
  return {label:label+' · '+profiles[p.profile].label,value:signed(p.angle)+'° · '+p.speed+' m/s · CL '+number(measure(p).cl,2)}
}
function status(s){
  const {stalled,separation}=measure(s)
  const condition=stalled?'Stall · The flow leaves the wing.':separation>0?'Near the critical angle · The wake is widening.':'Attached flow · The air follows the wing.'
  const flow=s.mode===1?condition+' Ice blue is low pressure, coral is high.':condition
  if(s.A&&s.B)return flow+' Go back to either measurement to compare settings A and B.'
  if(s.A||s.B)return flow+' Change a setting and record the other measurement.'
  return flow+' Record this as A, then change the angle of attack.'
}
const windTests=[470,800,1280,1750].map((hz,i)=>({layers:[
  {wave:'noise',seed:612+i,time:.45,attack:.08,release:.26,volume:.045+i*.014,filter:[hz,hz*1.15],highpass:140}
]}))
const stamp={layers:[{freq:523,time:.09,attack:.005,release:.08,volume:.06},{freq:784,at:.08,time:.13,attack:.004,release:.12,volume:.05}]}
export const work={
  id:'wind-tunnel',title:'Wind Tunnel',type:'Flow laboratory',theme:'night',accent:'#9cdace',
  intro:'Change the wing section, the angle of attack and the speed. In this qualitative model, take two measurements and compare lift and drag.',
  panel:'Test rig',sceneLabel:'Air flowing round a wing section, traced in smoke and pressure',
  initial,save:s=>s,restore,apply,status,
  controls:s=>[
    {key:'profile',label:'Wing section',value:s.profile,options:profiles},
    {key:'angle',kind:'range',label:'Angle of attack',min:-15,max:24,value:s.angle,display:signed(s.angle)+'°'},
    {key:'speed',kind:'range',label:'Air speed',min:5,max:40,value:s.speed,display:s.speed+' m/s'},
    {key:'mode',label:'Flow view',value:s.mode,options:modes}
  ],
  actions(s){
    const list=[{key:'A',label:'Record measurement A',primary:!s.A},{key:'B',label:'Record measurement B',primary:!!s.A&&!s.B}]
    if(s.A)list.push({key:'recallA',label:'Back to settings A'})
    if(s.B)list.push({key:'recallB',label:'Back to settings B'})
    if(s.A||s.B)list.push({key:'clear',label:'Clear the measurements'})
    return list
  },
  metrics(s){
    const m=measure(s)
    const values=[{label:'Lift CL',value:number(m.cl,2)},{label:'Drag CD',value:number(m.cd,3)},
      {label:'Lift / drag',value:number(m.ratio,1)},{label:'Dynamic pressure · ρ 1.225 kg/m³',value:Math.round(m.q)+' Pa'}]
    if(s.A)values.push(snapshot('A',s.A))
    if(s.B)values.push(snapshot('B',s.B))
    if(s.A&&s.B)values.push({label:'ΔCL · B − A',value:signed(measure(s.B).cl-measure(s.A).cl,2)})
    return values
  },
  view(s){
    const m=measure(s)
    return {a:[s.profile,s.angle,s.speed,s.mode],b:[m.separation,m.cl,m.cd,s.A?1:0],
      c:[s.A?.angle??0,s.A?.profile??0,s.A?measure(s.A).cl:0,s.B?1:0]}
  },
  tone(key,s,before){
    if(key==='A'||key==='B')return stamp
    const band=speed=>limits(Math.floor((speed-5)/9),0,3)
    if(key==='speed'&&band(s.speed)!==band(before.speed))return windTests[band(s.speed)]
    if(key==='angle'&&measure(s).stalled&&!measure(before).stalled)return windTests[2]
    return null
  }
}
