const names=['Pier','Hill']
const colors=['#5dd8ce','#ff896d']
const capacity=4
const duration=120
const period=16
const greenTime=7
const journey=3
const arrivals=[
  {at:0,line:0,size:2},{at:0,line:1,size:3},{at:0,line:0,size:2},{at:5,line:1,size:1},
  {at:9,line:1,size:2},{at:14,line:0,size:1},{at:23,line:1,size:3},{at:27,line:0,size:2}
]
const goal=arrivals.reduce((sum,group)=>sum+group.size,0)
function initial(best=0){
  return {phase:0,elapsed:0,selected:0,speed:1,onboard:[0,0],leftAt:[-100,-100],lastSlot:[-2,-2],
    next:0,delivered:0,points:0,mistakes:0,best,notice:''}
}
function restore(saved){return initial(Number.isSafeInteger(saved?.best)&&saved.best>=0?saved.best:0)}
function gate(s,line,t=s.elapsed){
  const offset=t-line*period/2
  const slot=Math.floor(offset/period)
  const position=offset-slot*period
  const open=position<greenTime&&slot!==s.lastSlot[line]&&t-s.leftAt[line]>=journey
  return {open,slot,wait:open?0:period-position}
}
function queue(s){return arrivals.slice(s.next).filter(group=>group.at<=s.elapsed)}
function first(s){const group=arrivals[s.next];return group?.at<=s.elapsed?group:null}
function advance(s,seconds){
  const elapsed=Math.min(duration,s.elapsed+seconds)
  return elapsed>=duration?{...s,elapsed,phase:4,notice:''}:{...s,elapsed}
}
function error(s,message){return {...s,points:Math.max(0,s.points-2),mistakes:s.mistakes+1,notice:message}}
function board(s){
  const group=first(s)
  if(!group)return s
  const line=s.selected
  if(s.elapsed-s.leftAt[line]<journey)return s
  if(line!==group.line)return error(s,'The points are set for the wrong line. This group is going to '+names[group.line]+'.')
  const empty=capacity-s.onboard[line]
  if(empty<group.size)return error(s,'The group has '+group.size+' people and the train has '+empty+' seats left. Send the '+names[line]+' train first.')
  const onboard=[...s.onboard]
  onboard[line]+=group.size
  return {...s,onboard,next:s.next+1,notice:group.size+' passengers boarded the '+names[line]+' train.'}
}
function dispatch(s){
  const line=s.selected,count=s.onboard[line],signal=gate(s,line)
  if(!count)return s
  if(!signal.open)return error(s,'The signal is still red. Skip to the next move to wait for the departure.')
  const onboard=[...s.onboard],leftAt=[...s.leftAt],lastSlot=[...s.lastSlot]
  onboard[line]=0
  leftAt[line]=s.elapsed
  lastSlot[line]=signal.slot
  const delivered=s.delivered+count,full=count===capacity
  let points=s.points+count*5+(full?4:0)
  const notice='The '+names[line]+' train left with '+count+' passengers.'+(full?' Full train +4.':'')
  if(delivered===goal)points+=Math.ceil(duration-s.elapsed)+(s.mistakes===0?10:0)
  return {...s,onboard,leftAt,lastSlot,delivered,points,notice,phase:delivered===goal?3:1,best:delivered===goal?Math.max(points,s.best):s.best}
}
function nextEvent(s){
  const upcoming=arrivals.find(group=>group.at>s.elapsed+.001)
  const signal=gate(s,s.selected)
  const timeToSignal=signal.open?period-(s.elapsed-s.selected*period/2-signal.slot*period):signal.wait
  const turnaround=s.leftAt[s.selected]+journey-s.elapsed
  const seconds=Math.min(upcoming?upcoming.at-s.elapsed:Infinity,timeToSignal,turnaround>.001?turnaround:Infinity,duration-s.elapsed)
  return {...advance(s,seconds),notice:''}
}
function apply(s,key,value){
  if(key==='start'&&s.phase===0)return {...s,phase:1}
  if(key==='again'&&(s.phase===3||s.phase===4))return {...initial(s.best),phase:1}
  if(key==='speed'&&(value===1||value===2))return {...s,speed:value}
  if(key==='pause'&&s.phase===1)return {...s,phase:2}
  if(key==='resume'&&s.phase===2)return {...s,phase:1}
  if(s.phase!==1)return s
  if(key==='route'&&(value===0||value===1))return {...s,selected:value,notice:''}
  if(key==='board')return board(s)
  if(key==='depart')return dispatch(s)
  if(key==='wait')return nextEvent(s)
  return s
}
function tick(s,dt){return s.phase===1&&dt>0?advance(s,dt*s.speed):s}
function clock(seconds){
  const n=Math.ceil(seconds)
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
function head(s){
  const group=first(s)
  return group?names[group.line]+' · '+group.size+(group.size===1?' person':' people'):s.next===arrivals.length?'Queue empty':'Waiting for a group'
}
function indicator(s){
  const signal=gate(s,s.selected)
  return signal.open?'Clear to depart':'Departure in '+Math.ceil(signal.wait)+' s'
}
function status(s){
  if(s.phase===0)return 'The first group is going to Pier. Start the shift and board the two passengers at platform 1.'+(s.best?' Best shift: '+s.best+' points.':'')
  if(s.phase===2)return 'The shift is paused.'
  if(s.phase===3)return 'All 16 passengers got where they were going. '+s.points+' points · Best '+s.best+' points.'+(s.mistakes===0?' No mistakes +10.':'')
  if(s.phase===4)return 'The shift is over. '+s.delivered+' / '+goal+' passengers arrived. '+s.points+' points.'
  return (s.notice?s.notice+' ':'')+names[s.selected]+' · '+indicator(s)+' · '+s.points+' points.'
}
const speedOptions=[{value:1,label:'Normal'},{value:2,label:'Fast'}]
function controls(s){return [
  {key:'route',label:'Points / platform',value:s.selected,disabled:s.phase!==1,options:names.map((name,i)=>({value:i,label:(i+1)+' · '+name+' '+s.onboard[i]+'/'+capacity,color:colors[i]}))},
  {key:'speed',label:'Shift speed',value:s.speed,options:speedOptions,disabled:s.phase>=3}
]}
function actions(s){
  if(s.phase===0)return [{key:'start',label:'Start the shift',primary:true}]
  if(s.phase===2)return [{key:'resume',label:'Resume the shift',primary:true}]
  if(s.phase>=3)return [{key:'again',label:'New shift',primary:true}]
  return [
    {key:'board',label:'Board the next group',primary:!!first(s),disabled:!first(s)||s.elapsed-s.leftAt[s.selected]<journey},
    {key:'depart',label:'Send the '+names[s.selected]+' train',disabled:!s.onboard[s.selected]},
    {key:'wait',label:'Skip to the next move'},{key:'pause',label:'Pause'}
  ]
}
function view(s){
  const field=new Uint8Array(32*32*4)
  const groups=queue(s)
  groups.forEach((g,i)=>{
    const offset=i*4
    field[offset]=g.line===0?128:255
    field[offset+1]=Math.round(g.size*255/4)
    field[offset+2]=g.at?Math.min(255,Math.round(255*Math.max(0,1-(s.elapsed-g.at)/1.5))):0
    field[offset+3]=i===0?255:0
  })
  return {clock:s.elapsed,a:[s.selected,s.phase,s.elapsed,duration],
    b:[...s.onboard,...s.leftAt.map(time=>Math.max(0,1-(s.elapsed-time)/journey))],
    c:[first(s)?.line??-1,groups.reduce((sum,g)=>sum+g.size,0),Number(gate(s,0).open),Number(gate(s,1).open)],field}
}
const bell=(freq,at=0,time=.21,volume=.11)=>({freq,at,time,volume,attack:.004,release:time-.01})
const sounds={
  start:{layers:[bell(587),bell(880,.16)]},
  board:{layers:[bell(830,.0,.10,.085),bell(1174,.08,.14,.07)]},
  depart:{layers:[bell(784),bell(523,.20),{wave:'noise',filter:[350,1450],at:.23,time:.42,attack:.12,release:.24,volume:.08,seed:306}]},
  error:{layers:[bell(219,0,.10,.08),bell(196,.11,.13,.07)]},
  finish:{layers:[bell(523),bell(659,.14),bell(784,.28),bell(1046,.44,.42,.10)]}
}
export const work={
  id:'interchange', title:'Interchange',type:'Metro dispatch game',theme:'night',accent:'#66d7c7',
  intro:'Get 16 passengers onto the Pier and Hill lines in two minutes. Send the four-seat trains while their signal is green.',
  panel:'Dispatch desk',sceneLabel:'An underground interchange where the Pier and Hill trains wait',
  initial,restore,save:s=>({best:s.best}),apply,tick,controls,actions,status,view,
  pointer(s,p){
    if(p.phase!=='down'||s.phase!==1||p.y<.26||p.y>.65)return s
    if(p.x>=.12&&p.x<=.39)return apply(s,'route',0)
    if(p.x>=.61&&p.x<=.88)return apply(s,'route',1)
    return s
  },
  metrics:s=>[{label:'Next group',value:head(s)},{label:'Arrived',value:s.delivered+' / '+goal},{label:'Time left',value:clock(duration-s.elapsed)}],
  tone(key,after,before){
    if(after===before)return null
    if(after.mistakes>before.mistakes)return sounds.error
    if(after.phase===3&&before.phase!==3)return sounds.finish
    return sounds[key]||(key==='again'?sounds.start:null)
  }
}
