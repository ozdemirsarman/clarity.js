/**
 * 1.14: server components. The same file compiled twice: for the server (a loader that waits and a view
 * drawn from what it loaded) and for the browser (a module that says where the islands are). What the
 * server sends, how many passes it takes, that the browser runs none of the server's code, that the
 * islands come alive with the children the server drew, and that the browser asks the server again.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, assertThrows, container, flush, writeTmp, SRC, RUNTIME_URL, ROUTER_URL } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const SC_URL = pathToFileURL(path.join(SRC, 'server-components.js')).href;
const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href;
const HYDRATE_URL = pathToFileURL(path.join(SRC, 'hydrate.js')).href;
let n = 0;

async function compileTo(name, source, options = {}) {
  const { compile } = await import(pathToFileURL(path.join(SRC, 'index.js')).href);
  const { code } = compile(source, { filename: name.replace(/\.mjs$/, '.clarity'), scopeKey: name.replace(/\.mjs$/, '.clarity'), runtimePath: RUNTIME_URL, routerPath: ROUTER_URL, ...options });
  return { url: writeTmp(name, code), code };
}

const COUNTER = `
component Counter(start = 0) {
  state count = start
  render { <button class="count" on:click={ count++ }>{ count }<slot /></button> }
}`;

const POSTS = (counter) => `
import Counter from './${counter}'
import { posts, calls } from './sc-db-${counter}'
server component Posts(tag) {
  calls.push(tag)
  const list = await posts(tag)
  render {
    <section class="posts">
      <h2>{ tag }</h2>
      <ul><list items={ list }><li>{ item }</li></list></ul>
      <Counter start={ list.length }><b class="kept">!</b></Counter>
    </section>
  }
}`;

async function setup() {
  const k = n++;
  const counter = `sc-counter-${k}.mjs`;
  const dbUrl = writeTmp(`sc-db-${counter}`, `export const calls = []; export const posts = async (tag) => { await new Promise(r => setTimeout(r, 5)); return [tag + ' one', tag + ' two']; };`);
  await compileTo(counter, COUNTER);
  const server = await compileTo(`sc-posts-${k}.mjs`, POSTS(counter), { serverComponents: 'server' });
  const client = await compileTo(`sc-posts-${k}-client.mjs`, POSTS(counter), { serverComponents: 'client', filename: `sc-posts-${k}.clarity`, scopeKey: `sc-posts-${k}.clarity` });
  const db = await import(dbUrl);
  return { server, client, db, counter };
}

t('server components: the browser module holds no server code — only where the islands are', async () => {
  const { server, client } = await setup();
  assert(server.code.includes('async function Posts$load(') && server.code.includes('await posts('), 'the server gets the loader');
  assert(!client.code.includes('posts(') && !client.code.includes('calls') && !client.code.includes('sc-db-'), 'the browser module imports nothing of the server: ' + client.code);
  assert(/_islands\("[0-9a-f-]+", \{\n {2}"Counter": \(\) => import\("\.\/sc-counter-\d+\.mjs"\)\.then\(\(m\) => m\["default"\]\),\n\}\);/.test(client.code), client.code);
  assert(client.code.includes('export const Posts = _serverStub("Posts", '), 'a stub for the browser');
  const id = /_serverComponent\("Posts", "([^"]+)"/.exec(server.code)[1];
  assert(client.code.includes(`"${id}"`), 'the server and the browser name the file alike');
});

t('server components: the server waits for the loader and draws in passes; the island is marked with its props, and its children', async () => {
  const { server, db } = await setup();
  const { renderServer } = await import(SSR_URL);
  const { Posts } = await import(server.url);
  const out = await renderServer(Posts, { tag: 'tea' });
  assertEqual(out.passes, 2, 'one pass starts the loader, the next draws');
  assert(out.html.startsWith('<!--cs:') && out.html.endsWith('<!--/cs-->'), out.html);
  assert(out.html.includes('<h2>tea</h2>') && out.html.includes('<li>tea one</li><li>tea two</li>'), out.html);
  assert(/<!--ci:0--><button class="count">2<!--cslot:default--><b class="kept">!<\/b><!--\/cslot--><\/button><!--\/ci:0-->/.test(out.html), 'the island, drawn on the server, with the children marked: ' + out.html);
  assertEqual(JSON.stringify(Object.values(out.islands).map(i => i.p)), '[{"start":2}]');
  assert(/^[0-9a-f-]+:Counter$/.test(out.islands[0].c), out.islands[0].c);
  assertEqual(db.calls.join(), 'tea', 'the loader ran once');
});

t('server components: two on one page load at the same time; one inside another takes a pass more; serverContext() is the request', async () => {
  const k = n++;
  const slowUrl = writeTmp(`sc-slow-${k}.mjs`, `export const log = []; export const wait = (ms, v) => { log.push('start ' + v); return new Promise(r => setTimeout(() => { log.push('end ' + v); r(v); }, ms)); };`);
  const leaf = await compileTo(`sc-leaf-${k}.mjs`, `
import { wait } from './sc-slow-${k}.mjs'
import { serverContext } from '${SC_URL}'
server component Leaf(name) {
  const req = serverContext()
  const v = await wait(10, name)
  render { <i>{ v } { req.path }</i> }
}`, { serverComponents: 'server' });
  const page = await compileTo(`sc-page-${k}.mjs`, `
import { Leaf } from './sc-leaf-${k}.mjs'
import { wait } from './sc-slow-${k}.mjs'
server component Box(name) {
  const v = await wait(10, 'box ' + name)
  render { <div><Leaf name={ v } /></div> }
}
server component Page() {
  render { <main><Box name="a" /><Box name="b" /></main> }
}`, { serverComponents: 'server' });
  const { renderServer } = await import(SSR_URL);
  const { Page } = await import(page.url), slow = await import(slowUrl);
  const out = await renderServer(Page, {}, { ctx: { path: '/shop' } });
  assertEqual(out.passes, 4, 'Page → Box (both) → Leaf (both) → drawn');
  assertEqual(slow.log.slice(0, 2).join(), 'start box a,start box b', 'the two boxes started together, before either ended');
  assert(out.html.includes('<i>box a /shop</i>') && out.html.includes('<i>box b /shop</i>'), out.html);
  assertEqual(Object.keys(out.islands).length, 0, 'a server component from another file is drawn on the server, not an island');
  const { serverContext } = await import(SC_URL);
  await assertThrows(() => serverContext(), /before the first `await`/);
});

t('server components: in the browser the page is taken as the server drew it, no server code runs, and the island comes alive with its children', async () => {
  const { server, client, db } = await setup();
  const { renderServer } = await import(SSR_URL);
  const { Posts } = await import(server.url);
  const out = await renderServer(Posts, { tag: 'jam' });
  const calls = db.calls.length;
  const app = container();
  app.innerHTML = out.html;
  window.__CLARITY_DATA__ = { __islands: out.islands };
  const before = app.querySelector('h2');
  const { hydrateRoot } = await import(HYDRATE_URL);
  const stub = await import(client.url);
  const warnings = [], ow = console.warn;
  console.warn = (...a) => warnings.push(a.join(' '));
  let root;
  try { root = hydrateRoot(app, stub.Posts, { tag: 'jam' }); for (let i = 0; i < 4; i++) await flush(); } finally { console.warn = ow; delete window.__CLARITY_DATA__; }
  assertEqual(warnings.join('\n'), '', 'hydration finds nothing to correct');
  assertEqual(db.calls.length, calls, 'the browser ran no loader');
  assert(app.querySelector('h2') && app.querySelector('h2') !== before && app.querySelector('h2').textContent === 'jam', 'the page is the server\'s HTML');
  const btn = app.querySelector('button.count');
  assert(btn.querySelector('b.kept'), 'the island kept the children the server drew: ' + app.innerHTML);
  assertEqual(btn.firstChild.textContent, '2');
  btn.click(); await flush();
  assertEqual(app.querySelector('button.count').firstChild.textContent, '3', 'the island is alive: ' + app.innerHTML);
  root.unmount();
});

t('server components: shown later in the browser, or with other props, a server component is asked of the server', async () => {
  const { server, client } = await setup();
  const { renderServer } = await import(SSR_URL);
  const { Posts } = await import(server.url);
  const { serverComponentById } = await import(SC_URL);
  const R = await import(RUNTIME_URL);
  const stub = await import(client.url);
  const asked = [];
  const of = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = new URL(url, 'http://localhost');
    asked.push(u.pathname + ' ' + u.searchParams.get('p'));
    const C = serverComponentById(u.searchParams.get('c'));
    const got = await renderServer(C, JSON.parse(u.searchParams.get('p')), { ns: u.searchParams.get('ns') });
    return { ok: true, status: 200, json: async () => ({ html: got.html, islands: got.islands }) };
  };
  try {
    const app = container();
    const tag = R.signal('figs');
    const unmount = R.mount(() => stub.Posts({ tag }), app);
    for (let i = 0; i < 8; i++) await flush();
    assertEqual(asked.join('|'), '/_clarity/server {"tag":"figs"}');
    assertEqual(app.querySelector('h2')?.textContent, 'figs', app.innerHTML);
    app.querySelector('button.count').click(); await flush();
    assertEqual(app.querySelector('button.count').firstChild.textContent, '3', 'its island is alive too');
    tag.set('kale');
    for (let i = 0; i < 8; i++) await flush();
    assertEqual(asked.length, 2);
    assertEqual(app.querySelector('h2')?.textContent, 'kale');
    assertEqual(app.querySelectorAll('section.posts').length, 1, 'the old one is gone');
    unmount();
  } finally { globalThis.fetch = of; }
  void Posts;
});

t('server components: what may not be in one is said where it is written', async () => {
  const { compile } = await import(pathToFileURL(path.join(SRC, 'index.js')).href);
  const c = (src) => () => compile(src, { filename: 'bad.clarity' });
  await assertThrows(c(`server component A() { state n = 0\n render { <p>{ n }</p> } }`), /Server component `A` has `state`.*island/s);
  await assertThrows(c(`server component A() { effect { } render { <p /> } }`), /`effect`/);
  await assertThrows(c(`server component A() { render { <p /> } }\ncomponent B() { render { <p /> } }`), /`B` is in a file with a server component/);
  await assertThrows(c(`server component A(...rest) { render { <p /> } }`), /name the props/);
  // a function handed to an island is not data
  const k = n++;
  await compileTo(`sc-btn-${k}.mjs`, `component Btn(onPick) { render { <button>x</button> } }`);
  const s = await compileTo(`sc-fn-${k}.mjs`, `import Btn from './sc-btn-${k}.mjs'\nserver component F() { const pick = () => 1\n render { <Btn onPick={ pick } /> } }`, { serverComponents: 'server' });
  const { renderServer } = await import(SSR_URL);
  const { F } = await import(s.url);
  let err = null;
  try { await renderServer(F); } catch (e) { err = e; }
  assert(err && /the prop `onPick` is a function/.test(err.message), String(err?.message));
  // rendered without waiting
  const { renderToString } = await import(SSR_URL);
  await assertThrows(() => renderToString(F), /F is a server component/);
});

t('server components: compiled with the full code for a browser with no server, one loads and then draws', async () => {
  const { server } = await setup();
  const R = await import(RUNTIME_URL);
  const { Posts } = await import(server.url);
  const app = container();
  const unmount = R.mount(() => Posts({ tag: 'oat' }), app);
  assertEqual(app.querySelector('h2'), null, 'nothing yet');
  await new Promise(r => setTimeout(r, 20)); await flush();
  assertEqual(app.querySelector('h2')?.textContent, 'oat');
  app.querySelector('button.count').click(); await flush();
  assertEqual(app.querySelector('button.count').firstChild.textContent, '3', 'and what it uses is alive');
  unmount();
});

t('partial prerendering: <defer> is its content without a server; the shell shows the fallback, the fill the content, with the same ids; hydration puts the fill in place first', async () => {
  const { mod } = await (await import('./harness.js')).load(`
component Shop(name) {
  state open = false
  render {
    <main>
      <h1>Shop</h1>
      <defer><p slot="fallback" class="wait">Finding your basket…</p><p class="basket">basket of { name }</p></defer>
      <list items={ [1, 2] }><defer fallback={ "…" }><i>row { item }</i></defer></list>
      <button on:click={ open = !open }>{ open ? "close" : "open" }</button>
    </main>
  }
}`);
  const R = await import(RUNTIME_URL);
  const { renderToString } = await import(SSR_URL);
  const plain = renderToString(mod.Shop, { name: 'Ada' }).html;
  assert(!plain.includes('ppr:') && plain.includes('basket of Ada'), 'without partial prerendering <defer> is its content: ' + plain);
  R._setPPR('shell');
  let shell; try { shell = renderToString(mod.Shop, { name: 'Ada' }).html; } finally { R._setPPR(null); }
  R._setPPR('fill');
  let fill; try { fill = renderToString(mod.Shop, { name: 'Ada' }).html; } finally { R._setPPR(null); }
  const ids = (h) => [...h.matchAll(/<!--ppr:([^>]*?)-->/g)].map(m => m[1]);
  assertEqual(ids(shell).join(), ids(fill).join(), 'the same holes in both');
  assertEqual(ids(shell).length, 3, 'one, and one per row (told apart by their place and their turn)');
  assert(shell.includes('<p class="wait">Finding your basket…</p>') && !shell.includes('basket of Ada'), shell);
  assert(fill.includes('<p class="basket">basket of Ada</p>') && !fill.includes('Finding'), fill);
  // the page as it arrives: the shell, then the fills
  const app = container();
  app.innerHTML = shell;
  for (const id of ids(shell)) {
    const a = fill.indexOf(`<!--ppr:${id}-->`) + `<!--ppr:${id}-->`.length, b = fill.indexOf(`<!--/ppr:${id}-->`);
    const tpl = document.createElement('template');
    tpl.setAttribute('data-clarity-fill', id);
    tpl.innerHTML = fill.slice(a, b);
    document.body.appendChild(tpl);
  }
  const { hydrateRoot } = await import(HYDRATE_URL);
  const warnings = [], ow = console.warn;
  console.warn = (...a) => warnings.push(a.join(' '));
  let root;
  try { root = hydrateRoot(app, mod.Shop, { name: 'Ada' }); await flush(); } finally { console.warn = ow; }
  assertEqual(warnings.join('\n'), '', 'the filled page is what the browser renders');
  assertEqual(document.querySelectorAll('template[data-clarity-fill]').length, 0, 'the templates are used up');
  assertEqual(app.querySelector('.basket')?.textContent, 'basket of Ada');
  assertEqual([...app.querySelectorAll('i')].map(i => i.textContent).join(), 'row 1,row 2');
  app.querySelector('button').click(); await flush();
  assertEqual(app.querySelector('button').textContent, 'close', 'and alive');
  root.unmount();
});

t('partial prerendering: applyFills() fills a hole only once its template has ended, adds the data that came with it, and fill.js is the same code', async () => {
  const { applyFills, fillScript } = await import(pathToFileURL(path.join(SRC, 'ppr.js')).href);
  const app = container();
  app.innerHTML = '<p>a</p><!--ppr:x--><em>wait</em><!--/ppr:x--><p>b</p>';
  window.__CLARITY_DATA__ = { __islands: { 0: { c: 'f:A', p: {} } } };
  const tpl = document.createElement('template');
  tpl.setAttribute('data-clarity-fill', 'x');
  tpl.innerHTML = '<strong>here</strong>';
  app.appendChild(tpl);
  assertEqual(applyFills(document, false), 0, 'nothing after the template yet: it may not have ended');
  const data = document.createElement('script');
  data.type = 'application/json';
  data.setAttribute('data-clarity-fill-data', '');
  data.textContent = '{"__islands":{"p-0":{"c":"f:B","p":{"n":1}}}}';
  app.appendChild(data);
  assertEqual(applyFills(document, false), 1);
  assertEqual(app.innerHTML.replace(/<script[^]*?<\/script>/, ''), '<p>a</p><!--ppr:x--><strong>here</strong><!--/ppr:x--><p>b</p>');
  applyFills(document, true);
  assertEqual(Object.keys(window.__CLARITY_DATA__.__islands).join(), '0,p-0', 'the islands of the fills join those of the shell');
  delete window.__CLARITY_DATA__;
  const text = fillScript();
  assert(text.startsWith('(function(){var applyFills=function applyFills(') && text.includes('MutationObserver') && !/\bimport\b|\bexport\b/.test(text), text.slice(0, 120));
  new Function(text);         // it parses as a classic script
});

t('CSP: the runtime\'s own files have nothing a strict Content-Security-Policy with Trusted Types refuses; `clarity check --csp` finds what a project has, with its place', async () => {
  const { checkCSPText, checkCSP, RECOMMENDED_POLICY } = await import(pathToFileURL(path.join(SRC, 'csp-check.js')).href);
  const fs = await import('node:fs');
  for (const f of ['runtime.js', 'server-components.js', 'hydrate.js', 'router.js', 'transitions.js', 'font.js', 'layout.js', 'ppr.js', 'animate.js', 'store.js', 'head.js', 'file-conventions.js']) {
    const found = checkCSPText(fs.readFileSync(path.join(SRC, f), 'utf8'), f);
    assertEqual(found.map(x => `${x.file}:${x.line} ${x.rule}`).join(' | '), '', f);
  }
  const found = checkCSPText(`component A() {
  ref box
  onMount { box.innerHTML = '<b>x</b>'  // box.outerHTML = 'not this: a comment'
    setTimeout("go()", 10); box.setAttribute('style', 'color:red')
    el.innerHTML = s   // csp-ok: looked at
  }
  render { <div ref={ box } style="color:red" onclick="go()"><p on:click={ go() }>x</p></div> }
}`, 'A.clarity');
  assertEqual(found.map(x => `${x.line}:${x.col} ${x.rule} ${x.severity}`).join(' | '), '3:16 html-sink error | 4:5 eval error | 4:32 style-attr error | 7:12 style-attr warning | 7:12 inline-handler error');
  const html = checkCSPText('<!doctype html><script>x()</script><script type="module" src="/a.js"></script><script type="application/json">{}</script><script nonce="n">y()</script><style>p{}</style><body onload="x()"><a href="javascript:void 0">a</a>', 'index.html');
  assertEqual(html.map(x => x.rule).join(), 'inline-script,style-element,inline-handler,javascript-url');
  assert(/require-trusted-types-for 'script'; trusted-types clarity/.test(RECOMMENDED_POLICY) && !/unsafe-inline|unsafe-eval/.test(RECOMMENDED_POLICY));
  const r = checkCSP(path.join(SRC, '../tests/packages/fixtures/tea-shop'));
  assertEqual(r.findings.length, 0, 'the shop: ' + JSON.stringify(r.findings));
  assertEqual(r.files, 9, 'its code and its page');
});

t('CSP: component styles are a constructed style sheet where the browser has them, a <style> with the page\'s nonce where it has not; a new text for the same id replaces the old (hot reload)', async () => {
  const R = await import(RUNTIME_URL);
  // jsdom has no constructed sheets: the <style>, with the nonce the page says
  const meta = document.createElement('meta'); meta.setAttribute('property', 'csp-nonce'); meta.setAttribute('content', 'n0nce-1'); document.head.appendChild(meta);
  R._css('csp-test-a', '.a { color: red }');
  const el = document.getElementById('csp-test-a');
  assertEqual(el?.nonce || el?.getAttribute('nonce'), 'n0nce-1');
  R._css('csp-test-a', '.a { color: red }');
  assertEqual(document.querySelectorAll('#csp-test-a').length, 1, 'once');
  R._css('csp-test-a', '.a { color: blue }');
  assertEqual(document.getElementById('csp-test-a').textContent, '.a { color: blue }', 'replaced in place');
  meta.remove(); el.remove();
  // a browser with them: adopted, no element
  const was = globalThis.CSSStyleSheet, adopted = [];
  class Sheet { replaceSync(t) { this.text = t; } }
  globalThis.CSSStyleSheet = Sheet;
  Object.defineProperty(document, 'adoptedStyleSheets', { configurable: true, get: () => adopted.slice(), set: (v) => { adopted.length = 0; adopted.push(...v); } });
  try {
    R._css('csp-test-b', '.b { color: red }');
    assertEqual(document.getElementById('csp-test-b'), null, 'no element');
    assertEqual(adopted.map(s => s.text).join(), '.b { color: red }');
    R._css('csp-test-b', '.b { color: green }');
    assertEqual(adopted.length, 1); assertEqual(adopted[0].text, '.b { color: green }', 'the same sheet, new text');
  } finally { globalThis.CSSStyleSheet = was; delete document.adoptedStyleSheets; }
});
