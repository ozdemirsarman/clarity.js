import {trunk,block,random,rock,plus,times,unit,blend,TAU} from '../aerie/terrainMesh.js'
import {turf} from './harborTerrain.js'

const bark=[.076,.038,.017], willow=[.197,.101,.043],pale=[.352,.244,.112], iron=[.047,.053,.046], copper=[.52,.26,.098]
const tube=(b,points,r,c,kind=3,sides=6)=>trunk(b,points,points.map((_,n)=>Array.isArray(r)?r[n]:r),c,kind,sides)
function hoop(b,c,rx,rz,y,r,col,kind){
 const p=Array.from({length:41},(_,k)=>[c[0]+rx*Math.cos(TAU*k/40),c[1]+y,c[2]+rz*Math.sin(TAU*k/40)])
 tube(b,p,r,col,kind,6)
}
function barrel(b,c,s,rng){
 const heights=[0,.12,.47,.83,1],radius=[.65,.82,1.0,.84,.69],n=12
 for(let k=0;k<n;k++)for(let h=1;h<heights.length;h++){
  const at=(i,a)=>[c[0]+.25*s*radius[i]*Math.cos(a), c[1]+s*.52*heights[i], c[2]+.25*s*radius[i]*Math.sin(a)]
  const a=k*TAU/n,ao=(k+1)*TAU/n-.008
  b.face([at(h-1,a),at(h-1,ao),at(h,ao),at(h,a)],times(willow,.74+.26*Math.cos(k*4.3)),3,.6)
 }
 for(const h of [.105,.404])hoop(b,c,s*.217,s*.217,s*h,.016*s,iron,7)
 block(b,plus(c,[0,s*.50,0]),[s*.28,.028*s,s*.29],pale,5)
}
function postStove(b,c){
 const bronze=[.234,.113,.039],black=[.036,.036,.029]
 const base=[c[0],c[1]-.039,c[2]],p=(a,y,r)=>[base[0]+Math.cos(a)*r,base[1]+y,base[2]+Math.sin(a)*r]
 const radii=[.22,.217,.229,.230,.146,.066,.051],levels=[.00,.038,.30,.34,.432,.475,.583]
 for(let i=0;i<24;i++){
   const t=i*TAU/24,k=t+TAU/24,d=Math.atan2(Math.sin(t+.13-2.03),Math.cos(t+.13-2.03))
   for(let j=1;j<levels.length;j++){
     if(j===2&&Math.abs(d)<1.04)continue
     const col=j===1||j===3?bronze:j>4?black:[.087,.074,.055]
     b.face([p(t,levels[j-1],radii[j-1]),p(k,levels[j-1],radii[j-1]),p(k,levels[j],radii[j]),p(t,levels[j],radii[j])],col,7,.71)
   }
 }
 const forward=[Math.cos(2.03),0,Math.sin(2.03)],right=[Math.cos(.46),0,Math.sin(.46)]
 const rails=t=>plus(plus(base,times(forward,.197)),plus(times(right,t),[0,.039,0]))
 for(let k=-2;k<=2;k++){
  const v=rails(k*.061);tube(b,[v,plus(v,[0,.098,0])],[.009,.007],black,7,5)
 }
 const rim=Array.from({length:17},(_,k)=>{const a=k*Math.PI/16
  return plus(rails(.178*Math.cos(a)),[0,.127+.132*Math.sin(a),0])
 })
 tube(b,rim,.015,bronze,7,6)
 const throat=plus(base,[0,.545,0]),elbow=plus(base,[.064,.72,-.043])
 tube(b,[throat,elbow,plus(base,[.136,.77,-.18]),plus(base,[.161,1.01,-.255])],[.056,.051,.050,.046],black,7,9)
 for(const h of [.534,.568])hoop(b,base,.058,.058,h,.007,bronze,7)
 for(const sign of [-1,1])tube(b,[p(1.03+sign,.00,.16),p(1.03+sign,-.062,.204)],[.029,.039],black,7,6)
}
function dock(b,index,rng){
 const height=-.16
 for(const z of [-.31,.31])tube(b,[[.03,height-.18,z],[2.55,height-.15,z]],[.063,.088],bark,3,7)
 for(let k=0;k<18;k++){
  const x=.02+k*.153,length=.84+.054*Math.cos(k*4.)
  block(b,[x,height+rng()*.012,0],[.143,.082,length],times(willow,.64+.48*rng()),5,.012*Math.sin(k))
  if(k%2===0)for(const z of [-.322,.318])block(b,[x,height+.049,z],[.018,.012,.018],iron,6)
 }
 for(const x of [.12,1.16,2.26]){
  const z=-.386
  tube(b,[[x,height-.30,z],[x+.012,height+.44,z]], [.042,.034],bark,3,7)
  for(const h of [.29,.31,.33])hoop(b,[x,height,z],.048,.048,h,.009,pale,3)
  if(x<2){
   const points=Array.from({length:9},(_,k)=>[x+1.06*k/8,height+.315-.084*Math.sin(Math.PI*k/8),z])
   tube(b,points,.014,[.32,.235,.10],3,5)
  }
 }
 for(const z of [-.255,.255]){
  tube(b,[[.18,height-.19,z],[1.59,-1.51,z],[2.3,-.64,z]], [.048,.061,.052],bark)
 }
 // A small route board and parcel lockers give the berth a job and scale.
 const board=[1.69,.18,-.61]
 tube(b,[[1.62,-.42,-.64],[1.72,.45,-.61]],[.038,.029],bark)
 block(b,board,[.43,.21,.053],times(willow,.75),5,-.18)
 for(let k=0;k<=index;k++)block(b,[board[0]-.067*index+.134*k,board[1],board[2]+.035],[.04,.115,.012],pale,7)
}
function shell(b,index,rng){
 // The roof is one ribbed, hinged valve. It has a chalky inner lip, a dark
 // outer cuticle and radial shell growth ridges running from the umbo.
 const c=[3.52,-.19,-1.12],n=47,m=22
 const pos=(t,s,underside=false)=>{
  const angle=(t-.5)*Math.PI,rad=Math.cos(angle),dir=Math.sin(angle)
  const x=1.47*2*dir*rad*s*(1+.09*dir)+.19*rad*rad*s
  const z=2.05*rad*rad*s
  const ribs=(.021*Math.sin(49*angle+.7*s)+.007*Math.cos(84*angle+.9*s))*rad*s
  const crown=.38*Math.sqrt(Math.max(0,rad))*Math.sin(Math.PI*s)*(.64+.36*rad)
  const y=1.47-.31*z+.30*rad*s+.14*dir*rad*s+crown+ribs
  return [c[0]+x+.12*z,c[1]+y-(underside?.059:0),c[2]-.72+z]
 }
 for(let upper=0;upper<2;upper++){
  const grid=[]
  for(let j=0;j<=m;j++){
   const s=.016+.984*j/m,row=[]
   for(let k=0;k<=n;k++){
    const t=k/n,here=pos(t,s,upper),pa=pos(t+.001,s,upper),pb=pos(t,s+.001,upper)
    const a=pa.map((v,i)=>v-here[i]),d=pb.map((v,i)=>v-here[i])
    let normal=unit([d[1]*a[2]-d[2]*a[1],d[2]*a[0]-d[0]*a[2],d[0]*a[1]-d[1]*a[0]])
    if((upper===0&&normal[1]<0)||(upper===1&&normal[1]>0))normal=times(normal,-1)
    row.push(b.vertex(here,normal,upper?[.135,.067,.028]:[.308,.211,.094],4,upper?0:1,t,s))
   }
   grid.push(row)
  }
  for(let j=1;j<=m;j++)for(let k=1;k<=n;k++){
   const a=grid[j-1],v=grid[j];b.index.push(a[k-1],a[k],v[k],a[k-1],v[k],v[k-1])
  }
 }
 for(const [w,col,lift] of [[.033,bark,0],[.014,pale,.022]]) {
  const outline=Array.from({length:n+1},(_,k)=>plus(pos(k/n,1),[0,lift,0]))
  tube(b,outline,w,col,3,7)
 }
 for(const t of [0,1])tube(b,Array.from({length:m+1},(_,j)=>pos(t,Math.max(.016,j/m))),.024,bark,3,7)
 for(let k=0;k<23;k++){
  const t=(k+.5)/23
  const q=Array.from({length:14},(_,j)=>plus(pos(t,.075+.925*j/13),[0,.007,0]))
  tube(b,q,Array.from({length:14},(_,j)=>.004+.005*Math.sin(Math.PI*j/13)),times(pale,.68+.47*rng()),4,4)
 }
 // Forked willow supports and a lower shell cradle surround the hearth.
 for(const s of [-1,1]){
  const a=[c[0]+s*.98,c[1]-.12,c[2]+.18],fork=[c[0]+s*1.07,c[1]+.84,c[2]-.10]
  tube(b,[a,plus(a,[s*.105,.44,-.12]),fork,pos(s===1?.77:.22,.86,true)], [.088,.073,.047,.024],bark,3,8)
  tube(b,[fork,pos(s===1?.67:.33,.87,true)],[.043,.020],willow)
 }
 for(let j=0;j<17;j++){
  const x=c[0]-1.08+j*.134,off=(j-8)/8,wide=.67*Math.sqrt(Math.max(.02,1-off*off))
  block(b,[x,c[1]+.10,c[2]+.03],[.126,.062,wide*2+.13],times(willow,.63+.36*rng()),5)
 }
 const hull=(a,h)=>{
  const dx=Math.cos(a),dz=Math.sin(a),sp=.86+.16*h
  const shellSide=Math.pow(Math.max(0.,-dx),2.6)*(1.-.44*dz)
  const gunwale=.14+.52*(.5-.5*dz)+.19*dx**2+.48*shellSide
  return [c[0]+1.24*sp*dx+.15*h*h*dx,c[1]-.12+(gunwale+.12)*h,c[2]+.03+.74*sp*dz+.047*h*h*dz]
 }
 const hullRim=[]
 for(let k=0;k<=38;k++){
  const a=TAU*k/38;hullRim.push(hull(a,1))
  if(!k)continue
  for(let j=0;j<3;j++){
   const prev=TAU*(k-1)/38,lo=j/3,hi=(j+1)/3
   b.face([hull(prev,lo),hull(a,lo),hull(a,hi),hull(prev,hi)],times(bark,.74+.23*Math.sin(4*a+.76*j)),3,.6)
  }
 }
 tube(b,hullRim,.035,copper,7)
 for(let k=0;k<29;k++){
  const a=TAU*k/29;tube(b,[hull(a,.10),hull(a,.56),hull(a,.96)],[.009,.012,.009],times(pale,.63),3,4)
 }
 const fire=[3.49,.15,-.99]
 for(let i=0;i<9;i++) {
  const a=TAU*i/9;rock(b,[fire[0]+.25*Math.cos(a),fire[1]-.055,fire[2]+.22*Math.sin(a)],[.088,.093,.090],times([.213,.177,.11],.72+.3*rng()),rng,0)
 }
 for(let i=0;i<11;i++){
  const a=TAU*i/11,r=.13*rng(),p=plus(fire,[r*Math.cos(a),0,r*Math.sin(a)]),h=.21+.21*rng()
  tube(b,[p,plus(p,[.043*Math.sin(a),h*.49,.034*Math.cos(a)]),plus(p,[.052*Math.cos(a+.9),h,0])],[.055,.036,.002],i%3===0?[1.9,.67,.055]:[1.50,.185,.015],8,7)
 }
 postStove(b,fire)
 // A little sorting bench faces the landing. Folded packets carry wax seals
 // and the extra letters sit upright in the cedar pigeonholes.
 const counter=[3.96,.10,-.70]
 for(const xx of [-.29,.29])for(const zz of [-.10,.10])tube(b,[plus(counter,[xx,-.04,zz]),plus(counter,[xx,.255,zz])],[.020,.025],bark)
 block(b,plus(counter,[0,.257,0]),[.72,.059,.37],willow,5)
 for(let i=0;i<3;i++){
  const off=i*.028,packet=plus(counter,[-.091+off,.296+.015*i,.003-off])
  block(b,packet,[.20,.016,.144],[.584,.484,.291],5,.18*i)
  rock(b,plus(packet,[.021,.014,.006]),[.022,.01,.022],[.58,.075,.024],rng,7)
 }
 const pigeon=plus(counter,[.17,.290,-.080])
 for(let j=0;j<=3;j++)block(b,plus(pigeon,[-.138+.09*j,.089,0]),[.012,.18,.12],bark,5)
 for(let j=0;j<3;j++)block(b,plus(pigeon,[-.091+.09*j,.066,.018]),[.057,.115,.043],j===1?pale:[.48,.427,.292],5,-.09*j)
 barrel(b,[2.19,-.29,-.91],.90,rng);barrel(b,[2.32,-.27,-1.27],.66,rng)
 block(b,[2.13,-.114,-.43],[.35,.28,.24],willow,5,.08)
 for(const x of [2.03,2.23])block(b,[x,-.107,-.43],[.018,.298,.25],copper,7,.08)
}
function signal(b,y,z,h){
 // A sewn swallowtail with an articulated trailing part, fixed to a forked pole.
 const x=1.93
 tube(b,[[x,y,z],[x-.084,y+h*.7,z+.051],[x-.16,y+h,z]], [.038,.024,.012],willow,3,7)
 const at=(t,v)=>[x-.16-.65*t,y+h-.12-.11*t-.047*Math.sin(t*4.2)+v*(.082-.022*t),z+.028*t+.026*Math.sin(t*6.8)]
 const rows=[]
 for(let j=0;j<=2;j++){
  const r=[];for(let k=0;k<=15;k++){
   const t=k/15,q=k===15&&j===1?t-.17:t
   const col=k<5||k>8?[.52,.103,.056]:[.77,.638,.393]
   r.push(b.vertex(at(q,j-1),[.05,.41,1],col,9,q,q,j/2))
  }rows.push(r)
 }
 for(let j=1;j<3;j++)for(let k=1;k<16;k++)b.index.push(rows[j-1][k-1],rows[j-1][k],rows[j][k],rows[j-1][k-1],rows[j][k],rows[j][k-1])
}
function bell(b){
 const c=[3.63,-.30,-.83],gold=[.44,.314,.138],n=20
 for(const x of [-.69,.69]){
  tube(b,[plus(c,[x,0,0]),plus(c,[x*.91,.85,-.04]),plus(c,[x*.75,1.74,.09])],[.088,.064,.057],bark)
  tube(b,[plus(c,[x,.02,.4]),plus(c,[x,.92,0])],[.046,.037],willow)
 }
 tube(b,[plus(c,[-.76,1.67,.09]),plus(c,[0,1.75,.09]),plus(c,[.74,1.69,.09])],[.067,.073,.055],willow)
 tube(b,[plus(c,[0,1.70,.09]),plus(c,[0,1.40,.09])],[.019,.019],iron,7)
 const radii=[.055,.16,.18,.23,.35,.36,.33],ys=[1.42,1.35,1.13,.97,.93,.90,.895]
 for(let j=1;j<radii.length;j++)for(let k=0;k<n;k++){
  const at=(h,i)=>plus(c,[Math.cos(i*TAU/n)*radii[h],ys[h],.09+Math.sin(i*TAU/n)*radii[h]])
  b.face([at(j-1,k),at(j-1,k+1),at(j,k+1),at(j,k)],gold,7,.69)
 }
 for(const h of [0,1])hoop(b,plus(c,[0,0,.09]),h?.204:.158,h?.204:.158,h?1.05:1.33,.010,pale,7)
 tube(b,[plus(c,[0,1.31,.09]),plus(c,[0,.86,.09])],[.018,.035],iron,7)
}
function vane(b,rng){
 const x=3.25,z=-1.15,base=-.25
 for(let i=0;i<9;i++){
  const theta=TAU*i/9,root=[x+.42*Math.cos(theta),base-.05,z+.42*Math.sin(theta)]
  tube(b,[root,[x+.14*Math.cos(theta),base+.75,z+.14*Math.sin(theta)],[x,base+1.11,z]],[.072,.045,.026],bark)
 }
 tube(b,[[x,base,z],[x,base+2.85,z]],[.096,.055],willow,3,9)
 for(const y of [1.71,2.05,2.40])hoop(b,[x,base,z],.10,.10,y,.024,copper,7)
 for(let k=0;k<9;k++){
  const a=k*TAU/9,beta=(k+1)*TAU/9
  const bulb=(y,r,t)=>[x+r*Math.cos(t),base+y,z+r*Math.sin(t)]
  const heights=[1.82,1.94,2.17,2.35,2.42],radii=[.072,.20,.205,.133,.068]
  for(let j=1;j<heights.length;j++){
   const at=(i,t)=>bulb(heights[i],radii[i],t)
   b.face([at(j-1,a),at(j-1,beta),at(j,beta),at(j,a)],j===1||j===4?copper:[1.32,.88,.27],j===1||j===4?7:11,.66)
  }
  tube(b,[bulb(1.91,.19,a),bulb(2.19,.213,a),bulb(2.41,.075,a)],[.016,.011,.009],copper,7,5)
 }
 for(let i=0;i<6;i++){
  const a=TAU*i/6+.27,pt=(r,off)=>[x+Math.cos(a)*r-Math.sin(a)*off,base+2.84+Math.sin(a)*r+Math.cos(a)*off,z+.10+.16*off]
  tube(b,[pt(.05,0),pt(.79,.05)],[.030,.015],copper,10,5)
  b.face([pt(.25,.02),pt(.43,.23),pt(.92,.17),pt(.64,.024)],i%2?copper:pale,10,.75,null,[0,.20,1])
 }
 rock(b,[x,base+2.84,z+.13],[.13,.13,.12],copper,rng,7)
}
export function station(b,site,index,rng){
 dock(b,index,rng)
 if(index===0)shell(b,index,rng)
 else if(index===1)bell(b)
 else vane(b,rng)
 signal(b,turf(site,1.92,.81),.81,index===1?1.22:.94)
}
