// @clarity-js/gl — a scene looked into by a tool (the 3D tab of the devtools).
//
//   const tools = await scene.inspect()        // scene: what <Scene onCreated> hands you, or element.__glscene
//
//   tools.parts()                 what this scene really draws with: the lens's bloom and passes, and every light
//   tools.set(id, false)          switch one off for now; set(id, true) lets it go; clear() lets all of them go
//   tools.hold() / release()      hold this moment still (the shared clock: the whole page), and let time run again
//   tools.measure(id, options)    what one of them costs: the same pictures drawn with it and without it, and timed
//   tools.dispose()               let go of everything (the scene does this itself when it goes)
//
// A switch here is the tool's and not the page's. Nothing the page set is written over: a light
// that is off here keeps taking the intensity the page gives it, and shines with that when it
// is let go. Nothing of this is loaded until a tool asks, and while no tool holds, switches or
// measures, the scene draws exactly as it did: no picture is asked for, nothing is read back,
// no GPU timer runs.

// (This file imports nothing of the package: a page that never asks for it shares no code with it.)

const EFFECTS = { bloom: 'bloom', refraction: 'refraction', depthOfField: 'depth of field', ambientOcclusion: 'ambient occlusion', outline: 'outline', fxaa: 'smoothed edges', grade: 'colour grade', reflections: 'reflections', motionBlur: 'motion blur', transparency: 'see-through meshes', pass: 'the page\'s own pass' };
const LIGHTS = { sun: 'sun', sky: 'sky light', ambient: 'ambient light', point: 'point light', spot: 'spot light', area: 'area light' };

// ── the GPU's own clock, with WebGL2 ─────────────────────────────────────────────────────────
function glTimer(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return null;
  const open = [];
  return {
    name: 'EXT_disjoint_timer_query_webgl2',
    begin() { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); return q; },
    end(q, take) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push([q, take]); },
    // the answers that have arrived. When the GPU says its clock was disturbed, none of those waiting can be trusted
    poll() {
      const broken = gl.getParameter(ext.GPU_DISJOINT_EXT);
      for (let i = 0; i < open.length;) {
        const [q, take] = open[i];
        if (!broken && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { i++; continue; }
        take(broken ? null : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(q); open.splice(i, 1);
      }
    },
    get waiting() { return open.length; },
    stop() { for (const [q] of open) gl.deleteQuery(q); open.length = 0; },
  };
}

// ── the GPU's own clock, with WebGPU ─────────────────────────────────────────────────────────
// Every pass of a picture writes when it began and when it ended on the GPU (timestamp-query). The renderer only says
// where (renderer._watch): the queries, their buffers and the reading are here. A picture's time is from the beginning
// of its first pass to the end of its last: a GPU may work on several passes at once, and their own times added up
// come to more than the time that went by. Chrome rounds these times to 0.1 ms.
function gpuTimer(renderer) {
  const device = renderer.device;
  if (!device || !renderer._watch || !device.features.has('timestamp-query')) return null;
  const B = globalThis.GPUBufferUsage, set = device.createQuerySet({ type: 'timestamp', count: 128 }), into = device.createBuffer({ size: 1024, usage: B.QUERY_RESOLVE | B.COPY_SRC });
  let waiting = 0, n = 0, outs = [];
  const watch = {
    stamps: () => (n < 126 ? { querySet: set, beginningOfPassWriteIndex: n++, endOfPassWriteIndex: n++ } : undefined),
    // the commands are about to be handed over: the times of their passes go into a buffer that can be read when the GPU has done them
    ending(enc) {
      if (!n) return;
      const size = n * 8, out = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ });
      enc.resolveQuerySet(set, 0, n, into, 0); enc.copyBufferToBuffer(into, 0, out, 0, size);
      outs.push(out); n = 0;
    },
  };
  return {
    name: 'timestamp-query',
    begin() { renderer._watch(watch); n = 0; outs = []; },
    end(_, take) {
      renderer._watch(null);
      const mine = outs; outs = []; waiting++;
      Promise.all(mine.map((b) => b.mapAsync(globalThis.GPUMapMode.READ).then(() => {
        const t = new BigUint64Array(b.getMappedRange().slice(0));
        b.unmap(); b.destroy();
        let lo = null, hi = null;
        for (let i = 0; i + 1 < t.length; i += 2) {
          if (t[i + 1] < t[i]) return null;                 // a clock that ran backwards was reset in between
          if (lo === null || t[i] < lo) lo = t[i];
          if (hi === null || t[i + 1] > hi) hi = t[i + 1];
        }
        return lo === null ? null : Number(hi - lo);
      }))).then((parts) => { waiting--; take(!parts.length || parts.includes(null) ? null : parts.reduce((a, b) => a + b, 0) / 1e6); }, () => { waiting--; take(null); });
    },
    poll() {},
    get waiting() { return waiting; },
    stop() { renderer._watch(null); set.destroy(); into.destroy(); },
  };
}

// ── numbers ──────────────────────────────────────────────────────────────────────────────────
/** median, p95 and how many, of times in milliseconds; null when there are none. */
export function summary(times) {
  if (!times.length) return null;
  const s = [...times].sort((a, b) => a - b), at = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  let grain = Infinity;                                  // the smallest step the clock took between two readings (less than a ten-thousandth of a millisecond is the arithmetic, not the clock)
  for (let i = 1; i < s.length; i++) { const d = s[i] - s[i - 1]; if (d > 1e-4 && d < grain) grain = d; }
  return { median: at(0.5), p95: at(0.95), p25: at(0.25), p75: at(0.75), n: s.length, grain: Number.isFinite(grain) ? grain : 0 };
}
/**
 * With it on, less with it off: { ms, band, real }. `band` is what the two medians may differ by
 * through chance alone (three standard errors of their difference, and never less than the
 * clock's own step); `real` says the difference is outside it.
 */
export function difference(on, off) {
  if (!on || !off) return null;
  const se = (x) => (1.2533 * (x.p75 - x.p25)) / 1.349 / Math.sqrt(x.n);
  const ms = on.median - off.median, band = Math.max(3 * Math.hypot(se(on), se(off)), on.grain, off.grain, 1e-6);      // (never less than a nanosecond: no clock here tells less)
  return { ms, band, real: Math.abs(ms) > band * 1.001 + 1e-6 };      // (a difference of one step of the clock, give or take the arithmetic's dust, is not outside it)
}

export function inspect({ api, clock, lightNodes, lights, lamps = 8 }) {
  const ids = new WeakMap(), found = new Map();
  let serial = 0, held = null, running = null, gone = false;
  const idOf = (thing, kind) => { let id = ids.get(thing); if (!id) ids.set(thing, id = `${kind}#${++serial}`); return id; };
  const fmt = (v) => Math.round(Number(v) * 100) / 100;

  /**
   * What this scene really draws with. Each: { id, group: 'effect' | 'light', kind, label, detail, on, can, why, idle }.
   * `on` is the tool's switch (false: switched off here). `can`: false when it cannot be stepped over safely, and
   * `why` says why. `idle`: the page itself has it dark now (hidden, or no intensity), and why.
   */
  function parts() {
    const out = [], lens = api.effects;
    const dialled = lens && api.quality && api.quality.get('effects') === false ? 'the quality dial has the lens off at this level' : '';
    found.clear();
    const row = (thing, group, kind, label, more) => { const id = idOf(thing, kind); found.set(id, { thing, group, kind, label }); out.push({ id, group, kind, label, detail: '', on: !thing.off, can: true, why: '', idle: '', ...more }); };
    if (lens && !Array.isArray(lens.passes)) row(lens, 'effect', 'lens', 'a lens of the page\'s own', { can: false, why: 'it draws the picture itself and does not say what it is made of: there is nothing here to step over' });
    else if (lens) {
      if (lens.glow) row(lens.glow, 'effect', 'bloom', 'bloom', { detail: `strength ${fmt(lens.uniforms.bloom.value)}`, idle: dialled || (lens.uniforms.bloom.value > 0 ? '' : 'the page has its strength at 0: the glow is still worked out, and adds nothing') });
      const many = {};
      for (const p of lens.passes) many[p.kind] = (many[p.kind] || 0) + 1;
      const nth = {};
      for (const p of lens.passes) {
        const kind = p.kind || 'unknown', n = (nth[kind] = (nth[kind] || 0) + 1), word = EFFECTS[kind] ?? kind;
        if (!p.kind) row(p, 'effect', 'unknown', p.name || `a pass made by hand${many[p.kind] > 1 ? ' ' + n : ''}`, { can: false, why: 'it was made by hand and does not say what it is, so the lens cannot tell what else needs it. Make it with lensPass(), or give it a `kind`' });
        else row(p, 'effect', kind, p.name || (many[kind] > 1 ? `${word} ${n}` : word), { detail: p.name ? word : '', can: !p.fixed, why: p.fixed || '', idle: dialled });
      }
    }
    const count = {}, order = {};
    for (const n of lightNodes) count[n.light.kind] = (count[n.light.kind] || 0) + 1;
    let lamp = 0;
    for (const n of lightNodes) {
      const l = n.light, kind = l.kind, i = (order[kind] = (order[kind] || 0) + 1), word = LIGHTS[kind] ?? kind;
      const spare = (kind === 'point' || kind === 'spot') && n.visible && !l.off && lamp++ >= lamps;
      row(l, 'light', kind, n.name || (count[kind] > 1 ? `${word} ${i}` : word), {
        detail: `${n.name ? word + ' · ' : ''}intensity ${fmt(l.intensity)}`,
        idle: !n.visible ? 'the page has it hidden' : !(l.intensity > 0) ? 'the page has its intensity at 0' : spare ? `more than ${lamps} lamps: this one is not drawn` : '',
      });
    }
    const areas = lights._area ? lights._area.slots.filter(Boolean) : [];
    areas.forEach((a, i) => row(a, 'light', 'area', a.name || (areas.length > 1 ? `area light ${i + 1}` : 'area light'), {
      detail: `${a.name ? 'area light · ' : ''}intensity ${fmt(a.intensity)}`,
      idle: !a.on ? 'the page has it off' : !(a.intensity > 0) ? 'the page has its intensity at 0' : '',
    }));
    return out;
  }

  // the switch itself: a mark on the thing, which the renderer reads. What the page set stays as it is.
  function flip(entry, on) {
    const { thing, kind } = entry;
    if (!!thing.off === !on) return false;
    thing.off = !on;
    if (!on) thing.rest?.();                               // a pass that took meshes over gives them back
    if (kind === 'area') thing.set();                      // an area light's numbers are worked out when it is set
    return true;
  }
  /** Switch a part off for now (`on` false), or let it go (true). → whether anything changed. */
  function set(id, on) {
    if (!found.size) parts();
    const entry = found.get(id);
    if (!entry) return false;
    if (entry.kind === 'lens' || entry.kind === 'unknown' || entry.thing.fixed) return false;
    running?.cancel();                                    // a switch touched while a part is being timed: the timing ends, and leaves things as it found them
    if (!flip(entry, !!on)) return false;
    api.invalidate('devtools', `${entry.label} ${on ? 'back on' : 'off'}`);
    return true;
  }
  /** Let every switch go: the scene draws as the page has it. → how many were off. */
  function clear() {
    running?.cancel();
    parts();
    let n = 0;
    for (const entry of found.values()) if (entry.thing.off && flip(entry, true)) n++;
    if (n) api.invalidate('devtools', 'every switch let go');
    return n;
  }

  /**
   * Hold this moment: the shared clock is paused (that is the whole page: every scene and every frame() callback),
   * and a pass that remembers the last picture keeps what it remembers. A scene still draws when asked, with time
   * standing still. → { ours }: whether it was this that stopped the clock (false: it was paused already, and release() leaves it so).
   */
  function hold() {
    if (!held) { held = { ours: running ? !running.paused : !clock.paused }; clock.pause(); }      // (a measurement pauses the clock for itself: whose pause it was is what it found)
    if (api.effects) api.effects.held = true;
    return held;
  }
  function release() {
    if (!held) return false;
    running?.cancel();
    const ours = held.ours;
    held = null;
    if (api.effects) api.effects.held = false;
    if (ours && clock.paused) clock.resume();              // time ran before the hold: it runs again. It stood still before: it still does
    return true;
  }

  /**
   * What a part costs: the same pictures drawn with it on and with it off, and timed.
   *   warmup (30), frames (180): pictures for each of the two, the first `warmup` not counted
   *   moving (false): false: this moment, drawn again and again. true: the game is stepped `dt` (1/60 s) at a time,
   *     and at every step the same moment is drawn once with the part and once without, so both see the same steps
   *   onProgress({ done, of }): told as it goes
   * → { done: a promise of the result, cancel() }. Whatever happens (it ends, it is cancelled, the scene goes) the
   * part, the clock, the quality dial and the pointer are left as they were found.
   *
   * The result names its clocks. `interval`: the time between the browser's frames while that state was drawn (the
   * whole page, and never less than the display's own beat). `cpu`: the time the page spent issuing the picture's
   * commands (performance.now(); the GPU has not drawn them yet when it returns). `gpu`: the time the GPU spent
   * on them, by its own clock, where the browser gives one; otherwise null, and `clock.why` says so.
   */
  function measure(id, { warmup = 30, frames = 180, moving = false, dt = 1 / 60, onProgress = null } = {}) {
    if (!found.size) parts();
    const entry = found.get(id);
    if (!entry || entry.kind === 'lens' || entry.kind === 'unknown' || entry.thing.fixed) return { done: Promise.reject(new Error('[clarity-gl] this part cannot be switched, so it cannot be measured')), cancel() {} };
    running?.cancel();                                    // (it has put everything back by the time this returns)
    const renderer = api.renderer, q = api.quality, lens = api.effects, canvas = api.canvas;
    const was = { on: !entry.thing.off, auto: q ? q.auto : null, paused: clock.paused, pointer: canvas.style.pointerEvents };
    const timer = renderer.gl ? glTimer(renderer.gl) : gpuTimer(renderer);
    const bag = () => ({ interval: [], cpu: [], gpu: [], lost: 0 }), samples = { on: bag(), off: bag() }, scratch = bag();
    let stop = false, restored = false, handle = null;
    const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const alive = () => !stop && !gone && !!api.renderer && api.el.isConnected;
    // the same pictures for both: the size of the picture, the dial's level, and (for a held moment) the eye stay as they were when it began
    const same = { w: canvas.width, h: canvas.height, level: q ? q.level.peek() : null, eye: moving ? null : Array.from(api.camera.view) };
    const steady = () => {
      const moved = canvas.width !== same.w || canvas.height !== same.h ? 'the picture changed its size' : q && q.level.peek() !== same.level ? 'the quality level changed' : same.eye && same.eye.some((v, i) => v !== api.camera.view[i]) ? 'the camera moved' : '';
      if (moved) throw new Error(`[clarity-gl] ${moved} while ${entry.label} was being timed, so the pictures with it and without it would not be the same pictures. Nothing was measured: try again`);
    };
    const timed = (into) => {
      const h = timer ? timer.begin() : null, t0 = performance.now();
      api.render();
      into.cpu.push(performance.now() - t0);               // the page's own time, issuing the commands: the GPU has not drawn them yet
      if (timer) timer.end(h, (ms) => { if (ms == null) into.lost++; else into.gpu.push(ms); });
    };
    const state = (on) => { flip(entry, on); api.render(); };      // one picture to settle in: a pass that takes meshes over does it on the first
    // everything as it was found. Once: when it ends, or at once when it is cancelled (so that what comes next finds things as they are)
    const restore = () => {
      if (restored) return;
      restored = true;
      timer?.stop();
      flip(entry, was.on);
      if (q && was.auto !== null) q.auto = was.auto;
      canvas.style.pointerEvents = was.pointer;
      if (lens) lens.held = !!held;
      if (!was.paused && !held && clock.paused) clock.resume();      // time ran before: it runs again. It stood still before, or is held now: it still does
      if (running === handle) running = null;
      if (!gone && api.renderer) api.invalidate('devtools', 'a measurement ended');
    };

    const done = (async () => {
      const total = 2 * (warmup + frames);
      let count = 0;
      try {
        // the same for both: the dial does not step, time stands still, the pointer does not reach the camera
        if (q) q.auto = false;
        clock.pause(); canvas.style.pointerEvents = 'none';
        if (!moving) {
          if (lens) lens.held = true;
          for (const cond of ['on', 'off']) {
            state(cond === 'on');
            let last = 0;
            for (let i = 0; i < warmup + frames; i++) {
              const now = await next();
              if (!alive()) return null;
              steady();
              timer?.poll();
              const into = i >= warmup ? samples[cond] : scratch;
              if (last && i > warmup) into.interval.push(now - last);
              last = now;
              timed(into);
              onProgress?.({ done: ++count, of: total });
            }
          }
        } else {
          for (let i = 0; i < warmup + frames; i++) {
            await next();
            if (!alive()) return null;
            steady();
            timer?.poll();
            if (lens) lens.held = false;
            clock.step(dt);                                // the game moves one step; the picture it draws for itself is not one of the samples
            if (lens) lens.held = true;
            for (const cond of i % 2 ? ['off', 'on'] : ['on', 'off']) { state(cond === 'on'); timed(i >= warmup ? samples[cond] : scratch); }
            onProgress?.({ done: (count += 2), of: total });
          }
        }
        for (let i = 0; i < 30 && timer && timer.waiting && alive(); i++) { await next(); timer.poll(); }      // the last answers of the GPU's clock
        if (!alive()) return null;
        const side = (b) => ({ interval: summary(b.interval), cpu: summary(b.cpu), gpu: timer ? summary(b.gpu) : null, lost: b.lost });
        const on = side(samples.on), off = side(samples.off), usable = !!(timer && on.gpu && off.gpu);
        let device = '';
        try { if (renderer.gl) { const x = renderer.gl.getExtension('WEBGL_debug_renderer_info'); device = String(renderer.gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : renderer.gl.RENDERER)); } else { const i = renderer.device.adapterInfo || {}; device = [...new Set([i.vendor, i.architecture, i.device, i.description].filter(Boolean))].join(', '); } } catch { /* it does not say */ }
        return {
          part: { id, kind: entry.kind, label: entry.label }, moving, warmup, frames,
          backend: renderer.backend, device, width: canvas.width, height: canvas.height, quality: q ? q.level.peek() : null,
          clock: {
            interval: moving ? null : 'requestAnimationFrame', cpu: 'performance.now()', gpu: usable ? timer.name : null,
            why: usable ? '' : timer ? 'the GPU\'s clock gave no reading that could be used here' : renderer.gl ? 'this browser does not give WebGL the GPU\'s clock here (EXT_disjoint_timer_query_webgl2)' : 'this browser does not give WebGPU the GPU\'s clock here (timestamp-query)',
          },
          on, off,
          difference: { interval: moving ? null : difference(on.interval, off.interval), cpu: difference(on.cpu, off.cpu), gpu: usable ? difference(on.gpu, off.gpu) : null },
        };
      } finally { restore(); }
    })();
    handle = { done, paused: was.paused, cancel() { stop = true; restore(); } };
    running = handle;
    return handle;
  }

  return {
    parts, set, clear, hold, release, measure,
    /** Whether this tool is holding the moment, and whether it was this that stopped the clock. */
    get held() { if (held && !clock.paused) { held = null; if (api.effects) api.effects.held = false; } return held ? { ...held } : null; },      // the page let time run again itself: the hold is over
    /** Whether a measurement is running. */
    get measuring() { return !!running; },
    /** Draw this moment again now, with time standing still. */
    draw() { if (api.renderer) api.render(); },
    /** Let go of everything: switches, the hold, a measurement. */
    dispose() {
      running?.cancel();
      try { clear(); } catch { /* the scene is gone */ }
      gone = true;
      release();
    },
  };
}
