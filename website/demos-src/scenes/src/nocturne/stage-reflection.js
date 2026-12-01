import { Node, material, mat4 } from '@clarity-js/gl'

// The polished surface reflects the same bones, silhouette and filaments as the
// animal. Attenuation and short ripples vary with the image's depth under the floor.
export function makeReflection(cat) {
  const inverseVP = { value: mat4.create() },
    waterTime = { value: 0 },
    materials = new Map(),
    pairs = []
  function wetMaterial(source) {
    if (materials.has(source)) return materials.get(source)
    const vertex =
      source.vertex.replace(/void\s+main\s*\(/, 'void drawCoat(') +
      `
uniform mat4 uWetInverse; uniform float uWetTime; out vec3 wetPoint;
void main(){
 drawCoat(); vec4 reflected=uWetInverse*gl_Position;
 wetPoint=reflected.xyz/reflected.w;float depth=max(0.,-wetPoint.y);
 float wave=sin(wetPoint.z*42.+wetPoint.x*21.+uWetTime*.62)+.45*sin(wetPoint.x*77.-uWetTime);
 gl_Position.x+=wave*depth*.0048*gl_Position.w;
}`
    const output = source.fragment.match(/\bout\s+vec4\s+(\w+)\s*;/)[1]
    const fragment =
      source.fragment.replace(/void\s+main\s*\(/, 'void shadeCoat(') +
      `
in vec3 wetPoint; uniform float uWetTime;
void main(){
 shadeCoat();
 float depth=abs(wetPoint.y),sheet=.5+.5*sin(24.*wetPoint.z+18.*wetPoint.x+uWetTime*.38
          +.8*sin(9.*wetPoint.x-11.*wetPoint.z));
 float veil=.08+.92*smoothstep(.24,.92,sheet);
 float reflectance=(.228*exp(-depth*2.31)+.006)*mix(1.,veil,smoothstep(.03,.34,depth));
 ${output}.rgb*=vec3(.88,.98,1.04)*reflectance;
}`
    const m = material({
      vertex,
      fragment,
      uniforms: { ...source.uniforms, uWetInverse: inverseVP, uWetTime: waterTime },
      defines: source.defines,
      depthTest: true,
      depthWrite: false,
      cull: 'none',
      blend: 'add',
    })
    // The depth-only pass keeps the two flanks from adding through each other.
    // Light from the exposed flank then adds to the engraved floor underneath.
    const depth = material({
      vertex,
      fragment: 'out vec4 depthOnly;void main(){depthOnly=vec4(0.);}',
      uniforms: m.uniforms,
      defines: m.defines,
      depthTest: true,
      depthWrite: true,
      colorWrite: false,
      cull: 'none',
    })
    const wet = { colour: m, depth }
    materials.set(source, wet)
    return wet
  }
  function copy(n) {
    const wet = n.material ? wetMaterial(n.material) : null
    const reflection = new Node(n.geometry, wet?.colour)
    if (wet && n.geometry) {
      const depth = new Node(n.geometry, wet.depth)
      depth.name = 'Mirror occlusion'
      depth.order = -20
      depth.cull = false
      reflection.add(depth)
    }
    reflection.cull = false
    reflection.name = n.name ? 'Reflection · ' + n.name : 'Reflected joint'
    reflection.order = -9 + Math.min(6, n.order * 0.05)
    pairs.push([n, reflection])
    for (const child of n.children) reflection.add(copy(child))
    return reflection
  }
  const node = new Node()
  node.scale = [1, -1, 1]
  node.position = [0, -0.007, 0]
  node.add(copy(cat))
  function update(camera, t) {
    for (const [source, image] of pairs) {
      image.position = source.position
      image.rotation = source.rotation
      image.scale = source.scale
      image.quaternion = source.quaternion
      image.visible = source.visible
    }
    if (camera) mat4.invert(inverseVP.value, camera.viewProjection)
    waterTime.value = t
  }
  return { node, update }
}
