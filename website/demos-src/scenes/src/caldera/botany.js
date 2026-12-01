import { TAU,START,END,add,mul,blend,width,ground,point,stream,streamWidth,random,shade,stem } from './land.js'

const bark=[.237,.169,.119]
const deep=[.049,.245,.118],emerald=[.125,.429,.183],sunleaf=[.455,.612,.222]
const flowerColors=[[.911,.380,.467],[1.00,.660,.702],[.997,.798,.763],[.762,.292,.405],[.908,.492,.635]]
function direction(a){return [Math.cos(a),0,Math.sin(a)]}
function forkedLeaf(m,base,tip,side,w,c,t,detail=3){
  const mid=add(blend(base,tip,.47),[0,.12*w,0]),l=add(mid,mul(side,w)),r=add(mid,mul(side,-w))
  const rib=add(mid,[0,w*.46,0])
  m.face([base,l,rib],shade(c,.88),detail,t,[[.5,0],[0,.5],[.5,.48]])
  m.face([l,tip,rib],shade(c,.93),detail,t,[[0,.5],[.5,1],[.5,.48]])
  m.face([base,rib,r],shade(c,1.04),detail,t,[[.5,0],[.5,.48],[1,.5]])
  m.face([rib,tip,r],shade(c,1.08),detail,t,[[.5,.48],[.5,1],[1,.5]])
}
function feathery(m,p,angle,len,arch,dip,c,t,count,leafSize){
  const f=direction(angle),side=direction(angle+Math.PI/2)
  const at=u=>add(p,add(mul(f,len*u),[0,arch*Math.sin(u*Math.PI*.96)-dip*u*u,0]))
  // Individual paired pinnae along a curved rachis. Alternating lengths avoid a sawtooth silhouette.
  const spine=Array.from({length:6},(_,i)=>at(i/5))
  stem(m,spine,[.008,.007,.006,.005,.003,.0008].map(w=>w*len),shade(c,.76),3,t,null,3)
  for(let i=0;i<count;i++){
    const u=(i+.7)/(count+.85),v=Math.pow(Math.sin(Math.PI*(u*.94+.018)),.76)
    for(const s of [-1,1]){
      const a=at(u+(s>0?.013:0)),length=len*leafSize*v*(.94+.09*Math.sin(i*3.2+s))
      const dest=add(a,add(mul(side,s*length),add(mul(f,length*(.32+.73*u)),[0,-length*(.32+u*.6),0])))
      forkedLeaf(m,a,dest,f,len*(.017+.035*v),shade(c,.84+.23*u+.05*s),t)
    }
  }
}
function palm(m,t,s,h,rng,crowns){
  const p=ground(t,s),yaw=rng()*TAU,f=direction(yaw),drift=.08+.16*rng()
  const trunk=Array.from({length:8},(_,i)=>{const u=i/7;return add(p,add(mul(f,h*drift*u*u),[0,h*u,0]))})
  const r=h*(.031+.006*rng())
  stem(m,trunk,trunk.map((v,i)=>r*(1.25-.47*i/7)),bark,2,t,rng,8)
  for(let i=2;i<13;i+=2){
    const u=i/14,base=add(p,add(mul(f,h*drift*u*u),[0,h*u,0]))
    stem(m,[base,add(base,[0,h*.023,0])],[r*(1.24-.40*u),r*(1.08-.38*u)],shade(bark,1.48),2,t,rng,7)
  }
  const crown=trunk[7],count=8+Math.floor(rng()*3)
  crowns.push({p:crown,width:h*.87,t})
  for(let i=0;i<count;i++){
    const a=yaw+i*TAU/count+rng()*.29
    const length=h*(.72+.21*rng()),c=blend(emerald,sunleaf,rng()*.50)
    feathery(m,crown,a,length,h*(.19+.12*rng()),h*(.11+.21*rng()),c,t,10+Math.floor(rng()*4),.230)
  }
  for(let i=0;i<3;i++){
    const a=yaw+i*TAU/3
    feathery(m,crown,a,h*.48,h*.33,h*.025,blend(emerald,sunleaf,.69),t,7,.21)
  }
}
function fern(m,t,s,scale,rng){
  const p=ground(t,s,.012),count=5+Math.floor(rng()*3),yaw=rng()*TAU
  for(let i=0;i<count;i++){
    const a=yaw+TAU*i/count+.27*rng(),l=scale*(.78+.34*rng())
    feathery(m,p,a,l,l*(.45+.14*rng()),l*.029,blend(deep,sunleaf,.13+.40*rng()),t,5+Math.floor(rng()*3),.24)
  }
}
function banana(m,t,s,height,rng){
  const base=ground(t,s), n=5+Math.floor(rng()*2),a0=rng()*TAU
  const crown=add(base,[0,height*.26,0])
  stem(m,[base,crown],[.032*height,.024*height],[.307,.401,.156],2,t,rng)
  for(let i=0;i<n;i++){
    const a=a0+i*TAU/n+rng()*.23,f=direction(a),side=direction(a+Math.PI/2),l=height*(.48+rng()*.29)
    const col=blend([.078,.339,.181],[.441,.635,.236],rng()*.8)
    const rows=[]
    for(let k=0;k<=9;k++){
      const u=k/9,w=.145*height*Math.sin(Math.PI*u)**.72,stemP=add(crown,add(mul(f,l*u),[0,height*(.79*u-.65*u*u),0]))
      const edge=s=>add(stemP,add(mul(side,w*s),[0,-w*(.26+.11*Math.cos(u*26.+s)),0]))
      rows.push([edge(-1),stemP,edge(1)])
      if(!k)continue
      for(let j=0;j<2;j++){
        const b=rows[k-1],e=rows[k],c=shade(col,j?.91:1.14)
        if(k===4+(i%3)&&j===i%2){m.face([b[j],b[j+1],e[j+(j===0?1:0)]],c,3,t);continue}
        m.face([b[j],b[j+1],e[j+1],e[j]],c,3,t,[[j*.5,(k-1)/9],[(j+1)*.5,(k-1)/9],[(j+1)*.5,u],[j*.5,u]])
      }
    }
  }
}
function corolla(m,p,r,col,t,rotation,lean=0){
  const ax=direction(rotation),bz=direction(rotation+Math.PI/2),cup=r*.30
  for(let j=0;j<5;j++){
    const a=j*TAU/5,dir=add(mul(ax,Math.cos(a)),mul(bz,Math.sin(a)))
    const across=add(mul(ax,-Math.sin(a)),mul(bz,Math.cos(a)))
    const mid=add(p,mul(dir,.60*r)),l=add(mid,mul(across,r*.315)),right=add(mid,mul(across,-r*.315))
    const tip=add(p,add(mul(dir,r),[0,cup+lean*dir[0]+r*.34*Math.sin(rotation+a),0]))
    m.face([p,right,tip,l],shade(col,.92+.11*Math.cos(a+rotation)),4,t)
  }
}
function blossomCloud(m,p,size,color,t,rng){
  const rings=[],n=9,heights=[-.75,-.34,.22,.72,.95],widths=[.29,.82,1,.72,.27]
  const angle=rng()*TAU,radius=Array.from({length:n},()=>.82+.30*rng())
  for(let k=0;k<5;k++){
    const row=[]
    for(let j=0;j<n;j++){
      const a=angle+j*TAU/n+.12*k,r=radius[j]*widths[k]
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r,y=heights[k]+.10*Math.sin(a*3.+k)
      const normal=[dx*(1.1-.29*k),y*1.8,dz*(1.1-.29*k)],length=Math.hypot(...normal)
      row.push(m.vertex(add(p,[dx*size,y*size*.66,dz*size]),normal.map(c=>c/length),shade(color,.86+.080*k+.079*rng()),4.3,t))
    }
    rings.push(row)
    if(!k)continue
    for(let j=0;j<n;j++){
      const next=(j+1)%n,old=rings[k-1]
      m.index.push(old[j],old[next],row[j],row[j],old[next],row[next])
    }
  }
}
function blossoms(m,t,s,scale,rng,crowns){
  const p=ground(t,s),rot=rng()*TAU,dir=direction(rot)
  const crown=add(p,add(mul(dir,.075*scale),[0,.66*scale,0]))
  stem(m,[p,add(p,add(mul(dir,.095*scale),[0,.33*scale,0])),crown],[.075*scale,.057*scale,.039*scale],bark,2,t,rng)
  crowns.push({p:crown,width:scale*.71,t})
  const branches=7
  for(let j=0;j<branches;j++){
    const u=j/(branches-1),a=rot+j*2.39996,rad=(.62-.36*u)*scale
    const start=blend(p,crown,.62+.36*u),out=direction(a)
    const mid=add(start,add(mul(out,rad*.59),[0,.07*scale,0]))
    const tip=add(start,add(mul(out,rad),[0,(.23+.15*u)*scale,0]))
    stem(m,[start,mid,tip],[.031*scale,.022*scale,.008*scale],bark,2,t,rng,5)
    for(let branch=0;branch<4;branch++){
      const angle=a+(.85+.33*rng())*(branch%2?-1:1),len=(.13+.17*rng())*scale
      const shoot=blend(mid,tip,.27+.52*rng()),end=add(shoot,add(mul(direction(angle),len),[0,.11*scale,0]))
      stem(m,[shoot,end],[.012*scale,.004*scale],bark,2,t,rng,4)
      for(let f=0;f<8;f++){
        const phi=rng()*TAU,rr=(.035+.125*rng())*scale
        const centre=add(end,[Math.cos(phi)*rr,(.015+.075*rng())*scale,Math.sin(phi)*rr])
        blossomCloud(m,centre,(.051+.061*rng())*scale,blend([.429,.118,.230],[.819,.347,.441],rng()),t,rng)
      }
      for(let f=0;f<19;f++){
        const phi=rng()*TAU,elev=rng()*.19,rr=(.11+.13*rng())*Math.sqrt(rng())*scale
        const centre=add(end,[Math.cos(phi)*rr,(elev-.045)*scale-.27*rr,Math.sin(phi)*rr])
        corolla(m,centre,scale*(.043+.045*rng()),flowerColors[Math.floor(rng()*flowerColors.length)],t,rng()*TAU,scale*.024*(rng()-.35))
      }
      for(let f=0;f<3;f++){
        const tip=add(end,add(mul(direction(angle+f),scale*.14),[0,scale*.07,0]))
        forkedLeaf(m,end,tip,direction(angle+f+1.57),scale*.022,deep,t)
      }
    }
  }
}
function groundcover(m,t,s,rng){
  const base=ground(t,s,.012),size=.085+.15*rng(),angle=rng()*TAU,count=5+Math.floor(rng()*3)
  for(let j=0;j<count;j++){
    const a=angle+j*2.41,r=size*(.47+.51*rng())
    const c=blend([.163,.324,.139],[.500,.613,.203],rng()*.84)
    forkedLeaf(m,base,add(base,add(mul(direction(a),r),[0,r*(.43+.68*rng()),0])),direction(a+Math.PI/2),r*.14,c,t)
  }
  if(rng()>.40)return
  for(let i=0;i<2;i++){
    const top=add(base,[(rng()-.5)*size,size*(.74+rng()*.64),(rng()-.5)*size])
    stem(m,[base,top],[.004,.002],[.255,.416,.151],2,t,rng,3)
    corolla(m,top,.025+.032*rng(),rng()<.48?[.959,.539,.157]:[.993,.373,.283],t,rng()*TAU,.01)
  }
}
function tendrils(m,rng){
  for(let i=0;i<325;i++){
    const t=START+rng()*(END-START),side=rng()<.84?1:-1,s=side*(width(t)+.016),p=ground(t,s,-.040)
    const length=.20+.68*rng()**1.9, coil=.031+.04*rng(),v=[]
    for(let j=0;j<=7;j++){
      const u=j/7;const c=point(t+coil*u*Math.sin(3.2*u+i),s+side*(.049+.028*Math.sin(u*8.2+i)),surfaceOf(p,t)-length*u)
      v.push(c)
      if(j===0||rng()>.75)continue
      const sidev=direction(t+(j%2?1.4:-1.46)),tip=add(c,add(mul(sidev,.035+.05*rng()),[0,-.050-.040*rng(),0]))
      forkedLeaf(m,c,tip,direction(t),.019,blend(deep,emerald,.3+.26*rng()),t)
    }
    stem(m,v,v.map((_,i)=>.006*(1-i/9)),[.202,.284,.102],3,t,rng,3)
  }
}
function surfaceOf(p,t){return p[1]-point(t,0)[1]}
export function botany(m,crowns){
  const rng=random(682921)
  // Keep groves spaced so the stream remains legible between the taller crowns.
  const bank=(t,side)=>{
    const place=width(t)-(.16+.18*rng())
    return Math.abs(side*place-stream(t))<streamWidth(t)+.10?-side*place:side*place
  }
  for(let t=START+.38;t<END-.2;t+=1.13+.28*rng()){
    const s=bank(t,rng()<.65?-1:1);palm(m,t,s,.66+.52*rng(),rng,crowns)
  }
  for(let t=START+.77;t<END-.2;t+=1.04+.61*rng()){const s=bank(t,rng()<.43?-1:1);banana(m,t,s,.58+.49*rng(),rng)}
  for(const t of [-12.40,-9.05,-4.21,-1.81,2.39,6.81,10.23,13.11]){
    if(t<START||t>END)continue
    blossoms(m,t,bank(t,t===2.39?1:-1),t===2.39?1.26:.68+.35*rng(),rng,crowns)
  }
  for(let t=START+.1;t<END-.15;t+=.265+.12*rng()){
    const edge=rng()<.51?-1:1,s=bank(t,edge);fern(m,t,s,.25+.23*rng(),rng)
  }
  for(let i=0;i<1020;i++){
    const t=START+rng()*(END-START),s=(rng()*2-1)*width(t)
    if(Math.abs(s-stream(t))<streamWidth(t)+.082)continue
    groundcover(m,t,s,rng)
  }
  // Pairs of broader understory leaves fill the shaded hummocks between the ferns.
  for(let i=0;i<165;i++){
    const t=START+rng()*(END-START),s=bank(t,rng()<.60?1:-1),p=ground(t,s),rot=rng()*TAU
    const size=.17+.17*rng()
    for(let j=0;j<9;j++){
      const a=rot+j*2.39996,l=size*(.53+.67*rng()),f=direction(a)
      const leafBase=add(p,add(mul(f,l*.29),[0,l*.27,0]))
      const tip=add(p,add(mul(f,l),[0,l*(.42+rng()*.42),0]))
      const color=blend([.045,.222,.126],[.238,.467,.174],rng())
      forkedLeaf(m,p,leafBase,direction(a+1.57),l*.061,shade(color,.88),t)
      forkedLeaf(m,leafBase,tip,direction(a+1.57),l*(.16+.062*rng()),color,t)
    }
  }
  // Bright coral lilies grow in patches on the outside lip; their bent stems
  // and upright petals remain readable against both dark basalt and green leaves.
  for(let t=START+.18;t<END-.1;t+=.92+.62*rng()){
    const edge=rng()<.77?1:-1
    for(let j=0;j<5;j++){
      const a=t+(rng()-.5)*.15,s=edge*(width(a)-.10-.18*rng())
      const p=ground(a,s),h=.12+.15*rng(),dir=direction(rng()*TAU)
      const tip=add(p,add(mul(dir,h*.26),[0,h,0]))
      stem(m,[p,add(p,[0,h*.52,0]),tip],[.007,.005,.002],shade(emerald,.89),2,a,rng,4)
      for(let k=0;k<5;k++){
        const ang=k*TAU/5+j,forward=direction(ang),length=.045+.046*rng()
        const end=add(tip,add(mul(forward,length),[0,length*(.30+.76*rng()),0]))
        forkedLeaf(m,tip,end,direction(ang+Math.PI/2),length*.34,k%2?[.920,.236,.166]:[.980,.430,.245],a,4)
      }
      corolla(m,tip,.019,[.972,.686,.183],a,j,.003)
    }
  }
  // Ivy mats seed at the lip and send a fan of overlapping shoots down the face.
  for(let t=START+.08;t<END;t+=.27+.72*rng()){
    const edge=rng()<.8?1:-1,span=.18+.29*rng(),rad=width(t)
    for(let branch=0;branch<7;branch++){
      const a=t+(rng()-.5)*.094,L=span*(.38+.90*rng()),points=[]
      for(let j=0;j<=7;j++){
        const u=j/7,delta=(branch-3)*.014*u+.015*Math.sin(u*7.+branch)
        const p=point(a+delta,edge*(rad+.036+.108*Math.sin(u*2.85)),surfaceOf(ground(a,edge*rad),a)-L*u+.030)
        points.push(p)
        if(j===0)continue
        const bearing=a+(j%2?1.33:-1.33),f=direction(bearing)
        const tip=add(p,add(mul(f,.055+.054*rng()),[0,-.045-.054*rng(),0]))
        forkedLeaf(m,p,tip,direction(bearing+1.57),.027+.015*rng(),blend([.075,.256,.120],[.296,.458,.175],rng()),t)
      }
      stem(m,points,points.map((v,i)=>.007*(1-i/9)),[.132,.261,.111],3,t,rng,3)
    }
  }
  tendrils(m,rng)
}
