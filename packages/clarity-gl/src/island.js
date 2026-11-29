// @clarity-js/gl — 3D islands: a still picture from the server, the scene when it comes into view.
//
//   import { Island } from '@clarity-js/gl/island'
//
//   <Island still="/stills/reef.webp" width={ 1280 } height={ 720 } label="A reef at night"
//           load={ () => import('./Reef.clarity') } />
//
// What the server sends is a picture: an <img> of the scene, the size the scene will be, with
// no 3D code in the page. When the island comes near the screen its component is fetched
// (`load` is a dynamic import: the bundler makes it a file of its own), mounted over the
// picture, and the picture goes when the scene has drawn its first frame. Nothing jumps: the
// box keeps its shape throughout. A page of text with three scenes in it opens as fast as a
// page of text with three pictures, and makes one GPU context at a time if you ask it to.
//
//   still       the picture (make it from the running scene: saveStill(scene), below)
//   width, height   the shape of the box (it fills the width it is given)
//   label       what the picture shows, for people who do not see it
//   load        () => import('./Scene.clarity') — or () => a component; the module's default
//               export is mounted, or the one named by `export`
//   props       given to the component
//   when        'visible' (default) | 'idle' | 'load' | 'click' | 'never'
//   margin      how near the screen counts as in view (default '200px')
//   away        'keep' (default) | 'unmount': when it leaves the screen the scene is taken down
//               and the picture is back (a browser allows only so many GPU contexts)
//   onLive, onError   called when the scene has drawn / when it could not be fetched or made
//
// The element says where it is: data-island="still" | "loading" | "live" | "failed".
// On a browser with no WebGL the scene never draws, and the picture stays: it is the fallback.

import { _component, onMount, onDispose, mount } from '@ozsarman/clarityjs/runtime';

const read = (v) => (v && typeof v === 'object' && typeof v.get === 'function' ? v.get() : v);

export function Island(props = {}) {
  return _component(() => {
    const width = Number(read(props.width)) || 0, height = Number(read(props.height)) || 0, still = read(props.still), label = read(props.label);
    const el = document.createElement('div');
    el.className = 'clarity-island' + (props.class ? ' ' + read(props.class) : '');
    // written as an attribute, so the server sends it too: the box has its shape before any code runs
    el.setAttribute('style', `position: relative; overflow: hidden; width: 100%;${width && height ? ` aspect-ratio: ${width} / ${height};` : ''}`);
    el.setAttribute('data-island', 'still');
    let img = null;
    if (still) {
      img = document.createElement('img');
      img.className = 'clarity-island-still';
      img.setAttribute('src', String(still)); img.setAttribute('alt', label == null ? '' : String(label));
      if (width) img.setAttribute('width', String(width));
      if (height) img.setAttribute('height', String(height));
      img.setAttribute('loading', 'lazy'); img.setAttribute('decoding', 'async');
      img.setAttribute('style', 'position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; transition: opacity 0.35s;');
      el.appendChild(img);
    }
    const host = document.createElement('div');
    host.className = 'clarity-island-scene';
    host.setAttribute('style', 'position: absolute; left: 0; top: 0; width: 100%; height: 100%;');
    el.appendChild(host);

    let state = 'still', unmount = null, watcher = null, gone = false, turn = 0, wait = 0;
    const set = (s) => { state = s; el.setAttribute('data-island', s); };
    const call = (name, arg) => { const f = props[name]; if (typeof f === 'function') { try { f(arg); } catch (e) { console.error(e); } } };

    function live() {
      if (state !== 'loading') return;
      set('live');
      if (img) { img.style.opacity = '0'; img.style.pointerEvents = 'none'; }
      call('onLive', el);
    }
    // the picture stays until the scene inside has drawn: no empty box in between
    function watch(mine) {
      if (gone || mine !== turn) return;
      const scene = host.querySelector('.clarity-scene'), api = scene && scene.__glscene;
      if (!scene && host.firstChild) { if (++wait > 2) return live(); }        // a component with no 3D scene in it: it is there as soon as it is mounted
      else if (api && api.renders > 0) return live();
      (globalThis.requestAnimationFrame || setTimeout)(() => watch(mine), 16);
    }
    async function start() {
      if (state !== 'still' || gone) return;
      set('loading');
      const mine = ++turn;
      try {
        let got = await read(props.load)();
        if (gone || mine !== turn) return;
        if (got && typeof got !== 'function') got = got[read(props.export) || 'default'] || Object.values(got).find((v) => typeof v === 'function');
        if (typeof got !== 'function') throw new Error('[clarity-gl] an island\'s load() gave no component');
        unmount = mount(got, host, read(props.props) || {});
        wait = 0; watch(mine);
      } catch (e) {
        if (gone || mine !== turn) return;
        set('failed');
        console.warn('[clarity-gl] an island could not start, its picture stays:', e && e.message ? e.message : e);
        call('onError', e);
      }
    }
    function stop() {                                    // out of view: the scene is taken down, the picture is back
      if (state === 'still') return;
      turn++;
      try { if (typeof unmount === 'function') unmount(); } catch (e) { console.error(e); }
      unmount = null; host.textContent = '';
      if (img) { img.style.opacity = '1'; img.style.pointerEvents = ''; }
      set('still');
    }

    onMount(() => {
      const when = read(props.when) || 'visible', away = read(props.away) || 'keep';
      if (when === 'never' || typeof read(props.load) !== 'function') return;
      if (when === 'load') { start(); return; }
      if (when === 'idle') { (globalThis.requestIdleCallback || ((f) => setTimeout(f, 200)))(() => start()); return; }
      if (when === 'click') {
        el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.style.cursor = 'pointer';
        const go = (e) => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; el.removeAttribute('role'); el.removeAttribute('tabindex'); el.style.cursor = ''; el.removeEventListener('click', go); el.removeEventListener('keydown', go); start(); };
        el.addEventListener('click', go); el.addEventListener('keydown', go);
        return;
      }
      if (typeof IntersectionObserver === 'undefined') { start(); return; }
      watcher = new IntersectionObserver((entries) => {
        const seen = entries[entries.length - 1].isIntersecting;
        if (seen) start(); else if (away === 'unmount') stop();
        if (seen && away !== 'unmount') { watcher?.disconnect(); watcher = null; }
      }, { rootMargin: read(props.margin) || '200px' });
      watcher.observe(el);
    });
    onDispose(() => { gone = true; watcher?.disconnect(); try { if (typeof unmount === 'function') unmount(); } catch { /* already gone */ } });
    return el;
  }, 'Island');
}

/**
 * The picture for an island, from the running scene: draws a frame, saves it as a file through
 * the browser (name: 'still.webp') and returns it as a data: address. scene: what <Scene
 * onCreated> hands you, or window.clarity.scene() in the console.
 */
export function saveStill(scene, { name = 'still.webp', type = 'image/webp', quality = 0.85, download = true } = {}) {
  const url = scene.screenshot(type, quality);
  if (download && typeof document !== 'undefined') { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
  return url;
}
