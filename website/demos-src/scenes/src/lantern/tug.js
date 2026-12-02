import {Node} from '@clarity-js/gl'
import {Batch} from '../seedpost/craftSolid.js'
import {buildHull} from './tugHull.js'
import {buildDeck} from './tugDeck.js'
import {tugFinish,glassFinish,createTugAir} from './tugSurface.js'

export function createTug(){
  const root=new Node(),float=new Node(),solid=new Batch(),glass=new Batch()
  root.name='Little Lantern, working harbour tug';float.name='Floating hull'
  const shipState=new Float32Array(4),motion=new Float32Array([0,1,0,10])
  const uniforms={uTug:{value:shipState},uMotion:{value:motion}}
  buildHull(solid);buildDeck(solid,glass)
  const geometry=solid.geometry(),vessel=new Node(geometry,tugFinish(uniforms)),air=createTugAir(uniforms)
  const panes=new Node(glass.geometry(),glassFinish(uniforms));panes.order=11;panes.name='Sea-glass glazing around the working helm'
  vessel.name='Enamel hull, timber working deck and wheelhouse'
  float.add(vessel,panes,air);root.add(float)
  let previousHorn=0,whistleTime=-100,previousTime=-1
  return {root,update(p={}){
    const t=p.time??0,sun=p.sun??0,weather=p.weather??0,speed=p.speed??0
    const heading=p.heading??0,horn=Number(p.horn??0)
    if(t<previousTime)whistleTime=-100
    if(horn>0 && (previousHorn<=0||horn>previousHorn+.15))whistleTime=t
    previousTime=t;previousHorn=horn
    shipState[0]=t;shipState[1]=sun;shipState[2]=weather;shipState[3]=speed
    motion[0]=Math.sin(heading);motion[1]=Math.cos(heading);motion[2]=horn;motion[3]=t-whistleTime
    const x=p.x??0,z=p.z??0
    float.position[1]=(.021+.045*weather)*Math.sin(1.82*t+x*.25+z*.22)+.011*Math.sin(2.31*t-z*.27)
    float.rotation[0]=(.021+.050*weather)*Math.sin(1.75*t+z*.30)+.010*Math.min(2,Math.abs(speed))
    float.rotation[2]=(.020+.073*weather)*Math.sin(1.39*t+x*.42)+.41*Math.max(-.55,Math.min(.55,p.lean??0))
  },dispose(){geometry.dispose();panes.geometry.dispose();air.geometry.dispose()}}
}
