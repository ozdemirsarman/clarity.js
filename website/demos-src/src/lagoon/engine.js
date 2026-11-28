// lagoon/engine.js — puts the place, the animals, the spray, the hour of the day and the eye
// together and moves them on by one step of time. The page owns the clock and the controls; this
// owns the picture.
//
//   const lagoon = createLagoon({ quality })
//   <Scene root={ lagoon.root } effects={ lagoon.lens } … onCreated={ (api) => lagoon.attach(api) } />
//   frame((dt) => lagoon.step(dt, aspect))
//
// The eye has two places to be. In the air it looks down at the lagoon and can come closer
// (zoom) and move over it (pan). In a dive it goes under the surface beside a coral head and
// looks along the bottom: turn to look round, swim forward and back, and come up again.

import { Node } from '@clarity-js/gl';
import { createRipples } from '../../../../skills/clarity-gl-vfx/recipes/ripples.js';
import { createLens } from '../../../../skills/clarity-gl-vfx/recipes/lens.js';
import { createParticles } from '../../../../skills/clarity-gl-vfx/recipes/particles.js';
import { createShake, createPulse, damp } from '../../../../skills/clarity-gl-vfx/recipes/juice.js';
import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';
import { createSim, RADIUS, depthAt } from './sim.js';
import { buildWorld } from './world.js';
import { createLife } from './creatures.js';
import { EXTENT } from './glsl.js';

const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const MAX_ZOOM = 9;

/** The hours: where the sun (at night, the moon) stands, its light, the sky's light and colours, and how the lens is set. */
export const TIMES = {
  sunrise: { dir: unit([0.74, 0.3, -0.38]), sun: [1.95, 1.2, 0.72], sky: [0.3, 0.33, 0.47], top: [0.3, 0.46, 0.9], low: [1.5, 0.95, 0.6], night: 0, exposure: 1.05, lights: [1.06, 1, 0.94] },
  day: { dir: unit([-0.36, 0.8, -0.48]), sun: [1.5, 1.42, 1.27], sky: [0.3, 0.38, 0.5], top: [0.25, 0.55, 1.07], low: [0.78, 0.98, 1.19], night: 0, exposure: 1, lights: [1, 1, 1] },
  sunset: { dir: unit([-0.74, 0.28, -0.36]), sun: [2.15, 1.12, 0.52], sky: [0.34, 0.31, 0.46], top: [0.34, 0.36, 0.78], low: [1.8, 0.8, 0.36], night: 0, exposure: 1.05, lights: [1.08, 0.99, 0.9] },
  night: { dir: unit([0.34, 0.74, 0.42]), sun: [0.1, 0.16, 0.3], sky: [0.03, 0.055, 0.12], top: [0.006, 0.014, 0.05], low: [0.02, 0.04, 0.1], night: 1, exposure: 1.5, lights: [0.94, 1, 1.1] },
};

export function createLagoon({ quality = 'high', seed = 3 } = {}) {
  const hi = quality === 'high', rand = seeded(seed + 31);
  const sim = createSim({ seed });
  const now = JSON.parse(JSON.stringify(TIMES.day));       // the hour as it is this moment, on its way to the one that was asked for
  const U = {
    uTime: { value: 0 }, uSunDir: { value: now.dir }, uSun: { value: now.sun }, uSkyLight: { value: now.sky }, uSkyTop: { value: now.top }, uSkyLow: { value: now.low },
    uNight: { value: 0 }, uEye: { value: [0, 30, 16, 0] }, uClear: { value: 1 },
    tWater: { value: null }, uWaterTexel: { value: [1 / 128, 1 / 128] }, tLife: { value: null }, uPatch: { value: new Float32Array(32) },
  };
  const world = buildWorld(U, sim, { seed, quality }), life = createLife(U, sim, { quality, seed });

  // spray and mist over the water, specks of plankton just under it, and what drifts past a diver's mask
  const specks = createParticles({ max: hi ? 520 : 260, look: 'glow', blend: 'alpha', order: 20, fade: [0.25, 0.5] });
  const snow = createParticles({ max: 220, look: 'glow', blend: 'alpha', order: 21, fade: [0.3, 0.4] });
  const spray = createParticles({ max: hi ? 420 : 200, look: 'glow', blend: 'alpha', order: 40, fade: [0.02, 0.4] });
  const mist = createParticles({ max: 90, look: 'puff', blend: 'alpha', order: 41, sort: true, fade: [0.08, 0.7], key: [1.9, 1.85, 1.75], ambient: [0.75, 0.85, 1.0], keyDir: U.uSunDir.value });
  const root = new Node();
  root.add(world.root, life.root, specks.node, snow.node, spray.node, mist.node);

  const beyond = [0.004, 0.05, 0.12];              // what is past the edge of everything: the deep sea from the air, the water itself from below
  const lens = createLens({ quality, background: beyond, threshold: 1.35, knee: 0.5 });
  Object.assign(lens.look, { bloom: 0.2, vignette: 0.42, saturation: 1.12, contrast: 1.04, exposure: 1.0, grain: 1 / 260 });
  const shake = createShake({ amount: 0.5, frequency: 17 }), thump = createPulse({ decay: 0.3 });
  const bommies = sim.corals.filter((c) => c.alone);
  // where the eye is asked to be (want) and where it is (cam)
  const want = { zoom: 1, x: 0, z: 0, dive: false, yaw: -Math.PI / 2, pitch: -0.08, px: 0, pz: 2 };
  const cam = { zoom: 1, x: 0, z: 0, d: 0, yaw: -Math.PI / 2, pitch: -0.08, px: 0, pz: 2, py: -1, dist: 60, fovY: 26 };
  const eye = [0, 30, 16], aim = [0, 0, 1.5];
  let ripples = null, api = null, listener = null, lifeTimer = 0, speckTimer = 0, vitality = 0, hour = 'day', chosen = false, wasUnder = false, aspectNow = 1;
  const drops = [];

  // the ripples live on the GPU, so they are stepped where there is a renderer: just before the scene is drawn
  lens.before = ({ renderer, dt }) => {
    if (!ripples) { ripples = createRipples(renderer, { size: hi ? 192 : 128, speed: 0.42, damping: 0.986 }); U.uWaterTexel.value = ripples.texel; }
    for (const d of drops.splice(0, 8)) ripples.drop(0.5 + d[0] / (2 * EXTENT), 0.5 + d[1] / (2 * EXTENT), d[2] / (2 * EXTENT), d[3]);
    ripples.step();
    U.tWater.value = ripples.uniform.value;
  };
  /** Push the water down at (x, z): radius in world units, strength −1 … 1. */
  const push = (x, z, radius, strength) => { if (drops.length < 24 && Math.abs(x) < EXTENT - 1 && Math.abs(z) < EXTENT - 1) drops.push([x, z, radius, strength]); };

  const WHITE = [1.5, 1.55, 1.6, 0.95];
  function splash(x, z, size) {
    const n = Math.round((hi ? 26 : 14) * size);
    for (let i = 0; i < n; i++) {
      const a = rand.range(0, Math.PI * 2), out = rand.range(0.3, 1.5) * Math.sqrt(size), up = rand.range(1.2, 3.2) * Math.sqrt(size);
      spray.emit({ position: [x + Math.cos(a) * 0.12 * size, 0.03, z + Math.sin(a) * 0.12 * size], velocity: [Math.cos(a) * out, up, Math.sin(a) * out], life: rand.range(0.5, 1.1) * (0.8 + 0.2 * size), size: [rand.range(0.03, 0.06) * Math.sqrt(size), 0.012], color: WHITE, colorEnd: [1.2, 1.3, 1.4, 0], gravity: 7, drag: 0.6 });
    }
    for (let i = 0; i < Math.round(size * 2.2); i++) {
      const a = rand.range(0, Math.PI * 2), r = rand.range(0, 0.25) * size;
      mist.emit({ position: [x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r], velocity: [Math.cos(a) * 0.4, rand.range(0.5, 1.3), Math.sin(a) * 0.4], life: rand.range(0.8, 1.5), size: [0.12 * size, 0.42 * size], color: [1, 1, 1, 0.75], colorEnd: [1, 1, 1, 0], drag: 1.4, gravity: 0.6, spin: rand.range(-0.6, 0.6) });
    }
    push(x, z, 0.16 + 0.11 * size, -0.42 - 0.2 * size);
  }
  function blow(x, z) {
    for (let i = 0; i < 9; i++) mist.emit({ position: [x + rand.range(-0.06, 0.06), 0.15, z + rand.range(-0.06, 0.06)], velocity: [rand.range(-0.25, 0.25), rand.range(1.3, 2.6), rand.range(-0.25, 0.25)], life: rand.range(1.0, 1.7), size: [0.07, rand.range(0.3, 0.5)], color: [1, 1, 1, 0.8], colorEnd: [1, 1, 1, 0], drag: 1.6, gravity: 0.9, spin: rand.range(-0.5, 0.5) });
    push(x, z, 0.3, -0.3);
  }
  function speck(x, z, spread, amount) {
    const a = rand.range(0, Math.PI * 2), r = Math.sqrt(rand()) * spread, n = U.uNight.value;
    // by day a green-gold dust; at night each speck is a blue spark
    specks.emit({ position: [x + Math.cos(a) * r, -0.05 - rand() * 0.5 * cam.d, z + Math.sin(a) * r], velocity: [rand.range(-0.06, 0.06), -0.05 * cam.d, rand.range(-0.06, 0.06)], life: rand.range(1.6, 3.6), size: rand.range(0.012, 0.028), color: [0.85 - 0.6 * n, 1.1 + 0.5 * n, 0.3 + 2.2 * n, 0.3 + 0.3 * Math.min(1, amount) + 0.3 * n], colorEnd: [0.7 - 0.5 * n, 1.0, 0.3 + 1.5 * n, 0] });
  }

  /** The widest the eye may wander from the middle at this zoom: none at all from far away. */
  const reach = (zoom) => 6.6 * Math.pow(1 - 1 / zoom, 0.8);
  function hold() {
    want.zoom = clamp(want.zoom, 1, MAX_ZOOM);
    const r = Math.hypot(want.x, want.z), max = reach(want.zoom);
    if (r > max) { want.x *= max / (r || 1); want.z *= max / (r || 1); }
    const d = Math.hypot(want.px, want.pz);
    if (d > 5.3) { want.px *= 5.3 / d; want.pz *= 5.3 / d; }
    want.pitch = clamp(want.pitch, -0.9, 0.95);
  }

  function step(dt, aspect = 1) {
    dt = Math.min(dt, 0.05); aspectNow = aspect;
    sim.step(dt);
    U.uTime.value += dt;
    const t = U.uTime.value;

    for (const e of sim.events.splice(0)) {
      if (e.type === 'feed') { push(e.x, e.z, 0.2, -0.13); for (let i = 0; i < 7; i++) speck(e.x, e.z, 0.4, 1); }
      else if (e.type === 'splash') { splash(e.x, e.z, e.size); if (e.size > 2) { shake.add(0.5); thump.fire(1); } }
      else if (e.type === 'hunt') splash(e.x, e.z, 0.7);
      else if (e.type === 'blow') blow(e.x, e.z);
      else if (e.type === 'visitor' && e.count === 7 && hour === 'day' && !chosen) hour = 'sunset';      // when all seven have come the afternoon turns to gold
      listener?.(e);
    }

    // the hour: everything about the light moves towards the hour that was asked for
    const to = TIMES[hour], k = 1 - Math.exp(-dt * 0.7);
    for (const key of ['dir', 'sun', 'sky', 'top', 'low', 'lights']) for (let i = 0; i < 3; i++) now[key][i] += (to[key][i] - now[key][i]) * k;
    const l = Math.hypot(now.dir[0], now.dir[1], now.dir[2]);
    for (let i = 0; i < 3; i++) now.dir[i] /= l;
    now.dir[1] = Math.max(now.dir[1], 0.22);
    now.night += (to.night - now.night) * k; now.exposure += (to.exposure - now.exposure) * k;
    U.uNight.value = now.night;

    life.update(dt, t, U.uSunDir.value);
    for (const w of life.wakes) push(w[0], w[1], 0.2, w[2]);
    for (const o of life.pools.orca) {
      const at = o.node.position;
      if (o.left) { splash(at[0], at[2], 1.6); o.left = false; }
      if (o.node.visible && o.y > 0.2) for (let i = 0; i < 2; i++) {                // water streams off it in the air
        const along = rand.range(-1.5, 1.5);
        spray.emit({ position: [at[0] + Math.cos(o.h) * along * Math.cos(o.pitch), o.y + Math.sin(o.pitch) * along, at[2] + Math.sin(o.h) * along * Math.cos(o.pitch)], velocity: [rand.range(-0.4, 0.4), rand.range(-0.5, 0.8), rand.range(-0.4, 0.4)], life: rand.range(0.4, 0.8), size: [rand.range(0.03, 0.05), 0.01], color: WHITE, colorEnd: [1.2, 1.3, 1.4, 0], gravity: 7 });
      }
    }

    // the plankton: a bloom on the surface (the eight thickest patches) and specks that drift in it
    const P = U.uPatch.value, patches = sim.plankton.slice().sort((a, b) => b.amount - a.amount);
    P.fill(0);
    for (let i = 0; i < Math.min(8, patches.length); i++) { const p = patches[i]; P[i * 4] = p.x; P[i * 4 + 1] = p.z; P[i * 4 + 2] = 0.55 + p.age * 0.085; P[i * 4 + 3] = Math.min(1, p.amount * 1.3) * Math.min(1, p.age * 2); }
    speckTimer += dt;
    if (speckTimer > 0.05) { speckTimer = 0; for (const p of patches) if (Math.hypot(p.x, p.z) < 6.6 && rand() < p.amount * (0.14 + 0.3 * cam.d)) speck(p.x, p.z, 0.5 + p.age * 0.08, p.amount); }

    lifeTimer -= dt; vitality = damp(vitality, sim.vitality, 1, dt);
    if (lifeTimer <= 0) { lifeTimer = 0.2; world.life.update(sim.corals, vitality); }
    world.corals.update(dt, world.life.at);

    // ── the eye ────────────────────────────────────────────────────────────────────
    hold();
    thump.update(dt);
    cam.zoom = damp(cam.zoom, want.zoom, 7, dt); cam.x = damp(cam.x, want.x, 7, dt); cam.z = damp(cam.z, want.z, 7, dt);
    cam.d = clamp(cam.d + (want.dive ? dt : -dt) / 1.9, 0, 1);
    cam.yaw = damp(cam.yaw, want.yaw, 8, dt); cam.pitch = damp(cam.pitch, want.pitch, 8, dt); cam.px = damp(cam.px, want.px, 3.5, dt); cam.pz = damp(cam.pz, want.pz, 3.5, dt);
    cam.py = damp(cam.py, Math.min(-0.35, -depthAt(cam.px, cam.pz) + 0.55) + 0.03 * Math.sin(t * 0.9), 2, dt);
    // in the air: high over the lagoon, far enough back to hold the reef whatever the shape of the screen, nearer and lower as it zooms
    const upright = clamp((1.25 - aspect) / 0.7, 0, 1), fov = 26 * Math.PI / 180, half = Math.atan(Math.tan(fov / 2) * aspect);
    const whole = Math.max(7.25 / Math.tan(half), 9.6 / Math.tan(fov / 2)), near = smooth((cam.zoom - 1) / (MAX_ZOOM - 1));
    const tilt = (64 - 6 * (1 - upright) - 20 * near) * Math.PI / 180, sway = 0.035 * Math.sin(t * 0.11) * (1 - near);
    cam.dist = whole / cam.zoom * (1 - 0.012 * thump.value);
    const ax = cam.x, az = 1.5 / cam.zoom + cam.z;
    const ex = ax + Math.sin(sway) * Math.cos(tilt) * cam.dist, ey = Math.sin(tilt) * cam.dist, ez = az + Math.cos(sway) * Math.cos(tilt) * cam.dist;
    // in a dive: just above the bottom, looking where the diver looks
    const s = smooth(cam.d), cp = Math.cos(cam.pitch);
    eye[0] = ex + (cam.px - ex) * s; eye[1] = ey + (cam.py - ey) * s; eye[2] = ez + (cam.pz - ez) * s;
    aim[0] = ax + (cam.px + Math.cos(cam.yaw) * cp - ax) * s; aim[1] = (cam.py + Math.sin(cam.pitch)) * s; aim[2] = az + (cam.pz + Math.sin(cam.yaw) * cp - az) * s;
    cam.fovY = 26 + (38 + 12 * upright) * s;
    U.uClear.value = 1 - 0.74 * near;
    shake.update(dt);
    const under = eye[1] < 0;
    U.uEye.value[0] = eye[0]; U.uEye.value[1] = eye[1]; U.uEye.value[2] = eye[2]; U.uEye.value[3] = under ? 1 : 0;
    if (api) {
      api.camera.perspective(cam.fovY, api.camera.aspect, 4 * (1 - s) * (1 - s) / Math.sqrt(cam.zoom) + 0.05, 600);
      shake.apply(api.camera, eye, aim);
    }
    if (under !== wasUnder) {                       // through the surface: a ring on the water, and a burst of bubbles on the way down
      wasUnder = under; push(eye[0], eye[2], 0.5, -0.5);
      if (under) for (let i = 0; i < 26; i++) spray.emit({ position: [eye[0] + rand.range(-0.6, 0.6), rand.range(-0.5, -0.05), eye[2] + rand.range(-0.6, 0.6)], velocity: [rand.range(-0.2, 0.2), rand.range(0.3, 0.9), rand.range(-0.2, 0.2)], life: rand.range(0.6, 1.3), size: rand.range(0.012, 0.03), color: [1.2, 1.5, 1.7, 0.7], colorEnd: [1, 1.3, 1.5, 0], gravity: -0.6 });
      listener?.({ type: 'surface', under });
    }
    if (under && rand() < 0.6) {                    // what drifts in the water in front of the mask
      const a = cam.yaw + rand.range(-1.2, 1.2), r = rand.range(0.4, 3.5), y = clamp(eye[1] + rand.range(-0.8, 0.8), -depthAt(eye[0], eye[2]) + 0.05, -0.05);
      snow.emit({ position: [eye[0] + Math.cos(a) * r, y, eye[2] + Math.sin(a) * r], velocity: [rand.range(-0.05, 0.05) + 0.06, rand.range(-0.04, 0.01), rand.range(-0.05, 0.05)], life: rand.range(2.5, 5), size: rand.range(0.004, 0.011), color: [0.9, 1, 1, 0.5], colorEnd: [0.9, 1, 1, 0] });
    }
    specks.update(dt); snow.update(dt); spray.update(dt); mist.update(dt, api?.camera);

    const deep = Math.exp(-0.05 * Math.max(0, -eye[1]));
    for (let i = 0; i < 3; i++) beyond[i] = under ? [0.012, 0.21, 0.34][i] * (now.sky[i] + now.sun[i] * now.dir[1]) * deep : [0.004, 0.05, 0.12][i] * (0.25 + now.sun[1] * 0.55);
    const look = lens.look, n = now.night;
    look.aberration = thump.value * 0.05;
    look.exposure = now.exposure * (1 + 0.12 * s); look.lights = now.lights; look.bloom = 0.2 + 0.3 * n; look.vignette = 0.42 + 0.3 * s;
    look.shadows = [1 - 0.05 * n, 1, 1 + 0.1 * n + 0.04 * s];
  }

  /** A good place to go under: beside the coral head nearest (x, z), looking at it. */
  function spot(x, z) {
    let best = bommies[0];
    for (const b of bommies) if (Math.hypot(b.x - x, b.z - z) < Math.hypot(best.x - x, best.z - z)) best = b;
    const out = Math.hypot(best.x, best.z + 1.9) < 5.2 ? 1 : -1;
    want.px = best.x + 0.25; want.pz = best.z + 1.9 * out; want.yaw = Math.atan2(best.z - want.pz, best.x - want.px); want.pitch = -0.1;
    if (cam.d === 0) { cam.px = want.px; cam.pz = want.pz; cam.yaw = want.yaw; cam.pitch = want.pitch; cam.py = Math.min(-0.35, -depthAt(cam.px, cam.pz) + 0.55); }
  }

  const lagoon = {
    root, sim, lens, U, world, life, step, specks, snow, spray, mist, cam,
    get ripples() { return ripples; },
    get scale() { return api?.effects?.scale ?? 1; },
    attach(sceneApi) { api = sceneApi; },
    /** What the page wants to hear about: every event of the sim, and { type: 'surface', under } when the eye goes through the water. */
    listen(fn) { listener = fn; },

    /** Where the eye is asked to be, in round numbers: what the page shows and an agent reads. */
    get view() { const r = (v) => Math.round(v * 100) / 100; return { zoom: r(want.zoom), x: r(want.dive ? want.px : want.x), z: r(want.dive ? want.pz : want.z), diving: want.dive, time: hour }; },
    get under() { return wasUnder; },
    /** Look at (x, z) from the air, `zoom` times closer than the whole lagoon (1 … MAX_ZOOM). */
    look(x, z, zoom) { if (Number.isFinite(zoom)) want.zoom = zoom; hold(); if (Number.isFinite(x) && Number.isFinite(z)) { want.x = x; want.z = z - 1.5 / want.zoom; } hold(); },
    /** Come closer (factor > 1) or go back, keeping the point of the screen (sx, sy: −1 … 1) where it is. In a dive: swim forward or back. */
    zoomBy(factor, sx = 0, sy = 0) {
      if (!(factor > 0)) return;
      if (want.dive) { lagoon.swim(Math.log(factor) * 2.2); return; }
      const p = api?.camera.toGround(sx, sy, 0), before = want.zoom;
      want.zoom = clamp(want.zoom * factor, 1, MAX_ZOOM);
      const f = want.zoom / before;
      if (p && f !== 1) { const ax = want.x, az = 1.5 / before + want.z; want.x = p[0] + (ax - p[0]) / f; want.z = p[2] + (az - p[2]) / f - 1.5 / want.zoom; }
      hold();
    },
    /** Slide the view by a part of the screen (dx, dy: the whole screen is 2). In a dive: look round. */
    drag(dx, dy) {
      if (want.dive) { want.yaw -= dx * 1.3 * Math.max(1, aspectNow); want.pitch = clamp(want.pitch - dy * 1.1, -0.9, 0.95); return; }
      const fov = 26 * Math.PI / 180, h = cam.dist * Math.tan(fov / 2);
      want.x -= dx * h * aspectNow; want.z += dy * h / 0.8;
      hold();
    },
    /** Swim forward (or back) in a dive. */
    swim(amount) { want.px += Math.cos(want.yaw) * amount; want.pz += Math.sin(want.yaw) * amount; hold(); },
    /** Go under beside the nearest coral head, or come back up. */
    dive(on = !want.dive) { on = !!on; if (on && !want.dive) spot(want.x, 1.5 / want.zoom + want.z); want.dive = on; },
    /** 'sunrise' | 'day' | 'sunset' | 'night'. False when there is no such hour. */
    setTime(name) { if (!TIMES[name]) return false; hour = name; chosen = true; return true; },

    /** The point of the lagoon under a point of the screen (−1 … 1), or null when it is not over the lagoon. */
    pointOnWater(x, y) {
      if (!api) return null;
      if (wasUnder) {                                 // from below: what is in front of the mask, a little way ahead
        const p = api.camera.toGround(x, y, -1.5), ahead = [cam.px + Math.cos(cam.yaw) * 2, cam.pz + Math.sin(cam.yaw) * 2];
        const at = p && Math.hypot(p[0] - cam.px, p[2] - cam.pz) < 5 ? [p[0], p[2]] : ahead;
        return Math.hypot(at[0], at[1]) < RADIUS ? { x: at[0], z: at[1] } : null;
      }
      const p = api.camera.toGround(x, y, 0);
      return p && Math.hypot(p[0], p[2]) < RADIUS + 1.6 ? { x: p[0], z: p[2] } : null;
    },
    dispose() { ripples?.dispose(); world.dispose(); life.dispose(); specks.dispose(); snow.dispose(); spray.dispose(); mist.dispose(); },
  };
  return lagoon;
}
