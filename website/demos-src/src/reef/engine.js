// reef/engine.js — the simulation behind Coral Light: the diver's swimming, the chase camera,
// light and fog that follow depth, the reef healing, and the queries the game asks (pearls in
// reach, species in sight, sonar). The Clarity component owns the game state; this module owns
// the scene: nodes, lights and materials of @clarity-js/gl.

import { Node, createLights, linear } from '@clarity-js/gl';
import { buildWorld, SURFACE, REEF_R, WORLD_R } from './world.js';
import { buildFauna } from './fauna.js';
import { U } from './materials.js';
import { clamp, lerp } from './noise.js';

export { SURFACE };

const CRUISE = 5.2, BOOST = 11.5;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function createReef({ quality = 'high' } = {}) {
  // one set of lights for everything; <Scene lights={ reef.lights }> draws with the same set
  const lights = createLights();
  const world = buildWorld(lights, { quality });
  const fauna = buildFauna(world, lights, { quality });
  const root = new Node();
  root.add(world.group, fauna.group);

  // lights are nodes: the scene reads where they are and what they shine, every frame
  const sun = new Node();
  sun.light = { kind: 'sun', color: '#e8fbff', intensity: 2.1, target: [0, 0, 0], castShadow: quality === 'high', mapSize: 2048, extent: 24 };
  const hemi = new Node();
  hemi.light = { kind: 'sky', color: '#7fd6ff', groundColor: '#203f45', intensity: 0.5 };
  root.add(sun, hemi);

  const shallow = linear('#0b5677'), deepC = linear('#03283c'), fogNow = [0, 0, 0];

  // ── the diver ──────────────────────────────────────────────────────────────
  const p = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, speed: CRUISE, energy: 1, inv: 0, vel: [0, 0, 0] };
  const fwd = [0, 0, 1], camPos = [0, 0, 0], camLook = [0, 0, 0], want = [0, 0, 0];

  function forward(out) {
    out[0] = Math.sin(p.yaw) * Math.cos(p.pitch); out[1] = Math.sin(p.pitch); out[2] = Math.cos(p.yaw) * Math.cos(p.pitch);
    return out;
  }
  function reset() {
    p.pos[0] = 0; p.pos[1] = world.surfaceY(0, 22) + 3.5; p.pos[2] = 22;
    p.yaw = Math.PI;        // facing the Heart Coral
    p.pitch = 0; p.roll = 0; p.speed = CRUISE; p.energy = 1; p.inv = 0;
    p.vel[0] = p.vel[1] = p.vel[2] = 0;
    forward(fwd);
    camPos[0] = p.pos[0] - fwd[0] * 5; camPos[1] = p.pos[1] - fwd[1] * 5 + 1.6; camPos[2] = p.pos[2] - fwd[2] * 5;
    camLook[0] = p.pos[0]; camLook[1] = p.pos[1]; camLook[2] = p.pos[2];
  }
  reset();

  /** controls: { turn -1..1, pitch -1..1, boost bool } */
  function swim(dt, ctl, playing) {
    const turn = playing ? clamp(ctl.turn || 0, -1, 1) : 0.18;
    const pitchIn = playing ? clamp(ctl.pitch || 0, -1, 1) : 0;
    p.yaw -= turn * 1.85 * dt;
    p.pitch = lerp(p.pitch, pitchIn * 0.85, Math.min(1, dt * 3));
    p.roll = lerp(p.roll, turn * 0.55, Math.min(1, dt * 4));
    const boosting = playing && ctl.boost && p.energy > 0.02;
    p.energy = clamp(p.energy + (boosting ? -0.24 : 0.11) * dt, 0, 1);
    p.speed = lerp(p.speed, playing ? (boosting ? BOOST : CRUISE) : 2.4, Math.min(1, dt * 2.5));
    forward(fwd);
    const drag = Math.max(0, 1 - dt * 2.5);
    for (let i = 0; i < 3; i++) { p.pos[i] += fwd[i] * p.speed * dt + p.vel[i] * dt; p.vel[i] *= drag; }
    // floor, surface, edge of the world
    const floor = world.surfaceY(p.pos[0], p.pos[2]) + 0.55;
    if (p.pos[1] < floor) { p.pos[1] = floor; if (p.pitch < 0) p.pitch *= 0.5; }
    if (p.pos[1] > SURFACE - 1) { p.pos[1] = SURFACE - 1; if (p.pitch > 0) p.pitch *= 0.5; }
    const r = Math.hypot(p.pos[0], p.pos[2]);
    if (r > WORLD_R) {
      p.pos[0] *= WORLD_R / r; p.pos[2] *= WORLD_R / r;
      const toC = Math.atan2(-p.pos[0], -p.pos[2]);
      let d = toC - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, dt * 2);
    }
    p.inv = Math.max(0, p.inv - dt);
    const m = fauna.player;
    m.position[0] = p.pos[0]; m.position[1] = p.pos[1]; m.position[2] = p.pos[2];
    m.rotation[0] = -p.pitch; m.rotation[1] = p.yaw; m.rotation[2] = -p.roll;      // heading, then pitch, then the bank into the turn
    fauna.strokePlayer(dt, p.speed / CRUISE, p.roll);
    m.visible = p.inv === 0 || Math.floor(p.inv * 12) % 2 === 0;
    return boosting;
  }

  /** Follow the diver: `cam` is the scene's Camera. */
  function camera(cam, dt) {
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    want[0] = p.pos[0] - fx * 3.9 - fwd[0] * 0.4;
    want[1] = p.pos[1] - fwd[1] * 0.4 + 1.75 - p.pitch * 1.0;
    want[2] = p.pos[2] - fz * 3.9 - fwd[2] * 0.4;
    const minY = world.surfaceY(want[0], want[2]) + 0.6;
    if (want[1] < minY) want[1] = minY;
    if (want[1] > SURFACE - 0.5) want[1] = SURFACE - 0.5;
    const k = 1 - Math.exp(-dt * 4.5), kl = 1 - Math.exp(-dt * 7);
    for (let i = 0; i < 3; i++) {
      camPos[i] += (want[i] - camPos[i]) * k;
      camLook[i] += (p.pos[i] + fwd[i] * 2.8 + (i === 1 ? 0.35 : 0) - camLook[i]) * kl;
    }
    cam.place(camPos, camLook);
    const fovWant = 62 + (p.speed - CRUISE) * 1.6;
    if (Math.abs(cam.fov - fovWant) > 0.05) cam.perspective(lerp(cam.fov, fovWant, Math.min(1, dt * 3)));
  }

  const depth01 = () => clamp((SURFACE - p.pos[1]) / 34, 0, 1) * 0.6 + clamp((Math.hypot(p.pos[0], p.pos[2]) - REEF_R) / 40, 0, 1) * 0.4;
  const hiding = () => p.pos[1] - world.surfaceY(p.pos[0], p.pos[2]) < 1.9 && Math.hypot(p.pos[0], p.pos[2]) < REEF_R;

  let bloomShown = 0;
  /**
   * One frame. bloomTarget 0..1 is the healed fraction (pearls / 7).
   * Returns { boosting, bite, sharkMode, sharkDist, hiding, depth }.
   */
  function step(t, dt, ctl, { playing, bloomTarget, calm = !playing }) {
    U.uTime.value = t;
    bloomShown = lerp(bloomShown, bloomTarget, Math.min(1, dt * 0.6));
    U.uBloom.value = bloomShown;
    U.uPulse.value = Math.max(0, U.uPulse.value - dt * 0.8);
    const boosting = swim(dt, ctl, playing);
    const hide = hiding();
    const ev = fauna.update(t, dt, p.pos, { hiding: hide || calm });
    if (ev.bite && (p.inv > 0 || calm)) ev.bite = false;
    if (ev.bite) {
      p.inv = 2.2;
      const s = fauna.shark.position, l = dist(p.pos, s) || 1;
      for (let i = 0; i < 3; i++) p.vel[i] = (p.pos[i] - s[i]) / l * 9;
      p.energy = Math.max(0, p.energy - 0.3);
    }
    const d = depth01();
    world.update(dt, camPos, d);
    // the water closes in and the sun fades with depth
    for (let i = 0; i < 3; i++) fogNow[i] = shallow[i] + (deepC[i] - shallow[i]) * d;
    lights.fog(fogNow, { density: 0.0125 + d * 0.012 });
    sun.light.intensity = 2.1 * (1 - d * 0.6);
    sun.position[0] = p.pos[0] + 10; sun.position[1] = p.pos[1] + 30; sun.position[2] = p.pos[2] + 6;
    sun.light.target[0] = p.pos[0]; sun.light.target[1] = p.pos[1]; sun.light.target[2] = p.pos[2];
    world.heartLight.light.intensity = 2.5 + bloomShown * 4 + U.uPulse.value * 7;
    return { boosting, hiding: hide, depth: d, ...ev };
  }

  /** Pearls within reach. pearls: [{ id, x, y, z, taken }] */
  function pearlsInReach(pearls, reach = 1.9) {
    return pearls.filter((q) => !q.taken && dist(p.pos, [q.x, q.y, q.z]) < reach).map((q) => q.id);
  }

  /** Species ids whose creature is within its discovery radius. */
  function speciesInSight(species, known) {
    const s = fauna.sightings();
    const out = [];
    for (const sp of species) {
      if (known.includes(sp.id)) continue;
      if ((s[sp.id] ?? []).some((v) => dist(v, p.pos) < sp.radius)) out.push(sp.id);
    }
    return out;
  }

  /** Bearing (radians, relative to where the diver faces; + = right), distance and height difference. */
  function bearingTo(x, y, z) {
    const dx = x - p.pos[0], dz = z - p.pos[2];
    let a = Math.atan2(dx, dz) - p.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    return { bearing: -a, distance: Math.hypot(dx, dz, y - p.pos[1]), dy: y - p.pos[1] };
  }

  function nearest(pearls) {
    let best = null;
    for (const q of pearls) {
      if (q.taken) continue;
      const d = dist(p.pos, [q.x, q.y, q.z]);
      if (!best || d < best.d) best = { q, d };
    }
    return best ? { id: best.q.id, ...bearingTo(best.q.x, best.q.y, best.q.z) } : null;
  }

  const pearlSpots = world.clamSpots.map((v, i) => ({ id: i + 1, x: +v[0].toFixed(2), y: +(v[1] + 0.55).toFixed(2), z: +v[2].toFixed(2), taken: false }));

  return {
    root, lights, world, fauna, reset, step, camera, pearlsInReach, speciesInSight, nearest, bearingTo, pearlSpots,
    player: p,
    get playerInfo() {
      return { x: +p.pos[0].toFixed(2), y: +p.pos[1].toFixed(2), z: +p.pos[2].toFixed(2), heading: +p.yaw.toFixed(3), pitch: +p.pitch.toFixed(3), speed: +p.speed.toFixed(2) };
    },
    pulse() { U.uPulse.value = 1; },
    setQuality(q) { U.uCaustic.value = q === 'high' ? 1 : 0.7; },
  };
}
