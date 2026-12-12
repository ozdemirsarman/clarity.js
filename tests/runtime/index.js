/**
 * Runtime regression suite — compiles .clarity source, executes the output in
 * jsdom and asserts on DOM / behaviour. Every bug fixed in the 0.10 round has a
 * test here (the test name starts with its tracking id).
 *
 * Tests run sequentially (they share one jsdom document).
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  installDOM, uninstallDOM, asyncErrors, load, render, container, flush, tick, click, input,
  assert, assertEqual, assertThrows, SRC, RUNTIME_URL, writeTmp,
} from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SVG_NS = 'http://www.w3.org/2000/svg';
const XHTML_NS = 'http://www.w3.org/1999/xhtml';

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

let R; // runtime module (shared instance with compiled components)

/** Compile in a child process so a compiler hang/OOM cannot take the suite down. */
function compileIsolated(source, timeoutMs = 8000) {
  const script = `
    import { compile } from ${JSON.stringify(pathToFileURL(path.join(SRC, 'index.js')).href)};
    let src = ''; process.stdin.on('data', d => src += d);
    process.stdin.on('end', () => {
      try { compile(src); process.stdout.write('OK'); }
      catch (e) { process.stdout.write('ERR:' + e.message); }
    });`;
  const r = spawnSync(process.execPath, ['--max-old-space-size=256', '--input-type=module', '-e', script], {
    input: source, timeout: timeoutMs, encoding: 'utf8',
  });
  if (r.error?.code === 'ETIMEDOUT' || r.signal) return { hang: true, out: r.stdout ?? '' };
  return { hang: false, out: r.stdout ?? '', err: r.stderr };
}

// ═════════════════════════════════════════════════════════════════════════════
// Smoke — the harness itself
// ═════════════════════════════════════════════════════════════════════════════

t('harness: counter compiles, mounts and reacts to clicks', async () => {
  const r = await render(`component Counter() { state count = 0
    render { <div><span id="v">{ count }</span><button on:click={ count++ }>+</button></div> } }`);
  assertEqual(r.$('#v').textContent, '0');
  click(r.$('button')); await flush();
  assertEqual(r.$('#v').textContent, '1');
  r.unmount();
  assertEqual(r.app.innerHTML, '');
});

// ═════════════════════════════════════════════════════════════════════════════
// P0 — correctness / crash
// ═════════════════════════════════════════════════════════════════════════════

t('B1: spread call arguments compile (no compiler hang) and run', async () => {
  const src = `component M() { state xs = [3, 9, 4]
    render { <p>{ Math.max(...xs) }</p> } }`;
  const iso = compileIsolated(src);
  assert(!iso.hang, 'compiler hung / ran out of memory');
  assert(iso.out === 'OK', 'compile failed: ' + iso.out);
  const r = await render(src);
  assertEqual(r.text(), '9');
});

t('B1: async arrow arguments compile (no compiler hang)', async () => {
  const src = `component M() { state v = 0
    onMount { Promise.resolve(2).then(async (x) => { v = await Promise.resolve(x * 21) }) }
    render { <p>{ v }</p> } }`;
  const iso = compileIsolated(src);
  assert(!iso.hang, 'compiler hung / ran out of memory');
  assert(iso.out === 'OK', 'compile failed: ' + iso.out);
  const r = await render(src);
  await flush(); await flush();
  assertEqual(r.text(), '42');
});

t('B1: unknown token in an expression throws a ParseError with line/col', async () => {
  const src = `component M() {
  state a = 1
  render { <p>{ a @ 2 }</p> } }`;
  const iso = compileIsolated(src);
  assert(!iso.hang, 'compiler hung');
  assert(iso.out.startsWith('ERR:'), 'expected a compile error, got: ' + iso.out);
  assert(/Line 3/.test(iso.out), 'error should point at line 3: ' + iso.out);
});

t('B2: regex literals compile and run', async () => {
  const r = await render(`component M() { state s = "a-b-c"
    computed t = s.replace(/-/g, " ")
    render { <p>{ t }</p> } }`);
  assertEqual(r.text(), 'a b c');
});

t('B2: compound assignment operators (*=, /=, **=, ||=, ??=)', async () => {
  const r = await render(`component M() { state n = 2
    state u = null
    render { <div><b>{ n }</b><i>{ u }</i>
      <button id="m" on:click={ n *= 3 }>m</button>
      <button id="d" on:click={ n /= 2 }>d</button>
      <button id="p" on:click={ n **= 2 }>p</button>
      <button id="q" on:click={ u ??= "set" }>q</button></div> } }`);
  click(r.$('#m')); await flush(); assertEqual(r.$('b').textContent, '6');
  click(r.$('#d')); await flush(); assertEqual(r.$('b').textContent, '3');
  click(r.$('#p')); await flush(); assertEqual(r.$('b').textContent, '9');
  click(r.$('#q')); await flush(); assertEqual(r.$('i').textContent, 'set');
});

t('B2: ?? , ?. and typeof read signals correctly', async () => {
  const r = await render(`component M() { state u = null
    state n = 1
    render { <div><a>{ u ?? "anon" }</a><b>{ u?.name ?? "-" }</b><i>{ typeof n }</i>
      <button on:click={ u = { name: "Ada" } }>x</button></div> } }`);
  assertEqual(r.$('a').textContent, 'anon');
  assertEqual(r.$('b').textContent, '-');
  assertEqual(r.$('i').textContent, 'number');
  click(r.$('button')); await flush();
  assertEqual(r.$('b').textContent, 'Ada');
  assertEqual(r.$('a').textContent, '[object Object]');
});

t('B2: invalid JS in an expression is a compile error, not silent null', async () => {
  await assertThrows(() => load(`component M() { state a = 1
    render { <p>{ a + }</p> } }`), /Line 2/);
});

t('B2: statements in action bodies (for-of, try/catch, switch) compile and run', async () => {
  const r = await render(`component M() { state t = 0
    state e = ""
    action sum(xs) { for (const x of xs) { t = t + x } }
    action bad() { try { JSON.parse("{") } catch (err) { e = "caught" } }
    render { <div><b>{ t }</b><i>{ e }</i>
      <button id="s" on:click={ sum([1, 2, 3]) }>s</button>
      <button id="b" on:click={ bad() }>b</button></div> } }`);
  click(r.$('#s')); await flush(); assertEqual(r.$('b').textContent, '6');
  click(r.$('#b')); await flush(); assertEqual(r.$('i').textContent, 'caught');
});

t('B3: computed passed as a prop renders its value (not [object Object])', async () => {
  const r = await render(`component Child(v) { render { <b>{ v }</b> } }
component P() { state n = 2
  computed doubled = n * 2
  render { <div><Child v={doubled} /><Child v={n + 1} /><button on:click={ n++ }>+</button></div> } }`);
  assertEqual(r.$$('b').map(b => b.textContent).join(','), '4,3');
  click(r.$('button')); await flush();
  assertEqual(r.$$('b').map(b => b.textContent).join(','), '6,4');
});

t('B4: SVG elements are created in the SVG namespace with class attributes', async () => {
  const r = await render(`component Dot(x) { render { <circle class="dot" cx={x} cy="5" r="3" /> } }
component S() { render { <svg viewBox="0 0 10 10" class="chart"><g><Dot x={4} /><path class="p" d="M0 0L10 10" /></g>
  <foreignObject><div class="html">hi</div></foreignObject></svg> } }`);
  const svg = r.$('svg');
  assertEqual(svg.namespaceURI, SVG_NS, 'svg ns');
  assertEqual(svg.getAttribute('class'), 'chart');
  assertEqual(r.$('path').namespaceURI, SVG_NS, 'path ns');
  assertEqual(r.$('path').getAttribute('class'), 'p');
  const c = r.$('circle');
  assertEqual(c.namespaceURI, SVG_NS, 'component-root circle ns');
  assertEqual(c.getAttribute('class'), 'dot');
  assertEqual(c.getAttribute('cx'), '4');
  assertEqual(r.$('div.html').namespaceURI, XHTML_NS, 'foreignObject switches back to HTML');
});

t('B10: explicit sig.get() in an effect is not doubled', async () => {
  const logs = [];
  globalThis.__log = (v) => logs.push(v);
  const r = await render(`component T() { state todos = [1]
    effect on(todos) { __log(JSON.stringify(todos.get())) }
    render { <button on:click={ todos = [...todos, 2] }>x</button> } }`);
  click(r.$('button')); await flush();
  assertEqual(logs.join('|'), '[1]|[1,2]');
  delete globalThis.__log;
});

t('B10: examples/todo.clarity mounts and works', async () => {
  const src = fs.readFileSync(path.join(ROOT, 'examples/todo.clarity'), 'utf8');
  const store = {};
  const ls = globalThis.localStorage;
  ls.clear();
  const r = await render(src, { filename: 'todo.clarity' });
  assert(r.$('input'), 'todo input rendered');
  void store;
});

t('B11: arrow-function and function-reference event handlers are invoked with the event', async () => {
  const r = await render(`component H() { state n = 0
    state last = ""
    action bump(e) { n = n + 10
      last = e.type }
    render { <div><button id="a" on:click={ (e) => n++ }>a</button>
      <button id="r" on:click={ bump }>r</button>
      <button id="f" on:click={ function (e) { last = "fn:" + e.type } }>f</button>
      <span id="o">{ n }</span><i>{ last }</i></div> } }`);
  click(r.$('#a')); await flush(); assertEqual(r.$('#o').textContent, '1');
  click(r.$('#r')); await flush(); assertEqual(r.$('#o').textContent, '11');
  assertEqual(r.$('i').textContent, 'click');
  click(r.$('#f')); await flush(); assertEqual(r.$('i').textContent, 'fn:click');
});

t('B12: local variables in actions are not rewritten to signal .set()', async () => {
  const r = await render(`component A() { state total = 0
    ai:actionable [add]
    action add(x) { let s = 0
      s = s + x
      s += 1
      const items = [s]
      total = items[0] }
    render { <div id="o">{ total }</div> } }`);
  r.app.firstElementChild.__clarity_ai__.act('add', 5);
  await flush();
  assertEqual(r.text(), '6');
});

t('B12: arrow params and inner declarations shadow component signals', async () => {
  const r = await render(`component A() { state x = 100
    state out = 0
    action run() { const f = (x) => { x = x + 1; return x }
      out = f(1) }
    render { <div><b>{ x }</b><i>{ out }</i><button on:click={ run() }>r</button></div> } }`);
  click(r.$('button')); await flush();
  assertEqual(r.$('b').textContent, '100', 'outer signal untouched');
  assertEqual(r.$('i').textContent, '2');
});

t('B12(a): calling methods on an object held in state unwraps the signal', async () => {
  const r = await render(`component A() { state plate = null
    state seed = 0
    state stops = []
    onMount { plate = { setSeed(s) { seed = s } }
      stops = [() => { seed = seed + 100 }] }
    render { <div><b>{ seed }</b>
      <button id="s" on:click={ plate && plate.setSeed(7) }>s</button>
      <button id="f" on:click={ stops.forEach(f => f()) }>f</button></div> } }`);
  click(r.$('#s')); await flush(); assertEqual(r.$('b').textContent, '7');
  click(r.$('#f')); await flush(); assertEqual(r.$('b').textContent, '107');
});

t('B12(a): signal methods with ambiguous names (Map#get/set) on state values', async () => {
  const r = await render(`component A() { state m = new Map([["k", 1]])
    render { <div><b>{ m.get("k") }</b></div> } }`);
  assertEqual(r.$('b').textContent, '1');
});

t('JSX whitespace: single spaces between expressions and inline elements are kept', async () => {
  const r = await render(`component A() { state items = [{ t: "Alpha" }]
    render { <ul><list items={items}><li>{ item.t } <span>x</span></li></list>
      <p>Hello, <b>world</b> and {"you"}!</p>
      <p>
        Line one
        <em>two</em>
      </p></ul> } }`);
  assertEqual(r.$('li').textContent, 'Alpha x');
  assertEqual(r.$$('p')[0].textContent, 'Hello, world and you!');
  assertEqual(r.$$('p')[1].textContent, 'Line one two');
});

t('B20: state initialised from a signal prop stores the value, not the signal', async () => {
  const r = await render(`component Child(initial) { state c = initial
    render { <div><b>{ c }</b><button on:click={ c = c + 1 }>+</button></div> } }
component P() { state n = 5
  render { <div><Child initial={n} /><i>{ n }</i></div> } }`);
  assertEqual(r.$('b').textContent, '5');
  click(r.$('button')); await flush();
  assertEqual(r.$('b').textContent, '6');
  assertEqual(r.$('i').textContent, '5', 'parent state untouched');
});

t('B21: void elements without "/>" do not swallow their siblings', async () => {
  const r = await render(`component V() { render { <div><input type="text"><br><img src="a.png"><p id="after">x</p></div> } }`);
  const div = r.$('div');
  assertEqual([...div.children].map(c => c.tagName).join(','), 'INPUT,BR,IMG,P');
  assert(!r.$('input').firstChild, 'input has no children');
});

t('B22: mismatched closing tags are a compile error', async () => {
  await assertThrows(() => load(`component A() { render { <div><span>x</div></span> } }`), /Mismatched closing tag <\/div>/);
  await assertThrows(() => load(`component A() { render { <div><p>x</div> } }`), /Mismatched closing tag/);
});

t("B24: JSX text with apostrophes, URLs and entities renders verbatim", async () => {
  const r = await render(`component T() { render { <div><p>Don't panic</p><p>Visit https://clarity-js.com today</p><p>&copy; 2026 &mdash; x &#8226; &lt;tag&gt;</p></div> } }`);
  const ps = r.$$('p').map(p => p.textContent);
  assertEqual(ps[0], "Don't panic");
  assertEqual(ps[1], 'Visit https://clarity-js.com today');
  assertEqual(ps[2], '© 2026 — x • <tag>');
});

t('B24: JSX comments and HTML comments render nothing', async () => {
  const r = await render(`component T() { render { <p>a{/* note */}<!-- html -->b</p> } }`);
  assertEqual(r.$('p').textContent, 'ab');
});

t('B29: default imports and aliased named imports', async () => {
  const url = writeTmp('helper.mjs', 'export default function fmt(x) { return "<" + x + ">"; }\nexport const up = (s) => s.toUpperCase();\n');
  const r = await render(`import fmt, { up as upper } from "${url}"
component I() { state s = "hi"
  render { <p>{ fmt(upper(s)) }</p> } }`);
  assertEqual(r.$('p').textContent, '<HI>');
});

t('B30: template literal interpolations may contain braces and nested templates', async () => {
  const r = await render("component A() { state n = 2\n  state o = { a: 1 }\n  render { <div><p>{ `v=${ n > 0 ? `pos${n}` : 'neg' }` }</p><i>{ `x ${ JSON.stringify({ a: o.a }) }` }</i></div> } }");
  assertEqual(r.$('p').textContent, 'v=pos2');
  assertEqual(r.$('i').textContent, 'x {"a":1}');
});

t('B31: generic components with dotted constraints parse', async () => {
  const { mod } = await load(`component L<T extends Foo.Bar, U = string>(items: Array<T>) { render { <p>{ items.length }</p> } }`);
  assertEqual(typeof mod.L, 'function');
});

t('component body: const/function declarations and auto-tracking effect { }', async () => {
  globalThis.__runs = 0;
  const r = await render(`component A() { state n = 1
  const double = (x) => x * 2
  function label(v) { return "n=" + v }
  effect { __runs++; void n }
  render { <div><p>{ label(double(n)) }</p><button on:click={ n++ }>+</button></div> } }`);
  assertEqual(r.$('p').textContent, 'n=2');
  click(r.$('button')); await flush();
  assertEqual(r.$('p').textContent, 'n=4');
  assertEqual(globalThis.__runs, 2, 'auto effect re-ran on change');
  delete globalThis.__runs;
});

t('effect on(deps): body reads are untracked (no accidental loops)', async () => {
  const r = await render(`component A() { state a = 0
  state b = 0
  state log = 0
  effect on(a) { log = log + 1
    void b }
  render { <div><i>{ log }</i><button id="a" on:click={ a++ }>a</button><button id="b" on:click={ b++ }>b</button></div> } }`);
  assertEqual(r.$('i').textContent, '1');
  click(r.$('#b')); await flush();
  assertEqual(r.$('i').textContent, '1', 'b is not a dependency');
  click(r.$('#a')); await flush();
  assertEqual(r.$('i').textContent, '2');
});

t('onMount may return a cleanup function', async () => {
  globalThis.__ev = [];
  const r = await render(`component A() { onMount { __ev.push("m"); return () => __ev.push("c") }
  render { <p>x</p> } }`);
  r.unmount();
  assertEqual(globalThis.__ev.join(','), 'm,c');
  delete globalThis.__ev;
});

t('null/undefined interpolations render nothing; Nodes are inserted', async () => {
  const r = await render(`component A() { state u = undefined
  state z = null
  render { <p>[{ u }{ z }]{ document.createElement("hr") }</p> } }`);
  assertEqual(r.$('p').textContent, '[]');
  assert(r.$('p hr'), 'node value inserted as a node');
});

t('secure build: forbidden state referenced in render is blocked (ESTree AST)', async () => {
  const { compile } = await import('../../src/index.js');
  let err = null;
  try {
    compile(`component D() { state key = "sk-1"
      ai:forbidden [key]
      render { <p>{ key.slice(0, 2) }</p> } }`, { secure: true });
  } catch (e) { err = e; }
  assert(err && /ai:forbidden 'key' is used in render/.test(err.message), 'secure lint must block: ' + err?.message);
});

t('B28: dynamic and static href/src values are sanitised (javascript: blocked)', async () => {
  const orig = console.warn; console.warn = () => {};
  try {
    const r = await render(`component A(u) { state s = "javascript:alert(1)"
      render { <div><a id="p" href={ u }>p</a><a id="s" href={ s }>s</a><a id="l" href="javascript:alert(2)">l</a><img src={ "data:text/html,x" } /><a id="ok" href={ "/fine" }>ok</a></div> } }`,
      { props: { u: 'javascript:alert(1)' } });
    assertEqual(r.$('#p').getAttribute('href'), '', 'prop value');
    assertEqual(r.$('#s').getAttribute('href'), '', 'state value');
    assertEqual(r.$('#l').getAttribute('href'), '', 'static literal');
    assertEqual(r.$('img').getAttribute('src'), '', 'data: URL in src');
    assertEqual(r.$('#ok').getAttribute('href'), '/fine');
  } finally { console.warn = orig; }
});

t('B33: value/checked are set as DOM properties and stay in sync', async () => {
  const r = await render(`component A() { state v = "x"
    state on = false
    render { <div><input id="i" value={ v } /><input id="c" type="checkbox" checked={ on } />
      <button on:click={ v = "reset", on = true }>b</button></div> } }`);
  const i = r.$('#i'), c = r.$('#c');
  assertEqual(i.value, 'x');
  i.value = 'typed';
  click(r.$('button')); await flush();
  assertEqual(i.value, 'reset', 'value property updated after user typed');
  assertEqual(c.checked, true, 'checked property');
});

t("B37: act() rejects names inherited from Object.prototype", async () => {
  const r = await render(`component A() { state n = 0
    action inc() { n++ }
    ai:actionable [inc]
    render { <p>{ n }</p> } }`);
  const contract = r.app.firstElementChild.__clarity_ai__;
  for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    await assertThrows(() => contract.act(name), /Unknown action/, `act('${name}') must be rejected`);
  }
  contract.act('inc'); await flush();
  assertEqual(r.$('p').textContent, '1');
});

t('B14: multiple ai:* declarations are merged', async () => {
  const r = await render(`component A() { state a = 1
    state b = 2
    state c = 3
    ai:forbidden [a]
    ai:forbidden [b]
    ai:readable [c]
    ai:actionable [peekB]
    action peekB() { return b }
    render { <p>x</p> } }`);
  const k = r.app.firstElementChild.__clarity_ai__;
  assertEqual(k.forbidden.join(','), 'a,b');
  await assertThrows(() => k.act('peekB'), /Forbidden/, 'second ai:forbidden line is enforced');
  assertEqual(k.read('c'), 3);
});

t('B14: ai:readable member paths expose only the field', async () => {
  const r = await render(`component A() { state user = { name: "Ada", ssn: "123-45" }
    ai:readable [user.name]
    render { <p>x</p> } }`);
  const k = r.app.firstElementChild.__clarity_ai__;
  assertEqual(k.read('user.name'), 'Ada');
  const snap = k.snapshot();
  assertEqual(JSON.stringify(snap), '{"user.name":"Ada"}');
  await assertThrows(() => k.read('user'), /Forbidden/, 'the whole object is not readable');
});

t('B14: readable ∩ forbidden is a compile error (incl. member paths)', async () => {
  await assertThrows(() => load(`component A() { state k = 1
    ai:readable [k]
    ai:forbidden [k]
    render { <p>x</p> } }`), /declared ai:readable but also ai:forbidden/);
  await assertThrows(() => load(`component A() { state user = {}
    ai:readable [user]
    ai:forbidden [user.ssn]
    render { <p>x</p> } }`), /exposes ai:forbidden 'user.ssn'/);
});

t('B14: computeds derived from forbidden state are tainted', async () => {
  await assertThrows(() => load(`component A() { state card = "4111111111111111"
    computed last4 = card.slice(-4)
    ai:forbidden [card]
    ai:readable [last4]
    render { <p>x</p> } }`), /derived from ai:forbidden/);
  const r = await render(`component A() { state card = "4111111111111111"
    computed last4 = card.slice(-4)
    computed shout = last4 + "!"
    ai:forbidden [card]
    ai:actionable [leak]
    action leak() { return shout }
    render { <p>{ last4 }</p> } }`);
  assertEqual(r.$('p').textContent, '1111', 'app itself can still read it');
  const k = r.app.firstElementChild.__clarity_ai__;
  assert(k.forbidden.includes('last4') && k.forbidden.includes('shout'), 'derived names listed as forbidden');
  await assertThrows(() => k.act('leak'), /Forbidden/);
});

t('B15: async actions cannot read forbidden state after an await', async () => {
  const r = await render(`component A() { state secret = "s3cr3t"
    ai:forbidden [secret]
    ai:actionable [leak]
    action async leak() { await Promise.resolve(); return secret }
    render { <p>x</p> } }`);
  const k = r.app.firstElementChild.__clarity_ai__;
  let err = null;
  try { await k.act('leak'); } catch (e) { err = e; }
  assert(err && err.name === 'ClarityAIForbiddenError', 'rejected with ClarityAIForbiddenError, got ' + err);
});

t("B15: agent actions do not make the app's own render effects throw", async () => {
  const r = await render(`component A() { state count = 0
    state apiKey = "abcd"
    ai:forbidden [apiKey]
    ai:actionable [inc]
    action inc() { count = count + 1 }
    render { <p>{ count + apiKey.length }</p> } }`);
  assertEqual(r.$('p').textContent, '4');
  r.app.firstElementChild.__clarity_ai__.act('inc');
  await flush();
  assertEqual(r.$('p').textContent, '5');
});

t('B26: `}` inside CSS strings/comments does not end the style block', async () => {
  const r = await render(`component A() { style { .x::before { content: "}"; color: red } /* } */ .y { color: blue } }
    render { <div><p class="x">x</p><p class="y">y</p></div> } }`);
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n');
  assert(/content: "\}"/.test(css), 'string kept intact');
  assertEqual(getComputedStyle(r.$('.y')).color, 'rgb(0, 0, 255)', '.y rule applied (and scoped)');
});

t('B26: @keyframes steps are not scoped; rules after them are', async () => {
  const { code } = await load(`component K() { style { @keyframes spin { from { opacity: 0 } 50% { opacity: .5 } to { opacity: 1 } } .after { color: red } }
    render { <div class="after">x</div> } }`);
  const css = JSON.parse(code.match(/_css\('[^']+', ("(?:[^"\\]|\\.)*")\);/)[1]);
  assert(/@keyframes spin \{ from \{ opacity: 0 \} 50% \{/.test(css), 'keyframe selectors untouched: ' + css);
  assert(/\.after:is\((\._c-K[\w-]*), \1 \*\)/.test(css), 'rule after @keyframes scoped: ' + css);
  const { scopeCSS } = await import('../../src/scoped-css.js');
  const attrCss = scopeCSS('@keyframes k { from { a: 1 } } .after { b: 2 }', 'abc123');
  assert(/from \{ a: 1 \}/.test(attrCss) && /\.after:is\(\[data-c-abc123\], \[data-c-abc123\] \*\)/.test(attrCss), 'scoped-css.js: ' + attrCss);
});

t('B27: scoped selectors match the component root itself; reactive class keeps the scope class', async () => {
  const r = await render(`component C() { state on = false
    style { .card { color: red } .on { font-weight: 700 } }
    render { <div class={ on ? "card on" : "card" }><button on:click={ on = !on }>t</button></div> } }`);
  const root = r.app.firstElementChild;
  assertEqual(getComputedStyle(root).color, 'rgb(255, 0, 0)', '.card matches the root');
  click(r.$('button')); await flush();
  assert([...root.classList].some(c => c.startsWith('_c-C')), 'scope class survives reactive class updates: ' + root.className);
  assert(root.classList.contains('on'));
  assertEqual(getComputedStyle(root).fontWeight, '700');
});

t('B27: same component name in two files gets distinct scopes (no style leaks)', async () => {
  const a = await load(`component Card() { style { p { color: red } } render { <div class="a"><p>a</p></div> } }`, { filename: '/app/a/Card.clarity' });
  const b = await load(`component Card() { style { p { color: blue } } render { <div class="b"><p>b</p></div> } }`, { filename: '/app/b/Card.clarity' });
  const app = container();
  const host1 = document.createElement('div'); const host2 = document.createElement('div');
  app.append(host1, host2);
  R.mount(a.mod.Card, host1); R.mount(b.mod.Card, host2);
  assert(host1.firstElementChild.className !== host2.firstElementChild.className, 'distinct scope classes');
  assertEqual(getComputedStyle(host1.querySelector('p')).color, 'rgb(255, 0, 0)');
  assertEqual(getComputedStyle(host2.querySelector('p')).color, 'rgb(0, 0, 255)');
});

t('extractStyles keeps <style> elements inside render markup', async () => {
  const { extractStyles } = await import('../../src/scoped-css.js');
  const src = 'component A() { render { <div><style>{".x{}"}</style></div> } }\n<style scoped>\nh1 { color: red }\n</style>';
  const r = extractStyles(src, '/x/A.clarity');
  assert(r.source.includes('<style>{".x{}"}</style>'), 'inline <style> element kept');
  assert(/h1 \{ color: red \}/.test(r.scoped), 'top-level block extracted');
  assertEqual(r.source.split('\n').length, src.split('\n').length, 'line numbers preserved');
});

t('<style scoped> (plugins): root element carries data-c-<id> and rules are scoped', async () => {
  const { extractStyles, scopeCSS } = await import('../../src/scoped-css.js');
  const raw = 'component S() { render { <section><h1>t</h1></section> } }\n<style scoped>\nh1 { color: green }\n</style>';
  const { scoped, scopeId, source } = extractStyles(raw, '/x/S.clarity');
  const { mod } = await load(source, { scopeId });
  const style = document.createElement('style'); style.textContent = scopeCSS(scoped, scopeId); document.head.appendChild(style);
  const app = container();
  R.mount(mod.S, app);
  assert(app.firstElementChild.hasAttribute('data-c-' + scopeId), 'root has data-c attribute');
  assertEqual(getComputedStyle(app.querySelector('h1')).color, 'rgb(0, 128, 0)');
  style.remove();
});

t('B32: <Link> — clean href, kept classes, aria-current, reactive to, pushState navigation', async () => {
  const Router = await import('../../src/router.js');
  Router.navigate('/');
  await flush();
  const r = await render(`component N() { state id = 1
    render { <nav><Link to="/docs" class="nav-link" title="Docs">Docs</Link>
      <Link to={ "/users/" + id } id="u">User</Link>
      <Link to="/docs#api" id="h">API</Link>
      <Link to="https://example.com" id="x">ext</Link>
      <button on:click={ id++ }>n</button></nav> } }`);
  const docs = r.$('a.nav-link');
  assertEqual(docs.getAttribute('href'), '/docs');
  assertEqual(docs.getAttribute('title'), 'Docs');
  assert(!docs.hasAttribute('aria-current'), 'inactive link has no aria-current');
  assertEqual(r.$('#u').getAttribute('href'), '/users/1');
  click(r.$('button')); await flush();
  assertEqual(r.$('#u').getAttribute('href'), '/users/2', 'reactive to');
  assertEqual(r.$('#h').getAttribute('href'), '/docs#api');
  assertEqual(r.$('#x').getAttribute('href'), 'https://example.com');
  click(docs); await flush(); await flush();
  assertEqual(location.pathname, '/docs');
  assertEqual(docs.getAttribute('aria-current'), 'page');
  assert(docs.classList.contains('nav-link') && docs.classList.contains('clarity-link-active'), 'base + active classes');
  assertEqual(r.$('#h').getAttribute('aria-current'), 'page', 'hash ignored for matching');
  // Malformed escapes must not throw (URIError)
  const bad = Router.Link({ to: '/%E0%A4%A', children: ['x'] });
  assertEqual(bad.getAttribute('href'), '/%E0%A4%A');
  Router.navigate('/');
});

t('CLI build writes the runtime (and router) next to the output; output runs', async () => {
  const os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-cli-'));
  fs.writeFileSync(path.join(dir, 'Badge.clarity'), 'component Badge(label) { render { <b>{ label }</b> } }');
  fs.writeFileSync(path.join(dir, 'App.clarity'), `import { Badge } from './Badge.clarity'
component App() { state n = 1
  render { <div><Badge label={ "n=" + n } /><Link to="/x">x</Link></div> } }`);
  const r = spawnSync(process.execPath, [path.join(SRC, 'cli.js'), 'build', dir], { encoding: 'utf8', timeout: 30000 });
  assertEqual(r.status, 0, 'cli exit code: ' + r.stderr);
  for (const f of ['App.js', 'Badge.js', 'clarity-runtime.js', 'clarity-router.js']) {
    assert(fs.existsSync(path.join(dir, f)), f + ' written');
  }
  const mod = await import(pathToFileURL(path.join(dir, 'App.js')).href);
  const RT = await import(pathToFileURL(path.join(dir, 'clarity-runtime.js')).href);
  const app = container();
  RT.mount(mod.App, app);
  assertEqual(app.querySelector('b').textContent, 'n=1');
  assertEqual(app.querySelector('a').getAttribute('href'), '/x');
});

t('DSL keywords are ordinary identifiers outside declaration position', async () => {
  const r = await render(`component C(data) { const state = "s"
    state k = "key"
    computed obj = ({ [k]: data.x, action: "a" })
    render { <p>{ state }{ data.x }{ obj.key }{ obj.action }</p> } }`, { props: { data: { x: 1 } } });
  assertEqual(r.$('p').textContent, 's11a');
});

t('parenthesised top-level expressions (state init, attributes, handlers)', async () => {
  const r = await render(`component P() { state n = (1 + 2)
    render { <div title={ ("t" + n) }><b>{ (n) }</b><button on:click={ (n = n * 2) }>x</button></div> } }`);
  assertEqual(r.$('b').textContent, '3');
  assertEqual(r.$('div').getAttribute('title'), 't3');
  click(r.$('button')); await flush();
  assertEqual(r.$('b').textContent, '6');
});

t('optional semicolons and HTML-style unquoted attribute values', async () => {
  const r = await render(`component S() { state n = 1;
    computed d = n * 2;
    ai:readable [n];
    render { <div><input type=text maxlength=5 /><b>{ d }</b></div> }; };`);
  assertEqual(r.$('input').getAttribute('type'), 'text');
  assertEqual(r.$('input').getAttribute('maxlength'), '5');
  assertEqual(r.$('b').textContent, '2');
});

// ═════════════════════════════════════════════════════════════════════════════
// P1 — control flow & lifecycle
// ═════════════════════════════════════════════════════════════════════════════

t('B5: unkeyed list updates existing rows (no stale data after delete)', async () => {
  const r = await render(`component L() { state items = ["a", "b", "c"]
    render { <div><ul><list items={items}><li>{ item }</li></list></ul>
      <button on:click={ items = items.filter(x => x !== "b") }>d</button></div> } }`);
  assertEqual(r.$('ul').textContent, 'abc');
  click(r.$('button')); await flush();
  assertEqual(r.$('ul').textContent, 'ac');
});

t('B6: keyed list moves, prepends and updates rows in place', async () => {
  const r = await render(`component L() { state items = [{id:1,t:"a"},{id:2,t:"b"},{id:3,t:"c"}]
    render { <div><ul><list items={items} key="id"><li>{ item.t }</li></list></ul>
      <button id="rev" on:click={ items = [...items].reverse() }>r</button>
      <button id="pre" on:click={ items = [{id:9,t:"z"}, ...items] }>p</button>
      <button id="upd" on:click={ items = items.map(x => x.id === 1 ? {id:1,t:"A!"} : x) }>u</button></div> } }`);
  const ul = () => r.$('ul').textContent;
  const liFor = (txt) => r.$$('li').find(li => li.textContent === txt);
  const nodeA = liFor('a');
  click(r.$('#rev')); await flush(); assertEqual(ul(), 'cba', 'reverse');
  assert(liFor('a') === nodeA, 'row node reused on move');
  click(r.$('#pre')); await flush(); assertEqual(ul(), 'zcba', 'prepend');
  click(r.$('#upd')); await flush(); assertEqual(ul(), 'zcbA!', 'update in place');
  assert(liFor('A!') === nodeA, 'same key keeps its DOM node');
});

t('B7: list items expression may call methods on signals', async () => {
  const r = await render(`component L() { state todos = [{t:"a",done:true},{t:"b",done:false}]
    render { <div><ul><list items={ todos.filter(t => !t.done) }><li>{ item.t }</li></list></ul>
      <button on:click={ todos = [...todos, {t:"c",done:false}] }>+</button></div> } }`);
  assertEqual(r.$('ul').textContent, 'b');
  click(r.$('button')); await flush();
  assertEqual(r.$('ul').textContent, 'bc');
});

t('list: custom item/index names via as= and index=', async () => {
  const r = await render(`component L() { state xs = ["p", "q"]
    render { <ol><list items={xs} as="x" index="i"><li>{ i }:{ x }</li></list></ol> } }`);
  assertEqual(r.$('ol').textContent, '0:p1:q');
});

t('B8: effects inside <when> are disposed when the branch is removed', async () => {
  const n = R.signal(0);
  const r = await render(`component W(n) { state show = true
    render { <div><when test={show}><span>{ n }</span></when><button on:click={ show = !show }>t</button></div> } }`,
    { props: { n } });
  const base = n._subscribers.size;
  for (let i = 0; i < 10; i++) { click(r.$('button')); await flush(); }
  assertEqual(n._subscribers.size, base, 'subscriber count stable after toggles');
  r.unmount();
  assertEqual(n._subscribers.size, 0, 'all subscriptions gone after unmount');
});

t('B9: nested content and nested components inside <when> are disposed', async () => {
  const n = R.signal(0);
  const r = await render(`component Leaf(v) { render { <i>{ v }</i> } }
component W(n) { state show = true
  render { <div><when test={show}><section><div><b>{ n }</b><Leaf v={n} /></div></section></when>
    <button on:click={ show = !show }>t</button></div> } }`, { props: { n } });
  const base = n._subscribers.size;
  assert(base >= 2, 'nested bindings subscribed');
  click(r.$('button')); await flush();
  assertEqual(n._subscribers.size, 0, 'nested subscriptions disposed when hidden');
  click(r.$('button')); await flush();
  assertEqual(n._subscribers.size, base, 'resubscribed when shown again');
  n.set(3); await flush();
  assertEqual(r.$('b').textContent + r.$('i').textContent, '33');
});

t('B8: list rows dispose their effects when removed', async () => {
  const n = R.signal(0);
  const r = await render(`component L(n) { state items = [1, 2, 3]
    render { <div><list items={items}><span>{ n }</span></list>
      <button id="c" on:click={ items = [] }>c</button><button id="f" on:click={ items = [1, 2, 3] }>f</button></div> } }`,
    { props: { n } });
  for (let i = 0; i < 5; i++) { click(r.$('#c')); await flush(); click(r.$('#f')); await flush(); }
  assertEqual(n._subscribers.size, 3);
});

t('B8: <Route> branches dispose their effects on navigation', async () => {
  const Router = await import('../../src/router.js');
  Router.navigate('/b');
  const n = R.signal(0);
  const r = await render(`component P(n) { render { <div><Route path="/a"><span id="in">{ n }</span></Route></div> } }`,
    { props: { n } });
  for (let i = 0; i < 4; i++) {
    Router.navigate('/a'); await flush();
    assert(r.$('#in'), 'route content shown');
    Router.navigate('/b'); await flush();
    assert(!r.$('#in'), 'route content removed');
  }
  assertEqual(n._subscribers.size, 0);
});

t('<when> keeps its branch when the condition stays truthy', async () => {
  const r = await render(`component Child(v) { state local = v
    render { <b id="ch">{ local }</b> } }
component P() { state count = 1
  render { <div><when test={ count > 0 }><Child v={count} /></when><button on:click={ count++ }>i</button></div> } }`);
  const b1 = r.$('#ch');
  click(r.$('button')); await flush();
  assert(r.$('#ch') === b1, 'branch not re-created on unrelated change');
});

t('<when> with <else> branch', async () => {
  const r = await render(`component P() { state ok = false
  render { <div><when test={ok}><b>yes</b><else><i>no</i></else></when><button on:click={ ok = !ok }>t</button></div> } }`);
  assertEqual(r.$('div').textContent.replace('t', ''), 'no');
  click(r.$('button')); await flush();
  assertEqual(r.$('div').textContent.replace('t', ''), 'yes');
});

t('B19: onMount runs after <when>/<list> content exists', async () => {
  globalThis.__seen = null;
  await render(`component M() { state show = true
    state xs = [1, 2]
    onMount { __seen = document.querySelectorAll('.w, .l').length }
    render { <div><when test={show}><p class="w">w</p></when><list items={xs}><p class="l">{ item }</p></list></div> } }`);
  assertEqual(globalThis.__seen, 3);
  delete globalThis.__seen;
});

t('B19: onMount/onCleanup run for components mounted inside <when>', async () => {
  globalThis.__events = [];
  const r = await render(`component Kid() { onMount { __events.push("mount:" + document.body.contains(document.getElementById("kid"))) }
  onCleanup { __events.push("cleanup") }
  render { <b id="kid">k</b> } }
component P() { state show = false
  render { <div><when test={show}><Kid /></when><button on:click={ show = !show }>t</button></div> } }`);
  assertEqual(globalThis.__events.join(','), '');
  click(r.$('button')); await flush();
  assertEqual(globalThis.__events.join(','), 'mount:true');
  click(r.$('button')); await flush();
  assertEqual(globalThis.__events.join(','), 'mount:true,cleanup');
  delete globalThis.__events;
});

t('B17: <catch> renders its children', async () => {
  const r = await render(`component K() { render { <div id="k"><catch fallback={"oops"}><p>ok-child</p></catch></div> } }`);
  assertEqual(r.$('#k').textContent, 'ok-child');
});

t('B17: <catch> renders the fallback when a child throws', async () => {
  const orig = console.error; console.error = () => {};
  try {
    const r = await render(`component Boom() { render { <div>{ undefinedThing.x }</div> } }
component K() { render { <div id="k"><catch fallback={"oops"}><Boom /></catch></div> } }`);
    assertEqual(r.$('#k').textContent, 'oops');
  } finally { console.error = orig; }
});

t('B18: <Provider> context reaches children rendered later inside <when>/<list>', async () => {
  globalThis.Ctx = R.createContext('DEFAULT');
  globalThis.useContext = R.useContext;
  const r = await render(`component Child() { render { <i>{ useContext(Ctx) }</i> } }
component P() { state show = false
  state xs = []
  render { <div><Provider ctx={Ctx} value={"hello"}><when test={show}><Child /></when><list items={xs}><Child /></list></Provider>
    <button on:click={ show = true, xs = [1] }>s</button></div> } }`);
  click(r.$('button')); await flush();
  assertEqual(r.$$('i').map(i => i.textContent).join(','), 'hello,hello');
  delete globalThis.Ctx; delete globalThis.useContext;
});

// ═════════════════════════════════════════════════════════════════════════════
// M — in-place mutation of state (0.11)
// ═════════════════════════════════════════════════════════════════════════════

t('M1: user.name = x updates the view (no reassignment needed)', async () => {
  const r = await render(`component U() { state user = { name: "Ada", tags: [] }
    computed upper = user.name.toUpperCase()
    render { <div><p id="n">{ user.name }</p><p id="u">{ upper }</p><button on:click={ user.name = "Grace" }>x</button></div> } }`);
  assertEqual(r.$('#n').textContent, 'Ada');
  click(r.$('button')); await flush();
  assertEqual(r.$('#n').textContent, 'Grace');
  assertEqual(r.$('#u').textContent, 'GRACE');
});

t('M2: nested paths, computed keys, ++, compound and delete notify the root state', async () => {
  const r = await render(`component U() { state s = { pos: { x: 1 }, m: { a: 1, b: 2 } }
    state k = "a"
    action go() { s.pos.x++; s.pos.x += 10; s.m[k] = 5; delete s.m.b }
    render { <div><p id="x">{ s.pos.x }</p><p id="m">{ JSON.stringify(s.m) }</p><button on:click={ go() }>go</button></div> } }`);
  click(r.$('button')); await flush();
  assertEqual(r.$('#x').textContent, '12');
  assertEqual(r.$('#m').textContent, '{"a":5}');
});

t('M3: items.push / splice / sort and Map#set, Set#add re-render', async () => {
  const r = await render(`component L() { state items = [3, 1]
    state m = new Map()
    state tags = new Set()
    render { <div><p id="i">{ items.join(",") }</p><p id="m">{ m.size + ":" + (m.get("k") ?? "-") }</p><p id="t">{ tags.size }</p>
      <button id="a" on:click={ items.push(2) }>a</button>
      <button id="b" on:click={ items.sort() }>b</button>
      <button id="c" on:click={ items.splice(0, 1) }>c</button>
      <button id="d" on:click={ m.set("k", 7), tags.add("x") }>d</button></div> } }`);
  click(r.$('#a')); await flush(); assertEqual(r.$('#i').textContent, '3,1,2');
  click(r.$('#b')); await flush(); assertEqual(r.$('#i').textContent, '1,2,3');
  click(r.$('#c')); await flush(); assertEqual(r.$('#i').textContent, '2,3');
  click(r.$('#d')); await flush();
  assertEqual(r.$('#m').textContent, '1:7');
  assertEqual(r.$('#t').textContent, '1');
});

t('M4: item.done = true inside a <list> row updates the row and the source state', async () => {
  const r = await render(`component T() { state todos = [{ id: 1, t: "a", done: false }, { id: 2, t: "b", done: false }]
    computed left = todos.filter(x => !x.done).length
    render { <div><p id="left">{ left }</p><list items={todos} key="id">
      <button class={ item.done ? "done" : "open" } on:click={ item.done = true }>{ item.t }</button>
    </list></div> } }`);
  assertEqual(r.$('#left').textContent, '2');
  click(r.$$('button')[1]); await flush();
  assertEqual(r.$$('button').map(b => b.className).join(','), 'open,done');
  assertEqual(r.$('#left').textContent, '1');
});

t('M5: todos[0].done = true from outside the row refreshes that row', async () => {
  const r = await render(`component T() { state todos = [{ id: 1, done: false }, { id: 2, done: false }]
    render { <div><list items={todos} key="id"><i>{ item.done ? "y" : "n" }</i></list>
      <button on:click={ todos[0].done = true }>x</button></div> } }`);
  const before = r.$$('i')[0];
  click(r.$('button')); await flush();
  assertEqual(r.$$('i').map(i => i.textContent).join(''), 'yn');
  assert(r.$$('i')[0] === before, 'row DOM is reused');
});

t('M6: an effect that mutates a state does not subscribe to it (no loop); notify() is the escape hatch', async () => {
  globalThis.__runs = 0;
  const r = await render(`component E() { state log = []
    state n = 0
    effect on(n) { __runs++; log.push(n) }
    action bump() { n++ }
    action viaAlias() { const l = log; l.push(99); log.notify() }
    render { <div><p id="l">{ log.join(",") }</p><button id="a" on:click={ bump() }>a</button><button id="b" on:click={ viaAlias() }>b</button></div> } }`);
  await flush();
  click(r.$('#a')); await flush();
  assertEqual(r.$('#l').textContent, '0,1');
  assertEqual(globalThis.__runs, 2);
  click(r.$('#b')); await flush();
  assertEqual(r.$('#l').textContent, '0,1,99');
  delete globalThis.__runs;
});

t('M7: mutating inside a computed stays pure (tracked, no notification)', async () => {
  const r = await render(`component C() { state xs = [3, 1, 2]
    computed sorted = xs.slice().sort()
    computed first = xs.sort()[0]
    render { <div><p id="s">{ sorted.join("") }</p><p id="f">{ first }</p><button on:click={ xs = [9, 8] }>x</button></div> } }`);
  assertEqual(r.$('#s').textContent, '123');
  assertEqual(r.$('#f').textContent, '1');
  click(r.$('button')); await flush();
  assertEqual(r.$('#f').textContent, '8');
});

t('M8: a child mutating a state passed as a prop updates the parent', async () => {
  const r = await render(`component Child(user) { render { <button on:click={ user.name = "B" }>c</button> } }
component P() { state user = { name: "A" }
  render { <div><p id="n">{ user.name }</p><Child user={user} /></div> } }`);
  click(r.$('button')); await flush();
  assertEqual(r.$('#n').textContent, 'B');
});

t('M9: ai:actionable must name an action or callback — unknown names and state fail at compile time', async () => {
  await assertThrows(() => load(`component S() { state cart = []
    ai:actionable = [addToCart]
    render { <p>x</p> } }`), /ai:actionable 'addToCart' is not defined/);
  await assertThrows(() => load(`component S() { state cart = []
    ai:actionable = [cart]
    render { <p>x</p> } }`), /is state, not an action/);
});

t('M10: an agent action that mutates a list line in place updates the cart', async () => {
  const r = await render(`component Shop() { state cart = [{ id: 1, qty: 1 }]
    computed n = cart.reduce((s, c) => s + c.qty, 0)
    ai:readable = [n]
    ai:actionable = [addOne]
    action addOne(id) { const i = cart.findIndex(c => c.id === id); if (i >= 0) cart[i].qty++; else cart.push({ id, qty: 1 }) }
    render { <div><p id="n">{ n }</p><list items={cart} key="id"><i>{ item.qty }</i></list></div> } }`);
  const ai = r.app.firstElementChild.__clarity_ai__;
  ai.act('addOne', 1); await flush();
  ai.act('addOne', 2); await flush();
  assertEqual(r.$('#n').textContent, '3');
  assertEqual(r.$$('i').map(i => i.textContent).join(','), '2,1');
});

t('pages router: page onMount runs in the document; page effects are disposed on navigation', async () => {
  const Router = await import('../../src/router.js');
  const { createPagesRouter } = await import('../../src/pages-router.js');
  globalThis.__pg = [];
  const n = R.signal(0);
  const { mod } = await load(`component PageA(n) { onMount { __pg.push("mount:" + document.body.contains(document.getElementById("pa"))) }
    onCleanup { __pg.push("cleanup") }
    render { <p id="pa">{ n }</p> } }
component PageB() { render { <p id="pb">b</p> } }`);
  Router.navigate('/a'); await flush();
  const Pages = createPagesRouter({ routes: [
    { pattern: '/a', load: () => ({ default: (p) => mod.PageA({ ...p, n }) }) },
    { pattern: '/b', load: () => ({ default: mod.PageB }) },
  ] });
  const app = container();
  const un = R.mount(Pages, app);
  await flush(); await flush();
  assert(app.querySelector('#pa'), 'page A rendered');
  assertEqual(globalThis.__pg.join(','), 'mount:true');
  assertEqual(n._subscribers.size, 1);
  Router.navigate('/b'); await flush(); await flush();
  assert(app.querySelector('#pb'), 'page B rendered');
  assertEqual(globalThis.__pg.join(','), 'mount:true,cleanup');
  assertEqual(n._subscribers.size, 0, 'page A effects disposed');
  un();
  Router.navigate('/');
  delete globalThis.__pg;
});

// ═════════════════════════════════════════════════════════════════════════════
// Runtime core — reactivity & ownership
// ═════════════════════════════════════════════════════════════════════════════

t('B16: effects never observe a stale computed and run once per change', async () => {
  const a = R.signal(1);
  const b = R.computed(() => a.get() * 2);
  const seen = [];
  const dispose = R.effect(() => { seen.push(`${a.get()}:${b.get()}`); });
  a.set(2);
  assertEqual(seen.join(','), '1:2,2:4');
  dispose();
});

t('B16: diamond dependencies run the effect once', async () => {
  const a = R.signal(1);
  const b = R.computed(() => a.get() + 1);
  const c = R.computed(() => a.get() * 10);
  let runs = 0; let last;
  const dispose = R.effect(() => { runs++; last = b.get() + c.get(); });
  a.set(2);
  assertEqual(runs, 2);
  assertEqual(last, 23);
  dispose();
});

t('runtime: createRoot disposes nested effects', async () => {
  const s = R.signal(0);
  let runs = 0;
  R.createRoot((dispose) => {
    R.effect(() => { s.get(); R.effect(() => { s.get(); runs++; }); });
    s.set(1);
    dispose();
  });
  assertEqual(s._subscribers.size, 0);
  s.set(2);
  assertEqual(runs, 2, 'inner effect re-created on outer re-run, never leaked');
});

t('B3: isReactive() recognises signals and computeds', async () => {
  assert(R.isReactive(R.signal(1)), 'signal');
  assert(R.isReactive(R.computed(() => 1)), 'computed');
  assert(!R.isReactive({ get() {} }), 'plain object');
  assert(!R.isReactive(null), 'null');
});

// ═════════════════════════════════════════════════════════════════════════════
// Part names (src/part-names.js): an export build names every element by its place in the markup
// ═════════════════════════════════════════════════════════════════════════════

const PARTS = `component Panel() {
  state open = false
  state items = ['a', 'b']
  render {
    <article class={'pn' + (open ? ' pn-open' : '')}>
      <header class="pn-head"><span>Title</span><span>{open ? 'on' : 'off'}</span><button class="pn-toggle" on:click={open = !open}>T</button></header>
      <when test={open}><p class="pn-note">shown</p></when>
      <ul><list each={items} as={item}><li>{item}</li></list></ul>
      <i class={open ? 'pn-up' : 'pn-down'}></i>
    </article>
  }
}`;

t('PART1: partNames stamps each element with its place in the markup; twins are counted, <when>/<list> are not elements', async () => {
  const r = await render(PARTS, { component: 'Panel', partNames: true });
  const names = r.$$('[data-part]').map((e) => e.dataset.part);
  assertEqual(names.join(' '), 'pn pn/head pn/head/span pn/head/span2 pn/head/toggle pn/ul pn/ul/li pn/ul/li pn/up');
  click(r.$('[data-part="pn/head/toggle"]')); await flush();
  assert(r.$('[data-part="pn/note"]'), 'the element inside <when> has its name when it shows');
  assertEqual(r.$('i').dataset.part, 'pn/up', 'a worked-out class is named by the first class written in it, whichever it is now');
  r.unmount();
});

t('PART2: an ordinary build carries no part names and is unchanged by the option being there', async () => {
  const { compile } = await import(pathToFileURL(path.join(SRC, 'index.js')).href);
  const plain = compile(PARTS, { filename: 'P.clarity' }).code, off = compile(PARTS, { filename: 'P.clarity', partNames: false }).code;
  assert(!plain.includes('data-part'), 'no data-part');
  assertEqual(off, plain);
});

// ═════════════════════════════════════════════════════════════════════════════

// 0.12 suites live in their own files.
import { tests as sceneTests } from './scene.js';
import { tests as v012Tests } from './v012.js';
import { tests as skillTests } from './skills.js';
import { tests as authoringTests } from './authoring.js';
import { tests as editorTests } from './editor.js';
import { tests as bundlerTests } from './bundler.js';
import { tests as restTests } from './rest.js';
import { tests as uiTests } from './ui.js';
import { tests as typescriptTests } from './typescript.js';
import { tests as portTests } from './port.js';
import { tests as gltfTests } from './gltf.js';
import { tests as simTests } from './sim.js';
import { tests as handsTests } from './hands.js';
import { tests as xrTests } from './xr.js';
import { tests as meshoptTests } from './meshopt.js';
import { tests as passTests } from './passes.js';
import { tests as shapeTests } from './shapes.js';
import { tests as cullTests } from './cull.js';
import { tests as virtualTests } from './virtual.js';
import { tests as giTests } from './gi.js';
import { tests as controlTests } from './controls.js';
import { tests as handleTests } from './handle.js';
import { tests as throughTests } from './seethrough.js';
import { tests as probeTests } from './probe.js';
import { tests as glassTests } from './glass.js';
import { tests as filmTests } from './film.js';
import { tests as areaTests } from './arealight.js';
import { tests as manyTests } from './many.js';
import { tests as physicsTests } from './physics.js';
import { tests as panelTests } from './panel.js';
import { tests as formatTests } from './formats.js';
import { tests as zstdTests } from './zstd.js';
import { tests as ktxTests } from './ktx2.js';
import { tests as basisTests } from './basis.js';
import { tests as etc1sTests } from './etc1s.js';
import { tests as dracoTests } from './draco.js';
import { tests as apiTests } from './api.js';
import { tests as replayTests } from './replay.js';
import { tests as gpuCheckTests } from './gpu-check.js';
import { tests as inspectTests } from './inspect.js';
import { tests as voxelTests } from './voxel.js';
import { tests as gpuTests } from './gpu.js';
import { tests as assetTests } from './assets.js';
import { tests as islandTests } from './island.js';
import { audioTests } from './audio.js';
import { mcpTests } from './mcp.js';
import { activityTests } from './activity.js';
import { priorityTests } from './priority.js';
import { depthTests } from './depth.js';
import { bakeTests } from './bake.js';
import { jointTests } from './joints.js';
import { tests as fluidTests } from './fluid.js';
import { tests as sceneEditorTests } from './sceneeditor.js';
import { tests as animateTests } from './animate.js';
import { tests as chartTests } from './charts.js';
import { tests as serverCompTests } from './servercomp.js';
import { tests as blenderTests } from './blender.js';
import { tests as flatTests } from './flat.js';
import { tests as pathTests } from './path.js';
import { tests as blockTests } from './blocks.js';
import { tests as terrainTests } from './terrain.js';
import { tests as sculptTests } from './sculpt.js';
import { tests as splatTests } from './splats.js';
import { tests as eventTests } from './events.js';
import { tests as slotTests } from './slots.js';
import { tests as socketTests } from './events-socket.js';
import { tests as ruleTests } from './events-rules.js';
import { tests as sinkTests } from './events-sinks.js';
import { tests as gateTests } from './events-gate.js';
tests.push(...gpuCheckTests, ...inspectTests, ...sceneTests, ...v012Tests, ...skillTests, ...gltfTests, ...meshoptTests, ...passTests, ...shapeTests, ...cullTests, ...virtualTests, ...giTests, ...controlTests, ...handleTests, ...throughTests, ...probeTests, ...glassTests, ...filmTests, ...areaTests, ...manyTests, ...formatTests, ...zstdTests, ...ktxTests, ...basisTests, ...etc1sTests, ...dracoTests, ...simTests, ...physicsTests, ...panelTests, ...handsTests, ...xrTests, ...apiTests, ...replayTests, ...voxelTests, ...audioTests, ...mcpTests, ...activityTests, ...priorityTests, ...depthTests, ...bakeTests, ...jointTests, ...fluidTests, ...sceneEditorTests, ...animateTests, ...chartTests, ...serverCompTests, ...blenderTests, ...gpuTests, ...assetTests, ...islandTests, ...authoringTests, ...editorTests, ...bundlerTests, ...restTests, ...uiTests, ...typescriptTests, ...portTests, ...flatTests, ...pathTests, ...blockTests, ...terrainTests, ...sculptTests, ...splatTests, ...eventTests, ...socketTests, ...ruleTests, ...sinkTests, ...gateTests, ...slotTests);

export async function runRuntimeTests(report, filter) {
  installDOM();
  const onUncaught = (e) => asyncErrors.push(e);
  process.on('uncaughtException', onUncaught);
  process.on('unhandledRejection', onUncaught);
  try {
    R = await import(RUNTIME_URL);
    for (const { name, fn } of tests) {
      if (filter && !name.includes(filter)) continue;
      asyncErrors.length = 0;
      try {
        await fn();
        await flush();
        if (asyncErrors.length) throw new Error('uncaught async error: ' + (asyncErrors[0]?.message ?? asyncErrors[0]));
        report(name, true);
      } catch (e) {
        report(name, false, e);
      } finally {
        try { container(); } catch { /* ignore */ }
        await flush();
      }
    }
  } finally {
    process.off('uncaughtException', onUncaught);
    process.off('unhandledRejection', onUncaught);
    uninstallDOM();
  }
}

export { tests, input, tick };
