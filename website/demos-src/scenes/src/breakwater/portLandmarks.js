import {box,frameAround,add,mul,delta,unit} from '../seedpost/craftSolid.js'

const steel=[.168,.211,.224],iron=[.094,.131,.151],vermilion=[.62,.225,.12],edge=[.72,.34,.166],black=[.054,.085,.104]
const glowBlue=[.28,.85,.95],glowGold=[1.,.64,.27],red=[1,.19,.084],warmWhite=[1,.88,.65]
export function beam(batch,a,b,w,c,h=w){
 const direction=unit(delta(b,a)),[across,up]=frameAround(direction)
 const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>add(p,add(mul(across,w*i*.5),mul(up,h*j*.5))))
 const r=ring(a),s=ring(b)
 for(let i=0;i<4;i++){const j=(i+1)%4;batch.face([r[i],s[i],s[j],r[j]],c,5,1)}
}
function lamp(b,p,rad,c,amp=1){
 b.glow(p,rad,c,amp)
 box(b.mesh,p,[Math.max(.10,rad*.13),.10,Math.max(.10,rad*.12)],c,6)
}
export function streetLamp(b,center,d,side){
 const x=center(d)+side*7.28,z=-d,y=7.05
 const arm=x-side*1.63
 box(b.mesh,[x,.16,z],[.36,.32,.40],steel,5)
 beam(b.mesh,[x,.25,z],[x,6.6,z],.13,iron)
 beam(b.mesh,[x,6.6,z],[arm+.29*side,y+.1,z],.11,steel)
 box(b.mesh,[arm,y+.09,z],[.68,.16,.36],steel,5)
 lamp(b,[arm,y-.025,z],1.62,side<0?glowGold:[.58,.87,1.],1.12)
}
export function loadingCrane(b,center,d,n,flipped=false){
 const side=flipped?-1:1, x=center(d)+side*(n%3===0?25:32),z=-d
 const at=(r,y,f)=>[x+side*r,y,z+f],m=b.mesh
 const y=14+(n%3)*.75,top=y+12,deck=y-1.1,c=vermilion
 for(const f of [-4.4,4.4]){
  for(const r of [-4.4,4.4]){
   box(m,at(r,.4,f),[2.1,.8,1.5],iron,5)
   beam(m,at(r,.6,f),at(r*.69,deck,f*.84),.48,c,.71)
  }
  beam(m,at(-6.2,3.7,f*.96),at(6,3.7,f*.96),.34,c,.39)
  beam(m,at(-4.2,3.7,f*.96),at(3,deck,f*.84),.22,edge)
  beam(m,at(4.2,3.7,f*.96),at(-3,deck,f*.84),.18,c)
 }
 // Double lattice boom, apex stay cables and rail-mounted lifting trolley.
 for(const f of [-1.08,1.08]){
  beam(m,at(-21,y,f),at(11,y,f),.43,c,.48)
  beam(m,at(-21,y+1.75,f),at(11,y+1.75,f),.27,edge)
  for(let i=-21;i<10;i+=2.5){
   beam(m,at(i,y,f),at(i+1.25,y+1.75,f),.135,edge)
   beam(m,at(i+1.25,y+1.75,f),at(i+2.5,y,f),.14,c)
  }
  beam(m,at(-4,y+1,f),at(2,top,f),.4,c);beam(m,at(6,y+1,f),at(2,top,f),.36,c)
  for(const r of [-20,-15,-9,10])beam(m,at(2,top,f),at(r,y+1.64,f),.060,steel)
 }
 for(const r of [-18,-12,-7,-1,5,10])beam(m,at(r,y,-1.12),at(r,y,1.12),.12,iron)
 box(m,at(6.7,y+2.4,0.),[6.,2.65,3.7],[.43,.23,.17],5)
 box(m,at(-4.8,y-.72,0),[2.,1.56,2.1],iron,5)
 box(m,at(-5.,y-.71,1.08),[1.40,.61,.04],[.55,.66,.59],6)
 const pick=6+(n%3)*1.4
 for(const f of [-.45,.45])beam(m,at(-9,y,f),at(-9,pick,f),.047,steel)
 box(m,at(-9,pick,0),[3.3,.44,1.46],[.61,.37,.12],5)
 beam(m,at(-9,pick-.23,0),at(-9,pick-.88,0),.08,iron)
 lamp(b,at(2,top+.15,0),1.8,red,1.22)
 lamp(b,at(-20.9,y+.15,0),1.3,glowGold,.95)
 lamp(b,at(-1.6,y-.43,1.12),1.75,[.90,.86,.65],1.)
}
export function suspension(b,center,start,end){
 const m=b.mesh, lo=start,hi=end,span=hi-lo
 const at=(s,y,d)=>[center(d)+s,y,-d]
 const blue=[.141,.258,.28],edgeBlue=[.22,.43,.46]
 const towers=[lo+22,hi-22]
 for(const d of towers){
  for(const side of [-1,1]){
   const leg=side*8.8,tip=side*7.4
   for(const f of [-1.3,1.3]){
    beam(m,at(leg,-3,d+f),at(tip,25.5,d+f),.96,blue,.76)
    beam(m,at(leg-side*.52,1,d+f),at(tip-side*.34,25.3,d+f),.12,edgeBlue,.20)
   }
   box(m,at(tip,25.62,d),[1.14,.62,3.4],edgeBlue,5)
   lamp(b,at(tip,26.1,d),1.6,red,1.2)
   beam(m,at(leg-side*.44,2.,d-1.37),at(tip-side*.43,24.5,d-1.37),.085,[.27,.76,.76])
  }
  for(const y of [18.9,24.8]){
   const w=y>22?7.5:7.82
   for(const f of [-1.16,1.16])beam(m,at(-w,y,d+f),at(w,y,d+f),.48,edgeBlue,.53)
  }
  for(let j=0;j<4;j++){
   const x=-7.44+j*3.72
   beam(m,at(x,19.1,d+1.1),at(x+1.86,24.7,d+1.1),.22,blue)
   beam(m,at(x+1.86,24.7,d+1.1),at(x+3.72,19.1,d+1.1),.22,blue)
  }
 }
 const intervals=[[lo-18,towers[0],3.,25.9],[towers[0],towers[1],25.9,25.9],[towers[1],hi+18,25.9,3.]]
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const [a,z,h0,h1]=intervals[i], count=i===1?28:11
  const p=u=>{const d=a+(z-a)*u;const sag=(i===1?18.5:3.2)*4*u*(1-u);return at(side*(7.65+.9*(1.-Math.sin(Math.PI*u))),h0+(h1-h0)*u-sag,d)}
  for(let j=0;j<count;j++){
   const q=p(j/count),r=p((j+1)/count);beam(m,q,r,.205,edgeBlue)
   if(j%2===0){beam(m,q,[q[0],1.0,q[2]],.067,steel);b.glow(q,1.2,glowBlue,.96);box(m,q,[.14,.14,.14],glowBlue,6)}
  }
 }
 for(let d=lo;d<hi;d+=7)for(const side of [-1,1]){
  const a=at(side*6.57,.72,d),z=at(side*6.57,.72,d+4.5)
  beam(m,a,z,.074,glowBlue);b.glow(a,.57,glowBlue,.6)
 }
}
export function beacon(b,center,d){
 const m=b.mesh,x=center(d)+26,z=-d
 const base=[x,0,z],cream=[.76,.76,.66],scarlet=[.67,.168,.11],stone=[.24,.269,.253]
 const ring=(y,r)=>Array.from({length:18},(_,i)=>[x+Math.cos(i*Math.PI/9)*r,y,z+Math.sin(i*Math.PI/9)*r])
 const taper=(y0,y1,r0,r1,c,k=5)=>{const a=ring(y0,r0),e=ring(y1,r1);for(let i=0;i<18;i++){const j=(i+1)%18;m.face([a[i],e[i],e[j],a[j]],c,k,1)}}
 taper(-3,1.3,7.1,6.4,stone);taper(1.3,2.1,4.5,3.55,stone)
 for(let i=0;i<5;i++)taper(2.1+i*3.2,5.3+i*3.2,3.15-i*.20,2.95-i*.20,i%2?scarlet:cream)
 taper(18.1,18.7,2.20,2.9,scarlet);taper(18.7,19.,2.9,2.9,iron)
 taper(19.,21.8,1.76,1.66,[.18,.32,.37]);taper(21.8,22.1,1.86,2.25,scarlet);taper(22.1,23.45,2.32,.12,scarlet)
 taper(23.3,24.7,.11,.04,iron);lamp(b,[x,24.7,z],1.,red,1.)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,r=2.75,at=(h,a1,rad)=>[x+Math.cos(a1)*rad,h,z+Math.sin(a1)*rad]
  beam(m,at(19,a,r),at(20.05,a,r),.06,steel);beam(m,at(20.05,a,r),at(20.05,a+Math.PI/6,r),.065,steel)
  if(i%2===0){beam(m,at(19.1,a,1.75),at(21.77,a,1.70),.075,iron);lamp(b,at(20.5,a,1.80),2.,warmWhite,.77)}
 }
 box(m,[x,9,z+2.91],[.62,1.14,.102],iron,5)
 box(m,[x,14.4,z+2.61],[.56,1.05,.10],iron,5)
 return [x,20.57,z]
}

export function quay(b,center,d,side){
 const m=b.mesh,x=center(d)+side*28,z=-d
 box(m,[x,-.24,z],[20,1.12,23],steel,5)
 box(m,[x-side*9.99,.36,z],[.13,.24,23.02],stoneLip,5)
 for(const f of [-9.4,-3.1,3.1,9.4]){
  box(m,[x-side*9.73,-.95,z+f],[.59,2.2,.80],iron,5)
  box(m,[x-side*10.11,-.31,z+f],[.39,.90,1.23],black,5)
 }
 for(const f of [-8.7,8.7]){
  const p=[x-side*9.7,.54,z+f]
  box(m,p,[.34,.36,.49],[.57,.42,.21],5)
  b.glow([p[0]-side*.23,.33,p[2]],.82,glowGold,.75)
 }
}
const stoneLip=[.34,.338,.28]
export function feeder(b,center,d){
 const m=b.mesh,z=-d,x=center(d)+49
 // Longitudinal frames describe the raked bow, parallel cargo hold and stern.
 const frames=[[-25,.28,3.45],[-21,3.5,3.13],[-15,4.9,2.62],[14,4.9,2.62],[20,4.65,2.7],[23,3.65,2.8]]
 for(let j=0;j<frames.length-1;j++)for(const side of [-1,1]){
  const a=frames[j],e=frames[j+1]
  const at=(fr,w,y)=>[x+side*fr[1]*w,y,z+fr[0]]
  m.face([at(a,.61,-1.68),at(e,.61,-1.68),at(e,.86,-.35),at(a,.86,-.35)],[.41,.135,.076],5,1)
  m.face([at(a,.86,-.35),at(e,.86,-.35),at(e,1,e[2]),at(a,1,a[2])],[.24,.315,.327],5,1)
  beam(m,at(a,1,a[2]),at(e,1,e[2]),.13,[.595,.55,.408])
  m.face([at(a,1,a[2]),at(e,1,e[2]),[x,e[2],z+e[0]],[x,a[2],z+a[0]]],iron,5,1)
 }
 box(m,[x,3.47,z+14.7],[7.04,1.64,6.2],[.43,.46,.46],5)
 box(m,[x,5.06,z+14.5],[6.30,1.67,5.56],[.64,.64,.52],5)
 box(m,[x,6.40,z+14.3],[6.78,1.22,4.82],[.69,.68,.55],5)
 for(const side of [-1,1]){for(let i=-2;i<=2;i++)box(m,[x+side*3.405,6.53,z+14.3+i*.77],[.042,.48,.54],i%2?[.69,.67,.48]:[.28,.51,.58],6)}
 box(m,[x,7.08,z+14.3],[7.31,.24,5.35],[.40,.47,.47],5)
 box(m,[x+.2,7.78,z+16.25],[1.24,2.77,1.54],vermilion,5)
 box(m,[x+.2,9.11,z+16.25],[1.34,.49,1.64],black,5)
 beam(m,[x-.35,7.14,z+12.85],[x-.35,12.08,z+12.85],.16,steel)
 beam(m,[x-2.14,9.87,z+12.85],[x+1.61,9.87,z+12.85],.12,steel)
 lamp(b,[x-.35,12.12,z+12.85],1.6,warmWhite,.96)
 lamp(b,[x-3.42,6.99,z+13.2],1.23,red,.93)
 for(let j=-3;j<=2;j++)for(const side of [-1,1]){
  const yy=3.58,id=(j+4)*2+(side>0?0:1)
  const tints=[[.36,.22,.15],[.28,.40,.38],[.25,.32,.38],[.45,.242,.14]]
  box(m,[x+side*1.7,yy,z+j*3.67],[3.13,1.76,3.51],tints[id%4],5)
  if(id%4!==0)box(m,[x+side*1.7,yy+1.82,z+j*3.67],[3.13,1.76,3.51],tints[(id+2)%4],5)
 }
 beam(m,[x,3.14,z-20],[x,8.44,z-20],.14,steel)
 lamp(b,[x,8.5,z-20],1.32,glowGold,.78)
}
