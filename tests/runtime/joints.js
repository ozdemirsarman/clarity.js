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

t('JT2b: a light cart at full throttle runs flat (its wheels stop it sliding together, not each all of it: no hopping, no rolling over), and pushes a gate on its hinge open and drives on through, upright; a motor told to turn wakes the door it turns', async () => {
  const [P, J] = await kits();
  const make = (gate) => {
    const w = P.createPhysics(); w.body({ shape: 'plane', friction: 0.9 });
    const chassis = w.body({ shape: 'box', size: [1.3, 0.32, 2.1], position: [0, 0.75, 6], mass: 320, friction: 0.5 });
    const wheel = (x, z, steer) => ({ at: [x, -0.12, z], radius: 0.3, rest: 0.26, stiffness: 26000, damping: 2800, steer, drive: !steer, grip: 1.25 });
    const v = J.vehicle(w, chassis, { wheels: [wheel(-0.7, -0.74, true), wheel(0.7, -0.74, true), wheel(-0.7, 0.74, false), wheel(0.7, 0.74, false)], engine: 2600 });
    let door = null;
    if (gate) {
      const post = w.body({ shape: 'box', size: [0.22, 1.6, 0.22], position: [-1.7, 0.8, -1.5] });
      door = w.body({ shape: 'box', size: [3.2, 1.15, 0.09], position: [0.03, 0.72, -1.5], mass: 28 });
      J.hinge(w, door, post, { at: [-1.57, 0.72, -1.5], axis: [0, 1, 0], limits: [-100, 100] });
    }
    return { w, chassis, v, door };
  };
  const tilt = (q) => 2 * Math.hypot(q[0], q[2]);          // how far it leans or pitches, about (radians, small)
  const flat = make(false);
  let lean = 0, off = 0, steps = 0;
  for (let i = 0; i < 150; i++) { flat.v.drive(flat.v.speed > 6 ? 0 : 1, 0, 0); flat.w.step(1 / 60); if (i > 30) { lean = Math.max(lean, Math.abs(2 * flat.chassis.quaternion[2])); off += flat.v.wheels.filter((x) => !x.contact).length; steps += 4; } }
  assert(flat.v.speed > 5 && lean < 0.02 && off / steps < 0.1 && Math.abs(flat.chassis.position[0]) < 0.05, 'flat and straight at speed: ' + JSON.stringify([flat.v.speed, lean, off / steps, flat.chassis.position[0]]));
  const g = make(true);
  let worst = 0, opened = 0;
  for (let i = 0; i < 180; i++) { g.v.drive(1, 0, 0); g.w.step(1 / 60); worst = Math.max(worst, tilt(g.chassis.quaternion)); const q = g.door.quaternion; opened = Math.max(opened, 2 * Math.abs(Math.asin(Math.min(1, Math.abs(q[1]))))); }
  assert(g.chassis.position[2] < -4 && worst < 0.3 && opened > 0.8, 'through the gate, upright, the gate swung open: ' + JSON.stringify([g.chassis.position[2], worst, opened]));
  // a motor told to turn wakes what it turns: a door that has fallen asleep opens when its motor is set
  const dw = P.createPhysics(), frame = dw.body({ shape: 'box', size: [0.2, 2, 0.2], position: [0, 1, 0] }), door = dw.body({ shape: 'box', size: [1, 2, 0.05], position: [0.8, 1, 0], mass: 20 });
  const h = J.hinge(dw, door, frame, { at: [0.3, 1, 0], axis: [0, 1, 0], limits: [-100, 100] });
  run(dw, 4);
  const slept = door.sleeping;
  h.motor = { speed: 1, most: 200 }; run(dw, 1);
  assert(slept && !door.sleeping && Math.abs(Math.atan2(h.angle[1], h.angle[0])) > 0.6, 'asleep, then turned by its motor: ' + JSON.stringify([slept, door.sleeping, h.angle]));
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

t('JT4: <Cloth of={ sheet }> in a scene: its mesh is the sheet\'s points, not a copy; before each picture it takes where the last step left them and which way each faces, the way its triangles face', async () => {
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
  // the normals point the way the triangles face (counter-clockwise, the side a picture calls its front): a sheet
  // in its own x–y plane faces +z, so its front is lit as its front and its back, turned round, as its back
  const flat = J.cloth(P.createPhysics(), { width: 1, height: 1, columns: 3, rows: 3, pins: 'top' }), fn = flat.normals(), X = flat.positions, I = flat.indices;
  const e1 = [X[I[1] * 3] - X[I[0] * 3], X[I[1] * 3 + 1] - X[I[0] * 3 + 1]], e2 = [X[I[2] * 3] - X[I[0] * 3], X[I[2] * 3 + 1] - X[I[0] * 3 + 1]];
  assert(e1[0] * e2[1] - e1[1] * e2[0] > 0 && fn[2] > 0.99 && fn[8 * 3 + 2] > 0.99, 'faces +z, as its triangles do: ' + JSON.stringify([...fn.slice(0, 3)]));
  const m = await kit.mountWith(`
    component App(sheet) {
      render { <Scene><Cloth of={ sheet } color="#c8102e" /></Scene> }
    }`, { sheet }, 'Cloth');
  const scene = m.scene;
  const meshes = kit.meshes(scene).filter((m) => m.geometry && m.geometry.attributes.position.data === sheet.positions);
  assertEqual(meshes.length, 1, 'one mesh, drawn from the sheet');
  assertEqual(meshes[0].material.cull, 'none', 'both sides, by default');
  m.unmount();
  // a soft body is drawn the same way: its skin, its front
  const S = await import(pathToFileURL(path.join(SRC, 'soft.js')).href), w2 = P.createPhysics(), jelly = S.softBody(w2, { shape: 'box', segments: 2, position: [0, 2, 0] });
  const m2 = await kit.mountWith(`
    component App(jelly) {
      render { <Scene><SoftBody of={ jelly } color="#ff5a7a" /></Scene> }
    }`, { jelly }, 'SoftBody');
  const skin = kit.meshes(m2.scene).filter((m) => m.geometry && m.geometry.attributes.position.data === jelly.positions);
  assertEqual(skin.length + ' ' + skin[0].material.cull + ' ' + skin[0].geometry.count, '1 back ' + jelly.indices.length, 'one mesh, drawn from the body\'s points, its front only, every triangle of its skin');
  const before = skin[0].geometry.attributes.normal.data[1];
  w2.body({ shape: 'plane' }); for (let i = 0; i < 90; i++) w2.step(1 / 60);
  m2.step();
  assert(jelly.positions[1] < 1 && skin[0].geometry.attributes.position.data[1] === jelly.positions[1] && typeof before === 'number', 'stepped: the mesh is where the body is');
  m2.unmount();
});

t('SB1: soft bodies: a block and a ball are made with the room and the skin their size says; a block of jelly falls, squashes on the floor, comes to rest in its own shape and keeps its room; a ball pumped up is rounder and bounces; nothing of them goes into the floor or into a box; a pinned corner holds; the same twice, and played back', async () => {
  const [P] = await kits(), S = await import(pathToFileURL(path.join(SRC, 'soft.js')).href);
  // as made: the room the skin encloses, turned outwards
  const w0 = P.createPhysics({ gravity: [0, 0, 0] });
  const made = S.softBody(w0, { shape: 'box', size: [1, 2, 0.5], segments: [2, 4, 1], position: [3, 1, 0] });
  assert(Math.abs(made.rest - 1) < 1e-9 && made.count === 3 * 5 * 2 && made.indices.length === 2 * 3 * (2 * 4 + 4 * 1 + 2 * 1) * 2, 'a block 1 × 2 × 0.5: a cubic metre of room, a point at every corner of its cells, two triangles to each square of its skin: ' + [made.rest, made.count, made.indices.length]);
  const nb = made.normals(), c0 = made.centre();
  let outward = 0; for (let i = 0; i < made.count; i++) outward += (made.positions[i * 3] - c0[0]) * nb[i * 3] + (made.positions[i * 3 + 1] - c0[1]) * nb[i * 3 + 1] + (made.positions[i * 3 + 2] - c0[2]) * nb[i * 3 + 2] > 0 ? 1 : 0;
  assertEqual(outward, made.count, 'its normals look outwards');
  const round = S.softBody(w0, { shape: 'ball', radius: 0.5, segments: 16 }), full = 4 / 3 * Math.PI * 0.125;
  assert(round.rest > full * 0.9 && round.rest < full && round.count === 2 + 7 * 16 + 1, 'a ball: nearly the room of a ball of its radius (it has flat faces), a point more in its middle: ' + [round.rest, full, round.count]);
  run(w0, 1);
  assert(dist(made.centre(), [3, 1, 0]) < 1e-9 && Math.abs(made.volume - 1) < 1e-9, 'with nothing pulling at it, it stays as it was made');
  assertEqual(String(P.createPhysics && (() => { try { S.softBody({}, {}); return 'made'; } catch (e) { return /createPhysics/.test(e.message); } })()), 'true', 'a world that is not one is refused');

  // jelly on a floor
  const w = P.createPhysics();
  w.body({ shape: 'plane' });
  const jelly = S.softBody(w, { shape: 'box', size: [1, 1, 1], segments: 3, position: [0, 2, 0], stiffness: 0.5 });
  let lowest = Infinity, flattest = Infinity, through = 0;
  const heightOf = (b) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < b.count; i++) { const y = b.positions[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; } return [lo, hi]; };
  for (let i = 0; i < 240; i++) { w.step(1 / 60); const [lo, hi] = heightOf(jelly); if (lo < -1e-6) through++; lowest = Math.min(lowest, lo); if (i > 30) flattest = Math.min(flattest, hi - lo); }
  const [lo, hi] = heightOf(jelly), mid = jelly.centre();
  assertEqual(through, 0, 'no point of it ever goes into the floor');
  assert(flattest < 0.93, 'it squashes when it lands: at its flattest ' + flattest.toFixed(3) + ' of a metre high');
  assert(Math.abs(lo - 0.02) < 0.01 && hi - lo > 0.9 && hi - lo < 1.02 && Math.abs(mid[0]) < 0.01 && Math.abs(mid[2]) < 0.01, 'and comes to rest on the floor, its own height again, where it fell: ' + JSON.stringify([lo, hi, mid]));
  assert(Math.abs(jelly.volume / jelly.rest - 1) < 0.03 && Math.hypot(...jelly.moved()) < 2e-4, 'with the room it was made with, and still: ' + [jelly.volume, Math.hypot(...jelly.moved())]);
  // firmer jelly squashes less
  const squash = (stiffness) => { const sw = P.createPhysics(); sw.body({ shape: 'plane' }); const b = S.softBody(sw, { shape: 'box', size: [1, 1, 1], segments: 3, position: [0, 2, 0], stiffness }); let flat = Infinity; for (let i = 0; i < 120; i++) { sw.step(1 / 60); const [a, z] = heightOf(b); if (i > 30) flat = Math.min(flat, z - a); } return flat; };
  assert(squash(0.2) < squash(0.9) - 0.03, 'soft jelly squashes further than firm: ' + [squash(0.2), squash(0.9)]);

  // a ball: it bounces, and each bounce is lower; pumped up it is larger
  const drop = (bounce) => { const bw = P.createPhysics(); bw.body({ shape: 'plane' }); const b = S.softBody(bw, { shape: 'ball', radius: 0.4, segments: 12, position: [0, 2, 0], stiffness: 0.9, damping: 0.002, bounce }); const tops = []; let was = 2, rising = false, down = 0, up = 0; for (let i = 0; i < 400; i++) { bw.step(1 / 60); const y = b.centre()[1], v = (y - was) * 60; if (v < down) down = v; if (!tops.length && v > up) up = v; if (y < was && rising) tops.push(was); rising = y > was; was = y; } return { tops, down, up, b }; };
  const rubber = drop(0.6), clay = drop(0);
  assert(rubber.tops.length >= 2 && rubber.tops[0] > 0.6 && rubber.tops[1] < rubber.tops[0], 'a rubber ball dropped from two metres comes back up, lower each time: ' + rubber.tops.slice(0, 3).map((v) => v.toFixed(2)));
  assert(Math.abs(rubber.up / -rubber.down - 0.6) < 0.06, 'it leaves the floor with the share of its speed it was told to: ' + (rubber.up / -rubber.down).toFixed(3));
  assert((clay.tops[0] ?? 0) < 0.5 && Math.abs(rubber.b.volume / rubber.b.rest - 1) < 0.02, 'with no bounce it lands and stays; and the ball has kept its room: ' + [clay.tops[0], rubber.b.volume / rubber.b.rest]);
  const w3 = P.createPhysics({ gravity: [0, 0, 0] }), b3 = S.softBody(w3, { shape: 'ball', radius: 0.4, segments: 12, pressure: 1.5 });
  run(w3, 2);
  assert(b3.volume > b3.rest * 1.4 && b3.volume < b3.rest * 1.51, 'pumped up to one and a half times its room it swells to that: ' + (b3.volume / b3.rest).toFixed(3));

  // on a box and a ball of the world: nothing inside them; a pinned corner holds
  const w4 = P.createPhysics(); w4.body({ shape: 'plane' });
  const crate = w4.body({ shape: 'box', size: [1, 1, 1], position: [0, 0.5, 0] }), stone = w4.body({ shape: 'sphere', radius: 0.4, position: [2, 0.4, 0] });
  const onBox = S.softBody(w4, { shape: 'box', size: [0.6, 0.6, 0.6], segments: 2, position: [0.3, 2, 0] }), onBall = S.softBody(w4, { shape: 'ball', radius: 0.3, position: [2.1, 2, 0] });
  const hung = S.softBody(w4, { shape: 'box', size: [0.4, 0.4, 0.4], segments: 2, position: [-3, 3, 0], pins: [26] });
  const pinned = [hung.positions[26 * 3], hung.positions[26 * 3 + 1], hung.positions[26 * 3 + 2]];
  let inside = 0;
  for (let i = 0; i < 300; i++) {
    w4.step(1 / 60);
    for (const b of [onBox, onBall]) for (let k = 0; k < b.count; k++) {
      const p = [b.positions[k * 3], b.positions[k * 3 + 1], b.positions[k * 3 + 2]];
      if (Math.abs(p[0]) < 0.5 - 1e-6 && p[1] < 1 - 1e-6 && Math.abs(p[2]) < 0.5 - 1e-6) inside++;
      if (dist(p, stone.position) < 0.4 - 1e-6) inside++;
    }
  }
  assert(inside === 0 && crate.position[1] === 0.5, 'nothing of a soft body is ever inside a box or a ball of the world, and they are not moved by it: ' + inside);
  assert(dist([hung.positions[26 * 3], hung.positions[26 * 3 + 1], hung.positions[26 * 3 + 2]], pinned) < 1e-9 && hung.centre()[1] < 2.95 && hung.centre()[1] > 2.4, 'a pinned corner holds, and the rest hangs from it: ' + hung.centre());
  hung.unpin(26); run(w4, 2);
  assert(hung.centre()[1] < 0.5, 'let go, it falls');

  // the same twice; played back; taken out
  const again = () => { const ww = P.createPhysics(); ww.body({ shape: 'plane' }); const b = S.softBody(ww, { shape: 'ball', radius: 0.4, position: [0, 1.5, 0] }); b.push([1, 0, 0.5]); run(ww, 1.5); return [ww, b]; };
  const [wa, ba] = again(), [, bb] = again();
  assertEqual(Array.from(ba.positions).join(), Array.from(bb.positions).join(), 'the same world stepped twice: the same to the last bit');
  assert(ba.centre()[0] > 0.5, 'a push sends it on its way: ' + ba.centre());
  const snap = wa.snapshot(); run(wa, 1); const later = Array.from(ba.positions).join();
  wa.restore(snap); run(wa, 1);
  assertEqual(Array.from(ba.positions).join(), later, 'played back from a snapshot: the same');
  ba.remove(); const kept = Array.from(ba.positions).join(); run(wa, 0.5);
  assertEqual(Array.from(ba.positions).join(), kept, 'taken out of the world, it is stepped no more');
});

export const jointTests = tests;
