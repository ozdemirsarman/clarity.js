// zoa/bot.js — the "agent": it keeps the tank only through the component's AI contract
// (aiDiscover → read / act), exactly as an agent outside the page would. It reads the report of
// the tank and does what ./sim.js advises from that report alone: feed, or change the light.

import { aiDiscover } from '../clarity-runtime.js';
import { advise } from './sim.js';

export function createKeeper(component) {
  let last = '';
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    /** One decision. Returns a log line when what it is doing changed, else null. */
    decide() {
      const c = contract();
      if (!c || c.read('status') !== 'awake') return null;
      const a = advise(c.read('tank'));
      if (!a) return null;
      c.act(a.act, ...a.args);
      const line = `read("tank") → ${a.why} → act("${a.act}", ${a.args.map((v) => JSON.stringify(v)).join(', ')})`, key = a.act + a.why.replace(/[\d.]+/g, '#');
      if (key === last) return null;
      last = key;
      return line;
    },
  };
}
