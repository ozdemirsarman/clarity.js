// A clinker-built survey skiff. Its six strakes and copper fastenings follow
// the flared frames, so the silhouette and the reflection are the same vessel.
import {Batch,TAU,add,mul,unit,blend,tube,profile,pebble,box} from '../seedpost/craftSolid.js'
import {toroid} from '../lantern/tugHull.js'

const wood=[.37,.175,.082], mahogany=[.25,.084,.045], pitch=[.088,.063,.049]
const brass=[.71,.446,.175], verdigris=[.14,.34,.32], copper=[.64,.282,.125], cord=[.51,.376,.20]
const metal=1, wick=2, linen=3, cable=4, glass=5
export const chimeAnchors=[[-.28,1.055,-.047],[.11,1.104,-.047],[.48,1.12,-.047]]
const bowlScale=[1.07,.94,.83]
export const lampPoint=[-.62,.673,.018]
export const bellOffset=idx=>[0,-.202*bowlScale[idx],0]
function wire(batch,pts,r,c,k=metal,sides=9){tube(batch,pts,pts.map(()=>r),c,k,sides)}
function shell(u,t,side,inside=0){
 const U=Math.abs(u),w=Math.pow(Math.max(0,1-U**2.15),.72)
 const rail=.222+.147*U**2.4+(u<0?.181:.125)*U**7
 const floor=-.152+.172*U**2.85
 const beam=(.075+.271*Math.sin(t*1.29)+.017*t)*w*(1-inside*.072)
 return [u*1.116, floor+(rail-floor)*t, side*beam]
}
function railPath(t,side,inside=0){return Array.from({length:55},(_,i)=>shell(-1+i/27,t,side,inside))}
function flutedHull(b){
 const strips=6,stations=48
 for(const side of [-1,1]){
  for(let i=0;i<strips;i++){
   const bottom=i/strips,top=(i+1)/strips
   const c=blend(mahogany,wood,.16+.12*i+.095*Math.sin(i*4.3))
   for(let k=0;k<stations;k++){
    const u0=-1+2*k/stations,u1=-1+2*(k+1)/stations
    const corners=[shell(u0,bottom,side),shell(u1,bottom,side),shell(u1,top,side),shell(u0,top,side)]
    const normal=unit([((u0+u1)*.5)**3*.76,-.64+.24*top,side])
    b.face(corners,c,0,1,null,normal)
    const ins=corners.map(p=>[p[0],p[1],p[2]*.936])
    b.face(ins,blend(c,pitch,.18),0,1,null,[-normal[0],.65,-normal[2]])
   }
   if(i>0)wire(b,railPath(bottom,side),.0052,blend(c,pitch,.51),0,5)
  }
  wire(b,railPath(.97,side),.0176,wood,0,9)
  wire(b,railPath(.964,side),.0061,brass,metal,7)
  wire(b,railPath(.78,side),.0045,copper,metal,6)
  wire(b,railPath(.72,side),.0053,verdigris,metal,6)
  for(let i=1;i<19;i++){
   const u=-1+i/10
   for(const t of [.46,.83]){
    const p=shell(u,t,side);p[2]+=side*.0037
    pebble(b,p,[.007,.007,.0048],brass,metal)
   }
  }
  for(let i=0;i<22;i++){
   const u=-.90+.082*i,points=[]
   for(let j=0;j<9;j++)points.push(shell(u,j/8,side,1.06))
   wire(b,points,.0082,pitch,0,7)
  }
 }
 for(const side of [-1,1]){
  const stem=Array.from({length:23},(_,k)=>{const a=k/22; return [side*(.93+.186*a),-.045+.315*a+.258*a*a+(side===1?-.045*a:0),.0]})
  tube(b,stem,stem.map((_,i)=>.030-.013*i/22),brass,metal,10)
 }
 // Bow scroll returning toward the lamp.
 wire(b,[[-1.111,.528,0],[-1.124,.574,0],[-1.101,.612,0],[-1.064,.619,0],[-1.045,.60,0],[-1.053,.58,0]],.012,copper)
 for(const u of [-.55,.0,.57]){
  const p=shell(u,.83,1,true),w=Math.abs(p[2])*.975
  box(b,[u*1.116,.168+.045*Math.abs(u),0],[.131,.025,2*w],blend(wood,brass,.13))
  for(const side of [-1,1])pebble(b,[u*1.116,.186+.045*Math.abs(u),side*w*.76],[.009,.004,.009],brass,metal)
 }
 box(b,[0,.018,0],[1.71,.033,.22],pitch)
}
function lantern(b){
 const [x,y,z]=lampPoint
 // Fresnel chimney, perforated crown, hoop handle, hexagonal protective cage.
 profile(b,[x,y-.154,z],[[-.036,.079,.079],[-.025,.126,.126],[-.01,.141,.141],[.007,.141,.141],[.021,.112,.112],[.032,.109,.109]],brass,metal,0,12)
 profile(b,[x,y,z],[[-.128,.075,.075],[-.103,.104,.104],[.050,.104,.104],[.112,.079,.079]], [.83,.47,.16],glass,0,12)
 for(const h of [-.10,-.075,-.05,-.025,0,.025,.05,.074,.097])toroid(b,[x,y+h,z],[0,1,0],.094+(.04-Math.abs(h))*.105,.003,[.94,.57,.22],6,24,5)
 profile(b,[x,y,z],[[.102,.081,.081],[.113,.136,.136],[.128,.143,.143],[.139,.123,.123],[.160,.108,.108],[.207,.066,.066],[.214,.054,.054],[.221,.048,.048],[.231,.017,.017]],copper,metal,0,12)
 for(let j=0;j<6;j++){
  const a=TAU*j/6,cs=Math.cos(a),sn=Math.sin(a)
  wire(b,[[x+cs*.106,y-.137,z+sn*.106],[x+cs*.130,y-.118,z+sn*.130],[x+cs*.125,y+.086,z+sn*.125],[x+cs*.113,y+.117,z+sn*.113]],.006,brass)
 }
 profile(b,[x,y-.018,z],[[-.09,.03,.03],[-.05,.04,.04],[.018,.034,.034],[.092,.007,.007]], [1,.78,.35],wick)
 toroid(b,[x,y+.255,z],[0,0,1],.034,.006,brass)
 const chainBot=y+.289
 for(let j=0;j<4;j++)toroid(b,[x,chainBot+.028*j,z],j%2?[1,0,0]:[0,0,1],.017,.0038,brass,metal,12,6)
}
function rig(b){
 const upright=[[-.80,.22,-.061],[-.835,.41,-.061],[-.833,.665,-.061],[-.805,.901,-.061],[-.744,1.026,-.061],[-.645,1.103,-.061],[-.489,1.142,-.061],[-.22,1.167,-.061],[.14,1.184,-.061],[.47,1.176,-.061],[.68,1.139,-.061],[.727,1.10,-.061],[.706,1.067,-.061],[.669,1.079,-.061]]
 tube(b,upright,upright.map((_,i)=>.029-.017*i/(upright.length-1)),wood,0,13)
 wire(b,upright.map(([x,y,z])=>[x,y-.004,z+.018]),.0054,brass)
 const loop=[[-.95,.249,0],[-.91,.46,-.042],[-.874,.528,-.06],[-.837,.541,-.06]]
 wire(b,loop,.011,copper)
 for(let j=0;j<8;j++)toroid(b,[-.831,.34+j*.021,-.06],[0,1,0],.029,.004,cord,cable,14,6)
 wire(b,[[-.70,.27,-.192],[-.745,.546,-.106],[-.805,.932,-.061]],.006,cord,cable)
 wire(b,[[-.79,.27,.151],[-.815,.633,.004],[-.804,.926,-.061]],.005,cord,cable)
 // Hanging pitches use distinct bell lengths and visibly different engraved bands.
 for(const p of chimeAnchors)wire(b,[[p[0],1.166,-.061],p],.0058,brass)
 wire(b,[[-.661,1.10,-.061],[-.634,1.054,.018],[-.619,1.045,.018]],.0098,brass)
}
function accessories(b){
 // A braided coil, weathered paddle with a real blade, an instrument case, and folded cloth.
 const rope=[]
 for(let j=0;j<=150;j++){
  const a=.31*j,rad=.035+.00064*j
  rope.push([.51+rad*Math.cos(a)*1.14,.167+.0025*Math.sin(j*1.14),.028+rad*.77*Math.sin(a)])
 }
 wire(b,rope,.007,cord,cable,7)
 wire(b,[[.60,.17,.055],[.701,.161,.13],[.75,.191,.148],[.805,.227,.15],[.91,.27,.12]],.007,cord,cable)
 box(b,[.25,.167,-.10],[.26,.129,.19],mahogany,0,-.14)
 for(const x of [.17,.33])box(b,[x,.2335,-.1],[.020,.007,.179],copper,metal,-.14)
 for(let j=0;j<5;j++){
  const verts=Array.from({length:17},(_,i)=>{const u=i/16; return [-.41+.27*u,.200+.023*Math.sin(u*3.14)**2+.014*Math.cos(j*2.7+u*2),-.145+j*.027+.011*Math.sin(u*6+j)]})
  tube(b,verts,verts.map(()=>.024),blend([.23,.33,.29],[.42,.40,.28],.13*j),linen,10)
 }
 const shaft=[[-.45,.27,-.22],[-.18,.238,-.07],[.27,.25,.13],[.61,.297,.28],[.86,.30,.406],[1.13,.288,.541]]
 wire(b,shaft,.013,wood,0,9)
 const paddle=[[.87,.306,.401],[.91,.296,.389],[1.17,.275,.468],[1.30,.263,.548],[1.32,.261,.596],[1.276,.265,.622],[1.16,.275,.58],[.975,.299,.479]]
 b.face(paddle,blend(wood,brass,.13),0,1,null,[.03,.96,.20]);wire(b,[shaft[4],shaft[5],[1.29,.27,.579]],.008,mahogany,0,6)
}
export function makeHull(){
 const b=new Batch();flutedHull(b);rig(b);lantern(b);accessories(b);return b.geometry()
}
export function makeBell(i){
 const b=new Batch(),s=bowlScale[i],top=0
 const levels=[[-.265,.078],[-.262,.095],[-.249,.102],[-.238,.098],[-.227,.085],[-.205,.070],[-.171,.061],[-.116,.055],[-.090,.048],[-.077,.034],[-.072,.014]]
 profile(b,[0,top,0],levels.map(([y,r])=>[y*s,r*s,r*s]),blend(brass,copper,i*.20),metal,.075,28)
 // Under the rolled lip one sees a dark throat around the clapper.
 profile(b,[0,0,0],[[-.263*s,.081*s,.081*s],[-.261*s,.014*s,.014*s]],pitch,0,0,22)
 for(const [y,r] of [[-.245,.099],[-.163,.060],[-.109,.0555]])toroid(b,[0,y*s,0],[0,1,0],r*s,.0035*s,brass,metal,24,5)
 wire(b,[[0,-.12*s,0],[0,-.275*s,0]],.007,copper)
 pebble(b,[0,-.277*s,0],[.025*s,.021*s,.025*s],brass,metal)
 wire(b,[[0,0,0],[0,-.076*s,0]],.0065,brass)
 toroid(b,[0,-.022*s,0],[0,0,1],.018*s,.0043,brass,metal,13,5)
 return b.geometry()
}
