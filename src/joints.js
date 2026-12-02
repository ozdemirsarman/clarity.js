/**
 * Clarity.js — joints, cars and cloth for the physics kit (1.11)
 *
 * They plug into a world made with createPhysics() and are stepped with it, by the same rules: plain
 * numbers, no clock, no chance, only + − × ÷ and square roots inside a step (a sine or a cosine is used
 * once, when a joint's limits or a car's steering lock are given), so the same world and the same steps
 * give the same result in every browser, in Node and in a replay; snapshot() and restore() keep them too.
 *
 *   import { createPhysics } from '@ozsarman/clarityjs/physics'
 *   import { hinge, ballJoint, fixedJoint, vehicle, cloth } from '@ozsarman/clarityjs/joints'
 *
 *   const door = world.body({ shape: 'box', size: [1, 2, 0.1], position: [0.5, 1, 0], mass: 10 })
 *   hinge(world, frame, door, { at: [0, 1, 0], axis: [0, 1, 0], limits: [0, 110], motor: { speed: 1, most: 20 } })
 *
 *   const car = vehicle(world, chassis, { wheels: [{ at: [-0.8, -0.3, -1.3], steer: true }, …], engine: 4000 })
 *   car.drive(throttle, steer, brake)            // each frame: −1 … 1, −1 … 1, 0 … 1
 *
 *   const flag = cloth(world, { width: 2, height: 1.2, columns: 24, rows: 15, position: [0, 3, 0], pins: 'left', wind: [6, 0, 1] })
 *   flag.positions                                // where every point is now: <Cloth of={ flag }> in @clarity-js/gl draws it
 */

import { quatFromEuler } from './physics.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const madd = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.sqrt(dot(a, a));
const unit = (a) => { const l = length(a); return l > 1e-12 ? scale(a, 1 / l) : [0, 1, 0]; };
function rotate(q, v) {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
const conj = (q) => [-q[0], -q[1], -q[2], q[3]];
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const RAD = Math.PI / 180;
// a direction square to n (any one), and one square to both
function across(n) { const t = unit(Math.abs(n[0]) > 0.57 ? [n[1], -n[0], 0] : [0, n[2], -n[1]]); return [t, cross(n, t)]; }
// 3 × 3 matrices as nine numbers, row by row
const mv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
function inverse3(m) {
  const a = m[4] * m[8] - m[5] * m[7], b = m[5] * m[6] - m[3] * m[8], c = m[3] * m[7] - m[4] * m[6], det = m[0] * a + m[1] * b + m[2] * c;
  if (!(Math.abs(det) > 1e-18)) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const k = 1 / det;
  return [a * k, (m[2] * m[7] - m[1] * m[8]) * k, (m[1] * m[5] - m[2] * m[4]) * k, b * k, (m[0] * m[8] - m[2] * m[6]) * k, (m[2] * m[3] - m[0] * m[5]) * k, c * k, (m[1] * m[6] - m[0] * m[7]) * k, (m[0] * m[4] - m[1] * m[3]) * k];
}
const ZERO9 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
// [r]× M [r]×, the part of a point's stiffness that comes from turning
function skewSandwich(r, M) {
  const S = [0, -r[2], r[1], r[2], 0, -r[0], -r[1], r[0], 0], T = new Array(9), O = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) T[i * 3 + j] = S[i * 3] * M[j] + S[i * 3 + 1] * M[3 + j] + S[i * 3 + 2] * M[6 + j];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) O[i * 3 + j] = T[i * 3] * S[j] + T[i * 3 + 1] * S[3 + j] + T[i * 3 + 2] * S[6 + j];
  return O;
}

const STIFF = 0.2;                                         // how much of a joint's error is put right in one step

function plugOf(world) {
  if (!world || !world._plug) throw new Error('[clarity] joints: give the world createPhysics() made');
  return world._plug;
}
// what a joint needs of each of its two bodies this step: how easy it is to move and to turn (none for a body that does not move)
function side(P, b) {
  if (!b || !b.invMass || b.sleeping) return { m: 0, I: ZERO9 };
  return { m: b.invMass, I: b._I || P.inertiaOf(b) };
}
function push(b, s, j, r) {                                 // an impulse j at offset r from its middle
  if (!s.m) return;
  b.velocity[0] += j[0] * s.m; b.velocity[1] += j[1] * s.m; b.velocity[2] += j[2] * s.m;
  const w = mv(s.I, cross(r, j)); b.angularVelocity[0] += w[0]; b.angularVelocity[1] += w[1]; b.angularVelocity[2] += w[2];
}
function twist(b, s, t) {                                   // an angular impulse t
  if (!s.m) return;
  const w = mv(s.I, t); b.angularVelocity[0] += w[0]; b.angularVelocity[1] += w[1]; b.angularVelocity[2] += w[2];
}
const spinOf = (b) => (b ? b.angularVelocity : [0, 0, 0]);
const placeOf = (b) => (b ? b.position : [0, 0, 0]);
const turnOf = (b) => (b ? b.quaternion : [0, 0, 0, 1]);

// The point every joint has: a spot on a and a spot on b kept together (b may be null: a spot in the world).
function anchor(a, b, at) {
  return { la: rotate(conj(a.quaternion), sub(at, a.position)), lb: b ? rotate(conj(b.quaternion), sub(at, b.position)) : [...at] };
}
function makeJoint(world, a, b, kind, keep) {
  const P = plugOf(world);
  if (!a) throw new Error(`[clarity] ${kind}: give the body it holds`);
  const joint = { kind, a, b, broken: false, impulse: 0, breakAt: Infinity, ...keep };
  const solver = {
    prepare(dt) {
      if (joint.broken) return;
      if (a.sleeping && b && !b.sleeping && b.invMass) P.wake(a);
      if (b && b.sleeping && !a.sleeping && a.invMass) P.wake(b);
      const m = joint.motor;                                // a motor told to turn wakes what it turns (a gate asleep, then held open)
      if (m && m.most > 0 && Math.abs(m.speed ?? 0) > 0.01) { if (a.sleeping && a.invMass) P.wake(a); if (b && b.sleeping && b.invMass) P.wake(b); }
      joint._prepare(P, dt);
    },
    solve(dt) { if (!joint.broken && joint._ready) joint._solve(P, dt); },
  };
  P.solvers.push(solver);
  const link = { a, b };
  if (b) P.links.push(link);
  /** Take the joint out of the world: the bodies are free of each other. */
  joint.remove = () => { const i = P.solvers.indexOf(solver); if (i >= 0) P.solvers.splice(i, 1); const k = P.links.indexOf(link); if (k >= 0) P.links.splice(k, 1); joint.broken = true; P.wake(a); if (b) P.wake(b); return joint; };
  return joint;
}
// the point part of every joint: one 3 × 3 solve a pass
function pointPrepare(j, P, dt) {
  const { a, b } = j, sa = side(P, a), sb = side(P, b);
  j._sa = sa; j._sb = sb;
  j._ra = rotate(a.quaternion, j.la); j._rb = b ? rotate(b.quaternion, j.lb) : [0, 0, 0];
  const pa = add(a.position, j._ra), pb = b ? add(b.position, j._rb) : j.lb;
  j._err = sub(pb, pa);
  const K = [sa.m + sb.m, 0, 0, 0, sa.m + sb.m, 0, 0, 0, sa.m + sb.m], Ka = skewSandwich(j._ra, sa.I), Kb = skewSandwich(j._rb, sb.I);
  for (let i = 0; i < 9; i++) K[i] -= Ka[i] + Kb[i];
  j._K = inverse3(K); j._bias = scale(j._err, STIFF / dt); j._ready = sa.m + sb.m > 0; j._sum = [0, 0, 0];
}
function pointSolve(j) {
  const { a, b } = j, va = add(a.velocity, cross(a.angularVelocity, j._ra)), vb = b ? add(b.velocity, cross(b.angularVelocity, j._rb)) : [0, 0, 0];
  const rel = sub(vb, va), lam = mv(j._K, scale(add(rel, j._bias), -1));
  j._sum = add(j._sum, lam);
  push(a, j._sa, scale(lam, -1), j._ra); if (b) push(b, j._sb, lam, j._rb);
}
function strained(j, dt) {                                  // how hard it pulled this step (newtons), and whether that broke it
  j.impulse = length(j._sum || [0, 0, 0]);
  if (j.impulse / dt > j.breakAt) j.remove();
}

/**
 * A ball joint: a spot of `a` and a spot of `b` stay together and the two turn freely about it (a rope's
 * links, a pendulum, a shoulder). b may be null: the spot is held in the world. at: the spot, in the world,
 * where the two are now (a's middle when not given). breakAt: the pull (newtons) that breaks it.
 * → { kind, a, b, impulse, remove(), broken }.
 */
export function ballJoint(world, a, b, { at = null, breakAt = Infinity } = {}) {
  const j = makeJoint(world, a, b, 'ball', { ...anchor(a, b, at ?? a.position), breakAt });
  j._prepare = (P, dt) => pointPrepare(j, P, dt);
  j._solve = () => pointSolve(j);
  plugOf(world).after.push((dt) => { if (!j.broken && j._ready) strained(j, dt); });
  return j;
}

/**
 * A hinge: `a` and `b` held at a spot and turning about one axis only, as a door on its hinges, a wheel
 * on its axle, the joints of an arm. at: the spot (in the world); axis: the way the axis lies (in the
 * world, as the two are now). limits: [least, most] in degrees, how far a may turn against b from where it
 * is now (none: all the way round). motor: { speed (radians a second), most (the most it pulls, newton
 * metres) }: it turns a at that speed against b, as hard as it may; set joint.motor later to change it.
 * The angle, the limits and the motor are a's against b's (b null: against the world).
 * breakAt. → { kind, a, b, angle (cos and sin of how far it has turned: [c, s]), motor, limits, impulse, remove() }.
 */
export function hinge(world, a, b, { at = null, axis = [0, 1, 0], limits = null, motor = null, breakAt = Infinity } = {}) {
  const ax = unit(axis), [u] = across(ax);
  const j = makeJoint(world, a, b, 'hinge', {
    ...anchor(a, b, at ?? a.position), breakAt, motor,
    axA: rotate(conj(a.quaternion), ax), axB: b ? rotate(conj(b.quaternion), ax) : ax,
    refA: rotate(conj(a.quaternion), u), refB: b ? rotate(conj(b.quaternion), u) : u,
    // the limits as the cosine and sine of each end: worked out here, once
    lo: limits ? [Math.cos(limits[0] * RAD), Math.sin(limits[0] * RAD)] : null, hi: limits ? [Math.cos(limits[1] * RAD), Math.sin(limits[1] * RAD)] : null,
    limits, angle: [1, 0],
  });
  j._prepare = (P, dt) => {
    pointPrepare(j, P, dt);
    const { a: A, b: B, _sa: sa, _sb: sb } = j, Isum = new Array(9);
    for (let i = 0; i < 9; i++) Isum[i] = sa.I[i] + sb.I[i];
    const a1 = rotate(A.quaternion, j.axA), a2 = B ? rotate(B.quaternion, j.axB) : j.axB, [t1, t2] = across(a1);
    // the axes kept together: b's axis has no part along the two directions square to a's
    j._rows = [t1, t2].map((t) => { const J = cross(a2, t), k = dot(J, mv(Isum, J)); return { J, k: k > 1e-12 ? 1 / k : 0, bias: (STIFF / dt) * dot(t, a2) }; });
    j._axis = a1; const ka = dot(a1, mv(Isum, a1)); j._kAxis = ka > 1e-12 ? 1 / ka : 0;
    // how far b has turned against a, about the axis: the cosine and sine, from where each one's mark points
    const u1 = rotate(A.quaternion, j.refA), v = B ? rotate(B.quaternion, j.refB) : j.refB, v1 = sub(v, scale(a1, dot(v, a1))), lv = length(v1) || 1;
    const c = dot(u1, v1) / lv, s = -dot(a1, cross(u1, v1)) / lv;      // how far a has turned against b
    j.angle = [c, s];
    // past a limit: sin(angle − limit), an error as good as the angle itself when it is small
    j._past = 0;
    if (j.hi && s * j.hi[0] - c * j.hi[1] > 0 && c * j.hi[0] + s * j.hi[1] > -0.5) j._past = s * j.hi[0] - c * j.hi[1];
    else if (j.lo && c * j.lo[1] - s * j.lo[0] > 0 && c * j.lo[0] + s * j.lo[1] > -0.5) j._past = -(c * j.lo[1] - s * j.lo[0]);
    j._limitSum = 0; j._motorSum = 0; j._ready = j._ready || false;
  };
  j._solve = (P, dt) => {
    pointSolve(j);
    const { a: A, b: B, _sa: sa, _sb: sb } = j, rel = () => sub(spinOf(B), spinOf(A)), mine = () => -dot(j._axis, rel());      // a's turning against b, about the axis
    for (const r of j._rows) {
      const lam = -(dot(r.J, rel()) + r.bias) * r.k;
      twist(A, sa, scale(r.J, -lam)); if (B) twist(B, sb, scale(r.J, lam));
    }
    const m = j.motor;
    if (m && m.most > 0) {                                  // turn at its speed, pulling no harder than it may
      const lam = -(mine() - (m.speed ?? 0)) * j._kAxis, most = m.most * dt, was = j._motorSum;
      j._motorSum = Math.max(-most, Math.min(most, was + lam));
      const d = j._motorSum - was; twist(A, sa, scale(j._axis, d)); if (B) twist(B, sb, scale(j._axis, -d));
    }
    if (j._past) {                                          // a limit pushes only back towards where b may be
      const lam = -(mine() + (STIFF / dt) * j._past) * j._kAxis, was = j._limitSum;
      j._limitSum = j._past > 0 ? Math.min(0, was + lam) : Math.max(0, was + lam);
      const d = j._limitSum - was; twist(A, sa, scale(j._axis, d)); if (B) twist(B, sb, scale(j._axis, -d));
    }
  };
  plugOf(world).after.push((dt) => { if (!j.broken && j._ready) strained(j, dt); });
  return j;
}

/**
 * Glue: `a` and `b` held at a spot and turned together, as one thing (b may be null: held in the world
 * as it is now). breakAt: the pull (newtons) that breaks it: a wall of glued bricks that a ball knocks apart.
 */
export function fixedJoint(world, a, b, { at = null, breakAt = Infinity } = {}) {
  const j = makeJoint(world, a, b, 'fixed', { ...anchor(a, b, at ?? (b ? scale(add(a.position, b.position), 0.5) : a.position)), breakAt, rest: qmul(conj(turnOf(b)), a.quaternion) });
  j._prepare = (P, dt) => {
    pointPrepare(j, P, dt);
    const Isum = new Array(9); for (let i = 0; i < 9; i++) Isum[i] = j._sa.I[i] + j._sb.I[i];
    j._KI = inverse3(Isum);
    // the turn a still has to make to stand as it stood against b: twice the vector part of the difference
    const want = qmul(turnOf(j.b), j.rest), e = qmul(want, conj(j.a.quaternion)), k = e[3] < 0 ? -2 : 2;
    j._turnBias = scale([e[0] * k, e[1] * k, e[2] * k], STIFF / dt);
  };
  j._solve = (P, dt) => {
    pointSolve(j);
    const rel = sub(spinOf(j.b), spinOf(j.a)), lam = mv(j._KI, scale(add(rel, j._turnBias), -1));
    twist(j.a, j._sa, scale(lam, -1)); if (j.b) twist(j.b, j._sb, lam);
  };
  plugOf(world).after.push((dt) => { if (!j.broken && j._ready) strained(j, dt); });
  return j;
}

/**
 * A car: a body (the chassis) on wheels that are rays, not bodies: each wheel looks down from where it is
 * fixed, a spring holds the chassis up, and its tyre grips the ground along and across its way.
 *   wheels: [{ at (on the chassis, its own space), radius (0.35), rest (0.3: the spring's free length),
 *            stiffness (20000 N/m), damping (2500), steer (true: it turns), drive (true: the engine turns it),
 *            grip (1.2: the most it takes along and across, times what it carries) }]
 *   up ([0, 1, 0]) and forward ([0, 0, −1]): the chassis's own up and front
 *   engine (newtons, at full throttle, shared by the driven wheels; 3000), brake (newtons a wheel; 6000),
 *   lock (degrees: the most the wheels turn; 35), roll (0.015: how soon it rolls to a stop)
 * → { drive(throttle −1 … 1, steer −1 … 1, brake 0 … 1), speed (metres a second along its way), wheels
 *   [{ contact, compression, spin, steer, position, quaternion }], remove() }.
 */
export function vehicle(world, chassis, { wheels = [], up = [0, 1, 0], forward = [0, 0, -1], engine = 3000, brake = 6000, lock = 35, roll = 0.015 } = {}) {
  const P = plugOf(world), U = unit(up), F = unit(forward), half = Math.tan((lock * RAD) / 2);      // the lock's half-angle tangent: worked out here, once
  const ws = wheels.map((w) => ({ at: [...w.at], radius: w.radius ?? 0.35, rest: w.rest ?? 0.3, stiffness: w.stiffness ?? 20000, damping: w.damping ?? 2500, steers: w.steer ?? false, drives: w.drive ?? true, grip: w.grip ?? 1.2, contact: false, compression: 0, spin: 0, steer: [1, 0], load: 0, length: w.rest ?? 0.3, hit: null }));
  const input = { throttle: 0, steer: 0, brake: 0 };
  const driven = Math.max(1, ws.filter((w) => w.drives).length);
  const car = {
    chassis, wheels: ws,
    drive(throttle = 0, steer = 0, brakeOn = 0) { input.throttle = Math.max(-1, Math.min(1, +throttle || 0)); input.steer = Math.max(-1, Math.min(1, +steer || 0)); input.brake = Math.max(0, Math.min(1, +brakeOn || 0)); if (input.throttle || input.steer) P.wake(chassis); return car; },
    get speed() { return dot(chassis.velocity, rotate(chassis.quaternion, F)); },
    remove() { const i = P.before.indexOf(step); if (i >= 0) P.before.splice(i, 1); const k = P.extras.indexOf(kept); if (k >= 0) P.extras.splice(k, 1); return car; },
  };
  const skip = (b) => b === chassis;
  function step(dt) {
    if (chassis.sleeping && !input.throttle && !input.steer) return;
    const q = chassis.quaternion, up = rotate(q, U), fwd = rotate(q, F), right = cross(fwd, up);
    // the steering angle's cosine and sine from tan(θ/2) = steer · tan(lock/2): arithmetic, no sines
    const t = input.steer * half, c = (1 - t * t) / (1 + t * t), s = (2 * t) / (1 + t * t);
    const m = chassis.invMass, I = P.inertiaOf(chassis);            // as it is turned now (a restored snapshot has its own turn)
    const pushes = [];                                       // every wheel works from the same moment: worked out first, given together (no wheel goes first)
    const ease = (p, d) => { const r = sub(p, chassis.position), x = cross(r, d); return m + dot(x, mv(I, x)); };       // how readily the chassis gives at p along d
    const down = scale(up, -1);
    for (const w of ws) {
      const from = add(chassis.position, rotate(q, w.at)), reach = w.rest + w.radius;
      const hit = world.raycast(from, down, reach, skip);
      w.hit = hit; w.contact = !!hit;
    }
    // each tyre's share of stopping the chassis sliding: the wheels on the ground stop it together, not each of them all of it
    const share = 1 / Math.max(1, ws.filter((w) => w.contact).length);
    for (const w of ws) {
      w.steer = w.steers ? [c, -s] : [1, 0];
      const hit = w.hit;
      if (!hit) { w.compression = 0; w.length = w.rest; w.load = 0; w.spin += input.throttle * (w.drives ? 1 : 0) * dt * 8 * (1 - 0.1 * dt); continue; }
      w.length = Math.max(0, hit.distance - w.radius); w.compression = w.rest - w.length;
      const p = hit.point, v = sub(P.velocityAt(chassis, p), hit.body && hit.body.invMass ? P.velocityAt(hit.body, p) : [0, 0, 0]);
      // the spring and its damper hold the chassis up, along the ground's normal
      const n = hit.normal, closing = -dot(v, up), F_ = Math.max(0, w.stiffness * w.compression + w.damping * closing);
      w.load = F_;
      pushes.push([scale(n, F_ * dt), p, hit.body]);
      // the tyre: its way along the ground, turned by the steering
      const way0 = add(scale(fwd, c), scale(right, w.steers ? s : 0)), wayG = unit(sub(w.steers ? way0 : fwd, scale(n, dot(w.steers ? way0 : fwd, n)))), sideG = cross(n, wayG);
      const vAlong = dot(v, wayG), vSide = dot(v, sideG);
      w.spin += (vAlong / w.radius) * dt;
      const most = w.grip * F_ * dt;
      // across: as much as stops it sliding sideways; along: the engine, the brake and rolling
      let jSide = (-vSide / Math.max(ease(p, sideG), 1e-9)) * share;
      let jAlong = (w.drives ? (input.throttle * engine) / driven : 0) * dt;
      const stop = (-vAlong / Math.max(ease(p, wayG), 1e-9)) * share;
      if (input.brake > 0) { const b = input.brake * brake * dt; jAlong += Math.max(-b, Math.min(b, stop)); }
      jAlong += Math.max(-roll * F_ * dt, Math.min(roll * F_ * dt, stop));
      const total = Math.sqrt(jSide * jSide + jAlong * jAlong);
      if (total > most && total > 0) { jSide *= most / total; jAlong *= most / total; }      // the tyre slides: it gives no more than its grip
      pushes.push([add(scale(sideG, jSide), scale(wayG, jAlong)), p, hit.body]);
    }
    for (const [j, p, other] of pushes) { chassis.impulse(j, p); if (other && other.invMass) other.impulse(scale(j, -1), p); }
  }
  // for a picture: where each wheel is and how it is turned (not part of a step: a sine here changes nothing in the world)
  for (const w of ws) {
    Object.defineProperty(w, 'position', { get: () => add(chassis.position, rotate(chassis.quaternion, sub(w.at, scale(U, w.length)))) });
    Object.defineProperty(w, 'quaternion', { get: () => {
      const st = [U[0] * Math.sqrt((1 - w.steer[0]) / 2) * Math.sign(w.steer[1] || 1), U[1] * Math.sqrt((1 - w.steer[0]) / 2) * Math.sign(w.steer[1] || 1), U[2] * Math.sqrt((1 - w.steer[0]) / 2) * Math.sign(w.steer[1] || 1), Math.sqrt((1 + w.steer[0]) / 2)];
      const axle = cross(F, U), h = -w.spin / 2, sp = [axle[0] * Math.sin(h), axle[1] * Math.sin(h), axle[2] * Math.sin(h), Math.cos(h)];
      return qmul(chassis.quaternion, qmul(st, sp));
    } });
  }
  P.before.push(step);
  const kept = { save: () => ({ input: { ...input }, wheels: ws.map((w) => [w.spin, w.compression, w.length, w.contact, w.steer[0], w.steer[1], w.load]) }), load: (o) => { Object.assign(input, o.input); o.wheels.forEach((v, i) => { const w = ws[i]; if (!w) return; [w.spin, w.compression, w.length, w.contact] = v; w.steer = [v[4], v[5]]; w.load = v[6]; }); } };
  P.extras.push(kept);
  return car;
}

/**
 * Cloth: a sheet of points held to their neighbours, which falls, folds, drapes over bodies, is held by
 * pins and blown by the wind.
 *   width, height (in the world), columns, rows (points across and down; 20 × 20), position (its middle),
 *   rotation (heading-pitch-roll; the sheet lies in its own x–y plane, rows going down −y), mass (all of it; 1)
 *   stretch (0 … 1: how hard it keeps its length; 1), shear (0 … 1: how hard it keeps its squares square; 0.1),
 *   bend (0 … 1: how hard it keeps flat; 0.1),
 *   damping (0.01: of its speed, a step), iterations (8), thickness (0.02: how far it keeps off bodies),
 *   friction (0.4: against bodies), wind ([0, 0, 0] m/s), drag (1)
 *   pins: 'top' | 'left' | 'corners' | [indices] | [{ index, body, at }]: points held where they are, or to a body
 *   (at: where on the body, its own space; none: where the point is now)
 * → { positions (Float32Array, x y z of each point, row by row), indices, uvs, count, columns, rows,
 *   pin(index, body?, at?), unpin(index), normals(), wind, version (goes up every step), remove() }.
 */
export function cloth(world, { width = 1, height = 1, columns = 20, rows = 20, position = [0, 0, 0], rotation = [0, 0, 0], mass = 1, stretch = 1, shear = 0.1, bend = 0.1, damping = 0.01, iterations = 8, thickness = 0.02, friction = 0.4, wind = [0, 0, 0], drag = 1, pins = 'top' } = {}) {
  const P = plugOf(world), n = columns * rows, q = quatFromEuler(...rotation);
  const X = new Float64Array(n * 3), O = new Float64Array(n * 3), inv = new Float64Array(n).fill(n / mass);
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const i = r * columns + c, local = [(c / (columns - 1) - 0.5) * width, (0.5 - r / (rows - 1)) * height, 0], p = add(position, rotate(q, local));
    X.set(p, i * 3); O.set(p, i * 3);
  }
  // what holds it together: its neighbours (stretch), across the diagonals (shear) and one further on (bend)
  const links = [];
  const join = (i, k, stiff) => { const dx = X[i * 3] - X[k * 3], dy = X[i * 3 + 1] - X[k * 3 + 1], dz = X[i * 3 + 2] - X[k * 3 + 2]; links.push(i, k, Math.sqrt(dx * dx + dy * dy + dz * dz), stiff); };
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const i = r * columns + c;
    if (c + 1 < columns) join(i, i + 1, stretch);
    if (r + 1 < rows) join(i, i + columns, stretch);
    if (c + 1 < columns && r + 1 < rows) { join(i, i + columns + 1, shear); join(i + 1, i + columns, shear); }
    if (bend > 0 && c + 2 < columns) join(i, i + 2, bend);
    if (bend > 0 && r + 2 < rows) join(i, i + 2 * columns, bend);
  }
  const L = Float64Array.from(links);
  const indices = new Uint32Array((columns - 1) * (rows - 1) * 6), uvs = new Float32Array(n * 2);
  for (let r = 0, k = 0; r < rows - 1; r++) for (let c = 0; c < columns - 1; c++) { const i = r * columns + c; indices.set([i, i + columns, i + 1, i + 1, i + columns, i + columns + 1], k); k += 6; }
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) { uvs[(r * columns + c) * 2] = c / (columns - 1); uvs[(r * columns + c) * 2 + 1] = r / (rows - 1); }
  const held = new Map();                                    // point → { body, at } (a body's own space) or { place } (the world)
  const positions = new Float32Array(n * 3);
  const sheet = {
    positions, indices, uvs, count: n, columns, rows, wind: [...wind], version: 0, thickness,
    /** Hold point `index` where it is now, or to `body` (at: where on it, its own space; none: where the point is now). */
    pin(index, body = null, at = null) {
      const p = [X[index * 3], X[index * 3 + 1], X[index * 3 + 2]];
      held.set(index, body ? { body, at: at ? [...at] : rotate(conj(body.quaternion), sub(p, body.position)) } : { place: at ? [...at] : p });
      inv[index] = 0; return sheet;
    },
    /** Let point `index` go. */
    unpin(index) { held.delete(index); inv[index] = n / mass; return sheet; },
    /** A normal for every point (the way the sheet faces there, the side its triangles turn to the eye, counter-clockwise), for drawing it lit. */
    normals(out = new Float32Array(n * 3)) {
      out.fill(0);
      for (let k = 0; k < indices.length; k += 3) {
        const a = indices[k] * 3, b = indices[k + 1] * 3, c = indices[k + 2] * 3;
        const f = cross([X[b] - X[a], X[b + 1] - X[a + 1], X[b + 2] - X[a + 2]], [X[c] - X[a], X[c + 1] - X[a + 1], X[c + 2] - X[a + 2]]);
        for (const v of [a, b, c]) { out[v] += f[0]; out[v + 1] += f[1]; out[v + 2] += f[2]; }
      }
      for (let i = 0; i < n; i++) { const l = Math.sqrt(out[i * 3] * out[i * 3] + out[i * 3 + 1] * out[i * 3 + 1] + out[i * 3 + 2] * out[i * 3 + 2]) || 1; out[i * 3] /= l; out[i * 3 + 1] /= l; out[i * 3 + 2] /= l; }
      return out;
    },
    remove() { const i = P.after.indexOf(step); if (i >= 0) P.after.splice(i, 1); const k = P.extras.indexOf(kept); if (k >= 0) P.extras.splice(k, 1); return sheet; },
  };
  const pinList = pins === 'top' ? Array.from({ length: columns }, (_, c) => c) : pins === 'left' ? Array.from({ length: rows }, (_, r) => r * columns) : pins === 'corners' ? [0, columns - 1] : Array.isArray(pins) ? pins : [];
  for (const p of pinList) typeof p === 'number' ? sheet.pin(p) : sheet.pin(p.index, p.body ?? null, p.at ?? null);
  const copy = () => { for (let i = 0; i < n * 3; i++) positions[i] = X[i]; sheet.version++; };
  copy();
  // a body as a shape a point is kept out of: sphere, capsule, box and plane (meshes of triangles are passed through)
  function keepOut(i, b, pad) {
    const sh = b.shape, x = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]];
    let out = null;
    if (sh.type === 'plane') { const d = dot(sh.normal, x) - sh.offset; if (d < pad) out = madd(x, sh.normal, pad - d); }
    else {
      const l = rotate(conj(b.quaternion), sub(x, b.position));
      if (sh.type === 'sphere') { const d = length(l), r = sh.radius + pad; if (d < r && d > 1e-12) out = add(b.position, rotate(b.quaternion, scale(l, r / d))); }
      else if (sh.type === 'capsule') { const y = Math.max(-sh.half, Math.min(sh.half, l[1])), e = [l[0], l[1] - y, l[2]], d = length(e), r = sh.radius + pad; if (d < r && d > 1e-12) out = add(b.position, rotate(b.quaternion, add([0, y, 0], scale(e, r / d)))); }
      else if (sh.type === 'box') {
        const h = sh.half.map((v) => v + pad);
        if (Math.abs(l[0]) < h[0] && Math.abs(l[1]) < h[1] && Math.abs(l[2]) < h[2]) {        // inside: out through the nearest face
          const g = [h[0] - Math.abs(l[0]), h[1] - Math.abs(l[1]), h[2] - Math.abs(l[2])], k = g[0] <= g[1] && g[0] <= g[2] ? 0 : g[1] <= g[2] ? 1 : 2, m = [...l];
          m[k] = l[k] >= 0 ? h[k] : -h[k];
          out = add(b.position, rotate(b.quaternion, m));
        }
      }
    }
    if (!out) return;
    // friction: of what the point moved this step along the surface, a share is taken back
    const moved = sub(x, [O[i * 3], O[i * 3 + 1], O[i * 3 + 2]]), nrm = unit(sub(out, x)), along_ = sub(moved, scale(nrm, dot(moved, nrm)));
    const p = madd(out, along_, -friction);
    X[i * 3] = p[0]; X[i * 3 + 1] = p[1]; X[i * 3 + 2] = p[2];
  }
  function step(dt) {
    const g = world.gravity, dt2 = dt * dt, keep = 1 - damping;
    // the wind presses on each triangle by how squarely it meets it
    const F = new Float64Array(n * 3), w = sheet.wind, area = (width * height) / ((columns - 1) * (rows - 1) * 2);
    if (w[0] || w[1] || w[2]) for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k] * 3, b = indices[k + 1] * 3, c = indices[k + 2] * 3;
      const nr = unit(cross([X[b] - X[a], X[b + 1] - X[a + 1], X[b + 2] - X[a + 2]], [X[c] - X[a], X[c + 1] - X[a + 1], X[c + 2] - X[a + 2]]));
      const v = [0, 1, 2].map((d) => w[d] - ((X[a + d] - O[a + d]) + (X[b + d] - O[b + d]) + (X[c + d] - O[c + d])) / (3 * dt));
      const vn = dot(v, nr), vt = sub(v, scale(nr, vn));
      const f = add(scale(nr, (0.5 * drag * 1.2 * area * vn * Math.abs(vn)) / 3), scale(vt, (0.05 * drag * 1.2 * area * length(vt)) / 3));      // it presses on the sheet, and drags a little along it
      for (const p of [a, b, c]) { F[p] += f[0]; F[p + 1] += f[1]; F[p + 2] += f[2]; }
    }
    for (let i = 0; i < n; i++) {
      if (!inv[i]) continue;
      for (let d = 0; d < 3; d++) { const k = i * 3 + d, x = X[k], v = (x - O[k]) * keep; O[k] = x; X[k] = x + v + (g[d] + F[k] * inv[i]) * dt2; }
    }
    for (const [i, h] of held) {                             // pinned points: where they are held
      const p = h.body ? add(h.body.position, rotate(h.body.quaternion, h.at)) : h.place;
      O[i * 3] = X[i * 3]; O[i * 3 + 1] = X[i * 3 + 1]; O[i * 3 + 2] = X[i * 3 + 2];
      X[i * 3] = p[0]; X[i * 3 + 1] = p[1]; X[i * 3 + 2] = p[2];
    }
    const near = world.bodies.filter((b) => b.shape.type !== 'mesh');
    for (let it = 0; it < iterations; it++) {
      for (let k = 0; k < L.length; k += 4) {
        const i = L[k], j = L[k + 1], rest = L[k + 2], stiff = L[k + 3], wi = inv[i], wj = inv[j];
        if (!(wi + wj)) continue;
        const dx = X[j * 3] - X[i * 3], dy = X[j * 3 + 1] - X[i * 3 + 1], dz = X[j * 3 + 2] - X[i * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1e-12) continue;
        const s = (stiff * (d - rest)) / (d * (wi + wj));
        X[i * 3] += dx * s * wi; X[i * 3 + 1] += dy * s * wi; X[i * 3 + 2] += dz * s * wi;
        X[j * 3] -= dx * s * wj; X[j * 3 + 1] -= dy * s * wj; X[j * 3 + 2] -= dz * s * wj;
      }
      if (it === iterations - 1 || it % 2 === 1) for (const b of near) {
        const lo = b.shape.type === 'plane' ? null : bodyReach(b, thickness);
        for (let i = 0; i < n; i++) {
          if (!inv[i]) continue;
          if (lo && (Math.abs(X[i * 3] - b.position[0]) > lo || Math.abs(X[i * 3 + 1] - b.position[1]) > lo || Math.abs(X[i * 3 + 2] - b.position[2]) > lo)) continue;
          keepOut(i, b, thickness);
        }
      }
    }
    copy();
  }
  P.after.push(step);
  const kept = { save: () => ({ X: Array.from(X), O: Array.from(O), wind: [...sheet.wind], held: [...held].map(([i, h]) => [i, h.body ? h.body.id : null, h.at ?? h.place]) }), load: (o) => { X.set(o.X); O.set(o.O); sheet.wind = [...o.wind]; copy(); } };
  P.extras.push(kept);
  return sheet;
}
// how far from its middle a body reaches, with some to spare
function bodyReach(b, pad) {
  const s = b.shape;
  if (s.type === 'sphere') return s.radius + pad;
  if (s.type === 'capsule') return s.radius + s.half + pad;
  if (s.type === 'box') return Math.sqrt(s.half[0] * s.half[0] + s.half[1] * s.half[1] + s.half[2] * s.half[2]) + pad;
  return Infinity;
}
