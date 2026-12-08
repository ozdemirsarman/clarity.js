// @clarity-js/backend/wizudb — a Clarity app's server talks to WizuDB over its HTTP API.
//
//   import { connectWizuDB, sql } from '@clarity-js/backend/wizudb'
//
//   const db = connectWizuDB({ url: 'http://127.0.0.1:7433', key: process.env.WIZUDB_KEY })
//   const users = await db.sql`SELECT id, name FROM users WHERE age > ${age} ORDER BY id`
//   users[0].name            // rows come back as objects; users.columns, users.rows as sent
//   await db.query('UPDATE users SET name = ? WHERE id = ?', ['Ada', 1])
//   await db.transaction(async (tx) => { await tx.sql`…`; await tx.sql`…` })   // all or nothing
//
// WizuDB's HTTP API takes SQL text and has no bound values yet, so every value is written into
// the text here as a literal WizuDB's own lexer reads back exactly: a text is quoted with ''
// for a quote and \\ for a backslash (its lexer reads \' as two characters and keeps the
// string open, so a quote alone is not enough), numbers are written without an exponent (its
// lexer has none), a Date is its epoch second (TIMESTAMP), an object or a list is its JSON text.
// A value is never code: `?` and ${…} take values, `db.id()` takes a name and checks it, and
// only `unsafe()` puts text in as it is.
//
// It refuses to run in a browser: SQL is the server's business. A page asks the server (a server
// action, an event on the event line), and the server asks WizuDB.

export class WizuDBError extends Error {
  constructor(message, { status = 0, sql = null, cause } = {}) {
    super(message, cause ? { cause } : undefined)
    this.name = 'WizuDBError'
    this.status = status
    this.sql = sql
    /** "database busy": another transaction holds the writer lock; roll back and try again. */
    this.busy = /busy|meşgul/i.test(message)
  }
}

const FRAGMENT = Symbol.for('clarity.wizudb.fragment')
const fragment = (text) => Object.freeze({ [FRAGMENT]: true, text })
const isFragment = (v) => !!v && v[FRAGMENT] === true

const I64_MIN = -(2n ** 63n), I64_MAX = 2n ** 63n - 1n

/** A number as WizuDB's lexer reads it: digits, an optional point and digits, no exponent. */
export function plainDecimal(n) {
  let s = String(Math.abs(n))
  const e = s.indexOf('e')
  if (e >= 0) {
    const exp = Number(s.slice(e + 1))
    let [int, frac = ''] = s.slice(0, e).split('.')
    let digits = int + frac, point = int.length + exp
    if (point <= 0) s = '0.' + '0'.repeat(-point) + digits
    else if (point >= digits.length) s = digits + '0'.repeat(point - digits.length)
    else s = digits.slice(0, point) + '.' + digits.slice(point)
  }
  return s
}

/** One value as a WizuDB literal. Throws for what has no literal. */
export function literal(v) {
  if (isFragment(v)) return v.text
  if (v === null || v === undefined) return 'NULL'
  switch (typeof v) {
    case 'boolean': return v ? 'TRUE' : 'FALSE'
    case 'number': {
      if (!Number.isFinite(v)) throw new TypeError(`WizuDB has no literal for ${v}`)
      if (Number.isInteger(v) && !Number.isSafeInteger(v)) throw new TypeError(`${v} is past what a JavaScript number holds exactly: pass it as a BigInt`)
      const s = plainDecimal(v)
      return v < 0 ? `(-${s})` : s
    }
    case 'bigint':
      if (v < I64_MIN || v > I64_MAX) throw new RangeError(`${v} does not fit WizuDB's 64-bit INTEGER`)
      return v < 0n ? `(${v})` : String(v)
    case 'string':
      if (v.includes('\u0000')) throw new TypeError('a text with a NUL character cannot be written to WizuDB')
      return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "''") + "'"
    case 'object': {
      if (v instanceof Date) {
        const t = v.getTime()
        if (!Number.isFinite(t)) throw new TypeError('an invalid Date has no TIMESTAMP')
        return String(Math.floor(t / 1000))
      }
      if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) throw new TypeError('WizuDB has no BLOB literal: store bytes as base64 text')
      const proto = Object.getPrototypeOf(v)
      if (Array.isArray(v) || proto === Object.prototype || proto === null) return literal(JSON.stringify(v))
      throw new TypeError(`no WizuDB literal for a ${proto?.constructor?.name ?? 'object'}`)
    }
    default:
      throw new TypeError(`no WizuDB literal for a ${typeof v}`)
  }
}

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/
/** A table or column name, checked: letters, digits and _, or a dotted pair of them. */
export function id(name) {
  const parts = String(name).split('.')
  if (parts.length > 2 || !parts.every((p) => NAME.test(p))) throw new TypeError(`"${name}" is not a name WizuDB can be asked about safely (letters, digits and _ only)`)
  return fragment(parts.map((p) => `"${p}"`).join('.'))
}

/** Text put in as it is. Only for text you wrote yourself: never for anything a user sent. */
export function unsafe(text) {
  return fragment(String(text))
}

/** A piece of SQL built from a template, values written as literals. Put it in another `sql` or give it to db.query(). */
export function sql(strings, ...values) {
  let out = strings[0]
  for (let i = 0; i < values.length; i++) out += literal(values[i]) + strings[i + 1]
  return fragment(out)
}

/**
 * Fill the `?` of a statement with literals. A `?` inside a quoted text, a quoted name or a
 * comment is not a place for a value; the scan follows WizuDB's own lexer.
 */
export function fill(text, params = []) {
  let out = '', n = 0, i = 0
  const L = text.length
  while (i < L) {
    const c = text[i]
    if (c === "'") {
      let j = i + 1
      for (; j < L; j++) {
        if (text[j] === '\\') { j++; continue }
        if (text[j] === "'") { if (text[j + 1] === "'") { j++; continue } break }
      }
      out += text.slice(i, j + 1); i = j + 1
    } else if (c === '"' || c === '`') {
      const j = text.indexOf(c, i + 1)
      const end = j < 0 ? L : j + 1
      out += text.slice(i, end); i = end
    } else if (c === '-' && text[i + 1] === '-') {
      const j = text.indexOf('\n', i)
      const end = j < 0 ? L : j
      out += text.slice(i, end); i = end
    } else if (c === '/' && text[i + 1] === '*') {
      const j = text.indexOf('*/', i + 2)
      const end = j < 0 ? L : j + 2
      out += text.slice(i, end); i = end
    } else if (c === '?') {
      if (n >= params.length) throw new TypeError(`the statement has more ? than the ${params.length} value(s) given`)
      out += literal(params[n++]); i++
    } else { out += c; i++ }
  }
  if (n !== params.length) throw new TypeError(`the statement has ${n} ? but ${params.length} value(s) were given`)
  return out
}

function asResult(body) {
  if (body && Array.isArray(body.columns)) {
    const rows = body.rows ?? []
    const out = rows.map((r) => Object.fromEntries(body.columns.map((c, i) => [c, r[i]])))
    Object.defineProperties(out, {
      columns: { value: body.columns }, rows: { value: rows }, affected: { value: 0 }, message: { value: null },
    })
    return out
  }
  const out = []
  Object.defineProperties(out, {
    columns: { value: [] }, rows: { value: [] },
    affected: { value: typeof body?.affected === 'number' ? body.affected : 0 },
    message: { value: body?.message ?? null },
  })
  return out
}

const inBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined'

/**
 * A WizuDB server reached over HTTP (`wizudb start my.wdb --http 127.0.0.1:7433`).
 * @param {{ url?: string, key?: string, fetch?: typeof fetch, timeout?: number, allowBrowser?: boolean }} [options]
 */
export function connectWizuDB({ url = 'http://127.0.0.1:7433', key = null, fetch: fetchFn = globalThis.fetch, timeout = 15000, allowBrowser = false } = {}) {
  if (inBrowser() && !allowBrowser) throw new WizuDBError('WizuDB is asked from the server, not from a page: a page asks the server (a server action, an event), the server asks WizuDB')
  if (typeof fetchFn !== 'function') throw new WizuDBError('no fetch here: pass { fetch }')
  const base = String(url).replace(/\/+$/, '')

  async function call(path, body, method = 'POST', sqlText = null) {
    const headers = { accept: 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (key) headers['x-wizudb-key'] = key
    const ctl = typeof AbortController === 'function' ? new AbortController() : null
    const timer = ctl && timeout > 0 ? setTimeout(() => ctl.abort(), timeout) : null
    let res
    try {
      res = await fetchFn(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl?.signal })
    } catch (e) {
      throw new WizuDBError(ctl?.signal.aborted ? `WizuDB did not answer in ${timeout} ms` : `WizuDB at ${base} cannot be reached: ${e.message}`, { sql: sqlText, cause: e })
    } finally { if (timer) clearTimeout(timer) }
    let data = null
    const text = await res.text()
    try { data = text ? JSON.parse(text) : null } catch { data = { error: text } }
    if (!res.ok) {
      const msg = typeof data?.error === 'string' ? data.error : data?.error?.message ?? `HTTP ${res.status}`
      throw new WizuDBError(res.status === 401 ? `WizuDB refused the key (${msg})` : msg, { status: res.status, sql: sqlText })
    }
    return data
  }

  const toText = (q, params) => (isFragment(q) ? (params?.length ? fill(q.text, params) : q.text) : fill(String(q), params ?? []))

  function runner(txn) {
    const run = async (q, params) => {
      const text = toText(q, params)
      return asResult(await call('/query', txn == null ? { sql: text } : { sql: text, txn_id: txn }, 'POST', text))
    }
    return {
      /** Run a statement; `?` are filled with `params`. */
      query: run,
      /** Run a template: `${…}` are values. */
      sql: (strings, ...values) => run(sql(strings, ...values)),
      /** The first row, or null. */
      one: async (q, params) => (await run(q, params))[0] ?? null,
    }
  }

  const free = runner(null)
  return {
    ...free,
    url: base,
    id, unsafe, literal,
    /** All or nothing: commits when `fn` returns, rolls back when it throws. "database busy" is tried again `retries` times. */
    async transaction(fn, { retries = 2, backoff = 50 } = {}) {
      for (let attempt = 0; ; attempt++) {
        const { txn_id: txn } = await call('/begin')
        try {
          const value = await fn(runner(txn))
          await call('/commit', { txn_id: txn })
          return value
        } catch (e) {
          try { await call('/rollback', { txn_id: txn }) } catch { /* the server may have rolled it back already */ }
          if (e instanceof WizuDBError && e.busy && attempt < retries) { await new Promise((r) => setTimeout(r, backoff * (attempt + 1))); continue }
          throw e
        }
      }
    },
    async tables() { return (await call('/tables', undefined, 'GET')).tables ?? [] },
    async health() { return call('/health', undefined, 'GET') },
    async stats() { return call('/stats', undefined, 'GET') },
  }
}
