// @clarity-js/three — describeScene(): the scene as plain data, for AI agents,
// tests and debugging. Pair it with ai:readable to let an agent "see" a game.

import * as THREE from 'three';
import { vec3 } from './core.js';

/**
 * describeScene(sceneOrApi, { all = false, digits = 2 })
 * → [{ name, type, position: [x, y, z] (world), visible, data? }]
 *
 * Only named objects are listed unless `all` is true. `object.userData.ai` (set it with
 * the userData prop: userData={{ ai: { hp: 3 } }}) is copied into `data`.
 */
export function describeScene(target, { all = false, digits = 2 } = {}) {
  const scene = target && target.isObject3D ? target : target?.scene;
  if (!scene) return [];
  const out = [];
  const wp = new THREE.Vector3();
  scene.traverse((o) => {
    if (o === scene) return;
    if (!all && !o.name) return;
    o.getWorldPosition(wp);
    const entry = { name: o.name, type: o.type, position: vec3(wp, digits), visible: o.visible };
    if (o.userData && o.userData.ai !== undefined) entry.data = o.userData.ai;
    out.push(entry);
  });
  return out;
}
