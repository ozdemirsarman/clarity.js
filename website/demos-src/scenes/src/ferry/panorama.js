import { Node, Geometry, material, loadTexture, box, LIGHTS } from '@clarity-js/gl'
import { BASE } from '../shared/exhibits.js'

// A distant sky plate behind the parallax waterfront. The camera samples it by
// direction so that turning on the bridge moves the horizon with the world.
export function createHorizon(lights) {
  const root = new Node()
  let disposed = false
  let image = null
  let geo = null
  loadTexture(BASE + 'karakoy-horizon.webp', {wrap:'clamp'}).then(texture => {
    if (disposed) { texture.dispose();return }
    image = texture
    geo = new Geometry({attributes:{ position:{data:new Float32Array(box(270,175,270))} }})
    const backdrop = new Node(geo, material({
      cull:'none',depthWrite:false,uniforms:{...lights.uniforms,uCity:{value:texture}},
      vertex:`in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragment:`in vec3 ray;uniform vec3 cameraPosition;uniform sampler2D uCity;out vec4 result;
      ${LIGHTS}
      void main(){vec3 d=normalize(ray-cameraPosition);float a=atan(d.x,-d.z);
        float u=(a+.53)/1.94+.5;
        float v=.96-asin(d.y)*3.20;
        if(u<0.0||u>1.0||v<0.0)discard;
        vec3 col=texture(uCity,vec2(u,clamp(v,0.,1.))).rgb;
        float haze=smoothstep(.855,1.04,v+.006*sin(16.*a));
        col=mix(col,uFogColor/1.18,haze);
        result=vec4(finish(col*1.18,0.),1.);}`
    }))
    backdrop.order=-95
    backdrop.cull=false
    root.add(backdrop)
  }).catch(() => { /* The animated Clarity sky stays visible while offline. */ })
  return {root,dispose(){disposed=true;geo?.dispose();image?.dispose()}}
}
