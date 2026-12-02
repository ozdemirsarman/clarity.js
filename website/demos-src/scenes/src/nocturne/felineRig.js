import { Node, Skin } from '@clarity-js/gl'
import { PAWS,gaitLength,stanceFraction } from './motion.js'

const tau=Math.PI*2
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const smooth=(x)=>x*x*(3-2*x)
const paws=PAWS
export const legRest=paws.map((paw,i)=>{
  const z=paw.z
  return i<2?[[.42,.79,z*.83],[.32,.515,z],[.50,.171,z],[paw.rest,.065,z]]:
    [[-.57,.785,z*.82],[-.34,.515,z],[-.69,.271,z],[paw.rest,.065,z]]
})
const tailCurve=[[-.73,.79,0],[-.91,.78,.01],[-1.08,.684,.04],[-1.26,.55,.07],[-1.44,.443,.109],[-1.62,.431,.13],[-1.78,.513,.128],[-1.88,.64,.107]]
export const tailRest=tailCurve
export const bones={body:0,head:1,legs:2,tail:18,ears:26,count:28}

export function pawPosition(index,stride,pace,activity=1){
  const foot=paws[index],phase=((stride-foot.phase)%1+1)%1
  const stance=stanceFraction(pace),length=gaitLength(pace)
  const sweep=phase<stance?phase:stance*(1-smooth((phase-stance)/(1-stance)))
  const lift=phase<stance?0:Math.sin(Math.PI*(phase-stance)/(1-stance))**1.52
  return [foot.rest+activity*(foot.x-foot.rest-length*sweep),.065+activity*lift*(.118+.157*pace),foot.z]
}
export function createRig(){
  const carrier=new Node(),joints=[],inv=new Float32Array(bones.count*16)
  function joint(pos){
    const n=new Node();carrier.add(n);joints.push(n)
    n.position=pos.slice()
    const i=(joints.length-1)*16
    inv[i]=inv[i+5]=inv[i+10]=inv[i+15]=1
    inv[i+12]=-pos[0];inv[i+13]=-pos[1];inv[i+14]=-pos[2]
  }
  joint([0,.74,0]);joint([.555,.884,0])
  for(const leg of legRest)for(const p of leg)joint(p)
  for(const p of tailCurve)joint(p)
  for(const s of [1,-1])joint([.74,1.186,.146*s])
  const skin=new Skin(joints,inv)
  const contacts=paws.map(p=>[p.rest,.065,p.z])
  // A paw on the ground stays where it came down while the body walks and turns over it (it no longer turns
  // with the body); in the air it eases back to its stride. planted: where it came down, in the room;
  // carry: how far from its stride it was when it left the ground.
  const planted=paws.map(()=>null),carry=paws.map(()=>[0,0]),before=paws.map(()=>-1)
  function setBone(id,source,next,p,q){
    const n=joints[id]
    n.position=p
    n.rotation=[0,0,Math.atan2(q[1]-p[1],q[0]-p[0])-Math.atan2(next[1]-source[1],next[0]-source[0])]
  }
  function update(p){
    const t=p.time||0, stride=p.stride||0, pace=clamp(p.pace??.42,0,1),a=clamp(p.activity??1,0,1)
    const beat=tau*stride,idle=1-a,look=clamp(p.look||0,-1,1)
    const bob=a*(.014+.021*pace)*Math.cos(beat*2+.36)+idle*.008*Math.sin(t*2.1)
    const nod=a*(.02+.028*pace)*Math.sin(beat*2+.25)
    joints[0].position=[0,.74+bob,0];joints[0].rotation=[.021*a*Math.sin(beat),0,nod*.35]
    const headPos=[.555+a*.016*Math.sin(2*beat),.884+.60*bob,.010*a*Math.sin(beat)]
    const sniff=clamp(p.sniff||0,0,1)
    const turn=clamp(p.observerTurn||0,-.42,.42)*(1-.78*Math.abs(look))-.27*look+.022*Math.sin(t*.72),tilt=-.028+a*.019*Math.cos(beat*2)+.012*Math.sin(t*1.71)-sniff*(.54+.054*Math.sin(t*6.2))
    joints[1].position=headPos;joints[1].rotation=[a*.010*Math.sin(beat),turn,tilt]
    const placed=Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.heading)
    const cx=Math.cos(p.heading||0),sz=Math.sin(p.heading||0)
    for(let i=0;i<4;i++){
      const leg=legRest[i],phase=((stride-paws[i].phase)%1+1)%1,stance=stanceFraction(pace)
      let paw=pawPosition(i,stride,pace,a)
      if(placed&&a>.13&&phase<stance){
        if(!planted[i]||before[i]>=stance||before[i]>phase)planted[i]=[p.x+cx*paw[0]-sz*paw[2],p.z+sz*paw[0]+cx*paw[2]]
        const dx=planted[i][0]-p.x,dz=planted[i][1]-p.z,lx=cx*dx+sz*dz,lz=-sz*dx+cx*dz
        const ox=clamp(lx-paw[0],-.2,.2),oz=clamp(lz-paw[2],-.14,.14)
        paw=[paw[0]+ox,paw[1],paw[2]+oz];carry[i]=[ox,oz]
      }else{
        planted[i]=null
        if(phase>=stance){const fade=1-smooth(clamp((phase-stance)/((1-stance)*.7),0,1));paw=[paw[0]+carry[i][0]*fade,paw[1],paw[2]+carry[i][1]*fade]}
        else carry[i]=[0,0]
      }
      before[i]=phase
      contacts[i]=paw
      const swing=phase<=stance?0:Math.sin(Math.PI*(phase-stance)/(1-stance))
      const hip=[leg[0][0]+.025*a*Math.cos(tau*phase+.33),leg[0][1]+bob,leg[0][2]]
      const distal=i<2?.112:.246
      const angle=(i<2?-.37:-.60)+(i<2?-.9:-.60)*swing*a
      const hock=[paw[0]+distal*Math.sin(angle),paw[1]+distal*Math.cos(angle),paw[2]]
      const dx=hock[0]-hip[0],dy=hock[1]-hip[1],dist=Math.max(.001,Math.hypot(dx,dy))
      const len1=i<2?.307:.354,len2=i<2?.394:.428
      const along=clamp((len1*len1-len2*len2+dist*dist)/(2*dist),0,len1)
      const bend=(i<2?-1:1)*Math.sqrt(Math.max(.0001,len1*len1-along*along))
      const knee=[hip[0]+(dx*along-dy*bend)/dist,hip[1]+(dy*along+dx*bend)/dist,leg[1][2]]
      const id=bones.legs+4*i
      setBone(id,leg[0],leg[1],hip,knee);setBone(id+1,leg[1],leg[2],knee,hock)
      setBone(id+2,leg[2],leg[3],hock,paw)
      joints[id+3].position=paw;joints[id+3].rotation=[0,0,-.40*swing*a]
    }
    let last=null
    for(let i=0;i<tailCurve.length;i++){
      const rest=tailCurve[i],f=i/(tailCurve.length-1),weight=smooth(f)
      const target=[rest[0]+weight*(.125+.10*Math.sin(t*.88+1.0)),
        rest[1]+bob*(1-f)+weight*(.143+.17*Math.sin(t*1.17-1.0*f)-.08*a*Math.cos(beat-.7)),
        rest[2]+weight*(.22+.30*Math.sin(t*1.40-f*1.7)+.17*look)]
      const n=joints[bones.tail+i];n.position=target
      if(last){
        const d0=tailCurve[i-1],pr=joints[bones.tail+i-1]
        pr.rotation=[0,Math.atan2(-(target[2]-last[2]),target[0]-last[0])-Math.atan2(-(rest[2]-d0[2]),rest[0]-d0[0]),Math.atan2(target[1]-last[1],Math.hypot(target[0]-last[0],target[2]-last[2]))-Math.atan2(rest[1]-d0[1],Math.hypot(rest[0]-d0[0],rest[2]-d0[2]))]
      }
      last=target
    }
    carrier.updateWorld()
    for(let j=0;j<2;j++){
      const s=j===0?1:-1,ear=joints[bones.ears+j],m=joints[1].world
      const x=.74-.555,y=1.186-.884,z=.146*s
      ear.position=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]
      const flick=Math.max(0,Math.cos(t*1.37+2.4*j))**18*Math.sin(t*11+j)
      ear.rotation=[joints[1].rotation[0]+s*.036*flick,turn+s*.069*flick-.09*look,tilt]
    }
    carrier.updateWorld();skin.update()
  }
  update({})
  return {skin,contacts,update}
}
