// zoa/engine.js — puts the tank, the light over it, what drifts in the water and the eye together
// and moves them on by one step of time. The page owns the clock and the controls; this owns the
// picture.
//
//   const tank = createTank({ quality })
//   <Scene root={ tank.root } effects={ tank.lens } … onCreated={ (api) => tank.attach(api) } />
//   frame((dt) => tank.step(dt, aspect))
//
// The eye walks round the front of the tank and comes close enough to count tentacles. The three
// lights are one set of numbers each (LOOKS); everything drawn moves from one set to the next.

import { Node } from '@clarity-js/gl';
import { createLens } from '../../../../skills/clarity-gl-vfx/recipes/lens.js';
import { createParticles } from '../../../../skills/clarity-gl-vfx/recipes/particles.js';
import { damp } from '../../../../skills/clarity-gl-vfx/recipes/juice.js';
import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';
import { createSim, flowAt, TANK, MORPHS } from './sim.js';
import { buildWorld, createDots, PAINT } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const MAX_ZOOM = 7;

/**
 * The three lights. lamp: the light that reaches the rock; ambient: what the water itself gives
 * back; fog: the colour distance turns to; glow: how much blue there is for pigments to answer;
 * led: which lights of the lamp are on (white, blue, moon); spill: what the tank throws into the room.
 */
export const LOOKS = {
  day: { lamp: [1.5, 1.42, 1.3], ambient: [0.1, 0.13, 0.15], fog: [0.1, 0.2, 0.23], glow: 0, led: [1, 0.3, 0], spill: [0.8, 0.86, 0.95], exposure: 1, bloom: 0.2 },
  actinic: { lamp: [0.045, 0.12, 1.15], ambient: [0.004, 0.012, 0.07], fog: [0.006, 0.025, 0.17], glow: 1.1, led: [0, 1, 0], spill: [0.08, 0.2, 1.0], exposure: 1.1, bloom: 0.4 },
  moon: { lamp: [0.05, 0.085, 0.22], ambient: [0.006, 0.011, 0.034], fog: [0.006, 0.013, 0.05], glow: 0.26, led: [0, 0, 1], spill: [0.04, 0.07, 0.2], exposure: 1.6, bloom: 0.45 },
};

export function createTank({ quality = 'high', seed = 5 } = {}) {
  const hi = quality === 'high', rand = seeded(seed + 17);
  const sim = createSim({ seed });
  const now = JSON.parse(JSON.stringify(LOOKS.day));          // the light as it is this moment, on its way to the one that was asked for
  const U = {
    light: { uLampPos: { value: [0, 2.38, 0] }, uLamp: { value: now.lamp }, uAmbient: { value: now.ambient }, uTime: { value: 0 }, uFog: { value: [...now.fog, 0.09] } },
    uGlow: { value: 0 }, uFlow: { value: [0, 0, 0, 0] }, uMats: { value: new Float32Array(32) }, uSpill: { value: now.spill }, uLed: { value: [...now.led, 1] },
  };
  const world = buildWorld(U, sim, { quality });
  const food = createDots(U, 160);
  // dust that rides the water, bubbles from the return pipe, and the sparks of things happening
  const flow = [0, 0, 0];
  const motes = createParticles({ max: hi ? 80 : 40, look: 'glow', blend: 'alpha', order: 31, fade: [0.3, 0.4], force: (i, s, dt) => {
    flowAt(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2], U.light.uTime.value, flow);
    const k = 1 - Math.exp(-dt * 2);
    s.v[i * 3] += (flow[0] - s.v[i * 3]) * k; s.v[i * 3 + 1] += (flow[1] - s.v[i * 3 + 1]) * k; s.v[i * 3 + 2] += (flow[2] - s.v[i * 3 + 2]) * k;
  } });
  const bubbles = createParticles({ max: 60, look: 'glow', blend: 'alpha', order: 32, fade: [0.05, 0.1] });
  const sparks = createParticles({ max: hi ? 260 : 120, look: 'glow', blend: 'add', order: 33, fade: [0.05, 0.6] });
  const root = new Node();
  root.add(world.root, food.node, motes.node, bubbles.node, sparks.node);

  const lens = createLens({ quality, background: [0.003, 0.003, 0.005], threshold: 1.15, knee: 0.5 });
  Object.assign(lens.look, { bloom: 0.22, vignette: 0.6, saturation: 1.14, contrast: 1.08, exposure: 1, grain: 1 / 240 });

  const HOME = [0, 1.02, 0];
  const want = { yaw: 0.32, pitch: 0.17, zoom: 1, at: null };            // at: the place being looked at closely, or null for the whole tank
  const cam = { yaw: 0.32, pitch: 0.17, zoom: 1, tx: HOME[0], ty: HOME[1], tz: HOME[2], dist: 9 };
  const eye = [0, 1.6, 9], aim = [0, 1, 0];
  let api = null, listener = null, visiting = '', chosen = false, moteTimer = 0, bubbleTimer = 0, aspectNow = 1, matTimer = 0;
  const tint = (id, j) => { const c = PAINT[id].cols[j]; return [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255]; };
  const FOOD = [0.9, 0.52, 0.24, 0.95], idOf = Object.fromEntries(sim.colonies.map((c) => [c.name, c.id]));

  function burst(x, y, z, id, count, speed, size) {
    const c = tint(id, 4), k = 1.2 + 1.6 * now.glow;                    // brighter when the light is blue: they are glowing then
    for (let i = 0; i < count; i++) {
      const a = rand.range(0, Math.PI * 2), up = rand.range(0.2, 1);
      sparks.emit({ position: [x, y, z], velocity: [Math.cos(a) * speed * (1 - up * 0.5), up * speed, Math.sin(a) * speed * (1 - up * 0.5)], life: rand.range(0.5, 1.1), size: [size, size * 0.2], color: [c[0] * k, c[1] * k, c[2] * k, 1], colorEnd: [c[0] * k, c[1] * k, c[2] * k, 0], drag: 2.2 });
    }
  }

  function hold() {
    want.yaw = clamp(want.yaw, -1.2, 1.2); want.pitch = clamp(want.pitch, -0.05, 0.85); want.zoom = clamp(want.zoom, 1, MAX_ZOOM);
    if (want.zoom < 1.25 && want.at) { want.at = null; visiting = ''; }
  }

  function step(dt, aspect = 1) {
    dt = Math.min(dt, 0.05); aspectNow = aspect;
    sim.step(dt);
    U.light.uTime.value += dt;
    const t = U.light.uTime.value;

    for (const e of sim.events.splice(0)) {
      if (e.type === 'catch') burst(e.x, e.y, e.z, idOf[e.colony], 3, 0.16, 0.012);
      else if (e.type === 'bud') burst(e.x, e.y, e.z, idOf[e.colony], 5, 0.12, 0.01);
      else if (e.type === 'bloom') { const c = sim.colonies.find((k) => k.id === e.id); burst(c.x, c.y + 0.1, c.z, e.id, hi ? 46 : 24, 0.5, 0.02); }
      else if (e.type === 'garden' && !chosen) sim.setLight('actinic');          // when every mat is full, the light turns blue by itself
      listener?.(e);
    }

    // the light: everything about it moves towards the one that was asked for
    const to = LOOKS[sim.light], k = 1 - Math.exp(-dt * 1.7);
    for (const key of ['lamp', 'ambient', 'fog', 'led', 'spill']) for (let i = 0; i < 3; i++) now[key][i] += (to[key][i] - now[key][i]) * k;
    now.glow += (to.glow - now.glow) * k; now.exposure += (to.exposure - now.exposure) * k; now.bloom += (to.bloom - now.bloom) * k;
    const murk = 1 - sim.clarity, F = U.light.uFog.value;
    F[0] = now.fog[0] + murk * now.lamp[0] * 0.12; F[1] = now.fog[1] + murk * now.lamp[1] * 0.12; F[2] = now.fog[2] + murk * now.lamp[2] * 0.1; F[3] = 0.09 + murk * 2.2;
    U.uGlow.value = now.glow;
    const L = U.uLed.value; L[0] = now.led[0]; L[1] = now.led[1]; L[2] = now.led[2];
    // the pump: a pulse every few seconds, and the mats lean with it
    const pulse = 0.55 + 0.35 * Math.sin(t * 0.8);
    U.uFlow.value[0] = 0.95 * pulse; U.uFlow.value[1] = 0.3 * pulse; U.uFlow.value[2] = 0.35 * Math.sin(t * 0.8 - 0.6);

    world.polyps.update();
    matTimer -= dt;
    if (matTimer <= 0) {                       // how far each mat has spread: the rock under it is in its shade
      matTimer = 0.25;
      const M = U.uMats.value;
      sim.colonies.forEach((c, i) => { M[i * 4] = c.x; M[i * 4 + 1] = c.y; M[i * 4 + 2] = c.z; M[i * 4 + 3] = MORPHS[c.morph].size * (1.36 * Math.sqrt(c.grown) + 1); });
    }

    const list = sim.food, n = Math.min(list.length, food.max);
    for (let i = 0; i < n; i++) { const p = list[i]; FOOD[3] = p.down > 0 ? 0.95 * clamp(1 - p.down / 3, 0, 1) : 0.95; food.set(i, p.x, p.y, p.z, 0.013, FOOD); }
    food.commit(n);

    moteTimer -= dt;
    if (moteTimer <= 0) {
      moteTimer = 0.14;
      const lum = 0.25 + 0.5 * (now.lamp[0] + now.lamp[1] + now.lamp[2]) / 3;
      motes.emit({ position: [rand.range(-1.4, 1.4), rand.range(0.2, TANK.water - 0.05), rand.range(-0.9, 0.9)], life: rand.range(5, 9), size: rand.range(0.003, 0.007), color: [0.75 * lum + now.lamp[0] * 0.2, 0.85 * lum + now.lamp[1] * 0.2, lum + now.lamp[2] * 0.3, 0.3 + 0.4 * murk] });
    }
    bubbleTimer -= dt;
    if (bubbleTimer <= 0) {
      bubbleTimer = rand.range(0.07, 0.3);
      const v = rand.range(0.5, 0.85), lum = 0.3 + 0.5 * (now.lamp[1] + now.lamp[2]) / 2;
      bubbles.emit({ position: [-1.36 + rand.range(-0.03, 0.03), TANK.sand + 0.05, -0.86 + rand.range(-0.03, 0.03)], velocity: [rand.range(-0.03, 0.03), v, rand.range(-0.02, 0.02)], life: (TANK.water - TANK.sand - 0.07) / v, size: rand.range(0.006, 0.014), color: [0.7 * lum, 0.85 * lum, lum, 0.55] });
    }
    motes.update(dt); bubbles.update(dt); sparks.update(dt);

    // ── the eye ────────────────────────────────────────────────────────────────────
    hold();
    cam.yaw = damp(cam.yaw, want.yaw + 0.025 * Math.sin(t * 0.13), 6, dt); cam.pitch = damp(cam.pitch, want.pitch, 6, dt); cam.zoom = damp(cam.zoom, want.zoom, 5, dt);
    const near = smooth((cam.zoom - 1) / 1.6), goal = want.at ?? HOME;
    cam.tx = damp(cam.tx, HOME[0] + (goal[0] - HOME[0]) * near, 5, dt); cam.ty = damp(cam.ty, HOME[1] + (goal[1] - HOME[1]) * near, 5, dt); cam.tz = damp(cam.tz, HOME[2] + (goal[2] - HOME[2]) * near, 5, dt);
    // far enough back to hold the whole tank and its lamp, whatever the shape of the screen
    const fov = 30 * Math.PI / 180, half = Math.atan(Math.tan(fov / 2) * aspect);
    const whole = Math.max(1.72 / Math.tan(fov / 2), (1.78 + 0.5 * Math.abs(Math.sin(cam.yaw))) / Math.tan(half)) + 1.1;
    cam.dist = whole / cam.zoom;
    const cp = Math.cos(cam.pitch);
    for (let tries = 0; tries < 60; tries++) {     // never through the glass: this close and no closer
      eye[0] = cam.tx + Math.sin(cam.yaw) * cp * cam.dist; eye[1] = cam.ty + Math.sin(cam.pitch) * cam.dist; eye[2] = cam.tz + Math.cos(cam.yaw) * cp * cam.dist;
      if (Math.abs(eye[0]) > TANK.w / 2 + 0.2 || eye[2] > TANK.d / 2 + 0.2 || eye[1] > TANK.h + 0.2) break;
      cam.dist += 0.06;
    }
    aim[0] = cam.tx; aim[1] = cam.ty; aim[2] = cam.tz;
    if (api) { api.camera.perspective(30, api.camera.aspect, 0.08, 80); api.camera.place(eye, aim); }

    const look = lens.look;
    look.exposure = now.exposure; look.bloom = now.bloom; look.vignette = 0.6 - 0.2 * near;
  }

  const tank = {
    root, sim, lens, U, world, step, food, motes, bubbles, sparks, cam, now,
    get scale() { return api?.effects?.scale ?? 1; },
    attach(sceneApi) { api = sceneApi; },
    /** What the page wants to hear about: every event of the sim. */
    listen(fn) { listener = fn; },

    /** Where the eye is asked to be, in round numbers: what the page shows and an agent reads. */
    get view() { const r = (v) => Math.round(v * 100) / 100; return { zoom: r(want.zoom), turn: r(want.yaw), tilt: r(want.pitch), colony: visiting }; },
    /** Go and look closely at a colony (its id or its name); with nothing, or a name that is not there, step back to the whole tank. */
    visit(which) {
      const key = typeof which === 'string' ? which.toLowerCase() : '', c = sim.colonies.find((k) => k.id === key || k.name.toLowerCase() === key);
      if (!c) { want.at = null; visiting = ''; want.zoom = 1; want.yaw = 0.32; want.pitch = 0.17; return false; }
      visiting = c.id; want.at = [c.x + c.n[0] * 0.04, c.y + c.n[1] * 0.04, c.z + c.n[2] * 0.04];
      want.zoom = clamp(0.3 / MORPHS[c.morph].size, 3.2, 5.4);
      want.yaw = clamp(Math.atan2(c.n[0], c.n[2]) * 0.8, -1.1, 1.1); want.pitch = clamp(Math.asin(c.n[1]) * 0.5, 0.08, 0.6);
      return true;
    },
    /** Walk round the tank by a part of the screen (dx, dy: the whole screen is 2). */
    drag(dx, dy) { const slow = 1 / Math.sqrt(want.zoom); want.yaw -= dx * 1.5 * Math.max(1, aspectNow) * slow; want.pitch -= dy * 1.1 * slow; hold(); },
    /** Come closer (factor > 1) or step back. Coming close with nowhere chosen goes to what is under the middle of the screen. */
    zoomBy(factor) {
      if (!(factor > 0)) return;
      if (!want.at && factor > 1 && want.zoom * factor > 1.25) { const i = tank.pick(0, 0, 0.5); if (i >= 0) want.at = [sim.px[i], sim.py[i], sim.pz[i]]; }
      want.zoom *= factor; hold();
    },
    /** Which light the person chose (after that the tank no longer changes it by itself). */
    choose() { chosen = true; },

    /** The polyp under a point of the screen (−1 … 1), or −1. `slack`: how far off a polyp the point may be, in tank units. */
    pick(x, y, slack = 0) {
      if (!api) return -1;
      const ray = api.camera.ray(x, y), o = ray.origin, d = ray.direction;
      let best = -1, bestT = Infinity;
      for (let i = 0; i < sim.count; i++) {
        if (sim.grow[i] < 0.5) continue;
        const s = sim.sz[i], cx = sim.px[i] + sim.nx[i] * s * 0.5 - o[0], cy = sim.py[i] + sim.ny[i] * s * 0.5 - o[1], cz = sim.pz[i] + sim.nz[i] * s * 0.5 - o[2];
        const along = cx * d[0] + cy * d[1] + cz * d[2];
        if (along <= 0 || along >= bestT) continue;
        if (Math.hypot(cx - d[0] * along, cy - d[1] * along, cz - d[2] * along) < s * 1.2 + slack) { best = i; bestT = along; }
      }
      return best;
    },
    /** Where a pinch of food should fall when nobody says: over the colony being looked at, or over the one with the most room left. */
    feedSpot() {
      const c = sim.colonies.find((k) => k.id === visiting);
      if (c) return c.x;
      let most = null;
      for (const k of sim.colonies) if (k.grown < k.cap && (!most || k.grown / k.cap < most.grown / most.cap)) most = k;
      return most ? most.x : 0;
    },
    dispose() { world.dispose(); food.dispose(); motes.dispose(); bubbles.dispose(); sparks.dispose(); },
  };
  return tank;
}
