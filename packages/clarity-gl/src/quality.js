// @clarity-js/gl — one dial for how much a page asks of the device.
//
//   const quality = createQuality()                    // 'low' | 'medium' | 'high'; starts at the top
//   <Scene quality={ quality } shadows effects={ makeLens }>
//
// Give it to <Scene> and resolution, shadows, the shadow map and the lens follow it together.
// Everything else that should follow reads it:
//
//   quality.use('steps')          a value that follows the level: hand it to a prop or a shader uniform
//   quality.get('steps')          the value now (read in a render or an effect, it is followed)
//   quality.level                 the signal itself: 'high'.   quality.set('low'), lower(), raise()
//
// Each level is a row of settings; the rows below are the start, and yours are laid over them:
//
//   createQuality({ levels: { low: { fish: 40 }, high: { fish: 400, steps: 1.5 } }, start: 'medium' })
//
// While `auto` is on it steps down a level when pictures come slower than `fps`. It never climbs
// back by itself: a display in step with the screen cannot say how much room is left.

import { signal, computed } from '@ozsarman/clarityjs/runtime';

/** scale: of the screen's own pixels · shadows · shadowMapSize: the most · effects: the lens · steps: a factor for loops in shaders */
const LEVELS = {
  low: { scale: 0.6, shadows: false, shadowMapSize: 512, effects: false, steps: 0.5 },
  medium: { scale: 0.8, shadows: true, shadowMapSize: 1024, effects: true, steps: 0.75 },
  high: { scale: 1, shadows: true, shadowMapSize: 2048, effects: true, steps: 1 },
};

export function createQuality({ levels = {}, start, fps = 45, settle = 1.5, auto = true } = {}) {
  const rows = {};
  for (const k of [...Object.keys(LEVELS), ...Object.keys(levels)]) rows[k] = { ...LEVELS[k], ...levels[k] };
  const names = Object.keys(rows), level = signal(names.includes(start) ? start : names[names.length - 1]);
  let last = 0, ema = 1 / 60, wait = settle * 1.5, slow = 0;
  const move = (by) => { const i = names.indexOf(level.peek()) + by; if (i < 0 || i >= names.length) return false; level.set(names[i]); return true; };
  const quality = {
    level, names, auto,
    get: (key) => rows[level.get()][key],
    use: (key) => computed(() => rows[level.get()][key]),
    set(name) { if (!rows[name]) throw new Error(`[clarity-gl] no quality level "${name}": there are ${names.join(', ')}`); level.set(name); return quality; },
    lower: () => move(-1),
    raise: () => move(1),
    /** Call once for every picture drawn (<Scene quality> does). `seconds`: how long the last one took; left out, it is timed. → true when it stepped down. */
    tick(seconds) {
      const now = performance.now(), dt = seconds ?? (last ? (now - last) / 1000 : 0);
      last = now;
      if (!quality.auto || !(dt > 0) || dt > 0.25) return false;        // a paused tab is not a slow device
      ema += (dt - ema) * 0.06;
      if (wait > 0) { wait -= dt; return false; }
      slow = ema > 1 / fps ? slow + dt : 0;
      if (slow < 0.6 || !move(-1)) return false;
      slow = 0; wait = settle; ema = 1 / 60;
      return true;
    },
  };
  return quality;
}
