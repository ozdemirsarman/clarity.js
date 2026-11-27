// reef/engine.js — the simulation behind Coral Light: the diver fish's swimming, the chase
// camera, light and fog that follow depth, the reef healing, and the queries the game asks
// (pearls in reach, species in sight, sonar). The Clarity component owns the game state;
// this module owns the three.js objects.

import * as THREE from 'three';
import { buildWorld, SURFACE, REEF_R, WORLD_R } from './world.js';
import { buildFauna } from './fauna.js';
import { U } from './materials.js';
import { clamp, lerp } from './noise.js';

export { SURFACE };

const CRUISE = 5.2, BOOST = 11.5;

export function createReef({ quality = 'high' } = {}) {
  const world = buildWorld({ quality });
  const fauna = buildFauna(world, { quality });
  const root = new THREE.Group();
  root.add(world.group, fauna.group);

  const sun = new THREE.DirectionalLight('#e8fbff', 2.1);
  sun.castShadow = quality === 'high';
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 90;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 4;
  root.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#7fd6ff', '#203f45', 0.5);
  root.add(hemi);

  const fog = new THREE.FogExp2('#0b5677', 0.014);
  const shallow = new THREE.Color('#0b5677'), deepC = new THREE.Color('#03283c');

  // ── the diver fish ─────────────────────────────────────────────────────────
  const p = {
    pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, speed: CRUISE, energy: 1, inv: 0,
    vel: new THREE.Vector3(),
  };
  const fwd = new THREE.Vector3();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

  function reset() {
    p.pos.set(0, world.surfaceY(0, 22) + 3.5, 22);
    p.yaw = Math.PI;        // facing the Heart Coral
    p.pitch = 0; p.roll = 0; p.speed = CRUISE; p.energy = 1; p.inv = 0;
    p.vel.set(0, 0, 0);
    forward(fwd);
    camPos.copy(p.pos).addScaledVector(fwd, -5).add(new THREE.Vector3(0, 1.6, 0));
    camLook.copy(p.pos);
  }
  function forward(out) {
    return out.set(Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch));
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
    p.pos.addScaledVector(fwd, p.speed * dt).addScaledVector(p.vel, dt);
    p.vel.multiplyScalar(Math.max(0, 1 - dt * 2.5));
    // floor, surface, edge of the world
    const floor = world.surfaceY(p.pos.x, p.pos.z) + 0.55;
    if (p.pos.y < floor) { p.pos.y = floor; if (p.pitch < 0) p.pitch *= 0.5; }
    if (p.pos.y > SURFACE - 1) { p.pos.y = SURFACE - 1; if (p.pitch > 0) p.pitch *= 0.5; }
    const r = Math.hypot(p.pos.x, p.pos.z);
    if (r > WORLD_R) {
      p.pos.x *= WORLD_R / r; p.pos.z *= WORLD_R / r;
      const toC = Math.atan2(-p.pos.x, -p.pos.z);
      let d = toC - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, dt * 2);
    }
    p.inv = Math.max(0, p.inv - dt);
    const m = fauna.player;
    m.position.copy(p.pos);
    m.rotation.set(-p.pitch, p.yaw, 0, 'YXZ');
    m.rotateZ(-p.roll);
    fauna.strokePlayer(dt, p.speed / CRUISE, p.roll);
    m.visible = p.inv === 0 || Math.floor(p.inv * 12) % 2 === 0;
    return boosting;
  }

  function camera(cam, dt) {
    const flat = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    const want = new THREE.Vector3().copy(p.pos).addScaledVector(flat, -3.9).addScaledVector(fwd, -0.4);
    want.y += 1.75 - p.pitch * 1.0;
    const minY = world.surfaceY(want.x, want.z) + 0.6;
    if (want.y < minY) want.y = minY;
    if (want.y > SURFACE - 0.5) want.y = SURFACE - 0.5;
    const k = 1 - Math.exp(-dt * 4.5);
    camPos.lerp(want, k);
    camLook.lerp(new THREE.Vector3().copy(p.pos).addScaledVector(fwd, 2.8).add(new THREE.Vector3(0, 0.35, 0)), 1 - Math.exp(-dt * 7));
    cam.position.copy(camPos);
    cam.lookAt(camLook);
    const fovWant = 62 + (p.speed - CRUISE) * 1.6;
    if (Math.abs(cam.fov - fovWant) > 0.05) { cam.fov = lerp(cam.fov, fovWant, Math.min(1, dt * 3)); cam.updateProjectionMatrix(); }
  }

  const depth01 = () => clamp((SURFACE - p.pos.y) / 34, 0, 1) * 0.6 + clamp((Math.hypot(p.pos.x, p.pos.z) - REEF_R) / 40, 0, 1) * 0.4;
  const hiding = () => p.pos.y - world.surfaceY(p.pos.x, p.pos.z) < 1.9 && Math.hypot(p.pos.x, p.pos.z) < REEF_R;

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
    const ev = fauna.update(t, dt, p.pos, { hiding: hide || calm, bloom: bloomShown });
    if (ev.bite && (p.inv > 0 || calm)) ev.bite = false;
    if (ev.bite) {
      p.inv = 2.2;
      const away = new THREE.Vector3().subVectors(p.pos, fauna.shark.position).normalize();
      p.vel.copy(away).multiplyScalar(9);
      p.energy = Math.max(0, p.energy - 0.3);
    }
    const d = depth01();
    world.update(dt, camPos, d);
    fog.color.copy(shallow).lerp(deepC, d);
    fog.density = 0.0125 + d * 0.012;
    sun.intensity = 2.1 * (1 - d * 0.6);
    sun.position.copy(p.pos).add(new THREE.Vector3(10, 30, 6));
    sun.target.position.copy(p.pos);
    world.heartLight.intensity = 2.5 + bloomShown * 4 + U.uPulse.value * 7;
    return { boosting, hiding: hide, depth: d, ...ev };
  }

  /** Pearls within reach. pearls: [{ id, x, y, z, taken }] */
  function pearlsInReach(pearls, reach = 1.9) {
    return pearls.filter((q) => !q.taken && p.pos.distanceTo(new THREE.Vector3(q.x, q.y, q.z)) < reach).map((q) => q.id);
  }

  /** Species ids whose creature is within its discovery radius. */
  function speciesInSight(species, known) {
    const s = fauna.sightings();
    const out = [];
    for (const sp of species) {
      if (known.includes(sp.id)) continue;
      if ((s[sp.id] ?? []).some((v) => v.distanceTo(p.pos) < sp.radius)) out.push(sp.id);
    }
    return out;
  }

  /** Bearing (radians, relative to where the fish faces; + = right), distance and height difference. */
  function bearingTo(x, y, z) {
    const dx = x - p.pos.x, dz = z - p.pos.z;
    let a = Math.atan2(dx, dz) - p.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    return { bearing: -a, distance: Math.hypot(dx, dz, y - p.pos.y), dy: y - p.pos.y };
  }

  function nearest(pearls) {
    let best = null;
    for (const q of pearls) {
      if (q.taken) continue;
      const d = p.pos.distanceTo(new THREE.Vector3(q.x, q.y, q.z));
      if (!best || d < best.d) best = { q, d };
    }
    return best ? { id: best.q.id, ...bearingTo(best.q.x, best.q.y, best.q.z) } : null;
  }

  const pearlSpots = world.clamSpots.map((v, i) => ({ id: i + 1, x: +v.x.toFixed(2), y: +(v.y + 0.55).toFixed(2), z: +v.z.toFixed(2), taken: false }));

  return {
    root, fog, world, fauna, reset, step, camera, pearlsInReach, speciesInSight, nearest, bearingTo, pearlSpots,
    player: p,
    get playerInfo() {
      return { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), heading: +p.yaw.toFixed(3), pitch: +p.pitch.toFixed(3), speed: +p.speed.toFixed(2) };
    },
    pulse() { U.uPulse.value = 1; },
    setQuality(q) { U.uCaustic.value = q === 'high' ? 1 : 0.7; },
  };
}
