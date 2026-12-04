// Coral Passage: who lives on the reef, where each one swims, and where the eye stands. No drawing here: the rules have a test.
// The ids are the file names of the models (public/passage/fish), which are the kit's own.
// The opening sightline is shared with the projected reef relief.
const reefWidth=16/9
const waterFov=43.6
const startEye=[0,0,6.7]
const tau=2*Math.PI
const radians=degrees=>degrees*Math.PI/180
const degrees=r=>r*180/Math.PI
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const smooth=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const mix=(a,b,k)=>a+(b-a)*k
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l)}
const wetPoint=(u,v,z)=>{
 const height=2*(startEye[2]-z)*Math.tan(radians(waterFov/2))
 return [(u-.5)*height*reefWidth,(.5-v)*height,z]
}

export const habitats={
 passage:{name:'Sunlit passage'},
 crown:{name:'Coral crown'},
 grotto:{name:'Blue grotto'},
 sand:{name:'Sand garden'},
 anemone:{name:'Anemone cove'}
}

const records=[
 ['nanyouhagi','Palette surgeonfish','passage'],
 ['kakurekumanomi','Ocellaris clownfish','anemone'],
 ['mandarin','Mandarinfish','anemone'],
 ['minokasago','Lionfish','grotto'],
 ['debasuzume','Blue green chromis','crown'],
 ['kiirohagi','Yellow tang','passage'],
 ['tatejima','Emperor angelfish','crown'],
 ['tsubameuo','Longfin batfish','passage'],
 ['royalgramma','Royal gramma','grotto'],
 ['akanehanagoi','Peach fairy basslet','crown'],
 ['honsomewake','Bluestreak cleaner wrasse','anemone'],
 ['somewake','Bicolor angelfish','grotto'],
 ['napoleon','Humphead wrasse','passage'],
 ['mongara','Clown triggerfish','grotto'],
 ['hatatate','Fire goby','sand'],
 ['fueyakko','Forcepsfish','crown'],
 ['togecho','Threadfin butterflyfish','crown'],
 ['rurisuzume','Sapphire devil damselfish','anemone'],
 ['harisenbon','Long-spine porcupinefish','grotto'],
 ['utsubo','Japanese moray eel','grotto'],
 ['chinanago','Spotted garden eel','sand'],
 ['nishikianago','Splendid garden eel','sand'],
 ['gamingchinanago','Gaming garden eel','sand']
]

export const species=records.map(([id,name,group])=>({id,name,group}))
export const actors=[]
const tracks=[]
function add(id,length,track){
 const n=actors.filter(a=>a.species===id).length+1
 const actor={key:id+'-'+n,species:id,length}
 actors.push(actor)
 tracks.push(track)
}

function guide(theta,companion){
 const a=theta-(companion ? .31 : 0)
 const ax=2.05,az=1.15
 const p=[.24+ax*Math.sin(a)+.35*Math.sin(2*a),
  -.46-.23*Math.sin(a)-.15*Math.sin(2*a)-.03*Math.sin(3*a),
  -.45+az*Math.cos(a)+.54*Math.sin(2*a)+.10*Math.sin(3*a)]
 const v=[ax*Math.cos(a)+.70*Math.cos(2*a),-.23*Math.cos(a)-.30*Math.cos(2*a)-.09*Math.cos(3*a),
  -az*Math.sin(a)+1.08*Math.cos(2*a)+.30*Math.cos(3*a)]
 if(companion){
  const bearing=Math.tanh(1.15*v[0])
  const turnRate=1.15*(1-bearing*bearing)*(-ax*Math.sin(a)-1.40*Math.sin(2*a))
  p[0]-=.70*bearing+.12*Math.sin(a*2+.8)
  p[1]+=.48+.14*(1-bearing*bearing)+.12*Math.sin(a*2+1.1)
  p[2]-=1.25+.28*Math.sin(a)
  v[0]-=.70*turnRate+.24*Math.cos(a*2+.8)
  v[1]+=-.28*bearing*turnRate+.24*Math.cos(a*2+1.1)
  v[2]-=.28*Math.cos(a)
 }
 return {p,dir:norm(v),beat:.93+.20*Math.cos(2*a-.65),bank:.13*Math.sin(a-.12)}
}
add('nanyouhagi',1.46,{kind:'guide',companion:false})
add('nanyouhagi',1.13,{kind:'guide',companion:true})

// Sheltered species patrol a territory. Horizontal and vertical excursions use
// different harmonics, so a pair never moves like a single shape being rotated.
function patrol(id,length,u,v,z,rx,ry,rz,period,phase,tempo=1){
 add(id,length,{kind:'patrol',center:wetPoint(u,v,z),rx,ry,rz,period,phase,tempo})
}
patrol('kakurekumanomi',.535,.119,.658,-.10,.21,.060,.16,12,.15,1.2)
patrol('kakurekumanomi',.332,.158,.712,.10,.18,.048,.13,15,.30,1.12)
patrol('mandarin',.93,.321,.754,-.20,.32,.045,.13,28,.29,.74)
patrol('minokasago',2.075,.894,.434,-.54,.42,.149,.27,34,3.44,.72)

// Set the opening marks in viewing space, then offset each territory by its
// starting phase. Swimmers can face either way in the very first frame.
function enter(id,length,u,v,z,rx,ry,rz,cycle,phase,tempo=1){
 patrol(id,length,u,v,z,rx,ry,rz,cycle,phase,tempo)
 const track=tracks[tracks.length-1],initial=pose(track,tracks.length-1,0)
 track.center=track.center.map((x,i)=>2*x-initial.p[i])
}
enter('kiirohagi',.70,.660,.388,-5.5,1.67,.16,.63,39,2.78)
enter('tsubameuo',.89,.215,.454,-4.9,1.16,.24,.96,52,.42,.82)
enter('tatejima',.81,.770,.326,-3.7,1.03,.16,.38,43,2.91,.80)
enter('royalgramma',.40,.737,.585,-2.4,.49,.14,.27,25,.20,1.15)
enter('akanehanagoi',.40,.329,.418,-5.1,.90,.21,.43,31,.36,1.16)
enter('honsomewake',.43,.252,.609,-.78,.46,.10,.29,21,3.36,1.20)
enter('somewake',.51,.831,.557,-2.33,.43,.19,.36,34,3.55,.94)
enter('napoleon',1.54,.280,.445,-6.2,1.28,.31,.87,66,-.39,.69)
enter('mongara',.74,.891,.652,-2.62,.61,.14,.35,47,3.41,.85)
enter('hatatate',.39,.534,.695,-3.38,.26,.083,.19,16,2.86,1.08)
enter('fueyakko',.54,.617,.369,-4.6,.64,.26,.44,32,-.28,.99)
enter('togecho',.57,.664,.451,-4.57,.76,.24,.40,39,3.50,.96)
enter('rurisuzume',.34,.181,.551,-1.42,.37,.12,.27,19,-.59,1.23)
enter('harisenbon',.85,.818,.709,-2.1,.72,.16,.29,46,2.90,.77)

const rand=i=>{const v=Math.sin(i*99.519+1.347)*3938.512;return v-Math.floor(v)}
for(let i=0;i<15;i++){
 const group=i%3
 const u=.287+.063*group+.109*rand(i+1)
 const v=.276+.035*group+.083*rand(i+27)
 const z=-4.5+1.1*rand(i+16)
 add('debasuzume',.205+.105*rand(i+39),{kind:'shoal',center:wetPoint(u,v,z),seed:rand(i+31)*tau,group})
}

// Root coordinates specify the burrow on the habitat, rather than the centre
// of the fish. The visible half-length always grows from the same point.
function burrow(id,length,u,v,z,angle,phase){
 add(id,length,{kind:'burrow',base:wetPoint(u,v,z),angle,phase})
}
burrow('chinanago',.75,.430,.750,-7.96,.53,.22)
burrow('nishikianago',.78,.570,.810,-7.23,-.55,2.3)
burrow('gamingchinanago',.66,.650,.780,-7.62,.50,4.9)
add('utsubo',1.31,{kind:'moray',base:wetPoint(.793,.552,-9.74)})

const actorForId=new Map(species.map(s=>[s.id,actors.findIndex(a=>a.species===s.id)]))
export const period=58
function pose(track,index,t){
 if(track.kind==='guide')return guide(t*tau/period,track.companion)
 if(track.kind==='burrow'){
  const {angle,base,phase}=track,sway=.059*Math.sin(t*.55+phase)+.035*Math.sin(t*.31+1.4*phase)
  const dir=norm([Math.sin(angle+sway),Math.cos(angle+sway),.12+.12*Math.cos(t*.34+phase)])
  const rise=actors[index].length*(.40+.025*Math.sin(t*.32+phase))
  return {p:base.map((v,k)=>v+dir[k]*rise),dir,beat:.45,bank:0,anchored:true}
 }
 if(track.kind==='moray'){
  const a=t*.20,dir=norm([-.90,.24+.13*Math.cos(a),.39+.22*Math.sin(a*.80)])
  const reach=.41+.14*Math.sin(a)
  return {p:track.base.map((v,k)=>v+dir[k]*reach),dir,beat:.60+.07*Math.sin(a),bank:.06,anchored:true}
 }
 if(track.kind==='shoal'){
  const {center:c,seed,group}=track
  const a=t*.167+.21*group+.105*Math.sin(seed),w=.75*t+seed
  const p=[c[0]+.93*Math.sin(a)+.08*Math.sin(w),c[1]+.21*Math.sin(a*2+.24*group)+.05*Math.sin(w*.91),
   c[2]+.46*Math.cos(a)+.13*Math.sin(w*.71)]
  const dir=norm([.155*Math.cos(a)+.06*Math.cos(w),.070*Math.cos(a*2+.24*group)+.034*Math.cos(w*.91),
   -.077*Math.sin(a)+.069*Math.cos(w*.71)])
  return {p,dir,beat:1.19+.13*Math.sin(w),bank:.15*Math.sin(a+.17*seed)}
 }
 const {center:c,rx,ry,rz,period:cycle,phase,tempo}=track
 const a=t*tau/cycle+phase,b=2*a+.4*phase+.6
 const p=[c[0]+rx*(Math.sin(a)+.085*Math.sin(b)),c[1]+ry*(.71*Math.sin(b)+.29*Math.sin(a-.3)),
  c[2]+rz*(Math.cos(a)+.16*Math.sin(b))]
 const dir=norm([rx*(Math.cos(a)+.17*Math.cos(b)),ry*(1.42*Math.cos(b)+.29*Math.cos(a-.3)),
  rz*(-Math.sin(a)+.32*Math.cos(b))])
 return {p,dir,beat:tempo*(.90+.22*Math.cos(a-.67)),bank:.135*Math.sin(a)}
}

const packStart=guide(0,false).p.map((x,i)=>(x+guide(0,true).p[i])*.5)
function touring(poses,t,aspect,s){
 const a=t*tau/period
 const centre=poses[0].p.map((x,i)=>(x+poses[1].p[i])*.5)
 const dx=centre[0]-packStart[0],dz=centre[2]-packStart[2]
 const portrait=1-smooth(.70,1.25,aspect),sway=s.soft?0:1
 const side=s.orbitX,tilt=s.orbitY
 const camera=[dx*.59-.29*portrait+side*.70,.09*Math.sin(2*a)*sway+tilt*.36,
  6.7+.72*dz+.10*(1-Math.cos(a))*sway+portrait*.20]
 const look=[dx*.98-.37*portrait+side*1.72, (.24*Math.sin(a-.24)+.24*Math.sin(.24))*sway+tilt*.93,-3+.55*dz]
 const zone=dx>1.15?'grotto':dx<-.95?'anemone':dz<-1.52?'sand':dz<-.84?'crown':'passage'
 return {camera,look,fov:(waterFov+portrait*12)/s.zoom,zone}
}

function closeup(track,index,pose,aspect,s){
 const {p,dir}=pose
 const base=norm([startEye[0]-p[0],startEye[1]-p[1],startEye[2]-p[2]])
 const portrait=1-smooth(.63,1.36,aspect)
 const side=s.orbitX,tilt=s.orbitY
 const isEel=track.kind==='burrow'
 // Keep the lens on the clear-water side of the subject. A restrained
 // telephoto view preserves the framing of the surrounding reef.
 const axis=norm([base[0]*.67+side*.23,base[1]*.72+tilt*.18,base[2]])
 const dot=axis.reduce((v,n,k)=>v+n*dir[k],0)
 const broadside=Math.sqrt(Math.max(0,1-dot*dot))
 const width=actors[index].length*Math.max(.50,broadside)
 const frameWidth=width/mix(.31,.53,portrait)/s.zoom
 const preferredFov=mix(28,36,portrait)
 const distance=Math.max(1.9,frameWidth/(2*aspect*Math.tan(radians(preferredFov/2))))
 const fov=clamp(degrees(2*Math.atan(frameWidth/(2*aspect*distance))),8,55)
 const camera=p.map((x,i)=>x+distance*axis[i])
 return {camera,look:[p[0]+(isEel?0:dir[0]*actors[index].length*.075),p[1]+.015*actors[index].length,p[2]],fov,
  zone:species.find(row=>row.id===actors[index].species).group}
}

export function sample(time,options={}){
 const t=Number.isFinite(time)?time:0
 const aspect=clamp(options.aspect||reefWidth,.3,4.8)
 const s={soft:!!options.soft,orbitX:clamp(options.orbitX||0,-1,1),orbitY:clamp(options.orbitY||0,-1,1),zoom:clamp(options.zoom||1,.70,1.55)}
 const poses=tracks.map((track,index)=>pose(track,index,t))
 const focusIndex=actorForId.get(options.selected)??-1
 const lens=focusIndex<0?touring(poses,t,aspect,s):closeup(tracks[focusIndex],focusIndex,poses[focusIndex],aspect,s)
 return {...lens,poses,focusIndex,zoneName:habitats[lens.zone].name}
}
