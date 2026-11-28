// teastorm/weather.js — everything that is in the air: steam, cloud, rain, lightning, snow, mist,
// flames, embers and smoke. All of it is made from the skill pack's recipes, used as they are:
// createParticles (seven pools), createBolts and createFlames.

import { Node } from '@clarity-js/gl';
import { createParticles } from '../../../../skills/clarity-gl-vfx/recipes/particles.js';
import { createBolts } from '../../../../skills/clarity-gl-vfx/recipes/bolt.js';
import { createFlames } from '../../../../skills/clarity-gl-vfx/recipes/flame.js';
import { seeded } from '../../../../skills/clarity-gl-game/recipes/random.js';
import { LEVEL, CLOUD } from './sim.js';
import { TABLE_Y, TEA_RADIUS } from './world.js';

export function createWeather(U, sim, { quality }) {
  const hi = quality === 'high', many = hi ? 1 : 0.6;
  const root = new Node(), rnd = seeded(99);
  const disc = (r) => { const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * r; return [Math.cos(a) * d, Math.sin(a) * d]; };
  const keyDir = U.uKeyDir.value;

  // the air turns with the spoon: everything light is carried round the glass, most where it is nearest
  // (and what goes round is held in, or one turn would throw it all off the table)
  const swirl = (pull, hold = 0) => (i, s, dt) => {
    const k = i * 3, x = s.p[k], z = s.p[k + 2], r = Math.hypot(x, z) + 1e-4, w = sim.gust * pull / (1 + r * r * 3), keep = Math.abs(w) * hold * Math.max(0, r - 0.38);
    s.v[k] += (-z * w - s.v[k] * 0.6 - (x / r) * keep) * dt * 2.2; s.v[k + 2] += (x * w - s.v[k + 2] * 0.6 - (z / r) * keep) * dt * 2.2;
    if (hold) s.v[k + 1] += Math.abs(sim.gust) * 0.045 * dt * (0.9 - s.p[k + 1]);         // a blizzard lifts what it carries to the height of the glass
  };

  // snow in a blizzard does not fall: every flake is swept round the glass on a ring of its own, at a height of its own
  const blizzard = (i, s, dt) => {
    const on = Math.min(1, Math.abs(sim.gust) / 4);
    if (on < 0.02) return;
    const k = i * 3, x = s.p[k], z = s.p[k + 2], r = Math.hypot(x, z) + 1e-4, own = s.seed[i];
    const round = sim.gust * 0.2 * (0.6 + 0.4 * own), inward = (0.42 + own * 0.75 - r) * 2, f = Math.min(1, 3.5 * dt) * on;
    s.v[k] += ((-z / r) * round + (x / r) * inward - s.v[k]) * f; s.v[k + 2] += ((x / r) * round + (z / r) * inward - s.v[k + 2]) * f;
    s.v[k + 1] += ((0.15 + ((own * 7.3) % 1) * 1.5 - s.p[k + 1]) * 0.8 - s.v[k + 1]) * f * 0.5;
  };

  const steam = createParticles({ max: 110, look: 'puff', sort: true, order: 14, fade: [0.25, 0.65], key: [0.85, 0.74, 0.6], ambient: [0.1, 0.09, 0.1], keyDir, shape: [1.7, 0.95, 1.1], force: swirl(1.4) });
  const cloud = createParticles({ max: 70, look: 'puff', sort: true, order: 16, fade: [0.3, 0.35], key: [0.42, 0.44, 0.5], ambient: [0.1, 0.11, 0.15], keyDir, shape: [1.5, 0.75, 0.5], force: swirl(0.5) });
  const rain = createParticles({ max: Math.round(420 * many), look: 'streak', order: 18, fade: [0.05, 0.05], stretch: 0.03, force: swirl(0.35) });
  const splash = createParticles({ max: 260, look: 'streak', order: 19, fade: [0.02, 0.5], stretch: 0.025 });
  const sparks = createParticles({ max: 320, look: 'streak', blend: 'add', order: 22, fade: [0.02, 0.6], stretch: 0.035, force: swirl(1.8) });
  const snow = createParticles({ max: Math.round(520 * many), look: 'glow', order: 20, fade: [0.1, 0.1], force: blizzard });
  const mist = createParticles({ max: 60, look: 'puff', sort: true, order: 13, fade: [0.35, 0.5], key: [0.4, 0.5, 0.62], ambient: [0.16, 0.2, 0.26], keyDir, shape: [1.3, 0.8, 0.4], force: swirl(0.8) });
  const smoke = createParticles({ max: 60, look: 'puff', sort: true, order: 15, fade: [0.25, 0.6], key: [0.5, 0.3, 0.16], ambient: [0.08, 0.06, 0.05], keyDir, shape: [1.9, 0.9, 1.4], force: swirl(1.2) });
  const bolts = createBolts({ max: 420, color: [3, 5.5, 15], core: [20, 22, 28], width: 0.034, order: 24 });
  const flames = createFlames({ max: 9, speed: 1.25, spirit: 0.6, power: 0, order: 21 });
  const pools = [steam, cloud, rain, splash, sparks, snow, mist, smoke];
  root.add(mist.node, steam.node, smoke.node, cloud.node, rain.node, splash.node, snow.node, flames.node, sparks.node, bolts.node);

  let sprayDue = 0, steamDue = 0, cloudDue = 0, rainDue = 0, snowDue = 0, mistDue = 0, emberDue = 0, smokeDue = 0, flashAt = [0, 1.4, 0];
  const due = (acc, rate, dt, emit) => { acc += rate * dt; while (acc >= 1) { acc -= 1; emit(); } return acc; };

  /** A drop has hit the tea: droplets jump. size: 0.2 a raindrop or a bubble … 2.4 where lightning struck. */
  function drop(x, z, size) {
    const hot = sim.mix.fire > 0.5, n = size < 0.5 ? (rnd() < 0.5 * many ? 1 : 0) : Math.round(7 * size * many);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.2832, out = (0.15 + rnd() * 0.5) * Math.sqrt(size), up = (0.7 + rnd() * 1.1) * Math.sqrt(size);
      splash.emit({ position: [x, LEVEL + 0.01, z], velocity: [Math.cos(a) * out, up, Math.sin(a) * out], life: 0.3 + rnd() * 0.3, size: 0.007 + rnd() * 0.005,
        color: hot ? [2.4, 0.9, 0.25, 0.9] : [0.95, 0.5, 0.3, 0.75], gravity: 5.5 });
    }
  }

  function strike(e, tip) {
    const to = e.hit === 'spoon' ? tip : e.to, random = seeded(e.seed);
    bolts.strike(e.from, to, { random, branches: 3, jag: 0.2, detail: 5, life: 0.42, fork: 0.5 });
    if (random() < 0.45) bolts.strike(e.from, [e.from[0] + (random() - 0.5) * 0.9, CLOUD + 0.08 + random() * 0.12, e.from[2] + (random() - 0.5) * 0.9], { random, branches: 1, detail: 4, life: 0.22, power: 0.5, width: 0.7 });
    flashAt = [(e.from[0] + to[0]) / 2, (e.from[1] + to[1]) / 2 + 0.15, (e.from[2] + to[2]) / 2];
    for (let i = 0; i < 46 * many; i++) {
      const a = rnd() * 6.2832, up = rnd() * 2.4 - 0.4, out = 0.5 + rnd() * 2.2;
      sparks.emit({ position: to, velocity: [Math.cos(a) * out, up, Math.sin(a) * out], life: 0.2 + rnd() * 0.45, size: 0.006 + rnd() * 0.006, color: [5, 7, 14, 1], colorEnd: [1.5, 2.5, 8, 1], gravity: 3.2, drag: 2.4 });
    }
    if (e.hit !== 'spoon') for (let i = 0; i < 9; i++) {
      const [x, z] = disc(0.07);
      steam.emit({ position: [to[0] + x, LEVEL + 0.03, to[2] + z], velocity: [x * 3, 0.5 + rnd() * 0.5, z * 3], life: 1 + rnd() * 0.8, size: [0.04, 0.2], color: [1, 1, 1, 0.3], colorEnd: [1, 1, 1, 0], drag: 1.6, gravity: -0.1 });
    }
    return to;
  }

  /** The ice was tapped: chips fly. */
  function crack(x, z) {
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.2832, out = 0.2 + rnd() * 0.5;
      splash.emit({ position: [x, LEVEL + 0.01, z], velocity: [Math.cos(a) * out, 0.5 + rnd() * 0.9, Math.sin(a) * out], life: 0.35 + rnd() * 0.3, size: 0.006 + rnd() * 0.006, color: [0.85, 0.93, 1, 0.9], gravity: 5 });
    }
  }

  function update(dt, camera) {
    const m = sim.mix, wet = 1 - sim.ice, t = sim.t;
    // steam off hot tea, drawn up into the cloud when there is one
    steamDue = due(steamDue, 16 * sim.temp * wet * (1 - m.fire) * (0.5 + 0.5 * many), dt, () => {
      const [x, z] = disc(TEA_RADIUS * 0.8);
      steam.emit({ position: [x, LEVEL + 0.02 - sim.funnel * 0.3, z], velocity: [x * 0.25, 0.2 + rnd() * 0.22 + m.storm * 0.25, z * 0.25], life: 2.2 + rnd() * 1.4, size: [0.035, 0.17 + rnd() * 0.09],
        color: [1, 1, 1, 0.1 + 0.06 * rnd()], colorEnd: [1, 1, 1, 0], drag: 0.5, gravity: -0.05, spin: (rnd() - 0.5) * 0.8 });
    });
    // the cloud: big slow puffs kept alive while the storm lasts, flat underneath
    cloudDue = due(cloudDue, 9 * m.storm * many + (m.storm > 0.3 && cloud.count < 20 ? 30 : 0), dt, () => {
      const [x, z] = disc(0.56), y = CLOUD + 0.1 + rnd() * rnd() * 0.3 - Math.hypot(x, z) * 0.12;
      const dark = 0.5 + rnd() * 0.5;
      cloud.emit({ position: [x, y, z], velocity: [-z * 0.12, 0, x * 0.12], life: 5 + rnd() * 3, size: [0.17 + rnd() * 0.08, 0.27 + rnd() * 0.1],
        color: [0.3 * dark, 0.33 * dark, 0.42 * dark, 0.5 * Math.min(1, m.storm * 1.4)], spin: (rnd() - 0.5) * 0.15 });
    });
    rainDue = due(rainDue, 330 * many * m.storm * m.storm, dt, () => {
      const [x, z] = disc(0.52), speed = 3.4 + rnd() * 0.9, inGlass = Math.hypot(x, z) < TEA_RADIUS * 1.05;
      rain.emit({ position: [x, CLOUD + 0.02, z], velocity: [0.12, -speed, 0.04], life: (CLOUD - (inGlass ? LEVEL : TABLE_Y + 0.02 + (Math.hypot(x, z) < 0.6 ? 0.03 : 0))) / speed, size: 0.0045,
        color: [0.75, 0.84, 1, 0.42] });
    });
    // frost: snow from above, and cold air creeping off the glass across the table
    const blow = Math.min(1, Math.abs(sim.gust) / 5) * m.frost;
    snowDue = due(snowDue, (85 + 160 * blow) * many * m.frost, dt, () => {
      const [x, z] = disc(1.25);
      snow.emit({ position: [x, blow > 0.3 && rnd() < 0.6 ? 0.1 + rnd() * 1.8 : 2.35 + rnd() * 0.2, z], velocity: [(rnd() - 0.5) * 0.12, -0.3 - rnd() * 0.2, (rnd() - 0.5) * 0.12], life: 7, size: 0.006 + rnd() * 0.007, color: [0.92, 0.96, 1, 0.9], drag: 0.2 });
    });
    mistDue = due(mistDue, 7 * m.frost, dt, () => {
      const a = rnd() * 6.2832, r = 0.32 + rnd() * 0.25;
      mist.emit({ position: [Math.cos(a) * r, 0.05 + rnd() * 0.1, Math.sin(a) * r], velocity: [Math.cos(a) * 0.09, -0.01, Math.sin(a) * 0.09], life: 4.5 + rnd() * 2, size: [0.1, 0.34], color: [0.8, 0.88, 1, 0.11], colorEnd: [0.8, 0.88, 1, 0], drag: 0.25, spin: (rnd() - 0.5) * 0.2 });
    });
    // snow lies where it lands
    const s = snow.state;
    for (let i = 0; i < s.count; i++) {
      const y = s.p[i * 3 + 1], r = Math.hypot(s.p[i * 3], s.p[i * 3 + 2]);
      if (y < TABLE_Y + 0.01 || (r < TEA_RADIUS && y < LEVEL + 0.01) || (r < 0.62 && r > 0.33 && y < 0.035)) s.age[i] = s.life[i];
    }
    // a flambé: tongues of flame on the tea, wound into one column when it is stirred
    const fire = m.fire * wet, twist = sim.spout * m.fire, turn = sim.spin >= 0 ? 1 : -1;
    flames.count = fire > 0.02 ? 9 : 0;
    flames.uniforms.uLook.value[2] = Math.min(1, fire * 1.3) * (0.62 - 0.3 * twist);
    for (let i = 0; i < 9; i++) {
      const ring = i === 0 ? 0 : (i < 4 ? 0.09 : 0.17), a = i * 2.4 + sim.phase * 0.5, flick = 0.85 + 0.15 * Math.sin(t * (5 + i) + i * 2.1);
      const x = Math.cos(a) * ring * (1 - twist * 0.6), z = Math.sin(a) * ring * (1 - twist * 0.6);
      flames.set(i, { position: [x, LEVEL + 0.005 - sim.funnel * 0.35 * (1 - ring / 0.2), z], width: (0.075 + (i === 0 ? 0.03 : 0)) * (0.6 + 0.4 * fire), height: (i === 0 ? 0.52 : 0.4 - ring * 0.5) * fire * flick * (1 + twist * 0.9),
        seed: i * 0.137, lean: [-Math.sin(a) * turn * twist * 0.35 - x * 0.8, Math.cos(a) * turn * twist * 0.35 - z * 0.8] });
    }
    flames.update(dt);
    emberDue = due(emberDue, (34 + 60 * twist) * many * fire, dt, () => {
      const [x, z] = disc(TEA_RADIUS * 0.7);
      sparks.emit({ position: [x, LEVEL + 0.05 + rnd() * 0.25, z], velocity: [x * 1.2 + (rnd() - 0.5) * 0.3, 0.5 + rnd() * 0.9 + twist * 0.7, z * 1.2 + (rnd() - 0.5) * 0.3], life: 0.7 + rnd() * 1.1, size: 0.004 + rnd() * 0.005,
        color: [7, 2.6, 0.5, 1], colorEnd: [2, 0.25, 0.02, 1], gravity: -0.35, drag: 0.8 });
    });
    smokeDue = due(smokeDue, 7 * fire, dt, () => {
      const [x, z] = disc(0.1);
      smoke.emit({ position: [x, LEVEL + 0.45 + rnd() * 0.2 + twist * 0.5, z], velocity: [x * 0.4, 0.3 + rnd() * 0.2, z * 0.4], life: 2.4 + rnd() * 1.2, size: [0.06, 0.26 + rnd() * 0.1], color: [0.2, 0.15, 0.12, 0.3], colorEnd: [0.12, 0.1, 0.1, 0], drag: 0.4, gravity: -0.05, spin: (rnd() - 0.5) * 0.6 });
    });

    // a waterspout throws spray off its foot and drags mist up with it
    sprayDue = due(sprayDue, 70 * many * sim.spout * m.storm, dt, () => {
      const a = rnd() * 6.2832, turnWay = sim.spin >= 0 ? 1 : -1, y = LEVEL - sim.funnel * 0.5;
      splash.emit({ position: [Math.cos(a) * 0.06, y, Math.sin(a) * 0.06], velocity: [-Math.sin(a) * turnWay * 0.9 + Math.cos(a) * 0.3, 0.8 + rnd() * 1.2, Math.cos(a) * turnWay * 0.9 + Math.sin(a) * 0.3], life: 0.35 + rnd() * 0.35, size: 0.006 + rnd() * 0.004, color: [0.8, 0.86, 1, 0.7], gravity: 4.5 });
      if (rnd() < 0.25) steam.emit({ position: [Math.cos(a) * 0.05, y + 0.1 + rnd() * 0.5, Math.sin(a) * 0.05], velocity: [-Math.sin(a) * turnWay * 0.5, 0.6, Math.cos(a) * turnWay * 0.5], life: 1.2 + rnd(), size: [0.04, 0.16], color: [0.85, 0.9, 1, 0.16], colorEnd: [0.85, 0.9, 1, 0], drag: 0.6, gravity: -0.1 });
    });
    bolts.update(dt);
    const f = bolts.flash, flash = [0.55 * f, 0.7 * f, 1.0 * f];
    for (const p of [steam, cloud, mist, smoke]) { p.uniforms.uFlash.value = [flashAt[0], flashAt[1], flashAt[2], 1.1]; p.uniforms.uFlashColor.value = [flash[0] * 2.4, flash[1] * 2.4, flash[2] * 2.4]; }
    for (const p of pools) p.update(dt, camera);
    return { flash: f, flashAt };
  }

  return { root, update, drop, strike, crack, bolts, flames, pools, dispose() { for (const p of pools) p.dispose(); bolts.dispose(); flames.dispose(); } };
}
