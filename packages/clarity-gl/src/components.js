// @clarity-js/gl — the scene as markup: <Mesh>, <Group>, <Primitive> and lights inside <Scene>,
// every prop bound to state.
//
// Each component returns a hidden <clarity-gl> element that carries its Node. The DOM tree
// mirrors the scene: when an element is connected its node joins the node of the nearest
// <clarity-gl> ancestor, and leaves when it is disconnected. So <list>, <when>, keyed
// reordering and nesting all work through Clarity's ordinary DOM updates.

import { effect, untrack, isReactive, _toNode, _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node } from './gl.js';
import { box, cylinder, cone, sphere, octahedron, torus, plane, ground, normals } from './shapes.js';
import { standard, basic } from './lit.js';
import { loadGLTF } from './gltf.js';
import { createAnimator } from './animation.js';
import { frame } from '@ozsarman/clarityjs/game-loop';

export const TAG = 'clarity-gl';
/** Layer bit of everything that casts a shadow. */
export const CASTS = 2;

// ── props: plain, a signal/computed, or a getter ─────────────────────────────────
export const isDynamic = (v) => isReactive(v) || typeof v === 'function';
export const read = (v) => (isReactive(v) ? v.get() : typeof v === 'function' ? v() : v);
/** Apply a prop now, and again whenever it changes; each change asks for a new picture. */
export function bind(el, value, apply, what) {
  if (value === undefined) return;
  if (isDynamic(value)) effect(() => { const v = read(value); untrack(() => apply(v)); el.__glctx?.invalidate(el, what); });
  else apply(value);
}
/** A callback prop (the compiler may hand it over wrapped in a computed). */
export function callback(v) { if (isReactive(v)) v = v.peek(); return typeof v === 'function' ? v : null; }
const combine = (...vals) => (vals.some(isDynamic) ? () => vals.map(read) : vals);
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
function setVec(target, v) {
  if (v == null) return;
  if (typeof v === 'number') { target[0] = target[1] = target[2] = v; return; }
  if (Array.isArray(v)) { target[0] = num(v[0]); target[1] = num(v[1]); target[2] = num(v[2]); return; }
  if ('x' in v) target[0] = num(v.x); if ('y' in v) target[1] = num(v.y); if ('z' in v) target[2] = num(v.z);
}

// ── the element ───────────────────────────────────────────────────────────
function nearest(el) { let p = el.parentElement; while (p && !p.__glnode) p = p.parentElement; return p; }
function attach(el) {
  const node = el.__glnode;
  if (!node || el.__glkind === 'scene') return;
  const p = nearest(el);
  if (!p) { console.warn('[clarity-gl] a 3D component is not inside <Scene>: it will not be drawn.'); return; }
  if (node.parent !== p.__glnode) p.__glnode.add(node);
  el.__glparent = p.__glnode; el.__glctx = p.__glctx ?? null;
  if (el.__glctx) el.__glonAttach?.(el.__glctx);
  el.__glctx?._attached(el);
  el.__glctx?.invalidate(el, 'added');
}
function detach(el) {
  const node = el.__glnode;
  if (!node || el.__glkind === 'scene') return;
  if (el.__glparent && node.parent === el.__glparent) el.__glparent.remove(node);
  el.__glctx?._detached(el);
  el.__glctx?.invalidate(el, 'removed');
  el.__glparent = null; el.__glctx = null;
}
let defined = false;
export function element(kind, node) {
  if (!defined && typeof customElements !== 'undefined') {
    if (!customElements.get(TAG)) customElements.define(TAG, class extends HTMLElement { connectedCallback() { attach(this); } disconnectedCallback() { detach(this); } });
    defined = true;
  }
  const el = document.createElement(TAG);
  el.setAttribute('data-kind', kind);
  el.style.display = 'none';
  el.__glnode = node; el.__glkind = kind; node.kind ??= kind; node._el = el;
  return el;
}
export function appendChildren(el, children) {
  const list = children == null ? [] : Array.isArray(children) ? children : (typeof children === 'object' && 'default' in children && !children.nodeType) ? children.default : [children];
  const n = _toNode(list);
  if (n) el.appendChild(n);
}

const AXIS = /^(position|rotation|scale)-([xyz])$/;
export const EVENT = /^on(click|dblclick|doubleclick|contextmenu|pointer(?:down|up|move|over|out)|poke(?:move|end)?|focus|blur|key(?:down|up))$/i;
/**
 * The props every node shares: name, position, rotation, scale (also position-x …), visible, castShadow, renderOrder, ref,
 * bake (false: left out of baked light, as a thing that moves),
 * pickable (false: the pointer passes through it), and pointer events: on:click, on:dblclick, on:contextmenu,
 * onPointerDown, onPointerUp, onPointerMove, onPointerOver, onPointerOut (see pointer.js);
 * onPoke, onPokeMove, onPokeEnd: a fingertip in a headset (see touch.js, <XRTouch>);
 * label, role, focusable, aria, and on:focus, on:blur, on:keydown, on:keyup (see a11y.js).
 */
export function node3d(kind, node, props) {
  const el = element(kind, node);
  bind(el, props.name, (v) => { node.name = v == null ? '' : String(v); if (v == null) el.removeAttribute('data-name'); else el.setAttribute('data-name', node.name); });
  for (const k of ['position', 'rotation', 'scale']) if (props[k] !== undefined) bind(el, props[k], (v) => setVec(node[k], v), k);
  for (const k of Object.keys(props)) {
    const m = AXIS.exec(k), e = !m && EVENT.exec(k), fn = e && callback(props[k]);
    if (m) bind(el, props[k], (v) => { node[m[1]]['xyz'.indexOf(m[2])] = num(v); }, k);
    else if (fn) { const type = e[1].toLowerCase().replace('double', 'dbl'); (node.on ??= {})[type] = fn; if (!/^(focus|blur|key)/.test(type)) el.__glon = true; }
  }
  // what a screen reader and the keyboard are told (a11y.js reads these when <Scene a11y={ accessible }>)
  for (const k of ['label', 'role', 'focusable', 'aria']) if (props[k] !== undefined) bind(el, props[k], (v) => { (node.a11y ??= {})[k] = v; });
  bind(el, props.pickable, (v) => { node.pickable = v !== false; });
  bind(el, props.visible, (v) => { node.visible = v !== false; }, 'visible');
  bind(el, props.castShadow, (v) => { node.layers = v ? node.layers | CASTS : node.layers & ~CASTS; });
  bind(el, props.renderOrder, (v) => { node.order = num(v); });
  if (props.bake !== undefined) bind(el, props.bake, (v) => { node.bake = v !== false; });      // bake={ false }: a thing that moves, left out of baked light (bake.js)
  const ref = props.ref;
  if (typeof ref === 'function') ref(node); else if (ref && ref._type === 'signal') ref.set(node); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = node;
  return el;
}

// ── shapes by name ─────────────────────────────────────────────────────────
/** name → (…args) → [triangles, crease]. Add your own: SHAPES.star = (points) => [myTriangles(points), 0]. */
export const SHAPES = {
  box: (w = 1, h = 1, d = 1) => [box(w, h, d), 0],
  sphere: (radius = 1, detail = 3) => [sphere(radius, detail), 60],
  icosahedron: (radius = 1, detail = 0) => [sphere(radius, detail), 0],
  octahedron: (radius = 1) => [octahedron(radius), 0],
  plane: (w = 1, h = 1) => [plane(w, h), 0],
  ground: (w = 1, d = 1) => [ground(w, d), 0],
  cylinder: (radius = 1, height = 1, segments = 24, top = radius) => [cylinder(radius, height, segments, { top }), 40],
  cone: (radius = 1, height = 1, segments = 24) => [cone(radius, height, segments), 40],
  torus: (radius = 1, tube = 0.4, segments = 32, sides = 12) => [torus(radius, tube, segments, sides), 80],
};
/** A named shape, or your own triangle list, as a Geometry with normals. → [geometry, madeHere] */
export function makeGeometry(kind, args, crease) {
  if (kind instanceof Geometry) return [kind, false];
  let tris, round = crease ?? 0;
  if (Array.isArray(kind) || ArrayBuffer.isView(kind)) tris = kind;
  else {
    const make = SHAPES[kind ?? 'box'];
    if (!make) throw new Error(`[clarity-gl] unknown geometry "${kind}": use one of ${Object.keys(SHAPES).join(', ')}, a triangle list or a Geometry`);
    const made = make(...(Array.isArray(args) ? args : args == null ? [] : [args]));
    tris = made[0]; if (crease == null) round = made[1];
  }
  return [new Geometry({ attributes: { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, round) } } }), true];
}

const MATERIAL_PROPS = ['color', 'emissive', 'emissiveIntensity', 'roughness', 'metalness', 'flatShading', 'receiveShadow', 'opacity'];

/**
 * <Mesh geometry="sphere" args={[0.5, 4]} color="#bff8ff" emissive="#19c8ff" position={[0, 1, 0]} castShadow />
 *
 * geometry: box [w, h, d] · sphere [radius, detail] · icosahedron [radius, detail] · octahedron [radius] ·
 *           plane [w, h] · ground [w, d] · cylinder [radius, height, segments, top] · cone [radius, height, segments] ·
 *           torus [radius, tube, segments, sides], a triangle list, or a Geometry
 * material: 'standard' (lit, default) · 'basic' (its own colour) · a material you made · a maker of
 *           materials, material={ toon } or material={ physical }, with params={ { steps: 3 } } for what it takes
 * uniforms: values for a material you made, from state: uniforms={ { uHeat: heat } }
 * color, emissive, emissiveIntensity, roughness, metalness, flatShading, receiveShadow, opacity: all may be state.
 */
export function Mesh(props = {}) {
  return _component(() => {
    const mesh = new Node();
    const el = node3d('mesh', mesh, props);
    let ownGeo = null, ownMat = null;
    bind(el, combine(props.geometry, props.args, props.crease), ([g, args, crease]) => {
      const [geo, mine] = makeGeometry(g, args, crease);
      if (ownGeo && ownGeo !== geo) ownGeo.dispose();
      ownGeo = mine ? geo : null; mesh.geometry = geo;
    }, 'geometry');
    const params = { side: read(props.side) ?? 'front' };
    for (const k of MATERIAL_PROPS) if (props[k] !== undefined) params[k] = untrack(() => read(props[k]));
    const kind = callback(props.material) || (read(props.material) ?? 'standard');      // a maker of materials is a function: it is kept, not called here
    // the material needs the scene's lights, so it is made when the mesh joins a scene
    el.__glonAttach = (ctx) => {
      if (mesh.material) return;
      if (typeof kind === 'object') mesh.material = kind;
      else { ownMat = (typeof kind === 'function' ? kind : kind === 'basic' ? basic : standard)(ctx.lights, params); mesh.material = ownMat; }
    };
    bind(el, props.params, (v) => { if (v) { Object.assign(params, v); ownMat?.set(v); } }, 'params');
    for (const k of MATERIAL_PROPS) if (props[k] !== undefined) bind(el, props[k], (v) => { params[k] = v; ownMat?.set({ [k]: v }); }, k);
    if (typeof kind === 'object') {
      // a material of your own: a uniform that is a signal or a getter asks for a new picture when it changes,
      // and `uniforms` sets values from state
      for (const u of Object.values(kind.uniforms)) bind(el, u, () => {}, 'a uniform');
      bind(el, props.uniforms, (v) => { for (const k in v) { const b = kind.uniforms[k]; if (b && 'value' in b) b.value = v[k]; else kind.uniforms[k] = { value: v[k] }; } });
    }
    onDispose(() => ownGeo?.dispose());
    appendChildren(el, props.children);
    return el;
  }, 'Mesh');
}

/** <Group position rotation scale> … </Group>: its children move with it. */
export function Group(props = {}) {
  return _component(() => {
    const el = node3d('group', new Node(), props);
    appendChildren(el, props.children);
    return el;
  }, 'Group');
}

/** <Primitive object={ node } />: put a Node (or a whole tree of them) you built yourself into the scene. */
export function Primitive(props = {}) {
  return _component(() => {
    const el = node3d('primitive', read(props.object) ?? new Node(), { ...props, object: undefined });
    if (isDynamic(props.object)) bind(el, props.object, (o) => {
      const next = o ?? new Node();
      if (el.__glnode === next) return;
      const joined = el.isConnected && el.__glparent;
      if (joined) detach(el);
      if (el.__glon) next.on = el.__glnode.on;
      el.__glnode = next;
      if (joined) attach(el);
    });
    appendChildren(el, props.children);
    return el;
  }, 'Primitive');
}

/**
 * A model from a glTF file, with its animations.
 *   <Model src="/models/fox.glb" animation={ gait } scale={ 0.02 } castShadow onLoad={ (model, animator) => … } />
 * src: a URL, bytes, or a model that loadGLTF() already returned. animation: the name of the clip
 * to play (changing it fades from one to the next; none: it stands still); loop, speed, fade.
 * animation may also be weights, { Walk: 0.3, Run: 0.7 }: those clips at once, kept in step unless
 * sync={ false }; changing the weights moves them, changing which clips there are fades.
 * states: a function given the animator that returns a state machine
 * (`(animator) => createStateMachine(animator, { … })`), with params={ { speed, jump } } kept up to
 * date; it then decides what plays, and `animation` is not looked at.
 * Its materials answer to the scene's lights. Position, rotation, scale and the rest: as <Group>.
 */
export function Model(props = {}) {
  return _component(() => {
    const node = new Node(), el = node3d('model', node, { ...props, castShadow: undefined });
    let ctx = null, model = null, animator = null, machine = null, asked = null, turn = 0, mixed = '';
    const play = () => {
      if (!animator || machine) return;
      const name = read(props.animation), how = { loop: read(props.loop) !== false, speed: num(read(props.speed), 1) }, fade = num(read(props.fade), 0.25);
      if (name == null || name === false || name === '') { mixed = ''; animator.stop(fade); }
      else if (typeof name === 'object') {             // weights: other clips than before fade in, the same ones only change their share
        const which = Object.keys(name).sort().join();
        animator.mix(name, { ...how, sync: read(props.sync) !== false, ...(which !== mixed ? { fade } : {}) });
        mixed = which;
      } else { mixed = ''; animator.play(name, { ...how, fade }); }
      ctx?.invalidate(el, 'animation');
    };
    const steer = () => { const p = read(props.params); if (machine && p) { machine.set(p); ctx?.invalidate(el, 'params'); } };
    const show = (m, mine) => {
      if (model) { node.remove(model.scene); if (model.__own) model.dispose(); }
      model = m; model.__own = mine; animator = createAnimator(m);
      machine = callback(props.states)?.(animator, m) || null;
      node.add(m.scene);
      steer(); play();
      callback(props.onLoad)?.(m, animator, machine);
      ctx?.invalidate(el, 'the model arrived');
    };
    const load = (src) => {
      if (!ctx || src == null || src === asked) return;
      asked = src;
      const mine = ++turn;
      if (src.scene && src.clips) { show(src, false); return; }
      loadGLTF(src, { lights: ctx.lights, castShadow: !!read(props.castShadow), receiveShadow: !!read(props.receiveShadow), renderer: ctx.renderer })
        .then((m) => { if (mine !== turn || !el.isConnected) m.dispose(); else show(m, true); })
        .catch((e) => { console.error('[clarity-gl] <Model> could not load its model:', e?.message ?? e); callback(props.onError)?.(e); });
    };
    el.__glonAttach = (c) => { ctx = c; load(read(props.src)); };
    bind(el, props.src, load);
    bind(el, combine(props.animation, props.loop, props.speed, props.fade, props.sync), play);
    bind(el, props.params, steer);
    frame((dt) => {
      if (machine) { machine.update(dt); if (animator.current || animator.fading) ctx?.invalidate(el, 'a clip is playing'); }
      else if (animator && (animator.current || animator.fading)) { animator.update(dt); ctx?.invalidate(el, 'a clip is playing'); }
    });
    onDispose(() => { turn++; if (model?.__own) model.dispose(); });
    appendChildren(el, props.children);
    return el;
  }, 'Model');
}

// ── lights: nodes with a `light` the scene reads every frame ────────────────────────
// (marked pure so a page that uses none of them does not carry them)
function makeLight(name, kind, extra) {
  const Light = (props = {}) => _component(() => {
    const node = new Node();
    node.light = { kind, color: '#ffffff', intensity: 1 };
    const el = node3d(name, node, props);
    bind(el, props.color, (v) => { if (v != null) node.light.color = v; });
    bind(el, props.intensity, (v) => { if (v != null) node.light.intensity = Number(v); });
    extra?.(el, node, props);
    return el;
  }, name);
  Object.defineProperty(Light, 'name', { value: name });
  return Light;
}
/** <AmbientLight color intensity />: the same light from everywhere. */
export const AmbientLight = /* @__PURE__ */ makeLight('AmbientLight', 'ambient');
/** <HemisphereLight color groundColor intensity />: light from the sky, and weaker from the ground. */
export const HemisphereLight = /* @__PURE__ */ makeLight('HemisphereLight', 'sky', (el, n, p) => { n.light.groundColor = '#000000'; bind(el, p.groundColor, (v) => { if (v != null) n.light.groundColor = v; }); });
/**
 * <DirectionalLight color intensity position target castShadow shadowMapSize shadowCameraSize />: a far light, like the sun.
 * Its shadow covers a square round `target`, shadowCameraSize to each side. For a world the eye walks through, give it
 * cascades={ 3 } (2 to 4) and shadowDistance={ 120 }, in a <Scene cascades={ cascaded }>: the shadow then follows the
 * camera, sharp near it and still there far away.
 */
export const DirectionalLight = /* @__PURE__ */ makeLight('DirectionalLight', 'sun', (el, n, p) => {
  if (p.position === undefined) n.position = [5, 10, 5];
  Object.assign(n.light, { target: [0, 0, 0], castShadow: false, mapSize: 1024, extent: 10, cascades: 0, distance: 100 });
  bind(el, p.target, (v) => { if (v != null) setVec(n.light.target, v); });
  bind(el, p.castShadow, (v) => { n.light.castShadow = !!v; });
  bind(el, p.shadowMapSize, (v) => { if (v != null) n.light.mapSize = Number(v); });
  bind(el, p.shadowCameraSize, (v) => { if (v != null) n.light.extent = Number(v); });
  bind(el, p.cascades, (v) => { n.light.cascades = Number(v) || 0; });
  bind(el, p.shadowDistance, (v) => { if (v != null) n.light.distance = Number(v); });
});
// what a lamp of either kind has: how far it reaches, how fast it fades, and whether it throws shadows
function lamp(el, n, p) {
  Object.assign(n.light, { distance: 0, reach: 0, decay: 2, castShadow: false, mapSize: 512 });
  bind(el, p.distance, (v) => { if (v != null) n.light.distance = n.light.reach = Number(v); });
  bind(el, p.decay, (v) => { if (v != null) n.light.decay = Number(v); });
  bind(el, p.castShadow, (v) => { n.light.castShadow = !!v; });
  bind(el, p.shadowMapSize, (v) => { if (v != null) n.light.mapSize = Number(v); });
}
/**
 * <PointLight color intensity distance decay position castShadow shadowMapSize />: a lamp. Put it inside a <Group> and
 * it travels with it. A scene has up to eight lamps (point and spot lights together). castShadow: it throws shadows all
 * round, in a <Scene shadows lamps={ lampShadows }>.
 */
export const PointLight = /* @__PURE__ */ makeLight('PointLight', 'point', lamp);
/**
 * <SpotLight color intensity position target angle penumbra distance decay castShadow shadowMapSize />: a cone of light,
 * from where it is towards `target` (a place in the world). angle: from the middle of the cone to its edge, degrees (30).
 * penumbra: how much of that is a soft edge, 0 … 1 (0.2). castShadow: in a <Scene shadows lamps={ lampShadows }>.
 */
export const SpotLight = /* @__PURE__ */ makeLight('SpotLight', 'spot', (el, n, p) => {
  Object.assign(n.light, { target: [0, 0, 0], angle: 30, penumbra: 0.2 });
  lamp(el, n, p);
  if (p.position === undefined) n.position = [0, 5, 0];
  bind(el, p.target, (v) => { if (v != null) setVec(n.light.target, v); });
  bind(el, p.angle, (v) => { if (v != null) n.light.angle = Number(v); });
  bind(el, p.penumbra, (v) => { if (v != null) n.light.penumbra = Number(v); });
});
