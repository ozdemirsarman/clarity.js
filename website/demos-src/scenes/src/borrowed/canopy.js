import { Geometry, Node, Texture, loadTexture, material } from '@clarity-js/gl'
import { opticsGLSL } from './optics.js'
import { BASE } from '../shared/exhibits.js'

const vertex = `
in vec3 position;
out vec2 vScreen;
void main(){
  vScreen=.5+.5*position.xy;
  gl_Position=vec4(position.xy,.9999,1.);
}`

// Both images use the same wide rectilinear projection of the HDR capture.
// Screen coordinates are bottom-left. The image sampler uses a top-left origin.
export const canopyFragment = `
uniform sampler2D uForest, uTransmission;
uniform vec3 uRight, uUp, uForward, uMix;
uniform vec2 uFrustum, uSun, uWind;
uniform float uAspect, uTime, uPower, uSoft;

vec2 canopyUV(vec2 screen) {
  vec2 q=(screen-vec2(.57,.68))*2.*uFrustum+vec2(.16224,.1824);
  vec3 d=uForward+q.x*uRight+q.y*uUp;
  vec2 p=d.xy/max(.20,d.z);
  // Compress only the farthest peripheral rays, beyond the widest part of
  // the cone normally seen on screen, to stay inside the capture during a drag.
  vec2 a=abs(p);
  vec2 limit=vec2(2.54,1.63);
  vec2 start=vec2(1.60,1.04);
  vec2 excess=max(vec2(0.),a-start);
  p=sign(p)*(min(a,start)+excess/(1.+excess/(limit-start)));
  return vec2(.5+p.x/5.10,.5-p.y/3.28);
}

float forestSky(vec2 screen) {
  return texture(uTransmission,canopyUV(screen)).r;
}

vec3 forestColor(vec2 screen){
  vec2 p=canopyUV(screen);
  float openSky=texture(uTransmission,p).r;
  // The upper boughs bend in a slow gust, while thick dark trunks stay still.
  float bend=(.24+.76*openSky)*smoothstep(.08,.98,screen.y);
  vec2 leafWind=uWind*(sin(p.y*47.+p.x*35.)+.50*sin(91.*p.y-20.*p.x))*bend;
  vec3 plate=texture(uForest,p+leafWind).rgb;
  float l=dot(plate,vec3(.2126,.7152,.0722));
  float sky=smoothstep(.74,.97,l)*smoothstep(.78,.98,(plate.b+.01)/(plate.g+.01));
  vec2 offset=(screen-uSun)*vec2(uAspect,1.);
  float clearing=exp(-dot(offset*offset,vec2(8.6,3.3)));
  float middle=exp(-dot(offset*offset,vec2(2.4,2.)));
  float rim=.5+.5*clamp((plate.g-plate.b)*5.,0.,1.);

  vec3 leaves=pow(plate,vec3(1.72,1.85,1.94))*vec3(.45,.66,.53);
  vec3 daylight=leaves*(.35+.40*middle+.82*clearing)*rim+
                vec3(.004,.013,.015)+vec3(.013,.033,.030)*l*middle;
  vec3 horizon=mix(vec3(.065,.19,.22),vec3(.89,.89,.68),pow(clearing,1.30));
  daylight=mix(daylight,horizon,sky);

  vec3 evening=pow(plate,vec3(1.80))*vec3(.37,.49,.54)*(.30+.41*middle+.79*clearing)+vec3(.008,.013,.029);
  evening=mix(evening,mix(vec3(.13,.19,.36),vec3(.91,.62,.42),pow(clearing,.79)),sky);

  vec3 midnight=pow(plate,vec3(1.80))*vec3(.115,.236,.285)*(.33+.42*middle+.66*clearing)+vec3(.003,.009,.020);
  midnight=mix(midnight,mix(vec3(.039,.089,.17),vec3(.39,.53,.63),clearing),sky);
  return daylight*uMix.x+evening*uMix.y+midnight*uMix.z;
}`

const fragment = `
in vec2 vScreen;
out vec4 result;
${canopyFragment}
${opticsGLSL}
void main(){
  vec3 light=rayLight(vScreen,forestColor(vScreen));
  vec2 edge=abs(vScreen-.5)*2.;
  float portrait=1.-smoothstep(.76,1.24,uAspect);
  float falloff=smoothstep(.16,1.26,dot(edge*edge,vec2(.76,.18)));
  result=vec4(light*(1.-falloff*(.07+.48*portrait)),1.);
}`

function pixel(rgb){
  return new Texture({width:1,height:1,format:'rgba8',filter:'linear',wrap:'clamp',data:new Uint8Array([...rgb,255])})
}

export function createCanopy(){
  const forest=pixel([12,27,23]), transmission=pixel([0,0,0])
  const uniforms={
    uForest:{value:forest}, uTransmission:{value:transmission},
    uRight:{value:[1,0,0]}, uUp:{value:[0,1,0]}, uForward:{value:[0,0,1]},
    uFrustum:{value:[1.35,.76]}, uSun:{value:[.57,.68]}, uWind:{value:[0,0]},
    uAspect:{value:16/9}, uTime:{value:0}, uPower:{value:.82}, uSoft:{value:0},
    uMix:{value:[1,0,0]}
  }
  const geo=new Geometry({attributes:{position:{size:3,data:[-1,-1,0,3,-1,0,-1,3,0]}}})
  const root=new Node(geo,material({vertex,fragment,uniforms,depthTest:false,depthWrite:false,cull:'none'}))
  root.cull=false
  root.order=-1000
  let disposed=false
  function loadMap(name,uniform){
    return loadTexture(BASE+'borrowed/'+name,{srgb:false,wrap:'clamp'}).then(texture=>{
      if(disposed){texture.dispose();texture.data?.close?.();return}
      uniform.value.dispose()
      uniform.value=texture
    })
  }
  // A phone is sent the photograph at half the width: a quarter of the bytes, and no screen it
  // is shown on has the pixels to tell.
  const narrow=typeof matchMedia==='function' && matchMedia('(max-width: 900px)').matches
  const ready=Promise.all([loadMap(narrow ? 'canopy-2k.webp' : 'canopy.webp',uniforms.uForest),loadMap('canopy-sky.webp',uniforms.uTransmission)])
  return {
    root, ready,
    update(s){
      const time=s.time ?? 0, wind=s.soft ? 0 : 1
      const aspect=Math.max(.15,s.aspect || 1)
      const sy=Math.min(.76,1.38/aspect)
      uniforms.uFrustum.value=[sy*aspect,sy]
      const yaw=(s.azimuth || 0)*.76+.006*wind*Math.sin(time*.145)
      const pitch=(s.elevation || 0)*.86+.005*wind*Math.sin(time*.110)
      const cy=Math.cos(yaw),syaw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
      uniforms.uRight.value=[cy,0,-syaw]
      uniforms.uUp.value=[-syaw*sp,cp,-cy*sp]
      uniforms.uForward.value=[syaw*cp,sp,cy*cp]
      uniforms.uWind.value=[.00039*wind*Math.sin(time*.73),.00024*wind*Math.sin(time*.49+.5)]
      uniforms.uMix.value=[s.dawn,s.dusk,s.night]
      uniforms.uTime.value=time
      uniforms.uSun.value=s.sun
      uniforms.uAspect.value=aspect
      uniforms.uPower.value=s.power
      uniforms.uSoft.value=1-wind
    },
    dispose(){
      disposed=true
      geo.dispose()
      for(const {value:t} of [uniforms.uForest,uniforms.uTransmission]){
        t.dispose()
        t.data?.close?.()
      }
    }
  }
}
