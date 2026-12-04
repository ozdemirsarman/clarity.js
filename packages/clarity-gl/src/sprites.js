// @clarity-js/gl — many sprites of one sheet in one draw call.
//
//   const enemies = [{ x: 3, y: 0, play: 'walk' }, { x: 7, y: 0, frame: 'idle0', flipX: true }]
//   <Sprites sheet={ sheet } items={ enemies } sort="y" />
//   const batch = createSprites(lights, { sheet, items })     by hand: scene.add(batch.node), batch.sync(dt, camera) before each picture
//
// The list is yours: plain objects, read before every picture. Move one by changing its x and y,
// take one away by taking it out of the list. What an item may say:
//
//   x, y, z (or position: [x, y, z])      where its pivot is
//   frame                                  a frame of the sheet, by number or name
//   play, speed                            or one of the sheet's clips, played here (onEnd(item) when one that does not loop is done)
//   size                                   its height in units, or [w, h] (none: what the sheet's ppu makes it); scale: a number or [x, y] on top
//   rotation                               turned in the picture, radians
//   flipX, flipY                           mirrored about the pivot
//   color, opacity                         multiplied in; flash: 0 … 1 towards the batch's flashColor
//   center                                 a pivot in place of the frame's own
//   visible                                false: left out
//
// A sprite that is cut out (alphaTest) is solid: it hides what is behind it by depth, and nothing
// needs sorting. One with soft edges blends, and blending wants the far ones drawn first: sort
// says how ('y': the lower on the screen, the later, as a game seen from above wants; 'z': the
// nearer along z, the later; 'depth': by distance from the camera; or your own (a, b) => number).

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { mat4 } from './math.js';
import { LIGHTS, linear } from './lit.js';
import { SHOWN, eyeBasis } from './sprite.js';
import { node3d, bind, read, callback, EVENT } from './components.js';

// A corner is set out from the item's place by its size about its pivot, turned, and then stood
// in the picture one of three ways: facing the eye, upright in the world, or flat in the node's own plane.
const V = /* glsl */`
in vec3 position;
in vec4 aPlace; in vec4 aSize; in vec4 aFrame; in vec4 aTint; in vec2 aMore;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uFacing; uniform vec2 uTexel;
out vec2 vUv; out vec4 vTint; out vec2 vMore; out vec4 vBox;
void main() {
  vec2 c = (position.xy - aSize.zw) * aSize.xy;
  float co = cos(aPlace.w), si = sin(aPlace.w);
  c = vec2(c.x * co - c.y * si, c.x * si + c.y * co);
  vec4 e;
  if (uFacing > 1.5) e = viewMatrix * (modelMatrix * vec4(aPlace.xyz + vec3(c, 0.0), 1.0));
  else {
    e = viewMatrix * (modelMatrix * vec4(aPlace.xyz, 1.0));
    c *= vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    if (uFacing > 0.5) {
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec3 side = cross(up, vec3(0.0, 0.0, 1.0));
      float l = length(side);
      if (l > 1e-4) side /= l; else side = vec3(1.0, 0.0, 0.0);
      e.xyz += side * c.x + up * c.y;
    } else e.xy += c;
  }
  vec2 t = vec2(position.x, 1.0 - position.y);
  t = mix(t, vec2(1.0 - t.y, t.x), aMore.y);
  vUv = aFrame.xy + t * (aFrame.zw - aFrame.xy);
  vTint = aTint; vMore = vec2(aMore.x, -e.z);
  vBox = vec4(aFrame.xy + uTexel, aFrame.zw - uTexel);      // half a pixel inside the frame: as far out as the picture is read
  gl_Position = projectionMatrix * e;
}`;
const F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in vec4 vTint; in vec2 vMore; in vec4 vBox; out vec4 o;
uniform sampler2D tMap; uniform vec2 uCut; uniform vec3 uFlash;
${LIGHTS}
${SHOWN}
void main() {
  vec4 c = texture(tMap, clamp(vUv, vBox.xy, vBox.zw)) * vTint;
  if (c.a <= uCut.x) discard;
  o = vec4(shown(mix(c.rgb, uFlash, vMore.x), vMore.y, uCut.y), c.a);
#ifdef ADD
  o.rgb *= o.a;
#endif
}`)();

// For a shadow (see sprite.js): the same corners, set out along the camera's right and up as the batch was last told them.
const CAST_V = /* glsl */`
in vec3 position;
in vec4 aPlace; in vec4 aSize; in vec4 aFrame; in vec4 aTint; in vec2 aMore;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uFacing; uniform vec3 uEyeSide; uniform vec3 uEyeUp;
out vec2 vUv; out float vSolid;
void main() {
  vec2 c = (position.xy - aSize.zw) * aSize.xy;
  float co = cos(aPlace.w), si = sin(aPlace.w);
  c = vec2(c.x * co - c.y * si, c.x * si + c.y * co);
  vec4 w;
  if (uFacing > 1.5) w = modelMatrix * vec4(aPlace.xyz + vec3(c, 0.0), 1.0);
  else {
    w = modelMatrix * vec4(aPlace.xyz, 1.0);
    c *= vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    w.xyz += uEyeSide * c.x + uEyeUp * c.y;
  }
  vec2 t = vec2(position.x, 1.0 - position.y);
  t = mix(t, vec2(1.0 - t.y, t.x), aMore.y);
  vUv = aFrame.xy + t * (aFrame.zw - aFrame.xy);
  vSolid = aTint.a;
  gl_Position = projectionMatrix * (viewMatrix * w);
}`;
const CAST_F = /* glsl */`
in vec2 vUv; in float vSolid; out vec4 o;
uniform sampler2D tMap; uniform vec2 uCut;
void main() {
  if (texture(tMap, vUv).a * vSolid <= max(uCut.x, 0.5)) discard;
  o = vec4(0.0);
}`;

const FACING = { eye: 0, upright: 1, flat: 2 };
const SORTS = {
  y: (it) => -(it.y ?? it.position?.[1] ?? 0),
  z: (it) => it.z ?? it.position?.[2] ?? 0,
};

/**
 * Many sprites of one sheet, by hand. options: sheet · items (the list; set batch.items to give another) ·
 * sort: null | 'y' | 'z' | 'depth' | (a, b) => number · facing: 'eye' (they face the camera) | 'upright' (they stand
 * along the world's up and turn only round it) | 'flat' (they lie in the node's own x–y plane) · alphaTest: pixels no
 * more solid than this are left out, and the sprites are then solid (they write depth) · blend: 'alpha' | 'add' ·
 * depthTest · tone: true sends colours through the film curve (default: as they were painted) · flashColor ·
 * castShadow: what is solid in each picture throws a shadow (sync() must be given the camera) ·
 * depth: a tile map (or (y, item) => z): each sprite is drawn as near the eye as its foot's height makes it, like
 * the map's own standing tiles, so it goes behind a wall and comes out in front of it (use it with alphaTest).
 * → { node, material, geometry, items, count, order, sync(dt, camera), itemAt(instance), dispose() }
 */
export function createSprites(lights, { sheet, items = [], sort = null, facing = 'eye', alphaTest = 0, blend = 'alpha', depthTest = true, tone = false, flashColor = '#ffffff', castShadow = false, depth = null } = {}) {
  if (!sheet || !sheet.frames) throw new Error('[clarity-gl] createSprites(): sheet: a sheet from sheet() or loadSheet()');
  let cap = 0, place, size, frame, tint, more;
  const geo = new Geometry({
    attributes: {
      position: { data: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]) },
      aPlace: { data: null, size: 4, instanced: true, dynamic: true }, aSize: { data: null, size: 4, instanced: true, dynamic: true },
      aFrame: { data: null, size: 4, instanced: true, dynamic: true }, aTint: { data: null, size: 4, instanced: true, dynamic: true },
      aMore: { data: null, size: 2, instanced: true, dynamic: true },
    },
    instances: 0,
  });
  const room = (n) => {
    if (n <= cap) return;
    cap = Math.max(64, cap * 2, n);
    place = new Float32Array(cap * 4); size = new Float32Array(cap * 4); frame = new Float32Array(cap * 4); tint = new Float32Array(cap * 4); more = new Float32Array(cap * 2);
    geo.attributes.aPlace.data = place; geo.attributes.aSize.data = size; geo.attributes.aFrame.data = frame; geo.attributes.aTint.data = tint; geo.attributes.aMore.data = more;
  };
  room(items.length || 64);
  const u = { ...lights.uniforms, tMap: { value: sheet.texture }, uCut: { value: [0, 1] }, uFlash: { value: [1, 1, 1] }, uFacing: { value: 0 }, uTexel: { value: [0.5 / sheet.width, 0.5 / sheet.height] } };
  // blend 'add': light on light (sparks, glows); what is added is the colour times how solid it is
  const mat = material({ vertex: V, fragment: F, uniforms: u, defines: blend === 'add' ? { ADD: 1 } : {}, cull: 'none', blend: 'alpha', depthWrite: false, depthTest: depthTest !== false });
  const node = new Node(geo, mat);
  node.order = 5; node.cull = false;
  if (castShadow) {
    u.uEyeSide = { value: [1, 0, 0] }; u.uEyeUp = { value: [0, 1, 0] };
    mat.cast = material({ vertex: CAST_V, fragment: CAST_F, uniforms: u, cull: 'none', polygonOffset: [1.5, 3] });
    node.layers |= 2;
  }
  const how = { sort, facing, alphaTest, tone, flashColor, depth };
  const colours = new Map(), players = new WeakMap(), box = [0, 0, 0, 0], WHITE = [1, 1, 1];
  const colour = (c) => {
    if (c == null) return WHITE;
    if (typeof c !== 'string') return c;                 // [r, g, b], as light (linear), 0 … 1
    let v = colours.get(c);
    if (!v) { if (colours.size > 4096) colours.clear(); colours.set(c, (v = linear(c))); }
    return v;
  };
  let order = [], keys = new Float64Array(0), idx = [], eye = null;
  const batch = {
    node, material: mat, geometry: geo, sheet, items,
    /** How many were drawn at the last sync. */
    count: 0,
    /** The items as they were drawn, first to last: order[i] is copy i. */
    get order() { return order; },
    /** Whether any item's clip was still running at the last sync: the next picture will differ. */
    playing: false,
    /** Change how the batch draws: { sort, facing, alphaTest, tone, flashColor, depth, sheet } (blend is chosen once, when it is made). */
    set(next = {}) {
      Object.assign(how, next);
      if (next.sheet) { batch.sheet = sheet = next.sheet; u.tMap.value = sheet.texture; u.uTexel.value = [0.5 / sheet.width, 0.5 / sheet.height]; }
      const solid = how.alphaTest > 0, fl = linear(how.flashColor);
      mat.blend = solid ? null : blend === 'add' ? 'add' : 'alpha'; mat.depthWrite = solid;
      u.uCut.value = [Number(how.alphaTest) || 0, how.tone ? 0 : 1];
      u.uFlash.value = [fl[0], fl[1], fl[2]];
      u.uFacing.value = FACING[how.facing] ?? 0;
      return batch;
    },
    /**
     * Read the list and pack it for the GPU. dt: seconds since the last picture (clips move on by it);
     * camera: needed for sort 'depth', and remembered so a pointer finds the sprites that face it. → how many are drawn
     */
    sync(dt = 0, camera = null) {
      const list = batch.items || [], n0 = list.length;
      if (camera) { eye = camera; if (mat.cast) eyeBasis(camera, how.facing === 'upright', u.uEyeSide.value, u.uEyeUp.value); }
      order.length = 0;
      for (let i = 0; i < n0; i++) { const it = list[i]; if (it && it.visible !== false) order.push(it); }
      const by = how.sort, n = order.length;
      if (by && n > 1) {
        if (typeof by === 'function') order.sort(by);
        else {
          let key = SORTS[by];
          if (by === 'depth') {
            // how far along the way the camera looks: the far ones first
            const w = node.world, v = eye ? eye.view : null;
            key = v ? (it) => { const x = it.x ?? it.position?.[0] ?? 0, y = it.y ?? it.position?.[1] ?? 0, z = it.z ?? it.position?.[2] ?? 0; return v[2] * (w[0] * x + w[4] * y + w[8] * z + w[12]) + v[6] * (w[1] * x + w[5] * y + w[9] * z + w[13]) + v[10] * (w[2] * x + w[6] * y + w[10] * z + w[14]); } : null;
          }
          if (key) {
            if (keys.length < n) keys = new Float64Array(Math.max(n, keys.length * 2));
            idx.length = n;
            for (let i = 0; i < n; i++) { keys[i] = key(order[i]); idx[i] = i; }
            idx.sort((a, b) => keys[a] - keys[b] || a - b);
            const sorted = new Array(n);
            for (let i = 0; i < n; i++) sorted[i] = order[idx[i]];
            order = sorted;
          }
        }
      }
      room(n);
      const deep = how.depth ? (typeof how.depth === 'function' ? how.depth : (y) => how.depth.depth(y)) : null;
      let playing = false;
      for (let i = 0; i < n; i++) {
        const it = order[i], a = i * 4;
        let f;
        if (it.play != null) {
          let p = players.get(it);
          if (!p) { p = sheet.player({ onEnd: () => it.onEnd?.(it) }); players.set(it, p); }
          if (p.clip !== it.play) p.play(it.play);
          if (dt > 0) p.update(dt * (it.speed ?? 1));
          if (p.playing) playing = true;
          f = sheet.frames[p.frame];
        } else f = sheet.frame(it.frame ?? 0);
        sheet.place(f, it.size ?? null, it.center ?? null, box);
        let sx = 1, sy = 1;
        const sc = it.scale;
        if (sc != null) { if (typeof sc === 'number') sx = sy = sc; else { sx = sc[0]; sy = sc[1]; } }
        place[a] = it.x ?? it.position?.[0] ?? 0; place[a + 1] = it.y ?? it.position?.[1] ?? 0; place[a + 2] = it.z ?? it.position?.[2] ?? 0; place[a + 3] = it.rotation || 0;
        if (deep) place[a + 2] += deep(place[a + 1], it);
        size[a] = box[0] * sx * (it.flipX ? -1 : 1); size[a + 1] = box[1] * sy * (it.flipY ? -1 : 1); size[a + 2] = box[2]; size[a + 3] = box[3];
        frame[a] = f.u0; frame[a + 1] = f.v0; frame[a + 2] = f.u1; frame[a + 3] = f.v1;
        const c = colour(it.color);
        tint[a] = c[0]; tint[a + 1] = c[1]; tint[a + 2] = c[2]; tint[a + 3] = it.opacity ?? 1;
        more[i * 2] = it.flash || 0; more[i * 2 + 1] = f.rotated ? 1 : 0;
      }
      geo.instances = n; batch.count = n; batch.playing = playing;
      for (const k of ['aPlace', 'aSize', 'aFrame', 'aTint', 'aMore']) geo.touch(k);
      return n;
    },
    /** The item a pointer event's `instance` stands for. */
    itemAt(instance) { return order[instance] ?? null; },
    dispose() { geo.dispose(); },
  };
  // where copy i's quad is, for a ray (pick.js): in the node's own space. Sprites that face the eye are set out
  // along the last camera's own right and up; a later copy is a hair nearer, so of two that overlap the one drawn over the other is found.
  const inv = mat4.create(), R = [1, 0, 0], U = [0, 1, 0], N = [0, 0, 1];
  geo.placeCopy = (i, m) => {
    const a = i * 4, w = size[a], h = size[a + 1], px = size[a + 2], py = size[a + 3], t = place[a + 3], co = Math.cos(t), si = Math.sin(t);
    R[0] = 1; R[1] = 0; R[2] = 0; U[0] = 0; U[1] = 1; U[2] = 0; N[0] = 0; N[1] = 0; N[2] = 1;
    const f = FACING[how.facing] ?? 0;
    if (f < 2 && eye) {
      // the camera's right and up (and, upright, the world's up), taken into the node's space
      const cw = eye.world, wi = mat4.invert(inv, node.world);
      const into = (out, x, y, z) => { out[0] = wi[0] * x + wi[4] * y + wi[8] * z; out[1] = wi[1] * x + wi[5] * y + wi[9] * z; out[2] = wi[2] * x + wi[6] * y + wi[10] * z; const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l; };
      if (f === 1) { const rx = cw[10], rz = -cw[8], l = Math.hypot(rx, rz); if (l > 1e-4) into(R, rx / l, 0, rz / l); else into(R, 1, 0, 0); into(U, 0, 1, 0); }
      else { into(R, cw[0], cw[1], cw[2]); into(U, cw[4], cw[5], cw[6]); }
      N[0] = R[1] * U[2] - R[2] * U[1]; N[1] = R[2] * U[0] - R[0] * U[2]; N[2] = R[0] * U[1] - R[1] * U[0];
    }
    // corner (x, y) of the unit quad → place + R·((x − px)·w·co − (y − py)·h·si) + U·((x − px)·w·si + (y − py)·h·co)
    const ax = w * co, ay = w * si, bx = -h * si, by = h * co, lift = i * 1e-6;
    for (let k = 0; k < 3; k++) {
      m[k] = R[k] * ax + U[k] * ay; m[4 + k] = R[k] * bx + U[k] * by; m[8 + k] = N[k];
      m[12 + k] = place[a + k] - px * m[k] - py * m[4 + k] + N[k] * lift;
    }
    m[3] = 0; m[7] = 0; m[11] = 0; m[15] = 1;
  };
  return batch.set();
}

/**
 * <Sprites sheet={ sheet } items={ list } sort="y" facing="eye" alphaTest={ 0.5 } blend tone flashColor depthTest castShadow depth={ map } />
 *
 * Every item of the list is a sprite of the sheet, all drawn in one call. The list is read before
 * each picture, so change the items as the game runs (inside frame(), which keeps the scene drawing);
 * while a clip plays the scene draws by itself. With <Scene events={ pointerEvents }>, on:click and
 * the rest say which sprite: e.item (and e.index, its place in the list).
 * It takes position, rotation and scale like a <Group>; ref gets the batch.
 */
export function Sprites(props = {}) {
  return _component(() => {
    const holder = new Node(), mine = { ...props, ref: undefined };
    let batch = null;
    for (const k of Object.keys(props)) {
      const fn = EVENT.test(k) && callback(props[k]);
      if (fn) mine[k] = (e) => { if (batch && e.instance !== undefined) { e.item = batch.itemAt(e.instance); e.index = batch.items ? batch.items.indexOf(e.item) : -1; } fn(e); };
    }
    const el = node3d('sprites', holder, mine), now = {};
    let stop = null;
    bind(el, props.items, (v) => { now.items = v || []; if (batch) batch.items = now.items; }, 'items');
    for (const k of ['sheet', 'sort', 'facing', 'alphaTest', 'tone', 'flashColor']) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; batch?.set({ [k]: v }); }, k);
    if (props.depth !== undefined) {
      // a map, or a function of your own (y, item) => z; a map handed over wrapped (a function of no arguments) is unwrapped
      let d = props.depth && typeof props.depth === 'object' && typeof props.depth.get === 'function' && !props.depth.depth ? read(props.depth) : props.depth;
      if (typeof d === 'function' && d.length === 0) { const v = d(); if (v && typeof v.depth === 'function') d = v; }
      now.depth = d;
    }
    el.__glonAttach = (ctx) => {
      if (batch) return;
      batch = createSprites(ctx.lights, { ...now, blend: read(props.blend), depthTest: read(props.depthTest) !== false, castShadow: !!read(props.castShadow) });
      holder.add(batch.node);
      batch.node.pickable = !!el.__glon;
      const ref = props.ref;
      if (typeof ref === 'function') ref(batch); else if (ref && ref._type === 'signal') ref.set(batch); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = batch;
      stop = ctx.beforeRender((dt) => { batch.sync(dt, ctx.camera); if (batch.playing) (ctx.later || ctx.invalidate)(el, 'sprites are playing'); });
      ctx.invalidate(el, 'added');
    };
    onDispose(() => { stop?.(); batch?.dispose(); });
    return el;
  }, 'Sprites');
}
