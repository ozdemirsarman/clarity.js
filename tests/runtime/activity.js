/**
 * 1.11 — <activity>: a subtree kept made and hidden, its updates waiting; and view transitions for any change
 * of state (viewTransition, <ViewTransition name>).
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, container, flush, click, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href;

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

t('AC1: <activity> keeps a hidden subtree made, with its state; its updates wait and are drawn once when it shows; inert while hidden; onActivity is told at once', async () => {
  const R = await import(RUNTIME_URL);
  const { mod } = await load(`
    import { onActivity } from ${JSON.stringify(pathToFileURL(path.join(SRC, 'runtime.js')).href)}
    component Panel(name, tick, seen) {
      state clicks = 0
      const stop = onActivity((shown) => seen.push(name + (shown ? ' shown' : ' hidden')))
      render { <section><h2>{ name }</h2><output>{ tick }</output><button on:click={ clicks++ }>{ clicks }</button></section> }
    }
    component Tabs(seen) {
      state tab = "a"
      state tick = 0
      render {
        <div>
          <button id="to-a" on:click={ tab = "a" }>A</button><button id="to-b" on:click={ tab = "b" }>B</button><button id="t" on:click={ tick++ }>tick</button>
          <activity mode={ tab === "a" ? "visible" : "hidden" }><Panel name="first" tick={ tick } seen={ seen } /></activity>
          <activity visible={ tab === "b" }><Panel name="second" tick={ tick } seen={ seen } /></activity>
        </div>
      }
    }`);
  const app = container(), seen = [];
  const unmount = R.mount(mod.Tabs, app, { seen });
  await flush();
  const [a, b] = app.querySelectorAll('[data-clarity-activity]');
  assertEqual(a.style.display + ' ' + b.style.display + ' ' + b.hasAttribute('inert'), 'contents none true', 'one shown, one hidden and inert');
  assertEqual(b.querySelector('h2').textContent, 'second', 'the hidden one was made too');
  click(a.querySelector('section button')); click(a.querySelector('section button')); await flush();
  assertEqual(a.querySelector('section button').textContent, '2');
  click(app.querySelector('#t')); click(app.querySelector('#t')); await flush();
  assertEqual(a.querySelector('output').textContent + ' ' + b.querySelector('output').textContent, '2 0', 'the hidden one\'s update waits');
  click(app.querySelector('#to-b')); await flush();
  assertEqual(a.style.display + ' ' + b.style.display + ' ' + a.hasAttribute('inert') + ' ' + b.hasAttribute('inert'), 'none contents true false');
  assertEqual(b.querySelector('output').textContent, '2', 'shown: drawn with what changed meanwhile');
  click(app.querySelector('#t')); await flush();
  assertEqual(a.querySelector('output').textContent + ' ' + b.querySelector('output').textContent, '2 3');
  click(app.querySelector('#to-a')); await flush();
  assertEqual(a.querySelector('section button').textContent + ' ' + a.querySelector('output').textContent, '2 3', 'its own state kept, and the tick it missed');
  assertEqual(seen.join(' | '), 'second hidden | first hidden | second shown | first shown | second hidden', 'onActivity told at the moment, and at the start for the one that starts hidden');
  unmount();
  assertEqual(app.innerHTML, '');
});

t('VW1: viewTransition() changes state inside document.startViewTransition (with types), and without it changes it at once; <ViewTransition name> names its element', async () => {
  const T = await import(pathToFileURL(path.join(SRC, 'transitions.js')).href), R = await import(RUNTIME_URL);
  const n = R.signal(0), out = [];
  R.effect(() => out.push(n.get()));
  const had = document.startViewTransition;
  try {
    delete document.startViewTransition;
    const plain = T.viewTransition(() => n.set(1));
    assertEqual(plain.skipped + ' ' + out.join(), 'true 0,1', 'no API: the change is made at once');
    const calls = [];
    document.startViewTransition = (arg) => { calls.push(typeof arg === 'function' ? 'fn' : 'types:' + arg.types.join()); (typeof arg === 'function' ? arg : arg.update)(); const done = Promise.resolve(); return { finished: done, ready: done, updateCallbackDone: done }; };
    T.viewTransition(() => { n.set(2); n.set(3); });
    T.viewTransition(() => n.set(4), { types: ['forward'] });
    assertEqual(calls.join() + ' ' + out.join(), 'fn,types:forward 0,1,3,4', 'inside the transition, as one change, drawn before it returns');
  } finally { if (had) document.startViewTransition = had; else delete document.startViewTransition; }
  const { mod } = await load(`
    import { ViewTransition } from ${JSON.stringify(pathToFileURL(path.join(SRC, 'transitions.js')).href)}
    component Card(id) {
      render { <ViewTransition name={ "card-" + id } class="card"><img alt="" src="x.png" /></ViewTransition> }
    }`);
  const app = container();
  const id = R.signal(7);
  const unmount = R.mount(mod.Card, app, { id });
  await flush();
  const img = app.querySelector('img');
  assertEqual(img.style.viewTransitionName + ' ' + img.style.getPropertyValue('view-transition-class'), 'card-7 card');
  id.set(8); await flush();
  assertEqual(img.style.viewTransitionName, 'card-8', 'a name that is state follows it');
  unmount();
});

t('HF1: hidden={ "until-found" } is written as that value (on the page and from the server), true as plain hidden, false as none', async () => {
  const R = await import(RUNTIME_URL), { renderToString } = await import(SSR_URL);
  const { mod } = await load(`
    component Part(start) {
      state how = start
      render { <div><p id="p" hidden={ how }>words</p><p id="q" hidden>always</p>
        <button id="t" on:click={ how = true }></button><button id="f" on:click={ how = false }></button><button id="u" on:click={ how = "until-found" }></button></div> }
    }`);
  const app = container();
  const unmount = R.mount(mod.Part, app, { start: 'until-found' });
  await flush();
  const p = app.querySelector('#p'), press = async (id) => { click(app.querySelector(id)); await flush(); };
  assertEqual(p.getAttribute('hidden'), 'until-found');
  await press('#t'); assertEqual(p.getAttribute('hidden'), '');
  await press('#f'); assertEqual(p.hasAttribute('hidden'), false);
  await press('#u'); assertEqual(p.getAttribute('hidden'), 'until-found');
  assertEqual(app.querySelector('#q').getAttribute('hidden'), '');
  unmount();
  const html = renderToString(mod.Part, { start: 'until-found' }).html;
  assert(html.includes('<p id="p" hidden="until-found">') && html.includes('<p id="q" hidden>'), html);
  assert(renderToString(mod.Part, { start: true }).html.includes('<p id="p" hidden>'));
});

export const activityTests = tests;
