// @clarity-js/gl — pointer events on meshes. A scene hears them when it is given this module:
//
//   import { Scene, Mesh, pointerEvents } from '@clarity-js/gl'
//   <Scene events={ pointerEvents }>
//     <Mesh on:click={ open(id) } onPointerOver={ (e) => … } />
//   </Scene>
//
// (A page that never asks does not carry the code.) The nearest mesh under the pointer is the
// target, whether or not it listens: a wall in front of a button hides it from the pointer as
// it does from the eye. The event then rises from the target through its parents; each node
// with a handler for it hears it, until one calls e.stopPropagation(). pointerover and
// pointerout go to the nearest node that listens for anything, and do not rise.
//
//   node.on = { click(e) { … } }      // on a node built by hand
//   e.object    the node whose handler this is        e.target    the mesh that was hit
//   e.point, e.normal, e.distance, e.triangle         e.nativeEvent
//   e.instance  which copy, on a mesh drawn many times (moving from one copy to the next is an out and an over)

import { raycast } from './pick.js';

const TYPES = ['click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup', 'pointermove'];

/**
 * Send a canvas's pointer events to the nodes under the pointer.
 * cursor(): show a hand over things that take a click.
 * → { pick(clientX, clientY): the nearest hit or null, stop() }
 */
export function pointerEvents({ canvas, camera, scene, cursor = () => true }) {
  let over = null, overCopy, downX = 0, downY = 0;
  const pick = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const ray = camera.ray(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2);
    return raycast(scene, ray.origin, ray.direction)[0] ?? null;
  };
  const listener = (n, type) => { for (; n; n = n.parent) if (n.on && (!type || n.on[type])) return n; return null; };
  const send = (type, n, hit, e, rises) => {
    let stopped = false;
    for (; n && !stopped; n = rises ? n.parent : null) {
      const fn = n.on && n.on[type];
      if (fn) fn({ type, object: n, target: hit ? hit.node : n, point: hit && hit.point, normal: hit && hit.normal, distance: hit && hit.distance, triangle: hit && hit.triangle, instance: hit ? hit.instance : undefined, nativeEvent: e, stopPropagation() { stopped = true; } });
    }
  };
  const leave = (e) => { if (over) send('pointerout', over, overCopy === undefined ? null : { node: over, instance: overCopy }, e, false); over = null; overCopy = undefined; canvas.style.cursor = ''; };
  const handle = (e) => {
    const type = e.type;
    if (type === 'pointerdown') { downX = e.clientX; downY = e.clientY; }
    if (type === 'click' && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;      // the end of a drag (turning the camera) is not a click
    const hit = pick(e.clientX, e.clientY);
    if (type === 'pointermove') {
      const now = hit ? listener(hit.node) : null, copy = now ? hit.instance : undefined;
      if (now !== over || copy !== overCopy) {
        if (over) send('pointerout', over, overCopy === undefined ? null : { node: over, instance: overCopy }, e, false);
        over = now; overCopy = copy;
        if (now) send('pointerover', now, hit, e, false);
        if (cursor()) canvas.style.cursor = hit && listener(hit.node, 'click') ? 'pointer' : '';
      }
    }
    if (hit) send(type, hit.node, hit, e, true);
  };
  for (const t of TYPES) canvas.addEventListener(t, handle);
  canvas.addEventListener('pointerleave', leave);
  return { pick, stop() { for (const t of TYPES) canvas.removeEventListener(t, handle); canvas.removeEventListener('pointerleave', leave); leave(); } };
}
