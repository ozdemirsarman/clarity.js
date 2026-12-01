import {Node} from '@clarity-js/gl'
import {Batch,block,trunk,times,rock,TAU} from './terrainMesh.js'
import {islandY,riverPoint,waterways} from './terrainWorld.js'

const timber=[.142,.083,.047],oak=[.30,.18,.085],plaster=[.72,.66,.46],slate=[.102,.134,.143],cutStone=[.32,.30,.26],brass=[.51,.285,.092],light=[2.9,1.43,.38]
function beam(b,a,z,w,c=timber){trunk(b,[a,z],[w,w*.96],c,5,5)}
function windowFrame(b,x,y,z,w,h,side=0){
  const place=(xx,yy,zz)=>[x+xx*Math.cos(side)-zz*Math.sin(side),y+yy,z+xx*Math.sin(side)+zz*Math.cos(side)]
  const part=(xx,yy,zz,ww,hh,dd,c,k)=>block(b,place(xx,yy,zz),[ww,hh,dd],c,k,side)
  part(0,0,0,w+.15,h+.15,.07,timber,5);part(0,0,.044,w,h,.027,light,7)
  for(const xx of [-w*.5,w*.5])part(xx,0,.076,.052,h+.10,.056,oak,5)
  for(const yy of [-h*.5,0,h*.5])part(0,yy,.082,w+.10,.044,.058,timber,5)
  part(0,0,.084,.042,h,.057,timber,5);part(0,-h*.5-.087,.042,w+.28,.088,.21,oak,5)
}
// Individual slate courses cover the sloping planes. The front dormer pierces
// the roof and the ridge has its own caps, keeping a crisp distant silhouette.
function roof(b,cx,y,cz,w,d,lift,rng){
  const ridge=y+lift,eave=y
  for(const s of [-1,1]){
    const p=(x,t,delta=0)=>[cx+x,ridge-lift*t+delta,cz+s*t*d/2]
    const normal=[0,d/2/Math.hypot(d/2,lift),s*lift/Math.hypot(d/2,lift)]
    b.face([p(-w/2,0),p(w/2,0),p(w/2,1),p(-w/2,1)],slate,6,.9,null,normal)
    for(let r=0;r<9;r++){
      const a=r/9,e=(r+1)/9,dx=.33
      for(let t=-w*.5-(r%2)*dx*.5;t<w*.5;t+=dx){
        const x=Math.max(-w*.5,t),x2=Math.min(w*.5,t+dx-.012);if(x2<=x)continue
        const col=times(slate,.79+.36*rng())
        b.face([p(x,a,.012),p(x2,a,.012),p(x2,e,.040+.018*rng()),p(x,e,.039)],col,6,.8,null,normal)
      }
    }
    beam(b,p(-w*.5,1,-.017),p(w*.5,1,-.017),.071,timber)
    for(const x of [-w*.5,w*.5])beam(b,p(x,0,.03),p(x,1,.022),.075,oak)
  }
  beam(b,[cx-w*.5-.05,ridge+.036,cz],[cx+w*.5+.05,ridge+.036,cz],.074,slate)
}
function cottage(b,i,rng){
  const x=i.x-2.85,z=i.z+.30,y=13.08,w=3.42,d=2.38,h=2.07
  block(b,[x,y-.43,z],[w+.17,1.06,d+.14],cutStone,0)
  for(const s of [-1,1])for(let j=0;j<9;j++){
    const xx=x-w*.5+(j+.5)*w/9
    rock(b,[xx,y-.15,z+s*d*.5],[.22,.22,.14],times(cutStone,.65+.45*rng()),rng)
  }
  block(b,[x,y+h/2,z],[w,h,d],plaster,6)
  for(const s of [-1,1]){
    const sx=x+s*w/2,zz=z+s*d/2
    b.face([[sx,y+h,z-d/2],[sx,y+h,z+d/2],[sx,y+h+1.27,z]],plaster,6,.8,null,[s,0,0])
    for(const zz of [z-d/2,z+d/2])block(b,[sx,y+h*.50,zz],[.12,h+.1,.12],timber,5)
    block(b,[x,y+.14,zz],[w+.08,.16,.09],oak);block(b,[x,y+h-.06,zz],[w+.14,.14,.13],timber)
    block(b,[sx,y+h*.99,z],[.09,.13,d+.10],timber);block(b,[sx,y+h+.56,z],[.09,1.05,.085],oak)
    for(const sign of [-1,1])beam(b,[sx,y+h,z+sign*d*.44],[sx,y+h+.82,z+sign*.22],.048,oak)
  }
  roof(b,x,y+h,z,w+.60,d+.60,1.37,rng)
  const front=z+d*.5+.035,entry=x+.39
  block(b,[entry,y+.76,front+.02],[.77,1.57,.11],timber)
  for(let k=0;k<4;k++)block(b,[entry+(k-1.5)*.15,y+.68,front+.084],[.145,1.29,.055],times(oak,.80+.15*(k%2)),5)
  windowFrame(b,entry,y+1.42,front+.068,.55,.24)
  block(b,[entry+.218,y+.79,front+.13],[.082,.082,.066],brass,6)
  windowFrame(b,x-1.02,y+1.19,front,.67,.83);windowFrame(b,x+1.30,y+1.22,front,.38,.69)
  windowFrame(b,x+w/2+.037,y+1.08,z,.79,.80,-Math.PI/2)
  windowFrame(b,x-w/2-.037,y+1.09,z,.59,.82,Math.PI/2)
  windowFrame(b,x-.72,y+1.10,z-d*.5-.043,.77,.79,Math.PI)
  for(const u of [-.50,.92])block(b,[x+u,y+h*.53,front-.006],[.07,h-.12,.074],oak)
  for(let k=0;k<3;k++)block(b,[entry,y-.414+k*.107,front+.55-k*.14],[.99,.21,.62-k*.07],times(cutStone,.89+.06*k),0)
  // A front-facing attic eye, warm leaded glass and a deep projecting lintel.
  const dx=x-.58,df=z+d*.43,dy=y+h+.046,back=z-.07,dw=1.0,rise=.54
  block(b,[dx,dy+.235,(df+back)*.5],[dw,.49,df-back],plaster,6)
  b.face([[dx-dw*.5,dy+.46,df],[dx+dw*.5,dy+.46,df],[dx,dy+.46+rise,df]],plaster,6,.7,null,[0,0,1]);windowFrame(b,dx,dy+.30,df+.026,.58,.45)
  for(const s of [-1,1]){
    const sx=dx+s*.65,top=dy+1.06,f=df+.12
    b.face([[dx,top,f],[sx,dy+.42,f],[sx,dy+.42,back],[dx,top,back]],slate,6,.7,null,[s*.60,.80,0]);beam(b,[dx,top,f],[sx,dy+.42,f],.057,oak)
  }
  const chimney=[x+.94,y+h+1.12,z-.24]
  block(b,chimney,[.43,1.55,.45],[.31,.185,.124],6)
  for(let k=0;k<7;k++)block(b,[chimney[0],chimney[1]-.63+k*.207,chimney[2]],[.445,.025,.465],cutStone,6)
  block(b,[chimney[0],chimney[1]+.80,chimney[2]],[.56,.14,.54],slate,6)
  // Sawn ends and split branches in a sheltered stack beside the gable.
  for(let row=0;row<3;row++)for(let j=0;j<5-row;j++){
    const zz=z-.63+j*.215+row*.104,yy=y+.13+row*.19,x1=x-w*.5-.38,x2=x1+.57+.13*rng()
    trunk(b,[[x1,yy,zz],[x2,yy,zz]],[.11,.114],times(timber,.72+.45*rng()),3,8)
    const end=Array.from({length:8},(_,k)=>[x1-.002,yy+.10*Math.cos(TAU*k/8),zz+.10*Math.sin(TAU*k/8)]);b.face(end,oak,5,.8,null,[-1,0,0]);
  }
  const lantern=[entry+.55,y+1.6,front+.24];block(b,lantern,[.14,.20,.13],light,7)
  for(const s of [-1,1])block(b,[lantern[0],lantern[1]+s*.12,lantern[2]],[.22,.057,.22],timber)
  // The old watch light rises just behind the leeward gable.
  const tx=x-1.35,tz=z-.47,bottom=y+h+.80,top=bottom+1.36
  trunk(b,[[tx,bottom,tz],[tx,top-.55,tz]],[.31,.27],slate,6,8)
  trunk(b,[[tx,top-.56,tz],[tx,top-.075,tz]],[.31,.31],light,7,8)
  for(let k=0;k<8;k++){
    const angle=TAU*k/8,px=tx+.312*Math.cos(angle),pz=tz+.312*Math.sin(angle)
    beam(b,[px,top-.55,pz],[px,top-.075,pz],.034,timber)
  }
  trunk(b,[[tx,top-.12,tz],[tx,top-.056,tz],[tx,top+.28,tz],[tx,top+.48,tz]],[.42,.43,.055,.023],brass,6,8)
  for(let j=0;j<9;j++){
    const xx=x-1.5+j*.14,zz=z+d*.5+.56
    trunk(b,[[xx,y-.06,zz],[xx+.015,y+.36,zz]],[.057,.050],oak,5,6)
  }
  beam(b,[x-1.62,y+.24,z+d*.5+.58],[x-.32,y+.24,z+d*.5+.58],.038,timber)
}
function bridge(b,i,rng){
  const c=waterways.find(c=>c.island===i),center=riverPoint(c,.665),span=3.65,side=1.15
  const anchor=(u,v,h)=>[center[0]-c.dz*u+c.dx*v,center[1]+.37+h+.41*(1-(2*u/span)**2),center[2]+c.dx*u+c.dz*v]
  for(const v of [-side*.5,side*.5]){
    const rail=[]
    for(let k=0;k<=6;k++){
      const u=(k/6-.5)*span,p=anchor(u,v,0),top=anchor(u,v,.67)
      if(k%2===0){beam(b,p,top,.052,oak);if(k>0)rail.push(anchor(u-span/12,v,.51));rail.push(top)}
      if(k<6)beam(b,anchor(u,v,-.13),anchor(u+span/6,v,-.13),.092,timber)
    }
    trunk(b,rail,rail.map(()=>.022),[.44,.336,.171],5,5)
  }
  for(let k=0;k<18;k++){
    const u=((k+.5)/18-.5)*span,half=span/36-.008
    const a=anchor(u-half,-side*.5,0),v=anchor(u+half,-side*.5,0),d=anchor(u-half,side*.5,0),e=anchor(u+half,side*.5,0)
    b.face([a,d,e,v],times(oak,.8+.3*rng()),5,.7,null,[0,1,0])
  }
  for(const sign of [-1,1]){
    const q=anchor(sign*span*.53,0,-.08);block(b,q,[.78,.36,1.4],cutStone,0,Math.atan2(c.dx,-c.dz))
    for(let k=0;k<4;k++){const p=anchor(sign*(span*.57+.20*k),0,-.15-.11*k);rock(b,p,[.58,.19,.37],cutStone,rng)}
  }
}
function windGate(b,i,rng,surface){
  const x=i.x,z=i.z,base=islandY(i,x,z)+.22,cy=base+2.48,inner=1.88,outer=2.57
  for(const side of [-1,1]){
    const px=x+side*(inner+outer)*.5
    for(let k=0;k<7;k++){
      const width=k===0?1.20:k===6?.98:.79+(k%2)*.08
      block(b,[px+.035*(rng()-.5),base-.16+(k+.5)*.367,z],[width,.356,k%2?.94:1.10],times(cutStone,.66+.32*rng()),0,(rng()-.5)*.022)
    }
    block(b,[px,cy-.07,z],[1.10,.21,1.22],times(cutStone,.82),0)
  }
  const stones=15
  for(let j=0;j<stones;j++){
    const a=Math.PI*j/stones+.0025,d=Math.PI*(j+1)/stones-.0025,key=j===(stones-1)/2,innerR=inner-(key?.083:0),outerR=outer+(key?.19:0),half=key?.65:.55
    const p=(angle,r,s)=>[x+r*Math.cos(angle),cy+r*Math.sin(angle),z+s*half],col=times(cutStone,.75+.42*rng())
    for(const s of [-1,1])b.face([p(a,innerR,s),p(a,outerR,s),p(d,outerR,s),p(d,innerR,s)],col,0,.87,null,[0,0,s])
    b.face([p(a,outerR,-1),p(d,outerR,-1),p(d,outerR,1),p(a,outerR,1)],col,0,1,null,[Math.cos((a+d)*.5),Math.sin((a+d)*.5),0]);b.face([p(d,innerR,-1),p(a,innerR,-1),p(a,innerR,1),p(d,innerR,1)],times(col,.73),0,.71,null,[-Math.cos((a+d)*.5),-Math.sin((a+d)*.5),0]);
    for(const t of [a,d])b.face([p(t,innerR,-1),p(t,outerR,-1),p(t,outerR,1),p(t,innerR,1)],times(col,.86),0,.78)
  }
  const pivot=[x,cy+outer+.86,z+.16];beam(b,[x,cy+outer,z],pivot,.086,timber)
  const rotor=new Batch()
  for(let k=0;k<6;k++){
    const ang=TAU*k/6,point=(rad,w,h)=>[rad*Math.cos(ang)-w*Math.sin(ang),rad*Math.sin(ang)+w*Math.cos(ang),h]
    beam(rotor,[0,0,.015],point(.92,0,.02),.025,brass)
    const P=[point(.33,.0,0),point(.86,.0,.02),point(.93,.28,.13),point(.39,.17,.095)]
    rotor.face(P,k%2?[.69,.42,.14]:[.59,.33,.10],8,.8);beam(rotor,P[1],P[2],.021,oak)
  }
  const node=new Node(rotor.geometry(),surface);node.position=pivot;node.name='Wind Gate · brass wind rose'
  return {node,update:p=>{node.rotation=[0,0,(p.time||0)*(.44+.75*(p.wind??.44))]}}
}
export function structures(b,i,rng,surface){
  if(i.id==='beacon')cottage(b,i,rng)
  if(i.id==='split')bridge(b,i,rng)
  if(i.id==='gate')return windGate(b,i,rng,surface)
  return null
}
