// A scene played here, without a browser, and written down (stage 4 of `clarity export godot`): the one trace that
// holds everything the tools carried of a scene to its JavaScript. It takes the place of the traces written by hand
// for one scene (its rules, its per-frame code, its component, its page, its sound): nothing here knows a scene.
//
// The page's script (as component-of.mjs --page lifts it, with its bindings) runs with the components in it (lifted
// the same way) and every file of the scene they reach, as they are: the real rules, the real per-frame code, the
// real sound code. Around them stand what a browser and Clarity give: a window and a document that hear keys, a
// dialog, time (setTimeout on a clock of the trace's own, as JS.manual in Godot), the frame loop (play-loop.mjs, a
// frame every 1/120 s), the audio (play-audio.mjs, which writes down what it is asked), the scene's camera and canvas.
// The page is run the way clarity_page.gd runs it in Godot: a component is handed its props again when what it is
// given has changed.
//
// It is played by a schedule made here from a seed, out of what a person can do as the scene itself says it: every
// click its markup listens for (found in the page's table), every key its key handler compares (found by
// discover-page.mjs), touches, drags and swipes on the part that collects them, its states, its dialogs, the window
// resized, losing the focus and put away, and time passing; first each of them once, then a long walk at random. A
// part that cannot be pressed just then (inside a dialog that is closed, behind one that is open, not there by its
// <when>, disabled) is left alone.
//
// After every step it writes down: each binding's value, what the page hands each component, the dialogs open, every
// call on the camera and on the audio since the step before, the voices playing; and every few steps the numbers the
// scene's code changes on what it draws (places, whether a thing shows, what the shaders read, the mesh attributes it
// rewrites). Godot plays the same schedule through the same doors (addons/clarity_import/play_test.gd: press, key,
// screen, Clarity.tick) and has to come to the same values.
// Beside the trace: the clips the sound code made while it played, as files (the export's sound), and which of the
// scene's functions were never entered (V8's own count): what this trace does not hold.
// And what the scene's making functions hold (made.json), written down once, as they left it and before the page
// starts: a function that builds part of the scene and hands back {root, update, dispose} holds on to nodes, lists
// and numbers its update() reads every frame. The code that built them is not carried to Godot (the meshes are data
// already), so where js2gd cannot carry the making of a thing its per-frame code needs, the thing itself is taken
// from here: every name such a function declares, with the drawing objects among them told by their place under
// what the component draws, and a thing two names hold kept as one thing.
//   CLARITY_PLAY=… node --import ./tools/glue-register.mjs tools/trace-play.mjs <plan.json> <out.json> <notes.json> [sound dir] [made.json]
import fs from 'node:fs'; import path from 'node:path'; import inspector from 'node:inspector'; import { fileURLToPath } from 'node:url';
const [planFile, out = 'game/play-trace.json', notesOut = 'out/play-found.json', soundDir = '', madeOut = ''] = process.argv.slice(2);
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
const table = JSON.parse(fs.readFileSync(plan.page.table, 'utf8'));
const found = JSON.parse(fs.readFileSync(plan.found, 'utf8'));
const STAND = JSON.parse(process.env.CLARITY_PLAY).stand;
const STEP = 1 / 120;

// which functions are entered: counted from before the scene's files are read
const session = new inspector.Session(); session.connect();
const post = (m, p = {}) => new Promise((ok, no) => session.post(m, p, (e, r) => (e ? no(e) : ok(r))));
await post('Profiler.enable'); await post('Profiler.startPreciseCoverage', { callCount: true, detailed: false });

// ── what a browser gives ──
const listeners = {};
const listen = (where) => ({
  addEventListener: (type, f) => (listeners[where + ':' + type] ??= []).push(f),
  removeEventListener: (type, f) => { const l = listeners[where + ':' + type]; const i = l ? l.indexOf(f) : -1; if (i >= 0) l.splice(i, 1); } });
let hidden = false, lang = 'en', exp = null;
let [W, H] = plan.view;
const dialogs = {}, nodes = {};
const tagOf = (part) => table.parts[part]?.tag ?? '';
const layer = new Set();        // the parts with no node that take what the screen is given: each is as large as the window
const eventOf = (type, part, fields = {}) => {
  // an event with no part of its own (a key the window hears) has the page's body as its target, as in a browser
  const target = { part: part || '', tag: part ? tagOf(part) : 'body', closest(sel) { return sel.split(',').some((s) => s.trim() === this.tag) ? this : null; }, setPointerCapture() {}, releasePointerCapture() {} };
  // a layer over the scene is asked how large it is (a drag as a share of its width, where on it a tap fell)
  if (layer.has(part)) Object.assign(target, { get clientWidth() { return W; }, get clientHeight() { return H; }, getBoundingClientRect: () => ({ left: 0, top: 0, x: 0, y: 0, width: W, height: H, right: W, bottom: H }) });
  // what an <input> holds now (its value) is its own, not the event's; which row of a <list> it was is told beside the event
  const { value, row, ...own } = fields;
  if (value !== undefined) target.value = value;
  return Object.assign({ type, key: '', repeat: false, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, clientX: 0, clientY: 0, deltaX: 0, deltaY: 0, button: 0, pointerId: 1, isPrimary: true, detail: 1, matches: false,
    target, currentTarget: target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} }, own);
};
const closeDialog = (p) => { if (!p.open) return; p.open = false; delete dialogs[p.part]; const c = table.events.find((ev) => ev.part === p.part && ev.event === 'close'); if (c) exp[c.fn](eventOf('close', p.part)); refresh(); };
globalThis.window = { ...listen('window'), get innerWidth() { return W; }, get innerHeight() { return H; }, devicePixelRatio: 1 };
globalThis.document = { ...listen('document'), get hidden() { return hidden; }, get visibilityState() { return hidden ? 'hidden' : 'visible'; },
  documentElement: { get lang() { return lang; }, set lang(v) { lang = v; } },
  activeElement: null,
  // a canvas a scene paints a picture on (a number plate): the picture itself is data the dump carried from the
  // browser, so here it takes every stroke and gives back blank pixels of the right size
  createElement(tag) {
    if (String(tag).toLowerCase() !== 'canvas') return { style: {}, setAttribute() {}, appendChild() {}, remove() {} };
    const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'getImageData' ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
      : k === 'measureText' ? () => ({ width: 0 }) : /^create.*(Gradient|Pattern)$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    return { width: 300, height: 150, style: {}, getContext: () => pen, toDataURL: () => 'data:,' };
  },
  querySelector(sel) {
    // .class, or .class[open]: the part only while it is open (a dialog), as clarity_page.gd finds it
    const m = /^\.([\w-]+)(\[open\])?$/.exec(sel.trim());
    const part = m && Object.keys(table.parts).find((p) => table.parts[p].classes.includes(m[1]));
    if (!part) return null;
    const node = (nodes[part] ??= { part, open: false, showModal() { this.open = true; dialogs[part] = this; refresh(); }, show() { this.showModal(); }, close() { closeDialog(this); }, focus() {}, blur() {} });
    return m[2] && !node.open ? null : node;
  } };
globalThis.location = { search: '', pathname: '/', hash: '', href: 'http://localhost/', origin: 'http://localhost' };
globalThis.matchMedia = (q) => ({ media: q, matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) });
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const resizers = [];
globalThis.ResizeObserver = class { constructor(f) { this.f = f; } observe() { if (!resizers.includes(this)) resizers.push(this); } unobserve() {} disconnect() { const i = resizers.indexOf(this); if (i >= 0) resizers.splice(i, 1); } };
const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
// time: a clock of the trace's own, as JS.manual in Godot (what is due runs in the order it was asked for)
let now = 0; const waiting = [];
const drain = () => new Promise((r) => setImmediate(r));       // what waits on a promise that came true has run
globalThis.setTimeout = (f, ms = 0) => { const h = { f, at: now + Math.max(Number(ms) || 0, 0), cleared: false }; waiting.push(h); return h; };
globalThis.clearTimeout = (h) => { if (h) h.cleared = true; };
const advance = (ms) => { const until = now + ms; for (;;) { let due = null; for (const w of waiting) if (!w.cleared && w.at <= until && (!due || w.at < due.at)) due = w; if (!due) break; now = due.at; waiting.splice(waiting.indexOf(due), 1); due.cleared = true; due.f(); } now = until; };

// ── what the scene's making functions made and hold (glue-hooks.mjs tells of each as it ends) ──
const madeLog = [], madeBy = new Map(), madeCount = {};
globalThis.__clarityMade = (file, fn, returned, held) => {
  const maker = file + '#' + fn, rec = { maker, n: (madeCount[maker] = (madeCount[maker] ?? -1) + 1), returned, held };
  // a function that makes things hands back functions (update, dispose); one that hands back numbers is not one
  if (!returned || typeof returned !== 'object' || !Object.values(returned).some((v) => typeof v === 'function')) return returned;
  madeLog.push(rec); madeBy.set(returned, rec);
  return returned;
};
async function writeMade(root) {
  const GL = await import('@clarity-js/gl');
  const ids = new Map(), objects = [], places = new Map();
  const place = (node, at) => { places.set(node, at); (node.children ?? []).forEach((c, i) => place(c, [...at, i])); };
  if (root) place(root, []);
  const cannot = (why) => ({ $cannot: why });
  const ser = (v) => {
    if (v === undefined || v === null) return null;
    const t = typeof v;
    if (t === 'number') return Number.isFinite(v) ? v : { $n: String(v) };
    if (t === 'string' || t === 'boolean') return v;
    if (t !== 'object') return cannot(t === 'function' ? 'a function' : 'a ' + t);
    if (ids.has(v)) return { $: ids.get(v) };
    const id = objects.length, o = {}; ids.set(v, id); objects.push(o);
    const all = (list) => Array.from(list, ser);
    if (madeBy.has(v)) { const r = madeBy.get(v); o.k = 'made'; o.i = madeLog.indexOf(r); }
    else if (v instanceof GL.Node) { o.k = 'node'; o.path = places.get(v) ?? null; o.name = v.name || ''; o.position = [...v.position]; o.rotation = [...v.rotation]; o.quaternion = v.quaternion ? [...v.quaternion] : null; o.scale = [...v.scale];
      o.visible = !!v.visible; o.order = v.order ?? 0; o.cull = v.cull ?? null; o.material = ser(v.material); o.geometry = ser(v.geometry); o.children = all(v.children ?? []); }
    else if (v instanceof GL.Geometry) { o.k = 'shape'; o.attributes = {}; for (const [k, a] of Object.entries(v.attributes ?? {})) if (a?.dynamic) o.attributes[k] = { data: ser(a.data) }; }
    else if (v instanceof GL.Texture) { if (v.data instanceof Float32Array) { o.k = 'table'; o.width = v.width; o.height = v.height; o.data = Array.from(v.data); } else o.k = 'picture'; }
    else if ('vertex' in v && 'fragment' in v && v.uniforms && typeof v.uniforms === 'object') { o.k = 'stuff'; o.uniforms = {}; for (const [k, u] of Object.entries(v.uniforms)) o.uniforms[k] = ser(u); }
    else if (ArrayBuffer.isView(v)) { if (v.length > 65536) return (objects[id] = { k: 'cannot', why: `a table of ${v.length} numbers` }, { $: id }); o.k = 'floats'; o.v = Array.from(v); }
    else if (Array.isArray(v)) { o.k = 'array'; o.v = all(v); }
    else if (v instanceof Map) { o.k = 'map'; o.v = [...v].map(([a, b]) => [ser(a), ser(b)]); }
    else if (v instanceof Set) { o.k = 'set'; o.v = all(v); }
    else if (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null) { o.k = 'object'; o.v = {}; for (const [k, x] of Object.entries(v)) o.v[k] = ser(x); }
    else { o.k = 'cannot'; o.why = typeof v.then === 'function' ? 'a promise' : `a ${v.constructor?.name || 'thing'} (not a plain table, a list or a drawing object)`; }
    return { $: id };
  };
  const instances = madeLog.map((r) => {
    const closure = {}, returned = {};
    let held = {}; try { held = r.held(); } catch (e) { held = {}; }
    for (const [k, x] of Object.entries(held)) closure[k] = ser(x);
    if (r.returned && typeof r.returned === 'object') for (const [k, x] of Object.entries(r.returned)) if (typeof x !== 'function') returned[k] = ser(x);
    return { maker: r.maker, n: r.n, self: ser(r.returned), closure, returned };
  });
  fs.writeFileSync(madeOut, JSON.stringify({ format: 'clarity-made', version: 1, instances, objects }));
  return { instances: instances.length, objects: objects.length };
}

// ── the page, its components and the scene, tied together as the game's host ties them in Godot ──
const A = await import(STAND['@clarity-js/audio']);
const L = await import(STAND['@ozsarman/clarityjs/game-loop']);
const Page = (await import(plan.page.url))[table.component];
const makers = {};
for (const c of plan.components) makers[c.tag] = (await import(c.url))[c.tag];
const camera = [];
const api = { canvas: { get clientWidth() { return W; }, get clientHeight() { return H; } },
  camera: { aspect: 1, fov: 50, perspective(fov, aspect, near, far) { this.fov = fov; this.aspect = aspect; camera.push(['perspective', fov, aspect, near, far]); }, place(eye, look) { camera.push(['place', ...eye, ...look]); } },
  invalidate() {}, render() {} };
const kids = {}, lastGiven = {};
const data = (v) => { try { return JSON.stringify(v, (k, x) => (typeof x === 'function' ? undefined : x instanceof Set || x instanceof Map ? [...x] : x)) ?? 'null'; } catch { return '?'; } };
function refresh() { for (const c of table.children) { const given = exp[c.fn](); const d = data(given); if (d !== lastGiven[c.part]) { lastGiven[c.part] = d; kids[c.part].props(given); } } }
// the page made and started, as the game's host does it in Godot (its _start): the page, the components in it, their
// onMount, then the scene handed to the one that holds it. `again`: the page was put away (a person left it and came
// back): the one before it is gone with what it listened for and its open dialogs; what it kept in localStorage is not
let madeNote = null, holder = null;
async function open(again) {
  // (the scene it drew is made again with it: its camera is a new one, as it first was)
  if (again) { api.camera.aspect = 1; api.camera.fov = 50; for (const k of Object.keys(listeners)) delete listeners[k]; for (const k of Object.keys(dialogs)) delete dialogs[k]; for (const k of Object.keys(nodes)) delete nodes[k]; for (const k of Object.keys(kids)) delete kids[k]; for (const k of Object.keys(lastGiven)) delete lastGiven[k]; }
  exp = Page();
  for (const c of table.children) { const given = exp[c.fn](); kids[c.part] = makers[c.tag](...c.params.map((p) => given[p])); }
  // what was made, as the making functions left it (a picture they wait for has come: nothing in Godot waits for one)
  if (madeOut && !again) { await drain(); await drain(); madeNote = await writeMade(kids[plan.holder]?.scene ?? null); }
  refresh();
  for (const k of Object.values(kids)) k.mount();
  exp.mount();
  refresh();
  holder = kids[plan.holder];
  holder.created(api);
  await drain(); await drain();
  refresh();
}
await open(false);

// ── what the page is given: the doors of clarity_page.gd ──
const skipped = found.skip.map((s) => s.part);
const under = (part, of) => part === of || part.startsWith(of + '/');
const noNode = (part) => skipped.some((s) => under(part, s));
const surface = table.events.filter((ev) => (ev.event.startsWith('pointer') || ev.event === 'wheel') && noNode(ev.part) && !['button', 'a'].includes(tagOf(ev.part))).map((ev) => [ev.event, ev.fn, ev.part]);
for (const s of surface) layer.add(s[2]);
const fire = (fn, e, row) => { if (row === undefined) exp[fn](e); else exp[fn](e, row); refresh(); };
// an event on a part; on a row of a <list>, `row` says which (the first, if it is not said)
const press = (part, type, fields = {}) => { for (const ev of table.events) if (ev.part === part && ev.event === type) fire(ev.fn, eventOf(type, part, fields), ev.rows ? fields.row ?? 0 : undefined); };
const key = (type, name, fields = {}) => { const e = eventOf(type, '', { ...fields, key: name }); for (const f of [...(listeners['window:' + type] ?? [])]) f(e);
  if (type === 'keydown' && name === 'Escape' && !e.defaultPrevented) for (const p of Object.values(dialogs)) closeDialog(p); refresh(); };
const screen = (type, x, y, fields = {}) => { if (Object.keys(dialogs).length) return; for (const s of surface) if (s[0] === type) fire(s[1], eventOf(type, s[2], { clientX: x, clientY: y, ...fields })); };
const windowEvent = (where, type) => { for (const f of [...(listeners[where + ':' + type] ?? [])]) f(eventOf(type, '')); refresh(); };
// frames: each moves the audio's clock, then the timers, then the frame loop, by its own length (1/120 s unless the
// step says another: a screen at 60, 144, 30 or 90 pictures a second, a slow one, one that stalled)
let tick = 0, clock = 0;
async function frames(n, dt = STEP) {
  for (let i = 0; i < n; i++) {
    tick++; clock += dt; A.rec.t = tick; A.advance(clock); await drain();
    advance(dt * 1000); await drain();
    L.tick(dt); await drain();
    refresh();
  }
}

// ── what is written down ──
const numbers = (v) => {
  if (typeof v === 'number') return [v];
  if (typeof v === 'boolean') return [v ? 1 : 0];
  if (Array.isArray(v) || ArrayBuffer.isView(v)) { const flat = Array.isArray(v) ? v.flat(Infinity) : Array.from(v); return flat.length && flat.every((x) => typeof x === 'number') ? flat.map((x) => (ArrayBuffer.isView(x) ? 0 : x)) : null; }
  if (v && typeof v === 'object' && (Array.isArray(v.data) || ArrayBuffer.isView(v.data))) return numbers(v.data);
  return null;
};
function drawn(node, at, into) {
  into.set(at + '|p', numbers(node.position)); into.set(at + '|r', numbers(node.rotation)); into.set(at + '|s', numbers(node.scale)); into.set(at + '|v', [node.visible ? 1 : 0]);
  for (const [k, u] of Object.entries(node.material?.uniforms ?? {})) { const n = numbers(u?.value); if (n) into.set(`${at}|u|${k}`, n); }
  for (const [k, a] of Object.entries(node.geometry?.attributes ?? {})) { const n = numbers(a?.data); if (n) into.set(`${at}|a|${k}`, n); }
  (node.children ?? []).forEach((c, i) => drawn(c, at === '' ? String(i) : `${at}.${i}`, into));
  return into;
}
const alike = (a, b) => a.length === b.length && a.every((x, i) => x === b[i] || (Number.isNaN(x) && Number.isNaN(b[i])));
const first = holder.scene ? drawn(holder.scene, '', new Map()) : new Map();
const changing = new Set(), looks = [];          // the paths that ever differ from the first look; [record, Map of those seen so far]
const steps = [];
let seenBindings = {}, seenGiven = {}, seenOpen = '[]', seenKept = '{}', cameraAt = 0, audioAt = 0, count = { camera: 0, audio: 0 };
function record(step, look) {
  const r = { s: step };
  // a binding on a part that is not there (its <when> says no) is not worked out, as Clarity does not: it has no value
  const b = {}, away = new Set();
  for (const x of table.bindings) { let v = null; if (!away.has(x.part)) { try { v = exp[x.fn](); } catch { v = '!'; } } if (x.kind === 'when' && !v) away.add(x.part);
    v = JSON.parse(JSON.stringify(v ?? null)); if (JSON.stringify(v) !== JSON.stringify(seenBindings[x.fn])) { b[x.fn] = v; seenBindings[x.fn] = v; } }
  if (Object.keys(b).length) r.b = b;
  const p = {}; for (const c of table.children) { const d = data(exp[c.fn]()); if (d !== seenGiven[c.part]) { p[c.part] = JSON.parse(d); seenGiven[c.part] = d; } }
  if (Object.keys(p).length) r.p = p;
  const open = JSON.stringify(Object.keys(dialogs)); if (open !== seenOpen) { r.o = JSON.parse(open); seenOpen = open; }
  const kept = JSON.stringify(Object.fromEntries(store)); if (kept !== seenKept) { r.k = JSON.parse(kept); seenKept = kept; }        // what the page keeps between visits (localStorage)
  if (camera.length > cameraAt) { r.c = camera.slice(cameraAt); count.camera += r.c.length; cameraAt = camera.length; }
  if (A.rec.calls.length > audioAt) { r.a = A.rec.calls.slice(audioAt); count.audio += r.a.length; audioAt = A.rec.calls.length; }
  if (A.rec.live.length) r.v = A.rec.live.map((v) => [v.sound.name, v.volume, v.rate, v.pan]);
  if (look && holder.scene) {
    const here = drawn(holder.scene, '', new Map()), kept = new Map();
    for (const [k, v] of here) { if (!first.has(k) || !alike(v, first.get(k))) changing.add(k); if (changing.has(k)) kept.set(k, v); }
    looks.push([r, kept]);
  }
  steps.push(r);
}

// ── the schedule: what a person can do, from a seed ──
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seed = plan.seed ?? 20261224, random = mulberry(seed);
const pick = (list) => list[Math.floor(random() * list.length)];
const between = (a, b) => a + Math.floor(random() * (b - a + 1));
const keys = found.tried?.keys ?? [];
// what can be clicked: a part, or a row of a <list> ("part#2": every row is one, there are as many as the page says)
const at = (id) => { const i = id.lastIndexOf('#'); return i < 0 ? [id] : [id.slice(0, i), Number(id.slice(i + 1))]; };
const rowsOf = (part) => { const n = table.parts[part]?.count; try { return n ? exp[n]() : 0; } catch { return 0; } };
const clickable = [...new Set(table.events.filter((e) => e.event === 'click').map((e) => e.part))].filter((p) => !noNode(p))
  .flatMap((p) => (table.events.some((e) => e.part === p && e.event === 'click' && e.rows) ? Array.from({ length: rowsOf(p) }, (_, k) => `${p}#${k}`) : [p]));
// an <input> that tells of its value: it is set to values between its ends, in its steps
const inputs = table.events.filter((e) => /^(input|change)$/.test(e.event) && table.parts[e.part]?.input && !e.rows && !noNode(e.part)).map((e) => [e.part, e.event]);
const dialogParts = Object.keys(table.parts).filter((p) => tagOf(p) === 'dialog');
const truthy = (fn, row) => { try { const v = exp[fn](); return !!(row === undefined ? v : v?.[row]); } catch { return false; } };
const reachable = (id) => {
  const [part, row] = at(id);
  const open = Object.keys(dialogs), inside = dialogParts.find((d) => part !== d && under(part, d));
  if (open.length ? !open.some((d) => under(part, d)) : !!inside) return false;
  if (table.bindings.some((b) => b.kind === 'when' && under(part, b.part) && !truthy(b.fn))) return false;
  return !table.bindings.some((b) => b.kind === 'attr' && b.name === 'disabled' && b.part === part && truthy(b.fn, b.rows ? row ?? 0 : undefined));
};
let acts = 0, played = {};
async function play(step, look = false) {
  played[step[0]] = (played[step[0]] ?? 0) + 1;
  switch (step[0]) {
    case 'look': break;
    case 'time': await frames(step[1], step.length > 3 ? step[2] / step[3] : STEP); break;
    case 'press': press(step[1], step[2], step[3]); break;
    case 'click': for (const type of ['pointerdown', 'pointerup', 'click']) press(step[1], type, step.length > 2 ? { row: step[2] } : {}); break;
    case 'key': key(step[1], step[2], step[3]); break;
    case 'screen': screen(step[1], step[2], step[3], step[4]); break;
    case 'blur': windowEvent('window', 'blur'); break;
    case 'hidden': hidden = step[1]; windowEvent('document', 'visibilitychange'); break;
    case 'resize': W = step[1]; H = step[2]; for (const r of [...resizers]) r.f?.([]); break;
    case 'again': exp.cleanup(); for (const k of Object.values(kids)) k.cleanup(); await drain(); await open(true); break;
    default: throw new Error('no such step: ' + step[0]);
  }
  await drain();
  refresh();
  record(step, look || (step[0] === 'time' && ++acts % 4 === 0));
}
const wait = (n, look) => play(['time', n], look);
const tap = async (k, held = between(3, 30), fields) => { await play(fields ? ['key', 'keydown', k, fields] : ['key', 'keydown', k]); await wait(held); await play(['key', 'keyup', k]); };
const way = async (go) => { if (go.startsWith('click ')) await play(['click', /^\[data-part="([^"]+)"\]$/.exec(go.slice(6))?.[1] ?? go.slice(6)]); else await tap(go.slice(4) === 'Space' ? ' ' : go.slice(4), 3); };
const point = () => [between(Math.round(W * 0.2), Math.round(W * 0.8)), between(Math.round(H * 0.3), Math.round(H * 0.7))];
const gestures = {
  async tap() { const [x, y] = point(); await play(['screen', 'pointerdown', x, y]); await wait(between(2, 6)); await play(['screen', 'pointerup', x + 2, y + 1]); },
  async drag() { const [x, y] = point(), dx = pick([-1, 1]) * between(30, 140); await play(['screen', 'pointerdown', x, y]); await wait(2); await play(['screen', 'pointermove', x + dx, y + between(-6, 6)]); await wait(between(5, 50));
    if (random() < 0.4) { await play(['screen', 'pointermove', x - dx, y]); await wait(between(5, 30)); } await play(['screen', 'pointerup', x + dx, y]); },
  async swipe() { const [x, y] = point(), dy = pick([-1, -1, 1]) * between(40, 110); await play(['screen', 'pointerdown', x, y]); await wait(2); await play(['screen', 'pointermove', x + between(-4, 4), y + dy]); await wait(3); await play(['screen', 'pointerup', x, y + dy]); },
  async cancel() { const [x, y] = point(); await play(['screen', 'pointerdown', x, y]); await wait(2); await play(['screen', 'pointermove', x + 60, y, { isPrimary: false }]); await wait(2); await play(['screen', 'pointercancel', x + 60, y]); },
  // the wheel turned over the layer, a few notches one way
  async wheel() { const [x, y] = point(), dy = pick([-100, 100]); for (let n = between(1, 4); n > 0; n--) { await play(['screen', 'wheel', x, y, { deltaY: dy }]); await wait(between(1, 6)); } },
  // two fingers on the layer, moved a little apart or together (a little: a view brought much nearer stops at its
  // nearest, and then nothing shows how far the fingers went), lifted one after the other
  async pinch() { const [x, y] = point(), a = between(40, 80), b = a + pick([-1, 1]) * between(2, 7);
    await play(['screen', 'pointerdown', x - a, y]); await wait(2); await play(['screen', 'pointerdown', x + a, y, { pointerId: 2, isPrimary: false }]); await wait(2);
    await play(['screen', 'pointermove', x - b, y]); await wait(2); await play(['screen', 'pointermove', x + b, y, { pointerId: 2, isPrimary: false }]); await wait(between(3, 20));
    await play(['screen', 'pointerup', x + b, y, { pointerId: 2, isPrimary: false }]); await wait(2); await play(['screen', 'pointerup', x - b, y]); },
};
// a layer that hears the wheel brings the view nearer and further: it is given the wheel, and two fingers
const zooms = surface.some((s) => s[0] === 'wheel');
// an <input> set to a value: one of its steps between its ends (0 to 100 by 1 where it does not say)
const valueOf = (part) => { const i = table.parts[part].input, lo = Number(i.min ?? 0), hi = Number(i.max ?? 100), by = Number(i.step ?? 1) || 1; return String(+(lo + by * between(0, Math.max(0, Math.round((hi - lo) / by)))).toFixed(6)); };
const setInput = async ([part, type]) => { await play(['press', part, type, { value: valueOf(part) }]); };

await play(['look'], true);
for (let i = 0; i < 3; i++) await wait(120, true);                  // by itself for a while, as it starts
const LENGTHS = [[1, 60], [1, 144], [1, 30], [1, 90], [9, 200], [1, 4]];    // other screens' frames, as a fraction of a second (a number written out is not always read back the same)
for (const [a, b] of LENGTHS) await play(['time', 40, a, b], true);
for (const s of found.states ?? []) for (const go of [s.go, ...(s.also ?? [])]) { await way(go); await wait(24, true); await way(go); await wait(12); }
for (const l of (found.later ?? []).filter((x) => x.open)) {         // a dialog: opened, the page behind it out of reach, closed by its button, then by Escape
  await play(['click', l.open]); await wait(6, true);
  if (keys.length) await tap(keys.includes(' ') ? ' ' : keys[0], 3);
  if (surface.length) await gestures.tap();
  if (l.close) await play(['click', l.close]); else await tap('Escape', 2);
  await wait(6); await play(['click', l.open]); await wait(4); await tap('Escape', 2); await wait(6);
}
// each key and each click once; one that opens a dialog would put the rest out of reach, so the dialog is closed again
const clicked = new Set();
const shut = async () => { if (Object.keys(dialogs).length) { await wait(4); await tap('Escape', 2); await wait(4); } };
const click = async (id, fields) => { clicked.add(id); const [p, row] = at(id);
  await play(fields ? ['press', p, 'click', row === undefined ? fields : { ...fields, row }] : row === undefined ? ['click', p] : ['click', p, row]); };
// each click, then each key (a button that is there only at the start, like one that starts a game, is gone once a key has started it)
for (const p of clickable) if (reachable(p)) { await click(p); await wait(between(6, 30)); if (!Object.keys(dialogs).some((d) => under(at(p)[0], d))) await shut(); }
for (const k of keys) { await tap(k); await wait(between(6, 40)); await shut(); }
for (const p of clickable) if (reachable(p) && tagOf(at(p)[0]) === 'button') { await click(p, { detail: 0 }); await wait(30); await shut(); }     // a button pressed from the keyboard
await shut();
for (const i of inputs) for (let n = 0; n < 3; n++) if (reachable(i[0])) { await setInput(i); await wait(between(6, 30)); }                    // each <input> set a few times
if (surface.length) for (const g of ['tap', 'drag', 'drag', 'swipe', 'swipe', 'swipe', 'cancel', ...(zooms ? ['wheel', 'wheel', 'pinch', 'pinch'] : [])]) { await gestures[g](); await wait(between(10, 40)); }
await play(['blur']); await wait(5); await play(['hidden', true]); await wait(20, true); await play(['hidden', false]); await wait(20);
await play(['resize', 800, 1200]); await wait(40, true); await play(['resize', 1920, 1080]); await wait(40, true); await play(['resize', ...plan.view]); await wait(10);
for (let n = 0; n < (plan.actions ?? 180); n++) {                    // then a long walk at random
  // a part never clicked that can be clicked just now (a button that comes with a state of the game) is clicked while it is there
  const due = clickable.filter((p) => !clicked.has(p) && reachable(p));
  if (due.length) { await click(due[0]); await wait(between(1, 45)); continue; }
  const dice = random();
  if (dice < 0.42 && keys.length) { const k = pick(keys), fields = random() < 0.04 ? { ctrlKey: true } : undefined;
    if (random() < 0.15 && keys.length > 1) { const k2 = pick(keys); await play(['key', 'keydown', k]); await wait(between(2, 20)); await play(['key', 'keydown', k2]); await wait(between(2, 20)); await play(['key', 'keyup', k]); await wait(between(1, 12)); await play(['key', 'keyup', k2]); }
    else { await play(fields ? ['key', 'keydown', k, fields] : ['key', 'keydown', k]); if (random() < 0.12) { await wait(between(20, 40)); await play(['key', 'keydown', k, { repeat: true }]); } await wait(between(2, 36)); await play(['key', 'keyup', k]); } }
  else if (dice < 0.62) { const can = clickable.filter(reachable), fresh = can.filter((p) => !clicked.has(p));       // one never clicked yet first
    const set = inputs.filter((i) => reachable(i[0]));
    if (set.length && random() < 0.3) await setInput(pick(set));                                                     // or an <input> set
    else if (can.length) await click(pick(fresh.length ? fresh : can), random() < 0.12 ? { detail: 0 } : undefined); }
  else if (dice < 0.74 && surface.length) await gestures[pick(['tap', 'tap', 'drag', 'drag', 'swipe', 'cancel', ...(zooms ? ['wheel', 'pinch'] : [])])]();
  else if (dice < 0.78) { await play(['blur']); }
  else if (dice < 0.80) { await play(['hidden', true]); await wait(between(5, 40)); await play(['hidden', false]); }
  else if (dice < 0.83) { await play(['resize', ...pick([[800, 1200], [1920, 1080], [1024, 1024], plan.view])]); }
  if (random() < 0.25) await play(['time', between(4, 60), ...pick(LENGTHS)]);
  else await wait(dice >= 0.83 ? between(20, 140) : between(1, 45));
}
await shut();
for (const p of clickable) if (!clicked.has(p) && reachable(p)) { await click(p); await wait(between(6, 30)); await shut(); }      // what could not be reached before
await play(['again']); await wait(60, true);                         // put away and made again: what it kept is read back
await play(['resize', ...plan.view]); await wait(30, true);
// the end: the page put away (its onCleanup, then its components'), and what that asks of the audio
exp.cleanup(); for (const k of Object.values(kids)) k.cleanup();
await drain();
{ const r = { s: ['end'] }; if (A.rec.calls.length > audioAt) { r.a = A.rec.calls.slice(audioAt); count.audio += r.a.length; } if (camera.length > cameraAt) r.c = camera.slice(cameraAt); if (A.rec.live.length) r.v = A.rec.live.map((v) => [v.sound.name, v.volume, v.rate, v.pan]); steps.push(r); }

// ── written out ──
const watch = [...changing].sort();
for (const [r, kept] of looks) r.w = watch.map((k) => kept.get(k) ?? first.get(k) ?? null);
fs.writeFileSync(out, JSON.stringify({ format: 'clarity-play-trace', version: 2, seed, view: plan.view, step: STEP, ticks: tick, seconds: clock, lens: { aspect: 1, fov: 50 }, surface, lengths: A.rec.lengths, watch, steps }));

const clips = [];
if (soundDir && A.rec.made.size) {
  fs.mkdirSync(soundDir, { recursive: true });
  for (const f of fs.readdirSync(soundDir)) if (f.endsWith('.wav')) fs.rmSync(path.join(soundDir, f));
  for (const clip of A.rec.made.values()) {
    const slug = clip.name.replace(/^.*\/\s*/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'), n = clip.pcm.length;
    const wav = Buffer.alloc(44 + n * 2);
    wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(clip.sampleRate, 24); wav.writeUInt32LE(clip.sampleRate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, clip.pcm[i])) * 32767), 44 + i * 2);
    fs.writeFileSync(path.join(soundDir, slug + '.wav'), wav);
    clips.push({ name: clip.name, file: slug + '.wav', loop: clip.loop, frames: n, rate: clip.sampleRate, seconds: +(n / clip.sampleRate).toFixed(3), starts: clip.starts });
  }
  fs.writeFileSync(path.join(soundDir, 'sounds.json'), JSON.stringify(clips, null, 1));
} else for (const clip of A.rec.made.values()) clips.push({ name: clip.name, loop: clip.loop, starts: clip.starts });

// which of the scene's functions the play never entered
const coverage = (await post('Profiler.takePreciseCoverage')).result;
const never = [], entered = { functions: 0 };
for (const src of plan.sources) {
  const script = coverage.find((s) => s.url.startsWith('file:') && fileURLToPath(s.url) === src.file);
  if (!script) { never.push({ file: src.rel, name: '*', why: 'the file was never read' }); continue; }
  const text = fs.readFileSync(src.file, 'utf8');
  for (const f of script.functions) {
    const range = f.ranges[0];
    if (range.startOffset === 0 && range.endOffset >= text.length - 1 && !f.functionName) continue;       // the file itself
    if (range.count > 0) { entered.functions++; continue; }
    never.push({ file: src.rel, name: f.functionName, line: text.slice(0, range.startOffset).split('\n').length });
  }
}
session.disconnect();
fs.writeFileSync(notesOut, JSON.stringify({ seed, steps: steps.length, ticks: tick, seconds: +clock.toFixed(2), played, calls: count, looks: looks.length, watch: watch.length,
  watched: watch.reduce((n, k) => n + (first.get(k)?.length ?? 0), 0), clips, entered: entered.functions, never, notClicked: clickable.filter((p) => !clicked.has(p)) }, null, 1));
console.log(`play: ${steps.length} steps over ${clock.toFixed(1)} s (seed ${seed}): ${Object.entries(played).map(([k, n]) => `${n} ${k}`).join(', ')}; ${count.camera} calls on the camera, ${count.audio} on the audio, ${clips.length} clips; ${looks.length} looks at ${watch.length} things the code changes on what it draws; ${entered.functions} functions entered, ${never.length} never`);
process.exit(0);
