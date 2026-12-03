// @clarity-js/agent — one task with nobody there: a CI job, a schedule, a chat. Nothing is asked; what would have
// been asked is refused (or allowed, with --yes, except publishing), and the run says so. It ends with a code a
// pipeline can read, and can leave its events as JSON lines and a summary in Markdown.
//
//   clarity agent --headless --mode auto --allow "npm test" "Fix the failing test"
//       --json                 every event as a line of JSON on stdout, and nothing else
//       --summary run.md       what was done, as Markdown (in GitHub Actions it also goes to the job's summary)
//       --max-steps 60
//   exit: 0 done · 1 it failed to run · 2 the steps ran out · 3 done, but something it wanted was refused (--strict)

import fs from 'node:fs';

/** The summary of a run, as Markdown. */
export function runSummary({ task, model, mode, text, steps, usage, changed = [], refused = [], commands = [], state }) {
  const lines = [`## Clarity Agent: ${state}`, '', `**Task.** ${String(task).trim().split('\n')[0].slice(0, 300)}`, '', `**Model** \`${model}\` · **mode** \`${mode}\` · **steps** ${steps} · **tokens** ${usage.input} in, ${usage.output} out`, ''];
  if (changed.length) { lines.push('### Files', '', '| File | | + | − |', '|---|---|---|---|', ...changed.map((f) => `| \`${f.path}\` | ${f.status} | ${f.added} | ${f.removed} |`), ''); }
  if (commands.length) lines.push('### Commands', '', ...commands.map((c) => `- \`${c.command.replace(/`/g, "'").slice(0, 200)}\` → ${c.code === 0 ? 'ok' : `exit ${c.code}`}`), '');
  if (refused.length) lines.push('### Not done: nobody was there to allow it', '', ...refused.map((r) => `- ${r}`), '');
  if (text) lines.push('### What it said', '', String(text).trim(), '');
  return lines.join('\n');
}

/**
 * Run one task to its end.
 * @param options  root · task · model · mode ('ask': every change is refused; 'edits'; 'auto') · allow: commands ·
 *   yes: allow what would be asked (never publishing) · json · strict · maxSteps · summary: a file ·
 *   env · write(line): where its lines go (stdout) · create: createAgent unless given
 * → { code, state: 'done' | 'unfinished' | 'failed', text, steps, usage, changed, refused, commands, summary }
 */
export async function runHeadless({ root = process.cwd(), task, model, mode = 'ask', allow = [], yes = false, json = false, strict = false, maxSteps, summary = null, env = process.env, write = (line) => process.stdout.write(line + '\n'), create = null, options = {} } = {}) {
  const refused = [], changed = new Map(), commands = [];
  const emit = (e) => { if (json) write(JSON.stringify({ at: new Date().toISOString(), ...e })); };
  const say = (line) => { if (!json) write(line); };
  const ask = async (q) => { const ok = yes && q.risk !== 'publish'; if (!ok) refused.push(q.summary ?? String(q.tool)); emit({ type: 'asked', summary: q.summary, risk: q.risk, usd: q.usd ?? null, allowed: ok }); return ok; };
  const on = (e) => {
    if (e.type === 'text') { emit({ type: 'text', text: e.text }); say(e.text); }
    else if (e.type === 'tool') { emit({ type: 'tool', name: e.call.name, summary: e.summary }); say(`· ${e.summary}`); }
    else if (e.type === 'result') {
      for (const f of e.checkpoint?.files ?? []) { const was = changed.get(f.path); changed.set(f.path, { path: f.path, status: was ? (was.status === 'made' && f.status !== 'removed' ? 'made' : f.status) : f.status, added: (was?.added ?? 0) + f.added, removed: (was?.removed ?? 0) + f.removed }); }
      if (e.call.name === 'run_command' && e.result?.data && 'code' in e.result.data) commands.push({ command: String(e.call.args?.command ?? ''), code: e.result.data.code ?? 1 });      // one that ran (a refused one has no code)
      emit({ type: 'result', name: e.call.name, error: !!e.result?.error, files: (e.checkpoint?.files ?? []).map((f) => ({ path: f.path, status: f.status, added: f.added, removed: f.removed })), others: e.checkpoint?.others ?? [] });
      if (e.result?.error) say(`  ↳ ${String(e.result.text).split('\n')[0].slice(0, 200)}`);
    } else if (e.type === 'refused' && e.reason !== 'user') { refused.push(String(e.reason)); emit({ type: 'refused', reason: String(e.reason) }); }
  };
  let out = { code: 1, state: 'failed', text: '', steps: 0, usage: { input: 0, output: 0 }, changed: [], refused, commands, summary: '' }, agent = null, name = model ?? '?';
  try {
    if (!String(task ?? '').trim()) throw new Error('No task: say what to do.');
    const make = create ?? (await import('./index.js')).createAgent;
    agent = await make({ root, model, mode, allow, ask, on, env, ...(maxSteps ? { maxSteps } : {}), ...options });
    name = agent.model ?? name;
    const r = await agent.run(String(task));
    const state = r.unfinished ? 'unfinished' : 'done';
    out = { ...out, code: r.unfinished ? 2 : strict && refused.length ? 3 : 0, state, text: r.text ?? '', steps: r.steps ?? 0, usage: r.total ?? r.usage ?? out.usage };
  } catch (e) { out = { ...out, text: e.message }; if (!json) process.stderr.write(e.message + '\n'); }
  finally { try { await agent?.close?.(); } catch { /* it is over either way */ } }
  out.changed = [...changed.values()];
  out.summary = runSummary({ task, model: name, mode, text: out.text, steps: out.steps, usage: out.usage, changed: out.changed, refused, commands, state: out.state === 'done' ? (refused.length ? 'done, with something refused' : 'done') : out.state === 'unfinished' ? 'the steps ran out' : 'failed' });
  emit({ type: 'end', state: out.state, code: out.code, steps: out.steps, usage: out.usage, changed: out.changed, refused });
  for (const file of [summary, !summary && env.GITHUB_STEP_SUMMARY].filter(Boolean)) { try { fs.appendFileSync(file, out.summary + '\n'); } catch { /* a summary nobody can write is no reason to fail the run */ } }
  return out;
}
