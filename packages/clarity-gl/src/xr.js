// @clarity-js/gl — a scene in a headset (WebXR). A scene can go in when it is given this module:
//
//   import { Scene, Mesh, XRController, immersive } from '@clarity-js/gl'
//   <Scene xr={ immersive } onCreated={ (api) => { scene = api } }>
//     <Mesh on:click={ open() } … />
//     <XRController hand="right" ray />
//   </Scene>
//   <button on:click={ scene.xr.enter('immersive-vr') }>Enter VR</button>
//
// (A page that never asks does not carry the code.) In the headset the scene is drawn once for
// each eye, from where the head is, on the headset's own beat: the page's frame clock takes its
// frames from the session, so frame() callbacks, the clock's pause and timeScale all go on. The
// floor under the player is `xr.origin`, a node of the scene: move it and the player moves.
// A controller's trigger is a click on the mesh it points at, and pointing is pointerover.
//
// 'immersive-vr': the headset shows the scene and nothing else. 'immersive-ar': the room, with
// the scene in it (the background is not drawn; give the scene no backdrop).
// Hands the headset sees itself (no controllers) are <XRHand>: drawn, with a node on any joint,
// and a pinch. In AR, <XRHitTest> finds the floor, a table or a wall and puts a mark on it; what is
// placed there can be held to the room with an anchor. A scene's lens (effects) is used in VR too.
// A scene with xr is drawn with WebGL2: headsets take pictures from WebGL. Where a browser has
// the WebXR/WebGPU binding (XRGPUBinding: experimental in 2026) and the scene itself says
// backend={ webgpu }, it is drawn with WebGPU in the headset too.

import { signal, _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { clock } from '@ozsarman/clarityjs/game-loop';
import { Node, Geometry } from './gl.js';
import { mat4 } from './math.js';
import { raycast } from './pick.js';
import { box, normals, sphere, torus } from './shapes.js';
import { basic, standard } from './lit.js';
import { node3d, appendChildren, bind, read, callback } from './components.js';

const HANDS = ['left', 'right', 'none'], PRESSES = ['select', 'selectstart', 'selectend', 'squeezestart', 'squeezeend'];
const PARTS = ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
/** The 25 joints of a hand, in WebXR's order: the wrist, then the thumb (4) and each finger (5) from the palm to the tip. */
export const JOINTS = ['wrist', ...PARTS.filter((p) => p !== 'phalanx-intermediate').map((p) => 'thumb-' + p), ...['index', 'middle', 'ring', 'pinky'].flatMap((f) => PARTS.map((p) => f + '-finger-' + p))];

// the turn in a rigid matrix (16 numbers from `o`), as a quaternion
function turnOf(q, m, o) {
  const a = m[o], b = m[o + 5], c = m[o + 10], t = a + b + c;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q[3] = s / 4; q[0] = (m[o + 6] - m[o + 9]) / s; q[1] = (m[o + 8] - m[o + 2]) / s; q[2] = (m[o + 1] - m[o + 4]) / s; }
  else if (a > b && a > c) { const s = Math.sqrt(1 + a - b - c) * 2; q[3] = (m[o + 6] - m[o + 9]) / s; q[0] = s / 4; q[1] = (m[o + 1] + m[o + 4]) / s; q[2] = (m[o + 8] + m[o + 2]) / s; }
  else if (b > c) { const s = Math.sqrt(1 + b - a - c) * 2; q[3] = (m[o + 8] - m[o + 2]) / s; q[0] = (m[o + 1] + m[o + 4]) / s; q[1] = s / 4; q[2] = (m[o + 6] + m[o + 9]) / s; }
  else { const s = Math.sqrt(1 + c - a - b) * 2; q[3] = (m[o + 1] - m[o + 4]) / s; q[0] = (m[o + 8] + m[o + 2]) / s; q[1] = (m[o + 6] + m[o + 9]) / s; q[2] = s / 4; }
}

/**
 * <Scene xr={ immersive }>. The scene's handle gets `xr`:
 *   supported(mode)   whether this browser and device can ('immersive-vr' or 'immersive-ar')
 *   enter(mode, { features, scale, space })   go in: call it from a click
 *   exit()            come out (the headset's own button does it too)
 *   presenting        a signal: true while the scene is in the headset
 *   session, mode, blend ('opaque', 'alpha-blend', 'additive')
 *   origin            a Node: the floor under the player, in the world
 *   controller(hand)  'left', 'right' or 'none' (a gaze or a tap): { hand, connected, grip, ray, hit, source }
 *                     and, where the headset sees the hand itself: tracked (a signal), joints (25 matrices,
 *                     in JOINTS' order, in the player's space), radii, joint(name) (a Node that rides on
 *                     one), pinch (0 … 1) and pinching (a signal)
 *   want(feature, init)   ask for this as well when the scene goes in ('hand-tracking', 'hit-test', 'anchors' …):
 *                     <XRHand> and <XRHitTest> ask for theirs themselves. init: what the feature needs said
 *                     with the session ({ depthSensing: { … } })
 *   A hand also says whether it holds: holding (a signal: a pinch, a fist, or a controller's squeeze),
 *                     fist (0 … 1), squeezing (a signal), and hold (a matrix in the world: where the hand
 *                     holds, turned as the hand is)
 *   hitTest({ from }) in AR, the surface the viewer ('viewer'), a hand ('left', 'right') or a finger on a
 *                     phone's screen ('screen') points at: { node, found (a signal), anchor(), stop() }
 *   onSelect(fn)      hear every press (a trigger, a pinch, a tap): fn(event, controller); returns its undoing
 *   onFrame(fn)       hear every frame of the headset: fn(frame, space), the headset's own; returns its undoing
 */
export function immersive({ api, canvas, camera, scene, renderer, lights = null, resize = null, background = () => [0, 0, 0] }) {
  const origin = new Node(); origin.name = 'xr-origin';
  scene.add(origin);
  const presenting = signal(false);
  const target = { draw: null, fbo: null, width: 0, height: 0, dirty: false };
  const kept = { projection: mat4.create(), world: mat4.create(), position: [0, 0, 0] };
  const from = [0, 0, 0], dir = [0, 0, 0];
  let session = null, space = null, frame = null, pose = null, mode = null, placed = false, sized = null, viewer = null, binding = null, gpuLayer = null, seen = null, at = 0;
  const wanted = new Set(), heard = new Set(), tests = new Set(), anchors = new Set(), each = new Set(), inits = {};

  const hands = {};
  for (const hand of HANDS) {
    const c = hands[hand] = { hand, connected: signal(false), grip: new Node(), ray: new Node(), hit: null, source: null, over: null };
    c.grip.name = 'xr-grip-' + hand; c.ray.name = 'xr-ray-' + hand; c.grip.visible = c.ray.visible = false;
    c.grip.quaternion = [0, 0, 0, 1]; c.ray.quaternion = [0, 0, 0, 1];
    origin.add(c.grip, c.ray);
    c.tracked = signal(false); c.joints = new Float32Array(400); c.radii = new Float32Array(25); c.pinch = 0; c.pinching = signal(false);
    c.fist = 0; c.squeezing = signal(false); c.holding = signal(false); c.hold = mat4.create(); c.closed = false;
    c.kept = new Map(); c.each = new Set(); c.spaces = null; c.of = null;
    c.joint = (name) => {
      let n = c.kept.get(name);
      if (!n) { n = new Node(); n.name = 'xr-joint-' + hand + '-' + name; n.quaternion = [0, 0, 0, 1]; n.visible = false; origin.add(n); c.kept.set(name, n); }
      return n;
    };
  }
  // the hand itself, where the headset sees it: 25 joints, and whether the thumb and the first finger meet
  const fingers = (c, f) => {
    const hand = c.source && c.source.hand;
    let ok = false;
    if (hand && space && (f.fillPoses || f.getJointPose)) {
      if (c.of !== hand) { c.of = hand; c.spaces = JOINTS.map((n) => hand.get(n)); }
      if (f.fillPoses) { ok = !!f.fillPoses(c.spaces, space, c.joints); if (ok && f.fillJointRadii) f.fillJointRadii(c.spaces, c.radii); }
      else { ok = true; for (let i = 0; i < 25 && ok; i++) { const p = f.getJointPose(c.spaces[i], space); if (p) { c.joints.set(p.transform.matrix, i * 16); c.radii[i] = p.radius || 0.008; } else ok = false; } }
    }
    if (ok) {
      const j = c.joints, d = Math.hypot(j[76] - j[156], j[77] - j[157], j[78] - j[158]);      // the tip of the thumb to the tip of the first finger
      c.pinch = Math.min(1, Math.max(0, (0.06 - d) / 0.045));
      const was = c.pinching.peek(), now = d < (was ? 0.04 : 0.02);                             // closes at 2 cm, opens at 4: no flutter in between
      if (now !== was) c.pinching.set(now);
      // a fist: the middle and ring fingers curled, each tip as near its knuckle as a curled finger's is (a share of the
      // finger's own length, so a child's hand and a large one close alike)
      let curl = 0;
      for (const at of [10, 15]) {
        let len = 0;
        for (let k = at; k < at + 4; k++) len += Math.hypot(j[k * 16 + 28] - j[k * 16 + 12], j[k * 16 + 29] - j[k * 16 + 13], j[k * 16 + 30] - j[k * 16 + 14]);
        const reach = Math.hypot(j[at * 16 + 76] - j[at * 16 + 12], j[at * 16 + 77] - j[at * 16 + 13], j[at * 16 + 78] - j[at * 16 + 14]);
        curl += len > 0 ? Math.min(1, Math.max(0, (0.95 - reach / len) / 0.45)) : 0;
      }
      c.fist = curl / 2;
      c.closed = c.fist > (c.closed ? 0.5 : 0.8);                                                // closes when well curled, opens when half open
      for (const [name, n] of c.kept) { const o = JOINTS.indexOf(name) * 16; if (o < 0) continue; n.position[0] = j[o + 12]; n.position[1] = j[o + 13]; n.position[2] = j[o + 14]; turnOf(n.quaternion, j, o); n.visible = true; }
    } else {
      c.pinch = 0; c.fist = 0; c.closed = false; if (c.pinching.peek()) c.pinching.set(false);
      for (const n of c.kept.values()) n.visible = false;
    }
    if (c.tracked.peek() !== ok) c.tracked.set(ok);
    for (const fn of c.each) fn(ok);
  };
  const follow = (node, p) => {
    if (!p) return false;
    const t = p.transform, at = t.position, q = t.orientation;
    node.position[0] = at.x; node.position[1] = at.y; node.position[2] = at.z;
    node.quaternion[0] = q.x; node.quaternion[1] = q.y; node.quaternion[2] = q.z; node.quaternion[3] = q.w;
    return true;
  };

  // where a hand holds and whether it does: a pinch between the two tips, a fist in the palm, a controller where it is gripped
  let holders = 0;
  const holds = (c) => {
    const h = c.hold, o = origin.world;
    let on = false;
    if (c.tracked.peek()) {
      const j = c.joints, pinch = c.pinching.peek();
      on = pinch || c.closed;
      mat4.multiply(h, o, j.subarray(0, 16));                                                    // turned as the wrist is
      // a pinch holds between the thumb's tip and the first finger's; a fist in the palm
      const a = pinch ? 4 : 0, b = pinch ? 9 : 11;
      const x = (j[a * 16 + 12] + j[b * 16 + 12]) / 2, y = (j[a * 16 + 13] + j[b * 16 + 13]) / 2, z = (j[a * 16 + 14] + j[b * 16 + 14]) / 2;
      h[12] = o[0] * x + o[4] * y + o[8] * z + o[12]; h[13] = o[1] * x + o[5] * y + o[9] * z + o[13]; h[14] = o[2] * x + o[6] * y + o[10] * z + o[14];
    } else if (c.connected.peek()) {
      on = c.squeezing.peek();
      h.set((c.grip.visible ? c.grip : c.ray).world);
    }
    if (c.holding.peek() !== on) c.holding.set(on);
  };
  // events on meshes, from a controller's ray: the same handlers a mouse reaches (see pointer.js)
  const listener = (n, type) => { for (; n; n = n.parent) if (n.on && (!type || n.on[type])) return n; return null; };
  const send = (type, n, hit, e, c, rises) => {
    let stopped = false;
    for (; n && !stopped; n = rises ? n.parent : null) {
      const fn = n.on && n.on[type];
      if (fn) fn({ type, object: n, target: hit ? hit.node : n, point: hit && hit.point, normal: hit && hit.normal, distance: hit && hit.distance, triangle: hit && hit.triangle, instance: hit ? hit.instance : undefined, nativeEvent: e, controller: c, stopPropagation() { stopped = true; } });
    }
  };
  const aim = (c) => {
    const w = c.ray.world;
    from[0] = w[12]; from[1] = w[13]; from[2] = w[14];
    dir[0] = -w[8]; dir[1] = -w[9]; dir[2] = -w[10];
    const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; dir[0] /= l; dir[1] /= l; dir[2] /= l;
    return raycast(scene, from, dir).find((h) => !inside(h.node, origin)) ?? null;       // what hangs on the hands is not what they point at
  };
  const inside = (n, root) => { for (; n; n = n.parent) if (n === root) return true; return false; };
  const point = (c) => {
    const hit = c.hit = c.connected.peek() ? aim(c) : null, now = hit ? listener(hit.node) : null;
    if (now !== c.over) {
      if (c.over) send('pointerout', c.over, null, null, c, false);
      c.over = now;
      if (now) send('pointerover', now, hit, null, c, false);
    }
    if (hit) send('pointermove', hit.node, hit, null, c, true);
    if (c.line) { const d = hit ? Math.min(hit.distance / (origin.scale[0] || 1), 5) : 1.5; c.line.scale[2] = d; c.line.position[2] = -d / 2; }      // the line ends where it lands
  };
  const press = (e) => {
    const c = hands[e.inputSource && HANDS.includes(e.inputSource.handedness) ? e.inputSource.handedness : 'none'];
    if (e.type === 'squeezestart' || e.type === 'squeezeend') { c.squeezing.set(e.type === 'squeezestart'); return; }
    if (e.frame && space && e.inputSource) { if (follow(c.ray, e.frame.getPose(e.inputSource.targetRaySpace, space))) { scene.updateWorld(null); c.hit = aim(c); } }
    const type = e.type === 'select' ? 'click' : e.type === 'selectstart' ? 'pointerdown' : 'pointerup';
    if (c.hit) send(type, c.hit.node, c.hit, e, c, true);
    if (e.type === 'select') for (const fn of [...heard]) fn(e, c);
  };

  // AR: a surface where something points. The headset is asked once; each frame says where it is now.
  const ask = (t) => {
    t.asking = true;
    const got = (src) => { t.asking = false; if (!session || t.stopped) { try { src.cancel(); } catch {} } else t.source = src; };
    const failed = () => { t.asking = false; t.failed = true; };       // this device finds no surfaces: the mark stays hidden
    try {
      if (t.from === 'screen') session.requestHitTestSourceForTransientInput({ profile: 'generic-touchscreen' }).then(got, failed);
      else if (t.from === 'viewer') (viewer ? Promise.resolve(viewer) : session.requestReferenceSpace('viewer').then((v) => (viewer = v))).then((v) => session.requestHitTestSource({ space: v })).then(got, failed);
      else { const src = hands[t.from] && hands[t.from].source; if (!src) { t.asking = false; return; } t.of = src; session.requestHitTestSource({ space: src.targetRaySpace }).then(got, failed); }
    } catch { failed(); }
  };
  const surfaces = (f) => {
    for (const t of tests) {
      if (t.source && t.of && hands[t.from].source !== t.of) { try { t.source.cancel(); } catch {} t.source = null; t.of = null; }     // another hand took its place
      if (!t.source) { if (!t.asking && !t.failed && session.requestHitTestSource) ask(t); }
      let result = null;
      if (t.source) {
        if (t.from === 'screen') { const all = f.getHitTestResultsForTransientInput(t.source); for (const one of all) if (one.results.length) { result = one.results[0]; break; } }
        else { const all = f.getHitTestResults(t.source); if (all.length) result = all[0]; }
      }
      const p = result ? result.getPose(space) : null;
      if (p) { follow(t.node, p); t.matrix.set(p.transform.matrix); }
      if (t.from !== 'screen' || p) { t.node.visible = !!p; t.last = p ? result : null; if (t.found.peek() !== !!p) { t.found.set(!!p); if (t.changed) t.changed(!!p); } }      // a finger's mark stays where it last touched
    }
    for (const a of anchors) { const p = a.anchor && f.getPose(a.anchor.anchorSpace, space); if (p) follow(a.node, p); }
  };
  function hitTest({ from = 'viewer' } = {}) {
    const node = new Node(); node.name = 'xr-hit-' + from; node.quaternion = [0, 0, 0, 1]; node.visible = false;
    origin.add(node);
    const t = { from, node, found: signal(false), matrix: mat4.create(), source: null, asking: false, failed: false, stopped: false, of: null, last: null, changed: null };
    tests.add(t);
    return {
      node, found: t.found, matrix: t.matrix,
      /** Hear the surface being found (true) and lost (false). */
      onChange(fn) { t.changed = fn; },
      /**
       * Hold the place found now: a Node that stays there as the headset learns the room better (an
       * anchor, where the device has them; where it has not, the place as it is known now). Put what
       * you place under `node`. `remove()` lets it go.
       */
      async anchor() {
        const held = new Node(); held.name = 'xr-anchor'; held.quaternion = [0, 0, 0, 1];
        held.position[0] = node.position[0]; held.position[1] = node.position[1]; held.position[2] = node.position[2];
        held.quaternion[0] = node.quaternion[0]; held.quaternion[1] = node.quaternion[1]; held.quaternion[2] = node.quaternion[2]; held.quaternion[3] = node.quaternion[3];
        origin.add(held);
        const a = { node: held, anchor: null, anchored: false, remove() { anchors.delete(a); try { a.anchor && a.anchor.delete(); } catch {} a.anchor = null; origin.remove(held); } };
        anchors.add(a);
        if (t.last && t.last.createAnchor) { try { a.anchor = await t.last.createAnchor(); a.anchored = true; } catch {} }
        return a;
      },
      stop() { t.stopped = true; tests.delete(t); try { t.source && t.source.cancel(); } catch {} t.source = null; origin.remove(node); },
    };
  }

  // a frame of the headset: where the head and the hands are, before anything else runs
  function begin(f) {
    frame = f; pose = space ? f.getViewerPose(space) : null;
    for (const c of Object.values(hands)) c.source = null;
    for (const src of session.inputSources || []) {
      const c = hands[HANDS.includes(src.handedness) ? src.handedness : 'none'];
      c.source = src;
      c.ray.visible = follow(c.ray, f.getPose(src.targetRaySpace, space));
      c.grip.visible = src.gripSpace ? follow(c.grip, f.getPose(src.gripSpace, space)) : false;
    }
    for (const c of Object.values(hands)) { const on = !!c.source; if (!on) c.grip.visible = c.ray.visible = false; if (c.connected.peek() !== on) c.connected.set(on); fingers(c, f); }
    if (holders) { scene.updateWorld(null); for (const c of Object.values(hands)) holds(c); }
    if (tests.size || anchors.size) surfaces(f);
    if (space) for (const fn of each) fn(f, space);
    scene.updateWorld(null);
    if (pose) look(pose.views[0]);                       // frame() callbacks and the shadow pass see the world from the head
    for (const c of Object.values(hands)) point(c);
    api.invalidate('in the headset');                    // the headset wants a picture every frame
  }
  function look(view) {
    seen = view;
    camera.projection.set(view.projectionMatrix);
    mat4.multiply(camera.world, origin.world, view.transform.matrix);
    camera.position[0] = camera.world[12]; camera.position[1] = camera.world[13]; camera.position[2] = camera.world[14];
    camera._sync();
  }
  /**
   * The scene's draw, in the headset: `one()` draws the scene; it is called for each eye. With a
   * lens (the scene's effects), the lens draws each eye instead: it is told the size of an eye and
   * its "screen" is that eye. Not in AR: a lens paints the whole picture, and the room is behind it.
   * False: not in a headset, draw as usual.
   */
  function draw(one, lens = null, dt = 0) {
    if (!frame) return false;
    if (binding) return pose ? drawGPU(one, lens, dt) : true;
    const layer = session.renderState.baseLayer;
    if (!pose || !layer) return true;                    // the headset has lost track of itself: it keeps the last picture
    if (lens && mode !== 'immersive-ar' && renderer.screen) {
      let first = true;
      if (lights) lights.toScreen(false);
      for (const view of pose.views) {
        const v = layer.getViewport(view);
        if (!v || !v.width) continue;
        if (sized !== v.width + 'x' + v.height) { sized = v.width + 'x' + v.height; lens.setPixelRatio?.(1); lens.setSize?.(v.width, v.height); }
        renderer.screen({ fbo: layer.framebuffer, x: v.x, y: v.y, width: v.width, height: v.height });
        look(view);
        lens.render(first ? dt : 0);                     // time passes once, however many eyes there are
        first = false;
      }
      renderer.screen(null);
      look(pose.views[0]);
      return true;
    }
    if (lights) lights.toScreen(true);
    target.draw = target.fbo = layer.framebuffer; target.width = layer.framebufferWidth; target.height = layer.framebufferHeight;
    renderer.setTarget(target);
    const bg = background(), see = mode === 'immersive-ar';
    renderer.clear(see ? 0 : bg[0], see ? 0 : bg[1], see ? 0 : bg[2], see ? 0 : 1);
    for (const view of pose.views) {
      const v = layer.getViewport(view);
      if (!v || !v.width) continue;
      renderer.viewport(v.x, v.y, v.width, v.height);
      look(view);
      one();
    }
    look(pose.views[0]);
    renderer.setTarget(null);
    return true;
  }

  // the same with WebGPU: the headset hands a texture (or a layer of one) for each eye
  function drawGPU(one, lens, dt) {
    const bg = background(), see = mode === 'immersive-ar', through = lens && !see, done = [];
    let first = true;
    if (lights) lights.toScreen(!through);
    for (const view of pose.views) {
      const sub = binding.getViewSubImage(gpuLayer, view), v = sub && sub.viewport;
      if (!v || !v.width) continue;
      const tex = sub.colorTexture, d = sub.getViewDescriptor ? sub.getViewDescriptor() : undefined, at = (d && d.baseArrayLayer) || 0;
      renderer.screen({ view: tex.createView(d), format: tex.format, fullWidth: tex.width, fullHeight: tex.height, x: v.x, y: v.y, width: v.width, height: v.height });
      look(view);
      if (through) {
        if (sized !== v.width + 'x' + v.height) { sized = v.width + 'x' + v.height; lens.setPixelRatio?.(1); lens.setSize?.(v.width, v.height); }
        lens.render(first ? dt : 0);
      } else {
        // a clear is for the whole texture, whatever part is drawn into: once for each texture (or layer), not once for each eye
        if (!done.some((e) => e[0] === tex && e[1] === at)) { done.push([tex, at]); renderer.clear(see ? 0 : bg[0], see ? 0 : bg[1], see ? 0 : bg[2], see ? 0 : 1); }
        one();
      }
      first = false;
    }
    renderer.screen(null);
    look(pose.views[0]);
    return true;
  }

  function ended() {
    if (!session) return;
    for (const t of PRESSES) session.removeEventListener(t, press);
    session = null; space = null; frame = null; pose = null; mode = null; viewer = null; binding = null; gpuLayer = null; seen = null;
    clock.drive(null);
    for (const c of Object.values(hands)) { if (c.over) send('pointerout', c.over, null, null, c, false); c.over = null; c.hit = null; c.source = null; c.grip.visible = c.ray.visible = false; if (c.connected.peek()) c.connected.set(false); c.of = null; fingers(c, {}); if (c.squeezing.peek()) c.squeezing.set(false); if (c.holding.peek()) c.holding.set(false); }
    for (const t of tests) { t.source = null; t.asking = false; t.failed = false; t.of = null; t.last = null; t.node.visible = false; if (t.found.peek()) { t.found.set(false); if (t.changed) t.changed(false); } }
    for (const a of anchors) a.anchor = null;            // what was placed stays where it was last known to be
    if (sized) { sized = null; if (resize) resize(); }   // the lens is the page's size again
    camera.projection.set(kept.projection); camera.world.set(kept.world);
    camera.position[0] = kept.position[0]; camera.position[1] = kept.position[1]; camera.position[2] = kept.position[2];
    camera._sync();
    presenting.set(false);
    api.invalidate('back from the headset');
  }

  const xr = {
    origin, presenting,
    get session() { return session; },
    get mode() { return mode; },
    /** How the headset puts the scene over the world: 'opaque' (it does not), 'alpha-blend' (a camera's picture behind it), 'additive' (glass). */
    get blend() { return session ? session.environmentBlendMode || 'opaque' : null; },
    controller(hand = 'right') { return hands[hand] || null; },
    want(feature, init = null) { wanted.add(feature); if (init) Object.assign(inits, init); return xr; },
    /** The scene this headset draws, the renderer that draws it, and the camera that is each eye in turn. */
    scene, renderer, camera,
    /** The frame's eyes (the headset's own views), and the space the player's origin is: while a frame runs. */
    get views() { return pose ? pose.views : []; },
    /** The eye that is being drawn now (one of `views`). */
    get view() { return seen; },
    get space() { return space; },
    /** The headset's clock at this frame, in milliseconds. */
    get time() { return at; },
    /** Something wants to know where the hands hold (<XRGrab>): worked out each frame from now on; returns its undoing. */
    holds() { holders++; let off = false; return () => { if (!off) { off = true; holders--; } }; },
    hitTest,
    onSelect(fn) { heard.add(fn); return () => heard.delete(fn); },
    /** Hear every frame of the headset, before the scene is drawn: fn(frame, space), the headset's own frame and the space the player's origin is; returns its undoing. */
    onFrame(fn) { each.add(fn); return () => each.delete(fn); },
    async supported(m = 'immersive-vr') {
      const x = globalThis.navigator && navigator.xr;
      if (!x || !(renderer.gl || globalThis.XRGPUBinding)) return false;
      try { return !!(await x.isSessionSupported(m)); } catch { return false; }
    },
    /**
     * Go into the headset. features: what else to ask for ('hand-tracking', 'hit-test', …; the
     * session starts without those the device does not have). scale: how sharp the headset's picture
     * is, as a share of its own resolution (1). space: where the floor is ('local-floor'; 'local'
     * where the device knows no floor).
     */
    async enter(m = 'immersive-vr', { features = [], scale = 1, space: kind = 'local-floor' } = {}) {
      if (session) return session;
      const x = globalThis.navigator && navigator.xr, gl = renderer.gl, Binding = globalThis.XRGPUBinding;
      if (!x) throw new Error('[clarity-gl] this browser has no WebXR');
      if (!gl && !(Binding && renderer.device)) throw new Error('[clarity-gl] this browser takes a headset\'s pictures from WebGL2 only: leave backend off on a scene with xr');
      const more = [...new Set([kind, ...features, ...wanted])];
      const s = await x.requestSession(m, gl ? { ...inits, optionalFeatures: more } : { ...inits, requiredFeatures: ['webgpu'], optionalFeatures: more });
      try {
        const depthNear = camera.near / (origin.scale[0] || 1), depthFar = camera.far / (origin.scale[0] || 1);
        if (gl) {
          if (gl.makeXRCompatible) await gl.makeXRCompatible();
          const Layer = globalThis.XRWebGLLayer;
          s.updateRenderState({ baseLayer: new Layer(s, gl, { antialias: true, alpha: m === 'immersive-ar', framebufferScaleFactor: scale }), depthNear, depthFar });
        } else {
          binding = new Binding(s, renderer.device);
          gpuLayer = binding.createProjectionLayer({ colorFormat: binding.getPreferredColorFormat ? binding.getPreferredColorFormat() : navigator.gpu.getPreferredCanvasFormat(), scaleFactor: scale });
          s.updateRenderState({ layers: [gpuLayer], depthNear, depthFar });
        }
        try { space = await s.requestReferenceSpace(kind); } catch { space = await s.requestReferenceSpace('local'); }
      } catch (e) { binding = null; gpuLayer = null; try { await s.end(); } catch {} throw e; }
      session = s; mode = m;
      kept.projection.set(camera.projection); kept.world.set(camera.world);
      kept.position[0] = camera.position[0]; kept.position[1] = camera.position[1]; kept.position[2] = camera.position[2];
      if (!placed) {                                     // nobody has said where the player stands: under the scene's camera, facing the way it faces
        const w = camera.world;
        origin.position[0] = w[12]; origin.position[1] = 0; origin.position[2] = w[14];
        origin.rotation[1] = Math.atan2(w[8], w[10]);
      }
      for (const t of PRESSES) s.addEventListener(t, press);
      s.addEventListener('end', ended);
      presenting.set(true);
      clock.drive((cb) => s.requestAnimationFrame((now, f) => { if (session !== s) return; at = now; begin(f); try { cb(now); } finally { frame = null; } }));
      return s;
    },
    async exit() { if (session) { const s = session; try { await s.end(); } catch {} if (session === s) ended(); } },
    /** Say where the player stands yourself: the origin is then left where you put it when the scene goes in. */
    place(position, turn = 0) { placed = true; origin.position[0] = position[0]; origin.position[1] = position[1]; origin.position[2] = position[2]; origin.rotation[1] = turn; return xr; },
    _draw: draw, _look: look,
    dispose() { if (session) { const s = session; ended(); try { s.end(); } catch {} } scene.remove(origin); },
  };
  return xr;
}

/**
 * <XRController hand="right" space="grip" ray>…what the hand holds…</XRController>
 *
 * Its children follow a hand or a controller while the scene is in a headset, and are not drawn
 * otherwise. hand: 'left', 'right', or 'none' (a gaze, a tap on a phone). space: 'grip' (where
 * the hand holds it) or 'ray' (where it points from). ray: a thin line along where it points,
 * as long as the way to what it points at; ray="#ffcc00" gives it a colour.
 * position, rotation and scale move the children within the hand.
 */
export function XRController(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('xr-controller', holder, props);
    let c = null, line = null;
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected) return;
        c = xr.controller(read(props.hand) ?? 'right');
        if (!c) return;
        (read(props.space) === 'ray' ? c.ray : c.grip).add(holder);
        const tint = read(props.ray);
        if (tint && !c.line) {
          const tris = box(0.004, 0.004, 1);
          line = c.line = new Node(new Geometry({ attributes: { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, 0) } } }), basic(ctx.lights, { color: typeof tint === 'string' ? tint : '#ffffff' }));
          line.pickable = false; line.scale[2] = 1.5; line.position[2] = -0.75;
          c.ray.add(line);
        }
      });
    };
    onDispose(() => { holder.parent?.remove(holder); if (line) { line.parent?.remove(line); line.geometry.dispose(); if (c && c.line === line) c.line = null; } });
    appendChildren(el, props.children);
    return el;
  }, 'XRController');
}

const parentOf = (i) => (i === 1 || (i > 1 && (i - 5) % 5 === 0) ? 0 : i - 1);       // each joint hangs on the one before it; the first of every finger, on the wrist
const BEADS = 3, COPIES = 25 + 24 * BEADS;

/**
 * <XRHand hand="left" color="#e8c9b0" />
 * <XRHand hand="right" joint="index-finger-tip" onPinch={ (e) => grab(e) } onRelease={ … }>…</XRHand>
 *
 * A hand the headset sees itself, with no controller in it. Drawn where it is, joint by joint,
 * while the headset tracks it (show={ false }: not drawn). Children ride on one joint (`joint`, a
 * name from JOINTS; none: they sit at the player's feet, in the player's space). onPinch and
 * onRelease: the thumb and the first finger meet and part ({ hand, controller }). A pinch is also
 * a click on what the hand points at, like a trigger. The scene asks the headset for hand
 * tracking by itself when it goes in.
 */
export function XRHand(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('xr-hand', holder, props);
    let c = null, skin = null, each = null;
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected) return;
        xr.want('hand-tracking');
        const hand = read(props.hand) ?? 'right', name = read(props.joint);
        c = xr.controller(hand);
        if (!c) return;
        (name ? c.joint(name) : xr.origin).add(holder);
        const show = read(props.show) ?? true;
        let M = null, geo = null;
        if (show) {
          const tris = new Float32Array(sphere(1, 1));
          M = new Float32Array(COPIES * 16);
          geo = new Geometry({ attributes: { position: { data: tris }, normal: { data: tris }, instanceMatrix: { data: M, size: 16, instanced: true, dynamic: true } }, instances: 0 });
          skin = new Node(geo, standard(ctx.lights, { color: read(props.color) ?? '#d9b8a0', roughness: 0.7 }));
          skin.name = 'xr-hand-' + hand; skin.pickable = false; skin.cull = false;
          xr.origin.add(skin);
        }
        let held = false;
        each = (ok) => {
          if (geo) {
            if (ok) {
              const j = c.joints, r = c.radii;
              let k = 0;
              const put = (x, y, z, s) => { const o = k++ * 16; M[o] = M[o + 5] = M[o + 10] = s; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; };
              for (let i = 0; i < 25; i++) {
                const a = i * 16, ra = r[i] || 0.008;
                put(j[a + 12], j[a + 13], j[a + 14], ra);
                if (!i) continue;
                const b = parentOf(i) * 16, rb = r[b / 16] || 0.008;
                for (let n = 1; n <= BEADS; n++) { const t = n / (BEADS + 1); put(j[a + 12] + (j[b + 12] - j[a + 12]) * t, j[a + 13] + (j[b + 13] - j[a + 13]) * t, j[a + 14] + (j[b + 14] - j[a + 14]) * t, ra + (rb - ra) * t); }
              }
              geo.attributes.instanceMatrix.version++;
            }
            geo.instances = ok ? COPIES : 0;
          }
          const now = c.pinching.peek();
          if (now !== held) { held = now; const fn = callback(now ? props.onPinch : props.onRelease); if (fn) fn({ hand, controller: c }); }
        };
        c.each.add(each);
      });
    };
    onDispose(() => { holder.parent?.remove(holder); if (c && each) c.each.delete(each); if (skin) { skin.parent?.remove(skin); skin.geometry.dispose(); } });
    appendChildren(el, props.children);
    return el;
  }, 'XRHand');
}

/**
 * <XRHitTest from="viewer" onSelect={ (e) => place(e) }>…a mark…</XRHitTest>
 *
 * In AR, the floor, a table or a wall where something points: its children are put there, flat
 * on the surface (their y is the way out of it), and are not drawn while nothing is found. No
 * children: a ring (color). from: 'viewer' (the middle of the view: a phone, or a head),
 * 'left' or 'right' (where that hand points), 'screen' (where a finger touches a phone's screen).
 * onSelect: a press (a trigger, a pinch, a tap) while a surface is found:
 *   { position, quaternion, matrix, controller, anchor() }: anchor() holds the place as the
 *   headset learns the room, and gives { node, anchored, remove() }: put what you place under `node`.
 * onFound, onLost. The scene asks the headset for hit testing and anchors by itself when it goes in.
 */
export function XRHitTest(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('xr-hit-test', holder, props);
    let test = null, ring = null, off = null;
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected) return;
        xr.want('hit-test').want('anchors');
        test = xr.hitTest({ from: read(props.from) ?? 'viewer' });
        test.node.add(holder);
        if (!props.children || (Array.isArray(props.children) && !props.children.length)) {
          const tris = torus(0.07, 0.006, 28, 6);
          ring = new Node(new Geometry({ attributes: { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, 60) } } }), basic(ctx.lights, { color: read(props.color) ?? '#ffffff' }));
          ring.pickable = false;
          holder.add(ring);
        }
        test.onChange((now) => { const fn = callback(now ? props.onFound : props.onLost); if (fn) fn(); });
        off = xr.onSelect((e, c) => {
          const fn = callback(props.onSelect);
          if (!fn || !test.found.peek()) return;
          const n = test.node;
          fn({ position: [n.position[0], n.position[1], n.position[2]], quaternion: [n.quaternion[0], n.quaternion[1], n.quaternion[2], n.quaternion[3]], matrix: test.matrix.slice(), controller: c, nativeEvent: e, anchor: () => test.anchor() });
        });
      });
    };
    onDispose(() => { if (off) off(); if (ring) ring.geometry.dispose(); holder.parent?.remove(holder); if (test) test.stop(); });
    appendChildren(el, props.children);
    return el;
  }, 'XRHitTest');
}
