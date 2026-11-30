// @clarity-js/gl — the room a headset knows: its planes and its meshes, and the light in it.
//
//   import { Scene, immersive, XRRoom } from '@clarity-js/gl'
//   <Scene xr={ immersive }>
//     <XRRoom hides />                     the real floor, walls and tables hide what is behind them
//     <XRRoom show="#44ccff" />            … or are drawn, to see what the headset knows of the room
//   </Scene>
//
//   const room = xrRoom(api.xr, { hides: true, lights: api.lights, onAdd(part) {}, onRemove(part) {} })     by hand
//
// In AR a headset that has looked at its room tells the page of it: planes (a floor, a wall, a
// table top: an outline each, and often a name) and meshes (the shape of the room and of what
// stands in it). Each becomes a Node under the player's origin that stays where the real thing
// is, with a Geometry of its shape. With `hides` each is drawn as depth and nothing else, before
// everything else: a ball that rolls behind the real sofa is not seen through it, and the
// picture stays clear there, so the sofa itself shows. Where the device estimates the light in
// the room, `lights` is given it: the sun from where the brightest light comes, the sky and
// ground from the light all round.
//
// Written from the WebXR modules for plane detection, mesh detection and lighting estimation,
// and tried against a headset made up for the tests; it has not yet been in a real one. The
// headset's picture of how far each pixel is (depth sensing) is not read: what hides is what the
// headset has been shown of the room, not what walks into it.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node, Geometry } from './gl.js';
import { depthMaterial, basic } from './lit.js';
import { element, read, callback } from './components.js';

/**
 * A plane's outline (points in its own space, where it lies flat: y is the way out of it) → a Geometry of triangles
 * that face out of it. The outline may be given either way round, may end on its first point again, and need not
 * bulge everywhere: ears are cut off it one at a time.
 */
export function planeGeometry(polygon) {
  let pts = Array.from(polygon, (p) => [p.x, p.z]);
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area > 0) pts.reverse();                           // round the way that faces up (y out of the plane)
  const position = [], cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) <= 0 && cross(b, c, p) <= 0 && cross(c, a, p) <= 0;
  const left = pts.slice();
  for (let guard = pts.length * pts.length; left.length >= 3 && guard >= 0; guard--) {
    let cut = -1;
    for (let i = 0; i < left.length && cut < 0; i++) {
      const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length];
      if (cross(a, b, c) > 0) continue;                  // a corner that turns inwards is no ear
      if (!left.some((p) => p !== a && p !== b && p !== c && inside(p, a, b, c))) cut = i;
    }
    if (cut < 0) cut = 0;                                // an outline that crosses itself: cut on, rather than stop
    const a = left[(cut + left.length - 1) % left.length], b = left[cut], c = left[(cut + 1) % left.length];
    position.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1]);
    left.splice(cut, 1);
  }
  const normal = new Float32Array(position.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  return new Geometry({ attributes: { position: { data: new Float32Array(position) }, normal: { data: normal } } });
}

// a mesh as the headset gives it (points, and three of them a triangle) → a Geometry; its normals rounded over it
function meshGeometry(vertices, indices) {
  const p = new Float32Array(vertices), index = new Uint32Array(indices), n = new Float32Array(p.length);
  for (let i = 0; i + 2 < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return new Geometry({ attributes: { position: { data: p }, normal: { data: n } }, index });
}

/**
 * The room the headset knows, kept up to date while the scene is in it. xr: a scene's `api.xr` (from <Scene xr={ immersive }>).
 *   planes, meshes   read the room's planes, its meshes (true, true)
 *   hides            true: each is drawn as depth alone, first: what is behind the real thing is not seen
 *   material         a material to draw them with instead (to show the room: basic(lights, { color, opacity }))
 *   lights           a set of lights to be given the light the device estimates in the room (the sun, the sky, the ground)
 *   onAdd(part), onChange(part), onRemove(part)   a part of the room is first told of, has changed its shape, is gone
 *   onLight(estimate)                             { direction, color, intensity, ambient }: the light as estimated, each frame it is
 * → { node, parts, find(label), stop() }. A part: { kind: 'plane' | 'mesh', label ('floor', 'wall', 'table', … or ''),
 *   orientation ('horizontal', 'vertical' or '', planes only), node, geometry, source (the headset's own object) }.
 * With neither `hides` nor `material` the parts are kept (their nodes follow the room) and not drawn.
 */
export function xrRoom(xr, { planes = true, meshes = true, hides = false, material = null, lights = null, onAdd = null, onChange = null, onRemove = null, onLight = null } = {}) {
  const node = new Node(); node.name = 'xr-room';
  xr.origin.add(node);
  const parts = new Map(), hide = hides && !material ? depthMaterial() : null;
  if (hide) { hide.colorWrite = false; hide.cull = 'none'; hide.polygonOffset = null; }
  const paint = material || hide;
  if (planes) xr.want('plane-detection');
  if (meshes) xr.want('mesh-detection');
  if (lights || onLight) xr.want('light-estimation');
  let probe = null, asked = null;
  const take = (source, kind, space, shape, seen) => {
    seen.add(source);
    let part = parts.get(source);
    if (!part) {
      const n = new Node(null, paint); n.name = 'xr-' + kind; n.quaternion = [0, 0, 0, 1]; n.visible = false; n.pickable = false;
      if (hide) n.order = -1e9;                          // before everything else: what comes after is hidden behind it
      node.add(n);
      part = { kind, label: source.semanticLabel || '', orientation: kind === 'plane' ? source.orientation || '' : '', node: n, geometry: null, source, changed: -1, fresh: true };
      parts.set(source, part);
    }
    if (part.changed !== source.lastChangedTime) {
      part.changed = source.lastChangedTime;
      part.geometry?.dispose();
      part.geometry = part.node.geometry = shape(source);
      part.label = source.semanticLabel || part.label;
      const tell = part.fresh ? onAdd : onChange;
      part.fresh = false;
      if (tell) tell(part);
    }
    return [part, space];
  };
  const stop = xr.onFrame((frame, space) => {
    const seen = new Set(), found = [];
    if (planes && frame.detectedPlanes) for (const p of frame.detectedPlanes) found.push(take(p, 'plane', p.planeSpace, (s) => planeGeometry(s.polygon), seen));
    if (meshes && frame.detectedMeshes) for (const m of frame.detectedMeshes) found.push(take(m, 'mesh', m.meshSpace, (s) => meshGeometry(s.vertices, s.indices), seen));
    for (const [part, at] of found) {
      const pose = frame.getPose(at, space), n = part.node;
      n.visible = !!pose && !!paint;
      if (pose) { const t = pose.transform, o = t.position, q = t.orientation; n.position[0] = o.x; n.position[1] = o.y; n.position[2] = o.z; n.quaternion[0] = q.x; n.quaternion[1] = q.y; n.quaternion[2] = q.z; n.quaternion[3] = q.w; }
    }
    for (const [source, part] of parts) if (!seen.has(source)) { parts.delete(source); node.remove(part.node); part.geometry?.dispose(); if (onRemove) onRemove(part); }
    // the light in the room, where the device estimates it
    if (lights || onLight) {
      const s = frame.session;
      if (asked !== s && s && s.requestLightProbe) { asked = s; probe = null; s.requestLightProbe().then((p) => { if (asked === s) probe = p; }, () => {}); }
      const e = probe && frame.getLightEstimate ? frame.getLightEstimate(probe) : null;
      if (e) light(e);
    }
  });
  function light(e) {
    const d = e.primaryLightDirection, c = e.primaryLightIntensity, sh = e.sphericalHarmonicsCoefficients, w = xr.origin.world;
    // the way to the brightest light, turned from the player's space into the world
    const dir = [w[0] * d.x + w[4] * d.y + w[8] * d.z, w[1] * d.x + w[5] * d.y + w[9] * d.z, w[2] * d.x + w[6] * d.y + w[10] * d.z], most = Math.max(c.x, c.y, c.z, 1e-6);
    // the light from all round, as a surface facing up and one facing down get it (what falls on them: the lights' sky and ground are
    // that): the first band of the sum, and the second's up-and-down part
    const up = [0, 1, 2].map((k) => Math.max(0, 0.886227 * sh[k] + 1.023328 * sh[3 + k])), down = [0, 1, 2].map((k) => Math.max(0, 0.886227 * sh[k] - 1.023328 * sh[3 + k]));
    const estimate = { direction: dir, color: [c.x / most, c.y / most, c.z / most], intensity: most, ambient: { sky: up, ground: down } };
    if (lights) {
      lights.sun(dir, estimate.color, most);
      const top = Math.max(...estimate.ambient.sky, ...estimate.ambient.ground, 1e-6);
      lights.sky(estimate.ambient.sky.map((v) => v / top), estimate.ambient.ground.map((v) => v / top), top);
    }
    if (onLight) onLight(estimate);
  }
  return {
    node, parts,
    /** The parts of the room with this name ('floor', 'wall', 'table', …), as the headset has named them. */
    find(label) { return [...parts.values()].filter((p) => p.label === label); },
    /** Stop keeping it: its nodes leave the scene. */
    stop() { stop(); for (const part of parts.values()) part.geometry?.dispose(); parts.clear(); xr.origin.remove(node); },
  };
}

/**
 * `<XRRoom hides />` inside a `<Scene xr={ immersive }>`: the room the headset knows. hides: the real floor, walls
 * and furniture hide what is behind them. show: a colour to draw them in instead (show="#44ccff"; opacity: 0.35).
 * planes, meshes: false leaves those out. light: the scene's lights follow the light the device estimates in the room.
 * onAdd, onChange, onRemove: a part of the room ({ kind, label, orientation, node, geometry }) comes, changes, goes.
 */
export function XRRoom(props = {}) {
  return _component(() => {
    const holder = new Node(), el = element('xr-room', holder);
    let room = null, sun = null, sky = null;
    // light: a scene reads its lights from nodes, every frame: the room's light is two of them, a sun and a sky, dark until the
    // headset has estimated it (leave the scene's own sun and sky out: of two, the one that joined last is the one used)
    if (read(props.light)) {
      sun = new Node(); sun.light = { kind: 'sun', color: [1, 1, 1], intensity: 0, target: [0, 0, 0], castShadow: false, mapSize: 1024, cascades: 1 };
      sky = new Node(); sky.light = { kind: 'sky', color: [1, 1, 1], groundColor: [0, 0, 0], intensity: 0 };
      holder.add(sun, sky);
    }
    const lit = (e) => {
      sun.position[0] = e.direction[0] * 10; sun.position[1] = e.direction[1] * 10; sun.position[2] = e.direction[2] * 10;
      sun.light.color = e.color; sun.light.intensity = e.intensity;
      const top = Math.max(...e.ambient.sky, ...e.ambient.ground, 1e-6);
      sky.light.color = e.ambient.sky.map((v) => v / top); sky.light.groundColor = e.ambient.ground.map((v) => v / top); sky.light.intensity = top;
    };
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected || room) return;
        const show = read(props.show), on = (name) => (part) => { const fn = callback(props[name]); if (fn) fn(part); };
        room = xrRoom(xr, {
          planes: read(props.planes) !== false, meshes: read(props.meshes) !== false, hides: !!read(props.hides),
          material: show ? basic(ctx.lights, { color: show === true ? '#44ccff' : show, opacity: Number(read(props.opacity) ?? 0.35), blend: 'alpha', side: 'double' }) : null,
          onLight: sun ? lit : null, onAdd: on('onAdd'), onChange: on('onChange'), onRemove: on('onRemove'),
        });
      });
    };
    onDispose(() => { room?.stop(); room = null; });
    return el;
  }, 'XRRoom');
}
