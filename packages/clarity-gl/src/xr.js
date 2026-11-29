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
// A scene with xr is drawn with WebGL2: headsets take pictures from WebGL.

import { signal, _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { clock } from '@ozsarman/clarityjs/game-loop';
import { Node, Geometry } from './gl.js';
import { mat4 } from './math.js';
import { raycast } from './pick.js';
import { box, normals } from './shapes.js';
import { basic } from './lit.js';
import { node3d, appendChildren, bind, read } from './components.js';

const HANDS = ['left', 'right', 'none'];

/**
 * <Scene xr={ immersive }>. The scene's handle gets `xr`:
 *   supported(mode)   whether this browser and device can ('immersive-vr' or 'immersive-ar')
 *   enter(mode, { features, scale, space })   go in: call it from a click
 *   exit()            come out (the headset's own button does it too)
 *   presenting        a signal: true while the scene is in the headset
 *   session, mode, blend ('opaque', 'alpha-blend', 'additive')
 *   origin            a Node: the floor under the player, in the world
 *   controller(hand)  'left', 'right' or 'none' (a gaze or a tap): { hand, connected, grip, ray, hit, source }
 */
export function immersive({ api, canvas, camera, scene, renderer, background = () => [0, 0, 0] }) {
  const origin = new Node(); origin.name = 'xr-origin';
  scene.add(origin);
  const presenting = signal(false);
  const target = { draw: null, fbo: null, width: 0, height: 0, dirty: false };
  const kept = { projection: mat4.create(), world: mat4.create(), position: [0, 0, 0] };
  const from = [0, 0, 0], dir = [0, 0, 0];
  let session = null, space = null, frame = null, pose = null, mode = null, placed = false;

  const hands = {};
  for (const hand of HANDS) {
    const c = hands[hand] = { hand, connected: signal(false), grip: new Node(), ray: new Node(), hit: null, source: null, over: null };
    c.grip.name = 'xr-grip-' + hand; c.ray.name = 'xr-ray-' + hand; c.grip.visible = c.ray.visible = false;
    c.grip.quaternion = [0, 0, 0, 1]; c.ray.quaternion = [0, 0, 0, 1];
    origin.add(c.grip, c.ray);
  }
  const follow = (node, p) => {
    if (!p) return false;
    const t = p.transform, at = t.position, q = t.orientation;
    node.position[0] = at.x; node.position[1] = at.y; node.position[2] = at.z;
    node.quaternion[0] = q.x; node.quaternion[1] = q.y; node.quaternion[2] = q.z; node.quaternion[3] = q.w;
    return true;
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
    if (e.frame && space && e.inputSource) { if (follow(c.ray, e.frame.getPose(e.inputSource.targetRaySpace, space))) { scene.updateWorld(null); c.hit = aim(c); } }
    const type = e.type === 'select' ? 'click' : e.type === 'selectstart' ? 'pointerdown' : 'pointerup';
    if (c.hit) send(type, c.hit.node, c.hit, e, c, true);
  };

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
    for (const c of Object.values(hands)) { const on = !!c.source; if (!on) c.grip.visible = c.ray.visible = false; if (c.connected.peek() !== on) c.connected.set(on); }
    scene.updateWorld(null);
    if (pose) look(pose.views[0]);                       // frame() callbacks and the shadow pass see the world from the head
    for (const c of Object.values(hands)) point(c);
    api.invalidate('in the headset');                    // the headset wants a picture every frame
  }
  function look(view) {
    camera.projection.set(view.projectionMatrix);
    mat4.multiply(camera.world, origin.world, view.transform.matrix);
    camera.position[0] = camera.world[12]; camera.position[1] = camera.world[13]; camera.position[2] = camera.world[14];
    camera._sync();
  }
  /** The scene's draw, in the headset: `one()` draws the scene; it is called for each eye. False: not in a headset, draw as usual. */
  function draw(one) {
    if (!frame) return false;
    const layer = session.renderState.baseLayer;
    if (!pose || !layer) return true;                    // the headset has lost track of itself: it keeps the last picture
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

  function ended() {
    if (!session) return;
    for (const t of ['select', 'selectstart', 'selectend']) session.removeEventListener(t, press);
    session = null; space = null; frame = null; pose = null; mode = null;
    clock.drive(null);
    for (const c of Object.values(hands)) { if (c.over) send('pointerout', c.over, null, null, c, false); c.over = null; c.hit = null; c.source = null; c.grip.visible = c.ray.visible = false; if (c.connected.peek()) c.connected.set(false); }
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
    async supported(m = 'immersive-vr') {
      const x = globalThis.navigator && navigator.xr;
      if (!x || !renderer.gl) return false;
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
      const x = globalThis.navigator && navigator.xr, gl = renderer.gl;
      if (!x) throw new Error('[clarity-gl] this browser has no WebXR');
      if (!gl) throw new Error('[clarity-gl] a scene goes into a headset through WebGL2: leave backend off on a scene with xr');
      const s = await x.requestSession(m, { optionalFeatures: [kind, ...features] });
      try {
        if (gl.makeXRCompatible) await gl.makeXRCompatible();
        const Layer = globalThis.XRWebGLLayer;
        s.updateRenderState({ baseLayer: new Layer(s, gl, { antialias: true, alpha: m === 'immersive-ar', framebufferScaleFactor: scale }), depthNear: camera.near / (origin.scale[0] || 1), depthFar: camera.far / (origin.scale[0] || 1) });
        try { space = await s.requestReferenceSpace(kind); } catch { space = await s.requestReferenceSpace('local'); }
      } catch (e) { try { await s.end(); } catch {} throw e; }
      session = s; mode = m;
      kept.projection.set(camera.projection); kept.world.set(camera.world);
      kept.position[0] = camera.position[0]; kept.position[1] = camera.position[1]; kept.position[2] = camera.position[2];
      if (!placed) {                                     // nobody has said where the player stands: under the scene's camera, facing the way it faces
        const w = camera.world;
        origin.position[0] = w[12]; origin.position[1] = 0; origin.position[2] = w[14];
        origin.rotation[1] = Math.atan2(w[8], w[10]);
      }
      for (const t of ['select', 'selectstart', 'selectend']) s.addEventListener(t, press);
      s.addEventListener('end', ended);
      presenting.set(true);
      clock.drive((cb) => s.requestAnimationFrame((now, f) => { if (session !== s) return; begin(f); try { cb(now); } finally { frame = null; } }));
      return s;
    },
    async exit() { if (session) { const s = session; try { await s.end(); } catch {} if (session === s) ended(); } },
    /** Say where the player stands yourself: the origin is then left where you put it when the scene goes in. */
    place(position, turn = 0) { placed = true; origin.position[0] = position[0]; origin.position[1] = position[1]; origin.position[2] = position[2]; origin.rotation[1] = turn; return xr; },
    _draw: draw,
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
