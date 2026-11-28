// flame.js — fire you can stand anywhere: candles, torches, campfires, burning things, a flambé.
//
//   const fire = createFlames({ max: 12 })
//   world.add(fire.node)
//   fire.set(0, { position: [0, 0, 0], width: 0.25, height: 0.9 })     // one tongue of flame; give a fire three to seven
//   fire.count = 1
//   frame((dt) => fire.update(dt))
//
// Each flame is one upright card that turns to face the eye; the fire itself is drawn by the
// shader: a teardrop whose edge is eaten by noise climbing through it, coloured from its hot core
// outwards. No textures. It adds light (blend 'add') in linear values far brighter than white, so
// draw it under a lens with bloom, and put a flickering <PointLight> where it burns: a fire that
// lights nothing looks pasted on.
//
// fire.uniforms.uLook.value = [speed, spirit, power]: `spirit` 0 … 1 turns the foot of the flame
// blue, the way alcohol and gas burn; `power` is its brightness (fade a fire in and out with it).

import { Geometry, Node, material } from '@clarity-js/gl';

const VERT = /* glsl */`
in vec3 position;                 // x: −1 … 1 across the card, y: 0 … 1 up it
in vec4 aFoot;                    // where it stands, and half its width
in vec4 aShape;                   // height, a random number, how it leans (x, z)
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 cameraPosition;
uniform float uTime;
out vec2 vUv; out float vSeed;
void main() {
  vec3 to = cameraPosition - aFoot.xyz; to.y = 0.0;
  vec3 right = normalize(vec3(to.z, 0.0, -to.x) + vec3(1e-5, 0.0, 0.0));
  float y = position.y, sway = (sin(uTime * 6.3 + aShape.y * 40.0) + sin(uTime * 10.1 + aShape.y * 17.0)) * 0.09 * y * y;
  vec3 p = aFoot.xyz + right * ((position.x + sway) * aFoot.w) + vec3(aShape.z * y * y, y, aShape.w * y * y) * aShape.x;
  vUv = position.xy; vSeed = aShape.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const FRAG = /* glsl */`
in vec2 vUv; in float vSeed; out vec4 o;
uniform float uTime;
uniform vec3 uLook;               // speed, how blue its foot is, power
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 fire(float t) {
  vec3 c = mix(vec3(0.0), vec3(0.9, 0.08, 0.01), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(2.6, 0.62, 0.06), smoothstep(0.2, 0.55, t));
  c = mix(c, vec3(4.2, 2.3, 0.55), smoothstep(0.5, 0.8, t));
  return mix(c, vec3(6.0, 5.2, 3.6), smoothstep(0.8, 1.0, t));
}
void main() {
  float x = vUv.x, y = vUv.y, t = uTime * uLook.x + vSeed * 13.0;
  float n = vnoise(vec2(x * 1.7 + vSeed * 7.0, y * 2.6 - t * 1.7)) * 0.6 + vnoise(vec2(x * 3.9 - vSeed * 3.0, y * 5.4 - t * 2.9)) * 0.4;
  x += (n - 0.5) * 0.55 * y;                                                  // the tip wanders
  float width = pow(1.0 - y, 1.25) * (0.3 + 0.7 * smoothstep(0.0, 0.22, y));  // a teardrop: widest low down, a point on top
  float heat = 1.0 - abs(x) / max(width, 1e-3);
  heat = clamp(heat * (1.0 - 0.45 * y) + (n - 0.55) * 1.1 * y, 0.0, 1.0);     // the noise eats more of it the higher it gets
  float body = smoothstep(0.0, 0.22, heat);
  vec3 c = fire(pow(heat, 0.85) * (0.55 + 0.45 * (1.0 - y)));
  vec3 blue = mix(vec3(0.02, 0.06, 0.5), vec3(0.5, 1.3, 4.0), heat * heat);
  c = mix(c, blue, uLook.y * (1.0 - smoothstep(0.05, 0.42, y + (n - 0.5) * 0.2)));
  o = vec4(c * body * uLook.z, 1.0);
}
`;

/** max: the most flames. speed: how fast it burns; spirit: 0 … 1, a blue foot; power: brightness. */
export function createFlames({ max = 16, speed = 1, spirit = 0, power = 1, order = 9 } = {}) {
  const aFoot = new Float32Array(max * 4), aShape = new Float32Array(max * 4);
  const geometry = new Geometry({
    attributes: {
      position: { data: new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]) },
      aFoot: { data: aFoot, size: 4, instanced: true, dynamic: true }, aShape: { data: aShape, size: 4, instanced: true, dynamic: true },
    },
    instances: 0,
  });
  const uniforms = { uTime: { value: 0 }, uLook: { value: [speed, spirit, power] } };
  const node = new Node(geometry, material({ vertex: VERT, fragment: FRAG, uniforms, blend: 'add', depthWrite: false, cull: 'none' }));
  node.order = order;
  return {
    node, geometry, uniforms, max,
    /** Flame number i: where its foot is, half its width, its height, a random number (0 … 1) and how its tip leans [x, z]. */
    set(i, { position, width = 0.2, height = 0.8, seed = (i * 0.618) % 1, lean = [0, 0] }) {
      aFoot.set([position[0], position[1], position[2], width], i * 4);
      aShape.set([height, seed, lean[0], lean[1]], i * 4);
      geometry.touch('aFoot'); geometry.touch('aShape');
    },
    /** How many of the flames are drawn. */
    get count() { return geometry.instances; }, set count(n) { geometry.instances = Math.max(0, Math.min(max, n | 0)); },
    update(dt) { uniforms.uTime.value += dt; },
    dispose() { geometry.dispose(); },
  };
}
