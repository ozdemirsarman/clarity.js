/**
 * The physics kit (src/physics.js): bodies that fall, bounce, rest, stack, roll and slide; ground made
 * of triangles; a character that walks, climbs steps and jumps; rays; and a world that runs the same
 * every time and can go back to an earlier moment.
 */

import { assert, assertEqual, SRC } from './harness.js';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const kit = () => import(pathToFileURL(path.join(SRC, 'physics.js')).href);
const kitP = kit;
const run = (w, seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) w.step(1 / 60); };
const near = (v, want, within, what) => assert(Math.abs(v - want) <= within, `${what}: ${v} (wanted ${want} ± ${within})`);
const show = (v) => v.map((x) => x.toFixed(3)).join(', ');
// a floor and a crate of boxes standing on it
const floor = (w, o = {}) => w.body({ shape: 'box', size: [40, 1, 40], position: [0, -0.5, 0], ...o });

t('PH1: a body falls as gravity says, in whole steps of the step it was given', async () => {
  const K = await kit(), w = K.createPhysics();
  const ball = w.body({ shape: 'sphere', radius: 0.5, position: [0, 10, 0], mass: 1, damping: 0 });
  const air = w.body({ shape: 'sphere', radius: 0.5, position: [5, 10, 0], mass: 1 });
  run(w, 1);
  near(ball.position[1], 10 - 9.81 / 2, 0.09, 'after a second it has fallen ½ g t² (less half a step of g t)');
  near(ball.velocity[1], -9.81, 1e-9, 'and falls at g t');
  assert(air.velocity[1] > -9.7 && air.velocity[1] < -9.4, 'the air slows the other a little (damping 0.05): ' + air.velocity[1]);
  assertEqual(w.steps, 60); near(w.time, 1, 1e-9, 'world time');
  // the step is fixed: what is left over waits for the next call, and one call never takes more than `most`
  const v = K.createPhysics({ step: 1 / 60, most: 4 });
  assertEqual(v.step(0.01), 0, 'less than a step: none yet');
  assertEqual(v.step(0.01), 1, 'the rest comes with the next call');
  assertEqual(v.step(1), 4, 'a long pause takes at most four steps');
  assertEqual(v.step(0), 1, 'and keeps at most one in hand');
  const r = w.report();
  assertEqual(JSON.stringify([r.bodies, r.awake, r.characters]), '[2,2,0]');
});

t('PH2: bouncing: as high as restitution says; no bounce from a slow touch or with none', async () => {
  const K = await kit();
  const drop = (e, from) => {
    const w = K.createPhysics(); w.body({ shape: 'plane', restitution: 0 });
    const b = w.body({ shape: 'sphere', radius: 0.5, position: [0, from, 0], mass: 1, restitution: e });
    let down = false, top = 0;
    for (let i = 0; i < 240; i++) { w.step(1 / 60); if (b.velocity[1] < 0) down = true; if (down && b.velocity[1] > 0) top = Math.max(top, b.position[1]); }
    return { top, b };
  };
  near(drop(0.8, 3).top, 0.5 + 2.5 * 0.64, 0.06, 'restitution 0.8 comes back to 0.64 of the height');
  assert(drop(0, 3).top < 0.52, 'restitution 0 stays down');
  const slow = drop(0.8, 0.52);
  assert(slow.top < 0.52, 'a slow touch does not bounce, so things come to rest');
  assertEqual(slow.b.sleeping, true, 'and it sleeps');
  near(slow.b.position[1], 0.5, 0.005, 'on the floor');
});

t('PH3: a box tumbling onto the floor comes to rest on a face and sleeps; a push wakes it', async () => {
  const K = await kit(), w = K.createPhysics(); floor(w);
  const box = w.body({ shape: 'box', size: [1, 1, 1], position: [0, 2, 0], rotation: [0.3, 0.5, 0.2], mass: 1 });
  const pill = w.body({ shape: 'capsule', radius: 0.3, height: 1, position: [4, 2, 0], rotation: [0, 0, 1.2], mass: 1 });
  run(w, 5);
  near(box.position[1], 0.5, 0.01, 'the box stands on a face');
  const up = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((a) => Math.abs(rotate(box.quaternion, a)[1]));
  near(Math.max(...up), 1, 0.002, 'one of its axes points straight up');
  near(pill.position[1], 0.3, 0.01, 'the capsule lies on its side');
  assertEqual(box.sleeping && pill.sleeping, true, 'both sleep');
  assertEqual(w.report().awake, 0, 'nothing is awake');
  box.impulse([3, 0, 0], [0, 1, 0]);
  assertEqual(box.sleeping, false, 'an impulse wakes it');
  run(w, 0.5);
  assert(box.position[0] > 0.2, 'and it moved: ' + show(box.position));
});

t('PH4: towers and a pyramid stand, a heavy box rests on a light one, and all of it sleeps', async () => {
  const K = await kit();
  {
    const w = K.createPhysics(); floor(w);
    const tower = Array.from({ length: 8 }, (_, i) => w.body({ shape: 'box', size: [1, 1, 1], position: [0, 0.5 + i, 0], mass: 1 }));
    run(w, 5);
    const top = tower[7].position;
    assert(Math.abs(top[0]) < 0.05 && Math.abs(top[2]) < 0.05, 'eight boxes stand straight: ' + show(top));
    near(top[1], 7.5, 0.02, 'and not sunk into each other');
    assertEqual(tower.every((b) => b.sleeping), true, 'the tower sleeps');
  }
  {
    const w = K.createPhysics(); floor(w);
    const all = [];
    for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) all.push(w.body({ shape: 'box', size: [1, 1, 1], position: [i * 1.02 - (4 - row) * 0.51, 0.5 + row, 0], mass: 1 }));
    run(w, 5);
    near(all[all.length - 1].position[1], 4.5, 0.02, 'the top of a pyramid of fifteen stays up');
    near(all[all.length - 1].position[0], 0, 0.03, 'and in the middle');
    assertEqual(all.every((b) => b.sleeping), true, 'the pyramid sleeps');
  }
  {
    const w = K.createPhysics(); floor(w);
    const light = w.body({ shape: 'box', size: [1, 0.5, 1], position: [0, 0.25, 0], mass: 1 });
    const heavy = w.body({ shape: 'box', size: [1.5, 0.5, 1.5], position: [0, 0.75, 0], mass: 20 });
    run(w, 3);
    near(heavy.position[1], 0.75, 0.012, 'twenty kilograms on one: it holds');
    assertEqual(light.sleeping && heavy.sleeping, true);
  }
});

t('PH5: friction holds a rough box on a slope and lets a slick one slide; a ball rolls, and stops in time', async () => {
  const K = await kit();
  const slide = (friction) => {
    const w = K.createPhysics(), tilt = -0.35;
    w.body({ shape: 'box', size: [10, 0.5, 4], rotation: [0, 0, tilt], friction });
    const lift = (0.25 + 0.3) / Math.cos(tilt) + 0.02;
    const b = w.body({ shape: 'box', size: [0.6, 0.6, 0.6], position: [0, lift, 0], rotation: [0, 0, tilt], mass: 1, friction });
    run(w, 2);
    return b;
  };
  const rough = slide(0.9), slick = slide(0.05);
  assert(Math.abs(rough.position[0]) < 0.01, 'friction 0.9 holds it on a 20° slope: ' + show(rough.position));
  assertEqual(rough.sleeping, true);
  assert(slick.position[0] > 3, 'friction 0.05 lets it slide down: ' + show(slick.position));
  // a ball on the slope rolls: it turns as fast as it goes
  {
    const w = K.createPhysics();
    w.body({ shape: 'box', size: [10, 0.5, 4], position: [0, 1, 0], rotation: [0, 0, -0.35] });
    const ball = w.body({ shape: 'sphere', radius: 0.3, position: [-3, 3.5, 0], mass: 1 });
    run(w, 1.5);
    const v = Math.hypot(...ball.velocity), spin = Math.hypot(...ball.angularVelocity);
    assert(v > 2, 'it gathers speed: ' + v);
    near(spin * 0.3, v, 0.1 * v, 'turning, not sliding (ω r = v)');
  }
  // rolled along the floor it slows down and stops
  {
    const w = K.createPhysics(); floor(w);
    const ball = w.body({ shape: 'sphere', radius: 0.3, position: [0, 0.3, 0], mass: 1, damping: 0, angularDamping: 0, velocity: [2, 0, 0], angularVelocity: [0, 0, -2 / 0.3] });
    run(w, 3);
    assert(ball.velocity[0] < 1.6 && ball.velocity[0] > 0.8, 'after three seconds it is slower: ' + ball.velocity[0]);
    run(w, 9);
    assertEqual(ball.sleeping, true, 'in the end it stops and sleeps');
    near(ball.position[0], 2 * 2 / (2 * 0.02 * 9.81), 0.5, 'having rolled v² / 2 · rolling · g');
    const slick = K.createPhysics(); floor(slick);
    const b2 = slick.body({ shape: 'sphere', radius: 0.3, position: [0, 0.3, 0], mass: 1, damping: 0, angularDamping: 0, velocity: [2, 0, 0], angularVelocity: [0, 0, -2 / 0.3], rolling: 0.002 });
    run(slick, 9);
    assert(b2.position[0] > ball.position[0] + 5, 'with less rolling resistance it goes further: ' + ball.position[0] + ' → ' + b2.position[0]);
  }
});

t('PH6: ground made of triangles: balls and boxes rest on it, and rays find it', async () => {
  const K = await kit(), w = K.createPhysics();
  // a 20 m square of ground with gentle hills: y = 0.3 sin(x / 3)
  const P = [], I = [], N = 10, h = (x) => 0.3 * Math.sin(x / 3);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = i * 2 - 10, z = j * 2 - 10; P.push(x, h(x), z); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = (i + 1) * (N + 1) + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const ground = w.body({ shape: 'mesh', positions: P, indices: I });
  const box = w.body({ shape: 'box', size: [1, 1, 1], position: [5, 3, 5], mass: 1 });
  const ball = w.body({ shape: 'sphere', radius: 0.4, position: [-6, 3, 0], mass: 1 });
  run(w, 6);
  const under = (p) => w.raycast([p[0], 10, p[2]], [0, -1, 0], Infinity, [box, ball]);
  const hb = under(box.position);
  assertEqual(hb.body, ground, 'a ray down finds the ground');
  assert(box.position[1] - hb.point[1] > 0.4 && box.position[1] - hb.point[1] < 0.62, 'the box rests on it: ' + (box.position[1] - hb.point[1]));
  assertEqual(box.sleeping, true, 'and sleeps there');
  const hs = under(ball.position);
  near(ball.position[1] - hs.point[1], 0.4, 0.05, 'the ball rests on it, wherever it rolled');
  assert(hs.normal[1] > 0.9, 'the ground faces up');
  assert(ball.position[1] > -1, 'nothing falls through');
});

t('PH7: a character walks, climbs a small step, is stopped by a tall one and by walls, jumps and lands', async () => {
  const K = await kit(), w = K.createPhysics(); floor(w);
  w.body({ shape: 'box', size: [2, 0.2, 4], position: [3, 0.1, 0] });          // a 20 cm step
  w.body({ shape: 'box', size: [2, 0.6, 4], position: [7, 0.3, 0] });          // a 60 cm one
  const hero = w.character({ position: [0, 0, 0] });
  let highest = 0;
  for (let i = 0; i < 90; i++) { hero.move([1, 0]); w.step(1 / 60); highest = Math.max(highest, hero.position[1]); }
  near(highest, 0.2, 0.02, 'it walked up onto the 20 cm step');
  for (let i = 0; i < 120; i++) { hero.move([1, 0]); w.step(1 / 60); }
  near(hero.position[0], 6 - 0.3, 0.03, 'the 60 cm step stops it, its radius away');
  assertEqual(hero.grounded, true);
  // a jump: up as far as v² / 2g, and down again on its feet
  const from = hero.position[1];
  hero.move([0, 0], { jump: 5 });
  let top = 0;
  for (let i = 0; i < 90; i++) { w.step(1 / 60); hero.move([0, 0]); top = Math.max(top, hero.position[1] - from); }
  near(top, 25 / (2 * 9.81), 0.08, 'it jumped');
  assertEqual(hero.grounded, true, 'and landed'); near(hero.position[1], 0, 0.005);
  // walking at 4 m/s along the floor
  const walker = K.createPhysics(); floor(walker);
  const c = walker.character({ position: [0, 0, 5] });
  run(walker, 0.1);
  for (let i = 0; i < 60; i++) { c.move([0, -1], { speed: 4 }); walker.step(1 / 60); }
  near(c.position[2], 1, 0.08, 'four metres in a second');
  // a wall
  walker.body({ shape: 'box', size: [10, 3, 0.4], position: [0, 1.5, -1] });
  for (let i = 0; i < 120; i++) { c.move([0, -1]); walker.step(1 / 60); }
  near(c.position[2], -0.8 + 0.3, 0.03, 'a wall stops it');
});

t('PH8: a character stands on a gentle slope, slides off a steep one, and pushes a crate', async () => {
  const K = await kit();
  const onSlope = (angle) => {
    const w = K.createPhysics();
    w.body({ shape: 'box', size: [20, 1, 6], rotation: [0, 0, angle] });
    const c = w.character({ position: [0, 3, 0] });
    run(w, 3);
    const p = [...c.position];
    run(w, 1);
    return { c, moved: Math.hypot(c.position[0] - p[0], c.position[1] - p[1]) };
  };
  const gentle = onSlope(0.3), steep = onSlope(1.2);
  assertEqual(gentle.c.grounded, true, 'it stands on 17°');
  assert(gentle.moved < 0.001, 'and stays where it stands: ' + gentle.moved);
  assertEqual(steep.c.grounded, false, 'it cannot stand on 69°');
  assert(steep.moved > 0.5, 'and slides down it: ' + steep.moved);
  const w = K.createPhysics(); floor(w);
  const crate = w.body({ shape: 'box', size: [0.8, 0.8, 0.8], position: [2, 0.4, 0], mass: 10 });
  const c = w.character({ position: [0, 0, 0] });
  for (let i = 0; i < 120; i++) { c.move([1, 0]); w.step(1 / 60); }
  assert(crate.position[0] > 5, 'it pushed the crate ahead of it: ' + show(crate.position));
  assert(crate.position[0] - c.position[0] > 0.6, 'and did not walk into it');
});

t('PH9: rays: the nearest body and where on it, for every shape; far and skip are kept', async () => {
  const K = await kit(), w = K.createPhysics();
  const ball = w.body({ shape: 'sphere', radius: 1, position: [0, 0, -5] });
  w.body({ shape: 'box', size: [2, 2, 2], position: [5, 0, 0], rotation: [0, Math.PI / 4, 0] });
  w.body({ shape: 'capsule', radius: 0.5, height: 2, position: [0, 0, 5] });
  w.body({ shape: 'plane', offset: -3 });
  const hit = (d, far, skip) => { const h = w.raycast([0, 0, 0], d, far, skip); return h && `${h.body.shape.type} ${h.distance.toFixed(3)} ${show(h.normal)}`; };
  assertEqual(hit([0, 0, -1]), 'sphere 4.000 0.000, 0.000, 1.000');
  assertEqual(hit([1, 0, 0]), 'box 3.586 -0.707, 0.000, 0.707', 'a turned box: its corner, and the face it struck');
  assertEqual(hit([0, 0, 1]), 'capsule 4.500 0.000, 0.000, -1.000');
  assertEqual(hit([0, -1, 0]), 'plane 3.000 0.000, 1.000, 0.000');
  assertEqual(hit([0, 0, -1], 2), null, 'nothing within two metres');
  assertEqual(hit([0, 0, -1], Infinity, [ball]), null, 'a skipped body is passed through');
  assertEqual(hit([0, 1, 0]), null, 'nothing above');
});

t('PH10: the same world every time; snapshot and restore go back to the very same moment', async () => {
  const K = await kit();
  const make = () => {
    const w = K.createPhysics(); floor(w);
    for (let i = 0; i < 16; i++) w.body({ shape: ['box', 'sphere', 'capsule'][i % 3], size: [0.8, 0.8, 0.8], radius: 0.4, height: 0.6, position: [(i % 4) * 0.5, 1 + i * 0.9, (i % 3) * 0.3], rotation: [i * 0.1, i * 0.2, 0], mass: 1 + (i % 2) });
    const c = w.character({ position: [3, 0, 0] });
    return { w, c };
  };
  const a = make(), b = make();
  const walk = ({ w, c }, n) => { for (let i = 0; i < n; i++) { c.move([Math.sin(i / 20), -1], { jump: i % 50 === 0 }); w.step(1 / 60); } };
  walk(a, 240); walk(b, 240);
  const where = (w) => JSON.stringify(w.bodies.map((x) => [x.position, x.quaternion, x.velocity]));
  assertEqual(where(a.w), where(b.w), 'two worlds made and stepped alike are alike to the last bit');
  const saved = a.w.snapshot();
  walk(a, 120);
  const later = where(a.w) + JSON.stringify(a.c.position);
  a.w.restore(JSON.parse(JSON.stringify(saved)));                       // a snapshot is plain data: it can be stored
  walk(a, 120);
  assertEqual(where(a.w) + JSON.stringify(a.c.position), later, 'restored, the same steps give the same world again');
  // and on every machine: this fingerprint of a heap after five seconds was taken on Linux (x64) and holds on macOS (Apple M4)
  const { createHash } = await import('node:crypto');
  const w = K.createPhysics(); floor(w);
  for (let i = 0; i < 16; i++) w.body({ shape: ['box', 'sphere', 'capsule'][i % 3], size: [0.8, 0.8, 0.8], radius: 0.4, height: 0.6, position: [(i % 4) * 0.5, 1 + i * 0.9, (i % 3) * 0.3], rotation: [i * 0.1, i * 0.2, 0], mass: 1 + (i % 2) });
  run(w, 5);
  const all = new Float64Array(w.bodies.flatMap((b) => [...b.position, ...b.quaternion]));
  assertEqual(createHash('sha256').update(Buffer.from(all.buffer)).digest('hex').slice(0, 16), 'd246c9a9b760f9d1', 'the same world, to the last bit, on any machine');
});

t('PH11: contact events, removing a body, kinematic bodies and words for mistakes', async () => {
  const K = await kit();
  {
    const w = K.createPhysics(); w.body({ shape: 'plane', name: 'floor', restitution: 0 });
    w.body({ shape: 'sphere', radius: 0.5, position: [0, 2.5, 0], mass: 1, restitution: 0, name: 'ball' });
    const heard = [];
    const stop = w.onContact((e) => heard.push(e));
    run(w, 2);
    assertEqual(heard.length, 1, 'one touch, heard once (resting is not touching again)');
    assertEqual(heard[0].a.name + ' ' + heard[0].b.name, 'floor ball');
    near(heard[0].speed, Math.sqrt(2 * 9.81 * 2), 0.15, 'the speed they met at');
    assertEqual(show(heard[0].normal), '0.000, 1.000, 0.000');
    stop();
  }
  {
    const w = K.createPhysics(); floor(w);
    const shelf = w.body({ shape: 'box', size: [2, 0.2, 2], position: [0, 1.5, 0] });
    const book = w.body({ shape: 'box', size: [0.5, 0.5, 0.5], position: [0, 1.85, 0], mass: 1 });
    run(w, 2);
    assertEqual(book.sleeping, true, 'asleep on the shelf');
    w.remove(shelf);
    assertEqual(w.bodies.includes(shelf), false);
    run(w, 2);
    near(book.position[1], 0.25, 0.01, 'the shelf taken away, it woke and fell to the floor');
  }
  {
    const w = K.createPhysics(); floor(w);
    const paddle = w.body({ shape: 'box', size: [0.5, 1, 2], position: [-2, 0.5, 0], kinematic: true, mass: 1, velocity: [2, 0, 0] });
    const ball = w.body({ shape: 'sphere', radius: 0.4, position: [0, 0.4, 0], mass: 1 });
    run(w, 1.5);
    near(paddle.position[0], 1, 1e-9, 'a kinematic body goes where its speed takes it, whatever it meets');
    assert(ball.position[0] > paddle.position[0] + 0.6, 'and pushes what is in its way: ' + show(ball.position));
  }
  let said = '';
  try { K.createPhysics().body({ shape: 'cone' }); } catch (e) { said = e.message; }
  assert(/a shape it does not know: "cone".*sphere, box, capsule, plane, mesh/.test(said), said);
  const q = K.quatFromEuler(0, Math.PI / 2, 0);
  assertEqual(show(q.slice(0, 4)), '0.000, 0.707, 0.000, 0.707', 'quatFromEuler turns as @clarity-js/gl does');
});

t('PH12: a heap of sixty falls into a pen, comes to rest and sleeps; the step stays cheap', async () => {
  const K = await kit(), w = K.createPhysics(); floor(w);
  for (const [x, z, sx, sz] of [[-4, 0, 0.5, 8], [4, 0, 0.5, 8], [0, -4, 8, 0.5], [0, 4, 8, 0.5]]) w.body({ shape: 'box', size: [sx, 3, sz], position: [x, 1.5, z] });
  const heap = Array.from({ length: 60 }, (_, i) => w.body({ shape: ['box', 'sphere', 'capsule'][i % 3], size: [0.6, 0.6, 0.6], radius: 0.3, height: 0.4, position: [((i * 7) % 11) * 0.6 - 3, 1 + Math.floor(i / 11) * 0.7, ((i * 3) % 11) * 0.6 - 3], rotation: [i * 0.3, i * 0.7, 0], mass: 1 }));
  const t0 = performance.now();
  run(w, 10);
  const ms = (performance.now() - t0) / 600;
  assertEqual(heap.filter((b) => !b.sleeping).length, 0, 'all of it sleeps');
  assert(heap.every((b) => Math.abs(b.position[0]) < 3.8 && Math.abs(b.position[2]) < 3.8 && b.position[1] > 0.1), 'and stays in the pen');
  assert(ms < 8, 'a step of sixty bodies takes ' + ms.toFixed(2) + ' ms');
});

function rotate(q, v) {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}

t('PH13: <Body of={ body }> in a <Scene>: the node is where the body is, picture after picture; with no children it draws the body\'s own shape', async () => {
  const { glForTests } = await import('./scene.js');
  const kit = await glForTests(), K = await kitP();
  const world = K.createPhysics(); world.body({ shape: 'plane' });
  const crate = world.body({ shape: 'box', size: [1, 2, 0.5], position: [0, 3, 0], rotation: [0.4, 0, 0.3], mass: 1 });
  const ball = world.body({ shape: 'sphere', radius: 0.4, position: [2, 2, 0], mass: 1 });
  globalThis.__bodies = { crate, ball, world };
  const source = `
    component App() {
      const { crate, ball } = globalThis.__bodies
      render {
        <Scene camera={ { position: [0, 3, 8], lookAt: [0, 1, 0] } } onCreated={ globalThis.__created }>
          <Body of={ crate } color="#b07a3c" name="crate" />
          <Body of={ ball } name="ball"><Mesh geometry="sphere" args={ [0.4] } color="#ffffff" /></Body>
        </Scene>
      }
    }`;
  const m = await kit.mountWith(source, {}, 'Body');
  try {
    const find = (name) => { let hit = null; const walk = (n) => { if (n.name === name) hit = n; n.children.forEach(walk); }; walk(m.scene); return hit; };
    const node = find('crate'), drawn = node.children[0];
    assert(drawn && drawn.geometry, 'with no children, a mesh of its shape');
    const sizes = [0, 1, 2].map((k) => { let lo = Infinity, hi = -Infinity; const p = drawn.geometry.attributes.position.data; for (let i = k; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } return hi - lo; });
    assertEqual(sizes.map((v) => v.toFixed(2)).join(), '1.00,2.00,0.50', 'as big as the body');
    for (let i = 0; i < 90; i++) { world.step(1 / 60); m.step(1 / 60); }
    m.api().render();
    assert(crate.position[1] < 2.9, 'the body fell: ' + crate.position);
    const w = node.world;
    assertEqual([w[12], w[13], w[14]].map((v) => v.toFixed(4)).join(), crate.position.map((v) => v.toFixed(4)).join(), 'the node is where the body is');
    assertEqual(node.quaternion, crate.quaternion, 'and turned as it is: the same numbers, not a copy');
    const b = find('ball');
    assertEqual(b.children.length, 1, 'with children, only those');
    node.position = [5, 1, 0];
    assertEqual(crate.position.join(), '5,1,0', 'a node that is moved places the body');
  } finally { m.unmount(); delete globalThis.__bodies; }
});

t('PH14: groups and masks: bodies meet only when each is in the other\'s mask; a character and a ray can pass bodies by', async () => {
  const K = await kit(), w = K.createPhysics(); floor(w);
  const ghost = w.body({ shape: 'box', size: [1, 1, 1], position: [0, 3, 0], mass: 1, group: 2, mask: 1 });     // meets the floor (group 1) only
  const crate = w.body({ shape: 'box', size: [1, 1, 1], position: [0, 0.5, 0], mass: 1, group: 2, mask: -1 });
  const ball = w.body({ shape: 'sphere', radius: 0.3, position: [3, 3, 0], mass: 1 });
  w.body({ shape: 'box', size: [1, 0.2, 1], position: [3, 1, 0], group: 4 });                                      // a shelf in group 4
  run(w, 3);
  near(ghost.position[1], 0.5, 0.02, 'it fell through the crate (not in its mask) to the floor');
  near(crate.position[1], 0.5, 0.02, 'and the crate stayed where it was');
  near(ball.position[1], 1.4, 0.02, 'a ball (all groups) rests on the shelf');
  ball.mask = ~4; ball.impulse([0, 0.01, 0]);
  run(w, 2);
  near(ball.position[1], 0.3, 0.02, 'a mask without the shelf\'s group: it falls through it');
  const hero = w.character({ position: [-3, 0, 0], mask: ~2 });
  for (let i = 0; i < 120; i++) { hero.move([1, 0]); w.step(1 / 60); }
  assert(hero.position[0] > 0.8, 'a character with a mask walks through the crates of group 2: ' + hero.position[0]);
  assertEqual(w.raycast([0, 5, 0], [0, -1, 0], Infinity, (b) => b.group === 2).body.name, '', 'a ray that passes group 2 meets the floor');
  near(w.raycast([0, 5, 0], [0, -1, 0], Infinity, (b) => b.group === 2).point[1], 0, 1e-9);
});

t('PH15 (1.12): fast things do not pass through thin ones: a bullet-fast ball against a thin board, a wall of triangles and a floor; a fast box against a thin board; with continuous: false the ball goes through', async () => {
  const K = await kit();
  const shoot = (wall, o = {}) => {
    const w = K.createPhysics({ gravity: [0, 0, 0] });
    wall(w);
    const ball = w.body({ shape: 'sphere', radius: 0.05, position: [-2, 1, 0], velocity: [150, 0, 0], mass: 0.1, restitution: 0.5, ...o });
    run(w, 0.5);
    return ball;
  };
  const board = (w) => w.body({ shape: 'box', size: [0.02, 2, 2], position: [0, 1, 0] });
  const tris = (w) => w.body({ shape: 'mesh', positions: [0, 0, -1, 0, 2, -1, 0, 2, 1, 0, 0, 1], indices: [0, 1, 2, 0, 2, 3] });
  const b1 = shoot(board);
  assert(b1.position[0] < 0, 'the ball stops at the board and bounces back: ' + show(b1.position));
  assert(b1.velocity[0] < -10, 'it bounces, as fast as restitution says: ' + show(b1.velocity));
  const b2 = shoot(tris);
  assert(b2.position[0] < 0, 'and at a wall of two triangles, no thickness at all: ' + show(b2.position));
  const b3 = shoot(board, { continuous: false });
  assert(b3.position[0] > 1, 'with continuous: false it goes through, as it did before: ' + show(b3.position));
  // a floor: a ball dropped from high up, very fast, onto a thin slab
  const w = K.createPhysics();
  w.body({ shape: 'box', size: [10, 0.02, 10], position: [0, 0, 0], restitution: 0 });
  const drop = w.body({ shape: 'sphere', radius: 0.05, position: [0, 30, 0], velocity: [0, -200, 0], mass: 0.1, restitution: 0 });
  run(w, 2);
  near(drop.position[1], 0.06, 0.01, 'it lands on the slab and stays on it');
  // a fast box against a thin board
  const wb = K.createPhysics({ gravity: [0, 0, 0] });
  board(wb);
  const brick = wb.body({ shape: 'box', size: [0.1, 0.1, 0.1], position: [-2, 1, 0], velocity: [120, 0, 0], mass: 1, restitution: 0.2 });
  run(wb, 0.5);
  assert(brick.position[0] < 0, 'a brick does not go through the board either: ' + show(brick.position));
  // a capsule along a fast path past a box: nothing in the way, it goes all the way
  const wc = K.createPhysics({ gravity: [0, 0, 0] });
  wc.body({ shape: 'box', size: [0.02, 2, 2], position: [0, 1, 5] });
  const free = wc.body({ shape: 'capsule', radius: 0.05, height: 0.2, position: [-2, 1, 0], velocity: [100, 0, 0], mass: 1 });
  run(wc, 0.1);
  near(free.position[0], 8, 0.2, 'with nothing in its way a fast body goes on as before');
});

t('PH16 (1.12): sweeping changes nothing for ordinary bodies: a slow world is the same, step for step, with it on and off', async () => {
  const K = await kit();
  const build = (continuous) => {
    const w = K.createPhysics({ continuous }); floor(w);
    for (let i = 0; i < 6; i++) w.body({ shape: i % 2 ? 'box' : 'sphere', size: [0.5, 0.5, 0.5], radius: 0.25, position: [i * 0.3 - 0.8, 1 + i * 0.6, (i % 3) * 0.2], mass: 1 });
    run(w, 4);
    return JSON.stringify(w.bodies.map((b) => [b.position, b.quaternion]));
  };
  assertEqual(build(true), build(false), 'the same numbers');
});
