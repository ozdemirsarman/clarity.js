// The lab's rules as a simulation of their own, for a simulation tape: a glass that is pushed
// and slides, with no page and no clock.
import { createSim } from '@ozsarman/clarityjs/sim';

export const createSlide = ({ seed = 1 } = {}) => createSim({
  seed,
  setup: () => ({ x: 0, v: 0 }),
  step(s, dt) { s.x = Math.max(-2.2, Math.min(2.2, s.x + s.v * dt)); s.v *= Math.pow(0.2, dt); },
  actions: { push(s, _, v) { s.v += v; } },
  report: (s) => ({ x: Math.round(s.x * 1e4) / 1e4, v: Math.round(s.v * 1e4) / 1e4 }),
});
