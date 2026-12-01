import { tubPoint } from './art.js'

const limit=72
const palette=[
  {value:0,label:'Navy',color:'#1d4451'},{value:1,label:'Turquoise',color:'#438f8a'},
  {value:2,label:'Coral',color:'#d0735e'},{value:3,label:'Gold',color:'#c4a256'},
  {value:4,label:'Cream',color:'#edddbb'},{value:5,label:'Plum',color:'#84506a'}
]
const tools=[{value:1,label:'Dropper'},{value:2,label:'Awl'},{value:3,label:'Comb'}]
const directions=[{value:0,label:'Right'},{value:1,label:'Up'},{value:2,label:'Left'},{value:3,label:'Down'}]
const directionsX=[1,0,-1,0],directionsY=[0,1,0,-1]
const defaults={tool:1,color:2,width:9,x:50,y:50,direction:0,cursor:false,seed:7,paper:false}
const lohi=(v,a,b)=>Math.max(a,Math.min(b,v))
function number(value,a,b,otherwise){
  return Number.isFinite(value)?lohi(Math.round(value),a,b):otherwise
}
function newDocument(){
  const field=new Float32Array(32*32*4)
  const pictures=Array.from({length:2},()=>({a:[0,0,0,0],b:[0,0,0,0],c:[0,0,0,0],field,revision:0}))
  return {field,pictures,frames:[{},{}],marks:[],count:0,xy:[0,0],drag:{active:false}}
}
function write(d,type,x,y,radius,color,dx,dy,spacing){
  if(d.count>=limit)return -1
  const index=d.count++,o=index*8,field=d.field
  field[o]=type;field[o+1]=x;field[o+2]=y;field[o+3]=radius
  field[o+4]=color;field[o+5]=dx;field[o+6]=dy;field[o+7]=spacing
  return index
}
function motif(d){
  const drops=[
    [.10,.24,.25,0],[.29,.73,.31,1],[.60,.25,.32,0],[.85,.74,.31,1],[.93,.22,.24,3],
    [.06,.71,.21,3],[.27,.27,.20,2],[.52,.75,.25,3],[.74,.46,.23,2],
    [.13,.49,.19,1],[.39,.55,.19,0],[.69,.83,.19,0],[.91,.43,.17,0],
    [.27,.27,.145,4],[.27,.27,.105,0],[.27,.27,.063,2],
    [.52,.75,.14,4],[.52,.75,.092,1],[.52,.75,.052,2],
    [.74,.46,.14,3],[.74,.46,.093,0],[.74,.46,.055,4],
    [.11,.49,.11,4],[.11,.49,.065,2],[.88,.20,.092,1],[.39,.55,.083,3]
  ]
  d.marks.push(0)
  for(const [x,y,r,c] of drops)write(d,1,x,y,r,c,0,0,0)
  write(d,3,.04,.38,.16,0,.81,.19,.075)
  write(d,3,.95,.74,.15,0,-.76,-.12,.075)
  write(d,2,.37,.19,.13,0,.05,.51,.08)
  write(d,2,.72,.78,.14,0,-.06,-.49,.08)
}
function initial(){const doc=newDocument();motif(doc);return {...defaults,doc,revision:0,previous:null}}
function serialize(d){
  return {ops:Array.from(d.field.subarray(0,d.count*8)),marks:[...d.marks]}
}
function unpack(data){
  if(!data||!Array.isArray(data.ops)||data.ops.length%8||data.ops.length>limit*8)return null
  const d=newDocument()
  for(let i=0;i<data.ops.length;i+=8){
    const p=data.ops.slice(i,i+8)
    if(!p.every(Number.isFinite)||!Number.isInteger(p[0])||p[0]<1||p[0]>3||p[1]<0||p[1]>1||p[2]<0||p[2]>1||
      p[3]<=0||p[3]>.5||!Number.isInteger(p[4])||p[4]<0||p[4]>5||Math.abs(p[5])>1||Math.abs(p[6])>1||p[7]<0||p[7]>.5)return null
    write(d,...p)
  }
  if(d.count){
    d.marks=Array.isArray(data.marks)?data.marks.filter((x,i,a)=>Number.isInteger(x)&&x>=0&&x<d.count&&(i===0||x>a[i-1])):[]
    if(d.marks[0]!==0)d.marks.unshift(0)
  }
  return d
}
function save(s){
  const {tool,color,width,x,y,direction,seed,paper,previous}=s
  return {tool,color,width,x,y,direction,seed,paper,previous,drawing:serialize(s.doc)}
}
function restore(data){
  const doc=unpack(data?.drawing)
  if(!doc)return initial()
  return {doc,revision:0,seed:number(data.seed,0,10000,7),paper:doc.count>0&&data.paper===true,cursor:false,
    previous:unpack(data.previous?.drawing)?data.previous:null,tool:number(data.tool,1,3,1),color:number(data.color,0,5,2),
    width:number(data.width,3,18,9),x:number(data.x,5,95,50),y:number(data.y,5,95,50),direction:number(data.direction,0,3,0)}
}
// Alternate two preallocated envelopes. The GPU texture and the gesture sample
// storage keep their identity through pointer moves; revision signals new data.
function refresh(s){
  const next=s.doc.frames[s===s.doc.frames[0]?1:0]
  Object.assign(next,s)
  next.revision=s.revision+1
  return next
}
function begin(s,x,y){
  const d=s.doc,g=d.drag
  if(d.count>=limit)return false
  g.active=true;g.start=d.count;g.segment=-1;g.x=x;g.y=y;g.lastX=x;g.lastY=y
  if(s.tool!==1)return false
  d.marks.push(d.count)
  write(d,1,x,y,s.width/100,s.color,0,0,0)
  return true
}
function stroke(s,x,y,end){
  const d=s.doc,g=d.drag
  if(!g.active||s.tool===1)return false
  const dx=x-g.x,dy=y-g.y,length=Math.hypot(dx,dy)
  if(length<.012||!end&&Math.hypot(x-g.lastX,y-g.lastY)<.008)return false
  if(g.segment<0){
    if(d.count>=limit)return false
    if(d.count===g.start)d.marks.push(d.count)
    g.segment=write(d,s.tool,g.x,g.y,s.width/100,s.color,dx,dy,.035+s.width*.0035)
  }else{
    const off=g.segment*8
    d.field[off+5]=dx;d.field[off+6]=dy
  }
  g.lastX=x;g.lastY=y
  if(length>.21){g.x=x;g.y=y;g.segment=-1}
  return true
}
function pointer(s,p){
  if(s.paper)return s
  const d=s.doc,g=d.drag
  if(p.phase==='cancel'){
    if(g.active&&d.count>g.start){d.count=g.start;d.marks.pop();g.active=false;return refresh(s)}
    g.active=false;return s
  }
  const pos=tubPoint(p.x,p.y,p.aspect,d.xy)
  if(p.phase==='down'){
    if(!pos)return s
    const changed=begin(s,pos[0],pos[1])
    if(!changed&&!s.cursor)return s
    const next=refresh(s);next.cursor=false;return next
  }
  if(!g.active)return s
  const changed=pos&&stroke(s,pos[0],pos[1],p.phase==='up')
  if(p.phase==='up')g.active=false
  return changed?refresh(s):s
}
function keyboard(s){
  const x=s.x/100,y=s.y/100
  const changed=begin(s,x,y)||stroke(s,lohi(x+directionsX[s.direction]*.36,0,1),lohi(y+directionsY[s.direction]*.36,0,1),true)
  s.doc.drag.active=false
  if(!changed)return s
  const next=refresh(s);next.cursor=true;return next
}
const bounds={tool:[1,3],color:[0,5],width:[3,18],x:[5,95],y:[5,95],direction:[0,3]}
function apply(s,key,value){
  if(key==='new'){
    if(!s.doc.count)return s
    return {...s,doc:newDocument(),previous:{drawing:serialize(s.doc),paper:s.paper,seed:s.seed},seed:(s.seed+1)%10001,revision:s.revision+1,cursor:false,paper:false}
  }
  if(key==='reopen'&&s.paper)return {...s,paper:false,revision:s.revision+1}
  if(s.paper)return s
  if(key==='stamp')return keyboard(s)
  if(Object.hasOwn(bounds,key)&&Number.isFinite(value)){
    const [a,b]=bounds[key]
    return {...s,[key]:number(value,a,b,s[key]),revision:s.revision+1,cursor:key==='x'||key==='y'||key==='direction'||s.cursor}
  }
  if(key==='transfer'&&s.doc.count)return {...s,paper:true,cursor:false,revision:s.revision+1}
  if(key==='undo'){
    if(s.doc.marks.length){s.doc.count=s.doc.marks.pop();s.doc.drag.active=false;return refresh(s)}
    if(s.previous){
      const doc=unpack(s.previous.drawing)
      if(doc)return {...s,doc,paper:s.previous.paper,seed:s.previous.seed,previous:null,revision:s.revision+1}
    }
  }
  return s
}
const sounds=[
  {layers:[{freq:[610,326],time:.17,attack:.005,release:.16,volume:.085},{wave:'noise',seed:29,filter:[860,430],time:.09,release:.09,volume:.037}]},
  {layers:[{wave:'noise',seed:62,filter:[690,1300],time:.19,attack:.04,release:.12,volume:.055}]},
  {layers:[{wave:'noise',seed:87,filter:[390,1590],time:.40,attack:.09,release:.20,volume:.075}]}
]
export const work={
  id:'ebru',title:'Ebru',type:'Paper and water',theme:'paper',accent:'#427d79',
  intro:'Drop paint into the tray. Draw a single line with the awl, or walk the colours together with the comb. Lay the paper on the pattern to keep your print.',
  panel:'Marbling tray',sceneLabel:'A marbling tray of colours and a sheet of handmade paper',exportLabel:'Save the picture as PNG',
  initial,save,restore,apply,pointer,
  controls(s){
    if(s.paper)return []
    const list=[{key:'tool',label:'Tool',value:s.tool,options:tools},{key:'color',label:'Paint',value:s.color,options:palette,disabled:s.tool!==1},
      {key:'width',kind:'range',label:'Tip radius',value:s.width,min:3,max:18,display:s.width+'%'},
      {key:'x',kind:'range',label:'Cursor across',value:s.x,min:5,max:95,display:s.x+'%'},
      {key:'y',kind:'range',label:'Cursor up and down',value:s.y,min:5,max:95,display:s.y+'%'}]
    if(s.tool!==1)list.push({key:'direction',label:'Stroke direction',value:s.direction,options:directions})
    return list
  },
  actions(s){
    if(s.paper)return [{key:'new',label:'Start a new tray',primary:true},{key:'reopen',label:'Edit in the tray'}]
    return [{key:'stamp',label:s.tool===1?'Drop at the cursor':s.tool===2?'Draw the awl from the cursor':'Comb from the cursor',primary:true,disabled:s.doc.count>=limit},
      {key:'undo',label:!s.doc.count&&s.previous?'Bring back the last tray':'Undo the last move',disabled:!s.doc.marks.length&&!s.previous},
      {key:'transfer',label:'Lay the paper',disabled:!s.doc.count},{key:'new',label:'Start a new tray',disabled:!s.doc.count}]
  },
  metrics(s){return [{label:'Surface',value:s.paper?'Paper':'Water'},{label:'Paint and strokes',value:s.doc.count+' / '+limit},
    {label:'Tool',value:s.paper?'Print':tools[s.tool-1].label}]},
  status(s){
    if(s.paper)return 'The print is ready. Save the picture, or go back to the tray and keep working.'
    if(s.doc.count>=limit)return 'The tray is full. Lay the paper, or undo the last move.'
    return s.tool===1?'Touch the water to drop the paint. With the keyboard, place the cursor and drop there.':'Drag a line through the water. With the keyboard, choose where the cursor is and which way to draw.'
  },
  view(s){
    const f=s.doc.pictures[s.revision%2]
    f.a[0]=s.doc.count;f.a[1]=s.color;f.a[2]=Number(s.paper);f.a[3]=s.tool
    f.b[0]=s.width/100;f.b[1]=s.seed
    f.c[0]=s.x/100;f.c[1]=s.y/100;f.c[2]=s.direction*Math.PI/2;f.c[3]=Number(s.cursor)
    f.revision=s.revision;f.clock=s.paper?0:undefined
    return f
  },
  tone(key,s){return key==='transfer'?sounds[2]:(key==='stamp'||key==='touch')?sounds[s.tool===1?0:1]:null}
}
