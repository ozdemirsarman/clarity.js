// dustup/driverBot.js — the "AI driver": a small agent that drives only through the component's
// AI contract (aiDiscover → read / act), exactly like an outside agent would. It can read the
// car, the pack, the rocks and the wind, and it can do one thing: steer.

import { aiDiscover } from '../clarity-runtime.js';
import { planDrive } from './sim.js';

export function createDriverBot(component) {
  let last = '';
  const mem = {};
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    /** One decision. Returns a log line when the reason changed, else null. */
    decide(now) {
      const c = contract();
      if (!c || c.read('status') !== 'playing') return null;
      const plan = planDrive({ car: c.read('car'), pack: c.read('pack'), rocks: c.read('rocks') }, mem, now);
      c.act('steer', Math.round(plan.x * 10) / 10, Math.round(plan.z * 10) / 10);
      if (plan.why === last) return null;
      last = plan.why;
      return `read("car", "pack", "rocks") → ${plan.why} → act("steer")`;
    },
  };
}
