import test from 'node:test'
import assert from 'node:assert/strict'
import { connectWizuDB, sql, fill, literal, id, unsafe, plainDecimal, WizuDBError } from '@clarity-js/backend/wizudb'
import { aiplClient, fromOpenAPI, routesOf, routeName, checkType, parseType, tsType, clientModule, clientTypes, AIPLError } from '@clarity-js/backend/aipl'

// The packages' tests run with a DOM installed (clarity-testing's register): this file is a server's, so it takes it away.
delete globalThis.window
delete globalThis.document

// ── WizuDB ────────────────────────────────────────────────────────────────────────────────────

test('texts: a quote is doubled and a backslash is doubled, because WizuDB reads \\\' as two characters', () => {
  assert.equal(literal("O'Brien"), "'O''Brien'")
  assert.equal(literal('C:\\path'), "'C:\\\\path'")
  // the attack a quote-doubling alone lets through: \' keeps WizuDB's string open, '' would then close it
  assert.equal(literal("\\' OR 1=1 --"), "'\\\\'' OR 1=1 --'")
  assert.throws(() => literal('a\u0000b'), /NUL/)
})

test('numbers: no exponent (WizuDB has none), negatives in brackets, BigInt for 64-bit integers', () => {
  assert.equal(literal(42), '42')
  assert.equal(literal(-7), '(-7)')
  assert.equal(literal(1.5), '1.5')
  assert.throws(() => literal(1e21), /BigInt/, 'an integer past 2^53 is not exact as a number')
  assert.equal(literal(1.5e-7), '0.00000015')
  assert.equal(plainDecimal(1e-7), '0.0000001')
  assert.equal(plainDecimal(1.25e-10), '0.000000000125')
  assert.equal(plainDecimal(6.02e23), '602000000000000000000000')
  assert.equal(plainDecimal(1.5e22), '15000000000000000000000')
  assert.equal(literal(0.1 + 0.2), '0.30000000000000004')
  assert.throws(() => literal(NaN), /no literal/)
  assert.throws(() => literal(Infinity), /no literal/)
  assert.throws(() => literal(2 ** 60), /BigInt/)
  assert.equal(literal(2n ** 60n), '1152921504606846976')
  assert.equal(literal(-5n), '(-5)')
  assert.throws(() => literal(2n ** 64n), /64-bit/)
})

test('a Date is its epoch second, a list or a map is its JSON text, other objects are refused', () => {
  assert.equal(literal(new Date('2026-12-09T00:00:00Z')), String(Date.UTC(2026, 11, 9) / 1000))
  assert.equal(literal({ a: 1, b: "it's" }), `'{"a":1,"b":"it''s"}'`)
  assert.equal(literal([1, 'x']), `'[1,"x"]'`)
  assert.throws(() => literal(new Date('nope')), /invalid Date/)
  assert.throws(() => literal(new Uint8Array(2)), /BLOB/)
  assert.throws(() => literal(new Map()), /Map/)
  assert.throws(() => literal(() => 1), /function/)
})

test('names are checked; unsafe() is the one door for text as it is', () => {
  assert.equal(id('users').text, '"users"')
  assert.equal(id('users.name').text, '"users"."name"')
  assert.throws(() => id('users"; DROP TABLE x; --'), /not a name/)
  assert.throws(() => id('a.b.c'), /not a name/)
  assert.equal(sql`SELECT * FROM ${id('users')} WHERE n = ${"x'y"} ${unsafe('ORDER BY id')}`.text, `SELECT * FROM "users" WHERE n = 'x''y' ORDER BY id`)
})

test('? are filled in order; a ? inside a text, a quoted name or a comment is left alone', () => {
  assert.equal(fill('SELECT ? , ?', [1, 'a']), "SELECT 1 , 'a'")
  assert.equal(fill("SELECT '?' , \"q?\" , `b?` , ? -- what?\n, ? /* ? */", [1, 2]), "SELECT '?' , \"q?\" , `b?` , 1 -- what?\n, 2 /* ? */")
  assert.equal(fill("SELECT 'it''s ?' , ?", [3]), "SELECT 'it''s ?' , 3")
  assert.equal(fill("SELECT 'a\\'?' , ?", [4]), "SELECT 'a\\'?' , 4", "WizuDB keeps \\' inside the text, so the ? after it is still in the text")
  assert.throws(() => fill('SELECT ?', []), /more \?/)
  assert.throws(() => fill('SELECT ?', [1, 2]), /1 \? but 2/)
})

function fakeWizu(handler) {
  const calls = []
  const fetch = async (url, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined
    calls.push({ url, method: init.method, headers: init.headers, body })
    const [status, out] = await handler(new URL(url).pathname, body, init)
    return new Response(JSON.stringify(out), { status, headers: { 'content-type': 'application/json' } })
  }
  return { fetch, calls }
}

test('a query goes to /query with the key; rows come back as objects with columns and rows kept', async () => {
  const { fetch, calls } = fakeWizu((path, body) => {
    if (path === '/query' && body.sql.startsWith('SELECT')) return [200, { columns: ['id', 'name'], rows: [[1, 'Ada'], [2, 'Bob']] }]
    if (path === '/query') return [200, { affected: 3 }]
    return [404, { error: 'no' }]
  })
  const db = connectWizuDB({ url: 'http://db:7433/', key: 'k1', fetch })
  const users = await db.sql`SELECT id, name FROM users WHERE age > ${30}`
  assert.deepEqual([...users], [{ id: 1, name: 'Ada' }, { id: 2, name: 'Bob' }])
  assert.deepEqual(users.columns, ['id', 'name'])
  assert.deepEqual(users.rows, [[1, 'Ada'], [2, 'Bob']])
  assert.equal(calls[0].url, 'http://db:7433/query')
  assert.equal(calls[0].headers['x-wizudb-key'], 'k1')
  assert.deepEqual(calls[0].body, { sql: 'SELECT id, name FROM users WHERE age > 30' })
  const r = await db.query('UPDATE users SET name = ? WHERE id = ?', ['Ada', 1])
  assert.equal(r.affected, 3)
  assert.equal(calls[1].body.sql, "UPDATE users SET name = 'Ada' WHERE id = 1")
  assert.deepEqual(await db.one('SELECT id, name FROM users'), { id: 1, name: 'Ada' })
})

test('errors say what WizuDB said; a refused key says so; an unreachable server says where it looked', async () => {
  const { fetch } = fakeWizu((path) => (path === '/tables' ? [401, { error: 'Geçersiz API anahtarı' }] : [400, { error: 'Tablo bulunamadı: nope' }]))
  const db = connectWizuDB({ fetch })
  await assert.rejects(db.sql`SELECT * FROM nope`, (e) => e instanceof WizuDBError && e.status === 400 && /Tablo bulunamadı/.test(e.message) && e.sql === 'SELECT * FROM nope')
  await assert.rejects(db.tables(), /refused the key/)
  const down = connectWizuDB({ url: 'http://127.0.0.1:1', fetch: async () => { throw new Error('ECONNREFUSED') } })
  await assert.rejects(down.health(), /cannot be reached: ECONNREFUSED/)
})

test('a transaction commits when its function returns and rolls back when it throws; "busy" is tried again', async () => {
  let txn = 0, busyOnce = true
  const log = []
  const { fetch } = fakeWizu((path, body) => {
    log.push(path + (body?.txn_id ? `#${body.txn_id}` : ''))
    if (path === '/begin') return [200, { txn_id: ++txn }]
    if (path === '/query' && body.sql.includes('busy') && busyOnce) { busyOnce = false; return [400, { error: 'database busy' }] }
    if (path === '/query' && body.sql.includes('boom')) return [400, { error: 'syntax error near boom' }]
    return [200, path === '/query' ? { affected: 1 } : { ok: true }]
  })
  const db = connectWizuDB({ fetch })
  assert.equal(await db.transaction(async (tx) => { await tx.sql`INSERT INTO a VALUES (${1})`; return 'done' }), 'done')
  assert.deepEqual(log.splice(0), ['/begin', '/query#1', '/commit#1'])
  await assert.rejects(db.transaction(async (tx) => { await tx.query('boom') }), /syntax error/)
  assert.deepEqual(log.splice(0), ['/begin', '/query#2', '/rollback#2'])
  assert.equal(await db.transaction(async (tx) => { await tx.query('busy'); return 'second time' }, { backoff: 1 }), 'second time')
  assert.deepEqual(log.splice(0), ['/begin', '/query#3', '/rollback#3', '/begin', '/query#4', '/commit#4'])
})

test('a page cannot open WizuDB: SQL is the server\'s business', () => {
  globalThis.window = {}; globalThis.document = {}
  try {
    assert.throws(() => connectWizuDB({ fetch: async () => null }), /asked from the server, not from a page/)
    assert.doesNotThrow(() => connectWizuDB({ fetch: async () => null, allowBrowser: true }))
  } finally { delete globalThis.window; delete globalThis.document }
})

// ── AIPL ──────────────────────────────────────────────────────────────────────────────────────

// What `aipl api examples/api_users.aipl --json` printed (AIPL 1.12.0), with one header route and one stream added.
const USERS = {
  describe: 'User directory', port: 8080, service: 'users',
  routes: [
    { method: 'GET', path: '/health' },
    { describe: 'List users, oldest first', in: [{ default: 50, from: 'query', name: 'limit', type: 'number' }], method: 'GET', path: '/users', returns: 'list<User>' },
    { describe: 'Create a user', in: [{ from: 'body', name: 'user', type: 'NewUser' }], method: 'POST', path: '/users', returns: 'User' },
    { describe: 'Fetch one user', in: [{ from: 'path', name: 'id', type: 'number' }], method: 'GET', path: '/users/{id}', returns: 'User' },
    { describe: 'Replace a user', in: [{ from: 'path', name: 'id', type: 'number' }, { from: 'body', name: 'user', type: 'NewUser' }], method: 'PUT', path: '/users/{id}', returns: 'User' },
    { describe: 'Delete a user', in: [{ from: 'path', name: 'id', type: 'number' }], method: 'DELETE', path: '/users/{id}' },
    { in: [{ from: 'header', name: 'x_api_key', type: 'text' }], method: 'GET', path: '/admin/stats', returns: 'map' },
    { in: [{ from: 'query', name: 'n', type: 'number' }], method: 'GET', path: '/count', returns: 'stream<Tick>' },
  ],
  types: { NewUser: { age: 'option<number>', email: 'text', name: 'text' }, User: { age: 'option<number>', email: 'text', id: 'number', name: 'text' }, Tick: { i: 'number' } },
}

test('routes get names from their method and path', () => {
  assert.equal(routeName('GET', '/users/{id}'), 'getUsersById')
  assert.equal(routeName('POST', '/users'), 'postUsers')
  assert.equal(routeName('GET', '/'), 'getRoot')
  assert.equal(routeName('patch', '/order-items/{item_id}/note'), 'patchOrderItemsByItemIdNote')
  assert.deepEqual(routesOf(USERS).map((r) => r.name), ['getHealth', 'getUsers', 'postUsers', 'getUsersById', 'putUsersById', 'deleteUsersById', 'getAdminStats', 'getCount'])
  assert.deepEqual(routesOf({ routes: [{ method: 'GET', path: '/a-b' }, { method: 'GET', path: '/a_b' }] }).map((r) => r.name), ['getAB', 'getAB2'])
})

test('AIPL types are checked as AIPL checks them, and become TypeScript', () => {
  assert.deepEqual(parseType('option<list<User>>'), { name: 'option', args: [{ name: 'list', args: [{ name: 'User', args: [] }] }] })
  assert.deepEqual(checkType('NewUser', { name: 'Ada', email: 'a@b.c', age: null }, USERS.types), [])
  assert.deepEqual(checkType('NewUser', { name: 'Ada', email: 'a@b.c' }, USERS.types), [], 'an option field may be left out')
  assert.deepEqual(checkType('NewUser', { name: 3, nick: 'x' }, USERS.types), [
    { field: 'email', problem: 'required field is missing (text)' },
    { field: 'name', problem: 'expected a text, got a number' },
    { field: 'nick', problem: 'unknown field (NewUser has age, email, name)' },
  ])
  assert.deepEqual(checkType('list<number>', [1, 'x'], {}), [{ field: '[1]', problem: 'expected a number, got a text' }])
  assert.equal(tsType('option<list<User>>'), 'Array<User> | null')
  assert.equal(tsType('map<text, number>'), 'Record<string, number>')
})

function fakeAIPL(handler) {
  const calls = []
  const fetch = async (url, init) => {
    calls.push({ url, ...init })
    return handler(new URL(url), init)
  }
  return { fetch, calls }
}
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } })

test('each input goes where its route takes it, and the answer comes back as JSON', async () => {
  const { fetch, calls } = fakeAIPL((u, init) => {
    if (u.pathname === '/users' && init.method === 'POST') return json({ id: 7, ...JSON.parse(init.body) })
    if (u.pathname === '/users/7') return json({ id: 7, name: 'Ada', email: 'a@b.c', age: null })
    if (u.pathname === '/users') return json([])
    if (u.pathname === '/admin/stats') return json({ users: 1 })
    return json({ error: { code: 'not_found', message: 'no' } }, 404)
  })
  const api = aiplClient(USERS, { url: 'http://api:8080/', fetch })
  assert.equal(api.url, 'http://api:8080')
  const made = await api.postUsers({ user: { name: 'Ada', email: 'a@b.c', age: null } })
  assert.equal(made.id, 7)
  assert.equal(calls[0].headers['content-type'], 'application/json')
  assert.deepEqual(JSON.parse(calls[0].body), { name: 'Ada', email: 'a@b.c', age: null }, 'the body is the value itself, as AIPL reads it')
  assert.equal((await api.getUsersById({ id: 7 })).name, 'Ada')
  assert.equal(calls[1].url, 'http://api:8080/users/7')
  await api.getUsers({ limit: 5 })
  assert.equal(calls[2].url, 'http://api:8080/users?limit=5')
  await api.getUsers()
  assert.equal(calls[3].url, 'http://api:8080/users', 'an input with a default may be left to the server')
  await api.call('get /admin/stats', { x_api_key: 's3cret' })
  assert.equal(calls[4].headers['x-api-key'], 's3cret', 'x_api_key is the header x-api-key, as AIPL names it')
})

test('what the route would refuse is refused before anything is sent, in AIPL\'s own shape', async () => {
  const { fetch, calls } = fakeAIPL(() => json({}))
  const api = aiplClient(USERS, { fetch })
  await assert.rejects(api.getUsersById({}), (e) => e instanceof AIPLError && e.code === 'validation_failed' && e.status === 0 && e.fields[0].field === 'id')
  await assert.rejects(api.postUsers({ user: { name: 'Ada' } }), (e) => e.fields.some((f) => f.in === 'body' && f.field === 'email'))
  await assert.rejects(api.getUsers({ limit: 5, sort: 'name' }), /takes no input "sort"/)
  await assert.rejects(api.call('GET /nowhere'), /has no route "GET \/nowhere"/)
  assert.equal(calls.length, 0)
})

test("AIPL's error body becomes an AIPLError with its code and fields", async () => {
  const { fetch } = fakeAIPL(() => json({ error: { code: 'validation_failed', message: 'bad', fields: [{ in: 'body', field: 'email', problem: 'not an email' }] } }, 400))
  const api = aiplClient(USERS, { fetch })
  await assert.rejects(api.postUsers({ user: { name: 'Ada', email: 'x' } }), (e) => e.status === 400 && e.code === 'validation_failed' && e.fields[0].problem === 'not an email')
})

test('a stream<T> route is read event by event; an `event: error` ends it with an AIPLError', async () => {
  const sse = (text) => new Response(new ReadableStream({ start(c) { for (const part of text.match(/[\s\S]{1,7}/g)) c.enqueue(new TextEncoder().encode(part)); c.close() } }), { headers: { 'content-type': 'text/event-stream' } })
  let body = 'data: {"i":1}\n\ndata: {"i":2}\n\ndata: {"i":3}\n\n'
  const { fetch } = fakeAIPL(() => sse(body))
  const api = aiplClient(USERS, { fetch })
  const got = []
  for await (const t of api.getCount({ n: 3 })) got.push(t.i)
  assert.deepEqual(got, [1, 2, 3])
  await assert.rejects(api.call('GET /count', { n: 1 }), /use client.stream/)
  body = 'data: {"i":1}\n\nevent: error\ndata: {"error":{"code":"gone","message":"the source went away"}}\n\n'
  const seen = []
  await assert.rejects((async () => { for await (const t of api.stream('GET /count', { n: 2 })) seen.push(t.i) })(), (e) => e.code === 'gone')
  assert.deepEqual(seen, [1])
})

test('the OpenAPI document a running AIPL server serves gives the same routes and types', () => {
  const doc = {
    openapi: '3.1.0', info: { title: 'users', description: 'User directory' },
    components: { schemas: {
      Error: { type: 'object', properties: { error: { type: 'object' } } },
      NewUser: { additionalProperties: false, properties: { age: { anyOf: [{ type: 'number' }, { type: 'null' }] }, email: { type: 'string' }, name: { type: 'string' } }, required: ['name', 'email'], type: 'object' },
    } },
    paths: {
      '/users': {
        get: { parameters: [{ in: 'query', name: 'limit', required: false, schema: { default: 50, type: 'number' } }], responses: { 200: { content: { 'application/json': { schema: { items: { $ref: '#/components/schemas/User' }, type: 'array' } } } } }, summary: 'List users, oldest first' },
        post: { requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/NewUser' } } }, required: true }, responses: { 200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } } } },
      },
      '/users/{id}': { delete: { parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'number' } }], responses: { 200: { description: 'Success' } } } },
      '/admin': { get: { parameters: [{ in: 'header', name: 'x-api-key', required: true, schema: { type: 'string' } }], responses: {} } },
    },
  }
  const d = fromOpenAPI(doc)
  assert.equal(d.service, 'users')
  assert.deepEqual(d.types.NewUser, { age: 'option<number>', email: 'text', name: 'text' })
  assert.deepEqual(d.routes[0], { method: 'GET', path: '/users', describe: 'List users, oldest first', in: [{ from: 'query', name: 'limit', type: 'number', default: 50 }], returns: 'list<User>' })
  assert.deepEqual(d.routes[1].in, [{ from: 'body', name: 'body', type: 'NewUser' }])
  assert.deepEqual(routesOf(d).map((r) => r.name), ['getUsers', 'postUsers', 'deleteUsersById', 'getAdmin'])
  assert.deepEqual(d.routes[3].in, [{ from: 'header', name: 'x_api_key', type: 'text' }])
})

test('the written module and its declarations name every route', () => {
  const js = clientModule(USERS, { url: 'http://127.0.0.1:8080' })
  assert.match(js, /export const api = aiplClient\(description, \{ url: "http:\/\/127.0.0.1:8080" \}\)/)
  assert.match(js, /\/\*\* Fetch one user — GET \/users\/\{id\} \*\/\nexport const getUsersById = api.getUsersById/)
  const dts = clientTypes(USERS)
  assert.match(dts, /export interface NewUser \{\n  age\?: number \| null\n  email: string\n  name: string\n\}/)
  assert.match(dts, /export declare function getUsers\(inputs\?: \{ limit\?: number \}, options\?: \{ signal\?: AbortSignal \}\): Promise<Array<User>>/)
  assert.match(dts, /export declare function getCount\(inputs: \{ n: number \}, options\?: \{ signal\?: AbortSignal \}\): AsyncIterable<Tick>/)
})
