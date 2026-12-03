#!/usr/bin/env node
// @clarity-js/agent — the command line. `clarity agent`, `clarity dream`, `clarity gen`, `clarity keys` and
// `clarity models` and `clarity ship` (the clarity command hands these here), or `npx clarity-agent …`.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createAgent, loadConfig, saveUserConfig, envNameOf, chooseModel, keyStore, ledger, usd, provider, PROVIDERS, parseModel, generator, ADAPTERS, KINDS, VERSION, mask, shipper, TARGETS, providerKey, CHAT_KEYS, CHAT_PLATFORMS, chatAdapters, serveChat } from './index.js';

const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const c = { dim: tty ? '\x1b[2m' : '', bold: tty ? '\x1b[1m' : '', cyan: tty ? '\x1b[36m' : '', green: tty ? '\x1b[32m' : '', yellow: tty ? '\x1b[33m' : '', red: tty ? '\x1b[31m' : '', reset: tty ? '\x1b[0m' : '' };
const out = (s = '') => process.stdout.write(s + '\n'), errOut = (s) => process.stderr.write(`${c.red}${s}${c.reset}\n`);

export const USAGE = `Clarity Agent ${VERSION} — builds apps, sites and games with Clarity, on your own model.

  clarity agent ["what to do"]       work in this project (a conversation; with words, one task and exit)
      --model <provider:model>      anthropic:claude-sonnet-5-5, openai:<model>, gemini:<model>, deepseek:deepseek-chat,
                                    kimi:<model>, minimax:<model>, qwen:<model>, ollama:qwen3, lmstudio:<model> …
      --mode ask|edits|auto         ask before every change (ask), let it edit files (edits), or also run allowed commands (auto)
      --allow "npm test"            a command it may run without asking (again for more)
  clarity agent app                  the same conversation in a window of its own (--model, --mode, --port n, --no-open)
  clarity agent --headless "…"       one task with nobody there (a CI job): nothing is asked, what would be is refused
      --json  --summary run.md  --task-file f  --max-steps n  --strict  --yes      exit 0 done · 2 steps ran out · 3 refused (--strict)
  clarity agent ci github|gitlab     a job that runs the agent and opens a pull request (--schedule "0 6 * * 1" --task "…" --write)
  clarity agent schedule add "<cron>" "<task>" | list | remove <id> | run | due     tasks at set times, headless
  clarity agent chat                 answer in Slack, Discord, Telegram and Linear (--port 8787, --host, --mode); first:
      clarity agent chat allow <slack|discord|telegram|linear> <user id>      who may talk to it (nobody, until named)
  clarity dream "<idea>"            idea → dream.md, style.json, assets.yaml (--mode app|site|game, --dir, --yes: no questions)
  clarity gen <kind> "<prompt>"      make an asset: ${KINDS.join(', ')} (--via <connector>, --model, --out, --aspect, --seconds, --yes)
  clarity gen --list                 the connectors, what each makes, which have keys
  clarity keys list | set <id> [key] | remove <id> | limits [--daily n] [--monthly n]
  clarity models <provider>         the models a provider offers for your key
  clarity ship <target> [--dir dist] publish a build: ${Object.keys(TARGETS).join(', ')}
      --site, --project, --domain, --game user/game, --channel html5   what the host needs; --dry: only show the command

Keys stay on this computer (the environment, the system keychain, or a file only you can read).
Paid generations are priced and asked first; the limits stop spending past them.`;

const flag = (args, name, fallback = undefined) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[i + 1] : fallback; };
const flags = (args, name) => args.flatMap((a, i) => (a === '--' + name && args[i + 1] ? [args[i + 1]] : []));
const words = (args, valued = []) => { const rest = []; for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) { if (valued.includes(args[i].slice(2))) i++; continue; } rest.push(args[i]); } return rest; };

function question(rl, q) { return new Promise((resolve) => rl.question(q, (a) => resolve(a))); }
function asker(rl, { yes = false } = {}) {
  return async ({ summary, risk, usd: price, note }) => {
    if (yes && risk !== 'publish') return true;
    if (!rl) return false;
    const cost = risk === 'spend' ? ` ${c.yellow}${price != null ? `about ${usd(price)}` : 'price set by the service'}${note ? ` — ${note}` : ''}${c.reset}` : '';
    const a = (await question(rl, `${c.yellow}?${c.reset} ${summary}${cost}  ${c.dim}[y]es / [n]o${risk === 'exec' ? ' / [a]lways' : ''}${c.reset} `)).trim().toLowerCase();
    return a === 'a' && risk === 'exec' ? 'always' : a === 'y' || a === 'yes' || a === 'e' || a === 'evet';
  };
}
function logEvents(root) {
  const dir = path.join(root, '.clarity', 'agent'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `session-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
  return (e) => {
    const line = { at: new Date().toISOString(), type: e.type, ...(e.text ? { text: e.text } : {}), ...(e.call ? { tool: e.call.name, args: e.call.args } : {}), ...(e.result ? { error: !!e.result.error, result: String(e.result.text).slice(0, 2000) } : {}), ...(e.usage ? { usage: e.usage } : {}) };
    fs.appendFileSync(file, JSON.stringify(line) + '\n');
  };
}

// The agent in a window: a server on this computer alone, and a page (app.js). It stays until Ctrl+C.
async function cmdApp(args) {
  const { startApp } = await import('./app.js');
  let app;
  try { app = await startApp({ root: process.cwd(), model: flag(args, 'model') ?? null, mode: flag(args, 'mode') ?? 'ask', port: Number(flag(args, 'port', 0)) || 0, open: !args.includes('--no-open'), options: { allow: flags(args, 'allow') } }); }
  catch (e) { errOut(e.message); return 1; }
  out(`${c.bold}Clarity Agent${c.reset} ${c.dim}in a window · ${process.cwd()}${c.reset}`);
  out(`${app.shown?.window ? 'Opened as a window.' : app.shown ? 'Opened in your browser.' : 'Open this address:'} ${c.cyan}${app.url}${c.reset}`);
  out(`${c.dim}The address works on this computer only, and only while this runs. Ctrl+C closes it.${c.reset}`);
  await new Promise((done) => process.once('SIGINT', done));
  await app.close();
  return 0;
}

// One task with nobody there (headless.js).
async function cmdHeadless(args) {
  const { runHeadless } = await import('./headless.js');
  const file = flag(args, 'task-file');
  let task = words(args, ['model', 'mode', 'allow', 'max-steps', 'summary', 'task-file']).join(' ').trim();
  if (file) { try { task = fs.readFileSync(file, 'utf8'); } catch (e) { errOut(`The task file cannot be read: ${e.message}`); return 1; } }
  else if (!task && !process.stdin.isTTY) task = fs.readFileSync(0, 'utf8');
  const r = await runHeadless({ root: process.cwd(), task, model: flag(args, 'model'), mode: flag(args, 'mode') ?? 'ask', allow: flags(args, 'allow'), yes: args.includes('--yes'), json: args.includes('--json'), strict: args.includes('--strict'), maxSteps: Number(flag(args, 'max-steps', 0)) || undefined, summary: flag(args, 'summary') ?? null });
  if (!args.includes('--json')) out(`${c.dim}${r.state} · ${r.steps} step${r.steps === 1 ? '' : 's'} · ${r.changed.length} file${r.changed.length === 1 ? '' : 's'} changed${r.refused.length ? ` · ${r.refused.length} refused (nobody to ask)` : ''}${c.reset}`);
  return r.code;
}

// A pipeline job that runs the agent (ci.js): printed, or written where the pipeline looks for it.
async function cmdCi(args) {
  const { githubWorkflow, gitlabJob, CI_FILES } = await import('./ci.js'), where = args[0];
  if (!CI_FILES[where]) { errOut('clarity agent ci github | gitlab  [--schedule "0 6 * * 1" --task "…"] [--model provider:model] [--key-env NAME] [--write]'); return 1; }
  const schedule = flag(args, 'schedule') ?? null, task = flag(args, 'task') ?? '';
  if (schedule) { try { (await import('./schedule.js')).parseCron(schedule); } catch (e) { errOut(e.message); return 1; } if (!task) { errOut('A schedule needs --task: what to do when its time comes.'); return 1; } }
  const options = { schedule, task, model: flag(args, 'model') ?? '', keyEnv: flag(args, 'key-env') ?? 'ANTHROPIC_API_KEY', allow: flags(args, 'allow').length ? flags(args, 'allow') : ['npm test'] };
  const text = where === 'github' ? githubWorkflow(options) : gitlabJob(options);
  if (!args.includes('--write')) { out(text); return 0; }
  const file = path.join(process.cwd(), CI_FILES[where]);
  if (fs.existsSync(file) && !args.includes('--force')) { errOut(`${CI_FILES[where]} is there already (--force writes over it).`); return 1; }
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text);
  out(`Wrote ${CI_FILES[where]}. ${where === 'github' ? `Add the secret ${options.keyEnv} to the repository (Settings → Secrets and variables → Actions).` : `Include it from .gitlab-ci.yml, and add the variables ${options.keyEnv} and CLARITY_PUSH_TOKEN (masked).`}`);
  return 0;
}

// Tasks at set times (schedule.js).
async function cmdSchedule(args) {
  const { schedules, serveSchedules } = await import('./schedule.js'), root = process.cwd(), store = schedules({ root }), sub = args[0];
  try {
    if (sub === 'add') {
      const [cron, ...rest] = words(args.slice(1), ['model', 'mode', 'allow']);
      const e = store.add({ cron, task: rest.join(' '), model: flag(args, 'model') ?? null, mode: flag(args, 'mode') ?? 'edits', allow: flags(args, 'allow') });
      out(`Schedule ${e.id}: "${e.cron}" → ${e.task}\n${c.dim}next: ${new Date(store.list().find((x) => x.id === e.id).next).toLocaleString()} · it runs while "clarity agent schedule run" does, or when "clarity agent schedule due" is called${c.reset}`);
      return 0;
    }
    if (sub === 'list' || !sub) { const list = store.list(); if (!list.length) out('No schedules. clarity agent schedule add "0 7 * * 1-5" "what to do"'); for (const e of list) out(`${e.id}  ${e.cron.padEnd(14)} ${e.mode.padEnd(5)} next ${e.next ? new Date(e.next).toLocaleString() : 'never'}${e.last ? ` · last ${e.state}` : ''}\n   ${e.task}`); return 0; }
    if (sub === 'remove') { if (!store.remove(args[1])) { errOut(`No schedule ${args[1]}.`); return 1; } out(`Removed schedule ${args[1]}.`); return 0; }
    if (sub === 'due') { const done = await serveSchedules({ root, once: true, log: out }); if (!done.length) out('Nothing is due.'); return done.some((d) => d.code === 1) ? 1 : 0; }
    if (sub === 'run') {
      out(`${c.bold}Clarity Agent${c.reset} ${c.dim}schedules of ${root} · Ctrl+C stops${c.reset}`);
      const stop = new AbortController(); process.once('SIGINT', () => { stop.abort(); process.exit(0); });
      await serveSchedules({ root, signal: stop.signal, log: out });
      return 0;
    }
  } catch (e) { errOut(e.message); return 1; }
  errOut('clarity agent schedule add "<cron>" "<task>" [--mode edits|auto] [--allow "npm test"] | list | remove <id> | run | due');
  return 1;
}

// The agent in a team's chat (chat.js).
async function cmdChat(args) {
  const root = process.cwd(), sub = args[0], file = path.join(root, '.clarity', 'agent.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
  if (sub === 'allow' || sub === 'deny') {
    const platform = args[1], user = args[2];
    if (!CHAT_PLATFORMS.includes(platform) || !user) { errOut(`clarity agent chat ${sub} <${CHAT_PLATFORMS.join('|')}> <user id>`); return 1; }
    const cfg = read(), chat = cfg.chat ?? {}, list = new Set((chat[platform]?.allow ?? []).map(String));
    if (sub === 'allow') list.add(String(user)); else list.delete(String(user));
    cfg.chat = { ...chat, [platform]: { ...(chat[platform] ?? {}), allow: [...list] } };
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
    out(`${platform}: ${list.size ? [...list].join(', ') : 'nobody'} may talk to the agent of this project.`);
    return 0;
  }
  const keys = keyStore({ envName: envNameOf }), config = loadConfig({ root }).chat ?? {}, adapters = chatAdapters({ keys, config, log: (l) => out(`${c.dim}${l}${c.reset}`) });
  if (sub === 'discord-register') { if (!adapters.discord || !config.discord?.appId) { errOut('Discord needs its bot token (clarity keys set discord-bot) and, in .clarity/agent.json, "chat": { "discord": { "appId": "…", "publicKey": "…" } }.'); return 1; } try { await adapters.discord.register(); out('Discord knows the command: /clarity task:<what to do>'); return 0; } catch (e) { errOut(e.message); return 1; } }
  if (!Object.keys(adapters).length) { errOut('No chat service has its keys yet. Telegram: clarity keys set telegram-bot · Slack: slack-bot and slack-signing · Discord: discord-bot (and its public key in .clarity/agent.json) · Linear: linear and linear-webhook'); return 1; }
  const allow = Object.fromEntries(CHAT_PLATFORMS.map((p) => [p, config[p]?.allow ?? []]));
  let app;
  try { app = await serveChat({ root, adapters, allow, mode: flag(args, 'mode') ?? 'ask', port: Number(flag(args, 'port', 8787)), host: flag(args, 'host') ?? '127.0.0.1', log: (l) => out(`${c.dim}${l}${c.reset}`) }); }
  catch (e) { errOut(e.message); return 1; }
  out(`${c.bold}Clarity Agent${c.reset} ${c.dim}in chat · ${root}${c.reset}`);
  for (const p of Object.keys(adapters)) out(`${allow[p].length ? c.green + '●' : c.yellow + '○'}${c.reset} ${p.padEnd(9)}${allow[p].length ? `${allow[p].length} may talk to it` : `nobody may talk to it yet: clarity agent chat allow ${p} <user id>`}`);
  if (app.url) {
    out(`${c.dim}Listening on ${app.url} (this computer; a tunnel or a reverse proxy brings the services' requests here). Give each service its address:${c.reset}`);
    if (adapters.slack) out(`  Slack     Event Subscriptions → <public address>/slack/events · Interactivity → <public address>/slack/actions`);
    if (adapters.discord) out(`  Discord   Interactions Endpoint URL → <public address>/discord/interactions (then: clarity agent chat discord-register)`);
    if (adapters.linear) out(`  Linear    Webhooks → <public address>/linear/webhook (Comments)`);
  }
  out(`${c.dim}Ctrl+C stops it.${c.reset}`);
  await new Promise((done) => process.once('SIGINT', done));
  await app.close();
  return 0;
}

async function cmdAgent(args) {
  if (args[0] === 'app') return cmdApp(args.slice(1));
  if (args[0] === 'chat') return cmdChat(args.slice(1));
  if (args[0] === 'ci') return cmdCi(args.slice(1));
  if (args[0] === 'schedule') return cmdSchedule(args.slice(1));
  if (args.includes('--headless') || args.includes('--json')) return cmdHeadless(args);
  const root = process.cwd(), prompt = words(args, ['model', 'mode', 'allow']).join(' ').trim();
  const rl = process.stdin.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
  const log = logEvents(root);
  const show = (e) => {
    log(e);
    if (e.type === 'text') out(`\n${e.text}\n`);
    else if (e.type === 'tool') out(`${c.dim}· ${e.summary}${c.reset}`);
    else if (e.type === 'result' && e.result.error) out(`${c.dim}  ↳ ${String(e.result.text).split('\n')[0].slice(0, 160)}${c.reset}`);
    if (e.type === 'result' && e.checkpoint?.files.length) out(`${c.dim}  ± ${e.checkpoint.files.map((f) => `${f.path} ${c.green}+${f.added}${c.dim} ${c.red}−${f.removed}${c.dim}`).join(', ')}${e.checkpoint.id ? `  (checkpoint ${e.checkpoint.id})` : ''}${c.reset}`);
  };
  let agent;
  try { agent = await createAgent({ root, model: flag(args, 'model'), mode: flag(args, 'mode'), allow: flags(args, 'allow'), ask: asker(rl, { yes: args.includes('--yes') }), on: show }); }
  catch (e) { errOut(e.message); rl?.close(); return 1; }
  out(`${c.bold}Clarity Agent${c.reset} ${c.dim}${agent.model} · ${agent.policy.mode} · ${root}${c.reset}`);
  for (const n of agent.mcpNotes ?? []) out(`${c.yellow}MCP ${n}${c.reset}`);
  let ctl = null;
  process.on('SIGINT', () => { if (ctl) { ctl.abort(new Error('Stopped.')); ctl = null; out(`${c.dim}(stopped)${c.reset}`); } else { rl?.close(); process.exit(130); } });
  const once = async (text) => {
    ctl = new AbortController();
    try { const r = await agent.run(text, { signal: ctl.signal }); out(`${c.dim}${r.steps} step${r.steps === 1 ? '' : 's'} · ${r.total.input + r.total.output} tokens this session${c.reset}`); }
    catch (e) { errOut(e.message); }
    finally { ctl = null; }
  };
  if (prompt) { await once(prompt); rl?.close(); await agent.close?.(); return 0; }
  if (!rl) { errOut('Say what to do: clarity agent "…" (there is no terminal to talk in).'); return 1; }
  out(`${c.dim}Say what to build or change. /help for commands, /exit to leave.${c.reset}`);
  for (;;) {
    const line = (await question(rl, `${c.cyan}›${c.reset} `)).trim();
    if (!line) continue;
    if (line === '/exit' || line === '/quit') break;
    if (line === '/help') { out('/changes  what each step changed\n/diff <n>  a checkpoint\'s diff\n/undo [n]  put the files back as before checkpoint n (the last one)\n/cost  what was spent today and this month\n/mode ask|edits|auto\n/clear  forget the conversation\n/exit'); continue; }
    if (line === '/changes') { const list = agent.checkpoints?.list() ?? []; out(list.length ? list.map((k) => `${k.id}  ${k.label}  ${k.files.map((f) => `${f.path} +${f.added} −${f.removed}`).join(', ')}`).join('\n') : 'Nothing changed yet.'); continue; }
    if (line.startsWith('/diff')) { const k = agent.checkpoints?.get(Number(line.split(/\s+/)[1])); out(k ? k.files.map((f) => f.diff).join('\n') : 'Which checkpoint? /changes lists them.'); continue; }
    if (line.startsWith('/undo')) {
      const list = agent.checkpoints?.list() ?? [], id = Number(line.split(/\s+/)[1]) || list.at(-1)?.id;
      if (!id) { out('Nothing to undo.'); continue; }
      let r = agent.checkpoints.undo(id);
      if (!r.done && r.conflicts.length && /^(y|yes|e|evet)$/i.test((await question(rl, `${c.yellow}?${c.reset} You changed ${r.conflicts.join(', ')} since. Undo anyway, and lose that? [y/n] `)).trim())) r = agent.checkpoints.undo(id, { force: true });
      if (r.done) { out(`Put back: ${r.restored.join(', ')}`); agent.messages.push({ role: 'user', content: `(I undid your changes to ${r.restored.join(', ')}; read them again before changing them.)` }, { role: 'assistant', content: 'Understood.' }); }
      else out('Not undone.');
      continue;
    }
    if (line === '/cost') { out(`today ${usd(agent.ledger.today())} of ${usd(agent.ledger.limits.daily)} · this month ${usd(agent.ledger.thisMonth())} of ${usd(agent.ledger.limits.monthly)}`); continue; }
    if (line.startsWith('/mode')) { const m = line.split(/\s+/)[1]; if (['ask', 'edits', 'auto'].includes(m)) { agent.policy.mode = m; out(`mode: ${m}`); } else out('mode: ask | edits | auto'); continue; }
    if (line === '/clear') { agent.messages.length = 0; out('(forgotten)'); continue; }
    await once(line);
  }
  rl.close();
  await agent.close?.();
  return 0;
}

async function cmdDream(args) {
  const root = process.cwd(), idea = words(args, ['mode', 'dir', 'model']).join(' ').trim();
  if (!idea) { errOut('Say the idea: clarity dream "a booking app for hairdressers"'); return 1; }
  const yes = args.includes('--yes'), rl = !yes && process.stdin.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
  let agent;
  try { agent = await createAgent({ root, model: flag(args, 'model') }); } catch (e) { errOut(e.message); rl?.close(); return 1; }
  const STEPS = { listen: 'Reading the idea', ask: 'Questions', originate: 'Three concepts', design: 'The design', style: 'The style guide', assets: 'The assets', write: 'Writing the files' };
  try {
    const r = await agent.dream(idea, {
      mode: flag(args, 'mode'), dir: flag(args, 'dir', '.'),
      on: (s) => out(`${c.dim}· ${STEPS[s]}…${c.reset}`),
      answer: rl ? async (qs) => { const a = {}; for (const q of qs) { out(`\n${c.bold}${q.question}${c.reset}`); (q.options ?? []).forEach((o, i) => out(`  ${i + 1}. ${o}`)); const x = (await question(rl, `${c.dim}a number, your own words, or Enter for "you decide": ${c.reset}`)).trim(); a[q.id] = /^\d+$/.test(x) ? q.options?.[Number(x) - 1] ?? x : x || 'you decide'; } return a; } : undefined,
      choose: rl ? async (cs) => { out(''); cs.forEach((x, i) => out(`${c.bold}${i + 1}. ${x.name}${c.reset} — ${x.hook}\n   ${c.dim}${x.look}${c.reset}`)); const x = (await question(rl, `${c.dim}which one (1–${cs.length}): ${c.reset}`)).trim(); return Math.max(0, (Number(x) || 1) - 1); } : undefined,
    });
    out(`\n${c.green}${r.design.title ?? r.chosen.name}${c.reset} (${r.mode}) — ${r.files.join(', ')}`);
    out(`${r.assets.length} assets listed. Next: clarity agent "Build the first version from dream.md"`);
  } catch (e) { errOut(e.message); rl?.close(); return 1; }
  rl?.close();
  return 0;
}

async function cmdGen(args) {
  const root = process.cwd(), env = process.env, config = loadConfig({ root }), keys = keyStore({ env, envName: envNameOf });
  const gen = generator({ root, keys, ledger: ledger({ env, limits: config.limits }), config: config.connectors, onProgress: () => process.stdout.write('.') });
  if (args.includes('--list') || !args.length) {
    for (const a of gen.available()) out(`${a.ready ? c.green + '●' : c.dim + '○'}${c.reset} ${a.id.padEnd(16)} ${a.kinds.join(', ').padEnd(44)} ${c.dim}${a.local ? 'this computer' : a.ready ? 'key set' : 'clarity keys set ' + a.id}${c.reset}`);
    return 0;
  }
  const [kind, ...rest] = words(args, ['via', 'model', 'out', 'aspect', 'seconds', 'voice', 'negative']), prompt = rest.join(' ');
  const req = { kind, prompt, via: flag(args, 'via'), model: flag(args, 'model'), out: flag(args, 'out'), aspect: flag(args, 'aspect'), seconds: flag(args, 'seconds') ? Number(flag(args, 'seconds')) : undefined, voice: flag(args, 'voice'), negative: flag(args, 'negative') };
  try {
    const q = gen.quote(req);
    if (q.refuse) { errOut(q.refuse); return 1; }
    if (!args.includes('--yes') && q.usd !== 0) {
      if (!process.stdin.isTTY) { errOut(`This costs money (${q.usd != null ? 'about ' + usd(q.usd) : 'priced by ' + q.name}). Run again with --yes.`); return 1; }
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      const ok = await asker(rl)({ summary: `make ${kind} with ${q.name}`, risk: 'spend', usd: q.usd, note: q.note }); rl.close();
      if (!ok) return 1;
    }
    const r = await gen.make(req);
    out(`\n${c.green}${r.cached ? 'From the cache' : 'Made'}${c.reset}: ${r.files.join(', ')}${r.usd != null ? ` (${usd(r.usd)})` : ''}`);
    return 0;
  } catch (e) { errOut(e.message); return 1; }
}

async function cmdKeys(args) {
  const env = process.env, keys = keyStore({ env, envName: envNameOf }), [sub = 'list', id, value] = words(args, ['daily', 'monthly']);
  const ids = [...new Set([...Object.keys(PROVIDERS).filter((k) => !PROVIDERS[k].local), ...ADAPTERS.filter((a) => !a.local).map((a) => a.id), ...Object.keys(TARGETS).filter((k) => TARGETS[k].keyEnv), ...Object.keys(CHAT_KEYS)])];
  if (sub === 'list') { for (const k of keys.list(ids)) out(`${k.set ? c.green + '●' : c.dim + '○'}${c.reset} ${k.id.padEnd(16)} ${k.set ? `${k.masked}  ${c.dim}${k.where}${c.reset}` : `${c.dim}${envNameOf(k.id) ? '$' + [envNameOf(k.id)].flat()[0] + ' or ' : ''}clarity keys set ${k.id}${c.reset}`}`); return 0; }
  if (sub === 'set') {
    if (!id || !ids.includes(id)) { errOut(`Which one? ${ids.join(', ')}`); return 1; }
    let v = value;
    if (!v) { if (!process.stdin.isTTY) { errOut('Give the key after the name, or run this in a terminal.'); return 1; } const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl._writeToOutput = (s) => { if (s.includes('key for')) process.stdout.write(s); }; v = (await question(rl, `The key for ${id}${ADAPTERS.find((a) => a.id === id)?.keyHint ? ` (${ADAPTERS.find((a) => a.id === id).keyHint})` : ''}: `)).trim(); rl.close(); out(''); }
    const where = keys.set(id, v); out(`Saved the key for ${id} (${mask(v)}) in ${where}.`); return 0;
  }
  if (sub === 'remove') { keys.remove(id); out(`Removed the key for ${id}.`); return 0; }
  if (sub === 'limits') {
    const cfg = loadConfig({ env }), lim = { ...cfg.limits };
    if (flag(args, 'daily')) lim.daily = Number(flag(args, 'daily'));
    if (flag(args, 'monthly')) lim.monthly = Number(flag(args, 'monthly'));
    if (flag(args, 'daily') || flag(args, 'monthly')) saveUserConfig({ limits: lim });
    const book = ledger({ env, limits: lim });
    out(`Limits: ${usd(book.limits.daily)} a day, ${usd(book.limits.monthly)} a month. Spent: ${usd(book.today())} today, ${usd(book.thisMonth())} this month.`);
    return 0;
  }
  errOut('clarity keys list | set <id> [key] | remove <id> | limits [--daily n] [--monthly n]'); return 1;
}

async function cmdModels(args) {
  const [spec] = words(args); if (!spec) { out(Object.entries(PROVIDERS).map(([k, p]) => `${k.padEnd(10)} ${p.name}${p.local ? '' : `  ${c.dim}$${p.keyEnv}${c.reset}`}`).join('\n')); return 0; }
  const { id } = parseModel(spec), keys = keyStore({ envName: envNameOf });
  if (PROVIDERS[parseModel(id).id]?.noModelList) { out(`${PROVIDERS[parseModel(id).id].name} has no model list on this address: see its model cards.`); return 0; }
  try { const list = await provider(id, { key: providerKey(parseModel(id).id, keys), ...(loadConfig({ root: process.cwd() }).providers?.[parseModel(id).id] ?? {}) }).models(); out(list.sort().join('\n') || '(none)'); return 0; } catch (e) { errOut(e.message); return 1; }
}

async function cmdShip(args) {
  const root = process.cwd(), env = process.env, config = loadConfig({ root }), keys = keyStore({ env, envName: envNameOf });
  const [target] = words(args, ['dir', 'site', 'project', 'domain', 'game', 'channel', 'branch', 'host', 'path', 'app', 'user', 'vdf', 'aab', 'package', 'jsonKey', 'ipa', 'apiKey', 'issuer', 'appId', 'apk', 'service', 'remote', 'track', 'platform']);
  if (!target) { for (const [k, t] of Object.entries(TARGETS)) out(`${k.padEnd(14)} ${t.name}${t.keyEnv ? `  ${c.dim}${keys.get(k) || env[t.keyEnv] ? 'key set' : `$${t.keyEnv} or clarity keys set ${k}`}${c.reset}` : `  ${c.dim}${t.note ?? ''}${c.reset}`}`); return 0; }
  const s = shipper({ root, keys, config: config.ship, env });
  const a = { target, dir: flag(args, 'dir') };
  for (const k of ['site', 'project', 'domain', 'game', 'channel', 'branch', 'host', 'path', 'app', 'user', 'vdf', 'aab', 'package', 'jsonKey', 'ipa', 'apiKey', 'issuer', 'appId', 'apk', 'service', 'remote', 'track', 'platform']) a[k] = flag(args, k);
  for (const k of Object.keys(a)) if (a[k] === undefined) delete a[k];
  try {
    const p = s.plan(a);
    out(`${c.bold}${p.name}${c.reset}: ${p.command}${p.note ? `  ${c.dim}(${p.note})${c.reset}` : ''}`);
    if (p.missing.length) { errOut(`Missing: ${p.missing.join('; ')}`); return 1; }
    if (!p.keySet) out(`${c.yellow}No key for ${p.name}: its tool may ask you to sign in. (clarity keys set ${target})${c.reset}`);
    if (args.includes('--dry')) return 0;
    if (!args.includes('--yes')) {
      if (!process.stdin.isTTY) { errOut('Publishing is asked first. Run again with --yes.'); return 1; }
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      const ok = /^y/i.test((await question(rl, `Publish ${p.dir} to ${p.name}? [y/N] `)).trim()); rl.close();
      if (!ok) return 1;
    }
    const r = await s.ship(a, { onOutput: (t) => process.stdout.write(`${c.dim}${t}${c.reset}`) });
    out(r.ok ? `\n${c.green}Published${c.reset}${r.url ? `: ${r.url}` : ''}` : `\n${c.red}${p.name} stopped with code ${r.code}.${c.reset}`);
    return r.ok ? 0 : 1;
  } catch (e) { errOut(e.message); return 1; }
}

/** The entry: argv after the program name. → exit code */
export async function main(argv = process.argv.slice(2)) {
  const [cmd, ...args] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { out(USAGE); return 0; }
  if (cmd === '--version' || cmd === 'version') { out(VERSION); return 0; }
  if (cmd === 'agent') return cmdAgent(args);
  if (cmd === 'dream') return cmdDream(args);
  if (cmd === 'gen') return cmdGen(args);
  if (cmd === 'keys') return cmdKeys(args);
  if (cmd === 'models') return cmdModels(args);
  if (cmd === 'ship') return cmdShip(args);
  return cmdAgent(argv);   // clarity-agent "do this"
}

const self = fileURLToPath(import.meta.url);
let direct = false; try { direct = !!process.argv[1] && fs.realpathSync(process.argv[1]) === self; } catch { /* not a file */ }
if (direct) main().then((code) => process.exit(code ?? 0));
void chooseModel;
