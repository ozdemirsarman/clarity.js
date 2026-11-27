// @clarity-js/three — scene objects: Mesh, Group, Primitive, lights, Camera.

import * as THREE from 'three';
import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import {
  node3d, bind, combine, read, isDynamic, setVec, appendChildren, swapObject,
  makeGeometry, makeMaterial, setMaterialParam, MATERIAL_PROPS, releaseTexture,
} from './core.js';

/**
 * <Mesh geometry="box" args={[1, 1, 1]} material="standard" color="tomato" position={[0, 1, 0]} />
 *
 * geometry: box | sphere | plane | circle | cylinder | cone | capsule | torus | torusKnot |
 *           ring | icosahedron | dodecahedron | octahedron | tetrahedron, or a THREE.BufferGeometry
 * args:     constructor arguments of that geometry
 * material: standard (default) | physical | basic | lambert | phong | toon | normal | depth,
 *           or a THREE.Material
 * Material props: color, emissive, emissiveIntensity, metalness, roughness, opacity, wireframe,
 *   map (URL or texture), side, flatShading … — every one may be reactive.
 * Geometry and material created here are disposed when the component unmounts.
 */
export function Mesh(props = {}) {
  return _component(() => {
    const mesh = new THREE.Mesh();
    const el = node3d('mesh', mesh, props);

    let ownGeo = null;
    bind(el, combine(props.geometry, props.args), ([g, args]) => {
      const [geo, owned] = makeGeometry(g, args);
      if (ownGeo && ownGeo !== geo) ownGeo.dispose();
      ownGeo = owned ? geo : null;
      mesh.geometry = geo;
    });

    let ownMat = null;
    const params = new Map();          // last value of every material prop
    const texOwned = new Map();        // material key → texture URL we hold
    bind(el, props.material, (m) => {
      const [mat, owned] = makeMaterial(m);
      if (ownMat && ownMat !== mat) ownMat.dispose();
      ownMat = owned ? mat : null;
      mesh.material = mat;
      for (const [k, v] of params) setMaterialParam(mat, k, v, texOwned);
    });
    if (props.material === undefined) {
      const [mat] = makeMaterial('standard');
      ownMat = mat;
      mesh.material = mat;
    }
    for (const k of MATERIAL_PROPS) {
      if (props[k] === undefined) continue;
      bind(el, props[k], (v) => {
        params.set(k, v);
        setMaterialParam(mesh.material, k, v, texOwned);
      });
    }

    onDispose(() => {
      ownGeo?.dispose();
      ownMat?.dispose();
      for (const url of texOwned.values()) if (typeof url === 'string') releaseTexture(url);
      texOwned.clear();
    });

    appendChildren(el, props.children);
    return el;
  }, 'Mesh');
}

/** <Group position rotation scale> … </Group> — a transform node for its children. */
export function Group(props = {}) {
  return _component(() => {
    const el = node3d('group', new THREE.Group(), props);
    appendChildren(el, props.children);
    return el;
  }, 'Group');
}

/**
 * <Primitive object={myObject3D} /> — put any three.js object (a loaded model, a custom
 * mesh, an InstancedMesh, Points …) into the scene. `object` may be reactive.
 * The object is not disposed on unmount — whoever created it owns it.
 */
export function Primitive(props = {}) {
  return _component(() => {
    const first = read(props.object) ?? new THREE.Object3D();
    const el = node3d('primitive', first, { ...props, object: undefined });
    if (isDynamic(props.object)) bind(el, props.object, (o) => swapObject(el, o ?? new THREE.Object3D()));
    appendChildren(el, props.children);
    return el;
  }, 'Primitive');
}

// ─── Lights ──────────────────────────────────────────────────────────────────

function shadowProps(el, light, props) {
  bind(el, props.shadowMapSize, (v) => {
    if (!light.shadow || v == null) return;
    light.shadow.mapSize.set(Number(v), Number(v));
    light.shadow.map?.dispose();
    light.shadow.map = null;
  });
  bind(el, props.shadowBias, (v) => { if (light.shadow && v != null) light.shadow.bias = Number(v); });
  bind(el, props.shadowCameraSize, (v) => {
    const c = light.shadow?.camera;
    if (!c || v == null || !c.isOrthographicCamera) return;
    const s = Number(v);
    c.left = -s; c.right = s; c.top = s; c.bottom = -s;
    c.updateProjectionMatrix();
  });
}

function makeLight(name, Ctor, extra) {
  const Light = (props = {}) => _component(() => {
    const light = new Ctor();
    const el = node3d(name, light, props);
    bind(el, props.color, (v) => { if (v != null) light.color.set(v); });
    bind(el, props.intensity, (v) => { if (v != null) light.intensity = Number(v); });
    if (extra) extra(el, light, props);
    onDispose(() => light.dispose?.());
    return el;
  }, name);
  Object.defineProperty(Light, 'name', { value: name });
  return Light;
}

function withTarget(el, light, props) {
  el.__c3extras = [light.target];
  bind(el, props.target, (v) => { if (v != null) setVec(light.target.position, v); });
}

/** <AmbientLight color intensity /> */
export const AmbientLight = makeLight('AmbientLight', THREE.AmbientLight);

/** <HemisphereLight color groundColor intensity /> — sky/ground light. */
export const HemisphereLight = makeLight('HemisphereLight', THREE.HemisphereLight, (el, l, p) => {
  bind(el, p.groundColor, (v) => { if (v != null) l.groundColor.set(v); });
});

/** <DirectionalLight color intensity position target castShadow shadowMapSize shadowCameraSize /> */
export const DirectionalLight = makeLight('DirectionalLight', THREE.DirectionalLight, (el, l, p) => {
  if (p.position === undefined) l.position.set(5, 10, 5);
  withTarget(el, l, p);
  shadowProps(el, l, p);
});

/** <PointLight color intensity distance decay position castShadow /> */
export const PointLight = makeLight('PointLight', THREE.PointLight, (el, l, p) => {
  bind(el, p.distance, (v) => { if (v != null) l.distance = Number(v); });
  bind(el, p.decay, (v) => { if (v != null) l.decay = Number(v); });
  shadowProps(el, l, p);
});

/** <SpotLight color intensity distance angle penumbra decay position target castShadow /> */
export const SpotLight = makeLight('SpotLight', THREE.SpotLight, (el, l, p) => {
  bind(el, p.distance, (v) => { if (v != null) l.distance = Number(v); });
  bind(el, p.angle, (v) => { if (v != null) l.angle = Number(v); });
  bind(el, p.penumbra, (v) => { if (v != null) l.penumbra = Number(v); });
  bind(el, p.decay, (v) => { if (v != null) l.decay = Number(v); });
  withTarget(el, l, p);
  shadowProps(el, l, p);
});

// ─── Camera ──────────────────────────────────────────────────────────────────

/**
 * <Camera fov near far position lookAt active /> — a perspective camera in the scene
 * graph (it can sit inside a <Group> and follow it). While `active` (default true)
 * the <Scene> renders through it instead of its own camera.
 */
export function Camera(props = {}) {
  return _component(() => {
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    const el = node3d('camera', cam, props);
    bind(el, props.fov, (v) => { if (v != null) { cam.fov = Number(v); cam.updateProjectionMatrix(); } });
    bind(el, props.near, (v) => { if (v != null) { cam.near = Number(v); cam.updateProjectionMatrix(); } });
    bind(el, props.far, (v) => { if (v != null) { cam.far = Number(v); cam.updateProjectionMatrix(); } });
    let active = true;
    let ctxRef = null;
    bind(el, props.active, (v) => {
      active = v !== false;
      if (ctxRef) ctxRef.setCamera(active ? cam : null);
    });
    el.__c3onAttach = (ctx) => { ctxRef = ctx; if (ctx && active) ctx.setCamera(cam); };
    el.__c3onDetach = (ctx) => { if (ctx && ctx.camera === cam) ctx.setCamera(null); ctxRef = null; };
    return el;
  }, 'Camera');
}
