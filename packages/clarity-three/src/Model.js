// @clarity-js/three — <Model>: glTF / GLB models with a shared cache and animations.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { node3d, bind, read, callback, appendChildren } from './core.js';

const _cache = new Map();   // url → Promise<gltf>
let _loader = null;

/**
 * Use your own configured loader (e.g. with DRACOLoader / KTX2Loader attached).
 *   setGLTFLoader(loader)   — any object with loadAsync(url) or load(url, onLoad, onProgress, onError)
 */
export function setGLTFLoader(loader) { _loader = loader; }

/** Load (once) and cache a glTF/GLB file. Every <Model> with the same src shares it. */
export function loadGLTF(src) {
  let p = _cache.get(src);
  if (!p) {
    const loader = _loader ?? (_loader = new GLTFLoader());
    p = (loader.loadAsync
      ? loader.loadAsync(src)
      : new Promise((res, rej) => loader.load(src, res, undefined, rej)));
    p.catch(() => _cache.delete(src));
    _cache.set(src, p);
  }
  return p;
}

/** Free a cached model's GPU resources (all of them when src is omitted). */
export async function clearModelCache(src) {
  const urls = src ? [src] : [..._cache.keys()];
  for (const u of urls) {
    const p = _cache.get(u);
    _cache.delete(u);
    try {
      const gltf = await p;
      gltf.scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
          m.dispose();
        }
      });
    } catch { /* failed loads hold nothing */ }
  }
}

/**
 * <Model src="/hero.glb" position scale rotation castShadow receiveShadow
 *        animation="Run" animationSpeed={1} onLoad={({ scene, animations }) => …} onError />
 *
 * Instances are cloned with SkeletonUtils, so skinned/animated models can appear many
 * times. `animation` (clip name or index, reactive) cross-fades between clips.
 * `src` may be reactive; while a model is loading the children (e.g. a placeholder
 * <Mesh>) are shown.
 */
export function Model(props = {}) {
  return _component(() => {
    const group = new THREE.Group();
    const el = node3d('model', group, props);
    const placeholder = new THREE.Group();
    group.add(placeholder);
    let inst = null;
    let mixer = null;
    let clips = [];
    let action = null;
    let token = 0;
    let disposed = false;

    const shadows = () => {
      if (!inst) return;
      const cs = read(props.castShadow), rs = read(props.receiveShadow);
      inst.traverse((o) => {
        if (!o.isMesh) return;
        if (cs !== undefined) o.castShadow = !!cs;
        if (rs !== undefined) o.receiveShadow = !!rs;
      });
    };

    const play = (which) => {
      if (!mixer || which == null || which === false) {
        if (action) { action.fadeOut(0.2); action = null; }
        return;
      }
      const clip = typeof which === 'number' ? clips[which] : THREE.AnimationClip.findByName(clips, String(which));
      if (!clip) { console.warn(`[clarity-three] <Model> has no animation "${which}". Available: ${clips.map((c) => c.name).join(', ') || 'none'}`); return; }
      const next = mixer.clipAction(clip);
      if (next === action) return;
      next.reset().fadeIn(action ? 0.25 : 0).play();
      if (action) action.fadeOut(0.25);
      action = next;
    };

    const detachMixer = () => {
      if (!mixer) return;
      mixer.stopAllAction();
      el.__c3ctx?._removeMixer(mixer);
      el.__c3mixer = null;
      mixer = null;
      action = null;
    };

    bind(el, props.src, (src) => {
      const my = ++token;
      if (!src) return;
      loadGLTF(src).then((gltf) => {
        if (disposed || my !== token) return;
        detachMixer();
        if (inst) group.remove(inst);
        inst = SkeletonUtils.clone(gltf.scene);
        placeholder.visible = false;
        group.add(inst);
        shadows();
        clips = gltf.animations ?? [];
        if (clips.length) {
          mixer = new THREE.AnimationMixer(inst);
          el.__c3mixer = mixer;
          el.__c3ctx?._addMixer(mixer);
          mixer.timeScale = Number(read(props.animationSpeed) ?? 1);
          play(read(props.animation));
        }
        el.__c3ctx?._attached(el);
        el.__c3ctx?.invalidate();
        callback(props.onLoad)?.({ scene: inst, animations: clips, gltf });
      }).catch((e) => {
        if (disposed || my !== token) return;
        const onError = callback(props.onError);
        if (onError) onError(e);
        else console.error(`[clarity-three] could not load model ${src}:`, e?.message ?? e);
      });
    });
    bind(el, props.animation, (v) => play(v));
    bind(el, props.animationSpeed, (v) => { if (mixer && v != null) mixer.timeScale = Number(v); });
    bind(el, () => [read(props.castShadow), read(props.receiveShadow)], shadows);

    onDispose(() => { disposed = true; detachMixer(); });

    // Children are a placeholder shown until the model has loaded.
    const holder = node3d('group', placeholder, {});
    appendChildren(holder, props.children);
    el.appendChild(holder);
    return el;
  }, 'Model');
}
