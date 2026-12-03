// @clarity-js/gl — hands that touch: a fingertip that pokes a mesh, and a hand that takes hold of one.
//
//   import { Scene, immersive, XRHand, XRTouch, XRGrab } from '@clarity-js/gl'
//   <Scene xr={ immersive }>
//     <XRHand hand="left" /> <XRHand hand="right" />
//     <XRTouch />                                             fingertips touch: every mesh may hear it
//     <Mesh geometry="box" onPoke={ (e) => press(e) } on:click={ … } />
//     <XRGrab onGrab={ … } onDrop={ (e) => body.setVelocity(e.velocity) }> <Mesh … /> </XRGrab>
//   </Scene>
//
//   closest(root, point, { reach })       the point of a mesh nearest a point in the world
//   xrTouch(api.xr, { … })                by hand: { touching(hand), stop() }
//   xrGrab(api.xr, node, { … })           by hand: { held (a signal), release(), stop() }
//
// A poke is the ball at the tip of a finger (the first finger's, as thick as the headset says the
// finger is) meeting a mesh: the mesh hears `poke` where it was touched and how deep, `pokemove`
// while the finger stays, `pokeend` when it leaves, and a `click` as a button under a mouse
// would. A hold is a pinch, a fist, or a controller's squeeze, begun within reach of the thing:
// it then moves and turns with the hand until the hand opens, and is told how fast it was going.
//
// Tried against a headset made up for the tests; it has not yet been in a real one.

import { signal, _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { mat4 } from './math.js';
import { JOINTS } from './xr.js';
import { element, node3d, appendChildren, read, callback } from './components.js';

const inverse = mat4.create(), copy = mat4.create(), placed = mat4.create(), local = mat4.create(), into = mat4.create();
const P = new Float64Array(9), Q = [0, 0, 0];

// the point of triangle a, b, c nearest p (Ericson, Real-Time Collision Detection, 5.1.5): into Q
function onTriangle(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) { Q[0] = ax; Q[1] = ay; Q[2] = az; return; }
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) { Q[0] = bx; Q[1] = by; Q[2] = bz; return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); Q[0] = ax + abx * v; Q[1] = ay + aby * v; Q[2] = az + abz * v; return; }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) { Q[0] = cx; Q[1] = cy; Q[2] = cz; return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); Q[0] = ax + acx * w; Q[1] = ay + acy * w; Q[2] = az + acz * w; return; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); Q[0] = bx + (cx - bx) * w; Q[1] = by + (cy - by) * w; Q[2] = bz + (cz - bz) * w; return; }
  const k = 1 / (va + vb + vc), v = vb * k, w = vc * k;
  Q[0] = ax + abx * v + acx * w; Q[1] = ay + aby * v + acy * w; Q[2] = az + abz * v + acz * w;
}

/**
 * The point of a mesh under `root` nearest `point` (in the world), within `reach` of it:
 * { node, point, normal, distance, triangle, instance } or null. `normal` is the face's, in the world, towards the
 * point's side; inside a closed shape the distance is still to its skin. Every triangle of every visible mesh is
 * tried, after a ball around the whole geometry. layers: only nodes that share a bit with this mask. skip(node):
 * true leaves a node and all under it out. Lines, points, and a node with `pickable = false` are not found.
 */
export function closest(root, point, { reach = Infinity, layers = -1, skip = null } = {}) {
  if (!root.parent) root.updateWorld(null);
  const best = { node: null, d2: reach * reach, point: [0, 0, 0], normal: [0, 0, 0], triangle: -1, instance: undefined };
  visit(root, point, layers, skip, best);
  if (!best.node) return null;
  const hit = { node: best.node, point: best.point, normal: best.normal, distance: Math.sqrt(best.d2), triangle: best.triangle };
  if (best.instance !== undefined) hit.instance = best.instance;
  return hit;
}

function visit(node, at, layers, skip, best) {
  if (!node.visible || node.pickable === false || (skip && skip(node))) return;
  const geo = node.geometry, pos = geo && geo.attributes.position;
  const copies = geo && geo.instances !== undefined, each = copies && (geo.placeCopy || (geo.attributes.instanceMatrix && geo.attributes.instanceMatrix.size === 16 && geo.attributes.instanceMatrix.data));
  if (pos && pos.data && node.material && (node.layers & layers) && geo.mode === 'triangles' && (!copies || each) && pos.size === 3) {
    const index = geo.index && geo.index.data, count = Math.min(geo.count, index ? index.length : pos.data.length / 3), ball = geo._measure(), p = pos.data;
    const tryAt = (w, instance) => {
      if (ball) {
        // the ball around the mesh, in the world: further than the best so far, and no triangle of it is nearer
        const c = ball.center, x = w[0] * c[0] + w[4] * c[1] + w[8] * c[2] + w[12] - at[0], y = w[1] * c[0] + w[5] * c[1] + w[9] * c[2] + w[13] - at[1], z = w[2] * c[0] + w[6] * c[1] + w[10] * c[2] + w[14] - at[2];
        const s = Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10]));
        const gap = Math.hypot(x, y, z) - ball.radius * s;
        if (gap > 0 && gap * gap >= best.d2) return;
      }
      for (let i = 0; i + 2 < count; i += 3) {
        for (let k = 0; k < 3; k++) {
          const j = (index ? index[i + k] : i + k) * 3, x = p[j], y = p[j + 1], z = p[j + 2];
          P[k * 3] = w[0] * x + w[4] * y + w[8] * z + w[12]; P[k * 3 + 1] = w[1] * x + w[5] * y + w[9] * z + w[13]; P[k * 3 + 2] = w[2] * x + w[6] * y + w[10] * z + w[14];
        }
        onTriangle(at[0], at[1], at[2], P[0], P[1], P[2], P[3], P[4], P[5], P[6], P[7], P[8]);
        const dx = at[0] - Q[0], dy = at[1] - Q[1], dz = at[2] - Q[2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= best.d2) continue;
        const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2], vx = P[6] - P[0], vy = P[7] - P[1], vz = P[8] - P[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz);
        if (!(l > 0)) continue;                          // a triangle with no area has no face
        const side = nx * dx + ny * dy + nz * dz < 0 ? -1 / l : 1 / l;
        best.d2 = d2; best.node = node; best.triangle = i / 3; best.instance = instance;
        best.point[0] = Q[0]; best.point[1] = Q[1]; best.point[2] = Q[2];
        best.normal[0] = nx * side; best.normal[1] = ny * side; best.normal[2] = nz * side;
      }
    };
    if (!copies) tryAt(node.world);
    else {
      const data = geo.placeCopy ? null : geo.attributes.instanceMatrix.data, n = Math.min(geo.instances, data ? data.length / 16 | 0 : Infinity);
      for (let i = 0; i < n; i++) {
        if (data) for (let k = 0; k < 16; k++) copy[k] = data[i * 16 + k]; else geo.placeCopy(i, copy);
        tryAt(mat4.multiply(placed, node.world, copy), i);
      }
    }
  }
  for (const c of node.children) visit(c, at, layers, skip, best);
}

const worldPoint = (o, w, x, y, z) => { o[0] = w[0] * x + w[4] * y + w[8] * z + w[12]; o[1] = w[1] * x + w[5] * y + w[9] * z + w[13]; o[2] = w[2] * x + w[6] * y + w[10] * z + w[14]; return o; };
const sizeOf = (w) => Math.cbrt(Math.abs(w[0] * (w[5] * w[10] - w[6] * w[9]) - w[4] * (w[1] * w[10] - w[2] * w[9]) + w[8] * (w[1] * w[6] - w[2] * w[5]))) || 1;

/**
 * Fingertips that touch, for a scene in a headset: `xr` is the scene's (api.xr).
 * hands (['left', 'right']); finger: the joint that touches ('index-finger-tip'); radius: how thick the tip is, in
 * metres (the headset's own word for it; 8 mm where it has none); click (true): a poke is also a click;
 * root: where to look (the scene).
 * A mesh, or anything it is in, hears `poke`, `pokemove` and `pokeend`:
 *   { type, object, target, point, normal, distance, depth (how far the tip is in, 0 … 1 of its thickness),
 *     triangle, instance, hand, controller, stopPropagation() }
 * → { touching(hand): what that hand's finger is on, or null; stop() }
 */
export function xrTouch(xr, { hands = ['left', 'right'], finger = 'index-finger-tip', radius = null, click = true, root = null } = {}) {
  xr.want('hand-tracking');
  const at = JOINTS.indexOf(finger), tip = [0, 0, 0];
  if (at < 0) throw new Error(`[clarity-gl] xrTouch: no joint is called "${finger}"`);
  const on = new Map();                                  // hand → { node, hit }
  const outside = (n) => n === xr.origin;                // what hangs on the hands is not what they touch
  const send = (type, n, hit, c, depth) => {
    let stopped = false;
    for (; n && !stopped; n = n.parent) {
      const fn = n.on && n.on[type];
      if (fn) fn({ type, object: n, target: hit.node, point: hit.point, normal: hit.normal, distance: hit.distance, depth, triangle: hit.triangle, instance: hit.instance, hand: c.hand, controller: c, stopPropagation() { stopped = true; } });
    }
  };
  const leave = (hand, c) => { const was = on.get(hand); if (was) { on.delete(hand); send('pokeend', was.node, was.hit, c, 0); } };
  const undo = xr.onFrame(() => {
    const scene = root || xr.scene, o = xr.origin.world, size = sizeOf(o);
    for (const hand of hands) {
      const c = xr.controller(hand);
      if (!c) continue;
      if (!c.tracked.peek()) { leave(hand, c); continue; }
      const j = c.joints, r = (radius ?? (c.radii[at] || 0.008)) * size, was = on.get(hand);
      worldPoint(tip, o, j[at * 16 + 12], j[at * 16 + 13], j[at * 16 + 14]);
      // a finger that is on something leaves it a little further out than it met it: no flutter at the skin
      const hit = closest(scene, tip, { reach: was ? r * 1.5 : r, skip: outside });
      if (!hit) { leave(hand, c); continue; }
      const depth = Math.min(1, Math.max(0, 1 - hit.distance / r));
      if (was && was.node !== hit.node) leave(hand, c);
      if (!on.has(hand)) {
        on.set(hand, { node: hit.node, hit });
        send('poke', hit.node, hit, c, depth);
        if (click) send('click', hit.node, hit, c, depth);
      } else { on.get(hand).hit = hit; send('pokemove', hit.node, hit, c, depth); }
    }
  });
  return {
    touching(hand = 'right') { const t = on.get(hand); return t ? t.node : null; },
    stop() { undo(); for (const [hand, t] of [...on]) { on.delete(hand); send('pokeend', t.node, t.hit, xr.controller(hand), 0); } },
  };
}

// a matrix with no shear → where it is and how it is turned (its scale is left to the node)
function place(node, m) {
  const sx = Math.hypot(m[0], m[1], m[2]) || 1, sy = Math.hypot(m[4], m[5], m[6]) || 1, sz = Math.hypot(m[8], m[9], m[10]) || 1;
  const a = m[0] / sx, b = m[5] / sy, c = m[10] / sz, q = (node.quaternion ||= [0, 0, 0, 1]);
  const m01 = m[1] / sx, m02 = m[2] / sx, m10 = m[4] / sy, m12 = m[6] / sy, m20 = m[8] / sz, m21 = m[9] / sz;
  if (a + b + c > 0) { const s = Math.sqrt(a + b + c + 1) * 2; q[3] = s / 4; q[0] = (m12 - m21) / s; q[1] = (m20 - m02) / s; q[2] = (m01 - m10) / s; }
  else if (a > b && a > c) { const s = Math.sqrt(1 + a - b - c) * 2; q[3] = (m12 - m21) / s; q[0] = s / 4; q[1] = (m01 + m10) / s; q[2] = (m20 + m02) / s; }
  else if (b > c) { const s = Math.sqrt(1 + b - a - c) * 2; q[3] = (m20 - m02) / s; q[0] = (m01 + m10) / s; q[1] = s / 4; q[2] = (m12 + m21) / s; }
  else { const s = Math.sqrt(1 + c - a - b) * 2; q[3] = (m01 - m10) / s; q[0] = (m20 + m02) / s; q[1] = (m12 + m21) / s; q[2] = s / 4; }
  node.position[0] = m[12]; node.position[1] = m[13]; node.position[2] = m[14];
  node.scale[0] = sx; node.scale[1] = sy; node.scale[2] = sz;
}

/**
 * A thing a hand can take hold of: `node` (and all under it) follows the hand that closes on it.
 * reach: how near the hand has to be to take it, in metres (0.05); hands (['left', 'right']);
 * onGrab({ object, hand, controller, point }), onMove({ object, hand, controller }) each frame it is held,
 * onDrop({ object, hand, controller, velocity }): `velocity` is how fast it was going when the hand opened, in
 * world units a second, for a body that should fly on.
 * A hand holds with a pinch or a fist; a controller with its squeeze. One hand at a time: the other takes it
 * over by closing on it.
 * → { held (a signal: the hand that holds it, or null), release(), stop() }
 */
export function xrGrab(xr, node, { reach = 0.05, hands = ['left', 'right'], onGrab = null, onMove = null, onDrop = null } = {}) {
  xr.want('hand-tracking');
  const off = xr.holds(), held = signal(null), was = new Map(), offset = mat4.create(), track = [];
  let by = null;
  const drop = () => {
    if (!by) return;
    const c = by; by = null; held.set(null);
    // how fast it was going: over the last eighth of a second it was held, not the last frame alone
    const velocity = [0, 0, 0], last = track[track.length - 1];
    let first = last;
    for (const t of track) if (last && last.t - t.t <= 0.125) { first = t; break; }
    if (last && first !== last && last.t > first.t) for (let k = 0; k < 3; k++) velocity[k] = (last.p[k] - first.p[k]) / (last.t - first.t);
    track.length = 0;
    if (onDrop) onDrop({ object: node, hand: c.hand, controller: c, velocity });
  };
  const undo = xr.onFrame(() => {
    const size = sizeOf(xr.origin.world), now = xr.time / 1000;
    for (const hand of hands) {
      const c = xr.controller(hand);
      if (!c) continue;
      const closed = c.holding.peek(), before = was.has(hand) ? was.get(hand) : closed;       // a hand that was closed already has not just closed
      was.set(hand, closed);
      if (closed && !before && by !== c) {
        const h = c.hold, hit = closest(node, [h[12], h[13], h[14]], { reach: reach * size });
        if (!hit) continue;
        if (by) drop();
        by = c; held.set(hand); track.length = 0;
        mat4.multiply(offset, mat4.invert(inverse, h), node.world);          // where the thing is, as the hand sees it
        if (onGrab) onGrab({ object: node, hand, controller: c, point: hit.point });
      } else if (!closed && by === c) drop();
    }
    if (!by) return;
    mat4.multiply(into, by.hold, offset);                                    // … and so where it is now, in the world
    if (node.parent) mat4.multiply(local, mat4.invert(inverse, node.parent.world), into); else local.set(into);
    place(node, local);
    node.updateWorld(node.parent ? node.parent.world : null);
    track.push({ t: now, p: [into[12], into[13], into[14]] });
    if (track.length > 12) track.shift();
    if (onMove) onMove({ object: node, hand: by.hand, controller: by });
  });
  return {
    held,
    release() { drop(); },
    stop() { undo(); off(); if (by) { by = null; held.set(null); } track.length = 0; },
  };
}

/**
 * `<XRTouch />` in a scene with `xr`: fingertips touch. A mesh hears onPoke, onPokeMove and onPokeEnd
 * (where, which way the face looks, how deep, which hand), and a poke is a click as well. hand: 'left', 'right'
 * or 'both' (both). finger: the joint that touches ('index-finger-tip'). radius: how thick the tip is, in
 * metres (the headset's own). click={ false }: a poke is not a click.
 */
export function XRTouch(props = {}) {
  return _component(() => {
    const el = element('xr-touch', new Node());
    let touch = null;
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected || touch) return;
        const hand = read(props.hand) ?? 'both', r = read(props.radius);
        touch = xrTouch(xr, { hands: hand === 'both' ? ['left', 'right'] : [hand], finger: read(props.finger) ?? 'index-finger-tip', radius: r == null ? null : Number(r), click: read(props.click) !== false });
      });
    };
    onDispose(() => { touch?.stop(); touch = null; });
    return el;
  }, 'XRTouch');
}

/**
 * `<XRGrab reach={ 0.05 } onGrab={ … } onDrop={ (e) => … }> … </XRGrab>` in a scene with `xr`: its children are a
 * thing a hand can take hold of (a pinch, a fist, a controller's squeeze) and carry. position, rotation and
 * scale put it where it starts. hand: 'left', 'right' or 'both' (both). onMove: each frame it is held.
 * onDrop's `velocity` is how fast it was going. ref: the node.
 */
export function XRGrab(props = {}) {
  return _component(() => {
    const node = new Node();
    const el = node3d('xr-grab', node, props);
    let grab = null;
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected || grab) return;
        const hand = read(props.hand) ?? 'both', reach = read(props.reach), tell = (name) => (e) => { const fn = callback(props[name]); if (fn) fn(e); };
        grab = xrGrab(xr, node, { reach: reach == null ? 0.05 : Number(reach), hands: hand === 'both' ? ['left', 'right'] : [hand], onGrab: tell('onGrab'), onMove: tell('onMove'), onDrop: tell('onDrop') });
      });
    };
    onDispose(() => { grab?.stop(); grab = null; });
    appendChildren(el, props.children);
    return el;
  }, 'XRGrab');
}
