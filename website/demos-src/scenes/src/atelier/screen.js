import { Geometry, Node, Texture, material } from '@clarity-js/gl'

const vertex = `
in vec3 position;
out vec2 vUv;
void main(){
  gl_Position=vec4(position,1.0);
  vUv=position.xy*0.5+0.5;
}
`
const side = 32
const zero = [0,0,0,0]

export function makeScreen() {
  // One oversized clip-space triangle covers all four corners without an internal seam.
  const geometry = new Geometry({
    attributes: { position: { data: new Float32Array([-1,-1,0, 3,-1,0, -1,3,0]), size: 3 } }
  })
  const pixels = new Float32Array(side * side * 4)
  const field = new Texture({ width: side, height: side, format: 'rgba32f', filter: 'nearest', data: pixels })
  const resolution = new Float32Array([1,1])
  let canvas = null
  const uniforms = {
    uResolution: () => {
      if (canvas) {
        resolution[0] = canvas.width
        resolution[1] = canvas.height
      }
      return resolution
    },
    uTime: { value: 0 }, uA: { value: zero }, uB: { value: zero }, uC: { value: zero },
    uFx: { value: [1,1] }, tField: { value: field }
  }
  const node = new Node(geometry)
  node.name = 'Workshop surface'
  node.cull = false

  return {
    node,
    attach(element) { canvas = element },
    setShader(fragment) {
      if (!fragment || node.material?.fragment === fragment) return
      node.material = material({ vertex, fragment, uniforms, depthTest: false, depthWrite: false, cull: 'none' })
    },
    setControls(time, a, b, c, mist, particles) {
      uniforms.uTime.value = Number(time) || 0
      uniforms.uA.value = a || zero
      uniforms.uB.value = b || zero
      uniforms.uC.value = c || zero
      uniforms.uFx.value[0] = Number(mist)
      uniforms.uFx.value[1] = Number(particles)
    },
    setField(data) {
      if (data != null && data.length !== pixels.length) throw new RangeError('tField requires 32 × 32 RGBA cells')
      if (!data) pixels.fill(0)
      else if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) {
        for (let i=0;i<pixels.length;i++) pixels[i] = data[i] / 255
      } else pixels.set(data)
      field.touch()
    },
    dispose() { geometry.dispose(); field.dispose(); canvas = null }
  }
}
