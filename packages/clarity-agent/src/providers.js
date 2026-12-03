// @clarity-js/agent — the models, from the user's own keys (BYOK). Three ways of talking cover them all:
// Anthropic's Messages API, Google's Gemini API, and the OpenAI-compatible chat API that most others
// speak (DeepSeek, Kimi, MiniMax, Qwen, GLM, Mistral, xAI, Groq, Together, Fireworks, Cerebras, DeepInfra,
// NVIDIA, Meta's Model API, Ollama's cloud, and local servers: Ollama, LM Studio, vLLM, llama.cpp, MLX, Jan).
// One shape goes in and comes out:
//
//   const p = provider('deepseek', { key })
//   const r = await p.chat({ model, system, messages, tools })
//   r.text, r.toolCalls [{ id, name, args }], r.usage { input, output }
//
// messages: { role: 'user' | 'assistant', content, toolCalls? } and { role: 'tool', toolCallId, name, content }.
// No dependencies: fetch, as in Node 18 and every browser.

/** The providers a key can be given for, and where each listens. `kind` is the way it is spoken to. */
export const PROVIDERS = {
  anthropic: { name: 'Anthropic', kind: 'anthropic', baseUrl: 'https://api.anthropic.com', keyEnv: 'ANTHROPIC_API_KEY', model: 'claude-sonnet-5-5' },
  openai: { name: 'OpenAI', kind: 'openai', baseUrl: 'https://api.openai.com/v1', keyEnv: 'OPENAI_API_KEY' },
  gemini: { name: 'Google Gemini', kind: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', keyEnv: 'GEMINI_API_KEY' },
  deepseek: { name: 'DeepSeek', kind: 'openai', baseUrl: 'https://api.deepseek.com', keyEnv: 'DEEPSEEK_API_KEY' },
  moonshot: { name: 'Kimi (Moonshot)', kind: 'openai', baseUrl: 'https://api.moonshot.ai/v1', keyEnv: 'MOONSHOT_API_KEY', aliases: ['kimi'] },
  minimax: { name: 'MiniMax', kind: 'openai', baseUrl: 'https://api.minimax.io/v1', keyEnv: 'MINIMAX_API_KEY' },
  qwen: { name: 'Qwen (Alibaba Cloud)', kind: 'openai', baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', keyEnv: 'DASHSCOPE_API_KEY', aliases: ['dashscope'] },
  zhipu: { name: 'GLM (Z.ai)', kind: 'openai', baseUrl: 'https://api.z.ai/api/paas/v4', keyEnv: 'ZAI_API_KEY', aliases: ['glm', 'zai'] },
  mistral: { name: 'Mistral', kind: 'openai', baseUrl: 'https://api.mistral.ai/v1', keyEnv: 'MISTRAL_API_KEY' },
  xai: { name: 'xAI', kind: 'openai', baseUrl: 'https://api.x.ai/v1', keyEnv: 'XAI_API_KEY', aliases: ['grok'] },
  meta: { name: 'Meta Model API (Muse)', kind: 'openai', baseUrl: 'https://api.meta.ai/v1', keyEnv: 'META_API_KEY', aliases: ['llama', 'muse'] },
  groq: { name: 'Groq', kind: 'openai', baseUrl: 'https://api.groq.com/openai/v1', keyEnv: 'GROQ_API_KEY' },
  together: { name: 'Together AI', kind: 'openai', baseUrl: 'https://api.together.ai/v1', keyEnv: 'TOGETHER_API_KEY' },
  fireworks: { name: 'Fireworks AI', kind: 'openai', baseUrl: 'https://api.fireworks.ai/inference/v1', keyEnv: 'FIREWORKS_API_KEY' },
  cerebras: { name: 'Cerebras', kind: 'openai', baseUrl: 'https://api.cerebras.ai/v1', keyEnv: 'CEREBRAS_API_KEY' },
  deepinfra: { name: 'DeepInfra', kind: 'openai', baseUrl: 'https://api.deepinfra.com/v1/openai', keyEnv: 'DEEPINFRA_API_KEY' },
  nvidia: { name: 'NVIDIA (build.nvidia.com)', kind: 'openai', baseUrl: 'https://integrate.api.nvidia.com/v1', keyEnv: 'NVIDIA_API_KEY', aliases: ['nim'] },
  'ollama-cloud': { name: 'Ollama Cloud', kind: 'openai', baseUrl: 'https://ollama.com/v1', keyEnv: 'OLLAMA_API_KEY' },
  cohere: { name: 'Cohere', kind: 'openai', baseUrl: 'https://api.cohere.ai/compatibility/v1', keyEnv: 'COHERE_API_KEY' },
  byteplus: { name: 'BytePlus ModelArk (Seed)', kind: 'openai', baseUrl: 'https://ark.{region}.bytepluses.com/api/v3', vars: { region: { env: 'ARK_REGION', default: 'ap-southeast' } }, keyEnv: 'ARK_API_KEY', aliases: ['ark', 'modelark', 'seed'] },
  // the clouds: the address names your account, so it is filled from the environment or .clarity/agent.json
  azure: { name: 'Azure OpenAI (Foundry)', kind: 'openai', baseUrl: 'https://{resource}.openai.azure.com/openai/v1', vars: { resource: { env: 'AZURE_OPENAI_RESOURCE' } }, keyEnv: 'AZURE_OPENAI_API_KEY', note: 'the model is your deployment\'s name' },
  bedrock: { name: 'Amazon Bedrock', kind: 'openai', baseUrl: 'https://bedrock-runtime.{region}.amazonaws.com/openai/v1', vars: { region: { env: 'AWS_REGION', default: 'us-east-1' } }, keyEnv: 'AWS_BEARER_TOKEN_BEDROCK', aliases: ['aws'], noModelList: true },
  vertex: { name: 'Google Vertex AI', kind: 'openai', baseUrl: 'https://aiplatform.googleapis.com/v1/projects/{project}/locations/{location}/endpoints/openapi', vars: { project: { env: 'GOOGLE_CLOUD_PROJECT' }, location: { env: 'GOOGLE_CLOUD_LOCATION', default: 'global' } }, keyEnv: 'VERTEX_ACCESS_TOKEN', keyCommand: ['gcloud', 'auth', 'print-access-token'], model: 'google/gemini-3.5-flash', aliases: ['vertex-ai', 'gcp'] },
  ollama: { name: 'Ollama (this computer)', kind: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', local: true },
  lmstudio: { name: 'LM Studio (this computer)', kind: 'openai', baseUrl: 'http://127.0.0.1:1234/v1', local: true },
  vllm: { name: 'vLLM (this computer)', kind: 'openai', baseUrl: 'http://127.0.0.1:8000/v1', local: true },
  // llama-server's README gives 9931 as its port now; older builds used 8080 (set providers.llamacpp.baseUrl)
  llamacpp: { name: 'llama.cpp server (this computer)', kind: 'openai', baseUrl: 'http://127.0.0.1:9931/v1', local: true, aliases: ['llama.cpp'] },
  mlx: { name: 'MLX (mlx_lm.server, this Mac)', kind: 'openai', baseUrl: 'http://127.0.0.1:8080/v1', local: true, aliases: ['mlx-lm'] },
  jan: { name: 'Jan (this computer)', kind: 'openai', baseUrl: 'http://127.0.0.1:1337/v1', local: true },
};

/** 'deepseek' | 'kimi' | 'anthropic:claude-sonnet-5-5' → { id, model }. A model may itself hold colons (ollama's 'qwen3:32b'). */
export function parseModel(spec = '') {
  const s = String(spec).trim(), i = s.indexOf(':');
  const head = (i < 0 ? s : s.slice(0, i)).toLowerCase(), rest = i < 0 ? '' : s.slice(i + 1);
  if (head === 'custom') return { id: 'custom', model: rest || null };
  const id = PROVIDERS[head] ? head : Object.keys(PROVIDERS).find((k) => PROVIDERS[k].aliases?.includes(head));
  if (!id) throw new Error(`Unknown provider "${head}". Known: ${Object.keys(PROVIDERS).join(', ')}, or custom (with providers.custom.baseUrl in .clarity/agent.json) for any OpenAI-compatible server.`);
  return { id, model: rest || PROVIDERS[id].model || null };
}

export class ProviderError extends Error {
  constructor(message, { status, provider, body } = {}) { super(message); this.name = 'ProviderError'; this.status = status; this.provider = provider; this.body = body; }
}

const trimSlash = (u) => String(u).replace(/\/+$/, '');
async function post(url, headers, body, { fetchImpl = globalThis.fetch, signal, provider, timeout = 300000 } = {}) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(new Error('timed out')), timeout);
  const stop = () => ctl.abort(signal.reason); signal?.addEventListener?.('abort', stop, { once: true });
  try {
    const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    const text = await res.text();
    let json = null; try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!res.ok) throw new ProviderError(`${provider}: ${res.status} ${json?.error?.message ?? json?.message ?? text.slice(0, 300)}`, { status: res.status, provider, body: json ?? text });
    return json;
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    throw new ProviderError(`${provider}: ${e?.cause?.code === 'ECONNREFUSED' ? 'nothing is listening at ' + url.replace(/\/[^/]*$/, '') + ' (is the server running?)' : e.message}`, { provider });
  } finally { clearTimeout(t); signal?.removeEventListener?.('abort', stop); }
}
async function get(url, headers, { fetchImpl = globalThis.fetch, provider } = {}) {
  const res = await fetchImpl(url, { headers });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ProviderError(`${provider}: ${res.status} ${json?.error?.message ?? ''}`, { status: res.status, provider, body: json });
  return json;
}
const parseArgs = (s) => { if (s && typeof s === 'object') return s; try { return JSON.parse(s || '{}'); } catch { return { _raw: String(s) }; } };
const asText = (c) => (typeof c === 'string' ? c : JSON.stringify(c));

// ── Anthropic ────────────────────────────────────────────────────────────────────────────────
function anthropicMessages(messages) {
  const out = [];
  const push = (role, block) => { const last = out.at(-1); if (last && last.role === role) last.content.push(block); else out.push({ role, content: [block] }); };
  for (const m of messages) {
    if (m.role === 'tool') push('user', { type: 'tool_result', tool_use_id: m.toolCallId, content: asText(m.content), ...(m.isError ? { is_error: true } : {}) });
    else if (m.role === 'assistant') {
      if (m.content) push('assistant', { type: 'text', text: asText(m.content) });
      for (const c of m.toolCalls ?? []) push('assistant', { type: 'tool_use', id: c.id, name: c.name, input: c.args ?? {} });
    } else push('user', { type: 'text', text: asText(m.content) });
  }
  return out;
}
const anthropic = (cfg, opt) => ({
  async chat({ model, system, messages, tools = [], maxTokens = 8192, temperature, signal }) {
    const body = { model, max_tokens: maxTokens, messages: anthropicMessages(messages), ...(system ? { system } : {}), ...(tools.length ? { tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema })) } : {}), ...(temperature != null ? { temperature } : {}) };
    const r = await post(`${trimSlash(cfg.baseUrl)}/v1/messages`, { 'x-api-key': opt.key ?? '', 'anthropic-version': '2023-06-01' }, body, { ...opt, signal, provider: cfg.name });
    const blocks = r?.content ?? [];
    return { text: blocks.filter((b) => b.type === 'text').map((b) => b.text).join(''), toolCalls: blocks.filter((b) => b.type === 'tool_use').map((b) => ({ id: b.id, name: b.name, args: b.input ?? {} })), usage: { input: r?.usage?.input_tokens ?? 0, output: r?.usage?.output_tokens ?? 0 }, stop: r?.stop_reason ?? null, raw: r };
  },
  async models() { const r = await get(`${trimSlash(cfg.baseUrl)}/v1/models`, { 'x-api-key': opt.key ?? '', 'anthropic-version': '2023-06-01' }, { ...opt, provider: cfg.name }); return (r?.data ?? []).map((m) => m.id); },
});

// ── OpenAI-compatible ────────────────────────────────────────────────────────────────────────
function openaiMessages(system, messages) {
  const out = system ? [{ role: 'system', content: system }] : [];
  for (const m of messages) {
    if (m.role === 'tool') out.push({ role: 'tool', tool_call_id: m.toolCallId, content: asText(m.content) });
    // a reasoning model's thinking goes back with its tool calls (DeepSeek and MiniMax ask for it)
    else if (m.role === 'assistant') out.push({ role: 'assistant', content: m.content ? asText(m.content) : null, ...(m.reasoning ? { reasoning_content: m.reasoning } : {}), ...(m.toolCalls?.length ? { tool_calls: m.toolCalls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.args ?? {}) } })) } : {}) });
    else out.push({ role: 'user', content: asText(m.content) });
  }
  return out;
}
// a model that cannot call tools natively (some local ones) is told to write a call in a fenced block
const TEXT_TOOLS = (tools) => `\n\nYou can use these tools. To use one, answer with only a fenced block:\n\`\`\`tool\n{"name": "<tool>", "args": { ... }}\n\`\`\`\nYou will get its result, then continue. Tools:\n${tools.map((t) => `- ${t.name}: ${t.description} Arguments (JSON Schema): ${JSON.stringify(t.inputSchema)}`).join('\n')}`;
export function readTextToolCalls(text) {
  const calls = [];
  for (const m of String(text ?? '').matchAll(/```tool\s*\n([\s\S]*?)```/g)) { try { const j = JSON.parse(m[1]); if (j?.name) calls.push({ id: `t${calls.length + 1}_${Date.now().toString(36)}`, name: j.name, args: j.args ?? j.arguments ?? {} }); } catch { /* not a call */ } }
  return calls;
}
const openai = (cfg, opt) => ({
  async chat({ model, system, messages, tools = [], maxTokens = 8192, temperature, signal, json = false }) {
    const textTools = tools.length && (opt.toolMode ?? cfg.toolMode) === 'text';
    // in text mode the earlier calls and results go back as words
    const msgs = textTools ? messages.map((m) => (m.role === 'tool' ? { role: 'user', content: `Result of ${m.name}:\n${asText(m.content)}` } : m.role === 'assistant' && m.toolCalls?.length ? { role: 'assistant', content: (m.content ?? '') + m.toolCalls.map((c) => `\n\`\`\`tool\n${JSON.stringify({ name: c.name, args: c.args })}\n\`\`\``).join('') } : m)) : messages;
    const body = { model, messages: openaiMessages(system ? system + (textTools ? TEXT_TOOLS(tools) : '') : textTools ? TEXT_TOOLS(tools) : null, msgs), max_tokens: maxTokens, ...(tools.length && !textTools ? { tools: tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.inputSchema } })) } : {}), ...(temperature != null ? { temperature } : {}), ...(json ? { response_format: { type: 'json_object' } } : {}) };
    const r = await post(`${trimSlash(opt.baseUrl ?? cfg.baseUrl)}/chat/completions`, opt.key ? { authorization: `Bearer ${opt.key}` } : {}, body, { ...opt, signal, provider: cfg.name });
    const msg = r?.choices?.[0]?.message ?? {};
    // some reasoning models put their thinking beside the answer; it is not the answer
    const text = typeof msg.content === 'string' ? msg.content.replace(/<think>[\s\S]*?<\/think>\s*/g, '') : Array.isArray(msg.content) ? msg.content.map((p) => p.text ?? '').join('') : '';
    const toolCalls = textTools ? readTextToolCalls(text) : (msg.tool_calls ?? []).map((c) => ({ id: c.id, name: c.function?.name, args: parseArgs(c.function?.arguments) }));
    const reasoning = typeof msg.reasoning_content === 'string' && msg.reasoning_content ? msg.reasoning_content : null;
    return { text: textTools ? text.replace(/```tool\s*\n[\s\S]*?```/g, '').trim() : text, toolCalls, ...(reasoning ? { reasoning } : {}), usage: { input: r?.usage?.prompt_tokens ?? 0, output: r?.usage?.completion_tokens ?? 0 }, stop: r?.choices?.[0]?.finish_reason ?? null, raw: r };
  },
  async models() { const r = await get(`${trimSlash(opt.baseUrl ?? cfg.baseUrl)}/models`, opt.key ? { authorization: `Bearer ${opt.key}` } : {}, { ...opt, provider: cfg.name }); return (r?.data ?? r?.models ?? []).map((m) => m.id ?? m.name); },
});

// ── Gemini ───────────────────────────────────────────────────────────────────────────────────
// its schemas are a subset of JSON Schema: no additionalProperties, $schema, default
export function geminiSchema(s) {
  if (Array.isArray(s)) return s.map(geminiSchema);
  if (!s || typeof s !== 'object') return s;
  const out = {};
  for (const [k, v] of Object.entries(s)) if (!['additionalProperties', '$schema', 'default', 'examples', '$id'].includes(k)) out[k] = typeof v === 'object' ? geminiSchema(v) : v;
  return out;
}
function geminiContents(messages) {
  const out = [];
  const push = (role, part) => { const last = out.at(-1); if (last && last.role === role) last.parts.push(part); else out.push({ role, parts: [part] }); };
  for (const m of messages) {
    if (m.role === 'tool') push('user', { functionResponse: { name: m.name, response: { content: m.content } } });
    else if (m.role === 'assistant') { if (m.content) push('model', { text: asText(m.content) }); for (const c of m.toolCalls ?? []) push('model', { functionCall: { name: c.name, args: c.args ?? {} } }); }
    else push('user', { text: asText(m.content) });
  }
  return out;
}
const gemini = (cfg, opt) => ({
  async chat({ model, system, messages, tools = [], maxTokens = 8192, temperature, signal, json = false }) {
    const body = { contents: geminiContents(messages), ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}), ...(tools.length ? { tools: [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parameters: geminiSchema(t.inputSchema) })) }] } : {}), generationConfig: { maxOutputTokens: maxTokens, ...(temperature != null ? { temperature } : {}), ...(json ? { responseMimeType: 'application/json' } : {}) } };
    const r = await post(`${trimSlash(cfg.baseUrl)}/models/${encodeURIComponent(model)}:generateContent`, { 'x-goog-api-key': opt.key ?? '' }, body, { ...opt, signal, provider: cfg.name });
    const parts = r?.candidates?.[0]?.content?.parts ?? [];
    return { text: parts.filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join(''), toolCalls: parts.filter((p) => p.functionCall).map((p, i) => ({ id: `g${i}_${Date.now().toString(36)}`, name: p.functionCall.name, args: p.functionCall.args ?? {} })), usage: { input: r?.usageMetadata?.promptTokenCount ?? 0, output: r?.usageMetadata?.candidatesTokenCount ?? 0 }, stop: r?.candidates?.[0]?.finishReason ?? null, raw: r };
  },
  async models() { const r = await get(`${trimSlash(cfg.baseUrl)}/models`, { 'x-goog-api-key': opt.key ?? '' }, { ...opt, provider: cfg.name }); return (r?.models ?? []).map((m) => String(m.name).replace(/^models\//, '')); },
});

const KINDS = { anthropic, openai, gemini };
/**
 * A provider to talk to: by id ('deepseek', 'kimi', 'ollama' …) or `custom` with a baseUrl (any OpenAI-compatible
 * server). Options: key, baseUrl (to point a known one elsewhere), toolMode ('native' | 'text'), fetchImpl, timeout.
 */
/** A preset's address with its {placeholders} filled: from options, then the environment, then the default. */
export function fillUrl(cfg, opt = {}, env = opt.env ?? process.env) {
  return String(cfg.baseUrl).replace(/\{(\w+)\}/g, (_, name) => {
    const v = cfg.vars?.[name], got = opt[name] ?? (v?.env ? env[v.env] : undefined) ?? v?.default;
    if (got === undefined || got === '') throw new Error(`${cfg.name} needs its ${name}: set ${v?.env ?? name} or "providers": { "…": { "${name}": "…" } } in .clarity/agent.json.`);
    return encodeURIComponent(got);
  });
}

export function provider(id, opt = {}) {
  const key = String(id).toLowerCase();
  if (key === 'custom' || key.startsWith('http')) {
    const baseUrl = key.startsWith('http') ? id : opt.baseUrl;
    if (!baseUrl) throw new Error('A custom provider needs its baseUrl (an OpenAI-compatible server).');
    return { id: 'custom', ...KINDS.openai({ name: baseUrl, kind: 'openai', baseUrl }, { ...opt, baseUrl }), config: { name: baseUrl, kind: 'openai', baseUrl } };
  }
  const { id: pid } = parseModel(key);
  if (pid === 'custom') return provider(opt.baseUrl ?? 'custom', opt);
  const cfg = { ...PROVIDERS[pid], ...(opt.baseUrl ? { baseUrl: opt.baseUrl } : {}) };
  cfg.baseUrl = fillUrl(cfg, opt);
  return { id: pid, ...KINDS[cfg.kind](cfg, opt), config: cfg };
}
