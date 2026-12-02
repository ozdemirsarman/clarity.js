import {box} from './harbourShade.js'
import {TAU,add,mul,blend,random,tube,pebble} from '../seedpost/craftSolid.js'
import {rod,disc,rope,hoop} from './harbourHouse.js'
import {landHeight,sandbars} from './harbourIsland.js'
const wood=[.46,.255,.104],timber=[.251,.145,.074],brass=[.58,.37,.13],metal=[.077,.088,.083],line=[.54,.40,.20],ivory=[.93,.85,.63],red=[.77,.062,.036]
export const harbourLamps=[[.12,1.88,1.07],[1.87,1.81,-2.01],[.12,1.78,-4.13]]
function pilings(b,x,z,cap){
 const h=cap?.85:.48
 disc(b,x,z,-.49,.108,[[0,.83],[.52,1],[h+.47,1],[h+.49,.93]],timber,2,12)
 if(!cap)return
 hoop(b,[x,.68,z],.110,.015,[.30,.28,.22],4,12)
 disc(b,x,z,.785,.126,[[0,.97],[.042,1],[.061,.93]],wood,2,12)
}
function lamp(b,[x,y,z]){
 disc(b,x,z,.54,.095,[[0,1],[.08,1],[.109,.7],[.14,.44]],metal,4,12)
 rod(b,[x,.65,z],[x,y-.30,z],.024,metal,4)
 disc(b,x,z,y-.38,.070,[[0,.8],[.045,1],[.07,.8]],brass,4)
 disc(b,x,z,y-.32,.096,[[0,.70],[.034,.92],[.070,1],[.241,.86],[.26,.72]],[.94,.72,.30],8,8)
 for(let i=0;i<4;i++){
   const a=i*TAU/4+.40
   rod(b,[x+.089*Math.cos(a),y-.29,z+.089*Math.sin(a)],[x+.080*Math.cos(a),y-.07,z+.080*Math.sin(a)],.014,metal,4)
 }
 disc(b,x,z,y-.075,.134,[[0,.82],[.018,1],[.054,.75],[.092,.24]],metal,4,8)
 pebble(b,[x,y+.025,z],[.030,.030,.030],brass,4)
}
function crate(b,x,y,z,s,yaw=0,paint=wood){
 const loc=(dx,dy,dz)=>[x+Math.cos(yaw)*dx-Math.sin(yaw)*dz,y+dy,z+Math.sin(yaw)*dx+Math.cos(yaw)*dz]
 const block=(dx,dy,dz,sx,sy,sz,c)=>box(b,loc(dx,dy,dz),[sx,sy,sz],c,2,yaw)
 block(0,s*.48,0,s*.95,s*.91,s*.92,timber)
 for(let i=0;i<4;i++){
   block(0,s*(.15+.215*i),0,s,.19*s,s,mul(paint,.80+.10*(i%3)))
   block(s*(-.36+.24*i),s*.962,0,s*.222,s*.085,s,mul(paint,.86+.06*(i%3)))
 }
 for(const u of [-1,1])for(const v of [-1,1])block(u*.445*s,s*.48,v*.49*s,s*.10,s,.062*s,paint)
 for(const v of [-1,1])rod(b,loc(-s*.44,s*.10,v*s*.52),loc(s*.44,s*.87,v*s*.52),s*.043,paint,2,4)
}
function fender(b,x,y,z){
 const ps=Array.from({length:29},(_,i)=>[x,y+Math.sin(i*TAU/28)*.18,z+Math.cos(i*TAU/28)*.18])
 tube(b,ps,ps.map(()=>.067),[.046,.059,.059],0,9)
 rope(b,[x-.12,.62,z],[x,y+.16,z],.035,.016,line)
}
function dock(b){
 const rng=random(63898),start=-4.91,stop=1.33,zrows=[-4.73,-3.11,-1.40,.23,1.16]
 for(const x of [.30,1.70])box(b,[x,.382,(start+stop)*.5],[.158,.216,stop-start],timber,2)
 for(let j=0;j<30;j++){
   const z=start+(j+.5)*(stop-start)/30,palette=blend([.35,.207,.101],[.69,.47,.235],.17+.7*rng())
   box(b,[1+.013*(rng()-.5),.49+.010*rng(),z],[1.79+.043*rng(),.11,(stop-start)/30-.013],palette,2,(rng()-.5)*.012)
   for(const x of [.26,1.74])disc(b,x,z,.551,.021,[[0,.95],[.006,1]],[.14,.13,.09],4,6)
 }
 for(const x of [.13,1.87])for(const z of zrows)pilings(b,x,z,true)
 for(const z of zrows)box(b,[1,.31,z],[2.0,.175,.136],timber,2)
 for(const x of [.12,1.88]){
   for(let i=1;i<zrows.length;i++){
     const a=zrows[i-1],c=zrows[i]
     rod(b,[x,-.067,a],[x,.373,c],.044,timber,2,6)
   }
 }
 // A short guardrail on the outside face leaves the tug's side free for mooring.
 for(let j=1;j<zrows.length;j++){
   const a=zrows[j-1],z=zrows[j]
   for(const y of [.90,.735])rope(b,[.13,y,a],[.13,y,z],y===.90?.10:.064,.018,line)
 }
 for(const z of [-3.17,-.80,.82])fender(b,1.962,.215,z)
 for(const x of [.39,1.59]){
   const z=1.14
   disc(b,x,z,.545,.108,[[0,1],[.033,.99],[.046,.67],[.133,.65],[.151,.89],[.196,.84]],metal,4,12)
 }
 // Coiled hemp, spare line, tied eyes, ladder stiles, fish boxes.
 for(let j=0;j<3;j++)hoop(b,[1.49,.572+.022*j,.68],.146-j*.008,.017,line,2,22)
 rope(b,[1.63,.58,.68],[1.76,.57,.26],.015,.016,line)
 for(const z of [-.50,-.14]){
   const ps=[[1.66,.565,z],[1.83,.68,z],[2.02,.65,z],[2.055,.50,z],[2.06,-.31,z]]
   tube(b,ps,ps.map(()=>.025),brass,4,8)
 }
 for(const y of [.39,.18,-.03,-.24])rod(b,[2.06,y,-.50],[2.06,y,-.14],.022,brass,4)
 crate(b,.53,.546,-3.60,.48,-.07)
 crate(b,.51,1.019,-3.58,.35,.15,[.63,.28,.12])
 crate(b,1.36,.548,-4.32,.45,.05,[.50,.34,.125])
 for(const p of harbourLamps)lamp(b,p)
}
function parasol(b,x,z){
 const y=landHeight(x,z),h=y+1.60,r=1.05
 rod(b,[x,y-.03,z],[x,h+.05,z],.030,[.58,.32,.104],2)
 const apex=[x,h,z],n=12,P=(a,r,dy)=>[x+r*Math.cos(a),h+dy,z+r*Math.sin(a)]
 for(let j=0;j<n;j++){
   const a=TAU*j/n,c=TAU*(j+1)/n,col=j%2===0?red:ivory
   for(let k=0;k<5;k++){
     const u=k/5,v=(k+1)/5,aa=a+(c-a)*u,ab=a+(c-a)*v
     const e=t=>-.335+.028*Math.sin(t*Math.PI)
     const mid=t=>-.105+.018*Math.sin(t*Math.PI)
     b.face([apex,P(aa,r*.63,mid(u)),P(ab,r*.63,mid(v))],col,7,1,null,[Math.cos((aa+ab)/2)*.28,.94,Math.sin((aa+ab)/2)*.28])
     b.face([P(aa,r*.63,mid(u)),P(aa,r,e(u)),P(ab,r,e(v)),P(ab,r*.63,mid(v))],col,7,1,null,[Math.cos((aa+ab)/2)*.45,.85,Math.sin((aa+ab)/2)*.45])
     b.face([P(aa,r,e(u)),P(aa,r,e(u)-.06-.06*Math.sin(Math.PI*u)),P(ab,r,e(v)-.06-.06*Math.sin(Math.PI*v)),P(ab,r,e(v))],mul(col,.91),7,1,null,[Math.cos((aa+ab)/2),.1,Math.sin((aa+ab)/2)])
   }
   rod(b,[x,h-.37,z],P(a,r*.74,-.218),.010,[.63,.47,.26],0,5)
 }
 pebble(b,[x,h+.04,z],[.067,.086,.067],brass,4)
 // Two canvas sling chairs under the shade.
 for(const [dx,dz,yaw] of [[.37,.22,.32],[-.42,.37,-.20]]){
  const trans=(u,v,w)=>[x+dx+u*Math.cos(yaw)-w*Math.sin(yaw),y+v,z+dz+u*Math.sin(yaw)+w*Math.cos(yaw)]
  for(const side of [-1,1]){
   rod(b,trans(side*.20,.035,.24),trans(side*.20,.62,-.22),.021,wood,2)
   rod(b,trans(side*.20,.04,-.24),trans(side*.20,.28,.22),.021,wood,2)
  }
  for(let i=0;i<5;i++){
   const l=-.18+i*.072,c=i%2?[.081,.41,.33]:ivory
   b.face([trans(l,.28,.20),trans(l+.071,.28,.20),trans(l+.071,.20,-.01),trans(l,.20,-.01)],c,7,1,null,[0,1,0])
   b.face([trans(l,.20,-.01),trans(l+.071,.20,-.01),trans(l+.071,.59,-.21),trans(l,.59,-.21)],c,7,1,null,[0,.55,.78])
  }
 }
}
function beachedDory(b){
 const cx=-9.24,cz=6.26,angle=-.71,y=landHeight(cx,cz,sandbars[1])+.045
 const P=(u,v,w)=>[cx+Math.cos(angle)*u-Math.sin(angle)*w,y+v+.10*w,cz+Math.sin(angle)*u+Math.cos(angle)*w]
 const rails=[[],[]],n=15,woodA=[.45,.208,.071],staves=[.49,.27,.117]
 for(let j=0;j<=n;j++){
  const t=j/n,w=(t-.5)*2.12,r=.39*Math.pow(Math.sin(Math.PI*t),.68)+.018,up=.11*Math.pow(Math.abs(2*t-1),4)
  for(const [side,s] of [-1,1].entries())rails[side].push(P(s*r,.385+up,w))
  if(!j)continue
  const t0=(j-1)/n,w0=(t0-.5)*2.12,rr=.39*Math.pow(Math.sin(Math.PI*t0),.68)+.018,up0=.11*Math.pow(Math.abs(2*t0-1),4)
  for(const s of [-1,1])for(let k=0;k<4;k++){
   const u=k/4,v=(k+1)/4
   const tier=(t,r,w,up)=>P(s*r*(.26+.74*Math.sqrt(t)),.025+t*.36+up,w)
   b.face([tier(u,rr,w0,up0),tier(v,rr,w0,up0),tier(v,r,w,up),tier(u,r,w,up)],mul(woodA,.72+.12*k),2,1,null,[s*Math.cos(angle),.22,s*Math.sin(angle)])
   const a=tier(v,rr,w0,up0),c=tier(v,r,w,up)
   rod(b,a,c,.009,[.31,.153,.058],2,5)
  }
 }
 for(const rr of rails)tube(b,rr,rr.map(()=>.031),[.71,.43,.192],2,8)
 for(const w of [-.40,.22,.62]){
  const L=.333*(1-w*w)
  const a=P(-L,.295,w),c=P(L,.295,w)
  b.face([a,c,P(L,.295,w+.118),P(-L,.295,w+.118)],staves,2,1,null,[0,1,0])
 }
 for(let j=0;j<5;j++){const u=(j-2)*.074,bow=.66-.12*Math.abs(j-2)
  b.face([P(u-.029,.095,-bow),P(u+.029,.095,-bow),P(u+.029,.095,bow),P(u-.029,.095,bow)],mul(staves,.68+j*.06),2,1,null,[0,1,0])
 }
 rod(b,P(-.21,.37,-.77),P(.18,.40,.48),.022,wood,2)
 b.face([P(.18,.4,.47),P(.26,.398,.52),P(.31,.399,.79),P(.23,.4,.81)],wood,2,1,null,[0,1,0])
}
function bunting(b){
 const p=[-.76,2.44,-4.78],q=[1.94,2.53,-3.41]
 for(const end of [p,q]){rod(b,[end[0],.34,end[2]],end,.026,wood,2);pebble(b,end,[.056,.058,.056],brass,4)}
 const arc=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-1.20*t*(1-t),p[2]+(q[2]-p[2])*t]
 rope(b,p,q,.30,.014,line)
 const cols=[red,[.92,.53,.077],[.065,.43,.42],ivory]
 for(let j=0;j<9;j++){const t=.055+j*.104,a=arc(t),c=arc(t+.062),tip=arc(t+.040);tip[1]-=.212+(j%3)*.016;tip[2]+=.038
  b.face([a,tip,c],cols[j%4],7,1,null,[-.38,.12,.92])
 }
}
function chandlery(b){
 const beach=(x,z)=>landHeight(x,z)
 function cask(x,z,r,h){
  const y=beach(x,z)
  disc(b,x,z,y,r,[[0,.76],[.05*h,.85],[.27*h,.97],[.55*h,1],[.84*h,.92],[h,.82]],wood,2,15)
  for(const t of [.13,.50,.87])hoop(b,[x,y+t*h,z],r*(t===.50?1.006:.91),.018,metal,4,15)
  hoop(b,[x,y+h,z],r*.80,.015,brass,4,15)
 }
 cask(3.27,-6.05,.238,.53); cask(3.56,-6.29,.183,.40)
 // Fishmonger’s table under the striped blind. Split tails catch a small silver highlight.
 const x=1.20,z=-5.51,y=beach(x,z)
 for(const s of [-1,1])for(const v of [-1,1])box(b,[x+s*.41,y+.235,z+v*.20],[.056,.47,.057],timber,2)
 box(b,[x,y+.47,z],[.99,.08,.49],wood,2)
 for(const k of [-1,1])box(b,[x,y+.59,z+k*.217],[.90,.155,.033],[.64,.20,.065],2)
 for(const k of [-1,1])box(b,[x+.438*k,y+.59,z],[.029,.155,.43],[.69,.27,.10],2)
 for(let k=0;k<5;k++){
  const xx=x+(k-2)*.155,zz=z+(k%2?.014:-.025),col=k%2?[.36,.53,.47]:[.56,.63,.53]
  pebble(b,[xx,y+.625,zz],[.057,.041,.135],col,4,.26)
  const fy=y+.633
  b.face([[xx,fy,zz-.108],[xx-.064,fy,zz-.187],[xx+.078,fy,zz-.161]],col,4,1,null,[0,1,0])
 }
 // Surfboard and leash propped against the coconut tree beside the chairs.
 const o=[-3.86,beach(-3.86,-5.88),-5.88],h=1.24
 const loc=(t,w,d)=>[o[0]+w+.14*t,o[1]+t*h,o[2]+d-.19*t]
 const cuts=[0,.12,.30,.55,.76,.94,1],radius=[.065,.17,.215,.222,.18,.079,.009]
 for(let j=0;j<cuts.length-1;j++)for(let k=0;k<6;k++){
   const t=cuts[j],v=cuts[j+1],a=k/6*2-1,d=(k+1)/6*2-1,c=k===2||k===3?[.94,.80,.44]:[.054,.46,.37]
   const point=(t,r,n)=>loc(t,n*r,.047*(1-n*n))
   b.face([point(t,radius[j],a),point(t,radius[j],d),point(v,radius[j+1],d),point(v,radius[j+1],a)],c,4,1,null,[.08,.1,1])
 }
 // Hand-set paving stones connect the boot-scraper step to the landing.
 for(const [xx,zz,w,l] of [[2.37,-5.57,.35,.24],[2.13,-5.14,.32,.21],[1.81,-4.89,.29,.15]]){
  pebble(b,[xx,beach(xx,zz)+.014,zz],[w,.047,l],[.56,.46,.31],0,.33)
 }
}
export function waterfront(b){dock(b);parasol(b,-2.77,-4.82);bunting(b);beachedDory(b);chandlery(b)}
