// lightkeeper/engine.js — one night, assembled: the simulation, the sea, the world, and the
// uniforms they share. The component talks to this; the lens (lens.js) draws it.

import * as THREE from 'three';
import { createSim, LAMP, CONE, FIELD, halfWidth } from './sim.js';
import { createSea, noiseTexture } from './sea.js';
import { createWorld } from './world.js';

const STEP = 1 / 60;

export function createNight({ quality = 'high', seed = 7 } = {}) {
  const sim = createSim({ seed });
  const moonDir = new THREE.Vector3(-0.17, 0.062, -0.98).normalize();     // low over the water, ahead and to port
  const sunDir = new THREE.Vector3(0.42, 0.0, -0.907).normalize();         // where the day will break
  const shared = {
    uTime: { value: 0 }, uSkyTime: { value: 0 },
    uMoonDir: { value: moonDir }, uSunDir: { value: sunDir },
    uDawn: { value: 0 }, uStorm: { value: 0 }, uFlash: { value: 0 },
    tNoise: { value: noiseTexture(256, 5) },
    uLamp: { value: new THREE.Vector3(LAMP.x, LAMP.y, LAMP.z) },
    uBeamDir: { value: new THREE.Vector3(0, -0.18, -0.98) },
    uCone: { value: new THREE.Vector2(Math.cos(CONE.inner), Math.cos(CONE.outer)) },
    uBeamVP: { value: new THREE.Matrix4() }, uBeamNF: { value: new THREE.Vector2(2.5, 280) }, tBeamDepth: { value: null },
    uBeamColor: { value: new THREE.Color(1.0, 0.90, 0.70) }, uBeamPower: { value: 5.0 },
    uFogAtt: { value: 0.002 }, uHaze: { value: 0.0016 },
    uSea: { value: 0.6 },
  };
  const sea = createSea({ shared, quality });
  const world = createWorld({ shared, sim });
  const root = new THREE.Group();
  root.add(sea.mesh, world.root);

  const beamCam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(CONE.outer * 2.2), 1, shared.uBeamNF.value.x, shared.uBeamNF.value.y);
  beamCam.position.set(LAMP.x, LAMP.y, LAMP.z);
  beamCam.layers.set(world.OCCLUDER);

  const fog = new THREE.FogExp2(0x070b12, 0.0042);
  let acc = 0, t = 0, flash = 0, nextFlash = 6;
  const listeners = [];
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const look = new THREE.Vector3();
  let stamps = [];

  function layRocks() {
    world.setRocks(sim.rocks);
    sea.setRocks(sim.rocks, [[0, 0.4, 5.1]]);
  }
  layRocks();

  const night = {
    sim, root, shared, sea, world, beamCam, fog,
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
      u.uBeamDir.value.set(sim.dir.x, sim.dir.y, sim.dir.z);
      u.uFogAtt.value = 0.0015 + sim.fog * 0.006;
      u.uHaze.value = (0.0015 + sim.fog * 0.0035 + sim.storm * 0.001) * (1 - sim.dawn * 0.5);
      u.uBeamPower.value = 6.5 * (1 - sim.dawn * 0.65);
      // lightning, in the storm
      nextFlash -= dt * sim.storm;
      if (nextFlash <= 0) { flash = 1; nextFlash = 3 + Math.random() * 7; for (const fn of listeners) fn({ type: 'thunder' }); }
      flash = Math.max(0, flash - dt * (flash > 0.6 ? 9 : 2.2));
      u.uFlash.value = flash * flash;
      // the lights that ordinary materials see
      world.beam.target.position.set(LAMP.x + sim.dir.x * 50, LAMP.y + sim.dir.y * 50, LAMP.z + sim.dir.z * 50);
      world.beam.intensity = 2.4 * (1 - sim.dawn * 0.6);
      world.moon.position.copy(moonDir).multiplyScalar(100); world.moon.intensity = 0.42 * (1 - sim.dawn) + flash * 2.5;
      world.sun.position.set(sunDir.x * 100, 9, sunDir.z * 100); world.sun.intensity = sim.dawn * 1.5;
      world.hemi.intensity = 0.55 + sim.dawn * 1.6 + flash;
      fog.density = (0.0036 + sim.fog * 0.006 + sim.storm * 0.0015) * (1 - sim.dawn * 0.55);
      fog.color.setRGB(0.020 + sim.dawn * 0.26, 0.030 + sim.dawn * 0.17, 0.050 + sim.dawn * 0.15);
      // the beam's own eye, for its shadows
      beamCam.lookAt(look.set(LAMP.x + sim.dir.x, LAMP.y + sim.dir.y, LAMP.z + sim.dir.z));
      beamCam.updateMatrixWorld();
      u.uBeamVP.value.multiplyMatrices(beamCam.projectionMatrix, beamCam.matrixWorldInverse);
      // meshes
      stamps = world.update(t, dt);
      sea.uniforms.uTarget.value.set(sim.target.x, sim.target.z, 1.6 + Math.hypot(sim.target.x, sim.target.z - 27) * 0.012, sim.status === 'playing' ? 0.32 : 0);
    },
    /** Passes that need the renderer and must run before the picture is taken. */
    prepare(renderer, dt) { sea.update(renderer, dt, stamps); },
    /** Put the camera where it shows the whole channel on this screen. */
    frame(camera) {
      const a = THREE.MathUtils.clamp((camera.aspect - 0.5) / 1.15, 0, 1);
      const e = a * a * (3 - 2 * a);
      const height = 42 - 15 * e, back = 27, pitch = THREE.MathUtils.degToRad(27 - 8.5 * e);
      camera.position.set(0, height, back);
      camera.lookAt(0, height - Math.tan(pitch) * 100, back - 100);
      camera.updateMatrixWorld();
      // widen the lens until both ends of the channel fit across the screen
      let tanH = 0;
      for (const z of [FIELD.near, FIELD.far]) for (const s of [-1, 1]) {
        hit.set(s * (halfWidth(z) + 2.5), 0, z).applyMatrix4(camera.matrixWorldInverse);
        tanH = Math.max(tanH, Math.abs(hit.x) / -hit.z);
      }
      const fit = THREE.MathUtils.radToDeg(2 * Math.atan(tanH / camera.aspect));
      const fov = Math.min(74, Math.max(40, fit));
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
    /** Screen point (−1 … 1) → the spot on the sea under it → aim there. */
    pointAt(camera, x, y) {
      ray.setFromCamera(ndc.set(x, y), camera);
      if (!ray.ray.intersectPlane(plane, hit)) hit.copy(ray.ray.direction).multiplyScalar(600).add(ray.ray.origin);
      sim.aim(hit.x, hit.z);
      return { x: sim.target.x, z: sim.target.z };
    },
    dispose() { sea.dispose(); world.dispose(); shared.tNoise.value.dispose(); },
  };
  return night;
}
