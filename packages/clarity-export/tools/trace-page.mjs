// The page's script (Experience.clarity, as component-of.mjs --page lifts it out, with its bindings) run here as the
// browser runs it, and written down: after each thing a person does (a key held and let go, a button, a touch on the
// scene, a drag, the window losing the focus or put away, time passing) every binding's value, what the page asked of
// the component in it (its controller: reset, trick, steer, release) and of the sound (set, silence), and the props it
// handed the component. The steps are written down too, so the page as js2gd carried it (page_auto.gd, run by
// clarity_page.gd) can be given the same ones and has to come to the same values (page_test.gd).
//   node --import ./tools/glue-register.mjs tools/trace-page.mjs <page.js> <page-bindings.json> <out.json>
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const [pageFile, tableFile, out = 'game/page-trace.json'] = process.argv.slice(2);
const table = JSON.parse(fs.readFileSync(tableFile, 'utf8'));

// ── what the browser gives the script ──
const calls = [];
const listeners = {};
const listen = (where) => ({
  addEventListener: (type, f) => (listeners[where + ':' + type] ??= []).push(f),
  removeEventListener: (type, f) => { const l = listeners[where + ':' + type]; if (l) { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); } },
});
let hidden = false;
const parts = {}, dialogs = {};
let exp = null;
const eventOf = (type, part, fields = {}) => {
  const target = part ? { part, tag: table.parts[part]?.tag ?? '', closest(sel) { return sel.split(',').some((s) => s.trim() === this.tag) ? this : null; }, setPointerCapture() {}, releasePointerCapture() {} } : null;
  const e = { type, key: '', repeat: false, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, clientX: 0, clientY: 0, button: 0, pointerId: 1, isPrimary: true, detail: 1, matches: false,
    target, currentTarget: target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
  return Object.assign(e, fields);
};
const closeDialog = (p) => { if (!p.open) return; p.open = false; delete dialogs[p.part]; const c = table.events.find((ev) => ev.part === p.part && ev.event === 'close'); if (c) exp[c.fn](eventOf('close', p.part)); };
globalThis.window = listen('window');
globalThis.document = { ...listen('document'), get hidden() { return hidden; }, documentElement: { lang: 'en' },
  querySelector(sel) {
    if (!sel.startsWith('.')) return null;
    const part = Object.keys(table.parts).find((p) => table.parts[p].classes.includes(sel.slice(1)));
    if (!part) return null;
    return (parts[part] ??= { part, open: false, showModal() { this.open = true; dialogs[part] = this; }, show() { this.showModal(); }, close() { closeDialog(this); } });
  } };
globalThis.matchMedia = (q) => ({ media: q, matches: false, addEventListener() {}, removeEventListener() {} });
// time: a clock of the test's own, as JS.manual in Godot
let now = 0; const waiting = [];
globalThis.setTimeout = (f, ms = 0) => { const h = { f, at: now + Math.max(ms, 0), cleared: false }; waiting.push(h); return h; };
globalThis.clearTimeout = (h) => { if (h) h.cleared = true; };
const advance = (ms) => { const until = now + ms; for (;;) { const due = waiting.filter((w) => !w.cleared && w.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = due.at; due.cleared = true; due.f(); } now = until; };

// the sound: what the page asks of it
const audio = { set(v) { calls.push(['audio.set', v]); }, silence() { calls.push(['audio.silence']); }, dispose() { calls.push(['audio.dispose']); }, update() {} };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-page-trace-'));
fs.writeFileSync(path.join(tmp, 'sound.mjs'), 'export function makeSkateSound(){ return globalThis.__audio }');
globalThis.__audio = audio;
fs.writeFileSync(path.join(tmp, 'page.mjs'), fs.readFileSync(pageFile, 'utf8').replace(/from\s*'\.\/sound\.js'/, `from ${JSON.stringify(pathToFileURL(path.join(tmp, 'sound.mjs')).href)}`));
const { Experience } = await import(pathToFileURL(path.join(tmp, 'page.mjs')).href);

// the component in the page (World): it hands the page its controller, and tells it what the ride does when the test says
let given = null;
const controller = { reset(a) { calls.push(['reset', a]); }, trick(n) { calls.push(['trick', n]); }, steer(v) { calls.push(['steer', v]); }, release() { calls.push(['release']); }, read() { return {}; } };
const child = table.children[0];
const world = { props(g) { given = g; }, mount() {}, cleanup() {} };

exp = Experience();
given = exp[child.fn]();
exp.mount();

// the steps: the same list goes to Godot
const RUN = { distance: 5, lap: 1, score: 0, auto: true, trick: '', label: '', next: 'gap', meters: 16, bail: false, grind: false };
const steps = [
  ['look'],
  ['press', 'as/foot/console/actions/pop', 'click'],                   // before the ride is there: nothing
  ['key', 'keydown', 'x'], ['key', 'keyup', 'x'],
  ['connect'], ['load', 'live'], ['status', { ...RUN }],
  ['key', 'keydown', 'ArrowLeft'], ['key', 'keydown', 'ArrowRight'], ['key', 'keyup', 'ArrowRight'], ['key', 'keyup', 'ArrowLeft'],
  ['key', 'keydown', 'ArrowLeft', { repeat: true }],
  ['key', 'keydown', ' '], ['key', 'keyup', ' '], ['status', { ...RUN, distance: 9, score: 120, trick: 'ollie', label: 'ollie', meters: 4 }],
  ['key', 'keydown', 'x'], ['status', { ...RUN, distance: 14.5, score: 340, trick: 'kickflip', label: 'flipland', next: 'rail', meters: 11 }],
  ['press', 'as/head/tools/sound', 'click'],
  ['press', 'as/head/tools/cam', 'click'], ['press', 'as/head/tools/cam', 'click'], ['key', 'keydown', 'c'],
  ['press', 'as/head/tools/pause', 'click'], ['press', 'as/foot/console/actions/pop', 'click'],
  ['press', 'as/head/tools/pause', 'click'], ['key', 'keydown', 'p'], ['key', 'keydown', 'p'],
  ['press', 'as/head/tools/locale', 'click'], ['status', { ...RUN, distance: 30, score: 1250, auto: false, label: 'rail', grind: true, next: 'gap', meters: 22 }],
  ['press', 'as/foot/console/actions/drive', 'click'], ['status', { ...RUN, auto: false }],
  ['press', 'as/foot/console/actions/arrows/button', 'pointerdown'], ['press', 'as/foot/console/actions/arrows/button', 'pointerup'], ['press', 'as/foot/console/actions/arrows/button', 'lostpointercapture'],
  ['press', 'as/foot/console/actions/arrows/button2', 'click', { detail: 0 }], ['time', 100], ['time', 200],
  ['press', 'as/foot/console/actions/flip', 'click'],
  ['screen', 'pointerdown', 600, 400], ['screen', 'pointerup', 604, 402],                  // a tap: ollie
  ['screen', 'pointerdown', 600, 400], ['screen', 'pointermove', 640, 405], ['screen', 'pointermove', 660, 404], ['screen', 'pointerup', 660, 404],       // a drag: carve
  ['screen', 'pointerdown', 600, 400], ['screen', 'pointermove', 602, 360], ['screen', 'pointerup', 602, 350],        // a swipe up: kickflip
  ['screen', 'pointerdown', 600, 400], ['screen', 'pointermove', 602, 360, { isPrimary: false }], ['screen', 'pointercancel', 602, 360],
  ['key', 'keydown', 'f'], ['key', 'keydown', 'ArrowRight'], ['blur'], ['key', 'keydown', 'Escape'],
  ['press', 'as/foot/console/options/focus', 'click'], ['press', 'as/restore/button', 'click'],
  ['press', 'as/foot/console/options/help', 'click'], ['key', 'keydown', ' '], ['screen', 'pointerdown', 600, 400], ['screen', 'pointerup', 600, 400], ['key', 'keydown', 'Escape'],
  ['key', 'keydown', 'i'], ['press', 'as/notes/div/button', 'click'],
  ['key', 'keydown', '?'], ['key', 'keydown', 'p'], ['press', 'as/notes/div/button', 'click'],
  ['key', 'keydown', 'm'], ['key', 'keydown', 'r'], ['key', 'keydown', 'r', { ctrlKey: true }],
  ['hidden', true], ['hidden', false],
  ['press', 'as/head/tools/locale', 'click'], ['status', { ...RUN, distance: 71.5, score: 9999, label: 'miss', bail: true }],
  ['status', { ...RUN, distance: 73, label: '' }], ['key', 'keydown', 'ArrowUp'], ['key', 'keydown', 'd'], ['key', 'keydown', 'a'], ['key', 'keyup', 'd'], ['key', 'keyup', 'a'],
  ['load', 'still'], ['press', 'as/foot/console/actions/pop', 'click'],
];
const press = (part, type, fields = {}) => { for (const ev of table.events) if (ev.part === part && ev.event === type) exp[ev.fn](eventOf(type, part, fields)); };
const look = () => ({ bindings: Object.fromEntries(table.bindings.map((b) => [b.fn, exp[b.fn]()])), props: JSON.parse(JSON.stringify(exp[child.fn]().settings)), open: Object.keys(dialogs) });
const record = [];
for (const s of steps) {
  const from = calls.length;
  switch (s[0]) {
    case 'look': break;
    case 'connect': given.onConnect(controller); break;
    case 'load': given.onLoad(s[1]); break;
    case 'status': given.onStatus(s[1]); break;
    case 'press': press(s[1], s[2], s[3]); break;
    case 'key': { const e = eventOf(s[1], '', { key: s[2], ...(s[3] ?? {}) }); for (const f of [...(listeners['window:' + s[1]] ?? [])]) f(e); if (s[1] === 'keydown' && s[2] === 'Escape' && !e.defaultPrevented) for (const p of Object.values(dialogs)) closeDialog(p); break; }
    case 'screen': if (Object.keys(dialogs).length) break; press('as/touch', s[1], { clientX: s[2], clientY: s[3], ...(s[4] ?? {}) }); break;
    case 'blur': for (const f of [...(listeners['window:blur'] ?? [])]) f(eventOf('blur', '')); break;
    case 'hidden': hidden = s[1]; for (const f of [...(listeners['document:visibilitychange'] ?? [])]) f(eventOf('visibilitychange', '')); break;
    case 'time': advance(s[1]); break;
  }
  record.push({ step: s, calls: calls.slice(from), ...look() });
}
exp.cleanup();
fs.writeFileSync(out, JSON.stringify({ steps: record }));
const changes = record.reduce((n, r, i) => n + (i && JSON.stringify(r.bindings) !== JSON.stringify(record[i - 1].bindings) ? 1 : 0), 0);
console.log(`page: ${steps.length} steps, ${calls.length} calls to the component and the sound, ${table.bindings.length} bindings (changed after ${changes} steps), dialog opened ${record.filter((r, i) => r.open.length && !(record[i - 1]?.open.length)).length} times`);
fs.rmSync(tmp, { recursive: true });
