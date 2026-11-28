// teastorm/brewBot.js — the "agent": it brews only through the component's AI contract
// (aiDiscover → read / act), exactly like an agent outside the page would. It can read the
// weather, the almanac and a report of the glass, and it can do three things: change the weather,
// stir, and tap.

import { aiDiscover } from '../clarity-runtime.js';
import { WEATHERS, ALMANAC } from './sim.js';

export function createBrewBot(component) {
  let last = '', tapped = 0;
  const contract = () => aiDiscover().find((c) => c.component === component) ?? null;
  return {
    /** One decision. Returns a log line when what it is doing changed, else null. */
    decide(now) {
      const c = contract();
      if (!c || c.read('status') !== 'brewing') return null;
      const seen = c.read('seen'), weather = c.read('weather'), glass = c.read('glass');
      let line;
      const next = WEATHERS.find((w) => ALMANAC[w].some((p) => !seen.includes(p)));
      if (!next) line = 'read("seen") → 8 of 8 → nothing left to do';
      else if (weather !== next) { c.act('setWeather', next); line = `read("seen") → ${seen.length} of 8 → act("setWeather", "${next}")`; }
      else if (!seen.includes(ALMANAC[next][0])) line = `read("glass") → waiting for ${ALMANAC[next][0]} (temperature ${glass.temperature})`;
      else {
        c.act('stir', 1, 1);
        if (next === 'frost' && now - tapped > 1.2) { tapped = now; c.act('tap', 0.05, 0.02); }
        line = `read("glass") → spin ${Math.round(Math.abs(glass.spin) + Math.abs(next === 'frost' ? glass.gust : 0))} → act("stir", 1) for ${ALMANAC[next][1]}`;
      }
      const key = line.replace(/\d+(\.\d+)?/g, '#');
      if (key === last) return null;
      last = key;
      return line;
    },
  };
}
