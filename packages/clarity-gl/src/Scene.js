// @clarity-js/gl — <Scene>: a canvas, Clarity's own renderer, a camera, and the shared frame clock.
//
//   <Scene root={ world } camera={ { fov: 30, near: 4, far: 900 } } dpr={ 1.5 } effects={ makeLens } onCreated={ (api) => … } />
//
// root:     the Node to draw
// effects:  ({ renderer, scene, camera, canvas }) → { render(dt), setSize(w, h), setPixelRatio?(r), dispose?() }
//           a lens that draws the picture itself (passes, bloom, grading) instead of a plain render
// The scene draws when something asks (invalidate()) and while frame() callbacks run.

import { _component, onMount, onDispose } from '@ozsarman/clarityjs/runtime';
import { _addRenderer, clock } from '@ozsarman/clarityjs/game-loop';
import { createRenderer, Camera, Node } from './gl.js';

const read = (v) => (v && typeof v === 'object' && typeof v.get === 'function' ? v.get() : typeof v === 'function' ? v() : v);

export function Scene(props = {}) {
  return _component(() => {
    const wrap = document.createElement('div');
    wrap.className = 'clarity-scene' + (props.class ? ' ' + read(props.class) : '');
    wrap.style.position = 'relative'; wrap.style.width = '100%'; wrap.style.height = '100%'; wrap.style.overflow = 'hidden';
    const canvas = document.createElement('canvas');
    canvas.style.display = 'block'; canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.outline = 'none';
    wrap.appendChild(canvas);

    const camera = new Camera();
    const lens = read(props.camera) || {};
    camera.perspective(lens.fov ?? 50, 1, lens.near ?? 0.1, lens.far ?? 1000);
    const root = props.root || new Node();
    let renderer = null, effects = null, disposed = false, dirty = true, renders = 0, unregister = null, ro = null;

    const api = {
      canvas, el: wrap, camera, scene: root,
      get renderer() { return renderer; },
      get effects() { return effects; },
      get renders() { return renders; },
      get stats() { return renderer ? renderer.stats : null; },
      invalidate() { dirty = true; if (renderer) clock.request(); },
    };

    function resize() {
      if (!renderer) return;
      const w = wrap.clientWidth || 300, h = wrap.clientHeight || 150;
      const dpr = Math.min(globalThis.devicePixelRatio || 1, Number(read(props.dpr)) || 2);
      renderer.setSize(w * dpr, h * dpr);
      camera.perspective(camera.fov, w / h, camera.near, camera.far);
      effects?.setPixelRatio?.(dpr);
      effects?.setSize?.(w, h);
      api.invalidate();
    }

    onMount(async () => {
      try {
        renderer = createRenderer(canvas, { antialias: read(props.antialias) === true, alpha: !!read(props.alpha) });
      } catch (e) { console.error(e?.message ?? e); return; }
      if (typeof props.effects === 'function') {
        try { effects = await props.effects({ renderer, scene: root, camera, canvas }); }
        catch (e) { console.error('[clarity-gl] the lens failed, drawing without it:', e?.message ?? e); effects = null; }
        if (disposed) { effects?.dispose?.(); return; }
      }
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => resize()); ro.observe(wrap); }
      else addEventListener('resize', resize);
      resize();
      unregister = _addRenderer({
        needsFrame: () => dirty || read(props.frameloop) === 'always',
        render(dt, animating) {
          if (!renderer) return;
          const mode = read(props.frameloop) ?? 'auto';
          if (!(dirty || mode === 'always' || (mode === 'auto' && animating))) return;
          dirty = false;
          if (effects) effects.render(dt);
          else { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); }
          renderer.stats.frames++; renders++;
        },
      });
      api.invalidate();
      if (typeof props.onCreated === 'function') props.onCreated(api);
    });

    onDispose(() => {
      disposed = true;
      unregister?.(); ro?.disconnect();
      if (!ro && typeof removeEventListener === 'function') removeEventListener('resize', resize);
      effects?.dispose?.(); effects = null;
      renderer?.dispose(); renderer = null;
    });

    return wrap;
  }, 'Scene');
}
