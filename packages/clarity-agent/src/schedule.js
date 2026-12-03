// @clarity-js/agent — tasks at set times. A schedule is a line of cron (minute hour day-of-month month
// day-of-week, in this computer's time) and a task; it is kept in the project (.clarity/agent/schedule.json).
//
//   clarity agent schedule add "0 7 * * 1-5" "Update the dependencies and run the tests" --mode auto --allow "npm test"
//   clarity agent schedule list | remove <id>
//   clarity agent schedule run        stay, and do each when its time comes (one at a time)
//   clarity agent schedule due        do what has come due since it last ran, and leave (for cron, or a CI schedule)
//
// A scheduled run has nobody to ask: it is a headless run (headless.js). What would have been asked is refused.

import fs from 'node:fs';
import path from 'node:path';
import { runHeadless } from './headless.js';

const NAMES = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const SHORT = { '@hourly': '0 * * * *', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@weekly': '0 0 * * 0', '@monthly': '0 0 1 * *', '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *' };
const FIELDS = [['minute', 0, 59], ['hour', 0, 23], ['day of the month', 1, 31], ['month', 1, 12], ['day of the week', 0, 7]];

/** A line of cron → what it allows: { minute, hour, day, month, weekday: Set, anyDay, anyWeekday }. Throws with the field that is wrong. */
export function parseCron(expr) {
  const text = SHORT[String(expr).trim().toLowerCase()] ?? String(expr).trim(), parts = text.split(/\s+/);
  if (parts.length !== 5) throw new Error(`A schedule has five fields (minute hour day-of-month month day-of-week), "${expr}" has ${parts.length}.`);
  const sets = parts.map((field, i) => {
    const [name, lo, hi] = FIELDS[i], out = new Set();
    const num = (v) => { const n = /^\d+$/.test(v) ? Number(v) : NAMES[v.toLowerCase()]; if (n === undefined || n < lo || n > hi) throw new Error(`"${v}" is not a ${name} (${lo}–${hi}) in "${expr}".`); return n; };
    for (const piece of field.split(',')) {
      const [range, stepText] = piece.split('/'), step = stepText === undefined ? 1 : Number(stepText);
      if (!Number.isInteger(step) || step < 1) throw new Error(`"${piece}" has no step a ${name} can go by in "${expr}".`);
      let from, to;
      if (range === '*') { from = lo; to = i === 4 ? 6 : hi; }
      else if (range.includes('-')) { const [a, b] = range.split('-'); from = num(a); to = num(b); if (to < from) throw new Error(`"${range}" runs backwards in "${expr}".`); }
      else { from = num(range); to = stepText === undefined ? from : (i === 4 ? 6 : hi); }
      for (let v = from; v <= to; v += step) out.add(i === 4 && v === 7 ? 0 : v);
    }
    return out;
  });
  return { minute: sets[0], hour: sets[1], day: sets[2], month: sets[3], weekday: sets[4], anyDay: parts[2] === '*', anyWeekday: parts[4] === '*' };
}

/** The first time after `from` (a Date) that a schedule allows, in this computer's time (utc: true, in UTC). null: never within four years. */
export function nextRun(expr, from = new Date(), { utc = false } = {}) {
  const c = typeof expr === 'string' ? parseCron(expr) : expr, g = utc ? 'getUTC' : 'get', s = utc ? 'setUTC' : 'set';
  const t = new Date(from.getTime()); t[s + 'Seconds'](0, 0); t[s + 'Minutes'](t[g + 'Minutes']() + 1);
  // a day is allowed by its date or by its weekday when both are named (as cron has it), by the one that is named otherwise
  const dayOk = () => { const d = c.day.has(t[g + 'Date']()), w = c.weekday.has(t[g + 'Day']()); return c.anyDay && c.anyWeekday ? true : c.anyDay ? w : c.anyWeekday ? d : d || w; };
  for (let guard = 0; guard < 200000; guard++) {
    if (t.getTime() - from.getTime() > 4 * 366 * 86400000) return null;
    if (!c.month.has(t[g + 'Month']() + 1)) { t[s + 'Month'](t[g + 'Month']() + 1, 1); t[s + 'Hours'](0, 0, 0, 0); continue; }
    if (!dayOk()) { t[s + 'Date'](t[g + 'Date']() + 1); t[s + 'Hours'](0, 0, 0, 0); continue; }
    if (!c.hour.has(t[g + 'Hours']())) { t[s + 'Hours'](t[g + 'Hours']() + 1, 0, 0, 0); continue; }
    if (!c.minute.has(t[g + 'Minutes']())) { t[s + 'Minutes'](t[g + 'Minutes']() + 1, 0, 0); continue; }
    return t;
  }
  return null;
}

/**
 * The project's schedules.
 * → { file, list(), add({ cron, task, model, mode, allow }), remove(id), due(now), ran(id, at, result) }
 */
export function schedules({ root = process.cwd(), now = () => new Date() } = {}) {
  const file = path.join(root, '.clarity', 'agent', 'schedule.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } };
  const save = (list) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(list, null, 2) + '\n'); };
  return {
    file,
    list: () => read().map((e) => ({ ...e, next: nextRun(e.cron, now())?.toISOString() ?? null })),
    add({ cron, task, model = null, mode = 'edits', allow = [] }) {
      parseCron(cron);
      if (!String(task ?? '').trim()) throw new Error('A schedule needs a task: what to do when its time comes.');
      if (!['ask', 'edits', 'auto'].includes(mode)) throw new Error('mode: ask | edits | auto');
      const list = read(), id = String(Math.max(0, ...list.map((e) => Number(e.id) || 0)) + 1);
      const entry = { id, cron: String(cron).trim(), task: String(task).trim(), model, mode, allow, added: now().toISOString(), last: null, state: null };
      save([...list, entry]);
      return entry;
    },
    remove(id) { const list = read(), left = list.filter((e) => e.id !== String(id)); save(left); return left.length !== list.length; },
    /** Those whose time has come since they last ran (or since they were added). */
    due(at = now()) { return read().filter((e) => { const since = new Date(e.last ?? e.added), next = nextRun(e.cron, since); return next && next.getTime() <= at.getTime(); }); },
    ran(id, at, result) { save(read().map((e) => (e.id === String(id) ? { ...e, last: at.toISOString(), state: result.state, code: result.code } : e))); },
  };
}

/** Do one schedule's task now, headless; its summary is kept in .clarity/agent/runs/. → the run's result */
export async function runScheduled(entry, { root = process.cwd(), store = schedules({ root }), now = () => new Date(), run = runHeadless, write = () => {}, env = process.env, create = null } = {}) {
  const at = now(), dir = path.join(root, '.clarity', 'agent', 'runs');
  fs.mkdirSync(dir, { recursive: true });
  const summary = path.join(dir, `schedule-${entry.id}-${at.toISOString().replace(/[:.]/g, '-')}.md`);
  const result = await run({ root, task: entry.task, model: entry.model ?? undefined, mode: entry.mode, allow: entry.allow ?? [], summary, write, env: { ...env, GITHUB_STEP_SUMMARY: '' }, create });
  store.ran(entry.id, at, result);
  return { ...result, file: summary };
}

/**
 * Stay and run each schedule when its time comes, one at a time. `once`: run what is due now and return.
 * @param options  root · once · now, sleep(ms) (a test gives its own) · signal · log(line)
 */
export async function serveSchedules({ root = process.cwd(), once = false, now = () => new Date(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), signal = null, log = () => {}, run = runHeadless, env = process.env, create = null } = {}) {
  const store = schedules({ root, now }), done = [];
  for (;;) {
    for (const entry of store.due(now())) {
      if (signal?.aborted) return done;
      log(`${now().toISOString()} schedule ${entry.id}: ${entry.task.slice(0, 80)}`);
      const r = await runScheduled(entry, { root, store, now, run, env, create });
      log(`${now().toISOString()} schedule ${entry.id}: ${r.state} (${r.changed.length} file${r.changed.length === 1 ? '' : 's'} changed${r.refused.length ? `, ${r.refused.length} refused` : ''}) → ${path.relative(root, r.file)}`);
      done.push({ id: entry.id, state: r.state, code: r.code });
    }
    if (once || signal?.aborted) return done;
    // until the next one is due, and no longer than a minute (the clock may be set, the file may be edited)
    const next = store.list().map((e) => (e.next ? new Date(e.next).getTime() : Infinity)).reduce((a, b) => Math.min(a, b), Infinity);
    await sleep(Math.max(1000, Math.min(60000, next - now().getTime())));
  }
}
