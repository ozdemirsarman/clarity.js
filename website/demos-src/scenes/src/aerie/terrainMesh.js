import { Batch,random,unit,TAU,blend } from '../caldera/land.js'
import { edgeRadius,islandY,riverPoint,riverWidth,waterways } from './terrainWorld.js'

export {Batch,random,unit,TAU,blend}
export const plus=(a,b)=>a.map((v,k)=>v+b[k])
export const minus=(a,b)=>a.map((v,k)=>v-b[k])
export const times=(p,s)=>p.map(x=>x*s)
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

export function trunk(b,points,radii,color,k=3,sides=7){
  const first=b.pos.length/3
  for(let j=0;j<points.length;j++){
    const p=points[j],axis=unit(minus(points[Math.min(j+1,points.length-1)],points[Math.max(j-1,0)]))
    const a=unit(cross(axis,Math.abs(axis[2])<.8?[0,0,1]:[.9,.1,0])),h=cross(axis,a)
    for(let s=0;s<=sides;s++){
      const th=TAU*s/sides,n=plus(times(a,Math.cos(th)),times(h,Math.sin(th)))
      b.vertex(plus(p,times(n,radii[j]*(1+.045*Math.cos(5*th+j*.18)))),n,color,k,.50,s/sides,j/(points.length-1))
      if(s&&j){const id=first+j*(sides+1)+s;b.index.push(id-sides-2,id-sides-1,id,id-sides-2,id,id-1)}
    }
  }
}
export function block(b,p,d,color,k=5,turn=0){
  const local=(x,y,z)=>[p[0]+x*Math.cos(turn)-z*Math.sin(turn),p[1]+y,p[2]+x*Math.sin(turn)+z*Math.cos(turn)]
  const h=d.map(v=>v*.5),q=[]
  for(const y of [-h[1],h[1]])for(const z of [-h[2],h[2]])for(const x of [-h[0],h[0]])q.push(local(x,y,z))
  for(const f of [[2,3,7,6],[1,0,4,5],[3,1,5,7],[0,2,6,4],[6,7,5,4],[0,1,3,2]])b.face(f.map(i=>q[i]),color,k,.46)
}
export function rock(b,p,scale,col,rng,kind=.27){
  const levels=[-.74,-.40,.29,.81],widths=[.48,.99,1,.55],segs=6+Math.floor(3*rng()),base=rng()*TAU,radii=Array.from({length:segs},()=>.76+.37*rng())
  const rings=levels.map((h,j)=>radii.map((r,i)=>{
    const a=base+i*TAU/segs+.16*j
    return [p[0]+scale[0]*(widths[j]*r*Math.cos(a)+h*.19),p[1]+scale[1]*(h+(rng()-.5)*.17),p[2]+scale[2]*widths[j]*r*Math.sin(a)]
  }))
  for(let j=1;j<4;j++)for(let k=0;k<segs;k++){
    const n=(k+1)%segs
    b.face([rings[j-1][k],rings[j][k],rings[j][n],rings[j-1][n]],times(col,.85+.25*rng()),kind,.35)
  }
  b.face(rings[0],times(col,.72),kind,.35);b.face(rings[3].reverse(),col,kind,.35)
}
export function treeLocations(i){
  if(i.id==='beacon')return [[-5.35,-1.45,5.4],[-2.52,-3.18,6.2],[.16,-3.19,5.7],[3.67,-2.33,6.0],[4.82,1.44,5.05],[-5.42,2.63,4.23]]
  if(i.id==='split')return [[-5.26,-2.6,5.4],[-2.32,-3.14,4.7],[1.47,-4.37,4.8],[5.37,-.64,5.5],[1.86,3.97,3.6]]
  if(i.id==='gate')return [[-4.65,-1.55,4.25],[-2.75,-4.06,4.76],[2.68,-2.92,3.7],[4.1,1.35,4.15],[-3.20,2.97,3.8]]
  const rng=random(Math.floor(i.seed*9516)),locations=[]
  for(let j=0;j<(i.r>10?6:3);j++){
    const a=rng()*TAU,r=i.r*(.19+.44*rng());locations.push([r*Math.cos(a),r*.79*Math.sin(a),i.r*(.32+.12*rng())])
  }
  return locations
}
export function coverShade(i,lx,lz,trees){
  let trans=1
  for(const [x,z,h] of trees){
    const w=h*.35,dx=(lx-x-h*.24)/w,dz=(lz-z-h*.58)/(w*1.58)
    trans*=1-.23*Math.exp(-(dx*dx+dz*dz)*1.53)
    trans*=1-.22*Math.exp(-((lx-x)**2+(lz-z)**2)*.98)
  }
  if(i.id==='beacon'){
    const dx=Math.max(0,Math.abs(lx+2.42)-1.58),dz=Math.max(0,Math.abs(lz-1.26)-1.06)
    trans*=1-.46*Math.exp(-(dx*dx*3.4+dz*dz*1.35))
  }
  return trans
}
export function walkClear(i,lx,lz){
  if(i.id==='beacon'&&Math.abs(lx+2.85)<2.1&&Math.abs(lz-.30)<1.64)return false
  if(i.id==='gate'&&Math.abs(lx)<2.77&&Math.abs(lz)<.85)return false
  return true
}
export function inCreek(i,x,z){
  for(const c of waterways){
    if(c.island!==i)continue
    const t=1+((x-c.end[0])*c.dx+(z-c.end[1])*c.dz)/c.len
    if(t<0||t>1.03)continue
    const p=riverPoint(c,Math.min(1,t))
    if(Math.abs((x-p[0])*(-c.dz)+(z-p[2])*c.dx)<riverWidth(c,t)*.58)return true
  }
  return false
}

export function landform(b,i,rng,trees){
  const sectors=i.hero?96:48,belts=i.hero?27:12
  const grid=[],soil=[.170,.189,.050],slate=[.236,.195,.169],moss=[.143,.166,.060]
  for(let j=0;j<=belts;j++){
    const f=j/belts,row=[]
    for(let s=0;s<=sectors;s++){
      const angle=s/sectors*TAU,r=edgeRadius(i,angle)*f,x=i.x+Math.cos(angle)*r,z=i.z+Math.sin(angle)*r
      const e=.06,n=unit([islandY(i,x-e,z)-islandY(i,x+e,z),2*e,islandY(i,x,z-e)-islandY(i,x,z+e)])
      const shade=coverShade(i,x-i.x,z-i.z,trees),fert=.8+.15*Math.sin(.58*x+.9*Math.sin(.77*z))+.05*Math.cos(1.53*z)
      row.push(b.vertex([x,islandY(i,x,z),z],n,times(soil,fert),1,shade,r/i.r,f))
    }
    grid.push(row)
    if(j)for(let s=0;s<sectors;s++)b.index.push(grid[j-1][s],row[s+1],row[s],grid[j-1][s],grid[j-1][s+1],row[s+1])
  }
  // Wind-carved slate has a projecting cap, recessed ledges, oblique fracture
  // planes and offset hanging roots of stone, rather than a concentric cone.
  const levels=[0,.021,.051,.10,.17,.22,.31,.38,.45,.56,.59,.69,.79,.87,.94,1]
  const section=[1,1.012,.976,.992,.951,.851,.814,.777,.696,.630,.531,.474,.393,.280,.157,.013]
  const depth=i.r*(1.29+.25*Math.sin(1.3*i.seed)),rows=[]
  const count=i.hero?67:41
  for(let j=0;j<levels.length;j++){
    const f=levels[j],row=[]
    for(let s=0;s<count;s++){
      const a=s/count*TAU,fault=.47*Math.sin(4*a+i.seed)+.37*Math.sin(9*a+2.5*i.seed)+.16*Math.cos(17*a-i.seed)
      const ridge=(.085*Math.sin(7*a+f*.8+i.seed)+.041*Math.cos(13*a-1.42*i.seed))*(.23+.88*Math.sin(f*Math.PI))
      const shear=.57*Math.sin(8.1*a+.8*i.seed)+.35*Math.cos(13*a-.33*i.seed)
      const r=edgeRadius(i,a)*section[j]*(1+(j?ridge:0))+i.r*.024*f*Math.sin(j*.94+2.*a+i.seed)
      const t=a+.041*Math.sin(a*4.+i.seed)*f+.039*f
      const x=i.x+Math.cos(t)*r+i.r*(.16*Math.sin(i.seed)*f+.095*f*f),z=i.z+Math.sin(t)*r+i.r*.13*Math.cos(i.seed*.9)*f
      const edgeY=islandY(i,i.x+Math.cos(a)*edgeRadius(i,a),i.z+Math.sin(a)*edgeRadius(i,a))
      const y=edgeY-depth*f*(.99+.17*fault)+i.r*(Math.sin(Math.PI*f)*shear*.056+.12*(1-smooth(0,.15,f))*f*shear)
      row.push([x,y,z])
    }
    rows.push(row)
    if(!j)continue
    for(let s=0;s<count;s++){
      const h=(s+1)%count,a=rows[j-1][s],v=rows[j-1][h],c=row[h],d=row[s],bed=levels[j]
      const wet=1-.16*bed,coal=.85+.19*Math.sin(s*4.76+i.seed)+.11*rng()
      let color=times(j===1?moss:slate,wet*coal*(j===6||j===11?.79:1))
      // Turf is thin above a projecting rocky lip. On the exposed vertical
      // edge weathered rock takes over before it turns under the shelf.
      const cap=j===1&&Math.sin(s*1.49+i.seed)>.10,pigment=j===1&&!cap?times(slate,.78):color
      b.face([a,v,c],pigment,cap?1:0,1-bed);b.face([a,c,d],times(pigment,.93+.10*rng()),cap?1:0,1-bed)
    }
  }
  // Each crag shares its root with the parent scar. Broken and tilted shelves
  // continue into a few deep pinnacles, giving different outlines when orbiting.
  const fins=i.hero?19:9
  for(let j=0;j<fins;j++){
    const a=TAU*(j+rng()*.68)/fins,f=.58+.31*rng(),w=(.108+.124*rng())*i.r
    const rr=edgeRadius(i,a)*(.46+.27*rng()),x=i.x+Math.cos(a)*rr,z=i.z+Math.sin(a)*rr,y=i.y-depth*(.23+.29*rng())
    const h=i.r*(.27+.44*rng()),radial=[Math.cos(a),Math.sin(a)],along=[-radial[1],radial[0]]
    const n=5+Math.floor(rng()*3),widths=Array.from({length:n},()=>.70+.38*rng()),rings=[]
    for(const [rel,r] of [[.79,.64],[.55,.99],[.23,1],[-.13,.77],[-.31,.73],[-.43,.61],[-.65,.52],[-.80,.36],[-.93,.29],[-1,.12]]){
      rings.push(widths.map((v,k)=>{const ang=k*TAU/n,rx=Math.cos(ang)*w*v*r,rz=Math.sin(ang)*w*1.23*v*r,lean=(rel-.4)*w*.42+.18*w*Math.sin(rel*4+i.seed);return[x+radial[0]*(rx+lean)+along[0]*rz,y+h*rel+.13*w*Math.sin(k+i.seed),z+radial[1]*(rx+lean)+along[1]*rz]}))
    }
    for(let k=1;k<rings.length;k++)for(let q=0;q<n;q++){
      const next=(q+1)%n;b.face([rings[k-1][q],rings[k-1][next],rings[k][next],rings[k][q]],times(slate,.86+.18*rng()),0,1-f*.4)
    }
  }
  // Small chipped shelves, fractured cleavage talus and hanging colonies of
  // alpine plants interrupt the broad facets at the crown and the undercut.
  const ledges=i.hero?86:17
  for(let j=0;j<ledges;j++){
    const a=rng()*TAU,ix=Math.floor(a/TAU*count),next=(ix+1)%count,f=(a/TAU*count)%1,jr=1+Math.floor((rng()**1.9)*(i.hero?9:7))
    const p=blend(rows[jr][ix],rows[jr][next],f),w=(.17+.57*rng())*i.r/9,h=w*(.11+.20*rng())
    const radial=[Math.cos(a),0,Math.sin(a)],side=[-radial[2],0,radial[0]],q=plus(p,times(radial,.06))
    const uplift=(rng()-.5)*w*.19,back=plus(q,times(radial,-.16)),front=plus(q,times(radial,w*(.21+.3*rng())))
    const l=plus(plus(back,times(side,-w)),[0,uplift,0]),r=plus(plus(back,times(side,w)),[0,-uplift,.0]),fl=plus(plus(front,times(side,-w*.76)),[0,uplift-h*.32,0]),fr=plus(plus(front,times(side,w*.91)),[0,-uplift+h*.22,0]);
    const feet=[plus(l,[0,-h*1.7,0]),plus(r,[0,-h*1.3,0]),plus(fr,[0,-h*.66,0]),plus(fl,[0,-h*.8,0])],color=times(slate,.63+.55*rng());
    const mossy=jr<4&&rng()<.48
    b.face([l,r,fr,fl],mossy?times(moss,.75):color,mossy?1:0,.66,null,[0,1,0]);b.face([fl,fr,feet[2],feet[3]],times(color,.64),0,.50,null,radial)
    b.face([l,fl,feet[3],feet[0]],color,0,.57);b.face([r,feet[1],feet[2],fr],color,0,.57)
    if(mossy){
      for(let k=0;k<3;k++){
        const a=blend(fl,fr,rng()),len=.37+.70*rng(),stem=[a];
        for(let t=1;t<=5;t++){
          const leaf=plus(a,[radial[0]*.035+.045*Math.sin(t+k),-len*t/5,radial[2]*.035+.050*Math.cos(t+k)]);stem.push(leaf)
          const u=times(side,(t%2?1:-1)*(.058+.047*rng())),middle=plus(leaf,[0,-.052,0]),tip=plus(middle,u);
          b.face([leaf,plus(middle,times(u,.42)),tip,plus(tip,[0,-.084,0])],times(moss,1.15+.25*rng()),4,.52)
        }
        trunk(b,stem,stem.map((p,t)=>.018-.0029*t),[.14,.13,.056],3,3)
      }
    }
  }
  const countR=i.hero?73:21
  for(let r=0;r<countR;r++){
    const a=rng()*TAU,ratio=r<.72*countR?.86+.14*rng():Math.sqrt(rng())*.85,dist=edgeRadius(i,a)*ratio,x=i.x+dist*Math.cos(a),z=i.z+dist*Math.sin(a)
    if(!walkClear(i,x-i.x,z-i.z))continue
    const size=(.07+.47*(rng()**2))*(i.r/9),y=islandY(i,x,z)
    rock(b,[x,y+.012,z],[size*(1+.7*rng()),size*(.32+.6*rng()),size],times(slate,.75+.31*rng()),rng)
  }
  for(const c of waterways.filter(c=>c.island===i)){
    const steps=i.hero?80:33,wides=8,last=[]
    for(let k=0;k<=steps;k++){
      const t=-.055+1.058*k/steps,ct=clamp(t,0,1),p=riverPoint(c,ct),w=riverWidth(c,ct)
      if(t>1){p[0]+=c.dx*.10;p[2]+=c.dz*.10}
      const row=[]
      for(let j=0;j<=wides;j++){
        const u=j/wides,off=(u-.5)*w
        row.push(b.vertex([p[0]-c.dz*off,p[1]+.018+.025*(1-(2*u-1)**2),p[2]+c.dx*off],[0,1,0],[.1,.25,.22],2,1,u,ct))
      }
      if(k)for(let j=0;j<wides;j++)b.index.push(last[j],row[j+1],row[j],last[j],last[j+1],row[j+1])
      last.splice(0,last.length,...row)
    }
  }
}
function smooth(a,b,x){const f=clamp((x-a)/(b-a),0,1);return f*f*(3-2*f)}
