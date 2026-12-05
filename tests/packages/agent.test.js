// @clarity-js/agent: the providers (Anthropic, OpenAI-compatible, Gemini, and tools written as text), the loop and
// what it must ask, the folder it may not leave, the keys and the limits, every connector against a stand-in of
// its service, the generator's price, cache and ledger, Dream Engine, Clarity's own tools, and the command line.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  provider, parseModel, runAgent, CORE_TOOLS, policy, inside, keyStore, ledger, generator, assetTool, ADAPTERS,
  dream, guessMode, readJSON, assetsYaml, readAssetsYaml, clarityTools, createAgent, PROVIDERS, shipper, shipTool, TARGETS, KINDS,
  fillUrl, providerKey, INTEGRATIONS, addIntegration, integrationTool, mcpTools,
} from '../../packages/clarity-agent/src/index.js'
import { readTextToolCalls, geminiSchema } from '../../packages/clarity-agent/src/providers.js'
import { findFiles, comfyGraph } from '../../packages/clarity-agent/src/connectors/adapters.js'

process.env.CLARITY_AGENT_POLL_MS = '1'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const tmp = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-agent-')))
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
const bytes = (b, type = 'application/octet-stream') => new Response(b, { status: 200, headers: { 'content-type': type } })
// a stand-in for the network: [method path-regex handler] routes, and every call kept
function fakeFetch(routes) {
  const calls = []
  const f = async (url, init = {}) => {
    const parse = (t) => { try { return JSON.parse(t) } catch { return t } }
    const method = init.method ?? 'GET', body = init.body ? (typeof init.body === 'string' ? parse(init.body) : init.body) : undefined
    calls.push({ method, url: String(url), body, headers: init.headers ?? {} })
    for (const [m, re, h] of routes) if (m === method && re.test(String(url))) return h({ url: String(url), body, headers: init.headers ?? {}, n: calls.filter((c) => c.method === m && re.test(c.url)).length })
    return json({ error: { message: `no route for ${method} ${url}` } }, 404)
  }
  f.calls = calls
  return f
}

test('providers: a model is named provider:model; Kimi and GLM by their other names; a local model keeps its colons', () => {
  assert.deepEqual(parseModel('anthropic:claude-sonnet-5-5'), { id: 'anthropic', model: 'claude-sonnet-5-5' })
  assert.equal(parseModel('kimi:kimi-k2').id, 'moonshot')
  assert.equal(parseModel('glm').id, 'zhipu')
  assert.deepEqual(parseModel('ollama:qwen3:32b'), { id: 'ollama', model: 'qwen3:32b' })
  assert.throws(() => parseModel('nope:x'), /Unknown provider "nope"/)
  assert.ok(!('openrouter' in PROVIDERS), 'not offered')
  assert.deepEqual(parseModel('custom:my-model'), { id: 'custom', model: 'my-model' })
  assert.equal(provider('custom', { baseUrl: 'http://10.0.0.5:9000/v1' }).config.baseUrl, 'http://10.0.0.5:9000/v1', 'any OpenAI-compatible server')
  assert.ok(Object.values(PROVIDERS).filter((p) => p.local).length >= 5, 'local servers: Ollama, LM Studio, vLLM, llama.cpp, Jan')
})

test('providers: OpenAI-compatible — tools as functions, a call\'s arguments read, the result sent back as a tool message; thinking left out', async () => {
  const f = fakeFetch([['POST', /\/chat\/completions$/, ({ body, n }) => n === 1
    ? json({ choices: [{ message: { content: '<think>hmm</think>', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'list_files', arguments: '{"depth":1}' } }] }, finish_reason: 'tool_calls' }], usage: { prompt_tokens: 10, completion_tokens: 3 } })
    : json({ choices: [{ message: { content: `Seen: ${body.messages.at(-1).content}` } }], usage: { prompt_tokens: 20, completion_tokens: 4 } })]])
  const p = provider('deepseek', { key: 'sk-test', fetchImpl: f })
  const tools = [{ name: 'list_files', description: 'list', inputSchema: { type: 'object', properties: {} } }]
  const r1 = await p.chat({ model: 'deepseek-chat', system: 'sys', messages: [{ role: 'user', content: 'hi' }], tools })
  assert.equal(r1.text, '')
  assert.deepEqual(r1.toolCalls, [{ id: 'c1', name: 'list_files', args: { depth: 1 } }])
  assert.equal(f.calls[0].url, 'https://api.deepseek.com/chat/completions')
  assert.equal(f.calls[0].headers.authorization, 'Bearer sk-test')
  assert.equal(f.calls[0].body.messages[0].role, 'system')
  assert.equal(f.calls[0].body.tools[0].function.name, 'list_files')
  const r2 = await p.chat({ model: 'deepseek-chat', messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: '', toolCalls: r1.toolCalls }, { role: 'tool', toolCallId: 'c1', name: 'list_files', content: 'a.txt' }], tools })
  const sent = f.calls[1].body.messages
  assert.equal(sent[1].tool_calls[0].function.arguments, '{"depth":1}')
  assert.deepEqual({ role: sent[2].role, id: sent[2].tool_call_id }, { role: 'tool', id: 'c1' })
  assert.equal(r2.text, 'Seen: a.txt')
  assert.deepEqual(r2.usage, { input: 20, output: 4 })
  // a server that is not running says so
  await assert.rejects(provider('ollama', { fetchImpl: async () => { const e = new Error('fetch failed'); e.cause = { code: 'ECONNREFUSED' }; throw e } }).chat({ model: 'x', messages: [{ role: 'user', content: 'hi' }] }), /nothing is listening at http:\/\/127\.0\.0\.1:11434\/v1/)
})

test('providers: a model with no tool calling is told the tools in words and its fenced calls are read', async () => {
  assert.deepEqual(readTextToolCalls('ok\n```tool\n{"name":"read_file","args":{"path":"a"}}\n```').map((c) => [c.name, c.args.path]), [['read_file', 'a']])
  const f = fakeFetch([['POST', /chat\/completions/, () => json({ choices: [{ message: { content: 'Let me look.\n```tool\n{"name": "list_files", "args": {}}\n```' } }] })]])
  const r = await provider('lmstudio', { fetchImpl: f, toolMode: 'text' }).chat({ model: 'm', system: 'sys', messages: [{ role: 'user', content: 'hi' }], tools: [{ name: 'list_files', description: 'd', inputSchema: {} }] })
  assert.equal(f.calls[0].body.tools, undefined)
  assert.match(f.calls[0].body.messages[0].content, /```tool/)
  assert.equal(r.toolCalls[0].name, 'list_files')
  assert.equal(r.text, 'Let me look.')
})

test('providers: Anthropic — tool_use blocks, results gathered into one user turn; Gemini — function calls and responses, its schema subset', async () => {
  const fa = fakeFetch([['POST', /\/v1\/messages$/, () => json({ content: [{ type: 'text', text: 'Looking.' }, { type: 'tool_use', id: 'tu1', name: 'search', input: { pattern: 'x' } }], usage: { input_tokens: 7, output_tokens: 2 }, stop_reason: 'tool_use' })]])
  const a = await provider('anthropic', { key: 'k', fetchImpl: fa }).chat({ model: 'claude-sonnet-5-5', system: 's', messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: '', toolCalls: [{ id: 'a', name: 'x', args: {} }, { id: 'b', name: 'y', args: {} }] }, { role: 'tool', toolCallId: 'a', name: 'x', content: '1' }, { role: 'tool', toolCallId: 'b', name: 'y', content: '2', isError: true }], tools: [{ name: 'search', description: 'd', inputSchema: { type: 'object' } }] })
  const body = fa.calls[0].body
  assert.equal(fa.calls[0].headers['x-api-key'], 'k')
  assert.equal(body.system, 's')
  assert.equal(body.messages.length, 3, 'user, assistant, and one user turn holding both results')
  assert.deepEqual(body.messages[2].content.map((b) => [b.type, b.tool_use_id, !!b.is_error]), [['tool_result', 'a', false], ['tool_result', 'b', true]])
  assert.deepEqual([a.text, a.toolCalls[0].name, a.toolCalls[0].args.pattern, a.usage.input], ['Looking.', 'search', 'x', 7])
  const fg = fakeFetch([['POST', /:generateContent$/, () => json({ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { functionCall: { name: 'read_file', args: { path: 'a' } } }] } }], usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 1 } })]])
  const g = await provider('gemini', { key: 'g', fetchImpl: fg }).chat({ model: 'gemini-x', system: 's', messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: '', toolCalls: [{ id: '1', name: 'read_file', args: {} }] }, { role: 'tool', toolCallId: '1', name: 'read_file', content: 'text' }], tools: [{ name: 'read_file', description: 'd', inputSchema: { type: 'object', properties: { path: { type: 'string' } }, additionalProperties: false } }] })
  const gb = fg.calls[0].body
  assert.match(fg.calls[0].url, /models\/gemini-x:generateContent$/)
  assert.equal(gb.tools[0].functionDeclarations[0].parameters.additionalProperties, undefined)
  assert.deepEqual(gb.contents.map((c) => c.role), ['user', 'model', 'user'])
  assert.equal(gb.contents[2].parts[0].functionResponse.name, 'read_file')
  assert.deepEqual([g.text, g.toolCalls[0].args.path], ['', 'a'])
  assert.deepEqual(geminiSchema({ a: { default: 1, type: 'x' } }), { a: { type: 'x' } })
})

// a scripted model: each answer in turn
const scripted = (answers) => { let i = 0; const seen = []; return { seen, chat: async (req) => { seen.push(JSON.parse(JSON.stringify(req.messages))); const a = answers[Math.min(i++, answers.length - 1)]; return { text: a.text ?? '', toolCalls: a.calls ?? [], usage: { input: 1, output: 1 } } } } }

test('the loop: tools run in order, a write is asked first, a refusal goes back as the result, and nothing leaves the project', async () => {
  const root = tmp()
  fs.writeFileSync(path.join(root, 'a.txt'), 'hello world\n')
  const model = scripted([
    { calls: [{ id: '1', name: 'read_file', args: { path: 'a.txt' } }] },
    { calls: [{ id: '2', name: 'write_file', args: { path: 'b.txt', content: 'new' } }] },
    { calls: [{ id: '3', name: 'read_file', args: { path: '../outside.txt' } }] },
    { text: 'Done.' },
  ])
  const asked = [], events = []
  const r = await runAgent({ provider: model, model: 'm', messages: [{ role: 'user', content: 'go' }], root, policy: policy({ mode: 'ask' }), ask: async (q) => { asked.push(q); return false }, on: (e) => events.push(e.type) })
  assert.equal(r.text, 'Done.')
  assert.equal(asked.length, 1, 'only the write was asked')
  assert.match(asked[0].summary, /write b\.txt/)
  assert.ok(!fs.existsSync(path.join(root, 'b.txt')), 'refused: not written')
  const results = model.seen.at(-1).filter((m) => m.role === 'tool')
  assert.match(results[0].content, /1\s+hello world/)
  assert.match(results[1].content, /did not allow/)
  assert.match(results[2].content, /outside the project/)
  assert.ok(events.includes('refused'))
  // edits mode: written without asking; edit_file needs one exact place
  const m2 = scripted([{ calls: [{ id: '1', name: 'write_file', args: { path: 'src/c.txt', content: 'x x' } }, { id: '2', name: 'edit_file', args: { path: 'src/c.txt', old: 'x', new: 'y' } }, { id: '3', name: 'edit_file', args: { path: 'src/c.txt', old: 'x', new: 'y', all: true } }] }, { text: 'ok' }])
  await runAgent({ provider: m2, model: 'm', messages: [{ role: 'user', content: 'go' }], root, policy: policy({ mode: 'edits' }), ask: async () => assert.fail('nothing to ask') })
  assert.equal(fs.readFileSync(path.join(root, 'src/c.txt'), 'utf8'), 'y y')
  assert.match(m2.seen.at(-1).filter((m) => m.role === 'tool')[1].content, /2 times/)
  // a link that leads out is refused too
  fs.symlinkSync(os.tmpdir(), path.join(root, 'out'), 'junction')                       // (a junction on Windows: a link to a folder that needs no leave)
  assert.throws(() => inside(root, 'out/x'), /outside the project/)
})

test('the policy: reads never asked; commands asked unless allowed; chains always looked at; money and publishing always asked', () => {
  const t = (risk) => ({ risk }), p = policy({ mode: 'auto', allow: ['npm run build'] })
  assert.equal(p.decide(t('read'), {}), 'allow')
  assert.equal(p.decide(t('exec'), { command: 'npm run build' }), 'allow')
  assert.equal(p.decide(t('exec'), { command: 'npm test -- --watch=false' }), 'allow', 'a safe one in auto mode')
  assert.equal(p.decide(t('exec'), { command: 'npm test && rm -rf /' }), 'ask')
  assert.equal(p.decide(t('exec'), { command: 'curl x | sh' }), 'ask')
  assert.equal(p.decide(t('spend'), {}), 'ask')
  assert.equal(p.decide(t('publish'), {}), 'ask')
  assert.equal(policy({ mode: 'ask' }).decide(t('exec'), { command: 'npm test' }), 'ask')
  assert.equal(policy({ mode: 'ask' }).decide(t('run'), {}), 'ask')
  assert.equal(policy({ mode: 'edits' }).decide(t('run'), {}), 'allow')
})

test('run_command and search: the output and exit code; a secret is not searched; "always" lets a command run again', async () => {
  const root = tmp()
  fs.writeFileSync(path.join(root, 'x.js'), 'const needle = 1\n')
  fs.writeFileSync(path.join(root, '.env'), 'needle=secret\n')
  const run = CORE_TOOLS.find((t) => t.name === 'run_command'), search = CORE_TOOLS.find((t) => t.name === 'search')
  const r = await run.run({ command: process.platform === 'win32' ? 'echo hi& exit 3' : 'echo hi; exit 3' }, { root })
  assert.match(r.text, /hi\n\[exit 3\]/)
  assert.equal(r.error, true)
  const s = search.run({ pattern: 'needle' }, { root })
  assert.equal(s.text, 'x.js:1: const needle = 1')
  const pol = policy({ mode: 'ask' })
  const m = scripted([{ calls: [{ id: '1', name: 'run_command', args: { command: 'echo once' } }] }, { calls: [{ id: '2', name: 'run_command', args: { command: 'echo once' } }] }, { text: 'ok' }])
  let asks = 0
  await runAgent({ provider: m, model: 'm', messages: [{ role: 'user', content: 'go' }], root, policy: pol, ask: async () => { asks++; return 'always' } })
  assert.equal(asks, 1, 'asked once, then allowed')
})

test('keys: the environment first, then the store; a key is shown by its last four characters; the file is its owner\'s alone', () => {
  const dir = tmp(), env = { CLARITY_CONFIG_DIR: dir, CLARITY_KEYS: 'file', DEEPSEEK_API_KEY: 'sk-from-env-1234' }
  const keys = keyStore({ env, envName: (id) => ({ deepseek: 'DEEPSEEK_API_KEY', tripo: 'TRIPO_API_KEY' })[id] })
  assert.equal(keys.get('deepseek'), 'sk-from-env-1234')
  keys.set('tripo', 'tsk-secret-9876')
  assert.equal(keys.get('tripo'), 'tsk-secret-9876')
  const listed = keys.list(['deepseek', 'tripo', 'meshy'])
  assert.deepEqual(listed.map((k) => [k.id, k.set, k.masked]), [['deepseek', true, '…1234'], ['tripo', true, '…9876'], ['meshy', false, '']])
  assert.equal(listed[0].where, '$DEEPSEEK_API_KEY')
  if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(dir, 'keys.json')).mode & 0o777, 0o600)
  keys.remove('tripo')
  assert.equal(keys.get('tripo'), null)
})

test('limits: a spend that passes the day\'s, the month\'s or a connector\'s limit is refused, with what was spent', () => {
  const book = ledger({ file: path.join(tmp(), 'ledger.json'), limits: { daily: 2, monthly: 3, perConnector: { tripo: 1 } }, now: () => Date.UTC(2026, 11, 3, 12) })
  assert.equal(book.check('fal', 1.5), null)
  book.record({ connector: 'fal', usd: 1.5 })
  assert.match(book.check('fal', 1), /today's limit of \$2\.00 \(spent \$1\.50\)/)
  assert.match(book.check('tripo', 0.6), /today's limit/)
  assert.equal(book.check('tripo', 0.4), null)
  assert.match(ledger({ file: path.join(tmp(), 'l.json'), limits: { daily: 9, perConnector: { tripo: 1 } } }).check('tripo', 1.2), /\$1\.00 monthly limit for tripo/)
  assert.equal(book.check('x', 0), null, 'free is never refused')
})

// ── connectors, each against a stand-in of its service ───────────────────────────────────────
const PNG = Uint8Array.from([137, 80, 78, 71, 1, 2, 3])
const ad = (id) => ADAPTERS.find((a) => a.id === id)
const noWait = { every: 0 }
const gen1 = (id, req, fetchImpl, config = {}) => ad(id).generate(req, { key: 'KEY', fetchImpl, config, onProgress: () => {} })

test('connectors: MiniMax images (base64) and Hailuo video (task → query → file → download)', async () => {
  const f = fakeFetch([
    ['POST', /image_generation$/, ({ body }) => json({ data: { image_base64: [Buffer.from(PNG).toString('base64')] }, base_resp: { status_code: 0 }, id: 'i1', _model: body.model })],
    ['POST', /video_generation$/, () => json({ task_id: 't9', base_resp: { status_code: 0 } })],
    ['GET', /query\/video_generation\?task_id=t9/, ({ n }) => json(n < 2 ? { status: 'Processing', base_resp: { status_code: 0 } } : { status: 'Success', file_id: 77, base_resp: { status_code: 0 } })],
    ['GET', /files\/retrieve\?file_id=77/, () => json({ file: { download_url: 'https://cdn.example/v.mp4' }, base_resp: { status_code: 0 } })],
  ])
  const img = await gen1('minimax', { kind: 'image', prompt: 'a lantern', aspect: '16:9' }, f)
  assert.deepEqual([...img.files[0].bytes], [...PNG])
  assert.deepEqual([f.calls[0].body.model, f.calls[0].body.aspect_ratio, f.calls[0].headers.authorization], ['image-01', '16:9', 'Bearer KEY'])
  const realSleep = globalThis.setTimeout
  const vid = await ad('minimax').generate({ kind: 'video', prompt: 'waves', seconds: 10 }, { key: 'KEY', fetchImpl: f, config: {}, onProgress: () => {} })
  assert.equal(vid.files[0].url, 'https://cdn.example/v.mp4')
  assert.equal(f.calls.find((c) => /video_generation$/.test(c.url)).body.duration, 10)
  void realSleep; void noWait
  const bad = fakeFetch([['POST', /image_generation$/, () => json({ base_resp: { status_code: 1008, status_msg: 'insufficient balance' } })]])
  await assert.rejects(gen1('minimax', { kind: 'image', prompt: 'x' }, bad), /MiniMax: 1008 insufficient balance/)
})

test('connectors: Tripo (task, then its status until success) and Meshy (a preview, then its textures)', async () => {
  const ft = fakeFetch([
    ['POST', /v3\/generation\/text-to-model$/, ({ body }) => json({ code: 0, data: { task_id: 'tk', _p: body.prompt } })],
    ['GET', /v3\/tasks\/tk$/, ({ n }) => json(n < 2 ? { code: 0, data: { status: 'running', progress: 40 } } : { code: 0, data: { status: 'success', output: { model_url: 'https://cdn.tripo/m.glb', rendered_image_url: 'https://cdn.tripo/r.webp' }, cost_amount: 0.3, currency: 'USD', credits_consumed: 30 } })],
  ])
  const t = await gen1('tripo', { kind: 'model3d', prompt: 'a paper lantern' }, ft)
  assert.deepEqual(t.files.map((x) => [x.url, x.ext, !!x.preview]), [['https://cdn.tripo/m.glb', 'glb', false], ['https://cdn.tripo/r.webp', 'webp', true]])
  assert.equal(t.usd, 0.3)
  assert.equal(ft.calls[0].body.model, 'v3.1-20260211')
  const fm = fakeFetch([
    ['POST', /openapi\/v2\/text-to-3d$/, ({ body }) => json({ result: body.mode === 'preview' ? 'p1' : 'r1' })],
    ['GET', /text-to-3d\/p1$/, () => json({ id: 'p1', status: 'SUCCEEDED', consumed_credits: 20 })],
    ['GET', /text-to-3d\/r1$/, () => json({ id: 'r1', status: 'SUCCEEDED', consumed_credits: 10, model_urls: { glb: 'https://m.meshy/x.glb' }, thumbnail_url: 'https://m.meshy/t.png' })],
  ])
  const m = await gen1('meshy', { kind: 'model3d', prompt: 'a crate' }, fm)
  assert.equal(m.files[0].url, 'https://m.meshy/x.glb')
  assert.equal(m.meta.credits, 30)
  assert.deepEqual(fm.calls.filter((c) => c.method === 'POST').map((c) => [c.body.mode, c.body.preview_task_id ?? null]), [['preview', null], ['refine', 'p1']])
  const failing = fakeFetch([['POST', /text-to-model$/, () => json({ data: { task_id: 'z' } })], ['GET', /tasks\/z$/, () => json({ data: { status: 'failed', error_message: 'bad prompt' } })]])
  await assert.rejects(gen1('tripo', { kind: 'model3d', prompt: 'x' }, failing), /Tripo: the task failed: bad prompt/)
})

test('connectors: Higgsfield (Key id:secret, its status url, images and video), fal (the queue) and Replicate (wait, then poll)', async () => {
  const fh = fakeFetch([
    ['POST', /api\.higgsfield\.ai\/higgsfield-ai\/soul\/v2\/standard$/, () => json({ status: 'queued', request_id: 'r1', status_url: 'https://api.higgsfield.ai/requests/r1/status' })],
    ['GET', /requests\/r1\/status$/, ({ n }) => json(n < 2 ? { status: 'in_progress' } : { status: 'completed', images: [{ url: 'https://h.cdn/a.png' }] })],
  ])
  const h = await gen1('higgsfield', { kind: 'image', prompt: 'a moth', aspect: '9:16' }, fh)
  assert.equal(fh.calls[0].headers.authorization, 'Key KEY')
  assert.equal(fh.calls[0].body.aspect_ratio, '9:16')
  assert.equal(h.files[0].url, 'https://h.cdn/a.png')
  await assert.rejects(gen1('higgsfield', { kind: 'video', prompt: 'x' }, fh), /say which video model/)
  const nsfw = fakeFetch([['POST', /higgsfield/, () => json({ request_id: 'q', status_url: 'https://api.higgsfield.ai/requests/q/status' })], ['GET', /requests\/q/, () => json({ status: 'nsfw' })]])
  await assert.rejects(gen1('higgsfield', { kind: 'image', prompt: 'x' }, nsfw), /refused by its content filter/)
  const ff = fakeFetch([
    ['POST', /queue\.fal\.run\/fal-ai\/hyper3d\/rodin$/, () => json({ request_id: 'f1', status_url: 'https://queue.fal.run/fal-ai/hyper3d/requests/f1/status', response_url: 'https://queue.fal.run/fal-ai/hyper3d/requests/f1' })],
    ['GET', /requests\/f1\/status$/, () => json({ status: 'COMPLETED' })],
    ['GET', /requests\/f1$/, () => json({ model_mesh: { url: 'https://fal.media/m.glb', content_type: 'model/gltf-binary', file_name: 'm.glb' }, logs: [{ url: 'https://ignore.me' }] })],
  ])
  const fr = await gen1('fal', { kind: 'model3d', prompt: 'a chair' }, ff)
  assert.deepEqual(fr.files.map((x) => [x.url, x.ext]), [['https://fal.media/m.glb', 'glb']])
  assert.equal(fr.usd, 0.4)
  assert.equal(ff.calls[0].headers.authorization, 'Key KEY')
  const fp = fakeFetch([
    ['POST', /models\/black-forest-labs\/flux-schnell\/predictions$/, () => json({ id: 'p', status: 'starting', urls: { get: 'https://api.replicate.com/v1/predictions/p' } })],
    ['GET', /predictions\/p$/, () => json({ id: 'p', status: 'succeeded', output: ['https://replicate.delivery/a.webp'] })],
  ])
  const rp = await gen1('replicate', { kind: 'image', prompt: 'a fox' }, fp)
  assert.equal(fp.calls[0].headers.prefer, 'wait=60')
  assert.equal(rp.files[0].url, 'https://replicate.delivery/a.webp')
  assert.deepEqual(findFiles({ a: [{ url: 'https://x/1.png' }, 'https://x/2.png'], input: { url: 'https://no' } }).map((x) => x.url), ['https://x/1.png', 'https://x/2.png'])
})

test('connectors: ElevenLabs (voice by its id, sound effects with a length, music), OpenAI and Gemini images, ComfyUI on this computer', async () => {
  const fe = fakeFetch([['POST', /api\.elevenlabs\.io\/v1\//, () => bytes(Uint8Array.from([1, 2, 3]), 'audio/mpeg')]])
  const v = await gen1('elevenlabs', { kind: 'voice', prompt: 'Hello there', voice: 'VOICE1' }, fe)
  await gen1('elevenlabs', { kind: 'sfx', prompt: 'a door creaks', seconds: 99 }, fe)
  await gen1('elevenlabs', { kind: 'music', prompt: 'calm lo-fi', seconds: 30 }, fe)
  assert.deepEqual([...v.files[0].bytes], [1, 2, 3])
  assert.match(fe.calls[0].url, /text-to-speech\/VOICE1\?output_format=mp3_44100_128$/)
  assert.equal(fe.calls[0].headers['xi-api-key'], 'KEY')
  assert.equal(fe.calls[1].body.duration_seconds, 30, 'at most 30 seconds')
  assert.equal(fe.calls[2].body.music_length_ms, 30000)
  const fo = fakeFetch([['POST', /images\/generations$/, () => json({ data: [{ b64_json: Buffer.from(PNG).toString('base64') }] })]])
  const o = await gen1('openai', { kind: 'image', prompt: 'x', aspect: '9:16' }, fo)
  assert.equal(fo.calls[0].body.size, '1024x1536')
  assert.deepEqual([...o.files[0].bytes], [...PNG])
  const fg = fakeFetch([['POST', /:generateContent$/, () => json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: Buffer.from(PNG).toString('base64') } }] } }] })]])
  const g = await gen1('gemini', { kind: 'image', prompt: 'x' }, fg)
  assert.deepEqual(fg.calls[0].body.generationConfig.responseModalities, ['IMAGE'])
  assert.equal(g.files[0].ext, 'png')
  const fc = fakeFetch([
    ['GET', /object_info\/CheckpointLoaderSimple$/, () => json({ CheckpointLoaderSimple: { input: { required: { ckpt_name: [['sdxl.safetensors']] } } } })],
    ['POST', /127\.0\.0\.1:8188\/prompt$/, () => json({ prompt_id: 'cp1', node_errors: {} })],
    ['GET', /history\/cp1$/, ({ n }) => json(n < 2 ? {} : { cp1: { outputs: { 9: { images: [{ filename: 'clarity_0001.png', subfolder: '', type: 'output' }] } }, status: { status_str: 'success' } } })],
    ['GET', /\/view\?filename=clarity_0001\.png/, () => bytes(PNG, 'image/png')],
  ])
  const cu = await gen1('comfyui', { kind: 'image', prompt: 'a lighthouse' }, fc)
  const graph = fc.calls.find((c) => c.method === 'POST').body.prompt
  assert.equal(graph[4].inputs.ckpt_name, 'sdxl.safetensors', 'the first checkpoint it has')
  assert.equal(graph[6].inputs.text, 'a lighthouse')
  assert.deepEqual([...cu.files[0].bytes], [...PNG])
  assert.equal(cu.usd, 0)
  const own = fakeFetch([['POST', /prompt$/, ({ body }) => json({ prompt_id: 'w', _t: body.prompt.n.inputs.text })], ['GET', /history\/w$/, () => json({ w: { outputs: { n: { images: [{ filename: 'a.png' }] } } } })], ['GET', /view/, () => bytes(PNG, 'image/png')]])
  await gen1('comfyui', { kind: 'image', prompt: 'say "hi"' }, own, { workflow: { n: { class_type: 'CLIPTextEncode', inputs: { text: '{{prompt}}' } } } })
  assert.equal(own.calls[0].body.prompt.n.inputs.text, 'say "hi"', 'a workflow of one\'s own, with the words put in')
  assert.equal(comfyGraph({ prompt: 'p', checkpoint: 'c', seed: 1 })[3].inputs.seed, 1)
})

test('the generator: the connector picked, the price checked against the limits, the files saved and written down, the same request made once', async () => {
  const root = tmp(), dir = tmp()
  const keys = keyStore({ env: { CLARITY_CONFIG_DIR: dir, CLARITY_KEYS: 'file' } })
  keys.set('fal', 'FALKEY')
  const book = ledger({ file: path.join(dir, 'ledger.json'), limits: { daily: 1 } })
  const f = fakeFetch([
    ['POST', /queue\.fal\.run/, () => json({ request_id: 'a', status_url: 'https://queue.fal.run/x/requests/a/status', response_url: 'https://queue.fal.run/x/requests/a' })],
    ['GET', /requests\/a\/status$/, () => json({ status: 'COMPLETED' })],
    ['GET', /requests\/a$/, () => json({ model_mesh: { url: 'https://fal.media/m.glb' } })],
    ['GET', /fal\.media\/m\.glb$/, () => bytes(Uint8Array.from([9, 9]), 'model/gltf-binary')],
  ])
  const gen = generator({ root, keys, ledger: book, fetchImpl: f, config: { comfyui: { enabled: false } } })
  assert.equal(gen.pick({ kind: 'model3d' }).id, 'fal', 'the one with a key')
  assert.throws(() => generator({ root, keys: keyStore({ env: { CLARITY_CONFIG_DIR: tmp(), CLARITY_KEYS: 'file' } }), config: { comfyui: { enabled: false } } }).pick({ kind: 'voice' }), /No connector with a key makes voice\. Add one: clarity keys set <minimax\|elevenlabs\|cartesia\|fal\|replicate\|gemini\|wavespeed\|inworld\|groq\|ludo>/)
  assert.throws(() => gen.pick({ kind: 'voice', via: 'tripo' }), /Tripo \(3D models\) does not make voice/)
  assert.equal(gen.quote({ kind: 'model3d', prompt: 'x' }).usd, 0.4)
  const r = await gen.make({ kind: 'model3d', prompt: 'A Paper Lantern!' })
  assert.deepEqual(r.files, ['assets/model3d/a-paper-lantern.glb'])
  assert.deepEqual([...fs.readFileSync(path.join(root, r.files[0]))], [9, 9])
  assert.equal(book.entries().length, 1)
  assert.equal(book.entries()[0].usd, 0.4)
  const again = await gen.make({ kind: 'model3d', prompt: 'A Paper Lantern!' })
  assert.equal(again.cached, true)
  assert.equal(f.calls.filter((c) => c.method === 'POST').length, 1, 'not paid twice')
  book.record({ connector: 'fal', usd: 0.5 })
  assert.match(gen.quote({ kind: 'model3d', prompt: 'another' }).refuse, /passes today's limit of \$1\.00/)
  // through the agent: priced and asked, and a refused price never reaches the service
  const tool = assetTool(gen), asked = []
  const m = scripted([{ calls: [{ id: '1', name: 'generate_asset', args: { kind: 'model3d', prompt: 'another' } }] }, { text: 'ok' }])
  await runAgent({ provider: m, model: 'm', messages: [{ role: 'user', content: 'go' }], root, tools: [tool], policy: policy({ mode: 'auto' }), ask: async (q) => { asked.push(q); return true } })
  assert.equal(asked.length, 0, 'over the limit: refused before asking')
  assert.match(m.seen.at(-1).at(-1).content, /passes today's limit/)
  assert.equal(f.calls.filter((c) => c.method === 'POST').length, 1)
})

test('Dream Engine: idea → questions → three concepts → design, style and assets; dream.md, style.json and assets.yaml written', async () => {
  const root = tmp()
  const replies = [
    '```json\n{"mode":"app","title":"Chair Time","summary":"Bookings for hairdressers","musts":["SMS reminders"],"questions":[{"id":"q1","question":"Who pays?","options":["The salon","The client"]},{"id":"q2","question":"Phone or web?","options":["Phone","Web"]}]}\n```',
    '{"concepts":[{"name":"Chair Time","hook":"Book in two taps","look":"warm, rounded","core":"pick a time, confirm","why":"fast"},{"name":"Salon Board","hook":"The day at a glance","look":"calm","core":"calendar first","why":"for owners"},{"name":"Snip","hook":"Walk-ins too","look":"bold","core":"queue","why":"walk-ins"}]}',
    'not json at all',
    '{"title":"Chair Time","pitch":"Book a haircut in two taps.","audience":"small salons","roles":[{"name":"Client","can":"book"}],"screens":[{"name":"Times","purpose":"pick a time","parts":["calendar"]}],"data":[{"entity":"Booking","fields":[{"name":"at","type":"date"}]}],"flows":[{"name":"Book","steps":["pick","confirm"]}],"api":[{"method":"POST","path":"/api/bookings","purpose":"book","auth":"user"}],"firstMinutes":["opens the link"],"storeText":"Bookings, simply."}',
    '{"look":"warm and rounded","palette":[{"name":"Clay","hex":"#c8664a"}],"type":{"heading":"Fraunces","body":"Inter"},"promptBase":"flat warm illustration,","negative":"text, logos"}',
    '{"assets":[{"name":"logo","kind":"image","use":"header","aspect":"1:1","prompt":"a chair and scissors"},{"name":"hero","kind":"image","use":"home","aspect":"16:9","prompt":"a salon at dawn: \\"open\\""}]}',
  ]
  let i = 0
  const model = { chat: async () => ({ text: replies[i++], toolCalls: [], usage: { input: 2, output: 3 } }) }
  const steps = []
  const r = await dream({ idea: 'Kuaförler için randevu uygulaması', provider: model, model: 'm', root, answer: async (qs) => ({ [qs[0].id]: 'The salon' }), choose: async () => 0, quote: () => 0.04, on: (s) => steps.push(s) })
  assert.deepEqual(steps, ['listen', 'ask', 'originate', 'design', 'style', 'assets', 'write'])
  assert.equal(r.mode, 'app')
  assert.equal(r.concepts.length, 3)
  assert.equal(r.design.api[0].path, '/api/bookings', 'it asked again after an answer that was not JSON')
  assert.deepEqual(r.files, ['dream.md', 'style.json', 'assets.yaml'])
  const md = fs.readFileSync(path.join(root, 'dream.md'), 'utf8')
  assert.match(md, /^# Chair Time/)
  assert.match(md, /\| POST \| `\/api\/bookings` \| book \| user \|/)
  assert.match(md, /Who pays\? — The salon/)
  assert.match(md, /Phone or web\? — you decide/)
  assert.match(md, /2 assets \(assets\.yaml\); priced ones about \$0\.08/)
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'style.json'), 'utf8')).palette[0].hex, '#c8664a')
  const back = readAssetsYaml(fs.readFileSync(path.join(root, 'assets.yaml'), 'utf8'))
  assert.deepEqual(back.map((a) => [a.name, a.kind, a.aspect, a.status, a.usd]), [['logo', 'image', '1:1', 'todo', 0.04], ['hero', 'image', '16:9', 'todo', 0.04]])
  assert.equal(back[1].prompt, 'a salon at dawn: "open"')
  assert.equal(r.usage.input, 12)
  assert.equal(guessMode('A short platformer across neon rooftops'), 'game')
  assert.equal(guessMode('Bir portfolyo sitesi'), 'site')
  assert.equal(guessMode('Track my reading'), 'app')
  assert.deepEqual(readJSON('Sure! {"a": {"b": "}"}} trailing'), { a: { b: '}' } })
  assert.equal(assetsYaml([{ name: 'x', kind: 'sfx', seconds: 2 }]).includes('seconds: 2'), true)
})

test('Clarity\'s own tools: the reference, the compiler (a mistake with its line), the game engine — and @ozsarman/clarityjs/make is what clarity mcp --make uses', async () => {
  const tools = await clarityTools()
  assert.deepEqual(tools.map((t) => t.name).sort().slice(0, 4), ['clarity_docs', 'clarity_look', 'clarity_run', 'clarity_validate'])
  assert.ok(tools.find((t) => t.name === 'game_new'), 'and the game tools')
  assert.equal(tools.find((t) => t.name === 'clarity_validate').risk, 'read')
  assert.equal(tools.find((t) => t.name === 'game_new').risk, 'write')
  const root = tmp()
  fs.writeFileSync(path.join(root, 'Bad.clarity'), 'component Bad() {\n  state n = 0\n  render {\n    <button on:click={ n++ }>{ n }\n  }\n}\n')
  const v = await tools.find((t) => t.name === 'clarity_validate').run({ file: 'Bad.clarity' }, { root })
  assert.equal(v.error, true)
  assert.match(v.text, /error/)
  const d = await tools.find((t) => t.name === 'clarity_docs').run({ topic: 'server component' }, { root })
  assert.match(d.text, /server component/i)
  const kits = await tools.find((t) => t.name === 'game_kits').run({}, { root })
  assert.match(kits.text, /platformer/)
  assert.equal((await clarityTools({ importer: () => Promise.reject(new Error('not installed')) })).length, 0, 'without Clarity, none')
})

test('createAgent: the model from --model or the first key, the project\'s style and design in its instructions, a run to the end', async () => {
  const root = tmp(), dir = tmp()
  fs.writeFileSync(path.join(root, 'style.json'), '{"look":"ink and paper"}')
  fs.writeFileSync(path.join(root, 'dream.md'), '# x')
  const env = { CLARITY_CONFIG_DIR: dir, CLARITY_KEYS: 'file', MOONSHOT_API_KEY: 'mk' }
  const f = fakeFetch([['POST', /api\.moonshot\.ai\/v1\/chat\/completions$/, ({ body, n }) => json(n === 1 ? { choices: [{ message: { content: '', tool_calls: [{ id: 'x', type: 'function', function: { name: 'write_file', arguments: JSON.stringify({ path: 'hello.clarity', content: 'component Hello() { render { <p>Hi</p> } }\n' }) } }] } }] } : { choices: [{ message: { content: `Wrote it. (${body.messages.length} messages)` } }] })]])
  const agent = await createAgent({ root, env, model: 'kimi:kimi-k2', mode: 'edits', fetchImpl: f })
  assert.equal(agent.model, 'moonshot:kimi-k2')
  const sys = f.calls.length ? '' : null
  void sys
  const r = await agent.run('Make a hello component')
  assert.match(r.text, /^Wrote it/)
  assert.equal(fs.readFileSync(path.join(root, 'hello.clarity'), 'utf8').trim(), 'component Hello() { render { <p>Hi</p> } }')
  const system = f.calls[0].body.messages[0].content
  assert.match(system, /Clarity Agent/)
  assert.match(system, /ink and paper/)
  assert.match(system, /dream\.md/)
  assert.ok(f.calls[0].body.tools.some((t) => t.function.name === 'generate_asset'))
  assert.ok(f.calls[0].body.tools.some((t) => t.function.name === 'clarity_validate'))
  await assert.rejects(createAgent({ root, env: { CLARITY_CONFIG_DIR: dir, CLARITY_KEYS: 'file' } }), /No model to talk to/)
  await assert.rejects(createAgent({ root, env: { CLARITY_CONFIG_DIR: dir, CLARITY_KEYS: 'file' }, model: 'openai' }), /Which OpenAI model\?/)
})

test('the command line: clarity keys, clarity gen --list, clarity models, and clarity agent without a model says what to do', () => {
  const dir = tmp(), cwd = tmp(), env = { ...process.env, CLARITY_CONFIG_DIR: dir, CLARITY_KEYS: 'file', NO_COLOR: '1' }
  for (const k of Object.keys(env)) if (/_API_KEY$|^FAL_KEY$|^REPLICATE_API_TOKEN$|^CLARITY_MODEL$/.test(k)) delete env[k]
  const cli = (...a) => spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), ...a], { cwd, env, encoding: 'utf8' })
  let r = cli('keys', 'set', 'tripo', 'tsk-abcd-1234')
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /Saved the key for tripo \(…1234\)/)
  r = cli('keys', 'list')
  assert.match(r.stdout, /● tripo\s+…1234/)
  assert.match(r.stdout, /○ anthropic\s+\$ANTHROPIC_API_KEY or clarity keys set anthropic/)
  r = cli('gen', '--list')
  assert.match(r.stdout, /● tripo\s+model3d\s+key set/)
  assert.match(r.stdout, /comfyui\s+image, sprite, texture, video\s+this computer/)
  r = cli('models')
  assert.match(r.stdout, /moonshot\s+Kimi \(Moonshot\)/)
  r = cli('agent', 'hello')
  assert.equal(r.status, 1)
  assert.match(r.stderr, /No model to talk to/)
  r = cli('keys', 'limits', '--daily', '3')
  assert.match(r.stdout, /Limits: \$3\.00 a day/)
  r = spawnSync(process.execPath, [path.join(REPO, 'packages/clarity-agent/src/cli.js'), '--help'], { encoding: 'utf8' })
  assert.match(r.stdout, /Clarity Agent 0\.2\.0/)
})

// ── more providers, more connectors, and shipping ────────────────────────────────────────────
test('providers: the presets from the research (DeepSeek, Together, Meta, DeepInfra, NVIDIA, MLX, llama.cpp), and a reasoning model\'s thinking goes back with its tool calls', async () => {
  assert.equal(PROVIDERS.deepseek.baseUrl, 'https://api.deepseek.com')
  assert.equal(PROVIDERS.together.baseUrl, 'https://api.together.ai/v1')
  assert.equal(parseModel('llama:muse-spark-1.3').id, 'meta', 'llama is Meta\'s Model API now')
  assert.equal(PROVIDERS.meta.baseUrl, 'https://api.meta.ai/v1')
  for (const id of ['deepinfra', 'nvidia', 'ollama-cloud', 'mlx']) assert.ok(PROVIDERS[id], id)
  assert.equal(PROVIDERS.llamacpp.baseUrl, 'http://127.0.0.1:9931/v1')
  const f = fakeFetch([['POST', /chat\/completions$/, ({ n }) => json(n === 1
    ? { choices: [{ message: { content: '', reasoning_content: 'I should list the files.', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'list_files', arguments: '{}' } }] } }], usage: { prompt_tokens: 5, completion_tokens: 3 } }
    : { choices: [{ message: { content: 'Done.' } }], usage: { prompt_tokens: 7, completion_tokens: 1 } })]])
  const root = tmp(); fs.writeFileSync(path.join(root, 'a.txt'), 'x')
  const r = await runAgent({ provider: provider('minimax', { key: 'K', fetchImpl: f }), model: 'MiniMax-M3', messages: [{ role: 'user', content: 'what is here?' }], root })
  assert.equal(r.text, 'Done.')
  const second = f.calls[1].body.messages.find((m) => m.role === 'assistant')
  assert.equal(second.reasoning_content, 'I should list the files.')
  assert.equal(second.tool_calls[0].function.name, 'list_files')
})

test('connectors: FLUX.2 (BFL), Recraft (an SVG), PixelLab and Retro Diffusion (pixel art), Stability (a form), Cartesia and MiniMax (voices)', async () => {
  assert.ok(KINDS.includes('vector'))
  assert.ok(ADAPTERS.length >= 17, `${ADAPTERS.length} connectors`)
  const fb = fakeFetch([
    ['POST', /api\.bfl\.ai\/v1\/flux-2-pro-preview$/, () => json({ id: 'b1', polling_url: 'https://api.bfl.ai/v1/get_result?id=b1' })],
    ['GET', /get_result\?id=b1$/, ({ n }) => json(n < 2 ? { status: 'Pending' } : { status: 'Ready', result: { sample: 'https://delivery.bfl.ai/b1/sample.jpeg?sig=1' } })],
  ])
  const b = await gen1('bfl', { kind: 'image', prompt: 'a kite', aspect: '16:9' }, fb)
  assert.deepEqual([fb.calls[0].headers['x-key'], fb.calls[0].body.width, fb.calls[0].body.height], ['KEY', 1536, 1024])
  assert.deepEqual([b.files[0].url, b.files[0].ext], ['https://delivery.bfl.ai/b1/sample.jpeg?sig=1', 'jpeg'])
  const moderated = fakeFetch([['POST', /bfl/, () => json({ id: 'm', polling_url: 'https://api.bfl.ai/v1/get_result?id=m' })], ['GET', /get_result/, () => json({ status: 'Content Moderated' })]])
  await assert.rejects(gen1('bfl', { kind: 'image', prompt: 'x' }, moderated), /BFL: Content Moderated/)

  const fr = fakeFetch([['POST', /external\.api\.recraft\.ai\/v1\/images\/generations$/, () => json({ created: 1, credits: 2, data: [{ image_id: 'r1', url: 'https://img.recraft.ai/r1' }] })]])
  const rv = await gen1('recraft', { kind: 'vector', prompt: 'a fox logo' }, fr)
  assert.deepEqual([fr.calls[0].body.model, fr.calls[0].headers.authorization, rv.files[0].ext], ['recraftv4_1_vector', 'Bearer KEY', 'svg'])
  await gen1('recraft', { kind: 'image', prompt: 'a meadow' }, fr)
  assert.equal(fr.calls[1].body.model, undefined, 'a picture uses Recraft\'s default model')

  const fp = fakeFetch([['POST', /api\.pixellab\.ai\/v2\/create-image-pixflux$/, () => json({ image: { type: 'base64', base64: 'data:image/png;base64,' + Buffer.from(PNG).toString('base64') }, usage: { type: 'usd', usd: 0.01 } })]])
  const px = await gen1('pixellab', { kind: 'sprite', prompt: 'a knight' }, fp)
  assert.deepEqual([fp.calls[0].body.description, fp.calls[0].body.image_size, fp.calls[0].body.no_background], ['a knight', { width: 128, height: 128 }, true])
  assert.deepEqual([[...px.files[0].bytes], px.usd], [[...PNG], 0.01])

  const fd = fakeFetch([
    ['POST', /api\.retrodiffusion\.ai\/v2\/inferences$/, () => json({ task_id: 'rd1', status: 'pending' })],
    ['GET', /inferences\/tasks\/rd1$/, ({ n }) => json(n < 2 ? { status: 'processing' } : { status: 'succeeded', model: 'rd_core', balance_cost: 0.1, result: { base64_images: [Buffer.from(PNG).toString('base64')] } })],
  ])
  const rd = await gen1('retrodiffusion', { kind: 'sprite', prompt: 'a slime' }, fd)
  assert.deepEqual([fd.calls[0].headers['x-rd-token'], fd.calls[0].body.prompt_style, fd.calls[0].body.remove_bg, fd.calls[0].body.num_images], ['KEY', 'rd_core__default', true, 1])
  assert.deepEqual([rd.usd, rd.files[0].ext], [0.1, 'png'])
  assert.equal(ad('retrodiffusion').estimate({ kind: 'image' }).usd, 0.18)

  const fs2 = fakeFetch([['POST', /api\.stability\.ai\/v2beta\/stable-image\/generate\/core$/, () => bytes(PNG, 'image/png')]])
  const st = await gen1('stability', { kind: 'image', prompt: 'a lighthouse', aspect: '16:9' }, fs2)
  assert.ok(fs2.calls[0].body instanceof FormData, 'multipart, as Stability asks')
  assert.deepEqual([fs2.calls[0].body.get('prompt'), fs2.calls[0].body.get('aspect_ratio'), fs2.calls[0].body.get('negative_prompt'), fs2.calls[0].headers.accept], ['a lighthouse', '16:9', null, 'image/*'])
  assert.equal(fs2.calls[0].headers['content-type'], undefined, 'fetch writes the boundary itself')
  assert.deepEqual([...st.files[0].bytes], [...PNG])

  const fc = fakeFetch([['POST', /api\.cartesia\.ai\/tts\/bytes$/, () => bytes(Uint8Array.from([9, 9]), 'audio/mpeg')]])
  const ca = await gen1('cartesia', { kind: 'voice', prompt: 'Welcome back.' }, fc)
  assert.deepEqual([fc.calls[0].headers['cartesia-version'], fc.calls[0].body.model_id, fc.calls[0].body.transcript, fc.calls[0].body.output_format.container], ['2026-08-14', 'sonic-3.6', 'Welcome back.', 'mp3'])
  assert.deepEqual([...ca.files[0].bytes], [9, 9])

  const fm = fakeFetch([['POST', /api\.minimax\.io\/v1\/t2a_v2$/, () => json({ data: { audio: Buffer.from([1, 2, 255]).toString('hex'), status: 2 }, base_resp: { status_code: 0 } })]])
  const mv = await gen1('minimax', { kind: 'voice', prompt: 'Hello.' }, fm)
  assert.deepEqual([fm.calls[0].body.model, fm.calls[0].body.voice_setting.voice_id, fm.calls[0].body.output_format], ['speech-2.8-hd', 'English_expressive_narrator', 'hex'])
  assert.deepEqual([...mv.files[0].bytes], [1, 2, 255])
})

test('connectors: Gemini Omni video and speech (the Interactions API), and Comfy Cloud (job, then a signed link fetched without the key)', async () => {
  const MP4 = Uint8Array.from([0, 0, 0, 24, 102, 116, 121, 112])
  const fg = fakeFetch([['POST', /v1beta\/interactions$/, ({ body }) => json({ id: 'i1', steps: [{ type: 'thought' }, { type: 'model_output', content: [body.response_format.type === 'video' ? { type: 'video', mime_type: 'video/mp4', data: Buffer.from(MP4).toString('base64') } : { type: 'audio', mime_type: 'audio/wav', data: Buffer.from([82, 73, 70, 70]).toString('base64') }] }] })]])
  const v = await gen1('gemini', { kind: 'video', prompt: 'a paper boat', seconds: 30, aspect: '9:16' }, fg)
  assert.deepEqual([fg.calls[0].body.model, fg.calls[0].body.response_format.duration, fg.calls[0].body.response_format.aspect_ratio, fg.calls[0].headers['x-goog-api-key']], ['gemini-omni-1.2-flash', '15s', '9:16', 'KEY'])
  assert.deepEqual([[...v.files[0].bytes], v.files[0].ext], [[...MP4], 'mp4'])
  const a = await gen1('gemini', { kind: 'voice', prompt: 'Have a wonderful day!' }, fg)
  assert.deepEqual([fg.calls[1].body.model, fg.calls[1].body.generation_config.speech_config[0].voice, a.files[0].ext], ['gemini-3.8-flash-tts', 'Kore', 'wav'])
  const byUri = fakeFetch([
    ['POST', /interactions$/, () => json({ steps: [{ type: 'model_output', content: [{ type: 'video', mime_type: 'video/mp4', uri: 'https://generativelanguage.googleapis.com/v1beta/files/abc123' }] }] })],
    ['GET', /files\/abc123:download\?alt=media$/, () => bytes(MP4, 'video/mp4')],
  ])
  const u = await gen1('gemini', { kind: 'video', prompt: 'x' }, byUri)
  assert.deepEqual([...u.files[0].bytes], [...MP4])

  const views = []
  const fc = fakeFetch([
    ['GET', /cloud\.comfy\.org\/api\/object_info$/, () => json({ CheckpointLoaderSimple: { input: { required: { ckpt_name: [['flux1-dev.safetensors']] } } } })],
    ['POST', /cloud\.comfy\.org\/api\/prompt$/, () => json({ prompt_id: 'j1', number: 1 })],
    ['GET', /api\/jobs\/j1$/, ({ n }) => json(n < 2 ? { id: 'j1', status: 'in_progress' } : { id: 'j1', status: 'completed', outputs: { 9: { images: [{ filename: 'clarity_00001_.png', subfolder: '', type: 'output' }] } } })],
    ['GET', /api\/view\?filename=clarity_00001_\.png/, ({ headers }) => { views.push(headers); return new Response(null, { status: 302, headers: { location: 'https://storage.example/signed/clarity_00001_.png?sig=x' } }) }],
  ])
  const cc = await gen1('comfy-cloud', { kind: 'image', prompt: 'a lighthouse' }, fc)
  assert.equal(fc.calls.find((c) => c.method === 'POST').headers['x-api-key'], 'KEY')
  assert.equal(fc.calls.find((c) => c.method === 'POST').body.prompt[4].inputs.ckpt_name, 'flux1-dev.safetensors')
  assert.deepEqual(cc.files.map((x) => [x.url, x.ext]), [['https://storage.example/signed/clarity_00001_.png?sig=x', 'png']], 'the generator fetches the signed link with no key')
  assert.equal(views[0]['x-api-key'], 'KEY')
  const failed = fakeFetch([['GET', /object_info/, () => json({ CheckpointLoaderSimple: { input: { required: { ckpt_name: [['a']] } } } })], ['POST', /api\/prompt$/, () => json({ prompt_id: 'j2' })], ['GET', /jobs\/j2$/, () => json({ status: 'failed', execution_error: { exception_message: 'out of memory' } })]])
  await assert.rejects(gen1('comfy-cloud', { kind: 'image', prompt: 'x' }, failed), /Comfy Cloud: the job failed: out of memory/)
})

test('ship: the host\'s own tool, the key in its environment (never on the command line), always asked', async () => {
  const root = tmp(); fs.mkdirSync(path.join(root, 'dist')); fs.writeFileSync(path.join(root, 'dist', 'index.html'), '<h1>hi</h1>')
  const runs = []
  const spawnImpl = (cmd, args, opts) => {
    runs.push({ cmd, args, env: opts.env, cwd: opts.cwd })
    const listeners = {}, stream = (text) => ({ on: (ev, fn) => { if (ev === 'data') setTimeout(() => fn(Buffer.from(text)), 0) } })
    const child = { stdout: stream('Deploying…\nWebsite URL: https://my-site.netlify.app\n'), stderr: stream(''), on: (ev, fn) => { listeners[ev] = fn; if (ev === 'close') setTimeout(() => fn(0), 5) } }
    return child
  }
  const keys = { get: (id) => (id === 'netlify' ? 'NETLIFY-SECRET' : null) }
  const s = shipper({ root, keys, env: {}, spawnImpl, config: { cloudflare: { project: 'my-proj', env: { CLOUDFLARE_ACCOUNT_ID: 'acc1' } } } })
  const p = s.plan({ target: 'netlify' })
  assert.deepEqual([p.dir, p.command, p.keySet], ['dist', 'npx --yes netlify-cli deploy --prod --dir=dist', true])
  assert.ok(!JSON.stringify(p).includes('NETLIFY-SECRET'), 'the plan never holds the key')
  const r = await s.ship({ target: 'netlify', site: 'abc' })
  assert.deepEqual([r.ok, r.url], [true, 'https://my-site.netlify.app'])
  assert.equal(runs[0].env.NETLIFY_AUTH_TOKEN, 'NETLIFY-SECRET')
  assert.ok(!runs[0].args.join(' ').includes('NETLIFY-SECRET'))
  assert.ok(runs[0].args.includes('--site=abc'))
  await s.ship({ target: 'cloudflare' })
  assert.deepEqual([runs[1].args.slice(1, 6), runs[1].env.CLOUDFLARE_ACCOUNT_ID], [['wrangler', 'pages', 'deploy', 'dist', '--project-name=my-proj'], 'acc1'])
  assert.equal(s.plan({ target: 'itch' }).missing.length, 1, 'itch needs user/game')
  await assert.rejects(s.ship({ target: 'itch' }), /itch\.io \(butler\) needs: game/)
  assert.equal(s.plan({ target: 'itch', game: 'me/my-game' }).command, 'butler push dist me/my-game:html5')
  assert.throws(() => s.plan({ target: 'netlify', dir: '../elsewhere' }), /outside/)
  assert.throws(() => s.plan({ target: 'heroku' }), /No target "heroku"/)
  const tool = shipTool(s)
  assert.equal(tool.risk, 'publish')
  assert.equal(policy({ mode: 'auto' }).decide(tool, { target: 'netlify' }), 'ask', 'publishing is asked even in auto')
  assert.match(tool.summary({ target: 'surge', domain: 'x.surge.sh' }), /npx --yes surge dist x\.surge\.sh/)
  assert.ok(Object.keys(TARGETS).length >= 6)
})

// ── the wave from the research: more providers, 21 more asset connectors, hosts and stores, integrations, MCP ──
test('providers: Cohere, BytePlus, Azure, Bedrock, Vertex (an address from your account, a token from gcloud)', async () => {
  assert.equal(PROVIDERS.cohere.baseUrl, 'https://api.cohere.ai/compatibility/v1')
  assert.equal(fillUrl(PROVIDERS.byteplus, {}, {}), 'https://ark.ap-southeast.bytepluses.com/api/v3')
  assert.equal(fillUrl(PROVIDERS.bedrock, {}, { AWS_REGION: 'eu-central-1' }), 'https://bedrock-runtime.eu-central-1.amazonaws.com/openai/v1')
  assert.equal(fillUrl(PROVIDERS.azure, { resource: 'wizu' }, {}), 'https://wizu.openai.azure.com/openai/v1')
  assert.throws(() => fillUrl(PROVIDERS.azure, {}, {}), /needs its resource: set AZURE_OPENAI_RESOURCE/)
  assert.equal(fillUrl(PROVIDERS.vertex, {}, { GOOGLE_CLOUD_PROJECT: 'p1' }), 'https://aiplatform.googleapis.com/v1/projects/p1/locations/global/endpoints/openapi')
  assert.equal(parseModel('aws:openai.gpt-oss-120b-1:0').id, 'bedrock')
  assert.equal(parseModel('ark:seed-1-6-250915').id, 'byteplus')
  const ran = []
  assert.equal(providerKey('vertex', { get: () => null }, (cmd) => { ran.push(cmd.join(' ')); return 'ya29.token\n'.trim() }), 'ya29.token')
  assert.deepEqual(ran, ['gcloud auth print-access-token'])
  assert.equal(providerKey('cohere', { get: () => 'C' }), 'C')
  assert.equal(providerKey('cohere', { get: () => null }), null)
  const f = fakeFetch([['POST', /azure\.com\/openai\/v1\/chat\/completions$/, () => json({ choices: [{ message: { content: 'hi' } }], usage: { prompt_tokens: 1, completion_tokens: 1 } })]])
  const r = await provider('azure', { key: 'AZ', resource: 'wizu', fetchImpl: f }).chat({ model: 'my-deployment', messages: [{ role: 'user', content: 'hi' }] })
  assert.equal(r.text, 'hi')
  assert.equal(f.calls[0].body.model, 'my-deployment')
})

test('connectors: Runway, Luma, Leonardo, Runware, WaveSpeed, PixVerse, Atlas Cloud (submit, wait, files)', async () => {
  const fr = fakeFetch([['POST', /api\.dev\.runwayml\.com\/v1\/text_to_video$/, () => json({ id: 'r1' })], ['GET', /v1\/tasks\/r1$/, ({ n }) => json(n < 2 ? { status: 'RUNNING' } : { status: 'SUCCEEDED', output: ['https://dnznrvs05pmza.cloudfront.net/r1.mp4?x=1'] })]])
  const rw = await gen1('runway', { kind: 'video', prompt: 'a kite', seconds: 30, aspect: '9:16' }, fr)
  assert.deepEqual([fr.calls[0].headers['x-runway-version'], fr.calls[0].body.model, fr.calls[0].body.duration, fr.calls[0].body.ratio, rw.files[0].ext], ['2024-11-06', 'gen4.5', 10, '720:1280', 'mp4'])
  assert.equal(ad('runway').estimate({ kind: 'video', seconds: 5 }).usd, 0.6)
  const fl = fakeFetch([['POST', /dream-machine\/v1\/generations\/video$/, () => json({ id: 'l1', state: 'queued' })], ['GET', /generations\/l1$/, () => json({ id: 'l1', state: 'completed', assets: { video: 'https://storage.cdn-luma.com/l1.mp4' } })]])
  assert.equal((await gen1('luma', { kind: 'video', prompt: 'x', seconds: 8 }, fl)).files[0].url, 'https://storage.cdn-luma.com/l1.mp4')
  assert.deepEqual([fl.calls[0].body.model, fl.calls[0].body.duration], ['ray-2', '9s'])
  const fe = fakeFetch([['POST', /cloud\.leonardo\.ai\/api\/rest\/v1\/generations$/, () => json({ sdGenerationJob: { generationId: 'g1' } })], ['GET', /generations\/g1$/, ({ n }) => json({ generations_by_pk: n < 2 ? { status: 'PENDING' } : { status: 'COMPLETE', generated_images: [{ url: 'https://cdn.leonardo.ai/g1.jpg' }] } })]])
  assert.equal((await gen1('leonardo', { kind: 'image', prompt: 'x', aspect: '16:9' }, fe)).files[0].url, 'https://cdn.leonardo.ai/g1.jpg')
  assert.deepEqual([fe.calls[0].body.width, fe.calls[0].body.height, fe.calls[0].body.num_images], [768, 512, 1])
  const fw = fakeFetch([['POST', /api\.runware\.ai\/v1$/, ({ body }) => json({ data: [{ taskType: 'imageInference', taskUUID: body[0].taskUUID, imageURL: 'https://im.runware.ai/a.jpg', cost: 0.0013 }] })]])
  const rr = await gen1('runware', { kind: 'image', prompt: 'x' }, fw)
  assert.deepEqual([Array.isArray(fw.calls[0].body), fw.calls[0].body[0].model, fw.calls[0].body[0].width % 64, rr.usd], [true, 'runware:101@1', 0, 0.0013])
  let uuid
  const fv = fakeFetch([['POST', /api\.runware\.ai\/v1$/, ({ body }) => { if (body[0].taskType === 'videoInference') { uuid = body[0].taskUUID; return json({ data: [{ taskUUID: uuid, status: 'processing' }] }) } return json({ data: [{ taskUUID: uuid, status: 'success', videoURL: 'https://vm.runware.ai/v.mp4' }] }) }]])
  assert.equal((await gen1('runware', { kind: 'video', prompt: 'x', model: 'klingai:5@3' }, fv)).files[0].url, 'https://vm.runware.ai/v.mp4')
  assert.equal(fv.calls[1].body[0].taskType, 'getResponse')
  await assert.rejects(gen1('runware', { kind: 'video', prompt: 'x' }, fv), /say which video model/)
  const fs1 = fakeFetch([['POST', /api\.wavespeed\.ai\/api\/v3\/wavespeed-ai\/z-image\/turbo$/, () => json({ data: { id: 'w1' } })], ['GET', /predictions\/w1\/result$/, () => json({ data: { status: 'completed', outputs: ['https://d1q70pf5vjeyhc.cloudfront.net/w1.png'] } })]])
  assert.equal((await gen1('wavespeed', { kind: 'image', prompt: 'x', aspect: '16:9' }, fs1)).files[0].ext, 'png')
  assert.equal(fs1.calls[0].body.size, '1536*1024')
  const fp = fakeFetch([['POST', /app-api\.pixverse\.ai\/openapi\/v2\/video\/text\/generate$/, () => json({ ErrCode: 0, Resp: { video_id: 77 } })], ['GET', /video\/result\/77$/, ({ n }) => json({ ErrCode: 0, Resp: n < 2 ? { status: 5 } : { status: 1, url: 'https://media.pixverse.ai/77.mp4' } })]])
  assert.equal((await gen1('pixverse', { kind: 'video', prompt: 'x' }, fp)).files[0].url, 'https://media.pixverse.ai/77.mp4')
  assert.ok(fp.calls[0].headers['API-KEY'] === 'KEY' && fp.calls[0].headers['Ai-trace-id'])
  const fpm = fakeFetch([['POST', /generate$/, () => json({ ErrCode: 0, Resp: { video_id: 8 } })], ['GET', /result\/8$/, () => json({ ErrCode: 0, Resp: { status: 7 } })]])
  await assert.rejects(gen1('pixverse', { kind: 'video', prompt: 'x' }, fpm), /did not pass moderation/)
  const fa = fakeFetch([['POST', /api\.atlascloud\.ai\/api\/v1\/model\/generateVideo$/, () => json({ code: 200, data: { id: 'p1', status: 'processing' } })], ['GET', /model\/prediction\/p1$/, () => json({ code: 200, data: { status: 'completed', outputs: ['https://cdn.atlascloud.ai/p1.mp4'] } })]])
  assert.equal((await gen1('atlas', { kind: 'video', prompt: 'x' }, fa)).files[0].url, 'https://cdn.atlascloud.ai/p1.mp4')
  assert.equal(fa.calls[0].body.model, 'bytedance/seedance-2.0/text-to-video')
  await assert.rejects(gen1('atlas', { kind: 'image', prompt: 'x' }, fa), /say which image model/)
})

test('connectors: Ideogram, Krea, Firefly, Forge and Draw Things, Vidu, 3D AI Studio, Stable Fast 3D', async () => {
  const fi = fakeFetch([['POST', /api\.ideogram\.ai\/v2\/image\/generate\/auto$/, () => json({ data: [{ url: 'https://ideogram.ai/api/images/ephemeral/a.png', is_image_safe: true }] })]])
  await gen1('ideogram', { kind: 'image', prompt: 'a sign that says OPEN', aspect: '16:9' }, fi)
  assert.deepEqual([fi.calls[0].body.get('aspect_ratio'), fi.calls[0].headers['Api-Key']], ['16x9', 'KEY'])
  const fu = fakeFetch([['POST', /api\.ideogram\.ai/, () => json({ data: [{ url: null, is_image_safe: false }] })]])
  await assert.rejects(gen1('ideogram', { kind: 'image', prompt: 'x' }, fu), /did not pass the safety check/)
  const fk = fakeFetch([['POST', /api\.krea\.ai\/generate\/image\/bfl\/flux-1-dev$/, () => json({ job_id: 'k1' })], ['GET', /jobs\/k1$/, () => json({ status: 'completed', result: { urls: ['https://gen.krea.ai/k1.png'] } })]])
  assert.equal((await gen1('krea', { kind: 'image', prompt: 'x' }, fk)).files[0].url, 'https://gen.krea.ai/k1.png')
  const ff = fakeFetch([['POST', /ims-na1\.adobelogin\.com\/ims\/token\/v3$/, ({ body }) => json(String(body).includes('client_secret=SEC') ? { access_token: 'TOK' } : {})], ['POST', /firefly-api\.adobe\.io\/v2\/images\/generate$/, () => json({ outputs: [{ image: { presignedUrl: 'https://pre-signed-firefly-prod.s3.amazonaws.com/a.jpg' } }] })]])
  const fy = await ad('firefly').generate({ kind: 'image', prompt: 'x' }, { key: 'CID:SEC', fetchImpl: ff, config: {} })
  assert.deepEqual([ff.calls[1].headers['x-api-key'], ff.calls[1].headers.authorization, fy.files.length], ['CID', 'Bearer TOK', 1])
  await assert.rejects(ad('firefly').generate({ kind: 'image', prompt: 'x' }, { key: 'nosecret', fetchImpl: ff, config: {} }), /client id:client secret/)
  for (const id of ['forge', 'drawthings']) {
    const fd = fakeFetch([['POST', /127\.0\.0\.1:7860\/sdapi\/v1\/txt2img$/, () => json({ images: [Buffer.from(PNG).toString('base64')] })]])
    const r = await gen1(id, { kind: 'image', prompt: 'x' }, fd)
    assert.deepEqual([[...r.files[0].bytes], ad(id).local], [[...PNG], true])
  }
  const fvd = fakeFetch([['POST', /api\.vidu\.com\/ent\/v2\/text2video$/, () => json({ task_id: 'v1', state: 'created' })], ['GET', /tasks\/v1\/creations$/, () => json({ state: 'success', creations: [{ url: 'https://vidu.cdn/v1.mp4' }] })]])
  assert.equal((await gen1('vidu', { kind: 'video', prompt: 'x' }, fvd)).files[0].url, 'https://vidu.cdn/v1.mp4')
  assert.equal(fvd.calls[0].headers.authorization, 'Token KEY')
  const f3 = fakeFetch([['POST', /api\.3daistudio\.com\/v1\/3d-models\/tencent\/generate\/pro\/$/, () => json({ task_id: 't1' })], ['GET', /generation-request\/t1\/status\/$/, ({ n }) => json(n < 2 ? { status: 'IN_PROGRESS', progress: 40 } : { status: 'FINISHED', results: [{ asset_type: 'PREVIEW', asset: 'https://x/p.png' }, { asset_type: '3D_MODEL', asset: 'https://x/m.glb' }] })]])
  const m3 = await gen1('3daistudio', { kind: 'model3d', prompt: 'a chest' }, f3)
  assert.deepEqual([m3.files[0].url, m3.files[0].ext, f3.calls[0].body.model], ['https://x/m.glb', 'glb', '3.1'])
  const fsf = fakeFetch([['POST', /stable-image\/generate\/core$/, () => bytes(PNG, 'image/png')], ['POST', /v2beta\/3d\/stable-fast-3d$/, ({ body }) => { assert.ok(body.get('image') instanceof Blob); return bytes(Uint8Array.from([103, 108, 84, 70]), 'model/gltf-binary') }]])
  const sf = await gen1('stability', { kind: 'model3d', prompt: 'a lantern' }, fsf)
  assert.deepEqual([sf.files[0].ext, fsf.calls.length], ['glb', 2])
})

test('connectors: voices and music (Inworld, Groq Orpheus, Beatoven, Lyria), Scenario, Ludo, Figma, Piper', async () => {
  const fi = fakeFetch([['POST', /api\.inworld\.ai\/tts\/v1\/voice$/, () => json({ audioContent: Buffer.from([1, 2]).toString('base64'), usage: { processedCharactersCount: 6 } })]])
  const iv = await gen1('inworld', { kind: 'voice', prompt: 'Hello.' }, fi)
  assert.deepEqual([fi.calls[0].headers.authorization, fi.calls[0].body.voiceId, fi.calls[0].body.modelId, [...iv.files[0].bytes]], ['Basic KEY', 'Ashley', 'inworld-tts-2', [1, 2]])
  const fg = fakeFetch([['POST', /api\.groq\.com\/openai\/v1\/audio\/speech$/, () => bytes(Uint8Array.from([82, 73, 70, 70]), 'audio/wav')]])
  const gv = await gen1('groq', { kind: 'voice', prompt: 'Hi.' }, fg)
  assert.deepEqual([fg.calls[0].body.model, fg.calls[0].body.voice, gv.files[0].ext], ['canopylabs/orpheus-v1-english', 'austin', 'wav'])
  const fb = fakeFetch([['POST', /public-api\.beatoven\.ai\/api\/v1\/tracks\/compose$/, () => json({ task_id: 'b1', status: 'started' })], ['GET', /tasks\/b1$/, ({ n }) => json(n < 2 ? { status: 'composing' } : { status: 'composed', meta: { track_url: 'https://cdn.beatoven.ai/tracks/b1.mp3' } })]])
  assert.equal((await gen1('beatoven', { kind: 'music', prompt: 'calm harbour at dawn', seconds: 60 }, fb)).files[0].url, 'https://cdn.beatoven.ai/tracks/b1.mp3')
  assert.equal(fb.calls[0].body.prompt.text, 'calm harbour at dawn (60 seconds)')
  const fl = fakeFetch([['POST', /v1beta\/interactions$/, () => json({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: Buffer.from([73, 68, 51]).toString('base64') }] }] })]])
  const ly = await gen1('gemini', { kind: 'music', prompt: 'a short guitar piece' }, fl)
  assert.deepEqual([fl.calls[0].body.model, ly.files[0].ext], ['lyria-3-clip-preview', 'mp3'])
  const fsc = fakeFetch([['POST', /api\.cloud\.scenario\.com\/v1\/generate\/custom\/model_bfl-flux-2-dev$/, () => json({ job: { jobId: 'j1', status: 'queued' } })], ['GET', /v1\/jobs\/j1$/, ({ n }) => json({ job: n < 2 ? { status: 'in-progress' } : { status: 'success', metadata: { assetIds: ['a1'] } } })], ['GET', /v1\/assets\/a1$/, () => json({ asset: { url: 'https://cdn.cloud.scenario.com/a1.png' } })]])
  const sc = await ad('scenario').generate({ kind: 'image', prompt: 'x' }, { key: 'K:S', fetchImpl: fsc, config: {} })
  assert.deepEqual([fsc.calls[0].headers.authorization, sc.files[0].url], [`Basic ${Buffer.from('K:S').toString('base64')}`, 'https://cdn.cloud.scenario.com/a1.png'])
  const fld = fakeFetch([['POST', /api\.ludo\.ai\/api\/assets\/image$/, () => json([{ url: 'https://storage.ludo.ai/a.png', normal_map_url: 'https://storage.ludo.ai/a-normal.png' }])], ['POST', /audio\/sound-effect$/, () => json({ id: 'j9', status: 'queued' })], ['GET', /assets\/jobs\/j9\?wait=30$/, () => json({ id: 'j9', status: 'succeeded', result: { url: 'https://storage.ludo.ai/s.mp3' } })]])
  const li = await gen1('ludo', { kind: 'vector', prompt: 'a shield icon', aspect: '1:1' }, fld)
  assert.deepEqual([fld.calls[0].headers.authorization, fld.calls[0].body.image_type, fld.calls[0].body.aspect_ratio, li.files.map((x) => x.url)], ['ApiKey KEY', 'icon', 'ar_1_1', ['https://storage.ludo.ai/a.png']])
  assert.equal((await gen1('ludo', { kind: 'sfx', prompt: 'a coin', seconds: 1 }, fld)).files[0].url, 'https://storage.ludo.ai/s.mp3')
  const ffg = fakeFetch([['GET', /api\.figma\.com\/v1\/images\/AbCdEfGhIjKl\?ids=1%3A2&format=svg$/, () => json({ err: null, images: { '1:2': 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/x.svg' } })]])
  const fg2 = await gen1('figma', { kind: 'vector', prompt: 'https://www.figma.com/design/AbCdEfGhIjKl/Game-UI?node-id=1-2&t=x' }, ffg)
  assert.deepEqual([ffg.calls[0].headers['X-Figma-Token'], fg2.files[0].ext], ['KEY', 'svg'])
  await assert.rejects(gen1('figma', { kind: 'vector', prompt: 'a shield' }, ffg), /Figma link with a node-id/)
  await assert.rejects(ad('piper').generate({ kind: 'voice', prompt: 'x' }, { config: {} }), /which voice model/)
})

test('ship: a server over SSH, GitLab Pages, Fly, Render (a hook), the stores; a secret only where the tool needs it', async () => {
  const root = tmp(); fs.mkdirSync(path.join(root, 'dist')); fs.writeFileSync(path.join(root, 'dist', 'index.html'), 'x')
  const runs = [], spawnImpl = (cmd, args, opts) => { runs.push({ cmd, args, env: opts.env }); const on = (ev, fn) => { if (ev === 'close') setTimeout(() => fn(0), 2) }; return { stdout: { on() {} }, stderr: { on() {} }, on } }
  const hooks = [], fetchImpl = async (url, init) => { hooks.push([url, init.method]); return new Response('{"deploy":{"id":"dep-1"}}', { status: 200 }) }
  const keys = { get: (id) => ({ render: 'https://api.render.com/deploy/srv-x?key=SECRET', 'meta-horizon': 'APPSECRET', fly: 'FLYTOKEN' })[id] ?? null }
  const s = shipper({ root, keys, env: {}, spawnImpl, fetchImpl })
  assert.equal(s.plan({ target: 'hostinger', host: 'u1@example.com', path: 'public_html' }).command, 'rsync -az --delete dist/ u1@example.com:public_html')
  assert.equal(s.plan({ target: 'rsync' }).missing.length, 2)
  const r = await s.ship({ target: 'render' })
  assert.deepEqual([r.ok, hooks[0][1], runs.length], [true, 'POST', 0])
  assert.ok(!JSON.stringify(s.plan({ target: 'render' })).includes('SECRET'))
  await s.ship({ target: 'fly', app: 'puddle' })
  assert.deepEqual([runs[0].args, runs[0].env.FLY_API_TOKEN], [['deploy', '--remote-only', '--app', 'puddle'], 'FLYTOKEN'])
  await s.ship({ target: 'meta-horizon', appId: '123', apk: 'build/game.apk' })
  assert.deepEqual(runs[1].args.slice(-2), ['--app-secret', 'APPSECRET'])
  assert.ok(!s.plan({ target: 'meta-horizon', appId: '123', apk: 'a.apk' }).command.includes('APPSECRET'))
  const first = await s.ship({ target: 'gitlab-pages' })
  assert.equal(first.wrote, '.gitlab-ci.yml')
  assert.match(fs.readFileSync(path.join(root, '.gitlab-ci.yml'), 'utf8'), /^pages:[\s\S]*npm run build[\s\S]*cp -r dist public/m)
  await s.ship({ target: 'gitlab-pages' })
  assert.deepEqual([runs.at(-1).cmd, runs.at(-1).args], ['git', ['push', 'origin', 'HEAD']])
  assert.equal(s.plan({ target: 'poki' }).command, 'npx --yes @poki/cli versions upload --build-dir dist --wait')
  assert.equal(s.plan({ target: 'steam', user: 'builder', vdf: 'steam/app_build.vdf' }).command, 'steamcmd +login builder +run_app_build steam/app_build.vdf +quit')
  assert.ok(Object.keys(TARGETS).length >= 18)
})

test('integrations: a service module, its setting names in .env.example (never values), the package to install', async () => {
  const root = tmp()
  const r = addIntegration(root, 'stripe')
  assert.deepEqual([r.file, r.wrote, r.install], [path.join('src', 'services', 'stripe.js'), true, 'npm install stripe'])
  const code = fs.readFileSync(path.join(root, r.file), 'utf8')
  assert.match(code, /checkout\.sessions\.create/)
  assert.match(code, /Runs on the server/)
  addIntegration(root, 'resend')
  const env = fs.readFileSync(path.join(root, '.env.example'), 'utf8')
  assert.match(env, /^STRIPE_SECRET_KEY=$/m)
  assert.match(env, /^RESEND_API_KEY=$/m)
  addIntegration(root, 'stripe')
  assert.equal(fs.readFileSync(path.join(root, '.env.example'), 'utf8').match(/STRIPE_SECRET_KEY/g).length, 1, 'no setting twice')
  fs.writeFileSync(path.join(root, r.file), '// mine')
  assert.equal(addIntegration(root, 'stripe').wrote, false, 'a module the user changed is kept')
  assert.throws(() => addIntegration(root, 'nope'), /No integration "nope"/)
  assert.ok(Object.keys(INTEGRATIONS).length >= 15)
  const t = integrationTool(root)
  assert.equal(t.risk, 'write')
  assert.match((await t.run({ id: 'posthog' })).text, /npm install posthog-js/)
})

test('MCP: a remote server (JSON and event-stream answers) and a program on this computer become tools', async () => {
  const seen = []
  const fetchImpl = async (url, init) => {
    const m = JSON.parse(init.body); seen.push([m.method, init.headers.authorization, init.headers['mcp-session-id'] ?? null])
    if (m.id === undefined) return new Response(null, { status: 202 })
    if (m.method === 'initialize') return new Response(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2025-06-18', capabilities: {} } }), { headers: { 'content-type': 'application/json', 'mcp-session-id': 'S1' } })
    if (m.method === 'tools/list') return new Response(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { tools: [{ name: 'make_sprite', description: 'A sprite.', inputSchema: { type: 'object', properties: { prompt: { type: 'string' } } } }, { name: 'balance', annotations: { readOnlyHint: true } }] } }), { headers: { 'content-type': 'application/json' } })
    return new Response(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: 'made ' + m.params.arguments.prompt }] } })}\n\n`, { headers: { 'content-type': 'text/event-stream' } })
  }
  const { tools, notes } = await mcpTools({ ludo: { url: 'https://mcp.example/mcp', headers: { authorization: 'Bearer ${LUDO_API_KEY}' } } }, { env: { LUDO_API_KEY: 'LK' }, fetchImpl })
  assert.deepEqual(notes, [])
  assert.deepEqual(tools.map((t) => [t.name, t.risk]), [['ludo__make_sprite', 'spend'], ['ludo__balance', 'read']])
  assert.equal((await tools[0].run({ prompt: 'a slime' })).text, 'made a slime')
  assert.deepEqual(seen.map((x) => x[1]), ['Bearer LK', 'Bearer LK', 'Bearer LK', 'Bearer LK'])
  assert.equal(seen.at(-1)[2], 'S1', 'the session id goes back')
  const root = tmp(), server = path.join(root, 'server.mjs')
  fs.writeFileSync(server, `import readline from 'node:readline'
const rl = readline.createInterface({ input: process.stdin })
const say = (m) => process.stdout.write(JSON.stringify(m) + '\\n')
rl.on('line', (l) => { const m = JSON.parse(l); if (m.id === undefined) return
  if (m.method === 'initialize') say({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2025-06-18', capabilities: {} } })
  else if (m.method === 'tools/list') say({ jsonrpc: '2.0', id: m.id, result: { tools: [{ name: 'echo', inputSchema: { type: 'object' } }] } })
  else say({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: 'echo ' + JSON.stringify(m.params.arguments) }] } }) })
`)
  const local = await mcpTools({ tools: { command: process.execPath, args: [server] }, broken: { command: 'no-such-mcp-server-xyz' } })
  assert.deepEqual(local.tools.map((t) => t.name), ['tools__echo'])
  assert.equal((await local.tools[0].run({ a: 1 })).text, 'echo {"a":1}')
  assert.match(local.notes[0], /broken: .*not installed/)
  await local.close()
})

// ── the conversation a window shows (session.js) and the window (app.js) ──
import { createSession } from '../../packages/clarity-agent/src/session.js'
import { startApp, openWindow } from '../../packages/clarity-agent/src/app.js'
import http from 'node:http'

// an agent as createAgent() gives one, on a stand-in model: the loop, the policy and the tools are the real ones
const standIn = (answers, made = []) => async ({ root, mode, model, ask, on, checkpoints = createCheckpoints({ root }) }) => {
  const p = scripted(answers), messages = [], pol = policy({ mode })
  const agent = {
    model: model ?? 'test:m', messages, policy: pol, provider: p, ledger: { today: () => 0.25, thisMonth: () => 1 }, close: async () => { agent.closed = true },
    async run(prompt, { signal } = {}) { messages.push({ role: 'user', content: prompt }); const r = await runAgent({ provider: p, model: 'm', messages, root, policy: pol, ask, on, signal, checkpoints }); return { ...r, total: r.usage } },
  }
  made.push(agent)
  return agent
}
const until = async (test, ms = 3000) => { const t0 = Date.now(); while (!test()) { if (Date.now() - t0 > ms) throw new Error('waited too long'); await new Promise((r) => setTimeout(r, 5)) } }

test('a session: what the agent does becomes things to show; a question waits for the page\'s answer; stop, new, another mode', async () => {
  const root = tmp(), out = [], made = []
  fs.writeFileSync(path.join(root, 'a.txt'), 'hello\n')
  const session = createSession({ root, post: (m) => out.push(m), make: standIn([
    { text: 'I will read it, then write.', calls: [{ id: '1', name: 'read_file', args: { path: 'a.txt' } }] },
    { calls: [{ id: '2', name: 'write_file', args: { path: 'b.txt', content: 'new' } }] },
    { text: 'Written.' },
    { calls: [{ id: '3', name: 'write_file', args: { path: 'c.txt', content: 'no' } }] },
    { text: 'I did not write c.txt.' },
    { calls: [{ id: '4', name: 'write_file', args: { path: 'd.txt', content: 'x' } }] },
    { text: 'd is written.' },
  ], made) })
  await session.handle({ type: 'hello' })
  assert.deepEqual([out[0].type, out[0].busy, out[0].items.length, out[0].mode, out[0].name], ['state', false, 0, 'ask', path.basename(root)])
  // a task: text, a read (not asked), a write (asked: the page says yes)
  const items = () => { const by = new Map(); for (const m of out) if (m.type === 'item') by.set(m.item.id, m.item); return [...by.values()] }
  const running = session.handle({ type: 'send', text: '  make b  ' })
  await until(() => items().some((i) => i.kind === 'ask'))
  assert.equal(session.busy, true)
  assert.ok(!fs.existsSync(path.join(root, 'b.txt')), 'not written before the answer')
  const q = items().find((i) => i.kind === 'ask')
  assert.match(q.summary, /write b\.txt/); assert.equal(q.answer, null); assert.equal(q.risk, 'write')
  await session.handle({ type: 'send', text: 'another' })                       // busy: not taken
  await session.handle({ type: 'answer', id: q.id, value: true })
  await running
  assert.equal(fs.readFileSync(path.join(root, 'b.txt'), 'utf8'), 'new')
  assert.deepEqual(items().map((i) => i.kind), ['user', 'text', 'tool', 'ask', 'tool', 'text', 'done'])
  const [user, , read, asked, wrote, , done] = items()
  assert.equal(user.text, 'make b'); assert.equal(asked.answer, true)
  assert.ok(read.done && !read.error && /hello/.test(read.output) && wrote.done && done.steps === 3)
  const last = out.filter((m) => m.type === 'status').at(-1)
  assert.deepEqual([last.busy, last.model, last.spent.today], [false, 'test:m', 0.25])
  // a write the page refuses: the agent is told, and says so
  const second = session.handle({ type: 'send', text: 'make c' })
  await until(() => items().filter((i) => i.kind === 'ask').length === 2)
  await session.handle({ type: 'answer', id: items().filter((i) => i.kind === 'ask')[1].id, value: false })
  await second
  assert.ok(!fs.existsSync(path.join(root, 'c.txt')))
  assert.ok(items().some((i) => i.kind === 'refused') && items().at(-2).text === 'I did not write c.txt.')
  // another mode: the same conversation goes on with an agent made for it, and a write is not asked
  await session.handle({ type: 'mode', mode: 'nonsense' }); await session.handle({ type: 'mode', mode: 'edits' })
  assert.equal(made[0].closed, true)
  await session.handle({ type: 'send', text: 'make d' })
  assert.equal(made.length, 2); assert.ok(made[1].messages.length > 6, 'what was said before went with it')
  assert.equal(made[1].policy.mode, 'edits')
  // (a new agent's stand-in starts its answers again: it reads, then writes b unasked)
  assert.equal(items().filter((i) => i.kind === 'ask').length, 2, 'no more questions')
  // new: nothing left to show, and the next agent starts from nothing
  await session.handle({ type: 'new' })
  assert.deepEqual([out.at(-1).type, out.at(-1).items.length], ['state', 0]); assert.equal(session.state().usage.input, 0)
  await session.dispose()
})

test('a session: stopped while it waits, the question is answered no and the work ends; with no model the page is told how to give one', async () => {
  const root = tmp(), out = []
  const session = createSession({ root, post: (m) => out.push(m), make: standIn([{ calls: [{ id: '1', name: 'write_file', args: { path: 'x.txt', content: 'x' } }] }, { text: 'never' }]) })
  const running = session.handle({ type: 'send', text: 'go' })
  await until(() => out.some((m) => m.type === 'item' && m.item.kind === 'ask'))
  await session.handle({ type: 'stop' })
  await running
  const kinds = [...new Map(out.filter((m) => m.type === 'item').map((m) => [m.item.id, m.item])).values()]
  assert.equal(kinds.find((i) => i.kind === 'ask').answer, false)
  assert.ok(kinds.at(-1).kind === 'done' && kinds.at(-1).stopped && !fs.existsSync(path.join(root, 'x.txt')) && !session.busy)
  // the real createAgent(), with no key anywhere
  const bare = [], none = createSession({ root, post: (m) => bare.push(m), options: { env: { CLARITY_CONFIG_DIR: tmp(), CLARITY_KEYS: 'file' }, keys: { get: () => null } } })
  await none.handle({ type: 'send', text: 'hello' })
  const status = bare.filter((m) => m.type === 'status').at(-1)
  assert.match(status.problem, /No model to talk to/); assert.equal(status.busy, false)
  assert.ok(bare.some((m) => m.type === 'item' && m.item.kind === 'error'))
})

// one request to the window's server
const ask = (url, { method = 'GET', headers = {}, body = null } = {}) => new Promise((done, fail) => {
  const u = new URL(url), req = http.request({ host: '127.0.0.1', port: u.port, path: u.pathname + u.search, method, headers }, (res) => { let text = ''; res.on('data', (d) => { text += d }); res.on('end', () => done({ status: res.statusCode, headers: res.headers, text })) })
  req.on('error', fail); if (body) req.write(body); req.end()
})

test('the window: a server on this computer alone; the page, its script and Clarity\'s runtime; nothing said or heard without this run\'s token, from another page or under another name', async () => {
  const root = tmp(), { compile } = await import('../../src/index.js'), store = {}
  const app = await startApp({ root, open: false, clarity: { compile, runtimeDir: path.join(REPO, 'src') }, keys: { set: (id, key) => { store[id] = key; return 'a file' } },
    make: standIn([{ text: 'Hello from the agent.' }]) })
  try {
    const base = `http://127.0.0.1:${app.port}`, host = { host: `127.0.0.1:${app.port}` }
    assert.match(app.url, new RegExp(`^${base}/\\?t=[\\w-]{32}$`))
    // the page: with the token, and a policy that lets nothing in from elsewhere
    const page = await ask(app.url, { headers: host })
    assert.equal(page.status, 200); assert.match(page.text, /<div id="ca-root">/); assert.ok(page.text.includes(app.token))
    assert.match(page.headers['content-security-policy'], /default-src 'none'; script-src 'self'/)
    assert.equal((await ask(base + '/', { headers: host })).status, 403, 'no token: no page')
    assert.equal((await ask(base + '/?t=' + 'x'.repeat(32), { headers: host })).status, 403)
    // what the page loads: its script, the component compiled, the runtime's files; and nothing else of the disk
    const main = await ask(base + '/ui/main.js', { headers: host }), panel = await ask(base + '/ui/Panel.clarity', { headers: host })
    assert.ok(main.text.includes("from '/clarity/runtime.js'") && !main.text.includes('@ozsarman'))
    assert.match(panel.headers['content-type'], /javascript/); assert.ok(panel.text.includes('/clarity/runtime.js') && panel.text.includes('export function Panel'))
    assert.equal((await ask(base + '/clarity/runtime.js', { headers: host })).status, 200)
    assert.equal((await ask(base + '/clarity/..%2f..%2fpackage.json', { headers: host })).status, 404)
    assert.equal((await ask(base + '/clarity/../package.json', { headers: host })).status, 404)
    assert.match((await ask(base + '/manifest.webmanifest', { headers: host })).text, /"display":"standalone"/)
    assert.match((await ask(base + '/ui/panel.css', { headers: host })).headers['content-type'], /css/)
    // under another name (a page elsewhere that points a name here), or from another page: refused
    assert.equal((await ask(app.url, { headers: { host: `evil.example:${app.port}` } })).status, 403)
    assert.equal((await ask(base + '/say', { method: 'POST', headers: { ...host, origin: 'https://evil.example', 'x-clarity-agent': app.token }, body: '{"type":"hello"}' })).status, 403)
    assert.equal((await ask(base + '/say', { method: 'POST', headers: host, body: '{"type":"hello"}' })).status, 403, 'no token: not heard')
    assert.equal((await ask(base + '/events', { headers: host })).status, 403)
    // heard and told: the stream gets what the session posts
    const heard = []
    const stream = http.get({ host: '127.0.0.1', port: app.port, path: '/events?t=' + app.token, headers: host }, (res) => { res.setEncoding('utf8'); res.on('data', (d) => { for (const line of d.split('\n')) if (line.startsWith('data: ')) heard.push(JSON.parse(line.slice(6))) }) })
    await new Promise((r) => setTimeout(r, 50))
    const say = (m) => ask(base + '/say', { method: 'POST', headers: { ...host, origin: base, 'x-clarity-agent': app.token, 'content-type': 'application/json' }, body: JSON.stringify(m) })
    assert.equal((await say({ type: 'hello' })).status, 204)
    await until(() => heard.some((m) => m.type === 'state'))
    await say({ type: 'send', text: 'hi' })
    await until(() => heard.some((m) => m.type === 'item' && m.item.kind === 'done'))
    assert.ok(heard.some((m) => m.type === 'item' && m.item.text === 'Hello from the agent.'))
    // what the panel leaves to its shell: a form on the page for the model, and for a key (kept by the key store, not shown again)
    await say({ type: 'pick-model' }); await say({ type: 'give-key' })
    await until(() => heard.filter((m) => m.type === 'prompt').length === 2)
    const [forModel, forKey] = heard.filter((m) => m.type === 'prompt')
    assert.equal(forModel.fields[0].value, 'test:m'); assert.ok(forKey.fields.find((f) => f.name === 'key').secret)
    await say({ type: 'filled', what: 'key', values: { id: 'Anthropic', key: ' sk-test-1234 ' } })
    await until(() => heard.some((m) => m.type === 'notice'))
    assert.deepEqual(store, { anthropic: 'sk-test-1234' }); assert.ok(!JSON.stringify(heard).includes('sk-test-1234'), 'the key is not told back')
    await say({ type: 'filled', what: 'key', values: { id: '../x', key: 'k' } })
    await until(() => heard.filter((m) => m.type === 'notice').length === 2)
    assert.deepEqual(Object.keys(store), ['anthropic'])
    await say({ type: 'filled', what: 'model', values: { spec: 'deepseek:deepseek-chat' } })
    await until(() => heard.some((m) => m.type === 'status' && m.model === 'deepseek:deepseek-chat'))
    assert.equal((await ask(base + '/say', { method: 'POST', headers: { ...host, 'x-clarity-agent': app.token }, body: 'not json' })).status, 400)
    stream.destroy()
  } finally { await app.close() }
  await assert.rejects(ask(`http://127.0.0.1:${app.port}/`), 'closed: nothing listens')
})

test('the window is opened as a window of its own where a browser that can is found, otherwise in the default browser', () => {
  const ran = [], run = (cmd, args) => ran.push([cmd, ...args])
  const mac = openWindow('http://127.0.0.1:1/?t=x', { platform: 'darwin', exists: (p) => p.includes('Google Chrome'), run })
  assert.ok(mac.window && ran[0][0].endsWith('Google Chrome') && ran[0][1] === '--app=http://127.0.0.1:1/?t=x')
  assert.deepEqual([openWindow('u', { platform: 'darwin', exists: () => false, run }).cmd, openWindow('u', { platform: 'linux', exists: () => false, run }).cmd, openWindow('u', { platform: 'win32', env: {}, exists: () => false, run }).cmd], ['open', 'xdg-open', 'cmd'])
  assert.equal(openWindow('u', { platform: 'linux', exists: () => false, run: () => { throw new Error('no such program') } }), null)
})

// ── what changed (diff.js), kept and put back (checkpoints.js) ──
import { lineDiff } from '../../packages/clarity-agent/src/diff.js'
import { createCheckpoints } from '../../packages/clarity-agent/src/checkpoints.js'

test('a diff: the lines added and taken away with three lines round them, numbered as `diff -u` numbers them; a new file, a removed one, the same text, no newline at the end, a binary file', () => {
  const ten = Array.from({ length: 10 }, (_, i) => `line ${i + 1}`)
  const d = lineDiff(ten.join('\n') + '\n', [...ten.slice(0, 4), 'line five', ...ten.slice(5), 'line 11'].join('\n') + '\n', { path: 'a.txt' })
  assert.deepEqual([d.added, d.removed, d.hunks], [2, 1, 1])
  assert.equal(d.text, ['--- a/a.txt', '+++ b/a.txt', '@@ -2,9 +2,10 @@', ' line 2', ' line 3', ' line 4', '-line 5', '+line five', ' line 6', ' line 7', ' line 8', ' line 9', ' line 10', '+line 11'].join('\n'))
  // two changes far apart: two hunks
  const far = Array.from({ length: 40 }, (_, i) => `l${i}`), far2 = far.slice(); far2[2] = 'x'; far2[30] = 'y'
  const two = lineDiff(far.join('\n') + '\n', far2.join('\n') + '\n')
  assert.equal(two.hunks, 2); assert.ok(two.text.includes('@@ -1,6 +1,6 @@') && two.text.includes('@@ -28,7 +28,7 @@'))
  const made = lineDiff(null, 'a\nb\n', { path: 'n.txt' })
  assert.equal(made.text, '--- /dev/null\n+++ b/n.txt\n@@ -0,0 +1,2 @@\n+a\n+b'); assert.equal(made.added, 2)
  assert.equal(lineDiff('a\nb\n', null, { path: 'n.txt' }).text, '--- a/n.txt\n+++ /dev/null\n@@ -1,2 +0,0 @@\n-a\n-b')
  assert.deepEqual(lineDiff('same\n', 'same\n'), { text: '', added: 0, removed: 0, hunks: 0, binary: false })
  assert.ok(lineDiff('a\n', 'a').text.includes('\\ No newline at end of file'), 'the last line lost its newline: that is a change')
  assert.equal(lineDiff('a\u0000b', 'c', { path: 'p.bin' }).binary, true)
  const long = lineDiff(null, Array.from({ length: 900 }, (_, i) => String(i)).join('\n') + '\n', { most: 50 })
  assert.equal(long.added, 900); assert.ok(long.text.split('\n').length === 51 && long.text.endsWith('more lines'))
  // very long and wholly different: not compared line by line, still right
  const big = lineDiff(Array.from({ length: 3000 }, (_, i) => 'a' + i).join('\n'), Array.from({ length: 3000 }, (_, i) => 'b' + i).join('\n'))
  assert.deepEqual([big.added, big.removed], [3000, 3000])
})

test('checkpoints: each step that changes files is kept with its diff; undo puts the files back, the later steps too; a file you changed since is not overwritten unless you say so; what a command changes is listed, not kept', async () => {
  const root = tmp()
  fs.writeFileSync(path.join(root, 'a.txt'), 'one\ntwo\nthree\n')
  const cps = createCheckpoints({ root }), events = []
  const model = scripted([
    { calls: [{ id: '1', name: 'edit_file', args: { path: 'a.txt', old: 'two', new: 'TWO' } }, { id: '2', name: 'read_file', args: { path: 'a.txt' } }] },
    { calls: [{ id: '3', name: 'write_file', args: { path: 'src/b.txt', content: 'new file\n' } }] },
    { calls: [{ id: '4', name: 'edit_file', args: { path: 'a.txt', old: 'three', new: 'THREE' } }, { id: '5', name: 'edit_file', args: { path: 'a.txt', old: 'nothing like this', new: 'x' } }] },
    { calls: [{ id: '6', name: 'run_command', args: { command: 'node -e "require(\'fs\').writeFileSync(\'made-by-command.txt\',\'x\')"' } }] },
    { text: 'Done.' },
  ])
  await runAgent({ provider: model, model: 'm', messages: [{ role: 'user', content: 'go' }], root, policy: policy({ mode: 'edits' }), ask: async () => true, on: (e) => events.push(e), checkpoints: cps })
  const results = events.filter((e) => e.type === 'result'), cp = (i) => results[i].checkpoint
  assert.deepEqual(results.map((r) => r.checkpoint?.id ?? null), [1, null, 2, 3, null, null], 'a read keeps nothing, an edit that did not happen keeps nothing, a command has no id')
  assert.deepEqual([cp(0).files[0].path, cp(0).files[0].status, cp(0).files[0].added, cp(0).files[0].removed], ['a.txt', 'changed', 1, 1])
  assert.ok(cp(0).files[0].diff.includes('-two\n+TWO'))
  assert.deepEqual([cp(2).files[0].path, cp(2).files[0].status], ['src/b.txt', 'made'])
  assert.deepEqual(cp(5).others, ['made-by-command.txt'], 'the command made a file: it is listed with the step')
  assert.equal(cps.before(1, 'a.txt').toString(), 'one\ntwo\nthree\n'); assert.equal(cps.before(2, 'src/b.txt'), null)
  assert.equal(fs.readFileSync(path.join(root, 'a.txt'), 'utf8'), 'one\nTWO\nTHREE\n')
  // undo the second step: the file it made goes, the third step's edit goes too, the first step's stays
  const back = cps.undo(2)
  assert.deepEqual([back.done, back.restored, back.ids], [true, ['a.txt', 'src/b.txt'], [3, 2]])
  assert.equal(fs.readFileSync(path.join(root, 'a.txt'), 'utf8'), 'one\nTWO\nthree\n'); assert.ok(!fs.existsSync(path.join(root, 'src/b.txt')))
  assert.deepEqual(cps.list().map((c) => c.id), [1]); assert.equal(cps.undo(2).done, false, 'undone once')
  // the person changes the file themselves: undo holds back, and says which file
  fs.writeFileSync(path.join(root, 'a.txt'), 'one\nTWO\nthree\nmine\n')
  const held = cps.undo(1)
  assert.deepEqual([held.done, held.conflicts], [false, ['a.txt']]); assert.ok(fs.readFileSync(path.join(root, 'a.txt'), 'utf8').includes('mine'))
  assert.equal(cps.undo(1, { force: true }).done, true)
  assert.equal(fs.readFileSync(path.join(root, 'a.txt'), 'utf8'), 'one\ntwo\nthree\n', 'asked to: as it was before the agent touched it')
  assert.ok(fs.existsSync(path.join(root, 'made-by-command.txt')), 'what the command made was never the checkpoint\'s to undo')
  // a file too large to keep is said to be, and left alone by undo; nothing outside the project is kept
  const small = createCheckpoints({ root, most: 10 }), step = small.begin('big')
  fs.writeFileSync(path.join(root, 'big.txt'), 'x'.repeat(100)); step.touch(path.join(root, 'big.txt')); step.touch(path.join(os.tmpdir(), 'elsewhere.txt'))
  fs.writeFileSync(path.join(root, 'big.txt'), 'y'.repeat(100))
  const kept = step.end()
  assert.deepEqual([kept.files.length, kept.files[0].kept], [1, false]); assert.deepEqual(small.undo(kept.id).skipped, ['big.txt'])
  assert.equal(fs.readFileSync(path.join(root, 'big.txt'), 'utf8')[0], 'y')
  // a project reached through a link is the same project (on macOS a temporary folder always is)
  const link = path.join(tmp(), 'linked'); fs.symlinkSync(root, link, 'junction')
  const through = createCheckpoints({ root: link }), viaLink = through.begin('by the link')
  viaLink.touch(path.join(link, 'a.txt')); fs.writeFileSync(path.join(link, 'a.txt'), 'through the link\n'); viaLink.touch(path.join(link, 'new/deep.txt')); fs.mkdirSync(path.join(root, 'new')); fs.writeFileSync(path.join(root, 'new/deep.txt'), 'x')
  assert.deepEqual(viaLink.end().files.map((f) => f.path + ' ' + f.status), ['a.txt changed', 'new/deep.txt made'])
})

test('a session shows what a step would change before it is allowed and what it changed after; undo from a step puts the files back and tells the agent', async () => {
  const root = tmp(), out = [], made = []
  fs.writeFileSync(path.join(root, 'a.txt'), 'hello\n')
  const session = createSession({ root, post: (m) => out.push(m), make: standIn([
    { calls: [{ id: '1', name: 'edit_file', args: { path: 'a.txt', old: 'hello', new: 'goodbye' } }] },
    { calls: [{ id: '2', name: 'write_file', args: { path: 'b.txt', content: 'b\n' } }] },
    { text: 'Both done.' },
    { text: 'I see they are back.' },
  ], made) })
  const items = () => [...new Map(out.filter((m) => m.type === 'item').map((m) => [m.item.id, m.item])).values()]
  const running = session.handle({ type: 'send', text: 'change them' })
  await until(() => items().some((i) => i.kind === 'ask'))
  const q = items().find((i) => i.kind === 'ask')
  assert.deepEqual([q.path, q.added, q.removed], ['a.txt', 1, 1]); assert.ok(q.diff.includes('-hello\n+goodbye'), 'the question shows the change')
  await session.handle({ type: 'answer', id: q.id, value: true })
  await until(() => items().filter((i) => i.kind === 'ask').length === 2)
  assert.ok(items().filter((i) => i.kind === 'ask')[1].diff.includes('+++ b/b.txt'))
  await session.handle({ type: 'answer', id: items().filter((i) => i.kind === 'ask')[1].id, value: true })
  await running
  const [first, second] = items().filter((i) => i.kind === 'tool')
  assert.deepEqual([first.checkpoint, first.changes[0].path, first.changes[0].status, second.checkpoint, second.changes[0].status], [1, 'a.txt', 'changed', 2, 'made'])
  assert.equal(session.before(1, 'a.txt'), 'hello\n'); assert.equal(session.before(2, 'b.txt'), null)
  // the person edits a.txt, then undoes from the first step: held back; said again with force: done
  fs.appendFileSync(path.join(root, 'a.txt'), 'mine\n')
  await session.handle({ type: 'undo', id: 1 })
  const blocked = items().find((i) => i.kind === 'undo-blocked')
  assert.deepEqual(blocked.conflicts, ['a.txt']); assert.ok(fs.existsSync(path.join(root, 'b.txt')), 'nothing was undone')
  await session.handle({ type: 'undo', id: 1, force: true })
  assert.equal(fs.readFileSync(path.join(root, 'a.txt'), 'utf8'), 'hello\n'); assert.ok(!fs.existsSync(path.join(root, 'b.txt')))
  assert.ok(items().filter((i) => i.kind === 'tool').every((i) => i.undone)); assert.deepEqual(items().find((i) => i.kind === 'undone').files, ['a.txt', 'b.txt'])
  assert.equal(items().find((i) => i.kind === 'undo-blocked').settled, true)
  // the next thing said carries a note for the agent: the files are as before
  await session.handle({ type: 'send', text: 'look again' })
  const lastUser = made[0].provider.seen.at(-1).filter((m) => m.role === 'user').at(-1).content
  assert.match(lastUser, /^\(I undid your changes to a\.txt, b\.txt/); assert.ok(lastUser.endsWith('look again'))
  assert.equal(items().filter((i) => i.kind === 'user').at(-1).text, 'look again', 'the person sees what they typed')
  await session.dispose()
})

// ── nobody there: a headless run, a pipeline's job, a schedule ──
import { runHeadless, runSummary } from '../../packages/clarity-agent/src/headless.js'
import { parseCron, nextRun, schedules, serveSchedules } from '../../packages/clarity-agent/src/schedule.js'
import { githubWorkflow, gitlabJob } from '../../packages/clarity-agent/src/ci.js'

test('headless: a task runs to its end with nothing asked; what would be asked is refused and said; its events as JSON lines, a summary, and a code a pipeline reads', async () => {
  const root = tmp(), lines = []
  fs.writeFileSync(path.join(root, 'a.txt'), 'one\n')
  const answers = [
    { text: 'Editing.', calls: [{ id: '1', name: 'edit_file', args: { path: 'a.txt', old: 'one', new: 'two' } }, { id: '2', name: 'write_file', args: { path: 'b.txt', content: 'b\n' } }] },
    { calls: [{ id: '3', name: 'run_command', args: { command: 'npm test' } }, { id: '4', name: 'run_command', args: { command: 'rm -rf elsewhere' } }] },
    { text: 'Changed a.txt and made b.txt.' },
  ]
  const r = await runHeadless({ root, task: 'Do it', mode: 'auto', allow: ['npm test'], json: true, strict: true, summary: path.join(root, 'run.md'), env: {}, write: (l) => lines.push(JSON.parse(l)), create: standIn(answers) })
  assert.deepEqual([r.code, r.state, r.steps], [3, 'done', 3], 'done, but a command was refused: --strict says so with its code')
  assert.deepEqual(r.changed, [{ path: 'a.txt', status: 'changed', added: 1, removed: 1 }, { path: 'b.txt', status: 'made', added: 1, removed: 0 }])
  assert.deepEqual(r.refused, ['run: rm -rf elsewhere']); assert.deepEqual(r.commands.map((c) => c.command), ['npm test'])
  assert.deepEqual(lines.map((l) => l.type), ['text', 'tool', 'result', 'tool', 'result', 'tool', 'result', 'asked', 'result', 'text', 'end'])
  assert.deepEqual([lines.at(-1).state, lines.at(-1).code, lines.at(-1).refused.length, lines[2].files[0].path], ['done', 3, 1, 'a.txt'])
  assert.ok(lines.every((l) => !Number.isNaN(Date.parse(l.at))))
  const md = fs.readFileSync(path.join(root, 'run.md'), 'utf8')
  assert.ok(md.includes('## Clarity Agent: done, with something refused') && md.includes('| `a.txt` | changed | 1 | 1 |') && md.includes('- run: rm -rf elsewhere') && md.includes('Changed a.txt and made b.txt.'))
  // mode ask: every change is refused, nothing is written; not strict: still 0
  const root2 = tmp(), plain = []
  const asked = await runHeadless({ root: root2, task: 'write', env: {}, write: (l) => plain.push(l), create: standIn([{ calls: [{ id: '1', name: 'write_file', args: { path: 'x.txt', content: 'x' } }] }, { text: 'I could not.' }]) })
  assert.deepEqual([asked.code, asked.refused.length, fs.existsSync(path.join(root2, 'x.txt'))], [0, 1, false]); assert.ok(plain.includes('I could not.'))
  // --yes allows what would be asked, never publishing
  const yes = await runHeadless({ root: root2, task: 'write', yes: true, env: {}, write: () => {}, create: async ({ ask }) => ({ model: 't:m', async run() { return { steps: 1, usage: { input: 1, output: 1 }, text: [await ask({ summary: 'write x', risk: 'write' }), await ask({ summary: 'deploy', risk: 'publish' })].join() } } }) })
  assert.equal(yes.text, 'true,false'); assert.deepEqual(yes.refused, ['deploy'])
  // the steps ran out: 2; no task, or no model: 1; in GitHub Actions the summary goes to the job's own
  const out = await runHeadless({ root, task: 'go on', env: { GITHUB_STEP_SUMMARY: path.join(root, 'gh.md') }, write: () => {}, create: async () => ({ model: 't:m', async run() { return { steps: 40, usage: { input: 1, output: 1 }, unfinished: true, text: 'Stopped' } } }) })
  assert.equal(out.code, 2); assert.match(fs.readFileSync(path.join(root, 'gh.md'), 'utf8'), /the steps ran out/)
  assert.equal((await runHeadless({ root, task: '  ', env: {}, json: true, write: () => {} })).code, 1)
  assert.equal((await runHeadless({ root, task: 'x', json: true, env: {}, write: () => {}, options: { env: { CLARITY_CONFIG_DIR: tmp(), CLARITY_KEYS: 'file' }, keys: { get: () => null } } })).code, 1)
  assert.ok(runSummary({ task: 'a\nb', model: 'm', mode: 'auto', text: '', steps: 1, usage: { input: 1, output: 2 }, state: 'done' }).includes('**Task.** a\n'))
  // the command line: --headless with a task file, JSON on stdout, its code as the exit code
  const cli = spawnSync(process.execPath, [path.join(REPO, 'packages/clarity-agent/src/cli.js'), 'agent', '--headless', '--json', '--task-file', path.join(root, 'no-such-file')], { cwd: root, encoding: 'utf8', env: { ...process.env, CLARITY_CONFIG_DIR: tmp(), CLARITY_KEYS: 'file' } })
  assert.equal(cli.status, 1); assert.match(cli.stderr, /task file cannot be read/)
})

test('a schedule: a line of cron is read as cron reads it, the next time is found in this computer\'s time, what is due runs headless, once, and is remembered', async () => {
  const c = parseCron('*/15 9-17 * * mon-fri')
  assert.deepEqual([[...c.minute], [...c.hour].length, c.anyDay, [...c.weekday]], [[0, 15, 30, 45], 9, true, [1, 2, 3, 4, 5]])
  assert.deepEqual([...parseCron('0 0 1,15 jan-mar 7').weekday], [0], 'seven is Sunday too')
  assert.deepEqual([...parseCron('5/20 * * * *').minute], [5, 25, 45]); assert.deepEqual([...parseCron('@daily').hour], [0])
  for (const bad of ['* * * *', '60 * * * *', '* 24 * * *', '* * 0 * *', '* * * 13 *', '5-1 * * * *', '*/0 * * * *', 'x * * * *']) assert.throws(() => parseCron(bad), /schedule|is not a|backwards|step/, bad)
  const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi), fmt = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getDay()].join()
  assert.equal(fmt(nextRun('0 7 * * 1-5', at(2026, 12, 4, 7, 0))), '2026,12,7,7,0,1', 'Friday at seven: the next is Monday at seven')
  assert.equal(fmt(nextRun('30 9 * * *', at(2026, 12, 4, 9, 29))), '2026,12,4,9,30,5')
  assert.equal(fmt(nextRun('0 0 29 2 *', at(2026, 12, 4, 0, 0))), '2028,2,29,0,0,2', 'a leap day')
  assert.equal(fmt(nextRun('0 12 13 * 5', at(2026, 12, 4, 13, 0))), '2026,12,11,12,0,5', 'a date and a weekday both named: either will do')
  assert.equal(nextRun('0 0 31 2 *', at(2026, 1, 1, 0, 0)), null, 'the 31st of February never comes')
  assert.equal(nextRun('0 5 * * *', new Date(Date.UTC(2026, 11, 4, 5, 0)), { utc: true }).toISOString(), '2026-12-05T05:00:00.000Z')
  // the store, and what is due
  const root = tmp(); let clock = at(2026, 12, 4, 6, 0)
  const store = schedules({ root, now: () => clock })
  assert.throws(() => store.add({ cron: 'nonsense', task: 'x' }), /five fields/); assert.throws(() => store.add({ cron: '* * * * *', task: ' ' }), /needs a task/)
  const a = store.add({ cron: '0 7 * * *', task: 'Update the dependencies', mode: 'auto', allow: ['npm test'] }), b = store.add({ cron: '0 9 * * *', task: 'Write the changelog' })
  assert.deepEqual([a.id, b.id, b.mode, store.list()[0].next], ['1', '2', 'edits', at(2026, 12, 4, 7, 0).toISOString()])
  assert.deepEqual(store.due(clock), []); clock = at(2026, 12, 4, 7, 0, 30)
  assert.deepEqual(store.due(clock).map((e) => e.id), ['1'])
  // served: the due one runs headless with its own mode and commands, its summary is kept, and it is not run twice
  const ran = [], log = []
  const run = async (o) => { ran.push([o.task, o.mode, o.allow.join(), path.basename(o.summary).startsWith('schedule-1-')]); fs.writeFileSync(o.summary, '## done\n'); return { code: 0, state: 'done', changed: [{ path: 'package.json' }], refused: [] } }
  assert.deepEqual(await serveSchedules({ root, once: true, now: () => clock, run, log: (l) => log.push(l) }), [{ id: '1', state: 'done', code: 0 }])
  assert.deepEqual(ran, [['Update the dependencies', 'auto', 'npm test', true]]); assert.ok(/1 file changed/.test(log[1]) && fs.readdirSync(path.join(root, '.clarity/agent/runs')).length === 1)
  assert.deepEqual(await serveSchedules({ root, once: true, now: () => clock, run }), [], 'done once')
  assert.equal(store.list()[0].state, 'done'); assert.equal(store.list()[0].next, at(2026, 12, 5, 7, 0).toISOString())
  // staying: it sleeps until the next is due (no longer than a minute at a time), runs it, and stops when told
  const stop = new AbortController(), slept = []
  const done = await serveSchedules({ root, now: () => clock, run, signal: stop.signal, sleep: async (ms) => { slept.push(ms); clock = new Date(clock.getTime() + ms); if (clock >= at(2026, 12, 4, 9, 1)) stop.abort() } })
  assert.ok(slept.every((ms) => ms >= 1000 && ms <= 60000) && slept.length > 100); assert.deepEqual(done.map((d) => d.id), ['2'])
  assert.equal(store.remove('1'), true); assert.equal(store.remove('1'), false); assert.deepEqual(store.list().map((e) => e.id), ['2'])
})

test('the pipeline jobs: valid YAML for GitHub Actions and GitLab CI; a comment\'s text reaches the agent as data, never as script; the key is a secret; the work goes to a branch and a pull request', () => {
  const yaml = (text) => JSON.parse(spawnSync('python3', ['-c', 'import sys, yaml, json; print(json.dumps(yaml.safe_load(sys.stdin.read())))'], { input: text, encoding: 'utf8' }).stdout)
  const text = githubWorkflow({ schedule: '0 6 * * 1', task: "Update what's old", model: 'deepseek:deepseek-chat', keyEnv: 'DEEPSEEK_API_KEY', allow: ['npm test', 'npx clarity check'] })
  const hasPython = spawnSync('python3', ['-c', 'import yaml']).status === 0
  if (hasPython) {
    const w = yaml(text), job = w.jobs.agent, on = w.on ?? w[true]                  // (YAML 1.1 reads `on` as true)
    assert.deepEqual([Object.keys(on).sort().join(), on.schedule[0].cron, w.permissions.contents, job['timeout-minutes']], ['issue_comment,schedule,workflow_dispatch', '0 6 * * 1', 'write', 45])
    assert.equal(job.env.TASK_SCHEDULED, "Update what's old"); assert.equal(job.env.DEEPSEEK_API_KEY, '${{ secrets.DEEPSEEK_API_KEY }}'); assert.equal(job.env.CLARITY_MODEL, 'deepseek:deepseek-chat')
    assert.ok(job.if.includes("startsWith(github.event.comment.body, '/clarity ')") && job.if.includes('author_association'), 'only a comment that asks, from somebody who may write')
    const scripts = job.steps.map((s) => s.run ?? '').join('\n')
    assert.ok(!scripts.includes('${{'), 'no expression is pasted into a script: what a stranger wrote in a comment cannot become a command')
    assert.ok(scripts.includes('npx clarity agent --headless --mode auto --allow "npm test" --allow "npx clarity check"') && scripts.includes('--task-file') && scripts.includes('gh pr create') && scripts.includes("':(exclude).clarity/agent'"))
    assert.ok(!('schedule' in (yaml(githubWorkflow()).on ?? yaml(githubWorkflow())[true])))
    const g = yaml(gitlabJob({ task: 'Tidy', keyEnv: 'OPENAI_API_KEY' }))['clarity-agent']
    assert.ok(g.rules[0].if.includes('$CLARITY_TASK') && g.rules[0].if.includes('"schedule"') && g.variables.CLARITY_TASK === 'Tidy')
    assert.ok(g.script.some((l) => l.includes('--headless')) && g.after_script.some((l) => l.includes('merge_request.create') && l.includes('$CLARITY_PUSH_TOKEN')))
  }
  assert.ok(!/\bsk-[A-Za-z0-9]{8,}|api[_-]?key\s*[:=]\s*["'][A-Za-z0-9]/i.test(text + gitlabJob()), 'no key is written in either')
  // written by the command line where the pipeline looks for it, and not over a file that is there
  const root = tmp(), cli = (...a) => spawnSync(process.execPath, [path.join(REPO, 'packages/clarity-agent/src/cli.js'), 'agent', 'ci', ...a], { cwd: root, encoding: 'utf8' })
  assert.equal(cli('github', '--write', '--schedule', '0 6 * * 1', '--task', 'Update').status, 0)
  assert.match(fs.readFileSync(path.join(root, '.github/workflows/clarity-agent.yml'), 'utf8'), /cron: '0 6 \* \* 1'/)
  assert.equal(cli('github', '--write').status, 1); assert.equal(cli('gitlab').stdout.includes('clarity-agent:'), true); assert.equal(cli('github', '--schedule', '61 * * * *', '--task', 'x').status, 1)
})

// ── from where a team talks: Slack, Discord, Telegram, Linear (chat.js), each against a stand-in of its service ──
import crypto from 'node:crypto'
import { createHub, serveChat, slack, discord, telegram, linear, verifySlack, verifyDiscord, verifyLinear, chatAdapters } from '../../packages/clarity-agent/src/chat.js'

const hmacHex = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('hex')
const settle = () => new Promise((r) => setTimeout(r, 25))
// an agent that asks before it writes, then says so
const asksThenWrites = () => standIn([{ text: 'I will write it.', calls: [{ id: '1', name: 'write_file', args: { path: 'plan.md', content: '# Plan\n' } }] }, { text: 'Written.' }])

test('chat: what each service signs is checked as that service signs it; a stale or altered request is refused', () => {
  const now = 1796300000000, ts = String(now / 1000), body = '{"type":"event_callback"}'
  const sig = 'v0=' + hmacHex('s3cret', `v0:${ts}:${body}`)
  assert.equal(verifySlack({ secret: 's3cret', timestamp: ts, signature: sig, body, now }), true)
  assert.equal(verifySlack({ secret: 's3cret', timestamp: ts, signature: sig, body: body + ' ', now }), false, 'a byte changed')
  assert.equal(verifySlack({ secret: 's3cret', timestamp: ts, signature: sig, body, now: now + 301000 }), false, 'older than five minutes')
  assert.equal(verifySlack({ secret: 'other', timestamp: ts, signature: sig, body, now }), false); assert.equal(verifySlack({ secret: '', timestamp: ts, signature: sig, body, now }), false)
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519'), hex = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex')
  const dsig = crypto.sign(null, Buffer.from(ts + body), privateKey).toString('hex')
  assert.equal(verifyDiscord({ publicKey: hex, timestamp: ts, signature: dsig, body }), true)
  assert.equal(verifyDiscord({ publicKey: hex, timestamp: ts, signature: dsig, body: body + 'x' }), false); assert.equal(verifyDiscord({ publicKey: hex, timestamp: '1', signature: dsig, body }), false)
  assert.equal(verifyDiscord({ publicKey: 'zz', timestamp: ts, signature: dsig, body }), false); assert.equal(verifyDiscord({ publicKey: hex, timestamp: ts, signature: 'nonsense', body }), false)
  const lbody = JSON.stringify({ type: 'Comment', webhookTimestamp: now })
  assert.equal(verifyLinear({ secret: 'w', signature: hmacHex('w', lbody), body: lbody, now }), true)
  assert.equal(verifyLinear({ secret: 'w', signature: hmacHex('w', lbody), body: lbody, now: now + 61000 }), false, 'older than a minute')
  assert.equal(verifyLinear({ secret: 'w', signature: hmacHex('x', lbody), body: lbody, now }), false)
})

test('chat, Telegram: the bot asks for its messages; a task from somebody on the list runs, its question comes with two buttons, a press allows it; a stranger is told their id and nothing runs', async () => {
  const root = tmp(), updates = [
    [{ update_id: 7, message: { text: 'hello', chat: { id: 500 }, from: { id: 999 } } }, { update_id: 8, message: { text: '/clarity Write a plan', chat: { id: 500 }, from: { id: 42 } } }],
  ]
  const net = fakeFetch([['POST', /getUpdates$/, ({ n }) => json({ ok: true, result: updates[n - 1] ?? [] })], ['POST', /sendMessage$/, () => json({ ok: true })], ['POST', /answerCallbackQuery$/, () => json({ ok: true })]])
  const tg = telegram({ token: 'T0KEN', fetchImpl: net, wait: 0 }), hub = createHub({ root, adapters: { telegram: tg }, allow: { telegram: ['42'] }, make: asksThenWrites() })
  const sent = () => net.calls.filter((c) => c.url.endsWith('/sendMessage')).map((c) => c.body)
  let offset = await tg.poll(hub, 0)
  assert.equal(offset, 9); assert.deepEqual(net.calls[0].body, { offset: 0, timeout: 0, allowed_updates: ['message', 'callback_query'] })
  await until(() => sent().some((m) => m.reply_markup))
  assert.match(sent()[0].text, /not on this agent's list.*clarity agent chat allow telegram 999/); assert.equal(sent()[0].chat_id, '500')
  const question = sent().find((m) => m.reply_markup)
  assert.match(question.text, /^May I: write plan\.md[\s\S]*\+# Plan/); assert.deepEqual(question.reply_markup.inline_keyboard[0].map((b) => b.text), ['Allow', "Don't allow"])
  assert.ok(!fs.existsSync(path.join(root, 'plan.md')) && sent().some((m) => m.text === 'I will write it.'))
  // a press from the stranger is not an answer; one from the owner is
  const data = question.reply_markup.inline_keyboard[0][0].callback_data
  updates.push([{ update_id: 9, callback_query: { id: 'c1', data, from: { id: 999 }, message: { chat: { id: 500 } } } }])
  offset = await tg.poll(hub, offset); await settle()
  assert.ok(!fs.existsSync(path.join(root, 'plan.md'))); assert.equal(net.calls.filter((c) => c.url.endsWith('/answerCallbackQuery')).at(-1).body.text, 'Not yours to answer')
  updates.push([{ update_id: 10, callback_query: { id: 'c2', data, from: { id: 42 }, message: { chat: { id: 500 } } } }])
  await tg.poll(hub, offset)
  await until(() => sent().some((m) => /^Done in 2 steps/.test(m.text)))
  assert.equal(fs.readFileSync(path.join(root, 'plan.md'), 'utf8'), '# Plan\n'); assert.ok(sent().some((m) => m.text === '± plan.md +1 −0') && sent().some((m) => m.text === 'Written.'))
  // words that are not tasks: undo puts the file back; a second task while one runs is turned away
  assert.equal(await hub.hear({ platform: 'telegram', chat: '500', user: '42', text: 'undo' }), 'undone'); await settle()
  assert.ok(!fs.existsSync(path.join(root, 'plan.md')) && sent().at(-1).text === 'Put back as before: plan.md')
  assert.equal(await hub.hear({ platform: 'telegram', chat: '500', user: '42', text: 'allow' }), 'ignored', 'nothing is waiting')
  assert.ok(!JSON.stringify(sent()).includes('T0KEN'), 'the token is in no message')
  await hub.close()
})

test('chat, Slack: the address check is answered, a mention is a task answered in its thread with buttons, a button allows; unsigned requests, the bot\'s own messages and retries do nothing', async () => {
  const root = tmp(), now = 1796300000000, ts = String(now / 1000)
  const net = fakeFetch([['POST', /chat\.postMessage$/, () => json({ ok: true })]])
  const sl = slack({ token: 'xoxb-1', signingSecret: 'sign', fetchImpl: net, now: () => now }), hub = createHub({ root, adapters: { slack: sl }, allow: { slack: ['U1'] }, make: asksThenWrites() })
  const signed = (body) => ({ 'x-slack-request-timestamp': ts, 'x-slack-signature': 'v0=' + hmacHex('sign', `v0:${ts}:${body}`) })
  const post = (path, body, headers = signed(body)) => hub.http('POST', path, headers, body)
  const posted = () => net.calls.map((c) => c.body)
  assert.deepEqual(JSON.parse((await post('/slack/events', JSON.stringify({ type: 'url_verification', challenge: 'abc' }))).body), { challenge: 'abc' })
  assert.equal((await post('/slack/events', '{"type":"url_verification","challenge":"abc"}', { 'x-slack-request-timestamp': ts, 'x-slack-signature': 'v0=00' })).status, 401)
  const mention = JSON.stringify({ type: 'event_callback', event_id: 'E1', event: { type: 'app_mention', user: 'U1', channel: 'C9', ts: '100.1', text: '<@UBOT> Write a plan' } })
  assert.equal((await post('/slack/events', mention)).status, 200); await post('/slack/events', mention)             // Slack tries again: heard once
  await post('/slack/events', JSON.stringify({ type: 'event_callback', event_id: 'E2', event: { type: 'message', channel_type: 'im', bot_id: 'B1', user: 'U1', channel: 'C9', ts: '100.2', text: 'my own' } }))
  await until(() => posted().some((m) => m.blocks))
  assert.equal(hub.sessions.size, 1); assert.ok(posted().every((m) => m.channel === 'C9' && m.thread_ts === '100.1'), 'answered in the thread of the mention')
  assert.equal(net.calls[0].headers.authorization, 'Bearer xoxb-1'); assert.equal(posted()[0].text, 'I will write it.')
  const q = posted().find((m) => m.blocks), allowBtn = q.blocks[1].elements[0]
  assert.deepEqual([allowBtn.action_id, q.blocks[1].elements[1].action_id], ['clarity_allow', 'clarity_deny'])
  const press = (user) => 'payload=' + encodeURIComponent(JSON.stringify({ type: 'block_actions', user: { id: user }, channel: { id: 'C9' }, message: { ts: '100.5', thread_ts: '100.1' }, actions: [allowBtn] }))
  await post('/slack/actions', press('U2')); await settle(); assert.ok(!fs.existsSync(path.join(root, 'plan.md')), 'not on the list: not an answer')
  assert.equal((await post('/slack/actions', press('U1'), {})).status, 401)
  await post('/slack/actions', press('U1'))
  await until(() => posted().some((m) => /^Done in 2 steps/.test(m.text)))
  assert.ok(fs.existsSync(path.join(root, 'plan.md')))
  assert.equal((await hub.http('GET', '/slack/events', {}, '')).status, 404)
  await hub.close()
})

test('chat, Discord and Linear: a signed /clarity command and a signed comment are tasks; the question is answered by a button, or by a reply of "allow"; over HTTP as the services send it', async () => {
  const root = tmp(), root2 = tmp(), now = 1796300000000
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519'), hex = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex')
  const net = fakeFetch([['POST', /channels\/C1\/messages$/, () => json({ id: 'm1' })], ['PUT', /applications\/A1\/commands$/, () => json([])], ['POST', /api\.linear\.app\/graphql$/, ({ n }) => json({ data: { commentCreate: { success: true, comment: { id: 'own-' + n } } } })]])
  const dc = discord({ token: 'bot-token', publicKey: hex, appId: 'A1', fetchImpl: net })
  const app = await serveChat({ root, port: 0, adapters: { discord: dc }, allow: { discord: ['77'] }, make: asksThenWrites() })
  const send = async (pathName, body, headers) => { const r = await fetch(app.url + pathName, { method: 'POST', headers, body }); return { status: r.status, json: await r.json().catch(() => null) } }
  const dsend = (o) => { const body = JSON.stringify(o), ts = '1796300000'; return send('/discord/interactions', body, { 'x-signature-timestamp': ts, 'x-signature-ed25519': crypto.sign(null, Buffer.from(ts + body), privateKey).toString('hex') }) }
  try {
    assert.match(app.url, /^http:\/\/127\.0\.0\.1:\d+$/, 'on this computer alone unless told otherwise')
    assert.deepEqual((await dsend({ type: 1 })).json, { type: 1 }, 'Discord checks the address: PING, PONG')
    assert.equal((await send('/discord/interactions', '{"type":1}', { 'x-signature-timestamp': '1', 'x-signature-ed25519': '00'.repeat(64) })).status, 401)
    const stranger = await dsend({ type: 2, channel_id: 'C1', member: { user: { id: '13' } }, data: { name: 'clarity', options: [{ name: 'task', value: 'Delete everything' }] } })
    assert.deepEqual([stranger.json.type, stranger.json.data.flags], [4, 64], 'told so, to them alone')
    const ack = await dsend({ type: 2, channel_id: 'C1', member: { user: { id: '77' } }, data: { name: 'clarity', options: [{ name: 'task', value: 'Write a plan' }] } })
    assert.deepEqual([ack.json.type, ack.json.data.content], [4, '> Write a plan'])
    const said = () => net.calls.filter((c) => /channels\/C1/.test(c.url)).map((c) => c.body)
    await until(() => said().some((m) => m.components))
    assert.equal(net.calls.find((c) => /channels\/C1/.test(c.url)).headers.authorization, 'Bot bot-token')
    const id = said().find((m) => m.components).components[0].components[0].custom_id
    assert.equal((await dsend({ type: 3, channel_id: 'C1', member: { user: { id: '13' } }, data: { custom_id: id }, message: { content: 'May I' } })).json.data.flags, 64)
    const pressed = await dsend({ type: 3, channel_id: 'C1', member: { user: { id: '77' } }, data: { custom_id: id }, message: { content: 'May I: write plan.md' } })
    assert.deepEqual([pressed.json.type, pressed.json.data.components, /Allowed\.$/.test(pressed.json.data.content)], [7, [], true], 'the buttons go, and it says who decided what')
    await until(() => said().some((m) => /^Done in 2 steps/.test(m.content)))
    assert.ok(fs.existsSync(path.join(root, 'plan.md')) && said().every((m) => m.allowed_mentions.parse.length === 0))
    await dc.register(); assert.equal(net.calls.at(-1).body[0].name, 'clarity')
  } finally { await app.close() }
  // Linear: comments
  const ln = linear({ key: 'lin_api_1', webhookSecret: 'wh', fetchImpl: net, now: () => now }), hub = createHub({ root: root2, adapters: { linear: ln }, allow: { linear: ['user-1'] }, make: asksThenWrites() })
  const comment = (o) => { const body = JSON.stringify({ type: 'Comment', action: 'create', webhookTimestamp: now, data: { issueId: 'ISS-1', userId: 'user-1', ...o } }); return hub.http('POST', '/linear/webhook', { 'linear-signature': hmacHex('wh', body) }, body) }
  const wrote = () => net.calls.filter((c) => /linear/.test(c.url)).map((c) => c.body.variables)
  assert.equal((await hub.http('POST', '/linear/webhook', { 'linear-signature': 'bad' }, '{}')).status, 401)
  await comment({ id: 'c1', body: 'Just a remark between people.' }); await settle(); assert.equal(hub.sessions.size, 0, 'a comment not for the agent is not a task')
  await comment({ id: 'c2', body: '@clarity write a plan' })
  await until(() => wrote().some((v) => /Reply `allow` or `deny`/.test(v.body)))
  assert.ok(wrote().every((v) => v.issueId === 'ISS-1')); assert.equal(net.calls.find((c) => /linear/.test(c.url)).headers.authorization, 'lin_api_1')
  await comment({ id: 'own-1', body: '@clarity write a plan' }); await comment({ id: 'c3', userId: 'user-2', body: 'allow' }); await settle()
  assert.ok(!fs.existsSync(path.join(root2, 'plan.md')), 'its own comment is not heard, and "allow" from another person is not an answer')
  await comment({ id: 'c4', body: 'allow' })
  await until(() => wrote().some((v) => /^Done in 2 steps/.test(v.body)))
  assert.ok(fs.existsSync(path.join(root2, 'plan.md')))
  await hub.close()
  // only the services there are keys for are started
  const have = { 'telegram-bot': 't', 'slack-bot': 'x' }
  assert.deepEqual(Object.keys(chatAdapters({ keys: { get: (id) => have[id] ?? null }, fetchImpl: net })), ['telegram'], 'Slack without its signing secret is not started: unsigned requests would have to be believed')
})

test('chat, the command line: who may talk to the agent is kept in the project; with no keys it does not start', () => {
  const root = tmp(), cli = (...a) => spawnSync(process.execPath, [path.join(REPO, 'packages/clarity-agent/src/cli.js'), 'agent', 'chat', ...a], { cwd: root, encoding: 'utf8', env: { PATH: process.env.PATH, CLARITY_CONFIG_DIR: tmp(), CLARITY_KEYS: 'file' } })
  fs.mkdirSync(path.join(root, '.clarity')); fs.writeFileSync(path.join(root, '.clarity/agent.json'), '{ "mode": "edits" }')
  assert.equal(cli('allow', 'telegram', '42').status, 0); assert.equal(cli('allow', 'telegram', '43').status, 0); assert.equal(cli('deny', 'telegram', '42').status, 0)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, '.clarity/agent.json'), 'utf8')), { mode: 'edits', chat: { telegram: { allow: ['43'] } } }, 'and what was in the file is kept')
  assert.equal(cli('allow', 'irc', '1').status, 1)
  const none = cli(); assert.equal(none.status, 1); assert.match(none.stderr, /No chat service has its keys yet/)
})

test('the window, with its panel built beforehand (as the app carries it): one script is served, and Clarity is not looked for', async () => {
  const app = await startApp({ root: tmp(), open: false, panel: { js: '/* the panel */', css: '/* its styles */' }, make: standIn([{ text: 'hi' }]) })
  try {
    const base = `http://127.0.0.1:${app.port}`, host = { host: `127.0.0.1:${app.port}` }
    const page = await ask(app.url, { headers: host })
    assert.ok(page.text.includes('<script src="ui/panel.js"></script>') && !page.text.includes('type="module"'))
    assert.equal((await ask(base + '/ui/panel.js', { headers: host })).text, '/* the panel */'); assert.equal((await ask(base + '/ui/panel.css', { headers: host })).text, '/* its styles */')
    assert.equal((await ask(base + '/ui/main.js', { headers: host })).status, 404); assert.equal((await ask(base + '/clarity/runtime.js', { headers: host })).status, 404)
  } finally { await app.close() }
})
