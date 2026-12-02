// @clarity-js/gl — see-through things drawn right whatever order they come in.
//
//   createLens({ passes: [transparency(), …] })
//
// Glass in front of glass is drawn by laying one over the other, the further first. That needs
// an order, and there is not always one: two panes that cross are each in front of the other
// somewhere, a hundred drifting shards change places every frame, and a thing far away may have
// its middle nearer than a near thing's. With this pass no order is needed. Every see-through
// surface adds itself into two sums: its colour, counted by how much it covers and by how near it
// is, and how much it lets through. Sums come out the same in any order. The picture gets, at
// each pixel, the weighted colour over what was already there, by how much all the surfaces
// together let through (weighted blended transparency: McGuire & Bavoil, 2013).
//
// What that gives: no popping when things pass each other, crossing surfaces drawn as crossing,
// and one surface alone exactly what it was. What it does not: where several surfaces overlap,
// their colours are mixed by nearness instead of laid one over the other, so a strongly coloured
// far pane shows a little through a near one that would have hidden it more. Lights added
// to the picture (blend 'add': sparks, glows) are not surfaces; they are drawn as before, under
// the see-through things.

import { material } from './gl.js';
import { createPass } from './fx.js';

const BIT = 1 << 22;
const MAIN = /void\s+main\s*\(\s*\)/;

// a material's own shaders, with a main() round theirs: the vertex shader also says how deep the
// corner is, the fragment shader leaves out what is behind the solid scene and writes its part of
// one of the two sums in place of its colour
const TELL = '\nout vec2 vOit;\nvoid main() { oitMain(); vOit = gl_Position.zw; }\n';
const sums = (out, which) => `
in vec2 vOit; uniform sampler2D tOitDepth; uniform vec2 uOitPixel; uniform mat4 uOitProj; uniform float uOitRange; uniform vec2 uOitZ;
void main() {
  oitMain();
  float n = vOit.x / vOit.y;
  if (n * 0.5 + 0.5 > texture(tOitDepth, gl_FragCoord.xy * uOitPixel).x * uOitZ.x + uOitZ.y + 0.00002) discard;
  float a = clamp(${out}.a, 0.0, 0.999);
  ${which === 'a' ? `float z = abs((uOitProj[3][2] - n * uOitProj[3][3]) / (n * uOitProj[2][3] - uOitProj[2][2])) / uOitRange;
  float w = a * clamp(0.3 / (0.00001 + z * z * z), 0.01, 300.0);
  ${out} = vec4(min(${out}.rgb, vec3(16.0)) * w, w);` : `${out} = vec4(-log(1.0 - a));`}
}
`;
const OVER = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tSum; uniform sampler2D tLet;
void main() {
  vec4 c = texture(tColor, vUv), s = texture(tSum, vUv);
  float through = exp(-texture(tLet, vUv).r);
  o = vec4(s.rgb / max(s.a, 0.00001) * (1.0 - through) + c.rgb * through, c.a);
}`;

/**
 * See-through surfaces drawn right whatever order they come in: a pass for
 * createLens({ passes: [transparency()] }), put first. It takes over every mesh whose material
 * blends ('alpha': an opacity under 1, a picture with see-through parts, words, sprites) and
 * tests depth; they need nothing changed. Meshes that add light ('add') and those drawn over
 * everything (depthTest: false) are left as they were.
 *
 * range (20): about how far from the camera the see-through part of the scene reaches, in its
 * own units. A surface counts by one over the cube of its distance, so of two the nearer shows
 * the more; nearer than a tenth of the range and further than three times it, all count alike.
 * It may be a function or a signal.
 *
 * A mesh that turns see-through is drawn the old way for one picture and this way from the
 * next. Where light cannot be kept in float pictures (some old phones) the pass does nothing,
 * and see-through things are drawn the old way.
 */
export function transparency({ range = 20 } = {}) {
  return ({ renderer, scene, invalidate }) => {
    const boxes = { tOitDepth: { value: null }, uOitPixel: { value: [1, 1] }, uOitProj: { value: null }, uOitRange: { value: 20 }, uOitZ: { value: [1, 0] } };
    const made = new WeakMap(), kept = new Map();
    const over = createPass(OVER, { tColor: { value: null }, tSum: { value: null }, tLet: { value: null } });
    const copy = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = texture(tColor, vUv); }', { tColor: { value: null } });
    let sum = null, lets = null, stamp = 0;
    // the two shaders a material is drawn with here, made once for each shader it has
    const twins = (m) => {
      let v = made.get(m);
      const as = Object.keys(m.uniforms).length + JSON.stringify(m.defines);      // boxes and switches a material was given since
      if (!v || v.fragment !== m.fragment || v.vertex !== m.vertex || v.as !== as) {
        const out = (/out\s+vec4\s+(\w+)\s*;/.exec(m.fragment) || [0, 'o'])[1], vertex = m.vertex.replace(MAIN, 'void oitMain()') + TELL, fragment = m.fragment.replace(MAIN, 'void oitMain()');
        const twin = (which) => material({ vertex, fragment: fragment + sums(out, which), uniforms: { ...m.uniforms, ...boxes }, defines: m.defines, blend: 'add', depthTest: false, depthWrite: false, cull: m.cull });
        made.set(m, v = { fragment: m.fragment, vertex: m.vertex, as, a: twin('a'), b: twin('b') });
      }
      return v;
    };
    const back = (n) => { n.layers = (n.layers & ~BIT) | 1; };
    const walk = (n, fn) => { if (n.visible === false) return; if (n.geometry && n.material) fn(n); for (const c of n.children) walk(c, fn); };
    const free = () => { sum?.dispose(); lets?.dispose(); sum = lets = null; };
    return {
      stage: 'light', depth: true, kind: 'transparency',
      /** Give the meshes back: they are drawn with the scene again, blended in the order they come (a tool stepped over this pass). */
      rest() { for (const n of kept.keys()) back(n); kept.clear(); },
      setSize(w, h) { free(); if (renderer.floatTargets) { sum = renderer.target(w, h); lets = renderer.target(w, h); } boxes.uOitPixel.value = [1 / w, 1 / h]; },
      render(input, output, frame) {
        const mine = [], fresh = [];
        stamp++;
        // which meshes are see-through now: those taken over on an earlier picture are drawn here; new ones from the next
        walk(scene, (n) => {
          const m = n.material, see = !!sum && m.blend === 'alpha' && m.depthTest !== false && !m.glass;       // glass is the refraction pass's (glass.js)
          if (kept.has(n)) { if (see) { kept.set(n, stamp); mine.push(n); } } else if (see && (n.layers & 1)) fresh.push(n);
        });
        for (const [n, seen] of kept) if (seen !== stamp) { kept.delete(n); back(n); }     // no longer see-through, hidden, or gone from the scene
        over.uniforms.tColor.value = input;
        if (!sum) { for (const n of kept.keys()) back(n); kept.clear(); }
        else {
          const v = typeof range === 'function' ? range() : range && typeof range.get === 'function' ? range.get() : range;
          boxes.tOitDepth.value = frame.depth; boxes.uOitZ.value = frame.reversed ? [-1, 1] : [1, 0]; boxes.uOitProj.value = frame.camera.projection; boxes.uOitRange.value = Math.max(1e-6, Number(v) || 20);
          for (const [which, to] of [['a', sum], ['b', lets]]) {
            for (const n of mine) { n._own ??= n.material; n.material = twins(n._own)[which]; }
            renderer.setTarget(to); renderer.clear(0, 0, 0, 0);
            if (mine.length) renderer.render(scene, frame.camera, { layers: BIT });
          }
          for (const n of mine) { n.material = n._own; n._own = undefined; }
          over.uniforms.tSum.value = sum.texture; over.uniforms.tLet.value = lets.texture;
          for (const n of fresh) { kept.set(n, stamp); n.layers = (n.layers & ~1) | BIT; }
          if (fresh.length) invalidate?.('see-through things', 'taken over');
        }
        if (sum) over.render(renderer, output);
        else { copy.uniforms.tColor.value = input; copy.render(renderer, output); }
      },
      dispose() { this.rest(); free(); },
    };
  };
}
