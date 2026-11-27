// lightkeeper/engine.js — one night, assembled: the simulation, the sea, the world, and the
// uniforms they share. The component talks to this; the lens (lens.js) draws it.

import { Node, Camera, mat4 } from '@clarity-js/gl';
import { createSim, LAMP, CONE, FIELD, halfWidth } from './sim.js';
import { createSea, noiseTexture } from './sea.js';
import { createWorld, OCCLUDER } from './world.js';

const STEP = 1 / 60;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const paintOf = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const lit = (out, colour, k) => { out[0] = colour[0] * k; out[1] = colour[1] * k; out[2] = colour[2] * k; };
// the lights that paint, stone and iron see
const SKY_LIGHT = paintOf(0x22314f), GROUND_LIGHT = paintOf(0x05070b), MOON = paintOf(0x9db6e0), SUN = paintOf(0xffa868), BEAM = paintOf(0xfff1d0), PORCH = paintOf(0xffb060);

export function createNight({ quality = 'high', seed = 7 } = {}) {
  const sim = createSim({ seed });
  const moonDir = unit([-0.17, 0.062, -0.98]);      // low over the water, ahead and to port
  const sunDir = unit([0.42, 0.0, -0.907]);         // where the day will break
  // the beam's own eye, for its shadows
  const beamCam = new Camera().perspective(CONE.outer * 2.2 * 180 / Math.PI, 1, 2.5, 280);
  const shared = {
    uTime: { value: 0 }, uSkyTime: { value: 0 },
    uMoonDir: { value: moonDir }, uSunDir: { value: sunDir },
    uDawn: { value: 0 }, uStorm: { value: 0 }, uFlash: { value: 0 },
    tNoise: { value: noiseTexture(256, 5) },
    uLamp: { value: [LAMP.x, LAMP.y, LAMP.z] },
    uBeamDir: { value: [0, -0.18, -0.98] },
    uCone: { value: [Math.cos(CONE.inner), Math.cos(CONE.outer)] },
    uBeamVP: { value: beamCam.viewProjection }, uBeamNF: { value: [beamCam.near, beamCam.far] }, tBeamDepth: { value: null },
    uBeamColor: { value: [1.0, 0.90, 0.70] }, uBeamPower: { value: 5.0 },
    uFogAtt: { value: 0.002 }, uHaze: { value: 0.0016 },
    uSea: { value: 0.6 },
    uSkyLight: { value: [0, 0, 0] }, uGroundLight: { value: [0, 0, 0] }, uMoonLight: { value: [0, 0, 0] }, uSunLight: { value: [0, 0, 0] }, uBeamLight: { value: [0, 0, 0] },
    uSpot: { value: [Math.cos(CONE.outer * 1.04), Math.cos(CONE.outer * 1.04 * 0.38)] },
    uPorch: { value: [0, 0, 0] }, uPorchLight: { value: PORCH.map((v) => v * 26) },
    uFlare: { value: [0, 20, -40] }, uFlareLight: { value: [0, 0, 0] },
    uFogColor: { value: [0.02, 0.03, 0.05] }, uFogDensity: { value: 0.0042 },
    uGlow: { value: 1 },
  };
  const sea = createSea({ shared, quality });
  const world = createWorld({ shared, sim });
  const root = new Node();
  root.add(sea.mesh, world.root);

  let acc = 0, t = 0, flash = 0, nextFlash = 6;
  const listeners = [];
  const hit = [0, 0, 0], eye = [0, 0, 0], look = [0, 0, 0];
  let stamps = [];

  function layRocks() {
    world.setRocks(sim.rocks);
    sea.setRocks(sim.rocks, [[0, 0.4, 5.1]]);
  }
  layRocks();

  const night = {
    sim, root, shared, sea, world, beamCam, OCCLUDER,
    get time() { return t; },
    on(fn) { listeners.push(fn); },
    start(newSeed, level) { sim.start(newSeed, level); layRocks(); },
    /** Advance the night. The simulation runs in fixed steps so a night replays exactly. */
    step(dt) {
      acc += Math.min(dt, 0.1);
      while (acc >= STEP) {
        acc -= STEP;
        for (const e of sim.step(STEP)) {
          if (e.type === 'wreck') world.flare(e.x, e.z);
          for (const fn of listeners) fn(e);
        }
      }
      t += dt;
      const u = shared;
      u.uTime.value = t; u.uSkyTime.value = t;
      u.uDawn.value = sim.dawn; u.uStorm.value = sim.storm;
      u.uSea.value = 0.55 + sim.storm * 1.25;
      u.uBeamDir.value[0] = sim.dir.x; u.uBeamDir.value[1] = sim.dir.y; u.uBeamDir.value[2] = sim.dir.z;
      u.uFogAtt.value = 0.0015 + sim.fog * 0.006;
      u.uHaze.value = (0.0015 + sim.fog * 0.0035 + sim.storm * 0.001) * (1 - sim.dawn * 0.5);
      u.uBeamPower.value = 6.5 * (1 - sim.dawn * 0.65);
      // lightning, in the storm
      nextFlash -= dt * sim.storm;
      if (nextFlash <= 0) { flash = 1; nextFlash = 3 + Math.random() * 7; for (const fn of listeners) fn({ type: 'thunder' }); }
      flash = Math.max(0, flash - dt * (flash > 0.6 ? 9 : 2.2));
      u.uFlash.value = flash * flash;
      // the lights that solid things see: the sky above, the moon (and lightning from its side), the coming sun, the lamp
      const sky = 0.55 + sim.dawn * 1.6 + flash;
      lit(u.uSkyLight.value, SKY_LIGHT, sky); lit(u.uGroundLight.value, GROUND_LIGHT, sky);
      lit(u.uMoonLight.value, MOON, 0.42 * (1 - sim.dawn) + flash * 2.5);
      lit(u.uSunLight.value, SUN, sim.dawn * 1.5);
      lit(u.uBeamLight.value, BEAM, 2.4 * (1 - sim.dawn * 0.6));
      u.uFogDensity.value = (0.0036 + sim.fog * 0.006 + sim.storm * 0.0015) * (1 - sim.dawn * 0.55);
      u.uFogColor.value[0] = 0.020 + sim.dawn * 0.26; u.uFogColor.value[1] = 0.030 + sim.dawn * 0.17; u.uFogColor.value[2] = 0.050 + sim.dawn * 0.15;
      beamCam.place(u.uLamp.value, [LAMP.x + sim.dir.x, LAMP.y + sim.dir.y, LAMP.z + sim.dir.z]);
      // meshes
      stamps = world.update(t, dt);
      const tg = sea.uniforms.uTarget.value;
      tg[0] = sim.target.x; tg[1] = sim.target.z; tg[2] = 1.6 + Math.hypot(sim.target.x, sim.target.z - 27) * 0.012; tg[3] = sim.status === 'playing' ? 0.32 : 0;
    },
    /** What lives on the GPU and needs the renderer to exist. */
    attach(renderer) { sea.attach(renderer); },
    /** Passes that must run before the picture is taken. */
    prepare(dt) { sea.update(dt, stamps); },
    /** Put the camera where it shows the whole channel on this screen. */
    frame(camera) {
      const a = clamp((camera.aspect - 0.5) / 1.15, 0, 1), e = a * a * (3 - 2 * a);
      const height = 42 - 15 * e, back = 27, pitch = (27 - 8.5 * e) * Math.PI / 180;
      eye[0] = 0; eye[1] = height; eye[2] = back; look[0] = 0; look[1] = height - Math.tan(pitch) * 100; look[2] = back - 100;
      camera.place(eye, look);
      // widen the lens until both ends of the channel fit across the screen
      let tanH = 0;
      for (const z of [FIELD.near, FIELD.far]) for (const s of [-1, 1]) {
        mat4.transformPoint(hit, camera.view, [s * (halfWidth(z) + 2.5), 0, z]);
        tanH = Math.max(tanH, Math.abs(hit[0]) / -hit[2]);
      }
      const fov = clamp(2 * Math.atan(tanH / camera.aspect) * 180 / Math.PI, 40, 74);
      if (Math.abs(camera.fov - fov) > 0.01) camera.perspective(fov);
    },
    /** Screen point (−1 … 1) → the spot on the sea under it → aim there. */
    pointAt(camera, x, y) {
      if (!camera.toGround(x, y, 0, hit)) { const r = camera.ray(x, y); hit[0] = r.origin[0] + r.direction[0] * 600; hit[2] = r.origin[2] + r.direction[2] * 600; }
      sim.aim(hit[0], hit[2]);
      return { x: sim.target.x, z: sim.target.z };
    },
    dispose() { sea.dispose(); world.dispose(); shared.tNoise.value.dispose(); },
  };
  return night;
}
