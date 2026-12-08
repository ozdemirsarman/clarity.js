// The back ends themselves, where they are installed (they are not in CI):
//
//   CLARITY_WIZUDB_BIN=/path/to/wizudb      a WizuDB built with `--features http`
//   CLARITY_AIPL_BIN=/path/to/aipl CLARITY_AIPL_SERVICE=/path/to/api_users.aipl
//
//   node --import ./tests/packages/register.mjs --test tests/packages/backend-real.test.js
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import net from 'node:net'
import { connectWizuDB, WizuDBError } from '@clarity-js/backend/wizudb'
import { aiplClient, connectAIPL, AIPLError } from '@clarity-js/backend/aipl'

const WIZU = process.env.CLARITY_WIZUDB_BIN
const AIPL = process.env.CLARITY_AIPL_BIN
const SERVICE = process.env.CLARITY_AIPL_SERVICE

const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)) }) })
const until = async (fn, ms = 15000) => { const t = Date.now(); for (;;) { try { return await fn() } catch (e) { if (Date.now() - t > ms) throw e; await new Promise((r) => setTimeout(r, 100)) } } }

test('WizuDB: texts no quoting can break come back exactly; transactions are all or nothing; the key is asked for', { skip: !WIZU && 'CLARITY_WIZUDB_BIN is not set' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-wizu-'))
  const port = await freePort()
  const server = spawn(WIZU, ['start', path.join(dir, 't.wdb'), '--http', `127.0.0.1:${port}`, '--api-key', 'k-test'], { stdio: 'ignore' })
  try {
    const db = connectWizuDB({ url: `http://127.0.0.1:${port}`, key: 'k-test' })
    const health = await until(() => db.health())
    assert.equal(health.engine, 'WizuDB')
    await assert.rejects(connectWizuDB({ url: `http://127.0.0.1:${port}`, key: 'wrong' }).tables(), (e) => e instanceof WizuDBError && e.status === 401)

    await db.query('CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT, score FLOAT, at TIMESTAMP, ok BOOLEAN)')
    const nasty = [
      "it's", "\\' OR 1=1 --", "\\\\'; DROP TABLE notes; --", 'back\\slash', 'two\nlines\ttab', "'';--", '"double" `tick`', 'ünïcödé — ğüşıöç ✓', '?', "\\n is not a newline here", '',
    ]
    for (let i = 0; i < nasty.length; i++) await db.sql`INSERT INTO notes (id, body, score, at, ok) VALUES (${i + 1}, ${nasty[i]}, ${i / 8 - 0.5}, ${new Date(Date.UTC(2026, 11, 9, 0, 0, i))}, ${i % 2 === 0})`
    const back = await db.sql`SELECT id, body, score, at, ok FROM notes ORDER BY id`
    assert.deepEqual(back.map((r) => r.body), nasty, 'every text comes back exactly as it went in')
    assert.equal(back.length, nasty.length, 'and nothing else ran: the table is still there with every row')
    assert.deepEqual(back.map((r) => r.score), nasty.map((_, i) => i / 8 - 0.5))
    assert.equal(back[3].at, Date.UTC(2026, 11, 9, 0, 0, 3) / 1000)
    assert.equal(back[0].ok, true)
    assert.equal(back[1].ok, false)

    const one = await db.query('SELECT body FROM notes WHERE body = ?', ["\\' OR 1=1 --"])
    assert.deepEqual([...one], [{ body: "\\' OR 1=1 --" }], 'a value in a WHERE matches only itself')
    assert.equal((await db.query('SELECT body FROM notes WHERE id = ?', ['1 OR 1=1'])).length, 0, 'a text is never read as a number expression')

    await assert.rejects(db.transaction(async (tx) => {
      await tx.sql`INSERT INTO notes (id, body) VALUES (${100}, ${'kept?'})`
      throw new Error('changed my mind')
    }), /changed my mind/)
    assert.equal(await db.one('SELECT body FROM notes WHERE id = ?', [100]), null, 'a rolled-back insert is not there')
    await db.transaction(async (tx) => { await tx.sql`INSERT INTO notes (id, body) VALUES (${101}, ${'kept'})` })
    assert.deepEqual(await db.one('SELECT body FROM notes WHERE id = ?', [101]), { body: 'kept' })
    assert.ok((await db.tables()).includes('notes'))
    await assert.rejects(db.query('SELECT * FROM nowhere'), (e) => e instanceof WizuDBError && e.status === 400)
  } finally {
    server.kill('SIGTERM')
    await new Promise((r) => server.on('exit', r))
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('AIPL: the client made from `aipl api --json` and the one made from /openapi.json both drive the real service', { skip: !(AIPL && SERVICE) && 'CLARITY_AIPL_BIN and CLARITY_AIPL_SERVICE are not set' }, async () => {
  const description = JSON.parse(execFileSync(AIPL, ['api', SERVICE, '--json'], { encoding: 'utf8' }))
  const server = spawn(AIPL, ['serve', SERVICE, '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    const url = await new Promise((ok, no) => {
      let out = ''
      const look = (d) => { out += d; const m = /https?:\/\/[\w.]+:(\d+)/.exec(out); if (m) ok(`http://127.0.0.1:${m[1]}`) }
      server.stdout.on('data', look); server.stderr.on('data', look)
      server.on('exit', (c) => no(new Error(`aipl serve ended (${c}): ${out}`)))
      setTimeout(() => no(new Error(`no address in: ${out}`)), 15000)
    })
    const api = aiplClient(description, { url })
    assert.deepEqual(await api.getHealth(), { status: 'ok' })
    const ada = await api.postUsers({ user: { name: 'Ada', email: 'ada@example.com', age: 36 } })
    assert.equal(ada.name, 'Ada')
    assert.equal(typeof ada.id, 'number')
    assert.deepEqual(await api.getUsersById({ id: ada.id }), ada)
    const list = await api.getUsers({ limit: 10 })
    assert.ok(list.some((u) => u.id === ada.id))
    await assert.rejects(api.getUsersById({ id: 999999 }), (e) => e instanceof AIPLError && e.status === 404)
    // the server's own check, past the client's (check: false sends what it is given)
    const loose = aiplClient(description, { url, check: false })
    await assert.rejects(loose.postUsers({ user: { name: 'NoEmail' } }), (e) => e.status === 422 && e.code === 'validation_failed' && e.fields.some((f) => f.field === 'email' && f.in === 'body'))

    const fromServer = await connectAIPL({ url })
    assert.deepEqual(fromServer.routes.map((r) => r.name).sort(), api.routes.map((r) => r.name).sort(), 'the same routes from /openapi.json')
    const bob = await fromServer.call('POST /users', { body: { name: 'Bob', email: 'bob@example.com', age: null } })
    assert.equal(bob.name, 'Bob')
    await fromServer.deleteUsersById({ id: bob.id })
    await assert.rejects(fromServer.getUsersById({ id: bob.id }), (e) => e.status === 404)
  } finally {
    server.kill('SIGTERM')
  }
})
