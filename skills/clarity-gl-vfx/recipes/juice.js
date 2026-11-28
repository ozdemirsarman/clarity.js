// juice.js — the timing around an effect: the shake, the flash, the held breath, the settling.
// Plain numbers, no drawing. An effect that looks right but feels flat is usually missing these.
//
//   const shake = createShake(), flash = createPulse({ decay: 0.25 }), stop = createHitStop()
//   on impact:   shake.add(0.6); flash.fire(1); stop.hold(0.07)
//   every frame: const k = stop.update(dt)          // 1, or nearly 0 while the world holds its breath
//                sim.step(dt * k)
//                flash.update(dt); lens.look.flash = [flash.value, flash.value, flash.value]
//                shake.update(dt); shake.apply(camera, eye, target)

/** Move `a` towards `b` so that the gap closes by the same share every second, whatever the frame rate. */
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

/**
 * A spring that settles without wobbling for ever: state = { x, v }. stiffness 60 … 400 (how fast),
 * damping 0 … 1 (1: no overshoot at all, 0.4: a couple of bounces). Returns state.x.
 */
export function spring(state, target, stiffness, damping, dt) {
  const c = 2 * Math.sqrt(stiffness) * damping, steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
  for (let i = 0; i < steps; i++) { state.v += ((target - state.x) * stiffness - state.v * c) * h; state.x += state.v * h; }
  return state.x;
}

/**
 * A value that jumps up and falls back: a flash of light, a hit marker, a glow.
 * attack: seconds to rise (0: at once); decay: seconds for it to fall to about a third.
 */
export function createPulse({ attack = 0, decay = 0.3 } = {}) {
  let goal = 0;
  const p = {
    value: 0,
    fire(strength = 1) { goal = Math.max(goal, strength); if (!attack) p.value = Math.max(p.value, strength); },
    update(dt) {
      if (attack && p.value < goal) { p.value = Math.min(goal, p.value + (goal / attack) * dt); if (p.value >= goal) goal = 0; }
      else { goal = 0; p.value *= Math.exp(-dt / decay); if (p.value < 1e-4) p.value = 0; }
      return p.value;
    },
  };
  return p;
}

/**
 * Screen shake by "trauma": add() some on every hit (0.2 a knock, 0.6 a blast, never past 1);
 * it wears off by itself, and the shake is its square, so small knocks stay small and big ones
 * are felt. update(dt), then apply(camera, eye, target) in place of camera.place(eye, target).
 * amount: the most it moves the eye, in world units; frequency: how fast it rattles.
 */
export function createShake({ amount = 0.12, frequency = 26, recover = 1.6, seed = 1 } = {}) {
  let trauma = 0, t = seed * 10;
  const off = [0, 0, 0];
  const wobble = (k) => Math.sin(t * frequency * (1 + k * 0.37) + k * 12.9) * 0.6 + Math.sin(t * frequency * (2.13 + k * 0.21) + k * 4.7) * 0.4;
  return {
    get trauma() { return trauma; },
    /** Where the eye has moved to, [x, y, z]: add it to your own camera if you do not use apply(). */
    offset: off,
    add(amountOfTrauma) { trauma = Math.min(1, trauma + amountOfTrauma); },
    update(dt) {
      t += dt; trauma = Math.max(0, trauma - recover * dt);
      const s = trauma * trauma * amount;
      off[0] = wobble(0) * s; off[1] = wobble(1) * s; off[2] = wobble(2) * s * 0.5;
      return off;
    },
    /** Stand at eye (shaken) and look at target (shaken less, so the picture turns as well as slides). */
    apply(camera, eye, target) {
      camera.place([eye[0] + off[0], eye[1] + off[1], eye[2] + off[2]], [target[0] + off[0] * 0.3, target[1] + off[1] * 0.3, target[2] + off[2] * 0.3]);
    },
  };
}

/**
 * Hit-stop: the world freezes for a few frames on a heavy hit, which is what makes it feel heavy.
 * hold(seconds) on impact; multiply the time you give your simulation by update(dt) every frame.
 * (Effects that should keep moving through the pause, like the flash, take the plain dt.)
 */
export function createHitStop({ slow = 0.04 } = {}) {
  let left = 0;
  return {
    get active() { return left > 0; },
    hold(seconds) { left = Math.max(left, seconds); },
    update(dt) { if (left <= 0) return 1; left -= dt; return slow; },
  };
}
