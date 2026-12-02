/**
 * 1.11 — priority: startTransition() writes whose effects are drawn after urgent ones, a slice at a time;
 * `deferred x = …` (a computed that lags, with x.pending); lists made off the page a slice at a time.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, container, flush, input, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href;
const RT = JSON.stringify(RUNTIME_URL);

const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const settled = async (R) => { await R.startTransition(() => {}); await flush(); };

t('PR1: inside startTransition() a write marks effects that wait for what is urgent, run in order, and transitionPending says so; an urgent mark takes a waiting effect at once', async () => {
  const R = await import(RUNTIME_URL);
  const a = R.signal(0), b = R.signal(0), log = [];
  const stopA = R.effect(() => log.push('a' + a.get()));
  const stopB = R.effect(() => log.push('b' + b.get()));
  const stopBoth = R.effect(() => log.push('ab' + (a.get() + b.get())));
  log.length = 0;
  const done = R.startTransition(() => { a.set(1); b.set(1); });
  assertEqual(log.join(' '), '', 'nothing drawn yet: the transition waits');
  assertEqual(R.transitionPending.peek(), true, 'transitionPending');
  b.set(2);                                                      // urgent: b's effects now
  assertEqual(log.join(' '), 'b2 ab3', 'an urgent write runs its effects now, the waiting ones with them');
  await done;
  assertEqual(log.join(' '), 'b2 ab3 a1', 'the rest of the transition drawn after, in the order the effects were made');
  assertEqual(R.transitionPending.peek(), false, 'and it is over');
  const idle = await R.startTransition(() => {});
  assertEqual(idle, undefined, 'a transition that changes nothing is over at once');
  stopA(); stopB(); stopBoth();
});

t('PR2: transition work is cut into slices with the browser let in between', async () => {
  const R = await import(RUNTIME_URL);
  const was = R.transitionSlice.ms;
  R.transitionSlice.ms = 0;                                         // one effect a slice
  try {
    const s = R.signal(0), ran = [], stops = [];
    for (let i = 0; i < 5; i++) stops.push(R.effect(() => { s.get(); ran.push(i); }));
    ran.length = 0;
    let between = 0;
    const done = R.startTransition(() => s.set(1));
    const peek = setInterval(() => { if (ran.length > 0 && ran.length < 5) between++; }, 0);
    await done;
    clearInterval(peek);
    assertEqual(ran.join(''), '01234', 'all of them, in order');
    assert(between >= 1, 'something else ran between the slices: ' + between);
    stops.forEach((f) => f());
  } finally { R.transitionSlice.ms = was; }
});

t('PR3: `deferred shown = …` follows a typed query after what is urgent: the field and its echo now, the list and the count later, intermediate values skipped; shown.pending says it is behind', async () => {
  const R = await import(RUNTIME_URL);
  const { mod } = await load(`
    component Search(all, made) {
      state query = ""
      deferred shown = all.filter((w) => w.includes(query))
      render {
        <div>
          <input bind:value={ query } />
          <p id="echo">{ query }</p>
          <p id="count" class={ shown.pending ? "behind" : "" }>{ shown.length }</p>
          <ul><list items={ shown } as="w">{ made(w) }<li>{ w }</li></list></ul>
        </div>
      }
    }`);
  const all = Array.from({ length: 300 }, (_, i) => 'word' + i), made = [];
  const app = container();
  const stop = R.mount(mod.Search, app, { all, made: (w) => { made.push(w); return ''; } });
  await flush();
  assertEqual(app.querySelectorAll('li').length + ' ' + app.querySelector('#count').textContent, '300 300', 'at the start, at once');
  made.length = 0;
  input(app.querySelector('input'), 'word1');
  input(app.querySelector('input'), 'word12');
  assertEqual(app.querySelector('#echo').textContent, 'word12', 'the echo of the field is drawn at once');
  assertEqual(app.querySelector('#count').textContent + ' ' + app.querySelector('#count').className + ' ' + app.querySelectorAll('li').length, '300 behind 300', 'the list and its count wait, and say they are behind');
  await settled(R);
  assertEqual(app.querySelector('#count').textContent + '|' + app.querySelector('#count').className + '|' + app.querySelectorAll('li').length, '11||11', 'then they follow, and are no longer behind');
  assertEqual([...app.querySelectorAll('li')].map((li) => li.textContent).slice(0, 3).join(), 'word12,word120,word121');
  assertEqual(made.length, 0, 'the rows that stay are kept; "word1" was never drawn');
  input(app.querySelector('input'), '');
  await settled(R);
  assertEqual(app.querySelectorAll('li').length, 300, 'back to all of them');
  assertEqual([...app.querySelectorAll('li')].map((li) => li.textContent).join() === all.join(), true, 'in order');
  stop();
});

t('PR4: inside a transition a list with many rows to make makes them off the page a slice at a time and puts them in at once; an urgent change meanwhile wins, and rows already made are used again', async () => {
  const R = await import(RUNTIME_URL);
  const was = R.transitionSlice.ms;
  const { mod } = await load(`
    component Rows(items, made) {
      render { <ol><list items={ items } as="n" key={ n }>{ made(n) }<li>{ n }</li></list></ol> }
    }`);
  const items = R.signal([1, 2, 3]), made = [];
  const app = container();
  const stop = R.mount(mod.Rows, app, { items, made: (n) => { made.push(n); return ''; } });
  await flush();
  made.length = 0;
  R.transitionSlice.ms = 0.05;
  try {
    const big = Array.from({ length: 400 }, (_, i) => i + 1);
    const done = R.startTransition(() => items.set(big));
    const seen = new Set();
    const watch = setInterval(() => seen.add(app.querySelectorAll('li').length), 0);
    await done;
    clearInterval(watch);
    assertEqual(app.querySelectorAll('li').length, 400, 'all of them');
    assert(made.length === 397, 'only the rows it did not have were made: ' + made.length);
    assert([...seen].every((n) => n === 3 || n === 400), 'never half a list on the page: ' + [...seen].join());
    // A second big change, then an urgent one before the first is put together.
    made.length = 0;
    const other = Array.from({ length: 400 }, (_, i) => 1000 + i);
    R.startTransition(() => items.set(other));
    for (let k = 0; k < 200 && made.length === 0; k++) await new Promise((r) => setTimeout(r, 1));
    const firstMade = made.length;
    assert(firstMade > 0 && firstMade < 400, 'part of the rows made off the page: ' + firstMade);
    assertEqual(app.querySelectorAll('li').length + ' ' + app.querySelector('li').textContent, '400 1', 'the page still shows the old list');
    const urgent = other.slice(0, 50);
    items.set(urgent);                                               // urgent: the list now
    assertEqual(app.querySelectorAll('li').length + ' ' + app.querySelector('li').textContent, '50 1000', 'the urgent change is drawn at once');
    assert(made.length <= Math.max(firstMade, 50) + 1, 'rows made off the page were used again: ' + made.length + ' after ' + firstMade);
    await R.startTransition(() => {});
    assertEqual(app.querySelectorAll('li').length, 50, 'and the transition left behind does not come back');
  } finally { R.transitionSlice.ms = was; }
  stop();
  assertEqual(app.innerHTML, '');
});

t('PR5: on the server a deferred is its value at once; deferred() from JS has pending; a disposed deferred does nothing more', async () => {
  const R = await import(RUNTIME_URL), { renderToString } = await import(SSR_URL);
  const { mod } = await load(`
    component Echo(word) {
      deferred loud = word.toUpperCase()
      render { <p>{ loud }{ loud.pending ? "…" : "" }</p> }
    }`);
  assertEqual(renderToString(mod.Echo, { word: 'calm' }).html.replace(/<!--.*?-->/g, ''), '<p>CALM</p>', 'the server draws the value, not behind');
  const src = R.signal(1), seen = [];
  const owner = R.createRoot((dispose) => {
    const d = R.deferred(() => src.get() * 10);
    R.effect(() => seen.push(d.get() + (d.pending.get() ? '?' : '')));
    return { d, dispose };
  });
  src.set(2);
  assertEqual(seen.join(' '), '10 10?', 'behind at once, the new value later');
  await settled(R);
  assertEqual(seen.join(' '), '10 10? 20? 20', 'then the new value, and in the same task no longer behind');
  owner.dispose();
  src.set(3);
  await settled(R);
  assertEqual(seen.join(' '), '10 10? 20? 20', 'disposed: nothing more');
});

t('VL1: <list virtual rowHeight> draws only the rows in view and a few either side, spacers stand for the rest, rows know their place; scrolling moves the window, a shorter list pulls it back, a focused row is kept while near', async () => {
  const R = await import(RUNTIME_URL);
  const { mod } = await load(`
    component Big(rows) {
      render { <div id="view" style="overflow:auto;height:200px"><ul><list items={ rows } as="r" key="id" virtual rowHeight={ 20 }><li><button>{ r.name }</button></li></list></ul></div> }
    }`);
  const rows = R.signal(Array.from({ length: 10000 }, (_, i) => ({ id: i, name: 'row ' + i })));
  const app = container();
  // jsdom lays nothing out: the view is 200 px tall at the top of the page, and the list starts where the view's content does.
  let scrolled = 0;
  const proto = window.HTMLElement.prototype, was = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function () {
    if (this.id === 'view') return { top: 0, bottom: 200, height: 200, left: 0, right: 300, width: 300 };
    if (this.hasAttribute && this.hasAttribute('data-clarity-spacer') && this.previousSibling && this.previousSibling.nodeType === 8 && this.previousSibling.data === 'clarity:list') return { top: -scrolled, height: 0, bottom: -scrolled, left: 0, right: 300, width: 300 };
    return was.call(this);
  };
  try {
    const stop = R.mount(mod.Big, app, { rows });
    await flush();
    const view = app.querySelector('#view');
    Object.defineProperty(view, 'clientHeight', { value: 200, configurable: true });
    const v = app.querySelector('ul').firstChild.__clarityVirtual;
    const drawn = () => [...app.querySelectorAll('li:not([data-clarity-spacer])')];
    const spacers = () => [...app.querySelectorAll('li[data-clarity-spacer]')].map((el) => el.style.height);
    v.update(); await flush();
    assertEqual(drawn().length, 17, 'ten in view, one more for the edge, six below');
    assertEqual(drawn()[0].getAttribute('aria-setsize') + ' ' + drawn()[0].getAttribute('aria-posinset') + ' ' + drawn()[16].getAttribute('aria-posinset'), '10000 1 17', 'each row knows its place in the whole list');
    assertEqual(spacers().join(' '), '0px ' + (10000 - 17) * 20 + 'px', 'the spacer below stands for the other rows');
    scrolled = 5000 * 20; v.update(); await flush();
    assertEqual(drawn()[0].textContent + ' … ' + drawn().at(-1).textContent + ' (' + drawn().length + ')', 'row 4994 … row 5016 (23)', 'scrolled: the rows in view, six above and six below');
    assertEqual(spacers().join(' '), 4994 * 20 + 'px ' + (10000 - 5017) * 20 + 'px');
    drawn()[1].querySelector('button').focus();
    app.querySelector('ul').dispatchEvent(new window.FocusEvent('focusin', { bubbles: true }));
    drawn()[1].querySelector('button').dispatchEvent(new window.FocusEvent('focusin', { bubbles: true }));
    scrolled = 5030 * 20; v.update(); await flush();
    assertEqual(drawn()[0].textContent, 'row 4995', 'the focused row stays drawn while it is near (the window reaches back to it)');
    assertEqual(document.activeElement.textContent, 'row 4995', 'and keeps the focus');
    document.activeElement.blur();
    app.querySelector('ul').dispatchEvent(new window.FocusEvent('focusout', { bubbles: true }));
    rows.set(rows.peek().slice(0, 30)); scrolled = 0; v.update(); await flush();   // (a browser pulls the scroll back with the list)
    assertEqual(drawn().length + ' ' + drawn()[0].getAttribute('aria-setsize'), '17 30', 'a shorter list pulls the window back to what it has');
    stop();
    assertEqual(app.innerHTML, '', 'spacers and rows gone with it');
  } finally { proto.getBoundingClientRect = was; }
});

t('VL2: on the server a virtual list draws its first window; without rowHeight each drawn row is measured and the rest are guessed at the average', async () => {
  const R = await import(RUNTIME_URL), { renderToString } = await import(SSR_URL);
  const { mod } = await load(`
    component Feed(rows) {
      render { <div id="view" style="overflow-y:scroll"><list items={ rows } as="r" virtual overscan={ 2 }><p class={ r % 3 === 0 ? "tall" : "" }>{ r }</p></list></div> }
    }`);
  const all = Array.from({ length: 1000 }, (_, i) => i);
  const html = renderToString(mod.Feed, { rows: all }).html;
  assertEqual((html.match(/<p/g) || []).length, 30, 'the first thirty, not a thousand');
  const proto = window.HTMLElement.prototype, was = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function () {
    if (this.id === 'view') return { top: 0, height: 100, bottom: 100 };
    if (this.hasAttribute && this.hasAttribute('data-clarity-spacer')) return { top: 0, height: 0, bottom: 0 };
    if (this.tagName === 'P') { const h = this.className === 'tall' ? 40 : 10; return { top: 0, height: h, bottom: h }; }
    return was.call(this);
  };
  try {
    const app = container();
    const stop = R.mount(mod.Feed, app, { rows: R.signal(all) });
    await flush();
    Object.defineProperty(app.querySelector('#view'), 'clientHeight', { value: 100, configurable: true });
    const v = app.querySelector('#view').firstChild.__clarityVirtual;
    v.update(); await flush(); v.update(); await flush();
    const ps = app.querySelectorAll('#view > p');
    assert(ps.length >= 6 && ps.length <= 14, 'about what fits in 100 px at the measured sizes, and two either side: ' + ps.length);
    const below = parseFloat(app.querySelectorAll('[data-clarity-spacer]')[1].style.height);
    assert(below > 15000 && below < 25000, 'the rest guessed at the average of what was measured (20 px): ' + below);
    stop();
  } finally { proto.getBoundingClientRect = was; }
});

t('TP1: tracePerformance() writes what Clarity does to the performance timeline, in tracks of its own under "Clarity" (console.timeStamp), and stops when told', async () => {
  const R = await import(RUNTIME_URL);
  const { mod } = await load(`
    component Row(n) { render { <li>{ n }</li> } }
    component Board(items) {
      render { <ul><list items={ items } as="n"><Row n={ n } /></list></ul> }
    }`);
  const was = console.timeStamp, seen = [];
  console.timeStamp = (label, start, end, track, group, color) => seen.push({ label, track, group, color, ok: typeof start === 'number' && end >= start });
  try {
    assertEqual(R.tracePerformance(), true, 'on');
    const items = R.signal([1, 2]);
    const app = container();
    const stop = R.mount(mod.Board, app, { items });
    await flush();
    items.set([1, 2, 3]);
    await R.startTransition(() => items.set([3]));
    const tracks = [...new Set(seen.map((e) => e.track))].sort().join();
    assertEqual(tracks, 'Components,Lists,Transitions,Updates', 'four tracks');
    assert(seen.every((e) => e.group === 'Clarity' && e.ok), 'all under "Clarity", each with its start and end');
    assertEqual(seen.filter((e) => e.track === 'Components').map((e) => e.label).join(), 'Row,Row,Board,Row', 'each component made, by name (a parent ends after its children)');
    assertEqual(seen.filter((e) => e.track === 'Lists').map((e) => e.label).join(' | '), 'list: 2 made, 0 gone | list: 1 made, 0 gone | list: 0 made, 2 gone', 'what each list did');
    R.tracePerformance(false);
    const n = seen.length;
    items.set([4, 5]);
    assertEqual(seen.length, n, 'off: nothing more');
    stop();
  } finally { console.timeStamp = was; R.tracePerformance(false); }
});

t('FR1: <fragment ref={ group }> gives one handle to the elements at its top level: listeners on all of them (and on those that come later), focus() and focusLast(), observers, rects; gone with it', async () => {
  const R = await import(RUNTIME_URL);
  const { mod } = await load(`
    component Toolbar(tools, got) {
      ref group
      onMount { got(group) }
      render {
        <div id="bar">
          <span id="before">before</span>
          <fragment ref={ group }>
            <list items={ tools } as="t"><button>{ t }</button></list>
            <p id="plain">no focus here <a href="#x" id="link">a link</a></p>
          </fragment>
          <span id="after">after</span>
        </div>
      }
    }`);
  const tools = R.signal(['cut', 'copy']);
  let g = null;
  const app = container();
  const stop = R.mount(mod.Toolbar, app, { tools, got: (x) => { g = x; } });
  await flush();
  assert(g && typeof g.addEventListener === 'function', 'the ref holds the handle');
  assertEqual(g.children.map((el) => el.id || el.textContent).join(), 'cut,copy,plain', 'its children: the elements at its top level, not those round it');
  const heard = [];
  const fn = (e) => heard.push(e.currentTarget.id || e.currentTarget.textContent);
  g.addEventListener('click', fn);
  app.querySelector('#before').click();
  for (const b of app.querySelectorAll('button')) b.click();
  app.querySelector('#plain').click();
  assertEqual(heard.join(), 'cut,copy,plain', 'a listener on each of them');
  tools.set(['cut', 'copy', 'paste']);
  await flush();
  app.querySelectorAll('button')[2].click();
  assertEqual(heard.join(), 'cut,copy,plain,paste', 'and on one that came later');
  assertEqual(g.focus(), true); assertEqual(document.activeElement.textContent, 'cut', 'focus(): the first thing that takes it');
  g.focusLast(); assertEqual(document.activeElement.id, 'link', 'focusLast(): the last');
  g.blur(); assert(document.activeElement === document.body, 'blur()');
  const watched = [];
  const ob = { observe: (el) => watched.push('+' + (el.id || el.textContent)), unobserve: (el) => watched.push('-' + (el.id || el.textContent)) };
  g.observeUsing(ob);
  assertEqual(watched.join(), '+cut,+copy,+paste,+plain', 'observeUsing: every child');
  g.removeEventListener('click', fn);
  app.querySelector('button').click();
  assertEqual(heard.length, 4, 'removeEventListener takes it off');
  assertEqual(g.compareDocumentPosition(app.querySelector('#link')) & 16, 16, 'a node inside it is contained');
  stop();
  assertEqual(watched.slice(4).join(), '-cut,-copy,-paste,-plain', 'unmounted: the observer is told, and the ref is let go');
});

export const priorityTests = tests;
