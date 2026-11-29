// @clarity-js/gl — shaders that change while the page runs (development only).
//
// Clarity's Vite plugin sends an edited shader here instead of reloading the page or the
// component: every material that was built from the old text gets the new one, its program is
// made again the next time it is drawn, and the scene, the camera and the game go on from where
// they were. A shader that does not compile is refused: the error is logged, the old one keeps
// drawing, and the next save is tried against it.
//
// What counts as a shader: a .glsl, .vert or .frag file, and a text exported from a module that
// marks its shaders with /* glsl */. If anything else in such a module changed (a function, a
// number), the update is passed on as an ordinary one.
//
// Nothing here is in a production build: the plugin only imports it under import.meta.hot.

import { _onMaterial } from './gl.js';

const materials = new Set();      // WeakRefs to every material made since this was loaded
const live = new Map();           // module and export → the text that is on the GPU now
const swaps = [];                 // [old, new] in order: applied to materials made later from a text that has been replaced

const replace = (m, from, to) => {
  let hit = false;
  for (const k of ['vertex', 'fragment']) if (typeof m[k] === 'string' && m[k].includes(from)) { m[k] = m[k].split(from).join(to); hit = true; }
  if (hit) m._key = null;
  return hit;
};
_onMaterial((m) => { for (const [from, to] of swaps) replace(m, from, to); materials.add(new WeakRef(m)); });

const scenes = () => (typeof document === 'undefined' ? [] : [...document.querySelectorAll('.clarity-scene')].map((el) => el.__glscene).filter(Boolean));
const same = (a, b) => a === b || (typeof a === 'function' && typeof b === 'function' && String(a) === String(b)) || (a && b && typeof a === 'object' && (() => { try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; } })());

/** One text replaced by another in every living material. → how many took it, or −1 if it does not compile (nothing is changed then). */
export function swapShader(from, to) {
  if (from === to || typeof from !== 'string' || from.length < 8) return 0;
  const changed = [];
  for (const ref of materials) {
    const m = ref.deref();
    if (!m) { materials.delete(ref); continue; }
    const was = [m.vertex, m.fragment];
    if (replace(m, from, to)) changed.push([m, was]);
  }
  try { for (const s of scenes()) if (s.renderer && !s.renderer.lost) for (const [m] of changed) s.renderer.program(m); }
  catch (e) {
    for (const [m, was] of changed) { m.vertex = was[0]; m.fragment = was[1]; m._key = null; }
    console.error('[clarity-gl] the edited shader was not taken; the old one keeps drawing.\n' + (e?.message ?? e));
    return -1;
  }
  swaps.push([from, to]);
  for (const s of scenes()) s.invalidate('a shader was edited');
  return changed.length;
}

/**
 * A module was edited: `before` and `after` are what it exported then and now.
 * → true when only shader texts changed and they were swapped in place (even if one was refused);
 *   false when something else changed too, and the update should go on as an ordinary one.
 */
export function hotShaders(id, before, after) {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const n of names) if (!(typeof before[n] === 'string' && typeof after[n] === 'string') && !same(before[n], after[n])) return false;
  let count = 0, refused = 0;
  for (const n of names) {
    const key = id + '#' + n, from = live.get(key) ?? before[n], to = after[n];
    if (typeof to !== 'string' || from === to) continue;
    const r = swapShader(from, to);
    if (r < 0) refused++; else { live.set(key, to); count += r; }
  }
  if (!refused) console.log(`[clarity-gl] ${String(id).split('/').pop()}: shaders updated in ${count} material${count === 1 ? '' : 's'}; the scene kept its state`);
  return true;
}
