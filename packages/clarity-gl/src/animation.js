// @clarity-js/gl — animation: clips of keyframes that move Nodes, played, looped and faded into
// one another. A clip is { name, duration, tracks: [{ node, path, times, values, mode, size }] }
// with path 'position' | 'quaternion' | 'scale'; loadGLTF() makes them, and so can you.
//
//   const anim = createAnimator(model)             // or createAnimator({ clips })
//   anim.play('Walk')                              // fades from whatever was playing
//   anim.play('Jump', { loop: false, fade: 0.1 }); anim.onFinish = (name) => anim.play('Idle')
//   anim.mix({ Walk: 0.3, Run: 0.7 }, { sync: true })   // several at once, by weight, kept in step
//   frame((dt) => anim.update(dt))
//
// createStateMachine(anim, { states, moves }) decides which of them play from a few numbers.

import { quat } from './math.js';

const a4 = [0, 0, 0, 0], b4 = [0, 0, 0, 0];
let tmp = [0, 0, 0, 0];                          // as long as the longest track (a face may have fifty weights)

/** A track's value at time t → out. Keys are held (STEP), joined by straight lines (LINEAR; rotations take the short way round) or by a curve (CUBICSPLINE). */
export function sample(track, t, out) {
  const { times, values, size, mode } = track, n = times.length, cubic = mode === 'CUBICSPLINE', per = cubic ? size * 3 : size, at = cubic ? size : 0, turn = size === 4 && track.path !== 'weights';      // four numbers are a rotation, unless they are four weights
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
    if (turn) { const l = Math.hypot(out[0], out[1], out[2], out[3]) || 1; out[0] /= l; out[1] /= l; out[2] /= l; out[3] /= l; }
    return out;
  }
  if (turn) { for (let c = 0; c < 4; c++) { a4[c] = values[i + c]; b4[c] = values[j + c]; } return quat.slerp(out, a4, b4, k); }
  for (let c = 0; c < size; c++) out[c] = values[i + c] + (values[j + c] - values[i + c]) * k;
  return out;
}

/**
 * Plays clips on the nodes they name. source: a loaded model, or { clips }.
 *   play(name, { loop = true, fade = 0.25, speed = 1, from = 0 })   false when there is no such clip
 *   mix({ Walk: 0.3, Run: 0.7 }, { fade, sync, loop, speed })       several clips at once, by weight
 *   stop(fade = 0.25)        back to standing still
 *   update(dt)               once a frame
 *   seek(t)                  put the playing clip at a time (a scrubber, a test)
 *   names, current, time, duration, playing, weights; speed (of everything); onFinish(name) when a clip that does not loop ends
 *
 * Any number of clips can be playing, each with a weight; what the weights leave of 1 is the model
 * standing still. play() is the common case: the named clip's weight goes to 1 and every other to 0,
 * over `fade` seconds. mix() names the weights itself. With `sync` the clips of a mix keep step: each
 * runs at the speed that makes them all come round together (a walk and a run that share their
 * footfalls), so a blend between them does not stumble. mix() without `fade` moves the weights to
 * where you say without starting over: call it every frame with weights that follow a speed.
 */
export function createAnimator(source) {
  const clips = source.clips || [], moved = new Map(), BIT = { position: 1, quaternion: 2, scale: 4, weights: 8 }, AT = { position: 0, quaternion: 1, scale: 2, weights: 3 };
  for (const c of clips) {
    c.moves = new Map();                           // which parts of which nodes this clip moves
    for (const t of c.tracks) {
      t.node.quaternion ||= [0, 0, 0, 1];
      t.node.rest ||= { position: t.node.position.slice(), quaternion: Array.from(t.node.quaternion), scale: t.node.scale.slice() };
      if (!moved.has(t.node)) moved.set(t.node, [0, 0, 0, 0]);   // how much weight each part of the node has been given this frame
      if (t.path === 'weights') { t.node.rest.weights ||= Float32Array.from(t.node.weights); if (tmp.length < t.size) tmp = new Array(t.size).fill(0); }
      c.moves.set(t.node, (c.moves.get(t.node) || 0) | BIT[t.path]);
    }
  }
  // an action is one clip playing: where it is, and its weight on the way from `from` to `to`
  let actions = [], main = null, p = 1, over = 0;
  const find = (name) => (typeof name === 'number' ? clips[name] : clips.find((c) => c.name === name));
  const weigh = () => { const k = p * p * (3 - 2 * p); for (const a of actions) a.w = a.from + (a.to - a.from) * k; };
  // a change of weights takes `fade` seconds; from standing still there is nothing to fade from, and it is at once
  const begin = (fade) => { over = fade > 0 && actions.some((a) => a.from > 0) ? fade : 0; p = over > 0 ? 0 : 1; };
  const step = (a, dt, beat) => {
    if (a.done || !dt) return;
    const d = a.clip.duration;
    a.t += dt * a.speed * (a.sync && beat > 0 ? d / beat : 1);
    if (a.loop) { if (d > 0) a.t = ((a.t % d) + d) % d; }
    else if (a.t >= d) { a.t = d; a.done = true; if (a === main) anim.onFinish?.(a.clip.name); }
  };
  const anim = {
    clips, names: clips.map((c) => c.name), speed: 1, onFinish: null,
    get current() { return main ? main.clip.name : null; },
    get playing() { return !!main && !main.done; },
    /** true while the weights are still on their way (one clip giving way to the next, or to standing still). */
    get fading() { return p < 1; },
    get time() { return main ? main.t : 0; },
    get duration() { return main ? main.clip.duration : 0; },
    /** How much of each playing clip is in the pose now: { Walk: 0.3, Run: 0.7 }. */
    get weights() { const out = {}; for (const a of actions) if (a.w > 0) out[a.clip.name] = (out[a.clip.name] || 0) + a.w; return out; },
    play(name, { loop = true, fade = 0.25, speed = 1, from = 0 } = {}) {
      const clip = find(name);
      if (!clip) return false;
      if (main && main.clip === clip && !main.done && main.to === 1 && actions.every((a) => a === main || a.to === 0)) { main.loop = loop; main.speed = speed; return true; }
      for (const a of actions) { a.from = a.w; a.to = 0; }
      actions.push(main = { clip, t: from, loop, speed, done: false, sync: false, from: 0, to: 1, w: 0 });
      begin(fade);
      return true;
    },
    mix(weights, { fade, sync = false, loop = true, speed = 1 } = {}) {
      const wanted = new Map();
      for (const [name, w] of Object.entries(weights || {})) { const clip = find(name); if (clip && w > 0) wanted.set(clip, w); }
      if (!wanted.size) return false;
      const restart = fade !== undefined || p >= 1, lead = actions.find((a) => a.sync && !a.done && a.w > 0 && a.clip.duration > 0), phase = lead ? lead.t / lead.clip.duration : 0;
      for (const a of actions) {
        if (wanted.has(a.clip) && !a.done) { a.to = wanted.get(a.clip); a.sync = sync; a.loop = loop; a.speed = speed; wanted.delete(a.clip); } else a.to = 0;
      }
      for (const [clip, w] of wanted) actions.push({ clip, t: sync ? phase * clip.duration : 0, loop, speed, done: false, sync, from: 0, to: w, w: 0 });
      if (restart) { for (const a of actions) a.from = a.w; begin(fade ?? 0); }
      else {                                         // on the way already: each weight goes on from where it is, to the new end, in the time that was left
        const k = p * p * (3 - 2 * p);
        for (const a of actions) a.from = (a.w - a.to * k) / (1 - k);
      }
      main = actions.reduce((best, a) => (a.to > (best ? best.to : 0) ? a : best), null);
      return true;
    },
    stop(fade = 0.25) { for (const a of actions) { a.from = a.w; a.to = 0; } main = null; begin(fade); },
    seek(t) { if (main) { main.t = Math.max(0, Math.min(main.clip.duration, t)); main.done = false; } anim.update(0); },
    update(dt) {
      weigh();
      // clips that keep step come round together: in the time the mix of them takes
      let beat = 0, sum = 0;
      for (const a of actions) if (a.sync && a.w > 0) { beat += a.w * a.clip.duration; sum += a.w; }
      beat = sum > 0 ? beat / sum : 0;
      for (const a of [...actions]) step(a, dt * anim.speed, beat);
      if (p < 1) p = over > 0 ? Math.min(1, p + Math.abs(dt) / over) : 1;
      weigh();
      if (p >= 1) actions = actions.filter((a) => a.to > 0);
      let total = 0;
      for (const a of actions) total += a.w;
      const scale = total > 1 ? 1 / total : 1;
      // from standing still: every clip in turn takes its share of the pose, and what is left over stays at rest
      for (const [n, given] of moved) { const r = n.rest; for (let c = 0; c < 3; c++) { n.position[c] = r.position[c]; n.scale[c] = r.scale[c]; } for (let c = 0; c < 4; c++) n.quaternion[c] = r.quaternion[c]; if (r.weights) n.weights.set(r.weights); given[0] = given[1] = given[2] = given[3] = 0; }
      for (const a of actions) {
        const w = a.w * scale;
        if (w <= 0) continue;
        for (const track of a.clip.tracks) {
          const target = track.node[track.path], given = moved.get(track.node), i = AT[track.path], k = w / (given[i] + w);
          sample(track, a.t, tmp);
          if (k >= 1) { for (let c = 0; c < track.size; c++) target[c] = tmp[c]; }
          else if (track.path === 'quaternion') quat.slerp(target, target, tmp, k);
          else for (let c = 0; c < track.size; c++) target[c] += (tmp[c] - target[c]) * k;
          given[i] += w;
        }
      }
      for (const [n, given] of moved) {
        const r = n.rest;
        if (given[0] > 0 && given[0] < 0.999999) for (let c = 0; c < 3; c++) n.position[c] += (r.position[c] - n.position[c]) * (1 - given[0]);
        if (given[1] > 0 && given[1] < 0.999999) quat.slerp(n.quaternion, n.quaternion, r.quaternion, 1 - given[1]);
        if (given[2] > 0 && given[2] < 0.999999) for (let c = 0; c < 3; c++) n.scale[c] += (r.scale[c] - n.scale[c]) * (1 - given[2]);
        if (r.weights) { if (given[3] > 0 && given[3] < 0.999999) for (let c = 0; c < r.weights.length; c++) n.weights[c] += (r.weights[c] - n.weights[c]) * (1 - given[3]); if (n.blend) n.blend(); }      // a face follows its weights
      }
    },
  };
  return anim;
}

/**
 * A small state machine over an animator: which clips play is decided by where the character is in
 * a graph of states, and the moves between them by conditions on a few numbers you keep up to date.
 *
 *   const gait = createStateMachine(animator, {
 *     start: 'idle',
 *     states: {
 *       idle: 'Idle',                                                          // a clip, looping
 *       move: { mix: (p) => ({ Walk: 1 - p.speed, Run: p.speed }) },           // several, by weight, kept in step
 *       jump: { clip: 'Jump', loop: false, then: 'move', fade: 0.1 },          // once, then on to another state
 *     },
 *     moves: [                                                                 // the first that holds is taken
 *       { from: 'idle', to: 'move', when: (p) => p.speed > 0.05 },
 *       { from: 'move', to: 'idle', when: (p) => p.speed <= 0.05 },
 *       { from: ['idle', 'move'], to: 'jump', when: (p) => p.jump },
 *     ],
 *     params: { speed: 0, jump: false },
 *   })
 *   frame((dt) => { gait.params.speed = how fast; gait.update(dt) })           // update() moves the animator too
 *
 * A state: a clip's name, or { clip, loop, speed, fade, then } or { mix, sync, speed, fade }; `mix` is
 * an object of weights or a function of the params that gives one, asked every frame. A move:
 * { from (a name, a list of names, or none for any), to, when(params, machine), fade }.
 * state, time (seconds in this state), params, set(values), go(name, fade), onChange(to, from).
 */
export function createStateMachine(animator, { start, states = {}, moves = [], params = {} } = {}) {
  const defs = {};
  for (const [name, s] of Object.entries(states)) defs[name] = typeof s === 'string' ? { clip: s } : s;
  const first = start ?? Object.keys(defs)[0];
  let state = null, since = 0;
  const weights = (d) => (typeof d.mix === 'function' ? d.mix(machine.params, machine) : d.mix);
  const leaves = (m, s) => m.from === undefined || m.from === '*' || m.from === s || (Array.isArray(m.from) && m.from.includes(s));
  const enter = (name, fade) => {
    const d = defs[name];
    if (!d) return false;
    const was = state, over = fade ?? d.fade ?? 0.25;
    state = name; since = 0;
    if (d.mix) animator.mix(weights(d), { fade: over, sync: d.sync !== false, speed: d.speed ?? 1 });
    else if (d.clip != null) animator.play(d.clip, { loop: d.loop !== false, fade: over, speed: d.speed ?? 1 });
    else animator.stop(over);
    if (was !== name) machine.onChange?.(name, was);
    return true;
  };
  const machine = {
    params, onChange: null, animator,
    get state() { return state; },
    /** Seconds since this state was entered. */
    get time() { return since; },
    set(values) { Object.assign(machine.params, values); return machine; },
    /** Go to a state now, whatever the moves say. */
    go(name, fade) { return enter(name, fade); },
    update(dt) {
      if (state === null) enter(first, 0);
      for (let hops = 0; hops < 4; hops++) {         // a move may lead straight to another; four is enough, and a circle ends
        const d = defs[state];
        if (!d) break;
        const m = moves.find((x) => x.to !== state && leaves(x, state) && x.when && x.when(machine.params, machine));
        if (m) { enter(m.to, m.fade); continue; }
        if (d.then && d.clip != null && d.loop === false && since > 0 && !animator.playing) { enter(d.then, d.fadeOut); continue; }
        if (d.mix) animator.mix(weights(d), { sync: d.sync !== false, speed: d.speed ?? 1 });   // the weights follow the params, without starting over
        break;
      }
      since += dt;
      animator.update(dt);
    },
  };
  return machine;
}
