// @clarity-js/gl — lines with a width: a path, an outline, a measure, a wire.
//
//   <Line points={ [[0, 0, 0], [1, 2, 0], [3, 2, 1]] } width={ 3 } color="#ffcc00" />
//   <Line points={ catmullRom(route) } width={ 4 } dash={ 0.4 } gap={ 0.2 } />        a curve, dashed
//   <Line points={ wires(box(1, 1, 1), 1) } width={ 2 } />                             the edges of a shape
//   const line = createLine(lights, { points, width: 3, canvas })                       by hand: line.node, line.set({ points })
//
// The GPU's own lines are one pixel wide whatever is asked of them. These are drawn as a strip
// of two triangles for every stretch between two points, widened in the picture itself, with
// round ends: so corners are round too, and a line is as wide far away as near (or, with
// worldUnits, as wide as a thing of that size would be).

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { node3d, bind, read } from './components.js';

// A stretch from aFrom to aTo. Both ends are taken to the picture first (a stretch that passes
// behind the eye is cut where it does), and the corners are set out from them there: along the
// stretch by half the width past each end (for the round ends) and square to it by half the
// width either way. The position is handed over already divided, so what the fragment shader is
// told changes evenly across the picture: where it is across the line, and how far along.
// A stretch wholly behind the eye is put outside the picture. The distance along the line runs on
// past both ends at the same rate, so dashes keep their length and meet across a corner.
const LINE_V = /* glsl */`
in vec3 position;
in vec3 aFrom; in vec3 aTo; in vec2 aAlong;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uLine;
out vec2 vAt; out float vLen; out float vAlong; out float vDepth;
void main() {
  mat4 mv = viewMatrix * modelMatrix;
  vec4 a = mv * vec4(aFrom, 1.0), b = mv * vec4(aTo, 1.0);
  vec2 along = aAlong;
  bool gone = false;
  if (projectionMatrix[2][3] < -0.5) {
    float n = projectionMatrix[3][2] / (projectionMatrix[2][2] - 1.0) * 1.001;
    gone = a.z > -n && b.z > -n;
    if (gone) { a.z = -n; b.z = -n; }
    else if (a.z > -n) { float k = (a.z + n) / (a.z - b.z); a = mix(a, b, k); along.x = mix(along.x, along.y, k); }
    else if (b.z > -n) { float k = (b.z + n) / (b.z - a.z); b = mix(b, a, k); along.y = mix(along.y, along.x, k); }
  }
  vec4 A = projectionMatrix * a, B = projectionMatrix * b;
  vec2 wide = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);
  vec2 pa = A.xy / A.w * wide, pb = B.xy / B.w * wide, d = pb - pa;
  float len = length(d);
  d = len > 0.000001 ? d / len : vec2(1.0, 0.0);
  float ha = uLine.y > 0.5 ? uLine.x * projectionMatrix[1][1] / A.w : uLine.x * 2.0, hb = uLine.y > 0.5 ? uLine.x * projectionMatrix[1][1] / B.w : uLine.x * 2.0;
  float end = position.y, h = max(0.5 * (ha + hb), 0.000001);
  vec2 p = mix(pa, pb, end) + (d * (end * 2.0 - 1.0) + vec2(-d.y, d.x) * position.x) * mix(ha, hb, end);
  vLen = len / h; vAt = vec2(position.x, end > 0.5 ? vLen + 1.0 : -1.0);
  vAlong = mix(along.x, along.y, end) + (end * 2.0 - 1.0) * (along.y - along.x) / max(vLen, 0.000001); vDepth = -mix(a.z, b.z, end);
  gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(p / wide, mix(A.z / A.w, B.z / B.w, end), 1.0);
}`;
const LINE_F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vAt; in float vLen; in float vAlong; in float vDepth; out vec4 o;
uniform vec4 uColor; uniform vec4 uDash;
${LIGHTS}
void main() {
  float c = vAt.y < 0.0 ? vAt.y : max(vAt.y - vLen, 0.0);
  if (c * c + vAt.x * vAt.x > 1.0) discard;
  if (uDash.x > 0.0 && (vAlong < 0.0 || vAlong > uDash.w || mod(vAlong + uDash.z, uDash.x + uDash.y) > uDash.x)) discard;
  o = vec4(finish(uColor.rgb, vDepth), uColor.a);
}`)();

// points as they may be given → stretches: [x, y, z, x, y, z, …] from, the same to, and how far along each starts and ends
function stretches(points, closed, pairs) {
  let flat;
  if (!points) flat = [];
  else if (points.attributes) { flat = points.attributes.position.data; pairs = pairs || points.mode === 'lines'; }       // a geometry of lines (wires())
  else if (typeof points.points === 'function') { flat = points.points(points.closed ? 64 : 65).flat(); closed = closed || !!points.closed; }   // a curve
  else if (points.length && typeof points[0] !== 'number') { flat = []; for (const p of points) flat.push(p[0], p[1], p[2] || 0); }
  else flat = points;
  const n = flat.length / 3 | 0, count = pairs ? n >> 1 : Math.max(0, closed ? n : n - 1);
  const from = new Float32Array(count * 3), to = new Float32Array(count * 3), along = new Float32Array(count * 2);
  let gone = 0;
  for (let i = 0; i < count; i++) {
    const a = (pairs ? i * 2 : i) * 3, b = (pairs ? i * 2 + 1 : (i + 1) % n) * 3;
    for (let k = 0; k < 3; k++) { from[i * 3 + k] = flat[a + k]; to[i * 3 + k] = flat[b + k]; }
    const l = Math.hypot(flat[b] - flat[a], flat[b + 1] - flat[a + 1], flat[b + 2] - flat[a + 2]);
    along[i * 2] = pairs ? 0 : gone; along[i * 2 + 1] = pairs ? l : (gone += l);
  }
  return { from, to, along, count, total: pairs ? 1e30 : gone };
}

/**
 * A line with a width, by hand. points: a list of [x, y, z] (or [x, y]), a flat list of
 * numbers, a curve (catmullRom, bezier, path …), or a geometry of lines (wires()).
 *
 * width (2): in CSS pixels, the same far away as near; with units: 'world', in the scene's own
 * units. canvas: the canvas it is drawn on (pixels are measured against its height; left out,
 * the window's). color, opacity. dash and gap (in the scene's units, along the line; 0: a whole
 * line), offset (slide the dashes along: change it in frame() for marching ants).
 * closed: the last point joins the first. pairs: every two points are a stretch of their own
 * (what gridLines() gives). depthTest: false draws it over everything.
 *
 * It returns { node, material, set(changes), dispose() }: add `node` to the scene; set() takes
 * the same options again.
 */
export function createLine(lights, options = {}) {
  const p = { points: [], width: 2, color: '#ffffff', opacity: 1, dash: 0, gap: null, offset: 0, closed: false, pairs: false, units: 'pixels', canvas: null, depthTest: true, ...options };
  const quad = new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]);
  const geo = new Geometry({ attributes: { position: { data: quad }, aFrom: { data: new Float32Array(3), instanced: true, dynamic: true }, aTo: { data: new Float32Array(3), instanced: true, dynamic: true }, aAlong: { data: new Float32Array(2), size: 2, instanced: true, dynamic: true } }, count: 6, instances: 0 });
  const high = () => (p.canvas && p.canvas.clientHeight) || globalThis.innerHeight || 720;
  const u = {
    ...lights.uniforms,
    uLine: () => (p.units === 'world' ? [p.width / 2, 1] : [p.width / 2 / high(), 0]),
    uColor: { value: [1, 1, 1, 1] }, uDash: { value: [0, 0, 0, 0] },
  };
  const mat = material({ vertex: LINE_V, fragment: LINE_F, uniforms: u, cull: 'none', depthTest: p.depthTest !== false });
  const node = new Node(geo, mat);
  node.pickable = false;                                   // set out in the picture by its shader: a ray cannot find it
  let total = 0;                                           // how long the line is: a dashed line stops at its ends, round ends and all
  function set(next = {}) {
    Object.assign(p, next);
    if ('points' in next || 'closed' in next || 'pairs' in next) {
      const s = stretches(p.points, p.closed, p.pairs), a = geo.attributes;
      a.aFrom.data = s.from; a.aTo.data = s.to; a.aAlong.data = s.along;
      geo.touch('aFrom'); geo.touch('aTo'); geo.touch('aAlong');
      geo.instances = s.count; total = s.total;
    }
    const c = linear(p.color);
    u.uColor.value = [c[0], c[1], c[2], Number(p.opacity)];
    u.uDash.value = [Number(p.dash) || 0, Number(p.gap ?? p.dash) || 0, Number(p.offset) || 0, total];
    mat.blend = p.opacity < 1 ? 'alpha' : null; mat.depthWrite = !mat.blend;
    return line;
  }
  const line = { node, material: mat, set, dispose() { geo.dispose?.(); } };
  return set({ points: p.points });
}

/**
 * <Line points width color opacity dash gap offset closed pairs worldUnits depthTest />
 *
 * A line with a width inside a <Scene>. points: a list of points, a curve, or the wires() of a
 * shape; width in CSS pixels (with `worldUnits`, in the scene's units). All but pairs,
 * worldUnits and depthTest may be state. It takes position, rotation and scale.
 */
export function Line(props = {}) {
  return _component(() => {
    const holder = new Node(), el = node3d('line', holder, props), now = {};
    let line = null;
    for (const k of ['points', 'width', 'color', 'opacity', 'dash', 'gap', 'offset', 'closed']) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; line?.set({ [k]: v }); }, k);
    el.__glonAttach = (c) => {
      if (line) return;
      line = createLine(c.lights, { ...now, pairs: !!read(props.pairs), units: read(props.worldUnits) ? 'world' : 'pixels', canvas: c.canvas, depthTest: read(props.depthTest) !== false });
      holder.add(line.node);
      c.invalidate('line');
    };
    onDispose(() => line?.dispose());
    return el;
  }, 'Line');
}
