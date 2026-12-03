// @clarity-js/gl — taking hold of things: a handle to move, turn and scale what is picked, and
// things that can simply be dragged.
//
//   <Scene events={ pointerEvents }>
//     <Mesh geometry="box" onClick={ (e) => { picked = e.object } } />
//     <Handle of={ picked } mode={ mode } snap={ 0.5 } onChange={ (node) => … } />      mode: 'move' | 'turn' | 'scale'
//     <Handle of={ [a, b, c] } mode="turn" />                                          several things at once, about their middle
//     <Draggable plane="ground" snap={ 1 } onMove={ (position) => … }> <Mesh … /> </Draggable>
//     <Orbit />
//   </Scene>
//
//   createHandle(camera, canvas, lights, options) → { node, update(), … }    by hand: add `node`, call update() before each picture
//   drag(camera, canvas, node, options) → stop()
//
// A handle is three arrows (move), three rings (turn) or three sticks with a block at the end
// and one in the middle (scale), drawn over everything at the same size on the screen however
// far away its thing is. While one of its parts is held, nothing else hears the pointer: a
// camera control beside it stays still.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node, Geometry } from './gl.js';
import { mat4, quat } from './math.js';
import { basic } from './lit.js';
import { cylinder, torus, box, normals, translate, rotateX, rotateZ } from './shapes.js';
import { raycast } from './pick.js';
import { element, node3d, appendChildren, bind, callback, read } from './components.js';

const COLOURS = ['#ff4d5e', '#4fd35a', '#4a8cff', '#e8e8f0'], HELD = '#ffe24a', IDENTITY = mat4.create();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const along = (o, a, t) => [o[0] + a[0] * t, o[1] + a[1] * t, o[2] + a[2] * t];
// a vector turned about a direction of length one by an angle
const spin = (v, k, angle) => { const c = Math.cos(angle), s = Math.sin(angle), x = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
const turnOf = (node) => node.quaternion || quat.fromEulerYXZ(quat.create(), node.rotation[0], node.rotation[1], node.rotation[2]);
// a point of the world → a place on the element, in its own pixels
const pixel = (camera, rect, p) => { const s = camera.project(p, [0, 0, 0]); return [(s[0] * 0.5 + 0.5) * rect.width, (0.5 - s[1] * 0.5) * rect.height]; };
const rectOf = (el) => el.getBoundingClientRect?.() ?? { left: 0, top: 0, width: el.clientWidth || 1, height: el.clientHeight || 1 };
const rayAt = (camera, rect, e) => camera.ray(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2, [0, 0, 0], [0, 0, 0]);
// how far along the line o + t·a the ray passes nearest to it
const nearestOn = (o, a, ray) => { const w = sub(o, ray.origin), b = dot(a, ray.direction), d = dot(a, w), e = dot(ray.direction, w), k = 1 - b * b; return Math.abs(k) < 1e-6 ? null : (b * e - d) / k; };
// where the ray meets the plane through o with normal n (null: it runs along it, or away)
const onPlane = (o, n, ray) => { const k = dot(n, ray.direction); if (Math.abs(k) < 1e-5) return null; const t = dot(n, sub(o, ray.origin)) / k; return t < 0 ? null : along(ray.origin, ray.direction, t); };
// a point of the world in the space of a node's parent
const inParent = (node, p) => (node.parent ? mat4.transformPoint([0, 0, 0], mat4.invert(mat4.create(), node.parent.world), p) : p.slice());
const placeOf = (node) => mat4.transformPoint([0, 0, 0], node.parent ? node.parent.world : IDENTITY, node.position);
// the three ways a node faces in the world (its own axes, each of length one)
const facingOf = (node) => { const m = mat4.compose(mat4.create(), [0, 0, 0], node.quaternion || quat.fromEulerYXZ(quat.create(), node.rotation[0], node.rotation[1], node.rotation[2]), [1, 1, 1]), w = node.parent ? mat4.multiply(mat4.create(), node.parent.world, m) : m; return [unit([w[0], w[1], w[2]]), unit([w[4], w[5], w[6]]), unit([w[8], w[9], w[10]])]; };
// a turn that takes x, y, z to three given directions, as a quaternion
function turnTo(x, y, z) {
  const t = x[0] + y[1] + z[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}

/**
 * A handle on a node: arrows to move it along, rings to turn it about, or sticks to scale it
 * along its three directions. Add `handle.node` to the scene and call `handle.update()` before
 * each picture (it keeps the handle at its thing and at its size on the screen).
 *
 * @param options  of: the node (or a function or signal that gives it; none: nothing is shown),
 *   or several nodes in a list: one handle on all of them, at the middle of where they are ·
 *   mode: 'move' | 'turn' | 'scale' · space: 'world' (the default: arrows and rings along x, y
 *   and z) or 'local' (along the thing's own directions, the first's if there are several;
 *   scaling is always along those) · pivot, for several: 'middle' (the default: they turn about
 *   their middle and scale away from it, as one thing would) or 'each' (each turns and scales
 *   where it stands) · size (96): the length of an arrow, in pixels · snap (0): moving goes in
 *   steps of this many units · turnSnap (0): turning in steps of this many degrees ·
 *   onStart(node, nodes), onChange(node, nodes), onEnd(node, nodes): the first of them, and all ·
 *   onHover(): the pointer came over or left a part (a picture is wanted)
 * @returns {{ node, mode, space, pivot, of, enabled, held, over, update(), dispose() }}
 */
export function createHandle(camera, el, lights, { of = null, mode = 'move', space = 'world', pivot = 'middle', size = 96, snap = 0, turnSnap = 0, onStart = null, onChange = null, onEnd = null, onHover = null } = {}) {
  const root = new Node();
  root.pickable = false; root.cull = false;
  const part = (p, colour) => { const m = basic(lights, { color: colour, opacity: 0.999 }); m.depthTest = false; const n = new Node(new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } }), m); n.order = 1e6; n.cull = false; n.pickable = false; return n; };
  const turned = (p, i) => (i === 0 ? rotateZ(p, -Math.PI / 2) : i === 2 ? rotateX(p, Math.PI / 2) : p);
  const stick = () => translate(cylinder(0.016, 0.78, 8), 0, 0.39, 0);
  const SHAPES = {
    move: (i) => turned(stick().concat(translate(cylinder(0.06, 0.22, 12, { top: 0 }), 0, 0.89, 0)), i),
    turn: (i) => turned(torus(0.9, 0.013, 48, 6), i),
    scale: (i) => (i === 3 ? box(0.16, 0.16, 0.16) : turned(stick().concat(translate(box(0.12, 0.12, 0.12), 0, 0.84, 0)), i)),
  };
  const groups = {};
  for (const k in SHAPES) { const g = groups[k] = new Node(); g.parts = []; for (let i = 0; i < (k === 'scale' ? 4 : 3); i++) { const n = part(SHAPES[k](i), COLOURS[i]); g.parts.push(n); g.add(n); } root.add(g); }
  let over = -1, held = null, swallow = false, one = 1, at = [0, 0, 0], ways = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ringAt = null;
  // what it holds: one node, or the nodes of a list (the first is the one its own directions are taken from)
  const things = () => { const v = read(api.of); return Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []; };
  const thing = () => things()[0] || null;
  const paint = () => { for (const k in groups) groups[k].parts.forEach((n, i) => n.material.set({ color: k === api.mode && i === (held ? held.part : over) ? HELD : COLOURS[i] })); };
  // which part is under a place on the element: the nearest within a few pixels (−1: none)
  const find = (e) => {
    const node = thing();
    if (!node || !api.enabled) return -1;
    const rect = rectOf(el), x = e.clientX - rect.left, y = e.clientY - rect.top;
    let best = -1, d = 12;
    const toSegment = (a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(x - a[0] - vx * k, y - a[1] - vy * k); };
    for (let i = 0; i < 3; i++) {
      let q = Infinity;
      if (api.mode === 'turn') { const u = ways[(i + 1) % 3], v = ways[(i + 2) % 3]; let was = null; for (let s = 0; s <= 40; s++) { const a = s / 40 * 2 * Math.PI, w = [at[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * 0.9 * one, at[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * 0.9 * one, at[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * 0.9 * one], p = pixel(camera, rect, w); if (was) { const k = toSegment(was, p); if (k < q) { q = k; if (k < d) ringAt = w; } } was = p; } }
      else q = toSegment(pixel(camera, rect, along(at, ways[i], 0.14 * one)), pixel(camera, rect, along(at, ways[i], one)));
      if (q < d) { d = q; best = i; }
    }
    if (api.mode === 'scale') { const c = pixel(camera, rect, at); if (Math.hypot(x - c[0], y - c[1]) < 11) best = 3; }
    return best;
  };
  const stop = (e) => { e.stopImmediatePropagation?.(); e.preventDefault?.(); };
  const down = (e) => {
    const all = things(), node = all[0], i = find(e);
    if (i < 0 || e.button > 0) return;
    stop(e); el.setPointerCapture?.(e.pointerId);
    const rect = rectOf(el), ray = rayAt(camera, rect, e), a = ways[i] || [0, 0, 0];
    held = { part: i, node, id: e.pointerId, from: at.slice(), way: a, x: e.clientX, y: e.clientY, position: node.position.slice(), scale: node.scale.slice(), turn: Array.from(turnOf(node)) };
    // every thing it holds, as it was when taken hold of
    held.all = all.map((n) => ({ node: n, place: placeOf(n), scale: n.scale.slice(), turn: Array.from(turnOf(n)) }));
    held.nodes = all;
    held.t = i < 3 && api.mode !== 'turn' ? nearestOn(at, a, ray) : null;
    held.arm = api.mode === 'turn' ? onPlane(at, a, ray) : null;
    // a ring seen nearly edge on: the pointer cannot go round it, so it is taken along it, the way the ring runs in the picture where it was taken
    if (api.mode === 'turn' && Math.abs(dot(a, ray.direction)) < 0.3 && ringAt) { const arm = unit(sub(ringAt, at)), p0 = pixel(camera, rect, ringAt), p1 = pixel(camera, rect, along(ringAt, cross(a, arm), 0.2 * one)), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; held.run = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l]; }
    paint(); callback(onStart)?.(node, all);
  };
  const move = (e) => {
    if (!held) { const i = find(e); if (i !== over) { over = i; el.style.cursor = i < 0 ? '' : 'grab'; paint(); onHover?.(); } return; }
    if (e.pointerId !== held.id) return;
    stop(e);
    const { node, way, from } = held, ray = rayAt(camera, rectOf(el), e), several = held.all.length > 1, apart = several && api.pivot !== 'each';
    // put a thing at a place of the world
    const put = (n, p) => { const to = inParent(n, p); n.position[0] = to[0]; n.position[1] = to[1]; n.position[2] = to[2]; };
    if (api.mode === 'move') {
      const t = nearestOn(from, way, ray);
      if (t == null || held.t == null) return;
      let by = t - held.t; if (api.snap > 0) by = Math.round(by / api.snap) * api.snap;
      for (const s of held.all) put(s.node, along(s.place, way, by));              // all of them by as much, each from where it was
    } else if (api.mode === 'turn') {
      let angle;
      if (held.run) angle = ((e.clientX - held.x) * held.run[0] + (e.clientY - held.y) * held.run[1]) / (0.9 * api.size);
      else { const p = onPlane(from, way, ray); if (!p || !held.arm) return; const a = sub(held.arm, from), b = sub(p, from); angle = Math.atan2(dot(cross(a, b), way), dot(a, b)); }
      if (api.turnSnap > 0) { const s = api.turnSnap * Math.PI / 180; angle = Math.round(angle / s) * s; }
      // several: each is turned about the handle's direction as the world has it, and (unless each turns where it stands) carried round the middle
      if (several) {
        for (const s of held.all) {
          const axis = unit(sub(inParent(s.node, along(from, way, 1)), inParent(s.node, from)));
          s.node.quaternion = quat.multiply(quat.create(), quat.fromAxisAngle(quat.create(), axis, angle), s.turn);
          if (apart) { const r = spin(sub(s.place, from), way, angle); put(s.node, [from[0] + r[0], from[1] + r[1], from[2] + r[2]]); }
        }
        callback(onChange)?.(node, held.nodes);
        return;
      }
      // about a direction of the world: said in the parent's space, and done before the turn it had; about its own: after
      const local = api.space === 'local', axis = local ? [0, 1, 2].map((k) => (k === held.part ? 1 : 0)) : unit(sub(inParent(node, along(from, way, 1)), inParent(node, from)));
      const q = quat.fromAxisAngle(quat.create(), axis, angle);
      node.quaternion = local ? quat.multiply(quat.create(), held.turn, q) : quat.multiply(quat.create(), q, held.turn);
    } else if (held.part === 3) {
      const f = Math.exp(((e.clientX - held.x) - (e.clientY - held.y)) * 0.01);
      for (const s of held.all) {
        for (let k = 0; k < 3; k++) s.node.scale[k] = s.scale[k] * f;
        if (apart) put(s.node, along(from, sub(s.place, from), f));                  // and as much further from the middle
      }
    } else {
      const t = nearestOn(from, way, ray);
      if (t == null || held.t == null || Math.abs(held.t) < 1e-6) return;
      const f = Math.max(0.01, t / held.t);
      for (const s of held.all) {
        s.node.scale[held.part] = s.scale[held.part] * f;
        if (apart) put(s.node, along(s.place, way, (f - 1) * dot(sub(s.place, from), way)));   // further from the middle along the stick, no further across it
      }
    }
    callback(onChange)?.(node, held.nodes);
  };
  // the click that ends a drag belongs to the drag: it comes at once after the pointer is let go, or not at all
  const up = (e) => { if (!held || e.pointerId !== held.id) return; stop(e); const node = held.node, all = held.nodes; held = null; swallow = true; setTimeout(() => { swallow = false; }, 0); paint(); callback(onEnd)?.(node, all); };
  const click = (e) => { if (swallow) { swallow = false; stop(e); } };
  const listeners = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', click]];
  for (const [t, f] of listeners) el.addEventListener(t, f, true);          // before anything else on the canvas hears it
  const api = {
    node: root, mode, space, pivot, of, snap, turnSnap, size, enabled: true,
    get held() { return held ? held.part : -1; }, get over() { return over; },
    /** Keep it at its thing, facing as it should, and the same size on the screen. Call before each picture. */
    update() {
      const all = things(), node = all[0];
      root.visible = !!node && api.enabled;
      if (!root.visible) return;
      at = placeOf(node);
      // several: at the middle of where they are
      if (all.length > 1) { for (let i = 1; i < all.length; i++) { const p = placeOf(all[i]); at[0] += p[0]; at[1] += p[1]; at[2] += p[2]; } at[0] /= all.length; at[1] /= all.length; at[2] /= all.length; }
      const own = api.space === 'local' || api.mode === 'scale';
      ways = own ? facingOf(node) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      const v = camera.view, depth = -(v[2] * at[0] + v[6] * at[1] + v[10] * at[2] + v[14]);
      one = api.size * (camera.isOrtho ? 2 : 2 * Math.max(depth, 1e-4)) / camera.projection[5] / (rectOf(el).height || 1);
      root.position = at; root.scale = [one, one, one]; root.quaternion = own ? turnTo(ways[0], ways[1], ways[2]) : null;
      for (const k in groups) groups[k].visible = k === api.mode;
    },
    dispose() { for (const [t, f] of listeners) el.removeEventListener(t, f, true); el.style.cursor = ''; for (const k in groups) for (const n of groups[k].parts) n.geometry.dispose?.(); },
  };
  paint();
  return api;
}

/**
 * `<Handle of={ picked } mode="move" />` inside a `<Scene>`: a handle on the node `of` gives (a
 * node, a list of nodes for one handle on them all, or state that holds either; nothing: no
 * handle). mode ('move' | 'turn' | 'scale'), space ('world' | 'local'), pivot ('middle' | 'each',
 * for several), size, snap, turnSnap and enabled may be state. onStart, onChange and onEnd are
 * told the node (the first of several) and, second, all of them.
 */
export function Handle(props = {}) {
  return _component(() => {
    const el = element('handle', new Node()), want = {};
    let handle = null, ctx = null, stop = null;
    for (const k of ['of', 'mode', 'space', 'pivot', 'size', 'snap', 'turnSnap']) bind(el, props[k], (v) => { if (v !== undefined) { want[k] = v; if (handle) { handle[k] = v; ctx.invalidate('the handle'); } } });
    bind(el, props.enabled, (v) => { want.enabled = v !== false; if (handle) { handle.enabled = want.enabled; ctx.invalidate('the handle'); } });
    el.__glonAttach = (c) => {
      if (handle) return;
      ctx = c;
      const tell = (name) => (node, nodes) => { c.invalidate('the handle'); callback(props[name])?.(node, nodes); };
      handle = createHandle(c.camera, c.canvas, c.lights, { ...want, onStart: tell('onStart'), onChange: tell('onChange'), onEnd: tell('onEnd'), onHover: () => c.invalidate('the handle') });
      handle.enabled = want.enabled !== false;
      el.__glnode.add(handle.node);
      stop = c.beforeRender(() => handle.update());
      c.invalidate('the handle');
    };
    onDispose(() => { stop?.(); handle?.dispose(); });
    return el;
  }, 'Handle');
}

/**
 * Let a node be dragged with the pointer: take hold of any mesh of it and it goes with the
 * pointer, across a plane. → a function that stops it.
 *
 * @param options  plane: 'ground' (the default: it keeps its height), 'view' (it keeps its
 *   distance from the camera) or { normal: [x, y, z] } · snap (0): its place goes in steps of this
 *   many units · limit: { min: [x, y, z], max: [x, y, z] } · onStart(node, e), onMove(position,
 *   node, e), onEnd(node, e) · enabled: () => boolean
 */
export function drag(camera, el, node, { plane = 'ground', snap = 0, limit = null, onStart = null, onMove = null, onEnd = null, enabled = null } = {}) {
  let held = null, swallow = false;
  const stop = (e) => { e.stopImmediatePropagation?.(); e.preventDefault?.(); };
  const down = (e) => {
    if (e.button > 0 || (enabled && !enabled())) return;
    const ray = rayAt(camera, rectOf(el), e), hit = raycast(node, ray.origin, ray.direction)[0];
    if (!hit) return;
    stop(e); el.setPointerCapture?.(e.pointerId);
    const w = camera.world, n = plane === 'view' ? [w[8], w[9], w[10]] : plane && plane.normal ? unit(plane.normal) : [0, 1, 0];
    held = { id: e.pointerId, n, at: hit.point.slice(), off: sub(placeOf(node), hit.point) };
    el.style.cursor = 'grabbing'; onStart?.(node, e);
  };
  const move = (e) => {
    if (!held || e.pointerId !== held.id) return;
    stop(e);
    const p = onPlane(held.at, held.n, rayAt(camera, rectOf(el), e));
    if (!p) return;
    const to = inParent(node, [p[0] + held.off[0], p[1] + held.off[1], p[2] + held.off[2]]);
    for (let k = 0; k < 3; k++) { let v = to[k]; if (snap > 0) v = Math.round(v / snap) * snap; if (limit) v = Math.min(limit.max[k], Math.max(limit.min[k], v)); node.position[k] = v; }
    onMove?.(node.position, node, e);
  };
  const up = (e) => { if (!held || e.pointerId !== held.id) return; stop(e); held = null; swallow = true; setTimeout(() => { swallow = false; }, 0); el.style.cursor = ''; onEnd?.(node, e); };
  const click = (e) => { if (swallow) { swallow = false; stop(e); } };
  const listeners = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', click]];
  for (const [t, f] of listeners) el.addEventListener(t, f, true);
  return () => { for (const [t, f] of listeners) el.removeEventListener(t, f, true); };
}

/**
 * `<Draggable plane="ground" snap={ 1 } onMove={ (position) => … }> … </Draggable>` inside a
 * `<Scene>`: a group whose meshes can be taken hold of and dragged, all together. It takes
 * position, rotation and scale as a group does; plane, snap, limit as drag() does; enabled may
 * be state. onStart, onMove(position, node) and onEnd are told.
 */
export function Draggable(props = {}) {
  return _component(() => {
    const node = new Node(), el = node3d('draggable', node, props);
    let stop = null, on = true;
    bind(el, props.enabled, (v) => { on = v !== false; });
    appendChildren(el, props.children);
    el.__glonAttach = (c) => {
      if (stop) return;
      const tell = (name) => (...a) => { c.invalidate('a drag'); callback(props[name])?.(...a); };
      stop = drag(c.camera, c.canvas, node, { plane: read(props.plane) ?? 'ground', snap: Number(read(props.snap)) || 0, limit: read(props.limit) ?? null, enabled: () => on, onStart: tell('onStart'), onMove: tell('onMove'), onEnd: tell('onEnd') });
    };
    onDispose(() => stop?.());
    return el;
  }, 'Draggable');
}
