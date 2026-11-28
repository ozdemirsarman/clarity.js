/**
 * 0.12 — hydration, router focus/announcements, reduced motion, AI read copies.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load, render, container, flush, click, input as typeInto, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const tests = [];
const t = (name, fn) => tests.push({ name, fn });

const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href;
const HYDRATE_URL = pathToFileURL(path.join(SRC, 'hydrate.js')).href;
const MOTION_URL = pathToFileURL(path.join(SRC, 'motion.js')).href;
const TRANS_URL = pathToFileURL(path.join(SRC, 'transitions.js')).href;

/** Compile once; render on the "server" (ssr.js) and hydrate in jsdom. */
async function ssrThenHydrate(source, { serverProps = {}, clientProps = {}, before, data } = {}) {
  const { mod } = await load(source);
  const { renderToString } = await import(SSR_URL);
  const { hydrateRoot } = await import(HYDRATE_URL);
  const { html } = renderToString(mod.default, serverProps);
  const app = container();
  app.innerHTML = html;
  if (data) window.__CLARITY_DATA__ = data;
  const serverNodes = [...app.querySelectorAll('*')];
  if (before) before(app);
  const warnings = [];
  const ow = console.warn;
  console.warn = (...a) => warnings.push(a.join(' '));
  let h;
  try { h = hydrateRoot(app, mod.default, clientProps); } finally { console.warn = ow; delete window.__CLARITY_DATA__; }
  await flush();
  return { app, h, html, warnings, serverNodes };
}

// ─── Hydration ───────────────────────────────────────────────────────────────

t('H1: hydrating matching server HTML reports no differences and the page is interactive', async () => {
  globalThis.__mountedInDoc = null;
  const r = await ssrThenHydrate(`
    component App() {
      state n = 1
      state items = ["a", "b"]
      onMount { __mountedInDoc = document.getElementById('b')?.isConnected ?? false }
      render {
        <div class="app">
          <h1>{ "Count " }{ n }</h1>
          <button id="b" on:click={ n++ }>{ "+" }</button>
          <ul><list items={ items }><li>{ item }</li></list></ul>
        </div>
      }
    }`);
  assertEqual(r.h.mismatches.length, 0, 'no differences: ' + JSON.stringify(r.h.mismatches));
  assertEqual(r.warnings.length, 0, 'no warnings');
  assertEqual(r.app.querySelector('h1').textContent, 'Count 1');
  assert(r.app.getAttribute('data-clarity-hydrated') === 'true', 'marked hydrated');
  assertEqual(globalThis.__mountedInDoc, true, 'onMount ran once the nodes were in the document');
  click(r.app.querySelector('#b'));
  assertEqual(r.app.querySelector('h1').textContent, 'Count 2', 'reactive after hydration');
  assert(!r.serverNodes.some((n) => n.isConnected), 'server nodes replaced in one swap');
  r.h.unmount();
  assertEqual(r.app.children.length, 0, 'unmount removes the tree');
  delete globalThis.__mountedInDoc;
});

t('H2: differing text, attributes and child counts are reported with their paths', async () => {
  const r = await ssrThenHydrate(`
    component App(user, items) {
      render {
        <main id="page">
          <h1 class={ user === "server" ? "srv" : "cli" }>{ "Hello " }{ user }</h1>
          <ul><list items={ items }><li>{ item }</li></list></ul>
        </main>
      }
    }`, { serverProps: { user: 'server', items: [1, 2, 3] }, clientProps: { user: 'client', items: [1, 2] } });
  const m = r.h.mismatches;
  const types = m.map((x) => x.type).sort().join(',');
  assertEqual(types, 'attribute,children,text', JSON.stringify(m));
  const text = m.find((x) => x.type === 'text');
  assertEqual(text.server, 'Hello server');
  assertEqual(text.client, 'Hello client');
  assert(text.path.startsWith('main#page > h1'), 'path names the element: ' + text.path);
  const attr = m.find((x) => x.type === 'attribute');
  assertEqual(attr.name, 'class');
  const kids = m.find((x) => x.type === 'children');
  assertEqual(kids.server, 3);
  assertEqual(kids.client, 2);
  assertEqual(r.warnings.length, 1, 'one grouped warning');
  assert(/3 difference/.test(r.warnings[0]), r.warnings[0]);
  assertEqual(r.app.querySelectorAll('li').length, 2, 'the client render wins');
  r.h.unmount();
});

t('H3: formatting whitespace and list/when comment markers are not differences', async () => {
  const { mod } = await load(`
    component App() {
      state show = true
      render { <section><when cond={ show }><p>{ "x" }</p></when><span>{ "y" }</span></section> }
    }`);
  const { hydrateRoot } = await import(HYDRATE_URL);
  const app = container();
  app.innerHTML = `
    <section>
      <p>x</p>
      <span>   y  </span>
    </section>`;
  const warns = [];
  const ow = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  let h;
  try { h = hydrateRoot(app, mod.default, {}, { warn: false, onMismatch: (m) => warns.push('cb:' + m.length) }); } finally { console.warn = ow; }
  assertEqual(h.mismatches.length, 0, JSON.stringify(h.mismatches));
  assertEqual(warns.length, 0);
  h.unmount();
});

t('H4: text typed and boxes ticked before the JS loaded survive hydration and reach state; focus is kept', async () => {
  const r = await ssrThenHydrate(`
    component Form() {
      state q = ""
      state agree = false
      render {
        <form>
          <input id="q" bind:value={ q } />
          <input id="agree" type="checkbox" bind:checked={ agree } />
          <p id="out">{ q }{ "|" }{ agree ? "yes" : "no" }</p>
        </form>
      }
    }`, {
    before(app) {
      const q = app.querySelector('#q');
      q.value = 'typed early';
      app.querySelector('#agree').checked = true;
      q.focus();
      q.setSelectionRange(3, 5);
    },
  });
  const q = r.app.querySelector('#q');
  assertEqual(q.value, 'typed early', 'value carried over');
  assertEqual(r.app.querySelector('#agree').checked, true, 'checkbox carried over');
  assertEqual(r.app.querySelector('#out').textContent, 'typed early|yes', 'bound state updated from the carried values');
  assertEqual(r.h.restored, 2, 'two controls restored');
  assertEqual(document.activeElement, q, 'focus moved to the new input');
  assertEqual(q.selectionStart, 3, 'caret kept');
  r.h.unmount();
});

t('H5: window.__CLARITY_DATA__ reaches the component as __ssr; no server HTML → plain mount', async () => {
  const { mod } = await load(`
    component App(__ssr) {
      render { <p id="v">{ __ssr && __ssr.greeting ? __ssr.greeting : "none" }</p> }
    }`);
  const { hydrateRoot } = await import(HYDRATE_URL);
  const app = container();
  window.__CLARITY_DATA__ = { greeting: 'merhaba' };
  let h;
  try { h = hydrateRoot(app, mod.default); } finally { delete window.__CLARITY_DATA__; }
  assertEqual(app.querySelector('#v').textContent, 'merhaba');
  assertEqual(h.mismatches.length, 0);
  h.unmount();
});

// ─── Router: focus + announcements ───────────────────────────────────────────

t('A11Y1: after navigate() focus moves to the new page heading and the page is announced', async () => {
  const Router = await import('../../src/router.js');
  Router.createRouter({ focus: 'auto', announce: true });
  Router.navigate('/');
  await flush();
  const r = await render(`
    component App() {
      render {
        <div>
          <nav><a id="to-about" href="/about">{ "About" }</a></nav>
          <Route path="/"><main><h1>{ "Home" }</h1></main></Route>
          <Route path="/about"><main><h1>{ "About us" }</h1><p>{ "…" }</p></main></Route>
        </div>
      }
    }`);
  r.$('#to-about').focus();
  Router.navigate('/about');
  await flush();
  const h1 = r.$('h1');
  assertEqual(h1.textContent, 'About us');
  assertEqual(document.activeElement, h1, 'focus on the new h1');
  assertEqual(h1.getAttribute('tabindex'), '-1', 'made programmatically focusable');
  const live = document.getElementById('clarity-route-announcer');
  assert(live, 'live region exists');
  assertEqual(live.getAttribute('aria-live'), 'polite');
  assertEqual(live.textContent, 'About us', 'announced');
  Router.navigate('/');
  await flush();
  assertEqual(document.activeElement, r.$('h1'), 'focus follows every navigation');
  assertEqual(live.textContent, 'Home');
  r.unmount();
});

t('A11Y2: focus option — [data-route-focus] wins, a selector or function picks the target, "none" leaves focus alone', async () => {
  const Router = await import('../../src/router.js');
  Router.navigate('/x');
  await flush();
  const r = await render(`
    component App() {
      render {
        <div>
          <button id="btn">{ "b" }</button>
          <Route path="/a"><h1>{ "A" }</h1><div id="skip" data-route-focus>{ "content" }</div></Route>
          <Route path="/b"><h1>{ "B" }</h1><section id="sec">{ "s" }</section></Route>
          <Route path="/c"><h1>{ "C" }</h1></Route>
        </div>
      }
    }`);
  Router.createRouter({ focus: 'auto', announce: ({ path }) => 'Page ' + path });
  Router.navigate('/a'); await flush();
  assertEqual(document.activeElement?.id, 'skip', '[data-route-focus] preferred over h1');
  assertEqual(document.getElementById('clarity-route-announcer').textContent, 'Page /a', 'custom announcement');
  Router.createRouter({ focus: '#sec' });
  Router.navigate('/b'); await flush();
  assertEqual(document.activeElement?.id, 'sec', 'selector target');
  Router.createRouter({ focus: () => document.getElementById('btn') });
  Router.navigate('/c'); await flush();
  assertEqual(document.activeElement?.id, 'btn', 'function target');
  Router.createRouter({ focus: 'none', announce: false });
  r.$('#btn').blur();
  const before = document.getElementById('clarity-route-announcer').textContent;
  Router.navigate('/a'); await flush();
  assert(document.activeElement === document.body || !document.activeElement, 'focus left alone');
  assertEqual(document.getElementById('clarity-route-announcer').textContent, before, 'no announcement');
  Router.createRouter({ focus: 'auto', announce: true });
  Router.navigate('/');
  await flush();
  r.unmount();
});

// ─── Reduced motion ──────────────────────────────────────────────────────────

t('RM1: reducedMotion follows matchMedia; setReducedMotion overrides; Transition skips its classes', async () => {
  const M = await import(MOTION_URL);
  const T = await import(TRANS_URL);
  const listeners = [];
  let matches = true;
  const saved = window.matchMedia;
  window.matchMedia = globalThis.matchMedia = () => ({ matches, addEventListener: (_, f) => listeners.push(f) });
  try {
    M._resetMotion();
    assertEqual(M.prefersReducedMotion(), true, 'OS setting read');
    let seen = [];
    const R = await import(RUNTIME_URL);
    const stop = R.effect(() => { seen.push(M.reducedMotion.get()); });
    matches = false;
    listeners.forEach((f) => f({ matches: false }));
    assertEqual(seen.join(','), 'true,false', 'reactive to OS changes');
    M.setReducedMotion(true);
    assertEqual(seen.join(','), 'true,false,true', 'override');
    stop();

    const calls = [];
    const el = document.createElement('p');
    const w = T.Transition({ name: 'fade', onEnter: () => calls.push('onEnter'), onAfterEnter: () => calls.push('after'), children: document.createElement('span') });
    container().appendChild(w);
    w._transitionEnter(el);
    assertEqual(el.className, '', 'no enter classes while motion is reduced');
    assertEqual(calls.join(','), 'after', 'JS animation skipped, after-hook still runs');
    let removed = false;
    w._transitionLeave(el, () => { removed = true; });
    assert(removed, 'leave completes immediately');

    M.setReducedMotion(false);
    const el2 = document.createElement('p');
    w._transitionEnter(el2);
    assert(el2.classList.contains('fade-enter-from'), 'animations back when reduced motion is off');
  } finally {
    window.matchMedia = saved;
    globalThis.matchMedia = saved;
    M._resetMotion();
  }
});

// ─── AI contract ─────────────────────────────────────────────────────────────

t('AI1: an agent cannot change state by mutating what it read — reads and snapshots are copies', async () => {
  const r = await render(`
    component Game() {
      state player = { x: 1, hp: 3 }
      state items = [{ id: 1 }]
      ai:readable = [player, items]
      action heal() { player.hp++ }
      ai:actionable = [heal]
      render { <p id="hp">{ player.hp }</p> }
    }`);
  const c = r.R.aiDiscover().find((x) => x.component === 'Game');
  const p = c.read('player');
  p.hp = 999;
  p.x = -1;
  c.read('items').push({ id: 2 });
  const snap = c.snapshot();
  snap.player.hp = 0;
  assertEqual(r.$('#hp').textContent, '3', 'view unchanged');
  assertEqual(c.read('player').hp, 3, 'state unchanged');
  assertEqual(c.read('items').length, 1, 'array unchanged');
  c.act('heal');
  assertEqual(r.$('#hp').textContent, '4', 'actions still change state');
});

// ─── SSR fixes found by the scaffolded-app E2E run ───────────────────────────

t('SSR1: renderToString disposes what the render created (no effects left behind between requests)', async () => {
  const R = await import(RUNTIME_URL);
  const ext = R.signal(1);
  globalThis.__ssrExt = ext;
  const { mod } = await load(`
    component Page() {
      effect { __ssrRuns = (__ssrRuns || 0) + 1; __ssrExt.get() }
      render { <p>{ __ssrExt.get() }</p> }
    }`);
  globalThis.__ssrRuns = 0;
  const { renderToString } = await import(SSR_URL);
  const { html } = renderToString(mod.default);
  assertEqual(html, '<p>1</p>');
  const runs = globalThis.__ssrRuns;
  ext.set(2);
  assertEqual(globalThis.__ssrRuns, runs, 'effect from the finished render did not re-run');
  assertEqual(ext._subscribers.size, 0, 'no subscriptions left on the shared signal');
  delete globalThis.__ssrExt; delete globalThis.__ssrRuns;
});

t('SSR2: the server DOM supports classList, append and replaceChildren; <Link> renders on the server', async () => {
  const { mod } = await load(`
    import { Link } from ${JSON.stringify(pathToFileURL(path.join(SRC, 'router.js')).href)}
    component Nav() { render { <nav><Link to="/">{ "Home" }</Link><Link to="/about">{ "About" }</Link></nav> } }`);
  const Router = await import('../../src/router.js');
  const { renderToString } = await import(SSR_URL);
  Router.setServerPath('/about');
  const { html } = renderToString(mod.default);
  assert(/<a href="\/about" class="clarity-link-active" aria-current="page">About<\/a>/.test(html), html);
  Router.setServerPath('/');
});

t('SSR3: pages router — preload(url) makes the server render the page, not the loading state; focus waits for lazy pages', async () => {
  const PR = await import(pathToFileURL(path.join(SRC, 'pages-router.js')).href);
  const Router = await import('../../src/router.js');
  const { renderToString } = await import(SSR_URL);
  const mk = (title) => ({ default: () => { const m = document.createElement('main'); const h = document.createElement('h1'); h.textContent = title; m.appendChild(h); return m; } });
  const routes = [
    { pattern: '/', load: () => Promise.resolve(mk('Home')) },
    { pattern: '/slow', load: () => new Promise((r) => setTimeout(() => r(mk('Slow page')), 30)) },
  ];
  const Routes = PR.createPagesRouter({ routes });
  Router.setServerPath('/slow');
  assertEqual(await Routes.preload('/slow?x=1'), '/slow');
  const { html } = renderToString(Routes);
  assert(html.includes('<h1>Slow page</h1>'), 'server rendered the page: ' + html);

  // Client: navigate to a not-yet-loaded page; focus lands on its h1 once it arrives.
  const Routes2 = PR.createPagesRouter({ routes });
  Router.createRouter({ focus: 'auto', announce: true });
  Router.navigate('/'); await flush();
  const R = await import(RUNTIME_URL);
  const app = container();
  const unmount = R.mount(Routes2, app);
  await new Promise((r) => setTimeout(r, 10));
  Router.navigate('/slow');
  await new Promise((r) => setTimeout(r, 80));
  assertEqual(app.querySelector('h1')?.textContent, 'Slow page');
  assertEqual(document.activeElement, app.querySelector('h1'), 'focus on the lazily loaded page heading');
  assertEqual(document.getElementById('clarity-route-announcer').textContent, 'Slow page');
  unmount();
  Router.navigate('/'); await flush();
});

t('AI2: ai:actionable is the whole list (0.13): an action that is not on it is refused and recorded', async () => {
  const r = await render(`
    component Vault() {
      state n = 0
      action listed() { n++ }
      action secret() { n = n + 100 }
      ai:actionable = [listed]
      render { <p id="n">{ n }</p> }
    }`);
  const c = r.R.aiDiscover().find((x) => x.component === 'Vault');
  c.act('listed');
  assertEqual(r.$('#n').textContent, '1', 'a listed action runs');
  assertEqual(Object.keys(c.actionable).join(), 'listed', 'the contract offers only what is listed');
  let err = null;
  try { c.act('secret'); } catch (e) { err = e.message; }
  assert(/not in ai:actionable/.test(err ?? ''), 'the unlisted action is refused: ' + err);
  assertEqual(r.$('#n').textContent, '1', 'and nothing ran');
  const last = r.R.getAIAuditLog().at(-1);
  assert(last.type === 'unknown_action' && last.action === 'secret' && /not in ai:actionable/.test(last.reason), 'the attempt is in the audit trail: ' + JSON.stringify(last));
  err = null;
  try { c.act('nothing'); } catch (e) { err = e.message; }
  assert(/Unknown action/.test(err ?? ''), 'a name that is no action at all: ' + err);
  r.R.setAIStrictActions(false);   // kept so that 0.12 code still loads; it changes nothing
  err = null;
  try { c.act('secret'); } catch (e) { err = e.message; }
  assert(/not in ai:actionable/.test(err ?? ''), 'there is no switch to turn the rule off');

  // no list at all: nothing for an agent to call
  const q = await render(`
    component Quiet() {
      state n = 0
      action bump() { n++ }
      render { <button id="b" on:click={ bump() }>{ n }</button> }
    }`);
  const k = q.R.aiDiscover().find((x) => x.component === 'Quiet');
  if (k) {
    err = null;
    try { k.act('bump'); } catch (e) { err = e.message; }
    assert(/not in ai:actionable/.test(err ?? ''), 'no ai:actionable, no agent calls: ' + err);
  }
  q.$('#b').click();
  assertEqual(q.$('#b').textContent, '1', 'the page itself still works');
});

export { tests };
