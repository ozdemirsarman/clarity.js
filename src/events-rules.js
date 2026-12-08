/**
 * Clarity.js: rules for the event line (1.20).
 *
 * The gate checks the shape of what arrives. Rules decide what to do about who sends it and how: a visitor who
 * adds forty items a minute, an address that sends broken envelopes by the dozen, an admin event at an hour when
 * nobody works. A rule is data, not code — it matches what the line already knows (the event, its outcome, its
 * code, who, from where, a field the definition keeps, how many in how long) and chooses one of six actions:
 *
 *   allow    stop here: the rules after it are not asked (an exception, written first)
 *   reject   refuse the event before its handler runs, with a short code
 *   slow     make whoever sent it wait before each of their events is handled, for a while
 *   block    refuse everything from whoever sent it, at the door, for a while
 *   flag     mark the line of the log, nothing else
 *   notify   tell whoever listens (onNotice; in 1.21 a syslog, a firewall)
 *
 *   line.rules.set([
 *     { id: 'many-adds', when: { event: 'cart/add', count: { over: 20, per: '1m', by: 'user' } }, then: 'slow', for: '5m' },
 *     { id: 'broken-burst', when: { code: 'bad_data', count: { over: 10, per: '1m', by: 'ip' } }, then: 'block', for: '15m' },
 *     { id: 'big-order', when: { event: 'cart/add', field: { quantity: { over: 10 } } }, then: 'flag' },
 *   ], { mode: 'watch' });        // first only watch: the log says what each rule would have done
 *
 * Rules are changed while the app runs: set() checks the whole list and replaces it at once, or throws and keeps
 * the old one. A rule that looks at an outcome or a code is asked after the event (it can block, flag or notify);
 * one that does not is asked before the handler (it can also reject, slow or allow).
 *
 * Author: Özdemir Şarman
 */

import { duration } from './events.js';

export const ACTIONS = Object.freeze(['allow', 'reject', 'slow', 'block', 'flag', 'notify']);
const ID = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const CODE = /^[a-z0-9_]{1,40}$/;
const BY = ['user', 'ip', 'connection', 'all'];
const WHEN_KEYS = new Set(['event', 'kind', 'outcome', 'code', 'user', 'role', 'ip', 'transport', 'field', 'count']);
const RULE_KEYS = new Set(['id', 'when', 'then', 'for', 'by', 'delay', 'code', 'mode', 'note']);
const TEST_KEYS = new Set(['over', 'under', 'is', 'in']);

const list = (v) => (Array.isArray(v) ? v : [v]);
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);

/**
 * Check a list of rules and make them ready to ask. Every problem is named; none is let through.
 * @param {object[]} rules
 * @returns {object[]}
 */
export function compileRules(rules) {
  if (!Array.isArray(rules)) throw new TypeError('[rules] a list of rules');
  const problems = [];
  const ids = new Set();
  const out = rules.map((r, i) => {
    const at = `rule ${i + 1}${r && typeof r.id === 'string' ? ` (${r.id})` : ''}`;
    const bad = (why) => { problems.push(`${at}: ${why}`); };
    if (!plain(r)) { bad('not an object'); return null; }
    for (const k of Object.keys(r)) if (!RULE_KEYS.has(k)) bad(`no such field: ${k}`);
    if (typeof r.id !== 'string' || !ID.test(r.id)) bad('id is letters, digits, - and _ (40 at most)');
    else if (ids.has(r.id)) bad('two rules have this id'); else ids.add(r.id);
    if (!ACTIONS.includes(r.then)) bad(`then is one of ${ACTIONS.join(', ')}`);
    const w = r.when ?? {};
    if (!plain(w)) { bad('when is an object'); return null; }
    for (const k of Object.keys(w)) if (!WHEN_KEYS.has(k)) bad(`when has no field ${k}`);
    if (w.event !== undefined && !list(w.event).every((e) => typeof e === 'string' && /^[a-z0-9][a-z0-9._/-]*(\/\*)?$|^\*$/i.test(e))) bad('when.event is an event\'s name, a prefix like "admin/*", or a list of them');
    if (w.outcome !== undefined && !['accepted', 'rejected'].includes(w.outcome)) bad("when.outcome is 'accepted' or 'rejected'");
    if (w.code !== undefined && !list(w.code).every((c) => typeof c === 'string' && CODE.test(c))) bad('when.code is a short code or a list of them');
    if (w.role !== undefined && !list(w.role).every((x) => typeof x === 'string' && x)) bad('when.role is a role or a list of roles');
    if (w.ip !== undefined && !list(w.ip).every((x) => typeof x === 'string' && x.length <= 45)) bad('when.ip is an address, a start of one ending in . or :, or a list of them');
    if (w.transport !== undefined && !list(w.transport).every((x) => ['post', 'ws', 'tool'].includes(x))) bad("when.transport is 'post', 'ws' or 'tool'");
    if (w.kind !== undefined && !list(w.kind).every((x) => ['event', 'action', 'agent'].includes(x))) bad("when.kind is 'event', 'action' or 'agent'");
    if (w.field !== undefined) {
      if (!plain(w.field) || !Object.keys(w.field).length) bad('when.field names fields and a test for each, e.g. { quantity: { over: 10 } }');
      else for (const [f, test] of Object.entries(w.field)) {
        if (!plain(test) || !Object.keys(test).length || !Object.keys(test).every((k) => TEST_KEYS.has(k))) { bad(`when.field.${f} is { over, under, is, in }`); continue; }
        if ('over' in test && typeof test.over !== 'number') bad(`when.field.${f}.over is a number`);
        if ('under' in test && typeof test.under !== 'number') bad(`when.field.${f}.under is a number`);
        if ('in' in test && !Array.isArray(test.in)) bad(`when.field.${f}.in is a list`);
      }
    }
    let count = null;
    if (w.count !== undefined) {
      const c = w.count;
      if (!plain(c) || !Number.isInteger(c.over) || c.over < 0) bad('when.count is { over: a whole number, per: a length of time, by }');
      else {
        try { count = { over: c.over, per: duration(c.per ?? '1m'), by: c.by ?? 'ip' }; } catch { bad('when.count.per is a length of time (\'30s\', \'1m\')'); }
        if (!BY.includes(c.by ?? 'ip')) bad(`when.count.by is ${BY.join(', ')}`);
      }
    }
    const after = w.outcome !== undefined || w.code !== undefined;
    if (after && ['reject', 'slow', 'allow'].includes(r.then)) bad(`${r.then} is decided before the handler runs, so it cannot look at an outcome or a code (block, flag and notify can)`);
    let span = null, delay = null;
    try { span = r.for === undefined ? (r.then === 'block' ? 600_000 : 60_000) : duration(r.for); } catch { bad("for is a length of time ('15m')"); }
    try { delay = r.delay === undefined ? 1000 : duration(r.delay); } catch { bad("delay is a length of time ('2s')"); }
    if (delay > 10_000) bad('delay is 10s at most');
    const by = r.by ?? (count?.by && count.by !== 'all' ? count.by : 'ip');
    if (!['user', 'ip', 'connection'].includes(by)) bad("by is 'user', 'ip' or 'connection'");
    if (r.code !== undefined && (typeof r.code !== 'string' || !CODE.test(r.code))) bad('code is a short code (letters, digits, _)');
    if (r.mode !== undefined && !['watch', 'enforce'].includes(r.mode)) bad("mode is 'watch' or 'enforce'");
    if (r.note !== undefined && (typeof r.note !== 'string' || r.note.length > 200)) bad('note is a text of 200 at most');
    return Object.freeze({
      id: r.id, then: r.then, stage: after ? 'after' : 'before', when: Object.freeze({ ...w }), count, span, delay, by,
      code: r.code ?? (r.then === 'reject' ? 'rejected' : null), mode: r.mode ?? null, note: r.note ?? null,
    });
  });
  if (problems.length) throw new TypeError('[rules] ' + problems.join('; '));
  return Object.freeze(out);
}

function eventMatches(pattern, name) {
  if (name == null) return false;
  return list(pattern).some((p) => p === '*' || p === name || (p.endsWith('/*') && name.startsWith(p.slice(0, -1))));
}
function ipMatches(pattern, ip) {
  if (!ip) return false;
  return list(pattern).some((p) => p === ip || ((p.endsWith('.') || p.endsWith(':')) && ip.replace(/^::ffff:/, '').startsWith(p)));
}
function fieldMatches(tests, data) {
  if (!data) return false;
  return Object.entries(tests).every(([f, t]) => {
    if (!Object.prototype.hasOwnProperty.call(data, f)) return false;
    const v = data[f];
    if ('over' in t && !(typeof v === 'number' && v > t.over)) return false;
    if ('under' in t && !(typeof v === 'number' && v < t.under)) return false;
    if ('is' in t && v !== t.is) return false;
    if ('in' in t && !t.in.includes(v)) return false;
    return true;
  });
}

/**
 * The rules a line asks, and what they decided that still holds (blocks and slow-downs).
 * @param {{ now?: () => number, onError?: (e: unknown) => void }} [options]
 */
export function createRuleBook({ now = Date.now, onError = () => {}, onHold = null } = {}) {
  let rules = Object.freeze([]);
  let mode = 'enforce';
  const counts = new Map();       // rule id + key → { start, n }
  const held = new Map();         // 'block:ip:1.2.3.4' → { until, rule }
  const notices = new Set();

  const keyOf = (by, f) => (by === 'all' ? 'all' : by === 'user' ? (f.user != null ? `user:${f.user}` : null) : by === 'connection' ? (f.connection ? `connection:${f.connection}` : null) : (f.ip ? `ip:${f.ip}` : null));

  function matches(rule, f) {
    const w = rule.when;
    if (w.event !== undefined && !eventMatches(w.event, f.name)) return false;
    if (w.kind !== undefined && !list(w.kind).includes(f.kind ?? 'event')) return false;
    if (w.outcome !== undefined && f.outcome !== w.outcome) return false;
    if (w.code !== undefined && !list(w.code).includes(f.code)) return false;
    if (w.user !== undefined && !list(w.user).some((u) => u === f.user)) return false;
    if (w.role !== undefined && !list(w.role).some((r) => (f.roles ?? []).includes(r))) return false;
    if (w.ip !== undefined && !ipMatches(w.ip, f.ip)) return false;
    if (w.transport !== undefined && !list(w.transport).includes(f.transport)) return false;
    if (w.field !== undefined && !fieldMatches(w.field, f.data)) return false;
    return true;
  }

  /** Count a match; true when the count has gone over (the first time in this window only, for flag and notify). */
  function counted(rule, f, t) {
    if (!rule.count) return { fire: true, n: null };
    const key = keyOf(rule.count.by, f);
    if (key === null) return { fire: false, n: null };
    const k = rule.id + '|' + key;
    let w = counts.get(k);
    if (!w || t - w.start >= rule.count.per) { w = { start: t, n: 0 }; counts.set(k, w); }
    w.n++;
    if (counts.size > 50_000) for (const [ck, cw] of counts) if (t - cw.start >= 3_600_000) counts.delete(ck);
    const over = w.n > rule.count.over;
    const once = rule.then === 'flag' || rule.then === 'notify' ? w.n === rule.count.over + 1 : over;
    return { fire: once, n: w.n };
  }

  function notify(n) { for (const fn of notices) { try { fn(n); } catch (e) { onError(e); } } }

  /**
   * Ask the rules of one stage about one event (or one line of the log, after).
   * @param {'before' | 'after'} stage
   * @param {{ name?: string|null, outcome?: string, code?: string|null, user?: any, roles?: string[], ip?: string|null, connection?: string|null, transport?: string, data?: object|null, trace?: string|null }} f
   * @returns {{ reject: string | null, delay: number, matched: { id: string, then: string, enforced: boolean }[] }}
   */
  function ask(stage, f) {
    const t = now();
    const out = { reject: null, delay: 0, matched: [] };
    for (const rule of rules) {
      if (rule.stage !== stage || !matches(rule, f)) continue;
      const { fire, n } = counted(rule, f, t);
      if (!fire) continue;
      const enforced = (rule.mode ?? mode) === 'enforce';
      out.matched.push({ id: rule.id, then: rule.then, enforced });
      if (rule.then === 'notify') notify({ at: new Date(t).toISOString(), rule: rule.id, note: rule.note, enforced, event: f.name ?? null, code: f.code ?? null, user: f.user ?? null, ip: f.ip ?? null, count: n, trace: f.trace ?? null });
      if (!enforced) continue;
      if (rule.then === 'allow') break;
      if (rule.then === 'reject') { out.reject = rule.code; break; }
      if (rule.then === 'block' || rule.then === 'slow') {
        const key = keyOf(rule.by, f);
        if (key) {
          const had = held.get(`${rule.then}:${key}`);
          held.set(`${rule.then}:${key}`, { until: t + rule.span, rule: rule.id, delay: rule.delay });
          // a new block or slow-down is told once (to a firewall, a syslog), not on every event that keeps it
          if (onHold && (!had || had.until <= t)) { try { onHold({ what: rule.then, by: rule.by, who: key.slice(key.indexOf(':') + 1), until: new Date(t + rule.span).toISOString(), rule: rule.id, note: rule.note, trace: f.trace ?? null }); } catch (e) { onError(e); } }
        }
        if (rule.then === 'block' && stage === 'before') { out.reject = 'blocked'; break; }
        if (rule.then === 'slow') out.delay = Math.max(out.delay, rule.delay);
      }
    }
    return out;
  }

  /** What still holds for a sender: a block (refuse it) or a slow-down (how long to wait). */
  function standing(f) {
    const t = now();
    let block = null, delay = 0;
    for (const by of ['ip', 'user', 'connection']) {
      const key = keyOf(by, f);
      if (!key) continue;
      const b = held.get('block:' + key);
      if (b) { if (t < b.until) block = block ?? b; else held.delete('block:' + key); }
      const s = held.get('slow:' + key);
      if (s) { if (t < s.until) delay = Math.max(delay, s.delay); else held.delete('slow:' + key); }
    }
    return { block, delay };
  }

  return {
    /** Replace the rules: the whole list is checked first; on a problem nothing changes. */
    set(next, { mode: m } = {}) {
      const compiled = compileRules(next);
      if (m !== undefined && !['watch', 'enforce'].includes(m)) throw new TypeError("[rules] mode is 'watch' or 'enforce'");
      rules = compiled;
      if (m !== undefined) mode = m;
      counts.clear();
      return compiled.length;
    },
    list: () => rules.map((r) => ({ id: r.id, then: r.then, stage: r.stage, mode: r.mode ?? mode })),
    get mode() { return mode; },
    setMode(m) { if (!['watch', 'enforce'].includes(m)) throw new TypeError("[rules] mode is 'watch' or 'enforce'"); mode = m; },
    ask, standing,
    /** Lift a block or a slow-down by hand: { ip } / { user } / { connection }, or everything. */
    lift(who) {
      const gone = [];
      for (const [k] of held) {
        const [what, by] = k.split(':');
        const value = k.slice(what.length + by.length + 2);
        if (!who || (who[by] != null && String(who[by]) === value)) { held.delete(k); gone.push({ what, by, who: value }); }
      }
      if (onHold) for (const g of gone) { try { onHold({ ...g, until: null, rule: null, lifted: true }); } catch (e) { onError(e); } }
      return gone.length;
    },
    held: () => [...held].map(([k, v]) => ({ what: k.split(':')[0], who: k.slice(k.indexOf(':') + 1), until: new Date(v.until).toISOString(), rule: v.rule })),
    onNotice(fn) { notices.add(fn); return () => notices.delete(fn); },
  };
}
