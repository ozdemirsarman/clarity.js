// orbHelpers.js — plain-JS parts of the Orb Run demo: arena math, a seeded RNG,
// the grid, and the AI pilot. The pilot is an "agent" that sees and acts on the
// game ONLY through the component's AI contract (aiDiscover → read / act) — the
// same door an external agent uses through window.clarity.

import { Geometry, Node, material, gridLines, linear } from '@clarity-js/gl';
import { aiDiscover, getAIAuditLog, clearAIAuditLog } from './clarity-runtime.js';
import { clock } from '@ozsarman/clarityjs/game-loop';

export const ARENA = 9.2;          // half-size of the playable square
export const ORB_COUNT = 5;

/** mulberry32 — small, fast, deterministic. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

let _orbId = 0;
/** A new orb at least 3 units from the player and away from the sentinels' paths' current spots. */
export function spawnOrb(rand, player, sentinels = []) {
  for (let i = 0; i < 30; i++) {
    const o = { id: ++_orbId, x: (rand() * 2 - 1) * (ARENA - 0.8), z: (rand() * 2 - 1) * (ARENA - 0.8) };
    if (dist(o, player) < 3) continue;
    if (sentinels.some((s) => dist(o, s) < 1.5)) continue;
    return o;
  }
  return { id: ++_orbId, x: -player.x * 0.8, z: -player.z * 0.8 };
}

/** Four sentinels sliding on fixed lanes — predictable, so skill (and planning) pays. */
export function makeSentinels() {
  return [
    { id: 1, cx: -4.5, cz: 0, axis: 'z', amp: 7, speed: 0.9, phase: 0 },
    { id: 2, cx: 4.5, cz: 0, axis: 'z', amp: 7, speed: 1.15, phase: 1.7 },
    { id: 3, cx: 0, cz: -4.5, axis: 'x', amp: 7.5, speed: 0.75, phase: 0.6 },
    { id: 4, cx: 0, cz: 4.5, axis: 'x', amp: 7.5, speed: 1.3, phase: 2.4 },
  ].map((s) => place(s, 0));
}

/** Sentinel position at time t (a new object — list rows update by key). */
export function place(s, t) {
  const off = Math.sin(t * s.speed + s.phase) * s.amp;
  return { ...s, x: s.axis === 'x' ? s.cx + off : s.cx, z: s.axis === 'z' ? s.cz + off : s.cz };
}

/** The floor's grid: thin lines, the two through the middle brighter. A Node for <Primitive>. */
export function makeGrid() {
  const p = gridLines(ARENA * 2, 20), c = new Float32Array(p.length);
  const mid = linear(0x4b5fd0), rest = linear(0x1c2658);
  for (let i = 0; i < p.length; i += 3) c.set(i < 12 ? mid : rest, i);
  const grid = new Node(
    new Geometry({ attributes: { position: { data: new Float32Array(p) }, color: { data: c } }, mode: 'lines' }),
    material({
      vertex: `in vec3 position; in vec3 color; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out vec3 vColor;
void main() { vColor = color; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragment: `in vec3 vColor; out vec4 o; void main() { o = vec4(pow(vColor, vec3(1.0 / 2.2)), 0.55); }`,
      blend: 'alpha', depthWrite: false,
    }),
  );
  grid.position[1] = 0.012;
  return grid;
}

/**
 * The AI pilot. decide() reads status / player / orbs / sentinels and calls
 * act('steer', dx, dz) or act('start') — nothing else. Every call is audited.
 */
export function createPilot(component) {
  let lastStart = -10;
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    decide() {
      const c = contract();
      if (!c) return null;
      const status = c.read('status');
      if (status !== 'playing') {
        if (clock.elapsed - lastStart > 1.6) {
          lastStart = clock.elapsed;
          c.act('start');
          return { id: Math.random(), text: `read("status") = "${status}"  →  act("start")` };
        }
        return null;
      }
      const p = c.read('player');
      const orbs = c.read('orbs');
      const sents = c.read('sentinels');
      // Target: the nearest orb, penalised when a sentinel sits on it.
      let best = null;
      let bd = Infinity;
      for (const o of orbs) {
        let d = dist(o, p);
        for (const s of sents) if (dist(o, s) < 1.8) d += 6;
        if (d < bd) { bd = d; best = o; }
      }
      let dx = best ? best.x - p.x : 0;
      let dz = best ? best.z - p.z : 0;
      let len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      // Steer away from sentinels that are close.
      for (const s of sents) {
        const rx = p.x - s.x, rz = p.z - s.z;
        const d = Math.hypot(rx, rz) || 0.001;
        if (d < 2.8) {
          const k = ((2.8 - d) / 2.8) * 2.4;
          dx += (rx / d) * k;
          dz += (rz / d) * k;
        }
      }
      len = Math.hypot(dx, dz) || 1;
      dx = Math.round((dx / len) * 100) / 100;
      dz = Math.round((dz / len) * 100) / 100;
      c.act('steer', dx, dz);
      return { id: Math.random(), text: `read(player, orbs, sentinels)  →  act("steer", ${dx.toFixed(2)}, ${dz.toFixed(2)})` };
    },
  };
}

/** Keep the demo's audit log bounded (the pilot reads ~30 times a second). */
export function trimAudit(max = 600) {
  if (getAIAuditLog().length > max) clearAIAuditLog();
}

/**
 * window.clarity — the door for agents outside the page (a browser agent, Playwright,
 * the devtools console): window.clarity.game().read('orbs'), .act('steer', 1, 0),
 * window.clarity.clock.pause() / .step(1/60).
 */
export function exposeBridge(component) {
  globalThis.clarity = {
    aiDiscover,
    getAIAuditLog,
    clock,
    game: () => aiDiscover().find((c) => c.component === component) ?? null,
  };
}

export function hasCoarsePointer() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

/** Portrait screens need a higher camera to see the whole arena. Returns the current value. */
export function watchPortrait(onChange) {
  if (typeof matchMedia !== 'function') return false;
  const mq = matchMedia('(max-aspect-ratio: 4/5)');
  mq.addEventListener?.('change', (e) => onChange(e.matches));
  return mq.matches;
}
