// @clarity-js/agent — a conversation with the agent, for a window to show.
//
// The command line draws the agent's work as text. A panel in an editor and a window on the desktop draw
// the same work as a page. Both talk to this: messages in (what the person did), messages out (what the
// page should show). It knows nothing of VS Code, of HTTP or of the page.
//
//   const session = createSession({ root, post: (message) => view.postMessage(message) })
//   view.onMessage((message) => session.handle(message))
//
//   in:   hello · send { text } · answer { id, value: true | false | 'always' } · stop · new ·
//         model { spec } · mode { mode: 'ask' | 'edits' | 'auto' } · undo { id, force } (a checkpoint's id)
//   out:  state { busy, model, mode, root, problem, items, usage, spent } (the whole of it, on hello and
//         after new) · item { item } (one more thing to show, or one that changed: same id) ·
//         status { busy, model, mode, problem, usage, spent }
//
// An item is { id, kind, … }: 'user' { text } · 'text' { text } · 'tool' { name, summary, done, error, output,
// changes: [{ path, status, added, removed, diff }], checkpoint, others, undone } · 'ask' { summary, risk, usd, note,
// path, diff, added, removed, answer: null | true | false | 'always' } · 'refused' { summary } · 'error' { text } ·
// 'done' { steps, unfinished } · 'undone' { files, skipped } · 'undo-blocked' { checkpoint, conflicts }.

import path from 'node:path';
import { createCheckpoints } from './checkpoints.js';

/** What a tool gave back, short enough to show: its first lines. */
const brief = (text, most = 1200) => { const s = String(text ?? ''); return s.length > most ? s.slice(0, most) + `\n… ${s.length - most} more characters` : s; };

/**
 * @param options
 *   root      the project's folder
 *   post      (message) => void: what the page should show
 *   make      (options) => agent: createAgent() unless given (a test gives its own)
 *   model     provider:model to start with (else the configured one, or the first provider with a key)
 *   mode      'ask' | 'edits' | 'auto' ('ask')
 *   options   anything else createAgent() takes (env, fetchImpl, keys, config, allow)
 *   checkpoints  createCheckpoints() unless given: what each step changes, kept through a change of model or mode
 * → { handle(message), state(), busy, before(checkpoint, path), checkpoints, dispose() }
 */
export function createSession({ root = process.cwd(), post = () => {}, make = null, model = null, mode = 'ask', options = {}, checkpoints = null } = {}) {
  const cps = checkpoints ?? createCheckpoints({ root });
  let note = null;                                          // what the agent must be told with the next message (files were put back)
  let agent = null, making = null, busy = false, stopper = null, problem = null, n = 0;
  let items = [], usage = { input: 0, output: 0 }, want = { model, mode }, carry = [];       // carry: what was said so far, for an agent made anew
  const waiting = new Map();                                // questions the page has not answered yet
  const spent = () => { try { return agent?.ledger ? { today: agent.ledger.today(), month: agent.ledger.thisMonth() } : null; } catch { return null; } };
  const status = () => ({ busy, model: agent?.model ?? want.model ?? null, mode: want.mode, problem, usage: { ...usage }, spent: spent() });
  const tell = () => post({ type: 'status', ...status() });
  const show = (item) => { const at = items.findIndex((i) => i.id === item.id); if (at < 0) items.push(item); else items[at] = item; post({ type: 'item', item: { ...item } }); return item; };
  const add = (kind, more) => show({ id: 'i' + (++n), kind, ...more });

  const ask = (q) => new Promise((answer) => {
    const pv = q.preview && q.preview.text ? q.preview : null;
    const item = add('ask', { tool: q.tool ?? null, summary: q.summary ?? String(q.tool ?? 'May I?'), risk: q.risk ?? null, usd: q.usd ?? null, note: q.note ?? null, path: pv?.path ?? null, diff: pv ? brief(pv.text, 12000) : null, added: pv?.added ?? 0, removed: pv?.removed ?? 0, answer: null });
    waiting.set(item.id, (value) => { waiting.delete(item.id); show({ ...item, answer: value }); answer(value); });
  });
  const tools = new Map();                                  // a call's id → the item that shows it
  const on = (e) => {
    if (e.type === 'text') add('text', { text: e.text });
    else if (e.type === 'tool') tools.set(e.call.id, add('tool', { name: e.call.name, summary: e.summary, done: false, error: false, output: '' }));
    else if (e.type === 'result') {
      const item = tools.get(e.call.id), cp = e.checkpoint ?? null;
      if (item) { tools.delete(e.call.id); show({ ...item, done: true, error: !!e.result?.error, output: brief(e.result?.text), checkpoint: cp?.id ?? null, undone: false, others: (cp?.others ?? []).slice(0, 40), changes: (cp?.files ?? []).map((f) => ({ path: f.path, status: f.status, added: f.added, removed: f.removed, diff: brief(f.diff, 12000) })) }); }
    }
    else if (e.type === 'refused') add('refused', { summary: e.reason === 'user' ? `Not allowed: ${e.call.name}` : String(e.reason) });
    else if (e.type === 'usage') { usage = { ...e.usage }; tell(); }
  };
  // one agent for the conversation: made when it is first needed, and again when the model or the mode changes
  const ready = () => (making ??= (async () => {
    const create = make ?? (await import('./index.js')).createAgent;
    agent = await create({ root, ...options, ...(want.model ? { model: want.model } : {}), mode: want.mode, ask, on, checkpoints: cps });
    if (carry.length && Array.isArray(agent.messages)) agent.messages.push(...carry);
    carry = [];
    return agent;
  })().catch((e) => { making = null; throw e; }));
  // let the agent go; keep: what was said goes on with the next one (another model or mode, the same conversation)
  const drop = async (keep = false) => { const a = agent; agent = null; making = null; carry = keep ? (a?.messages?.slice() ?? carry) : []; try { await a?.close?.(); } catch { /* it is gone either way */ } };

  async function send(text) {
    text = String(text ?? '').trim();
    if (!text || busy) return;
    busy = true; problem = null; add('user', { text }); tell();
    stopper = new AbortController();
    try {
      const a = await ready();
      tell();
      const said = note ? `${note}\n\n${text}` : text; note = null;
      const r = await a.run(said, { signal: stopper.signal });
      if (r?.total) usage = { ...r.total };
      add('done', { steps: r?.steps ?? 0, unfinished: !!r?.unfinished });
    } catch (e) {
      const stopped = stopper.signal.aborted;
      if (!agent) problem = e.message;                      // no model, no key: the page says how to give one
      add(stopped ? 'done' : 'error', stopped ? { steps: 0, stopped: true } : { text: e.message });
    } finally { busy = false; stopper = null; for (const answer of [...waiting.values()]) answer(false); tell(); }
  }

  // put the files back as they were before a step; what was done after it goes too
  function undo(id, force) {
    const r = cps.undo(Number(id), { force: !!force });
    if (!r.done) { if (r.conflicts.length) add('undo-blocked', { checkpoint: Number(id), conflicts: r.conflicts }); return; }
    for (const item of items.filter((i) => i.kind === 'tool' && r.ids.includes(i.checkpoint))) show({ ...item, undone: true });
    for (const item of items.filter((i) => i.kind === 'undo-blocked' && i.checkpoint >= Number(id))) show({ ...item, settled: true });
    add('undone', { files: r.restored, skipped: r.skipped });
    note = `(I undid your changes to ${r.restored.join(', ')}: ${r.restored.length === 1 ? 'that file is' : 'those files are'} as before. Read ${r.restored.length === 1 ? 'it' : 'them'} again before changing ${r.restored.length === 1 ? 'it' : 'them'}.)`;
  }

  return {
    checkpoints: cps,
    /** What a file held before a step's checkpoint, as text (null: it was not there). For an editor's own diff view. */
    before: (checkpoint, file) => cps.before(Number(checkpoint), file)?.toString('utf8') ?? null,
    get busy() { return busy; },
    state: () => ({ type: 'state', root, name: path.basename(root), items: items.map((i) => ({ ...i })), ...status() }),
    /** A message from the page. Returns when what it asked for is done (a send: when the agent has finished). */
    async handle(message) {
      const m = message ?? {};
      if (m.type === 'hello') post(this.state());
      else if (m.type === 'send') await send(m.text);
      else if (m.type === 'answer') waiting.get(m.id)?.(m.value === 'always' ? 'always' : m.value === true);
      else if (m.type === 'stop') { stopper?.abort(); for (const answer of [...waiting.values()]) answer(false); }
      else if (m.type === 'undo') { if (!busy) undo(m.id, m.force); }
      else if (m.type === 'new') { if (busy) return; await drop(); items = []; usage = { input: 0, output: 0 }; problem = null; note = null; tools.clear(); post(this.state()); }
      else if (m.type === 'model') { if (busy) return; want.model = m.spec ? String(m.spec) : null; await drop(true); problem = null; tell(); }
      else if (m.type === 'mode') { if (busy || !['ask', 'edits', 'auto'].includes(m.mode)) return; want.mode = m.mode; await drop(true); tell(); }
    },
    async dispose() { stopper?.abort(); for (const answer of [...waiting.values()]) answer(false); await drop(); },
  };
}
