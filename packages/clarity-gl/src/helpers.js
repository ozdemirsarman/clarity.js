// @clarity-js/gl — things drawn to see what is there: the three directions, a grid on the
// ground, a box round a thing, and the part of the world a camera sees.
//
//   <Axes size={ 2 } />                         x red, y green, z blue
//   <Grid size={ 20 } divisions={ 20 } />
//   <Bounds of={ picked } color="#ffd24a" />    a box round a node and all under it, kept up as it moves
//   <Frustum camera={ other } />                what another camera (a light's, a probe's) sees
//   <Bones of={ model } />                      a skeleton: a line from every joint to the one it hangs from
//   <Lamps />                                   every lamp of the scene: the sun, lamps, cones of light, area lights
//
//   createAxes · createGrid · createBounds · createFrustum · createBones · createLamps   by hand → { node, update?(), dispose() }
//   boundsOf(node) → { min, max }               the box itself, in the world
//
// All of them are lines with a width in pixels (lines.js), and none of them answers the pointer.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { mat4 } from './math.js';
import { gridLines } from './shapes.js';
import { createLine } from './lines.js';
import { element, node3d, bind, read } from './components.js';

const quiet = (line) => { line.node.pickable = false; return line; };
// the twelve edges of a box given by its eight corners (numbered by bits: x 1, y 2, z 4), as pairs of points
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
const edges = (corners) => { const out = new Array(72); for (let i = 0; i < 24; i++) { const c = corners[EDGES[i]]; out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2]; } return out; };

/**
 * The box round a node and everything under it, in the world, as it was last drawn:
 * { min: [x, y, z], max: [x, y, z] }, or null if there is nothing with a shape there.
 */
export function boundsOf(node) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], p = [0, 0, 0];
  const walk = (n) => {
    const b = n.geometry && n.geometry.bounds;
    if (b && b.min) for (let i = 0; i < 8; i++) {
      mat4.transformPoint(p, n.world, [i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]]);
      for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; }
    }
    for (const c of n.children) walk(c);
  };
  walk(node);
  return min[0] === Infinity ? null : { min, max };
}

/** The three directions from one point: x red, y green, z blue, each `size` long. → { node, dispose() } */
export function createAxes(lights, { size = 1, width = 2, canvas = null, depthTest = true } = {}) {
  const node = new Node(), lines = ['#ff4d5e', '#4fd35a', '#4a8cff'].map((color, i) => quiet(createLine(lights, { points: [0, 0, 0, i === 0 ? size : 0, i === 1 ? size : 0, i === 2 ? size : 0], color, width, canvas, depthTest })));
  for (const l of lines) node.add(l.node);
  return { node, dispose() { for (const l of lines) l.dispose(); } };
}

/** A grid lying on the ground, `size` across with `divisions` squares each way; the two lines through the middle in `axisColor`. → { node, dispose() } */
export function createGrid(lights, { size = 10, divisions = 10, color = '#5a6072', axisColor = '#9aa2b8', width = 1, canvas = null } = {}) {
  const all = gridLines(size, divisions), node = new Node();
  const lines = [quiet(createLine(lights, { points: all.slice(12), pairs: true, color, width, canvas })), quiet(createLine(lights, { points: all.slice(0, 12), pairs: true, color: axisColor, width, canvas }))];
  for (const l of lines) node.add(l.node);
  return { node, dispose() { for (const l of lines) l.dispose(); } };
}

/**
 * A box round a node and all under it. `of` may be a node, or a function or signal that gives
 * one (none: nothing is drawn). update(): measure again (call it before each picture if the
 * thing moves). → { node, update(), dispose() }
 */
export function createBounds(lights, of, { color = '#ffd24a', width = 1.5, canvas = null, depthTest = true } = {}) {
  const line = quiet(createLine(lights, { points: new Array(72).fill(0), pairs: true, color, width, canvas, depthTest }));
  const api = {
    node: line.node, of,
    update() {
      const n = read(api.of), b = n ? boundsOf(n) : null;
      line.node.visible = !!b;
      if (b) line.set({ points: edges([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]])) });
      return b;
    },
    dispose() { line.dispose(); },
  };
  api.update();
  return api;
}

/** The part of the world a camera sees, as its twelve edges. update(): after the camera moved. → { node, update(), dispose() } */
export function createFrustum(lights, camera, { color = '#ff9d2e', width = 1.5, canvas = null } = {}) {
  const line = quiet(createLine(lights, { points: new Array(72).fill(0), pairs: true, color, width, canvas })), inv = mat4.create();
  const api = {
    node: line.node,
    update() {
      mat4.invert(inv, camera.viewProjection);
      line.set({ points: edges([0, 1, 2, 3, 4, 5, 6, 7].map((i) => Array.from(mat4.transformPoint([0, 0, 0], inv, [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1])))) });
    },
    dispose() { line.dispose(); },
  };
  api.update();
  return api;
}

// the skins a thing has: a skin itself, a loaded model's, or those of the meshes under a node
const skinsOf = (v) => {
  if (!v) return [];
  if (Array.isArray(v.joints)) return [v];
  if (Array.isArray(v.skins)) return v.skins;
  const out = new Set(), walk = (n) => { if (n.skin) out.add(n.skin); for (const c of n.children || []) walk(c); };
  walk(v.scene || v);
  return [...out];
};

/**
 * The bones of a skeleton: a line from every joint to the joint it hangs from, where they are in
 * the world as last drawn. `of`: a Skin, a mesh that has one, a node with such meshes under it, or
 * a loaded model (loadGLTF's); or a function or signal that gives one. Drawn over everything
 * unless depthTest is true. update(): read the joints again (call it before each picture while
 * the figure moves). → { node, bones, update(), dispose() } (bones: how many are drawn)
 */
export function createBones(lights, of, { color = '#7df9ff', width = 2, canvas = null, depthTest = false } = {}) {
  const line = quiet(createLine(lights, { points: [], pairs: true, color, width, canvas, depthTest }));
  if (!depthTest) line.node.order = 1e5;
  let was = null, pairs = [];
  const api = {
    node: line.node, of, bones: 0,
    update() {
      const skins = skinsOf(read(api.of));
      if (!was || skins.length !== was.length || skins.some((s, i) => s !== was[i])) {
        was = skins; pairs = [];
        const seen = new Set();
        for (const skin of skins) {
          const own = new Set(skin.joints);
          for (const j of skin.joints) {
            if (seen.has(j)) continue;                       // two meshes hung on the same joints: its bones once
            seen.add(j);
            let p = j.parent; while (p && !own.has(p)) p = p.parent;         // the nearest joint above it
            if (p) pairs.push(p, j);
          }
        }
      }
      api.bones = pairs.length / 2; line.node.visible = api.bones > 0;
      if (!api.bones) return api;
      const points = new Array(pairs.length * 3);
      for (let i = 0; i < pairs.length; i++) { const w = pairs[i].world; points[i * 3] = w[12]; points[i * 3 + 1] = w[13]; points[i * 3 + 2] = w[14]; }
      line.set({ points });
      return api;
    },
    dispose() { line.dispose(); },
  };
  return api.update();
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// two directions across the one given
const across = (d) => { const u = unit(cross(Math.abs(d[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], d)); return [u, cross(d, u)]; };
// a ring of pairs of points round `at`, in the plane of u and v
const ring = (out, at, u, v, r, n = 24) => { for (let k = 0; k <= n; k++) { const a = (k % n) / n * 2 * Math.PI, c = Math.cos(a) * r, s = Math.sin(a) * r, p = [at[0] + u[0] * c + v[0] * s, at[1] + u[1] * c + v[1] * s, at[2] + u[2] * c + v[2] * s]; if (k > 0) out.push(p[0], p[1], p[2]); if (k < n) out.push(p[0], p[1], p[2]); } };
const stretch = (out, a, b) => { out.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
// the colour a lamp shows as: its light, as bright as a line can be
const shown = (r, g, b) => { const m = Math.max(r, g, b); return m > 0 ? [r / m, g / m, b / m] : [1, 1, 1]; };

/**
 * Every lamp of a set of lights, drawn where it is: the sun as a disc with its rays (from where it
 * was given to shine from, to its target), a lamp as a small ball (and a large one at its reach,
 * if it has one), a cone of light as its cone, an area light as its outline and the way it faces.
 * Each in its own light's colour unless `color` is given; what is switched off is not drawn. The
 * sky's light and the light from everywhere have no place, and are not drawn.
 * size (0.3): how large a lamp's own mark is, in the scene's units. sun: false leaves the sun out.
 * update(): read the lights again (before each picture, if they change). → { node, count, update(), dispose() }
 */
export function createLamps(lights, { size = 0.3, color = null, width = 1.5, canvas = null, depthTest = true, sun = true } = {}) {
  const node = new Node(), lines = new Map(), u = lights.uniforms;
  node.pickable = false;
  const draw = (key, points, colour) => {
    let l = lines.get(key);
    if (!l) { l = quiet(createLine(lights, { points: [], pairs: true, width: api.width, canvas, depthTest })); lines.set(key, l); node.add(l.node); }
    l.node.visible = true; l.set({ points, color: api.color ?? colour, width: api.width });
    api.count++;
  };
  const api = {
    node, size, color, width, sun, count: 0,
    update() {
      for (const l of lines.values()) l.node.visible = false;
      api.count = 0;
      const s = api.size;
      // the sun: a disc that faces its target, a line to it, and rays from its rim
      const sl = u.uSunLight.value;
      if (api.sun && sl[0] + sl[1] + sl[2] > 0) {
        const { from, to } = lights._sun, d = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]), [a, b] = across(d), out = [];
        ring(out, from, a, b, s); stretch(out, from, to);
        for (let k = 0; k < 8; k++) { const t = k / 8 * 2 * Math.PI, p = [0, 1, 2].map((i) => from[i] + (a[i] * Math.cos(t) + b[i] * Math.sin(t)) * s); stretch(out, p, [p[0] + d[0] * s * 2, p[1] + d[1] * s * 2, p[2] + d[2] * s * 2]); }
        draw('sun', out, shown(sl[0], sl[1], sl[2]));
      }
      // lamps, and cones of light
      const lamps = lights._lamps, pl = u.uPointLight.value;
      for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i];
        if (!l.on) continue;
        const out = [], at = l.position;
        if (l.cone) {
          const [a, b] = across(l.dir), far = l.reach > 0 ? l.reach : s * 8, r = far * Math.tan(l.angle * Math.PI / 180), end = [at[0] + l.dir[0] * far, at[1] + l.dir[1] * far, at[2] + l.dir[2] * far];
          ring(out, end, a, b, r);
          for (let k = 0; k < 4; k++) { const t = k / 4 * 2 * Math.PI; stretch(out, at, [0, 1, 2].map((j) => end[j] + (a[j] * Math.cos(t) + b[j] * Math.sin(t)) * r)); }
        } else {
          ring(out, at, X, Y, s / 2, 16); ring(out, at, Y, Z, s / 2, 16); ring(out, at, Z, X, s / 2, 16);
          if (l.reach > 0) { ring(out, at, X, Y, l.reach, 48); ring(out, at, Y, Z, l.reach, 48); ring(out, at, Z, X, l.reach, 48); }
        }
        draw('lamp' + i, out, shown(pl[i * 4], pl[i * 4 + 1], pl[i * 4 + 2]));
      }
      // area lights: round their face, and the way it faces (a tube lights all round: its bar alone)
      const area = lights._area;
      if (area) for (let i = 0; i < area.slots.length; i++) {
        const l = area.slots[i];
        if (!l || !l.on || l.off || !(l.intensity > 0)) continue;
        const c = l.corners(), out = [], al = area.boxes.uAreaLight.value;
        for (let k = 0; k < c.length; k++) stretch(out, c[k], c[(k + 1) % c.length]);
        if (l.shape !== 'tube') { const d = unit([l.target[0] - l.position[0], l.target[1] - l.position[1], l.target[2] - l.position[2]]); stretch(out, l.position, [l.position[0] + d[0] * s * 2, l.position[1] + d[1] * s * 2, l.position[2] + d[2] * s * 2]); }
        draw('area' + i, out, shown(al[i * 4], al[i * 4 + 1], al[i * 4 + 2]));
      }
      return api;
    },
    dispose() { for (const l of lines.values()) l.dispose(); lines.clear(); },
  };
  return api.update();
}

// ── as components ────────────────────────────────────────────────────────────
function helper(kind, name, props, make, follows) {
  return _component(() => {
    const holder = new Node(), el = node3d(kind, holder, props);
    let made = null, stop = null, ctx = null;
    for (const k of follows) bind(el, props[k], (v) => { if (made && v !== undefined) { made[k] = v; ctx.invalidate(kind); } });
    el.__glonAttach = (c) => {
      if (made) return;
      ctx = c; made = make(c);
      holder.add(made.node);
      if (made.update) stop = c.beforeRender(() => made.update());
      c.invalidate(kind);
    };
    onDispose(() => { stop?.(); made?.dispose(); });
    return el;
  }, name);
}
/** `<Axes size={ 2 } width={ 2 } />` inside a `<Scene>`: x red, y green, z blue. It takes position, rotation and scale. */
export function Axes(props = {}) { return helper('axes', 'Axes', props, (c) => createAxes(c.lights, { size: read(props.size) ?? 1, width: read(props.width) ?? 2, canvas: c.canvas, depthTest: read(props.depthTest) !== false }), []); }
/** `<Grid size={ 20 } divisions={ 20 } color axisColor width />` inside a `<Scene>`: a grid on the ground. */
export function Grid(props = {}) { return helper('grid', 'Grid', props, (c) => createGrid(c.lights, { size: read(props.size) ?? 10, divisions: read(props.divisions) ?? 10, color: read(props.color) ?? '#5a6072', axisColor: read(props.axisColor) ?? '#9aa2b8', width: read(props.width) ?? 1, canvas: c.canvas }), []); }
/** `<Bounds of={ picked } color width />` inside a `<Scene>`: a box round the node `of` gives (a node, or state that holds one), measured again for every picture. */
export function Bounds(props = {}) { return helper('bounds', 'Bounds', props, (c) => createBounds(c.lights, props.of, { color: read(props.color) ?? '#ffd24a', width: read(props.width) ?? 1.5, canvas: c.canvas, depthTest: read(props.depthTest) !== false }), []); }
/** `<Frustum camera={ other } color width />` inside a `<Scene>`: the part of the world another camera sees, drawn again for every picture. */
export function Frustum(props = {}) { return helper('frustum', 'Frustum', props, (c) => createFrustum(c.lights, read(props.camera), { color: read(props.color) ?? '#ff9d2e', width: read(props.width) ?? 1.5, canvas: c.canvas }), []); }
/** `<Bones of={ model } color width depthTest />` inside a `<Scene>`: the skeleton of what `of` gives (a loaded model, a mesh with a skin, a node with such meshes under it, a Skin; or state that holds one), read again for every picture. Drawn over everything unless depthTest is true. */
export function Bones(props = {}) { return helper('bones', 'Bones', props, (c) => createBones(c.lights, props.of, { color: read(props.color) ?? '#7df9ff', width: read(props.width) ?? 2, canvas: c.canvas, depthTest: read(props.depthTest) === true }), []); }
/** `<Lamps size color width sun depthTest />` inside a `<Scene>`: every lamp of the scene drawn where it is (the sun, lamps, cones of light, area lights), read again for every picture. size, color, width and sun may be state. */
export function Lamps(props = {}) { return helper('lamps', 'Lamps', props, (c) => createLamps(c.lights, { size: read(props.size) ?? 0.3, color: read(props.color) ?? null, width: read(props.width) ?? 1.5, sun: read(props.sun) !== false, canvas: c.canvas, depthTest: read(props.depthTest) !== false }), ['size', 'color', 'width', 'sun']); }
