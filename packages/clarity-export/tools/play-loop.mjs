// @ozsarman/clarityjs/game-loop, standing in for a scene that is played without a browser (trace-play.mjs):
// frame(fn) is fn(dt, elapsed) every frame, dt held under 0.1 s as there, and the trace says when a frame comes
// (tick). Clarity.frame and Clarity.tick of clarity.gd are the same in Godot. The rest of the module is Clarity's own.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const real = await import(pathToFileURL(path.join(process.env.CLARITY_REPO || '/home/claude/clarity-dev', 'src/game-loop.js')).href);
export const { createGameLoop, useRaf, clock, _addRenderer, _resetClock } = real;
export const loop = { frames: [], elapsed: 0 };
export function frame(fn) {
  const sub = { fn, dead: false };
  loop.frames.push(sub);
  return () => { sub.dead = true; const i = loop.frames.indexOf(sub); if (i >= 0) loop.frames.splice(i, 1); };
}
export function tick(delta) {
  const dt = Math.min(Math.max(delta, 0), 0.1);
  loop.elapsed += dt;
  for (const sub of [...loop.frames]) if (!sub.dead) sub.fn(dt, loop.elapsed);
}
