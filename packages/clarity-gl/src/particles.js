// @clarity-js/gl — particles that live on the GPU: sparks, smoke, rain, dust, magic.
//
//   <Particles count={ 20000 } rate={ 8000 } lifetime={ [0.6, 1.4] } position={ [0, 1, 0] }
//              velocity={ [0, 4, 0] } velocitySpread={ 1.5 } gravity={ [0, -6, 0] }
//              size={ [0.12, 0] } color={ ["#ffd27a", "#ff3b00"] } />
//
//   const fire = createParticles(lights, { count: 5000, rate: 0 })            // by hand
//   root.add(fire.node); fire.emit(400)                                       // a burst
//   frame((dt) => fire.update(renderer, dt))
//
// Where every particle is and how fast it moves is kept in two buffers on the GPU. Each frame a
// vertex shader reads one and writes the other (transform feedback): born, pushed by gravity,
// air and whatever force you write, bounced off a floor, aged. Nothing comes back to JavaScript,
// so a hundred thousand cost what a few hundred do on the CPU. They are drawn as squares that
// face the camera, one draw call for all of them.
//
// They are for show: what happens to them differs a little from GPU to GPU, so a game's rules
// should not depend on where a particle is.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material, feedback } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { node3d, bind, read } from './components.js';

// numbers by chance from whole-number arithmetic, which every GPU does alike (sin() of a large number is not)
const RANDOM = /* glsl */`
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint h) { return float(pcg(h) >> 8u) * (1.0 / 16777216.0); }
vec3 rand3(uint h) { return vec3(rnd(h), rnd(h + 1u), rnd(h + 2u)); }
`;
// uniforms of your own are declared for you, by what they hold: a number, 2 to 4 numbers, a matrix, a picture
const declared = (uniforms) => Object.entries(uniforms).map(([name, box]) => {
  const v = typeof box === 'function' ? box() : box?.peek ? box.peek() : box?.value, n = v?.length;
  const type = typeof v === 'number' ? 'float' : n === 2 ? 'vec2' : n === 3 ? 'vec3' : n === 4 ? 'vec4' : n === 16 ? 'mat4' : v && v.width ? (v.depth ? 'sampler3D' : 'sampler2D') : null;
  return type ? `uniform ${type === 'sampler3D' ? 'highp ' : ''}${type} ${name};\n` : '';
}).join('');
const STEP_V = (force, own) => /* glsl */`
in vec4 aPos;                    // where it is · its age
in vec4 aVel;                    // how fast it moves · how long it lives (0: not born yet)
out vec4 oPos; out vec4 oVel;
uniform vec4 uStep;              // seconds this frame · time · a number for chance (the seed and the frame) · how many there are
uniform vec2 uSpawn;             // the first one born this frame · how many are
uniform mat4 uEmitter;           // where the emitter is, in the world
uniform vec4 uShape;             // a box (its half size) · a ball (its radius)
uniform vec3 uVelocity; uniform vec3 uVelSpread; uniform vec2 uLife;
uniform vec3 uGravity;
uniform vec4 uAir;               // drag · turbulence · its grain · its pace
uniform vec3 uFloor;             // on · height · bounce
${own}${RANDOM}
// a field that swirls: three waves at right angles, moving
vec3 swirl(vec3 p, float t) { return vec3(sin(p.y * 1.7 + t) + sin(p.z * 1.3 - t * 0.7), sin(p.z * 1.9 + t * 1.1) + sin(p.x * 1.1 + t * 0.6), sin(p.x * 1.5 - t * 0.9) + sin(p.y * 1.2 + t * 1.3)) * 0.5; }
void main() {
  float dt = uStep.x, id = float(gl_VertexID), k = mod(id - uSpawn.x + uStep.w, uStep.w);
  vec3 pos = aPos.xyz, vel = aVel.xyz; float age = aPos.w, life = aVel.w;
  if (k < uSpawn.y) {
    uint h = pcg(uint(gl_VertexID) ^ (uint(uStep.z) * 0x9E3779B9u));
    vec3 r = rand3(h), r2 = rand3(h + 7u);
    vec3 at = (r * 2.0 - 1.0) * uShape.xyz;
    if (uShape.w > 0.0) { float z = r.x * 2.0 - 1.0, a = r.y * 6.2831853, s = sqrt(1.0 - z * z); at = vec3(s * cos(a), z, s * sin(a)) * uShape.w * pow(r.z, 0.3333); }
    pos = (uEmitter * vec4(at, 1.0)).xyz;
    vel = mat3(uEmitter) * (uVelocity + (r2 * 2.0 - 1.0) * uVelSpread);
    life = mix(uLife.x, uLife.y, rnd(h + 13u));
    age = (k + 0.5) / uSpawn.y * dt;                 // born at some moment within the frame, not all at its start: an even stream
    pos += vel * age;
  } else if (age < life) {
    vel += uGravity * dt;
    if (uAir.y > 0.0) vel += swirl(pos * uAir.z, uStep.y * uAir.w + id * 0.001) * uAir.y * dt;
    ${force}
    vel *= exp(-uAir.x * dt);
    pos += vel * dt;
    if (uFloor.x > 0.5 && pos.y < uFloor.y) { pos.y = uFloor.y + (uFloor.y - pos.y) * uFloor.z; vel.y = abs(vel.y) * uFloor.z; vel.xz *= 0.8; }
    age += dt;
  }
  oPos = vec4(pos, age); oVel = vec4(vel, life);
  gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
}`;
const STEP_F = /* glsl */`out vec4 o; void main() { o = vec4(0.0); }`;

const DRAW_V = /* glsl */`
in vec2 corner;
in vec4 aPos; in vec4 aVel;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uSize;              // at birth · at death · stretched along its way by this much
uniform vec4 uColorA; uniform vec4 uColorB;
out vec2 vUv; out vec4 vColor; out float vDepth;
void main() {
  float life = aVel.w, age = aPos.w;
  if (life <= 0.0 || age >= life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vColor = vec4(0.0); vDepth = 0.0; return; }
  float t = clamp(age / life, 0.0, 1.0), size = mix(uSize.x, uSize.y, t);
  vec4 e = viewMatrix * vec4(aPos.xyz, 1.0);
  vec2 off = corner * size;
  if (uSize.z > 0.0) {
    vec3 v = mat3(viewMatrix) * aVel.xyz; float sp = length(v.xy);
    if (sp > 1e-4) { vec2 d = v.xy / sp; off = d * (corner.y * size * (1.0 + sp * uSize.z)) + vec2(-d.y, d.x) * (corner.x * size); }
  }
  e.xy += off;
  vUv = corner + 0.5; vColor = mix(uColorA, uColorB, t); vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`;
const DRAW_F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in vec4 vColor; in float vDepth; out vec4 o;
uniform sampler2D tSprite; uniform float uSprite;
${LIGHTS}
void main() {
  vec2 c = vUv - 0.5;
  vec4 s = uSprite > 0.5 ? texture(tSprite, vUv) : vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.12, length(c)));     // no picture: a soft round dot
  float a = s.a * vColor.a;
  if (a < 0.003) discard;
  vec3 rgb = finish(vColor.rgb * s.rgb, vDepth);
#ifdef ADD
  o = vec4(rgb * a, 1.0);
#else
  o = vec4(rgb, a);
#endif
}`)();

const pair = (v, a, b) => (Array.isArray(v) ? [Number(v[0]), Number(v[1])] : v == null ? [a, b] : [Number(v), Number(v)]);
const three = (v, d) => (Array.isArray(v) ? [Number(v[0]), Number(v[1]), Number(v[2])] : v == null ? d : [Number(v), Number(v), Number(v)]);
const IDENTITY = /* @__PURE__ */ new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/**
 * Particles on the GPU. Options (all but `count`, `blend` and `force` can be changed later with set()):
 *   count: the most alive at once (4096);  rate: born each second (enough to keep them all in use);
 *   emitting: false stops births (the ones alive live on);  seed: another run of chance;
 *   lifetime: seconds, or [shortest, longest];
 *   spread: half the size of the box they are born in ([0, 0, 0]: one point), or radius: a ball;
 *   velocity, velocitySpread (a number or one for each axis);  gravity;  drag;
 *   turbulence (how hard the air swirls), turbulenceScale, turbulenceSpeed;
 *   floor: a height they bounce on (null: none), bounce: how much speed they keep (0.4);
 *   size, color, opacity: a value, or [at birth, at death];  stretch: drawn longer along their way (sparks, rain);
 *   blend: 'add' (light: fire, sparks) | 'alpha' (things: smoke, dust, snow);  texture: a picture for each;
 *   force: GLSL for a force of your own, e.g. "vel += normalize(uTarget - pos) * 6.0 * dt;" with
 *   uniforms: { uTarget: { value: [0, 2, 0] } } (it may read and change pos, vel, age, life, and read dt, id;
 *   your uniforms are declared for you: a number is a float, three numbers a vec3, a Texture a sampler).
 * → { node, count, update(renderer, dt), emit(n), set(options), reset(), dispose() }
 */
export function createParticles(lights, options = {}) {
  const count = Math.max(1, Math.floor(options.count ?? 4096)), blend = options.blend === 'alpha' ? 'alpha' : 'add';
  const state = () => ({ aPos: { data: new Float32Array(count * 4), size: 4, dynamic: true }, aVel: { data: new Float32Array(count * 4), size: 4, dynamic: true } });
  const sim = [new Geometry({ attributes: state(), count, mode: 'points' }), new Geometry({ attributes: state(), count, mode: 'points' })];
  const corners = new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]);
  const shown = sim.map((g) => new Geometry({ attributes: { corner: { data: corners, size: 2 }, aPos: { size: 4, instanced: true, shared: [g, 'aPos'] }, aVel: { size: 4, instanced: true, shared: [g, 'aVel'] } }, count: 6, instances: count }));
  const u = {
    uStep: { value: [0, 0, 0, count] }, uSpawn: { value: [0, 0] }, uEmitter: { value: IDENTITY }, uShape: { value: [0, 0, 0, 0] },
    uVelocity: { value: [0, 2, 0] }, uVelSpread: { value: [0.5, 0.5, 0.5] }, uLife: { value: [1, 2] }, uGravity: { value: [0, -3, 0] },
    uAir: { value: [0, 0, 1, 1] }, uFloor: { value: [0, 0, 0.4] }, ...(options.uniforms || {}),
  };
  const step = material({ vertex: STEP_V(options.force || '', declared(options.uniforms || {})), fragment: STEP_F, uniforms: u, feedback: { oPos: 'aPos', oVel: 'aVel' }, depthTest: false, depthWrite: false, cull: 'none' });
  const du = { ...lights.uniforms, uSize: { value: [0.15, 0, 0, 0] }, uColorA: { value: [1, 1, 1, 1] }, uColorB: { value: [1, 1, 1, 0] }, tSprite: { value: null }, uSprite: { value: 0 } };
  const mat = material({ vertex: DRAW_V, fragment: DRAW_F, uniforms: du, defines: blend === 'add' ? { ADD: 1 } : {}, blend, depthWrite: false, cull: 'none' });
  const node = new Node(shown[0], mat);
  node.pickable = false; node.order = 4;
  const p = { rate: null, lifetime: [1, 2], color: '#ffffff', opacity: [1, 0], size: [0.15, 0] };
  let now = 0, owed = 0, burst = 0, cursor = 0, time = 0, busy = 0, frames = 0, seed = 0;

  const api = {
    node, count, material: mat,
    /** The material that moves them (its vertex shader is the frame's work; its uniforms are the forces). */
    step,
    /** How many are born each second, as it stands. */
    get rate() { return p.rate ?? count / u.uLife.value[1]; },
    /** Seconds until the last particle alive now is gone (0: nothing to draw, nothing to work out). */
    get busy() { return busy; },
    /** Whether any will be born as time goes on. */
    get emitting() { return p.emitting !== false && api.rate > 0; },
    set(next = {}) {
      Object.assign(p, next);
      if (next.lifetime !== undefined) u.uLife.value = pair(next.lifetime, 1, 2);
      if (next.spread !== undefined || next.radius !== undefined) { const s = three(p.spread, [0, 0, 0]); u.uShape.value = [s[0], s[1], s[2], Number(p.radius ?? 0)]; }
      if (next.velocity !== undefined) u.uVelocity.value = three(next.velocity, [0, 2, 0]);
      if (next.velocitySpread !== undefined) u.uVelSpread.value = three(next.velocitySpread, [0.5, 0.5, 0.5]);
      if (next.gravity !== undefined) u.uGravity.value = three(next.gravity, [0, -3, 0]);
      if (next.drag !== undefined || next.turbulence !== undefined || next.turbulenceScale !== undefined || next.turbulenceSpeed !== undefined) u.uAir.value = [Number(p.drag ?? 0), Number(p.turbulence ?? 0), Number(p.turbulenceScale ?? 1), Number(p.turbulenceSpeed ?? 1)];
      if (next.floor !== undefined || next.bounce !== undefined) u.uFloor.value = [p.floor == null ? 0 : 1, Number(p.floor ?? 0), Number(p.bounce ?? 0.4)];
      if (next.size !== undefined || next.stretch !== undefined) { const s = pair(p.size, 0.15, 0); du.uSize.value = [s[0], s[1], Number(p.stretch ?? 0), 0]; }
      if (next.color !== undefined || next.opacity !== undefined) {
        const c = Array.isArray(p.color) && typeof p.color[0] !== 'number' ? p.color : [p.color, p.color], o = pair(p.opacity, 1, 0), a = linear(c[0]), b = linear(c[1]);
        du.uColorA.value = [a[0], a[1], a[2], o[0]]; du.uColorB.value = [b[0], b[1], b[2], o[1]];
      }
      if (next.texture !== undefined) { du.tSprite.value = next.texture || null; du.uSprite.value = next.texture ? 1 : 0; }
      if (next.seed !== undefined) seed = Math.abs(Math.floor(Number(next.seed))) || 0;
      return api;
    },
    /** Give birth to `n` more at once (an explosion, a splash), on top of `rate`. */
    emit(n = count) { burst += Math.max(0, Math.floor(n)); return api; },
    /**
     * A frame: `dt` seconds pass for every particle. Call it before the scene is drawn
     * (<Particles> does). The emitter is where `node` is in the world.
     */
    update(renderer, dt) {
      dt = Math.min(Math.max(dt, 0), 0.1);
      const rate = p.emitting === false ? 0 : api.rate;
      owed += rate * dt;
      let born = Math.floor(owed); owed -= born;
      born = Math.min(count, born + burst); burst = 0;
      // the youngest of those born now is born as this frame ends, with its whole life ahead of it (so this frame's dt is not taken
      // off it), and the GPU adds the ages up in 32 bits: a thousandth more, so the work never stops a hair before the last one is gone
      if (born > 0) busy = Math.max(busy, u.uLife.value[1] * 1.001 + 0.001 + dt);
      else if (busy <= 0) return api;                        // nobody alive, nobody born: no work, and the picture need not be drawn again
      busy -= dt; time += dt;
      u.uEmitter.value = node.world || IDENTITY;
      u.uStep.value = [dt, time, (seed + ++frames) % 16777216, count]; u.uSpawn.value = [cursor, born];
      cursor = (cursor + born) % count;
      feedback(renderer, sim[now], sim[1 - now], step);
      now = 1 - now; node.geometry = shown[now];
      return api;
    },
    /** Take every particle away. */
    reset() { for (const g of sim) g.touch('aPos').touch('aVel'); owed = burst = cursor = frames = 0; busy = 0; return api; },      // the buffers on the GPU are filled again from the empty ones kept here
    dispose() { for (const g of sim) g.dispose(); for (const g of shown) g.dispose(); },
  };
  return api.set({ lifetime: [1, 2], size: [0.15, 0], color: '#ffffff', opacity: [1, 0], ...options });
}

const PROPS = ['emitting', 'rate', 'lifetime', 'spread', 'radius', 'velocity', 'velocitySpread', 'gravity', 'drag', 'turbulence', 'turbulenceScale', 'turbulenceSpeed', 'floor', 'bounce', 'size', 'stretch', 'color', 'opacity', 'texture', 'seed'];

/**
 * <Particles count rate emitting lifetime spread radius velocity velocitySpread gravity drag turbulence
 *            floor bounce size stretch color opacity blend texture force uniforms />
 *
 * Everything but count, blend and force may be state. position, rotation and scale place the
 * emitter; particles already born go their own way in the world. ref={ (p) => … } hands you the
 * particles: p.emit(200) for a burst. While any is alive the scene keeps drawing; when the last
 * is gone and none is born, it rests.
 */
export function Particles(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('particles', holder, { ...props, ref: undefined });
    const now = {};
    let ps = null, stop = null;
    for (const k of PROPS) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; ps?.set({ [k]: v }); }, k);
    el.__glonAttach = (ctx) => {
      if (ps) return;
      ps = createParticles(ctx.lights, { count: read(props.count), blend: read(props.blend), force: read(props.force), uniforms: props.uniforms, ...now });
      holder.add(ps.node);
      // the particles hang under the emitter to know where it is; once born they live in the world (they are drawn without its matrix)
      const ref = props.ref;
      if (typeof ref === 'function') ref(ps); else if (ref && ref._type === 'signal') ref.set(ps); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = ps;
      stop = ctx.beforeRender((dt, renderer) => { ps.update(renderer, dt); if (ps.busy > 0 || ps.emitting) (ctx.later || ctx.invalidate)(el, ps.emitting ? 'particles are being born' : 'particles are alive'); });
      ctx.invalidate(el, 'added');
    };
    onDispose(() => { stop?.(); ps?.dispose(); });
    return el;
  }, 'Particles');
}
