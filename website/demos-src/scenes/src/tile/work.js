import { tileOnRay } from './art.js'

const motifs=[{value:0,label:'Tulip'},{value:1,label:'Carnation'},{value:2,label:'Rumi scroll'}]
const palette=[{value:0,label:'Cobalt',color:'#28588b'},{value:1,label:'Turquoise',color:'#209c9a'},{value:2,label:'Coral',color:'#c95642'}]
const glazes=[{value:0,label:'Clear',ideal:970},{value:1,label:'Satin',ideal:990},{value:2,label:'Celadon',ideal:950}]
const turns=[0,1,2,3].map(i=>({value:i,label:i*90+'°'}))
const names=['Draft','Heating','Soaking','Cooling','Fired panel']
const room=24
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const read=(x,min,max,otherwise)=>Number.isFinite(x)?clamp(Math.round(x),min,max):otherwise
const eased=t=>t*t*(3-2*t)
function firstTiles(){
  return [[2,0,0],[0,0,2],[2,1,0],[1,3,1],[0,0,0],[1,1,1],[2,3,0],[0,2,2],[2,2,0]]
    .map(([motif,turn,palette])=>({motif,turn,palette}))
}
function initial(){return {tiles:firstTiles(),selected:4,glaze:0,target:970,hold:3,elapsed:0,phase:0,lightAngle:-24,last:null,review:false}}
function design(data){
  if(!Array.isArray(data?.tiles)||data.tiles.length!==9)return null
  if(!data.tiles.every(t=>t&&Number.isInteger(t.motif)&&t.motif>=0&&t.motif<=2&&Number.isInteger(t.turn)&&t.turn>=0&&t.turn<=3&&Number.isInteger(t.palette)&&t.palette>=0&&t.palette<=2))return null
  return {tiles:data.tiles.map(t=>({motif:t.motif,turn:t.turn,palette:t.palette})),glaze:read(data.glaze,0,2,0),
    target:read(data.target,880,1060,970),hold:read(data.hold,1,5,3)}
}
function program(s){
  const heatSeconds=3.0+(s.target-880)/460,soakSeconds=.36+s.hold*.36,coolingSeconds=2.65
  return {heatSeconds,soakSeconds,coolingSeconds,total:heatSeconds+soakSeconds+coolingSeconds}
}
function sample(s){
  const {heatSeconds,soakSeconds,coolingSeconds,total}=program(s)
  const t=s.phase===0?0:s.phase===4?total:clamp(s.elapsed,0,total)
  const soak=clamp((t-heatSeconds)/soakSeconds,0,1),cool=clamp((t-heatSeconds-soakSeconds)/coolingSeconds,0,1)
  const peak=room+(s.target-room)*eased(clamp(t/heatSeconds,0,1))
  const temperature=peak-(peak-room)*eased(cool)
  // A small qualitative heat-work curve drives the fired glaze. Soaking raises
  // maturity, while cooling lowers kiln temperature without undoing the finish.
  const maturity=clamp((peak-glazes[s.glaze].ideal+12*(soak*s.hold-3))/80,-1,1)
  return {temperature:Math.round(temperature),peak:Math.round(peak),heat:(temperature-room)/(1060-room),maturity,
    quality:Math.round(100-72*Math.abs(maturity)),progress:t/total}
}
function phaseAt(s,elapsed){
  const p=program(s)
  if(elapsed>=p.total)return 4
  if(elapsed>=p.heatSeconds+p.soakSeconds)return 3
  if(elapsed>=p.heatSeconds)return 2
  return 1
}
function restore(data){
  const base=initial(),plan=design(data)
  if(!plan)return base
  const s={...base,...plan,selected:read(data.selected,0,8,4),lightAngle:read(data.lightAngle,-65,65,-24),last:design(data.last)}
  const phase=read(data.phase,0,4,0)
  s.elapsed=clamp(Number.isFinite(data.elapsed)?data.elapsed:0,0,program(s).total)
  s.phase=phase===0?0:phase===4?4:phaseAt(s,s.elapsed)
  if(s.phase===4&&!s.last)s.last=plan
  return s
}
function save(s){return {...s,review:false}}
function visible(s){return s.review?{...s,...s.last,phase:4}:s}
function quality(s){
  const m=sample(s).maturity
  return m<-.23?'Underfired':m>.23?'Overfired':'Balanced glaze'
}
function apply(s,key,value){
  if(key==='light'&&Number.isFinite(value))return {...s,lightAngle:read(value,-65,65,s.lightAngle)}
  if(s.review)return key==='back'?{...s,review:false}:s
  if(s.phase===4&&key==='edit')return {...s,phase:0,elapsed:0}
  if(s.phase!==0)return s
  if(key==='inspect'&&s.last)return {...s,review:true}
  if(key==='tile'&&Number.isInteger(value)&&value>=0&&value<9)return {...s,selected:value}
  if((key==='motif'||key==='turn'||key==='palette')&&Number.isInteger(value)&&value>=0&&value<=(key==='turn'?3:2)){
    const tiles=[...s.tiles];tiles[s.selected]={...tiles[s.selected],[key]:value}
    return {...s,tiles}
  }
  if(key==='glaze'&&Number.isInteger(value)&&value>=0&&value<3)return {...s,glaze:value}
  if(key==='target'&&Number.isFinite(value))return {...s,target:read(Math.round(value/10)*10,880,1060,s.target)}
  if(key==='hold'&&Number.isFinite(value))return {...s,hold:read(value,1,5,s.hold)}
  if(key==='fire')return {...s,phase:1,elapsed:0}
  return s
}
function tick(s,dt){
  if(s.phase<1||s.phase>3||dt<=0)return s
  const elapsed=Math.min(s.elapsed+dt,program(s).total),phase=phaseAt(s,elapsed)
  const next={...s,elapsed,phase}
  if(phase===4)next.last={tiles:s.tiles,glaze:s.glaze,target:s.target,hold:s.hold}
  return next
}
function pointer(s,p){
  if(s.phase!==0||s.review||p.phase!=='down'||!p.ray)return s
  return apply(s,'tile',tileOnRay(p.ray,view(s)))
}
function view(s){const v=visible(s);return {tiles:v.tiles,selected:v.selected,glaze:v.glaze,
  phase:v.phase,target:v.target,hold:v.hold,lightAngle:v.lightAngle,...sample(v)}}
const ceramicTap={layers:[{freq:856,time:.16,attack:.002,release:.15,volume:.073},{freq:1910,time:.08,release:.075,volume:.033}]}
const door={layers:[{wave:'noise',filter:[800,190],time:.33,attack:.044,release:.20,volume:.085,seed:84},
  {wave:'triangle',freq:[140,69],time:.17,attack:.005,release:.14,volume:.085}]}
export const work={
  id:'tile-kiln',title:'Tile Kiln',type:'Iznik pattern workshop',theme:'paper',accent:'#377784',
  intro:'Lay out the motifs of nine tiles, choose a glaze and start a quickened firing. Look at the cooled surface under a moving light.',
  panel:'Pattern and firing',sceneLabel:'An Iznik panel of nine patterned tiles in front of the kiln',exportLabel:'Save the panel as PNG',
  initial,restore,save,apply,tick,pointer,view,checkpoint:(after,before)=>after.phase===4&&before.phase!==4,
  controls(s){
    const list=[],v=visible(s)
    if(!s.review&&s.phase===0){
      const tile=s.tiles[s.selected]
      list.push({kind:'tile',key:'tile',label:'Choose a tile',value:s.selected,options:s.tiles.map((t,i)=>({value:i,label:String(i+1),tile:{...t,color:t.palette}}))},
        {key:'motif',label:'Motif',value:tile.motif,options:motifs},{key:'turn',label:'Turn',value:tile.turn,options:turns},
        {key:'palette',label:'Underglaze colour',value:tile.palette,options:palette},{key:'glaze',label:'Glaze',value:s.glaze,options:glazes},
        {kind:'range',key:'target',label:'Peak temperature',min:880,max:1060,step:10,value:s.target,display:s.target+' °C'},
        {kind:'range',key:'hold',label:'Soak',min:1,max:5,value:s.hold,display:s.hold+' / 5'})
    }
    list.push({kind:'range',key:'light',label:'Inspection light',min:-65,max:65,value:v.lightAngle,display:(v.lightAngle>0?'+':'')+v.lightAngle+'°'})
    return list
  },
  actions(s){
    if(s.review)return [{key:'back',label:'Back to the draft',primary:true}]
    if(s.phase===4)return [{key:'edit',label:'Rework the panel',primary:true}]
    if(s.phase>0)return [{key:'busy',label:names[s.phase]+'…',disabled:true}]
    const list=[{key:'fire',label:'Fire the kiln',primary:true}]
    if(s.last)list.push({key:'inspect',label:'Look at the last fired panel'})
    return list
  },
  metrics(s){
    const v=visible(s),data=sample(v)
    const list=[{label:'Kiln',value:names[v.phase]},{label:'Temperature',value:data.temperature+' °C'},
      {label:'Surface',value:v.phase===4?quality(v):glazes[v.glaze].label}]
    if(v.phase===0)list.push({label:'Tile',value:(s.selected+1)+' / 9'})
    if(v.phase>0&&v.phase<4)list.push({label:'Firing',value:Math.round(data.progress*100)+'%'})
    if(v.phase===4)list.push({label:'Peak',value:v.target+' °C'})
    return list
  },
  status(s){
    const v=visible(s)
    if(v.phase===1)return 'The kiln is heating. Tile and glaze climb together towards the peak temperature.'
    if(v.phase===2)return 'The peak temperature is reached. The glaze matures while the kiln soaks.'
    if(v.phase===3)return 'The tiles are cooling. When the kiln is back to room temperature you can inspect the panel.'
    if(v.phase===4){
      const m=sample(v).maturity
      return (s.review?'Last panel · ':'')+(m<-.23?'Underfired. The glaze stayed dry and matt.':m>.23?'Overfired. The glaze ran at the edges and the colours faded.':'A balanced glaze. Move the light to see the reflection slide over the motifs.')
    }
    return 'In this model a '+glazes[s.glaze].label.toLowerCase()+' glaze comes out balanced at '+glazes[s.glaze].ideal+' °C with a soak of 3/5.'
  },
  tone(key,after,before){return after===before?null:key==='fire'?door:key==='motif'||key==='turn'||key==='palette'?ceramicTap:null}
}
