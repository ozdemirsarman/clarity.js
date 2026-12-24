// Work done on the device by a worker with WASM and data of its own (reading a photo, a small model), with no network
// from the first opening on. This is the page's side; the worker's is worker.js, its files are beside it.
//
// The first piece of work after an install is not like the ones after it: the worker starts, its files are read out of
// the package and the WASM is compiled, all before the work itself. One time limit over the whole of that, a worker
// ended after each piece of work, and an error that says only "it did not work" make a slow first time look like a
// fault, and hide a real one. So here:
//   - the start has a limit of its own (startMs), the work another (workMs);
//   - the worker is kept: two pieces of work asked for at once are done one after the other by the one worker;
//   - what went wrong says where: { ok: false, code: 'timeout' | 'cancelled' | 'failed', phase }, phase being 'start'
//     (the worker), 'read' (its files, with the name of the file), 'compile' (the WASM) or 'work';
//   - `ready()` can be called while the person is still choosing what to read, so the first time is behind them;
//   - a failed start is not kept: the next piece of work starts anew. Nothing is tried again behind the caller's back:
//     `attempt` says which start this was, so a first failure is not hidden by a second try that worked.
// The times of each phase come with every result. The input, the answer and the device are in none of them.

/**
 * createTask({ worker, startMs, workMs }):
 *   worker    () => new Worker(…)
 *   startMs   for the start: the worker, its files, the WASM (default 60000: a slow phone, cold)
 *   workMs    for one piece of work (default 20000)
 */
export function createTask({ worker, startMs = 60_000, workMs = 20_000, now = () => performance.now() }) {
  let live = null, attempt = 0, nextId = 1, last = Promise.resolve();
  const end = (w) => { if (live === w) live = null; w.thread?.terminate(); };

  function start() {
    if (live) return live.ready;
    const w = { thread: null, phase: 'start', waiting: new Map(), attempt: ++attempt, times: {}, dead: null }, from = now();
    live = w;
    const fail = (code, detail) => { const r = { ok: false, code, phase: w.phase, ...(detail ? { detail } : {}), attempt: w.attempt, times: { ...w.times } }; w.dead = r; end(w); for (const done of [...w.waiting.values()]) done(r); return r; };
    w.fail = fail;
    w.ready = new Promise((resolve) => {
      const timer = setTimeout(() => resolve(fail('timeout')), startMs);
      const done = (r) => { clearTimeout(timer); resolve(r); };
      try { w.thread = worker(); } catch { done(fail('failed', 'the worker could not be made')); return; }
      w.thread.onerror = () => done(fail('failed', w.phase === 'start' ? 'the worker\'s script did not load' : undefined));
      w.thread.onmessageerror = () => done(fail('failed'));
      w.thread.onmessage = ({ data: m }) => {
        if (m.phase) { w.phase = m.phase; w.times[m.phase + 'At'] = Math.round(now() - from); }                 // where it is now
        else if (m.ready) { w.phase = 'work'; w.times.start = Math.round(now() - from); Object.assign(w.times, m.times); done({ ok: true, attempt: w.attempt, times: { ...w.times } }); }
        else if (m.fault) done(fail('failed', m.fault));
        else w.waiting.get(m.id)?.(m.error ? { ok: false, code: 'failed', phase: 'work', attempt: w.attempt, times: { ...w.times, work: m.ms } } : { ok: true, value: m.value, attempt: w.attempt, times: { ...w.times, work: m.ms } });
      };
      w.thread.postMessage({ start: true });
    });
    return w.ready;
  }

  async function one(input, { signal, transfer = [] } = {}) {
    if (signal?.aborted) return { ok: false, code: 'cancelled', phase: 'start', attempt, times: {} };
    const begun = start(), w = live;
    let onAbort;
    const aborted = signal && new Promise((resolve) => { onAbort = () => resolve(null); signal.addEventListener('abort', onAbort, { once: true }); });
    const cancelled = () => ({ ok: false, code: 'cancelled', phase: w.phase, attempt: w.attempt, times: { ...w.times } });
    try {
      const r = await (aborted ? Promise.race([begun, aborted]) : begun);
      if (!r) return cancelled();                         // the start goes on: what it has read is of use to the next one
      if (!r.ok) return r;
      if (w.dead) return w.dead;
      const id = nextId++;
      let timer;
      const answer = new Promise((resolve) => { w.waiting.set(id, resolve); timer = setTimeout(() => resolve(w.fail('timeout')), workMs); w.thread.postMessage({ id, input }, transfer); });
      const a = await (aborted ? Promise.race([answer, aborted]) : answer);
      clearTimeout(timer); w.waiting.delete(id);
      if (!a) { const c = cancelled(); end(w); return c; }       // the work cannot be stopped from outside: the worker is ended
      return a;
    } finally { if (onAbort) signal.removeEventListener('abort', onAbort); }
  }

  return {
    /** Start now, before there is work. The same result as a start inside run(). */
    ready: () => start(),
    /** One piece of work. Asked for while another is being done, it waits its turn. */
    run(input, options) { const mine = last.then(() => one(input, options)); last = mine.catch(() => {}); return mine; },
    /** End the worker (the screen has gone). The next run() starts it again. */
    close() { if (live) end(live); },
  };
}
