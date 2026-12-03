// @clarity-js/agent — money is asked about before it is spent. Every paid generation is estimated first, checked
// against the limits (per day, per month, per connector), and written to a ledger after it is made. A limit that
// would be passed stops the agent; it says how much and asks.

import fs from 'node:fs';
import path from 'node:path';
import { configDir } from './keys.js';

const day = (t) => new Date(t).toISOString().slice(0, 10), month = (t) => new Date(t).toISOString().slice(0, 7);
export const usd = (v) => `$${(Math.round((v ?? 0) * 100) / 100).toFixed(2)}`;

/** limits: { daily, monthly, perConnector: { tripo: 5 } } in US dollars; the defaults are small on purpose. */
export function ledger({ env = process.env, file = path.join(configDir(env), 'ledger.json'), limits = {}, now = () => Date.now() } = {}) {
  const lim = { daily: 5, monthly: 50, perConnector: {}, ...limits };
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } };
  const spent = (pick) => read().filter(pick).reduce((s, e) => s + (e.usd ?? 0), 0);
  return {
    limits: lim,
    today() { const d = day(now()); return spent((e) => day(e.at) === d); },
    thisMonth() { const m = month(now()); return spent((e) => month(e.at) === m); },
    byConnector(id) { const m = month(now()); return spent((e) => e.connector === id && month(e.at) === m); },
    /** Would this spend pass a limit? → null, or the limit it passes in words. */
    check(connector, amount) {
      if (!(amount > 0)) return null;
      if (this.today() + amount > lim.daily) return `today's limit of ${usd(lim.daily)} (spent ${usd(this.today())})`;
      if (this.thisMonth() + amount > lim.monthly) return `this month's limit of ${usd(lim.monthly)} (spent ${usd(this.thisMonth())})`;
      const per = lim.perConnector?.[connector];
      if (per != null && this.byConnector(connector) + amount > per) return `the ${usd(per)} monthly limit for ${connector} (spent ${usd(this.byConnector(connector))})`;
      return null;
    },
    record(entry) { const all = read(); all.push({ at: now(), ...entry }); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(all.slice(-5000), null, 2)); return all.at(-1); },
    entries() { return read(); },
  };
}
