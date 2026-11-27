// dustup/engine.js — one evening, assembled: the simulation, the world, the light that moves
// from golden hour to moonlight, and the camera that rides above the car. The component talks
// to this; the lens (lens.js) draws it.

import { Camera, vec3 } from '@clarity-js/gl';
import { createSim } from './sim.js';
import { createWorld, OCCLUDER } from './world.js';
import { LAMPS } from './glsl.js';

const STEP = 1 / 60, RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const SKY = [[0, 0.13, 0.19, 0.36], [0.45, 0.17, 0.13, 0.27], [0.75, 0.085, 0.07, 0.16], [1, 0.02, 0.031, 0.08]];

export function createChase({ quality = 'high', seed = 5 } = {}) {
  const hi = quality === 'high';
  const sim = createSim({ seed });
  const DUST_SIZE = 208, DUST_RES = hi ? 512 : 320, SUN_RES = hi ? 1024 : 768, SUN_HALF = 92;
  const defines = { LAMPS, DUST_TAPS: hi ? 6 : 4 };
  const sunCam = new Camera().ortho(-SUN_HALF, SUN_HALF, -SUN_HALF, SUN_HALF, 1, 560);
  const shared = {
    uTime: { value: 0 },
    tDust: { value: null }, uDustWin: { value: new Float32Array([0, 0, 1 / DUST_SIZE, 0]) }, uDustShade: { value: 1.5 },
    uSunDir: { value: vec3.normalize(vec3.create(-0.7, 0.24, 0.6)) }, uSunColor: { value: vec3.create(3, 2.4, 1.8) },
    uSkyColor: { value: vec3.create(0.13, 0.19, 0.36) }, uBounce: { value: vec3.create(0.05, 0.04, 0.03) },
    tSun: { value: null }, uSunVP: { value: sunCam.viewProjection }, uSunTexel: { value: 1 / SUN_RES },
    uLampPos: { value: new Float32Array(LAMPS * 3) }, uLampDir: { value: new Float32Array(LAMPS * 4) }, uLampColor: { value: new Float32Array(LAMPS * 3) },
    uLampsOn: { value: 0 },
  };
  const world = createWorld({ shared, sim, defines });

  const focus = [0, 0, 0], eye = [0, 0, 0], at = [0, 0, 0], tmp = [0, 0, 0];
  const listeners = [];
  let acc = 0, t = 0, shake = 0, settled = false, exposure = 1, glare = 1;

  /** The evening at `d` (0 golden hour … 1 night): where the key light is and what colour everything gets. */
  function light(d) {
    const elev = 14 - 17.5 * Math.pow(d, 0.9), az = -0.9 + d * 0.22;                // the sun touches the horizon at d ≈ 0.78
    const sunI = 3.3 * smooth(-2.2, 3.5, elev) * (0.6 + 0.4 * smooth(0, 11, elev)), warm = smooth(0, 12, elev);
    const moonI = 0.5 * smooth(0.76, 0.98, d);
    const u = shared, sun = u.uSunColor.value;
    if (sunI >= moonI) {
      const e = Math.max(elev, 3.2) * RAD;
      vec3.set(u.uSunDir.value, Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e));
      vec3.set(sun, sunI, sunI * (0.36 + 0.46 * warm), sunI * (0.12 + 0.46 * warm));
    } else {
      vec3.normalize(vec3.set(u.uSunDir.value, 0.50, 0.60, -0.62));
      vec3.set(sun, moonI * 0.50, moonI * 0.62, moonI * 0.95);
    }
    let a = SKY[0], b = SKY[SKY.length - 1];
    for (let i = 0; i < SKY.length - 1; i++) if (d >= SKY[i][0] && d <= SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; }
    const k = b[0] > a[0] ? (d - a[0]) / (b[0] - a[0]) : 0;
    vec3.set(u.uSkyColor.value, mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k));
    const g = 0.04 * Math.sin(Math.max(elev, 0) * RAD);
    vec3.set(u.uBounce.value, 0.014 + sun[0] * g, 0.011 + sun[1] * g, 0.009 + sun[2] * g);
    u.uLampsOn.value = smooth(0.46, 0.72, d);
    exposure = mix(1.0, 1.6, smooth(0.5, 1.0, d));
    glare = smooth(-1, 6, elev) * (sunI >= moonI ? 1 : 0);
  }

  function lamps() {
    const P = shared.uLampPos.value, D = shared.uLampDir.value, C = shared.uLampColor.value, on = shared.uLampsOn.value;
    let n = 0;
    const put = (x, y, z, dx, dy, dz, spot, r, g, b) => {
      if (n >= LAMPS) return;
      P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z; D[n * 4] = dx; D[n * 4 + 1] = dy; D[n * 4 + 2] = dz; D[n * 4 + 3] = spot; C[n * 3] = r; C[n * 3 + 1] = g; C[n * 3 + 2] = b; n++;
    };
    const head = (c, power) => { const fx = Math.sin(c.h), fz = Math.cos(c.h); put(c.x + fx * 2.0, 0.85, c.z + fz * 2.0, fx * 0.994, -0.11, fz * 0.994, 1, power, power * 0.9, power * 0.70); };
    if (sim.ended !== 'crash') head(sim.car, 4.6 * on);
    for (const f of world.fires.slice(-2)) {
      const k = Math.max(0, 1 - f.age / 10) * (0.75 + 0.25 * Math.sin(t * 19 + f.x) * Math.sin(t * 13.7));
      put(f.x, 1.3, f.z, 0, 1, 0, 0, 2.6 * k, 0.9 * k, 0.18 * k);
    }
    for (const p of sim.pack) if (p.state !== 'wreck') head(p, 3.4 * on);
    for (; n < LAMPS;) put(0, -50, 0, 0, 1, 0, 0, 0, 0, 0);
  }

  const chase = {
    sim, root: world.root, shared, defines, world, sunCam, focus,
    DUST_RES, SUN_RES, OCCLUDER,
    get time() { return t; },
    get exposure() { return exposure; },
    get glare() { return glare; },
    on(fn) { listeners.push(fn); },
    start(newSeed) { sim.start(newSeed); world.reset(); settled = false; },
    /** Advance the evening. The simulation runs in fixed steps, so a chase replays exactly. */
    step(dt) {
      acc += Math.min(dt, 0.1);
      while (acc >= STEP) {
        acc -= STEP;
        for (const e of sim.step(STEP)) {
          if (e.type === 'wreck') { world.burn(e.x, e.z); shake = Math.max(shake, 1.1 * Math.exp(-Math.hypot(e.x - sim.car.x, e.z - sim.car.z) / 40)); }
          if (e.type === 'crash' || e.type === 'caught') { shake = 1.6; if (e.type === 'crash') world.burn(e.x, e.z); }
          for (const fn of listeners) fn(e);
        }
      }
      t += dt;
      shared.uTime.value = t;
      shake = Math.max(0, shake - dt * 2.2);
      light(sim.dusk);
      world.update(t, dt);
      lamps();
    },
    /** Ride above the car: a little ahead of it, as much flat in view as this screen can show. */
    frame(camera, dt = 0.016) {
      // look ahead of the car, as far as this screen allows in that direction
      const c = sim.car, view = clamp(70 / Math.sqrt(camera.aspect), 50, 104), pitch = 58 * RAD, fov = 30;
      const wide = view * camera.aspect * 0.92;
      const tx = c.x + clamp(c.vx * 0.8, -wide * 0.27, wide * 0.27), tz = c.z + clamp(c.vz * 0.8, -view * 0.25, view * 0.25);
      const k = settled ? 1 - Math.exp(-2.6 * dt) : 1;
      settled = true;
      focus[0] += (tx - focus[0]) * k; focus[2] += (tz - focus[2]) * k;
      const dist = view * Math.sin(pitch) / (2 * Math.tan(fov * RAD / 2));
      if (camera.fov !== fov || camera.near !== 4) camera.perspective(fov, camera.aspect, 4, 900);
      const sx = Math.sin(t * 47) * shake * 0.5, sz = Math.sin(t * 39 + 1.7) * shake * 0.5;
      camera.place(vec3.set(eye, focus[0] + sx, dist * Math.sin(pitch), focus[2] + dist * Math.cos(pitch) + sz), vec3.set(at, focus[0] + sx, 0, focus[2] + sz));

      // everything that follows the camera
      vec3.set(world.ground.position, Math.round(focus[0]), 0, Math.round(focus[2]));
      world.layRocks(focus[0], focus[2]);
      const cell = DUST_SIZE / DUST_RES, win = shared.uDustWin.value;
      win[0] = Math.round(focus[0] / cell) * cell; win[1] = Math.round(focus[2] / cell) * cell;
      // the key light's own eye, for its shadows; it moves a whole texel at a time so shadows do not swim
      sunCam.place(vec3.addScaled(eye, focus, shared.uSunDir.value, 280), focus);
      const w = sunCam.world, texel = (SUN_HALF * 2) / SUN_RES;
      const fx = focus[0] * w[0] + focus[1] * w[1] + focus[2] * w[2], fy = focus[0] * w[4] + focus[1] * w[5] + focus[2] * w[6];
      const dx = Math.round(fx / texel) * texel - fx, dy = Math.round(fy / texel) * texel - fy;
      sunCam.shift(w[0] * dx + w[4] * dy, w[1] * dx + w[5] * dy, w[2] * dx + w[6] * dy);
    },
    /** Screen point (−1 … 1) → the spot on the flat under it → the compass heading from the car to it. */
    pointAt(camera, x, y) {
      const hit = camera.toGround(x, y, 0, tmp);
      if (!hit) return null;
      const dx = hit[0] - sim.car.x, dz = hit[2] - sim.car.z;
      return Math.hypot(dx, dz) < 2.5 ? null : Math.atan2(dx, dz);
    },
    /** Where a point on the flat lands on the screen (−1 … 1), for the markers at the edge. */
    project(camera, x, z, out) { camera.project(vec3.set(at, x, 1, z), tmp); out.x = tmp[0]; out.y = tmp[1]; return out; },
    dispose() { world.dispose(); },
  };
  light(sim.dusk);
  return chase;
}
