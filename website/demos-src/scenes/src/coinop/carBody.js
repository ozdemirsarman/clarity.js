// The coupe's sheet metal is lofted over longitudinal body stations. The flanks are
// cut at the wheel openings, leaving actual volume for the tires and wheel wells.
import {Batch,TAU,unit,cross,delta,tube,pebble} from '../seedpost/craftSolid.js'
import {box} from '../lantern/harbourShade.js'
export {Batch,TAU,unit,cross,delta,pebble,box}
export const kind={paint:0,bright:1,rubber:2,glass:3,inside:4,head:5,tail:6,amber:7,alloy:8,plate:9,marker:10}
export const colours={
 paint:[.158,.255,.315],flank:[.127,.215,.273],inset:[.070,.119,.148],mouth:[.015,.024,.036],
 chrome:[.52,.58,.62],dull:[.27,.295,.31],black:[.025,.033,.044],tyre:[.035,.040,.048],blackwall:[.022,.026,.033],
 glass:[.041,.081,.115],badge:[.82,.79,.69],leather:[.075,.073,.079],lamp:[.73,.73,.60],red:[.56,.025,.035],amber:[.7,.30,.07]
}
export const rod=(m,points,r,c,k=kind.bright,n=7)=>tube(m,points,points.map(()=>r),c,k,n)
export function ellipse(m,p,u,v,ru,rv,r,c,k,segments=36){
 const pts=Array.from({length:segments+1},(_,i)=>{
   const a=TAU*i/segments
   return p.map((x,j)=>x+u[j]*ru*Math.cos(a)+v[j]*rv*Math.sin(a))
 })
 rod(m,pts,r,c,k,7)
}
export function facet(m,points,col,k,out){
 let n=unit(cross(delta(points[1],points[0]),delta(points.at(-1),points[0])))
 if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0)n=n.map(v=>-v)
 m.face(points,col,k,1,null,n)
}
export function patch(m,us,vs,sample,expected,col,k){
 let prev
 for(const u of us){
   const row=vs.map(v=>{
    const p=sample(u,v),h=.0001
    const n=unit(cross(delta(sample(u+h,v),sample(u-h,v)),delta(sample(u,v+h),sample(u,v-h))))
    const out=expected(p)
    if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0)for(let i=0;i<3;i++)n[i]*=-1
    return m.vertex(p,n,col,k,1,u,v)
   })
   if(prev)for(let i=1;i<vs.length;i++)m.index.push(prev[i-1],row[i-1],row[i],prev[i-1],row[i],prev[i])
   prev=row
 }
}
export const steps=(from,to,n)=>Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
const stations=[
 // x, outer flank, fender crown, hood/trunk crown
 [-2.244,.755,.653,.693],[-2.180,.824,.704,.724],[-2.014,.857,.733,.733],
 [-1.70,.889,.753,.741],[-1.38,.904,.770,.75],[-.98,.876,.787,.779],
 [-.60,.845,.802,.814],[-.27,.843,.813,.799],[.15,.845,.815,.792],
 [.56,.862,.817,.803],[.82,.898,.835,.812],[1.04,.914,.87,.823],
 [1.38,.912,.874,.836],[1.75,.889,.867,.831],[2.08,.866,.851,.811],[2.24,.820,.832,.801],
]
function station(x,index){
 const i=stations.findIndex(p=>p[0]>x)
 if(i===0)return stations[0][index]
 if(i<0)return stations.at(-1)[index]
 const a=stations[i-1],b=stations[i]
 return a[index]+(b[index]-a[index])*(x-a[0])/(b[0]-a[0])
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
const wheelbase=[-1.37,1.37],axleY=.319,rArch=.361
function bottom(x){
 let lower=.214+.009*Math.cos(x*1.9)
 for(const axle of wheelbase){
  const offset=x-axle
  if(Math.abs(offset)<=rArch)lower=Math.max(lower,axleY+Math.sqrt(Math.max(0,rArch*rArch-offset*offset)))
 }
 if(x< -1.91)lower+=.104*smooth((-1.91-x)/.34)
 if(x>1.85)lower+=.076*smooth((x-1.85)/.39)
 return lower
}
function sideAt(x,y,sign){
 const t=clamp((y-.20)/(station(x,2)-.20),0,1)
 const waist=.028*Math.sin(t*Math.PI)-.067*(1-t)**2-.018*smooth((t-.91)/.09)
 return sign*(station(x,1)+waist)
}
const deckAt=(x,v)=>{
 const amp=.054*(1-smooth((x+.77)/.23))+.010
 const z=v*station(x,1)*.978
 const bulge=amp*Math.exp(-(((Math.abs(v)-.79)/.155)**2))*Math.max(0,1-v*v)
 const y=station(x,3)*(1-v*v)+station(x,2)*v*v+bulge
 return [x,y,z]
}
function sheet(m){
 const xs=new Set([...steps(-2.244,2.24,84),...stations.map(p=>p[0])])
 for(const axle of wheelbase){
  for(let i=0;i<=40;i++)xs.add(axle+rArch*Math.cos(Math.PI*i/40))
  xs.add(axle-rArch-.001);xs.add(axle+rArch+.001)
 }
 const positions=[...xs].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v-a[i-1]>1e-6)
 patch(m,positions,steps(-1,1,30),deckAt,()=>[0,1,0],colours.paint,kind.paint)
 for(const s of [-1,1]){
  const side=(x,f)=>{const y=bottom(x)+(station(x,2)-bottom(x))*f;return [x,y,sideAt(x,y,s)]}
  patch(m,positions,[0,.07,.16,.30,.50,.70,.84,.93,1],side,()=>[0,0,s],colours.flank,kind.paint)
  // Raised wheel lip, its return flange and the recessed black wheelhouse.
  for(const axle of wheelbase){
   const lip=steps(0,Math.PI,36).map(a=>{const x=axle+rArch*Math.cos(a),y=axleY+rArch*Math.sin(a);return [x,y,sideAt(x,y,s)+s*.005]})
   rod(m,lip,.010,colours.paint,kind.paint)
   for(let i=1;i<lip.length;i++){
    const a=lip[i-1],b=lip[i],d=.092*s
    facet(m,[a,b,[b[0],b[1],b[2]-d],[a[0],a[1],a[2]-d]],colours.black,kind.rubber,[axle-(a[0]+b[0])*.5,-.5,0])
   }
  }
  const seam=(points,width=.0055,colour=colours.mouth,k=kind.inside)=>rod(m,points.map(([x,y])=>[x,y,sideAt(x,y,s)+s*.005]),width,colour,k)
  seam([[-.64,.79],[-.625,.66],[-.57,.38],[-.49,.284],[-.41,.270],[.65,.266],[.736,.303],[.775,.49],[.791,.706],[.819,.821]])
  // One chrome spear runs the length of the flank above the wheel openings.
  seam([[-2.06,.700],[-1.2,.712],[.4,.716],[1.6,.712],[2.10,.700]],.0072,colours.chrome,kind.alloy)
  for(const y of [.254,.275,.290])seam([[-.97,y],[-.65,y],[.72,y],[.983,y+.032]],.006,y===.275?colours.chrome:colours.dull,kind.alloy)
  const handle=sideAt(.555,.729,s)
  rod(m,[[.51,.740,handle+s*.014],[.523,.755,handle+s*.035],[.649,.756,handle+s*.033],[.663,.744,handle+s*.008]],.012,colours.chrome)
  pebble(m,[.628,.698,handle+s*.005],[.013,.013,.013],colours.dull,kind.alloy)
  // Outline of the separate hood pressing and the cowl seam.
  const hood=steps(-2.17,-.625,31).map(x=>{const p=deckAt(x,s*.714);p[1]+=.003;return p})
  rod(m,hood,.0051,colours.mouth,kind.inside)
  const cowl=steps(-.62,.62,26).map(z=>{const p=deckAt(-.608,z/station(-.608,1));p[1]+=.004;return p})
  if(s>0)rod(m,cowl,.0048,colours.mouth,kind.inside)
 }
}
export function createBody(m){
 sheet(m)
}
