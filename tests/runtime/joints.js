/**
 * 1.11 — joints, cars and cloth (@ozsarman/clarityjs/joints): what each holds to, by the numbers, and the
 * same world stepped twice, or played back from a snapshot, is the same to the last bit.
 */
import { assert, assertEqual, SRC } from './harness.js';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const kits = async () => [await import(pathToFileURL(path.join(SRC, 'physics.js')).href), await import(pathToFileURL(path.join(SRC, 'joints.js')).href)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const run = (w, seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) w.step(1 / 60); };

t('JT1: a hinge: a door turns about its axis only, its hinge stays where it is, it stops at its limit; a motor turns it at its speed and no harder than it may; a chain of ball joints keeps its links\' length; a hinge that is pulled harder than it may breaks', async () => {
  const [P, J] = await kits();
  const w = P.createPhysics({ gravity: [0, 0, 0] });
  const door = w.body({ shape: 'box', size: [1, 2, 0.1], position: [0.5, 1, 0], mass: 10 });
  const h = J.hinge(w, door, null, { at: [0, 1, 0], axis: [0, 1, 0], limits: [-90, 90] });
  door.impulse([0, 0, -5], [1, 1, 0]);
  run(w, 2);
  assert(Math.abs(dist(door.position, [0, 1, 0]) - 0.5) < 0.01 && Math.abs(door.position[1] - 1) < 0.005, 'the hinge stays: the door\'s middle is still half a metre from it ' + JSON.stringify(door.position));
  const [c, s] = h.angle;
  assert(Math.abs(c) < 0.06 && s > 0.99, 'it stopped at its limit, a quarter turn: ' + JSON.stringify(h.angle));
  assert(Math.hypot(...door.angularVelocity) < 0.05 && Math.abs(door.quaternion[0]) < 0.01 && Math.abs(door.quaternion[2]) < 0.01, 'about the axis only, and at rest ' + JSON.stringify(door.quaternion));
  // a motor
  const w2 = P.createPhysics({ gravity: [0, 0, 0] });
  const wheel = w2.body({ shape: 'sphere', radius: 0.5, position: [0, 1, 0], mass: 2, angularDamping: 0 });
  const axle = J.hinge(w2, wheel, null, { axis: [1, 0, 0], motor: { speed: 3, most: 50 } });
  run(w2, 1);
  assert(Math.abs(wheel.angularVelocity[0] - 3) < 0.05 && Math.abs(wheel.angularVelocity[1]) + Math.abs(wheel.angularVelocity[2]) < 1e-6, 'the motor turns it at 3 rad/s about its axle: ' + JSON.stringify(wheel.angularVelocity));
  axle.motor = { speed: -10, most: 0.5 };
  run(w2, 0.5);
  const I = 0.4 * 2 * 0.25;                                // a ball: 2/5 m r²
  assert(Math.abs(wheel.angularVelocity[0] - (3 - (0.5 / I) * 0.5)) < 0.05, 'a weak motor turns it round no faster than its pull allows: ' + wheel.angularVelocity[0]);
  // a chain
  const w3 = P.createPhysics();
  let prev = null; const links = [];
  for (let i = 0; i < 6; i++) { const b = w3.body({ shape: 'sphere', radius: 0.08, position: [i * 0.4 + 0.4, 3, 0], mass: 1 }); J.ballJoint(w3, b, prev, { at: [i * 0.4, 3, 0] }); links.push(b); prev = b; }
  let low = 3;
  for (let i = 0; i < 180; i++) { w3.step(1 / 60); low = Math.min(low, links[5].position[1]); }
  const lengths = links.map((b, i) => dist(b.position, i ? links[i - 1].position : [0, 3, 0]));
  assert(lengths.every((l) => Math.abs(l - 0.4) < 0.01), 'every link 0.4 long: ' + lengths.map((l) => l.toFixed(4)));
  assert(low < 1, 'the chain swung down: ' + low);
  // breaking
  const w4 = P.createPhysics();
  const sign = w4.body({ shape: 'box', size: [1, 0.5, 0.1], position: [0, 2, 0], mass: 50 });
  const weak = J.ballJoint(w4, sign, null, { at: [0, 2.25, 0], breakAt: 300 }), strong = J.ballJoint(P.createPhysics(), P.createPhysics().body({ mass: 1 }), null);
  run(w4, 0.2);
  assert(weak.broken && sign.position[1] < 1.9, 'fifty kilograms on a joint that holds thirty: it broke and the sign fell ' + JSON.stringify([weak.broken, sign.position]));
  assert(!strong.broken);
});

t('JT2: glue: two boxes held by a fixed joint fall, land and tumble as one: their distance and their turn against each other never change; a car on four wheels settles on its springs as its weight says, drives, turns right for right, brakes to a stop; played back from a snapshot, the same', async () => {
  const [P, J] = await kits();
  const w = P.createPhysics();
  w.body({ shape: 'plane' });
  const a = w.body({ shape: 'box', size: [1, 1, 1], position: [0, 3, 0], mass: 1 }), b = w.body({ shape: 'box', size: [1, 1, 1], position: [1.05, 3, 0], mass: 1 });
  J.fixedJoint(w, a, b);
  a.impulse([0, 0, 1], [0, 3.5, 0]);
  let worst = 0, turn = 0;
  for (let i = 0; i < 240; i++) { w.step(1 / 60); worst = Math.max(worst, Math.abs(dist(a.position, b.position) - 1.05)); turn = Math.max(turn, 1 - Math.abs(a.quaternion[0] * b.quaternion[0] + a.quaternion[1] * b.quaternion[1] + a.quaternion[2] * b.quaternion[2] + a.quaternion[3] * b.quaternion[3])); }
  const now = 1 - Math.abs(a.quaternion[0] * b.quaternion[0] + a.quaternion[1] * b.quaternion[1] + a.quaternion[2] * b.quaternion[2] + a.quaternion[3] * b.quaternion[3]);
  assert(worst < 0.02 && turn < 1 - Math.cos((5 * Math.PI) / 360) && now < 1 - Math.cos((0.5 * Math.PI) / 360), 'held as one: a centimetre and five degrees at most as they land, and at rest as they were ' + JSON.stringify([worst, turn, now]));
  assert(a.position[1] < 1.1 && b.position[1] < 1.1, 'and landed');
  // the car
  const car = () => {
    const cw = P.createPhysics(); cw.body({ shape: 'plane' });
    const chassis = cw.body({ shape: 'box', size: [1.8, 0.5, 4], position: [0, 1, 0], mass: 1200 });
    const v = J.vehicle(cw, chassis, { engine: 6000, wheels: [[-0.8, -1.3, true, false], [0.8, -1.3, true, false], [-0.8, 1.3, false, true], [0.8, 1.3, false, true]].map(([x, z, steer, drive]) => ({ at: [x, -0.3, z], steer, drive })) });
    return { cw, chassis, v };
  };
  const { cw, chassis, v } = car();
  run(cw, 2);
  const sag = (1200 * 9.81) / 4 / 20000;
  assert(v.wheels.every((x) => x.contact && Math.abs(x.compression - sag) < 0.01 && Math.abs(x.load - 1200 * 9.81 / 4) < 30), 'on its springs: each carries a quarter and gives by its share: ' + v.wheels.map((x) => x.compression.toFixed(4) + '/' + x.load.toFixed(0)));
  v.drive(0.5, 0, 0); run(cw, 2);
  assert(v.speed > 3 && Math.abs(chassis.position[0]) < 0.05 && chassis.position[2] < -3, 'it drives straight ahead (−z): ' + JSON.stringify([v.speed, chassis.position]));
  v.drive(0.2, 0.6, 0); run(cw, 2);
  assert(chassis.position[0] > 1, 'steer right: it went right ' + JSON.stringify(chassis.position));
  const snap = cw.snapshot();
  v.drive(0, 0, 1); run(cw, 3);
  assert(Math.abs(v.speed) < 0.05, 'braked to a stop: ' + v.speed);
  const after = JSON.stringify([chassis.position, chassis.quaternion, v.wheels.map((x) => x.spin)]);
  cw.restore(snap); v.drive(0, 0, 1); run(cw, 3);      // a snapshot keeps what the car was told then: told again
  assertEqual(JSON.stringify([chassis.position, chassis.quaternion, v.wheels.map((x) => x.spin)]), after, 'played back from the snapshot: the same, to the last bit');
  const again = car(); run(again.cw, 2); again.v.drive(0.5, 0, 0); run(again.cw, 2); again.v.drive(0.2, 0.6, 0); run(again.cw, 2); again.v.drive(0, 0, 1); run(again.cw, 3);
  assertEqual(JSON.stringify([again.chassis.position, again.chassis.quaternion]), JSON.stringify([chassis.position, chassis.quaternion]), 'and a new world driven the same way');
});

t('JT3: cloth: pinned along its top it hangs and keeps its width; laid over a ball it drapes on top and none of it goes inside; the wind blows a flag out its way; the same twice, and played back', async () => {
  const [P, J] = await kits();
  const w = P.createPhysics();
  const hang = J.cloth(w, { width: 2, height: 1, columns: 11, rows: 6, position: [0, 3, 0], pins: 'top' });
  run(w, 2);
  const p = hang.positions, at = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  assert(dist(at(0), [-1, 3.5, 0]) < 1e-9 && dist(at(10), [1, 3.5, 0]) < 1e-9, 'the pins hold');
  const bottom = at(5 * 11 + 5);
  assert(bottom[1] < 2.6 && bottom[1] > 2.3 && Math.abs(bottom[2]) < 0.01, 'it hangs, about its height below the pins: ' + JSON.stringify(bottom));
  // over a ball
  const w2 = P.createPhysics();
  w2.body({ shape: 'sphere', radius: 0.5, position: [0, 1, 0] });
  const sheet = J.cloth(w2, { width: 2, height: 2, columns: 15, rows: 15, position: [0, 2, 0], rotation: [-Math.PI / 2, 0, 0], pins: [] });
  run(w2, 4);
  let inside = 0;
  for (let i = 0; i < sheet.count; i++) if (dist([sheet.positions[i * 3], sheet.positions[i * 3 + 1], sheet.positions[i * 3 + 2]], [0, 1, 0]) < 0.5 - 1e-6) inside++;
  const mid = 7 * 15 + 7;
  assert(inside === 0 && Math.abs(sheet.positions[mid * 3 + 1] - 1.52) < 0.02 && sheet.positions[1] < 1.2, 'draped: on top, nothing inside, its corners below: ' + JSON.stringify([inside, sheet.positions[mid * 3 + 1], sheet.positions[1]]));
  // a flag in the wind
  const flag = (wind) => { const fw = P.createPhysics(); const f = J.cloth(fw, { width: 2, height: 1, columns: 16, rows: 9, position: [0, 3, 0], pins: 'left', wind }); run(fw, 4); return [fw, f]; };
  const [, still] = flag([0, 0, 0]), [fw, blown] = flag([8, 0, 3]);
  const tip = (f) => [f.positions[15 * 3], f.positions[15 * 3 + 1], f.positions[15 * 3 + 2]];
  assert(tip(blown)[1] > tip(still)[1] + 0.3 && tip(blown)[2] > tip(still)[2] + 0.2, 'the wind lifts the flag and blows it its way: ' + JSON.stringify([tip(still), tip(blown)]));
  const snap = fw.snapshot(); run(fw, 1); const one = Array.from(blown.positions).join();
  fw.restore(snap); run(fw, 1);
  assertEqual(Array.from(blown.positions).join(), one, 'played back: the same');
  const [, twin] = flag([8, 0, 3]);
  assertEqual(Array.from(twin.positions).join(), Array.from(flag([8, 0, 3])[1].positions).join(), 'and twice: the same');
  assert(blown.normals().length === blown.count * 3 && blown.indices.length === 15 * 8 * 6, 'what drawing it needs');
});

t('JT4: <Cloth of={ sheet }> in a scene: its mesh is the sheet\'s points, not a copy; before each picture it takes where the last step left them and which way each faces', async () => {
  const [P, J] = await kits();
  const { glForTests } = await import('./scene.js');
  const kit = await glForTests(), G = kit.G;
  const w = P.createPhysics(), sheet = J.cloth(w, { width: 1, height: 1, columns: 5, rows: 5, position: [0, 2, 0], pins: 'top' });
  const geo = G.clothGeometry(sheet);
  assert(geo.attributes.position.data === sheet.positions && geo.index.data === sheet.indices && geo.count === 4 * 4 * 6, 'the same numbers');
  const v0 = geo.attributes.position.version;
  assertEqual(geo.sync(), false, 'nothing stepped: nothing to take');
  run(w, 0.5);
  assertEqual(geo.sync(), true); assert(geo.attributes.position.version > v0 && geo.attributes.normal.version > 1, 'stepped: taken');
  const n = geo.attributes.normal.data;
  assert(Math.abs(Math.hypot(n[0], n[1], n[2]) - 1) < 1e-5, 'unit normals');
  const m = await kit.mountWith(`
    component App(sheet) {
      render { <Scene><Cloth of={ sheet } color="#c8102e" /></Scene> }
    }`, { sheet }, 'Cloth');
  const scene = m.scene;
  const meshes = kit.meshes(scene).filter((m) => m.geometry && m.geometry.attributes.position.data === sheet.positions);
  assertEqual(meshes.length, 1, 'one mesh, drawn from the sheet');
  assertEqual(meshes[0].material.cull, 'none', 'both sides, by default');
  m.unmount();
});

export const jointTests = tests;
