/**
 * 0.16 in @clarity-js/gl: 3D islands. What the server sends (a picture, no canvas, nothing
 * fetched), that hydration finds nothing to correct, and what the page does: the scene is
 * fetched when the island comes into view, the picture stays until the scene has drawn, the
 * scene is taken down again when asked to. In a real browser, with real scrolling: tests/e2e.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, container, flush, SRC, RUNTIME_URL } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href, HYDRATE_URL = pathToFileURL(path.join(SRC, 'hydrate.js')).href;
const frames = async (n = 6) => { for (let i = 0; i < n; i++) { await new Promise((r) => setTimeout(r, 20)); await flush(); } };

// an observer the test moves by hand
function fakeObserver() {
  const made = [];
  globalThis.IntersectionObserver = class { constructor(fn, options) { this.fn = fn; this.options = options; this.targets = []; made.push(this); } observe(el) { this.targets.push(el); } disconnect() { this.gone = true; } };
  return { made, see: (o, on) => o.fn([{ isIntersecting: on, target: o.targets[0] }]) };
}

t('island: the server sends a picture the size of the scene, and no scene: no canvas, nothing fetched; hydration finds nothing to correct', async () => {
  const { G } = await glForTests(), { renderToString } = await import(SSR_URL), { hydrateRoot } = await import(HYDRATE_URL);
  let asked = 0;
  const App = () => G.Island({ still: '/stills/reef.webp', width: 1280, height: 720, label: 'A reef at night', class: 'hero', load: () => { asked++; return Promise.resolve(() => document.createElement('p')); } });
  const { html } = renderToString(App);
  assert(html.includes('<img class="clarity-island-still" src="/stills/reef.webp" alt="A reef at night" width="1280" height="720" loading="lazy" decoding="async"'), html);
  assert(/<div class="clarity-island hero" style="[^"]*aspect-ratio: ?1280 \/ 720;?" data-island="still">/.test(html), 'the box has the scene\'s shape before anything is fetched: ' + html.slice(0, 200));
  assert(!html.includes('<canvas') && html.includes('<div class="clarity-island-scene"'), 'a place for the scene, and no scene');
  assertEqual(asked, 0, 'nothing is fetched on the server');
  // the page: the same markup, made again and compared
  const { made, see } = fakeObserver(), app = container(), warnings = [], ow = console.warn;
  app.innerHTML = html;
  console.warn = (...a) => warnings.push(a.join(' '));
  try { hydrateRoot(app, App); await flush(); } finally { console.warn = ow; }
  assertEqual(warnings.join('\n'), '', 'what the page makes is what the server sent');
  assertEqual(asked, 0, 'and still nothing is fetched: the island is not in view');
  assertEqual(made.length, 1); assertEqual(made[0].options.rootMargin, '200px');
  see(made[0], true); await frames();
  assertEqual(asked, 1); assertEqual(app.querySelector('.clarity-island').getAttribute('data-island'), 'live');
});

t('island: the scene is fetched when the island comes into view, and the picture stays until the scene has drawn its first frame', async () => {
  const { G } = await glForTests(), R = await import(RUNTIME_URL), { made, see } = fakeObserver(), app = container();
  let asked = 0, api = null, alive = 0, given = null;
  const calls = [];
  const Scene3D = (props) => { given = props; const el = document.createElement('div'); el.className = 'clarity-scene'; el.__glscene = api = { renders: 0 }; alive++; R.onDispose(() => alive--); return el; };
  const unmount = R.mount(() => G.Island({ still: '/s.webp', width: 4, height: 3, load: () => { asked++; return Promise.resolve({ default: Scene3D }); }, props: { level: 3 }, onLive: () => calls.push('live'), margin: '50%' }), app);
  await flush();
  const el = app.querySelector('.clarity-island'), img = el.querySelector('img'), host = el.querySelector('.clarity-island-scene');
  assertEqual([asked, el.getAttribute('data-island'), host.childNodes.length].join(), '0,still,0'); assertEqual(made[0].options.rootMargin, '50%');
  see(made[0], false); await frames(2);
  assertEqual(asked, 0, 'not in view: nothing happens');
  see(made[0], true); await frames();
  assertEqual([asked, el.getAttribute('data-island'), host.querySelectorAll('.clarity-scene').length, img.style.opacity].join(), '1,loading,1,', 'fetched and mounted; the picture is still there');
  assertEqual(given.level, 3, 'the component gets its props');
  assertEqual(made[0].gone, true, 'once it has started the island stops watching');
  api.renders = 1; await frames();
  assertEqual([el.getAttribute('data-island'), img.style.opacity, calls.join()].join(), 'live,0,live', 'the scene has drawn: the picture goes');
  see(made[0], true); await frames(2);
  assertEqual(asked, 1, 'it is fetched once');
  unmount(); await flush();
  assertEqual(alive, 0, 'taking the page down takes the scene down');
});

t('island: away="unmount" takes the scene down when it leaves the screen and puts the picture back; coming back fetches and mounts again', async () => {
  const { G } = await glForTests(), R = await import(RUNTIME_URL), { made, see } = fakeObserver(), app = container();
  let alive = 0, asked = 0;
  const Thing = () => { alive++; R.onDispose(() => alive--); return document.createElement('section'); };
  R.mount(() => G.Island({ still: '/s.webp', away: 'unmount', load: () => { asked++; return Promise.resolve({ Thing }); } }), app);
  await flush();
  const el = app.querySelector('.clarity-island'), img = el.querySelector('img'), host = el.querySelector('.clarity-island-scene');
  see(made[0], true); await frames();
  assertEqual([el.getAttribute('data-island'), alive, host.querySelectorAll('section').length, img.style.opacity].join(), 'live,1,1,0', 'a component with no 3D scene in it is live once it is mounted; a module with one function in it needs no name');
  see(made[0], false); await frames(2);
  assertEqual([el.getAttribute('data-island'), alive, host.childNodes.length, img.style.opacity].join(), 'still,0,0,1');
  see(made[0], true); await frames();
  assertEqual([el.getAttribute('data-island'), alive, asked].join(), 'live,1,2');
  // leaving while it is being fetched: what arrives late is not mounted
  see(made[0], false); await frames(2);
  let release; const late = new Promise((r) => { release = r; });
  const slow = container();
  R.mount(() => G.Island({ still: '/s.webp', away: 'unmount', load: () => late }), slow); await flush();
  const o = made[made.length - 1], sel = slow.querySelector('.clarity-island');
  see(o, true); await flush(); assertEqual(sel.getAttribute('data-island'), 'loading');
  see(o, false); await flush(); release({ default: Thing }); await frames(2);
  assertEqual([sel.getAttribute('data-island'), sel.querySelector('.clarity-island-scene').childNodes.length].join(), 'still,0');
});

t('island: when="click" waits to be asked, when="never" is a picture and no more, and an island that cannot start keeps its picture', async () => {
  const { G } = await glForTests(), R = await import(RUNTIME_URL), { made } = fakeObserver();
  let asked = 0;
  const load = () => { asked++; return Promise.resolve(() => document.createElement('p')); };
  const a = container(); R.mount(() => G.Island({ still: '/s.webp', when: 'click', load, label: 'Play the reef' }), a); await flush();
  const el = a.querySelector('.clarity-island');
  assertEqual([made.length, el.getAttribute('role'), el.getAttribute('tabindex'), asked].join(), '0,button,0,0', 'it can be reached and pressed from the keyboard');
  el.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a' })); await frames(1); assertEqual(asked, 0);
  el.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' })); await frames();
  assertEqual([asked, el.getAttribute('data-island'), el.getAttribute('role')].join(), '1,live,');
  const b = container(); R.mount(() => G.Island({ still: '/s.webp', when: 'never', load }), b); await frames(2);
  assertEqual([asked, b.querySelector('.clarity-island').getAttribute('data-island')].join(), '1,still');
  const c = container(), errors = [], ow = console.warn; let said = '';
  console.warn = (...x) => { said += x.join(' '); };
  try { R.mount(() => G.Island({ still: '/s.webp', when: 'load', load: () => Promise.reject(new Error('offline')), onError: (e) => errors.push(e.message) }), c); await frames(); } finally { console.warn = ow; }
  const failed = c.querySelector('.clarity-island');
  assertEqual([failed.getAttribute('data-island'), failed.querySelector('img').style.opacity, errors.join()].join(), 'failed,,offline', 'the picture is what is left');
  assert(said.includes('its picture stays'), said);
  // the picture itself, from a running scene
  const shots = [], url = G.saveStill({ screenshot: (type, quality) => { shots.push([type, quality]); return 'data:image/webp;base64,AAAA'; } }, { download: false });
  assertEqual([url, shots.join()].join(' '), 'data:image/webp;base64,AAAA image/webp,0.85');
});
