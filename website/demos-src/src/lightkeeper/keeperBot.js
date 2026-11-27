// lightkeeper/keeperBot.js — the "AI keeper": a small agent that keeps the light only through the
// component's AI contract (aiDiscover → read / act), exactly like an outside agent would.
// It can read the boats (where they are, who is in danger and from which rock) and it can
// do one thing: aim.

import { aiDiscover } from '../clarity-runtime.js';

export function createKeeperBot(component) {
  let last = '';
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    /** One decision. Returns a log line when the reason changed, else null. */
    decide(now) {
      const c = contract();
      if (!c || c.read('status') !== 'playing') return null;
      const boats = c.read('boats');
      let x, z, why;
      const urgent = boats.filter((b) => b.danger !== null).sort((a, b) => a.danger - b.danger)[0];
      if (urgent) {
        x = urgent.rock.x * 0.7 + urgent.x * 0.3; z = urgent.rock.z * 0.7 + urgent.z * 0.3;
        why = `${urgent.name}: rock in ${urgent.danger.toFixed(0)} s`;
      } else if (boats.length) {
        const far = boats.reduce((a, b) => (b.z < a.z ? b : a));
        x = far.x + Math.sin(far.heading) * 12; z = far.z + Math.cos(far.heading) * 12;
        why = `ahead of ${far.name}`;
      } else {
        x = Math.sin(now * 0.5) * 22; z = -62 + Math.sin(now * 0.31) * 18;
        why = 'sweeping';
      }
      c.act('aim', Math.round(x * 10) / 10, Math.round(z * 10) / 10);
      if (why === last) return null;
      last = why;
      return `read("boats") → ${why} → act("aim")`;
    },
  };
}
