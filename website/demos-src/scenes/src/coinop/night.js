export const forecasts=[
 {id:'rain',label:'Rain'}, {id:'storm',label:'Thunderstorm'}, {id:'sleet',label:'Sleet'}, {id:'snow',label:'Snow'},
]
export const angles=[{id:'street',label:'Street'},{id:'coupe',label:'Coupe'},{id:'skyline',label:'Skyline'},{id:'cabinet',label:'Cabinet'}]
export const gates=[0,-1,1,0,1,-1,0,1]
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const chase=(a,b,dt,k)=>b+(a-b)*Math.exp(-dt*k)
export function bestScore(value){return Number.isInteger(value)&&value>=0&&value<=gates.length?value:0}
export function openNight(best=0,soft=false){
 return {time:0,mode:'rain',view:'street',intensity:.74,wind:-.38,rain:.74,sleet:0,snow:0,storm:0,cover:0,bolt:0,
  since:14,strikes:0,thunder:0,nextStrike:Infinity,soft:!!soft,lights:0,neon:1,paused:false,orbit:0,zoom:.5,
  game:'attract',run:0,gate:0,lane:0,player:0,progress:0,hits:0,result:0,best:bestScore(best)}
}
function flash(s){
 if(s.since<3.4||s.paused)return s
 const strikes=s.strikes+1
 return {...s,strikes,since:0,bolt:s.soft?.16:.97,nextStrike:s.time+7.2+3.2*(.5+.5*Math.sin(strikes*5.14))}
}
export function command(s,id,v){
 switch(id){
 case 'weather':
  if(!forecasts.some(w=>w.id===v)||v===s.mode)return s
  return {...s,mode:v,nextStrike:v==='storm'?s.time+.85:Infinity}
 case 'strike':return s.mode==='storm'?flash(s):s
 case 'light':return {...s,lights:s.lights?0:1}
 case 'neon':return {...s,neon:s.neon?0:1}
 case 'intensity':case 'zoom':return Number.isFinite(v)?{...s,[id]:clamp(v)}:s
 case 'wind':return Number.isFinite(v)?{...s,wind:clamp(v,-1,1)}:s
 case 'orbit':return Number.isFinite(v)?{...s,orbit:clamp(v,-.78,.86)}:s
 case 'view':return angles.some(a=>a.id===v)?{...s,view:v,orbit:0}:s
 case 'pause':return {...s,paused:!s.paused}
 case 'coin':return s.game==='running'?{...s,view:'cabinet',orbit:0}:{...s,game:'running',view:'cabinet',orbit:0,paused:false,run:0,progress:0,lane:0,player:0,gate:0,hits:0,result:0}
 case 'lane':return s.game==='running'&&!s.paused&&Number.isFinite(v)?{...s,lane:clamp(s.lane+Math.sign(v),-1,1)}:s
 default:return s
 }
}
export function advance(s,delta){
 if(!Number.isFinite(delta)||delta<=0||s.paused)return s
 const dt=Math.min(delta,.16),time=s.time+dt,since=s.since+dt,i=s.intensity,r=s.mode==='rain'||s.mode==='storm'
 let n={...s,time,since,rain:chase(s.rain,r?i:0,dt,2.1),sleet:chase(s.sleet,s.mode==='sleet'?i:0,dt,1.8),
  snow:chase(s.snow,s.mode==='snow'?i:0,dt,1.65),storm:chase(s.storm,s.mode==='storm'?1:0,dt,2),
  cover:chase(s.cover,s.mode==='snow'?i:s.mode==='sleet'?.32*i:0,dt,s.mode==='snow'?.22:.32),
  bolt:Math.exp(-since*(s.soft?3.5:5.1))*(s.soft?.16:.96),thunder:s.since<.91&&since>=.91?s.strikes:s.thunder}
 if(n.mode==='storm'&&time>=n.nextStrike)n=flash(n)
 if(s.game!=='running')return n
 n.run+=dt;n.player=chase(s.player,s.lane,dt,8.7)
 const duration=2.55,progress=s.progress+dt/duration
 if(progress<1)return {...n,progress,result:Math.abs(s.result)*Math.exp(-3.7*dt)*Math.sign(s.result)}
 const pass=Math.abs(n.player-gates[s.gate])<.40,hits=s.hits+Number(pass),gate=s.gate+1,done=gate===gates.length
 return {...n,gate,hits,progress:done?1:progress-1,result:pass?1:-1,game:done?'finished':'running',best:done?Math.max(n.best,hits):n.best}
}
