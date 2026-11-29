// @clarity-js/gl — compute: work done on the GPU for every element of a set, and kept there.
//
//   const flock = compute(renderer, {
//     count: 4000,
//     state: { position: { size: 3, data: (i) => [x, y, z] }, velocity: { size: 3 } },
//     uniforms: { uDt: { value: 0 } },
//     step: `
//       uniform float uDt;
//       void main() {
//         vec3 pull = vec3(0.0);
//         for (int j = 0; j < count; j++) { vec3 d = at_position(j) - position; pull += d / (dot(d, d) + 0.05); }
//         velocity += pull * uDt;
//         position += velocity * uDt;
//       }`,
//   });
//   scene.add(flock.node({ attributes: { corner: { data: quad, size: 2 } }, count: 6 }, birds));     // drawn from it, one copy an element
//   frame((dt) => { uDt.value = dt; flock.run(); });
//
// The step is GLSL, written once. It runs for every element: the element's own values are
// variables under the names you gave in `state` (read them, change them: what they hold when
// main() ends is the element's new state), `index` is which element this is and `count` how many
// there are. Any other element is read by its number: at_position(j), at_velocity(j) (0 ≤ j < count),
// as it was before this step. Nothing comes back to JavaScript unless you ask (read()).
//
// With the WebGPU renderer the step is a compute pass over buffers. With WebGL2 it is a vertex
// shader whose outputs are kept (transform feedback), and what is looked up by number is read
// from a texture the buffer is copied into on the GPU. One source, both.

import { Geometry, Node, material, feedback, readAttribute } from './gl.js';

const TYPE = ['', 'float', 'vec2', 'vec3', 'vec4'];
const NOTHING = /* glsl */`out vec4 o; void main() { o = vec4(0.0); }`;

/**
 * count: how many elements. state: { name: { size: 1 … 4, data? } } — data: numbers for all of
 * them, or (i) => a number or an array for element i (none: zeros). step: GLSL with a main().
 * uniforms: boxes for the uniforms the step declares. defines: { NAME: value }.
 * → { count, run(times), node(geometry, material, names), points(material, names), attribute(name),
 *     read(name), write(name, data), material, dispose() }
 */
export function compute(renderer, { count, state, step, uniforms = {}, defines = {} }) {
  count = Math.max(1, Math.floor(count));
  const names = Object.keys(state), size = (n) => Math.min(4, Math.max(1, state[n].size || 1));
  for (const n of names) if (!/^[A-Za-z]\w*$/.test(n)) throw new Error(`[clarity-gl] compute: '${n}' cannot be the name of a value`);
  // looked up as a texture (WebGL2), the values fill whole rows
  const room = count <= 1024 ? count : Math.ceil(count / 1024) * 1024;
  const fill = (data, n) => {
    const from = state[n].data, s = size(n);
    if (typeof from === 'function') for (let i = 0; i < count; i++) { const v = from(i); if (typeof v === 'number') data[i * s] = v; else for (let c = 0; c < s; c++) data[i * s + c] = v[c] || 0; }
    else if (from) data.set(from.length > count * s ? from.subarray ? from.subarray(0, count * s) : from.slice(0, count * s) : from);
    return data;
  };
  const make = () => new Geometry({ attributes: Object.fromEntries(names.map((n) => ['a_' + n, { data: fill(new Float32Array(room * size(n)), n), size: size(n), dynamic: true }])), count, mode: 'points' });
  const sets = [make(), make()];
  const looked = names.filter((n) => new RegExp('\\bat_' + n + '\\s*\\(').test(step)), gpu = renderer.backend === 'webgpu';
  const type = (n) => TYPE[size(n)];
  const vertex = names.map((n) => `in ${type(n)} a_${n};\nout ${type(n)} o_${n};\n${type(n)} ${n};\n`).join('')
    + `int index;\nconst int count = ${count};\n`
    // WebGPU reads the other elements straight from the buffer (the translator writes at_…); WebGL2 from a texture
    + (gpu ? '' : looked.map((n) => `uniform highp sampler2D t_a_${n};\n${type(n)} at_${n}(int j) { int w = textureSize(t_a_${n}, 0).x; return texelFetch(t_a_${n}, ivec2(j % w, j / w), 0).${'rgba'.slice(0, size(n))}; }\n`).join(''))
    + step.replace(/\bvoid\s+main\s*\(\s*(void)?\s*\)/, 'void step_()')
    + `\nvoid main() {\n${names.map((n) => `  ${n} = a_${n};\n`).join('')}  index = gl_VertexID;\n  step_();\n${names.map((n) => `  o_${n} = ${n};\n`).join('')}  gl_Position = vec4(0.0, 0.0, 0.0, 1.0);\n}\n`;
  if (vertex.indexOf('void step_()') < 0) throw new Error('[clarity-gl] compute: the step needs a void main()');
  const u = { ...uniforms };
  for (const n of looked) u['t_a_' + n] = { value: null };
  const mat = material({ vertex, fragment: NOTHING, uniforms: u, defines, feedback: Object.fromEntries(names.map((n) => ['o_' + n, 'a_' + n])), depthTest: false, depthWrite: false, cull: 'none' });
  mat.lookup = Object.fromEntries(looked.map((n) => ['at_' + n, 'a_' + n]));
  const drawn = [];
  let now = 0;
  const shared = (g, as, each) => Object.fromEntries(names.map((n) => [as[n] || n, { size: size(n), instanced: each, shared: [g, 'a_' + n] }]));

  const api = {
    count, material: mat,
    /** One step for every element (or several, one after another). Call it before the scene is drawn. */
    run(times = 1) {
      for (let i = 0; i < times; i++) { feedback(renderer, sets[now], sets[1 - now], mat); now = 1 - now; }
      for (const d of drawn) d.node.geometry = d.geometries[now];
      return api;
    },
    /**
     * Something to draw them with: a Node whose geometry is yours, drawn `count` times, with the
     * state arriving as attributes that step once a copy. names: { position: 'aPos' } when your
     * shader calls them something else. It always draws the latest state.
     */
    node(geometry, drawMaterial, as = {}) {
      const geometries = sets.map((g) => new Geometry({ ...geometry, attributes: { ...geometry.attributes, ...shared(g, as, true) }, instances: count }));
      const node = new Node(geometries[now], drawMaterial);
      drawn.push({ node, geometries });
      return node;
    },
    /** The same as points: one point an element (the shader sets gl_PointSize). */
    points(drawMaterial, as = {}) {
      const geometries = sets.map((g) => new Geometry({ attributes: shared(g, as, false), count, mode: 'points' }));
      const node = new Node(geometries[now], drawMaterial);
      drawn.push({ node, geometries });
      return node;
    },
    /** For a Geometry of your own: { size, shared } for the state as it is now (run() moves on: ask again after it). */
    attribute(name, instanced = true) { return { size: size(name), instanced, shared: [sets[now], 'a_' + name] }; },
    /** What the GPU holds now, as numbers: resolves to a Float32Array, `size` numbers an element. For tests, and for rules that need it now and then. */
    read(name) { return readAttribute(renderer, sets[now], 'a_' + name).then((d) => d.subarray(0, count * size(name))); },
    /** Put numbers of your own in (all elements, or from element `first` on). */
    write(name, data, first = 0) {
      for (const g of sets) { const a = g.attributes['a_' + name]; a.data.set(data, first * a.size); g.touch('a_' + name); }      // both copies take it: either may be read next
      return api;
    },
    dispose() { for (const g of sets) g.dispose(); for (const d of drawn) for (const g of d.geometries) g.dispose(); drawn.length = 0; },
  };
  return api;
}
