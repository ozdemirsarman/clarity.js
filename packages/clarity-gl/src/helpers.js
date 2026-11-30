// @clarity-js/gl — things drawn to see what is there: the three directions, a grid on the
// ground, a box round a thing, and the part of the world a camera sees.
//
//   <Axes size={ 2 } />                         x red, y green, z blue
//   <Grid size={ 20 } divisions={ 20 } />
//   <Bounds of={ picked } color="#ffd24a" />    a box round a node and all under it, kept up as it moves
//   <Frustum camera={ other } />                what another camera (a light's, a probe's) sees
//
//   createAxes · createGrid · createBounds · createFrustum   by hand → { node, update?(), dispose() }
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
