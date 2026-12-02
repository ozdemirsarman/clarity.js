/**
 * animate (1.13): values that move on the shared clock. With the clock held, every frame is
 * stepped by hand, so where a value is after a given time is a number to check: a tween is where
 * its ease puts it, a spring moves the same at 30 and at 60 frames a second, a timeline is where
 * seek() asks, an element's transform and style follow. That the page's list slides into its new
 * order and that a dragged card goes on when let go is tried in tests/e2e ("Animation:").
 */

import { assert, assertEqual } from './harness.js';
import { clock, _resetClock } from '../../src/game-loop.js';
import { setReducedMotion } from '../../src/motion.js';
import { effect } from '../../src/runtime.js';
import { tweened, spring, timeline, animate, stagger, ease, mix, cubicBezier } from '../../src/animate.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn: async () => { _resetClock(); clock.pause(); setReducedMotion(false); try { await fn(); } finally { setReducedMotion(null); _resetClock(); } } });
const steps = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) clock.step(dt); };
const near = (a, b, e, msg) => assert(Math.abs(a - b) < e, `${msg}: ${a} is not ${b}`);
const fakeElement = () => { const style = { transform: '', setProperty(k, v) { this[k] = v; }, getPropertyValue(k) { return this[k] ?? ''; } }; return { style, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10, right: 10, bottom: 10 }) }; };

t('AN1 animate: a tween is where its ease puts it at every frame, gets there at its duration, keeps its promise, and leaves the clock idle', async () => {
  const w = tweened(0, { duration: 0.5, ease: 'linear' });
  let done = null;
  w.set(100).then((ok) => { done = ok; });
  assert(w.moving && clock.callbacks === 1, 'it runs on the clock');
  steps(15);
  near(w(), 50, 1e-6, 'half way at a quarter second');
  const q = tweened(0, { duration: 1, ease: ease.inQuad });
  q.set(10); steps(30);
  near(q(), 2.5, 1e-6, 'an ease: in-quad at half time is a quarter of the way');
  steps(15);
  assertEqual(w(), 100, 'there at its duration, exactly');
  await Promise.resolve(); await Promise.resolve();
  assertEqual(done, true, 'its promise is kept');
  steps(40);
  assertEqual(clock.callbacks, 0, 'nothing left on the clock once both have arrived');
  w.set(40, { duration: 0.2, delay: 0.1, ease: 'linear' });
  steps(6); assertEqual(w(), 100, 'a delay: it waits');
  steps(6); near(w(), 70, 1e-6, 'then moves');
});

t('AN2 animate: sent elsewhere while moving, a tween turns from where it is, and the first promise says it never arrived', async () => {
  const w = tweened(0, { duration: 1, ease: 'linear' });
  let first = null;
  w.set(100).then((ok) => { first = ok; });
  steps(30);
  near(w(), 50, 1e-6, 'half way');
  w.set(0, { duration: 0.5 });
  await Promise.resolve();
  assertEqual(first, false, 'the first trip was cut short');
  steps(1);
  assert(w() < 50 && w() > 40, 'it turns from where it was, no jump: ' + w());
  steps(40);
  assertEqual(w(), 0, 'and gets to the new place');
  w.snap(7); assertEqual(w(), 7, 'snap: there at once'); assertEqual(w.moving, false);
});

t('AN3 animate: a spring moves the same at 30 and 60 frames a second, swings past when lightly damped, does not when damped enough, and keeps its speed when sent somewhere new', async () => {
  const run = (dt, opts) => { _resetClock(); clock.pause(); const s = spring(0, opts); s.set(1); const path = []; for (let i = 0; i < Math.round(1 / dt); i++) { clock.step(dt); path.push(s()); } return { s, path }; };
  const a = run(1 / 60, { stiffness: 170, damping: 12 }), b = run(1 / 30, { stiffness: 170, damping: 12 });
  near(a.path.at(-1), b.path.at(-1), 1e-6, 'after a second, the same place at either frame rate');
  near(a.path[1], b.path[0], 1e-6, 'and at every frame they share');
  assert(Math.max(...a.path) > 1.05, 'lightly damped: it swings past (' + Math.max(...a.path).toFixed(3) + ')');
  const c = run(1 / 60, { stiffness: 100, damping: 20 });
  assert(Math.max(...c.path) <= 1 + 1e-9, 'damped at 2·√(stiffness·mass): it never goes past');
  _resetClock(); clock.pause();
  const s = spring([0, 0], { stiffness: 200, damping: 20 });
  let settled = null; s.set([10, -10]).then((ok) => { settled = ok; });
  steps(6);
  const v = s.velocity;
  assert(v[0] > 0 && v[1] < 0, 'moving towards [10, -10]');
  s.set([0, 0]);
  steps(1);
  assert(s.velocity[0] > 0, 'sent back, it still moves the way it was going for a moment: ' + s.velocity[0].toFixed(2));
  steps(400);
  assertEqual(JSON.stringify(s()), '[0,0]', 'settled exactly where it was sent');
  await Promise.resolve();
  assertEqual(settled, false, 'the first trip was replaced');
  assertEqual(clock.callbacks, 0, 'and it stopped running');
});

t('AN4 animate: when the reader asks for less motion, values go where they are sent at once — unless told always', async () => {
  setReducedMotion(true);
  const w = tweened(0, { duration: 1 }), s = spring(0);
  await w.set(5); s.set(3);
  assertEqual([w(), s(), clock.callbacks].join(), '5,3,0', 'there at once, nothing on the clock');
  const a = tweened(0, { duration: 1, ease: 'linear', always: true });
  a.set(10); steps(30);
  near(a(), 5, 1e-6, 'always: it still moves');
  const tl = timeline().add(w, 9, { duration: 2 });
  tl.seek(0); assertEqual(w(), 9, 'a timeline step takes no time');
});

t('AN5 animate: what can move — numbers, lists, objects, colours and strings whose numbers change; eases and staggers', () => {
  assertEqual(mix('#000000', '#ffffff', 0.5), '#808080', 'a colour, by its channels');
  assertEqual(mix('#ff0000', 'rgba(0, 0, 255, 0.5)', 0.5), 'rgba(128, 0, 128, 0.75)', 'hex to rgba');
  assertEqual(mix('rotate(0deg) translateX(10px)', 'rotate(90deg) translateX(30px)', 0.5), 'rotate(45deg) translateX(20px)', 'the numbers in a string');
  assertEqual(JSON.stringify(mix({ a: 1, b: [0, 2] }, { a: 3, b: [2, 4] }, 0.5)), '{"a":2,"b":[1,3]}', 'objects and lists');
  near(cubicBezier(0.25, 0.1, 0.25, 1)(0.5), 0.8024, 1e-3, "the browser's own ease at half time");
  near(ease.css(0.25), 0.4085, 2e-3, 'and at a quarter');
  assertEqual([ease.outBack(1), ease.outElastic(1), ease.outBounce(1), ease.inOutCubic(0.5)].join(), '1,1,1,0.5');
  assert(Math.max(...Array.from({ length: 50 }, (_, i) => ease.outBack(i / 49))) > 1.05, 'back swings past');
  assertEqual([0, 1, 2, 3, 4].map((i) => stagger(0.1, { from: 'center' })(i, 5).toFixed(1)).join(), '0.2,0.1,0.0,0.1,0.2', 'a stagger from the middle');
});

t('AN6 animate: a timeline puts steps in order — after, with ("<"), with a gap ("+=") — and seek, play, reverse put every value where its time says', async () => {
  const a = tweened(0), b = tweened(0), seen = [];
  const tl = timeline()
    .add(a, 10, { duration: 1, ease: 'linear' })
    .add(b, 4, { duration: 0.5, ease: 'linear', at: '<' })
    .add((v) => seen.push(v), 1, { duration: 0.5, ease: 'linear', at: '+=0.5', from: 0 });
  assertEqual(tl.duration, 2, 'one second, then a half-second gap, then half a second');
  tl.seek(0.25);
  assertEqual([a(), b()].join(), '2.5,2', 'a quarter second in: both started together');
  tl.seek(1.75);
  assertEqual([a(), b(), seen.at(-1)].join(), '10,4,0.5', 'the third half done, after its gap');
  tl.seek(0);
  let done = false; tl.play().finished.then(() => { done = true; });
  steps(60);
  assertEqual(a(), 10, 'played: a is there after a second');
  steps(70);
  await Promise.resolve();
  assert(done && seen.at(-1) === 1, 'and the whole timeline finished');
  near(tl.progress(), 1, 1e-9, 'progress');
  tl.reverse(); steps(60);
  near(tl.progress(), 0.5, 0.02, 'reversed a second: half way back');
});

t('AN7 animate: an element moves by its transform and its style, from where it is, and a value given as [from, to] starts from from', async () => {
  const el = fakeElement();
  const run = animate(el, { x: 100, y: [20, 0], opacity: [0, 1], width: [100, 200], backgroundColor: ['#000000', '#646464'] }, { duration: 0.2, ease: 'linear' });
  assertEqual(el.style.transform, 'translate(0px, 20px)', 'it starts from where it is, and from `from`');
  steps(6);
  assertEqual(el.style.transform, 'translate(50px, 10px)', 'half way');
  assertEqual([el.style.opacity, el.style.width, el.style['background-color']].join(), '0.5,150px,#323232', 'style properties, with their units');
  steps(6);
  assertEqual(await run.finished, true);
  assertEqual(el.style.transform, 'translate(100px, 0px)', 'there');
  const again = animate(el, { x: 0, scale: 2 }, { spring: { stiffness: 300, damping: 30 } });
  steps(200);
  assertEqual(await again.finished, true);
  assertEqual(el.style.transform, 'scale(2)', 'a spring, from the place the last move left it');
});

t('AN8 animate: a value made inside a component stops with it, and the clock is left empty', () => {
  let w;
  const dispose = effect(() => { w = tweened(0, { duration: 1 }); });
  w.set(10); steps(5);
  assertEqual(clock.callbacks, 1, 'running');
  dispose();
  assertEqual(clock.callbacks, 0, 'stopped with its owner');
  w.set(20); assertEqual(clock.callbacks, 0, 'and does not start again');
});
