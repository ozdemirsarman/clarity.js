import { Geometry } from '@clarity-js/gl'

export const TAU = Math.PI * 2
export const START = -TAU * 2.28, END = TAU * 2.26
export const add = (p,q) => [p[0]+q[0],p[1]+q[1],p[2]+q[2]]
export const mul = (p,n) => [p[0]*n,p[1]*n,p[2]*n]
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit = a => mul(a,1/(Math.hypot(...a)||1))
export const blend = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t)
export function random(seed) {
  return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function radius(t){return 2.07+.16*Math.sin(t*.56+.50)+.104*Math.sin(2.31*t+.81)}
export function width(t){return .843+.10*Math.sin(1.49*t-.39)+.054*Math.cos(3.18*t)}
export function height(t){return t*.345+.071*Math.sin(t*2.10)+.053*Math.cos(t*.77)}
export function stream(t){return .035+.295*Math.exp(-((t-1.50)**2)/.31)+.150*Math.sin(1.37*t+.85)+.036*Math.sin(4.30*t)}
export function streamWidth(t){return .224+.115*Math.exp(-((t-1.55)**2)/.39)+.047*Math.sin(2.29*t+1.4)+.031*Math.cos(4.83*t)}
export function point(t,s,h=0) {
  const r=radius(t)+s
  return [r*Math.cos(t),height(t)+h,r*Math.sin(t)]
}
export function surface(t,s){
  const bank=Math.min(1,Math.max(0,(Math.abs(s-stream(t))-streamWidth(t))/.19))
  const ripple=.049*Math.sin(t*6.7+s*9.)+.025*Math.cos(t*15.1-s*12.6)+.017*Math.sin(t*28.+s*31.)
  return -.061+bank*(.23+ripple+.036*Math.cos(t*2.6+s*4.3))
}
export function ground(t,s,lift=0){return point(t,s,surface(t,s)+lift)}
export const shade=(c,v)=>c.map(x=>x*v)
export class Batch {
  constructor(){this.pos=[];this.tint=[];this.nor=[];this.p=[];this.index=[]}
  vertex(p,n,c,k,t,u=0,v=0){
    let i=this.pos.length/3
    this.pos.push(p[0],p[1],p[2]);this.nor.push(...n);this.tint.push(...c);this.p.push(k,t,u,v)
    return i
  }
  face(points,c,k,t,uvs=null,normal=null){
    let n=normal||unit(cross(sub(points[1],points[0]),sub(points[2],points[0])))
    if(!normal && n[0]===0 && n[1]===0 && n[2]===0 && points.length>3){
      n=unit(cross(sub(points[2],points[0]),sub(points[3],points[0])))
    }
    const first=this.pos.length/3
    for(let i=0;i<points.length;i++)this.vertex(points[i],n,c,k,t,uvs?.[i]?.[0]||0,uvs?.[i]?.[1]||0)
    for(let i=1;i<points.length-1;i++)this.index.push(first,first+i,first+i+1)
  }
  geometry(){
    return new Geometry({attributes:{position:{data:new Float32Array(this.pos)},normal:{data:new Float32Array(this.nor)},paint:{data:new Float32Array(this.tint)},spec:{data:new Float32Array(this.p),size:4}},index:new Uint32Array(this.index)})
  }
}
const rock=[.183,.218,.221], moss=[.118,.258,.112]
export function stone(m,p,sx,sy,sz,t,col,k,rng){
  const rings=[],n=6+Math.floor(rng()*2),offset=rng()*TAU
  const radii=Array.from({length:n},()=>.75+rng()*.33)
  for(let row=0;row<3;row++){
    const level=[-.32,.31,.91][row],scale=[.76,1,.58][row]
    const ring=[]
    for(let j=0;j<n;j++){
      const a=offset+j*TAU/n,rad=radii[j]*scale*(.9+rng()*.17)
      ring.push([p[0]+Math.cos(a)*sx*rad,p[1]+sy*(level+(rng()-.5)*.16),p[2]+Math.sin(a)*sz*rad])
    }
    rings.push(ring)
  }
  for(let i=0;i<2;i++)for(let j=0;j<n;j++){const h=(j+1)%n
    m.face([rings[i][h],rings[i][j],rings[i+1][j],rings[i+1][h]],shade(col,.78+.29*rng()+i*.075),k,t)
  }
  m.face([...rings[2]].reverse(),shade(col,1.04),k,t)
}
export function stem(m,points,radii,col,k,t,rng,sides=6){
  const rings=[]
  for(let i=0;i<points.length;i++){
    const dir=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]))
    const a=unit(cross(dir,Math.abs(dir[2])>.85?[1,0,0]:[0,0,1])),b=cross(dir,a)
    rings.push(Array.from({length:sides},(_,j)=>add(points[i],add(mul(a,Math.cos(j*TAU/sides)*radii[i]),mul(b,Math.sin(j*TAU/sides)*radii[i])))))
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const next=(j+1)%sides
    m.face([rings[i-1][j],rings[i-1][next],rings[i][next],rings[i][j]],shade(col,.88+.13*Math.cos(j*2+i*.6)),k,t)
  }
}
export function geology(m,water){
  const rng=random(526782)
  const N=630, across=11, turf=[.135,.271,.128]
  const rows=[],river=[]
  for(let i=0;i<=N;i++){
    const t=START+(END-START)*i/N,w=width(t),r=stream(t),rw=streamWidth(t)
    const cuts=[-w,-w*.83,(-w+r-rw)*.50,r-rw-.12,r-rw-.02,r-.08,r+.08,r+rw+.02,r+rw+.12,(w+r+rw)*.50,w*.88,w]
    rows.push(cuts.map(s=>ground(t,s)))
    river.push(Array.from({length:10},(_,j)=>{
      const x=j/9*2-1
      return water.vertex(point(t,r+rw*x*1.13,.012+.012*(1-x*x)),[0,1,0],[1,1,1],5,t,x,0)
    }))
    if(i===0)continue
    const a=rows[i-1],b=rows[i]
    for(let j=0;j<across;j++){
      const c=j>3&&j<7?rock:turf
      m.face([a[j],b[j],b[j+1],a[j+1]],shade(c,.965+.055*rng()),j>3&&j<7?0:1,t)
    }
    for(let j=0;j<9;j++){
      const a0=river[i-1][j],b0=river[i][j],a1=river[i-1][j+1],b1=river[i][j+1]
      water.index.push(a0,b0,b1,a0,b1,a1)
    }
  }
  // Exposed ledges are wide slumped basalt slabs with undercut aquifers. Only
  // patches of the older jointed lava peek out below this continuous rock face.
  for(const side of [-1,1]){
    let cursor=START
    while(cursor<END){
      const a=cursor,length=.103+.33*rng()**1.25,b=Math.min(END,a+length)
      const spacing=.001+.005*rng(),shear=(rng()-.5)*.060
      const overhang=.049+.092*rng(),offset=rng()*TAU,depth=.32+.13*rng()
      const breaks=2+Math.ceil((b-a)/.082)
      const strata=[0,.11,.25,.52,.75,1.]
      const rings=[]
      for(let j=0;j<=breaks;j++){
        const u=j/breaks,angle=a+spacing+(b-a-2*spacing)*u
        const strip=[]
        for(let k=0;k<strata.length;k++){
          const v=strata[k],t=angle+v*shear
          const eroded=(.89+.28*Math.sin(9.3*t+.61*side)+.13*Math.cos(22.4*t))*depth
          const bulge=[.001,.043,overhang,overhang*.54,-.080,-.20][k]
          const drift=.029*Math.sin(14.8*t+v*8.+offset)+.017*Math.sin(t*34.-3.7*v)
          const radial=side*(width(t)+bulge+v*drift)
          strip.push(point(t,radial,surface(t,side*width(t))-.010-v*eroded))
        }
        rings.push(strip)
      }
      const slab=blend([.165,.205,.214],[.298,.320,.319],rng())
      for(let j=0;j<breaks;j++)for(let k=0;k<strata.length-1;k++){
        const x=rings[j],y=rings[j+1],top=k<2
        const bits=top?blend([.136,.245,.113],[.235,.300,.139],.65*rng()):slab
        const colour=shade(bits,[.89,.82,1.,.77,.68][k]*(.93+.12*Math.sin((a*4.98)+j*.29+offset)))
        m.face([x[k],y[k],y[k+1],x[k+1]],colour,top?1:.21,(a+b)*.5)
      }
      for(const edge of [rings[0],rings[rings.length-1]]){
        const t=edge===rings[0]?a:b,p=point(t,side*(width(t)-.21),-.183)
        for(let k=0;k<edge.length-1;k++)m.face([edge[k],edge[k+1],p],shade(slab,.65),.21,t)
      }
      cursor=b
    }
    for(let group=START+.07;group<END;group+=.49+.91*rng()){
      const count=2+Math.floor(rng()*6),groupDrop=.17+.37*rng()
      let t=group
      for(let i=0;i<count && t<END;i++){
        const half=.016+.047*rng()**1.3,rad=.068+.087*rng()
        const drop=(.18+.24*Math.sin((i+.6)/(count+.3)*Math.PI)+groupDrop*(.52+.46*rng()))
        const rings=[],tilt=(rng()-.5)*.065
        for(let k=0;k<4;k++){
          const v=[0,.24,.78,1][k],shape=[.78,1,.90,.52][k],ring=[]
          for(let j=0;j<6;j++){
            const a=j*TAU/6,t1=t+half*Math.cos(a)*shape+tilt*v
            const pos=side*(width(t1)+.055+.85*rad*Math.sin(a)*shape-.045*v)
            ring.push(point(t1,pos,surface(t1,side*width(t1))-.088-v*drop+.018*Math.sin(i+j*1.5)))
          }
          rings.push(ring)
        }
        const color=blend([.137,.170,.178],[.296,.329,.335],rng()*.83)
        for(let k=1;k<4;k++)for(let j=0;j<6;j++){
          const next=(j+1)%6
          m.face([rings[k-1][j],rings[k-1][next],rings[k][next],rings[k][j]],shade(color,(.85+.16*rng())*(k===3?.71:1)),0,t)
        }
        m.face(rings[0],shade(moss,.93),1,t)
        t+=half*1.92
      }
    }
  }
  // Broad talus wedges and moss cushions nest into the main shelf.
  for(let i=0;i<470;i++){
    const t=START+rng()*(END-START),side=rng()<.71?1:-1,edge=width(t),q=rng()
    const s=side*(edge+.022+.046*rng()),rad=.071+.143*rng()**1.5
    const pos=point(t,s,surface(t,side*edge)-.024-(q<.65?.0:.04+.17*rng()))
    const col=q<.65?blend([.088,.204,.100],[.211,.284,.117],rng()):blend([.126,.163,.169],[.285,.301,.294],rng())
    stone(m,pos,rad*1.27,rad*(.24+.37*rng()),rad*.84,t,col,q<.65?1:0,rng)
  }
  // The underside exposes the lower joint faces of the lava flow. Its
  // broken shoulder rolls into a deeply recessed middle beneath each terrace.
  const sections=[-1,-.82,-.49,0,.42,.77,1]
  let previousRow
  for(let i=0;i<=N;i++){
    const t=START+(END-START)*i/N
    const row=sections.map(q=>{
      const edge=Math.abs(q),wrinkle=.041*Math.sin(t*7.+q*4.)+.021*Math.cos(t*14.6+q*6.)
      const joint=.037*Math.abs(Math.sin(t*13.+q*5.+Math.sin(t*3.)))
      const level=-.431+.194*edge**1.49-.051*Math.cos(t*4.7+q*.62)+wrinkle*(1.-.54*edge)-joint
      return point(t,q*(width(t)-.12),level)
    })
    if(previousRow){
      for(let j=0;j<sections.length-1;j++){
        const exposure=.90+.14*Math.sin(t*3.9+.52*j)+.09*Math.cos(t*9.4-j)
        m.face([previousRow[j],row[j],row[j+1],previousRow[j+1]],shade([.151,.161,.181],exposure),.29,t)
      }
    }
    previousRow=row
  }
  for(let i=0;i<640;i++){
    const t=START+rng()*(END-START),s=(rng()<.52?-1:1)*(.36+rng()*.38),size=.040+.16*rng()**3
    if(Math.abs(s-stream(t))<streamWidth(t)*.8)continue
    stone(m,ground(t,s),size,size*(.55+rng()*.65),size*(.67+.37*rng()),t,blend([.173,.210,.220],[.437,.433,.379],rng()),0,rng)
  }
}

// Project the crowns onto each terrace. A fixed directional key makes these shadows
// stay anchored to the trees during camera movement and during the lava cycle.
export function canopyShade(batch,crowns){
  for(let i=0;i<batch.pos.length/3;i++){
    const x=batch.pos[i*3],y=batch.pos[i*3+1],z=batch.pos[i*3+2],t=batch.p[i*4+1]
    let shade=0
    for(const crown of crowns){
      if(Math.abs(t-crown.t)>1.6)continue
      const h=crown.p[1]-y
      if(h<=0 || h>2.65)continue
      const dx=(x-crown.p[0]-.37*h)/crown.width,dz=(z-crown.p[2]+.25*h)/crown.width
      const d=dx*dx+dz*dz
      if(d>=1)continue
      shade=Math.max(shade,(1-d)**1.6*.79)
    }
    batch.p[i*4+3]=shade
  }
}
