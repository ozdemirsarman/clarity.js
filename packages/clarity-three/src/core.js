// @clarity-js/three — core: the DOM ↔ scene-graph bridge, reactive prop binding,
// vectors, refs, events and resource caches.
//
// Every 3D component returns a hidden <clarity-3d> element that carries its
// three.js object. The DOM tree mirrors the scene graph: when an element is
// connected, its object is added to the object of the nearest <clarity-3d>
// ancestor; when it is disconnected, it is removed. So <list>, <when>, keyed
// reordering and nesting all work through Clarity's normal DOM reconciliation,
// with no virtual tree and no diffing of the scene.

import * as THREE from 'three';
import { effect, untrack, isReactive, _toNode } from '@ozsarman/clarityjs/runtime';

export const TAG = 'clarity-3d';

// ─── Prop reading / binding ──────────────────────────────────────────────────

/** Event props (onClick, onPointerOver …) are never treated as getters. */
const isEventKey = (k) => /^on[A-Z]/.test(k);

/** A prop is dynamic when it is a signal/computed or a getter function. */
export function isDynamic(v) {
  return isReactive(v) || typeof v === 'function';
}

/** Read a prop that may be a signal, a computed, a getter or a plain value. */
export function read(v) {
  if (isReactive(v)) return v.get();
  if (typeof v === 'function') return v();
  return v;
}

/**
 * Apply `value` to the scene through `apply(v)`: once for a plain value, and
 * again whenever a reactive value changes (the effect belongs to the current
 * component and is disposed with it). Each change requests a render.
 */
export function bind(el, value, apply) {
  if (value === undefined) return;
  if (isDynamic(value)) {
    effect(() => {
      const v = read(value);
      untrack(() => apply(v));
      invalidateEl(el);
    });
  } else {
    apply(value);
  }
}

/**
 * A callback prop. The compiler wraps an expression that reads state in a
 * computed, so onCreated={ (api) => ready = true } arrives as a computed whose
 * value is the function; unwrap it without calling it.
 */
export function callback(v) {
  if (isReactive(v)) v = v.peek();
  return typeof v === 'function' ? v : null;
}

/** Combine several props into one bindable value (dynamic if any part is). */
export function combine(...vals) {
  return vals.some(isDynamic) ? () => vals.map(read) : vals;
}

// ─── Vectors ─────────────────────────────────────────────────────────────────

const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

/** Set a Vector3 / Euler from [x,y,z], {x,y,z}, a number (all axes) or a Vector3. */
export function setVec(target, v) {
  if (v == null) return;
  if (typeof v === 'number') { target.set(v, v, v); return; }
  if (Array.isArray(v)) { target.set(num(v[0]), num(v[1]), num(v[2])); return; }
  if (typeof v === 'object') {
    target.set(
      'x' in v ? num(v.x) : target.x,
      'y' in v ? num(v.y) : target.y,
      'z' in v ? num(v.z) : target.z,
    );
  }
}

/** [x,y,z] array of a Vector3-like, rounded for readable AI/debug output. */
export function vec3(v, digits = 3) {
  const f = 10 ** digits;
  return [Math.round(v.x * f) / f, Math.round(v.y * f) / f, Math.round(v.z * f) / f];
}

// ─── The <clarity-3d> element ────────────────────────────────────────────────

const _warned = new Set();
function warnOnce(key, msg) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn(msg);
}

function nearest3d(el) {
  let p = el.parentElement;
  while (p && !p.__c3obj) p = p.parentElement;
  return p;
}

/** Called when a <clarity-3d> element is connected: add its object to the parent object. */
export function attach(el) {
  const obj = el.__c3obj;
  if (!obj || el.__c3kind === 'scene') return;
  const p = nearest3d(el);
  if (!p) {
    warnOnce('orphan', '[clarity-three] a 3D component is not inside <Scene> — it will not be rendered.');
    return;
  }
  const parentObj = p.__c3obj;
  const ctx = p.__c3ctx ?? null;
  if (obj.parent !== parentObj) parentObj.add(obj);
  for (const x of el.__c3extras ?? []) if (x.parent !== parentObj) parentObj.add(x);
  el.__c3parent = parentObj;
  el.__c3ctx = ctx;
  if (ctx) {
    ctx._attached(el);
    ctx.invalidate();
  }
  if (el.__c3onAttach) el.__c3onAttach(ctx);
}

/** Called when a <clarity-3d> element is disconnected: remove its object from the scene. */
export function detach(el) {
  const obj = el.__c3obj;
  if (!obj || el.__c3kind === 'scene') return;
  const parentObj = el.__c3parent;
  if (parentObj) {
    if (obj.parent === parentObj) parentObj.remove(obj);
    for (const x of el.__c3extras ?? []) if (x.parent === parentObj) parentObj.remove(x);
  }
  const ctx = el.__c3ctx;
  if (ctx) {
    ctx._detached(el);
    ctx.invalidate();
  }
  if (el.__c3onDetach) el.__c3onDetach(ctx);
  el.__c3parent = null;
  el.__c3ctx = null;
}

let _defined = false;
function ensureElement() {
  if (_defined) return true;
  if (typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') return false;
  if (!customElements.get(TAG)) {
    customElements.define(TAG, class Clarity3DElement extends HTMLElement {
      connectedCallback() { attach(this); }
      disconnectedCallback() { detach(this); }
    });
  }
  _defined = true;
  return true;
}

/** Request a render of the scene this element belongs to. */
export function invalidateEl(el) {
  const ctx = el && (el.__c3ctx ?? (el.__c3kind === 'scene' ? el.__c3ctx : null));
  if (ctx) ctx.invalidate();
}

/** Swap the three.js object an element carries (e.g. a reactive <Primitive object>). */
export function swapObject(el, obj) {
  if (el.__c3obj === obj) return;
  const connected = el.isConnected && el.__c3parent;
  if (connected) detach(el);
  el.__c3obj = obj;
  if (connected) attach(el);
}

/** Append children (Clarity's { default: [...] } slot, an array or a node). */
export function appendChildren(el, children) {
  const list = children == null ? []
    : Array.isArray(children) ? children
      : (typeof children === 'object' && 'default' in children && !children.nodeType) ? children.default
        : [children];
  const n = _toNode(list);
  if (n) el.appendChild(n);
}

// ─── Common Object3D props ───────────────────────────────────────────────────

const EVENT_PROPS = ['onClick', 'onDoubleClick', 'onPointerDown', 'onPointerUp', 'onPointerMove', 'onPointerOver', 'onPointerOut', 'onContextMenu'];
const AXIS_PROP = /^(position|rotation|scale)-([xyz])$/;

function assignRef(ref, value) {
  if (!ref) return;
  if (typeof ref === 'function') ref(value);
  else if (ref._type === 'signal' && typeof ref.set === 'function') ref.set(value);
  else if (typeof ref === 'object' && 'current' in ref) ref.current = value;
}

/**
 * Create the hidden element for a 3D object and bind the props every object
 * shares: name, position, rotation, scale (also position-x …), lookAt, visible,
 * castShadow, receiveShadow, renderOrder, userData, ref, pointer events, children.
 */
export function node3d(kind, obj, props = {}) {
  ensureElement();
  const el = typeof document !== 'undefined' ? document.createElement(TAG) : { setAttribute() {}, appendChild() {} };
  el.setAttribute('data-kind', kind);
  el.__c3obj = obj;
  el.__c3kind = kind;
  if (el.style) el.style.display = 'none';

  bind(el, props.name, (v) => {
    obj.name = v == null ? '' : String(v);
    if (el.setAttribute) { if (v == null) el.removeAttribute?.('data-name'); else el.setAttribute('data-name', obj.name); }
  });
  if (props.position !== undefined) bind(el, props.position, (v) => setVec(obj.position, v));
  if (props.rotation !== undefined) bind(el, props.rotation, (v) => setVec(obj.rotation, v));
  if (props.scale !== undefined) bind(el, props.scale, (v) => setVec(obj.scale, v));
  for (const k of Object.keys(props)) {
    const m = AXIS_PROP.exec(k);
    if (m) bind(el, props[k], (v) => { obj[m[1]][m[2]] = num(v); });
  }
  if (props.lookAt !== undefined) {
    bind(el, props.lookAt, (v) => {
      if (v == null) return;
      const t = Array.isArray(v) ? new THREE.Vector3(num(v[0]), num(v[1]), num(v[2])) : new THREE.Vector3(num(v.x), num(v.y), num(v.z));
      obj.lookAt(t);
    });
  }
  bind(el, props.visible, (v) => { obj.visible = v !== false; });
  bind(el, props.castShadow, (v) => { obj.castShadow = !!v; });
  bind(el, props.receiveShadow, (v) => { obj.receiveShadow = !!v; });
  bind(el, props.renderOrder, (v) => { obj.renderOrder = num(v); });
  bind(el, props.userData, (v) => { if (v && typeof v === 'object') Object.assign(obj.userData, v); });

  const handlers = {};
  let any = false;
  for (const k of EVENT_PROPS) {
    const fn = callback(props[k]);
    if (fn) { handlers[k] = fn; any = true; }
  }
  if (any) obj.userData.__c3h = handlers;

  assignRef(props.ref, obj);
  return el;
}

// ─── Geometry & material factories ───────────────────────────────────────────

export const GEOMETRIES = {
  box: THREE.BoxGeometry,
  sphere: THREE.SphereGeometry,
  plane: THREE.PlaneGeometry,
  circle: THREE.CircleGeometry,
  cylinder: THREE.CylinderGeometry,
  cone: THREE.ConeGeometry,
  capsule: THREE.CapsuleGeometry,
  torus: THREE.TorusGeometry,
  torusKnot: THREE.TorusKnotGeometry,
  ring: THREE.RingGeometry,
  icosahedron: THREE.IcosahedronGeometry,
  dodecahedron: THREE.DodecahedronGeometry,
  octahedron: THREE.OctahedronGeometry,
  tetrahedron: THREE.TetrahedronGeometry,
};

/** → [geometry, ownedByUs] */
export function makeGeometry(kind, args) {
  if (kind && kind.isBufferGeometry) return [kind, false];
  const name = kind ?? 'box';
  const C = GEOMETRIES[name];
  if (!C) throw new Error(`[clarity-three] unknown geometry "${name}" — use one of ${Object.keys(GEOMETRIES).join(', ')} or pass a THREE.BufferGeometry`);
  return [new C(...(Array.isArray(args) ? args : args == null ? [] : [args])), true];
}

export const MATERIALS = {
  standard: THREE.MeshStandardMaterial,
  physical: THREE.MeshPhysicalMaterial,
  basic: THREE.MeshBasicMaterial,
  lambert: THREE.MeshLambertMaterial,
  phong: THREE.MeshPhongMaterial,
  toon: THREE.MeshToonMaterial,
  normal: THREE.MeshNormalMaterial,
  depth: THREE.MeshDepthMaterial,
};

/** → [material, ownedByUs] */
export function makeMaterial(kind) {
  if (kind && kind.isMaterial) return [kind, false];
  const name = kind ?? 'standard';
  const C = MATERIALS[name];
  if (!C) throw new Error(`[clarity-three] unknown material "${name}" — use one of ${Object.keys(MATERIALS).join(', ')} or pass a THREE.Material`);
  return [new C(), true];
}

/** Material props a <Mesh> forwards (besides any other key the material has). */
export const MATERIAL_PROPS = [
  'color', 'emissive', 'emissiveIntensity', 'specular', 'shininess', 'metalness', 'roughness',
  'opacity', 'transparent', 'wireframe', 'flatShading', 'side', 'depthWrite', 'depthTest',
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap',
  'envMapIntensity', 'clearcoat', 'clearcoatRoughness', 'transmission', 'ior', 'thickness',
  'sheen', 'iridescence', 'toneMapped', 'fog', 'alphaTest', 'vertexColors',
];

const SIDES = { front: THREE.FrontSide, back: THREE.BackSide, double: THREE.DoubleSide };
const RECOMPILE = new Set(['flatShading', 'transparent', 'vertexColors', 'side', 'fog']);

/** Set one material parameter; texture props accept a URL (cached, ref-counted). */
export function setMaterialParam(mat, key, value, owned) {
  if (!mat) return;
  if (key.endsWith('Map') || key === 'map') {
    const prev = owned.get(key);
    let tex = value ?? null;
    if (typeof value === 'string') tex = acquireTexture(value, key === 'map' || key === 'emissiveMap');
    if (prev && prev !== value) { releaseTexture(prev); owned.delete(key); }
    if (typeof value === 'string') owned.set(key, value);
    const had = !!mat[key];
    mat[key] = tex;
    if (had !== !!tex) mat.needsUpdate = true;
    return;
  }
  if (mat[key] && mat[key].isColor) {
    if (value != null) mat[key].set(value);
    return;
  }
  if (key === 'side') {
    mat.side = typeof value === 'string' ? (SIDES[value] ?? THREE.FrontSide) : (value ?? THREE.FrontSide);
    mat.needsUpdate = true;
    return;
  }
  if (key === 'opacity') {
    mat.opacity = num(value, 1);
    if (!owned.has('__explicitTransparent')) {
      const t = mat.opacity < 1;
      if (mat.transparent !== t) { mat.transparent = t; mat.needsUpdate = true; }
    }
    return;
  }
  if (key === 'transparent') owned.set('__explicitTransparent', true);
  if (key in mat) {
    mat[key] = value;
    if (RECOMPILE.has(key)) mat.needsUpdate = true;
  }
}

// ─── Texture cache (ref-counted by URL) ──────────────────────────────────────

const _textures = new Map(); // url → { tex, refs }
let _texLoader = null;

export function acquireTexture(url, srgb = true) {
  let e = _textures.get(url);
  if (!e) {
    _texLoader ??= new THREE.TextureLoader();
    const tex = _texLoader.load(url, () => { for (const ctx of _contexts) ctx.invalidate(); });
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    e = { tex, refs: 0 };
    _textures.set(url, e);
  }
  e.refs++;
  return e.tex;
}

export function releaseTexture(url) {
  const e = _textures.get(url);
  if (!e) return;
  if (--e.refs <= 0) {
    e.tex.dispose();
    _textures.delete(url);
  }
}

/** @internal — how many textures the cache holds (tests). */
export function _textureCount() { return _textures.size; }

// ─── Live scene contexts ─────────────────────────────────────────────────────

export const _contexts = new Set();

/** Request a render of every live <Scene> (after changing three.js objects by hand). */
export function invalidate() {
  for (const ctx of _contexts) ctx.invalidate();
}
