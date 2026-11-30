/**
 * Clarity.js — gpu-check: the part that runs in the page
 *
 * `clarity gpu-check` puts this function into the developer's page before any of the page's own
 * scripts run (it is sent as text; no application ever bundles it). It leaves one object on the
 * page, `globalThis.__clarityCheck`, which is the whole agreement between the check and the
 * packages:
 *
 *   backend                'webgl2' or 'webgpu': what <Scene> is to draw with, whatever the page prefers
 *   seed                   the seed of this run
 *   scene(api, more)       every <Scene> says that it exists, and hands over the shared clock
 *   shader(info)           the WebGPU renderer says what the GPU refused later (a shader, a pipeline)
 *   pending(promise)       … and what it is still waiting to hear, so that the check waits too
 *   hook(hook)             the page's own gpuCheckHook(): ready, setup, replays
 *   prepare(options)       called by the command: wait until the page is ready, pick the scene, look for refused shaders
 *   shoot()                … then: step to the frame and read the picture of it
 *
 * The shared clock is born paused when this object is there (game-loop.js), so no frame of the
 * screen moves the game before the check steps it.
 */

/* eslint-disable no-undef */
export function driver(config) {
  const scenes = [], shaders = [], waiting = new Set(), said = [], heard = [];
  let hook = null, clock = null, resumed = 0, flying = 0;
  const flights = new Map();
  const note = (text) => { if (said.length < 20 && !said.includes(text)) said.push(text); };

  // ── what Clarity says while the page runs: a scene that cannot be drawn says so in the console, with the shader that stopped it ──
  for (const kind of ['error', 'warn']) {
    const was = console[kind];
    console[kind] = function (...a) {
      for (const x of a) if (x && x.shader) shaders.push(x.shader);
      const text = a.map((x) => (typeof x === 'string' ? x : (x && x.message) || '')).join(' ').trim();
      if (/clarity/i.test(text) && heard.length < 30 && !heard.includes(text)) heard.push(text.slice(0, 500));
      return was.apply(this, a);
    };
  }

  // ── chance that repeats: Math.random() from the seed ──
  if (config.seed) {
    let a = (Number(config.seed) >>> 0) || 1;
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ── what is still on its way: requests, their bodies, pictures being decoded ──
  const fly = (what, promise) => {
    const id = ++flying; flights.set(id, String(what).slice(0, 120));
    const land = () => flights.delete(id);
    promise.then(land, land);
    return promise;
  };
  try {
    const get = globalThis.fetch;
    if (get) globalThis.fetch = function (...a) { return fly(a[0] && a[0].url ? a[0].url : a[0], get.apply(this, a)); };
    for (const body of ['arrayBuffer', 'blob', 'json', 'text']) { const read = Response.prototype[body]; Response.prototype[body] = function () { return fly(this.url || body, read.call(this)); }; }
    const decode = globalThis.createImageBitmap;
    if (decode) globalThis.createImageBitmap = function (...a) { return fly('a picture being decoded', decode.apply(this, a)); };
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { if (v) fly(v, new Promise((done) => { this.addEventListener('load', done, { once: true }); this.addEventListener('error', done, { once: true }); })); src.set.call(this, v); } });
    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (...a) { fly('a request', new Promise((done) => this.addEventListener('loadend', done, { once: true }))); return send.apply(this, a); };
  } catch (e) { note('loads could not be watched: ' + e.message); }

  const label = (s) => {
    const el = s.api.el, name = s.api.name;
    if (name) return `"${name}"`;
    const at = el.id ? '#' + el.id : el.parentElement && el.parentElement.id ? '#' + el.parentElement.id + ' ›' : '';
    return `an unnamed scene${at ? ' at ' + at : ''} (${el.clientWidth}×${el.clientHeight})`;
  };
  const live = () => scenes.filter((s) => s.api.el.isConnected);
  const frame = () => new Promise((done) => { let once = false; const go = () => { if (!once) { once = true; done(); } }; requestAnimationFrame(go); setTimeout(go, 100); });
  const base64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  // the picture on the screen as bytes, top row first. Asked for in the turn the picture was drawn in; with WebGPU the
  // bytes are copied on the GPU itself and arrive a moment later (a promise), so that no compositor stands in between
  const read = (renderer) => {
    if (renderer._grab) return renderer._grab();
    if (renderer.pixels) { const p = renderer.pixels(); return { width: p.width, height: p.height, data: p.data }; }
    const gl = renderer.gl, w = renderer.width, h = renderer.height, raw = new Uint8Array(w * h * 4), data = new Uint8Array(w * h * 4);
    renderer.setTarget(null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    for (let y = 0; y < h; y++) data.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    return { width: w, height: h, data };
  };

  // ── what this browser can do, apart from what the page did with it ──
  async function abilities() {
    const out = { webgl2: { available: false, renderer: '' }, webgpu: { available: false, adapter: '', why: '' } };
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (gl) { out.webgl2.available = true; const x = gl.getExtension('WEBGL_debug_renderer_info'); out.webgl2.renderer = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    } catch { /* none */ }
    if (!globalThis.isSecureContext) out.webgpu.why = 'this address is not a secure one (WebGPU needs https or localhost)';
    else if (!navigator.gpu) out.webgpu.why = 'this browser has no WebGPU (navigator.gpu is not there)';
    else {
      try {
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) out.webgpu.why = 'WebGPU gives no adapter on this machine';
        else { const i = adapter.info || {}; out.webgpu.available = true; out.webgpu.adapter = [...new Set([i.vendor, i.architecture, i.device, i.description].filter(Boolean))].join(', ') || 'an adapter with no name'; }
      } catch (e) { out.webgpu.why = 'WebGPU did not start: ' + e.message; }
    }
    return out;
  }

  // ── every material of the scene, handed to the compiler: what does not compile, and the meshes it is on ──
  const stages = (mat) => ({ id: mat.id, name: mat.name ? String(mat.name) : '', vertex: mat.vertex, fragment: mat.fragment, defines: mat.defines || {} });
  function sweep(s) {
    const users = new Map(), found = [];
    (function walk(n) { if (n.material) { const list = users.get(n.material) || []; const who = n.name ? `${n.kind || 'mesh'} "${n.name}"` : n.kind || 'a mesh'; if (!list.includes(who)) list.push(who); users.set(n.material, list); } for (const c of n.children || []) walk(c); })(s.api.scene);
    for (const mat of users.keys()) { try { s.api.renderer.program(mat); } catch (e) { if (e && e.shader) found.push(e.shader); else note('a material could not be handed to the compiler: ' + (e && e.message)); } }
    return { users, found };
  }
  const settle = async (s) => {
    for (let i = 0; i < 20 && waiting.size; i++) await Promise.allSettled([...waiting]);
    const device = s.api.renderer && s.api.renderer.device;
    if (device) { try { await device.queue.onSubmittedWorkDone(); } catch { /* the device is gone */ } }
    await new Promise((done) => setTimeout(done, 0));
    for (let i = 0; i < 20 && waiting.size; i++) await Promise.allSettled([...waiting]);
    await new Promise((done) => setTimeout(done, 0));
  };
  const plain = (list, users) => {
    const out = [], seen = new Set();
    for (const d of list) {
      const m = d.material, key = [d.backend, d.stage, m && m.id, d.line, d.log].join('|');
      if (seen.has(key)) continue; seen.add(key);
      out.push({ backend: d.backend, stage: d.stage, translated: d.translated, log: String(d.log || '').trim(), line: d.line || 0, source: d.source || '', material: m ? stages(m) : null, meshes: (m && users.get(m)) || [] });
    }
    // a pipeline the GPU would not make from a shader it had already refused says nothing new
    return out.filter((d) => d.stage !== 'pipeline' || !out.some((o) => o !== d && o.stage !== 'pipeline' && o.material && d.material && o.material.id === d.material.id));
  };

  // the two halves of a run share what the first found
  let o = null, result = null, done = null, picked = null, api = null, users = new Map(), refused = null, bad = null;

  async function prepare(options) {
    o = options;
    const started = performance.now(), until = started + o.timeout * 1000, left = () => until - performance.now();
    const can = await abilities();
    result = { status: 'ok', message: '', requested: config.backend, actual: null, can, scenes: [], scene: null, quality: null, frame: null, size: null, pixels: null, diagnostics: [], sources: null, notes: said, heard, hooked: false, waited: 0 };
    done = (status, message) => { result.status = status; result.message = message; result.hooked = !!hook; result.waited = Math.round(performance.now() - started); result.scenes = live().map((s) => ({ name: s.api.name || '', label: label(s), backend: s.api.backend, width: s.api.canvas.width, height: s.api.canvas.height })); return result; };
    if (!can[config.backend].available) return done('unavailable', config.backend === 'webgpu' ? can.webgpu.why : 'this browser has no WebGL2');

    // 1. a scene, and its renderer
    let why = '';
    for (;;) {
      const list = live();
      if (list.length && list.every((s) => s.api.backend)) break;
      why = !list.length ? 'no scene' : 'no renderer';
      if (left() <= 0) {
        if (why === 'no renderer') return done('not-ready', `${label(list.find((s) => !s.api.backend))} never started drawing (its renderer did not start in ${o.timeout} s)`);
        const old = [...document.querySelectorAll('.clarity-scene')].some((el) => el.__glscene);
        return done(old ? 'old' : 'no-scene', old ? 'the scene on this page is drawn by a @clarity-js/gl that does not know the check: update @clarity-js/gl' : `no <Scene> appeared on this page in ${o.timeout} s`);
      }
      await frame();
    }

    // 2. the page puts itself in its starting state
    if (hook && typeof hook.setup === 'function') {
      try { await hook.setup({ seed: config.seed, backend: config.backend, frame: o.frame }); }
      catch (e) { return done('error', 'the page\'s setup() threw: ' + (e && e.message)); }
    }
    if (config.quality) for (const s of live()) { const q = s.api.quality; if (q && q.level.peek() !== config.quality) { try { q.set(config.quality); } catch { /* said when the scene arrived */ } } }

    // 3. everything it needs has arrived
    let ready = !hook || hook.ready == null, readyFailed = '';
    const ask = () => {
      if (ready || !hook || hook.ready == null) return;
      try {
        const r = typeof hook.ready === 'function' ? hook.ready() : hook.ready;
        if (r && typeof r.then === 'function') { hook.ready = null; r.then(() => { ready = true; }, (e) => { readyFailed = String((e && e.message) || e); }); } else if (r) ready = true;
      } catch (e) { readyFailed = String((e && e.message) || e); }
    };
    const own = !!(hook && hook.ready != null);            // with a ready() of its own the page decides; without one, the scene must have stopped asking for pictures
    let still = 0, always = 0, last = -1, lastWhy = [];
    for (;;) {
      ask();
      if (readyFailed) return done('error', 'the page\'s ready() failed: ' + readyFailed);
      if (shaders.length) break;                           // a scene that cannot be drawn will not become ready: say what stopped it
      const list = live(), drawn = list.reduce((n, s) => n + s.api.renders, 0), fonts = !document.fonts || document.fonts.status === 'loaded';
      if (drawn === last) { still++; always = 0; } else {
        lastWhy = list.flatMap((s) => s.api.why); still = 0;
        always = lastWhy.length && lastWhy.every((w) => /^frameloop="always"/.test(w)) ? always + 1 : 0;      // a scene that draws all the time by its own wish
      }
      last = drawn;
      const quiet = own || still >= 8 || always >= 30;
      if (ready && !flights.size && fonts && drawn > 0 && quiet) { if (!own && always >= 30) note('the scene draws all the time (frameloop="always"): the check went by what was still loading, not by the scene falling quiet'); break; }
      if (left() <= 0) {
        const open = [...new Set(flights.values())];
        const waits = !ready ? 'the page\'s own ready() has not said yes'
          : open.length ? `${open.length} thing${open.length === 1 ? ' is' : 's are'} still on the way: ${open.slice(0, 4).join(', ')}`
          : !fonts ? 'fonts are still loading'
          : !drawn ? 'the scene has not drawn a picture'
          : `the scene keeps being asked for pictures while time stands still (${lastWhy.slice(0, 3).join('; ') || 'by something that does not say who'}): something moves it outside the shared clock, so no moment of it can be drawn twice. Give the page a ready() if that is meant`;
        return done('not-ready', `not ready after ${o.timeout} s: ${waits}`);
      }
      await frame();
    }

    // 4. which scene
    const all = live();
    const wanted = o.scene ?? (hook && hook.scene) ?? null;
    if (wanted != null) {
      let hits = all.filter((s) => s.api.name === String(wanted));
      if (!hits.length) { try { hits = all.filter((s) => s.api.el.matches(String(wanted)) || s.api.el.closest(String(wanted))); } catch { /* not a selector */ } }
      if (!hits.length) return done('no-such-scene', `no scene is called "${wanted}" here. There ${all.length === 1 ? 'is' : 'are'}: ${all.map(label).join(', ')}`);
      if (hits.length > 1) return done('ambiguous', `${hits.length} scenes answer to "${wanted}": ${hits.map(label).join(', ')}. Give each a name of its own: <Scene name="…">`);
      picked = hits[0];
    } else if (all.length === 1) picked = all[0];
    else if (shaders.length) {                             // nothing was drawn and nobody said which scene: the one the refused shader is in
      const of = (s) => { let hit = false; (function walk(n) { if (n.material && shaders.some((d) => d.material === n.material)) hit = true; for (const c of n.children || []) walk(c); })(s.api.scene); return hit; };
      picked = all.find(of) || all[0];
      note(`this page has ${all.length} scenes and none was named: the one reported is ${label(picked)}`);
    }
    else return done('ambiguous', `this page has ${all.length} scenes: ${all.map(label).join(', ')}. Say which one: --scene <name> (a scene gets its name from <Scene name="…">)`);
    api = picked.api;
    result.scene = { name: api.name || '', label: label(picked) };
    result.actual = api.backend;
    result.quality = api.quality ? api.quality.level.peek() : null;
    if (api.backend !== config.backend) {
      const told = heard.find((t) => /backend could not start|WebGPU/.test(t));
      return done('fallback', config.backend === 'webgpu'
        ? `WebGPU was asked for and ${label(picked)} drew with WebGL2${picked.pinned ? ': it is kept on WebGL2 by backend={ false }' : picked.without ? ': this page has no WebGPU backend in it. A build leaves it out when nothing on the page asks for it: run the check on the dev server, or give the scene backend={ webgpu }' : told ? ': ' + told : ''}`
        : `WebGL2 was asked for and ${label(picked)} drew with ${api.backend}`);
    }

    // 5. what does not compile
    refused = async () => { await settle(picked); const list = plain(shaders, users); if (!list.length) return false; result.diagnostics = list; result.sources = globalThis.__clarityShaderSources || []; return true; };
    bad = (e) => { if (e && e.shader) shaders.push(e.shader); else throw e; };
    let cost = 0;
    try {
      const swept = sweep(picked); users = swept.users; shaders.push(...swept.found);
      if (!shaders.length) {                               // pictures with time standing still: pipelines are made, what remembers the last picture has one
        for (let i = 0; i < o.warmup; i++) api.render();
        const t = performance.now(); api.render(); if (api.renderer.gl) api.renderer.gl.finish(); cost = performance.now() - t;      // and what one picture costs here: how long the steps may take
      }
    } catch (e) { try { bad(e); } catch (x) { return done('error', 'the scene could not be drawn: ' + (x && x.message)); } }
    if (await refused()) return done('shader', 'the GPU refused a shader');
    if (api.renderer.device) { const t = performance.now(); api.render(); try { await api.renderer.device.queue.onSubmittedWorkDone(); } catch { /* gone */ } cost = performance.now() - t; }
    result.cost = Math.round(cost * 10) / 10;
    return done('ready', '');
  }

  // to the frame, and the picture of it
  async function shoot() {
    const tape = o.tape, N = o.frame;
    let shot = null, source = 'steps', seconds = 0;
    const grab = (before) => { if (api.renders === before) api.render(); shot = read(api.renderer); };      // a step that drew nothing: a picture now, and time does not move for it
    try {
      if (tape && tape.kind === 'sim') {
        source = 'sim';
        if (!hook || !hook.sim) return done('replay', 'the tape is a simulation\'s (kind "sim"). A simulation that is rebuilt is not on the screen by itself: the page has to say how it gets there. In the page: gpuCheckHook({ sim: { make: createSim, show: (sim) => … } })');
        if (N > tape.end.frames) return done('replay', `--frame ${N} is past the end of the tape (${tape.end.frames} steps)`);
        const sim = await hook.sim(tape, { frames: N, verify: N >= tape.end.frames });
        seconds = sim && typeof sim.t === 'number' ? sim.t : 0;
        grab(api.renders);
      } else if (tape) {
        source = 'page';
        const total = tape.end.frames, kinds = [...new Set(tape.events.map((e) => e[1]))];
        if (N > total) return done('replay', `--frame ${N} is past the end of the tape (${total} frames)`);
        const mine = hook ? kinds.filter((k) => !hook.handles.includes(k)) : kinds;
        if (mine.length && (!hook || !hook.input)) return done('replay', `the tape holds input (${mine.join(', ')}) and the check has no input to play it into. In the page: gpuCheckHook({ input }) with the input the game reads` + (hook ? '' : ' (the page has no gpuCheckHook() yet)'));
        if (hook) {
          let before = api.renders;
          if (N === 0) { await hook.page(tape, { frames: 0 }); grab(api.renders); }
          else await hook.page(tape, { frames: N, onFrame: (i) => { if (i === N - 2) before = api.renders; if (i === N - 1) grab(before); } });
        } else {                                          // a tape of frames and nothing else: the clock is all it needs
          clock.elapsed = tape.start;
          const lengths = [];
          for (let k = 0; k < tape.frames.length; k += 2) for (let n = 0; n < tape.frames[k + 1]; n++) lengths.push(tape.frames[k]);
          for (let i = 0; i < N - 1; i++) clock.step(lengths[i]);
          const before = api.renders;
          if (N > 0) clock.step(lengths[N - 1]);
          grab(before);
        }
        seconds = clock.elapsed;
      } else {
        for (let i = 0; i < N - 1; i++) clock.step(o.dt);
        const before = api.renders;
        if (N > 0) clock.step(o.dt);
        grab(before);
        seconds = clock.elapsed;
      }
    } catch (e) { try { bad(e); } catch (x) { return done(tape ? 'replay' : 'error', (tape ? 'the tape could not be played: ' : 'the scene could not be stepped: ') + (x && x.message)); } }
    if (await refused()) return done('shader', 'the GPU refused a shader');
    try { shot = await shot; } catch (e) { return done('error', 'the picture could not be read back from the GPU: ' + (e && e.message)); }
    let empty = true;
    for (let i = 3; i < shot.data.length && empty; i += 4) if (shot.data[i]) empty = false;
    if (empty) return done('error', 'the picture that came back from the canvas is empty: this browser does not hand over what it drew here (try another Chrome: --browser /path/to/chrome)');
    if (resumed) note(`the page tried to start the clock ${resumed} time${resumed === 1 ? '' : 's'}: during a check time moves only when the check steps it`);
    result.frame = { index: N, source, seconds: Math.round(seconds * 1e6) / 1e6, drawn: api.renders };
    result.size = { width: shot.width, height: shot.height };
    result.pixels = base64(shot.data);
    return done('ok', '');
  }

  globalThis.__clarityCheck = {
    v: 1, backend: config.backend, seed: config.seed,
    scene(api, more = {}) {
      scenes.push({ api, more, get pinned() { return !!more.pinned; }, get without() { return !!more.without; } });
      if (!clock && more.clock) { clock = more.clock; clock.pause(); clock.resume = () => { resumed++; }; clock.toggle = () => { resumed++; }; }      // time is the check's from here on
      const q = api.quality;
      if (q) { q.auto = false; if (config.quality) { try { q.set(config.quality); } catch (e) { note(e.message); } } }      // the dial stays where it is: a slow machine must not draw another picture than a fast one
    },
    shader(info) { shaders.push(info); },
    pending(promise) { waiting.add(promise); const over = () => waiting.delete(promise); promise.then(over, over); },
    hook(h) { hook = h; },
    prepare, shoot,
  };
}
