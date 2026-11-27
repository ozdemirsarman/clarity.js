// @clarity-js/three — <Scene>: canvas, renderer (WebGPU → WebGL fallback),
// camera, resize, render-on-demand through the shared frame clock, picking.

import * as THREE from 'three';
import { _component, onMount, onDispose, signal } from '@ozsarman/clarityjs/runtime';
import { _addRenderer, clock } from '@ozsarman/clarityjs/game-loop';
import { TAG, bind, read, callback, setVec, appendChildren, _contexts } from './core.js';

let _rendererFactory = null;

/**
 * Replace how <Scene> creates its renderer (tests, custom renderers).
 * factory(canvas, options) → renderer | Promise<renderer>. Pass null to restore.
 */
export function setRendererFactory(factory) { _rendererFactory = factory; }

const TONE = {
  none: THREE.NoToneMapping,
  linear: THREE.LinearToneMapping,
  aces: THREE.ACESFilmicToneMapping,
  agx: THREE.AgXToneMapping,
  neutral: THREE.NeutralToneMapping,
  cineon: THREE.CineonToneMapping,
  reinhard: THREE.ReinhardToneMapping,
};

/**
 * Create a renderer. 'auto' (default) uses WebGPU when the browser can provide
 * a GPU adapter and the classic WebGLRenderer otherwise; 'webgpu' always uses the
 * WebGPU renderer (which itself falls back to its WebGL 2 backend); 'webgl'
 * always uses WebGLRenderer. The chosen backend is reported as
 * 'webgpu' | 'webgl2' (WebGPU renderer on its WebGL backend) | 'webgl'.
 */
export async function createRenderer(canvas, { renderer = 'auto', antialias = true, alpha = false } = {}) {
  if (typeof renderer === 'function') return renderer(canvas, { antialias, alpha });
  if (renderer && typeof renderer === 'object') return renderer;
  if (_rendererFactory) return _rendererFactory(canvas, { renderer, antialias, alpha });
  // 'auto' only downloads the WebGPU renderer when the browser can hand out an
  // adapter; navigator.gpu alone exists in many browsers that then have none.
  let hasGPU = false;
  if (renderer === 'auto' && typeof navigator !== 'undefined' && navigator.gpu) {
    try { hasGPU = !!(await navigator.gpu.requestAdapter()); } catch { hasGPU = false; }
  }
  if (renderer === 'webgpu' || (renderer === 'auto' && hasGPU)) {
    try {
      const { WebGPURenderer } = await import('three/webgpu');
      const r = new WebGPURenderer({ canvas, antialias, alpha });
      await r.init();
      r.__c3backend = r.backend && r.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
      return r;
    } catch (e) {
      console.warn('[clarity-three] WebGPU renderer unavailable, falling back to WebGL:', e?.message ?? e);
    }
  }
  const r = new THREE.WebGLRenderer({ canvas, antialias, alpha, powerPreference: 'high-performance' });
  r.__c3backend = 'webgl';
  return r;
}

function applyCamera(cam, c) {
  if (!c) return;
  if (c.fov != null) cam.fov = Number(c.fov);
  if (c.near != null) cam.near = Number(c.near);
  if (c.far != null) cam.far = Number(c.far);
  if (c.zoom != null) cam.zoom = Number(c.zoom);
  if (c.position != null) setVec(cam.position, c.position);
  if (c.lookAt != null) {
    const l = c.lookAt;
    cam.lookAt(Array.isArray(l) ? new THREE.Vector3(l[0] ?? 0, l[1] ?? 0, l[2] ?? 0) : new THREE.Vector3(l.x ?? 0, l.y ?? 0, l.z ?? 0));
  }
  cam.updateProjectionMatrix();
}

const POINTER_EVENTS = ['onClick', 'onDoubleClick', 'onPointerDown', 'onPointerUp', 'onPointerMove', 'onContextMenu'];

/**
 * <Scene> — a canvas with a three.js scene. Children are 3D components.
 *
 * Props: camera { fov, near, far, position, lookAt, zoom } · background · fog { color, near, far }
 * shadows · renderer 'auto'|'webgpu'|'webgl' · frameloop 'auto'|'always'|'demand'
 * toneMapping 'aces'|'agx'|'neutral'|'none'… · dpr (max pixel ratio, default 2)
 * antialias · alpha · width · height · class · style · onCreated(api) · ref (→ api)
 * controls: 'orbit' (OrbitControls) or a function (camera, canvas) → controls
 * effects: ({ renderer, scene, camera, canvas }) → { render(dt), setSize(w, h), setPixelRatio?(r), dispose() }
 *          a post-processing pipeline (e.g. an EffectComposer with bloom) that renders instead of
 *          renderer.render; may return a promise
 */
export function Scene(props = {}) {
  return _component(() => {
    const wrap = document.createElement('div');
    wrap.className = 'clarity-scene' + (props.class ? ' ' + read(props.class) : '');
    wrap.style.position = 'relative';
    wrap.style.width = props.width != null ? String(read(props.width)) : '100%';
    wrap.style.height = props.height != null ? String(read(props.height)) : '100%';
    wrap.style.overflow = 'hidden';
    if (props.style) wrap.setAttribute('style', wrap.getAttribute('style') + ';' + read(props.style));

    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.outline = 'none';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    camera.position.set(0, 2, 6);
    camera.lookAt(0, 0, 0);

    const backend = signal(null);   // 'webgpu' | 'webgl2' | 'webgl' once created
    const frameloop = () => read(props.frameloop) ?? 'auto';
    let renderer = null;
    let disposed = false;
    let controls = null;
    let effects = null;      // post-processing pipeline: { render(dt), setSize(w, h), dispose() }
    const mixers = new Set();

    const ctx = {
      scene, canvas, el: wrap,
      get camera() { return activeCamera; },
      get renderer() { return renderer; },
      backend,
      dirty: true,
      interactive: new Set(),
      renders: 0,
      invalidate() {
        ctx.dirty = true;
        if (renderer) clock.request();
      },
      setCamera(cam) {
        activeCamera = cam || camera;
        resize();
        ctx.invalidate();
      },
      _attached(el) {
        el.__c3obj.traverse((o) => { if (o.userData.__c3h) ctx.interactive.add(o); });
        if (el.__c3mixer) mixers.add(el.__c3mixer);
      },
      _detached(el) {
        el.__c3obj.traverse((o) => ctx.interactive.delete(o));
        if (el.__c3mixer) mixers.delete(el.__c3mixer);
      },
      _addMixer(m) { mixers.add(m); },
      _removeMixer(m) { mixers.delete(m); },
    };
    let activeCamera = camera;

    const host = document.createElement(TAG);
    host.setAttribute('data-kind', 'scene');
    host.style.display = 'none';
    host.__c3obj = scene;
    host.__c3kind = 'scene';
    host.__c3ctx = ctx;

    bind(host, props.camera, (c) => applyCamera(camera, c));
    bind(host, props.background, (v) => {
      scene.background = v == null || v === false ? null : (v.isColor || v.isTexture ? v : new THREE.Color(v));
    });
    bind(host, props.fog, (f) => {
      if (!f) { scene.fog = null; return; }
      const [color, near, far] = Array.isArray(f) ? f : [f.color, f.near, f.far];
      scene.fog = new THREE.Fog(color ?? 0x000000, near ?? 1, far ?? 100);
    });

    appendChildren(host, props.children);
    wrap.appendChild(canvas);
    wrap.appendChild(host);

    // ── Size ─────────────────────────────────────────────────────────────────
    let w = 0, h = 0;
    function resize() {
      const rw = wrap.clientWidth || Number(wrap.getAttribute('data-width')) || 300;
      const rh = wrap.clientHeight || Number(wrap.getAttribute('data-height')) || 150;
      w = rw; h = rh;
      if (activeCamera.isPerspectiveCamera) {
        activeCamera.aspect = rw / rh;
        activeCamera.updateProjectionMatrix();
      }
      if (renderer) {
        const dpr = Math.min(globalThis.devicePixelRatio || 1, Number(read(props.dpr)) || 2);
        renderer.setPixelRatio?.(dpr);
        renderer.setSize?.(rw, rh, false);
        effects?.setPixelRatio?.(dpr);
        effects?.setSize?.(rw, rh);
      }
      ctx.invalidate();
    }

    // ── Picking ──────────────────────────────────────────────────────────────
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let hovered = null;

    function hitTest(e) {
      if (!ctx.interactive.size) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      scene.updateMatrixWorld();
      if (!activeCamera.parent) activeCamera.updateMatrixWorld();
      raycaster.setFromCamera(ndc, activeCamera);
      const hits = raycaster.intersectObjects(scene.children, true);
      return hits.find((hit) => {
        for (let o = hit.object; o; o = o.parent) if (o.visible === false) return false;
        return true;
      }) ?? null;
    }

    function dispatch(name, hit, e) {
      let stopped = false;
      for (let o = hit.object; o && !stopped; o = o.parent) {
        const fn = o.userData.__c3h?.[name];
        if (!fn) continue;
        fn({
          type: name, object: o, hit: hit.object, point: hit.point, distance: hit.distance,
          uv: hit.uv, face: hit.face, nativeEvent: e,
          stopPropagation() { stopped = true; },
        });
      }
    }

    function handlerOwner(hit, names) {
      for (let o = hit?.object; o; o = o.parent) {
        const hs = o.userData.__c3h;
        if (hs && names.some((n) => hs[n])) return o;
      }
      return null;
    }

    const domToProp = { click: 'onClick', dblclick: 'onDoubleClick', pointerdown: 'onPointerDown', pointerup: 'onPointerUp', pointermove: 'onPointerMove', contextmenu: 'onContextMenu' };
    const listeners = [];
    for (const [type, prop] of Object.entries(domToProp)) {
      const fn = (e) => {
        if (!ctx.interactive.size) return;
        const hit = hitTest(e);
        if (type === 'pointermove') {
          const over = handlerOwner(hit, ['onPointerOver', 'onPointerOut', ...POINTER_EVENTS]);
          if (over !== hovered) {
            if (hovered) hovered.userData.__c3h?.onPointerOut?.({ type: 'onPointerOut', object: hovered, nativeEvent: e, stopPropagation() {} });
            hovered = over;
            if (over) over.userData.__c3h?.onPointerOver?.({ type: 'onPointerOver', object: over, hit: hit.object, point: hit.point, nativeEvent: e, stopPropagation() {} });
            if (read(props.cursor) !== false) canvas.style.cursor = over && over.userData.__c3h?.onClick ? 'pointer' : '';
          }
        }
        if (hit) dispatch(prop, hit, e);
      };
      canvas.addEventListener(type, fn);
      listeners.push(() => canvas.removeEventListener(type, fn));
    }
    const leave = (e) => {
      if (hovered) hovered.userData.__c3h?.onPointerOut?.({ type: 'onPointerOut', object: hovered, nativeEvent: e, stopPropagation() {} });
      hovered = null;
      canvas.style.cursor = '';
    };
    canvas.addEventListener('pointerleave', leave);
    listeners.push(() => canvas.removeEventListener('pointerleave', leave));

    // ── Public handle (ref / onCreated) ──────────────────────────────────────
    const api = {
      scene, canvas, el: wrap,
      get camera() { return activeCamera; },
      get renderer() { return renderer; },
      get backend() { return backend.peek(); },
      get controls() { return controls; },
      get effects() { return effects; },
      get renders() { return ctx.renders; },
      invalidate: () => ctx.invalidate(),
      /** Render now and return a PNG data URL of the canvas. */
      screenshot(type = 'image/png') {
        if (effects) effects.render(0);
        else if (renderer) renderer.render(scene, activeCamera);
        return canvas.toDataURL(type);
      },
    };
    ctx.api = api;
    if (props.ref) {
      const r = props.ref;
      if (typeof r === 'function') r(api);
      else if (r._type === 'signal') r.set(api);
      else if ('current' in r) r.current = api;
    }

    _contexts.add(ctx);

    // ── Renderer (created once the canvas is in the document) ────────────────
    let unregister = null;
    let ro = null;
    onMount(() => {
      createRenderer(canvas, {
        renderer: read(props.renderer) ?? 'auto',
        antialias: read(props.antialias) !== false,
        alpha: !!read(props.alpha),
      }).then(async (r) => {
        if (disposed) { r?.dispose?.(); return; }
        renderer = r;
        backend.set(r.__c3backend ?? 'custom');
        bind(host, props.shadows, (v) => {
          if (!renderer.shadowMap) return;
          renderer.shadowMap.enabled = !!v;
          renderer.shadowMap.type = v === 'basic' ? THREE.BasicShadowMap : v === 'vsm' ? THREE.VSMShadowMap : THREE.PCFShadowMap;
        });
        bind(host, props.toneMapping ?? 'aces', (v) => {
          if ('toneMapping' in renderer) renderer.toneMapping = TONE[v] ?? (typeof v === 'number' ? v : THREE.ACESFilmicToneMapping);
        });
        if (props.controls) {
          try {
            if (callback(props.controls)) controls = callback(props.controls)(activeCamera, canvas);
            else if (read(props.controls) === 'orbit') {
              const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
              if (disposed) return;
              controls = new OrbitControls(activeCamera, canvas);
              controls.enableDamping = true;
              controls.addEventListener?.('change', () => ctx.invalidate());
            }
          } catch (e) { console.warn('[clarity-three] controls failed:', e?.message ?? e); }
        }
        const makeEffects = callback(props.effects);
        if (makeEffects) {
          try {
            effects = await makeEffects({ renderer, scene, camera: activeCamera, canvas });
            if (disposed) { effects?.dispose?.(); return; }
          } catch (e) { console.warn('[clarity-three] effects failed, rendering without them:', e?.message ?? e); effects = null; }
        }
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver(() => resize());
          ro.observe(wrap);
        } else if (typeof window !== 'undefined') {
          window.addEventListener('resize', resize);
        }
        resize();
        unregister = _addRenderer({
          needsFrame: () => ctx.dirty || frameloop() === 'always' || (mixers.size > 0 && !clock.paused) || !!(controls && controls.__c3moving),
          render(dt, animating) {
            if (!renderer) return;
            for (const m of mixers) m.update(dt);
            if (controls && controls.update) {
              const changed = controls.update(dt);
              controls.__c3moving = !!changed;
            }
            const mode = frameloop();
            const go = ctx.dirty || mode === 'always' || (mode === 'auto' && (animating || mixers.size > 0)) || controls?.__c3moving;
            if (!go) return;
            ctx.dirty = false;
            if (effects) effects.render(dt);
            else renderer.render(scene, activeCamera);
            ctx.renders++;
          },
        });
        ctx.invalidate();
        callback(props.onCreated)?.(api);
      }).catch((e) => console.error('[clarity-three] could not create a renderer:', e));
    });

    onDispose(() => {
      disposed = true;
      _contexts.delete(ctx);
      unregister?.();
      ro?.disconnect();
      if (!ro && typeof window !== 'undefined') window.removeEventListener('resize', resize);
      for (const off of listeners) off();
      controls?.dispose?.();
      effects?.dispose?.();
      effects = null;
      renderer?.dispose?.();
      renderer = null;
    });

    return wrap;
  }, 'Scene');
}
