// lagoon/bot.js — the "agent": it tends the lagoon only through the component's AI contract
// (aiDiscover → read / act), exactly like an agent outside the page would. It can read the status,
// who has come and a report of the lagoon, and it can do two things: feed the water, and slap it.

import { aiDiscover } from '../clarity-runtime.js';
import { advise } from './sim.js';

export function createTender(component) {
  let last = '';
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    /** One decision. Returns a log line when what it is doing changed, else null. */
    decide(now) {
      const c = contract();
      if (!c || c.read('status') !== 'awake') return null;
      const view = c.read('lagoon'), came = c.read('visitors');
      const a = advise(view, now);
      if (!a) return null;
      c.act(a.act, a.x, a.z);
      const line = `read("lagoon") → ${a.why} → act("${a.act}", ${a.x.toFixed(1)}, ${a.z.toFixed(1)})`, key = came.length + a.act + a.why.replace(/[\d.]+/g, '#');
      if (key === last) return null;
      last = key;
      return line;
    },
  };
}
