// @clarity-js/backend/aipl — an AIPL service as a Clarity app's back end.
//
// An AIPL program declares its HTTP API (`service … { route GET "/users/{id}" { path id: number
// returns User … } }`), and `aipl api file.aipl --json` describes it. From that description this
// module makes a client whose functions are the routes: inputs go where the route takes them
// (path, query, header, cookie, body, form), are checked against the route's AIPL types before
// anything is sent, and AIPL's error body comes back as an AIPLError with its fields.
//
//   import { aiplClient } from '@clarity-js/backend/aipl'
//   import description from './users.api.json' with { type: 'json' }     // aipl api users.aipl --json
//   const api = aiplClient(description, { url: 'http://127.0.0.1:8080' })
//   const ada = await api.getUsersById({ id: 1 })
//   const made = await api.postUsers({ user: { name: 'Ada', email: 'ada@example.com', age: null } })
//   for await (const step of api.stream('POST /scan', { … })) { … }       // returns stream<Step>
//
// Or from the running server: `await connectAIPL({ url })` reads its /openapi.json.
// `npx clarity-backend aipl users.aipl --out src/api.js` writes the client and its types once.

export class AIPLError extends Error {
  constructor(status, code, message, fields = []) {
    super(message)
    this.name = 'AIPLError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// ── AIPL types ────────────────────────────────────────────────────────────────────────────────

/** Split `map<text, list<number>>` at its top-level commas. */
function splitArgs(s) {
  const out = []
  let depth = 0, from = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '<') depth++
    else if (s[i] === '>') depth--
    else if (s[i] === ',' && depth === 0) { out.push(s.slice(from, i).trim()); from = i + 1 }
  }
  out.push(s.slice(from).trim())
  return out
}

/** `option<list<User>>` → { name: 'option', args: [{ name: 'list', args: [{ name: 'User', args: [] }] }] } */
export function parseType(t) {
  t = String(t).trim()
  const lt = t.indexOf('<')
  if (lt < 0) return { name: t, args: [] }
  if (!t.endsWith('>')) throw new TypeError(`not an AIPL type: ${t}`)
  return { name: t.slice(0, lt).trim(), args: splitArgs(t.slice(lt + 1, -1)).map(parseType) }
}

/** Problems with a value against an AIPL type, as AIPL reports them: [{ field, problem }]. */
export function checkType(type, value, types = {}, field = '') {
  const T = typeof type === 'string' ? parseType(type) : type
  const at = field || '(value)'
  const bad = (problem) => [{ field: at, problem }]
  switch (T.name) {
    case 'option':
      return value === null || value === undefined ? [] : checkType(T.args[0], value, types, field)
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) ? [] : bad(`expected a number, got ${describe(value)}`)
    case 'text':
      return typeof value === 'string' ? [] : bad(`expected a text, got ${describe(value)}`)
    case 'bool':
      return typeof value === 'boolean' ? [] : bad(`expected a bool, got ${describe(value)}`)
    case 'any': case 'none':
      return []
    case 'file':
      return value && typeof value === 'object' ? [] : bad('expected a file (a Blob, a File or bytes)')
    case 'list': {
      if (!Array.isArray(value)) return bad(`expected a list, got ${describe(value)}`)
      if (!T.args.length) return []
      return value.flatMap((v, i) => checkType(T.args[0], v, types, `${field}[${i}]`))
    }
    case 'map': {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return bad(`expected a map, got ${describe(value)}`)
      if (T.args.length < 2) return []
      return Object.entries(value).flatMap(([k, v]) => checkType(T.args[1], v, types, field ? `${field}.${k}` : k))
    }
    default: {
      const shape = types[T.name]
      if (!shape) return []        // a type the description does not show: the server checks it
      if (!value || typeof value !== 'object' || Array.isArray(value)) return bad(`expected a ${T.name}, got ${describe(value)}`)
      const out = []
      for (const [k, ft] of Object.entries(shape)) {
        const sub = field ? `${field}.${k}` : k
        if (!(k in value) || value[k] === undefined) {
          if (parseType(ft).name !== 'option') out.push({ field: sub, problem: `required field is missing (${ft})` })
          continue
        }
        out.push(...checkType(ft, value[k], types, sub))
      }
      for (const k of Object.keys(value)) if (!(k in shape)) out.push({ field: field ? `${field}.${k}` : k, problem: `unknown field (${T.name} has ${Object.keys(shape).join(', ') || 'none'})` })
      return out
    }
  }
}

function describe(v) {
  if (v === null) return 'none'
  if (Array.isArray(v)) return 'a list'
  return typeof v === 'string' ? 'a text' : typeof v === 'object' ? 'a map' : `a ${typeof v}`
}

/** The TypeScript type of an AIPL type. */
export function tsType(type) {
  const T = typeof type === 'string' ? parseType(type) : type
  switch (T.name) {
    case 'number': return 'number'
    case 'text': return 'string'
    case 'bool': return 'boolean'
    case 'any': return 'unknown'
    case 'none': return 'null'
    case 'file': return 'Blob | ArrayBuffer | Uint8Array'
    case 'option': return `${tsType(T.args[0])} | null`
    case 'list': return T.args.length ? `Array<${tsType(T.args[0])}>` : 'unknown[]'
    case 'map': return T.args.length >= 2 ? `Record<string, ${tsType(T.args[1])}>` : 'Record<string, unknown>'
    case 'stream': return T.args.length ? `AsyncIterable<${tsType(T.args[0])}>` : 'AsyncIterable<unknown>'
    default: return /^[A-Za-z_]\w*$/.test(T.name) ? T.name : 'unknown'
  }
}

// ── The description ───────────────────────────────────────────────────────────────────────────

/** A route's function name: GET /users/{id} → getUsersById, POST /users → postUsers, GET / → getRoot. */
export function routeName(method, path) {
  const words = []
  const segs = String(path).split('/').filter(Boolean)
  for (const s of segs) {
    const m = /^\{(\w+)\}$/.exec(s)
    if (m) words.push('By', cap(camel(m[1])))
    else words.push(cap(camel(s)))
  }
  return String(method).toLowerCase() + (words.join('') || 'Root')
}
const camel = (s) => s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** Routes with unique names, in the order the description gives them. */
export function routesOf(description) {
  const seen = new Map()
  return (description.routes ?? []).map((r) => {
    let name = routeName(r.method, r.path)
    const n = seen.get(name) ?? 0
    seen.set(name, n + 1)
    if (n) name += n + 1
    const returns = r.returns ?? null
    return { name, method: String(r.method).toUpperCase(), path: r.path, in: r.in ?? [], returns, stream: !!returns && parseType(returns).name === 'stream', socket: !!r.socket, describe: r.describe ?? null }
  })
}

/** An OpenAPI 3.1 document as AIPL writes it (GET /openapi.json) → the shape `aipl api --json` prints. */
export function fromOpenAPI(doc) {
  const schemas = doc.components?.schemas ?? {}
  const typeOf = (s) => {
    if (!s) return 'any'
    if (s.$ref) return s.$ref.split('/').pop()
    if (s.anyOf) {
      const parts = s.anyOf.filter((x) => x.type !== 'null')
      const inner = parts.length === 1 ? typeOf(parts[0]) : 'any'
      return s.anyOf.length > parts.length ? `option<${inner}>` : inner
    }
    if (s.type === 'array') return `list<${typeOf(s.items)}>`
    if (s.type === 'object') return s.additionalProperties && typeof s.additionalProperties === 'object' ? `map<text, ${typeOf(s.additionalProperties)}>` : 'map'
    return { string: 'text', number: 'number', integer: 'number', boolean: 'bool' }[s.type] ?? 'any'
  }
  const types = {}
  for (const [name, s] of Object.entries(schemas)) {
    if (name === 'Error' || s.type !== 'object' || !s.properties) continue
    types[name] = Object.fromEntries(Object.entries(s.properties).map(([k, p]) => {
      const t = typeOf(p)
      return [k, !(s.required ?? []).includes(k) && !t.startsWith('option<') ? `option<${t}>` : t]
    }))
  }
  const routes = []
  for (const [path, ops] of Object.entries(doc.paths ?? {})) {
    for (const [method, op] of Object.entries(ops)) {
      if (!/^(get|post|put|patch|delete)$/.test(method)) continue
      const inputs = (op.parameters ?? []).map((p) => {
        const x = { from: p.in, name: p.in === 'header' ? String(p.name).toLowerCase().replace(/-/g, '_') : p.name, type: typeOf(p.schema) }
        if (p.schema && 'default' in p.schema) x.default = p.schema.default
        return x
      })
      const body = op.requestBody?.content
      if (body?.['application/json']) inputs.push({ from: 'body', name: 'body', type: typeOf(body['application/json'].schema) })
      else if (body?.['multipart/form-data'] || body?.['application/x-www-form-urlencoded']) {
        const s = (body['multipart/form-data'] ?? body['application/x-www-form-urlencoded']).schema
        for (const [k, p] of Object.entries(s?.properties ?? {})) inputs.push({ from: 'form', name: k, type: p.format === 'binary' ? 'file' : typeOf(p) })
      } else if (body) inputs.push({ from: 'body', name: 'body', type: 'file' })
      const ok = op.responses?.['200']?.content ?? {}
      const r = { method: method.toUpperCase(), path }
      if (op.summary) r.describe = op.summary
      if (inputs.length) r.in = inputs
      if (ok['application/json']) r.returns = typeOf(ok['application/json'].schema)
      else if (ok['text/event-stream']) r.returns = 'stream'
      routes.push(r)
    }
  }
  return { service: doc.info?.title ?? 'service', describe: doc.info?.description ?? null, routes, types }
}

// ── The client ────────────────────────────────────────────────────────────────────────────────

const headerName = (n) => n.replace(/_/g, '-')

async function errorOf(res) {
  let body = null
  try { body = await res.json() } catch { /* not JSON */ }
  const e = body?.error
  return new AIPLError(res.status, e?.code ?? `http_${res.status}`, e?.message ?? res.statusText ?? `HTTP ${res.status}`, e?.fields ?? [])
}

/** Read `data:` lines of a server-sent-events body as values; an `event: error` ends it with an AIPLError. */
async function* events(res) {
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let cut
      while ((cut = buf.search(/\r?\n\r?\n/)) >= 0) {
        const block = buf.slice(0, cut)
        buf = buf.slice(cut).replace(/^\r?\n\r?\n/, '')
        let ev = 'message', data = ''
        for (const line of block.split(/\r?\n/)) {
          if (line.startsWith('event:')) ev = line.slice(6).trim()
          else if (line.startsWith('data:')) data += (data ? '\n' : '') + line.slice(5).replace(/^ /, '')
        }
        if (!data) continue
        let v
        try { v = JSON.parse(data) } catch { v = data }
        if (ev === 'error') {
          const e = v?.error ?? {}
          throw new AIPLError(200, e.code ?? 'stream_error', e.message ?? 'the stream ended with an error', e.fields ?? [])
        }
        yield v
      }
    }
  } finally {
    try { await reader.cancel() } catch { /* already closed */ }
  }
}

/**
 * A client for an AIPL service.
 * @param {object} description what `aipl api file.aipl --json` prints (or fromOpenAPI(doc))
 * @param {{ url?: string, fetch?: typeof fetch, headers?: Record<string,string>, check?: boolean }} [options]
 */
export function aiplClient(description, { url = null, fetch: fetchFn = globalThis.fetch, headers: always = {}, check = true } = {}) {
  if (!description || !Array.isArray(description.routes)) throw new TypeError('aiplClient needs the description `aipl api file.aipl --json` prints')
  const base = String(url ?? `http://127.0.0.1:${description.port ?? 8080}`).replace(/\/+$/, '')
  const types = description.types ?? {}
  const routes = routesOf(description)
  const byKey = new Map(routes.map((r) => [`${r.method} ${r.path}`, r]))

  function request(route, inputs = {}, { signal, headers: extra = {} } = {}) {
    const given = { ...inputs }
    const problems = []
    let path = route.path, body, form = null
    const query = new URLSearchParams()
    const headers = { ...always, ...extra }
    const cookies = []
    for (const inp of route.in) {
      const has = Object.prototype.hasOwnProperty.call(given, inp.name) && given[inp.name] !== undefined
      const v = given[inp.name]
      delete given[inp.name]
      if (!has) {
        const optional = 'default' in inp || parseType(inp.type).name === 'option' || (inp.from === 'form' && inp.type === 'file' && 'default' in inp)
        if (!optional) problems.push({ in: inp.from, field: inp.name, problem: `required ${inp.from} input is missing (${inp.type})` })
        continue
      }
      if (check) for (const p of checkType(inp.type, v, types, inp.from === 'body' ? '' : inp.name)) problems.push({ in: inp.from, field: p.field === '(value)' ? inp.name : p.field, problem: p.problem })
      switch (inp.from) {
        case 'path': path = path.replace(`{${inp.name}}`, encodeURIComponent(String(v))); break
        case 'query': query.set(inp.name, typeof v === 'object' ? JSON.stringify(v) : String(v)); break
        case 'header': headers[headerName(inp.name)] = String(v); break
        case 'cookie': cookies.push(`${inp.name}=${encodeURIComponent(String(v))}`); break
        case 'body':
          if (inp.type === 'file') { body = v; headers['content-type'] ??= v?.type || 'application/octet-stream' }
          else if (inp.type === 'text') { body = String(v); headers['content-type'] = 'text/plain; charset=utf-8' }
          else { body = JSON.stringify(v); headers['content-type'] = 'application/json' }
          break
        case 'form':
          form ??= new FormData()
          if (inp.type === 'file') form.append(inp.name, v instanceof Blob ? v : new Blob([v]))
          else form.append(inp.name, String(v))
          break
        default: problems.push({ in: inp.from, field: inp.name, problem: `an input from "${inp.from}" is not known here` })
      }
    }
    for (const k of Object.keys(given)) problems.push({ in: 'input', field: k, problem: `${route.method} ${route.path} takes no input "${k}" (it takes ${route.in.map((i) => i.name).join(', ') || 'none'})` })
    if (problems.length) throw new AIPLError(0, 'validation_failed', `${route.method} ${route.path}: ${problems.map((p) => `${p.field}: ${p.problem}`).join('; ')}`, problems)
    if (cookies.length) headers.cookie = cookies.join('; ')
    if (form) body = form
    const qs = query.toString()
    return fetchFn(base + path + (qs ? `?${qs}` : ''), { method: route.method, headers, body, signal })
  }

  const find = (key) => {
    const r = typeof key === 'string' ? byKey.get(key.replace(/\s+/, ' ').replace(/^(\w+)/, (m) => m.toUpperCase())) : key
    if (!r) throw new TypeError(`the service has no route "${key}" (it has ${routes.map((x) => `${x.method} ${x.path}`).join(', ')})`)
    return r
  }

  async function call(key, inputs, options) {
    const route = find(key)
    if (route.stream) throw new TypeError(`${route.method} ${route.path} answers with a stream: use client.stream()`)
    const res = await request(route, inputs, options)
    if (!res.ok) throw await errorOf(res)
    const type = res.headers.get('content-type') ?? ''
    if (res.status === 204) return null
    if (type.includes('json')) return res.json()
    const text = await res.text()
    return text === '' ? null : text
  }

  async function* stream(key, inputs, options) {
    const route = find(key)
    const res = await request(route, inputs, options)
    if (!res.ok) throw await errorOf(res)
    yield* events(res)
  }

  const client = { routes, types, url: base, call, stream, service: description.service ?? null }
  for (const r of routes) {
    if (r.name in client) continue
    client[r.name] = r.stream ? (inputs, options) => stream(r, inputs, options) : (inputs, options) => call(r, inputs, options)
  }
  return client
}

/** Read the description from a running AIPL server (its /openapi.json) and make the client. */
export async function connectAIPL({ url, fetch: fetchFn = globalThis.fetch, headers = {}, check = true } = {}) {
  if (!url) throw new TypeError('connectAIPL needs { url }')
  const base = String(url).replace(/\/+$/, '')
  const res = await fetchFn(base + '/openapi.json', { headers: { accept: 'application/json', ...headers } })
  if (!res.ok) throw await errorOf(res)
  return aiplClient(fromOpenAPI(await res.json()), { url: base, fetch: fetchFn, headers, check })
}

/** The source of a module that holds a description and exports its client and route functions. */
export function clientModule(description, { url = null, from = '@clarity-js/backend/aipl' } = {}) {
  const routes = routesOf(description)
  const lines = [
    `// Written by clarity-backend from the AIPL service "${description.service ?? ''}". Do not edit: run it again when the service changes.`,
    `import { aiplClient } from '${from}'`,
    '',
    `export const description = ${JSON.stringify(description, null, 2)}`,
    '',
    `export const api = aiplClient(description${url ? `, { url: ${JSON.stringify(url)} }` : ''})`,
    '',
  ]
  for (const r of routes) {
    if (r.describe) lines.push(`/** ${r.describe.replace(/\*\//g, '* /')} — ${r.method} ${r.path} */`)
    lines.push(`export const ${r.name} = api.${r.name}`)
  }
  return lines.join('\n') + '\n'
}

/** Its declarations: the service's types and each route's inputs and answer. */
export function clientTypes(description) {
  const routes = routesOf(description)
  const out = [`// Written by clarity-backend from the AIPL service "${description.service ?? ''}".`, `import type { AIPLClient } from '@clarity-js/backend/aipl'`, '']
  for (const [name, shape] of Object.entries(description.types ?? {})) {
    out.push(`export interface ${name} {`)
    for (const [k, t] of Object.entries(shape)) out.push(`  ${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}${parseType(t).name === 'option' ? '?' : ''}: ${tsType(t)}`)
    out.push('}', '')
  }
  out.push('export declare const description: unknown', 'export declare const api: AIPLClient', '')
  for (const r of routes) {
    const optional = (i) => 'default' in i || parseType(i.type).name === 'option'
    const ins = r.in.map((i) => `${i.name}${optional(i) ? '?' : ''}: ${tsType(i.type)}`)
    const ret = r.returns ? tsType(r.returns) : 'unknown'
    const arg = !ins.length ? 'inputs?: {}' : `inputs${r.in.every(optional) ? '?' : ''}: { ${ins.join('; ')} }`
    if (r.describe) out.push(`/** ${r.describe.replace(/\*\//g, '* /')} — ${r.method} ${r.path} */`)
    out.push(r.stream
      ? `export declare function ${r.name}(${arg}, options?: { signal?: AbortSignal }): ${ret}`
      : `export declare function ${r.name}(${arg}, options?: { signal?: AbortSignal }): Promise<${ret}>`)
  }
  return out.join('\n') + '\n'
}
