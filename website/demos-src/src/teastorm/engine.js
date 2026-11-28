// teastorm/engine.js — puts the glass, the weather and the camera together and moves them on by
// one step of time. The page owns the clock and the controls; this owns the picture.
//
//   const storm = createStorm({ quality })
//   <Scene root={ storm.root } effects={ storm.lens } … onCreated={ (api) => storm.attach(api) } />
//   frame((dt) => storm.step(dt))

import { Node } from '@clarity-js/gl';
import { createRipples } from '../../../../skills/clarity-gl-vfx/recipes/ripples.js';
import { createLens } from '../../../../skills/clarity-gl-vfx/recipes/lens.js';
import { createShake, createPulse, createHitStop, damp } from '../../../../skills/clarity-gl-vfx/recipes/juice.js';
import { createSim, LEVEL, CLOUD, SURFACE } from './sim.js';
import { buildWorld, TEA_RADIUS } from './world.js';
import { createWeather } from './weather.js';

const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const KEY = [2.1, 1.72, 1.28], BACK = [2.3, 1.65, 1.05], ROOM = [0.028, 0.025, 0.028];
// how each weather is framed: how far the eye stands back, how high it looks, how far above the table it is
const FRAME = { calm: [3.9, 0.62, 0.34], storm: [5.0, 0.82, 0.2], frost: [4.3, 0.68, 0.36], fire: [4.7, 0.78, 0.22] };

export function createStorm({ quality = 'high', seed = 7 } = {}) {
  const hi = quality === 'high';
  const sim = createSim({ seed });
  const U = {
    uTime: { value: 0 }, uKeyDir: { value: unit([-0.5, 0.62, 0.6]) }, uKey: { value: KEY.slice() }, uBackDir: { value: unit([0.55, 0.38, -0.75]) }, uBack: { value: BACK.slice() },
    uAmbient: { value: ROOM.slice() }, uFlash: { value: [0, 0, 0, 0] }, uFlashPos: { value: [0, 1.4, 0] }, uFireLight: { value: [0, 0, 0] },
    uWeather: { value: [0, 0, 0, 1] }, uTea: { value: [0, 0, 0, 0] }, uLevel: { value: LEVEL }, uRadius: { value: TEA_RADIUS },
    tWater: { value: null }, uWaterTexel: { value: [1 / 128, 1 / 128] },
  };
  const world = buildWorld(U), weather = createWeather(U, sim, { quality });
  const root = new Node();
  root.add(world.root, weather.root);

  const lens = createLens({ quality, background: [0.006, 0.004, 0.005], threshold: 1.05, knee: 0.7 });
  lens.look.bloom = 0.6; lens.look.vignette = 0.75;
  const shake = createShake({ amount: 0.07, frequency: 24 }), jolt = createPulse({ decay: 0.18 }), stop = createHitStop();
  const eye = [0, 1.4, 3.5], aim = [0, 0.62, 0], rig = { dist: FRAME.calm[0] * 1.1, look: FRAME.calm[1], rise: FRAME.calm[2] };
  let ripples = null, api = null, tip = world.placeSpoon(-0.35), spoonAt = -0.35, listener = null, thumb = 0, wake = 0;

  // the ripples live on the GPU, so they are stepped where there is a renderer: just before the scene is drawn
  lens.before = ({ renderer, dt }) => {
    if (!ripples) { ripples = createRipples(renderer, { size: 96, round: true, speed: 0.48, damping: 0.992 }); U.uWaterTexel.value = ripples.texel; }
    ripples.damping = 0.992 - 0.14 * sim.ice;
    const turn = sim.spin * Math.min(dt, 0.05) / 3;
    for (let i = 0; i < 3; i++) ripples.step(turn);
    U.tWater.value = ripples.uniform.value;
  };
  const push = (x, z, radius, strength) => ripples?.drop(0.5 + (x / TEA_RADIUS) * 0.49, 0.5 + (z / TEA_RADIUS) * 0.49, radius, strength);

  function step(dt, aspect = 1) {
    dt = Math.min(dt, 0.05);
    const still = stop.update(dt);
    sim.step(dt * still);
    U.uTime.value += dt;
    const m = sim.mix, fast = Math.abs(sim.spin);

    // the spoon goes round with the stirring (and stands still in ice)
    if (fast > 0.3 || Math.abs(sim.gust) > 0.3) spoonAt += (sim.ice > 0.5 ? 0 : sim.spin) * dt;
    tip = world.placeSpoon(spoonAt, 1 - 0.5 * Math.min(1, fast / 6));
    wake += dt * fast;
    if (wake > 0.5 && sim.ice < 0.5) { wake = 0; push(Math.cos(spoonAt) * 0.13, Math.sin(spoonAt) * 0.13, 0.06, 0.06 * Math.min(1, fast / 5)); }

    for (const e of sim.events.splice(0)) {
      if (e.type === 'drop') { push(e.x, e.z, 0.03 + 0.022 * e.size, -0.42 * Math.min(2.2, e.size)); weather.drop(e.x, e.z, e.size); }
      else if (e.type === 'strike') {
        e.at = weather.strike(e, tip);
        shake.add(0.55); jolt.fire(1); stop.hold(0.05);
        if (e.hit === 'spoon') { push(Math.cos(spoonAt) * 0.1, Math.sin(spoonAt) * 0.1, 0.07, -0.5); weather.drop(Math.cos(spoonAt) * 0.1, Math.sin(spoonAt) * 0.1, 1.2); }
      }
      else if (e.type === 'crack') { weather.crack(e.x, e.z); shake.add(0.12); }
      listener?.(e);
    }

    const air = weather.update(dt, api?.camera);

    // the room's light follows the weather: a storm dims the lamp, frost cools it, fire adds its own
    const dim = 1 - 0.62 * m.storm - 0.25 * m.frost - 0.3 * m.fire;
    for (let i = 0; i < 3; i++) {
      U.uKey.value[i] = KEY[i] * dim * (1 + (i === 2 ? 0.35 : i === 0 ? -0.2 : 0) * m.frost);
      U.uBack.value[i] = BACK[i] * (1 - 0.5 * m.storm - 0.2 * m.fire) * (1 + (i === 2 ? 0.5 : i === 0 ? -0.25 : 0) * m.frost);
      U.uAmbient.value[i] = ROOM[i] * (1 + 0.6 * m.frost) + [0.004, 0.008, 0.02][i] * m.storm + [0.012, 0.018, 0.03][i] * m.frost;
    }
    const f = air.flash;
    U.uFlash.value = [0.55 * f * 1.7, 0.7 * f * 1.7, 1.0 * f * 1.7, f]; U.uFlashPos.value = air.flashAt;
    const flick = 0.8 + 0.2 * Math.sin(U.uTime.value * 11.3) * Math.sin(U.uTime.value * 7.1 + 1.3), fire = m.fire * (1 - sim.ice);
    U.uFireLight.value = [3.4 * fire * flick, 1.35 * fire * flick, 0.32 * fire * flick];
    U.uWeather.value = [m.storm, m.frost, m.fire, m.calm];
    U.uTea.value = [sim.ice, sim.funnel, sim.phase, sim.cracks];

    // the column: water under a storm cloud, fire over a flambé
    const col = world.column.value;
    col[0] = LEVEL - sim.funnel * 0.92; col[1] = m.storm > m.fire ? CLOUD + 0.1 : LEVEL + 1.15; col[2] = sim.spout; col[3] = sim.spin >= 0 ? 1 : -1;
    world.spout.visible = sim.spout > 0.01 && m.storm >= m.fire; world.whirl.visible = sim.spout > 0.01 && m.fire > m.storm;

    // the lens
    jolt.update(dt);
    const look = lens.look;
    look.flash = [0.012 * f, 0.018 * f, 0.035 * f];
    look.aberration = jolt.value * 0.14;
    look.exposure = 1 - 0.08 * m.storm + 0.05 * m.frost;
    look.saturation = 1 - 0.12 * m.frost + 0.05 * m.fire;
    look.shadows = [1 - 0.1 * m.storm - 0.06 * m.frost + 0.04 * m.fire, 1 - 0.02 * m.storm, 1 + 0.14 * m.storm + 0.1 * m.frost - 0.06 * m.fire];
    look.lights = [1 + 0.04 * m.fire + 0.02 * m.calm, 1, 1 - 0.06 * m.fire + 0.05 * m.frost];

    // the camera: it stands back far enough for the weather that is on, and sways a little
    // (an upright phone shows less to either side, so there it stands a little further back and looks a little lower)
    const want = FRAME[sim.weather], upright = Math.max(0, Math.min(1, (1.1 - aspect) / 0.6));
    rig.dist = damp(rig.dist, want[0] * (1 + 0.17 * upright), 1.4, dt); rig.look = damp(rig.look, want[1] + 0.04 * upright, 1.4, dt); rig.rise = damp(rig.rise, want[2], 1.4, dt);
    const az = 0.2 * Math.sin(U.uTime.value * 0.16) + thumb * 0.5;
    eye[0] = Math.sin(az) * Math.cos(rig.rise) * rig.dist; eye[1] = rig.look + Math.sin(rig.rise) * rig.dist; eye[2] = Math.cos(az) * Math.cos(rig.rise) * rig.dist;
    aim[1] = rig.look;
    shake.update(dt);
    if (api) {
      shake.apply(api.camera, eye, aim);
      const p = api.camera.project([0, LEVEL + 0.45, 0]);
      look.heat = [p[0] * 0.5 + 0.5, p[1] * 0.5 + 0.5, 0.2 * (3.6 / rig.dist), fire * (1 + sim.spout)];
    }
  }

  return {
    root, sim, lens, U, world, weather, step, rig,
    get tip() { return tip; },
    get ripples() { return ripples; },
    get scale() { return api?.effects?.scale ?? 1; },
    attach(sceneApi) { api = sceneApi; },
    /** What the page wants to hear about: 'weather', 'strike', 'drop', 'crack', 'seen'. */
    listen(fn) { listener = fn; },
    /** Lean the view to one side (−1 … 1): the page passes where the thumb is. */
    lean(x) { thumb = damp(thumb, x, 0.2, 1); },
    /** The point on the surface of the tea under a point of the screen (−1 … 1), or null when it misses the glass. */
    pointOnTea(x, y) {
      if (!api) return null;
      const p = api.camera.toGround(x, y, LEVEL);
      return p && Math.hypot(p[0], p[2]) < SURFACE * 1.25 ? { x: p[0], z: p[2] } : null;
    },
    dispose() { ripples?.dispose(); weather.dispose(); },
  };
}
