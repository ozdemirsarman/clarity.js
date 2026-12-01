import { Geometry } from '@clarity-js/gl'
import { TAU,START,END,ground,point,radius,stream,width,random } from './land.js'

const fallAngles=[-13.14,-11.30,-8.06,-6.18,-3.33,-1.05,.33,1.43,3.53,5.64,7.78,9.95,12.1,13.94]
function plunge(t){
  const angle=t-.036,lip=ground(t,width(t),.015),low=t-TAU
  const edge=radius(t)+width(t),landing=Math.min(width(low)-.06,Math.max(stream(low),edge-radius(low)-.07))
  const impact=ground(angle-TAU,landing,.024)
  return {lip,impact,landing}
}
export function cascades(m){
  for(const t of fallAngles){
    const pool=stream(t),w=width(t),{lip,impact}=plunge(t),rows=[]
    for(let j=0;j<=33;j++){
      const q=j<9?j/9:1+(j-9)/24,upriver=q<1.,fall=Math.max(0,q-1)
      const half=(t===1.43?.075:.033)*(upriver?(1+.35*Math.sin(q*Math.PI)):(.88-.23*fall+.38*fall**3))
      rows.push(Array.from({length:14},(_,i)=>{
        const u=i/13,t1=t+half*(2*u-1)+.040*Math.sin(Math.min(1,q)*3.1)
        let p
        if(upriver){
          p=ground(t1,pool+(w-pool)*q,.021)
        }else{
          const angle=t1-.036*fall+.008*Math.sin(fall*11.+t)*(fall+.2)
          const r0=radius(t)+w,r1=Math.hypot(impact[0],impact[2])
          const radial=r0+(r1-r0)*fall**1.4+.132*(1-Math.exp(-9*fall))*(1-fall)
          const y=lip[1]+(impact[1]-lip[1])*fall+.013*Math.sin(u*18.+q)*fall
          p=[Math.cos(angle)*radial,y,Math.sin(angle)*radial]
        }
        return m.vertex(p,upriver?[0,1,0]:[Math.cos(t1),.18,Math.sin(t1)],[1,1,1],6,t,u,q)
      }))
      if(j)for(let i=0;i<13;i++){
        const a=rows[j-1][i],b=rows[j][i],c=rows[j][i+1],d=rows[j-1][i+1]
        m.index.push(a,b,c,a,c,d)
      }
    }
  }
}
// Thin molten sheets and split fingers fold over the advancing crest. The shader
// raises only those belonging to the current contact zone.
export function lavaSheets(batch){
  const rng=random(502999)
  for(let i=0;i<1950;i++){
    const t=START+(END-START)*rng(),s=stream(t)+(rng()-.5)*.40
    const origin=point(t,s,.045),seed=rng(),a=rng()*TAU,rows=[]
    for(let j=0;j<=11;j++){
      const u=j/11
      rows.push([-1,1].map(side=>batch.vertex(origin,[0,1,0],[side,seed,s],7,t,a,u)))
      if(j){
        const [l,r]=rows[j-1],[x,y]=rows[j]
        batch.index.push(l,x,y,l,y,r)
      }
    }
  }
}
export function sparks(){
  const rng=random(92585),pos=[],params=[],corners=[],index=[]
  function emit(p,t,kind,size){
    const seed=rng(),bearing=rng()*TAU,v=pos.length/3
    for(const [cx,cy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(...p);corners.push(cx,cy);params.push(t,seed,bearing,kind+size)
    }
    index.push(v,v+1,v+2,v,v+2,v+3)
  }
  // Seeded sources along the stream produce sparks and steam only at the live contact front.
  for(let i=0;i<7100;i++){
    const t=START+(END-START)*rng(),s=stream(t)+(rng()-.5)*.42
    emit(point(t,s,.115),t,i<5450?0:4,i<5450?.006+.015*rng()**1.6:.075+.12*rng())
  }
  for(let i=0;i<780;i++){
    const t=START+(END-START)*rng(),s=(2*rng()-1)*width(t)
    emit(ground(t,s,.15+rng()*.85),t,1,.006+.010*rng())
  }
  for(let i=0;i<1650;i++){
    const t=START+(END-START)*rng(),s=(2*rng()-1)*width(t)*1.74
    emit(ground(t,s,.12+rng()*1.2),t,2,.004+.005*rng())
  }
  for(const t of fallAngles){
    const {impact}=plunge(t)
    for(let i=0;i<81;i++)emit(impact,t,3,.006+.010*rng())
  }
  return new Geometry({attributes:{position:{data:new Float32Array(pos)},corner:{size:2,data:new Float32Array(corners)},seed:{size:4,data:new Float32Array(params)}},index:new Uint32Array(index)})
}
