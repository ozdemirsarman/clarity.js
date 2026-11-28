// serpentine/rig.js — the macro camera and your hands.
//
// Cinematic: the camera drifts around one snake's head at macro distance, racks focus to
// it, and moves on to the next snake every few seconds. Touch anything and it is yours:
// drag a snake (it hangs from your finger like a rope and complains when let go), drag
// empty space to orbit, pinch or scroll to zoom, tap to focus — on a snake it also follows
// that snake. Left alone for a while, the cinematic camera comes back.

import { floorY } from './sim.js';

/** A point, with the few moves the rig needs. */
class P3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  times(k) { this.x *= k; this.y *= k; this.z *= k; return this; }
  lerp(v, k) { this.x += (v.x - this.x) * k; this.y += (v.y - this.y) * k; this.z += (v.z - this.z) * k; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
}
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** camera: the scene's Camera (@clarity-js/gl); fog: { density }; lens: the scene's effects (its uniforms.uFocus is racked). */
export function createRig({ nest, camera, canvas, fog, lens, onHero, onGrab, onFirstTouch }) {
  const { sim, bodies } = nest;
  const eye = new P3(camera.position[0], camera.position[1], camera.position[2]);     // where the lens is
  const viewDir = () => new P3(-camera.world[8], -camera.world[9], -camera.world[10]);
  const target = new P3(0, 0.25, 0);
  const want = new P3();
  const focusPt = new P3(0, 0.25, 0);
  const sph = { r: 2.2, theta: 0.6, phi: 0.95 };
  const goal = { r: 1.5, theta: 0.6, phi: 0.95 };
  let mode = 'cinematic';
  let hero = 0, heroTimer = 0, idle = 0, follow = false;
  let overview = true, shots = 0;          // the first picture is the whole knot
  const knot = { x: 0, y: 0.3, z: 0, r: 1.4, set: false };
  function measureKnot(dt) {
    let cx = 0, cy = 0, cz = 0;
    const P = sim.pos, n = sim.total;
    for (let p = 0; p < n; p++) { cx += P[p * 3]; cy += P[p * 3 + 1]; cz += P[p * 3 + 2]; }
    cx /= n; cy /= n; cz /= n;
    let r2 = 0;
    for (let p = 0; p < n; p++) { const dx = P[p * 3] - cx, dy = P[p * 3 + 1] - cy, dz = P[p * 3 + 2] - cz; const d = dx * dx + dy * dy + dz * dz; if (d > r2) r2 = d; }
    const r = Math.sqrt(r2) + 0.16, k = knot.set ? 1 - Math.exp(-dt * 1.5) : 1;
    knot.x += (cx - knot.x) * k; knot.y += (cy - knot.y) * k; knot.z += (cz - knot.z) * k; knot.r += (r - knot.r) * k; knot.set = true;
  }
  // distance from which the whole knot fits the narrower side of the picture
  function fitDistance() {
    const v = (camera.fov * Math.PI) / 360, h = Math.atan(Math.tan(v) * (canvas.clientWidth / Math.max(1, canvas.clientHeight)));
    return (knot.r / Math.sin(Math.min(v, h))) * 0.88;     // the bounding sphere is generous: a heap seen from above is smaller
  }
  function setOverview(how = 'user') {
    overview = true; heroTimer = 0; follow = false; focusMode = 'knot';
    if (mode === 'free') { goal.r = fitDistance(); goal.phi = 0.84; }
    onHero?.(-1, how);
  }
  let focus = 2.0, focusMode = 'knot';
  let autoReturn = true;
  let touched = false;

  const pointers = new Map();
  let drag = null;          // { kind: 'orbit'|'grab', x, y, t, moved, plane }
  let pinch0 = 0, pinchR = 0;
  // the plane a held snake is dragged in: through the point it was caught at, facing the lens
  const plane = { n: new P3(0, 0, 1), p: new P3() }, hit = new P3();
  const ray = { origin: new P3(), direction: new P3() };

  function setRay(e) {
    const r = canvas.getBoundingClientRect();
    const got = camera.ray(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.origin.set(got.origin[0], got.origin[1], got.origin[2]); ray.direction.set(got.direction[0], got.direction[1], got.direction[2]);
    return ray;
  }
  /** Where the ray meets the drag plane (written into `out`), or null. */
  function onPlane(rr, out) {
    const down = rr.direction.dot(plane.n);
    if (Math.abs(down) < 1e-9) return null;
    const t = ((plane.p.x - rr.origin.x) * plane.n.x + (plane.p.y - rr.origin.y) * plane.n.y + (plane.p.z - rr.origin.z) * plane.n.z) / down;
    if (t < 0) return null;
    return out.set(rr.origin.x + rr.direction.x * t, rr.origin.y + rr.direction.y * t, rr.origin.z + rr.direction.z * t);
  }
  function pickAt(e) {
    const rr = setRay(e);
    return sim.pick(rr.origin.x, rr.origin.y, rr.origin.z, rr.direction.x, rr.direction.y, rr.direction.z);
  }
  function floorHit(e) {
    const rr = setRay(e);
    // march to the nest floor (a gentle bowl): good enough for focusing on the ground
    for (let t = 0.05; t < 30; t += 0.02) {
      const x = rr.origin.x + rr.direction.x * t, y = rr.origin.y + rr.direction.y * t, z = rr.origin.z + rr.direction.z * t;
      if (y <= floorY(x, z) + 0.02) return new P3(x, y, z);
    }
    return null;
  }

  function wake() {
    idle = 0;
    if (!touched) { touched = true; onFirstTouch?.(); }
  }

  function setHero(k, how = 'user') {
    const was = overview;
    hero = (k + bodies.length) % bodies.length;
    overview = false;
    heroTimer = 0;
    follow = true;
    focusMode = 'hero';
    if (was && mode === 'free') goal.r = Math.min(goal.r, 1.5);       // come in from the wide shot
    onHero?.(hero, how);
  }

  // camera direction for a profile of the hero's head: its side (whichever faces out of
  // the pile), raised and slightly ahead of the snout
  function profileView() {
    const b = bodies[hero], sp = b.sp;
    const f = b.frameAt((sp.headLen * sp.radius * 0.45) / sp.length);
    const h = sim.headOf(hero);
    const rl = Math.hypot(h.x, h.z) || 1;
    const sg = (f.sd[0] * h.x + f.sd[2] * h.z) / rl >= 0 ? 1 : -1;
    let x = f.sd[0] * sg * 0.8 + f.dr[0] * 0.75 - f.t[0] * 0.2;
    let y = f.sd[1] * sg * 0.8 + f.dr[1] * 0.75 - f.t[1] * 0.2;
    let z = f.sd[2] * sg * 0.8 + f.dr[2] * 0.75 - f.t[2] * 0.2;
    y = Math.max(y, 0.4);                                     // from above: never the chin, never the ground
    const l = Math.hypot(x, y, z) || 1;
    return { theta: Math.atan2(z / l, x / l), phi: Math.acos(y / l) };
  }

  // the snake whose head is most out in the open: high in the pile and not covered
  function nextVisibleHero() {
    let best = (hero + 1) % bodies.length, bestScore = -1e9;
    for (let k = 0; k < bodies.length; k++) {
      if (k === hero) continue;
      const h = sim.headOf(k);
      let cover = 0;
      for (let p = 0; p < sim.total; p++) {
        if (sim.owner[p] === k) continue;
        const dx = sim.pos[p * 3] - h.x, dz = sim.pos[p * 3 + 2] - h.z;
        if (dx * dx + dz * dz < 0.03 && sim.pos[p * 3 + 1] > h.y + 0.02) cover++;
      }
      const score = h.y * 2 + Math.hypot(h.x, h.z) * 0.4 - cover * 0.6 + Math.random() * 0.3 + (k === (hero + 1) % bodies.length ? 0.15 : 0);
      if (score > bestScore) { bestScore = score; best = k; }
    }
    return best;
  }

  function onDown(e) {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    wake();
    if (pointers.size === 2) {
      // second finger: pinch, and let go of whatever the first finger held
      if (drag?.kind === 'grab') { sim.endGrab(); onGrab?.(-1); }
      const [a, b] = [...pointers.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y); pinchR = goal.r;
      drag = { kind: 'pinch' };
      return;
    }
    const p = pickAt(e);
    if (p) {
      mode = 'free';
      plane.n.copy(viewDir()).times(-1); plane.p.set(p.x, p.y, p.z);
      sim.startGrab(p.snake, p.node, p.x, p.y, p.z);
      drag = { kind: 'grab', x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, snake: p.snake, point: p };
      onGrab?.(p.snake);
    } else {
      drag = { kind: 'orbit', x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    }
  }

  function onMove(e) {
    const pt = pointers.get(e.pointerId);
    if (e.pointerType === 'mouse' && !drag) {
      // hover: the snakes notice the cursor
      const f = floorHit(e);
      if (f) sim.setPointer(true, f.x, f.y, f.z);
    }
    if (!pt) return;
    const dx = e.clientX - pt.x, dy = e.clientY - pt.y;
    pt.x = e.clientX; pt.y = e.clientY;
    if (!drag) return;
    wake();
    if (drag.kind === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      goal.r = clamp(pinchR * (pinch0 / Math.max(d, 1)), 0.75, 8);
      mode = 'free';
      return;
    }
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.kind === 'grab') {
      const rr = setRay(e);
      if (onPlane(rr, hit)) {
        const fy = floorY(hit.x, hit.z) + 0.05;
        sim.moveGrab(hit.x, Math.max(hit.y, fy), hit.z);
        sim.setPointer(true, hit.x, hit.y, hit.z);
      }
    } else if (drag.kind === 'orbit' && drag.moved > 4) {
      mode = 'free';
      if (!overview) follow = false;
      goal.theta -= dx * 0.0062;
      goal.phi = clamp(goal.phi - dy * 0.0048, 0.28, 1.38);
      const f = floorHit(e);
      if (f) sim.setPointer(true, f.x, f.y, f.z);
    }
  }

  function onUp(e) {
    pointers.delete(e.pointerId);
    if (!drag) return;
    const quick = performance.now() - (drag.t ?? 0) < 320 && (drag.moved ?? 0) < 8;
    if (drag.kind === 'grab') {
      sim.endGrab();
      onGrab?.(-1);
      if (quick) { mode = 'free'; setHero(drag.snake, 'tap'); }
    } else if (drag.kind === 'orbit' && quick) {
      // tap on nothing: rack focus to the ground there
      const f = floorHit(e);
      if (f && !overview) { focusPt.copy(f); focusMode = 'point'; follow = false; mode = 'free'; }
    }
    if (pointers.size === 0) { drag = null; if (e.pointerType !== 'mouse') sim.setPointer(false); }
  }

  function onWheel(e) {
    e.preventDefault();
    wake();
    mode = 'free';
    goal.r = clamp(goal.r * Math.exp(e.deltaY * 0.0012), 0.75, 8);
  }
  function onLeave() { if (!drag) sim.setPointer(false); }

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  const tmp = new P3(), tmp2 = new P3();
  const portrait = () => canvas.clientHeight > canvas.clientWidth * 1.15;
  let lookUp = 0, snap = true, cut = false;
  // is the line from the camera to the head crossing another snake?
  function occluded(head) {
    const cx = eye.x, cy = eye.y, cz = eye.z;
    const vx = head.x - cx, vy = head.y - cy, vz = head.z - cz;
    const L2 = vx * vx + vy * vy + vz * vz;
    if (L2 < 1e-6) return false;
    for (let p = 0; p < sim.total; p++) {
      if (sim.owner[p] === hero && sim.index[p] < 14) continue;
      const px = sim.pos[p * 3] - cx, py = sim.pos[p * 3 + 1] - cy, pz = sim.pos[p * 3 + 2] - cz;
      const t = (px * vx + py * vy + pz * vz) / L2;
      if (t <= 0.04 || t >= 0.9) continue;
      const qx = px - vx * t, qy = py - vy * t, qz = pz - vz * t;
      const r = sim.rad[p] * 0.9;
      if (qx * qx + qy * qy + qz * qz < r * r) return true;
    }
    return false;
  }
  function update(dt, time) {
    idle += dt;
    if (mode === 'free' && autoReturn && idle > 16 && !drag) { mode = 'cinematic'; if (!overview) { follow = true; focusMode = 'hero'; } }
    // a phone held upright: widen the vertical field of view so the picture is as wide
    // as about 26° (a 30° vertical lens on a tall screen would show a sliver)
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const fov = Math.max(30, (2 * Math.atan(Math.tan((13 * Math.PI) / 180) / Math.max(aspect, 0.2)) * 180) / Math.PI);
    if (Math.abs(camera.fov - fov) > 0.05) camera.perspective(fov);
    measureKnot(dt);
    if (mode === 'cinematic' && overview) {
      // the establishing shot: all eight, slowly circled
      heroTimer += dt;
      if (heroTimer > (shots === 0 ? 10 : 7)) { shots = 1; setHero(nextVisibleHero(), 'auto'); }
      goal.theta += dt * 0.09;
      goal.r = fitDistance();
      goal.phi = 0.84 + 0.05 * Math.sin(time * 0.11);
    } else if (mode === 'cinematic') {
      heroTimer += dt;
      if (heroTimer > 11) { if (++shots % 4 === 0) setOverview('auto'); else setHero(nextVisibleHero(), 'auto'); }
      // a portrait: the head seen from its side (the side facing out of the pile), a little
      // from the front and above — the way a macro photographer would frame it
      const pv = profileView();
      const drift = 0.3 * Math.sin(time * 0.05 + hero);
      let d = pv.theta + drift - goal.theta;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      goal.theta += d * Math.min(1, dt * 0.5);
      goal.r = 1.05 + 0.25 * Math.sin(time * 0.13);
      goal.phi = Math.min(1.2, Math.max(0.55, pv.phi)) + 0.08 * Math.sin(time * 0.09);
    }
    const head = bodies[hero].headPoint();
    if (snap && overview) {
      // first frame: the whole knot, already framed
      target.set(knot.x, knot.y, knot.z); want.copy(target);
      sph.r = goal.r = fitDistance(); sph.phi = goal.phi = 0.84; sph.theta = goal.theta = 0.9;
    } else if (snap) {
      target.copy(head); want.copy(head);
      const pv = profileView();
      goal.theta = sph.theta = pv.theta;
      sph.r = goal.r = 1.15; sph.phi = goal.phi = Math.min(1.2, Math.max(0.55, pv.phi));
    }
    if (overview) want.set(knot.x, knot.y, knot.z);
    else if (follow && mode === 'free' && sph.r > 2.2) {
      want.set(0, 0.3, 0).lerp(head, clamp((3.2 - sph.r) / 1.0, 0, 1));
    } else if (follow) want.copy(head);
    else if (mode === 'free' && focusMode === 'point') want.lerp(focusPt, Math.min(1, dt * 0.8));
    else want.copy(target);
    const k = cut ? 1 : 1 - Math.exp(-dt * (mode === 'cinematic' ? 1.4 : 2.6)), k2 = cut ? 1 : 1 - Math.exp(-dt * 2.2);
    if (cut && !overview && mode === 'cinematic') { const pv = profileView(); goal.theta = pv.theta; goal.phi = Math.min(1.2, Math.max(0.55, pv.phi)); goal.r = 1.15; }
    target.lerp(want, k);
    sph.r += (goal.r - sph.r) * k2;
    sph.phi += (goal.phi - sph.phi) * k2;
    sph.theta += (goal.theta - sph.theta) * k2;
    if (snap && overview) { focus = sph.r; snap = false; }
    if (snap) {
      // settle the occlusion lift before the first picture
      for (let i = 0; i < 14; i++) {
        const ph = Math.max(0.22, sph.phi + lookUp);
        eye.set(target.x + sph.r * Math.sin(ph) * Math.cos(sph.theta), target.y + sph.r * Math.cos(ph), target.z + sph.r * Math.sin(ph) * Math.sin(sph.theta));
        if (!occluded(head)) break;
        lookUp = Math.max(-0.62, lookUp - 0.05);
      }
      focus = eye.distanceTo(head);
      snap = false;
    }
    // cinematic: if other snakes block the view of the head, rise above them
    if (overview) lookUp += (0 - lookUp) * Math.min(1, dt * 2);
    else if (mode === 'cinematic' || (follow && !drag)) {
      const blocked = occluded(head);
      lookUp += blocked ? -dt * (mode === 'cinematic' ? 0.55 : 0.3) : dt * 0.12;
      lookUp = Math.max(-0.62, Math.min(0, lookUp));
    } else lookUp += (0 - lookUp) * Math.min(1, dt);
    const phi = Math.max(0.22, sph.phi + lookUp);
    eye.set(
      target.x + sph.r * Math.sin(phi) * Math.cos(sph.theta),
      target.y + sph.r * Math.cos(phi),
      target.z + sph.r * Math.sin(phi) * Math.sin(sph.theta));
    const fy = floorY(eye.x, eye.z) + (mode === 'cinematic' ? 0.32 : 0.12);
    if (eye.y < fy) eye.y = fy;
    // keep the lens out of the snakes
    for (let pass = 0; pass < 2; pass++) {
      for (let p = 0; p < sim.total; p++) {
        const dx = eye.x - sim.pos[p * 3], dy = eye.y - sim.pos[p * 3 + 1], dz = eye.z - sim.pos[p * 3 + 2];
        const r = sim.rad[p] + camera.near * 2 + 0.05;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r * r || d2 < 1e-10) continue;
        const d = Math.sqrt(d2), k = (r - d) / d;
        eye.x += dx * k; eye.y += dy * k; eye.z += dz * k;
      }
    }
    // compose: aim a little below the head so the head sits in the upper part of the
    // frame and the knot under it fills the picture (phones also have the card below)
    const aimDrop = overview ? sph.r * (portrait() ? 0.075 : 0) : sph.r * (portrait() ? 0.1 : 0.08);
    camera.place([eye.x, eye.y, eye.z], [target.x, target.y - aimDrop, target.z]);

    // the air between lens and subject stays clear; the dark closes in behind it
    if (fog) fog.density = 0.23 / Math.max(1, eye.distanceTo(target));
    // rack focus — on a snake, to the near side of its head, where the eye is
    let fp = focusPt;
    if (focusMode === 'knot') fp = tmp2.set(knot.x, knot.y, knot.z);
    else if (focusMode === 'hero') {
      fp = tmp2.copy(eye).sub(head);
      const l = fp.length() || 1;
      fp.times(Math.min(l * 0.5, bodies[hero].sp.radius * 0.45) / l).add(head);
    }
    const d = tmp.copy(fp).sub(eye).dot(viewDir());
    focus += (Math.max(0.15, d) - focus) * (1 - Math.exp(-dt * 3.2));
    if (cut) focus = Math.max(0.15, d);
    if (lens) lens.uniforms.uFocus.value = focus;
    cut = false;
  }

  function dispose() {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('wheel', onWheel);
  }

  return {
    update, dispose, setHero, setOverview, pickVisible: () => nextVisibleHero(),
    /** Jump straight to the current shot instead of gliding to it (a hard cut). */
    cut() { cut = true; },
    get hero() { return overview ? -1 : hero; },
    get overview() { return overview; },
    get mode() { return mode; },
    get focus() { return focus; },
    setCinematic(on) { autoReturn = on; mode = on ? 'cinematic' : 'free'; if (on && !overview) { follow = true; focusMode = 'hero'; } },
    // ‹ › step through: the knot, then each snake, then the knot again
    nudge(dir) {
      const n = bodies.length, at = overview ? -1 : hero, to = ((at + 1 + dir) % (n + 1) + (n + 1)) % (n + 1) - 1;
      if (to < 0) setOverview('user'); else { setHero(to, 'user'); if (mode === 'free') follow = true; }
    },
    get lens() { return lens; },
    set lens(l) { lens = l; },
  };
}
