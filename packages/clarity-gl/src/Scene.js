// @clarity-js/gl — <Scene>: a canvas, Clarity's own renderer, a camera, lights, and the shared frame clock.
//
//   <Scene camera={ { fov: 48, position: [0, 14, 12], lookAt: [0, 0, 0] } } background="#060913" shadows antialias>
//     <HemisphereLight color="#7d92ff" groundColor="#0b0b18" intensity={ 0.55 } />
//     <DirectionalLight position={ [7, 16, 9] } intensity={ 1.7 } castShadow />
//     <Mesh geometry="sphere" args={ [0.5, 4] } color="#bff8ff" position={ [x, 0.55, z] } castShadow />
//   </Scene>
//
//   <Scene root={ world } camera={ { fov: 30, near: 4, far: 900 } } effects={ makeLens } onCreated={ (api) => … } />
//
// children: 3D components (see components.js), bound to state
// root:     a Node you built yourself (children are added to it)
// camera:   { fov, near, far, position, lookAt }; may be state
// background, fog { color, near, far, density }, shadows, antialias, dpr, frameloop 'auto' | 'always' | 'demand'
// cascades: cascades={ cascaded }: a sun with cascades={ 3 } throws shadows near and far (cascade.js)
// lamps:    lamps={ lampShadows }: point and spot lights with castShadow throw shadows (lamps.js)
// manyLamps: manyLamps={ manyLamps }: more than eight point and spot lights, sorted into cells of the picture (many.js)
// lights:   a set you made yourself with createLights(), when your own materials need it before the scene exists
// effects:  ({ renderer, scene, camera, canvas, lights, quality }) → { render(dt), setSize(w, h), setPixelRatio?(r), dispose?() }
//           a lens that draws the picture itself (passes, bloom, grading) instead of a plain render
// quality:  a dial from createQuality(): resolution, shadows, their map and the lens follow its level
// upscale:  upscale={ upscaler() }: the scene is drawn small and shown large and sharp (see upscale.js)
// events:   events={ pointerEvents }: meshes hear the pointer (on:click, onPointerOver …; see pointer.js)
// backend:  backend={ webgpu }: draw with WebGPU where the browser has it, with WebGL2 where it has not
// depth:    "reversed" (1.11): the depth of the picture runs from 1 near to 0 far and is kept as 32-bit floats, so
//           far things stop fighting (a far plane at Infinity is fine). The picture is drawn into a target (the
//           lens's, or one of its own that is then shown as it is); WebGL2 needs EXT_clip_control, and without it
//           the depth is the ordinary one. api.reversedDepth says which it got.
// cursor:   false: leave the cursor alone (default: a hand over anything that takes a click)
// name:     name="main": how tools tell the scenes of a page apart (devtools, `clarity gpu-check --scene main`)
// The scene draws when something asks (invalidate(), a prop that changed) and while frame() callbacks run.
// onCreated gets { canvas, camera, scene, lights, renderer, invalidate(), render(), screenshot() }, and with events: pick(clientX, clientY).

import { _component, onMount, onDispose, effect, untrack } from '@ozsarman/clarityjs/runtime';
import { _addRenderer, clock } from '@ozsarman/clarityjs/game-loop';
import { createRenderer, Camera, Node, Geometry, material } from './gl.js';
import { createLights, rgb, POINT_LIGHTS } from './lit.js';
import { element, appendChildren, bind, read, callback, CASTS } from './components.js';

let preferred = null;
const SHOW_V = 'in vec2 position; out vec2 vUv; void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }';
const SHOW_F = 'in vec2 vUv; out vec4 o; uniform sampler2D tMap; void main() { o = texture(tMap, vUv); }';
// `clarity gpu-check` puts this on the page before its scripts run: the backend to draw with, and where scenes say they exist. Nowhere else is it there.
const probe = globalThis.__clarityCheck;
/**
 * The backend scenes use when they are not given one: defaultBackend(webgpu) once, and every
 * <Scene> draws with WebGPU where the browser has it. A scene's own backend={ … } still wins;
 * backend={ false } keeps that scene on WebGL2.
 */
export function defaultBackend(backend) { preferred = typeof backend === 'function' ? backend : null; }
/**
 * <Scene backend={ webgpu }>: the scene is drawn with WebGPU where the browser has it and with
 * WebGL2 where it has not. The WebGPU renderer and the shader translator arrive as their own
 * piece of code, fetched only by browsers that have WebGPU.
 */
export const webgpu = (canvas, options) => (globalThis.navigator && globalThis.navigator.gpu ? import('./webgpu.js').then((m) => m.webgpu(canvas, options)) : null);

// This module, asked for by its own address. On a dev server it answers with everything the package exports; in a build, with what the
// page uses and no more. It is how a tool reaches a piece the page never named (the WebGPU backend for `clarity gpu-check`, the
// inspection the devtools use) without that piece being in every build.
const self = () => import(/* @vite-ignore */ /* webpackIgnore: true */ import.meta.url).catch(() => null);

const inner = new WeakMap();                              // scene (what onCreated was given) → what its tools work with
/**
 * The tools the devtools' 3D tab works with, for a scene of your own: the effects and lights it really draws with, each switched
 * off for a while without touching what the page set, a moment held still, and the cost of a part measured.
 * `const tools = await inspectScene(scene)` with what onCreated was given. See inspect.js for what they are.
 * They are a file of their own, fetched when first asked for. A build has them only when the page names inspectScene.
 */
export const inspectScene = (scene) => {
  const own = inner.get(scene);
  return own ? (own.tools ||= import('./inspect.js').then((m) => (own.live = m.inspect(own.parts)))) : Promise.resolve(null);
};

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
    const lights = read(props.lights) || createLights(), q = read(props.quality);
    let renderer = null, effects = null, disposed = false, dirty = true, renders = 0, unregister = null, ro = null;
    let background = [0, 0, 0], shadows = false, unlisten = null, upscaling = false, a11y = null, toSay = null, warned = false;
    const lightNodes = new Set();
    // why a picture is drawn: who asked for the next one since the last (who, what, how often), and who asked for the one just drawn
    let asked = [], told = [], watchers = null, vr = null;
    const waiting = [];                                 // what waits for the headset's side of the scene (it exists once the renderer does)
    const note = (who = 'invalidate()', what) => {
      let i = 0;
      while (i < asked.length && (asked[i] !== who || asked[i + 1] !== what)) i += 3;
      if (i < 36) { asked[i] = who; asked[i + 1] = what; asked[i + 2] = (asked[i + 2] || 0) + 1; }
    };
    // who waits for time to move (see ctx.later): given their picture when the clock runs again, or is stepped by hand
    let held = null;
    const release = () => { if (held) { const h = held; held = null; api.invalidate(h[0], h[1]); } };
    const say = (who, what) => (who && who.__glkind ? who.__glkind + (who.__glnode && who.__glnode.name ? ' "' + who.__glnode.name + '"' : '') : String(who)) + (what ? ': ' + what : '');

    const api = {
      canvas, el: wrap, camera, scene: root, lights,
      /** What <Scene name="…"> was given: how tools tell the scenes of a page apart. */
      get name() { return read(props.name) ?? ''; },
      /** The dial given with quality={ … }, when there is one. */
      quality: q,
      get renderer() { return renderer; },
      /** 'webgl2' or 'webgpu', once the scene has started. */
      get backend() { return renderer ? renderer.backend : null; },
      get effects() { return effects; },
      get renders() { return renders; },
      get stats() { return renderer ? renderer.stats : null; },
      /** Ask for a picture. Say who asks, in a word or two, and tools can tell why a frame was drawn: invalidate('the tide turned'). */
      invalidate(who, what) { dirty = true; note(who, what); if (renderer) clock.request(); },
      /** Draw a picture now, whatever the frame loop thinks. */
      render() { if (renderer) { note('render()'); draw(0); } },
      /** What asked for the picture drawn last, in words: ['frame() callbacks are running', 'mesh "ship": position ×3']. */
      get why() { const out = []; for (let i = 0; i < told.length; i += 3) out.push(say(told[i], told[i + 1]) + (told[i + 2] > 1 ? ' ×' + told[i + 2] : '')); return out; },
      /** Call `fn({ frame, time, dt, why, calls, triangles, culled })` after every picture. Returns a function that stops it. */
      watch(fn) { (watchers ??= new Set()).add(fn); return () => watchers.delete(fn); },
      /** A picture of the scene as a data URL: a frame is drawn now and read back before the browser lets go of it. */
      screenshot(type = 'image/png', quality) { api.render(); return renderer ? canvas.toDataURL(type, quality) : ''; },
      /**
       * For tools (the devtools): what this scene draws with, to switch off for a while, to hold still and to time.
       * Resolves to them; the code arrives when this is first called, and nothing is set up before. On a dev server they are
       * always there. A build has them only when the page names inspectScene, and resolves to null when it does not.
       */
      inspect: () => self().then((m) => (m && m.inspectScene ? m.inspectScene(api) : null)),
      /** Have a screen reader say something (with <Scene a11y={ accessible }>). urgent: it interrupts. */
      announce(text, urgent) { if (a11y) a11y.announce(text, urgent); else toSay = [text, urgent]; },
      get a11y() { return a11y; },
    };
    wrap.__glscene = api;                               // tools find a scene from its element (devtools, hot shaders, tests)
    inner.set(api, { parts: { api, clock, lightNodes, lights, lamps: POINT_LIGHTS }, tools: null, live: null });
    const checked = { clock, pinned: read(props.backend) === false, without: false };      // what a check is told about this scene
    probe?.scene?.(api, checked);
    const before = new Set();
    const ctx = {
      lights, camera, canvas, invalidate: api.invalidate,
      /** Call `fn(dt, renderer)` before each picture is drawn (work that is done on the GPU: particles). Returns a function that stops it. */
      beforeRender(fn) { before.add(fn); return () => before.delete(fn); },
      /**
       * Ask for a picture because time passes (particles that are alive). While the clock is held every such picture
       * would be the same as the last: the asker waits, and is given one when time moves again.
       */
      later(who, what) { if (clock.paused) held = [who, what]; else api.invalidate(who, what); },
      /** With <Scene xr={ immersive }>: call `fn(xr)` once the scene can go into a headset. */
      xr(fn) { if (vr) fn(vr); else if (props.xr) waiting.push(fn); },
      _attached(el) {
        if (el.__glon && !props.events && !props.xr) console.warn('[clarity-gl] on:click on a mesh needs <Scene events={ pointerEvents }>');
        if (el.__glnode.a11y && el.__glkind !== 'text' && !props.a11y && !wrap.__glwarned) { wrap.__glwarned = true; console.warn('[clarity-gl] a label on a mesh needs <Scene a11y={ accessible }>'); }
        walk(el.__glnode, (n) => { if (n.light) lightNodes.add(n); });
      },
      _detached(el) { walk(el.__glnode, (n) => lightNodes.delete(n)); },
    };
    const walk = (n, fn) => { fn(n); for (const c of n.children) walk(c, fn); };

    // the scene's own element: 3D children hang under it
    const host = element('scene', root);
    host.__glctx = ctx;
    const eye = [0, 2, 6], aim = [0, 0, 0];
    camera.place(eye, aim);
    bind(host, props.camera, (c) => {
      if (!c) return;
      if (c.fov != null || c.near != null || c.far != null) camera.perspective(c.fov ?? camera.fov, camera.aspect, c.near ?? camera.near, c.far ?? camera.far);
      if (c.position) { eye[0] = c.position[0]; eye[1] = c.position[1]; eye[2] = c.position[2]; }
      if (c.lookAt) { aim[0] = c.lookAt[0]; aim[1] = c.lookAt[1]; aim[2] = c.lookAt[2]; }
      if (c.position || c.lookAt) camera.place(eye, aim);
    });
    bind(host, props.background, (v) => { background = v == null || v === false ? [0, 0, 0] : rgb(v); });
    bind(host, props.fog, (f) => { if (!f) lights.fog(null); else lights.fog(f.color ?? '#000000', { near: f.near ?? 0, far: f.far ?? 0, density: f.density ?? 0 }); });
    bind(host, props.shadows, (v) => { shadows = !!v; });
    bind(host, props.label, (v) => { if (v == null || v === '') { canvas.removeAttribute('aria-label'); canvas.removeAttribute('role'); } else { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', String(v)); } });
    let said;
    bind(host, props.announce, (v) => { if (v !== said) { said = v; if (v != null && v !== '') api.announce(v); } });
    if (q) bind(host, q.level, () => resize());
    appendChildren(host, props.children);
    wrap.appendChild(host);

    // lights are nodes in the scene: read where they are and what they shine, every frame
    const at = [0, 0, 0], casting = [];
    let warnedLamps = false, warnedMany = false;
    function light() {
      root.updateWorld(null);
      let sky = null, ambient = null, sun = null, lamp = 0, lamps = 0;
      casting.length = 0; let mapSize = 0;
      for (const n of lightNodes) {
        const l = n.light;
        if (!n.visible || l.off) continue;                 // `off` is a tool's switch (the devtools): what the page set is kept for when it is let go
        if (l.kind === 'sky') sky = l;
        else if (l.kind === 'ambient') ambient = l;
        else if (l.kind === 'sun') sun = n;
        else if ((l.kind === 'point' || l.kind === 'spot') && lamps++ < POINT_LIGHTS) {
          at[0] = n.world[12]; at[1] = n.world[13]; at[2] = n.world[14];
          if (l.kind === 'spot') lights.spot(lamp, at, l.target, l.color, l.intensity, l); else lights.point(lamp, at, l.color, l.intensity, l.distance, l.decay);
          if (l.castShadow && l.intensity > 0) { casting.push(lamp); mapSize = Math.max(mapSize, l.mapSize); }
          lamp++;
        }
      }
      // with manyLamps every lamp but those that cast goes into cells of the picture (many.js): more than eight are drawn
      const many = callback(props.manyLamps);
      if (many) [lamp, mapSize] = many(lights)._take(lightNodes, lights, camera, casting);
      else { lights._many?.clear(); if (lamps > POINT_LIGHTS && !warnedMany) { warnedMany = true; console.warn('[clarity-gl] over 8 lamps: use manyLamps'); } }
      for (; lamp < POINT_LIGHTS; lamp++) lights.point(lamp, at, '#000000', 0);
      if (sky) lights.sky(sky.color, sky.groundColor, sky.intensity); else lights.sky('#000000', '#000000', 0);
      if (ambient) lights.ambient(ambient.color, ambient.intensity); else lights.ambient('#000000', 0);
      if (sun) lights.sun([sun.world[12], sun.world[13], sun.world[14]], sun.light.color, sun.light.intensity, sun.light.target); else lights.sun([0, 1, 0], '#000000', 0);
      if (sun && sun.light.castShadow && shadows && (!q || q.get('shadows'))) {
        const size = q ? Math.min(sun.light.mapSize, q.get('shadowMapSize')) : sun.light.mapSize, far = sun.light.cascades > 1 && callback(props.cascades);
        if (sun.light.cascades > 1 && !far && !warned) { warned = true; console.warn('[clarity-gl] a light with cascades needs <Scene cascades={ cascaded }> (import { cascaded } from \'@clarity-js/gl\'): the sun has one shadow map without it.'); }
        if (far) far(lights, renderer, root, { cascades: sun.light.cascades, camera, distance: sun.light.distance, size, layers: CASTS });
        else lights.castShadows(renderer, root, { size, extent: sun.light.extent, layers: CASTS });
      } else lights.noShadows(renderer);
      // lamps that cast: their shadows come with lamps={ lampShadows }
      const cast = casting.length && shadows && (!q || q.get('shadows')) ? callback(props.lamps) : null;
      if (casting.length && shadows && !callback(props.lamps) && !warnedLamps) { warnedLamps = true; console.warn('[clarity-gl] a lamp with castShadow needs <Scene lamps={ lampShadows }>'); }
      if (cast) cast(lights, renderer, root, { which: casting, size: q ? Math.min(mapSize, q.get('shadowMapSize')) : mapSize, layers: CASTS });
      else lights._lampless(renderer);
    }
    api.light = light;
    let back = null, show = null;                         // reversed depth with no lens: the target it is drawn into, and what shows it
    const through = () => (effects && (upscaling || !q || q.get('effects')) ? effects : null);       // the lens, unless the dial has switched it off (an upscaler reads the dial itself)
    function draw(dt) {
      const s = renderer.stats, c0 = s.calls, t0 = s.triangles, k0 = s.culled, t = told;
      told = asked; asked = t; asked.length = 0;          // what asked for this picture; what is asked from here on is for the next
      light(); q?.tick();
      for (const fn of before) fn(dt, renderer);
      if (vr && vr.session) { vr._draw(() => renderer.render(root, camera), upscaling ? null : through(), dt); lights.toScreen(!through()); }      // in a headset: once for each eye, straight into its picture, or through the lens
      else if (through()) effects.render(dt);
      else if (api.reversedDepth) {                      // reversed depth with no lens: drawn into a target whose depth is, then shown as it is
        const w = renderer.width, h = renderer.height;
        if (!back || back.width !== w || back.height !== h) { back?.dispose(); back = renderer.target(w, h, { format: 'rgba8', depth: true, reversed: true, samples: read(props.antialias) ? 4 : 0 }); }
        renderer.setTarget(back); renderer.clear(background[0], background[1], background[2], 1); renderer.render(root, camera);
        show ??= [new Geometry({ attributes: { position: { data: new Float32Array([-1, -1, 3, -1, -1, 3]), size: 2 } } }), material({ vertex: SHOW_V, fragment: SHOW_F, uniforms: { tMap: { value: null } }, depthTest: false, depthWrite: false, cull: 'none' })];
        show[1].uniforms.tMap.value = back.texture; renderer.setTarget(null); renderer.draw(show[0], show[1]);
      }
      else { renderer.setTarget(null); renderer.clear(background[0], background[1], background[2], 1); renderer.render(root, camera); }
      renderer.flush();
      s.frames++; renders++;
      if (watchers) { const info = { frame: renders, time: performance.now(), dt, why: api.why, calls: s.calls - c0, triangles: s.triangles - t0, culled: s.culled - k0 }; for (const fn of watchers) fn(info); }
      a11y?.place();
    }

    function resize() {
      if (!renderer) return;
      const w = wrap.clientWidth || 300, h = wrap.clientHeight || 150;
      const dpr = Math.min(globalThis.devicePixelRatio || 1, Number(read(props.dpr)) || 2) * (q && !upscaling ? q.get('scale') : 1);     // with an upscaler the canvas stays whole and the scene is drawn small into it
      lights.toScreen(!through());
      renderer.setSize(w * dpr, h * dpr);
      camera.perspective(camera.fov, w / h, camera.near, camera.far);
      effects?.setPixelRatio?.(dpr);
      effects?.setSize?.(w, h);
      api.invalidate('resize');
    }

    onMount(async () => {
      const want = probe && probe.backend;                // a check asks for one backend, whatever the page prefers (a scene with backend={ false } stays where it is)
      const options = { antialias: !!read(props.antialias), alpha: !!read(props.alpha) };
      let second = want === 'webgl2' || read(props.backend) === false ? null : props.xr ? (globalThis.XRGPUBinding && callback(props.backend)) || null : callback(props.backend) || preferred;      // a headset takes its pictures from WebGL; from WebGPU only where the browser has that door and the scene itself asks
      if (!second && want === 'webgpu' && !checked.pinned && !props.xr) {
        // The check asks for WebGPU on a page that never did. Nothing here names the backend, so a build of such a page carries none of it;
        // on a dev server the package is there whole, and this module can ask itself for what it exports.
        second = (await self())?.webgpu || null;
        if (disposed) return;
        if (!second) checked.without = true;
      }
      if (second) {                                      // another way to the GPU (WebGPU), where the browser has it
        try { renderer = (await second(canvas, props.xr ? { ...options, xr: true } : options)) || null; }
        catch (e) { console.warn('[clarity-gl] the backend could not start, drawing with WebGL2:', e?.message ?? e); renderer = null; }
        if (disposed) { renderer?.dispose(); renderer = null; return; }
      }
      if (!renderer) {
        try { renderer = createRenderer(canvas, options); }
        catch (e) { console.error(e?.message ?? e); return; }
      }
      renderer.onRestore(() => api.invalidate('the context came back'));        // the context was lost and has come back: draw again
      lights.noShadows(renderer);
      const reversed = read(props.depth) === 'reversed' && !!renderer.reversedDepth;
      api.reversedDepth = reversed;
      const lens = callback(props.effects), bigger = callback(props.upscale), makeLens = lens || bigger;
      if (lens && bigger) console.warn('[clarity-gl] <Scene> was given both effects and upscale: the lens is used, the upscaler is not');
      if (makeLens) {
        try { effects = await makeLens({ renderer, scene: root, camera, canvas, lights, quality: q, invalidate: api.invalidate, background: () => background, reversed }); upscaling = !!effects && !lens; }
        catch (e) { console.error('[clarity-gl] the lens failed, drawing without it:', e?.message ?? e); effects = null; }
        if (disposed) { effects?.dispose?.(); return; }
      }
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => resize()); ro.observe(wrap); }
      else addEventListener('resize', resize);
      resize();
      unregister = _addRenderer({
        needsFrame: () => dirty || !!(vr && vr.session) || read(props.frameloop) === 'always',      // a headset is given a picture on every beat of its own
        render(dt, animating) {
          if (!renderer) return;
          const mode = read(props.frameloop) ?? 'auto';
          if (dt > 0) release();
          if (!(dirty || mode === 'always' || (mode === 'auto' && animating))) return;
          if (mode === 'always') note('frameloop="always"'); else if (mode === 'auto' && animating) note('frame() callbacks are running');
          dirty = false;
          draw(dt);
        },
      });
      const reach = callback(props.a11y);
      if (reach) { a11y = reach({ canvas, el: wrap, camera, scene: root }); if (toSay) { a11y.announce(...toSay); toSay = null; } }
      const events = callback(props.events);
      if (events) { const p = events({ canvas, camera, scene: root, cursor: () => read(props.cursor) !== false }); unlisten = p.stop; api.pick = p.pick; }
      const headset = callback(props.xr);
      if (headset) { vr = api.xr = headset({ api, canvas, camera, scene: root, renderer, lights, resize, background: () => background }); for (const fn of waiting.splice(0)) fn(vr); }
      api.invalidate('the scene started');
      callback(props.onCreated)?.(api);
    });

    effect(() => { if (!clock.paused) untrack(release); });      // the clock runs again: whoever waited for time gets a picture
    onDispose(() => {
      disposed = true;
      const own = inner.get(api);                          // a tool was looking in: what it switched and held is let go, while the lens and the lights are still here
      if (own.live) own.live.dispose(); else own.tools?.then((t) => t.dispose());
      vr?.dispose(); vr = null;
      unregister?.(); ro?.disconnect(); unlisten?.(); a11y?.stop(); a11y = null;
      if (!ro && typeof removeEventListener === 'function') removeEventListener('resize', resize);
      effects?.dispose?.(); effects = null; back?.dispose(); back = null;
      lights.dispose();
      renderer?.dispose(); renderer = null;
    });

    return wrap;
  }, 'Scene');
}
