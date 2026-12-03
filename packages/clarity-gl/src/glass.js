// @clarity-js/gl — light through glass: what is behind a thing of glass, seen through it, bent.
//
//   const pane = glass(standard(lights, { color: '#101418', roughness: 0.05, opacity: 0.12 }), { ior: 1.5, thickness: 0.4, tint: '#d8f0ff' })
//   createLens({ passes: [refraction(), …] })
//
// A see-through surface drawn by blending lets the picture behind it through unchanged. Glass
// bends it: a ball of glass shows the room upside down and small, a thick pane shifts what is
// behind it sideways, frosted glass blurs it. With the refraction() pass, a mesh whose material
// was made glass is drawn after the solid scene, and each of its pixels takes the picture
// behind it from where a ray of light, bent on its way into the glass and gone `thickness`
// through it, would come out.
//
// Glass is seen through glass: the things of glass are drawn from the furthest to the nearest,
// in a few goes (refraction({ layers })), and each go bends the picture as the goes before it
// left it. A glass in front of a bottle shows the bottle, bent again. And the colours part
// where the glass is told to part them (`dispersion`): red is bent a little less than green,
// blue a little more, so a bright edge seen through a prism has a red side and a blue side.
//
// What that is not: a ray that is followed through the thing. The glass is as thick as you say
// everywhere, the ray is bent once, what is outside the picture cannot be bent into it, and two
// things of glass drawn in the same go (more of them than there are goes) do not show each other.

import { material } from './gl.js';
import { createPass } from './fx.js';
import { linear } from './lit.js';

const BIT = 1 << 23;
const MAIN = /void\s+main\s*\(\s*\)/;
// A main() round the material's own. The material has worked out what the surface itself looks
// like (its glints, what it mirrors): that is laid over the bent picture by its opacity, and by
// more where the glass is seen at a slant, as glass is.
const BEND = (out) => `
uniform sampler2D tGlassBack; uniform sampler2D tGlassDepth; uniform vec2 uGlassPixel; uniform mat4 uGlassView; uniform mat4 uGlassProj; uniform vec4 uGlass; uniform vec3 uGlassTint; uniform vec2 uGlassZ; uniform float uGlassSpread;
float glassNoise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// bent on its way in, gone through the glass, and out again: where that is in the picture. Not what is in front of
// the glass, nor off the edge of the picture: there it is seen straight through
vec2 glassFrom(vec3 at, vec3 v, vec3 n, float ior, vec2 uv, float here) {
  vec4 way = uGlassProj * vec4(at + refract(v, n, 1.0 / ior) * uGlass.y, 1.0);
  vec2 from = way.xy / way.w * 0.5 + 0.5;
  if (from.x < 0.0 || from.x > 1.0 || from.y < 0.0 || from.y > 1.0 || texture(tGlassDepth, from).x * uGlassZ.x + uGlassZ.y < here) from = uv;
  return from;
}
void main() {
  glassMain();
  vec4 at = uGlassView * vec4(vW, 1.0), clip = uGlassProj * at;
  vec2 uv = gl_FragCoord.xy * uGlassPixel;
  if (clip.z / clip.w * 0.5 + 0.5 > texture(tGlassDepth, uv).x * uGlassZ.x + uGlassZ.y + 0.00002) discard;        // behind something solid
  vec3 n = normalize((uGlassView * vec4(gl_FrontFacing ? vN : -vN, 0.0)).xyz), v = uGlassProj[3][3] > 0.5 ? vec3(0.0, 0.0, -1.0) : normalize(at.xyz);
  float here = clip.z / clip.w * 0.5 + 0.5;
  vec2 from = glassFrom(at.xyz, v, n, uGlass.x, uv, here);
  // the colours part: red bent a little less, blue a little more
  vec2 red = from, blue = from;
  if (uGlassSpread > 0.0) { red = glassFrom(at.xyz, v, n, max(1.0, uGlass.x - uGlassSpread), uv, here); blue = glassFrom(at.xyz, v, n, uGlass.x + uGlassSpread, uv, here); }
  vec3 back = vec3(0.0);
  if (uGlass.z > 0.0) {
    float turn = glassNoise(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 16; i++) {
      float k = sqrt((float(i) + 0.5) / 16.0), a = turn + float(i) * 2.39996;
      vec2 off = vec2(cos(a) * uGlassPixel.x / uGlassPixel.y, sin(a)) * (uGlass.z * k);
      vec3 one = textureLod(tGlassBack, from + off, 0.0).rgb;
      if (uGlassSpread > 0.0) { one.r = textureLod(tGlassBack, red + off, 0.0).r; one.b = textureLod(tGlassBack, blue + off, 0.0).b; }
      back += one;
    }
    back /= 16.0;
  } else {
    back = textureLod(tGlassBack, from, 0.0).rgb;
    if (uGlassSpread > 0.0) { back.r = textureLod(tGlassBack, red, 0.0).r; back.b = textureLod(tGlassBack, blue, 0.0).b; }
  }
  float f0 = (uGlass.x - 1.0) / (uGlass.x + 1.0), slant = f0 * f0 + (1.0 - f0 * f0) * pow(1.0 - max(dot(n, -v), 0.0), 5.0);
  float own = clamp(${out}.a + (1.0 - ${out}.a) * slant * uGlass.w, 0.0, 1.0);
  ${out} = vec4(mix(back * uGlassTint, ${out}.rgb, own), 1.0);
}
`;

/**
 * Make a material glass: with the refraction() pass in the lens, what is behind a mesh drawn
 * with it is seen through it, bent. The material itself is what the surface of the glass looks
 * like (its glints, what it mirrors); its opacity is how much of that lies over what is seen
 * through: give it a dark colour, little roughness and a low opacity.
 *
 * ior (1.5): how strongly the glass bends light (water 1.33, glass 1.5, diamond 2.4; 1: not at
 * all) · thickness (0.5): how far light goes through it, in the scene's units: more bends
 * further · tint ('#ffffff'): the colour it gives what is seen through it · frost (0): how much
 * it blurs what is behind, 0 … 1 · edge (1): how much more of its own surface shows where it is
 * seen at a slant (0: none) · dispersion (0): how far the colours part in it (window glass about
 * 0.3, flint glass 0.55, diamond 0.36: twenty over the glass's Abbe number, as glTF counts it; more
 * for show).
 * → the material. glass(material, null) makes it plain again. Without the pass, it is drawn as
 * the material it is.
 */
export function glass(mat, options = {}) {
  mat.glass = options && { ior: 1.5, thickness: 0.5, tint: '#ffffff', frost: 0, edge: 1, dispersion: 0, ...(mat.glass || {}), ...options };
  return mat;
}

/**
 * Light bent through glass: a pass for createLens({ passes: [refraction()] }), after
 * transparency() if both are used. It takes over the meshes whose material was made glass with
 * glass() (and whose vertex shader hands on `vW` and `vN`, as all the package's materials do), draws them after
 * the solid scene, and gives each pixel the picture behind it from where a ray bent into the
 * glass would come out.
 *
 * layers (4): in how many goes the things of glass are drawn, from the furthest to the nearest. Each go
 * after the first sees the glass drawn before it (glass through glass) and costs a copy of the picture;
 * with one thing of glass, or layers: 1, there is one go and no copy.
 *
 * A mesh that becomes glass is drawn as its own material for one picture and as glass from the
 * next.
 */
export function refraction({ layers = 4 } = {}) {
  const goes = Math.max(1, layers | 0);
  return ({ renderer, scene, invalidate }) => {
    const shared = { tGlassBack: { value: null }, tGlassDepth: { value: null }, uGlassPixel: { value: [1, 1] }, uGlassView: { value: null }, uGlassProj: { value: null }, uGlassZ: { value: [1, 0] } };
    const made = new WeakMap(), kept = new Map(), NOW = 1 << 22;
    let scratch = null;
    // how far in front of the eye a mesh is (the middle of the ball round it): what is furthest is drawn first
    const depthOf = (n, v) => { const w = n.world, ball = n.geometry._measure ? n.geometry._measure() : null, c = ball ? ball.center : [0, 0, 0], x = w[0] * c[0] + w[4] * c[1] + w[8] * c[2] + w[12], y = w[1] * c[0] + w[5] * c[1] + w[9] * c[2] + w[13], z = w[2] * c[0] + w[6] * c[1] + w[10] * c[2] + w[14]; return v[2] * x + v[6] * y + v[10] * z + v[14]; };
    const copy = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }', { tColor: { value: null } });
    let stamp = 0;
    // a shader that says where each point is and which way it faces (vW, vN: all the package's lit and plain materials do)
    const has = (src, way, name) => new RegExp('\\b' + way + '\\s+vec3\\s+' + name + '\\b').test(src);
    const able = (m) => !!m.glass && has(m.vertex, 'out', 'vW') && has(m.vertex, 'out', 'vN');
    const twin = (m) => {
      let v = made.get(m);
      const as = Object.keys(m.uniforms).length + JSON.stringify(m.defines);
      if (!v || v.fragment !== m.fragment || v.vertex !== m.vertex || v.as !== as) {
        const out = (/out\s+vec4\s+(\w+)\s*;/.exec(m.fragment) || [0, 'o'])[1], own = { uGlass: { value: [1.5, 0.5, 0, 1] }, uGlassTint: { value: [1, 1, 1] }, uGlassSpread: { value: 0 } };
        made.set(m, v = { fragment: m.fragment, vertex: m.vertex, as, own, mat: material({ vertex: m.vertex, fragment: m.fragment.replace(MAIN, 'void glassMain()') + (has(m.fragment, 'in', 'vW') ? '' : '\nin vec3 vW;') + (has(m.fragment, 'in', 'vN') ? '' : '\nin vec3 vN;') + BEND(out), uniforms: { ...m.uniforms, ...shared, ...own }, defines: m.defines, blend: null, depthTest: false, depthWrite: false, cull: m.cull }) });
      }
      const g = m.glass;
      v.own.uGlass.value = [Math.max(1, Number(g.ior) || 1), Number(g.thickness) || 0, Math.max(0, Number(g.frost) || 0) * 0.06, Number(g.edge ?? 1)];
      v.own.uGlassTint.value = linear(g.tint);
      v.own.uGlassSpread.value = Math.max(0, Number(g.dispersion) || 0) * 0.025 * (v.own.uGlass.value[0] - 1);       // half the gap between how red and blue are bent
      return v.mat;
    };
    const back = (n) => { n.layers = (n.layers & ~BIT) | 1; };
    const walk = (n, fn) => { if (n.visible === false) return; if (n.geometry && n.material) fn(n); for (const c of n.children) walk(c, fn); };
    return {
      stage: 'light', depth: true, kind: 'refraction',
      /** Give the meshes back: they are drawn with the scene again, as the materials they are (a tool stepped over this pass; dispose() does the same). */
      rest() { for (const n of kept.keys()) back(n); kept.clear(); },
      setSize(w, h) { shared.uGlassPixel.value = [1 / w, 1 / h]; scratch?.dispose(); scratch = null; this._size = [w, h]; },
      render(input, output, frame) {
        const mine = [], fresh = [];
        stamp++;
        walk(scene, (n) => {
          const is = able(n.material);
          if (kept.has(n)) { if (is) { kept.set(n, stamp); mine.push(n); } } else if (is && (n.layers & 1)) fresh.push(n);
        });
        for (const [n, seen] of kept) if (seen !== stamp) { kept.delete(n); back(n); }
        copy.uniforms.tColor.value = input; copy.render(renderer, output);
        if (mine.length) {
          shared.tGlassBack.value = input; shared.tGlassDepth.value = frame.depth; shared.uGlassZ.value = frame.reversed ? [-1, 1] : [1, 0]; shared.uGlassView.value = frame.camera.view; shared.uGlassProj.value = frame.camera.projection;
          for (const n of mine) { n._own = n.material; n.material = twin(n._own); }
          // from the furthest to the nearest, in a few goes: each go after the first bends the picture with the glass before it in it
          const count = output && this._size ? Math.min(goes, mine.length) : 1;
          if (count > 1) {
            const view = frame.camera.view, each = Math.ceil(mine.length / count);
            for (const n of mine) n._far = depthOf(n, view);
            mine.sort((a, b) => a._far - b._far);
            for (let from = 0; from < mine.length; from += each) {
              const group = mine.slice(from, from + each);
              if (from > 0) {
                scratch ??= renderer.target(this._size[0], this._size[1]);
                copy.uniforms.tColor.value = output.texture; copy.render(renderer, scratch);
                shared.tGlassBack.value = scratch.texture;
              }
              for (const n of group) n.layers |= NOW;
              renderer.setTarget(output);
              renderer.render(scene, frame.camera, { layers: NOW });
              for (const n of group) n.layers &= ~NOW;
            }
            for (const n of mine) n._far = undefined;
          } else {
            renderer.setTarget(output);
            renderer.render(scene, frame.camera, { layers: BIT });
          }
          for (const n of mine) { n.material = n._own; n._own = undefined; }
        }
        for (const n of fresh) { kept.set(n, stamp); n.layers = (n.layers & ~1) | BIT; }
        if (fresh.length) invalidate?.('glass', 'taken over');
      },
      dispose() { this.rest(); scratch?.dispose(); scratch = null; },
    };
  };
}
