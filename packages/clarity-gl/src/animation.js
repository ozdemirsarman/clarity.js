// @clarity-js/gl — animation: clips of keyframes that move Nodes, played, looped and faded into
// one another. A clip is { name, duration, tracks: [{ node, path, times, values, mode, size }] }
// with path 'position' | 'quaternion' | 'scale'; loadGLTF() makes them, and so can you.
//
//   const anim = createAnimator(model)             // or createAnimator({ clips })
//   anim.play('Walk')                              // fades from whatever was playing
//   anim.play('Jump', { loop: false, fade: 0.1 }); anim.onFinish = (name) => anim.play('Idle')
//   frame((dt) => anim.update(dt))

import { quat } from './math.js';

const tmp = [0, 0, 0, 0], a4 = [0, 0, 0, 0], b4 = [0, 0, 0, 0];

/** A track's value at time t → out. Keys are held (STEP), joined by straight lines (LINEAR; rotations take the short way round) or by a curve (CUBICSPLINE). */
export function sample(track, t, out) {
  const { times, values, size, mode } = track, n = times.length, cubic = mode === 'CUBICSPLINE', per = cubic ? size * 3 : size, at = cubic ? size : 0;
  let lo = 0, hi = n - 1;
  if (n === 0) return out;
  if (t <= times[0] || n === 1) { for (let c = 0; c < size; c++) out[c] = values[at + c]; return out; }
  if (t >= times[hi]) { for (let c = 0; c < size; c++) out[c] = values[hi * per + at + c]; return out; }
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (times[mid] <= t) lo = mid; else hi = mid; }
  const span = times[hi] - times[lo], k = span > 0 ? (t - times[lo]) / span : 0, i = lo * per + at, j = hi * per + at;
  if (mode === 'STEP') { for (let c = 0; c < size; c++) out[c] = values[i + c]; return out; }
  if (cubic) {
    const k2 = k * k, k3 = k2 * k, h00 = 2 * k3 - 3 * k2 + 1, h10 = k3 - 2 * k2 + k, h01 = -2 * k3 + 3 * k2, h11 = k3 - k2;
    for (let c = 0; c < size; c++) out[c] = h00 * values[i + c] + h10 * span * values[i + size + c] + h01 * values[j + c] + h11 * span * values[j - size + c];
    if (size === 4) { const l = Math.hypot(out[0], out[1], out[2], out[3]) || 1; out[0] /= l; out[1] /= l; out[2] /= l; out[3] /= l; }
    return out;
  }
  if (size === 4) { for (let c = 0; c < 4; c++) { a4[c] = values[i + c]; b4[c] = values[j + c]; } return quat.slerp(out, a4, b4, k); }
  for (let c = 0; c < size; c++) out[c] = values[i + c] + (values[j + c] - values[i + c]) * k;
  return out;
}

/**
 * Plays clips on the nodes they name. source: a loaded model, or { clips }.
 *   play(name, { loop = true, fade = 0.25, speed = 1, from = 0 })   false when there is no such clip
 *   stop(fade = 0.25)        back to standing still
 *   update(dt)               once a frame
 *   seek(t)                  put the playing clip at a time (a scrubber, a test)
 *   names, current, time, duration, playing; speed (of everything); onFinish(name) when a clip that does not loop ends
 */
export function createAnimator(source) {
  const clips = source.clips || [], moved = new Set(), BIT = { position: 1, quaternion: 2, scale: 4 };
  for (const c of clips) {
    c.moves = new Map();                           // which parts of which nodes this clip moves
    for (const t of c.tracks) {
      t.node.quaternion ||= [0, 0, 0, 1];
      t.node.rest ||= { position: t.node.position.slice(), quaternion: Array.from(t.node.quaternion), scale: t.node.scale.slice() };
      moved.add(t.node); c.moves.set(t.node, (c.moves.get(t.node) || 0) | BIT[t.path]);
    }
  }
  let now = null, before = null, fade = 1, fadeFor = 0;
  const step = (action, dt) => {
    if (!action || action.done || !dt) return;
    const d = action.clip.duration;
    action.t += dt * action.speed;
    if (action.loop) { if (d > 0) action.t = ((action.t % d) + d) % d; }
    else if (action.t >= d) { action.t = d; action.done = true; if (action === now) anim.onFinish?.(action.clip.name); }
  };
  const apply = (action, weight) => {
    if (!action || weight <= 0) return;
    for (const track of action.clip.tracks) {
      const target = track.node[track.path];
      sample(track, action.t, tmp);
      if (weight >= 1) { for (let c = 0; c < track.size; c++) target[c] = tmp[c]; }
      else if (track.size === 4) quat.slerp(target, target, tmp, weight);
      else for (let c = 0; c < 3; c++) target[c] += (tmp[c] - target[c]) * weight;
    }
  };
  const anim = {
    clips, names: clips.map((c) => c.name), speed: 1, onFinish: null,
    get current() { return now ? now.clip.name : null; },
    get playing() { return !!now && !now.done; },
    /** true while one clip is still giving way to the next (or to standing still). */
    get fading() { return !!before; },
    get time() { return now ? now.t : 0; },
    get duration() { return now ? now.clip.duration : 0; },
    play(name, { loop = true, fade: over = 0.25, speed = 1, from = 0 } = {}) {
      const clip = typeof name === 'number' ? clips[name] : clips.find((c) => c.name === name);
      if (!clip) return false;
      if (now && now.clip === clip && !now.done) { now.loop = loop; now.speed = speed; return true; }
      before = now && over > 0 ? now : null; fadeFor = over; fade = before ? 0 : 1;
      now = { clip, t: from, loop, speed, done: false };
      return true;
    },
    stop(over = 0.25) { before = over > 0 ? now : null; now = null; fadeFor = over; fade = before ? 0 : 1; },
    seek(t) { if (now) { now.t = Math.max(0, Math.min(now.clip.duration, t)); now.done = false; } anim.update(0); },
    update(dt) {
      step(now, dt * anim.speed); step(before, dt * anim.speed);
      if (fade < 1) fade = fadeFor > 0 ? Math.min(1, fade + Math.abs(dt) / fadeFor) : 1;
      if (fade >= 1) before = null;
      // from standing still: the clip that is leaving, then the one that is coming in over it
      for (const n of moved) { const r = n.rest; for (let c = 0; c < 3; c++) { n.position[c] = r.position[c]; n.scale[c] = r.scale[c]; } for (let c = 0; c < 4; c++) n.quaternion[c] = r.quaternion[c]; }
      if (!before) { apply(now, 1); return; }
      const k = fade * fade * (3 - 2 * fade);
      apply(before, 1);
      for (const track of before.clip.tracks) {      // what only the old clip moved goes back to rest as it leaves
        if (now && (now.clip.moves.get(track.node) & BIT[track.path])) continue;
        const target = track.node[track.path], rest = track.node.rest[track.path];
        if (track.size === 4) quat.slerp(target, target, rest, k); else for (let c = 0; c < 3; c++) target[c] += (rest[c] - target[c]) * k;
      }
      apply(now, k);
    },
  };
  return anim;
}
