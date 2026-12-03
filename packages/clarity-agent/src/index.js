// @clarity-js/agent — Clarity Agent: an open-source coding agent for Clarity.js, on the user's own model.
//
//   import { createAgent } from '@clarity-js/agent'
//   const agent = await createAgent({ root: '.', model: 'anthropic:claude-sonnet-5-5', ask: async (q) => confirm(q.summary) })
//   const r = await agent.run('Add a booking page with a calendar and a form')
//
// The pieces are exported too: the providers, the loop and its tools, the policy, the keys, the budget, the
// connectors and Dream Engine.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { provider, PROVIDERS, parseModel } from './providers.js';
import { runAgent, systemPrompt } from './loop.js';
import { CORE_TOOLS, policy } from './tools.js';
import { clarityTools } from './clarity.js';
import { keyStore, configDir } from './keys.js';
import { ledger } from './budget.js';
import { generator, assetTool, ADAPTERS, KINDS } from './connectors/index.js';
import { shipper, shipTool, TARGETS } from './ship.js';
import { integrationTool } from './integrations.js';
import { mcpTools } from './mcp-client.js';
import { dream } from './dream.js';
import { createCheckpoints } from './checkpoints.js';
import { CHAT_KEYS } from './chat.js';

export const VERSION = '0.2.0';

/** The settings: ~/.config/clarity/agent.json under the project's .clarity/agent.json. */
export function loadConfig({ root = process.cwd(), env = process.env } = {}) {
  const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
  const user = read(path.join(configDir(env), 'agent.json')), project = read(path.join(root, '.clarity', 'agent.json'));
  return { ...user, ...project, connectors: { ...(user.connectors ?? {}), ...(project.connectors ?? {}) }, limits: { ...(user.limits ?? {}), ...(project.limits ?? {}) } };
}
export function saveUserConfig(patch, { env = process.env } = {}) {
  const f = path.join(configDir(env), 'agent.json'); let cur = {};
  try { cur = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* new */ }
  const next = { ...cur, ...patch };
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(next, null, 2) + '\n');
  return next;
}

/** Which environment variable holds a provider's or a connector's key. */
export const envNameOf = (id) => {
  const a = ADAPTERS.find((x) => x.id === id), first = PROVIDERS[id]?.keyEnv ?? a?.keyEnv ?? TARGETS[id]?.keyEnv ?? CHAT_KEYS[id] ?? null;
  return a?.keyEnvAlt ? [first, ...a.keyEnvAlt] : first;
};

/** A provider's key from the store, or for Vertex a short-lived token from its own tool (gcloud). */
export function providerKey(id, keys, run = (cmd) => execFileSync(cmd[0], cmd.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 }).trim()) {
  const got = keys.get(id);
  if (got) return got;
  const cmd = PROVIDERS[id]?.keyCommand;
  if (!cmd) return null;
  try { return run(cmd) || null; } catch { return null; }
}

/** The model to use: given, configured, or the first provider with a key (a local server last). */
export function chooseModel({ given, config = {}, keys, env = process.env } = {}) {
  const spec = given ?? env.CLARITY_MODEL ?? config.model;
  if (spec) { const m = parseModel(spec); return { ...m, spec }; }
  for (const id of ['anthropic', 'openai', 'gemini', 'deepseek', 'moonshot', 'minimax', 'qwen', 'zhipu', 'mistral', 'xai', 'meta', 'groq', 'together', 'fireworks', 'cerebras', 'deepinfra', 'nvidia', 'ollama-cloud', 'cohere', 'byteplus', 'azure', 'bedrock', 'vertex']) {
    if (keys.get(id)) return { id, model: PROVIDERS[id].model ?? null, spec: id };
  }
  return null;
}

/** An agent for a project. */
export async function createAgent({ root = process.cwd(), model, mode, allow = [], ask = async () => false, on = () => {}, env = process.env, fetchImpl, keys = keyStore({ env, envName: envNameOf }), config = loadConfig({ root, env }), tools: extra = [], maxSteps, checkpoints } = {}) {
  root = fs.realpathSync(root);
  const chosen = chooseModel({ given: model, config, keys, env });
  if (!chosen) throw new Error('No model to talk to. Give one with --model (anthropic:claude-sonnet-5-5, deepseek:deepseek-chat, ollama:qwen3 …) and its key: clarity keys set anthropic');
  const p = provider(chosen.id, { key: providerKey(chosen.id, keys), fetchImpl, env, ...(config.providers?.[chosen.id] ?? {}) });
  const modelId = chosen.model ?? config.providers?.[chosen.id]?.model;
  if (!modelId) throw new Error(`Which ${PROVIDERS[chosen.id]?.name ?? 'custom'} model? Give it as --model ${chosen.id}:<model> (clarity models ${chosen.id} lists them).`);
  const book = ledger({ env, limits: config.limits });
  const gen = generator({ root, keys, ledger: book, config: config.connectors, fetchImpl });
  const ship = shipper({ root, keys, config: config.ship, env });
  const mcp = config.mcp && Object.keys(config.mcp).length ? await mcpTools(config.mcp, { env, fetchImpl }) : { tools: [], notes: [], close: async () => {} };
  const tools = [...CORE_TOOLS, ...(await clarityTools()), assetTool(gen), shipTool(ship), integrationTool(root), ...mcp.tools, ...extra];
  const pol = policy({ mode: mode ?? config.mode ?? 'ask', allow: [...(config.allow ?? []), ...allow] });
  const messages = [];
  const style = (() => { try { return fs.readFileSync(path.join(root, 'style.json'), 'utf8'); } catch { return null; } })();
  const dreamDoc = fs.existsSync(path.join(root, 'dream.md')) ? 'The project has a design in dream.md and its assets in assets.yaml; follow them.' : '';
  const system = systemPrompt({ root, extra: [dreamDoc, style ? `The project's style.json:\n${style}` : '', config.instructions ?? ''].filter(Boolean).join('\n\n') });
  const total = { input: 0, output: 0 };
  // what each step changes is kept, to be shown and undone (false: not kept)
  const cps = checkpoints === false ? null : checkpoints ?? createCheckpoints({ root });
  return {
    root, model: `${chosen.id}:${modelId}`, provider: p, tools, policy: pol, messages, generator: gen, shipper: ship, ledger: book, keys, mcpNotes: mcp.notes, close: mcp.close, checkpoints: cps,
    async run(prompt, { signal } = {}) {
      messages.push({ role: 'user', content: prompt });
      const r = await runAgent({ provider: p, model: modelId, system, messages, tools, policy: pol, ask, on, root, signal, checkpoints: cps, ...(maxSteps ? { maxSteps } : {}) });
      total.input += r.usage.input; total.output += r.usage.output;
      return { ...r, total: { ...total } };
    },
    async dream(idea, options = {}) { return dream({ idea, provider: p, model: modelId, root, quote: (a) => { try { return gen.quote({ kind: a.kind, prompt: a.prompt }).usd; } catch { return null; } }, ...options }); },
  };
}

export { provider, PROVIDERS, parseModel } from './providers.js';
export { runAgent, systemPrompt } from './loop.js';
export { CORE_TOOLS, policy, inside } from './tools.js';
export { clarityTools } from './clarity.js';
export { keyStore, mask, configDir } from './keys.js';
export { ledger, usd } from './budget.js';
export { generator, assetTool, ADAPTERS, KINDS } from './connectors/index.js';
export { shipper, shipTool, TARGETS, targetOf } from './ship.js';
export { INTEGRATIONS, addIntegration, integrationTool } from './integrations.js';
export { connect as mcpConnect, mcpTools } from './mcp-client.js';
export { fillUrl } from './providers.js';
export { dream, guessMode, readJSON, dreamMarkdown, assetsYaml, readAssetsYaml, MODES } from './dream.js';
export { createSession } from './session.js';
export { createCheckpoints } from './checkpoints.js';
export { lineDiff } from './diff.js';
export { runHeadless, runSummary } from './headless.js';
export { parseCron, nextRun, schedules, serveSchedules } from './schedule.js';
export { githubWorkflow, gitlabJob } from './ci.js';
export { createHub, serveChat, chatAdapters, CHAT_KEYS, CHAT_PLATFORMS } from './chat.js';
void KINDS;
