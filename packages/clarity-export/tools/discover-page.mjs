// The page of a scene, found by trying it (stage 2 of `clarity export godot`). Clarity's own parser says what each
// part of the markup holds; then the page's script (as component-of.mjs --page lifts it, with its bindings) is run
// here, without a browser, and every click and every key it listens for is tried twice, each time on a fresh page:
//   a state      what changes a class or the page's language the first time and puts it back the second (paused,
//                sound, cinema, Turkish). It is called by what it flips of the page's state: settings.paused → paused
//   the pause    the state that also changes what the page hands the scene's component: the dump presses it, so
//                the scene holds still while it is written down. A state reached two ways (a button and a key)
//                keeps the first as its way and the rest as `also`: the pause's key is the gamepad's Start
//   a dialog     a <dialog> a click opens, and the click inside it that closes it: a part that comes now and then
//   a <when>     there before the page is live and gone after: the loading poster, not the interface; any other is
//                a part that comes now and then (a caption)
// and from the markup alone: the part a component sits in (the scene: the dump draws it, it is not the page) and a
// part with nothing in it that only collects touches. A part is named by its part name; an export build writes those
// on the page's elements, so its selector is [data-part="…"].
//   node --import ./tools/glue-register.mjs tools/discover-page.mjs <Experience.clarity> <page.js> <page-bindings.json> <out.json>
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
const acorn = (await import('node:module')).createRequire(CLARITY + '/')('acorn');
// [text]: the page's text where it is not the file's own (a page read through to the component it hands on to)
const [source, pageFile, tableFile, out = 'out/page-found.json', pageText = source] = process.argv.slice(2);
const table = JSON.parse(fs.readFileSync(tableFile, 'utf8'));
const sel = (p) => `[data-part="${p}"]`;

// ── the markup: what each part holds ──
const { Parser } = await import(pathToFileURL(CLARITY + '/src/parser.js').href);
const { nameParts, TRANSPARENT_TAGS } = await import(pathToFileURL(CLARITY + '/src/part-names.js').href);
const ast = new Parser(null, fs.readFileSync(pageText, 'utf8'), {}).parse();
const render = ast.components.find((c) => c.name === table.component).body.find((n) => n.type === 'RenderBlock');
nameParts(render.root);
const parts = {};
const isComponent = (tag) => /^[A-Z]/.test(tag) || tag.includes('.');
const walk = (node, parent) => {
  if (!node || node.type !== 'JSXElement') return;
  if (TRANSPARENT_TAGS.has(node.tag)) { for (const c of node.children ?? []) walk(c, parent); return; }
  const p = { tag: node.tag, parent, kids: 0, words: false, written: 0, component: isComponent(node.tag), events: (node.attrs ?? []).filter((a) => a.type === 'EventAttr').map((a) => a.event) };
  parts[node.part] = p;
  if (parent) parts[parent].kids++;
  for (const c of node.children ?? []) { if (c.type === 'JSXText') { if (c.value.trim()) { p.words = true; p.written++; } } else if (c.type === 'JSXExpr') p.words = true; else walk(c, node.part); }
};
walk(render.root, null);
const order = Object.keys(parts);
const root = order.find((p) => parts[p].parent === null);

// ── the page's script, with the scene's own other files as they are (its rules decide what the page shows: a state
// that is a whole run comes from them), the audio and the frame loop standing in as when the scene is played
// (CLARITY_PLAY), and a file that is not there standing in as a thing that takes any call ──
const ANY = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : ANY), apply: () => ANY, construct: () => ANY });
globalThis.__any = ANY;
let code = fs.readFileSync(pageFile, 'utf8');
const prog = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
const edits = [];
for (const n of prog.body) if (n.type === 'ImportDeclaration' && /^\.\.?\//.test(n.source.value)) {
  const real = path.resolve(path.dirname(source), n.source.value);
  const names = n.specifiers.map((s) => (s.type === 'ImportDefaultSpecifier' ? 'export default globalThis.__any;' : s.type === 'ImportSpecifier' ? `export const ${s.imported.name}=globalThis.__any;` : '')).join('');
  edits.push([n.source.start, n.source.end, JSON.stringify(fs.existsSync(real) ? pathToFileURL(real).href : 'data:text/javascript,' + encodeURIComponent(names))]);
}
for (const [a, b, t] of edits.reverse()) code = code.slice(0, a) + t + code.slice(b);
const back = code.lastIndexOf('\n return {');
code = code.slice(0, back) + `\n function __state__(){return {${table.state.join(',')}}}` + code.slice(back).replace('return {', 'return {__state__,');

// the keys the page listens for: what its key handlers compare (e.key, or a name holding it) with
const handlers = new Set(), keys = [];
const visit = (n, f) => { if (!n || typeof n.type !== 'string') return; f(n); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => visit(c, f)); else if (v && typeof v.type === 'string') visit(v, f); } };
visit(prog, (n) => { if (n.type === 'CallExpression' && n.callee.property?.name === 'addEventListener' && /^key(down|up|press)$/.test(n.arguments[0]?.value ?? '') && n.arguments[1]?.type === 'Identifier') handlers.add(n.arguments[1].name); });
const DOM = { escape: 'Escape', esc: 'Escape', enter: 'Enter', tab: 'Tab', backspace: 'Backspace', delete: 'Delete', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', space: ' ', spacebar: ' ', home: 'Home', end: 'End', pageup: 'PageUp', pagedown: 'PageDown' };
// a key it does not name but asks about: /^[1-3]$/.test(k), k.startsWith('arrow'), ['a','d'].includes(k). The keys a
// keyboard has are tried on what it asks (as they are, and in small letters, as a handler often makes them first)
const KEYBOARD = [...'0123456789abcdefghijklmnopqrstuvwxyz', ' ', 'Escape', 'Enter', 'Tab', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'];
const asked = (m) => {
  if (m.type !== 'CallExpression' || m.callee.type !== 'MemberExpression' || m.callee.computed) return [];
  const how = m.callee.property.name, on = m.callee.object, arg = m.arguments[0];
  if (how === 'includes' && on.type === 'ArrayExpression' && on.elements.every((x) => x?.type === 'Literal' && typeof x.value === 'string')) return on.elements.map((x) => DOM[x.value.toLowerCase()] ?? (x.value.length === 1 ? x.value : null)).filter(Boolean);
  let fits = null;
  if (how === 'test' && on.type === 'Literal' && on.regex) { let re; try { re = new RegExp(on.regex.pattern, on.regex.flags.replace(/[gy]/g, '')); } catch { return []; } fits = (k) => re.test(k) || re.test(k.toLowerCase()); }
  else if ((how === 'startsWith' || how === 'endsWith') && arg?.type === 'Literal' && typeof arg.value === 'string' && arg.value) fits = (k) => k[how](arg.value) || k.toLowerCase()[how](arg.value);
  const which = fits ? KEYBOARD.filter(fits) : [];
  return which.length <= 12 ? which : [];          // one that nearly every key fits is not asking which key it was
};
visit(prog, (n) => {
  if (n.type !== 'FunctionDeclaration' || !handlers.has(n.id?.name)) return;
  visit(n.body, (m) => {
    const lits = m.type === 'BinaryExpression' && /^[!=]==?$/.test(m.operator) ? [m.left, m.right] : m.type === 'SwitchCase' ? [m.test] : [];
    for (const l of lits) if (l?.type === 'Literal' && typeof l.value === 'string') {
      const k = DOM[l.value.toLowerCase()] ?? (l.value.length === 1 ? l.value : /^(Key[A-Z]|Digit\d|F\d{1,2})$/.test(l.value) ? l.value : null);
      if (k && !keys.includes(k)) keys.push(k);
    }
  });
});

// (the keys it names come first, in the order it names them; then those it only asks about)
visit(prog, (n) => { if (n.type === 'FunctionDeclaration' && handlers.has(n.id?.name)) visit(n.body, (m) => { for (const k of asked(m)) if (!keys.includes(k)) keys.push(k); }); });

// ── what a browser gives the script, fresh for every try ──
let listeners = {}, dialogs = {}, nodes = {}, lang = 'en', cur = null;
const target = (where) => ({ addEventListener: (type, f) => (listeners[where + ':' + type] ??= []).push(f), removeEventListener: (type, f) => { const l = listeners[where + ':' + type]; if (l?.includes(f)) l.splice(l.indexOf(f), 1); } });
const eventOf = (type, part, fields = {}) => {
  const t = { part: part || '', tag: part ? parts[part]?.tag ?? '' : 'body', closest(s) { return s.split(',').some((x) => x.trim() === this.tag) ? this : null; }, setPointerCapture() {}, releasePointerCapture() {}, focus() {}, blur() {} };
  return Object.assign({ type, key: '', code: '', repeat: false, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, clientX: 640, clientY: 400, button: 0, pointerId: 1, isPrimary: true, detail: 1,
    target: t, currentTarget: t, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} }, fields);
};
const call = (fn, e) => { try { cur.exp[fn](e); } catch {} };
globalThis.window = { ...target('window'), innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, matchMedia: (q) => globalThis.matchMedia(q) };
globalThis.document = { ...target('document'), hidden: false, visibilityState: 'visible', body: ANY, activeElement: null,
  documentElement: { get lang() { return lang; }, set lang(v) { lang = v; }, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: {} },
  querySelectorAll: () => [], getElementById: () => ANY,
  querySelector(s) {
    // .class, or .class[open]: the part only while it is open (a dialog)
    const m = /^\.([\w-]+)(\[open\])?$/.exec(s.trim()), cls = m?.[1], part = cls && Object.keys(table.parts).find((p) => table.parts[p].classes.includes(cls));
    if (!part) return ANY;
    const node = (nodes[part] ??= { part, open: false, showModal() { this.open = true; dialogs[part] = this; }, show() { this.showModal(); }, focus() {}, blur() {},
      close() { if (!this.open) return; this.open = false; delete dialogs[part]; for (const ev of table.events) if (ev.part === part && ev.event === 'close') call(ev.fn, eventOf('close', part)); } });
    return m[2] && !node.open ? null : node;
  } };
globalThis.location = { search: '', pathname: '/', hash: '', href: 'http://localhost/', origin: 'http://localhost' };
globalThis.matchMedia = (q) => ({ media: q, matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
globalThis.setTimeout = () => ({}); globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({}); globalThis.clearInterval = () => {};
globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
// a function the page hands its component is called here to see what it does; one that makes the scene (factory)
// asks for its pictures: they come at once and blank, as when the scene is played (trace-play.mjs)
globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) });
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-discover-page-'));
fs.writeFileSync(path.join(tmp, 'page.mjs'), code);
const Make = (await import(pathToFileURL(path.join(tmp, 'page.mjs')).href))[table.component];
fs.rmSync(tmp, { recursive: true });
const fresh = () => { listeners = {}; dialogs = {}; nodes = {}; lang = 'en'; store.clear(); cur = { exp: Make() }; cur.given = table.children.map((c) => { try { return cur.exp[c.fn](); } catch { return {}; } }); try { cur.exp.mount(); } catch {} return cur; };
const value = (fn) => { try { return cur.exp[fn](); } catch { return '!'; } };
const plain = (v) => JSON.parse(JSON.stringify(v ?? null, (k, x) => (x instanceof Set || x instanceof Map ? [...x] : typeof x === 'function' ? undefined : x)) ?? 'null');
const classy = table.bindings.filter((b) => b.kind === 'attr' && /^(class|className|lang)$/.test(b.name));
const look = () => ({ mark: classy.map((b) => JSON.stringify(value(b.fn))).join('|') + '|' + lang, state: plain(value('__state__')),
  props: table.children.map((c) => JSON.stringify(plain(value(c.fn)))).join('|'), open: Object.keys(dialogs) });

// the page is live when its data-mode says so (what the dumps wait for): which callback it hands its component does it.
// A page without a data-mode is live when a part that is there only while it loads (a <when> of the page's own, there
// at the start) goes: the callback that takes it away, called with 'live' or with true, is the one (`gone`: the part)
const mode = table.bindings.find((b) => b.kind === 'attr' && b.name === 'data-mode' && b.part === root);
const whenFns = new Map(); for (const b of table.bindings) if (b.kind === 'when' && !whenFns.has(b.part)) whenFns.set(b.part, b.fn);
let live = null;
for (const [i, c] of table.children.entries()) {
  for (const k of Object.keys(fresh().given[i] ?? {})) {
    if (typeof cur.given[i][k] !== 'function') continue;
    if (mode) { fresh(); try { cur.given[i][k]('live'); } catch {} if (value(mode.fn) === 'live') live = { component: c.tag, part: c.part, prop: k, index: i }; }
    else for (const arg of ['live', true]) {
      fresh(); const was = [...whenFns].filter(([, fn]) => !!value(fn)).map(([p]) => p);
      try { cur.given[i][k](arg); } catch {}
      const gone = was.filter((p) => !value(whenFns.get(p)) && !was.some((q) => q !== p && p.startsWith(q + '/')));
      if (gone.length) { live = { component: c.tag, part: c.part, prop: k, index: i, arg, gone: gone[0] }; break; }
    }
    if (live) break;
  }
  if (live) break;
}
const goLive = () => { if (live) try { cur.given[live.index][live.prop](live.arg ?? 'live'); } catch {} };

// ── a click (as a browser gives one: pointer down, up, click) and a key (down, up) ──
const fire = (t) => {
  if (t.click) { for (const type of ['pointerdown', 'pointerup', 'click']) for (const ev of table.events) if (ev.part === t.click && ev.event === type) call(ev.fn, eventOf(type, t.click)); return; }
  for (const type of ['keydown', 'keyup']) { const e = eventOf(type, null, { key: t.key }); for (const where of ['window', 'document']) for (const f of [...(listeners[where + ':' + type] ?? [])]) { try { f(e); } catch {} } }
};
const how = (t) => (t.click ? `click ${sel(t.click)}` : `key ${t.key === ' ' ? 'Space' : t.key}`);
// a click on a row of a <list> picks one of several: it is not tried as a switch (the play clicks every row)
const clicks = [...new Set(table.events.filter((e) => e.event === 'click' && !e.rows).map((e) => e.part))];
const tries = [...clicks.map((p) => ({ click: p })), ...keys.map((k) => ({ key: k }))];
const leaves = (a, b, at = '') => {
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => leaves(a[k], b[k], at ? at + '.' + k : k));
  return JSON.stringify(a) === JSON.stringify(b) ? [] : [at];
};
const get = (o, at) => at.split('.').reduce((x, k) => x?.[k], o);
const states = [], opened = [];
for (const t of tries) {
  fresh(); goLive(); const a = look(); fire(t); const b = look(); fire(t); const c = look();
  for (const d of b.open) if (!a.open.includes(d) && !opened.some((x) => x.part === d) && t.click) opened.push({ part: d, open: t.click });
  if (a.mark === b.mark || c.mark !== a.mark) continue;
  const flips = leaves(a.state, b.state).filter((k) => JSON.stringify(get(c.state, k)) === JSON.stringify(get(a.state, k)));
  const name = flips.length ? flips[0].split('.').pop() : t.click ? t.click.split('/').pop() : 'key-' + t.key;
  const known = states.find((s) => s.name === name);
  if (known) { (known.also ??= []).push(how(t)); continue; }
  states.push({ name, go: how(t), back: how(t), flips, scene: a.props !== b.props && c.props === a.props });
}
// a dialog's own button that closes it
for (const d of opened) for (const p of clicks.filter((x) => x.startsWith(d.part + '/'))) {
  fresh(); goLive(); fire({ click: d.open }); if (!dialogs[d.part]) continue;
  fire({ click: p }); if (!dialogs[d.part]) { d.close = p; break; }
}

// ── what is not the interface, and what comes now and then ──
const skip = [], later = [];
for (const c of table.children) {
  const holder = parts[c.part]?.parent;
  if (holder && holder !== root) skip.push({ part: holder, why: `holds ${c.tag}: the scene, which the dump draws` });
  else skip.push({ part: c.part, why: `${c.tag} itself (it sits right in the page)` });
}
const whens = new Map(); for (const b of table.bindings) if (b.kind === 'when' && !whens.has(b.part)) whens.set(b.part, b.fn);
fresh(); const before = Object.fromEntries([...whens].map(([p, fn]) => [p, !!value(fn)])); goLive();
const after = Object.fromEntries([...whens].map(([p, fn]) => [p, !!value(fn)]));
for (const p of whens.keys()) {
  if (whens.has(parts[p]?.parent)) continue;
  if (live && before[p] && !after[p]) skip.push({ part: p, why: 'a <when> there only while the page loads' });
  else if (!after[p]) later.push({ part: p, why: 'a <when>: there now and then' });
}
for (const p of order) {
  const x = parts[p];
  if (x.component || x.kids || x.words || !x.events.length || /^(button|a|input|select|textarea|dialog)$/.test(x.tag) || skip.some((s) => s.part === p)) continue;
  if (x.events.every((e) => /^(pointer|touch|mouse|wheel|contextmenu|lostpointercapture|gotpointercapture)/.test(e))) skip.push({ part: p, why: 'empty: it only collects touches' });
}
for (const d of opened) later.push({ part: d.part, open: d.open, close: d.close ?? null, why: 'a <dialog>' + (d.close ? '' : ': nothing inside it closes it') });
later.sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part));
const pause = states.find((s) => s.scene) ?? null;
const pauseKey = pause && [pause.go, ...(pause.also ?? [])].find((g) => g.startsWith('key '))?.slice(4);

// the page's heading where it is worked out (<h1>{design.title}</h1>): its words as the page first shows them
let heading = null;
{ const h1 = order.find((p) => parts[p].tag === 'h1' && !parts[p].kids && !parts[p].written), said = h1 ? table.bindings.filter((b) => b.part === h1 && b.kind === 'text') : [];
  if (said.length === 1 && !said[0].rows) { fresh(); const v = value(said[0].fn); if (typeof v === 'string' && v.trim() && v !== '!') heading = { part: h1, words: v.trim() }; } }

const found = { root, heading, live, skip: skip.map((s) => ({ ...s, sel: sel(s.part) })), later: later.map((l) => ({ ...l, sel: sel(l.part) })),
  states, pause: pause ? { state: pause.name, sel: pause.go.startsWith('click ') ? pause.go.slice(6) : null, key: pauseKey ?? null } : null,
  tried: { clicks: clicks.length, keys } };
fs.writeFileSync(out, JSON.stringify(found, null, 1));
console.log(`page found: root ${root}; ${live ? `live by ${live.component}'s ${live.prop}${live.gone ? ` (${live.gone} goes)` : ''}` : 'no data-mode and no part that goes when a component calls back: live from the start'}; left out ${skip.map((s) => s.part).join(', ') || 'nothing'}; now and then ${later.map((l) => l.part + (l.open ? ` (opened by ${l.open}${l.close ? ', closed by ' + l.close : ''})` : '')).join(', ') || 'nothing'}; states (${clicks.length} clicks, ${keys.length} keys tried) ${states.map((s) => `${s.name} = ${s.go}`).join(', ') || 'none'}${pause ? `; the dump pauses with ${pause.go}` : ''}`);
