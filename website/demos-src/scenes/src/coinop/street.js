import {Node,material} from '@clarity-js/gl'
import {asphaltTexture,streetGeometry,streetVertex,streetFragment} from './streetSurface.js'
import {makeWeather} from './streetStorm.js'

export function createStreet(){
 const root=new Node(),texture=asphaltTexture(),geometry=streetGeometry()
 const skyWater={value:[0,.75,0,0]},streetLight={value:[0,1,0,0]},squall={value:[.40,0,.8]}
 const strike={value:0},uniforms={skyWater,streetLight,squall}
 const pavement=new Node(geometry,material({vertex:streetVertex,fragment:streetFragment,
  uniforms:{...uniforms,strike,asphalt:{value:texture}},cull:'none'}))
 pavement.name='Drainage hollows, wet asphalt and chipped red kerbstone'
 const weather=makeWeather(uniforms);root.add(pavement,...weather.nodes)
 return {root,update(p){
  skyWater.value=[p.time,p.rain,p.sleet,p.snow]
  streetLight.value=[p.cover,p.neon,p.lights,p.bolt]
  squall.value=[p.wind,p.storm,p.intensity];strike.value=p.strikes??0
  weather.update(p)
 },dispose(){geometry.dispose();weather.dispose();texture.dispose()}}
}
