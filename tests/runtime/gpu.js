/**
 * 0.16 in @clarity-js/gl: one shader source for two targets, and compute.
 * The translator (GLSL ES 3.00 → WGSL) is plain JavaScript and is tested here without a GPU:
 * what it writes, where it puts the uniforms, what it refuses. That the WGSL is accepted by a
 * real WebGPU implementation, and draws the same picture as WebGL2, is in tests/e2e (every 3D
 * test runs a second time on WebGPU).
 */

import { assert, assertEqual } from './harness.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const V = (body, head = '') => `in vec3 position;\n${head}\nvoid main() { ${body} gl_Position = vec4(position, 1.0); }`;
const F = (body, head = '') => `out vec4 o;\n${head}\nvoid main() { ${body} }`;
const frag = (body, head = '', extra = {}) => translate({ vertex: V(''), fragment: F(body, head), ...extra }).fragment;
const has = (text, part, why) => assert(text.includes(part), `${why || 'the WGSL has'} ${JSON.stringify(part)} in:\n${text.slice(-900)}`);
const throws = (fn, part) => { let m = null; try { fn(); } catch (e) { m = e.message; } assert(m && m.includes(part), `it refuses with ${JSON.stringify(part)}: ${m}`); };

t('WGSL: a vertex and a fragment shader become two modules with the attributes, what passes between them and the uniforms in place', () => {
  const r = translate({
    vertex: `in vec3 position; in vec2 uv; in mat4 instanceMatrix;
      uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
      out vec2 vUv; flat out int vId;
      void main() { vUv = uv; vId = gl_InstanceID; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragment: `in vec2 vUv; flat in int vId; out vec4 o;
      uniform vec3 uColor; uniform float uOpacity; uniform sampler2D tMap;
      void main() { o = vec4(uColor * texture(tMap, vUv).rgb * float(vId + 1), uOpacity); }`,
  });
  assertEqual(JSON.stringify(r.attributes.map((a) => [a.name, a.location, a.columns])), '[["position",0,1],["uv",1,1],["instanceMatrix",2,4]]', 'attributes take locations in the order they are written, a matrix four of them');
  has(r.vertex, '@location(2) gl_a2: vec4f'); has(r.vertex, 'instanceMatrix = mat4x4f(gl_a2, gl_a3, gl_a4, gl_a5);');
  has(r.vertex, '@location(0) vUv: vec2f'); has(r.vertex, '@location(1) @interpolate(flat) vId: i32', 'a whole number passed on is not blended:');
  has(r.fragment, '@location(1) @interpolate(flat) vId: i32');
  // clip space as WebGL has it: y turned when drawing into a texture, depth from −1 … 1 to 0 … 1
  has(r.vertex, 'gl_o.gl_pos = vec4f(gl_Position.x, gl_Position.y * sign(gl_u.gl_v.x), select((gl_Position.z + gl_Position.w) * 0.5, gl_Position.z, abs(gl_u.gl_v.x) > 1.5), gl_Position.w);');
  has(r.vertex, '@vertex fn main('); has(r.fragment, '@fragment fn main('); has(r.fragment, 'diagnostic(off, derivative_uniformity);');
  // one block for both stages; a sampler is a texture and a sampler
  assertEqual(JSON.stringify(r.uniforms.map((u) => [u.name, u.type, u.offset])), '[["modelMatrix","mat4",16],["viewMatrix","mat4",80],["projectionMatrix","mat4",144],["uColor","vec3",208],["uOpacity","float",220]]');
  assertEqual(r.uniformBytes, 224);
  assertEqual(JSON.stringify(r.samplers), '[{"name":"tMap","type":"sampler2D","binding":1,"fragment":true}]');
  has(r.fragment, '@group(0) @binding(1) var tMap: texture_2d<f32>;'); has(r.fragment, '@group(0) @binding(2) var gl_s_tMap: sampler;');
  has(r.fragment, 'textureSample(tMap, gl_s_tMap, vUv)'); has(r.fragment, 'gl_u.uColor');
  assert(!r.vertex.includes('tMap'), 'a stage declares only the textures it reads');
});

t('WGSL: uniforms are laid out by WGSL\'s rules: rows of numbers get sixteen bytes each, a vec3 leaves room after it, a bool is a whole number', () => {
  const r = translate({ vertex: V('', 'uniform float a; uniform vec3 b; uniform float c; uniform vec2 d; uniform mat3 m; uniform bool on; uniform float w[3]; uniform vec3 p[2]; uniform vec4 q[2]; uniform int n; uniform vec2 e[2];'), fragment: F('o = vec4(1.0);') });
  const at = Object.fromEntries(r.uniforms.map((u) => [u.name, u.offset]));
  assertEqual(JSON.stringify(at), JSON.stringify({ a: 16, b: 32, c: 44, d: 48, m: 64, on: 112, w: 128, p: 176, q: 208, n: 240, e: 256 }));
  assertEqual(r.uniformBytes, 288);
  has(r.vertex, 'w: array<vec4f, 3>,'); has(r.vertex, 'p: array<vec3f, 2>,'); has(r.vertex, 'e: array<vec4f, 2>,'); has(r.vertex, 'on: u32,');
  const f = frag('float s = w[1] + e[1].y; if (on) { s += p[1].z; } o = vec4(s);', 'uniform float w[3]; uniform vec2 e[2]; uniform vec3 p[2]; uniform bool on;');
  has(f, 'gl_u.w[1].x'); has(f, 'gl_u.e[1].xy.y'); has(f, 'if ((gl_u.on != 0u))');
  throws(() => translate({ vertex: V('', 'uniform float k;'), fragment: F('o = vec4(k);', 'uniform vec2 k;') }), "'k' is one type in the vertex shader and another");
});

t('WGSL: the preprocessor: defines from the material and from the shader, with and without arguments, #if / #ifdef / #elif / #else', () => {
  const src = `
    #define HALF(x) ((x) * 0.5)
    #define STEPS 4
    #ifdef WARM
      const vec3 TINT = vec3(1.0, 0.5, 0.2);
    #elif defined(COLD) && STEPS > 2
      const vec3 TINT = vec3(0.2, 0.5, 1.0);
    #else
      const vec3 TINT = vec3(1.0);
    #endif
    #if LEVEL >= 2
      const float GAIN = 2.0;
    #else
      const float GAIN = 1.0;
    #endif`;
  const body = 'float s = 0.0; for (int i = 0; i < STEPS; i++) { s += HALF(float(i)); } o = vec4(TINT * s * GAIN, 1.0);';
  const warm = frag(body, src, { defines: { WARM: 1, LEVEL: 2 } }), cold = frag(body, src, { defines: { COLD: 1 } }), plain = frag(body, src);
  has(warm, 'const TINT: vec3f = vec3f(1.0, 0.5, 0.2);'); has(warm, 'const GAIN: f32 = 2.0;');
  has(cold, 'const TINT: vec3f = vec3f(0.2, 0.5, 1.0);'); has(cold, 'const GAIN: f32 = 1.0;');
  has(plain, 'const TINT: vec3f = vec3f(1.0);');
  has(plain, 'for (var i: i32 = 0; (i < 4); i++) {'); has(plain, 's += (f32(i) * 0.5);');
});

t('WGSL: what GLSL has and WGSL has not: parts of a vector set together, out parameters, overloads, a ternary that calls, mod, a reversed smoothstep', () => {
  const f = frag(`
    vec3 p = vec3(1.0); p.xz *= 0.5; p.yx = vec2(2.0, 3.0);
    float a; vec2 b; split(p, a, b); split(p, a, o.xy);
    float m = mod(p.x, 2.0) + mod(p, 2.0).y + mod(p, vec3(3.0)).z;
    float e = smoothstep(0.5, 0.1, a) + smoothstep(vec3(0.0), vec3(1.0), p).x + step(0.5, p).y + max(p, 0.0).z + clamp(p, 0.0, 1.0).x;
    float t = a > 0.0 ? noise(p) : 1.0;
    float u = a > 0.0 ? 2.0 : 1.0;
    o = vec4(blend(p), blend(p, 0.5).x + m + e + t + u);`,
  `uniform sampler2D tNoise;
    void split(vec3 v, out float a, out vec2 b) { a = v.x; b = v.yz; }
    float noise(vec3 q) { return texture(tNoise, q.xy).r; }
    vec3 blend(vec3 c) { return c * 0.5; }
    vec3 blend(vec3 c, float k) { c *= k; return c; }`);
  has(f, 'let gl_t0 = (p.xz * 0.5);'); has(f, 'p.x = gl_t0.x;'); has(f, 'p.z = gl_t0.y;'); has(f, 'p.y = gl_t1.x;');
  has(f, 'fn split(v: vec3f, a: ptr<function, f32>, b: ptr<function, vec2f>) {'); has(f, '(*a) = v.x;'); has(f, 'split(p, &a, &b);');
  has(f, 'var gl_t2: vec2f;', 'something that is not a plain local is written through a temporary:'); has(f, 'split(p, &a, &gl_t2);'); has(f, 'o.x = gl_t3.x;');
  has(f, 'fn gl_mod_f32_f32(a: f32, b: f32) -> f32 { return a - b * floor(a / b); }'); has(f, 'gl_mod_vec3f_f32(p, 2.0)'); has(f, 'gl_mod_vec3f_vec3f(');
  has(f, 'gl_smoothstep_f32(0.5, 0.1, a)', 'written out, because WGSL leaves a reversed smoothstep open:'); has(f, 'step(vec3f(0.5), p)'); has(f, 'max(p, vec3f(0.0))'); has(f, 'clamp(p, vec3f(0.0), vec3f(1.0))');
  has(f, 'if ((a > 0.0)) {', 'only the side that is chosen calls the function:'); has(f, 'select(1.0, 2.0, (a > 0.0))', 'a ternary of plain values is a select:');
  has(f, 'fn blend(c: vec3f) -> vec3f {'); has(f, 'fn blend_gl1(gl_p_c: vec3f, k: f32) -> vec3f {'); has(f, 'var c = gl_p_c;', 'a parameter that is changed becomes a variable:'); has(f, 'blend_gl1(p, 0.5)');
  // one of two matrices: WGSL's select() does not take them, so an if chooses (found on a real WebGPU, where the splats' shadow shader would not build)
  const m = frag('float k = 2.0; mat3 j = k > 0.5 ? mat3(1.0) : mat3(k, 0.0, 0.0, 0.0, k, 0.0, 0.0, 0.0, 0.0); vec2 d = k > 1.0 ? vec2(k, 0.0) : vec2(0.0, k); o = vec4(j[0], d.x);');
  has(m, 'var gl_t0: mat3x3f;'); has(m, 'if ((k > 0.5)) { gl_t0 = '); has(m, 'var j: mat3x3f = gl_t0;'); has(m, 'select(vec2f(0.0, k), vec2f(k, 0.0), (k > 1.0))', 'a vector still is a select:');
  assert(!/select\(mat/.test(m), 'no select() of matrices: ' + m);
});

t('WGSL: textures: a shadow sampler compares, a vertex shader reads the first level, texelFetch loads, a sampler passed to a function takes its sampler along', () => {
  const r = translate({
    vertex: V('float h = texture(tHeight, position.xy).r; vec4 b = texelFetch(tBones, ivec2(0, 1), 0); gl_PointSize = h + b.x + float(textureSize(tHeight, 0).x);', 'uniform sampler2D tHeight; uniform sampler2D tBones;'),
    fragment: F('o = vec4(texture(tShadow, vec3(0.5)), blur(tMap, vec2(0.5)).rgb) * texture(tFog, vec3(0.5)).r * textureLod(tMap, vec2(0.5), 2.0).a;', 'uniform sampler2DShadow tShadow; uniform sampler2D tMap; uniform highp sampler3D tFog;\nvec4 blur(sampler2D t, vec2 uv) { return texture(t, uv) + texture(t, uv + 0.01); }'),
  });
  has(r.vertex, 'textureSampleLevel(tHeight, gl_s_tHeight, position.xy, 0.0)'); has(r.vertex, 'textureLoad(tBones, vec2i(0, 1), 0)'); has(r.vertex, 'vec2i(textureDimensions(tHeight, 0))');
  has(r.fragment, 'var tShadow: texture_depth_2d;'); has(r.fragment, 'var gl_s_tShadow: sampler_comparison;'); has(r.fragment, 'textureSampleCompareLevel(t, s, c.xy, c.z)'); has(r.fragment, 'gl_shadow(tShadow, gl_s_tShadow, vec3f(0.5))');
  has(r.fragment, 'fn blur(t: texture_2d<f32>, gl_s_t: sampler, uv: vec2f) -> vec4f {'); has(r.fragment, 'blur(tMap, gl_s_tMap, vec2f(0.5))');
  has(r.fragment, 'var tFog: texture_3d<f32>;'); has(r.fragment, 'textureSampleLevel(tMap, gl_s_tMap, vec2f(0.5), 2.0)');
  assertEqual(r.samplers.map((s) => `${s.name}@${s.binding}`).join(), 'tHeight@1,tBones@3,tShadow@5,tMap@7,tFog@9');
  assertEqual(r.pointSize, true, 'the renderer is told the shader sets a point size');
});

t('WGSL: built-in values keep their WebGL meaning: gl_FragCoord from the bottom, dFdy upwards, points as squares with gl_PointCoord', () => {
  const r = translate({ vertex: V('gl_PointSize = 8.0;'), fragment: F('vec2 d = vec2(dFdx(gl_FragCoord.x), dFdy(gl_FragCoord.y)); if (!gl_FrontFacing) discard; o = vec4(gl_PointCoord, d);'), points: true });
  has(r.fragment, 'select(gl_i.gl_fc.y, gl_u.gl_v.y - gl_i.gl_fc.y, gl_u.gl_v.x > 0.0)'); has(r.fragment, '(dpdy(gl_FragCoord.y) * -sign(gl_u.gl_v.x))'); has(r.fragment, 'gl_PointCoord = gl_i.gl_pc;'); has(r.fragment, 'discard;');
  has(r.vertex, 'gl_VertexID = i32(gl_ii);', 'each point is a copy of a square:'); has(r.vertex, 'gl_Position.xy + gl_c * gl_PointSize * gl_u.gl_v.zw * gl_Position.w'); has(r.vertex, 'gl_o.gl_pc = vec2f(gl_c.x + 0.5, 0.5 - gl_c.y);');
  const plain = translate({ vertex: V('gl_PointSize = 8.0;'), fragment: F('o = vec4(gl_PointCoord, 0.0, 1.0);') });
  has(plain.fragment, 'gl_PointCoord = vec2f(0.5);'); assert(!plain.vertex.includes('gl_corners'), 'without points: true nothing is added');
});

t('WGSL: structs, arrays, matrices built every way, whole numbers and their bits, loops of every kind, names WGSL keeps for itself', () => {
  const f = frag(`
    Hit h = Hit(1.0, vec3(0.0)); float w[3]; w[0] = K[1].x; int n = w.length();
    mat3 r = mat3(uM); mat4 d = mat4(2.0); mat2 q = mat2(1.0, 0.0, 0.0, 1.0); mat3 c = mat3(vec3(1.0), vec3(2.0), vec3(3.0)); mat3 inv = inverse(r);
    uint bits = uint(n) * 747796405u; bits = (bits >> 16) ^ bits; int sh = n << 2; bool both = (n > 0) ^^ (sh > 0);
    float filter = 0.0, target = 1.0;
    for (int i = 0, j = 4; i < j; i++, j--) { filter += float(i); }
    int k = 0; while (k < 3) { k++; if (k == 2) continue; } do { k--; } while (k > 0);
    vec3 v = vec3(ivec3(1, 2, 3)) + vec3(vec4(1.0)) + r[1] + (d * vec4(1.0)).xyz; bvec3 lt = lessThan(v, vec3(1.0));
    float f = float(n) + float(both) + h.t + filter + target + q[0][0] + c[2].z + inv[0].x + float(bits) + atan(v.y, v.x) + inversesqrt(v.x) + float(any(lt)) + float(v == vec3(0.0));
    o = vec4(v, f);`,
  'struct Hit { float t; vec3 n; };\nconst vec3 K[2] = vec3[2](vec3(1.0), vec3(2.0));\nuniform mat4 uM;');
  has(f, 'struct Hit { t: f32, n: vec3f }'); has(f, 'const K: array<vec3f, 2> = array<vec3f, 2>(vec3f(1.0), vec3f(2.0));'); has(f, 'var w: array<f32, 3>;'); has(f, 'var n: i32 = 3;');
  has(f, 'fn gl_mat3_from_mat4(m: mat4x4f) -> mat3x3f { return mat3x3f(m[0].xyz, m[1].xyz, m[2].xyz); }'); has(f, '(mat4x4f(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0) * 2.0)'); has(f, 'fn gl_inverse_mat3(');
  has(f, '(bits >> 16u)'); has(f, '(n << 2u)'); has(f, '((n > 0) != (sh > 0))');
  has(f, 'var filter_: f32 = 0.0;', 'a name WGSL keeps for itself is changed:'); has(f, 'var target_: f32 = 1.0;');
  has(f, 'continuing {', 'two updates in a for loop:'); has(f, 'while ((k < 3)) {'); has(f, 'continuing { break if !((k > 0)); }');
  has(f, 'vec3f(vec3i(1, 2, 3))'); has(f, 'vec4f(1.0).xyz'); has(f, 'atan2(v.y, v.x)'); has(f, 'inverseSqrt(v.x)'); has(f, '(v < vec3f(1.0))'); has(f, 'all(v == vec3f(0.0))');
});

t('WGSL: a shader that cannot be translated says what and where', () => {
  throws(() => frag('o = vec4(nope(1.0));'), "'nope' is not a function this shader declares");
  throws(() => frag('o = vec4(missing);'), "'missing' is not declared");
  throws(() => frag('switch (1) { default: break; } o = vec4(1.0);'), 'switch is not understood');
  throws(() => frag('o = vec4(1.0)'), "';' was expected");
  throws(() => translate({ vertex: V(''), fragment: 'in vec2 vUv; out vec4 o; void main() { o = vec4(vUv, 0.0, 1.0); }' }), "reads 'vUv', which the vertex shader does not write");
  throws(() => translate({ vertex: 'in vec3 position;', fragment: F('o = vec4(1.0);') }), 'has no main()');
  let line = 0;
  try { frag('o = vec4(1.0);\n  o.x = wrong;'); } catch (e) { line = Number((/line (\d+)/.exec(e.message) || [])[1]); }
  assertEqual(line, 4, 'the line of the shader is named');
});

t('WGSL: a vertex shader that keeps what it writes becomes a compute shader over buffers, and may look any element up by its number', () => {
  const r = translate({
    vertex: 'in vec4 aPos; in vec3 aVel; out vec4 oPos; out vec3 oVel; uniform float uDt;\nvoid main() { vec3 other = near(gl_VertexID + 1).xyz; oVel = aVel + (other - aPos.xyz) * uDt; oPos = vec4(aPos.xyz + oVel * uDt, aPos.w + uDt); gl_Position = vec4(0.0); }',
    fragment: 'out vec4 o; void main() { o = vec4(0.0); }', feedback: { oPos: 'aPos', oVel: 'aVel' }, sizes: { aPos: 4, aVel: 3 }, lookup: { near: 'aPos' },
  });
  assertEqual(r.vertex, null); assertEqual(r.fragment, null);
  has(r.compute, '@group(1) @binding(0) var<storage, read> gl_in0: array<f32>;'); has(r.compute, '@group(1) @binding(2) var<storage, read_write> gl_out0: array<f32>;');
  has(r.compute, '@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gl_id: vec3u) {'); has(r.compute, 'if (gl_i >= u32(gl_u.gl_v.x)) { return; }');
  has(r.compute, 'aVel = vec3f(gl_in1[gl_i * 3u + 0u], gl_in1[gl_i * 3u + 1u], gl_in1[gl_i * 3u + 2u]);'); has(r.compute, 'gl_out1[gl_i * 3u + 2u] = oVel.z;');
  has(r.compute, 'fn gl_at0(gl_i: u32) -> vec4f {'); has(r.compute, 'gl_at0(u32((gl_VertexID + 1)))');
  assertEqual(JSON.stringify(r.inputs), '[{"name":"aPos","size":4,"binding":0},{"name":"aVel","size":3,"binding":1}]');
  assertEqual(JSON.stringify(r.outputs), '[{"name":"oPos","attribute":"aPos","size":4,"binding":2},{"name":"oVel","attribute":"aVel","size":3,"binding":3}]');
});

t('WGSL: the shaders the package ships translate: lit, plain and pictured surfaces, shadows, particles, a pass and bloom', async () => {
  const { G } = await glForTests(), { createLights, standard, basic, textured, depthMaterial, createParticles, createPass, createBloom } = G;
  const lights = createLights(), ok = (m, extra) => { const r = translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines, ...extra }); assert((r.vertex || r.compute).length > 200); return r; };
  const std = ok(standard(lights, { color: '#ffffff' }));
  assert(std.uniforms.some((u) => u.name === 'uPointPos' && u.length === 8) && std.samplers.some((s) => s.name === 'tSunShadow' && s.type === 'sampler2DShadow') && std.samplers.some((s) => s.name === 'tBones'), 'the lit surface: lamps, the sun\'s shadow, bones');
  assert(std.uniforms.some((u) => u.name === 'uLampVP' && u.length === 8) && std.uniforms.some((u) => u.name === 'uPointDir' && u.length === 8) && std.samplers.some((s) => s.name === 'tLampShadow' && s.type === 'sampler2DShadow'), 'and the lamps\' cones and their shadows');
  assertEqual(std.attributes.map((a) => a.name).join(), 'position,normal,uv,color,instanceMatrix,instanceColor,skinIndex,skinWeight');
  ok(basic(lights, {})); ok(depthMaterial());
  ok(textured(lights, { map: { width: 1, height: 1 }, normalMap: { width: 1, height: 1 }, alphaTest: 0.5 }));
  const p = createParticles(lights, { count: 16, force: 'vel += normalize(uTarget - pos) * dt;', uniforms: { uTarget: { value: [0, 1, 0] } } });
  ok(p.material);
  const step = ok(p.step, { feedback: p.step.feedback, sizes: { aPos: 4, aVel: 4 } });
  assert(step.compute.includes('gl_out0[gl_i * 4u + 3u] = oPos.w;') && step.uniforms.some((u) => u.name === 'uTarget'), 'the particles\' step, with a force of the page\'s own');
  ok(createPass('in vec2 vUv; out vec4 o; uniform sampler2D tScene; void main() { o = texture(tScene, vUv); }', { tScene: { value: null } }).material);
  const made = [];
  const bloom = createBloom({ target: () => ({ texture: {}, dispose() {} }), setTarget() {}, clear() {}, draw(g, m) { made.push(m); } }, { levels: 3 });
  bloom.setSize(64, 64); bloom.render({});
  assert(made.length >= 3, 'bloom draws its passes');
  for (const m of made) ok(m);
});

t('compute: the step is wrapped the same for both renderers; WebGL2 looks other elements up in a texture, WebGPU in the buffer', async () => {
  const { compute } = (await glForTests()).G;
  const make = (backend) => compute({ backend }, { count: 1500, state: { position: { size: 3, data: (i) => [i, 0, 0] }, heat: { size: 1 } }, uniforms: { uDt: { value: 0.1 } }, step: 'uniform float uDt;\nvoid main() { position += (at_position((index + 1) % count) - position) * uDt; heat += uDt; }' });
  const gl = make('webgl2'), gpu = make('webgpu');
  has(gl.material.vertex, 'uniform highp sampler2D t_a_position;'); has(gl.material.vertex, 'vec3 at_position(int j) {'); assert(!gl.material.vertex.includes('at_heat('), 'only what is looked up gets a texture');
  assert(!gpu.material.vertex.includes('sampler2D'), 'WebGPU reads the buffer itself');
  for (const c of [gl, gpu]) { has(c.material.vertex, 'const int count = 1500;'); has(c.material.vertex, 'void step_()'); has(c.material.vertex, 'o_position = position;'); assertEqual(JSON.stringify(c.material.feedback), '{"o_position":"a_position","o_heat":"a_heat"}'); assertEqual(JSON.stringify(c.material.lookup), '{"at_position":"a_position"}'); }
  const r = translate({ vertex: gpu.material.vertex, fragment: gpu.material.fragment, feedback: gpu.material.feedback, sizes: { a_position: 3, a_heat: 1 }, lookup: gpu.material.lookup });
  has(r.compute, 'fn gl_at0(gl_i: u32) -> vec3f {'); has(r.compute, 'gl_out1[gl_i * 1u + 0u] = o_heat;');
  // looked up as a texture, the values fill whole rows: 1500 elements take two rows of 1024
  const a = gl.attribute('position');
  assertEqual(a.shared[0].attributes.a_position.data.length, 2048 * 3); assertEqual(a.shared[0].attributes.a_position.data[3 * 7], 7, 'element 7 starts where data() put it');
  assertEqual(a.shared[0].count, 1500);
  throws(() => compute({ backend: 'webgl2' }, { count: 4, state: { x: { size: 1 } }, step: 'float f() { return 1.0; }' }), 'the step needs a void main()');
});
