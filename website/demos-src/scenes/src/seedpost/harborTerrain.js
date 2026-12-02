import {Batch,random,TAU,unit,blend,trunk,rock,plus,times} from '../aerie/terrainMesh.js'

export {Batch,random,TAU,unit,blend,trunk,rock,plus,times}
const crofts=[
  {cx:6.00,cz:-1.35,rx:4.85,rz:3.28,seed:1.42,deep:7.3},
  {cx:4.25,cz:-.65,rx:3.30,rz:2.47,seed:3.12,deep:5.1},
  {cx:5.1,cz:-1.3,rx:3.98,rz:2.84,seed:4.95,deep:8.6},
]
export function croft(i){return crofts[i]}
function coast(i,a){
  return 1+.065*Math.sin(3*a+i.seed)+.078*Math.cos(5*a-1.13*i.seed)+.044*Math.sin(8*a+i.seed)+.038*Math.cos(12*a+1.2*i.seed)
}
export function lip(i,a,r=1){
  const h=coast(i,a)*r
  return [i.cx+i.rx*h*Math.cos(a),i.cz+i.rz*h*Math.sin(a)]
}
export function turf(i,x,z){
  const u=(x-i.cx)/i.rx,v=(z-i.cz)/i.rz
  const across=Math.sqrt(u*u+v*v)
  return -.34+.068*Math.sin(x*1.64+z*.71)+.046*Math.cos(2.86*z-.34*x)+.20*Math.max(0,-v)+.09*u-.085*across*across
}
const ink=[.028,.044,.044],schist=[.074,.109,.103],sandstone=[.185,.173,.122],green=[.142,.219,.095]
const shade=(c,s)=>times(c,s)

function tuft(b,x,y,z,scale,rng,bright=1){
 const dir=rng()*TAU, n=4+Math.floor(rng()*7)
 for(let k=0;k<n;k++){
  const angle=dir+k*2.398+rng()*.62,h=scale*(.50+.66*rng()),w=h*(.09+.045*rng())
  const c=Math.cos(angle),s=Math.sin(angle),l=h*(.24+.75*rng())
  const point=(a,v,spread)=>[x+c*l*a*a-s*spread,y+h*(a-.39*a*a)+v,z+s*l*a*a+c*spread]
  const verts=[point(0,0,-w*.66),point(0,0,w*.66),point(.62,0,w*.75),point(1,0,0),point(.62,0,-w*.75),point(.65,w*.65,0)]
  const col=shade(blend([.068,.14,.052],[.388,.458,.135],rng()*.82),bright)
  for(const [a,k1,k2] of [[0,1,5],[1,2,5],[2,3,5],[3,4,5],[4,0,5]])b.face([verts[a],verts[k1],verts[k2]],col,2,.7,null,[.55*c,.78,.55*s])
 }
}
function leaflet(b,base,tip,w,col){
  const dx=tip[0]-base[0],dz=tip[2]-base[2],n=Math.hypot(dx,dz)||1
  const mid=blend(base,tip,.42),left=[mid[0]-dz/n*w,mid[1],mid[2]+dx/n*w],right=[mid[0]+dz/n*w,mid[1]-.009,mid[2]-dx/n*w],fold=plus(mid,[0,.013,0])
  const normal=unit([-.25*dx/n,1,-.25*dz/n])
  b.face([base,left,tip,fold],col,2,.65,null,normal);b.face([base,fold,tip,right],times(col,.74),2,.65,null,normal)
}
function fern(b,base,s,rng,pendant=false){
 const n=pendant?3+Math.floor(rng()*2):5+Math.floor(rng()*3),phase=rng()*TAU
 for(let k=0;k<n;k++){
  const a=phase+k*TAU/n+.35*rng(),x=Math.cos(a),z=Math.sin(a),h=s*(.72+.37*rng())
  const at=t=>[base[0]+x*h*t*(pendant?.42:.82),base[1]+h*((pendant?-.9:.89)*t-(pendant?.32:.76)*t*t),base[2]+z*h*t*(pendant?.42:.82)]
  trunk(b,[at(0),at(.3),at(.65),at(1)],[.009,.006,.004,.001].map(v=>v*s),[.109,.156,.052],2,4)
  const col=blend([.102,.205,.054],[.32,.39,.083],rng())
  for(let j=1;j<=8;j++)for(const sign of [-1,1]){
   const t=j/9.6,mid=at(t),len=h*.165*Math.pow(Math.sin(t*Math.PI),.75)*(1.18-.58*t)
   const tip=[mid[0]+len*(sign*-z+.68*x),mid[1]+len*(pendant?-.48:.32),mid[2]+len*(sign*x+.68*z)]
   leaflet(b,mid,tip,len*.15,col)
  }
 }
}
function vine(b,i,a,reach,rng){
 const [x,z]=lip(i,a),y=turf(i,x,z),length=reach*(.65+.65*rng()),seed=rng()*8
 const at=t=>{
  const sag=.015+.07*t
  const r=lip(i,a+.018*Math.sin(3*t+seed)*t,1.009+sag*Math.sin(Math.PI*t))
  return [r[0]+.038*Math.sin(t*8+seed)*t,y+.012-length*t,r[1]+.044*Math.cos(7*t+seed)*t]
 }
 trunk(b,[at(0),at(.25),at(.5),at(.75),at(1)],[.014,.013,.009,.006,.002],[.094,.11,.046],3,4)
 const count=Math.floor(length*11)
 for(let j=0;j<count;j++){
  const t=(j+.3)/count,c=at(t),s=(.053+.049*rng())*(1-.41*t),angle=a+(j%2?1:-1)*(.8+.4*rng())
  leaflet(b,c,plus(c,[s*Math.cos(angle),-.4*s,s*Math.sin(angle)]),s*.52,blend([.075,.17,.054],[.25,.34,.087],rng()))
 }
}
export function land(b,site,index,rng){
 const slices=63,rows=11,top=[]
 for(let j=0;j<=rows;j++){
  const row=[]
  for(let k=0;k<=slices;k++){
   const a=k/slices*TAU,[x,z]=lip(site,a,j/rows),y=turf(site,x,z)
   const nearShelter=Math.exp(-((x-3.4)**2*.70+(z+1.46)**2*1.33))
   const soil=shade(green,.91+.10*Math.cos(3*a+j*.50)-.46*nearShelter)
   const nor=unit([turf(site,x-.05,z)-turf(site,x+.05,z),.1,turf(site,x,z-.05)-turf(site,x,z+.05)])
   row.push(b.vertex([x,y,z],nor,soil,1,Math.max(0,j/rows-.58)*2.3,x,z))
  }
  top.push(row)
 }
 for(let j=1;j<=rows;j++)for(let s=0;s<slices;s++){
  const a=top[j-1],c=top[j];b.index.push(a[s],c[s+1],c[s],a[s],a[s+1],c[s+1])
 }
 // Separate slip planes give the edges overhangs and deep, irregular clefts.
 const levels=[0,.22,.49,.62,1.06,1.45,1.56,2.15,2.55,2.78,3.68,4.2,6.1], scales=[1.0,1.006,.98,.953,1.007,.982,.912,.96,.92,.890,.88,.79,.51]
 const strata=[]
 for(let j=0;j<levels.length;j++){
  const row=[]
  for(let s=0;s<slices;s++){
   const a=TAU*s/slices
   const fault=.55*Math.sin(3*a+site.seed)+.32*Math.cos(5*a-site.seed)+.13*Math.sin(11*a-.71*site.seed)
   const tilt=.65*Math.sin(2*a+.68*site.seed)+.35*Math.cos(4*a+1.21*site.seed)
   const da=j===0?0:.024*Math.sin(.59*j+4*a)+.036*Math.sin(.33*j+site.seed)*fault
   const depth=levels[j]/6.1,spine=j?1-.39*depth+.12*depth*Math.cos(4*a+site.seed):1
   const radial=scales[j]*spine+(j===0?0:.043*Math.sin(8*a+.63*j+site.seed)+.021*Math.cos(14*a-j*.62))
   const [x,z]=lip(site,a+da,radial),edge=lip(site,a),hill=turf(site,edge[0],edge[1])
   const thickness=1.+.27*tilt+.20*fault*Math.cos(.68*j+site.seed)
   const y=hill-levels[j]*(site.deep/6.1)*(1.+.24*tilt)+(j?Math.min(.65,levels[j]*.53)*fault+.15*Math.sin(5*a+.46*j)*Math.min(1,levels[j])+(1.-thickness)*.37*Math.sin(.91*j):0)
   row.push([x+.19*site.rx*depth*Math.sin(site.seed),y,z+.21*site.rz*depth*Math.cos(site.seed)])
  }
  strata.push(row)
 }
 for(let j=1;j<strata.length;j++)for(let s=0;s<slices;s++){
  const a=TAU*s/slices,k=(s+1)%slices
  const exposure=.5+.5*Math.sin(2*a+site.seed+.60*j)*Math.cos(3*a-.35*j)
  const localVein=(j===3||j===6)?Math.max(0,Math.cos(3*a+site.seed+.81*j)):0
  const bed=blend(schist,sandstone,.07+.15*Math.max(0,Math.cos(3.2*a+.71*j)))
  const turfDepth=.5+.38*Math.cos(3*a-site.seed)+.14*Math.sin(8*a+site.seed)
  const c=j===1?blend(green,bed,.18+.70*exposure):blend(bed,ink,.49*localVein)
  const points=[strata[j-1][s],strata[j-1][k],strata[j][k],strata[j][s]]
  b.face(points,shade(c,.75+.37*rng()+.08*Math.sin(a*8+1.1*j)),0,j<=2?.19+.74*turfDepth:.08)
 }
 b.face(strata.at(-1),ink,0,0)
 // Broken schist buttresses and turf shelves interrupt each low slab at a
 // different height. Their silhouettes stay legible against distant clouds.
 for(let j=0;j<17;j++){
   const angle=TAU*(j+.66*rng())/17,cap=rng()*.17+.80,[x,z]=lip(site,angle,cap)
   const h=turf(site,x,z),depth=(.34+.53*rng())*site.deep,w=(.16+.22*rng())*site.rz
   const dx=Math.cos(angle),dz=Math.sin(angle),ax=-dz,az=dx
   const tip=.19+.42*rng(),shear=(rng()-.49)*.31,bevel=.03+.09*rng()
   const radius=[.68,1,.84,.51,tip],levels=[.00,.17,.43,.78,1],rings=[]
   const twists=[0,.08*rng(),.14*rng(),.21*rng(),.27*rng()]
   for(let m=0;m<5;m++){
    const rr=w*radius[m],v=levels[m]*depth, inset=(.095+.095*Math.cos(angle+site.seed)+.12*levels[m])*v
    rings.push(Array.from({length:7},(_,k)=>{
     const a=k*TAU/7+twists[m],along=Math.cos(a)*rr+shear*v,across=Math.sin(a)*rr*.66
     return [x+ax*along+dx*(across-inset),h-v+.039*Math.sin(3*a)+(m===4?bevel*Math.sin(a)*depth:0),z+az*along+dz*(across-inset)]
    }))
   }
   for(let m=1;m<5;m++)for(let k=0;k<7;k++){
    const n=(k+1)%7
    b.face([rings[m-1][k],rings[m-1][n],rings[m][n],rings[m][k]],shade(schist,.67+.39*rng()),0,.13)
   }
   b.face(rings[4],shade(schist,.62),0,.05)
 }
 for(let j=0;j<21;j++){
   const s=Math.floor(rng()*slices),k=(s+1)%slices,level=2+Math.floor(rng()*8)
   const f=rng(),r=.15+.34*rng(),at=blend(blend(strata[level][s],strata[level][k],f),blend(strata[level+1][s],strata[level+1][k],f),.3+.4*rng())
   const theta=(s+f)*TAU/slices;at[0]-=.19*r*Math.cos(theta);at[2]-=.19*r*Math.sin(theta)
   rock(b,at,[r,.13+.13*rng(),r*.72],shade(schist,1.2),rng,0)
   if(j%3===0)fern(b,plus(at,[0,.095,0]),.24+.13*rng(),rng,true)
 }
 // An exposed crest of slate breaks the meadow into light and dark pockets.
 // Its moss follows the crown of each slab while bare chipped edges stay grey.
 const groups=index===0?[[5.43,.59,1.26],[6.41,-2.51,1.13],[7.54,.81,1.14],[4.54,-2.64,.71],[2.99,.90,.51]]:[[4.42,.47,.81],[5.04,-1.78,.73]]
 for(const [sx,sz,h] of groups)for(let n=0;n<7;n++){
    const a=rng()*TAU,d=rng()*.65*h,x=sx+Math.cos(a)*d,z=sz+Math.sin(a)*d,ground=turf(site,x,z),s=.20*h+.38*h*rng(),height=(.28+.54*(1-d/(.66*h)))*h
    rock(b,[x,ground+.12*h,z],[s*1.36,height,s*.87],shade(schist,.72+.42*rng()),rng,0)
    if(n%2===0)tuft(b,x-.025,ground+.12*h+height*.77,z,.12+.13*rng(),rng,.83)
    if(n%2===0)fern(b,[x+s*.36,ground,z+s*.45],.38+.21*rng(),rng)
 }
 for(let group=0;group<60;group++){
  const a=rng()*TAU,t=rng(),[x,z]=lip(site,a,.83+.15*t),s=.08+.19*rng()
  const col=blend(schist,[.23,.29,.117],.21+.54*rng())
  rock(b,[x,turf(site,x,z)-.024,z],[s,s*(.24+.46*rng()),s*(.6+.4*rng())],col,rng,0)
 }
 // Airy seed heads grow in clumps around the edge, never in the landing path.
 for(let g=0;g<(index===0?24:12);g++){
   const a=rng()*TAU,rad=.54+.43*rng(),[sx,sz]=lip(site,a,rad)
   if(sx<4.7&&Math.abs(sz+1.)<1.73)continue
   const hue=blend([.25,.232,.082],[.277,.304,.13],rng())
   for(let j=0;j<3+Math.floor(rng()*4);j++){
     const x=sx+.33*(rng()-.5),z=sz+.31*(rng()-.5),y=turf(site,x,z),h=.25+.43*rng(),s=.07+.08*rng(),yaw=rng()*TAU,c=Math.cos(yaw),d=Math.sin(yaw)
     const at=t=>[x+t*t*s*c,y+t*h,z+t*t*s*d]
     trunk(b,[at(0),at(.58),at(1)],[.007,.004,.002],hue,2,4)
     for(let q=1;q<=5;q++){
       const t=.54+.086*q,stem=at(t),span=.026+.009*Math.sin(q*.9)
       for(const sign of [-1,1]){
         const tip=plus(stem,[span*(c-d*sign),.043+.013*rng(),span*(d+c*sign)])
         leaflet(b,stem,tip,.0075,[.40,.335,.172])
       }
     }
   }
 }
 const plants=index===0?360:230
 for(let n=0;n<plants;n++){
  const a=rng()*TAU,r=Math.sqrt(rng())*.988,[x,z]=lip(site,a,r)
  if(Math.abs(x-3.4)<1.64&&Math.abs(z+1.1)<.96)continue
  if(Math.abs(z-.06)<.40&&x<3.75)continue
  if(rng()>.06&&Math.sin(x*4.5+z)*Math.cos(z*2.1)<-.39)continue
  const y=turf(site,x,z),size=.10+rng()*.24
  if(n%11===0)fern(b,[x,y,z],.36+.29*rng(),rng)
  else tuft(b,x,y-.012,z,size,rng)
 }
 for(let k=0;k<36;k++){
  const a=rng()*TAU
  for(let n=0;n<3+Math.floor(rng()*3);n++)vine(b,site,a+.034*rng(),.38+1.61*rng(),rng)
 }
 for(let j=0;j<17;j++){
  const x=1.84+j*.23,z=.21-.11*j+.085*Math.sin(j*1.3)
  rock(b,[x,turf(site,x,z)+.029,z],[.105+.07*rng(),.047,.076+.04*rng()],shade(sandstone,.9+.19*rng()),rng,0)
 }
}
